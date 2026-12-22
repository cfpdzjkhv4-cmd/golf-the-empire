// Shared modelling helpers, and the scenery that stands around a course: city, town, village, farmland or hills.
import*as T from'three';
import{rng,fbm}from'./land.js';
const V=T.Vector3,Col=T.Color;
export const E=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(sx,sy,sz));
export function merge(parts){const P=[],N=[],K=[];for(let[g,c,mt]of parts){g=g.index?g.toNonIndexed():g.clone();if(mt)g.applyMatrix4(mt);const k=new Col(c),n=g.attributes.position.count;for(const v of g.attributes.position.array)P.push(v);for(const v of g.attributes.normal.array)N.push(v);for(let i=0;i<n;i++)K.push(k.r,k.g,k.b)}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(K,3));return o}
export const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),cone=(r,h,n=8)=>new T.ConeGeometry(r,h,n);
export const gable=(w,h,d)=>{const s=new T.Shape([new T.Vector2(-w/2,0),new T.Vector2(w/2,0),new T.Vector2(0,h)]);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2)};
export const lump=(r,seed,d=1,sq=.8)=>{const g=new T.IcosahedronGeometry(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.82+.42*fbm(x*1.3+seed,z*1.3+y*1.1+seed);p.setXYZ(i,x*k,y*k*sq,z*k)}g.computeVertexNormals();return g};
export const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
export const night={value:0};
// One box, any size: the shader draws the windows, and lights some of them after dark.
export const blockMat=(()=>{const m=new T.MeshStandardMaterial({roughness:.7});m.customProgramCacheKey=()=>'blocks';m.onBeforeCompile=s=>{s.uniforms.night=night;
  s.vertexShader='varying vec3 vB;varying vec3 vS;varying vec3 vN2;varying float vI;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vB=(position+vec3(.5,0.,.5))*vS;vN2=normal;vI=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.2)))*437.5);');
  s.fragmentShader='uniform float night;varying vec3 vB;varying vec3 vS;varying vec3 vN2;varying float vI;float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float glow=0.;if(abs(vN2.y)<.5){float w=abs(vN2.x)>.5?vS.z:vS.x,u=abs(vN2.x)>.5?vB.z:vB.x,st=vS.y>16.?mix(1.5,2.2,vI):2.4,n=max(1.,floor(w/st)),cu=u/w*n,cv=vB.y/st;vec2 c=floor(vec2(cu,cv)),f=fract(vec2(cu,cv));
float g=vS.y>16.&&vI>.55?step(.06,f.x)*step(f.x,.94)*step(.16,f.y):step(.24,f.x)*step(f.x,.76)*step(.28,f.y)*step(f.y,.8);g*=step(.8,vB.y)*step(vB.y,vS.y-.7);
float l=hh(c+vI*77.+floor(vN2.xz*3.));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.20,.27),vec3(.32,.50,.58),l*.8),g*.9);glow=g*step(.45,l)*night;}
else diffuseColor.rgb*=.8;`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.66,.26)*glow*1.5;')};return m})();
const tm=new T.Matrix4(),tq=new T.Quaternion(),te=new T.Euler(),tv=new V(),ts=new V(),tc=new Col();
export function instances(g,mat,list,shadow=true){const o=new T.InstancedMesh(g,mat,Math.max(1,list.length));list.forEach(([x,y,z,r,sx,sy,sz,c],i)=>{o.setMatrixAt(i,tm.compose(tv.set(x,y,z),tq.setFromEuler(te.set(0,r||0,0)),ts.set(sx,sy??sx,sz??sx)));if(c)o.setColorAt(i,tc.set(c))});o.count=list.length;o.castShadow=o.receiveShadow=shadow;o.frustumCulled=false;return o}
export const unit=box(1,1,1).translate(0,.5,0);
export const houseG=merge([[box(5,3.4,4.4),'#ffffff',E(0,1.7,0)],[gable(5.2,2.3,5.5),'#8d4a38',E(0,3.35,0,0,Math.PI/2)],[box(.8,2,.8),'#9a5a40',E(1.7,5.2,.3)],[box(1,1.9,.12),'#2f5b4d',E(1.2,1,2.2)],...[[-1.3,1.6],[0,2.7],[-1.7,2.7]].map(([x,y])=>[box(.95,.85,.12),'#7fa3b0',E(x,y,2.2)]),...[-1.3,1.3].map(x=>[box(.95,.85,.12),'#7fa3b0',E(x,2,-2.2)])]);
const churchG=merge([[box(5,4.6,10),'#b9b09c',E(0,2.3,0)],[gable(5.8,3.2,10.8),'#59606a',E(0,4.6,0)],[box(3.8,10,3.8),'#aca28d',E(0,5,-6.4)],[cone(3,9,4).rotateY(Math.PI/4),'#59606a',E(0,14.4,-6.4)],[box(1.3,2.4,.2),'#5b4030',E(0,1.2,5.05)]]);
const barnG=merge([[box(9,4.4,6),'#8b3f2e',E(0,2.2,0)],[gable(6.8,2.7,9.8),'#5d646b',E(0,4.4,0,0,Math.PI/2)],[box(2.6,3,.2),'#fff6df',E(0,1.5,3.05)],[cyl(1.5,1.5,7,12),'#c9ccc8',E(6.6,3.5,-.6)],[new T.SphereGeometry(1.5,12,6),'#9fa5a4',E(6.6,7,-.6)]]);
const vanG=merge([[box(5,2.2,2.4),'#fbf7ea',E(0,1.7,0)],[box(5.05,.5,2.45),'#6fa9a4',E(0,1.3,0)],[box(1,1,.1),'#54727c',E(-1.3,2,1.22)],[box(1,1,.1),'#54727c',E(1.4,2,1.22)],[cyl(.4,.4,.2).rotateX(Math.PI/2),'#333',E(0,.45,1.1)]]);
const craneG=merge([[box(1,46,1),'#f2b632',E(0,23,0)],[box(34,1,1),'#f2b632',E(9,45,0)],[box(3,2.4,2),'#6f7478',E(-7,44,0)],[box(.15,16,.15),'#333',E(20,37,0)],[box(2.4,2.4,2.4),'#c9402b',E(1.4,43,0)]]);
const treeG=merge([[cyl(.28,.42,2.6,6),'#6d5138',E(0,1.2,0)],[lump(2.1,2),'#3f7d38',E(0,4,0)],[lump(1.5,5),'#579a45',E(.9,5,.5)],[lump(1.4,8),'#33692f',E(-1.2,3.7,-.5)]]);
const autoG=merge([[box(1.7,.7,3.4),'#ffffff',E(0,.65,0)],[box(1.45,.65,1.8),'#dfe8ea',E(0,1.25,-.1)]]),busG=merge([[box(2.3,4,7.4),'#c9402b',E(0,2.4,0)],[box(2.36,.8,6.6),'#24343c',E(0,1.9,0)],[box(2.36,.8,6.8),'#24343c',E(0,3.5,0)]]);
export const DEEP=74,GY=1.6;
/// Builds the surroundings along the far edges of a course (east, and north for inland plots).
export function surround(scene,set,W,LEN,seed,base){
  const R=rng(seed*31+7),r=(a,b)=>a+(b-a)*R(),pick=a=>a[R()*a.length|0],coast=set.k=='coast',sides=[],movers=[];
  const rows=[{len:LEN,m:new T.Matrix4().makeTranslation(W/2,0,LEN/2).multiply(new T.Matrix4().makeRotationY(Math.PI/2)),n:[1,0],at:W/2}];
  if(!coast)rows.push({len:W+DEEP,m:new T.Matrix4().makeTranslation(W/2+DEEP,0,-LEN/2).multiply(new T.Matrix4().makeRotationY(Math.PI)),n:[0,-1],at:LEN/2});
  // In every strip x runs along the edge and z runs away from the course.
  for(const q of rows){const G=new T.Group();G.matrixAutoUpdate=false;G.matrix.copy(q.m);const tall=new T.Group();G.add(tall);scene.add(G);const len=q.len,px=4,cv=document.createElement('canvas');cv.width=len*px;cv.height=DEEP*px;const g=cv.getContext('2d');g.scale(px,px);
    const city=set.k=='city',town=set.k=='town',field=['#7fa34d','#93b25a','#c9b765','#6d9745','#a9b562','#d8c579','#5f8c42'];g.fillStyle=city?'#9aa08f':town?'#7ba353':coast?'#a5ae62':set.k=='hills'?'#8f8a4d':'#83a552';g.fillRect(0,0,len,DEEP);
    if(set.k=='country'||set.k=='hills'||coast||town)for(let x=0;x<len;){const w=r(18,38);for(let z=town||coast?34:13;z<DEEP;){const d=r(15,30);if(set.k!='hills'||R()<.45){g.fillStyle=pick(field);g.fillRect(x,z,w,d);g.strokeStyle='#ffffff22';g.lineWidth=.5;if(R()<.5)for(let s=1;s<w;s+=1.6){g.beginPath();g.moveTo(x+s,z);g.lineTo(x+s,z+d);g.stroke()}g.strokeStyle='#41602f';g.lineWidth=.9;g.strokeRect(x,z,w,d)}z+=d}x+=w}
    const road=(x,z,w,d)=>{g.fillStyle='#d3cdbd';g.fillRect(x-(d>w?1:0),z-(w>=d?1:0),w+(d>w?2:0),d+(w>=d?2:0));g.fillStyle='#595f63';g.fillRect(x,z,w,d);g.fillStyle='#f4efdc';if(w>d)for(let i=x;i<x+w;i+=5)g.fillRect(i,z+d/2-.12,2.4,.24);else for(let i=z;i<z+d;i+=5)g.fillRect(x+w/2-.12,i,.24,2.4)};
    const blocks=[],houses=[],trees=[],barns=[],vans=[],churches=[],cranes=[],hills=[],cross=[];
    if(city||town){for(let x=r(10,20);x<len-6;x+=r(30,46)){road(x,6,5,DEEP-6);cross.push(x)}road(0,30,len,5)}road(0,4,len,6);if(coast)road(len*.45,8,4,22);
    const clear=x=>cross.every(c=>x<c-3.4||x>c+8.4);
    const brick=['#b5694a','#c98d62','#e6dcc4','#d8c9a8','#a65a44','#f0e8d6'],glass=['#8fb0bd','#a9bcc2','#6f8d9c','#d6d4c8','#c2b59b','#7f8f96','#e3dccb'];
    if(city){const core=len*r(.4,.6);for(let x=5;x<len-4;x+=6){if(!clear(x)||!clear(x+3))continue;if(R()<.82)blocks.push([x+3,GY,16,0,6,r(7,12),8,pick(brick)]);else trees.push([x+2,GY,15,r(0,6),r(.8,1.2)]);if(R()<.8)blocks.push([x+3,GY,25,0,6,r(9,17),7,pick(brick)])}
      for(let x=6;x<len-8;x+=r(10,14))for(const z of[43,56,68]){if(!clear(x-3)||!clear(x+3)||R()<.12)continue;const n=Math.exp(-(((x-core)/(len*.17))**2)),h=r(12,24)+n*r(18,54)*(z>50?1:.6),w=r(7,10.5);blocks.push([x,GY,z,0,w,h,r(7,10),pick(glass)]);if(h>34&&R()<.7)blocks.push([x,GY+h,z,0,w*.55,h*.16,w*.55,pick(glass)]);if(h>50)blocks.push([x,GY+h*1.16,z,0,.6,h*.2,.6,'#d9dcdc'])}
      cranes.push([core+r(18,34),GY,50,r(-.6,.6),1],[core-r(24,44),GY,62,r(2.4,3.4),.85]);churches.push([core-r(50,66),GY,24,1.57,1.5])}
    if(town){for(let x=5;x<len-4;x+=7.2)for(const[z,ry]of[[15,Math.PI],[24.5,0],[41,Math.PI],[51,0]])if(clear(x)&&clear(x+3)&&R()<(z<40?.88:.62))houses.push([x+2,GY,z,ry+r(-.05,.05),1.25,1.25,1.25,pick(brick)]);else if(R()<.7)trees.push([x+2,GY,z,r(0,6),r(.8,1.3)]);churches.push([cross[1]+16,GY,64,.6,1.5]);for(let i=0;i<4;i++)blocks.push([len*.5+i*13,GY,64,0,10,r(10,17),8,pick(brick)])}
    if(coast){for(let x=len*.3;x<len*.8;x+=8)for(const[z,ry]of[[16,Math.PI],[27,0]])if(R()<.8)houses.push([x,GY,z,ry+r(-.2,.2),1.3,1.3,1.3,pick(['#fdf6e6','#f7e3c4','#bfd9dc','#f3c9b4','#fdf6e6'])]);churches.push([len*.55,GY,46,.4,1.4]);for(let x=len*.84;x<len-6;x+=8)for(const z of[17,24,31])if(R()<.85)vans.push([x,GY,z,.3,1.1]);barns.push([len*.16,GY,36,.5,1.3])}
    if(set.k=='country'||set.k=='hills')for(let i=0;i<len/70;i++){const x=r(12,len-14),z=r(20,48);barns.push([x,GY,z,r(-.6,.6),1.3]);houses.push([x+13,GY,z+2,r(2.6,3.6),1.4,1.4,1.4,'#efe6d0']);for(let j=0;j<5;j++)trees.push([x+r(-14,20),GY,z+r(7,12),0,r(.9,1.4)])}
    if(set.k=='hills'){for(let x=-6;x<len;x+=r(17,24))hills.push([Math.max(16,Math.min(len-16,x)),GY-4,r(54,62),r(0,6),r(19,27),r(15,31),r(14,18),pick(['#7f8250','#8d7d4a','#767a56','#92884f'])])}
    for(let i=0;i<len*(city?.12:town?.3:.6);i++){const x=r(3,len-3),z=city?r(10.5,11.5):r(12,DEEP-3);if((city||town)&&!clear(x))continue;if(z>28&&z<36&&(city||town))continue;if(houses.concat(barns,vans,churches).some(h=>Math.hypot(h[0]-x,h[2]-z)<6))continue;trees.push([x,GY,z,r(0,6),r(.7,1.25)])}
    const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;tx.flipY=false;
    const pl=new T.PlaneGeometry(len,DEEP).rotateX(-Math.PI/2).translate(len/2,GY,DEEP/2),uv=pl.attributes.uv,po=pl.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,po.getX(i)/len,po.getZ(i)/DEEP);
    const top=new T.Mesh(pl,new T.MeshStandardMaterial({map:tx,roughness:1}));top.receiveShadow=true;const soil=new T.Mesh(box(len,GY-base-.05,DEEP).translate(len/2,(GY+base)/2-.05,DEEP/2),new T.MeshStandardMaterial({color:0x7a5533,roughness:1}));G.add(top,soil);
    const put=(geo,mat,l,to=tall)=>l.length&&to.add(instances(geo,mat,l));put(unit,blockMat,blocks);put(houseG,paint,houses);put(treeG,paint,trees);put(barnG,paint,barns);put(vanG,paint,vans);put(churchG,paint,churches);put(craneG,paint,cranes);
    if(hills.length){const hg=lump(1,4,3,1);put(hg,new T.MeshStandardMaterial({roughness:1}),hills)}
    const nc=city?16:town?9:4,cars=instances(autoG,paint,Array.from({length:nc},(_,i)=>[0,GY,0,0,1.25,1.25,1.25,pick(['#2b5d78','#f2ede0','#a93a2a','#3b4652','#4f7a5a','#d9b45a'])]));G.add(cars);const bus=instances(busG,paint,[[0,GY,0,0,1.15]]);if(city||town)G.add(bus);
    const v=Array.from({length:nc},(_,i)=>({x:r(0,len),d:i%2?1:-1,z:(city||town)&&i%3==2?30:4,s:r(9,15)}));
    movers.push(t=>{v.forEach((c,i)=>{const x=((c.x+c.d*c.s*t)%len+len)%len;cars.setMatrixAt(i,tm.compose(tv.set(x,GY,c.z+(c.z==4?3:2.5)+c.d*1.4),tq.setFromEuler(te.set(0,c.d*1.57,0)),ts.set(1.25,1.25,1.25)))});cars.instanceMatrix.needsUpdate=true;bus.setMatrixAt(0,tm.compose(tv.set((t*8)%len,GY,8.5),tq.setFromEuler(te.set(0,1.57,0)),ts.set(1.1,1.1,1.1)));bus.instanceMatrix.needsUpdate=true});
    sides.push({q,tall})}
  return{coast,animate:t=>movers.forEach(f=>f(t)),look(x,z){for(const{q,tall}of sides)tall.visible=(q.n[0]*x+q.n[1]*z)<q.at+4}}}
