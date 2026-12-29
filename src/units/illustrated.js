// Cinderbanner: the illustrated ImageGen sprite pack is local battle-only art.
// Class/identity and portraits remain the original game records, including old save files.
const ROOT = 'illustrated/';
const HERO_ART = Object.freeze({
  aldric: '03_knight_paladin', seren: '05_cleric_shaman', tobin: '02_amazon',
  ysolde: '04_wizard_mage', brannoc: '34_dragoon_wyrmslayer', pell: '01_fighter'
});
const ENEMY_ART = Object.freeze({
  '01_fighter': 'soldier',
  '03_knight_paladin': 'soldier',
  '02_amazon': 'crown_archer',
  '40_falconer_sky_hunter': 'crown_archer',
  '04_wizard_mage': 'enemy_mage',
  '58_locksmith_keymaster': 'assassin',
  '30_shadowblade_assassin': 'assassin',
  '07_ninja_master_ninja': 'assassin',
  '17_skeleton_phantom': 'skeleton',
  '23_lich': 'skeleton_mage',
  '82_ash_hound': 'wolf',
  '35_blood_knight': 'black_knight'
});
export function illustratedName(unit) {
  const key = unit.companyKey || unit.key || unit.name?.trim().toLowerCase();
  if (unit.team === 'A' && Object.hasOwn(HERO_ART, key) &&
      HERO_ART[key] === unit.spriteName) return ROOT + key;
  if (unit.team !== 'B') return null;
  // Vau do Wend: red-clad bandits are distinct from armoured Crown troops.
  const name = unit.name || '';
  if (unit.spriteName === '01_fighter' && /bandido|bandit/i.test(name)) return ROOT + 'lancer';
  if (unit.spriteName === '17_skeleton_phantom' &&
      /arqueiro|archer|bow/i.test(name + ' ' + (unit.equip?.weapon || ''))) return ROOT + 'skeleton_archer';
  return Object.hasOwn(ENEMY_ART, unit.spriteName) ? ROOT + ENEMY_ART[unit.spriteName] : null;
}
