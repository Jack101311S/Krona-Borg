'use strict';
// 3D: stall, Teamster, hästar och kärror. Reglerna finns inte här, bara utseendet.
// Används utifrån: MODELS.stable, MODELS.teamster, makeHorse, makeHandcart och makeWagon.

const HAY = ['#e0b648', '#d3a63c', '#ecc760'];
const OCHRE_ROOF = '#b9803a';
const HORSE_COATS = [
  { coat: '#8a5a34', mane: '#2f2018', blaze: true, socks: true },
  { coat: '#d9d4c8', mane: '#8e887c' },
  { coat: '#5b3a24', mane: '#1f1511', blaze: true, socks: true },
  { coat: '#a8703f', mane: '#3a2414', blaze: true, socks: true }
];

/* ---------- Delar ---------- */
// Rund form längs en linje. Varje snitt är [x, y, halv höjd, halv bredd].
function tube(p, cuts, color, seg = 8) {
  const at = cuts.map(c => new THREE.Vector3(c[0], c[1], 0));
  const rings = cuts.map((c, i) => {
    const d = at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize();
    return Array.from({ length: seg + 1 }, (_, k) => {
      const a = (k + 0.5) / seg * Math.PI * 2, n = Math.cos(a) * c[2];
      return new THREE.Vector3(c[0] - d.y * n, c[1] + d.x * n, -Math.sin(a) * c[3]);
    });
  });
  const cap = v => rings[0].map(() => v.clone());
  return surf(p, [cap(at[0]), ...rings, cap(at[at.length - 1])], color);
}
// Ekerhjul med axeln längs z
function spokeWheel(p, x, y, z, r, rim = '#5a3418') {
  const g = group3(p, x, y, z);
  mesh(g, geo(`rim${r}`, () => new THREE.TorusGeometry(r * 0.88, r * 0.13, 4, 14)), rim);
  for (let i = 0; i < 4; i++) cbox(g, r * 0.12, r * 1.7, 0.012, WOOD_LIGHT).rotation.z = i * Math.PI / 4;
  disc(g, r * 0.24, 0.036, rim, 0, 0, 0, 8);
  disc(g, r * 0.1, 0.044, IRON, 0, 0, 0, 6);
  return g;
}
// Kärrflak av plankor med låga sidor, längs x
function cartBed(p, len, wide, y, h) {
  for (let i = 0; i < 4; i++) box(p, len, 0.02, wide / 4 - 0.004, tone(WOOD_LIGHT, (i % 3 - 1) * 0.025), 0, y, (i - 1.5) * wide / 4);
  for (const s of [-1, 1]) {
    for (const k of [0.05, 0.55]) box(p, len, h * 0.36, 0.014, tone(BEAM, k > 0.5 ? 0.03 : 0), 0, y + 0.012 + h * k, s * wide / 2);
    for (const a of [-0.44, 0, 0.44]) box(p, 0.018, h + 0.03, 0.022, WOOD, a * len, y, s * (wide / 2 + 0.006));
  }
}
// Hästsko med öppningen uppåt, framsidan mot +z
function horseshoe(p, x, y, z, r, color) {
  mesh(p, geo(`horseshoe${r}`, () => {
    const g = new THREE.TorusGeometry(r, r * 0.27, 4, 12, Math.PI * 1.45);
    g.rotateZ(Math.PI * 0.775);
    return g;
  }), color, x, y, z).scale.z = 0.6;
}
function hayHeap(p, x, z, r, y = 0) {
  tag(ball(p, r, HAY[0], x, y + r * 0.25, z, 1), { snow: 0.3 }).scale.y = 0.7;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, c = Math.cos(a) * r, s = Math.sin(a) * r;
    strut(p, x + c * 0.6, y + r * 0.45, z + s * 0.6, x + c * 1.25, y + r * (0.25 + (i % 3) * 0.3), z + s * 1.25, 0.012, HAY[i % 3]);
  }
}
function wallLantern(p, x, y, z) {
  box(p, 0.012, 0.012, 0.05, IRON, x, y + 0.055, z - 0.02);
  tag(box(p, 0.03, 0.042, 0.03, GLASS, x, y, z), { glow: 1.2 });
  box(p, 0.038, 0.01, 0.038, IRON, x, y + 0.042, z);
}
// Vägg av liggande timmer med mörka fogar
function logWall(p, w, h, d, y, x, z, color, rows) {
  box(p, w - 0.012, h, d - 0.012, tone(color, -0.12), x, y, z);
  for (let i = 0; i < rows; i++) {
    const out = i % 2 ? 0.006 : 0;
    box(p, w + out, h / rows - 0.006, d + out, tone(color, ((i * 5) % 3 - 1) * 0.022), x, y + i * h / rows, z);
  }
}

/* ---------- Häst ---------- */
// Hästen ritas längs x med huvudet mot +x och hovarna på y = 0.
const HORSE_LEGS = [[0.12, 0.235, 0.04], [0.12, 0.235, -0.04], [-0.14, 0.24, 0.04], [-0.14, 0.24, -0.04]];
// Ett ben med höften i (0, 0, 0)
function horseLeg(p, front, look) {
  const hip = front ? 0.235 : 0.24, knee = front ? 0.015 : -0.025, foot = front ? 0.008 : -0.01, kneeY = (front ? 0.12 : 0.125) - hip;
  strut(p, 0, 0, 0, knee, kneeY, 0, 0.042, look.coat);
  strut(p, knee, kneeY + 0.008, 0, foot, 0.03 - hip, 0, 0.026, look.socks ? '#efe8da' : tone(look.coat, -0.06));
  box(p, 0.04, 0.032, 0.036, '#2b211b', foot + 0.004, -hip, 0);
}
function horseHead(g, { coat, mane, blaze }) {
  tube(g, [[0.1, 0.265, 0.07, 0.044], [0.165, 0.335, 0.058, 0.036], [0.205, 0.405, 0.043, 0.029], [0.225, 0.445, 0.036, 0.026]], coat);
  tube(g, [[0.195, 0.462, 0.028, 0.024], [0.232, 0.458, 0.04, 0.031], [0.285, 0.425, 0.032, 0.026], [0.325, 0.397, 0.024, 0.022]], coat);
  tube(g, [[0.318, 0.402, 0.024, 0.0225], [0.345, 0.384, 0.024, 0.0225], [0.356, 0.376, 0.014, 0.014]], tone(coat, -0.12));
  if (blaze) strut(g, 0.258, 0.4785, 0, 0.325, 0.4265, 0, 0.013, '#f4efe4');
  sweep(g, [[0.07, 0.325], [0.115, 0.39], [0.155, 0.455], [0.195, 0.5], [0.235, 0.495]], t => 0.03 + 0.016 * Math.sin(t * 3), mane);
  for (const s of [-1, 1]) {
    cone(g, 0.013, 0.045, coat, 0.212, 0.485, s * 0.02, 4).rotation.x = s * 0.15;
    box(g, 0.012, 0.012, 0.006, '#15100c', 0.252, 0.452, s * 0.03);
  }
}
// Kropp, hals, huvud och svans, utan ben
function horseBody(g, look, harness = false) {
  tube(g, [[-0.205, 0.262, 0.035, 0.032], [-0.18, 0.262, 0.068, 0.06], [-0.11, 0.256, 0.076, 0.07], [0, 0.246, 0.068, 0.066], [0.09, 0.254, 0.076, 0.066], [0.15, 0.268, 0.07, 0.056], [0.185, 0.272, 0.04, 0.034]], look.coat);
  sweep(g, [[-0.2, 0.29], [-0.235, 0.27], [-0.25, 0.18], [-0.24, 0.1]], t => 0.028 + 0.03 * Math.sin(t * 2.6), look.mane);
  horseHead(g, look);
  if (!harness) return;
  const strap = '#3b2415';
  tube(g, [[0.108, 0.3, 0.105, 0.062], [0.14, 0.285, 0.105, 0.062]], strap);
  tube(g, [[-0.02, 0.248, 0.076, 0.073], [0.01, 0.247, 0.076, 0.073]], strap);
  for (const s of [-1, 1]) {
    strut(g, 0.125, 0.25, s * 0.066, -0.3, 0.2, s * 0.082, 0.012, strap);
    strut(g, 0.3, 0.42, s * 0.029, 0.21, 0.45, s * 0.031, 0.008, strap);
    strut(g, 0.3, 0.415, s * 0.03, -0.02, 0.325, s * 0.03, 0.006, strap);
  }
}
// Stillastående häst som bakas in i en byggnad
function standingHorse(p, x, z, ry, look) {
  const g = group3(p, x, 0, z, ry);
  g.scale.setScalar(LIFE_SCALE);
  horseBody(g, look);
  for (const [lx, ly, lz] of HORSE_LEGS) horseLeg(group3(g, lx, ly, lz), lx > 0, look);
}

/* ---------- Hästar och kärror som rör sig ----------
   Alla tre ger { g, roll(sträcka) }. Framåt är +z och marken ligger på y = 0, precis som för figurerna.
   roll vrider hjul och ben efter hur många rutor ekipaget har rullat totalt.
   Kärrorna har också setLoad(vara, 1–4), med samma travar som i js/view3d/piles.js. setLoad(null) tömmer. */
function rollingRig() {
  const g = new THREE.Group(), inner = group3(g, 0, 0, 0, -Math.PI / 2), wheels = [], legs = [];
  g.scale.setScalar(LIFE_SCALE);
  const part = (key, draw, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(baked(key, draw), paintMat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    inner.add(m);
    return m;
  };
  return {
    g, part,
    wheel(x, r, z) { wheels.push([part(`spokeWheel${r}`, d => spokeWheel(d, 0, 0, 0, r), x, r, z), r]); },
    horse(x, coat, harness) {
      const look = HORSE_COATS[coat % HORSE_COATS.length], key = `horse${coat % HORSE_COATS.length}`;
      part(`${key}${harness ? '-harness' : ''}`, d => horseBody(d, look, harness), x);
      for (const [lx, ly, lz] of HORSE_LEGS) legs.push(part(`${key}-leg${lx > 0 ? 'F' : 'B'}`, d => horseLeg(d, lx > 0, look), x + lx, ly, lz));
    },
    loader(key, spots, y, scale) {
      const meshes = spots.map(([x, z]) => {
        const m = part('emptyLoad', () => {}, x, y, z);
        m.scale.setScalar(scale);
        m.visible = false;
        return m;
      });
      return (good, step = 1) => meshes.forEach(m => {
        m.visible = Boolean(good && PILE_LOOK[good]);
        const n = Math.max(1, Math.min(4, Math.round(step)));
        if (m.visible) m.geometry = baked(`pile-${good}-${n}`, d => PILE_LOOK[good](d, n));
      });
    },
    roll(way) {
      const distance = way / LIFE_SCALE; // i ekipagets egna mått
      for (const [m, r] of wheels) m.rotation.z = -distance / r;
      // Diagonala ben går i takt
      legs.forEach((m, i) => { m.rotation.z = Math.sin(distance * 13 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.42; });
    }
  };
}
// Lös häst. coat väljer färg i HORSE_COATS.
function makeHorse(coat = 0) {
  const rig = rollingRig();
  rig.horse(0, coat, false);
  return { g: rig.g, roll: rig.roll };
}
// Släpkärra. Origo är där den som drar står; kärran hänger bakom.
function makeHandcart() {
  const rig = rollingRig(), at = -0.27;
  rig.part('handcart', d => {
    const g = group3(d, at);
    cartBed(g, 0.28, 0.17, 0.095, 0.05);
    strut(g, -0.02, 0.085, -0.12, -0.02, 0.085, 0.12, 0.018, IRON);
    for (const s of [-1, 1]) {
      strut(g, 0.05, 0.095, s * 0.075, 0.34, 0.115, s * 0.075, 0.017, WOOD);
      strut(g, 0.12, 0.1, s * 0.065, 0.13, 0.035, s * 0.065, 0.014, WOOD);
    }
    strut(g, 0.335, 0.115, -0.08, 0.335, 0.115, 0.08, 0.015, WOOD);
  });
  for (const s of [-1, 1]) rig.wheel(at - 0.02, 0.085, s * 0.115);
  const setLoad = rig.loader('handcart', [[at - 0.01, 0]], 0.115, 0.75);
  return { g: rig.g, roll: rig.roll, setLoad };
}
// Hästkärra med kusk och häst. Origo är mitt i ekipaget, som är drygt en ruta långt.
function makeWagon(coat = 0) {
  const rig = rollingRig(), at = -0.3;
  rig.part('wagon', d => {
    const g = group3(d, at);
    cartBed(g, 0.52, 0.24, 0.135, 0.09);
    for (const s of [-1, 1]) {
      box(g, 0.016, 0.08, 0.23, BEAM, s * 0.255, 0.15);
      strut(g, 0.25, 0.135, s * 0.08, 0.72, 0.23, s * 0.085, 0.016, WOOD);
      box(g, 0.03, 0.09, 0.018, WOOD, 0.18, 0.15, s * 0.09);
    }
    for (const a of [-0.16, 0.17]) {
      strut(g, a, 0.1, -0.15, a, 0.1, 0.15, 0.02, IRON);
      box(g, 0.05, 0.035, 0.2, WOOD, a, 0.105);
    }
    box(g, 0.06, 0.02, 0.22, WOOD_LIGHT, 0.18, 0.24);
    // Kusken sitter på bänken med tyglarna i händerna
    oarsman(g, 0.17, 0.26, 0, '#8c3b52', false);
    for (const s of [-1, 1]) {
      box(g, 0.075, 0.03, 0.03, '#4a4038', 0.205, 0.26, s * 0.022);
      strut(g, 0.175, 0.345, s * 0.036, 0.255, 0.315, s * 0.026, 0.022, '#8c3b52');
      strut(g, 0.255, 0.315, s * 0.026, 0.54, 0.325, s * 0.03, 0.006, '#3b2415');
    }
  });
  for (const s of [-1, 1]) {
    rig.wheel(at - 0.16, 0.11, s * 0.15);
    rig.wheel(at + 0.17, 0.095, s * 0.15);
  }
  rig.horse(at + 0.56, coat, true);
  const setLoad = rig.loader('wagon', [[at - 0.15, 0], [at + 0.045, 0]], 0.155, 0.85);
  return { g: rig.g, roll: rig.roll, setLoad };
}
// Parkerad släpkärra med last, inbakad i en byggnad
function parkedCart(p, x, z, ry) {
  const g = group3(p, x, 0, z, ry);
  g.scale.setScalar(LIFE_SCALE);
  cartBed(g, 0.28, 0.17, 0.095, 0.06);
  strut(g, -0.02, 0.085, -0.12, -0.02, 0.085, 0.12, 0.018, IRON);
  for (const s of [-1, 1]) {
    spokeWheel(g, -0.02, 0.085, s * 0.115, 0.085);
    strut(g, 0.05, 0.095, s * 0.07, 0.34, 0.14, s * 0.06, 0.017, WOOD);
    strut(g, 0.13, 0.1, s * 0.065, 0.14, 0, s * 0.065, 0.014, WOOD);
  }
  strut(g, 0.33, 0.139, -0.06, 0.33, 0.139, 0.06, 0.015, WOOD);
  sackAt(g, -0.08, -0.035, '#e3d4ae', 0.105);
  sackAt(g, 0.03, -0.03, '#d6c294', 0.105);
  sackAt(g, -0.03, 0.04, '#e3d4ae', 0.105);
  barrel(g, 0.075, 0.03, 0.115, 0.8);
}

/* ---------- Byggnader ---------- */
// Teamster (2×1): kontorshus med vagnshjul på gaveln och ett öppet vagnslider
MODELS.teamster = (g, anim) => {
  const cx = -0.6, cz = -0.1, trim = '#5a3418';
  box(g, 0.62, 0.26, 0.62, STONE_MID, cx, 0, cz);
  blocks(g, 0.62, 0.26, 0.62, 0, cx, cz, STONE_DARK, 16, 5);
  timberStorey(g, 0.68, 0.28, 0.68, 0.26, cx, cz);
  shingleRoof(group3(g, cx, 0, cz, Math.PI / 2), 0.66, 0.7, 0.4, 0.54, OCHRE_ROOF, PLASTER, 0, 0, { rows: 5, cols: 7 });
  gate(g, cx, 0, 0.215, 0.15, 0.13, WOOD);
  wallLantern(g, cx + 0.16, 0.17, 0.245);
  for (const s of [-1, 1]) {
    strut(g, cx + s * 0.38, 0.525, 0.275, cx, 0.97, 0.275, 0.028, WOOD);
    win(g, cx + s * 0.19, 0.35, 0.243, { w: 0.07, h: 0.09, trim, glass: GLASS, glow: 0.7 });
    win(g, cx - 0.343, 0.35, cz + s * 0.15, { w: 0.07, h: 0.09, ry: -Math.PI / 2, trim, glass: GLASS, glow: 0.5 });
  }
  spokeWheel(g, cx, 0.665, 0.275, 0.135);
  chimney(g, anim, cx - 0.2, 0.66, cz - 0.2, 0.3);
  // Lidret
  logWall(g, 1.14, 0.4, 0.05, 0, 0.33, -0.4, BEAM, 6);
  logWall(g, 0.05, 0.4, 0.6, 0, 0.9, -0.12, BEAM, 6);
  for (const x of [-0.2, 0.34, 0.9]) {
    box(g, 0.055, 0.42, 0.055, WOOD, x, 0, 0.17);
    box(g, 0.09, 0.04, 0.09, STONE_MID, x, 0, 0.17);
    if (x < 0.9) strut(g, x, 0.29, 0.17, x + 0.12, 0.41, 0.17, 0.026, WOOD);
    if (x > 0) strut(g, x, 0.29, 0.17, x - 0.12, 0.41, 0.17, 0.026, WOOD);
  }
  box(g, 1.18, 0.045, 0.055, WOOD, 0.33, 0.4, 0.17);
  shingleRoof(g, 1.1, 0.64, 0.24, 0.43, OCHRE_ROOF, BEAM, 0.36, -0.12, { over: 0.045, rows: 4, cols: 11 });
  parkedCart(g, 0.05, -0.04, -Math.PI / 2);
  spokeWheel(g, 0.3, 0.12, -0.34, 0.115).rotation.x = -0.18; // reservhjul lutade mot väggen
  spokeWheel(g, 0.4, 0.1, -0.3, 0.095).rotation.x = -0.25;
  crate(g, 0.56, -0.24, 0.15, 0, 0.05);
  crate(g, 0.74, -0.22, 0.15, 0, -0.08);
  crate(g, 0.64, -0.23, 0.13, 0.135, 0.2);
  crate(g, 0.77, -0.03, 0.13, 0, 0.15);
  sackAt(g, 0.58, -0.06);
  sackAt(g, 0.65, 0, '#d6c294');
  barrel(g, 0.5, 0.03, 0, 1.2);
  barrel(g, -0.13, 0.3, 0, 1.2);
  sackAt(g, -0.05, 0.33);
  for (const s of [-1, 1]) box(g, 0.022, 0.004, 0.3, '#a88e6c', 0.05 + s * 0.115, 0.001, 0.33); // hjulspår
};

// Stall (2×2): låg timmerlänga med fyra boxar, hölada i vinkel och en stallplan framför
MODELS.stable = g => {
  const shingle = '#7d6a52', timber = '#8a5a34', plank = '#b9803a', z = -0.58, front = -0.28;
  box(g, 2, 0.014, 2, '#c3a570');
  blocks(g, 1.42, 0.07, 0.6, 0, 0.26, z, STONE_MID, 12, 3);
  box(g, 1.4, 0.06, 0.62, STONE_MID, 0.26, 0, z);
  logWall(g, 1.36, 0.5, 0.56, 0.06, 0.26, z, timber, 7);
  shingleRoof(g, 1.36, 0.6, 0.3, 0.57, shingle, timber, 0.26, z, { over: 0.035, rows: 5, cols: 13 });
  // Boxarna: halvdörrar där hästarna tittar ut. Den tredje boxen är tom.
  [-0.24, 0.09, 0.42, 0.75].forEach((x, i) => {
    box(g, 0.25, 0.46, 0.02, '#241710', x, 0.04, front - 0.004);
    for (let k = 0; k < 4; k++) box(g, 0.062, 0.2, 0.03, tone(plank, ((k * 3 + i) % 3 - 1) * 0.03), x - 0.096 + k * 0.064, 0.03, front + 0.014);
    for (const y of [0.05, 0.19]) box(g, 0.26, 0.022, 0.012, WOOD, x, y, front + 0.034);
    strut(g, x - 0.11, 0.065, front + 0.034, x + 0.11, 0.195, front + 0.034, 0.018, WOOD);
    box(g, 0.02, 0.03, 0.014, IRON, x + 0.1, 0.12, front + 0.042);
    box(g, 0.27, 0.016, 0.045, WOOD_LIGHT, x, 0.23, front + 0.014);
    if (i !== 2) {
      const head = group3(g, x, 0, front - 0.17 * LIFE_SCALE, -Math.PI / 2);
      head.scale.setScalar(LIFE_SCALE);
      horseHead(head, HORSE_COATS[i % 3]);
    }
  });
  hayHeap(g, 0.42, front - 0.02, 0.075, 0.2);
  // Hästtäcke över den tomma boxens dörr
  box(g, 0.13, 0.012, 0.07, RED, 0.36, 0.245, front + 0.014);
  box(g, 0.13, 0.12, 0.012, RED, 0.36, 0.135, front + 0.046);
  box(g, 0.13, 0.02, 0.014, GOLD, 0.36, 0.15, front + 0.047);
  for (const x of [-0.41, -0.075, 0.255, 0.585, 0.92]) {
    box(g, 0.05, 0.56, 0.045, WOOD, x, 0, front + 0.012);
    box(g, 0.075, 0.05, 0.07, STONE_MID, x, 0, front + 0.012);
  }
  box(g, 1.4, 0.055, 0.045, WOOD, 0.26, 0.515, front + 0.012);
  for (const x of [-0.41, 0.255, 0.92]) horseshoe(g, x, 0.4, front + 0.038, 0.021, '#c9ced6');
  for (const x of [-0.075, 0.585]) wallLantern(g, x, 0.34, front + 0.075);
  // Höladan
  const hx = -0.665;
  logWall(g, 0.5, 0.7, 0.05, 0, hx, -0.84, timber, 9);
  logWall(g, 0.05, 0.7, 1.08, 0, hx - 0.23, -0.32, timber, 9);
  logWall(g, 0.05, 0.7, 0.5, 0, hx + 0.23, -0.6, timber, 9);
  for (const s of [-1, 1]) {
    for (const q of [-0.05, 0.22]) {
      box(g, 0.055, 0.7, 0.055, WOOD, hx + s * 0.23, 0, q);
      box(g, 0.085, 0.05, 0.085, STONE_MID, hx + s * 0.23, 0, q);
    }
    strut(g, hx + s * 0.22, 0.54, 0.22, hx + s * 0.08, 0.69, 0.22, 0.03, WOOD);
    strut(g, hx + s * 0.32, 0.665, 0.29, hx, 1.08, 0.29, 0.026, WOOD);
  }
  box(g, 0.52, 0.045, 0.05, WOOD, hx, 0.67, 0.22);
  strut(g, hx + 0.23, 0.55, 0.2, hx + 0.23, 0.69, 0.07, 0.028, WOOD);
  shingleRoof(group3(g, hx, 0, -0.31, Math.PI / 2), 1.1, 0.54, 0.34, 0.7, shingle, timber, 0, 0, { over: 0.04, rows: 5, cols: 10 });
  horseshoe(g, hx, 0.84, 0.255, 0.068, GOLD);
  for (let i = 0; i < 3; i++) box(g, 0.4 - i * 0.02, 0.13, 0.84 - i * 0.09, HAY[i], hx, i * 0.13, -0.38 - i * 0.045);
  hayHeap(g, hx, -0.22, 0.19, 0.36);
  hayHeap(g, hx, -0.5, 0.2, 0.38);
  hayHeap(g, hx + 0.08, 0.14, 0.09);
  const ladder = group3(g, hx - 0.13, 0, 0.1);
  for (const s of [-1, 1]) strut(ladder, s * 0.05, 0, 0.06, s * 0.05, 0.48, -0.06, 0.016, WOOD_LIGHT);
  for (let i = 1; i < 6; i++) strut(ladder, -0.05, i * 0.08, 0.06 - i * 0.02, 0.05, i * 0.08, 0.06 - i * 0.02, 0.013, WOOD_LIGHT);
  // Högaffel
  strut(g, hx + 0.2, 0, 0.31, hx + 0.225, 0.34, 0.255, 0.013, WOOD_LIGHT);
  for (const s of [-1, 0, 1]) strut(g, hx + 0.222 + s * 0.02, 0.33, 0.257, hx + 0.228 + s * 0.022, 0.41, 0.245, 0.007, IRON);
  // Vattenho av sten och en hink
  const tx = -0.62, tz = 0.62;
  box(g, 0.46, 0.03, 0.17, STONE_DARK, tx, 0, tz);
  for (const s of [-1, 1]) {
    box(g, 0.46, 0.1, 0.028, s > 0 ? STONE_MID : STONE, tx, 0.02, tz + s * 0.071);
    box(g, 0.028, 0.1, 0.17, STONE, tx + s * 0.216, 0.02, tz);
  }
  box(g, 0.42, 0.09, 0.13, WATER, tx, 0.01, tz);
  cyl(g, 0.045, 0.035, 0.075, WOOD_LIGHT, -0.31, 0.012, 0.66, 8);
  cyl(g, 0.047, 0.045, 0.012, IRON, -0.31, 0.055, 0.66, 8);
  cyl(g, 0.036, 0.036, 0.004, WATER, -0.31, 0.086, 0.66, 8);
  // Bom med en bunden häst och en sadel
  for (const x of [0.1, 0.8]) {
    box(g, 0.042, 0.22, 0.042, WOOD, x, 0, 0.72);
    box(g, 0.052, 0.016, 0.052, WOOD_LIGHT, x, 0.22, 0.72);
  }
  strut(g, 0.04, 0.185, 0.72, 0.86, 0.185, 0.72, 0.03, WOOD_LIGHT);
  standingHorse(g, 0.4, 0.5, -0.35, HORSE_COATS[3]);
  strut(g, 0.618, 0.3, 0.59, 0.63, 0.2, 0.715, 0.008, '#e3d4ae');
  const saddle = group3(g, 0.24, 0.2, 0.72);
  box(saddle, 0.12, 0.012, 0.09, '#5b2f1a');
  box(saddle, 0.02, 0.035, 0.07, '#5b2f1a', -0.05, 0.01);
  for (const s of [-1, 1]) {
    box(saddle, 0.1, 0.08, 0.012, '#6d3a20', 0, -0.07, s * 0.045);
    box(saddle, 0.012, 0.05, 0.008, IRON, 0, -0.12, s * 0.052);
  }
  for (let i = 0; i < 16; i++) box(g, 0.06, 0.005, 0.01, HAY[i % 3], -0.35 + (i * 0.37 % 1.25), 0.014, -0.18 + (i * 0.23 % 0.5)).rotation.y = i * 1.9;
  bush(g, 0.92, 0.92, 0.05);
  bush(g, -0.92, 0.9, 0.045);
};
Object.assign(HEIGHT, { stable: 1.15, teamster: 1.05 });
Object.assign(BUILD_LOOK, { stable: { ownGround: true }, teamster: { h: 1.0, fill: 0.93, pad: '#bda987' } });
