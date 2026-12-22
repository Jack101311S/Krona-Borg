// Kontrollerar flodgenereringen i js/rules/map.js. Kör: node tests/rivers-check.js [antal seeds] [--ascii seed]
const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'js', 'rules', file), 'utf8');
const src = read('map.js') + read('economy.js');

const cut = (from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('Hittar inte ' + from + ' / ' + to);
  return src.slice(a, b);
};
const mapSrc = cut('function seededRandom', 'function createNewState');
const deepSrc = cut('const SHALLOW_REACH', 'const BRIDGE_COST');
const { generateMap, isDeep } = new Function(mapSrc + deepSrc + '; return { generateMap, isDeep };')();

const N = 112;
const args = process.argv.slice(2);
const asciiIdx = args.indexOf('--ascii');
const asciiSeed = asciiIdx >= 0 ? Number(args[asciiIdx + 1]) : null;
const seeds = asciiSeed ? [asciiSeed] : Array.from({ length: Number(args[0]) || 40 }, (_, i) => 12345 + i * 7919);
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const center = Math.floor(N / 2);

let failures = 0;
const fail = (seed, msg) => { failures++; console.log(`FAIL seed ${seed}: ${msg}`); };

for (const seed of seeds) {
  const tiles = generateMap(N, seededRandomOf(seed));
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const all = tiles.flat();
  const rivers = all.filter(t => t.river);
  const state = { tiles };

  // hav = vatten kopplat till kartkanten
  const sea = new Set();
  const q = [at(0, 0)];
  sea.add(q[0]);
  for (let i = 0; i < q.length; i++) {
    for (const [dx, dy] of D4) {
      const nb = at(q[i].x + dx, q[i].y + dy);
      if (nb && nb.terrain === 'water' && !nb.river && !sea.has(nb)) { sea.add(nb); q.push(nb); }
    }
  }
  // avstånd till land (4-vägs) över vattenrutor
  const dist = new Map();
  const bq = all.filter(t => t.terrain !== 'water');
  bq.forEach(t => dist.set(t, 0));
  for (let i = 0; i < bq.length; i++) {
    for (const [dx, dy] of D4) {
      const nb = at(bq[i].x + dx, bq[i].y + dy);
      if (nb && !dist.has(nb)) { dist.set(nb, dist.get(bq[i]) + 1); bq.push(nb); }
    }
  }

  let maxHalf = 0, longest = 0, bad = 0;
  const landTiles = all.filter(t => t.terrain !== 'water');
  for (const t of rivers) {
    if (t.terrain !== 'water') fail(seed, 'flodruta är inte vatten');
    if (Math.hypot(t.x - center, t.y - center) < 7) fail(seed, 'flod i mitten');
    if (isDeep(t, state)) fail(seed, `flodruta ${t.x},${t.y} är djup`);
    // Nära hav eller sjö är det vattenytan som är bred, inte floden
    let nearSea = false;
    for (let oy = -5; oy <= 5; oy++) for (let ox = -5; ox <= 5; ox++) {
      const nb = at(t.x + ox, t.y + oy);
      if (nb && nb.terrain === 'water' && !nb.river) nearSea = true;
    }
    if (nearSea) continue;
    let d = 99;
    for (let oy = -6; oy <= 6; oy++) for (let ox = -6; ox <= 6; ox++) {
      const nb = at(t.x + ox, t.y + oy);
      if (nb && nb.terrain !== 'water') d = Math.min(d, Math.hypot(ox, oy));
    }
    maxHalf = Math.max(maxHalf, d);
  }
  // 3.0 = rak 5-rutorsfloder. Upp till ca 3.7 tillåts där två breda floder möts eller böjer
  if (maxHalf > 3.7) fail(seed, `flod bredare än 5 (avstånd till land ${maxHalf.toFixed(2)})`);
  if (!rivers.length) fail(seed, 'inga floder');

  // komponenter av flodrutor måste nå havet
  const seen = new Set();
  const comps_ = [];
  let comps = 0;
  for (const t of rivers) {
    if (seen.has(t)) continue;
    const comp = [t]; seen.add(t);
    for (let i = 0; i < comp.length; i++) {
      for (const [dx, dy] of D4) {
        const nb = at(comp[i].x + dx, comp[i].y + dy);
        if (nb && nb.river && !seen.has(nb)) { seen.add(nb); comp.push(nb); }
      }
    }
    comps++;
    comps_.push(comp);
    longest = Math.max(longest, comp.length);
    const reaches = comp.some(c => D4.some(([dx, dy]) => { const nb = at(c.x + dx, c.y + dy); return nb && nb.terrain === 'water' && !nb.river; }));
    if (!reaches) { bad++; fail(seed, `flodsystem på ${comp.length} rutor når varken hav eller sjö`); }
  }
  const land = all.filter(t => t.terrain !== 'water').length;

  // allt land ska gå att nå från mitten över land eller grunt vatten, inget land fångat bakom djupt hav
  const reach = new Set([at(center, center)]);
  const rq = [at(center, center)];
  for (let i = 0; i < rq.length; i++) {
    for (const [dx, dy] of D4) {
      const nb = at(rq[i].x + dx, rq[i].y + dy);
      if (nb && !reach.has(nb) && (nb.terrain !== 'water' || !isDeep(nb, state))) { reach.add(nb); rq.push(nb); }
    }
  }
  const cut = all.filter(t => t.terrain !== 'water' && !reach.has(t)).length;
  if (cut) fail(seed, `${cut} landrutor ligger bakom djupt hav`);

  // huvudfloden: en flod som rör havet på två ställen långt från varandra
  const seaTouch = comp => comp.filter(c => D4.some(([dx, dy]) => { const nb = at(c.x + dx, c.y + dy); return nb && nb.terrain === 'water' && !nb.river && sea.has(nb); }));
  let crossing = 0;
  for (const comp of comps_) {
    const ends = seaTouch(comp);
    for (const a of ends) for (const b of ends) crossing = Math.max(crossing, Math.hypot(a.x - b.x, a.y - b.y));
  }
  if (crossing < 40) fail(seed, `ingen flod går från kust till kust (längsta avstånd mellan mynningar ${crossing.toFixed(0)})`);
  console.log(`seed ${seed}: land ${land}, kust-till-kust ${crossing.toFixed(0)}, flodrutor ${rivers.length} (${(rivers.length / land * 100).toFixed(1)}%), system ${comps}, största ${longest}, bredast-halv ${maxHalf}`);

  if (asciiSeed) {
    for (let y = 0; y < N; y++) {
      let row = '';
      for (let x = 0; x < N; x++) {
        const t = tiles[y][x];
        row += t.river ? '#' : t.terrain === 'water' ? (sea.has(t) ? '.' : 'o') : ' ';
      }
      console.log(row);
    }
  }
}
console.log(failures ? `\n${failures} fel` : '\nAlla kontroller OK');
process.exit(failures ? 1 : 0);

function seededRandomOf(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
