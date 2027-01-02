// Starting sound and keeping it alive, shared by the rides. Phones refuse sound until a finger lifts, mute web sound when the
// ring switch is on silent, and stop it after a call, a lock or a switch to another app. The button always says what is really happening.
// o: {button, ctx: () => the AudioContext or null, make: () => build the sound, drop: () => forget it, mute: m => silence or not}
(function (root) {
  root.SoundOn = function (o) {
    let want = true, ok = false, was = false, tried = 0, last = -1, seen = null; const b = o.button, now = () => performance.now();
    const label = () => { const t = !want ? 'Sound is off' : ok ? 'Sound is on' : 'Tap for sound'; if (b.textContent !== t) b.textContent = t; };
    // Without this, an iPhone on silent plays nothing at all. It is handed back when sound is turned off.
    const session = () => { try { if (navigator.audioSession) navigator.audioSession.type = want ? 'playback' : 'auto'; } catch (e) {} };
    const watch = () => { const c = o.ctx(); if (c && c !== seen) { seen = c; last = -1; c.addEventListener('statechange', () => { if (c !== seen) return; ok = c.state === 'running'; if (ok) tried = 0; label(); }); ok = c.state === 'running'; } return c; };
    const drop = c => { seen = null; ok = false; o.drop(); try { c.close(); } catch (e) {} };
    // real: this touch is one that phones accept as permission to play
    function wake(real) {
      if (!want) return null; session(); let c = o.ctx();
      if (c && !ok && real && tried && now() - tried > 1500) { drop(c); c = null; tried = 0; } // it would not restart, so build it again
      if (!c) o.make(); c = watch(); if (!c) return null; if (real && !ok && !tried) tried = now();
      if (c.state !== 'running') { const p = c.resume(); if (p) p.catch(() => {}); } label(); return c;
    }
    // Two soft notes, so you know it worked.
    function hello(c) { const go = () => { if (c !== seen || !want) return; [659, 988].forEach((f, i) => { const s = c.createOscillator(), g = c.createGain(), t = c.currentTime + .03 + i * .13; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0005, t + .5); s.connect(g).connect(c.destination); s.start(t); s.stop(t + .55); }); }; if (c.state === 'running') go(); else { const p = c.resume(); if (p) p.then(go, () => {}); } }
    addEventListener('pointerdown', e => { was = ok; wake(false); }, true);
    for (const n of ['pointerup', 'touchend', 'keydown']) addEventListener(n, e => { if (n === 'keydown') was = ok; wake(true); }, true);
    b.addEventListener('click', () => { if (want && was) { want = false; ok = false; o.mute(true); session(); label(); return; } want = true; o.mute(false); const c = wake(true); if (c) hello(c); was = true; });
    document.addEventListener('visibilitychange', () => { const c = o.ctx(); if (!c) return; const p = document.hidden ? c.suspend() : want ? c.resume() : null; if (p) p.catch(() => {}); });
    // A phone can claim to be playing while its clock stands still, so check the clock as well.
    setInterval(() => { const c = o.ctx(); if (!c || document.hidden) { last = -1; return; } const moved = last < 0 || c.currentTime > last; last = c.currentTime; ok = want && c.state === 'running' && moved; if (ok) tried = 0; else if (want && c.state === 'running' && !tried) tried = now() - 1000; label(); }, 1000);
    label(); return { get ok() { return ok; }, get want() { return want; } };
  };
})(this);
