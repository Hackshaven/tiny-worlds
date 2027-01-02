// The flying rules, kept apart from the drawing so tools/wall/play.mjs can test them.
// Metres and seconds. z runs in towards the eye. Wind blows towards +x, your right, because you fly in
// from the south side of a storm that turns counter-clockwise. It never turns round, even in the lulls.
(function (root) {
  const LEN = 1500, AIR = 42, MAXLEAN = 58 * Math.PI / 180, EDGE = 58;
  // Gusts sit at fixed places, so you can see them coming and learn them: [middle, half-width, strength].
  const GUSTS = [[250, 48, 13], [460, 42, 17], [610, 34, -9], [760, 60, 15], [900, 30, -13], [1010, 38, 13], [1120, 26, -14], [1290, 105, 11]];
  const DROPS = [[355, 0], [690, -22], [1060, 20]];
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function wind(z, level) {
    if (z > LEN) return 21 * (1 - ss(LEN, LEN + 25, z));
    let w = 3 + 15 * ss(60, 1150, z) + 3 * ss(1150, LEN, z);
    const k = [0.75, 1.25, 1.8][level || 0];
    for (const [m, h, s] of GUSTS) { const d = Math.abs(z - m) / h; if (d < 1.6) w += s * k * (1 - ss(0.55, 1.6, d)); }
    return Math.max(0, Math.min(34, w));
  }
  function start(level) { return { level: level || 0, x: 0, z: 0, head: 0, turn: 0, vx: 0, t: 0, sweeps: 0, got: [0, 0, 0], help: 0, state: 'fly', st: 0, w: 3 }; }
  // u is the lean you ask for, from -1 (left) to 1 (right).
  function step(s, u, dt) {
    s.t += dt; s.st += dt; const ev = [];
    if (s.state === 'swept') {
      if (s.st > 2.6) { s.z = Math.max(0, s.z - 130); s.x = 0; s.head = Math.asin(-wind(s.z, s.level) / AIR); s.turn = 0; s.vx = 0; s.state = 'fly'; s.st = 0; ev.push('back'); }
      return ev;
    }
    const w = s.w = wind(s.z, s.level);
    // After being swept around, the plane shelters you a little more each time.
    const calm = s.help * Math.max(-1, Math.min(1, -w / AIR - s.x * 0.012)), lean = Math.max(-1, Math.min(1, u)) * MAXLEAN;
    const want = lean * (1 - s.help) + s.help * (Math.asin(calm / (s.help || 1)) + lean * 0.35);
    s.turn += ((want - s.head) * 26 - s.turn * 8.5) * dt; s.head += s.turn * dt;
    s.vx += (AIR * Math.sin(s.head) + w - s.vx) * Math.min(1, dt * 3.2);
    s.x += s.vx * dt; s.z += AIR * Math.cos(s.head) * dt;
    DROPS.forEach(([z, x], i) => { if (!s.got[i] && Math.abs(s.z - z) < 4 && Math.abs(s.x - x) < 10) { s.got[i] = 1; ev.push('drop' + i); } });
    if (s.z < LEN && Math.abs(s.x) > EDGE) { s.state = 'swept'; s.st = 0; s.sweeps++; s.help = Math.min(1, Math.max(0, s.sweeps - 1) * 0.34); ev.push('swept'); }
    if (s.state === 'fly' && s.z >= LEN) { s.state = 'through'; s.st = 0; ev.push('through'); }
    return ev;
  }
  const api = { LEN, AIR, EDGE, MAXLEAN, GUSTS, DROPS, wind, start, step, ss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(this);
