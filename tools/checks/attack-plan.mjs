import assert from 'node:assert/strict';
import { TeamEngine } from '../../src/game/team-engine.js';
import { canBasicAttack, basicAttackTargets, planBasicAttacks } from '../../src/game/attack-plan.js';
import { ABILITIES, abilityRange } from '../../src/game/rules.js';
import { loadMap } from '../../src/world/mapdata.js';
import { expandBoard } from '../../src/world/expanded-board.js';
import { START_ROSTER, BATTLES } from '../../src/campaign/data.js';

function flat(w=12,d=12) {
  const tiles=Array.from({length:d},(_,z)=>Array.from({length:w},(_,x)=>({x,z,h:0,t:'g',walk:true,water:false,void:false})));
  return {w,d,tiles,at:(x,z)=>tiles[z]?.[x]??null};
}
function scenario(cls='knight', x=2,z=2, ex=3,ez=2, opts={}) {
  const map=flat(),E=new TeamEngine(map,{rng:()=>0.01});
  const u=E.addUnit('A',cls,x,z,'Hero', {...opts,reaction:null});
  const enemy=E.addUnit('B','footman',ex,ez,'Enemy',{reaction:null});
  E.beginTurn(u);return {map,E,u,enemy};
}
let tested=0;
{
 const {E,u,enemy}=scenario();const before=E.snapshot();
 const p=planBasicAttacks(E,u);assert.equal(p.length,1);assert.equal(p[0].approach,false);assert.equal(p[0].targetId,enemy.id);
 assert.deepEqual(E.snapshot(),before); // planning is not an action
 E.act(u,'attack',p[0]);assert.equal(u.acted,true);assert(enemy.hp<enemy.maxHp);
 assert.equal(canBasicAttack(E,u),false);assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u,enemy}=scenario('knight',2,2,5,2);const before=E.snapshot();
 assert.equal(basicAttackTargets(E,u).length,0);assert(canBasicAttack(E,u));
 const [p]=planBasicAttacks(E,u);assert(p?.approach);assert.equal(p.targetId,enemy.id);assert(p.from.d>0);
 assert.deepEqual(E.snapshot(),before);
 const path=E.reach(u).path(p.from.x,p.from.z);assert(path?.length);
 E.move(u,path);assert(u.moved);assert(canBasicAttack(E,u));assert(basicAttackTargets(E,u).some(t=>t.x===enemy.x&&t.z===enemy.z));
 assert.equal(planBasicAttacks(E,u)[0].approach,false);E.act(u,'attack',p);assert(enemy.hp<enemy.maxHp);assert(u.acted);tested++;
}
{
 const {E,u}=scenario('knight',1,1,11,11);assert(canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);assert(E.canMove(u));tested++;
}
{
 const {E,u}=scenario('knight',2,2,5,2);u.moved=true;assert(canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u}=scenario('knight',2,2,5,2);u.statuses.immobilize=2;assert(canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u}=scenario();u.statuses.disable=2;assert(!canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u}=scenario();u.charging={id:'fire',left:2};assert(!canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u,enemy}=scenario();enemy.statuses.vanish=2;assert.equal(planBasicAttacks(E,u).length,0);delete enemy.statuses.vanish;enemy.airborne=true;assert.equal(planBasicAttacks(E,u).length,0);enemy.airborne=false;enemy.ko=true;assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u,enemy}=scenario('archer',2,2,5,2,{equip:{weapon:'shortbow'}});assert(abilityRange(u,ABILITIES.attack)>=3);assert(!planBasicAttacks(E,u)[0].approach);
 u.statuses.unarmed=2;assert.equal(abilityRange(u,ABILITIES.attack),1);assert(planBasicAttacks(E,u)[0].approach);tested++;
}
{
 const {E,u,enemy,map}=scenario('archer',2,2,7,2,{equip:{weapon:'shortbow'}});
 map.at(2,2).h=6;assert(planBasicAttacks(E,u).some(p=>p.targetId===enemy.id&&!p.approach));tested++;
}
{
 const {E,u,enemy,map}=scenario('knight',2,2,5,2);
 // Force this actor to remain on one isolated tile. Must not walk through blocked terrain.
 for(const row of map.tiles)for(const t of row)if(t.x!==u.x||t.z!==u.z)t.walk=false;
 assert(canBasicAttack(E,u));assert.equal(planBasicAttacks(E,u).length,0);tested++;
}
{
 const {E,u,enemy}=scenario('knight',2,2,5,2);
 E.addUnit('A','knight',3,2,'Ally',{reaction:null});
 assert(!planBasicAttacks(E,u).some(p=>p.x===3&&p.z===2));tested++;
}
{
 const {E,u,enemy}=scenario('knight',2,2,5,2);
 u.charmedTurn=true;assert(!planBasicAttacks(E,u).some(p=>p.targetId===enemy.id));tested++;
}
// Real first story map: verify every actionable planned attack uses the actual
// current weapon and a path the expanded board engine accepts.
const map=expandBoard(await loadMap('wendford_crossing'));
const E=new TeamEngine(map,{seed:1});
for (let i=0;i<Math.min(START_ROSTER.length,map.spawns.A.length);i++) {
 const r=START_ROSTER[i], [x,z]=map.spawns.A[i]; E.addUnit('A',r.cls,x,z,r.name);
}
for (let i=0;i<BATTLES[0].enemies.length;i++) {
 const [cls,lvl,name]=BATTLES[0].enemies[i],[x,z]=map.spawns.B[i]; E.addUnit('B',cls,x,z,name,{lvl});
}
for (const u of E.units.filter(u=>u.team==='A')) {
 assert(canBasicAttack(E,u));const original=E.snapshot();const plans=planBasicAttacks(E,u);
 for(const p of plans){
   if(p.approach)assert(E.reach(u).path(p.from.x,p.from.z));
   else assert(basicAttackTargets(E,u).some(t=>t.x===p.x&&t.z===p.z));
 }
 assert.deepEqual(E.snapshot(),original);
 console.log(u.name, 'imediatos:',plans.filter(p=>!p.approach).length,'após mover:',plans.filter(p=>p.approach).length);
}
console.log(`OK: ${tested} scenarios + first story battle; legal movement, range, actions and original state.`);
