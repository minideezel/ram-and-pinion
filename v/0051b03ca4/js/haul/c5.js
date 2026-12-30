// Chapter 5, Scrap Coast: the shop sells electromagnets now.
import { box } from '../levels/parts.js';
export default {
  name: 'Scrap Coast', idea: 'Steel everywhere: on the ground, overhead, in the way. The shop sells electromagnets now.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor', 'cylinder', 'magnet'], breaks: true,
  start: { coins: 180, cart: { len: 2.1, wheels: [[0.25, 0.3, 80], [1.85, 0.3, 80]], rpm: 40 } },
  lay(r) {
    r.stretch('Low Tide', { pay: 25, need: 61.48, say: 'Wet sand with ripples, and a wreck to climb over.', hint: 'Sand has little grip. Drive all wheels.' });
    const sand = { friction: 0.35 }; r.to(3); for (let i = 0; i < 5; i++) r.arc(1.6, 0.13, 8, sand); r.to(2, 0, sand).to(3, 1.1, sand).to(1.5).to(3, -1.1).to(3);
    r.scrap('s1', [0, 1, 2, 3, 4, 5].map(i => box(i * 0.5, 0, 0.3, 0.24, 5, { look: 'steel' })), 4, { name: 'Washed-up steel', say: 'Six pieces of steel lie on the beach. Each one pays 20 coins at the next garage. A magnet carries them without a bucket.' }); r.to(7);
    r.stretch('The Trolley', { pay: 40, need: 105.3, say: 'A chasm of 6 m. The only thing that crosses it is a steel trolley, 2.25 m up.', hint: 'A magnet that looks up can hang your whole machine from the trolley. Switch it off on the other side.' });
    r.to(5).sign('6.2 m', 3.1, -0.8).move({ k: 'cycle', metal: true, period: 16, to: [10.2, 0], pts: [[-2.3, 2.25], [-0.7, 2.25], [-0.7, 2.45], [-2.3, 2.45]] }).gap(6.2, 9).to(8);
    r.stretch('Fill the Hole', { pay: 30, need: 75.05, say: 'A hole of 1.4 m, and a steel block that would just fit in.', hint: 'Push the block into the hole and drive over it. Pushing takes weight and driven wheels.' });
    r.to(4).loose(box(0, 0, 1.32, 0.6, 26, { look: 'steel', friction: 0.12 })); r.to(4).gap(1.4, 0.6).to(4).to(4, 0.8).to(4);
    r.stretch('The Launch', { pay: 30, need: 89.64, say: 'A belt runs your way at 3 meters a second, straight at a hole of 2 m. Then comes a pier 60 cm high.', hint: 'Belt speed and your own speed add up. Only small wheels fit under the pier.' });
    r.to(4).to(5, 0, { belt: 3 }).to(0.6, 0.1).sign('2 m', 1, 0.9).pit(2, 0.7).wall(-3).to(2).wall(2.75).to(9).roof(0, 3, 0.6, 1.2).sign('60 cm high', 1.5, 1.3).to(3).to(3, 0.4).to(3);
    r.stretch("The Breaker's Yard", { pay: 30, need: 82.33, say: 'Two presses, then a curb of 30 cm.', hint: 'The presses are steel.' });
    r.job('crate', 's5', { to: 5, pay: 90, name: 'An engine block', say: 'Take an 18 kg engine block to the next garage. It is steel.', box: { w: 0.55, h: 0.4, mass: 18, metal: true } });
    r.to(4).press(0, 1.1, 0.1, { metal: true }).press(2.9, 1.1, 0.5, { metal: true }).to(4).to(4).sign('30 cm', 0.1, 0.85).wall(0.3).to(5).to(3, -0.3).to(4);
    r.stretch('The Slipway', { pay: 50, need: 99.88, say: 'Up 3 m on wet steel, then across a gap of 1.3 m to a higher deck.', hint: 'All wheels driven, and long enough for the gap. A third axle keeps you out of it.' });
    r.job('weigh', 's6', { spot: 6, max: 10, pay: 70, name: 'Light load', say: 'Arrive at the ferry with a machine of 10 kg or less.' });
    r.to(3).to(8, 3, { friction: 0.4 }).to(3).sign('1.3 m', 0.65, 0.9).gap(1.3, 1.3, 0.12).to(4).to(4, -0.6).to(4).end('Ferry');
  },
};
