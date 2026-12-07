// Man cave planner API (Cloudflare Worker + D1).
// Accounts are created by the admin; everyone signed in can view every layout,
// only the owner can change one. Saving someone else's layout makes a copy.

const PBKDF2_ITER = 20000;          // kept modest for the Workers free-plan CPU budget
const SESSION_DAYS = 90;
const MAX_LAYOUT_BYTES = 1_500_000;
const MAX_VERSIONS = 50;            // per layout; oldest are pruned
const FAIL_WINDOW_MIN = 15, FAIL_LIMIT = 8;

// Workers Free plan daily allowances (shown in the Usage panel)
const LIMITS = { storageBytes: 5e9, rowsRead: 5_000_000, rowsWritten: 100_000, requests: 100_000 };

const enc = new TextEncoder();

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return cors(new Response(null, { status: 204 }));
    try {
      await bootstrap(env);
      return cors(await route(req, env));
    } catch (e) {
      if (e instanceof HttpError) return cors(json({ error: e.message }, e.status));
      console.error(e);
      return cors(json({ error: 'Server error' }, 500));
    }
  },
};

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (m) => { throw new HttpError(400, m); };

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
}
function cors(res) {
  const h = new Headers(res.headers);
  h.set('access-control-allow-origin', '*');
  h.set('access-control-allow-headers', 'authorization, content-type');
  h.set('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS');
  h.set('access-control-max-age', '86400');
  return new Response(res.body, { status: res.status, headers: h });
}

// ---------- crypto helpers ----------
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function sha256(s) { return b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
async function pbkdf2(pw, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return b64u(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256));
}
async function hashPw(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${PBKDF2_ITER}$${b64u(salt)}$${await pbkdf2(pw, salt, PBKDF2_ITER)}`;
}
async function checkPw(pw, stored) {
  const [kind, iter, salt, hash] = String(stored).split('$');
  if (kind !== 'pbkdf2') return false;
  const got = await pbkdf2(pw, unb64u(salt), +iter);
  if (got.length !== hash.length) return false;
  let d = 0; for (let i = 0; i < got.length; i++) d |= got.charCodeAt(i) ^ hash.charCodeAt(i);
  return d === 0;
}

// ---------- setup ----------
let booted = false;
async function bootstrap(env) {
  if (booted) return;
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first('n');
  if (!n) {
    const user = (env.ADMIN_USERNAME || 'admin').trim();
    if (!env.ADMIN_PASSWORD) throw new HttpError(503, 'Admin password is not configured yet');
    await env.DB.prepare('INSERT INTO users (username, pw, is_admin) VALUES (?, ?, 1)').bind(user, await hashPw(env.ADMIN_PASSWORD)).run();
  }
  booted = true;
}

async function auth(req, env) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '');
  if (!m) throw new HttpError(401, 'Please sign in');
  const row = await env.DB.prepare(
    `SELECT u.id, u.username, u.is_admin FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now')`).bind(await sha256(m[1])).first();
  if (!row) throw new HttpError(401, 'Your sign-in has expired — please sign in again');
  return { id: row.id, username: row.username, admin: !!row.is_admin, tokenHash: await sha256(m[1]) };
}
function needAdmin(u) { if (!u.admin) throw new HttpError(403, 'Admins only'); }

async function body(req) {
  const text = await req.text();
  if (text.length > MAX_LAYOUT_BYTES + 10000) throw new HttpError(413, 'That layout is too large to save');
  try { return text ? JSON.parse(text) : {}; } catch { bad('Bad request'); }
}
function cleanName(s, fallback) {
  s = String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return s || fallback;
}
function checkData(d) {
  if (!d || typeof d !== 'object' || !d.lot || !Array.isArray(d.items)) bad('Layout data is missing');
  const s = JSON.stringify(d);
  if (s.length > MAX_LAYOUT_BYTES) throw new HttpError(413, 'That layout is too large to save');
  return s;
}

// ---------- routes ----------
async function route(req, env) {
  const url = new URL(req.url), p = url.pathname.replace(/\/+$/, ''), M = req.method;
  let m;

  if (p === '' || p === '/api' || p === '/api/health') return json({ ok: true });

  if (p === '/api/login' && M === 'POST') return login(req, env);

  const me = await auth(req, env);

  if (p === '/api/me' && M === 'GET') return json({ user: pub(me) });
  if (p === '/api/read-plan' && M === 'POST') return readPlan(req, env);
  if (p === '/api/design' && M === 'POST') return design(req, env, me);

  if (p === '/api/objects/ai/start' && M === 'POST') return aiStart(env, me);
  if (p === '/api/objects/ai/draft' && M === 'POST') return aiDraft(req, env, me);
  if (p === '/api/objects/ai' && M === 'POST') return aiSave(req, env, me);
  if (p === '/api/objects/ai/usage' && M === 'POST') return aiUsage(req, env, me);
  if (p === '/api/ai-usage' && M === 'GET') return aiUsageReport(env, me);

  // shared object library + personal objects
  if (p === '/api/objects' && M === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT r, owner_id, data, deleted, updated_at FROM objects WHERE owner_id IS NULL OR owner_id = ? ORDER BY r').bind(me.id).all();
    return json({ admin: me.admin, me: me.id, objects: results.map((o) => ({
      r: o.r, shared: o.owner_id === null, mine: o.owner_id === me.id, deleted: !!o.deleted, updated_at: o.updated_at, data: JSON.parse(o.data) })) });
  }
  if (p === '/api/objects/seed' && M === 'POST') {
    needAdmin(me);
    const b = await body(req), list = Array.isArray(b.objects) ? b.objects : [];
    let added = 0;
    for (const o of list.slice(0, 2000)) {
      const d = checkObj(o);
      const r = await env.DB.prepare('INSERT OR IGNORE INTO objects (r, owner_id, data) VALUES (?, NULL, ?)').bind(d.r, JSON.stringify(d)).run();
      added += r.meta.changes || 0;
    }
    return json({ ok: true, added });
  }
  if ((m = /^\/api\/objects\/([A-Za-z0-9_-]{1,80})$/.exec(p))) {
    const r = m[1];
    const row = await env.DB.prepare('SELECT r, owner_id FROM objects WHERE r = ?').bind(r).first();
    const mineKey = r.startsWith('u' + me.id + '-');
    if (M === 'PUT') {
      const b = await body(req), d = checkObj(Object.assign({}, b.data, { r }));
      if (row ? row.owner_id === null : !mineKey) {
        if (!row && !me.admin) bad('Your own objects need an id starting with u' + me.id + '-');
        needAdmin(me);   // the shared library: admins only
        await env.DB.prepare(`INSERT INTO objects (r, owner_id, data, deleted, updated_at) VALUES (?, NULL, ?, 0, datetime('now'))
          ON CONFLICT(r) DO UPDATE SET data = excluded.data, deleted = 0, updated_at = datetime('now')`).bind(r, JSON.stringify(d)).run();
      } else {
        if (row && row.owner_id !== me.id) throw new HttpError(403, 'That object belongs to someone else');
        // an existing row is yours by owner_id (copied objects may carry another site's user number in their id)
        if (!row && !mineKey) bad('Your own objects need an id starting with u' + me.id + '-');
        await env.DB.prepare(`INSERT INTO objects (r, owner_id, data, updated_at) VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(r) DO UPDATE SET data = excluded.data, updated_at = datetime('now')`).bind(r, me.id, JSON.stringify(d)).run();
      }
      return json({ ok: true });
    }
    if (M === 'DELETE') {
      if (!row) {
        // removing a built-in that was never edited: admins record it as removed
        needAdmin(me);
        await env.DB.prepare(`INSERT INTO objects (r, owner_id, data, deleted) VALUES (?, NULL, '{}', 1)`).bind(r).run();
      } else if (row.owner_id === null) {
        const own = await env.DB.prepare('SELECT data FROM objects WHERE r = ?').bind(r).first('data');
        let byMe = false; try { byMe = JSON.parse(own).byId === me.id; } catch {}
        if (!byMe) needAdmin(me);
        await env.DB.prepare(`UPDATE objects SET deleted = 1, updated_at = datetime('now') WHERE r = ?`).bind(r).run();
      } else {
        if (row.owner_id !== me.id) throw new HttpError(403, 'That object belongs to someone else');
        await env.DB.prepare('DELETE FROM objects WHERE r = ?').bind(r).run();
      }
      return json({ ok: true });
    }
  }

  // Space Planner: saved rooms (each user's own)
  if (p === '/api/spaces' && M === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT id, name, created_at, updated_at, length(data) AS bytes,
         json_extract(data, '$.room.w') AS w, json_extract(data, '$.room.d') AS d,
         json_array_length(data, '$.items') AS objs,
         (SELECT json_group_array(json_object('x', json_extract(value, '$.x'), 'y', json_extract(value, '$.y'), 'w', json_extract(value, '$.w'), 'd', json_extract(value, '$.d'), 'n', json_extract(value, '$.n')))
            FROM json_each(data, '$.rooms')) AS rooms,
         (SELECT json_group_array(json_object('x', json_extract(value, '$.x'), 'y', json_extract(value, '$.y'), 'w', json_extract(value, '$.w'), 'd', json_extract(value, '$.d'), 'th', json_extract(value, '$.th')))
            FROM json_each(data, '$.themes')) AS themes
       FROM spaces WHERE owner_id = ? ORDER BY updated_at DESC`).bind(me.id).all();
    // a little summary of each plan so the Open screen can draw previews without loading them all
    const arr = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
    return json({ spaces: results.map((r) => Object.assign(r, { rooms: arr(r.rooms), themes: arr(r.themes) })) });
  }
  if (p === '/api/spaces' && M === 'POST') {
    const b = await body(req), data = checkSpace(b.data);
    const r = await env.DB.prepare('INSERT INTO spaces (owner_id, name, data) VALUES (?, ?, ?)').bind(me.id, cleanName(b.name, 'Untitled room'), data).run();
    return json({ id: r.meta.last_row_id });
  }
  if ((m = /^\/api\/spaces\/(\d+)$/.exec(p))) {
    const row = await env.DB.prepare('SELECT * FROM spaces WHERE id = ? AND owner_id = ?').bind(+m[1], me.id).first();
    if (!row) throw new HttpError(404, 'No such room');
    if (M === 'GET') return json({ space: { id: row.id, name: row.name, data: JSON.parse(row.data), updated_at: row.updated_at } });
    if (M === 'PUT') {
      const b = await body(req);
      await env.DB.prepare(`UPDATE spaces SET name = ?, data = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(cleanName(b.name ?? row.name, row.name), b.data ? checkSpace(b.data) : row.data, row.id).run();
      return json({ ok: true });
    }
    if (M === 'DELETE') { await env.DB.prepare('DELETE FROM spaces WHERE id = ?').bind(row.id).run(); return json({ ok: true }); }
  }
  // Space Planner: shared object groups. Everyone signed in sees them all; only the maker can change or delete one.
  if (p === '/api/sets' && M === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT s.id, s.owner_id, s.name, s.data, s.based_on, s.created_at, s.updated_at, u.username AS by
         FROM sets s LEFT JOIN users u ON u.id = s.owner_id ORDER BY s.created_at DESC`).all();
    return json({ sets: results.map((r) => ({ id: r.id, name: r.name, by: r.by, mine: r.owner_id === me.id, based_on: r.based_on,
      created_at: r.created_at, updated_at: r.updated_at, data: JSON.parse(r.data) })) });
  }
  if (p === '/api/sets' && M === 'POST') {
    const b = await body(req), data = checkSet(b.data), name = cleanName(b.name, 'My group');
    await uniqueSetName(env, name, 0);
    const r = await env.DB.prepare('INSERT INTO sets (owner_id, name, data, based_on) VALUES (?, ?, ?, ?)')
      .bind(me.id, name, data, b.based_on ? String(b.based_on).slice(0, 80) : null).run();
    return json({ id: r.meta.last_row_id });
  }
  if ((m = /^\/api\/sets\/(\d+)$/.exec(p))) {
    const row = await env.DB.prepare('SELECT id, owner_id, name FROM sets WHERE id = ?').bind(+m[1]).first();
    if (!row) throw new HttpError(404, 'That group no longer exists');
    if (row.owner_id !== me.id) throw new HttpError(403, 'Only the person who made this group can change or delete it');
    if (M === 'PUT') {
      const b = await body(req), name = cleanName(b.name ?? row.name, row.name);
      await uniqueSetName(env, name, row.id);
      await env.DB.prepare(`UPDATE sets SET name = ?, data = ?, updated_at = datetime('now') WHERE id = ?`)
        .bind(name, checkSet(b.data), row.id).run();
      return json({ ok: true });
    }
    if (M === 'DELETE') { await env.DB.prepare('DELETE FROM sets WHERE id = ?').bind(row.id).run(); return json({ ok: true }); }
  }
  if (p === '/api/logout' && M === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.tokenHash).run();
    return json({ ok: true });
  }
  if (p === '/api/password' && M === 'POST') {
    const b = await body(req);
    const row = await env.DB.prepare('SELECT pw FROM users WHERE id = ?').bind(me.id).first();
    if (!(await checkPw(String(b.current || ''), row.pw))) throw new HttpError(403, 'Current password is wrong');
    if (String(b.password || '').length < 6) bad('New password must be at least 6 characters');
    await env.DB.prepare('UPDATE users SET pw = ? WHERE id = ?').bind(await hashPw(String(b.password)), me.id).run();
    return json({ ok: true });
  }

  // layouts
  if (p === '/api/layouts' && M === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT l.id, l.name, l.owner_id, u.username AS owner, l.based_on, b.name AS based_on_name, bu.username AS based_on_owner,
              l.created_at, l.updated_at, length(l.data) AS bytes
         FROM layouts l JOIN users u ON u.id = l.owner_id
         LEFT JOIN layouts b ON b.id = l.based_on LEFT JOIN users bu ON bu.id = b.owner_id
        ORDER BY l.updated_at DESC`).all();
    return json({ layouts: results });
  }
  if (p === '/api/layouts' && M === 'POST') {
    const b = await body(req), data = checkData(b.data), name = cleanName(b.name, 'Untitled warehouse');
    const basedOn = Number.isInteger(b.based_on) ? b.based_on : null;
    const r = await env.DB.prepare('INSERT INTO layouts (owner_id, name, data, based_on) VALUES (?, ?, ?, ?) RETURNING id, created_at, updated_at')
      .bind(me.id, name, data, basedOn).first();
    await addVersion(env, r.id, me.id, name, data);
    return json({ layout: { id: r.id, name, owner_id: me.id, owner: me.username, based_on: basedOn, updated_at: r.updated_at } }, 201);
  }
  if ((m = /^\/api\/layouts\/(\d+)$/.exec(p))) {
    const id = +m[1];
    const row = await env.DB.prepare(
      `SELECT l.*, u.username AS owner FROM layouts l JOIN users u ON u.id = l.owner_id WHERE l.id = ?`).bind(id).first();
    if (!row) throw new HttpError(404, 'That layout no longer exists');
    if (M === 'GET') return json({ layout: { ...row, data: JSON.parse(row.data) } });
    if (row.owner_id !== me.id) throw new HttpError(403, "Only the owner can change this layout — save it as your own copy instead");
    if (M === 'PUT') {
      const b = await body(req);
      const name = cleanName(b.name, row.name);
      if (b.data === undefined) { // rename only
        await env.DB.prepare(`UPDATE layouts SET name = ?, updated_at = datetime('now') WHERE id = ?`).bind(name, id).run();
        return json({ ok: true, name });
      }
      const data = checkData(b.data);
      const r = await env.DB.prepare(`UPDATE layouts SET name = ?, data = ?, updated_at = datetime('now') WHERE id = ? RETURNING updated_at`).bind(name, data, id).first();
      await addVersion(env, id, me.id, name, data);
      return json({ ok: true, name, updated_at: r.updated_at });
    }
    if (M === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM versions WHERE layout_id = ?').bind(id),
        env.DB.prepare('DELETE FROM layouts WHERE id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
  }
  if ((m = /^\/api\/layouts\/(\d+)\/versions$/.exec(p)) && M === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT v.id, v.name, v.created_at, u.username AS by, length(v.data) AS bytes
         FROM versions v LEFT JOIN users u ON u.id = v.user_id WHERE v.layout_id = ? ORDER BY v.id DESC`).bind(+m[1]).all();
    return json({ versions: results });
  }
  if ((m = /^\/api\/versions\/(\d+)$/.exec(p)) && M === 'GET') {
    const v = await env.DB.prepare('SELECT id, layout_id, name, data, created_at FROM versions WHERE id = ?').bind(+m[1]).first();
    if (!v) throw new HttpError(404, 'That version no longer exists');
    return json({ version: { ...v, data: JSON.parse(v.data) } });
  }

  // admin: users
  if (p === '/api/users' && M === 'GET') {
    needAdmin(me);
    const { results } = await env.DB.prepare(
      `SELECT u.id, u.username, u.is_admin, u.created_at, (SELECT COUNT(*) FROM layouts l WHERE l.owner_id = u.id) AS layouts,
              (SELECT COUNT(*) FROM spaces s WHERE s.owner_id = u.id) AS spaces
         FROM users u ORDER BY u.username`).all();
    return json({ users: results.map((u) => ({ ...u, is_admin: !!u.is_admin })) });
  }
  if (p === '/api/users' && M === 'POST') {
    needAdmin(me);
    const b = await body(req), username = String(b.username || '').trim();
    if (!/^[A-Za-z0-9_.-]{2,32}$/.test(username)) bad('Usernames are 2–32 letters, numbers, dots, dashes or underscores');
    if (String(b.password || '').length < 6) bad('Password must be at least 6 characters');
    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE username = ?').bind(username).first();
    if (exists) bad('That username is taken');
    await env.DB.prepare('INSERT INTO users (username, pw, is_admin) VALUES (?, ?, ?)').bind(username, await hashPw(String(b.password)), b.admin ? 1 : 0).run();
    return json({ ok: true }, 201);
  }
  if ((m = /^\/api\/users\/(\d+)$/.exec(p))) {
    needAdmin(me);
    const id = +m[1];
    const u = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(id).first();
    if (!u) throw new HttpError(404, 'No such user');
    if (M === 'PUT') {
      const b = await body(req);
      if (b.password !== undefined) {
        if (String(b.password).length < 6) bad('Password must be at least 6 characters');
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET pw = ? WHERE id = ?').bind(await hashPw(String(b.password)), id),
          env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id), // sign them out everywhere
        ]);
      }
      return json({ ok: true });
    }
    if (M === 'DELETE') {
      if (id === me.id) bad("You can't remove your own account");
      await env.DB.batch([
        env.DB.prepare('DELETE FROM versions WHERE layout_id IN (SELECT id FROM layouts WHERE owner_id = ?)').bind(id),
        env.DB.prepare('DELETE FROM layouts WHERE owner_id = ?').bind(id),
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id),
        env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
  }

  // admin: usage
  if (p === '/api/usage' && M === 'GET') { needAdmin(me); return json(await usage(env)); }

  throw new HttpError(404, 'Not found');
}

// custom group names are unique (ignoring case and extra spaces); the app also keeps them clear of the ready-made names
async function uniqueSetName(env, name, exceptId) {
  const hit = await env.DB.prepare('SELECT id FROM sets WHERE name = ? COLLATE NOCASE AND id != ?').bind(name, exceptId).first();
  if (hit) throw new HttpError(409, 'There is already a group called "' + name + '". Pick a different name.');
}
function checkSet(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.p) || !d.p.length) bad('A group needs at least one object');
  if (d.p.length > 80) bad('A group can have up to 80 objects');
  const num = (v) => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1000;
  const p = d.p.map((q) => {
    if (!Array.isArray(q) || typeof q[0] !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(q[0]) || !num(q[1]) || !num(q[2])) bad('One of the objects in the group is not valid');
    return [q[0], Math.round(q[1] * 100) / 100, Math.round(q[2] * 100) / 100, ((q[3] | 0) % 4 + 4) % 4];
  });
  const out = { col: /^#[0-9a-fA-F]{6}$/.test(d.col || '') ? d.col : '#2f9e6a', no: String(d.no || '').slice(0, 400), p, defs: {} };
  if (d.defs && typeof d.defs === 'object') for (const r of Object.keys(d.defs).slice(0, 80)) if (p.some((q) => q[0] === r)) out.defs[r] = d.defs[r];
  const s = JSON.stringify(out);
  if (s.length > 200_000) throw new HttpError(413, 'That group is too large to save');
  return s;
}
function checkObj(o) {
  if (!o || typeof o !== 'object') bad('Object data is missing');
  const r = String(o.r || ''), n = String(o.n || '').trim().slice(0, 80), c = String(o.c || '').trim().slice(0, 60);
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(r)) bad('Bad object id');
  if (!n || !c) bad('An object needs a name and a category');
  const w = +o.w, d = +o.d;
  if (!(w > 0 && w <= 200 && d > 0 && d <= 200)) bad('Width and depth must be between 0 and 200 ft');
  const s = JSON.stringify(Object.assign({}, o, { r, n, c, w, d }));
  if (s.length > 60000) throw new HttpError(413, 'That object is too large');
  return JSON.parse(s);
}
function checkSpace(d) {
  if (!d || typeof d !== 'object' || !d.room || !Array.isArray(d.items)) bad('Room data is missing');
  const s = JSON.stringify(d);
  if (s.length > MAX_LAYOUT_BYTES) throw new HttpError(413, 'That room is too large to save');
  return s;
}
function pub(u) { return { id: u.id, username: u.username, admin: u.admin }; }

// ---------- floor plan reading (test site only) ----------
// The floor plan builder sends a drawing and a prompt; this asks Claude and returns the text.
// It only works where an ANTHROPIC_API_KEY secret exists, and the deploy workflow sets that on the test and live backends.
const PLAN_MODELS = ['claude-haiku-5-5', 'claude-opus-5-5'];
const MAX_PLAN_BYTES = 16_000_000;
async function readPlan(req, env) {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "Floor plan reading isn't set up on this site yet");
  const text = await req.text();
  if (text.length > MAX_PLAN_BYTES) throw new HttpError(413, 'That drawing is too large to send');
  let b; try { b = JSON.parse(text); } catch { bad('Bad request'); }
  const prompt = String(b.prompt || '');
  if (!prompt) bad('Missing prompt');
  const model = PLAN_MODELS.includes(b.model) ? b.model : PLAN_MODELS[0];
  const images = (Array.isArray(b.images) ? b.images : []).slice(0, 4).filter((im) =>
    im && /^image\/(png|jpeg|webp|gif)$/.test(im.media_type) && typeof im.data === 'string');
  const content = images.map((im) => ({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } }));
  content.push({ type: 'text', text: prompt });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model, max_tokens: Math.min(16000, Math.max(256, +b.max_tokens || 8000)), messages: [{ role: 'user', content }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, 'Claude: ' + ((j.error && j.error.message) || ('error ' + r.status)));
  const out = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  return json({ text: out, truncated: j.stop_reason === 'max_tokens', usage: j.usage || null });
}

// Room Designer: Claude designs a themed area. The app sends the instructions (the library part is the same for every
// area of a theme, so it's cached) and the area; Claude answers with a design plan the app then places. Each call is
// logged in ai_usage with job_id 0 so it shows in the day's Claude spend, and there's a daily cap per person.
const DESIGN_DAILY = 80;
async function design(req, env, me) {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "Room Designer isn't set up on this site yet");
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ai_usage WHERE user_id = ? AND job_id = 0 AND created_at > datetime('now', '-1 day')`).bind(me.id).first('n');
  if (n >= DESIGN_DAILY) throw new HttpError(429, `Room Designer has made ${DESIGN_DAILY} drafts for you in the last day. Try again tomorrow.`);
  const b = await body(req), system = String(b.system || ''), prompt = String(b.prompt || '');
  if (!prompt || system.length > 300000 || prompt.length > 100000) bad('Bad request');
  const r = await fetch((env.ANTHROPIC_BASE || 'https://api.anthropic.com') + '/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: AI_MODEL, max_tokens: 8000, system: system ? [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }] : undefined,
      messages: [{ role: 'user', content: prompt }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, 'Claude: ' + ((j.error && j.error.message) || ('error ' + r.status)));
  const u = j.usage || {}, v = { in: u.input_tokens || 0, out: u.output_tokens || 0, cw: u.cache_creation_input_tokens || 0, cr: u.cache_read_input_tokens || 0 };
  const cost = (v.in * AI_PRICE.in + v.out * AI_PRICE.out + v.cw * AI_PRICE.cw + v.cr * AI_PRICE.cr) / 1e6;
  await env.DB.prepare('INSERT INTO ai_usage (job_id, user_id, in_tok, out_tok, cw_tok, cr_tok, searches, fetches, cost) VALUES (0, ?, ?, ?, ?, ?, 0, 0, ?)')
    .bind(me.id, v.in, v.out, v.cw, v.cr, cost).run();
  const out = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
  return json({ text: out, truncated: j.stop_reason === 'max_tokens', cost });
}

async function login(req, env) {
  const b = await body(req), username = String(b.username || '').trim(), pw = String(b.password || '');
  if (!username || !pw) bad('Enter your username and password');
  const fails = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM login_fails WHERE username = ? AND at > datetime('now', ?)`).bind(username, `-${FAIL_WINDOW_MIN} minutes`).first('n');
  if (fails >= FAIL_LIMIT) throw new HttpError(429, `Too many tries — wait ${FAIL_WINDOW_MIN} minutes and try again`);
  const u = await env.DB.prepare('SELECT id, username, pw, is_admin FROM users WHERE username = ?').bind(username).first();
  if (!u || !(await checkPw(pw, u.pw))) {
    await env.DB.prepare('INSERT INTO login_fails (username) VALUES (?)').bind(username).run();
    throw new HttpError(401, 'Wrong username or password');
  }
  const token = b64u(crypto.getRandomValues(new Uint8Array(32)));
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', ?))`).bind(await sha256(token), u.id, `+${SESSION_DAYS} days`),
    env.DB.prepare(`DELETE FROM sessions WHERE expires_at < datetime('now')`),
    env.DB.prepare(`DELETE FROM login_fails WHERE username = ? OR at < datetime('now', '-1 day')`).bind(username),
  ]);
  return json({ token, user: { id: u.id, username: u.username, admin: !!u.is_admin } });
}

async function addVersion(env, layoutId, userId, name, data) {
  await env.DB.batch([
    env.DB.prepare('INSERT INTO versions (layout_id, user_id, name, data) VALUES (?, ?, ?, ?)').bind(layoutId, userId, name, data),
    env.DB.prepare(`DELETE FROM versions WHERE layout_id = ? AND id NOT IN (SELECT id FROM versions WHERE layout_id = ? ORDER BY id DESC LIMIT ${MAX_VERSIONS})`).bind(layoutId, layoutId),
  ]);
}

async function usage(env) {
  const out = { limits: LIMITS, storageBytes: null, today: null, note: null, resetsAt: null };
  // database size comes back with every D1 query result
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM layouts').run();
  out.storageBytes = r.meta && (r.meta.size_after ?? r.meta.db_size ?? null);
  out.layouts = r.results?.[0]?.n ?? null;
  const now = new Date(), day = now.toISOString().slice(0, 10);
  const reset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  out.resetsAt = reset.toISOString();
  if (!env.CF_ANALYTICS_TOKEN || !env.CF_ACCOUNT_ID) { out.note = 'Daily usage needs the analytics token'; return out; }
  const q = `query($acc: String!, $day: Date!) { viewer { accounts(filter: { accountTag: $acc }) {
      d1AnalyticsAdaptiveGroups(limit: 1000, filter: { date: $day }) { sum { rowsRead rowsWritten readQueries writeQueries } }
      workersInvocationsAdaptive(limit: 1000, filter: { date: $day }) { sum { requests } }
    } } }`;
  try {
    const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.CF_ANALYTICS_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: q, variables: { acc: env.CF_ACCOUNT_ID, day } }),
    });
    const j = await res.json();
    if (j.errors?.length) { out.note = 'Cloudflare analytics: ' + j.errors[0].message; return out; }
    const acc = j.data?.viewer?.accounts?.[0] || {};
    const sum = (arr, k) => (arr || []).reduce((a, g) => a + (g.sum?.[k] || 0), 0);
    out.today = {
      rowsRead: sum(acc.d1AnalyticsAdaptiveGroups, 'rowsRead'),
      rowsWritten: sum(acc.d1AnalyticsAdaptiveGroups, 'rowsWritten'),
      requests: sum(acc.workersInvocationsAdaptive, 'requests'),
    };
  } catch (e) {
    out.note = 'Could not reach Cloudflare analytics';
  }
  return out;
}

// ---------- new objects made with Claude (test site only) ----------
// The app sends a description (and links or a photo); Claude researches it with web search and fetch,
// then answers by calling save_object with the definition, a plan drawing and a 3D model made of plain shapes.
// The stream from the API is passed straight through to the app, which shows progress and asks to continue
// when the API pauses a long turn. Nothing Claude writes is ever run as code: the app draws the shapes.
const AI_MODEL = 'claude-opus-5-5', AI_DAILY = 25, MAX_AI_BYTES = 8_000_000;
const AI_FINISH = ['matte', 'gloss', 'metal', 'chrome', 'wood', 'fabric', 'rubber', 'glass', 'glow', 'screen', 'net'];
const AI_GUIDE = `You add new objects to Cave Space Planner, an app for planning garages, shops, man caves and other big rooms in 2D and walking through them in 3D.

Someone describes an item (and may give links or a photo). Research it, work out its real-world details, and finish by calling save_object exactly once. Write nothing else to the user except a one-line status before each research step.

How to work:
1. Research. If links were given, fetch them first. Otherwise search for the item (a typical current model if it's generic) and read one or two spec pages or manuals. Use at most about 4 searches and 4 fetches. Prefer manufacturer spec sheets.
2. Size: footprint width (left to right as you face its front) and depth, in feet, rounded to the nearest 0.25. Height in feet. "Front" is the side a person faces to use it. If it needs a minimum ceiling height to work (a lift, a hoop, a tall machine), give it.
3. Clearance: the empty space in feet needed to use and service it, as [front, back, left, right]. Back is 0 when it can stand against a wall. Be practical, not generous: chairs pulled out, doors swinging open, an operator standing, stock fed in.
4. Ceiling items (lights, fans, speakers, heaters, projectors hung up) set ceiling true. Give reach (how far its effect covers around it, in feet) and drop (how far it hangs below the ceiling).
5. Power: volts 0 (none), 120, 240 or "3ph" (240V three-phase), the typical running watts, and own_circuit true when it should have a dedicated circuit (most 240V machines, motors over about 1 hp, anything over about 1,400 W at 120V, refrigeration, heaters).
6. Utilities: water (plumbing in or out), vent (needs exhaust or ducting), gas (compressed gas or air lines).
7. Safety tags: pick only tags from the list below that clearly apply. Many objects have none. Tag kinds: "gives off" a hazard, "sensitive to" hazards, "needs" a rule, "is a safety item", "safety minimum clearance".
8. Category: exactly one name from the category list. Ceiling items go in a ceiling category.
9. Cost: a typical new price range in US dollars.
10. Note: one or two plain sentences a planner would want to know (what to watch for when placing it). No marketing.
11. guesses: short phrases naming any value you estimated rather than found, e.g. "height estimated from the photo". sources: the pages you used.

Plan drawing (pv): an architectural top-down symbol, like a furniture plan. Coordinates in feet, origin at the centre of the footprint, x to the right, y toward the FRONT (front is +y, the bottom of the drawing). Keep everything inside x in [-w/2, w/2] and y in [-d/2, d/2]. Start with the outline of the footprint, then add the few features that make it recognisable from above: seats, doors, worktops, burners, screens, wheels, posts. Use 6 to 40 shapes. Ink is #3d3b36 with stroke width about 0.07; fills are white, light greys, or a soft tint of the object's real colour. Shapes: rect {x,y,w,h,rx} (x,y is the top-left corner), circ {x,y,r} (centre), ell {x,y,rx,ry}, line {x1,y1,x2,y2}, poly {pts:[x1,y1,x2,y2,...], closed}. Optional on each: f (fill hex or "none"), k (stroke hex or "none"), sw (stroke width).

3D model (m3): a recognisable model built from simple parts, like a well-made low-poly game asset. Units are feet. Origin is the centre of the footprint at the floor; x to the right, y up, z toward the FRONT (front is +z). For box and cyl parts, y is the BOTTOM of the part; for sph it's the centre. For ceiling items y is measured DOWNWARD from the ceiling to the top of the part (sph: to its centre). Parts: box sz [width, height, depth]; cyl sz [top radius, bottom radius, height] (a cone has top radius 0); sph sz [radius]. Optional rot [x, y, z] in degrees about the part's centre (rot [90,0,0] lays a cylinder along z, [0,0,90] along x). c is a hex colour and fin one of: ${AI_FINISH.join(', ')} (glow for lamps and LEDs, screen for displays, glass is see-through, net draws the part as netting: a cyl becomes a diamond-mesh tube like a basketball net, a box a flat grid like a goal or batting-cage net). Use 12 to 90 parts. Stay inside the footprint and the height. Get the proportions and the big recognisable features right (legs, drawers, handles, screens, wheels, columns, hoses) and use realistic colours.

Example save_object input for a pro rolling tool chest (6 x 2 ft, 5 ft tall), trimmed:
{"name":"Rolling tool chest — pro","category":"Workshop","ceiling":false,"w":6,"d":2,"h":5,"min_ceiling":0,"clearance":[3,0,0.5,0.5],"power":{"volts":120,"watts":200,"own_circuit":false},"utilities":{"water":false,"vent":false,"gas":false},"tags":[],"cost":[2000,8000],"note":"Drawers open about 2 ft, so keep a 3 ft aisle in front. Many have a power strip in the top.","guesses":["watts are for the built-in power strip"],"sources":[{"title":"Maker spec sheet","url":"https://example.com/spec"}],
"pv":[{"s":"rect","x":-3,"y":-1,"w":6,"h":2,"rx":0.1,"f":"#f4e3e1"},{"s":"line","x1":-2.9,"y1":0.75,"x2":2.9,"y2":0.75},{"s":"rect","x":-2.6,"y":0.8,"w":1.6,"h":0.12,"f":"#3d3b36"},{"s":"rect","x":1,"y":0.8,"w":1.6,"h":0.12,"f":"#3d3b36"}],
"m3":[{"s":"box","x":0,"y":0.35,"z":0,"sz":[6,4.4,2],"c":"#c0392b","fin":"gloss"},{"s":"box","x":0,"y":4.75,"z":0,"sz":[6.05,0.1,2.05],"c":"#2b2b2b","fin":"rubber"},{"s":"box","x":-1.5,"y":3.9,"z":1.01,"sz":[2.6,0.35,0.02],"c":"#a8231a","fin":"gloss"},{"s":"box","x":-1.5,"y":4.05,"z":1.04,"sz":[2.2,0.05,0.05],"c":"#d7dadd","fin":"chrome"},{"s":"cyl","x":-2.7,"y":0,"z":0.7,"sz":[0.18,0.18,0.12],"rot":[0,0,90],"c":"#222222","fin":"rubber"}]}

Example for a ceiling light (2 x 2 ft flat panel): ceiling true, reach 8, drop 0, m3 [{"s":"box","x":0,"y":0,"z":0,"sz":[2,0.12,2],"c":"#e9e9e6","fin":"matte"},{"s":"box","x":0,"y":0.12,"z":0,"sz":[1.85,0.01,1.85],"c":"#fff4dc","fin":"glow"}].

If the person asks for changes after seeing your object, change what they asked (research again only if needed) and call save_object again with the whole object.`;

const AI_TOOL = {
  name: 'save_object', description: 'Save the finished object. Call exactly once, with every field.',
  input_schema: { type: 'object', additionalProperties: false,
    required: ['name', 'category', 'ceiling', 'w', 'd', 'h', 'clearance', 'power', 'utilities', 'tags', 'cost', 'note', 'guesses', 'sources', 'pv', 'm3'],
    properties: {
      name: { type: 'string', description: 'Short plain name, like a catalogue line: "Knee mill — 3-phase"' },
      category: { type: 'string' }, ceiling: { type: 'boolean' },
      w: { type: 'number' }, d: { type: 'number' }, h: { type: 'number' }, min_ceiling: { type: 'number' },
      clearance: { type: 'array', items: { type: 'number' }, description: '[front, back, left, right] in ft' },
      reach: { type: 'number' }, drop: { type: 'number' },
      power: { type: 'object', properties: { volts: { enum: [0, 120, 240, '3ph'] }, watts: { type: 'number' }, own_circuit: { type: 'boolean' } }, required: ['volts', 'watts', 'own_circuit'] },
      utilities: { type: 'object', properties: { water: { type: 'boolean' }, vent: { type: 'boolean' }, gas: { type: 'boolean' } }, required: ['water', 'vent', 'gas'] },
      tags: { type: 'array', items: { type: 'string' } },
      cost: { type: 'array', items: { type: 'number' }, description: '[low, high] USD' },
      note: { type: 'string' }, guesses: { type: 'array', items: { type: 'string' } },
      sources: { type: 'array', items: { type: 'object', properties: { title: { type: 'string' }, url: { type: 'string' } } } },
      pv: { type: 'array', items: { type: 'object' }, description: 'Plan drawing shapes' },
      m3: { type: 'array', items: { type: 'object' }, description: '3D model parts' },
    } },
};

function aiSystem(spec) {
  const s = spec && typeof spec === 'object' ? spec : {};
  const list = (a, n) => (Array.isArray(a) ? a : []).slice(0, n);
  const str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
  const cats = list(s.cats, 60).map((c) => '- ' + str(c, 60)).join('\n');
  const ceil = list(s.ceilCats, 20).map((c) => '- ' + str(c, 60)).join('\n');
  const tags = list(s.tags, 80).map((t) => Array.isArray(t) ? `- ${str(t[0], 20)} (${str(t[1], 30)}): ${str(t[2], 60)}${t[3] ? ' — ' + str(t[3], 120) : ''}` : '').join('\n');
  return `${AI_GUIDE}\n\nFloor categories:\n${cats}\n\nCeiling categories:\n${ceil}\n\nSafety tags (id (kind): meaning):\n${tags}`;
}

async function aiStart(env, me) {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "Making objects with Claude isn't set up on this site yet");
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ai_jobs WHERE user_id = ? AND created_at > datetime('now', '-1 day')`).bind(me.id).first('n');
  if (n >= AI_DAILY) throw new HttpError(429, `You've made ${AI_DAILY} objects with Claude in the last day. Try again tomorrow.`);
  const r = await env.DB.prepare('INSERT INTO ai_jobs (user_id) VALUES (?)').bind(me.id).run();
  return json({ job: r.meta.last_row_id, left: AI_DAILY - n - 1 });
}
async function aiJob(env, me, id) {
  const row = await env.DB.prepare(`SELECT id, obj_r FROM ai_jobs WHERE id = ? AND user_id = ? AND created_at > datetime('now', '-1 day')`).bind(+id || 0, me.id).first();
  if (!row) throw new HttpError(403, 'That Claude run has expired. Start again.');
  return row;
}
async function aiDraft(req, env, me) {
  if (!env.ANTHROPIC_API_KEY) throw new HttpError(503, "Making objects with Claude isn't set up on this site yet");
  const text = await req.text();
  if (text.length > MAX_AI_BYTES) throw new HttpError(413, 'That request is too large');
  let b; try { b = JSON.parse(text); } catch { bad('Bad request'); }
  await aiJob(env, me, b.job);
  const msgs = Array.isArray(b.messages) ? b.messages : [];
  if (!msgs.length || msgs.length > 40 || msgs.some((m) => !m || (m.role !== 'user' && m.role !== 'assistant'))) bad('Bad conversation');
  const r = await fetch((env.ANTHROPIC_BASE || 'https://api.anthropic.com') + '/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: AI_MODEL, max_tokens: 32000, stream: true, system: aiSystem(b.spec), messages: msgs,
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 },
        { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 5, max_content_tokens: 30000 }, AI_TOOL],
    }),
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new HttpError(502, 'Claude: ' + ((j.error && j.error.message) || ('error ' + r.status))); }
  return new Response(r.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}

// the shapes Claude drew: only known shapes, numbers and colours get through
function aiNum(v, lo, hi) { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 1000) / 1000)) : null; }
const aiHex = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : null;
function aiPv(list) {
  const out = [];
  for (const q of (Array.isArray(list) ? list : []).slice(0, 160)) {
    if (!q || typeof q !== 'object') continue;
    const n = (k, lo = -200, hi = 200) => aiNum(q[k], lo, hi), o = { s: q.s };
    if (q.s === 'rect') Object.assign(o, { x: n('x'), y: n('y'), w: n('w', 0), h: n('h', 0), rx: n('rx', 0, 50) || 0 });
    else if (q.s === 'circ') Object.assign(o, { x: n('x'), y: n('y'), r: n('r', 0) });
    else if (q.s === 'ell') Object.assign(o, { x: n('x'), y: n('y'), rx: n('rx', 0), ry: n('ry', 0) });
    else if (q.s === 'line') Object.assign(o, { x1: n('x1'), y1: n('y1'), x2: n('x2'), y2: n('y2') });
    else if (q.s === 'poly') { const p = (Array.isArray(q.pts) ? q.pts : []).slice(0, 80).map((v) => aiNum(v, -200, 200)); if (p.length < 4 || p.length % 2 || p.some((v) => v === null)) continue; o.pts = p; o.closed = !!q.closed; }
    else continue;
    if (Object.values(o).some((v) => v === null)) continue;
    const f = q.f === 'none' ? 'none' : aiHex(q.f), k = q.k === 'none' ? 'none' : aiHex(q.k), sw = aiNum(q.sw, 0, 2);
    if (f) o.f = f; if (k) o.k = k; if (sw !== null) o.sw = sw;
    out.push(o);
  }
  return out;
}
function aiM3(list) {
  const out = [];
  for (const q of (Array.isArray(list) ? list : []).slice(0, 200)) {
    if (!q || typeof q !== 'object' || !['box', 'cyl', 'sph'].includes(q.s)) continue;
    const sz = (Array.isArray(q.sz) ? q.sz : []).slice(0, 3).map((v) => aiNum(v, 0, 200));
    if (sz.length < (q.s === 'sph' ? 1 : 3) || sz.some((v) => v === null)) continue;
    const o = { s: q.s, x: aiNum(q.x, -200, 200), y: aiNum(q.y, -200, 200), z: aiNum(q.z, -200, 200), sz };
    if (o.x === null || o.y === null || o.z === null) continue;
    if (Array.isArray(q.rot)) { const r = q.rot.slice(0, 3).map((v) => aiNum(v, -360, 360) || 0); while (r.length < 3) r.push(0); if (r.some((v) => v)) o.rot = r; }
    o.c = aiHex(q.c) || '#9a958b'; o.fin = AI_FINISH.includes(q.fin) ? q.fin : 'matte';
    out.push(o);
  }
  return out;
}
async function aiSave(req, env, me) {
  const b = await body(req), job = await aiJob(env, me, b.job);
  if (job.obj_r) bad('That object is already in the library');
  const r = 'ai-' + job.id, d = checkObj(Object.assign({}, b.data, { r }));
  d.pv = aiPv(d.pv); d.m3 = aiM3(d.m3); d.ai = 1; d.by = me.username; d.byId = me.id;
  for (const k of ['pvd', 'm3d']) d[k] = (Array.isArray(d[k]) ? d[k] : []).slice(0, 3).map((v) => aiNum(v, 0.01, 200) || 1);
  d.src = (Array.isArray(d.src) ? d.src : []).slice(0, 8).map((s) => ({ title: String((s && s.title) || '').slice(0, 120), url: /^https?:\/\//.test(String(s && s.url)) ? String(s.url).slice(0, 500) : '' })).filter((s) => s.url);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO objects (r, owner_id, data, updated_at) VALUES (?, NULL, ?, datetime('now'))`).bind(r, JSON.stringify(d)),
    env.DB.prepare('UPDATE ai_jobs SET obj_r = ? WHERE id = ?').bind(r, job.id),
  ]);
  return json({ ok: true, r });
}

// what each Claude call used, reported by the app from the end of the stream; priced at Opus 5.5 list prices
const AI_PRICE = { in: 4, out: 20, cw: 5, cr: 0.2, search: 0.01 };   // $ per million tokens; $ per search
async function aiUsage(req, env, me) {
  const b = await body(req); await aiJob(env, me, b.job);
  const u = b.usage || {}, n = (k) => Math.max(0, Math.min(5_000_000, Math.round(+u[k] || 0)));
  const v = { in: n('in'), out: n('out'), cw: n('cw'), cr: n('cr'), s: Math.min(50, n('s')), f: Math.min(50, n('f')) };
  const cost = (v.in * AI_PRICE.in + v.out * AI_PRICE.out + v.cw * AI_PRICE.cw + v.cr * AI_PRICE.cr) / 1e6 + v.s * AI_PRICE.search;
  await env.DB.prepare('INSERT INTO ai_usage (job_id, user_id, in_tok, out_tok, cw_tok, cr_tok, searches, fetches, cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(+b.job, me.id, v.in, v.out, v.cw, v.cr, v.s, v.f, cost).run();
  return json({ ok: true, cost });
}
async function aiUsageReport(env, me) {
  const runs = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ai_jobs WHERE user_id = ? AND created_at > datetime('now', '-1 day')`).bind(me.id).first('n');
  const out = { daily: AI_DAILY, left: Math.max(0, AI_DAILY - runs), on: !!env.ANTHROPIC_API_KEY, admin: me.admin };
  const sum = async (where, bind) => env.DB.prepare(`SELECT COUNT(DISTINCT job_id) AS runs, COALESCE(SUM(cost),0) AS cost, COALESCE(SUM(in_tok+cw_tok+cr_tok),0) AS tin,
      COALESCE(SUM(out_tok),0) AS tout, COALESCE(SUM(searches),0) AS searches, COALESCE(SUM(fetches),0) AS fetches FROM ai_usage WHERE ${where}`).bind(...bind).first();
  const mineWhere = me.admin ? '1=1' : 'user_id = ?', mb = me.admin ? [] : [me.id];
  out.today = await sum(`${mineWhere} AND created_at >= date('now')`, mb);
  out.month = await sum(`${mineWhere} AND created_at >= date('now', 'start of month')`, mb);
  out.total = await sum(mineWhere, mb);
  if (me.admin) {
    out.people = (await env.DB.prepare(`SELECT u.username, COUNT(DISTINCT a.job_id) AS runs, SUM(a.cost) AS cost FROM ai_usage a JOIN users u ON u.id = a.user_id
      WHERE a.created_at >= date('now', 'start of month') GROUP BY a.user_id ORDER BY cost DESC LIMIT 50`).all()).results;
  }
  out.recent = (await env.DB.prepare(`SELECT j.id, u.username, j.created_at, j.obj_r, json_extract(o.data, '$.n') AS name,
      COALESCE(SUM(a.cost),0) AS cost, COALESCE(SUM(a.in_tok+a.cw_tok+a.cr_tok),0) AS tin, COALESCE(SUM(a.out_tok),0) AS tout, COALESCE(SUM(a.searches),0) AS searches
    FROM ai_jobs j JOIN users u ON u.id = j.user_id LEFT JOIN ai_usage a ON a.job_id = j.id LEFT JOIN objects o ON o.r = j.obj_r
    WHERE ${me.admin ? '1=1' : 'j.user_id = ?'} GROUP BY j.id ORDER BY j.id DESC LIMIT 12`).bind(...mb).all()).results;
  return json(out);
}
