// The Long Haul: one journey from garage to garage. Plain data that is saved as it is, and the rules for changing it.
//  ch, spot: chapter and garage you are in. top: the furthest garage reached in this chapter. coins. own: every part you own. d: the machine on the floor, measured from the middle of the garage door sill. sale: parts put up for sale.
//  came: the machine you drove in with. done: jobs finished. got: loose things already paid for. crate: { id, spot, at, worth } the crate job you have taken. paid: garages that have paid.
import * as M from '../model.js'; import * as Shop from './shop.js';
export const BOX = [2.5, 1.5, 30]; // the container on the ferry: length, height, kilos
export function begin(ch, kind, start) { const d = M.clone(start.d); return { v: 1, kind, ch, spot: 0, top: 0, coins: start.coins, own: Shop.bill(d), d, came: M.clone(d), sale: {}, done: {}, got: [], paid: [], crate: null, earned: 0, trips: 0 }; }
export const quote = j => Shop.quote(j.own, j.d, j.sale);
export const worth = j => Math.round(j.coins + Shop.total(j.own)); // everything you have, at the price in the shop
const pay = (j, n) => { j.coins += n; j.earned += n; return n; };
// Pay for the changes and leave. Returns false when there is not enough money.
export function rollOut(j) { const q = quote(j); if (q.due > j.coins) return false; j.coins -= q.due; j.own = Shop.minus(Shop.plus(j.own, q.buy), q.sold); j.sale = {}; j.came = M.clone(j.d); return true; }
export function sell(j, key, n) { const q = quote(j), have = q.bin[key] || 0; j.sale = Shop.plus(j.sale, { [key]: Math.min(have, n ?? have) }); }
export const unsell = (j, key) => { delete j.sale[key]; };
// Everything you own, where parts that are up for sale count for what the shop gives. With the machine you want on the floor and the rest for sale, you can pay for it exactly when this is at least its price.
export const purse = j => j.coins + Shop.total(j.own) - (1 - Shop.BACK) * Shop.total(quote(j).sold);
export const ODD = 10, canHelp = (j, need) => purse(j) < need - 1e-6; // the odd job in the garage: there whenever a machine that is known to get through is out of reach. need: its price
export const help = j => pay(j, ODD);
// The machine is in the yard of garage n. Returns the coins for getting there, 0 if this garage has paid before.
export function reach(j, n, coins) { j.spot = n; j.top = Math.max(j.top, n); if (n === 0 || j.paid.includes(n)) return 0; j.paid.push(n); return pay(j, coins); }
export function finishJob(j, id, coins) { if (j.done[id]) return 0; j.done[id] = 1; return pay(j, coins); }
export const collect = (j, id, coins) => { if (j.got.includes(id)) return 0; j.got.push(id); return pay(j, coins); };
export const gift = (j, key, n = 1) => { j.own = Shop.plus(j.own, { [key]: n }); };
// A part that stays behind for good (a plank that is a bridge now). It leaves the machine and what you own.
export function leave(j, id) { const p = M.partOf(j.d, id); if (!p) return; const k = Shop.keyOf(p); j.own = Shop.minus(j.own, { [k]: k.startsWith('kg') ? M.partMass(p) : 1 }); M.removePart(j.d, id); j.came = M.clone(j.d); }
// ---------- the ferry ---------- the machine has to fit the container. From the bin the most valuable parts come along as long as the weight allows, the rest is sold.
export function container(j) {
  const mass = M.designMass(j.d), q = quote(j); let room = BOX[2] - mass; const take = {}, rest = {}; for (const [k, n] of Object.entries(q.bin).sort((a, b) => Shop.price(b[0]) / (Shop.weight(b[0]) || 0.01) - Shop.price(a[0]) / (Shop.weight(a[0]) || 0.01))) {
    const w = Shop.weight(k), can = w ? Math.min(n, k.startsWith('kg') ? Math.max(0, Math.floor(room * 1000) / 1000) : Math.max(0, Math.floor(room / w + 1e-9))) : n; if (can > 0) take[k] = can; if (n - can > 1e-9) rest[k] = Math.round((n - can) * 1000) / 1000; room -= can * w; }
  return { mass, take, rest, back: Math.floor(Shop.total(rest) * Shop.BACK) };
}
export function sail(j) { const c = container(j); if (!rollOut(j)) return null; j.own = Shop.minus(j.own, c.rest); pay(j, c.back); j.earned -= c.back; const from = j.ch; Object.assign(j, { ch: from + 1, spot: 0, top: 0, done: {}, got: [], paid: [], crate: null, sale: {} }); return c; }
// Saved journeys come from this device, but may be from an older version or damaged.
export function read(x, chapters) {
  try { const d = M.readDesign(x.d), came = M.readDesign(x.came) || d, num = n => Number.isFinite(n) && n >= 0, list = o => o && typeof o === 'object' && Object.entries(o).every(([k, n]) => num(n) && Shop.price(k) > 0); if (x.v !== 1 || !d || !(x.ch >= 0 && x.ch < chapters) || !num(x.spot) || !num(x.top) || !num(x.coins) || !list(x.own) || !list(x.sale)) return null; return Object.assign(x, { d, came, done: x.done || {}, got: x.got || [], paid: x.paid || [], earned: x.earned || 0, trips: x.trips || 0 }); } catch { return null; }
}
