// World 4, Pick and Place
import { floor, block, crate, ball, box } from './parts.js';
const legs = 0.18, pallet = (x, y, mass = 18, w = 0.7, h = 0.45) => crate(x, y + legs, w, h, mass, { feet: legs });
export const W4 = {
  31: { view: [-0.8, -0.8, 13, 5.2], zone: [0, 0, 4, 2], solids: [floor([[-6, 0], [11.4, 0], [11.4, 1.4], [16, 1.4]]), block(6.1, 1.86, 0.16, 0.16)], cargo: [crate(6, 0.98, 0.6, 0.5, 15, { hanger: true })], goals: [[9, 0, 2.4, 2]],
    tip: 'Raise the crate until its hook clears the peg, then back away.' },
  32: { view: [-0.8, -0.8, 12, 5.2], zone: [0, 0, 4.2, 2.4], solids: [floor([[-6, 0], [5.4, 0], [5.4, 0.9], [6.14, 0.9], [6.14, 1.7], [8.5, 1.7], [8.5, 3], [14, 3]])], cargo: [pallet(5.77, 0.9)], goals: [[6.14, 1.7, 2.36, 1.3]],
    tip: 'Forks pass in front of the pallet\'s legs. Two equal bars, one above the other, keep the forks level.' },
  33: { view: [-0.8, -0.8, 11.4, 5], zone: [0, 0, 4.2, 2.5], solids: [floor([[-6, 0], [4.9, 0], [4.9, 0.9], [5.15, 0.9], [5.15, 0], [5.75, 0], [5.75, 1.2], [7.7, 1.2], [7.7, 2.5], [14, 2.5]])], cargo: [ball(5.025, 1.15, 0.25, 6)], goals: [[5.8, 1.2, 1.9, 1.2]],
    tip: 'Hang one jaw from a pin and let a cylinder close it.' },
  34: { view: [-3.4, -0.8, 9, 5.4], zone: [0, 0, 2.6, 2.4], solids: [floor([[-6, 4.4], [-0.3, 4.4], [-0.3, 0], [2.9, 0], [2.9, 2.2], [4.4, 2.2], [4.4, 4.4], [10, 4.4]])], cargo: [crate(3.3, 2.2, 0.6, 0.45, 10, { knob: true })], goals: [[-0.1, 0.9, 2.8, 1.1]],
    tip: 'The goal is up in the air: the crate has to be in it, held or carried.' },
  35: { view: [-0.8, -0.6, 7.6, 4.8], zone: [1.6, 0.6, 2.8, 2.9], solids: [floor([[-6, 0], [2.6, 0], [2.75, -0.08], [3.25, -0.08], [3.4, 0], [12, 0]]), { pts: [[-46, 3.8], [52, 3.8], [52, 40], [-46, 40]] }], anchors: [[3, 3.6]], cargo: [ball(3, 0.17, 0.25, 8)], goals: [[2, 0.75, 2, 0.9]], kit: { cyl: 2, plate: 5 },
    tip: 'A cylinder between two crossed or pinned jaws moves both at once.' },
  36: { view: [-1.8, -1, 14, 5.2], zone: [3.4, 0, 3.6, 2], solids: [floor([[-6, 2.2], [-1.2, 2.2], [-1.2, 0.2], [1, 0.2], [1, 0.65], [1.3, 0.65], [1.3, 0], [9.1, 0], [9.1, 0.65], [9.4, 0.65], [9.4, 0.2], [11.6, 0.2], [11.6, 2.2], [16, 2.2]])], cargo: [crate(4.5, 2.2, 0.55, 0.45, 12, { g: 0 }), ball(5.9, 2.45, 0.24, 8, { g: 1 })], goals: [[-1.2, 0.2, 2.2, 1.2], [9.4, 0.2, 2.2, 1.2]], goalNames: ['Crate here', 'Ball here'],
    tip: 'One cylinder can tip a bed both ways.' },
  37: { view: [-0.8, -0.8, 13, 5], zone: [0, 0, 3.8, 2.6], solids: [floor([[-6, 0], [14, 0]])], cargo: [pallet(4.6, 0, 10), pallet(6, 0, 10), pallet(7.4, 0, 10)], goals: [[8.8, 0, 0.6, 2.2]], need: 3,
    tip: 'Lower the forks a little before you back out, or you take the stack with you.' },
  38: { view: [-0.8, -0.8, 11.6, 5.2], zone: [0, 0, 4, 2.6], solids: [floor([[-6, 0], [6, 0], [6, 1.2], [9.4, 1.2], [9.4, 2.6], [14, 2.6]]), block(6, 2.75, 0.3, 6)], cargo: [pallet(4.8, 0, 14)], goals: [[6.6, 1.2, 2.8, 1.3]],
    tip: 'Whatever holds the crate has to fit through the window too.' },
  39: { view: [-0.8, -0.6, 11, 7.6], zone: [0, 0, 3.6, 3.8], solids: [floor([[-6, 0], [14, 0]])], anchors: [[2.2, 0.15], [3.3, 0.15]], cargo: [crate(0.55, 1.35, 0.5, 0.4, 8)], goals: [[5.3, 0, 1.9, 1.6]], kit: { motor: 1, cyl: 2, plate: 5 },
    tip: 'A bucket that hangs from a loose pin stays upright however far the arm turns.' },
  40: { view: [-0.8, -0.8, 13.4, 5], zone: [0, 0.9, 3, 1.8], solids: [floor([[-6, 0.9], [6.4, 0.9], [6.4, 0], [14, 0]]), block(6.42, 0, 0.45, 0.62), block(8.69, 0, 0.45, 0.62), { pts: [[7.5, 0], [8.06, 0], [7.82, 0.72], [7.74, 0.72]] }], cargo: [3.5, 4.12, 4.74, 5.36].map(x => crate(x, 0.9, 0.55, 0.45, 14, { friction: 0.5 })), goals: [[6.4, 0.95, 2.78, 1.1]], need: 4, hold: 2, win: [{ k: 'level', prop: 0, deg: 5 }],
    props: [{ ...box(6.5, 0.78, 2.56, 0.1, 25), look: 'wood' }], links: [{ a: null, b: 0, at: [7.78, 0.83], drag: 30, touch: true }],
    tip: 'Go slowly near the end. The trailer is only level with the same weight on both sides.' },
};
