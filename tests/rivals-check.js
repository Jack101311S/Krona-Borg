// Kontrollerar räder mellan två riken: två sidor är två telefoner, och bara breven (JSON) går mellan dem.
// Kör: node tests/rivals-check.js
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
  const phone = async label => {
    const page = await (await browser.newContext({ viewport: { width: 600, height: 400 } })).newPage();
    page.on('pageerror', e => check(`inga fel hos ${label}`, false, e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startNewBtn');
    await page.evaluate(() => {
      const C = 56;
      window.T = {
        // En ö av gräs med hav runt om, borg i mitten, hamn, hus med folk och soldater
        fresh({ soldiers = 0, houses = 6 } = {}) {
          state = createNewState();
          paused = true;
          selectedBuildId = null;
          for (const t of state.tiles.flat()) {
            const sea = Math.max(Math.abs(t.x - C), Math.abs(t.y - C)) > 12;
            Object.assign(t, { terrain: sea ? 'water' : 'grass', river: false, soil: 1, building: null, chop: null, sprout: null });
          }
          placeBuilding(C, C, 'castle');
          paused = true;
          const put = (type, x, y, more = {}) => {
            const d = BUILD_DEFS[type];
            for (const [px, py] of footprint(C + x, C + y, type, 0).slice(1)) state.tiles[py][px].building = { type: 'part', at: { x: C + x, y: C + y }, level: 1, hp: 1, maxHp: 1 };
            state.tiles[C + y][C + x].building = { type, level: 1, hp: d.maxHp, maxHp: d.maxHp, rot: 0, ...more };
          };
          put('harbor', 6, 6);
          put('warehouse', -6, 6);
          for (let i = 0; i < houses; i++) put('house', -8 + i * 3, -6, { folk: Array.from({ length: 4 }, newResident) });
          Object.assign(state, { gold: 60, wood: 100, bread: 100, stone: 50, turn: 9, seasonIdx: 1 });
          syncPop(state);
          for (let i = 0; i < soldiers; i++) addUnit('sword');
          state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: `t${i}`, type, left: 0 }));
          rebuildVillagers(state);
        },
        run(secs, stop = () => false) {
          let t = 0;
          for (; t < secs && !stop() && !state.defeat; t += 0.1) simulate(0.1);
          return t;
        }
      };
    });
    return page;
  };
  try {
    const [a, b] = await Promise.all([phone('anfallaren'), phone('försvararen')]);
    const send = (mission, n) => a.evaluate(([mission, n]) => {
      const before = { pop: state.pop, free: getWorkforce().free, home: state.units.length, gold: state.gold };
      const letter = sendRivalRaid(state.units.slice(0, n).map(u => u.id), mission, 'Birka <b>');
      return { before, letter: JSON.stringify(letter), pop: state.pop, free: getWorkforce().free, home: state.units.length, away: awaySoldiers() };
    }, [mission, n]);
    // Spelar tills svarsbrevet är skrivet
    const defend = letter => b.evaluate(text => {
      const before = { pop: state.pop, gold: state.gold };
      const ok = receiveRivalRaid(JSON.parse(text));
      const again = receiveRivalRaid(JSON.parse(text));
      T.run(1);
      const sighted = state.ships.filter(s => s.raid).length;
      const banner = (updateHud(), document.getElementById('warnBanner').textContent);
      const landedAfter = T.run(200, () => state.enemies.length > 0);
      const landed = state.enemies.length;
      T.run(600, () => state.outbox?.length > 0);
      return { ok, again, sighted, banner, landedAfter, landed, defeat: state.defeat || null, before, pop: state.pop, letters: takeOutbox().map(l => JSON.stringify(l)), raids: state.rivalRaids.length };
    }, letter);
    const receive = letter => a.evaluate(text => {
      const before = { pop: state.pop, gold: state.gold, units: state.units.length };
      const result = receiveRivalReport(JSON.parse(text));
      const after = { pop: state.pop, gold: state.gold, units: state.units.length, away: awaySoldiers(), hp: state.units.map(u => u.hp) };
      const twice = receiveRivalReport(JSON.parse(text));
      return { before, result, after, twice, still: state.gold === after.gold && state.units.length === after.units };
    }, letter);

    // 1. Plundring mot en by utan soldater
    await a.evaluate(() => T.fresh({ soldiers: 6 }));
    await b.evaluate(() => T.fresh());
    let s = await send('loot', 4);
    check('soldaterna lämnar byn men är kvar som invånare', s.home === 2 && s.away === 4 && s.pop === s.before.pop && s.free === s.before.free);
    let d = await defend(s.letter);
    check('brevet tas emot en gång', d.ok && !d.again);
    check('skeppen syns i förväg', d.sighted >= 1 && d.landedAfter > 40, `landar efter ${Math.round(d.landedAfter)} s`);
    check('namnet i varningen är rensat', d.banner.includes('Birka b') && !d.banner.includes('<'), d.banner);
    check('alla soldater landstiger', d.landed === 4, d.landed);
    check('ett svarsbrev skrivs och räden är över', d.letters.length === 1 && d.raids === 0 && !d.defeat);
    let r = await receive(d.letters[0]);
    const rep = JSON.parse(d.letters[0]);
    check('de överlevande kommer hem', r.after.units === 2 + rep.survivors.length && r.after.away === 0, `${rep.survivors.length} av 4`);
    check('stupade försvinner ur folkmängden', r.before.pop - r.after.pop === 4 - rep.survivors.length);
    check('bytet kommer med hem', rep.survivors.length === 0 || r.after.gold - r.before.gold === rep.loot.gold && rep.loot.gold > 0 && r.result.loot.gold === rep.loot.gold, JSON.stringify(rep.loot));
    check('samma svar två gånger ger inget extra', r.twice === null && r.still);

    // 2. Starkt försvar: soldat mot soldat
    await a.evaluate(() => T.fresh({ soldiers: 3 }));
    await b.evaluate(() => T.fresh({ soldiers: 12 }));
    s = await send('castle', 3);
    d = await defend(s.letter);
    r = await receive(d.letters[0]);
    check('tre soldater fäller inte en borg med tolv försvarare', !d.defeat && r.result.dead === 3, `${r.result.dead} stupade`);

    // 3. Stormning mot en oförsvarad borg
    await a.evaluate(() => T.fresh({ soldiers: 21 }));
    await b.evaluate(() => T.fresh());
    s = await send('castle', 21);
    d = await defend(s.letter);
    r = d.letters[0] ? await receive(d.letters[0]) : {};
    check('borgen kan falla', d.defeat === 'castle' && r.result?.castle === true, `kvar: ${r.result?.home}`);

    // 4. Rövade invånare flyttar med hem
    await a.evaluate(() => { T.fresh({ soldiers: 3, houses: 6 }); for (let i = 0; i < 3; i++) removeResident(state, homeListOf(state)[0]); trimUnits(state); });
    await b.evaluate(() => T.fresh());
    s = await send('kidnap', 3);
    d = await defend(s.letter);
    r = await receive(d.letters[0]);
    const cap = JSON.parse(d.letters[0]);
    check('rövade invånare flyttar till anfallaren', cap.captives > 0 && r.result.captives > 0, `${cap.captives} tagna, ${r.result.captives} fick plats`);

    // 5. Sjörövarna går före, och räden överlever att spelet stängs
    const wait = await b.evaluate(text => {
      T.fresh();
      state.turn = CONFIG.raids.firstTurn - 5;
      receiveRivalRaid(JSON.parse(text));
      T.run(3);
      const early = state.ships.filter(x => x.raid).length;
      state.turn = 9;
      T.run(20);
      const sailing = state.ships.filter(x => x.raid).length;
      saveGame(true);
      state = null;
      const loaded = loadGame();
      paused = true;
      T.run(300, () => state.enemies.some(e => e.raid));
      return { early, sailing, loaded, landed: state.enemies.filter(e => e.raid).length };
    }, s.letter.replace(/"id":"[^"]+"/, '"id":"rsparfil1"'));
    check('en spelares räd väntar när sjörövarna är nära', wait.early === 0 && wait.sailing > 0);
    check('en räd på väg finns kvar efter att spelet laddats', wait.loaded && wait.landed === 3, wait.landed);

    // 6. Orimliga brev
    const bad = await b.evaluate(() => {
      T.fresh();
      const base = { v: 1, kind: 'raid', id: 'rtest0001', name: 'X', mission: 'loot' };
      const no = [
        null, {}, { ...base, units: [] }, { ...base, units: 'sword' },
        { ...base, units: Array(22).fill({ type: 'sword', hp: 1 }) },
        { ...base, units: [{ type: 'drake', hp: 1 }] },
        { ...base, units: [{ type: 'constructor', hp: 1 }] },
        { ...base, mission: 'flee', units: [{ type: 'sword', hp: 1 }] },
        { ...base, id: '<img>', units: [{ type: 'sword', hp: 1 }] }
      ].map(l => receiveRivalRaid(l));
      const strong = receiveRivalRaid({ ...base, units: [{ type: 'sword', hp: 1e9, armorBonus: 999, atk: 999 }] });
      const u = state.rivalRaids[0].units[0];
      return { none: no.every(x => x === false), strong, hp: u.hp, keys: Object.keys(u).join() };
    });
    check('trasiga brev avvisas', bad.none);
    check('för starka soldater sänks till reglernas värden', bad.strong && bad.hp === 140 && bad.keys === 'type,hp', bad.hp);
    const fake = await a.evaluate(() => {
      T.fresh({ soldiers: 2 });
      const l = sendRivalRaid(state.units.map(u => u.id), 'loot', 'A');
      const gold = state.gold;
      const res = receiveRivalReport({ v: 1, kind: 'report', id: l.id, survivors: [{ i: 0, hp: 1e9 }, { i: 0, hp: 5 }, { i: 7, hp: 5 }], loot: { gold: 1e9 }, captives: 1e9 });
      return { home: res.home, hp: Math.max(...state.units.map(u => u.hp)), gold: state.gold - gold };
    });
    check('ett påhittat svar kan inte ge fler soldater eller obegränsat byte', fake.home === 1 && fake.hp <= 140 && fake.gold <= 400, JSON.stringify(fake));
  } finally {
    await browser.close();
  }
  console.log(failures ? `\n${failures} fel` : '\nAllt stämmer');
  process.exit(failures ? 1 : 0);
})();
