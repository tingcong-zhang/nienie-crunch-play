const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
const src=['core','ui','materials','progress','main','runtime'].map(n=>fs.readFileSync('source/'+n+'.js','utf8')).join('\n');
new vm.Script(src);
const forbidden=/\.clip\s*\(|createDynamicsCompressor|createBiquadFilter|decodeAudioData|createBufferSource|localStorage|\btt\.|createObjectURL|FileReader|input type|clipboard|recipePanel|keydown|keyup|contenteditable|getUserMedia|chooseImage|chooseVideo|textarea|\.download\b|\.share\b|照片|自制|涂鸦|画笔|编辑器|自定义|上传|相册|麦克风|导入|导出|\.toDataURL\(/i;
assert(!forbidden.test(src),'Unexpected capability: '+src.match(forbidden));
const html='<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="openplay-orientation" content="portrait"><title>捏捏治愈屋</title><style>html,body{width:100%;height:100%;overflow:hidden;margin:0;background:#f4f3fa}canvas{display:block;width:100%;height:100%;touch-action:none;user-select:none}</style></head><body><canvas id="game" aria-label="捏捏治愈屋"></canvas>';
assert(!/placePart|canvasPen|addPiece\(|movePhoto|window\.open|showShare|shareAppMessage/.test(src));
const entry='const ready = dy.deferFeedReady();';
assert(src.includes(entry)&&src.match(/\bready\(\);/g)?.length===1,'Missing or duplicate first-frame notification');
fs.writeFileSync('app/index.html',html.replace('</head>','<script src="douyin-interact-bridge-sdk.js"></script></head>')+'<script type="module" src="engine.js"></script></body></html>');
fs.writeFileSync('app/engine.js',src);
fs.writeFileSync('app/openplay.json',JSON.stringify({orientation:'portrait',feedOrientation:'portrait',customDetailEntryButton:true,assetPackages:{'feed-ext':['sfx/*.mp3'],detail:['art/*.webp']},feedEnhancements:[]},null,2));
const files=fs.readdirSync('app/sfx');assert.equal(files.length,57);
const bank={};for(const f of files)bank[f.slice(0,-4)]='data:audio/mpeg;base64,'+fs.readFileSync('app/sfx/'+f).toString('base64');
let local=src.replace(entry,"const ready = () => {};").replace("'sfx/'+key+'.mp3'","localBank[key]");
for(const f of fs.readdirSync('app/art'))local=local.replace("'art/"+f+"'","'data:image/webp;base64,"+fs.readFileSync('app/art/'+f).toString('base64')+"'");
if(!process.argv.includes('--app-only'))fs.writeFileSync('捏捏治愈屋-随机加料试玩.html',html+'<script>(function(){const localBank='+JSON.stringify(bank)+';\n'+local+'\n})();</script></body></html>');
console.log('JS bytes',Buffer.byteLength(src),'MP3',files.length,'app bytes',fs.readdirSync('app',{recursive:true}).map(f=>fs.statSync('app/'+f)).reduce((n,r)=>n+(r.isFile()?r.size:0),0));
const crypto=require('node:crypto');
const manifest=['index.html','openplay.json','engine.js',...fs.readdirSync('app/art').map(f=>'art/'+f),...files.map(f=>'sfx/'+f)].map(f=>{
 const path='app/'+f;return {path,sha256:crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')}
});
fs.writeFileSync('tools/manifest.json',JSON.stringify(manifest,null,2));
