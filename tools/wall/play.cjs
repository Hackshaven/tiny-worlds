// Plays the crossing with simulated players: node tools/wall/play.cjs
const S = require('../../public/wall/sim.js'), DT = 1 / 60;
function play(bot, level, seed) {
  let r = seed * 7919 + 1; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647 * 2 - 1;
  const s = S.start(level), past = []; let u = 0, n = 0;
  while (s.state !== 'through' && s.t < 400) {
    past.push([s.x, s.w, s.z, s.vx]); const o = past[Math.max(0, past.length - 1 - Math.round(bot.delay * 60))];
    if (s.t % 0.15 < DT) n = rnd() * bot.noise;
    u += (bot.f(o, s) + n - u) * Math.min(1, DT * 9); S.step(s, u, DT);
  }
  return s;
}
const aim = o => { const d = S.DROPS.find(d => d[0] > o[2] && d[0] - o[2] < 130); return d ? d[1] : 0; };
const bots = {
  'hands off': { delay: 0, noise: 0, f: () => 0 },
  'one fixed lean': { delay: 0, noise: 0, f: () => -0.42 },
  'about five': { delay: 0.45, noise: 0.35, f: o => o[0] > 8 ? -0.85 : o[0] < -8 ? 0.35 : -0.25 },
  'casual': { delay: 0.3, noise: 0.2, f: o => -(o[0] * 0.03 + o[3] * 0.035) - 0.35 },
  'practised': { delay: 0.2, noise: 0.08, f: o => -((o[0] - aim(o)) * 0.035 + o[3] * 0.04) - S.wind(o[2] + 12, 0) / 42 * 0.9 }
};
let bad = 0;
for (const [name, b] of Object.entries(bots)) for (const L of [0, 1, 2]) {
  const g = [...Array(40)].map((_, i) => play(b, L, i + 1)), av = f => (g.reduce((a, s) => a + f(s), 0) / g.length).toFixed(1);
  const done = g.filter(s => s.state === 'through').length; if (done < 40) bad++;
  console.log(name.padEnd(15), 'level', L + 1, 'through', done + '/40', 'swept', av(s => s.sweeps), 'dropped', av(s => s.got[0] + s.got[1] + s.got[2]), 'seconds', av(s => s.t));
}
process.exit(bad ? 1 : 0);
