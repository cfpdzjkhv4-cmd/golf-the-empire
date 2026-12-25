// The land: heights, surfaces, and the ball physics that everything shares.
// One unit is 2.5 yards. The hole runs from the tee (z = +68) to the green (z = -60).
export const C=1,G=14,YD=3;
export let W,L,NX,NZ,H,M,holes=[],kind='links',near=[],house={x:0,z:0},cols=5,spare=null;
export const cup={x:0,z:0},tee={x:0,z:0},plants=[]; // the hole being looked at, and every plant on the course
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
export {cl,ss,mix};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=ss(0,1,x-i),v=ss(0,1,z-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
export const fbm=(x,z)=>vn(x,z)*.55+vn(x*2.1+9,z*2.1)*.3+vn(x*4.3,z*4.3+5)*.15;
// ---------- the four kinds of land from the original game
export const LANDS={
 links:{n:'Links',names:['Spindrift Sandhills','Marram Point','Gannet Bay Links','Saltmarsh Links'],hill:12,rough:1.1,sea:1,pond:.12,tree:'pine',trees:.45,shrubs:1.5,sand:1.3},
 heath:{n:'Heathland',names:['Juniper Heath','Adder Common','Sandpit Heath','Nightjar Heath'],hill:11,rough:.7,sea:0,pond:.3,tree:'pine',trees:1.9,shrubs:2.6,sand:1},
 park:{n:'Parkland',names:['Dovecote Park','Ladymeadow Park','Seven Oaks Lawn','Rookery Park'],hill:9,rough:.35,sea:0,pond:.6,tree:'oak',trees:2.1,shrubs:.7,sand:.8},
 moor:{n:'Moorland',names:['Grouse Fell','Curlew Moor','Peat Hag Fell','Windy Tor'],hill:19,rough:1.4,sea:0,pond:.4,tree:'pine',trees:.35,shrubs:2.4,sand:.7}};
const LANE=43,ROW=174,SEA=26;
const segs=(pts,x,z)=>{let b=1e9;for(let i=0;i<pts.length-1;i++){const[a,c]=pts[i],[d,e]=pts[i+1],t=cl(((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2));b=Math.min(b,Math.hypot(x-a-t*(d-a),z-c-t*(e-c)))}return b};
const curve=(a,b,c)=>{const o=[];for(let i=0;i<=8;i++){const t=i/8,u=1-t;o.push([u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]])}return o};
export function setup(n,k,seed){
  kind=k;const T=LANDS[k],R=rng(seed*7919+n*13+k.length),r=(a,b)=>a+(b-a)*R();cols=n==9?5:10;
  const sw=T.sea?SEA:0;W=cols*LANE+14+sw;L=2*ROW+14+sw;W+=W%2;L+=L%2;NX=W/C+1;NZ=L/C+1;H=new Float32Array(NX*NZ);M=new Uint8Array(NX*NZ*4);holes=[];plants.length=0;
  const cx=c=>(c-(cols-1)/2)*LANE+sw/2,rz=q=>(q?-1:1)*ROW/2+sw/2,cells=[];for(let c=1;c<cols;c++)cells.push([c,0]);for(let c=cols-1;c>=0;c--)cells.push([c,1]);
  house={x:cx(0),z:rz(0)+44};spare=n==18?{x:cx(0),z:rz(1)}:null;
  const pars=n==9?[4,3,5,4,4,3,4,5,4]:[4,4,3,5,4,3,4,4,5,4,3,4,5,4,4,3,5,4];
  for(let i=0;i<n;i++){const[c,q]=cells[i],par=pars[i],up=i%2?-1:1,len=par==3?r(56,70):par==4?r(112,132):r(148,158),x=cx(c),z=rz(q)+r(-1,1)*(ROW-len-22)/2,bend=par==3?0:(R()<.5?-1:1)*r(6,16);
    const t={x:x+r(-7,7)-bend*.35,z:z+up*len/2},g={x:x+r(-7,7)-bend*.35,z:z-up*len/2},mid=[x+bend*1.15,z+r(-14,14)];
    const h={i,cx:c,q:q?-1:1,par,tee:t,cup:g,up,line:curve([t.x,t.z],mid,[g.x,g.z]),bend,mid,bunkers:[],ponds:[],len:Math.round(len*YD*1.03),gr:r(7.6,10),tilt:r(-.05,.05)};
    const sx=()=>R()<.5?-1:1;
    if(par==3){if(R()<T.pond+.35)h.ponds.push([mix(t.x,g.x,.55)+r(-3,3),mix(t.z,g.z,.55),r(12,16),r(9,13)])}
    else{if(R()<T.pond){const s=sx();h.ponds.push([g.x+s*r(12,15),g.z+up*r(-2,9),r(6,8),r(9,14)])}
      if(R()<T.pond+.08){const p=h.line[4];h.ponds.push([p[0]-Math.sign(bend)*r(10,13),p[1]+up*r(4,14),r(8,10),r(12,20)])}
      const fb=Math.round(r(1,3)*T.sand);for(let j=0;j<fb;j++){const p=h.line[3+(R()*3|0)];h.bunkers.push([p[0]+Math.sign(bend)*(j?sx():-1)*r(5,8),p[1]+r(-7,7),r(2.6,4.2)])}}
    const gb=Math.round(r(2,4.4)*T.sand);for(let j=0;j<gb;j++){const a=up*1.57+r(-2.2,2.2)+3.14*(j%3==2);h.bunkers.push([g.x+Math.cos(a)*(h.gr+r(2.4,4)),g.z+Math.sin(a)*(h.gr+r(2,3.4)),r(2.3,3.5)])}
    holes.push(h)}
  const grid=holes.map(h=>h),sd=seed*3.7;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-W/2+i*C,z=-L/2+j*C,q=j*NX+i;
    let f=1e9,gd=1e9,td=1e9,g=null,te=null;for(const h of grid){if(Math.abs(h.cup.x-x)>LANE*1.3||(h.q<0)!=(z<sw/2)&&Math.abs(z-sw/2)>14)continue;const a=segs(h.line,x,z);
      // the fairway starts a little way off the tee and stops short of the green
      const s=Math.hypot(x-h.tee.x,z-h.tee.z),fw=h.par==3?1e9:s<24?a+(24-s)*1.4:a;if(fw<f)f=fw;
      const e=Math.hypot((x-h.cup.x)*(h.i%2?1.05:.92),(z-h.cup.z)*(h.i%2?.95:1.08))+(vn(x*.2+h.i*9,z*.2)-.5)*3.4-(h.gr-7);if(e<gd){gd=e;g=h}
      const u=Math.max(Math.abs(x-h.tee.x)/3.2,Math.abs(z-h.tee.z)/4.2);if(u<td){td=u;te=h}}
    const hd=Math.max(Math.abs(x-house.x)/20,Math.abs(z-house.z-4)/19),calm=1-Math.max(ss(14,5,f),ss(17,8,gd),ss(3.4,1.2,td),ss(1.7,.9,hd));
    const hill=Math.pow(vn(x*.022+sd,z*.022)*.7+vn(x*.055+sd,z*.055+3)*.3,1.5),dune=Math.pow(vn(x*.075+3+sd,z*.075)*.75+vn(x*.16,z*.16+8)*.25,1.6);
    let land=2.6+hill*T.hill+dune*(T.hill*.55)*mix(.12,1,calm)+vn(x*.28,z*.28)*T.rough*mix(.2,1,calm);
    if(g){const base=2.9+Math.pow(vn(g.cup.x*.022+sd,g.cup.z*.022)*.7+.15,1.5)*T.hill;land=mix(land,base+(x-g.cup.x)*g.tilt+(g.cup.z-z)*g.up*.035+ss(-1,1.6,(g.cup.z-z)*g.up)*.4,ss(14,7.5,gd))}
    if(te){const base=3.4+Math.pow(vn(te.tee.x*.022+sd,te.tee.z*.022)*.7+.15,1.5)*T.hill;land=mix(land,base,ss(2.6,1.1,td))}
    land=mix(land,4.2,ss(1.7,1,hd));
    let h=land;
    if(T.sea){const d=Math.min(x+W/2-9-27*vn(z*.034+sd,1)-7*vn(z*.11,sd),z+L/2-7-20*vn(x*.034,sd+4)-6*vn(x*.1+9,sd))+40*Math.max(0,1-gd/11)*.4+14*Math.max(0,1-td/2.6)+18*Math.max(0,1-hd/1.6);h=d>0?mix(.15,land,ss(0,6,d)):mix(.15,-3.6,ss(0,9,-d))}
    const nn=vn(x*.1,z*.1),o=q*4;H[q]=h;
    M[o]=255*Math.max(cl(.5+(6.4+nn*3-f)*.35),cl(.5+(9.4-gd)*.35));M[o+1]=255*cl(.5+(7.2-gd)*.35);M[o+3]=255*cl(.5+(1-td)*2.2)}
  const each=(x,z,r,fn)=>{for(let j=Math.max(0,z-r+L/2|0);j<=Math.min(NZ-1,z+r+L/2+1);j++)for(let i=Math.max(0,x-r+W/2|0);i<=Math.min(NX-1,x+r+W/2+1);i++)fn(j*NX+i,-W/2+i*C,-L/2+j*C)};
  const pond=(px,pz,rx,rz2,h)=>each(px,pz,Math.max(rx,rz2)+9,(q,x,z)=>{const e=Math.hypot((x-px)/rx,(z-pz)/rz2)+(vn(x*.13+px,z*.13)-.5)*.5,s=(e-1)*Math.min(rx,rz2);if(h){for(const o of holes)if(Math.hypot(x-o.cup.x,z-o.cup.z)<o.gr+1.6||Math.hypot(x-o.tee.x,z-o.tee.z)<6.5)return}
    if(s<6)H[q]=Math.min(H[q],mix(-2.4,Math.max(H[q],1),ss(-4,6,s)));if(s<1)for(let c=0;c<3;c++)M[q*4+c]*=cl(s)});
  for(const h of holes)for(const p of h.ponds)pond(...p,h);
  if(spare)pond(spare.x,spare.z,14,26);
  for(const h of holes)for(const[bx,bz,r0]of h.bunkers){if(at(bx,bz)<1.3||off(bx,bz))continue;const by=at(bx,bz);each(bx,bz,r0+6,(q,x,z)=>{const e=Math.hypot(x-bx,(z-bz)*1.15)+(vn(x*.5+bx,z*.5)-.5)*1.3-r0,o=q*4;if(Math.hypot(x-h.cup.x,z-h.cup.z)<h.gr-2.5||H[q]<.8)return;H[q]=mix(H[q],by,ss(3.6,.5,e)*.8);const s=cl(.5-e*.5);if(s*255<=M[o+2])return;H[q]-=(s-M[o+2]/255)*1.3;M[o+2]=s*255;M[o]=Math.min(M[o],(1-s)*255);M[o+1]=Math.min(M[o+1],(1-s)*255)})}
  // gravel paths: clubhouse, first tee, every green to the next tee, and home. Stored as a low value in the tee channel.
  const walk=(a,b,k)=>{const mx=(a.x+b.x)/2+k,mz=(a.z+b.z)/2,c=curve([a.x,a.z],[mx,mz],[b.x,b.z]);for(let q=0;q<8;q++){const n=Math.ceil(Math.hypot(c[q+1][0]-c[q][0],c[q+1][1]-c[q][1])*1.5);for(let t=0;t<n;t++){const x=mix(c[q][0],c[q+1][0],t/n),z=mix(c[q][1],c[q+1][1],t/n);each(x,z,1.6,(g,u,v)=>{const o=g*4,e=Math.hypot(u-x,v-z);if(e<1.3&&H[g]>.9&&M[o+1]<60&&M[o+2]<60&&M[o]<90)M[o+3]=Math.max(M[o+3],80)})}}};
  walk({x:house.x+4,z:house.z-6},{x:holes[0].tee.x+4,z:holes[0].tee.z+5},4);for(let i=0;i<n-1;i++){const a=holes[i],b=holes[i+1],s=Math.sign(b.tee.x-a.cup.x)||1;walk({x:a.cup.x+s*(a.gr+3),z:a.cup.z},{x:b.tee.x-s*5,z:b.tee.z+b.up*3},r(-3,3))}walk({x:holes[n-1].cup.x+12,z:holes[n-1].cup.z+4},{x:house.x-4,z:house.z-6},9);
  each(house.x,house.z+13,24,(g,u,v)=>{if(Math.abs(u-house.x)<21&&Math.abs(v-house.z-12.5)<6&&H[g]>.9)M[g*4+3]=80});
  // trees in belts between the holes, shrubs in drifts
  const area=W*L/9000;for(let q=0;q<area*62*T.trees;q++){const x=r(-W/2,W/2),z=r(-L/2,L/2);if(vn(x*.05+40+sd,z*.05)>.47||R()<.12)add(T.tree,x,z,R)}
  for(let q=0;q<area*60*T.shrubs;q++){const x=r(-W/2,W/2),z=r(-L/2,L/2);if(vn(x*.07+20,z*.07+sd)>.52)add('gorse',x,z,R)}
  setHole(0)}
// After a tee or green has moved: the new line, length and par.
export function relay(i){const h=holes[i],a=h.tee,b=h.cup,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;h.line=curve([a.x,a.z],[mx+h.bend*1.15,mz],[b.x,b.z]);const l=Math.hypot(a.x-b.x,a.z-b.z);h.len=Math.round(l*YD*1.03);h.par=l<88?3:l<141?4:5}
export function setHole(i){Object.assign(cup,holes[i].cup);Object.assign(tee,holes[i].tee);gather()}
export function gather(){const x0=Math.min(cup.x,tee.x)-46,x1=Math.max(cup.x,tee.x)+46,z0=Math.min(cup.z,tee.z)-34,z1=Math.max(cup.z,tee.z)+34;near=plants.filter(p=>p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1)}
export function add(k,x,z,R=Math.random){
  if(Math.abs(x)>W/2-1.6||Math.abs(z)>L/2-1.6||at(x,z)<1.15||m(x,z,0)>.2||m(x,z,1)>.1||m(x,z,2)>.12||m(x,z,3)>.05)return false;
  const tree=k!='gorse';for(const h of holes)if(Math.hypot(x-h.cup.x,z-h.cup.z)<(tree?14:11)||Math.hypot(x-h.tee.x,z-h.tee.z)<(tree?8:6)||(tree&&segs([[h.tee.x,h.tee.z],h.line[2]],x,z)<7))return false;
  if(Math.abs(x-house.x)<23&&z>house.z-15&&z<house.z+32)return false;
  const g=tree?3:1.6;for(let q=plants.length-1,n=0;q>=0;q--){const p=plants[q];if(Math.abs(p.x-x)<g&&Math.hypot(p.x-x,p.z-z)<g)return false}
  plants.push({x,z,k,s:.75+R()*.6,r:R()*6.3});return true}
export function at(x,z){let u=cl((x+W/2)/C,0,NX-1.001),v=cl((z+L/2)/C,0,NZ-1.001),i=u|0,j=v|0;u-=i;v-=j;const k=j*NX+i;return(H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+NX]*(1-u)+H[k+NX+1]*u)*v}
export function m(x,z,c){let u=cl((x+W/2)/C,0,NX-1.001),v=cl((z+L/2)/C,0,NZ-1.001),i=u|0,j=v|0;u-=i;v-=j;const k=(j*NX+i)*4+c,n=NX*4;return((M[k]*(1-u)+M[k+4]*u)*(1-v)+(M[k+n]*(1-u)+M[k+n+4]*u)*v)/255}
export const off=(x,z)=>Math.abs(x)>W/2||Math.abs(z)>L/2;
export function surf(x,z){if(off(x,z))return'ob';const h=at(x,z);if(h<0)return'water';if(m(x,z,2)>.5||h<.55)return'sand';if(m(x,z,1)>.5)return'green';if(m(x,z,3)>.5)return'tee';if(m(x,z,0)>.5)return'fairway';for(const p of near)if(Math.hypot(p.x-x,p.z-z)<(p.k!='gorse'?1.1:1.2)*p.s)return'bush';return'rough'}
export const grad=(x,z)=>[(at(x+.6,z)-at(x-.6,z))/1.2,(at(x,z+.6)-at(x,z-.6))/1.2];
const S={fairway:[.42,.74,5],tee:[.4,.72,5],green:[.34,.62,2.3],rough:[.2,.5,17],bush:[.1,.2,40],sand:[.04,.2,34]};
export const wind=[.55,.15];
// Advances a ball by dt. Returns null while moving, then 'rest', 'water', 'ob' or 'holed'.
export function step(b,dt){
  if(b.air){
    b.vy-=G*dt;b.vx+=wind[0]*dt;b.vz+=wind[1]*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    if(off(b.x,b.z))return b.y<-9.4?'ob':null;
    if(b.vy<0||b.y<at(b.x,b.z)-.3)for(const p of near)if(p.k!='gorse'){const e=Math.hypot(p.x-b.x,p.z-b.z),y=b.y-at(p.x,p.z);if(e<1.7*p.s&&y>2.2*p.s&&y<6.6*p.s&&!b.hit){b.hit=1;b.vx*=.15;b.vz*=.15;b.vy*=.3;b.tree=1}}
    const h=at(b.x,b.z);
    if(h<0&&b.y<=0)return'water';
    if(b.y<=h){const s=surf(b.x,b.z),[e,t]=S[s]||S.rough,[gx,gz]=grad(b.x,b.z),l=Math.hypot(gx,1,gz),nx=-gx/l,ny=1/l,nz=-gz/l,v=b.vx*nx+b.vy*ny+b.vz*nz;
      b.y=h;const c=v<0?v:0;b.vx=(b.vx-c*nx)*t-c*nx*e;b.vy=(b.vy-c*ny)*t-c*ny*e;b.vz=(b.vz-c*nz)*t-c*nz*e;b.bounced=1;
      if(-c*e<1.3){b.air=false;b.vy=0}}
    return null}
  if(off(b.x,b.z)){b.air=true;b.vy=0;return null}
  const s=surf(b.x,b.z);if(s=='water')return'water';
  const f=S[s][2],[gx,gz]=grad(b.x,b.z);let v=Math.hypot(b.vx,b.vz);
  const d=Math.hypot(cup.x-b.x,cup.z-b.z);if(d<.52&&v<7.5)return'holed';
  const ax=-gx*G*.55,az=-gz*G*.55;
  if(v<.3&&Math.hypot(ax,az)<f)return'rest';
  b.vx+=ax*dt;b.vz+=az*dt;v=Math.hypot(b.vx,b.vz)||1e-6;const n=Math.max(0,v-f*dt)/v;b.vx*=n;b.vz*=n;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y=at(b.x,b.z);b.t=(b.t||0)+dt;return b.t>14?'rest':null}
export const maxCarry=s=>({tee:96,fairway:80,green:70,rough:60,bush:26,sand:36})[s]||60;
export function launch(x,z,a,D){const th=D>40?.66:.86,v=Math.sqrt(Math.max(D,1)*G/Math.sin(2*th));return{x,z,y:at(x,z)+.05,vx:Math.sin(a)*v*Math.cos(th),vz:-Math.cos(a)*v*Math.cos(th),vy:v*Math.sin(th),air:true}}
export const putt=(x,z,a,D)=>{const v=Math.sqrt(2*2.3*D);return{x,z,y:at(x,z),vx:Math.sin(a)*v,vz:-Math.cos(a)*v,vy:0,air:false}};
const gauss=R=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.2832*R());
// Forty golfers of every standard play the hole using the same ball the player hits.
export function playField(n=40,seed=5){
  gather();
  const R=rng(seed),out=[];
  for(let g=0;g<n;g++){
    const skill=cl(g/(n-1)*.9+R()*.1),bold=R(),shots=[];let x=tee.x,z=tee.z,score=0,lost=0,carry=false,done=false;
    while(!done&&score<9){
      const wary=lost>1;const s=surf(x,z),dist=Math.hypot(cup.x-x,cup.z-z),a0=Math.atan2(cup.x-x,-(cup.z-z));
      if(s=='green'){ // putting is by the book: distance and skill
        score++;const p=cl(Math.exp(-dist*mix(.5,.3,skill)),.03,.97),q=R()<p,l=q?0:cl(dist*.12*(.5+R()),.25,3),b=R()*6.3,nx=cup.x+Math.cos(b)*l,nz=cup.z+Math.sin(b)*l,path=[];
        for(let i=0;i<=12;i++){const t=1-(1-i/12)**2,u=mix(x,nx,t),w=mix(z,nz,t);path.push([u,at(u,w),w])}
        shots.push({path,end:q?'holed':'rest',putt:1});x=nx;z=nz;done=q;continue}
      const mx=maxCarry(s)*(.68+.32*skill),sa=mix(.115,.048,skill)*(s=='rough'?1.3:s=='sand'?1.4:1),sd=mix(.13,.06,skill);
      const hope=wary?1.1:mix(.75,.2,bold),ego=wary?1:1.02+.13*bold*(1.2-skill); // people picture their best shot, not their usual one
      let best=1e9,ba=a0,bD=mx;
      for(let i=-9;i<=9;i++)for(const q of[1,.86,.7,.54]){
        let D=Math.min(mx*q,Math.max(2,dist*.93));const a=a0+i*.1;let c=0;
        for(const[u,v]of[[0,0],[1.1,0],[-1.1,0],[0,1.2],[0,-1.2]]){const DD=D*1.06*ego*(1+v*sd*hope),lx=x+Math.sin(a+u*sa*hope)*DD,lz=z-Math.cos(a+u*sa*hope)*DD,k=surf(lx,lz);
          c+=Math.hypot(cup.x-lx,cup.z-lz)/44+({water:mix(1.9,.45,bold),ob:2.4,sand:.55,rough:.22,bush:.9,green:-.35})[k]||0}
        if(c<best){best=c;ba=a;bD=D}}
      const b=launch(x,z,ba+gauss(R)*sa,bD*(1+gauss(R)*sd)),path=[[b.x,b.y,b.z]];let e=null,t=0,wet=0;score++;
      while(!e&&t<2400){e=step(b,1/90);t++;if(b.air&&!off(b.x,b.z)&&at(b.x,b.z)<0)wet++;if(t%7==0||e)path.push([b.x,b.y,b.z])}
      if(score==1&&wet>28)carry=true;
      shots.push({path,end:e||'rest'});
      if(e=='holed')done=true;else if(e=='water'||e=='ob'){score++;lost++}else{x=b.x;z=b.z}
    }
    out.push({skill,score:done?score:Math.max(score,9),lost,carry,shots});
  }
  return out}


// Judges a hole by what happened to forty golfers on it.
export function judge(f,par){const av=q=>q.reduce((n,g)=>n+g.score,0)/Math.max(1,q.length),all=av(f),good=av(f.filter(g=>g.skill>.66)),poor=av(f.filter(g=>g.skill<.34)),lost=f.reduce((n,g)=>n+g.lost,0),brave=f.filter(g=>g.carry).length,gap=poor-good,over=all-par;
  // no water to carry? then a choice shows up as drives going to different places
  const dx=f.map(g=>{const p=g.shots[0].path.at(-1),l=Math.hypot(cup.x-tee.x,cup.z-tee.z);return((p[0]-tee.x)*(cup.z-tee.z)-(p[2]-tee.z)*(cup.x-tee.x))/l}),mu=dx.reduce((a,b)=>a+b,0)/dx.length,sp=Math.sqrt(dx.reduce((a,b)=>a+(b-mu)**2,0)/dx.length);
  const test=cl(gap/1.5),bite=cl((over+.25)/.5)*(1-cl((over-1.8)/1.6)),danger=cl((lost-1)/9)*(1-cl((lost-20)/20)),choice=Math.max(cl(Math.min(brave,40-brave)/11),cl((sp-4)/9)*.8);
  const score=cl(1.5+1.9*test+1.9*bite+2*choice+2.7*danger,1,10);
  return{all,good,poor,lost,brave,gap,score,tip:lost>34?'cruel':over<.05?'easy':gap<.6?'flat':brave>32&&par>3?'allbrave':lost<6?'nofear':choice<.35?'nochoice':'great'}}
