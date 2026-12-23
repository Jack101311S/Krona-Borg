'use strict';
// 3D: egna båtar, truppskeppet och varubåten. Reglerna ligger i js/rules/boats.js.
// Delarna ritas med fören mot +x och vattenlinjen på y = 0. crew är besättning och åror, load är lasten. Båda går att gömma.

const SAILGOLD = '#e9b23f', TARRED = '#5e3b20', ROPEC = '#d8c79c', STEELC = '#b9bec4', IRONC = '#4a4d52';
const ropeOn = g => (...ends) => strut(g, ...ends, 0.006, ROPEC);
// Skepparen, roddaren eller soldaten. kit: 'helmet', 'hat' eller bart hår
function sailor(p, x, y, z, tunic, kit, turn = 0) {
  const g = group3(p, x, y, z, turn);
  g.scale.setScalar(LIFE_SCALE);
  cyl(g, 0.03, 0.044, 0.11, tunic, 0, 0, 0, 8);
  cyl(g, 0.039, 0.041, 0.014, '#3d2817', 0, 0.034, 0, 8);
  for (const s of [-1, 1]) strut(g, 0, 0.095, s * 0.032, 0.05, 0.055, s * 0.03, 0.02, tunic);
  ball(g, 0.031, '#e8b88f', 0, 0.138, 0, 1);
  if (kit === 'helmet') { cone(g, 0.036, 0.05, STEELC, 0, 0.146, 0, 8); box(g, 0.008, 0.03, 0.01, STEELC, 0.031, 0.126, 0); }
  else if (kit === 'hat') { cyl(g, 0.048, 0.05, 0.01, '#8a5a2b', 0, 0.152, 0, 10); cone(g, 0.03, 0.035, '#8a5a2b', 0, 0.16, 0, 8); }
  else { ball(g, 0.033, '#6b3f1d', -0.006, 0.151, 0, 1); ball(g, 0.02, '#6b3f1d', 0.018, 0.12, 0); }
  return g;
}
// Liten guldkrona, spelets märke
function crownMark(p, x, y, z, k = 1) {
  const g = group3(p, x, y, z);
  g.scale.setScalar(k);
  cyl(g, 0.05, 0.044, 0.035, SAILGOLD, 0, 0, 0, 10);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; cone(g, 0.014, 0.045, SAILGOLD, Math.cos(a) * 0.043, 0.03, Math.sin(a) * 0.043, 5); ball(g, 0.008, '#c23a2a', Math.cos(a) * 0.05, 0.018, Math.sin(a) * 0.05); }
}
function boatAnchor(p, x, y, z, turn) {
  const g = group3(p, x, y, z, turn);
  cbox(g, 0.014, 0.15, 0.014, IRONC); cbox(g, 0.012, 0.012, 0.08, WOOD, 0, 0.06, 0);
  for (const s of [-1, 1]) strut(g, 0, -0.075, 0, s * 0.055, -0.035, 0, 0.014, IRONC);
}
function boatKeg(p, x, y, z, h = 0.16, r = 0.066) {
  const g = group3(p, x, y, z);
  cyl(g, r, r * 0.86, h / 2, '#8a5426', 0, 0, 0, 12); cyl(g, r * 0.86, r, h / 2, '#8f5a2a', 0, h / 2, 0, 12);
  for (const k of [0.16, 0.8]) cyl(g, r * 0.99, r * 0.99, 0.014, IRONC, 0, h * k, 0, 12);
  cyl(g, r * 0.76, r * 0.76, 0.006, '#b98548', 0, h, 0, 12);
}
function boatChest(p, x, y, z, w, turn = 0, color = '#b07a42') {
  const g = group3(p, x, y, z, turn);
  box(g, w, w, w, color);
  for (const s of [-1, 1]) {
    for (const h of [0.012, w - 0.026]) { box(g, w + 0.012, 0.022, 0.012, tone(color, -0.1), 0, h, s * w / 2); box(g, 0.012, 0.022, w + 0.012, tone(color, -0.1), s * w / 2, h, 0); }
    for (const q of [-1, 1]) box(g, 0.02, w, 0.02, tone(color, -0.13), s * (w / 2 - 0.004), 0, q * (w / 2 - 0.004));
    strut(g, -w / 2, 0.02, s * (w / 2 + 0.002), w / 2, w - 0.02, s * (w / 2 + 0.002), 0.014, tone(color, -0.07));
  }
  for (let i = 1; i < 3; i++) box(g, 0.005, 0.004, w, tone(color, -0.2), -w / 2 + i * w / 3, w, 0);
}
function grainSack(p, x, y, z, k = 1, turn = 0) {
  const g = group3(p, x, y, z, turn);
  g.scale.setScalar(k);
  const s = ball(g, 0.08, '#d9c79a', 0, 0.07, 0, 1); s.scale.set(1, 0.95, 0.8);
  cone(g, 0.035, 0.05, '#cdb986', 0, 0.132, 0, 7); cyl(g, 0.02, 0.02, 0.012, '#8a5a2b', 0, 0.143, 0, 7);
  cone(g, 0.03, 0.035, '#d9c79a', 0, 0.185, 0, 7).rotation.x = Math.PI;
}
function deckPlanks(g, x1, x2, y, wide, n) {
  for (let i = 0; i < n; i++) { const w = (x2 - x1) / n, x = x1 + (i + 0.5) * w; box(g, w - 0.006, 0.022, wide(x) * 2, tone('#b98548', (i * 7 % 3 - 1) * 0.03), x, y, 0); }
}

function drawTroopShip(g, crew, load, SAILBLUE) {
  const LEN = 2.35;
  const { half, rail } = shipHull(g, { len: LEN, beam: 0.54, side: 0.19, draft: 0.1, rise: 0.24, strakes: 6, color: '#8a5426', inside: WOOD, deck: '#b98548' });
  const top = rail(1), halfAt = x => half(x / (LEN / 2));
  // Stävarna rullar in sig, med guldband. Kronan sitter i fören.
  const curl = s => [[s * 1.0, 0.16], [s * 1.13, top - 0.06], [s * 1.2, top + 0.1], [s * 1.2, top + 0.24], [s * 1.12, top + 0.3], [s * 1.06, top + 0.24], [s * 1.09, top + 0.18]];
  for (const s of [-1, 1]) {
    sweep(g, curl(s), t => 0.085 - 0.045 * t, TARRED);
    for (const [x, y, r] of [[1.165, top + 0.02, 0.1], [1.205, top + 0.15, 0.3]]) cbox(g, 0.07, 0.022, 0.065, SAILGOLD, s * x, y, 0).rotation.z = s * -r;
  }
  crownMark(g, 1.17, top + 0.31, 0, 1.05);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) { const t = -0.62 + i * 0.124; roundShield(g, t * LEN / 2, rail(t) - 0.012, s * (half(t) + 0.03), s, ...(i % 2 ? [SAILBLUE, '#f3ead2'] : [SAILGOLD, SAILBLUE])); }
    for (let i = 0; i < 7; i++) {
      const x = -0.62 + i * 0.2, z = halfAt(x);
      strut(crew, x + 0.03, 0.2, s * (z - 0.08), x - 0.1, -0.03, s * (z + 0.34), 0.013, '#c9965a');
      strut(crew, x - 0.075, 0.012, s * (z + 0.26), x - 0.115, -0.055, s * (z + 0.4), 0.012, '#dcb074').scale.x = 0.034;
    }
  }
  for (let i = 0; i < 7; i++) { const x = -0.68 + i * 0.22; if (Math.abs(x) > 0.08) box(g, 0.05, 0.02, halfAt(x) * 1.75, tone(WOOD_LIGHT, i % 2 ? 0.03 : 0), x, 0.1); }
  // Sju man: sex vid årorna, en vid styråran
  [[-0.46, -0.1], [-0.46, 0.12], [-0.24, 0.1], [0.2, -0.11], [0.42, 0.1], [0.64, -0.06]].forEach(([x, z], i) => {
    const m = sailor(crew, x, 0.11, z, i % 3 === 1 ? '#3b7a3f' : '#9aa5b1', i % 3 === 1 ? '' : 'helmet');
    if (i % 3 !== 1) box(m, 0.008, 0.07, 0.034, SAILBLUE, 0.038, 0.025, 0);
  });
  sailor(crew, -0.92, 0.16, -0.02, '#8c2f25', 'helmet');
  strut(g, -0.92, 0.36, 0.14, -1.0, -0.12, 0.26, 0.022, TARRED); cbox(g, 0.09, 0.17, 0.016, TARRED, -1.0, -0.03, 0.25);
  strut(g, -0.92, 0.35, 0.14, -0.88, 0.31, 0.03, 0.014, WOOD_LIGHT);
  // Spjut i knippe och ankare i fören
  for (let i = 0; i < 5; i++) { const z = -0.03 + i * 0.016; strut(g, 0.72, 0.16, z, 0.98, 0.52 + (i % 2) * 0.03, z * 1.6, 0.009, WOOD_LIGHT); cone(g, 0.014, 0.05, STEELC, 0.985, 0.515 + (i % 2) * 0.03, z * 1.6, 5).rotation.z = -0.6; }
  boatAnchor(g, 0.86, rail(0.73) - 0.1, halfAt(0.86) + 0.035, 0);
  // Mast och rigg
  box(g, 0.14, 0.05, 0.12, WOOD, 0, 0.06);
  cyl(g, 0.017, 0.029, 1.26, BEAM, 0, 0.04, 0, 8);
  disc(g, 0.013, 1.14, '#6f4420', 0.03, 1.16, 0, 7);
  for (const z of [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45]) disc(g, 0.018, 0.016, ROPEC, 0.032, 1.16, z, 7);
  const corners = squareSail(g, 0.035, 1.15, 1.08, 0.72, 0.2, [SAILBLUE, SAILGOLD]);
  const rope = ropeOn(g);
  corners.forEach((c, i) => { const s = i ? 1 : -1; rope(c.x, c.y, c.z, -0.5, 0.2, s * 0.22); for (const x of [-0.2, -0.08, 0.12]) rope(0, 1.24, 0, x, 0.21, s * 0.255); });
  rope(0, 1.26, 0, 1.13, top, 0); rope(0, 1.26, 0, -1.13, top, 0);
  crownMark(g, 0, 1.295, 0, 0.6);
  const pennant = group3(g, 0, 1.31); pennant.scale.setScalar(0.62); flag(pennant, 0, 0, 0, SAILBLUE, SAILGOLD);
}
function drawCargoBoat(g, crew, load) {
  const LEN = 1.9;
  const { half, rail } = shipHull(g, { len: LEN, beam: 0.78, side: 0.3, draft: 0.12, rise: 0.2, strakes: 7, color: '#94602f', inside: WOOD, deck: '#a8743c' });
  const halfAt = x => half(x / (LEN / 2)), railAt = x => rail(x / (LEN / 2)), top = rail(1);
  // Kraftiga raka stävar, berghult och tvärbalkar som sticker ut genom bordläggningen
  for (const s of [-1, 1]) {
    sweep(g, [[s * 0.8, 0.12], [s * 0.93, top - 0.08], [s * 0.965, top + 0.1], [s * 0.955, top + 0.19]], () => 0.08, TARRED);
    cbox(g, 0.1, 0.03, 0.09, tone(TARRED, 0.08), s * 0.955, top + 0.2, 0);
    for (const x of [-0.5, 0.02, 0.44]) cbox(g, 0.05, 0.045, 0.07, TARRED, x, railAt(x) - 0.075, s * (halfAt(x) + 0.01));
    for (let i = 0; i < 9; i++) { const x = -0.64 + i * 0.16; if (x < -0.4 || x > 0.36 || i % 2) cbox(g, 0.026, 0.14, 0.018, WOOD_LIGHT, x, railAt(x) - 0.07, s * (halfAt(x) - 0.035)); }
  }
  // Halvdäck för och akter, öppet lastrum emellan
  const inner = x => Math.max(0.03, halfAt(x) - 0.045);
  deckPlanks(g, -0.84, -0.42, 0.3, inner, 6); deckPlanks(g, 0.46, 0.84, 0.3, inner, 6);
  box(g, 0.03, 0.22, inner(-0.42) * 1.9, WOOD, -0.42, 0.09); box(g, 0.03, 0.22, inner(0.46) * 1.9, WOOD, 0.46, 0.09);
  // Lasten: lådor, tunnor, säckar och två tygrullar
  deckPlanks(g, -0.4, 0.44, 0.145, x => halfAt(x) - 0.06, 9);
  boatChest(load, -0.29, 0.17, -0.21, 0.19); boatChest(load, -0.29, 0.17, 0.0, 0.18, 0.17, '#c08a4c'); boatChest(load, -0.28, 0.36, -0.12, 0.15, 0.3, '#a86f38'); boatChest(load, -0.09, 0.17, -0.22, 0.17, -0.05, '#c08a4c');
  boatKeg(load, -0.31, 0.17, 0.22, 0.18); boatKeg(load, -0.16, 0.17, 0.24, 0.18); boatKeg(load, -0.1, 0.17, 0.07, 0.18); boatKeg(load, 0.0, 0.17, 0.24, 0.18);
  grainSack(load, 0.24, 0.17, -0.21, 1.15); grainSack(load, 0.37, 0.17, -0.13, 1.1, 0.6); grainSack(load, 0.23, 0.17, 0.2, 1.15, 1.1); grainSack(load, 0.36, 0.17, 0.1, 1.2, 0.3); grainSack(load, 0.3, 0.3, -0.03, 1, 0.8);
  for (const [z, c] of [[-0.05, '#a63d2f'], [0.06, '#47608f']]) { const r = cyl(load, 0.035, 0.035, 0.2, c, 0.62, 0.257, z - 0.02, 9); r.rotation.z = Math.PI / 2; }
  // Presenning hoprullad längs relingen, lanterna akterut, tågrulle och ankare
  const tarp = cyl(g, 0.04, 0.04, 0.42, '#cdb986', 0.02, 0.06, -0.345, 9); tarp.rotation.z = Math.PI / 2;
  for (const x of [-0.12, 0.02, 0.16]) cbox(g, 0.014, 0.086, 0.086, '#8a5a2b', x, 0.27, -0.345);
  strut(g, -0.9, top + 0.1, 0.03, -0.94, top + 0.4, 0.03, 0.018, WOOD);
  strut(g, -0.94, top + 0.39, 0.03, -0.86, top + 0.39, 0.03, 0.012, WOOD);
  box(g, 0.05, 0.07, 0.05, '#f6c65a', -0.86, top + 0.29, 0.03); cone(g, 0.042, 0.035, IRONC, -0.86, top + 0.36, 0.03, 4); box(g, 0.06, 0.012, 0.06, IRONC, -0.86, top + 0.28, 0.03);
  for (const [r, y] of [[0.075, 0.325], [0.06, 0.345]]) { const c = mesh(g, geo(`coil${r}`, () => new THREE.TorusGeometry(r, 0.014, 5, 14).rotateX(Math.PI / 2)), ROPEC, -0.55, y, -0.12); c.castShadow = true; }
  boatAnchor(g, 0.7, railAt(0.7) - 0.1, halfAt(0.7) + 0.05, 0);
  // Styråra och besättning
  strut(g, -0.76, 0.56, 0.27, -0.86, -0.12, 0.38, 0.026, TARRED); cbox(g, 0.12, 0.2, 0.02, TARRED, -0.855, -0.02, 0.375);
  strut(g, -0.76, 0.54, 0.27, -0.66, 0.42, 0.08, 0.016, WOOD_LIGHT);
  sailor(crew, -0.68, 0.322, 0.02, '#a63d2f', 'hat'); sailor(crew, 0.74, 0.322, 0.05, '#47608f', '', 0.3); sailor(crew, 0.09, 0.17, -0.02, '#6a7a4a', '', Math.PI);
  // Mast och rigg
  cyl(g, 0.02, 0.034, 1.2, BEAM, 0.12, 0.03, 0, 9);
  disc(g, 0.015, 1.0, '#6f4420', 0.155, 1.1, 0, 7);
  for (const z of [-0.38, -0.19, 0, 0.19, 0.38]) disc(g, 0.02, 0.016, ROPEC, 0.157, 1.1, z, 7);
  const corners = squareSail(g, 0.16, 1.09, 0.94, 0.54, 0.18, ['#efe4c8', '#c9793c'], 6);
  const rope = ropeOn(g);
  corners.forEach((c, i) => {
    const s = i ? 1 : -1;
    rope(c.x, c.y, c.z, -0.4, 0.33, s * 0.33);
    for (const x of [-0.12, 0.02, 0.2]) rope(0.12, 1.16, 0, x, 0.31, s * 0.375);
    for (const k of [0.36, 0.52, 0.68]) rope(0.12 - 0.13 * (1 - k), 0.31 + 0.85 * (k - 0.1) * 0.9, s * 0.375 * (1.08 - k), 0.12 + 0.07 * (1 - k), 0.31 + 0.85 * (k - 0.1) * 0.9, s * 0.375 * (1.08 - k));
  });
  rope(0.12, 1.2, 0, 0.95, top + 0.16, 0); rope(0.12, 1.2, 0, -0.95, top + 0.16, 0);
  ball(g, 0.028, SAILGOLD, 0.12, 1.25, 0, 1);
  const pennant = group3(g, 0.12, 1.26); pennant.scale.setScalar(0.55); flag(pennant, 0, 0, 0, '#c9793c', '#efe4c8');
}
