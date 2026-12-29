// genera assets/3d/academy-loghi.json + .bin (i due loghi 3D dell'Academy gia' costruiti). Serve il server locale su 8767.
// uso: NODE_PATH=/tmp/fc5-pp/node_modules node tools/bake_academy.js
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
  const p = await b.newPage(); p.on('pageerror', e => console.error(e.message));
  await p.goto('http://127.0.0.1:8767/tools/bake-academy.html?r=' + Date.now());
  await p.waitForFunction(() => window.BAKED, { timeout: 60000 });
  const r = await p.evaluate(() => window.BAKED);
  const dir = path.join(__dirname, '..', 'assets', '3d');
  fs.writeFileSync(path.join(dir, 'academy-loghi.bin'), Buffer.from(r.b64, 'base64'));
  fs.writeFileSync(path.join(dir, 'academy-loghi.json'), JSON.stringify(r.header));
  console.log(JSON.stringify(r.header.logos.map(l => ({ id: l.id, h: l.height, parts: l.parts.map(x => x.mat + ':' + x.v + 'v/' + x.i / 3 + 't') }))));
  await b.close();
})();
