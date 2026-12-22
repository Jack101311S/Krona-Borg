'use strict';
// 3D: vikingaskepp. Reglerna ligger i js/rules/ships.js.

/* Enkel modell att byta ut. Fören pekar mot +z, vattenlinjen ligger på y = 0 och skeppet är
   ungefär 1,8 rutor långt. crew är en egen grupp som göms när skeppet ligger tomt. */
function drawLongship(hull, crew) {
  const dark = '#5b3a20', wood = '#8a5a2b', deck = '#b4834a';
  box(hull, 0.42, 0.12, 1.1, wood, 0, -0.05, 0);
  box(hull, 0.34, 0.02, 1.06, deck, 0, 0.07, 0);
  for (const side of [-1, 1]) {
    box(hull, 0.04, 0.09, 1.12, dark, side * 0.21, 0.05, 0);
    for (let i = 0; i < 5; i++) {
      const shield = cyl(hull, 0.075, 0.075, 0.02, i % 2 ? '#e2b33c' : '#b3332a', side * 0.24, 0.1, -0.42 + i * 0.21, 10);
      shield.rotation.z = Math.PI / 2;
    }
  }
  // För och akter smalnar av och reser sig
  for (const end of [-1, 1]) {
    box(hull, 0.3, 0.13, 0.2, wood, 0, -0.03, end * 0.62);
    box(hull, 0.18, 0.15, 0.16, wood, 0, 0.01, end * 0.76);
    const stem = box(hull, 0.06, 0.42, 0.07, dark, 0, 0.05, end * 0.83);
    stem.rotation.x = end * 0.22;
  }
  box(hull, 0.08, 0.08, 0.16, dark, 0, 0.44, 0.91);
  cyl(hull, 0.018, 0.024, 0.95, dark, 0, 0.07, 0, 6);
  box(hull, 0.8, 0.025, 0.025, dark, 0, 0.92, 0.02);
  for (let i = 0; i < 5; i++) box(hull, 0.15, 0.5, 0.015, i % 2 ? '#f0e6cf' : '#b3332a', -0.3 + i * 0.15, 0.42, 0.03);
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 0.1 : -0.1, z = -0.4 + Math.floor(i / 2) * 0.36;
    cyl(crew, 0.045, 0.055, 0.13, i % 3 ? '#6b5136' : '#4d5a64', x, 0.09, z, 7);
    ball(crew, 0.042, '#e3b48c', x, 0.255, z);
    cone(crew, 0.046, 0.06, '#8d949b', x, 0.27, z, 7);
  }
}

const syncShips = (() => {
  const shown = new Map(); // skepp → { g, crew }
  function make() {
    const hull = new THREE.Group(), crew = new THREE.Group();
    drawLongship(hull, crew);
    const g = new THREE.Group();
    const part = (key, from) => {
      const m = new THREE.Mesh(geo(key, () => bake(from, true).still), paintMat);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    part('longship', hull);
    return { g, crew: part('longship-crew', crew) };
  }
  return t => {
    const ships = state.ships || [];
    ships.forEach((ship, i) => {
      let rec = shown.get(ship);
      if (!rec) {
        shown.set(ship, rec = make());
        scene.add(rec.g);
      }
      const at = shipPos(ship);
      const moving = ship.phase === 'in' || ship.phase === 'out';
      rec.crew.visible = moving;
      rec.g.position.set(W(at.x + 0.5), 0.09 + Math.sin(t * 1.6 + i * 2) * 0.015 - at.sunk * 1.2, W(at.y + 0.5));
      const goal = Math.atan2(at.dx, at.dy);
      if (rec.yaw == null) rec.yaw = goal;
      rec.yaw += Math.atan2(Math.sin(goal - rec.yaw), Math.cos(goal - rec.yaw)) * 0.05;
      rec.g.rotation.set(at.sunk * 0.5, rec.yaw, Math.sin(t * 1.1 + i) * 0.03, 'YXZ');
    });
    for (const [ship, rec] of shown) {
      if (ships.includes(ship)) continue;
      shown.delete(ship);
      scene.remove(rec.g);
    }
  };
})();
