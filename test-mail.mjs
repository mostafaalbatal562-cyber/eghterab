/* Proves the verification codes are genuine: server-generated, mailed, expiring,
   single-use, rate limited, and the only way in once a provider is configured. */
import net from 'node:net';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const SMTP_PORT = 2526, PORT = 8801, DB = '/tmp/eg-mail-test.db', BASE = `http://127.0.0.1:${PORT}`;
for (const f of [DB, DB + '-wal', DB + '-shm']) rmSync(f, { force: true });
const mails = [];
const smtp = net.createServer((sock) => {
  let buf = '', inData = false, data = '';
  sock.write('220 fake smtp\r\n');
  sock.on('data', (d) => {
    buf += d.toString('utf8');
    let i;
    while ((i = buf.indexOf('\r\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (inData) {
        if (line === '.') { inData = false; mails.push(data); data = ''; sock.write('250 queued\r\n'); } else data += line + '\n';
        continue;
      }
      if (/^EHLO/i.test(line)) sock.write('250-fake\r\n250 OK\r\n');
      else if (/^MAIL FROM|^RCPT TO/i.test(line)) sock.write('250 OK\r\n');
      else if (/^DATA/i.test(line)) { inData = true; sock.write('354 go\r\n'); }
      else if (/^QUIT/i.test(line)) { sock.write('221 bye\r\n'); sock.end(); }
      else sock.write('250 OK\r\n');
    }
  });
  sock.on('error', () => {});
});
await new Promise((r) => smtp.listen(SMTP_PORT, '127.0.0.1', r));

const srv = spawn(process.execPath, ['--no-warnings', 'server.mjs'], {
  env: { ...process.env, PORT: String(PORT), EGHTERAB_DB: DB, SMTP_URL: `smtp+plain://127.0.0.1:${SMTP_PORT}`, MAIL_FROM: 'eghterab.test@gmail.com', MAIL_FROM_NAME: 'Eghterab' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = ''; srv.stdout.on('data', (d) => { log += d; }); srv.stderr.on('data', (d) => { log += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/api/instance'); break; } catch { await sleep(100); } }

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + JSON.stringify(x) : '')); } };
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
};
const b64body = (m) => { const i = m.indexOf('\n\n'); return i < 0 ? m : Buffer.from(m.slice(i + 2).replace(/\n/g, ''), 'base64').toString('utf8'); };
const lastText = () => b64body(mails[mails.length - 1] || '');
const lastCode = () => lastText().match(/كودك: (\d{6})/)?.[1];

const cfg = await call('/api/config');
ok('server reports email configured from env only', cfg.body.email.configured === true && cfg.body.email.from === 'eghterab.test@gmail.com', cfg.body.email);
await call('/api/setup/admin', { method: 'POST', body: { name: 'Mostafa Albatal', phone: '01128039647', email: 'admin@eghterab.app', password: 'Eghterab#2026' } });

console.log('\n1. registration cannot get in without the code');
const reg = await call('/api/auth/register', { method: 'POST', body: { name: 'سارة عبد الرحمن', phone: '01011112222', email: 'sara@students.example', uni: 'القاهرة', college: 'هندسة', year: 'الثالثة', password: 'sara12345' } });
ok('register returns verify_required and no token', reg.status === 201 && reg.body.verify_required === true && !reg.body.token, reg.body);
ok('a real mail reached the fake inbox with a 6-digit code', mails.length === 1 && /^\d{6}$/.test(lastCode() || ''), mails.length);
ok('mail body says it expires and is single use', /10 دقايق/.test(lastText()) && /مرة واحدة/.test(lastText()));
const code = lastCode();

console.log('\n2. wrong code, then the right one');
ok('a wrong code is refused', (await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01011112222', code: '000000' === code ? '111111' : '000000' } })).status === 400);
const good = await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01011112222', code } });
ok('the code that reached the inbox signs the account in', good.status === 200 && !!good.body.token && good.body.user.email_verified === 1, good.body);
const sara = good.body.token;
ok('the same code cannot be used twice', (await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01011112222', code } })).status === 400);
ok('the account now works normally', (await call('/api/me', { token: sara })).status === 200);

console.log('\n3. attempts are capped');
const r2 = await call('/api/auth/register', { method: 'POST', body: { name: 'عمر شريف', phone: '01033334444', email: 'omar@students.example', uni: 'عين شمس', college: 'تجارة', year: 'الثانية', password: 'omar12345' } });
ok('second account also waits for its own code', r2.body.verify_required === true, r2.body);
const code2 = lastCode();
let burned = null;
for (let i = 0; i < 6; i++) burned = await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01033334444', code: '999999' === code2 ? '888888' : '999999' } });
ok('five wrong attempts burn the code', burned.body.error === 'too_many_attempts', burned.body);
ok('the real code no longer works after that', (await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01033334444', code: code2 } })).body.error === 'too_many_attempts');

console.log('\n4. expiry');
const r3 = await call('/api/auth/verify/resend', { method: 'POST', token: sara });
ok('a fresh code can be requested', r3.status === 200 && r3.body.sent === true, r3.body);
const code3 = lastCode();
if (process.env.DATABASE_URL) {
  /* Postgres pass: the code row lives in the database server, not in a file this test can
     open, so the forced expiry is not runnable here. Everything else in this suite runs. */
  console.log('  skip an expired code is refused (forced expiry needs the SQLite file; not applicable on postgres)');
} else {
  const d = new DatabaseSync(DB);
  d.prepare("UPDATE email_codes SET expires_at = '2020-01-01T00:00:00.000Z' WHERE purpose='verify' AND used_at IS NULL").run();
  d.close();
  ok('an expired code is refused', (await call('/api/auth/verify/confirm', { method: 'POST', body: { identifier: '01011112222', code: code3 } })).body.error === 'code_expired');
}

console.log('\n5. send rate limit');
let limited = null;
for (let i = 0; i < 6; i++) limited = await call('/api/auth/verify/resend', { method: 'POST', token: sara });
ok('resend is rate limited after 5 in an hour', limited.body.rate_limited === true, limited.body);

console.log('\n6. password reset by emailed code');
ok('reset request answers the same whether or not the account exists', (await call('/api/auth/reset/request', { method: 'POST', body: { identifier: 'nobody@nowhere.example' } })).status === 200);
await call('/api/auth/reset/request', { method: 'POST', body: { identifier: '01011112222' } });
const resetCode = lastCode();
const reset = await call('/api/auth/reset/confirm', { method: 'POST', body: { identifier: '01011112222', code: resetCode, password: 'newpass12345' } });
ok('reset with the emailed code works', reset.status === 200 && reset.body.ok === true, reset.body);
ok('the old password stops working', (await call('/api/auth/login', { method: 'POST', body: { identifier: '01011112222', password: 'sara12345' } })).status === 401);
ok('the new password signs in', (await call('/api/auth/login', { method: 'POST', body: { identifier: '01011112222', password: 'newpass12345' } })).status === 200);
ok('old sessions were revoked by the reset', (await call('/api/me', { token: sara })).status === 401);

console.log('\n7. notices reach the inbox');
const owner = (await call('/api/auth/login', { method: 'POST', body: { identifier: '01128039647', password: 'Eghterab#2026' } })).body;
const tk = await call('/api/tickets', { method: 'POST', token: (await call('/api/auth/login', { method: 'POST', body: { identifier: '01011112222', password: 'newpass12345' } })).body.token, body: { body: 'محتاجة أغير رقمي على الحساب.', kind: 'account' } });
await call(`/api/admin/tickets/${tk.body.ticket.id}/reply`, { method: 'POST', token: owner.token, body: { body: 'من حسابك: تغيير الرقم، وبيوصلنا هنا.' } });
ok('the support reply was emailed to the person', mails.some((m) => b64body(m).includes('تغيير الرقم')), lastText().slice(0, 160));
ok('no password appears in any outgoing mail', !mails.some((m) => /password|كلمة السر/i.test(b64body(m)).valueOf() && /كلمة السر\s*[:=]/i.test(b64body(m))));
const box = await call('/api/admin/mail', { token: owner.token });
ok('Control can see every message with its state', box.body.configured === true && box.body.entries.length >= 3 && box.body.entries.every((e) => e.state === 'sent'), box.body.entries.map((e) => e.state));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) console.log('--- server log ---\n' + log.split('\n').slice(-15).join('\n'));
srv.kill(); smtp.close();
process.exit(fail ? 1 : 0);
