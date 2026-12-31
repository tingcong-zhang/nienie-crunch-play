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
 if(kind==='book'){
  for(const i of [-1,1])for(const j of [-1,1])box(5.7*i-4,5.7*j-4,8,8,2.6,null,col,1.75)
 }else if(kind==='sound'){
  path(()=>{c.moveTo(-10,-3);c.lineTo(-6,-3);c.lineTo(-1,-8);c.quadraticCurveTo(.4,-9,.4,-7);c.lineTo(.4,7);c.quadraticCurveTo(.4,9,-1,8);c.lineTo(-6,3);c.lineTo(-10,3);c.closePath()},col,col,1.2);
  if(effects.muted){line([[5,-3],[11,3]]);line([[5,3],[11,-3]])}
  else for(let r of [5.7,10])path(()=>c.arc(0,0,r,-.76,.76),null,col,1.9)
 }else if(kind==='share'){
  line([[0,3],[0,-11]]);line([[-5,-6],[0,-11],[5,-6]]);
  path(()=>{c.moveTo(-5,-2);c.lineTo(-7,-2);c.quadraticCurveTo(-9,-2,-9,1);c.lineTo(-9,8);c.quadraticCurveTo(-9,11,-6,11);c.lineTo(6,11);c.quadraticCurveTo(9,11,9,8);c.lineTo(9,1);c.quadraticCurveTo(9,-2,7,-2);c.lineTo(5,-2)},null,col,1.9)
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
 if(kind!=='diy')icon(kind,-28,0,19,color);
 txt(label,kind==='diy'?0:12,0,15,color);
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
 backdrop=off(screen.width,screen.height);backdrop.getContext('2d').drawImage(screen,0,0)
}
function heading(){
 roundControl('book',45,hdr);roundControl('sound',355,hdr);
 txt('捏捏治愈屋',200,hdr-6,17);
 txt('仅限个人游玩 · 禁止商用',200,hdr+15,11,subtle,false);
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
 c.save();c.translate(200,cy);const m=D/384/1.28;c.scale(m,m);
 c.translate(pose.x,pose.y);c.rotate(pose.angle);c.translate(-half,-half);
 if(bag){
  drawWrap();
  shadowed(16,9,"#35384c4d",()=>c.drawImage(lining,0,0,W,W));
 }
 c.save();
 const shade=gradient(c.createRadialGradient(247,269,68,247,269,198),['#60243b38','#54405f1a','#45457900']);
 
 c.globalAlpha=.019;
 for(let i=0;i<14;i++)c.drawImage(baseShadow,5+cos(i*2.4)*sqrt(i)*4,13+sin(i*2.4)*sqrt(i)*4);
 c.restore();c.globalAlpha=idx===5?.88:1;c.drawImage(map,0,0);c.globalAlpha=1;
 silkyThreads();drawPieces();questTrail();
 if(bag){c.drawImage(skin,0,0,W,W);printFilm();airLens()}
 c.restore()
}
function tip(){
 const y=H-184-(H-677)*.088;
 roundControl('prev',52,y+12,20);roundControl('next',348,y+12,20);
 txt(toy.name,200,y,25);
 const hint=caption();
 txt(hint,200,y+34,hint.length>20?12.8:14,subtle,false);
 const at=max(0,toyOrder.indexOf(idx));
 for(let i=-2;i<=2;i++){
  const pos=(at+i+toyOrder.length)%toyOrder.length,z=i?toyOrder[pos]:idx,cx=200+i*40;
  if(!i)disk(cx,y+70,18,'#ffffff',ink,1.5);
  const width=min(i?24:26,(i?24:26)*toys[z].w/toys[z].h);
  c.globalAlpha=i?.76:1;if(!i)displayToy(playPlan,cx,y+70,width);else thumbnail(z,cx,y+70,width);c.globalAlpha=1;
  hit(i?'pick'+z:'book',cx-19,y+49,38,40)
 }
 control('share',19,btnY,111,'分享',false);
 control('diy',139,btnY,109,'材质 DIY',false);
 control('gift',257,btnY,124,'拆盲盒',true)
}
function modal(){
 actions=[];c.fillStyle='rgba(27,26,39,.29)';c.fillRect(-left/scale-1,-top/scale-1,width/scale+2,height/scale+2);
 c.save();c.translate(200,H/2);
 if(mode==='gift'){toyBox();c.restore();return}
 if(mode==='diy'){studio();c.restore();return}
 if(mode==='send')cherryShare();else if(mode==='colors')colorScreen();else if(mode==='crop')photoEditor();
 else if(mode==='shapes')shapeMenu();else if(mode==='confirm')confirmErase();else library();
 c.restore()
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
 txt('SQUISH   /   '+String(idx===21?'DIY':allShapes.indexOf(idx)+1).padStart(2,'0'),0,0,13,purple);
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
 shadowed(38,12,'#26233936',()=>box(-184,-317,368,634,32,'#f7f7fc'));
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
function shapeMenu(){
 sheet('选择造型');
 for(let j=0;j<allShapes.length;j++){
  const i=allShapes[j],x=-123+(j%4)*82,y=-216+floor(j/4)*87;
  box(x-38,y-39,76,80,15,'#fff',editor.i===i?purple:'#ebeaf2',editor.i===i?2:1);
  thumbnail(i,x,y-9,min(49,49*toys[i].w/toys[i].h));
  txt(toys[i].name,x,y+25,12);target('shape'+i,x-38,y-40,76,81)
 }
 pill('choosePic',-79,188,237,42,'＋  上传图片做造型',true,15);
 if(editor.pic)pill('shape21',-79,236,237,32,'用这次的照片',false,13);
 else txt(flash||'支持透明图片和相册照片',39,251,12,flash?purple:subtle,false)
}
function designRect(){
 const a=toys[editor.i],zoom=min(196/a.w,151/a.h);
 return {w:zoom*a.w,h:zoom*a.h,x:0,y:-180}
}
function renderPreview(){
 const q=editor,{w,h,x,y}=designRect();
 box(-162,-252,324,154,20,lin(-252,154,'#ecedfa','#f1eeff'));
 shadowed(11,7,'#40203c26',()=>displayToy(q,x,y,w,false));
 for(const a of q.parts)dropArt(a,x+a.x*w,y+a.y*h,a.k===3?3.1:7.9,q.taste,a.k*.35);
 if(tab!==1){
  for(const j of [-1,1]){
   disk(138*j,-178,16,'#ffffff');icon(j>0?'next':'prev',j*138,-178,17);target(j>0?'shapeNext':'shapePrev',j*138-20,-203,40,49)
  }
 }else target('place',x-w/2,y-h/2,w,h);
 box(-107,-92,214,29,14,'#fff','#e1e0ec',.9);
 txt(toys[q.i].name+'　·　换造型',-4,-78,13);icon('next',80,-78,12,subtle);target('shapes',-112,-97,224,37)
}
function studio(){
 sheet('材质 DIY');pill('giveDraft',-160,-303,65,34,'分享',false,14);renderPreview();
 segment(['page0','page1','page2'],['选材质','摆小料','调手感'],-54,-162,324,tab);
 const q=editor;
 if(tab===0){
  for(let j=0;j<3;j++){
   let p=palette[q.layers[j]],x=(j-1)*109;
   box(x-51,-3,102,51,14,j===slot?'#ebe8ff':'#fff',j===slot?purple:'#e4e4ee',j===slot?1.55:1);
   txt(['外壳','夹层','内芯'][j],x,10,11,j===slot?purple:subtle);
   disk(x-28,31,6.5,slotColor(q,j),'#ffffff',1);txt(p.name,x+7,31,14,j===slot?purple:ink);target('slot'+j,x-52,-3,104,51)
  }
  for(let i=0;i<10;i++){
   const p=palette[i],x=i%2?5:-162,y=53+33*floor(i/2),s=q.layers[slot]===i;
   box(x,y,157,31,12,s?purple:'#fff');
   disk(x+17,y+15,8,gradient(c.createRadialGradient(x+14,y+12,0,x+16,y+16,10),['#fff',p.hex,p.hex]));
   txt(p.name,x+59,y+15,14,s?'white':ink);txt(p.desc,x+126,y+15,12,s?'#f5f4ff':subtle,false);target('mat'+i,x,y,157,32)
  }
  colorRow(237,true)
 }else if(tab===1){
  for(let j=0;j<8;j++){
   const x=-162+82*(j%4),y=60*floor(j/4),active=j===tool;
   box(x,y,77,55,14,active?'#ede9ff':'#fff',active?purple:'#e9eaf4',1.4);
   dropArt({k:j,paint:active?brush:null},x+38,y+17,j===3?8:11,q.taste,j===2?0:.18);
   txt(pantry[j],x+38,y+41,13,active?purple:ink);target('tool'+j,x,y,77,55)
  }
  colorRow(143,false);
  txt('已摆 '+q.parts.length+' / 24',-117,192,13,subtle);
  pill('undo',-55,173,98,37,'撤回');pill('clear',51,173,111,37,'清空')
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
 if(tab!==0)txt(flash||(tab===1?(paintOK(brush)?'点小料换色，再点同色小料移除':'点放或拖动摆小料，点已有小料移除'):'捏一捏感受配方变化'),0,234,13,flash?purple:subtle,false);
 else if(flash){box(-156,-139,312,34,15,'#27223dda');txt(flash,0,-122,13,'white')}
 pill('original',-162,258,80,42,'还原');pill('savePlan',-76,258,105,42,'存配方');
 pill('apply',35,258,127,42,'开始捏',true,16)
}
function library(){
 sheet('捏捏图鉴');
 segment(['featured','tasks','saved'],['精选玩法','小挑战','配方 '+shelf.length],-251,-162,324,bookTab);
 if(bookTab!==2){
  for(let n=0;n<toyOrder.length;n++){
   const i=toyOrder[n],x=n%2?83:-83,y=floor(n/2)*146-130;
   box(x-78,y-66,156,137,20,'#fff',idx===i?purple:'#e8e8f0',idx===i?1.6:.9);
   const size=min(78,78*toys[i].w/toys[i].h);
   thumbnail(i,x,y-19,size);
   if(i===18)for(const o of standard(i).parts)pearlDrop(0,x+o.x*size,y-19+o.y*size*toys[i].h/toys[i].w,3.65,0);
   txt(bookTab===1?challenges[n]:toys[i].name,x,y+29,16);
   if(bookTab===1&&earned&1<<n){
    disk(x+57,y-45,10,purple);stroke([[x+52,y-45],[x+56,y-41],[x+62,y-49]],'#fff',2)
   }
   txt(bookTab===1?toys[i].name:taglines[n],x,y+51,13,subtle,false);target(bookTab===1?'goal'+n:'pick'+i,x-78,y-66,156,137)
  }
  if(bookTab===1)txt('不限时，自选一项试试',0,272,14,subtle,false);
  else pill('diy',-159,251,318,44,'进入 DIY · 自制照片玩具',true)
 }else{
  if(!shelf.length){
   mascot(0,-53,37);txt('还没有保存的配方',0,23,18);txt('在 DIY 里摆好小料，点「存配方」',0,56,14,subtle,false)
  }
  for(let j=0;j<shelf.length;j++){
   const q=shelf[j],x=j%2?5:-162,y=-199+floor(j/2)*73;
   box(x,y,157,68,15,'#fff','#e4e2eb',1);
   displayToy(q,x+24,y+32,min(36,35*toys[q.i].w/toys[q.i].h));
   txt(toys[q.i].name,x+83,y+17,13);txt(q.parts.length+' 颗 · '+['薄','中','厚'][q.wall]+ '壳',x+81,y+36,12,subtle,false);
   for(let l=0;l<3;l++)box(x+45+24*l,y+51,20,6,3,slotColor(q,l));
   target('remove'+j,x+122,y,35,30);icon('close',x+140,y+14,13,subtle);
   target('sendSaved'+j,x+118,y+30,39,38);icon('share',x+137,y+47,18,purple);target('load'+j,x,y,157,68)
  }
  if(flash){box(-160,194,320,38,14,'#27223de9');txt(flash,0,213,13,'white')}
  pill('import',-159,251,154,44,'导入配方');pill('diy',5,251,154,44,'自己做一份',true)
 }
}
let eraseIndex=-1,canvasPen=null;
function confirmErase(){
 glass(-157,-89,314,178,25,'#fffffff9');txt('移除这份配方？',0,-48,19);
 txt('仅移除保存记录，保留原造型',0,-14,14,subtle,false);
 pill('close',-131,18,120,43,'取消');pill('erase',8,18,123,43,'移除',true)
}
function changeShape(i){
 const before=editor.parts.length;historyParts=[];
 editor.i=i;editor.parts=editor.parts.filter(p=>spotOK(editor,p.x,p.y));mode='diy';
 if(before!==editor.parts.length)notify('已移除轮廓外的 '+(before-editor.parts.length)+' 颗小料')
}
function selectOption(name){
 tabFocus=-1;if(mode==='gift')return;
 if(name==='close'){
  effects.stop();if(mode==='crop')crop=null;
  mode=mode==='send'?giveBack:mode==='colors'||mode==='shapes'?'diy':mode==='crop'?'shapes':mode==='confirm'?'book':'';changed=true;flash='';gesture=null;return
 }
 if(name==='share'||name==='giveDraft')return showShare(name==='share'?playPlan:editor,mode);
 if(name==='import')return openDialog();
 if(name.startsWith('sendSaved'))return showShare(shelf[+name.slice(9)],'book');
 if(mode==='send')return sharingAction(name);
 if(name==='choosePic')return choosePhoto();
 if(mode==='crop')return photoAct(name);
 if(mode==='colors'){
  if(name==='plain'||name==='paintDone')applyPaint(name==='plain'?null:paintValue());
  if(name.startsWith('pickTint'))mixPaint=colorModel(samples[+name.slice(8)]);
  changed=true;return
 }
 if(mode==='confirm'){
  if(name==='erase'){shelf.splice(eraseIndex,1);storeShelf();mode='book'}changed=true;return
 }
 if(mode==='shapes'){changeShape(+name.slice(5));changed=true;return}
 if(mode==='diy'){
  flash='';
  if(name==='shapes')mode='shapes';
  else if(name==='shapeNext'||name==='shapePrev'){
   const ids=editor.pic?[...allShapes,21]:allShapes;
   changeShape(ids[(ids.indexOf(editor.i)+ids.length+(name==='shapePrev'?-1:1))%ids.length])
  }
  else if(name==='savePlan')archivePlan(editor);
  else if(name==='apply')applyPlan(copyPlan(editor),'DIY');
  else if(name==='original'){const pic=editor.pic;editor=standard(editor.i);if(pic)editor.pic=pic;historyParts=[];brush=null;notify('已恢复这个造型的原配')}
  else if(name==='clear'){if(editor.parts.length)rememberParts();editor.parts=[]}
  else if(name==='undo'){if(historyParts.length)editor.parts=historyParts.pop();else notify('还没有可撤回的操作')}
  else if(name.startsWith('page')){tab=+name.slice(4);effects.stop()}
  else if(name.startsWith('tool')){tool=+name.slice(4);beadSound(tool,.61)}
  else if(name==='paint')openPaint(tab===1?-1:slot);
  else if(name.startsWith('tint')){colorTarget=tab===1?-1:slot;applyPaint(samples[+name.slice(4)])}
  else if(name.startsWith('slot'))slot=+name.slice(4);
  else if(name.startsWith('mat')){editor.layers[slot]=+name.slice(3);if(slot===2)editor.coreFlow=true;effects.preview(editor.layers[slot])}
  else for(const k of ['wall','juice','thread','taste'])if(name.startsWith(k)){
   editor[k]=+name.slice(k.length);
   if(k==='taste'&&editor.inks)editor.inks[2]=null
  }
  changed=true;return
 }
 if(name==='diy'){startEditor();return}
 if(['featured','tasks','saved'].includes(name)){bookTab=['featured','tasks','saved'].indexOf(name);changed=true;return}
 if(name.startsWith('goal')){beginChallenge(+name.slice(4));return}
 if(name.startsWith('load')){const q=shelf[+name.slice(4)];applyPlan(copyPlan(q),'DIY');return}
 if(name.startsWith('remove')){eraseIndex=+name.slice(6);mode='confirm';changed=true;return}
 if(name==='bare'||name==='bag'){
  if(name==='bare'&&mission===2&&air.full&&!craft.missed){notify('赶气挑战中，先把气泡推到封口');return}
  if(name==='bare'){if(air.full)ventBag();else if(bag)effects.play('film')}
  if(name==='bag'&&toy.sand&&!air.open&&craft.ice===0)air.full=true;
  bag=name==='bag';wrapDirty=dirty=changed=true;running=1;backdrop=null;return
 }
 if(name==='sound'){effects.toggle();changed=true;return}
 if(name==='book'||name==='gift'){
  effects.stop();mode=name;since=0;fingers=[];grips.clear();wrapDirty=true;bookTab=0;
  if(mode==='gift'){
   effects.play('box');let pool=toyOrder.filter(i=>i!==idx&&!(opened&1<<i));
   if(!pool.length)pool=toyOrder.filter(i=>i!==idx);
   reveal=pool[floor(random()*pool.length)];prize=shuffle(reveal)
  }
 }else if(name.startsWith('pick'))applyPlan(standard(+name.slice(4)),'');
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
function drawPieces(){
 bindPieces();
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
   if(liquid(p.k)&&p.wear<.98)dropArt(p,p.x,p.y,r*.79,playPlan.taste,p.turn,1,.17+p.wear);
   continue
  }
  const k=4*(floor(p.y)*W+floor(p.x));
  if(buf[k+3]<40)continue;
  c.save();c.globalAlpha=p.k===3?.9-.42*p.b.work:1;
  dropArt(p,p.x,p.y,r*(1-p.b.work*.12),playPlan.taste,liquid(p.k)?0:p.turn,min(.9,p.pressure));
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
 const t=since,open=clamp((t-.59)/.46),z=1-(1-open)**3;
 const exit=clamp((t-1.07)/.48),leave=exit*exit*(3-2*exit),size=clamp(t/.26);
 const light=clamp((t-.55)*4),zoom=clamp((t-1.39)/.39);
 const pop=clamp((t-.63)/.53),ease=1-(1-pop)**3;
 const poly=(arr,col,line)=>path(()=>{c.moveTo(...arr[0]);for(let k=1;k<arr.length;k++)c.lineTo(...arr[k]);c.closePath()},col,line,1.3);
 c.save();
 c.fillStyle=gradient(c.createRadialGradient(0,0,15,0,0,450),['#fff4ce','#e5deff','#b9bcf8']);
 c.fillRect(-width/scale,-height/scale,width*2/scale,height*2/scale);
 c.save();c.globalAlpha=light*(1-leave)*.44;c.rotate(t*.22);
 for(let j=0;j<17;j++){c.rotate(T/17);poly([[-2,28],[2,28],[51,450],[-34,450]],'#ffffff')}
 c.restore();
 txt(t<.64?'会是哪一只？':toys[reveal].name,0,-229,24,ink);
 c.save();c.translate(0,12+240*leave);c.globalAlpha=1-leave;
 c.scale(.72+.28*size,.72+.28*size);
 c.rotate((1-z)*.071*sin(t*37));
 oval(4,134,119,16,0,'#4124821e');
 const plane=[[-106,-49],[-50,-81],[111,-62],[55,-28]];
 poly(plane,'#302064','#ffffff9a');
 if(open){
  c.save();c.rotate(z*.86);c.translate(65*z,-286*z);c.globalAlpha=(1-open)**2;
 }
 poly([[-114,-76],[-53,-112],[120,-90],[58,-53]],lin(-112,59,'#d5caff','#aa92ff'),'#fff9');
 poly([[-114,-76],[58,-53],[58,-14],[-114,-36]],lin(-71,48,'#947afa','#6046ce'),'#fff9');
 poly([[58,-53],[120,-90],[120,-51],[58,-14]],'#4b31b5','#fff9');
 poly([[-55,-68],[-16,-63],[46,-99],[9,-104]],lime);
 if(open)c.restore();
 c.restore();
 if(pop){
  c.save();c.translate(0,21-85*ease+zoom*(cy-H/2+64));c.rotate(-.27*(1-ease));c.globalAlpha=ease;
  const w=mix(min(212,219*toys[reveal].w/toys[reveal].h),toys[reveal].w*D/384,zoom);
  shadowed(25,12,'#442f7c26',()=>thumbnail(reveal,0,0,w*ease));c.restore()
 }
 c.save();c.translate(0,12+240*leave);c.globalAlpha=1-leave;
 c.scale(.72+.28*size,.72+.28*size);c.rotate((1-z)*.071*sin(t*37));
 poly([[-106,-39],[55,-19],[55,123],[-106,101]],lin(-34,149,'#7050fb','#9575ff','#6648da'),'#ffffff94');
 poly([[55,-19],[111,-53],[111,80],[55,123]],lin(-52,172,'#4931aa','#5943c5'),'#ffffff83');
 c.save();c.translate(-26,33);c.rotate(.13);
 disk(0,0,37,lime,'#fff',3);txt('?',0,1,50,ink);txt('NIE  NIE',0,56,15,'#fff');c.restore();
 for(let j=0;j<3;j++)mascot(83,-10+j*37,11);
 c.restore();
 if(open)for(let j=0;j<39;j++){
  const a=j*2.399,s=(t-.59),x=sin(a)*(55+240*s),y=-42-(208+160*cos(a))*s+302*s*s;
  c.save();c.translate(x,y);c.rotate(a+s*7);c.globalAlpha=clamp(1.12-s);box(-3,-6,6,12,2,[lime,'#f49daa','#725aea','#ffc44a','#fff'][j%5]);c.restore()
 }
 c.restore()
}

const challenges=['只留一颗','十字折糖','赶气碎冰','一对笑窝','四角开花','果酱漩涡'];
const missionKey='knead-craft-goals-v1';
let mission=-1,earned=0;
try{earned=Number(native?tt.getStorageSync(missionKey):localStorage.getItem(missionKey))||0}catch(e){}
function beginChallenge(n){
 bag=n===2;backdrop=null;
 applyPlan(standard(toyOrder[n]),'小挑战');mission=n;
}
function markPass(){
 if(craft.complete)return;
 craft.complete=true;earned|=1<<mission;
 try{if(native)tt.setStorageSync(missionKey,earned);else localStorage.setItem(missionKey,earned)}catch(e){}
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
