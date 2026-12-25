// Everything you can see: terrain, sea, plinth, plants, buildings, people, light.
import * as T from 'three';
import * as L from './land.js';
import{surround,DEEP}from'./kit.js';
import{W,L as LEN,NX,NZ,H,M,C,at,cup,plants,rng,fbm}from'./land.js';
const V=T.Vector3,Col=T.Color;
// The four kinds of land: grass colours, tuft hue, shrub.
const v3=h=>{const c=new Col(h).convertLinearToSRGB();return new V(c.r,c.g,c.b)};
export const LOOK={links:['#7c9a45','#b9b562','#6b8740',.145,'gorse','#a07b4e','#d3b27c'],heath:['#6f8d42','#9c9a55','#7a6a5c',.13,'heather','#8a6a46','#c39d68'],park:['#4f9240','#6fab4b','#3f7e3c',.27,'rhodo','#7d6344','#a98a5c'],moor:['#8b9048','#a98c4c','#8a6a3e',.11,'bracken','#6f6a64','#96908a']};
export const U={t:{value:0},brush:{value:new T.Vector3(0,0,0)},mask:{value:null},hgt:{value:null},sun:{value:new V(0,1,0)},sunC:{value:new Col()},skyC:{value:new Col()},fogC:{value:new Col()},fogD:{value:.002},top:{value:new Col()},sway:{value:1},cupU:{value:new T.Vector2()},r1:{value:new V()},r2:{value:new V()},r3:{value:new V()},k1:{value:new V()},k2:{value:new V()},cond:{value:.85}};
const noise=`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.)*.3+vn(p*4.7)*.15;}`;
const hook=(mat,uni,vh,vb,fh='',fc='')=>{const key=vb+fh+fc;mat.customProgramCacheKey=()=>key;mat.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader=vh+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vb);if(fh)s.fragmentShader=fh+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fc)};return mat};
export{T};
// Builds the whole model for the land that is currently set up.
export function makeWorld(name,site={k:'coast'},seed=1){
const look=LOOK[L.kind];U.r1.value.copy(v3(look[0]));U.r2.value.copy(v3(look[1]));U.r3.value.copy(v3(look[2]));U.k1.value.copy(v3(look[5]));U.k2.value.copy(v3(look[6]));
const scene=new T.Scene();
scene.fog=new T.FogExp2(0xffffff,.002);
// ---------- geometry helpers: coloured primitives merged into one mesh
const E=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(sx,sy,sz));
function merge(parts){const P=[],N=[],K=[];for(let[g,c,mt]of parts){g=g.index?g.toNonIndexed():g.clone();if(mt)g.applyMatrix4(mt);const k=new Col(c),n=g.attributes.position.count;P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<n;i++)K.push(k.r,k.g,k.b)}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('color',new T.Float32BufferAttribute(K,3));return o}
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,n=10)=>new T.CylinderGeometry(a,b,h,n),sph=(r,a=10,b=7)=>new T.SphereGeometry(r,a,b),ico=(r,d=1)=>new T.IcosahedronGeometry(r,d);
const put=(g,mat=paint,shadow=true)=>{const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=shadow;scene.add(o);return o};
function lump(r,seed,d=1,sq=.8){const g=ico(r,d),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.82+.42*fbm(x*1.3+seed,z*1.3+y*1.1+seed);p.setXYZ(i,x*k,y*k*sq,z*k)}g.computeVertexNormals();return g}
// ---------- terrain
const tg=new T.BufferGeometry(),tp=new Float32Array(NX*NZ*3),tn=new Float32Array(NX*NZ*3),ti=new Uint32Array((NX-1)*(NZ-1)*6);
{let q=0;for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i;ti.set([a,a+NX,a+1,a+1,a+NX,a+NX+1],q);q+=6}}
tg.setAttribute('position',new T.BufferAttribute(tp,3).setUsage(T.DynamicDrawUsage));tg.setAttribute('normal',new T.BufferAttribute(tn,3).setUsage(T.DynamicDrawUsage));tg.setIndex(new T.BufferAttribute(ti,1));tg.boundingSphere=new T.Sphere(new V(),420);
const mask=U.mask.value=new T.DataTexture(M,NX,NZ);mask.magFilter=mask.minFilter=T.LinearFilter;
const hf=new Uint16Array(NX*NZ),hgt=U.hgt.value=new T.DataTexture(hf,NX,NZ,T.RedFormat,T.HalfFloatType);hgt.magFilter=hgt.minFilter=T.LinearFilter;
const uvw=`vec2 uvw(vec2 p){return ((p+vec2(${W/2}.,${LEN/2}.))/${C}.+.5)/vec2(${NX}.,${NZ}.);}`;
const terrain=put(tg,hook(new T.MeshStandardMaterial({roughness:.95}),U,'varying vec3 vP;varying vec3 vNw;','vP=position;vNw=normal;',
`varying vec3 vP;varying vec3 vNw;uniform sampler2D mask;uniform vec3 brush,r1,r2,r3,k1,k2;uniform vec2 cupU;uniform float t,cond;${noise}${uvw}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}`,
`vec2 p=vP.xz;float n=fb(p*.22),f=vn(p*5.),ff=vn(p*13.);vec4 m=texture2D(mask,uvw(p))+(vn(p*1.7)-.5)*.10;
vec3 c=mix(lin(r1),lin(r2),smoothstep(.36,.74,n));c=mix(c,lin(r3),smoothstep(.55,.75,fb(p*.11+8.))*.7);c*=.80+.24*f+.18*ff;
float steep=smoothstep(.66,.5,vNw.y);
float strat=.5+.5*sin(vP.y*5.+fb(p*.8)*5.);c=mix(c,mix(lin(k1),lin(k2),strat)*(.8+.3*f),steep*(1.-smoothstep(.3,.5,m.b)));
vec3 sand=lin(vec3(.95,.86,.63))*(.93+.09*ff);
float bch=smoothstep(.95+n*.5,.6+n*.3,vP.y);c=mix(c,sand,bch);
float cut=smoothstep(.22,.32,m.r);c=mix(c,lin(vec3(.47,.64,.27))*(.88+.18*f),cut*(1.-bch));
float st=smoothstep(-.12,.12,sin(p.x*.62+p.y*.62));vec3 fw=mix(lin(vec3(.40,.67,.24)),lin(vec3(.52,.77,.30)),st)*(.95+.08*ff);
float F=smoothstep(.46,.54,m.r);c=mix(c,fw,F*(1.-bch));
float gs=smoothstep(-.2,.2,sin(p.x*2.6))*.5+smoothstep(-.2,.2,sin(p.y*2.6))*.5;vec3 gr=mix(lin(vec3(.55,.86,.38)),lin(vec3(.66,.92,.46)),gs)*(.98+.04*ff);
c=mix(c,lin(vec3(.45,.66,.28)),smoothstep(.36,.42,m.g)*(1.-bch));c=mix(c,gr,smoothstep(.47,.53,m.g)*(1.-bch));
c=mix(c,mix(lin(vec3(.58,.80,.38)),lin(vec3(.66,.86,.45)),step(0.,sin(p.y*3.4))),smoothstep(.5,.6,m.a));c=mix(c,lin(vec3(.86,.78,.60))*(.86+.2*ff),smoothstep(.2,.26,m.a)*(1.-smoothstep(.36,.42,m.a)));
float S=smoothstep(.47,.53,m.b);c=mix(c,lin(vec3(.33,.38,.16)),smoothstep(.30,.42,m.b)*(1.-S)*.85);
float rake=.5+.5*sin((p.x*.7+p.y+fb(p*.5)*3.)*9.);c=mix(c,sand*(.93+.09*rake),S);
c*=mix(1.,.62,smoothstep(.32,.05,vP.y));c=mix(c,lin(vec3(.10,.34,.38)),smoothstep(.1,-2.6,vP.y)*.8);
float worn=(1.-cond)*smoothstep(.35,.75,fb(p*.35+4.))*max(F,smoothstep(.47,.53,m.g))*(1.-bch);c=mix(c,lin(vec3(.74,.66,.40)),clamp(worn*1.7,0.,.8));float dC=distance(p,cupU);c=mix(c,vec3(.01),smoothstep(.55,.46,dC));
if(brush.z>0.){float r=distance(p,brush.xy);c=mix(c,vec3(1.,.9,.5),smoothstep(.35,.0,abs(r-brush.z))*.85+(r<brush.z?.10:0.));}
diffuseColor.rgb=c;`));
// ---------- cut sides of the model
const edge=[];for(let i=0;i<NX;i++)edge.push([i,NZ-1,0,1]);for(let j=NZ-1;j>=0;j--)edge.push([NX-1,j,1,0]);for(let i=NX-1;i>=0;i--)edge.push([i,0,0,-1]);for(let j=0;j<NZ;j++)edge.push([0,j,-1,0]);
function wall(){const g=new T.BufferGeometry(),n=edge.length,p=new Float32Array(n*6),no=new Float32Array(n*6),d=new Float32Array(n*2),ix=[];edge.forEach(([i,j,a,b],k)=>{for(const o of[0,3]){p[k*6+o]=-W/2+i*C;p[k*6+o+2]=-LEN/2+j*C;no[k*6+o]=a;no[k*6+o+2]=b}if(k<n-1&&edge[k+1][2]==a&&edge[k+1][3]==b)ix.push(k*2,k*2+1,k*2+2,k*2+2,k*2+1,k*2+3)});g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(no,3));g.setAttribute('dep',new T.BufferAttribute(d,1));g.setIndex(ix);return g}
const side=wall(),wet=wall(),BASE=-7;
put(side,hook(new T.MeshStandardMaterial({roughness:1}),U,'attribute float dep;varying float vD;varying vec3 vP;','vD=dep;vP=position;',`varying float vD;varying vec3 vP;${noise}`,
`float q=vD+fb(vec2(vP.x+vP.z,1.)*.16)*1.6-.6,g1=vn(vec2(vP.x+vP.z,vP.y)*3.),y=vP.y+fb(vec2(vP.x+vP.z,4.)*.12)*2.4;vec3 c=vec3(.10,.055,.03);
c=mix(c,vec3(.50,.33,.16),smoothstep(1.,1.2,q));c=mix(c,vec3(.62,.46,.26),smoothstep(-.2,.0,-y-.4));c=mix(c,vec3(.36,.19,.11),smoothstep(.0,.15,-y-2.6));c=mix(c,vec3(.22,.20,.19),smoothstep(.0,.15,-y-4.6));
c=mix(c,vec3(.22,.32,.08),smoothstep(.34,.22,vD)*step(0.,vP.y));diffuseColor.rgb=c*(.78+.4*g1);`));
const wetM=new T.MeshStandardMaterial({color:0x2f8a96,roughness:.15,transparent:true,opacity:.72});put(wet,wetM,false);
{const R=rng(3),b=[];for(let i=0;i<40;i++){const f=R()<.5;b.push([sph(.5),'#f4f1e6',f?E((R()-.5)*(W-8),-1.6-R()*4,LEN/2+.03):E(W/2*(R()<.5?1:-1),-1.6-R()*4,(R()-.5)*(LEN-20))])}put(merge(b))} // lost balls in the soil
// ---------- plinth with brass plate
const XE=DEEP,ZN=site.k=='coast'?0:DEEP;put(box(W+8+XE,6.4,LEN+8+ZN).translate(XE/2,BASE-3.2,-ZN/2),new T.MeshStandardMaterial({color:0x4a2616,roughness:.45}));
put(box(W+3+XE,.5,LEN+3+ZN).translate(XE/2,BASE+.05,-ZN/2),new T.MeshStandardMaterial({color:0x6b3a20,roughness:.4}));
{const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,1024,128);q.addColorStop(0,'#e9c56c');q.addColorStop(.5,'#fbe7a4');q.addColorStop(1,'#cf9f43');g.fillStyle=q;g.fillRect(0,0,1024,128);g.fillStyle='#4a2f10';g.textAlign='center';g.font='700 60px Cabin,"Gill Sans",sans-serif';g.fillText(name.toUpperCase(),512,62);g.font='500 32px Cabin,"Gill Sans",sans-serif';g.fillText('Est. this morning. Please do not feed the golfers.',512,104);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;x.anisotropy=8;const mt=new T.MeshStandardMaterial({map:x,roughness:.5,metalness:.15});
 put(new T.PlaneGeometry(46,5.4).translate(0,BASE-3.2,LEN/2+4.06),mt,false);const s=new T.Mesh(new T.PlaneGeometry(46,5.4),mt);s.rotation.y=-Math.PI/2;s.position.set(-W/2-4.06,BASE-3.2,0);scene.add(s)}
const floor=new T.Mesh(new T.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.24,fog:false}));floor.position.y=BASE-6.4;floor.receiveShadow=true;scene.add(floor);
// ---------- sea, with depth colour, foam and glitter
const sea=new T.Mesh(new T.PlaneGeometry(W,LEN,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:U,transparent:true,vertexShader:'varying vec3 vP;varying float vZ;void main(){vP=position;vec4 e=modelViewMatrix*vec4(position,1.);vZ=-e.z;gl_Position=projectionMatrix*e;}',fragmentShader:`varying vec3 vP;varying float vZ;uniform float t,fogD;uniform sampler2D hgt;uniform vec3 sun,sunC,skyC,fogC;${noise}${uvw}
void main(){vec2 p=vP.xz;float d=-texture2D(hgt,uvw(p)).r;if(d<-.12)discard;
vec2 w=vec2(fb(p*.55+t*vec2(.22,.1))-fb(p*.55+vec2(.35,0)+t*vec2(.22,.1)),fb(p*.55+t*vec2(.22,.1))-fb(p*.55+vec2(0,.35)+t*vec2(.22,.1)));
vec3 n=normalize(vec3(w.x*2.2,1.,w.y*2.2)),v=normalize(cameraPosition-vP);float fr=pow(1.-max(dot(n,v),0.),3.);
vec3 c=mix(vec3(.16,.58,.56),vec3(.015,.17,.26),smoothstep(0.,3.2,d+(vn(p*.2)-.5)));c*=sunC*.42+skyC*.5;c=mix(c,skyC,fr*.55);
c+=sunC*pow(max(dot(reflect(-sun,n),v),0.),90.)*.9;
float run=sin(d*5.2-t*1.1+fb(p*.3)*7.);float fo=smoothstep(.72,.95,run)*smoothstep(1.7,.2,d)*smoothstep(.35,.6,fb(p*1.6+t*.12));fo=max(fo,smoothstep(.34,.06,d+(vn(p*2.+t*.3)-.5)*.22));
c=mix(c,(sunC*.36+skyC*.5),fo*.9);float a=mix(.5,.94,smoothstep(0.,1.9,d));a=max(a,fo*.9);
c=mix(c,fogC,1.-exp(-fogD*fogD*vZ*vZ));gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sea.position.y=.02;sea.renderOrder=1;scene.add(sea);
// ---------- backdrop
const dome=new T.Mesh(new T.SphereGeometry(2600,32,20),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vP;uniform vec3 top,fogC,sun,sunC;void main(){vec3 d=normalize(vP);vec3 c=mix(fogC,top,smoothstep(-.05,.6,d.y));c+=sunC*.09*pow(max(dot(d,sun),0.),6.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}));dome.renderOrder=-1;dome.frustumCulled=false;scene.add(dome);
// ---------- plants
const swayV='float w=max(position.y,0.);vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);transformed.x+=sin(t*1.9+ip.x*.35+ip.z*.22)*w*w*SW*sway;',sw=(mt,k)=>hook(mt,U,'uniform float t,sway;',swayV.replace('SW',k));
const inst=(g,mt,n,cast=true)=>{const o=new T.InstancedMesh(g,mt,n);o.count=0;o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o};
const PAL={trunk:'#8a5a3c',p1:'#2f5a3a',p2:'#3f7046',p3:'#55864e'};
const pineG=merge([[cyl(.14,.3,4.6,7),PAL.trunk,E(.12,2.2,0,0,0,-.06)],[cyl(.08,.12,1.8,5),PAL.trunk,E(.7,3.5,.1,0,0,-.95)],[lump(1.55,1),PAL.p2,E(.2,5.3,0,0,0,0,1.15,.62,1.1)],[lump(1.1,4),PAL.p3,E(.1,6.25,-.1,0,0,0,1.1,.6,1)],[lump(1.05,7),PAL.p1,E(1.35,4.4,.25,0,0,0,1.05,.55,1)],[lump(.95,9),PAL.p1,E(-1.1,4.5,-.2,0,0,0,1.1,.55,1)]]);
const gp=[[lump(1.05,2),'#4b6a2c',E(0,.45,0)],[lump(.75,5),'#5a7a32',E(.8,.35,.3)],[lump(.7,8),'#43612a',E(-.6,.3,.5)]];{const R=rng(8);for(let i=0;i<46;i++){const a=R()*6.3,e=R()*1.3+.1,c=i%5<3?[0,.45,0,1.02]:i%5<4?[.8,.35,.3,.74]:[-.6,.3,.5,.7];gp.push([ico(.13+R()*.06,0),R()<.7?'#ffd02e':'#f6b51c',E(c[0]+Math.cos(a)*Math.cos(e)*c[3],c[1]+Math.sin(e)*c[3]*.8,c[2]+Math.sin(a)*Math.cos(e)*c[3])])}}
const oakG=merge([[cyl(.28,.42,2.6,7),'#6d5138',E(0,1.2,0)],[lump(2.1,2),'#3f7d38',E(0,4,0,0,0,0,1,.95,1)],[lump(1.5,5),'#579a45',E(.9,5,.5)],[lump(1.4,8),'#33692f',E(-1.2,3.7,-.5)],[lump(1.3,11),'#4b8c3e',E(-.3,4.6,1.3)]]);
const shrub={gorse:null,heather:['#6b5a49','#b565b8','#8d4f9e'],rhodo:['#2f6234','#e56a9d','#c94a80'],bracken:['#7a5a2c','#c8742c','#a4562a']}[look[4]];if(shrub){gp.length=0;const R=rng(8);gp.push([lump(1,2),shrub[0],E(0,.32,0,0,0,0,1.15,.6,1.1)],[lump(.75,5),shrub[0],E(.95,.25,.3,0,0,0,1,.6,1)]);for(let i=0;i<54;i++){const a=R()*6.3,e=R()*1.3+.1,b=i%5<3;gp.push([ico(.15+R()*.08,0),R()<.6?shrub[1]:shrub[2],E((b?0:.95)+Math.cos(a)*Math.cos(e)*(b?1.05:.75),(b?.3:.22)+Math.sin(e)*(b?.62:.45),(b?0:.3)+Math.sin(a)*Math.cos(e)*(b?1.02:.75))])}}
const oaks=inst(oakG,sw(new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),'.0012'),900),pines=inst(pineG,sw(new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),'.0016'),900),gorse=inst(merge(gp),paint,1100);
const tuft=(()=>{const p=[],n=[];const R=rng(4);for(let i=0;i<6;i++){const a=i*1.05+R()*.5,l=.55+R()*.5,x=Math.cos(a),z=Math.sin(a),b=.07;p.push(-z*b,0,x*b,z*b,0,-x*b,x*.42,l,z*.42);for(let q=0;q<3;q++)n.push(x*.3,1,z*.3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g})();
const NG=6500,grass=inst(tuft,sw(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}),'.16'),NG,false),thrift=inst(merge([[ico(.17,0),'#f08cab',E(0,.42,0)],[ico(.13,0),'#e2688f',E(.25,.33,.1)],[ico(.13,0),'#f7b3c6',E(-.12,.3,.22)],[ico(.2,0),'#5d7d3a',E(.05,.08,.08,0,0,0,1.4,.7,1.4)]]),paint,420,false);
let spots=[],focus=null;
function sow(f){focus=f;const R=rng(21),o=[],w=f?f.w:W-1,l=f?f.l:LEN-1;for(let q=0;q<60000&&o.length<NG;q++){const x=(f?f.x:0)+(R()-.5)*w,z=(f?f.z:0)+(R()-.5)*l;if(Math.abs(x)<W/2-.6&&Math.abs(z)<LEN/2-.6&&fbm(x*.13,z*.13)+R()*.3>.5)o.push([x,z,R()*6.3,(f?.65:1)+R()*.85,R()])}spots=o;dressGrass()}
const mt4=new T.Matrix4(),q4=new T.Quaternion(),e4=new T.Euler(),v4=new V(),s4=new V(),c4=new Col(),set=(o,i,x,y,z,r,s)=>{q4.setFromEuler(e4.set(0,r,0));o.setMatrixAt(i,mt4.compose(v4.set(x,y,z),q4,s4.set(s,s,s)))};
function dressPlants(){let a=0,b=0,c=0;for(const p of plants){const y=at(p.x,p.z)-.08;if(p.k=='pine')a<900&&set(pines,a++,p.x,y,p.z,p.r,p.s);else if(p.k=='oak')c<900&&set(oaks,c++,p.x,y,p.z,p.r,p.s);else b<1100&&set(gorse,b++,p.x,y,p.z,p.r,p.s*.85)}pines.count=a;gorse.count=b;oaks.count=c;for(const o of[pines,gorse,oaks])o.instanceMatrix.needsUpdate=true;L.gather()}
function dressGrass(){let n=0,k=0;for(const[x,z,r,s,c]of spots){const y=at(x,z);if(y<1.25)continue;const i=(Math.round((z+LEN/2)/C)*NX+Math.round((x+W/2)/C))*4;if(M[i]>70||M[i+1]>70||M[i+2]>95||M[i+3]>60)continue;set(grass,n,x,y-.03,z,r,s);grass.setColorAt(n++,c4.setHSL(look[3]-.02+c*.07,.42,.40+c*.22));if(c>.93&&k<420&&look[4]!='bracken')set(thrift,k++,x+.5,y-.05,z,r,s)}grass.count=n;thrift.count=k;grass.instanceMatrix.needsUpdate=thrift.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true}
// ---------- buildings and props that sit on the land
const props=[];const prop=(o,x,z,ry=0,dy=0)=>{o.position.set(x,0,z);o.rotation.y=ry;props.push([o,dy]);return o};
const gable=(w,h,d)=>{const s=new T.Shape([new T.Vector2(-w/2,0),new T.Vector2(w/2,0),new T.Vector2(0,h)]);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,-d/2)};
const win=(x,y,z,r=0)=>[[box(1.05,1.15,.1),'#fffdf4',E(x,y,z,0,r)],[box(.8,.9,.16),'#ffdf92',E(x,y,z,0,r)],[box(.08,.9,.2),'#fffdf4',E(x,y,z,0,r)]];
const cottage=()=>[[box(9,3,5),'#f6f0df',E(0,1.5,0)],[box(9.2,.5,5.2),'#8e8a7c',E(0,.2,0)],[gable(5.9,2.5,10),'#7c3a2b',E(0,2.95,0,0,Math.PI/2)],[box(3.4,3,3),'#f6f0df',E(-1.8,1.5,-3.2)],[gable(4.2,1.9,3.6),'#8a4331',E(-1.8,2.95,-3.3)],[box(.9,2.6,.9),'#a65a3e',E(3,5,.2)],[box(1.1,.3,1.1),'#5b4a3c',E(3,6.3,.2)],[cyl(.2,.25,.6,6),'#c9794f',E(3,6.7,.2)],...win(-3,1.7,2.55),...win(-1,1.7,2.55),...win(3.2,1.7,2.55),...win(-1.8,1.7,-4.75),...win(1.6,1.7,-2.55),...win(3.4,1.7,-2.55),[box(1.1,2,.16),'#1f5a4a',E(1.1,1,2.55)],[box(7,.18,2.6),'#cfc4aa',E(0,.3,3.8)],[cyl(.06,.06,2.2,5),'#fffdf4',E(-3,1.3,4)],[new T.ConeGeometry(1.2,.7,8),'#c9402b',E(-3,2.5,4)],[cyl(.5,.5,.1),'#fffdf4',E(-3,1.1,4)],[cyl(.05,.07,9,5),'#fffdf4',E(5.6,4.5,2)],[box(2,1.1,.06),'#f2b632',E(6.65,8.2,2)]];
const um=(x,z,c='#c9402b')=>[[cyl(.06,.06,2.2,5),'#fffdf4',E(x,1.3,z)],[new T.ConeGeometry(1.2,.7,8),c,E(x,2.5,z)],[cyl(.5,.5,.1),'#fffdf4',E(x,1.1,z)]],moved=(p,m)=>p.map(([g,c,q])=>[g,c,(q?q.clone():new T.Matrix4()).premultiply(m)]);
const CLUB=[
 ()=>[[box(8,2.4,3.4),'#c9cccf',E(0,1.6,0)],[box(8.2,.25,3.6),'#8c9094',E(0,2.9,0)],[box(.9,1.8,.1),'#3b6b8c',E(1.5,1.35,1.75)],...win(-1.8,1.8,1.7),...win(3.1,1.8,1.7),...[-3,0,3].map(x=>[box(.5,.5,3),'#77716a',E(x,.2,0)]),[box(1.6,.3,1),'#8b6544',E(1.5,.3,2.3)],[cyl(.05,.07,6,5),'#fffdf4',E(5,3,1)],[box(1.6,.9,.06),'#f2b632',E(5.8,5.4,1)]],
 cottage,
 ()=>[...cottage(),...moved(cottage().slice(0,3),E(-8.5,0,-1,0,Math.PI/2,0,.95)),[box(5,2.6,3),'#cfe6e4',E(-6.6,1.5,3.6)],[box(5.2,.2,3.2),'#fffdf4',E(-6.6,2.9,3.6)],...[-9,-7.8,-6.6,-5.4,-4.2].map(x=>[box(.12,2.7,3.1),'#fffdf4',E(x,1.5,3.6)]),...um(.5,5),...um(3.6,4.6,'#f2b632')],
 ()=>[[box(20,5,7),'#f3e9d0',E(0,2.5,0)],[box(20.4,.5,7.4),'#8e8a7c',E(0,.2,0)],[gable(8.2,3.2,21),'#4d5560',E(0,5,0,0,Math.PI/2)],[box(6,6.4,9),'#f3e9d0',E(0,3.2,.6)],[gable(7,3,10),'#4d5560',E(0,6.3,.6)],[box(2.6,4,2.6),'#f3e9d0',E(0,9.6,0)],[new T.ConeGeometry(2.4,3,4).rotateY(Math.PI/4),'#3f7d72',E(0,13,0)],[cyl(.85,.85,.2,18).rotateX(Math.PI/2),'#fffdf4',E(0,10.2,1.36)],[box(.1,.6,.1),'#222',E(0,10.45,1.5)],[box(.45,.1,.1),'#222',E(.2,10.2,1.5)],...[-2.4,-.8,.8,2.4].map(x=>[cyl(.25,.28,3.6,10),'#fffdf4',E(x,1.8,6)]),[box(6.4,.5,1.8),'#fffdf4',E(0,3.8,5.6)],[box(1.6,2.6,.2),'#1f5a4a',E(0,1.3,5.15)],...[-8.5,-6.7,-4.9,4.9,6.7,8.5].flatMap(x=>[...win(x,1.7,3.55),...win(x,3.9,3.55)]),[box(.9,3,.9),'#a65a3e',E(-7,7.6,0)],[box(.9,3,.9),'#a65a3e',E(7,7.6,0)],[box(22,.2,5),'#cfc4aa',E(0,.3,6)],...um(-8,7),...um(-5,7.4,'#f2b632'),...um(5,7.4,'#f2b632'),...um(8,7),[cyl(.06,.09,13,5),'#fffdf4',E(12.5,6.5,2)],[box(2.6,1.5,.06),'#f2b632',E(13.8,12.2,2)]]];
const big=o=>(o.scale.setScalar(1.75),o);const clubM=big(prop(put(new T.BufferGeometry()),L.house.x-1,L.house.z-4,-.55,-.2)),shopM=big(prop(put(new T.BufferGeometry()),L.house.x+15,L.house.z+6,-.5,-.15)),rangeM=big(prop(put(new T.BufferGeometry()),L.house.x-4,L.house.z+25,Math.PI,-.15));
function fit(f){clubM.geometry.dispose();clubM.geometry=merge(CLUB[f.club]());shopM.visible=f.shop>0;rangeM.visible=f.range>0;
 shopM.geometry=merge([[box(5,2.6,3.4),f.shop>1?'#1f5a4a':'#b98b5c',E(0,1.4,0)],[gable(4.4,1.6,5.6),'#4d5560',E(0,2.7,0,0,Math.PI/2)],...win(-1.3,1.6,1.7),...(f.shop>1?[...win(1.6,1.6,1.7),[box(5,.12,1.4),'#c9402b',E(0,2.5,2.3,.25)],[box(3,.7,.1),'#f2b632',E(0,3.4,1.9)]]:[]),[box(.9,1.9,.12),'#3c2f28',E(.2,1,1.75)]]);
 rangeM.geometry=merge([[box(13,.25,3),'#7f9a56',E(0,.2,0)],[box(13.4,.2,3.4),'#6e4a30',E(0,3.1,0)],[box(13,2.8,.15),'#8b6544',E(0,1.6,1.5)],...[-6.4,-3.9,-1.3,1.3,3.9,6.4].map(x=>[box(.15,2.8,2.8),'#8b6544',E(x,1.6,.1)]),...[-5,-2.6,0,2.6,5].map(x=>[sph(.22),'#fffdf4',E(x,.45,-.9)])]);
 for(const o of[clubM,shopM,rangeM])o.position.y=at(o.position.x,o.position.z)-.2}
const carG=merge([[box(1.7,.7,3.4),'#ffffff',E(0,.65,0)],[box(1.45,.65,1.8),'#ffffff',E(0,1.25,-.1)],...[[-.8,1],[.8,1],[-.8,-1],[.8,-1]].map(([x,z])=>[cyl(.36,.36,.25,10).rotateZ(Math.PI/2),'#23282b',E(x,.36,z)])]),carsM=inst(carG,paint,24);
function cars(n){n=Math.min(24,n);carsM.count=n;for(let i=0;i<n;i++){const x=L.house.x-17+(i%12)*3,z=L.house.z+(i<12?10:16);set(carsM,i,x,at(x,z),z,0,1.35);carsM.setColorAt(i,c4.set(['#2b5d78','#e8e4d8','#a93a2a','#3b4652','#4f7a5a','#d9b45a'][i%6]))}carsM.instanceMatrix.needsUpdate=true;if(carsM.instanceColor)carsM.instanceColor.needsUpdate=true}
const around=surround(scene,site,W,LEN,seed,BASE);
const lamp=[];const lh=new T.Group();lh.add(put(merge([[lump(3.4,3),'#77716a',E(0,-.8,0,0,0,0,1.1,.6,1.1)],...[0,1,2,3,4].map(i=>[cyl(1.5-i*.16-.16,1.5-i*.16,2.2,16),i%2?'#c9402b':'#fffdf4',E(0,1.8+i*2.2,0)]),[cyl(1.2,1.2,.25,16),'#2a3a3f',E(0,12,0)],[new T.ConeGeometry(1,1.1,14),'#c9402b',E(0,14.2,0)],[box(1.8,1.6,1.6),'#fffdf4',E(2,1,0)]])));
const glow=new T.Mesh(cyl(.62,.62,1.3,12),new T.MeshBasicMaterial({color:0xfff0b0}));glow.position.y=12.9;lh.add(glow);
const bm=new T.MeshBasicMaterial({vertexColors:true,color:0xfff2c0,transparent:true,opacity:.0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}),beam=new T.Mesh(new T.ConeGeometry(4,46,20,8,true).rotateX(-Math.PI/2).translate(0,12.9,23),bm);{const p=beam.geometry.attributes.position,k=[];for(let i=0;i<p.count;i++){const v=(1-L.cl(p.getZ(i)/46))**1.5;k.push(v,v,v)}beam.geometry.setAttribute('color',new T.Float32BufferAttribute(k,3))}lh.add(beam);lh.position.set(-W/2+9,-.6,-LEN/2+9);lh.scale.setScalar(2.1);lh.visible=!!L.LANDS[L.kind].sea;scene.add(lh);
if(!L.LANDS[L.kind].sea){const x=L.spare?L.spare.x-15:-W/2+6,z=L.spare?L.spare.z+20:-LEN/2+7;prop(put(merge([[box(4.4,3.6,8),'#b3aa98',E(0,1.8,0)],[gable(5,2.6,8.6),'#5b5f66',E(0,3.6,0)],[box(3,7,3),'#a79e8c',E(0,3.5,-5)],[new T.ConeGeometry(2.1,6,4).rotateY(Math.PI/4),'#5b5f66',E(0,10,-5)],[box(1,1.8,.1),'#5b4030',E(0,1,4.05)],...win(2.2,2,1,Math.PI/2),...win(2.2,2,-2,Math.PI/2),...[[4,1],[5,3],[4.4,-2],[5.6,0]].map(([a,b])=>[box(.7,1,.2),'#8e8a7c',E(a,.5,b)])])),x,z,.3,-.3).scale.setScalar(1.7)}
// commentary box on stilts beside the green
prop(put(merge([...[[-1.1,-1],[1.1,-1],[-1.1,1],[1.1,1]].map(([x,z])=>[cyl(.1,.12,4.4,6),'#7b563a',E(x,2,z)]),[box(.12,.12,2.2),'#7b563a',E(-1.1,2,0,.7)],[box(.12,.12,2.2),'#7b563a',E(1.1,2,0,-.7)],[box(3,.25,2.8),'#8b6544',E(0,4.2,0)],[box(3,1.1,.15),'#1f5a4a',E(0,4.8,1.3)],[box(.15,1.1,2.7),'#1f5a4a',E(-1.42,4.8,0)],[box(.15,1.1,2.7),'#1f5a4a',E(1.42,4.8,0)],[box(3,2.6,.15),'#1f5a4a',E(0,5.6,-1.3)],[box(1.6,.5,.06),'#fffdf4',E(0,4.8,1.4)],...[-3,-2,-1,0,1,2,3].map(i=>[box(.5,.12,3.6),i%2?'#fffdf4':'#c9402b',E(i*.5,7.1,.2,.13)]),[cyl(.05,.05,1.9,5),'#fffdf4',E(-1.4,6.3,1.3)],[cyl(.05,.05,1.9,5),'#fffdf4',E(1.4,6.3,1.3)],[new T.CapsuleGeometry(.5,.5,3,9),'#4f5a34',E(0,5.2,.3)],[sph(.42),'#f1c3a0',E(0,6.15,.35)],[cyl(.46,.5,.2,12),'#7a6248',E(0,6.42,.4)],[box(.35,.09,.12),'#fff',E(0,6.03,.75)],[sph(.14),'#2a3a3f',E(.43,6.15,.35)],[sph(.14),'#2a3a3f',E(-.43,6.15,.35)]])),L.holes.at(-1).cup.x+13,L.holes.at(-1).cup.z,-1.57,-.2).scale.setScalar(1.5);
const poleG=merge([[cyl(.09,.1,7.6,6),'#fffdf4',E(0,3.7,0)]]),clothG=new T.PlaneGeometry(3.2,1.9,10,3).translate(1.6,6.5,0),cl0=clothG.attributes.position.array.slice(),clothM=new T.MeshStandardMaterial({color:0xf2b632,emissive:0x8a5a08,side:T.DoubleSide,roughness:.8});
const marks=[];for(const h of L.holes){const f=new T.Group();f.add(put(poleG),put(clothG,clothM));scene.add(f);prop(f,h.cup.x,h.cup.z);const d=[sph(.32),'#c9402b'];marks.push([f]);marks.at(-1)[1]=prop(put(merge([[...d,E(-2.1,.2,0)],[...d,E(2.1,.2,0)]])),h.tee.x,h.tee.z-h.up)}
// ---------- people and animals
const bodyG=merge([[cyl(.26,.3,.95,8),'#3b4652',E(-.2,.5,0)],[cyl(.26,.3,.95,8),'#3b4652',E(.2,.5,0)],[box(.34,.2,.6),'#fffdf4',E(-.2,.1,.08)],[box(.34,.2,.6),'#fffdf4',E(.2,.1,.08)],[sph(.42),'#f1c3a0',E(0,2.38,0)],[cyl(.44,.48,.22,12),'#6e5a44',E(0,2.68,.03)],[cyl(.3,.34,.06,10),'#6e5a44',E(0,2.6,.36,.15)]]),topG=merge([[new T.CapsuleGeometry(.52,.55,4,10),'#ffffff',E(0,1.45,0)],[new T.CapsuleGeometry(.15,.6,3,6),'#ffffff',E(-.58,1.4,.1,0,0,-.25)],[new T.CapsuleGeometry(.15,.6,3,6),'#ffffff',E(.58,1.4,.1,0,0,.25)]]);
const NC=240,crowdB=inst(bodyG,paint,NC),crowdT=inst(topG,paint,NC),bag=inst(merge([[cyl(.24,.2,1.3,8),'#2b5d78',E(-.55,1.5,-.35,0,0,.25)],[sph(.14),'#c9402b',E(-.75,2.25,-.35)],[sph(.12),'#f2b632',E(-.6,2.3,-.45)]]),paint,NC),jump=['#c9402b','#f2b632','#2b7a8f','#fffdf4','#e58aa5','#4c8b52','#5b4b8a','#ef7f35'];
// Draws every golfer: [{x,z,r (heading),j (jumper),bob}]
function people(list,s){const n=Math.min(NC,list.length);for(let i=0;i<n;i++){const p=list[i],y=at(p.x,p.z)+(p.bob||0);for(const o of[crowdB,crowdT,bag])set(o,i,p.x,y,p.z,p.r,s);crowdT.setColorAt(i,c4.set(jump[p.j%8]))}for(const o of[crowdB,crowdT,bag]){o.count=n;o.instanceMatrix.needsUpdate=true}if(crowdT.instanceColor)crowdT.instanceColor.needsUpdate=true}
const sheepG=merge([[lump(.95,3,2,.85),'#f7f2e4',E(0,1.15,0,0,0,0,1,.9,1.35)],[sph(.36),'#38332f',E(0,1.45,1.35,0,0,0,.85,.9,1.2)],...[[-.4,.6],[.4,.6],[-.4,-.6],[.4,-.6]].map(([x,z])=>[cyl(.1,.1,.7,5),'#38332f',E(x,.35,z)]),[box(.5,.12,.15),'#38332f',E(0,1.6,1.2)]]);
const flock=[];{const R=rng(31);for(let q=0;q<4000&&flock.length<14;q++){const x=(R()-.5)*(W-12),z=(R()-.5)*(LEN-12);if(L.surf(x,z)!='rough'||L.m(x,z,0)>.05||Math.abs(x-L.house.x)<18&&Math.abs(z-L.house.z)<16)continue;const o=put(sheepG);o.scale.setScalar(R()<.3?.75:1.05);flock.push({o,x,z,a:R()*6,h:R()*4,g:0,hx:x,hz:z})}}
const birdG=()=>{const g=new T.Group();g.add(put(merge([[new T.CapsuleGeometry(.2,.7,3,7),'#fffdf4',E(0,0,0,Math.PI/2)],[new T.ConeGeometry(.08,.25,5),'#f2a532',E(0,0,.65,Math.PI/2)]])));for(const s of[-1,1]){const w=put(merge([[box(1.25,.05,.42),'#e8ebe8',E(s*.62,0,0)],[box(.4,.055,.34),'#3b4652',E(s*1.35,0,-.04)]]));w.name='w'+s;g.add(w)}scene.add(g);return g},gulls=[0,1,2,3,4].map(i=>({g:birdG(),a:i*1.4,r:11+i*3,y:17+i*1.6,c:[-W/2+20+i*9,-LEN*.3+i*LEN*.15]}));
const boat=put(merge([[(()=>{const g=new T.CapsuleGeometry(.75,2.4,4,10);g.rotateX(Math.PI/2);g.scale(1,.7,1);return g})(),'#2b5d78',E(0,.15,0)],[box(1.1,.12,2.8),'#c79a63',E(0,.6,0)],[cyl(.06,.08,5.4,6),'#7b563a',E(0,3,.3)],[(()=>{const s=new T.Shape([new T.Vector2(0,0),new T.Vector2(2.1,0),new T.Vector2(0,4.3)]);return new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}).rotateY(Math.PI/2)})(),'#c9402b',E(0,1.1,.2)],[(()=>{const s=new T.Shape([new T.Vector2(0,0),new T.Vector2(-1.3,0),new T.Vector2(0,3.4)]);return new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}).rotateY(Math.PI/2)})(),'#fffdf4',E(0,1.1,.45)]]));
// ---------- balls and flight trails
const bal=new T.MeshStandardMaterial({color:0xffffff,roughness:.35,emissive:0x555555});
const field=new T.InstancedMesh(sph(.5,8,6),new T.MeshStandardMaterial({roughness:.4}),300);field.frustumCulled=false;field.castShadow=true;field.count=0;scene.add(field);
const dots=new T.InstancedMesh(ico(1,0),new T.MeshBasicMaterial({fog:false}),9000);dots.frustumCulled=false;dots.count=0;scene.add(dots);
function dot(x,y,z,s,c){const i=dots.count;if(i>=9000)return;dots.count++;dots.setMatrixAt(i,mt4.makeScale(s,s,s).setPosition(x,y,z));dots.setColorAt(i,c4.set(c));dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true}
function clearDots(){dots.count=0}
const pn=140,puff=new T.InstancedMesh(ico(1,0),new T.MeshBasicMaterial(),pn),pf=[];puff.frustumCulled=false;puff.count=0;scene.add(puff);
function burst(x,y,z,c,n=18,up=7){for(let i=0;i<n&&pf.length<pn;i++){const a=Math.random()*6.3,s=Math.random()*3;pf.push({x,y,z,vx:Math.cos(a)*s,vz:Math.sin(a)*s,vy:up*(.4+Math.random()*.7),l:1,c})}}
// ---------- refresh the mesh after the land changes
function refresh(full=true,rect=null){
  const[i0,i1,j0,j1]=rect||[0,NX-1,0,NZ-1];
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*NX+i,h=H[k];tp[k*3]=-W/2+i*C;tp[k*3+1]=h;tp[k*3+2]=-LEN/2+j*C;hf[k]=T.DataUtils.toHalfFloat(h);
    const a=H[i?k-1:k],b=H[i<NX-1?k+1:k],c=H[j?k-NX:k],d=H[j<NZ-1?k+NX:k],nx=a-b,nz=c-d,l=1/Math.sqrt(nx*nx+4*C*C+nz*nz);tn[k*3]=nx*l;tn[k*3+1]=2*C*l;tn[k*3+2]=nz*l}
  tg.attributes.position.needsUpdate=tg.attributes.normal.needsUpdate=true;mask.needsUpdate=hgt.needsUpdate=true;
  const p=side.attributes.position.array,d=side.attributes.dep.array,w=wet.attributes.position.array;edge.forEach(([i,j],k)=>{const h=H[j*NX+i];p[k*6+1]=h;p[k*6+4]=BASE;d[k*2+1]=h-BASE;w[k*6+1]=.02;w[k*6+4]=Math.min(h,.02)});side.attributes.position.needsUpdate=side.attributes.dep.needsUpdate=wet.attributes.position.needsUpdate=true;
  for(const[o,dy]of props)o.position.y=at(o.position.x,o.position.z)+dy;
  dressPlants();if(full)dressGrass()}
// ---------- light
const hemi=new T.HemisphereLight(0xffffff,0x7a7a50,1),sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,near:20,far:1100});sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;scene.add(hemi,sun,sun.target);
const LIGHTS=[
 {n:'Golden hour',dir:[-.80,.46,-.38],s:'#ffc983',si:4.1,h:'#a9c4e6',g:'#8c7a4e',hi:1.35,fog:'#f3cfae',top:'#7fa3bd',fd:.0011,beam:0},
 {n:'Bright noon',dir:[-.62,.62,-.12],s:'#ffe3b4',si:3.7,h:'#b4d3f2',g:'#7c8a55',hi:1.12,fog:'#d5ebee',top:'#6fb4d6',fd:.0008,beam:0},
 {n:'Sea mist',dir:[-.55,.62,-.3],s:'#eef0ea',si:1.5,h:'#dfe9ea',g:'#98a08a',hi:2.1,fog:'#cfdadb',top:'#b4c6ca',fd:.0044,beam:.35},
 {n:'Last light',dir:[-.84,.36,-.40],s:'#ffa570',si:3.9,h:'#93a0dc',g:'#6a5f80',hi:2.7,fog:'#ecc0a4',top:'#5a5f96',fd:.0013,beam:.26}];
const cur={},sunD=new V();const fogK={v:1};
function follow(x,z,r){r=Math.ceil(r/12)*12;const c=sun.shadow.camera;if(c.right!=r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}x=Math.round(x/6)*6;z=Math.round(z/6)*6;sun.target.position.set(x,0,z);sun.position.copy(sunD).multiplyScalar(520).add(sun.target.position)}
function light(i,k=1){const l=LIGHTS[i];if(!cur.d){cur.d=new V(...l.dir);cur.s=new Col(l.s);cur.h=new Col(l.h);cur.g=new Col(l.g);cur.f=new Col(l.fog);cur.t=new Col(l.top);cur.v=[l.si,l.hi,l.fd,l.beam];k=1}
 cur.d.lerp(v4.set(...l.dir),k);cur.s.lerp(c4.set(l.s),k);cur.h.lerp(c4.set(l.h),k);cur.g.lerp(c4.set(l.g),k);cur.f.lerp(c4.set(l.fog),k);cur.t.lerp(c4.set(l.top),k);[l.si,l.hi,l.fd,l.beam].forEach((v,q)=>cur.v[q]+=(v-cur.v[q])*k);
 const d=U.sun.value.copy(cur.d).normalize();sunD.copy(d);sun.color.copy(cur.s);sun.intensity=cur.v[0];hemi.color.copy(cur.h);hemi.groundColor.copy(cur.g);hemi.intensity=cur.v[1];scene.fog.color.copy(cur.f);scene.fog.density=U.fogD.value=cur.v[2]*fogK.v;U.fogC.value.copy(cur.f);U.top.value.copy(cur.t);U.sunC.value.copy(cur.s).multiplyScalar(cur.v[0]*.45);U.skyC.value.copy(cur.h).multiplyScalar(cur.v[1]*.62);bm.opacity=cur.v[3];beam.visible=cur.v[3]>.01}
const rainG=new T.BufferGeometry();{const p=[];for(let i=0;i<900;i++){const x=(Math.random()-.5)*W,y=Math.random()*60,z=(Math.random()-.5)*LEN;p.push(x,y,z,x+.5,y+3,z)}rainG.setAttribute('position',new T.Float32BufferAttribute(p,3))}
const rain=new T.Group();for(const y of[0,60]){const o=new T.LineSegments(rainG,new T.LineBasicMaterial({color:0xe9f2f4,transparent:true,opacity:.5}));o.position.y=y;o.frustumCulled=false;rain.add(o)}rain.visible=false;scene.add(rain);
// ---------- everything that moves on its own
function animate(t,dt,calm){U.t.value=t;U.sway.value=calm?.15:1;
  const a=clothG.attributes.position;for(let i=0;i<a.count;i++){const x=cl0[i*3];a.setZ(i,Math.sin(x*2.4-t*7)*.2*x/2.8*(calm?.2:1));a.setY(i,cl0[i*3+1]-x*.06+Math.sin(x*1.9-t*6)*.06*x)}a.needsUpdate=true;
  beam.rotation.y=t*.7;rain.position.y=-(t*70%60);
  for(const s of flock){s.h-=dt;if(s.h<0){s.g=!s.g;s.h=s.g?1.5+Math.random()*2:3+Math.random()*5;s.a=Math.hypot(s.x-s.hx,s.z-s.hz)>5?Math.atan2(s.hx-s.x,s.hz-s.z):s.a+(Math.random()-.5)*2}
    if(s.g){const x=s.x+Math.sin(s.a)*dt*.9,z=s.z+Math.cos(s.a)*dt*.9;if(!L.off(x*1.06,z)&&at(x,z)>1&&L.m(x,z,2)<.3){s.x=x;s.z=z}else s.a+=2}s.o.position.set(s.x,Math.max(at(s.x,s.z),-.4)+(s.g?Math.abs(Math.sin(t*8))*.12:0),s.z);s.o.rotation.set(s.g?0:.12,s.a,0)}
  for(const b of gulls){b.a+=dt*.32;b.g.position.set(b.c[0]+Math.cos(b.a)*b.r,b.y+Math.sin(b.a*2)*1.4,b.c[1]+Math.sin(b.a)*b.r*1.5);b.g.rotation.set(0,-b.a,-.25);const f=Math.sin(t*5+b.r)*.45*(Math.sin(b.a*3)>-.2?1:.15);b.g.children[1].rotation.z=-f;b.g.children[2].rotation.z=f}
  const bz=LEN*.2+Math.sin(t*.03)*50,bx=-W/2+4.5;boat.position.set(bx,.05+Math.sin(t*1.3)*.1,bz);boat.rotation.set(Math.sin(t*.9)*.05,Math.cos(t*.045)>0?0:Math.PI,Math.sin(t*1.1)*.07);boat.visible=!!L.LANDS[L.kind].sea&&at(bx,bz)<-.8;
  let n=0;for(let i=pf.length-1;i>=0;i--){const p=pf[i];p.vy-=14*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.l-=dt*1.1;if(p.l<0){pf.splice(i,1);continue}const q=.24*p.l+.04;puff.setMatrixAt(n,mt4.makeScale(q,q,q).setPosition(p.x,p.y,p.z));puff.setColorAt(n++,c4.set(p.c))}puff.count=n;if(n){puff.instanceMatrix.needsUpdate=true;puff.instanceColor.needsUpdate=true}}


// Flag and tee markers follow when a hole is moved.
const mark=i=>{const h=L.holes[i],[f,t]=marks[i];f.position.x=h.cup.x;f.position.z=h.cup.z;t.position.x=h.tee.x;t.position.z=h.tee.z-h.up;for(const o of[f,t])o.position.y=at(o.position.x,o.position.z)};
const dispose=()=>scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});
return{mark,around,scene,sow,dressPlants,dressGrass,fit,cars,people,field,dots,dot,clearDots,burst,refresh,hemi,LIGHTS,fogK,follow,light,rain,animate,sun,dispose}}
