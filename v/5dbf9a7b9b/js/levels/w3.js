// World 3, Hydraulics (21 to 24 and 26 are in levels.js)
import { floor, block, crate, ball } from './parts.js';
const teeth = (x0, n, w, h) => Array.from({ length: n }, (_, i) => [[x0 + i * w, 0], [x0 + (i + 1) * w - 0.02, h]]).flat();
export const W3 = {
  25: { view: [-0.6, -0.8, 9.6, 5.8], zone: [0, 0, 5.1, 3.1], solids: [floor([[-6, 0], [5.1, 0], [5.1, 2.5], [7.8, 2.5], [7.8, 3.9], [12, 3.9]])], cargo: [crate(2, 2.1, 0.6, 0.5, 20)], goals: [[5.3, 2.5, 2.5, 1.5]], kit: { cyl: 1, plate: 4 }, rules: { len: 1.1 },
    tip: 'A cylinder close to the pivot moves the far end of a lever a long way.' },
  27: { view: [-0.8, -0.8, 8.4, 5], zone: [0.2, 1, 5.8, 2.65], solids: [floor([[-6, 0], [12, 0]]), { pts: [[-46, 3.7], [52, 3.7], [52, 40], [-46, 40]] }, block(-0.6, 0, 0.7, 3.7)], anchors: [[0.4, 1.5], [0.4, 2.45], [3, 3.45], [5.2, 3.45]], cargo: [], goals: [], rules: { force: 4000 },
    props: [{ k: 'poly', x: 3, y: 0.95, polys: [[[-0.9, -0.25], [0.9, -0.25], [0.9, 0.1], [-0.9, 0.1]], [[-0.9, 0.1], [-0.12, 0.1], [-0.35, 0.25], [-0.9, 0.25]], [[0.12, 0.1], [0.9, 0.1], [0.9, 0.25], [0.35, 0.25]]], mass: 100, look: 'steel', mark: true }], links: [{ a: null, b: 0, at: [3, 0.95], slide: { dir: 90, lo: -0.6, hi: 0, hold: 0, spring: 2.6 }, coil: { foot: [3, 0], top: 0.25, w: 0.5 } }], win: [{ k: 'below', y: 0.69, x: [1.8, 5.8], at: [4.95, 0.42], say: 'Press the slab below this line' }],
    tip: 'Two bars that are almost in line push far harder than the cylinder that straightens them.' },
  28: { quiet: true, view: [-0.8, -0.8, 12, 4.6], zone: [0, 0, 4, 1.6], solids: [floor([[-6, 0], ...teeth(-0.6, 28, 0.3, 0.06), [7.8, 0], [10, 0], [10, 1.2], [15, 1.2]])], cargo: [crate(4.6, 0.06, 0.8, 0.6, 15)], goals: [[7.4, 0, 2.6, 1.3]], rules: { no: ['wheel', 'motor'] },
    tip: 'The floor has teeth that only catch one way. Stretch, then pull the back end up behind you.' },
  29: { view: [-0.6, -0.8, 11, 4.2], zone: [0, 0, 2.9, 1.3], solids: [floor([[-6, 1.6], [0, 1.6], [0, 0], [5.8, 0], [7, 0.18], [7, -0.6], [9, -0.6], [9, 1], [14, 1]]), { pts: [[3.1, 0.62], [5.8, 0.62], [7, 0.8], [7, 3], [3.1, 3]] }], anchors: [[0.12, 0.2], [0.12, 0.42]], cargo: [ball(5.6, 0.2, 0.2, 6)], goals: [[7, -0.6, 2, 1.2]], kit: { cyl: 2, plate: 3 },
    tip: 'Let the first cylinder carry the second one.' },
  30: { view: [-0.8, -2, 14.4, 6], zone: [0, 0, 5.2, 3.8], solids: [floor([[-6, 0], [5.2, 0], [5.2, -4], [8.2, -4], [8.2, 0], [12.6, 0], [12.6, 1.4], [17, 1.4]])], anchors: [[4.9, 0.12], [3.4, 0.12]], cargo: [crate(1.5, 1.7, 0.7, 0.5, 20)], goals: [[10, 0, 2.6, 2]],
    tip: 'Pin a long plate to a blue bolt and let it down over the gap. Wheels only roll on it if both are in the same layer.' },
};
