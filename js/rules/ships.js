// Vitaliebrödernas koggar: var de landar, rutten in från havet och vad som händer med dem efter striden.
// Rutorna i rutten är spelkoordinater för rutans hörn, precis som x och y hos soldater och sjörövare.

const isOpenSea = t => Boolean(t && t.terrain === 'water' && !t.river);

// Öppet hav som går att nå från kartkanten, med vägen tillbaka dit (prev). Broar kan stänga av en vik.
function seaReach() {
  const n = CONFIG.gridSize;
  const prev = new Map();
  const queue = [];
  for (const t of state.tiles.flat()) {
    if ((t.x === 0 || t.y === 0 || t.x === n - 1 || t.y === n - 1) && isOpenSea(t)) {
      prev.set(t, null);
      queue.push(t);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    for (const nb of neighbors(queue[i].x, queue[i].y)) {
      if (!isOpenSea(nb) || prev.has(nb)) continue;
      prev.set(nb, queue[i]);
      queue.push(nb);
    }
  }
  return prev;
}

// Landningsplatser: en tom strandruta (land) med tre rutor öppet hav rakt utanför, och en väg till borgen
function landingSpots(sea = seaReach()) {
  const out = [];
  for (const t of state.tiles.flat()) {
    if (t.terrain === 'water' || t.terrain === 'bridge' || t.building || blockedTerrain(t)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const lane = [1, 2, 3].map(k => state.tiles[t.y + dy * k]?.[t.x + dx * k]);
      if (!lane.every(w => w && sea.has(w)) || !canWalkToCenter(t.x, t.y)) continue;
      out.push({ land: t, water: lane[0], outer: lane[2], dx, dy });
      break;
    }
  }
  return out;
}

// Vitaliebrödernas skepp på väg in. Skepp från en annan spelare har raid satt och sköts i rivals.js.
const incomingShips = () => (state.ships || []).filter(s => s.phase === 'in' && !s.raid);

// Skickar i väg skeppen till nästa räd. Platser och besättning bestäms här, så att varningen stämmer.
// Med rival är det en annan spelares soldater ombord i stället för sjörövare.
function launchShips(turn, seconds, rival = null) {
  const r = CONFIG.raids;
  const sea = seaReach();
  const spots = landingSpots(sea);
  if (!spots.length) return [];
  const size = rival ? rival.units.length : getRaidSize(turn);
  // Truppskeppen lägger till först. Får inte alla plats vid stranden ligger resten kvar till havs, med last och allt.
  const kinds = rival && BOAT_TYPES.flatMap(type => Array(rival.boats?.[type] ?? boatsFor(size)[type]).fill(type));
  const count = kinds ? kinds.length : Math.min(r.maxShips, Math.ceil(size / r.shipCrew));
  // En spelare som styr sina egna soldater kan välja strand (rival.near)
  const near = rival?.near;
  const first = near
    ? spots.reduce((a, b) => Math.hypot(b.land.x - near.x, b.land.y - near.y) < Math.hypot(a.land.x - near.x, a.land.y - near.y) ? b : a)
    : spots[(turn * 11) % spots.length];
  const gap = (a, b) => Math.hypot(a.water.x - b.water.x, a.water.y - b.water.y);
  const picked = [];
  for (const s of [...spots].sort((a, b) => gap(a, first) - gap(b, first))) {
    if (picked.length < count && picked.every(p => gap(p, s) >= r.shipGap)) picked.push(s);
  }
  state.ships = state.ships || [];
  const manned = kinds ? Math.min(picked.length, kinds.filter(k => k === 'troop').length) : picked.length;
  const launched = picked.map((s, i) => {
    const steps = [];
    for (let t = s.outer; t; t = sea.get(t)) steps.unshift({ x: t.x, y: t.y });
    const path = [steps[0], ...smoothPath(steps, isOpenSea, () => 1)];
    // Stannar med fören mot strandkanten (skeppet är drygt 1,2 rutor från mitten till fören)
    path.push({ x: s.water.x + s.dx * 0.7, y: s.water.y + s.dy * 0.7 });
    return {
      id: rival ? `${rival.id}_s${i}` : `s${turn}_${i}`,
      ...(rival && { raid: rival.id, kind: kinds[i] }),
      phase: 'in',
      path,
      t: 0,
      secs: Math.max(1, seconds),
      crew: i < manned ? Math.floor(size / manned) + (i < size % manned ? 1 : 0) : 0,
      aboard: 0,
      land: { x: s.land.x, y: s.land.y },
      water: { x: s.water.x, y: s.water.y }
    };
  });
  state.ships.push(...launched);
  return launched;
}

function shipPathLength(path) {
  let sum = 0;
  for (let i = 1; i < path.length; i++) sum += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return sum;
}

// Var skeppet är nu och åt vilket håll det är på väg. sunk går från 0 till 1 när ett övergivet skepp sjunker.
function shipPos(ship) {
  const k = Math.min(1, ship.t / ship.secs);
  const along = ship.phase === 'in' ? k : ship.phase === 'out' ? 1 - k : 1;
  const sunk = ship.phase === 'sink' ? k : 0;
  let left = shipPathLength(ship.path) * along;
  for (let i = 1; i < ship.path.length; i++) {
    const a = ship.path[i - 1], b = ship.path[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left > len && i < ship.path.length - 1) { left -= len; continue; }
    const f = len ? Math.min(1, left / len) : 1;
    const way = ship.phase === 'out' ? -1 : 1;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, dx: (b.x - a.x) * way, dy: (b.y - a.y) * way, sunk };
  }
  return { ...ship.path[0], dx: 0, dy: 1, sunk };
}

// Rutorna där besättningen kliver i land: närmast skeppet, helst på torra land.
// Är stranden igenbyggd får de stå i vattnet i stället för att hoppa över muren.
function disembarkTiles(ship, taken) {
  const start = state.tiles[ship.water.y][ship.water.x];
  const seen = new Set([start]);
  const queue = [[start, 0]];
  const dry = [], wet = [];
  for (let i = 0; i < queue.length; i++) {
    const [t, d] = queue[i];
    if (!unitAt(t.x, t.y) && !enemyAt(t.x, t.y) && !taken.has(t)) (isWading(t) ? wet : dry).push(t);
    if (d >= 6) continue;
    for (const nb of neighbors(t.x, t.y)) {
      if (seen.has(nb) || !raidPassable(nb.x, nb.y)) continue;
      seen.add(nb);
      queue.push([nb, d + 1]);
    }
  }
  const spots = [...dry, ...wet].slice(0, ship.crew);
  while (spots.length < ship.crew) spots.push(start);
  spots.forEach(t => taken.add(t));
  return spots;
}

function boardShip(e) {
  // De som överlevde en räd från en annan spelare seglar hem alla båtarna
  for (const s of state.ships || []) if (s.id === e.ship || e.raid && s.raid === e.raid) s.aboard++;
  boardRival(e);
}

let lastLaunchTry = null; // { tiles, turn }: söker bara landningsplats en gång per dag
function updateShips(dt) {
  if (!state.castle) return;
  const { turnsLeft, seconds } = getNextRaidTurnInfo();
  if (turnsLeft <= CONFIG.raids.sightTurns && !incomingShips().length
    && !(lastLaunchTry?.tiles === state.tiles && lastLaunchTry.turn === state.turn)) {
    lastLaunchTry = { tiles: state.tiles, turn: state.turn };
    const seen = launchShips(state.turn + turnsLeft, seconds);
    if (seen.length) {
      showToast(seen.length === 1 ? 'A cog is approaching' : `${seen.length} cogs are approaching`);
      sound.alert();
    }
  }
  updateRivalRaids();
  updateLanding(dt);
  const landing = (state.rivalRaids || []).find(r => r.phase === 'sailing');
  if (landing && !state.defeat && state.ships.filter(s => s.raid === landing.id).every(s => s.t >= s.secs)) landRivalRaid(landing);
  for (const ship of state.ships || []) {
    if (ship.phase === 'ashore') {
      if (state.enemies.some(e => e.hp > 0 && (e.ship === ship.id || ship.raid && e.raid === ship.raid))) continue; // båtarna från en annan spelare väntar in alla
      ship.phase = ship.aboard > 0 ? 'out' : 'sink';
      ship.t = 0;
      ship.secs = ship.aboard > 0 ? shipPathLength(ship.path) / CONFIG.raids.shipSpeed : 8;
    } else {
      ship.t = Math.min(ship.secs, ship.t + dt);
    }
  }
  state.ships = (state.ships || []).filter(s => !((s.phase === 'out' || s.phase === 'sink') && s.t >= s.secs));
}
