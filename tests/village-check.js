// Kontrollerar kyrkan, hamnen, väderkvarnen och smedjan i js/view3d/village.js.
// Kör: node tests/village-check.js   (sätt THREE_DIR till en lokal three@0.160.0 om CDN:en inte nås)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const THREE_DIR = process.env.THREE_DIR || '';

let failures = 0;
const check = (name, ok, info) => { if (!ok) failures++; console.log(`${ok ? 'ok  ' : 'FEL '} ${name}${info ? ` (${info})` : ''}`); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 500, height: 400 } });
    page.on('pageerror', e => check('inga fel på sidan', false, e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startNewBtn');
    const results = await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      const out = [];
      const most = { church: 9000, cathedral: 16000, harbor: 7500, mill: 3500, smithy: 3500 };
      for (const type of Object.keys(most)) {
        const g = makeBuilding(type);
        let n = 0;
        for (const m of g.children) n += m.geometry.attributes.position.count / 3;
        out.push([`${type} är inte för tung`, n <= most[type], n]);
        out.push([`${type} har en ingång mot gatan`, buildingTemplate(type, 0, 0).doors.some(d => d.dz === 1)]);
      }
      // Lasten ska hänga i kranens rep och aldrig gå ner i kajen eller upp i bommen, hur repet än svänger
      const harbor = makeBuilding('harbor');
      const part = kind => harbor.userData.anim.movers.find(m => m.kind === kind).mesh;
      const rope = part('rope'), load = part('load');
      let apart = 0, lowest = 9, highest = 0;
      for (let t = 0; t < 20; t += 0.1) {
        animateBuildings(harbor, t, 0.1);
        const a = rope.rotation.z, len = rope.scale.y;
        apart = Math.max(apart, Math.hypot(rope.position.x + Math.sin(a) * len - load.position.x, rope.position.y - Math.cos(a) * len - load.position.y));
        lowest = Math.min(lowest, load.position.y - 0.2);
        highest = Math.max(highest, load.position.y);
      }
      out.push(['lasten hänger i repet', apart < 0.01, apart.toFixed(3)]);
      out.push(['lasten går fri från kajen och bommen', lowest > 0.05 && highest < rope.position.y - 0.1, `${lowest.toFixed(2)}..${highest.toFixed(2)}`]);
      // Röken ska komma ur skorstenen även när smedjan är vriden
      const smithy = makeBuilding('smithy');
      smithy.rotation.y = Math.PI / 2;
      smithy.updateMatrixWorld(true);
      const smoke = smithy.userData.anim.smoke[0], at = sourceSpot(smithy, smoke);
      const real = new THREE.Vector3(smoke.x, smoke.y, smoke.z).applyMatrix4(smithy.matrixWorld);
      out.push(['röken följer med när smedjan vrids', Math.hypot(real.x - at.x, real.z - at.z) < 0.01]);
      return out;
    });
    for (const r of results) check(...r);
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} fel` : 'Allt stämmer');
  process.exit(failures ? 1 : 0);
})();
