// World 7, Quarry
import { floor, land, block, crate, ball, stones, rock, box, drum } from './parts.js';
const pallet = (x, y, mass, w = 0.7, h = 0.45) => crate(x, y + 0.18, w, h, mass, { feet: 0.18 });
export const W7 = {
  61: { view: [-0.8, -0.8, 14, 5.2], zone: [0, 0, 5, 2.4], solids: [floor([[-6, 0], [8.8, 0], [8.8, 1], [11.6, 1], [11.6, 2.4], [16, 2.4]])], settle: 'cargo', cargo: stones(6.9, 0, 7, 4, 0.13, 2), need: 10, goals: [[8.8, 1, 2.8, 1.3]],
    tip: 'Push the bucket in low, curl it back, then lift. The wall behind the heap helps you fill it.' },
  62: { view: [-0.8, -2.2, 15, 6], zone: [0, 0, 6.4, 3], solids: [floor([[-6, 0], [6.5, 0], [6.5, -5], [8.1, -5], [8.1, 0], [9.6, 0], [9.6, 2.6], [16, 2.6]])], cargo: [pallet(8.9, 0, 45)], goals: [[4.4, 1, 2, 1.6]],
    tip: 'Hang plenty of steel at the back, or the crate lifts you instead.' },
  63: { view: [-0.8, -0.8, 15.6, 5.6], zone: [0, 0, 4.2, 2.1], solids: [floor([[-6, 0], [4.8, 0], [8.8, 1], [10.6, 1], [10.6, 1.35], [10.75, 1.35], [10.75, 0.7], [13, 0.7], [13, 2.4], [18, 2.4]])], cargo: stones(1.1, 2.25, 7, 2, 0.13, 2), need: 12, goals: [[10.75, 0.7, 2.25, 1.5]],
    tip: 'Tip the bed forward over the wall. A sloped front lip holds the load on the hill.' },
  64: { view: [-0.8, -1.4, 13.4, 4.6], zone: [0, 0, 4.4, 2], solids: [floor([[-6, 0], [5.4, 0], [5.4, -0.65], [10.9, -0.65], [10.9, 0], [16, 0]])], settle: 'props', props: stones(5.6, -0.65, 9, 5, 0.13, 2, { mark: true, look: 'stone' }), cargo: [], goals: [], win: [{ k: 'below', x: [5.4, 10.9], y: 0.08, at: [8.15, 0.95], say: 'Every stone below this line' }],
    tip: 'There is room for all of it if you spread it out. Reach over the edge with a long blade.' },
  65: { view: [-0.8, -0.8, 14, 4.8], zone: [0, 0, 3.6, 2.1], solids: [floor([[-6, 0], [9, 0], [9, 0.35], [9.15, 0.35], [9.15, -0.4], [11.4, -0.4], [11.4, 1.4], [16, 1.4]])], cargo: stones(1.1, 2.25, 6, 3, 0.13, 2), need: 15, goals: [[9.15, -0.4, 2.25, 1.6]], kit: { wheel: 1, motor: 1, cyl: 2, plate: 5 }, limit: 15,
    tip: 'Put the wheel just in front of the load, so the back leg only drags a little.' },
  66: { view: [-0.8, -0.8, 14.4, 4.8], zone: [0, 0, 5.4, 0.98], solids: [floor([[-6, 0], [6.4, 0], [9.4, 0.3], [12.4, 0.3], [12.4, 1.8], [18, 1.8]])], cargo: [crate(4.3, 0.42, 1.7, 1.1, 350, { feet: 0.42 })], goals: [[10, 0.3, 2.4, 1.8]],
    tip: 'Nothing here can push it. Get underneath, jack it up, and let its own weight give you grip.' },
  67: { view: [-0.8, -1.9, 12, 5], zone: [0, 0, 5.3, 2.4], solids: [floor([[-6, 0], [5.6, 0], [7.1, -0.9], [9.2, -0.9], [9.2, 0.6], [14, 0.6]])], settle: 'props', props: [...stones(7.2, -0.9, 1, 1, 0.13, 2), ...stones(8.15, -0.9, 2, 1, 0.13, 2), ...stones(6.95, -0.38, 6, 2, 0.13, 2)].map((q, i) => ({ ...q, seed: i + 1, look: 'stone' })), cargo: [crate(7.7, -0.9, 0.45, 0.4, 8)], goals: [[2.8, 0, 2.8, 1.2]],
    tip: 'Reach over the heap, dig in on the far side and drag everything back up the slope.' },
  68: { view: [-1.8, -1, 12, 5.8], zone: [2.35, 0.3, 2.85, 2.9], solids: [floor([[-6, 4.6], [-1.3, 4.6], [-1.3, 2.75], [2.35, 0.9], [2.7, 0.55], [3.2, 0.25], [3.8, 0.13], [4.4, 0.25], [4.9, 0.55], [5.2, 0.95], [5.36, 1.35], [5.46, 1.35], [5.46, 0], [8, 0], [8, 2.2], [14, 2.2]])], anchors: [[3.8, 1.75]], cargo: stones(-1.1, 2.95, 9, 3, 0.13, 2), need: 18, goals: [[5.46, 0, 2.54, 1.6]],
    tip: 'One big wheel with scoops all the way round never has to go back for more.' },
  69: { view: [-0.8, -2.4, 13.4, 6], zone: [0, 0, 4.1, 2.8], solids: [floor([[-6, 0], [7.4, 0], [7.4, -1.7], [10.8, -1.7], [10.8, 0.6], [16, 0.6]])], cargo: [crate(4.6, 0, 0.6, 0.5, 12)], goals: [[7.4, -1.7, 3.4, 2.5]], kit: { motor: 2, plate: 6, wheel: 3 },
    props: [0, 1, 2, 3, 4, 5].flatMap(r => (r % 2 ? [[6.3, 0.25], [6.55, 0.5], [7.05, 0.25]] : [[6.3, 0.5], [6.8, 0.5]]).map(([x, w]) => box(x, r * 0.28, w, 0.28, w * 25, { look: 'brick', friction: 0.7 }))),
    tip: 'The whole wall is too heavy to push. Knock the top off first, then push what is left over the edge.' },
  70: { view: [-1.2, -0.8, 15.4, 5.8], zone: [0.2, 0, 4, 1.95], solids: [floor([[-6, 1.5], [0, 1.5], [0, 0], [4.8, 0], [6, 0.35], [6.9, 0.35], [8.1, 0], [9.8, 0], [9.8, 0.35], [9.95, 0.35], [9.95, -0.5], [12.6, -0.5], [12.6, 1.6], [18, 1.6]]), { pts: [[0.4, 4.7], [0.4, 2.15], [1.4, 2.15], [0.9, 2.65], [0.9, 4.7]] }, { pts: [[2.4, 2.15], [3.4, 2.15], [3.4, 4.7], [2.9, 4.7], [2.9, 2.65]] }],
    settle: 'cargo', cargo: stones(1.08, 2.5, 7, 6, 0.13, 2), need: 30, goals: [[9.95, -0.5, 2.65, 1.6]], buttons: [{ at: [0, 0.25, 0.15, 0.5], side: -1 }],
    movers: [{ k: 'gate', button: 0, secs: 0.4, to: [-1.15, 0], pts: [[1.35, 2.07], [2.45, 2.07], [2.45, 2.14], [1.35, 2.14]] }, { k: 'gate', timed: 20, secs: 1, to: [0, -2.9], pts: [[9.8, 3.3], [10, 3.3], [10, 5.6], [9.8, 5.6]] }],
    tip: 'Back into the button to open the silo. The gate at the far end comes down after 20 seconds.' },
};
