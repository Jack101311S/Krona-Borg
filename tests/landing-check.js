// Kontrollerar landstigningen: en spelare styr sina soldater på en annan spelares ö. Två sidor är två telefoner,
// och bara JSON går mellan dem: brev, order och bilden av striden.
// Kör: node tests/landing-check.js [--shots mapp]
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
  const phone = async label => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: shots ? 2 : 1 })).newPage();
    page.on('pageerror', e => check(`inga fel hos ${label}`, false, e.stack));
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
      const draw = View3D.render;
      View3D.render = () => {};
      window.drawOnce = () => { for (let i = 0; i < 3; i++) onVisitDraw(() => draw(0.016)); };
      const onVisitDraw = fn => visit?.on ? onVisit(fn) : fn();
      const C = 56;
      window.T = {
        C,
        // En ö av gräs med hav runt om, borg i mitten, hamn, lager, skattkammare och hus med folk
        fresh({ soldiers = 0, archers = 0, wall = false } = {}) {
          state = createNewState(4242);
          visit = null;
          ordersSent = '';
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
          put('warehouse', -6, 6, { stock: { wood: 60, stone: 40 } });
          put('treasury', 5, -4);
          for (let i = 0; i < 5; i++) put('house', -8 + i * 3, -7, { folk: Array.from({ length: 4 }, newResident) });
          if (wall) for (let i = -3; i <= 4; i++) for (const [x, y] of [[i, -3], [i, 4], [-3, i], [4, i]]) if (!state.tiles[C + y][C + x].building) put('woodwall', x, y);
          goodsTick++;
          bumpRaidWalk();
          Object.assign(state, { gold: 60, wood: 100, bread: 100, stone: 50, turn: 9, seasonIdx: 1 });
          state.tiles[C][C].building.stock = { wood: 40, bread: 100, stone: 10 };
          settleStores();
          syncPop(state);
          for (let i = 0; i < soldiers; i++) addUnit('sword');
          for (let i = 0; i < archers; i++) addUnit('archer');
          state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: `t${i}`, type, left: 0 }));
          rebuildVillagers(state);
        }
      };
    });
    return page;
  };

  // Mot datorn: samma sak, men bilden och orderna går till den dolda sidan
  const computer = async () => {
    const page = await phone('spelaren mot datorn');
    await page.evaluate(() => {
      startBotMatch('easy');
      const early = { problem: matchRaidProblem(), hidden: visitBtn.hidden };
      placeMatchCastle();
      updateVisitButton();
      visitBtn.click();
      const s = visit.state;
      window.early = {
        ...early, shown: !visitBtn.hidden, on: visit.on, houses: s.tiles.flat().filter(t => t.building).length, castle: s.castle, clear: s.sight.includes(1),
        land: s.tiles.flat().filter(t => t.terrain !== 'water').length, title: document.getElementById('unitTitle').textContent
      };
      drawOnce();
      visitBtn.click();
      View3D.focusMap();
      drawOnce();
      const isle = View3D.project(56 - 0.6 * 112, 56 - 0.95 * 112);
      handleTap(isle);
      window.early.tapped = visit.on;
      leaveVisit();
      const c = state.castle;
      const spot = state.tiles.flat().filter(t => t.terrain === 'grass' && !t.building).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      spot[30].building = { type: 'harbor', level: 1, hp: 50, maxHp: 50, rot: 0 };
      state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: `t${i}`, type, left: 0 }));
      castleTile().building.folk = Array.from({ length: 21 }, newResident);
      syncPop(state);
      for (let i = 0; i < 21; i++) addUnit('sword');
      rebuildVillagers(state);
      window.skip = s => { state.match.simmed += s; state.match.start -= s * 1000; };
      sendMatchRaid(state.units.map(u => u.id));
      window.hurry = setInterval(() => { if (state.match && !state.match.over) skip(2); }, 250);
    });
    const early = await page.evaluate(() => window.early);
    check('ön syns från början, helt i dimma och utan hus', early.hidden && early.shown && early.on && early.land > 1000 && !early.houses && !early.castle && !early.clear, JSON.stringify(early));
    check('ett tryck på ön på andra sidan havet går dit', early.tapped);
    check('man får anfalla direkt, utan fred', early.problem === null);
    await page.waitForFunction(() => visit?.tick?.ph === 'ashore', null, { timeout: 90000 });
    const first = await page.evaluate(() => {
      enterVisit();
      const res = { units: visit.state.units.length, houses: Object.keys(visit.seen.houses).length, all: visit.truth.houses.size, clear: visit.state.sight.includes(1), dim: visit.state.sight.includes(0) };
      const at = [...visit.truth.houses.values()].find(h => h.split(',')[2] === 'castle').split(',').map(Number);
      giveOrders(visit.state.units.map(u => ({ u, k: 'storm', x: at[0], y: at[1] })));
      drawOnce();
      return res;
    });
    check('mot datorn: man ser sina soldater, och dimma där de inte är', first.units === 21 && first.clear && first.dim, `${first.houses} av ${first.all} hus syns`);
    if (shots) await page.screenshot({ path: path.join(shots, 'datorn.png') });
    await page.waitForFunction(() => state.match.over, null, { timeout: 90000 });
    check('mot datorn: borgen går att storma själv', await page.evaluate(() => state.match.over.won && state.match.over.reason === 'castle' && !document.body.classList.contains('visiting') && !visit));
  };

  try {
    const bot = computer().catch(e => check('matchen mot datorn kunde köras klart', false, e.stack));
    const [a, b] = await Promise.all([phone('anfallaren'), phone('försvararen')]);
    await a.evaluate(() => { window.out = []; matchLink = { orders: o => out.push(JSON.stringify(o)) }; });
    const biggest = { map: 0, tick: 0 };
    // Försvararen spelar en stund, och bilden och orderna går fram och tillbaka
    const step = async (secs = 0.5) => {
      const orders = await a.evaluate(() => out.splice(0));
      const sent = await b.evaluate(([orders, secs]) => {
        orders.forEach(o => receiveOrders(JSON.parse(o)));
        for (let t = 0; t < secs && !state.defeat; t += 0.1) simulate(0.1);
        const f = liveFrame();
        return { map: f?.map && JSON.stringify(f.map), tick: f && JSON.stringify(f.tick), letters: takeOutbox().map(l => JSON.stringify(l)), defeat: state.defeat || null };
      }, [orders, secs]);
      for (const k of ['map', 'tick']) biggest[k] = Math.max(biggest[k], sent[k]?.length || 0);
      await a.evaluate(({ map, tick }) => { if (map) receiveLive('map', JSON.parse(map)); if (tick) receiveLive('tick', JSON.parse(tick)); updateVisitButton(); }, sent);
      return sent;
    };
    const until = async (secs, done, stepSecs = 0.5) => {
      for (let t = 0; t < secs; t += stepSecs) {
        const s = await step(stepSecs);
        if (s.letters.length || s.defeat || await done()) return { ...s, t };
      }
      return { timeout: true, letters: [] };
    };
    const start = async (mine, theirs, beach = null) => {
      await a.evaluate(o => T.fresh(o), mine);
      await b.evaluate(o => T.fresh(o), theirs);
      const letter = await a.evaluate(() => JSON.stringify(sendRivalRaid(state.units.map(u => u.id), 'led', 'Birka')));
      await b.evaluate(l => receiveRivalRaid(JSON.parse(l)), letter);
      await step(1);
      await step(1);
      if (beach) await a.evaluate(([x, y]) => chooseBeach(T.C + x, T.C + y), beach);
      return until(200, () => a.evaluate(() => visit?.tick?.ph === 'ashore'));
    };
    const order = (k, x, y, n = 99) => a.evaluate(([k, x, y, n]) => giveOrders(visit.state.units.slice(0, n).map(u => ({ u, k, x: x == null ? undefined : T.C + x, y: y == null ? undefined : T.C + y }))), [k, x, y, n]);
    const report = async s => a.evaluate(l => receiveRivalReport(JSON.parse(l)), s.letters[0]);

    // 1. Bilden, valet av strand och plundring
    let s = await start({ soldiers: 6 }, {}, [-12, 3]);
    const seen = await a.evaluate(() => ({ units: visit.state.units.length, castle: visit.state.tiles[T.C][T.C].building?.type, houses: visit.state.tiles.flat().filter(t => t.building && t.building.type !== 'part').length, own: state.units.length, x: Math.max(...visit.state.units.map(u => u.x)) - T.C }));
    const real = await b.evaluate(() => state.tiles.flat().filter(t => t.building && t.building.type !== 'part').length);
    check('anfallaren ser sina soldater, men inte borgen inne i dimman', seen.units === 6 && !seen.castle && seen.houses < real && seen.own === 0, `${seen.houses} av ${real} hus`);
    check('skeppen lägger till vid den valda stranden', seen.x < -8, `x ${seen.x}`);
    if (shots) {
      await a.evaluate(() => { enterVisit(); renderUnitPanel(); drawOnce(); });
      await a.screenshot({ path: path.join(shots, 'i-land.png') });
      await a.evaluate(() => leaveVisit());
    }

    await order('move', -9, 0);
    s = await until(60, () => b.evaluate(() => state.enemies.every(e => !e.order)));
    check('soldaterna går dit man skickar dem', await b.evaluate(() => state.enemies.some(e => e.x === T.C - 9 && e.y === T.C)), `${s.t} s`);
    await step(5);
    const quiet = await b.evaluate(() => state.enemies.every(e => !e.order) && !state.rivalRaids[0].alone);
    check('de står kvar tills nästa order', quiet);

    const stock = () => b.evaluate(() => sumGoods(state.tiles[T.C + 6][T.C - 6].building.stock));
    const before = await stock();
    await order('loot', -6, 6);
    s = await until(120, () => a.evaluate(() => sumGoods(visit.tick.loot) >= 45));
    const after = await stock();
    check('plundrade varor bärs från lagret till skeppen', !s.timeout && after < before, `lagret ${Math.round(before)} till ${Math.round(after)} på ${s.t} s`);
    const sums = await b.evaluate(() => { const st = {}; for (const p of goodsPlaces(state).stores) for (const [k, n] of Object.entries(p.b.stock || {})) st[k] = (st[k] || 0) + n; return STOCK_KEYS.every(k => Math.abs((st[k] || 0) - (state[k] || 0)) < 1); });
    check('summan i toppraden stämmer med lagren', sums);

    // Invånare rövas bort, hus bränns, och alla seglar hem
    await order('loot', -8, -7, 1);
    await order('burn', -2, -7, 6);
    await a.evaluate(() => giveOrders([{ u: visit.state.units[0], k: 'loot', x: T.C - 8, y: T.C - 7 }]));
    s = await until(90, () => b.evaluate(() => isBurning(state.tiles[T.C - 7][T.C - 2].building) && state.rivalRaids[0].captives > 0));
    check('ett hus brinner och en invånare är tagen', !s.timeout && await a.evaluate(() => Boolean(visit.state.tiles[T.C - 7][T.C - 2].building.fire) && visit.tick.cap === 1), `${s.t} s`);
    if (shots) {
      await a.evaluate(() => { enterVisit(); View3D.focusOn(T.C - 4, T.C - 5); renderUnitPanel(); drawOnce(); });
      await a.screenshot({ path: path.join(shots, 'brand.png') });
      await a.evaluate(() => leaveVisit());
    }
    await order('home');
    s = await until(150, () => false);
    let r = s.letters.length ? await report(s) : {};
    const memory = await a.evaluate(() => {
      endVisitRaid();
      const burnt = visit.state.tiles[T.C - 7][T.C - 2].building;
      return { store: visit.state.tiles[T.C + 6][T.C - 6].building?.type, burnt: Boolean(burnt), fire: burnt ? isBurning(burnt) : false, dark: !visit.state.sight.includes(1), units: visit.state.units.length, castle: visit.state.castle };
    });
    check('efter räden ligger dimman tät, men hus man sett finns kvar', memory.store === 'warehouse' && memory.burnt && !memory.fire && memory.dark && !memory.units, JSON.stringify(memory));
    check('alla kommer hem med bytet', r.home === 6 && sumOf(r.loot) >= 45 && r.captives === 1, JSON.stringify(r));

    // 2. Mur, försvarare och borgen
    s = await start({ soldiers: 18, archers: 3 }, { soldiers: 3, wall: true });
    await a.evaluate(() => { giveOrders(visit.state.units.map(u => ({ u, k: 'hit', t: visit.tick.foe[0][0] }))); });
    s = await until(150, () => b.evaluate(() => state.units.length <= 2));
    check('man kan anfalla en utvald försvarare', !s.timeout, `${s.t} s`);
    await order('storm', 0, 0);
    if (shots) {
      await until(25, () => b.evaluate(() => state.enemies.some(e => tileGap(e, state.castle) < 3)));
      await a.evaluate(() => { enterVisit(); visit.tool = 'storm'; View3D.focusOn(T.C, T.C + 1); renderUnitPanel(); drawOnce(); });
      await a.screenshot({ path: path.join(shots, 'storma.png') });
      await a.evaluate(() => leaveVisit());
      await b.evaluate(() => { View3D.focusOn(T.C, T.C + 1); drawOnce(); });
      await b.screenshot({ path: path.join(shots, 'forsvararen.png') });
    }
    s = await until(300, () => false);
    check('de bryter igenom muren och fäller borgen', s.defeat === 'castle', `${s.t} s`);

    // Det som ändras i dimman märks först när någon ser dit
    const fogged = await a.evaluate(() => {
      T.fresh();
      visit = openVisit();
      const s = visit.state, C = T.C, pack = (x, y, type) => [`${x},${y}`, [x, y, type, 0, 1, 100, '', '', '', 0].join()];
      const look = (x, y, houses) => { lookAround(s, [{ x, y, r: 4 }]); revealSeen(visit, new Map(houses), new Map()); };
      const at = (x, y) => s.tiles[y][x].building?.type || null;
      const out = [];
      look(C, C, [pack(C, C, 'house'), pack(C + 20, C, 'house')]);
      out.push(at(C, C), at(C + 20, C));
      look(C + 20, C, [pack(C + 20, C, 'house')]);
      out.push(at(C, C), at(C + 20, C));
      look(C, C, []);
      out.push(at(C, C), at(C + 20, C));
      return out.join();
    });
    check('ett rivet hus står kvar i minnet tills man ser platsen igen', fogged === 'house,,house,house,,house', fogged);

    // 3. Ingen styr: de plundrar på egen hand och kommer hem
    s = await start({ soldiers: 4 }, {});
    s = await until(400, () => false);
    r = s.letters.length ? await report(s) : {};
    check('utan order plundrar de själva och seglar hem', r.home === 4 && r.loot.gold > 0, JSON.stringify(r));

    // 4. Tiden vid stranden tar slut, och stupade lämnar bytet
    s = await start({ soldiers: 4 }, {});
    await order('move', 0, 9);
    s = await until(480, () => false, 2);
    r = s.letters.length ? await report(s) : {};
    check('när tiden är ute seglar skeppen hem', r.home === 4 && s.t > 330 && s.t < 430, `${s.t} s`);

    s = await start({ soldiers: 1 }, {});
    await b.evaluate(() => { state.rivalRaids[0].loot = { stone: 30 }; state.enemies[0].hp = 0; state.enemies = []; window.had = state.stone; });
    s = await step(1);
    check('stupar alla får byn tillbaka sina varor', JSON.parse(s.letters[0]).survivors.length === 0 && await b.evaluate(() => state.stone - had) > 25);

    // 5. Omladdning hos den som anfalls: orderna finns kvar och bilden kommer tillbaka
    s = await start({ soldiers: 5 }, {});
    await order('loot', -6, 6);
    await step(3);
    const kept = await b.evaluate(() => { saveGame(true); state = null; liveBase = null; loadGame(); paused = true; return state.enemies.every(e => e.order?.k === 'loot'); });
    const again = await step(1);
    check('en omladdning tappar varken order eller bild', kept && Boolean(again.map));

    // 6. Orimliga order
    const bad = await b.evaluate(() => {
      const raid = state.rivalRaids[0], id = raid.id;
      const was = JSON.stringify(state.enemies.map(e => e.order));
      for (const m of [null, {}, { id: 'x', units: {} }, { id, units: 'x' }, { id, units: { 0: { n: 99, k: 'constructor', x: 1, y: 1 } } }, { id, units: { 0: { n: 99, k: 'move', x: 1e9, y: 0.5 } } }, { id, units: { 0: { n: 1, k: 'home' } } }, { id, land: { n: 99, x: 'a', y: null } }]) receiveOrders(m);
      return was === JSON.stringify(state.enemies.map(e => e.order));
    });
    check('trasiga och gamla order ändrar ingenting', bad);

    // 7. Knapparna och trycken på skärmen
    const taps = await a.evaluate(() => {
      out.length = 0;
      visitBtn.click();
      const at = (x, y) => { drawOnce(); const p = View3D.project(T.C + x + 0.5, T.C + y + 0.5, 0.05); return { x: p.x, y: p.y }; };
      const own = state;
      const res = { on: visit.on, picked: selectedUnitIds.size, panel: document.getElementById('unitPanel').classList.contains('visible') };
      [...document.querySelectorAll('#multiTileActions button')].find(x => x.textContent === 'Bränn').click();
      View3D.focusOn(T.C - 5, T.C - 5);
      drawOnce();
      handleTap(at(-5, -7));
      res.burn = JSON.parse(out.at(-1) || '{}').units?.[0];
      handleTap(at(-6, -3));
      res.move = JSON.parse(out.at(-1) || '{}').units?.[0];
      visitBtn.click();
      return { ...res, off: visit.on === false, own: state === own };
    });
    check('knappar och tryck blir order', taps.on && taps.picked === 5 && taps.panel && taps.burn?.k === 'burn' && taps.move?.k === 'move' && taps.off && taps.own, JSON.stringify(taps));
    console.log(`     största karta ${Math.round(biggest.map / 1024)} kB, största ögonblick ${(biggest.tick / 1024).toFixed(1)} kB`);
    await bot;
  } catch (e) {
    check('testet kunde köras klart', false, e.stack);
  } finally {
    await browser.close();
  }
  console.log(failures ? `\n${failures} fel` : '\nAllt stämmer');
  process.exit(failures ? 1 : 0);
})();
const sumOf = o => Object.values(o || {}).reduce((n, v) => n + v, 0);
