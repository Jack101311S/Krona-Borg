// Landstigning: soldater som deras egen spelare styr på motståndarens ö. En räd med uppdraget 'led'.
// Striden räknas hos den som anfalls, precis som andra räder (rivals.js). Dit kommer order, och därifrån skickas bilden:
//   karta     alla hus och det som skiljer ön från en ny ö med samma frö. Skickas när skeppen siktas och ibland efter det.
//   ögonblick soldater, skepp, byte och de hus som ändrats sedan kartan. Skickas ett par gånger i sekunden.
//   order     allt anfallaren har bestämt hittills, med ett löpnummer per soldat. Tappas något på vägen gör nästa jobbet.
// Anfallaren ser alltid öns land, men hus och folk bara runt sina egna soldater och skepp. Resten ligger i dimma,
// och hus man har sett står kvar som de såg ut då.
// Hur det tar sig mellan spelarna avgörs i match-net.js och bot-match.js. Bilden visas av js/ui/landing-ui.js.

const LED = {
  stay: 360,     // så många sekunder väntar skeppen vid stranden, sedan går alla ombord
  board: 60,     // och så länge får de på sig att hinna fram
  quiet: 25,     // hörs ingen order på så här länge plundrar soldaterna på egen hand
  steer: 90,     // så länge efter att skeppen siktats går det att välja en annan strand
  load: 15,      // så mycket bär en soldat
  grab: 5,       // så mycket tar en soldat åt gången
  chase: 4,      // den som står utan order möter fiender inom så många rutor
  sight: 6.5,    // så många rutor ser en soldat genom dimman på motståndarens ö
  shipSight: 5.5,
  remap: 40      // så många ändrade hus innan hela kartan skickas på nytt
};
const LED_ORDERS = ['move', 'hit', 'loot', 'burn', 'storm', 'home'];
const LOOT_FIRST = ['gold', 'weapons', 'armor', 'tools', 'leather', 'iron']; // det dyraste tas först
const isDwelling = type => type !== 'castle' && Boolean(HOME_TYPES[type]);
const shortId = o => String(o.id).split('_').pop();
const isTile = (x, y) => Number.isInteger(x) && Number.isInteger(y) && Boolean(state.tiles[y]?.[x]);
const ledHere = () => (state?.rivalRaids || []).find(r => r.mission === 'led' && r.phase !== 'waiting');

/* ============================================================================
   HOS DEN SOM ANFALLS
   ============================================================================ */
function receiveOrders(msg) {
  const raid = (state?.rivalRaids || []).find(r => r.mission === 'led' && r.id === msg?.id);
  if (!raid) return false;
  const { land } = msg;
  if (land && land.n > (raid.landN || 0) && isTile(land.x, land.y)) {
    raid.landN = land.n;
    raid.near = { x: land.x, y: land.y };
    if (raid.phase === 'sailing') steerShips(raid);
  }
  if (raid.phase !== 'ashore' || raid.time >= LED.stay || !msg.units || typeof msg.units !== 'object') return true;
  for (const e of state.enemies) {
    const o = e.raid === raid.id && msg.units[e.crew];
    if (!o || !(o.n > (e.orderN || 0)) || !LED_ORDERS.includes(o.k)) continue;
    if (['move', 'loot', 'burn', 'storm'].includes(o.k) && !isTile(o.x, o.y)) continue;
    e.orderN = Number(o.n);
    e.order = { k: o.k, x: o.x, y: o.y, t: String(o.t || '') };
    e.haul = false;
    raid.heard = true;
    raid.alone = false;
  }
  return true;
}

// Skeppen svänger mot en annan strand, från där de är just nu
function steerShips(raid) {
  if ((raid.sailed || 0) > LED.steer) return false;
  const old = state.ships.filter(s => s.raid === raid.id);
  const rest = state.ships.filter(s => s.raid !== raid.id);
  const left = Math.max(...old.map(s => s.secs - s.t));
  state.ships = [...rest];
  const ships = launchShips(state.turn, left, raid);
  if (!ships.length) { state.ships = [...rest, ...old]; return false; }
  ships.forEach((ship, i) => {
    const at = shipPos(old[i % old.length]);
    const [outer, beach] = ship.path.slice(-2);
    ship.home = ship.path; // hem seglar de rakt ut till havs
    ship.path = [{ x: at.x, y: at.y }, ...seaRoute(at, outer), beach];
    ship.secs = Math.max(left, shipPathLength(ship.path) / (CONFIG.raids.shipSpeed * 2));
  });
  // Alla skepp lägger till samtidigt
  const secs = Math.max(...ships.map(s => s.secs));
  for (const ship of ships) ship.secs = secs;
  return true;
}
function seaRoute(from, to) {
  const start = state.tiles[Math.round(from.y)]?.[Math.round(from.x)];
  const goal = state.tiles[to.y]?.[to.x];
  if (!isOpenSea(start) || !goal || start === goal) return [to];
  const prev = new Map([[start, null]]);
  const queue = [start];
  for (let i = 0; i < queue.length && !prev.has(goal); i++) {
    for (const nb of neighbors(queue[i].x, queue[i].y)) {
      if (!isOpenSea(nb) || prev.has(nb)) continue;
      prev.set(nb, queue[i]);
      queue.push(nb);
    }
  }
  if (!prev.has(goal)) return [to];
  const steps = [];
  for (let t = goal; t; t = prev.get(t)) steps.unshift({ x: t.x, y: t.y });
  return smoothPath(steps, isOpenSea, () => 1);
}

// Tiden för räden: vad som händer när ingen styr, och när skeppen ska hem
function updateLanding(dt) {
  const raid = ledHere();
  if (!raid) return;
  if (raid.phase === 'sailing') { raid.sailed = (raid.sailed || 0) + dt; return; }
  raid.time = (raid.time || 0) + dt;
  const crew = state.enemies.filter(e => e.raid === raid.id && e.hp > 0);
  if (raid.time >= LED.stay) {
    for (const e of crew) if (e.order?.k !== 'home') e.order = { k: 'home' };
    if (raid.time < LED.stay + LED.board) return;
    // Den som inte hittar fram till skeppen räknas som ombord ändå, annars tar räden aldrig slut
    for (const e of crew) boardShip(e);
    state.enemies = state.enemies.filter(e => e.raid !== raid.id);
    return;
  }
  if (!raid.heard && !raid.alone && raid.time > LED.quiet) {
    raid.alone = true;
    const at = pickRaidTarget('loot', new Set());
    if (at) for (const e of crew) e.order = { k: 'loot', ...at };
  } else if (raid.alone) {
    for (const e of crew) if (!e.order) e.order = { k: 'home' };
  }
}

/* --- En soldat --- */
function strikeSoldier(e, guard, dmg) {
  e.atkCd = CONFIG.strikeSeconds;
  guard.hp -= dmg;
  spawnBurst(guard.x, guard.y, '#f87171', 8);
  spawnFloatingText(guard.x, guard.y, `-${dmg} HP`, '#f87171');
  if (guard.hp > 0) return;
  state.units = state.units.filter(u => u !== guard);
  removeResident(state);
  showToast(`${UNIT_DEFS[guard.type].name} stupade`);
  if (state.pop === 0) state.defeat = 'deserted';
}
function ledStrike(e, u) {
  if (e.atkCd > 0) return;
  if (tileGap(e, u) > 1) arrows.push({ sx: e.x + 0.5, sy: e.y + 0.5, tx: u.x + 0.5, ty: u.y + 0.5, t: 0 });
  strikeSoldier(e, u, Math.max(2, UNIT_DEFS[e.type].atk - unitArmor(u)));
}

// Ett steg på väg till en ruta eller ett hus. Är vägen stängd bryter de sig igenom. false = det går inte att komma dit.
function ledWalk(e, x, y) {
  e.tx = x;
  e.ty = y;
  let to = enemyRoute(e);
  if (!to) {
    to = siegeStep(e);
    if (!to) return false;
    if (to.wreck) { raidHitBuilding(e, to.x, to.y, false); return true; }
  }
  const inWay = unitAt(to.x, to.y);
  if (inWay) { ledStrike(e, inWay); return true; }
  moveTo(e, to.x, to.y, lineCost(e, to, t => isWading(t) ? CONFIG.wadeSlow : roadAt(t) ? 0.5 : 1) / unitSpeed(e));
  return true;
}
// Står två på samma ruta tar den ena en ledig bredvid, så att alla syns och kan väljas
function ledSpread(e, ok = () => true) {
  if (!state.enemies.some(o => o !== e && o.raid === e.raid && o.hp > 0 && o.x === e.x && o.y === e.y && o.crew < e.crew)) return false;
  const free = raidSteps(e.x, e.y).filter(([x, y]) => !unitAt(x, y) && !enemyAt(x, y) && ok(x, y))
    .sort((a, b) => a[2] - b[2])[0];
  if (!free) return false;
  moveTo(e, free[0], free[1], free[2] / unitSpeed(e));
  return true;
}

const shipRoom = raid => boatHold(raid.boats)
  - sumGoods(raid.loot) - state.enemies.reduce((n, e) => n + (e.raid === raid.id ? sumGoods(e.loot) : 0), 0);
// Det som går att ta i ett hus: [vara, hur mycket, lådan den ligger i]
function lootIn(b) {
  if (!b || b.build) return [];
  const out = [];
  if ((b.type === 'treasury' || b.type === 'castle') && state.gold >= 1) out.push(['gold', Math.floor(state.gold), null]);
  for (const box of ['stock', 'out', 'shelf']) {
    for (const [key, n] of Object.entries(b[box] || {})) if (n >= 1) out.push([key, Math.floor(n), box]);
  }
  const rank = key => (LOOT_FIRST.indexOf(key) + 1 || 99);
  return out.sort((a, b) => rank(a[0]) - rank(b[0]) || b[1] - a[1]);
}
function ledLoot(e, b, at, raid) {
  if (isDwelling(b.type)) {
    // Ur ett bostadshus följer en av de boende med
    if (e.captives || !b.folk?.length || b.build) { e.order = null; return; }
    removeResident(state, { b });
    e.captives = 1;
    e.haul = true;
    trimUnits(state);
    shiftAllJoy(state, -4);
    rebuildVillagers(state);
    showToast('En invånare rövades bort');
    if (state.pop === 0) state.defeat = 'deserted';
    return;
  }
  const carried = sumGoods(e.loot);
  const [found] = lootIn(b);
  const n = found ? Math.min(LED.grab, found[1], LED.load - carried, Math.floor(shipRoom(raid))) : 0;
  if (n <= 0) {
    if (carried > 0) e.haul = true;
    else e.order = null;
    return;
  }
  const [key, , box] = found;
  if (box) b[box][key] -= n;
  if (!box || box === 'stock') state[key] = Math.max(0, state[key] - n);
  e.loot = e.loot || {};
  e.loot[key] = (e.loot[key] || 0) + n;
  e.atkCd = CONFIG.strikeSeconds;
  spawnFloatingText(at.x, at.y, `-${n} ${STORE_NAMES[key]}`, '#fdba74');
}
function unloadAtShip(e, raid) {
  for (const [key, n] of Object.entries(e.loot || {})) raid.loot[key] = (raid.loot[key] || 0) + n;
  raid.captives += e.captives || 0;
  if (sumGoods(e.loot)) shiftAllJoy(state, -1);
  e.loot = {};
  e.captives = 0;
  e.haul = false;
}

function updateLed(e) {
  if (e.md && e.mt < e.md) return; // mitt i ett steg
  const raid = raidOfEnemy(e);
  if (!raid) { e.hp = 0; return; }
  const o = e.order;
  const { range } = UNIT_DEFS[e.type];

  // Den som ska gå någonstans går, även förbi fiender. Alla andra slåss med dem som är inom räckhåll.
  if (o?.k !== 'move' && o?.k !== 'home') {
    const near = state.units.filter(u => u.hp > 0 && tileGap(u, e) <= range).sort((a, b) => a.hp - b.hp);
    const prey = o?.k === 'hit' ? state.units.find(u => shortId(u) === o.t) : null;
    if (o?.k === 'hit' && !prey) { e.order = null; return; }
    const foe = near.includes(prey) ? prey : near.find(u => !prey || tileGap(u, e) <= 1);
    if (foe) { ledStrike(e, foe); return; }
    if (prey) { if (!ledWalk(e, prey.x, prey.y)) e.order = null; return; }
  }
  if (!o) {
    const foe = state.units.filter(u => tileGap(u, e) <= LED.chase).sort((a, b) => tileGap(a, e) - tileGap(b, e))[0];
    if (!(foe && ledWalk(e, foe.x, foe.y))) ledSpread(e);
    return;
  }
  if (o.k === 'move') {
    if (e.x === o.x && e.y === o.y || !ledWalk(e, o.x, o.y)) e.order = null;
    return;
  }
  if (o.k === 'home' || e.haul) {
    if (e.x !== e.homeX || e.y !== e.homeY) {
      if (!ledWalk(e, e.homeX, e.homeY) && o.k !== 'home') e.order = null;
      return;
    }
    unloadAtShip(e, raid);
    if (o.k !== 'home') return;
    boardShip(e);
    e.hp = 0;
    e.gone = true;
    return;
  }

  // Plundra, bränn eller storma ett hus
  const at = anchorOf(o.x, o.y);
  const b = state.tiles[at.y][at.x].building;
  if (!b || isPassage(b.type) && o.k !== 'storm') { e.haul = sumGoods(e.loot) > 0; if (!e.haul) e.order = null; return; }
  e.tx = at.x;
  e.ty = at.y;
  if (!nearRaidTarget(e)) { if (!ledWalk(e, at.x, at.y)) e.order = null; return; }
  const cells = footprint(at.x, at.y, b.type, b.rot);
  const touches = (x, y) => cells.some(([cx, cy]) => tileGap({ x, y }, { x: cx, y: cy }) <= 1);
  if (e.atkCd > 0 || ledSpread(e, touches)) return;
  if (o.k === 'loot') { ledLoot(e, b, at, raid); return; }
  if (o.k === 'burn') {
    if (isBurning(b) || isRuin(b) || igniteBuilding(at.x, at.y, FIRE.raidHeat)) { e.atkCd = CONFIG.strikeSeconds; e.order = null; return; }
  }
  const [cx, cy] = cells.find(([x, y]) => tileGap(e, { x, y }) <= 1);
  raidHitBuilding(e, cx, cy, true);
}

/* --- Bilden som skickas --- */
// En ö med samma frö ser likadan ut hos båda, så bara det som ändrats behöver skickas
const LAND_KEYS = ['terrain', 'soil', 'river', 'moat'];
let freshLand = null; // { seed, tiles }
function freshTiles(seed) {
  if (freshLand?.seed !== seed) freshLand = { seed, tiles: generateMap(CONFIG.gridSize, seededRandom(seed)) };
  return freshLand.tiles;
}
function keepFreshLand(s) { freshLand = { seed: s.seed, tiles: s.tiles.map(row => row.map(t => ({ ...t }))) }; }
const round2 = n => Math.round((n || 0) * 100) / 100;
const goodsHint = b => Math.ceil(lootIn(b).reduce((n, [, have]) => n + have, 0) / 10) * 10;
function packBuilding(t) {
  const b = t.building;
  const site = isRuin(b) ? 'r' : b.build ? Math.floor(buildProgress(b.build) * 9) : '';
  const fire = b.fire ? [b.fire.out ? 0 : Math.max(0.1, b.fire.heat).toFixed(1), b.fire.char.toFixed(1)] : ['', ''];
  return [t.x, t.y, b.type, b.rot || 0, b.level, Math.ceil(b.hp / b.maxHp * 20) * 5, site, ...fire, isDwelling(b.type) ? (b.folk || []).length : goodsHint(b)].join();
}
const packBuildings = () => new Map(state.tiles.flat().filter(t => t.building && t.building.type !== 'part').map(t => [`${t.x},${t.y}`, packBuilding(t)]));

let liveBase = null; // kartan som skickades senast: { id, n, houses }
function packMap(raid, houses) {
  const n = (raid.mapN = (raid.mapN || 0) + 1);
  liveBase = { id: raid.id, n, houses };
  const was = freshTiles(state.seed);
  const land = state.tiles.flat().filter(t => LAND_KEYS.some(k => (t[k] ?? null) !== (was[t.y][t.x][k] ?? null)))
    .map(t => [t.x, t.y, ...LAND_KEYS.map(k => t[k] ?? null)]);
  return { id: raid.id, n, castle: [state.castle.x, state.castle.y], land, houses: [...houses.values()].join(';') };
}
// Det som ska skickas just nu, eller null: { map, tick }. map finns bara med när den är ny.
function liveFrame() {
  const raid = ledHere();
  if (!raid || !state.castle) { liveBase = null; return null; }
  const houses = packBuildings();
  let map = null, diff = [], gone = [];
  if (liveBase?.id === raid.id) {
    for (const [at, text] of houses) if (liveBase.houses.get(at) !== text) diff.push(text);
    for (const at of liveBase.houses.keys()) if (!houses.has(at)) gone.push(at);
  }
  if (liveBase?.id !== raid.id || diff.length + gone.length > LED.remap) {
    map = packMap(raid, houses);
    diff = gone = [];
  }
  const steps = o => [o.x, o.y, o.fx ?? o.x, o.fy ?? o.y, round2(o.mt), round2(o.md), Math.ceil(o.hp)];
  const ships = state.ships.filter(s => s.raid === raid.id);
  const tick = {
    id: raid.id, m: liveBase.n, ph: raid.phase, day: [state.turn, state.seasonIdx, round2(state.dayTime)],
    left: Math.ceil(raid.phase === 'ashore' ? Math.max(0, LED.stay - (raid.time || 0)) : Math.max(0, ...ships.map(s => s.secs - s.t))),
    loot: raid.loot, cap: raid.captives, hold: boatHold(raid.boats), aboard: raid.survivors.length,
    me: state.enemies.filter(e => e.raid === raid.id && e.hp > 0).map(e => [e.crew, ...steps(e), round2(e.atkCd), e.orderN || 0, e.order?.k || '', sumGoods(e.loot) + (e.captives || 0)]),
    foe: [
      ...state.units.map(u => [shortId(u), ...steps(u), round2(u.cd), unitMaxHp(u), u.type]),
      ...state.enemies.filter(e => e.raid !== raid.id && e.hp > 0).map(e => [`v${shortId(e)}`, ...steps(e), round2(e.atkCd), e.maxHp, 'viking'])
    ],
    ships: ships.map(s => [s.phase, round2(s.t), round2(s.secs), s.path.map(p => [round2(p.x), round2(p.y)]), [s.land.x, s.land.y], s.kind]),
    houses: diff.join(';'), gone: gone.join(';')
  };
  return { map, tick };
}

/* ============================================================================
   HOS DEN SOM ANFALLER
   visit är motståndarens ö så som man känner till den. Den finns under hela matchen, tick bara medan en räd pågår. Spelets state är alltid det egna riket, utom inuti onVisit.
   ============================================================================ */
let visit = null; // { id, state, seen, truth, on, inside, home, tool, tick, ... }
const ledAway = () => (state?.awayRaids || []).find(r => r.mission === 'led');

// Kör fn med motståndarens ö i stället för den egna. Pilar och gnistor hör till den ö där de flyger.
function onVisit(fn) {
  if (!visit?.state || visit.inside) return fn();
  const own = { state, villagers, arrows, particles, floatingTexts, splashes };
  visit.home = state;
  visit.inside = true;
  ({ state, villagers, arrows, particles, floatingTexts, splashes } = { ...visit.fx, state: visit.state });
  try { return fn(); } finally {
    visit.fx = { villagers, arrows, particles, floatingTexts, splashes };
    visit.inside = false;
    visit.home = null;
    ({ state, villagers, arrows, particles, floatingTexts, splashes } = own);
  }
}

function unpackBuilding(tiles, text) {
  const [xs, ys, type, rot, level, hp, site, heat, char, goods] = text.split(',');
  const x = Number(xs), y = Number(ys);
  if (!tiles[y]?.[x] || !Object.hasOwn(BUILD_DEFS, type)) return;
  const old = tiles[y][x].building;
  if (old && (old.type !== type || old.rot !== Number(rot))) clearBuilding(tiles, x, y);
  const b = old?.type === type ? old : { type };
  Object.assign(b, { rot: Number(rot), level: Math.max(1, Math.min(9, Number(level) || 1)), hp: Number(hp), maxHp: 100, goods: Number(goods) || 0 });
  delete b.build;
  delete b.fire;
  if (site === 'r') b.build = { ruin: true };
  else if (site !== '') b.build = { trips: 9, delivered: Number(site), work: 9, workLeft: 9 - Number(site) };
  if (heat !== '') b.fire = { heat: Number(heat), char: Number(char), wet: 0, out: Number(heat) === 0 };
  for (const [px, py] of footprint(x, y, type, b.rot)) {
    if (tiles[py]?.[px]) tiles[py][px].building = px === x && py === y ? b : { type: 'part', at: { x, y }, level: 1, hp: 1, maxHp: 1 };
  }
}
function clearBuilding(tiles, x, y) {
  const b = tiles[y]?.[x]?.building;
  if (!b || b.type === 'part') return;
  for (const [px, py] of footprint(x, y, b.type, b.rot)) if (tiles[py]?.[px]) tiles[py][px].building = null;
}

// Ön utan hus, och det man har sett tidigare i matchen. Det sedda ligger i det egna riket och sparas med det.
function openVisit() {
  const seen = { houses: {}, land: {} };
  if (state.match) state.match.seen = state.match.seen || seen;
  const v = {
    id: null, state: null, seen: state.match?.seen || seen, truth: null, on: false, inside: false, home: null, tool: 'loot', tick: null,
    fx: { villagers: [], arrows: [], particles: [], floatingTexts: [], splashes: [] }
  };
  const tiles = freshTiles(state.seed).map(row => row.map(t => ({ ...t, building: null })));
  v.state = {
    visit: true, seed: state.seed, turn: state.turn, seasonIdx: state.seasonIdx, dayTime: state.dayTime, pop: 0, happiness: 50,
    units: [], enemies: [], ships: [], tiles, castle: null, sight: new Uint8Array(tiles.length ** 2)
  };
  for (const [at, land] of Object.entries(v.seen.land)) setLand(v.state, at, land);
  for (const text of Object.values(v.seen.houses)) showHouse(v, text);
  return v;
}
// Räden är över: soldaterna är borta och dimman lägger sig, men husen man såg finns kvar
function endVisitRaid() {
  if (!visit) return;
  Object.assign(visit, { id: null, tick: null, truth: null, mapN: null, said: null });
  Object.assign(visit.state, { units: [], enemies: [], ships: [] });
  visit.state.sight.fill(0);
  coolUnseen(visit);
}

/* --- Dimman --- */
const splitAt = at => at.split(',').map(Number);
const inSight = (s, x, y) => s.sight[y * s.tiles.length + x] === 1;
function houseInSight(s, text) {
  const [x, y, type, rot] = text.split(',');
  return Object.hasOwn(BUILD_DEFS, type) && footprint(Number(x), Number(y), type, Number(rot)).some(([px, py]) => s.tiles[py]?.[px] && inSight(s, px, py));
}
function lookAround(s, eyes) {
  const n = s.tiles.length;
  s.sight.fill(0);
  for (const { x, y, r } of eyes) {
    for (let py = Math.max(0, Math.ceil(y - r)); py <= Math.min(n - 1, y + r); py++) {
      for (let px = Math.max(0, Math.ceil(x - r)); px <= Math.min(n - 1, x + r); px++) {
        if (Math.hypot(px - x, py - y) <= r) s.sight[py * n + px] = 1;
      }
    }
  }
}
function setLand(s, at, land) {
  const [x, y] = splitAt(at);
  const tile = s.tiles[y]?.[x];
  if (!tile) return;
  const fresh = freshTiles(s.seed)[y][x];
  LAND_KEYS.forEach((k, i) => { tile[k] = land ? land[i] ?? undefined : fresh[k]; });
}
function showHouse(v, text) {
  const { state: s, seen } = v;
  const [xs, ys, type, rot] = text.split(',');
  const x = Number(xs), y = Number(ys);
  if (!s.tiles[y]?.[x] || !Object.hasOwn(BUILD_DEFS, type)) return;
  // Ett hus man minns kan ha rivits i dimman och gett plats åt det här
  for (const [px, py] of footprint(x, y, type, Number(rot))) {
    const old = s.tiles[py]?.[px]?.building;
    const at = old?.type === 'part' ? old.at : { x: px, y: py };
    if (old && (at.x !== x || at.y !== y)) forgetHouse(v, `${at.x},${at.y}`);
  }
  unpackBuilding(s.tiles, text);
  seen.houses[`${x},${y}`] = text;
  if (type === 'castle') s.castle = { x, y };
}
function forgetHouse(v, at) {
  clearBuilding(v.state.tiles, ...splitAt(at));
  delete v.seen.houses[at];
}
// En brand man inte längre ser ska inte stå och brinna för alltid
function coolUnseen(v) {
  for (const text of Object.values(v.seen.houses)) {
    const part = text.split(',');
    if (!(Number(part[7]) > 0) || houseInSight(v.state, text)) continue;
    part[7] = '0';
    showHouse(v, part.join());
  }
}
// Jämför det man minns med hur ön ser ut nu, men bara där man ser
function revealSeen(v, houses, land) {
  const { state: s, seen } = v;
  for (const [at, text] of Object.entries(seen.houses)) if (!houses.has(at) && houseInSight(s, text)) forgetHouse(v, at);
  for (const [at, text] of houses) if (seen.houses[at] !== text && houseInSight(s, text)) showHouse(v, text);
  for (const at of new Set([...Object.keys(seen.land), ...land.keys()])) {
    if (!inSight(s, ...splitAt(at)) || String(seen.land[at]) === String(land.get(at))) continue;
    setLand(s, at, land.get(at));
    if (land.has(at)) seen.land[at] = land.get(at);
    else delete seen.land[at];
  }
  coolUnseen(v);
}

// Tar emot en karta eller ett ögonblick från motståndaren
function receiveLive(kind, data) {
  const raid = ledAway();
  if (!raid || data?.id !== raid.id) return;
  if (!visit) visit = openVisit();
  if (visit.id !== raid.id) { endVisitRaid(); visit.id = raid.id; visit.tool = 'loot'; }
  if (kind === 'map') {
    visit.truth = {
      houses: new Map((data.houses || '').split(';').filter(Boolean).map(text => [text.split(',', 2).join(), text])),
      land: new Map((data.land || []).map(([x, y, ...land]) => [`${x},${y}`, land]))
    };
    visit.mapN = data.n;
  } else if (!(visit.tick?.m > data.m)) visit.tick = data;
  if (visit.truth && visit.tick?.m === visit.mapN) onVisit(() => applyTick(visit.tick, raid));
}

function applyTick(tick, raid) {
  const s = state;
  [s.turn, s.seasonIdx, s.dayTime] = tick.day;
  tick.ships.forEach(([phase, t, secs, path, land, kind], i) => {
    const ship = s.ships[i] || (s.ships[i] = {});
    const jump = ship.phase !== phase || Math.abs((ship.t || 0) - t) > 1 || ship.secs !== secs;
    Object.assign(ship, { phase, secs, kind, path: path.map(([x, y]) => ({ x, y })), land: { x: land[0], y: land[1] } });
    if (jump) ship.t = t;
  });
  s.ships.length = tick.ships.length;

  lookAround(s, [
    ...tick.me.map(([, x, y]) => ({ x, y, r: LED.sight })),
    ...s.ships.map(ship => ({ ...shipPos(ship), r: LED.shipSight }))
  ]);
  const houses = new Map(visit.truth.houses);
  for (const at of (tick.gone || '').split(';')) houses.delete(at);
  for (const text of (tick.houses || '').split(';')) if (text) houses.set(text.split(',', 2).join(), text);
  revealSeen(visit, houses, visit.truth.land);
  const foes = tick.foe.filter(([, x, y]) => inSight(s, x, y));
  const hidden = new Set(tick.foe.filter(row => !foes.includes(row)).map(([key]) => String(key)));

  // Samma figur behåller sitt objekt, så att den går mjukt mellan ögonblicken
  const sync = (list, rows, make) => {
    const old = new Map(list.map(o => [o.id, o]));
    const now = rows.map(row => {
      const [key, x, y, fx, fy, mt, md, hp, cd] = row;
      const o = old.get(String(key)) || Object.assign(make(row), { id: String(key), hp });
      old.delete(String(key));
      const sameStep = o.x === x && o.y === y && o.fx === fx && o.fy === fy && o.md === md;
      if (!sameStep || Math.abs(o.mt - mt) > 0.6) Object.assign(o, { x, y, fx, fy, mt, md });
      if (o.hp > hp) {
        spawnFloatingText(x, y, `-${o.hp - hp} HP`, list === s.units ? '#f87171' : '#93c5fd');
        spawnBurst(x, y, list === s.units ? '#f87171' : '#60a5fa', 8);
        o.hurt = true;
      }
      o.shot = o.type === 'archer' && cd > (o.cd || 0) + 0.5;
      Object.assign(o, { hp, cd });
      return o;
    });
    // Den som fattas har stupat, gått ombord eller försvunnit in i dimman
    for (const o of old.values()) { o.gone = hidden.has(o.id) || o.job === 'home' || tick.ph !== 'ashore' && !tick.defeat; o.hp = 0; }
    return now;
  };
  s.units = sync(s.units, tick.me, ([crew]) => ({ ...raid.units[crew], crew, mode: 'near' }));
  s.enemies = sync(s.enemies, foes, row => ({ type: row[10] === 'viking' ? undefined : row[10], mission: 'castle', maxHp: row[9] }));
  tick.me.forEach(([, , , , , , , , , orderN, job, load], i) => {
    const u = s.units[i];
    u.load = load;
    if (orderN < (u.sentN || 0)) return; // ordern är inte framme än
    u.job = job;
    if (!job) u.dest = u.targetId = null;
  });
  showArrows(s);
}
// Pilarna skickas inte, utan räknas ut här: en bågskytt som just skjutit, eller ett torn nära den som blev träffad
function showArrows(s) {
  const fly = (from, to, sz) => arrows.push({ sx: from.x + 0.5, sy: from.y + 0.5, tx: to.x + 0.5, ty: to.y + 0.5, t: 0, sz });
  for (const [side, foes] of [[s.units, s.enemies], [s.enemies, s.units]]) {
    for (const u of side) {
      const at = u.shot && foes.filter(f => tileGap(u, f) <= UNIT_DEFS.archer.range).sort((a, b) => tileGap(u, a) - tileGap(u, b))[0];
      if (at && tileGap(u, at) > 1) fly(u, at);
    }
  }
  for (const u of s.units) {
    if (u.hurt && !s.enemies.some(e => tileGap(e, u) <= 1)) {
      const tower = s.tiles.flat().filter(t => TOWER_STATS[t.building?.type]?.range && !t.building.build && Math.hypot(t.x - u.x, t.y - u.y) <= towerRange(t.building.type, t.building.level))[0];
      if (tower) fly(tower, u, 0.9);
    }
    u.hurt = false;
  }
}
// Mellan ögonblicken fortsätter alla dit de var på väg
function advanceVisit(dt) {
  if (!visit?.state) return;
  const s = visit.state;
  if (!visit.tick) Object.assign(s, { turn: state.turn, seasonIdx: state.seasonIdx, dayTime: state.dayTime });
  for (const o of [...s.units, ...s.enemies]) {
    advanceAnim(o, dt);
    o.cd = Math.max(0, (o.cd || 0) - dt);
  }
  for (const ship of s.ships) if (ship.phase !== 'ashore') ship.t = Math.min(ship.secs, ship.t + dt);
}

// Order till några soldater. Allt sparas i det egna riket, så att en omladdning inte tappar något.
function giveOrders(list) {
  const own = visit?.inside ? visit.home : state;
  const raid = (own.awayRaids || []).find(r => r.id === visit?.id);
  if (!raid || !list.length) return false;
  raid.orders = raid.orders || { id: raid.id, units: {} };
  for (const { u, k, x, y, t } of list) {
    raid.orderN = (raid.orderN || 0) + 1;
    raid.orders.units[u.crew] = { n: raid.orderN, k, ...(x != null && { x, y }), ...(t && { t }) };
    u.sentN = raid.orderN;
    u.job = k;
  }
  sendLedOrders(own);
  return true;
}
function chooseBeach(x, y) {
  const own = visit?.inside ? visit.home : state;
  const raid = (own.awayRaids || []).find(r => r.id === visit?.id);
  if (!raid) return;
  raid.orderN = (raid.orderN || 0) + 1;
  raid.orders = { units: {}, ...raid.orders, id: raid.id, land: { n: raid.orderN, x, y } };
  sendLedOrders(own);
}
let ordersSent = ''; // tomt efter en omladdning, så då skickas allt en gång till
function sendLedOrders(own = state) {
  const raid = (own.awayRaids || []).find(r => r.mission === 'led' && r.orders);
  if (!raid || ordersSent === `${raid.id}.${raid.orderN}` || !matchLink?.orders) return;
  ordersSent = `${raid.id}.${raid.orderN}`;
  matchLink.orders(raid.orders);
}
