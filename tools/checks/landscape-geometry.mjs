// CPU smoke test for the REAL terrain mesh generator on all maps.
// Mock only Three.js containers/materials and texture loading; no browser or
// GPU needed. Node >= 22.15 (registerHooks). Not a substitute for WebGL QA.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
const threeStub = `
export class Group {constructor(){this.children=[];this.userData={};}add(o){this.children.push(o);}}
export class BufferGeometry {constructor(){this.attributes={};}setAttribute(k,v){this.attributes[k]=v;return this;}}
export class Float32BufferAttribute {constructor(a,n){this.array=Float32Array.from(a);this.itemSize=n;this.count=a.length/n;}}
export class Vector4 {constructor(x,y,z,w){Object.assign(this,{x,y,z,w})}}
export class Color {constructor(r,g,b){if(g==null){this.r=((r>>16)&255)/255;this.g=((r>>8)&255)/255;this.b=(r&255)/255;}else Object.assign(this,{r,g,b});}}
class Mat {constructor(o){Object.assign(this,o);this.userData={};}}
export class MeshLambertMaterial extends Mat {}
export class MeshBasicMaterial extends Mat {}
export class ShaderMaterial extends Mat {}
export class PlaneGeometry extends BufferGeometry {constructor(w,d){super();this.setAttribute('position',new Float32BufferAttribute([0,0,0, w,0,0, w,d,0, 0,0,0,w,d,0,0,d,0],3));}}
export class Mesh {constructor(geometry,material){Object.assign(this,{geometry,material,name:'',rotation:{},position:{set(){}}})}}
export const DoubleSide=2;
`;
const texStub=`export const skinBase=k=>k.replace(/_(ash|snow|crypt|nave)$/,'');export const tex=k=>({texture:{key:k}}); export const texScale=k=>2;`;
const hooks=registerHooks({resolve(specifier,ctx,next){
  if(specifier==='three')return{url:'data:text/javascript,'+encodeURIComponent(threeStub),shortCircuit:true};
  if(specifier==='./textures.js'&&ctx.parentURL?.endsWith('/terrain.js'))return{url:'data:text/javascript,'+encodeURIComponent(texStub),shortCircuit:true};
  return next(specifier,ctx);
}});
const {buildTerrain}=await import('../../src/world/terrain.js');
const {createLandscape}=await import('../../src/world/landscape.js');
const {MAP_IDS}=await import('../../src/world/mapregistry.js');
const {loadMap}=await import('../../src/world/mapdata.js');
const {expandBoard}=await import('../../src/world/expanded-board.js');
let maxRatio=0,maxVerts=0,maxExtraDraws=0,oldTotal=0,newTotal=0,compactTotal=0;
for(const id of MAP_IDS){
 const m=expandBoard(await loadMap(id)),v=createLandscape(m);
 const classic=buildTerrain(m),terrain=buildTerrain(m,{landscape:v});
 const compact=buildTerrain(m,{landscape:createLandscape(m,{compact:true})});
 let compactN=0;
 for(const mesh of compact.children){
   const attrs=mesh.geometry.attributes;compactN+=attrs.position.count;
   for(const a of Object.values(attrs)){assert.equal(a.count,attrs.position.count);assert(a.array.every(Number.isFinite));}
   assert(mesh.material.constructor.name!=='MeshBasicMaterial');
 }
 compactTotal+=compactN;
 let oldN=classic.children.reduce((n,o)=>n+(o.geometry.attributes.position?.count||0),0),newN=0;
 const seen=new Set();
 assert(!terrain.children.some(o=>o.name==='terrain_skirt'||o.material.constructor.name==='MeshBasicMaterial'),id+' black base survived');
 for(const mesh of terrain.children){
   const attr=mesh.geometry.attributes,count=attr.position.count;
   newN+=count;
   assert(count%3===0,id+' invalid triangles');
   for(const [key,a] of Object.entries(attr)){
     assert.equal(a.count,count,`${id}/${mesh.name}/${key} attribute mismatch`);
     assert(a.array.every(Number.isFinite),id+' invalid vertex data');
   }
   if(mesh.name.endsWith('_scenery'))assert(!mesh.castShadow,id+' scenic shadow cost');
   if(mesh.material.onBeforeCompile){
     const shader={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <emissivemap_fragment>\n#include <opaque_fragment>'};
     mesh.material.onBeforeCompile(shader);
     assert(shader.vertexShader.includes('vLandscapeXZ = position.xz;'));
     assert(shader.fragmentShader.includes('outgoingLight = mix(outgoingLight, uLandscapeMist.rgb, landscapeMist);'));
     assert(Number.isFinite(shader.uniforms.uLandscapePad.value));
     assert.equal(shader.uniforms.uLandscapeMist.value.w>0,mesh.name.endsWith('_scenery'));
   }
   // Confirm every renderable cell (including former voids and water) has a
   // horizontal triangle surface. Original coordinate alignment is also tested.
   if(count)for(let i=0;i<count;i+=3){
      const p=attr.position.array,n=attr.normal.array;
      if(n[i*3+1]<.99 || n[(i+1)*3+1]<.99 || n[(i+2)*3+1]<.99)continue;
      const x=Math.floor((p[i*3]+p[(i+1)*3]+p[(i+2)*3])/3),z=Math.floor((p[i*3+2]+p[(i+1)*3+2]+p[(i+2)*3+2])/3);
      seen.add(x+','+z);
   }
 }
 for(const row of v.tiles)for(const t of row)assert(seen.has(t.x+','+t.z),id+' missing surface at '+t.x+','+t.z);
 maxRatio=Math.max(maxRatio,newN/oldN);maxVerts=Math.max(maxVerts,newN);maxExtraDraws=Math.max(maxExtraDraws,terrain.children.length-classic.children.length);oldTotal+=oldN;newTotal+=newN;
 assert(compactN<newN,id+' compact did not reduce geometry');
 console.log(id,oldN+' -> '+newN+' vertices ('+compactN+' compact)',classic.children.length+' -> '+terrain.children.length+' meshes');
}
hooks.deregister?.();
console.log('OK:',MAP_IDS.length,'maps, finite aligned geometry, every cell covered; max vertices',maxVerts,'max mesh increase',maxExtraDraws,'average geometry ratio',Math.round(newTotal/oldTotal*100)/100,'max',Math.round(maxRatio*100)/100,'compact ratio',Math.round(compactTotal/oldTotal*100)/100);
