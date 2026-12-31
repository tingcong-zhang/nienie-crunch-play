// 捏捏治愈屋 · 仅限个人游玩 · 禁止商用。许可范围见仓库根目录 LICENSE。
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8').replace(/\r/g, '');
const page = read('../studio/index.html');
const marker = '<script id="engine">';
const start = page.indexOf(marker);
const end = page.lastIndexOf('</script>');
const bank = page.match(/const tracks=(\{[^\n]*?\}),cache=\{\}/)?.[1];
const images = page.match(/'data:image\/(?:png|webp);base64,[a-zA-Z0-9+/=]+'/g);
const files = ['friends.png', 'naiwa1.webp', 'naiwa2.webp', 'naiwa3.webp', 'atlas.png'];
if (start < 0 || end < start || !bank || images?.length !== files.length) {
  throw new Error('缺少内嵌游戏资源，请保留同一版本的 studio/index.html');
}
const core = read('core.js').replace('/* RECIPE_CODEC */', () => read('codec.js'));
const additions = ['photo.js','paints.js','exchange.js'].map(read).join('\n');
let engine = [core, read('ui.js'), additions, read('main.js')].join('\n');
engine = engine.replace('/*EMBED_AUDIO*/{}', () => bank);
files.forEach((name, i) => {
  engine = engine.replace("'" + name + "'", () => images[i]);
});
const html = page.slice(0, start + marker.length) + engine + page.slice(end);
const out = path.join(__dirname, '..', 'studio-local.html');
fs.writeFileSync(out, html);
console.log(html === page ? '已生成与发布版一致的 studio-local.html' : '已生成 studio-local.html');
