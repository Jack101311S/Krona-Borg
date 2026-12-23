// Kontrollerar matchen mellan två spelare mot Googles lokala testversion av Firebase, med de riktiga säkerhetsreglerna.
// Kör: node tests/match-check.js [--shots mapp]
// Kräver Playwright, Chromium och Java. FIREBASE_DIR pekar på en mapp där "npm i firebase@13.5.1 firebase-tools@14" är körd,
// THREE_DIR på en lokal three@0.160.0 om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const FIREBASE_DIR = process.env.FIREBASE_DIR || ROOT;
const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shots');
const shots = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;
const PROJECT = 'demo-krona';
const DB = 'http://127.0.0.1:9000';
const NS = `${PROJECT}-default-rtdb`; // reglerna gäller bara projektets standarddatabas

let failures = 0;
const check = (name, ok, info = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info !== '' ? ` (${info})` : ''}`);
};
const admin = (sub, method = 'GET', body) => fetch(`${DB}/${sub}.json?ns=${NS}`, { method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body) }).then(r => r.json());

(async () => {
  const emulator = spawn(process.execPath, [path.join(FIREBASE_DIR, 'node_modules/firebase-tools/lib/bin/firebase.js'), 'emulators:start', '--only', 'auth,database', '--project', PROJECT],
    { cwd: path.join(ROOT, 'firebase'), stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  const ready = new Promise((done, fail) => {
    const read = d => { log += d; if (log.includes('All emulators ready')) done(); };
    emulator.stdout.on('data', read);
    emulator.stderr.on('data', read);
    emulator.on('exit', () => fail(new Error('emulatorn startade inte:\n' + log)));
  });
  ready.catch(() => {});
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    await ready;
    // Bilden ritas bara när den ska fotograferas: programvarurendering av flera sidor samtidigt tar annars all tid
    const loaded = async page => {
      await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
      await page.evaluate(() => { const draw = View3D.render; View3D.render = () => {}; window.drawOnce = () => { for (let i = 0; i < 3; i++) if (visit?.on) onVisit(() => draw(0.016)); else draw(0.016); }; });
    };
    const photo = async (page, name) => {
      if (!shots) return;
      await page.evaluate(() => { drawOnce(); updateHud(); });
      await page.screenshot({ path: path.join(shots, name) });
    };
    const phone = async (label, start = url) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 1 });
      await context.addInitScript(p => { window.KRONA_FIREBASE = { config: { apiKey: 'test', projectId: p, databaseURL: `http://127.0.0.1:9000?ns=${p}-default-rtdb` }, emulator: { auth: 9099, database: 9000 } }; }, PROJECT);
      await context.route('https://www.gstatic.com/firebasejs/**', route => route.fulfill({ body: fs.readFileSync(path.join(FIREBASE_DIR, 'node_modules/firebase', path.basename(route.request().url()))), contentType: 'text/javascript' }));
      if (THREE_DIR) {
        await context.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, route.request().url().split('three@0.160.0/')[1])), contentType: 'text/javascript' }));
      }
      const page = await context.newPage();
      page.on('pageerror', e => check(`inga fel hos ${label}`, false, e.message));
      page.on('console', m => { if (m.type() === 'warning' && !/GL|GPU/.test(m.text())) console.log(`     ${label}: ${m.text()}`); });
      await page.goto(start);
      await loaded(page);
      return page;
    };
    const press = (page, text) => page.locator('#lobbyButtons button', { hasText: text }).click();
    const inMatch = page => page.waitForFunction(() => state?.match && document.body.classList.contains('in-match'), null, { timeout: 30000 });
    const ended = page => page.waitForFunction(() => state?.match?.over, null, { timeout: 40000 }).then(() => page.evaluate(() => ({ ...state.match.over, title: document.getElementById('endTitle').textContent, text: document.getElementById('endText').textContent, shown: document.getElementById('endOverlay').style.display })));
    // Borg och soldater direkt, så att testet slipper bygga i en kvart
    const setUp = (page, soldiers) => page.evaluate(n => {
      placeMatchCastle();
      const c = state.castle;
      const spot = state.tiles.flat().filter(t => t.terrain === 'grass' && !t.building).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      spot[30].building = { type: 'harbor', level: 1, hp: 50, maxHp: 50, rot: 0 };
      state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: `t${i}`, type, left: 0 }));
      castleTile().building.folk = Array.from({ length: Math.max(6, n) }, newResident);
      syncPop(state);
      for (let i = 0; i < n; i++) addUnit('sword');
      rebuildVillagers(state);
    }, soldiers);

    const [a, b] = await Promise.all([phone('A'), phone('B')]);

    // Det egna riket ska ligga kvar orört
    await a.click('#startNewBtn');
    const own = await a.evaluate(() => { saveGame(true); return localStorage.getItem(CONFIG.saveKey); });
    await a.reload();
    await loaded(a);

    // 1. Kö
    await a.click('#startMatchBtn');
    await photo(a, 'start.png');
    await press(a, 'Hitta en motståndare');
    await a.waitForFunction(() => Boolean(net), null, { timeout: 20000 });
    await b.click('#startMatchBtn');
    await press(b, 'Hitta en motståndare');
    await Promise.all([inMatch(a), inMatch(b)]);
    const info = page => page.evaluate(() => ({ room: state.match.room, seed: state.seed, start: state.match.start, foe: state.match.foe, me: matchLink.name, wood: state.wood }));
    const [ia, ib] = [await info(a), await info(b)];
    check('två som söker hamnar i samma match', ia.room === ib.room && ia.foe === ib.me && ib.foe === ia.me, `${ia.me} mot ${ib.me}`);
    check('båda får samma ö, samma start och lika mycket', ia.seed === ib.seed && ia.start === ib.start && ia.wood === ib.wood);
    check('kön är tom efteråt', await admin('lobby/open') === null);

    // En utomstående kommer varken åt rummet eller kan avgöra matchen
    const c = await phone('C');
    const outsider = await c.evaluate(async id => {
      await connectNet();
      const no = async p => { try { await p; return false; } catch (e) { return true; } };
      return { read: await no(roomRef(id).get()), result: await no(roomRef(id, 'result').set({ loser: 'x', reason: 'castle' })), seat: await joinRoom(id, 'X') === null, letter: await no(roomRef(id, `letters/${net.uid}/raid_x`).set('{}')), all: await no(net.db.ref('rooms').get()) };
    }, ia.room);
    check('en utomstående kommer inte in i matchen', outsider.read && outsider.result && outsider.seat && outsider.letter && outsider.all, JSON.stringify(outsider));

    const cheat = await a.evaluate(async () => {
      const no = async p => { try { await p; return false; } catch (e) { return true; } };
      room.asking = true; // spelet ska inte tolka försöken
      const tries = { win: await no(roomRef(room.id, 'result').set({ loser: room.foe, reason: 'castle' })), away: await no(roomRef(room.id, 'result').set({ loser: room.foe, reason: 'away' })), forge: await no(roomRef(room.id, `letters/${room.foe}/raid_x`).set('{}')), score: await no(roomRef(room.id, `scores/${net.uid}`).set(9999)) };
      room.asking = false;
      return tries;
    });
    check('man kan inte utropa sig själv till vinnare eller skriva i den andres namn', cheat.win && cheat.away && cheat.forge && cheat.score, JSON.stringify(cheat));

    const early = await a.evaluate(() => { const problem = matchRaidProblem(); setPaused(true); return { problem, paused, island: Boolean(visit) }; });
    check('man får anfalla från början, ser den andres ö och kan inte pausa', early.problem === null && !early.paused && early.island);

    // 2. Skicka soldater med knapparna, och fäll borgen
    await Promise.all([setUp(a, 21), setUp(b, 0)]);
    await a.click('#matchBar');
    for (let i = 0; i < 21; i++) await a.click('[data-raid="sword:1"]');
    await photo(a, 'skicka.png');
    await a.click('#raidSendBtn');
    check('soldaterna har lämnat byn', await a.evaluate(() => state.units.length === 0 && awaySoldiers() === 21));
    await b.waitForFunction(() => state.ships?.some(s => s.raid), null, { timeout: 15000 });
    await b.waitForTimeout(400);
    await photo(b, 'skepp.png');

    // Omladdning mitt i matchen: B hittar tillbaka
    const before = await b.evaluate(() => { saveGame(true); return state.match.simmed; });
    await b.reload();
    await loaded(b);
    await inMatch(b);
    const after = await b.evaluate(() => ({ simmed: state.match.simmed, ships: state.ships.filter(s => s.raid).length + state.enemies.length, raids: state.rivalRaids.length }));
    check('matchen fortsätter efter en omladdning, och räden finns kvar en gång', after.simmed >= before && after.ships > 0 && after.raids === 1);
    // Anfallaren ser ön, går över dit och stormar borgen med knapparna
    await a.waitForFunction(() => visit?.state && visit.tick, null, { timeout: 15000 });
    const sizes = await admin(`rooms/${ia.room}/live`);
    const [live] = Object.values(sizes || {}).filter(x => x.map);
    console.log(`     karta ${(live.map.length / 1024).toFixed(1)} kB, ögonblick ${(live.tick.length / 1024).toFixed(1)} kB`);
    await a.click('#visitBtn');
    await b.evaluate(() => { for (let i = 0; i < 900 && !state.enemies.some(e => e.raid); i++) simulate(0.1); });
    await a.waitForFunction(() => visit.tick.ph === 'ashore', null, { timeout: 15000 });
    await photo(a, 'i-land.png');
    await a.click('#multiTileActions button:has-text("Storma")');
    await a.evaluate(() => {
      // Borgen ligger i dimman. Här visas den, så att det går att trycka på den.
      const castle = [...visit.truth.houses.values()].find(h => h.split(',')[2] === 'castle');
      showHouse(visit, castle);
      const c = visit.state.castle;
      View3D.focusOn(c.x, c.y);
      View3D.camera.updateMatrixWorld();
      drawOnce();
      handleTap(View3D.project(c.x + 1, c.y + 1, 0.3));
    });
    check('ordern når den som anfalls', await b.waitForFunction(() => state.enemies.some(e => e.order?.k === 'storm'), null, { timeout: 15000 }).then(() => true, () => false));
    await b.evaluate(() => { while (!state.defeat && state.rivalRaids.length) simulate(0.1); });
    const [ea, eb] = await Promise.all([ended(a), ended(b)]);
    check('den som fäller borgen vinner', ea.won === true && ea.reason === 'castle' && ea.title === 'Du vann' && ea.shown === 'flex', ea.text);
    check('den andra förlorar', eb.won === false && eb.title === 'Du förlorade', eb.text);
    check('man är hemma igen när matchen är slut', await a.evaluate(() => !visit && !document.body.classList.contains('visiting')));
    await photo(a, 'vinst.png');
    const kept = await a.evaluate(() => ({ own: localStorage.getItem(CONFIG.saveKey), match: localStorage.getItem(CONFIG.matchSaveKey) }));
    check('det sparade riket är orört och matchen är bortstädad', kept.own === own && kept.match === null);
    await a.click('#endNewBtn');
    await a.waitForFunction(() => window.View3D && !state?.match, null, { timeout: 60000 });
    await loaded(a);
    check('efter matchen är man på startsidan', await a.evaluate(() => document.getElementById('startOverlay').style.display !== 'none' && document.getElementById('startLoadBtn').style.display === 'flex'));

    // 3. Inbjudan, och en motståndare som försvinner
    await a.click('#startMatchBtn');
    await press(a, 'Bjud in en vän');
    await a.waitForFunction(() => document.getElementById('lobbyLink').textContent.includes('#match='), null, { timeout: 20000 });
    await photo(a, 'inbjudan.png');
    const link = await a.textContent('#lobbyLink');
    const d = await phone('D', link);
    await Promise.all([inMatch(a), inMatch(d)]);
    check('en länk för ihop två vänner', (await info(a)).room === (await info(d)).room);
    const third = await phone('E', link);
    await third.waitForFunction(() => document.getElementById('lobbyTitle').textContent === 'Länken gäller inte', null, { timeout: 20000 });
    check('en tredje får veta att länken är upptagen', true);
    const { room: rid } = await info(a);
    const foeUid = await a.evaluate(() => room.foe);
    await d.context().close();
    await a.waitForFunction(() => typeof room.foeOnline === 'number', null, { timeout: 20000 });
    await a.waitForTimeout(400);
    check('raden visar att motståndaren är borta', (await a.textContent('#matchNote')).startsWith('Borta'), await a.textContent('#matchNote'));
    await admin(`rooms/${rid}/online/${foeUid}`, 'PUT', Date.now() - 125000);
    const gone = await ended(a);
    check('den som är borta i två minuter förlorar', gone.won === true && gone.reason === 'away', gone.text);

    // 4. Ingen tidsgräns
    await Promise.all([a, b].map(async p => { await p.click('#endNewBtn'); await p.waitForFunction(() => window.View3D && !state?.match, null, { timeout: 60000 }); await loaded(p); await p.click('#startMatchBtn'); }));
    await Promise.all([press(a, 'Hitta en motståndare'), press(b, 'Hitta en motståndare')]);
    await Promise.all([inMatch(a), inMatch(b)]);
    check('två som trycker i samma ögonblick hittar varandra', (await info(a)).room === (await info(b)).room);
    await Promise.all([setUp(a, 12), setUp(b, 3)]);
    const past = Date.now() - 40 * 60000 + 3000;
    await admin(`rooms/${(await info(a)).room}/start`, 'PUT', past);
    await Promise.all([a, b].map(p => p.evaluate(t => { state.match.start = t; state.match.simmed = matchElapsed(); }, past)));
    await a.waitForFunction(() => state.match.simmed > 40 * 60 + 3, null, { timeout: 40000 });
    check('matchen fortsätter efter 40 minuter', await a.evaluate(() => !state.match.over && Boolean(room)), await a.textContent('#matchTime'));
    await a.evaluate(() => matchLink.giveUp());
    const [ta, tb] = await Promise.all([ended(a), ended(b)]);
    check('den som ger upp förlorar', ta.won === false && tb.won === true && tb.reason === 'gaveup', tb.text);

    // 5. Utan firebaseConfig märks ingenting
    const plain = await (await browser.newContext()).newPage();
    await plain.addInitScript(() => { window.KRONA_FIREBASE = { config: null }; });
    await plain.goto(url, { waitUntil: 'domcontentloaded' });
    check('knappen är gömd tills servern är inkopplad', await plain.evaluate(() => !FIREBASE_CONFIG && document.getElementById('startMatchBtn').style.display === 'none'));
  } catch (e) {
    check('testet kunde köras klart', false, e.stack);
  } finally {
    await browser.close();
    server.close();
    emulator.removeAllListeners('exit');
    emulator.kill('SIGINT');
    await new Promise(done => { emulator.on('exit', done); setTimeout(done, 8000); });
  }
  console.log(failures ? `\n${failures} fel` : '\nAllt stämmer');
  process.exit(failures ? 1 : 0);
})();
