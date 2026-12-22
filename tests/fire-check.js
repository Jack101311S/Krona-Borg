// Kontrollerar bränder i det riktiga spelet: start, spridning, släckning, brandkår, ruiner och sparfiler.
// Kör: node tests/fire-check.js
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
      const C = 56;
      const at = (x, y) => state.tiles[C + y][C + x];
      function fresh(stock = {}) {
        state = createNewState();
        paused = true;
        for (const t of state.tiles.flat()) Object.assign(t, { terrain: 'grass', soil: 1, building: null, chop: null, sprout: null });
        placeBuilding(C, C, 'castle');
        paused = true;
        Object.assign(state, { taxRate: 0, turn: 9, seasonIdx: 1, gold: 100, wood: 100, stone: 100, bread: 100 }, stock);
        noPath.clear();
        econMemo = null;
      }
      function put(type, x, y, more = {}) {
        const d = BUILD_DEFS[type];
        for (const [px, py] of footprint(C + x, C + y, type, 0).slice(1)) state.tiles[py][px].building = { type: 'part', at: { x: C + x, y: C + y }, level: 1, hp: 1, maxHp: 1 };
        return at(x, y).building = { type, level: 1, hp: d.maxHp, maxHp: d.maxHp, rot: 0, ...more };
      }
      const people = n => Array.from({ length: n }, newResident);
      const settle = () => { syncPop(state); rebuildVillagers(state); };
      const run = (secs, stop = () => false) => { let t = 0; for (; t < secs && !stop(); t += 0.1) { econMemo = null; updateVillagers(0.1); updateFires(0.1); } return t; };
      const done = b => () => !isBurning(b);
      simQuiet = true;

      // Utan vatten brinner huset ner och blir en ruin, och de boende flyttar
      fresh();
      const home = put('house', 6, 0, { folk: people(4), pantry: { bread: 5 } });
      const other = put('house', 6, 5, { folk: [] });
      settle();
      check('huset går att tända', igniteBuilding(C + 6, C) && isBurning(home));
      check('ingen arbetar i ett brinnande hus', (() => { const s = put('bakery', 12, 0); igniteBuilding(C + 12, C); const w = wantedWorkers(s); at(12, 0).building = null; return w === 0; })());
      const secs = run(400, done(home));
      check('utan vatten blir huset en ruin', isRuin(home) && home.fire.char === 1, `${Math.round(secs)} s`);
      check('de boende flyttar till ett ledigt hus', !home.folk.length && other.folk.length + state.castle && other.folk.length > 0, other.folk.length);
      check('ruinen räknas inte som bygge eller bostad', !buildSites().length && !homeListOf(state).some(h => h.b === home) && flammable(home) === 0);
      check('ruinens ruta visar att den går att bygga upp', (() => { openTileSheet(C + 6, C); const ok = Boolean(document.getElementById('rebuildBtn')) && !/undefined|NaN/.test(document.getElementById('rebuildBtn').textContent); closeAllDrawers(); return ok; })());
      const wood = state.wood;
      check('ruinen byggs upp för halva priset', rebuildRuin(C + 6, C) && Math.round(wood - state.wood) === Math.ceil(BUILD_DEFS.house.cost.wood / 2) && home.build && !isRuin(home) && !home.fire, wood - state.wood);
      run(400, () => !home.build);
      check('ruinen blir ett helt hus igen', !home.build && home.hp === home.maxHp);

      // Flamsäkert
      fresh();
      put('wall', 3, 0); put('road', 4, 0); put('well', 5, 0);
      check('mur, väg, brunn och borg brinner inte', ![[3, 0], [4, 0], [5, 0], [0, 0]].some(([x, y]) => igniteBuilding(C + x, C + y)));

      // Släckning: hur det går i snitt. Brandkåren ska vara klart bättre än invånarna, och de bättre än ingen alls.
      function trial(kind, wet) {
        fresh();
        const b = put('house', 8, 0, { folk: people(3) });
        for (const [x, y] of [[8, 4], [5, 3], [11, 3], [5, -3]]) put('house', x, y, { folk: people(3) });
        if (wet === 'well') put('well', 10, 2);
        if (wet === 'river') for (let y = -8; y <= 8; y++) at(11, y).terrain = 'water';
        if (wet === 'far') put('well', 17, 6);
        if (kind === 'brigade') put('firehouse', 5, 8);
        settle();
        igniteBuilding(C + 8, C, FIRE.raidHeat);
        const secs = run(300, done(b));
        return { saved: !isRuin(b), char: b.fire?.char ?? 0, secs };
      }
      const mean = (kind, wet, n = 5) => {
        const all = Array.from({ length: n }, () => trial(kind, wet));
        return { char: all.reduce((s, r) => s + r.char, 0) / n, saved: all.filter(r => r.saved).length, secs: all.reduce((s, r) => s + r.secs, 0) / n };
      };
      const say = m => `${m.saved} av 5 räddade, ${Math.round(m.char * 100)} % uppbrunnet, ${Math.round(m.secs)} s`;
      const dry = mean('folk', 'none'), well = mean('folk', 'well'), river = mean('folk', 'river'), far = mean('folk', 'far'), pros = mean('brigade', 'well'), prosFar = mean('brigade', 'far');
      check('utan vatten räddas inget hus', dry.saved === 0, say(dry));
      check('invånarna släcker från en brunn', well.saved >= 4 && well.char < dry.char, say(well));
      check('invånarna släcker från en flod', river.saved >= 4, say(river));
      check('långt till vattnet går det sämre', far.char > well.char, say(far));
      check('brandkåren är bättre än invånarna', pros.char < well.char && prosFar.char < far.char, `${say(pros)}; långt från vatten: ${say(prosFar)}`);

      // Alla går tillbaka till sitt efteråt
      check('ingen blir kvar i släckningen', (() => { run(5); return !villagers.some(v => v.duty || v.rig || v.carry === 'bucket' || v.carry === 'water'); })());

      // Ett sotigt hus repareras
      fresh();
      const sooty = put('house', 6, 0, { hp: 60 });
      sooty.fire = { heat: 0, char: 0.4, wet: 0, out: true };
      repairBuilding(C + 6, C);
      check('reparation tar bort sot och hål', !sooty.fire && sooty.hp === sooty.maxHp);
      closeAllDrawers();

      // Spridning: intill oftare än över en väg
      function spread(gap) {
        let n = 0;
        for (let i = 0; i < 40; i++) {
          fresh();
          const a = put('house', 6, 0), b = put('house', 6 + gap, 0);
          villagers = [];
          igniteBuilding(C + 6, C, 0.5);
          for (let t = 0; t < 200 && isBurning(a); t += 0.25) updateFires(0.25);
          if (b.fire) n++;
        }
        return n;
      }
      const close = spread(1), apart = spread(2), away = spread(3);
      check('elden sprider sig intill oftare än över en ruta', close > apart && close > 15 && away === 0, `${close}, ${apart} och ${away} av 40`);

      // Olyckor: inga de första åren, fler på sommaren, färre nära en brandkår
      function accidents(turn, seasonIdx, guard) {
        fresh();
        for (let i = 0; i < 10; i++) put('smithy', 4 + i % 5, 3 + Math.floor(i / 5) * 2, { wanted: 0 });
        if (guard) put('firehouse', 5, 8, {});
        put('house', 2, 8, { folk: people(5) });
        settle();
        Object.assign(state, { turn, seasonIdx });
        let n = 0;
        for (let i = 0; i < 1500; i++) { startFires(); for (const t of burningTiles()) { n++; delete t.building.fire; } }
        return n;
      }
      const early = accidents(20, 1), summer = accidents(105, 1), winter = accidents(121, 3), guarded = accidents(105, 1, true);
      check('olyckor händer efter de lugna åren, mest på sommaren och minst nära brandkåren', early === 0 && summer > winter * 2 && guarded < summer * 0.6, `lugna år ${early}, sommar ${summer}, vinter ${winter}, med brandkår ${guarded}`);

      // Rånare tänder eld och springer
      fresh();
      const barn = put('house', 6, 0);
      const e = { id: 'e1', x: C + 6, y: C + 1, hp: 50, maxHp: 50, atkCd: 0, mission: 'burn', tx: C + 6, ty: C, homeX: 2, homeY: 2, wave: 1 };
      state.enemies = [e];
      raidHitBuilding(e, C + 6, C, true);
      check('rånare tänder eld på huset och flyr', isBurning(barn) && e.mission === 'flee');

      // En brand och en ruin överlever sparning, och allt går att rita
      fresh();
      put('firehouse', 5, 8);
      const lit = put('house', 6, 0), gone = put('townhouse', 9, 0, { folk: people(3) });
      igniteBuilding(C + 6, C, 0.6);
      burnDown(at(9, 0));
      settle();
      simQuiet = false;
      saveGame(true);
      const ok = loadGame();
      paused = true;
      check('brand och ruin finns kvar efter laddning', ok && isBurning(at(6, 0).building) && isRuin(at(9, 0).building));
      updateFires(2);
      View3D.render(0.016);
      check('allt ritas med eld, ruin och brandspruta', renderer.info.render.calls > 0);
      openTileSheet(C + 6, C);
      check('rutan säger att det brinner', document.body.textContent.includes('Det brinner'));
      closeAllDrawers();
      check('brandkåren har ikon och text', svgIcon('firehouse', 20) !== svgIcon('finns-inte', 20) && !/undefined|NaN/.test(BUILD_DEFS.firehouse.shortDesc));
      return out;
    });
    for (const r of results) check(...r);
  } finally {
    await browser.close();
  }
  console.log(failures ? `${failures} fel` : 'Allt stämmer');
  process.exit(failures ? 1 : 0);
})();
