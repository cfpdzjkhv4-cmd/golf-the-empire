// Rates holes in the background so the picture never stutters.
import*as L from'./land.js';
onmessage=e=>{const{n,kind,seed,i,H,M,plants,id,q,at}=e.data;if(L.kind!=kind||L.holes.length!=n||self.sd!=seed){L.setup(n,kind,seed);self.sd=seed}
  L.H.set(H);L.M.set(M);L.plants.length=0;L.plants.push(...plants);Object.assign(L.holes[i],at);L.setHole(i);const f=L.playField(40,i*31+7),v=L.judge(f,L.holes[i].par);postMessage({id,i,q,v,walk:[9,20,33].map(k=>f[k].shots)})};
