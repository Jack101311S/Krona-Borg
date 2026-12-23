'use strict';
// 3D: vikingaskepp, och allt som rör sig till sjöss. Reglerna ligger i js/rules/ships.js, egna båtar ritas i boats.js.

// Drakhuvud på böjd hals, vänt mot +x
function dragonHead(p, x, y, color, gold) {
  const g = group3(p, x, y);
  sweep(g, [[-0.13, -0.2], [0, -0.05], [0.045, 0.1], [0.03, 0.22], [0.075, 0.285]], t => 0.075 - 0.022 * t, color);
  [-0.008, 0.007, 0.002, -0.006].forEach((dx, i) => { cone(g, 0.02, 0.05, gold, dx, 0.02 + i * 0.06, 0, 4).rotation.z = 1.2; });
  const head = group3(g, 0.075, 0.285);
  head.rotation.z = -0.12;
  cbox(head, 0.1, 0.07, 0.075, color, 0.015, 0.012);
  cbox(head, 0.1, 0.034, 0.054, tone(color, 0.04), 0.095, 0.016).rotation.z = -0.12;
  cbox(head, 0.09, 0.018, 0.046, tone(color, -0.04), 0.08, -0.03).rotation.z = -0.38;
  cbox(head, 0.055, 0.02, 0.03, '#c23a2a', 0.075, -0.012).rotation.z = -0.25;
  for (const s of [-1, 1]) {
    ball(head, 0.012, gold, 0.04, 0.03, s * 0.036);
    cone(head, 0.016, 0.075, gold, -0.035, 0.035, s * 0.026, 4).rotation.z = 0.75;
    cone(head, 0.007, 0.022, '#f3ead2', 0.125, -0.012, s * 0.02, 4).rotation.z = Math.PI;
  }
}
function oarsman(p, x, y, z, tunic, helmet) {
  const g = group3(p, x, y, z);
  cyl(g, 0.03, 0.042, 0.1, tunic, 0, 0, 0, 7);
  ball(g, 0.032, '#e8b88f', 0, 0.128, 0, 1);
  if (helmet) cone(g, 0.036, 0.045, '#b9bec4', 0, 0.138, 0, 7);
  else ball(g, 0.035, '#b5702f', -0.006, 0.143, 0, 1);
  ball(g, 0.022, '#b5702f', 0.018, 0.108, 0);
}
/* Långskeppet. Fören pekar mot +z, vattenlinjen ligger på y = 0 och skrovet är 2,35 rutor långt.
   crew är en egen grupp som göms när skeppet ligger tomt. */
function drawLongship(hull, crew) {
  // Delarna ritas med fören mot +x och vrids sedan
  const g = group3(hull, 0, 0, 0, -Math.PI / 2), men = group3(crew, 0, 0, 0, -Math.PI / 2);
  const OAK = '#7a4620', GOLD = '#e9b23f', ROPE = '#d8c79c', LEN = 2.35;
  const { half, rail } = shipHull(g, { len: LEN, beam: 0.52, side: 0.19, draft: 0.1, rise: 0.24, strakes: 5, color: '#8a5426', inside: WOOD, deck: '#b98548' });
  const top = rail(1);
  const halfAt = x => half(x / (LEN / 2));
  dragonHead(g, 1.17, top, OAK, GOLD);
  sweep(g, [[-1.03, top - 0.2], [-1.17, top - 0.04], [-1.225, top + 0.12], [-1.19, top + 0.25], [-1.11, top + 0.27], [-1.085, top + 0.2], [-1.13, top + 0.17]], t => 0.075 - 0.045 * t, OAK);
  const paints = [[RED, PLASTER], ['#f2c14e', '#33527a'], ['#33527a', PLASTER], ['#2f2a28', '#f2c14e']];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const t = -0.6 + i * 0.133;
      roundShield(g, t * LEN / 2, rail(t) - 0.012, s * (half(t) + 0.03), s, ...paints[(i + (s > 0 ? 0 : 2)) % 4]);
    }
    for (let i = 0; i < 8; i++) {
      const x = -0.62 + i * 0.176, z = halfAt(x);
      strut(g, x + 0.03, 0.2, s * (z - 0.08), x - 0.1, -0.03, s * (z + 0.34), 0.013, '#c9965a');
      strut(g, x - 0.075, 0.012, s * (z + 0.26), x - 0.115, -0.055, s * (z + 0.4), 0.012, '#dcb074').scale.x = 0.034;
    }
  }
  // Tofter och roddare, med plats för masten i mitten
  for (let i = 0; i < 7; i++) {
    const x = -0.68 + i * 0.22;
    if (Math.abs(x) > 0.08) box(g, 0.05, 0.02, halfAt(x) * 1.75, tone(WOOD_LIGHT, i % 2 ? 0.03 : 0), x, 0.1);
  }
  const man = (x, y, z, ...look) => {
    const p = group3(men, x, y, z);
    p.scale.setScalar(LIFE_SCALE);
    oarsman(p, 0, 0, 0, ...look);
  };
  const tunics = ['#6d4a3a', '#4c5b46', '#7b3328', '#3f4c5e'];
  for (let i = 0; i < 6; i++) for (const n of [0, 1]) {
    const x = -0.62 + i * 0.22 + n * 0.02;
    if (Math.abs(x) > 0.09) man(x, 0.085, n ? 0.12 : -0.12, tunics[(i * 3 + n) % 4], (i + n) % 2 === 1);
  }
  man(-0.93, 0.14, 0, '#8c2f25', true);
  man(0.86, 0.13, 0, '#33415a', true);
  strut(g, -0.9, 0.34, 0.13, -1, -0.1, 0.24, 0.02, OAK); // styråran
  // Mast, segel och rep
  cyl(g, 0.017, 0.028, 1.24, BEAM, 0, 0.04, 0, 8);
  ball(g, 0.026, GOLD, 0, 1.29, 0, 1);
  disc(g, 0.012, 1.12, '#6f4420', 0.03, 1.16, 0, 7);
  const corners = squareSail(g, 0.035, 1.15, 1.06, 0.72, 0.2, ['#f4ead3', RED]);
  const rope = (...ends) => strut(g, ...ends, 0.006, ROPE);
  corners.forEach((c, i) => {
    const s = i ? 1 : -1;
    rope(c.x, c.y, c.z, -0.5, 0.2, s * 0.22);
    rope(0, 1.24, 0, -0.15, 0.2, s * 0.25);
    rope(0, 1.24, 0, 0.12, 0.2, s * 0.25);
  });
  rope(0, 1.26, 0, 1.13, top - 0.02, 0);
  rope(0, 1.26, 0, -1.12, top, 0);
  const pennant = group3(g, 0, 1.3);
  pennant.scale.setScalar(0.62);
  flag(pennant, 0, 0, 0, '#2f2a28', GOLD);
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
  // look: longship, troop (egen, blå), foe (motståndarens truppskepp, rött) eller cargo
  function make(look) {
    const hull = new THREE.Group(), crew = new THREE.Group(), load = new THREE.Group();
    if (look === 'longship') drawLongship(hull, crew);
    else {
      const part = p => group3(p, 0, 0, 0, -Math.PI / 2); // fören mot +z som långskeppet
      if (look === 'cargo') drawCargoBoat(part(hull), part(crew), part(load));
      else drawTroopShip(part(hull), part(crew), part(load), look === 'foe' ? '#a8322a' : '#2f55b8');
    }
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
      const rec = show(ship, !ship.raid && !state.visit ? 'longship' : ship.kind === 'cargo' ? 'cargo' : state.visit ? 'troop' : 'foe');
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
