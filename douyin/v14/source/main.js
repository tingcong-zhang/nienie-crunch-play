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

