// node stills.js <address of this site> <img folder> [new | midjourney | dusk | pine]     saves still-night, still-morning and still-drive.webp
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const [site, out, look = 'new'] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 2944, height: 1080 } });
  p.on('pageerror', e => console.log(e.message));
  await p.goto(new URL('source/stills.html', site).href);
  for (const [name, url] of Object.entries(await p.evaluate(l => window.stills(l), look))) { if (look === 'midjourney' && name !== 'still-night') continue; /* so far only the opening is its own */ fs.writeFileSync(path.join(out, look === 'pine' ? '' : look, name + '.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log(name); }
  await b.close();
})();
