// World 5, Suitcase (44 is in levels.js)
import { floor, block, crate, ball, rock, box } from './parts.js';
const legs = 0.18;
export const W5 = {
  41: { view: [-0.8, -1.6, 10.4, 5.2], zone: [0, 0, 2.25, 2.15], solids: [floor([[-6, 0], [2.3, 0], [2.3, -5], [4.7, -5], [4.7, 0.5], [4.95, 0.5], [5.05, 0.46], [5.35, 0.46], [5.45, 0.5], [5.8, 0.5], [5.8, -0.6], [7.8, -0.6], [7.8, 1], [13, 1]])], anchors: [[0.4, 0.12], [1.7, 0.12]], cargo: [ball(5.2, 0.71, 0.25, 6)], goals: [[5.8, -0.6, 2, 1.2]],
    tip: 'Use Pose to fold the arm into the build zone. It unfolds when you use the levers.' },
  42: { view: [-0.8, -0.8, 15, 5.6], zone: [0, 0, 3.6, 2.1], solids: [floor([[-6, 0], [13.4, 0], [13.4, 1.4], [18, 1.4]])], cargo: [ball(1.9, 2.38, 0.25, 4, { tough: 6.3, frail: true })], goals: [[10.8, 0, 2.6, 2]],
    props: [4.9, 6.5, 8.1, 9.7].flatMap((x, c) => Array.from({ length: 6 }, (_, i) => rock(x + (i % 3 - 1) * 0.12, 5.4, 0.12 + (i % 3) * 0.02, 15, { t: 0.1 + c * 0.13 + i * 0.4, every: 2.4, seed: c * 6 + i + 1, a: i }))),
    tip: 'The ball breaks if a rock hits it. Let it drop in first, then close a roof over it.' },
  43: { view: [-1.6, -0.8, 9.6, 5.2], zone: [0, 0, 3.22, 1.8], solids: [floor([[-6, 1.9], [0, 1.9], [0, 0], [3.25, 0], [3.25, 1.9], [6, 1.9], [6, 3.3], [11, 3.3]])], anchors: [[0.2, 0.12], [1.3, 0.12]], cargo: [crate(2.75, 1, 0.7, 0.5, 15)], goals: [[3.4, 1.9, 2.6, 1.4]],
    tip: 'Lift it above the edge first. Something still has to push it sideways.' },
  45: { view: [-0.8, -0.8, 9.6, 5.2], zone: [0, 0, 3, 1], solids: [floor([[-6, 0], [4.1, 0], [4.1, 2.2], [6.6, 2.2], [6.6, 3.6], [12, 3.6]])], anchors: [[0.3, 0.12], [2.7, 0.12]], cargo: [crate(3.5, 0, 0.6, 0.45, 12, { knob: true })], goals: [[4.2, 2.2, 2.4, 1.3]], kit: { cyl: 3, plate: 6 },
    tip: 'Fold the arm back over its own base. A hook on a loose pin hangs straight down by itself.' },
  46: { view: [-0.6, -0.8, 13, 4.2], zone: [0, 0, 2.9, 1.2], solids: [floor([[-6, 1.4], [0, 1.4], [0, 0], [9.2, 0], [9.2, -0.7], [11.2, -0.7], [11.2, 0.8], [16, 0.8]]), { pts: [[3.1, 0.78], [9.2, 0.78], [9.2, 3], [3.1, 3]] }], anchors: [[0.12, 0.14], [0.12, 0.36], [0.12, 0.58]], cargo: [crate(7.6, 0, 0.45, 0.42, 12)], goals: [[9.2, -0.7, 2, 1.2]], rules: { no: ['motor'] },
    tip: 'The pipe is full of gas, so no motors. Every boom carries the next one. Parts on different layers can share the pipe.' },
  47: { view: [-0.8, -2.2, 15.6, 6.6], zone: [0, 0, 5.5, 3.2], solids: [floor([[-6, 0], [5.2, 0], [5.2, -5], [9.6, -5], [9.6, 0], [13.6, 0], [13.6, 1.4], [18, 1.4]])], anchors: [[4.9, 0.12], [3.3, 1]], cargo: [crate(1.5, 1.5, 0.6, 0.45, 10)], goals: [[11, 0, 2.6, 2]],
    tip: 'A bridge in two halves: fold it, lower it, straighten it, then drive.' },
  48: { view: [-0.8, -0.8, 13.6, 5], zone: [0, 0, 4.2, 0.85], solids: [floor([[-6, 0], [8.4, 0], [8.4, 1.3], [11, 1.3], [11, 2.7], [16, 2.7]]), block(4.7, 0.9, 0.5, 6)], cargo: [crate(7.3, legs, 0.7, 0.45, 12, { feet: legs })], goals: [[8.5, 1.3, 2.5, 1.4]],
    tip: 'The slot is 90 cm high. Everything has to lie flat until you are through.' },
  49: { view: [-0.4, -0.6, 7.8, 5], zone: [2.7, 0, 1.6, 3.7], solids: [floor([[-6, 0], [14, 0]]), ...[[-1.05, 0.8], [1.05, 0.8], [-1, 2.9], [1, 2.9]].map(([x, y]) => block(3.5 + x * 1.02 - 0.05, y - 0.12, 0.1, 0.12))], anchors: [[3.2, 0.1], [3.8, 0.1]], cargo: [], goals: [], kit: { cyl: 1, plate: 9 },
    props: [[-1.05, 0.8], [1.05, 0.8], [-1, 2.9], [1, 2.9]].map(([x, y]) => box(3.5 + x - 0.07, y, 0.14, 0.5, 4, { mark: true, look: 'brick' })), win: [{ k: 'below', y: 0.5, x: [0, 7], at: [6.1, 0.6], say: 'All four below this line' }],
    tip: 'Two long bars pinned at the middle have four ends.' },
  50: { view: [-0.8, -0.8, 14.4, 5.4], zone: [0, 0, 3.4, 1.15], solids: [floor([[-6, 0], [9.4, 0], [9.4, 2.1], [12, 2.1], [12, 3.5], [16, 3.5]]), block(3.5, 1.25, 1, 6)], cargo: [crate(8.6, 0, 0.6, 0.45, 12, { knob: true })], goals: [[9.5, 2.1, 2.5, 1.4]],
    tip: 'Drive flat, then stand up. Keep the chassis heavy so the crane does not tip.' },
};
