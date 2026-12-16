// Pixel Medals catalog: stable IDs and predicates, independent of Firebase and rendering.
const B = (id, name, rank) => [name, `Vença a batalha ${name}.`, rank, 'Campanha', s => (s.cleared?.[id] || 0) > 0];
const M = (name, description, rank, category, test) => [name, description, rank, category, test];
const level = s => Math.max(0, ...((s.roster || []).map(r=>r.lvl || 0)));
const job = s => Math.max(0, ...((s.roster || []).flatMap(r=>Object.values(r.jobLv || {}))));
const wins = s => Object.values(s.cleared || {}).reduce((a,b)=>a+(Number(b)||0),0);
const nodes = ['b1','b2','b3','b4','b5','b6','b7','c1','c2','c3','c4','c5','c6','c7','c8','s1','s2','s3','s4','s5'];
const entries = [
 B('b1','Vau do Wend','bronze'), B('b2','Planícies de Marrow','bronze'), B('b3','Antigo Aqueduto','bronze'), B('b4','Terraços de Lornhill','bronze'), B('b5','Pontes Gêmeas','bronze'), B('b6','Subida de Ravenscar','bronze'), B('s1','Dunas Saltglass','bronze'), B('s2','Ruínas da Torre de Vigia','bronze'), B('c1','Passagem Greyspine','bronze'),
 M('Companhia em expansão','Contrate um mercenário.','bronze','Companhia',s=>s.hired>=1),
 M('Veterano iniciante','Alcance o nível 5 com um personagem.','bronze','Progressão',s=>level(s)>=5),
 M('Ofício aprendido','Alcance o nível 3 de uma classe.','bronze','Progressão',s=>job(s)>=3),
 M('Três vitórias','Vença três batalhas na mesma campanha, incluindo repetições.','bronze','Combate',s=>wins(s)>=3),
 M('Primeira dezena','Derrote 10 inimigos em batalhas vencidas.','bronze','Combate',(_,t)=>t.kills>=10),
 M('Mãos que curam','Restaure 100 PV de aliados em batalhas vencidas.','bronze','Combate',(_,t)=>t.heal>=100),
 M('Golpe de força','Cause 500 pontos de dano em batalhas vencidas.','bronze','Combate',(_,t)=>t.dmg>=500),
 M('Tesouro da companhia','Acumule 2.500 florins na companhia.','bronze','Companhia',s=>s.florins>=2500),
 M('Todos de volta','Vença uma batalha sem nenhum aliado ser derrubado.','bronze','Combate',(_,t)=>t.clean>=1),
 B('c2','O Dízimo do Sino','silver'), B('c3','Estrada do Dízimo','silver'), B('c4','Túmulo Ashfall','silver'), B('c5','Fundição de Karsmoor','silver'), B('c6','Estrada do Rei','silver'), B('c7','A Cripta','silver'), B('s3','Caçada em Rimewood','silver'), B('s4','A Aposta de Varg','silver'), B('s5','Espectros do Túmulo','silver'),
 M('Reforços contratados','Contrate três mercenários na mesma campanha.','silver','Companhia',s=>s.hired>=3),
 M('Veterano de guerra','Alcance o nível 10 com um personagem.','silver','Progressão',s=>level(s)>=10),
 M('Mestre de classe','Alcance o nível 5 de uma classe.','silver','Progressão',s=>job(s)>=5),
 M('Força implacável','Derrote 50 inimigos em batalhas vencidas.','silver','Combate',(_,t)=>t.kills>=50),
 M('Guardião da vida','Restaure 1.000 PV de aliados em batalhas vencidas.','silver','Combate',(_,t)=>t.heal>=1000),
 B('b7','Capela Afogada','gold'), B('c8','A Coroa Vazia','gold'),
 M('Todas as bandeiras','Vença as 20 batalhas da campanha, incluindo as secundárias.','gold','Campanha',s=>nodes.every(id=>s.cleared?.[id]>0)),
 M('Desafio aceito','Vença uma batalha na dificuldade Difícil.','gold','Combate',(_,t)=>t.hard>=1),
 M('Herói consagrado','Alcance o nível 15 com um personagem.','gold','Progressão',s=>level(s)>=15),
 M('Fúria das cinzas','Cause 5.000 pontos de dano em batalhas vencidas.','gold','Combate',(_,t)=>t.dmg>=5000),
 M('Lenda do campo','Derrote 100 inimigos em batalhas vencidas.','gold','Combate',(_,t)=>t.kills>=100),
 M('Estandarte eterno','Desbloqueie as outras 39 conquistas.','pixel','Pixel',()=>false),
];
export const GAME='cinderbanner';
export const medals=entries.map(([name,description,rank,category],i)=>({id:`cinderbanner_${String(i+1).padStart(2,'0')}`,rank,name,description,rarity:({bronze:'common',silver:'rare',gold:'ultra_rare',pixel:'legendary'})[rank],category}));
export const required=medals.slice(0,-1).map(m=>m.id);
export const pixelId=medals.at(-1).id;
export const release={name:'Cinderbanner',cover:-1,order:11,medals,legacy:{},pixelId,required};
export const payload=JSON.stringify(release);
export const emptyProgress=()=>({flags:{},totals:{kills:0,dmg:0,heal:0,clean:0,hard:0},lastBattle:null});
export function resolveFlags(flags={}) { const clean={}; for(const id of required)if(flags[id]===true)clean[id]=true; if(required.every(id=>clean[id]))clean[pixelId]=true; return clean; }
export function evaluate(progress,save) { if(!save)return progress; const flags={...progress.flags}; for(let i=0;i<required.length;i++)if(entries[i][4](save,progress.totals))flags[required[i]]=true; return {...progress,flags:resolveFlags(flags)}; }
export function recordResult(progress,save,result,summary,diff,token) {
 if(!result||result.outcome!=='victory'||!token||progress.lastBattle===token)return progress;
 const allies=Object.values(summary?.units||{}).filter(u=>u.team==='A');
 if(!allies.length)return progress;
 const totals={...progress.totals}; for(const u of allies)for(const k of ['kills','dmg','heal'])totals[k]+=(Math.max(0,Number(u[k])||0));
 if(allies.every(u=>!u.ko&&!u.kos&&!u.crystal))totals.clean++;
 if(diff==='hard')totals.hard++;
 return evaluate({...progress,totals,lastBattle:token},save);
}
