// World 8, Handle With Care
import { floor, land, block, crate, ball, stones, rock, box, drum } from './parts.js';
// These stand on the given height. tough = the hardest bump they survive, in metres a second. tilt = how far they may lean.
const egg = (x, y, tough = 2.2, o = {}) => ({ k: 'egg', x, y: y + 0.23, w: 0.36, h: 0.46, mass: 2, tough, ...o }), vase = (x, y, o = {}) => ({ k: 'vase', x, y: y + 0.35, w: 0.42, h: 0.7, mass: 5, tough: 2.6, tilt: 30, ...o }), bottle = (x, y, o = {}) => ({ k: 'bottle', x, y: y + 0.45, w: 0.3, h: 0.9, mass: 4, tough: 2.6, tilt: 14, ...o });
const wave = (x0, x1, n, h, step = 0.25) => { const out = []; for (let x = x0; x <= x1 + 1e-6; x += step) out.push([Math.round(x * 100) / 100, Math.round(h * (1 - Math.cos((x - x0) / (x1 - x0) * n * 2 * Math.PI)) * 500) / 1000]); return out; };
export const W8 = {
  71: { view: [-0.8, -0.8, 15.4, 5], zone: [0, 0, 4, 1.2], solids: [floor([[-6, 0], [4.4, 0], [4.6, 0.16], [4.9, 0.1], [5.1, 0.22], [5.5, 0.04], [5.8, 0.18], [6.2, 0.2], [6.4, 0.02], [6.9, 0.2], [7.3, 0.08], [7.5, 0.24], [8, 0.06], [8.4, 0.2], [8.8, 0.02], [9.2, 0.18], [9.5, 0.06], [9.9, 0.2], [10.3, 0], [13.6, 0], [13.6, 1.6], [18, 1.6]])], cargo: [egg(2, 1.23, 2.4)], goals: [[10.6, 0, 3, 1.8]],
    tip: 'Any bump faster than about 2 meters a second cracks it. Big wheels and a low speed smooth out the road.' },
  72: { view: [-0.8, -2, 17.2, 5.8], zone: [0, 0, 4.2, 2.1], solids: [floor([[-6, 0], [4.4, 0], [8, -1.2], [8.6, -1.2], [12.2, 0], [15.7, 0], [15.7, 1.6], [21, 1.6]])], cargo: Array.from({ length: 12 }, (_, i) => ball(1.25 + (i % 6) * 0.34, 2.32 + Math.floor(i / 6) * 0.36, 0.15, 2)), goals: [[12.4, 0, 3.3, 1.9]],
    tip: 'A tray that hangs from one pin stays level while the cart under it tilts.' },
  73: { view: [-0.8, -1, 16.6, 5.2], zone: [0, 0, 4.4, 1.5], solids: [floor([[-6, 0], ...wave(4.6, 11.4, 4, 0.5, 0.17), [14.6, 0], [14.6, 1.6], [20, 1.6]])], cargo: [egg(2.2, 1.5, 1.8)], goals: [[12, 0, 2.6, 2.1]],
    tip: 'Put pairs of wheels on rocking arms. The deck only feels half of every rut.' },
  74: { view: [-0.8, -0.8, 11.6, 6.4], zone: [0, 0, 5, 1.6], solids: [floor([[-6, 0], [14, 0]])], cargo: [bottle(4.2, 1.64)], goals: [[2.2, 3.4, 2.4, 1.5]], hold: 1,
    tip: 'It may lean 14 degrees at most. Two equal bars, one above the other, keep whatever they carry upright.' },
  75: { view: [-0.8, -0.8, 9.6, 5], zone: [0.4, 0.15, 4.6, 3.5], solids: [floor([[-6, 0], [12, 0]])], anchors: [[3.2, 1.8], [1.6, 2.6]], cargo: [egg(4.27, 2.87, 1.8)], goals: [[4.1, 0.2, 1.3, 0.9]], hold: 1, kit: { motor: 1, wheel: 3, plate: 4 }, rules: { speed: 600 },
    tip: 'A small wheel that rubs on a big one turns it slowly. The bigger the difference, the slower.' },
  76: { view: [-0.8, -0.8, 12, 4.6], zone: [0, 0, 4.2, 2.2], solids: [floor([[-6, 0], [10.4, 0], [10.4, 1.4], [16, 1.4]])], cargo: [crate(5.4, 0, 0.8, 0.4, 14)], goals: [[6.9, 0, 2.7, 1.3]], props: [0, 1].map(i => box(5.05, 0.4 + i * 0.5, 0.7, 0.5, 14, { stand: true, look: 'wood', friction: 0.15 })), hold: 1.5,
    tip: 'Hit it low and fast and the stack drops straight down. Or hold the stack while you push.' },
  77: { view: [-0.8, -0.8, 14, 7.4], zone: [0, 0, 5, 2.2], solids: [floor([[-6, 0], [14, 0]])], cargo: [egg(8.5, 5.4, 5)], movers: [{ k: 'gate', timed: 6, secs: 0.15, friction: 0, to: [1.4, 0], pts: [[8, 5.25], [9, 5.25], [9, 5.4], [8, 5.4]] }], goals: [[6, 0, 5, 2.4]], hold: 2,
    tip: 'It falls after 6 seconds. A wall that starts steep and curves flat never lets it hit hard.' },
  78: { view: [-0.8, -0.8, 11.6, 4.8], zone: [0, 0, 4.4, 2.6], zone2: [5.2, 0, 4.4, 2.6], solids: [floor([[-6, 0], [4.5, 0], [4.5, 1.88], [5.1, 1.64], [5.1, 0], [14, 0]])], anchors: [[4.1, 2], [2.4, 0.2], [5.5, 0.3], [7, 0.15]], cargo: [egg(2.9, 1.36, 3.6)], goals: [[5.4, 0.1, 4, 0.9]], hold: 1,
    tip: 'You have a build zone on each side. Give both machines their own levers.' },
  79: { view: [-0.8, -0.8, 13, 5], zone: [0, 0, 4.6, 2.2], solids: [floor([[-6, 0], [7, 0], [7, 0.95], [7.25, 0.95], [7.25, 0], [11, 0], [11, 1.4], [16, 1.4]])], cargo: [egg(4.25, 1.67, 2.2)], goals: [[7.4, 0.1, 3.4, 0.8]], hold: 1, kit: { motor: 2, cyl: 2, plate: 6, wheel: 2 }, rules: { auto: true },
    tip: 'Auto parts all start together, so use slow speeds to make one of them late.' },
  80: { view: [-0.8, -2.2, 16.4, 5.6], zone: [0, 0, 4.2, 2], solids: [floor([[-6, 0], [8, 0], [8, -0.3], [8.8, -0.3], [8.8, -0.6], [9.6, -0.6], [9.6, -0.9], [10.4, -0.9], [10.4, -1.2], [14.6, -1.2], [14.6, 0.4], [20, 0.4]]), block(5.7, 1.4, 0.3, 2.4)], cargo: [vase(2.1, 0.68, { tilt: 14 })], goals: [[11.6, -1.2, 3, 1.8]], hold: 1,
    tip: 'Stand the vase on a plate that you can tilt with a cylinder, and keep it level on the stairs.' },
};
