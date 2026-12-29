import * as THREE from 'three';
// Procedural VFX sprite atlas (5x5 cells of 160px) and ground-decal textures. Shapes are traced from the PS1 tactics genre
// spell vocabulary: blown-out cores, saturated rims, rolling fire billows, chunky faceted ice, long
// four-point sparkles, long tapered streaks. Everything is white-on-transparent so the particle colour tints it;
// decals carry their own colour where it matters (scorch is black).
export const CELLS = 5, CELL = 160;
// R13: 5x5 -- nine status/ward glyphs (the genre marks every status with a SHAPE: clock for Haste/Slow, hourglass for
// Stop, Z for Sleep, heart for Charm, skull for Doom/Curse, bubble for Poison, hex plates for Protect).
export const F = { glow: 0, core: 1, flame: 2, spark: 3, star: 4, shard: 5, smoke: 6, ring: 7, slash: 8, arrow: 9, stone: 10, shuriken: 11, billow: 12, dust: 13, flare: 14, glint: 15,
  clock: 16, hex: 17, bubble: 18, skull: 19, heart: 20, zee: 21, plus: 22, hourglass: 23, mute: 24 };
F.wisp = F.billow; // legacy alias

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rad = (g, cx, cy, r, stops) => { const grd = g.createRadialGradient(cx, cy, 0, cx, cy, r); for (const [k, c] of stops) grd.addColorStop(k, c); return grd; };
const W = (a) => `rgba(255,255,255,${a})`;
const blob = (g, x, y, r, a) => { g.fillStyle = rad(g, x, y, r, [[0, W(a)], [0.42, W(a * 0.72)], [0.72, W(a * 0.24)], [1, W(0)]]); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };

// Coordinates are in a 100-unit cell. Particle materials supply the colour.
const glyphs = {
  [F.flame]: 'M47 96 Q4 87 22 47 L32 62 Q25 40 56 3 Q49 28 71 43 L77 30 Q99 84 58 96 Q77 76 53 54 Q55 72 42 78 Z',
  [F.shard]: 'M47 2 L79 31 L67 77 L48 98 L23 66 L28 27 Z M47 12 L37 35 L48 85 L51 36 Z M55 37 L70 32 L54 75 Z',
  [F.slash]: 'M2 82 Q58 64 95 6 Q79 65 2 82 M25 87 Q72 75 89 46 Q77 77 25 87',
  [F.arrow]: 'M4 39 L22 39 L31 47 L70 47 L64 37 L98 50 L64 63 L70 53 L31 53 L22 61 L4 61 L13 50 Z',
  [F.stone]: 'M8 44 L21 21 L59 8 L89 31 L94 63 L69 87 L31 90 L12 68 Z M16 44 L49 35 L59 14 L26 26 Z M55 39 L79 33 L86 55 Z',
  [F.shuriken]: 'M49 2 Q49 40 98 49 Q60 49 51 98 Q51 60 2 51 Q40 51 49 2 Z M50 42 L58 50 L50 58 L42 50 Z',
  [F.clock]: 'M50 6 A44 44 0 1 0 50 94 A44 44 0 1 0 50 6 M50 15 A35 35 0 1 0 50 85 A35 35 0 1 0 50 15 M45 22 H54 V47 L73 58 L68 66 L45 53 Z',
  [F.hex]: 'M50 3 L90 23 V55 Q85 80 50 97 Q15 80 10 55 V23 Z M50 13 L20 29 V54 Q25 74 50 86 Q75 74 80 54 V29 Z M50 25 L66 47 L50 73 L34 47 Z',
  [F.bubble]: 'M40 27 A33 33 0 1 0 40 93 A33 33 0 1 0 40 27 M40 35 A25 25 0 1 0 40 85 A25 25 0 1 0 40 35 M20 59 Q21 42 40 40 L38 48 Q29 48 27 59 Z M76 5 A12 12 0 1 0 76 29 A12 12 0 1 0 76 5',
  [F.skull]: 'M32 92 V75 Q10 73 10 44 Q10 6 50 6 Q90 6 90 44 Q90 73 68 75 V92 H59 V81 H54 V92 H46 V81 H41 V92 Z M20 38 Q18 67 42 58 L43 48 Z M80 38 Q82 67 58 58 L57 48 Z M50 56 L43 70 H57 Z',
  [F.heart]: 'M50 92 L12 52 C-9 23 24 -6 50 23 C76 -6 109 23 88 52 Z M15 37 Q18 15 36 22 L32 28 Q23 25 22 37 Z',
  [F.zee]: 'M9 37 H64 V48 L29 80 H64 V92 H8 V81 L43 49 H9 Z M59 7 H94 V14 L73 28 H94 V35 H60 V28 L80 14 H59 Z',
  [F.plus]: 'M39 6 H61 V39 H94 V61 H61 V94 H39 V61 H6 V39 H39 Z M15 47 H47 V15 H52 V52 H15 Z',
  [F.hourglass]: 'M15 7 H85 V16 H78 Q79 37 57 50 Q79 63 78 84 H85 V93 H15 V84 H22 Q21 63 43 50 Q21 37 22 16 H15 Z M30 16 Q30 34 50 45 Q70 34 70 16 Z M30 84 L50 69 L70 84 Q70 66 50 55 Q30 66 30 84 Z',
  [F.mute]: 'M9 39 H24 L48 19 V81 L24 61 H9 Z M57 37 L64 30 L76 43 L88 30 L95 37 L83 50 L95 63 L88 70 L76 57 L64 70 L57 63 L69 50 Z',
};

function drawParticle(g, index) {
  g.scale(CELL / 100, CELL / 100);
  g.fillStyle = '#fff';
  if (glyphs[index]) {
    const shape = new Path2D(glyphs[index]);
    g.shadowColor = W(.6);
    g.shadowBlur = 5;
    g.fill(shape, 'evenodd');
    return;
  }
  if (index === F.glow || index === F.core) {
    const plateau = index === F.core ? .42 : .08;
    g.fillStyle = rad(g, 50, 50, 50, [[0,W(1)], [plateau,W(.95)], [.68,W(.19)], [1,W(0)]]);
    g.fillRect(0, 0, 100, 100);
    return;
  }
  if (index === F.ring) {
    for (const [radius, width] of [[41, 3], [35, 1]]) {
      g.beginPath();
      g.arc(50, 50, radius, 0, Math.PI * 2);
      g.lineWidth = width;
      g.strokeStyle = W(.92);
      g.stroke();
    }
    return;
  }
  if ([F.smoke, F.billow, F.dust].includes(index)) {
    const random = seeded(41 + index);
    const dust = index === F.dust;
    const size = dust ? 5 : index === F.billow ? 21 : 15;
    for (let i = 0; i < (dust ? 45 : 18); i++) {
      const angle = random() * 2 * Math.PI;
      const distance = random() * (44 - size);
      blob(g, 50 + Math.cos(angle) * distance, 50 + Math.sin(angle) * distance,
        size * (.6 + random() * .6), dust ? .8 : .38);
    }
    return;
  }
  const rays = index === F.spark ? 2 : index === F.flare ? 12 : index === F.star ? 8 : 4;
  g.translate(50, 50);
  for (let i = 0; i < rays; i++) {
    const length = i % 2 && rays > 4 ? 22 : 48;
    const width = rays === 4 ? 9 : 4;
    g.beginPath();
    g.moveTo(0, -width);
    g.lineTo(length, 0);
    g.lineTo(0, width);
    g.fill();
    g.rotate(Math.PI * 2 / rays);
  }
  blob(g, 0, 0, rays === 2 ? 8 : 23, .95);
}


export function makeAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = CELLS * CELL; const g = c.getContext('2d');
  for (let i = 0; i < CELLS * CELLS; i++) {
    g.save();
    g.translate((i % CELLS) * CELL, Math.floor(i / CELLS) * CELL);
    g.beginPath();
    g.rect(0, 0, CELL, CELL);
    g.clip();
    drawParticle(g, i);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.userData.canvas = c; return t;
}

// ---- ground decals (256px) ----
function decal(draw) { const s = 256; const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); draw(g, s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function groundMark(kind) {
  return decal((g, size) => {
    const random = seeded(149);
    g.scale(size / 100, size / 100);
    g.translate(50, 50);
    g.lineCap = 'round';
    g.strokeStyle = '#fff';
    if (kind === 'ring' || kind === 'glyph') {
      for (const radius of [44, 38, 28]) {
        g.lineWidth = radius === 44 ? 2 : .85;
        g.beginPath();
        g.arc(0, 0, radius, 0, Math.PI * 2);
        g.stroke();
      }
      if (kind === 'glyph') {
        for (let i = 0; i < 8; i++) {
          g.stroke(new Path2D('M0 -36 L6 -22 L0 -9 L-6 -22 Z M-2 -41 H2'));
          g.rotate(Math.PI / 4);
        }
      }
      return;
    }
    if (kind === 'soft') {
      blob(g, 0, 0, 50, .92);
      return;
    }
    if (kind === 'scorch') {
      g.fillStyle = rad(g, 0, 0, 48, [[0,'#140b1c'], [.44,'#200d0cbb'], [1,'#34160a00']]);
      g.fillRect(-50, -50, 100, 100);
      g.strokeStyle = 'rgba(25,10,7,.68)';
    }
    if (kind === 'frost') blob(g, 0, 0, 49, .55);
    const count = { crack: 11, frost: 6, cinder: 68, scuff: 23, scorch: 36 }[kind];
    for (let i = 0; i < count; i++) {
      g.rotate(2 * Math.PI / count);
      const r = 9 + 32 * random();
      if (kind === 'cinder') {
        blob(g, 0, r, 1 + random() * 4, .8);
      } else if (kind === 'frost') {
        g.lineWidth = 1.4;
        g.stroke(new Path2D('M0 0 V45 M-8 27 L0 34 L8 27 M-11 13 L0 21 L11 13'));
      } else if (kind === 'crack') {
        g.lineWidth = .7 + random() * 1.6;
        g.beginPath();
        g.moveTo(0, 0);
        for (let j = 1; j <= 6; j++) g.lineTo(random() * 10 - 5, j * (r + 6) / 6);
        g.stroke();
      } else {
        g.globalAlpha = .3 + random() * .65;
        g.lineWidth = .6 + random() * 2;
        g.beginPath();
        g.moveTo(-2, r * .45);
        g.lineTo(2, r);
        g.stroke();
      }
    }
  });
}

export const DECALS = Object.fromEntries(
  ['scorch', 'cinder', 'frost', 'glyph', 'ring', 'scuff', 'soft', 'crack'].map(kind => [kind, () => groundMark(kind)])
);
