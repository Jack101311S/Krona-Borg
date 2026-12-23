// Teamster, släpkärror, hästar och stall: den som flyttar varor mellan lager, marknader och hamn.

/* ============================================================================
   Bärarna tömmer producenternas travar. Teamstern tar vid därefter:
   - fyller marknader som börjar bli tomma
   - bär det spelaren beställt till hamnen, och det som köpts därifrån hem till ett lager
   - jämnar ut mellan lager, och flyttar färsk mat till rökbod och saltkällare
   Utrustningen (b.gear) är 0 till fots, 1 släpkärra och 2 häst och vagn. Hästarna (b.herd.horse) föds upp i stallet
   och leds till Teamstern. De äter vete och äpplen ur b.in, både i stallet och hos Teamstern.
   ============================================================================ */
// BALANS: vad varje steg kostar, hur mycket det tar per tur och hur fort det går
const GEAR = [
  { name: 'Till fots', load: CARRY_LOAD },
  { name: 'Släpkärror', load: 30, cost: { gold: 10, wood: 15 } },
  { name: 'Hästar och vagnar', load: 60, cost: { gold: 25, wood: 20, iron: 5 } }
];
const WAGON_SPEED = 1.6;
const HERD_CAP = { stable: 4, teamster: 2 };   // så många hästar ryms per byggnad
const HORSE_PAIR = 2;                          // ett nytt stall har ett par, och paret stannar där
const FOAL_DAYS = 8;                           // ett föl per årstid om hästarna får både vete och äpplen
const HORSE_FEED = { wheat: 0.8, apples: 0.4 }; // per häst och dag före OUTPUT
const HORSE_CRIB = { wheat: 3, apples: 2 };    // foder per hästplats som hämtas hem i förväg
const LEVEL_GAP = 0.25;                        // så olika fulla får två lager vara innan Teamstern börjar jämna ut
const evening = new WeakMap();                 // lager -> varor som håller på att jämnas ut dit, tills det är jämnt

const herdOf = b => (b.herd = b.herd || { horse: b.type === 'stable' ? HORSE_PAIR : 0 });
const horsesIn = b => b.herd?.horse || 0;
const hasFeed = b => (b.in?.wheat || 0) > 0.01 || (b.in?.apples || 0) > 0.01;
const feedCaps = b => {
  const places = b.type === 'stable' || horsesIn(b) ? HERD_CAP[b.type] : 0;
  const caps = places ? { wheat: HORSE_CRIB.wheat * places, apples: HORSE_CRIB.apples * places } : {};
  if (places && b.type === 'teamster') caps.leather = HARNESS_LEATHER;
  return caps;
};
const rigSpeed = v => v.rig === 'wagon' ? (v.harness ? HARNESS_SPEED : WAGON_SPEED) : 1;

// ---------- Hästarna ----------
// Vad hästarna äter per dag före OUTPUT. Finns bara det ena fodret äter de mer av det.
function herdEats(b) {
  const n = horsesIn(b);
  const has = key => (b.in?.[key] || 0) > 0.01;
  const all = (HORSE_FEED.wheat + HORSE_FEED.apples) * n;
  if (has('wheat') && has('apples')) return { wheat: HORSE_FEED.wheat * n, apples: HORSE_FEED.apples * n };
  return { wheat: has('wheat') ? all : 0, apples: has('apples') ? all : 0 };
}
function feedHerds(dt) {
  const days = dt / CONFIG.daySeconds;
  for (const { t, b } of goodsPlaces().herds) {
    if (!stillThere({ t, b })) continue;
    const herd = herdOf(b), box = inOf(b);
    const eats = herdEats(b);
    // Föl kommer när paret får båda fodren och någon sköter stallet
    if (b.type === 'stable' && eats.wheat && eats.apples && herd.horse >= HORSE_PAIR && herd.horse < HERD_CAP.stable
      && villagers.some(v => v.job === `${t.x},${t.y}`)) {
      b.foal = (b.foal || 0) + days / FOAL_DAYS;
      if (b.foal >= 1) {
        b.foal = 0;
        herd.horse++;
        if (!simQuiet) spawnFloatingText(t.x, t.y, 'En ny häst', '#fde68a');
      }
    }
    for (const key of Object.keys(eats)) box[key] = Math.max(0, (box[key] || 0) - eats[key] * OUTPUT * days);
  }
  trimOrders();
}
// Hästar utan hem (rivet stall, avbruten resa) går till närmaste ställe med plats
function homeHorses(n, at, s = state, except = null) {
  const near = p => gapTo(at, p.t);
  for (const p of [...goodsPlaces(s).herds].sort((a, b) => near(a) - near(b))) {
    if (!stillThere(p) || p.b === except || (p.b.type === 'teamster' && (p.b.gear || 0) < 2)) continue;
    const got = Math.min(n, HERD_CAP[p.b.type] - herdOf(p.b).horse);
    if (got > 0) { p.b.herd.horse += got; n -= got; }
  }
}
function planHorse(v, work) {
  const b = work.building;
  if ((b.gear || 0) < 2 || herdOf(b).horse + onItsWay(work, 'herd', 'horse') >= HERD_CAP.teamster) return null;
  let best = null, dist = Infinity;
  for (const p of goodsPlaces().herds) {
    if (p.b.type !== 'stable' || !stillThere(p) || !reachable(v, p.t)) continue;
    if (herdOf(p.b).horse - promised(p.t, 'horse', 'herd') <= HORSE_PAIR) continue;
    const d = gapTo(work, p.t);
    if (d < dist) { dist = d; best = { from: p.t, src: 'herd', to: work, dst: 'herd', want: { horse: 1 } }; }
  }
  return best;
}

// ---------- Hamnen ----------
function portNeeds() {
  const left = { ...harborOrder() };
  eachTrip((trip, load) => {
    if (trip.dst === 'port') for (const [key, n] of Object.entries(load || trip.want)) left[key] = (left[key] || 0) - n;
  });
  return left;
}
// En beställning som inte längre går att fylla krymper, så att den inte tar plats i hamnen
function trimOrders() {
  const order = harborOrder();
  if (!sumGoods(order)) return;
  const waiting = portNeeds();
  for (const key of Object.keys(order)) {
    const short = waiting[key] - Math.floor(state[key] || 0);
    if (short > 0) order[key] = Math.max(0, order[key] - short);
    if (order[key] <= 0) delete order[key];
  }
}
// Hamnens eget folk bär för hand
function planPortLoad(v, work) {
  for (const [key, n] of Object.entries(portNeeds())) {
    if (n < 1) continue;
    const src = sourceOf(v, key, work);
    if (src) return { from: src.from, src: src.src, to: work, dst: 'port', want: { [key]: Math.min(CARRY_LOAD, n, src.have) } };
  }
  return null;
}

// ---------- Teamsterns turer ----------
function rigFor(v, b) {
  const gear = b.gear || 0;
  if (!gear) return null;
  const out = villagers.filter(o => o !== v && o.job === v.job && o.rig === 'wagon').length;
  return gear > 1 && horsesIn(b) > out && hasFeed(b) ? 'wagon' : 'cart';
}
const rigLoad = rig => GEAR[rig === 'wagon' ? 2 : rig === 'cart' ? 1 : 0].load;

// Samlar allt som behöver flyttas, lägger ihop det som ska samma väg och väljer den tur som gör mest nytta per steg
function planTeam(v, size) {
  const { stores, markets, harbors } = goodsPlaces();
  const ok = p => stillThere(p) && reachable(v, p.t);
  const coming = {}, going = {};
  const note = (sum, t, goods) => { for (const [key, n] of Object.entries(goods)) { const id = `${t.x},${t.y},${key}`; sum[id] = (sum[id] || 0) + n; } };
  eachTrip((trip, load) => {
    note(coming, trip.to, load || trip.want);
    if (!load) note(going, trip.from, trip.want);
  });
  const id = (p, key) => `${p.t.x},${p.t.y},${key}`;
  const from = stores.filter(ok);
  const lying = (p, key) => Math.floor((p.b.stock?.[key] || 0) - castleShare(p.b, key) - (going[id(p, key)] || 0));
  const room = (p, key) => Math.floor(roomIn(p.b, key) - (coming[id(p, key)] || 0));

  const tours = new Map();
  const add = (a, src, b, dst, key, n, worth) => {
    n = Math.floor(n);
    if (n < 1) return;
    const k = `${src}${a.t.x},${a.t.y}>${b.t.x},${b.t.y}`;
    if (!tours.has(k)) tours.set(k, { a, src, b, dst, goods: [] });
    tours.get(k).goods.push({ key, n, worth });
  };
  // Marknader som är mindre än halvfulla
  for (const m of markets.filter(ok)) {
    for (const [key, cap] of Object.entries(marketCaps(m.b))) {
      const have = (m.b.shelf?.[key] || 0) + (coming[id(m, key)] || 0);
      if (have >= cap / 2) continue;
      const spare = Math.floor((state[key] || 0) - (HOME_RESERVE[key] || 0));
      for (const p of from) add(p, 'store', m, 'shelf', key, Math.min(cap - have, spare, lying(p, key)), 1.6 - have / cap);
    }
  }
  // Hamnen: det beställda dit, det köpta hem
  const orders = harbors.length ? portNeeds() : {};
  for (const h of harbors.filter(ok)) {
    for (const [key, n] of Object.entries(orders)) for (const p of from) add(p, 'store', h, 'port', key, Math.min(n, lying(p, key)), 1.5);
    for (const [key, n] of Object.entries(h.b.out || {})) {
      for (const p of from) add(h, 'out', p, 'store', key, Math.min(n - (going[id(h, key)] || 0), room(p, key)), 1.3);
    }
  }
  // Mellan lager. Utan minnet av vad som är påbörjat stannar det vid LEVEL_GAP, och ett lager kan bli stående nästan tomt.
  const uneven = new Map(from.map(q => [q.b, new Set()]));
  for (const key of STOCK_KEYS) {
    for (const p of from) {
      const cap = capIn(p.b, key), have = lying(p, key);
      if (!cap || have < 5) continue;
      for (const q of from) {
        const capTo = capIn(q.b, key);
        if (q === p || !capTo || (keepsFresh(p.b, key) && !keepsFresh(q.b, key))) continue;
        if (!keepsFresh(p.b, key) && keepsFresh(q.b, key)) {
          const keep = p.b.type === 'castle' ? CASTLE_KEEP[key] || 0 : 0;
          const n = Math.min(have - keep, room(q, key));
          if (n >= 4) add(p, 'store', q, 'store', key, n, 1.2);
          continue;
        }
        const there = capTo - room(q, key);
        const gap = have / cap - there / capTo;
        const n = (have * capTo - there * cap) / (cap + capTo); // så mycket att de blir lika fulla
        if (n < 5 || (gap <= LEVEL_GAP && !evening.get(q.b)?.has(key))) continue;
        add(p, 'store', q, 'store', key, n, gap);
        uneven.get(q.b).add(key);
      }
    }
  }
  for (const [b, keys] of uneven) evening.set(b, keys);
  let best = null, bestScore = 0;
  for (const { a, src, b, dst, goods } of tours.values()) {
    goods.sort((x, y) => y.worth - x.worth);
    let free = size, value = 0;
    const want = {};
    for (const { key, n, worth } of goods) {
      const got = Math.min(free, n);
      if (got < 1) break;
      want[key] = got;
      free -= got;
      value += got * worth;
    }
    if (size - free < 3) continue;
    const score = value / (8 + gapTo(v, a.t) + gapTo(a.t, b.t));
    if (score > bestScore) { bestScore = score; best = { from: a.t, src, to: b.t, dst, want }; }
  }
  return best;
}
function nextTeamErrand(v, inside) {
  if (continueTrip(v)) {
    if (v.load?.horse) v.rig = 'lead';
    return;
  }
  v.kind = 4;
  v.rig = null;
  const [x, y] = v.job.slice(5).split(',').map(Number);
  const work = state.tiles[y][x], b = work.building;
  if (b?.type !== 'teamster') { v.job = null; v.mode = 'new'; return; }
  const horse = planHorse(v, work);
  if (horse && startTrip(v, horse)) return;
  v.rig = rigFor(v, b);
  v.harness = hasHarness(b);
  const trip = planFetch(v, work, 'in', feedCaps(b), 0.5) || planTeam(v, rigLoad(v.rig));
  if (trip && startTrip(v, trip)) return;
  v.rig = null;
  waitAt(v, work, inside);
}

// ---------- Köpa kärror och hästar ----------
function buyGear(x, y) {
  const b = state.tiles[y]?.[x]?.building;
  const next = b?.type === 'teamster' && !b.build && GEAR[(b.gear || 0) + 1];
  if (!next) return false;
  if (!canAfford(next.cost)) {
    if (!simQuiet) showToast('För lite resurser');
    return false;
  }
  payCost(next.cost, { x, y });
  b.gear = (b.gear || 0) + 1;
  if (simQuiet) return true;
  spawnBurst(x, y, '#fbbf24', 14);
  spawnFloatingText(x, y, next.name, '#fde047');
  sound.build();
  saveGame(true);
  updateUI();
  openTileSheet(x, y);
  return true;
}

// ---------- Texter ----------
function teamsterText(b) {
  const gear = GEAR[b.gear || 0];
  return `Flyttar varor mellan lager, marknader och hamn · ${gear.name}, ${gear.load} varor per tur`;
}
function stableText(b, staff) {
  const n = b.herd ? horsesIn(b) : HORSE_PAIR;
  const next = n >= HERD_CAP.stable ? 'Fullt i stallet' : !staff ? 'Inga föl utan stallknekt' : `Nästa häst: ${Math.floor((b.foal || 0) * 100)} %`;
  return `${n} av ${HERD_CAP.stable} hästar · ${next}`;
}
function herdRows(b, row, list) {
  if (b.type === 'teamster') {
    if ((b.gear || 0) < 2) return;
    const n = horsesIn(b);
    row(`Hästar: ${n} av ${HERD_CAP.teamster}`, n ? '' : 'Väntar på en häst från stallet. Tills dess används släpkärrorna.', n && !hasFeed(b) ? 'Hästarna är hungriga och orkar inte dra.' : '');
    const { leather, ...feed } = b.in || {};
    if (n) row('Foder', list(feed) || 'Slut');
    if (n) row('Seldon', hasHarness(b) ? 'Seldon av läder. Vagnarna går fortare.' : 'Inga än. Med läder från ett garveri går vagnarna fortare.');
    return;
  }
  const missing = Object.keys(HORSE_FEED).filter(key => (b.in?.[key] || 0) < 0.01).map(key => STORE_NAMES[key]);
  row('Foder', list(b.in) || 'Slut', missing.length ? `Det saknas ${missing.join(' och ')}. Utan båda sorterna blir det inga föl.` : '');
}
function gearHtml(x, y) {
  const b = state.tiles[y][x].building;
  const next = GEAR[(b.gear || 0) + 1];
  if (!next) return '';
  const what = b.gear ? `Hästen drar ${next.load} varor per tur och går fortare. Kräver ett stall som kan föda upp hästar.` : `En släpkärra tar ${next.load} varor per tur i stället för ${GEAR[0].load}.`;
  return `<div class="sheet-sub">${what}</div>
    <div class="action-row"><button type="button" class="act-btn primary" data-gear="${x},${y}" ${canAfford(next.cost) ? '' : 'disabled'}>${next.name} ${formatCostTags(next.cost)}</button></div>`;
}
