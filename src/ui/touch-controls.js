// Touch-only input, isolated from mouse/keyboard and from scrollable menus.
// A gesture can NEVER turn back into a tap after a second finger joins.
export function installTouch(player, canvas, tap, touchSeen) {
  canvas.style.touchAction = 'none';
  let g = null;
  const center = ts => ({ x: (ts[0].clientX + ts[1].clientX)/2, y: (ts[0].clientY + ts[1].clientY)/2, d: Math.hypot(ts[0].clientX-ts[1].clientX, ts[0].clientY-ts[1].clientY) });
  const blocked = () => window.__CAMPAIGN__?.paused || window.__CAMPAIGN__?.staging || player.ui.statusOpen || !!document.querySelector('.k-overlay, .pixel-dialog[open]');
  const reset = () => { g = null; };
  const opts = { passive: false };
  canvas.addEventListener('touchstart', e => {
    e.preventDefault(); touchSeen();
    if (blocked()) { reset(); return; }
    const t = e.touches[0]; if (!t) return;
    if (!g) g = { x: t.clientX, y: t.clientY, lx: t.clientX, ly: t.clientY, sum: 0, drag: false, multi: false, pair: null };
    if (e.touches.length >= 2) { g.multi = true; g.drag = true; g.pair = center(e.touches); }
  }, opts);
  canvas.addEventListener('touchmove', e => {
    e.preventDefault(); touchSeen(); if (!g || blocked()) return;
    const cam = player.camera;
    if (e.touches.length >= 2) {
      const p = center(e.touches), prev = g.pair; g.multi = true; g.drag = true; g.pair = p;
      if (prev && prev.d > 8 && p.d > 8) {
        cam.setZoom(cam.targetZoom * Math.max(.8, Math.min(1.25,p.d/prev.d)));
        const hh = (cam.cam.top - cam.cam.bottom) / (2 * cam.targetZoom);
        cam.pan?.(-(p.x-prev.x)*2*hh*cam.aspect/Math.max(1,canvas.clientWidth), (p.y-prev.y)*2*hh/Math.max(1,canvas.clientHeight));
      }
      return;
    }
    if (g.multi || !e.touches.length) return;
    const t = e.touches[0], dx = t.clientX-g.lx;
    if (Math.hypot(t.clientX-g.x,t.clientY-g.y) > 10) g.drag = true;
    if (g.drag) {
      g.sum += dx;
      const threshold = Math.max(40, Math.min(72,canvas.clientWidth*.11));
      const steps = Math.trunc(g.sum/threshold);
      if (steps) { cam.rotate(-steps); g.sum -= steps*threshold; }
    }
    g.lx=t.clientX; g.ly=t.clientY;
  }, opts);
  canvas.addEventListener('touchend', e => {
    e.preventDefault(); touchSeen(); if (!g) return;
    if (e.touches.length) { g.multi=true; g.drag=true; g.pair=null; return; }
    const t=e.changedTouches[0]; const a=g; reset();
    if (!a.drag && !a.multi && !blocked() && t && Math.hypot(t.clientX-a.x,t.clientY-a.y)<=10) tap(t);
  }, opts);
  canvas.addEventListener('touchcancel', e => { e.preventDefault(); touchSeen(); reset(); }, opts);
  window.addEventListener('blur', reset);
  // Only visible for touch users and only while a cancelable battle action is active.
  const bar = document.createElement('div'); bar.className='touch-battle-actions';
  const back=document.createElement('button'); back.type='button'; back.textContent='‹ Voltar';
  back.addEventListener('click', () => { if (!blocked()) player.cancel?.(); });
  bar.append(back); document.body.append(bar);
  player.camera.addTicker?.(() => { bar.hidden=!(player.cancel && (player.pick || player.ui.menuItems && !player.ui.menuItems.some(it=>it.id==='wait')) && !blocked()); });
  bar.hidden=true;
}
