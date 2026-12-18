import { observeSave } from '../pixel/service.js';
// Campaign persistence: one versioned save slot in localStorage plus a rolling backup, and the player's options.
// Every read is defensive: a missing, truncated or hand-edited save never throws out of here. A save that fails
// validation is copied aside (cinderbanner.save.corrupt) and the backup is tried; if that fails too the game simply has
// no save (Continue greys out) instead of crashing on boot.

// v2 (R10): equipment. A shared item inventory (sv.inventory = { itemId: count not worn }) and per-record `equip`
// (src/game/equipment.js). The storage key keeps its historical name; the version lives inside the save.
import { ITEMS, starterKit, ensureEquip, fitEquip } from '../game/equipment.js';
import { swearHero, HERO_JOBS } from '../game/progression.js';
import { START_ROSTER, CHAPTERS, setChapter } from './data.js';
import { ABILITIES } from '../game/data.js';
export const SAVE_VERSION = 2;
export const SAVE_SLOTS = 3;
const SLOT_KEY = 'cinderbanner.activeSlot';
const KEY = 'cinderbanner.save.v1', BAK = 'cinderbanner.save.v1.bak', BAD = 'cinderbanner.save.corrupt';

function store() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } }
function slotKeys(slot = activeSlot()) {
  const n = Math.max(1, Math.min(SAVE_SLOTS, Math.floor(+slot || 1)));
  if (n === 1) return { key: KEY, bak: BAK, bad: BAD };
  return { key: `cinderbanner.save.slot${n}`, bak: `cinderbanner.save.slot${n}.bak`, bad: `cinderbanner.save.slot${n}.corrupt` };
}
export function activeSlot() {
  const s = store(); if (!s) return 1;
  const n = Math.floor(+s.getItem(SLOT_KEY) || 1);
  return n >= 1 && n <= SAVE_SLOTS ? n : 1;
}
export function setActiveSlot(slot) {
  const n = Math.max(1, Math.min(SAVE_SLOTS, Math.floor(+slot || 1)));
  const s = store(); try { s?.setItem(SLOT_KEY, String(n)); } catch { /* ignore */ }
  return n;
}
function readJSON(key) { const s = store(); if (!s) return null; try { const t = s.getItem(key); return t ? JSON.parse(t) : null; } catch { return undefined; } }

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** Structural check + repair of a parsed save. Returns the save or null when it is not salvageable. */
export function validate(sv) {
  if (!isObj(sv) || typeof sv.v !== 'number' || !Array.isArray(sv.roster)) return null;
  if (sv.v > SAVE_VERSION) return null;                     // from a newer build: refuse rather than mangle
  const roster = sv.roster.filter((r) => isObj(r) && typeof r.id === 'string' && typeof r.cls === 'string' && typeof r.name === 'string');
  if (!roster.length) return null;
  // ---- migrations (each step keeps every field it does not know about) ----
  if (sv.v < 2) {
    // v1 -> v2: nobody owned anything, so nothing can be lost. Every soldier is issued the kit a recruit of their job
    // arrives with today (the job's tier-1 weapon, its shield, tier-1 body armour) and the company chest starts empty.
    sv.inventory = isObj(sv.inventory) ? sv.inventory : {};
    for (const r of roster) if (!isObj(r.equip)) { r.equip = starterKit(r.cls, r.support); if (r.hero) r.equip.acc = 'oath_signet'; }   // the captain's signet, as a new game issues it
    sv.migratedFrom = sv.migratedFrom || sv.v;
  }
  const inventory = {};
  if (isObj(sv.inventory)) for (const [id, n] of Object.entries(sv.inventory)) { const c = Math.floor(+n); if (ITEMS[id] && c > 0) inventory[id] = Math.min(99, c); }
  for (const r of roster) {
    r.lvl = Math.max(1, Math.min(99, Math.floor(+r.lvl || 1))); r.exp = Math.max(0, Math.floor(+r.exp || 0));
    r.brv = Math.max(30, Math.min(90, Math.floor(+r.brv || 60)));
    for (const k of ['jp', 'jobLv', 'learned']) if (!isObj(r[k])) r[k] = {};
    // drop learned ids that no longer exist (R12 renamed the Oathknight signature Emberbrand -> Oathfire)
    for (const [cls, l] of Object.entries(r.learned)) if (Array.isArray(l)) r.learned[cls] = l.filter((id) => typeof id === 'string' && (id.includes(':') || ABILITIES[id])); else r.learned[cls] = [];
    // a hand-edited or damaged equip map is repaired slot by slot (unknown ids dropped), never discarded whole
    if (isObj(r.equip)) ensureEquip(r); else r.equip = starterKit(r.cls, r.support);
    // R12: the captain's hero job. A save from before it existed still holds Aldric as a plain Knight: he swears the
    // Ember Oath on load (the job, its R/S/M and the starting JP a new game gives), and moves into it if he is still a
    // Knight. Additive, so the save version does not change; a hero who already has the job is left exactly as he is.
    if (r.hero) { const st = START_ROSTER.find((s) => s.hero && (s.key === r.key || s.name === r.name)) || START_ROSTER.find((s) => s.hero);
      const job = st?.heroJob; if (job && HERO_JOBS.has(job) && r.jobLv[job] == null) { swearHero(r, job, { jp: st.heroJp || 0, wear: r.cls === 'knight' }); fitEquip({ inventory }, r); } }
  }
  const ids = new Set(roster.map((r) => r.id));
  // Chapter II: sv.chapter is the furthest chapter ENTERED (1 or 2). A save that finished Chapter I before Chapter II existed
  // keeps chapter 1 here; the world map notices the finished chapter and plays the transition (campaign.chapterPending).
  const chapter = Math.max(1, Math.min(CHAPTERS.length, Math.floor(+sv.chapter || 1)));
  setChapter(chapter);
  return {
    v: SAVE_VERSION, created: +sv.created || Date.now(), updated: +sv.updated || Date.now(), playMs: +sv.playMs || 0,
    chapter, florins: Math.max(0, Math.floor(+sv.florins || 0)), roster, inventory,
    party: (Array.isArray(sv.party) ? sv.party : []).filter((id) => ids.has(id)).slice(0, 5),
    cleared: isObj(sv.cleared) ? sv.cleared : {}, seen: isObj(sv.seen) ? sv.seen : {},
    at: typeof sv.at === 'string' ? sv.at : 'hollin', hired: +sv.hired || 0,
    current: isObj(sv.current) ? sv.current : null, last: isObj(sv.last) ? sv.last : null,
    ...(sv.migratedFrom ? { migratedFrom: sv.migratedFrom } : {}),
  };
}

export function loadSave(slot = activeSlot()) {
  const { key, bak, bad } = slotKeys(slot);
  const main = readJSON(key);
  if (main == null) return null;                              // no save at all (or no storage)
  const ok = main === undefined ? null : validate(main);
  if (ok) return ok;
  const s = store(); try { s?.setItem(bad, s.getItem(key) || ''); } catch { /* full storage: nothing to keep */ }
  console.warn('campaign: save failed validation; trying backup');
  const bakData = readJSON(bak); const okb = bakData ? validate(bakData) : null;
  if (okb) { writeSave(okb, { backup: false, slot }); return okb; }
  return null;
}
export function hasSave(slot = activeSlot()) { return !!loadSave(slot); }

export function writeSave(sv, { backup = true, slot = activeSlot() } = {}) {
  const s = store(); if (!s) return false;
  const { key, bak } = slotKeys(slot);
  sv.updated = Date.now();
  try {
    if (backup) { const prev = s.getItem(key); if (prev) s.setItem(bak, prev); }
    s.setItem(key, JSON.stringify(sv)); observeSave(sv); return true;
  } catch (e) { console.warn('campaign: save failed', e); return false; }
}
export function eraseSave(slot = activeSlot()) {
  const s = store(); const { key, bak } = slotKeys(slot);
  try { s?.removeItem(key); s?.removeItem(bak); } catch { /* ignore */ }
}
export function slotSummary(slot) {
  const sv = loadSave(slot);
  if (!sv) return { slot, exists: false };
  const clearedCount = Object.values(sv.cleared || {}).filter(Boolean).length;
  return { slot, exists: true, chapter: sv.chapter || 1, florins: sv.florins || 0, clearedCount, updated: sv.updated || 0, playMs: sv.playMs || 0 };
}
export function exportSaveJSON(slot = activeSlot()) {
  const sv = loadSave(slot);
  return sv ? JSON.stringify(sv, null, 2) : null;
}
export function importSaveJSON(jsonText, slot = activeSlot()) {
  let parsed;
  try { parsed = JSON.parse(jsonText); } catch { return { ok: false, error: 'Arquivo JSON inválido.' }; }
  const valid = validate(parsed);
  if (!valid) return { ok: false, error: 'Save incompatível ou corrompido.' };
  const ok = writeSave(valid, { backup: true, slot });
  return ok ? { ok: true, save: valid } : { ok: false, error: 'Não foi possível gravar no armazenamento local.' };
}

// ---- options (independent of the save: New Game keeps them) ----
// The record, its defaults and its repair live in src/ui/prefs.js (pure; the battle HUD, camera and VFX read it too).
// Same storage key as always ('cinderbanner.options'), so options saved by older builds carry over.
import { SPEEDS, prefs, setPrefs, speedValue } from '../ui/prefs.js';
export { SPEEDS, speedValue };
export function loadOptions() { return { ...prefs() }; }
export function saveOptions(o) { setPrefs(o); }
