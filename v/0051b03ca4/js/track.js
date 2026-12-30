// A recorded run: "step:a,b,c,d;step:..." with steps of 1/20 s and lever positions in fiftieths. Only changes are stored.
export const TICK = 6;
export function player(track) {
  const list = track ? track.split(';').map(s => { const [n, v] = s.split(':'); return [+n * TICK, v.split(',').map(x => x / 50)]; }) : []; let i = 0;
  return (sim, n) => { while (i < list.length && list[i][0] <= n) { for (let l = 0; l < 4; l++) sim.levers[l] = list[i][1][l]; i++; } }; // call before every physics step n
}
