// The six original sworn members. Personal lore is an original expansion of the campaign,
// not a replacement of the original plot. Identity is keyed by the campaign record, not the name.
export const COMPANY = {
  aldric: { classes:['knight','oathknight'], title:'O Capitão das Brasas', role:'Proteção e liderança', attack:'Lâmina do capitão',
    bio:'Durante a guerra de Southmarch, Aldric recebeu a ordem de abandonar uma passagem cheia de refugiados. Desobedeceu e perdeu parte do seu pelotão, mas salvou a travessia. Fundou a Companhia das Cinzas para que seus companheiros nunca mais fossem tratados como descartáveis. O sinete do juramento lembra os que não voltaram.',
    quote:'Nenhuma ordem vale a vida de quem confia em mim.', skills:['ash_oath','ash_guard','ash_charge'], replaces:['oathfire','rend_armor'] },
  seren: { classes:['cleric'], title:'A Luz dos Feridos', role:'Cura e proteção', attack:'Bastão da vigília',
    bio:'Seren aprendeu a cuidar dos feridos nos abrigos improvisados de Hollin. Na guerra, tratou soldados dos dois lados sem distinguir bandeiras. Quando as tendas foram fechadas pela Coroa, encontrou na companhia um lugar onde sua fé ainda podia salvar vidas. Teme não conseguir chegar a tempo quando alguém precisar dela.',
    quote:'Enquanto houver um sopro de vida, ainda existe esperança.', skills:['ash_mercy','ash_shelter','ash_return'], replaces:['cure'] },
  tobin: { classes:['archer'], title:'O Olho do Wend', role:'Precisão e controle à distância', attack:'Flecha do batedor',
    bio:'Filho de um barqueiro do Wend, Tobin cresceu lendo correntezas e trilhas. Aprendeu a atirar para afastar predadores, depois passou a guiar caravanas. Aldric o contratou por sua capacidade de encontrar uma saída onde ninguém via caminho. Tobin esconde o medo com humor, mas quer voltar ao rio como alguém de quem sua família possa se orgulhar.',
    quote:'Eu vejo a saída. Só preciso que vocês confiem na minha mira.', skills:['ash_river_shot','ash_pin','ash_volley'], replaces:['aim'] },
  ysolde: { classes:['sorcerer'], title:'A Leitora dos Selos', role:'Magia elemental e controle de área', attack:'Bastão rúnico',
    bio:'Ysolde estudava runas antigas quando a guerra transformou seu trabalho em segredo militar. Recusou-se a entregar anotações que poderiam servir de arma contra civis e fugiu com poucos livros. A caixa que a companhia escolta desperta nela uma inquietação: seus selos lembram as inscrições que jurou nunca mais reproduzir.',
    quote:'Conhecimento sem consciência é só outra forma de violência.', skills:['ash_ember','ash_frost','ash_storm'], replaces:['fire'] },
  brannoc: { classes:['wyrmlancer'], title:'A Lança sem Estandarte', role:'Investidas e ruptura da linha', attack:'Estocada do veterano',
    bio:'Brannoc já serviu a nobres e escoltou caravanas com Varg, antes de os caminhos dos dois se separarem. Depois de uma retirada em que seus superiores abandonaram a retaguarda, decidiu nunca mais lutar por um estandarte. Aceita o dinheiro da Coroa, mas sua lealdade pertence aos companheiros que lutam ao seu lado.',
    quote:'Moedas compram minha lança. Lealdade, não.', skills:['ash_wing','ash_pierce','ash_sweep'], replaces:['jump'] },
  pell: { classes:['footman'], title:'O Escudo de Hollin', role:'Apoio e defesa de proximidade', attack:'Golpe da guarda',
    bio:'Pell ajudava na ferraria de Hollin quando ouviu as histórias dos veteranos da companhia. Entrou como carregador e aprendiz, determinado a provar que podia proteger alguém além de si mesmo. Ainda não tem as cicatrizes dos outros, mas observa tudo e treina até tarde. Seu maior desafio é aprender que coragem não significa agir sozinho.',
    quote:'Não preciso ser o melhor. Preciso estar lá quando precisarem de mim.', skills:['ash_hammer','ash_hold','ash_courage'], replaces:['focus'] },
};
export const companyProfile = key => Object.hasOwn(COMPANY,key || '') ? COMPANY[key] : null;
export function personalKit(key, cls) { const p=companyProfile(key); return p?.classes.includes(cls) ? p : null; }

// Techniques use the original resolution, targeting, status and animation primitives.
// Each is an independently authored ability, available from the first battle; the originals
// stay registered for other jobs, learned abilities, scripted battles and old saves.
const physical = (name, mp, range, mult, desc, more={}) => ({name,kind:'phys',mp,range,area:0,mult,acc:100,weaponHit:true,enemyOnly:true,vfx:'slash',pose:'attack',desc,...more});
const magic = (name,mp,range,power,element,vfx,desc,more={}) => ({name,kind:'mag',mp,range,area:0,power,acc:100,element,enemyOnly:true,vfx,pose:'cast',desc,...more});
const support = (name,mp,range,area,status,desc,more={}) => ({name,kind:'buff',mp,range,area,status,ally:true,allyOnly:true,vfx:'buff',pose:'cast',desc,...more});
export const COMPANY_ABILITIES = {
  ash_oath: physical('Lâmina do Juramento',0,'w',1.25,'Golpe sagrado, sem MP. Eficaz contra mortos-vivos.',{element:'holy',vfx:'holy'}),
  ash_guard: support('Muralha das Brasas',5,0,1,'protect','Proteção física para si e aliados adjacentes.'),
  ash_charge: physical('Investida de Hollin',6,3,1.1,'Avança até o inimigo e o atinge.',{dash:true,vfx:'bash'}),
  ash_mercy: {name:'Mãos da Aurora',kind:'heal',mp:4,range:4,area:1,power:8,ally:true,allyOnly:true,vfx:'cure',pose:'cast',desc:'Recupera HP dos aliados na área, sem curar inimigos.'},
  ash_shelter: support('Véu da Vigília',5,3,1,'shell','Reduz o dano mágico recebido pelos aliados.'),
  ash_return: {name:'Última Centelha',kind:'raise',mp:9,range:3,area:0,pct:.35,ally:true,allyOnly:true,vfx:'holy',pose:'cast',desc:'Revive um aliado com 35% de HP.'},
  ash_river_shot: physical('Flecha do Wend',2,'w',1.35,'Disparo preciso que ignora a esquiva.',{ignoreEva:true,ranged:true,vfx:'arrow'}),
  ash_pin: physical('Passo Interrompido',4,'w',.8,'Fere e imobiliza o inimigo por um turno.',{ranged:true,status:{id:'immobilize',chance:100,turns:1},vfx:'arrow',pose:'attack2'}),
  ash_volley: physical('Chuva de Junco',6,'w',.9,'Dispara uma saraivada na casa escolhida e nas adjacentes.',{ranged:true,area:1,vfx:'arrow',pose:'attack2'}),
  ash_ember: magic('Selo de Brasa',5,4,10,'fire','fire','Explosão de fogo em uma pequena área, apenas inimigos.',{area:1}),
  ash_frost: magic('Runas do Inverno',5,4,8,'ice','ice','Gelo em área e 60% de chance de Lentidão.',{area:1,status:{id:'slow',chance:60}}),
  ash_storm: magic('Ruptura do Céu',7,4,12,'thunder','thunder','Raio concentrado que perfura 4 pontos de resistência.',{pierce:{res:4}}),
  ash_wing: physical('Queda do Grifo',2,4,1.35,'Salta e aterrissa junto ao inimigo para golpear.',{ct:1,jumpAttack:true,vfx:'jump'}),
  ash_pierce: physical('Ponta da Cinza',4,2,1.1,'Estocada que ignora 6 pontos de defesa.',{pierce:{def:6}}),
  ash_sweep: physical('Círculo do Lanceiro',6,0,1,'Varre os inimigos adjacentes e os empurra.',{area:1,knockback:1,vfx:'bash',pose:'attack2'}),
  ash_hammer: physical('Golpe da Forja',2,1,1.15,'Golpe pesado que enfraquece a defesa.',{mod:{defMod:-1},vfx:'bash',pose:'attack2'}),
  ash_hold: physical('Abrir Caminho',3,1,.85,'Empurra o inimigo uma casa para abrir passagem.',{knockback:1,vfx:'bash'}),
  ash_courage: support('Coragem Compartilhada',4,0,1,undefined,'Aumenta o ataque dos aliados adjacentes e do próprio Pell.',{mod:{atkMod:1}}),
};
