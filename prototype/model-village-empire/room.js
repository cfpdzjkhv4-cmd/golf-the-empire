// The saleroom: an auctioneer, the rival bidders, a full house and your paddle.
import*as T from'three';
import{E,merge,box,cyl,cone,paint,lump}from'./kit.js';
const V=T.Vector3,sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),cap=(r,l)=>new T.CapsuleGeometry(r,l,5,12),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,PI=Math.PI;
const ink=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.redraw=f=>{f(g,w,h);t.needsUpdate=true};return t};
const FONT='Cabin,"Gill Sans",sans-serif';
const mesh=(g,m=paint,s=true)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=s;return o};
// A person. Everything above the waist leans, the head turns, the right arm lifts.
function figure(o){const root=new T.Group(),up=new T.Group(),head=new T.Group(),arm=new T.Group(),left=new T.Group();
  root.add(mesh(merge(o.seat?[[cap(.27,.75).rotateX(PI/2),o.legs,E(-.32,.95,.45)],[cap(.27,.75).rotateX(PI/2),o.legs,E(.32,.95,.45)],[cyl(.2,.22,.95),o.legs,E(-.32,.45,1)],[cyl(.2,.22,.95),o.legs,E(.32,.45,1)],[box(.38,.22,.7),'#2a211c',E(-.32,.12,1.12)],[box(.38,.22,.7),'#2a211c',E(.32,.12,1.12)]]:[[cyl(.27,.3,1),o.legs,E(-.28,.5,0)],[cyl(.27,.3,1),o.legs,E(.28,.5,0)]])));
  up.position.y=.95;root.add(up);
  up.add(mesh(merge([[cap(.6,.6),o.suit,E(0,.72,0,0,0,0,1,1,.8)],[cone(.3,.75,3),o.shirt||'#fffdf4',E(0,.98,.4,PI,0,0,1,1,.45)],[box(.13,.55,.08),o.tie||'#c9402b',E(0,.9,.52,-.12)],[cyl(.2,.24,.3),o.skin,E(0,1.5,0)],...(o.body||[])])));
  head.position.y=1.55;up.add(head);
  head.add(mesh(merge([[sph(.62),o.skin,E(0,.55,0,0,0,0,.95,1.05,.95)],[sph(.13,10,8),o.nose||o.skin,E(0,.48,.62,0,0,0,1,1.1,1.1)],[sph(.12,8,6),o.skin,E(-.6,.5,0)],[sph(.12,8,6),o.skin,E(.6,.5,0)],...o.hair])));
  const eye=[-1,1].map(s=>{const e=mesh(merge([[sph(.075,8,8),'#1b1714',E(0,0,0)]]),paint,false);e.position.set(s*.21,.63,.6);head.add(e);return e});
  const brow=[-1,1].map(s=>{const e=mesh(merge([[box(.24,.065,.08),o.brow||'#3a2a20',E(0,0,0)]]),paint,false);e.position.set(s*.22,.85,.58);head.add(e);return e});
  const mouth=mesh(merge([[sph(.13,10,8),'#6b2a24',E(0,0,0,0,0,0,1,1,.4)]]),paint,false);mouth.position.set(0,.24,.56);mouth.scale.set(1,.25,1);head.add(mouth);
  const drops=[-1,1].map(s=>{const e=new T.Mesh(sph(.07,8,6),new T.MeshStandardMaterial({color:0x8fd3ee,emissive:0x2a6a86,roughness:.2}));e.visible=false;head.add(e);e.s=s;return e});
  const limb=()=>mesh(merge([[cap(.19,.75),o.suit,E(0,-.42,0)],[sph(.2,10,8),o.skin,E(0,-.98,0)]]));
  arm.position.set(-.72,1.12,0);left.position.set(.72,1.12,0);arm.add(limb());left.add(limb());up.add(arm,left);
  return{root,up,head,arm,left,eye,brow,mouth,drops,raise:0,want:0,lean:0,look:0,talk:0,o}}
function paddle(col,txt){const g=new T.Group();g.add(mesh(merge([[cyl(.06,.07,.7,8),'#7b563a',E(0,-1.3,0)],[cyl(.62,.62,.09,28).rotateX(PI/2),col,E(0,-2.1,0)]])));
  const t=ink(128,128,(c,w)=>{c.fillStyle='#fffdf4';c.beginPath();c.arc(64,64,62,0,7);c.fill();c.fillStyle='#17302a';c.font=`700 78px ${FONT}`;c.textAlign='center';c.fillText(txt,64,92)});
  for(const s of[1,-1]){const p=new T.Mesh(new T.CircleGeometry(.48,28),new T.MeshStandardMaterial({map:t,roughness:.7}));p.rotation.x=s>0?PI:0;if(s<0)p.rotation.z=PI;p.position.set(0,-2.1,-.055*s);g.add(p)}return g}
const WHO={
 meridian:{suit:'#6A55A8',legs:'#3a2f63',skin:'#c98f6b',tie:'#fffdf4',brow:'#17110e',num:'21',hair:[[sph(.66),'#17110e',E(0,.68,-.1,0,0,0,1,.92,.98)],[sph(.3),'#17110e',E(0,1.2,-.42)],...[-1,1].flatMap(s=>[[new T.TorusGeometry(.17,.03,6,18),'#f2b632',E(s*.21,.62,.6)]]),[box(.1,.03,.03),'#f2b632',E(0,.64,.62)]]},
 hollingworth:{suit:'#9A5B26',legs:'#5d4a30',skin:'#f0bfa0',nose:'#dd8a72',tie:'#2f6b4d',brow:'#e9e4da',num:'14',hair:[[cyl(.7,.74,.26,20),'#7d6a45',E(0,1.02,-.03)],[sph(.7,16,8),'#8b774f',E(0,1.08,-.03,0,0,0,1,.42,1)],[box(.95,.07,.5),'#6b5938',E(0,.98,.62,.12)],[cap(.12,.34).rotateZ(PI/2),'#efeae0',E(-.2,.34,.6,0,0,.3)],[cap(.12,.34).rotateZ(PI/2),'#efeae0',E(.2,.34,.6,0,0,-.3)],[sph(.2,8,6),'#efeae0',E(-.58,.62,-.1)],[sph(.2,8,6),'#efeae0',E(.58,.62,-.1)]]},
 granite:{suit:'#55636B',legs:'#333d43',skin:'#e6ab86',tie:'#ef7f35',brow:'#6b3a1c',num:'33',body:[[box(.16,1.1,.1),'#f2b632',E(-.38,.75,.46,-.08)],[box(.16,1.1,.1),'#f2b632',E(.38,.75,.46,-.08)]],hair:[[sph(.72,18,10),'#f2b632',E(0,.82,-.02,0,0,0,1,.72,1.02)],[cyl(.84,.86,.07,22),'#f2b632',E(0,.84,.08)],[box(.14,.1,1.2),'#e0a21f',E(0,1.33,-.02)],[box(.8,.2,.3),'#8b4a22',E(0,.2,.42)]]}};
const AUC={suit:'#1e2528',legs:'#1e2528',skin:'#f3c6a8',nose:'#e39b83',shirt:'#fffdf4',tie:'#1e2528',brow:'#f1ede4',body:[[box(.26,.2,.12),'#c9402b',E(-.17,1.26,.56,0,0,.3)],[box(.26,.2,.12),'#c9402b',E(.17,1.26,.56,0,0,-.3)]],hair:[[sph(.27,10,8),'#f1ede4',E(-.6,.62,-.12)],[sph(.27,10,8),'#f1ede4',E(.6,.62,-.12)],[sph(.22,10,8),'#f1ede4',E(-.52,.36,-.22)],[sph(.22,10,8),'#f1ede4',E(.52,.36,-.22)],...[-1,1].map(s=>[new T.TorusGeometry(.15,.025,6,18,PI).rotateZ(PI),'#c79a3a',E(s*.2,.56,.66)]),...[-1,1].map(s=>[box(.32,.025,.025),'#c79a3a',E(s*.2,.56,.66)])]};
export function makeRoom(){
  const scene=new T.Scene();scene.background=new T.Color('#241612');const cam=new T.PerspectiveCamera(34,1,.5,200);
  const add=(g,m,s)=>{const o=mesh(g,m,s);scene.add(o);return o};
  // the room itself: boards, panelling, drapes, lamps and some disapproving portraits
  const boards=ink(512,512,(g,w)=>{for(let i=0;i<8;i++){g.fillStyle=['#8a5a34','#7f5230','#93613a','#865634'][i%4];g.fillRect(i*64,0,64,512);g.fillStyle='#5b3820';g.fillRect(i*64,0,2,512);g.fillRect(i*64,(i*173)%512,64,2)}});boards.wrapS=boards.wrapT=T.RepeatWrapping;boards.repeat.set(5,5);
  const fl=add(new T.PlaneGeometry(50,50).rotateX(-PI/2),new T.MeshStandardMaterial({map:boards,roughness:.55}));fl.castShadow=false;
  add(new T.PlaneGeometry(4.2,34).rotateX(-PI/2).translate(0,.02,8),new T.MeshStandardMaterial({color:0x9c2f28,roughness:.95}));
  const p=[[box(46,17,.6),'#28564a',E(0,8.5,-12.3)],[box(46,4.4,.5),'#5d3520',E(0,2.2,-11.9)],[box(46,.35,.8),'#7a4a2b',E(0,4.5,-11.8)],[box(46,.5,.9),'#7a4a2b',E(0,15.4,-11.8)]];
  for(const s of[-1,1])p.push([box(.6,17,44),'#24503f',E(s*17,8.5,8)],[box(.5,4.4,44),'#5d3520',E(s*16.7,2.2,8)],[box(.8,.35,44),'#7a4a2b',E(s*16.6,4.5,8)]);
  for(let i=-7;i<=7;i++)p.push([box(2.1,3,.12),'#6d4027',E(i*2.6,2.2,-11.62)]);
  p.push([box(15,1.1,8),'#6b3f26',E(0,.55,-8)],[box(15.3,.18,8.3),'#8f5b36',E(0,1.14,-8)],[box(5,.55,1.4),'#7a4a2b',E(0,.27,-3.4)]);
  for(const s of[-1,1])for(let i=0;i<7;i++)p.push([cyl(.42,.5,13,10),i%2?'#8f2b26':'#a83a30',E(s*(12.4+i*.62),7.2,-11.2+(i%2)*.2)]);
  for(const s of[-1,1]){p.push([cyl(.1,.14,4.6,8),'#c79a3a',E(s*10.4,3.4,-9.4)],[cyl(.5,.5,.12,14),'#c79a3a',E(s*10.4,1.25,-9.4)])}
  // chandelier
  const ch=[];ch.push([cyl(.06,.06,5,6),'#c79a3a',E(0,14.5,-3)],[new T.TorusGeometry(2.2,.13,8,32).rotateX(PI/2),'#c79a3a',E(0,11.6,-3)],[sph(.45),'#c79a3a',E(0,11.6,-3)]);for(let i=0;i<8;i++){const a=i*PI/4;ch.push([cyl(.1,.1,.6,6),'#fffdf4',E(Math.cos(a)*2.2,12,-3+Math.sin(a)*2.2)],[box(2.2,.07,.07),'#c79a3a',E(Math.cos(a)*1.1,11.6,-3+Math.sin(a)*1.1,0,-a)])}
  const lampM=[add(merge(ch),paint,false)];
  // the rostrum
  p.push([box(3.4,2.3,1.5),'#7a4526',E(0,2.3,-5.6)],[box(3.8,.22,1.9),'#94592f',E(0,3.5,-5.6)],[box(2.7,1.6,.1),'#8d5230',E(0,2.3,-4.82)],[cyl(.45,.45,.14,18),'#4a2a18',E(-.95,3.66,-5.2)],[box(.9,.05,.65),'#fffdf4',E(.6,3.66,-5.4,.1,.15)]);
  add(merge(p));
  const glows=[];for(let i=0;i<8;i++){const a=i*PI/4;glows.push([sph(.16,8,8),'#ffffff',E(Math.cos(a)*2.2,12.45,-3+Math.sin(a)*2.2)])}for(const s of[-1,1])glows.push([cyl(.45,.8,.95,14),'#ffffff',E(s*10.4,6.1,-9.4)]);const gm=new T.MeshBasicMaterial({color:0xffdf9a});lampM.push(add(merge(glows.slice(0,8)),gm,false));add(merge(glows.slice(8)),gm,false);
  // picture of the lot, in a gold frame
  const frame=new T.Group(),FW=6.6,FH=4.6;frame.add(mesh(merge([[box(FW+.7,.4,.35),'#d3a544',E(0,FH/2+.15,0)],[box(FW+.7,.4,.35),'#d3a544',E(0,-FH/2-.15,0)],[box(.4,FH+.7,.35),'#d3a544',E(-FW/2-.15,0,0)],[box(.4,FH+.7,.35),'#d3a544',E(FW/2+.15,0,0)]])));
  const rt=new T.WebGLRenderTarget(768,536,{type:T.HalfFloatType,samples:4}),pic=new T.Mesh(new T.PlaneGeometry(FW,FH),new T.MeshBasicMaterial({map:rt.texture}));frame.add(pic);scene.add(frame);
  // chalkboard with the running price
  const chalk=ink(640,460,()=>{}),board=new T.Group();board.add(mesh(merge([[box(6.2,4.6,.25),'#7a4a2b',E(0,0,0)]])));{const m=new T.Mesh(new T.PlaneGeometry(5.7,4.1),new T.MeshStandardMaterial({map:chalk,roughness:.9}));m.position.z=.14;board.add(m)}scene.add(board);
  // auctioneer
  const auc=figure(AUC);auc.root.position.set(0,1.75,-7);auc.root.scale.setScalar(1.12);const gavel=mesh(merge([[cyl(.06,.06,1,8).rotateX(PI/2),'#8b5a33',E(0,-1,.4)],[cyl(.24,.24,.62,14),'#5b2f18',E(0,-1,.95)],[cyl(.26,.26,.1,14),'#c79a3a',E(0,-1.1,.95)]]));auc.arm.add(gavel);auc.arm.position.x=-.72;scene.add(auc.root);auc.raise=auc.want=.35;
  // rivals
  const riv={};for(const id in WHO){const f=figure({...WHO[id],seat:true});f.arm.add(paddle(WHO[id].suit,WHO[id].num));f.root.add(mesh(merge([[box(1.7,.18,1.5),'#7d2a27',E(0,.78,.1)],[box(1.7,1.9,.2),'#7d2a27',E(0,1.6,-.72)],...[[-.7,.7],[.7,.7],[-.7,-.6],[.7,-.6]].map(([x,z])=>[cyl(.07,.07,.75,6),'#c79a3a',E(x,.38,z)])])));f.root.scale.setScalar(1.12);riv[id]=f;f.stand=0;scene.add(f.root)}
  // a full house, seen from behind, and one sheep that nobody has questioned
  const seatG=merge([[box(1.5,.14,1.3),'#5b3820',E(0,.8,0)],[box(1.5,1.5,.14),'#6b4327',E(0,1.6,.62)],[cyl(.06,.06,.8,5),'#4a2c18',E(-.6,.4,.5)],[cyl(.06,.06,.8,5),'#4a2c18',E(.6,.4,.5)]]),torsoG=merge([[cap(.55,.6),'#ffffff',E(0,1.7,0,0,0,0,1,1,.8)],[cap(.16,.6),'#ffffff',E(-.62,1.65,-.12,.35)],[cap(.16,.6),'#ffffff',E(.62,1.65,-.12,.35)]]),headG=merge([[sph(.5,12,10),'#efbf9f',E(0,2.85,0)]]),hairG=merge([[sph(.54,12,10),'#ffffff',E(0,2.95,.08,0,0,0,1,.95,1)]]),N=22,seats=[];
  for(let r=0;r<3;r++)for(const s of[-1,1])for(let i=0;i<4;i++)seats.push([s*(3.5+i*1.95+r*.2),0,3.6+r*2.6]);
  const inst=(g,cs)=>{const o=new T.InstancedMesh(g,paint,seats.length);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;seats.forEach((q,i)=>o.setColorAt(i,new T.Color(cs?cs[i*7%cs.length]:'#fff')));scene.add(o);return o};
  const crowd=[inst(torsoG,['#3b5b6b','#7d4a3a','#4c6b4a','#8d7a4a','#5a4a72','#a8553c','#46525a']),inst(headG),inst(hairG,['#3a2a20','#8d8d88','#c9a25a','#17110e','#e6e2d8','#7a4524'])],chairs=inst(seatG),m4=new T.Matrix4(),qt=new T.Quaternion(),eu=new T.Euler(),sv=new V(),ps=new V();
  seats.forEach(([x,y,z],i)=>chairs.setMatrixAt(i,E(x,y,z)));const SH=8;
  const sheep=new T.Group();sheep.add(mesh(merge([[lump(.85,3,2,.95),'#f7f2e4',E(0,1.7,0)],[sph(.42,12,10),'#38332f',E(0,2.65,-.3)],[lump(.4,6,2,.7),'#f7f2e4',E(0,3,-.1)],[box(.5,.14,.2),'#38332f',E(-.45,2.75,-.2,0,0,.4)],[box(.5,.14,.2),'#38332f',E(.45,2.75,-.2,0,0,-.4)]])));sheep.position.set(...seats[SH]);scene.add(sheep);
  // your own paddle, bottom of the picture
  const mine=new T.Group();{const a=paddle('#f2b632','7');a.rotation.x=PI;a.add(mesh(merge([[cap(.24,1.4),'#2b5d78',E(0,-.1,0)],[sph(.25,10,8),'#efbf9f',E(0,-1.05,0)]])));mine.add(a)}scene.add(mine);let myUp=0;
  // light: warm lamps, and a spotlight that narrows when it matters
  scene.add(new T.HemisphereLight(0xffe6c4,0x5a3a2a,1.9));const key=new T.DirectionalLight(0xffdfb0,1.7);key.position.set(-9,16,14);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-17,right:17,top:15,bottom:-15,near:2,far:48});key.shadow.bias=-.0005;key.shadow.normalBias=.04;scene.add(key,key.target);
  const spot=new T.SpotLight(0xfff0cf,420,60,.36,.55,1.7);spot.position.set(0,15,6);spot.target.position.set(0,3.6,-6.5);scene.add(spot,spot.target);
  const conf=new T.InstancedMesh(box(.22,.03,.14),new T.MeshStandardMaterial({roughness:.8}),160);conf.count=0;conf.frustumCulled=false;scene.add(conf);const bits=[];
  const st={heat:0,to:0,clap:0,slam:0,win:0},look=new V(0,4.6,-6),pos=new V(0,7,22),lk=look.clone();let wide=true,B=[],t0=0;
  const place=()=>{const w=cam.aspect;wide=w>1.12;frame.position.set(wide?-7.1:0,wide?8.3:11,-11.2);frame.scale.setScalar(wide?.95:1);board.visible=wide;lampM.forEach(o=>o.visible=wide);board.position.set(7.1,8.3,-11.4);board.scale.setScalar(.95);
    const sl=wide?[[-4.1,-2.2,.3],[5,-2.2,-.32],[-8.2,-1.7,.42]]:[[-3.15,-1.6,.34],[3.15,-1.6,-.34],[0,1.2,.1]];if(wide&&w>1.9)sl[2]=[8.6,-1.7,-.42];B.forEach((id,i)=>{const f=riv[id],s=sl[i];f.root.position.set(s[0],0,s[1]);f.root.rotation.y=f.ry=s[2]})};
  return{scene,cam,riv,auc,st,
    // photograph the plot on the map of Britain and hang it on the wall
    lot(R,mapScene,q,ids){B=ids;for(const id in riv){const f=riv[id];f.root.visible=ids.includes(id);f.out=false;f.raise=f.want=0;f.stand=0;f.root.position.y=0}const c=new T.PerspectiveCamera(32,768/536,1,900);c.position.set(q.x+4,44,q.z+27);c.lookAt(q.x,1,q.z);R.shadowMap.needsUpdate=true;R.setRenderTarget(rt);R.render(mapScene,c);R.setRenderTarget(null);Object.assign(st,{heat:0,to:0,clap:0,win:0});bits.length=0;conf.count=0;myUp=0;mine.up_=0;cam.position.set(0,12,34);lk.set(0,9,-6);place()},
    price(top,big,low){chalk.redraw((g,w,h)=>{g.fillStyle='#22352f';g.fillRect(0,0,w,h);g.fillStyle='#e9efe6';g.textAlign='center';g.font=`600 42px ${FONT}`;g.fillText(top,w/2,82);g.font=`700 112px ${FONT}`;g.fillText(big,w/2,248);g.font=`600 42px ${FONT}`;g.fillStyle='#f2d58a';g.fillText(low,w/2,368)})},
    bid(id){if(id=='you'){myUp=1.5}else{const f=riv[id];f.want=1;f.hold=1.3}for(const k in riv)if(k!=id&&!riv[k].out)riv[k].glance=1.2;st.face=id=='you'?0:id;st.faceT=1.4},
    drop(id){const f=riv[id];f.out=true;f.want=0;f.mood=2},
    mood(id,m){riv[id].mood=m},
    say(){auc.talk=1.5},heat(v){st.to=v},
    hammer(won){st.slam=1;st.to=won?.35:.1;st.clap=won?4.5:2.2;st.win=won;if(won)for(let i=0;i<160;i++)bits.push({x:(Math.random()-.5)*16,y:13+Math.random()*7,z:-6+Math.random()*14,r:Math.random()*6,s:1+Math.random(),c:['#f2b632','#c9402b','#fffdf4','#6fa9a4'][i%4]});bits.forEach((b,i)=>conf.setColorAt(i,new T.Color(b.c)));if(conf.instanceColor)conf.instanceColor.needsUpdate=true},
    // where a person's label goes, in the room
    spot(id,v){if(id=='auc')return v.set(0,7.05,-6.8);const f=riv[id];return v.set(f.root.position.x,1.75,f.root.position.z+1)},
    size(a,topShare){if(Math.abs(a-cam.aspect)<.001&&topShare==st.top)return;cam.aspect=a;st.top=topShare;place()},
    animate(t,dt,calm){const k=r=>calm?1:1-Math.exp(-dt*r),mv=calm?0:1;st.heat+=(st.to-st.heat)*k(1.6);
      // camera: your seat on the aisle, edging forward as the hammer rises
      const half=wide?11.4:5.3,vf=Math.tan(17*PI/180),dist=Math.max(half/(vf*cam.aspect),wide?20:24),h=st.heat;st.faceT-=dt;const side=st.faceT>0&&st.face&&B.includes(st.face)?riv[st.face].root.position.x*.10:0;
      pos.set(side*.4+Math.sin(t*.25)*.12*mv,(wide?6.4:7.6)-h*1.1,-6+dist*(1-h*.2));look.set(side,(wide?5.1:5.4)-h*.5+(st.top||0)*4,-6);cam.position.lerp(pos,k(2.2));lk.lerp(look,k(2.6));cam.fov=34;cam.lookAt(lk);cam.updateProjectionMatrix();
      spot.angle=.4-h*.2;spot.intensity=430+h*420;key.intensity=1.7-h*.95;
      // auctioneer
      const a=auc;a.talk-=dt;const tk=a.talk>0?1:0;a.mouth.scale.y=.25+tk*(.5+.5*Math.sin(t*19))*.9;a.head.rotation.y+=((st.faceT>0?(st.face?-Math.sign(-riv[st.face].root.position.x)*.6:0):Math.sin(t*.7)*.35*mv)-a.head.rotation.y)*k(6);a.head.rotation.x=tk*Math.sin(t*9)*.05*mv;a.up.rotation.z=Math.sin(t*1.3)*.03*mv;
      st.slam=Math.max(0,st.slam-dt*1.6);const g=st.slam>0?(st.slam>.86?1:0):.32+st.heat*.62;a.raise+=(g-a.raise)*k(st.slam>0?26:5);a.arm.rotation.x=-.75-a.raise*1.75;a.left.rotation.x+=((st.faceT>0?-1.45:-.55)-a.left.rotation.x)*k(7);a.left.rotation.z+=((st.faceT>0&&st.face?Math.sign(riv[st.face].root.position.x)*.75:0)-a.left.rotation.z)*k(7);a.brow.forEach((b,i)=>b.position.y=.83+tk*.05);
      // rivals: comfortable, uneasy, or sweating
      B.forEach((id,i)=>{const f=riv[id],m=f.mood||0;if(f.hold>0&&(f.hold-=dt)<=0)f.want=0;f.glance=(f.glance||0)-dt;f.raise+=(f.want-f.raise)*k(9);f.arm.rotation.x=-.5-f.raise*2.55;f.arm.rotation.z=-f.raise*.14;const sh=f.out?Math.sin(t*2)*.1:m==2?Math.sin(t*31)*.02:0;
        f.lean+=((f.out?-.16:m==0?-.1:m==1?.08:.2)-f.lean)*k(3);f.up.rotation.x=f.lean;f.up.rotation.z=(sh+Math.sin(t*1.1+i*2)*.02)*mv;const y=(f.glance>0?(f.root.position.x<0?.55:-.55):-f.ry+(f.root.position.x<-1?.75:f.root.position.x>1?-.75:.25))*(f.out?0:1);f.head.rotation.y+=(cl(y,-.85,.85)-f.head.rotation.y)*k(5);f.head.rotation.x+=((f.out?.35:m==2?.12:-.03)-f.head.rotation.x)*k(4);
        f.brow.forEach((b,q)=>{b.rotation.z=(q?-1:1)*(f.out?.5:m==2?.45:m==1?.12:-.22);b.position.y=.83+(m==2?.06:0)});f.mouth.scale.set(m==0&&!f.out?1.35:.8,m==2?.7:.25,1);f.left.rotation.x+=((m==2&&!f.out?-2.2:-.45)-f.left.rotation.x)*k(4);f.left.rotation.z=m==2&&!f.out?.35+Math.sin(t*7)*.06*mv:0;f.drops.forEach((d,q)=>{d.visible=m==2&&!f.out;const u=(t*.6+q*.5)%1;d.position.set(d.s*.5,.95-u*.6,.42);d.scale.set(1,1.4,1)})});
      st.clap-=dt;const c=st.clap>0?1:0;seats.forEach(([x,y,z],i)=>{const b=c*Math.abs(Math.sin(t*9+i*1.7))*.2*mv,w=Math.sin(t*.8+i*2.4)*.05*mv,hid=i==SH;m4.compose(ps.set(x,y+b,z),qt.setFromEuler(eu.set(0,(x<0?-.12:.12)+w*3,w)),sv.setScalar(hid?0:1));for(const o of crowd)o.setMatrixAt(i,m4)});for(const o of crowd)o.instanceMatrix.needsUpdate=true;sheep.rotation.y=Math.sin(t*.6)*.5*mv;sheep.position.y=c*Math.abs(Math.sin(t*8))*.25*mv;
      myUp-=dt;const u=myUp>0?1:0;mine.visible=true;mine.up_=(mine.up_||0)+(u-(mine.up_||0))*k(9);const s=vf*8;mine.position.set((wide?.30*cam.aspect:.34)*s,-s*2.1+mine.up_*s*1.2,-8).applyQuaternion(cam.quaternion).add(cam.position);mine.quaternion.copy(cam.quaternion);mine.rotateZ(-.12-(1-mine.up_)*.2);mine.scale.setScalar(.62);
      if(bits.length){let n=0;for(const b of bits){b.y-=dt*2.6*b.s;b.x+=Math.sin(t*2+b.r)*dt;if(b.y<.05)b.y=.05;m4.compose(ps.set(b.x,b.y,b.z),qt.setFromEuler(eu.set(b.y>.05?t*3*b.s+b.r:0,b.r,b.y>.05?t*2:0)),sv.setScalar(1));conf.setMatrixAt(n++,m4)}conf.count=n;conf.instanceMatrix.needsUpdate=true}}}}
