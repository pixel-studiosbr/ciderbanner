import * as THREE from 'three';
import { HSTEP } from '../core/config.js';
// New low-poly tactical scenery, made from original meshes. Grid and each material
// are batched so the extra terrain does not create hundreds of draw calls.
export function buildTacticalAssets(map) {
  const group=new THREE.Group();group.name='tactical-assets';
  const lines=[];
  for(const row of map.tiles)for(const t of row){if(!t.walk||t.water)continue;const y=t.h*HSTEP+.014,x=t.x,z=t.z,e=.045;
    lines.push(x+e,y,z+e,x+1-e,y,z+e,x+1-e,y,z+e,x+1-e,y,z+1-e,x+1-e,y,z+1-e,x+e,y,z+1-e,x+e,y,z+1-e,x+e,y,z+e);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const grid=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe1e5c9,transparent:true,opacity:.25,depthWrite:false,toneMapped:false}));grid.renderOrder=2;group.add(grid);
  const buckets={stone:[],cap:[],wood:[],metal:[],grass:[]};
  const piece=(kind,x,y,z,sx,sy,sz,ry=0)=>buckets[kind].push({x,y,z,sx,sy,sz,ry});
  for(const p of map.newScenery||[]){const x=p.x+.5,z=p.z+.5,y=p.h*HSTEP;
    if(p.kind==='waystone'){
      piece('stone',x,y+.11,z,.8,.22,.8);piece('stone',x,y+.43,z,.48,.46,.48);piece('cap',x,y+.7,z,.58,.12,.58);piece('metal',x,y+.49,z+.25,.18,.2,.035);
    }else{
      piece('wood',x-.3,y+.31,z,.14,.62,.18);piece('wood',x+.3,y+.31,z,.14,.62,.18);
      piece('wood',x,y+.21,z,.78,.16,.12,.05);piece('wood',x,y+.47,z,.78,.16,.12,-.05);piece('metal',x-.3,y+.5,z+.1,.16,.08,.04);piece('metal',x+.3,y+.5,z+.1,.16,.08,.04);
    }
  }
  for(const row of map.tiles)for(const t of row){if(!t.extension||!t.walk||t.t!=='g'||(t.x*7+t.z*13)%8)continue;const y=t.h*HSTEP;
    for(let i=0;i<3;i++)piece('grass',t.x+.14+i*.05,y+.08,t.z+.13,.045,.16+i*.035,.045,i*.6);
  }
  const colors={stone:0x777b7b,cap:0xbab6a5,wood:0x795139,metal:0xbca36a,grass:0x69824d};
  const dummy=new THREE.Object3D();
  for(const [key,items] of Object.entries(buckets)){if(!items.length)continue;
    const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:colors[key],roughness:.93}),items.length);
    items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.scale.set(p.sx,p.sy,p.sz);dummy.rotation.set(0,p.ry,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
