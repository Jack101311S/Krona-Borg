// Varor på riktiga platser: travar hos producenter, råvaror i verkstäder, skafferier, marknad och de som bär.

/* ============================================================================
   En vara finns alltid på ett ställe och flyttas bara när någon bär den.
   - Producenter lägger det de gör i en trave (b.out). Är traven full står arbetet still.
   - Bärare från borgen och lagren tömmer travarna. Borgen och alla lager delar innehåll (state.wood och så vidare).
   - Verkstäder hämtar sina råvaror själva (b.in).
   - Varje hus har ett skafferi (b.pantry) som hushållets egna folk fyller. Borgens folk äter ur lagret.
   - Marknaden har egna varor (b.shelf) som hushållen hämtar gratis.
   ============================================================================ */
// BALANS: hur mycket en person bär, och hur mycket som ryms på varje ställe (per nivå)
const CARRY_LOAD = 10;
const OUT_CAP = { farm: 50, mill: 45, bakery: 45, brewery: 20, fishery: 20, orchard: 40, pasture: 20,
  lumber: 30, quarry: 20, charcoal: 20, ironmine: 15, smithy: 12 };
const IN_CAP = {
  bakery: { wheat: 40 }, brewery: { wheat: 15 }, pasture: { wheat: 12 },
  charcoal: { wood: 15 }, smithy: { iron: 10, charcoal: 10 }
};
const MARKET_CAP = { bread: 60, fish: 20, apples: 20, meat: 20, beer: 15, wood: 20, charcoal: 20 };
const FOOD_KEYS = ['bread', 'apples', 'fish', 'meat'];
const HOUSEKEEPERS = { house: 1, townhouse: 2, manor: 4 }; // så många sköter hushållet i ett fullt hus. Borgen har inga.
const COAL_HEAT = 2;          // ett träkol värmer som två trä
const COAL_RESERVE = 15;      // så mycket träkol lämnar hushållen åt smedjorna
const WOOD_RESERVE = 15;      // så mycket trä lämnar marknaden åt byggen
// Vad skafferiet gör med huset, i samma enhet som andra bidrag till glädje och hälsa
const HOME_MOOD = {
  dishes: [{ happy: -1.25, health: -7.5 }, { happy: 0, health: -1.6 }, { happy: 0, health: 0.35 }, { happy: 0.5, health: 1.1 }],
  bread: 0.6, beer: 0.45, warmWood: 0.3, warmCoal: 0.5, coldHappy: -0.8, coldHealth: -1.5
};

const mealsIn = key => key === 'bread' ? CONFIG.breadFill : key === 'meat' ? 2 : 1;
const sumGoods = o => Object.values(o || {}).reduce((n, v) => n + v, 0);
const outOf = b => (b.out = b.out || {});
const inOf = b => (b.in = b.in || {});
const pantryOf = b => (b.pantry = b.pantry || {});
const shelfOf = b => (b.shelf = b.shelf || {});
const outCap = b => (OUT_CAP[b.type] || 0) * b.level;
const inCap = (b, key) => (IN_CAP[b.type]?.[key] || 0) * b.level;
const pileFull = b => Boolean(OUT_CAP[b.type]) && sumGoods(b.out) >= outCap(b) - 0.01;
const lacksInput = b => Object.keys(IN_CAP[b.type] || {}).some(k => (b.in?.[k] || 0) < 0.01);

// ---------- Var saker finns. Räknas om en gång per tidssteg ----------
let goodsTick = 0;
let goodsClock = 0; // speltid i sekunder, för att vänta med ställen som inte går att nå
let goodsCache = null;
function goodsPlaces(s = state) {
  if (goodsCache?.s === s && goodsCache.tick === goodsTick) return goodsCache;
  const c = { s, tick: goodsTick, makers: [], stores: [], markets: [], caps: {} };
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      if (OUT_CAP[b.type]) c.makers.push({ t, b });
      else if (STORE_CAP[b.type]) c.stores.push({ t, b });
      else if (b.type === 'market') c.markets.push({ t, b });
    }
  }
  goodsCache = c;
  return c;
}
const stillThere = p => p.t.building === p.b;
function cachedCap(key) {
  const c = goodsPlaces();
  return c.caps[key] ?? (c.caps[key] = storeCap(key));
}
const gapTo = (a, b) => Math.hypot((a.gx ?? a.x) - (b.gx ?? b.x), (a.gy ?? a.y) - (b.gy ?? b.y));
// Närmaste lager (eller borgen) där varan får ligga
function storeFor(key, from) {
  let best = null, dist = Infinity;
  for (const p of goodsPlaces().stores) {
    if (!STORE_CAP[p.b.type][key] || !stillThere(p)) continue;
    const d = gapTo(from, p.t);
    if (d < dist) { best = p.t; dist = d; }
  }
  return best || state.tiles[state.castle.y][state.castle.x];
}
// Det som ligger i travar, skafferier och på marknader, för rutorna och varningen om mat
function goodsOutside(key, s = state) {
  let piles = 0, homes = 0, markets = 0;
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b) continue;
      piles += (b.out?.[key] || 0) + (b.in?.[key] || 0);
      homes += b.pantry?.[key] || 0;
      markets += b.shelf?.[key] || 0;
    }
  }
  return { piles, homes, markets };
}

// ---------- Hushåll ----------
function keepersOf(b) {
  const n = (b.folk || []).length;
  const full = (HOUSEKEEPERS[b.type] || 0) * b.level;
  if (!n || !full) return 0;
  return Math.max(1, Math.round(full * n / ((BUILD_DEFS[b.type].popCap || 1) * b.level)));
}
// Vad ett hushåll gör av med på så här många dagar, och hur det mår av det som finns
function homeUse(stock, folk, season, days = 1, isCastle = false) {
  const used = {};
  const have = key => Math.max(0, stock[key] || 0);
  const need = folk * 0.45 * season.needMult * OUTPUT * days;
  let left = need;
  for (const key of FOOD_KEYS) {
    const n = Math.min(left / mealsIn(key), have(key));
    if (n > 0) used[key] = n;
    left -= n * mealsIn(key);
  }
  const has = key => have(key) > 0.05;
  const dishes = left > need * 0.5 ? 0 : (has('bread') ? 1 : 0) + (has('apples') ? 1 : 0) + (has('fish') || has('meat') ? 1 : 0);
  const beer = Math.min(have('beer'), folk * 0.05 * OUTPUT * days);
  if (beer > 0) used.beer = beer;
  // Träkol eldas före trä i husen. Borgen sparar träkolet åt smedjan.
  let cold = false;
  if (season.id === 'winter') {
    let heat = folk * CONFIG.balance.heatPerPop * OUTPUT * days;
    for (const key of isCastle ? ['wood', 'charcoal'] : ['charcoal', 'wood']) {
      const worth = key === 'charcoal' ? COAL_HEAT : 1;
      const n = Math.min(heat / worth, have(key));
      if (n > 0) used[key] = n;
      heat -= n * worth;
    }
    cold = heat > 1e-6;
  }
  const M = HOME_MOOD;
  const fuel = cold ? M.coldHappy : !isCastle && has('charcoal') ? M.warmCoal : has('wood') || has('charcoal') ? M.warmWood : 0;
  const parts = {
    food: M.dishes[dishes].happy + (has('bread') ? M.bread : 0),
    fuel,
    beer: has('beer') ? M.beer : 0
  };
  return { used, dishes, cold, parts, happy: parts.food + parts.fuel + parts.beer, health: M.dishes[dishes].health + (cold ? M.coldHealth : 0) };
}
const seasonOf = s => CONFIG.seasons[s.seasonIdx % CONFIG.seasons.length];

// ---------- Tidens gång: arbete, råvaror och mat ----------
// econ.flows säger vad varje byggnad gör i full gång. Här räknas det om till det som ryms och räcker.
function flowPlaces(dt, econ) {
  const days = dt / CONFIG.daySeconds;
  for (const f of econ.flows) {
    const { b } = f;
    let run = 1;
    for (const [key, perDay] of Object.entries(f.use)) {
      if (perDay > 0) run = Math.min(run, (inOf(b)[key] || 0) / (perDay * days));
    }
    const made = sumGoods(f.out) * days;
    const room = Math.max(0, outCap(b) - sumGoods(outOf(b)));
    if (made > 0 && !f.always) run = Math.min(run, room / made);
    if (run <= 0) continue;
    for (const [key, perDay] of Object.entries(f.use)) b.in[key] = Math.max(0, b.in[key] - perDay * days * run);
    const fit = made > 0 ? Math.min(1, room / (made * run)) : 0;
    for (const [key, perDay] of Object.entries(f.out)) if (perDay) b.out[key] = (b.out[key] || 0) + perDay * days * run * fit;
  }
  const season = seasonOf(state);
  for (const { b } of homeListOf(state)) {
    const folk = (b.folk || []).length;
    if (b.type === 'castle' || !folk) { b.hungry = 0; continue; }
    const pantry = pantryOf(b);
    const u = homeUse(pantry, folk, season, days);
    for (const [key, n] of Object.entries(u.used)) pantry[key] = Math.max(0, pantry[key] - n);
    b.hungry = u.dishes ? 0 : (b.hungry || 0) + dt; // sekunder utan mat
    b.cold = u.cold;
  }
}
// Färskt surnar även i skafferier och på marknaden
function spoilPlaces(s = state) {
  for (const row of s.tiles) {
    for (const t of row) {
      for (const box of [t.building?.pantry, t.building?.shelf]) {
        if (box) for (const key of FRESH_GOODS) if (box[key]) box[key] *= 1 - SPOIL_RATE;
      }
    }
  }
}

// ---------- Att betala med trä och sten som ligger i en trave ----------
const PILE_PAY = ['wood', 'stone'];
function pileGoods(key, s = state) {
  let n = 0;
  if (PILE_PAY.includes(key)) for (const p of goodsPlaces(s).makers) if (stillThere(p)) n += Math.floor(p.b.out?.[key] || 0);
  return n;
}
// Drar en vara från det närmaste stället (från lagret först om platsen inte är känd). Svarar var det mesta låg.
function takeForBuild(key, n, at = null) {
  const places = goodsPlaces().makers
    .filter(p => stillThere(p) && Math.floor(p.b.out?.[key] || 0) > 0)
    .map(p => ({ t: p.t, box: p.b.out, d: at ? gapTo(at, p.t) : 1 }));
  const store = at ? nearestStore(at.x, at.y) : null;
  places.push({ t: store, box: state, d: at ? gapTo(at, store) : 0 });
  places.sort((a, b) => a.d - b.d);
  let main = null, most = 0;
  for (const p of places) {
    const got = Math.min(n, Math.floor(p.box[key] || 0));
    if (got <= 0) continue;
    p.box[key] -= got;
    n -= got;
    if (got > most) { most = got; main = p.t; }
  }
  return main;
}

// ---------- Resor: gå till ett ställe, ta varor, bär dem till ett annat ----------
// v.trip = { from, src, to, dst, want }. src och dst är 'store', 'out', 'in', 'pantry' eller 'shelf'.
const noPath = new Map(); // "jobb>x,y" -> tid då stället får provas igen
const reachable = (v, t) => (noPath.get(`${v.job}>${t.x},${t.y}`) || 0) <= goodsClock;
const boxAt = (t, kind) => kind === 'store' ? state : t.building && !t.building.build ? (t.building[kind] = t.building[kind] || {}) : null;

function eachTrip(fn) {
  for (const v of villagers) if (v.trip) fn(v.trip, v.load);
}
// Det som redan är på väg till ett ställe, och det som redan är lovat från en trave
function onItsWay(t, kind, key) {
  let n = 0;
  eachTrip((trip, load) => {
    if (trip.dst === kind && (kind === 'store' || trip.to === t)) n += (load || trip.want)[key] || 0;
  });
  return n;
}
function promised(t, key) {
  let n = 0;
  eachTrip((trip, load) => { if (!load && trip.src === 'out' && trip.from === t) n += trip.want[key] || 0; });
  return n;
}
function startTrip(v, trip) {
  walkTo(v, trip.from, 'toPick');
  if (v.mode !== 'toPick') {
    noPath.set(`${v.job}>${trip.from.x},${trip.from.y}`, goodsClock + 30);
    return false;
  }
  v.trip = trip;
  return true;
}
// Den som byter jobb eller försvinner lämnar det hen bär i lagret
function giveUpTrip(v) {
  if (v.load) for (const [key, n] of Object.entries(v.load)) state[key] = (state[key] || 0) + n;
  v.trip = null;
  v.load = null;
}
// Tar nästa steg i en påbörjad resa. Svarar false när hen är ledig för något nytt.
function continueTrip(v) {
  const trip = v.trip;
  if (!trip) return false;
  if (v.mode === 'picked') {
    const box = boxAt(trip.from, trip.src);
    const load = {};
    for (const [key, n] of Object.entries(trip.want)) {
      const got = Math.min(n, Math.floor(box?.[key] || 0));
      if (got > 0) { box[key] -= got; load[key] = got; }
    }
    if (!sumGoods(load)) { v.trip = null; return false; }
    v.load = load;
    v.carry = Object.keys(load).reduce((a, b) => load[b] > load[a] ? b : a);
    walkTo(v, trip.to, 'toDrop');
    if (v.mode === 'toDrop') return true;
    // Går inte att nå: lägg tillbaka och låt bli ett tag
    for (const [key, n] of Object.entries(load)) box[key] = (box[key] || 0) + n;
    noPath.set(`${v.job}>${trip.from.x},${trip.from.y}`, goodsClock + 30);
    v.trip = v.load = v.carry = null;
    return true; // väntar en stund, walkTo har satt tiden
  }
  if (v.mode === 'dropped') {
    const box = boxAt(trip.to, trip.dst) || state;
    for (const [key, n] of Object.entries(v.load || {})) box[key] = (box[key] || 0) + n;
  } else {
    giveUpTrip(v); // avbruten på vägen
  }
  v.trip = v.load = v.carry = null;
  return false;
}

// ---------- Bärare ----------
function planHaul(v) {
  let best = null, bestScore = -Infinity;
  const coming = {}, claimed = new Map();
  eachTrip((trip, load) => {
    if (trip.dst === 'store') for (const [key, n] of Object.entries(load || trip.want)) coming[key] = (coming[key] || 0) + n;
    if (!load && trip.src === 'out') for (const [key, n] of Object.entries(trip.want)) {
      const id = `${trip.from.x},${trip.from.y},${key}`;
      claimed.set(id, (claimed.get(id) || 0) + n);
    }
  });
  for (const p of goodsPlaces().makers) {
    if (!p.b.out || !stillThere(p) || !reachable(v, p.t)) continue;
    const fill = sumGoods(p.b.out) / outCap(p.b);
    for (const key of Object.keys(p.b.out)) {
      const lying = Math.floor(p.b.out[key]) - (claimed.get(`${p.t.x},${p.t.y},${key}`) || 0);
      const room = Math.floor(cachedCap(key) - (state[key] || 0) - (coming[key] || 0));
      const n = Math.min(CARRY_LOAD, lying, room);
      const short = (state[key] || 0) < CARRY_LOAD; // det som håller på att ta slut hämtas även i små bördor
      if (n < (short ? 1 : 4)) continue;
      const to = storeFor(key, p.t);
      const score = fill * 1.5 + n / CARRY_LOAD + (short ? 0.6 : 0) + (FOOD_KEYS.includes(key) ? 0.3 : 0) - (gapTo(v, p.t) + gapTo(p.t, to)) / 30;
      if (score > bestScore) { bestScore = score; best = { from: p.t, src: 'out', to, dst: 'store', want: { [key]: n } }; }
    }
  }
  return best;
}
function nextHaulErrand(v, inside) {
  if (continueTrip(v)) return;
  const trip = planHaul(v);
  if (trip && startTrip(v, trip)) return;
  v.kind = 4;
  const [x, y] = v.job.slice(5).split(',').map(Number);
  waitAt(v, state.tiles[y][x], inside);
}
// Inget att göra: vänta inne på sitt ställe
function waitAt(v, tile, inside) {
  if (v.mode === 'visiting' || (v.mode === 'dropped' && inside)) {
    v.mode = 'visiting';
    v.hidden = inside;
    v.wait = 2;
  } else walkTo(v, tile, 'toVisit');
}

// ---------- Verkstäder och marknadsfolk hämtar det de behöver ----------
// Närmaste ställe med varan: lagret eller en producents trave
function sourceOf(v, key, at, keep = 0) {
  let best = null, dist = Infinity;
  if (Math.floor((state[key] || 0) - keep) >= 1) {
    const t = storeFor(key, at);
    if (reachable(v, t)) { best = { from: t, src: 'store', have: Math.floor(state[key] - keep) }; dist = gapTo(at, t); }
  }
  for (const p of goodsPlaces().makers) {
    if ((p.b.out?.[key] || 0) < 4 || p.t === at || !stillThere(p) || !reachable(v, p.t)) continue;
    const d = gapTo(at, p.t);
    if (d >= dist) continue;
    const have = Math.floor(p.b.out[key]) - promised(p.t, key);
    if (have >= 4) { best = { from: p.t, src: 'out', have }; dist = d; }
  }
  return best;
}
function planFetch(v, work, dst, caps, below, keep = {}) {
  const b = work.building;
  const wants = [];
  for (const [key, cap] of Object.entries(caps)) {
    const have = (b[dst]?.[key] || 0) + onItsWay(work, dst, key);
    if (have < cap * below) wants.push({ key, n: Math.min(CARRY_LOAD, Math.ceil(cap - have)), fill: have / cap });
  }
  wants.sort((a, c) => a.fill - c.fill);
  for (const { key, n } of wants) {
    const src = sourceOf(v, key, work, keep[key] || 0);
    if (src) return { from: src.from, src: src.src, to: work, dst, want: { [key]: Math.min(n, src.have) } };
  }
  return null;
}
function planWorkFetch(v, work) {
  const b = work.building;
  const scale = caps => Object.fromEntries(Object.entries(caps).map(([k, n]) => [k, n * b.level]));
  if (IN_CAP[b.type]) return planFetch(v, work, 'in', scale(IN_CAP[b.type]), 0.65);
  if (b.type === 'market') return planFetch(v, work, 'shelf', scale(MARKET_CAP), 0.7, { wood: WOOD_RESERVE, charcoal: COAL_RESERVE });
  return null;
}

// ---------- Hushållets inköp ----------
// Vad hushållet vill ha hem från ett ställe. have = skafferiet och det som är på väg hem, get = vad som finns på stället.
function basketFrom(b, have, get) {
  const folk = b.folk.length;
  const season = seasonOf(state);
  const want = {};
  let free = CARRY_LOAD, news = 0;
  const take = (key, n) => {
    const got = Math.min(free, Math.ceil(n), Math.floor(get(key)) - (want[key] || 0));
    if (got <= 0) return 0;
    want[key] = (want[key] || 0) + got;
    free -= got;
    return got;
  };
  const target = folk * 0.45 * 1.5 * OUTPUT * CONFIG.seasonDays; // ungefär en vinter
  const stocked = FOOD_KEYS.reduce((n, key) => n + have(key) * mealsIn(key), 0);
  let meals = stocked;
  // Först något av varje rätt som saknas
  for (const kinds of [['bread'], ['apples'], ['meat', 'fish']]) {
    if (kinds.some(key => have(key) >= 1)) continue;
    for (const key of kinds) {
      const got = take(key, 3);
      if (got) { news++; meals += got * mealsIn(key); break; }
    }
  }
  // Bränsle: mycket inför vintern, annars en liten hög
  const winterFuel = folk * CONFIG.balance.heatPerPop * OUTPUT * CONFIG.seasonDays;
  const fuelTarget = season.id === 'autumn' || season.id === 'winter' ? winterFuel : Math.max(1, winterFuel * 0.3);
  const fuel = have('wood') + have('charcoal') * COAL_HEAT;
  if (fuel < fuelTarget * 0.6) {
    const n = Math.min(CARRY_LOAD / 2, fuelTarget - fuel);
    if (take('charcoal', n / COAL_HEAT) || take('wood', n)) news += fuel < 0.5 ? 1 : 0;
  }
  if (meals < target) {
    for (const key of FOOD_KEYS) meals += take(key, Math.max(0, target - meals) / mealsIn(key)) * mealsIn(key);
  }
  if (have('beer') < 0.5 && take('beer', Math.max(1, folk * 0.14))) news++;
  return { want, n: CARRY_LOAD - free, news, low: stocked / target };
}
function planShopping(v, home) {
  const b = home.building;
  const coming = {};
  eachTrip((trip, load) => {
    if (trip.dst === 'pantry' && trip.to === home) for (const [key, n] of Object.entries(load || trip.want)) coming[key] = (coming[key] || 0) + n;
  });
  const have = key => (b.pantry?.[key] || 0) + (coming[key] || 0);
  const inStore = (tile, key) => STORE_CAP[tile.building?.type]?.[key] ? Math.max(0, (state[key] || 0) - (key === 'charcoal' ? COAL_RESERVE : 0)) : 0;
  const places = new Map();
  for (const key of ['bread', 'wood', 'fish']) {
    const t = storeFor(key, home);
    places.set(t, { src: 'store', get: k => inStore(t, k) });
  }
  const castle = state.tiles[state.castle.y][state.castle.x];
  places.set(castle, { src: 'store', get: k => inStore(castle, k) });
  for (const p of goodsPlaces().markets) if (stillThere(p) && p.b.shelf) places.set(p.t, { src: 'shelf', get: k => p.b.shelf[k] || 0 });
  let best = null, bestScore = -Infinity;
  for (const [t, p] of places) {
    if (!reachable(v, t)) continue;
    const basket = basketFrom(b, have, p.get);
    if (!basket.n) continue;
    // Halvfullt skafferi: gå bara för en ordentlig börda eller för något som saknas hemma
    if (basket.low > 0.6 && !basket.news && basket.n < CARRY_LOAD * 0.6) continue;
    const score = basket.n + basket.news * 3 - gapTo(home, t) * 0.25;
    if (score > bestScore) { bestScore = score; best = { from: t, src: p.src, to: home, dst: 'pantry', want: basket.want }; }
  }
  return best;
}
function nextHomeErrand(v, inside) {
  if (continueTrip(v)) return;
  v.kind = Math.floor(v.phase * 10) % 2 ? 1 : 4;
  const [x, y] = v.job.slice(5).split(',').map(Number);
  const home = state.tiles[y][x];
  if (!HOUSEKEEPERS[home.building?.type] || !home.building.folk?.length) { v.job = null; v.mode = 'new'; return; }
  const trip = planShopping(v, home);
  if (trip && startTrip(v, trip)) return;
  waitAt(v, home, inside);
}

// ---------- Spara, ladda och riva ----------
// Det som bärs just nu följer med i sparfilen och läggs i lagret vid laddning
function goodsInHands() {
  const sum = {};
  for (const v of villagers) for (const [key, n] of Object.entries(v.load || {})) sum[key] = (sum[key] || 0) + n;
  return sum;
}
function unpackGoods(s = state) {
  for (const [key, n] of Object.entries(s.inHands || {})) s[key] = (s[key] || 0) + n;
  delete s.inHands;
  if (s.goodsVersion) return;
  // Gammal sparfil: folket tar hem mat och ved ur lagret, så att ingen börjar med tomt skafferi
  s.goodsVersion = 1;
  const homes = homeListOf(s).filter(h => HOUSEKEEPERS[h.b.type] && h.b.folk?.length);
  const folk = homes.reduce((n, h) => n + h.b.folk.length, 0);
  if (!folk) return;
  const season = CONFIG.seasonDays * OUTPUT;
  for (const key of [...FOOD_KEYS, 'wood']) {
    const perHead = key === 'wood' ? CONFIG.balance.heatPerPop * season : 0.45 * season / mealsIn(key) / 2;
    const share = Math.floor(Math.min((s[key] || 0) / 2, perHead * folk));
    if (share <= 0) continue;
    s[key] -= share;
    for (const h of homes) pantryOf(h.b)[key] = share * h.b.folk.length / folk;
  }
}
// När spelaren river tas varorna till lagret
function salvageGoods(b) {
  for (const box of [b.out, b.in, b.pantry, b.shelf]) {
    for (const [key, n] of Object.entries(box || {})) if (n >= 1) addGoods(key, Math.floor(n));
  }
}

// ---------- Texter i byggnadens ruta ----------
function goodsHtml(b) {
  const list = box => Object.entries(box || {}).filter(([, n]) => n >= 0.5).map(([key, n]) => `${Math.round(n)} ${STORE_NAMES[key]}`).join(', ');
  const rows = [];
  const row = (head, text, bad = '') => rows.push(`<div class="effect-head">${head}</div><div class="sheet-sub">${text}</div>${bad ? `<div class="sheet-sub neg">${bad}</div>` : ''}`);
  if (IN_CAP[b.type]) row('Råvaror', list(b.in) || 'Inga', lacksInput(b) ? `Arbetet står still tills någon hämtat ${Object.keys(IN_CAP[b.type]).filter(k => (b.in?.[k] || 0) < 0.01).map(k => STORE_NAMES[k]).join(' och ')}.` : '');
  if (OUT_CAP[b.type]) row(`Väntar på bärare: ${Math.floor(sumGoods(b.out))} av ${outCap(b)}`, list(b.out) || 'Inget än', pileFull(b) ? 'Fullt. Arbetet står still tills någon hämtar.' : '');
  if (HOUSEKEEPERS[b.type]) row(`Skafferi · ${keepersOf(b)} sköter hushållet`, list(b.pantry) || 'Tomt', b.hungry > 5 ? 'Huset har ingen mat.' : b.cold ? 'Huset fryser. Det finns inget att elda med.' : '');
  if (b.type === 'castle') row('Hushåll', 'Borgens folk äter och eldar direkt ur lagret.');
  if (b.type === 'market') row('Varor på marknaden', list(b.shelf) || 'Inga än. Marknadsfolket hämtar från lager och producenter.');
  return rows.length ? `<div class="house-folk">${rows.join('')}</div>` : '';
}
