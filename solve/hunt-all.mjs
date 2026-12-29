// node solve/hunt-all.mjs [ids]: runs hunt() for many levels on all cores and leaves what it found in /tmp/rp-hunt/<id>.json
import { fork } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
if (process.send) { const { hunt } = await import('./hunt.mjs'), B = await (await import('../game/vendor/box2d.js')).default(); process.on('message', id => { const t = Date.now(); let f = [], err = ''; try { f = hunt(B, id); } catch (e) { err = e.stack; } writeFileSync(`/tmp/rp-hunt/${id}.json`, JSON.stringify(f)); process.send({ id, n: f.length, err, ms: Date.now() - t }); }); process.send({}); }
else {
  mkdirSync('/tmp/rp-hunt', { recursive: true }); const ids = process.argv.slice(2).flatMap(a => { const [x, y = x] = a.split('-').map(Number); return Array.from({ length: y - x + 1 }, (_, i) => x + i); });
  for (let k = 0; k < 9; k++) { const w = fork(import.meta.filename); w.on('message', m => { if (m.id) console.log(m.id, m.n, 'found', m.ms + 'ms', m.err); const id = ids.shift(); if (id) w.send(id); else w.kill(); }); }
}
