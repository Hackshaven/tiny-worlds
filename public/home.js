// Shared by every place: a way back up to space, and remembering where you have been. The memory stays on this device.
(() => {
  const me = document.currentScript, id = me.dataset.place, up = new URL('fall/?from=' + id, me.src).href, KEY = 'tiny-world';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const mark = (list, v) => { const m = read(), a = m[list] || (m[list] = []); if (!a.includes(v)) a.push(v); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  mark('seen', id);
  const globe = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="14" r="8"/><path d="M4.6 11.5h14.8M12 6c-3 2.5-3 13.5 0 16M12 6c3 2.5 3 13.5 0 16"/></svg>';
  const go = () => { const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;z-index:99;background:#eef4f8;opacity:0;transition:opacity .55s'; document.body.append(f); requestAnimationFrame(() => requestAnimationFrame(() => f.style.opacity = 1)); if (window.speechSynthesis) speechSynthesis.cancel(); setTimeout(() => location.href = up + (window.riseFrom ? window.riseFrom() : ''), 600); };
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const btn = (html, css) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.style.cssText = css; b.onclick = go; return b; };
  const top = document.getElementById('top'), end = document.getElementById('end'), card = document.getElementById('card');
  if (top) { const b = btn(globe, 'padding:0 11px;display:grid;place-items:center'); b.setAttribute('aria-label', 'Rise back to space'); top.prepend(b); }
  else if (card) card.append(btn(globe + '<span>Rise to space</span>', 'font:600 16px/1.2 Overpass,system-ui,sans-serif;display:inline-flex;align-items:center;gap:8px;margin:12px 8px 0 0;min-height:46px;padding:8px 16px;border:0;border-radius:10px;background:#0b3a4a;color:#fff;cursor:pointer'));
  // Reaching the end of a ride lights its link on the globe.
  if (end) new MutationObserver(() => { if (end.hidden) return; mark('links', id); const row = end.querySelector('div'); if (!row.querySelector('.rise')) { const b = btn('Rise to space', 'background:#b3401d'); b.className = 'rise'; row.prepend(b); for (const x of row.querySelectorAll('.go')) x.classList.remove('go'); const m = document.getElementById('more'); if (m && m !== b) m.style.background = '#0b3a4a'; } }).observe(end, { attributes: true, attributeFilter: ['hidden'] });
})();
