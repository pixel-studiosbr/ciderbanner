import assert from 'node:assert/strict';
import { PlayerController } from '../../src/game/player.js';
import { TeamEngine } from '../../src/game/team-engine.js';
// No DOM / rendering: exercise the actual PlayerController method with its
// normal engine but a small recording adapter for board and UI.
function make(ex,ez,choice='exec', move=true) {
  const tiles=Array.from({length:12},(_,z)=>Array.from({length:12},(_,x)=>({x,z,h:0,t:'g',walk:true,water:false,void:false})));
  const map={w:12,d:12,tiles,at:(x,z)=>tiles[z]?.[x]??null};
  const engine=new TeamEngine(map,{rng:()=>.01});
  const u=engine.addUnit('A','knight',2,2,'Aldric',{reaction:null});
  const foe=engine.addUnit('B','footman',ex,ez,'Bandido',{reaction:null});
  engine.beginTurn(u);if(!move)u.moved=true;
  const log=[];
  const battle={map,engine,units:engine.units,worldPos:(x,z,y)=>({x,z,y}),
    async moveTo(w,t){const path=engine.reach(w).path(t.x,t.z);if(!path)return false;engine.move(w,path);log.push('move');return true;},
    async useAbility(w,id,t){engine.act(w,id,t);log.push('attack');}};
  const P=Object.create(PlayerController.prototype);
  Object.assign(P,{battle,overlay:{clear(){},showActive(){},showMove(){},showTarget(){},showArea(){},setCursor(){}},
    ui:{forecast(){},announce(){},refuse(){log.push('refused');}},
    camera:{followIfOutside(){}}, previewStrip(){},
    async menu(){log.push('confirm');return{id:choice};},
    async pickTile(valid,mode){log.push(mode);return valid[0]||null;}
  });
  return {P,u,foe,log,engine};
}
{
 const {P,u,foe,log}=make(3,2);assert(await P.quickAttack(u,{x:3,z:2}));assert.deepEqual(log,['attack']);assert(u.acted&&!u.moved);assert(foe.hp<foe.maxHp);
}
{
 const {P,u,foe,log}=make(5,2);assert(await P.quickAttack(u,{x:5,z:2}));assert.deepEqual(log,['confirm','move','attack']);assert(u.acted&&u.moved);assert(foe.hp<foe.maxHp);
}
{
 const {P,u,foe,log}=make(5,2,'no');assert(!await P.quickAttack(u,{x:5,z:2}));assert.deepEqual(log,['confirm']);assert(!u.acted&&!u.moved);assert(foe.hp===foe.maxHp);
}
{
 const {P,u,log}=make(11,11);assert(!await P.quickAttack(u));assert.deepEqual(log,['move','move']);assert(u.moved&&!u.acted);
}
{
 const {P,u,log}=make(11,11,'back',false);assert(!await P.quickAttack(u));assert.deepEqual(log,['confirm']);assert(!u.acted);
}
{
 const {P,u,log}=make(3,2);u.statuses.disable=2;assert(!await P.quickAttack(u));assert.deepEqual(log,['refused']);assert(!u.acted);
}
{
 const {P,u,log}=make(5,2);assert(await P.quickAttack(u));assert.deepEqual(log,['target','confirm','move','attack']);
}
{
 const {P,u,foe,log}=make(5,2);
 const move=P.battle.moveTo.bind(P.battle);
 P.battle.moveTo=async (...args)=>{const ok=await move(...args);foe.statuses.vanish=2;return ok;};
 assert(!await P.quickAttack(u,{x:5,z:2}));assert.deepEqual(log,['confirm','move','refused']);assert(u.moved&&!u.acted);assert(foe.hp===foe.maxHp);
}
console.log('OK: eight controller flows including no-range, cancel, direct, move+attack, disabled and target invalidation.');
