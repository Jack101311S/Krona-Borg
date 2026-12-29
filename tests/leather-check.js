// Kontrollerar kohage, garveri och läder i det riktiga spelet: hudar, läder, skor, soldater, seldon, lukt och äldre sparfiler.
// Kör: node tests/leather-check.js
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const THREE_DIR = process.env.THREE_DIR || '';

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
    await page.click('#startNewBtn');
    const results = await page.evaluate(() => {
      const out = [];
      const check = (name, ok, info = '') => out.push([name, Boolean(ok), String(info)]);
      const C = 56;
      const at = (x, y) => state.tiles[C + y][C + x];
      // Platt gräs, en borg i mitten och ingen räd
      function fresh(stock = {}) {
        state = createNewState();
        paused = true;
        selectedBuildId = null;
        for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', soil: 1, building: null, chop: null, sprout: null });
        placeBuilding(C, C, 'castle');
        paused = true;
        Object.assign(state, { wood: 0, stone: 0, wheat: 0, bread: 60, taxRate: 0, turn: 9, seasonIdx: 1 }, stock);
        noPath.clear();
      }
      function put(type, x, y, more = {}) {
        const d = BUILD_DEFS[type];
        for (const [px, py] of footprint(C + x, C + y, type, 0).slice(1)) state.tiles[py][px].building = { type: 'part', at: { x: C + x, y: C + y }, level: 1, hp: 1, maxHp: 1 };
        return at(x, y).building = { type, level: 1, hp: d.maxHp, maxHp: d.maxHp, rot: 0, ...more };
      }
      const people = n => Array.from({ length: n }, newResident);
      const run = (secs, stop = () => false) => { let t = 0; for (; t < secs && !stop(); t += 0.25) { updateVillagers(0.25); flowResources(0.25); } return t; };
      const total = key => { const o = goodsOutside(key); return state[key] + o.piles + o.homes + o.markets + (goodsInHands()[key] || 0); };
      const settle = () => { syncPop(state); rebuildVillagers(state); };

      const even = () => STOCK_KEYS.every(key => Math.abs(goodsPlaces().stores.reduce((n, p) => n + (p.b.stock?.[key] || 0), 0) - (state[key] || 0)) < 0.01);

      // Från ko till läder
      fresh({ wheat: 100, wood: 60 });
      put('house', -4, 0, { folk: people(4) });
      put('house', -6, 0, { folk: people(4) });
      const cows = put('cowpasture', 4, 4);
      const tannery = put('tannery', 4, 0);
      settle();
      const season = CONFIG.daySeconds * CONFIG.seasonDays;
      const first = run(season * 3, () => (tannery.out?.leather || 0) + state.leather >= 2);
      check('korna ger hudar och garveriet gör läder', (tannery.out?.leather || 0) + state.leather >= 2, `efter ${Math.round(first)} s`);
      check('korna äter vete', total('wheat') < 100, total('wheat').toFixed(1));
      check('läder kostar trä', total('wood') < 60, total('wood').toFixed(1));
      cows.in = {};
      state.wheat = 0;
      settleStores();
      econMemo = null;
      check('hungriga kor ger inga hudar', computeEconomy(state).hidesInc === 0);

      // Skor
      fresh({ leather: 5, bread: 100 });
      const home = put('house', -4, 0, { folk: people(5), pantry: { bread: 5 } });
      settle();
      run(60);
      check('hushållen lämnar det sista lädret åt soldaterna', total('leather') === 5 && !home.pantry.leather && !villagers.some(v => v.shod));
      state.leather = 12;
      settleStores();
      run(120, () => home.pantry.leather > 0);
      run(1);
      check('hushållet hämtar läder till skor', home.pantry.leather > 0, home.pantry.leather);
      const shod = villagers.filter(v => v.shod).length;
      check('lika stor andel går i skor som bor i hus med skor', shod === Math.round(villagers.length * 5 / homeListOf(state).reduce((n, h) => n + (h.b.folk || []).length, 0)), `${shod} av ${villagers.length}`);
      const pace = on => { const v = { ...villagers[0], shod: on, rig: null, job: null, gx: C + 10.5, gy: C + 10.5, path: [{ x: C + 30, y: C + 10.5 }] }; stepAlongPath(v, 1); return v.gx - C - 10.5; };
      check('den som har skor går fortare', Math.abs(pace(true) / pace(false) - SHOE_SPEED) < 0.001, (pace(true) / pace(false)).toFixed(2));
      const u = homeUse({ leather: 5 }, 4, seasonOf(state), YEAR_DAYS);
      check('fyra personer sliter ut ett läder på ett år', Math.abs(u.used.leather - 1) < 0.001, u.used.leather);

      // Soldater
      fresh({ leather: 2, armor: 1, gold: 200, weapons: 9, bread: 100 });
      put('house', -4, 0, { folk: people(5) });
      put('house', -6, 0, { folk: people(5) });
      put('barracks', 5, 0);
      state.jobMax = { carry: 0 };
      settle();
      settleStores();
      const got = [0, 1, 2].map(() => recruit('sword'));
      const [iron, soft, bare] = state.units;
      check('tre soldater värvade', got.every(Boolean) && state.units.length === 3);
      check('järnrustning används först', iron.armored && !iron.leather && iron.shod && unitArmor(iron) === UNIT_DEFS.sword.armor + 4);
      check('sedan läderrustning, som är svagare', soft.leather && !soft.armored && soft.hp === UNIT_DEFS.sword.hp + LEATHER_KIT.hp && soft.hp === unitMaxHp(soft) && unitArmor(soft) === UNIT_DEFS.sword.armor + LEATHER_KIT.armor);
      check('utan läder är soldaten som förut', !bare.leather && !bare.shod && bare.hp === UNIT_DEFS.sword.hp && unitSpeed(bare) === UNIT_DEFS.sword.speed);
      check('skor gör soldaten snabbare', unitSpeed(soft) > unitSpeed(bare));
      settleStores(); // vapen och bröd dras bara från summan när man värvar
      check('lädret dras från lagret', state.leather === 0 && even(), state.leather);

      // Seldon
      fresh({ leather: 3, wheat: 60, apples: 60, bread: 100 });
      put('house', -4, 0, { folk: people(5) });
      const team = put('teamster', 4, 0, { gear: 2, herd: { horse: 2 } });
      put('granary', 14, 0);
      put('stable', 7, 4);
      state.jobMax = { carry: 0 };
      settle();
      const before = total('leather');
      let fast = false;
      run(300, () => { fast ||= villagers.some(v => v.rig === 'wagon' && v.harness && rigSpeed(v) === HARNESS_SPEED); return fast; });
      check('Teamstern hämtar läder till seldon och vagnen går fortare', hasHarness(team) && fast);
      run(120);
      check('seldonen slits inte, och hästarna äter dem inte', team.in.leather === HARNESS_LEATHER && Math.abs(total('leather') - before) < 0.01, total('leather'));
      check('seldonen räknas inte som foder', !goodsHtml(team).includes('leather</') && goodsHtml(team).includes('Harness'));

      // Lukten
      fresh({ hides: 20, wood: 40, bread: 100 });
      const near = put('house', 6, 0, { folk: people(4) });
      const far = put('house', -9, 0, { folk: people(4) });
      put('tannery', 8, 0);
      settle();
      econMemo = null;
      const smell = b => computeEconomy(state).homeTargets.find(h => h.b === b).parts.tannery || 0;
      check('garveriet luktar bara i närheten', smell(near) < 0 && smell(far) === 0, smell(near));
      state.jobMax = { tannery: 0 };
      settle();
      econMemo = null;
      check('ett garveri utan folk luktar inte', smell(near) === 0);
      openTileSheet(C + 8, C);
      openTileSheet(C + 6, C);

      // Äldre sparfiler utan läder
      saveGame(true);
      const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey));
      const old = raw.state || raw;
      delete old.hides;
      delete old.leather;
      old.jobOrder = old.jobOrder?.filter(id => !['cowpasture', 'tannery'].includes(id));
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(raw));
      check('äldre sparfil går att ladda', loadGame() && state.leather === 0 && state.hides === 0 && state.jobOrder.includes('tannery'));
      run(30);
      check('äldre sparfil räknar rätt', even() && STOCK_KEYS.every(key => Number.isFinite(state[key])));
      return out;
    });
    for (const r of results) check(...r);
    await page.waitForTimeout(500);
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} fel` : 'Allt stämmer');
  process.exit(failures ? 1 : 0);
})();
