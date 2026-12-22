// The land: heights, surfaces, and the ball physics that everything shares.
// One unit is 2.5 yards. The hole runs from the tee (z = +68) to the green (z = -60).
export const W=80,L=170,C=.5,NX=161,NZ=341,G=14,YD=2.5;
export const H=new Float32Array(NX*NZ),M=new Uint8Array(NX*NZ*4); // M: fairway, green, sand, tee
export const cup={x:-13,z:-61},tee={x:11,z:70};
export const plants=[]; // {x,z,k:'pine'|'gorse',s,r}
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
export {cl,ss,mix};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=ss(0,1,x-i),v=ss(0,1,z-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)};
export const fbm=(x,z)=>vn(x,z)*.55+vn(x*2.1+9,z*2.1)*.3+vn(x*4.3,z*4.3+5)*.15;
const line=[[13,48],[25,32],[27,8],[19,-14],[6,-32],[-5,-46]];
function toLine(x,z){let b=1e9;for(let i=0;i<line.length-1;i++){const[a,c]=line[i],[d,e]=line[i+1],t=cl(((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2));b=Math.min(b,Math.hypot(x-a-t*(d-a),z-c-t*(e-c)))}return b}
const coast=z=>-25+3.5*Math.sin(z*.09)+2*Math.sin(z*.21+1)+41*Math.exp(-((z-24)**2)/300)-6*Math.exp(-((z+62)**2)/300);
const bunkers=[[-3,-55,2.8,4.9],[-1.2,-60,2.3,5.2],[-22,-55,2.4,4],[-14,-51,2.1,4.2],[26,-6,3.2,3.6],[20.5,-9,2.6,3.5],[31.5,0,2.3,4],[16,-27,2.3,4.1],[-4,-14,2.2,3.7]];
export function build(){
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
    const x=-W/2+i*C,z=-L/2+j*C,k=j*NX+i,d=x-coast(z)+(fbm(x*.18,z*.18)-.5)*6;
    const f=Math.min(toLine(x,z),Math.hypot(x-7,z+15)-2),gd=Math.hypot((x-cup.x)*.95,(z-cup.z)*1.12)+(fbm(x*.2+4,z*.2)-.5)*3,td=Math.max(Math.abs(x-tee.x)/3.2,Math.abs(z-tee.z)/4.2);
    const calm=1-Math.max(ss(13,5,f),ss(16,8,gd),ss(3,1.2,td));
    let dune=Math.pow(vn(x*.07+3,z*.07)*.75+vn(x*.15,z*.15+8)*.25,1.6)*10*ss(4,24,d)+vn(x*.28,z*.28)*1.1;
    let land=3+dune*mix(.16,1,calm)+ss(16,40,x)*2.6*calm+(fbm(x*.06,z*.06+7)-.5)*3;
    land=mix(land,4.7+(cup.z-z)*.045+(x-cup.x)*.03+ss(-1,1.6,cup.z-z)*.45,ss(13,7.5,gd));
    land=mix(land,5.6,ss(2.4,1.1,td));
    let h=d>0?mix(.15,land,ss(0,5.5,d)):mix(.15,-3.6,ss(0,13,-d));
    let S=0;for(const[bx,bz,r,by]of bunkers){const q=Math.hypot(x-bx,(z-bz)*1.15)+(fbm(x*.5+bx,z*.5)-.5)*1.6;S=Math.max(S,cl(.5+(r-q)*.5));h=mix(h,by,ss(4.5,.5,q-r))}
    h-=S*1.25;h+=.35*ss(.02,.3,S)*ss(.6,.3,S);
    let Fw=cl(.5+(5.4+fbm(x*.1,z*.1)*2.2-toLine(x,z))*.35),Gr=cl(.5+(7.2-gd)*.35),T=cl(.5+(1-td)*2.2);
    Fw=Math.max(Fw,cl(.5+(9.2-gd)*.35),cl(.5+(8.5-Math.hypot((x-7)*.85,(z+15)*.8)+(fbm(x*.2,z*.2)-.5)*3)*.35));
    const o=k*4;H[k]=h;M[o]=255*Fw*(1-S);M[o+1]=255*Gr*(1-S);M[o+2]=255*S;M[o+3]=255*T;
  }
  plants.length=0;const R=rng(11);
  for(const[cx,cz,n,sp]of[[34,58,9,8],[33,-34,12,9],[14,-68,9,10],[35,24,6,6]])for(let q=0;q<n;q++)add('pine',cx+(R()-.5)*sp*1.6,cz+(R()-.5)*sp*2.4,R);
  for(let q=0;q<230;q++){const x=(R()-.5)*76,z=(R()-.5)*164;if(fbm(x*.09+20,z*.09)>.56)add('gorse',x,z,R)}
}
export function add(k,x,z,R=Math.random){
  if(Math.abs(x)>W/2-1.2||Math.abs(z)>L/2-1.2||at(x,z)<1.1||m(x,z,0)>.25||m(x,z,1)>.1||m(x,z,2)>.15||m(x,z,3)>.1)return false;
  if(Math.hypot(x-cup.x,z-cup.z)<11||Math.hypot(x-tee.x,z-tee.z)<6||Math.hypot(x-28,z-72)<9||Math.hypot(x-3,z+71)<4)return false;
  const g=k=='pine'?2.6:1.5;for(const p of plants)if(Math.hypot(p.x-x,p.z-z)<g)return false;
  plants.push({x,z,k,s:.75+R()*.6,r:R()*6.3});return true}
export function at(x,z){let u=cl((x+W/2)/C,0,NX-1.001),v=cl((z+L/2)/C,0,NZ-1.001),i=u|0,j=v|0;u-=i;v-=j;const k=j*NX+i;return(H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+NX]*(1-u)+H[k+NX+1]*u)*v}
export function m(x,z,c){let u=cl((x+W/2)/C,0,NX-1.001),v=cl((z+L/2)/C,0,NZ-1.001),i=u|0,j=v|0;u-=i;v-=j;const k=(j*NX+i)*4+c,n=NX*4;return((M[k]*(1-u)+M[k+4]*u)*(1-v)+(M[k+n]*(1-u)+M[k+n+4]*u)*v)/255}
export const off=(x,z)=>Math.abs(x)>W/2||Math.abs(z)>L/2;
export function surf(x,z){if(off(x,z))return'ob';const h=at(x,z);if(h<0)return'water';if(m(x,z,2)>.5||h<.55)return'sand';if(m(x,z,1)>.5)return'green';if(m(x,z,3)>.5)return'tee';if(m(x,z,0)>.5)return'fairway';for(const p of plants)if(Math.hypot(p.x-x,p.z-z)<(p.k=='pine'?1.1:1.2)*p.s)return'bush';return'rough'}
export const grad=(x,z)=>[(at(x+.6,z)-at(x-.6,z))/1.2,(at(x,z+.6)-at(x,z-.6))/1.2];
const S={fairway:[.42,.74,5],tee:[.4,.72,5],green:[.34,.62,2.3],rough:[.2,.5,17],bush:[.1,.2,40],sand:[.04,.2,34]};
export const wind=[.55,.15];
// Advances a ball by dt. Returns null while moving, then 'rest', 'water', 'ob' or 'holed'.
export function step(b,dt){
  if(b.air){
    b.vy-=G*dt;b.vx+=wind[0]*dt;b.vz+=wind[1]*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
    if(off(b.x,b.z))return b.y<-9.4?'ob':null;
    if(b.vy<0||b.y<at(b.x,b.z)-.3)for(const p of plants)if(p.k=='pine'){const e=Math.hypot(p.x-b.x,p.z-b.z),y=b.y-at(p.x,p.z);if(e<1.7*p.s&&y>2.2*p.s&&y<6.6*p.s&&!b.hit){b.hit=1;b.vx*=.15;b.vz*=.15;b.vy*=.3;b.tree=1}}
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
  const R=rng(seed),out=[];
  for(let g=0;g<n;g++){
    const skill=cl(g/(n-1)*.9+R()*.1),bold=R(),shots=[];let x=tee.x,z=tee.z-2,score=0,lost=0,carry=false,done=false;
    while(!done&&score<9){
      const s=surf(x,z),dist=Math.hypot(cup.x-x,cup.z-z),a0=Math.atan2(cup.x-x,-(cup.z-z));
      if(s=='green'){ // putting is by the book: distance and skill
        score++;const p=cl(Math.exp(-dist*mix(.5,.3,skill)),.03,.97),q=R()<p,l=q?0:cl(dist*.12*(.5+R()),.25,3),b=R()*6.3,nx=cup.x+Math.cos(b)*l,nz=cup.z+Math.sin(b)*l,path=[];
        for(let i=0;i<=12;i++){const t=1-(1-i/12)**2,u=mix(x,nx,t),w=mix(z,nz,t);path.push([u,at(u,w),w])}
        shots.push({path,end:q?'holed':'rest',putt:1});x=nx;z=nz;done=q;continue}
      const mx=maxCarry(s)*(.68+.32*skill),sa=mix(.115,.048,skill)*(s=='rough'?1.3:s=='sand'?1.4:1),sd=mix(.13,.06,skill);
      const hope=mix(.75,.2,bold),ego=1.02+.13*bold*(1.2-skill); // people picture their best shot, not their usual one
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

build();
