// Match mellan två spelare: båda börjar varsitt nytt rike på likadana öar och delar bara klocka och brev (rivals.js).
// Här finns reglerna. Hur spelarna hittar varandra och hur breven skickas ligger i js/net/match-net.js.
// Filen vet inget om nätet, så samma match går att spela mot datorn.

const MATCH = {
  minutes: 40,
  calmMinutes: 8,       // ingen kan skicka soldater före det
  castleSeconds: 120,   // den som inte har satt ut sin borg får den utsatt
  awaySeconds: 120,     // så länge får man vara borta. Samma tid finns i firebase/database.rules.json.
  start: { gold: 60, wood: 80, stone: 40, bread: 80, weapons: 3 }
};

// Skillnaden mellan serverns klocka och telefonens, i millisekunder
let matchClockOffset = 0;
const matchNow = () => Date.now() + matchClockOffset;
const matchElapsed = () => (matchNow() - state.match.start) / 1000;
const matchSecondsLeft = () => Math.max(0, MATCH.minutes * 60 - matchElapsed());
const matchCalmLeft = () => Math.max(0, MATCH.calmMinutes * 60 - matchElapsed());
const clockText = s => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

function newMatchState({ room, seed, start, foe }) {
  const s = createNewState(seed);
  Object.assign(s, MATCH.start);
  keepFreshLand(s); // sparar tid när bilden av ön ska skickas (landing.js)
  s.match = { room, start, foe, simmed: 0, log: [], over: null };
  return s;
}

// Vem som är starkast när tiden är ute
const matchScore = (s = state) => s.pop + soldierCount(s);

function matchLog(text) {
  state.match.log.unshift({ at: Math.max(0, Math.round(matchElapsed())), text });
  state.match.log.length = Math.min(state.match.log.length, 12);
}

// null = soldater får skickas
function matchRaidProblem() {
  if (!state.match) return null;
  if (state.match.over) return 'Matchen är slut';
  const calm = matchCalmLeft();
  return calm > 0 ? `Fred i ${clockText(calm)} till` : null;
}

function placeMatchCastle() {
  const c = Math.floor(CONFIG.gridSize / 2);
  const spot = state.tiles.flat().filter(t => canBuildOn(BUILD_DEFS.castle, t))
    .sort((a, b) => Math.hypot(a.x - c, a.y - c) - Math.hypot(b.x - c, b.y - c))[0];
  if (!spot || !placeBuilding(spot.x, spot.y, 'castle')) return;
  selectedBuildId = null;
  renderPlacePanel();
  focusCastle();
  showToast('Tiden gick ut. Borgen sattes ut åt dig.');
}

// Båda rikena följer serverns klocka. En telefon som är långsam, eller har varit låst, räknar ikapp.
function simulateMatch() {
  const m = state.match;
  const now = Math.min(matchElapsed(), MATCH.minutes * 60);
  if (!state.castle) {
    m.simmed = Math.max(0, now);
    if (now > MATCH.castleSeconds) placeMatchCastle();
    return;
  }
  const behind = now - m.simmed;
  const step = behind > 2 ? 0.1 : 0.05;
  const most = behind > 2 ? 10 : 4;
  for (let i = 0; i < most && m.simmed < now && !state.defeat; i++) {
    const dt = Math.min(step, now - m.simmed);
    simulate(dt);
    m.simmed += dt;
  }
}

/* --- Matchens gång, oavsett vem motståndaren är --- */
// matchLink är kopplingen till motståndaren: en annan spelare (js/net/match-net.js) eller datorn.
//   name          vad man själv heter för motståndaren
//   send(brev)    lämnar över ett brev. Motståndarens brev kommer in genom receiveMatchLetter.
//   update()      anropas några gånger i sekunden, avgör när matchen är slut och anropar då endMatch
//   orders(o)     lämnar över order till egna soldater på motståndarens ö (landing.js)
//   live(bild)    lämnar över bilden av en landstigning här, till den som anfaller. Behövs inte mot datorn.
//   giveUp()      spelaren ger upp
//   note()        kort text om motståndarens kontakt, eller null
//   close()       matchen är slut
let matchLink = null;

// En sparad match i samma rum fortsätter där den var, annars börjar en ny
function startMatch(link, setup) {
  matchLink = link;
  if (!(loadMatch() && state.match?.room === setup.room)) state = newMatchState(setup);
  saveGame(true);
  startMatchView();
}

function updateMatch() {
  if (!matchLink || state.match.over) return;
  if (state.outbox?.length) { takeOutbox().forEach(l => matchLink.send(l)); saveGame(true); }
  sendLedOrders();
  if (matchLink.live) {
    const frame = liveFrame();
    if (frame) matchLink.live(frame);
  }
  matchLink.update();
}

function sendMatchRaid(ids, mission = 'led', cargo = 0) {
  const letter = sendRivalRaid(ids, mission, matchLink?.name, cargo);
  if (!letter) return false;
  matchLink.send(letter);
  matchLog(`Du skickade ${letter.units.length} ${letter.units.length === 1 ? 'soldat' : 'soldater'}`);
  saveGame(true);
  return true;
}

function receiveMatchLetter(letter) {
  if (!state?.match || state.match.over) return;
  if (letter?.kind === 'raid') {
    if (matchCalmLeft() > 5) return;
    if (receiveRivalRaid({ ...letter, name: state.match.foe })) matchLog(`${state.match.foe} har skickat soldater mot dig`);
    return;
  }
  const res = receiveRivalReport(letter);
  if (!res) return;
  if (visit?.id === res.id) { leaveVisit(); visit = null; }
  matchLog(raidResultText(res));
  showToast(raidResultText(res));
}

function raidResultText(r) {
  const loot = Object.entries(r.loot).filter(([, n]) => n > 0).map(([key, n]) => `${n} ${STORE_NAMES[key]}`);
  if (r.captives) loot.push(`${r.captives} ${r.captives === 1 ? 'invånare' : 'nya invånare'}`);
  if (r.turnedBack) return 'Skeppen hittade ingen strand och vände hem';
  if (!r.home) return `Räden misslyckades, alla ${r.dead} soldater stupade`;
  return `Räden är hemma: ${r.home} överlevde, ${r.dead} stupade${loot.length ? `. Byte: ${loot.join(', ')}` : ''}`;
}

function forgetMatch() {
  try { localStorage.removeItem(CONFIG.matchSaveKey); } catch (e) {}
}

// won är null vid oavgjort. scores finns bara när tiden tog slut.
function endMatch(won, reason, scores) {
  if (!state.match || state.match.over) return;
  state.match.over = { won, reason };
  matchLink?.close();
  matchLink = null;
  leaveVisit();
  visit = null;
  forgetMatch();
  showMatchEnd(won, reason, scores);
}
