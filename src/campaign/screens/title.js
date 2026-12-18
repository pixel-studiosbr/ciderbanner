import { openPixel } from '../../pixel/ui.js';
import { played } from '../../pixel/service.js';
// Title screen: painted dusk backdrop with a slow push-in and rising embers, the logo, and New Game / Continue / Options.
import titleImg from '../assets/title.jpg';
import { h, win, menu, dialog, sfx, setScene, esc } from '../kit.js';
import { loadSave, eraseSave, SAVE_SLOTS, activeSlot, setActiveSlot, slotSummary, exportSaveJSON, importSaveJSON } from '../save.js';
import { newGame } from '../campaign.js';
import { BATTLES, CHAPTER } from '../data.js';
import { openOptions } from '../options.js';
import { prefs } from '../../ui/prefs.js';
import { OPENING } from '../opening.js';

export async function show(el, _arg, { go }) {
  setScene('title');
  el.innerHTML = `<div class="t-bg" style="background-image:url(${titleImg})"></div><canvas class="t-embers"></canvas><div class="t-shade"></div>
    <div class="t-logo"><div class="t-of">Uma História de Southmarch</div><div class="t-name"><span class="b">Cinderbanner</span><span class="f">Cinderbanner</span></div>
    <div class="t-rule"><i></i><b></b><i></i></div><div class="t-sub">Capítulo ${CHAPTER.roman} &middot; ${esc(CHAPTER.name)}</div></div>
    <div class="k-hint t-hint"><kbd>&uarr;</kbd><kbd>&darr;</kbd>Selecionar<kbd>Enter</kbd>Confirmar</div>`;
  const stopEmbers = embers(el.querySelector('.t-embers'));
  const sv = loadSave();
  const w = win(null, 't-menu'); el.appendChild(w);
  let m = null;
  const build = () => {
    m?.destroy(); const slot = activeSlot(); const save = loadSave(slot);
    const done = save ? BATTLES.filter((b) => b.kind === 'story' && save.cleared[b.id]).length : 0;
    const story = BATTLES.filter((b) => b.kind === 'story').length;
    m = menu(w.querySelector('.k-body'), [
      { id: 'continue', label: "Continuar", enabled: !!save, right: save ? `Slot ${slot} · ${done}/${story}` : `Slot ${slot}` },
      { id: 'new', label: "Novo Jogo" },
      { id: 'slots', label: "Slots e Backup", right: `Slot ${slot}` },
      { id: 'options', label: "Opções" },
      { id: 'pixel-id', label: "Pixel ID" },
      { id: 'pixel-medals', label: "Pixel Medals" },
    ], { sel: save ? 0 : 1, onPick: pick });
  };
  const manageSlots = async () => {
    for (;;) {
      const cur = activeSlot();
      const rows = Array.from({ length: SAVE_SLOTS }, (_, i) => {
        const s = slotSummary(i + 1);
        const info = s.exists ? `Cap. ${s.chapter} · ${s.clearedCount} batalhas · ${s.florins} fl` : 'Vazio';
        return { id: `s${i + 1}`, label: `${i + 1 === cur ? '▶ ' : ''}Slot ${i + 1}`, right: info };
      });
      rows.push({ id: 'export', label: `Exportar Slot ${cur} (JSON)`, enabled: !!loadSave(cur) });
      rows.push({ id: 'import', label: `Importar JSON no Slot ${cur}` });
      rows.push({ id: 'erase', label: `Apagar Slot ${cur}`, enabled: !!loadSave(cur) });
      rows.push({ id: 'back', label: 'Voltar' });
      const ans = await dialog(`Slots e Backup (Ativo: Slot ${cur})`, 'Escolha um slot de campanha ou faça backup em arquivo JSON.', rows, { sel: cur - 1 });
      if (!ans || ans === 'back') return;
      if (ans.startsWith('s')) { setActiveSlot(+ans.slice(1)); continue; }
      if (ans === 'export') {
        const json = exportSaveJSON(cur);
        if (json) {
          const blob = new Blob([json], { type: 'application/json' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cinderbanner-slot${cur}.json`;
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          await dialog('Exportar Save', `Backup do Slot ${cur} baixado com sucesso.`, [{ id: 'ok', label: 'OK' }]);
        }
        continue;
      }
      if (ans === 'import') {
        const text = await new Promise((resolve) => {
          const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
          inp.onchange = () => { const f = inp.files?.[0]; if (!f) return resolve(null); const r = new FileReader(); r.onload = () => resolve(String(r.result || '')); r.onerror = () => resolve(null); r.readAsText(f); };
          inp.click();
        });
        if (text) {
          const res = importSaveJSON(text, cur);
          await dialog('Importar Save', res.ok ? `Save importado para o Slot ${cur}!` : res.error, [{ id: 'ok', label: 'OK' }]);
        }
        continue;
      }
      if (ans === 'erase') {
        const ok = await dialog(`Apagar Slot ${cur}`, `Apagar permanentemente o progresso do Slot ${cur}?`, [{ id: 'yes', label: 'Apagar' }, { id: 'no', label: 'Cancelar' }], { sel: 1 });
        if (ok === 'yes') eraseSave(cur);
      }
    }
  };
  const pick = async (it) => {
    if (it.id === 'continue') { played(); m.release(); return go('map'); }
    if (it.id === 'slots') { m.release(); await manageSlots(); return build(); }
    if (it.id === 'new') {
      if (loadSave()) {
        m.release();
        const r = await dialog("Novo Jogo", "Começar uma nova crônica? O progresso atual será substituído.", [{ id: 'yes', label: "Recomeçar" }, { id: 'no', label: "Cancelar" }], { sel: 1 });
        if (r !== 'yes') return build();
      }
      eraseSave(); played(); const s = newGame(); m.release();
      const first = BATTLES[0];
      return go('story', { battle: first.id, lines: OPENING, then: prefs().fluid ? 'depart' : 'formation', prologue: true, fullIntro: true, save: s });
    }
    if (it.id === 'pixel-id' || it.id === 'pixel-medals') { m.release(); await openPixel(it.id === 'pixel-id' ? 'id' : 'medals'); return build(); }
    if (it.id === 'options') { m.release(); await openOptions(); build(); }
  };
  build();
  void sv;
  return () => { stopEmbers(); m?.destroy(); };
}

// Drifting ember motes over the backdrop: cheap additive dots on a 2D canvas, half-res.
function embers(cv) {
  const g = cv.getContext('2d'); let W = 0, H = 0, raf = 0, last = performance.now();
  const fit = () => { W = cv.width = Math.ceil(innerWidth / 2); H = cv.height = Math.ceil(innerHeight / 2); };
  fit(); addEventListener('resize', fit);
  const P = Array.from({ length: 70 }, () => spawn(true));
  function spawn(any) { return { x: Math.random(), y: any ? Math.random() : 1.05, v: 0.012 + Math.random() * 0.03, s: 0.5 + Math.random() * 1.6, ph: Math.random() * 6.28, w: 0.3 + Math.random() * 0.8, life: 0.4 + Math.random() * 0.6 }; }
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.y -= p.v * dt; p.ph += dt * p.w * 2; p.x += Math.sin(p.ph) * 0.0006;
      if (p.y < -0.05) P[i] = spawn(false);
      const a = Math.max(0, Math.min(1, (1 - p.y) * 1.4)) * p.life * (0.6 + 0.4 * Math.sin(p.ph * 3));
      const x = p.x * W, y = p.y * H, r = p.s * 2.2;
      const grd = g.createRadialGradient(x, y, 0, x, y, r * 2.4); grd.addColorStop(0, `rgba(255,200,120,${a})`); grd.addColorStop(0.35, `rgba(255,120,40,${a * 0.55})`); grd.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = grd; g.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); };
}
