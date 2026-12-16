// Match the actual tactical grid, not decorative cliff / water / underside triangles.
import { HSTEP } from '../core/config.js';
export function pickMapTile(map, origin, direction) {
  if (!Number.isFinite(direction.y) || Math.abs(direction.y) < 1e-8) return null;
  let best = null, nearest = Infinity;
  for (const row of map.tiles) for (const t of row) {
    if (t.void || !Number.isFinite(t.h)) continue;
    const y = t.h * HSTEP + (t.deck ? 0.05 : t.water ? 0.015 : 0);
    const d = (y - origin.y) / direction.y;
    if (d < 0 || d >= nearest) continue;
    const x = origin.x + d * direction.x, z = origin.z + d * direction.z;
    if (x >= t.x && x < t.x + 1 && z >= t.z && z < t.z + 1) {
      nearest = d; best = { x: t.x, z: t.z };
    }
  }
  return best;
}
