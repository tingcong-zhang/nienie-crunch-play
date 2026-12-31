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
 txt(j<0?'点放新小料，或点已有小料给它换色':'每层独立上色，保留原材质手感和声音',0,210,13,subtle,false);
 pill('plain',-162,253,95,44,'恢复原色');pill('paintDone',-60,253,222,44,'用这个颜色',true,15)
}
function applyPaint(value,all=false){
 if(colorTarget<0)brush=value;
 else{if(!editor.inks)editor.inks=[null,null,null];editor.inks[colorTarget]=value}
 mode='diy';changed=true;flash=''
}
function editDrag(type,id,x,y,action){
 x-=200;y-=H/2;
 if(type==='start'&&['toneSV','toneH','movePhoto'].includes(action?.name)){
  if(gesture)return true;
  gesture={id,what:action.name,x,y,ox:crop?.x||0,oy:crop?.y||0}
 }
 if(!gesture||gesture.id!==id)return false;
 const a=gesture;
 if(a.what==='movePhoto'&&crop){
  crop.x=clamp(a.ox+(x-a.x)*photoSide/268,-200,200);crop.y=clamp(a.oy+(y-a.y)*photoSide/268,-200,200);rebuildCrop()
 }else if(mixPaint){
  if(a.what==='toneSV'){mixPaint.s=clamp((x+162)/324);mixPaint.v=clamp((45-y)/162)}
  if(a.what==='toneH')mixPaint.h=clamp((x+162)/324)
 }
 if(type==='end'||type==='cancel')gesture=null;changed=true;return true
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
 else effects.event(kind===2?'hard':'tick',level*.45,kind===3?.75:1.17)
}
function rememberParts(){
 historyParts.push(copyPlan(editor.parts));if(historyParts.length>36)historyParts.shift()
}
function placePart(x,y,drag){
 const t=designRect(),u=(x-200-t.x)/t.w,v=(y-H/2-t.y)/t.h;
 const j=editor.parts.findIndex(p=>hypot((p.x-u)*t.w,(p.y-v)*t.h)<10.6),p=editor.parts[j];
 if(!drag){
  canvasPen.op=p?(paintOK(brush)&&p.paint!==brush?'color':'erase'):'put';
  canvasPen.seen=new Set()
 }
 if(p&&canvasPen.op!=='put'&&!canvasPen.seen.has(p)){
  canvasPen.seen.add(p);rememberParts();
  if(canvasPen.op==='color')p.paint=brush;else editor.parts.splice(j,1);effects.event('tick',.19,1)
 }else if(!p&&canvasPen.op==='put'){
  if(editor.parts.length>=24){notify('最多摆 24 颗');return}
  const saved=copyPlan(editor.parts);
  if(addPiece(editor,u,v,tool)){
   if(paintOK(brush))editor.parts[editor.parts.length-1].paint=brush;
   historyParts.push(saved);if(historyParts.length>36)historyParts.shift();beadSound(tool,.42)
  }else if(!drag)notify('请点在玩具表面，留一点空隙')
 }
 changed=true
}
