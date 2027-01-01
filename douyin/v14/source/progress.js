// One archive per player. Never overwrite unreadable saves.
const progress=(()=>{
 let loaded=false,reading=false,writing=false,dirty=false,muteTouched=false;
 let nextRead=0,nextWrite=0,timer=0,again=0;

 function snapshot(){
  return JSON.stringify({version:1,muted:effects.muted,opened,earned,boxUnlocked,materialsUnlocked,partsUnlocked,boxRecipes,boxDraws,beadDraws})
 }
 function validRecipe(q,i){
  const valid=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  return q&&valid(i,0,20)&&q.i===i&&Array.isArray(q.layers)&&q.layers.length===3&&q.layers.every(x=>valid(x,0,9))&&
   valid(q.wall,0,2)&&valid(q.juice,0,2)&&valid(q.thread,0,2)&&valid(q.taste,0,3)&&
   Array.isArray(q.parts)&&q.parts.length<=24&&q.parts.every(x=>x&&valid(x.k,0,7)&&Number.isFinite(x.x)&&Math.abs(x.x)<=.5&&Number.isFinite(x.y)&&Math.abs(x.y)<=.5&&(x.paint==null||valid(x.paint,0,16777215)))&&
   (q.inks==null||Array.isArray(q.inks)&&q.inks.length===3&&q.inks.every(x=>x==null||valid(x,0,16777215)))
 }
 function parse(raw){
  const p=JSON.parse(raw);
  if(!p||p.version!==1||typeof p.muted!=='boolean'||!Number.isInteger(p.opened)||p.opened<0||p.opened>=2**27||
   !Number.isInteger(p.earned)||p.earned<0||p.earned>=64)throw Error('archive schema');
  const bits=(v,max)=>v===undefined||Number.isInteger(v)&&v>=0&&v<max;
  if(!bits(p.boxUnlocked,2**21)||!bits(p.materialsUnlocked,2**10)||!bits(p.partsUnlocked,2**8)||!bits(p.boxDraws,2**31)||!bits(p.beadDraws,2**31)||(p.beadDraws||0)>(p.boxDraws||0))throw Error('archive unlock schema');
  if(p.boxRecipes!==undefined){if(!p.boxRecipes||typeof p.boxRecipes!=='object'||Array.isArray(p.boxRecipes))throw Error('archive recipes schema');for(const [k,q] of Object.entries(p.boxRecipes)){if(!validRecipe(q,+k))throw Error('archive recipe schema')}}
  return p
 }
 function log(op,r){console.warn(op,r?.code||r?.message||'unavailable',r?.logid||'')}
 async function load(){
  if(!hosted||loaded||reading||typeof dy.loadArchive!=='function')return;
  if(Date.now()<nextRead){clearTimeout(again);again=setTimeout(load,nextRead-Date.now()+5);return}
  reading=true;nextRead=Date.now()+10000;
  try{
   const r=await dy.loadArchive();
   if(!r?.ok||typeof r.exist!=='boolean'){log('loadArchive',r);return}
   if(r.exist){
    const p=parse(r.data??r.archive??r.text??r.content??r.value);
    if(!muteTouched)effects.restore(p.muted);
    opened|=p.opened;earned|=p.earned;
    boxUnlocked|=p.boxUnlocked||0;materialsUnlocked|=p.materialsUnlocked||0;partsUnlocked|=p.partsUnlocked||0;
    const rawRecipes=p.boxRecipes||{},migrated=Object.fromEntries(Object.entries(rawRecipes).map(([i,q])=>[i,restoreOriginalRecipe(q)]));
    boxRecipes={...migrated,...boxRecipes};boxDraws=max(boxDraws,p.boxDraws||0);beadDraws=max(beadDraws,p.beadDraws||0);
    if(JSON.stringify(migrated)!==JSON.stringify(rawRecipes))dirty=true;
    if(!muteTouched&&opened===p.opened&&earned===p.earned&&boxUnlocked===(p.boxUnlocked||0)&&materialsUnlocked===(p.materialsUnlocked||starterMaterials)&&partsUnlocked===(p.partsUnlocked||starterParts)&&JSON.stringify(boxRecipes)===JSON.stringify(p.boxRecipes||{})&&boxDraws===(p.boxDraws||0)&&beadDraws===(p.beadDraws||0))dirty=false;
   }
   loaded=true;changed=true;schedule()
  }catch(e){log('loadArchive',e)}finally{reading=false}
 }
 function schedule(delay=600){
  if(!dirty||!loaded||writing)return;
  clearTimeout(timer);timer=setTimeout(flush,max(delay,nextWrite-Date.now()))
 }
 async function flush(){
  if(!dirty||!loaded||writing)return;
  if(Date.now()<nextWrite){schedule(0);return}
  const data=snapshot();if(data.length>25000)return;
  writing=true;dirty=false;nextWrite=Date.now()+10000;
  try{
   const r=await dy.saveArchive(data);
   if(!r?.ok){dirty=true;log('saveArchive',r)}
  }catch(e){dirty=true;log('saveArchive',e)}
  finally{writing=false;if(visible)schedule()}
 }
 return {load,flush,
  change(mute=false){
   if(mute)muteTouched=true;
   dirty=true;schedule();
   return loaded
  }}
})();
