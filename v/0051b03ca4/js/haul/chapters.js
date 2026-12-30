// The Long Haul: all chapters, and the simple carts they hand out.
import * as M from '../model.js'; import { lay } from './road.js'; import { torqueOf } from './shop.js';
import c1 from './c1.js'; import c2 from './c2.js'; import c3 from './c3.js'; import c4 from './c4.js'; import c5 from './c5.js'; import c6 from './c6.js';
export const CHAPTERS = [c1, c2, c3, c4, c5, c6];
export const roadOf = ch => lay(ch, CHAPTERS[ch].lay), rulesOf = ch => ({ tools: CHAPTERS[ch].tools, breaks: CHAPTERS[ch].breaks });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
// A plain cart: a deck and wheels [place along the deck, radius, watts or 0]. Everything stands on the garage floor.
export function cart({ len = 1.8, th = 0.1, mat = 'wood', wheels, rpm = 40, x0 = 1, tyre = 'rubber' }) {
  const d = M.emptyDesign(), top = Math.max(...wheels.map(w => w[1])), y = top + 0.02, deck = M.addPlate(d, rect(x0, y, len, th), { m: mat, l: 1 });
  for (const [x, r, w] of wheels) {
    const p = M.addWheel(d, x0 + x, r + 0.005, r, { l: 2, m: tyre }); let on = deck; if (r + 0.005 < y + 0.02 || r > y + th - 0.02) { const lo = Math.min(r - 0.04, y); on = M.addPlate(d, rect(x0 + x - 0.05, lo, 0.1, Math.max(y + th, r + 0.06) - lo), { m: mat, l: 0 }); M.addJoint(d, 'weld', [x0 + x, y + th / 2], [deck, on]); }
    M.addJoint(d, w ? 'motor' : 'pin', [x0 + x, r + 0.005], [on, p], w ? { speed: rpm * 6, torque: torqueOf(w, rpm * 6), dir: 1, lever: 0, mode: 'live' } : {});
  } return d;
}
export const startOf = ch => ({ coins: CHAPTERS[ch].start.coins, d: CHAPTERS[ch].start.make ? CHAPTERS[ch].start.make(cart) : cart(CHAPTERS[ch].start.cart) });
