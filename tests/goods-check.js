// Kontrollerar resurssystemet i det riktiga spelet: travar, bärare, råvaror, skafferier, marknad, egna lager, Teamster, stall och sparfiler.
// Kör: node tests/goods-check.js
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

      // Bärare: inget läcker, och traven töms
      fresh();
      const mill = put('lumber', 6, 0, { wanted: 0, out: { wood: 25 } });
      settle();
      let leak = 0;
      run(120, () => { leak = Math.max(leak, Math.abs(total('wood') - 25)); return state.wood >= 25; });
      check('trä bärs från skogshuggaren till borgen', state.wood >= 22, state.wood);
      check('inget trä försvinner eller uppstår på vägen', leak < 0.01, leak);

      // Den som byter jobb med full famn tappar inget
      mill.out.wood = 20;
      state.wood = 0;
      run(60, () => villagers.some(v => v.load));
      const mid = total('wood');
      state.jobMax = { carry: 0 };
      rebuildVillagers(state);
      check('bärare som byter jobb lämnar varorna i lagret', total('wood') === mid && !villagers.some(v => v.load), total('wood'));

      // Full trave stoppar arbetet
      fresh();
      const q = put('quarry', 5, 5, { out: { stone: 18 } });
      state.jobMax = { carry: 0 };
      settle();
      run(240);
      check('arbetet stannar när traven är full', pileFull(q) && Math.abs(sumGoods(q.out) - outCap(q)) < 0.01, sumGoods(q.out));
      econMemo = null;
      check('ett fullt stenbrott räknas som noll', computeEconomy(state).stoneInc === 0);
      check('lagret är orört utan bärare', state.stone === 0, state.stone);

      // Onåbar trave: ingen fastnar och varorna ligger kvar
      fresh();
      for (let x = 10; x <= 14; x++) for (let y = 10; y <= 14; y++) if (x !== 12 || y !== 12) at(x, y).terrain = 'mountain';
      const lost = put('lumber', 12, 12, { wanted: 0, out: { wood: 20 } });
      const near = put('lumber', 5, 5, { wanted: 0, out: { wood: 20 } });
      settle();
      run(90);
      check('onåbar trave lämnas i fred, den andra hämtas', lost.out.wood === 20 && near.out.wood < 4, `${lost.out.wood} och ${near.out.wood}`);

      // Verkstad: hämtar själv, även direkt från en granne
      fresh();
      put('farm', 6, 6, { wanted: 0, out: { wheat: 40 } });
      const bakery = put('bakery', 7, 6);
      state.jobMax = { carry: 0 };
      settle();
      run(60);
      check('bagaren hämtar vete från åkern bredvid', (bakery.in?.wheat || 0) > 0 && bakery.out.bread > 0, `${bakery.in?.wheat} vete, ${bakery.out?.bread} bröd`);

      // Hushåll
      fresh({ wood: 60, charcoal: 0 });
      const house = put('house', 5, 5, { folk: people(5), joy: 60 });
      const manor = put('manor', 8, 8, { folk: people(32), joy: 60 });
      settle();
      state.bread = 200;
      const wf = getWorkforce();
      check('ett litet hus har en i hushållet, köpmansgården fyra', keepersOf(house) === 1 && keepersOf(manor) === 4 && wf.keepers.length === 5, wf.keepers.length);
      check('hushållen räknas inte som lediga', wf.free + wf.working + wf.keepers.length === state.pop, state.pop);
      run(120);
      check('skafferiet fylls med mat och ved', house.pantry.bread > 3 && manor.pantry.bread > 10 && house.pantry.wood >= 1, JSON.stringify(house.pantry));
      econMemo = null;
      const t1 = computeEconomy(state).homeTargets.find(t => t.b === house);
      house.pantry = {};
      econMemo = null;
      const t0 = computeEconomy(state).homeTargets.find(t => t.b === house);
      check('ett tomt skafferi sänker just det husets mål', t0.joyTarget < t1.joyTarget && t0.hpBase < t1.hpBase, `${Math.round(t1.joyTarget)} till ${Math.round(t0.joyTarget)}`);
      state.seasonIdx = 3;
      const heat = homeUse({ bread: 9, charcoal: 1, wood: 5 }, 5, seasonOf(state), 1);
      check('träkol eldas före trä', heat.used.charcoal > 0 && !heat.used.wood && !heat.cold);
      check('utan bränsle fryser huset på vintern', homeUse({ bread: 9 }, 5, seasonOf(state), 1).cold);

      // Marknaden fylls, och hushåll handlar där
      fresh({ bread: 150, wood: 80 });
      const market = put('market', 20, 0);
      const home = put('townhouse', 21, 2, { folk: people(14), joy: 60 });
      settle();
      run(90);
      check('marknaden får egna varor', sumGoods(market.shelf) > 5, JSON.stringify(market.shelf));
      let shopped = false;
      home.pantry = {};
      run(120, () => (shopped ||= villagers.some(v => v.trip?.src === 'shelf')));
      check('hushållet bredvid handlar på marknaden', shopped);
      check('marknaden ger ingen glädje av sig själv', HAPPY_AURA.market === undefined);

      // Bygge betalas från närmaste trave
      fresh({ wood: 50 });
      const by = put('lumber', 8, 1, { wanted: 0, out: { wood: 12 } });
      settle();
      placeBuilding(C + 8, C + 3, 'house');
      const site = at(8, 3).building.build;
      check('bygget tar trä från skogshuggaren när det är närmast', by.out.wood < 12 && site.from === 'lumber', `${by.out.wood} kvar, från ${site.from}`);
      run(120, () => !at(8, 3).building.build);
      check('huset blir klart', !at(8, 3).building.build);

      // Spara mitt i en resa och ladda
      fresh();
      put('lumber', 9, 0, { wanted: 0, out: { wood: 20 } });
      settle();
      run(60, () => villagers.some(v => v.load));
      const before = total('wood');
      saveGame(true);
      loadGame();
      check('det som bärs följer med när man sparar och laddar', total('wood') === before && !state.inHands, `${before} och ${total('wood')}`);

      // Gammal sparfil utan travar, skafferier och bärare i yrkeslistan
      fresh({ bread: 100, wood: 100 });
      const old = put('house', 5, 5, { folk: people(5), joy: 60 });
      put('farm', 7, 7);
      settle();
      delete state.goodsVersion;
      state.jobOrder = ['farm', 'build'];
      saveGame(true);
      const raw = JSON.parse(localStorage.getItem(CONFIG.saveKey));
      const sum = raw.bread;
      loadGame();
      const again = at(5, 5).building;
      check('gammal sparfil: huset får mat ur lagret', again.pantry?.bread > 0 && Math.abs(state.bread + again.pantry.bread - sum) < 0.01, JSON.stringify(again.pantry));
      check('gammal sparfil: bärare hamnar först i yrkeslistan', state.jobOrder[0] === 'carry');

      // Varje lager har sitt eget innehåll, och toppradens siffra är summan
      const inStores = key => goodsPlaces().stores.reduce((n, p) => n + (p.b.stock?.[key] || 0), 0);
      const even = () => STOCK_KEYS.every(key => Math.abs(inStores(key) - (state[key] || 0)) < 1e-6);
      fresh();
      const castle = at(0, 0).building;
      const depot = put('warehouse', 20, 0);
      put('lumber', 22, 0, { wanted: 0, out: { wood: 30 } });
      settle();
      let uneven = 0;
      run(1);
      run(240, () => { if (!even()) uneven++; return state.wood >= 28; });
      check('trä hamnar i lagret bredvid skogshuggaren, inte i borgen', depot.stock.wood >= 26 && !(castle.stock.wood > 0), JSON.stringify(depot.stock));
      check('summan stämmer hela tiden med lagrens innehåll', uneven === 0, uneven);
      depot.stock.wood = 150;
      state.wood = 150;
      state.jobMax = { carry: 0 };
      demolishBuilding(C + 20, C);
      check('rivet lager: det som får plats räddas till borgen', castle.stock.wood === 120 && state.wood === 120 && even(), `${castle.stock.wood}, summa ${state.wood}`);

      // Färskt surnar bara utanför rökboden
      fresh({ fish: 0 });
      const smoke = put('smokehouse', 6, 0);
      put('fishery', 3, 4, { wanted: 0, out: { fish: 20 } });
      settle();
      run(120, () => state.fish >= 18);
      check('färsk fisk bärs till rökboden även om borgen är närmare', (smoke.stock?.fish || 0) >= 10, JSON.stringify(smoke.stock));
      at(0, 0).building.stock.fish = 50;
      const smoked = smoke.stock.fish;
      state.fish = smoked + 50;
      spoilFresh(state);
      check('bara fisken i borgen surnar', smoke.stock.fish === smoked && at(0, 0).building.stock.fish === 40 && even(), at(0, 0).building.stock.fish);

      // Borgens folk äter ur borgen, bärarna fyller på
      fresh({ bread: 0 });
      const barn = put('granary', 8, 0);
      put('lumber', 9, 9, { wanted: 0 });
      settle();
      barn.stock = { bread: 100 };
      state.bread = 100;
      run(60);
      check('bärarna hämtar mat till borgen från matlagret', at(0, 0).building.stock.bread >= 10 && even(), at(0, 0).building.stock.bread);

      // Sparfil från förra versionen: bara summan finns
      fresh({ wood: 200, bread: 200, fish: 100 });
      put('warehouse', 6, 0);
      put('smokehouse', 8, 0);
      put('granary', 10, 0);
      settle();
      state.goodsVersion = 1;
      for (const t of state.tiles.flat()) if (t.building) delete t.building.stock;
      delete state.harborOrder;
      saveGame(true);
      loadGame();
      check('äldre sparfil: varorna läggs ut på lagren och inget försvinner', state.wood === 200 && state.bread === 200 && state.fish === 100 && even()
        && goodsPlaces().stores.every(p => STOCK_KEYS.every(key => (p.b.stock?.[key] || 0) <= capIn(p.b, key))), JSON.stringify(goodsPlaces().stores.map(p => p.b.stock)));
      check('äldre sparfil: fisken hamnar först i rökboden', at(8, 0).building.stock.fish === 90, at(8, 0).building.stock.fish);

      // Teamstern: jämnar ut mellan lager och fyller marknaden, utan att något läcker
      fresh({ bread: 0 });
      const west = put('granary', -10, 0), east = put('granary', 14, 0);
      const team = put('teamster', 3, 4);
      const shop = put('market', 18, 0, { wanted: 0 });
      state.jobMax = { carry: 0 };
      settle();
      west.stock = { bread: 160 };
      state.bread = 160;
      run(20);
      const all = total('bread');
      const start = goodsClock;
      let eaten = 0; // borgens folk äter under tiden
      run(400, () => (eaten += computeEconomy(state).castleUsed.bread * 0.25 / CONFIG.daySeconds) && east.stock?.bread >= 30 && (shop.shelf?.bread || 0) >= 30);
      check('Teamstern fyller det tomma lagret och marknaden', east.stock?.bread >= 30 && shop.shelf?.bread >= 30, `${east.stock?.bread} i öster, ${shop.shelf?.bread} på marknaden efter ${Math.round(goodsClock - start)} s`);
      check('Teamstern tappar inget på vägen', Math.abs(total('bread') + eaten - all) < 2 && even(), `${all}, varav ${Math.round(eaten)} uppätna och ${Math.round(total('bread'))} kvar`);
      check('till fots bär Teamstern högst tio', villagers.filter(v => v.job?.startsWith('team:')).every(v => !v.load || sumGoods(v.load) <= 10));
      run(600);
      const moves = [];
      run(120, () => { for (const v of villagers) if (v.trip?.src === 'store' && v.trip.dst === 'store' && !moves.includes(v.trip)) moves.push(v.trip); });
      check('när det är jämnt slutar Teamstern flytta fram och tillbaka', moves.length <= 2, moves.length);

      // Ett påbörjat utjämnande görs klart: det stannar inte så fort skillnaden är mindre än den som satte igång det
      west.stock = { bread: 120 };
      east.stock = {};
      shop.shelf = { bread: 60 };
      at(0, 0).building.stock.bread = 40;
      state.bread = 160;
      run(400);
      check('Teamstern gör klart när den börjat jämna ut', west.stock.bread - east.stock.bread <= 20, `${west.stock.bread} i väster, ${east.stock.bread} i öster`);

      // Släpkärra
      state.wood = 60;
      state.gold = 60;
      settleStores();
      check('släpkärror går att köpa', buyGear(C + 3, C + 4) && team.gear === 1 && state.gold === 50 && state.wood === 45, `guld ${state.gold}, trä ${state.wood}`);
      west.stock = { bread: 170 };
      east.stock = {};
      state.bread = 170 + (at(0, 0).building.stock.bread || 0);
      let biggest = 0, rigged = false;
      run(200, () => { for (const v of villagers) if (v.job?.startsWith('team:')) { biggest = Math.max(biggest, sumGoods(v.load)); rigged ||= v.rig === 'cart' && v.walking; } });
      check('släpkärran tar mer per tur', biggest > 10 && biggest <= 30 && rigged, biggest);

      // Stall och hästar
      Object.assign(state, { gold: 60, wood: 60, iron: 10, wheat: 100, apples: 80 });
      check('häst och vagn går att köpa', buyGear(C + 3, C + 4) && team.gear === 2);
      const stable = put('stable', 7, 4);
      settle();
      run(10);
      check('ett nytt stall har två hästar, och de lämnar inte stallet', stable.herd.horse === 2 && !(team.herd?.horse > 0));
      const wheat0 = total('wheat'), apples0 = total('apples');
      const horses = () => stable.herd.horse + (team.herd?.horse || 0) + villagers.reduce((n, v) => n + (v.load?.horse || 0), 0);
      let led = false;
      const foalTime = run(CONFIG.daySeconds * 14, () => { led ||= villagers.some(v => v.rig === 'lead'); return team.herd?.horse >= 1; });
      check('stallet föder upp en häst som leds till Teamstern', team.herd.horse === 1 && led && horses() === 3, `efter ${Math.round(foalTime)} s`);
      check('hästarna äter vete och äpplen', total('wheat') < wheat0 - 2 && total('apples') < apples0 - 1, `${(wheat0 - total('wheat')).toFixed(1)} vete, ${(apples0 - total('apples')).toFixed(1)} äpplen`);
      west.stock.bread = 170;
      east.stock.bread = 0;
      settleStores();
      state.bread = inStores('bread');
      let wagon = 0;
      run(300, () => { for (const v of villagers) if (v.rig === 'wagon') wagon = Math.max(wagon, sumGoods(v.load)); return wagon > 30; });
      check('hästvagnen tar mest per tur', wagon > 30 && wagon <= 60, wagon);
      econMemo = null;
      check('hästarnas foder syns i förbrukningen', computeEconomy(state).wheatUsed > 0 && computeEconomy(state).applesUsed > 0);
      run(CONFIG.daySeconds * 30);
      check('stallet och Teamstern får fyra och två hästar', stable.herd.horse <= 4 && team.herd.horse === 2, `${stable.herd.horse} och ${team.herd.horse}`);
      state.wheat = state.apples = 0;
      for (const b of [stable, team]) b.in = {};
      const herd = horses();
      run(CONFIG.daySeconds * 3);
      check('hungriga hästar drar inte men dör inte heller', horses() === herd && !villagers.some(v => v.rig === 'wagon'), herd);
      // Spara medan en häst leds
      stable.herd.horse = 4;
      team.herd.horse = 1;
      run(90, () => villagers.some(v => v.load?.horse));
      const led0 = villagers.some(v => v.load?.horse);
      saveGame(true);
      loadGame();
      const h2 = goodsPlaces().herds.reduce((n, p) => n + p.b.herd.horse, 0);
      check('en häst som leds följer med när man sparar och laddar', led0 && h2 === 5 && state.horse === undefined, h2);

      // Hamnen: beställt bärs dit, köpt bärs hem
      fresh({ wood: 60, gold: 50 });
      const port = put('harbor', 8, 0);
      put('teamster', 4, 4);
      settle();
      check('lasta är en beställning', trade('wood', 'load') && state.wood === 60 && harborStock().wood === undefined && harborOrder().wood === 5);
      trade('wood', 'load');
      run(90, () => harborStock().wood >= 10);
      check('det beställda bärs till hamnen', harborStock().wood === 10 && state.wood === 50 && !harborOrder().wood, `${harborStock().wood} i hamnen, ${state.wood} i lagren`);
      check('och går att sälja', trade('wood', 'sell') && harborStock().wood === 5);
      check('köpta varor läggs på bryggan', trade('stone', 'buy') && port.out.stone === 5 && state.stone === 0);
      run(120, () => state.stone >= 5);
      check('och bärs hem', state.stone === 5 && even(), state.stone);
      trade('wood', 'load');
      state.wood = 0;
      run(5);
      check('en beställning som inte går att fylla försvinner', !(orderedTotal() > 0), orderedTotal());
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
