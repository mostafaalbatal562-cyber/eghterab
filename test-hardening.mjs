/* Two presses, one result — the two places where a double click could do damage.

   A. A reply button pressed twice must reach the person once: one reply in the thread, one
      notification, one email. The Control sends a key that stays the same while the words do not
      change; an older client that sends no key is caught by the same words on the same ticket.
   B. The 20-account cap is a hard limit. Check-then-insert left a gap where everyone signing up in
      the same tick took the last place, so the cap is re-read inside the transaction that inserts.
   C. Setup, pressed by two tabs at once, still makes exactly one owner. */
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

const S = await boot(8807, { MAX_ACCOUNTS: '20' }, '/tmp/eg-hard.db');
const admin = (await S.call('/api/setup/admin', { method: 'POST', body: { name: 'Mostafa Albatal', phone: '01128039647', email: 'admin@eghterab.app', password: 'Eghterab#2026' } })).body;
const sara = (await S.call('/api/auth/register', { method: 'POST', body: { name: 'سارة عبد الرحمن', phone: '01011112222', email: 'sara@students.example', password: 'sara12345' } })).body;

console.log('\n1. a reply pressed twice reaches the person once');
const tid = (await S.call('/api/tickets', { method: 'POST', token: sara.token, body: { kind: 'account', body: 'مش عارفة أغيّر رقم التليفون' } })).body.ticket.id;
const replyUrl = `/api/admin/tickets/${tid}/reply`;
const [p1, p2] = await Promise.all([
  S.call(replyUrl, { method: 'POST', token: admin.token, body: { body: 'غيّرنا الرقم، جرّبي تدخلي تاني.', dedupe: 'press-1' } }),
  S.call(replyUrl, { method: 'POST', token: admin.token, body: { body: 'غيّرنا الرقم، جرّبي تدخلي تاني.', dedupe: 'press-1' } }),
]);
ok('both presses answer without an error', p1.status === 200 && p2.status === 200, [p1.body, p2.body]);
ok('exactly one of them wrote the reply', [p1.body, p2.body].filter((b) => b.duplicate !== true).length === 1, [p1.body, p2.body]);
const thread1 = (await S.call('/api/admin/tickets', { token: admin.token })).body.tickets.find((t) => t.id === tid);
ok('the thread holds one reply, not two', thread1.replies.length === 1, thread1.replies);
const notif1 = (await S.call('/api/me', { token: sara.token })).body.notifications.filter((n) => n.kind === 'ticket_reply');
ok('she is told once, not twice', notif1.length === 1, notif1);
const again1 = await S.call(replyUrl, { method: 'POST', token: admin.token, body: { body: 'غيّرنا الرقم، جرّبي تدخلي تاني.', dedupe: 'press-1' } });
ok('a later retry with the same key still writes nothing', again1.body.duplicate === true && (await S.call('/api/admin/tickets', { token: admin.token })).body.tickets.find((t) => t.id === tid).replies.length === 1, again1.body);
const oldClient = await S.call(replyUrl, { method: 'POST', token: admin.token, body: { body: 'غيّرنا الرقم، جرّبي تدخلي تاني.' } });
ok('a press from a client with no key, same words, is the same press', oldClient.body.duplicate === true, oldClient.body);
const fresh = await S.call(replyUrl, { method: 'POST', token: admin.token, body: { body: 'ولو لسه مش شغال، ابعتيلي صورة الشاشة.' } });
ok('different words still go through', fresh.body.duplicate !== true && (await S.call('/api/admin/tickets', { token: admin.token })).body.tickets.find((t) => t.id === tid).replies.length === 2, fresh.body);

console.log('\n2. the cap holds when everyone signs up at once');
for (let i = 0; i < 17; i++) { /* admin and sara are 2 already, so 17 more is 19 */
  const r = await S.call('/api/auth/register', { method: 'POST', body: { name: `طالب ${i}`, phone: `0112222${String(1000 + i)}`, email: `filler${i}@students.example`, password: 'pw12345678' } });
  if (r.status !== 201) { ok(`filler account ${i} created`, false, r.body); break; }
}
ok('the instance is one place short of the cap', (await S.call('/api/config')).body.accounts === 19, (await S.call('/api/config')).body);
const rush = await Promise.all([...Array(12)].map((_, i) => S.call('/api/auth/register', { method: 'POST', body: { name: `متسابق ${i}`, phone: `0109999${String(1000 + i)}`, email: `race${i}@students.example`, password: 'pw12345678' } })));
const won = rush.filter((r) => r.status === 201).length;
const refused = rush.filter((r) => r.status === 409 && r.body.error === 'instance_full').length;
ok('exactly one of twelve takes the last place', won === 1, { won, refused });
ok('the other eleven are told the instance is full', refused === 11, { won, refused });
const afterRush = (await S.call('/api/config')).body;
ok('the count stops at 20 and never goes over', afterRush.accounts === 20 && afterRush.cap === 20, afterRush);
ok('the next person is refused too', (await S.call('/api/auth/register', { method: 'POST', body: { name: 'واحد كمان', phone: '01088887777', email: 'late@students.example', password: 'pw12345678' } })).body.error === 'instance_full');
const rows = (await S.call('/api/admin/users', { token: admin.token })).body;
ok('Control shows the same 20', rows.users.length === 20 && rows.accounts === 20, { shown: rows.users.length, accounts: rows.accounts });
S.srv.kill();

console.log('\n3. setup pressed twice at the same moment still makes one owner');
const T = await boot(8808, { SETUP_SECRET: 'farasha-bahr-77-sada', PUBLIC_URL: 'https://eghterab.onrender.com' }, '/tmp/eg-hard-setup.db');
const body = { name: 'Mostafa Albatal', phone: '01128039647', email: 'mostafa@albatal.app', password: 'Eghterab#2026x', setup_secret: 'farasha-bahr-77-sada' };
const presses = await Promise.all([...Array(6)].map(() => T.call('/api/setup/admin', { method: 'POST', body })));
ok('exactly one press creates the owner', presses.filter((r) => r.status === 201).length === 1, presses.map((r) => r.status));
ok('the rest are told setup is already done', presses.filter((r) => r.status === 409 && r.body.error === 'already_set_up').length === 5, presses.map((r) => r.body && r.body.error));
ok('the instance holds one account, not six', (await T.call('/api/config')).body.accounts === 1, (await T.call('/api/config')).body);
T.srv.kill();

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
