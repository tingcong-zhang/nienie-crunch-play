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

