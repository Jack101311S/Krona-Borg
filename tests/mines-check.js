// Kontrollerar stenbrottet, kolmilan och järngruvan (js/view3d/mines.js) och att gruvorna vänder ryggen mot sitt berg.
// Kör: node tests/mines-check.js (kräver Playwright; sätt THREE_DIR som i building-scale-check.js)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const THREE_DIR = process.env.THREE_DIR || '';

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startNewBtn');
    const failures = await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      const out = [];
      const ok = (cond, msg) => { if (!cond) out.push(msg); };

      // Modellerna: inom rutan, med öppning framåt, lagom tunga, och de växer bara på höjden
      for (const type of ['quarry', 'charcoal', 'ironmine']) {
        const box = new THREE.Box3().setFromObject(makeBuilding(type));
        ok(Math.min(box.min.x, box.min.z) > -0.51 && Math.max(box.max.x, box.max.z) < 0.51, `${type} sticker ut över rutan`);
        const made = buildingTemplate(type, 0, 0);
        ok(made.doors.some(k => k.dz === 1), `${type} saknar väg in framifrån`);
        const n = made.still.attributes.position.count / 3;
        ok(n <= 3500, `${type} har ${n} trianglar`);
        ok(levelMulOf(type, 3) === 1 && levelRiseOf(type, 3) > 1, `${type} ska bara växa på höjden`);
        ok((made.smoke.length > 0) === (type === 'charcoal'), `${type}: bara kolmilan ska ryka`);
        ok(made.movers.filter(m => m.kind === 'load').length === (type === 'charcoal' ? 0 : 1), `${type}: lasten i kranen`);
      }

      // Ryggen mot berget
      state = createNewState();
      for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', building: null, chop: null, sprout: null });
      const C = 40;
      placeBuilding(C, C, 'castle');
      Object.assign(state, { wood: 9999, stone: 9999, gold: 9999 });
      const pick = (type, x, y) => { selectedBuildId = type; pendingBuildRot = 0; buildTurned = false; pickBuildTile(x, y); return pendingBuildRot; };
      for (const [type, rock, x] of [['quarry', 'mountain', C - 8], ['ironmine', 'ironhill', C + 8]]) {
        const y = C + 6;
        state.tiles[y][x].terrain = rock;
        ok(pick(type, x, y + 1) === 0, `${type} söder om berget`);
        ok(pick(type, x + 1, y) === 1, `${type} öster om berget`);
        ok(pick(type, x, y - 1) === 2, `${type} norr om berget`);
        ok(pick(type, x - 1, y) === 3, `${type} väster om berget`);
        // Berg på två sidor: då avgör vägen
        state.tiles[y + 1][x + 1].terrain = rock;
        state.tiles[y + 1][x - 1].building = { type: 'road', level: 1, hp: 60, maxHp: 60 };
        ok(pick(type, x, y + 1) === 3, `${type} med berg på två sidor ska vända sig mot vägen`);
        // Datorn bygger utan förhandsvisning
        pendingBuildRot = 0;
        buildTurned = false;
        placeBuilding(x, y + 1, type);
        ok(state.tiles[y + 1][x].building?.type === type && state.tiles[y + 1][x].building.rot === 3, `${type} byggs med ryggen mot berget`);
        // Egen vridning vinner
        pick(type, x, y - 1);
        rotateWithR();
        const own = pendingBuildRot;
        pickBuildTile(x, y - 1);
        ok(pendingBuildRot === own, `${type}: egen vridning ska gälla`);
      }
      return out;
    });
    for (const f of [...errors, ...failures]) console.log(`FAIL ${f}`);
    console.log(errors.length + failures.length ? 'Fel i gruvorna' : 'Gruvorna klarar kontrollen');
    process.exitCode = errors.length + failures.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
