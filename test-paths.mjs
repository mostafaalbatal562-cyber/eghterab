/* Paths that have to work on Windows as well as here.

   The laptop build died at startup with
     ENOENT: no such file or directory, open 'C:\C:\Users\dell\...\schema.sql'
   because a module built its own folder from new URL(import.meta.url).pathname, which on Windows is
   "/C:/Users/..." — the drive letter lands in the middle of the path. These checks run on any
   platform and fail if that pattern comes back. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { dirOf } from './paths.mjs';

let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (x ? ' → ' + JSON.stringify(x) : '')); } };

console.log('\n1. a Windows file URL gives a folder that can be opened');
const win = 'file:///C:/Users/dell/Downloads/eghterab-real-instance/eghterab-server/pgddl.mjs';
const dir = dirOf(win);
ok('the folder is the one holding the module', path.basename(dir) === 'eghterab-server', dir);
ok('the drive letter is not doubled', !/^[A-Za-z]:[\\/][A-Za-z]:/.test(dir) && !/[\\/]C:/.test(dir.replace(/^\/?[A-Za-z]:/, '')), dir);
const spaced = dirOf('file:///C:/Users/dell/My%20Docs/eghterab-server/x.mjs');
ok('a folder with a space in its name arrives decoded', path.basename(spaced) === 'eghterab-server' && !spaced.includes('%20'), spaced);

console.log('\n2. nothing builds a path from a URL pathname');
const srcs = readdirSync('.').filter((f) => f.endsWith('.mjs') && !f.startsWith('test'));
/* comments talk about the bug this guards against, so they are not code */
const code = (f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const bad = srcs.filter((f) => /import\.meta\.url\s*\)\s*\.pathname/.test(code(f)));
ok('every module uses fileURLToPath', bad.length === 0, bad);
ok('the schema loads from the folder that holds the code', /CREATE TABLE IF NOT EXISTS users/.test(readFileSync(path.join(dirOf(import.meta.url), 'schema.sql'), 'utf8')));

console.log('\n3. the two Windows launchers do not assume where they are run from');
for (const f of ['START.bat', 'CONTROL.bat']) {
  const t = readFileSync(f, 'utf8');
  ok(f + ' moves to its own folder first', /cd \/d "%~dp0"/.test(t));
  ok(f + ' checks for node before it runs', /where node/.test(t));
  ok(f + ' keeps the window open when the server stops', /pause/.test(t));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
