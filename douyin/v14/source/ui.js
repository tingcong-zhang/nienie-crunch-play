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
