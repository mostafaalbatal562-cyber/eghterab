/* Real email, one configurable transport. No provider is hard-coded and no
   credential ever lives in the repo: everything comes from env vars. */
import tls from 'node:tls';
import net from 'node:net';

export function mailConfig() {
  const url = process.env.SMTP_URL || '';
  const from = (process.env.MAIL_FROM || '').trim();
  if (!url || !from) return null;
  let u;
  try { u = new URL(url); } catch { return null; }
  const plain = u.protocol === 'smtp+plain:';
  const port = Number(u.port || (u.protocol === 'smtps:' ? 465 : 587));
  return {
    host: u.hostname,
    port,
    implicitTls: !plain && (u.protocol === 'smtps:' || port === 465),
    plain,
    user: decodeURIComponent(u.username || ''),
    pass: decodeURIComponent(u.password || ''),
    from,
    name: process.env.MAIL_FROM_NAME || 'Eghterab',
    host_label: `${u.hostname}:${port}`,
  };
}

class Reader {
  constructor(sock) { this.buf = ''; this.waiters = []; this.sock = sock;
    sock.on('data', (d) => { this.buf += d.toString('utf8'); this.flush(); });
    sock.on('error', (e) => this.fail(e));
    sock.on('close', () => this.fail(new Error('smtp_closed')));
  }
  fail(e) { const w = this.waiters; this.waiters = []; w.forEach((x) => x.reject(e)); }
  flush() {
    while (this.waiters.length) {
      const m = this.buf.match(/^((?:\d{3}[- ][^\n]*\n)*\d{3} [^\n]*\n)/);
      if (!m) return;
      this.buf = this.buf.slice(m[1].length);
      const code = Number(m[1].slice(-m[1].split('\n').filter(Boolean).pop().length, 3)) || Number(m[1].slice(0, 3));
      this.waiters.shift().resolve({ code: Number(m[1].slice(0, 3)), text: m[1].trim() });
    }
  }
  read() { return new Promise((resolve, reject) => { this.waiters.push({ resolve, reject }); this.flush(); }); }
  write(s) { this.sock.write(s); }
}

const step = async (r, cmd, want = [250, 235, 220, 221, 334, 354]) => {
  if (cmd != null) r.write(cmd + '\r\n');
  const res = await r.read();
  if (!want.includes(res.code)) throw new Error(`smtp_${res.code}: ${res.text.split('\n')[0]}`);
  return res;
};

export async function smtpSend(cfg, { to, subject, text }) {
  const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');
  const connect = () => cfg.implicitTls
    ? tls.connect({ host: cfg.host, port: cfg.port, servername: cfg.host })
    : net.connect({ host: cfg.host, port: cfg.port });
  let sock = connect();
  await new Promise((res, rej) => { sock.once('ready', res); sock.once('error', rej); });
  let r = new Reader(sock);
  await step(r, null, [220]);
  const ehlo = await step(r, `EHLO ${cfg.host_label.split(':')[0] || 'localhost'}`, [250]);
  if (!cfg.implicitTls && !cfg.plain) {
    if (!/STARTTLS/i.test(ehlo.text)) throw new Error('smtp_no_starttls');
    await step(r, 'STARTTLS', [220]);
    sock = tls.connect({ socket: sock, servername: cfg.host });
    await new Promise((res, rej) => { sock.once('ready', res); sock.once('error', rej); });
    r = new Reader(sock);
    await step(r, `EHLO ${cfg.host_label.split(':')[0] || 'localhost'}`, [250]);
  }
  if (cfg.user) {
    await step(r, 'AUTH LOGIN', [334]);
    await step(r, b64(cfg.user), [334]);
    await step(r, b64(cfg.pass), [235]);
  }
  await step(r, `MAIL FROM:<${cfg.from}>`, [250]);
  await step(r, `RCPT TO:<${to}>`, [250, 251]);
  await step(r, 'DATA', [354]);
  const body = [
    `From: ${cfg.name} <${cfg.from}>`,
    `To: <${to}>`,
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64(text).replace(/(.{76})/g, '$1\r\n'),
  ].join('\r\n');
  await step(r, body + '\r\n.', [250]);
  await step(r, 'QUIT', [221]).catch(() => {});
  sock.end();
  return true;
}
