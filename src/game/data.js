// Game data for the vertical slice: classes (DESIGN.md §3), abilities, reactions, supports, movement abilities and statuses (§2.4).
// Pure data, no DOM/three: imported by the headless sim (src/game/sim.mjs) as well as the renderer.
import { spriteFor, heightFor } from '../units/roster.js';
import { COMPANY_ABILITIES } from './company.js';

// ---- Stat tiers at Lv 10 (WP tier 6). Scaled so a Mid ATK unit kills a Mid HP unit in ~4 hits (§5.2). ----
const T = {
  hp: { L: 96, M: 120, H: 150 }, mp: { L: 24, M: 40, H: 64 },
  atk: { L: 32, M: 40, H: 50 }, def: { L: 8, M: 12, H: 18 },
  mag: { L: 22, M: 27, H: 32 }, res: { L: 8, M: 12, H: 16 },
  spd: { L: 6, M: 8, H: 10 }, eva: { L: 5, M: 10, H: 15 },
};
export const WP = 6;               // weapon power tier at unit level 10 (§5.2: 4/6/8/10 at 1/6/12/18)
export const STAT_MOD_STEP = 0.08; // one point of ATK/MAG/DEF modifier (Focus, Rend) = 8% of base; bounded ±3 (§5.1.7)
export const LEVEL = 10;

// weapon: type, range (tiles), ranged (gets +1 range per 2h of height advantage)
const W = {
  sword: { type: 'sword', range: 1 }, dagger: { type: 'dagger', range: 1 }, bow: { type: 'bow', range: 4, ranged: true },
  staff: { type: 'staff', range: 1 }, rod: { type: 'rod', range: 1 }, spear: { type: 'spear', range: 2 }, katana: { type: 'katana', range: 1 },
  rapier: { type: 'rapier', range: 1 }, fists: { type: 'fists', range: 1 }, gun: { type: 'gun', range: 6, ranged: true }, claw: { type: 'claw', range: 1 }, fang: { type: 'fang', range: 1 },
  hammer: { type: 'hammer', range: 1 },   // Blacksmith: reach of a sword, no shield hand — the type letter only matters to Eye for Distance, which tests 'gun'
};

// R18 (review17 P8, walk-heavy openings): every human job that is not plate-armoured moves 4 -- Apothecary, Archer, the
// mages, Wyrmlancer, Blademaster, Gunner and the Chapter II Bellwarden/Chirurgeon were Move 3, so a new company spent its
// first two rounds walking (b1 hand play: 7 of 13 turns reached no target). Move 3 is kept only where the kit pays for
// it: the plate tanks (Knight, Paladin, Guardian, Dread Knight, Blacksmith) hold ground, shield their neighbours
// (Bulwark Advance, Cover, Menacing Advance) and are the bodies the line forms on, plus the heavy monsters.
// Raw class table. hp/mp/atk/def/mag/res/spd/eva are tier letters resolved below. `packed` = a sprite sheet exists in src/units/roster.js.
const RAW = {
  footman:    { name: "Infante",     role: "Generalista",  hp: 'M', mp: 'L', atk: 'M', def: 'M', mag: 'L', res: 'L', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 65, weapon: 'sword',
               abilities: ['attack', 'focus', 'yell', 'sling_stone', 'first_aid', 'opener'], reaction: 'counter_tackle', support: 'jp_boost', movement: 'move_plus1', packed: true },
  apothecary:   { name: "Boticário",    role: "Suporte",     hp: 'L', mp: 'L', atk: 'L', def: 'L', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 60, weapon: 'gun',
               abilities: ['attack', 'potion', 'greater_potion', 'ember_plume', 'remedy', 'mana_tonic'], reaction: 'reflex_tonic', support: 'throw_item', movement: 'scavenger', packed: true,
               items: { potion: 3, greater_potion: 1, ember_plume: 2, remedy: 1, mana_tonic: 1 } },
  knight:    { name: "Cavaleiro",     role: "Defensor",        hp: 'H', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 75, weapon: 'sword', shield: true,
               abilities: ['attack', 'rend_armor', 'rend_weapon', 'rend_speed', 'shield_bash', 'cross_cut'], reaction: 'parry', support: 'equip_heavy', movement: 'bulwark_advance', packed: true },
  archer:    { name: "Arqueiro",     role: "Dano à distância",  hp: 'M', mp: 'L', atk: 'M', def: 'L', mag: 'L', res: 'L', spd: 'H', eva: 'M', move: 4, jump: 3, brv: 60, weapon: 'bow',
               abilities: ['attack', 'aim', 'focused_shot', 'leg_shot', 'arm_shot', 'pierce_line', 'quad_shot'], reaction: 'deflect_arrows', support: 'concentrate', movement: 'jump_plus2', packed: true },
  monk:      { name: "Monge",       role: "Lutador",     hp: 'H', mp: 'L', atk: 'H', def: 'M', mag: 'L', res: 'L', spd: 'M', eva: 'M', move: 4, jump: 3, brv: 70, weapon: 'fists',
               abilities: ['attack', 'ki_burst', 'ground_rend', 'inner_calm', 'revive', 'whirl_fist', 'tri_strike', 'blood_fury'], reaction: 'counter', support: 'martial_arts', movement: 'fleet_foot', packed: true },
  cleric: { name: "Clérigo", role: "Curandeiro",      hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'H', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'staff',
               abilities: ['attack', 'cure', 'mending_light', 'raise', 'protect', 'purify', 'holy', 'halo_mend', 'mass_raise'], reaction: 'regenerate', support: 'healing_boost', movement: 'pilgrims_step', packed: true },
  sorcerer: { name: "Feiticeiro", role: "Dano mágico",   hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'M', spd: 'L', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'rod',
               abilities: ['attack', 'fire', 'blizzard', 'thunder', 'blaze', 'poison', 'flare', 'chain_bolt', 'emberfall'], reaction: 'magic_counter', support: 'arcane_focus', movement: 'move_mp_up', packed: true },
  chronomancer:  { name: "Cronomante",  role: "Controle",     hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'M', spd: 'H', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'staff',
               abilities: ['attack', 'haste', 'slow', 'stop', 'quick', 'gravity', 'clock_hit', 'ct_swap'], reaction: 'mana_shield', support: 'short_charge', movement: 'teleport', packed: true },
  thief:     { name: "Ladrão",      role: "Utilidade",     hp: 'M', mp: 'L', atk: 'M', def: 'L', mag: 'L', res: 'L', spd: 'H', eva: 'H', move: 5, jump: 3, brv: 60, weapon: 'dagger',
               abilities: ['attack', 'steal_weapon', 'pilfer', 'beguile', 'dash_thrust', 'phantom_cut'], reaction: 'caution', support: 'nimble', movement: 'move_plus2', packed: true },
  earthshaper: { name: "Moldador da Terra",  role: "Dano de terreno", hp: 'M', mp: 'M', atk: 'M', def: 'M', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 3, brv: 65, weapon: 'sword',
               abilities: ['attack', 'earthsong', 'cataclysm', 'tremor', 'wildfire', 'tide_pull'], reaction: 'tidal_retort', support: 'natures_blessing', movement: 'terrain_walker', packed: true },
  wyrmlancer:   { name: "Lanceiro Dracônico",    role: "Dano móvel",  hp: 'H', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'M', eva: 'L', move: 4, jump: 4, brv: 70, weapon: 'spear',
               abilities: ['attack', 'jump', 'leech_lance', 'fire_breath', 'wyrmkiller'], reaction: 'dragonheart', support: 'equip_spears', movement: 'ignore_height', packed: true },
  ninja:     { name: 'Ninja',      role: "Dano rápido",    hp: 'M', mp: 'L', atk: 'H', def: 'L', mag: 'L', res: 'L', spd: 'H', eva: 'H', move: 4, jump: 4, brv: 60, weapon: 'dagger',
               abilities: ['attack', 'throw', 'fire_veil', 'earth_veil', 'unspell', 'vanish', 'shadow_step'], reaction: 'shadowstep', support: 'dual_wield', movement: 'shinobi_stride', packed: true },
  blademaster:   { name: "Mestre da Lâmina",    role: "Híbrido",      hp: 'H', mp: 'M', atk: 'H', def: 'M', mag: 'M', res: 'M', spd: 'L', eva: 'L', move: 4, jump: 2, brv: 70, weapon: 'katana',
               abilities: ['attack', 'wrath_draw', 'rain_blade', 'blade_veil', 'night_edge', 'rank_break'], reaction: 'blade_catch', support: 'doublehand', movement: 'unyielding_step', packed: true },
  conjurer:  { name: "Invocador",   role: "Magia em área",   hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'M', spd: 'L', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'rod',
               abilities: ['attack', 'pyrelord', 'frost_maiden', 'storm_elder', 'hearthling', 'gemfox', 'wyrm_sovereign', 'comet_fall'], reaction: 'mp_restore', support: 'half_mp', movement: 'float_move', packed: true },
  mystic:    { name: "Místico",     role: "Enfraquecedor",    hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'M', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'staff',
               abilities: ['attack', 'blind', 'silence', 'sleep', 'life_drain', 'dispel', 'mind_spike'], reaction: 'absorb_mp', support: 'defense_boost', movement: 'spirit_walk', packed: true },
  paladin:   { name: "Paladino",    role: "Defensor sagrado",   hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 75, weapon: 'sword', shield: true,
               abilities: ['attack', 'nurse', 'cover', 'holy_blade', 'saint_cross', 'holy_cross', 'verdict'], reaction: 'guardian', support: 'equip_shields', movement: 'heavy_stride', packed: true },
  // R12 HERO JOB. Aldric's own job, held by no one else (progression.HERO_JOBS): a Knight who swore the Ember Oath at
  // Hollin. The Knight chassis with the two things that kept Aldric the company's weakest damage dealer through R11
  // (dmg 30-89 a battle in campaignsim, below every other front-liner) taken off it: SPD L (he acted ~2/3 as often as
  // the Wyrmlancer and arrived after fights were decided) and a kit of x0.5 rends. SPD M, MOVE 4, MAG M for the fire in
  // his sword, and a free signature so he never spends a turn waiting on MP. No art of its own: it wears the knight
  // sheet (`spriteOf`), so the units item never sees a new roster key.
  oathknight: { name: "Cavaleiro do Juramento", role: "Vanguarda", hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 75, weapon: 'sword', shield: true,
               abilities: ['attack', 'oathfire', 'oath_charge', 'rallying_oath', 'cinder_arc', 'unbroken_oath'], reaction: 'counter', support: 'fortify', movement: 'vanguard', packed: true, hero: true, spriteOf: 'knight' },
  battlemage:   { name: "Mago de Batalha",   role: "Mago híbrido", hp: 'M', mp: 'M', atk: 'M', def: 'M', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 60, weapon: 'rapier',
               abilities: ['attack', 'rm_fire', 'rm_blizzard', 'rm_thunder', 'rm_cure', 'rm_sleep', 'barrier', 'chain_frost', 'duelist'], reaction: 'riposte', support: 'doublecast', movement: 'runners_grace', packed: true },
  beastsage:  { name: "Sábio das Bestas",  role: "Adaptável",    hp: 'M', mp: 'M', atk: 'M', def: 'M', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 65, weapon: 'sword',
               abilities: ['attack', 'brute_jab', 'stalwart_ward', 'soothing_gale', 'rancid_breath', 'soul_trade'], reaction: 'bestial_instinct', support: 'learn', movement: 'beast_path', packed: true },
  gunner:    { name: "Atirador",     role: "Efeitos à distância", hp: 'L', mp: 'L', atk: 'M', def: 'L', mag: 'L', res: 'L', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 60, weapon: 'gun',
               abilities: ['attack', 'fireshot', 'boltshot', 'iceshot', 'stopshot', 'blindshot', 'chargeshot', 'ember_lance'], reaction: 'return_fire', support: 'eye_for_distance', movement: 'gunslingers_perch', packed: true },
  // Balance pass: mp L -> M, the same diagnosis as the Guardian. Every one of the Juggler's six cards costs MP
  // (6-12 each) against a 24 MP pool that starts half full, so the bottom class of the roster (37.9%) got two or
  // three actions a battle out of a kit built on volume. Nothing about a trickster is in the pool size.
  juggler:   { name: "Malabarista",    role: "Trapaceiro",   hp: 'L', mp: 'M', atk: 'M', def: 'L', mag: 'M', res: 'M', spd: 'H', eva: 'H', move: 4, jump: 3, brv: 60, weapon: 'dagger',
               abilities: ['attack', 'ring', 'dagger_throw', 'firebomb', 'ball', 'smile', 'file_break'], reaction: 'catch', support: 'trickster', movement: 'acrobat', packed: true },
  assassin:  { name: "Assassino",   role: "Atacante",     hp: 'L', mp: 'M', atk: 'H', def: 'L', mag: 'M', res: 'L', spd: 'H', eva: 'H', move: 4, jump: 3, brv: 60, weapon: 'katana',
               abilities: ['attack', 'shadowbind', 'nightmare', 'mute_needle', 'chill_needle', 'ruin_strike', 'execute', 'backlash'], reaction: 'reflex', support: 'assassinate', movement: 'shadow_step', packed: true },
  // Balance pass: mp L -> M. Third class with the same shape as the Guardian and the Juggler, and the pattern is
  // measurable across the roster: an mp-L class whose kit has a FREE core (Archer's Aim, Hunter's Longshot, Ninja's
  // Throw, Wyrmlancer's Jump, Monk's Inner Calm) sits at 48-62%, and an mp-L class where EVERY option is paid (Guardian,
  // Juggler, Dread Knight) sat at 38-39%. The Dread Knight's five cards cost 4/6/12/15/0 against a 24 MP pool.
  dreadknight: { name: "Cavaleiro do Medo", role: "Defensor debilitante", hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 75, weapon: 'sword',
               abilities: ['attack', 'fearful_impact', 'dread_strike', 'soul_reave', 'intimidate', 'siphon_arc'], reaction: 'frightful_presence', support: 'fortify', movement: 'menacing_advance', packed: true },
  runesword: { name: "Espada Rúnica", role: "Espada mágica", hp: 'M', mp: 'M', atk: 'M', def: 'M', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 3, brv: 65, weapon: 'spear', shield: true,
               abilities: ['attack', 'spellstrike', 'rune_shield', 'rf_heal', 'rf_fire', 'rf_ice', 'rf_lightning', 'pack_tactics', 'lodestone'], reaction: 'spell_ward', support: 'rampart_aura', movement: 'vanguard', packed: true },
  warlock:   { name: "Bruxo",    role: "Maldições sombrias", hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'M', spd: 'L', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'rod',
               abilities: ['attack', 'word_of_pain', 'meditate', 'curse', 'charm_spell', 'hex'], reaction: 'malediction', support: 'arcane_reservoir', movement: 'fell_approach', packed: true },
  // Ported from the prototype. Stat letters are the prototype's raw numbers put back through the tier cut points these tables imply
  // (hp L<28/M28-35/H>=36, mp L<12/M12-19/H>=20, atk L<7/M7-9/H>=10, def L<=4/M5/H>=6, mag L<6/M6-9/H>=10,
  // res L<5/M5-7/H>=8, spd L<7/M7-8/H>=9, eva L<10/M10-14/H>=15). MOVE and BRV carry over 1:1; JUMP does not —
  // the prototype hands out 2-5 where this roster runs 1-4, so JUMP is set from the neighbour that shares the class's build.
  // Balance pass: mp L -> M, and MOVE 4 dropped off the Hunter above. A 24 MP pool bought the Guardian two casts a
  // battle out of a four-ability list that is entirely MP, which is why it sat at 38% while taking the least damage
  // per death of any front-liner: it survived and did nothing. Nothing about the bulwark identity is in the pool.
  guardian:  { name: "Guardião",   role: "Baluarte",     hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'L', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 75, weapon: 'sword', shield: true,
               // the prototype's Tower Shield is not a weapon here: `shield: true` is what pays it (DEF +2, EVA +5 in stat()).
               abilities: ['attack', 'fearful_impact', 'last_stand', 'protect', 'shock_ring'], reaction: 'aegis', support: 'defense_boost', movement: 'unyielding_step', packed: true },
  // Balance pass: atk H -> M. The Hunter shipped at 72.8% win / 400 dmg per game over 1,800 battles, 15 points
  // clear of the next class, and the surplus was raw swing, not reach: it kept MOVE 6, a 7-tile Tracker reach and
  // SPD H while ALSO hitting harder than every melee class. M is the Archer's tier — the skirmisher out-ranges and
  // out-runs the bowman, it does not also out-hit him.
  hunter:    { name: "Caçador",     role: "Combatente móvel",  hp: 'M', mp: 'L', atk: 'M', def: 'L', mag: 'L', res: 'L', spd: 'H', eva: 'M', move: 4, jump: 3, brv: 65, weapon: 'bow',
               abilities: ['attack', 'longshot', 'twin_shot', 'leg_shot', 'railshot', 'opening_gambit', 'scatter'], reaction: 'reflex', support: 'tracker', movement: 'move_plus1', packed: true },
  blacksmith:{ name: "Ferreiro", role: "Suporte da forja", hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 75, weapon: 'hammer',
               abilities: ['attack', 'temper_blade', 'ward_plate', 'quench', 'slag_shot', 'armor_pierce', 'forge_hammer'], reaction: 'caution', support: 'healing_boost', movement: 'heavy_stride', packed: true, resist: ['fire'] },
  necromancer:{ name: "Necromante", role: "Mago morto-vivo", hp: 'L', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'H', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 55, weapon: 'staff',
               // Fell Approach is the kit's engine: it poisons everything the necromancer walks past, which is what
               // arms a Zombie ally's Salt the Wound. Absorbs dark like the undead it raises, and burns for holy.
               abilities: ['attack', 'grave_bolt', 'animate_dead', 'mana_burn', 'life_drain', 'curse', 'dread_touch'], reaction: 'malediction', support: 'arcane_reservoir', movement: 'fell_approach', packed: true,
               absorb: ['dark'], weak: ['holy'] },
  // Monsters (team B roster). Elemental affinities follow the genre conventions.
  // Balance pass: wyrm hpMul 1.45 -> 1.35 (217 -> 202 HP), same argument the Behemoth pass used —
  // a 62% win / 19-deaths-per-42-games body anchoring the shipped default roster's B side, while the
  // default matchup's A side sat at 33% over 200 seeds (band floor 35). Zombie 1.45 (174 HP vs the
  // Skeleton's 195) is untouched: that ratio is the port spec.
  skeleton:  { name: "Esqueleto",   role: "Morto-vivo",      hp: 'H', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 70, weapon: 'sword', monster: true, packed: true,
               abilities: ['attack', 'bone_throw', 'dread_touch'], reaction: 'counter', support: 'undead', movement: 'move_plus1', absorb: ['dark'], weak: ['fire', 'holy'], immune: ['poison'], hpMul: 1.3 },
  wyrm:      { name: "Dragão-serpente",       role: "Dragão",      hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'L', eva: 'L', move: 4, jump: 3, brv: 80, weapon: 'fang', monster: true, packed: true, dragon: true,
               abilities: ['attack', 'fire_breath', 'tail_sweep', 'frost_line'], reaction: 'dragonheart', support: 'fortify', movement: 'ignore_height', absorb: ['fire'], weak: ['ice'], hpMul: 1.35, atkMul: 1.2 },
  cockatrice:{ name: "Cocatriz", role: "Besta",       hp: 'M', mp: 'L', atk: 'M', def: 'L', mag: 'L', res: 'L', spd: 'H', eva: 'H', move: 5, jump: 5, brv: 60, weapon: 'claw', monster: true, packed: true,
               abilities: ['attack', 'shriek', 'feather_dart'], reaction: 'reflex', support: 'nimble', movement: 'acrobat', weak: ['thunder'], resist: ['earth'] },
  ghost:     { name: "Fantasma",      role: "Morto-vivo",      hp: 'M', mp: 'H', atk: 'L', def: 'L', mag: 'H', res: 'H', spd: 'M', eva: 'H', move: 4, jump: 2, brv: 65, weapon: 'claw', monster: true, packed: true,
               abilities: ['attack', 'dread_touch', 'life_drain', 'swap'], reaction: 'absorb_mp', support: 'undead', movement: 'float_move', absorb: ['dark'], weak: ['holy', 'fire'], immune: ['poison'] },
  werewolf:  { name: "Lobisomem",   role: "Besta",       hp: 'H', mp: 'L', atk: 'H', def: 'M', mag: 'L', res: 'L', spd: 'H', eva: 'M', move: 5, jump: 4, brv: 75, weapon: 'claw', monster: true, packed: true,
               abilities: ['attack', 'rend_claw', 'howl'], reaction: 'counter', support: 'martial_arts', movement: 'acrobat', hpMul: 1.15 },
  // Balance pass: hp M -> H, def L -> M. The Ash Hound was the worst unit in the game at 34.9% and 5% survival —
  // a two-ability chaser with a caster's armour that reached the enemy line one turn early and died there. It is
  // still the lesser beast (the Werewolf keeps atk H, a third ability and its own hpMul), just no longer free JP.
  hound:     { name: "Cão das Cinzas",  role: "Besta",       hp: 'H', mp: 'L', atk: 'M', def: 'M', mag: 'L', res: 'L', spd: 'H', eva: 'M', move: 5, jump: 3, brv: 70, weapon: 'fang', monster: true, packed: true,
               abilities: ['attack', 'rend_claw'], reaction: 'counter', support: 'nimble', movement: 'move_plus1', resist: ['fire'] },
  // MOVE 2 with SPD L meant the Treant reached the fight after it was decided (38%, 231 damage taken a game); MOVE 3
  // is still the slowest walk on the board. JUMP stays at 1: it is the ONLY JUMP-1 row in the live roster, and
  // tools/mapcheck.mjs's parity sweep uses it to cover the 2h tier (raising it to 2 trades a within-noise +2.6% for
  // a `parity.no-probe` warning on every map).
  treant:    { name: "Ent",     role: "Baluarte",     hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 1, brv: 80, weapon: 'claw', monster: true, packed: true,
               abilities: ['attack', 'tail_sweep', 'root_snare', 'rescue_swap'], reaction: 'counter', support: 'fortify', movement: 'terrain_walker', weak: ['fire'], resist: ['water', 'earth'], hpMul: 1.5 },
  // Balance pass: atk M -> H alongside the def M -> H below. The Zombie stayed the roster's floor (37%) after both
  // earlier passes because it is slow (SPD L, MOVE 3), carries TWO elemental weaknesses and hit for 69 damage a
  // game. ATK H is the Skeleton's tier; the Zombie is still the lesser undead on 174 HP against the Skeleton's 195.
  zombie:    { name: "Zumbi",     role: "Morto reanimado", hp: 'M', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 50, weapon: 'claw', monster: true, packed: true,
               // hpMul is not decoration: the prototype puts the zombie at 0.94 of a skeleton, and a literal hp:'M' against
               // this tree's hpMul-inflated monsters lands it at 0.62. 1.45 restores 174 HP, 0.89 of the skeleton.
               // Balance pass: def M -> H and reaction counter -> malediction. The Zombie ate 240 damage a game, more
               // than anything without a dragon's hpMul, and its signature Salt the Wound fired 57 times in 1,800
               // battles because NOTHING on its own side reliably poisons. Malediction poisons whoever melees it —
               // and at 240 damage taken a game that is the most-triggered reaction slot on the board — so the
               // exploit arms itself off the one thing the Zombie is guaranteed to do: get hit.
               abilities: ['attack', 'rend_claw', 'dread_touch', 'salt_wound'], reaction: 'malediction', support: 'undead', movement: 'move_plus1', absorb: ['dark'], weak: ['fire', 'holy'], immune: ['poison'], hpMul: 1.45 },
  behemoth:  { name: "Beemote",   role: "Brutamontes",       hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'M', eva: 'L', move: 4, jump: 3, brv: 80, weapon: 'claw', monster: true, packed: true,
               // hpMul 1.5 -> 1.38 (225 -> 207 HP): the Behemoth topped the roster at 67.6% while absorbing 380 damage a
               // game, which is a boss's stat line inside a pool the sim drafts five at a time. Still the largest
               // body on the board — the Treant's 1.5 stays, because a Treant cannot chase anything.
               abilities: ['attack', 'fire_breath', 'tail_sweep', 'rend_claw', 'blood_pact'], reaction: 'dragonheart', support: 'fortify', movement: 'ignore_height', absorb: ['fire'], weak: ['ice'], hpMul: 1.38, atkMul: 1.15 },
  // ---- Chapter II (content owner). `campaign: true` keeps these out of PACKED_CLASSES, so the balance sims' random drafts
  // (sim.mjs roster=packed / randmirror) stay the shipped pool; the campaign fields them by name.
  // BELLWARDEN: the Crown's bell-ringing exorcists, and a job the company can learn once a Cleric has walked with the
  // dead (progression UNLOCKS: Cleric Lv 3 + Mystic Lv 1). A holy caster with a mid-weight body: it rings the bell
  // in melee reach as often as from the back, so HP/DEF M, and its free signature Knell keeps it from waiting on MP.
  bellwarden: { name: "Guardião do Sino", role: "Exorcista", hp: 'M', mp: 'H', atk: 'L', def: 'M', mag: 'H', res: 'H', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 65, weapon: 'staff',
               abilities: ['attack', 'knell', 'vesper', 'toll_of_rest', 'bell_ward', 'great_knell', 'toll_the_dead'], reaction: 'mana_shield', support: 'healing_boost', movement: 'pilgrims_step', packed: true, campaign: true, resist: ['holy'] },
  // Enemy-only human: the Crown's plague-masked field surgeons. No UNLOCKS row, so never a job.
  chirurgeon: { name: "Cirurgião", role: "Cirurgião de campo", hp: 'M', mp: 'M', atk: 'M', def: 'L', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 2, brv: 60, weapon: 'dagger',
               abilities: ['attack', 'field_dressing', 'miasma', 'bloodletting', 'purify'], reaction: 'caution', support: 'healing_boost', movement: 'move_plus1', packed: true, campaign: true, immune: ['poison'] },
  wendigo:   { name: 'Wendigo',    role: "Besta do gelo", hp: 'H', mp: 'M', atk: 'H', def: 'M', mag: 'M', res: 'M', spd: 'M', eva: 'M', move: 4, jump: 3, brv: 75, weapon: 'claw', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'rend_claw', 'frost_line', 'rime_roar'], reaction: 'counter', support: 'fortify', movement: 'terrain_walker', absorb: ['ice'], weak: ['fire'], hpMul: 1.3 },
  vampire:   { name: "Vampiro",    role: "Senhor da noite",  hp: 'H', mp: 'H', atk: 'M', def: 'M', mag: 'H', res: 'H', spd: 'M', eva: 'M', move: 4, jump: 3, brv: 80, weapon: 'claw', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'blood_kiss', 'grave_bolt', 'charm_spell', 'crimson_rain'], reaction: 'absorb_mp', support: 'arcane_focus', movement: 'float_move', absorb: ['dark'], weak: ['holy'], immune: ['poison'], hpMul: 1.25 },
  gloomhound:{ name: "Cérbero Sombrio", role: "Brutamontes",   hp: 'H', mp: 'M', atk: 'H', def: 'H', mag: 'M', res: 'M', spd: 'M', eva: 'L', move: 4, jump: 3, brv: 80, weapon: 'fang', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'rend_claw', 'umbral_breath', 'howl'], reaction: 'counter', support: 'fortify', movement: 'ignore_height', absorb: ['dark'], weak: ['holy'], hpMul: 1.35, atkMul: 1.1 },
  colossus:  { name: "Colosso",   role: "Titã",       hp: 'H', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 90, weapon: 'claw', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'titan_slam', 'quake_stomp', 'boulder_hurl'], reaction: 'counter', support: 'fortify', movement: 'unyielding_step', resist: ['earth'], weak: ['thunder'], hpMul: 1.9, atkMul: 1.15 },
  ossuary:   { name: "Roda do Ossário", role: "Construto", hp: 'H', mp: 'M', atk: 'M', def: 'H', mag: 'M', res: 'L', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 90, weapon: 'claw', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'bone_throw', 'grave_wheel', 'dread_touch'], reaction: 'counter', support: 'undead', movement: 'move_plus1', absorb: ['dark'], weak: ['holy'], immune: ['poison'], hpMul: 1.4 },
  // The two packed monster sheets that never had a class (roster.js boar / beetle). Siege beasts the foundry harnesses.
  boar:      { name: "Javali de Cerco", role: "Investidor",  hp: 'H', mp: 'L', atk: 'H', def: 'H', mag: 'L', res: 'L', spd: 'M', eva: 'L', move: 4, jump: 2, brv: 80, weapon: 'fang', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'gore_charge', 'tusk_toss'], reaction: 'counter', support: 'fortify', movement: 'move_plus1', resist: ['earth'], weak: ['ice'], hpMul: 1.25 },
  beetle:    { name: "Quebra-Cercos", role: "Armadura", hp: 'H', mp: 'L', atk: 'M', def: 'H', mag: 'L', res: 'M', spd: 'L', eva: 'L', move: 3, jump: 2, brv: 85, weapon: 'claw', monster: true, packed: true, campaign: true,
               abilities: ['attack', 'horn_ram', 'carapace'], reaction: 'counter', support: 'fortify', movement: 'unyielding_step', resist: ['earth', 'fire'], weak: ['thunder'], hpMul: 1.45 },
};

export const CLASSES = {};
for (const k in RAW) {
  const r = RAW[k]; const c = { id: k, ...r };
  for (const s of ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'eva']) c[s] = T[s][r[s]];
  if (r.hpMul) c.hp = Math.round(c.hp * r.hpMul); if (r.atkMul) c.atk = Math.round(c.atk * r.atkMul);
  c.weapon = W[r.weapon]; c.sprite = spriteFor(r.spriteOf || k); const h = heightFor(r.spriteOf || k); if (h) c.height = h;
  c.absorb = r.absorb || []; c.weak = r.weak || []; c.resist = r.resist || []; c.immune = r.immune || [];
  CLASSES[k] = c;
}
// Hero jobs (one named unit's own job) stay out of the random-draft pools the balance sims draw from.
export const PACKED_CLASSES = Object.keys(CLASSES).filter((k) => CLASSES[k].packed && !CLASSES[k].hero && !CLASSES[k].campaign);

// ---- Abilities. kind: phys | mag | heal | buff | debuff | raise | drain | special.
// range: number or 'w' (equipped weapon). area: radius (A0 single tile). ct: charge ticks. mult: weapon multiplier. wp: fixed WP. power: spell power.
// acc: base accuracy; physical hits subtract facing-adjusted EVA (§2.2). status: {id, chance} or list. line: hits every tile in a straight line.
// pierce: {def,res} soak ignored before subtraction. opener: × multiplier against an undamaged target. exploit: {status,mult} × multiplier against a target carrying that status. drainMp: MP torn from the victim to the caster.
// hits: N separate swings, each soaking DEF on its own. execute/blood/duelist/allyBonus: further conditional × multipliers (§5.2). recoil/hpCost: HP the caster pays. ctDmg: CT knocked off the victim's clock.
// trueDamage: ignores DEF/RES and therefore Protect/Shell. falloff: × multiplier off the anchor tile. chain: {jumps,range,falloff} arcs to the nearest further foes. cross/row/column/ring: tile-anchored shapes (see shapeTiles).
// dual: {swap|ctSwap|hpSwap} two unit picks in range (dualTeam: 'foes'|'allies'; Engine.resolve early-out, no hit roll). pull: {radius,steps} drag bodies toward the anchor before the blast. blink/dash/teleportHit: caster relocation resolved before the windup. scatter: victim to a random free adjacent tile.
// Port-spec conversions: minRange (minimum Manhattan distance, targetTiles), heal (flat heal amount, alias of flat; a heal record may also carry only `mult` = the prototype's MAG×mult form), cures (alias of cure).
export const ABILITIES = {
  // ---- Chapter II (content owner) ----
  // Bellwarden (Knells). Knell is the free-ish signature; Toll the Dead is the Crown's answer to a lost fight: every fallen
  // ally in A2 stands back up at 40% (the boss's 'second wave').
  knell:        { name: "Toque Fúnebre", kind: 'mag', mp: 6, range: 4, area: 1, power: 7, acc: 100, element: 'holy', vfx: 'holy', pose: 'cast', desc: "SP 7 sagrado, A1" },
  vesper:       { name: "Vésperas", kind: 'heal', mp: 10, range: 3, area: 1, power: 9, allyOnly: true, vfx: 'cure', pose: 'cast', desc: "SP 9 de cura aos aliados, A1" },
  toll_of_rest: { name: "Toque do Repouso", kind: 'debuff', mp: 10, range: 4, area: 1, acc: 60, ct: 2, status: 'sleep', vfx: 'debuff', pose: 'cast', desc: "Sono 60%, A1" },
  bell_ward:    { name: "Proteção do Sino", kind: 'buff', mp: 10, range: 3, area: 1, status: 'shell', ct: 1, ally: true, vfx: 'buff', pose: 'cast', desc: "RES +33% por 3 turnos, A1" },
  great_knell:  { name: "Grande Toque Fúnebre", kind: 'mag', mp: 22, range: 4, area: 2, power: 11, acc: 100, ct: 4, element: 'holy', vfx: 'holy', pose: 'cast', desc: "SP 11 sagrado, A2" },
  toll_the_dead:{ name: "Toque dos Mortos", kind: 'raise', mp: 24, range: 3, area: 2, pct: 0.4, ct: 3, ally: true, vfx: 'holy', pose: 'cast', desc: "Cada aliado caído em A2 revive com 40% de HP" },
  // Chirurgeon
  field_dressing:{ name: "Curativo de Campo", kind: 'heal', mp: 6, range: 3, area: 0, power: 9, ally: true, vfx: 'cure', pose: 'cast', desc: "SP 9 de cura" },
  miasma:       { name: 'Miasma', kind: 'mag', mp: 10, range: 4, area: 1, power: 5, acc: 100, status: { id: 'poison', chance: 70 }, vfx: 'debuff', pose: 'cast', desc: "SP 5 + Veneno 70%, A1" },
  bloodletting: { name: "Sangria", kind: 'phys', mp: 5, range: 1, area: 0, mult: 1.0, exploit: { status: 'poison', mult: 1.6 }, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', desc: "WP x1.6 contra um inimigo envenenado" },
  // Chapter II monsters
  rime_roar:    { name: "Rugido Gélido", kind: 'debuff', mp: 8, range: 0, area: 2, acc: 55, enemyOnly: true, status: 'slow', vfx: 'ice', pose: 'cast', desc: "Lentidão em inimigos próximos, 55%" },
  blood_kiss:   { name: "Beijo de Sangue", kind: 'mag', mp: 4, range: 1, area: 0, power: 10, acc: 100, element: 'dark', drain: 1.0, vfx: 'debuff', pose: 'attack', desc: "SP 10 sombrio, drena o dano causado" },
  crimson_rain: { name: "Chuva Carmesim", kind: 'mag', mp: 20, range: 4, area: 2, power: 10, acc: 100, ct: 3, element: 'dark', enemyOnly: true, vfx: 'debuff', pose: 'cast', desc: "SP 10 sombrio aos inimigos, A2" },
  umbral_breath:{ name: "Sopro Sombrio", kind: 'mag', mp: 12, range: 4, area: 0, line: 4, power: 9, acc: 100, element: 'dark', status: { id: 'blind', chance: 40 }, vfx: 'debuff', pose: 'cast', desc: "SP 9 sombrio, linha 4 + Cegueira 40%" },
  titan_slam:   { name: "Golpe Titânico", kind: 'phys', mp: 0, range: 1, area: 0, mult: 1.5, acc: 100, weaponHit: true, knockback: 1, vfx: 'bash', pose: 'attack', desc: "WP x1.5 + empurrão" },
  quake_stomp:  { name: "Pisada Sísmica", kind: 'phys', mp: 8, range: 0, area: 2, mult: 0.8, acc: 100, enemyOnly: true, element: 'earth', vfx: 'quake', pose: 'attack2', desc: "WP x0.8 de terra a cada inimigo em A2" },
  boulder_hurl: { name: "Arremesso de Rocha", kind: 'phys', mp: 6, range: 4, minRange: 2, area: 0, wp: 8, acc: 100, ranged: true, thrown: true, vfx: 'stone', pose: 'attack2', desc: "WP 8 à distância, R2-4" },
  grave_wheel:  { name: "Roda Sepulcral", kind: 'phys', mp: 6, range: 3, area: 0, line: 3, mult: 1.1, acc: 100, vfx: 'bash', pose: 'attack', desc: "WP x1.1, rola por uma linha de 3" },
  gore_charge:  { name: "Investida Brutal", kind: 'phys', mp: 0, range: 4, area: 0, mult: 1.2, acc: 100, weaponHit: true, dash: true, vfx: 'bash', pose: 'attack', desc: "Investida até adjacente, WP x1.2" },
  tusk_toss:    { name: "Arremesso de Presas", kind: 'phys', mp: 4, range: 1, area: 0, mult: 1.0, acc: 100, weaponHit: true, knockback: 1, ctDmg: 20, vfx: 'bash', pose: 'attack2', desc: "WP x1.0 + empurrão, CT -20" },
  horn_ram:     { name: "Chifrada", kind: 'phys', mp: 0, range: 1, area: 0, mult: 1.3, acc: 100, weaponHit: true, pierce: { def: 6 }, vfx: 'bash', pose: 'attack', desc: "WP x1.3, ignora 6 DEF" },
  carapace:     { name: "Carapaça", kind: 'buff', mp: 6, range: 0, area: 0, self: true, status: 'protect', vfx: 'buff', pose: 'cast', desc: "Proteção em si, 3 turnos" },
  // basic
  attack:       { name: "Atacar", kind: 'phys', mp: 0, range: 'w', area: 0, mult: 1.0, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack' },
  // Footman
  focus:        { name: "Concentração", kind: 'buff', mp: 0, range: 0, area: 0, self: true, mod: { atkMod: 1 }, vfx: 'buff', pose: 'cast', desc: "ATK +1 (acumula até +3)" },
  yell:         { name: "Grito", kind: 'buff', mp: 4, range: 3, area: 0, ally: true, mod: { spdMod: 1 }, vfx: 'buff', pose: 'cast', desc: "SPD +1 por 3 turnos" },
  // 727 casts a run for 9 damage each: WP 3 against the Footman's mid ATK is under a third of its own swing, so the
  // starter class's only ranged option was a way to waste a turn. WP 5 is still the weakest thrown record here.
  sling_stone:  { name: "Pedrada", kind: 'phys', mp: 0, range: 4, area: 0, wp: 5, acc: 100, ranged: true, thrown: true, knockback: 1, vfx: 'stone', pose: 'attack2', desc: "WP 5, empurrão 1" },
  first_aid:    { name: "Primeiros Socorros", kind: 'heal', mp: 0, range: 1, area: 0, pct: 0.15, cure: ['poison', 'blind'], ally: true, vfx: 'cure', pose: 'cast', desc: "Cura 15%, remove Veneno/Cegueira" },
  // Apothecary (items; range 1 → 4 with Throw Item)
  potion:       { name: "Poção", kind: 'heal', mp: 0, range: 1, area: 0, flat: 40, item: true, ally: true, vfx: 'cure', pose: 'cast', desc: "Cura 40 HP" },
  greater_potion:    { name: "Poção Maior", kind: 'heal', mp: 0, range: 1, area: 0, flat: 100, item: true, ally: true, vfx: 'cure', pose: 'cast', desc: "Cura 100 HP" },
  ember_plume: { name: "Pluma de Brasa", kind: 'raise', mp: 0, range: 1, area: 0, pct: 0.1, item: true, ally: true, vfx: 'cure', pose: 'cast', desc: "Revive com 10% de HP" },
  remedy:       { name: "Remédio", kind: 'heal', mp: 0, range: 1, area: 0, cureAll: true, item: true, ally: true, vfx: 'cure', pose: 'cast', desc: "Cura todos os efeitos negativos" },
  mana_tonic:        { name: "Tônico de Mana", kind: 'heal', mp: 0, range: 1, area: 0, mpFlat: 30, item: true, ally: true, vfx: 'buff', pose: 'cast', desc: "Restaura 30 MP" },
  // Knight
  rend_armor:   { name: "Romper Armadura", kind: 'phys', mp: 4, range: 1, area: 0, mult: 0.5, acc: 100, weaponHit: true, mod: { defMod: -3 }, vfx: 'slash', pose: 'attack', desc: 'WP ×0.5, DEF −3' },
  rend_weapon:  { name: "Romper Arma", kind: 'phys', mp: 4, range: 1, area: 0, mult: 0.5, acc: 100, weaponHit: true, mod: { atkMod: -3 }, vfx: 'slash', pose: 'attack', desc: 'WP ×0.5, ATK −3' },
  // Rend Armor pays out once per physical ally that can reach the target and costs 4 MP; Speed Rent pays once and
  // cost 8, so the greedy argmax never reached it (27 uses in 1,800). 5 MP.
  rend_speed:   { name: "Reduzir Velocidade", kind: 'phys', mp: 5, range: 1, area: 0, mult: 0.5, acc: 100, weaponHit: true, mod: { spdMod: -2 }, vfx: 'slash', pose: 'attack', desc: 'WP ×0.5, SPD −2' },
  shield_bash:  { name: "Golpe de Escudo", kind: 'phys', mp: 6, range: 1, area: 0, mult: 1.0, acc: 100, weaponHit: true, knockback: 1, vfx: 'bash', pose: 'attack2', desc: "WP ×1.0 + empurrão" },
  // Archer
  aim:          { name: "Mirar", kind: 'phys', mp: 0, range: 'w', area: 0, mult: 1.5, acc: 100, ct: 2, weaponHit: true, ranged: true, vfx: 'arrow', pose: 'attack', desc: 'WP ×1.5, CT 2' },
  focused_shot: { name: "Tiro Preciso", kind: 'phys', mp: 6, range: 'w', area: 0, mult: 2.0, acc: 100, ct: 4, ignoreEva: true, ranged: true, vfx: 'arrow', pose: 'attack', desc: "WP ×2.0, não erra, CT 4" },
  leg_shot:     { name: "Tiro nas Pernas", kind: 'phys', mp: 8, range: 'w', area: 0, mult: 0.8, acc: 100, weaponHit: true, ranged: true, status: { id: 'immobilize', chance: 100, turns: 2 }, vfx: 'arrow', pose: 'attack2', desc: "WP ×0.8 + Imobilização" },
  arm_shot:     { name: "Tiro nos Braços", kind: 'phys', mp: 8, range: 'w', area: 0, mult: 0.8, acc: 100, weaponHit: true, ranged: true, status: { id: 'disable', chance: 100, turns: 1 }, vfx: 'arrow', pose: 'attack2', desc: "WP ×0.8 + Incapacidade" },
  // Monk
  ki_burst:    { name: "Explosão de Ki", kind: 'phys', mp: 12, range: 3, area: 0, wp: 6, acc: 100, line: 3, vfx: 'bash', pose: 'cast', desc: "WP 6, linha 3" },
  ground_rend:  { name: "Ruptura do Solo", kind: 'phys', mp: 16, range: 5, area: 0, wp: 5, acc: 100, line: 5, ground: true, element: 'earth', vfx: 'quake', pose: 'cast', desc: "WP 5, linha 5, apenas no solo" },
  inner_calm:       { name: "Calma Interior", kind: 'heal', mp: 0, range: 0, area: 1, pct: 0.2, mpPct: 0.1, ally: true, vfx: 'cure', pose: 'cast', desc: "Cura 20% HP + 10% MP, em si e adjacentes" },
  revive:       { name: "Reviver", kind: 'raise', mp: 10, range: 1, area: 0, pct: 0.2, ally: true, vfx: 'cure', pose: 'cast', desc: "Revive com 20% de HP" },
  // x0.8 means a sweep that catches ONE enemy is a worse punch than a punch, and the Monk is rarely boxed in by two:
  // 21 casts in 1,800 battles. x1.0 makes it break even on one body and pay on two, which is the shape it wants.
  whirl_fist:    { name: "Punho Giratório", kind: 'phys', mp: 6, range: 0, area: 1, mult: 1.0, acc: 100, enemyOnly: true, vfx: 'bash', pose: 'attack2', desc: "WP ×1.0 aos inimigos adjacentes" },
  // Cleric
  cure:         { name: "Curar", kind: 'heal', mp: 6, range: 4, area: 1, power: 8, ct: 2, vfx: 'cure', pose: 'cast', desc: "SP 8 de cura" },
  mending_light:         { name: "Luz Restauradora", kind: 'heal', mp: 12, range: 4, area: 2, power: 14, ct: 3, vfx: 'cure', pose: 'cast', desc: "SP 14 de cura" },
  raise:        { name: "Ressuscitar", kind: 'raise', mp: 12, range: 4, area: 0, pct: 0.3, ct: 3, ally: true, vfx: 'cure', pose: 'cast', desc: "Revive com 30% de HP" },
  protect:      { name: "Proteção", kind: 'buff', mp: 8, range: 4, area: 1, status: 'protect', ct: 2, ally: true, vfx: 'buff', pose: 'cast', desc: "DEF +33% por 3 turnos" },
  purify:        { name: "Purificar", kind: 'heal', mp: 10, range: 4, area: 1, cureAll: true, ct: 1, ally: true, vfx: 'cure', pose: 'cast', desc: "Cura todos os efeitos negativos" },
  holy:         { name: "Sagrado", kind: 'mag', mp: 32, range: 4, area: 0, power: 20, acc: 100, ct: 5, element: 'holy', vfx: 'holy', pose: 'cast', desc: "SP 20 sagrado" },
  // Sorcerer
  fire:         { name: "Fogo", kind: 'mag', mp: 8, range: 4, area: 1, power: 10, acc: 100, ct: 2, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 10 de fogo" },
  blizzard:     { name: "Nevasca", kind: 'mag', mp: 8, range: 4, area: 1, power: 10, acc: 100, ct: 2, element: 'ice', vfx: 'ice', pose: 'cast', desc: "SP 10 de gelo" },
  thunder:      { name: "Trovão", kind: 'mag', mp: 8, range: 4, area: 1, power: 10, acc: 100, ct: 2, element: 'thunder', vfx: 'thunder', pose: 'cast', desc: "SP 10 elétrico" },
  blaze:         { name: "Chamas", kind: 'mag', mp: 18, range: 4, area: 2, power: 16, acc: 100, ct: 3, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 16 de fogo, A2" },
  // 3 casts in 1,800 battles: the Sorcerer owns six direct-damage spells that all out-score a status at equal MP.
  // The Sorcerer is a 62% class, so this is NOT a damage buff — CT 0 and 4 MP turn Poison into the cheap setup
  // card it should be (it is the only thing in the game that arms a Zombie ally's Salt the Wound at range).
  poison:       { name: "Veneno", kind: 'debuff', mp: 4, range: 4, area: 1, acc: 80, ct: 0, status: 'poison', vfx: 'debuff', pose: 'cast', desc: "Inflige Veneno, 80%" },
  flare:        { name: "Labareda", kind: 'mag', mp: 40, range: 4, area: 0, power: 26, acc: 100, ct: 6, vfx: 'fire', pose: 'cast', desc: "SP 26 não elemental" },
  // Chronomancer
  haste:        { name: "Aceleração", kind: 'buff', mp: 12, range: 4, area: 1, status: 'haste', ct: 3, ally: true, vfx: 'buff', pose: 'cast', desc: "Aceleração por 3 turnos" },
  slow:         { name: "Lentidão", kind: 'debuff', mp: 10, range: 4, area: 1, acc: 70, ct: 3, status: 'slow', vfx: 'debuff', pose: 'cast', desc: "Lentidão por 3 turnos, 70%" },
  // CT 4 is the charged-ability discount's cliff (x0.64) stacked on a 55% roll: 26 casts in 1,800 battles for the
  // Chronomancer's signature denial. CT 3 puts it alongside Slow and Haste, which the class casts freely.
  stop:         { name: "Paralisia", kind: 'debuff', mp: 14, range: 4, area: 0, acc: 55, ct: 3, status: { id: 'stop', turns: 2 }, vfx: 'debuff', pose: 'cast', desc: "Paralisia por 2 turnos, 55%" },
  quick:        { name: "Rapidez", kind: 'special', mp: 26, range: 4, area: 0, ct: 2, ally: true, quick: true, vfx: 'buff', pose: 'cast', desc: "CT do alvo → 100" },
  gravity:      { name: "Gravidade", kind: 'mag', mp: 16, range: 4, area: 1, pctDmg: 0.25, acc: 100, ct: 3, vfx: 'debuff', pose: 'cast', desc: "25% do HP máximo" },
  // Thief
  // The Thief's only real play, and a 45% coin flip on a class that has to stand in melee to make it. 55%.
  steal_weapon: { name: "Roubar Arma", kind: 'special', mp: 0, range: 1, area: 0, acc: 55, steal: 'weapon', vfx: 'slash', pose: 'attack2', desc: "Remove a arma, 55%" },
  pilfer:       { name: "Furtar", kind: 'special', mp: 6, range: 1, area: 0, acc: 70, pilfer: true, vfx: 'debuff', pose: 'attack2', desc: "Rouba um bônus, 70%" },
  beguile:  { name: "Seduzir", kind: 'debuff', mp: 8, range: 2, area: 0, acc: 40, status: 'charm', vfx: 'buff', pose: 'cast', desc: "Encanto por 1 turno, 40%" },
  // Earthshaper (element + status from the user's tile; resolved in rules)
  earthsong:     { name: "Canção da Terra", kind: 'mag', mp: 6, range: 4, area: 1, power: 8, acc: 100, earthsong: true, vfx: 'quake', pose: 'cast', desc: "SP 9 conforme o terreno" },
  cataclysm:    { name: "Cataclismo", kind: 'mag', mp: 16, range: 4, area: 2, power: 13, acc: 100, ct: 2, earthsong: true, vfx: 'quake', pose: 'cast', desc: "SP 14 conforme o terreno, A2" },
  // Wyrmlancer
  jump:         { name: "Saltar", kind: 'phys', mp: 0, range: 4, area: 0, mult: 1.5, acc: 100, ct: 3, weaponHit: true, jumpAttack: true, vfx: 'jump', pose: 'attack', desc: "Salta; aterrissa causando WP ×1.5" },
  leech_lance:       { name: "Lança Drenante", kind: 'phys', mp: 8, range: 2, area: 0, mult: 0.8, acc: 100, weaponHit: true, drain: 0.5, vfx: 'slash', pose: 'attack2', desc: "WP ×0.8, cura 50% do dano causado" },
  fire_breath:  { name: "Sopro de Fogo", kind: 'mag', mp: 12, range: 3, area: 0, power: 8, acc: 100, line: 3, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 8 de fogo, linha 3" },
  wyrmkiller:   { name: "Matador de Dragões", kind: 'phys', mp: 4, range: 2, area: 0, mult: 1.0, dragonMult: 2.0, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', desc: "WP ×2 contra dragões" },
  // Ninja
  throw:        { name: "Arremessar", kind: 'phys', mp: 0, range: 4, area: 0, wp: 6, acc: 100, ranged: true, thrown: true, vfx: 'shuriken', pose: 'attack2', desc: "Arremessa uma lâmina, WP 6" },
  fire_veil:    { name: "Véu de Fogo", kind: 'mag', mp: 10, range: 3, area: 0, power: 8, acc: 100, element: 'fire', status: { id: 'blind', chance: 50 }, vfx: 'fire', pose: 'cast', desc: "SP 8 de fogo + Cegueira 50%" },
  earth_veil:   { name: "Véu da Terra", kind: 'mag', mp: 12, range: 3, area: 0, power: 8, acc: 100, element: 'earth', status: { id: 'slow', chance: 50 }, vfx: 'quake', pose: 'cast', desc: "SP 8 de terra + Lentidão 50%" },
  unspell:      { name: "Anular Magia", kind: 'debuff', mp: 8, range: 3, area: 0, acc: 100, dispel: true, vfx: 'debuff', pose: 'cast', desc: "Remove todos os bônus" },
  vanish:       { name: "Invisibilidade", kind: 'buff', mp: 10, range: 0, area: 0, self: true, status: 'vanish', vfx: 'buff', pose: 'cast', desc: "Não pode ser alvo até agir" },
  // Blademaster (Draw Out: self-centred A2)
  wrath_draw:       { name: "Saque Furioso", kind: 'mag', mp: 10, range: 0, area: 2, power: 10, acc: 100, enemyOnly: true, vfx: 'slash', pose: 'cast', desc: "SP 10 aos inimigos, A2" },
  rain_blade:     { name: "Chuva de Lâminas", kind: 'heal', mp: 12, range: 0, area: 2, power: 10, allyOnly: true, vfx: 'cure', pose: 'cast', desc: "SP 10 de cura aos aliados, A2" },
  blade_veil:     { name: "Véu de Lâminas", kind: 'buff', mp: 14, range: 0, area: 2, statuses: ['protect', 'shell'], allyOnly: true, vfx: 'buff', pose: 'cast', desc: "Proteção + Barreira Mágica nos aliados" },
  // 10 casts in 1,800 battles at 112 damage each — the ability works, it was simply never affordable beside Wrath Draw
  // at half the price on the same self-centred A2 footprint. 14 MP of a 40 MP pool.
  night_edge:     { name: "Fio Noturno", kind: 'mag', mp: 14, range: 0, area: 2, power: 14, acc: 100, ct: 2, enemyOnly: true, status: { id: 'fear', chance: 50 }, vfx: 'debuff', pose: 'cast', desc: "SP 14 + Medo 50%" },
  // Oathknight: the Ember Oath (R12 hero job). The signature burns HOLY, not fire: the undead of Lornhill and the Drowned
  // Chapel (and Malquor) are weak to it, and a hero on a fire sword (the Gullwater Emberbrand) still has a free swing the
  // fire-drinkers (Ash-Maw, the Marsh Wyrm) cannot drink. With a fire signature the QA r12 playtest had him out of MP
  // and out of options at Ravenscar: every free attack he owned healed Ash-Maw, and the battle stalled for 58 rounds.
  oathfire:     { name: "Fogo do Juramento", kind: 'phys', mp: 0, range: 'w', area: 0, mult: 1.25, acc: 100, weaponHit: true, element: 'holy', vfx: 'holy', pose: 'attack', desc: "WP x1.25 chama sagrada, sem MP" },
  oath_charge:  { name: "Investida do Juramento", kind: 'phys', mp: 6, range: 4, area: 0, mult: 1.2, acc: 100, weaponHit: true, dash: true, vfx: 'slash', pose: 'attack', desc: "Investida até inimigo a 4 casas, WP x1.2" },
  rallying_oath:{ name: "Juramento de União", kind: 'buff', mp: 8, range: 0, area: 2, allyOnly: true, mod: { atkMod: 1 }, vfx: 'buff', pose: 'cast', desc: "ATK +1 em si e aliados, A2" },
  cinder_arc:   { name: "Arco de Cinzas", kind: 'phys', mp: 8, range: 0, area: 1, mult: 1.1, acc: 100, enemyOnly: true, element: 'fire', vfx: 'fire', pose: 'attack2', desc: "WP x1.1 de fogo aos inimigos adjacentes" },
  unbroken_oath:{ name: "Juramento Inquebrável", kind: 'phys', mp: 10, range: 1, area: 0, mult: 1.4, blood: 1.6, acc: 100, ignoreEva: true, weaponHit: true, vfx: 'holy', pose: 'attack', desc: "WP x1.4 (x2.2 abaixo de metade do HP), não erra" },
  // Conjurer
  pyrelord:        { name: "Senhor das Chamas", kind: 'mag', mp: 24, range: 4, area: 2, power: 16, acc: 100, ct: 4, element: 'fire', enemyOnly: true, vfx: 'fire', pose: 'cast', desc: "SP 16 de fogo, apenas inimigos" },
  frost_maiden:        { name: "Donzela do Gelo", kind: 'mag', mp: 24, range: 4, area: 2, power: 16, acc: 100, ct: 4, element: 'ice', enemyOnly: true, vfx: 'ice', pose: 'cast', desc: "SP 16 de gelo, apenas inimigos" },
  storm_elder:        { name: "Ancião da Tempestade", kind: 'mag', mp: 24, range: 4, area: 2, power: 16, acc: 100, ct: 4, element: 'thunder', enemyOnly: true, vfx: 'thunder', pose: 'cast', desc: "SP 16 elétrico, apenas inimigos" },
  hearthling:       { name: "Espírito da Lareira", kind: 'heal', mp: 16, range: 4, area: 2, power: 10, ct: 3, allyOnly: true, vfx: 'cure', pose: 'cast', desc: "SP 10 de cura aos aliados" },
  // SP 28 over an A3 footprint measured 212 damage a cast, the largest number in the game, and with Half MP it is a
  // 30 MP spell on a 64 MP pool: 188 of the Conjurer's 340 damage a game came from this one record. SP 24.
  wyrm_sovereign:      { name: "Soberano Dracônico", kind: 'mag', mp: 60, range: 4, area: 3, power: 24, acc: 100, ct: 8, enemyOnly: true, vfx: 'holy', pose: 'cast', desc: 'SP 24, A3, CT 8' },
  // Mystic
  blind:        { name: "Cegueira", kind: 'debuff', mp: 6, range: 4, area: 1, acc: 85, ct: 2, status: 'blind', vfx: 'debuff', pose: 'cast', desc: "Cegueira por 3 turnos, 85%" },
  silence:      { name: "Silêncio", kind: 'debuff', mp: 8, range: 4, area: 1, acc: 75, ct: 2, status: 'silence', vfx: 'debuff', pose: 'cast', desc: "Silêncio por 3 turnos, 75%" },
  sleep:        { name: "Sono", kind: 'debuff', mp: 12, range: 4, area: 1, acc: 65, ct: 3, status: 'sleep', vfx: 'debuff', pose: 'cast', desc: "Sono, 65%" },
  life_drain:   { name: "Drenar Vida", kind: 'mag', mp: 16, range: 4, area: 0, pctDmg: 0.25, acc: 100, ct: 3, drain: 1.0, vfx: 'debuff', pose: 'cast', desc: "Drena 25% do HP máximo" },
  dispel:       { name: "Dissipar", kind: 'debuff', mp: 10, range: 4, area: 1, acc: 100, ct: 1, dispel: true, vfx: 'debuff', pose: 'cast', desc: "Remove todos os bônus" },
  // Monsters
  bone_throw:   { name: "Arremesso de Osso", kind: 'phys', mp: 0, range: 3, area: 0, wp: 4, acc: 100, ranged: true, thrown: true, vfx: 'stone', pose: 'attack2', desc: "WP 4 à distância" },
  dread_touch:  { name: "Toque do Medo", kind: 'mag', mp: 8, range: 1, area: 0, power: 8, acc: 100, element: 'dark', status: { id: 'fear', chance: 50 }, vfx: 'debuff', pose: 'cast', desc: "SP 8 sombrio + Medo 50%" },
  tail_sweep:   { name: "Varredura de Cauda", kind: 'phys', mp: 0, range: 0, area: 1, mult: 0.8, acc: 100, enemyOnly: true, knockback: 1, vfx: 'bash', pose: 'attack2', desc: "WP ×0.8 adjacente + empurrão" },
  shriek:       { name: "Grito Estridente", kind: 'debuff', mp: 6, range: 0, area: 2, acc: 70, enemyOnly: true, status: 'blind', vfx: 'debuff', pose: 'cast', desc: "Cega inimigos próximos, 70%" },
  feather_dart: { name: "Dardo de Pena", kind: 'phys', mp: 4, range: 3, area: 0, wp: 4, acc: 100, ranged: true, status: { id: 'poison', chance: 40 }, vfx: 'arrow', pose: 'attack2', desc: "WP 4 + Veneno 40%" },
  // Paladin
  nurse:        { name: "Cuidar", kind: 'heal', mp: 8, range: 0, area: 1, pct: 0.2, cure: ['poison', 'blind'], allyOnly: true, vfx: 'cure', pose: 'cast', desc: "Cura 20% + remove Veneno/Cegueira, A1" },
  cover:        { name: "Cobertura", kind: 'buff', mp: 6, range: 0, area: 0, self: true, status: 'cover', vfx: 'buff', pose: 'cast', desc: "Redireciona para si o dano de aliados adjacentes" },
  holy_blade:   { name: "Lâmina Sagrada", kind: 'phys', mp: 12, range: 1, area: 0, mult: 1.5, acc: 100, weaponHit: true, element: 'holy', vfx: 'holy', pose: 'attack', desc: "WP ×1.5 sagrado" },
  // 9 casts in 1,800: Holy Blade (12 MP) and Holy Cross (15 MP) both out-score it per MP on the same turn. 12 MP.
  saint_cross:  { name: "Cruz do Santo", kind: 'mag', mp: 12, range: 0, area: 1, power: 12, acc: 100, element: 'holy', enemyOnly: true, vfx: 'holy', pose: 'cast', desc: "SP 12 sagrado aos inimigos adjacentes" },
  // Battlemage (short, cheap versions of the elemental line; Doublecast pairs two CT ≤1 spells)
  rm_fire:      { name: "Fogo", kind: 'mag', mp: 6, range: 4, area: 1, power: 8, acc: 100, ct: 1, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 8 de fogo" },
  rm_blizzard:  { name: "Nevasca", kind: 'mag', mp: 6, range: 4, area: 1, power: 8, acc: 100, ct: 1, element: 'ice', vfx: 'ice', pose: 'cast', desc: "SP 8 de gelo" },
  rm_thunder:   { name: "Trovão", kind: 'mag', mp: 6, range: 4, area: 1, power: 8, acc: 100, ct: 1, element: 'thunder', vfx: 'thunder', pose: 'cast', desc: "SP 8 elétrico" },
  rm_cure:      { name: "Curar", kind: 'heal', mp: 6, range: 4, area: 1, power: 6, ct: 1, vfx: 'cure', pose: 'cast', desc: "SP 6 de cura" },
  // CT 2 locked the Battlemage's Sleep out of Doublecast, which pairs CT <= 1 spells and is the whole reason the rest
  // of this line runs at CT 1. 3 casts in 1,800 battles.
  rm_sleep:     { name: "Sono", kind: 'debuff', mp: 8, range: 4, area: 0, acc: 65, ct: 1, status: 'sleep', vfx: 'debuff', pose: 'cast', desc: "Sono, 65%" },
  barrier:      { name: "Barreira", kind: 'buff', mp: 12, range: 3, area: 0, statuses: ['protect', 'shell'], ct: 2, ally: true, vfx: 'buff', pose: 'cast', desc: "Proteção + Barreira Mágica" },
  // Beastsage
  brute_jab: { name: "Soco Brutal", kind: 'phys', mp: 4, range: 1, area: 0, mult: 1.5, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack', desc: 'WP ×1.5' },
  stalwart_ward: { name: "Proteção Inabalável", kind: 'buff', mp: 12, range: 0, area: 0, self: true, statuses: ['protect', 'shell'], vfx: 'buff', pose: 'cast', desc: "Proteção + Barreira Mágica, em si" },
  soothing_gale:   { name: "Brisa Restauradora", kind: 'heal', mp: 20, range: 0, area: 2, allyOnly: true, vfx: 'cure', pose: 'cast', desc: "Cura aliados com o HP atual do usuário" },
  rancid_breath:   { name: "Sopro Pútrido", kind: 'debuff', mp: 20, range: 2, area: 1, acc: 100, randomStatuses: 3, statusChance: 50, vfx: 'debuff', pose: 'cast', desc: "3 efeitos negativos aleatórios, 50% cada" },
  // Gunner (gun damage is fixed: it ignores ATK)
  fireshot:     { name: "Tiro de Fogo", kind: 'phys', mp: 6, range: 6, area: 0, fixedDmg: 46, acc: 100, ranged: true, element: 'fire', vfx: 'fire', pose: 'attack', desc: "Dano fixo de fogo, R6" },
  boltshot:     { name: "Tiro Elétrico", kind: 'phys', mp: 6, range: 6, area: 0, fixedDmg: 46, acc: 100, ranged: true, element: 'thunder', vfx: 'thunder', pose: 'attack', desc: "Dano elétrico fixo, R6" },
  iceshot:      { name: "Tiro de Gelo", kind: 'phys', mp: 6, range: 6, area: 0, fixedDmg: 46, acc: 100, ranged: true, element: 'ice', vfx: 'ice', pose: 'attack', desc: "Dano fixo de gelo, R6" },
  stopshot:     { name: "Tiro Paralisante", kind: 'debuff', mp: 12, range: 6, area: 0, acc: 40, ranged: true, status: { id: 'stop', turns: 1 }, vfx: 'debuff', pose: 'attack2', desc: "Paralisia por 1 turno, 40%" },
  blindshot:    { name: "Tiro Cegante", kind: 'debuff', mp: 6, range: 6, area: 0, acc: 70, ranged: true, status: 'blind', vfx: 'debuff', pose: 'attack2', desc: "Cegueira, 70%" },
  chargeshot:   { name: "Tiro Carregado", kind: 'phys', mp: 4, range: 6, area: 0, mult: 1.5, acc: 100, ct: 2, ranged: true, weaponHit: true, vfx: 'arrow', pose: 'attack', desc: 'WP ×1.5, CT 2' },
  // Juggler (Confuse is not in §2.4 — Ball uses Charm instead)
  ring:         { name: "Anel", kind: 'debuff', mp: 10, range: 4, area: 0, acc: 45, ranged: true, status: { id: 'stop', turns: 1 }, vfx: 'debuff', pose: 'attack2', desc: "Paralisia por 1 turno, 45%" },
  dagger_throw: { name: "Adaga", kind: 'phys', mp: 6, range: 4, area: 0, mult: 0.8, acc: 100, ranged: true, thrown: true, weaponHit: true, status: { id: 'immobilize', chance: 60 }, vfx: 'shuriken', pose: 'attack2', desc: "WP ×0.8 + Imobilização 60%" },
  firebomb:     { name: "Bomba de Fogo", kind: 'mag', mp: 12, range: 4, area: 1, power: 8, acc: 100, element: 'fire', vfx: 'fire', pose: 'attack2', desc: "SP 8 de fogo, A1" },
  ball:         { name: "Bola", kind: 'debuff', mp: 10, range: 4, area: 0, acc: 50, ranged: true, status: 'charm', vfx: 'debuff', pose: 'attack2', desc: "Encanto por 1 turno, 50%" },
  // 24 MP is the Juggler's ENTIRE pool (mp L), and units start at 50% and regain 10% a turn, so Smile was legal on
  // about turn nine of a ten-round battle: 6 casts in 1,800 battles. 12 MP makes it a real tempo card twice a fight.
  smile:        { name: "Sorriso", kind: 'special', mp: 12, range: 3, area: 0, ct: 2, ally: true, quick: true, vfx: 'buff', pose: 'cast', desc: "CT do aliado → 100" },
  // Assassin
  shadowbind:   { name: "Laço das Sombras", kind: 'debuff', mp: 12, range: 4, area: 0, acc: 50, ct: 0, status: { id: 'stop', turns: 2 }, vfx: 'debuff', pose: 'cast', desc: "Paralisia por 2 turnos, 50%" },
  nightmare:    { name: "Pesadelo", kind: 'debuff', mp: 16, range: 4, area: 0, acc: 55, statuses: ['sleep', 'poison'], vfx: 'debuff', pose: 'cast', desc: "Sono + Veneno, 55%" },
  mute_needle:      { name: "Agulha Silenciadora", kind: 'debuff', mp: 8, range: 4, area: 0, acc: 75, status: 'silence', vfx: 'debuff', pose: 'cast', desc: "Silêncio, 75%" },
  chill_needle:         { name: "Agulha Gélida", kind: 'phys', mp: 10, range: 1, area: 0, mult: 0.6, acc: 100, weaponHit: true, status: 'slow', vfx: 'slash', pose: 'attack2', desc: "WP ×0.6 + Lentidão" },
  // Same trap as Smile: 40 MP is the Assassin's whole pool (mp M), so the class's capstone fired 6 times in 1,800
  // battles. 24 MP still costs three turns of regen and is by some way the dearest thing in the kit.
  ruin_strike:{ name: "Golpe da Ruína", kind: 'phys', mp: 24, range: 1, area: 0, mult: 2.5, acc: 100, ct: 4, weaponHit: true, vfx: 'holy', pose: 'attack', desc: 'WP ×2.5, CT 4' },
  // Dread Knight
  // The Dread Knight's title card, 16 uses in 1,800 battles even after Fear was repriced: a self-centred A1 only
  // pays with two enemies on you, and at 8 MP of a 24 MP pool it had to pay big. 4 MP.
  fearful_impact:{ name: "Impacto Aterrador", kind: 'debuff', mp: 4, range: 0, area: 1, acc: 80, enemyOnly: true, status: 'fear', vfx: 'debuff', pose: 'cast', desc: "Medo em inimigos adjacentes, 80%" },
  dread_strike: { name: "Golpe do Medo", kind: 'phys', mp: 6, range: 1, area: 0, mult: 1.0, acc: 100, weaponHit: true, status: { id: 'fear', chance: 60 }, vfx: 'slash', pose: 'attack', desc: "WP ×1.0 + Medo 60%" },
  soul_reave:   { name: "Ceifar Alma", kind: 'phys', mp: 12, range: 1, area: 0, mult: 1.2, acc: 100, weaponHit: true, element: 'dark', drain: 0.5, vfx: 'slash', pose: 'attack', desc: "WP ×1.2 sombrio, cura 50% do dano" },
  intimidate:   { name: "Intimidação", kind: 'buff', mp: 0, range: 0, area: 0, self: true, status: 'intimidate', vfx: 'debuff', pose: 'cast', desc: "Aura: inimigos adjacentes perdem ATK (acumula 3)" },
  // Runesword
  spellstrike:  { name: "Golpe Mágico", kind: 'phys', mp: 6, range: 'w', area: 0, mult: 1.0, acc: 100, weaponHit: true, bonusPower: 4, element: 'fire', vfx: 'fire', pose: 'attack', desc: "WP ×1.0 + SP 4 de dano rúnico" },
  rune_shield:  { name: "Escudo Rúnico", kind: 'buff', mp: 10, range: 0, area: 1, status: 'shell', allyOnly: true, vfx: 'buff', pose: 'cast', desc: "Barreira Mágica, em si e aliados adjacentes" },
  rf_heal:      { name: "Curar", kind: 'heal', mp: 8, range: 3, area: 0, power: 8, ct: 1, vfx: 'cure', pose: 'cast', desc: "SP 8 de cura" },
  rf_fire:      { name: "Fogo", kind: 'mag', mp: 8, range: 4, area: 0, power: 8, acc: 100, ct: 1, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 8 de fogo" },
  rf_ice:       { name: "Gelo", kind: 'mag', mp: 8, range: 4, area: 0, power: 8, acc: 100, ct: 1, element: 'ice', vfx: 'ice', pose: 'cast', desc: "SP 8 de gelo" },
  rf_lightning: { name: "Relâmpago", kind: 'mag', mp: 8, range: 4, area: 0, power: 8, acc: 100, ct: 1, element: 'thunder', vfx: 'thunder', pose: 'cast', desc: "SP 8 elétrico" },
  // Warlock
  word_of_pain: { name: "Palavra de Dor", kind: 'mag', mp: 12, range: 4, area: 1, power: 10, acc: 100, ct: 2, element: 'dark', status: { id: 'poison', chance: 70 }, vfx: 'debuff', pose: 'cast', desc: "SP 10 sombrio + Veneno 70%" },
  meditate:     { name: "Meditar", kind: 'heal', mp: 0, range: 0, area: 0, self: true, mpPct: 0.3, vfx: 'buff', pose: 'cast', desc: "Restaura 30% do próprio MP" },
  curse:        { name: "Maldição", kind: 'debuff', mp: 10, range: 4, area: 0, acc: 100, ct: 2, status: 'curse', vfx: 'debuff', pose: 'cast', desc: "Cura −50%, BRV −20, 3 turnos" },
  // 16 MP x CT 3 x a 40% roll is three multiplicative discounts on one card: 12 casts in 1,800 battles even after
  // Charm was repriced as the two turns it really moves. 12 MP / CT 2 leaves the 40% roll as the only tax.
  charm_spell:  { name: "Encanto", kind: 'debuff', mp: 12, range: 4, area: 0, acc: 40, ct: 2, status: 'charm', vfx: 'debuff', pose: 'cast', desc: "Encanto por 1 turno, 40%" },
  // Hex's use count is bounded by the BOARD, not by its price: instrumented over 400 random battles, some enemy is
  // mid-charge on 11.8% of Warlock action-turns but one inside MOVE + range 4 on only 2.2% of them, and Word of Pain
  // still out-scores it on most of those. R6 is the smallest change that widens the window it answers; the ability
  // is otherwise untouched, and it is the only counter-spell in the game.
  hex:          { name: "Feitiço", kind: 'debuff', mp: 8, range: 6, area: 0, acc: 100, hex: true, vfx: 'debuff', pose: 'cast', desc: "Dobra o tempo de carga pendente do alvo" },
  // Conjurer
  gemfox:    { name: "Raposa de Cristal", kind: 'buff', mp: 20, range: 4, area: 2, status: 'reflect', ct: 3, allyOnly: true, vfx: 'buff', pose: 'cast', desc: "Reflexão por 3 turnos, apenas aliados" },
  // extra monster abilities
  rend_claw:    { name: "Garra Dilacerante", kind: 'phys', mp: 0, range: 1, area: 0, mult: 1.2, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', desc: 'WP ×1.2' },
  howl:         { name: "Uivo", kind: 'buff', mp: 6, range: 0, area: 2, allyOnly: true, mod: { atkMod: 1 }, vfx: 'buff', pose: 'cast', desc: "Aliados ATK +1" },
  root_snare:   { name: "Armadilha de Raízes", kind: 'phys', mp: 6, range: 2, area: 0, mult: 0.8, acc: 100, element: 'earth', status: { id: 'immobilize', chance: 70 }, vfx: 'quake', pose: 'attack2', desc: "WP ×0.8 + Imobilização 70%" },
  // ---- Ported from the prototype (src/data.js). the prototype stores its own scale, so every number below is converted, not copied:
  // mp = the prototype cost x1.25, ct = the prototype ct +1, power = the prototype mult x6.7, phys mult 1:1 — the regression over the 89 ids
  // the two tables already share. `pierce` is the exception: DEF here runs 8/12/18 against the prototype's 3-10, so its
  // soak-ignore numbers are doubled or they would do nothing. the prototype ids that are an existing ability under another
  // name are NOT duplicated (slash/sword_slash/shoot/punch/steal/shield_slam -> attack, armor_break -> rend_armor,
  // snare -> leg_shot, taunt -> fearful_impact, and 24 more; the port report lists all 30).
  // Guardian
  last_stand:   { name: "Última Resistência", kind: 'heal', mp: 5, range: 0, area: 0, self: true, power: 8, vfx: 'cure', pose: 'cast', desc: "SP 8 de cura, apenas em si" },
  // SP 8 on a mag-L class is 13-21 damage next to the Guardian's own 32-42 swing, so it was picked 7 times in 1,800
  // battles; and `attack` is the only other damaging record the class owns. SP 14 / 10 MP (of a 24 MP pool) makes
  // the ring the answer to being surrounded, which is the whole point of a bulwark.
  shock_ring:   { name: "Anel de Choque", kind: 'mag', mp: 10, range: 0, area: 2, power: 14, acc: 100, element: 'thunder', enemyOnly: true, vfx: 'thunder', pose: 'cast', desc: "SP 14 elétrico aos inimigos, A2" },
  // Hunter. Longshot outranges the bow itself at x0.9 for free — the trade this class is built on.
  longshot:     { name: "Tiro Longo", kind: 'phys', mp: 0, range: 6, area: 0, mult: 0.9, acc: 100, ranged: true, weaponHit: true, vfx: 'arrow', pose: 'attack', desc: 'WP x0.9, R6' },
  twin_shot:    { name: "Tiro Duplo", kind: 'phys', mp: 5, range: 3, area: 0, mult: 1.3, acc: 100, ranged: true, weaponHit: true, vfx: 'arrow', pose: 'attack', desc: 'WP x1.3, R3' },
  // x1.4 down a 6-tile line THROUGH armour measured 103 damage a use, the highest of any record in the game, on a
  // class that never has to stand where it can be answered. x1.15 and half the pierce keeps it the Hunter's big
  // swing without making every other ability in the kit a rounding error.
  railshot:     { name: "Tiro Perfurante", kind: 'phys', mp: 10, range: 6, area: 0, mult: 1.15, acc: 100, line: 6, ranged: true, pierce: { def: 4 }, vfx: 'arrow', pose: 'attack', desc: "WP x1.15, linha 6, ignora 4 DEF" },
  opening_gambit:{ name: "Ataque de Abertura", kind: 'phys', mp: 8, range: 'w', area: 0, mult: 1.0, opener: 1.8, acc: 100, ranged: true, weaponHit: true, vfx: 'arrow', pose: 'attack', desc: "WP x1.8 contra inimigo ileso" },
  // Blacksmith
  temper_blade: { name: "Temperar Lâmina", kind: 'buff', mp: 8, range: 3, area: 0, ally: true, mod: { atkMod: 1 }, vfx: 'buff', pose: 'cast', desc: "ATK do aliado +1 (acumula até +3)" },
  ward_plate:   { name: "Placa Protetora", kind: 'buff', mp: 8, range: 3, area: 0, status: 'protect', ally: true, vfx: 'buff', pose: 'cast', desc: "Protege um aliado, 3 turnos" },
  quench:       { name: "Resfriar", kind: 'heal', mp: 10, range: 3, area: 0, power: 7, cure: ['poison', 'blind'], ally: true, vfx: 'cure', pose: 'cast', desc: "SP 7 de cura, remove Veneno/Cegueira" },
  slag_shot:    { name: "Tiro de Escória", kind: 'phys', mp: 5, range: 3, area: 0, wp: 5, acc: 100, ranged: true, thrown: true, vfx: 'stone', pose: 'attack2', desc: "WP 5 à distância" },
  armor_pierce: { name: "Perfuração de Armadura", kind: 'phys', mp: 10, range: 2, area: 0, mult: 1.1, acc: 100, weaponHit: true, pierce: { def: 8 }, vfx: 'bash', pose: 'attack', desc: "WP x1.1, ignora 8 DEF" },
  forge_hammer: { name: "Martelo da Forja", kind: 'phys', mp: 10, range: 1, area: 0, mult: 1.6, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack', desc: 'WP x1.6' },
  // Necromancer. Animate Dead keeps the prototype's 60% but not its zombify: turning a corpse into a unit of another class
  // mid-battle would have to rewrite cls/team/spriteName on a live unit, which is a renderer change, not a rules one.
  grave_bolt:   { name: "Raio Sepulcral", kind: 'mag', mp: 10, range: 4, area: 0, power: 9, acc: 100, element: 'dark', vfx: 'debuff', pose: 'cast', desc: "SP 9 sombrio" },
  animate_dead: { name: "Reanimar Mortos", kind: 'raise', mp: 15, range: 4, area: 0, pct: 0.6, ally: true, vfx: 'debuff', pose: 'cast', desc: "Revive com 60% de HP" },
  mana_burn:    { name: "Queimar Mana", kind: 'mag', mp: 10, range: 4, area: 0, power: 7, acc: 100, element: 'dark', drainMp: 20, vfx: 'debuff', pose: 'cast', desc: "SP 7 sombrio, rouba 20 MP" },
  // Zombie. Nothing in the zombie's own kit inflicts Poison — a Necromancer ally's Fell Approach does, which is
  // what makes the pair worth fielding together.
  // 8 MP of a 24 MP pool against a free x1.2 Rend Claw meant the Zombie had to be BOTH poisoned-adjacent and flush
  // to use it. 5 MP; the exploit multiplier itself is untouched.
  salt_wound:   { name: "Sal na Ferida", kind: 'phys', mp: 5, range: 1, area: 0, mult: 1.0, exploit: { status: 'poison', mult: 1.8 }, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack2', desc: "WP x1.8 contra inimigo envenenado" },
  // ---- Second the prototype tranche: the upgrades the prototype gives to classes this roster ALREADY has. Same conversion as above
  // (mp = the prototype cost x1.25, ct = the prototype ct +1, power = the prototype mult x6.7, phys mult 1:1, pierce doubled for this DEF/RES
  // scale). Every one of these extends an existing class's ability list; none replaces or reorders an entry.
  // Footman
  opener:       { name: "Ataque de Abertura", kind: 'phys', mp: 8, range: 2, area: 0, mult: 1.0, opener: 1.8, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack2', desc: "WP x1.8 contra inimigo ileso, R2" },
  // Knight. Cross Cut is anchored on a tile, not a body: the plus reaches two tiles down each axis from wherever it
  // is planted, which is how it catches a rank that has not closed yet.
  cross_cut:    { name: "Corte Cruzado", kind: 'phys', mp: 10, range: 2, area: 0, cross: 2, mult: 1.0, acc: 100, vfx: 'slash', pose: 'attack', desc: "WP x1.0 em cruz, 2 casas em cada direção" },
  // Archer
  // 9 casts in 1,800: at x1.0 it is the Archer's FREE basic attack with a line and an 8 MP bill, so it only ever
  // won with two enemies aligned and MP to burn. 5 MP. The multiplier is untouched — the Archer is a 57% class.
  pierce_line:  { name: "Linha Perfurante", kind: 'phys', mp: 5, range: 4, area: 0, line: 4, mult: 1.0, acc: 100, ignoreEva: true, ranged: true, vfx: 'arrow', pose: 'attack', desc: "WP x1.0, linha 4, não erra" },   // ignoreEva is a no-op on the default Archer (Concentrate already grants it) and is kept only for a rebuilt one
  quad_shot:    { name: "Tiro Quádruplo", kind: 'phys', mp: 10, range: 'w', area: 0, mult: 0.5, hits: 4, acc: 100, ranged: true, weaponHit: true, vfx: 'arrow', pose: 'attack', desc: "Quatro flechas com WP x0.5" },
  // Monk
  tri_strike:   { name: "Golpe Triplo", kind: 'phys', mp: 10, range: 1, area: 0, mult: 0.6, hits: 3, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack', desc: "Três cortes com WP x0.6" },
  blood_fury:   { name: "Fúria de Sangue", kind: 'phys', mp: 5, range: 1, area: 0, mult: 1.0, blood: 1.8, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack', desc: "WP x1.8 abaixo de metade do HP" },
  // Cleric. Halo Mend is a hollow ring: it spares the tile it is planted on, so it heals a line of allies without
  // wasting the anchor on whoever is already standing there.
  halo_mend:    { name: "Halo Restaurador", kind: 'heal', mp: 15, range: 3, area: 0, ring: 2, power: 8, allyOnly: true, vfx: 'cure', pose: 'cast', desc: "SP 8 de cura no anel de raio 2" },
  mass_raise:   { name: "Ressurreição em Massa", kind: 'raise', mp: 30, range: 4, area: 2, pct: 0.25, ct: 4, ally: true, vfx: 'cure', pose: 'cast', desc: "Revive cada aliado caído em A2 com 25% de HP" },
  // Sorcerer
  chain_bolt:   { name: "Relâmpago em Cadeia", kind: 'mag', mp: 18, range: 4, area: 0, power: 9, acc: 100, element: 'thunder', chain: { jumps: 3, range: 2, falloff: 0.7 }, vfx: 'thunder', pose: 'cast', desc: "SP 9, salta para mais 3 inimigos a até 2 casas, x0.7 por salto" },
  emberfall:    { name: "Chuva de Brasas", kind: 'mag', mp: 15, range: 4, area: 2, power: 11, falloff: 0.5, acc: 100, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 11 de fogo, A2, bordas recebem metade" },
  // Chronomancer
  clock_hit:    { name: "Golpe Temporal", kind: 'phys', mp: 8, range: 1, area: 0, mult: 0.9, ctDmg: 40, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack2', desc: "WP x0.9 + reduz 40 CT" },
  // Earthshaper
  tremor:       { name: 'Tremor', kind: 'mag', mp: 10, range: 4, area: 1, power: 9, acc: 100, ct: 2, element: 'earth', status: { id: 'immobilize', chance: 50 }, vfx: 'quake', pose: 'cast', desc: "SP 9 de terra, A1 + Imobilização 50%" },
  wildfire:     { name: "Incêndio", kind: 'mag', mp: 10, range: 4, area: 1, power: 9, acc: 100, ct: 2, element: 'fire', status: { id: 'blind', chance: 50 }, vfx: 'fire', pose: 'cast', desc: "SP 9 de fogo, A1 + Cegueira 50%" },
  // Blademaster / Juggler. Rank Break sweeps along x and File Break along z — world axes, not the user's facing, so the
  // two are different tools on the same board rather than one ability the player rotates.
  rank_break:   { name: "Romper Fileira", kind: 'phys', mp: 8, range: 3, area: 0, row: 2, mult: 0.9, acc: 100, mod: { defMod: -1 }, vfx: 'slash', pose: 'attack2', desc: "WP x0.9 ao longo de uma fileira, DEF -1" },
  file_break:   { name: "Romper Coluna", kind: 'phys', mp: 8, range: 3, area: 0, column: 2, mult: 0.9, acc: 100, mod: { atkMod: -1 }, vfx: 'slash', pose: 'attack2', desc: "WP x0.9 ao longo de uma coluna, ATK -1" },
  // Mystic. RES here runs 8/12/16 against the prototype's 3-8, so its pierce 6 is doubled or the spell would pierce nothing.
  mind_spike:   { name: "Espinho Mental", kind: 'mag', mp: 13, range: 4, area: 0, power: 9, acc: 100, element: 'dark', pierce: { res: 12 }, vfx: 'debuff', pose: 'cast', desc: "SP 9 sombrio, ignora 12 RES" },
  // Paladin
  holy_cross:   { name: "Cruz Sagrada", kind: 'phys', mp: 15, range: 3, area: 0, cross: 2, mult: 1.1, acc: 100, element: 'holy', vfx: 'holy', pose: 'attack', desc: "WP x1.1 sagrado em cruz" },
  verdict:      { name: "Veredito", kind: 'mag', mp: 20, range: 3, area: 0, power: 11, acc: 100, ct: 2, element: 'holy', trueDamage: true, vfx: 'holy', pose: 'cast', desc: "SP 11 sagrado, não pode ser absorvido" },
  // Battlemage
  chain_frost:  { name: "Gelo em Cadeia", kind: 'mag', mp: 15, range: 4, area: 0, power: 7, acc: 100, element: 'ice', chain: { jumps: 2, range: 3, falloff: 0.8 }, status: { id: 'slow', chance: 50 }, vfx: 'ice', pose: 'cast', desc: "SP 7 de gelo, salta para mais 2, Lentidão 50%" },
  duelist:      { name: "Floreio do Duelista", kind: 'phys', mp: 8, range: 1, area: 0, mult: 1.0, duelist: 1.6, acc: 100, ignoreEva: true, weaponHit: true, vfx: 'slash', pose: 'attack', desc: "WP x1.6, não erra, em duelo 1 contra 1" },
  // Gunner
  // Third of the same family: SP 9 read off the Gunner's mag L is 17-25 a body against Fireshot's flat 46 for half
  // the MP, so it fired 22 times in 1,800. SP 12 makes the line worth taking when two bodies stand in it.
  ember_lance:  { name: "Lança de Brasa", kind: 'mag', mp: 13, range: 5, area: 0, line: 5, power: 12, acc: 100, element: 'fire', vfx: 'fire', pose: 'cast', desc: "SP 12 de fogo ao longo de uma coluna, linha 5" },
  // Assassin. Backlash is free and enormous, and the recoil is real: it can kill the assassin outright.
  execute:      { name: "Executar", kind: 'phys', mp: 10, range: 1, area: 0, mult: 1.0, execute: { threshold: 0.3, mult: 2.2 }, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', desc: "WP x2.2 contra inimigo abaixo de 30% HP" },
  backlash:     { name: "Repercussão", kind: 'phys', mp: 0, range: 1, area: 0, mult: 2.0, recoil: 0.4, acc: 100, weaponHit: true, vfx: 'bash', pose: 'attack', desc: "WP x2.0, sofre 40% do dano de volta" },
  // Dread Knight
  // SP 7 off the Dread Knight's mag L is 18 damage a body; the class sat at 42% with 83 damage a game, the lowest
  // output of any High-ATK class in the roster, because its only reach record did nothing. SP 10.
  siphon_arc:   { name: "Arco Drenante", kind: 'mag', mp: 15, range: 4, area: 0, power: 10, acc: 100, element: 'dark', chain: { jumps: 2, range: 3, falloff: 0.8 }, drain: 0.5, vfx: 'debuff', pose: 'cast', desc: "SP 10 sombrio, salta para mais 2, cura 50% do dano" },
  // Runesword. the prototype hands this to a sword user at range 1; FABLE's Runesword carries a spear AND Rampart Aura,
  // which seals every tile adjacent to it against enemy movement — a range-1 ability on this class is one no enemy
  // can ever be standing in. `range: 'w'` puts it at the spear's reach 2, which is the only range this class fights
  // at. Measured: 0 uses in 500 battles at range 1.
  pack_tactics: { name: "Táticas de Matilha", kind: 'phys', mp: 8, range: 'w', area: 0, mult: 1.0, allyBonus: { per: 0.25, cap: 0.75 }, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', desc: "WP +25% por aliado adjacente ao usuário, até +75%" },
  // Monsters
  frost_line:   { name: "Linha de Gelo", kind: 'mag', mp: 13, range: 4, area: 0, line: 4, power: 8, acc: 100, element: 'ice', status: { id: 'slow', chance: 60 }, vfx: 'ice', pose: 'cast', desc: "SP 8 de gelo, linha 4 + Lentidão 60%" },
  // Blood Pact costs no MP because it is paid in HP, and this tree's monsters carry hpMul-inflated pools — 25% of a
  // Behemoth is 56 HP, which is why the AI only spends it on a kill or into a weakness.
  blood_pact:   { name: "Pacto de Sangue", kind: 'mag', mp: 0, range: 4, area: 0, power: 15, hpCost: 0.25, acc: 100, element: 'dark', vfx: 'debuff', pose: 'cast', desc: "Gasta 25% do HP máximo, SP 15 sombrio" },
  // ---- Round-6 the prototype tranche: the last genuinely-missing ids, same conversions as above
  // (mp = the prototype cost x1.25, ct = the prototype ct +1, power = the prototype mult x6.7, phys mult 1:1). 26 the prototype ids that
  // are an existing card under another name stay unduplicated (slash/sword_slash/shoot/punch/steal/
  // shield_slam/dash_strike -> attack, cinder_cone -> wildfire, gale_cone -> ki_burst, fire_breath_t ->
  // fire_breath, frost_crest -> frost_line, ...), and second_wind stays CUT: endTurn() hard-assigns
  // u.ct, so a self-CT gift is overwritten the moment it fires (verified).
  // Mechanics, all Engine.resolve-side: dual = two unit picks (no footprint, no hit roll); pull = drag
  // bodies toward the anchor before the blast; blink/dash/teleportHit = caster relocation pushed as a
  // pre-beat knockback so the windup starts from the new tile; scatter = victim to a random free tile.
  // Dual-target
  swap:         { name: "Trocar", kind: 'debuff', mp: 10, range: 4, area: 0, dual: 'swap', dualTeam: 'foes', vfx: 'debuff', pose: 'cast', desc: "Troca a posição de dois inimigos" },
  rescue_swap:  { name: "Troca de Resgate", kind: 'buff', mp: 10, range: 4, area: 0, dual: 'swap', dualTeam: 'allies', vfx: 'buff', pose: 'cast', desc: "Troca a posição de dois aliados" },
  ct_swap:      { name: "Troca Temporal", kind: 'buff', mp: 13, range: 4, area: 0, dual: 'ctSwap', dualTeam: 'allies', vfx: 'buff', pose: 'cast', desc: "Troca o CT de dois aliados" },
  soul_trade:   { name: "Troca de Almas", kind: 'heal', mp: 15, range: 4, area: 0, dual: 'hpSwap', dualTeam: 'allies', vfx: 'cure', pose: 'cast', desc: "Troca o HP de dois aliados" },
  // Pull — the prototype gates these by kind to enemies, so dragged allies are repositioned, never friendly-fired
  tide_pull:    { name: "Puxão da Maré", kind: 'mag', mp: 13, range: 4, area: 1, power: 7, acc: 100, enemyOnly: true, element: 'water', status: { id: 'slow', chance: 60 }, pull: { radius: 3, steps: 3 }, vfx: 'ice', pose: 'cast', desc: "SP 7 de água A1, puxa inimigos + Lentidão 60%" },
  lodestone:    { name: "Pedra-Ímã", kind: 'debuff', mp: 10, range: 4, area: 1, acc: 100, enemyOnly: true, status: { id: 'immobilize', chance: 70 }, pull: { radius: 2, steps: 2 }, vfx: 'debuff', pose: 'cast', desc: "Puxa inimigos em A1 + Imobilização 70%" },
  // Caster relocation
  // Balance pass: mp 10 -> 12 (the prototype x1.25 = 10) and mult 1.2 -> 1.0 (the prototype 1.2). Measured over the
  // shipped default matchup at 200 seeds: the card at the prototype numbers slid A-side 36.0% -> 34.5%, and
  // re-testing the MP cut alone still read 33.0% — the Ninja's ONLY gained card, no other default
  // class changed (rules.js paths for non-flagged abilities are provably identical). At x1.0 its
  // single-target value equals the Ninja's free Throw, so the AI spends 12 MP on it only for a
  // two-body A1 catch: the card stays real content without moving the matchup.
  shadow_step:  { name: "Golpe Sombrio", kind: 'phys', mp: 12, range: 4, area: 1, mult: 1.0, acc: 100, enemyOnly: true, weaponHit: true, blink: true, vfx: 'slash', pose: 'attack2', desc: "Teletransporta até a casa, WP x1.0 ao redor" },
  comet_fall:   { name: "Queda de Cometa", kind: 'mag', mp: 18, range: 5, area: 1, power: 11, acc: 100, ct: 2, enemyOnly: true, element: 'fire', blink: true, vfx: 'fire', pose: 'cast', desc: "Teletransporta até a casa, SP 11 de fogo A1, CT 2" },
  dash_thrust:  { name: "Estocada Veloz", kind: 'phys', mp: 5, range: 4, area: 0, mult: 1.1, acc: 100, weaponHit: true, dash: true, vfx: 'slash', pose: 'attack', desc: "Avança até adjacente, WP x1.1" },
  phantom_cut:  { name: "Corte Fantasma", kind: 'phys', mp: 10, range: 3, area: 0, mult: 1.3, acc: 100, ignoreEva: true, weaponHit: true, teleportHit: true, vfx: 'slash', pose: 'attack2', desc: "Troca de lugar, WP x1.3, não erra" },
  // Balance pass: mult 0.9 -> 1.2 (the prototype 0.9). Probe (shots/gameplay/scatter_probe.mjs): at the prototype
  // numbers Scatter was legal and scored positive at every range yet NEVER won the argmax — Twin Shot
  // holds the same reach at x1.3 for 5 MP and Railshot out-hits it at 6 — 0 uses in 150 packed battles.
  // x1.2 plus the AI's displacement rider puts it just over Twin Shot at close range, which is the
  // slot the prototype built it for: the card that knocks a body off the tile it needs.
  scatter:      { name: "Tiro Disperso", kind: 'phys', mp: 8, range: 3, area: 0, mult: 1.2, acc: 100, ranged: true, weaponHit: true, scatter: true, vfx: 'arrow', pose: 'attack2', desc: "WP x1.2, empurra o inimigo para uma casa aleatória" },
  // Reaction-only pseudo abilities
  counter_hit:  { name: "Contra-ataque", kind: 'phys', mp: 0, range: 'w', area: 0, mult: 1.0, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', hidden: true },
  tackle:       { name: "Contra-investida", kind: 'phys', mp: 0, range: 1, area: 0, wp: 3, acc: 100, knockback: 1, vfx: 'bash', pose: 'attack2', hidden: true },
  riposte_hit:  { name: "Riposta", kind: 'phys', mp: 0, range: 1, area: 0, mult: 0.8, acc: 100, weaponHit: true, vfx: 'slash', pose: 'attack', hidden: true },
  return_shot:  { name: "Revide", kind: 'phys', mp: 0, range: 'w', area: 0, mult: 1.0, acc: 100, ranged: true, vfx: 'arrow', pose: 'attack', hidden: true },
};
Object.assign(ABILITIES, COMPANY_ABILITIES);
for (const k in ABILITIES) ABILITIES[k].id = k;

export const REACTIONS = {
  counter_tackle: { name: "Contra-investida", desc: "Ao sofrer ataque corpo a corpo, revida (WP 3)" },
  reflex_tonic:    { name: "Tônico de Reflexo", desc: "Ao sofrer dano, bebe a poção mais fraca que possui" },
  parry:          { name: "Aparar", desc: "Anula um golpe físico" },
  deflect_arrows:    { name: "Desviar Flechas", desc: "Esquiva de um ataque à distância" },
  counter:        { name: "Contra-ataque", desc: "Ataca o agressor se estiver ao alcance da arma" },
  regenerate:     { name: "Regenerar", desc: "Ao sofrer dano, ganha Regeneração" },
  magic_counter:  { name: "Contra-magia", desc: "Ao sofrer magia, lança-a de volta" },
  mana_shield:    { name: "Escudo de Mana", desc: "O dano é retirado primeiro do MP" },
  caution:        { name: "Cautela", desc: "Ao ser atingido, DEF +33% até o próximo turno" },
  tidal_retort:  { name: "Revide da Maré", desc: "Ao ser atingido, usa Canção da Terra no agressor" },
  dragonheart:    { name: "Coração de Dragão", desc: "Ao ser atingido abaixo de 25% HP, ganha Autoressurreição" },
  shadowstep:     { name: "Passo Sombrio", desc: "Ao sofrer ataque corpo a corpo, ganha Invisibilidade" },
  blade_catch:    { name: "Interceptar Lâmina", desc: "Anula um ataque de arma" },
  mp_restore:     { name: "Restaurar PM", desc: "Ao sofrer dano, restaura 20% MP" },
  absorb_mp:      { name: "Drenar Mana", desc: "Ao ser alvo de magia, ganha seu custo em MP" },
  reflex:         { name: "Reflexo", desc: "Esquiva de um ataque físico" },
  spell_ward:     { name: "Proteção Mágica", desc: "Reduz pela metade um golpe mágico recebido" },
  guardian:       { name: "Guardião", desc: "Recebe o golpe direcionado a um aliado adjacente" },
  riposte:        { name: "Riposta", desc: "Revida golpes corpo a corpo com rapieira (WP ×0.8)" },
  bestial_instinct:{ name: "Instinto Bestial", desc: "Ao ser atingido por monstro, revida com magia azul aprendida" },
  return_fire:    { name: "Revide", desc: "Revida ataques à distância com tiro básico" },
  catch:          { name: "Agarrar", desc: "Agarra uma arma arremessada; anula o ataque" },
  frightful_presence:{ name: "Presença Aterradora", desc: "Agressor corpo a corpo recebe Medo" },
  malediction:    { name: "Maldição", desc: "Agressor corpo a corpo recebe Veneno" },
  aegis:          { name: "Égide", desc: "Reduz pela metade um golpe físico recebido" },
};
// §5.1.10: the equip-permission supports carry their item's Weight, which is the +1 tick tempo cost of §2.1.
export const EQUIP_SUPPORTS = new Set(['equip_heavy', 'equip_spears', 'equip_shields', 'dual_wield']);
export const SUPPORTS = {
  jp_boost: { name: "Bônus de JP", desc: "+50% de JP recebido" }, throw_item: { name: "Arremessar Item", desc: "Alcance de item 1 → 4" }, equip_heavy: { name: "Equipar Armadura Pesada", desc: "Pode usar armadura pesada" },
  concentrate: { name: "Concentrar", desc: "Ataques ignoram EVA" }, martial_arts: { name: "Artes Marciais", desc: "WP desarmado = 4 + ATK÷16" }, healing_boost: { name: "Bônus de Cura", desc: "Cura +25%" },
  arcane_focus: { name: "Foco Arcano", desc: 'MAG +25%' }, short_charge: { name: "Carga Rápida", desc: "CT reduzido pela metade (arredonda para cima)" }, nimble: { name: "Agilidade", desc: 'EVA +10' },
  natures_blessing: { name: "Bênção da Natureza", desc: "ATK/MAG +1 em terreno natural" }, equip_spears: { name: "Equipar Lanças", desc: "Pode empunhar lanças" }, dual_wield: { name: "Duas Armas", desc: "Segundo golpe a ×0.5" },
  doublehand: { name: "Duas Mãos", desc: "WP com duas mãos ×1.5" }, half_mp: { name: "Metade do PM", desc: "Custo de MP ×0.5" }, defense_boost: { name: "Bônus de Defesa", desc: 'DEF +20%' },
  fortify: { name: "Fortificar", desc: 'DEF +20%' }, undead: { name: "Morto-vivo", desc: "Absorve trevas, imune a Veneno" },
  equip_shields: { name: "Equipar Escudos", desc: "DEF +2 e +5 EVA de um escudo" }, doublecast: { name: "Magia Dupla", desc: "Lança duas vezes magia de CT ≤1 por MP ×1.5" },
  learn: { name: "Aprender", desc: "Aprende habilidade de monstro ao ser atingido por ela" }, eye_for_distance: { name: "Olho de Longo Alcance", desc: "Alcance da arma +1" },
  trickster: { name: "Trapaceiro", desc: "Habilidades de estado +20% de acerto" }, assassinate: { name: "Assassinar", desc: "Ataques por trás causam +50%" },
  rampart_aura: { name: "Aura de Muralha", desc: "Inimigos não passam por casas adjacentes" }, arcane_reservoir: { name: "Reserva Arcana", desc: "MP máximo +30%" },
  tracker: { name: "Rastreador", desc: "+1 alcance em habilidade que já alcança mais de 1 casa" },
};
export const MOVEMENTS = {
  move_plus1: { name: "Movimento +1", move: 1 }, move_plus2: { name: "Movimento +2", move: 2 }, jump_plus2: { name: "Salto +2", jump: 2 }, acrobat: { name: "Acrobata", jump: 2, noFall: true },
  scavenger: { name: "Coletor", desc: "Revela itens escondidos" }, bulwark_advance: { name: "Avanço do Baluarte", desc: "Aliado adjacente ganha DEF +2 até seu próximo turno" },
  fleet_foot: { name: "Pés Ligeiros", move: 1, desc: "Movimento +1, atravessa aliados" }, pilgrims_step: { name: "Passo do Peregrino", desc: "Movimento +1 ao terminar adjacente a um aliado" },
  move_mp_up: { name: "Movimento: PM+", desc: "+3 MP por casa percorrida" }, teleport: { name: "Teletransporte", desc: "Move-se dentro do alcance ignorando terreno" },
  terrain_walker: { name: "Caminhante do Terreno", desc: "Atravessa água livremente" }, ignore_height: { name: "Ignorar Altura", jump: 99 }, shinobi_stride: { name: "Passo Shinobi", jump: 3, noFall: true },
  unyielding_step: { name: "Passo Inabalável", desc: "Não pode ser empurrado; movimento +1 em solo plano" }, float_move: { name: "Flutuação", jump: 1, desc: "Imune a efeitos do solo" },
  spirit_walk: { name: "Caminhada Espiritual", move: 1, desc: "Movimento +1, atravessa inimigos" },
  heavy_stride: { name: "Passo Pesado", desc: "Sem penalidade de ritmo por armadura pesada" }, runners_grace: { name: "Graça do Corredor", move: 1, desc: "Movimento +1, altura ≤1 conta como plano" },
  beast_path: { name: "Caminho da Besta", move: 1, desc: "Movimento +1, atravessa monstros" }, gunslingers_perch: { name: "Poleiro do Atirador", desc: "Movimento +1 ao começar em posição elevada" },
  shadow_step: { name: "Passo das Sombras", move: 1, desc: "Movimento +1; sem contra-ataque após mover ≥3 casas" }, menacing_advance: { name: "Avanço Ameaçador", desc: "Inimigos adjacentes perdem 10 CT" },
  vanguard: { name: "Vanguarda", desc: "Movimento +1 com aliado a até 2 casas no início do turno" }, fell_approach: { name: "Aproximação Sinistra", desc: "Inimigos atravessados sofrem um pulso de Veneno" },
};

// ---- Statuses (§2.4). turns = own-turn countdown; ticks = clock-tick countdown (Stop). neg = ailment (curable), pos = buff (dispellable).
export const STATUS = {
  poison:     { name: "Veneno", neg: true, turns: 3, tickHp: -0.10 },
  blind:      { name: "Cegueira", neg: true, turns: 3, hitMul: 0.5 },
  silence:    { name: "Silêncio", neg: true, turns: 3 },
  sleep:      { name: "Sono", neg: true, turns: 3, skipTurn: true, noReact: true, breaksOnHit: true },
  slow:       { name: "Lentidão", neg: true, turns: 3, spdMul: 0.5, cancels: 'haste' },
  haste:      { name: "Aceleração", pos: true, turns: 3, spdMul: 1.5, cancels: 'slow' },
  stop:       { name: "Paralisia", neg: true, turns: 2, frozen: true, noReact: true },
  immobilize: { name: "Imobilização", neg: true, turns: 2, noMove: true },
  disable:    { name: "Incapacidade", neg: true, turns: 1, noAct: true, noReact: true },
  fear:       { name: "Medo", neg: true, turns: 3, atkMul: 0.75, magMul: 0.75, noReact: true },
  charm:      { name: "Encanto", neg: true, turns: 1, breaksOnHit: true },
  protect:    { name: "Proteção", pos: true, turns: 3, defMul: 1.33 },
  shell:      { name: "Barreira Mágica", pos: true, turns: 3, resMul: 1.33 },
  regen:      { name: "Regeneração", pos: true, turns: 3, tickHp: 0.10 },
  reraise:    { name: "Autoressurreição", pos: true, turns: 99 },
  vanish:     { name: "Invisibilidade", pos: true, turns: 99, untilAct: true },
  float:      { name: "Flutuação", pos: true, turns: 3 },
  // stat modifiers (bounded ±3 ATK/MAG/DEF, ±2 SPD; §5.1.7)
  focus:      { name: "Concentração", pos: true, turns: 3, mod: 'atkMod' },
  yell:       { name: "Grito", pos: true, turns: 3, mod: 'spdMod' },
  def_down:   { name: "Armadura Rompida", neg: true, turns: 3, mod: 'defMod' },
  atk_down:   { name: "Arma Rompida", neg: true, turns: 3, mod: 'atkMod' },
  spd_down:   { name: "Velocidade Reduzida", neg: true, turns: 3, mod: 'spdMod' },
  caution:    { name: "Cautela", pos: true, turns: 1, defMul: 1.33 },
  bulwark:    { name: "Baluarte", pos: true, turns: 1, mod: 'defMod' },
  // R9: was turns 99 (the rest of the battle). §5.1.5 caps debuffs at 3 turns, and a permanent Disarm is what turned
  // the Chapter I opener into a 150-400-turn grind: one Lv 1 Cutpurse disarmed the Knight AND the Wyrmlancer, who then
  // spent twenty rounds trading 3-point hits. Now the victim recovers its weapon after 3 of its own turns.
  unarmed:    { name: "Desarmado", neg: true, turns: 3, unarmed: true },
  cover:      { name: "Cobertura", pos: true, turns: 1 },
  intimidate: { name: "Intimidação", pos: true, turns: 99 },
  curse:      { name: "Maldição", neg: true, turns: 3 },
  reflect:    { name: "Reflexão", pos: true, turns: 3 },
};
export const MOD_STATUS = { atkMod: { up: 'focus', down: 'atk_down' }, defMod: { up: 'bulwark', down: 'def_down' }, spdMod: { up: 'yell', down: 'spd_down' } };

// Earthsong table: user's tile type → element + status (Confuse is not in §2.4, wood uses Blind).
export const EARTHSONG = {
  g: { name: "Incêndio", element: 'fire', status: 'blind' }, k: { name: "Incêndio", element: 'fire', status: 'blind' },
  s: { name: 'Tremor', element: 'earth', status: 'immobilize' }, r: { name: 'Tremor', element: 'earth', status: 'immobilize' },
  w: { name: "Torrente", element: 'water', status: 'slow' }, d: { name: "Sumidouro", element: 'earth', status: 'stop', turns: 1 },
  b: { name: "Fogo-Fátuo", element: 'fire', status: 'blind' },
};

// the genre names each job's action set as a command ("Fundaments", "Items", "Black Magicks"); the Act menu shows the
// primary set and the secondary set under these names (player.js), and progression.js's shop headers use them.
export const SKILLSET = {
  footman: 'Fundamentos', apothecary: 'Itens', knight: 'Artes da Guerra', archer: 'Mira', monk: 'Artes Marciais', cleric: 'Magias Brancas',
  sorcerer: 'Magias Negras', chronomancer: 'Magias Temporais', thief: 'Roubo', earthshaper: 'Canção da Terra', wyrmlancer: 'Salto', ninja: 'Arremesso',
  blademaster: 'Iaido', conjurer: 'Invocação', mystic: 'Artes Místicas', paladin: 'Espada Sagrada', battlemage: 'Magias Vermelhas', beastsage: 'Magias Azuis',
  gunner: 'Pontaria', juggler: 'Truques', assassin: 'Assassinato', dreadknight: 'Medo', runesword: 'Runas', warlock: 'Feitiços',
  guardian: 'Baluarte', hunter: 'Caça', oathknight: 'Juramento das Brasas', blacksmith: 'Forja', necromancer: 'Necromancia', bellwarden: 'Toques Fúnebres', chirurgeon: 'Cirurgia',
  wendigo: 'Besta', vampire: 'Sangue', boar: 'Besta', beetle: 'Besta', gloomhound: 'Besta', colossus: 'Titã', ossuary: 'Morte-viva',
  skeleton: 'Morte-viva', wyrm: 'Dracônico', cockatrice: 'Besta', ghost: 'Espectral', werewolf: 'Besta', hound: 'Besta', treant: 'Silvestre', zombie: 'Morte-viva', behemoth: 'Besta',
};
