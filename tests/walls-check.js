// Kontrollerar stenmur, trämur, stadsport och vallgrav i det riktiga spelet.
// Kör: node tests/walls-check.js
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const THREE_DIR = process.env.THREE_DIR || '';

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  let failures = 0;
  const check = (name, ok, info) => {
    if (!ok) failures++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info === undefined ? '' : ` (${JSON.stringify(info)})`}`);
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

    // En slät äng med borg och en ring av mur på fyra rutors avstånd. Bara testet flyttar tiden och ritar.
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      window.T = {
        fresh({ ring = true, gate = true } = {}) {
          state = createNewState();
          paused = true;
          const c = Math.floor(CONFIG.gridSize / 2);
          for (const t of state.tiles.flat()) {
            if (Math.abs(t.x - c) > 20 || Math.abs(t.y - c) > 20) continue;
            Object.assign(t, { terrain: 'grass', building: null, chop: null });
            delete t.river; delete t.sprout;
          }
          selectedBuildId = null;
          placeBuilding(c, c, 'castle');
          T.c = c;
          for (let y = 2; y <= 10; y++) T.put('road', 0, y);
          if (ring) for (let i = -4; i <= 5; i++) for (const [x, y] of [[i, -4], [i, 5], [-4, i], [5, i]]) if (x || y !== 5) T.put('wall', x, y);
          if (ring && gate) T.put('gate', 0, 5);
          else if (ring) { T.at(0, 5).building = null; T.put('wall', 0, 5); }
          recalcPop(state);
          rebuildVillagers(state);
          bumpRaidWalk();
        },
        at: (x, y) => state.tiles[T.c + y][T.c + x],
        rich() { state.gold = state.wood = state.stone = 100; },
        put(type, x, y) {
          if (T.at(x, y).building && type !== 'gate') return;
          T.rich();
          if (!placeBuilding(T.c + x, T.c + y, type)) throw new Error(`gick inte att bygga ${type} ${x},${y}`);
          if (T.at(x, y).building.build) finishBuilding(T.at(x, y));
        },
        pirate(x, y, hp = 5000) {
          const e = { id: 'v' + x + y, x: T.c + x, y: T.c + y, hp, maxHp: hp, atk: 60, mission: 'castle', tx: T.c, ty: T.c, homeX: T.c + x, homeY: T.c + y, wave: 0, wrecksLeft: 4 };
          state.enemies.push(e);
          return e;
        },
        run(secs, stop = () => false) {
          let t = 0;
          for (; t < secs && !stop() && !state.defeat; t += 0.1) simulate(0.1);
          return t;
        },
        draw() { View3D.render(0.05, 1); for (let i = 0; i < 20; i++) View3D.render(0.1, 1 + i); },
        grate: () => buildings.get(`${T.c},${T.c + 5}`).group.userData.anim.movers.find(m => m.kind === 'grate').mesh.scale.y
      };
    });

    const own = await page.evaluate(() => {
      T.fresh();
      const c = T.c, out = {};
      const p = walkPath({ x: c + 3, y: c + 9 }, { x: c - 2, y: c + 3 });
      out.viaGate = p.some(t => t.building?.type === 'gate') && !p.some(wallAt);
      out.linked = getRoadLinked().has(`${c},${c + 9}`);
      const u = addUnit('sword', state.castle);
      state.units = [u];
      Object.assign(u, { x: c + 2, y: c + 3 });
      const far = T.pirate(18, 18);
      far.atk = 0; far.moveCd = 1e9;
      out.ordered = assignGroupDestinations([u], c + 2, c + 8);
      T.run(60, () => !u.dest && u.mt >= u.md);
      out.soldier = [u.x - c, u.y - c];
      T.fresh({ gate: false });
      out.noGate = Boolean(walkPath({ x: c + 3, y: c + 9 }, { x: c - 2, y: c + 3 }));
      return out;
    });
    check('invånare tar porten i stället för att gå genom muren', own.viaGate);
    check('vägen genom porten leder till borgen', own.linked);
    check('soldat kommer ut genom porten under en räd', own.ordered && own.soldier.join() === '2,8', own.soldier);
    check('utan port är ingen instängd bakom muren', own.noGate);

    const raid = await page.evaluate(() => {
      T.fresh();
      const out = {};
      T.draw();
      out.open = T.grate();
      const e = T.pirate(9, 9);
      T.draw();
      out.closed = T.grate();
      out.blocked = !raidPassable(T.c, T.c + 5);
      T.run(200, () => !T.at(0, 5).building || tileGap(e, state.castle) <= 1);
      out.gateDown = !T.at(0, 5).building;
      out.wallsHurt = state.tiles.flat().filter(t => t.building?.type === 'wall' && t.building.hp < t.building.maxHp).length;
      T.run(60, () => state.defeat || tileGap(e, state.castle) <= 2);
      out.inside = tileGap(e, state.castle) <= 2;
      return out;
    });
    check('gallret är uppe i fred och nere när sjörövare är i land', raid.open < 0.4 && raid.closed > 0.95, [raid.open, raid.closed]);
    check('sjörövaren måste slå sönder porten och lämnar muren', raid.blocked && raid.gateDown && raid.wallsHurt === 0 && raid.inside, raid);

    const convert = await page.evaluate(() => {
      T.fresh({ ring: false });
      const c = T.c, out = {};
      T.put('wall', -1, 8); T.put('wall', 1, 8);
      T.rich();
      placeBuilding(c, c + 8, 'gate');
      out.linkedWhileBuilding = getRoadLinked().has(`${c},${c + 10}`);
      demolishBuilding(c, c + 8);
      out.back = T.at(0, 8).building?.type;
      T.put('gate', 0, 8);
      out.alongY = gateAxis(c, c + 8);
      T.put('wall', 5, -1); T.put('wall', 5, 1); T.put('wall', 5, 0); T.put('gate', 5, 0);
      out.alongX = gateAxis(c + 5, c);
      return out;
    });
    check('en väg kan bli port, och vägen är hel under bygget', convert.linkedWhileBuilding);
    check('avbryts porten ligger vägen kvar', convert.back === 'road', convert.back);
    check('porten vänder sig efter muren', convert.alongY === 0 && convert.alongX === 1, convert);

    const moat = await page.evaluate(() => {
      T.fresh({ ring: false });
      const c = T.c, out = {};
      T.put('house', 3, 3);
      rebuildVillagers(state);
      T.rich();
      const deepBefore = state.tiles.flat().filter(t => isDeep(t)).length;
      out.placed = placeBuilding(c + 2, c + 4, 'moat');
      out.secs = T.run(120, () => T.at(2, 4).moat);
      out.dug = T.at(2, 4).terrain === 'water' && !T.at(2, 4).building && isWading(T.at(2, 4)) && !isDeep(T.at(2, 4));
      for (let x = -4; x <= 4; x++) if (x && x !== 2) T.put('moat', x, 4);
      for (let y = 5; y <= 7; y++) for (let x = 3; x <= 7; x++) T.put('moat', x, y);
      out.wideShallow = !isDeep(T.at(5, 6));
      out.depthSame = state.tiles.flat().filter(t => isDeep(t)).length === deepBefore;
      out.noFishing = !canBuildOn(BUILD_DEFS.fishery, T.at(-3, 3)) && !canBuildOn(BUILD_DEFS.harbor, T.at(-3, 3));
      out.bridge = canBuildOn(BUILD_DEFS.road, T.at(-3, 4));
      T.put('road', -3, 4);
      out.isBridge = T.at(-3, 4).terrain === 'bridge';
      demolishBuilding(c - 3, c + 4);
      out.waterBack = T.at(-3, 4).terrain === 'water' && T.at(-3, 4).moat;
      T.draw();
      saveGame(true); loadGame();
      out.saved = T.at(2, 4).moat && T.at(2, 4).terrain === 'water';
      out.filled = fillMoat(c + 2, c + 4) && T.at(2, 4).terrain === 'grass' && !T.at(2, 4).moat && !T.at(2, 4).river;
      out.seaSafe = !fillMoat(0, 0);
      return out;
    });
    check('invånare gräver vallgraven', moat.placed && moat.dug, `${moat.secs.toFixed(0)} s`);
    check('vattnet är grunt även i en bred grav, och havets djup ändras inte', moat.wideShallow && moat.depthSame);
    check('ingen fiskar eller lägger till i vallgraven', moat.noFishing);
    check('bro går att bygga och riva', moat.bridge && moat.isBridge && moat.waterBack);
    check('vallgraven sparas och går att fylla igen', Boolean(moat.saved && moat.filled && moat.seaSafe));

    const old = await page.evaluate(() => {
      T.fresh({ gate: false });
      const raw = JSON.parse(JSON.stringify(state));
      const wall = (x, y) => raw.tiles[T.c + y][T.c + x].building;
      for (const t of raw.tiles.flat()) if (t.building?.type === 'wall') Object.assign(t.building, { hp: 360, maxHp: 360 });
      wall(2, 5).hp = 180;
      Object.assign(wall(3, 5), { level: 2, hp: 486, maxHp: 486 });
      localStorage.setItem(CONFIG.saveKey, JSON.stringify(raw));
      const ok = loadGame();
      const hp = (x, y) => [T.at(x, y).building.hp, T.at(x, y).building.maxHp];
      const first = [hp(1, 5), hp(2, 5), hp(3, 5)];
      saveGame(true); loadGame();
      T.draw();
      return { ok, first, again: [hp(1, 5), hp(2, 5), hp(3, 5)] };
    });
    check('murar i äldre sparfiler blir starkare, en gång', old.ok && JSON.stringify(old.first) === '[[540,540],[270,540],[729,729]]' && JSON.stringify(old.again) === JSON.stringify(old.first), old.first);

    const size = await page.evaluate(() => {
      const out = {};
      const measure = (type, mask, variant) => {
        const g = makeBuilding(type, mask, variant);
        const b = new THREE.Box3().setFromObject(g);
        let tris = 0;
        g.traverse(o => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; });
        return { wide: Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), tris };
      };
      out.gate = [0, 1].map(m => measure('gate', m, 0));
      out.wall = [0, 1, 2].flatMap(v => [3, 5, 15].map(m => measure('wall', m, v)));
      out.wood = [0, 1, 2].flatMap(v => [1, 3, 5, 12, 15].map(m => measure('woodwall', m, v)));
      return out;
    });
    const all = [...size.gate, ...size.wall, ...size.wood];
    check('inget sticker ut över rutan', all.every(m => m.wide <= 0.52), Math.max(...all.map(m => m.wide)).toFixed(2));
    check('modellerna är lagom tunga', Math.max(...size.wall.map(m => m.tris)) < 3500 && size.gate[0].tris < 3500 && Math.max(...size.wood.map(m => m.tris)) < 3500, { trämur: Math.max(...size.wood.map(m => m.tris)), mur: Math.max(...size.wall.map(m => m.tris)), port: size.gate[0].tris });

    const ms = await page.evaluate(() => {
      T.fresh();
      const t = performance.now();
      for (let i = 0; i < 20; i++) walkPath({ x: T.c + 15, y: T.c - 15 }, { x: T.c - 2, y: T.c + 3 });
      return ((performance.now() - t) / 20).toFixed(1);
    });
    console.log(`     vägsökning in genom porten: ${ms} ms`);
    console.log(failures ? `${failures} fel` : 'Mur, port och vallgrav klarar kontrollen');
    process.exitCode = failures ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
