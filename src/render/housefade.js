import * as THREE from 'three';

// Whole-building visibility. No shader clipping, discard, or shared material edits.
// Houses are excluded from the world-space batch in props.js; every house has its own
// material set when fading, and returns to its original opaque materials afterwards.
const FADE_SECONDS = 0.16;
const MIN_OPACITY = 0.28;
const PROBE_SECONDS = 0.075;
const SAMPLES = [[0, .48], [0, .78], [-.22, .58], [.22, .58], [0, .22]];

export function fadeStep(value, target, dt) {
  if (dt <= 0) return target;
  const step = dt / FADE_SECONDS;
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

export function createHouseFade(props, { enabled = true } = {}) {
  props.updateMatrixWorld(true);
  const houses = [];
  for (const group of props.children) {
    if (group.userData.prop?.type !== 'house') continue;
    const meshes = [], parts = [], box = new THREE.Box3();
    const clones = new Map();
    group.traverseVisible(mesh => {
      if (!mesh.isMesh || !mesh.geometry || mesh.userData.billboard || mesh.isInstancedMesh) return;
      const source = mesh.material;
      const materials = Array.isArray(source) ? source : [source];
      // Do not turn existing decals / contact shadows into transparent walls.
      if (materials.some(m => !m || m.transparent || !m.depthWrite)) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
      meshes.push(mesh);
      parts.push({ mesh, source, originalOrder: mesh.renderOrder, originalShadow: mesh.castShadow, faded: null });
    });
    if (meshes.length) houses.push({ group, box, meshes, parts, clones, value: 0, want: 0 });
  }
  const ray = new THREE.Raycaster();
  const pos = new THREE.Vector3(), origin = new THREE.Vector3(), forward = new THREE.Vector3();
  const right = new THREE.Vector3(), eye = new THREE.Vector3(), hitPoint = new THREE.Vector3();
  const hits = [];
  let elapsed = PROBE_SECONDS;

  function fadedMaterial(house, m) {
    let f = house.clones.get(m);
    if (!f) {
      f = m.clone();
      f.transparent = true;
      f.depthWrite = false;
      f.depthTest = true;
      f.forceSinglePass = true;
      house.clones.set(m, f);
    }
    return f;
  }
  function apply(house) {
    const v = house.value;
    const s = v * v * (3 - 2 * v);
    for (const p of house.parts) {
      if (v === 0) {
        p.mesh.material = p.source;
        p.mesh.renderOrder = p.originalOrder;
        p.mesh.castShadow = p.originalShadow;
      } else {
        if (!p.faded) p.faded = Array.isArray(p.source) ? p.source.map(m => fadedMaterial(house, m)) : fadedMaterial(house, p.source);
        p.mesh.material = p.faded;
        // All surfaces remain present. The transparent pass is depth-tested against the unit and terrain.
        p.mesh.renderOrder = 6;
        p.mesh.castShadow = false;
      }
    }
    for (const [m, f] of house.clones) f.opacity = m.opacity * (1 - (1 - MIN_OPACITY) * s);
  }

  function probe(cam, battle) {
    for (const h of houses) h.want = 0;
    if (!enabled) return;
    cam.updateMatrixWorld(true);
    right.setFromMatrixColumn(cam.matrixWorld, 0).normalize();
    forward.setFromMatrixColumn(cam.matrixWorld, 2).normalize();
    eye.setFromMatrixPosition(cam.matrixWorld);
    for (const unit of battle.units) {
      if (!(unit.hp > 0) || unit.removed) continue;
      const sprite = battle.spriteOf(unit);
      if (!sprite || !sprite.root.visible) continue;
      sprite.root.getWorldPosition(pos);
      const height = sprite.heightUnits || 1.5;
      const width = Math.min(1.2, sprite.bodyW || height * .45);
      for (const [x, y] of SAMPLES) {
        origin.copy(pos).addScaledVector(right, x * width).y += height * y;
        if (cam.isPerspectiveCamera) forward.copy(eye).sub(origin).normalize();
        ray.set(origin, forward);
        ray.near = .035;
        ray.far = cam.isPerspectiveCamera ? eye.distanceTo(origin) : 100;
        for (const h of houses) {
          if (h.want) continue;
          if (!ray.ray.intersectBox(h.box, hitPoint)) continue;
          // The AABB is only a broad-phase check; actual roof/wall triangles decide.
          hits.length = 0;
          ray.intersectObjects(h.meshes, false, hits);
          if (hits.length) h.want = 1;
        }
      }
    }
  }

  return {
    update(cam, battle, dt) {
      if (!houses.length) return;
      elapsed += Math.max(0, dt);
      if (dt === 0 || elapsed >= PROBE_SECONDS) { probe(cam, battle); elapsed = 0; }
      for (const h of houses) {
        const next = fadeStep(h.value, h.want, dt);
        if (next === h.value) continue;
        h.value = next;
        apply(h);
      }
    },
    // Useful when testing a specific camera angle without disturbing the battle.
    status() { return houses.map(h => ({ x: h.group.userData.prop.x, z: h.group.userData.prop.z, fade: h.value, obstructing: !!h.want })); },
  };
}
