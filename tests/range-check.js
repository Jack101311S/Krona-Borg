// Kontrollerar räckvidden: en hel färgad yta med en linje runt ytterkanten, ingen ram runt byggnaden, och väderkvarnens kvadrat i både bild och regler.
// Kör: node tests/range-check.js [--shots mapp]
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shots');
const shots = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  let failures = 0;
  const check = (name, ok, info = '') => {
    if (!ok) failures++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info !== '' ? ` (${info})` : ''}`);
  };
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
    page.on('pageerror', e => check('inga fel på sidan', false, e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await page.click('#startNewBtn');
    const { results, images } = await page.evaluate(withShots => {
      const results = [], images = {};
      const ok = (name, cond, info = '') => results.push([name, Boolean(cond), info]);
      const C = 56, M = 40;
      state = createNewState();
      paused = true;
      for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', soil: 1, building: null, chop: null, sprout: null });
      placeBuilding(C, C, 'castle');
      paused = true;
      const put = (type, x, y, level = 1) => {
        for (const [a, c] of footprint(x, y, type, 0).slice(1)) state.tiles[c][a].building = { type: 'part', at: { x, y }, level: 1, hp: 1, maxHp: 1 };
        const hp = BUILD_DEFS[type].maxHp;
        return state.tiles[y][x].building = { type, level, hp, maxHp: hp, rot: 0 };
      };
      const at = (x, y) => ({ x, y });
      const look = (tile, build = null) => {
        selectedBuildId = build;
        pendingBuildTile = build ? tile : null;
        selectedInspectTile = build ? null : tile;
        selectedTiles = [];
        controls.target.set(W(tile.x + 0.5), 0.4, W(tile.y + 0.5));
        camera.position.set(W(tile.x + 0.5), 11, W(tile.y + 0.5) + 9);
        controls.update();
        View3D.render(0.05);
      };
      const edge = () => rangeEdge.visible ? rangeEdge.count : 0;
      // Färgade rutor: två trianglar var
      const filled = () => rangeFill.visible ? rangeFill.geometry.index.count / 6 : 0;
      // Antalet sidor som gränsar till en ruta utanför
      const outline = has => {
        let n = 0;
        for (let y = 0; y < state.tiles.length; y++) for (let x = 0; x < state.tiles.length; x++) if (has(x, y)) {
          n += !has(x + 1, y) + !has(x - 1, y) + !has(x, y + 1) + !has(x, y - 1);
        }
        return n;
      };
      const circle = (x, y, type, r) => (tx, ty) => footprint(x, y, type, 0).some(([cx, cy]) => Math.hypot(tx - cx, ty - cy) <= r);
      const snap = name => { if (withShots) { View3D.render(0.05); images[name] = renderer.domElement.toDataURL('image/png'); } };

      // Väderkvarnen: åkrar på alla åtta rutor runt den, och en två rutor bort
      put('mill', M, M);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) put('farm', M + dx, M + dy);
      put('farm', M + 2, M);
      look(at(M, M));
      ok('kvarnens linje går runt 3 × 3 rutor', edge() === 12, edge());
      ok('inga rutor inuti är markerade', marks.count === 0, marks.count);
      ok('hela kvadraten är färgad', filled() === 9, filled());
      ok('ytan har inga skarvar', rangeFill.geometry.attributes.position.count === 16);
      ok('byggnaden har ingen gul ram', !selectFrame.visible);
      snap('vaderkvarn');
      const mills = (x, y) => millReach(x, y).filter(t => builtNear(t, 'mill')).length;
      ok('åkern kant i kant får bonus', mills(M + 1, M) === 1);
      ok('åkern snett intill får bonus', mills(M + 1, M + 1) === 1);
      ok('åkern två rutor bort får ingen bonus', mills(M + 2, M) === 0);
      ok('texten vid bygget räknar alla åtta åkrar', getAdjacencyBonusText('mill', M, M).includes('Boosts 8 wheat fields'));
      state.tiles[M][M].building.build = { left: 1 };
      ok('en kvarn som byggs ger ingen bonus', mills(M + 1, M + 1) === 0);
      delete state.tiles[M][M].building.build;

      look(at(M + 6, M), 'mill');
      ok('linjen syns också innan kvarnen byggs', edge() === 12, edge());

      ok('ytan syns också innan kvarnen byggs', filled() === 9 && !selectFrame.visible, filled());
      snap('fore-bygget');
      selectTileGroup([at(M, M)]);
      View3D.render(0.05);
      ok('en ensam vald byggnad får ingen gul ruta', marks.count === 0 && !selectFrame.visible, marks.count);
      selectTileGroup([at(M, M), at(M + 1, M)]);
      View3D.render(0.05);
      ok('flera valda byggnader syns', marks.count === 2, marks.count);
      look(at(M + 10, M));
      ok('en tom ruta har kvar sin ram', selectFrame.visible && filled() === 0);

      put('tower', M, M + 12);
      look(at(M, M + 12));
      const r1 = edge(), want1 = outline(circle(M, M + 12, 'tower', towerRange('tower', 1)));
      ok('vakttornet har bara ytterkant', r1 === want1 && marks.count === 0, `${r1} av ${want1}`);
      snap('vakttorn');
      state.tiles[M + 12][M].building.level = 3;
      look(at(M, M + 12));
      const want3 = outline(circle(M, M + 12, 'tower', towerRange('tower', 3)));
      ok('linjen växer när tornet uppgraderas', edge() === want3 && want3 > want1, `${edge()} av ${want3}`);

      look(at(C, C));
      const wantC = outline(circle(C, C, 'castle', towerRange('castle', state.tiles[C][C].building.level)));
      ok('borgen har bara ytterkant', edge() === wantC && marks.count === 0, `${edge()} av ${wantC}`);
      snap('borgen');

      put('lumber', M + 20, M);
      look(at(M + 20, M));
      ok('skogshuggaren har bara ytterkant', edge() === 4 * (2 * CONFIG.lumberRange + 1), edge());
      put('cathedral', M + 30, M + 30);
      look(at(M + 30, M + 30));
      ok('katedralen har bara ytterkant', edge() === outline(circle(M + 30, M + 30, 'cathedral', auraRangeOf('cathedral'))), edge());
      look(at(M + 1, M));
      ok('åkern visar ingen räckvidd', edge() === 0 && filled() === 0, edge());
      return { results, images };
    }, Boolean(shots));
    for (const [name, ok, info] of results) check(name, ok, info);
    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      for (const k in images) fs.writeFileSync(path.join(shots, `${k}.png`), Buffer.from(images[k].split(',')[1], 'base64'));
    }
  } finally {
    await browser.close();
  }
  if (failures) process.exitCode = 1;
})();
