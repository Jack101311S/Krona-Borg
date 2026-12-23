'use strict';
// 3D: brandkåren (vagnhall med klocktorn) och brandsprutan, som brandmännen drar till elden.

const FIRE_RED = '#a8392b', PUMP_RED = '#b23a2c', BRASS = '#d9a441';
// Vattenkar med pumparm och munstycke. Ritas längs x, dragstången pekar mot +x. Hjulen ingår inte.
function pumpBody(p) {
  box(p, 0.36, 0.03, 0.17, BEAM, 0, 0.085);
  for (const s of [-1, 1]) {
    box(p, 0.4, 0.028, 0.02, '#5a3418', 0, 0.075, s * 0.085);
    strut(p, 0.19, 0.09, s * 0.06, 0.4, 0.12, s * 0.06, 0.016, WOOD);
  }
  strut(p, 0.4, 0.12, -0.075, 0.4, 0.12, 0.075, 0.016, WOOD);
  cyl(p, 0.098, 0.09, 0.13, PUMP_RED, -0.05, 0.115, 0, 12);
  for (const y of [0.13, 0.215]) cyl(p, 0.101, 0.101, 0.014, IRON, -0.05, y, 0, 12);
  cyl(p, 0.085, 0.085, 0.01, '#5fb6e6', -0.05, 0.238, 0, 12);
  cyl(p, 0.026, 0.03, 0.14, BRASS, 0.1, 0.115, 0, 8);
  ball(p, 0.03, BRASS, 0.1, 0.265, 0, 1);
  strut(p, 0.1, 0.24, 0, 0.17, 0.3, 0, 0.018, BRASS);
  // Pumparmen med tvärhandtag i båda ändar
  strut(p, -0.17, 0.31, 0.045, 0.19, 0.285, 0.045, 0.016, WOOD);
  strut(p, 0.02, 0.2, 0.045, 0.02, 0.3, 0.045, 0.018, IRON);
  for (const x of [-0.17, 0.19]) box(p, 0.016, 0.016, 0.13, WOOD_LIGHT, x, x < 0 ? 0.302 : 0.277, 0.045);
}
const PUMP_WHEELS = [[-0.12, 0.075], [0.12, 0.075]];
// Brandsprutan på väg. Origo är där den som drar står.
function makePump() {
  const rig = rollingRig(), at = -0.36;
  rig.part('firepump', d => pumpBody(group3(d, at)));
  for (const [x, r] of PUMP_WHEELS) for (const s of [-1, 1]) rig.wheel(at + x, r, s * 0.105);
  return { g: rig.g, roll: rig.roll };
}

MODELS.firehouse = (g, anim) => {
  const beam = '#5a3418', daub = '#efe0bd', X = -0.3;
  // Hallen: stenfot, stolpar, bakvägg och gavlar, öppen framåt
  box(g, 1.22, 0.03, 0.66, STONE_MID, X, 0, -0.08);
  for (let i = 0; i < 9; i++) box(g, 0.125, 0.034, 0.03, i % 2 ? STONE_LIGHT : STONE_DARK, X - 0.54 + i * 0.135, 0, 0.24);
  box(g, 1.16, 0.42, 0.05, daub, X, 0.03, -0.36);
  for (const s of [-1, 1]) {
    box(g, 0.05, 0.42, 0.56, daub, X + s * 0.56, 0.03, -0.1);
    for (const z of [-0.36, -0.1]) box(g, 0.062, 0.42, 0.05, beam, X + s * 0.56, 0.03, z);
    strut(g, X + s * 0.588, 0.06, -0.33, X + s * 0.588, 0.42, -0.12, 0.028, beam);
    strut(g, X + s * 0.588, 0.42, -0.08, X + s * 0.588, 0.06, 0.14, 0.028, beam);
  }
  studRow(g, X - 0.52, X + 0.52, 6, 0.03, 0.42, -0.386);
  for (let i = 0; i < 8; i++) box(g, 0.134, 0.008, 0.52, tone('#9a8468', (i % 3 - 1) * 0.03), X - 0.48 + i * 0.137, 0.03, -0.09);
  for (const x of [-0.58, -0.01, 0.58]) {
    box(g, 0.06, 0.42, 0.06, beam, X + x, 0.03, 0.17);
    box(g, 0.08, 0.035, 0.08, STONE_DARK, X + x, 0.03, 0.17);
  }
  for (const x of [-0.29, 0.285]) for (const s of [-1, 1]) strut(g, X + x + s * 0.26, 0.31, 0.17, X + x + s * 0.13, 0.435, 0.17, 0.04, beam);
  box(g, 1.24, 0.06, 0.07, beam, X, 0.43, 0.17);
  shingleRoof(g, 1.2, 0.62, 0.36, 0.48, FIRE_RED, daub, X, -0.09, { over: 0.07, rows: 6, cols: 14 });
  // Skylten över tornets port: en gyllene låga på röd sköld
  box(g, 0.13, 0.13, 0.016, PUMP_RED, 0.6, 0.29, 0.108);
  box(g, 0.15, 0.018, 0.02, BRASS, 0.6, 0.412, 0.108);
  cone(g, 0.032, 0.08, '#f2c14e', 0.6, 0.315, 0.12, 5);

  // Klocktornet: murad fot, timrad mitt, öppen klockstapel och spetsigt spåntak
  const T = 0.6, Z = -0.1;
  box(g, 0.4, 0.5, 0.4, STONE_MID, T, 0, Z);
  blocks(g, 0.4, 0.48, 0.4, 0, T, Z, STONE_MID, 26, 57);
  box(g, 0.43, 0.03, 0.43, STONE_LIGHT, T, 0.49, Z);
  timberStorey(g, 0.36, 0.48, 0.36, 0.52, T, Z, daub);
  gate(g, T, 0, Z + 0.2, 0.13, 0.2, WOOD);
  win(g, T, 0.74, Z + 0.18, { w: 0.08, h: 0.12, trim: beam, glass: GLASS, glow: 0.4 });
  win(g, T + 0.18, 0.74, Z, { w: 0.08, h: 0.12, ry: Math.PI / 2, trim: beam });
  box(g, 0.46, 0.035, 0.46, beam, T, 1.0, Z);
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      box(g, 0.045, 0.29, 0.045, beam, T + a * 0.18, 1.03, Z + b * 0.18);
      strut(g, T + a * 0.18, 1.22, Z + b * 0.18, T + a * 0.09, 1.31, Z + b * 0.18, 0.025, beam);
    }
    for (const y of [1.09, 1.14]) {
      box(g, 0.36, 0.02, 0.02, WOOD_LIGHT, T, y, Z + a * 0.18);
      box(g, 0.02, 0.02, 0.36, WOOD_LIGHT, T + a * 0.18, y, Z);
    }
  }
  box(g, 0.36, 0.035, 0.035, beam, T, 1.29, Z);
  const bell = mover(g, 'bell', T, 1.29, Z);
  lathe(bell, [[0.088, -0.15], [0.082, -0.135], [0.06, -0.09], [0.05, -0.05], [0.02, -0.025]], '#e0a92e', 0, 0, 0, 10);
  ball(bell, 0.02, IRON, 0, -0.155, 0);
  const cap = (r, h, y, color) => { cone(g, r, h, color, T, y, Z, 4).rotation.y = Math.PI / 4; };
  cap(0.37, 0.12, 1.31, tone(FIRE_RED, -0.03));
  cap(0.3, 0.38, 1.35, FIRE_RED);
  flag(g, T, 1.66, Z, PUMP_RED, '#f2c14e');

  // Brandsprutan, hinkarna, stegen och brandhakarna
  const pump = group3(g, X - 0.29, 0.038, 0.0, -Math.PI / 2);
  pump.scale.setScalar(LIFE_SCALE);
  pumpBody(pump);
  for (const [x, r] of PUMP_WHEELS) for (const s of [-1, 1]) spokeWheel(pump, x, r, s * 0.105, r);
  for (let i = 0; i < 5; i++) {
    const x = X + 0.09 + i * 0.095;
    cyl(g, 0.034, 0.026, 0.056, tone('#8a5a2b', (i % 2) * 0.03), x, 0.038, 0.1, 8);
    cyl(g, 0.036, 0.036, 0.008, IRON, x, 0.072, 0.1, 8);
    cyl(g, 0.027, 0.027, 0.004, '#5fb6e6', x, 0.092, 0.1, 8);
  }
  for (const s of [-1, 1]) strut(g, X + 0.2 + s * 0.045, 0.04, -0.26, X + 0.2 + s * 0.045, 0.46, -0.325, 0.018, WOOD_LIGHT);
  for (let i = 0; i < 6; i++) box(g, 0.09, 0.014, 0.014, WOOD_LIGHT, X + 0.2, 0.085 + i * 0.062, -0.268 - i * 0.0095);
  for (const x of [0.36, 0.44]) {
    strut(g, X + x, 0.04, -0.27, X + x + 0.03, 0.44, -0.325, 0.014, WOOD);
    strut(g, X + x + 0.03, 0.44, -0.32, X + x + 0.075, 0.41, -0.31, 0.014, IRON);
  }
  barrel(g, 0.35, 0.28, 0, 1.15);
  barrel(g, 0.86, 0.24, 0, 1.15);
  bush(g, 0.88, -0.38, 0.05);
};
Object.assign(HEIGHT, { firehouse: 1.75 });
Object.assign(BUILD_LOOK, { firehouse: { h: 1.75, fill: 0.93, pad: '#c3a570' } });
