import {createCompositor,createPrimaryRenderer} from './gpu-material.js';
// 捏捏治愈屋 · local audio, single-player
'use strict';
const ready = dy.deferFeedReady();
const hosted=typeof dy!=='undefined';
const create=()=>document.createElement('canvas');
const primaryRenderer=createPrimaryRenderer();
const display=primaryRenderer.domElement;if(!display.parentNode&&document.body)document.body.appendChild(display);
const hudCanvas=document.createElement('canvas');
let c=hudCanvas.getContext('2d');const layerUnder=create(),layerOver=create();layerUnder.width=layerUnder.height=layerOver.width=layerOver.height=792;const compositor=createCompositor(primaryRenderer,hudCanvas,layerUnder,layerOver);let underDirty=true,underKey='',uiDirty=true;
let visible=true,feed=true,areaInfo=null;
const off=(w,h=w)=>{const a=create();a.width=w;a.height=h;return a};
const PI=Math.PI,T=2*PI,{sqrt,sin,cos,abs,max,min,floor,exp,hypot,random}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const byte=v=>v<=0?0:v>=255?255:Math.round(v)||0;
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
let idx=0,toy=toys[0],playable=false,opened=0,mode='',since=0,reveal=-1,actions=[],changed=true;
let width,height,scale,left,top,H,cy,D,btnY,hdr,safe,pressed='',pressedID=null;
// V9: independent CC0 physical recordings, one foreground kneading texture.
// Package-relative URLs let the H5 adapter resolve deferred audio files.
const effects=(()=>{
 const active=new Set(),beds=new Map(),seq={},audioPool=[];
 let muted=false,lastHit=0,lastFilm=0,lastMove=0,speed=0,timer=0,previewTimer=0,laugh=[],lastFracture=0,motionCracks=0;
 function source(key,vol,pitch,loop=false){
  if(muted||!visible||active.size>=6)return;
  let slot=audioPool.find(a=>!a.busy&&a.key===key)||audioPool.find(a=>!a.busy);
  try{if(!slot){if(audioPool.length>=6)return;const audio=new Audio();slot={audio,busy:false,key:null,finish:null};audio.addEventListener('ended',()=>slot.finish?.());audio.addEventListener('error',()=>slot.finish?.());audioPool.push(slot)};slot.busy=true}catch(e){return}
  const s=slot.audio;
  let ended=false,frame=0,timeout,level=loop?clamp(vol*.65):clamp(vol),target=level,smoothing=.075,lastRate=0,currentRate=pitch;
  function dispose(){
   if(ended)return;
   ended=true;clearInterval(frame);clearTimeout(timeout);active.delete(obj);
   for(const [id,bed] of beds)if(bed===obj)beds.delete(id);
   slot.finish=null;slot.busy=false;try{s.pause();s.currentTime=0}catch(e){}
  }
  const obj={
   set(v,r,t=.075){
    if(ended)return;
    target=clamp(v);smoothing=max(.06,t);
    const now=Date.now();
    if(r&&now-lastRate>125&&abs(r-currentRate)>.035){currentRate=mix(currentRate,clamp(r,.6,1.8),.35);lastRate=now;try{s.playbackRate=currentRate}catch(e){}}
    if(!frame)frame=setInterval(()=>{
     level+=(target-level)*min(1,.016/smoothing);
     if(abs(target-level)<.003){level=target;clearInterval(frame);frame=0}
     try{s.volume=clamp(level)}catch(e){dispose()}
    },16)
   },
   fade(t){if(ended)return;obj.set(0,null,t*.42);clearTimeout(timeout);timeout=setTimeout(dispose,t*1000)},
   dispose
  };
  active.add(obj);
  try{
   slot.finish=dispose;s.loop=loop;s.volume=level;if(slot.key!==key){s.src='sfx/'+key+'.mp3';slot.key=key}else{try{s.currentTime=0}catch(e){}}
   try{s.playbackRate=clamp(pitch,.6,1.8)}catch(e){}
   if(!loop)timeout=setTimeout(dispose,9000);
   const started=s.play();if(started&&started.catch)started.catch(dispose);
   return obj
  }catch(e){dispose()}
 }

 function release(){
  clearTimeout(timer);lastMove=speed=0;motionCracks=0;lastFracture=0;
  for(const v of beds.values())v.fade(.23);
  beds.clear()
 }
 function stop(){
  release();lastHit=0;queueUntil=0;for(const id of delays)clearTimeout(id);delays.clear();clearTimeout(previewTimer);laugh.forEach(clearTimeout);laugh=[];
  for(const o of active)o.dispose()
 }
 function toggle(){
  muted=!muted;stop();progress.change(true)
 }
 function tap(id,vol,rate=1){
  const n=seq[id]=(seq[id]||0)+1;
  return source('m'+id+(n%2?'p':'q'),vol*palette[id].volume,rate*(.965+.07*random()))
 }
// Separate transients from sustained friction. Keep simultaneous contacts ordered.
 const recent={},delays=new Set();let queueUntil=0;
 function event(key,gain=1,rate=1){
  if(muted||['fold','tear','press','smile','tick','hard'].includes(key))return;
  const now=Date.now(),dt=now-(recent[key]||0);
  const total=key==='pearl'?6:key==='hard'?3:['tick','splash','honey','pops','cream'].includes(key)?2:1;
  if(key==='tick'&&dt<110||key==='hard'&&dt<145||key==='fold'&&dt<420)return;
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
  const now=Date.now();
  // One restrained actual fracture transient during a continuous kneading gesture.
  // Remaining texture is carried by the soft friction beds, not a repeated knock.
  if(motionCracks>=1||now-lastFracture<440||now-lastHit<210)return;
  motionCracks++;lastFracture=now;
  // Fracture visuals remain; no automatic repetitive knock.
 }
 function play(which){
  if(muted)return;
  const now=Date.now();
  if(which==='film'){if(now-lastFilm>1000){lastFilm=now;source('film'+(1+floor(random()*3)),.12,1)}return}
  if(which==='box'){tap(0,.32);return}
  if(which==='pop'){event('pearl',.55,1.11);return}
  if(which==='small'||beds.size||now-lastHit<280)return;
  lastHit=now;
  // Short actual material contact or first brittle crack, never a generic knock.
  const id=which==='snap'?toy.layers[0]:primaryMaterial();
  materialHit(id,which==='snap'?.32:.26)
 }
 function primaryMaterial(){
  const stock=toy.layers.every((v,j)=>v===recipes[idx][j]);
  const dominant=[8,4,2,7,5,6,4,9,9,8,0,3,6,4,5,8,5,8,6,8,1];
  return stock&&idx<21?dominant[idx]:toy.layers[2];
 }
 function materialHit(id,vol=.32){return tap(id,vol,1)}
 function rub(dist,blend,opened){
  if(muted||dist<.36)return;
  const now=Date.now(),dt=lastMove?clamp(now-lastMove,10,160):20;lastMove=now;
  speed=mix(speed,clamp(dist/dt*.8),.4);
  // No mix of old noise, no local-threshold oscillation: use the actual
  // selected material for the full kneading gesture, no identical shell bed.
  const id=primaryMaterial();
  const gain=(bag?.91:1)*(.28+.48*sqrt(speed))*(recent.pearl&&now-recent.pearl<125?.84:1);
  const rate=1;
  if(!beds.has(id)){
   const bed=source('m'+id+'r',gain,rate,true);
   if(bed)beds.set(id,bed)
  }
  for(const [key,bed] of beds)bed.set(key===id?gain:0,null,.10);
  clearTimeout(timer);timer=setTimeout(()=>{speed=0;lastMove=0;for(const bed of beds.values())bed.set(0,null,.13)},260)
 }
 function preview(id){
  stop();if(muted)return;
  tap(id,.79);previewTimer=setTimeout(()=>source('m'+id+'r',.32,1)?.fade(1.45),390)
 }
 function suspend(){stop();for(const slot of audioPool){try{slot.audio.pause();slot.audio.src=''}catch(e){}}audioPool.length=0}
 return {event,materialHit,fractured,stop,suspend,toggle,restore(v){muted=v;if(v)stop()},play,rub,preview,release,get muted(){return muted}}
})();

function save(){const previous=opened;opened|=1<<idx;if(opened!==previous)progress.change()}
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
  d[k]=byte(mix(242*tone+sheen,255*base+sheen*.25,milk));
  d[k+1]=byte(mix(15+54*ndl*ndl+sheen+20*fres,249*base+sheen*.32,milk));
  d[k+2]=byte(mix(78*tone+25*ndl+sheen,237*base+sheen*.5,milk));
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
 {name:'奶薯',w:246,h:284,soft:.94},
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

let giftProgress=0,giftGrab=null,giftOpened=false,bookPage=0,shapePage=0;
const starterShapes=[16],starterMask=starterShapes.reduce((m,i)=>m|1<<i,0);
const starterMaterials=(1<<1)|(1<<3)|(1<<4),starterParts=1;
let boxUnlocked=0,materialsUnlocked=starterMaterials,partsUnlocked=starterParts,boxRecipes={},giftUnlock=null,boxDraws=0,beadDraws=0;
function shapeUnlocked(i){return Number.isInteger(i)&&i>=0&&i<21&&!!((starterMask|boxUnlocked)&(1<<i))}
function matUnlocked(i){return Number.isInteger(i)&&i>=0&&i<10&&!!(materialsUnlocked&(1<<i))}
function partUnlocked(i){return Number.isInteger(i)&&i>=0&&i<8&&!!(partsUnlocked&(1<<i))}
function unlockedShapes(){return allShapes.filter(shapeUnlocked)}
function presetFor(i){return boxRecipes[i]?copyPlan(boxRecipes[i]):standard(i)}
function randomParts(i,family,want,kindPool){
 const a=toys[i],mask=maskAt(i),parts=[];
 const inside=(x,y)=>{const ix=floor(112*(x+.5)),iy=floor(112*(y+.5));return ix>=0&&ix<112&&iy>=0&&iy<112&&(mask?mask[4*(ix+112*iy)+3]>180:x*x+y*y<.12)};
 const radius=k=>k===3?7:15,base=standard(i).parts;
 for(let j=0;j<want;j++){
  const k=kindPool[j%kindPool.length],r=radius(k);let best=null,score=-Infinity;
  function consider(x,y){
   if(!inside(x,y)||!inside(x+r/a.w,y)||!inside(x-r/a.w,y)||!inside(x,y+r/a.h)||!inside(x,y-r/a.h))return;
   let gap=90;for(const p of parts){const d=hypot((x-p.x)*a.w,(y-p.y)*a.h)-r-radius(p.k)-2;if(d<0)return;gap=min(gap,d)}
   const q=gap+random()*18+max(0,y)*82;if(q>score){score=q;best={k,x,y}}
  }
  for(const p of base)consider(p.x,p.y);
  for(let n=0;n<280;n++)consider((random()-.5)*.80,(random()-.5)*.82);
  if(!best)for(let y=-.39;y<=.39;y+=.035)for(let x=-.39;x<=.39;x+=.035)consider(x,y);
  if(best)parts.push(best)
 }
 return parts
}
function blindPlan(i){
 const randInt=n=>floor(random()*n),pick=xs=>xs[randInt(xs.length)];
 const lockedMat=palette.map((_,j)=>j).filter(j=>!matUnlocked(j)),lockedParts=Array.from({length:8},(_,j)=>j).filter(j=>!partUnlocked(j));
 const layers=[randInt(10),randInt(10),pick([4,5,6,7,8,9])];
 if(lockedMat.length)layers[randInt(2)]=pick(lockedMat);
 const delta=boxDraws-2*beadDraws,withBeads=delta>=2?true:delta<=-2?false:random()<.52;
 const kinds=[pick([0,4,5,6,7]),lockedParts.length?pick(lockedParts):randInt(8),pick([0,4,5,6,7]),randInt(8)];
 const q={i,layers,wall:randInt(3),juice:1+randInt(2),thread:1+randInt(2),taste:standard(i).taste,parts:[],accent:true,coreFlow:true,keepOriginalColor:true};
 if(withBeads)q.parts=randomParts(i,null,2+randInt(3),kinds);
 if(boxRecipes[i]&&JSON.stringify(q)===JSON.stringify(boxRecipes[i]))q.layers[1]=(q.layers[1]+1)%10;
 return q
}
function restoreOriginalRecipe(q){
 if(q.keepOriginalColor===true)return q;
 const r={...q,taste:standard(q.i).taste,keepOriginalColor:true};delete r.inks;
 const old=q.parts||[],limit=q.i%2===0?0:2+q.i%3;
 r.parts=old.slice(0,limit).map(p=>({x:p.x,y:p.y,k:p.k}));
 return r
}
function chooseBlind(){
 let pool=allShapes.filter(i=>!(starterMask&(1<<i))&&!shapeUnlocked(i));
 if(!pool.length)pool=allShapes.filter(i=>!(starterMask&(1<<i)));
 const i=pool[floor(random()*pool.length)];reveal=i;prize=blindPlan(i);giftProgress=0;giftGrab=null;giftOpened=false;giftUnlock=null;since=0
}
function revealBlind(){
 if(giftOpened)return;giftOpened=true;giftProgress=1;giftGrab=null;since=0;
 const q=prize,wasShape=shapeUnlocked(q.i),newM=[...new Set(q.layers)].filter(i=>!matUnlocked(i)),newP=[...new Set(q.parts.map(p=>p.k))].filter(i=>!partUnlocked(i));
 giftUnlock={shape:!wasShape,mat:newM,parts:newP};
 boxUnlocked|=1<<q.i;opened|=1<<q.i;for(const i of q.layers)materialsUnlocked|=1<<i;for(const p of q.parts)partsUnlocked|=1<<p.k;
 boxRecipes[q.i]=copyPlan(q);boxDraws++;if(q.parts.length)beadDraws++;progress.change();effects.play('box')
}
const toyOrder=[16,18,19,20,15,10,8],allShapes=toyOrder.concat(toys.map((_,i)=>i).filter(i=>!toyOrder.includes(i)));
const taglines=['逐颗划爆','拉长折回','赶气开封','挤出笑窝','分区敲碎','流心卷花'];
const colors=[[226,45,72],[250,124,22],[105,174,38],[109,69,212]];

const channels=v=>[v>>>16,(v>>>8)&255,v&255];
const hexPaint=v=>'#'+v.toString(16).padStart(6,'0');

let bookTab=0,playPlan=null,prize=null,flash='',dismiss=0,planFrom='';
function notify(s){flash=s;dismiss=Date.now()+1600;changed=true}
const accentLayouts={"0":[[-0.25,0.2,7,16773611],[-0.08,0.22,0,15289709],[0.1,0.22,7,16153764],[0.25,0.2,0,15289709],[0,0.36,5,16375488]],"2":[[-0.25,0.18,5,16758360],[-0.08,0.19,7,16375488],[0.1,0.19,5,16108904],[0.25,0.18,0,15289709],[-0.13,0.34,6,11574004],[0.13,0.34,7,16773611]],"3":[[-0.29,-0.18,7,16773611],[0.28,-0.17,5,16108904],[-0.25,0.22,4,4705241],[0.25,0.22,7,16375488],[-0.002,0.348,5,16758360]],"4":[[-0.24,0.19,5,16758360],[-0.055,0.19,7,16375488],[0.14,0.19,5,16108904],[-0.13,0.33,7,16773611],[0.1,0.33,6,11574004]],"5":[[-0.24,-0.19,4,4705241],[0.18,-0.24,4,8632813],[-0.24,0.23,6,11574004],[0.22,0.2,4,9165767],[0.08,0.34,7,16773611]],"6":[[-0.23,0.21,5,16375488],[-0.05,0.25,0,16153764],[0.14,0.23,7,16773611],[-0.14,0.36,6,11574004],[0.06,0.36,5,16108904]],"8":[[0.268,0.111,0,15289709],[0.111,0.268,7,16773611],[-0.111,0.268,4,9165767],[-0.268,0.111,6,11574004],[-0.268,-0.111,5,16758360],[-0.111,-0.268,0,16153764],[0.111,-0.268,7,16375488],[0.268,-0.111,4,4705241]],"9":[[-0.14,0.25,4,9165767],[0.03,0.24,5,16108904],[0.19,0.26,7,16375488],[0,0.39,0,16153764]],"12":[[-0.23,0.2,0,16153764],[-0.06,0.21,5,16108904],[0.12,0.21,7,16773611],[0.27,0.17,4,9165767],[-0.08,0.35,6,11574004],[0.1,0.35,0,15289709]],"13":[[-0.2,0.26,6,11574004],[-0.04,0.24,4,8632813],[0.13,0.25,7,16773611],[0.27,0.22,0,16153764]],"15":[[-0.22,0.09,5,16758360],[-0.035,0.08,4,4705241],[0.15,0.1,7,16773611],[-0.2,0.27,6,11574004],[-0.02,0.28,5,16108904],[0.16,0.28,0,16153764]],"17":[[-0.19,-0.04,7,16773611],[0.01,-0.06,4,4705241],[0.2,-0.04,5,16758360],[-0.13,0.11,6,11574004],[0.1,0.11,0,16153764]],"18":[[-0.343,0.037,0,15289709],[-0.206,0.037,4,4705241],[-0.069,0.037,5,16758360],[0.069,0.037,6,11574004],[0.206,0.037,7,16153764],[0.343,0.037,0,16773611],[-0.343,0.222,5,16758360],[-0.206,0.222,6,11574004],[-0.069,0.222,7,16153764],[0.069,0.222,0,16773611],[0.206,0.222,0,15289709],[0.343,0.222,4,4705241]],"19":[[-0.25,-0.23,4,4705241],[-0.075,-0.23,7,16773611],[0.12,-0.23,0,16153764],[0.26,-0.18,6,11574004],[-0.24,0.23,5,16108904],[-0.06,0.23,7,16153764],[0.12,0.23,4,4705241],[0.27,0.19,6,11574004]],"20":[[-0.26,-0.25,1,8632813],[-0.08,-0.29,4,4705241],[0.1,-0.27,6,11574004],[0.28,-0.24,1,8632813],[-0.29,-0.04,4,9165767],[-0.1,-0.07,1,8632813],[0.1,-0.07,4,4705241],[0.29,-0.05,7,16773611],[-0.28,0.17,1,8632813],[-0.08,0.17,6,11574004],[0.1,0.16,1,8632813],[0.28,0.17,4,4705241],[-0.24,0.33,7,16773611],[-0.07,0.34,4,9165767],[0.1,0.34,6,11574004],[0.26,0.33,1,8632813]]};
function standard(i){
 const q={i,layers:recipes[i].slice(),wall:i===10?2:i===19?0:1,juice:i===8?2:1,thread:i===19?2:1,taste:i===15||i===2||i===3?1:i===9?2:0,parts:[]};
 if(i===16){
  const hero=[[-.235,.035,4,0x37cedc],[-.075,.018,0,0xff597b],[.085,.037,5,0xffb347],[.225,.075,6,0xaf82f5],[-.205,.183,7,0xffb6d0],[-.037,.16,6,0x8d79e0],[.132,.205,4,0x56dcda],[-.215,.327,0,0xeef5ff],[-.045,.305,5,0xf8b33f],[.125,.33,7,0xff90b6],[-.27,-.36,4,0x9cf0e4],[.26,-.36,6,0xdcc5ff],[0,-.28,5,0xffcf88]];
  for(const [x,y,k,paint] of hero)q.parts.push({x,y,k,paint})
 }
 const layout=accentLayouts[i];if(layout){for(const [x,y,k,paint] of layout)q.parts.push({x,y,k,paint});if(![18,20].includes(i))q.accent=true}
 if(i===8)for(let j=0;j<4;j++)q.parts.push({k:3,x:.15*cos((j+.25)*T/4),y:.15*sin((j+.25)*T/4)});
 return q
}
function makeToy(i,q){
 const a=toys[i],layers=q.layers.slice(),[outer,mid,core]=layers.map(id=>palette[id]);
 const variant=layers[2]!==recipes[i][2],f=q.juice&&(variant||q.coreFlow?core.flow:a.fill);
 const hasPearls=q.parts.some(o=>liquid(o.k));
 const col=paintAt(q,2)||(q.keepOriginalColor?(a.col||colors[q.taste]):((i===18||variant||(hasPearls&&!q.accent)||q.taste!==standard(i).taste)?colors[q.taste]:a.col||colors[q.taste]));
 return {...a,layers,outer,mid,core,soft:(.74+.26*a.soft)*mid.soft,pitch:.942+(i*7%17)*.008,
   fill:f?(variant||q.coreFlow?core.name:a.fill):'',col,
   creamRGB:paintAt(q,1)||(coreColors[i]||[251,222,210]).map((v,j)=>mix(v,mid.rgb[j],q.keepOriginalColor||layers[1]===recipes[i][1]?0:.48)),
   shellRGB:paintAt(q,0)||(q.keepOriginalColor||layers[0]===recipes[i][0]?sampleShell(i)||outer.rgb:outer.rgb),
   ribbonA:paintAt(q,1)||[132,226,228],ribbonB:paintAt(q,2)||[255,132,155],coloredCore:!!paintAt(q,2),
   stiff:[.64,1,1.51][q.wall],frog:i===15&&outer.soft>=.97,
   chewy:i===19||mid===palette[8]&&q.thread===2,
   sand:i===20||mid===palette[3]&&i!==10, brittle:i===10&&outer.soft<.97,
   tint:!q.keepOriginalColor&&layers[0]!==recipes[i][0],volume:[0,.67,1.13][q.juice],stretch:[0,.68,1.32][q.thread]}
}
function applyPlan(q,source){
 if(!shapeUnlocked(q.i)){notify('先从盲盒解锁这个形象');return}
 flash='';mission=-1;planFrom=source;reset(q.i,q)
}
function switchPreset(dir){
 const shapes=unlockedShapes(),at=shapes.indexOf(idx);
 applyPlan(presetFor(shapes[(at+dir+shapes.length)%shapes.length]),'')
}

function sampleShell(i){
 return [[248,134,147],[236,152,168],[219,139,48],[253,169,20],[185,93,42],[84,196,225],[187,122,87],[237,175,100],[196,28,82],[99,176,75],[62,170,127],[141,107,220],[250,107,97],[125,93,212],[206,133,69],[245,177,35],[237,186,56],[241,181,41],[234,151,71],[251,156,166],[80,191,236]][i];
}
// Original confectionery surfaces, shaded from height and slope at startup.
const sculpted=[];
function prepareDesserts(start=0,end=3){
 for(let kind=start;kind<end;kind++){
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
   const o=k*4;d[o]=byte(red*light+add);d[o+1]=byte(green*light+add);d[o+2]=byte(blue*light+add);d[o+3]=clamp((1-h)*120)*255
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

const artFiles=['art/friends.webp','art/naiwa1.webp','art/naiwa2.webp','art/naiwa3.webp','art/atlas.webp'];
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
   if(p.some((v,j)=>j%4===3&&v>0))g.putImageData(b,0,0)
  }
  const [cx,cy,r]=[[200,127,39],[209,187,37],[101,42,14]][i];
  // Isolate the mouth so source-atop only uses its alpha, never the frog body.
  const mask=off(2*r+4,r+4),mg=mask.getContext("2d");
  mg.translate(r+2,2);mg.scale(r,r);mg.beginPath();mg.moveTo(-1,0);
  mg.quadraticCurveTo(0,.21,1,0);mg.bezierCurveTo(.74,.85,-.68,.88,-1,0);
  mg.fillStyle='#663517';mg.fill();mg.globalCompositeOperation='source-atop';
  mg.fillStyle='#ef8763';mg.beginPath();mg.arc(.04,.92,.57,0,T);mg.fill();
  g.drawImage(mask,cx-r-2,cy-2);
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

let atlas;
const W=480,half=W/2,L=W*W,step=4,G=W/step+1,S=W/2;
let rasterAt=0,rasterInterval=32,needsSharp=false,wrapAt=0,shadowCacheDirty=true,shadowCache=null;
const field=n=>new Float32Array(n),map=off(W),mc=map.getContext('2d'),raw=off(W),rc=raw.getContext('2d',{willReadFrequently:true});
let px,out,buf,baseShadow=off(W),shadow=baseShadow.getContext('2d'),pressureLayer=null;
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
 shadowCacheDirty=true;underKey="";underDirty=true;wrapAt=0;rasterAt=0;needsSharp=false;bagCacheReady=false;
 playPlan=q;idx=i;toy=makeToy(i,q);flash='';mode='';count=0;fingers=[];crumbs=[];drops=[];running=0;pits.fill(0);fluid.fill(0);
 effects.stop();
 lastStage=0;
 for(let v of cells)v.goal=v.m=v.ox=v.oy=v.delay=v.loose=v.stage=0;
 openedShell=false;
 rc.clearRect(0,0,W,W);
 const w=toy.w*1.28,h=toy.h*1.28;
 if(paintAt(q,0)||toy.tint)rc.drawImage(painted(q),half-w/2,half-h/2,w,h);
 else toyImage(rc,i,half-w/2,half-h/2,w,h);
 px=rc.getImageData(0,0,W,W).data;
 // Remove stray subpixel alpha at atlas borders.
 for(let k=0;k<L;k++)if(px[4*k+3]<42)px[4*k+3]=0;
 cleanMix();clearWrap();seedDough();
 // Some hosts can draw a sprite but return transparent pixels on readback.
 // Keep the drawn sprite and give the simulation a separate contact surface.
 const emptySurface=beads.length===0;
 pressureLayer=emptySurface?shadow.createImageData(W,W):null;
 if(emptySurface){
  px=roundedSurface(w,h,toy.shellRGB);
  seedDough()
 }
 out=mc.createImageData(W,W);buf=out.data instanceof Uint8ClampedArray?out.data:new Uint8ClampedArray(L*4);buf.set(px);if(buf!==out.data)out.data.set(buf);
 if(emptySurface){mc.clearRect(0,0,W,W);mc.drawImage(raw,0,0)}
 else mc.putImageData(out,0,0);
 shadow.clearRect(0,0,W,W);shadow.drawImage(map,0,0);
 shadow.globalCompositeOperation='source-in';shadow.fillStyle='#492337';shadow.fillRect(0,0,W,W);shadow.globalCompositeOperation='source-over';
 prepMatter();save();age=0;changed=true;
}
function roundedSurface(w,h,color){
 const data=new Uint8ClampedArray(L*4),rx=.48*w,ry=.48*h;
 for(let y=0;y<W;y++){
  const v=(y-half)/ry;
  if(abs(v)>=1)continue;
  for(let x=0;x<W;x++){
   const u=(x-half)/rx,q=u**4+v**4;
   if(q>=1)continue;
   const p=(x+y*W)*4,light=1-.16*q-.08*(u+v);
   data[p]=color[0]*light;data[p+1]=color[1]*light;data[p+2]=color[2]*light;
   data[p+3]=255*clamp((1-q)*32)
  }
 }
 return data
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
 const hop=toy.brittle?22:16,n=toy.brittle?21:29;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=10+i*hop+(j%2)*hop*.5+(rnd()-.5)*4,y=12+j*hop+(rnd()-.5)*4;
  if(px[(floor(y)*W+floor(x))*4+3]>155)
   beads.push({x,y,u:x,v:y,damage:0,grain:rnd(),work:0,ink:0,rub:0,phase:x*.021+y*.043+sin(.029*x+.016*y)*1.8});
 }
}
function materialAlpha(x,y){
 if(x<0||y<0||x>=W||y>=W)return 0;
 const i=floor(x/step),j=floor(y/step),n=j*G+i,fx=x/step-i,fy=y/step-j;
 const sample=a=>mix(mix(a[n],a[n+1],fx),mix(a[n+G],a[n+G+1],fx),fy);
 const den=sample(density),lump=sample(dome);if(den<.001&&lump<7)return 0;
 const X=clamp(floor(x+sample(mx)+.5),0,W-1),Y=clamp(floor(y+sample(my)+.5),0,W-1);
 return max(255*clamp((lump-13)*.49),mix(px[(Y*W+X)*4+3],255*clamp((den-2.67)*1.68),clamp(sample(knead)*4+sample(torn)*1.56)))*clamp((min(x,y,W-x,W-y)-19)*.57)
}
function hitToy(x,y){
 if(x<1||y<1||x>=W-1||y>=W-1)return false;
 const k=4*(floor(y)*W+floor(x));
 return materialAlpha(x,y)>70||beads.some(a=>(a.x-x)**2+(a.y-y)**2<280)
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
let wrapDirty=true,bagCacheReady=false;
function clearWrap(){
 grips.clear();pose.x=pose.y=pose.angle=0;
 filmX.fill(0);filmY.fill(0);filmZ.fill(0);wrapDirty=true;bagCacheReady=false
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
 if(bagCacheReady)return;
 bagCacheReady=true;wrapDirty=false;pressFilm();vacuumContour();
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
   back[k]=188+glare*24;back[k+1]=190+glare*34;back[k+2]=231;back[k+3]=byte((52+58*wav+sheet*12+(border<15?41:0))*edgeOpacity);
   const bright=gloss>=-6;
   pix[k]=bright?252:87;pix[k+1]=bright?254:93;pix[k+2]=bright?255:135;
   pix[k+3]=byte(edgeOpacity*(bright?7+max(0,gloss)+wav*13:min(69,abs(gloss)*.88)));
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
 air={x:238,y:291,full:toy.sand&&bag&&idx!==16,open:false,load:0,active:false};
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
  effects.materialHit(p.k===1?1:0,.23);
  const col=p.k===1?[192,239,255]:[248,169,79];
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
   if(p.last!==stroke){p.last=stroke}continue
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
 if(!craft.smile&&craft.wx+craft.wy>.83){craft.smile=true}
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
 settleParcels(2);dirty=true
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
  if(diff>49+113*stick&&stick&&!p.broke){p.broke=true;craft.torn++}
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
   if(r>85+88*stick&&!f.broke&&stick){craft.torn++;f.broke=true}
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
  effects.play('crush');
  sense(f.x,f.y,0,0,.45,f.stroke);return
 }
 const [u,v]=localUV(f.x,f.y),a=cells[group[floor(v)*W+floor(u)]];
 if(a.stage||!f.fresh){
  f.stage=lastStage=a.stage>=2||!f.fresh?3:2;
  if(f.stage===3){f.open=true;if(toy.fill&&!openedShell)expose(f)}
  else{fracture(u,v,78,true);effects.play('crush')}
 }else if(playPlan.wall===2){
  f.stage=lastStage=0;loadThumb(f,.16)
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
 // No repeated stage-event sound during motion.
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
function holdingInclusions(){return !playPlan?.accent&&pieces.some(p=>p.k!==3&&!p.broken)}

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
function spreadCoat(x,y,stride,p){for(let dy=0;dy<stride;dy++)for(let dx=0;dx<stride;dx++){if(!dx&&!dy)continue;const j=4*((y+dy)*W+x+dx);buf[j]=buf[p];buf[j+1]=buf[p+1];buf[j+2]=buf[p+2];buf[j+3]=buf[p+3]}}
function computeCoatFields(){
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
 return {wet,dye,bits,mash,dyeMix,dyeWeight};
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
const phaseA=field(G*G),phaseB=field(G*G),phaseFoldA=field(G*G),phaseFoldB=field(G*G),gridX=field(G*G),gridY=field(G*G);
for(let k=0;k<G*G;k++){const x=k%G*step,y=floor(k/G)*step;gridX[k]=x;gridY[k]=y;phaseA[k]=.044*x+.021*y+1.8*sin(.032*y+.015*x);phaseB[k]=4.5*cos(.045*x-.077*y+1.9*sin(x*.05));phaseFoldA[k]=.074*sin(.075*x+.045*y);phaseFoldB[k]=.08*cos(.05*x-.031*y)}
let surfaceBeads=null,surfaceState=null,surfaceFrames=0;
function surface(){
 const size=beads.length*10+presses.length*4+folds.length*6+3;
 if(surfaceBeads!==beads||!surfaceState||surfaceState.length!==size){surfaceBeads=beads;surfaceState=new Float64Array(size);surfaceState.fill(NaN)}
 let kState=0,changedState=false;const check=v=>{if(surfaceState[kState]!==v){surfaceState[kState]=v;changedState=true}kState++};check(idx);check(beads.length);check(presses.length);for(const a of beads){check(a.x);check(a.y);check(a.ridge||0);check(a.ratio||0);check(a.work);check(a.ink);check(a.phase);check(a.damage);check(a.u);check(a.v)}for(const a of presses){check(a.x);check(a.y);check(a.r);check(a.depth)}for(const f of folds){check(f.a.x+f.ox);check(f.a.y+f.oy);check(f.r);check(f.h);check(f.age);check(f.a.work)}if(!changedState&&surfaceFrames++>0)return;

 swirl.fill(0);hueBand.fill(0);
 knead.fill(0);pigment.fill(0);ribbons.fill(0);dome.fill(0);density.fill(0);mx.fill(0);my.fill(0);torn.fill(0);pits.fill(0);stain.fill(0);ripple.fill(0);
 const weight=toy.brittle?1.890625:1;
 for(const a of beads){const lo=max(0,floor((a.x-49)/step)),hi=min(G-1,floor((a.x+49)/step)),grain=a.grain-.5,ux=a.u-a.x,vy=a.v-a.y;const ridge=a.ridge,ratio=a.ratio,work=a.work,ink=a.ink,phase=a.phase,damage=a.damage;
  for(let j=max(0,floor((a.y-49)/step));j<=min(G-1,floor((a.y+49)/step));j++){const dy=j*step-a.y,row=j*G,dy2=dy*dy;for(let i=lo;i<=hi;i++){const dx=i*step-a.x,t=1-(dx*dx+dy2)/2401;if(t<=0)continue;const k=row+i,p=t*t*t*weight;ripple[k]+=p*grain;swirl[k]+=p*ridge;hueBand[k]+=p*ratio;knead[k]+=p*work;pigment[k]+=p*ink;ribbons[k]+=p*phase;density[k]+=p;mx[k]+=p*ux;my[k]+=p*vy;torn[k]+=damage*p}}
 }
 for(const a of presses)accumulate(a,a.r*1.57,(k,t)=>{
  pits[k]+=a.depth*(11*t-57*t*t*t*t);
 });
 for(const f of folds){
  const strength=1-exp(-11*f.age);
  accumulate({x:f.a.x+f.ox,y:f.a.y+f.oy},f.r,(k,t)=>{
   const b=f.h*strength*Math.pow(t,.82)*(1+phaseFoldA[k]+phaseFoldB[k]);
   const old=dome[k];
   dome[k]=max(b,old)+max(0,1-abs(b-old)/14)**2*min(4,b*.20,old*.20);
   torn[k]+=density[k]*strength*t*t*.43;
  })
 }
 for(let k=0;k<G*G;k++){
  const den=density[k],w=1/max(den,.001),x=gridX[k],y=gridY[k];
  mx[k]*=w;my[k]*=w;knead[k]*=w;pigment[k]*=w;ribbons[k]*=w;
  swirl[k]*=w;hueBand[k]*=w;const worked=knead[k];dome[k]*=(1-worked)**2;torn[k]=min(1,torn[k]*w);
  const dip=pits[k]===0?0:55*Math.tanh(max(-42,pits[k])/55);
  ripple[k]*=w;
  if(!den&&!dome[k]&&!pits[k]&&!torn[k]&&!worked){mz[k]=0;stain[k]=0;continue}
  const wave=sin(phaseA[k]+ripple[k]*11);
  const fold=4.9*wave-7*exp(-wave*wave*6)+phaseB[k]+ripple[k]*46;
  const phase=ribbons[k]+.6*sin(ribbons[k]*1.84+mx[k]*.034);
  const vein=sin(phase+.84*sin(phase*.61+my[k]*.052));
  stain[k]=vein;
  mz[k]=38*Math.log1p(den*.76)+dip*.9+swirl[k]*(toy.frog?22:15)+fold*torn[k]*(.39-.21*worked)+dome[k]
   +worked*(1.3+4.3*(1-worked))*(vein-1.78*exp(-vein*vein*12));
 }
 for(let k=G+1;k<G*G-G-1;k++){
  const x=gridX[k],y=gridY[k];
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
 const stepSize=toy.brittle?(small?11:10):(small?6:5);
 if(!a.tessellation){
  const edge=[];
  for(let i=0;i<n;i++){
   const [x,y]=poly[i],[X,Y]=poly[(i+1)%n],dx=X-x,dy=Y-y,cuts=max(1,Math.ceil(hypot(dx,dy)/stepSize));
   for(let j=0;j<cuts;j++){const f=j/cuts,bow=(.043*sin(i*7+a.sx)+.025*cos(10*f+i))*sin(PI*f);edge.push([x+f*dx+dy*bow,y+f*dy-dx*bow])}
  }
  const m=edge.length,rings=max(3,Math.ceil(a.r/stepSize)),rows=[];
  for(let j=1;j<=rings;j++){const q=j/rings,row=new Float32Array(m*2);for(let i=0;i<m;i++){row[i*2]=mix(cx,edge[i][0],q);row[i*2+1]=mix(cy,edge[i][1],q)}rows.push(row)}
  a.tessellation={rows,m,rings};
 }
 const {rows,m,rings}=a.tessellation,center=point(cx,cy,0);
 let prev=Array(m).fill(center);
 for(let j=1;j<=rings;j++){
  const vertices=rows[j-1],row=new Array(m);
  for(let i=0;i<m;i++)row[i]=point(vertices[i*2],vertices[i*2+1],j===rings?1:0);
  for(let i=0;i<m;i++){const h=(i+1)%m;face(prev[i],row[i],row[h]);if(j>1)face(prev[i],row[h],prev[h])}
  prev=row
 }
 // The exposed edge has a thin inner layer of milk glaze.
 const inner=prev.map(p=>({...p,x:p.x+.85*toy.stiff,y:p.y+3.05*toy.stiff,z:p.z-1.9,r:toy.sand?157:252,g:toy.sand?226:220,b:toy.sand?247:190,rim:0}));
 for(let i=0;i<m;i++){
  const h=(i+1)%m;
  face(prev[i],inner[i],inner[h]);face(prev[i],inner[h],prev[h])
 }
}
function face(a,b,c){const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y;if(abs(dx*ey-ex*dy)<.0001)return;compositor.pipeline.face(a,b,c)}
function renderBody(){
 if(!dirty)return;dirty=false;surface();
 compositor.pipeline.beginShell();for(const a of crumbs)if(a.tile)peelMesh(a);
 const coatFields=jam.length||grit.length?computeCoatFields():null;
 compositor.pipeline.update({px,raw,needsCanvasTexture:!!pressureLayer,group,edge,side,chips,cells,density,dome,mx,my,torn,knead,lights,spec,ripple,pigment,stain,hueBand,pits,toy,idx,shell:clamp(travel/72+count*.29),fold:craft.fold,coatFields});changed=true;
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
 if(anchorAt(f.x,f.y).work<.31)rise(f.x+25,f.y-12,49,25)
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


const ink='#1c1d23';
const path=(draw,fill,line,weight=1)=>{c.beginPath();draw();if(fill){c.fillStyle=fill;c.fill()}if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke()}};
function box(x,y,w,h,r,fill,line,b){
 path(()=>{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()},fill,line,b)
}
function disk(x,y,r,col,line,w){path(()=>c.arc(x,y,r,0,T),col,line,w)}
function oval(x,y,a,b,rot,col,line,w){c.save();c.translate(x,y);c.rotate(rot);c.scale(a/b,1);disk(0,0,b,col,line,w);c.restore()}
function stroke(list,col,w){path(()=>{c.moveTo(...list[0]);for(let i=1;i<list.length;i++)c.lineTo(...list[i])},null,col,w)}
function gradient(g,colors){colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
const lin=(y,h,...colors)=>gradient(c.createLinearGradient(0,y,0,y+h),colors);
let backdrop=null,tabFocus=-1;
const subtle='#656773',accent='#ce305c';
function txt(s,x,y,size,color=ink,bold=true){
 c.textAlign='center';c.textBaseline='middle';
 c.font=(bold?'600 ':'400 ')+size+'px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
 c.fillStyle=color;c.fillText(s,x,y+.3)
}
function hit(name,x,y,w,h){actions.push({name,x,y,w,h})}
function shadowed(blur,y,color,draw){
 c.save();c.shadowColor=color;c.shadowBlur=blur*scale*safe;c.shadowOffsetY=y*scale*safe;draw();c.restore()
}
function glass(x,y,w,h,r,fill='#ffffffad'){
 shadowed(17,6,'#25264815',()=>box(x,y,w,h,r,fill));
 box(x+.4,y+.4,w-.8,h-.8,r-.4,null,lin(y,h,'#fffffffa','#ffffff50','#ffffffad'),1.2)
}
function icon(kind,x,y,w=22,col=ink){
 c.save();c.translate(x,y);c.scale(w/24,w/24);
 const line=(a,b=1.85)=>stroke(a,col,b);
 if(kind==='book'||kind==='gallery'){
  for(const i of [-1,1])for(const j of [-1,1])box(5.7*i-4,5.7*j-4,8,8,2.6,null,col,1.75)
 }else if(kind==='sound'){
  path(()=>{c.moveTo(-10,-3);c.lineTo(-6,-3);c.lineTo(-1,-8);c.quadraticCurveTo(.4,-9,.4,-7);c.lineTo(.4,7);c.quadraticCurveTo(.4,9,-1,8);c.lineTo(-6,3);c.lineTo(-10,3);c.closePath()},col,col,1.2);
  if(effects.muted){line([[5,-3],[11,3]]);line([[5,3],[11,-3]])}
  else for(let r of [5.7,10])path(()=>c.arc(0,0,r,-.76,.76),null,col,1.9)
 }else if(kind==='gift'){
  box(-10,-4,20,5,1.5,null,col,1.75);box(-8.3,1,16.6,9,1.5,null,col,1.75);line([[0,-4],[0,10]]);
  for(const i of [-1,1])path(()=>{c.moveTo(0,-4);c.bezierCurveTo(1*i,-14,10*i,-10,6*i,-6);c.quadraticCurveTo(5*i,-4,0,-4)},null,col,1.85)
 }else if(kind==='close'){line([[-6,-6],[6,6]]);line([[6,-6],[-6,6]])}
 else if(kind==='bare'||kind==='bag'){
  box(-8,-7,16,16,3,null,col,1.6);line([[-7,-3],[7,-3]],1.4);
  if(kind==='bare')line([[-8,-11],[6,-13]],1.7)
 }else{
  const side=kind==='next'?1:-1;line([[-3*side,-7],[4*side,0],[-3*side,7]],2.25)
 }
 c.restore()
}
function roundControl(kind,x,y,r=22){
 glass(x-r,y-r,r*2,r*2,r,pressed===kind?'#d7d9dfce':'#ffffff9e');icon(kind,x,y,r*.97);
 hit(kind,x-24,y-24,48,48)
}
function control(kind,x,y,w,label,black){
 const h=56;
 c.save();c.translate(x+w/2,y);if(pressed===kind)c.scale(.956,.956);
 if(black)shadowed(18,7,'#1d1d3930',()=>box(-w/2,-h/2,w,h,28,lin(-28,56,'#33343b','#16171c')));
 else glass(-w/2,-h/2,w,h,28,'#ffffffc9');
 const color=black?'#ffffff':ink;
 if(kind==='gift'||kind==='book')icon(kind,-28,0,19,color);
 txt(label,kind==='gift'||kind==='book'?12:0,0,16,color);
 c.restore();hit(kind,x,y-h/2,w,h)
}
function table(){
 const bw=width/scale,bh=height/scale,x0=-left/scale,y0=-top/scale;
 c.fillStyle=lin(y0,bh,'#fafafd','#eeeef4','#e3e4ec','#f6f6fa');c.fillRect(x0-1,y0-1,bw+2,bh+2);
 function light(x,y,r,color){
  c.fillStyle=gradient(c.createRadialGradient(x,y,1,x,y,r),[color,color.slice(0,7)+'00']);
  c.fillRect(x0-1,y0-1,bw+2,bh+2)
 }
 light(56,cy-139,368,'#fff6f3ed');light(333,cy+96,392,'#c9cdeb7a');light(125,H,414,'#ffffffa6');
 backdrop=off(hudCanvas.width,hudCanvas.height);backdrop.getContext('2d').drawImage(hudCanvas,0,0)
}
function heading(){
 roundControl('book',45,hdr);if(!hosted)roundControl('sound',355,hdr);
 txt('捏捏治愈屋',200,hdr-6,17);
 txt('V14 · 原色盲盒',200,hdr+16,12,purple,false);
 const y=hdr+61;
 box(104,y-20,192,40,20,'#5e607416','#ffffff89',.9);
 shadowed(6,2,'#28294920',()=>box(107+Number(bag)*93,y-17,93,34,17,'#ffffff'));
 for(const i of [0,1]){
  const x=153.5+i*93,sel=Number(bag)===i,name=i?'bag':'bare';
  const color=sel?ink:subtle;
  icon(name,x-(i?25:19),y+1,16,color);txt(i?'真空袋':'开袋',x+9,y,14,color,sel);
  hit(name,x-46,y-22,92,44)
 }
}
function body(){
 const main=c;const key=idx+"|"+bag+"|"+bagCacheReady;
 if(underKey!==key||shadowCacheDirty){c=layerUnder.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,792,792);c.scale(1.5,1.5);c.translate(24,24);
 if(bag){drawWrap();c.drawImage(lining,0,0,W,W)}
 if(!shadowCache)shadowCache=off(W+48);
 if(shadowCacheDirty){const sh=shadowCache.getContext('2d');sh.clearRect(0,0,W+48,W+48);sh.globalAlpha=.019;for(let i=0;i<14;i++)sh.drawImage(baseShadow,24+5+cos(i*2.4)*sqrt(i)*4,24+13+sin(i*2.4)*sqrt(i)*4);sh.globalAlpha=1;shadowCacheDirty=false}
 c.drawImage(shadowCache,-24,-24);underDirty=true;underKey=idx+"|"+bag+"|"+bagCacheReady;
 }
 c=layerOver.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,792,792);c.scale(1.5,1.5);c.translate(24,24);
 for(const a of grit){if(a.blend>.98)continue;const r=(1.5+4*a.seed)*(1-a.blend*.68),theta=a.seed*22+a.blend*4;c.save();c.translate(a.x,a.y);c.rotate(theta);c.globalAlpha=.74-.57*a.blend;c.fillStyle='rgb('+a.col.map(byte).join(',')+')';c.beginPath();c.moveTo(-.55*r,-r*.32);c.lineTo(0,-r*.7);c.lineTo(r,0);c.lineTo(0,r*.7);c.lineTo(-.55*r,r*.32);c.closePath();c.fill();c.restore()}
 silkyThreads();drawPieces();questTrail();if(bag){c.drawImage(skin,0,0,W,W);printFilm();airLens()}c=main;
}
let greyCanvas=null;
function greyToy(i,x,y,w){
 if(!greyCanvas)greyCanvas=off(80);
 const g=greyCanvas.getContext('2d'),h=w*toys[i].h/toys[i].w,r=min(80/toys[i].w,80/toys[i].h),gw=toys[i].w*r,gh=toys[i].h*r;
 g.clearRect(0,0,80,80);toyImage(g,i,(80-gw)/2,(80-gh)/2,gw,gh);g.globalCompositeOperation='source-in';g.fillStyle='#aeacb7';g.fillRect(0,0,80,80);g.globalCompositeOperation='source-over';
 c.drawImage(greyCanvas,x-w*40/gw,y-h*40/gh,w*80/gw,h*80/gh)
}
function lockMark(x,y,s){c.save();c.translate(x,y);c.scale(s/10,s/10);path(()=>{c.moveTo(-4,-1);c.lineTo(-4,-4);c.arc(0,-4,4,PI,0);c.lineTo(4,-1)},null,subtle,2);box(-6,-1,12,9,2.5,subtle);disk(0,3,1.3,'#fff');c.restore()}
function tip(){
 const y=H-184-(H-677)*.088;
 roundControl('prev',52,y+12,20);roundControl('next',348,y+12,20);
 txt(toy.name,200,y,25);
 // Live caption draws independently of cached static controls.
 const shapes=allShapes,at=shapes.indexOf(idx);
 for(let i=-2;i<=2;i++){
  const z=shapes[(at+i+shapes.length)%shapes.length],cx=200+i*46;
  if(!i)disk(cx,y+70,20,'#fff',ink,1.5);
  c.globalAlpha=i?.76:1;if(shapeUnlocked(z))thumbnail(z,cx,y+70,min(27,27*toys[z].w/toys[z].h));else{greyToy(z,cx,y+70,min(27,27*toys[z].w/toys[z].h));lockMark(cx+12,y+59,6)}c.globalAlpha=1;
  hit('pick'+z,cx-22,y+48,44,44)
 }
 control('tasks',14,btnY,77,'挑战',false);
 control('diy',97,btnY,101,'材质 DIY',false);
 control('reset',204,btnY,75,'重捏',false);
 control('gift',285,btnY,101,'盲盒',true)
}
function modal(){
 actions=[];c.save();c.translate(200,H/2);
 if(mode==='gift'){c.fillStyle='rgba(27,26,39,.29)';c.fillRect(-width/scale,-height/scale,width*2/scale,height*2/scale);toyBox()}
 else if(mode==='diy')studio();else if(mode==='colors')colorScreen();else if(mode==='shapes')shapeMenu();else if(mode==='shelf')favorites();else library();c.restore()
}
const purple='#5b46e6',lime='#deff68';
function mascot(x,y,r){
 c.save();c.translate(x,y);c.scale(r/26,r/26);c.rotate(-.15);
 path(()=>{for(let j=0;j<144;j++){
  const a=j*T/144,h=25+2.3*cos(a*12);
  if(j)c.lineTo(h*cos(a),h*sin(a));else c.moveTo(h,0)
 }c.closePath()},lime,'#ffffff',2.5);
 oval(-6,-5,2.3,5,0,ink);oval(6,-5,2.3,5,0,ink);
 path(()=>c.arc(0,0,13,.29,PI-.29),null,ink,2.6);c.restore()
}
function printFilm(){
 const n=6*N+7;
 c.save();c.translate(63+filmX[n]*.18,61+filmY[n]*.18);
 mascot(0,0,27);c.restore();
 c.save();c.translate(386,45);
 txt('SQUISH   /   '+String(allShapes.indexOf(idx)+1).padStart(2,'0'),0,0,13,purple);
 c.restore();
 c.save();c.translate(48,427);
 box(-13,-15,101,29,14,purple);
 txt('NIE   NIE  ✦',38,0,14,'#ffffff');c.restore();
 c.save();c.translate(366,420);
 for(let j=0;j<24;j++){c.fillStyle='#373449';c.fillRect(j*3.16,0,1+(j*7%5)*.35,18)}
 c.restore()
}
function target(name,x,y,w,h){
 hit(name,x+200,y+H/2,w,h)
}
function pill(name,x,y,w,h,label,selected=false,font=14){
 const touched=pressed===name;
 box(x,y,w,h,min(h/2,14),selected?(touched?'#4735b8':purple):touched?'#e0dcf9':'#ffffff',selected?null:'#e4e4ed',1);
 txt(label,x+w/2,y+h/2,font,selected?'#fff':ink);target(name,x,y,w,h)
}
function sheet(title){
 c.fillStyle='#f7f7fc';c.fillRect(-width/scale,-height/scale,2*width/scale,2*height/scale);
 txt(title,0,-285,20);
 roundControl('close',149,-285,17);
 const a=actions.at?actions.at(-1):actions[actions.length-1];a.x+=200;a.y+=H/2;
}
function segment(names,labels,y,x,w,active){
 const u=w/names.length;
 box(x,y,w,40,18,'#e8e8f1');
 for(let j=0;j<names.length;j++){
  if(active===j)shadowed(5,2,'#382b6519',()=>box(x+u*j+3,y+3,u-6,34,15,'white'));
  txt(labels[j],x+u*(j+.5),y+20,14,active===j?purple:subtle,active===j);
  target(names[j],x+u*j,y,u,40)
 }
}
function library(){
 sheet('捏捏图鉴');
 segment(['featured','tasks','boxAlbum'],['玩具 '+unlockedShapes().length+'/21','小挑战','盲盒收藏'],-252,-162,324,bookTab);
 if(!bookTab){
  for(const [j,i] of allShapes.entries()){
   const x=-123+(j%4)*82,y=-167+floor(j/4)*68,owned=shapeUnlocked(i);
   box(x-38,y-32,76,65,13,owned?'#fff':'#eeedf1',idx===i?purple:'#e1e0e7',idx===i?2:1);
   if(owned)thumbnail(i,x,y-8,min(39,39*toys[i].w/toys[i].h));else{greyToy(i,x,y-8,min(39,39*toys[i].w/toys[i].h));lockMark(x+25,y-19,8)}
   txt(toys[i].name,x,y+21,11.1,owned?ink:subtle);target('pick'+i,x-38,y-32,76,65)
  }
  txt(flash||('已解锁 '+unlockedShapes().length+' / 21 · 灰色仅从盲盒获得'),0,245,13,flash?purple:subtle,false);
 }else if(bookTab===2){
  const list=allShapes.filter(i=>!(starterMask&(1<<i))),pages=Math.ceil(list.length/8);bookPage=min(bookPage,pages-1);
  for(const [j,i] of list.slice(bookPage*8,bookPage*8+8).entries()){
   const x=j%2?83:-83,y=-165+floor(j/2)*93,q=boxRecipes[i],owned=shapeUnlocked(i);
   box(x-78,y-34,156,86,14,owned?'#fff':'#eeedf1','#e3e1ec',1);
   if(q)displayToy(q,x-44,y+4,min(53,53*toys[i].w/toys[i].h));else{greyToy(i,x-44,y+4,min(48,48*toys[i].w/toys[i].h));lockMark(x-26,y-12,8)}
   txt(toys[i].name,x+25,y-13,12.5,owned?ink:subtle);
   txt(q?palette[q.layers[0]].name+' · '+(q.parts.length?q.parts.length+'珠':'纯捏'):'等待拆盒',x+25,y+11,10.5,owned?purple:subtle,false);
   if(owned&&q)target('blindPick'+i,x-78,y-34,156,86)
  }
  if(pages>1){pill('bookPrev',-157,226,80,36,'上一页');pill('bookNext',77,226,80,36,'下一页');txt((bookPage+1)+' / '+pages,0,244,13)}
  txt('解锁后无限次玩最近抽中的配方',0,279,12,subtle,false)
 }else{
  for(let n=0;n<challenges.length;n++){
   const i=toyOrder[n],x=n%2?83:-83,y=floor(n/2)*150-132,owned=shapeUnlocked(i);
   box(x-78,y-66,156,139,20,owned?'#fff':'#eeedf1',idx===i?purple:'#e8e8f0',1.3);
   if(owned)thumbnail(i,x,y-19,min(78,78*toys[i].w/toys[i].h));else{greyToy(i,x,y-19,min(78,78*toys[i].w/toys[i].h));lockMark(x+52,y-45,11)}
   txt(challenges[n],x,y+29,16,owned?ink:subtle);
   if(earned&1<<n){disk(x+57,y-45,10,purple);stroke([[x+52,y-45],[x+56,y-41],[x+62,y-49]],'#fff',2)}
   txt(toys[i].name,x,y+51,13,subtle,false);target('goal'+n,x-78,y-66,156,139)
  }
  txt(flash||'不限时 · 未拥有的形象需先拆盒',0,275,14,flash?purple:subtle,false)
 }
}
function selectOption(name){
 if(mode==='gift'){
  if(name==='giftClose'){giftGrab=null;mode='';changed=true;return}
  if(name==='giftCollect'&&giftOpened){giftGrab=null;applyPlan(copyPlan(prize),'盲盒 · 随机配方');return}
  return
 }
 if(name==='bookPrev'||name==='bookNext'){bookPage=max(0,bookPage+(name==='bookPrev'?-1:1));changed=true;return}
 if(name==='boxAlbum'){clearInput();bookTab=2;mode='book';changed=true;return}
 if(name.startsWith('blindPick')){const i=+name.slice(9);if(shapeUnlocked(i)&&boxRecipes[i])applyPlan(presetFor(i),'盲盒收藏');return}
 if(materialAction(name))return;
 if(name==='close'){mode='';changed=true;return}
 if(name==='reset'){clearInput();if(mission>=0)beginChallenge(mission);else applyPlan(copyPlan(playPlan),planFrom);return}
 if(name==='tasks'||name==='featured'){clearInput();bookTab=Number(name==='tasks');bookPage=0;mode='book';changed=true;return}
 if(name.startsWith('goal')){beginChallenge(+name.slice(4));return}
 if(name==='bare'||name==='bag'){
  if(name==='bare'&&mission===2&&air.full&&!craft.missed){notify('赶气挑战中，先把气泡推到封口');return}
  if(name==='bare'){if(air.full)ventBag();else if(bag)effects.play('film')}
  if(name==='bag'&&toy.sand&&!air.open&&craft.ice===0)air.full=true;
  bag=name==='bag';wrapDirty=dirty=changed=true;running=1;backdrop=null;return
 }
 if(name==='sound'){effects.toggle();changed=true;return}
 if(name==='book'||name==='gift'){
  effects.stop();mode=name;since=0;fingers=[];grips.clear();wrapDirty=true;bookTab=0;bookPage=0;
  if(mode==='gift'){chooseBlind()}
 }else if(name.startsWith('pick')){const i=+name.slice(4);if(shapeUnlocked(i))applyPlan(presetFor(i),'');else notify('先从盲盒解锁这个形象')}
 else if(name==='prev'||name==='next')switchPreset(name==='prev'?-1:1);
 changed=true
}

function rgb(p){return 'rgb('+p.map(x=>Math.round(clamp(x,0,255))).join(',')+')'}
function pearlDrop(k,x,y,r,flavor,rot=0,flat=0,spent=0){
 c.save();c.translate(x,y);c.rotate(rot);c.scale(r/18,r/18);c.scale(1+.24*flat,1-.52*flat);
 if(k===0){
  const a=colors[flavor],col=rgb(a),dark=rgb(a.map(n=>n*.64)),gold=rgb(a.map(n=>n*.64+110));
  const glass=gradient(c.createRadialGradient(-5,-6,1,0,0,19),[gold,col,col,dark,gold]);
  if(spent){
   c.globalAlpha*=clamp(1-spent*.72);
   oval(0,0,18,12,-.1,'#fff2d642','#fff9ec99',1.4);
   path(()=>c.arc(0,0,18,3.27,5.83),null,'#fff8da',1.7)
  }else{
   oval(1,4,20,18,0,'#a85d432b');disk(0,0,18,glass,dark,.97);
   path(()=>c.arc(0,-.4,14,3.7,4.72),null,'#fff4f3d9',2.9);
   oval(-7,-8,3.5,1.7,-.55,'#fff7eb');oval(4,11,6.4,2.8,-.53,'#ffefb384');
   disk(4,-12,1.47,'#fffef0')
  }
 }else if(k===1){
  c.rotate(.45);box(-15,-14,31,30,6,lin(-15,31,'#f8fdff','#9bdeff','#518ac6'),'#f9ffffd9',1.6);
  box(-11,-11,21,19,5,lin(-11,19,'#82c9ef','#ecffffc9'));stroke([[-10,4],[-10,-8],[1,-9]],'#fff',2);
  disk(7,9,2,'#fff')
 }else if(k===2){
  for(let layer=0;layer<2;layer++){
   path(()=>{for(let j=0;j<10;j++){
    const a=j*PI/5-PI/2,v=j%2?9:19;
    if(j)c.lineTo(cos(a)*v,sin(a)*v);else c.moveTo(cos(a)*v,sin(a)*v)
   }c.closePath()},layer?lin(-17,31,'#fff8bb','#ffcb55','#fa8a29'):'#aa6226',layer?'#fff9bd':'#bc642a',2.5);
   c.translate(0,-2)
  }
  oval(-4,-5,3,1.6,-.4,'#fff')
 }else{
  oval(0,1,12,18,.51,'#56352f6b');oval(0,0,10,16,.51,lin(-14,26,'#774a39','#30212a','#231c22'));
  oval(-3,-7,3.4,5,.58,'#fff4cf88')
 }
 c.restore()
}

const liveSprites=new Map();let liveSpriteCreates=0;
function liveDropArt(p,x,y,r,taste,rot=0,flat=0,spent=0){
 const painted=paintOK(p.paint),simple=!painted&&p.k<=3;
 const key=[p.k,kindColor(p,taste),spent?1:0].join('|');
 let texture=liveSprites.get(key);
 if(!texture){
  if(liveSpriteCreates>=1){dropArt(p,x,y,r,taste,rot,flat,spent);return}
  liveSpriteCreates++;if(liveSprites.size>=16)liveSprites.delete(liveSprites.keys().next().value);
  const a=off(128),main=c;c=a.getContext('2d');try{dropArt(p,64,64,42,taste,0,0,spent?.001:0)}finally{c=main}
  liveSprites.set(key,a);texture=a
 }
 c.save();c.translate(x,y);c.rotate(rot);
 c.scale(1+(simple?.24:.26)*flat,1-(simple?.52:.56)*flat);
 if(spent){c.globalAlpha*=simple?clamp(1-spent*.72):clamp(1-spent)}
 const size=r*128/42;c.drawImage(texture,-size/2,-size/2,size,size);c.restore()
}

function drawPieces(){
 liveSpriteCreates=0;bindPieces();
 for(const p of pieces){
  const r=[17.4,15,16,7.5,16.6,18,15.4,18][p.k];
  if(p.broken){
   if(p.t<.22){
    const q=p.t/.22;c.save();c.globalAlpha=1-q;
    for(let i=0;i<4;i++){
     const a=p.turn+1.57*i+.4;
     const x=p.x+cos(a)*r*(.81+.79*q),y=p.y+sin(a)*r*(.81+.79*q);
     disk(x,y,3.5*(1-q*.57),hexPaint(kindColor(p,playPlan.taste)),'#fffaec',.74)
    }
    c.restore()
   }
   if(liquid(p.k)&&p.wear<.98)liveDropArt(p,p.x,p.y,r*.79,playPlan.taste,p.turn,1,.17+p.wear);
   continue
  }
  const k=4*(floor(p.y)*W+floor(p.x));
  if(materialAlpha(p.x,p.y)<40)continue;
  c.save();c.globalAlpha=p.k===3?.9-.42*p.b.work:1;
  liveDropArt(p,p.x,p.y,r*(1-p.b.work*.12),playPlan.taste,liquid(p.k)?0:p.turn,min(.9,p.pressure));
  c.restore()
 }
}
function airLens(){
 if(!bag||!air.full)return;
 const x=air.x,y=air.y,r=45+10*air.load;
 c.save();c.translate(x,y);c.scale(1,.79+air.load*.1);
 const glow=gradient(c.createRadialGradient(-8,-11,3,0,0,r),['#fbfdff0d','#7ac7ff0c','#074b8630','#f3fcff66']);
 disk(0,0,r,glow,'#edffffce',2);
 path(()=>c.arc(0,0,r-5,3.54,4.7),null,'#ffffffdb',5);
 path(()=>c.arc(0,0,r-4,.64,1.52),null,'#f8ffffbb',3);
 disk(9,-r+7,3,'#fff');
 c.restore();box(161,26,158,22,11,'#e4f9ffdc','#fbffff',1.3);
 for(let i=0;i<3;i++)stroke([[177,32+5*i],[303,32+5*i]],i===1?'#fff':'#809cca90',1.55);
 if(!air.active)for(const dy of [-10,2])stroke([[x-10,y+dy+6],[x,y+dy-3],[x+10,y+dy+6]],'#fff',4)
}
function caption(){
 if(flash&&dismiss>Date.now())return flash;
 if(mission>=0)return questHint();
 const unbroken=k=>pieces.filter(p=>p.k===k&&!p.broken).length;
 if(toy.sand&&bag&&air.full)return air.y<135?'点一下上方封口，放出空气':'把透明气泡推到上方封口';
 if(pieces.some(p=>liquid(p.k))){
  const n=pieces.filter(p=>liquid(p.k)&&!p.broken).length;
  if(n===1)return '最后一颗，想留着还是捏破？';
  if(n)return craft.popped?'还有 '+n+' 颗，试试沿原路划回':'划过果珠，听它们一颗颗破开';
  return travel>510?'换个方向，把果酱折进奶芯':'果珠都破了，沿着果汁往回抹'
 }
 if(toy.frog)return craft.smile?'换一边捏，给它留一对笑窝':'揉揉左边肚子，看右脸鼓起来';
 if(toy.sand)return unbroken(1)?'碾碎剩下的 '+unbroken(1)+' 颗冰晶':'推起绵沙，再把小丘压平';
 if(toy.chewy)return craft.fold?'已折 '+craft.fold+' 次，换个方向试试':craft.stretch>51?'推回来，让两层奶糖贴在一起':'拉长再折回，单指或双指都可以';
 if(unbroken(2))return '按住小星星，再把碎屑揉进去';
 if(toy.brittle)return craft.chips?'敲开剩下的脆皮，再把碎片碾细':'厚壳要多按一会，试着敲四个角';
 if(toy.fill)return !openedShell?'轻按破壳，长按挤出'+toy.fill:'沿裂口打圈，把馅料卷进奶霜';
 return toy.outer.soft>=.97?'试着推开软芯，再折回去':'按开外壳，再轻揉碎片'
}

function toyBox(){
 const p=giftProgress;
 c.fillStyle='#f4f1fb';c.fillRect(-width/scale,-height/scale,width*2/scale,height*2/scale);
 txt('V14 / 原形象盲盒研究所',0,-282,14,purple);
 roundControl('giftClose',149,-285,17);const a=actions.at?actions.at(-1):actions[actions.length-1];a.x+=200;a.y+=H/2;
 txt(giftOpened?'你的新捏捏！':'亲手拆开盲盒',0,-232,25,ink);
 txt(giftOpened?(giftUnlock?.shape?'新形象 · 随机配方':'新配方 · 原色材质随机'):('免费手撕 · '+(21-unlockedShapes().length)+'个待解锁 · 无限组合'),0,-204,13,subtle,false);
 if(!giftOpened){
  // Matte lavender foil pouch with a physical pull strip.
  shadowed(24,12,'#45348d2a',()=>box(-132,-151,264,310,24,lin(-151,310,'#e9e2ff','#b7a3f2','#ddd6fc'),'#fff',2));
  for(let i=0;i<12;i++){const x=-118+i*21;stroke([[x,-141],[x+3,-128]],'#fff7',1.5);stroke([[x,144],[x+3,154]],'#7e65ca44',1.5)}
  box(-113,-115,226,228,20,'#f6f2ff','#fff',1.4);
  txt('MYSTERY  /  01',0,-56,13,purple);
  disk(0,5,57,lime,'#fff',3);txt('?',0,9,74,ink);
  txt('S U R P R I S E',0,85,13,purple);
  // The tear is revealed by the user's movement, with an exposed liner under it.
  box(-125,-111,250,28,7,'#8571b8','#fff',1);
  box(-125,-111,250*p,28,7,'#2d2549');
  if(p>0){path(()=>{c.moveTo(-125,-83);c.lineTo(-125+250*p,-83);for(let k=7;k>=0;k--)c.lineTo(-125+250*p*k/7,-82+((k*7)%5)*1.9);c.closePath()},'#fff9df')}
  const hx=-125+250*p;box(hx-15,-121,44,43,9,lime,'#fff',2);txt('→',hx+7,-99,24,ink);
  txt('按住荧光绿色拉环，向右撕开',0,198,15,ink);
  box(-104,226,208,6,3,'#ddd7ed');if(p>0)box(-104,226,208*p,6,3,purple);
  txt(Math.round(p*100)+'%',0,254,13,subtle);
 }else{
  const t=clamp(since/.48),z=1-(1-t)**3;
  shadowed(19,12,'#9582b628',()=>box(-131,-160,262,280,24,'#fff','#e8e0f9',1));
  c.save();c.translate(0,-19);c.scale(.82+.18*z,.82+.18*z);displayToy(prize,0,0,min(222,219*toys[reveal].w/toys[reveal].h));c.restore();
  txt(toys[reveal].name,0,100,24,ink);
  txt(prize.layers.map(i=>palette[i].name).join(' · '),0,140,14,purple);
  txt((prize.parts.length?prize.parts.length+'颗小料':'纯捏捏 · 无小料')+' · 解锁 '+(giftUnlock?.mat.length||0)+'材质 '+(giftUnlock?.parts.length||0)+'小料',0,169,12.5,subtle,false);
  if(t<1)for(let k=0;k<20;k++){const a=k*2.399,rr=(70+126*z),x=cos(a)*rr,y=-20+sin(a)*rr;c.save();c.translate(x,y);c.rotate(a+z*2);c.globalAlpha=1-t;box(-3,-5,6,10,2,[lime,'#f49daa','#725aea','#ffc44a','#fff'][k%5]);c.restore()}
  pill('giftCollect',-136,210,272,50,'收下这只 · 开始捏',true,16);
  txt('解锁后可在盲盒收藏中再次体验',0,270,13,subtle,false)
 }
}
const challenges=['只留一颗','十字折糖','赶气碎冰','一对笑窝','四角开花','果酱漩涡'];
let mission=-1,earned=0;
function beginChallenge(n){
 if(!shapeUnlocked(toyOrder[n])){notify('先从盲盒解锁这个形象');return}
 bag=n===2;backdrop=null;
 applyPlan(standard(toyOrder[n]),'小挑战');mission=n;
}
function markPass(){
 if(craft.complete)return;
 craft.complete=true;earned|=1<<mission;
 progress.change();
 notify('完成「'+challenges[mission]+'」 · 想继续就继续捏')
}
function countFold(a,b){
 if(!craft.axis)craft.axis=[a,b];
 else if(abs(craft.axis[0]*a+craft.axis[1]*b)<.68)craft.crossed=true
}
function circlePath(x,y){
 if(mission!==5||!openedShell)return;
 const rx=x-240,ry=y-240,r=hypot(rx,ry);
 if(r<25||r>177){craft.arc=null;return}
 const a=Math.atan2(ry,rx);
 if(craft.arc!=null){
  let diff=a-craft.arc;if(diff>PI)diff-=T;else if(diff<-PI)diff+=T;
  if(abs(diff)<1.17)craft.radians+=diff
 }
 craft.arc=a
}
function updateQuest(){
 if(mission<0||craft.complete)return;
 if(mission===2&&craft.ice&&!air.open)craft.missed=true;
 if(mission===4)for(const f of fingers)if(f.stage&&abs(f.x-240)>53&&abs(f.y-240)>53){
  const corner=(f.x>240?1:0)+(f.y>240?2:0);craft.corners.add(corner)
 }
 const ok=[craft.popped===11&&!grips.size,craft.crossed,air.open&&!craft.missed&&craft.ice===16,
    craft.wx>.67&&craft.wy>.67,craft.corners.size===4,abs(craft.radians)>=T*.963];
 if(ok[mission])markPass()
}
function questHint(){
 if(craft.complete)return '已完成 · '+challenges[mission]+'，可以继续揉';
 const list=[
  craft.popped===12?'全破啦，去图鉴再选一次挑战':craft.popped===11?'留住这一颗，松手就好':'只留一颗 · 还剩 '+(12-craft.popped)+' 颗',
  craft.axis?'转个方向，再拉开折回一次':'横着拉开，再沿原路折回',
  craft.missed?'去图鉴再挑战，先赶气再碎冰':air.open?'把剩下 '+(16-craft.ice)+' 颗冰晶碾碎':'先把气泡推到顶端，再碾碎冰晶',
  craft.wx>.67?'再捏捏右边肚子':craft.wy>.67?'再捏捏左边肚子':'左右肚子各捏出一个笑窝',
  '依次按住麻将四角 · '+craft.corners.size+' / 4',
  !openedShell?'先长按挤出果酱':'绕中心画一圈 · '+floor(clamp(abs(craft.radians)/(T*.963))*100)+'%'
 ];
 return list[mission]
}
function questTrail(){
 if(mission===4){
  for(let n=0;n<4;n++){
   const x=n%2?325:155,y=n>1?336:144;
   if(!craft.corners.has(n)){disk(x,y,11,'#ffffff9c',purple,2);disk(x,y,4,purple)}
  }
 }
 if(mission===5&&openedShell&&!craft.complete){
  path(()=>c.arc(240,240,85,0,T),null,'#ffffff60',3);
  const f=clamp(abs(craft.radians)/(T*.963));
  if(f>.003)path(()=>c.arc(240,240,85,-PI/2,-PI/2+T*f),null,'#fffeee',4)
 }
}
function silkyThreads(){
 for(const {l,r,d} of strands){
  const dx=r.x-l.x,dy=r.y-l.y,len=hypot(dx,dy),pull=len-d;
  if(pull<18||len<36)continue;
  c.save();c.translate(l.x,l.y);c.rotate(Math.atan2(dy,dx));
  c.globalAlpha=clamp((pull-18)/37)*.82;
  const thick=toy.stretch*mix(6,1.6,clamp((pull-28)/160));
  for(let j=0;j<(toy.chewy?2:1);j++){
   const a=thick*(j?.46:1),w=a*2.4,g=(j?1:-1)*(6+8*clamp(1-pull/170));
   const col=j?'#fff6dc':toy.chewy?'#ffe3e6':'#fff0dc';
   c.save();c.translate(0,(j?4:-4));c.shadowColor='#60362950';c.shadowBlur=3;c.shadowOffsetY=3;
   path(()=>{
    c.moveTo(-2,-w);c.bezierCurveTo(len*.18,g-a,len*.75,g-a,len+2,-w);
    c.quadraticCurveTo(len-6,0,len+2,w);
    c.bezierCurveTo(len*.75,g+a,len*.18,g+a,-2,w);c.quadraticCurveTo(5,0,-2,-w)
   },lin(-w-5,w*2+10,col,'#fff6eda9',toy.chewy?'#eaafbf':'#dd9868'));
   c.shadowColor='transparent';
   path(()=>{c.moveTo(0,-w*.5);c.bezierCurveTo(len*.18,g-a*.5,len*.75,g-a*.5,len,-w*.5)},null,'#fffdf9e0',min(1.8,a*.6));
   c.restore()
  }
  c.restore()
 }
}

const asColor=a=>(clamp(Math.round(a[0]),0,255)<<16)|(clamp(Math.round(a[1]),0,255)<<8)|clamp(Math.round(a[2]),0,255);
const paintOK=v=>Number.isInteger(v)&&v>=0&&v<=16777215;
const copyPlan=q=>JSON.parse(JSON.stringify(q));
const pantry=['果珠','冰晶','脆星','黑籽','水爆珠','蜜爆珠','跳跳珠','奶盖珠'];
let editor=null,slot=0,tab=0,tool=0,gesture=null;
const shelf=[];
const samples=[0xff557e,0xff9754,0xffda53,0x85d96a,0x27d1be,0x69a8ff,0xab75ff,0xed8de1,0x834e3b,0xfaf5e6];
const accents=[null,0x91d8ff,0xfabc37,0x41232e,0x26bada,0xfa9b26,0xa05bff,0xf291ad];
const liquid=k=>k===0||k>=4;
let brush=null,historyParts=[],colorTarget='',mixPaint=null;
const kindColor=(p,taste)=>paintOK(p.paint)?p.paint:(!p.k?asColor(colors[taste]):accents[p.k]);
function toneAt(h,s,v){
 const f=n=>{const k=(n+6*h)%6;return 255*v*(1-s*clamp(min(k,4-k)))};
 return asColor([f(5),f(3),f(1)])
}
function colorModel(value){
 const a=channels(value).map(n=>n/255),v=max(...a),d=v-min(...a),j=a.indexOf(v);
 const h=d?((j*2+(a[(j+1)%3]-a[(j+2)%3])/d+6)%6)/6:0;
 return {h,s:v?d/v:0,v}
}
function openPaint(j){
 colorTarget=j;mode='colors';flash='';
 const value=j<0?kindColor({k:tool,paint:brush},editor.taste):parseInt(slotColor(editor,j).slice(1),16);
 mixPaint=colorModel(value);changed=true
}
const paintValue=()=>toneAt(mixPaint.h,mixPaint.s,mixPaint.v);
function colorRow(y,layer){
 const q=editor,on=layer?q.inks?.[slot]:brush;
 txt(layer?['壳色','夹层','芯色'][slot]:'颜色',-143,y,12,subtle);
 for(let j=0;j<7;j++){
  const x=-107+j*34,col=samples[j];disk(x,y,12.7,hexPaint(col),'#ffffff',1.5);
  if(on===col)disk(x,y,15.5,null,purple,1.7);
  target('tint'+j,x-16,y-18,32,36)
 }
 const x=136;box(x-22,y-16,44,32,12,'white',paintOK(on)?purple:'#dadbe6',1.2);txt('调色',x,y,12,purple);target('paint',x-23,y-19,47,38)
}
function colorScreen(){
 const j=colorTarget,{h,s,v}=mixPaint,col=paintValue();
 sheet(j<0?'小料调色':['外壳调色','夹层调色','内芯调色'][j]);
 box(-162,-245,324,113,20,lin(-245,112,'#e9e9f7','#f3f1ff'));
 if(j<0)dropArt({k:tool,paint:col},0,-188,37,editor.taste);
 else if(j===0){const q={...editor,inks:[col,null,null]};displayToy(q,0,-188,min(129,103*toys[q.i].w/toys[q.i].h),false)}
 else{
  const q=editor;
  for(let i=2;i>=0;i--){
   const color=i===j?hexPaint(col):slotColor(q,i),y=-218+i*28;
   box(-68,y-14,136,32,16,lin(y-15,32,'white',color,color),'#ffffffcc',2);
   if(i===j)txt(['外壳','夹层','内芯'][i],100,y+2,13,purple)
  }
 }
 box(-162,-117,324,162,14,hexPaint(toneAt(h,1,1)));
 let tint=c.createLinearGradient(-162,0,162,0);tint.addColorStop(0,'#ffffff');tint.addColorStop(1,'rgba(255,255,255,0)');
 box(-162,-117,324,162,14,tint);box(-162,-117,324,162,14,lin(-117,162,'rgba(0,0,0,0)','#000000'));
 const mx=-162+s*324,my=-117+162*(1-v);disk(mx,my,9,hexPaint(col),'#fff',3);disk(mx,my,11,null,'#25253966',1);
 target('toneSV',-165,-124,330,176);
 let ramp=c.createLinearGradient(-162,0,162,0);for(let n=0;n<=6;n++)ramp.addColorStop(n/6,hexPaint(toneAt(n/6,1,1)));
 box(-162,68,324,20,10,ramp);disk(-162+324*h,78,12,hexPaint(toneAt(h,1,1)),'#fff',3);
 target('toneH',-165,55,330,46);
 for(let k=0;k<10;k++){
  const x=-146+32.5*k;disk(x,129,12,hexPaint(samples[k]),'#dfddea',1);
  target('pickTint'+k,x-16,109,32,40)
 }
 const name=hexPaint(col).toUpperCase();disk(-48,175,12,name,'#c6c5d4');txt(name,19,175,16);
 txt(j<0?'颜色用于下一次随机加料':'每层独立上色，保留原材质手感和声音',0,210,13,subtle,false);
 pill('plain',-162,253,95,44,'恢复原色');pill('paintDone',-60,253,222,44,'用这个颜色',true,15)
}
function applyPaint(value){
 if(colorTarget<0)brush=value;
 else{if(!editor.inks)editor.inks=[null,null,null];editor.inks[colorTarget]=value}
 mode='diy';changed=true;flash=''
}
function dropArt(p,x,y,r,taste,rot=0,flat=0,spent=0){
 const k=p.k;
 if(!paintOK(p.paint)&&k<=3)return pearlDrop(k,x,y,r,taste,rot,flat,spent);
 const col=channels(kindColor(p,taste)),base=rgb(col),t=(v,a=1)=>rgb(col.map(z=>mix(z,v,a)));
 c.save();c.translate(x,y);c.rotate(rot);c.scale(r/18*(1+.26*flat),r/18*(1-.56*flat));
 if(spent){c.globalAlpha*=.7*clamp(1-spent);oval(0,0,17,12,0,t(255,.5),base,1.8);c.restore();return}
 const shade=gradient(c.createRadialGradient(-5,-7,0,0,0,20),[t(255,.9),t(255,.31),base,t(0,.32),t(255,.73)]);
 if(k===1){c.rotate(.41);box(-15,-15,30,30,6,shade,'#fff',1.4);box(-10,-10,20,20,3,null,t(255,.64),1.5)}
 else if(k===2){
  path(()=>{for(let i=0;i<10;i++){const a=i*PI/5-PI/2;const l=i%2?9:19;c[i?'lineTo':'moveTo'](l*cos(a),l*sin(a))}c.closePath()},shade,t(255,.74),1.7)
 }else if(k===3){oval(0,1,10,16,.4,shade,t(0,.3),1.5)}
 else{
  oval(1,4,19,18,0,'#40273226');
  if(k===4)c.globalAlpha*=.79;
  disk(0,0,18,shade,t(0,.23),1);
  if(k===4){
   disk(0,0,14.4,null,'#fff9',1.65);disk(5,6,4.6,t(255,.39),'#ffffffcc',1);disk(8,4,1.6,'#fff')
  }else if(k===5){
   disk(0,0,11.8,t(0,.09),t(255,.54),1.9);oval(1,5,8,4,-.31,t(255,.21))
  }else if(k===6){
   for(let i=0;i<5;i++)disk(8*cos(i*T/5),8*sin(i*T/5),4.4,t(255,.41),'#fff9',1.3)
  }else if(k===7){
   path(()=>{c.arc(0,0,15,.03,PI-.02);c.bezierCurveTo(-6,-9,4,9,15,0)},'#fff5e7e6');oval(3,-4,5,3,-.32,t(255,.39))
  }
  path(()=>c.arc(0,0,14,3.55,4.63),null,'#fff9',2.1);
  oval(6,10,6.3,2.1,-.52,'#ffffff83')
 }
 oval(-6,-8,3.9,2.2,-.7,'#ffffffea');c.restore()
}
function beadSound(kind,level=1){
 if(kind===0)effects.event('pearl',level*.7,1.02);
 else if(kind===4)effects.event('splash',level*.63,1.13);
 else if(kind===5)effects.event('honey',level*.69,.95);
 else if(kind===6)effects.event('pops',level*.55,1.08);
 else if(kind===7)effects.event('cream',level*.64,.94);
 else effects.materialHit(kind===2?0:1,level*.23)
}
function rememberParts(){
 historyParts.push(copyPlan(editor.parts));if(historyParts.length>36)historyParts.shift()
}
function adjustColor(type,id,x,y,action){
 if(type==='start'&&(action?.name==='toneH'||action?.name==='toneSV')){
  if(gesture||pressedID!==null)return true;
  gesture={id,what:action.name}
 }
 if(!gesture)return false;
 if(gesture.id!==id)return true;
 if(type!=='cancel'){
  if(gesture.what==='toneH')mixPaint.h=clamp((x-38)/324);
  else{mixPaint.s=clamp((x-38)/324);mixPaint.v=clamp((H/2+45-y)/162)}
 }
 if(type==='end'||type==='cancel')gesture=null;
 changed=true;return true
}
let maskCanvas,maskFor=-1,maskPixels;
function maskAt(i){
 if(maskFor!==i){
  if(!maskCanvas)maskCanvas=off(112);
  const ctx=maskCanvas.getContext('2d');
  ctx.clearRect(0,0,112,112);toyImage(ctx,i,0,0,112,112);
  const data=ctx.getImageData(0,0,112,112).data;
  maskPixels=null;
  for(let n=3;n<data.length;n+=4)if(data[n]>165){maskPixels=data;break}
  maskFor=i
 }
 return maskPixels
}
function sprinkle(){
 if(!partUnlocked(tool)){notify('先从盲盒解锁这种小料');return}
 const q=editor,a=toys[q.i],mask=maskAt(q.i);
 if(q.parts.length>=24){notify('已经有 24 颗啦，先撤回或清空');return}
 const inside=(x,y)=>mask?mask[4*(floor(112*(x+.5))+112*floor(112*(y+.5)))+3]>165:x*x+y*y<.135;
 const size=k=>k===3?7:14;
 const r=size(tool);let best=null,score=-Infinity;
 function consider(x,y){if(!inside(x,y)||!inside(x+r/a.w,y)||!inside(x-r/a.w,y)||!inside(x,y-r/a.h)||!inside(x,y+r/a.h))return;
  let gap=Infinity;for(const p of q.parts){const d=hypot((x-p.x)*a.w,(y-p.y)*a.h)-r-size(p.k)-1;if(d<0)return;gap=min(gap,d)}
  // A bounded random search favors free space without moving previous toppings.
  const quality=(Number.isFinite(gap)?gap:80)+random()*9;if(quality>score){score=quality;best={k:tool,x,y,paint:brush}}
 }
 for(let t=0;t<180;t++)consider((random()-.5)*.81,(random()-.5)*.81);
 if(!best){const dx=4/a.w,dy=4/a.h;for(let y=-.405;y<=.405;y+=dy)for(let x=-.405;x<=.405;x+=dx)consider(x,y)}
 if(best){rememberParts();q.parts.push(best);beadSound(tool,.52);return}
 notify('空位不够啦，撤回几颗再试')
}
function favorites(){
 sheet('本局收藏');
 txt('本次游玩可用，退出后清空',0,-238,14,subtle,false);
 if(!shelf.length){mascot(0,-55,36);txt('还没有收藏',0,13,18);txt('选好材质后，点「收藏到本局」',0,46,15,subtle,false)}
 for(let j=0;j<shelf.length;j++){
  const q=shelf[j],x=j%2?5:-162,y=-210+floor(j/2)*109;
  box(x,y,157,100,16,'#fff','#e4e2eb',1);
  displayToy(q,x+42,y+41,min(62,60*toys[q.i].w/toys[q.i].h));
  txt(toys[q.i].name,x+110,y+28,13);
  txt(q.parts.length+' 颗小料',x+110,y+52,12,subtle,false);
  target('recall'+j,x,y,157,71);
  pill('recall'+j,x+4,y+69,96,28,'使用',true,12);
  pill('forget'+j,x+103,y+69,50,28,'移除',false,12)
 }
 pill('closeShelf',-162,249,324,48,'返回材质 DIY',true,15)
}
function materialAction(name){
 if(name==='diy'){
  clearInput();editor=copyPlan(playPlan);slot=tab=0;tool=pantry.findIndex((_,i)=>partUnlocked(i));brush=null;
  historyParts=[];flash='';mode='diy';changed=true;return true
 }
 if(!['diy','shapes','colors','shelf'].includes(mode))return false;
 changed=true;flash='';
 if(name==='close'||name==='closeShelf'){mode=mode==='diy'?'':'diy';gesture=null;return true}
 if(mode==='colors'){
  if(name==='plain'||name==='paintDone')applyPaint(name==='plain'?null:paintValue());
  if(name.startsWith('pickTint'))mixPaint=colorModel(samples[+name.slice(8)]);
  return true
 }
 if(mode==='shelf'){
  if(name.startsWith('forget'))shelf.splice(+name.slice(6),1);
  if(name.startsWith('recall')){editor=copyPlan(shelf[+name.slice(6)]);mode='diy';historyParts=[];brush=null}
  return true
 }
 if(name==='shapes'){shapePage=0;mode='shapes';return true}
 if(name==='shapePgPrev'||name==='shapePgNext'){shapePage=max(0,shapePage+(name==='shapePgPrev'?-1:1));return true}
 if(name.startsWith('shape')){
  const shapes=unlockedShapes();const i=mode==='shapes'?+name.slice(5):shapes[(shapes.indexOf(editor.i)+(name==='shapePrev'?-1:1)+shapes.length)%shapes.length];
  if(!shapeUnlocked(i)){notify('先从盲盒解锁这个形象');return true}
  if(i!==editor.i){editor=copyPlan(presetFor(i));historyParts=[];notify('已换为该形象最近获得的配方')}
  mode='diy';return true
 }
 if(name==='apply'){clearInput();applyPlan(copyPlan(editor),'DIY');return true}
 if(name==='shelf')mode='shelf';
 else if(name==='savePlan'){
  if(shelf.some(p=>JSON.stringify(p)===JSON.stringify(editor)))notify('本局已收藏这款');
  else if(shelf.length>=8)notify('收藏已满，请先移除一款');
  else{shelf.unshift(copyPlan(editor));notify('已收藏，退出本局后清空')}
 }
 else if(name==='original'){editor=presetFor(editor.i);historyParts=[];brush=null;notify('已恢复原配')}
 else if(name==='clear'){if(editor.parts.length)rememberParts();editor.parts=[]}
 else if(name==='undo'){if(historyParts.length)editor.parts=historyParts.pop();else notify('还没有可撤回的操作')}
 else if(name==='scatter')sprinkle();
 else if(name.startsWith('page')){tab=+name.slice(4);effects.stop()}
 else if(name.startsWith('tool')){const k=+name.slice(4);if(!partUnlocked(k)){notify('盲盒抽到后解锁小料');return true}tool=k;beadSound(tool,.4)}
 else if(name==='paint')openPaint(tab===1?-1:slot);
 else if(name.startsWith('tint')){colorTarget=tab===1?-1:slot;applyPaint(samples[+name.slice(4)])}
 else if(name.startsWith('slot'))slot=+name.slice(4);
 else if(name.startsWith('mat')){const k=+name.slice(3);if(!matUnlocked(k)){notify('盲盒抽到后解锁材质');return true}editor.layers[slot]=k;if(slot===2)editor.coreFlow=true;effects.preview(editor.layers[slot])}
 else for(const k of ['wall','juice','thread','taste'])if(name.startsWith(k)){
  editor[k]=+name.slice(k.length);
  if(k==='taste'&&editor.inks)editor.inks[2]=null
 }
 return true
}
let previewSurface;
let surfaceKey='';
function memoSurface(key,build){
 if(!previewSurface)previewSurface=off(360);
 if(surfaceKey!==key){build();surfaceKey=key}
 return previewSurface
}
function paintAt(q,j){return paintOK(q.inks?.[j])?channels(q.inks[j]):null}
function slotColor(q,j){return paintOK(q.inks?.[j])?hexPaint(q.inks[j]):palette[q.layers[j]].hex}
function painted(q){
 const dye=paintAt(q,0),theme=q.layers[0];
 const key=[q.i,q.wall,theme,q.inks?.[0],!!q.keepOriginalColor].join('|');
 return memoSurface(key,()=>{
  const n=360,canvas=previewSurface,ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.clearRect(0,0,n,n);toyImage(ctx,q.i,0,0,n,n);
  if(dye||(!q.keepOriginalColor&&theme!==recipes[q.i][0])){
   const frame=ctx.getImageData(0,0,n,n),d=frame.data,tone=dye||palette[theme].rgb,weight=dye?.82:.18;
   let sum=0,num=0;
   for(let i=0;i<d.length;i+=4)if(d[i+3]>85){sum+=d[i]*.29+d[i+1]*.56+d[i+2]*.15;num++}
   const avg=clamp(sum/max(1,num),52,228);
   for(let i=0;i<d.length;i+=4)if(d[i+3]){
    const l=d[i]*.29+d[i+1]*.56+d[i+2]*.15,sat=max(d[i],d[i+1],d[i+2])-min(d[i],d[i+1],d[i+2]);
    const highlight=clamp((l-avg)/(261-avg))**1.7*(1-.003*sat);
    for(let j=0;j<3;j++){
     const target=mix(tone[j]*clamp(l/avg,0,1.02),255,highlight);
     d[i+j]=byte(mix(d[i+j],target,weight))
    }
   }
   if(num)ctx.putImageData(frame,0,0);
   else{
    ctx.save();ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=rgb(tone);ctx.globalAlpha=weight*.73;ctx.fillRect(0,0,n,n);ctx.restore()
   }
  }
  return canvas
 })
}
function displayToy(q,x,y,w,withParts=true){
 const a=toys[q.i],h=w*a.h/a.w;c.drawImage(painted(q),x-w/2,y-h/2,w,h);
 if(withParts)for(const p of q.parts)dropArt(p,x+w*p.x,y+h*p.y,max(1,(p.k===3?6:15)*w/(a.w*1.28)),q.taste,p.k*.35)
}
function shapeMenu(){
 sheet('选择造型');
 for(const [j,i] of allShapes.entries()){
  const x=-123+(j%4)*82,y=-215+floor(j/4)*74,owned=shapeUnlocked(i);
  box(x-38,y-34,76,68,14,owned?'#fff':'#eeedf1',owned&&editor.i===i?purple:'#e0dfe7',editor.i===i?2:1);
  if(owned)thumbnail(i,x,y-9,min(42,42*toys[i].w/toys[i].h));else{greyToy(i,x,y-9,min(42,42*toys[i].w/toys[i].h));lockMark(x+24,y-20,8)}
  txt(toys[i].name,x,y+23,11.1,owned?ink:subtle);target('shape'+i,x-38,y-34,76,68)
 }
 txt(flash||(unlockedShapes().length+' / 21 款 · 灰色形象从盲盒解锁'),0,241,13,flash?purple:subtle,false)
}
function designRect(){
 const a=toys[editor.i],zoom=min(184/a.w,135/a.h);
 return {w:zoom*a.w,h:zoom*a.h,x:0,y:-175}
}
function renderPreview(){
 const q=editor,{w,h,x,y}=designRect();
 box(-162,-252,324,154,20,lin(-252,154,'#ecedfa','#f1eeff'));
 shadowed(11,7,'#40203c26',()=>displayToy(q,x,y,w,false));
 for(const a of q.parts)dropArt(a,x+a.x*w,y+a.y*h,a.k===3?3.1:7.9,q.taste,a.k*.35);
 {
  for(const j of [-1,1]){
   disk(138*j,-178,16,'#ffffff');icon(j>0?'next':'prev',j*138,-178,17);target(j>0?'shapeNext':'shapePrev',j*138-20,-203,40,49)
  }
 }
 box(-107,-92,214,29,14,'#fff','#e1e0ec',.9);
 txt(toys[q.i].name+'　·　换造型',-4,-78,13);icon('next',80,-78,12,subtle);target('shapes',-112,-97,224,37)
}
function studio(){
 sheet('材质 DIY');pill('shelf',-162,-303,76,36,'收藏 '+shelf.length,false,13);renderPreview();
 segment(['page0','page1','page2'],['选材质','加小料','调手感'],-54,-162,324,tab);
 const q=editor;
 if(tab===0){
  for(let j=0;j<3;j++){
   let p=palette[q.layers[j]],x=(j-1)*109;
   box(x-51,-3,102,51,14,j===slot?'#ebe8ff':'#fff',j===slot?purple:'#e4e4ee',j===slot?1.55:1);
   txt(['外壳','夹层','内芯'][j],x,10,11,j===slot?purple:subtle);
   disk(x-28,31,6.5,slotColor(q,j),'#ffffff',1);txt(p.name,x+7,31,14,j===slot?purple:ink);target('slot'+j,x-52,-3,104,51)
  }
  for(let i=0;i<10;i++){
   const p=palette[i],x=i%2?5:-162,y=53+33*floor(i/2),owned=matUnlocked(i),s=owned&&q.layers[slot]===i;
   box(x,y,157,31,12,s?purple:owned?'#fff':'#e9e8ed');
   disk(x+17,y+15,8,owned?gradient(c.createRadialGradient(x+14,y+12,0,x+16,y+16,10),['#fff',p.hex,p.hex]):'#bcbac4');
   txt(p.name,x+59,y+15,14,s?'white':owned?ink:subtle);if(owned)txt(p.desc,x+126,y+15,12,s?'#f5f4ff':subtle,false);else lockMark(x+130,y+15,8);target('mat'+i,x,y,157,32)
  }
  colorRow(237,true)
 }else if(tab===1){
  for(let j=0;j<8;j++){
   const x=-162+82*(j%4),y=60*floor(j/4),owned=partUnlocked(j),active=owned&&j===tool;
   box(x,y,77,55,14,active?'#ede9ff':owned?'#fff':'#e9e8ed',active?purple:'#e0dfe7',1.4);
   if(owned)dropArt({k:j,paint:active?brush:null},x+38,y+17,j===3?8:11,q.taste,j===2?0:.18);else lockMark(x+38,y+17,12);
   txt(pantry[j],x+38,y+41,13,active?purple:owned?ink:subtle);target('tool'+j,x,y,77,55)
  }
  colorRow(143,false);
  pill('scatter',-162,170,159,42,'随机加一颗  '+q.parts.length+'/24',true,14);
  pill('undo',5,170,75,42,'撤回');pill('clear',86,170,76,42,'清空')
 }else{
  const row=(k,y,label,labels)=>{
   txt(label,-133,y+18,14);
   const w=229/labels.length;
   labels.forEach((lab,j)=>pill(k+j,-70+w*j,y,w-4,36,lab,q[k]===j,13))
  };
  row('wall',2,'外层厚度',['薄','适中','厚']);row('juice',48,'出浆量',['无','少量','饱满']);
  row('thread',94,'拉丝',['无','短丝','长丝']);row('taste',140,'果浆',['莓果','香橙','青提','蓝莓']);
  const canFlow=q.layers[2]===recipes[q.i][2]&&!q.coreFlow?toys[q.i].fill:palette[q.layers[2]].flow;
  txt(canFlow||q.parts.some(a=>liquid(a.k))?'出浆量控制爆珠和流心，拉丝影响断开距离':'加爆珠或选流动内芯，才能挤出果浆',0,209,13,subtle,false)
 }
 if(tab!==0)txt(flash||(tab===1?'选好种类和颜色，落点由系统随机决定':'点「开始捏」感受变化'),0,234,13,flash?purple:subtle,false);
 else if(flash){box(-156,-139,312,34,15,'#27223dda');txt(flash,0,-122,13,'white')}
 pill('original',-162,258,80,42,'还原');pill('savePlan',-76,258,105,42,'收藏到本局');
 pill('apply',35,258,127,42,'开始捏',true,16)
}

// One archive per player. Never overwrite unreadable saves.
const progress=(()=>{
 let loaded=false,reading=false,writing=false,dirty=false,muteTouched=false;
 let nextRead=0,nextWrite=0,timer=0,again=0;

 function snapshot(){
  return JSON.stringify({version:1,muted:effects.muted,opened,earned,boxUnlocked,materialsUnlocked,partsUnlocked,boxRecipes,boxDraws,beadDraws})
 }
 function validRecipe(q,i){
  const valid=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  return q&&valid(i,0,20)&&q.i===i&&Array.isArray(q.layers)&&q.layers.length===3&&q.layers.every(x=>valid(x,0,9))&&
   valid(q.wall,0,2)&&valid(q.juice,0,2)&&valid(q.thread,0,2)&&valid(q.taste,0,3)&&
   Array.isArray(q.parts)&&q.parts.length<=24&&q.parts.every(x=>x&&valid(x.k,0,7)&&Number.isFinite(x.x)&&Math.abs(x.x)<=.5&&Number.isFinite(x.y)&&Math.abs(x.y)<=.5&&(x.paint==null||valid(x.paint,0,16777215)))&&
   (q.inks==null||Array.isArray(q.inks)&&q.inks.length===3&&q.inks.every(x=>x==null||valid(x,0,16777215)))
 }
 function parse(raw){
  const p=JSON.parse(raw);
  if(!p||p.version!==1||typeof p.muted!=='boolean'||!Number.isInteger(p.opened)||p.opened<0||p.opened>=2**27||
   !Number.isInteger(p.earned)||p.earned<0||p.earned>=64)throw Error('archive schema');
  const bits=(v,max)=>v===undefined||Number.isInteger(v)&&v>=0&&v<max;
  if(!bits(p.boxUnlocked,2**21)||!bits(p.materialsUnlocked,2**10)||!bits(p.partsUnlocked,2**8)||!bits(p.boxDraws,2**31)||!bits(p.beadDraws,2**31)||(p.beadDraws||0)>(p.boxDraws||0))throw Error('archive unlock schema');
  if(p.boxRecipes!==undefined){if(!p.boxRecipes||typeof p.boxRecipes!=='object'||Array.isArray(p.boxRecipes))throw Error('archive recipes schema');for(const [k,q] of Object.entries(p.boxRecipes)){if(!validRecipe(q,+k))throw Error('archive recipe schema')}}
  return p
 }
 function log(op,r){console.warn(op,r?.code||r?.message||'unavailable',r?.logid||'')}
 async function load(){
  if(!hosted||loaded||reading||typeof dy.loadArchive!=='function')return;
  if(Date.now()<nextRead){clearTimeout(again);again=setTimeout(load,nextRead-Date.now()+5);return}
  reading=true;nextRead=Date.now()+10000;
  try{
   const r=await dy.loadArchive();
   if(!r?.ok||typeof r.exist!=='boolean'){log('loadArchive',r);return}
   if(r.exist){
    const p=parse(r.data??r.archive??r.text??r.content??r.value);
    if(!muteTouched)effects.restore(p.muted);
    opened|=p.opened;earned|=p.earned;
    boxUnlocked|=p.boxUnlocked||0;materialsUnlocked|=p.materialsUnlocked||0;partsUnlocked|=p.partsUnlocked||0;
    const rawRecipes=p.boxRecipes||{},migrated=Object.fromEntries(Object.entries(rawRecipes).map(([i,q])=>[i,restoreOriginalRecipe(q)]));
    boxRecipes={...migrated,...boxRecipes};boxDraws=max(boxDraws,p.boxDraws||0);beadDraws=max(beadDraws,p.beadDraws||0);
    if(JSON.stringify(migrated)!==JSON.stringify(rawRecipes))dirty=true;
    if(!muteTouched&&opened===p.opened&&earned===p.earned&&boxUnlocked===(p.boxUnlocked||0)&&materialsUnlocked===(p.materialsUnlocked||starterMaterials)&&partsUnlocked===(p.partsUnlocked||starterParts)&&JSON.stringify(boxRecipes)===JSON.stringify(p.boxRecipes||{})&&boxDraws===(p.boxDraws||0)&&beadDraws===(p.beadDraws||0))dirty=false;
   }
   loaded=true;changed=true;schedule()
  }catch(e){log('loadArchive',e)}finally{reading=false}
 }
 function schedule(delay=600){
  if(!dirty||!loaded||writing)return;
  clearTimeout(timer);timer=setTimeout(flush,max(delay,nextWrite-Date.now()))
 }
 async function flush(){
  if(!dirty||!loaded||writing)return;
  if(Date.now()<nextWrite){schedule(0);return}
  const data=snapshot();if(data.length>25000)return;
  writing=true;dirty=false;nextWrite=Date.now()+10000;
  try{
   const r=await dy.saveArchive(data);
   if(!r?.ok){dirty=true;log('saveArchive',r)}
  }catch(e){dirty=true;log('saveArchive',e)}
  finally{writing=false;if(visible)schedule()}
 }
 return {load,flush,
  change(mute=false){
   if(mute)muteTouched=true;
   dirty=true;schedule();
   return loaded
  }}
})();

function thumbnail(i,x,y,w){
 const item=toys[i],h=w*item.h/item.w;
 toyImage(c,i,x-w/2,y-h/2,w,h)
}
const choose=selectOption;
const targetAt=(x,y)=>actions.find(a=>x>=a.x&&y>=a.y&&x<=a.x+a.w&&y<=a.y+a.h);
function toMaterial(x,y){
 const m=1.28*384/D,dx=(x-200)*m-pose.x,dy=(y-cy)*m-pose.y,co=cos(pose.angle),si=sin(pose.angle);
 return [half+co*dx+si*dy,half+co*dy-si*dx]
}
function detailTouch(type,id,X,Y){
 if(!playable||!visible)return;
 const x=(X-left)/scale,y=(Y-top)/scale,action=targetAt(x,y),m=1.28*384/D;
 if(mode==='gift'){
  const a=x-200,b=y-H/2,handle=-125+250*giftProgress;
  if(type==='start'&&!giftOpened&&!action&&abs(b+99)<42&&a>=handle-50&&a<=handle+54){giftGrab={id,x:a,p:giftProgress};changed=true;return}
  if(giftGrab?.id===id){
   if(type!=='cancel'){giftProgress=max(giftProgress,clamp(giftGrab.p+(a-giftGrab.x)/250));if(giftProgress>.97){revealBlind()}}
   if(type!=='move')giftGrab=null;changed=true;return
  }
  if(type==='start'&&!action)return;
 }
 if(mode==='colors'&&adjustColor(type,id,x,y,action))return;
 if(type==='start'){

  if(action&&pressedID===null){pressed=action.name;pressedID=id;changed=true;return}
  if(mode||action||grips.size>=4)return;
  const [u,v]=toMaterial(x,y),solid=u>0&&v>0&&u<W&&v<W&&hitToy(u,v);
  if(startAir(id,u,v))return;
  const inside=bag&&u>1&&u<W-1&&v>1&&v<W-1&&skinImg.data[4*(floor(u/2)+floor(v/2)*S)+3]>0;
  if(!solid&&!inside)return;
  grips.set(id,{sx:u,sy:v,x:u,y:v,screenX:x,screenY:y,edge:!solid});
  if(solid)punch(id,u,v);else if(bag)effects.play('film');
  wrapDirty=changed=true;running=1.4;
  return
 }
 if(pressedID===id){
  if(type!=='move'){
   const previous=pressed;pressedID=null;pressed='';
   if(type==='end'&&action&&previous===action.name)choose(previous);
   changed=true
  }
  return
 }
 const grab=grips.get(id);
 if(!grab)return;
 if(grab.air){slideAir(grab,x,y,type!=='move');if(!air.full||type!=='move')grips.delete(id);return}
 const dx=(x-grab.screenX)*m,dy=(y-grab.screenY)*m;
 if(type==='move'||(type==='end'&&hypot(dx,dy)<120)){
  // Shared translation follows the mean finger motion. Opposed forces
  // cancel translation and squeeze locally. Off-centre force adds torque.
  const gain=(grab.edge?.74:holdingInclusions()?.035:bag?.17:.095)/grips.size;
  pose.x=clamp(pose.x+dx*gain,-25,25);
  pose.y=clamp(pose.y+dy*gain,-40,40);
  pose.angle=clamp(pose.angle+((grab.x-half)*dy-(grab.y-half)*dx)*gain*.000009,-.114,.114);
  const bound=max(10,30-180*abs(pose.angle));pose.x=clamp(pose.x,-bound,bound);
  grab.screenX=x;grab.screenY=y;
  for(const [key,g] of grips){if(g.air)continue;
   const [u,v]=toMaterial(g.screenX,g.screenY);
   g.x=clamp(u,4,476);g.y=clamp(v,4,476);
   // Edge motion is silent.
   if(g.edge&&hitToy(g.x,g.y)&&hypot(g.x-g.sx,g.y-g.sy)>45){
    g.edge=false;punch(key,g.x,g.y)
   }
   const f=fingers.find(q=>q.id===key&&q.down);
   if(!f)continue;
   const ax=u-half,ay=v-half,q=min(1,202/(hypot(ax,ay)||1));
   f.x=half+ax*q;f.y=half+ay*q;
   if(hypot(f.x-f.lx,f.y-f.ly)>.32){

    kneadTo(f,f.x,f.y);
    const partner=fingers.find(a=>a!==f&&a.down);
    if(partner&&!toy.frog&&!toy.brittle){
     const gap=hypot(partner.x-f.x,partner.y-f.y),old=f.duo??hypot(partner.sx-f.sx,partner.sy-f.sy);
     if(gap<old-35&&gap<220){
      rise((f.x+partner.x)/2,(f.y+partner.y)/2-9,61,51);partner.duo=f.duo=gap
     }
    }
   }
  }
 }
 if(type!=='move'){
  const f=fingers.find(q=>q.id===id&&q.down);if(f)f.down=false;
  grips.delete(id);dirty=true;if(!grips.size)effects.release()
 }
 running=1.25;wrapDirty=changed=true
}


let detailReady=false,loadingArt=false,artError=false,enterPending=false,enterTimer=0;
let savedMode='',tapPoint=null,geometryKey='';const pendingMoves=new Map();
function flushMoves(id){if(id!==undefined){const a=pendingMoves.get(id);pendingMoves.delete(id);if(a)for(const pt of a)touch('move',id,pt.x,pt.y);return}for(const key of [...pendingMoves.keys()])flushMoves(key)}
function bounds(r){
 const x=r.left??r.x??0,y=r.top??r.y??0;
 return {x,y,r:r.right??(x+r.width),b:r.bottom??(y+r.height)}
}
function resize(){
 width=window.innerWidth;height=window.innerHeight;
 if(!width||!height)return;
 const fallback=hosted?{x:0,y:height*.09,r:width,b:height*.84}:{x:0,y:0,r:width,b:height};
 const a=areaInfo?.safeArea?bounds(areaInfo.safeArea):fallback;
 let x0=max(0,a.x),x1=min(width,a.r),y0=max(0,a.y),y1=min(height,a.b);
 for(const raw of areaInfo?.avoidAreas||[]){
  const r=bounds(raw.rect||raw);
  if(!(r.r>x0&&r.x<x1&&r.b>y0&&r.y<y1))continue;
  const choices=[[x0,x1,y0,r.y],[x0,x1,r.b,y1],[x0,r.x,y0,y1],[r.r,x1,y0,y1]];
  const fit=([l,r,t,b])=>min((r-l)/400,(b-t)/677);
  choices.sort((p,q)=>fit(q)-fit(p));
  if(fit(choices[0])>0)[x0,x1,y0,y1]=choices[0]
 }
 if(!(x1>x0&&y1>y0)){x0=0;x1=width;y0=0;y1=height}
 const avail=y1-y0;
 scale=min((x1-x0)/400,avail/677);H=min(870,avail/scale);
 top=y0+(avail-H*scale)/2;left=clamp((width-400*scale)/2,x0,x1-400*scale);
 safe=min(2.5,window.devicePixelRatio||1,2000/max(width,height));
 const targetWidth=Math.round(width*safe),targetHeight=Math.round(height*safe);
 D=min(372,(H-360)*1.01);hdr=40+(H-677)*.054;btnY=H-55-(H-677)*.048;
 cy=feed?H*.45:(hdr+99+H-218-(H-677)*.076)*.5;
 const newKey=[width,height,targetWidth,targetHeight,scale,left,top,H,cy,feed].join("|");if(newKey===geometryKey)return;geometryKey=newKey;
 if(hudCanvas.width!==targetWidth)hudCanvas.width=targetWidth;if(hudCanvas.height!==targetHeight)hudCanvas.height=targetHeight;compositor.resize(targetWidth,targetHeight);uiDirty=true;
 backdrop=null;chromeSignature="";changed=true;tapPoint=null;
 if(!playable)loading();else actions=[]
}
function loading(){
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#f4f3fa';c.fillRect(0,0,hudCanvas.width,hudCanvas.height);
 c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);
 mascot(200,H/2-58,28);txt('捏捏治愈屋',200,H/2,22);txt('正在装盘…',200,H/2+38,15,subtle,false);present(false)
}
function feedChrome(){
 txt('捏捏治愈屋',200,hdr+16,28);
 const fruit=pieces.filter(p=>liquid(p.k));
 txt('V14 · 原色盲盒',200,hdr+56,16,purple,false);
 const y=H-176;
 txt(toy.name,200,y,24);
 // Remaining count draws independently of cached static controls.
 const w=258,h=60,by=H-69;
 c.save();c.translate(200,by);if(pressed==='enter')c.scale(.97,.97);
 shadowed(18,7,'#57286d33',()=>box(-w/2,-h/2,w,h,30,ink));
 mascot(-92,0,17);txt(enterPending?'正在打开…':'解锁更多捏捏',6,0,18,'white');icon('next',99,0,20,'white');c.restore();
 hit('enter',200-w/2,by-h/2,w,h)
}

let chromeCache=null,chromeSignature='',chromeActions=[],lastHint=null;
function liveHint(){if(feed){const fruit=pieces.filter(p=>liquid(p.k));return {y:H-141,text:flash||(fruit.length?(craft.popped===fruit.length?'全部捏爆啦！':('还剩 '+(fruit.length-craft.popped)+' 颗果珠')):'轻点揉捏，进入详情还能拉伸'),size:15}}if(!detailReady)return null;const hint=caption();return {y:H-184-(H-677)*.088+34,text:hint,size:hint.length>20?12.8:14}}
function paintHint(force=false){const h=liveHint();if(!h)return;const key=h.text+'|'+h.y;if(!force&&lastHint===key)return;lastHint=key;const hi=Math.round((top+(h.y-19)*scale)*safe),lo=Math.ceil((top+(h.y+19)*scale)*safe),y=Math.max(0,hi),bottom=Math.min(hudCanvas.height,lo);c.setTransform(1,0,0,1,0,0);c.drawImage(chromeCache,0,y,hudCanvas.width,bottom-y,0,y,hudCanvas.width,bottom-y);c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);txt(h.text,200,h.y,h.size,subtle,false)}
function present(bodyVisible){compositor.show({bodyVisible,uiDirty,underDirty,m:D/384/1.28*scale*safe,x:(left+200*scale)*safe,y:(top+cy*scale)*safe,poseX:pose?.x||0,poseY:pose?.y||0,angle:pose?.angle||0,opacity:idx===5?.88:1});uiDirty=underDirty=false}
function draw(){
 if(!width||!height)return;
 const main=c;
 c.setTransform(1,0,0,1,0,0);
 if(!backdrop){c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);table();chromeSignature=''}
 if(mode){
  c.setTransform(1,0,0,1,0,0);c.drawImage(backdrop,0,0);
  c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);actions=[];modal();uiDirty=true;present(false);return
 }
 const fruit=pieces.filter(p=>liquid(p.k));
 const sig=[width,height,scale,safe,H,feed,idx,bag,detailReady,artError,pressed,enterPending,fruit.length,effects.muted,mode,boxUnlocked,materialsUnlocked,partsUnlocked].join('|');
 if(!chromeCache||chromeCache.width!==hudCanvas.width||chromeCache.height!==hudCanvas.height){chromeCache=off(hudCanvas.width,hudCanvas.height);chromeSignature=''}
 let chromeRebuilt=false;
 if(chromeSignature!==sig){chromeRebuilt=true;
  c=chromeCache.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,chromeCache.width,chromeCache.height);c.drawImage(backdrop,0,0);
  c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);c.lineJoin='round';c.lineCap='round';actions=[];
  if(feed)feedChrome();
  else if(!detailReady){txt('捏捏治愈屋',200,hdr+14,23);txt(artError?'素材加载失败，请点下方重试':'正在准备玩具…',200,H-150,16,subtle);if(artError)control('retry',118,btnY,164,'重新加载',true)}
  else{heading();tip()}
  chromeActions=actions.slice();chromeSignature=sig;c=main
 }
 c=main;c.setTransform(1,0,0,1,0,0);
 if(chromeRebuilt||mode){c.drawImage(chromeCache,0,0);uiDirty=true}
 c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);c.lineJoin='round';c.lineCap='round';
 actions=chromeActions.slice();if(dirty&&rasterAt===0)renderBody();body();const oldHint=lastHint;paintHint(chromeRebuilt||!!mode);if(oldHint!==lastHint)uiDirty=true;if(mode){modal();uiDirty=true}present(!mode)
}


function loop(){
 const now=Date.now(),dt=clamp((now-stamp)/1000,.001,.066);stamp=now;
 if(visible&&playable){
  flushMoves();
  if(running>0&&!mode){
   const steps=Math.ceil(dt/.0167);
   for(let t=0;t<steps;t++)evolve(dt/steps);
   running-=dt;updateQuest();
   if(dirty&&(now-rasterAt>=rasterInterval||running<=0)){const t0=Date.now();renderBody();const cost=Date.now()-t0;rasterInterval=clamp(16+cost*.55,16,50);rasterAt=now;changed=true}
  }
  if(mode==='gift'&&giftOpened&&since<.48){since+=dt;changed=true}
  if(flash&&Date.now()>dismiss){flash='';changed=true}
  if(changed){draw();changed=false}
 }
 requestAnimationFrame(loop)
}

function clearInput(){
 effects.stop();pendingMoves.clear();gesture=null;giftGrab=null;tapPoint=null;pressed='';pressedID=null;
 fingers=[];grips.clear();wrapDirty=dirty=changed=true
}
function loadArt(){
 if(loadingArt||detailReady||!playable||feed)return;
 loadingArt=true;artError=false;changed=true;
 const load=file=>new Promise((resolve,reject)=>{
  const im=new Image(),timer=setTimeout(()=>reject(Error('timeout '+file)),14000);
  im.onload=()=>{clearTimeout(timer);resolve(im)};
  im.onerror=()=>{clearTimeout(timer);reject(Error(file))};im.src=file
 });
 Promise.all(artFiles.map(load)).then(arr=>{
  atlas=arr[4];friends.length=0;friends.push(...arr.slice(0,4));frogs.length=0;
  prepareFrogs();makeBerry();sculpted.length=1;prepareDesserts(1,3);
  detailReady=true;loadingArt=false;changed=true
 }).catch(e=>{console.warn('art',e.message);artError=true;loadingArt=false;changed=true})
}
function lifecycle(state){
 const nextFeed=state.scene!=='detail';
 visible=state.visible!==false&&state.type!=='hide';
 if(!visible||feed!==nextFeed)clearInput();
 if(feed!==nextFeed){
  if(nextFeed){savedMode=mode;mode=''}else{mode=savedMode;savedMode=''}
  flash='';feed=nextFeed;clearTimeout(enterTimer);enterPending=false
 }
 if(!visible){effects.suspend();progress.flush();return}
 stamp=Date.now();resize();if(playable)draw();if(!feed)loadArt();if(state.type==='show')progress.load()
}
function enter(){
 if(enterPending)return;
 if(!hosted){lifecycle({type:'scene',scene:'detail',visible:true});return}
 enterPending=true;changed=true;
 function fail(){
  if(!feed||!enterPending)return;
  clearTimeout(enterTimer);enterPending=false;notify('暂时打不开，请再点一次')
 }
 enterTimer=setTimeout(fail,3500);
 try{const p=dy.enterDetail();if(p===false)fail();else if(p?.then)p.then(r=>{if(r===false||r?.ok===false)fail()},fail)}catch(e){fail()}
}
function touch(type,id,X,Y){
 if(!playable||!visible)return;
 const x=(X-left)/scale,y=(Y-top)/scale;
 if(!feed){
  if(type==='start'&&(x<0||x>400||y<0||y>H))return;
  if(!detailReady&&type==='start'&&targetAt(x,y)?.name==='retry'){loadArt();return}
  detailTouch(type,id,X,Y);return
 }
 if(type==='start'){
  if(tapPoint||x<0||x>400||y<0||y>H)return;
  tapPoint={id,X,Y};pressed=targetAt(x,y)?.name||'';changed=true;return
 }
 if(!tapPoint||tapPoint.id!==id)return;
 if(type==='cancel'||hypot(X-tapPoint.X,Y-tapPoint.Y)>12){tapPoint=null;pressed='';changed=true;return}
 if(type!=='end')return;
 const key=pressed;tapPoint=null;pressed='';changed=true;
 if(key&&key===targetAt(x,y)?.name){if(key==='enter')enter();return}
 if(key||targetAt(x,y))return;
 detailTouch('start',id,X,Y);
 const grip=grips.get(id);
 if(grip&&!grip.air&&pieces.length){
  let near=27,pearl;
  for(const p of pieces){
   const d=hypot(p.x-grip.x,p.y-grip.y);
   if(!p.broken&&p.k!==3&&d<near){near=d;pearl=p}
  }
  if(pearl)pop(pearl,0,0)
 }
 detailTouch('end',id,X,Y)
}
window.addEventListener('resize',resize);
const events={pointerdown:'start',pointermove:'move',pointerup:'end',pointercancel:'cancel'};
for(const e of Object.keys(events))display.addEventListener(e,ev=>{
 const id=ev.pointerId,x=ev.clientX,y=ev.clientY;
 if(e==='pointerdown'){pendingMoves.delete(id);try{display.setPointerCapture(id)}catch(e){};touch('start',id,x,y);return}
 if(e==='pointermove'){if(!grips.has(id)&&pressedID!==id&&tapPoint?.id!==id&&gesture?.id!==id&&giftGrab?.id!==id)return;const q=pendingMoves.get(id)||[];if(q.length<3)q.push({x,y});else q[q.length-1]={x,y};pendingMoves.set(id,q);return}
 if(e==='pointerup'){flushMoves(id);touch('end',id,x,y);return}
 pendingMoves.delete(id);touch('cancel',id,x,y)
});
if(hosted){
 dy.watchSafeArea(info=>{areaInfo=info;resize()});
 dy.onLifecycleChange(lifecycle);
 if(dy.onAudioInterruptionBegin)dy.onAudioInterruptionBegin(clearInput);
 if(dy.onMemoryWarning)dy.onMemoryWarning(()=>{backdrop=null;changed=true})
}else{
 window.addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>lifecycle({type:document.hidden?'hide':'show',visible:!document.hidden,scene:feed?'feed':'detail'}))
}
let readyCalled=false;
function markReady(){
 if(readyCalled||!visible||!playable||!width||!height)return;
 if(feed&&!actions.some(a=>a.name==='enter'))return;
 readyCalled=true;
 ready();
 progress.load()
}
let heroImage=null,heroLoading=false;
function heroPlaceholder(){
 // Real playable first-frame fallback, always present before any image returns.
 const out=off(478,550),g=out.getContext('2d');
 const gold=g.createRadialGradient(183,192,22,245,292,276);gold.addColorStop(0,'#fff494');gold.addColorStop(.53,'#ead35e');gold.addColorStop(1,'#c4a648');
 const ear=g.createRadialGradient(167,143,12,125,79,106);ear.addColorStop(0,'#f9e985');ear.addColorStop(1,'#d3ab45');
 const ellipse=(x,y,rx,ry,color)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,T);g.fillStyle=color;g.fill()};
 ellipse(123,83,99,81,ear);ellipse(309,83,99,81,ear);
 g.fillStyle=gold;g.beginPath();g.moveTo(100,218);g.bezierCurveTo(95,181,118,103,204,94);g.bezierCurveTo(285,83,314,146,303,218);g.bezierCurveTo(328,242,351,282,377,324);g.bezierCurveTo(408,366,373,390,330,350);g.bezierCurveTo(361,426,338,506,289,511);g.lineTo(292,539);g.bezierCurveTo(277,553,242,551,230,541);g.lineTo(226,514);g.lineTo(168,514);g.lineTo(165,538);g.bezierCurveTo(143,554,108,550,104,533);g.lineTo(101,503);g.bezierCurveTo(48,473,42,366,60,296);g.bezierCurveTo(15,274,7,233,16,216);g.bezierCurveTo(29,180,54,204,62,215);g.bezierCurveTo(75,225,78,247,100,218);g.fill();
 g.lineWidth=12;g.strokeStyle='#d8bd55';g.lineCap='round';g.beginPath();g.moveTo(315,485);g.bezierCurveTo(381,495,422,407,465,462);g.stroke();
 for(const x of [158,258]){ellipse(x,145,22,25,'#a8bf71');ellipse(x,145,14,17,'#1c2827');ellipse(x-4,139,3,4,'#ffffffb0')}
 g.beginPath();g.moveTo(174,186);g.quadraticCurveTo(208,200,244,187);g.bezierCurveTo(234,220,188,221,174,186);g.fillStyle='#663517';g.fill();ellipse(209,210,14,6,'#ef8763');
 return out
}
function loadHero(){
 if(heroLoading)return;heroLoading=true;
 const im=new Image();im.onload=()=>{
  heroImage=im;frogs[1]=im;
  if(playable&&idx===16&&count===0&&!grips.size&&!mode){reset(16,playPlan);changed=true}
 };im.onerror=()=>{};im.src='feed-art/mousefrog.png';
}
function firstFrame(){
 if(!visible||!width||!height){requestAnimationFrame(firstFrame);return}
 triangulate();prepareDesserts(0,1);frogs[1]=heroImage||heroPlaceholder();reset(16);loadHero();
 playable=true;
 draw();changed=false;
 markReady();
 if(!feed)loadArt();
 loop()
}
resize();
requestAnimationFrame(firstFrame);

