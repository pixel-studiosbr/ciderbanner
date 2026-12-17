import assert from 'node:assert/strict';
import { MAP_IDS } from '../../src/world/mapregistry.js';
import { loadMap } from '../../src/world/mapdata.js';
import { expandBoard } from '../../src/world/expanded-board.js';
import { TeamEngine } from '../../src/game/team-engine.js';
let expanded=0;
for(const id of MAP_IDS){
 const a=await loadMap(id), b=expandBoard(a);let extra=0;
 for(const row of a.tiles)for(const t of row)assert.deepEqual(b.at(t.x,t.z),t,id);
 assert.deepEqual(b.spawns,a.spawns,id);
 const seen=new Set(),q=[];for(const row of a.tiles)for(const t of row)if(t.walk){seen.add(`${t.x},${t.z}`);q.push(t);}
 for(let i=0;i<q.length;i++){const t=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=b.at(t.x+dx,t.z+dz);if(v?.walk&&Math.abs(v.h-t.h)<=1&&!seen.has(`${v.x},${v.z}`)){seen.add(`${v.x},${v.z}`);q.push(v);}}}
 for(const row of b.tiles)for(const t of row)if(t.extension&&t.walk){extra++;assert(seen.has(`${t.x},${t.z}`),`${id}: isolated extension ${t.x},${t.z}`);}
 for(const p of b.newScenery)assert(!b.at(p.x,p.z).walk,id);
 if(extra)expanded++;console.log(`${id}: ${a.w}×${a.d} -> ${b.w}×${b.d}; +${extra} walkable`);
}
const map=expandBoard(await loadMap('wendford_crossing')),E=new TeamEngine(map);
for(const team of ['A','B'])for(let i=0;i<2;i++){const [x,z]=map.spawns[team][i];E.addUnit(team,'knight',x,z,team+i);}
const order=[];for(let i=0;i<8;i++){const a=E.advance();assert.equal(a.kind,'turn');E.beginTurn(a.unit);order.push(`${E.phaseRound}${a.unit.team}`);E.endTurn(a.unit);}
assert.deepEqual(order,['1A','1A','1B','1B','2A','2A','2B','2B']);
console.log(`${expanded}/${MAP_IDS.length} expanded; phase order OK`);
