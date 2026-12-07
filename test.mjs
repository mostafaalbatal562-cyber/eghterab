/* End-to-end proof on a brand-new, completely empty instance. */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const PORT = 8799, BASE = `http://127.0.0.1:${PORT}`, DB = '/tmp/eg-live-test.db';
for (const f of [DB, DB + '-wal', DB + '-shm']) rmSync(f, { force: true });

const srv = spawn(process.execPath, ['--no-warnings', 'server.mjs'], { env: { ...process.env, PORT: String(PORT), EGHTERAB_DB: DB }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', (d) => { log += d; }); srv.stderr.on('data', (d) => { log += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) { try { await fetch(BASE + '/api/instance'); break; } catch { await sleep(100); } }

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra ? ' → ' + JSON.stringify(extra) : '')); } };
const call = async (path, { method = 'GET', body, token } = {}) => {
  const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch { /* empty */ }
  return { status: r.status, body: j };
};

console.log('\n1. empty instance');
const inst = await call('/api/instance');
ok('starts with 0 accounts and needs_admin', inst.body.accounts === 0 && inst.body.needs_admin === true && inst.body.cap === 20, inst.body);
const cfg = await call('/api/config');
ok('map config served from the server, no key', /openstreetmap/.test(cfg.body.map.tile_url), cfg.body.map);

console.log('\n2. first run creates his own admin, then closes');
ok('weak admin password refused', (await call('/api/setup/admin', { method: 'POST', body: { name: 'Mostafa Albatal', phone: '01128039647', email: 'admin@eghterab.app', password: 'short' } })).status === 400);
const setup = await call('/api/setup/admin', { method: 'POST', body: { name: 'Mostafa Albatal', phone: '01128039647', email: 'admin@eghterab.app', password: 'Eghterab#2026' } });
ok('admin created and signed in', setup.status === 201 && setup.body.user.role === 'owner' && !!setup.body.token, setup.body);
const owner = setup.body.token;
ok('setup route now refused', (await call('/api/setup/admin', { method: 'POST', body: { name: 'X Y', phone: '01000000009', email: 'x@y.z', password: 'whatever123' } })).status === 409);

console.log('\n3. two real people register themselves');
const A = await call('/api/auth/register', { method: 'POST', body: { name: 'سارة عبد الرحمن', phone: '01011112222', email: 'sara@students.example', uni: 'القاهرة', college: 'هندسة', year: 'الثالثة', password: 'sara12345' } });
const B = await call('/api/auth/register', { method: 'POST', body: { name: 'عمر شريف', phone: '01033334444', email: 'omar@students.example', uni: 'عين شمس', college: 'تجارة', year: 'الثانية', password: 'omar12345' } });
ok('two real accounts registered', A.status === 201 && B.status === 201, [A.body, B.body]);
const ta = A.body.token, tb = B.body.token, idA = A.body.user.id;
const dup = await call('/api/auth/register', { method: 'POST', body: { name: 'حد تاني', phone: '01011112222', email: 'other@students.example', password: 'other12345' } });
ok('same phone refused with a path forward', dup.status === 409 && dup.body.flow === 'sign_in_or_number_change', dup.body);

console.log('\n4. two accounts interacting');
ok('Sara posts', (await call('/api/posts', { method: 'POST', token: ta, body: { body: 'فيه حد عنده غرفة في الجيزة قريبة من المترو؟' } })).status === 201);
const feedB = await call('/api/feed', { token: tb });
ok('Omar sees her post in his feed', feedB.body.posts.some((p) => p.body.includes('غرفة')), feedB.body.posts);
const conv = await call('/api/chats/with/' + idA, { method: 'POST', token: tb });
ok('Omar opens a chat with her', conv.status === 200 && conv.body.conversation.id > 0, conv.body);
const convId = conv.body.conversation.id;
ok('Omar sends a message', (await call(`/api/chats/${convId}/messages`, { method: 'POST', token: tb, body: { body: 'أيوه، عندي غرفة فاضية من أول الشهر' } })).status === 201);
const threadA = await call('/api/chats/' + convId, { token: ta });
ok('Sara reads his real message', threadA.body.messages.some((m) => m.body.includes('غرفة فاضية')), threadA.body.messages);
ok('Sara replies', (await call(`/api/chats/${convId}/messages`, { method: 'POST', token: ta, body: { body: 'تمام، ابعتلي العنوان' } })).status === 201);

console.log('\n5. a real ticket: app → Control → back to the app');
const tk = await call('/api/tickets', { method: 'POST', token: ta, body: { body: 'رقم تليفوني القديم مقطوع وعايز أحدّثه عشان أقدر أدخل.', kind: 'account' } });
ok('Sara files a ticket in the app', tk.status === 201, tk.body);
const ticketId = tk.body.ticket.id;
const inbox = await call('/api/admin/tickets', { token: owner });
ok('it lands in the Control inbox with her account', inbox.body.tickets.some((t) => t.id === ticketId && t.name === 'سارة عبد الرحمن'), inbox.body.tickets);
ok('empty staff reply refused', (await call(`/api/admin/tickets/${ticketId}/reply`, { method: 'POST', token: owner, body: { body: '  ' } })).status === 400);
const rep = await call(`/api/admin/tickets/${ticketId}/reply`, { method: 'POST', token: owner, body: { body: 'استخدمي طلب تغيير الرقم من حسابك، وبيوصلنا هنا على ٣ مراحل.' } });
ok('staff replies from Control', rep.status === 200 || rep.status === 201, rep.body);
const mine = await call('/api/tickets', { token: ta });
ok('the reply is back in her app on that ticket', mine.body.tickets.find((t) => t.id === ticketId)?.replies.some((r) => r.body.includes('٣ مراحل')), mine.body.tickets);

console.log('\n6. boundaries are server-side, not UI');
ok('student refused on the Control inbox', (await call('/api/admin/tickets', { token: ta })).status === 403);
ok('student refused on accounts', (await call('/api/admin/users', { token: ta })).status === 403);
ok('controller entry needs a reason', (await call(`/api/controller/${ticketId}/enter`, { method: 'POST', token: owner, body: {} })).status === 400);
const ctrl = await call(`/api/controller/${ticketId}/enter`, { method: 'POST', token: owner, body: { reason: 'مراجعة شكوى الحساب' } });
ok('controller opens her account and ticket only', ctrl.status === 200 && ctrl.body.account.name === 'سارة عبد الرحمن' && ctrl.body.thread.replies.length === 1, ctrl.body);
ok('controller payload carries no nid, password or private rows', !('nid' in ctrl.body.account) && !('password_hash' in ctrl.body.account) && !('messages' in ctrl.body), Object.keys(ctrl.body.account || {}));
ok('student cannot enter controller mode', (await call(`/api/controller/${ticketId}/enter`, { method: 'POST', token: ta, body: { reason: 'x' } })).status === 403);

console.log('\n7. identity change: three stages, reason mandatory');
const req = await call('/api/identity-requests', { method: 'POST', token: ta, body: { to_phone: '01099998888' } });
ok('Sara files a number change', req.status === 201, req.body);
const rid = req.body.request.id;
const q = await call('/api/admin/identity-requests', { token: owner });
ok('it shows in the review queue at stage 1', q.body.requests.find((r) => r.id === rid)?.stage === 1, q.body.requests);
ok('rejection without a reason refused by the server', (await call(`/api/admin/identity-requests/${rid}/decision`, { method: 'POST', token: owner, body: { action: 'reject', reason: '' } })).status === 400);
for (const stage of [1, 2, 3]) ok(`stage ${stage} approved`, (await call(`/api/admin/identity-requests/${rid}/decision`, { method: 'POST', token: owner, body: { action: 'approve' } })).status === 200);
const oldLogin = await call('/api/auth/login', { method: 'POST', body: { identifier: '01011112222', password: 'sara12345' } });
const newLogin = await call('/api/auth/login', { method: 'POST', body: { identifier: '01099998888', password: 'sara12345' } });
ok('old number stops working, new number works', oldLogin.status === 401 && newLogin.status === 200, [oldLogin.status, newLogin.status]);
ok('the old session was revoked', (await call('/api/me', { token: ta })).status === 401);

console.log('\n8. suspected accounts on real accounts');
await call('/api/admin/users', { method: 'POST', token: owner, body: { name: 'سارة عبد الرحمن', phone: '01055556666', email: 's2@students.example', uni: 'القاهرة', college: 'هندسة', year: 'الثالثة', password: 'copy12345' } });
const dq = await call('/api/admin/duplicates', { token: owner });
ok('the sweep finds the name+college pair on real accounts', dq.body.pairs.some((p) => p.rule === 'name' && p.users.length === 2), dq.body.pairs);

console.log('\n9. audit trail');
const au = await call('/api/admin/audit', { token: owner });
const acts = au.body.entries.map((e) => e.action);
ok('ticket reply, stage approvals and controller entry are all recorded', ['ticket.reply', 'identity.approve_stage', 'identity.approve_final', 'controller.enter', 'identity.request'].every((a) => acts.includes(a)), acts);

console.log('\n10. the 20-account cap, enforced on the server');
let last = null;
for (let i = 0; i < 30; i++) {
  last = await call('/api/auth/register', { method: 'POST', body: { name: 'طالب رقم ' + i, phone: '0150000' + String(1000 + i), email: `bulk${i}@students.example`, uni: 'عين شمس', college: 'آداب', year: 'الأولى', password: 'bulk12345' } });
  if (last.status === 409) break;
}
const fin = await call('/api/instance');
ok('registration refused at the cap', last.status === 409 && last.body.error === 'instance_full', last.body);
ok('instance reports exactly 20 of 20', fin.body.accounts === 20 && fin.body.cap === 20, fin.body);
ok('admin add-user also refused at the cap', (await call('/api/admin/users', { method: 'POST', token: owner, body: { name: 'زيادة', phone: '01599998888', email: 'over@students.example', password: 'over12345' } })).status === 409);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) console.log('--- server log tail ---\n' + log.split('\n').slice(-20).join('\n'));
srv.kill();
process.exit(fail ? 1 : 0);
