// Quiet space, rushing wind and bright bells, all made in the browser.
(root => {
  root.Air = function (ac, out) {
    const G = v => { const g = ac.createGain(); g.gain.value = v || 0; return g; }, F = (t, f, q) => { const n = ac.createBiquadFilter(); n.type = t; n.frequency.value = f; n.Q.value = q || .5; return n; }, rate = 24000, len = rate * 4, b = ac.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), f = rate >> 1; let a = 0, e = 0, h = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; a = .99765 * a + w * .099; e = .963 * e + w * .2965; h = .57 * h + w * 1.0527; d[i] = (a + e + h) * .16; } for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * Math.sqrt(k) + d[len - f + i] * Math.sqrt(1 - k); } }
    const bed = G(1), fx = G(1), lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; bed.connect(lim); fx.connect(lim); lim.connect(out);
    const src = ac.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 3.5; src.start();
    const wf = F('bandpass', 400, .6), wg = G(), P = ac.createStereoPanner ? ac.createStereoPanner() : G(1), lf = F('lowpass', 240), lg = G(), pad = G(), pf = F('lowpass', 700); src.connect(wf).connect(wg).connect(P).connect(bed); src.connect(lf).connect(lg).connect(bed); pf.connect(pad).connect(bed);
    [110, 164.8, 220.6, 329.2].forEach((f, i) => { const o = ac.createOscillator(), g = G([.5, .35, .25, .1][i]); o.type = 'triangle'; o.frequency.value = f; o.connect(g).connect(pf); o.start(); });
    const to = (p, v, t) => p && p.setTargetAtTime(v, ac.currentTime, t || .2);
    const A = {
      // space 0..1, wind 0..1, which side it comes from, and how fast you are going
      set(sp, w, side, rush) { to(pad.gain, .05 * sp + .016, .6); to(wg.gain, .04 * (1 - sp) + .30 * w + .34 * rush, .15); to(wf.frequency, 300 + 620 * w + 500 * rush, .15); if (P.pan) to(P.pan, side * .55, .2); to(lg.gain, .10 * (1 - sp) + .32 * rush, .2); },
      bell(f, at, len, v) { const t = ac.currentTime + (at || 0); to(bed.gain, .55, .03); bed.gain.setTargetAtTime(1, t + .35, .4); for (const [m, a] of [[1, 1], [2.01, .3], [3.02, .1]]) { const o = ac.createOscillator(), g = G(0); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((v || .2) * a, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + (len || 1) / m); o.connect(g).connect(fx); o.start(t); o.stop(t + (len || 1)); } },
      balloon(i) { const f = [523, 587, 659, 784, 880, 1047][Math.min(5, i)]; [1, 1.5, 2].forEach((m, k) => A.bell(f * m, k * .07, 1.1, .2)); },
      land(good) { (good ? [392, 523, 659, 784, 1047] : [392, 523, 659]).forEach((f, i) => A.bell(f, i * .12, 1.6, .18)); },
      draw() { [330, 392, 494, 587, 659, 784, 988].forEach((f, i) => A.bell(f, i * .34, 1.5, .12)); } };
    return A;
  };
})(window);
