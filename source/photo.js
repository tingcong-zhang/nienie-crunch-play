let crop=null,gesture=null;
const images=new Map(),lookCache=new Map();
function memo(cache,key,build,limit=16){
 if(!cache.has(key)){if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,build())}
 return cache.get(key)
}
function texture(pic,wall){
 return memo(images,pic+'|'+wall,()=>{
  const {idx,bytes}=unpackImage(pic),n=photoSide,surf=off(n),ctx=surf.getContext('2d'),img=ctx.createImageData(n,n),d=img.data;
  const dist=new Float32Array(photoSize);
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
   const k=y*n+x;if(idx[k])dist[k]=min(1+min(dist[k-1],dist[k-n]),1.414+min(dist[k-n-1],dist[k-n+1]))
  }
  for(let y=n-2;y>=1;y--)for(let x=n-2;x>=1;x--){
   const k=y*n+x;dist[k]=min(dist[k],1+min(dist[k+1],dist[k+n]),1.414+min(dist[k+n-1],dist[k+n+1]))
  }
  const bevel=[7,13,22][wall],lift=[.58,.84,1.08][wall];
  // Average neighbouring slopes over a shallow radius to avoid ridges at contour bisectors.
  const tmp=new Float32Array(photoSize);
  for(const radius of [2,3,wall+2]){
   const span=2*radius+1;
   for(let y=0;y<n;y++){
    let t=0;for(let x=-radius;x<n;x++){
     if(x+radius<n)t+=dist[y*n+x+radius];
     if(x>radius)t-=dist[y*n+x-radius-1];
     if(x>=0)tmp[y*n+x]=t/span
    }
   }
   for(let x=0;x<n;x++){
    let t=0;for(let y=-radius;y<n;y++){
     if(y+radius<n)t+=tmp[(y+radius)*n+x];
     if(y>radius)t-=tmp[(y-radius-1)*n+x];
     if(y>=0)dist[y*n+x]=t/span
    }
   }
  }
  for(let i=0;i<photoSize;i++)dist[i]=lift*bevel*(1-exp(-dist[i]/bevel));
  for(let i=0;i<photoSize;i++){
   if(!idx[i])continue;
   const x=i%n,y=floor(i/n),a=1+(idx[i]-1)*3;
   const dx=((dist[i+1]||0)-(dist[i-1]||0))*.48+.0014*(n/2-x),dy=((dist[i+n]||0)-(dist[i-n]||0))*.48+.0017*(n/2-y);
   const z=1/sqrt(1+dx*dx+dy*dy),light=.34+.66*z+.27*dx*z+.31*dy*z;
   const glint=36*exp(-21*((dx-.31)**2+(dy-.41)**2))+6*exp(-((x-83)**2+(y-43)**2)/3600);
   for(let ch=0;ch<3;ch++)d[i*4+ch]=bytes[a+ch]*light+glint;
   d[4*i+3]=255
  }
  ctx.putImageData(img,0,0);return surf
 })
}
function paintAt(q,j){return paintOK(q.inks?.[j])?channels(q.inks[j]):null}
function slotColor(q,j){return paintOK(q.inks?.[j])?hexPaint(q.inks[j]):palette[q.layers[j]].hex}
function painted(q){
 const dye=paintAt(q,0),theme=q.layers[0],custom=q.i===21;
 const key=[q.i,q.pic||'',q.wall,theme,q.inks?.[0]].join('|');
 return memo(lookCache,key,()=>{
  const n=360,canvas=off(n),ctx=canvas.getContext('2d');
  if(custom)ctx.drawImage(texture(q.pic,q.wall),0,0,n,n);else toyImage(ctx,q.i,0,0,n,n);
  if(dye||theme!==recipes[q.i][0]){
   const frame=ctx.getImageData(0,0,n,n),d=frame.data,tone=dye||palette[theme].rgb,weight=dye?.82:.18;
   let sum=0,num=0;
   for(let i=0;i<d.length;i+=4)if(d[i+3]>85){sum+=d[i]*.29+d[i+1]*.56+d[i+2]*.15;num++}
   const avg=clamp(sum/max(1,num),52,228);
   for(let i=0;i<d.length;i+=4)if(d[i+3]){
    const l=d[i]*.29+d[i+1]*.56+d[i+2]*.15,sat=max(d[i],d[i+1],d[i+2])-min(d[i],d[i+1],d[i+2]);
    const highlight=clamp((l-avg)/(261-avg))**1.7*(1-.003*sat);
    for(let j=0;j<3;j++){
     const target=mix(tone[j]*clamp(l/avg,0,1.02),255,highlight);
     d[i+j]=mix(d[i+j],target,weight)
    }
   }
   ctx.putImageData(frame,0,0)
  }
  return canvas
 })
}
function displayToy(q,x,y,w,withParts=true){
 const a=toys[q.i],h=w*a.h/a.w;c.drawImage(painted(q),x-w/2,y-h/2,w,h);
 if(withParts)for(const p of q.parts)dropArt(p,x+w*p.x,y+h*p.y,max(1,(p.k===3?6:15)*w/(a.w*1.28)),q.taste,p.k*.35)
}
function checkPicture(pic){try{unpackImage(pic);return true}catch(e){return false}}
function findMask(maskPlan){
 let a=stencils[21];if(a&&a.src===maskPlan.pic)return a.buf;
 const buf=off(112),ctx=buf.getContext('2d');ctx.drawImage(texture(maskPlan.pic,1),0,0,112,112);
 const data=ctx.getImageData(0,0,112,112).data;stencils[21]={src:maskPlan.pic,buf:data};return data
}
function loadPhoto(src,cleanup=()=>{}){
 const im=native?tt.createImage():new Image();
 im.onerror=()=>{cleanup();notify('图片读取失败，试试 PNG 或 JPG')};
 im.onload=()=>{
  try{
   const w=im.width,h=im.height,r=min(1,1120/max(w,h));if(!w||!h||w*h>64000000)throw Error('size');
   const orig=off(max(1,Math.round(w*r)),max(1,Math.round(h*r)));
   orig.getContext('2d').drawImage(im,0,0,orig.width,orig.height);
   crop={orig,x:0,y:0,zoom:1,angle:0,cut:0,preview:null};mode='crop';flash='';rebuildCrop();changed=true
  }catch(e){crop=null;mode='shapes';notify('无法处理，请换一张小一些的照片')}finally{cleanup()}
 };im.src=src
}
function choosePhoto(){
 if(native){
  if(!tt.chooseImage)return notify('当前环境无法打开相册');
  tt.chooseImage({count:1,sourceType:['album'],success:r=>{if(r.tempFilePaths?.[0])loadPhoto(r.tempFilePaths[0])},fail:()=>notify('没有选择图片')});return
 }
 pickFile('image/png,image/jpeg,image/webp',f=>{
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>24000000)return notify('请选择 24 MB 以内的 PNG、JPG、WebP');
  const url=URL.createObjectURL(f);loadPhoto(url,()=>URL.revokeObjectURL(url))
 })
}
function eraseSurround(d,n){
 const starts=[],samples=[];
 for(let i=0;i<n;i++)for(const k of [i,n*(n-1)+i,n*i,n*i+n-1])if(d[4*k+3]>100){starts.push(k);samples.push([d[4*k],d[4*k+1],d[4*k+2]])}
 if(starts.length<2.3*n)return;
 const med=[0,1,2].map(j=>samples.map(a=>a[j]).sort((a,b)=>a-b)[floor(samples.length/2)]);
 const seen=new Uint8Array(n*n);
 let count=0;while(starts.length){
  const k=starts.pop(),t=k*4;
  if(k<0||k>=seen.length||seen[k])continue;seen[k]=1;
  if(abs(d[t]-med[0])+abs(d[t+1]-med[1])+abs(d[t+2]-med[2])>92)continue;
  seen[k]=2;count++;starts.push(k+n,k-n);if(k%n)starts.push(k-1);if(k%n<n-1)starts.push(k+1)
 }
 if(count>n*n*.91||count<n*n*.07)return;
 for(let i=0;i<seen.length;i++)if(seen[i]===2)d[i*4+3]=0
}
function rebuildCrop(){
 const {orig,zoom,x,y,angle,cut}=crop,n=photoSide,g=off(n),ctx=g.getContext('2d'),w=orig.width,h=orig.height;
 const r=(n-8)*zoom/(cut===1||cut===2?min(w,h):max(w,h));
 ctx.save();ctx.translate(n/2+x,n/2+y);ctx.rotate(angle*PI*.5);ctx.drawImage(orig,-w*r/2,-h*r/2,w*r,h*r);ctx.restore();
 const frame=ctx.getImageData(0,0,n,n),d=frame.data;
 if(cut===0){
  // Sample the actual image border before removing the outer padding.
  let x0=n,y0=n,x1=-1,y1=-1;
  for(let k=0;k<n*n;k++)if(d[k*4+3]>130){const u=k%n,v=floor(k/n);x0=min(u,x0);x1=max(u,x1);y0=min(v,y0);y1=max(v,y1)}
  if(x1>x0&&y1>y0){
   const sub=off(n),sc=sub.getContext('2d');sc.drawImage(g,x0,y0,x1-x0+1,y1-y0+1,0,0,n,n);
   const temp=sc.getImageData(0,0,n,n);eraseSurround(temp.data,n);sc.putImageData(temp,0,0);
   ctx.clearRect(0,0,n,n);ctx.drawImage(sub,x0,y0,x1-x0+1,y1-y0+1);d.set(ctx.getImageData(0,0,n,n).data)
  }
 }
 let count=0;
 for(let k=0;k<n*n;k++){
  const u=abs(k%n-n/2+.5),v=abs(floor(k/n)-n/2+.5),dx=max(0,u-76),dy=max(0,v-76);
  if(max(u,v)>108||cut===1&&hypot(u,v)>107||cut!==1&&cut!==3&&dx*dx+dy*dy>1024)d[4*k+3]=0;
  if(d[k*4+3]>111)count++
 }
 ctx.putImageData(frame,0,0);crop.preview=g;crop.data=d;crop.good=count>n*n*.046;changed=true
}
function photoEditor(){
 sheet('照片造型');
 box(-162,-245,324,285,23,lin(-245,280,'#e8e8f7','#f1eefb'));
 c.save();box(-134,-236,268,268,18,'#ffffffaf');
 c.drawImage(crop.preview,-134,-236,268,268);c.restore();target('movePhoto',-160,-245,320,284);
 txt('拖动图片调整位置',0,62,13,subtle,false);
 segment(['mask0','mask1','mask2','mask3'],['去底色','圆形','圆角','原图'],81,-162,324,crop.cut);
 pill('smaller',-162,137,65,39,'缩小');pill('larger',-90,137,65,39,'放大');pill('turn',-18,137,69,39,'旋转');pill('choosePic',58,137,104,39,'换一张');
 txt(flash||(!crop.good?'主体太小，试试放大或切换轮廓':'纯色背景可去底，透明图片保留轮廓'),0,205,13,subtle,false);
 txt('只在本机处理，分享会包含预览里的图案',0,231,12,subtle,false);
 pill('close',-162,255,87,43,'取消');pill('usePhoto',-65,255,227,43,'用这个造型做捏捏',true,15)
}
function photoAct(name){
 if(name==='usePhoto'){
  if(!crop.good)return notify('请先把图片主体放在框内');
  try{
   const pic=packImage(crop.data);
   if(JSON.stringify(editor.parts)===JSON.stringify(standard(editor.i).parts))editor.parts=[];
   editor.pic=pic;changeShape(21);crop=null;tab=0;slot=0;notify('造型已做好，在「调手感」里改厚度')
  }catch(e){notify('主体太小，请放大再试')}return
 }
 if(name.startsWith('mask'))crop.cut=+name.slice(4);
 if(name==='turn')crop.angle++;
 if(name==='smaller'||name==='larger')crop.zoom=clamp(crop.zoom*(name==='larger'?1.15:1/1.15),.36,3.8);
 rebuildCrop()
}
