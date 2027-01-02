// Crossing a hurricane's wall on a kite. The rules are in sim.js, the pictures in look.js, the sound in sound.js.
(() => {
  const S = window.Sim, T = THREE, $ = id => document.getElementById(id), q = new URLSearchParams(location.search);
  const mix = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let gl; try { gl = new T.WebGLRenderer({ antialias: false, powerPreference: 'low-power' }); } catch (e) { $('load').textContent = 'This needs a browser that can show 3D.'; return; }
  const host = $('v'); host.appendChild(gl.domElement);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(70, 1, 0.5, 1200), look = window.Look(T, gl, sc, cam, S, still);
  // Sound starts with the first touch, as browsers require.
  let ac, storm, on = true;
  function sound() { if (ac || !on) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); storm = window.Storm(ac, ac.destination); } catch (e) { ac = storm = null; } }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  const note = (...a) => { if (storm && on) storm.note(...a); }; look.onThunder(side => { if (storm && on) storm.thunder(side, .5); });
  // Controls: put a thumb anywhere and slide sideways, or use the arrow keys.
  let id = null, ox = 0, drag = 0, u = 0, began = false; const keys = {}, reach = () => Math.min(110, innerWidth * .26);
  const begin = () => { if (!began) { began = true; $('how').classList.remove('on'); } sound(); if (ac && ac.state === 'suspended') ac.resume(); };
  host.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; ox = e.clientX; drag = 0; try { host.setPointerCapture(id); } catch (x) {} });
  host.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const r = reach(); let d = e.clientX - ox; if (d > r) ox = e.clientX - r; if (d < -r) ox = e.clientX + r; drag = cl((e.clientX - ox) / r, -1, 1); if (Math.abs(drag) > .12) begin(); });
  const up = e => { if (e.pointerId === id) { id = null; drag = 0; sound(); if (ac && ac.state === 'suspended') ac.resume(); } }; host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  const kn = e => ({ ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r' })[e.key];
  addEventListener('keydown', e => { const k = kn(e); if (k) { keys[k] = 1; begin(); e.preventDefault(); } }); addEventListener('keyup', e => { const k = kn(e); if (k) keys[k] = 0; }); addEventListener('blur', () => { keys.l = keys.r = 0; id = null; drag = 0; });
  let level = cl((+q.get('level') || 1) - 1, 0, 2), s, done, shake = 0, lastW = 0, bright = 0, white = 0, sayT = 0, cx = 0, roll = 0, idle = 0;
  const say = (t, d) => { $('say').textContent = t; $('say').classList.add('on'); sayT = d || 2.2; };
  const dots = () => [...$('dots').children].forEach((d, i) => d.classList.toggle('on', !!s.got[i]));
  function reset(first) { s = S.start(level); done = false; bright = 0; white = 0; idle = 0; cx = 0; roll = 0; u = 0; look.reset(); log.n = log.t = log.worst = 0; log.win = []; $('end').hidden = true; $('say').classList.remove('on'); dots(); if (first) $('how').classList.add('on'); }
  function finish() { const n = s.got.reduce((a, b) => a + b, 0); $('endh').textContent = n === 3 ? 'All three landed!' : 'You made it through!'; $('endp').textContent = (n === 3 ? 'The forecasters have everything they need to warn the town.' : n ? `You dropped ${n} of 3 instruments. Each one helps forecasters warn the town.` : 'Fly through the glowing rings to drop instruments that help warn the town.') + (s.sweeps ? ` The wind took you around ${s.sweeps === 1 ? 'once' : s.sweeps + ' times'}.` : ''); $('spd').textContent = log.n ? `On this device: ${Math.round(log.n / log.t)} frames a second on average, ${Math.round(1 / (log.worst || log.t / log.n))} in the slowest second, sharpness ${Math.round(pr / full() * 100)}%${look.lite ? ', fewer clouds' : ''}.` : ''; $('spd').hidden = !stats; $('more').hidden = level > 1; $('end').hidden = false; (level > 1 ? $('again') : $('more')).focus({ preventScroll: true }); }
  $('again').onclick = () => reset(); $('more').onclick = () => { level = Math.min(2, level + 1); reset(); say(level === 2 ? 'The strongest wind' : 'Stronger wind'); };
  $('snd').onclick = () => { on = !on; $('snd').textContent = on ? 'Sound on' : 'Sound off'; $('snd').setAttribute('aria-pressed', on); if (on) sound(); };
  let back; $('q').onclick = () => { back = document.activeElement; $('true').hidden = false; $('x').focus(); }; const shut = () => { $('true').hidden = true; if (back) back.focus(); }; $('x').onclick = shut; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('true').hidden) shut(); });
  const log = { n: 0, t: 0, worst: 0, win: [] }, full = () => Math.min(devicePixelRatio || 1, 1.75);
  let pr = full(), ft = 16, fc = 0; function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(pr); gl.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 78 : 62; cam.updateProjectionMatrix(); } addEventListener('resize', size);
  const stats = q.has('stats'); if (stats) $('st').hidden = false;
  function events(ev) { for (const e of ev) { if (e.startsWith('drop')) { const i = +e[4]; look.drop(i, s); dots(); note(660 + i * 110, 0, .5, .12); note(990 + i * 165, .09, .7, .09); } else if (e === 'swept') { say('Whoosh! Around the storm you go.', 2.5); } else if (e === 'back') { look.regrow(s); say(s.help ? 'Stay by the plane. It shelters you.' : 'Nose into the wind, like the plane.', 2.8); } else if (e === 'through') { [392, 494, 587, 784].forEach((f, i) => note(f, .5 + i * .16, 2.6, .07)); } } }
  let real = 0, tnow = 0;
  function tick(dt) {
    tnow += dt; let want = id !== null ? drag : (keys.r ? 1 : 0) - (keys.l ? 1 : 0); u += (want - u) * Math.min(1, dt * (id !== null ? 16 : 7));
    if (began || (idle += dt) > 14) events(S.step(s, s.state === 'through' ? u * .5 : u, dt)); // it also starts by itself
    if (s.state === 'through') { s.x += -s.x * dt * .5; if (s.st > 4.2 && !done) { done = true; finish(); } }
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    const sw = s.state === 'swept', w = s.state === 'through' ? S.wind(s.z, level) : s.w, jolt = Math.abs(w - lastW) / Math.max(dt, .001); lastW = w; if (!still) shake = mix(shake, Math.min(1, jolt / 45 + Math.max(0, w - 20) / 40), dt * 6);
    white = mix(white, sw ? (s.st < 1.9 ? 1 : 0) : 0, dt * 4.5); bright = mix(bright, s.state === 'through' ? 1 : 0, dt * 1.6);
    const sx = sw ? s.x + s.st * s.st * 46 : s.x;
    // camera follows a beat late, so a gust visibly shoves you
    cx = sw ? mix(cx, sx, dt * 1.2) : mix(cx, sx, Math.min(1, dt * 2.6)); roll = mix(roll, still ? 0 : cl(u * .10 + s.vx * .006, -.2, .2), dt * 4); const j = still ? 0 : shake * .16; cam.position.set(cx + Math.sin(tnow * 31) * j, 4.1 + Math.sin(tnow * 27) * j, -(s.z - 12.5)); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(mix(cx, sx, .5) + Math.sin(s.head) * 4, 1.6, -(s.z + 24));
    const burst = s.state === 'through' ? S.ss(0, .22, s.st) * Math.exp(-Math.max(0, s.st - .22) * 1.5) * (still ? .6 : .95) : 0;
    look.update(s, { t: tnow, dt, u, w, level, white, bright, shake, sx, burst });
    if (storm) storm.set({ on, w: began ? w : Math.min(w, 9), ahead: S.wind(s.z + 30, level), lean: u, wet: S.ss(40, 700, s.z), swept: sw, calm: s.state === 'through', t: tnow });
  }
  // Sharpness drops by itself to keep the frame rate up, and after that some of the loose cloud goes.
  const fps = () => Math.round(1000 / ft), info = () => `${fps()} frames a second, sharpness ${Math.round(pr / full() * 100)}%${look.lite ? ', fewer clouds' : ''}`;
  function speed(d) { // one-second averages while you fly, for the speed readout
    if (!began || done) return; log.win.push(d); log.n++; log.t += d; let sum = log.win.reduce((a, b) => a + b, 0); if (sum >= 1) { log.worst = Math.max(log.worst, sum / log.win.length); log.win = []; } }
  let last = 0; function frame(t) { requestAnimationFrame(frame); const d = Math.min(.1, (t - last) / 1000 || .016); last = t; if (document.hidden || !$('true').hidden) { last = 0; return; } let left = d; while (left > 1e-4) { const h = Math.min(left, 1 / 40); tick(h); left -= h; } gl.render(sc, cam); speed(d); ft = mix(ft, d * 1000, .06);
    if (++fc > 50) { fc = 0; const old = pr; if (ft > 21 && pr > .6) pr = Math.max(.6, pr * .82); else if (ft > 24 && !look.lite) look.lite = 1; else if (ft < 17.5 && pr < full()) pr = Math.min(pr * 1.08, full()); if (pr !== old) size(); if (stats) $('st').textContent = info() + `, ${gl.info.render.calls} draw calls`; } }
  size(); reset(true); window.wall = { get s() { return s; }, tick, set u(v) { id = 'bot'; drag = v; began = true; $('how').classList.remove('on'); }, draw: () => gl.render(sc, cam), look };
  look.ready.then(() => { tick(.016); gl.render(sc, cam); window.wall.ready = true; window.Storm.warm(); $('load').style.opacity = 0; if (!q.has('hold')) requestAnimationFrame(frame); }, () => { $('load').textContent = 'The storm did not load. Please try again.'; });
})();
