let give=null,giveBack='',dialogOpen=false,partNote='';
const packedGift='';
const shareLink=q=>studioURL+'#toy='+packet(q);
function showShare(q,origin=''){
 effects.stop();grips.clear();fingers=[];flash='';give=copyPlan(q);giveBack=origin;mode='send';changed=true
}
function importRecipe(input,keep=false){
 try{
  const q=unpackRecipe(input);painted(q);if(dialogOpen)closeDialog();
  applyPlan(q,'朋友');
  if(keep)archivePlan(q);else notify('收到一份捏捏，进「材质 DIY」可存配方');
  changed=true;return true
 }catch(e){
  if(dialogOpen){document.querySelector('#why').textContent='没有读到完整配方，请重新粘贴或导入文件';return false}
  notify('配方不完整，请换用配方文件');return false
 }
}
function receiveLink(){
 if(native)return;
 const token=location.hash.startsWith('#toy=')?location.hash.slice(5):packedGift;
 if(token)importRecipe(token)
}
function cherryShare(){
 sheet('分享捏捏');
 box(-162,-245,324,228,24,lin(-245,228,'#eae9fb','#fff2ec'));
 const q=give,a=toys[q.i];
 shadowed(12,10,'#40203c28',()=>displayToy(q,0,-131,min(225,201*a.w/a.h)));
 txt(a.name,0,11,19);
 txt(['薄壳','中厚壳','厚壳'][q.wall]+'  ·  '+q.parts.length+' 颗小料',0,38,13,subtle,false);
 for(let j=0;j<3;j++){const x=(j-1)*108;box(x-51,57,102,35,14,'white');disk(x-33,74,6,slotColor(q,j));txt(palette[q.layers[j]].name,x+9,74,13)}
 const big=q.i===21;
 txt(flash||'朋友打开就能捏，也可以保存后再创作',0,116,13,flash?purple:subtle,false);
 if(native){
  pill('copyCode',-162,141,324,46,'复制配方码',true,16);pill('copyLink',-162,198,324,43,'复制网页试玩链接');
 }else{
  pill('sendGift',-162,138,324,45,big?'分享照片玩具':'分享试玩链接',true,16);
  pill('copyLink',-162,193,157,39,'复制链接');pill('copyCode',5,193,157,39,'复制配方码');
  pill('recipeFile',-162,239,157,38,'存配方文件');pill('toyFile',5,239,157,38,'存可玩网页')
 }
 txt(big?'包含裁好的图片，长链接发不出时请发文件':'分享完整配方，从未捏过的状态开始',0,294,12,subtle,false)
}
function pickFile(accept,callback){
 const f=document.createElement('input');f.type='file';f.accept=accept;f.style.display='none';document.body.appendChild(f);
 f.onchange=()=>{const file=f.files?.[0];f.remove();if(file)callback(file)};
 f.oncancel=()=>f.remove();f.click()
}
function closeDialog(){
 const el=document.getElementById('recipePanel');if(el)el.remove();
 dialogOpen=false;changed=true
}
function openDialog(value=''){
 const copying=!!value;
 if(native){
  if(!tt.getClipboardData)return notify('当前环境不支持读取配方');
  tt.getClipboardData({success:e=>importRecipe(e.data||'',true),fail:()=>notify('请先复制完整配方码')});return
 }
 closeDialog();dialogOpen=true;
 const el=document.createElement('div');el.id='recipePanel';
 el.innerHTML='<section role="dialog" aria-modal="true" aria-label="配方"><h2>'+(copying?'复制给朋友':'导入配方')+'</h2><p>'+(copying?'长按下方文字，全选并复制。':'粘贴朋友的配方码、链接或选文件。导入后自动收藏。')+'</p><textarea aria-label="配方码或链接" placeholder="NN2-…" maxlength="98000" autocapitalize="off" spellcheck="false"></textarea><p id="why" role="status"></p><div><button id="cancelIO">取消</button><button id="fileIO">选文件</button><button id="acceptIO">'+(copying?'全选复制':'导入试玩')+'</button></div></section>';
 document.body.appendChild(el);const field=el.querySelector('textarea');field.value=value;field.readOnly=copying;
 el.querySelector('#cancelIO').onclick=closeDialog;
 el.querySelector('#fileIO').hidden=copying;
 el.querySelector('#fileIO').onclick=()=>pickFile('.json,.txt,.nie,application/json,text/plain',f=>{
  const why=el.querySelector('#why');if(f.size>98000){why.textContent='配方文件过大，请选择导出的 JSON 文件';return}
  const r=new FileReader();r.onload=()=>importRecipe(r.result,true);r.onerror=()=>why.textContent='文件读取失败';r.readAsText(f)
 });
 el.querySelector('#acceptIO').onclick=()=>{
  if(!copying)return importRecipe(field.value,true);
  field.select();field.setSelectionRange(0,field.value.length);
  try{if(document.execCommand('copy')){closeDialog();notify('已复制');return}}catch(e){}
  el.querySelector('#why').textContent='文字已选中，请手动复制'
 };
 if(copying){field.focus();field.select()}el.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();closeDialog()}}
}
function copyText(text){
 const ok=()=>notify('复制好了，发给朋友就能用');
 if(native){if(tt.setClipboardData)tt.setClipboardData({data:text,success:ok,fail:()=>notify('复制失败，请再试一次')});else notify('当前环境不支持复制');return}
 try{if(navigator.clipboard?.writeText){navigator.clipboard.writeText(text).then(ok,()=>openDialog(text));return}}catch(e){}
 openDialog(text)
}
function saveGift(file){
 const a=document.createElement('a'),url=URL.createObjectURL(file);a.download=file.name;a.href=url;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),45000);notify('文件已生成，可从下载中分享')
}
function recipeFile(){
 return new File([JSON.stringify({recipe:packet(give)})],'捏捏配方-'+toys[give.i].name+'.json',{type:'application/json'})
}
function playableFile(){
 const script=document.getElementById('engine').textContent.replace(/const packedGift='[^']*';/,"const packedGift='"+packet(give)+"';");
 const header=['meta[charset]','meta[name="viewport"]','title','meta[http-equiv="Content-Security-Policy"]','style#theme'].map(k=>document.head.querySelector(k)?.outerHTML||'').join('');
 const doc='<!doctype html><html lang="zh-CN"><head>'+header+'</head><body><canvas aria-label="捏捏治愈屋"></canvas><script id="engine">'+script+'<'+ '/script></body></html>';
 return new File([doc],'捏捏玩具-'+toys[give.i].name+'.html',{type:'text/html'})
}
function sharingAction(name){
 if(name==='copyLink')return copyText(shareLink(give));
 if(name==='copyCode')return copyText(packet(give));
 if(name==='recipeFile')return saveGift(recipeFile());
 if(name==='toyFile')return saveGift(playableFile());
 const link=shareLink(give),title='一起捏 · '+toys[give.i].name;
 const long=link.length>3500;
 if(navigator.share){
  try{
   const gift=long?recipeFile():null;
   const sendFile=gift&&navigator.canShare?.({files:[gift]});
   const options=sendFile?{title,text:'打开捏捏治愈屋，在图鉴的配方页导入附件。'+studioURL,files:[gift]}:{title,url:link};
   if(!navigator.canShare||navigator.canShare(options)){
    navigator.share(options).catch(e=>{if(e.name!=='AbortError')openDialog(link)});return
   }
  }catch(e){}
 }
 if(long){saveGift(recipeFile());notify('把文件发给朋友，在图鉴里导入')}
 else copyText(link)
}

