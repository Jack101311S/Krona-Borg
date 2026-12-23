// Kontrollerar de egna båtarna: bygge vid hamnen, platser, last, förluster och hur de syns.
// Kör: node tests/boats-check.js [--shots mapp]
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
    const page = await (await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: shots ? 2 : 1 })).newPage();
    page.on('pageerror', e => check('inga fel i spelet', false, e.stack));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startNewBtn');
    const photo = async name => {
      await page.evaluate(() => { for (let i = 0; i < 3; i++) drawOnce(); });
      if (shots) await page.screenshot({ path: path.join(shots, name) });
    };

    const rules = await page.evaluate(() => {
      const draw = View3D.render;
      View3D.render = () => {};
      window.drawOnce = () => draw(0.016);
      const C = Math.floor(CONFIG.gridSize / 2);
      const out = {};
      state = createNewState(4242);
      paused = true;
      for (const t of state.tiles.flat()) {
        const sea = Math.max(Math.abs(t.x - C), Math.abs(t.y - C)) > 12;
        Object.assign(t, { terrain: sea ? 'water' : 'grass', river: false, soil: 1, building: null, chop: null, sprout: null });
      }
      placeBuilding(C, C, 'castle');
      paused = true;
      state.match = { room: 'prov', start: Date.now() - 1e6, foe: 'Birka', simmed: 0, log: [], over: null };
      Object.assign(state, { gold: 200, wood: 100, bread: 100, stone: 50, turn: 9 });
      castleTile().building.stock = { wood: 100, bread: 100, stone: 50 };
      settleStores();
      const put = (type, x, y, more = {}) => {
        for (const [px, py] of footprint(C + x, C + y, type, 0).slice(1)) state.tiles[py][px].building = { type: 'part', at: { x: C + x, y: C + y }, level: 1, hp: 1, maxHp: 1 };
        state.tiles[C + y][C + x].building = { type, level: 1, hp: 100, maxHp: 100, rot: 0, ...more };
      };
      out.noHarbor = boatProblem('troop');
      put('harbor', 2, 12);
      for (let i = 0; i < 5; i++) put('house', -8 + i * 3, -6, { folk: Array.from({ length: 4 }, newResident) });
      syncPop(state);
      for (let i = 0; i < 8; i++) addUnit('sword');
      rebuildVillagers(state);
      window.C = C;

      out.noBoat = rivalRaidProblem(state.units.slice(0, 2), 'led');
      const wood = state.wood, gold = state.gold;
      out.built = buildBoat('troop');
      out.cost = [wood - state.wood, gold - state.gold];
      out.busy = boatProblem('cargo');
      out.early = freeBoats('troop').length;
      updateBoats(BOATS.troop.secs + 1);
      out.done = freeBoats('troop').length;
      out.tooMany = rivalRaidProblem(state.units, 'led');
      buildBoat('cargo');
      updateBoats(BOATS.cargo.secs + 1);
      return out;
    });
    check('utan hamn byggs ingen båt', rules.noHarbor === 'Bygg en hamn först');
    check('utan truppskepp seglar ingen', rules.noBoat === 'Bygg ett truppskepp i hamnen');
    check('båten kostar virke och guld', rules.built && rules.cost[0] === 30 && rules.cost[1] === 15, rules.cost.join());
    check('hamnen bygger en båt i taget', rules.busy === 'Hamnen bygger redan en båt');
    check('båten är klar först när tiden gått', rules.early === 0 && rules.done === 1);
    check('ett truppskepp tar sju soldater', rules.tooMany === 'Truppskeppen rymmer högst 7 soldater', rules.tooMany);

    await page.evaluate(() => { openTileSheet(C + 2, C + 12); });
    await photo('hamnen.png');
    await page.evaluate(() => { openMatchSheet(); });
    await page.click('[data-raid="sword:1"]');
    await photo('skicka.png');
    const calm = await page.evaluate(() => {
      const btn = document.getElementById('raidSendBtn'), start = state.match.start;
      const look = () => { updateMatchBar(); return `${btn.disabled} ${btn.textContent}`; };
      state.match.start = matchNow() - MATCH.calmMinutes * 60000 + 2500;
      const before = look();
      state.match.start = start;
      return [before, look()];
    });
    check('knappen låses upp när freden är slut, även med rutan öppen', calm[0] === 'true Fred i 0:03 till' && calm[1] === 'false Skicka 1 soldat', calm.join(' → '));
    await page.evaluate(() => { closeAllDrawers(); View3D.focusOn(C + 3, C + 14); });
    await photo('vid-hamnen.png');

    const raid = await page.evaluate(() => {
      const out = {};
      const ids = state.units.slice(0, 7).map(u => u.id);
      const letter = sendRivalRaid(ids, 'loot', 'Birka', 1);
      out.boats = letter.boats;
      out.left = freeBoats('troop').length + freeBoats('cargo').length;
      out.berths = state.boats.filter(b => b.away === letter.id).length;
      receiveRivalReport({ v: 1, kind: 'report', id: letter.id, survivors: [{ i: 0, hp: 50 }], loot: {}, captives: 0 });
      out.back = freeBoats('troop').length + freeBoats('cargo').length;
      const again = sendRivalRaid([state.units[0].id], 'loot', 'Birka', 1);
      receiveRivalReport({ v: 1, kind: 'report', id: again.id, survivors: [], loot: {}, captives: 0 });
      out.lost = state.boats.length;
      out.cheat = cleanBoats({ troop: 99, cargo: 1e9 }, 3);
      out.old = cleanBoats(undefined, 9);

      // En räd hit med ett truppskepp och en varubåt: båda lägger till, bytet stannar vid det som får plats
      state.units = [];
      state.gold = 200;
      state.ships = [];
      receiveRivalRaid({ ...letter, id: 'rprov12345', units: letter.units });
      const r = state.rivalRaids[0];
      updateRivalRaids();
      out.kinds = state.ships.map(s => s.kind).join();
      out.crew = state.ships.map(s => s.crew).join();
      const mid = state.ships[0];
      for (const s of state.ships) s.t = s.secs * 0.97;
      window.at = mid.land;
      out.hold = shipRoom(r);
      return out;
    });
    check('båtarna följer med räden', raid.boats.troop === 1 && raid.boats.cargo === 1 && raid.left === 0 && raid.berths === 2);
    check('överlever någon kommer båtarna hem', raid.back === 2);
    check('stupar alla är båtarna förlorade', raid.lost === 0);
    check('påhittade antal sänks till taket', raid.cheat.troop === 3 && raid.cheat.cargo === 2);
    check('ett brev utan båtar får truppskepp nog', raid.old.troop === 2 && raid.old.cargo === 0);
    check('soldaterna seglar i truppskeppet', raid.kinds === 'troop,cargo' && raid.crew === '7,0', `${raid.kinds} ${raid.crew}`);
    check('lasten är summan av båtarna', raid.hold === 200, raid.hold);
    await page.evaluate(() => View3D.focusOn(at.x, at.y));
    await photo('fiendens-skepp.png');

    const fight = await page.evaluate(() => {
      let most = 0;
      const r = state.rivalRaids[0];
      for (let t = 0; t < 400 && state.rivalRaids.length && !state.defeat; t += 0.1) { simulate(0.1); most = Math.max(most, r.phase === 'ashore' ? r.loot ? sumGoods(r.loot) : 0 : 0); }
      const report = takeOutbox().find(l => l.kind === 'report' && l.id === 'rprov12345');
      return { most, loot: report && sumGoods(report.loot), out: state.ships.map(s => s.phase).join() };
    });
    check('bytet är aldrig mer än båtarna rymmer', fight.loot > 0 && fight.loot <= 200, fight.loot);
    check('båda båtarna seglar hem', fight.out === 'out,out', fight.out);
    await page.evaluate(() => { const p = shipPos(state.ships[1]); View3D.focusOn(Math.round(p.x), Math.round(p.y)); });
    await photo('hem-med-byte.png');
  } finally {
    await browser.close();
  }
  console.log(failures ? `\n${failures} fel` : '\nAllt stämmer');
  process.exit(failures ? 1 : 0);
})();
