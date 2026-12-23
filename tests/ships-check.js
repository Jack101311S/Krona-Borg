// Kontrollerar Vitaliebrödernas koggar och vadning i det riktiga spelet.
// Kör: node tests/ships-check.js [--shots mapp]
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shots');
const shots = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;
const MAPS = 12;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  let failures = 0;
  const check = (name, ok, info = '') => {
    if (!ok) failures++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info !== '' ? ` (${info})` : ''}`);
  };
  try {
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    page.on('pageerror', e => check('inga fel på sidan', false, e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startDevBtn');

    // Hjälpare i sidan: nytt rike med borg och stoppad klocka, så att bara testet flyttar tiden
    await page.evaluate(() => {
      window.T = {
        fresh() {
          state = createNewState();
          paused = true;
          const c = Math.floor(CONFIG.gridSize / 2);
          const spot = state.tiles.flat().filter(t => canBuildOn(BUILD_DEFS.castle, t))
            .sort((a, b) => Math.hypot(a.x - c, a.y - c) - Math.hypot(b.x - c, b.y - c))[0];
          selectedBuildId = null;
          placeBuilding(spot.x, spot.y, 'castle');
          paused = true;
        },
        // Hoppar till dagen då skeppen ska synas
        toSighting() { state.turn = CONFIG.raids.firstTurn - CONFIG.raids.sightTurns; state.dayTime = 0; },
        run(secs, stop = () => false) {
          let t = 0;
          for (; t < secs && !stop() && !state.defeat; t += 0.1) simulate(0.1);
          return t;
        }
      };
    });

    const maps = await page.evaluate(n => Array.from({ length: n }, () => {
      T.fresh();
      T.toSighting();
      const size = getRaidSize(CONFIG.raids.firstTurn);
      const t0 = performance.now();
      updateShips(0.1);
      const launchMs = performance.now() - t0;
      const ships = state.ships.slice();
      const start = ships.map(shipPos);
      const edge = start.every(p => Math.min(p.x, p.y, CONFIG.gridSize - 1 - p.x, CONFIG.gridSize - 1 - p.y) < 1);
      let onLand = 0;
      T.run(59, () => {
        for (const s of ships) {
          const p = shipPos(s);
          const t = state.tiles[Math.round(p.y)]?.[Math.round(p.x)];
          if (!t || t.terrain !== 'water' || t.river) onLand++;
        }
        return false;
      });
      const early = state.enemies.length;
      T.run(3, () => state.enemies.length > 0);
      return {
        seed: state.seed, size, ships: ships.length, edge, onLand, early, launchMs, landed: state.enemies.length,
        ashore: ships.every(s => s.phase === 'ashore'),
        near: state.enemies.every(e => { const s = ships.find(k => k.id === e.ship); return s && Math.hypot(e.x - s.land.x, e.y - s.land.y) < 7; }),
        dry: state.enemies.filter(e => !isWading(state.tiles[e.y][e.x])).length
      };
    }), MAPS);
    const all = (name, f) => check(name, maps.every(f), maps.filter(m => !f(m)).map(m => JSON.stringify(m)).join(' '));
    all(`skepp siktas på ${MAPS} kartor`, m => m.ships >= 1);
    all('skeppen börjar vid kartkanten', m => m.edge);
    all('skeppen håller sig på öppet hav', m => m.onLand === 0);
    all('ingen landstiger i förtid', m => m.early === 0);
    all('hela räden landstiger vid sina skepp', m => m.landed === m.size && m.ashore && m.near && m.dry === m.size);
    console.log('     tid att skicka skepp, ms:', maps.map(m => m.launchMs.toFixed(0)).join(' '));

    const big = await page.evaluate(() => {
      T.fresh();
      const keep = getRaidSize;
      getRaidSize = () => CONFIG.raids.maxSize;
      T.toSighting();
      updateShips(0.1);
      getRaidSize = keep;
      return state.ships.map(s => s.crew);
    });
    check('största räden får tre skepp med högst sju var', big.length === 3 && Math.max(...big) <= 7 && big.reduce((a, b) => a + b) === 20, big.join('+'));

    const ends = await page.evaluate(() => {
      const land = () => { T.fresh(); T.toSighting(); T.run(62, () => state.enemies.length > 0); };
      land();
      state.enemies.forEach(startFlee);
      T.run(120, () => !state.enemies.length);
      T.run(0.3);
      const out = { fled: state.ships.map(s => s.phase + s.aboard).join(), left: state.enemies.length };
      T.run(200, () => !state.ships.length);
      out.gone = state.ships.length;
      land();
      state.enemies.forEach(e => { e.hp = 0; });
      T.run(0.3);
      out.killed = state.ships.map(s => s.phase).join();
      T.run(10);
      out.sunk = state.ships.length;
      return out;
    });
    check('de som flyr går ombord och seglar bort', /^out[1-9]/.test(ends.fled) && ends.left === 0 && ends.gone === 0, JSON.stringify(ends));
    check('ett skepp utan besättning sjunker', ends.killed === 'sink' && ends.sunk === 0);

    const saved = await page.evaluate(() => {
      T.fresh(); T.toSighting(); T.run(20);
      const before = JSON.stringify(state.ships);
      saveGame(true);
      const ok = loadGame();
      const same = ok && JSON.stringify(state.ships) === before;
      T.run(45, () => state.enemies.length > 0);
      const landed = state.enemies.length;
      // Äldre sparfil utan skepp, sparad mitt i varningen
      const old = JSON.parse(localStorage.getItem(CONFIG.saveKey));
      delete old.ships;
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(old));
      loadGame();
      T.run(45, () => state.enemies.length > 0);
      return { same, landed, oldLanded: state.enemies.length };
    });
    check('skeppen överlever spara och ladda, även från äldre sparfil', saved.same && saved.landed > 0 && saved.oldLanded > 0, JSON.stringify(saved));

    // Egen karta: en flod två rutor bred delar landet, till höger djupt hav
    const wade = await page.evaluate(() => {
      const strip = () => {
        T.fresh();
        const c = state.castle;
        for (const t of state.tiles.flat()) {
          if (Math.abs(t.x - c.x) > 25 || Math.abs(t.y - c.y) > 25) continue;
          if (t.building) continue;
          t.terrain = 'grass'; delete t.river;
          if (t.x === c.x + 8 || t.x === c.x + 9) { t.terrain = 'water'; t.river = true; }
          if (t.x >= c.x + 16) t.terrain = 'water';
        }
        // Nya rutor, så att sparade avstånd räknas om
        state.tiles = state.tiles.map(r => r.slice());
        bumpRaidWalk();
        return c;
      };
      const out = {};
      let c = strip();
      const soldier = (x, y) => { const u = addUnit('sword', c); Object.assign(u, { x, y }); state.units = [u]; return u; };
      const go = (u, x, y) => { const ok = assignGroupDestinations([u], x, y); return { ok, secs: ok ? T.run(120, () => !u.dest && u.mt >= u.md) : 0, x: u.x, y: u.y }; };
      out.river = go(soldier(c.x + 7, c.y), c.x + 10, c.y);
      out.goalX = c.x + 10;
      out.land = go(soldier(c.x + 10, c.y), c.x + 13, c.y);
      out.deepBlocked = !assignGroupDestinations([soldier(c.x + 15, c.y)], c.x + 20, c.y);
      out.shoreDeep = isDeep(state.tiles[c.y][c.x + 18]) && !isDeep(state.tiles[c.y][c.x + 17]);

      // Bro några rutor bort: vägvalet ska ta bron
      for (const x of [c.x + 8, c.x + 9]) Object.assign(state.tiles[c.y + 2][x], { terrain: 'bridge', building: { type: 'road', level: 1, hp: 30, maxHp: 30 } });
      const viaBridge = walkPath({ x: c.x + 7, y: c.y }, { x: c.x + 10, y: c.y });
      out.bridge = viaBridge.every(t => !isWading(t));

      // Mur längs hela floden på andra sidan utom i vattnet: sjörövaren vadar runt den
      c = strip();
      for (let y = c.y - 25; y <= c.y + 25; y++) if (y !== c.y + 5) state.tiles[y][c.x + 5].building = { type: 'wall', level: 1, hp: 500, maxHp: 500 };
      state.tiles[c.y + 5][c.x + 5].terrain = 'water'; state.tiles[c.y + 5][c.x + 5].river = true;
      bumpRaidWalk();
      const e = { id: 'v1', x: c.x + 12, y: c.y, hp: 900, maxHp: 900, atk: 1, mission: 'castle', tx: c.x, ty: c.y, homeX: c.x + 12, homeY: c.y, wave: 0, wrecksLeft: 0 };
      state.enemies = [e];
      let wet = false;
      T.run(200, () => { wet = wet || isWading(state.tiles[e.y][e.x]); return tileGap(e, c) <= 2; });
      out.pirate = { wet, inside: tileGap(e, c) <= 2, walls: state.tiles.flat().filter(t => t.building?.type === 'wall' && t.building.hp < 500).length };

      // Invånare vadar när det inte finns någon bro
      strip();
      const v = { gx: c.x + 7.5, gy: c.y + 0.5, speed: 1, path: [], mode: 'new', phase: 0.3 };
      v.path = [{ x: c.x + 10.5, y: c.y + 0.5 }];
      let steps = 0;
      while (v.path.length && steps < 1000) { stepAlongPath(v, 0.05); steps++; }
      out.villager = steps * 0.05;
      out.villagerPath = Boolean(walkPath({ x: c.x + 7, y: c.y }, { x: c.x + 10, y: c.y }));
      return out;
    });
    check('soldat vadar över floden', wade.river.ok && wade.river.x === wade.goalX, `${wade.river.secs.toFixed(1)} s, samma sträcka på land ${wade.land.secs.toFixed(1)} s`);
    check('vadningen är klart långsammare', wade.river.secs > wade.land.secs * 1.8);
    check('djupt hav stoppar', wade.deepBlocked && wade.shoreDeep);
    check('bron väljs när den ligger nära', wade.bridge);
    check('sjörövare vadar runt muren utan att bryta den', wade.pirate.wet && wade.pirate.inside && wade.pirate.walls === 0, JSON.stringify(wade.pirate));
    check('invånare vadar långsamt', wade.villagerPath && wade.villager > 5.5 && wade.villager < 8.5, `${wade.villager.toFixed(1)} s för tre rutor, två av dem vatten`);

    const cost = await page.evaluate(() => {
      T.fresh();
      const c = castlePos(), far = landingSpots()[0].land;
      const time = (n, f) => { const t = performance.now(); for (let i = 0; i < n; i++) f(); return ((performance.now() - t) / n).toFixed(1); };
      return { räd: time(5, () => { bumpRaidWalk(); raidFlood(c.x, c.y); }), invånare: time(5, () => walkPath(far, c)) };
    });
    console.log('     tid per vägsökning, ms:', JSON.stringify(cost));

    if (shots) {
      fs.mkdirSync(shots, { recursive: true });
      const look = async (name, dist) => {
        await page.evaluate(d => {
          document.getElementById('startOverlay').style.display = 'none';
          const s = state.ships[0], p = shipPos(s);
          const x = W(p.x + 0.5), z = W(p.y + 0.5);
          controls.target.set(x, 0.3, z);
          camera.position.set(x + d * 0.6, d * 0.7, z + d * 0.7);
          controls.update();
        }, dist);
        await page.waitForTimeout(2500);
        await page.screenshot({ path: path.join(shots, name + '.png') });
      };
      await page.evaluate(() => {
        T.fresh();
        const keep = getRaidSize;
        getRaidSize = () => 14;
        T.toSighting(); T.run(45);
        getRaidSize = keep;
      });
      await look('in', 14);
      await page.evaluate(() => { T.run(20, () => state.enemies.length > 0); T.run(2); });
      await look('strand', 9);
      await page.evaluate(() => { state.enemies.forEach(startFlee); T.run(40, () => state.enemies.some(e => isWading(state.tiles[e.y][e.x]))); T.run(3); });
      await look('flykt', 6);
      // Soldat och sjörövare som vadar i en flod
      await page.evaluate(() => {
        T.fresh();
        const n = CONFIG.gridSize, mid = n / 2;
        const river = state.tiles.flat().filter(t => t.river && state.tiles[t.y][t.x + 1]?.river && Math.hypot(t.x - mid, t.y - mid) < 35)[0]
          || state.tiles.flat().find(t => t.river && state.tiles[t.y][t.x + 1]?.river);
        const u = addUnit('sword', state.castle);
        Object.assign(u, { x: river.x, y: river.y });
        selectedUnitIds.add(u.id);
        state.enemies = [{ id: 'v1', x: river.x + 1, y: river.y, hp: 50, maxHp: 50, atk: 5, mission: 'castle', tx: state.castle.x, ty: state.castle.y, homeX: river.x, homeY: river.y, wave: 0 }];
        window.riverAt = river;
      });
      await page.evaluate(() => { const r = window.riverAt; controls.target.set(W(r.x + 1), 0.2, W(r.y + 0.5)); camera.position.set(W(r.x + 1) + 2.5, 3, W(r.y) + 3.5); controls.update(); });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(shots, 'vadar.png') });
    }
    console.log(failures ? `${failures} fel` : 'Skepp och vadning klarar kontrollen');
    process.exitCode = failures ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
