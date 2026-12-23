// Kontrollerar att byborna är rätt storlek mot husen: de ska rymmas i dörrarna och vara lägre än hästarna.
// Kör: THREE_DIR=... node tests/people-scale-check.js   (kräver Playwright, se building-scale-check.js)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const SRC = path.resolve(process.env.INDEX_HTML || path.join(__dirname, '..', 'index.html'));
const THREE_DIR = process.env.THREE_DIR || '';
const SHEDS = ['orchard', 'pasture']; // små redskapsbodar, ingen går in där
const SLACK = 0.02; // håret får nudda karmen

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => { console.log('PAGEERROR', e.message); process.exitCode = 1; });
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(SRC).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelector('#startNewBtn').click(); });
    const { folk, horse, doors } = await page.evaluate(sheds => {
      const top = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).max.y; };
      villagers.length = 0;
      const resident = { ...newResident(), gx: 5, gy: 5, phase: 0, color: '#38bdf8', kind: 4, mode: 'home', walking: false, hidden: false };
      villagers.push(resident);
      View3D.render(0.05);
      const rec = people.get(resident);
      const folk = top(rec.head) - rec.g.position.y;
      const doors = [];
      for (const type of Object.keys(BUILD_DEFS)) {
        if (!MODELS[type] || !BUILD_LOOK[type] || sheds.includes(type)) continue;
        for (let variant = 0; variant < 4; variant++) {
          const draft = new THREE.Group();
          MODELS[type](draft, { smoke: [], flames: [] }, 0, variant);
          draft.updateMatrixWorld(true);
          const { fit } = buildingTemplate(type, 0, variant);
          draft.traverse(o => {
            const e = o.matrixWorld.elements;
            if (o.userData.doorHeight && e[13] < 0.1) doors.push({ type, variant, h: o.userData.doorHeight * Math.hypot(e[4], e[5], e[6]) * fit.y });
          });
        }
      }
      return { folk, horse: top(makeHorse(0).g), doors };
    }, SHEDS);
    const low = doors.filter(d => d.h < folk - SLACK);
    for (const d of low) console.log(`FAIL ${d.type} version ${d.variant}: dörren är ${d.h.toFixed(3)}, bybon ${folk.toFixed(3)}`);
    if (!(horse > folk * 1.3)) { console.log(`FAIL hästen är ${horse.toFixed(3)}, bybon ${folk.toFixed(3)}`); process.exitCode = 1; }
    if (low.length || !doors.length) process.exitCode = 1;
    console.log(`Bybo ${folk.toFixed(3)}, häst ${horse.toFixed(3)}, ${doors.length} dörrar från ${Math.min(...doors.map(d => d.h)).toFixed(3)}: ${process.exitCode ? 'fel' : 'allt stämmer'}`);
  } finally {
    await browser.close();
  }
})();
