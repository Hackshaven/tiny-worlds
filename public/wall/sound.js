// The storm's sound, all made from shaped noise in the browser. Gusts arrive from the left, a beat before they hit.
(function (root) {
  // The raw noises. They are made in small steps before anyone touches the screen, so a slow phone does not stall.
  const rate = 24000, R = () => Math.random() * 2 - 1, made = {};
  const seam = (d, n) => { for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * Math.sqrt(k) + d[d.length - n + i] * Math.sqrt(1 - k); } }; // crossfade so the loop has no click
  const MAKE = {
    pink: [6, 2, d => { let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = R(); a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; d[i] = (a + b + c + w * .1848) * .16; } seam(d, rate >> 1); }],
    white: [3, 2, d => { for (let i = 0; i < d.length; i++) d[i] = R() * .5; seam(d, rate >> 2); }],
    // rain hitting cloth: many tiny taps
    taps: [4, 2, d => { for (let n = 0; n < 900; n++) { const o = Math.floor(Math.random() * (d.length - 900)), v = Math.random() ** 2.5 * .8, k = .988 - Math.random() * .03; let e = v, l = 0; for (let i = 0; i < 700; i++) { l += (R() * e - l) * .45; d[o + i] += l; e *= k; } } }],
    // cloth flapping: uneven soft thumps
    flap: [5, 1, d => { let o = 0; while (o < d.length - 5000) { const v = .35 + Math.random() * .65; let l = 0; for (let i = 0; i < 3600; i++) { const e = Math.min(1, i / 140) * Math.exp(-i / 800); l += (R() - l) * .16; d[o + i] += l * e * v * 2; } o += rate * (.055 + Math.random() * .04); } }],
// thunder: a tearing crack, then rolls that fade. The middle notes matter, because a phone cannot play the deep ones.
    thunder: [6, 2, d => { let a = 0, b = 0, c = 0, e = 0, q = 0, top = 0; const hits = [[.02, 1], [.3, .5], [.75, .8], [1.5, .5], [2.3, .38], [3.2, .22]].map(([t, v], n) => [t + (n ? Math.random() * .3 : 0), v]); for (let i = 0; i < d.length; i++) { const t = i / rate, w = R(); a = .985 * a + w * .12; b = .9 * b + w * .1; c = .55 * c + w * .45; if (i % 32 === 0) { e = 0; for (const [h, v] of hits) if (t > h) e += v * Math.min(1, (t - h) / .05) * Math.exp(-(t - h) * 1.7); q = Math.exp(-t * 5) * (.35 + .65 * Math.random()); } d[i] = (a * .55 + b * 1.1) * e * Math.min(1, (6 - t) / 1.2) + c * q * .55; top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < d.length; i++) d[i] *= .9 / top; }],
  };
  const part = (n, c) => { const [sec, , f] = MAKE[n], a = made[n] || (made[n] = []); if (!a[c]) { a[c] = new Float32Array(Math.round(sec * rate)); f(a[c], c); } return a[c]; };
  const data = n => Array.from({ length: MAKE[n][1] }, (_, c) => part(n, c));
  root.Storm = function (ac, out) {
    const get = n => { const d = data(n), b = ac.createBuffer(d.length, d[0].length, rate); d.forEach((x, c) => b.getChannelData(c).set(x)); return b; };
    const loop = (b, trim) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = b.duration - (trim || 0); s.start(0, Math.random() * (b.duration - (trim || 0))); return s; };
    const filt = (type, f, Q) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = Q; return n; }, gain = v => { const g = ac.createGain(); g.gain.value = v || 0; return g; }, pan = () => ac.createStereoPanner ? ac.createStereoPanner() : Object.assign(gain(1), { pan: null });
    const pink = get('pink'), white = get('white'), taps = get('taps'), flap = get('flap'), boom = get('thunder');
    const master = gain(0), comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = .3; const duck = gain(1); master.connect(comp).connect(duck).connect(out);
    // Chimes and thunder skip the storm's volume control, so the wind can never bury them, and the wind dips for a moment under them.
    const fx = gain(0), lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; fx.connect(lim).connect(out);
let dips = []; const dip = (t, to, hold) => dips.push([t, t + hold, to]); // the wind's volume is set afresh on every frame, so a dip can never leave it stuck low
    const roarF = filt('lowpass', 260, .4), roar = gain(), bodyF = filt('bandpass', 420, .7), body = gain(), bodyP = pan(), rainF = filt('highpass', 3200, .5), rain = gain(), tap = gain(), flapF = filt('bandpass', 260, .8), flapG = gain(), flapS = loop(flap, .15), air = gain(), airF = filt('bandpass', 700, .4);
    const P = loop(pink, .5); P.connect(roarF).connect(roar).connect(master); P.connect(bodyF).connect(body).connect(bodyP).connect(master); P.connect(airF).connect(air).connect(master);
    const wh = [1, 1.47].map((r, i) => { const f = filt('bandpass', 700, 16), g = gain(), p = pan(); if (p.pan) p.pan.value = i ? .5 : -.5; P.connect(f).connect(g).connect(p).connect(master); return { r, f, g }; });
    loop(white, .25).connect(rainF).connect(rain).connect(master); loop(taps).connect(tap).connect(master); flapS.connect(flapF).connect(flapG).connect(master);
    // the plane: four propellers humming, each slightly out of step
    const hum = gain(), humP = pan(), humF = filt('lowpass', 330, .5); if (humP.pan) humP.pan.value = .3; [68, 68.5, 136.6, 204.9].forEach((f, i) => { const o = ac.createOscillator(), g = gain([.5, .45, .28, .14][i]); o.type = 'triangle'; o.frequency.value = f; o.connect(g).connect(humF); o.start(); }); humF.connect(hum).connect(humP).connect(master);
    const to = (p, v, tc) => p && p.setTargetAtTime(v, ac.currentTime, tc);
    return {
      // wind now, wind a moment ahead, lean -1..1, rain 0..1, and whether you are swept away or through
      set({ on, w, ahead, lean, wet, swept, calm, t }) {
        const k = Math.min(1, w / 33), tc = calm ? .28 : .11, c = calm ? 0 : 1; to(master.gain, on ? .5 : 0, .08); to(fx.gain, on ? 1 : 0, .03); const T = ac.currentTime; dips = dips.filter(d => d[1] > T); const low = Math.min(1, ...dips.filter(d => d[0] <= T).map(d => d[2])); to(duck.gain, low, low < 1 ? .03 : .4);
        to(roar.gain, c * (.09 + .95 * k * k + (swept ? .5 : 0)), tc); to(roarF.frequency, 170 + 420 * k, .2); to(body.gain, c * (.05 + .75 * Math.pow(k, 1.6) + Math.max(0, ahead - w) * .012 + (swept ? .5 : 0)), tc); to(bodyF.frequency, 300 + 760 * k + (swept ? 300 : 0), .14); to(bodyP.pan, Math.max(-.75, Math.min(.35, -(ahead - w) * .06)), .1);
        wh.forEach((h, i) => { to(h.f.frequency, (480 + 720 * k) * h.r * (1 + .07 * Math.sin(t * (1.3 + i) + i * 2)), .09); to(h.g.gain, c * Math.max(0, k - .28) * (i ? .8 : 1.3) * (1 + .5 * Math.sin(t * (2.1 + i * .7))), .12); });
        to(rain.gain, c * wet * (.05 + .07 * k), .2); to(tap.gain, c * wet * .24, .2); to(flapG.gain, c * (.10 + .5 * Math.abs(lean) * k + .3 * k * k), .08); flapS.playbackRate.setTargetAtTime(.8 + .6 * k, ac.currentTime, .15); to(hum.gain, calm ? .05 : .085, .3); to(air.gain, calm ? .045 : 0, .8); },
// A close strike cracks loudly soon after the flash. A far one rolls in later and duller.
      thunder(side, near) { const s = ac.createBufferSource(), g = gain(near ? .85 : .6), p = pan(), f = filt('lowpass', near ? 5200 : 900, .3), t = ac.currentTime + (near ? .35 + Math.random() * .3 : 1.1 + Math.random() * .7); s.buffer = boom; s.playbackRate.value = (near ? .9 : .7) + Math.random() * .25; if (p.pan) p.pan.value = side * .6; s.connect(f).connect(g).connect(p).connect(fx); s.start(t, near ? 0 : .25); dip(t, near ? .5 : .7, .5); },
      // Through a hoop: a bright three-note bell, higher each time.
      chime(i) { dip(ac.currentTime, .4, .35); [1, 1.25, 1.5, 2].forEach((m, k) => this.note([1047, 1175, 1319][i] * m, k * .075, k === 3 ? 1.5 : .8, .17)); },
      note(f, t0, len, v) { const t = ac.currentTime + t0; for (const [m, a] of [[1, 1], [2.01, .28], [3.02, .1]]) { const o = ac.createOscillator(), g = gain(0); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + len / m); o.connect(g).connect(fx); o.start(t); o.stop(t + len); } } };
  };
  root.Storm.warm = () => { const jobs = Object.keys(MAKE).flatMap(n => Array.from({ length: MAKE[n][1] }, (_, c) => [n, c])), go = () => { const j = jobs.shift(); if (j) { part(...j); setTimeout(go, 60); } }; setTimeout(go, 300); };
})(this);
