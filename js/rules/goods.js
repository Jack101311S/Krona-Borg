// Varor på riktiga platser: travar hos producenter, råvaror i verkstäder, skafferier, marknad och de som bär.

/* ============================================================================
   En vara finns alltid på ett ställe och flyttas bara när någon bär den.
   - Producenter lägger det de gör i en trave (b.out). Är traven full står arbetet still.
   - Borgen och varje lager har sitt eget innehåll (b.stock). state.wood och så vidare är summan av dem, och den
     spelaren ser i toppraden. Guldet är inte en vara som bärs och hör bara till summan.
   - Bärare från borgen och lagren tömmer travarna till närmaste lager med plats.
   - Teamstern jämnar ut mellan lagren, fyller marknader och lastar hamnen (se teamster.js).
   - Verkstäder hämtar sina råvaror själva (b.in).
   - Varje hus har ett skafferi (b.pantry) som hushållets egna folk fyller. Borgens folk äter ur lagret.
   - Marknaden har egna varor (b.shelf) som hushållen hämtar gratis.
   ============================================================================ */
// BALANS: hur mycket en person bär, och hur mycket som ryms på varje ställe (per nivå)
const CARRY_LOAD = 10;
const OUT_CAP = { farm: 50, mill: 45, bakery: 45, brewery: 20, fishery: 20, orchard: 40, pasture: 20,
  lumber: 30, quarry: 20, charcoal: 20, ironmine: 15, smithy: 12,
  harbor: 60 }; // hamnens trave är det som köpts och väntar på att bäras hem
Object.assign(OUT_CAP, { cowpasture: 24, tannery: 12 });
const IN_CAP = {
  cowpasture: { wheat: 16 }, tannery: { hides: 12, wood: 8 },
  bakery: { wheat: 40 }, brewery: { wheat: 15 }, pasture: { wheat: 12 },
  charcoal: { wood: 15 }, smithy: { iron: 10, charcoal: 10 }
};
const MARKET_CAP = { bread: 60, fish: 20, apples: 20, meat: 20, beer: 15, wood: 20, charcoal: 20 };
// Så många vanliga marknader eller bagerier motsvarar byggnaden. En ny storlek läggs till här.
const MARKET_SIZE = { market: 1, bigmarket: 3 };
const BAKERY_SIZE = { bakery: 1, bigbakery: 2 };
for (const [type, n] of Object.entries(BAKERY_SIZE)) {
  OUT_CAP[type] = OUT_CAP.bakery * n;
  IN_CAP[type] = { wheat: IN_CAP.bakery.wheat * n };
}
// Så mycket vill borgen ha hemma åt sitt eget folk. Bärarna hämtar från andra lager när det sinar.
const CASTLE_KEEP = { bread: 20, apples: 10, fish: 10, meat: 10, beer: 10, wood: 20 };
const castleShare = (b, key) => b.type === 'castle' ? (CASTLE_KEEP[key] || 0) / 2 : 0; // så mycket lämnas kvar i borgen
const FRESH_DETOUR = 15;      // så många rutor längre går bärarna för att lägga färskt där det inte surnar
MARKET_CAP.leather = 10;
const LEATHER_RESERVE = 5;    // så mycket läder lämnar hushållen åt soldater och hästar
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
const marketCaps = b => Object.fromEntries(Object.entries(MARKET_CAP).map(([key, n]) => [key, n * b.level * MARKET_SIZE[b.type]]));
const lacksInput = b => Object.keys(IN_CAP[b.type] || {}).some(k => (b.in?.[k] || 0) < 0.01);

// ---------- Var saker finns. Räknas om en gång per tidssteg ----------
let goodsTick = 0;
let goodsClock = 0; // speltid i sekunder, för att vänta med ställen som inte går att nå
let goodsCache = null;
function goodsPlaces(s = state) {
  if (goodsCache?.s === s && goodsCache.tick === goodsTick) return goodsCache;
  const c = { s, tick: goodsTick, makers: [], stores: [], markets: [], harbors: [], herds: [] };
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      if (OUT_CAP[b.type]) c.makers.push({ t, b });
      else if (STORE_CAP[b.type]) c.stores.push({ t, b });
      else if (MARKET_SIZE[b.type]) c.markets.push({ t, b });
      if (b.type === 'harbor') c.harbors.push({ t, b });
      if (HERD_CAP[b.type]) c.herds.push({ t, b });
    }
  }
  goodsCache = c;
  return c;
}
const stillThere = p => p.t.building === p.b;
const gapTo = (a, b) => Math.hypot((a.gx ?? a.x) - (b.gx ?? b.x), (a.gy ?? a.y) - (b.gy ?? b.y));
const castleTile = (s = state) => s.tiles[s.castle.y][s.castle.x];

// ---------- Lagrens innehåll ----------
const STOCK_KEYS = Object.keys(STORE_CAP.castle).filter(key => key !== 'gold');
const stockOf = b => (b.stock = b.stock || {});
const capIn = (b, key) => (STORE_CAP[b.type]?.[key] || 0) * b.level;
const roomIn = (b, key) => Math.max(0, capIn(b, key) - (b.stock?.[key] || 0));
const keepsFresh = (b, key) => FRESH_STORES.includes(b.type) || !FRESH_GOODS.includes(key);
// Lager som tar varan, närmast först. Färskt helst dit där det inte surnar.
function storesFor(key, at, s = state) {
  return goodsPlaces(s).stores
    .filter(p => stillThere(p) && STORE_CAP[p.b.type][key])
    .map(p => ({ ...p, d: gapTo(at, p.t) + (keepsFresh(p.b, key) ? 0 : FRESH_DETOUR) }))
    .sort((a, b) => a.d - b.d);
}
// Lägger in så mycket som får plats, närmast först. Svarar hur mycket som blev över.
function putInStores(key, n, at, s = state) {
  for (const p of storesFor(key, at, s)) {
    const got = Math.min(n, roomIn(p.b, key));
    if (got <= 0) continue;
    stockOf(p.b)[key] = (p.b.stock[key] || 0) + got;
    s[key] = (s[key] || 0) + got;
    n -= got;
    if (n <= 0) return 0;
  }
  return n;
}
// Tar ur lagren, närmast först. Svarar hur mycket det blev.
function takeFromStores(key, n, at, s = state) {
  let left = n;
  const stores = goodsPlaces(s).stores.filter(p => stillThere(p) && p.b.stock?.[key] > 0).sort((a, b) => gapTo(at, a.t) - gapTo(at, b.t));
  for (const p of stores) {
    const got = Math.min(left, p.b.stock[key]);
    p.b.stock[key] -= got;
    s[key] -= got;
    left -= got;
    if (left <= 0) break;
  }
  return n - left;
}
// Summan och innehållet ska alltid stämma. Ändras bara summan (gamla sparfiler, köp, sold och annat utan plats)
// fördelas skillnaden här: tillskott med borgen först, uttag från det lager som har mest.
function settleStores(s = state) {
  if (!s?.castle) return;
  const stores = goodsPlaces(s).stores.filter(stillThere);
  const castle = castleTile(s).building;
  if (!stores.length || !castle) return;
  for (const key of STOCK_KEYS) {
    const sum = stores.reduce((n, p) => n + (p.b.stock?.[key] || 0), 0);
    const want = s[key] || 0;
    if (Math.abs(want - sum) < 1e-6) continue;
    s[key] = sum;
    if (want > sum) {
      const over = putInStores(key, want - sum, castleTile(s), s);
      if (over > 0) { stockOf(castle)[key] = (castle.stock[key] || 0) + over; s[key] += over; }
      continue;
    }
    let left = sum - want;
    for (const p of [...stores].sort((a, b) => (b.b.stock?.[key] || 0) - (a.b.stock?.[key] || 0))) {
      const got = Math.min(left, p.b.stock?.[key] || 0);
      if (got > 0) { p.b.stock[key] -= got; left -= got; }
    }
    s[key] = want;
  }
}
// När ett lager rivs eller brinner räddas det som får plats i de andra lagren
function rescueStock(b, at, s = state) {
  const stock = b.stock;
  if (!stock) return;
  b.stock = {};
  goodsTick++;
  for (const [key, n] of Object.entries(stock)) {
    s[key] = Math.max(0, (s[key] || 0) - n);
    putInStores(key, n, at, s);
  }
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
  // Skorna slits hela tiden. Borgens folk går i sina gamla, så att lädret där räcker till soldaterna.
  const shoes = isCastle ? 0 : Math.min(have('leather'), folk * SHOE_LEATHER * days / YEAR_DAYS);
  if (shoes > 0) used.leather = shoes;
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
  putOnShoes();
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
  settleStores();
  for (const p of goodsPlaces().stores) {
    if (stillThere(p) && p.b.stock?.[key] >= 1) places.push({ t: p.t, box: p.b.stock, store: true, d: at ? gapTo(at, p.t) : 0 });
  }
  places.sort((a, b) => a.d - b.d);
  let main = null, most = 0;
  for (const p of places) {
    const got = Math.min(n, Math.floor(p.box[key] || 0));
    if (got <= 0) continue;
    p.box[key] -= got;
    if (p.store) state[key] -= got;
    n -= got;
    if (got > most) { most = got; main = p.t; }
  }
  return main;
}

// ---------- Resor: gå till ett ställe, ta varor, bär dem till ett annat ----------
// v.trip = { from, src, to, dst, want }. src och dst är 'store', 'out', 'in', 'pantry', 'shelf', 'port' (hamnens lager)
// eller 'herd' (hästar).
const noPath = new Map(); // "jobb>x,y" -> tid då stället får provas igen
const reachable = (v, t) => (noPath.get(`${v.job}>${t.x},${t.y}`) || 0) <= goodsClock;
const BOX_OF = { store: 'stock' };
function boxAt(t, kind) {
  const b = t.building;
  if (!b || b.build) return null;
  if (kind === 'port') return b.type === 'harbor' ? harborStock() : null;
  const box = BOX_OF[kind] || kind;
  return (b[box] = b[box] || {});
}
// Lägger till eller tar bort en vara på ett ställe. Lagrens summa följer med.
function shiftGoods(t, kind, key, n) {
  const box = boxAt(t, kind);
  box[key] = (box[key] || 0) + n;
  if (kind === 'store') state[key] = (state[key] || 0) + n;
  if (kind === 'port' && n > 0) harborOrder()[key] = Math.max(0, (harborOrder()[key] || 0) - n);
}

function eachTrip(fn) {
  for (const v of villagers) if (v.trip) fn(v.trip, v.load);
}
// Det som redan är på väg till ett ställe, och det som redan är lovat från en trave
function onItsWay(t, kind, key) {
  let n = 0;
  eachTrip((trip, load) => {
    if (trip.dst === kind && trip.to === t) n += (load || trip.want)[key] || 0;
  });
  return n;
}
function promised(t, key, src = 'out') {
  let n = 0;
  eachTrip((trip, load) => { if (!load && trip.src === src && trip.from === t) n += trip.want[key] || 0; });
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
// Den som byter jobb eller försvinner lämnar det hen bär i närmaste lager
function giveUpTrip(v) {
  for (const [key, n] of Object.entries(v.load || {})) {
    if (key === 'horse') homeHorses(n, v);
    else storeOrCastle(key, n, v);
  }
  v.trip = null;
  v.load = null;
}
// Varor som redan är i någons händer går aldrig förlorade: får de ingen plats läggs de i borgen ändå
function storeOrCastle(key, n, at) {
  const over = putInStores(key, n, at);
  if (over > 0) shiftGoods(castleTile(), 'store', key, over);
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
      if (got > 0) { shiftGoods(trip.from, trip.src, key, -got); load[key] = got; }
    }
    if (!sumGoods(load)) { v.trip = null; return false; }
    v.load = load;
    v.carry = Object.keys(load).reduce((a, b) => load[b] > load[a] ? b : a);
    walkTo(v, trip.to, 'toDrop');
    if (v.mode === 'toDrop') return true;
    // Går inte att nå: lägg tillbaka och låt bli ett tag
    for (const [key, n] of Object.entries(load)) shiftGoods(trip.from, trip.src, key, n);
    const bad = trip.dst === 'store' ? trip.to : trip.from; // ett annat lager kan gå bra
    noPath.set(`${v.job}>${bad.x},${bad.y}`, goodsClock + 30);
    v.trip = v.load = v.carry = null;
    return true; // väntar en stund, walkTo har satt tiden
  }
  if (v.mode === 'dropped') {
    if (!boxAt(trip.to, trip.dst)) giveUpTrip(v); // stället är borta
    else for (const [key, n] of Object.entries(v.load || {})) shiftGoods(trip.to, trip.dst, key, n);
  } else {
    giveUpTrip(v); // avbruten på vägen
  }
  v.trip = v.load = v.carry = null;
  return false;
}

// ---------- Bärare ----------
function planHaul(v) {
  let best = null, bestScore = -Infinity;
  const coming = {}, claimed = {};
  const note = (sum, t, goods) => { for (const [key, n] of Object.entries(goods)) { const id = `${t.x},${t.y},${key}`; sum[id] = (sum[id] || 0) + n; } };
  eachTrip((trip, load) => {
    if (trip.dst === 'store') note(coming, trip.to, load || trip.want);
    if (!load) note(claimed, trip.from, trip.want);
  });
  const free = (p, key) => Math.floor(roomIn(p.b, key) - (coming[`${p.t.x},${p.t.y},${key}`] || 0));
  const targets = {};
  // Borgens eget folk äter ur borgen. Sinar det där bärs varan dit, från en trave eller ett annat lager.
  const castle = castleTile();
  const heating = ['autumn', 'winter'].includes(seasonOf(state).id);
  const inCastle = key => (castle.building.stock?.[key] || 0) + (coming[`${castle.x},${castle.y},${key}`] || 0);
  const castleShort = key => CASTLE_KEEP[key] && (key !== 'wood' || heating) && inCastle(key) < CASTLE_KEEP[key] / 2 && reachable(v, castle);
  for (const p of goodsPlaces().makers) {
    if (!p.b.out || !stillThere(p) || !reachable(v, p.t)) continue;
    const fill = sumGoods(p.b.out) / outCap(p.b);
    for (const key of Object.keys(p.b.out)) {
      const lying = Math.floor(p.b.out[key]) - (claimed[`${p.t.x},${p.t.y},${key}`] || 0);
      const short = (state[key] || 0) < CARRY_LOAD; // det som håller på att ta slut hämtas även i små bördor
      const least = short ? 1 : 4;
      if (lying < least) continue;
      targets[key] ??= storesFor(key, p.t).filter(q => reachable(v, q.t) && free(q, key) >= least);
      let to = castleShort(key) ? targets[key].find(q => q.t === castle) : null, near = to ? -1 : Infinity;
      for (const q of targets[key]) {
        const d = gapTo(p.t, q.t) + (keepsFresh(q.b, key) ? 0 : FRESH_DETOUR);
        if (d < near) { near = d; to = q; }
      }
      if (!to) continue;
      const n = Math.min(CARRY_LOAD, lying, free(to, key));
      const score = fill * 1.5 + n / CARRY_LOAD + (short ? 0.6 : 0) + (FOOD_KEYS.includes(key) ? 0.3 : 0) - (gapTo(v, p.t) + gapTo(p.t, to.t)) / 30;
      if (score > bestScore) { bestScore = score; best = { from: p.t, src: 'out', to: to.t, dst: 'store', want: { [key]: n } }; }
    }
  }
  for (const [key, keep] of Object.entries(CASTLE_KEEP)) {
    if (!castleShort(key)) continue;
    const have = inCastle(key);
    for (const p of goodsPlaces().stores) {
      if (p.t === castle || !stillThere(p) || !reachable(v, p.t)) continue;
      const n = Math.min(CARRY_LOAD, Math.ceil(keep - have), Math.floor(p.b.stock?.[key] || 0) - (claimed[`${p.t.x},${p.t.y},${key}`] || 0));
      if (n < 1) continue;
      const score = 1.6 + n / CARRY_LOAD - have / keep - (gapTo(v, p.t) + gapTo(p.t, castle)) / 30;
      if (score > bestScore) { bestScore = score; best = { from: p.t, src: 'store', to: castle, dst: 'store', want: { [key]: n } }; }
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
// Närmaste ställe med varan: ett lager eller en producents trave
function sourceOf(v, key, at, keep = 0) {
  const forMarket = MARKET_SIZE[at.building?.type];
  let best = null, dist = Infinity;
  const spare = Math.floor((state[key] || 0) - keep);
  if (spare >= 1) for (const p of goodsPlaces().stores) {
    if (!(p.b.stock?.[key] >= 1) || !stillThere(p) || !reachable(v, p.t)) continue;
    const d = gapTo(at, p.t);
    if (d >= dist) continue;
    const own = forMarket ? castleShare(p.b, key) : 0;
    const have = Math.min(spare, Math.floor(p.b.stock[key] - own) - promised(p.t, key, 'store'));
    if (have >= 1) { best = { from: p.t, src: 'store', have }; dist = d; }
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
const HOME_RESERVE = { wood: WOOD_RESERVE, charcoal: COAL_RESERVE, leather: LEATHER_RESERVE };
function planWorkFetch(v, work) {
  const b = work.building;
  const scale = caps => Object.fromEntries(Object.entries(caps).map(([k, n]) => [k, n * b.level]));
  if (IN_CAP[b.type]) return planFetch(v, work, 'in', scale(IN_CAP[b.type]), 0.65);
  if (MARKET_SIZE[b.type]) return planFetch(v, work, 'shelf', marketCaps(b), 0.7, HOME_RESERVE);
  if (HERD_CAP[b.type]) return planFetch(v, work, 'in', feedCaps(b), 0.65);
  if (b.type === 'harbor') return planPortLoad(v, work);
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
  if (!hasShoes(have('leather')) && take('leather', Math.max(1, folk * SHOE_LEATHER))) news++;
  return { want, n: CARRY_LOAD - free, news, low: stocked / target };
}
function planShopping(v, home) {
  const b = home.building;
  const coming = {};
  eachTrip((trip, load) => {
    if (trip.dst === 'pantry' && trip.to === home) for (const [key, n] of Object.entries(load || trip.want)) coming[key] = (coming[key] || 0) + n;
  });
  const have = key => (b.pantry?.[key] || 0) + (coming[key] || 0);
  const places = new Map();
  for (const p of goodsPlaces().stores) {
    if (!stillThere(p) || !p.b.stock) continue;
    const get = key => Math.min(p.b.stock[key] || 0, (state[key] || 0) - (key === 'charcoal' ? COAL_RESERVE : key === 'leather' ? LEATHER_RESERVE : 0));
    places.set(p.t, { src: 'store', get });
  }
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
  const { horse = 0, ...hands } = s.inHands || {};
  for (const [key, n] of Object.entries(hands)) s[key] = (s[key] || 0) + n;
  if (horse) homeHorses(horse, castleTile(s), s);
  delete s.inHands;
  goodsTick++;
  settleStores(s); // äldre sparfiler har bara summan: den läggs ut på lagren här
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
    takeFromStores(key, share, castleTile(s), s);
    for (const h of homes) pantryOf(h.b)[key] = share * h.b.folk.length / folk;
  }
}
// När spelaren river tas varorna till lagret
function salvageGoods(b, at) {
  for (const box of [b.out, b.in, b.pantry, b.shelf]) {
    for (const [key, n] of Object.entries(box || {})) if (n >= 1) addGoods(key, Math.floor(n), at);
  }
  if (b.herd?.horse) homeHorses(b.herd.horse, at, state, b);
}

// ---------- Texter i byggnadens ruta ----------
function goodsHtml(b) {
  const list = box => Object.entries(box || {}).filter(([, n]) => n >= 0.5).map(([key, n]) => `${Math.round(n)} ${STORE_NAMES[key]}`).join(', ');
  const rows = [];
  const row = (head, text, bad = '') => rows.push(`<div class="effect-head">${head}</div><div class="sheet-sub">${text}</div>${bad ? `<div class="sheet-sub neg">${bad}</div>` : ''}`);
  if (IN_CAP[b.type]) row('Inputs', list(b.in) || 'None', lacksInput(b) ? `Work is paused until someone fetches ${Object.keys(IN_CAP[b.type]).filter(k => (b.in?.[k] || 0) < 0.01).map(k => STORE_NAMES[k]).join(' and ')}.` : '');
  if (STORE_CAP[b.type]?.wood || STORE_CAP[b.type]?.fish) {
    settleStores();
    const full = STOCK_KEYS.filter(key => capIn(b, key) && roomIn(b, key) < 1).map(key => STORE_NAMES[key]);
    row(b.type === 'castle' ? 'Keep storage' : 'Contents', list(b.stock) || 'Empty', full.length ? `Full of ${full.join(' and ')}.` : '');
  }
  if (b.type === 'harbor') {
    if (sumGoods(b.out) >= 1) row('Bought, waiting to be carried home', list(b.out));
  } else if (OUT_CAP[b.type]) row(`Waiting for carrier: ${Math.floor(sumGoods(b.out))} of ${outCap(b)}`, list(b.out) || 'Nothing yet', pileFull(b) ? 'Full. Work is paused until someone fetches it.' : '');
  if (HOUSEKEEPERS[b.type]) row(`Pantry · ${keepersOf(b)} tending household`, list(b.pantry) || 'Empty', b.hungry > 5 ? 'The house has no food.' : b.cold ? 'The house is freezing. Nothing to burn for heat.' : '');
  if (HOUSEKEEPERS[b.type]) row('Shoes', shoeText(b));
  if (b.type === 'castle') row('Household', 'The keep\'s people eat and heat from the keep\'s own store. Carriers refill it from other stores.');
  if (MARKET_SIZE[b.type]) row('Market stock', list(b.shelf) || 'None yet. Market workers fetch from stores and producers.');
  if (HERD_CAP[b.type]) herdRows(b, row, list);
  return rows.length ? `<div class="house-folk">${rows.join('')}</div>` : '';
}
