// Invånarna: vardag, gångvägar, bygge, boende, glädje och grannskap.

// ===== Invånarnas vardag =====
// Den som har jobb går till arbetsplatsen, arbetar och bär varorna dit de behövs.
// Lediga går mellan sitt hem och värdshuset, handelsboden eller borgen.
// Lagertyper som räknas som samma slags ställe när folk bär varor: de går till närmaste av dem
const FRESH_STORES = ['smokehouse', 'saltcellar'];
const MAT_STORES = ['warehouse', 'bigwarehouse'];
// kind är figurens sort. Den som har to går ärenden dit, med eller utan börda. Varor bärs enligt js/rules/goods.js.
const VILLAGER_JOBS = {
  farm: { kind: 0 }, mill: { kind: 5 }, bakery: { kind: 3 }, bigbakery: { kind: 3 }, fishery: { kind: 0 }, orchard: { kind: 0 }, pasture: { kind: 0 },
  lumber: { kind: 6 }, quarry: { kind: 7 }, charcoal: { kind: 6 }, ironmine: { kind: 7 }, smithy: { kind: 4 },
  market: { kind: 3 }, bigmarket: { kind: 3 }, stable: { kind: 0 }, brewery: { kind: 3 },
  cowpasture: { kind: 0 }, tannery: { kind: 4 },
  church: { kind: 3, to: ['castle'] },
  cathedral: { kind: 3, to: ['castle'] },
  infirmary: { kind: 3, to: ['castle'] },
  firehouse: { kind: 4 },
  bathhouse: { kind: 3, to: ['castle'] },
  harbor: { kind: 1, to: ['castle'] },
  treasury: { kind: 3, to: ['castle'] },
  tavern: { kind: 3, carry: 'gold', to: ['castle'] },
  tower: { kind: 2, to: ['castle'] }, // vakten går sin runda
  lodge: { kind: 4, to: [MAT_STORES, 'castle'] }
};
const CARRY_COLORS = { wheat: '#facc15', flour: '#f8fafc', bread: '#d97706', wood: '#c99455', stone: '#94a3b8', gold: '#fbbf24',
  fish: '#38bdf8', apples: '#dc2626', meat: '#f87171', beer: '#b45309',
  charcoal: '#3f2a1d', iron: '#b45309', tools: '#94a3b8', weapons: '#e2e8f0', armor: '#64748b',
  hides: '#d9b98a', leather: '#8c5130'
};
let villagersState = null;
let jobTimer = 0;

function rebuildVillagers(s = state) {
  goodsTick++; // byggnader kan ha kommit till eller försvunnit
  if (s !== villagersState) {
    villagers = [];
    villagersState = s;
  }
  syncVillagers(s);
}

function villagerJobSlots(s, wf) {
  // Hushållen först, så att ingen svälter när folket är få
  const slots = wf.keepers.map(h => `home:${h.x},${h.y}`);
  const sites = buildSites(s);
  let proN = 0;
  let woodJobs = null;
  ensureJobOrder(s);
  for (const gid of s.jobOrder) {
    const group = JOB_GROUP_DEFS.find(g => g.id === gid);
    if (!group || !groupHasWork(s, group)) continue;
    for (const t of groupBuildings(s, group)) {
      const n = wf.staffed.get(`${t.x},${t.y}`) || 0;
      for (let i = 0; i < n; i++) {
        if (group.extra === 'sites' && sites.length) {
          const site = sites[proN++ % sites.length];
          slots.push(`build:${site.x},${site.y},pro`);
        } else if (group.extra === 'chop') {
          // Först planteras det som väntar på det, sedan fälls det som är markerat
          woodJobs ??= [
            ...plantSites(s).map(p => `plant:${p.x},${p.y}`),
            ...chopSites(s).map(c => `chop:${c.x},${c.y}`)
          ];
          if (woodJobs.length) slots.push(woodJobs[proN++ % woodJobs.length]);
          else slots.push(`${t.x},${t.y}`);
        } else slots.push(`${group.extra === 'carry' ? 'haul:' : group.id === 'team' ? 'team:' : ''}${t.x},${t.y}`);
      }
    }
    if (group.extra === 'chop') {
      for (const t of wf.building) {
        if (t.chop) slots.push(`chop:${t.x},${t.y}`);
      }
    }
    if (group.extra === 'sites') {
      for (const t of wf.building) {
        if (t.building?.build) slots.push(`build:${t.x},${t.y}`);
      }
    }
  }
  return slots;
}
function syncVillagers(s = state) {
  if (!s || !s.castle) { villagers = []; return; }
  const count = Math.max(0, s.pop - soldierCount(s));
  const wf = getWorkforce(s);
  const slots = villagerJobSlots(s, wf).slice(0, count);

  const colors = ['#38bdf8', '#fbbf24', '#f472b6', '#a78bfa', '#34d399'];
  for (const v of villagers.splice(count)) giveUpTrip(v);
  while (villagers.length < count) {
    const i = villagers.length;
    const ox = (Math.random() - 0.5) * 0.36, oy = (Math.random() - 0.5) * 0.36;
    villagers.push({
      gx: s.castle.x + 0.8 + ox, gy: s.castle.y + 0.8 + oy, ox, oy,
      job: null, mode: 'new', path: [], wait: Math.random() * 2, carry: null, facing: 1,
      speed: 0.65 + Math.random() * 0.25,
      color: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2
    });
  }

  const taken = slots.map(() => false);
  const next = villagers.map(() => null);
  for (let vi = 0; vi < villagers.length; vi++) {
    const job = villagers[vi].job;
    if (!job) continue;
    const i = slots.findIndex((id, j) => !taken[j] && id === job);
    if (i >= 0) {
      taken[i] = true;
      next[vi] = job;
    }
  }
  let si = 0;
  for (let vi = 0; vi < villagers.length; vi++) {
    if (next[vi]) continue;
    while (si < slots.length && taken[si]) si++;
    if (si >= slots.length) break;
    next[vi] = slots[si];
    taken[si] = true;
    si++;
  }
  for (let vi = 0; vi < villagers.length; vi++) {
    const v = villagers[vi];
    const job = next[vi];
    if (job !== v.job) giveUpTrip(v);
    if (job !== v.job) Object.assign(v, { job, mode: 'new', path: [], carry: null, rig: null, wait: Math.random() });
  }
}

// ---- Fri gång: vägen jämnas ut till raka sträckor i valfri vinkel, men vägar föredras starkt ----
const ROAD_COST = 0.3;
const WALK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Bilden vet var dörrar och arbetsplatser är, men bara på den ö som visas
const ownView = () => visit?.on ? null : window.View3D;
const roadAt = t => isPassage(t?.building?.type) && t.terrain !== 'water';
const blockedTerrain = t => !t || isDeep(t) || t.terrain === 'mountain' || t.terrain === 'ironhill';

// Är den raka linjen mellan rutornas mitt fri? Kollar även strax vid sidan så ingen glider genom ett hörn.
function lineClear(a, b, passable) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / 0.2));
  const sx = len ? -(b.y - a.y) / len * 0.18 : 0, sy = len ? (b.x - a.x) / len * 0.18 : 0;
  for (let i = 0; i <= n; i++) {
    const px = a.x + 0.5 + (b.x - a.x) * i / n, py = a.y + 0.5 + (b.y - a.y) * i / n;
    for (const k of [0, 1, -1]) {
      const t = state.tiles[Math.floor(py + sy * k)]?.[Math.floor(px + sx * k)];
      if (!t || !passable(t)) return false;
    }
  }
  return true;
}
// Gångkostnad längs linjen: längd gånger underlagets kostnad
function lineCost(a, b, costAt) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / 0.25));
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const t = state.tiles[Math.floor(a.y + 0.5 + (b.y - a.y) * f)]?.[Math.floor(a.x + 0.5 + (b.x - a.x) * f)];
    sum += costAt(t) * len / n;
  }
  return sum;
}
// pts[0] är där man står. Hoppar över mellanpunkter när en rak linje är fri och inte dyrare än rutvägen.
function smoothPath(pts, passable, costAt, maxLen = Infinity) {
  const out = [];
  let i = 0;
  while (i < pts.length - 1) {
    let pick = i + 1, orig = lineCost(pts[i], pts[i + 1], costAt);
    for (let j = i + 2; j < pts.length; j++) {
      if (Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y) > maxLen) break;
      orig += lineCost(pts[j - 1], pts[j], costAt);
      if (lineCost(pts[i], pts[j], costAt) <= orig + 1e-6 && lineClear(pts[i], pts[j], passable)) pick = j;
    }
    out.push(pts[pick]);
    i = pick;
  }
  return out;
}
// Invånarna tar porten eller går runt, men tar sig hellre igenom muren än blir instängda bakom den
const WALL_CLIMB = 40;
const wallAt = t => Boolean(t?.building && !t.building.build && isWallType(t.building.type));
const walkTileCost = t => !t ? 1 : wallAt(t) ? WALL_CLIMB : isWading(t) ? CONFIG.wadeSlow : roadAt(t) ? ROAD_COST : t.building ? 2 : t.terrain === 'forest' ? 1.6 : 1;

// Kortaste gångvägen runt djupt vatten och berg, helst längs vägar
function walkPath(from, to) {
  const start = state.tiles[from.y]?.[from.x];
  const goal = state.tiles[to.y]?.[to.x];
  if (!start || !goal) return null;
  if (start === goal) return [goal];
  const n = CONFIG.gridSize;
  const idx = t => t.y * n + t.x;
  const si = idx(start), gi = idx(goal);
  const gScore = new Float64Array(n * n);
  const came = new Int32Array(n * n);
  const closed = new Uint8Array(n * n);
  gScore.fill(1e12);
  came.fill(-1);
  gScore[si] = 0;
  const heap = [si];
  const fOf = i => {
    const x = i % n, y = (i - x) / n;
    return gScore[i] + Math.hypot(x - goal.x, y - goal.y) * ROAD_COST;
  };
  const bubbleUp = i => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fOf(heap[p]) <= fOf(heap[i])) break;
      const t = heap[p]; heap[p] = heap[i]; heap[i] = t;
      i = p;
    }
  };
  const bubbleDown = i => {
    for (;;) {
      let s = i, l = i * 2 + 1, r = l + 1;
      if (l < heap.length && fOf(heap[l]) < fOf(heap[s])) s = l;
      if (r < heap.length && fOf(heap[r]) < fOf(heap[s])) s = r;
      if (s === i) break;
      const t = heap[s]; heap[s] = heap[i]; heap[i] = t;
      i = s;
    }
  };
  while (heap.length) {
    const curI = heap[0];
    const last = heap.pop();
    if (heap.length) { heap[0] = last; bubbleDown(0); }
    if (closed[curI]) continue;
    closed[curI] = 1;
    if (curI === gi) {
      const path = [];
      for (let i = gi; i !== si; i = came[i]) {
        const x = i % n, y = (i - x) / n;
        path.unshift(state.tiles[y][x]);
      }
      return path.length ? path : [goal];
    }
    const cx = curI % n, cy = (curI - cx) / n;
    for (const [dx, dy] of WALK_DIRS) {
      const nb = state.tiles[cy + dy]?.[cx + dx];
      if (blockedTerrain(nb)) continue;
      if (dx && dy && (blockedTerrain(state.tiles[cy][cx + dx]) || blockedTerrain(state.tiles[cy + dy][cx]))) continue;
      // Ingen genar genom ett murhörn, och genom porten går man rakt
      if (dx && dy && (wallAt(state.tiles[cy][cx + dx]) || wallAt(state.tiles[cy + dy][cx]) || nb.building?.type === 'gate' || state.tiles[cy][cx].building?.type === 'gate')) continue;
      const step = walkTileCost(nb) * (dx && dy ? Math.SQRT2 : 1);
      const ni = idx(nb);
      const ng = gScore[curI] + step;
      if (ng >= gScore[ni]) continue;
      came[ni] = curI;
      gScore[ni] = ng;
      heap.push(ni);
      bubbleUp(heap.length - 1);
    }
  }
  return null;
}

function nearestBuilding(types, from) {
  for (const entry of types) {
    // En post kan vara en lista (till exempel liten och stor ladugård): då gäller närmaste av dem
    const kinds = Array.isArray(entry) ? entry : [entry];
    let best = null;
    for (const row of state.tiles) {
      for (const t of row) {
        if (!t.building || t.building.build || !kinds.includes(t.building.type)) continue;
        if (!best || Math.hypot(t.x - from.x, t.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y)) best = t;
      }
    }
    if (best) return best;
  }
  return state.tiles[state.castle.y][state.castle.x];
}

function walkTo(v, tile, mode) {
  const here = {
    x: Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gx))),
    y: Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gy)))
  };
  const rough = walkPath(here, tile);
  if (!rough) { v.wait = 3; v.mode = 'new'; return; }
  const path = smoothPath([state.tiles[here.y][here.x], ...rough], t => !blockedTerrain(t), walkTileCost);
  // Mitt på rutorna längs vägen, och framför huset när man är framme
  // Sista stoppet är framför dörren (eller på stigen från den) om byggnaden har en, annars i rutans sydöstra del
  const a = anchorOf(tile.x, tile.y);
  const door = ownView()?.doorSpot?.(a.x, a.y);
  // Utomhusjobb (gård, äppelplantage, fiskeläge, hage) har en egen arbetsplats som slumpas för varje tur,
  // helst en som ingen annan på samma ställe redan står på
  const at = state.tiles[a.y]?.[a.x]?.building;
  v.workAim = null;
  v.workKey = null;
  let spot = null;
  if (mode === 'toWork' && at && !at.build) {
    const key = `${a.x},${a.y}`;
    for (let i = 0; i < 8; i++) {
      const c = ownView()?.workSpot?.(a.x, a.y);
      if (!c) break;
      spot = c;
      if (!villagers.some(o => o !== v && o.workKey === key && Math.hypot(o.workX - c.x, o.workY - c.y) < 0.22)) break;
    }
    if (spot) Object.assign(v, { workAim: { x: spot.ax, y: spot.ay }, workKey: key, workX: spot.x, workY: spot.y });
  } else if (mode === 'toTree' || mode === 'toPlant' || mode === 'toSite') {
    // Skogshuggare, planterare och byggare ställer sig runt trädet, plantan eller bygget, vända mot det
    const m = /^(?:chop|plant|build):(\d+),(\d+)/.exec(v.job || '');
    const cx = (m ? +m[1] : tile.x) + 0.5, cy = (m ? +m[2] : tile.y) + 0.5;
    const key = `${cx},${cy}`;
    const r = mode === 'toTree' ? 0.36 : mode === 'toPlant' ? 0.26 : 0.5;
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      let sx = cx + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r;
      sx = Math.max(tile.x + 0.08, Math.min(tile.x + 0.92, sx));
      sy = Math.max(tile.y + 0.08, Math.min(tile.y + 0.92, sy));
      spot = { x: sx, y: sy, ax: cx, ay: cy };
      if (!villagers.some(o => o !== v && o.workKey === key && Math.hypot(o.workX - sx, o.workY - sy) < 0.22)) break;
    }
    Object.assign(v, { workAim: { x: cx, y: cy }, workKey: key, workX: spot.x, workY: spot.y });
  } else if (mode === 'toVisit' && at?.type === 'square' && !at.build) {
    // På torget ställer man sig någonstans på den fria ytan i mitten
    const ang = Math.random() * Math.PI * 2, r = 0.15 + Math.random() * 0.3;
    spot = { x: a.x + 1 + Math.cos(ang) * r, y: a.y + 1 + Math.sin(ang) * r };
  }
  v.path = path.map((t, i) => i === path.length - 1
    ? (spot ? { x: spot.x, y: spot.y }
      : door ? { x: door.x + v.ox * 0.4, y: door.y + v.oy * 0.4 } : { x: t.x + 0.8 + v.ox, y: t.y + 0.7 + v.oy })
    : { x: t.x + 0.5 + v.ox, y: t.y + 0.5 + v.oy });
  // Hem, på besök och med leverans går man in genom dörren och väntar inne, och det gör de som arbetar inomhus
  // (bageri, kvarn, krog, kyrka och så vidare). Utomhusarbetare står kvar och arbetar.
  // Den som drar en kärra stannar utanför.
  v.enterNext = Boolean(!spot && door && !v.rig && (mode === 'toHome' || mode === 'toVisit' || mode === 'deliver' || mode === 'toDrop'
    || (mode === 'toWork' && INDOOR_WORK.has(at?.type))));
  if (v.enterNext) v.path.push({ x: door.inX, y: door.inY });
  // Vagnen stannar en bit innan, så att hästen inte går in i väggen
  if (v.rig === 'wagon') {
    const end = v.path[v.path.length - 1], from = v.path[v.path.length - 2] || { x: v.gx, y: v.gy };
    const len = Math.hypot(end.x - from.x, end.y - from.y);
    const cut = len ? Math.min(0.55, len * 0.8) / len : 0;
    end.x += (from.x - end.x) * cut;
    end.y += (from.y - end.y) * cut;
  }
  v.mode = mode;
}

// Vad invånaren gör härnäst när hen är framme och har väntat klart
function nextErrand(v, inside = false) {
  if (v.job?.startsWith('haul:')) return nextHaulErrand(v, inside);
  if (v.job?.startsWith('team:')) return nextTeamErrand(v, inside);
  if (v.job?.startsWith('home:')) return nextHomeErrand(v, inside);
  if (v.job) {
    const [x, y] = v.job.split(',').map(Number);
    const work = state.tiles[y][x];
    const job = work.building && VILLAGER_JOBS[work.building.type];
    if (!job) { v.job = null; v.mode = 'new'; return; }
    v.kind = job.kind;
    if (continueTrip(v)) return;
    const fetch = planWorkFetch(v, work);
    if (fetch && startTrip(v, fetch)) return;
    if (v.mode === 'atWork' && job.to) {
      v.carry = job.carry || null;
      walkTo(v, nearestBuilding(job.to, work), 'deliver');
    } else if (inside && (v.mode === 'atWork' || v.mode === 'dropped')) {
      // Den som arbetar inomhus stannar inne
      v.mode = 'atWork';
      v.hidden = true;
      v.wait = 5;
    } else {
      v.carry = null;
      walkTo(v, work, 'toWork');
    }
    return;
  }
  v.kind = Math.floor(v.phase * 10) % 2 ? 1 : 4;
  v.carry = null;
  const here = { x: v.gx, y: v.gy };
  // Finns det ett torg går folk dit ungefär varannan gång
  const visits = Math.random() < 0.5 ? ['square', 'tavern', ['market', 'bigmarket'], 'castle'] : ['tavern', ['market', 'bigmarket'], 'castle'];
  if (v.mode === 'atHome') walkTo(v, nearestBuilding(visits, here), 'toVisit');
  else walkTo(v, nearestBuilding(['house', 'townhouse', 'manor', 'castle'], here), 'toHome');
}

const INDOOR_WORK = new Set(['bakery', 'bigbakery', 'mill', 'brewery', 'tavern', 'church', 'cathedral', 'infirmary', 'bathhouse', 'smithy', 'lodge']);
const ARRIVALS = { toPick: ['picked', 0.4], toDrop: ['dropped', 0.4], toWork: ['atWork', 5], deliver: ['delivered', 1], toHome: ['atHome', 6], toVisit: ['visiting', 4] };

function stepAlongPath(v, dt) {
  if (!v.path.length) {
    v.walking = false;
    return false;
  }
  v.walking = true;
  const target = v.path[0];
  const dx = target.x - v.gx, dy = target.y - v.gy;
  const dist = Math.hypot(dx, dy);
  const tile = state.tiles[Math.floor(v.gy)]?.[Math.floor(v.gx)];
  const road = roadAt(tile) ? tile.building : null;
  const step = v.speed * (isWading(tile) ? 1 / CONFIG.wadeSlow : road ? (road.level > 1 ? 2.2 : 1.6) : 1) * (isPro(v) ? 1.6 : 1) * rigSpeed(v) * shoeSpeed(v) * dt;
  if (Math.abs(dx - dy) > 0.05) v.facing = dx - dy < 0 ? -1 : 1;
  if (dist > step) {
    v.gx += dx / dist * step;
    v.gy += dy / dist * step;
    return true;
  }
  v.gx = target.x;
  v.gy = target.y;
  v.path.shift();
  v.walking = v.path.length > 0;
  return v.walking;
}

// En yrkesbyggare från bygghyttan: går fortare, bär dubbelt och bygger tre gånger så fort
const isPro = v => Boolean(v.job?.endsWith(',pro'));

function builderSite(v) {
  if (!v.job?.startsWith('build:')) return null;
  const [x, y] = v.job.slice(6).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.building?.build && !isRuin(t.building) ? t : null;
}

function buildWalkTarget(site) {
  if (site.terrain !== 'water') return site;
  return neighbors(site.x, site.y).find(nb => nb.terrain !== 'water') || site;
}

function atBuildSite(v, site) {
  const x = Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gx)));
  const y = Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gy)));
  if (x === site.x && y === site.y) return true;
  if (site.terrain !== 'water') return false;
  return neighbors(site.x, site.y).some(nb => nb.x === x && nb.y === y && nb.terrain !== 'water');
}

function nextBuilderErrand(v) {
  const site = builderSite(v);
  if (!site) {
    v.job = null;
    v.mode = 'new';
    v.carry = null;
    return;
  }
  const c = ensureBuild(site.building.build);
  v.kind = 4;
  if (c.delivered < c.trips) {
    if (v.mode === 'atStore') {
      v.carry = c.loads[c.delivered % Math.max(1, c.loads.length)] || 'wood';
      walkTo(v, buildWalkTarget(site), 'toSite');
      return;
    }
    v.carry = null;
    const src = c.src && state.tiles[c.src.y]?.[c.src.x];
    const store = src?.building && !src.building.build ? src : nearestStore(site.x, site.y);
    c.from = store.building?.type || 'castle';
    walkTo(v, store, 'toStore');
    return;
  }
  v.carry = null;
  v.kind = 7;
  if (atBuildSite(v, site)) {
    v.mode = 'atWork';
    v.path = [];
    v.walking = false;
    return;
  }
  walkTo(v, buildWalkTarget(site), 'toSite');
}

function onBuilderArrive(v, site) {
  const c = ensureBuild(site.building.build);
  if (v.mode === 'toStore') {
    v.mode = 'atStore';
    v.wait = 0.8;
    v.walking = false;
    v.kind = 4;
    return;
  }
  if (v.mode === 'toSite') {
    if (v.carry && c.delivered < c.trips) c.delivered = Math.min(c.trips, c.delivered + (isPro(v) ? 2 : 1));
    v.carry = null;
    v.walking = false;
    if (c.delivered < c.trips) {
      v.mode = 'new';
      v.wait = 0.4;
    } else {
      v.mode = 'atWork';
      v.kind = 7;
      v.wait = 0;
    }
  }
}

function updateBuilder(v, dt) {
  const site = builderSite(v);
  if (!site) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  const c = ensureBuild(site.building.build);
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toStore' || v.mode === 'toSite') {
    onBuilderArrive(v, site);
    return;
  }
  if (v.mode === 'atWork' && c.delivered >= c.trips) {
    c.workLeft = Math.max(0, c.workLeft - dt * (isPro(v) ? 3 : 1));
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) nextBuilderErrand(v);
}

function chopTile(v) {
  if (!v.job?.startsWith('chop:')) return null;
  const [x, y] = v.job.slice(5).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.chop ? t : null;
}

function updateChopper(v, dt) {
  const tile = chopTile(v);
  if (!tile) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  const c = tile.chop;
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toTree') {
    v.mode = 'atWork';
    v.kind = 6;
    v.walking = false;
    v.carry = null;
    return;
  }
  if (v.mode === 'toStore') {
    c.done = true;
    v.carry = null;
    v.job = null;
    v.mode = 'new';
    return;
  }
  if (v.mode === 'atWork') {
    c.workLeft = Math.max(0, c.workLeft - dt);
    v.kind = 6;
    v.walking = false;
    if (c.workLeft <= 0) {
      tile.terrain = 'grass';
      v.carry = 'wood';
      const mill = c.auto && state.tiles[c.millY]?.[c.millX];
      walkTo(v, mill?.building?.type === 'lumber' ? mill : nearestStore(tile.x, tile.y), 'toStore');
    }
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) {
    v.kind = 6;
    walkTo(v, tile, 'toTree');
  }
}

function plantTile(v) {
  if (!v.job?.startsWith('plant:')) return null;
  const [x, y] = v.job.slice(6).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.sprout && t.sprout.planted === false && !t.building ? t : null;
}

function updatePlanter(v, dt) {
  const tile = plantTile(v);
  if (!tile) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toPlant') {
    v.mode = 'atWork';
    v.kind = 5;
    v.walking = false;
    v.carry = null;
    return;
  }
  if (v.mode === 'atWork') {
    const sp = tile.sprout;
    sp.dig = Math.max(0, (sp.dig ?? CONFIG.lumberDigWork) - dt);
    v.kind = 5;
    v.walking = false;
    if (sp.dig <= 0) {
      sp.planted = true;
      v.job = null;
      v.mode = 'new';
      v.carry = null;
      v.wait = 0.4;
    }
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) {
    v.kind = 5;
    walkTo(v, tile, 'toPlant');
  }
}

function updateVillagers(dt) {
  if (dt <= 0) return;
  jobTimer += dt;
  goodsTick++;
  goodsClock += dt;
  settleStores();
  if (jobTimer >= 1) { jobTimer = 0; syncVillagers(); }
  for (const v of villagers) {
    if (updateDouser(v, dt)) continue; // släcker en brand
    // Den som tilldelas ett jobb utomhus kommer ut ur huset först
    if (v.hidden && /^(chop|plant|build):/.test(v.job || '')) v.hidden = false;
    if (v.job?.startsWith('chop:')) {
      updateChopper(v, dt);
      continue;
    }
    if (v.job?.startsWith('plant:')) {
      updatePlanter(v, dt);
      continue;
    }
    if (v.job?.startsWith('build:')) {
      updateBuilder(v, dt);
      continue;
    }
    if (v.path.length) {
      stepAlongPath(v, dt);
      if (!v.path.length) {
        const [mode, wait] = ARRIVALS[v.mode] || ['new', 1];
        v.mode = mode;
        v.wait = wait + Math.random() * (v.trip ? 0.6 : 2);
        if (mode === 'delivered') v.carry = null;
        // Framme vid dörren: in i huset och väntar där (syns inte)
        v.hidden = Boolean(v.enterNext);
        v.enterNext = false;
      }
      continue;
    }
    v.wait -= dt;
    if (v.wait <= 0) {
      const inside = v.hidden;
      v.hidden = false; // kommer ut genom dörren och går vidare
      nextErrand(v, inside);
    }
  }
  if (!state) return;
  for (const t of buildSites()) {
    const c = ensureBuild(t.building.build);
    if (c.delivered >= c.trips && c.workLeft <= 0) finishBuilding(t);
  }
  for (const t of chopSites()) {
    if (t.chop?.done) finishChop(t); // ett fällt träd kan fylla traven och avmarkera de andra
  }
  updateSprouts(dt);
}

function getPopCapacity(s = state) {
  let cap = 0;
  for (let y = 0; y < CONFIG.gridSize; y++) {
    for (let x = 0; x < CONFIG.gridSize; x++) {
      const b = s.tiles[y][x].building;
      if (b && !b.build) {
        const def = BUILD_DEFS[b.type];
        cap += (def.popCap || 0) * b.level;
      }
    }
  }
  return Math.max(4, cap);
}

// === BOENDE START: HELPERS ===
// Varje färdigt bostadshus har en lista över sina boende (b.folk) och sin egen glädje (b.joy).
// s.pop är alltid summan av listorna, s.happiness och s.health är viktade medelvärden för menyn.
function homeListOf(s = state) {
  const homes = [];
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build || !HOME_TYPES[b.type]) continue;
      homes.push({ x: t.x, y: t.y, b, cap: (BUILD_DEFS[b.type].popCap || 0) * b.level });
    }
  }
  return homes;
}
// Glädjen över grundnivån växer med avtagande effekt mot happyCap. Det som sänker glädjen räknas fullt ut.
function joyGain(sum) {
  const B = CONFIG.balance;
  const linear = B.happyScale * sum;
  return linear > 0 ? B.happyCap * (1 - Math.exp(-linear / B.happyCap)) : linear;
}
function baseJoyOf(type) {
  return CONFIG.balance.baseJoy[type] ?? 55;
}
function newResident() {
  const c = CONFIG.balance.constitution;
  return { hp: CONFIG.balance.newcomerHealth, con: Math.round((Math.random() * 2 - 1) * c * 10) / 10 };
}
function joyOf(s, b) {
  if (b.joy == null) b.joy = s.happiness ?? baseJoyOf(b.type);
  return b.joy;
}
// Bostaden med ledig plats och högst glädje (eller först med plats om before är satt)
function bestHomeWithRoom(s, homes = homeListOf(s)) {
  let best = null, bestJoy = -1;
  for (const h of homes) {
    if (!h.b.folk) h.b.folk = [];
    if (h.b.folk.length >= h.cap) continue;
    const j = joyOf(s, h.b);
    if (j > bestJoy) { best = h; bestJoy = j; }
  }
  return best;
}
function syncPop(s = state, homes = homeListOf(s)) {
  if (!homes.length) return;
  let n = 0, hp = 0, joy = 0;
  for (const h of homes) {
    const f = h.b.folk || (h.b.folk = []);
    n += f.length;
    for (const r of f) hp += r.hp;
    joy += joyOf(s, h.b) * f.length;
  }
  s.pop = n;
  if (n > 0) {
    s.health = hp / n;
    s.happiness = Math.round(joy / n * 10) / 10;
  }
}
function trimUnits(s = state) {
  while ((s.units || []).length && soldierCount(s) > s.pop) s.units.pop();
}
// Ny invånare flyttar in. Utan angivet hem blir det bostaden med plats och högst glädje.
function addResident(s = state, home = null) {
  const homes = homeListOf(s);
  let h = home ? homes.find(x => x.b === home.b || (x.x === home.x && x.y === home.y)) : null;
  if (h && (h.b.folk || []).length >= h.cap) h = null;
  if (!h) h = bestHomeWithRoom(s, homes);
  if (!h) return null;
  (h.b.folk || (h.b.folk = [])).push(newResident());
  syncPop(s, homes);
  return h;
}
// En invånare försvinner: ur angivet hem, annars slumpvis bland alla
function removeResident(s = state, home = null) {
  const homes = homeListOf(s).filter(h => (h.b.folk || []).length > 0);
  let pool = home ? homes.filter(h => h.b === home.b) : [];
  if (!pool.length) pool = homes;
  if (!pool.length) return false;
  const total = pool.reduce((n, h) => n + h.b.folk.length, 0);
  let pick = Math.floor(Math.random() * total);
  for (const h of pool) {
    if (pick < h.b.folk.length) { h.b.folk.splice(pick, 1); break; }
    pick -= h.b.folk.length;
  }
  syncPop(s);
  return true;
}
// Fördelar saknade invånare på bostäderna och tar bort överskott. Gamla sparfiler har bara s.pop.
function recalcPop(s = state) {
  if (!s.castle) return;
  const homes = homeListOf(s);
  if (!homes.length) {
    const cap = getPopCapacity(s);
    if (s.pop > cap) s.pop = cap;
    return;
  }
  let have = 0;
  for (const h of homes) {
    if (!h.b.folk) h.b.folk = [];
    have += h.b.folk.length;
  }
  // Först den som inte får plats: boende utöver bostadens kapacitet flyttar till ett hem med plats
  for (const h of homes) {
    while (h.b.folk.length > h.cap) {
      const r = h.b.folk.pop();
      const to = bestHomeWithRoom(s, homes.filter(x => x !== h));
      if (to) to.b.folk.push(r);
    }
  }
  have = homes.reduce((n, h) => n + h.b.folk.length, 0);
  // s.pop ensam (nytt rike eller gammal fil) fylls på: hälsa från sparad hälsa, glädje från sparad glädje
  const want = Math.min(Math.max(0, s.pop || 0), getPopCapacity(s));
  while (have < want) {
    const h = bestHomeWithRoom(s, homes);
    if (!h) break;
    h.b.folk.push({ hp: s.health ?? CONFIG.balance.newcomerHealth, con: newResident().con });
    have++;
  }
  syncPop(s, homes);
}
// === BOENDE END: HELPERS ===

function soilGrade(tile) {
  return tile && tile.terrain !== 'water' ? (tile.soil ?? 1) : 0;
}
function soilBonus(tile) {
  return [0, 2, 4][soilGrade(tile)] || 0;
}
function soilName(tile) {
  return ['Poor soil', 'Average soil', 'Fertile soil'][soilGrade(tile)] || 'Soil';
}

function neighbors(x, y) {
  const out = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < CONFIG.gridSize && ny < CONFIG.gridSize) {
      out.push(state.tiles[ny][nx]);
    }
  }
  return out;
}
function auraRangeOf(b) {
  const type = b?.type || b;
  const lvl = b?.level || 1;
  const base = BUILD_DEFS[type]?.auraRange;
  if (!base) return 0;
  return base + (lvl - 1) * 0.4;
}
function inAuraOf(tx, ty, tType, tRot, ax, ay, auraB) {
  const range = auraRangeOf(auraB);
  if (!range) return false;
  for (const [hx, hy] of footprint(tx, ty, tType, tRot || 0)) {
    for (const [cx, cy] of footprint(ax, ay, auraB.type, auraB.rot || 0)) {
      if (Math.hypot(hx - cx, hy - cy) <= range) return true;
    }
  }
  return false;
}
function listWells(s) {
  const wells = [];
  for (const row of s.tiles) {
    for (const t of row) {
      if (t.building?.type === 'well' && !t.building.build) wells.push(t);
    }
  }
  return wells;
}
function wellsCovering(wells, x, y, type = 'farm', rot = 0) {
  let n = 0;
  for (const w of wells) {
    if (inAuraOf(x, y, type, rot, w.x, w.y, w.building)) n++;
  }
  return n;
}
function auraHomeStats(s, x, y, b) {
  let reached = 0, all = 0;
  for (const row of s.tiles) {
    for (const t of row) {
      const tb = t.building;
      if (!tb || tb.build || !HOME_TYPES[tb.type]) continue;
      all++;
      if (inAuraOf(t.x, t.y, tb.type, tb.rot, x, y, b)) reached++;
    }
  }
  return { reached, all };
}
function auraFarmCount(s, x, y, b) {
  let n = 0;
  for (const row of s.tiles) {
    for (const t of row) {
      const tb = t.building;
      if (!tb || tb.build || tb.type !== 'farm') continue;
      if (inAuraOf(t.x, t.y, 'farm', 0, x, y, b)) n++;
    }
  }
  return n;
}
function serviceAuraDeltas(s, wf) {
  const sources = Object.fromEntries(Object.keys(HAPPY_AURA).map(type => [type, []]));
  const homes = [];
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      if (HOME_TYPES[b.type]) {
        homes.push({ x: t.x, y: t.y, b, cap: (BUILD_DEFS[b.type].popCap || 0) * b.level });
      }
      if (HAPPY_AURA[b.type] == null) continue;
      const scale = JOBS[b.type] ? jobScale(wf, t.x, t.y, b) : 1;
      if (JOBS[b.type] && scale <= 0) continue;
      const lvlMult = 1 + (b.level - 1) * 0.45;
      sources[b.type].push({ x: t.x, y: t.y, b, strength: HAPPY_AURA[b.type] * lvlMult * scale });
    }
  }
  let happy = 0;
  const perHome = [];
  const totalCap = homes.reduce((n, h) => n + h.cap, 0);
  // Varje bostad inom räckvidd av en bemannad glädjebyggnad får hela dess bonus, utan utspädning.
  // Bara den starkaste byggnaden av varje typ räknas per bostad, så ingen dubbelbonus.
  if (totalCap) {
    for (const home of homes) {
      const share = home.cap / totalCap;
      let local = 0;
      const parts = {};
      for (const type of Object.keys(sources)) {
        let best = 0;
        for (const src of sources[type]) {
          if (Math.abs(src.strength) > Math.abs(best) && inAuraOf(home.x, home.y, home.b.type, home.b.rot, src.x, src.y, src.b)) best = src.strength;
        }
        local += best;
        if (best) parts[type] = best;
      }
      happy += local * share;
      perHome.push({ x: home.x, y: home.y, b: home.b, happy: local, health: 0, parts });
    }
  }
  // Brunnar: varje bostad får hälsa av den bästa brunnen inom räckhåll (inte av alla)
  let health = 0;
  const wells = listWells(s);
  if (totalCap && wells.length) {
    for (const home of homes) {
      let best = 0;
      for (const w of wells) {
        const lvlMult = 1 + (w.building.level - 1) * 0.45;
        if (CONFIG.balance.wellHealth * lvlMult > best && inAuraOf(home.x, home.y, home.b.type, home.b.rot, w.x, w.y, w.building)) best = CONFIG.balance.wellHealth * lvlMult;
      }
      health += best * home.cap / totalCap;
      const ph = perHome.find(p => p.b === home.b);
      if (ph) ph.health = best;
    }
  }
  // happy och health är kapacitetsviktade medel (som förr). perHome har varje bostads egna bidrag.
  return { happy, health, perHome };
}

function getAdjacencyBonusText(buildId, x, y) {
  const adj = neighbors(x, y);
  const notes = [];
  if (buildId === 'farm') {
    let mills = 0, water = 0;
    for (const nb of adj) {
      if (nb.building && !nb.building.build && nb.building.type === 'mill') mills++;
      if (nb.terrain === 'water' && !nb.moat) water++;
    }
    if (mills > 0) notes.push(`+${mills * PROD.farm.millBonus} wheat next to windmill`);
    if (water > 0) notes.push(`+${water * PROD.farm.waterBonus} wheat next to water`);
    const wellN = state ? wellsCovering(listWells(state), x, y) : 0;
    if (wellN > 0) notes.push(`+${wellN * PROD.farm.wellBonus} wheat from ${wellN} ${wellN === 1 ? 'well' : 'wells'}`);
    const soil = soilBonus(state.tiles[y][x]);
    if (soil > 0) notes.push(`+${soil} wheat on ${soilName(state.tiles[y][x]).toLowerCase()}`);
    else notes.push(soilName(state.tiles[y][x]));
  } else if (buildId === 'mill') {
    let farms = 0;
    for (const nb of adj) {
      if (nb.building && !nb.building.build && nb.building.type === 'farm') farms++;
    }
    if (farms > 0) notes.push(`Boosts ${farms} ${farms === 1 ? 'wheat field' : 'wheat fields'}`);
  // === KRONA-STAD START: ADJACENCY ===
  } else if (buildId === 'harbor') {
    const cells = footprint(x, y, 'harbor', pendingBuildRot);
    const water = cells.some(([cx, cy]) => neighbors(cx, cy).some(isOpenWater));
    const sand = cells.some(([cx, cy]) => state.tiles[cy]?.[cx]?.terrain === 'sand')
      || cells.some(([cx, cy]) => neighbors(cx, cy).some(nb => nb.terrain === 'sand'));
    if (water) notes.push('Next to water');
    if (sand) notes.push('Beachfront: easy loading');
  // === KRONA-STAD END: ADJACENCY ===
  } else if (isWallType(buildId)) {
    let walls = 0;
    for (const nb of adj) if (nb.building && (isWallType(nb.building.type) || nb.building.type === 'gate' || nb.building.type === 'tower' || nb.building.type === 'castle')) walls++;
    if (walls > 0) notes.push(`Links with ${walls} wall/tower`);
  } else if (buildId === 'gate') {
    const walls = adj.filter(nb => nb.building && (isWallType(nb.building.type) || nb.building.type === 'tower')).length;
    const roads = adj.filter(nb => nb.building?.type === 'road').length;
    if (walls) notes.push(`Connects to ${walls} wall/tower`);
    if (roads) notes.push(`Connects to ${roads} ${roads === 1 ? 'road' : 'roads'}`);
  } else if (buildId === 'road') {
    let roads = 0;
    for (const nb of adj) if (nb.building && (isPassage(nb.building.type) || nb.building.type === 'castle')) roads++;
    if (roads > 0) notes.push(`Connects to ${roads} road/gate`);
  } else if (buildId === 'ironmine') {
    notes.push(hasTerrainNeighbor(x, y, 'ironhill') ? 'Next to iron hill' : 'Must be next to an iron hill');
  } else if (buildId === 'lumber') {
    notes.push(hasTerrainInRange(x, y, 'forest') ? `Forest within ${CONFIG.lumberRange} tiles` : `Needs forest within ${CONFIG.lumberRange} tiles`);
  }

  const text = notes.length > 0 ? `Effect & bonus: ${notes.join(' · ')}` : BUILD_DEFS[buildId].shortDesc;
  return JOBS[buildId] && getWorkforce().free < JOBS[buildId] ? `Note: too few idle villagers, build housing. ${text}` : text;
}
