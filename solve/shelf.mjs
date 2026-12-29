// Where the solving machines are kept: game/solved/w<world>.json, keys like 12 (normal), 12h (hard), 12x (extreme). Each is { d, track, t }.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('../game/solved/', import.meta.url), file = key => new URL(`w${Math.ceil(parseInt(key) / 10)}.json`, dir), read = f => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}, order = k => parseInt(k) * 3 + (k.endsWith('h') ? 1 : k.endsWith('x') ? 2 : 0);
export const get = key => read(file(String(key)))[key];
export function put(items) { // { key: data } ; null takes one away
  const by = new Map(); for (const [k, v] of Object.entries(items)) { const f = file(k).href; if (!by.has(f)) by.set(f, read(new URL(f))); if (v) by.get(f)[k] = v; else delete by.get(f)[k]; } mkdirSync(dir, { recursive: true });
  for (const [f, o] of by) writeFileSync(new URL(f), `{\n${Object.keys(o).sort((a, b) => order(a) - order(b)).map(k => `"${k}":${JSON.stringify(o[k])}`).join(',\n')}\n}\n`);
}
