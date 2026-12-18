import assert from 'node:assert/strict';
import { MAP_IDS } from '../../src/world/mapregistry.js';
import {loadMap} from '../../src/world/mapdata.js';
import {expandBoard} from '../../src/world/expanded-board.js';
import {createLandscape} from '../../src/world/landscape.js';
import {pickMapTile} from '../../src/world/tilepick.js';
let voids=0,river=0,allDecor=0;
for(const id of MAP_IDS){
  const map=expandBoard(await loadMap(id));
  const original=structuredClone({tiles:map.tiles,props:map.props,spawns:map.spawns});
  const view=createLandscape(map);
  const check=createLandscape(map);
  const compact=createLandscape(map,{compact:true});
  assert(compact.pad<view.pad&&compact.decor.length<=12);
  for(const row of map.tiles)for(const t of row)assert.deepEqual(compact.at(t.x,t.z),view.at(t.x,t.z),id+' compact changed core');
  for(const row of compact.tiles)for(const t of row)assert(!t.void&&Number.isFinite(t.h));
  assert.deepEqual(view.tiles,check.tiles,id+' non-deterministic terrain');
  assert.deepEqual(view.decor,check.decor,id+' non-deterministic decoration');
  assert.equal(view.width,map.w+view.pad*2);
  assert.equal(view.depth,map.d+view.pad*2);
  for(const row of map.tiles)for(const t of row){
    const d=view.at(t.x,t.z);
    if(t.void){
      assert(d.scenery&&!d.void&&!d.walk,id+' void not filled visually');
      assert.equal(map.at(t.x,t.z).void,true);
      // A vertical picking ray onto the new visual surface must never
      // return a formerly void tile from the actual tactical map.
      assert.equal(pickMapTile(map,{x:t.x+.5,y:20,z:t.z+.5},{x:0,y:-1,z:0}),null);
      voids++;
    }else{
      assert.equal(d,t,id+' altered an authored cell');
      assert.deepEqual(d,t);
    }
  }
  for(let z=view.z0;z<view.z1;z++)for(let x=view.x0;x<view.x1;x++){
    const t=view.at(x,z);assert(t&&!t.void&&Number.isFinite(t.h),id+' hole/invalid height');
    assert.equal(t.x,x);assert.equal(t.z,z);
    if(t.scenery){assert.equal(t.walk,false);assert(t.h>=view.floorH);}
    if(x<0||z<0||x>=map.w||z>=map.d){
      assert(t.scenery&&!t.walk);
      assert.equal(map.at(x,z),null);
    }
    if(t.river){assert(t.water);river++;}
    if(view.indoor&&t.scenery){assert.equal(t.t,'s');assert(!t.water);}
  }
  if(!view.indoor)for(const row of map.tiles)for(const t of row){
    if(!t.water)continue;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(map.at(t.x+dx,t.z+dz))continue;
      for(let i=1;i<=view.pad;i++){
        const n=view.at(t.x+i*dx,t.z+i*dz);
        assert(n?.water&&n.h===t.h&&!n.walk,id+' interrupted river outlet');
      }
    }
  }
  for(const p of view.decor){const t=view.at(Math.floor(p.x),Math.floor(p.z));assert(t.scenery&&!t.walk&&!t.water&&t.scenicDistance>=2);assert(!view.indoor);assert(p.scenicOnly);}
  allDecor+=view.decor.length;
  assert.deepEqual({tiles:map.tiles,props:map.props,spawns:map.spawns},original,id+' gameplay map mutated');
  const t=map.tiles.flat().find(t=>t.walk&&!t.water);
  assert.deepEqual(pickMapTile(map,{x:t.x+.5,y:20,z:t.z+.5},{x:0,y:-1,z:0}),{x:t.x,z:t.z});
  console.log(id, map.w+'×'+map.d, 'voids covered',map.tiles.flat().filter(t=>t.void).length,'decorations',view.decor.length);
}
console.log('OK:',MAP_IDS.length,'maps;',voids,'visual holes;',river,'river-extension tiles;',allDecor,'decorative props; original cells, spawns and picking unchanged.');
