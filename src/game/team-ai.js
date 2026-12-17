import { decide, pathField } from './ai.js';
import { ABILITIES, abilityRange, canUse, stat } from './rules.js';
// A distant enemy advances instead of spending time evaluating dozens of impossible spells.
// In contact, preserve the proven class-aware combat evaluator, including heals and special abilities.
export function decideTeam(u,E){
  const enemies=E.enemiesOf(u), allies=E.alliesOf(u), here={x:u.x,z:u.z};
  if(!enemies.length)return {tile:here,ab:null,order:'move-act'};
  const d=t=>Math.min(...enemies.map(v=>Math.abs(t.x-v.x)+Math.abs(t.z-v.z)));
  const maxR=Math.max(1,...u.abilityList.filter(id=>ABILITIES[id]&&canUse(u,id).ok).map(id=>abilityRange(u,ABILITIES[id])||1));
  if(!E.canMove(u)||d(u)<=stat(u,'move')+maxR+6||allies.some(v=>v.hp<v.maxHp*.8)||u.hp<u.maxHp*.8)return decide(u,E);
  const walk=pathField(E,u,enemies,Math.max(1,Math.min(3,maxR)));
  const c=[here,...E.reach(u).tiles];
  const score=t=>{const w=walk(t.x,t.z);return Number.isFinite(w)?w*10+d(t)*.1:1e6+d(t);};
  c.sort((a,b)=>score(a)-score(b));return {tile:c[0],ab:null,order:'move-act'};
}
