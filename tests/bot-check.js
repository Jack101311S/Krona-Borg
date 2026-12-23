// Kontrollerar datormotståndaren.
// Kör: node tests/bot-check.js [--shots mapp]
// Första delen kör datorns rike utan webbläsare. Andra delen spelar en match i spelet och kräver Playwright och Chromium.
// Sätt THREE_DIR till en lokal three@0.160.0 om webbläsaren inte når CDN:en. Tar ungefär en minut.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shots');
const shots = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;

let failures = 0;
const check = (name, ok, info = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info !== '' ? ` (${info})` : ''}`);
};

/* --- Utan webbläsare: samma skript som bot.html laddar, i samma ordning --- */
const scripts = [...fs.readFileSync(path.join(ROOT, 'bot.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)]
  .map(m => m[1]).filter(f => !/blank|host/.test(f));
const source = scripts.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');

// Ett löst element som svarar på allt utan att göra något
const nothing = new Proxy(function () {}, {
  get: (t, key) => key === Symbol.toPrimitive ? () => '' : key === 'length' ? 0 : key === Symbol.iterator ? function* () {} : nothing,
  set: () => true, apply: () => nothing, construct: () => nothing
});
// Samma frö ger samma match varje gång
function seededMath(a) {
  const M = Object.create(Math);
  for (const key of Object.getOwnPropertyNames(Math)) M[key] = Math[key];
  M.random = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return M;
}
function computer(seed, level, map = seed * 7919) {
  const clock = { t: 0 };
  const run = new Function('document', 'window', 'navigator', 'localStorage', 'matchMedia', 'performance', 'Math', 'requestAnimationFrame', 'AudioContext', `${source}\n;return code => eval(code);`)(
    nothing, { addEventListener() {} }, {}, nothing, () => nothing, { now: () => clock.t }, seededMath(seed), () => {}, nothing);
  run('(level, seed) => { botStart(level, "Datorn", { room: "dator-test", seed, start: 0, foe: "Du" }); MATCH.calmMinutes = 0; }')(level, map);
  const step = run('dt => { state.match.start = matchNow() - 1e6; botPlay(dt); }');
  return { run, play(days) { for (let i = 0; i < days * 15; i++) { clock.t += 1000; step(1); } } };
}

function headless() {
  const [hard, easy] = [computer(1, 'hard'), computer(1, 'easy')];
  hard.play(72);
  easy.play(72);
  const look = c => c.run('({ pop: state.pop, soldiers: soldierCount(), harbor: finishedHarbors().length, joy: Math.round(state.happiness), score: matchScore() })');
  const [h, e] = [look(hard), look(easy)];
  check('en by växer och värvar', h.pop >= 50 && h.soldiers >= 6 && h.harbor > 0, `${h.pop} invånare, ${h.soldiers} soldater, glädje ${h.joy}`);
  check('Skoningslös växer fortare än Lugn', h.score > e.score * 1.2, `${h.score} mot ${e.score}`);

  // Varje nivå måste kunna få ihop en räd, annars händer ingenting i matchen
  for (const level of ['easy', 'normal', 'hard']) {
    const { ready, least } = hard.run('level => { const L = BOT_LEVELS[level]; return { ready: Math.min(L.army, Math.floor(L.maxPop * L.share)) - L.guard, least: BOT_CREW.least }; }')(level);
    check(`nivån ${level} har folk nog att anfalla`, ready >= least, `${ready} soldater`);
  }
  // På den här ön står det bara skog runt järnet
  const woods = computer(2, 'hard', 25838);
  check('järnet är inbäddat i skog', !woods.run('botSpot("ironmine")'));
  woods.play(60);
  check('datorn röjer skog för att komma åt järnet', woods.run('botCount("ironmine")') > 0);

  // På den här ön ligger allt järn på andra sidan vattnet
  const north = computer(33, 'hard', 271327);
  north.play(60);
  check('datorn bygger en bro till järnet', north.run('botDone("ironmine")') > 0);

  // Anfallet styrs av styrkan, inte av klockan
  const eager = computer(3, 'hard');
  const tryRaid = eager.run(`(turn, pop, n) => {
    Object.assign(state, { turn, pop, enemies: [], rivalRaids: [], awayRaids: [], outbox: [], units: [] });
    Object.assign(state.bot, { raidTurn: 0, foe: null, grew: null });
    if (!finishedHarbors().length) botSpot("harbor").t.building = { type: "harbor", level: 1, hp: 50, maxHp: 50, rot: 0 };
    state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: "t" + i, type, left: 0 }));
    for (let i = 0; i < n; i++) addUnit("sword");
    botRaid();
    return takeOutbox().length;
  }`);
  check('en stark by anfaller även tidigt', tryRaid(40, 100, 14) === 1);
  check('en svag by väntar även sent', tryRaid(150, 100, 9) === 0 && tryRaid(150, 40, 14) === 0);

  // Sparfilen ska vara liten och ge samma rike tillbaka
  const save = hard.run('botPack()');
  const twin = computer(2, 'easy');
  twin.run('save => botResume(save)')(save);
  const same = 'JSON.stringify([state.pop, state.turn, state.seed, botMind().level, state.tiles.flat().map(t => [t.terrain, t.soil, t.building?.type])])';
  check('ett sparat rike blir likadant', twin.run(same) === hard.run(same));
  check('sparfilen är liten nog för en telefon', save.length < 400000, `${Math.round(save.length / 1000)} kB`);

  // En stark här går till anfall, och tror den på ett starkt försvar stannar den hemma
  const arm = n => twin.run('n => { state.bot.level = "hard"; state.turn = 90; state.pop = 100; state.enemies = []; state.rivalRaids = []; state.awayRaids = []; state.outbox = []; state.bot.raidTurn = 0; state.units = []; state.boats = ["troop", "troop", "troop"].map((type, i) => ({ id: "t" + i, type, left: 0 })); for (let i = 0; i < n; i++) addUnit("sword"); }')(n);
  const raid = foe => twin.run('foe => { state.bot.foe = foe; botRaid(); return takeOutbox()[0] || null; }')(foe);
  arm(27);
  const first = raid({ size: 4, seen: 0 });
  check('första räden är liten, som förvarning', first?.mission === 'loot' && first.units.length === 7, first && `${first.mission}, ${first.units.length} soldater`);
  arm(27);
  const siege = raid({ size: 6, seen: 80 });
  check('mot en svag motståndare stormas borgen', siege?.mission === 'castle' && siege.units.length >= 12, siege && `${siege.units.length} soldater`);
  check('några soldater stannar hemma', twin.run('state.units.length') >= 6);
  arm(12);
  check('mot en stark motståndare väntar datorn', raid({ size: 30, seen: 80 }) === null);
}

/* --- I webbläsaren: en match mot datorn --- */
async function browserPart() {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: shots ? 2 : 1 })).newPage();
    page.on('pageerror', e => check('inga fel i spelet', false, e.message));
    page.on('console', m => { if (m.type() === 'error') check('inga fel i datorns rike', false, m.text()); });
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, route.request().url().split('three@0.160.0/')[1])), contentType: 'text/javascript' }));
    }
    const loaded = async () => {
      await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
      await page.evaluate(() => { const draw = View3D.render; View3D.render = () => {}; window.drawOnce = () => { for (let i = 0; i < 3; i++) draw(0.016); }; });
    };
    const photo = async name => {
      if (!shots) return;
      await page.evaluate(() => { drawOnce(); updateHud(); });
      await page.screenshot({ path: path.join(shots, name) });
    };
    const press = text => page.locator('#lobbyButtons button', { hasText: text }).click();
    const until = fn => page.waitForFunction(fn, null, { timeout: 30000 });
    // file:// som när spelet öppnas direkt från en mapp
    await page.goto(pathToFileURL(path.join(ROOT, 'index.html')).href);
    await loaded();

    await page.click('#startBotBtn');
    await photo('nivaer.png');
    await press('Skoningslös');
    await until(() => state?.match && document.body.classList.contains('in-match'));
    check('matchen börjar', await page.evaluate(() => state.match.room.startsWith('dator-hard-') && state.match.foe === BOT_FOES.hard.foe));
    await page.evaluate(() => {
      placeMatchCastle();
      window.seen = [];
      const receive = receiveMatchLetter;
      receiveMatchLetter = letter => { seen.push(letter); receive(letter); };
      window.skip = s => { state.match.simmed += s; state.match.start -= s * 1000; };
      MATCH.calmMinutes = 0;
    });
    await page.evaluate(() => skip(120));
    await until(() => localStorage.getItem(botSaveKey));
    check('datorn spelar ikapp och sparas', true);

    // Räden når datorn, slåss där och svaret kommer tillbaka
    await page.evaluate(() => {
      const c = state.castle;
      const spot = state.tiles.flat().filter(t => t.terrain === 'grass' && !t.building).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      spot[30].building = { type: 'harbor', level: 1, hp: 50, maxHp: 50, rot: 0 };
      castleTile().building.folk = Array.from({ length: 21 }, newResident);
      syncPop(state);
      for (let i = 0; i < 21; i++) addUnit('sword');
      rebuildVillagers(state);
    });
    await photo('match.png');
    const before = await page.evaluate(() => state.match.simmed);
    await page.reload();
    await loaded();
    await page.click('#startBotBtn');
    await press('Fortsätt mot');
    await until(() => state?.match && document.body.classList.contains('in-match'));
    const after = await page.evaluate(() => ({ simmed: state.match.simmed, behind: matchElapsed() - state.match.simmed }));
    check('en avbruten match fortsätter där den var', Math.abs(after.simmed - before) < 30 && after.behind < 3, `${Math.round(before)} s, sedan ${Math.round(after.simmed)} s`);

    await page.evaluate(() => {
      MATCH.calmMinutes = 0;
      if (!finishedHarbors().length) {
        const c = state.castle;
        const spot = state.tiles.flat().filter(t => t.terrain === 'grass' && !t.building).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
        spot[30].building = { type: 'harbor', level: 1, hp: 50, maxHp: 50, rot: 0 };
      }
      state.boats = ['troop', 'troop', 'troop'].map((type, i) => ({ id: `t${i}`, type, left: 0 }));
      while (state.units.length < 21) addUnit('sword');
      sendMatchRaid(state.units.map(u => u.id), 'castle');
      window.skip = s => { state.match.simmed += s; state.match.start -= s * 1000; };
      window.hurry = setInterval(() => { if (!state.match.over) skip(3); }, 250);
    });
    await page.waitForFunction(() => state.match.over, null, { timeout: 90000 });
    const end = await page.evaluate(() => ({ ...state.match.over, title: document.getElementById('endTitle').textContent, frames: document.querySelectorAll('iframe').length, left: localStorage.getItem(botSaveKey) }));
    check('21 soldater fäller en borg utan försvar', end.won === true && end.reason === 'castle', end.title);
    check('datorns rike städas bort efter matchen', end.frames === 0 && end.left === null);
    await photo('vinst.png');
  } finally {
    await browser.close();
  }
}

(async () => {
  headless();
  await browserPart();
  console.log(failures ? `\n${failures} fel` : '\nAllt stämmer');
  process.exit(failures ? 1 : 0);
})();
