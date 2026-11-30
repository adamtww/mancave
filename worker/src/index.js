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
        if (!mineKey) bad('Your own objects need an id starting with u' + me.id + '-');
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
        needAdmin(me);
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
      'SELECT id, name, created_at, updated_at, length(data) AS bytes FROM spaces WHERE owner_id = ? ORDER BY updated_at DESC').bind(me.id).all();
    return json({ spaces: results });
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
      `SELECT u.id, u.username, u.is_admin, u.created_at, (SELECT COUNT(*) FROM layouts l WHERE l.owner_id = u.id) AS layouts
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
  if (s.length > 20000) throw new HttpError(413, 'That object is too large');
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
// It only works where an ANTHROPIC_API_KEY secret exists, and the deploy workflow only sets that on the test backend.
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
