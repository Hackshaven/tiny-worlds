// Turn the Earth, pick a place, fall to it, and rise again. globe.js draws space, drop.js the fall, sound.js the sound.
(async () => {
  const T = THREE, $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, near = a => ((a + 540) % 360 + 360) % 360 - 180;
  const svg = p => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  // where: the landing spot. ground: its height in km. box: the corners of the close-up picture. end: where that ride leaves you.
  const PL = {
    mauna: { name: 'Mauna Loa', line: 'The biggest active volcano on Earth.', lon: -155.576, lat: 19.536, ground: 3.4, box: [-163.0036, 12.536, -148.1484, 26.536], light: 'day', to: '../mauna-loa/', bg: '#8fb3d4', icon: svg('<path d="M4 39 18 19h11l15 20zM18 19c2 5 4 1 5.5 4s4 1 5.5-4"/><path d="M22 12c-3-2 1-4-1-7M28 12c-2-2 2-3 1-6"/>') },
    ama: { name: 'The Amazon', line: 'A forest so big that it helps make its own rain. Here it meets farms.', lon: -55.34, lat: -12.47, ground: .35, box: [-62.5091, -19.47, -48.1709, -5.47], light: 'day', to: '../amazon/', bg: '#b9c9c6', icon: svg('<path d="M24 43V23M24 33l-7-6M24 30l7-6"/><path d="M24 5c-7 0-10 5-9 9-6 0-9 9-3 12 3 2 7 1 9-1h6c2 2 6 3 9 1 6-3 3-12-3-12 1-4-2-9-9-9z"/>') },
    cabo: { name: 'Cabo Verde', line: 'Islands off Africa, where golden dust heads out to sea.', lon: -22.93, lat: 16.633, ground: 0, storm: 1, box: [-30.1458, 9.1, -15.5742, 23.1], light: 'day', to: '../dust/', bg: '#dcc39a', icon: svg('<path d="M4 17h25c8 0 8-10 1-10-4 0-5 3-4 5M4 25h34c9 0 8 12 0 11-4 0-5-4-3-6M4 33h19"/>') },
    creek: { name: 'An eel’s creek', line: 'In South Carolina, an eel is leaving for the sea.', lon: -79.175, lat: 33.325, ground: 0, storm: 1, box: [-87.578, 26.33, -70.822, 40.33], light: 'dusk', to: '../eel/', bg: '#06222c', icon: svg('<path d="M6 31c6-12 12-12 17-4s11 7 13-3c1-5 4-7 6-7M42 17c1 3-1 6-5 6"/><path d="M39 15.5v0"/>') } };
  const STORM = { lon: -61, lat: 21 }, LINKS = { dust: [[-22.93, 16.6], [-31, 14], [-41, 9], [-50, 3], [-55, -4], [-55.34, -12.47]], eel: [[-79.17, 33.3], [-76.5, 31], [-72.5, 27.8], [-67.5, 24.8]] };
  // Where each ride leaves you, in space
  const OUT = { 'mauna-loa': PL.mauna, amazon: PL.ama, dust: PL.ama, eel: { lon: -67.5, lat: 24.8 }, wall: STORM };
  const SEEN = { mauna: 'mauna-loa', ama: 'amazon', cabo: 'dust', creek: 'eel' };
  let mem = {}; try { mem = JSON.parse(localStorage.getItem('tiny-world')) || {}; } catch (e) {} const seen = new Set(mem.seen), links = new Set(mem.links);

  let gl; try { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('load').textContent = 'This needs a browser that can show 3D.'; return; }
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.info.autoReset = false; $('v').appendChild(gl.domElement);
  const small = gl.capabilities.maxTextureSize < 8192 || (navigator.deviceMemory || 8) < 4, con = navigator.connection || {}, thrifty = !!con.saveData || /2g/.test(con.effectiveType || '');
  const g = Globe(T, !small && !thrifty), d = Drop(T, calm), tl = new T.TextureLoader(), U = g.U;
  const tex = async u => Object.assign(await tl.loadAsync(u), { colorSpace: T.NoColorSpace, anisotropy: 4 }), img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

  // ---- sound
  let ac = null, air = null, gain = null, mute = false; const snd = window.SoundOn({ button: $('snd'), ctx: () => ac, make: () => { try { ac = new (window.AudioContext || window.webkitAudioContext)(); gain = ac.createGain(); gain.gain.value = mute ? 0 : .9; gain.connect(ac.destination); air = window.Air(ac, gain); } catch (e) { ac = air = null; } }, drop: () => { ac = air = null; }, mute: m => { mute = m; if (ac) gain.gain.setTargetAtTime(m ? 0 : .9, ac.currentTime, .08); if (m && window.speechSynthesis) speechSynthesis.cancel(); } });
  const speak = s => { if (mute || !ac || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s); u.lang = 'en-US'; u.rate = .92; speechSynthesis.speak(u); };
  let sayT = 0; const say = (h, p, s) => { const b = document.createElement('b'); b.textContent = h; $('say').replaceChildren(b, p || ''); $('say').classList.add('on'); sayT = s || 5; speak(h + '. ' + (p || '')); }, hush = () => { $('say').classList.remove('on'); sayT = 0; };

  // ---- the live clouds. A saved picture shows first, and stays if the live one can't be had.
  const LIVE = 'https://s3.dualstack.us-east-1.amazonaws.com/metadata.sosexplorer.gov/clouds_4096.jpg', SAVED = Date.UTC(2027, 0, 2, 4, 15); let when = 0, live = false, stamp = '';
  const words = m => m < 90 ? `${Math.max(1, Math.round(m))} minute${Math.round(m) > 1 ? 's' : ''}` : m < 2880 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`;
  function tell() { const m = (Date.now() - when) / 6e4, day = new Date(SAVED).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); $('sky').textContent = !live ? `Saved clouds from ${day}` : !when ? 'Real clouds, from satellites' : `Real clouds, updated ${words(m)} ago`; $('ct').textContent = !live ? `The live cloud picture didn't load, so this is a saved one from ${day}.` : when ? `They are real. This picture was put together ${words(m)} ago, and parts of it may be a little older.` : 'They are real, but the picture didn’t say when it was made.'; }
  async function sky() { if (thrifty || Q.has('saved')) return; const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const r = await fetch(LIVE, { cache: 'no-cache', signal: c.signal }); if (!r.ok) throw 0; const m = r.headers.get('last-modified') || ''; if (live && m && m === stamp) return; const u = URL.createObjectURL(await r.blob()); try { await g.show(await img(u)); } finally { URL.revokeObjectURL(u); } stamp = m; when = Date.parse(m) || 0; live = true; } catch (e) {} finally { clearTimeout(t); tell(); } }

  // ---- what is happening: 'space', 'turn' to a place, 'dive', 'air' (the fall), 'leave', or 'rise'
  let mode = 'space', mt = 0, pick = null, vlon = 0, vlat = 0, idle = 0, touched = false, home = 4, from = null, shift = null, time = 0, veil = 0, tried = 0, ready = {};
  const sunNow = () => Globe.sun(Q.has('time') ? Date.parse(Q.get('time')) : Date.now());
  const go = m => { mode = m; mt = 0; };
  const month = new Date().getMonth(), winds = () => winds.p || (winds.p = fetch('wind.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { winds.p = null; throw e; }));
  const get = k => ready[k] || (ready[k] = Promise.all([tex(k + '-a.webp'), tex(k + '-b.webp'), winds()]).then(([a, b, w]) => ready[k].v = { a, b, w: w[k][month] }, e => { ready[k] = null; throw e; }));
  // A place can be dark or light just now. We let the Earth turn until it is right for the ride.
  function choose(k) { if (mode !== 'space') return; const p = PL[k]; pick = k; touched = true; $('how').classList.remove('on'); get(k).catch(() => {}); from = { lon: g.lon, lat: g.lat, d: g.d }; const hour = near(p.lon - g.sun.lon) / 15, want = p.light === 'dusk' ? 5.4 : -1.5, ok = p.light === 'dusk' ? hour > 4.8 && hour < 6.6 : Math.abs(hour) < 3.8; shift = ok ? 0 : (((want - hour) % 24 + 24) % 24) * 15; say(p.name, p.line, 6); if (air) air.bell(392, 0, 1.6, .16), air.bell(587, .12, 1.6, .14); go('dive'); $('spots').hidden = true; $('sky').style.opacity = 0; }

  // ---- markers, one picture for each place, so nobody has to read
  const spots = {}; const spot = (k, p, icon, name, act) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = icon; b.setAttribute('aria-label', name); b.onclick = act; b.onfocus = () => { if (mode === 'space' && b.matches(':focus-visible')) aim = { lon: p.lon, lat: p.lat * .8 }; }; $('spots').append(b); spots[k] = { b, p, v: g.dir(p.lon, p.lat) }; return b; };
  let aim = null; for (const k in PL) { const b = spot(k, PL[k], PL[k].icon, 'Fall to ' + PL[k].name, () => choose(k)); if (seen.has(SEEN[k])) b.classList.add('been'); }
  // The storm shows up here only after you have found it.
  if (seen.has('wall')) spot('wall', STORM, svg('<path d="M24 17a7 7 0 1 1-7 7c0-9 8-15 19-14M24 31a7 7 0 1 1 7-7c0 9-8 15-19 14"/>'), 'Go back into the storm', () => { if (mode === 'space') { say('The storm', '', 3); leave('../wall/', '#6b767d'); } }).classList.add('been');
  for (const id in LINKS) if (links.has(id)) g.link(id, LINKS[id]);

  // ---- hands
  const vE = $('v'), K = {}; let hold = null, ux = 0, uz = 0; const reach = () => Math.min(90, innerWidth * .22);
  function down(e) { if (hold) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, m: 0, t: performance.now(), dx: 0, dy: 0 }; aim = null; vlon = vlat = 0; try { vE.setPointerCapture(e.pointerId); } catch (x) {} }
  vE.addEventListener('pointerdown', e => { down(e); vE.focus({ preventScroll: true }); });
  vE.addEventListener('pointermove', e => { const h = hold; if (!h || e.pointerId !== h.id) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; h.x = e.clientX; h.y = e.clientY; h.m += Math.abs(dx) + Math.abs(dy);
    if (mode === 'space') { const k = (g.d - 1) * 2 * Math.tan(g.cam.fov * Math.PI / 360) / innerHeight * 57.3, q = k / Math.max(.35, Math.cos(g.lat * Math.PI / 180)); g.lon -= dx * q; g.lat = cl(g.lat + dy * k, -78, 78); h.dx += -dx * q; h.dy += dy * k; if (h.m > 30) { touched = true; $('how').classList.remove('on'); } }
    else if (mode === 'air') { const r = reach(), ex = e.clientX - h.ox, ey = e.clientY - h.oy, l = Math.hypot(ex, ey); if (l > r) { h.ox += ex * (1 - r / l); h.oy += ey * (1 - r / l); } h.ux = (e.clientX - h.ox) / r; h.uz = (e.clientY - h.oy) / r; } });
  const up = e => { const h = hold; if (!h || e.pointerId !== h.id) return; hold = null; if (mode === 'space' && e.type === 'pointerup' && h.m < 12) { // a tap on the bare Earth turns it to the nearest place
      const r = new T.Raycaster(), q = new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); r.setFromCamera(q, g.cam); const s = r.ray.intersectSphere(new T.Sphere(new T.Vector3(), 1), new T.Vector3()); if (s) { let best, bd = -2; for (const k in PL) { const c = spots[k].v.dot(s); if (c > bd) { bd = c; best = k; } } if (bd > .985) return choose(best); aim = { lon: PL[best].lon, lat: PL[best].lat * .8 }; touched = true; $('how').classList.remove('on'); if (air) air.bell(330, 0, .9, .1); } } };
  for (const n of ['pointerup', 'pointercancel']) vE.addEventListener(n, up);
  const info = o => { $('true').hidden = !o; for (const x of document.body.children) if (x !== $('true')) x.inert = !!o; for (const k in K) K[k] = 0; hold = null; if (o) { tell(); $('x').focus(); } else $('q').focus(); }; $('q').onclick = () => info(1); $('x').onclick = () => info(0);
  addEventListener('keydown', e => { if (!$('true').hidden) { if (e.code === 'Escape') info(0); return; } K[e.code] = 1; if (e.code.startsWith('Arrow')) { e.preventDefault(); aim = null; } }); addEventListener('keyup', e => K[e.code] = 0); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

  function leave(to, bg) { if (mode === 'leave') return; go('leave'); $('alt').hidden = true; $('how').classList.remove('on'); $('veil').style.background = bg; leave.to = to; }
  function enter() { const p = PL[pick], v = ready[pick] && ready[pick].v; if (!v) return false; const half = (p.box[3] - p.box[1]) / 2 * 1109; d.start({ prof: v.w, ground: p.ground, storm: p.storm, light: p.light, cloud: g.sky ? cl(g.sky.at(p.lon, p.lat) * 1.6) : .4, a: v.a, b: v.b, half }); go('air'); hold = null; ux = uz = 0; hush(); $('alt').hidden = false; $('howt').textContent = 'Lean to steer. Follow the balloons'; $('how').className = 'air'; setTimeout(() => { if (mode === 'air' && d.r.used < .4) $('how').classList.add('on'); }, 1600); setTimeout(() => $('how').classList.remove('on'), 8500); return true; }
  const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const tickUI = () => { const r = d.r, w = r.w, km = r.p.y / 10; $('km').textContent = km < 1 ? Math.round(km * 100) * 10 + ' m up' : km.toFixed(1) + ' km up'; $('wd').textContent = w.ms < 1.5 ? 'hardly any wind' : 'wind from the ' + DIRS[Math.round(((Math.atan2(-w.e, -w.n) * 57.2958 + 360) % 360) / 45) % 8]; $('arrow').setAttribute('transform', `rotate(${(-Math.atan2(w.n, w.e) * 57.2958).toFixed(1)} 16 16)`); $('arrow').setAttribute('opacity', w.ms < 1.5 ? .35 : 1); };

  function tick(dt) {
    time += dt; mt += dt; if (sayT > 0 && (sayT -= dt) <= 0) hush();
    const kx = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0), ky = (K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0), real = sunNow();
    if (mode === 'space') {
      veil = Math.max(0, veil - dt * 1.5); g.sun = real; g.d += (home - g.d) * Math.min(1, dt * 2); idle = hold || kx || ky ? 0 : idle + dt;
      if (hold) { const h = hold, k = Math.min(1, dt * 14); vlon = mix(vlon, h.dx / Math.max(dt, .008), k); vlat = mix(vlat, h.dy / Math.max(dt, .008), k); h.dx = h.dy = 0; }
      else if (aim) { const a = near(aim.lon - g.lon), k = Math.min(1, dt * 2.6); g.lon += a * k; g.lat += (aim.lat - g.lat) * k; if (Math.abs(a) < .4) aim = null; vlon = vlat = 0; idle = 0; }
      // Left alone it turns the way the Earth does: the ground moves east, to your right.
      else { const f = Math.exp(-dt * 1.7); vlon = vlon * f - (calm ? 0 : 3.2) * (1 - f) * ss(0, 2, idle); vlat *= Math.exp(-dt * 2.6); if (kx || ky) { vlon = mix(vlon, kx * 60, dt * 6); vlat = mix(vlat, -ky * 45, dt * 6); touched = true; $('how').classList.remove('on'); } g.lon += vlon * dt; g.lat = cl(g.lat + vlat * dt, -78, 78); if (idle > 3 && !calm) g.lat += (10 - g.lat) * dt * .12; }
      if (!touched && time > 5) $('how').classList.add('on');
      if (air) air.set(1, 0, 0, 0);
    } else if (mode === 'dive') {
      const p = PL[pick], S1 = shift ? 2.6 : .2, turn = calm ? 1.2 : 1.9, k = ss(0, turn, mt); g.lon = from.lon + near(p.lon - from.lon) * k; g.lat = mix(from.lat, p.lat, k);
      if (shift) { const q = ss(.6, S1 + .6, mt); g.sun = { lat: real.lat, lon: near(real.lon - shift * q) }; if (mt > 1 && mt - dt <= 1) $('say').append(document.createElement('br'), p.light === 'dusk' ? 'The Earth turns until evening.' : 'It’s dark there, so the Earth turns until morning.'); }
      const z = ss(S1, S1 + 4.4, mt), lo = .11; g.d = 1 + Math.exp(mix(Math.log(from.d - 1), Math.log(lo), z)); const v = ready[pick] && ready[pick].v; if (v && U.near.value !== v.a) g.near(v.a, p.box); U.nearK.value = v ? ss(1.2, .5, g.d - 1) : 0; U.close.value = ss(.8, .2, g.d - 1); $('veil').style.background = p.light === 'dusk' ? '#8f7480' : '#eef4f8'; veil = ss(.28, .125, g.d - 1); if (air) air.set(1 - z, 0, 0, z * z * .9);
      if (mt > S1 + 4.6) { if (ready[pick] === null && time - tried > 2) { tried = time; get(pick).catch(() => {}); } if (!enter() && mt > S1 + 20) { say('That place didn’t load', 'Check the internet and try again.', 6); U.nearK.value = U.close.value = 0; $('spots').hidden = false; $('sky').style.opacity = 1; go('space'); } }
    } else if (mode === 'air') {
      veil = Math.max(0, veil - dt * .9); const a = hold && hold.ux !== undefined ? hold : null, wx = a ? a.ux : kx, wz = a ? a.uz : ky, l = Math.max(1, Math.hypot(wx, wz)), k = Math.min(1, dt * (a ? 14 : 7)); ux += (wx / l - ux) * k; uz += (wz / l - uz) * k; if (Math.hypot(ux, uz) > .3 && d.r.used > .8) $('how').classList.remove('on');
      for (const e of d.tick(ux, uz, dt)) { if (e === 'balloon') { if (air) air.balloon(d.r.n - 1); if (d.r.n === 6) setTimeout(() => say('All six balloons!', 'You read the wind the whole way down.', 4), 250); }
        else if (e === 'storm') { say('Whoosh!', 'The storm has you.', 4); if (air) air.land(0); }
        else if (e === 'land') { const good = d.r.own && d.r.miss < 2.4 && d.r.used > 6; if (air) air.land(good); say(good ? 'Perfect landing!' : 'You landed!', d.r.n > 1 ? `You met ${d.r.n} weather balloons on the way.` : '', 3); } }
      const r = d.r, W = Math.hypot(r.w.x, r.w.z) / 2.9; if (air) air.set(0, W, -r.w.x / 2.9, r.state === 'storm' ? .9 : .16); if (fc % 6 === 0) tickUI();
      if (r.state !== 'fall') { r.after = (r.after || 0) + dt; if (r.after > 1.9) r.state === 'storm' ? leave('../wall/', '#6b767d') : leave(PL[pick].to, PL[pick].bg); }
    } else if (mode === 'leave') { if (d.r && d.r.state !== 'fall') d.tick(0, 0, dt); veil = Math.min(1, veil + dt * 1.8); if (ac) gain.gain.setTargetAtTime(0, ac.currentTime, .15); if (veil >= 1 && !leave.done) { leave.done = 1; location.href = leave.to; } }
    else if (mode === 'rise') {
      const z = ss(0, calm ? 2.5 : 5, mt); g.sun = real; g.d = 1 + Math.exp(mix(Math.log(.13), Math.log(home - 1), z)); veil = ss(.35, .14, g.d - 1); U.close.value = ss(.8, .2, g.d - 1); if (air) air.set(z, 0, 0, (1 - z) * .6);
      if (from.link) { const q = ss(2.6, 5.6, mt); from.link.to.value = q; const c = from.mid; g.lon = from.lon + near(c.lon - from.lon) * ss(2, 5.5, mt); g.lat = mix(from.lat, c.lat, ss(2, 5.5, mt)); if (mt > 2.7 && mt - dt <= 2.7 && air) air.draw(); }
      if (mt > (from.link ? 6.2 : 5)) { go('space'); idle = 0; $('spots').hidden = false; $('sky').style.opacity = 1; }
    }
    $('veil').style.opacity = veil;
    if (mode !== 'air' && !(mode === 'leave' && d.r)) { g.place(time, dt); if (!$('spots').hidden) markers(); }
  }
  const tmp = new T.Vector3(); function markers() { const W = innerWidth, H = innerHeight, rim = 1 / g.d; for (const k in spots) { const s = spots[k], c = s.v.dot(tmp.copy(g.cam.position).normalize()), on = ss(rim + .02, rim + .16, c); tmp.copy(s.v).project(g.cam); s.b.style.transform = `translate(${((tmp.x * .5 + .5) * W).toFixed(1)}px,${((.5 - tmp.y * .5) * H).toFixed(1)}px) scale(${(.55 + .45 * on).toFixed(3)})`; s.b.style.opacity = on.toFixed(2); s.b.style.pointerEvents = on > .4 ? 'auto' : 'none'; } }
  const draw = () => { gl.info.reset(); d.r && (mode === 'air' || mode === 'leave') ? gl.render(d.S, d.cam) : gl.render(g.S, g.cam); };

  // ---- sharpness gives way first, so it stays smooth
  const cap = Math.min(devicePixelRatio || 1, 1.75); let sc = cap, fc = 0, ft = 0, fn = 0, wait = 0;
  const size = () => { const W = innerWidth, H = innerHeight; gl.setPixelRatio(sc); gl.setSize(W, H, false); g.cam.aspect = d.cam.aspect = W / H; g.cam.updateProjectionMatrix(); d.cam.fov = W < H ? 72 : 56; d.cam.updateProjectionMatrix(); home = g.fit(); g.S.stars.material.uniforms.px.value = sc; }; addEventListener('resize', size); size(); g.d = home;
  let last = 0; function loop(n) { requestAnimationFrame(loop); const e = n - last; last = n; if (document.hidden || !$('true').hidden) return; const dt = Math.min(.05, e / 1000 || .016); fc++; tick(dt); draw(); if (e < 400) { ft += e; fn++; } if (ft > 700) { const f = fn / ft * 1000; if (Q.has('stats')) { $('st').hidden = false; $('st').textContent = `${Math.round(f)} frames a second, ${Math.round(sc / cap * 100)}% sharp, ${Math.round(gl.info.render.triangles / 1000)}k triangles, ${gl.info.render.calls} draw calls`; } if (time > 2) { if (f < 46 && sc > .6) { sc = Math.max(.6, sc * .86); wait = 8; size(); } else if (f > 57 && sc < cap && --wait < 0) { sc = Math.min(cap, sc * 1.08); wait = 8; size(); } } ft = fn = 0; } }

  // ---- begin above the visitor's own part of the world, as far as their clock can tell, or wherever they just came from
  const f = Q.get('from'), o = OUT[f]; g.lon = near(-new Date().getTimezoneOffset() / 4); g.lat = 16; { const q = near(sunNow().lon - g.lon); if (Math.abs(q) > 65) g.lon += Math.sign(q) * Math.min(25, Math.abs(q) - 65); } // if it is night at home, turn a little so some of the day shows
  await Promise.all([g.load(), d.load(), img('clouds.jpg').then(i => g.show(i), () => {})]); tell();
  if (o) { from = { lon: o.lon, lat: o.lat }; g.lon = o.lon; g.lat = o.lat; g.d = 1.13; if (g.links[f]) { const P = LINKS[f]; from.link = g.links[f]; from.link.to.value = 0; from.mid = { lon: (P[0][0] + P[P.length - 1][0]) / 2, lat: (P[0][1] + P[P.length - 1][1]) / 2 }; } touched = true; $('spots').hidden = true; $('sky').style.opacity = 0; veil = 1; go('rise'); $('load').style.background = '#eef4f8'; history.replaceState(null, '', location.pathname); }
  g.sun = sunNow(); tick(.001); draw(); $('load').style.opacity = 0; window.FX = { g, d, gl, sky, tick: (s, h = 1 / 60) => { for (; s > 0; s -= h) tick(h); }, draw, choose, PL, aim: (a, b) => { ux = a; uz = b; K.ArrowRight = a > 0; K.ArrowLeft = a < 0; K.ArrowUp = b < 0; K.ArrowDown = b > 0; }, get mode() { return mode; }, get live() { return live; }, get air() { return [ac, air]; }, set mode(m) { mode = m; } }; window.DONE = 1;
  if (!Q.has('still')) requestAnimationFrame(loop); sky(); setInterval(() => { tell(); if (!document.hidden && mode === 'space' && (!live || Date.now() - when > 11 * 6e4)) sky(); }, 120000);
})().catch(e => { console.error(e.stack || e); document.getElementById('load').textContent = 'The Earth didn’t load. Please try again.'; document.getElementById('load').style.opacity = 1; window.DONE = 2; });
