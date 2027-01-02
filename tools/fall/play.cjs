// Flies the fall in every place and month with pretend riders, and checks that everybody lands. Run: node tools/fall/play.cjs
require('../../public/fall/drop.js'); const W = require('../../public/fall/wind.json'), { rules, step } = Drop, G = { mauna: 3.4, cabo: 0, creek: 0, ama: .35 }, c = x => Math.max(-1, Math.min(1, x));
const next = r => r.bal.find(b => !b.got && b.y < r.p.y + 1) || { x: 0, y: r.g, z: 0 };
const riders = {
  'does nothing': () => [0, 0],
  'wiggles': (r, t) => [Math.sin(t * 1.3), Math.cos(t * .7)],
  'points at the next balloon': r => { const b = next(r); return [c((b.x - r.p.x) * .3), c((b.z - r.p.z) * .3)]; },
  'leans into the wind': r => { const b = next(r), t = Math.max(.5, (r.p.y - b.y) / ((122 - r.g) / 36)), f = q => q / 4.8 * 1.5; return [c(f((b.x - r.p.x) / t - r.w.x)), c(f((b.z - r.p.z) / t - r.w.z))]; },
  'heads for the storm': r => r.storm && r.p.y > r.storm.y - 9 ? [c((r.storm.x - r.p.x) * .3), c((r.storm.z - r.p.z) * .3)] : [0, 0] };
let bad = 0; for (const n in riders) { for (const k in W) { const out = []; for (let m = 0; m < 12; m++) { const r = rules(W[k][m], G[k], k === 'creek' || k === 'cabo'), lag = []; let t = 0; while (r.state === 'fall' && t < 90) { lag.push(riders[n](r, t)); const u = lag.length > 15 ? lag.shift() : [0, 0]; step(r, u[0], u[1], 1 / 60); t += 1 / 60; } if (r.state === 'fall' || (r.state === 'storm') !== (n === 'heads for the storm' && !!r.storm) && n !== 'wiggles') bad++; out.push(r.state === 'storm' ? 'storm' : r.n); } console.log(n.padEnd(27), k.padEnd(6), 'balloons each month:', out.join(' ')); } }
console.log(bad ? bad + ' PROBLEMS' : 'everybody landed'); process.exit(bad ? 1 : 0);
