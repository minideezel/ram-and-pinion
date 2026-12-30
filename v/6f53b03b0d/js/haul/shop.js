// The Long Haul: what everything costs, what you own and what is in the parts bin. No screens in here.
// Plates are bought by the kilo, wheels by size, motors by power (the gearing is free to change), cylinders by length and strength, magnets by size. Pins and welds are free.
import * as M from '../model.js';
export const BACK = 0.8, WATTS = [20, 40, 80, 120, 160, 240, 400, 800]; // what a part is worth when you sell it
export const KILO = { wood: 4, steel: 3, rubber: 5, alu: 14 }, RAD = Math.PI / 180;
export const wattsOf = j => { const w = j.torque * j.speed * RAD; return WATTS.reduce((a, b) => Math.abs(b - w) < Math.abs(a - w) ? b : a); }, torqueOf = (w, speed) => +(w / (speed * RAD)).toFixed(4);
const r2 = v => Math.round(v * 100) / 100, kg = v => Math.round(v * 1000) / 1000, ENDS = { rubber: 1, steel: 1, wood: 1, alu: 2 };
// ---------- one part ---------- its name in the shop: "kg:wood", "wheel:0.34:rubber", "motor:40", "cyl:0.80:2000", "magnet:0.40"
export const keyOf = (x, kind) => kind === 'motor' ? `motor:${wattsOf(x)}` : kind === 'cyl' ? `cyl:${(Math.ceil(x.len * 20 - 1e-6) / 20).toFixed(2)}:${x.force}` : x.k === 'w' ? `wheel:${r2(x.r).toFixed(2)}:${x.m}` : M.isMagnet(x) ? `magnet:${M.magnetSize(x).toFixed(2)}` : `kg:${x.m}`;
const known = new Map();
export function price(key) { // of one of these, or of one kilo
  if (!known.has(key)) { const [k, a, b] = key.split(':'); known.set(key, r2(k === 'kg' ? KILO[a] : k === 'wheel' ? (6 + 60 * a * a) * (ENDS[b] || 1) : k === 'motor' ? 10 + 0.55 * a ** 0.8 : k === 'cyl' ? 22 + 14 * a + b / 400 : 25 + 180 * a * a)); } return known.get(key);
}
export function nameOf(key) { const [k, a, b] = key.split(':'); return k === 'kg' ? M.MATS[a].name : k === 'wheel' ? `${b === 'rubber' ? 'Wheel' : `${M.MATS[b].name} wheel`}, ${(a * 200).toFixed(0)} cm` : k === 'motor' ? `Motor, ${a} W` : k === 'cyl' ? `Cylinder, ${(+a).toFixed(2)} m, ${(b / 1000).toFixed(1)} kN` : `Magnet, ${(a * 100).toFixed(0)} cm`; }
export const weight = key => { const [k, a, b] = key.split(':'); return k === 'kg' ? 1 : k === 'wheel' ? Math.PI * a * a * M.MATS[b].density : k === 'magnet' ? a * a / 2 * M.MATS.magnet.density : k === 'motor' ? 0 : 0; }; // motors and cylinders weigh nothing in this game
// ---------- lists of parts ---------- { key: how many, or how many kilos }
export function bill(d) { const o = {}, add = (k, n) => { o[k] = kg((o[k] || 0) + n); }; for (const p of d.parts) { const k = keyOf(p); add(k, k.startsWith('kg') ? M.partMass(p) : 1); } for (const j of d.joints) if (j.k === 'motor') add(keyOf(j, 'motor'), 1); for (const c of d.cyls) add(keyOf(c, 'cyl'), 1); return o; }
export const total = o => Object.entries(o).reduce((t, [k, n]) => t + n * price(k), 0);
export const plus = (a, b) => { const o = { ...a }; for (const [k, n] of Object.entries(b)) { o[k] = kg((o[k] || 0) + n); if (o[k] <= 0) delete o[k]; } return o; };
export const minus = (a, b) => { const o = {}; for (const [k, n] of Object.entries(a)) { const v = kg(n - (b[k] || 0)); if (v > 0) o[k] = v; } return o; };
// What this machine means for your purse, given what you own and what you have put up for sale. A sold part that goes back on the machine is simply not sold.
export function quote(own, d, sale = {}) {
  const need = bill(d), spare = minus(own, need), sold = {}; for (const [k, n] of Object.entries(sale)) { const v = Math.min(n, spare[k] || 0); if (v > 0) sold[k] = v; }
  const buy = minus(need, own), bin = minus(spare, sold), back = total(sold) * BACK; return { need, buy, bin, sold, back, due: Math.ceil(total(buy) - back - 1e-6) };
}
