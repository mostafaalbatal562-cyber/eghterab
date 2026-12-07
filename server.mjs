import http from 'node:http';
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { db, migrate, now, audit, notify } from './db.mjs';
import { databaseUrl } from './pgdb.mjs';
import { controllerAccount, controllerTicketThread } from './controller.mjs';
import { mailConfig, smtpSend } from './mail.mjs';
import { createMutex } from './lock.mjs';

await migrate();

const PORT = Number(process.env.PORT || 8787);
const CAP = Number(process.env.MAX_ACCOUNTS || 20);

/* First-owner setup guard.
   On his laptop nobody else can reach the server, so the setup screen stays frictionless.
   On a host the URL is public: anyone who finds it before he does could otherwise create the
   owner account and own the instance. So a hosted instance refuses setup unless SETUP_SECRET is
   set on the host, and then the person must type that secret on the setup screen. Fails closed:
   a hosted instance with no secret set refuses setup entirely rather than leaving it open. */
const SETUP_SECRET = String(process.env.SETUP_SECRET || '');
/* Reachable from the internet? Render sets RENDER=true and its own external URL; any other host
   should set PUBLIC_URL to its https address (DEPLOY.md step 13), and HOSTED=1 covers the rest.
   Deliberately not keyed on DATABASE_URL: a Postgres database can sit behind a private address. */
const HOSTED = !!process.env.HOSTED || !!process.env.RENDER || /^https:\/\//i.test(String(process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || ''));
const setupBlocked = () => (HOSTED && !SETUP_SECRET ? { status: 403, body: { error: 'setup_secret_missing', hint: 'set SETUP_SECRET on the host, then reload' } } : null);
const setupSecretOk = (given) => {
  if (!SETUP_SECRET) return true;
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(SETUP_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
};
const accountCount = async () => (await db.prepare('SELECT COUNT(*) c FROM users').get()).c;
const full = async () => (await accountCount()) >= CAP;

/* Account creation is the one place where a check and the write it guards must not be separated:
   the cap is a hard limit, so two people signing up in the same tick must not both take the last
   place, and two presses of the setup screen must not both create the owner. The gate serialises
   those two routes inside this process; lockAccounts makes the transaction itself exclusive on the
   database, which covers a second process pointed at the same file. */
const accountGate = createMutex();
const lockAccounts = async (t) => {
  if (db.driver !== 'postgres') return; /* SQLite: BEGIN IMMEDIATE already holds the write lock */
  try { await t.exec('SELECT pg_advisory_xact_lock(721170042)'); } catch { /* single-connection Postgres cannot race itself */ }
};
const ROOT = path.resolve(process.cwd());
const pick = (local, dev) => (existsSync(local) ? local : path.join(ROOT, dev));
const STATIC = {
  '/app': pick(path.join(ROOT, 'public', 'app'), '../eghterab-desktop/dist-live'),
  '/control': pick(path.join(ROOT, 'public', 'control'), '../eghterab-desktop/dist-live-control'),
};

/* ---------- crypto ---------- */
const hashPassword = (pw, salt = randomBytes(16).toString('hex')) => ({
  salt, hash: scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex'),
});
const samePassword = (pw, salt, hash) => {
  const a = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
};
const sha = (s) => createHash('sha256').update(s).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

/* ---------- devices: the same account from Windows, Android or the browser ---------- */
function deviceInfo(req) {
  const ua = String(req?.headers?.['user-agent'] || '');
  const platform = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
    : /Windows/i.test(ua) ? 'Windows' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS'
    : /Linux/i.test(ua) ? 'Linux' : 'غير معروف';
  const browser = /Edg\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera' : /Chrome\//i.test(ua) ? 'Chrome'
    : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'تطبيق';
  const kind = /EghterabApp|EghterabDesktop/i.test(ua) ? 'app' : 'browser';
  return { platform, browser, kind, ua: ua.slice(0, 240), ip: String(req?.socket?.remoteAddress || '').replace('::ffff:', '') };
}

/* ---------- email: real codes, real inboxes ---------- */
const MAIL = mailConfig();
const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const CODE_TTL_MIN = 10;
const CODE_MAX_TRIES = 5;
const CODE_SEND_LIMIT = 5;
const codeHash = (userId, purpose, code) => sha(`${userId}:${purpose}:${code}:${process.env.MAIL_PEPPER || 'eghterab'}`);

async function queueMail(to, subject, body) {
  const i = await db.prepare('INSERT INTO outbox (to_email, subject, body, state, created_at) VALUES (?,?,?,?,?)')
    .run(to, subject, body, MAIL ? 'queued' : 'no_provider', now());
  if (!MAIL) return { state: 'no_provider' };
  try {
    await smtpSend(MAIL, { to, subject, text: body });
    await db.prepare("UPDATE outbox SET state='sent', sent_at=? WHERE id=?").run(now(), i.lastInsertRowid);
    return { state: 'sent' };
  } catch (e) {
    await db.prepare("UPDATE outbox SET state='failed', error=? WHERE id=?").run(String(e.message).slice(0, 300), i.lastInsertRowid);
    return { state: 'failed', error: String(e.message) };
  }
}

async function sendCode(user, purpose) {
  const hourAgo = new Date(Date.now() - 3600e3).toISOString();
  const recent = (await db.prepare('SELECT COUNT(*) c FROM email_codes WHERE user_id=? AND purpose=? AND created_at>?').get(user.id, purpose, hourAgo)).c;
  if (recent >= CODE_SEND_LIMIT) return { sent: false, rate_limited: true, configured: !!MAIL };
  const code = String(randomInt(100000, 1000000));
  await db.prepare('INSERT INTO email_codes (user_id, purpose, code_hash, expires_at, attempts, created_at) VALUES (?,?,?,?,0,?)')
    .run(user.id, purpose, codeHash(user.id, purpose, code), new Date(Date.now() + CODE_TTL_MIN * 60e3).toISOString(), now());
  const subject = purpose === 'verify' ? 'كود تأكيد الإيميل — Eghterab' : 'كود استرجاع كلمة السر — Eghterab';
  const body = `كودك: ${code}

صالح ${CODE_TTL_MIN} دقايق وبس، وبيتستخدم مرة واحدة.
لو مش إنت اللي طلبت الكود، تجاهل الرسالة ومش هيحصل أي حاجة.

Eghterab
${PUBLIC_URL}`;
  const r = await queueMail(user.email, subject, body);
  await audit({ actorId: user.id, actorRole: user.role, action: 'email.code_sent', targetKind: 'user', targetId: user.id, meta: { purpose, state: r.state } });
  return { sent: r.state === 'sent', state: r.state, configured: !!MAIL, expires_in: CODE_TTL_MIN };
}

async function verifyCode(user, purpose, code) {
  const row = await db.prepare('SELECT * FROM email_codes WHERE user_id=? AND purpose=? AND used_at IS NULL ORDER BY id DESC LIMIT 1').get(user.id, purpose);
  if (!row) return { ok: false, error: 'no_code' };
  if (row.attempts >= CODE_MAX_TRIES) return { ok: false, error: 'too_many_attempts' };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, error: 'code_expired' };
  const good = codeHash(user.id, purpose, String(code || '').trim()) === row.code_hash;
  await db.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id=?').run(row.id);
  if (!good) return { ok: false, error: 'bad_code' };
  await db.prepare('UPDATE email_codes SET used_at=? WHERE id=?').run(now(), row.id);
  return { ok: true };
}

const findByIdentifier = async (id) => {
  const key = String(id || '').trim();
  return key.includes('@')
    ? await db.prepare('SELECT * FROM users WHERE email = ?').get(key.toLowerCase())
    : await db.prepare('SELECT * FROM users WHERE phone = ?').get(normPhone(key));
};

/* ---------- http helpers ---------- */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
};
const send = (res, status, body, extra = {}) => {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...CORS, ...extra });
  res.end(payload);
};
const readBody = (req) => new Promise((resolve, reject) => {
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size > 1_000_000) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => { const raw = Buffer.concat(chunks).toString('utf8'); if (!raw) return resolve({}); try { resolve(JSON.parse(raw)); } catch { reject(new Error('invalid JSON')); } });
  req.on('error', reject);
});

/* ---------- validation ---------- */
const digits = (s) => String(s || '').replace(/\D/g, '');
/* People type the number the way they say it: 0112 803 9647, +20 112 803 9647, 0020 112 803 9647.
   Stored and compared in the local 11-digit form, so one person can't end up as two accounts. */
const normPhone = (s) => {
  let d = digits(s);
  if (d.startsWith('0020')) d = d.slice(2);
  if (d.length === 12 && d.startsWith('20')) d = '0' + d.slice(2);
  return d;
};
const isPhone = (s) => /^01\d{9}$/.test(normPhone(s));
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());
const clean = (s, max = 200) => String(s ?? '').trim().slice(0, max);

/* ---------- auth ---------- */
async function currentUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const row = await db.prepare(`SELECT s.token_hash, s.expires_at, s.revoked_at, s.last_seen_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(sha(token));
  if (!row || row.revoked_at || row.expires_at < now()) return null;
  if (row.status === 'banned') return null;
  if (!row.last_seen_at || Date.now() - new Date(row.last_seen_at).getTime() > 60e3) {
    await db.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?').run(now(), row.token_hash);
  }
  return row;
}
async function issueSession(userId, req) {
  const token = newToken();
  const created = now();
  const expires = new Date(Date.now() + 30 * 864e5).toISOString();
  const d = deviceInfo(req);
  await db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, platform, browser, kind, ua, ip, last_seen_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(sha(token), userId, created, expires, d.platform, d.browser, d.kind, d.ua, d.ip, created);
  return { token, expires_at: expires, device: { platform: d.platform, browser: d.browser, kind: d.kind } };
}
const publicUser = (u) => ({ id: u.id, name: u.name, display_name: u.display_name || u.name, uni: u.uni, college: u.college, year: u.year, phone: u.phone, email: u.email, role: u.role, status: u.status, verified: !!u.verified, created_at: u.created_at });

/* ---------- router ---------- */
const routes = [];
const on = (method, pattern, handler, opts = {}) => routes.push({ method, parts: pattern.split('/').filter(Boolean), handler, opts });
const match = (parts, urlParts) => {
  if (parts.length !== urlParts.length) return null;
  const params = {};
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].startsWith(':')) params[parts[i].slice(1)] = decodeURIComponent(urlParts[i]);
    else if (parts[i] !== urlParts[i]) return null;
  }
  return params;
};

/* Housing money model, entirely in config. No gateway is wired: every charge is
   recorded unpaid and the app says so. */
/* Two premium housing products, both sold at the same time. The landlord picks one
   per listing; the ledger records whichever applies. */
const PRICING = (() => {
  const base = {
    currency: 'EGP',
    products: {
      commission: { key: 'commission', ar: 'عمولة على الحجز', pct: 5 },
      listing_plan: { key: 'listing_plan', ar: 'خطة شهرية للإعلان', monthly_fee: 50 },
    },
    payout_hold_days: 7,
    gateway: null,
  };
  if (!process.env.PRICING) return base;
  try {
    const j = JSON.parse(process.env.PRICING);
    return { ...base, ...j, products: { ...base.products, ...(j.products || {}) } };
  } catch { return base; }
})();
const money = (cents) => Math.round(cents) / 100;

async function recordCharge({ userId, listingId = null, kind, amountCents, note }) {
  /* invoice + ledger are one fact: either both rows exist or neither does */
  const invoiceId = await db.tx(async (t) => {
    const inv = await t.prepare('INSERT INTO invoices (user_id, listing_id, kind, amount_cents, currency, status, note, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(userId, listingId, kind, Math.round(amountCents), PRICING.currency, 'unpaid', note || '', now());
    await t.prepare('INSERT INTO ledger (invoice_id, user_id, direction, amount_cents, status, note, created_at) VALUES (?,?,?,?,?,?,?)')
      .run(inv.lastInsertRowid, userId, 'debit', Math.round(amountCents), 'open', note || '', now());
    return inv.lastInsertRowid;
  });
  return await db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
}

/* Premium list lives in config, not in the UI: the paid features are not final. */
const PREMIUM = (() => {
  if (process.env.PREMIUM_FEATURES) {
    try { const j = JSON.parse(process.env.PREMIUM_FEATURES); if (Array.isArray(j)) return j; } catch { /* fall through */ }
  }
  return [
    { key: 'housing', ar: 'فتح تفاصيل السكن والتواصل مع المالك', en: 'Housing access' },
    { key: 'reels', ar: 'الريلز', en: 'Reels' },
    { key: 'housing_boost', ar: 'إبراز إعلان السكن', en: 'Housing boost' },
    { key: 'cv_review', ar: 'مراجعة السيرة الذاتية', en: 'CV review' },
    { key: 'unlimited_chat', ar: 'شات بلا حدود', en: 'Unlimited chat' },
  ];
})();

/* Who may see a listing's address, notes and owner, and who may contact that owner. Staff and the
   owner of the listing always can; a student needs the housing feature granted from Control. */
const canSeeHousing = async (u) => {
  if (!u) return false;
  if (u.role === 'owner' || u.role === 'staff') return true;
  return (await activeEntitlements(u.id)).some((e) => e.feature === 'housing');
};
const activeEntitlements = async (userId) => db.prepare(`SELECT feature, granted_at, reason, expires_at FROM entitlements
  WHERE user_id = ? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at > ?)`).all(userId, now());

const MAP = {
  provider: process.env.MAP_PROVIDER || 'osm',
  tile_url: process.env.MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: process.env.MAP_ATTRIBUTION || '&copy; OpenStreetMap contributors',
  max_zoom: Number(process.env.MAP_MAX_ZOOM || 19),
};

/* ================= instance ================= */
on('GET', '/api/config', async () => ({ status: 200, body: { map: MAP, cap: CAP, accounts: await accountCount(), premium: PREMIUM, setup: { secret_required: !!SETUP_SECRET, blocked: HOSTED && !SETUP_SECRET }, pricing: { ...PRICING, gateway_live: false }, email: { configured: !!MAIL, from: MAIL ? MAIL.from : null, code_ttl_minutes: CODE_TTL_MIN } } }));

/* reverse geocoding stays server-side so the tile/geocode provider is one config value */
const geoCache = new Map();
on('GET', '/api/geo/reverse', async ({ query }) => {
  /* An empty query value is not a point at (0,0): Number('') is 0, which put every listing
     4700 km away from a phone that had never set a location. */
  const qLat = query.get('lat'), qLng = query.get('lng');
  const lat = qLat === null || qLat === '' ? NaN : Number(qLat);
  const lng = qLng === null || qLng === '' ? NaN : Number(qLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { status: 400, body: { error: 'bad_coords' } };
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (geoCache.has(key)) return { status: 200, body: { address: geoCache.get(key) } };
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ar`, {
      headers: { 'User-Agent': 'Eghterab/1.0 (local prototype)' },
    });
    const j = await r.json();
    const address = j.display_name || '';
    if (address) geoCache.set(key, address);
    return { status: 200, body: { address } };
  } catch { return { status: 200, body: { address: '' } }; }
});
/* Finding a place by name, so a laptop with no GPS can still be placed on the map. */
on('GET', '/api/geo/search', async ({ query }) => {
  const q = clean(query.get('q') || '', 120);
  if (q.length < 3) return { status: 400, body: { error: 'query_too_short' } };
  const key = 'q:' + q.toLowerCase();
  if (geoCache.has(key)) return { status: 200, body: { results: geoCache.get(key) } };
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=ar&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'Eghterab/1.0 (local prototype)' },
    });
    const j = await r.json();
    const results = (Array.isArray(j) ? j : []).map((x) => ({ name: x.display_name || '', lat: Number(x.lat), lng: Number(x.lon) })).filter((x) => Number.isFinite(x.lat));
    if (results.length) geoCache.set(key, results);
    return { status: 200, body: { results } };
  } catch { return { status: 200, body: { results: [], offline: true } }; }
});

/* His own point on the map. Clicking the map, picking a search result or the browser's own location
   all end up here, so the distances mean something and Control can show where an account is. */
on('GET', '/api/me/location', async ({ user }) => ({
  status: 200,
  body: { location: user.home_lat == null ? null : { lat: user.home_lat, lng: user.home_lng, area: user.home_area || '' } },
}), { auth: true });

on('PUT', '/api/me/location', async ({ user, body }) => {
  const lat = Number(body.lat), lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { status: 400, body: { error: 'bad_coords' } };
  let area = clean(body.area, 200);
  if (!area) {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ar`, {
        headers: { 'User-Agent': 'Eghterab/1.0 (local prototype)' },
      });
      const j = await r.json(); area = clean(j.display_name || '', 200);
    } catch { /* the point still saves, just without a readable name */ }
  }
  await db.prepare('UPDATE users SET home_lat = ?, home_lng = ?, home_area = ? WHERE id = ?').run(lat, lng, area, user.id);
  await audit({ actorId: user.id, actorRole: user.role, action: 'user.location', targetKind: 'user', targetId: user.id, meta: { lat, lng } });
  return { status: 200, body: { location: { lat, lng, area } } };
}, { auth: true });

on('GET', '/api/instance', async () => ({
  status: 200,
  body: { accounts: await accountCount(), cap: CAP, needs_admin: (await accountCount()) === 0 },
}));

/* First-run only: the instance creates its own admin, then this route is closed. */
on('POST', '/api/setup/admin', async ({ body, req }) => {
  if ((await accountCount()) > 0) return { status: 409, body: { error: 'already_set_up' } };
  const blocked = setupBlocked();
  if (blocked) return blocked;
  if (!setupSecretOk(body.setup_secret || (req && req.headers['x-setup-secret']))) {
    await audit({ action: 'instance.setup_refused', targetKind: 'instance', targetId: 'setup', reason: 'wrong_secret' });
    return { status: 403, body: { error: 'setup_secret_required' } };
  }
  const phone = normPhone(body.phone), email = clean(body.email, 160).toLowerCase();
  const name = clean(body.name, 80), pw = String(body.password || '');
  if (!isPhone(phone)) return { status: 400, body: { error: 'invalid_phone' } };
  if (!isEmail(email)) return { status: 400, body: { error: 'invalid_email' } };
  if (name.length < 3) return { status: 400, body: { error: 'invalid_name' } };
  if (pw.length < 10) return { status: 400, body: { error: 'weak_password', hint: '10 characters or more' } };
  const { salt, hash } = hashPassword(pw);
  /* The "is it already set up?" check and the insert are one step, so two tabs pressing setup at the
     same moment cannot both become the owner. The early check above keeps the plain 409 for the
     normal case; this one is the guard. */
  const made = await accountGate(() => db.tx(async (t) => {
    await lockAccounts(t);
    if (Number((await t.prepare('SELECT COUNT(*) c FROM users').get()).c) > 0) return { taken: true };
    const shown = clean(body.display_name, 60) || String(name).trim().split(/\s+/)[0] || name;
    const info = await t.prepare('INSERT INTO users (phone,email,name,display_name,uni,college,year,nid,role,verified,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(phone, email, name, shown, clean(body.uni, 80), clean(body.college, 80), clean(body.year, 40), null, 'owner', 1, salt, hash, now());
    await t.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(info.lastInsertRowid);
    return { user: await t.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid) };
  }));
  if (made.taken) return { status: 409, body: { error: 'already_set_up' } };
  const user = made.user;
  await audit({ actorId: user.id, actorRole: 'owner', action: 'instance.setup', targetKind: 'user', targetId: user.id });
  const s = await issueSession(user.id, req);
  return { status: 201, body: { ...s, user: publicUser(user) } };
});

/* ================= auth ================= */
on('POST', '/api/auth/register', async ({ body, req }) => {
  const phone = normPhone(body.phone), email = clean(body.email, 160).toLowerCase();
  const name = clean(body.name, 80), uni = clean(body.uni, 80), college = clean(body.college, 80), year = clean(body.year, 40);
  const nid = digits(body.nid) || null, pw = String(body.password || '');
  if (!isPhone(phone)) return { status: 400, body: { error: 'invalid_phone' } };
  if (!isEmail(email)) return { status: 400, body: { error: 'invalid_email' } };
  if (name.length < 3) return { status: 400, body: { error: 'invalid_name' } };
  if (pw.length < 8) return { status: 400, body: { error: 'weak_password' } };
  const { salt, hash } = hashPassword(pw);
  /* The cap, the duplicate checks and the insert are one step: two people registering in the same
     tick cannot both take the last place, and the same phone number cannot land twice. */
  const made = await accountGate(() => db.tx(async (t) => {
    await lockAccounts(t);
    const c = Number((await t.prepare('SELECT COUNT(*) c FROM users').get()).c);
    if (c >= CAP) return { full: c };
    if (await t.prepare('SELECT 1 FROM users WHERE phone = ?').get(phone)) return { conflict: { error: 'phone_taken', flow: 'sign_in_or_number_change' } };
    if (await t.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return { conflict: { error: 'email_taken', flow: 'sign_in_or_number_change' } };
    if (nid && await t.prepare('SELECT 1 FROM users WHERE nid = ?').get(nid)) return { conflict: { error: 'identity_taken', flow: 'number_change' } };
    if (name && college) {
      const twin = await t.prepare('SELECT id FROM users WHERE lower(name) = lower(?) AND lower(college) = lower(?)').get(name, college);
      if (twin) return { conflict: { error: 'identity_taken', flow: 'number_change' } };
    }
    const info = await t.prepare('INSERT INTO users (phone,email,name,display_name,uni,college,year,nid,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(phone, email, name, String(name).trim().split(/\s+/)[0] || name, uni, college, year, nid, salt, hash, now());
    return { user: await t.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid) };
  }));
  if (made.full !== undefined) return { status: 409, body: { error: 'instance_full', accounts: made.full, cap: CAP } };
  if (made.conflict) return { status: 409, body: made.conflict };
  const user = made.user;
  await audit({ actorId: user.id, actorRole: user.role, action: 'user.register', targetKind: 'user', targetId: user.id });
  if (MAIL) {
    const v = await sendCode(user, 'verify');
    return { status: 201, body: { verify_required: true, identifier: user.phone, email: user.email, ...v } };
  }
  const s = await issueSession(user.id, req);
  return { status: 201, body: { ...s, user: publicUser(user), verify_required: false, email_configured: false } };
});

on('POST', '/api/auth/login', async ({ body, req }) => {
  const id = clean(body.identifier, 160), pw = String(body.password || '');
  const key = id.includes('@') ? id.toLowerCase() : normPhone(id);
  const user = id.includes('@') ? await db.prepare('SELECT * FROM users WHERE email = ?').get(key) : await db.prepare('SELECT * FROM users WHERE phone = ?').get(key);
  if (!user || !samePassword(pw, user.password_salt, user.password_hash)) return { status: 401, body: { error: 'bad_credentials' } };
  if (user.status === 'banned') return { status: 403, body: { error: 'account_banned' } };
  if (user.status === 'suspended') return { status: 403, body: { error: 'account_suspended' } };
  if (MAIL && !user.email_verified) {
    const v = await sendCode(user, 'verify');
    return { status: 200, body: { verify_required: true, identifier: user.phone, email: user.email, ...v } };
  }
  await audit({ actorId: user.id, actorRole: user.role, action: 'auth.login', targetKind: 'user', targetId: user.id });
  const s = await issueSession(user.id, req);
  return { status: 200, body: { ...s, user: publicUser(user) } };
});

/* verification + password reset: the only way in is the code that reached the inbox */
on('POST', '/api/auth/verify/resend', async ({ user }) => {
  const v = await sendCode(user, 'verify');
  return { status: 200, body: { ...v, email: user.email } };
}, { auth: true });

on('POST', '/api/auth/verify/confirm', async ({ body, req }) => {
  const user = await findByIdentifier(body.identifier);
  if (!user) return { status: 400, body: { error: 'bad_code' } };
  const v = await verifyCode(user, 'verify', body.code);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  await db.prepare('UPDATE users SET email_verified = 1 WHERE id=?').run(user.id);
  await audit({ actorId: user.id, actorRole: user.role, action: 'email.verified', targetKind: 'user', targetId: user.id });
  const s = await issueSession(user.id, req);
  return { status: 200, body: { ...s, user: { ...publicUser(user), email_verified: 1 } } };
});

on('POST', '/api/auth/reset/request', async ({ body }) => {
  const user = await findByIdentifier(body.identifier);
  if (user) await sendCode(user, 'reset');
  return { status: 200, body: { ok: true, configured: !!MAIL } };
});

on('POST', '/api/auth/reset/confirm', async ({ body }) => {
  const user = await findByIdentifier(body.identifier);
  if (!user) return { status: 400, body: { error: 'bad_code' } };
  const v = await verifyCode(user, 'reset', body.code);
  if (!v.ok) return { status: 400, body: { error: v.error } };
  const pw = String(body.password || '');
  if (pw.length < 8) return { status: 400, body: { error: 'weak_password' } };
  const { salt, hash } = hashPassword(pw);
  await db.prepare('UPDATE users SET password_salt=?, password_hash=? WHERE id=?').run(salt, hash, user.id);
  await db.prepare('UPDATE sessions SET revoked_at=? WHERE user_id=?').run(now(), user.id);
  await audit({ actorId: user.id, actorRole: user.role, action: 'auth.password_reset', targetKind: 'user', targetId: user.id });
  return { status: 200, body: { ok: true } };
});

on('POST', '/api/auth/logout', async ({ req }) => {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) await db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ?').run(now(), sha(h.slice(7)));
  return { status: 200, body: { ok: true } };
}, { auth: true });

on('GET', '/api/me', async ({ user }) => ({ status: 200, body: { user: { ...publicUser(user), email_verified: user.email_verified, home: user.home_lat == null ? null : { lat: user.home_lat, lng: user.home_lng, area: user.home_area || '' } }, entitlements: await activeEntitlements(user.id), premium: PREMIUM, email_configured: !!MAIL, notifications: await db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 20').all(user.id) } }), { auth: true });

/* The name the app shows and speaks to the person with. Separate from the signup name. */
on('PATCH', '/api/me', async ({ user, body }) => {
  const shown = clean(body.display_name, 60);
  if (shown.length < 1) return { status: 400, body: { error: 'invalid_name' } };
  await db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(shown, user.id);
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
  return { status: 200, body: { user: publicUser(u) } };
}, { auth: true });

/* ================= app: social ================= */
on('GET', '/api/feed', async ({ req }) => {
  const me = await currentUser(req);
  const rows = await db.prepare(`SELECT p.id, p.kind, p.body, p.tone, p.created_at, u.id AS user_id, u.name, u.uni, u.college, u.verified,
    (SELECT COUNT(*) FROM post_likes l WHERE l.post_id = p.id) AS likes,
    (SELECT COUNT(*) FROM post_saves s WHERE s.post_id = p.id) AS saves,
    (SELECT COUNT(*) FROM post_replies r WHERE r.post_id = p.id) AS replies
    FROM posts p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 100`).all();
  const liked = me ? new Set((await db.prepare('SELECT post_id FROM post_likes WHERE user_id = ?').all(me.id)).map((r) => r.post_id)) : new Set();
  const saved = me ? new Set((await db.prepare('SELECT post_id FROM post_saves WHERE user_id = ?').all(me.id)).map((r) => r.post_id)) : new Set();
  return { status: 200, body: { posts: rows.map((r) => ({ ...r, liked: liked.has(r.id), saved: saved.has(r.id) })) } };
});
on('POST', '/api/posts', async ({ user, body }) => {
  const text = clean(body.body, 2000);
  if (text.length < 2) return { status: 400, body: { error: 'empty_post' } };
  const kind = body.kind === 'reel' ? 'reel' : 'post';
  const info = await db.prepare('INSERT INTO posts (user_id, kind, body, tone, created_at) VALUES (?,?,?,?,?)').run(user.id, kind, text, Number(body.tone) || 0, now());
  return { status: 201, body: { post: await db.prepare('SELECT * FROM posts WHERE id = ?').get(info.lastInsertRowid) } };
}, { auth: true });

/* The three buttons on a post card are real rows: a like, a save and a reply each land in the
   database and come back as a count, so nothing on the card is decoration. */
const postRow = async (id) => db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(id));
on('POST', '/api/posts/:id/like', async ({ user, params, body }) => {
  const p = await postRow(params.id);
  if (!p) return { status: 404, body: { error: 'not_found' } };
  const on = !(body && body.on === false);
  if (on) await db.prepare('INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?,?,?) ON CONFLICT DO NOTHING').run(p.id, user.id, now());
  else await db.prepare('DELETE FROM post_likes WHERE post_id = ? AND user_id = ?').run(p.id, user.id);
  const n = await db.prepare('SELECT COUNT(*) AS n FROM post_likes WHERE post_id = ?').get(p.id);
  return { status: 200, body: { liked: on, likes: Number(n.n) } };
}, { auth: true });
on('POST', '/api/posts/:id/save', async ({ user, params, body }) => {
  const p = await postRow(params.id);
  if (!p) return { status: 404, body: { error: 'not_found' } };
  const on = !(body && body.on === false);
  if (on) await db.prepare('INSERT INTO post_saves (post_id, user_id, created_at) VALUES (?,?,?) ON CONFLICT DO NOTHING').run(p.id, user.id, now());
  else await db.prepare('DELETE FROM post_saves WHERE post_id = ? AND user_id = ?').run(p.id, user.id);
  const n = await db.prepare('SELECT COUNT(*) AS n FROM post_saves WHERE post_id = ?').get(p.id);
  return { status: 200, body: { saved: on, saves: Number(n.n) } };
}, { auth: true });
const replySelect = 'SELECT r.id, r.post_id, r.body, r.created_at, u.id AS user_id, u.name FROM post_replies r JOIN users u ON u.id = r.user_id';
on('GET', '/api/posts/:id/replies', async ({ params }) => ({
  status: 200,
  body: { replies: await db.prepare(replySelect + ' WHERE r.post_id = ? ORDER BY r.id').all(Number(params.id)) },
}));
on('POST', '/api/posts/:id/replies', async ({ user, params, body }) => {
  const p = await postRow(params.id);
  if (!p) return { status: 404, body: { error: 'not_found' } };
  const text = clean(body.body, 800);
  if (text.length < 1) return { status: 400, body: { error: 'empty_reply' } };
  const i = await db.prepare('INSERT INTO post_replies (post_id, user_id, body, created_at) VALUES (?,?,?,?)').run(p.id, user.id, text, now());
  return { status: 201, body: { reply: await db.prepare(replySelect + ' WHERE r.id = ?').get(i.lastInsertRowid) } };
}, { auth: true });

const haversine = (aLat, aLng, bLat, bLng) => {
  const R = 6371, dLat = (bLat - aLat) * Math.PI / 180, dLng = (bLng - aLng) * Math.PI / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};
on('GET', '/api/housing', async ({ query, req }) => {
  const me = await currentUser(req);
  const unlock = await canSeeHousing(me);
  /* An empty query value is not a point at (0,0): Number('') is 0, which put every listing
     4700 km away from a phone that had never set a location. */
  const qLat = query.get('lat'), qLng = query.get('lng');
  const lat = qLat === null || qLat === '' ? NaN : Number(qLat);
  const lng = qLng === null || qLng === '' ? NaN : Number(qLng);
  const rows = await db.prepare('SELECT l.*, u.name AS owner_name FROM listings l JOIN users u ON u.id = l.user_id ORDER BY l.id DESC').all();
  const hasOrigin = Number.isFinite(lat) && Number.isFinite(lng);
  const out = rows.map((r) => {
    const mine = !!me && r.user_id === me.id;
    const full = unlock || mine;
    /* The address, the notes and the owner are what a subscriber pays for. The card stays visible so
       anyone can see what is on the market; these fields are simply not sent to a non-subscriber. */
    return {
      id: r.id, title: r.title, area: r.area, price: r.price, beds: r.beds, plan: r.plan, created_at: r.created_at,
      lat: r.lat, lng: r.lng, mine,
      distance_km: hasOrigin && r.lat != null && r.lng != null ? Math.round(haversine(lat, lng, r.lat, r.lng) * 100) / 100 : null,
      locked: !full,
      address: full ? r.address : null,
      notes: full ? r.notes : null,
      owner_name: full ? r.owner_name : null,
      owner_id: full ? r.user_id : null,
    };
  }).sort((x, y) => (x.distance_km ?? 1e9) - (y.distance_km ?? 1e9));
  return { status: 200, body: { listings: out, origin: hasOrigin ? { lat, lng } : null, locked_count: out.filter((l) => l.locked).length, housing_unlocked: unlock } };
});
on('POST', '/api/housing', async ({ user, body }) => {
  const title = clean(body.title, 120);
  if (title.length < 3) return { status: 400, body: { error: 'invalid_title' } };
  const plan = body.plan === 'listing_plan' ? 'listing_plan' : 'commission';
  const lat = Number(body.lat), lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return { status: 400, body: { error: 'location_required' } };
  const info = await db.prepare('INSERT INTO listings (user_id, title, area, price, beds, notes, address, lat, lng, plan, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(user.id, title, clean(body.area, 80), Math.max(0, Number(body.price) || 0), Math.max(1, Number(body.beds) || 1), clean(body.notes, 500), clean(body.address, 200), lat, lng, plan, now());
  const listingId = info.lastInsertRowid;
  if (plan === 'listing_plan' && Number(PRICING.products.listing_plan.monthly_fee) > 0) {
    await recordCharge({ userId: user.id, listingId, kind: 'listing_fee', amountCents: Number(PRICING.products.listing_plan.monthly_fee) * 100, note: 'خطة شهرية للإعلان' });
  }
  return { status: 201, body: { listing: await db.prepare('SELECT * FROM listings WHERE id = ?').get(info.lastInsertRowid), payment_live: false, pricing: PRICING } };
}, { auth: true });

const conversationWith = async (me, other) => {
  const a = Math.min(me, other), b = Math.max(me, other);
  let c = await db.prepare('SELECT * FROM conversations WHERE a = ? AND b = ?').get(a, b);
  if (!c) { const i = await db.prepare('INSERT INTO conversations (a,b,created_at) VALUES (?,?,?)').run(a, b, now()); c = await db.prepare('SELECT * FROM conversations WHERE id = ?').get(i.lastInsertRowid); }
  return c;
};
on('POST', '/api/housing/:id/rented', async ({ user, params, body }) => {
  const l = await db.prepare('SELECT * FROM listings WHERE id = ?').get(Number(params.id));
  if (!l) return { status: 404, body: { error: 'not_found' } };
  if (l.user_id !== user.id) return { status: 403, body: { error: 'forbidden' } };
  const months = Math.max(1, Number(body.months) || 1);
  const gross = (Number(l.price) || 0) * months;
  if (l.plan === 'commission') {
    const pct = Number(PRICING.products.commission.pct);
    await recordCharge({ userId: user.id, listingId: l.id, kind: 'commission', amountCents: Math.round(gross * (pct / 100) * 100), note: `عمولة ${pct}% على ${months} شهر` });
  }
  await db.prepare("UPDATE listings SET notes = notes || ' · اتأجر' WHERE id = ?").run(l.id);
  return { status: 200, body: { ok: true, payment_live: false } };
}, { auth: true });

on('GET', '/api/money/mine', async ({ user }) => ({
  status: 200,
  body: {
    payment_live: false,
    pricing: PRICING,
    invoices: await db.prepare('SELECT * FROM invoices WHERE user_id = ? ORDER BY id DESC').all(user.id),
  },
}), { auth: true });

on('GET', '/api/admin/money', async () => {
  const inv = await db.prepare(`SELECT i.*, u.name FROM invoices i JOIN users u ON u.id = i.user_id ORDER BY i.id DESC LIMIT 200`).all();
  const sum = (st) => inv.filter((i) => i.status === st).reduce((a, b) => a + b.amount_cents, 0);
  const byUser = await db.prepare(`SELECT u.id, u.name, SUM(i.amount_cents) AS owed_cents, COUNT(*) AS n
    FROM invoices i JOIN users u ON u.id = i.user_id WHERE i.status = 'unpaid' GROUP BY u.id ORDER BY owed_cents DESC`).all();
  return {
    status: 200,
    body: {
      payment_live: false,
      pricing: PRICING,
      earned_cents: sum('paid'),
      outstanding_cents: sum('unpaid'),
      invoices: inv,
      owed_by_user: byUser,
      plans_by_listing: await db.prepare(`SELECT l.id, l.title, l.plan, l.price, u.name FROM listings l JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 100`).all(),
      collected_by_kind: ['listing_fee', 'commission'].map((k) => ({ kind: k, paid_cents: inv.filter((i) => i.kind === k && i.status === 'paid').reduce((a, b) => a + b.amount_cents, 0), unpaid_cents: inv.filter((i) => i.kind === k && i.status === 'unpaid').reduce((a, b) => a + b.amount_cents, 0) })),
      ledger: await db.prepare('SELECT * FROM ledger ORDER BY id DESC LIMIT 200').all(),
    },
  };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/chats', async ({ user }) => {
  const rows = await db.prepare(`SELECT c.id, c.a, c.b,
      (SELECT body FROM messages m WHERE m.conv_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_body,
      (SELECT created_at FROM messages m WHERE m.conv_id = c.id ORDER BY m.id DESC LIMIT 1) AS last_at,
      (SELECT COUNT(*) FROM messages m WHERE m.conv_id = c.id) AS total
    FROM conversations c WHERE c.a = ? OR c.b = ? ORDER BY last_at DESC`).all(user.id, user.id);
  const withNames = await Promise.all(rows.map(async (r) => {
    const other = r.a === user.id ? r.b : r.a;
    const u = (await db.prepare('SELECT id, name, uni FROM users WHERE id = ?').get(other)) || {};
    return { id: r.id, other, name: u.name || '', uni: u.uni || '', last_body: r.last_body || '', last_at: r.last_at || '', total: r.total };
  }));
  return { status: 200, body: { chats: withNames } };
}, { auth: true });
on('GET', '/api/chats/:id', async ({ user, params }) => {
  const c = await db.prepare('SELECT * FROM conversations WHERE id = ?').get(Number(params.id));
  if (!c || (c.a !== user.id && c.b !== user.id)) return { status: 404, body: { error: 'not_found' } };
  const msgs = await db.prepare('SELECT m.*, u.name AS from_name FROM messages m JOIN users u ON u.id = m.from_user WHERE conv_id = ? ORDER BY m.id').all(c.id);
  return { status: 200, body: { conversation: { id: c.id, a: c.a, b: c.b }, messages: msgs } };
}, { auth: true });
on('POST', '/api/chats/:id/messages', async ({ user, params, body }) => {
  const c = await db.prepare('SELECT * FROM conversations WHERE id = ?').get(Number(params.id));
  if (!c || (c.a !== user.id && c.b !== user.id)) return { status: 404, body: { error: 'not_found' } };
  const text = clean(body.body, 2000);
  if (!text) return { status: 400, body: { error: 'empty_message' } };
  const i = await db.prepare('INSERT INTO messages (conv_id, from_user, body, created_at) VALUES (?,?,?,?)').run(c.id, user.id, text, now());
  return { status: 201, body: { message: await db.prepare('SELECT * FROM messages WHERE id = ?').get(i.lastInsertRowid) } };
}, { auth: true });
on('POST', '/api/chats/with/:userId', async ({ user, params }) => {
  const other = Number(params.userId);
  if (!await db.prepare('SELECT 1 FROM users WHERE id = ?').get(other)) return { status: 404, body: { error: 'no_user' } };
  /* Contacting a listing owner is part of what a subscriber pays for: the server refuses the chat,
     not just the button. Anyone else can still talk to anyone who is not advertising a place. */
  const owns = await db.prepare('SELECT 1 FROM listings WHERE user_id = ? LIMIT 1').get(other);
  if (owns && !(await canSeeHousing(user))) return { status: 403, body: { error: 'premium_required', feature: 'housing' } };
  const c = await conversationWith(user.id, other);
  return { status: 200, body: { conversation: { id: c.id, a: c.a, b: c.b } } };
}, { auth: true });

/* ================= app: support + identity ================= */
on('POST', '/api/tickets', async ({ user, body }) => {
  const text = clean(body.body, 4000);
  if (text.length < 5) return { status: 400, body: { error: 'empty_ticket' } };
  const i = await db.prepare('INSERT INTO tickets (user_id, kind, body, created_at) VALUES (?,?,?,?)').run(user.id, clean(body.kind, 40) || 'account', text, now());
  await audit({ actorId: user.id, actorRole: user.role, action: 'ticket.create', targetKind: 'ticket', targetId: i.lastInsertRowid });
  return { status: 201, body: { ticket: await db.prepare('SELECT * FROM tickets WHERE id = ?').get(i.lastInsertRowid) } };
}, { auth: true });
on('GET', '/api/tickets', async ({ user }) => ({
  status: 200,
  body: { tickets: await Promise.all((await db.prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY id DESC').all(user.id)).map(async (t) => ({ ...t, replies: await db.prepare('SELECT author_kind, body, created_at FROM ticket_replies WHERE ticket_id = ? ORDER BY id').all(t.id) }))) },
}), { auth: true });

on('POST', '/api/identity-requests', async ({ user, body }) => {
  const to = normPhone(body.to_phone);
  if (!isPhone(to)) return { status: 400, body: { error: 'invalid_phone' } };
  if (await db.prepare('SELECT 1 FROM users WHERE phone = ?').get(to)) return { status: 409, body: { error: 'phone_taken' } };
  const pending = await db.prepare("SELECT 1 FROM id_requests WHERE user_id = ? AND state = 'pending'").get(user.id);
  if (pending) return { status: 409, body: { error: 'already_pending' } };
  const i = await db.prepare('INSERT INTO id_requests (user_id, from_phone, to_phone, docs, created_at) VALUES (?,?,?,?,?)')
    .run(user.id, user.phone, to, JSON.stringify(Array.isArray(body.docs) ? body.docs.slice(0, 6).map((d) => clean(d, 60)) : []), now());
  await audit({ actorId: user.id, actorRole: user.role, action: 'identity.request', targetKind: 'id_request', targetId: i.lastInsertRowid });
  return { status: 201, body: { request: await db.prepare('SELECT * FROM id_requests WHERE id = ?').get(i.lastInsertRowid) } };
}, { auth: true });
on('GET', '/api/identity-requests', async ({ user }) => ({
  status: 200,
  body: { requests: await db.prepare('SELECT * FROM id_requests WHERE user_id = ? ORDER BY id DESC').all(user.id) },
}), { auth: true });

/* ================= control: staff/owner ================= */
on('GET', '/api/admin/tickets', async ({ user, query }) => {
  const state = query.get('state');
  const rows = state
    ? await db.prepare(`SELECT t.*, u.name, u.phone, u.email, u.uni, u.college FROM tickets t JOIN users u ON u.id = t.user_id WHERE t.state = ? ORDER BY t.id DESC`).all(state)
    : await db.prepare(`SELECT t.*, u.name, u.phone, u.email, u.uni, u.college FROM tickets t JOIN users u ON u.id = t.user_id ORDER BY t.id DESC`).all();
  return { status: 200, body: { tickets: await Promise.all(rows.map(async (t) => ({ ...t, replies: await db.prepare('SELECT id, author_kind, author_id, body, created_at FROM ticket_replies WHERE ticket_id = ? ORDER BY id').all(t.id) }))) } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/tickets/:id/reply', async ({ user, params, body }) => {
  const t = await db.prepare('SELECT * FROM tickets WHERE id = ?').get(Number(params.id));
  if (!t) return { status: 404, body: { error: 'not_found' } };
  const text = clean(body.body, 4000);
  if (!text) return { status: 400, body: { error: 'empty_reply' } };
  /* A pressed-twice reply button must not reach the person twice. The Control sends a key that stays
     the same while the words do not change, so a second press carrying that key gets the same answer
     and writes nothing. A press with no key (an older build, or a retry after a dropped response) is
     caught by the same words on the same ticket from the same person inside two minutes. */
  const dedupe = clean(body.dedupe, 64) || null;
  const already = dedupe
    ? await db.prepare('SELECT id FROM ticket_replies WHERE dedupe = ?').get(dedupe)
    : await db.prepare("SELECT id FROM ticket_replies WHERE ticket_id = ? AND author_kind = 'staff' AND author_id = ? AND body = ? AND created_at > ?").get(t.id, user.id, text, new Date(Date.now() - 120e3).toISOString());
  if (already) return { status: 200, body: { ok: true, duplicate: true, reply_id: already.id } };
  try {
    await db.prepare('INSERT INTO ticket_replies (ticket_id, author_kind, author_id, body, dedupe, created_at) VALUES (?,?,?,?,?,?)').run(t.id, 'staff', user.id, text, dedupe, now());
  } catch (e) {
    /* two presses in the same instant both get past the read above; the unique index settles it */
    if (/unique|duplicate key/i.test(String(e && e.message))) return { status: 200, body: { ok: true, duplicate: true } };
    throw e;
  }
  await db.prepare("UPDATE tickets SET state = 'replied' WHERE id = ?").run(t.id);
  await notify(t.user_id, 'ticket_reply', 'رد على تذكرتك', text.slice(0, 200));
  const owner = await db.prepare('SELECT * FROM users WHERE id = ?').get(t.user_id);
  if (owner?.email) await queueMail(owner.email, `رد على تذكرتك #${t.id} — Eghterab`, `${text}\n\nتذكرة #${t.id}\n— فريق Eghterab\n${PUBLIC_URL}`);
  await audit({ actorId: user.id, actorRole: user.role, action: 'ticket.reply', targetKind: 'ticket', targetId: t.id });
  return { status: 200, body: { ok: true } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/tickets/:id/close', async ({ user, params }) => {
  const t = await db.prepare('SELECT * FROM tickets WHERE id = ?').get(Number(params.id));
  if (!t) return { status: 404, body: { error: 'not_found' } };
  await db.prepare("UPDATE tickets SET state = 'closed', closed_at = ? WHERE id = ?").run(now(), t.id);
  await audit({ actorId: user.id, actorRole: user.role, action: 'ticket.close', targetKind: 'ticket', targetId: t.id });
  return { status: 200, body: { ok: true } };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/identity-requests', async () => {
  const rows = await db.prepare(`SELECT r.*, u.name, u.uni, u.college FROM id_requests r JOIN users u ON u.id = r.user_id ORDER BY r.id DESC`).all();
  return { status: 200, body: { requests: await Promise.all(rows.map(async (r) => ({ ...r, docs: JSON.parse(r.docs || '[]'), history: await db.prepare('SELECT rd.*, a.name AS actor_name FROM review_decisions rd JOIN users a ON a.id = rd.actor_id WHERE rd.request_id = ? ORDER BY rd.id').all(r.id) }))) } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/identity-requests/:id/decision', async ({ user, params, body }) => {
  const r = await db.prepare('SELECT * FROM id_requests WHERE id = ?').get(Number(params.id));
  if (!r) return { status: 404, body: { error: 'not_found' } };
  if (r.state !== 'pending') return { status: 409, body: { error: 'already_decided' } };
  const action = body.action === 'approve' ? 'approve' : body.action === 'reject' ? 'reject' : null;
  if (!action) return { status: 400, body: { error: 'invalid_action' } };
  const reason = clean(body.reason, 500);
  if (action === 'reject' && !reason) return { status: 400, body: { error: 'reason_required' } };
  const decision = (t) => t.prepare('INSERT INTO review_decisions (request_id, stage, action, reason, actor_id, created_at) VALUES (?,?,?,?,?,?)')
    .run(r.id, r.stage, action, reason, user.id, now());
  /* Two admins pressing at the same moment must not both win. The guard is the update itself: the row
     only moves while it is still pending at the stage this request read, so the loser gets a 409 and
     leaves no decision row behind. */
  const stale = () => Object.assign(new Error('already_decided'), { stale: true });
  const claim = async (t, sql, ...args) => {
    const res = await t.prepare(sql).run(...args);
    if (!res.changes) throw stale();
    return res;
  };
  const onStale = (e) => { if (e && e.stale) return { status: 409, body: { error: 'already_decided' } }; throw e; };

  if (action === 'reject') {
    /* the decision row and the state change are one fact: both or neither */
    try {
      await db.tx(async (t) => {
        await claim(t, "UPDATE id_requests SET state = 'rejected', decided_at = ? WHERE id = ? AND state = 'pending' AND stage = ?", now(), r.id, r.stage);
        await decision(t);
      });
    } catch (e) { return onStale(e); }
    await notify(r.user_id, 'identity_rejected', 'طلب تغيير الرقم اترفض', reason);
    await notify(1, 'review_rejection', 'رفض محتاج مراجعتك', `الطلب ${r.id} · مرحلة ${r.stage} · ${reason}`);
    const who = await db.prepare('SELECT * FROM users WHERE id = ?').get(r.user_id);
    if (who?.email) await queueMail(who.email, 'طلب تغيير الرقم اترفض — Eghterab', `طلب تغيير رقمك اترفض في مرحلة ${r.stage}.\nالسبب: ${reason}\n\nرقمك الحالي زي ما هو، ومش محتاج تعمل حاجة. لو عايز تعيد الطلب، ابعته تاني من التطبيق.\n— فريق Eghterab\n${PUBLIC_URL}`);
    await audit({ actorId: user.id, actorRole: user.role, action: 'identity.reject', targetKind: 'id_request', targetId: r.id, reason, meta: { stage: r.stage } });
    return { status: 200, body: { ok: true, state: 'rejected', escalated: true } };
  }
  if (r.stage < 3) {
    try {
      await db.tx(async (t) => {
        await claim(t, 'UPDATE id_requests SET stage = stage + 1 WHERE id = ? AND state = \'pending\' AND stage = ?', r.id, r.stage);
        await decision(t);
      });
    } catch (e) { return onStale(e); }
    await audit({ actorId: user.id, actorRole: user.role, action: 'identity.approve_stage', targetKind: 'id_request', targetId: r.id, meta: { stage: r.stage } });
    return { status: 200, body: { ok: true, stage: r.stage + 1, state: 'pending' } };
  }
  if (await db.prepare('SELECT 1 FROM users WHERE phone = ?').get(r.to_phone)) return { status: 409, body: { error: 'phone_taken' } };
  /* the final decision, the new number, the closed request and the revoked sessions are one
     fact: all of them commit together or none of them does */
  try {
    await db.tx(async (t) => {
      await claim(t, "UPDATE id_requests SET state = 'approved', decided_at = ? WHERE id = ? AND state = 'pending' AND stage = 3", now(), r.id);
      await decision(t);
      await t.prepare('UPDATE users SET phone = ? WHERE id = ?').run(r.to_phone, r.user_id);
      await t.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ?').run(now(), r.user_id);
    });
  } catch (e) {
    if (e && e.stale) return { status: 409, body: { error: 'already_decided' } };
    if (/unique|duplicate key/i.test(String(e.message))) return { status: 409, body: { error: 'phone_taken' } };
    throw e;
  }
  await notify(r.user_id, 'identity_approved', 'رقمك اتغير', 'سجّل دخول بالرقم الجديد. مفيش باسورد بيتبعت في رسالة.');
  const who2 = await db.prepare('SELECT * FROM users WHERE id = ?').get(r.user_id);
  if (who2?.email) await queueMail(who2.email, 'رقمك اتغير — Eghterab', `اتوافق على تغيير الرقم بعد ٣ مراحل.\nالرقم الجديد: ${r.to_phone}\n\nالجلسات القديمة اتقفلت، فسجّل دخول بالرقم الجديد وكلمة السر اللي معاك. إحنا مش بنبعت كلمات سر في الإيميل.\n— فريق Eghterab\n${PUBLIC_URL}`);
  await audit({ actorId: user.id, actorRole: user.role, action: 'identity.approve_final', targetKind: 'id_request', targetId: r.id, meta: { stage: 3 } });
  return { status: 200, body: { ok: true, state: 'approved', sessions_revoked: true } };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/duplicates', async () => {
  const byNid = await db.prepare(`SELECT nid AS key, COUNT(*) c FROM users WHERE nid IS NOT NULL GROUP BY nid HAVING COUNT(*) > 1`).all();
  const byEmail = await db.prepare(`SELECT lower(email) AS key, COUNT(*) c FROM users GROUP BY lower(email) HAVING COUNT(*) > 1`).all();
  const byName = await db.prepare(`SELECT lower(name)||'·'||lower(college) AS key, COUNT(*) c FROM users GROUP BY lower(name), lower(college) HAVING COUNT(*) > 1`).all();
  const collect = async (rule, rows, field) => (await Promise.all(rows.map(async (r) => {
    const users = field === 'nid'
      ? await db.prepare('SELECT id, name, phone, email, uni, college, created_at FROM users WHERE nid = ?').all(r.key)
      : field === 'email'
        ? await db.prepare('SELECT id, name, phone, email, uni, college, created_at FROM users WHERE lower(email) = ?').all(r.key)
        : await db.prepare(`SELECT id, name, phone, email, uni, college, created_at FROM users WHERE lower(name)||'·'||lower(college) = ?`).all(r.key);
    return { rule, key: r.key, confidence: field === 'nid' ? 100 : field === 'email' ? 94 : 68, users };
  }))).flat();
  const pairs = [...await collect('nid', byNid, 'nid'), ...await collect('email', byEmail, 'email'), ...await collect('name', byName, 'name')];
  return { status: 200, body: { pairs } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/users', async ({ user, body }) => {
  if (user.role !== 'owner') return { status: 403, body: { error: 'owner_only' } };
  if (await full()) return { status: 409, body: { error: 'instance_full', accounts: await accountCount(), cap: CAP } };
  const phone = normPhone(body.phone), email = clean(body.email, 160).toLowerCase();
  const name = clean(body.name, 80), pw = String(body.password || '');
  if (!isPhone(phone)) return { status: 400, body: { error: 'invalid_phone' } };
  if (!isEmail(email)) return { status: 400, body: { error: 'invalid_email' } };
  if (name.length < 3) return { status: 400, body: { error: 'invalid_name' } };
  if (pw.length < 8) return { status: 400, body: { error: 'weak_password' } };
  if (await db.prepare('SELECT 1 FROM users WHERE phone = ? OR lower(email) = ?').get(phone, email)) return { status: 409, body: { error: 'exists' } };
  const role = ['student', 'staff', 'owner'].includes(body.role) ? body.role : 'student';
  const { salt, hash } = hashPassword(pw);
  const info = await db.prepare('INSERT INTO users (phone,email,name,uni,college,year,nid,role,verified,password_salt,password_hash,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(phone, email, name, clean(body.uni, 80), clean(body.college, 80), clean(body.year, 40), null, role, 1, salt, hash, now());
  await db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(info.lastInsertRowid);
  await audit({ actorId: user.id, actorRole: user.role, action: 'admin.create_user', targetKind: 'user', targetId: info.lastInsertRowid, meta: { role } });
  return { status: 201, body: { user: publicUser(await db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid)) } };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/users', async ({ query }) => {
  const rows = await Promise.all((await db.prepare('SELECT * FROM users_public ORDER BY id DESC').all()).map(async (u) => {
    const active = await activeEntitlements(u.id);
    const last = await db.prepare(`SELECT e.feature, e.granted_at, e.expires_at, g.name AS granted_by_name FROM entitlements e
      JOIN users g ON g.id = e.granted_by WHERE e.user_id = ? AND e.revoked_at IS NULL ORDER BY e.id DESC LIMIT 1`).get(u.id);
    return {
      ...u,
      premium: active.length > 0,
      premium_count: active.length,
      premium_features: active.map((a) => a.feature),
      premium_since: last ? last.granted_at : null,
      premium_until: active.map((a) => a.expires_at).filter(Boolean).sort()[0] || null,
      premium_by: last ? last.granted_by_name : null,
    };
  }));
  const sub = query.get('sub') || 'all';
  const status = query.get('status') || 'all';
  const role = query.get('role') || 'all';
  const q = (query.get('q') || '').trim().toLowerCase();
  const users = rows.filter((u) => (sub === 'all' ? true : sub === 'premium' ? u.premium : !u.premium))
    .filter((u) => status === 'all' || u.status === status)
    .filter((u) => role === 'all' || u.role === role)
    .filter((u) => !q || `${u.name} ${u.phone} ${u.email} ${u.uni} ${u.college}`.toLowerCase().includes(q));
  return { status: 200, body: { users, accounts: await accountCount(), cap: CAP, premium_accounts: rows.filter((u) => u.premium).length, filter: sub || 'all' } };
}, { auth: true, role: ['staff', 'owner'] });
on('POST', '/api/admin/users/:id/status', async ({ user, params, body }) => {
  const id = Number(params.id);
  const next = body.status === 'active' ? 'active' : body.status === 'suspended' ? 'suspended' : body.status === 'banned' ? 'banned' : null;
  if (!next) return { status: 400, body: { error: 'invalid_status' } };
  if (id === user.id) return { status: 409, body: { error: 'cannot_change_own_status' } };
  const target = await db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) return { status: 404, body: { error: 'not_found' } };
  /* only a full admin can touch another admin's account */
  if (target.role === 'owner' && user.role !== 'owner') return { status: 403, body: { error: 'forbidden' } };
  const reason = clean(body.reason, 300);
  if (!reason) return { status: 400, body: { error: 'reason_required' } };
  if (target.status === next) return { status: 409, body: { error: 'already_in_that_state' } };
  /* the state and the closed sessions move together: a suspended account cannot keep a live session */
  try {
    await db.tx(async (t) => {
      const moved = await t.prepare('UPDATE users SET status = ? WHERE id = ? AND status = ?').run(next, id, target.status);
      if (!moved.changes) throw Object.assign(new Error('already_in_that_state'), { stale: true });
      if (next !== 'active') await t.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now(), id);
    });
  } catch (e) {
    if (e && e.stale) return { status: 409, body: { error: 'already_in_that_state' } };
    throw e;
  }
  await notify(id, 'account_status', next === 'active' ? 'حسابك رجع شغّال' : next === 'suspended' ? 'حسابك متوقف مؤقتًا' : 'حسابك محظور', reason);
  await audit({ actorId: user.id, actorRole: user.role, action: 'user.status', targetKind: 'user', targetId: id, reason, meta: { status: next, from: target.status } });
  return { status: 200, body: { ok: true, status: next, sessions_revoked: next !== 'active' } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/invoices/:id/void', async ({ user, params, body }) => {
  const id = Number(params.id);
  const inv = await db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
  if (!inv) return { status: 404, body: { error: 'not_found' } };
  if (inv.status !== 'unpaid') return { status: 409, body: { error: 'not_unpaid', status: inv.status } };
  const reason = clean(body.reason, 300);
  if (!reason) return { status: 400, body: { error: 'reason_required' } };
  /* a charge that should never have existed is cancelled, not deleted: the invoice is kept as void,
     its open debit is closed, and a credit row says why */
  await db.tx(async (t) => {
    await t.prepare("UPDATE invoices SET status = 'void' WHERE id = ?").run(id);
    await t.prepare("UPDATE ledger SET status = 'settled' WHERE invoice_id = ? AND direction = 'debit'").run(id);
    await t.prepare('INSERT INTO ledger (invoice_id, user_id, direction, amount_cents, status, note, created_at) VALUES (?,?,?,?,?,?,?)')
      .run(id, inv.user_id, 'credit', inv.amount_cents, 'settled', reason, now());
  });
  await audit({ actorId: user.id, actorRole: user.role, action: 'invoice.void', targetKind: 'invoice', targetId: id, reason, meta: { amount_cents: inv.amount_cents, kind: inv.kind } });
  return { status: 200, body: { ok: true, status: 'void' } };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/mail', async () => ({
  status: 200,
  body: {
    configured: !!MAIL,
    from: MAIL ? MAIL.from : null,
    host: MAIL ? MAIL.host_label : null,
    entries: await db.prepare('SELECT id, to_email, subject, state, error, created_at, sent_at FROM outbox ORDER BY id DESC LIMIT 100').all(),
  },
}), { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/users/:id/entitlements', async ({ params }) => ({
  status: 200,
  body: {
    premium: PREMIUM,
    overrides: await db.prepare(`SELECT e.*, g.name AS granted_by_name, r.name AS revoked_by_name FROM entitlements e
      JOIN users g ON g.id = e.granted_by LEFT JOIN users r ON r.id = e.revoked_by
      WHERE e.user_id = ? ORDER BY e.id DESC`).all(Number(params.id)),
  },
}), { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/users/:id/entitlements', async ({ user, params, body }) => {
  const target = await db.prepare('SELECT * FROM users WHERE id = ?').get(Number(params.id));
  if (!target) return { status: 404, body: { error: 'not_found' } };
  const feature = clean(body.feature, 60);
  if (!PREMIUM.some((f) => f.key === feature)) return { status: 400, body: { error: 'unknown_feature' } };
  const reason = clean(body.reason, 400);
  if (!reason) return { status: 400, body: { error: 'reason_required' } };
  const already = await db.prepare('SELECT 1 FROM entitlements WHERE user_id = ? AND feature = ? AND revoked_at IS NULL').get(target.id, feature);
  if (already) return { status: 409, body: { error: 'already_granted' } };
  const days = Number(body.days);
  const expires = Number.isFinite(days) && days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null;
  const i = await db.prepare('INSERT INTO entitlements (user_id, feature, granted_by, reason, granted_at, expires_at) VALUES (?,?,?,?,?,?)').run(target.id, feature, user.id, reason, now(), expires);
  await notify(target.id, 'entitlement_granted', 'ميزة اتفتحت لك', `${feature} — من الإدارة`);
  await audit({ actorId: user.id, actorRole: user.role, action: 'entitlement.grant', targetKind: 'user', targetId: target.id, reason, meta: { feature } });
  return { status: 201, body: { ok: true, id: i.lastInsertRowid } };
}, { auth: true, role: ['staff', 'owner'] });

on('POST', '/api/admin/users/:id/entitlements/:feature/revoke', async ({ user, params, body }) => {
  const target = await db.prepare('SELECT * FROM users WHERE id = ?').get(Number(params.id));
  if (!target) return { status: 404, body: { error: 'not_found' } };
  const row = await db.prepare('SELECT * FROM entitlements WHERE user_id = ? AND feature = ? AND revoked_at IS NULL ORDER BY id DESC LIMIT 1').get(target.id, params.feature);
  if (!row) return { status: 404, body: { error: 'not_granted' } };
  const reason = clean(body.reason, 400);
  if (!reason) return { status: 400, body: { error: 'reason_required' } };
  await db.prepare('UPDATE entitlements SET revoked_by = ?, revoked_reason = ?, revoked_at = ? WHERE id = ?').run(user.id, reason, now(), row.id);
  await audit({ actorId: user.id, actorRole: user.role, action: 'entitlement.revoke', targetKind: 'user', targetId: target.id, reason, meta: { feature: row.feature } });
  return { status: 200, body: { ok: true } };
}, { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/sessions', async () => ({
  status: 200,
  body: {
    sessions: await db.prepare(`SELECT substr(s.token_hash, 1, 12) AS id, s.user_id, u.name, s.platform, s.browser, s.kind, s.created_at, s.last_seen_at, s.revoked_at, s.expires_at
      FROM sessions s JOIN users u ON u.id = s.user_id ORDER BY s.last_seen_at DESC LIMIT 300`).all(),
  },
}), { auth: true, role: ['staff', 'owner'] });

on('GET', '/api/admin/audit', async () => ({
  status: 200,
  body: {
    entries: await db.prepare(`SELECT a.id, a.actor_id, a.actor_role, a.action, a.target_kind, a.target_id, a.reason, a.meta, a.created_at,
      u.name AS actor_name FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 200`).all(),
  },
}), { auth: true, role: ['staff', 'owner'] });

/* ================= controller mode ================= */
on('POST', '/api/controller/:ticketId/enter', async ({ user, params, body }) => {
  const reason = clean(body.reason, 300);
  if (!reason) return { status: 400, body: { error: 'reason_required' } };
  const data = await controllerAccount(Number(params.ticketId));
  if (!data) return { status: 404, body: { error: 'not_found' } };
  await audit({ actorId: user.id, actorRole: user.role, action: 'controller.enter', targetKind: 'ticket', targetId: params.ticketId, reason });
  return { status: 200, body: { ...data, thread: await controllerTicketThread(Number(params.ticketId)) } };
}, { auth: true, role: ['staff', 'owner'] });

/* ---------- portfolio and CV ----------
   One document per person, stored on the server so it follows the account to any device.
   The shape is the client's business; the server owns the size cap, who may read it, and the
   audit trail. Nothing here is public unless the person says so. */
const DOC_MAX = 20000;
const docOf = (body, key) => {
  const raw = body && typeof body[key] === 'object' && body[key] ? body[key] : null;
  if (!raw) return { error: 'invalid_document' };
  const text = JSON.stringify(raw);
  if (text.length > DOC_MAX) return { error: 'document_too_large' };
  return { text };
};

on('GET', '/api/portfolio', async ({ user }) => {
  const row = await db.prepare('SELECT data, is_public, updated_at FROM portfolio WHERE user_id = ?').get(user.id);
  return { status: 200, body: { portfolio: row ? JSON.parse(row.data) : null, is_public: row ? Number(row.is_public) === 1 : true, updated_at: row ? row.updated_at : null } };
}, { auth: true });

on('PUT', '/api/portfolio', async ({ user, body }) => {
  const d = docOf(body, 'portfolio');
  if (d.error) return { status: 400, body: { error: d.error } };
  const isPublic = body.is_public === false || body.is_public === 0 ? 0 : 1;
  const at = now();
  await db.prepare('INSERT INTO portfolio (user_id, data, is_public, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, is_public = excluded.is_public, updated_at = excluded.updated_at')
    .run(user.id, d.text, isPublic, at);
  await audit({ actorId: user.id, actorRole: user.role, action: 'portfolio.save', targetKind: 'user', targetId: user.id, meta: { is_public: isPublic } });
  return { status: 200, body: { ok: true, is_public: isPublic === 1, updated_at: at } };
}, { auth: true });

on('GET', '/api/portfolio/:userId', async ({ params }) => {
  /* public read: only what the person chose to show, plus the name and university that already sit in
     the public view of an account. Nothing private is joined in. */
  const row = await db.prepare('SELECT p.data, p.is_public, u.name, u.uni, u.college FROM portfolio p JOIN users_public u ON u.id = p.user_id WHERE p.user_id = ?').get(Number(params.userId));
  if (!row || Number(row.is_public) !== 1) return { status: 404, body: { error: 'not_found' } };
  return { status: 200, body: { portfolio: JSON.parse(row.data), name: row.name, uni: row.uni, college: row.college } };
});

on('GET', '/api/cv', async ({ user }) => {
  const row = await db.prepare('SELECT data, updated_at FROM cv WHERE user_id = ?').get(user.id);
  return { status: 200, body: { cv: row ? JSON.parse(row.data) : null, updated_at: row ? row.updated_at : null } };
}, { auth: true });

on('PUT', '/api/cv', async ({ user, body }) => {
  const d = docOf(body, 'cv');
  if (d.error) return { status: 400, body: { error: d.error } };
  const at = now();
  await db.prepare('INSERT INTO cv (user_id, data, updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
    .run(user.id, d.text, at);
  await audit({ actorId: user.id, actorRole: user.role, action: 'cv.save', targetKind: 'user', targetId: user.id });
  return { status: 200, body: { ok: true, updated_at: at } };
}, { auth: true });

/* ---------- static ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
async function serveStatic(req, res, pathname) {
  const prefix = Object.keys(STATIC).find((p) => pathname === p || pathname.startsWith(p + '/'));
  if (!prefix) return false;
  if (pathname === '/app/config.js' || pathname === '/control/config.js') {
    const origin = `http://${req.headers.host}`;
    send(res, 200, `window.EGHTERAB_API = ${JSON.stringify(origin)}; window.EGHTERAB_MODE = 'server';`, { 'Content-Type': 'text/javascript; charset=utf-8' });
    return true;
  }
  let rel = pathname.slice(prefix.length).replace(/^\/+/, '') || 'index.html';
  if (!path.extname(rel)) rel = path.join(rel, 'index.html');
  const file = path.join(STATIC[prefix], rel);
  if (!file.startsWith(STATIC[prefix])) return send(res, 403, { error: 'forbidden' }), true;
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...CORS });
    res.end(data);
    return true;
  } catch { return false; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); return res.end(); }
  if (!url.pathname.startsWith('/api/')) {
    /* /control and /app with no trailing slash: index.html asks for style.css, config.js and app.js
       by relative name, so the browser would look for them at the root, get 404, and the tab would
       sit there white with the right title. Send him to the folder first, like "/" already does. */
    if (url.pathname === '/app' || url.pathname === '/control') { res.writeHead(302, { Location: url.pathname + '/', ...CORS }); return res.end(); }
    if (await serveStatic(req, res, url.pathname)) return;
    if (url.pathname === '/') { res.writeHead(302, { Location: '/app/', ...CORS }); return res.end(); }
    return send(res, 404, { error: 'not_found' });
  }
  const urlParts = url.pathname.split('/').filter(Boolean);
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const params = match(r.parts, urlParts);
    if (!params) continue;
    let user = null;
    if (r.opts.auth) {
      user = await currentUser(req);
      if (!user) return send(res, 401, { error: 'unauthorized' });
      if (r.opts.role && !r.opts.role.includes(user.role)) {
        await audit({ actorId: user.id, actorRole: user.role, action: 'forbidden', targetKind: 'route', targetId: url.pathname, reason: 'role' });
        return send(res, 403, { error: 'forbidden' });
      }
    }
    let body = {};
    if (req.method !== 'GET') { try { body = await readBody(req); } catch (e) { return send(res, 400, { error: e.message }); } }
    try {
      const out = await r.handler({ req, res, params, query: url.searchParams, body, user });
      return send(res, out.status, out.body);
    } catch (e) {
      console.error('handler error', url.pathname, e);
      return send(res, 500, { error: 'server_error' });
    }
  }
  return send(res, 404, { error: 'no_route' });
});

const lanAddresses = () => Object.values(networkInterfaces()).flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => n.address);

server.listen(PORT, '0.0.0.0', () => {
  const lan = lanAddresses();
  console.log('');
  console.log('  Eghterab شغال.');
  console.log(`  على اللابتوب:   http://localhost:${PORT}/app/`);
  console.log(`  الكنترول:      http://localhost:${PORT}/control/`);
  if (lan.length) {
    console.log('  على الموبايل (نفس شبكة الواي فاي):');
    for (const ip of lan) {
      console.log(`                 http://${ip}:${PORT}/app/`);
      console.log(`                 http://${ip}:${PORT}/control/`);
    }
    console.log('  لو ويندوز سأل عن الفايروول أول مرة، اختار Allow access.');
  } else {
    console.log('  مفيش شبكة محلية ظاهرة، فمفيش عنوان للموبايل دلوقتي.');
  }
  console.log('  سيب الشباك ده مفتوح. اقفله عشان توقف البرنامج.');
  console.log('');
  const openPath = process.env.OPEN_PATH;
  if (openPath) {
    const url = `http://localhost:${PORT}${openPath}`;
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    setTimeout(() => { try { spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref(); } catch { /* no browser */ } }, 900);
  }
});
