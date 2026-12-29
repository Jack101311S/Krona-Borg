// Räder mellan två riken. Rikena delar ingen simulering: den som anfaller skickar ett brev med sina soldater,
// striden räknas bara hos den som anfalls, och ett svarsbrev berättar vilka som seglar hem och med vad.
// Breven är vanlig JSON. Hur de tar sig mellan spelarna (server, länk) avgörs utanför den här filen.

const RIVAL = {
  version: 1,
  maxUnits: CONFIG.raids.shipCrew * CONFIG.raids.maxShips, // så många som får plats på skeppen
  missions: ['led', 'loot', 'burn', 'kidnap', 'castle'], // led: anfallaren styr själv (landing.js). Datorn väljer bland de andra.
  calmTurns: 4,     // så många dagar fritt från sjörövare som måste finnas kvar när soldaterna landstiger
  maxLoot: 400,     // tak per vara i ett svarsbrev
  nameLength: 32
};

const awayRaids = (s = state) => (s.awayRaids = s.awayRaids || []);
const rivalRaids = (s = state) => (s.rivalRaids = s.rivalRaids || []);
const outbox = (s = state) => (s.outbox = s.outbox || []);
// Soldater på räd är fortfarande invånare med lön, men försvarar inte hemma
const awaySoldiers = (s = state) => (s.awayRaids || []).reduce((n, r) => n + r.units.length, 0);
const soldierCount = (s = state) => (s.units || []).length + awaySoldiers(s);

const newRaidId = () => `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const cleanId = id => (typeof id === 'string' && /^[a-z0-9]{4,40}$/i.test(id) ? id : null);
const cleanName = name => String(name || '').replace(/[^\p{L}\p{N} \-]/gu, '').trim().slice(0, RIVAL.nameLength) || 'Unknown';

// Brev kommer från en annan spelares telefon. Bara kända fält släpps in, och ingen soldat är starkare än reglerna tillåter.
function cleanSoldier(u) {
  if (!u || !Object.hasOwn(UNIT_DEFS, u.type)) return null;
  const out = { type: u.type };
  if (u.armored === true) { out.armored = true; out.armorBonus = 4; }
  else if (u.leather === true) { out.leather = true; out.armorBonus = LEATHER_KIT.armor; }
  if (u.shod === true) out.shod = true;
  const hp = Number(u.hp);
  out.hp = Math.max(1, Math.min(unitMaxHp(out), Number.isFinite(hp) ? hp : 1));
  return out;
}

const finishedHarbors = () => state.tiles.flat().filter(t => t.building?.type === 'harbor' && !t.building.build);

/* --- Den som anfaller --- */
function rivalRaidProblem(units, mission, boats = boatsFor(units.length)) {
  if (!state.castle) return 'Place your keep first';
  const wait = matchRaidProblem();
  if (wait) return wait;
  if (!RIVAL.missions.includes(mission)) return 'Choose what the soldiers should do';
  if (!units.length) return 'Choose soldiers to send';
  if (!finishedHarbors().length) return 'Build a harbor to send soldiers';
  if (!boatSeats()) return boatCount('troop') ? 'Troop ship is not ready, or away' : 'Build a troop ship at the harbor';
  if (units.length > boatSeats()) return `Troop ships hold at most ${boatSeats()} soldiers`;
  if (boats.cargo > freeBoats('cargo').length) return 'Not enough cargo boats at home';
  return null;
}

// Soldaterna lämnar byn. Ger brevet som ska till motståndaren, eller null.
// Truppskeppen räknas ut efter soldaterna, cargo är antalet varubåtar.
function sendRivalRaid(ids, mission, name, cargo = 0) {
  const wanted = new Set(ids);
  const units = state.units.filter(u => wanted.has(u.id));
  const boats = { ...boatsFor(units.length), cargo };
  const problem = rivalRaidProblem(units, mission, boats);
  if (problem) { showToast(problem); return null; }
  const id = newRaidId();
  const crew = units.map(cleanSoldier);
  state.units = state.units.filter(u => !wanted.has(u.id));
  for (const u of units) selectedUnitIds.delete(u.id);
  awayRaids().push({ id, mission, turn: state.turn, units: crew, boats });
  sendBoats(boats, id);
  showToast(crew.length === 1 ? 'A soldier sets sail' : `${crew.length} soldiers set sail`);
  saveGame(true);
  return { v: RIVAL.version, kind: 'raid', id, name: cleanName(name), mission, boats, units: crew.map(u => ({ ...u })) };
}

// Svarsbrevet: de överlevande kommer hem med bytet. Samma brev två gånger gör ingenting andra gången.
function receiveRivalReport(letter) {
  if (letter?.v !== RIVAL.version || letter.kind !== 'report') return null;
  const raid = awayRaids().find(r => r.id === letter.id);
  if (!raid) return null;
  state.awayRaids = awayRaids().filter(r => r !== raid);

  // Bara soldater som verkligen skickades kan komma hem, och aldrig friskare än när de for
  const home = [];
  const seen = new Set();
  for (const s of Array.isArray(letter.survivors) ? letter.survivors : []) {
    const sent = raid.units[s?.i];
    if (!sent || seen.has(s.i)) continue;
    seen.add(s.i);
    const hp = Number(s.hp);
    home.push({ ...sent, hp: Math.max(1, Math.min(sent.hp, Number.isFinite(hp) ? hp : 1)) });
  }
  const harbor = finishedHarbors()[0] || state.castle;
  for (const s of home) {
    const u = addUnit(s.type, harbor);
    if (u) Object.assign(u, s);
  }
  const dead = raid.units.length - home.length;
  returnBoats(raid.id, home.length > 0);
  for (let i = 0; i < dead; i++) removeResident(state);

  const loot = {};
  for (const key of ['gold', ...STOCK_KEYS]) {
    const n = Math.floor(Number(letter.loot?.[key]));
    if (!home.length || !(n > 0)) continue;
    loot[key] = addGoods(key, Math.min(RIVAL.maxLoot, n), harbor); // det som inte får plats i lagren går förlorat
  }
  let captives = 0;
  const taken = Math.min(home.length, Math.max(0, Math.floor(Number(letter.captives)) || 0));
  while (captives < taken && addResident(state)) captives++;
  trimUnits(state);
  recalcPop(state);
  rebuildVillagers(state);
  if (state.pop === 0) state.defeat = 'deserted';
  const result = { id: raid.id, mission: raid.mission, home: home.length, dead, loot, captives, castle: letter.castle === true, turnedBack: letter.turnedBack === true };
  showToast(result.castle ? 'The opponent\'s keep has fallen'
    : result.turnedBack ? 'The ships found no beach and turned back'
    : home.length ? `${home.length} of ${raid.units.length} soldiers returned home` : 'No one returned from the raid');
  saveGame(true);
  return result;
}

/* --- Den som anfalls --- */
// Tar emot ett brev om en räd. Skeppen syns så snart inga sjörövare är i vägen.
function receiveRivalRaid(letter) {
  const id = cleanId(letter?.id);
  if (letter?.v !== RIVAL.version || letter.kind !== 'raid' || !id) return false;
  if (!RIVAL.missions.includes(letter.mission) || !Array.isArray(letter.units)) return false;
  if (!letter.units.length || letter.units.length > RIVAL.maxUnits) return false;
  const units = letter.units.map(cleanSoldier);
  if (units.includes(null)) return false;
  state.seenRaids = state.seenRaids || [];
  if (state.seenRaids.includes(id)) return false;
  state.seenRaids.push(id);
  rivalRaids().push({ id, name: cleanName(letter.name), mission: letter.mission, units, boats: cleanBoats(letter.boats, units.length), phase: 'waiting', survivors: [], loot: {}, captives: 0 });
  saveGame(true);
  return true;
}

function updateRivalRaids() {
  const raids = state.rivalRaids;
  if (!raids?.length || !state.castle) return;
  const active = raids.find(r => r.phase !== 'waiting');
  if (state.defeat) {
    // Riket föll: alla som lever tar sig hem, även de som aldrig hann i land
    for (const r of [...raids]) finishRivalRaid(r);
    return;
  }
  if (active) {
    if (active.phase === 'ashore' && !state.enemies.some(e => e.raid === active.id && e.hp > 0)) finishRivalRaid(active);
    return;
  }
  const { sightTurns } = CONFIG.raids;
  if (state.enemies.length || state.ships?.length || getNextRaidTurnInfo().turnsLeft <= sightTurns * 2 + RIVAL.calmTurns) return;
  const raid = raids[0];
  const ships = launchShips(state.turn, sightTurns * CONFIG.daySeconds, raid);
  if (!ships.length) {
    raid.turnedBack = true;
    finishRivalRaid(raid);
    return;
  }
  raid.phase = 'sailing';
  showToast(`Ships from ${raid.name} are approaching`);
  sound.alert();
}

// Alla skepp i räden är framme: soldaterna kliver i land
function landRivalRaid(raid) {
  const ships = state.ships.filter(s => s.raid === raid.id);
  const taken = new Set();
  const spots = [];
  for (const ship of ships) {
    for (const tile of disembarkTiles(ship, taken)) spots.push([tile, ship]);
    ship.phase = 'ashore';
    ship.t = 0;
    if (ship.home) ship.path = ship.home;
  }
  const target = pickRaidTarget(raid.mission, new Set()) || { x: state.castle.x, y: state.castle.y };
  const mission = ['led', 'loot', 'castle'].includes(raid.mission) ? raid.mission : target.keep || 'loot';
  raid.units.forEach((u, i) => {
    const [tile, ship] = spots[i];
    state.enemies.push({
      id: `${raid.id}_${i}`,
      x: tile.x,
      y: tile.y,
      hp: u.hp,
      maxHp: unitMaxHp(u),
      atk: UNIT_DEFS[u.type].atk / ENEMY_HIT_SHARE, // samma skada per hugg som soldaten gör hemma
      armor: unitArmor(u),
      mission,
      tx: target.x,
      ty: target.y,
      homeX: ship.water.x,
      homeY: ship.water.y,
      ship: ship.id,
      wave: raidWave(state.turn),
      wrecksLeft: mission === 'castle' ? 4 : 1,
      raid: raid.id,
      crew: i,
      type: u.type,
      shod: u.shod
    });
  });
  raid.phase = 'ashore';
  showToast(`${raid.units.length === 1 ? 'A soldier' : `${raid.units.length} soldiers`} from ${raid.name} have landed`);
  sound.alert();
}

const raidOfEnemy = e => (e.raid ? rivalRaids().find(r => r.id === e.raid) : null);

// En soldat är tillbaka på skeppet. Bara det den bär med sig räknas som byte.
function boardRival(e) {
  const raid = raidOfEnemy(e);
  if (!raid) return;
  raid.survivors.push({ i: e.crew, hp: Math.ceil(e.hp) });
  for (const [key, n] of Object.entries(e.loot || {})) raid.loot[key] = (raid.loot[key] || 0) + n;
  raid.captives += e.captives || 0;
}

function finishRivalRaid(raid) {
  if (raid.phase === 'ashore') {
    for (const e of state.enemies) if (e.raid === raid.id && e.hp > 0) boardRival(e);
  } else {
    raid.survivors = raid.units.map((u, i) => ({ i, hp: Math.ceil(u.hp) }));
  }
  // Stupade alla ligger bytet kvar i de övergivna skeppen, och byn hämtar hem det
  if (!raid.survivors.length && !state.defeat) {
    for (const [key, n] of Object.entries(raid.loot)) addGoods(key, n);
    raid.loot = {};
  }
  state.rivalRaids = rivalRaids().filter(r => r !== raid);
  outbox().push({
    v: RIVAL.version,
    kind: 'report',
    id: raid.id,
    survivors: raid.survivors,
    loot: raid.loot,
    captives: raid.captives,
    castle: state.defeat === 'castle' && state.felledBy === raid.id,
    turnedBack: Boolean(raid.turnedBack)
  });
}

// Breven som väntar på att skickas. De ligger kvar i sparfilen tills de har hämtats.
function takeOutbox() {
  const letters = outbox();
  state.outbox = [];
  return letters;
}
