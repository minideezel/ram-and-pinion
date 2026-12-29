// World 6, Moving Floor
import { floor, land, block, crate, ball, rock, box } from './parts.js';
const disc = (r, n, a = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(a + i * 2 * Math.PI / n), r * Math.sin(a + i * 2 * Math.PI / n)]);
const gear = (r, h, n) => [disc(r, 8, Math.PI / 8), ...Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, c = Math.cos(a), s = Math.sin(a), q = (u, v) => [u * c - v * s, u * s + v * c]; return [q(r * 0.85, -0.07), q(r + h, -0.07), q(r + h, 0.03), q(r * 0.85, 0.12)]; })];
const cross = (x, y, r, w) => [[-w, -w], [-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w]].map(([a, b]) => [x + a, y + b]);
const cup = (w, h) => [[[-w / 2, 0], [w / 2, 0], [w / 2, 0.07], [-w / 2, 0.07]], [[-w / 2, 0.07], [-w / 2 + 0.07, 0.07], [-w / 2 + 0.07, h], [-w / 2, h]], [[w / 2 - 0.07, 0.07], [w / 2, 0.07], [w / 2, h], [w / 2 - 0.07, h]]];
export const W6 = {
  51: { view: [-0.8, -0.8, 15, 5], zone: [0, 0, 3.8, 2], solids: [land([[-46, 0], [5.2, 0]]), land([[5.2, 0], [10.4, 0]], { belt: -1.6 }), land([[10.4, 0], [13.4, 0], [13.4, 1.4], [60, 1.4]])], cargo: [crate(4.6, 0, 0.8, 0.6, 18)], goals: [[11, 0, 2.4, 1.4]],
    tip: 'The belt runs at 1.6 meters a second. Your wheels have to be faster than that.' },
  52: { view: [-0.8, -1.4, 15.4, 5.6], zone: [0, 0, 3.8, 2.2], solids: [floor([[-6, 0], [5.3, 0], [5.3, -2.5], [7, -2.5], [7.1, 0.42], [7.3, 0.42], [7.4, -2.5], [9.1, -2.5], [9.1, 0], [13.4, 0], [13.4, 1.4], [18, 1.4]])], cargo: [crate(1.9, 2.3, 0.7, 0.5, 14)], goals: [[10.8, 0, 2.6, 2]],
    props: [{ ...box(4.35, 0.48, 5.7, 0.1, 40), a: 0.17, look: 'wood' }], links: [{ a: null, b: 0, at: [7.2, 0.53], drag: 12, touch: true }],
    tip: 'The plank comes down hard on the far side. Deep sides keep the crate on board.' },
  53: { view: [-0.8, -0.8, 14.6, 5.2], zone: [0, 0, 3.6, 2], solids: [floor([[-6, 0], [12.6, 0], [12.6, 1.4], [18, 1.4]]), { pts: [[6, 40], [6, 2.6], [6.35, 3], [6.9, 3.3], [7.5, 3.36], [8.1, 3.3], [8.65, 3], [9, 2.6], [9, 40]] }], movers: [{ k: 'spin', at: [7.5, 1.67], speed: 18, pts: cross(7.5, 1.67, 1.62, 0.06) }], cargo: [crate(4.3, 0, 0.6, 0.5, 14)], goals: [[10.4, 0, 2.2, 1.4]],
    tip: 'Follow a blade in, keep its pace, and be short enough to fit behind it.' },
  54: { view: [-3, -0.8, 15.4, 5.2], zone: [0, 0, 4, 2], solids: [floor([[-6, 1.4], [-2.6, 1.4], [-2.6, 0], [12, 0], [12, 1.4], [18, 1.4]]), block(7, 2, 0.4, 40)], buttons: [{ at: [-2.6, 0, 0.9, 0.35] }], movers: [{ k: 'gate', button: 0, secs: 1, to: [0, 1.7], pts: [[7.05, 0], [7.35, 0], [7.35, 2.1], [7.05, 2.1]] }], cargo: [crate(4.7, 0, 0.8, 0.6, 18)], goals: [[9.8, 0, 2.2, 1.4]],
    tip: 'You can build two machines. One of them can go and sit on the button.' },
  55: { view: [-0.8, -0.8, 11.8, 5.4], zone: [0, 0, 3.8, 2.2], solids: [floor([[-6, 0], [6, 0], [6, -3], [7.9, -3], [7.9, 2.3], [14, 2.3]])], movers: [{ k: 'cycle', to: [0, 2.5], period: 9, phase: 0.15, pts: [[6.05, -0.3], [7.85, -0.3], [7.85, -0.1], [6.05, -0.1]] }], cargo: [crate(4.5, 0, 0.6, 0.5, 14)], goals: [[6, 2.1, 1.9, 1.4]], kit: { motor: 2, cyl: 1, plate: 5, wheel: 2 },
    tip: 'Wait next to the shaft with the crate and shove it when the lift is down.' },
  56: { view: [-0.4, -0.8, 11.8, 5], zone: [4, 0, 3, 1.3], solids: [floor([[-6, 3], [0.2, 3], [0.2, 0], [2.4, 0], [2.6, 0.25], [2.9, 0.25], [3.1, 0], [7.9, 0], [8.1, 0.25], [8.4, 0.25], [8.6, 0], [10.8, 0], [10.8, 3], [16, 3]])], buttons: [{ at: [0.2, 1.4, 0.25, 0.6], side: -1 }, { at: [10.55, 1.4, 0.25, 0.6], side: 1 }], cargo: [], goals: [], win: [{ k: 'buttons' }], limit: 15,
    tip: 'The buttons are higher than the build zone, so something has to stand up on the way. You have 15 seconds.' },
  57: { view: [-0.8, -1.6, 16.6, 5.8], zone: [0, 0, 3.6, 2], solids: [floor([[-6, 0], [4.8, 0], [4.9, -0.06], [4.9, -6], [12.1, -6], [12.1, -0.06], [12.2, 0], [15, 0], [15, 1.4], [20, 1.4]])], movers: [{ k: 'ferry', to: [4.1, 0], secs: 7, wait: 2, deck: [4.95, 0, 3, 1.5], pts: [[4.95, -0.35], [7.95, -0.35], [7.95, -0.06], [7.85, 0], [5.05, 0], [4.95, -0.06]] }], cargo: [crate(4.2, 0, 0.7, 0.6, 16)], goals: [[12.8, 0, 2.2, 1.4]],
    tip: 'The ferry leaves 2 seconds after something lands on it, and goes back when it is empty.' },
  58: { view: [-0.8, -0.8, 17, 5.4], zone: [0, 0, 3.6, 2], solids: [floor([[-6, 0], [15.2, 0], [15.2, 1.4], [20, 1.4]])], movers: [0, 1, 2].map(i => ({ k: 'slam', to: [0, -2], period: 3, phase: [0.1, 0.55, 0.3][i], pts: [[5.6 + i * 2.7, 2.2], [6.7 + i * 2.7, 2.2], [6.7 + i * 2.7, 5.5], [5.6 + i * 2.7, 5.5]] })), cargo: [crate(4.3, 0, 0.6, 0.5, 14, { tough: 6 })], goals: [[13, 0, 2.2, 1.4]],
    tip: 'There is 1.6 meters between the presses. A short machine can wait there.' },
  59: { view: [-0.6, -0.6, 8, 4.8], zone: [0, 0, 4.9, 3.7], solids: [floor([[-6, 0], [14, 0]])], anchors: [[0.5, 0.3], [2, 0.3], [0.5, 2]], cargo: [], goals: [], kit: { cyl: 2, plate: 4 }, props: [{ k: 'poly', x: 4.9, y: 1.4, polys: gear(0.85, 0.22, 8), mass: 40, look: 'steel' }], links: [{ a: null, b: 0, at: [4.9, 1.4], drag: 60, oneWay: 1 }], win: [{ k: 'turn', prop: 0, deg: 360 }],
    tip: 'A hook on a loose pin slides over the teeth one way and grabs them the other way. The wheel has a catch, so it never turns back.' },
  60: { view: [-1.4, -1.4, 14, 5.4], zone: [0.6, 1.1, 4.4, 1.5], solids: [land([[-46, 0], [7.6, 0]], { belt: 0.45, lip: 0.05 }), land([[8.05, -0.05], [11.6, -0.05], [11.6, 1.4], [60, 1.4]], { belt: 0.45, lip: 0.05 })], anchors: [[1, 1.38], [2.8, 1.45]], cargo: [2.4, 2.95, 3.5].map(x => ball(x, 2.8, 0.18, 4)), goals: [[8.4, -0.05, 3.2, 1.2]], rules: { no: ['motor'] },
    props: [0.6, -1.4, -3.4].map(x => ({ k: 'poly', x, y: 0, polys: cup(0.95, 0.55), mass: 12, look: 'steel', friction: 0.8 })),
    tip: 'Balls fall through the gap in the belt. Boxes ride across it. The belt does the driving, so no motors here.' },
};
