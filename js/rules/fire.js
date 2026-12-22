// Bränder: hur de växer, sprider sig och släcks. building.fire = { heat, char, wet, out }.
// heat 0–1 är hur mycket det brinner, char 0–1 hur mycket som brunnit upp, wet hur blött huset är.
// Hur det ser ut ligger i js/view3d/fire.js.

const FIRE = {
  growSeconds: 26,     // från gnista till full brand
  burnSeconds: 75,     // så länge tål ett hus full brand
  spreadPerSecond: 0.02, // chans att ett hus intill tar eld, vid full brand
  roadGap: 0.12,       // så mycket mindre är chansen över en väg eller en tom ruta
  bucket: 0.1,         // så mycket kyler en hink
  helpers: 7,          // högst så många invånare per brand
  waterRange: 14       // längre bort än så hämtas inget vatten
};
// Hur lätt huset tar eld. Det som inte står här räknas som vanligt trähus (1). 0 brinner aldrig.
const FLAMMABLE = {
  road: 0, wall: 0, castle: 0, tower: 0, well: 0, quarry: 0, ironmine: 0, park: 0, part: 0,
  church: 0.2, cathedral: 0.15, treasury: 0.2, barracks: 0.4, bathhouse: 0.4, saltcellar: 0.3, townhouse: 0.7, manor: 0.6, tavern: 0.8
};
const flammable = b => b && !b.build ? FLAMMABLE[b.type] ?? 1 : 0;
const isBurning = b => Boolean(b?.fire && !b.fire.out);

let splashes = []; // vatten i luften, för vyn: { x, y, tx, ty, high, age }
let douseTimer = 0;

function igniteBuilding(x, y, heat = 0.06) {
  const a = anchorOf(x, y);
  const b = state.tiles[a.y]?.[a.x]?.building;
  if (!flammable(b) || isBurning(b) || b.fire?.char >= 1) return false;
  b.fire = { heat, char: b.fire?.char || 0, wet: 0, out: false };
  // Alla springer ut
  for (const v of villagers) {
    if (v.hidden && Math.floor(v.gx) === a.x && Math.floor(v.gy) === a.y) Object.assign(v, { hidden: false, mode: 'new', path: [], wait: 0 });
  }
  return true;
}

// Rutorna runt ett hus: gap 1 är precis intill, gap 2 har en ruta emellan
function fireNeighbors(t) {
  const own = footprint(t.x, t.y, t.building.type, t.building.rot);
  const found = new Map();
  for (const [x, y] of own) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!state.tiles[y + dy]?.[x + dx]?.building) continue;
    const a = anchorOf(x + dx, y + dy);
    if (a.x === t.x && a.y === t.y) continue;
    const gap = Math.max(Math.abs(dx), Math.abs(dy)), key = `${a.x},${a.y}`;
    if (!found.has(key) || found.get(key).gap > gap) found.set(key, { t: state.tiles[a.y][a.x], gap });
  }
  return [...found.values()];
}

/* ---------- Släckning ---------- */
// Närmaste brunn, flod eller hav. at är rutan man står på, aim är vattnet.
function nearestWater(from) {
  let best = null, bestD = FIRE.waterRange;
  for (let y = from.y - FIRE.waterRange; y <= from.y + FIRE.waterRange; y++) for (let x = from.x - FIRE.waterRange; x <= from.x + FIRE.waterRange; x++) {
    const t = state.tiles[y]?.[x];
    const d = Math.hypot(x - from.x, y - from.y);
    if (!t || d >= bestD) continue;
    if (t.building?.type === 'well' && !t.building.build) { best = { at: t, aim: t, well: true }; bestD = d; continue; }
    if (t.terrain !== 'water') continue;
    const shore = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => state.tiles[y + dy]?.[x + dx])
      .filter(s => s && s.terrain !== 'water' && !blockedTerrain(s) && (!s.building || roadAt(s)))
      .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
    if (shore) { best = { at: shore, aim: t }; bestD = d; }
  }
  return best;
}
function runTo(v, tile, x, y) {
  walkTo(v, tile, 'douse');
  if (v.mode !== 'douse') return false;
  v.enterNext = false;
  const inner = v.path.filter((p, i) => i < v.path.length - 1 && !(Math.floor(p.x) === tile.x && Math.floor(p.y) === tile.y));
  v.path = [...inner, { x, y }];
  return true;
}
// En plats att stå på vid elden: ledig mark runt huset, helst på samma sida som vattnet
function fireSpot(t, from) {
  const [w, h] = sizeOf(t.building.type, t.building.rot);
  const cx = t.x + w / 2, cy = t.y + h / 2, toward = Math.atan2(from.y - cy, from.x - cx);
  let best = null, bestScore = Infinity;
  for (let i = 0; i < 14; i++) {
    const a = toward + (Math.random() - 0.5) * (1.6 + i * 0.35);
    const x = cx + Math.cos(a) * (w / 2 + 0.3), y = cy + Math.sin(a) * (h / 2 + 0.3);
    const s = state.tiles[Math.floor(y)]?.[Math.floor(x)];
    if (!s || blockedTerrain(s) || isWading(s)) continue;
    const crowd = villagers.some(o => o.duty?.spot && Math.hypot(o.duty.spot.x - x, o.duty.spot.y - y) < 0.2);
    const score = Math.abs(a - toward) + (crowd ? 2 : 0) + (s.building && !roadAt(s) ? 1.5 : 0);
    if (score < bestScore) { best = { x, y, tile: s, cx, cy }; bestScore = score; }
  }
  return best;
}
const endDuty = v => Object.assign(v, { duty: null, carry: null, path: [], mode: 'new', wait: 0.2 + Math.random(), workAim: null });

function sendHelpers() {
  const fires = burningTiles();
  for (const t of fires) {
    const key = `${t.x},${t.y}`;
    const water = nearestWater(t);
    if (!water) continue;
    const have = villagers.filter(v => v.duty?.fire === key).length;
    const want = Math.min(FIRE.helpers, 2 + Math.ceil(t.building.fire.heat * 6)) - have;
    if (want <= 0) continue;
    // Den som bär varor gör klart sin tur först, så att inget försvinner
    const free = villagers.filter(v => !v.duty && !v.load && !v.trip && Math.hypot(v.gx - t.x, v.gy - t.y) < FIRE.waterRange)
      .sort((a, b) => Math.hypot(a.gx - t.x, a.gy - t.y) - Math.hypot(b.gx - t.x, b.gy - t.y));
    for (const v of free.slice(0, want)) {
      Object.assign(v, { duty: { fire: key, water, phase: 'fetch' }, hidden: false, path: [], carry: 'bucket' });
      goForWater(v);
    }
  }
}
function goForWater(v) {
  const { water } = v.duty;
  const a = Math.atan2(v.gy - water.aim.y - 0.5, v.gx - water.aim.x - 0.5) + (Math.random() - 0.5) * 1.6;
  v.duty.phase = 'fetch';
  v.duty.spot = null;
  v.carry = 'bucket';
  const { at, aim } = water;
  const ok = water.well ? runTo(v, at, aim.x + 0.5 + Math.cos(a) * 0.3, aim.y + 0.5 + Math.sin(a) * 0.3)
    : runTo(v, at, at.x + 0.5 + (aim.x - at.x) * 0.38 + (aim.x === at.x ? (Math.random() - 0.5) * 0.7 : 0), at.y + 0.5 + (aim.y - at.y) * 0.38 + (aim.y === at.y ? (Math.random() - 0.5) * 0.7 : 0));
  if (!ok) endDuty(v);
}
// Sköter den som släcker. Svarar true när hen är upptagen med det.
function updateDouser(v, dt) {
  const duty = v.duty;
  if (!duty) return false;
  const [fx, fy] = duty.fire.split(',').map(Number);
  const t = state.tiles[fy]?.[fx];
  if (!isBurning(t?.building)) { endDuty(v); return true; }
  if (v.path.length) {
    stepAlongPath(v, dt * 1.7);
    if (!v.path.length) {
      v.wait = duty.phase === 'fetch' ? 0.7 : 0.35;
      v.workAim = duty.phase === 'fetch' ? { x: duty.water.aim.x + 0.5, y: duty.water.aim.y + 0.5 } : { x: duty.spot.cx, y: duty.spot.cy };
    }
    return true;
  }
  v.mode = duty.phase === 'fetch' ? 'fill' : 'throw';
  v.wait -= dt;
  if (v.wait > 0) return true;
  if (duty.phase === 'fetch') {
    v.carry = 'water';
    duty.spot = fireSpot(t, duty.water.aim);
    duty.phase = 'carry';
    if (!duty.spot || !runTo(v, duty.spot.tile, duty.spot.x, duty.spot.y)) endDuty(v);
  } else if (duty.phase === 'carry') {
    const f = t.building.fire;
    f.heat -= FIRE.bucket;
    f.wet = Math.min(1, f.wet + 0.25);
    v.carry = 'bucket';
    const [w, h] = sizeOf(t.building.type, t.building.rot);
    splashes.push({ x: v.gx, y: v.gy, tx: duty.spot.cx + (Math.random() - 0.5) * 0.3 * w, ty: duty.spot.cy + (Math.random() - 0.5) * 0.3 * h, high: 0.25 + (1 - f.char) * 0.35, age: 0 });
    duty.phase = 'thrown';
    v.wait = 0.45;
  } else goForWater(v);
  return true;
}

const burningTiles = (s = state) => s.tiles.flat().filter(t => isBurning(t.building));

function updateFires(dt) {
  for (const s of splashes) s.age += dt;
  splashes = splashes.filter(s => s.age < 1.8);
  const fires = burningTiles();
  if (!fires.length) return;
  douseTimer += dt;
  if (douseTimer >= 0.5) { douseTimer = 0; sendHelpers(); }
  for (const t of fires) {
    const b = t.building, f = b.fire;
    f.wet = Math.max(0, f.wet - dt * 0.12);
    // Elden växer snabbare ju större den är och mattas av när det inte finns mycket kvar att bränna
    const fuel = f.char > 0.8 ? (1 - f.char) * 5 : 1;
    f.heat = Math.min(0.12 + 0.88 * fuel, f.heat + dt / FIRE.growSeconds * (0.5 + f.heat * 1.4) * (1 - f.wet) * flammable(b));
    f.char = Math.min(1, f.char + dt / FIRE.burnSeconds * Math.max(0.08, f.heat));
    b.hp = Math.min(b.hp, Math.max(1, b.maxHp * (1 - f.char)));
    if (f.heat <= 0) {
      Object.assign(f, { heat: 0, out: true });
      if (f.char < 0.04) delete b.fire;
      continue;
    }
    if (f.char >= 1) { Object.assign(f, { heat: 0, out: true }); continue; }
    for (const n of fireNeighbors(t)) {
      const chance = FIRE.spreadPerSecond * f.heat ** 2 * flammable(n.t.building) * (n.gap > 1 ? FIRE.roadGap : 1);
      if (!isBurning(n.t.building) && Math.random() < 1 - Math.exp(-chance * dt)) igniteBuilding(n.t.x, n.t.y);
    }
  }
}
