// Speltillståndet (state), kartgeneratorn och nytt spel.

/* ============================================================================
   SPELTILLSTÅND, PLACERINGS-SPÖKE & KARTGENERATOR
   ============================================================================ */

let state = null;
let selectedBuildId = null;
let pendingBuildTile = null; // { x, y } för ghost-förhandsvisning & bekräftelse
let pendingBuildRot = 0; // 0–3, 90° per steg, R vrider
let buildTurned = false; // spelaren har vridit själv, då vänder sig huset inte mot vägen
let selectedInspectTile = null; // { x, y } för senast valda/inspekterade ruta
let activeCategory = 'town';
let activeSheet = null;
let joyView = false; // glädjevyn: bostäderna färgas från mörkrött till mörkgrönt
let villagers = [];
let arrows = [];
let particles = [];
let floatingTexts = [];
let animTime = 0;
let figureTime = 0; // figurernas klocka, står stilla vid paus

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function valueNoise2(rng, cells) {
  const grid = [];
  for (let y = 0; y <= cells; y++) {
    grid[y] = [];
    for (let x = 0; x <= cells; x++) grid[y][x] = rng();
  }
  return (u, v) => {
    const x = Math.max(0, Math.min(cells - 0.0001, u * cells));
    const y = Math.max(0, Math.min(cells - 0.0001, v * cells));
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = grid[y0][x0], b = grid[y0][x0 + 1];
    const c = grid[y0 + 1][x0], d = grid[y0 + 1][x0 + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function fbmNoise2(rng, octaves, baseCells) {
  const layers = [];
  let cells = baseCells, amp = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    layers.push({ n: valueNoise2(rng, Math.max(2, Math.round(cells))), amp });
    norm += amp;
    amp *= 0.52;
    cells *= 2.05;
  }
  return (u, v) => {
    let t = 0;
    for (const l of layers) t += l.n(u, v) * l.amp;
    return t / norm;
  };
}

const MAP_DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MAP_DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function mapFlood(sx, sy, ok, dirs, limit) {
  const seen = new Set();
  if (!ok(sx, sy)) return seen;
  const q = [[sx, sy]];
  seen.add(sx + ',' + sy);
  for (let i = 0; i < q.length; i++) {
    if (limit && seen.size > limit) return seen;
    const [x, y] = q[i];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || !ok(nx, ny)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

function mapDistField(n, at, starts, pass) {
  const dist = Array.from({ length: n }, () => Array(n).fill(999));
  const q = [];
  for (const [x, y] of starts) {
    dist[y][x] = 0;
    q.push([x, y]);
  }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of MAP_DIRS4) {
      const nx = x + dx, ny = y + dy;
      if (!at(nx, ny) || dist[ny][nx] <= dist[y][x] + 1) continue;
      if (pass && !pass(nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  return dist;
}

// ---------- Floder ----------
// Kartan får en huvudflod som rinner från kust till kust, runt mitten, och bredast mot ena mynningen.
// Från den rinner mindre floder in mot landet: höjdkartan fylls med huvudfloden som utlopp, flödet
// räknas upp genom avrinningsträdet och rutor med stort flöde blir bifloder (bredd 1-3). Alla bifloder
// mynnar i huvudfloden, så inga floder tar slut utan att höra ihop med den. Flodrutor får t.river = true
// och går alltid att bygga bro över.
const RIVER_MAX_WIDTH = 5;

function makeMinHeap() {
  const heap = [];
  return {
    get size() { return heap.length; },
    push(pr, k) {
      heap.push([pr, k]);
      for (let i = heap.length - 1; i > 0;) {
        const up = (i - 1) >> 1;
        if (heap[up][0] <= heap[i][0]) break;
        [heap[up], heap[i]] = [heap[i], heap[up]];
        i = up;
      }
    },
    pop() {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    },
  };
}

function carveRivers(tiles, n, rng, height, riverNoise, distSea) {
  const center = Math.floor(n / 2);
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const fromCenter = t => Math.hypot(t.x - center, t.y - center);
  const all = tiles.flat();
  const idx = t => t.y * n + t.x;
  const wiggle = fbmNoise2(rng, 3, 14);

  // Havet är vatten som hänger ihop med kartkanten. Sjöar räknas som land i avrinningen och rinner över.
  const seaKeys = mapFlood(0, 0, (x, y) => { const t = at(x, y); return t && t.terrain === 'water'; }, MAP_DIRS4);
  const isSea = t => seaKeys.has(t.x + ',' + t.y);

  // En flodruta med bredd w: en skiva med radie w/2 runt mittlinjen. Jämn bredd förskjuts en halv ruta åt sidan.
  const addSlice = (into, t, w, flowsX) => {
    into.add(t);
    if (w <= 1) return;
    const side = wiggle(t.x / n, t.y / n) > 0.5 ? 0.5 : -0.5;
    const cx = flowsX || w % 2 ? 0 : side, cy = flowsX && w % 2 === 0 ? side : 0;
    const reach = Math.ceil(w / 2) + 1;
    for (let oy = -reach; oy <= reach; oy++) {
      for (let ox = -reach; ox <= reach; ox++) {
        if (Math.hypot(ox - cx, oy - cy) > w / 2 + 0.01) continue;
        const nb = at(t.x + ox, t.y + oy);
        if (nb && nb.terrain === 'grass' && fromCenter(nb) >= 7) into.add(nb);
      }
    }
  };

  // ---------- Huvudfloden: kust till kust ----------
  const MAIN_CLEAR = 10;
  const stepCost = t => {
    if (t.terrain !== 'grass') return Infinity;
    const d = fromCenter(t);
    if (d < MAIN_CLEAR) return Infinity;
    // Lågt land och brus ger dalar att följa. Floden vill gärna gå nära mitten och undviker att hålla sig vid kusten.
    const c = 1 + height[t.y][t.x] * 4 + (riverNoise(t.x / n, t.y / n) - 0.5) * 22
      + Math.max(0, d - 16) * 0.1 + Math.max(0, 7 - distSea[t.y][t.x]) * 1.3;
    return Math.max(0.3, c);
  };
  // En diagonal rörelse behöver en ruta vid sidan, annars hänger inte flodrutorna ihop. Välj den billigaste.
  const elbowOf = (p, q) => {
    if (p.x === q.x || p.y === q.y) return null;
    const a = at(q.x, p.y), b = at(p.x, q.y);
    const ca = stepCost(a), cb = stepCost(b);
    if (ca === Infinity && cb === Infinity) return undefined;
    return ca <= cb ? a : b;
  };
  const findPath = (a, b) => {
    const dist = new Float64Array(n * n).fill(Infinity);
    const prev = new Int32Array(n * n).fill(-1);
    const heap = makeMinHeap();
    dist[idx(a)] = 0;
    heap.push(0, idx(a));
    while (heap.size) {
      const [d, k] = heap.pop();
      if (d > dist[k]) continue;
      if (k === idx(b)) break;
      const cx = k % n, cy = (k - cx) / n;
      for (const [dx, dy] of MAP_DIRS8) {
        const nb = at(cx + dx, cy + dy);
        if (!nb) continue;
        let c = stepCost(nb);
        if (c === Infinity) continue;
        if (dx && dy) {
          if (elbowOf(all[k], nb) === undefined) continue;
          c *= 1.41;
        }
        const nd = d + c, nk = idx(nb);
        if (nd < dist[nk]) { dist[nk] = nd; prev[nk] = k; heap.push(nd, nk); }
      }
    }
    if (prev[idx(b)] < 0) return null;
    const path = [];
    for (let k = idx(b); k >= 0; k = prev[k]) path.push(all[k]);
    path.reverse();
    // Gör vägen fyrvägs-sammanhängande med armbågsrutor
    const line = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const e = elbowOf(path[i - 1], path[i]);
      if (e) line.push(e);
      line.push(path[i]);
    }
    return line;
  };

  // Mynningarna ska ligga på ordentlig kust, inte på smala uddar där floden skulle äta upp allt land
  const landAround = t => {
    let c = 0;
    for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) { const nb = at(t.x + ox, t.y + oy); if (nb && nb.terrain === 'grass') c++; }
    return c;
  };
  const coast = all.filter(t => t.terrain === 'grass' && fromCenter(t) >= MAIN_CLEAR
    && MAP_DIRS4.some(([dx, dy]) => { const nb = at(t.x + dx, t.y + dy); return nb && isSea(nb); })
    && landAround(t) >= 22);
  const angDiff = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const coastNear = a => {
    const c = coast.filter(t => angDiff(Math.atan2(t.y - center, t.x - center), a) < 0.2);
    return c.length ? c[Math.floor(rng() * c.length)] : null;
  };
  // Prova några par av kustpunkter på ungefär motsatta sidor och ta det par som ligger längst isär
  let main = null;
  for (let attempt = 0; attempt < 40 && (!main || attempt < 8); attempt++) {
    const a0 = rng() * Math.PI * 2;
    const a1 = a0 + Math.PI + (rng() - 0.5) * (attempt < 20 ? 1.1 : 2.4);
    const a = coastNear(a0), b = coastNear(a1);
    if (!a || !b || a === b) continue;
    const span = Math.hypot(a.x - b.x, a.y - b.y);
    if (main && span <= main.span) continue;
    const path = findPath(a, b);
    if (path) main = { path, span };
  }

  const river = new Set();
  const centerline = new Set();
  const mainTiles = new Set();
  if (main) {
    // Källänden är smal och mynningen bred. Bredden minskar aldrig mot mynningen.
    const path = rng() < 0.5 ? main.path : main.path.slice().reverse();
    const L = path.length;
    let wPrev = 2;
    path.forEach((t, i) => {
      const s = i / Math.max(1, L - 1);
      const w = Math.min(RIVER_MAX_WIDTH, Math.max(wPrev, Math.round(2 + 3 * Math.pow(s, 2.2) + (wiggle(t.x / n, t.y / n) - 0.5) * 0.7)));
      wPrev = w;
      const a = path[Math.min(L - 1, i + 1)], b = path[Math.max(0, i - 1)];
      addSlice(mainTiles, t, w, a.x !== b.x && a.y === b.y);
      centerline.add(t);
    });
  }
  for (const t of mainTiles) river.add(t);

  // ---------- Bifloder: avrinning mot huvudfloden ----------
  if (main) {
    const isLake = t => t.terrain === 'water' && !isSea(t);
    // Avstånd till huvudfloden, så att marken lutar mot den
    const distMain = new Int16Array(n * n).fill(999);
    const dq = [];
    for (const t of mainTiles) { distMain[idx(t)] = 0; dq.push(t); }
    for (let i = 0; i < dq.length; i++) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(dq[i].x + dx, dq[i].y + dy);
        if (!nb || isSea(nb) || distMain[idx(nb)] <= distMain[idx(dq[i])] + 1) continue;
        distMain[idx(nb)] = distMain[idx(dq[i])] + 1;
        dq.push(nb);
      }
    }
    // Effektiv höjd: terrängen, lutning mot huvudfloden, brus som får bifloderna att slingra, och mitten höjs så att inget rinner genom den
    const eff = new Float32Array(n * n);
    for (const t of all) {
      let h = height[t.y][t.x] + (riverNoise(t.x / n, t.y / n) - 0.5) * 0.22 + (wiggle(t.x / n, t.y / n) - 0.5) * 0.14;
      h += Math.min(distMain[idx(t)], 45) * 0.005;
      // Kusten är en svag ås, så att vattnet rinner inåt mot floden och inte längs stranden
      h += Math.max(0, 7 - distSea[t.y][t.x]) * 0.035;
      if (fromCenter(t) < 9) h += 2;
      eff[idx(t)] = h;
    }

    // Priority-flood med huvudfloden som utlopp: varje ruta får en förälder närmare floden
    const parent = new Int32Array(n * n).fill(-1);
    const done = new Uint8Array(n * n);
    const heap = makeMinHeap();
    for (const t of all) if (isSea(t)) done[idx(t)] = 1;
    for (const t of mainTiles) { done[idx(t)] = 1; heap.push(-1e9, idx(t)); }
    const order = [];
    while (heap.size) {
      const [pr, k] = heap.pop();
      const cx = k % n, cy = (k - cx) / n;
      for (const [dx, dy] of MAP_DIRS8) {
        const nb = at(cx + dx, cy + dy);
        if (!nb || done[idx(nb)]) continue;
        const nk = idx(nb);
        done[nk] = 1;
        parent[nk] = k;
        order.push(nk);
        heap.push(Math.max(eff[nk], pr + 1e-5), nk);
      }
    }

    // Flöde: varje ruta bidrar med sig själv till sin förälder, nedströms
    const flow = new Int32Array(n * n);
    for (const t of all) if (!isSea(t)) flow[idx(t)] = 1;
    for (let i = order.length - 1; i >= 0; i--) {
      const k = order[i], p = parent[k];
      if (p >= 0 && flow[k]) flow[p] += flow[k];
    }
    let land = 0;
    for (const t of all) if (t.terrain !== 'water') land++;

    // Trösklar som andel av landytan: bäck börjar, sedan bredd 2 och 3
    const steps = [0.016, 0.08, 0.2].map(f => Math.max(2, Math.round(f * land)));
    const widthOf = f => { let w = 0; for (const s of steps) if (f >= s) w++; return w; };

    // Bifloder som inte når huvudfloden eller en sjö (t.ex. för att de möter mitten) tas bort
    const trib = new Set();
    for (const k of order) {
      const t = all[k];
      // Bifloder håller sig borta från kusten (utom där de når huvudfloden), annars kryper de längs stranden
      if (t.terrain !== 'grass' || fromCenter(t) < 7 || (distSea[t.y][t.x] < 3 && distMain[idx(t)] > 3) || !widthOf(flow[k])) continue;
      const p = parent[k];
      if (mainTiles.has(all[p]) || isLake(all[p]) || trib.has(p)) trib.add(k);
    }
    // Korta stumpar vid huvudfloden ser ut som skåror, ta bort dem
    const childCount = new Int32Array(n * n);
    for (const k of trib) if (trib.has(parent[k])) childCount[parent[k]]++;
    const MIN_STUB = 10;
    for (let pass = 0; pass < 3; pass++) {
      for (const k of [...trib]) {
        if (!trib.has(k) || childCount[k] > 0) continue;
        const chain = [k];
        let cur = k;
        while (trib.has(parent[cur]) && childCount[parent[cur]] === 1) { cur = parent[cur]; chain.push(cur); }
        if (chain.length >= MIN_STUB) continue;
        for (const c of chain) trib.delete(c);
        if (trib.has(parent[cur])) childCount[parent[cur]]--;
      }
    }

    for (const k of trib) {
      const t = all[k], p = all[parent[k]], w = widthOf(flow[k]);
      const flowsX = p.x !== t.x && p.y === t.y;
      centerline.add(t);
      addSlice(river, t, w, flowsX);
      // Diagonalt steg: en ruta vid sidan håller ihop floden
      if (p.x !== t.x && p.y !== t.y) {
        const a = at(p.x, t.y), b = at(t.x, p.y);
        const ok = e => e.terrain === 'grass' && fromCenter(e) >= 7 && !mainTiles.has(e);
        const e = ok(a) && ok(b) ? (eff[idx(a)] <= eff[idx(b)] ? a : b) : ok(a) ? a : ok(b) ? b : null;
        if (e) { centerline.add(e); addSlice(river, e, w, false); }
      }
    }
  }

  // Vid krökar och sammanflöden kan skivorna överlappa så att floden blir för tjock. Ta bort överskottet
  // (aldrig själva mittlinjen) så att bredden håller sig inom RIVER_MAX_WIDTH.
  const limit = RIVER_MAX_WIDTH / 2 + 0.5;
  for (let pass = 0; pass < 3; pass++) {
    const drop = [];
    for (const t of river) {
      if (centerline.has(t)) continue;
      let landD = 99, openWater = false;
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          const nb = at(t.x + ox, t.y + oy);
          if (!nb) continue;
          const d = Math.hypot(ox, oy);
          if (nb.terrain === 'water' && !river.has(nb)) { if (d <= 4.5) openWater = true; }
          else if (!river.has(nb) && d < landD) landD = d;
        }
      }
      if (!openWater && landD > limit) drop.push(t);
    }
    if (!drop.length) break;
    for (const t of drop) river.delete(t);
  }
  for (const t of river) {
    t.terrain = 'water';
    t.river = true;
  }
}

// ---------- Landmassor ----------
// Allt land ska gå att nå från mitten, över land eller grunt vatten (högst två rutor från land, och floder).
// Land bakom djupt hav binds ihop med en landtunga, eller sänks om det är litet eller för långt bort.
function joinLandmasses(tiles, n) {
  const center = Math.floor(n / 2);
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const all = tiles.flat();
  const edgeOf = t => Math.min(t.x, t.y, n - 1 - t.x, n - 1 - t.y);
  for (let guard = 0; guard < 60; guard++) {
    const passable = new Set();
    for (const t of all) {
      if (t.terrain !== 'water' || t.river) { passable.add(t); continue; }
    }
    for (const t of all) {
      if (t.terrain === 'water') continue;
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
        const nb = at(t.x + ox, t.y + oy);
        if (nb) passable.add(nb);
      }
    }
    const comp = new Map();
    const comps = [];
    for (const t of all) {
      if (!passable.has(t) || comp.has(t)) continue;
      const list = [t];
      comp.set(t, comps.length);
      for (let i = 0; i < list.length; i++) {
        for (const [dx, dy] of MAP_DIRS4) {
          const nb = at(list[i].x + dx, list[i].y + dy);
          if (nb && passable.has(nb) && !comp.has(nb)) { comp.set(nb, comps.length); list.push(nb); }
        }
      }
      comps.push(list);
    }
    const mainId = comp.get(at(center, center));
    let target = -1, size = 0;
    comps.forEach((list, id) => {
      if (id === mainId) return;
      const landN = list.filter(t => t.terrain !== 'water').length;
      if (landN > size) { size = landN; target = id; }
    });
    if (target < 0) return;
    const mine = comps[target];
    const sink = () => { for (const t of mine) if (t.terrain !== 'water') t.terrain = 'water'; };
    if (size < 30) { sink(); continue; }

    // Kortaste vägen över djupt vatten från landmassan till fastlandet
    const prev = new Map();
    const q = [];
    for (const t of mine) { prev.set(t, null); q.push(t); }
    let hit = null;
    for (let i = 0; i < q.length && !hit; i++) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(q[i].x + dx, q[i].y + dy);
        if (!nb || prev.has(nb)) continue;
        if (comp.get(nb) === mainId) { hit = q[i]; break; }
        if (nb.terrain !== 'water' || edgeOf(nb) < 2) continue;
        prev.set(nb, q[i]);
        q.push(nb);
      }
    }
    const gap = [];
    for (let t = hit; t && !mine.includes(t); t = prev.get(t)) gap.push(t);
    if (!hit || gap.length > 14) { sink(); continue; }
    // Landtungan: vägen och en ruta runt den, så den blir ungefär tre rutor bred
    const bridge = new Set(gap);
    for (const t of gap) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(t.x + dx, t.y + dy);
        if (nb && nb.terrain === 'water' && !nb.river && edgeOf(nb) >= 2) bridge.add(nb);
      }
    }
    for (const t of bridge) if (t.terrain === 'water' && !t.river) t.terrain = 'grass';
  }
}

function generateMap(n, rng) {
  const center = Math.floor(n / 2);
  const tiles = [];
  const height = [];
  for (let y = 0; y < n; y++) {
    const row = [];
    height[y] = [];
    for (let x = 0; x < n; x++) {
      row.push({ x, y, terrain: 'water', building: null, decorSeed: Math.floor(rng() * 1000) });
    }
    tiles.push(row);
  }
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const fromCenter = (x, y) => Math.hypot(x - center, y - center);
  const landAt = (x, y) => {
    const t = at(x, y);
    return t && t.terrain !== 'water';
  };

  const landNoise = fbmNoise2(rng, 5, 3);
  const detailNoise = fbmNoise2(rng, 4, 9);
  const warpX = fbmNoise2(rng, 4, 4);
  const warpY = fbmNoise2(rng, 4, 4);
  const basinNoise = fbmNoise2(rng, 4, 5);
  const riverNoise = fbmNoise2(rng, 4, 8);
  const forestNoise = valueNoise2(rng, 5);

  const rot = rng() * Math.PI;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const stretch = 0.66 + rng() * 0.48;
  const islandScale = 0.52 + rng() * 0.06;
  const lobeCount = 3 + Math.floor(rng() * 3);
  const lobePhase = rng() * Math.PI * 2;
  const lobeAmp = 0.17 + rng() * 0.1;
  const fineLobes = 7 + Math.floor(rng() * 5);
  const finePhase = rng() * Math.PI * 2;
  const warpAmt = 0.17 + rng() * 0.07;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n;
      const wu = u + (warpX(u, v) - 0.5) * warpAmt;
      const wv = v + (warpY(u, v) - 0.5) * warpAmt;
      const dx = x - center, dy = y - center;
      const lx = (dx * cosR + dy * sinR) / (n * islandScale);
      const ly = (-dx * sinR + dy * cosR) / (n * islandScale * stretch);
      const ang = Math.atan2(ly, lx);
      const radial = Math.hypot(lx, ly) * (
        1 + lobeAmp * Math.sin(ang * lobeCount + lobePhase)
        + lobeAmp * 0.38 * Math.sin(ang * fineLobes + finePhase)
      );
      const elev = landNoise(wu, wv) * 0.66 + detailNoise(u, v) * 0.34;
      const falloff = Math.pow(Math.min(1.5, Math.max(0, radial)), 1.2);
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y) / (n * 0.5);
      let h = elev * 0.95 - falloff * 0.38 + 0.07;
      if (edge < 0.16) h -= (0.16 - edge) * 1.8;
      if (fromCenter(x, y) < 8) h += (8 - fromCenter(x, y)) * 0.04;
      height[y][x] = h;
    }
  }

  const targetLand = n * n * (0.34 + rng() * 0.08);
  let lo = -0.2, hi = 0.9, seaLevel = 0.32;
  for (let i = 0; i < 8; i++) {
    seaLevel = (lo + hi) / 2;
    let land = 0;
    for (let y = 1; y < n - 1; y++) {
      for (let x = 1; x < n - 1; x++) {
        if (fromCenter(x, y) < 5.5 || height[y][x] > seaLevel) land++;
      }
    }
    if (land > targetLand) lo = seaLevel;
    else hi = seaLevel;
  }

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (edge < 1) continue;
      if (fromCenter(x, y) < 5.5 || (height[y][x] > seaLevel && edge > 1)) {
        tiles[y][x].terrain = 'grass';
      }
    }
  }

  let sea = mapFlood(0, 0, (x, y) => at(x, y) && at(x, y).terrain === 'water', MAP_DIRS4);
  let distSea = mapDistField(n, at, [...sea].map(k => k.split(',').map(Number)));

  const lakeSeeds = [];
  for (let y = 5; y < n - 5; y++) {
    for (let x = 5; x < n - 5; x++) {
      if (!landAt(x, y) || fromCenter(x, y) < 10 || distSea[y][x] < 6) continue;
      const b = basinNoise(x / n, y / n);
      lakeSeeds.push({ x, y, score: b * 0.6 + height[y][x] * 0.4, h: height[y][x] });
    }
  }
  lakeSeeds.sort((a, b) => a.score - b.score);
  const usedLakes = [];
  const wantedLakes = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < lakeSeeds.length && usedLakes.length < wantedLakes && i < 90; i++) {
    const seed = lakeSeeds[i];
    if (usedLakes.some(s => Math.hypot(s.x - seed.x, s.y - seed.y) < 13)) continue;
    const maxH = seed.h + 0.048 + rng() * 0.035;
    const body = mapFlood(seed.x, seed.y, (x, y) => {
      const t = at(x, y);
      if (!t || t.terrain !== 'grass') return false;
      if (fromCenter(x, y) < 7.5) return false;
      if (distSea[y][x] < 3) return false;
      return height[y][x] <= maxH;
    }, MAP_DIRS8, 170);
    if (body.size < 10 || body.size > 150) continue;
    let touchesSea = false;
    for (const k of body) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of MAP_DIRS8) if (sea.has((x + dx) + ',' + (y + dy))) touchesSea = true;
    }
    if (touchesSea) continue;
    for (const k of body) {
      const [px, py] = k.split(',').map(Number);
      tiles[py][px].terrain = 'water';
    }
    usedLakes.push(seed);
  }

  for (let pass = 0; pass < 2; pass++) {
    const next = tiles.map(row => row.map(t => t.terrain));
    for (let y = 2; y < n - 2; y++) {
      for (let x = 2; x < n - 2; x++) {
        if (fromCenter(x, y) < 6) continue;
        let landN = 0;
        for (const [dx, dy] of MAP_DIRS4) if (landAt(x + dx, y + dy)) landN++;
        if (tiles[y][x].terrain === 'grass' && landN <= 1) next[y][x] = 'water';
        else if (tiles[y][x].terrain === 'water' && landN === 4 && distSea[y][x] > 3) next[y][x] = 'grass';
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) tiles[y][x].terrain = next[y][x];
  }

  const mainLand = mapFlood(center, center, landAt, MAP_DIRS4);
  const visited = new Set(mainLand);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!landAt(x, y) || visited.has(x + ',' + y)) continue;
      const piece = mapFlood(x, y, landAt, MAP_DIRS4);
      for (const k of piece) visited.add(k);
      if (piece.size < 40) {
        for (const k of piece) {
          const [px, py] = k.split(',').map(Number);
          tiles[py][px].terrain = 'water';
        }
      }
    }
  }

  joinLandmasses(tiles, n);
  sea = mapFlood(0, 0, (x, y) => at(x, y) && at(x, y).terrain === 'water', MAP_DIRS4);
  distSea = mapDistField(n, at, [...sea].map(k => k.split(',').map(Number)));
  carveRivers(tiles, n, rng, height, riverNoise, distSea);
  joinLandmasses(tiles, n);

  const patch = (terrain, sx, sy, size) => {
    const start = at(sx, sy);
    if (!start || start.terrain !== 'grass') return 0;
    const edge = [start];
    let made = 0;
    while (edge.length && made < size) {
      const t = edge.splice(Math.floor(rng() * Math.min(edge.length, 4)), 1)[0];
      if (t.terrain !== 'grass') continue;
      t.terrain = terrain;
      made++;
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(t.x + dx, t.y + dy);
        if (nb && nb.terrain === 'grass' && fromCenter(nb.x, nb.y) > 1.8) edge.push(nb);
      }
    }
    return made;
  };
  const scatterPatches = (terrain, count, minSize, maxSize, minDist, maxDist) => {
    for (let placed = 0, tries = 0; placed < count && tries < 1400; tries++) {
      const a = rng() * Math.PI * 2;
      const d = minDist + rng() * (maxDist - minDist);
      const x = Math.round(center + Math.cos(a) * d);
      const y = Math.round(center + Math.sin(a) * d);
      if (patch(terrain, x, y, minSize + Math.floor(rng() * (maxSize - minSize + 1)))) placed++;
    }
  };

  scatterPatches('mountain', 5 + Math.floor(rng() * 4), 1, 5, 8, n * 0.4);
  // === KRONA-JARN START: MAP_IRONHILL ===
  // Järnberg är små: oftast en ruta, högst två bredvid varandra, och aldrig ihop med ett annat järnberg
  {
    const nearIron = (x, y, skip) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const t = at(x + dx, y + dy);
        if (t && t !== skip && t.terrain === 'ironhill') return true;
      }
      return false;
    };
    for (let placed = 0, tries = 0; placed < 4 && tries < 1400; tries++) {
      const a = rng() * Math.PI * 2;
      const d = 8 + rng() * (n * 0.4 - 8);
      const start = at(Math.round(center + Math.cos(a) * d), Math.round(center + Math.sin(a) * d));
      if (!start || start.terrain !== 'grass' || nearIron(start.x, start.y)) continue;
      start.terrain = 'ironhill';
      placed++;
      if (rng() < 0.3) {
        const opts = MAP_DIRS4.map(([dx, dy]) => at(start.x + dx, start.y + dy))
          .filter(t => t && t.terrain === 'grass' && fromCenter(t.x, t.y) > 1.8 && !nearIron(t.x, t.y, start));
        if (opts.length) opts[Math.floor(rng() * opts.length)].terrain = 'ironhill';
      }
    }
  }
  // === KRONA-JARN END: MAP_IRONHILL ===

  const woods = 12 + Math.floor(rng() * 10);
  for (let i = 0; i < woods; i++) {
    const a = rng() * Math.PI * 2;
    const d = 5 + rng() * (n * 0.42);
    const size = rng() < 0.28 ? 10 + Math.floor(rng() * 16) : 28 + Math.floor(rng() * 50);
    patch('forest', Math.round(center + Math.cos(a) * d), Math.round(center + Math.sin(a) * d), size);
  }
  for (const row of tiles) {
    for (const t of row) {
      if (t.terrain !== 'grass' || fromCenter(t.x, t.y) <= 3.2) continue;
      const density = forestNoise(t.x / n, t.y / n);
      if (density > 0.62 && rng() < 0.55) t.terrain = 'forest';
      else if (density > 0.46 && rng() < 0.22) t.terrain = 'forest';
    }
  }

  const soilA = valueNoise2(rng, 5);
  const soilB = valueNoise2(rng, 10);
  for (const row of tiles) {
    for (const t of row) {
      if (t.terrain === 'water' || t.terrain === 'bridge') { t.soil = 0; continue; }
      const v = soilA(t.x / n, t.y / n) * 0.72 + soilB(t.x / n, t.y / n) * 0.28;
      t.soil = v > 0.66 ? 2 : v > 0.4 ? 1 : 0;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = tiles.map(row => row.map(t => t.soil));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (tiles[y][x].terrain === 'water') continue;
        let rich = 0, mid = 0, count = 0;
        for (const [dx, dy] of MAP_DIRS4) {
          const nb = at(x + dx, y + dy);
          if (!nb || nb.terrain === 'water') continue;
          count++;
          if (nb.soil === 2) rich++;
          if (nb.soil >= 1) mid++;
        }
        if (!count) continue;
        if (rich >= 2 && rng() < 0.4) next[y][x] = 2;
        else if (mid >= 3 && next[y][x] === 0 && rng() < 0.22) next[y][x] = 1;
      }
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) tiles[y][x].soil = next[y][x];
    }
  }
  return tiles;
}


function createNewState(seed = Math.floor(Math.random() * 900000) + 10000) {
  CONFIG.gridSize = CONFIG.newMapSize;
  const n = CONFIG.gridSize;
  const rng = seededRandom(seed);
  const center = Math.floor(n / 2);

  const tiles = generateMap(n, rng);

  const s = {
    seed,
    turn: 9,         // spelet startar på sommaren (tur 1-8 är våren)
    seasonIdx: 1,
    gold: CONFIG.startResources.gold,
    wheat: CONFIG.startResources.wheat,
    bread: CONFIG.startResources.bread,
    wood: CONFIG.startResources.wood,
    stone: CONFIG.startResources.stone,
    beer: CONFIG.startResources.beer ?? 0,
    // === KRONA-JARN START: STATE_RES ===
    iron: 0,
    charcoal: 0,
    tools: 0,
    weapons: 0,
    armor: 0,
    hides: 0,
    leather: 0,
    // === KRONA-JARN END: STATE_RES ===
    happiness: CONFIG.startResources.happiness,
    // === KRONA-MAT START: NEW_STATE ===
    fish: CONFIG.startResources.fish ?? 0,
    apples: CONFIG.startResources.apples ?? 0,
    meat: CONFIG.startResources.meat ?? 0,
    health: CONFIG.startResources.health ?? 80,
    // === KRONA-MAT END: NEW_STATE ===
    taxRate: CONFIG.startResources.taxRate,
    pop: 6,
    tiles,
    castle: null, // spelaren placerar den själv
    enemies: [],
    ships: [],
    units: []
  };

  rebuildVillagers(s);
  return s;
}
