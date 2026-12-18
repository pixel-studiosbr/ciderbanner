// Options window: reachable from the title, the world map command window and the in-battle pause menu. Four pages
// (Audio / Gameplay / Display / Controls) in one the genre window: page list on the left with the glove, the page's rows on
// the right, a description plate and key chips underneath. Every change applies live and persists at once
// (src/ui/prefs.js, localStorage 'cinderbanner.options'). Keyboard: up/down choose, left/right change, Enter toggles or
// rebinds, Q/E (or Tab) turn the page, Esc steps back out and closes. Mouse: everything is clickable (right-click a
// key slot clears it), a click outside or the Close plaque closes, so the window never needs a keyboard.
import { h, win, esc, sfx, pushKeys, applyVolumes } from './kit.js';
import * as P from '../ui/prefs.js';

const PAGES = [
  { id: 'audio', label: "Áudio" }, { id: 'gameplay', label: "Jogabilidade" }, { id: 'display', label: "Tela" }, { id: 'controls', label: "Controles" },
];
const onOff = [{ id: true, label: "Ligado" }, { id: false, label: "Desligado" }];
function rowsFor(page) {
  if (page === 'audio') return [
    { id: 'music', label: "Música", kind: 'vol', desc: "Volume da trilha sonora em todas as telas." },
    { id: 'sfx', label: "Efeitos sonoros", kind: 'vol', desc: "Volume dos sons de batalha e menus." },
    { kind: 'reset', label: "Restaurar áudio padrão", page },
  ];
  if (page === 'gameplay') return [
    { id: 'fluid', label: 'Modo fluido', kind: 'toggle', list: onOff, desc: 'Entrada direta em batalha, equipe pronta, ações pelo tabuleiro e fim de turno automático. Desligue para recuperar as etapas manuais.' },
    { id: 'difficulty', label: "Dificuldade", kind: 'choice', list: P.DIFFICULTIES, desc: "História: inimigos 2 níveis abaixo e menos agressivos. Normal: equilíbrio original. Difícil: inimigos um nível acima e mais ousados. Vale a partir da próxima batalha." },
    { id: 'rewind', label: "Retroceder", kind: 'choice', list: P.REWINDS, desc: "Quantos turnos anteriores Retroceder (R) mantém. No modo História: sempre ilimitado." },
    { id: 'speed', label: "Velocidade da batalha", kind: 'choice', list: P.SPEEDS, desc: "Velocidade de caminhada, ataque e magia. F alterna x1 / x2 / x4 na batalha." },
    { id: 'text', label: "Velocidade das mensagens", kind: 'choice', list: P.TEXT_SPEEDS, desc: "Velocidade do texto da história e duração das mensagens de batalha." },
    { id: 'endPrompt', label: "Aviso de fim de turno", kind: 'toggle', list: onOff, desc: "Pergunta antes de encerrar um turno em que a unidade ainda pode agir." },
    { id: 'confirm', label: "Confirmar ações", kind: 'toggle', list: onOff, desc: "Pergunta \"Executar?\" após escolher o alvo, antes de usar a habilidade." },
    { id: 'wrap', label: "Cursor circular", kind: 'toggle', list: onOff, desc: "Ao passar da última linha do menu, retorna à primeira." },
    { id: 'quickBoard', label: 'Atalhos no tabuleiro', kind: 'toggle', list: onOff, desc: 'Clique em um destino ou inimigo para abrir a prévia de movimento ou ataque; confirme para executar.' },
    { id: 'autoFacing', label: 'Direção automática', kind: 'toggle', list: onOff, desc: 'Ao encerrar o turno, fica voltado para o inimigo mais próximo. Desligue para escolher manualmente.' },
    { id: 'cinematicCamera', label: 'Câmera cinematográfica', kind: 'toggle', list: onOff, desc: 'Desligada: câmera estável, sem zoom ou giro automático durante a mira e ataques. Ligada: recupera a câmera original. Reabra a batalha para aplicar.' },
    { id: 'autoRotate', label: "Rotação automática da câmera", kind: 'toggle', list: onOff, desc: "Gira a câmera durante habilidades se a câmera cinematográfica estiver ligada." },
    { kind: 'reset', label: "Restaurar jogabilidade padrão", page },
  ];
  if (page === 'display') return [
    { id: 'uiScale', label: "Escala da interface", kind: 'choice', list: P.UI_SCALES, desc: "Tamanho das janelas de batalha e diálogos. Auto: 100%, ou 150% em telas de 1700x950 ou maiores." },
    { id: 'textSize', label: "Tamanho do texto", kind: 'choice', list: P.TEXT_SIZES, desc: "Amplia os textos da história, dicas, números de dano e janelas de ajuda." },
    { id: 'shake', label: "Tremor de tela", kind: 'pct', desc: "Tremor da câmera com golpes fortes, nocautes e grandes magias. 0% desativa." },
    { id: 'flash', label: "Intensidade dos flashes", kind: 'choice', list: P.FLASHES, desc: "Flashes da tela, luz de magias e flashes de golpe nas unidades. Reduzido/Mínimo para sensibilidade à luz." },
    { id: 'palette', label: "Cores das equipes", kind: 'choice', list: Object.entries(P.PALETTES).map(([id, p]) => ({ id, label: p.label })), desc: null },
    { id: 'snesFilter', label: "Filtro de cores SNES", kind: 'toggle', list: onOff, desc: "Aplica paleta de 15 bits (32.768 cores), dither ordenado 4x4 e tons quentes clássicos de Super Nintendo." },
    { id: 'tiltShift', label: "Efeito maquete (Tilt-Shift)", kind: 'toggle', list: onOff, desc: "Desfoque sutil no topo e na base da tela para destacar o diorama central como uma maquete HD-2D." },
    { kind: 'reset', label: "Restaurar tela padrão", page },
  ];
  const out = [];
  const head = (label) => out.push({ kind: 'head', label });
  head("Menus e campo"); for (const a of P.ACTIONS.filter((x) => x.group === 'nav')) out.push({ kind: 'key', id: a.id, label: a.label });
  head('Menus'); for (const a of P.ACTIONS.filter((x) => x.group === 'menu')) out.push({ kind: 'key', id: a.id, label: a.label });
  head("Batalha"); for (const a of P.ACTIONS.filter((x) => x.group === 'battle')) out.push({ kind: 'key', id: a.id, label: a.label });
  out.push({ kind: 'reset', label: "Restaurar controles padrão", page });
  return out;
}
const pickable = (r) => r.kind !== 'head';
const kbd = (t) => `<kbd>${esc(t)}</kbd>`;

export function openOptions({ onSpeed, page: startPage } = {}) {
  return new Promise((res) => {
    const ov = h('div', 'k-overlay k-opt-ov'); const w = win("Opções", 'k-options'); ov.appendChild(w); (document.getElementById('shell') || document.body).appendChild(ov);
    const body = w.querySelector('.k-body');
    body.innerHTML = `<div class="op-grid"><div class="k-menu op-pages"></div><div class="op-pane"><div class="op-rows"></div><i class="op-more up"></i><i class="op-more dn"></i></div></div>
      <div class="op-desc"><span class="t"></span></div><div class="op-foot"><span class="op-keys"></span><button class="op-close" type="button">Fechar</button></div>`;
    const pagesEl = body.querySelector('.op-pages'), rowsEl = body.querySelector('.op-rows'), descEl = body.querySelector('.op-desc .t'), keysEl = body.querySelector('.op-keys');
    const moreUp = body.querySelector('.op-more.up'), moreDn = body.querySelector('.op-more.dn');
    let pg = Math.max(0, PAGES.findIndex((p) => p.id === startPage)); let pane = 'pages'; let rows = rowsFor(PAGES[pg].id);
    let sel = rows.findIndex(pickable); let slot = 0; let capture = null; let msg = null; let msgT = 0;
    const o = () => P.prefs();

    const say = (t, bad = false) => { msg = t ? { t, bad } : null; clearTimeout(msgT); if (t) msgT = setTimeout(() => { msg = null; paintDesc(); }, 2600); paintDesc(); };
    const paintDesc = () => {
      const r = rows[sel]; let t = '';
      if (capture) t = `Pressione uma tecla para ${P.ACTION[capture.id].label} (espaço ${capture.slot + 1}). Esc cancela, Delete limpa.`;
      else if (msg) t = msg.t;
      else if (pane === 'pages') t = { audio: "Volume de música e sons.", gameplay: "Velocidades, avisos e comportamento da câmera.", display: "Tamanho da interface, texto, movimento, flashes e cores para daltonismo.", controls: "Redefina as teclas de batalha e menu. Teclas em uso são trocadas entre comandos." }[PAGES[pg].id];
      else if (r?.kind === 'palette' || r?.id === 'palette') t = P.palette().desc;
      else if (r?.kind === 'key') t = `${P.ACTION[r.id].label}: Enter redefine o espaço selecionado; Delete ou clique direito limpa.`;
      else if (r?.kind === 'reset') t = "Restaure todas as opções desta página aos padrões originais.";
      else t = r?.desc || '';
      descEl.textContent = t; descEl.parentElement.classList.toggle('bad', !!(msg?.bad && !capture)); descEl.parentElement.classList.toggle('cap', !!capture);
      const L = (id) => kbd(P.keyLabel(id));
      keysEl.innerHTML = capture ? `${kbd('Esc')}Cancelar` : pane === 'pages'
        ? `${L('up')}${L('down')}Página ${L('ok')}Abrir ${L('back')}Fechar`
        : `${L('up')}${L('down')}Escolher ${L('left')}${L('right')}Alterar ${L('prev')}${L('next')}Página ${L('back')}Voltar`;
    };
    const paintPages = () => {
      pagesEl.innerHTML = PAGES.map((p, i) => `<div class="k-item${i === pg ? ' cur' : ''}${i === pg && pane === 'pages' ? ' sel' : ''}" data-i="${i}"><span class="l">${esc(p.label)}</span></div>`).join('');
      pagesEl.querySelectorAll('.k-item').forEach((el) => el.addEventListener('click', (e) => { e.stopPropagation(); const i = +el.dataset.i; if (capture) endCapture(); if (i !== pg) { setPage(i); sfx('cursor'); } pane = 'pages'; paint(); }));
    };
    const value = (r, i) => {
      const cur = o()[r.id];
      if (r.kind === 'vol') return `<span class="k-vol op-pips">${Array.from({ length: 10 }, (_, j) => `<i class="${j < cur ? 'on' : ''}" data-v="${j + 1}"></i>`).join('')}</span><b class="k-num">${cur}</b>`;
      if (r.kind === 'pct') return `<span class="k-vol op-pips">${Array.from({ length: 10 }, (_, j) => `<i class="${j < cur / 10 ? 'on' : ''}" data-v="${(j + 1) * 10}"></i>`).join('')}</span><b class="k-num op-pct">${cur}%</b>`;
      if (r.kind === 'choice') { const it = r.list.find((x) => String(x.id) === String(cur)) || r.list[0]; const k = r.list.indexOf(it);
        return `<span class="k-arrows${k > 0 ? '' : ' off'}" data-d="-1">&#9664;</span><b class="op-ch">${esc(it.label)}</b><span class="k-arrows${k < r.list.length - 1 ? '' : ' off'}" data-d="1">&#9654;</span>`; }
      if (r.kind === 'toggle') return r.list.map((x) => `<span class="op-tg${cur === x.id ? ' on' : ''}" data-t="${x.id}">${x.label}</span>`).join('');
      if (r.kind === 'key') return P.keysFor(r.id).map((t, j) => `<span class="op-key${i === sel && pane === 'rows' && j === slot ? ' at' : ''}${capture && capture.id === r.id && capture.slot === j ? ' cap' : ''}${t ? '' : ' none'}" data-s="${j}">${t ? esc(P.tokenLabel(t)) : '&mdash;'}</span>`).join('');
      return '';
    };
    const paintRows = () => {
      const st = rowsEl.scrollTop;
      rowsEl.className = `op-rows k-menu small p-${PAGES[pg].id}`;
      rowsEl.innerHTML = rows.map((r, i) => r.kind === 'head' ? `<div class="op-head">${esc(r.label)}</div>`
        : `<div class="k-item op-r ${r.kind}${i === sel && pane === 'rows' ? ' sel' : ''}${r.kind === 'key' && !P.isDefaultBinding(r.id) ? ' changed' : ''}" data-i="${i}"><span class="l">${esc(r.label)}</span><span class="v">${value(r, i)}</span></div>`).join('')
        + (PAGES[pg].id === 'display' ? swatches() : '');
      rowsEl.scrollTop = st;
      rowsEl.querySelectorAll('.op-r').forEach((el) => {
        const i = +el.dataset.i; const r = rows[i];
        el.addEventListener('mouseenter', () => { if (capture) return; if (sel !== i || pane !== 'rows') { sel = i; pane = 'rows'; sfx('cursor'); paint(); } });
        el.addEventListener('click', (e) => {
          e.stopPropagation(); if (capture && !(r.kind === 'key' && e.target.closest('.op-key'))) { endCapture(); paint(); return; }
          sel = i; pane = 'rows';
          const pip = e.target.closest('.op-pips i'); if (pip) { const v = +pip.dataset.v; const now = o()[r.id]; set({ [r.id]: r.kind === 'vol' && v === now ? 0 : r.kind === 'pct' && v === now ? 0 : v }); sfx('cursor'); return; }
          const ar = e.target.closest('.k-arrows'); if (ar) { adjust(+ar.dataset.d); return; }
          const tg = e.target.closest('.op-tg'); if (tg) { const v = tg.dataset.t === 'true'; if (o()[r.id] !== v) { set({ [r.id]: v }); sfx('cursor'); } return; }
          const ks = e.target.closest('.op-key'); if (ks) { slot = +ks.dataset.s; startCapture(r.id, slot); return; }
          if (r.kind === 'choice') { const rect = el.getBoundingClientRect(); adjust(e.clientX > rect.left + rect.width * 0.7 ? 1 : -1); return; }
          activate();
        });
        el.addEventListener('contextmenu', (e) => { const ks = e.target.closest('.op-key'); if (!ks || r.kind !== 'key') return; e.preventDefault(); e.stopPropagation(); sel = i; pane = 'rows'; slot = +ks.dataset.s; if (capture) endCapture(); clear(); });
      });
      const s = rowsEl.querySelector('.op-r.sel'); if (s) { const top = s.offsetTop, bot = top + s.offsetHeight; if (top < rowsEl.scrollTop + 4) rowsEl.scrollTop = top - 30; else if (bot > rowsEl.scrollTop + rowsEl.clientHeight - 4) rowsEl.scrollTop = bot - rowsEl.clientHeight + 8; }
      paintMore();
    };
    const paintMore = () => { moreUp.classList.toggle('on', rowsEl.scrollTop > 2); moreDn.classList.toggle('on', rowsEl.scrollTop + rowsEl.clientHeight < rowsEl.scrollHeight - 2); };
    rowsEl.addEventListener('scroll', paintMore);
    rowsEl.addEventListener('wheel', (e) => { e.stopPropagation(); }, { passive: true });
    const swatches = () => {
      const c = P.palette().css;
      const sw = (col, lab, cls = '') => `<span class="op-sw ${cls}"><i style="background:${col}"></i>${lab}</span>`;
      return `<div class="op-swatch"><div class="op-sw-row"><b>Unidades</b>${sw(c.a, "Aliado", 'team')}${sw(c.b, "Inimigo", 'team')}</div>
        <div class="op-sw-row"><b>Casas</b>${sw(c.mv, "Mover")}${sw(c.tg, "Alvo")}${sw('#' + P.palette().fields.area[0].toString(16).padStart(6, '0'), "Área")}${sw(c.th, "Ameaça")}${sw(c.st, "Alcance")}</div></div>`;
    };
    const paint = () => { paintPages(); paintRows(); paintDesc(); };
    const setPage = (i) => { pg = (i + PAGES.length) % PAGES.length; rows = rowsFor(PAGES[pg].id); sel = rows.findIndex(pickable); slot = 0; rowsEl.scrollTop = 0; msg = null; };
    const set = (patch) => { P.setPrefs(patch); if ('music' in patch || 'sfx' in patch) applyVolumes(P.prefs()); onSpeed?.(P.prefs()); paint(); };
    const adjust = (d) => {
      const r = rows[sel]; if (!r) return; const cur = o()[r.id];
      if (r.kind === 'vol') { const v = Math.max(0, Math.min(10, cur + d)); if (v === cur) return; set({ [r.id]: v }); }
      else if (r.kind === 'pct') { const v = Math.max(0, Math.min(100, cur + d * 10)); if (v === cur) return; set({ [r.id]: v }); }
      else if (r.kind === 'choice') { const k = r.list.findIndex((x) => String(x.id) === String(cur)); const n = Math.max(0, Math.min(r.list.length - 1, k + d)); if (n === k) { sfx('buzz'); return; } set({ [r.id]: r.list[n].id }); }
      else if (r.kind === 'toggle') { set({ [r.id]: !cur }); }
      else if (r.kind === 'key') { const n = Math.max(0, Math.min(P.SLOTS - 1, slot + d)); if (n === slot) return; slot = n; paint(); }
      else return;
      sfx('cursor');
    };
    const activate = () => {
      const r = rows[sel]; if (!r) return;
      if (r.kind === 'reset') { P.resetPrefs(r.page); applyVolumes(P.prefs()); onSpeed?.(P.prefs()); sfx('confirm'); say("Padrões restaurados."); paint(); return; }
      if (r.kind === 'key') { startCapture(r.id, slot); return; }
      if (r.kind === 'toggle') { adjust(1); return; }
      if (r.kind === 'choice') { const k = r.list.findIndex((x) => String(x.id) === String(o()[r.id])); set({ [r.id]: r.list[(k + 1) % r.list.length].id }); sfx('cursor'); return; }
      if (r.kind === 'vol' || r.kind === 'pct') adjust(1);
    };
    const startCapture = (id, s) => { capture = { id, slot: s }; P.setCapturing(true); sfx('confirm'); paint(); };
    const endCapture = () => { capture = null; P.setCapturing(false); };
    const clear = () => { const r = rows[sel]; if (r?.kind !== 'key') return; const x = P.clearKey(r.id, slot); if (x.msg) say(x.msg, !x.ok); sfx(x.ok ? 'cancel' : 'buzz'); paint(); };
    const move = (d) => {
      const n = rows.length; let i = sel;
      for (let step = 0; step < n; step++) { i += d; if (i < 0 || i >= n) { if (!P.prefs().wrap) return; i = (i + n) % n; } if (pickable(rows[i])) break; }
      if (i === sel) return; sel = i; sfx('cursor'); paint();
    };
    const close = () => { if (capture) endCapture(); clearTimeout(msgT); off(); ov.remove(); sfx('cancel'); res(P.prefs()); };
    const onKey = (k, e) => {
      if (capture) {
        const key = e?.key; if (!key) return true;
        if (key === 'Escape') { endCapture(); sfx('cancel'); paint(); return true; }
        if (key === 'Delete') { endCapture(); clear(); return true; }
        const tok = P.keyToken(e); const { id, slot: s } = capture; endCapture();
        const x = P.bindKey(id, s, tok); sfx(x.ok ? 'confirm' : 'buzz'); if (x.msg) say(x.msg, !x.ok); paint(); return true;
      }
      if (!k) { if (e?.key === 'Delete' && pane === 'rows' && rows[sel]?.kind === 'key') { clear(); return true; } return false; }
      if (k === 'prev' || k === 'next') { setPage(pg + (k === 'next' ? 1 : -1)); sfx('page'); paint(); return true; }
      if (pane === 'pages') {
        if (k === 'up' || k === 'down') { const d = k === 'up' ? -1 : 1; const n = pg + d; if ((n < 0 || n >= PAGES.length) && !P.prefs().wrap) return true; setPage(n); sfx('cursor'); paint(); }
        else if (k === 'ok' || k === 'right') { pane = 'rows'; sfx('confirm'); paint(); }
        else if (k === 'back') close();
        return true;
      }
      if (k === 'up') move(-1); else if (k === 'down') move(1);
      else if (k === 'left') { if (rows[sel]?.kind === 'key' && slot === 0) { pane = 'pages'; sfx('cancel'); paint(); } else adjust(-1); }
      else if (k === 'right') adjust(1);
      else if (k === 'ok') activate();
      else if (k === 'back') { pane = 'pages'; sfx('cancel'); paint(); }
      return true;
    };
    onKey.raw = true;   // capture needs every key (kit.handleKey passes unmapped keys to raw handlers)
    const off = pushKeys(onKey);
    body.querySelector('.op-close').addEventListener('click', (e) => { e.stopPropagation(); close(); });
    w.addEventListener('click', (e) => { if (capture && !e.target.closest('.op-key')) { endCapture(); paint(); } });
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.addEventListener('contextmenu', (e) => { if (e.target === ov) { e.preventDefault(); close(); } });
    paint();
  });
}
