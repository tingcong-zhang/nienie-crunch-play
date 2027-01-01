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
