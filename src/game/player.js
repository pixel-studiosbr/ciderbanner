import * as THREE from 'three';
import { pickMapTile } from '../world/tilepick.js';
import { screenToTile } from '../render/camera.js';
import { ABILITIES, CLASSES, STATUS, REACTIONS, SUPPORTS, MOVEMENTS, COUNTER_REACTIONS, effectTiles, targetTiles, computeEffect, hitChance, stat, abilityInfo, abilityCT, abilityRange, weaponRange, isRanged, isShaped, facingFrom } from './rules.js';
import { SKILLSET } from './data.js';
import { canBasicAttack, basicAttackField, basicAttackTargets, planBasicAttacks } from './attack-plan.js';
import { threatCount, strikeZone, decide as aiDecide } from './ai.js';
import { prefs } from '../ui/prefs.js';
import { installTouch } from '../ui/touch-controls.js';   // Options: end-turn prompt, confirm actions
// Remapped keys arrive here as the keys below: src/ui/prefs.js re-dispatches them before this listener runs.
// Human controller for team A, in the classic tactics command idiom:
//   Menu: Move (becomes "Undo Move" after walking, until you act) / Act / Wait / Status / Auto-battle.
//   Act:  Attack / <primary skillset> / <secondary skillset>, each skillset a submenu with MP, range and CT.
//   Aim:  red target field, orange effect footprint, forecast plate (damage or heal, hit %, KO, back/side, high ground,
//         charge time, counter risk) and the turn strip re-forecast so you see where you land and when a charge fires.
//   End:  every turn ends on a facing pick — four ground arrows, arrows/WASD or the mouse, Enter/click to confirm.
// Keys: arrows/WASD move menus and the tile cursor (screen-relative at every camera yaw) · Enter/Space confirm ·
//       Esc/Backspace/X/right-click cancel (at the top menu: undo the move) · Tab cycle targets · 1-9 pick a command ·
//       F battle speed x1/x2/x4 · Q/E rotate and T tilt are the camera's (src/main.js).
// Cursor keys are screen-relative: camera.screenToTile maps screen up/right/down/left to a tile delta at the
// camera's current yaw stop. It owns the 8-stop rounding (and the tie-break at the dimetric stops); never
// re-derive it here, or the cursor and the editor's picking disagree at half the stops.
// Footprint tag for both menus. abilityInfo reports a shaped ability's reach in `area` and names the shape in
// `shape`, so a plus/rank/file/ring/line stops printing as the single tile `ab.area` claims it is.
const foot = (i) => (i.area ? ` A${i.area}${i.shape ? ' ' + i.shape : ''}` : '');
const SPEEDS = [1, 1.5, 2, 4];
const ORD = (n) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;
const faceTo = (u, x, z) => { const dx = x - u.x, dz = z - u.z; if (!dx && !dz) return null; return Math.abs(dx) >= Math.abs(dz) ? (dx >= 0 ? 1 : 3) : (dz >= 0 ? 0 : 2); };
export class PlayerController {
  constructor(battle, ui, overlay, camera, canvas) {
    Object.assign(this, { battle, ui, overlay, camera, canvas }); this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(); this.hover = null; this.pick = null; this.cancel = null; this.cursor = null; this.busyTurn = null;
    const point = (e) => { const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return; this.mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); this.updateHover(); };
    // Coalesce mouse motion to one expensive board/forecast update per frame; clicks always use fresh coordinates.
    let pending = null, frame = 0;
    const clearPending = () => { if (frame) cancelAnimationFrame(frame); frame = 0; pending = null; };
    canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; pending = e; if (!frame) frame = requestAnimationFrame(() => { frame = 0; const q = pending; pending = null; if (q) point(q); }); });
    canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; clearPending(); this.hover = null; });
    const activate = (e) => {
      if (window.__CAMPAIGN__?.paused || window.__CAMPAIGN__?.staging || this.ui.statusOpen || document.querySelector('.k-overlay, .pixel-dialog[open]')) return;
      clearPending(); point(e);
      if (this.pick && this.hover) this.pick(this.hover);
      else if (!this.pick && this.confirmFn) this.confirmFn();
      else if (this.hover && this.ui.menuItems && this.quickBoard) this.quickBoard(this.hover);
    };
    let lastTouch = -Infinity;
    canvas.addEventListener('click', e => { if (performance.now() - lastTouch > 700 && e.pointerType !== 'touch') activate(e); });
    installTouch(this, canvas, e => { lastTouch = performance.now(); activate(e); }, () => { lastTouch = performance.now(); clearPending(); });
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); this.cancel?.(); });
    // Registered before src/main.js's own keydown (the controller is built first), so a confirm on Space during a
    // player turn can stop the same key from also toggling auto-battle there.
    window.addEventListener('keydown', (e) => this.onKey(e));
    // Hold Shift: enemy (and AI) turns run x4 while it is held; released, or the player's own turn starts, and the
    // speed returns to whatever it was (unless something else -- F, the Options screen -- changed it meanwhile).
    window.addEventListener('keyup', (e) => { if (e.key === 'Shift') this.fastForward(false); });
    window.addEventListener('blur', () => this.fastForward(false));
    this.lastCmd = new Map();   // per unit: the ability-menu row last confirmed (the genre keeps the cursor per unit)
    ui.setSpeed?.(battle.speed || 1);
  }
  onKey(e) {
    const k = e.key; const menuOpen = !!this.ui.menuItems;
    if (k === 'Shift') { if (!e.repeat) this.fastForward(true); return; }
    if ((k === 'v' || k === 'V') && !e.repeat) { this.toggleHeat(); return; }
    if ((k === 'f' || k === 'F') && !e.repeat) { this.fastForward(false); this.battle.speed = SPEEDS.find(v => v > this.battle.speed) || SPEEDS[0]; this.ui.setSpeed?.(this.battle.speed); this.ui.announce(`Velocidade da batalha ×${this.battle.speed}`); return; }
    if (k === 'Escape' || k === 'Backspace' || k === 'x' || k === 'X') { if (this.cancel) { e.preventDefault(); this.cancel(); } return; }
    if (k === 'Enter' || (k === ' ' && this.busyTurn)) {
      if (this.busyTurn) { e.preventDefault(); e.stopImmediatePropagation(); }
      if (menuOpen) { this.ui.menuConfirm(); return; } if (this.pick && this.cursor) { this.pick(this.cursor); return; } if (this.confirmFn) this.confirmFn(); return;
    }
    if (k === 'Tab' && this.pick && this.targets?.length) { // cycle the cursor through the valid targets
      e.preventDefault(); this.targetIdx = (this.targetIdx + (e.shiftKey ? -1 : 1) + this.targets.length) % this.targets.length;
      const t = this.targets[this.targetIdx]; this.moveCursor(t.x, t.z); return;
    }
    if (menuOpen && k >= '1' && k <= '9') { // number keys jump straight to a command
      const i = +k - 1; if (i < this.ui.menuItems.length) { e.preventDefault(); this.ui.menuMove(i - this.ui.menuSel); this.ui.menuConfirm(); } return;
    }
    const dir = k === 'ArrowUp' || k === 'w' || k === 'W' ? 0 : k === 'ArrowRight' || k === 'd' || k === 'D' ? 1 : k === 'ArrowDown' || k === 's' || k === 'S' ? 2 : k === 'ArrowLeft' || k === 'a' || k === 'A' ? 3 : -1;
    if (dir < 0) return;
    if (menuOpen) { if (dir === 0 || dir === 2) { e.preventDefault(); this.ui.menuMove(dir === 0 ? -1 : 1); } return; }
    if (this.pick || this.facingFn) {
      e.preventDefault(); const [dx, dz] = screenToTile(dir, this.camera.yawIndex);
      if (this.facingFn) { this.facingFn(dx === 1 ? 1 : dx === -1 ? 3 : dz === 1 ? 0 : 2); return; }
      const c = this.cursor || this.hover || { x: this.battle.active?.x ?? 0, z: this.battle.active?.z ?? 0 }; this.moveCursor(c.x + dx, c.z + dz);
    }
  }
  fastForward(on) {
    const b = this.battle;
    if (on) { if (this._ff || this.busyTurn || b.over) return; this._ff = { base: b.speed || 1 }; b.speed = this._ff.base * 4; this.ui.setSpeed?.(b.speed); return; }
    if (!this._ff) return; if (b.speed === this._ff.base * 4) b.speed = this._ff.base; this._ff = null; this.ui.setSpeed?.(b.speed);
  }
  // R15 wow #4: V toggles the threat heatmap: every tile any foe can walk to and strike next turn, by how many
  // (one foe: amber, two or more: red). Repainted at each of the player's decisions while it is on.
  toggleHeat(on = !this.heatOn) {
    this.heatOn = on; this.paintHeat();
    this.ui.announce(on ? "Mapa de ameaças ligado · V oculta" : "Mapa de ameaças desligado");
  }
  paintHeat() {
    const ov = this.overlay; if (!ov.setHeat) return;
    const E = this.battle.engine; const u = this.battle.active;
    if (!this.heatOn || !E || this.battle.over) { ov.setHeat(null); return; }
    const side = u && u.team === 'A' ? u : this.battle.units.find((o) => o.team === 'A' && !o.ko && !o.removed); if (!side) { ov.setHeat(null); return; }
    const n = new Map();
    for (const v of E.enemiesOf(side)) {
      if (v.ko || v.removed || v.statuses?.stop || v.statuses?.sleep) continue;
      let zn; try { zn = strikeZone(E, v); } catch (e) { continue; }
      const seen = new Set(); for (const t of [...(zn.walk || []), ...(zn.strike || [])]) { const k = `${t.x},${t.z}`; if (seen.has(k)) continue; seen.add(k); n.set(k, (n.get(k) || 0) + 1); }
    }
    ov.setHeat([...n].map(([k, c]) => { const [x, z] = k.split(',').map(Number); return { x, z, n: c }; }));
  }
  // End-Turn prompt (Options): only when the unit could still do something worth a turn: a usable ability with a
  // target in reach from here (or from a tile it may still walk to). The AI's own chooser answers that question.
  couldAct(u) {
    const E = this.battle.engine; if (u.acted || u.charging || !E.canAct(u)) return false;
    try { return !!aiDecide(u, E).ab; } catch (e) { return true; }
  }
  moveCursor(x, z) { const t = this.battle.map.at(x, z); if (!t || t.void || !Number.isFinite(t.h)) return; this.cursor = { x, z }; this.overlay.setCursor(x, z); this.onHover?.(this.cursor); }
  updateHover() {
    this.camera.cam.updateMatrixWorld();
    this.ray.setFromCamera(this.mouse, this.camera.cam);
    let tile = pickMapTile(this.battle.map, this.ray.ray.origin, this.ray.ray.direction);
    // During targeting, a click on the visible body of a valid unit should select its feet, not the tile behind its head.
    // Never do this during movement: a destination is always picked from the actual board surface.
    const bodyTargets = this.pickMode === 'target' ? this.validPick : ((this.battle.engine.teamTurns || prefs().fluid) && this.quickBoard && this.busyTurn && this.battle.engine.canAct(this.busyTurn) ? this.quickAttackSet : null);
    if (bodyTargets) {
      let nearest = Infinity;
      for (const u of this.battle.units) {
        if (u.removed || u.airborne || !bodyTargets.has(`${u.x},${u.z}`)) continue;
        const s = this.battle.spriteOf(u); if (!s?.mesh || !s.root.visible) continue;
        s.root.updateWorldMatrix(true, true);
        const f = s.meta.frames[s.frame]; if (!f) continue;
        for (const h of this.ray.intersectObject(s.mesh, false)) {
          if (!h.uv || h.distance >= nearest) continue;
          const px = h.uv.x * f.w, py = h.uv.y * f.h;
          const cw = s.meta.coreW || s.meta.bodyW || f.w * 0.6, ch = s.meta.coreH || s.meta.bodyH || f.h * 0.7;
          if (Math.abs(px - f.ax) > cw * 0.60 || py < f.ay || py > f.ay + ch * 1.05) continue;
          nearest = h.distance; tile = { x: u.x, z: u.z };
        }
      }
    }
    if (!tile) { this.hover = null; this.overlay.setCursor(null); return; }
    const { x, z } = tile;
    if (!this.hover || this.hover.x !== x || this.hover.z !== z || this.cursor?.x !== x || this.cursor?.z !== z) { this.hover = { x, z }; this.cursor = { x, z }; this.overlay.setCursor(x, z); this.onHover?.(this.hover); }
  }
  pickTile = (valid, mode = 'move') => new Promise((res) => {
    valid = valid.filter((t) => { const m = this.battle.map.at(t.x, t.z); return m && !m.void && Number.isFinite(m.h); });
    if (!valid.length) { res(null); return; }
    const ok = new Set(valid.map((t) => `${t.x},${t.z}`)); this.validPick = ok; this.pickMode = mode;
    // Tab cycles occupied tiles first (sorted nearest to active unit), then the rest
    const act = this.battle.active;
    const occupied = valid.filter((t) => this.unitAt(t.x, t.z));
    if (act && occupied.length > 1) {
      occupied.sort((a, b) => (Math.abs(a.x - act.x) + Math.abs(a.z - act.z)) - (Math.abs(b.x - act.x) + Math.abs(b.z - act.z)));
    }
    this.targets = occupied.length ? occupied : valid; this.targetIdx = this.targets.findIndex((t) => t.x === this.cursor?.x && t.z === this.cursor?.z);
    const done = (v) => { this.pick = null; this.cancel = null; this.targets = null; this.validPick = null; this.pickMode = null; res(v); };
    // R15 (review15 P12): a confirm outside the field used to be silently ignored. Buzz, flash, and say why.
    this.pick = (t) => { if (ok.has(`${t.x},${t.z}`)) done(t); else this.ui.refuse?.(valid.length ? "Fora do alcance: escolha uma casa dentro do campo." : "Nada ao alcance.", t); };
    this.cancel = () => done(null);
  });
  attackTargets(u) { return basicAttackTargets(this.battle.engine, u); }
  unitAt(x, z) { return this.battle.units.find((u) => !u.removed && !u.airborne && u.x === x && u.z === z); }
  // hover card for any unit under the cursor while no ability is being aimed
  showHoverCard(h) {
    const v = h ? this.unitAt(h.x, h.z) : null;
    if (v && v !== this.battle.active) this.ui.forecast({ target: v, ability: { name: `${CLASSES[v.cls].name} Nv ${v.lvl}${v.leader ? " · Líder" : ''}` }, hit: null, status: this.statusLine(v) });
    else this.ui.forecast(null);
  }
  statusLine(v) { const st = Object.keys(v.statuses).filter((s) => STATUS[s] && !STATUS[s].mod).map((s) => STATUS[s].name); return st.length ? st.slice(0, 3).join(', ') : null; }
  // opts: { mem: key under which the confirmed row is remembered and re-selected next time, title, onSel } (ui.menu)
  menu(items, back = true, opts = {}) {
    const { mem, ...o } = opts; if (mem && this.lastCmd.has(mem)) o.selId = this.lastCmd.get(mem);
    return new Promise((r) => { this.ui.nextMenuOpts = o; this.ui.menu(items, r, o); this.cancel = () => { this.cancel = null; this.ui.closeMenu(); r({ id: back === true ? 'back' : back }); }; })
      .then((c) => { this.cancel = null; if (mem && c.id !== 'back') this.lastCmd.set(mem, c.id); return c; });
  }
  // Turn-strip preview (Engine.forecast plan): where the acting unit's next turn falls under the choice on screen.
  // label: names the plan in a caption cell ("Wait" / "next 3rd") so the dashed slot is explained, not just drawn.
  previewStrip(plan, label = null) {
    const E = this.battle.engine; const list = E.forecast(8, plan);
    if(E.teamTurns){this.ui.setTurnOrder(list, {k:`Rodada ${E.phaseRound}`,v:E.phaseTeam==='A'?'Aliados':'Inimigos'});return;}
    // the caption counts turns until this unit's next one, looking further ahead than the 7 cells the strip shows
    let cap = null; if (label) { const long = E.forecast(24, plan); const i = long.findIndex((o) => o.next); cap = { k: label, v: i > 0 ? `${ORD(i)} +${long[i].tick}` : 'later' }; }
    this.ui.setTurnOrder(list, cap);
  }
  // CT reset of ending the turn after `cmd` from here: the genre's 0 / 20 / 40 (both / one / neither of move and act).
  resetIf(u, cmd) {
    const acted = u.acted || !!u.charging; const moved = u.moved;
    if (cmd === 'move') return (acted ? 0 : 20); if (cmd === 'act') return (moved ? 0 : 20);
    return moved && acted ? 0 : moved || acted ? 20 : 40;
  }
  waitReset(u) { const acted = u.acted || !!u.charging; return u.moved && acted ? 0 : u.moved || acted ? 20 : 40; }
  decided() { const E = this.battle.engine; return E.checkVictory().over; }
  // REWIND: the turn is waiting on the player (a menu, a tile pick, the facing arrows, the Status sheet), not on an
  // animation. Only then may a rewind abandon it.
  awaitingInput() { return !!(this.busyTurn && !this.battle.over && (this.ui.menuItems || this.pick || this.facingFn || this.confirmFn)); }
  // decide() races the turn against an abort: battle.requestRewind -> battle.abortInput -> the turn resolves as
  // { rewind: true }. Every input hook is dropped first, so the abandoned turn's pending prompt can never resolve later.
  async decide(u) {
    let abort = null; const aborted = new Promise((r) => { abort = r; });
    this.battle.abortInput = () => {
      if (!this.awaitingInput()) return false;
      this.pick = null; this.cancel = null; this.facingFn = null; this.confirmFn = null; this.targets = null; this.validPick = null; this.pickMode = null; this.quickBoard = null; this.onHover = null; this.cursor = null;
      this.ui.closeMenu(); this.ui.forecast(null); this.ui.announce(''); this.overlay.clear(); this.overlay.showFacing(0, 0, null); this.overlay.setCursor(null); this.overlay.setHeat?.(null);
      this.busyTurn = null; abort({ rewind: true }); return true;
    };
    try { return await Promise.race([this.decideTurn(u), aborted]); } finally { this.battle.abortInput = null; }
  }
  async decideTurn(u) {
    this.fastForward(false);
    const b = this.battle, E = b.engine; this.busyTurn = u; this.cursor = { x: u.x, z: u.z }; this.onHover = (h) => this.showHoverCard(h);
    let result = { done: true };
    if (u.auto) { // auto-battle unit: a short window to take control back (Esc / right-click), otherwise the AI plays it
      this.ui.announce(`${u.name}: batalha automática (Esc para assumir controle)`);
      const manual = await new Promise((res) => { const t = setTimeout(() => { this.cancel = null; res(false); }, 700 / (b.speed || 1)); this.cancel = () => { clearTimeout(t); this.cancel = null; res(true); }; });
      if (!manual) { this.busyTurn = null; this.onHover = null; return null; } u.auto = false; this.ui.announce(`${u.name}: manual`);
    }
    for (;;) {
      if (u.ko || this.decided()) break;
      this.overlay.clear(); this.overlay.showActive(u.x, u.z); this.overlay.showFacing(0, 0, null); if (this.heatOn) this.paintHeat();
      const canMove = E.canMove(u), canAct = E.canAct(u);
      if(E.teamTurns && !canMove && !canAct) break; const undo = u.moved && !u.acted && !u.charging && !!b.moveSnap;
      this.previewStrip({ reset: this.waitReset(u) });
      const reach = canMove ? E.reach(u) : null;
      const walkTiles = reach?.tiles || [];
      const canAttack = canBasicAttack(E, u);
      const attacks = canAttack ? planBasicAttacks(E, u, reach) : [];
      const direct = attacks.filter(t => !t.approach), advance = attacks.filter(t => t.approach);
      this.quickAttackSet = new Set(attacks.map(t => `${t.x},${t.z}`));
      const attackHint = !canAttack ? (u.acted ? 'Já agiu neste turno.' : u.statuses.disable ? 'Ação bloqueada por um estado.' : u.charging ? 'Preparando uma habilidade.' : 'Ataque indisponível neste momento.') :
        direct.length ? 'Escolha um inimigo em vermelho.' : advance.length ? 'Escolha um inimigo em laranja para avançar e atacar.' : 'Inimigos fora do alcance. Aproxime-se.';
      const skills = u.abilityList.filter((id) => id !== 'attack' && ABILITIES[id] && !ABILITIES[id].hidden && !ABILITIES[id].item);
      const consumables = u.abilityList.filter((id) => ABILITIES[id]?.item && !ABILITIES[id].hidden);
      const items = [
        undo ? { label: "Desfazer movimento", id: 'undo' } : { label: "Mover", id: 'move', enabled: canMove },
        { label: "Atacar", id: 'quickattack', enabled: canAttack, hint: attackHint },
        { label: "Habilidade", id: 'act', enabled: canAct && skills.some((id) => abilityInfo(u, id).usable) },
        { label: "Item", id: 'items', enabled: canAct && consumables.some((id) => abilityInfo(u, id).usable) },
        { label: "Esperar", id: 'wait' },
        { label: "Estado", id: 'status' }, { label: "Auto", id: 'auto' }
      ];
      // At the command menu, hovering another unit shows its card and, for an enemy, where it can walk next turn (red)
      // and the ring its weapon / skills reach beyond that (orange): together, every tile it can strike.
      const paintFluid = () => {
        if (!(this.battle.engine.teamTurns || prefs().fluid)) return;
        if (canMove) this.overlay.showMove(walkTiles);
        if (direct.length) this.overlay.showTarget(direct);
        if (advance.length) this.overlay.showArea(advance);
      };
      if ((this.battle.engine.teamTurns || prefs().fluid)) {
        paintFluid();
        this.ui.announce(advance.length ? 'Vermelho: atacar · Laranja: avançar e atacar' :
          direct.length ? 'Azul: mover · Vermelho: atacar' :
          canAttack && canMove ? 'Azul: mover · Aproxime-se do inimigo' : 'Escolha um comando');
      }
      this.onHover = (h) => {
        this.showHoverCard(h);
        this.overlay.clear(); this.overlay.showActive(u.x, u.z);
        const v = h && this.unitAt(h.x, h.z);
        if (v && !v.ko && E.teamOf(v) !== E.teamOf(u)) {
          const zn = strikeZone(E, v); this.overlay.showThreat(zn.walk, zn.strike);
        } else {
          paintFluid();
        }
      };
      // the CT strip follows the highlighted command: Move / Act / Wait each show where this unit's next turn lands
      const onSel = (it) => { if (it?.id === 'quickattack') this.ui.announce('Atacar · ' + attackHint); if ((this.battle.engine.teamTurns || prefs().fluid)) return; const id = it?.id === 'undo' ? 'wait' : it?.id; const action = id === 'quickattack' || id === 'items' ? 'act' : id; const lab = id === 'quickattack' ? 'Atacar' : id === 'move' ? 'Mover' : id === 'act' ? 'Habilidade' : id === 'items' ? 'Item' : 'Esperar'; this.previewStrip({ reset: this.resetIf(u, action === 'move' || action === 'act' ? action : 'wait') }, lab); };
      // Board shortcuts open a preview, never commit a move/attack on the first click.
      let shortcut = null;
      this.quickBoard = (h) => {
        if (!((this.battle.engine.teamTurns || prefs().fluid) || prefs().quickBoard) || this.ui.statusOpen) return;
        const v = this.unitAt(h.x, h.z);
        const attack = v && E.teamOf(v) !== E.teamOf(u) && attacks.some((t) => t.x === h.x && t.z === h.z);
        const move = !v && canMove && walkTiles.some((t) => t.x === h.x && t.z === h.z);
        const cmd = attack ? 'quickattack' : move ? 'move' : null;
        if (!cmd) return;
        const i = this.ui.menuItems?.findIndex((it) => it.id === cmd && it.enabled !== false) ?? -1;
        if (i < 0) return;
        shortcut = { x: h.x, z: h.z }; this.ui.menuMove(i - this.ui.menuSel); this.ui.menuConfirm();
      };
      const choice = await this.menu(items, undo ? 'undo' : 'back', { onSel, commands: true }); this.quickBoard = null; this.ui.announce(''); this.onHover = (h) => this.showHoverCard(h);
      if (choice.id === 'back') continue;
      if (choice.id === 'undo') { if (b.undoMove(u)) { this.cursor = { x: u.x, z: u.z }; this.ui.announce("Movimento desfeito"); } continue; }
      if (choice.id === 'auto') { u.auto = true; this.ui.announce(`${u.name}: batalha automática`); result = null; break; } // hand this and future turns to the AI (toggle with the same command later)
      if (choice.id === 'status') { await this.statusView(u); continue; }
      if (choice.id === 'wait') {
        // Ending a turn that could still act is usually a slip of the Enter key: ask once (the genre's "Is this OK?").
        if (!(this.battle.engine.teamTurns || prefs().fluid) && prefs().endPrompt && this.couldAct(u)) {   // Options > Gameplay > End-Turn Prompt (R15: not when nothing was in reach)
          this.ui.announce(`${u.name} ainda não agiu · encerrar o turno mesmo assim?`);
          const c = await this.menu([{ label: "Encerrar turno", id: 'endyes' }, { label: "Manter turno", id: 'endno' }], 'endno', { title: "Não agiu" }); this.ui.announce('');
          if (c.id !== 'endyes') continue;
        }
        const f = await this.pickFacing(u, true); if (f == null) continue; result = { done: true, facing: f }; break;
      }
      if (choice.id === 'move') {
        const reach = E.reach(u); this.overlay.showMove(reach.tiles); this.ui.announce("Mover · escolha uma casa");
        // QA r12 #18: a hand-played opening walked into the enemy's reach with nothing to hit (the AI prices exactly that).
        // The destination card now says how many foes could strike the tile next turn, before the player commits.
        this.onHover = (h) => { this.showHoverCard(h); this.overlay.clear(); this.overlay.showMove(reach.tiles); this.overlay.showActive(u.x, u.z);
          const inReach = reach.tiles.some((t) => t.x === h.x && t.z === h.z) || (h.x === u.x && h.z === u.z);
          if (inReach) { const p = reach.path(h.x, h.z); if (p && !reach.teleport) this.overlay.showArea(p.map(([x, z]) => ({ x, z }))); }
          const occ = this.unitAt(h.x, h.z); if (inReach && (!occ || occ === u)) { let n = 0; try { n = threatCount(E, u, h.x, h.z); } catch (e) { /* preview only */ } this.ui.forecast({ target: u, ability: { name: "Mover para cá" }, hit: null, danger: n }); } };
        if (shortcut) this.moveCursor(shortcut.x, shortcut.z);
        const t = (this.battle.engine.teamTurns || prefs().fluid) && shortcut && reach.tiles.some(t => t.x === shortcut.x && t.z === shortcut.z) ? shortcut : await this.pickTile(reach.tiles); this.onHover = (h) => this.showHoverCard(h); this.ui.forecast(null); this.overlay.clear(); this.ui.announce('');
        if (t) { await b.moveTo(u, t); this.cursor = { x: u.x, z: u.z }; this.camera.followIfOutside(b.worldPos(u.x, u.z, 0.6)); }
        if (u.moved && (u.acted || u.charging || !E.canAct(u))) { const f = await this.pickFacing(u, false); result = { done: true, facing: f }; break; }
        continue;
      }
      if (choice.id === 'act' || choice.id === 'quickattack' || choice.id === 'items') {
        const acted = choice.id === 'quickattack' ? await this.quickAttack(u, shortcut) : choice.id === 'items' ? await this.itemMenu(u, consumables) : await this.actMenu(u);
        if (this.decided() || u.ko) break;
        if (acted && (u.moved || !E.canMove(u))) { const f = await this.pickFacing(u, false); result = { done: true, facing: f }; break; }
        continue;
      }
    }
    this.onHover = null; this.ui.forecast(null); this.overlay.clear(); this.overlay.showFacing(0, 0, null); this.overlay.setCursor(null); this.cursor = null; this.busyTurn = null;
    if (this.heatOn) this.overlay.setHeat?.(null);   // the map is a planning aid: it is off the field while the others move
    return result;
  }
  // One attack command for close targets and enemies reachable with this turn's
  // remaining move. An approach always requires explicit confirmation.
  async quickAttack(u, initial = null) {
    const b = this.battle, E = b.engine, ab = ABILITIES.attack, ov = this.overlay;
    if (!canBasicAttack(E, u)) { this.ui.refuse?.('A ação deste turno não está disponível.'); return false; }
    const reach = E.canMove(u) ? E.reach(u) : null;
    const plans = planBasicAttacks(E, u, reach);
    const cleanup = () => {
      this.onHover = h => this.showHoverCard(h); this.ui.forecast(null);
      ov.clear(); ov.showActive(u.x, u.z); this.ui.announce('');
    };
    const range = abilityRange(u, ab);
    if (!plans.length) {
      // Do not hide/disable the command simply because the board is large.
      // Let the player inspect weapon range or move closer without spending an action.
      ov.clear(); ov.showActive(u.x, u.z);
      if (reach?.tiles.length) {
        ov.showMove(reach.tiles);
        this.ui.announce(`Atacar · Inimigos fora do alcance (${range}). Escolha uma casa azul para se aproximar.`);
        this.onHover = h => {
          ov.clear(); ov.showActive(u.x, u.z); ov.showMove(reach.tiles);
          const path = reach.path(h.x, h.z);
          if (path && !reach.teleport) ov.showArea(path.map(([x,z]) => ({x,z})));
          this.showHoverCard(h);
        };
        const t = await this.pickTile(reach.tiles, 'move');
        cleanup();
        if (t && E.canMove(u) && E.reach(u).path(t.x,t.z)) {
          await b.moveTo(u,t); this.cursor = { x:u.x, z:u.z };
          this.camera.followIfOutside(b.worldPos(u.x,u.z,.6));
        }
      } else {
        ov.showTarget(basicAttackField(E, u));
        this.ui.announce(`Atacar · Nenhum inimigo no alcance da arma (${range}).`);
        await this.menu([{label:'Voltar',id:'back'}], 'back', {title:'Fora de alcance'});
        cleanup();
      }
      return false;
    }
    const byHp = (p, q) => {
      const vp = E.units.find(o => o.id === p.targetId), vq = E.units.find(o => o.id === q.targetId);
      return (vp?.hp ?? 1e9) - (vq?.hp ?? 1e9);
    };
    const direct = plans.filter(p => !p.approach).sort(byHp), advance = plans.filter(p => p.approach).sort(byHp);
    const at = h => h && plans.find(p => p.x === h.x && p.z === h.z);
    const paint = h => {
      ov.clear(); ov.showActive(u.x,u.z);
      if (direct.length) ov.showTarget(direct);
      if (advance.length) ov.showArea(advance);
      const p = at(h);
      if (!p) { this.showHoverCard(h); return; }
      const v = E.units.find(o => o.id === p.targetId);
      if (!v) { this.ui.forecast(null); return; }
      if (p.approach && reach) {
        const path = reach.path(p.from.x,p.from.z);
        ov.showMove(path?.length ? path.map(([x,z])=>({x,z})) : [p.from]);
      }
      const actor = p.approach ? {...u, ...p.from, moved:true, movedTiles:p.from.d} : u;
      const info = this.forecastFor(actor,v,ab,null,{units:b.units},1,0);
      if (p.approach) {
        info.ability = {...ab,name:'Avançar e atacar'};
      }
      this.ui.forecast(info);
    };
    this.onHover = paint;
    this.ui.announce(advance.length ? 'Atacar · Vermelho: atacar agora. Laranja: avançar e atacar.' : `Atacar · Alcance ${range}. Escolha um inimigo em vermelho.`);
    this.previewStrip({ reset: u.moved || advance.length ? 0 : 20 });
    const first = at(initial) || direct[0] || advance[0];
    this.moveCursor(first.x,first.z); paint(first);
    const fast = E.teamTurns || prefs().fluid;
    const target = fast && at(initial) ? initial : await this.pickTile(plans,'target');
    const plan = at(target);
    if (!plan) { cleanup(); return false; }
    // Choosing an out-of-range foe does NOT commit movement or attack until
    // the player sees where the unit will stand and confirms.
    if (plan.approach || (!fast && prefs().confirm)) {
      paint(plan); this.onHover = null;
      this.ui.announce(plan.approach ? `Avançar e atacar · ${plan.from.d} casa(s) de movimento. Confirmar?` : 'Atacar · Executar golpe?');
      const choice = await this.menu([{label:plan.approach?'Avançar e atacar':'Executar',id:'exec'},{label:'Cancelar',id:'no'}],'no',{title:plan.approach?'Avançar e atacar':'Atacar'});
      if (choice.id !== 'exec') { cleanup(); return false; }
    }
    cleanup();
    if (plan.approach) {
      // Validate the chosen destination again: no free moves or teleports.
      if (!E.canMove(u) || !E.reach(u).path(plan.from.x,plan.from.z)) {
        this.ui.refuse?.('O caminho não está mais disponível.'); return false;
      }
      const moved = await b.moveTo(u,plan.from);
      if (!moved) return false;
      this.cursor = {x:u.x,z:u.z}; this.camera.followIfOutside(b.worldPos(u.x,u.z,.6));
    }
    // Movement effects can change a target. Never spend the action on an empty
    // tile or a different unit; recalculate actual weapon range after moving.
    const foe = E.units.find(o => o.id === plan.targetId);
    if (!canBasicAttack(E,u) || !foe || foe.ko || foe.removed || foe.airborne || foe.statuses.vanish ||
        E.teamOf(foe) === E.teamOf(u) || foe.x !== plan.x || foe.z !== plan.z ||
        !basicAttackTargets(E,u).some(t => t.x === plan.x && t.z === plan.z)) {
      this.ui.refuse?.('O inimigo não está mais ao alcance.'); return false;
    }
    await b.useAbility(u,'attack',{x:plan.x,z:plan.z});
    this.cursor = {x:u.x,z:u.z};
    return !!u.acted;
  }
  // Skills and consumables are separate commands. Both use the original targeting and action economy.
  async itemMenu(u, list) {
    return this.abilityMenu(u, list, 'Item', 'items');
  }
  async abilityMenu(u, list, title, key) {
    const E = this.battle.engine;
    if (!list.length) return false;
    for (;;) {
      if (!E.canAct(u) || E.checkVictory().over) return false;
      const rows = list.map((id) => {
        const i = abilityInfo(u, id);
        return { label: i.name, id, mp: i.mp || null, quantity: i.item, enabled: i.usable, info: i };
      });
      if (!rows.some((it) => it.enabled)) return false;
      const onSel = (it) => { const ab = ABILITIES[it?.id]; if (!ab) return; const ct = E.teamTurns ? 0 : abilityCT(u, ab); this.previewStrip({ reset: u.moved || E.canMove(u) ? 0 : 20, charge: ct || null }, ct ? `CT ${ct}` : title); };
      const a = await this.menu([...rows, { label: 'Voltar', id: 'back' }], true, { title, mem: `${u.id}|${key}`, onSel });
      if (a.id === 'back') return false;
      if (await this.aim(u, a.id)) return true;
    }
  }
  async actMenu(u) {
    const sec = new Set(u.secondaryList || []);
    const list = u.abilityList.filter((id) => id !== 'attack' && ABILITIES[id] && !ABILITIES[id].hidden && !ABILITIES[id].item);
    // All equipped skills in one window; primary first, then secondary. No extra submenu.
    const sorted = [...list.filter((id) => !sec.has(id)), ...list.filter((id) => sec.has(id))];
    return this.abilityMenu(u, sorted, 'Habilidade', 'skills');
  }
  // Target an ability: red field, footprint, forecast, strip preview. Returns true once it was used.
  async aim(u, id, initial = null) {
    const b = this.battle, E = b.engine; const ab = ABILITIES[id];
    let tiles = (id === 'attack' ? this.attackTargets(u) : targetTiles(u, b.map, ab)).filter((t) => { const m = b.map.at(t.x, t.z); return m && !m.void; });
    // Dual-target (Swap / Clock Swap / Soul Trade): both picks must hold a live unit on the right
    // side, so the candidate list is unit-filtered up front and the second pick reuses it.
    if (ab.dual) { const team = E.teamOf(u); tiles = tiles.filter((s) => { const o = this.unitAt(s.x, s.z); return o && !o.ko && ((ab.dualTeam === "aliados") === (E.teamOf(o) === team)); }); }
    if(E.teamTurns && id !== 'attack' && !ab.dual && !ab.self && !ab.area && !isShaped(ab) && ['phys','mag','heal','buff','debuff','raise'].includes(ab.kind)){const valid=tiles.filter(t=>E.victims(u,ab,t).length);tiles=valid;}
    if (!tiles.length) { this.ui.refuse?.('Nenhum alvo válido ao alcance.'); return false; }
    this.overlay.clear(); this.overlay.showActive(u.x, u.z); this.overlay.showTarget(tiles);
    const info = abilityInfo(u, id); const ct = E.teamTurns ? 0 : abilityCT(u, ab);
    this.ui.announce(`${info.name} · R${info.range}${foot(info)}${ct ? ' CT' + ct : ''}${info.desc ? ' · ' + info.desc : ''}`);
    // Strip preview: acting now, the unit restarts at 0 if it has moved or still can, else 20; a charge is queued.
    this.previewStrip({ reset: u.moved || E.canMove(u) ? 0 : 20, charge: ct || null });
    // Aim from the unit's own tile: put the cursor on the nearest valid occupied target so the forecast is up at once.
    const occ = tiles.filter((t) => { const o = this.unitAt(t.x, t.z); return o && o !== u && !o.ko; });
    if (occ.length && !ab.self) { const pref = occ.filter((t) => { const o = this.unitAt(t.x, t.z); return (E.teamOf(o) === E.teamOf(u)) === !!(ab.ally || ab.kind === 'heal' || ab.kind === 'buff' || ab.kind === 'raise'); });
      const pool = pref.length ? pref : ab.kind === 'phys' || ab.kind === 'mag' || ab.kind === 'debuff' ? [{ x: u.x, z: u.z }] : occ; pool.sort((p, q) => (Math.abs(p.x - u.x) + Math.abs(p.z - u.z)) - (Math.abs(q.x - u.x) + Math.abs(q.z - u.z))); this.cursor = { ...pool[0] }; this.overlay.setCursor(pool[0].x, pool[0].z); }
    else if (tiles.length === 1) { this.cursor = { ...tiles[0] }; this.overlay.setCursor(tiles[0].x, tiles[0].z); }
    this.onHover = (h) => {
      this.overlay.clear(); this.overlay.showActive(u.x, u.z); this.overlay.showTarget(tiles);
      if (!tiles.some((t) => t.x === h.x && t.z === h.z)) { this.showHoverCard(h); return; }
      // The card has to be built from the SAME ctx Engine.resolve builds, or it quotes a number the engine was
      // never going to apply: victims() only walks a chain when it is handed a `hops` map, and computeEffect's
      // Pack Tactics / Duelist branch is gated on ctx.units.
      const hops = ab.chain ? new Map() : null;
      const base = ab.falloff ? { units: b.units, anchor: h } : { units: b.units };
      const vs = E.victims(u, ab, h, base, hops);
      const area = effectTiles(u, h, ab, b.map).concat(hops ? [...hops.keys()].map((o) => ({ x: o.x, z: o.z })) : []);
      if (area.length > 1 || isShaped(ab)) this.overlay.showArea(area);
      const v = vs.find((o) => o.x === h.x && o.z === h.z) || vs[0];
      if (v) this.ui.forecast(this.forecastFor(u, v, ab, hops, base, vs.length, ct));
      else this.ui.forecast({ target: u, ability: ab, hit: null, ct, status: "Sem alvo" });
    };
    if (initial && tiles.some((t) => t.x === initial.x && t.z === initial.z)) this.moveCursor(initial.x, initial.z);
    else if (!tiles.some((t) => t.x === this.cursor?.x && t.z === this.cursor?.z)) this.moveCursor(tiles[0].x, tiles[0].z);
    else if (this.cursor) this.onHover(this.cursor);
    const aimHover = this.onHover;
    const t = (this.battle.engine.teamTurns || prefs().fluid) && id === 'attack' && initial && tiles.some(t => t.x === initial.x && t.z === initial.z) ? initial : await this.pickTile(tiles, 'target'); this.onHover = (h) => this.showHoverCard(h); this.ui.forecast(null); this.overlay.clear(); this.overlay.showActive(u.x, u.z); this.ui.announce('');
    if (!t) return false;
    let tgt = t;
    if (ab.dual) { // second pick: the same side-filtered list, minus the first body
      const seconds = tiles.filter((s) => s.x !== t.x || s.z !== t.z);
      if (!seconds.length) return false;   // alone on the board: the card has no legal pair and is simply not cast
      this.ui.announce(`${info.name} · escolha uma segunda unidade`); this.overlay.showTarget(seconds); this.onHover = null;
      tgt = await this.pickTile(seconds, 'target');
      this.onHover = (h) => this.showHoverCard(h);
      if (!tgt) { this.ui.announce(''); this.overlay.clear(); this.overlay.showActive(u.x, u.z); return false; }
      tgt = { x: t.x, z: t.z, second: { x: tgt.x, z: tgt.z } };
    }
    // Options > Gameplay > Confirm Actions: the genre's "Execute?" with the field, footprint and forecast still on screen.
    if (!(this.battle.engine.teamTurns || prefs().fluid) && prefs().confirm) {
      this.cursor = { x: t.x, z: t.z }; this.overlay.setCursor(t.x, t.z); aimHover(t); const keepHover = this.onHover; this.onHover = null;
      this.ui.announce(`${info.name} · executar?`);
      const c = await this.menu([{ label: "Executar", id: 'exec' }, { label: "Cancelar", id: 'no' }], 'no', { title: info.name });
      this.onHover = keepHover; this.ui.announce(''); this.ui.forecast(null); this.overlay.clear(); this.overlay.showActive(u.x, u.z);
      if (c.id !== 'exec') { this.cursor = { x: u.x, z: u.z }; return false; }
    }
    await b.useAbility(u, id, tgt); this.cursor = { x: u.x, z: u.z };
    return true;
  }
  forecastFor(u, v, ab, hops, base, nVictims, ct) {
    const E = this.battle.engine; const hop = hops && hops.get(v);
    const eff = computeEffect(u, v, ab, this.battle.map, hop ? { ...base, chainMul: Math.pow(ab.chain.falloff, hop) } : base);
    const hit = hitChance(u, v, ab, this.battle.map); const foe = E.teamOf(v) !== E.teamOf(u);
    const harmful = ab.kind === 'phys' || ab.kind === 'mag';
    const out = { target: v, dmg: eff.absorb ? 0 : eff.dmg, heal: eff.heal || (eff.absorb ? eff.heal : 0), hit, ability: ab, victims: nVictims, ct };
    if (harmful && foe) {
      out.ko = eff.dmg >= v.hp && !eff.absorb; if (eff.absorb) out.status = "Absorveu!"; else if (eff.elemMul > 1) out.status = "Fraqueza!"; else if (eff.elemMul === 0) out.status = "Imune"; out.side = ab.kind === 'phys' ? eff.side : null; out.height = eff.height;
      // Counter risk: the victim's reaction fires at BRV% if it is a counter-type answer to this kind of blow, the
      // victim survives, and the attacker stands in its reach.
      const melee = ab.kind === 'phys' && !isRanged(u, ab) && !isShaped(ab) && !(ab.area > 0);
      const r = v.reaction; const d = Math.abs(u.x - v.x) + Math.abs(u.z - v.z);
      const can = !out.ko && !v.charging && !Object.keys(v.statuses).some((s) => STATUS[s]?.noReact) && COUNTER_REACTIONS.has(r) && (
        ((r === 'counter') && ab.kind === 'phys' && d <= abilityRange(v, ABILITIES.counter_hit)) || (r === 'counter_tackle' && melee) || (r === 'riposte' && melee) ||
        (r === 'return_fire' && ab.kind === 'phys' && isRanged(u, ab) && d <= abilityRange(v, ABILITIES.return_shot)) || (r === 'magic_counter' && ab.kind === 'mag') || r === 'tidal_retort');
      if (can) out.counter = `${REACTIONS[r]?.name || "Contra-ataque"} ${stat(v, 'brv')}%`;
      else if (['parry', 'reflex', 'blade_catch'].includes(r) && ab.kind === 'phys' && !out.ko) out.counter = `${REACTIONS[r].name} ${stat(v, 'brv')}%`;
    }
    const st = ab.status ? (typeof ab.status === 'string' ? { id: ab.status, chance: 100 } : ab.status) : ab.statuses ? { id: ab.statuses[0], chance: 100 } : null;
    if (st && STATUS[st.id] && foe && !out.status) out.status = `${STATUS[st.id].name} ${Math.round(hit * (st.chance ?? 100) / 100)}%`;
    return out;
  }
  // End-of-turn facing (genre convention): four arrows on the ground around the unit, the chosen one lit. Arrows/WASD are
  // screen-relative, the mouse points at a tile to face it, Enter/Space/click confirm. With `cancellable` (Wait),
  // Esc backs out to the menu (returns null); otherwise Esc confirms the current facing.
  pickFacing(u, cancellable) {
    return new Promise((res) => {
      const s = this.battle.spriteOf(u); const E = this.battle.engine; let f = u.facing;
      // default: face the nearest enemy (the direction most turns should end on)
      const e = E.enemiesOf(u).sort((a, b) => (Math.abs(a.x - u.x) + Math.abs(a.z - u.z)) - (Math.abs(b.x - u.x) + Math.abs(b.z - u.z)))[0];
      if (e) { const nf = faceTo(u, e.x, e.z); if (nf != null) f = nf; }
      if ((this.battle.engine.teamTurns || prefs().fluid) || prefs().autoFacing) { res(f); return; }
      const f0 = u.facing; const set = (nf) => { f = nf; u.facing = f; s.facing = f; this.overlay.showFacing(u.x, u.z, f); };
      set(f); this.previewStrip({ reset: this.waitReset(u) }, "Fim");
      this.ui.announce("Direção · setas ou mouse, Enter encerra turno");
      this.overlay.setCursor(null); this.cursor = null;
      const prevHover = this.onHover; this.onHover = (h) => { const nf = faceTo(u, h.x, h.z); if (nf != null) set(nf); };
      const done = (val) => { this.facingFn = null; this.confirmFn = null; this.cancel = null; this.pick = null; this.onHover = prevHover; this.overlay.showFacing(0, 0, null); this.ui.announce(''); res(val); };
      this.facingFn = (nf) => set(nf);
      this.pick = () => done(f);
      this.confirmFn = () => done(f);
      this.cancel = () => { if (cancellable) { u.facing = f0; s.facing = f0; done(null); } else done(f); };
    });
  }
  // Status window: full stats, statuses, ability set with costs, R/S/M slots. Closes on confirm/cancel/click.
  statusView(u) {
    const c = CLASSES[u.cls]; const st = Object.keys(u.statuses).map((s) => STATUS[s]?.name + (u.statuses[s] < 99 ? ` (${u.statuses[s]})` : '')).filter(Boolean).join(', ') || '—';
    const row = (k, v) => `<div style="display:flex;justify-content:space-between;gap:14px"><span>${k}</span><b>${v}</b></div>`;
    const abil = u.abilityList.filter((id) => !ABILITIES[id].hidden).map((id) => { const i = abilityInfo(u, id); return `<div style="display:flex;justify-content:space-between;gap:10px;opacity:${i.usable ? 1 : 0.55}"><span>${i.name}${i.item != null ? ' ×' + i.item : ''}</span><span>${i.mp ? i.mp + ' MP' : ''} R${i.range}${foot(i)}${i.ct ? ' CT' + i.ct : ''}</span></div>`; }).join('');
    const html = `<div style="min-width:260px"><div style="font-weight:700;font-size:16px">${u.name} <span style="opacity:.8">· ${c.name} Nv ${u.lvl}</span></div>
      ${row('HP', `${u.hp} / ${u.maxHp}`)}${row('MP', `${u.mp} / ${u.maxMp}`)}${row('CT', u.ct)}${row('ATK / DEF', `${stat(u, 'atk')} / ${stat(u, 'def')}`)}${row('MAG / RES', `${stat(u, 'mag')} / ${stat(u, 'res')}`)}
      ${row("VEL · MOV · SALTO", `${stat(u, 'spd')} · ${stat(u, 'move')} · ${stat(u, 'jump')}`)}${row('EVA · BRV', `${stat(u, 'eva')}% · ${stat(u, 'brv')}`)}${row("Alcance da arma", weaponRange(u))}
      ${row("Estado", st)}
      <div style="margin-top:6px;border-top:1px solid rgba(255,255,255,.3);padding-top:4px"><b>Habilidades</b>${abil}</div>
      <div style="margin-top:4px">${row("Reação", REACTIONS[u.reaction]?.name || '—')}${row("Suporte", SUPPORTS[u.support]?.name || '—')}${row("Movimento", MOVEMENTS[u.movement]?.name || '—')}</div>
      <div style="margin-top:6px;opacity:.75;font-size:12px">${REACTIONS[u.reaction]?.desc || ''}</div><div style="opacity:.6;font-size:11px;margin-top:4px">Enter / Esc / clique para fechar</div></div>`;
    this.ui.forecast(html);
    return new Promise((res) => { const done = () => { this.confirmFn = null; this.cancel = null; this.pick = null; this.ui.forecast(null); res(); }; this.confirmFn = done; this.cancel = done; this.pick = done; });
  }
}
