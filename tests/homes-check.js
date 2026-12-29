// Kontrollerar husen längs gatan (js/view3d/homes.js, stores.js, civic.js och commons.js) och att de vänder fasaden mot vägen.
// Kör: node tests/homes-check.js (kräver Playwright; sätt THREE_DIR som i building-scale-check.js)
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

      // Alla utseenden håller sig på tomten, har en dörr mot gatan och väger lagom
      const LIMIT = { house: 3500, townhouse: 6500, manor: 11000, bakery: 3500, tavern: 4500, brewery: 4500, infirmary: 6500,
        lumber: 4500, lodge: 3000, smokehouse: 4300, warehouse: 2500, bigwarehouse: 5000, granary: 4000, biggranary: 9000,
        saltcellar: 7000, treasury: 10500, barracks: 10500, market: 4500, park: 4500 };
      const NO_FIRE = ['lumber', 'lodge', 'warehouse', 'bigwarehouse', 'granary', 'biggranary', 'treasury', 'market', 'park']; // ingen eldstad, ingen rök
      for (const type of Object.keys(STREET_FRONT)) {
        const kinds = VARIANTS[type] || 1;
        const [w, d] = BUILD_DEFS[type].size || [1, 1];
        ok(!HOME_TYPES[type] || kinds === 4, `${type} ska ha fyra utseenden`);
        ok(type !== 'treasury' || kinds === 3, 'skattkammaren ska ha tre utseenden');
        for (let v = 0; v < kinds; v++) {
          const box = new THREE.Box3().setFromObject(makeBuilding(type, 0, v));
          ok(box.min.x > -w / 2 - 0.02 && box.max.x < w / 2 + 0.02 && box.min.z > -d / 2 - 0.02 && box.max.z < d / 2 + 0.02, `${type} ${v} sticker ut över tomten`);
          const made = buildingTemplate(type, 0, v);
          ok(made.doors.some(k => k.dz === 1), `${type} ${v} saknar dörr mot gatan`);
          ok(NO_FIRE.includes(type) || made.smoke.length > 0, `${type} ${v} saknar rök`);
          const n = made.still.attributes.position.count / 3;
          ok(n <= LIMIT[type], `${type} ${v} har ${n} trianglar`);
        }
        // Skorstenarna går ner genom taket i alla fyra hörnen, även på takets nedersta sida
        const chimneyWas = window.chimney;
        for (let v = 0; v < kinds; v++) {
          const stacks = [];
          window.chimney = (g, anim, x, y, z, tall) => stacks.push({ x, y, z, tall });
          const draft = new THREE.Group();
          MODELS[type](draft, { smoke: [], flames: [] }, 0, v);
          window.chimney = chimneyWas;
          const body = new THREE.Mesh(bake(draft, false, false).still, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
          for (const s of stacks) for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
            // Strax utanför skorstenen, så att strålen träffar taket och inte murstocken
            const ray = new THREE.Raycaster(new THREE.Vector3(s.x + a * 0.052, s.y + s.tall, s.z + b * 0.052), new THREE.Vector3(0, -1, 0));
            const roofY = ray.intersectObject(body)[0]?.point.y ?? 0;
            ok(roofY >= s.y - 0.16, `${type} ${v}: skorstenen vid x ${s.x.toFixed(2)} svävar (tak ${roofY.toFixed(2)}, underkant ${(s.y - 0.16).toFixed(2)})`);
          }
        }
        ok(levelMulOf(type, 3) === 1 && levelRiseOf(type, 3) > 1, `${type} ska bara växa på höjden`);
      }

      // Vakttornet fyller nästan hela rutan, också på högsta nivån, och har en port
      const tower = makeBuilding('tower', 15, 0), towerBox = new THREE.Box3().setFromObject(tower);
      ok(towerBox.max.x - towerBox.min.x > 0.94 && towerBox.max.x < 0.52 && towerBox.max.z < 0.52, 'vakttornet ska fylla rutan utan att sticka ut');
      ok(levelMulOf('tower', 3) === 1 && levelRiseOf('tower', 3) > 1, 'vakttornet ska bara växa på höjden');
      ok(buildingTemplate('tower', 0, 0).doors.some(k => k.dz === 1), 'vakttornet saknar port');

      // Vändning mot vägen
      state = createNewState();
      for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', building: null, chop: null, sprout: null });
      const C = 40;
      placeBuilding(C, C, 'castle');
      Object.assign(state, { wood: 9999, stone: 9999, gold: 9999 });
      const road = (x, y) => { state.tiles[y][x].building = { type: 'road', level: 1, hp: 60, maxHp: 60 }; };
      const pick = (type, x, y) => { selectedBuildId = type; pendingBuildRot = 0; buildTurned = false; pickBuildTile(x, y); return pendingBuildRot; };
      for (let x = C - 12; x <= C + 12; x++) road(x, C + 8);
      for (let y = C + 9; y <= C + 18; y++) road(C, y);
      ok(pick('house', C + 3, C + 7) === 0, 'stuga norr om vägen');
      ok(pick('house', C + 3, C + 9) === 2, 'stuga söder om vägen');
      ok(pick('house', C - 1, C + 13) === 1, 'stuga väster om vägen');
      ok(pick('house', C + 1, C + 13) === 3, 'stuga öster om vägen');
      ok(pick('townhouse', C + 3, C + 9) === 2, 'korsvirkeshus söder om vägen');
      ok(pick('townhouse', C + 1, C + 13) === 3, 'korsvirkeshus öster om vägen');
      ok(pick('manor', C + 3, C + 9) === 2, 'köpmansgård söder om vägen');
      ok(pick('bakery', C + 3, C + 9) === 2, 'bageri söder om vägen');
      ok(pick('infirmary', C + 1, C + 13) === 3, 'sjukstuga öster om vägen');
      state.tiles[C + 12][C + 5].terrain = 'forest'; // skogshuggaren måste stå nära skog
      ok(pick('lumber', C + 3, C + 9) === 2, 'skogshuggare söder om vägen');
      ok(pick('biggranary', C + 1, C + 13) === 3, 'stort matlager öster om vägen');
      ok(pick('treasury', C + 3, C + 9) === 2, 'skattkammare söder om vägen');
      ok(pick('market', C + 1, C + 13) === 3, 'marknad öster om vägen');
      ok(pick('park', C + 3, C + 9) === 2, 'park söder om vägen');
      ok(pick('house', C + 5, C + 14) === 0, 'stuga utan väg behåller vridningen');

      // Det man ser är det som byggs, och egen vridning vinner
      pick('townhouse', C + 1, C + 13);
      placeBuilding(C + 1, C + 13, 'townhouse');
      ok(state.tiles[C + 13][C + 1].building?.rot === 3 && state.tiles[C + 14][C + 1].building?.type === 'part', 'korsvirkeshuset byggs som förhandsvisningen');
      pick('house', C + 3, C + 9);
      rotateWithR();
      const own = pendingBuildRot;
      pickBuildTile(C + 4, C + 9);
      placeBuilding(C + 4, C + 9, 'house');
      ok(state.tiles[C + 9][C + 4].building?.rot === own, 'egen vridning ska gälla');
      // Utan förhandsvisning (datorn): samma rutor, fasaden mot vägen
      pendingBuildRot = 0;
      buildTurned = false;
      placeBuilding(C + 6, C + 9, 'townhouse');
      ok(state.tiles[C + 9][C + 6].building?.rot === 2, 'datorns korsvirkeshus vänder sig mot vägen');
      return out;
    });
    for (const f of [...errors, ...failures]) console.log(`FAIL ${f}`);
    console.log(errors.length + failures.length ? 'Fel i bostadshusen' : 'Bostadshusen klarar kontrollen');
    process.exitCode = errors.length + failures.length ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
