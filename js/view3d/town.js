'use strict';
// 3D: stadens torg, statyer, stora marknad och stora bageri.
// Ryttarstatyn lånar hästens kropp från js/view3d/stable.js.

/* ---------- Delar ---------- */
// Kringla i XY-planet, r är halva bredden
function pretzel(p, r, x, y, z, color = '#c97a22') {
  mesh(p, geo(`pretzel${r}`, () => {
    const half = [[-0.42, -0.62], [-0.1, -0.12], [0.1, 0.12], [0.3, 0.52], [0.68, 0.58], [0.9, 0.15], [0.62, -0.45], [0, -0.74]];
    const line = [...half, ...half.slice(0, -1).reverse().map(([a, b]) => [-a, b])];
    // Ändarna korsar varandra på var sitt djup
    const points = line.map(([a, b], i) => new THREE.Vector3(a * r, b * r, (i < 3 ? 1 : i > 11 ? -1 : 0) * r * 0.09));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), r > 0.1 ? 40 : 20, r * 0.15, r > 0.1 ? 6 : 4, false);
  }), color, x, y, z);
}
function loaf(p, x, y, z, s = 1, ry = 0, color = '#d99335') {
  const g = group3(p, x, y, z, ry);
  g.scale.setScalar(s);
  ball(g, 0.05, color, 0, 0.034, 0, s > 0.8 ? 1 : 0).scale.set(1.5, 0.75, 0.85);
  if (s > 0.8) for (const a of [-0.03, 0.005, 0.04]) cbox(g, 0.01, 0.012, 0.04, '#f3d08a', a, 0.066 - Math.abs(a) * 0.15, 0).rotation.y = 0.5;
}
// Sockel med trappsteg, list och skylt framåt. Ger höjden där statyn står.
function plinth(p, w, d, h, seed) {
  box(p, w + 0.26, 0.05, d + 0.26, STONE_DARK);
  box(p, w + 0.13, 0.05, d + 0.13, STONE_MID, 0, 0.05);
  box(p, w + 0.05, 0.04, d + 0.05, STONE_LIGHT, 0, 0.1);
  box(p, w, h - 0.02, d, STONE, 0, 0.12);
  blocks(p, w, h - 0.06, d, 0.14, 0, 0, STONE, 12, seed);
  box(p, w + 0.04, 0.025, d + 0.04, STONE_MID, 0, 0.1 + h);
  tag(box(p, w + 0.08, 0.035, d + 0.08, STONE_LIGHT, 0, 0.125 + h), { snow: 0.6 });
  box(p, 0.2, 0.1, 0.018, '#8a6a24', 0, 0.08 + h / 2, d / 2 + 0.004);
  box(p, 0.18, 0.08, 0.024, GOLD, 0, 0.09 + h / 2, d / 2 + 0.004);
  for (const y of [0.11, 0.13, 0.15]) box(p, y > 0.12 && y < 0.14 ? 0.13 : 0.1, 0.007, 0.028, '#8a6a24', 0, y - 0.005 + h / 2, d / 2 + 0.004);
  return 0.16 + h;
}
// Krona med taggar och stenar
function crown(p, x, y, z, r, color = GOLD) {
  cyl(p, r * 1.12, r, r * 0.55, color, x, y, z, 10);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.95, pz = z + Math.sin(a) * r * 0.95;
    cone(p, r * 0.27, r * 0.75, color, px, y + r * 0.5, pz, 4);
    ball(p, r * 0.13, color, px, y + r * 1.3, pz);
  }
}
function flowerBed(p, x, z, w, d, colors, seed) {
  const rand = seeded(seed);
  box(p, w, 0.03, d, '#5b8f35', x, 0, z);
  for (let i = 0; i < Math.round(w * d * 420); i++) {
    ball(p, 0.017, colors[i % colors.length], x + (rand() - 0.5) * (w - 0.03), 0.034 + rand() * 0.012, z + (rand() - 0.5) * (d - 0.03));
  }
}

/* ---------- Statyer ---------- */
// Ryttarkungen (1×1): krönt kung på stegrande häst i ärgad brons
MODELS.rider = g => {
  const bronze = '#5f9b86', light = '#74b39c', dark = '#467a69';
  const top = plinth(g, 0.6, 0.32, 0.36, 21);
  for (const s of [-1, 1]) flowerBed(g, 0, s * 0.385, 0.62, 0.07, [RED, GOLD, '#f6f1e2'], 5 + s);
  const h = group3(g, -0.03, top, 0);
  h.scale.setScalar(1.35);
  box(h, 0.4, 0.022, 0.17, dark);
  rockBlock(h, seeded(4), -0.13, 0.02, 0, 0.07, 0.02, dark);
  // Hästens kropp reser sig kring höften
  const hip = [-0.13, 0.215], lean = 0.62;
  const rear = group3(h, hip[0], hip[1], 0);
  rear.rotation.z = lean;
  const b = group3(rear, 0.14, -0.245, 0);
  horseBody(b, { coat: light, mane: dark });
  for (const s of [-1, 1]) {
    const z = s * 0.045;
    // Bakben: lår, has och hov
    strut(h, hip[0] + 0.01, hip[1] + 0.02, z, hip[0] + 0.05, 0.125, z * 1.1, 0.06, light);
    strut(h, hip[0] + 0.05, 0.135, z * 1.1, hip[0] - 0.005, 0.085, z * 1.1, 0.034, light);
    strut(h, hip[0] - 0.005, 0.09, z * 1.1, hip[0] + 0.02, 0.03, z * 1.1, 0.028, bronze);
    box(h, 0.045, 0.03, 0.038, dark, hip[0] + 0.03, 0.02, z * 1.1);
    // Framben: uppdragna, det ena högre än det andra
    const k = s > 0 ? 0.03 : -0.02;
    strut(b, 0.13, 0.225, z, 0.225, 0.185 + k, z, 0.042, light);
    strut(b, 0.225, 0.19 + k, z, 0.185, 0.095 + k, z, 0.028, bronze);
    box(b, 0.036, 0.03, 0.036, dark, 0.18, 0.068 + k, z);
    // Tyglar
    strut(b, 0.305, 0.4, s * 0.026, 0.11, 0.38, s * 0.03, 0.007, dark);
  }
  // Sadeltäcke med guldkant
  for (const s of [-1, 1]) {
    const c = cbox(b, 0.13, 0.12, 0.012, dark, -0.02, 0.265, s * 0.074);
    c.rotation.x = s * -0.12;
    cbox(b, 0.13, 0.014, 0.016, GOLD, -0.02, 0.21, s * 0.081);
  }
  // Kungen sitter rak
  const k = group3(h, hip[0] + 0.075, hip[1] + 0.13, 0);
  for (const s of [-1, 1]) {
    strut(k, 0, 0.03, s * 0.035, 0.075, -0.025, s * 0.085, 0.045, bronze);
    strut(k, 0.075, -0.02, s * 0.085, 0.05, -0.12, s * 0.092, 0.034, dark);
    box(k, 0.06, 0.022, 0.03, dark, 0.062, -0.14, s * 0.092);
  }
  cyl(k, 0.056, 0.05, 0.13, bronze, 0, 0.03, 0, 8);
  cyl(k, 0.054, 0.054, 0.016, GOLD, 0, 0.045, 0, 8);
  cyl(k, 0.03, 0.062, 0.03, light, 0, 0.155, 0, 8);
  ball(k, 0.044, light, 0.004, 0.222, 0, 1);
  cone(k, 0.032, 0.06, dark, 0.03, 0.15, 0, 5).rotation.z = Math.PI - 0.3; // skägg
  box(k, 0.014, 0.014, 0.012, light, 0.045, 0.215, 0);
  crown(k, 0, 0.246, 0, 0.042);
  // Mantel som fladdrar bakåt
  const cape = [0, 0.33, 0.66, 1].map(t => [-1, -0.33, 0.33, 1].map(u =>
    new THREE.Vector3(-0.045 - t * 0.17 - 0.012 * (1 - u * u), 0.165 - t * 0.21 + 0.022 * Math.sin(t * 5), u * (0.055 + t * 0.055) + 0.012 * Math.sin(t * 6))));
  surf(k, cape, dark, { double: true });
  strut(k, ...cape[3][0].toArray(), ...cape[3][3].toArray(), 0.014, GOLD);
  // Höjt svärd och tygelhand
  strut(k, 0, 0.145, 0.05, -0.045, 0.2, 0.105, 0.034, bronze);
  strut(k, -0.045, 0.195, 0.105, -0.055, 0.28, 0.11, 0.028, light);
  strut(k, -0.055, 0.27, 0.11, -0.115, 0.56, 0.115, 0.02, GOLD);
  strut(k, -0.105, 0.3, 0.11, -0.02, 0.318, 0.11, 0.016, GOLD);
  strut(k, 0, 0.145, -0.05, 0.055, 0.09, -0.07, 0.032, bronze);
  strut(k, 0.055, 0.09, -0.07, 0.115, 0.1, -0.02, 0.026, light);
};

// Väktaren (1×1): riddare i ljus sten med händerna på svärdet
MODELS.guardian = g => {
  const S = '#dedbd0', D = '#bdbab0', deep = '#8f8d85';
  const top = plinth(g, 0.38, 0.38, 0.24, 8);
  for (const [x, z] of [[-0.4, 0.4], [0.4, 0.4], [-0.4, -0.4], [0.4, -0.4]]) flowerBed(g, x, z, 0.12, 0.12, ['#f6f1e2', '#7fa8dc', GOLD], 30 + x * 10 + z * 3);
  const k = group3(g, 0, top, 0);
  k.scale.setScalar(1.45);
  cyl(k, 0.125, 0.135, 0.022, D, 0, 0, 0, 10);
  // Mantel med veck
  for (let i = 0; i < 7; i++) {
    const u = i / 6 * 2 - 1;
    strut(k, u * 0.07, 0.41, -0.05 + u * u * 0.02, u * 0.125, 0.022, -0.075 + u * u * 0.055, 0.042, i % 2 ? D : tone(D, -0.045));
  }
  for (const s of [-1, 1]) {
    box(k, 0.056, 0.09, 0.062, S, s * 0.044, 0.03, 0.02);
    ball(k, 0.036, D, s * 0.044, 0.125, 0.032, 1);
    box(k, 0.062, 0.07, 0.066, S, s * 0.044, 0.13, 0.018);
    box(k, 0.056, 0.028, 0.075, S, s * 0.044, 0.018, 0.04);
    cone(k, 0.024, 0.045, S, s * 0.044, 0.012, 0.085, 4).rotation.x = Math.PI / 2;
  }
  // Våffelrock med korsad list och bälte
  cyl(k, 0.082, 0.108, 0.1, D, 0, 0.165, 0.008, 10);
  for (let i = -2; i <= 2; i++) box(k, 0.03, 0.095, 0.012, S, i * 0.036, 0.165, 0.1 - Math.abs(i) * 0.014);
  box(k, 0.165, 0.15, 0.1, S, 0, 0.265, 0.008);
  box(k, 0.13, 0.12, 0.02, S, 0, 0.285, 0.056);
  box(k, 0.172, 0.024, 0.112, deep, 0, 0.255, 0.008);
  box(k, 0.034, 0.034, 0.014, GOLD, 0, 0.25, 0.066);
  for (const s of [-1, 1]) {
    ball(k, 0.05, S, s * 0.105, 0.395, 0.008, 1).scale.set(1, 0.85, 1.05);
    cyl(k, 0.046, 0.05, 0.014, D, s * 0.11, 0.362, 0.008, 8);
    strut(k, s * 0.114, 0.375, 0.01, s * 0.116, 0.295, 0.045, 0.04, S);
    ball(k, 0.026, D, s * 0.116, 0.295, 0.045, 1);
    strut(k, s * 0.114, 0.295, 0.05, s * 0.018, 0.272, 0.118, 0.036, S);
    ball(k, 0.026, D, s * 0.014, 0.27 + s * 0.012, 0.12, 1);
  }
  // Hjälm med visir och plym
  cyl(k, 0.05, 0.062, 0.024, D, 0, 0.415, 0.008, 10);
  cyl(k, 0.048, 0.052, 0.085, S, 0, 0.435, 0.008, 10);
  lathe(k, [[0.049, 0], [0.04, 0.03], [0.018, 0.052], [0, 0.056]], S, 0, 0.52, 0.008, 10);
  box(k, 0.078, 0.012, 0.03, '#3f3e3b', 0, 0.49, 0.042);
  box(k, 0.014, 0.085, 0.02, D, 0, 0.437, 0.052);
  for (const s of [-1, 1]) for (const y of [0.45, 0.466]) box(k, 0.016, 0.006, 0.014, '#5b5a55', s * 0.022, y, 0.05);
  sweep(group3(k, 0, 0, 0.008, Math.PI / 2), [[-0.02, 0.57], [0.03, 0.6], [0.075, 0.57], [0.085, 0.5]], t => 0.03 + 0.02 * Math.sin(t * 3), D);
  // Svärdet
  box(k, 0.03, 0.215, 0.012, S, 0, 0.022, 0.124);
  box(k, 0.008, 0.18, 0.016, deep, 0, 0.04, 0.124);
  box(k, 0.125, 0.02, 0.022, D, 0, 0.226, 0.124);
  for (const s of [-1, 1]) ball(k, 0.014, D, s * 0.063, 0.236, 0.124);
  box(k, 0.018, 0.07, 0.018, deep, 0, 0.24, 0.124);
  ball(k, 0.02, GOLD, 0, 0.32, 0.124, 1);
  // Skölden med en krona
  const shield = group3(k, 0.16, 0.02, 0.055, 0.35);
  shield.rotation.x = -0.1;
  const plate = (s, depth, color, z) => mesh(shield, geo(`heater${s},${depth}`, () => new THREE.ExtrudeGeometry(new THREE.Shape(
    [[-0.078, 0.25], [0.078, 0.25], [0.078, 0.13], [0.05, 0.05], [0, 0], [-0.05, 0.05], [-0.078, 0.13]].map(([a, b]) => new THREE.Vector2(a * s, 0.13 + (b - 0.13) * s))),
  { depth, bevelEnabled: false })), color, 0, 0, z);
  plate(1, 0.018, D, 0);
  plate(0.84, 0.024, S, 0);
  box(shield, 0.07, 0.022, 0.012, GOLD, 0, 0.125, 0.026);
  for (const a of [-0.027, 0, 0.027]) cone(shield, 0.013, 0.038, GOLD, a, 0.145, 0.03, 4);
};

/* ---------- Stort bageri (2×1) ----------
   Bakhus med jättekringla och brödlucka till vänster, öppen ugnshall med två kupolugnar till höger. */
MODELS.bigbakery = (g, anim) => {
  const wall = '#f0d3a0', tile = '#d9602f', clay = '#d98a5c', brick = '#b4573a', trim = '#5a3418';
  const cx = -0.5, cz = -0.08, front = cz + 0.36;
  box(g, 0.86, 0.05, 0.76, STONE_DARK, cx, 0, cz);
  blocks(g, 0.86, 0.06, 0.76, 0, cx, cz, STONE_DARK, 14, 12);
  timberStorey(g, 0.82, 0.42, 0.72, 0.05, cx, cz, wall);
  shingleRoof(group3(g, cx, 0, cz, Math.PI / 2), 0.72, 0.84, 0.52, 0.47, tile, wall, 0, 0, { rows: 6, cols: 7 });
  for (const s of [-1, 1]) strut(g, cx + s * 0.45, 0.455, front + 0.035, cx, 1.01, front + 0.035, 0.032, WOOD);
  pretzel(g, 0.17, cx, 0.655, front + 0.045);
  gate(g, -0.75, 0.05, front, 0.14, 0.17, WOOD);
  box(g, 0.2, 0.05, 0.09, STONE_MID, -0.75, 0, front + 0.045);
  wallLantern(g, -0.625, 0.27, front + 0.04);
  for (const s of [-1, 1]) win(g, cx - 0.413, 0.2, cz + s * 0.17, { w: 0.09, h: 0.12, ry: -Math.PI / 2, trim, glass: GLASS, glow: 0.6 });
  // Brödluckan
  box(g, 0.36, 0.19, 0.016, trim, -0.34, 0.18, front);
  tag(box(g, 0.32, 0.15, 0.022, '#e8a444', -0.34, 0.2, front), { glow: 0.45 });
  box(g, 0.32, 0.01, 0.026, WOOD, -0.34, 0.285, front + 0.002);
  for (let i = 0; i < 4; i++) loaf(g, -0.45 + i * 0.075, 0.293, front + 0.014, 0.5, 0.2, i % 2 ? '#c97a22' : '#e0a24a');
  box(g, 0.42, 0.028, 0.17, WOOD_LIGHT, -0.34, 0.165, front + 0.09);
  for (const s of [-1, 1]) strut(g, -0.34 + s * 0.17, 0.05, front + 0.01, -0.34 + s * 0.17, 0.17, front + 0.15, 0.022, WOOD);
  for (let i = 0; i < 3; i++) loaf(g, -0.47 + i * 0.1, 0.193, front + 0.1, 0.85, Math.PI / 2 - 0.15, ['#d99335', '#b8691f', '#e0a24a'][i]);
  pretzel(g, 0.035, -0.18, 0.225, front + 0.12);
  for (let i = 0; i < 6; i++) {
    const c = i % 2 ? '#f8f1e0' : RED, x = -0.5275 + i * 0.075;
    tag(cbox(g, 0.075, 0.018, 0.2, c, x, 0.415, front + 0.09), { snow: 0.7 }).rotation.x = 0.42;
    box(g, 0.075, 0.04, 0.012, c, x, 0.335, front + 0.181);
  }
  // Ugnshallen
  box(g, 1.02, 0.45, 0.05, wall, 0.44, 0, -0.42);
  box(g, 0.05, 0.45, 0.56, wall, 0.93, 0, -0.14);
  studRow(g, -0.06, 0.93, 6, 0, 0.45, -0.39, false, trim);
  for (const x of [0.425, 0.93]) {
    box(g, 0.055, 0.44, 0.055, WOOD, x, 0, 0.14);
    box(g, 0.085, 0.05, 0.085, STONE_MID, x, 0, 0.14);
    strut(g, x - 0.01, 0.31, 0.14, x - 0.12, 0.44, 0.14, 0.026, WOOD);
    if (x < 0.9) strut(g, x + 0.01, 0.31, 0.14, x + 0.12, 0.44, 0.14, 0.026, WOOD);
  }
  box(g, 1.0, 0.04, 0.05, WOOD, 0.44, 0.425, 0.14);
  shingleRoof(g, 0.98, 0.6, 0.26, 0.46, tile, tone(tile, -0.12), 0.46, -0.16, { over: 0.045, rows: 4, cols: 9 });
  for (const x of [0.18, 0.675]) {
    box(g, 0.42, 0.13, 0.44, STONE_MID, x, 0, 0.13);
    blocks(g, 0.42, 0.12, 0.44, 0.005, x, 0.13, STONE_MID, 10, Math.round(x * 100));
    box(g, 0.44, 0.02, 0.46, STONE_LIGHT, x, 0.125, 0.13);
    lathe(g, [[0.2, 0], [0.187, 0.09], [0.138, 0.165], [0.065, 0.21], [0, 0.217]], clay, x, 0.14, 0.11, 14);
    cyl(g, 0.197, 0.203, 0.022, tone(clay, -0.09), x, 0.14, 0.11, 14);
    // Tegelvalv, glöd och eld
    box(g, 0.15, 0.1, 0.09, tone(brick, -0.05), x, 0.145, 0.27);
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI;
      cbox(g, 0.032, 0.04, 0.03, tone(brick, i % 2 ? 0.06 : 0), x + Math.cos(a) * 0.078, 0.2 + Math.sin(a) * 0.062, 0.315).rotation.z = a - Math.PI / 2;
    }
    for (const s of [-1, 1]) box(g, 0.034, 0.06, 0.03, brick, x + s * 0.078, 0.145, 0.315);
    tag(box(g, 0.12, 0.085, 0.012, '#ff7a1a', x, 0.147, 0.314), { glow: 1.5 });
    tag(box(g, 0.07, 0.045, 0.016, '#ffd046', x, 0.147, 0.315), { glow: 1.8 });
    anim.flames.push({ x, y: 0.18, z: 0.335, size: 0.8 });
    chimney(g, anim, x, 0.6, -0.17, 0.4, brick);
  }
  // Bakspade, vedtrave, mjölsäckar och brödkorgar
  strut(g, 0.425, 0, 0.42, 0.425, 0.36, 0.2, 0.014, WOOD_LIGHT);
  cbox(g, 0.085, 0.12, 0.012, WOOD_LIGHT, 0.425, 0.39, 0.18).rotation.x = -0.55;
  for (const [x, z, y] of [[0.86, 0.41, 0], [0.76, 0.43, 0], [0.81, 0.42, 0.07]]) sackAt(g, x, z, y ? '#f3ead0' : '#e3d4ae', y);
  for (const x of [0.06, 0.2]) {
    basket(g, x, 0.42, 0, '#d99335', 0);
    for (let i = 0; i < 3; i++) loaf(g, x - 0.024 + i * 0.024, 0.045, 0.42, 0.62, 1.2 + i * 0.25, i % 2 ? '#b8691f' : '#e0a24a');
  }
  logPile(g, 0.62, 0, 0.43, 0.09);
  barrel(g, -0.955, 0.34, 0, 1);
};

/* ---------- Torg (2×2) ----------
   Öppen stenlagd plats. Kanterna har brunn, anslagstavla och bänkar, mitten är fri så att folk kan gå där. */
MODELS.square = g => {
  const stone = '#cbc3b0';
  box(g, 2, 0.012, 2, '#a39a86');
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
    const a = Math.abs(i - 6), b = Math.abs(j - 6), ring = Math.max(a, b);
    const color = ring === 6 ? '#8f8a7e' : a === b || ring === 3 ? '#e6dcc2' : stone;
    const size = 0.139 - (i * 5 + j * 3) % 3 * 0.003;
    box(g, size, 0.008 + (i * 3 + j * 7) % 4 * 0.0015, size, tone(color, ((i * 7 + j * 11 + i * j) % 5 - 2) * 0.017), -0.9 + i * 0.15, 0.012, -0.9 + j * 0.15);
  }
  // Brunnen med vev, rep och hink
  const w = group3(g, -0.45, 0.018, -0.42);
  cyl(w, 0.17, 0.18, 0.02, STONE_DARK, 0, 0, 0, 10);
  cyl(w, 0.13, 0.14, 0.13, STONE_DARK, 0, 0.01, 0, 10);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const a = (i + row * 0.5) / 9 * Math.PI * 2;
    box(group3(w, Math.sin(a) * 0.132, 0, Math.cos(a) * 0.132, a), 0.082, 0.036, 0.02, tone(STONE_MID, ((i * 5 + row * 3) % 4 - 1.5) * 0.025), 0, 0.02 + row * 0.041);
  }
  cyl(w, 0.152, 0.152, 0.022, STONE_LIGHT, 0, 0.143, 0, 10);
  cyl(w, 0.105, 0.105, 0.004, '#24506f', 0, 0.164, 0, 10);
  for (const s of [-1, 1]) box(w, 0.03, 0.36, 0.034, WOOD, s * 0.15, 0.02, 0);
  bigRoof(w, 0.34, 0.2, 0.11, 0.38, '#8a5a34', WOOD, 0, 0, { over: 0.045, end: 0.03, t: 0.022 });
  strut(w, -0.18, 0.31, 0, 0.18, 0.31, 0, 0.026, WOOD_LIGHT);
  strut(w, 0.18, 0.31, 0, 0.18, 0.25, 0, 0.012, IRON);
  strut(w, 0.18, 0.25, 0, 0.215, 0.25, 0, 0.012, IRON);
  box(w, 0.007, 0.075, 0.007, '#e3d4ae', 0, 0.235, 0);
  cyl(w, 0.034, 0.027, 0.055, WOOD_LIGHT, 0, 0.18, 0, 8);
  cyl(w, 0.036, 0.036, 0.008, IRON, 0, 0.215, 0, 8);
  cyl(g, 0.036, 0.028, 0.06, WOOD_LIGHT, -0.25, 0.02, -0.3, 8);
  cyl(g, 0.03, 0.03, 0.004, WATER, -0.25, 0.077, -0.3, 8);
  // Anslagstavlan
  const n = group3(g, 0.52, 0.018, -0.76);
  for (const s of [-1, 1]) {
    box(n, 0.032, 0.34, 0.032, WOOD, s * 0.17, 0, 0);
    box(n, 0.055, 0.03, 0.055, STONE_MID, s * 0.17, 0, 0);
  }
  for (let i = 0; i < 4; i++) box(n, 0.33, 0.046, 0.018, tone(WOOD_LIGHT, (i % 2) * 0.03), 0, 0.115 + i * 0.049);
  for (const [x, y, wide, high, tilt] of [[-0.105, 0.17, 0.07, 0.09, 0.06], [-0.015, 0.16, 0.075, 0.11, -0.04], [0.08, 0.15, 0.06, 0.07, 0.08], [0.1, 0.23, 0.07, 0.055, -0.05]]) {
    const paper = group3(n, x, y, 0.012);
    paper.rotation.z = tilt;
    box(paper, wide, high, 0.004, '#f6f1e2');
    for (let k = 1; k < 4; k++) if (k * 0.02 < high - 0.015) box(paper, wide * 0.7, 0.005, 0.006, '#8b8373', 0, high - k * 0.02);
    ball(paper, 0.007, RED, 0, high - 0.006, 0.004);
  }
  bigRoof(n, 0.38, 0.1, 0.055, 0.335, '#8a5a34', WOOD, 0, 0, { over: 0.035, end: 0.02, t: 0.02 });
  // Bänkar, stenpollare och några duvor
  for (const [x, z, ry] of [[0.02, -0.82, 0], [-0.84, 0.18, Math.PI / 2], [0.84, -0.12, -Math.PI / 2], [0.84, 0.36, -Math.PI / 2]]) {
    const b = group3(g, x, 0.008, z, ry);
    b.scale.setScalar(1.3);
    bench(b, 0, 0);
  }
  for (const x of [-0.89, 0.89]) for (const z of [-0.89, 0.89]) {
    cyl(g, 0.048, 0.06, 0.03, STONE_DARK, x, 0.02, z, 8);
    cyl(g, 0.036, 0.045, 0.1, STONE_MID, x, 0.05, z, 8);
    tag(ball(g, 0.044, STONE_LIGHT, x, 0.17, z, 1), { snow: 0.7 });
  }
  for (const [x, z, a] of [[-0.62, 0.62, 0.4], [-0.52, 0.7, 2.2], [-0.7, 0.72, -0.8]]) {
    const d = group3(g, x, 0.024, z, a);
    ball(d, 0.022, '#aeb6c2', 0, 0.022, 0).scale.set(1.5, 0.85, 0.85);
    ball(d, 0.012, '#7f8a9c', 0.03, 0.042, 0);
    cone(d, 0.004, 0.012, '#e8a23a', 0.043, 0.036, 0, 4).rotation.z = -Math.PI / 2;
    box(d, 0.026, 0.005, 0.016, '#7f8a9c', -0.038, 0.022, 0);
  }
};

/* ---------- Stor marknad (2×2) ----------
   Sju stånd med tygtak runt en öppen gång, utan byggnad. Vimplarna hänger från en hög stång i mitten. */
const WARES = {
  bread: (p, x, z, i) => loaf(p, x, 0.155, z, 0.72, 1.3, ['#d99335', '#b8691f', '#e0a24a'][i % 3]),
  fish: (p, x, z, i) => {
    const f = ball(p, 0.03, i % 2 ? '#c9d3d8' : '#9fb0b8', x, 0.17, z);
    f.scale.set(0.6, 0.5, 1.7);
    cone(p, 0.016, 0.026, '#8a9aa2', x, 0.16, z - 0.055, 4).rotation.x = Math.PI / 2;
  },
  fruit: (p, x, z, i) => ball(p, 0.036, ['#e0382c', '#8ac43f', '#f6a63a'][i % 3], x, 0.175, z),
  greens: (p, x, z, i) => {
    if (i % 2) ball(p, 0.042, '#7dbb4a', x, 0.18, z, 1);
    else for (const s of [-1, 0, 1]) cone(p, 0.013, 0.075, '#e8893a', x + s * 0.02, 0.15, z, 5).rotation.x = Math.PI / 2 + s * 0.05;
  },
  cloth: (p, x, z, i) => disc(p, 0.032, 0.085, ['#9a55b4', '#4297c8', '#ece5d2', '#c8443a'][i % 4], x, 0.185, z, 8),
  pots: (p, x, z, i) => lathe(p, [[0.018, 0], [0.036, 0.022], [0.03, 0.05], [0.017, 0.062], [0.022, 0.074]], ['#b4623a', '#4f7fa0', '#c98a4a'][i % 3], x, 0.155, z, 7)
};
function stallTable(p, w, ware, z) {
  for (let i = 0; i < 4; i++) box(p, (w - 0.05) / 4 - 0.004, 0.13, 0.19, tone(WOOD_LIGHT, (i % 2) * 0.03 - 0.01), (i - 1.5) * (w - 0.05) / 4, 0, z);
  box(p, w, 0.025, 0.24, BEAM, 0, 0.13, z + 0.01);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) WARES[ware](p, -w / 2 + 0.065 + i * (w - 0.13) / 4, z - 0.035 + r * 0.09, i + r * 2);
}
// Stånd med lutande randigt tak
function marketStall(p, x, z, color, ware) {
  const g = group3(p, x, 0.014, z), w = 0.54, n = 6;
  for (const s of [-1, 1]) {
    box(g, 0.03, 0.42, 0.03, BEAM, s * (w / 2 - 0.02), 0, -0.13);
    box(g, 0.03, 0.31, 0.03, BEAM, s * (w / 2 - 0.02), 0, 0.14);
    strut(g, s * (w / 2 - 0.02), 0.405, -0.13, s * (w / 2 - 0.02), 0.3, 0.14, 0.02, WOOD);
  }
  stallTable(g, w, ware, 0.04);
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? '#f8f1e0' : color, px = -w / 2 + (i + 0.5) * w / n;
    tag(cbox(g, w / n, 0.018, 0.36, c, px, 0.385, 0), { snow: 0.75 }).rotation.x = 0.34;
    box(g, w / n, 0.035, 0.012, c, px, 0.29, 0.176);
    cone(g, w / n / 2, 0.03, c, px, 0.262, 0.176, 4).rotation.set(Math.PI, 0, 0);
  }
  return g;
}
// Stånd med spetsigt tygtak
function marketTent(p, x, z, color, ware) {
  const g = group3(p, x, 0.014, z), w = 0.48;
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.028, 0.35, 0.028, BEAM, a * (w / 2 - 0.03), 0, b * 0.19);
  stallTable(g, w, ware, 0.12);
  const eave = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => new THREE.Vector3(a * (w / 2 + 0.005), 0.335, b * 0.23)), tip = new THREE.Vector3(0, 0.56, 0);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
    const from = eave[i].clone().lerp(eave[(i + 1) % 4], k / 4), to = eave[i].clone().lerp(eave[(i + 1) % 4], (k + 1) / 4);
    const sag = v => v.clone().lerp(tip, 0.45).add(new THREE.Vector3(0, -0.018, 0)), down = v => v.clone().add(new THREE.Vector3(0, -0.045, 0));
    surf(g, [[down(from), down(to)], [from, to], [sag(from), sag(to)], [tip, tip]], k % 2 ? '#f8f1e0' : color, { double: true, snow: 0.7 });
  }
  ball(g, 0.024, GOLD, 0, 0.57, 0);
  return g;
}
MODELS.bigmarket = g => {
  box(g, 2, 0.014, 2, '#cdbd97');
  for (let i = 0; i < 34; i++) {
    box(g, 0.13, 0.006, 0.1, i % 2 ? '#ddd0ad' : '#b9a87f', ((i * 37) % 19 - 9) * 0.098, 0.012, ((i * 59) % 23 - 11) * 0.08);
  }
  marketStall(g, -0.68, -0.72, RED, 'bread');
  const fish = marketTent(g, 0, -0.74, '#2f62b8', 'fish');
  marketStall(g, 0.68, -0.72, '#3f9a46', 'greens');
  marketTent(g, -0.7, -0.02, '#e2a526', 'cloth');
  marketTent(g, 0.7, -0.02, RED, 'pots');
  marketStall(g, -0.68, 0.7, '#2f62b8', 'fruit');
  const meat = marketStall(g, 0.68, 0.7, '#e2a526', 'bread');
  for (const x of [-0.12, 0, 0.12]) hangFish(fish, x, 0.27, 0.19, 0.08);
  for (const x of [-0.16, 0.16]) hangHam(meat, x, 0.27, 0.12, 0.9);
  // Stången i mitten och vimplar ut till hörnen
  cyl(g, 0.09, 0.11, 0.05, STONE_MID, 0, 0.012, -0.05, 8);
  cyl(g, 0.02, 0.028, 1.02, WOOD, 0, 0.03, -0.05, 7);
  crown(g, 0, 1.04, -0.05, 0.045);
  const colors = [RED, '#f8f1e0', '#2f62b8', '#e2a526', '#3f9a46'], N = 10;
  for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) {
    box(g, 0.03, 0.62, 0.03, WOOD, x, 0, z);
    ball(g, 0.022, GOLD, x, 0.63, z);
    const at = t => new THREE.Vector3(x * t, 0.98 - 0.38 * t - Math.sin(t * Math.PI) * 0.09, -0.05 + (z + 0.05) * t);
    for (let i = 0; i < N; i++) {
      const a = at(i / N), b = at((i + 1) / N);
      strut(g, a.x, a.y, a.z, b.x, b.y, b.z, 0.008, '#5a3418');
      const l = a.clone().lerp(b, 0.18), r = a.clone().lerp(b, 0.82), low = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.085, 0));
      surf(g, [[l, r], [low, low]], colors[(i + (x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) % 5], { double: true, snow: 0 });
    }
  }
  // Korgar, lådor, tunnor och en kärra i gången
  for (const [x, z, c] of [[-0.33, 0.33, '#e0382c'], [-0.2, 0.42, '#8ac43f'], [0.33, -0.36, '#f6a63a']]) {
    const b = group3(g, x, 0.014, z);
    b.scale.setScalar(1.25);
    basket(b, 0, 0, 0, c);
  }
  crate(g, 0.33, 0.88, 0.12, 0.014);
  crate(g, 0.33, 0.87, 0.08, 0.115, 0.8);
  barrel(g, -0.33, -0.62, 0.014, 1.2);
  barrel(g, 0.93, 0.36, 0.014);
  sackAt(g, 0.31, -0.62, '#e3d4ae', 0.014);
  sackAt(g, -0.33, 0.86, '#d6c294', 0.014);
  const c = group3(g, 0.02, 0.014, 0.62, 0.5);
  c.scale.setScalar(1.5);
  cart(c, 0, 0, 0, '#8ac43f');
};

Object.assign(HEIGHT, { square: 0.5, bigmarket: 1.1, rider: 1.7, guardian: 1.3, bigbakery: 1.15 });
Object.assign(BUILD_LOOK, {
  square: { ownGround: true }, bigmarket: { ownGround: true },
  rider: { pad: '#c9c3b0' }, guardian: { pad: '#c9c3b0' },
  bigbakery: { h: 1.15, fill: 0.96, pad: '#c3a570' }
});
