// The empire: land market, live auctions, rival companies and the clubs you own. Numbers from the existing game (balance.json, rivals.json).
import{PLOTS,CITIES}from'./data.js';
import*as B from'./club.js';
const{S}=B,R=Math.random,rr=(a,b)=>a+(b-a)*R(),ri=(a,b)=>Math.floor(rr(a,b+1)),pick=a=>a[R()*a.length|0],k1=v=>Math.round(v/1000)*1000,cl=(v,a,b)=>v<a?a:v>b?b:v;
const gbp=v=>'£'+Math.round(v).toLocaleString('en-GB');
export const RIVALS=[
 {id:'meridian',n:'Meridian Capital',s:'Meridian',c:'#6A55A8',about:'Buys up the home counties. Pays over the odds for prestige.',cash:1200000,mul:[1.05,1.4],target:4.3,max:5,start:['harpenden'],wants:p=>p.wealth>=1.2||p.prestige>=1.45},
 {id:'hollingworth',n:'Hollingworth Estates',s:'Hollingworth',c:'#9A5B26',about:'Old money. Fiercely protective of the north and Scotland.',cash:700000,mul:[.95,1.25],target:4.1,max:4,start:['irvine'],wants:p=>p.lat>=54||p.land=='links'&&p.prestige>=1.4},
 {id:'granite',n:'Granite Leisure',s:'Granite',c:'#55636B',about:'A budget chain. Cheap nine holers and cheaper burgers.',cash:400000,mul:[.9,1.1],target:3,max:5,start:['peak','sutton'],wants:(p,g)=>g<=120000&&(p.holes==9||g<=80000)}];
export const E={clubs:{},rival:{},list:{},owned:{},news:[],mult:{},cool:{},day:0,nextList:3,nextAdmin:12,here:null};
export const plot=id=>PLOTS.find(p=>p.id==id),rivalOf=id=>RIVALS.find(r=>r.id==id);
const news=t=>{E.news.unshift({day:E.day,t});E.news.length=Math.min(E.news.length,40);E.latest=t};
const km=(a,b)=>Math.hypot((a.lat-b.lat)*111,(a.lon-b.lon)*111*Math.cos((a.lat+b.lat)/2*Math.PI/180));
export const price=id=>{const p=plot(id);return Math.round((p.holes==18?150000:70000)*p.wealth**1.8*(.6+.4*p.prestige)*(E.mult[id]||1)/5000)*5000};
const adminPrice=id=>k1(price(id)*1.1+plot(id).holes*2400);
const free=p=>!E.clubs[p.id]&&!E.owned[p.id]&&!E.list[p.id],count=r=>Object.values(E.owned).filter(o=>o.r==r).length;
// Where a course sits decides what surrounds it: coast, city skyline, town or open country.
export function setting(p){if(p.land=='links')return{k:'coast'};const c=CITIES.map(([n,lat,lon])=>({n,d:km(p,{lat,lon})})).sort((a,b)=>a.d-b.d)[0],r=c.n=='London'?62:40;if(p.land!='moor'&&c.d<r&&c.n!='Inverness')return{k:'city',near:c.n};return{k:p.land=='moor'?'hills':p.demand>=3?'town':'country',near:c.n}}
function list(id,built=false,inDays){const p=plot(id),g=built?adminPrice(id):price(id),kind=!built&&g<90000&&p.prestige<1.3?'quiet':'auction',l={id,kind,g,built,day:E.day,disc:1,going:false,rivals:[],talk:[]};
  if(kind=='auction'){l.closes=E.day+(inDays??ri(5,9));for(const r of RIVALS){const w=count(r.id)<r.max&&r.wants(p,g)&&R()<.55;if(w)l.rivals.push(r.id);if(w!=(R()<.15))l.talk.push(r.id)}}else l.ends=E.day+ri(8,14);E.list[id]=l;return l}
export const ask=l=>k1(l.g*l.disc);
export function start(){for(const r of RIVALS){E.rival[r.id]={cash:r.cash,next:0};for(const id of r.start)if(plot(id))E.owned[id]={r:r.id,rep:r.target-.4+R()*.3}}
  const pool=PLOTS.filter(p=>free(p)&&!p.reserve).sort(()=>R()-.5);pool.slice(0,14).forEach(p=>list(p.id,false,ri(3,16)));starters();E.nextList=ri(2,4);E.nextAdmin=ri(8,14);E.news.length=0;news('Land for sale across Britain. Cheap up north.')}
function starters(){const q=Object.values(E.list).filter(l=>l.kind=='quiet').length;if(q<2)PLOTS.filter(p=>free(p)&&p.prestige<1.3&&price(p.id)<90000).sort((a,b)=>price(a.id)-price(b.id)).slice(0,2-q).forEach(p=>list(p.id))}
// ---------- auctions. Every bidder has a private limit; the reserve is 90% of the guide.
export function openSale(l){const p=plot(l.id),step=Math.max(1000,k1(l.g*.04));return{l,p,step,reserve:k1(l.g*.9),price:0,who:null,next:k1(l.g*.7),quiet:0,log:[],done:false,
  b:l.rivals.map(id=>{const r=rivalOf(id),max=Math.min(k1(l.g*rr(...r.mul)),E.rival[id].cash);return count(id)<r.max&&max>=l.g*.7?{id,n:r.s,c:r.c,max,poker:rr(.94,1.09),out:false}:null}).filter(Boolean)}}
export function bid(a,who,v){a.price=v;a.who=who;a.next=v+a.step;a.quiet=0;a.log.unshift({who,v})}
export function yourBid(a,jump){const v=a.next+(jump?a.step*3:0);if(a.who=='you'||v>S.cash)return false;if(jump)for(const b of a.b)if(!b.out)b.max*=rr(.9,1);bid(a,'you',v);return true}
// How a rival looks: 0 comfortable, 1 uneasy, 2 sweating. Everybody bluffs a little, so it is a hint and not a promise.
export const mood=(a,b)=>{const r=(b.max*b.poker-a.next)/a.l.g;return b.out||r<.05?2:r<.2?1:0};
// Once a lot, stare at somebody. Usually it rattles them. Sometimes it makes them cross.
export function stare(a,id){const b=a.b.find(b=>b.id==id);if(a.stared||a.done||!b||b.out)return null;a.stared=true;const won=R()<.64;b.max*=won?rr(.85,.94):rr(1.03,1.09);return won}
// One beat of the saleroom: somebody bids, or the hammer gets closer.
export function beat(a){if(a.done)return'done';for(const b of a.b)if(!b.out&&b.max<a.next&&a.who!=b.id){b.out=true;return{drop:b}}
  const c=a.b.filter(b=>!b.out&&b.id!=a.who);if(c.length&&R()<.8){const b=pick(c),j=R()<.12&&b.max>=a.next+a.step*2;bid(a,b.id,a.next+(j?a.step*2:0));return{bid:b,jump:j}}
  if(c.length)return'wait';a.quiet++;if(a.quiet<3)return a.quiet==1?'once':'twice';a.done=true;return'sold'}
export function settle(a){const{l,p}=a;delete E.list[l.id];if(!a.who||a.price<a.reserve){const q=E.list[l.id]={...l,kind:'quiet',disc:.88,going:false,ends:E.day+ri(6,12)};news(`${p.name} fails to sell. Yours for ${gbp(ask(q))} if you want it.`);return'unsold'}
  if(a.who=='you'){S.cash-=a.price;news(`${p.name} sold to you for ${gbp(a.price)}. Rumours of big plans.`);acquire(l.id,l.built,a.price);return'won'}
  rivalBuys(a.who,l.id,a.price,l.built?2.7:2.4);news(`${p.name} goes to ${rivalOf(a.who).n} for ${gbp(a.price)}.`);return'lost'}
function rivalBuys(r,id,v,rep){E.rival[r].cash-=v;E.rival[r].next=E.day+ri(20,40);E.owned[id]={r,rep}}
export function buy(l){const v=ask(l);if(S.cash<v)return false;S.cash-=v;delete E.list[l.id];news(`${plot(l.id).name} is yours for ${gbp(v)}.`);acquire(l.id,l.built,v);return true}
function acquire(id,built,paid){const p=plot(id);E.clubs[id]={id,p,paid,built,since:E.day,hist:[],S:B.fresh1(p.holes,built?{club:1,rep:2.4,cond:55}:{club:0,rep:2,cond:85}),land:null}}
export const competition=id=>{let f=1;const p=plot(id);for(const[o,c]of Object.entries(E.owned)){const d=km(p,plot(o));if(d<100)f*=1-.2*c.rep/5*(1-d/100)}return f};
// ---------- a new day everywhere: other clubs trade, prices drift, land comes and goes, rivals act
const SHARED=['cash','date','day','min','wx','next'];
export const stash=c=>{const o={...S};for(const k of SHARED)delete o[k];c.S=o},load=c=>{const c0=c.S;Object.assign(S,c0,{market:c.p,comp:competition(c.id),clubs:Object.keys(E.clubs).length})};
export function trade(){const now=E.here&&E.clubs[E.here];if(now)stash(now);let sum=0;for(const c of Object.values(E.clubs)){if(c==now)continue;load(c);const r=B.autoDay();c.last=r.net;c.hist.push(r.net);sum+=r.net;stash(c)}if(now)load(now);return sum}
export function morning(){E.day++;if(!E.here||!E.clubs[E.here])S.next=B.forecast();B.dawn();
  for(const p of PLOTS)if(!E.clubs[p.id]&&!E.owned[p.id])E.mult[p.id]=cl((E.mult[p.id]||1)*(1+(R()+R()-1)*.03),.8,1.35);
  for(const l of Object.values(E.list)){if(l.kind=='auction'&&l.closes<E.day||l.kind=='auction'&&l.closes==E.day&&!l.going){const a=openSale(l);while(beat(a)!='sold');settle(a)}
    else if(l.kind=='quiet'&&E.day>=l.ends){delete E.list[l.id];E.cool[l.id]=E.day+ri(8,20);news(pick([`Withdrawn: ${plot(l.id).name}. The owners have had second thoughts.`,`Off the market: ${plot(l.id).name}. Planning trouble, apparently.`]))}}
  const pool=()=>PLOTS.filter(p=>free(p)&&(E.cool[p.id]||0)<=E.day);
  if(E.day>=E.nextList){for(let i=R()<.35?2:1;i--;){const q=pool();if(!q.length)break;const p=pick(q);E.mult[p.id]=rr(.85,1.25);const l=list(p.id);news(`New to market: ${p.name}, ${p.area}. ${l.kind=='quiet'?'Asking':'Guide'} ${gbp(l.g)}.`)}E.nextList=E.day+ri(2,4)}
  if(E.day>=E.nextAdmin){const q=pool();if(q.length){const p=pick(q),l=list(p.id,true,6);news(`${p.name} golf club goes into administration. Auction in 6 days, guide ${gbp(l.g)}.`)}E.nextAdmin=E.day+ri(12,20)}
  for(const[id,o]of Object.entries(E.owned)){const r=rivalOf(o.r),p=plot(id);o.rep=cl(o.rep+(r.target-o.rep)*.04+(R()+R()-1)*.05,1,5);E.rival[r.id].cash+=(p.holes==18?2600:1200)*p.wealth*o.rep/4;if(R()<(r.target<=3?.008:.003)){delete E.owned[id];const l=list(id,true,6);news(`${r.n} puts ${p.name} up for auction. Guide ${gbp(l.g)}.`)}}
  for(const l of Object.values(E.list)){const g=RIVALS[2];if(l.kind=='quiet'&&ask(l)<=150000&&count(g.id)<g.max&&E.rival[g.id].next<=E.day&&E.rival[g.id].cash>=ask(l)&&R()<.02){delete E.list[l.id];rivalBuys(g.id,l.id,ask(l),2.5);news(`Granite Leisure snaps up ${plot(l.id).name}. Expect a burger van by the weekend.`)}}
  starters()}
export const today=()=>Object.values(E.list).filter(l=>l.kind=='auction'&&l.going&&l.closes==E.day);
