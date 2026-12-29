// Render-only terrain around the registered tactical map. Never pass this view
// to the engine, overlay, camera, spawns, pathfinder or grid picker.
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
function hash(x,z,s=0) {
  let h=(Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s,982451653))|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967295;
}
function noise(x,z,scale=5,seed=0) {
  const ix=Math.floor(x/scale),iz=Math.floor(z/scale),fx=x/scale-ix,fz=z/scale-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz),a=hash(ix,iz,seed),b=hash(ix+1,iz,seed),c=hash(ix,iz+1,seed),d=hash(ix+1,iz+1,seed);
  return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
export function createLandscape(source, { compact = false } = {}) {
  const indoor = ['crypt','cathedral'].includes(source.mood);
  const desert = source.mood==='desert-glare';
  const cold = ['snow','alpine'].includes(source.mood);
  const ash = source.mood==='ashfall';
  const industrial = /fundição|foundry/i.test(source.name||'');
  const land=source.tiles.flat().filter(t=>!t.void&&!t.water);
  const water=source.tiles.flat().filter(t=>!t.void&&t.water);
  const minLand=land.length?Math.min(...land.map(t=>t.h)):0;
  const minWater=water.length?Math.min(...water.map(t=>t.h)):minLand;
  // Make a solid valley floor BELOW even the lowest water bed. A new
  // landscape has no implications for fall damage, legal movement or range.
  const floorH=Math.min(minLand,minWater)-4;
  const floorType=indoor?'s':desert?'sand':industrial||ash?'d':'g';
  const pad=compact ? (indoor ? 8 : 10) : (indoor ? 12 : Math.max(12,Math.ceil(Math.max(source.w,source.d)*0.6)));
  const x0=-pad,z0=-pad,x1=source.w+pad,z1=source.d+pad;
  const width=x1-x0,depth=z1-z0;
  const core=Array.from({length:source.d},()=>Array(source.w));
  // Nearest real cell in the tactical field (multi-source BFS). Void holes at
  // high elevations become low rock/earth terraces instead of opaque plates.
  const nearest=Array.from({length:source.d},()=>Array(source.w).fill(null));
  const queue=[];
  for(const row of source.tiles)for(const t of row)if(!t.void) {
    core[t.z][t.x]=t;nearest[t.z][t.x]={t,d:0};queue.push({x:t.x,z:t.z});
  }
  for(let i=0;i<queue.length;i++){
    const {x,z}=queue[i],n=nearest[z][x];
    for(const [dx,dz] of dirs){
      const xx=x+dx,zz=z+dz;
      if(xx<0||zz<0||xx>=source.w||zz>=source.d||nearest[zz][xx])continue;
      nearest[zz][xx]={t:n.t,d:n.d+1};queue.push({x:xx,z:zz});
    }
  }
  const material=(x,z,near,drop=0)=>{
    if(indoor)return 's';
    if(desert)return noise(x,z,5,13)>.77?'r':'sand';
    if(industrial)return noise(x,z,5,19)>.58?'r':'d';
    if(ash)return noise(x,z,6,19)>.66?'r':'g';
    const n=noise(x,z,5,13);
    if((drop>=5&&n>.45)||n>.78||(near?.t==='r'&&n>.53))return 'r';
    if(n<.24||near?.t==='d'&&n<.52)return 'd';
    return n>.58?'k':'g';
  };
  const scenic=(x,z,h,t,distance,extra={})=>({x,z,h,t,water:t==='w',walk:false,void:false,scenery:true,scenicDistance:distance,...extra});
  for(const row of source.tiles)for(const t of row){
    if(!t.void)continue;
    const n=nearest[t.z][t.x], near=n?.t, adj=dirs.map(([dx,dz])=>source.at(t.x+dx,t.z+dz)).filter(a=>a&&!a.void);
    const landAdj=adj.filter(a=>!a.water), waterAdj=adj.filter(a=>a.water);
    // Carry ridges through empty border cells instead of dropping to the valley floor.
    const shoulder = (near?.h ?? minLand) - 2 - Math.floor((n?.d ?? 1) / 2);
    let h = t.extension ? shoulder : Math.min(shoulder, minLand + 1);
    if(landAdj.length)h=Math.min(h,...landAdj.map(a=>a.h-2));
    // Shore banks can meet the real water surface; they must never cover an
    // adjacent original tile or bridge deck. Height is visual only.
    if(waterAdj.length){
      h=Math.min(...waterAdj.map(a=>a.h));
      if(landAdj.length)h=Math.min(h,...landAdj.map(a=>a.h-1));
    }
    h=clamp(Math.round(h),floorH+1,Math.max(floorH+1, shoulder));
    core[t.z][t.x]=scenic(t.x,t.z,h,material(t.x,t.z,near,(near?.h??h)-h),n?.d??3,{insideVoid:true});
  }
  const tiles=Array.from({length:depth},(_,iz)=>Array.from({length:width},(_,ix)=>{
    const x=x0+ix,z=z0+iz,cx=clamp(x,0,source.w-1),cz=clamp(z,0,source.d-1);
    if(x===cx&&z===cz)return core[z][x];
    const edge=core[cz][cx],dx=Math.abs(x-cx),dz=Math.abs(z-cz),d=Math.max(dx,dz);
    // Straight river continuation from every outlet, only along its outward
    // normal (no flooding of the corners or extension of flooded interior pits).
    if(!indoor&&edge?.water&&!(dx&&dz))return scenic(x,z,edge.h,'w',d,{river:true});
    const u=clamp(1-d/pad,0,1);
    // Smooth the profile along the rim so one rock cannot draw a long ridge.
    const alongX = dz > dx;
    const samples = [];
    const radius = Math.min(4, Math.ceil(d / 2));
    for (let i = -radius; i <= radius; i++) {
      const cell = core[cz + (alongX ? 0 : i)]?.[cx + (alongX ? i : 0)];
      if (cell) samples.push(cell.h);
    }
    const mean = samples.reduce((sum, h) => sum + h, 0) / samples.length;
    const edgeH = Math.min(edge.h, mean + Math.max(0, 3 - d));
    // Step down gradually into the surrounding valley; never produce an
    // elevated terrain wall immediately outside the playable border.
    const hill= indoor?0:Math.round((noise(x,z,6,29)-.35)*3*Math.sin(Math.PI*u));
    let h=Math.round(floorH+(Math.max(floorH,edgeH-1)-floorH)*u*u+hill);
    h=clamp(h,floorH,Math.max(floorH,edgeH-1));
    const type=d>=pad-1?floorType:material(x,z,edge,Math.max(0,edgeH-h));
    return scenic(x,z,h,type,d,{apron:true});
  }));
  const at=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)?tiles[z-z0]?.[x-x0]??null:null;
  // Give extended water a connected bank rather than a suspended slab.
  // Only the exterior render apron is adjusted; authored tiles are untouched.
  for(const row of tiles)for(const t of row){
    if(!t.apron||t.water)continue;
    const ws=dirs.map(([dx,dz])=>at(t.x+dx,t.z+dz)).filter(n=>n?.water);
    if(ws.length)t.h=Math.max(t.h,...ws.map(n=>n.h));
  }
  // Reuse the existing prop art. Small sparse accents, never tall foliage
  // immediately next to a live cell. Farther away avoid unnecessary draw calls.
  const decor=[];
  if(!indoor){
    const candidates=[];
    for(const row of tiles)for(const t of row){
      if(!t.scenery||t.water||t.scenicDistance<2||t.scenicDistance>7)continue;
      if(hash(t.x,t.z,91) > (noise(t.x,t.z,4,41) > .45 ? .42 : .10))continue;
      const n=dirs.map(([dx,dz])=>at(t.x+dx,t.z+dz));
      if(n.some(a=>!a||a.water||Math.abs(a.h-t.h)>2||!a.scenery))continue;
      candidates.push(t);
    }
    candidates.sort((a,b)=>hash(a.x,a.z,171)-hash(b.x,b.z,171));
    for(const t of candidates){
      if(decor.length>=(compact?12:40))break;
      if(decor.some(p=>Math.hypot(p.x-t.x-.5,p.z-t.z-.5)<1.65))continue;
      const n=hash(t.x,t.z,67);
      const type=desert||industrial||ash||t.t==='r'?'rock_small': cold?(n<.42?'rock_small':'pine'):(n<.16?'rock_small':n<.45?'bush':n<.75?'oak':'pine');
      decor.push({type,x:t.x+.5,z:t.z+.5,scenicOnly:true,scale:t.insideVoid ? .65 : .77});
    }
  }
  const mist=indoor?(source.mood==='crypt'?0x353b43:0x696a70):desert?0xb2a180:cold?0xa9bbc3:ash?0x727a7c:source.mood==='night'?0x495464:0x798e88;
  return {mist,compact,mood:source.mood,w:source.w,d:source.d,x0,z0,x1,z1,width,depth,pad,tiles,at,indoor,floorH,floorType,decor};
}
