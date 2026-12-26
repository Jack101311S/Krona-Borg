// Datormotståndarens hjärna: läser sitt eget rike och bygger, värvar, försvarar och anfaller med samma regler
// som en spelare. Den får inga gratis varor och ser aldrig motståndarens by, bara svarsbreven från sina räder.

/* ============================================================================
   Hjärnan kallas ungefär var tredje sekund (botThink). Varje gång:
   1. arbetsordning och skatt efter årstid och glädje
   2. försvar: soldaterna samlas eller går till anfall mot dem som landstigit
   3. behov (botWants) i prioritetsordning. Det första den inte har råd med sparar den till.
   4. värvning och räder
   Var något ska stå avgörs av botSpot: varje ruta får poäng av byggnadens egen poängfunktion.
   ============================================================================ */
// BALANS: nivåerna skiljer bara i hur fort och hur hårt datorn spelar, aldrig i reglerna.
// Inget styrs av klockan: datorn anfaller när byn är stor nog, soldaterna räcker och den tror att den vinner.
// nerve är hur mycket starkare än motståndaren den vill vara först, 1 är djärvast.
// maxPop * share måste räcka till guard + BOT_CREW.least soldater, annars anfaller nivån aldrig.
const BOT_LEVELS = {
  easy:   { name: 'Lugn', think: 9, sites: 2, maxPop: 60, tax: 15, festDays: 12, guard: 4, army: 12, share: 0.2, nerve: 1.6 },
  normal: { name: 'Listig', think: 5, sites: 4, maxPop: 110, tax: 25, festDays: 5, guard: 5, army: 26, share: 0.24, nerve: 1.25 },
  hard:   { name: 'Skoningslös', think: 3, sites: 7, maxPop: 170, tax: 40, festDays: 2, guard: 6, army: 42, share: 0.32, nerve: 1 }
};
const BOT_REACH = 24;          // så långt från borgen letar den byggplatser (rutor)
const BOT_KEEP = 2;            // rutorna närmast borgen hålls fria för torn och soldater
const BOT_CREW = { probe: 7, least: 6, siege: 13 };
const WHEAT_PER_FARM = 36;     // ungefärlig skörd per åker och år, med kvarn intill
const PEOPLE_PER_FARM = 7.5;   // så många mättar brödet från en åker
const BOT_SEASONAL = ['farm', 'mill', 'orchard'];

const botMind = () => state.bot;
const botLevel = () => BOT_LEVELS[botMind().level] || BOT_LEVELS.normal;
const botCastle = () => state.castle;

/* --- Kartan --- */
// Avstånd (rutor, åtta riktningar) från varje ruta till närmaste som uppfyller ok
function botDistance(ok) {
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(99));
  let edge = state.tiles.flat().filter(ok);
  for (const t of edge) dist[t.y][t.x] = 0;
  for (let d = 1; edge.length && d < 60; d++) {
    const next = [];
    for (const t of edge) for (const [dx, dy] of MAP_DIRS8) {
      const nb = state.tiles[t.y + dy]?.[t.x + dx];
      if (nb && dist[nb.y][nb.x] === 99) { dist[nb.y][nb.x] = d; next.push(nb); }
    }
    edge = next;
  }
  return dist;
}

// Borgen ska ha åkermark, skog, sten, järn och hav inom räckhåll. Järnet avgör om det blir några soldater.
function botPlaceCastle() {
  const n = CONFIG.gridSize;
  const sea = botDistance(isOpenWater);
  const reach = floodDistances(Math.floor(n / 2), Math.floor(n / 2));
  // Berg på andra sidan vattnet räknas bara om det inte finns något på det egna landet: då behövs en bro
  const hills = edge => {
    const all = state.tiles.flat().filter(t => t.terrain === edge);
    const own = all.filter(t => neighbors(t.x, t.y).some(nb => reach[nb.y][nb.x] !== Infinity));
    const use = new Set(own.length ? own : all);
    return botDistance(t => use.has(t));
  };
  const rock = hills('mountain'), iron = hills('ironhill');
  const spots = [];
  for (let y = 6; y < n - 7; y += 2) for (let x = 6; x < n - 7; x += 2) {
    if (reach[y][x] === Infinity) continue;
    let land = 0, forest = 0;
    for (let dy = -9; dy <= 9; dy += 1) for (let dx = -9; dx <= 9; dx += 1) {
      const t = state.tiles[y + dy]?.[x + dx];
      if (!t) continue;
      if (t.terrain === 'grass') land += 1 + soilGrade(t) * 0.4;
      else if (t.terrain === 'forest') forest++;
    }
    const far = (d, free, cost) => Math.max(0, d - free) * cost;
    const score = Math.min(land, 260) * 0.12 + Math.min(forest, 70) * 0.25
      - far(rock[y][x], 7, 2) - far(iron[y][x], 8, 4) - far(sea[y][x], 9, 2) - Math.max(0, 6 - sea[y][x]) * 1.5;
    spots.push({ x, y, score });
  }
  spots.sort((a, b) => b.score - a.score);
  return spots.some(s => placeBuilding(s.x, s.y, 'castle'));
}

const botGap = (t, c = botCastle()) => Math.hypot(t.x - c.x - 0.5, t.y - c.y - 0.5);
// Rutorna runt borgen: 1 är intill muren, BOT_KEEP är ytterst
function botKeepRing(t) {
  const c = botCastle();
  return Math.max(c.x - t.x, t.x - c.x - 1, c.y - t.y, t.y - c.y - 1);
}

/* --- Var byggnaden ska stå --- */
const botFree = t => Boolean(t && t.terrain === 'grass' && !t.building && !t.chop);
const isNextTo = (t, ok) => neighbors(t.x, t.y).some(ok);
const builtAs = (t, type) => t.building?.type === type;
const farmWorth = t => soilBonus(t)
  + neighbors(t.x, t.y).filter(nb => nb.terrain === 'water' && !nb.moat).length * PROD.farm.waterBonus
  + millReach(t.x, t.y).filter(nb => builtAs(nb, 'mill')).length * PROD.farm.millBonus;

// Elden hoppar lätt mellan hus som står vägg i vägg, så husen får luft mellan sig
const botCrowd = (x, y, type) => {
  const near = new Set();
  for (const [cx, cy] of footprint(x, y, type, 0)) for (const [dx, dy] of MAP_DIRS8) {
    const a = anchorOf(cx + dx, cy + dy), b = state.tiles[a.y]?.[a.x]?.building;
    if (b && b.type !== 'farm' && (FLAMMABLE[b.type] ?? 1) > 0.3) near.add(b);
  }
  return near.size;
};

// Poäng per ruta. null = duger inte. Utan egen funktion gäller närmast borgen.
const BOT_SCORE = {
  farm: t => farmWorth(t) * 1.2 - botGap(t) * 0.35,
  // Kvarnen hör hemma mitt bland åkrarna, med plats för åkrar på de flesta av rutorna den når
  mill: t => {
    const beds = millReach(t.x, t.y).filter(nb => builtAs(nb, 'farm') || botFree(nb) && botKeepRing(nb) > BOT_KEEP);
    return beds.length < 6 ? null : beds.reduce((n, nb) => n + 2 + soilBonus(nb) * 0.6 + (builtAs(nb, 'farm') ? 1.5 : 0), 0) - botGap(t) * 0.4;
  },
  house: t => -Math.abs(botGap(t) - 5) - soilBonus(t) * 0.6 - (millReach(t.x, t.y).some(nb => builtAs(nb, 'mill')) ? 6 : 0),
  lumber: t => tilesInChebyshev(t.x, t.y, CONFIG.lumberRange).filter(nb => nb.terrain === 'forest').length * 0.25
    - tilesInChebyshev(t.x, t.y, CONFIG.lumberRange).filter(nb => builtAs(nb, 'lumber')).length * 12 - botGap(t) * 0.5,
  tower: t => botKeepRing(t) === 1 ? 5 - state.tiles.flat().filter(o => builtAs(o, 'tower')).reduce((n, o) => n + 3 / Math.max(1, Math.hypot(o.x - t.x, o.y - t.y)), 0) : null
};
const botService = type => t => {
  let reached = 0;
  for (const h of homeListOf()) if (inAuraOf(h.x, h.y, h.b.type, h.b.rot, t.x, t.y, { type, level: 1, rot: 0 })) reached += h.cap;
  return reached - botGap(t) * 0.3 - soilBonus(t) * 0.5;
};
for (const type of ['church', 'well', 'tavern', 'park', 'bathhouse', 'square']) BOT_SCORE[type] = botService(type);

const BOT_EDGE = { quarry: 'mountain', ironmine: 'ironhill' }; // berget som byggnaden måste stå intill
function botSpot(type) {
  const c = botCastle();
  const score = BOT_SCORE[type] || (t => -botGap(t) - soilBonus(t) * 0.5);
  const edge = BOT_EDGE[type];
  const reach = edge || type === 'harbor' || type === 'fishery' ? BOT_REACH * 2 : BOT_REACH;
  const airy = (FLAMMABLE[type] ?? 1) > 0.3 && type !== 'farm' && type !== 'mill';
  const spots = [];
  for (const t of tilesInChebyshev(c.x, c.y, reach)) {
    if (!botFree(t)) continue;
    if (type !== 'tower' && footprint(t.x, t.y, type, 0).some(([x, y]) => state.tiles[y]?.[x] && botKeepRing({ x, y }) <= BOT_KEEP)) continue;
    if (edge && !isNextTo(t, nb => nb.terrain === edge)) continue;
    if ((type === 'fishery' || type === 'harbor') && !footprint(t.x, t.y, type, 0).some(([x, y]) => neighbors(x, y).some(isOpenWater))) continue;
    const s = score(t);
    if (s != null) spots.push({ t, s: s - (airy ? botCrowd(t.x, t.y, type) * 1.6 : 0) });
  }
  spots.sort((a, b) => b.s - a.s);
  pendingBuildRot = 0;
  const dist = floodDistances(c.x, c.y);
  let far = null;
  for (const { t } of spots.slice(0, 400)) {
    if (dist[t.y][t.x] === Infinity) continue;
    if (canBuildOn(BUILD_DEFS[type], t)) return { t };
    if (!far && tooFarFromRoad(BUILD_DEFS[type], t) && !(edge && hillFull(t.x, t.y))) far = t;
  }
  return far && { road: far };
}

// Ligger det för långt bort läggs en vägstump i närheten först: byggnader får ligga BUILD_RANGE rutor från en väg.
// En hel väg dit skulle ta byggarna i veckor.
function botRoadTo(t) {
  const near = (walkPath(botCastle(), t) || []).filter(p => Math.abs(p.x - t.x) + Math.abs(p.y - t.y) < BUILD_RANGE - 2);
  const spot = near.find(p => p.terrain !== 'forest' && botFree(p));
  return spot ? [spot] : [];
}

// Närmaste vägen till ett berg på andra sidan vattnet. Ger vattenrutorna som behöver en bro, i ordning från borgen.
function botCrossing(edge) {
  const c = botCastle();
  const cost = new Map(), came = new Map();
  const start = state.tiles[c.y][c.x];
  const ring = [[start]]; // rutorna efter vad det kostar att nå dem
  cost.set(start, 0);
  for (let d = 0; d < ring.length; d++) for (const t of ring[d] || []) {
    if (cost.get(t) !== d) continue;
    if ((t.terrain === 'grass' || t.terrain === 'forest') && !t.building && isNextTo(t, nb => nb.terrain === edge) && !hillFull(t.x, t.y)) {
      const path = [];
      for (let at = t; at; at = came.get(at)) if (at.terrain === 'water' && !at.building) path.unshift(at);
      return path;
    }
    for (const nb of neighbors(t.x, t.y)) {
      if (isDeep(nb) || nb.moat || isRock(nb) || Math.max(Math.abs(nb.x - c.x), Math.abs(nb.y - c.y)) > BOT_REACH * 2) continue;
      const to = d + (nb.terrain === 'water' && !nb.building ? 6 : 1); // hellre en omväg på land än en lång bro
      if (to >= (cost.get(nb) ?? Infinity)) continue;
      cost.set(nb, to);
      came.set(nb, t);
      (ring[to] = ring[to] || []).push(nb);
    }
  }
  return [];
}

// Står det bara skog runt berget fälls ett träd, så att gruvan får plats. Ger false om inget sådant berg går att nå.
function botClearFor(edge) {
  const c = botCastle();
  const dist = floodDistances(c.x, c.y);
  const trees = tilesInChebyshev(c.x, c.y, BOT_REACH * 2)
    .filter(t => t.terrain === 'forest' && !t.building && dist[t.y][t.x] !== Infinity && isNextTo(t, nb => nb.terrain === edge) && !hillFull(t.x, t.y));
  if (!trees.length) return false;
  if (trees.some(t => t.chop)) return true;
  trees.sort((a, b) => botGap(a) - botGap(b));
  startChop(trees[0].x, trees[0].y);
  return true;
}

/* --- Arbete och skatt --- */
const botCount = type => state.tiles.flat().filter(t => t.building?.type === type).length;
const botDone = type => state.tiles.flat().filter(t => t.building?.type === type && !t.building.build).length;
const botStock = key => (state[key] || 0) + goodsOutside(key).piles;

// Först växer byn, sedan rustas det. Har den slutat växa rustas det ändå.
const BOT_STALL_DAYS = 12;
const botBooming = () => {
  const mind = botMind();
  if (!mind.grew || state.pop > mind.grew.pop) mind.grew = { pop: state.pop, turn: state.turn };
  return state.pop < botLevel().maxPop * 0.5 && state.turn - mind.grew.turn < BOT_STALL_DAYS;
};

function botRunWork() {
  const autumn = CONFIG.seasons[state.seasonIdx].id === 'autumn';
  const order = ['bakery', 'treasury', 'ironmine', 'smithy', 'charcoal', 'harbor', 'market', 'fishery', 'quarry', 'wood', 'tower', 'church', 'infirmary', 'firehouse', 'tavern', 'brewery'];
  const poor = state.wood < 25;
  const mines = state.pop >= 16 ? ['ironmine', 'smithy', 'charcoal'] : [];
  // Hus före vapen i en liten by: det är folket som ger allt annat
  const first = [...(state.stone < 15 && state.pop >= 18 ? ['quarry'] : []), ...(autumn ? BOT_SEASONAL : []), 'treasury', 'bakery', 'carry', ...(state.pop >= 20 ? ['harbor'] : []), ...(state.pop >= 34 ? mines : []), ...(poor ? ['wood', 'build'] : ['build', 'wood']), ...mines];
  state.jobOrder = [...new Set([...first, ...order])];
  ensureJobOrder(state);
  // Folk som inte behövs på åkrarna eller i ett fullt förråd gör något annat i stället
  const max = {};
  if (!autumn) for (const id of BOT_SEASONAL) max[id] = 0;
  if (botStock('wheat') < 5) max.bakery = 0;
  if (state.bread > state.pop * 3) max.bakery = state.bread > state.pop * 5 ? 0 : Math.ceil(state.pop / 14);
  max.quarry = state.stone > 100 ? 0 : Math.max(2, Math.ceil(state.pop * 0.06));
  if (state.wood > 150) max.wood = 0;
  // Medan byn växer får gruvan och smedjan bara några man och vapnen läggs på hög, sedan mer när det rustas
  const share = part => botBooming() ? Math.ceil(state.pop * part / 3) : Math.ceil(state.pop * part);
  max.ironmine = state.iron > 60 ? 0 : share(0.1);
  max.smithy = state.weapons > 20 ? 0 : share(0.065);
  max.charcoal = state.charcoal > 60 ? 0 : share(0.055);
  if (state.pop < 12) max.carry = 1;
  max.wood ??= Math.max(2, Math.ceil(state.pop * (state.pop < 30 ? 0.25 : 0.16)));
  // Bygget får inte ta allt folk
  max.build = Math.max(3, Math.ceil(state.pop * (state.pop < 30 ? 0.28 : 0.2)));
  state.jobMax = max;
  // Vapen först. Finns det några i förråd görs rustning, så att soldaterna tål mer.
  const craft = state.weapons >= 4 && state.armor < 6 ? 'armor' : 'weapons';
  for (const t of state.tiles.flat()) if (t.building?.type === 'smithy') t.building.craft = craft;
}

// Köper det som bromsar när det finns guld över, och säljer det som bara ligger
function botTrade() {
  if (tradeProblem()) return;
  const spare = 40 + state.pop * 0.5;
  const buy = (good, enough) => {
    for (let i = 0; i < 3 && state.gold > spare && botStock(good) < enough; i++) if (!trade(good, 'buy')) return;
  };
  if (state.bread < state.pop * 1.5) buy('bread', state.pop * 2);
  const rich = state.gold > 200;
  buy('wood', rich ? 120 : 50);
  buy('stone', rich ? 90 : 45);
  for (const [good, keep] of [['bread', state.pop * 6], ['wheat', 400]]) {
    if (state[good] > keep && state.gold < 500) trade(good, 'load');
    trade(good, 'sell');
  }
}

function botRunTax() {
  const mind = botMind();
  if (mind.taxTurn === state.turn) return;
  mind.taxTurn = state.turn;
  const L = botLevel();
  if (state.happiness < 47) state.taxRate = normalizeTax(state.taxRate - 5);
  else if (state.happiness > 52 && state.taxRate < L.tax) state.taxRate = normalizeTax(state.taxRate + 5);
}

/* --- Behov --- */
function botWants() {
  const L = botLevel();
  const P = state.pop, cap = getPopCapacity();
  const n = Object.fromEntries(Object.keys(BUILD_DEFS).map(type => [type, 0]));
  for (const type of BOAT_TYPES) n[type] = boatCount(type);
  let coming = 0;
  for (const t of state.tiles.flat()) {
    const b = t.building;
    if (!b || b.type === 'part') continue;
    n[b.type]++;
    if (b.build && HOME_TYPES[b.type]) coming += BUILD_DEFS[b.type].popCap;
  }
  const wants = [];
  const want = (type, count) => { for (let i = n[type]; i < count; i++) wants.push(type); };
  const room = cap + coming - P;
  const people = Math.min(L.maxPop, Math.max(P + 8, P * 1.35));
  const farms = Math.ceil(people / PEOPLE_PER_FARM);

  const fest = () => {
    if (botDone('market') && state.turn - (botMind().fest ?? -99) >= L.festDays && P < L.maxPop) wants.push('fest');
  };
  const homes = free => { if (room < free && cap + coming < L.maxPop) wants.push('house'); };

  // Fler händer först: ett hus, nybyggare för guldet och mat till hösten
  want('house', 1);
  if (P < 9 && P < cap) wants.push('person');
  want('mill', 1);
  want('farm', 4);
  want('bakery', 1);
  want('treasury', 1);
  homes(3);
  want('lumber', 1);
  want('fishery', 1);
  want('market', 1);
  homes(5);
  if (room >= 2) fest();
  want('quarry', 1);
  if (P >= 18) want('harbor', 1); // guldet köper virke och sten så fort hamnen står
  want('farm', farms);
  want('mill', Math.ceil(farms / 4));
  want('bakery', Math.ceil(farms / 4.5));
  homes(6 + P * 0.12);
  want('fishery', 1);
  if (P >= 10) { want('ironmine', 1); want('charcoal', 1); want('smithy', 1); want('barracks', 1); want('well', 1); }
  botArmyWants(wants, L);
  botBoatWants(want);
  want('granary', Math.ceil(Math.max(0, farms * WHEAT_PER_FARM - 100) / 180));
  if (P >= 16) { want('warehouse', 1); want('lumber', 2); }
  if (P >= 22) { want('ironmine', 2); want('orchard', 1); want('tower', 2); want('charcoal', 2); want('smithy', 2); }
  if (P >= 30) want('firehouse', 1);
  if (P >= 34) { want('quarry', 2); want('ironmine', 3); want('lodge', 1); want('fishery', 2); want('church', 1); want('tower', 4); want('well', 2); }
  if (P >= 50) { want('ironmine', 4); want('infirmary', Math.round(P / 60)); want('lumber', 3); want('tower', 7); want('orchard', 2); }
  if (P >= 80) { want('church', 2); want('firehouse', 2); want('lumber', 4); }
  if (state.gold > 60 && state.happiness < 80) fest();
  return wants;
}

// Ett truppskepp i taget, i takt med hären. En varubåt när det finns soldater nog att fylla den.
function botBoatWants(want) {
  if (!botDone('harbor') || botBooming()) return;
  const crew = Math.min(RIVAL.maxUnits, soldierCount() - botLevel().guard + 2);
  want('troop', Math.ceil(Math.max(0, crew) / BOATS.troop.crew));
  if (boatCount('troop') >= 2) want('cargo', 1);
}

function botArmyWants(wants, L) {
  if (!botDone('barracks')) return;
  // Först växer byn med en liten vakt medan vapnen läggs på hög, sedan rustas det på allvar
  const share = Math.min(L.army, Math.floor(state.pop * L.share));
  const target = botBooming() ? Math.min(L.guard, share) : share;
  // Mest svärd: pilar studsar mot rustning, och det är rustade soldater som kommer från en motståndare
  // Utan vapen i förråd sparas inget guld till soldater: då behövs det hellre till hamn och gruvor
  const armed = Math.min(3, Math.floor(state.weapons));
  for (let i = soldierCount(); i < target && i < soldierCount() + armed; i++) wants.push(i % 8 === 7 ? 'archer' : 'sword');
}

// En soldat tas från bygget eller skogen om ingen är ledig
function botRecruit(type) {
  const max = state.jobMax;
  if (getWorkforce().free < 1) state.jobMax = { ...max, build: 0, wood: 0, quarry: 0 };
  const ok = recruit(type);
  state.jobMax = max;
  return ok;
}

// Går igenom behoven uppifrån. Det den inte har råd med sparas det till, så att lägre behov inte äter upp varorna.
function botBuild() {
  const L = botLevel();
  const purse = {};
  const left = key => purse[key] ??= (state[key] || 0) + pileGoods(key);
  let sites = buildSites().length;
  const tried = new Set();
  let short = false;
  for (const type of botWants()) {
    const unit = UNIT_DEFS[type];
    const cost = type === 'fest' ? FEST_COST : type === 'person' ? PERSON_COST : unit ? unit.cost : (BOATS[type] || BUILD_DEFS[type]).cost;
    const ok = Object.entries(cost).every(([key, c]) => left(key) >= c);
    if (tried.has(type)) continue;
    let done = false;
    if (ok && type === 'fest') {
      const m = state.tiles.flat().find(t => MARKET_SIZE[t.building?.type] && !t.building.build);
      done = Boolean(m) && holdFest(m.x, m.y);
      if (done) botMind().fest = state.turn;
    } else if (ok && type === 'person') {
      done = buyPerson();
    } else if (ok && BOATS[type]) {
      done = !boatProblem(type) && buildBoat(type);
      if (!done) { tried.add(type); continue; }
    } else if (ok && unit) {
      done = botRecruit(type);
      if (!done) tried.add(type);
    } else if (ok && sites < Math.min(L.sites, Math.ceil(state.pop / 3))) {
      const spot = botSpot(type);
      if (spot?.t) done = placeBuilding(spot.t.x, spot.t.y, type);
      else if (spot?.road) {
        for (const p of botRoadTo(spot.road)) if (left('wood') >= 1 && placeBuilding(p.x, p.y, 'road')) purse.wood--;
        tried.add(type);
      } else {
        if (BOT_EDGE[type] && !botClearFor(BOT_EDGE[type])) {
          for (const p of botCrossing(BOT_EDGE[type])) {
            if (left('wood') < BRIDGE_COST.wood || !placeBuilding(p.x, p.y, 'road')) break;
            purse.wood -= BRIDGE_COST.wood;
          }
        }
        tried.add(type); // ingen plats just nu, eller inte alls på den här kartan
      }
      if (done) sites++;
      if (!done) continue;
    }
    if (!ok && cost.wood > left('wood')) short = true;
    for (const [key, c] of Object.entries(cost)) purse[key] = left(key) - c;
  }
  if (short) botChop();
}

// Fäller skog för hand när virket är slut, närmast borgen först
function botChop() {
  const c = botCastle();
  const most = Math.max(3, Math.min(8, Math.ceil(state.pop / 4)));
  const marked = chopSites().filter(t => !t.chop.auto).length;
  if (marked >= most || state.wood > 40) return;
  const dist = floodDistances(c.x, c.y);
  tilesInChebyshev(c.x, c.y, BOT_REACH)
    .filter(t => t.terrain === 'forest' && !t.chop && !t.building && dist[t.y][t.x] !== Infinity)
    .sort((a, b) => botGap(a) - botGap(b))
    .slice(0, most - marked)
    .forEach(t => startChop(t.x, t.y));
}

function botRepair() {
  for (const t of state.tiles.flat()) {
    const b = t.building;
    if (!b || b.type === 'part') continue;
    if (isRuin(b)) rebuildRuin(t.x, t.y);
    else if (!b.build && b.hp < b.maxHp * 0.8 && !isBurning(b) && state.wood > 10 && state.stone > 5) repairBuilding(t.x, t.y);
  }
}

/* --- Försvar --- */
function botDefend() {
  const foes = state.enemies.filter(e => e.hp > 0);
  const c = botCastle();
  if (!foes.length) {
    // Samlas vid borgen mellan striderna
    const taken = new Set(state.units.map(u => `${u.dest?.x ?? u.x},${u.dest?.y ?? u.y}`));
    for (const u of state.units) {
      u.mode = 'near';
      if (u.dest || botKeepRing(u) <= BOT_KEEP + 3 || u.settled > state.turn) continue;
      u.settled = state.turn + 6; // är platsen omöjlig att nå provar den inte igen genast
      const spot = tilesInChebyshev(c.x, c.y, BOT_KEEP + 2)
        .filter(t => canStandOn(t) && !isWading(t) && botKeepRing(t) >= 1 && !taken.has(`${t.x},${t.y}`))
        .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
      if (!spot) continue;
      taken.add(`${spot.x},${spot.y}`);
      u.dest = { x: spot.x, y: spot.y };
    }
    return;
  }
  // Inget anfall en och en ute på stranden: vänta tills fienden är nära och gå sedan fram tillsammans
  const near = foes.some(e => e.mission !== 'flee' && (botGap(e) < 11 || Math.hypot(e.x - e.tx, e.y - e.ty) < 6));
  const might = list => list.reduce((s, o) => s + o.hp, 0);
  const strong = might(state.units) > might(foes) * 1.6;
  for (const u of state.units) {
    u.mode = near || strong ? 'all' : 'near';
    if (u.mode === 'all') u.dest = null;
  }
}

/* --- Räder --- */
// Vad datorn tror om motståndarens försvar, i antal soldater. Bara svarsbrev och besök ändrar bilden.
const botFoe = () => (botMind().foe = botMind().foe || { size: 4, seen: 0 });

function botLearnReport(result) {
  if (!result || result.turnedBack) return;
  const foe = botFoe();
  const sent = result.home + result.dead;
  const lost = result.dead / Math.max(1, sent);
  const was = foe.size;
  if (lost >= 0.99) foe.size = Math.max(was * 1.2, sent * 0.7);
  else foe.size = Math.max(1, sent * (0.25 + lost * 1.1));
  foe.seen = state.turn;
}

// Motståndarens soldater som har varit här: de som stupade försvarar inte sin egen borg längre
function botLearnVisit(sent, survived) {
  const foe = botFoe();
  // De som stupade här fattas där hemma, men några vaktar alltid borgen
  foe.size = Math.max(5, foe.size - (sent - survived) * 0.4);
}

function botRaid() {
  const L = botLevel(), mind = botMind();
  if (mind.raidTurn === state.turn) return;
  mind.raidTurn = state.turn;
  const foe = botFoe();
  if (state.turn > foe.seen) foe.size += 0.06; // motståndaren bygger också upp sig
  if (botBooming()) return;
  if (awayRaids().length > 1 || state.enemies.length || state.rivalRaids?.length || !finishedHarbors().length) return;
  // Sjörövarna får inte komma till ett tomt hem
  const pirates = getNextRaidTurnInfo().turnsLeft;
  const home = pirates < 14 ? Math.max(L.guard, getRaidSize(state.turn)) : L.guard;
  const fit = state.units.filter(u => u.hp > unitMaxHp(u) * 0.55).sort((a, b) => b.hp - a.hp);
  const ready = Math.min(boatSeats(), fit.length, state.units.length - home);
  if (ready < BOT_CREW.least) return;
  // Den som försvarar har övertaget: utan rustning krävs ungefär dubbelt så många
  const edge = 2 - 0.6 * fit.filter(u => u.armored).length / Math.max(1, fit.length);
  let mission, size;
  if (foe.seen && ready >= Math.min(RIVAL.maxUnits, Math.max(BOT_CREW.siege, foe.size * edge * L.nerve + 2))) { mission = 'castle'; size = ready; }
  else if (awayRaids().length) return; // en mindre räd åt gången, men borgen stormas så fort styrkan räcker
  else if (!foe.seen) { mission = 'loot'; size = Math.min(ready, BOT_CREW.probe); }
  else if (ready >= foe.size * 1.2 * L.nerve + 2) {
    const kinds = ['burn', 'loot', 'kidnap'];
    mission = kinds[(mind.raids || 0) % kinds.length];
    size = Math.min(ready, Math.ceil(foe.size * 1.4 + 3));
  } else return;
  const letter = sendRivalRaid(fit.slice(0, size).map(u => u.id), mission, mind.name, mission === 'loot' ? freeBoats('cargo').length : 0);
  if (!letter) return;
  mind.raids = (mind.raids || 0) + 1;
  outbox().push(letter);
}

// Brev från spelaren: en räd som är på väg hit, eller svaret på en egen räd
function botReceive(letter) {
  if (letter?.kind === 'raid') {
    if (!receiveRivalRaid(letter)) return false;
    botMind().visits = { ...botMind().visits, [letter.id]: letter.units.length };
    return true;
  }
  const result = receiveRivalReport(letter);
  botLearnReport(result);
  return Boolean(result);
}
// Svarsbreven till spelaren berättar för datorn hur många som överlevde besöket
function botOutbox() {
  const letters = takeOutbox();
  for (const l of letters) if (l.kind === 'report' && !l.turnedBack) botLearnVisit(botMind().visits?.[l.id] ?? l.survivors.length, l.survivors.length);
  return letters;
}

/* --- Ett varv --- */
function botStart(level = 'normal', name = 'Jarl Orm', setup = null) {
  state = setup ? newMatchState(setup) : createNewState();
  state.bot = { level: BOT_LEVELS[level] ? level : 'normal', name, wait: 0, raids: 0 };
  return botPlaceCastle();
}

// Datorns rike sparas bredvid spelarens egna, och en telefon ger bara några megabyte till allihop.
// En ruta utan något särskilt blir därför ett enda tal.
const BOT_TERRAINS = ['water', 'grass', 'forest', 'mountain'];
function botPack() {
  const tiles = state.tiles.map(row => row.map(({ x, y, decorSeed, ...t }) => {
    const kind = BOT_TERRAINS.indexOf(t.terrain);
    const plain = kind >= 0 && t.building === null && [0, 1, 2].includes(t.soil) && Object.keys(t).length === 3;
    return plain ? kind * 3 + t.soil : t;
  }));
  return JSON.stringify({ ...state, tiles, inHands: goodsInHands() });
}
function botResume(save) {
  state = JSON.parse(save);
  state.tiles = state.tiles.map((row, y) => row.map((t, x) => ({
    x, y, decorSeed: 0,
    ...(typeof t === 'number' ? { terrain: BOT_TERRAINS[Math.floor(t / 3)], building: null, soil: t % 3 } : t)
  })));
  CONFIG.gridSize = state.tiles.length;
  recalcPop(state);
  unpackGoods(state);
  rebuildVillagers(state);
}

function botThink() {
  if (!state?.castle || state.defeat) return;
  econMemo = null;
  botRunWork();
  botRunTax();
  botDefend();
  if (!state.enemies.length) botRepair();
  botTrade();
  botBuild();
  botRaid();
  rebuildVillagers(state);
}

// Spelar dt sekunder. Strider räknas i mindre steg så att de blir lika noggranna som hos spelaren.
function botPlay(dt) {
  const mind = botMind();
  for (let left = dt; left > 1e-6 && !state.defeat;) {
    const step = Math.min(left, state.enemies.length || state.ships?.length ? 0.1 : 0.5);
    left -= step;
    simulate(step);
    mind.wait -= step;
    if (mind.wait <= 0) {
      mind.wait = state.enemies.length ? Math.min(2, botLevel().think) : botLevel().think;
      botThink();
    }
  }
}
