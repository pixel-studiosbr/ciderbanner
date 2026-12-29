// Extend authored maps without translating any spawn, prop, bridge or script coordinate.
// Preserve the original core; only append connected terrain to the east/south edges.
export function expandBoard(source, size=24) {
  const w=Math.max(size,source.w),d=Math.max(size,source.d);
  const tiles=Array.from({length:d},(_,z)=>Array.from({length:w},(_,x)=>{
    if(x<source.w&&z<source.d)return {...source.at(x,z)};
    const edge=source.at(Math.min(x,source.w-1),Math.min(z,source.d-1));
    // Round off narrow spurs. Keep the original shoreline and crossing points.
    const distance = Math.max(x - source.w + 1, z - source.d + 1);
    const east = x >= source.w;
    const side = offset => east
      ? source.at(edge.x, edge.z + offset)
      : source.at(edge.x + offset, edge.z);
    const width = [-2, -1, 1, 2].filter(offset => {
      const near = side(offset);
      return near?.walk && !near.water && Math.abs(near.h - edge.h) <= 2;
    }).length;
    const limit = 1 + width + (width >= 3 ? 2 : 0);
    if (!edge.water && (distance > limit || (x >= source.w && z >= source.d &&
        x - source.w + z - source.d + 2 > limit))) {
      return {x, z, h: edge.h, t: 'v', water: false, void: true, walk: false, extension: true};
    }
    // No bypass around rivers, void cuts or solid obstacles. A new strip continues its edge surface.
    if(!edge.walk || edge.water || edge.deck) return {x,z,h:edge.h,t:edge.water?'w':'v',water:!!edge.water,void:!edge.water,walk:false,extension:true};
    const land=['g','d','k','s','r','b','sand'].includes(edge.t)?edge.t:'g';
    const terrace = Math.floor(distance / 3);
    const ground = distance > 2 && ['s', 'b'].includes(land) ? 'd' : land;
    return {x,z,h:edge.h-terrace,t:ground,water:false,void:false,walk:true,extension:true};
  }));
  if(!tiles.some(row=>row.some(t=>t.extension&&t.walk)))return {...source,originalSize:{w:source.w,d:source.d},newScenery:[]};
  const map={...source,w,d,tiles,props:source.props.map(p=>({...p})),originalSize:{w:source.w,d:source.d}};
  map.at=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)?tiles[z]?.[x]??null:null;
  // Single-tile obstacles only on roomy new land. Keep two parallel routes around them.
  const decor=[];
  for(let z=1;z<d-1;z++)for(let x=1;x<w-1;x++){
    const t=map.at(x,z);if(!t.extension||!t.walk)continue;
    const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>map.at(x+dx,z+dz));
    if((x*17+z*31)%7===0&&neighbors.every(n=>n?.walk&&Math.abs(n.h-t.h)<=1)&&!decor.some(o=>Math.abs(x-o.x)+Math.abs(z-o.z)<4)){
      t.walk=false;decor.push({x,z,h:t.h,kind:(x+z)%2?'barricade':'waystone'});
    }
  }
  map.newScenery=decor;
  return map;
}
