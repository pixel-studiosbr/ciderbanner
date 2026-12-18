import assert from 'node:assert/strict';
import fs from 'node:fs';
import { illustratedName } from '../../src/units/illustrated.js';
const checks = [
  ['A','aldric','03_knight_paladin','','aldric'],
  ['A','seren','05_cleric_shaman','','seren'],
  ['A','tobin','02_amazon','','tobin'],
  ['A','ysolde','04_wizard_mage','','ysolde'],
  ['A','brannoc','34_dragoon_wyrmslayer','','brannoc'],
  ['A','pell','01_fighter','','pell'],
  ['A','pell','04_wizard_mage','',null],
  ['A',null,'01_fighter','',null],
  ['B',null,'01_fighter','Bandido','lancer'],
  ['B',null,'01_fighter','Soldado','soldier'],
  ['B',null,'03_knight_paladin','','soldier'],
  ['B',null,'02_amazon','Caçador Ilegal','crown_archer'],
  ['B',null,'40_falconer_sky_hunter','','crown_archer'],
  ['B',null,'04_wizard_mage','','enemy_mage'],
  ['B',null,'58_locksmith_keymaster','Varg','assassin'],
  ['B',null,'07_ninja_master_ninja','','assassin'],
  ['B',null,'30_shadowblade_assassin','','assassin'],
  ['B',null,'17_skeleton_phantom','Piqueiro Reanimado','skeleton'],
  ['B',null,'17_skeleton_phantom','Arqueiro Reanimado','skeleton_archer'],
  ['B',null,'23_lich','','skeleton_mage'],
  ['B',null,'82_ash_hound','','wolf'],
  ['B',null,'35_blood_knight','','black_knight'],
  ['B',null,'15_wyrm_dragon','',null]
];
const path = new URL('../../public/sprites/', import.meta.url);
const mapped = new Set();
for (const [team, companyKey, spriteName, name, expected] of checks) {
  const actual = illustratedName({team, companyKey, spriteName, name});
  assert.equal(actual, expected ? 'illustrated/'+expected : null);
  if (actual) mapped.add(actual);
}
assert.equal(mapped.size,16);
for (const n of mapped) {
  const m = JSON.parse(fs.readFileSync(new URL(n+'.json',path)));
  assert(fs.existsSync(new URL(n+'.png',path)));
  assert.equal(m.frames.length,m.cols*m.rows);
  assert.equal(m.cols,12);
  assert(m.frames.every(f => f.x >= 0 && f.y >= 0 && f.x+f.w<=m.atlasW && f.y+f.h<=m.atlasH && f.ax>0 && f.ax<f.w && f.ay>0 && f.ay<f.h));
  for(let i=1;i<m.levels.length;i++){
    assert.equal(m.levels[i].w,Math.max(1,m.levels[i-1].w>>1));
    assert.equal(m.levels[i].h,Math.max(1,m.levels[i-1].h>>1));
    assert.equal(m.levels[i].y,m.levels[i-1].y+m.levels[i-1].h);
  }
  assert.equal(m.levels.at(-1).w,1);
  assert.equal(m.levels.at(-1).h,1);
}
console.log('OK: 23 class/identity cases, 16 illustrated atlases, 384 frame slots, complete mip chains.');
