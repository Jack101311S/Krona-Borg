'use strict';
// 3D: Vitaliebrödernas kogg, och allt som rör sig till sjöss. Reglerna ligger i js/rules/ships.js, egna båtar ritas i boats.js.

// Roddare med eller utan hjälm, används också av stable.js
function oarsman(p, x, y, z, tunic, helmet) {
  const g = group3(p, x, y, z);
  cyl(g, 0.03, 0.042, 0.1, tunic, 0, 0, 0, 7);
  ball(g, 0.032, '#e8b88f', 0, 0.128, 0, 1);
  if (helmet) cone(g, 0.036, 0.045, '#b9bec4', 0, 0.138, 0, 7);
  else ball(g, 0.035, '#b5702f', -0.006, 0.143, 0, 1);
  ball(g, 0.022, '#b5702f', 0.018, 0.108, 0);
}
/* Vitaliebrödernas kogg. Fören mot +x, vattenlinjen på y = 0 och skrovet är 2,2 rutor långt.
   crew är en egen grupp som göms när koggen ligger tom. Lasten och ankaret ritas i boats.js. */
const GOLDCOIN = '#e9b23f', TARBLACK = '#2e2a28', TARDARK = '#1f1c1b', BONE = '#e6dcc2', COAL = '#26282c', COWLGREEN = '#2f4f4a', KETTLE = '#a3abb4', DECKWOOD = '#8a6238', HEMP = '#cbb98a';
// Vitaliebroder ombord. kit: 'kettle' (järnhatt), 'hood' (struthätta) eller 'scarf' (knuten duk)
function vitalian(p, x, y, z, kit, turn = 0) {
  const g = group3(p, x, y, z, turn);
  cyl(g, 0.031, 0.05, 0.12, COAL, 0, 0, 0, 6);
  cyl(g, 0.051, 0.051, 0.007, BONE, 0, 0.001, 0, 6);
  cyl(g, 0.043, 0.045, 0.014, '#7a4a24', 0, 0.042, 0, 6);
  cyl(g, 0.026, 0.046, 0.026, kit === 'scarf' ? BONE : COWLGREEN, 0, 0.104, 0, 6);
  for (const s of [-1, 1]) { strut(g, 0, 0.1, s * 0.034, 0.05, 0.06, s * 0.034, 0.021, '#33363b'); ball(g, 0.012, '#e8b88f', 0.056, 0.056, s * 0.034); }
  ball(g, 0.033, '#e8b88f', 0.002, 0.15, 0, 1);
  if (kit !== 'hood') ball(g, 0.02, kit === 'scarf' ? '#d9a441' : '#a8481c', 0.02, 0.132, 0);
  if (kit === 'kettle') { cyl(g, 0.036, 0.06, 0.012, '#8d959e', 0, 0.162, 0, 8); ball(g, 0.037, KETTLE, 0, 0.174, 0); }
  else { ball(g, 0.037, kit === 'scarf' ? BONE : COWLGREEN, -0.009, 0.158, 0, 1); cone(g, 0.013, 0.06, kit === 'scarf' ? BONE : COWLGREEN, -0.04, 0.15, 0, 6).rotation.z = 2.2; }
  return g;
}
// Kastell på stolpar: plankgolv, krenelerat bröstvärn, knän och små sköldar
function shipCastle(g, x, y, w, d, h) {
  const top = y + h;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const px = x + a * (w / 2 - 0.04), pz = b * (d / 2 - 0.04);
    box(g, 0.042, h + 0.12, 0.042, TARBLACK, px, y - 0.12, pz);
    strut(g, px, top - 0.09, pz, px - a * 0.1, top, pz, 0.02, DECKWOOD);
  }
  const n = Math.round(w / 0.07);
  for (let i = 0; i < n; i++) box(g, w / n - 0.005, 0.03, d, tone(DECKWOOD, (i * 7 % 3 - 1) * 0.03), x - w / 2 + (i + 0.5) * w / n, top, 0);
  const wall = (len, along, off) => {
    const p = along ? group3(g, x, top, off) : group3(g, x + off, top, 0, Math.PI / 2);
    box(p, len + 0.03, 0.022, 0.04, tone(TARBLACK, 0.06), 0, 0.005, 0);
    for (let i = 0; i < 3; i++) box(p, len, 0.024, 0.024 + (i % 2) * 0.004, tone(TARBLACK, i % 2 ? 0.04 : 0), 0, 0.028 + i * 0.025, 0);
    const k = Math.max(3, Math.round(len / 0.12)) * 2 - 1;
    for (let i = 0; i < k; i += 2) { const s = len / k; box(p, s, 0.055, 0.03, (i / 2) % 2 ? BONE : COAL, -len / 2 + (i + 0.5) * s, 0.1, 0); box(p, s + 0.01, 0.01, 0.038, DECKWOOD, -len / 2 + (i + 0.5) * s, 0.155, 0); }
  };
  for (const s of [-1, 1]) { wall(w, true, s * d / 2); wall(d, false, s * w / 2); }
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const q = group3(g, x + k * w * 0.24, top + 0.058, s * (d / 2 + 0.022), s > 0 ? 0 : Math.PI);
    disc(q, 0.043, 0.01, KETTLE, 0, 0, 0, 8); disc(q, 0.038, 0.014, k > 0 ? COAL : BONE, 0, 0, 0.001, 8); box(q, 0.07, 0.012, 0.004, k > 0 ? BONE : COAL, 0, -0.006, 0.009); ball(q, 0.013, KETTLE, 0, 0, 0.012);
  }
}
// Lagning på seglet. Samma buktning som squareSail(x, y, w, h, belly).
function sailPatch(p, { x, y, w, h, belly }, u0, u1, v0, v1, color, stitch) {
  const at = (u, v, out) => new THREE.Vector3(x + out + belly * Math.sin(Math.PI * (0.12 + 0.8 * v)) * (0.45 + 0.55 * Math.cos(u * 1.5)), y - v * h + 0.05 * h * v * Math.cos(u * 3), u * w / 2 * (1 - 0.1 * v));
  for (const out of [0.012, -0.012]) surf(p, [0, 1, 2, 3].map(j => [0, 0.5, 1].map(k => at(u0 + (u1 - u0) * k, v0 + (v1 - v0) * j / 3, out))), color, { double: true, snow: 0 });
  for (const [a, b] of [[u0, v0], [u1, v0], [u0, v1], [u1, v1], [(u0 + u1) / 2, v0], [(u0 + u1) / 2, v1]]) { const q = at(a, b, 0.016); box(p, 0.008, 0.034, 0.008, stitch, q.x, q.y - 0.017, q.z); }
}
function drawKogg(g, crew) {
  const LEN = 2.2;
  const { half, rail } = shipHull(g, { len: LEN, beam: 0.86, side: 0.4, draft: 0.12, rise: 0.16, strakes: 8, color: TARBLACK, inside: WOOD, deck: DECKWOOD });
  const halfAt = x => half(x / (LEN / 2)), railAt = x => rail(x / (LEN / 2)), rope = (...e) => strut(g, ...e, 0.006, HEMP);
  // Raka lutande stävar med järnband, stävroder på gångjärn
  sweep(g, [[0.86, -0.02], [1.02, 0.3], [1.2, 0.74]], () => 0.09, TARDARK);
  sweep(g, [[-0.88, -0.02], [-1.0, 0.3], [-1.08, 0.62]], () => 0.09, TARDARK);
  for (const [x, y] of [[0.99, 0.24], [1.075, 0.43], [1.155, 0.63]]) cbox(g, 0.11, 0.022, 0.08, IRONC, x, y, 0).rotation.z = -0.42;
  { const r = group3(g, -1.06, -0.12); r.rotation.z = 0.2; box(r, 0.13, 0.6, 0.035, '#6b4423'); for (const y of [0.14, 0.32, 0.5]) box(r, 0.2, 0.02, 0.05, IRONC, 0.03, y, 0); }
  strut(g, -1.17, 0.46, 0, -0.72, 0.54, 0, 0.03, WOOD_LIGHT);
  // Däck, spant, tvärbalkar och berghult
  deckPlanks(g, -0.7, 0.7, 0.19, x => halfAt(x) * 0.79, 12);
  for (const s of [-1, 1]) {
    for (const x of [-0.56, -0.2, 0.2, 0.56]) { cbox(g, 0.055, 0.055, 0.1, DECKWOOD, x, 0.27, s * (halfAt(x) - 0.005)); cbox(g, 0.062, 0.062, 0.012, IRONC, x, 0.27, s * (halfAt(x) + 0.04)); }
    for (let i = 0; i < 9; i++) { const x = -0.64 + i * 0.16; cbox(g, 0.026, 0.13, 0.02, WOOD_LIGHT, x, railAt(x) - 0.065, s * (halfAt(x) - 0.045)); }
    // Nitar längs översta bordet
    for (let i = 0; i < 13; i++) { const x = -0.78 + i * 0.13; cbox(g, 0.014, 0.014, 0.012, '#6b7075', x, railAt(x) - 0.03, s * (halfAt(x) + 0.018)); }
  }
  for (const x of [-0.36, 0.36]) box(g, 0.05, 0.035, halfAt(x) * 1.9, DECKWOOD, x, 0.33, 0);
  shipCastle(g, -0.76, 0.5, 0.52, 0.6, 0.16);
  shipCastle(g, 0.82, 0.54, 0.36, 0.44, 0.16);
  // Akterlykta och stege upp till kastellet
  strut(g, -1.0, 0.7, 0, -1.07, 0.96, 0, 0.018, TARBLACK); box(g, 0.055, 0.07, 0.055, '#ffd36b', -1.075, 0.95, 0); cone(g, 0.05, 0.04, IRONC, -1.075, 1.02, 0, 4); box(g, 0.066, 0.012, 0.066, IRONC, -1.075, 0.942, 0);
  for (const z of [-0.05, 0.05]) strut(g, -0.36, 0.21, z, -0.49, 0.68, z, 0.014, WOOD_LIGHT);
  for (let i = 0; i < 5; i++) box(g, 0.014, 0.012, 0.11, WOOD_LIGHT, -0.385 - i * 0.022, 0.28 + i * 0.085, 0);
  // Stulen proviant: tunnor, säckar, kista med guld och torkad fisk på lina
  boatKeg(g, -0.18, 0.21, -0.26, 0.17); boatKeg(g, -0.03, 0.21, -0.29, 0.17); boatKeg(g, -0.1, 0.38, -0.275, 0.15);
  grainSack(g, 0.24, 0.21, 0.25, 0.95, 0.4); grainSack(g, 0.1, 0.21, 0.28, 0.85, -0.5);
  boatChest(g, 0.42, 0.21, -0.2, 0.15, 0.3, '#7a4a24');
  for (let i = 0; i < 7; i++) ball(g, 0.022, GOLDCOIN, 0.42 + Math.cos(i * 2.4) * 0.045, 0.37 + (i % 2) * 0.012, -0.2 + Math.sin(i * 2.4) * 0.045);
  rope(0.06, 0.7, 0, 0.66, 0.68, 0.1);
  for (let i = 0; i < 5; i++) { const k = 0.2 + i * 0.15, x = 0.06 + 0.58 * k, y = 0.7 - 0.02 * k, z = 0.1 * k; cbox(g, 0.02, 0.075, 0.012, '#d8c9a2', x, y - 0.045, z); cone(g, 0.019, 0.026, '#c4b288', x, y - 0.1, z, 4); }
  boatAnchor(g, 0.74, 0.3, halfAt(0.74) + 0.065, 0);
  // Änterhakar med lina på relingen
  for (const s of [-1, 1]) { const x = -0.38, z = s * (halfAt(x) + 0.03); for (const r of [0.045, 0.033]) mesh(g, geo('ropeCoil' + r, () => new THREE.TorusGeometry(r, 0.009, 4, 9)), HEMP, x, 0.37, z); }
  // Mast med korg, vant med vevlingar och stag
  box(g, 0.16, 0.06, 0.16, DECKWOOD, 0.06, 0.12);
  cyl(g, 0.026, 0.042, 1.75, BEAM, 0.06, 0.04, 0, 8);
  for (const y of [0.5, 0.85, 1.2]) cyl(g, 0.041, 0.041, 0.02, HEMP, 0.06, y, 0, 8);
  cyl(g, 0.105, 0.075, 0.13, TARBLACK, 0.06, 1.55, 0, 12); cyl(g, 0.11, 0.11, 0.02, BONE, 0.06, 1.67, 0, 12); cyl(g, 0.095, 0.095, 0.02, BONE, 0.06, 1.595, 0, 12);
  for (const s of [-1, 1]) {
    const foot = [-0.24, -0.12, 0.0].map(x => [x, railAt(x), s * (halfAt(x) + 0.005)]);
    for (const f of foot) { rope(0.05, 1.52, s * 0.05, ...f); ball(g, 0.018, TARDARK, f[0], f[1] + 0.03, f[2]); }
    for (let i = 1; i < 8; i++) { const k = i / 9, at = f => [f[0] + (0.05 - f[0]) * k, f[1] + (1.52 - f[1]) * k, f[2] + (s * 0.05 - f[2]) * k]; strut(g, ...at(foot[0]), ...at(foot[2]), 0.005, HEMP); }
  }
  rope(0.06, 1.5, 0, 1.18, 0.72, 0); rope(0.06, 1.5, 0, -1.02, 0.78, 0);
  // Rå och segel, lagat och med rader av revlinor
  disc(g, 0.017, 1.26, WOOD, 0.1, 1.46, 0, 8);
  for (let i = -3; i <= 3; i++) disc(g, 0.024, 0.018, HEMP, 0.102, 1.46, i * 0.18, 6);
  const S = { x: 0.105, y: 1.45, w: 1.18, h: 0.78, belly: 0.22 };
  const corners = squareSail(g, S.x, S.y, S.w, S.h, S.belly, [COAL, BONE], 4);
  sailPatch(g, S, -0.36, -0.12, 0.5, 0.74, '#b9a67c', COAL); sailPatch(g, S, 0.12, 0.36, 0.2, 0.42, '#4a4f55', BONE); sailPatch(g, S, 0.62, 0.88, 0.62, 0.82, '#b9a67c', COAL);
  corners.forEach((c, i) => { const s = i ? 1 : -1; rope(c.x, c.y, c.z, -0.42, railAt(-0.42), s * halfAt(0.42)); rope(c.x, c.y, c.z, 0.6, railAt(0.6), s * halfAt(0.6)); });
  flag(group3(g, 0.06, 1.78), 0, 0, 0, COAL, BONE);
  // Sju man: rorsman, skyttar i kastellen, folk på däck och en utkik i korgen
  vitalian(crew, -0.86, 0.69, -0.14, 'kettle'); vitalian(crew, -0.64, 0.69, 0.14, 'scarf', -0.4);
  vitalian(crew, 0.82, 0.73, 0.02, 'kettle'); vitalian(crew, 0.06, 1.64, 0.05, 'hood', 0.3).scale.setScalar(0.9);
  vitalian(crew, -0.24, 0.21, 0.17, 'hood', -0.5); vitalian(crew, 0.3, 0.21, 0.05, 'scarf', 0.4); vitalian(crew, 0.56, 0.21, 0.12, 'kettle', -0.3);
}

// Förtöjda båtar: fria vattenrutor nära hamnen, tre i rad för varje båt
function boatBerths(count) {
  const out = [], taken = new Set();
  const harbors = finishedHarbors();
  const open = (x, y) => { const t = state.tiles[y]?.[x]; return t?.terrain === 'water' && !t.building && !taken.has(t); };
  const gap = c => Math.min(...harbors.map(h => Math.hypot(h.x - c.x, h.y - c.y)));
  const spots = state.tiles.flat().filter(t => t.terrain === 'water' && !t.building).map(t => ({ x: t.x, y: t.y, d: 0 }));
  for (const s of spots) s.d = harbors.length ? gap(s) : 99;
  spots.sort((a, b) => a.d - b.d);
  for (const { x, y, d } of spots) {
    if (out.length >= count || d > 9) break;
    const along = [[1, 0], [0, 1]].find(([dx, dy]) => [-1, 0, 1].every(k => open(x + dx * k, y + dy * k)));
    if (!along) continue;
    const [dx, dy] = along;
    // En ruta fri på var sida, så att båtarna inte ligger i varandra
    for (const k of [-2, -1, 0, 1, 2]) for (const side of [-1, 0, 1]) taken.add(state.tiles[y + dy * k + dx * side]?.[x + dx * k + dy * side]);
    out.push({ x, y, dx, dy });
  }
  return out;
}

const syncShips = (() => {
  const shown = new Map(); // skepp → { g, crew, load, yaw }
  let moored = [], mooredSig = '', mooredTiles = null;
  // look: kogg, troop (egen, blå), foe (motståndarens truppskepp, rött) eller cargo
  function make(look) {
    const hull = new THREE.Group(), crew = new THREE.Group(), load = new THREE.Group();
    const bow = p => group3(p, 0, 0, 0, -Math.PI / 2); // skeppen ritas med fören mot +x men seglar mot +z
    if (look === 'kogg') drawKogg(bow(hull), bow(crew));
    else if (look === 'cargo') drawCargoBoat(bow(hull), bow(crew), bow(load));
    else drawTroopShip(bow(hull), bow(crew), bow(load), look === 'foe' ? '#a8322a' : '#2f55b8');
    const g = new THREE.Group();
    const part = (key, from) => {
      const m = new THREE.Mesh(geo(key, () => bake(from, true).still), paintMat);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    part(look, hull);
    return { g, crew: part(`${look}-crew`, crew), load: look === 'cargo' ? part('cargo-load', load) : null };
  }
  const show = (key, look) => {
    let rec = shown.get(key);
    if (!rec) {
      shown.set(key, rec = make(look));
      scene.add(rec.g);
    }
    return rec;
  };
  // De egna båtarna ligger vid hamnen när de är hemma
  function syncMoored(t) {
    const home = state.visit ? [] : (state.boats || []).filter(b => !b.left && !b.away);
    const sig = `${home.map(b => b.id)}|${state.turn}`;
    if (sig !== mooredSig || mooredTiles !== state.tiles) {
      mooredSig = sig;
      mooredTiles = state.tiles;
      const berths = home.length ? boatBerths(home.length) : [];
      moored = home.slice(0, berths.length).map((boat, i) => ({ boat, ...berths[i] }));
    }
    moored.forEach((m, i) => {
      const rec = show(m.boat, m.boat.type);
      rec.crew.visible = false;
      rec.g.position.set(W(m.x + 0.5), 0.09 + Math.sin(t * 1.3 + i * 2) * 0.012, W(m.y + 0.5));
      rec.g.rotation.set(0, Math.atan2(m.dx, m.dy), Math.sin(t * 0.9 + i) * 0.02, 'YXZ');
    });
  }
  return t => {
    const ships = state.ships || [];
    ships.forEach((ship, i) => {
      const rec = show(ship, !ship.raid && !state.visit ? 'kogg' : ship.kind === 'cargo' ? 'cargo' : state.visit ? 'troop' : 'foe');
      const at = shipPos(ship);
      const moving = ship.phase === 'in' || ship.phase === 'out';
      rec.crew.visible = moving;
      if (rec.load) rec.load.visible = ship.phase === 'out'; // tom dit, lastad hem
      rec.g.position.set(W(at.x + 0.5), 0.09 + Math.sin(t * 1.6 + i * 2) * 0.015 - at.sunk * 1.2, W(at.y + 0.5));
      const goal = Math.atan2(at.dx, at.dy);
      if (rec.yaw == null) rec.yaw = goal;
      rec.yaw += Math.atan2(Math.sin(goal - rec.yaw), Math.cos(goal - rec.yaw)) * 0.05;
      rec.g.rotation.set(at.sunk * 0.5, rec.yaw, Math.sin(t * 1.1 + i) * 0.03, 'YXZ');
    });
    syncMoored(t);
    const boats = new Set(moored.map(m => m.boat));
    for (const [key, rec] of shown) {
      if (ships.includes(key) || boats.has(key)) continue;
      shown.delete(key);
      scene.remove(rec.g);
    }
  };
})();
