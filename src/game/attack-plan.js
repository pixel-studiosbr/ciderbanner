// Player-facing attack planning. The engine remains the source of truth for
// weapon range, elevation, pathfinding, blocked tiles, actions and target validity.
import { ABILITIES, canUse, targetTiles } from './rules.js';

const key = (x, z) => `${x},${z}`;
export function canBasicAttack(engine, u) {
  return !!u && !u.ko && !u.removed && !u.airborne &&
    engine.canAct(u) && canUse(u, 'attack').ok;
}
export function basicAttackField(engine, u) {
  return targetTiles(u, engine.map, ABILITIES.attack).filter(t => {
    const m = engine.map.at(t.x, t.z);
    return m && !m.void && Number.isFinite(m.h);
  });
}
export function basicAttackTargets(engine, u) {
  return basicAttackField(engine, u).filter(t =>
    engine.victims(u, ABILITIES.attack, t).some(v => !v.ko && !v.removed &&
      !v.airborne && engine.teamOf(v) !== engine.teamOf(u))
  );
}
// Each enemy gets one option: attack from the current position if possible,
// otherwise the nearest legally reachable firing/striking tile. No unit is
// actually moved while planning. Pathfinding (including terrain, occupancy,
// teleport and movement statuses) is reused instead of approximated by distance.
export function planBasicAttacks(engine, u, reach = null) {
  if (!canBasicAttack(engine, u)) return [];
  const out = new Map();
  const add = (pos, approach) => {
    const ghost = approach ? { ...u, x: pos.x, z: pos.z, moved: true, movedTiles: pos.d } : u;
    for (const t of basicAttackTargets(engine, ghost)) {
      const k = key(t.x, t.z);
      if (out.has(k)) continue;
      const enemy = engine.victims(ghost, ABILITIES.attack, t)
        .find(v => !v.ko && !v.removed && !v.airborne && engine.teamOf(v) !== engine.teamOf(ghost));
      if (!enemy) continue;
      out.set(k, { x: t.x, z: t.z, targetId: enemy.id, approach,
        from: { x: pos.x, z: pos.z, d: pos.d || 0 } });
    }
  };
  add(u, false);
  if (engine.canMove(u)) {
    const r = reach || engine.reach(u);
    const tiles = [...r.tiles].sort((a,b) => a.d - b.d || a.z - b.z || a.x - b.x);
    for (const t of tiles) {
      if (out.size >= engine.enemiesOf(u).length) break;
      add(t, true);
    }
  }
  return [...out.values()];
}
