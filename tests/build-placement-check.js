// Kontrollerar byggplaceringens hjälp i index.html: skäl, zon, spökfärg, skälrad och kvarnens grannrutor.
// Kör: node tests/build-placement-check.js [--shot ut]   (--shot ger ut-zon.png, ut-rott.png, ut-gront.png, ut-kvarn.png)
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 (mappen med build/ och examples/)
// om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SRC = process.env.INDEX_HTML || path.join(__dirname, '..', 'index.html');
const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shot');
const shotBase = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;
let failed = 0;
const check = (name, ok, extra) => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && extra !== undefined ? ' ' + JSON.stringify(extra) : ''}`);
};

async function launch() {
  const html = fs.readFileSync(SRC, 'utf8').replace(
    'window.View3D = {',
    'window.__dbg = { THREE, scene, camera, marks, getGhost: () => ghost, TOP, W };\nwindow.View3D = {'
  );
  const tmp = path.join(__dirname, '.build-placement-check.html');
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  page.on('pageerror', e => { failed++; console.log('PAGEERROR', e.message); });
  if (THREE_DIR) {
    await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
      const rel = route.request().url().split('three@0.160.0/')[1];
      route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
    });
  }
  await page.goto('file://' + tmp);
  await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
  await page.click('#startNewBtn');
  await page.waitForTimeout(800);
  return { page, browser, tmp };
}

// Lägger ut borgen nära mitten och tar fram några rutor att testa mot
async function placeCastle(page) {
  return page.evaluate(() => {
    const n = CONFIG.gridSize, mid = Math.floor(n / 2);
    for (let r = 0; r < 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = mid + dx, y = mid + dy;
      if (canBuildOn(BUILD_DEFS.castle, { x, y }) && placeBuilding(x, y, 'castle')) return { x, y };
    }
    return null;
  });
}

(async () => {
  const { page, browser, tmp } = await launch();
  try {
    // 1. Före borgen finns ingen "för långt"
    const early = await page.evaluate(() => {
      const t = state.tiles[3][3];
      return Object.keys(BUILD_DEFS).filter(id => id !== 'castle')
        .filter(id => String(buildBlockReason(BUILD_DEFS[id], t) || '').startsWith('För långt'));
    });
    check('före borgen: inget byggval ger "för långt"', early.length === 0, early);

    const noMap = await page.evaluate(() => roadDistanceMap());
    check('före borgen: roadDistanceMap är null', noMap === null, noMap);

    const castle = await placeCastle(page);
    check('borgen kunde läggas ut', !!castle);

    // 2. Skälet stämmer med canBuildOn och canAfford för alla typer
    const mism = await page.evaluate(() => {
      let seed = 12345;
      const rnd = n => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % n; };
      const out = [];
      state.wood = 9999; state.stone = 9999; state.gold = 9999;
      for (const id of Object.keys(BUILD_DEFS)) {
        if (id === 'castle') continue;
        for (let i = 0; i < 60; i++) {
          const t = state.tiles[rnd(CONFIG.gridSize)][rnd(CONFIG.gridSize)];
          const def = BUILD_DEFS[id];
          const reason = buildBlockReason(def, t);
          const expectOk = canBuildOn(def, t) && canAfford(def.cost);
          if ((reason === null) !== expectOk) out.push({ id, x: t.x, y: t.y, reason });
          if (reason !== null && typeof reason !== 'string') out.push({ id, bad: reason });
        }
      }
      return out.slice(0, 5);
    });
    check('buildBlockReason stämmer med canBuildOn och canAfford', mism.length === 0, mism);

    // 3. För långt från väg, vatten, för lite resurser
    const far = await page.evaluate(() => {
      const n = CONFIG.gridSize;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const t = state.tiles[y][x];
        if (!BLOCKED_TERRAIN.includes(t.terrain) && !t.building && tooFarFromRoad(BUILD_DEFS.farm, t)) {
          return { x, y, reason: buildBlockReason(BUILD_DEFS.farm, t) };
        }
      }
      return null;
    });
    check('en ruta långt från väg ger ett skäl som börjar med "För långt"', !!far && far.reason.startsWith('För långt'), far);

    const water = await page.evaluate(() => {
      for (const row of state.tiles) for (const t of row) {
        if (t.terrain === 'water') return buildBlockReason(BUILD_DEFS.farm, t);
      }
      return 'ingen vattenruta';
    });
    check('en vattenruta ger skälet "Ligger i vatten"', water === 'Ligger i vatten', water);

    const poor = await page.evaluate(() => {
      const c = state.castle;
      const def = BUILD_DEFS.farm;
      for (const row of state.tiles) for (const t of row) {
        if (canBuildOn(def, t)) {
          const w = state.wood; state.wood = 0;
          const r = buildBlockReason(def, t);
          state.wood = w;
          return { r, need: def.cost };
        }
      }
      return null;
    });
    check('för lite resurser ger "För lite resurser"', !!poor && poor.r === 'För lite resurser', poor);

    // 4. Stor byggnad i kartans hörn kastar inte
    const corner = await page.evaluate(() => {
      const big = Object.values(BUILD_DEFS).find(d => (d.size || [1, 1]).every(v => v >= 2));
      const n = CONFIG.gridSize;
      try { return { id: big.id, reason: buildBlockReason(big, state.tiles[n - 1][n - 1]) }; } catch (e) { return { err: String(e) }; }
    });
    check('2x2-byggnad i hörnet ger skäl utan fel', !corner.err && typeof corner.reason === 'string', corner);

    // 5. Zon: avståndskartan matchar tooFarFromRoad
    const zoneMism = await page.evaluate(() => {
      const n = CONFIG.gridSize, map = roadDistanceMap();
      if (!map) return 'ingen karta';
      let seed = 777;
      const rnd = k => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed % k; };
      const out = [];
      for (let i = 0; i < 200; i++) {
        const x = rnd(n), y = rnd(n);
        if ((map[y * n + x] > BUILD_RANGE) !== tooFarFromRoad(BUILD_DEFS.farm, state.tiles[y][x])) out.push({ x, y, d: map[y * n + x] });
      }
      return out.slice(0, 5);
    });
    check('roadDistanceMap stämmer med tooFarFromRoad', Array.isArray(zoneMism) && zoneMism.length === 0, zoneMism);

    const cap = 64 * 64 * 2;
    const zoneCount = async id => {
      await page.evaluate(i => { selectedInspectTile = null; pendingBuildTile = null; selectedBuildId = i; }, id);
      await page.waitForTimeout(400);
      return page.evaluate(() => window.__dbg.marks.count);
    };
    const withFarm = await zoneCount('farm');
    check('zon syns med åker vald', withFarm > 0 && withFarm <= cap, withFarm);
    check('ingen zon utan vald byggnad', (await zoneCount(null)) === 0);
    check('ingen zon med väg vald', (await zoneCount('road')) === 0);

    // 6. Spöket: grönt om det går, rött annars, utan att modellen byggs om vid färgbyte
    const ghostInfo = () => page.evaluate(() => {
      const g = window.__dbg.getGhost();
      if (!g) return null;
      const cols = new Set();
      g.traverse(o => { if (o.isMesh) cols.add(o.material.color.getHexString()); });
      return { id: g.uuid, cols: [...cols] };
    });
    const pick = await page.evaluate(() => {
      const def = BUILD_DEFS.farm;
      let ok = null, bad = null;
      for (const row of state.tiles) for (const t of row) {
        if (!ok && canBuildOn(def, t)) ok = { x: t.x, y: t.y };
        if (!bad && t.terrain === 'water') bad = { x: t.x, y: t.y };
      }
      return { ok, bad };
    });
    const aim = async (tile, wood) => {
      await page.evaluate(({ t, w }) => { state.wood = w; selectedInspectTile = null; selectedBuildId = 'farm'; pendingBuildTile = t; }, { t: tile, w: wood });
      await page.waitForTimeout(400);
      return ghostInfo();
    };
    const GREEN = '4ade80', RED = 'ef4444';
    const gOk = await aim(pick.ok, 999);
    check('spöket är grönt på giltig ruta', !!gOk && gOk.cols.length === 1 && gOk.cols[0] === GREEN, gOk);
    const gPoor = await aim(pick.ok, 0);
    check('spöket är rött utan resurser', !!gPoor && gPoor.cols.length === 1 && gPoor.cols[0] === RED, gPoor);
    check('färgbyte bygger inte om modellen', !!gOk && !!gPoor && gOk.id === gPoor.id);
    const gBad = await aim(pick.bad, 999);
    check('spöket är rött på vatten', !!gBad && gBad.cols.length === 1 && gBad.cols[0] === RED, gBad);

    // 6b. Bro på vatten kostar mer än väg: skäl och spöke ska följa det riktiga priset
    const bridgeTile = await page.evaluate(() => {
      for (const row of state.tiles) for (const t of row) {
        if (canBuildOn(BUILD_DEFS.road, t) && t.terrain === 'water') return { x: t.x, y: t.y, need: costFor('road', t) };
      }
      return null;
    });
    check('hittade en vattenruta där bro kan börjas', !!bridgeTile && bridgeTile.need.wood > 1, bridgeTile);
    if (bridgeTile) {
      const reasonAt = w => page.evaluate(({ t, w }) => { state.wood = w; return buildBlockReason(BUILD_DEFS.road, state.tiles[t.y][t.x]); }, { t: bridgeTile, w });
      check('bro: för lite trä ger "För lite resurser"', (await reasonAt(bridgeTile.need.wood - 1)) === 'För lite resurser');
      check('bro: tillräckligt med trä ger null', (await reasonAt(bridgeTile.need.wood)) === null);
      await page.evaluate(({ t }) => { selectedInspectTile = null; selectedBuildId = 'road'; pendingBuildTile = { x: t.x, y: t.y }; state.wood = t.need.wood - 1; }, { t: bridgeTile });
      await page.waitForTimeout(400);
      const gb = await ghostInfo();
      check('bro: spöket är rött när man saknar bropriset', !!gb && gb.cols.length === 1 && gb.cols[0] === RED, gb);
    }

    // 7. Skälrad vid markören
    const tip = () => page.evaluate(() => {
      const e = document.getElementById('placeTip');
      return e ? { shown: getComputedStyle(e).display !== 'none', text: e.textContent } : null;
    });
    await aim(pick.bad, 999);
    const tBad = await tip();
    const wantBad = await page.evaluate(t => buildBlockReason(BUILD_DEFS.farm, state.tiles[t.y][t.x]), pick.bad);
    check('skälrad visas på ogiltig ruta med skälets text', !!tBad && tBad.shown && tBad.text === wantBad, { tBad, wantBad });
    await aim(pick.ok, 999);
    const tOk = await tip();
    check('ingen skälrad på giltig ruta', !!tOk && !tOk.shown, tOk);
    await page.evaluate(() => { selectedBuildId = null; pendingBuildTile = null; });
    await page.waitForTimeout(300);
    const tNone = await tip();
    check('skälrad döljs när ingen byggnad är vald', !!tNone && !tNone.shown, tNone);
    await page.evaluate(() => {
      const big = Object.values(BUILD_DEFS).find(d => (d.size || [1, 1]).every(v => v >= 2));
      const n = CONFIG.gridSize;
      selectedBuildId = big.id; pendingBuildTile = { x: n - 1, y: n - 1 };
    });
    await page.waitForTimeout(400);
    const tCorner = await tip();
    check('2x2 i kartans hörn ger skälrad utan fel', !!tCorner && tCorner.shown && tCorner.text.length > 0, tCorner);

    // 8. Väderkvarnen: grannrutor markeras, åkrar starkare
    const spot = await page.evaluate(() => {
      const n = CONFIG.gridSize, c = state.castle;
      let best = null;
      for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
        const t = state.tiles[y][x];
        if (!canBuildOn(BUILD_DEFS.mill, t)) continue;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => state.tiles[y + dy][x + dx]);
        if (nb.some(q => q.building)) continue;
        const d = Math.abs(x - c.x) + Math.abs(y - c.y);
        if (!best || d < best.d) best = { x, y, d };
      }
      return best;
    });
    const marksFor = async tile => {
      await page.evaluate(t => { selectedInspectTile = null; selectedBuildId = 'mill'; pendingBuildTile = t; }, tile);
      await page.waitForTimeout(400);
      return page.evaluate(() => window.__dbg.marks.count);
    };
    const base = await marksFor(null);
    const millInfo = await page.evaluate(t => { pendingBuildTile = t; const i = getActiveTowerRangeInfo(); return i && { range: i.range, cells: i.cells.length }; }, spot);
    check('kvarn vald ger räckvidd 1', !!millInfo && millInfo.range === 1, millInfo);
    check('kvarn: fotavtryck och fyra grannrutor markeras', (await marksFor(spot)) - base === 5);
    await page.evaluate(t => { state.tiles[t.y][t.x + 1].building = { type: 'farm', level: 1, hp: 50, maxHp: 50 }; }, spot);
    check('kvarn: åker bland grannarna får en extra markering', (await marksFor(spot)) - base === 6);
    await page.evaluate(t => { state.tiles[t.y][t.x + 1].building = { type: 'farm', level: 1, hp: 50, maxHp: 50, build: { left: 3 } }; }, spot);
    check('kvarn: åker under byggnation får ingen extra markering', (await marksFor(spot)) - base === 5);
    const edge = await marksFor({ x: 0, y: 0 });
    check('kvarn i kartans hörn: fotavtryck och två grannrutor', edge - base === 3, edge - base);
    const built = await page.evaluate(t => {
      state.tiles[t.y][t.x + 1].building = null;
      state.tiles[t.y][t.x].building = { type: 'mill', level: 1, hp: 100, maxHp: 100 };
      selectedBuildId = null; pendingBuildTile = null; selectedInspectTile = { x: t.x, y: t.y };
      const i = getActiveTowerRangeInfo();
      return i && i.range;
    }, spot);
    check('vald byggd kvarn visar samma räckvidd', built === 1, built);

    if (shotBase) {
      // Fyra bilder med kameran lagom utzoomad över borgen
      await page.evaluate(t => { state.tiles[t.y][t.x].building = null; }, spot);
      const tiles = await page.evaluate(() => {
        const n = CONFIG.gridSize, c = state.castle, map = roadDistanceMap();
        let near = null, rim = null, far = null;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const t = state.tiles[y][x];
          if (BLOCKED_TERRAIN.includes(t.terrain) || t.building) continue;
          const d = map[y * n + x];
          if (!near && d === 3 && Math.abs(x - c.x) < 4) near = { x, y };
          if (!rim && d === BUILD_RANGE && Math.abs(x - c.x) < 5) rim = { x, y };
          if (!far && d === BUILD_RANGE + 2 && Math.abs(x - c.x) < 5) far = { x, y };
        }
        return { near, rim, far };
      });
      const shot = async (name, id, tile) => {
        await page.evaluate(({ id, t }) => {
          selectedInspectTile = null; selectedBuildId = id; pendingBuildTile = t;
          window.View3D.focusCastle();
          const c = window.View3D.controls, cam = window.View3D.camera;
          const off = cam.position.clone().sub(c.target).multiplyScalar(2.4);
          cam.position.copy(c.target).add(off); c.update();
        }, { id, t: tile });
        await page.waitForTimeout(900);
        await page.screenshot({ path: `${shotBase}-${name}.png` });
      };
      await shot('gront', 'farm', tiles.near);
      await shot('rott', 'farm', tiles.far);
      await shot('zon', 'farm', tiles.rim);
      await shot('kvarn', 'mill', tiles.near);
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { force: true });
  }
  console.log(failed ? `${failed} FEL` : 'ALLT OK');
  process.exit(failed ? 1 : 0);
})();
