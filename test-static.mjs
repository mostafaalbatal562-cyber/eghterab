/* The two front ends open from the address a person types.

   He typed localhost:8787/control without the trailing slash. The server handed back index.html,
   which asks for style.css, config.js and app.js by relative name — so the browser looked for them
   at the root, got 404 for all three, and the tab sat there white with the right title. This boots
   the real server and does what the browser does: ask for each address, follow the redirect, then
   fetch every asset the page names and require an answer for each. */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const PORT = 8809, BASE = `http://127.0.0.1:${PORT}`, DB = '/tmp/eg-static.db';
for (const f of [DB, DB + '-wal', DB + '-shm']) rmSync(f, { force: true });
const srv = spawn(process.execPath, ['--no-warnings', 'server.mjs'], { env: { ...process.env, PORT: String(PORT), EGHTERAB_DB: DB }, stdio: ['ignore', 'pipe', 'pipe'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 80; i++) { try { await fetch(BASE + '/api/config'); break; } catch { await sleep(100); } }

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + JSON.stringify(x) : '')); } };

console.log('\n1. the address without a trailing slash lands on the folder');
for (const p of ['/app', '/control']) {
  const bare = await fetch(BASE + p, { redirect: 'manual' });
  ok(`${p} redirects instead of serving a page whose assets would miss`, bare.status === 301 || bare.status === 302, bare.status);
  ok(`${p} sends him to ${p}/`, (bare.headers.get('location') || '') === p + '/', bare.headers.get('location'));
  const followed = await fetch(BASE + p);
  ok(`${p} ends at the folder address`, followed.url === BASE + p + '/', followed.url);
  ok(`${p}/ is a page`, followed.status === 200 && /text\/html/.test(followed.headers.get('content-type') || ''), followed.status);
}

console.log('\n2. every asset the page asks for answers, from the address he typed');
for (const p of ['/app', '/control']) {
  const page = await fetch(BASE + p + '/');
  const html = await page.text();
  ok(`${p}/index.html carries the title he saw`, /<title>.*Eghterab.*<\/title>/.test(html));
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1])
    .filter((u) => !/^(https?:)?\/\//.test(u) && !u.startsWith('/') && !u.startsWith('#'));
  ok(`${p} names its own files`, refs.length >= 3, refs);
  for (const ref of refs) {
    const target = new URL(ref, page.url).toString();
    const r = await fetch(target);
    const type = r.headers.get('content-type') || '';
    const body = await r.arrayBuffer();
    const wanted = ref.endsWith('.css') ? /text\/css/ : ref.endsWith('.js') ? /javascript/ : /./;
    ok(`${p} ${ref} → 200 with the right type (${body.byteLength} bytes)`, r.status === 200 && body.byteLength > 0 && wanted.test(type), { status: r.status, type, bytes: body.byteLength });
  }
}

console.log('\n3. the page can reach the server');
for (const p of ['/app', '/control']) {
  const cfg = await fetch(BASE + p + '/config.js');
  const text = await cfg.text();
  ok(`${p}/config.js tells the page where the API is`, cfg.status === 200 && /window\.EGHTERAB_API\s*=\s*"http/.test(text), text.slice(0, 80));
}

console.log('\n4. nothing else about the paths');
const root = await fetch(BASE + '/', { redirect: 'manual' });
ok('/ still sends him to the app', root.status === 302 && root.headers.get('location') === '/app/', root.headers.get('location'));
ok('an unknown path under the app folder is a 404, not a crash', (await fetch(BASE + '/app/nope/nope')).status === 404);
ok('a request outside both folders is a 404', (await fetch(BASE + '/nothing-here')).status === 404);
ok('the server is still up after all of that', (await fetch(BASE + '/api/config')).status === 200);

console.log(`\n${pass} passed, ${fail} failed`);
srv.kill();
process.exit(fail ? 1 : 0);
