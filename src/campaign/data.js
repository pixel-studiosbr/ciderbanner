// Chapter content for the campaign shell: the realm map, its battle nodes, the story beats, the starting
// company and every recruit. Pure data (no DOM, no three.js) so the shell screens, the battle page and any
// headless check can import it. Map ids are the registry ids in src/world/mapregistry.js; place names here
// are our own (the map module's display name is never shown in the campaign).
//
// Node coordinates are in the painted map's own pixel space (assets/worldmap.jpg, 1376 x 768).

// Chapters. Each has its own painted region (assets/worldmap.jpg, worldmap2.jpg -- both 1376 x 768) and its nodes carry `ch`.
// CHAPTER is LIVE: it reads whichever chapter the loaded save is in (save.js validate() calls setChapter), so every screen and
// the battle cover that print `CHAPTER.roman` follow the save without knowing chapters exist. Nodes default to ch 1.
export const CHAPTERS = [
  { no: 1, roman: 'I', name: "O Juramento das Brasas", region: "Southmarch", home: 'hollin' },
  { no: 2, roman: 'II', name: "A Coroa Vazia", region: "Northreach", home: 'road_south' },
];
let curChapter = 1;
export function setChapter(n) { curChapter = CHAPTERS[(+n || 1) - 1] ? +n : 1; }
export const chapterInfo = (n) => CHAPTERS[(+n || 1) - 1] || CHAPTERS[0];
export const CHAPTER = {
  get no() { return chapterInfo(curChapter).no; }, get roman() { return chapterInfo(curChapter).roman; }, get name() { return chapterInfo(curChapter).name; },
};
export const MAP_IMG = { w: 1376, h: 768 };
export const chOf = (n) => n?.ch || 1;

// Speakers: portrait sprite comes from the class sheet (units/roster.js spriteFor).
export const CAST = {
  aldric: { name: 'Aldric', cls: 'knight' },
  seren: { name: 'Seren', cls: 'cleric' },
  tobin: { name: 'Tobin', cls: 'archer' },
  ysolde: { name: 'Ysolde', cls: 'sorcerer' },
  brannoc: { name: 'Brannoc', cls: 'wyrmlancer' },
  pell: { name: 'Pell', cls: 'footman' },
  wren: { name: 'Wren', cls: 'hunter' },
  osric: { name: 'Osric', cls: 'monk' },
  mirela: { name: 'Mirela', cls: 'earthshaper' },
  corvina: { name: 'Corvina', cls: 'dreadknight' },
  varg: { name: 'Varg', cls: 'thief' },
  acolyte: { name: "Acólito Cinzento", cls: 'warlock' },
  galen: { name: "Sir Galen", cls: 'blademaster' },
  malquor: { name: 'Malquor', cls: 'necromancer' },
  // Chapter II
  tamsin: { name: 'Tamsin', cls: 'runesword' },
  hesper: { name: 'Hesper', cls: 'gunner' },
  warden: { name: "Guardião do Sino da Coroa", cls: 'bellwarden', foe: true },
  crane: { name: "Carroceiro-mestre Crane", cls: 'knight', foe: true },
  vey: { name: 'Ossian Vey', cls: 'bellwarden', foe: true },
  headsman: { name: "Carrasco da Coroa", cls: 'assassin', foe: true },
  maule: { name: "Chanceler Maule", cls: 'vampire', foe: true },
  // Story staging (src/campaign/stage): bosses that speak or are named on the battle map.
  ashmaw: { name: "Mandíbula de Cinzas", cls: 'behemoth', foe: true },
  cerberus: { name: "Cérbero Sombrio", cls: 'gloomhound', foe: true },
  barrowking: { name: "Rei do Túmulo", cls: 'colossus', foe: true },
  narrator: { name: '', cls: null },
};
for (const k of ['varg', 'acolyte', 'galen', 'malquor']) CAST[k].foe = true;

// The Cinder Company at the start of the chapter. Six sworn, five may take the field.
export const START_ROSTER = [
  // The captain wears the Ember Oath Signet (R10: SPD +1, Move +1, ATK +1; R12: Move +1, ATK +1 -- the Oathknight is SPD M on
  // his own, so the signet's SPD point went with the job it was compensating for): a SPD-L Knight otherwise arrived after every
  // fight was decided and dealt 12-24 damage a battle across the chapter (campaignsim detail=1, R10).
  // R12: and he is no longer a plain Knight. He takes the field in his own hero job, the Oathknight (src/game/data.js,
  // progression.swearHero), with the Knight he was kept as his secondary and heroJp in the new job, which is enough for
  // Job Lv 2 and the Oathbound Charge the first time the player opens Learn Abilities.
  { key: 'aldric', name: 'Aldric', cls: 'knight', lvl: 3, brv: 70, hero: true, heroJob: 'oathknight', heroJp: 100, gear: { acc: 'oath_signet' } },
  { key: 'seren', name: 'Seren', cls: 'cleric', lvl: 2, brv: 55 },
  { key: 'tobin', name: 'Tobin', cls: 'archer', lvl: 2, brv: 62 },
  { key: 'ysolde', name: 'Ysolde', cls: 'sorcerer', lvl: 2, brv: 58 },
  { key: 'brannoc', name: 'Brannoc', cls: 'wyrmlancer', lvl: 4, brv: 74 },
  { key: 'pell', name: 'Pell', cls: 'footman', lvl: 1, brv: 66 },
];
export const START_PARTY = ['aldric', 'seren', 'tobin', 'ysolde', 'brannoc'];
export const START_FLORINS = 1200;

// Mercenaries for hire at Hollin Keep (Muster). Names are drawn in order, then numbered.
export const HIRELINGS = [
  { cls: 'footman', cost: 400, names: ['Dorran', 'Kit', 'Aelis', 'Bram'] },
  { cls: 'apothecary', cost: 500, names: ['Nell', 'Jory', 'Maud', 'Piers'] },
];

// A few spare pieces in the company chest at the start, so the Equip command has something to show from minute one.
export const START_ITEMS = { felt_cap: 2, leather_bracer: 1 };

// Towns: world-map nodes with a shop (and, at Hollin, the muster). `needs` = story nodes cleared before the town shows.
// Shop stock is item tiers (src/game/equipment.js) unlocked by chapter progress; rare boss relics are never stocked.
// `slots` narrows a stock line to some equipment slots (weapon | shield | head | body | acc).
export const TOWNS = [
  { id: 'hollin', name: "Fortaleza de Hollin", x: 262, y: 548, needs: [], hire: true, keeper: 'apothecary', desc: "Sede da Companhia das Cinzas. Contrate mercenários, equipe a companhia e parta.",
    shop: { name: "Intendente da Fortaleza", greet: "Aço em troca das moedas da Coroa. Cuidado com o fio.", stock: [{ needs: [], tiers: [1] }, { needs: ['b2'], tiers: [2], slots: ['weapon', 'shield', 'head', 'body'] }] } },
  { id: 'tollgate', name: "Mercado do Pedágio", lbl: 'up', x: 868, y: 354, needs: ['b3'], links: ['b3'], keeper: 'blacksmith', desc: "Uma torre de pedágio murada onde a estrada do aqueduto encontra o desfiladeiro. Seus ferreiros vendem a quem pagar o pedágio.",
    shop: { name: "Ferraria do Pedágio", greet: "Aço do aqueduto, forjado no desfiladeiro. Melhor do que qualquer coisa em Hollin.", stock: [{ needs: [], tiers: [2] }, { needs: ['b4'], tiers: [3], slots: ['weapon', 'shield', 'head', 'body'] }] } },
  { id: 'gullwater', name: 'Gullwater', x: 1180, y: 478, needs: ['b5'], links: ['b5'], keeper: 'juggler', desc: "Uma cidade portuária de comerciantes de sal e vendedores de relíquias, o último porto livre antes do pântano.",
    shop: { name: "Curiosidades de Gullwater", greet: "Amuletos de todos os navios da baía. Sem devoluções depois de sair do cais.", stock: [{ needs: [], tiers: [3] }] } },
];
// Chapter II towns (the Northreach).
TOWNS.push(
  { id: 'vesk', ch: 2, name: 'Vesk Hollow', lbl: 'up', x: 488, y: 336, needs: ['c2'], links: ['c2'], hire: true, keeper: 'runesword', desc: "Uma vila murada na colina, sob uma torre sineira. Seu ferreiro tem aço frio, e os jovens querem que a Coroa responda pelo dízimo.",
    shop: { name: "Forja de Vesk", greet: "Aço do norte. Mantém o fio no frio, ao contrário do aço do sul.", stock: [{ needs: [], tiers: [3] }, { needs: ['c4'], tiers: [4], slots: ['weapon', 'shield'] }] } },
  { id: 'karsmoor', ch: 2, name: "Mercado de Karsmoor", lbl: 'right', x: 784, y: 480, needs: ['c5'], links: ['c5'], keeper: 'blacksmith', desc: "O mercado dos trabalhadores da fundição voltou a ficar barulhento agora que os fornos esfriaram. Tudo que a Coroa encomendou e não pagou está à venda.",
    shop: { name: "Lojas da Fundição", greet: "Equipamento da Coroa, com desconto de traidor. O chanceler não precisará dele.", stock: [{ needs: [], tiers: [3, 4] }] } },
);
// Roads between regions: a node on each painted map that switches the world map to the other region (from Chapter II on).
export const ROADS = [
  { id: 'road_north', ch: 1, to: 2, needs: [], name: "Estrada Greyspine", x: 664, y: 150, links: ['b3'], desc: "A antiga estrada para o norte pelas montanhas Greyspine, rumo a Northreach." },
  { id: 'road_south', ch: 2, to: 1, needs: [], name: "Estrada para Hollin", x: 236, y: 652, desc: "De volta ao sul pelas Greyspine, rumo à Fortaleza de Hollin e Southmarch." },
];
export const TOWN = TOWNS[0];   // the company's home (legacy name: the muster and the default map position)
export const TOWN_BY_ID = Object.fromEntries(TOWNS.map((t) => [t.id, t]));

// kind: 'story' advances the chapter; 'side' is optional and repeatable (levels scale with the company).
// enemies: [cls, lvl, name?, boss?]; lvl on side battles is an offset from the company's average level. `boss` is a per-enemy
// override honoured by campaign.enemiesFor -> progression.enemyOpts: { lvlBonus, learned, equip (merged over the level kit),
// hpMul, name, sprite, scale, reaction, support, movement }. spoils: { pool, n, rare? } item drops on a win (n distinct
// picks from pool); relic: a boss's signature item, dropped on the first clear.
// Line-ups and levels are tuned with `node src/game/campaignsim.mjs n=128 jobs=8` (the whole chapter, both sides on
// ai.js, applyResults between battles): AI-played party first-try win rate b1 ~89% down to b7 ~66-72%, 8-15 rounds.
// R10 (equipment): the sim's company now shops before every battle and wears the level kit's mirror on the enemy side,
// so these levels are one tier-step higher than R9's; on the R10 maps, n=256: b1 89 s1 87 b2 83 b3 82 s2 88 b4 79
// b5 79 b6 71 b7 64. Levels 4->5 and 6->7 are ALSO gear steps (equipment.enemyTier), the steepest cliffs in the table.
// Enemy levels are steppy, not smooth: a class gains an action at levels 3/6/9, its R/S/M at 2/3/4 and a secondary
// set at 8 (progression.enemyOpts), so one level on a boss can move a battle 20+ points -- re-run the sim after edits.
// R12 (hero job): the Oathknight lifted every battle 5-20 points (b3 95, b4 93, b7 83), so the line-ups below were re-tuned
// to the old band: b2 Deserter 5 / Camp Thief 4, b3 Bowman 5 and Varg hpMul 1.3, b4 Acolyte 10 / Pikeman 9 / Risen 9 /
// Risen Archer 8 / Cantor 10, b6 Veiled Blade 9 / Invoker 9 and Ash-Maw hpMul 1.65, b7 Malquor 13 (hpMul 1.8) / Wyrm 11 /
// Echoes 11+10 / Captain 10, s1 last hound +2. n=384: b1 84 s1 86 b2 82 b3 80 s2 88 b4 76 b5 72 b6 65 b7 70.
// needs: node ids that must be cleared first. links: roads drawn on the map (to earlier nodes).
export const BATTLES = [
  {
    id: 'b1', kind: 'story', map: 'wendford_crossing', name: "Vau do Wend", x: 502, y: 512, links: ['hollin'], needs: [],
    blurb: "Bandidos aguardam onde a velha estrada cruza o rio Wend.",
    // Parity r13: the 84% the sim reported for this line-up was a company that had already spent 970 florins at Hollin; the
    // New Game flow goes Formation -> Wend Ford with the starter kit, where it won 64% (the browser AI-party matched it:
    // 8/12). The two Poachers' charged Focused Shots (50+ on a mage) decided it, so they drop to Lv 3 / 3 (integrator: ~90% AI first try, not a 97% walkover): 97% at 3/2 AI first
    // try with the default five, ~52% with Pell (Lv 1) fielded instead of Brannoc.
    enemies: [['thief', 4, "Batedor de Carteiras"], ['footman', 4, "Bandido"], ['footman', 4, "Bandido"], ['archer', 3, "Caçador Ilegal"], ['archer', 3, "Caçador Ilegal"]],
    florins: 600, recruit: null, spoils: { pool: ['dirk', 'felt_cap', 'linen_tunic', 'shortbow', 'leather_bracer'], n: 1 },
    intro: [
      ['narrator', "No ano em que a longa guerra terminou, a Coroa não tinha mais dinheiro para soldados. Em vez disso, contratou companhias mercenárias."],
      ['brannoc', "Uma carroça, uma caixa, três dias até Ravenscar. A Coroa paga o dobro e não faz perguntas. Gosto de clientes assim."],
      ['ysolde', "Eu gostaria de fazer uma pergunta. Por que a caixa está vibrando?"],
      ['aldric', "Deixe-a lacrada. Fomos pagos para transportá-la, não para abri-la."],
      ['tobin', "Cavaleiros na outra margem. Quatro... não, cinco. Sem estandartes."],
      ['aldric', "Afastem as carroças da água. Companhia, comigo!"],
    ],
    outro: [['brannoc', "Escória das estradas, mas bem alimentada. Alguém pagou para estarem aqui."], ['seren', "Um deles tinha um capuz cinzento dobrado na mochila. Como o de um sacerdote."]],
  },
  {
    // R15 (integrator): story-fit maps -- b2 marrow_camp, s2 watchtower_ruin, s3 rimewood, c2 vesk_hollow, c3 tithe_road,
    // s4 varg_shore, c6 kings_road, c7 undercroft, c8 aurelmont_nave. Their shorter approaches made b2/c7/c8 ~+10 easier,
    // so every enemy in those three nodes is +1 level.
    id: 'b2', kind: 'story', map: 'marrow_camp', name: "Planícies de Marrow", x: 650, y: 470, links: ['b1'], needs: ['b1'],
    blurb: "Acampamento noturno na planície aberta. Algo está caçando a companhia.",
    // R18 (review17 P5): b2 was a full rout on Normal for a player straight out of b1 (Lv 2-3 party); every foe -1 Lv.
    enemies: [['hound', 4, "Cão das Cinzas"], ['hound', 4, "Cão das Cinzas"], ['footman', 5, "Desertor"], ['apothecary', 5, "Ladrão do Acampamento"], ['archer', 5, "Desertor"]],
    florins: 800, recruit: { key: 'wren', name: 'Wren', cls: 'hunter', lvl: 3, brv: 64 }, spoils: { pool: ['boar_spear', 'iron_sallet', 'hempen_robe', 'leather_bracer', 'hatchet'], n: 2 },
    intro: [
      ['narrator', "Duas noites depois de sair de Hollin, a planície fica silenciosa. Até os grilos param."],
      ['tobin', "Cães. Cães das cinzas, pelo cheiro. Alguém os trouxe desde as terras queimadas."],
      ['pell', "Cães não carregam tochas, senhor."],
      ['aldric', "Desertores atrás da matilha. Querem a carroça. Cerquem-na e resistam."],
    ],
    outro: [
      ['wren', "Rastreei essa matilha por três semanas. Vocês a eliminaram em uma noite. Posso ir com vocês?"],
      ['ysolde', "Aldric. A caixa está aberta. A pedra que estava dentro sumiu."],
      ['brannoc', "Varg. Era o nó de Varg no arreio. Ele vai fugir pela estrada do aqueduto."],
    ],
  },
  {
    id: 'b3', kind: 'story', map: 'aqueduct_span', name: "Antigo Aqueduto", x: 716, y: 352, links: ['b2'], needs: ['b2'],
    blurb: "Varg, o chefe dos bandidos, leva a pedra pelo alto aqueduto.",
    // BOSS Varg: was a pushover -- his Lv 6 learned set was Steal Weapon / Pilfer / Beguile, so he opened every fight
    // stealing and never drew blood. Now a knife-fighter who dashes and blinks in (Dash Thrust, Phantom Cut) with his
    // Magpie's Kris (WP 8, Disarm on hit) doing the stealing for him, on Wayfarer Boots.
    enemies: [['thief', 7, 'Varg', { learned: ['dash_thrust', 'phantom_cut', 'beguile'], equip: { weapon: 'magpie_kris', acc: 'wayfarer_boots' }, hpMul: 1.2 }],
      ['archer', 5, "Arqueiro"], ['knight', 4, "Mercenário"], ['sorcerer', 4, "Mago Errante"], ['apothecary', 4, "Mensageiro"]],
    florins: 1100, recruit: null, spoils: { pool: ['viper_kris', 'plumed_hat', 'leather_jerkin', 'longbow'], n: 2 }, relic: 'magpie_kris',
    intro: [
      ['varg', "Brannoc! Ainda carregando as caixas da Coroa? Os capuzes cinzentos pagam melhor, velho amigo."],
      ['brannoc', "Você nunca foi meu amigo, Varg. Devolva a pedra e deixarei você nadar."],
      ['varg', "Ela canta, sabia? À noite. Ficarei feliz em me livrar dela."],
      ['aldric', "Pela ponte, então. Cuidado onde pisam."],
    ],
    outro: [
      ['varg', "Tarde demais... os acólitos a levaram ao amanhecer. Para o norte, rumo aos vinhedos. Que os deuses ajudem Lornhill."],
      ['seren', "Ele está tremendo. Seja lá o que essa pedra faz, ele viu."],
    ],
  },
  {
    id: 'b4', kind: 'story', map: 'highland_terraces', name: "Terraços de Lornhill", x: 790, y: 262, links: ['b3'], needs: ['b3'],
    blurb: "Os vinhedos estão cheios de mortos, e um sino está tocando.",
    enemies: [['warlock', 9, "Acólito Cinzento"], ['skeleton', 8, "Piqueiro Reanimado"], ['zombie', 7, "Reanimado"], ['skeleton', 8, "Arqueiro Reanimado"], ['mystic', 8, "Cantor do Coro"]],
    florins: 1400, recruit: { key: 'osric', name: 'Osric', cls: 'monk', lvl: 6, brv: 72 }, spoils: { pool: ['silk_robe', 'cleric_staff', 'hermits_rosary', 'barbute', 'frost_rod'], n: 2 },
    intro: [
      ['narrator', "Lornhill enterrou duzentos homens no último ano da guerra. Esta noite eles caminham pelos terraços."],
      ['acolyte', "Está ouvindo? A Pedra-Sino recorda cada voz que a guerra silenciou. Só ajudamos essas vozes a responder."],
      ['osric', "Eram os túmulos dos meus irmãos. Sejam vocês quem forem, defenderei o terraço superior com vocês."],
      ['aldric', "Derrubem os cantores primeiro. Os mortos seguem a canção."],
    ],
    outro: [
      ['osric', "Eles se deitaram quando o cantor caiu. Simplesmente... deitaram, como homens cansados."],
      ['acolyte', "Sir Galen guarda as Pontes Gêmeas. Vocês não passarão."],
    ],
  },
  {
    id: 'b5', kind: 'story', map: 'twin_span', name: "Pontes Gêmeas", x: 984, y: 390, links: ['b4'], needs: ['b4'],
    blurb: "Cavaleiros do Coro defendem as duas pontes sobre o desfiladeiro.",
    // BOSS Ser Galen: the Oathblade (WP 9, Fear on hit) and Night Edge as his opening verb -- the Choir's champion
    // breaks your nerve before he breaks your line. Guardian's Sigil keeps him under Protect.
    enemies: [['blademaster', 8, "Sir Galen", { learned: ['night_edge', 'wrath_draw', 'blade_veil'], equip: { weapon: 'oathblade' }, hpMul: 1.3 }],
      ['dreadknight', 6, "Cavaleiro do Coro"], ['knight', 7, "Cavaleiro do Coro"], ['archer', 6, "Arqueiro da Ponte"], ['chronomancer', 6, "Cronista do Coro"]],
    florins: 1800, recruit: { key: 'corvina', name: 'Corvina', cls: 'dreadknight', lvl: 8, brv: 70 }, spoils: { pool: ['steel_cuirass', 'kite_shield', 'mistcutter', 'brawlers_cuff'], n: 2 }, relic: 'oathblade',
    intro: [
      ['galen', "Companhia das Cinzas. Vocês matam por moedas. Nós matamos para que ninguém jamais seja esquecido."],
      ['aldric', "Você ergueu os mortos de uma vila para cavarem suas trincheiras. Isso não é recordar."],
      ['corvina', "Sir Galen... ele não está errado. Vimos os vinhedos. Não foi isso que juramos."],
      ['galen', "Cale-se, Corvina, e defenda a ponte."],
    ],
    outro: [
      ['corvina', "Jurei ao Coro honrar os mortos, não fazê-los marchar. Deixe-me acompanhá-los. Conheço os portões de Ravenscar."],
      ['brannoc', "Uma desertora na companhia. Bem. Já tivemos coisa pior."],
    ],
  },
  {
    id: 'b6', kind: 'story', map: 'ravenscar_ascent', name: "Subida de Ravenscar", x: 1036, y: 170, links: ['b5'], needs: ['b5'],
    blurb: "Avance pela estrada do penhasco até a fortaleza dominada pelo Coro.",
    // BOSS Ash-Maw: the chained beast carries the Cinder Heart in its chest (auto-Regen, fire +25%, drinks fire) and
    // stands a head taller than a normal behemoth. Break it fast or it breathes back what you took.
    enemies: [['behemoth', 9, "Mandíbula de Cinzas", { equip: { acc: 'cinder_heart' }, hpMul: 1.5, scale: 1.12 }], ['ninja', 8, "Lâmina Velada"], ['conjurer', 8, "Invocador do Coro"], ['knight', 8, "Guarda do Portão"]],
    florins: 2400, recruit: null, spoils: { pool: ['chain_shirt', 'sages_circlet', 'wayfarer_boots', 'snaphance'], n: 2 }, relic: 'cinder_heart',
    intro: [
      ['corvina', "A estrada do penhasco é o único caminho. Mantêm uma besta acorrentada no segundo portão."],
      ['ysolde', "Você fala como se fosse uma besta pequena."],
      ['tobin', "Não é uma besta pequena."],
      ['aldric', "Subam a estrada, portão por portão. Ninguém luta sozinho."],
    ],
    outro: [
      ['corvina', "Malquor não está aqui. A capela no pântano... ele pretende tocar a pedra onde jaz o exército afogado."],
      ['seren', "Dez mil mortos sob aquela água. Se despertarem..."],
    ],
  },
  {
    id: 'b7', kind: 'story', map: 'sunken_choir', name: "Capela Afogada", x: 924, y: 592, links: ['b6'], needs: ['b6'], final: true,
    blurb: "O hierofante Malquor toca a Pedra-Sino sobre o exército afogado.",
    // BOSS Malquor: wears the Bell-Stone Shard -- he rises once from his first defeat (auto-Reraise) and casts harder.
    enemies: [['necromancer', 13, 'Malquor', { equip: { acc: 'bell_shard' }, hpMul: 1.8 }], ['wyrm', 11, "Dragão do Pântano"], ['ghost', 11, "Eco Afogado"], ['ghost', 11, "Eco Afogado"], ['skeleton', 10, "Capitão Reanimado"]],
    florins: 3500, recruit: null, spoils: { pool: ['great_helm', 'sages_vestment', 'guardian_sigil', 'dawn_staff'], n: 2 }, relic: 'bell_shard',
    intro: [
      ['malquor', "Vocês mesmos a trouxeram até mim, mercenários. Todas as estradas que percorreram eram minhas."],
      ['aldric', "Transportamos uma caixa. Viemos recuperá-la."],
      ['malquor', "Escutem. A guerra acabou e ninguém disse seus nomes. A Pedra-Sino dirá todos de uma vez."],
      ['seren', "Então diremos seus nomes por você, quando tudo acabar. Companhia, comigo!"],
    ],
    outro: [
      ['narrator', "A Pedra-Sino se parte com um som semelhante a um último suspiro. O pântano silencia."],
      ['brannoc', "Pagamento dobrado. Disseram-me que a Coroa não faz perguntas."],
      ['aldric', "Então é melhor começar. Alguém fabricou aquela pedra. E havia mais de uma caixa no manifesto."],
      ['narrator', "Fim do Capítulo I. O Juramento das Brasas."],
    ],
  },
  // --- optional, repeatable ---
  {
    id: 's1', kind: 'side', map: 'saltglass_dunes', name: "Dunas Saltglass", x: 282, y: 262, links: ['hollin'], needs: ['b1'],
    blurb: "Bestas se reúnem nos poços das dunas. Boa caça, pagamento justo.",
    enemies: [['cockatrice', 2], ['hound', 2], ['cockatrice', 2], ['werewolf', 2], ['hound', 2]],
    florins: 500, recruit: { key: 'mirela', name: 'Mirela', cls: 'earthshaper', lvl: 4, brv: 60 }, recruitOnce: true,
    spoils: { pool: ['leather_jerkin', 'plumed_hat', 'hatchet', 'leather_bracer', 'sorcerers_band'], n: 1, rare: { id: 'wayfarer_boots', chance: 0.15 } },
    intro: [
      ['mirela', "Vocês são a Companhia das Cinzas? Ótimo. Os poços estão infestados e minha guilda não quer pagar ajuda. Parecem baratos."],
      ['brannoc', "Não somos baratos. Temos preços acessíveis."],
    ],
    outro: [['mirela', "A areia me escuta, sabia? Levem-me com vocês e ela também os escutará."]],
    repeatIntro: [['narrator', "Os poços das dunas atraíram bestas novamente."]],
  },
  {
    id: 's2', kind: 'side', map: 'watchtower_ruin', name: "Ruínas da Torre de Vigia", lbl: 'up', x: 490, y: 272, links: ['b3'], needs: ['b3'],
    blurb: "Mortos reanimados assombram a velha torre. A Coroa paga uma recompensa por crânio.",
    enemies: [['skeleton', 4, "Reanimado"], ['zombie', 3, "Reanimado"], ['ghost', 4, "Eco"], ['skeleton', 4, "Reanimado"], ['warlock', 4, "Acólito Cinzento"]],
    florins: 700, recruit: null, spoils: { pool: ['hermits_rosary', 'silk_robe', 'barbute', 'viper_kris', 'warding_ribbon'], n: 1, rare: { id: 'verdant_pendant', chance: 0.12 } },
    intro: [
      ['osric', "Mais uma obra do Coro. Deixaram um cantor aqui para manter os mortos cantando."],
      ['aldric', "Então vamos acabar com a canção. Em silêncio."],
    ],
    outro: [['seren', "Descansem agora. Seus nomes foram pronunciados."]],
  },
];

// ================================================================= CHAPTER II: THE HOLLOW CROWN =================================
// The Northreach (assets/worldmap2.jpg). Story nodes c1-c8, skirmishes s3-s5. Same rules as Chapter I; `objective` is read by
// objectiveFor() below: { leader: <enemy index> } = "Defeat <that enemy>!", { protect: 'hero' } = the captain must not fall.
// Levels tuned with `node src/game/campaignsim.mjs n=256 jobs=14` (Chapter II runs after Chapter I with the party it produced;
// Chapter I unchanged). First-try AI win%: c1 87 s3 77 c2 85 c3 81 s4 70 c4 78 s5 81 c5 65 c6 69 c7 69 c8 61, 0 timeouts,
// 7-10 rounds. As in Chapter I the table is steppy: a ranged enemy (archer / hunter / gunner) is worth 20-40 points on the
// high-ground maps here, which is why several line-ups carry one at a deliberately low level.
BATTLES.push(
  {
    id: 'c1', ch: 2, kind: 'story', map: 'greyspine_pass', name: "Passagem Greyspine", x: 404, y: 586, links: ['road_south'], needs: ['b7'],
    blurb: "Saqueadores e bestas do gelo controlam a passagem para o norte.",
    enemies: [['wendigo', 12, 'Wendigo'], ['hound', 12, "Cão Gélido"], ['werewolf', 12, "Lobo da Passagem"], ['footman', 12, "Saqueador da Passagem"], ['archer', 8, "Sentinela Saqueadora"]],
    florins: 2600, recruit: null, spoils: { pool: ['great_helm', 'rangers_garb', 'chain_shirt', 'yew_warbow', 'swift_anklet'], n: 2 },
    intro: [
      ['narrator', "A estrada Greyspine sobe até o ar doer. No passo, a neve foi pisoteada por algo com articulações demais."],
      ['tobin', "Rastros de wendigo. E botas ao lado. Saqueadores usam as bestas para conduzir viajantes à emboscada."],
      ['wren', "A Coroa paga recompensa por ambos. Ninguém a recebe há anos."],
      ['aldric', "Então vamos recebê-la. Defendam a estrada e tomem a passagem."],
    ],
    outro: [
      ['brannoc', "Saqueadores com botas fornecidas pela Coroa. Alguém equipa essa gente."],
      ['seren', "Olhem para o norte. Cada vila abaixo de nós tem uma torre sineira, e todos os sinos estão tocando."],
    ],
  },
  {
    id: 'c2', ch: 2, kind: 'story', map: 'vesk_hollow', name: "O Dízimo do Sino", x: 566, y: 404, links: ['c1'], needs: ['c1'],
    blurb: "Os Guardiões do Sino da Coroa vieram recolher os mortos de Vesk Hollow.",
    enemies: [['bellwarden', 14, "Guardião do Sino da Coroa"], ['knight', 14, "Cavaleiro do Dízimo"], ['chirurgeon', 13, "Cirurgião"], ['archer', 12, "Arqueiro do Dízimo"], ['beetle', 14, "Quebra-Cercos do Dízimo"]],
    florins: 2800, recruit: { key: 'tamsin', name: 'Tamsin', cls: 'runesword', lvl: 11, brv: 68 }, spoils: { pool: ['sages_circlet', 'sages_vestment', 'warding_ribbon', 'dawnfang', 'bastion_shield'], n: 2 },
    intro: [
      ['narrator', "Vesk Hollow toca seu sino pelos mortos. Hoje a Coroa veio recolhê-los."],
      ['tamsin', "Saia da minha vila, guardião! Meu pai mal esfriou!"],
      ['warden', "O dízimo é devido, garota. A Coroa reivindica todos os soldados que já pagou. Vivos ou não."],
      ['aldric', "Companhia! Entre os guardiões e os túmulos."],
    ],
    outro: [
      ['tamsin', "Levaram os mortos de três vilas este mês. As carroças vão para Karsmoor, pela Estrada do Dízimo."],
      ['tamsin', "Sou Tamsin. Minha lâmina tem runas e conheço todas as estradas ao norte da passagem. Deixem-me acompanhá-los."],
      ['corvina', "Carroças de mortos rumo a uma fundição de sinos. Já vi isso antes. Estava do outro lado."],
    ],
  },
  {
    id: 'c3', ch: 2, kind: 'story', map: 'tithe_road', name: "Estrada do Dízimo", x: 676, y: 466, links: ['c2'], needs: ['c2'], objective: { leader: 0 },
    blurb: "Uma carroça do dízimo carregada de mortos segue para Karsmoor sob guarda da Coroa.",
    // BOSS Wagonmaster Crane: a Crown knight in the Warden's Tithe (auto-Protect and Shell). The objective is HIM -- the guard
    // breaks when the wagonmaster falls -- so the fight is a dash through gunfire to one heavily armoured man.
    enemies: [['knight', 13, "Carroceiro-mestre Crane", { equip: { acc: 'wardens_tithe' }, hpMul: 1.35 }], ['gunner', 14, "Atirador da Fundição"], ['boar', 13, "Javali de Tração"], ['archer', 13, "Arqueiro do Dízimo"], ['bellwarden', 13, "Guardião do Sino da Coroa"]],
    florins: 3000, recruit: { key: 'hesper', name: 'Hesper', cls: 'gunner', lvl: 12, brv: 62 }, spoils: { pool: ['longbarrel', 'anvilbreaker', 'choirsteel_plate', 'guardian_sigil', 'verdant_pendant'], n: 2 }, relic: 'wardens_tithe',
    intro: [
      ['crane', "Saiam do caminho, mercenários. Estes são os mortos do rei, e esta é a estrada do rei."],
      ['hesper', "Por favor! Só carrego as armas. Não sabia o que as carroças transportavam."],
      ['aldric', "Agora sabe. Escolha seu lado."],
      ['crane', "Armas em posição! Ninguém toca no dízimo!"],
    ],
    outro: [
      ['hesper', "Mestre Vey funde as Pedras-Sino no forno profundo. Cada pedra precisa de cem mortos para ser afinada."],
      ['hesper', "Fundi canhões para ele por seis anos. Agora vou apontá-los contra ele, se me aceitarem."],
      ['brannoc', "Um atirador. Finalmente alguém na companhia capaz de acertar o que eu apontar."],
    ],
  },
  {
    id: 'c4', ch: 2, kind: 'story', map: 'ashfall_barrow', name: "Túmulo Ashfall", x: 1004, y: 606, links: ['c3'], needs: ['c3'],
    blurb: "A fundição extrai a Pedra-Sino de um túmulo mais antigo que o reino.",
    enemies: [['ossuary', 17, "Roda do Ossário"], ['necromancer', 17, "Sacerdote do Túmulo"], ['wendigo', 17, "Wendigo do Túmulo"], ['archer', 17, "Sentinela da Fundição"], ['skeleton', 16, "Guarda do Túmulo"]],
    florins: 3200, recruit: null, spoils: { pool: ['saints_charm', 'swift_anklet', 'sages_vestment', 'warden_greatsword', 'dawn_staff'], n: 2 },
    intro: [
      ['narrator', "Na charneca a leste de Karsmoor, a fundição escava um túmulo mais antigo que o reino."],
      ['hesper', "Chamam-no de Rei do Túmulo. O primeiro sino foi fundido com a pedra encontrada em sua sepultura."],
      ['osric', "Sentinelas nos montes de entulho, e toda a colina desperta sob elas. Sacerdotes, ossos e seja lá o que for aquela roda."],
      ['aldric', "Destruam a escavação. Sem pedra, sem sinos."],
    ],
    outro: [
      ['seren', "O túmulo está vazio. Seja lá o que havia no coração da colina, já o levaram."],
      ['hesper', "Para a capital. O chanceler queria o próprio rei."],
    ],
  },
  {
    id: 'c5', ch: 2, kind: 'story', map: 'karsmoor_foundry', name: "Fundição de Karsmoor", x: 806, y: 392, links: ['c4', 'c3'], needs: ['c4'],
    blurb: "O mestre fundidor Ossian Vey toca seu sino sobre a Fundição Real de Sinos.",
    // BOSS Ossian Vey: a Bellwarden with every Knell and the Founder's Bell (WP 9, holy +25%, Sleep on hit) under a Guardian's
    // Sigil. Toll the Dead stands his fallen yard back up at 40% -- the second wave -- so a company that grinds down the yard
    // and leaves the bell-ringer for last fights it twice. Rout: every one of them must stay down.
    enemies: [['bellwarden', 18, 'Ossian Vey', { learned: ['knell', 'toll_the_dead', 'toll_of_rest', 'great_knell', 'vesper'], equip: { weapon: 'founders_bell', acc: 'guardian_sigil' }, hpMul: 1.7 }],
      ['ossuary', 17, "Roda do Ossário"], ['gunner', 18, "Atirador da Fundição"], ['necromancer', 18, "Cantor da Fundição"], ['beetle', 18, "Quebra-Cercos"]],
    florins: 3800, recruit: null, spoils: { pool: ['runesteel_blade', 'vesper_staff', 'mithril_mail', 'magus_hood', 'culverin'], n: 2 }, relic: 'founders_bell',
    intro: [
      ['vey', "A Companhia das Cinzas. Sua caixa era minha melhor fundição, sabia? Malquor a desperdiçou num pântano."],
      ['aldric', "Seus sinos erguem os mortos para lutar por uma Coroa que não paga os vivos."],
      ['vey', "Os mortos são leais, capitão. Nunca desertam, nunca fazem greve e nunca pedem pensão."],
      ['vey', "Escutem. Cada alma neste pátio responde quando toco o sino. Destruam-nas quantas vezes quiserem."],
      ['tamsin', "Então silenciaremos o sineiro. Todos, ataquem Vey!"],
    ],
    outro: [
      ['vey', "O Grande Sino... já está suspenso... ele o tocará na Coroação..."],
      ['narrator', "No livro de Vey, uma encomenda se destaca: um sino do tamanho de uma casa, para a catedral de Aurelmont."],
      ['corvina', "A Coroação será em três dias. Todos os soldados que já morreram pelo reino estarão de pé na praça."],
    ],
  },
  {
    id: 'c6', ch: 2, kind: 'story', map: 'kings_road', name: "Estrada do Rei", x: 948, y: 318, links: ['c5'], needs: ['c5'], objective: { protect: 'hero' },
    blurb: "Carrascos da Coroa caçam o capitão na estrada para a capital.",
    enemies: [['assassin', 14, "Carrasco da Coroa"], ['knight', 15, "Guarda Real"], ['blademaster', 15, "Guarda Real"], ['werewolf', 14, "Cão de Guerra"], ['hunter', 10, "Rastreador da Coroa"]],
    florins: 4200, recruit: null, spoils: { pool: ['nightfang', 'northwind_bow', 'shadow_leathers', 'frostmoon', 'vigil_charm'], n: 2 },
    intro: [
      ['narrator', "O chanceler colocou um preço na cabeça do capitão da Companhia das Cinzas: traidor, destruidor de sinos, assassino de um fundidor real."],
      ['brannoc', "Cinco mil coroas. Quase me ofende não terem nos contratado para recebê-las."],
      ['headsman', "O chanceler quer a cabeça do capitão. Os demais podem conservar as suas, se fugirem."],
      ['seren', "Vieram atrás de Aldric. Mantenham-no de pé. Se cair, a companhia cai com ele."],
    ],
    outro: [
      ['aldric', "Carrascos da Coroa na própria estrada do rei. Onde está o rei nisso tudo?"],
      ['hesper', "Ninguém o vê há um ano. O chanceler fala por ele. O chanceler fala por todos."],
    ],
  },
  {
    id: 'c7', ch: 2, kind: 'story', map: 'undercroft', name: "A Cripta", x: 1044, y: 254, links: ['c6'], needs: ['c6'],
    blurb: "Sob a capital, as criptas inundadas levam à escadaria da catedral.",
    // BOSS the Gloom Cerberus: the cathedral's chained gate-beast in the Eclipse Collar (auto-Haste, drinks dark).
    enemies: [['gloomhound', 19, "Cérbero Sombrio", { equip: { acc: 'eclipse_collar' }, hpMul: 1.5, scale: 1.1 }], ['bellwarden', 19, "Guardião da Cripta"], ['vampire', 19, "Servo da Cripta"], ['gunner', 18, "Atirador da Cripta"], ['ghost', 18, "Eco da Cripta"]],
    florins: 4600, recruit: null, spoils: { pool: ['crown_plate', 'archmage_robe', 'grand_armet', 'knights_brooch', 'arcanist_ring', 'tower_shield'], n: 2 }, relic: 'eclipse_collar',
    intro: [
      ['narrator', "Aurelmont fechou seus portões para a Coroação. Sob a cidade, as antigas criptas chegam até a catedral."],
      ['corvina', "O Coro usava esses túneis. Há uma besta acorrentada na escadaria da catedral."],
      ['ysolde', "É claro que há."],
      ['tobin', "Não é uma besta pequena."],
    ],
    outro: [
      ['narrator', "Atrás da besta, uma cripta lacrada. Sobre o esquife, o rei. Morto há um ano, preso numa jaula de bronze de sino."],
      ['seren', "O rei esteve morto esse tempo todo. Maule o desperta para as audiências."],
      ['aldric', "Então não resta ninguém a quem perguntar. Só um homem para responder."],
    ],
  },
  {
    id: 'c8', ch: 2, kind: 'story', map: 'aurelmont_nave', name: "A Coroa Vazia", x: 1096, y: 152, links: ['c7'], needs: ['c7'], final: true,
    blurb: "O chanceler Maule toca o Grande Sino durante a Coroação.",
    // BOSS Chancellor Maule wears the Hollow Crown (auto-Reraise, MAG/RES/SPD up): he rises once from his first fall, and the
    // Barrow King -- the colossus dug out of Ashfall -- stands at his side. Both must fall.
    enemies: [['vampire', 19, "Chanceler Maule", { equip: { acc: 'hollow_crown' }, hpMul: 1.4 }], ['colossus', 18, "Rei do Túmulo", { hpMul: 1.9, scale: 1.08 }], ['bellwarden', 18, "Guardião da Catedral"], ['knight', 17, "Guarda Real"], ['conjurer', 17, "Invocador da Corte"]],
    florins: 6000, recruit: null, spoils: { pool: ['kingsguard_blade', 'bellhammer', 'spinebreaker', 'rimeglass_rod', 'courtsword'], n: 2 }, relic: 'hollow_crown',
    intro: [
      ['maule', "Mercenários. Que apropriado. Vocês são os últimos de uma profissão moribunda."],
      ['maule', "Os vivos querem moedas, pão e voz. Os mortos não querem nada. Darei a este reino um exército que nada deseja e um rei que só diz o que mando."],
      ['aldric', "Transportamos sua caixa. Partimos sua pedra. Viemos buscar nosso pagamento, chanceler."],
      ['maule', "Então recebam das mãos do próprio rei. Erga-se, velho rei. Sua Coroação chegou."],
      ['brannoc', "Essa também não é uma besta pequena."],
    ],
    outro: [
      ['narrator', "O Grande Sino se solta da torre e se despedaça nos degraus da catedral. Pela cidade, dez mil mortos se deitam de uma só vez."],
      ['corvina', "O chanceler morreu e o rei está morto há um ano. Quem possui a coroa agora?"],
      ['aldric', "Ninguém está nos pagando para decidir isso."],
      ['seren', "Não. Mas alguém deve dizer seus nomes. Todos eles."],
      ['narrator', "Fim do Capítulo II. A Coroa Vazia."],
    ],
  },
  // --- Chapter II skirmishes (optional, repeatable; levels float on the company) ---
  {
    id: 's3', ch: 2, kind: 'side', map: 'rimewood', name: "Caçada em Rimewood", x: 226, y: 318, links: ['c1'], needs: ['c1'],
    blurb: "Caçadores de Rimewood pagam por peles de wendigo. Boa moeda, dentes perigosos.",
    enemies: [['wendigo', 5], ['werewolf', 5], ['beetle', 5], ['boar', 5], ['hound', 5]],
    florins: 1400, recruit: null, spoils: { pool: ['rangers_garb', 'swift_anklet', 'yew_warbow', 'wyrmtooth_glaive', 'plumed_hat'], n: 1, rare: { id: 'vigil_charm', chance: 0.15 } },
    intro: [
      ['wren', "Os caçadores de Rimewood pagam por pele. Peles de wendigo valem mais, se você conseguir preservar os dedos."],
      ['tobin', "A matilha se reúne acima da linha das árvores. Eles sabem que estamos chegando."],
    ],
    outro: [['wren', "Peles para os caçadores, carne para a vila. Um bom dia na colina."]],
    repeatIntro: [['narrator', "A matilha de Rimewood se reuniu novamente acima da linha das árvores."]],
  },
  {
    id: 's4', ch: 2, kind: 'side', map: 'varg_shore', name: "A Aposta de Varg", x: 648, y: 244, links: ['c3'], needs: ['c3'],
    blurb: "Carcereiros da Coroa pretendem enforcar um ladrão à beira do lago. O ladrão é um velho conhecido.",
    enemies: [['knight', 0, "Carcereiro da Coroa"], ['archer', 0, "Arqueiro da Prisão"], ['bellwarden', 0, "Guardião do Sino da Coroa"], ['chirurgeon', -1, "Cirurgião"], ['knight', -1, "Carcereiro da Coroa"]],
    florins: 1600, recruit: { key: 'varg', name: 'Varg', cls: 'thief', lvl: 12, brv: 64 }, recruitOnce: true,
    spoils: { pool: ['mailbreaker', 'viper_kris', 'leather_jerkin', 'warding_ribbon', 'wayfarer_boots'], n: 1, rare: { id: 'nightfang', chance: 0.15 } },
    intro: [
      ['varg', "Brannoc! Diga a esses capangas da Coroa que valho mais vivo. Roubei a própria carroça do dízimo da Coroa. Achei que admirariam a ousadia."],
      ['brannoc', "Eles vão enforcar você, Varg."],
      ['varg', "É por isso que está aqui. Pelos velhos tempos."],
    ],
    outro: [
      ['varg', "Duas vezes você teve motivos para me deixar afogar, e duas vezes não deixou. Minha faca é sua até pagar a dívida."],
      ['brannoc', "Mantenha as mãos onde eu possa vê-las."],
    ],
    repeatIntro: [['narrator', "Carcereiros da Coroa patrulham a margem do lago em busca do ladrão que escapou."]],
  },
  {
    id: 's5', ch: 2, kind: 'side', map: 'ashfall_barrow', name: "Espectros do Túmulo", lbl: 'up', x: 1154, y: 566, links: ['c4'], needs: ['c4'],
    blurb: "Os túmulos vazios ainda se agitam ao anoitecer. Karsmoor paga para mantê-los quietos.",
    enemies: [['skeleton', 4, "Guarda do Túmulo"], ['wendigo', 4, "Wendigo do Túmulo"], ['beetle', 4, "Quebra-Cercos"], ['necromancer', 3, "Sacerdote do Túmulo"], ['gunner', 1, "Ladrão de Túmulos"]],
    florins: 1500, recruit: null, spoils: { pool: ['saints_charm', 'hermits_rosary', 'dawn_staff', 'sages_circlet', 'great_helm'], n: 1, rare: { id: 'vigil_charm', chance: 0.12 } },
    intro: [
      ['osric', "Os túmulos estão vazios, mas os mortos nunca aprenderam a descansar. Alguém ainda toca sinos para eles."],
      ['aldric', "Então vamos acabar com a canção. De novo."],
    ],
    outro: [['seren', "Descansem agora. Seus nomes foram pronunciados."]],
    repeatIntro: [['narrator', "Os mortos dos túmulos se agitam novamente ao anoitecer."]],
  },
);

// Chapter II opens with this scene (story screen, prologue card) the first time the world map loads after the Drowned Chapel.
export const CH2_PROLOGUE = [
  ['narrator', "Um mês depois da Capela Afogada, a Coroa pagou integralmente à Companhia das Cinzas. Pagou depressa demais."],
  ['aldric', "Sete caixas no manifesto. Seis vieram conosco para o sul. A sétima foi recebida em Greyspine pela Fundição Real de Sinos."],
  ['corvina', "Karsmoor. O Coro comprou suas pedras lá. Malquor apenas as tocava."],
  ['brannoc', "Uma fundição não produz o que ninguém encomendou. Quem é o cliente?"],
  ['seren', "O selo da encomenda é do chanceler."],
  ['ysolde', "A Coroa não tinha dinheiro para soldados, então nos contratou. Os mortos não precisam de dinheiro algum."],
  ['aldric', "Então vamos ao norte perguntar ao chanceler. Companhia, atravessem Greyspine."],
];
// What entering Chapter II grants: the Crown's last honest payment, and a chest of northern kit from the quartermaster.
export const CH2_START = { florins: 3000, items: { chain_shirt: 1, sages_circlet: 1, swift_anklet: 1 } };

/** Briefing text for node `b`'s objective (formation / world map): { win, lose }. Mirrors battle.objectiveText(). */
export function objectiveText(b) {
  const o = b?.objective || {}; const foe = o.leader != null ? b.enemies[o.leader] : null;
  const hero = START_ROSTER.find((r) => r.hero)?.name || "O capitão";
  return { win: foe ? `Derrote ${foe[3]?.name || foe[2] || "o líder"}!` : "Derrote todos os inimigos", lose: o.protect === 'hero' ? `${hero} cai` : "Todos os aliados caem" };
}
/** The battle objective for node `b` (battle.setObjective / Engine.setObjective argument), resolved against the placed units.
 *  units: the engine's unit list (team, id, recordId); party: the deployed records (the hero is `r.hero`). */
export function objectiveFor(b, units, party = []) {
  const o = b?.objective; if (!o) return { type: 'rout' };
  const out = { type: 'rout' };
  if (o.leader != null) { const foe = units.filter((u) => u.team === 'B')[o.leader]; if (foe) { out.type = 'leader'; out.leaderId = foe.id; } }
  if (o.protect === 'hero') { const h = party.find((r) => r.hero); const u = h && units.find((x) => x.team === 'A' && x.recordId === h.id); if (u) out.protect = [u.recordId]; }
  return out;
}

// Extra character moments after the first victories. Appended rather than inserted:
// the original staged scenes refer to the original line indices.
BATTLES.find(b=>b.id==='b1').outro.push(
  ['tobin', 'Meu pai me ensinou a atravessar este rio sem chamar atenção. Hoje quase perdi vocês na margem em que cresci.'],
  ['aldric', 'Você nos avisou a tempo, Tobin. Uma boa mira começa com saber onde olhar.'],
  ['seren', 'Vamos cuidar dos feridos antes de seguir. A guerra já me ensinou o preço da pressa.']);
BATTLES.find(b=>b.id==='b2').outro.push(
  ['pell', 'Na ferraria de Hollin eu sabia consertar escudos. Achei que saber usá-los seria mais fácil.'],
  ['brannoc', 'Você ficou ao lado dos outros quando teve medo. É assim que se aprende.'],
  ['ysolde', 'Aquelas inscrições na caixa me lembram manuscritos da guerra. Se a pedra for o que suspeito, precisamos saber por que a Coroa a queria.']);
BATTLES.find(b=>b.id==='b3').outro.push(
  ['brannoc', 'Conheci Varg antes de entrar na companhia. Já dividimos pagamento e fogueira. Depois ele começou a vender informações de quem nos contratava.'],
  ['aldric', 'Entendo. Mas o que ele escolheu não decide quem você é.'],
  ['brannoc', 'Então vamos a Lornhill. Desta vez ninguém fica para trás.']);

export const NODE = Object.fromEntries(BATTLES.map((b) => [b.id, b]));
export const battleById = (id) => NODE[id] || null;

// ================================================================= STORY STAGING (src/campaign/stage) ==============================
// Scenes played ON the battle map with the real units: `intro` after the map loads (before deployment), `outro` after a
// first-clear victory (before the results screen). The shell's story screen keeps only the narrator lines of a staged
// node (travel/narration between battles); the dialogue itself is acted out here. Ops (stage/player.js runs them):
//   ['arrive']                    the deployed company walks in to its start tiles (the camera frames them)
//   ['line', i]                   line i of the node's intro/outro: camera on the speaker, speaker turns, dialogue window
//   ['say', who, text] / ['narr', text]
//   ['cam', who|'party'|'foes'|'all', zoom?]      ['wait', ms]      ['shake', amp]      ['flash', css colour]
//   ['step', who|'party'|'foes', toward, n]      n tiles toward `toward` (negative: away)
//   ['face', who, toward]         ['emote', who, '!' | '?' | '...' | '!!' | 'anger' | 'note']
//   ['enter', who, near, team?]   a character not in the battle walks in beside `near`; ['exit', who] walks off
//   ['join', who]                 "<name> joins the company" flourish (recruits)
//   ['plate', who]                boss nameplate slam + sting (title from BOSSES)
//   ['pose', who, pose, ms]       ['kneel', who]       ['fx', vfx, who]       ['sting', 'boss'|'bell'|'join'|'dread']
//   ['tableau', title, sub]       finale: the company gathers on the hero, slow pull-out, fade, a title card
// `who` is a CAST key. A speaker who is not on the field still talks (an unanchored window); moves just skip them.
export const STAGE = {
  b1: {
    intro: [
      ['arrive'], ['line', 1], ['emote', 'ysolde', '?'], ['face', 'ysolde', 'brannoc'], ['line', 2],
      ['face', 'aldric', 'ysolde'], ['line', 3],
      ['emote', 'tobin', '!'], ['line', 4], ['cam', 'foes'], ['step', 'foes', 'party', 1], ['wait', 400],
      ['cam', 'party'], ['emote', 'aldric', '!'], ['line', 5],
    ],
  },
  b2: {
    outro: [
      ['enter', 'wren', 'aldric'], ['line', 0], ['join', 'wren'],
      ['emote', 'ysolde', '!'], ['line', 1], ['emote', 'aldric', '!'], ['face', 'brannoc', 'aldric'], ['line', 2],
    ],
  },
  b3: {
    intro: [
      ['arrive'], ['cam', 'varg', 1.7], ['step', 'varg', 'party', 2], ['plate', 'varg'], ['line', 0],
      ['emote', 'brannoc', 'anger'], ['face', 'brannoc', 'varg'], ['line', 1],
      ['line', 2], ['step', 'varg', 'party', -2], ['cam', 'party'], ['line', 3],
    ],
    outro: [['kneel', 'varg'], ['cam', 'varg', 1.7], ['line', 0], ['emote', 'seren', '...'], ['line', 1]],
  },
  b4: {
    intro: [
      ['arrive'], ['cam', 'acolyte', 1.6], ['pose', 'acolyte', 'cast', 900], ['fx', 'debuff', 'acolyte'], ['sting', 'dread'], ['line', 1],
      ['enter', 'osric', 'aldric'], ['emote', 'osric', '!'], ['line', 2], ['face', 'aldric', 'osric'], ['line', 3], ['exit', 'osric'],
    ],
    outro: [['enter', 'osric', 'aldric'], ['line', 0], ['kneel', 'acolyte'], ['line', 1], ['emote', 'osric', 'anger'], ['join', 'osric']],
  },
  b5: {
    intro: [
      ['arrive'], ['cam', 'galen', 1.7], ['step', 'galen', 'party', 1], ['plate', 'galen'], ['line', 0],
      ['face', 'aldric', 'galen'], ['line', 1],
      ['enter', 'corvina', 'galen', 'B'], ['face', 'corvina', 'galen'], ['line', 2],
      ['emote', 'galen', 'anger'], ['face', 'galen', 'corvina'], ['line', 3], ['exit', 'corvina'],
    ],
    outro: [['enter', 'corvina', 'aldric'], ['line', 0], ['join', 'corvina'], ['emote', 'brannoc', '...'], ['line', 1]],
  },
  b6: {
    intro: [
      ['arrive'], ['line', 0], ['cam', 'ashmaw', 1.5], ['shake', 0.3], ['sting', 'dread'], ['plate', 'ashmaw'],
      ['emote', 'ysolde', '...'], ['line', 1], ['line', 2], ['cam', 'party'], ['line', 3],
    ],
  },
  b7: {
    intro: [
      ['arrive'], ['cam', 'malquor', 1.7], ['pose', 'malquor', 'cast', 1200], ['fx', 'debuff', 'malquor'], ['plate', 'malquor'], ['line', 0],
      ['line', 1], ['line', 2], ['emote', 'seren', '!'], ['line', 3],
    ],
    outro: [
      ['cam', 'malquor', 1.5], ['fx', 'holy', 'malquor'], ['flash', '#fff4d8'], ['shake', 0.35], ['sting', 'bell'], ['narr', 0],
      ['line', 1], ['face', 'aldric', 'brannoc'], ['line', 2],
      ['tableau', "O Juramento das Brasas", "Fim do Capítulo I"],
    ],
  },
  s1: { outro: [['enter', 'mirela', 'aldric'], ['line', 0], ['join', 'mirela']] },
  c2: {
    intro: [
      ['arrive'], ['enter', 'tamsin', 'warden'], ['face', 'tamsin', 'warden'], ['emote', 'tamsin', 'anger'], ['line', 1],
      ['cam', 'warden', 1.7], ['plate', 'warden'], ['line', 2], ['cam', 'party'], ['emote', 'aldric', '!'], ['line', 3], ['exit', 'tamsin'],
    ],
    outro: [['enter', 'tamsin', 'aldric'], ['line', 0], ['line', 1], ['join', 'tamsin'], ['face', 'corvina', 'tamsin'], ['line', 2]],
  },
  c3: {
    intro: [
      ['arrive'], ['cam', 'crane', 1.7], ['step', 'crane', 'party', 1], ['plate', 'crane'], ['line', 0],
      ['enter', 'hesper', 'crane'], ['emote', 'hesper', '!'], ['line', 1], ['face', 'aldric', 'hesper'], ['line', 2],
      ['emote', 'crane', 'anger'], ['line', 3], ['exit', 'hesper'],
    ],
    outro: [['enter', 'hesper', 'aldric'], ['line', 0], ['line', 1], ['join', 'hesper'], ['emote', 'brannoc', 'note'], ['line', 2]],
  },
  c5: {
    intro: [
      ['arrive'], ['cam', 'vey', 1.7], ['step', 'vey', 'party', 1], ['plate', 'vey'], ['line', 0],
      ['face', 'aldric', 'vey'], ['line', 1], ['line', 2],
      ['pose', 'vey', 'cast', 1300], ['fx', 'holy', 'vey'], ['shake', 0.22], ['sting', 'bell'], ['line', 3],
      ['emote', 'tamsin', 'anger'], ['line', 4],
    ],
    outro: [['kneel', 'vey'], ['cam', 'vey', 1.7], ['line', 0], ['narr', 1], ['line', 2]],
  },
  c6: {
    intro: [['arrive'], ['line', 1], ['cam', 'headsman', 1.7], ['step', 'headsman', 'party', 1], ['plate', 'headsman'], ['line', 2], ['emote', 'seren', '!'], ['line', 3]],
  },
  c7: {
    intro: [['arrive'], ['line', 1], ['cam', 'cerberus', 1.5], ['shake', 0.3], ['sting', 'dread'], ['plate', 'cerberus'], ['emote', 'ysolde', '...'], ['line', 2], ['line', 3]],
  },
  c8: {
    intro: [
      ['arrive'], ['cam', 'maule', 1.7], ['plate', 'maule'], ['line', 0], ['line', 1], ['face', 'aldric', 'maule'], ['line', 2],
      ['pose', 'maule', 'cast', 1300], ['line', 3], ['cam', 'barrowking', 1.4], ['fx', 'debuff', 'barrowking'], ['shake', 0.4], ['sting', 'dread'],
      ['plate', 'barrowking'], ['emote', 'brannoc', '...'], ['line', 4],
    ],
    outro: [
      ['cam', 'maule', 1.4], ['flash', '#fff4d8'], ['shake', 0.45], ['sting', 'bell'], ['narr', 0],
      ['line', 1], ['line', 2], ['line', 3],
      ['tableau', "A Coroa Vazia", "Fim do Capítulo II"],
    ],
  },
  s4: { outro: [['enter', 'varg', 'brannoc'], ['line', 0], ['emote', 'brannoc', '...'], ['line', 1], ['join', 'varg']] },
};

// Boss set pieces (stage/director.js). `idx` = the boss's index in the node's enemies. On the boss's first turn: the
// nameplate (title) slams in with a sting and `first` is spoken; `hint` goes on the objective plate for the whole battle
// (and `win` replaces the Win line). At `phase.at` HP (default 50%) the phase change plays at the next turn boundary:
// `lines`, a screen flash, and the effect -- statuses on the boss (`self`), on its allies (`allies`), stat mods, `summon`
// ([cls, lvl, name] beside the boss) or `toll` (every fallen ally of the boss rises at that fraction of its HP).
// `rise` is spoken when the boss's Reraise fires; `down` when it falls while the battle goes on.
export const BOSSES = {
  b3: { key: 'varg', idx: 0, title: "Chefe dos Bandidos do Wend", hint: "O kris de Varg desarma ao acertar. Aproxime-se por trás.",
    first: [['varg', "Os novos amigos de Brannoc! Quem quer sentir minha faca primeiro?"]],
    phase: { lines: [['varg', "Chega! Ninguém rouba Varg duas vezes!"]], self: ['haste'], mods: { atkMod: 1 }, flash: '#ff6a3a', announce: "Varg está encurralado: Aceleração, ATQ aumentado", hint: "Varg está encurralado e veloz. Cerque-o." },
    down: [['varg', "Está bem... está bem! Eu me rendo!"]] },
  b4: { key: 'acolyte', idx: 0, title: "Acólito Cinzento do Coro", hint: "Os mortos seguem a canção. Derrube o Cantor do Coro primeiro.",
    first: [['acolyte', "Cantem, irmãos. Que os terraços se lembrem."]] },
  b5: { key: 'galen', idx: 0, title: "Campeão do Coro", hint: "A Lâmina do Juramento de Sir Galen causa Medo. Mantenha seus magos atrás da linha.",
    first: [['galen', "Enfrente-me, capitão. O Coro não se esconde atrás de pontes."]],
    phase: { lines: [['galen', "Coro! Lembrem-se do juramento! Escudos na ponte!"]], self: ['regen'], allies: ['protect'], mods: { atkMod: 1 }, flash: '#ffe7a0', announce: "Juramento do Coro: aliados protegidos, Galen regenera", hint: "Galen agora se regenera. Termine a luta rapidamente." },
    down: [['galen', "Corvina... você tinha razão..."]] },
  b6: { key: 'ashmaw', idx: 0, title: "Besta Acorrentada de Ravenscar", hint: "Mandíbula de Cinzas absorve fogo e se regenera. Use aço e gelo.",
    first: [['ashmaw', 'GRRRAAAAHHH!']],
    phase: { lines: [['ashmaw', 'RRRAAAAAGGHH!'], ['tobin', "A corrente! Ele quebrou a corrente!"]], self: ['haste'], mods: { atkMod: 1 }, flash: '#ff4a1a', shake: 0.5, announce: "A corrente se rompe: Mandíbula de Cinzas acelera", hint: "Mandíbula de Cinzas está solta e rápida. Ataque de longe." } },
  b7: { key: 'malquor', idx: 0, title: "Hierofante do Coro", hint: "O fragmento da Pedra-Sino de Malquor o ressuscita uma vez.",
    first: [['malquor', "Cada nome que a guerra esqueceu, eu lembro. Devo dizer o seu?"]],
    phase: { lines: [['malquor', "Ergam-se, afogados! Seus nomes são chamados!"]], summon: [['ghost', 9, "Eco Afogado"], ['ghost', 9, "Eco Afogado"]], flash: '#7fd7ff', announce: "Malquor convoca os afogados", hint: "Malquor convoca os afogados. Silencie-o antes que mais se ergam." },
    rise: [['malquor', "Você não pode matar aquilo de que o sino se lembra!"]] },
  c2: { key: 'warden', idx: 0, title: "Coletor do Dízimo", hint: "Os toques do Guardião do Sino causam sono e atordoamento. Espalhem-se.",
    first: [['warden', "Em nome do rei, o dízimo será recolhido!"]] },
  c3: { key: 'crane', idx: 0, title: "Mestre das Carroças do Dízimo", hint: "Basta derrotar Crane. Ele tem Proteção e Barreira. Atravesse os tiros.", win: "Derrote o Carroceiro-mestre Crane!",
    first: [['crane', "Atirem nos mercenários! Ninguém toca no dízimo!"]],
    phase: { lines: [['crane', "Fechem as carroças! Guarda, comigo!"]], allies: ['haste'], mods: { defMod: 1 }, flash: '#ffd27a', announce: "Fechem as carroças: a guarda acelera", hint: "A guarda fecha fileiras. Ataque Crane agora." },
    down: [['crane', "O dízimo... a estrada do rei..."]] },
  c5: { key: 'vey', idx: 0, title: "Mestre Fundidor de Karsmoor", hint: "Vey ergue os caídos. Silencie o sineiro!", win: "Silencie Ossian Vey e seu pátio!",
    first: [['vey', "Ouçam o sino, mercenários. A cada golpe, eu respondo."]],
    phase: { lines: [['vey', "Escutem! O pátio responde ao sino!"]], toll: 0.35, self: ['regen'], flash: '#ffe08a', shake: 0.4, sting: 'bell', announce: "O sino toca: os caídos se erguem", hint: "Os caídos se ergueram. Vey regenera. Derrote-o AGORA." },
    down: [['vey', "O sino... ainda está tocando..."]] },
  c6: { key: 'headsman', idx: 0, title: "Executor da Coroa", hint: "O Carrasco caça Aldric. Proteja o capitão.",
    first: [['headsman', "Capitão. Ajoelhe-se e isso acaba rápido."]] },
  c7: { key: 'cerberus', idx: 0, title: "Besta do Portão de Aurelmont", hint: "O Cérbero nunca desacelera e absorve trevas. Use luz e aço.",
    first: [['cerberus', 'GRRRRRRR...']],
    phase: { lines: [['cerberus', 'RRROOOAAARRR!'], ['corvina', "A terceira cabeça despertou! Preparem-se!"]], self: ['regen'], mods: { atkMod: 1 }, flash: '#b070ff', shake: 0.45, announce: "A terceira cabeça desperta: ATQ aumentado, Regeneração", hint: "A besta regenera. Concentre os ataques." } },
  c8: { key: 'maule', idx: 0, title: "Chanceler do Reino", hint: "Maule ressuscita uma vez (a Coroa Vazia). O Rei do Túmulo também deve cair.",
    first: [['maule', "Ajoelhem-se perante a Coroa, mercenários. É a única moeda que verão."]],
    phase: { lines: [['maule', "Velho rei! Seu chanceler ordena: esmague-os!"]], target: 'barrowking', other: ['haste'], self: ['shell'], flash: '#d04040', shake: 0.5, sting: 'bell', announce: "O Rei do Túmulo responde: Aceleração", hint: "O Rei do Túmulo está acelerado. Maule ainda ressuscita uma vez." },
    rise: [['maule', "A Coroa não cai, mercenário. Ela é vazia!"]] },
};

// In-battle lines (stage/director.js). Each pauses the battle at the next turn boundary: a brief window by the speaker.
//   ko[key]        an ally falls            heroLow        the captain drops under 30% HP (once a battle)
//   first[key]     a recruit's first action with the company (once per save)
export const BARKS = {
  ko: {
    aldric: "Mantenham... a linha...", seren: "Perdoe-me... não consigo...", tobin: "Levei uma... nas costelas...", ysolde: "Ah. Isso foi... grosseiro.",
    brannoc: "Não... barato...", pell: "Desculpe, senhor...", wren: "Devia ter ficado... nas árvores...", osric: "Irmãos... estou indo...",
    mirela: "A areia... não me ouve...", corvina: "Assim não. De novo, não...", tamsin: "Pai...", hesper: "Falha no disparo...", varg: "Sabia que devia... ter fugido...",
  },
  heroLow: [['aldric', "Ainda de pé. Companhia, mantenham a formação!"], ['seren', "Aldric! Recue até mim, vou curá-lo!"]],
  first: {
    wren: "Vamos ver se essa companhia consegue me acompanhar.", mirela: "Areia, escute. Temos trabalho.", osric: "Pelos irmãos de Lornhill.",
    corvina: "O aço do Coro finalmente aponta na direção certa.", tamsin: "Por Vesk Hollow!", hesper: "Seis anos fundindo armas. Vamos ver como disparam.",
    varg: "Faca em punho. Aponte alguém rico.", pell: "Soldado Pell, apresentando-se! Senhor!",
  },
};
