/* Static boundary check: the controller module's code (comments stripped) must not
   name any private table. Run in CI before every deploy. */
import { readFileSync } from 'node:fs';
const FORBIDDEN = ['messages', 'conversations', 'posts', 'listings', 'stories', 'reels', 'drive_files', 'nid', 'password_hash'];
const raw = readFileSync(new URL('./controller.mjs', import.meta.url), 'utf8');
const code = raw.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/.*$/gm, '$1 ');
const hits = FORBIDDEN.filter((t) => new RegExp(`\\b${t}\\b`).test(code));
if (hits.length) { console.error('controller.mjs reads private tables:', hits.join(', ')); process.exit(1); }
console.log('boundary ok: controller.mjs touches no private tables and no sensitive columns');
