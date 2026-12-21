/* Renders the scenes in scenes.js (and services.js) to ../assets/img. Usage: node render.js [scene ...] */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, '..', 'assets', 'img');
const QUALITY = { moon: 0.9 };

(async () => {
  const only = process.argv.slice(2);
  const browser = await chromium.launch();
  const open = async () => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
    for (const file of ['scenes.js', 'services.js']) {
      const src = path.join(__dirname, file);
      if (fs.existsSync(src)) await page.addScriptTag({ path: src });
    }
    return page;
  };
  const first = await open();
  const names = (await first.evaluate(() => Object.keys(kmArt.scenes))).filter((n) => !only.length || only.includes(n));
  await first.close();
  fs.mkdirSync(OUT, { recursive: true });
  const queue = [...names];
  const worker = async () => {
    const page = await open();
    for (let name; (name = queue.shift());) {
      const data = await page.evaluate(([n, q]) => kmArt.scenes[n]().toDataURL('image/webp', q), [name, QUALITY[name] || 0.84]);
      const file = path.join(OUT, `${name}.webp`);
      fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
      console.log(name, Math.round(fs.statSync(file).size / 1024) + ' KB');
    }
    await page.close();
  };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
})();
