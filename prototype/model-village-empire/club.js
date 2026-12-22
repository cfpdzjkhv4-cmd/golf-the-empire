// The business. Same rules and numbers as the existing game (balance.json): fees, demand, reviews, reputation, upkeep.
import*as L from'./land.js';
const{cl,mix}=L;
export const FAC={club:{n:'Clubhouse',lv:['Portacabin','Clubhouse','With restaurant','Grand clubhouse'],cost:[0,25000,60000,150000],bar:[.6,1,1.5,2.2],why:['More bar takings. Reputation can pass 6.','More bar takings. Reputation can pass 7.','Twice the bar takings and a clock tower.']},
 shop:{n:'Pro shop',lv:['None','Pro shop','Flagship shop'],cost:[0,15000,40000],add:[0,6,14],why:['Every golfer spends more.','Every golfer spends a lot more.']},
 range:{n:'Driving range',lv:['None','Driving range'],cost:[0,30000],why:['10% more golfers and better reviews.']},
 staff:{n:'Greenkeepers',lv:['Skeleton crew','Full team','Championship team'],cost:[0,0,0],why:['Course recovers faster. Adds to daily wages.','Course recovers fastest. Adds to daily wages.']}};
export const PRICE={fairway:.95,green:4.7,bunker:3.75,earth:1.5,tree:40,shrub:15};
const Q={design:['Brilliant design. Every hole asks a question.','Proper architecture, this. Loved every hole.'],designN:['Every hole looks the same.','Dull layout. Nothing to think about all day.'],score:['Played out of my skin. Best course in the county.','Had a blinder. Ten out of ten.'],pens:['Lost balls everywhere. Never again.','Penalty after penalty. Who designed this?'],cond:['Greens like carpet. Immaculate.'],condN:['Course is in a right state. Bare patches everywhere.','Greens are bumpy as a farm track.'],price:['Far too pricey for what it is.','Daylight robbery at that green fee.'],cheap:["Bargain. Can't argue at that price."],club:['Lovely clubhouse. Stayed for three pints.','Great facilities. Feels like a proper club.'],rain:["Got drenched. Not the course's fault, I suppose."],meh:['Pleasant enough. Bit forgettable.','Fine. Nothing special.']};
const FIRST='Alan Brenda Colin Doreen Eric Fiona Graham Hilary Ian Janet Keith Lorna Malcolm Nora Owen Priya Roger Sheila Trevor Usha Vernon Wendy'.split(' '),LAST='Ashdown Birtwell Crabbe Dunnock Entwhistle Fothergill Gribble Hartley Inchbald Jessop Kettle Lumb Mudge Nettleship Oddy Pickles Quill Ramsbottom Sowerby Thripp Umpleby Wragg'.split(' ');
const pick=a=>a[Math.random()*a.length|0],SEASON=[.7,.72,.82,.92,1.05,1.12,1.12,1.1,1,.92,.8,.72],WX={sun:1.15,cloud:1,wind:.85,rain:.55};
export const S={};
export function career(){Object.assign(S,{cash:200000,day:0,date:new Date(2026,4,14),min:420,wx:'sun',next:'sun'})}
export const fresh1=(n,o)=>({n,rep:o.rep,cond:o.cond,fee:n==18?45:30,fac:{club:o.club,shop:0,range:0,staff:0},reviews:[],hist:[],up:null,ratings:Array(n).fill(null),book:blank()});
const blank=()=>({fees:0,bar:0,build:0,club:0,rounds:0,stars:0,rev:0,turned:0}),fresh=()=>S.book=blank();
// Course design: average hole, a lift for a standout hole and for using all three pars.
export const design=()=>{const r=S.ratings.filter(x=>x);if(!r.length)return 5;const b=Math.max(...r.map(x=>x.score));return cl(r.reduce((a,x)=>a+x.score,0)/r.length*.85+.3+.9*cl((b-5)/4),1,10)};
export const fair=()=>(20+S.rep*7)*S.market.wealth*(S.n==18?1.6:1)*(.8+design()*.045);
const priceF=()=>cl(1.5-S.fee/fair()*.6,.15,1.5);
export const perHour=()=>(.8+.3*S.market.demand)*S.comp*3*(.5+S.rep/5)*priceF()*WX[S.wx]*(S.fac.range?1.1:1)*(.75+design()*.06)*SEASON[S.date.getMonth()]*([1.35,1,1,1,1,1.1,1.35][S.date.getDay()]);
export const upkeep=()=>{let f=0,g=0,b=0;for(let i=0;i<L.M.length;i+=8){f+=L.M[i]>127;g+=L.M[i+1]>127;b+=L.M[i+2]>127}const k=2/32;return S.up=Math.round(60+12*S.n+f*k*.15+g*k*.8+b*k*.2)};
export const wages=()=>S.fac.staff*(S.n==18?160:90);
// Pro, bar staff, rates and insurance. Bigger empires carry a head office too: each extra club adds 6%.
export const staffing=()=>Math.round(((S.n==18?2100:1150)+S.fac.club*170)*(1+.06*Math.max(0,(S.clubs||1)-1)));
export function ceiling(){const d=design(),f=S.fac;if(f.club<1||S.cond<70)return[3,'a clubhouse and condition of 70% or better'];if(d<6.5||f.club<2)return[3.5,'course design of 6.5 and a clubhouse with restaurant'];return[4,S.n==9?'eighteen holes':'design of 7.5 and hosting the County Amateur']}
export const pay=(k,v)=>{S.cash+=v;if(k in S.book)S.book[k]+=v};
// A golfer finishes: they spend at the bar and write a review.
export function review(g){const d=design(),over=g.score/S.n-g.par/S.n-mix(2,.35,g.skill),fr=fair()*1.1;
  const f=[['design',(d-5)*.34],['score',over<=-.15?.6:over<.2?.2:over<.6?0:over<1?-.4:-.8],['pens',-Math.min(1.2,g.lost/S.n*18*.12)],['cond',(S.cond-70)/30*.5],['club',S.fac.club*.1+S.fac.range*.2+S.fac.shop*.05],['pretty',.3+.25*(S.market.prestige-1)]];
  if(S.wx=='rain')f.push(['rain',-.25]);if(S.fee>fr)f.push(['price',-(S.fee-fr)/(fr*.25)*.5]);if(S.fee<fr*.6)f.push(['cheap',.3]);
  let v=2.2+(Math.random()-.5)*.6;for(const[,x]of f)v+=x;v=cl(v,1,5);const stars=Math.floor(v+.5),bad=f.filter(x=>x[1]<0).sort((a,b)=>a[1]-b[1])[0],good=f.filter(x=>x[1]>0&&Q[x[0]]).sort((a,b)=>b[1]-a[1])[0];
  let k=v<3&&bad?bad[0]:good?.[0]??'meh';if(v<3&&(k=='cond'||k=='design'))k+='N';
  const bar=Math.round((10+stars*3)*FAC.club.bar[S.fac.club]+FAC.shop.add[S.fac.shop]);pay('bar',bar);S.cond=cl(S.cond-(S.n==18?.02:.03),20,100);
  S.book.rounds++;S.book.stars+=v;S.book.rev++;const r={who:pick(FIRST)+' '+pick(LAST),stars,score:g.score,par:g.par,q:pick(Q[k]||Q.meh),wk:g.worst};S.reviews.unshift(r);S.reviews.length=Math.min(S.reviews.length,30);return{bar,stars,r}}
export const forecast=()=>Math.random()<.22?'rain':Math.random()<.4?'cloud':Math.random()<.15?'wind':'sun';
export function close(away){const b=S.book,u=staffing()+(away?S.up??60+20*S.n:upkeep()),w=wages(),was=S.rep;S.cash-=u+w;const avg=b.rev?b.stars/b.rev:0,[cap]=ceiling();if(b.rev>=3)S.rep=cl(S.rep+(Math.min(avg,5)-S.rep)*.07,0,Math.max(cap,0));
  S.cond=cl(S.cond+[3,7,12][S.fac.staff]-(S.wx=='rain'?3:0),20,100);const net=b.fees+b.bar-b.build-b.club-u-w;if(!away)S.next=forecast();S.hist.push(net);return{...b,u,w,net,avg,was}}
export function dawn(){S.date=new Date(S.date.getTime()+864e5);S.day++;S.min=420;S.wx=S.next;fresh()}
// A day at a club you are not looking at: the same demand, takings and reviews, worked out in one go.
export const CAP={9:46,18:40}; // most groups the first tee can send out in a day
export function autoDay(){const g=Math.min(perHour()*10,CAP[S.n]),r=Math.round(g*2.7),k=Math.min(14,r);S.book.fees=r*S.fee;for(let i=0;i<k;i++){const skill=cl(.12+Math.random()*.75);review({skill,par:S.n*4,score:S.n*(4+mix(2,.35,skill)+(Math.random()-.45)*.8),lost:Math.random()*S.n*.12,worst:Math.random()*S.n|0})}
  if(k){const f=r/k,b=S.book.bar;S.cash+=r*S.fee+b*(f-1);S.book.bar=b*f;S.cond=cl(S.cond-(r-k)*(S.n==18?.02:.03),20,100);S.book.rounds=r}const o=close(true);fresh();return o}
