import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist-ui', { recursive: true });
await esbuild.build({
  entryPoints: ['src/main.tsx'], bundle: true, minify: true, jsx: 'automatic',
  target: ['chrome100'], define: { 'process.env.NODE_ENV': '"production"' },
  alias: { '@instinct/files': './src/files-shim.tsx' },
  outfile: 'dist-ui/app.js', logLevel: 'warning',
});
copyFileSync('index.html', 'dist-ui/index.html');
copyFileSync('shipped-style.css', 'dist-ui/style.css');
copyFileSync('wordmark.css', 'dist-ui/wordmark.css');
copyFileSync('app-shell.css', 'dist-ui/app-shell.css');
copyFileSync('desktop-shell.css', 'dist-ui/desktop-shell.css');
console.log('built dist-ui/');
