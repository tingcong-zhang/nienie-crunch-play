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
function touch(type,id,X,Y){
 if(!ready||mode==='gift'||dialogOpen)return;
 const x=(X-left)/scale,y=(Y-top)/scale,action=targetAt(x,y),m=1.28*384/D;
 if(editDrag(type,id,x,y,action))return;
 if(type==='start'){
  if(!effects.muted)effects.enable();
  if(mode==='diy'&&action?.name==='place'&&!canvasPen){canvasPen={id};placePart(x,y,false);return}
  if(canvasPen)return;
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
 if(canvasPen&&canvasPen.id===id){if(type==='move'&&action?.name==='place')placePart(x,y,true);if(type!=='move')canvasPen=null;return}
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
   if(g.edge&&bag&&hypot(dx,dy)>2)effects.play('film');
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

function resize(){
 const info=native?tt.getSystemInfoSync():window;
 width=native?info.windowWidth:info.innerWidth;height=native?info.windowHeight:info.innerHeight;
 const area=native&&info.safeArea;
 const margin=native?max(45,(area?area.top:0)+36):0,bottom=native&&area?max(0,height-area.bottom):0;
 const avail=height-margin-bottom;
 scale=min(width/400,avail/677);H=min(870,avail/scale);top=margin+(avail-H*scale)/2;left=(width-400*scale)/2;
 safe=min(2.5,(native?info.pixelRatio:info.devicePixelRatio)||1,2000/max(width,height));
 screen.width=Math.round(width*safe);screen.height=Math.round(height*safe);
 D=min(372,(H-360)*1.01);hdr=40+(H-677)*.054;btnY=H-55-(H-677)*.048;cy=(hdr+99+H-218-(H-677)*.076)*.5;
 backdrop=null;changed=true;
}
function draw(){
 c.setTransform(1,0,0,1,0,0);
 if(backdrop)c.drawImage(backdrop,0,0);
 c.setTransform(scale*safe,0,0,scale*safe,left*safe,top*safe);c.lineJoin='round';c.lineCap='round';
 if(!backdrop)table();
 actions=[];heading();body();tip();if(mode)modal();if(tabFocus>=0&&actions[tabFocus]){const a=actions[tabFocus];box(a.x-2,a.y-2,a.w+4,a.h+4,16,null,"#4264e9",2)}
}
function loop(){
 let now=Date.now(),dt=clamp((now-stamp)/1000,.001,.066);stamp=now;
 if(ready){
  if(running>0&&!mode){
   const steps=Math.ceil(dt/.0167);
   for(let t=0;t<steps;t++)evolve(dt/steps);
   running-=dt;updateQuest();renderBody(dt);changed=true;
  }
  
  if(mode==='gift'){
   const before=since;since+=dt;changed=true;
   if(before<.59&&since>=.59)effects.play('pop');
   if(since>=1.78)applyPlan(prize,'盲盒')
  }
  if(flash&&Date.now()>dismiss){flash='';changed=true}if(changed){draw();changed=false}
 }
 requestAnimationFrame(loop)
}
resize();
if(native){
 for(let e of ['Start','Move','End','Cancel'])tt['onTouch'+e](ev=>{for(let t of ev.changedTouches)touch(e.toLowerCase(),t.identifier,t.clientX,t.clientY)});
 if(tt.onWindowResize)tt.onWindowResize(resize);
 if(tt.onHide)tt.onHide(()=>{effects.stop();gesture=null;canvasPen=null;pressed='';pressedID=null;fingers=[];grips.clear();wrapDirty=true;changed=true});
}else{
 window.addEventListener('resize',resize);
 screen.addEventListener('contextmenu',ev=>ev.preventDefault());
 if(!window.PointerEvent){
  for(const action of ['start','move','end','cancel'])screen.addEventListener('touch'+action,ev=>{
   ev.preventDefault();for(const t of ev.changedTouches)touch(action,t.identifier,t.clientX,t.clientY);
  },{passive:false});
 }
 for(let e of ['pointerdown','pointermove','pointerup','pointercancel'])screen.addEventListener(e,ev=>{
  if(e==='pointerdown'){try{screen.setPointerCapture(ev.pointerId)}catch(e){}ev.preventDefault()}
  touch(({pointerdown:'start',pointerup:'end',pointermove:'move',pointercancel:'cancel'})[e],ev.pointerId,ev.clientX,ev.clientY)
 });
 window.addEventListener('blur',()=>{effects.stop();gesture=null;canvasPen=null;fingers=[];grips.clear();wrapDirty=true;pressed='';pressedID=null;changed=true});
 window.addEventListener('hashchange',()=>{if(ready)receiveLink()});
 window.addEventListener('keydown',ev=>{if(mode==='gift'||dialogOpen)return;if(ev.key==='Escape'&&mode)choose('close');
  if(ev.key==='Tab'){ev.preventDefault();tabFocus=(tabFocus+(ev.shiftKey?-1:1)+actions.length)%actions.length;changed=true}
  if((ev.key===' '||ev.key==='Enter')&&actions[tabFocus]){ev.preventDefault();choose(actions[tabFocus].name)}
  if(!mode&&ev.key==='ArrowRight')choose('next');
  if(!mode&&ev.key==='ArrowLeft')choose('prev')})
}
let pending=artFiles.length+1;
function finishLoading(){
 if(--pending)return;
 document.getElementById("loading")?.remove();triangulate();makeBerry();prepareFrogs();prepareDesserts();reset(18);ready=true;receiveLink();loop()
}
atlas.onload=finishLoading;
for(const file of artFiles){
 const img=native?tt.createImage():new Image();friends.push(img);img.onload=finishLoading;
 img.onerror=()=>{c.fillStyle='#333';c.fillText('素材加载失败',25,100)};img.src=file
}
atlas.onerror=()=>{c.fillStyle='#714b33';c.fillText('请检查 atlas.png',30,120)};
atlas.src='atlas.png';
})();
