// Cloudflare Pages: nothing on the site is served until you're signed in.
// The sign-in is the same account as the apps use: the token from /api/login, kept in localStorage ('cave-token')
// and mirrored in a cookie (cave_tok) so the server can check it on every request.
const OPEN = new Set(['/icon-180.png', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest', '/favicon.ico', '/robots.txt']);
const CHECK_SECS = 300;   // a token that checked out stays trusted this long on this edge

const apiFor = (host) => host.startsWith('test.') ? 'https://mancave-api-test.adamtww.workers.dev' : 'https://mancave-api.adamtww.workers.dev';
const cookie = (req, name) => { const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)')); return m ? decodeURIComponent(m[1]) : ''; };
async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }

async function signedIn(tok, api) {
  if (!tok || !/^[A-Za-z0-9._~-]{16,200}$/.test(tok)) return false;
  const key = new Request('https://auth-check.invalid/' + await sha256(api + '|' + tok));
  const cache = caches.default;
  if (await cache.match(key)) return true;
  let ok = false;
  try { const r = await fetch(api + '/api/me', { headers: { authorization: 'Bearer ' + tok } }); ok = r.ok; } catch { ok = false; }
  if (ok) await cache.put(key, new Response('1', { headers: { 'cache-control': 'max-age=' + CHECK_SECS } }));
  return ok;
}

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  if (OPEN.has(url.pathname)) return ctx.next();
  const api = apiFor(url.hostname), tok = cookie(ctx.request, 'cave_tok');
  if (await signedIn(tok, api)) {
    const res = await ctx.next();
    const out = new Response(res.body, res);
    out.headers.set('cache-control', 'private, no-cache');   // signed-in pages are never kept by shared caches
    return out;
  }
  const page = ctx.request.headers.get('accept')?.includes('text/html') || url.pathname === '/' || !/\.[a-z0-9]+$/i.test(url.pathname);
  if (!page) return new Response('Sign in first', { status: 401, headers: { 'cache-control': 'no-store' } });
  return new Response(loginPage(api, url.hostname.startsWith('test.'), !!tok), { status: 401, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

const loginPage = (api, test, stale) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${test ? 'TEST · ' : ''}Sign in · Space Planner</title><meta name="robots" content="noindex"><link rel="icon" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-180.png">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f2f0eb;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#26251f;padding:24px}
form{width:100%;max-width:380px;background:#fff;border:1px solid #e4e2dc;border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:16px;box-shadow:0 12px 40px rgba(0,0,0,.08)}
h1{margin:0;font-size:24px}.sub{margin:-8px 0 4px;color:#6b675f;font-size:14px}.tag{font-size:12px;font-weight:700;color:#fff;background:#d9466f;border-radius:999px;padding:3px 9px;vertical-align:middle;margin-left:6px}
label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#3d3b35}
input{height:48px;border:1px solid #dedbd3;border-radius:10px;padding:0 14px;font:inherit;font-size:16px;font-weight:400;color:#26251f}input:focus{outline:2px solid #2f7de1;outline-offset:1px;border-color:#2f7de1}
button{height:48px;border:0;border-radius:10px;background:#2f7de1;color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}button:disabled{opacity:.6;cursor:default}
.err{margin:0;min-height:20px;color:#b8362f;font-size:14px}
</style></head><body>
<form id="f"><h1>Space Planner${test ? '<span class="tag">TEST</span>' : ''}</h1><p class="sub">Sign in to continue.</p>
<label>Username<input id="u" autocomplete="username" autocapitalize="off" spellcheck="false" required autofocus></label>
<label>Password<input id="p" type="password" autocomplete="current-password" required></label>
<p class="err" id="e" role="alert"></p><button id="b">Sign in</button></form>
<script>
var API=${JSON.stringify(api)},STALE=${stale ? 'true' : 'false'},AGE=${90 * 86400};
function keep(t){try{localStorage.setItem('cave-token',t)}catch(_){}document.cookie='cave_tok='+encodeURIComponent(t)+'; Path=/; Max-Age='+AGE+'; Secure; SameSite=Lax'}
// already signed in in this browser from before (token only in localStorage): pass it to the server once
(function(){var t=null;try{t=localStorage.getItem('cave-token')}catch(_){}if(STALE){try{localStorage.removeItem('cave-token')}catch(_){}document.cookie='cave_tok=; Path=/; Max-Age=0; Secure; SameSite=Lax'}else if(t){keep(t);location.reload()}})();
document.getElementById('f').onsubmit=function(ev){ev.preventDefault();var b=document.getElementById('b'),e=document.getElementById('e');b.disabled=true;e.textContent='';
 fetch(API+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:document.getElementById('u').value.trim(),password:document.getElementById('p').value})})
 .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok||!j.token)throw new Error(j.error||'Couldn\\u2019t sign in');keep(j.token);location.reload()})})
 .catch(function(x){b.disabled=false;e.textContent=x.message||'Couldn\\u2019t sign in'})};
</script></body></html>`;
