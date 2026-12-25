// Pieces: ponds, bunkers, mounds, trees, greens and tees that are placed whole, moved, resized, and only then paid for.
import*as L from'./land.js';
import{H,M,W,L as LEN,NX,NZ,C,holes,plants,at,cl,ss,mix,rng,fbm}from'./land.js';
export const PIECES={pond:{n:'Pond',r:9,min:5,max:16,turn:1},bunker:{n:'Bunker',r:4,min:2.4,max:7,turn:1},mound:{n:'Mound',r:9,min:5,max:17,turn:1},pine:{n:'Trees',r:7,min:3.5,max:14},gorse:{n:'Shrubs',r:5,min:2.5,max:10},green:{n:'Green',r:8.5,min:6.5,max:12},tee:{n:'Tee',r:3.2,fixed:1}};
const LANE=43,ROW=174,COST={earth:.6,fairway:.95,green:4.7,bunker:3.75,tree:40,shrub:15};
const eachIn=(rc,fn)=>{for(let j=rc[2];j<=rc[3];j++)for(let i=rc[0];i<=rc[1];i++)fn(j*NX+i,-W/2+i*C,-LEN/2+j*C)};
const rect=(x,z,r)=>[Math.max(0,Math.floor((x-r+W/2)/C)),Math.min(NX-1,Math.ceil((x+r+W/2)/C)),Math.max(0,Math.floor((z-r+LEN/2)/C)),Math.min(NZ-1,Math.ceil((z+r+LEN/2)/C))];
export const join=(a,b)=>a&&b?[Math.min(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[3],b[3])]:a||b;
export const save=()=>({H:H.slice(),M:M.slice(),plants:plants.map(p=>({...p})),holes:holes.map(holeOf)});
export const holeOf=h=>({cup:{...h.cup},tee:{...h.tee},par:h.par,len:h.len,gr:h.gr,line:h.line.map(p=>[...p])});
export function load(s){H.set(s.H);M.set(s.M);plants.length=0;plants.push(...s.plants.map(p=>({...p})));s.holes?.forEach((q,i)=>Object.assign(holes[i],q,{cup:{...q.cup},tee:{...q.tee}}))}
// Fades a piece out where it would swallow a green, a tee or the clubhouse. slack lets bunkers sit close in.
function keep(x,z,slack,skip){let d=Math.max(Math.abs(x-L.house.x)-20,Math.abs(z-L.house.z-4)-19);for(const h of holes){if(Math.abs(h.cup.x-x)<26&&!(skip=='green'&&h.i==own))d=Math.min(d,Math.hypot(x-h.cup.x,z-h.cup.z)-h.gr-1+slack);if(Math.abs(h.tee.x-x)<26&&!(skip=='tee'&&h.i==own))d=Math.min(d,Math.max(Math.abs(x-h.tee.x)-3.6,Math.abs(z-h.tee.z)-4.6))}return ss(0,4,d)}
let own=0;
// Where a green or tee may go: inside its own strip of land, and never too close to the other end of the hole.
export function limit(p,x,z){const h=holes[p.hole];if(p.k=='green'||p.k=='tee'){const q=h.q,s=L.LANDS[L.kind].sea?26:0,cx=h.cx,mid=(cx-(L.cols-1)/2)*LANE+s/2,rz=q*ROW/2+s/2,m=p.k=='green'?p.r+3:6,o=p.k=='green'?h.tee:h.cup,u=p.k=='green'?-h.up:h.up;
    x=cl(x,mid-LANE/2+m*.6,mid+LANE/2-m*.6);z=cl(z,rz-ROW/2+m,rz+ROW/2-m);if((z-o.z)*u<44)z=o.z+u*44}return[cl(x,-W/2+3,W/2-3),cl(z,-LEN/2+3,LEN/2-3)]}
const seg=(ax,az,bx,bz,x,z)=>{const l=(bx-ax)**2+(bz-az)**2,t=l?cl(((x-ax)*(bx-ax)+(z-az)*(bz-az))/l):0;return Math.hypot(x-ax-t*(bx-ax),z-az-t*(bz-az))};
// Puts the land back as it was, stamps the piece where it is now, and works out what that would cost.
export function stamp(p,base){load(base);own=p.hole;const{x,z,r,a,k}=p,ca=Math.cos(a),sa=Math.sin(a),h=holes[p.hole];let rc,trees=0;
  const local=(u,v)=>[(u-x)*ca+(v-z)*sa,-(u-x)*sa+(v-z)*ca];
  if(k=='pond'){const hy=Math.max(at(x,z),1),bank=cl(5+(hy-1.5)*1.7,5,20);rc=rect(x,z,r*1.3+bank+3);eachIn(rc,(q,u,v)=>{const[c,d]=local(u,v),e=Math.hypot(c/(r*1.18),d/(r*.84))+(fbm(c*.16+p.s,d*.16+9)-.5)*.62,s=(e-1)*r*.92;if(s>bank)return;const f=keep(u,v,0);if(!f)return;const to=mix(-2.6,Math.max(H[q],.9),ss(-4,bank,s));H[q]=mix(H[q],Math.min(H[q],to),f);if(s<1.5)for(let c=0;c<4;c++)M[q*4+c]*=1-f*(1-cl(s/1.5))})}
  else if(k=='mound'){rc=rect(x,z,r*1.5);const up=r*.5;eachIn(rc,(q,u,v)=>{const[c,d]=local(u,v),e=Math.hypot(c/(r*1.3),d/(r*.8))*(1+(fbm(c*.14+p.s,d*.14)-.5)*.5);if(e<1)H[q]=Math.min(20,H[q]+up*(1-ss(0,1,e))*keep(u,v,0))})}
  else if(k=='bunker'){rc=rect(x,z,r*1.7+4);const by=at(x,z);eachIn(rc,(q,u,v)=>{const[c,d]=local(u,v),e=Math.min(Math.hypot((c+r*.42)/1.05,d)-r*.78,Math.hypot((c-r*.55)/1.1,d-r*.28)-r*.62)+(fbm(c*.5+p.s,d*.5)-.5)*1.1,f=keep(u,v,3.2)*ss(.6,1.1,H[q]);if(!f||e>3.6)return;const s=cl(.5-e*.55)*f,o=q*4;H[q]=mix(H[q],by+.25*ss(3.6,.4,e),ss(3.6,.4,e)*.85*f)-Math.max(0,s-M[o+2]/255)*1.35;if(s*255<=M[o+2])return;M[o+2]=s*255;for(const c of[0,1,3])M[o+c]=Math.min(M[o+c],(1-s)*255)})}
  else if(k=='green'){const old={...h.cup},og=h.gr;rc=join(rect(old.x,old.z,og+6),rect(x,z,r+16));rc=join(rc,rect((old.x+x)/2,(old.z+z)/2,8));const moved=Math.hypot(old.x-x,old.z-z),hy=Math.max(at(x,z),2.4);h.cup={x,z};h.gr=r;
    eachIn(rc,(q,u,v)=>{const o=q*4,d=Math.hypot(u-x,v-z)+(fbm(u*.2+p.s,v*.2)-.5)*2.6-(r-7),was=Math.hypot(u-old.x,v-old.z)-og;if(was<4&&M[o+1]>0){M[o+1]=0;if(H[q]>1)M[o]=Math.max(M[o],255*cl(.8-was*.25))}
      if(d<14&&keep(u,v,0,'green'))H[q]=mix(H[q],hy+(x-u)*.02+(z-v)*h.up*.035,ss(14,7.5,d));
      const f=moved>3?cl(.5+(6-seg(old.x,old.z,x,z,u,v))*.5):0;if(H[q]>.9)M[o]=Math.max(M[o],255*f,255*cl(.5+(9.4-d)*.35));const g=cl(.5+(7.2-d)*.35);if(g>0){M[o+1]=Math.max(M[o+1],g*255);M[o+2]*=1-g;M[o+3]*=1-g}})}
  else if(k=='tee'){const old={...h.tee};rc=join(rect(old.x,old.z,8),rect(x,z,15));const hy=Math.max(at(x,z),2.6);h.tee={x,z};eachIn(rc,(q,u,v)=>{const o=q*4;if(Math.max(Math.abs(u-old.x)-4.4,Math.abs(v-old.z)-5.6)<0&&M[o+3]>110)M[o+3]=0;const e=Math.max(Math.abs(u-x)/3.2,Math.abs(v-z)/4.2);if(e<3.2&&keep(u,v,0,'tee'))H[q]=mix(H[q],hy+.5,ss(3.2,1.15,e));const g=cl(.5+(1-e)*2.2);if(g>0){M[o+3]=Math.max(M[o+3],g*255);for(let c=0;c<3;c++)M[o+c]*=1-g}})}
  else{rc=rect(x,z,r+2);const R=rng(p.s*977+7),n=Math.round(r*r*(k=='pine'?.17:.3)),kind=k=='pine'?L.LANDS[L.kind].tree:'gorse';for(let i=0;i<n*2&&trees<n;i++){const b=R()*6.283,e=Math.sqrt(R())*r,s1=R(),s2=R();let q=0;if(L.add(kind,x+Math.cos(b)*e,z+Math.sin(b)*e,()=>q++?s2:s1))trees++}}
  if(k=='green'||k=='tee')L.relay(p.hole);
  let earth=0,turf=0,gr=0,sand=0;if(k!='pine'&&k!='gorse'){eachIn(rc,q=>{const o=q*4;earth+=Math.abs(H[q]-base.H[q]);turf+=Math.max(0,M[o]-base.M[o]);gr+=Math.max(0,M[o+1]-base.M[o+1]);sand+=Math.max(0,M[o+2]-base.M[o+2])});
    for(let i=plants.length;i--;){const t=plants[i],e=k=='mound'?1:0;if(e)continue;const near=(k=='green'||k=='tee')&&Math.hypot(t.x-x,t.z-z)<(k=='green'?r+4:6);if(near||at(t.x,t.z)<1||L.m(t.x,t.z,2)>.12||L.m(t.x,t.z,1)>.1)plants.splice(i,1)}}
  p.cost=Math.round(earth*COST.earth+(turf*COST.fairway+gr*COST.green+sand*COST.bunker)/255+trees*(k=='pine'?COST.tree:COST.shrub));p.rc=rc;return rc}
// A sensible first spot, so a piece is useful before it is even moved.
export function spot(k,i){const h=holes[i];if(k=='green')return[h.cup.x,h.cup.z];if(k=='tee')return[h.tee.x,h.tee.z];const f=k=='pond'?.62:k=='bunker'?.84:k=='mound'?.5:.42,t=f*(h.line.length-1),a=h.line[t|0],b=h.line[Math.min((t|0)+1,h.line.length-1)],s=h.bend>0?-1:1;return[mix(a[0],b[0],t%1)+s*(k=='pond'?8:k=='bunker'?8:15),mix(a[1],b[1],t%1)]}
