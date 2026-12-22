'use strict';
// 3D: kohagen och garveriet. Reglerna för hudar och läder finns i js/rules/leather.js och economy.js.

const HIDE_COLORS = ['#b5743f', '#d9b98a', '#8c5130', '#e8d8b8'];
const COW_COATS = { red: '#8f4526', black: '#352a26', calf: '#a85a33' };

/* ---------- Delar ---------- */
// Ko längs x med huvudet mot +x och klövarna på marken
function cow(p, x, z, ry, coat, { graze = false, s = 0.72, calf = false, blaze = false, bell = false } = {}) {
  const g = group3(p, x, 0.014, z, ry), dark = tone(coat, -0.03);
  g.scale.setScalar(s);
  tube(g, [[-0.215, 0.235, 0.03, 0.03], [-0.2, 0.225, 0.075, 0.062], [-0.13, 0.212, 0.092, 0.08], [-0.03, 0.2, 0.099, 0.09],
    [0.07, 0.2, 0.1, 0.084], [0.15, 0.212, 0.088, 0.064], [0.185, 0.225, 0.05, 0.04]], coat, 10);
  for (const [lx, lz] of [[0.115, 0.042], [0.095, -0.042], [-0.15, 0.046], [-0.17, -0.046]]) {
    const knee = lx + (lx > 0 ? 0.004 : -0.012);
    strut(g, lx, 0.17, lz, knee, 0.085, lz, 0.052, coat);
    strut(g, knee, 0.09, lz, lx, 0.02, lz, 0.031, dark);
    box(g, 0.038, 0.024, 0.036, '#2b211b', lx + 0.003, 0, lz);
  }
  if (!calf) {
    ball(g, 0.036, '#dba292', -0.1, 0.118, 0, 1);
    for (const q of [-1, 1]) box(g, 0.009, 0.018, 0.009, '#c98878', -0.1, 0.073, q * 0.014);
  }
  // Svans med tofs
  strut(g, -0.208, 0.27, 0, -0.232, 0.14, 0, 0.013, coat);
  strut(g, -0.232, 0.15, 0, -0.228, 0.1, 0, 0.024, dark);
  // Hals och huvud
  tube(g, graze
    ? [[0.12, 0.225, 0.075, 0.05], [0.19, 0.2, 0.056, 0.038], [0.245, 0.145, 0.042, 0.031]]
    : [[0.12, 0.225, 0.078, 0.05], [0.185, 0.265, 0.056, 0.038], [0.225, 0.3, 0.043, 0.032]], coat);
  if (bell) {
    const [bx, by] = graze ? [0.2, 0.135] : [0.205, 0.215];
    cyl(g, 0.013, 0.021, 0.03, '#c9973a', bx, by - 0.012, 0, 6);
  }
  const k = group3(g, graze ? 0.25 : 0.235, graze ? 0.135 : 0.312, 0);
  k.rotation.z = graze ? -1.05 : -0.4;
  tube(k, [[-0.03, 0, 0.02, 0.02], [-0.015, 0, 0.038, 0.034], [0.03, -0.002, 0.037, 0.032], [0.08, -0.008, 0.027, 0.024]], coat);
  tube(k, [[0.075, -0.008, 0.028, 0.026], [0.105, -0.01, 0.026, 0.026], [0.115, -0.01, 0.015, 0.016]], '#d9b3a0');
  if (blaze) strut(k, 0.002, 0.034, 0, 0.074, 0.0185, 0, 0.016, '#f4efe4');
  for (const q of [-1, 1]) {
    strut(k, -0.012, 0.012, q * 0.03, -0.022, 0.004, q * 0.07, 0.018, dark);
    box(k, 0.01, 0.011, 0.006, '#15100c', 0.028, 0.008, q * 0.0325);
    if (calf) continue;
    strut(k, -0.012, 0.03, q * 0.018, -0.006, 0.05, q * 0.05, 0.012, '#efe6cf');
    strut(k, -0.006, 0.05, q * 0.05, 0.006, 0.082, q * 0.052, 0.008, '#efe6cf');
  }
}
// Rund höstack kring en stång
function hayStack(p, x, z) {
  lathe(p, [[0.15, 0], [0.175, 0.07], [0.165, 0.15], [0.115, 0.24], [0.05, 0.3], [0, 0.315]], '#e0bb58', x, 0.012, z, 12);
  tag(lathe(p, [[0.12, 0.236], [0.055, 0.302], [0, 0.325]], '#c99f3c', x, 0.012, z, 12), { snow: 0.9 });
  cyl(p, 0.011, 0.013, 0.4, WOOD, x, 0.012, z, 6);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.15 + (i % 3) * 0.02;
    strut(p, x + Math.cos(a) * r, 0.03, z + Math.sin(a) * r, x + Math.cos(a) * (r + 0.06), 0.014, z + Math.sin(a) * (r + 0.06), 0.012, HAY[i % 3]);
  }
}
// Höhäck: kryssben, ribbor och hö
function hayRack(p, x, z) {
  const g = group3(p, x, 0.012, z);
  tube(g, [[-0.17, 0.15, 0.03, 0.045], [-0.16, 0.155, 0.05, 0.07], [0.16, 0.155, 0.05, 0.07], [0.17, 0.15, 0.03, 0.045]], '#e0bb58');
  for (const q of [-1, 1]) for (const b of [-1, 1]) strut(g, q * 0.17, 0, -b * 0.07, q * 0.17, 0.2, b * 0.095, 0.02, WOOD);
  for (const b of [-1, 1]) {
    box(g, 0.38, 0.018, 0.018, WOOD_LIGHT, 0, 0.185, b * 0.09);
    for (let i = -2; i <= 2; i++) strut(g, i * 0.065, 0.07, b * 0.015, i * 0.065, 0.19, b * 0.09, 0.011, WOOD_LIGHT);
  }
  for (let i = 0; i < 7; i++) strut(g, -0.14 + i * 0.047, 0.19, 0, -0.15 + i * 0.05, 0.225, ((i * 5) % 7 - 3) * 0.018, 0.012, HAY[i % 3]);
}
// Mjölkspann eller hink
function pail(p, x, z, fill, y = 0.014) {
  cyl(p, 0.036, 0.028, 0.055, WOOD_LIGHT, x, y, z, 8);
  cyl(p, 0.037, 0.035, 0.01, IRON, x, y + 0.03, z, 8);
  cyl(p, 0.031, 0.031, 0.004, fill, x, y + 0.053, z, 8);
}
// Utbredd hud i XY-planet, mitten i (x, y, z): hals upp och fyra ben
function hide(p, x, y, z, w, h, color, ry = 0) {
  const half = [[0.1, 0.5], [0.16, 0.36], [0.42, 0.42], [0.48, 0.28], [0.33, 0.16], [0.3, -0.14], [0.48, -0.34], [0.4, -0.46], [0.2, -0.36], [0.05, -0.46]];
  const m = mesh(p, geo(`hide${w},${h}`, () => {
    const points = [...half, ...half.slice().reverse().map(([a, b]) => [-a, b])].map(([a, b]) => new THREE.Vector2(a * w, b * h));
    return new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: 0.012, bevelEnabled: false });
  }), color, x, y, z);
  m.rotation.y = ry;
  return m;
}
// Hud uppspänd med snören i en ram
function hideFrame(p, x, z, ry, color, w = 0.34, h = 0.4) {
  const g = group3(p, x, 0.01, z, ry), mid = h / 2 + 0.05, hw = w * 0.86, hh = h * 0.84;
  g.rotation.x = -0.12;
  for (const s of [-1, 1]) box(g, 0.028, h + 0.08, 0.028, WOOD, s * w / 2, 0, 0);
  for (const y of [0.05, h + 0.02]) box(g, w + 0.06, 0.026, 0.026, WOOD_LIGHT, 0, y, 0);
  hide(g, 0, mid, -0.006, hw, hh, color);
  hide(g, 0, mid, 0.003, hw * 0.72, hh * 0.72, tone(color, 0.03));
  for (const s of [-1, 1]) {
    for (const [a, b, up] of [[0.43, 0.38, 1.08], [0.4, -0.36, 1.12], [0.31, 0.02, 1]]) strut(g, s * a * hw, mid + b * hh, 0, s * w / 2, mid + b * hh * up, 0, 0.007, '#e3d4ae');
    strut(g, s * 0.08 * hw, mid + 0.47 * hh, 0, s * 0.12 * hw, h + 0.03, 0, 0.007, '#e3d4ae');
  }
}
// Garvkar med lut. stick lägger en omrörare i karet.
function tanVat(p, x, z, color, stick = false) {
  cyl(p, 0.15, 0.155, 0.09, WOOD_LIGHT, x, 0, z, 12);
  for (const y of [0.018, 0.058]) cyl(p, 0.158, 0.158, 0.014, IRON, x, y, z, 12);
  tag(cyl(p, 0.128, 0.128, 0.008, color, x, 0.086, z, 12), { snow: 0 });
  cyl(p, 0.07, 0.07, 0.004, tone(color, 0.035), x - 0.03, 0.093, z + 0.02, 9);
  if (stick) strut(p, x - 0.05, 0.08, z - 0.02, x + 0.1, 0.33, z - 0.07, 0.016, WOOD);
}
// Skylt på arm med en stövel, framsidan mot x
function bootSign(p, x, y, z) {
  const g = group3(p, x, y, z);
  box(g, 0.016, 0.016, 0.17, WOOD, 0, 0.1, 0.075);
  for (const q of [0.05, 0.12]) box(g, 0.005, 0.03, 0.005, IRON, 0, 0.075, q);
  box(g, 0.02, 0.062, 0.036, '#6b3418', 0, 0.014, 0.068);
  box(g, 0.02, 0.026, 0.078, '#6b3418', 0, 0, 0.09);
  box(g, 0.024, 0.012, 0.042, '#e3cba2', 0, 0.066, 0.068);
}

/* ---------- Byggnader ---------- */
// Där korna står
const COW_SPOTS = [[0.42, 0.02], [-0.02, 0.5], [0.3, 0.56]];

// Kohage 2×2: öppen betesmark med gärdsgård, liten timmerladugård i hörnet, höhäck och höstack
MODELS.cowpasture = g => {
  const LOG = '#8a5a36', GATE = -0.45;
  box(g, 2, 0.014, 2, '#8dbb4c');
  for (let i = 0; i < 12; i++) {
    const x = ((i * 37) % 19 - 9) * 0.095, z = ((i * 53) % 17 - 5) * 0.075;
    if (Math.abs(x - GATE) < 0.28 && z > -0.4) continue;
    for (const a of [-1, 0, 1]) strut(g, x + a * 0.012, 0.01, z, x + a * 0.03, 0.05 - Math.abs(a) * 0.012, z + a * 0.008, 0.009, i % 3 ? '#5f9434' : '#74a83e');
    if (i % 4 === 0) ball(g, 0.012, '#fbf6e6', x + 0.05, 0.03, z + 0.03);
  }
  fence(g, -0.95, -0.95, 0.95, -0.95);
  fence(g, -0.95, -0.95, -0.95, 0.95);
  fence(g, 0.95, -0.95, 0.95, 0.95);
  fence(g, -0.95, 0.95, GATE - 0.17, 0.95);
  fence(g, GATE + 0.17, 0.95, 0.95, 0.95);
  group3(g, GATE, 0, 0.95).userData.door = 0.2; // härifrån går stigen till vägen
  // Grinden står öppen inåt
  const leaf = group3(g, GATE - 0.17, 0, 0.93, 1.25);
  for (const y of [0.03, 0.07, 0.11]) box(leaf, 0.28, 0.016, 0.014, WOOD_LIGHT, 0.15, y, 0);
  strut(leaf, 0.02, 0.035, 0, 0.28, 0.115, 0, 0.014, WOOD_LIGHT);
  box(leaf, 0.018, 0.13, 0.02, WOOD, 0.285, 0.012, 0);
  // Upptrampad mark från grinden till ladugården
  mesh(g, geo('cowTrail', () => {
    const line = [[-0.6, 1], [-0.57, 0.7], [-0.6, 0.35], [-0.72, 0.05], [-0.84, -0.2], [-0.84, -0.4], [-0.1, -0.4], [-0.08, -0.2], [-0.2, 0.02], [-0.32, 0.35], [-0.33, 0.7], [-0.3, 1]];
    const shape = new THREE.Shape(new THREE.SplineCurve(line.map(([x, z]) => new THREE.Vector2(x, -z))).getPoints(28));
    return new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false }).rotateX(-Math.PI / 2);
  }), '#b99a62', 0, 0.0135, 0);

  // Ladugård: timmer på stenfot, öppen framsida, silvergrått spåntak
  const cx = -0.47, cz = -0.56, w = 0.78, d = 0.44, front = cz + d / 2;
  box(g, w + 0.05, 0.045, d + 0.05, STONE_DARK, cx, 0.012, cz);
  box(g, w - 0.04, 0.012, d - 0.04, '#caa14a', cx, 0.05, cz);
  logWall(g, w, 0.31, 0.05, 0.055, cx, cz - d / 2 + 0.025, LOG, 6);
  for (const q of [-1, 1]) {
    logWall(g, 0.05, 0.31, d, 0.055, cx + q * (w / 2 - 0.025), cz, LOG, 6);
    // Knutar: stockändarna sticker ut i hörnen
    for (let i = 0; i < 3; i++) disc(g, 0.022, 0.05, tone(LOG, 0.08), cx + q * (w / 2 - 0.025), 0.09 + i * 0.103, front + 0.01, 7);
  }
  box(g, w - 0.1, 0.3, 0.01, '#2a1a10', cx, 0.055, cz - 0.12);
  for (const q of [-1, 0, 1]) box(g, 0.045, 0.31, 0.045, WOOD, cx + q * (w / 2 - 0.022), 0.055, front - 0.02);
  box(g, w + 0.04, 0.045, 0.055, WOOD, cx, 0.355, front - 0.02);
  for (const q of [-1, 1]) strut(g, cx + q * 0.03, 0.27, front - 0.02, cx + q * 0.12, 0.36, front - 0.02, 0.024, WOOD);
  for (const y of [0.12, 0.19]) box(g, w / 2 - 0.05, 0.022, 0.018, WOOD_LIGHT, cx + w / 4, y, front - 0.01);
  hayHeap(g, cx + 0.2, cz + 0.02, 0.085, 0.06);
  shingleRoof(g, w, d, 0.25, 0.39, '#9a9284', '#5c4a3a', cx, cz, { over: 0.075, rows: 6, cols: 11 });
  wallLantern(g, cx, 0.24, front + 0.035);

  hayRack(g, 0.2, -0.5);
  hayStack(g, 0.66, -0.66);
  // Vattenho vid gärdsgården
  box(g, 0.13, 0.085, 0.34, WOOD, 0.83, 0.014, 0.42);
  box(g, 0.09, 0.008, 0.29, WATER, 0.83, 0.094, 0.42);
  for (const q of [-1, 1]) box(g, 0.15, 0.1, 0.022, WOOD_LIGHT, 0.83, 0.014, 0.42 + q * 0.12);
  // Mjölkpall och spannar framför ladugården
  for (let i = 0; i < 3; i++) box(g, 0.013, 0.045, 0.013, WOOD, -0.78 + Math.cos(i * 2.1) * 0.026, 0.014, -0.16 + Math.sin(i * 2.1) * 0.026);
  cyl(g, 0.044, 0.044, 0.014, WOOD_LIGHT, -0.78, 0.058, -0.16, 9);
  pail(g, -0.69, -0.13, '#f7f3e6');
  pail(g, -0.72, -0.22, '#f7f3e6');

  const [a, b, c] = COW_SPOTS;
  cow(g, ...a, 0.35, COW_COATS.red, { graze: true });
  cow(g, ...b, Math.PI + 0.55, COW_COATS.black, { blaze: true, bell: true });
  cow(g, ...c, -0.5, COW_COATS.calf, { graze: true, s: 0.46, calf: true });
};

// Garveri 2×1: verkstad med öppet torkloft där hudarna hänger, garvkar och spännramar på gården
MODELS.tannery = g => {
  const cx = -0.46, cz = -0.06, w = 0.88, d = 0.66, front = cz + d / 2, right = cx + w / 2;
  box(g, w + 0.05, 0.05, d + 0.05, STONE_DARK, cx, 0, cz);
  timberStorey(g, w, 0.32, d, 0.05, cx, cz, '#e2c594');
  studRow(g, cx - 0.12, cx + 0.14, 1, 0.05, 0.3, front + 0.004);
  gate(g, cx - 0.24, 0.05, front + 0.008, 0.14, 0.15, WOOD);
  for (const x of [0.02, 0.26]) {
    win(g, cx + x, 0.17, front + 0.004, { w: 0.08, h: 0.09, trim: WOOD, glass: GLASS, glow: 0.5 });
    box(g, 0.008, 0.09, 0.03, WOOD, cx + x, 0.17, front + 0.004);
  }
  win(g, right + 0.004, 0.17, cz - 0.12, { w: 0.08, h: 0.09, ry: Math.PI / 2, trim: WOOD });
  bootSign(g, cx - 0.385, 0.215, front);

  // Torkloftet: golv på bjälkar, stolpar med snedsträvor och hudar på rad
  for (let i = 0; i < 6; i++) box(g, 0.03, 0.03, 0.05, WOOD, cx - 0.4 + i * 0.16, 0.35, front + 0.045);
  for (let i = 0; i < 7; i++) box(g, (w + 0.12) / 7 - 0.004, 0.035, d + 0.12, tone(WOOD_LIGHT, ((i * 5) % 3 - 1) * 0.02), cx - (w + 0.12) / 2 + (i + 0.5) * (w + 0.12) / 7, 0.37, cz);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
    const x = cx + sx * (w / 2 + 0.01), z = cz + sz * (d / 2 + 0.01);
    box(g, 0.036, 0.34, 0.036, WOOD, x, 0.4, z);
    for (const q of [-1, 1]) if (q !== sx) strut(g, x, 0.65, z, x + q * 0.07, 0.725, z, 0.02, WOOD);
  }
  for (const sz of [-1, 1]) {
    box(g, w + 0.08, 0.03, 0.03, WOOD, cx, 0.72, cz + sz * (d / 2 + 0.01));
    box(g, w + 0.06, 0.022, 0.022, WOOD, cx, 0.46, cz + sz * (d / 2 - 0.02));
  }
  [-0.29, -0.1, 0.13, 0.32].forEach((x, i) => {
    hide(g, cx + x, 0.57, front + 0.03, 0.21, 0.27, HIDE_COLORS[i]);
    for (const q of [-1, 1]) box(g, 0.005, 0.05, 0.005, '#e3d4ae', cx + x + q * 0.075, 0.68, front + 0.036);
  });
  [-0.17, 0.1].forEach((z, i) => hide(g, right - 0.02, 0.585, cz + z, 0.22, 0.26, HIDE_COLORS[i + 2], Math.PI / 2));
  box(g, w - 0.12, 0.3, 0.02, '#3a2415', cx, 0.4, cz - 0.06);
  shingleRoof(g, w + 0.06, d + 0.06, 0.3, 0.76, '#b5452f', '#7a4a28', cx, cz, { over: 0.035, rows: 6, cols: 11 });

  // Gården: kalk, bark och färdig lut
  tanVat(g, 0.3, 0.2, '#f1efe6');
  tanVat(g, 0.62, 0.24, '#b8702f', true);
  tanVat(g, 0.46, -0.07, '#5f3417');
  tanVat(g, 0.79, -0.05, '#8f4f22');
  // En hud hänger på kanten av kalkkaret
  box(g, 0.1, 0.012, 0.075, HIDE_COLORS[1], 0.3, 0.092, 0.315);
  box(g, 0.1, 0.075, 0.012, HIDE_COLORS[1], 0.3, 0.022, 0.355);
  hideFrame(g, 0.3, -0.33, 0.12, HIDE_COLORS[1]);
  hideFrame(g, 0.72, -0.34, -0.12, HIDE_COLORS[0]);
  // Bark i korg och en trave färdigt läder
  basket(g, 0.12, 0.38, 0, '#7a4a28', 6);
  PILE_LOOK.leather(group3(g, 0.86, 0, 0.36, 0.3), 2);
};

Object.assign(HEIGHT, { cowpasture: 0.7, tannery: 1.12 });
Object.assign(BUILD_LOOK, { cowpasture: { ownGround: true }, tannery: { h: 1.12, fill: 0.95, pad: '#b9a07a' } });

// Herdarna står på fria platser intill korna: [x, z, vilken ko de ser på]
const HERDER_SPOTS = [[0.4, -0.2, 0], [0.7, 0.15, 0], [0.2, 0.2, 0], [-0.08, 0.27, 1], [-0.1, 0.76, 1], [0.32, 0.8, 2], [0.56, 0.5, 2]];
WORK_SPOTS.cowpasture = rnd => {
  const [x, z, i] = HERDER_SPOTS[Math.floor(rnd() * HERDER_SPOTS.length)];
  return { x, z, ax: COW_SPOTS[i][0], az: COW_SPOTS[i][1] };
};
// Garvarna står vid karen
WORK_SPOTS.tannery = rnd => {
  const at = [[0.46, 0.4, 0.46, 0.1], [0.12, 0.12, 0.3, 0.2], [0.78, 0.17, 0.79, -0.05]];
  const [x, z, ax, az] = at[Math.floor(rnd() * at.length)];
  return { x, z, ax, az };
};
