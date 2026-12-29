// Packs the game in dist/: everything in a folder named after its contents, so browsers can keep it for ever. Run: node pack.mjs
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
process.chdir(import.meta.dirname); const HOME = 'https://minideezel.github.io/ram-and-pinion/'; // only for link previews, which need a full address
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]).filter(f => !f.endsWith('.DS_Store')).sort();
const files = ['js', 'vendor', 'fonts', 'solved'].flatMap(d => walk(`game/${d}`)).concat('game/style.css').map(f => f.slice(5)), h = createHash('sha1'); for (const f of files) h.update(f).update(readFileSync('game/' + f)); const v = h.digest('hex').slice(0, 10);
rmSync('dist', { recursive: true, force: true }); mkdirSync(`dist/v/${v}`, { recursive: true }); for (const f of files) cpSync('game/' + f, `dist/v/${v}/${f}`);
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a); return s.replaceAll(a, b); }; let page = readFileSync('game/index.html', 'utf8'); for (const [a, b] of [['href="style.css"', `href="v/${v}/style.css"`], ['src="js/app.js"', `src="v/${v}/js/app.js"`], ['content="./', `content="${HOME}`]]) page = swap(page, a, b); writeFileSync('dist/index.html', page);
for (const f of ['icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest']) cpSync('game/' + f, 'dist/' + f);
writeFileSync('dist/sw.js', swap(swap(readFileSync('game/sw.js', 'utf8'), '__VERSION__', v), '__FILES__', JSON.stringify(files.map(f => `v/${v}/${f}`)))); writeFileSync('dist/.nojekyll', ''); console.log('dist ready, version', v);
