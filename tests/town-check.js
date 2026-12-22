// Kontrollerar torget, statyerna, stora marknaden och stora bageriet i det riktiga spelet.
// Kör: node tests/town-check.js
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
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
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
      const C = 56, NEW = ['square', 'rider', 'guardian', 'bigmarket', 'bigbakery'];
      function fresh(stock = {}) {
        state = createNewState();
        paused = true;
        for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', soil: 1, building: null, chop: null, sprout: null });
        placeBuilding(C, C, 'castle');
        paused = true;
        Object.assign(state, { taxRate: 0, turn: 9, seasonIdx: 1 }, stock);
        noPath.clear();
      }
      function put(type, x, y, more = {}) {
        const d = BUILD_DEFS[type];
        for (const [px, py] of footprint(C + x, C + y, type, 0).slice(1)) state.tiles[py][px].building = { type: 'part', at: { x: C + x, y: C + y }, level: 1, hp: 1, maxHp: 1 };
        return state.tiles[C + y][C + x].building = { type, level: 1, hp: d.maxHp, maxHp: d.maxHp, rot: 0, ...more };
      }
      const people = n => Array.from({ length: n }, newResident);
      const settle = () => { syncPop(state); rebuildVillagers(state); };
      // Ekonomin sparas annars en kvarts sekund, och då räknar testet på förra byn
      const run = (secs, stop = () => false) => { for (let t = 0; t < secs && !stop(); t += 0.25) { econMemo = null; updateVillagers(0.25); flowResources(0.25); } };

      // Allt går att bygga och har ikon, text och effekt
      for (const type of NEW) {
        fresh({ gold: 200, wood: 200, stone: 200 });
        put('road', 2, 0); put('road', 3, 0); put('road', 4, 0);
        const reason = placeBuilding(C + 3, C + 1, type);
        check(`${type} går att bygga`, state.tiles[C + 1][C + 3].building?.type === type, reason);
        state.tiles[C + 1][C + 3].building.build = null;
        check(`${type} har ikon och text`, svgIcon(type, 20).includes('<svg') && svgIcon(type, 20) !== svgIcon('finns-inte', 20) && BUILD_DEFS[type].shortDesc && !/undefined|NaN/.test(BUILD_DEFS[type].shortDesc + BUILD_DEFS[type].yieldText));
      }

      // Glädjen når husen, och torget ger mest av de tre
      const joyOfType = type => {
        fresh();
        put('house', 4, 0, { folk: people(4) });
        put(type, 6, 0);
        settle();
        return serviceAuraDeltas(state, getWorkforce(state)).perHome.find(h => h.b.type === 'house')?.parts[type] || 0;
      };
      const joy = Object.fromEntries(['square', 'rider', 'guardian'].map(t => [t, joyOfType(t)]));
      check('torg och statyer höjer glädjen, torget mest', joy.guardian > 0 && joy.rider > 0 && joy.square > joy.rider && joy.square > joy.guardian, JSON.stringify(joy));

      // Stort bageri: dubbelt bröd och dubbelt vete jämfört med ett vanligt, med alla arbetare på plats
      const bake = (type, workers) => {
        fresh();
        for (let i = 0; i < 4; i++) put('house', -6 + i * 2, 6, { folk: people(4) });
        const b = put(type, 4, 0, { wanted: workers, in: { wheat: 30 } });
        state.jobMax = { carry: 0 };
        settle();
        return b;
      };
      check('arbetare: 4 på stora marknaden, 6 i stora bageriet', JOBS.bigmarket === 4 && JOBS.bigbakery === 6);
      const made = {};
      for (const [type, n] of [['bakery', 3], ['bigbakery', 6]]) {
        const b = bake(type, n);
        const wheat = b.in.wheat;
        run(40);
        made[type] = { bread: (b.out?.bread || 0), wheat: wheat - b.in.wheat };
      }
      check('stora bageriet bakar dubbelt så mycket', Math.abs(made.bigbakery.bread / made.bakery.bread - 2) < 0.05, JSON.stringify(made));
      check('och använder dubbelt så mycket vete', Math.abs(made.bigbakery.wheat / made.bakery.wheat - 2) < 0.05);

      // Stor marknad: hyllorna fylls, mer än en vanlig rymmer, och fest går att hålla
      fresh({ bread: 400, gold: 100 });
      for (let i = 0; i < 4; i++) put('house', -6 + i * 2, 6, { folk: people(4) });
      const market = put('bigmarket', 4, 0, { wanted: 4 });
      settle();
      run(400, () => (market.shelf?.bread || 0) > MARKET_CAP.bread * 1.5);
      check('marknadsfolket fyller stora marknaden', (market.shelf?.bread || 0) > MARKET_CAP.bread * 1.5, Math.round(market.shelf?.bread || 0));
      check('fest går att hålla på stora marknaden', !festProblem(C + 4, C));

      // Lediga går till torget och ställer sig på den fria ytan
      fresh({ bread: 100 });
      put('house', 6, 5, { folk: people(4) });
      put('square', 5, 0);
      settle();
      let seen = 0, outside = 0;
      run(240, () => {
        for (const v of villagers) if (v.mode === 'visiting' && !v.hidden && Math.hypot(v.gx - C - 6, v.gy - C - 1) < 1.4) { seen++; if (Math.hypot(v.gx - C - 6, v.gy - C - 1) > 0.5) outside++; }
        return seen > 40;
      });
      check('lediga besöker torget', seen > 0 && !outside, `${seen} sedda, ${outside} utanför mitten`);
      return out;
    });
    for (const r of results) check(...r);
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} fel` : 'Allt stämmer');
  process.exit(failures ? 1 : 0);
})();
