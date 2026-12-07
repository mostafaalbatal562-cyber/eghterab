/* First-owner setup cannot be taken by a stranger.
   Three servers, three situations:
   A. hosted with SETUP_SECRET set: setup needs the secret, and the wrong one is refused.
   B. hosted with no secret: setup is refused outright (fails closed).
   C. his laptop: no DATABASE_URL, no https PUBLIC_URL, so setup stays one click.
   C always runs on SQLite even in the Postgres pass, because the thing under test is the guard,
   not the driver. */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + JSON.stringify(x) : '')); } };

async function boot(port, env, db) {
  for (const f of [db, db + '-wal', db + '-shm']) rmSync(f, { force: true });
  const srv = spawn(process.execPath, ['--no-warnings', 'server.mjs'], { env: { ...process.env, ...env, PORT: String(port), EGHTERAB_DB: db }, stdio: ['ignore', 'pipe', 'pipe'] });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) { try { await fetch(base + '/api/config'); break; } catch { await sleep(100); } }
  const call = async (p, { method = 'GET', body, token } = {}) => {
    const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    let j = null; try { j = await r.json(); } catch {}
    return { status: r.status, body: j };
  };
  return { srv, call };
}
const admin = (secret) => ({ name: 'Mostafa Albatal', phone: '01128039647', email: 'mostafa@albatal.app', password: 'Eghterab#2026x', ...(secret === undefined ? {} : { setup_secret: secret }) });

console.log('\n1. hosted instance with a setup secret');
const A = await boot(8803, { SETUP_SECRET: 'farasha-bahr-77-sada', PUBLIC_URL: 'https://eghterab.onrender.com' }, '/tmp/eg-setup-a.db');
const cfgA = await A.call('/api/config');
ok('the app is told the setup screen needs a secret', cfgA.body.setup && cfgA.body.setup.secret_required === true && cfgA.body.setup.blocked === false, cfgA.body.setup);
const noSecret = await A.call('/api/setup/admin', { method: 'POST', body: admin(undefined) });
ok('a stranger who finds the URL first cannot create the owner', noSecret.status === 403 && noSecret.body.error === 'setup_secret_required', noSecret.body);
const wrong = await A.call('/api/setup/admin', { method: 'POST', body: admin('not-the-secret') });
ok('a wrong secret is refused too', wrong.status === 403 && wrong.body.error === 'setup_secret_required', wrong.body);
ok('nothing was created by either attempt', (await A.call('/api/config')).body.accounts === 0);
const good = await A.call('/api/setup/admin', { method: 'POST', body: admin('farasha-bahr-77-sada') });
ok('the right secret creates his owner account', good.status === 201 && !!good.body.token && good.body.user.role === 'owner', good.body);
const again = await A.call('/api/setup/admin', { method: 'POST', body: admin('farasha-bahr-77-sada') });
ok('and setup closes behind him', again.status === 409 && again.body.error === 'already_set_up', again.body);
const audit = await A.call('/api/admin/audit', { token: good.body.token });
ok('the refused attempts are in the audit trail', audit.body.entries.some((e) => e.action === 'instance.setup_refused'), audit.body.entries.map((e) => e.action).slice(0, 6));
A.srv.kill();

console.log('\n2. hosted instance with no secret set');
const B = await boot(8804, { SETUP_SECRET: '', PUBLIC_URL: 'https://eghterab.onrender.com' }, '/tmp/eg-setup-b.db');
const cfgB = await B.call('/api/config');
ok('the app is told setup is blocked until a secret is set', cfgB.body.setup && cfgB.body.setup.blocked === true, cfgB.body.setup);
const openB = await B.call('/api/setup/admin', { method: 'POST', body: admin(undefined) });
ok('setup is refused rather than left open', openB.status === 403 && openB.body.error === 'setup_secret_missing', openB.body);
ok('and no owner was created', (await B.call('/api/config')).body.accounts === 0);
B.srv.kill();

console.log('\n3. Render, which sets RENDER=true');
const D = await boot(8806, { RENDER: 'true', SETUP_SECRET: '', PUBLIC_URL: '', RENDER_EXTERNAL_URL: '' }, '/tmp/eg-setup-d.db');
const cfgD = await D.call('/api/config');
const openD = await D.call('/api/setup/admin', { method: 'POST', body: admin(undefined) });
ok('a Render instance with no secret is locked even without PUBLIC_URL', cfgD.body.setup.blocked === true && openD.status === 403 && openD.body.error === 'setup_secret_missing', openD.body);
D.srv.kill();

console.log('\n4. his laptop');
const envC = { ...process.env }; delete envC.DATABASE_URL;
const C = await boot(8805, { ...envC, SETUP_SECRET: '', PUBLIC_URL: '' }, '/tmp/eg-setup-c.db');
const openC = await C.call('/api/setup/admin', { method: 'POST', body: admin(undefined) });
ok('on the laptop setup still needs nothing extra', openC.status === 201 && !!openC.body.token, openC.body);
C.srv.kill();

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
