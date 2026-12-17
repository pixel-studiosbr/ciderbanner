import assert from 'node:assert/strict';
import { COMPANY, COMPANY_ABILITIES } from '../../src/game/company.js';
import { START_ROSTER } from '../../src/campaign/data.js';
import { newRecruit, swearHero, unitOpts } from '../../src/game/progression.js';
import { TeamEngine } from '../../src/game/team-engine.js';
import { ABILITIES, abilityInfo, targetTiles } from '../../src/game/rules.js';
const tiles=Array.from({length:12},(_,z)=>Array.from({length:12},(_,x)=>({x,z,h:0,t:'g',walk:true,water:false})));
const map={w:12,d:12,tiles,at:(x,z)=>tiles[z]?.[x]??null};
let tested=0;
for(const r0 of START_ROSTER){
 const r=newRecruit(r0.cls,r0.name,r0.lvl); r.key=r0.key;if(r0.heroJob)swearHero(r,r0.heroJob,{jp:r0.heroJp});
 const p=COMPANY[r.key], opts=unitOpts(r);assert.equal(opts.companyKey,r.key);assert.equal(opts.learned.length,3);assert(p.skills.every(id=>opts.learned.includes(id)));
 const generic=newRecruit(r0.cls,r0.name,r0.lvl);assert(!unitOpts(generic).learned.some(id=>id.startsWith('ash_')));
 for(const id of p.skills){
  const e=new TeamEngine(map,{rng:()=>0.1}),u=e.addUnit('A',r.cls,5,5,r.name,opts),a=e.addUnit('A','knight',5,6,'Aliado',{reaction:null}),b=e.addUnit('B','knight',6,5,'Inimigo',{reaction:null});
  const ab=ABILITIES[id];assert.equal(ab.id,id); assert.equal(abilityInfo(u,'attack').name,p.attack);assert(u.abilityList.includes(id));
  u.mp=u.maxMp; a.hp=Math.floor(a.maxHp/2);if(ab.kind==='raise'){a.hp=0;a.ko=true;}
  e.beginTurn(u);const t=ab.range===0?u:ab.allyOnly?a:b;const target={x:t.x,z:t.z};assert(targetTiles(u,map,ab).some(q=>q.x===target.x&&q.z===target.z),id);
  const victims=e.victims(u,ab,target);assert(victims.length,id);assert(victims.every(v=>ab.enemyOnly?v.team==='B':v.team==='A'),id);
  let ev=e.act(u,id,target);if(u.charging)ev=ev.concat(e.resolveCharge(u));assert(ev.some(x=>x.type==='abilityStart'),id);assert(u.acted,id);assert(u.mp>=0,id);
  const effects=ev.filter(x=>['damage','heal','status','raise','mod','knockback'].includes(x.type));assert(effects.length>0,id+': '+ev.map(x=>x.type));
  for(const v of e.units){assert(Number.isFinite(v.hp));assert(v.hp>=0&&v.hp<=v.maxHp);}
  const snap=e.snapshot();e.restore(snap);assert.equal(e.units[0].companyKey,r.key);
  tested++;console.log(r.name,id,effects.map(x=>x.type).join(','));
 }
}
assert.equal(tested,18);assert.equal(Object.keys(COMPANY_ABILITIES).length,18);console.log('18 techniques, six profiles, targeting and rewind OK');
