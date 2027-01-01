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

