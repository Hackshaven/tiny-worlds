// Shared by every place: a way back up to space, and remembering where you have been. The memory stays on this device.
(() => {
  const me = document.currentScript, id = me.dataset.place, up = new URL('fall/?from=' + id, me.src).href, KEY = 'tiny-world';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const mark = (list, v) => { const m = read(), a = m[list] || (m[list] = []); if (!a.includes(v)) a.push(v); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  mark('seen', id);
  const globe = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="14" r="8"/><path d="M4.6 11.5h14.8M12 6c-3 2.5-3 13.5 0 16M12 6c3 2.5 3 13.5 0 16"/></svg>';
  const leave = (to, c) => { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:99;background:' + c + ';opacity:0;transition:opacity .55s'; document.body.append(f); requestAnimationFrame(() => requestAnimationFrame(() => f.style.opacity = 1)); if (window.speechSynthesis) speechSynthesis.cancel(); setTimeout(() => location.href = to, 600); };
  const go = window.rise = () => leave(up + (window.riseFrom ? window.riseFrom() : ''), '#eef4f8');
  // You come out of the ring you went in by, with it right behind you. Places you walk around in have a ring of their own (ring.js),
  // and rides that carry you along have a button. The dust carries you across the ocean, so its end comes out in the Amazon.
  const OUT = { 'mauna-loa': '19.5,-155.6', amazon: '-4,-60', dust: '15.5,-24', eel: '33.325,-79.175', wall: '27.6,-81.3' };
  const walk = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="2"/><path d="M13 9l-2 6 4 2 1 5M11 15l-3 7M13 9l-4 2-1 4M13 9l3 3 3 1"/></svg>';
  const WALK = ['mauna-loa', 'amazon'], stepOut = window.stepOut = () => { const at = id === 'dust' && end && !end.hidden ? OUT.amazon : OUT[id]; leave(new URL('./?near=' + at + '&out', me.src).href, '#0b3a4a'); };
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const btn = (html, css, f = go) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.style.cssText = css; b.onclick = f; return b; };
  const top = document.getElementById('top'), end = document.getElementById('end'), card = document.getElementById('card');
  const big = 'font:600 14px/1.2 Overpass,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;margin:10px 0 0;min-height:46px;padding:8px 10px;border:0;border-radius:10px;background:#0b3a4a;color:#fff;cursor:pointer';
  if (top) { const add = (h, l, f) => { const b = btn(h, 'padding:0 11px;display:grid;place-items:center', f); b.setAttribute('aria-label', l); top.prepend(b); }; if (OUT[id]) add(walk, 'Step out into the world', stepOut); add(globe, 'Rise back to space', go); }
  else if (card) { const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px;white-space:nowrap'; card.append(row); row.append(btn(globe + '<span>Rise to space</span>', big)); if (OUT[id] && !WALK.includes(id)) row.append(btn(walk + '<span>Step out</span>', big, stepOut)); }
  // Reaching the end of a ride lights its link on the globe.
  if (end) new MutationObserver(() => { if (end.hidden) return; mark('links', id); const row = end.querySelector('div'); if (!row.querySelector('.rise')) { const b = btn('Rise to space', 'background:#b3401d'); b.className = 'rise'; row.prepend(b); for (const x of row.querySelectorAll('.go')) x.classList.remove('go'); const m = document.getElementById('more'); if (m && m !== b) m.style.background = '#0b3a4a'; } }).observe(end, { attributes: true, attributeFilter: ['hidden'] });
})();
