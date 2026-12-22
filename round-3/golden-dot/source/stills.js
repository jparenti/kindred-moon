// node stills.js <address of this site> <img folder>     saves still-night, still-morning and still-drive.webp
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [site, out] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 2944, height: 1080 } });
  p.on('pageerror', e => console.log(e.message));
  await p.goto(new URL('source/stills.html', site).href);
  for (const [name, url] of Object.entries(await p.evaluate(() => window.stills))) { fs.writeFileSync(path.join(out, name + '.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log(name); }
  await b.close();
})();
