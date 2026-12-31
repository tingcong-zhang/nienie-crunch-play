// 捏捏治愈屋 · local audio, single-player
(function(){
'use strict';
const native=typeof tt!=='undefined' && typeof tt.createCanvas==='function';
const create=()=>native?tt.createCanvas():document.createElement('canvas');
const screen=native?create():document.querySelector('canvas'), c=screen.getContext('2d');
const off=(w,h=w)=>{const a=create();a.width=w;a.height=h;return a};
const PI=Math.PI,T=2*PI,{sqrt,sin,cos,abs,max,min,floor,exp,hypot,random}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const toys=[
 {name:'草莓大福',fill:'草莓酱',col:[225,37,65],cream:[255,223,212],box:[26,17,400,412],w:271,h:280,soft:1.18},
 {name:'猫咪肉垫',box:[455,27,420,395],w:285,h:268,soft:1.04},
 {name:'吐司面包',fill:'蜂蜜',col:[238,142,22],cream:[255,236,193],box:[902,30,410,395],w:260,h:251,soft:.94},
 {name:'溏心荷包蛋',fill:'流心蛋黄',col:[255,139,3],cream:[255,247,226],box:[1342,15,420,416],w:286,h:283,soft:1.09},
 {name:'焦糖布丁',box:[13,482,417,380],w:289,h:263,soft:1.02},
 {name:'透明果冻',box:[458,458,407,405],w:260,h:259,soft:1.19},
 {name:'小仓鼠',box:[890,461,433,398],w:288,h:265,soft:.83},
 {name:'奶油小熊',box:[1380,452,343,419],w:237,h:290,soft:1.15}
];
let idx=0,toy=toys[0],ready=false,opened=0,mode='',since=0,reveal=-1,actions=[],changed=true;
let width,height,scale,left,top,H,cy,D,btnY,hdr,safe,pressed='',pressedID=null;
// Real foley from the four supplied recordings. One continuous bed per exposed material.
const effects=(()=>{
 const tracks=/*EMBED_AUDIO*/{},cache={},active=new Set(),beds=new Map(),seq={};
 const pref='squish-craft-muted-v1';
 let ctx,bus,muted=false,lastHit=0,lastFilm=0,lastMove=0,speed=0,timer=0,previewTimer=0,laugh=[];
 try{muted=(native?tt.getStorageSync(pref):localStorage.getItem(pref))==='1'}catch(e){}
 if(!native)try{
  const Engine=window.AudioContext||window.webkitAudioContext;
  ctx=new Engine({latencyHint:'interactive'});
  bus=ctx.createDynamicsCompressor();bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=3.6;
  bus.attack.value=.005;bus.release.value=.15;bus.connect(ctx.destination);
  for(const key in tracks){
   const s=atob(tracks[key]),d=new Uint8Array(s.length);
   for(let j=0;j<s.length;j++)d[j]=s.charCodeAt(j);
   ctx.decodeAudioData(d.buffer,b=>cache[key]=b,()=>{})
  }
 }catch(e){}
 function enable(){if(!muted&&ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})}
 function source(key,vol,pitch,loop=false,offset=0){
  if(muted)return;
  let obj;
  if(!native&&ctx&&cache[key]){
   const s=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime;
   s.buffer=cache[key];s.loop=loop;s.playbackRate.value=pitch;g.gain.value=loop?0:vol;
   s.connect(g);
   if(loop){
    const tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=bag?2700:4400;tone.Q.value=.31;g.connect(tone);tone.connect(bus)
   }else g.connect(bus);
   obj={set(v,r,t=.045){
     const at=ctx.currentTime;
     g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(v,at,t);
     if(r)s.playbackRate.setTargetAtTime(r,at,.09);
     if(loop&&v)g.gain.setTargetAtTime(0,at+.09,.032)
    },
    fade(t){obj.set(0,null,t*.24);try{s.stop(ctx.currentTime+t)}catch(e){}}};
   s.onended=()=>{active.delete(obj);s.disconnect();g.disconnect()};
   s.start(now,s.buffer.duration*offset);
  }else if(native&&tt.createInnerAudioContext){
   const s=tt.createInnerAudioContext();let fin=false,frame,level=loop?0:vol;
   function destroy(){if(fin)return;fin=true;clearInterval(frame);active.delete(obj);s.destroy()}
   s.onEnded(destroy);s.onError(destroy);s.src='sfx/'+key+'.mp3';s.loop=loop;s.volume=level;
   try{s.playbackRate=pitch}catch(e){}
   obj={set(v,r,t=.045){if(fin)return;clearInterval(frame);
     frame=setInterval(()=>{level+=(v-level)*min(1,.016/t);if(abs(v-level)<.006){level=v;clearInterval(frame)}s.volume=clamp(level)},16)},
    fade(t){obj.set(0,null,t*.24);setTimeout(destroy,t*1000)}};
   s.play();if(loop)obj.set(vol,pitch)
  }else return;
  active.add(obj);return obj
 }
 function release(){
  clearTimeout(timer);lastMove=speed=0;
  for(const v of beds.values())v.fade(.108);
  beds.clear()
 }
 function stop(){
  release();lastHit=0;queueUntil=0;for(const id of delays)clearTimeout(id);delays.clear();clearTimeout(previewTimer);laugh.forEach(clearTimeout);laugh=[];
  for(const o of active)o.fade(.055)
 }
 function toggle(){
  muted=!muted;stop();if(!muted)enable();
  try{if(native)tt.setStorageSync(pref,muted?'1':'0');else localStorage.setItem(pref,muted?'1':'0')}catch(e){}
 }
 function tap(id,vol,rate=1){
  const n=seq[id]=(seq[id]||0)+1;
  return source('m'+id+(n%2?'p':'q'),vol*palette[id].volume,rate*(.965+.07*random()))
 }
// Separate transients from sustained friction. Keep simultaneous contacts ordered.
 const recent={},delays=new Set();let queueUntil=0;
 function event(key,gain=1,rate=1){
  if(muted)return;
  const now=Date.now(),dt=now-(recent[key]||0);
  const total=key==='pearl'?6:key==='hard'?3:['tick','splash','honey','pops','cream'].includes(key)?2:1;
  if(key==='tick'&&dt<39||key==='hard'&&dt<52||key==='fold'&&dt<147)return;
  const index=seq[key]=((seq[key]||0)+1+floor(random()*max(1,total-1)))%total;
  const level=gain*(bag?.82:1)*(dt<90?.7:1)*(active.size>6?.61:1);
  const playOne=()=>source(key+(1+index),level,rate*(.953+random()*.092));
  if(key==='pearl'){
   if(queueUntil-now>109)return;
   const lag=max(0,queueUntil-now);queueUntil=now+lag+31;
   if(lag){
    const id=setTimeout(()=>{delays.delete(id);playOne()},lag);
    delays.add(id)
   }else playOne()
  }else playOne();
  recent[key]=now
 }
 function fractured(n){
  if(Date.now()-lastHit<86)return;
  lastHit=Date.now();
  event('hard',min(.39,.16+n*.036),[1.15,1,.84][playPlan.wall])
 }
 function play(which){
  if(muted)return;
  const now=Date.now();
  if(which==='film'){if(now-lastFilm>640){lastFilm=now;source('film'+(1+floor(random()*3)),.16,1)}return}
  if(which==='box'){tap(0,.42);return}
  if(which==='pop'){event('pearl',.55,1.11);return}
  if(now-lastHit<89)return;
  lastHit=now;
  const layer=which==='snap'?0:which==='crush'?1:2;
  const v=tap(toy.layers[layer],([.65,.46,.42][layer])*(bag?.83:1)*(beds.size?.64:1),toy.pitch*(layer===0?[1.16,1,.87][playPlan.wall]:1));
  if(layer===0&&v)v.fade(.49)
 }
 function rub(dist,blend,opened){
  if(muted||dist<.36)return;
  const now=Date.now(),dt=clamp(now-lastMove,10,98);lastMove=now;
  speed=mix(speed,clamp(dist/dt*.8),.4);
  const gain=(bag?.72:1)*(.08+.31*sqrt(speed))*(1-.32*blend)*(toy.frog?.75:1)*(recent.pearl&&now-recent.pearl<230?.52:1);
  const w=clamp(.15+blend*.64+(opened?.19:0));
  const weights=new Map();
  function add(id,k){weights.set(id,(weights.get(id)||0)+k)}
  add(toy.layers[1],1-w);add(toy.layers[2],w);
  for(const [id,weight] of weights){
   const rate=(.79+.24*speed-.052*blend+.023*sin(now*.0027+id))*toy.pitch;
   if(!beds.has(id)){
    const bed=source('m'+id+'r',0,rate,true,random()*.85);
    if(bed)beds.set(id,bed)
   }
   const v=beds.get(id);if(v)v.set(gain*palette[id].volume*sqrt(weight),rate,.032)
  }
  clearTimeout(timer);timer=setTimeout(release,native?106:175)
 }

 function preview(id){
  stop();enable();if(muted)return;
  tap(id,.79);previewTimer=setTimeout(()=>source('m'+id+'r',.32,1)?.fade(1.45),390)
 }
 return {event,fractured,stop,toggle,enable,play,rub,preview,release,get muted(){return muted}}
})();

const key='knead-craft-played-v1';
try{opened=Number(native?tt.getStorageSync(key):localStorage.getItem(key))||0}catch(e){}
function save(){opened|=1<<idx;try{if(native)tt.setStorageSync(key,opened);else localStorage.setItem(key,opened)}catch(e){}}
toys.push({name:'莓果奶霜球',fill:'莓果酱',col:[210,36,86],w:296,h:296,soft:1});
// A moulded sugar shell with an inset milk-cream rosette. Coordinates are
// normalized surface normals; two rectangular softboxes light the curved glaze.
const berry=off(400);
function makeBerry(){
 const g=berry.getContext('2d'),tile=g.createImageData(400,400),d=tile.data,rng=seed(87);
 function height(x,y){
  const r=hypot(x,y),t=Math.atan2(y,x),q=r-.50-.009*sin(9*t)-.005*sin(18*t);
  const crown=clamp(-q*6);
  const swirl=sin(8*t+r*14+sin(3*t)*.25);
  return sqrt(max(.0001,1-r*r))+.004*cos(x*15+y*18)*sin(y*9)+.012*exp(-q*q*650)
   +crown*(.033*swirl*clamp(r*5)+.065*(1-r*1.9))-.041*exp(-q*q*2400)
 }
 for(let j=0,k=0;j<400;j++)for(let i=0;i<400;i++,k+=4){
  const x=(i-201)/196,y=(j-200)/195,r=hypot(x,y),t=Math.atan2(y,x);
  const R=r+.003*sin(t*7)+.002*sin(t*13);
  if(R>=1)continue;
  const q=hypot(x,y)-.50-.009*sin(9*t)-.005*sin(18*t);
  const u=(height(x-.005,y)-height(x+.005,y))*100,v=(height(x,y-.005)-height(x,y+.005))*100;
  const nz=1/sqrt(1+u*u+v*v),nx=u*nz,ny=v*nz;
  const ndl=clamp(-.47*nx-.62*ny+.63*nz),fres=(1-nz)**2;
  const spot=(a,b,w,h,s)=>exp(-1*(((nx-a)+(ny-b)*s)/w)**2-((ny-b)/h)**2);
  const shine=spot(-.4,-.58,.26,.038,.8)*174+spot(-.4,-.58,.38,.14,.8)*49+
     spot(.56,-.38,.051,.21,-.48)*102+spot(.52,-.44,.16,.30,-.48)*33+spot(.05,.81,.36,.054,.1)*55;
  const sheen=shine+fres*74+5*(rng()-.5);
  const tone=.62+.42*ndl+.08*nz+.018*sin(t*3+r*9);
  const milk=clamp(.55-q*190);
  const base=.79+.23*ndl-.13*exp(-q*q*370);
  d[k]=mix(242*tone+sheen,255*base+sheen*.25,milk);
  d[k+1]=mix(15+54*ndl*ndl+sheen+20*fres,249*base+sheen*.32,milk);
  d[k+2]=mix(78*tone+25*ndl+sheen,237*base+sheen*.5,milk);
  d[k+3]=clamp((1-R)*160)*255;
 }
 g.putImageData(tile,0,0);
 for(let i=0;i<24;i++){
  const a=rng()*T,r=110+rng()*51;
  g.save();g.translate(200+r*cos(a),200+r*sin(a));g.rotate(a+.6);
  g.fillStyle=i%3?'#ffdf9ccc':'#ffeae9ac';
  g.beginPath();g.ellipse(0,0,.65+rng(),1.5+rng()*2,0,0,T);g.fill();g.restore()
 }
}
toys.push(
 {name:'奶油小蛙',w:296,h:296,soft:1.12,fill:'抹茶奶酱',col:[125,175,48]},
 {name:'红中麻将',w:301,h:301,soft:.77},
 {name:'星环怪咖',w:299,h:299,soft:1.05},
 {name:'蜜桃啵啵',w:294,h:294,soft:1.18,fill:'蜜桃酱',col:[248,84,91]},
 {name:'星星幽灵',w:298,h:298,soft:1.04},
 {name:'橘子水豚',w:300,h:300,soft:1.08},
 {name:'蛋仔奶蛙',w:236,h:269,soft:1.22,fill:'芒果酱',col:[246,109,8]},
 {name:'招手鼠蛙',w:246,h:284,soft:.94},
 {name:'长腿奶蛙',w:188,h:300,soft:1.04}
);
// Each row maps to two attacks and one longer texture. Compliance, reach, rate
// of softening, wet sheen, liquid mobility and loudness are independent.
const palette=[
 ['糖脆壳','#f49d52',.38,58,.76,.54,0,.88,'清脆'],
 ['冰珠胶','#8cbaef',.68,68,1.08,.94,0,.86,'弹珠'],
 ['雪花酥','#e7b87b',.56,72,.88,.23,0,.77,'酥碎'],
 ['细砂泥','#d89287',.74,56,.89,.14,0,.66,'沙沙'],
 ['云朵绵','#bcadf7',1.31,99,1.37,.12,0,.83,'蓬松'],
 ['黄油泥','#f3ce59',1.12,83,1.17,.37,0,.87,'绵密'],
 ['果冻胶','#fd91ab',1.08,91,1.14,1.1,.71,1,'黏滑'],
 ['水泡胶','#75d1df',1.26,75,1.26,1.25,1.25,.92,'流动'],
 ['糯米糍','#a4cf97',1.19,107,.92,.53,0,.97,'拉丝'],
 ['奶油霜','#eaa3ce',1.35,94,1.42,.62,.53,.97,'细腻']
].map(([name,hex,soft,reach,rate,sheen,flow,volume,desc])=>({name,hex,soft,reach,rate,sheen,flow,volume,desc,rgb:[1,3,5].map(j=>parseInt(hex.slice(j,j+2),16))}));
const recipes=[
 [2,8,6],[1,4,8],[2,4,9],[0,6,7],[0,9,5],[1,7,6],
 [3,4,5],[2,9,4],[0,9,6],[1,8,9],[0,3,1],[3,1,8],
 [1,6,7],[2,4,1],[2,5,3],[0,5,7],[1,3,4],[2,8,5]
];
toys.push(
 {name:'脆珠奶冻',w:302,h:264,soft:1.16,col:[228,47,73]},
 {name:'双色奶糖',w:304,h:230,soft:1.27},
 {name:'海盐冰沙',w:276,h:282,soft:1.21}
);
recipes.push([0,9,6],[8,8,5],[1,3,4]);
recipes[15]=[5,9,8];recipes[10]=[0,2,3];
const toyOrder=[18,19,20,15,10,8],allShapes=toyOrder.concat(toys.map((_,i)=>i).filter(i=>!toyOrder.includes(i)));
const taglines=['逐颗划爆','拉长折回','赶气开封','挤出笑窝','分区敲碎','流心卷花'];
toys.push({name:'照片捏捏',w:307,h:307,soft:1.16,fill:'果冻胶'});recipes.push([0,9,6]);
const pantry=['果珠','冰晶','脆星','黑籽','水爆珠','蜜爆珠','跳跳珠','奶盖珠'],taste=['莓果','香橙','青提','蓝莓'];
const colors=[[226,45,72],[250,124,22],[105,174,38],[109,69,212]];
/* RECIPE_CODEC */
const voiceKey='knead-studio-saved-v2',previousVoiceKey='knead-craft-saved-v1',bookKey='knead-craft-played-v1';
const copyPlan=q=>JSON.parse(JSON.stringify(q));
let shelf=[],editor=null,slot=0,tab=0,tool=0,bookTab=0,playPlan=null,prize=null;
let flash='',dismiss=0,planFrom='',savedOk=true;
function valid(q){
 return q&&Number.isInteger(q.i)&&toys[q.i]&&Array.isArray(q.layers)&&q.layers.length===3&&q.layers.every(j=>Number.isInteger(j)&&palette[j])
 &&[q.wall,q.juice,q.thread].every(n=>[0,1,2].includes(n))&&Number.isInteger(q.taste)&&colors[q.taste]&&Array.isArray(q.parts)&&q.parts.length<=24
 &&q.parts.every(a=>a&&Number.isInteger(a.k)&&pantry[a.k]&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&abs(a.x)<.5&&abs(a.y)<.5&&(a.paint==null||paintOK(a.paint)))
 &&(!q.inks||Array.isArray(q.inks)&&q.inks.length===3&&q.inks.every(v=>v==null||paintOK(v)))&&(q.i!==21||checkPicture(q.pic))
}
try{const getSaved=k=>native?tt.getStorageSync(k):localStorage.getItem(k);const data=JSON.parse(getSaved(voiceKey)||getSaved(previousVoiceKey)||'[]');shelf=data.filter(valid).slice(0,12)}catch(e){}
function notify(s){flash=s;dismiss=Date.now()+1600;changed=true}
function archivePlan(q){
 const v=packet(q);
 if(!shelf.some(a=>packet(a)===v)){
  if(shelf.length>=12){notify('配方架已满，请先移除一份');return}
  shelf.unshift(copyPlan(q))
 }
 storeShelf();notify(savedOk?'已收进图鉴的「配方」':'本次打开期间可用')
}
function storeShelf(){
 try{const s=JSON.stringify(shelf);if(native)tt.setStorageSync(voiceKey,s);else localStorage.setItem(voiceKey,s);savedOk=true}catch(e){savedOk=false}
}
function standard(i){
 const q={i,layers:recipes[i].slice(),wall:i===10?2:i===19?0:1,juice:i===8?2:1,thread:i===19?2:1,taste:i===15||i===2||i===3?1:i===9?2:0,parts:[]};
 if(i===18)for(let row=0;row<2;row++)for(let j=0;j<6;j++)q.parts.push({k:0,x:(j-2.5)*.137,y:.037+row*.185});
 if(i===20)for(let row of [-1,1])for(let col of [-1,1])for(let j=0;j<4;j++)q.parts.push({k:1,x:(col*.207+.092*cos(j*1.571+.27)),y:(row*.205+.086*sin(j*1.571+.27))});
 if(i===8)for(let j=0;j<14;j++)q.parts.push({k:3,x:.192*cos(j*T/14),y:.192*sin(j*T/14)});
 return q
}
function makeToy(i,q){
 const a=toys[i],layers=q.layers.slice(),[outer,mid,core]=layers.map(id=>palette[id]);
 const variant=layers[2]!==recipes[i][2],f=q.juice&&(variant||q.coreFlow?core.flow:a.fill);
 const hasPearls=q.parts.some(o=>liquid(o.k));
 const col=paintAt(q,2)||((i===18||variant||hasPearls||q.taste!==standard(i).taste)?colors[q.taste]:a.col||colors[q.taste]);
 return {...a,layers,outer,mid,core,soft:(.74+.26*a.soft)*mid.soft,pitch:.942+(i*7%17)*.008,
   fill:f?(variant||q.coreFlow?core.name:a.fill):'',col,
   creamRGB:paintAt(q,1)||(coreColors[i]||[251,222,210]).map((v,j)=>mix(v,mid.rgb[j],layers[1]===recipes[i][1]?0:.48)),
   shellRGB:paintAt(q,0)||(layers[0]===recipes[i][0]?sampleShell(i)||outer.rgb:outer.rgb),
   ribbonA:paintAt(q,1)||[132,226,228],ribbonB:paintAt(q,2)||[255,132,155],coloredCore:!!paintAt(q,2),
   stiff:[.64,1,1.51][q.wall],frog:i===15&&outer.soft>=.97,
   chewy:i===19||mid===palette[8]&&q.thread===2,
   sand:i===20||mid===palette[3]&&i!==10, brittle:i===10&&outer.soft<.97,
   tint:layers[0]!==recipes[i][0],volume:[0,.67,1.13][q.juice],stretch:[0,.68,1.32][q.thread]}
}
function spotOK(q,x,y){
 if(abs(x)>.46||abs(y)>.46)return false;
 const n=112,a=q.i===21?findMask(q):(stencils[q.i]||(stencils[q.i]=stencil(q.i)));
 return a[4*(floor((x+.5)*n)+n*floor((y+.5)*n))+3]>168
}
const stencils={};
function stencil(i){const c=off(112),g=c.getContext('2d');toyImage(g,i,0,0,112,112);return g.getImageData(0,0,112,112).data}
function addPiece(q,x,y,k){
 if(!spotOK(q,x,y)||q.parts.length>=24)return false;
 const item=toys[q.i],pad=k===3?12:27;
 if(q.parts.some(a=>hypot((x-a.x)*item.w,(y-a.y)*item.h)<(a.k===3?11:pad)))return false;
 q.parts.push({x,y,k});return true
}
function arrange(q,form,k){
 const prior=q.parts;q.parts=[];
 for(let j=0;j<(form===2?20:7);j++){
  const x=(j-3)*.115;
  if(form===0)addPiece(q,x,.11,k);
  else if(form===1)addPiece(q,x,2*x*x-.088,k);
  else addPiece(q,random()*.76-.38,random()*.73-.365,k)
 }
 if(!q.parts.length)q.parts=prior
}
function shuffle(i){
 const q=standard(i);
 q.wall=floor(random()*3);q.taste=floor(random()*4);q.juice=1+floor(random()*2);
 q.thread=i===19?2:floor(random()*3);
 if(![10,15,20].includes(i))q.layers[0]=[0,1,2][floor(random()*3)];
 if(i===18)arrange(q,floor(random()*3),0);
 else if(i!==20&&i!==15)arrange(q,2,[0,2,3][floor(random()*3)]);
 else if(i===15)q.layers[1]=[9,5,4][floor(random()*3)];
 return q
}
function startEditor(){
 mode='diy';effects.stop();fingers=[];grips.clear();slot=tab=tool=0;editor=copyPlan(playPlan);brush=null;historyParts=[];changed=true;flash=''
}
function applyPlan(q,source){
 flash='';mission=-1;planFrom=source;reset(q.i,q)
}
function switchPreset(dir){
 const n=toyOrder.indexOf(idx),at=n<0?(dir===1?-1:0):n;
 applyPlan(standard(toyOrder[(at+dir+toyOrder.length)%toyOrder.length]),'')
}

function sampleShell(i){
 return [[248,134,147],[236,152,168],[219,139,48],[253,169,20],[185,93,42],[84,196,225],[187,122,87],[237,175,100],[196,28,82],[99,176,75],[62,170,127],[141,107,220],[250,107,97],[125,93,212],[206,133,69],[245,177,35],[237,186,56],[241,181,41],[234,151,71],[251,156,166],[80,191,236]][i];
}
// Original confectionery surfaces, shaded from height and slope at startup.
const sculpted=[];
function prepareDesserts(){
 for(let kind=0;kind<3;kind++){
  const size=400,bake=off(size),g=bake.getContext('2d'),tile=g.createImageData(size,size),d=tile.data;
  const rand=seed(333+kind),z=field(size*size),dist=field(size*size);
  for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k++){
   const x=(i-199.5)/195,y=(j-199.5)/195,ax=abs(x),ay=abs(y);
   const a=Math.atan2(y,x),r=hypot(x,y),p=kind===0?3.45:kind===1?3.2:4;
   let h=(ax**p+ay**p)**(1/p);
   if(kind===0)h+=.008*cos(12*a)+.007*sin(8*a);
   if(kind===1)h+=.022*sin(x*6+y*2)+.025*cos(x*3-y*5);
   if(kind===2)h+=.025*cos(7*a)+.012*sin(16*a);
   dist[k]=h;
   const dome=(1-clamp(h)**(kind===0?5:3))**.58;
   let v=dome*(kind===2?.34:.39);
   if(kind===0)v+=.029*cos(18*a)*clamp((h-.62)*4)+.021*exp(-((h-.8)**2)*680);
   if(kind===1)v+=.041*cos(8*x+5*y+2*sin(y*3.1))+.011*cos(15*x+11*y+3.2*sin(3*y));
   if(kind===2)v+=.137*(1-exp(-((ax*.68+ay*.68)**2)*13))-.096*exp(-((x+.046*sin(y*5))**2)*59)-.096*exp(-((y+.04*sin(x*4))**2)*58)+rand()*.004;
   z[k]=v
  }
  for(let j=1,k=size+1;j<size-1;j++,k+=2)for(let i=1;i<size-1;i++,k++){
   const h=dist[k];if(h>=1)continue;
   const x=(i-200)/195,y=(j-200)/195,u=(z[k-1]-z[k+1])*95,v=(z[k-size]-z[k+size])*95;
   const nz=1/sqrt(1+u*u+v*v),nx=u*nz,ny=v*nz,n=clamp(.68*nz-.44*nx-.58*ny),f=(1-nz)**2;
   const shine=(a,b,c,e)=>exp(-(((nx-a)/c)**2+((ny-b)/e)**2));
   const gloss=(shine(-.24,-.38,.28,.052)*101+shine(-.55,-.26,.047,.21)*116+shine(.4,.24,.04,.31)*63+shine(-.32,-.46,.33,.27)*42+50*f);
   let red,green,blue,light=.65+.38*n+.06*nz,add=gloss;
   if(kind===0){
    const toast=clamp(.17+.58*clamp((h-.64)*3.7)+.16*sin(x*5+y)+.05*sin(y*7));
    light+=.036;red=255;green=239-67*toast;blue=205-103*toast;add+=rand()*4;
    if(rand()<.006&&h<.85)add-=rand()*38
   }else if(kind===1){
    const coil=sin(4*x+2.4*y+1.05*sin(3*y)+.34),a=clamp(.5+coil*3.7),m=exp(-coil*coil*24);
    red=mix(156,255,a)+59*m;green=mix(223,149,a)+52*m;blue=mix(230,160,a)+45*m;
    add=add*.54+28*exp(-((coil+.27)**2)*91)+rand()*6
   }else{
    const milk=clamp(.1+.56*z[k]+.12*cos(7*x-4*y)+.17*sin(3*x+10*y)+rand()*.25);
    red=53+milk*195;green=173+milk*80;blue=229+milk*37;
    add=gloss*.73+37*(rand()-.5)+(rand()<.037?rand()*88:0)
   }
   const o=k*4;d[o]=red*light+add;d[o+1]=green*light+add;d[o+2]=blue*light+add;d[o+3]=clamp((1-h)*120)*255
  }
  g.putImageData(tile,0,0);
  if(kind===2)for(let i=0;i<490;i++){
   const x=30+340*rand(),y=30+340*rand(),r=rand()**3*6+.9;if(dist[floor(x)+floor(y)*400]>.94)continue;
   g.beginPath();g.arc(x,y,r,0,T);g.fillStyle='#defcff50';g.fill();g.lineWidth=.8;g.strokeStyle='#339db549';g.stroke();
   g.beginPath();g.arc(x-1,y-1,r*.77,3.51,4.86);g.strokeStyle='#ffffffdc';g.stroke()
  }
  if(kind!==2){
   const y=kind===0?139:195;
   const oval=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,T);g.fillStyle=c;g.fill()};
   for(const s of [-1,1]){
    const x=200+40*s;oval(x,y+2,9.4,11.4,'#a04d394d');oval(x,y,8.6,10,'#51281f');oval(x-2.3,y-4,2.5,2.7,'#fff8df');
    oval(x+17*s,y+14,14,7,'#ff807596')
   }
   g.beginPath();g.moveTo(188,y+3);g.bezierCurveTo(191,y+16,209,y+16,212,y+3);g.strokeStyle='#633628';g.lineCap='round';g.lineWidth=4.9;g.stroke();
   if(kind===0)for(let j=0;j<3;j++){
    g.save();g.translate(295+j*18,82+j*12);g.rotate(-.25+j*.4);
    oval(0,0,9,4,'#fffaf4db');g.restore()
   }
  }
  sculpted.push(bake)
 }
}

const artFiles=['friends.png','naiwa1.webp','naiwa2.webp','naiwa3.webp'];
const friends=[],frogs=[];
function prepareFrogs(){
 // Select just the playable surface of the three supplied designs. The turn-
 // around's side view sets the belly-to-limb thickness ratio used for pressure.
 const windows=[[79,50,402,451],[3,5,478,550],[14,55,200,324]];
 for(let i=0;i<3;i++){
  const [x,y,w,h]=windows[i],m=off(w,h),g=m.getContext('2d');
  g.drawImage(friends[i+1],x,y,w,h,0,0,w,h);
  if(i!==1){
   const b=g.getImageData(0,0,w,h),p=b.data;
   for(let j=0;j<p.length;j+=4){
    const l=p[j+2],r=p[j],delta=r-l;
    const opaque=i===0?max(clamp((delta-72)/26),clamp((170-r)/51)):max(clamp((delta-11)/19),clamp((220-l)/50));
    p[j+3]*=i===0&&j>=w*4*(h-19)?clamp((delta-110)/35):opaque
   }
   g.putImageData(b,0,0)
  }
  const [cx,cy,r]=[[200,127,39],[209,187,37],[101,42,14]][i];
  g.save();g.translate(cx,cy);g.scale(r,r);g.beginPath();g.moveTo(-1,0);
  g.quadraticCurveTo(0,.21,1,0);g.bezierCurveTo(.74,.85,-.68,.88,-1,0);
  g.fillStyle='#663517';g.fill();g.clip();g.fillStyle='#ef8763';
  g.beginPath();g.arc(.04,.92,.57,0,T);g.fill();g.restore();
  frogs.push(m)
 }
}
function toyImage(ctx,i,x,y,w,h){
 if(i>=18)ctx.drawImage(sculpted[i-18],x,y,w,h);
 else if(i>=15)ctx.drawImage(frogs[i-15],x,y,w,h);
 else if(i>=9)ctx.drawImage(friends[0],(i-9)%3*400,floor((i-9)/3)*400,400,400,x,y,w,h);
 else if(i===8)ctx.drawImage(berry,x,y,w,h);
 else ctx.drawImage(atlas,...toys[i].box,x,y,w,h)
}

const atlas=native?tt.createImage():new Image();
const W=480,half=W/2,L=W*W,step=4,G=W/step+1,S=W/2;
const field=n=>new Float32Array(n),map=off(W),mc=map.getContext('2d',{willReadFrequently:true}),raw=off(W),rc=raw.getContext('2d',{willReadFrequently:true});
let px,out,buf,baseShadow=off(W),shadow=baseShadow.getContext('2d');
const group=new Uint16Array(L),edge=field(L),side=field(L),chips=field(L),pits=field(G*G),mx=field(G*G),my=field(G*G),mz=field(G*G),fluid=field(S*S);
let cells=[],crumbs=[],drops=[],fingers=[],count=0,running=0,age=0,stamp=0,openedShell=false;
function seed(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
// Voronoi shell. Edge distance and direction allow separate beveled walls on each shard.
function triangulate(){
 const rnd=seed(57912),q=96,K=W/q+4;
 for(let y=0;y<K;y++)for(let x=0;x<K;x++)cells.push({x:(x-2+rnd())*q,y:(y-2+rnd())*q,m:0,goal:0,r:rnd(),ox:0,oy:0});
 // Clip each shell tile to the perpendicular bisectors of its neighbours.
 // This lets a piece lift out with the exact silhouette of the hole.
 for(const a of cells){
  let p=[[-77,-77],[77,-77],[77,77],[-77,77]];
  for(const b of cells){
   const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
   if(a===b||d>90000)continue;
   const next=[];
   for(let i=0;i<p.length;i++){
    const u=p[i],v=p[(i+1)%p.length],U=dx*u[0]+dy*u[1]-d/2,V=dx*v[0]+dy*v[1]-d/2;
    if(U<=0)next.push(u);
    if((U>0)!==(V>0)){const t=U/(U-V);next.push([mix(u[0],v[0],t),mix(u[1],v[1],t)])}
   }
   p=next;
  }
  a.poly=p;
 }
 for(let y=0,k=0;y<W;y++)for(let x=0;x<W;x++,k++){
  const sx=x+1.6*sin(y*.199+x*.08)+.63*sin(y*.43-x*.21)+.3*sin(y*.79);
  const sy=y+1.35*sin(x*.18-y*.07)+.52*sin(x*.52+y*.24)+.3*sin(x*.93);
  let i0=floor(y/q)*K+floor(x/q),near=1e6,next=1e6,j=0,b=0;
  for(let a=0;a<5;a++)for(let t=i0+a*K;t<i0+a*K+5;t++){
   const u=cells[t],d=(sx-u.x)**2+(sy-u.y)**2;
   if(d<near){b=j;next=near;near=d;j=t}else if(d<next){next=d;b=t}
  }
  const u=cells[j],v=cells[b],dx=v.x-u.x,dy=v.y-u.y,inv=1/max(.1,sqrt(dx*dx+dy*dy));
  group[k]=j;edge[k]=.5*(next-near)*inv+.39*(rnd()-.5);side[k]=-(dx+dy)*inv*.71;chips[k]=rnd()-.5;
 }
}
function reset(i,q=standard(i)){
 playPlan=copyPlan(q);idx=i;toy=makeToy(i,q);flash='';canvasPen=null;mode='';count=0;fingers=[];crumbs=[];drops=[];running=0;pits.fill(0);fluid.fill(0);
 effects.stop();
 lastStage=0;
 for(let v of cells)v.goal=v.m=v.ox=v.oy=v.delay=v.loose=v.stage=0;
 openedShell=false;
 rc.clearRect(0,0,W,W);
 const w=toy.w*1.28,h=toy.h*1.28;
 if(q.i===21||paintAt(q,0)||toy.tint)rc.drawImage(painted(q),half-w/2,half-h/2,w,h);
 else toyImage(rc,i,half-w/2,half-h/2,w,h);
 px=rc.getImageData(0,0,W,W).data;
 // Remove stray subpixel alpha at atlas borders.
 for(let k=0;k<L;k++)if(px[4*k+3]<42)px[4*k+3]=0;
 out=mc.getImageData(0,0,W,W);buf=out.data;buf.set(px);mc.putImageData(out,0,0);
 shadow.clearRect(0,0,W,W);shadow.drawImage(map,0,0);
 shadow.globalCompositeOperation='source-in';shadow.fillStyle='#492337';shadow.fillRect(0,0,W,W);shadow.globalCompositeOperation='source-over';
 cleanMix();clearWrap();seedDough();prepMatter();save();age=0;changed=true;
}
function fracture(x,y,size,deep=false){
 let fresh=0;
 for(const a of cells){
  const dx=a.x-x,dy=a.y-y,d=sqrt(dx*dx+dy*dy);
  if(d>size*1.55||a.x<0||a.y<0||a.x>=W||a.y>=W)continue;
  if(d<size*.57)a.stage=max(a.stage,deep?2:1);
  if(px[(floor(a.y)*W+floor(a.x))*4+3]<90&&d>28)continue;
  const angle=Math.atan2(dy,dx);
  const reach=size*(1+.13*sin(angle*5+x*.021)+.12*cos(angle*3+y*.027));
  const detach=d<reach*(deep?.58:.35)+a.r*14||a===cells[group[floor(y)*W+floor(x)]];
  const v=detach?1:clamp(1.21-d/reach+(a.r-.5)*.43,0,.84);
  if(d<reach*.73)a.stage=max(a.stage,deep?2:1);
  if(v>a.goal){
   if(a.goal<.2&&v>.2)fresh++;
   a.goal=v;a.ox=dx/(d+1);a.oy=dy/(d+1);a.delay=d*.00112+a.r*.024;
  }
 }
 if(fresh>0||deep)dirty=true;
 return fresh;
}
function lift(a){
 const angle=Math.atan2(a.oy,a.ox)+(a.r-.5)*.63,speed=32+random()*52;
 let near=beads[0],d=Infinity;
 for(const b of beads){const q=(b.u-a.x)**2+(b.v-a.y)**2;if(q<d){near=b;d=q}}
 const shard={x:a.x+near.x-near.u,y:a.y+near.y-near.v,sx:a.x,sy:a.y,r:65,z:0,vx:cos(angle)*speed,vy:sin(angle)*speed,vz:94+random()*44,
  rot:0,spin:(random()-.5)*3.6,flip:random()*5+4,tilt:0,poly:a.poly,tile:true,level:0,
  wait:Infinity,limit:0};
 crumbs.push(shard);a.loose=1;
}
// Keep the actual polygon and its texture coordinates when breaking a flake.
// Split perpendicular to the longest span so narrow chips also crumble.
function cutFlake(a){
 const p=a.poly;
 let span=0,angle=0,cx=0,cy=0;
 for(const s of p){
  cx+=s[0];cy+=s[1];
  for(const t of p){
   const x=t[0]-s[0],y=t[1]-s[1],d=x*x+y*y;
   if(d>span){span=d;angle=Math.atan2(y,x)}
  }
 }
 if(span<115||p.length<3)return null;
 cx/=p.length;cy/=p.length;angle+=(random()-.5)*1.25;
 const nx=cos(angle),ny=sin(angle),offset=nx*cx+ny*cy+(random()-.5)*sqrt(span)*.145;
 const halves=[[],[]];
 for(let i=0;i<p.length;i++){
  const u=p[i],v=p[(i+1)%p.length];
  const h=nx*u[0]+ny*u[1]-offset,k=nx*v[0]+ny*v[1]-offset;
  halves[h>0?1:0].push(u);
  if((h>0)!==(k>0)){
   const f=h/(h-k),point=[mix(u[0],v[0],f),mix(u[1],v[1],f)];
   halves[0].push(point);halves[1].push(point);
  }
 }
 if(halves.some(poly=>poly.length<3))return null;
 const pieces=[];
 for(let j=0;j<2;j++){
  const poly=halves[j];let dx=0,dy=0;
  for(const u of poly){dx+=u[0];dy+=u[1]}
  dx/=poly.length;dy/=poly.length;
  const local=poly.map(u=>[u[0]-dx,u[1]-dy]);
  const radius=max(...local.map(u=>hypot(...u)));
  const u=cos(a.rot),v=sin(a.rot),kick=(j?1:-1)*(26+random()*52),level=a.level+1;
  pieces.push({poly:local,r:radius,x:a.x+u*dx-v*dy*.86,y:a.y+v*dx+u*dy*.86,z:a.z+1,
    sx:a.sx+dx,sy:a.sy+dy,rot:a.rot,spin:a.spin*.33+(random()-.5)*7,flip:6+random()*7,tilt:0,
    vx:a.vx*.58+kick*(nx*u-ny*v),vy:a.vy*.58+kick*(nx*v+ny*u),vz:max(0,a.vz*.48)+43+random()*52,
    level,tile:true,wear:a.wear||0,ground:a.ground,buried:a.buried||0,limit:a.limit,wait:level<a.limit?.08+random()*.115:Infinity});
 }
 return pieces;
}
function crushAt(x,y,r,limit){
 for(const a of crumbs){
  if(!a.tile||a.level>=limit)continue;
  const d=hypot(a.x-x,a.y-y);
  if(d>r)continue;
  a.limit=max(a.limit,limit);a.wait=min(a.wait,.016+d*.00097+random()*.045);
 }
}
function splitNearby(dt){
 const result=[];
 for(const a of crumbs){
  if(a.tile&&a.wait<Infinity){
   a.wait-=dt;
   if(a.wait<=0){
    a.wait=Infinity;
    dirty=true;const pieces=cutFlake(a);
    if(pieces){result.push(...pieces);continue}
   }
  }
  result.push(a);
 }
 if(result.length>144){
  let extra=result.length-144;
  crumbs=result.filter(a=>{if(extra>0&&a.rest&&(!a.tile||a.level>=3)){extra--;return false}return true}).slice(-144);
 }else crumbs=result;
}
// Plastic material points keep their new rest positions. Pressure adds height to
// the rim of a dent. Local friction transports the skin and the exposed core.
const coreColors=[[255,215,202],[255,193,204],[255,227,175],[255,241,207],[250,198,104],[150,222,233],[255,219,172],[255,224,192],[255,230,180],[252,248,207],[194,252,223],[211,207,250],[255,223,210],[220,205,255],[255,213,160],[255,246,211],[255,230,177],[255,230,177],[255,238,211],[248,199,196],[179,223,247]];
const density=field(G*G),torn=field(G*G),lights=field(G*G),spec=field(G*G),stain=field(G*G);
let beads=[],presses=[],travel=0,bag=true,dirty=true;
const ripple=field(G*G);
function seedDough(){
 beads=[];presses=[];strands=[];folds=[];travel=0;dirty=true;
 const rnd=seed(48+idx);
 for(let j=0;j<29;j++)for(let i=0;i<29;i++){
  const x=10+i*16+(j%2)*8+(rnd()-.5)*4,y=12+j*16+(rnd()-.5)*4;
  if(px[(floor(y)*W+floor(x))*4+3]>155)
   beads.push({x,y,u:x,v:y,damage:0,grain:rnd(),work:0,ink:0,rub:0,phase:x*.021+y*.043+sin(.029*x+.016*y)*1.8});
 }
}
function hitToy(x,y){
 if(x<1||y<1||x>=W-1||y>=W-1)return false;
 const k=4*(floor(y)*W+floor(x));
 return buf[k+3]>70||beads.some(a=>(a.x-x)**2+(a.y-y)**2<280)
}
function localUV(x,y){
 let b=null,d=1e7;
 for(const a of beads){let m=(x-a.x)**2+(y-a.y)**2;if(m<d){d=m;b=a}}
 return [clamp(x+b.u-b.x,1,W-2),clamp(y+b.v-b.y,1,W-2)]
}
// Elastic wrapper. The same displaced material points used by the filling
// pull the film through friction. The shell depth supplies the contact surface.
const N=61, NN=N*N, skin=off(S), sg=skin.getContext('2d'), skinImg=sg.createImageData(S,S);
const clothX=field(NN),clothY=field(NN),clothZ=field(NN),contact=field(NN),strain=field(NN);
const filmX=field(NN),filmY=field(NN),filmZ=field(NN),reflect=field(NN);
const pose={x:0,y:0,angle:0},grips=new Map();
let wrapDirty=true;
function clearWrap(){
 grips.clear();pose.x=pose.y=pose.angle=0;
 filmX.fill(0);filmY.fill(0);filmZ.fill(0);wrapDirty=true
}
function pressFilm(){
 clothX.fill(0);clothY.fill(0);contact.fill(0);
 for(const b of beads){
  const u=b.x/8,v=b.y/8;
  for(let j=max(0,floor(v)-5);j<=min(N-1,floor(v)+5);j++){
   const h=(j-v)**2;
   for(let i=max(0,floor(u)-5);i<=min(N-1,floor(u)+5);i++){
    const w=1-(h+(i-u)**2)/34;if(w<=0)continue;
    const k=j*N+i,weight=w*w;
    clothX[k]+=(b.x-b.u)*weight;clothY[k]+=(b.y-b.v)*weight;contact[k]+=weight;
   }
  }
 }
 for(let k=0;k<NN;k++){
  const i=k%N,j=floor(k/N),x=min(479,i*8),y=min(479,j*8);
  const p=x+y*W,n=2*i+G*j*2,w=1/max(.1,contact[k]);
  const exposed=buf[p*4+3]/255;
  const height=crumbs.length?depthMap[p]:creamDepth[p];
  const radial=1-((x-half)**2+(y-half)**2)/37800;
  clothZ[k]=exposed*max(0,(height-34)*.62+52*sqrt(max(.01,radial)));
  clothX[k]*=w;clothY[k]*=w;
  const grip=clamp(contact[k]*.16);
  contact[k]=grip;
  // The margin is drawn in by side pressure, while the heat seals resist stretch.
  for(const a of presses){
   const dx=x-a.x,dy=y-a.y,rr=dx*dx+dy*dy;
   const pull=exp(-rr/18700)*min(1,a.depth)*(1-grip);
   // Pressure on the side walls takes up slack in the end seals.
   const reach=clamp((abs(y-half)-122)/79);
   const load=clamp(a.depth)*reach;
   const sign=y>half?1:-1,side=a.x>half?1:-1;
   const taut=exp(-dx*dx/11200-(a.y-y)**2/127000)*load;
   clothY[k]+=sign*taut*(13*cos(.026*dx)-4);
   clothX[k]-=side*taut*29;
   clothZ[k]+=taut*(5+3*cos(dx*.13));
   if((x-half)*(a.x-half)+(y-half)*(a.y-half)>0){
    clothX[k]-=(x-half)*pull*.29;
    clothY[k]-=(y-half)*pull*.29
   }
  }
  for(const f of grips.values()){
   const dx=x-f.x,dy=y-f.y,rr=dx*dx+dy*dy;
   const pressure=exp(-rr/3200),drag=exp(-rr/13400);
   const strength=f.edge?1:.48;
   clothX[k]+=drag*strength*clamp(f.x-f.sx,-49,49);
   clothY[k]+=drag*strength*clamp(f.y-f.sy,-49,49);
   clothZ[k]-=pressure*(f.edge?9:19);
   contact[k]=max(contact[k],drag*.82)
  }
  filmX[k]=clothX[k];filmY[k]=clothY[k];filmZ[k]=clothZ[k]
 }
 // Quasistatic tension solve. Dense contact pins the film, unsupported areas
 // span gaps between protrusions, with a stiffer transverse seam at both ends.
 for(let pass=0;pass<9;pass++){
  for(let n=0;n<NN;n++){
   const k=pass%2?NN-1-n:n;
   const i=k%N,j=floor(k/N);
   const l=i?k-1:k,r=i<N-1?k+1:k,t=j?k-N:k,b=j<N-1?k+N:k;
   const edge=j<6||j>N-7;
   const w=.09+contact[k]*1.9,stiff=edge?2.5:1;
   const q=1/(2+2*stiff+w);
   filmX[k]=((filmX[l]+filmX[r])*stiff+filmX[t]+filmX[b]+w*clothX[k])*q;
   filmY[k]=((filmY[l]+filmY[r])*stiff+filmY[t]+filmY[b]+w*clothY[k])*q;
   const h=(filmZ[l]+filmZ[r]+filmZ[t]+filmZ[b])*.247;
   filmZ[k]=mix(h,clothZ[k],clothZ[k]>h?.34:.055)
  }
 }
 for(let k=0;k<NN;k++){
  const i=k%N,j=floor(k/N),l=i?k-1:k,r=i<N-1?k+1:k,t=j?k-N:k,b=j<N-1?k+N:k;
  const dx=(filmZ[l]-filmZ[r])/16,dy=(filmZ[t]-filmZ[b])/16;
  const compress=clamp((filmX[l]-filmX[r]+filmY[t]-filmY[b])*.084);
  strain[k]=compress;
  const g=1/(1+108*(dx+.29)**2+185*(dy+.32)**2);
  const strip=1/(1+280*(dx-.45)**2+9*(dy+.14)**2);
  reflect[k]=g*95+strip*60+11*max(0,-dy)-min(40,23*max(0,dy))
 }
}
// Distance to the contents gives a sealed flange of constant width. The
// sleeve contacts every raised surface and stretches over narrow valleys.
const vacuum=field(S*S),rimDist=field(S*S);
function vacuumContour(){
 for(let y=0,k=0;y<S;y++)for(let x=0;x<S;x++,k++)vacuum[k]=buf[8*(y*W+x)+3]>60?0:90;
 for(let j=1;j<S;j++)for(let i=1,k=j*S+1;i<S-1;i++,k++){
  if(vacuum[k])vacuum[k]=min(vacuum[k],vacuum[k-1]+2,vacuum[k-S]+2,min(vacuum[k-S-1],vacuum[k-S+1])+2.828)
 }
 for(let j=S-2;j>=0;j--)for(let i=S-2,k=j*S+i;i>0;i--,k--){
  if(vacuum[k])vacuum[k]=min(vacuum[k],vacuum[k+1]+2,vacuum[k+S]+2,min(vacuum[k+S-1],vacuum[k+S+1])+2.828)
 }
 for(let k=0;k<S*S;k++){
  const d=vacuum[k];
  rimDist[k]=d>0&&k>2*S&&k<S*S-2*S?.4*d+.15*(vacuum[k-2]+vacuum[k+2]+vacuum[k+S*2]+vacuum[k-S*2]):d
 }
}
function drawWrap(){
 if(!wrapDirty)return;
 wrapDirty=false;pressFilm();vacuumContour();
 const pix=skinImg.data,back=liningImg.data;
 for(let y=0,k=0;y<W;y+=2){
  const j=y>>3,fy=(y&7)/8;
  for(let x=0;x<W;x+=2,k+=4){
   const h=rimDist[k>>2];
   if(x<3||y<3||x>476||y>476){pix[k+3]=back[k+3]=0;continue}
   const i=x>>3,n=i+j*N,fx=(x&7)/8,a=(1-fx)*(1-fy),b=fx*(1-fy),d=(1-fx)*fy,e=fx*fy;
   const dx=a*filmX[n]+b*filmX[n+1]+d*filmX[n+N]+e*filmX[n+N+1];
   const dy=a*filmY[n]+b*filmY[n+1]+d*filmY[n+N]+e*filmY[n+N+1];
   const u=x-dx,v=y-dy,t=abs(v-half)/226;
   const stress=a*strain[n]+b*strain[n+1]+d*strain[n+N]+e*strain[n+N+1];
   const sx=abs(x-half-.095*dx)-211,sy=abs(y-half-.095*dy)-211;
   const border=19-sqrt(max(0,sx)**2+max(0,sy)**2)-min(0,max(sx,sy))-.66*sin(x*.08+y*.049+stress*2);
   if(border<-.6){pix[k+3]=back[k+3]=0;continue}
   const normal=a*reflect[n]+b*reflect[n+1]+d*reflect[n+N]+e*reflect[n+N+1];
   const angle=h>0&&h<23?Math.atan2(v-half,u-half):0;
   const pinch=angle&&sin(43*angle+.097*h+.08*dx+3.1*sin(15*angle)+1.4*cos(19*angle+.04*dy));
   const fine=angle&&sin(127*angle+.137*h+2*sin(7*angle));
   const spec=clamp((pinch-.54)*2.2);
   const wav=clamp(h/9)*(1-clamp((h-14)/9));
   const pleat=wav*(spec*spec*82+fine*16-16);
   const ridge=border<2?144:border<4?-45:border<15?70+52*cos(border*1.38):border<16?-20:0;
   const sheet=clamp((h-4)/38);
   const line=sheet&&sin(.033*u+.017*v+.015*dx+sin(v*.037)*.41);
   const film=sheet&&sheet*(12+35*line+49*max(0,1-abs(line-.59)*7)+16*sin(.063*u-.039*v));
   const glare=.52+.48*cos(x*.014+y*.011);
   const f=stress>.025?max(0,sin(.22*u+.068*v+.41*dx+.13*dy+sin(v*.05))):0;
   const gloss=normal*.93+pleat+ridge+film+stress*f*f*f*f*f*f*76;
   const edgeOpacity=clamp(border+.6);
   back[k]=188+glare*24;back[k+1]=190+glare*34;back[k+2]=231;back[k+3]=(52+58*wav+sheet*12+(border<15?41:0))*edgeOpacity;
   const bright=gloss>=-6;
   pix[k]=bright?252:87;pix[k+1]=bright?254:93;pix[k+2]=bright?255:135;
   pix[k+3]=edgeOpacity*(bright?7+max(0,gloss)+wav*13:min(69,abs(gloss)*.88));
  }
 }
 sg.putImageData(skinImg,0,0);lg.putImageData(liningImg,0,0)
}
const lining=off(S),lg=lining.getContext('2d'),liningImg=lg.createImageData(S,S);

// Lagrangian surface parcels retain their own shear history and pigment.
// Contacts separate neighbours locally. No rest-position spring on release.
const knead=field(G*G),pigment=field(G*G),ribbons=field(G*G);
const heads=new Int16Array(18*18),links=new Int16Array(1024);
function settleParcels(amount){
 heads.fill(-1);
 for(let i=0;i<beads.length;i++){
  const a=beads[i],cell=(a.x>>5)+(a.y>>5)*18;
  for(let j=cell-18;j<=cell+18;j+=18)for(let u=j-1;u<=j+1;u++){
   for(let b=heads[u];b>=0;b=links[b]){
    const z=beads[b],x=a.x-z.x,y=a.y-z.y,q=x*x+y*y;if(q>=924)continue;
    const d=sqrt(q)||.001;
    if(d<15.1||d>17&&d<26){
     const push=d<15.1?(15.1-d)*.32/d:-(d-17)*(26-d)*.002/d;
     a.x+=x*push;a.y+=y*push;z.x-=x*push;z.y-=y*push
    }
    const spread=(a.rub+z.rub)*(.004+.012*min(a.work,z.work))*(1-d/31)*amount;
    const color=(a.ink-z.ink)*spread;
    a.ink-=color;z.ink+=color;const dTone=(a.ratio-z.ratio)*spread*.29; a.ratio-=dTone;z.ratio+=dTone
   }
  }
  links[i]=heads[cell];heads[cell]=i
 }
 for(const a of beads){a.x=clamp(a.x,32,448);a.y=clamp(a.y,32,448)}
}
function advance(x,y,dx,dy,amount){
 const flowing=toy.core,mid=toy.mid;
 const inv=1/max(.01,hypot(dx,dy)),ux=dx*inv,uy=dy*inv;
 let mass=0,local=0;
 for(const a of beads){
  const ax=a.x-x,ay=a.y-y,s=clamp(a.work*1.55),along=ux*ax+uy*ay,cross=ux*ay-uy*ax;
  const r=mix(mid.reach,flowing.reach,s);
  const w=exp(-(along*along*.72+cross*cross)/(r*r));
  a.rub=w;if(w<.005)continue;
  const soft=mix(mid.soft,flowing.soft,s),yielded=clamp(a.damage*1.43+s);
  const slip=(.29+.18*soft+.17*yielded+.19*s)*(bag?.91:1);
  // Curl of a moving Gaussian stream function. The outer shoulders feed
  // material into the wake to conserve area even during circular strokes.
  const amplitude=amount*w*slip;
  const shear=amplitude*1.44*along*cross/(r*r);
  const pull=w*slip*(1-2*cross*cross/(r*r));
  a.x+=dx*pull-uy*shear;a.y+=dy*pull+ux*shear;
  a.ridge*=exp(-amount*w*.006);a.phase+=w*(cross*.00077*amount+.012*dx-.006*dy);
  a.work=clamp(a.work+amount*w*mix(mid.rate,flowing.rate,s)*.00154);
  a.damage=clamp(a.damage+amount*w*.0026);
  local+=w*a.work;mass+=w;
 }
 for(const d of presses){
  const w=exp(-((x-d.x)**2+(y-d.y)**2)/8200);
  d.depth*=exp(-w*amount*.007);d.x+=dx*w*.4;d.y+=dy*w*.4
 }
 settleParcels(amount);
 return local/max(1,mass)
}
function dent(x,y,strength){
 let a=presses.find(o=>(o.x-x)**2+(o.y-y)**2<27*27);
 if(!a){
  a={x,y,r:53,depth:0};presses.push(a);
  if(presses.length>18)presses.shift()
 }
 a.depth=min(1.16,a.depth+strength);
 dirty=true;return a
}
function loadThumb(f,p){
 if(p<=f.force)return;
 const add=p-f.force;f.force=p;
 const sx=f.x,sy=f.y,d=hypot(sx-half,sy-half);
 const ux=d>14?(sx-half)/d:0,uy=d>14?(sy-half)/d:1;
 const side=clamp((d-29)/104),power=add*(holdingInclusions()?.3:1)*(bag?.93:1)*mix(toy.outer.soft,toy.soft,clamp(p*2));
 for(const a of beads){
  const x=a.x-sx,y=a.y-sy,along=x*ux+y*uy,cross=y*ux-x*uy;
  const contact=exp(-cross*cross/5900-along*along/9400);
  const offset=-side*power*56*contact;
  const spread=power*cross*.49*exp(-cross*cross/12800-along*along/11600);
  a.x=clamp(a.x+ux*offset-uy*spread,32,448);a.y=clamp(a.y+uy*offset+ux*spread,32,448);
  a.damage=max(a.damage,p*contact*.67);a.rub=contact;
 }
 settleParcels(0);
 f.print.depth=max(f.print.depth,p*1.05);
 f.print.x=sx-ux*side*power*15;f.print.y=sy-uy*side*power*15;
 dirty=true
}
// Each inclusion owns its break state. The finger is a swept contact,
 // so fast swipes cannot tunnel through a sequence of small inclusions.
let pieces=[],air=null,craft=null;
const swirl=field(G*G),hueBand=field(G*G);
function prepMatter(){
 craft={popped:0,ice:0,fold:0,torn:0,stretch:0,stroke:0,smile:false,wx:0,wy:0,chips:0,lastFold:-1,vents:0};
 craft.corners=new Set();craft.radians=0;
 air={x:238,y:291,full:toy.sand&&bag,open:false,load:0,active:false};
 for(const b of beads){
  b.ridge=0;b.fold=0;
  b.ratio=clamp(.5+sin((b.x-240)*.015+(b.y-240)*.011+1.05*sin((b.y-240)*.013)+.34)*3.7);
 }
 pieces=playPlan.parts.map(({x,y,k,paint},i)=>{
  const X=half+x*toy.w*1.28,Y=half+y*toy.h*1.28;
  const b=anchorAt(X,Y);
  return {x:X,y:Y,dx:X-b.x,dy:Y-b.y,b,k,i,paint,pressure:0,broken:false,t:0,last:-1,vx:0,vy:0,wear:0,turn:i*2.39}
 })
}
function bindPieces(){
 for(const p of pieces){
  p.x=clamp(p.b.x+p.dx,20,W-20);p.y=clamp(p.b.y+p.dy,20,W-20)
 }
}
function juice(p,dx,dy){
 const N=min(252-jam.length,Math.round(([11,0,0,0,13,10,6,12][p.k])*toy.volume)),color=channels(kindColor(p,playPlan.taste));
 const fluidity=[1,1,1,1,1.5,.45,1.12,.61][p.k];
 if(N<=0)return;
 if(!drops.length)drops.push({a:p.b,ox:0,oy:0,left:0,volume:1,x:p.x,y:p.y,turn:random()*T,age:0});
 for(let i=0;i<N;i++){
  const a=i*2.4,r=sqrt((i+1)/N)*11;
  jam.push({x:p.x+r*cos(a),y:p.y+.72*r*sin(a),travel:.15+random()*.12,seed:random(),color,fluidity,
   vx:clamp(dx*6,-45,45)+cos(a)*11,vy:clamp(dy*6,-45,45)+sin(a)*11,blend:0,age:0})
 }
 p.b.ink+=.28*toy.volume;wetTime=max(1.26,wetTime);running=max(running,1.65)
}
function pop(p,dx,dy){
 if(p.broken||p.k===3)return;
 p.broken=true;p.t=0;p.pressure=1;p.turn=Math.atan2(dy,dx);
 if(liquid(p.k)){craft.popped++;juice(p,dx,dy);beadSound(p.k,1+(p.i%3-1)*.052)}
 else{
  if(p.k===1)craft.ice++;
  effects.event(p.k===1?'tick':'hard',.49,1.12);
  const col=paintOK(p.paint)?channels(p.paint):p.k===1?[192,239,255]:[248,169,79];
  for(let i=0;i<5;i++)grit.push({x:p.x+cos(i*2.4)*11,y:p.y+sin(i*2.4)*11,vx:0,vy:0,seed:random(),col,blend:.07});
  p.b.grain*=.38
 }
 dirty=true
}
function sense(x,y,dx,dy,power,stroke){
 for(const p of pieces){
  const rx=p.x-x,ry=p.y-y,q=rx*rx+ry*ry;
 const r=[27,32,28,23,28,29,25,29][p.k];
  if(q>r*r)continue;
  const w=1-q/(r*r);
  if(p.broken){p.wear+=power*w*.3;continue}
  if(p.k===3){
   p.dx=clamp(p.dx+dx*w*.35,-24,24);p.dy=clamp(p.dy+dy*w*.35,-24,24);p.turn+=w*power*.5;
   if(p.last!==stroke){effects.event('tick',.24,.76);p.last=stroke}continue
  }
  if(p.k===2&&p.pressure<.55){p.dx=clamp(p.dx+dx*w*.24,-23,23);p.dy=clamp(p.dy+dy*w*.24,-23,23)}
  p.pressure+=power*(.32+.68*w)/([.91,.81,1.55,1,.59,1.32,.76,1.14][p.k]);
  if(p.pressure>=1)pop(p,dx,dy)
 }
}
function ventBag(){
 if(!air.full)return;
 air.full=false;air.open=true;air.active=false;craft.vents++;effects.event('air',.62,.98);wrapDirty=changed=true
}
function startAir(id,u,v){
 if(!bag||!air.full||air.active)return false;
 if(v<71&&abs(u-air.x)<117&&air.y<=135){ventBag();return true}
 if(hypot(u-air.x,v-air.y)>55)return false;
 air.active=true;grips.set(id,{air:true,x:u,y:v,screenX:0,screenY:0});return true
}
function slideAir(g,X,Y,end){
 const [u,v]=toMaterial(X,Y),dx=u-g.x,dy=v-g.y;
 if(hypot(dx,dy)>.2&&air.full){
  air.x=clamp(air.x+.86*dx,81,399);air.y=clamp(air.y+.96*dy,52,404);
  air.load=clamp(air.load+hypot(dx,dy)/236);
  effects.rub(hypot(dx,dy)*.62,.07,false);g.x=u;g.y=v;
  if(air.y<78)ventBag()
 }
 if(end||!air.full){air.active=false;effects.release()}
 wrapDirty=changed=true
}
function cheek(f,p,dx=0,dy=0){
 const side=f.sx<240?-1:1,x=f.x,y=f.y;
 const amount=p*toy.soft;
 for(const b of beads){
  const u=b.x-x,v=b.y-y,press=exp(-(u*u+v*v)/6200);
  const cx=b.x-(240-side*77),cy=b.y-188;
  const far=exp(-(cx*cx+cy*cy)/2820);
  const lip=exp(-((b.x-(240-side*24))**2+(b.y-164)**2)/775);
  const ddx=press*(dx*.52-side*amount*33)+far*amount*(cx*.22-side*6);
  const ddy=press*(dy*.52+v*amount*.27)+far*amount*(cy*.29-5)-lip*amount*10;
  b.x=b.u+clamp(b.x-b.u+ddx,-60,60);b.y=b.v+clamp(b.y-b.v+ddy,-51,51);
  b.rub=press;b.ridge=clamp(b.ridge+far*amount,0,1);
 }
 settleParcels(0);
 craft[side<0?'wx':'wy']=clamp(craft[side<0?'wx':'wy']+amount);
 if(!craft.smile&&craft.wx+craft.wy>.83){effects.event('smile',.49,1.11);craft.smile=true}
 dirty=true
}
function stampFold(x,y,dx,dy){
 if(craft.lastFold>=0&&travel-craft.lastFold<72)return;
 craft.lastFold=travel;craft.fold++;const L=hypot(dx,dy)||1,a=dx/L,b=dy/L;countFold(a,b);
 for(const z of beads){
  const u=(z.x-x)*a+(z.y-y)*b,v=(z.y-y)*a-(z.x-x)*b;
  const k=exp(-u*u/3800-v*v/14500);if(k<.012)continue;
  z.fold+=k*(.7+cos(u*.051)*.65);z.ridge=clamp(z.ridge+k);
  z.phase+=k*(1.38+1.83*sin(v*.037+u*.024));
  z.ratio=mix(z.ratio,clamp(.5+.57*sin(z.phase+u*.05)),k*.73);
  z.x+=a*k*(9-u*.12);z.y+=b*k*(9-u*.12);z.rub=k
 }
 settleParcels(2);effects.event('fold',.68,1);dirty=true
}
function stretchAction(f,x,y,dx,dy,dist){
 const mate=fingers.find(g=>g!==f&&g.down);
 const stick=toy.stretch;
 if(f.arm===undefined){f.arm=0;f.ox=f.sx;f.oy=f.sy;f.lastLen=0}
 if(mate){
  if(!f.pair||!mate.pair){
   const d=hypot(f.sx-mate.sx,f.sy-mate.sy);
   const pair={l:f,r:mate,d,peak:d,broke:false};
   if(stick)strands=[pair];f.pair=mate.pair=pair
  }
  const p=f.pair,gap=hypot(x-mate.x,y-mate.y),diff=gap-p.d;
  if(diff>28){craft.stretch=max(craft.stretch,diff);p.peak=max(p.peak,gap)}
  if(diff>49+113*stick&&stick&&!p.broke){p.broke=true;craft.torn++;effects.event('tear',.49,1.04)}
  if(p.peak-p.d>36&&p.peak-gap>53){
   stampFold((x+mate.x)*.5,(y+mate.y)*.5,x-mate.x,y-mate.y);
   p.d=p.peak=gap;p.broke=false;
  }
 }else{
  const r=hypot(x-f.ox,y-f.oy);
  if(r>f.arm){f.arm=r;f.tx=x;f.ty=y}
  if(f.arm>63){
   craft.stretch=max(craft.stretch,f.arm);
   if(stick&&!f.broke)strands=[{l:anchorAt(f.ox,f.oy),r:f,d:28,single:true}];
   if(r>85+88*stick&&!f.broke&&stick){effects.event('tear',.45,1);craft.torn++;f.broke=true}
   if(r<f.arm-42){
    stampFold(x,y,x-f.tx,y-f.ty);f.ox=x;f.oy=y;f.arm=0;f.broke=false;strands=[]
   }
  }
 }
}
function strokeStart(f){
 f.stroke=++craft.stroke;count++;craft.arc=null;
 const b=anchorAt(f.x,f.y);f.fresh=b.damage<.39&&b.work<.22;
 if(toy.frog||toy.outer.soft>=.97){
  f.stage=lastStage=2;f.open=toy.frog;
  if(toy.frog)effects.event('press',.52,.95);else effects.play('crush');
  sense(f.x,f.y,0,0,.45,f.stroke);return
 }
 const [u,v]=localUV(f.x,f.y),a=cells[group[floor(v)*W+floor(u)]];
 if(a.stage||!f.fresh){
  f.stage=lastStage=a.stage>=2||!f.fresh?3:2;
  if(f.stage===3){f.open=true;if(toy.fill&&!openedShell)expose(f)}
  else{fracture(u,v,78,true);effects.play('crush')}
 }else if(playPlan.wall===2){
  f.stage=lastStage=0;effects.event('press',.35,.89);loadThumb(f,.16)
 }else breakHere(f);
 sense(f.x,f.y,0,0,.44,f.stroke)
}
function breakHere(f){
 f.stage=lastStage=1;
 const [u,v]=localUV(f.x,f.y),n=fracture(u,v,toy.brittle?64:79);
 loadThumb(f,.21);if(n)effects.play('snap');
 f.print.stage=1
}
function giveWay(f){
 f.stage=lastStage=2;f.print.stage=2;
 const [u,v]=localUV(f.x,f.y),n=fracture(u,v,toy.brittle?79:98,true);
 crushAt(f.x,f.y,62,1);
 if(!toy.brittle&&!toy.chewy&&!toy.sand)rise(f.x+10,f.y-7,43,16);
 if(n)effects.play('crush')
}
function touchLoad(f,dt){
 f.t+=dt;f.since+=dt;if(!f.down)return;
 const p=min(.94,.19+f.t*(1.37/toy.stiff)),more=max(0,p-f.force);
 if(toy.frog){
  if(more){cheek(f,more);f.force=p}
 }else{
  if(!f.stage&&f.t>.147)breakHere(f);
  if(f.stage===1&&f.t>.285*toy.stiff)giveWay(f);
  if(f.stage===2&&toy.fill&&f.t>.29*toy.stiff+.29)expose(f);
  if(more)loadThumb(f,p)
 }
 if(f.t<.55)sense(f.x,f.y,0,0,dt*5.8/toy.stiff,f.stroke);
 if(more||f.t<.55){dirty=true;running=max(.36,running)}
}
function kneadTo(f,x,y){
 const dx=x-f.lx,dy=y-f.ly,dist=hypot(dx,dy);if(dist<.32)return;
 const steps=Math.ceil(dist/8);let work=0;
 f.dist+=dist;travel+=dist;
 if(!f.stage&&f.dist>16)breakHere(f);
 if(f.stage===1&&f.dist>toy.stiff*27)giveWay(f);
 for(let i=1;i<=steps;i++){
  const X=mix(f.lx,x,i/steps),Y=mix(f.ly,y,i/steps),amount=dist/steps;
  sense(X,Y,dx/steps,dy/steps,amount*.092/toy.stiff,f.stroke);circlePath(X,Y);
  if(toy.frog){cheek(f,amount*.0017,dx/steps,dy/steps);continue}
  const rate=toy.brittle?.21:holdingInclusions()?.165:toy.chewy?.79:1;
  work=advance(X,Y,dx*rate/steps,dy*rate/steps,amount*rate);
  const slip=holdingInclusions()?.48:1;
  mixAt(X,Y,dx/steps*slip,dy/steps*slip,amount*slip);
 }
 bindPieces();f.print.x=x;f.print.y=y;f.print.depth=toy.frog?.43:.51+.34*work;
 if(!toy.frog){
  if(!holdingInclusions()&&(toy.stretch>0||toy.chewy))stretchAction(f,x,y,dx,dy,dist);
  if(f.stage===2&&toy.fill&&f.dist>62*toy.stiff&&!openedShell)expose(f);
  if(hypot(x-f.prevX,y-f.prevY)>23){
   const [u,v]=localUV(x,y);
   if(toy.outer.soft<.97){
    const fresh=fracture(u,v,toy.brittle?58:69,f.stage>1);
    if(fresh&&work<.72)effects.fractured(fresh);
    if(f.dist>57)crushAt(x,y,52,travel>440?3:1)
   }
   f.prevX=x;f.prevY=y
  }
 }
 effects.rub(dist,work,openedShell||craft.popped>0);
 f.lx=x;f.ly=y;dirty=true
}
function holdingInclusions(){return pieces.some(p=>p.k!==3&&!p.broken)}

let jam=[],grit=[],dose=0,wetTime=0;
const wet=field(G*G),dye=field(G*G),mash=field(G*G),bits=field(G*G);
function cleanMix(){
 jam=[];grit=[];dose=0;wetTime=0;
 for(const f of [wet,dye,mash,bits])f.fill(0)
}
function filling(x,y){
 const cap=Math.round(147*toy.volume);if(dose>=cap||drops.some(p=>p.left>0))return;
 const a=anchorAt(x,y);
 if(drops.length&&jam.length>30&&dose>.69*cap){wetTime=max(wetTime,.68);return}
 const n=min(255-jam.length,cap-dose,dose?23:Math.round(100*toy.volume));if(n<1)return;
 drops=[{x,y,a,ox:clamp(x-a.x,-15,15),oy:clamp(y-a.y,-15,15),age:0,left:n,volume:n,turn:random()*T}];
 dose+=n;wetTime=2.7;dirty=true;running=3.1
}

function mixAt(x,y,dx,dy,amount){
 if(amount<.0001)return;
 const swept=hypot(dx,dy);
 const flow=(p,r)=>{
  const ax=p.x-x,ay=p.y-y,dist=ax*ax+ay*ay;
  if(dist>r*5)return;
  const w=exp(-dist/r),rub=w*amount;
  const spin=(dx*ay-dy*ax)*.000112*w;
  const s=.60+.16*sin(p.seed*5+p.x*.025)+.09*toy.core.flow;
  const tx=dx*w*s-ay*spin+ax*rub*.00031,ty=dy*w*s+ax*spin+ay*rub*.00031;
  const nearby=anchorAt(p.x,p.y),gap=hypot(nearby.x-p.x,nearby.y-p.y);
  const tether=gap>(bag?24:33)?.35:0;
  p.x=clamp(p.x+tx+(nearby.x-p.x)*tether,25,455);p.y=clamp(p.y+ty+(nearby.y-p.y)*tether,25,454);
  p.vx=clamp(p.vx+tx*3,-96,96);p.vy=clamp(p.vy+ty*3,-100,114);
  const prev=p.blend;
  p.blend=clamp(prev+rub*(.0018+p.seed*.0009)*toy.mid.rate);
  if(p.travel!==undefined&&p.blend>prev){
   const bead=anchorAt(p.x,p.y);
   bead.ink=min(2.5,bead.ink+(p.blend-prev)*1.13)
  }
 };
 for(const a of jam)flow(a,8900);
 for(const a of grit)flow(a,4600);
 for(const a of crumbs){
  const d=(a.x-x)**2+(a.y-y)**2;
  if(d>33000)continue;
  const w=exp(-d/8400);
  a.wear=min(1,(a.wear||0)+amount*w*.0022*toy.outer.rate);
  if(a.wear>.19&&a.level<3){
   a.limit=max(a.limit,a.wear>.61?3:a.wear>.37?2:1);
   if(a.level<a.limit)a.wait=min(a.wait,.042+random()*.055)
  }
  if(a.wear>.49&&!a.ground){
   a.ground=true;
   const col=idx===8?[216,28,87]:Array.from(px.slice((clamp(floor(a.sx),0,479)+W*clamp(floor(a.sy),0,479))*4,(clamp(floor(a.sx),0,479)+W*clamp(floor(a.sy),0,479))*4+3));
   for(let j=0;j<6;j++)grit.push({x:a.x+(random()-.5)*25,y:a.y+(random()-.5)*25,vx:0,vy:0,seed:random(),blend:.05,col});
   if(grit.length>320)grit.splice(0,grit.length-320)
  }
 }
 if(grit.length)grit=grit.filter(p=>p.blend<.992);
 if(jam.length)wetTime=max(wetTime,.56);
 dirty=true
}
function liquidStep(dt){
 if(!drops.length||wetTime<=0)return;
 const d=drops[0],visc=(toy.core.flow||.85)*(idx===2?.86:1);
 wetTime-=dt;d.age+=dt;running=max(running,.24);
 d.x=d.a.x+d.ox;d.y=d.a.y+d.oy;
 const emit=clamp((d.age-.015)/.95);
 while(d.left>0&&d.left>d.volume*(1-emit)){
  const t=d.turn+d.left*2.399,r=sqrt(random())*12;
  jam.push({x:d.x+cos(t)*r*1.21,y:d.y+sin(t)*r*.66,travel:d.left/d.volume,seed:random(),vx:cos(t)*13,vy:14+random()*26,blend:0,age:0});d.left--
 }
 wet.fill(0);
 for(const p of jam)accumulate(p,16,(k,q)=>{wet[k]+=q*q*(1-p.blend)});
 const settle=clamp(wetTime/.76);
 for(const p of jam){
  const k=clamp(Math.round(p.x/step),2,G-3)+G*clamp(Math.round(p.y/step),2,G-3);
  const pressureX=clamp(wet[k-1]-wet[k+1],-9,9);
  const pressureY=clamp(wet[k-G]-wet[k+G],-9,9);
  const slopeX=clamp(mz[k-1]-mz[k+1],-9,9),slopeY=clamp(mz[k-G]-mz[k+G],-9,9);
  const mobility=(p.fluidity||1)*(1-p.blend)**2*settle*(.22+.78*clamp((2.1-p.age)*.9));
  const fall=clamp((p.age-.06)*4)*clamp((1.69-p.age)*1.12)*clamp((wet[k]-.4)/2.3);
  const gravity=(bag?89:112)*visc*fall*(.048+1.07*clamp((p.travel-.27)*1.87)+.24*(p.seed-.5));
  const vx=gravity*sin(pose.angle)+pressureX*4.35+slopeX*1.53+sin(p.y*.061+d.turn)*31*fall+cos(p.y*.022+d.turn)*17*fall;
  const vy=gravity*cos(pose.angle)+pressureY*3.2+slopeY*1.51;
  p.vx=mix(p.vx,vx*mobility,clamp(dt*10));p.vy=mix(p.vy,vy*mobility,clamp(dt*10));
  const x=clamp(p.x+dt*p.vx,24,456),y=clamp(p.y+dt*p.vy,24,451);
  const contact=density[k];
  if(contact<4.4&&bag){p.vx*=.46;p.vy*=.30;p.x=mix(p.x,x,.29);p.y=mix(p.y,y,.24)}
  else{p.x=x;p.y=y}
  p.age+=dt
 }
 dirty=true
}
const dyeMix=[field(G*G),field(G*G),field(G*G)],dyeWeight=field(G*G);
function coat(){
 wet.fill(0);dye.fill(0);bits.fill(0);mash.fill(0);
 for(const t of dyeMix)t.fill(0);dyeWeight.fill(0);
 for(const p of jam){
  const radius=15.4+p.seed*2+22*p.blend,pig=p.color||toy.col;
  accumulate(p,radius,(k,q)=>{
   const weight=q*q*(1-p.blend);dyeWeight[k]+=weight;
   for(let j=0;j<3;j++)dyeMix[j][k]+=pig[j]*weight;
   wet[k]+=q*q*q*.49*(1-p.blend)**2;
   dye[k]+=q*q*p.blend*(1-p.blend)*2.9*(16/radius)**2
  })
 }
 for(const a of grit)accumulate(a,21,(k,q)=>bits[k]+=q*q*(.23+.34*a.blend)*(1-a.blend));
 for(let k=G+1;k<G*G-G-1;k++){
  const q=.48*wet[k]+.13*(wet[k-1]+wet[k+1]+wet[k-G]+wet[k+G]);mash[k]=13.8*sqrt(q/(1.9+q));
  if(dyeWeight[k]>.000001)for(let ch=0;ch<3;ch++)dyeMix[ch][k]/=dyeWeight[k];
 }
 const flavor=toy.shellRGB,pool=[0,0,0];
 for(let y=4;y<W-4;y++){
  const j=y>>2,fy=(y&3)/4;
  for(let x=4,k=y*W+x;x<W-4;x++,k++){
   const i=x>>2,n=j*G+i;
   if(wet[n]+dye[n]+bits[n]+wet[n+1]+wet[n+G]+wet[n+G+1]<.001)continue;
   const fx=(x&3)/4,A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,E=fx*fy;
   const p=k*4,alpha=buf[p+3];
   const q=wet[n]*A+wet[n+1]*B+wet[n+G]*C+wet[n+G+1]*E;
   const sauce=dye[n]*A+dye[n+1]*B+dye[n+G]*C+dye[n+G+1]*E;
   const gritAmount=bits[n]*A+bits[n+1]*B+bits[n+G]*C+bits[n+G+1]*E;
   const col=dyeWeight[n]>.001?pool:toy.col;
   if(col===pool)for(let ch=0;ch<3;ch++){
    const a=dyeMix[ch];
    pool[ch]=a[n]*A+(dyeWeight[n+1]?a[n+1]:a[n])*B+(dyeWeight[n+G]?a[n+G]:a[n])*C+(dyeWeight[n+G+1]?a[n+G+1]:a[n])*E
   }
   if(alpha>90&&(sauce>.003||gritAmount>.01)){
    const h=clamp(.5+.24*sin(x*.13+y*.051+sin(y*.048)*3+mx[n]*.11)+.18*sin(y*.164-x*.057+my[n]*.11));
    const opacity=(1-exp(-sauce*.68))*(.49+.32*h);

    const tint=(1-exp(-gritAmount*.72))*(.19+.32*h);
    for(let ch=0;ch<3;ch++)buf[p+ch]=mix(mix(buf[p+ch],flavor[ch]*(.68+.28*lights[n]),tint),col[ch]*(.42+.57*lights[n]),opacity)
   }
   if(q<.092)continue;
   const gx=mix(mix(mash[n+1]-mash[n-1],mash[n+2]-mash[n],fx),mix(mash[n+G+1]-mash[n+G-1],mash[n+G+2]-mash[n+G],fx),fy)*.17;
   const gy=mix(mix(mash[n+G]-mash[n-G],mash[n+G+1]-mash[n-G+1],fx),mix(mash[n+G*2]-mash[n],mash[n+G*2+1]-mash[n+1],fx),fy)*.17;
   const inv=1/sqrt(1+gx*gx+gy*gy),U=-gx*inv,V=-gy*inv;
   const shade=.42+.53*inv-.32*U-.27*V;
   const sheen=1/(1+107*(U+.43)**2+137*(V+.37)**2);
   const narrow=1/(1+264*(U+.55)**2+34*(V+.13)**2);
   const area=clamp(1.0-31*(U+.255)**2-112*(V+.173)**2);
   const arc=1/(1+650*(U+.37+V*.28)**2+20*(V+.14)**2);
   const spec=182*sheen+219*arc+81*narrow+29*(1-inv)+area*area*162;
   const pulp=clamp(.7+sin(.14*x+.07*y)*.14+cos(.18*y+.08*x)*.12);
   const concentration=clamp(q*.35);
   const thick=clamp((q-.092)*1.9),trans=alpha<5?1:thick*((idx===2?.49:.67)+.21*concentration);
   for(let ch=0;ch<3;ch++){
    const light=(ch===0?58:ch===1?16:12)*clamp(.6*U+.5*V);
    const c=col[ch]*shade*(1.16-.25*concentration+.064*pulp)+light+spec+(ch===0?48:ch===1?11:8)*clamp(1.33-q);
    buf[p+ch]=mix(buf[p+ch]*(1-.16*clamp(q*6)),c,trans)
   }
   buf[p+3]=max(alpha,255*thick);
   depthMap[k]=max(50,depthMap[k])+mash[n]
  }
 }
 for(const a of grit){
  const r=(1.5+4*a.seed)*(1-a.blend*.68),theta=a.seed*22+a.blend*4;
  const co=cos(theta),si=sin(theta);
  for(let y=max(1,floor(a.y-r));y<min(W-1,a.y+r);y++)for(let x=max(1,floor(a.x-r));x<min(W-1,a.x+r);x++){
   const dx=x-a.x,dy=y-a.y,xx=dx*co-dy*si,yy=dy*co+dx*si;
   if(abs(xx)+abs(yy)*1.44>r||xx<-.55*r)continue;
   const p=(y*W+x)*4;if(buf[p+3]<128)continue;
   for(let j=0;j<3;j++)buf[p+j]=mix(buf[p+j],a.col[j]+(yy<-r*.23?47:-9),.74-.57*a.blend)
  }
 }
}

function accumulate(a,r,fn){
 const lo=max(0,floor((a.x-r)/step)),hi=min(G-1,floor((a.x+r)/step));
 for(let j=max(0,floor((a.y-r)/step));j<=min(G-1,floor((a.y+r)/step));j++){
  const dy=j*step-a.y;
  for(let i=lo;i<=hi;i++){
   const dx=i*step-a.x,d=1-(dx*dx+dy*dy)/(r*r);
   if(d>0)fn(j*G+i,d,dx,dy)
  }
 }
}
function surface(){
 swirl.fill(0);hueBand.fill(0);
 knead.fill(0);pigment.fill(0);ribbons.fill(0);dome.fill(0);density.fill(0);mx.fill(0);my.fill(0);torn.fill(0);pits.fill(0);stain.fill(0);ripple.fill(0);
 for(const a of beads)accumulate(a,49,(k,t)=>{
  const p=t*t*t;ripple[k]+=p*(a.grain-.5);
  swirl[k]+=p*a.ridge;hueBand[k]+=p*a.ratio;knead[k]+=p*a.work;pigment[k]+=p*a.ink;ribbons[k]+=p*a.phase;
  density[k]+=p;mx[k]+=p*(a.u-a.x);my[k]+=p*(a.v-a.y);torn[k]+=a.damage*p;
 });
 for(const a of presses)accumulate(a,a.r*1.57,(k,t)=>{
  pits[k]+=a.depth*(11*t-57*t*t*t*t);
 });
 for(const f of folds){
  const strength=1-exp(-11*f.age);
  accumulate({x:f.a.x+f.ox,y:f.a.y+f.oy},f.r,(k,t)=>{
   const b=f.h*strength*Math.pow(t,.82)*(1+.074*sin(.075*(k%G)*step+.045*floor(k/G)*step)+.08*cos(.05*(k%G)*step-.031*floor(k/G)*step));
   const old=dome[k];
   dome[k]=max(b,old)+max(0,1-abs(b-old)/14)**2*min(4,b*.20,old*.20);
   torn[k]+=density[k]*strength*t*t*.43;
  })
 }
 for(let k=0;k<G*G;k++){
  const den=density[k],w=1/max(den,.001),x=k%G*step,y=floor(k/G)*step;
  mx[k]*=w;my[k]*=w;knead[k]*=w;pigment[k]*=w;ribbons[k]*=w;
  swirl[k]*=w;hueBand[k]*=w;const worked=knead[k];dome[k]*=(1-worked)**2;torn[k]=min(1,torn[k]*w);
  const dip=55*Math.tanh(max(-42,pits[k])/55);
  ripple[k]*=w;
  const wave=sin(.044*x+.021*y+1.8*sin(.032*y+.015*x)+ripple[k]*11);
  const fold=4.9*wave-7*exp(-wave*wave*6)+4.5*cos(.045*x-.077*y+1.9*sin(x*.05))+ripple[k]*46;
  const phase=ribbons[k]+.6*sin(ribbons[k]*1.84+mx[k]*.034);
  const vein=sin(phase+.84*sin(phase*.61+my[k]*.052));
  stain[k]=vein;
  mz[k]=38*Math.log1p(den*.76)+dip*.9+swirl[k]*(toy.frog?22:15)+fold*torn[k]*(.39-.21*worked)+dome[k]
   +worked*(1.3+4.3*(1-worked))*(vein-1.78*exp(-vein*vein*12));
 }
 for(let k=G+1;k<G*G-G-1;k++){
  const x=k%G*step,y=floor(k/G)*step;
  const nx=(mz[k-1]-mz[k+1])/(step*2)+(x-half)*.0018,ny=(mz[k-G]-mz[k+G])/(step*2)+(y-half)*.0022;
  const inv=1/sqrt(1+nx*nx+ny*ny);
  lights[k]=.685+(.30-.23*nx-.27*ny)*inv+clamp(pits[k],-40,4)*.0016;
  const h=1/(1+24*(nx*inv+.32)**2+95*(ny*inv+.33)**2);
  spec[k]=h*h;
 }
}
// Triangulate a real shell section in its own tangent frame. The hinge edge
// stays embedded while the free edge curls through an arc, exposing its back.
const depthMap=field(L),creamDepth=field(L),cover=new Uint8Array(L);
function peelMesh(a){
 const wear=a.wear||0;if(wear>.945)return;
 const dir=a.axis,ux=cos(dir),uy=sin(dir),tilt=a.tilt*(bag?.78:1);
 const poly=a.poly,n=poly.length;
 let hi=-1e4,lo=1e4,cx=0,cy=0;
 for(const [x,y] of poly){
  hi=max(hi,x*ux+y*uy);lo=min(lo,x*ux+y*uy);cx+=x/n;cy+=y/n
 }
 const span=max(6,hi-lo),curvature=(tilt*(bag?1.05:1.26)+.02)/span;
 const small=a.level>0;
 const base=52+3*(toy.stiff-1)-26*(a.buried||0)-wear*24-a.level*5;
 const wriggle=sin(a.sx*33+a.sy);
 function point(x,y,rim){
  const t=hi-x*ux-y*uy,v=y*ux-x*uy;
  const twist=.003*v*wriggle,theta=t*curvature+twist;
  const k=(toy.sand?.66:idx===18?.79:1)*(.76+.24*cos(tilt));
  const arc=hi-(sin(theta)-sin(twist))/curvature;
  const h=(cos(twist)-cos(theta))/curvature;
  const side=clamp(v*.009,-.75,.75);
  const bulge=.0045*v*v;
  const z=base+h*(bag?.76:.96)-bulge+6*sin(theta);
  const high=a.sy<120&&a.level===0;
  const tip=high?h*clamp((128-a.sy)/40):0;
  let X=a.x+(ux*arc-uy*v)*k+.22*tip;
  let Y=a.y+(uy*arc+ux*v)*k-h*.21-.52*tip;
  if(high){
   const q=clamp(tilt),tipHeight=clamp((40-y)/102);
   X=a.x+x*(.87-q*.18)+q*(24*tipHeight*tipHeight+9*sin(.04*y));
   Y=a.y+14+y*.76-q*16*tipHeight;
  }else{
   const x0=X-half,y0=Y-half,dist=sqrt(x0*x0+y0*y0);
   const cap=min(205,max(168,hypot(a.x-half,a.y-half)+34));
   if(dist>cap){
    const k=(cap+(dist-cap)*.25)/dist;
    X=half+x0*k;Y=half+y0*k
   }
  }
  const nx=ux*sin(theta)-uy*side+(X-half)*.002;
  const ny=uy*sin(theta)+ux*side+(Y-half)*.002;
  const nz=cos(theta),norm=1/sqrt(nx*nx+ny*ny+nz*nz+.001);
  const s=nz>=0?norm:-norm;
  const lx=nx*s,ly=ny*s,lz=nz*s;
  const diff=clamp(.72*lz-.52*lx-.46*ly);
  const glint=1/(1+65*(lx+.3)**2+190*(ly+.37)**2);
  const bounce=1/(1+60*(lx-.58)**2+125*(ly+.25)**2);
  const studio=.76/(1+((theta-.48+v*.0025)*17)**2+((v+10)*.038)**2);
  const gloss=glint*159+bounce*90+42*(1-lz)**3+studio*150;
  const shade=.29+.66*diff+.13*lz+.08*sin(theta*3.45);
  const p=(clamp(Math.round(a.sx+x),0,W-1)+W*clamp(Math.round(a.sy+y),0,W-1))*4;
  let red,green,blue;
  if(idx===8){
   const light=clamp((.18-nz)*3.9);
   red=233;green=31+light*80;blue=86+light*54;
  }else{
   const col=toy.creamRGB,w=px[p+3]>.1?.85:.12;
   red=mix(col[0],px[p],w);green=mix(col[1],px[p+1],w);blue=mix(col[2],px[p+2],w)
  }
  const lightLevel=idx===8?shade:.51+shade*.48,shine=idx===8?gloss:gloss*.51;
  return {x:mix(X,a.x,wear*.87),y:mix(Y,a.y,wear*.87),z:z-wear*26,r:red*lightLevel+shine+12,g:green*lightLevel+shine+8,b:blue*lightLevel+shine+7,rim}
 }
 const edge=[];
 const stepSize=small?6:5;
 for(let i=0;i<n;i++){
  const [x,y]=poly[i],[X,Y]=poly[(i+1)%n];
  const dx=X-x,dy=Y-y,cuts=max(1,Math.ceil(hypot(dx,dy)/stepSize));
  for(let j=0;j<cuts;j++){
   const f=j/cuts;
   const bow=(.043*sin(i*7+a.sx)+.025*cos(10*f+i))*sin(PI*f);
   edge.push([x+f*dx+dy*bow,y+f*dy-dx*bow])
  }
 }
 const center=point(cx,cy,0);
 let prev=edge.map(()=>center);
 const m=edge.length,rings=max(3,Math.ceil(a.r/stepSize));
 for(let j=1;j<=rings;j++){
  const row=[],q=j/rings;
  for(let i=0;i<m;i++){
   const [x,y]=edge[i];
   row.push(point(mix(cx,x,q),mix(cy,y,q),j===rings?1:0))
  }
  for(let i=0;i<m;i++){
   const h=(i+1)%m;
   face(prev[i],row[i],row[h]);if(j>1)face(prev[i],row[h],prev[h])
  }
  prev=row
 }
 // The exposed edge has a thin inner layer of milk glaze.
 const inner=prev.map(p=>({...p,x:p.x+.85*toy.stiff,y:p.y+3.05*toy.stiff,z:p.z-1.9,r:toy.sand?157:252,g:toy.sand?226:220,b:toy.sand?247:190,rim:0}));
 for(let i=0;i<m;i++){
  const h=(i+1)%m;
  face(prev[i],inner[i],inner[h]);face(prev[i],inner[h],prev[h])
 }
}
function face(a,b,c){
 const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-ex*dy;
 if(abs(det)<.0001)return;
 const start=max(0,Math.ceil(min(a.x,b.x,c.x))),end=min(W-1,floor(max(a.x,b.x,c.x)));
 const y0=max(0,Math.ceil(min(a.y,b.y,c.y))),y1=min(W-1,floor(max(a.y,b.y,c.y)));
 const du=ey/det,dv=-dy/det;
 for(let y=y0;y<=y1;y++){
  let u=(start-a.x)*du-(y-a.y)*ex/det,v=(start-a.x)*dv+(y-a.y)*dx/det;
  for(let x=start,k=y*W+x;x<=end;x++,k++,u+=du,v+=dv){
   const t=1-u-v;if(u<-.0001||v<-.0001||t<-.0001)continue;
   const z=t*a.z+u*b.z+v*c.z;
   if(z<depthMap[k])continue;
   depthMap[k]=z;cover[k]=1;
   const i=k*4,rim=clamp(((a.rim*t+b.rim*u+c.rim*v)-.68)*3.1)*86;
   buf[i]=t*a.r+u*b.r+v*c.r+rim;
   buf[i+1]=t*a.g+u*b.g+v*c.g+rim;
   buf[i+2]=t*a.b+u*b.b+v*c.b+rim;
   buf[i+3]=255
  }
 }
}
function drawShell(){
 depthMap.set(creamDepth);cover.fill(0);
 for(const a of crumbs)if(a.tile)peelMesh(a);
 // Soft occlusion just underneath overhanging edges.
 for(let y=11,k=W*11;y<W;y++)for(let x=0;x<W;x++,k++){
  if(cover[k]||!buf[k*4+3]||x<7)continue;
  const occlusion=cover[k-W*3-1]*.14+cover[k-W*6-3]*.095+cover[k-W*10-5]*.058;
  if(occlusion){
   buf[4*k]*=1-occlusion*.62;buf[4*k+1]*=1-occlusion;buf[4*k+2]*=1-occlusion*1.23
  }
 }
}

function renderBody(){
 if(!dirty)return;
 dirty=false;wrapDirty=true;surface();
 const stride=grips.size&&fingers.some(f=>f.down&&f.dist>8)?2:1;
 const cream=toy.creamRGB,syrup=toy.col||toy.core.rgb,shell=clamp(travel/72+count*.29);creamDepth.fill(0);
 for(let y=0;y<W;y+=stride){
  const j=floor(y/step),fy=y/step-j;
  for(let x=0,k=y*W;x<W;x+=stride,k+=stride){
   const i=floor(x/step),fx=x/step-i,n=j*G+i,A=(1-fx)*(1-fy),B=fx*(1-fy),C=(1-fx)*fy,E=fx*fy;
   const den=density[n]*A+density[n+1]*B+density[n+G]*C+density[n+G+1]*E,o=k*4;
   const lump=dome[n]*A+dome[n+1]*B+dome[n+G]*C+dome[n+G+1]*E;
   if(den<.001&&lump<7){buf[o+3]=0;continue}
   const X=x+mx[n]*A+mx[n+1]*B+mx[n+G]*C+mx[n+G+1]*E;
   const Y=y+my[n]*A+my[n+1]*B+my[n+G]*C+my[n+G+1]*E;
   const u=clamp((X+.5)|0,0,W-1),v=clamp((Y+.5)|0,0,W-1),l=v*W+u,p=l*4;
   const cell=cells[group[l]],m=toy.outer.soft<.97?cell.m:0;
   const damage=torn[n]*A+torn[n+1]*B+torn[n+G]*C+torn[n+G+1]*E;
   const work=knead[n]*A+knead[n+1]*B+knead[n+G]*C+knead[n+G+1]*E;
   const alpha=max(255*clamp((lump-13)*.49),mix(px[p+3],255*clamp((den-2.67)*1.68),clamp(work*4+damage*1.56)))*clamp((min(x,y,W-x,W-y)-19)*.57);
   if(alpha<2){buf[o+3]=0;continue}
   let r=px[p],g=px[p+1],b=px[p+2];
   let light=lights[n]*A+lights[n+1]*B+lights[n+G]*C+lights[n+G+1]*E;
   const gloss=spec[n]*A+spec[n+1]*B+spec[n+G]*C+spec[n+G+1]*E;
   let blend=max(clamp((damage-.18)*1.28),clamp((lump-8)*.085),cell.loose?1:0,1-px[p+3]/255);
   creamDepth[k]=36+lump*.53+min(0,pits[n])*.53+min(0,den-4)*3;
   const grain=chips[k]*7;
   if(m>.015&&!cell.loose){
    const dist=edge[l]-.17-m*m*(.89+.8*toy.stiff),amount=clamp(m*4)*(1-blend);
    const gap=clamp(.72-dist)*amount,bevel=clamp(1-abs(dist-1.14)*.54);
    const h=amount*(bevel*(side[l]*.39+.11)+(cell.r-.5)*m*.19);
    r*=1+h;g*=1+h;b*=1+h;
    r*=1-gap*.38;g*=1-gap*.48;b*=1-gap*.55;
   }
   const fade=clamp(.52*shell+blend+.58*damage+abs(pits[n])*.023);
   const shade=mix(1,light,fade)*(1-.13*blend*(1-clamp(lump/25)));
   const op=clamp((den-3.65)/2);
   const sheen=gloss*op*(blend*(19+toy.mid.sheen*37)+shell*16);
   const tint=blend&&blend*clamp(.32+1.7*ripple[n]+.16*sin(X*.084+Y*.041)+.28*clamp(lump/34));
   r=mix(r,cream[0]+grain,blend)*shade+sheen+blend*(1-shade)*83;
   g=mix(g,cream[1]+grain,blend)*shade+sheen+tint*21+blend*(1-shade)*23;
   b=mix(b,cream[2]+grain,blend)*shade+sheen+tint*28;
   if(idx===8&&blend>.1){
    const white=blend*clamp((lump-25)*.06)*clamp(.51+.59*sin(.028*x+.013*y+1.2*sin(.036*y)));
    g+=white*11;b+=white*38
   }
   if(work>.002&&!toy.frog){
    const ink=pigment[n]*A+pigment[n+1]*B+pigment[n+G]*C+pigment[n+G+1]*E;
    const wave=stain[n]*A+stain[n+1]*B+stain[n+G]*C+stain[n+G+1]*E;
    const band=wave*work*(1-work)*4;
    const tint=clamp(.23+.15*band+.05*wave*(1-work));
    const opacity=clamp((1-exp(-ink*1.36))*(.73+.33*band)+(toy.coloredCore?clamp((work-.13)*1.4)*(.34+.22*band):0));
    const skin=clamp(work*2.5),shine=gloss*op*(10+toy.core.sheen*38);
    const shade=.18+.84*light+.055*band;
    r=mix(r,mix(mix(cream[0],toy.shellRGB[0],tint),syrup[0],opacity)*shade+shine,skin);
    g=mix(g,mix(mix(cream[1],toy.shellRGB[1],tint),syrup[1],opacity)*shade+shine,skin);
    b=mix(b,mix(mix(cream[2],toy.shellRGB[2],tint),syrup[2],opacity)*shade+shine,skin)
   }
   if(toy.chewy&&work>.002){
    const strand=hueBand[n]*A+hueBand[n+1]*B+hueBand[n+G]*C+hueBand[n+G+1]*E;
    const t=clamp(strand+stain[n]*.18*min(1,craft.fold)),mixing=clamp((work-.39)*1.6+craft.fold*.042);
    const ratio=mix(t,.5,mixing),amount=clamp(work*5.8+damage*.45)*.97;
    const shine=gloss*op*47,shade=.075+.934*light+stain[n]*.042;
    const aa=toy.ribbonA,bb=toy.ribbonB;
    r=mix(r,mix(aa[0],bb[0],ratio)*shade+shine,amount);g=mix(g,mix(aa[1],bb[1],ratio)*shade+shine,amount);
    b=mix(b,mix(aa[2],bb[2],ratio)*shade+shine,amount)
   }
   if(toy.sand&&work>.03){
    const crystal=chips[k]*clamp(work*4)*(1-work*.78)*23;
    r+=crystal;g+=crystal;b+=crystal
   }
   buf[o]=r;buf[o+1]=g;buf[o+2]=b;buf[o+3]=alpha;
  }
 }
 if(stride===2){
  const pixels=new Uint32Array(buf.buffer,buf.byteOffset,L);
  for(let y=0;y<W;y+=2){
   const start=y*W;
   for(let k=start;k<start+W;k+=2){
    pixels[k+1]=pixels[k];creamDepth[k+1]=creamDepth[k]
   }
   pixels.copyWithin(start+W,start,start+W);creamDepth.copyWithin(start+W,start,start+W)
  }
 }
 if(crumbs.length)drawShell();if(jam.length||grit.length)coat();mc.putImageData(out,0,0);
 shadow.clearRect(0,0,W,W);shadow.drawImage(map,0,0);
 shadow.globalCompositeOperation='source-in';shadow.fillStyle='#492337';shadow.fillRect(0,0,W,W);shadow.globalCompositeOperation='source-over';
}

let lastStage=0;
// Pressure builds while stationary, or from distance squeezed. The yield point
// fractures the crust. Leaving the contact stops the force, not the deformation.
let strands=[],folds=[];const dome=field(G*G);
function anchorAt(x,y){
 let d=1e9,found;
 for(const a of beads){let s=(a.x-x)**2+(a.y-y)**2;if(s<d){d=s;found=a}}
 return found;
}
function rise(x,y,r,h){
 const a=anchorAt(x,y),ox=clamp(x-a.x,-24,24),oy=clamp(y-a.y,-24,24);
 const near=folds.find(q=>hypot(q.a.x+q.ox-x,q.a.y+q.oy-y)<24);
 if(near){near.r=max(r,near.r);near.h=max(h,near.h);dirty=true;return}
 folds.push({a,ox,oy,r,h,age:0});
 if(folds.length>19)folds.shift();
 dirty=true;
}

function expose(f){
 f.stage=lastStage=3;f.open=true;openedShell=true;
 crushAt(f.x,f.y,80,2);
 for(const a of crumbs)if(hypot(a.x-f.x,a.y-f.y)<68)a.buried=min(.72,(a.buried||0)+.17);
 if(toy.fill&&anchorAt(f.x,f.y).work<.48)filling(f.x,f.y);mixAt(f.x,f.y,0,0,21);
 if(anchorAt(f.x,f.y).work<.31)rise(f.x+25,f.y-12,49,25);effects.play('small')
}

function punch(id,x,y){
 if(fingers.filter(v=>v.down).length>=4)return;
 const f={id,x,y,lx:x,ly:y,sx:x,sy:y,prevX:x,prevY:y,t:0,since:0,down:true,force:0,dist:0,print:dent(x,y,.46)};
 fingers.push(f);strokeStart(f);running=1.45;changed=true;
}
function evolve(dt){
 for(const f of fingers)touchLoad(f,dt);
 for(const p of pieces)if(p.broken&&p.t<.23){p.t+=dt;changed=true}
 strands=strands.filter(p=>!p.broke&&p.r.down&&(p.single||p.l.down));
 fingers=fingers.filter(f=>f.down);
 for(const a of folds)if(a.age<.47){a.age+=dt;dirty=true}
 for(const a of cells){
  if(a.delay>0){a.delay-=dt;continue}
  if(a.goal-a.m>.001){a.m+=(a.goal-a.m)*min(1,dt*30);dirty=true}
  if(a.m>.858&&!a.loose){if(toy.outer.soft<.97){lift(a);craft.chips=(craft.chips||0)+1}else a.loose=1}
 }
 splitNearby(dt);
 for(const a of crumbs){
  if(a.tile){
   if(!a.anchor){
    a.anchor=anchorAt(a.x,a.y);
    a.rx=clamp(a.x-a.anchor.x,-9,9);a.ry=clamp(a.y-a.anchor.y,-9,9);
    a.axis=Math.atan2(a.vy,a.vx);if(a.level===0&&a.sy<120)a.axis=-PI*.63;a.peak=.88+a.sx%29*.019;a.time=0;
   }
   if(a.time<.58)dirty=true;a.time+=dt;
   const open=1-exp(-a.time*11);
   a.tilt=a.peak*open;
   const shift=1.5*open;
   a.x=a.anchor.x+a.rx*.70+shift*cos(a.axis);
   a.y=a.anchor.y+a.ry*.70+shift*sin(a.axis);
   a.z=sin(a.tilt)*min(42,a.r*.62);
   a.rest=a.time>.44;
   continue
  }
  if(a.rest)continue;
  a.vz-=1150*dt;a.z+=a.vz*dt;a.x+=a.vx*dt*.43;a.y+=a.vy*dt*.43;a.rot+=a.spin*dt;
  if(a.z<0){a.z=0;a.rest=true}
 }
 liquidStep(dt);
}

