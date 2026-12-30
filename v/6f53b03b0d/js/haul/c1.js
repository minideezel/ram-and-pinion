// Chapter 1, Quarry Road: drive, buy better wheels and motors, get over a hole.
import { box, drum } from '../levels/parts.js';
export default {
  name: 'Quarry Road', idea: 'Bumps, hills and a road that is not always there.', tools: ['pose', 'plate', 'wheel', 'pin', 'weld', 'motor'], breaks: false,
  start: { coins: 0, cart: { len: 1.5, wheels: [[0.2, 0.2, 40], [1.3, 0.2, 0]], rpm: 40 } },
  lay(r) {
    r.stretch('Out of the Yard', { pay: 15, need: 44.6, say: 'Bumps, one low hill and a dip. Your old cart can do this.', hint: 'Hold the lever to the right. Let go and the wheels brake.' });
    r.scrap('q1', [0, 1, 2, 3].map(i => box(-7.7 - i * 0.5, 1.6, 0.4, 0.3, 6, { look: i % 2 ? 'steel' : 'wood' })), 2, { name: 'The ledge behind you', say: 'Four old boxes stand on the ledge behind the garage, 1.6 m up. Get them down into the yard and they are paid by the kilo.' });
    r.arc(2, 0.1).arc(2, 0.14).to(3).to(5, 0.6).to(3).to(4, -0.6).arc(5, -0.45, 14).to(4);
    r.stretch('Quarry Hill', { pay: 15, need: 44.6, say: 'A long climb, 2.4 m up.', hint: 'Too steep? A slower gear pulls harder, and so does a bigger motor.' });
    r.job('crate', 'q2', { to: 2, pay: 40, name: 'A crate for the quarry', say: 'Take an 18 kg crate up the hill to the next garage.', box: { w: 0.55, h: 0.4, mass: 18 } });
    r.to(3).to(7.5, 2.4).to(3).arc(1.6, 0.16).arc(1.6, 0.16).to(2).to(9, -1.6).to(4);
    r.stretch('Curb and Culvert', { pay: 20, need: 53.68, say: 'A curb of 20 cm, then a culvert 95 cm high.', hint: 'A wheel climbs a curb more easily when it is bigger. The culvert does not care for tall machines.' });
    r.to(3).sign('20 cm', 0.1, 0.75).wall(0.2).to(4.5).sign('95 cm high', 2.5, 2.35).roof(0, 5, 0.95);
    { const b = r.button([2.2, 0.83, 0.7, 0.12], { top: true, latch: true }); r.job('button', 'q3', { button: b, gift: 'wheel:0.34:rubber', name: 'The switch in the culvert', say: 'A switch sits under the roof of the culvert, 83 cm up. Touch it and the road crew gives you a wheel of 68 cm.', x: r.x + 2.2, y: r.y + 0.83 }); }
    r.to(5).to(3).wall(-0.2).to(5);
    r.stretch('The Washout', { pay: 25, need: 83.64, say: 'The road is gone for 1.15 m.', hint: 'Be long enough to reach across with wheels on both sides, or be fast.' });
    r.to(4); r.job('bridge', 'q4', { x: r.x, y: r.y, w: 1.15, pay: 50, name: 'A bridge for the washout', say: 'Lay a loose plate across the hole and leave it there. It is gone, but the road crew pays 50 coins and the hole stays closed.' });
    r.sign('1.15 m', 0.57, 0.9).gap(1.15, 1.3, -0.06).to(6).to(5, 0.5).to(4);
    r.stretch('Loose Ground', { pay: 25, need: 61.48, say: 'A pit full of loose stones, then two bumps and a curb of 22 cm.', hint: 'Loose stones slip away under a wheel. The more wheels are driven, the better.' });
    r.to(3).wall(-0.42); for (let i = 0; i < 10; i++) r.loose({ k: 'stone', look: 'stone', x: 2.6 + i * 0.33, y: 0.16, r: 0.13 + (i * 7 % 5) * 0.012, mass: 5 + i % 4, seed: i + 1, a: i * 1.3 % 6, friction: 0.7, tag: `q5.${i}`, coins: 10 });
    r.job('scrap', 'q5', { n: 10, x: r.x + 3.6, y: r.y + 0.5, name: 'Stones for the wall', say: 'Every stone from the pit that arrives at the next garage pays 10 coins. A bucket that scoops and lifts would help.' });
    r.to(6).to(1.4, 0.42).to(3).arc(1.5, 0.2).arc(1.5, 0.2).to(2.5).sign('22 cm', 0.1, 0.8).wall(0.22).to(5);
    r.stretch('The Ridge', { pay: 35, need: 61.48, say: 'Two steep climbs with a step of 24 cm in between.', hint: 'Power on all wheels and a slow gear.' });
    r.job('weigh', 'q6', { spot: 6, max: 12, pay: 40, name: 'Light load', say: 'Arrive at the ferry with a machine of 12 kg or less.' });
    r.to(3).to(8, 3.6).to(2.5).sign('24 cm', 0.1, 0.8).wall(0.24).to(4).to(7, 2.6).to(6).end('Ferry');
  },
};
