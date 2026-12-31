// The portable recipe contains only slots, pigments, placements and a small raster.
const studioURL='https://tingcong-zhang.github.io/nienie-crunch-play/studio/';
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const photoSide=224,photoSize=photoSide*photoSide;
const hexPaint=v=>'#'+v.toString(16).padStart(6,'0');
const channels=v=>[v>>>16,(v>>>8)&255,v&255];
const asColor=a=>(clamp(Math.round(a[0]),0,255)<<16)|(clamp(Math.round(a[1]),0,255)<<8)|clamp(Math.round(a[2]),0,255);
const paintOK=v=>Number.isInteger(v)&&v>=0&&v<=16777215;
function encode64(data){
 let out='',bits=0,v=0;
 for(const x of data){v=(v<<8)|x;bits+=8;while(bits>=6){bits-=6;out+=alphabet[(v>>>bits)&63]}}
 return bits?out+alphabet[(v<<(6-bits))&63]:out
}
function unpack64(s){
 if(typeof s!=='string'||s.length>88000||s.length%4===1||/[^a-zA-Z0-9_-]/.test(s))throw Error('code');
 let bits=0,v=0,out=[];
 for(const ch of s){v=(v<<6)|alphabet.indexOf(ch);bits+=6;if(bits>=8){bits-=8;out.push((v>>>bits)&255)}}
 return out
}
function checksum(a){
 let v=17;for(const x of a)v=(v*251+x)%65521;return v
}
function packet(q){
 const a=[2,q.i,...q.layers,q.wall,q.thread,q.juice,q.taste,Number(!!q.coreFlow),q.parts.length];
 function paint(v){if(!paintOK(v))a.push(0);else a.push(1,...channels(v))}
 for(let i=0;i<3;i++)paint(q.inks?.[i]);
 for(const p of q.parts){a.push(p.k);for(const n of [p.x,p.y]){const r=Math.round((n+.5)*65535);a.push(r>>8,r&255)}paint(p.paint)}
 if(q.i===21)for(const b of unpack64(q.pic))a.push(b);
 const sum=checksum(a);a.push(sum>>8,sum&255);
 return 'NN2-'+encode64(a)
}
function unpackRecipe(input){
 let s=String(input).trim();if(s.length>98000)throw Error('size');
 if(s.startsWith('{'))s=JSON.parse(s).recipe;
 if(typeof s!=='string')throw Error('recipe');
 const m=s.match(/NN2-([a-zA-Z0-9_-]+)/);if(!m)throw Error('code');
 const data=unpack64(m[1]),lo=data.pop(),hi=data.pop();
 if(lo+256*hi!==checksum(data))throw Error('truncated');
 let n=0;const take=()=>{if(n>=data.length)throw Error('end');return data[n++]};
 function paint(){const flag=take();if(flag>1)throw Error('color');return flag?(take()<<16)+(take()<<8)+take():null}
 if(take()!==2)throw Error('version');
 const q={i:take(),layers:[take(),take(),take()],wall:take(),thread:take(),juice:take(),taste:take(),coreFlow:!!take(),parts:[]};
 const count=take();if(count>24)throw Error('parts');q.inks=[paint(),paint(),paint()];
 const pos=()=>(take()*256+take())/65535-.5;
 for(let i=0;i<count;i++)q.parts.push({k:take(),x:pos(),y:pos(),paint:paint()});
 if(q.i===21){q.pic=encode64(data.slice(n));unpackImage(q.pic);n=data.length}
 if(n!==data.length||!valid(q))throw Error('invalid');
 return q
}
// Local 255-colour median-cut texture with a transparent palette index. Run packets are bounded.
function packImage(d){
 const hist=new Map(),index=new Uint32Array(photoSize);
 for(let n=0;n<photoSize;n++){
  const o=n*4;if(d[o+3]<112)continue;
  const key=1+((d[o]>>2)<<12)+((d[o+1]>>2)<<6)+(d[o+2]>>2);index[n]=key;
  let a=hist.get(key);if(!a){a=[0,0,0,0,key];hist.set(key,a)}
  for(let j=0;j<3;j++)a[j]+=d[o+j];a[3]++
 }
 const pixels=[...hist.values()];if(!pixels.length)throw Error('empty');
 for(const p of pixels)for(let j=0;j<3;j++)p[j]/=p[3];
 function boxOf(arr){
  const lo=[256,256,256],hi=[-1,-1,-1];let pop=0;
  for(const p of arr){pop+=p[3];for(let i=0;i<3;i++){lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i])}}
  const range=hi.map((v,i)=>v-lo[i]),size=max(...range);
  return {arr,pop,axis:range.indexOf(size),score:size*sqrt(pop)}
 }
 const list=[boxOf(pixels)];
 while(list.length<255&&list.length<pixels.length){
  list.sort((a,b)=>b.score-a.score);const {arr,pop,axis}=list.shift();arr.sort((a,b)=>a[axis]-b[axis]);
  let pos=0,sum=0;while(pos<arr.length-1&&sum<pop*.5)sum+=arr[pos++][3];
  list.push(boxOf(arr.slice(0,pos)),boxOf(arr.slice(pos)))
 }
 const bytes=[list.length],lut=new Uint8Array(262145);
 list.forEach(({arr,pop},i)=>{
  const col=[0,0,0];for(const p of arr){lut[p[4]]=i+1;for(let j=0;j<3;j++)col[j]+=p[j]*p[3]}
  bytes.push(...col.map(v=>Math.round(v/pop)))
 });
 const id=index.map(k=>lut[k]);
 let raw=[];function flush(){if(raw.length)bytes.push(raw.length-1,...raw);raw=[]}
 for(let i=0;i<photoSize;){
  let len=1;while(len<130&&i+len<photoSize&&id[i+len]===id[i])len++;
  if(len>=3){flush();bytes.push(128+len-3,id[i]);i+=len}
  else{raw.push(id[i++]);if(raw.length===128)flush()}
 }
 flush();let s=encode64(bytes);unpackImage(s);return s
}
function unpackImage(s){
 const bytes=unpack64(s),count=bytes[0],idx=new Uint8Array(photoSize);
 let n=1+count*3,at=0,inside=0;
 if(!count)throw Error('empty');
 while(n<bytes.length){
  const head=bytes[n++],run=head>=128,len=run?head-125:head+1;
  if(at+len>photoSize||n+(run?1:len)>bytes.length)throw Error('dimensions');
  for(let a=0;a<len;a++){
   const v=bytes[run?n:n++];if(v>count)throw Error('palette');if(v)inside++;
   idx[at++]=v
  }
  if(run)n++
 }
 if(at!==photoSize||inside<photoSize*.045)throw Error('size');
 let sampled=0;
 for(let y=5;y<photoSide-4;y+=9)for(let x=5;x<photoSide-4;x+=9)if(idx[x+y*photoSide])sampled++;
 if(sampled<5)throw Error('thin');
 return {idx,bytes}
}
