// The three things you do: shape the land, play the hole, send out forty golfers.
import * as L from './land.js';
import * as G from './world.js';
import{SAY,TIPS}from'./percy.js';
const{T,scene,ball,dots,ring}=G,{at,surf,cup,tee,H,M,NX,NZ,W,plants,cl,mix}=L,LEN=L.L,$=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
const cam=new T.PerspectiveCamera(30,1,1,2000);
let lightI=0,mode='',tool='raise',brushing=null,time=0,quality=0;
G.light(0);G.refresh();
// ---------- camera: a goal and an eased current view
const goal={x:0,y:0,z:0,yaw:-.7,pitch:.6,dist:200},view={...goal};let zoom=1;
const VH=()=>innerHeight-$('dock').offsetHeight,portrait=()=>innerWidth<VH();
function overview(){const p=portrait();Object.assign(goal,p?{x:2,y:-8,z:4,yaw:-.36,pitch:.80,dist:fit(66,142)}:{x:-2,y:-10,z:2,yaw:-.95,pitch:.56,dist:fit(166,92)})}
const fit=(w,h)=>{const t=Math.tan(cam.fov*Math.PI/360);return Math.max(w/(2*t*cam.aspect),h/(2*t*.72))};
function behind(){const a=Math.atan2(cup.x-P.x,-(cup.z-P.z)),d=Math.hypot(cup.x-P.x,cup.z-P.z),k=cl(d/90,.22,1);Object.assign(goal,{x:P.x+Math.sin(a)*d*.17,y:P.y-1,z:P.z-Math.cos(a)*d*.17,yaw:-a,pitch:mix(.52,.33,k),dist:mix(30,60,k)*(portrait()?.95:1)})}
function placeCam(k){for(const i in goal){let d=goal[i]-view[i];if(i=='yaw')d=Math.atan2(Math.sin(d),Math.cos(d));view[i]+=d*k}
  const c=Math.cos(view.pitch),d=view.dist*zoom;cam.position.set(view.x+Math.sin(view.yaw)*c*d,view.y+Math.sin(view.pitch)*d,view.z+Math.cos(view.yaw)*c*d);if(!L.off(cam.position.x,cam.position.z))cam.position.y=Math.max(cam.position.y,at(cam.position.x,cam.position.z)+3);cam.lookAt(view.x,view.y,view.z)}
function size(){R.setSize(innerWidth,VH());cam.aspect=innerWidth/VH();cam.fov=portrait()?40:30;cam.updateProjectionMatrix();if(mode!='play')overview()}
addEventListener('resize',size);
// ---------- Percy
let lastSay='';function say(k,f){const a=SAY[k];let s;do s=a[Math.random()*a.length|0];while(a.length>1&&s==lastSay);lastSay=s;$('say').textContent=f?f(s):s;$('percy').firstChild.src=/water|ob|double|bush|lost/.test(k)?'portrait_percy_appalled.svg':/holed|birdie|eagle|ace|green/.test(k)?'portrait_percy_amused.svg':'percy.svg'}
const tell=s=>{$('say').textContent=s};
// ---------- sound, all made here
let ac,sound=true,master;function audio(){if(ac)return;try{ac=new(window.AudioContext||webkitAudioContext)();master=ac.createGain();master.gain.value=sound?.5:0;master.connect(ac.destination);const n=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.2}const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),o=ac.createOscillator(),og=ac.createGain();s.buffer=n;s.loop=true;f.type='lowpass';f.frequency.value=620;g.gain.value=.16;o.frequency.value=.11;og.gain.value=.09;o.connect(og).connect(g.gain);s.connect(f).connect(g).connect(master);s.start();o.start()}catch{}}
function hiss(f,q,l,v,type='bandpass',d=0){if(!ac)return;const n=ac.createBuffer(1,ac.sampleRate*l,ac.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**2;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=v;s.connect(b).connect(g).connect(master);s.start(ac.currentTime+d)}
function tone(f,l,v,to=f,d=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+l);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(g).connect(master);o.start(t);o.stop(t+l)}
const sfx={hit(){hiss(2600,1.2,.07,1.1);tone(1300,.05,.4,420);hiss(500,.6,.3,.25,'bandpass',.04)},putt(){tone(900,.05,.35,500)},splash(){hiss(900,.5,.7,1.3);tone(300,.25,.3,90)},cup(){for(let i=0;i<5;i++)tone(620-i*30,.07,.3,420,i*.075)},thud(){tone(130,.09,.6,60)},sand(){hiss(1800,.5,.22,.7)},clap(){for(let i=0;i<70;i++)hiss(1100+Math.random()*900,1.5,.04,.35*Math.random(),'bandpass',.15+Math.random()*2.2*Math.sqrt(Math.random()))},dig(){hiss(380,.8,.12,.5)},plant(){tone(240,.09,.3,420)}};
// ---------- shaping
const TOOLS=[['raise','Raise','<path d="M2 21C7 21 8 8 13 8s6 13 11 13z" fill="currentColor"/><path d="M13 6V1m-3 3 3-3 3 3" fill="none" stroke="currentColor" stroke-width="2"/>'],['dig','Dig','<path d="M2 9h5c2 9 10 9 12 0h5v13H2z" fill="currentColor"/><path d="M13 1v7m-3-3 3 3 3-3" fill="none" stroke="currentColor" stroke-width="2"/>'],['fairway','Fairway','<path d="M9 24C4 15 19 13 12 2h7c6 12-9 13-3 22z" fill="currentColor"/>'],['green','Green','<ellipse cx="13" cy="19" rx="11" ry="5" fill="currentColor"/><path d="M13 19V2l8 3-8 4" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>'],['bunker','Bunker','<path d="M2 12c5-5 17-5 22 0-1 9-21 9-22 0z" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="9" cy="14" r="1.3" fill="currentColor"/><circle cx="14" cy="16" r="1.3" fill="currentColor"/><circle cx="17" cy="13" r="1.3" fill="currentColor"/>'],['pine','Pines','<path d="M12 24v-9h2v9z" fill="currentColor"/><ellipse cx="13" cy="7" rx="7" ry="4" fill="currentColor"/><ellipse cx="9" cy="12" rx="6" ry="3" fill="currentColor"/><ellipse cx="18" cy="13" rx="6" ry="3" fill="currentColor"/>'],['gorse','Gorse','<path d="M3 21c-2-7 4-7 4-10 4-6 10-4 11 0 6 1 7 7 5 10z" fill="currentColor"/>'],['rough','Rough','<path d="M4 23C5 15 3 12 1 9m6 14C7 14 9 8 12 4m0 19c0-8 3-12 7-15m-3 15c1-6 4-9 8-10" fill="none" stroke="currentColor" stroke-width="2"/>'],['look','Look','<path d="M2 13c5-9 17-9 22 0-5 9-17 9-22 0z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="13" cy="13" r="3.5" fill="currentColor"/>'],['undo','Undo','<path d="M9 4 3 10l6 6M4 10h11c10 0 10 12 1 12" fill="none" stroke="currentColor" stroke-width="2.6"/>'],['reset','Reset','<path d="M21 7a10 10 0 1 0 2 8M22 2v6h-6" fill="none" stroke="currentColor" stroke-width="2.6"/>']];
const undo=[];const snap=()=>{undo.push([H.slice(),M.slice(),plants.map(p=>({...p}))]);if(undo.length>25)undo.shift()},restore=s=>{H.set(s[0]);M.set(s[1]);plants.length=0;plants.push(...s[2]);G.refresh()};
const RAD={raise:7,dig:5.5,fairway:4.6,green:4.6,bunker:2.6,rough:4.6,pine:3,gorse:3};
function shape(x,z,dt,first){
  const r=RAD[tool],i0=Math.max(0,Math.floor((x-r-1+W/2)*2)),i1=Math.min(NX-1,Math.ceil((x+r+1+W/2)*2)),j0=Math.max(0,Math.floor((z-r-1+LEN/2)*2)),j1=Math.min(NZ-1,Math.ceil((z+r+1+LEN/2)*2));
  if(tool=='pine'||tool=='gorse'){let ok;for(let q=0;q<(first?3:1);q++)ok=L.add(tool,x+(Math.random()-.5)*(first?4:3),z+(Math.random()-.5)*(first?4:3))||ok;if(ok){sfx.plant();G.dressPlants()}return}
  const lift=tool=='raise'||tool=='dig',paint=!lift;
  let avg=0,n=0;if(tool=='green'||tool=='fairway'){for(let j=j0;j<=j1;j+=2)for(let i=i0;i<=i1;i+=2){avg+=H[j*NX+i];n++}avg/=n}
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=-W/2+i/2,pz=-LEN/2+j/2,d=Math.hypot(px-x,pz-z),k=j*NX+i,o=k*4;
    const safe=Math.min(Math.hypot(px-cup.x,pz-cup.z)-2.4,Math.max(Math.abs(px-tee.x)-3,Math.abs(pz-tee.z)-4),Math.hypot(px-29,pz-72)-7);
    if(lift){const f=1-L.ss(0,r,d);if(!f)continue;H[k]=cl(H[k]+(tool=='raise'?6:-5)*f*dt,safe<2?1.2:-4,17);continue}
    if(safe<0&&tool!='green'&&!(Math.hypot(px-cup.x,pz-cup.z)>9&&tool=='fairway'))continue;
    const f=cl(.5+(r-d)*.5);if(!f)continue;const s0=M[o+2],c=tool=='bunker'?2:tool=='fairway'?0:tool=='green'?1:-1;
    for(let q=0;q<3;q++)M[o+q]=q==c?Math.max(M[o+q],f*255):Math.min(M[o+q],(1-f)*255);
    if(tool=='green')M[o]=Math.max(M[o],cl(.5+(r+1.6-d)*.4)*255*(1-M[o+2]/255));
    H[k]-=(M[o+2]-s0)/255*1.25;if(n&&H[k]>.3)H[k]+=(Math.max(avg,1.3)-H[k])*f*(tool=='green'?1.6:.7)*Math.min(dt,.05)}
  for(let q=plants.length-1;q>=0;q--){const p=plants[q],d=Math.hypot(p.x-x,p.z-z);if(paint&&d<r+.8||at(p.x,p.z)<.6)plants.splice(q,1)}
  G.refresh(false)}
// ---------- playing
const P={x:0,y:0,z:0,n:0,st:'idle',a:0,p:0};let live=null,from=null,aim=null,acc=0,trailN=0;
const names={'-3':'Albatross','-2':'Eagle','-1':'Birdie','0':'Par','1':'Bogey','2':'Double bogey'};
function stand(){const a=P.a;ball.visible=true;ball.position.set(P.x,P.y+.3,P.z);G.golfer.visible=true;const s=1.35;G.golfer.position.set(P.x-Math.cos(a)*s,at(P.x-Math.cos(a)*s,P.z-Math.sin(a)*s),P.z-Math.sin(a)*s);G.golfer.rotation.y=Math.PI/2-a}
function tee0(){P.x=tee.x;P.z=tee.z-2;P.y=at(P.x,P.z);P.n=0;P.a=Math.atan2(cup.x-P.x,-(cup.z-P.z));G.clearDots();live=null;P.st='ready';stand();behind();hint()}
const isPutt=()=>surf(P.x,P.z)=='green'||(surf(P.x,P.z)=='fairway'&&Math.hypot(cup.x-P.x,cup.z-P.z)<14);
function hint(){const d=Math.round(Math.hypot(cup.x-P.x,cup.z-P.z)*L.YD),s=surf(P.x,P.z);row(`<p><b>Shot ${P.n+1}.</b> ${isPutt()?Math.round(d*3)+' feet. Drag back to putt.':d+' yards'+({sand:', from the sand',rough:', from the rough',bush:', from a bush',tee:''}[s]??', from the fairway')+'. Drag back, let go to hit.'}</p>`)}
const range=()=>isPutt()?34:L.maxCarry(surf(P.x,P.z));
function drawAim(){dots.count=keep;const D=Math.max(1,aim.p*range());if(isPutt()){for(let i=1;i<=14;i++){const t=i/14*D,x=P.x+Math.sin(P.a)*t,z=P.z-Math.cos(P.a)*t;G.dot(x,at(x,z)+.18,z,.13,'#ffffff')}ring.visible=false}
  else{const b=L.launch(P.x,P.z,P.a,D);let e=null,i=0;while(!e&&!b.bounced&&i<900){e=L.step(b,1/90);if(++i%6==0)G.dot(b.x,b.y,b.z,.2,'#ffffff')}ring.visible=!L.off(b.x,b.z);ring.position.set(b.x,Math.max(at(b.x,b.z),0)+.25,b.z);const s=surf(b.x,b.z);ring.material.color.set(s=='water'||s=='ob'?'#ff5a3c':'#ffffff')}
  $('power').hidden=false;$('power').className=aim.p>.93?'hot':'';$('power').firstChild.style.height=aim.p*100+'%'}
let keep=0;
function hit(){const D=Math.max(1,aim.p*range()),g=()=>(Math.random()+Math.random()+Math.random()-1.5)*1.1,s=surf(P.x,P.z),pt=isPutt(),w=pt?.008:(s=='rough'?.045:s=='sand'||s=='bush'?.05:.022)*(aim.p>.93?2.4:1);dots.count=keep;ring.visible=false;$('power').hidden=true;aim=null;
  G.swing.t=pt?.35:.0;P.st='swing';from={x:P.x,z:P.z};P.n++;const a=P.a+g()*w,DD=D*(1+g()*w*1.4);
  setTimeout(()=>{if(mode!='play'||P.st!='swing')return;pt?sfx.putt():sfx.hit();live=pt?L.putt(P.x,P.z,a,DD):L.launch(P.x,P.z,a,DD);live.pt=pt;P.st='fly';acc=0;trailN=0},pt?230:560)}
function fly(dt){acc+=Math.min(dt,.05);let e=null;while(acc>1/120&&!e){acc-=1/120;const was=live.bounced;e=L.step(live,1/120);if(live.bounced&&!was&&!live.pt){const s=surf(live.x,live.z);s=='sand'?(sfx.sand(),G.burst(live.x,live.y,live.z,'#efdca6',26,6)):sfx.thud()}if(live.tree==1){live.tree=2;sfx.sand();G.burst(live.x,live.y,live.z,'#3f7046',16,3)}if(++trailN%9==0&&live.air)G.dot(live.x,live.y,live.z,.15,'#fff6d8')}
  ball.position.set(live.x,live.y+.3,live.z);
  if(!live.pt&&!calm){const k=1-Math.exp(-dt*2.4);goal.x+=(live.x-goal.x)*k;goal.z+=(live.z-goal.z)*k;goal.y+=(Math.max(live.y*.6,0)-goal.y)*k;goal.dist+=(62*(portrait()?1.3:1)-goal.dist)*k}
  if(e){const b=live;live=null;P.st='pause';if(e=='water'){sfx.splash();G.burst(b.x,.2,b.z,'#e6f6f4',40,9);ball.visible=false}
    if(e=='water'||e=='ob'){P.n++;say(e);wait(1900,()=>next(from.x,from.z))}
    else if(e=='holed'){sfx.cup();ball.visible=false;finish()}
    else{const s=surf(b.x,b.z);if(b.pt)say('putt_miss');else say({bush:'bush',sand:'bunker',green:'green',fairway:'fairway',tee:'fairway'}[s]||'rough');wait(b.pt?700:1300,()=>next(b.x,b.z))}}}
let timer;const wait=(ms,f)=>{clearTimeout(timer);timer=setTimeout(()=>{if(mode=='play')f()},ms)};
function next(x,z){P.x=x;P.z=z;P.y=at(x,z);if(P.n>=11){say('double');return card('Picked up','Eleven shots is plenty. Nobody saw.')}P.a=Math.atan2(cup.x-x,-(cup.z-z));keep=dots.count;P.st='ready';stand();behind();hint()}
function finish(){const d=P.n-4,n=P.n==1?'Hole in one':names[d]||`${d} over`;say(P.n==1?'ace':d<=-2?'eagle':d==-1?'birdie':d==0?'par':d==1?'bogey':'double');G.joy.v=d<=1?1.2:.5;sfx.clap();G.burst(cup.x,at(cup.x,cup.z)+1,cup.z,'#f2b632',40,11);G.burst(cup.x,at(cup.x,cup.z)+1,cup.z,'#c9402b',30,10);wait(1300,()=>card(n,`${P.n} shots on a par 4. ${d<0?'They will be talking about it in the bar.':d==0?'Good, honest golf.':'The hole won. You could always change the hole.'}`))}
const show=h=>{$('card').innerHTML=h;$('card').hidden=false};
function card(t,s){show(`<h2>${t}</h2><p>${s}</p><div class="x"><button id="again">Play again</button><button id="reshape">Reshape it</button></div>`);$('again').onclick=()=>{$('card').hidden=true;keep=0;tee0()};$('reshape').onclick=()=>go('shape')}
// ---------- forty golfers
let test=null;function start40(){const f=L.playField(40,Date.now()%1e6|0);G.clearDots();test={f,t:0,end:0,done:false,log:0};let last=0;f.forEach((g,i)=>{g.at=g.shots.map((s,k)=>{const t=k*3.1+(i%20)*.09+(i>19?.045:0);last=Math.max(last,t+s.path.length*(s.putt?.06:7/90/1.5));return t});g.k=0;g.lp=0});test.end=last;say('forty');row('<p>Forty golfers of every standard, all playing your hole.</p>')}
const tint=g=>g.skill>.66?'#ffffff':g.skill>.33?'#ffd75e':'#ff9a76';
const mx=new T.Matrix4(),cc=new T.Color();
function run40(dt){const t=test.t+=dt*(calm?3:1);let n=0,holed=0;
  for(const g of test.f){while(g.k<g.shots.length-1&&t>=g.at[g.k+1]){end(g,g.shots[g.k]);g.k++;g.lp=0}
    const s=g.shots[g.k],u=(t-g.at[g.k])/(s.putt?.06:7/90/1.5),i=Math.min(Math.max(u,0),s.path.length-1),a=s.path[i|0],b=s.path[Math.min((i|0)+1,s.path.length-1)],f=i%1,fin=u>=s.path.length-1;
    if(!s.putt&&u>0)while(g.lp<=i&&g.lp<s.path.length){const q=s.path[g.lp];if(g.lp%2==0&&q[1]>-1&&(q[1]>at(q[0],q[2])+.4))G.dot(...q,.19,s.end=='water'||s.end=='ob'?'#ff6a4a':g.carry&&g.k==0?'#ffe27a':'#ffffff');g.lp++}
    const gone=fin&&(s.end=='water'||s.end=='ob'||s.end=='holed');if(fin&&g.k==g.shots.length-1&&!g.fin){g.fin=1;end(g,s)}if(g.fin&&s.end=='holed')holed++;
    const z=gone?0:1;mx.makeScale(z,z,z).setPosition(mix(a[0],b[0],f),mix(a[1],b[1],f)+.27,mix(a[2],b[2],f));G.field.setMatrixAt(n,mx);G.field.setColorAt(n++,cc.set(g.skill>.66?'#ffffff':g.skill>.33?'#ffd75e':'#ff9a76'))}
  G.field.count=n;G.field.instanceMatrix.needsUpdate=true;G.field.instanceColor.needsUpdate=true;
  if(!test.done&&t>test.end+.7){test.done=true;verdict()}}
function end(g,s){const p=s.path[s.path.length-1];if(s.end=='water'){G.burst(p[0],.1,p[2],'#e6f6f4',9,6);if(test.log++<3)sfx.splash()}else if(s.end=='holed'){G.joy.v=.5;if(test.log++%4==0)sfx.cup()}else if(!s.putt)G.dot(p[0],p[1]+.12,p[2],.42,g.skill>.66?'#ffffff':g.skill>.33?'#ffd75e':'#ff9a76')}
export function judge(f){const av=q=>q.reduce((n,g)=>n+g.score,0)/Math.max(1,q.length),all=av(f),good=av(f.filter(g=>g.skill>.66)),poor=av(f.filter(g=>g.skill<.34)),lost=f.reduce((n,g)=>n+g.lost,0),brave=f.filter(g=>g.carry).length,gap=poor-good;
  const test=cl(gap/1.5),bite=cl((all-3.75)/.5)*(1-cl((all-5.8)/1.6)),danger=cl((lost-1)/9)*(1-cl((lost-20)/20)),choice=cl(Math.min(brave,40-brave)/11);
  const score=cl(1.5+1.9*test+1.9*bite+2*choice+2.7*danger,1,10);
  return{all,good,poor,lost,brave,gap,score,tip:lost>34?'cruel':all<4.05?'easy':gap<.6?'flat':brave<4?'nochoice':brave>32?'allbrave':lost<6?'nofear':'great'}}
function verdict(){G.clearDots();for(const g of test.f)for(const s of g.shots)if(!s.putt&&s.end!='holed'){const p=s.path[s.path.length-1],w=s.end!='rest';G.dot(p[0],Math.max(p[1],0)+.2,p[2],w?.6:.42,w?'#ff3d20':tint(g))}const f=test.f,v=judge(f),c=[0,0,0,0,0];f.forEach(g=>c[cl(g.score-3,0,4)]++);tell(TIPS[v.tip]);const m=Math.max(...c);
  show(`<h2>${v.score.toFixed(1)} out of 10</h2><p>${v.score>=8?'A hole people will drive hours for.':v.score>=6.5?'A proper golf hole.':v.score>=5?'Perfectly decent. Nobody will phone home.':'Back to the drawing board.'}</p><div class="bars">${['Birdie','Par','Bogey','Double','Worse'].map((n,i)=>`<div class="b"><span>${n}</span><i style="width:${c[i]/m*100}%"></i><span>${c[i]}</span></div>`).join('')}</div><p>Good players took ${v.good.toFixed(1)}, hackers ${v.poor.toFixed(1)}. <b>${v.brave}</b> of 40 dared to cut the corner over the water. ${v.lost} ball${v.lost==1?'':'s'} lost.</p><div class="x"><button id="reshape">Reshape it</button><button id="again">Send 40 more</button></div>`);
  row('<p>Every dot is where a ball stopped. White: good players. Yellow: average. Orange: hackers. Red: lost.</p>');$('reshape').onclick=()=>go('shape',true);$('again').onclick=()=>go('test')}
// ---------- modes
const row=h=>{$('row').innerHTML=h};
function tools(){row(TOOLS.map(([k,n,s])=>`<button id="t-${k}" aria-pressed="${k==tool}"><svg viewBox="0 0 26 25">${s}</svg>${n}</button>`).join(''));TOOLS.forEach(([k])=>$('t-'+k).onclick=()=>{if(k=='undo')return undo.length?restore(undo.pop()):tell('Nothing to undo. A clean conscience.');if(k=='reset'){snap();L.build();G.clearDots();G.refresh();return tell('Back to how nature and I left it.')}tool=k;tools();$('t-'+k).scrollIntoView({block:'nearest',inline:'nearest'});tell(TIPS['t_'+k])})}
function go(m,keepDots){mode=m;document.querySelector('header').hidden=m=='play';clearTimeout(timer);audio();for(const k of['shape','play','test'])$('m-'+k).setAttribute('aria-pressed',k==m);$('card').hidden=true;$('power').hidden=true;ring.visible=false;aim=live=brushing=null;G.U.brush.value.z=0;zoom=1;if(!keepDots){G.field.count=0;G.clearDots()}else G.field.count=0;test=null;keep=0;ball.visible=G.golfer.visible=false;
  if(m=='shape'){overview();tools();tell(TIPS['t_'+tool])}else if(m=='play'){tee0();say('arrive')}else{overview();zoom=.86;start40()}}
for(const k of['shape','play','test'])$('m-'+k).onclick=()=>go(k);
$('light').onclick=()=>{lightI=(lightI+1)%G.LIGHTS.length;$('light').textContent=G.LIGHTS[lightI].n;lt=3};let lt=0;
$('mute').onclick=()=>{sound=!sound;audio();if(master)master.gain.value=sound?.5:0;$('mute').textContent=sound?'Sound on':'Sound off'};
// ---------- fingers and mouse
const pts=new Map(),ray=new T.Raycaster(),nd=new T.Vector2();let two=null;
function pick(e){nd.set(e.clientX/innerWidth*2-1,1-e.clientY/VH()*2);ray.setFromCamera(nd,cam);const o=ray.ray.origin,d=ray.ray.direction;let t=0,p=0;for(let i=0;i<900;i++){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(y<-8)return null;const h=L.off(x,z)?-99:Math.max(at(x,z),0);if(y<h){for(let q=0;q<8;q++){const m=(p+t)/2;o.y+d.y*m<Math.max(at(o.x+d.x*m,o.z+d.z*m),0)?t=m:p=m}return[o.x+d.x*t,o.z+d.z*t]}p=t;t+=y>20?Math.max(1,(y-19)/-d.y*.9):.7}return null}
const c=$('c');c.addEventListener('contextmenu',e=>e.preventDefault());
c.addEventListener('pointerdown',e=>{audio();try{c.setPointerCapture(e.pointerId)}catch{}pts.set(e.pointerId,{x:e.clientX,y:e.clientY,orbit:e.button==2||e.shiftKey});
  if(pts.size==2){if(brushing){brushing=null;G.dressGrass()}if(aim){aim=null;dots.count=keep;ring.visible=false;$('power').hidden=true}two=pair();return}
  const o=pts.get(e.pointerId);if(mode=='shape'&&tool!='look'&&!o.orbit){const h=pick(e);if(h){snap();brushing={h,first:true,s:0}}else o.orbit=true}else if(mode=='play'&&P.st=='ready'&&!o.orbit)aim={x:e.clientX,y:e.clientY,a:P.a,p:0};else o.orbit=true});
const pair=()=>{const[a,b]=[...pts.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:zoom,yaw:goal.yaw,pitch:goal.pitch}};
c.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId);if(!o){if(mode=='shape'&&tool!='look'){const h=pick(e);G.U.brush.value.set(h?h[0]:0,h?h[1]:0,h?RAD[tool]:0)}return}
  const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;
  if(two&&pts.size==2){const n=pair();zoom=cl(two.z*two.d/Math.max(n.d,20),.22,1.25);goal.yaw=two.yaw-(n.x-two.x)*.006;goal.pitch=cl(two.pitch+(n.y-two.y)*.004,.16,1.4);return}
  if(aim){P.a=aim.a-(e.clientX-aim.x)*.0032;aim.p=cl((e.clientY-aim.y)/Math.min(230,(innerHeight-aim.y-12)*.95));stand();aim.p>.03?drawAim():(dots.count=keep,ring.visible=false)}
  else if(brushing){const h=pick(e);if(h){brushing.h=h;brushing.moved=true}}
  else if(o.orbit){goal.yaw-=dx*.006;goal.pitch=cl(goal.pitch+dy*.004,.16,1.4)}});
const up=e=>{pts.delete(e.pointerId);if(pts.size<2)two=null;if(aim){if(aim.p>.03&&e.type=='pointerup')hit();else{aim=null;dots.count=keep;ring.visible=false;$('power').hidden=true}}if(brushing){brushing=null;G.refresh();if(e.pointerType!='mouse')G.U.brush.value.z=0}};
c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
c.addEventListener('wheel',e=>{e.preventDefault();zoom=cl(zoom*Math.exp(e.deltaY*.0012),.22,1.25)},{passive:false});
c.addEventListener('keydown',e=>{if(e.key=='z'&&undo.length)restore(undo.pop());const k={ArrowLeft:-.12,ArrowRight:.12}[e.key];if(k)goal.yaw+=k});
// ---------- main loop, dropping resolution if the device struggles
let last=performance.now(),slow=0,fr=0;
function frame(now){const dt=Math.min((now-last)/1000,.1);slow=slow*.95+(now-last)*.05;last=now;time+=dt;if(++fr>90&&slow>27&&quality<2){quality++;fr=0;R.setPixelRatio(quality==1?Math.min(devicePixelRatio,1.4):1);size()}
  if(brushing){const b=brushing,[x,z]=b.h;G.U.brush.value.set(x,z,RAD[tool]);if(b.first||b.moved||tool=='raise'||tool=='dig')shape(x,z,dt,b.first);b.first=b.moved=false;if((b.s+=dt)>.16){b.s=0;G.dressGrass();sfx.dig()}}
  if(live)fly(dt);if(test)run40(dt);if(lt>0){lt-=dt;G.light(lightI,1-Math.exp(-dt*3))}
  G.animate(time,dt,calm);placeCam(calm?1:1-Math.exp(-dt*(live?5:3.2)));R.render(scene,cam)}
size();if(!calm)Object.assign(view,goal,{yaw:goal.yaw-1.1,pitch:goal.pitch-.25,dist:goal.dist*1.25});mode='shape';$('m-shape').setAttribute('aria-pressed',true);tools();ball.visible=G.golfer.visible=false;$('say').textContent=TIPS.hello;R.setAnimationLoop(frame);
window.golf={go,P,goal,view,L,G,judge,setLight:i=>{lightI=i;G.light(i)},snapCam(){Object.assign(view,goal)},shape(k,x,z,n=1){tool=k;for(let i=0;i<n;i++)shape(x,z,.1,i==0);G.refresh()},aim(a,p){aim={p};P.a=a;hit()},crowd:()=>G.scene.children.length,run(s){for(let i=0;i<s*30;i++){if(live)fly(1/30);if(test)run40(1/30)}},state:()=>({st:P.st,n:P.n,x:P.x,z:P.z,test:test&&test.done})};
