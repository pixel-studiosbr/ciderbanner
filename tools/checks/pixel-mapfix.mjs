import assert from 'node:assert/strict';
import { BATTLES, MAP_IMG, TOWNS, ROADS } from '../../src/campaign/data.js';
import { pickMapTile } from '../../src/world/tilepick.js';
import { buildGraph, reachField } from '../../src/world/jumpgraph.js';
import { HSTEP } from '../../src/core/config.js';
export function register(add) {
  add({id:'pixel.map-regression',scope:'corpus',fn(corpus) {
    const maps = new Map(corpus.map(e=>[e.id,e]));
    for (const b of BATTLES) {
      const entry = maps.get(b.map); if (!entry && corpus.length===1) continue;
      assert.ok(entry?.MAP, `${b.id}: map not loaded`);
      for (const team of ['A','B']) {
        const sp = entry.MAP.spawns[team]; assert.ok(sp.length>=5, `${b.id}: insufficient spawns ${team}`);
        assert.equal(new Set(sp.map(p=>p.join(','))).size,sp.length);
        for (const [x,z] of sp) assert.ok(entry.MAP.at(x,z)?.walk,`${b.id}: blocked spawn ${x},${z}`);
      }
    }
    for (const b of [...BATTLES,...TOWNS,...ROADS]) assert.ok(b.x>=0&&b.x<=MAP_IMG.w&&b.y>=0&&b.y<=MAP_IMG.h,`${b.id}: outside world map`);
    for (const id of ['highland_terraces','rimewood']) {
      const m=maps.get(id)?.MAP; if(!m) continue;
      const g=buildGraph(m); const {dist}=reachField(g,{climb:4},[...m.spawns.A,...m.spawns.B].map(([x,z])=>z*m.w+x));
      for (const [x,z] of [[16,0],[16,1],[17,1]]) assert.ok(dist[z*m.w+x]>=0,`${id}: isolated crest ${x},${z}`);
    }
    for(const e of corpus) if(e.MAP) for(const row of e.MAP.tiles) for(const t of row){
      const got=pickMapTile(e.MAP,{x:t.x+.5,y:50,z:t.z+.5},{x:0,y:-1,z:0});
      assert.deepEqual(got,t.void?null:{x:t.x,z:t.z},`${e.id}: picking ${t.x},${t.z}`);
    }
    const test={tiles:[[{x:0,z:0,h:4},{x:1,z:0,h:0,deck:true},{x:2,z:0,h:0,void:true}]]};
    assert.deepEqual(pickMapTile(test,{x:1.5,y:10,z:.5},{x:0,y:-1,z:0}),{x:1,z:0});
    assert.equal(pickMapTile(test,{x:2.5,y:10,z:.5},{x:0,y:-1,z:0}),null);
    assert.deepEqual(pickMapTile(test,{x:-1,y:8*HSTEP,z:.5},{x:1,y:-1,z:0}),{x:0,z:0});
  }});
}
