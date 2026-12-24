'use strict';
// 3D: byggnadernas delar och modeller.

/* ---------- Delar till husen ----------
   Stil: "Stenriket" (England, 1400-tal). Få men stora detaljer, platta rena ytor,
   ljus huggen sten, vitkalkat korsvirke och tjocka branta halmtak. */
const smokeMat = new THREE.MeshLambertMaterial({ color: '#f1f5f9', emissive: '#4b5563', transparent: true, opacity: 0.7, depthWrite: false, flatShading: true });
const WOOD = '#6b3f1d', WOOD_LIGHT = '#a8713d', STONE = '#cfd0c8', STONE_DARK = '#9b9f9c', STONE_LIGHT = '#e6e6dd', GLASS = '#ffd46b', IRON = '#3a3d44';
const STONE_MID = '#bfc1ba', KEEP = '#dcdcd3', BEAM = '#8a5528', THATCH = '#e0b648', PLASTER = '#f2ecda', DARKGLASS = '#2f3140', RED = '#d33a2c', WATER = '#46a8e0', SLATE = '#4f5b70', COPPER = '#5f9b86', GOLD = '#f2c14e';

const tone = (color, light, hue = 0) => '#' + new THREE.Color(color).offsetHSL(hue, 0, light).getHexString();
const _soilC = new THREE.Color();
function soilTurfHex(grass, grade) {
  _soilC.set(grass);
  if (grade === 0) _soilC.offsetHSL(-0.06, -0.22, 0.11);
  else if (grade === 2) _soilC.offsetHSL(0.04, -0.1, -0.08);
  return '#' + _soilC.getHexString();
}

function group3(p, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  p.add(g);
  return g;
}
// En del som rör sig bakas till en egen form
function mover(p, kind, x = 0, y = 0, z = 0) {
  const g = group3(p, x, y, z);
  g.userData.mover = kind;
  return g;
}
// Skiva med framsidan mot +z (hjul, valv, stockändar)
const disc = (p, r, depth, color, x = 0, y = 0, z = 0, seg = 12) => {
  const m = cyl(p, r, r, depth, color, x, y - depth / 2, z, seg);
  m.rotation.x = Math.PI / 2;
  return m;
};
// Balk mellan två punkter
const STRUT_UP = new THREE.Vector3(0, 1, 0);
function strut(p, x1, y1, z1, x2, y2, z2, t, color) {
  const dir = new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1);
  const len = dir.length();
  const m = mesh(p, geo('unit', () => new THREE.BoxGeometry(1, 1, 1)), color, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
  m.scale.set(t, len, t);
  m.quaternion.setFromUnitVectors(STRUT_UP, dir.normalize());
  return m;
}
// Yta av ringar med punkter, med platt lock överst
function loft(p, rings, color) {
  const points = [];
  const face = (a, b, c) => points.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const seg = rings[0].length;
  for (let li = 0; li < rings.length - 1; li++) {
    const low = rings[li], high = rings[li + 1];
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      face(low[i], high[i], low[j]);
      face(low[j], high[i], high[j]);
    }
  }
  const last = rings[rings.length - 1];
  const mid = new THREE.Vector3();
  for (const v of last) mid.add(v);
  mid.multiplyScalar(1 / seg);
  for (let i = 0; i < seg; i++) face(last[i], mid, last[(i + 1) % seg]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return mesh(p, g, color); // tillfällig; bakas in och kastas
}
// Kantigt stenblock med platt topp, byggsten för berg och stenbrott
function rockBlock(p, rand, x, y, z, r, h, color, { seg = 6, taper = 0.84, cap = null, capH = 0.05 } = {}) {
  const turn = rand() * 6.3;
  const shape = Array.from({ length: seg }, (_, i) => [turn + (i + (rand() - 0.5) * 0.45) / seg * Math.PI * 2, r * (0.86 + rand() * 0.28)]);
  const ring = (k, atY) => shape.map(([a, d]) => new THREE.Vector3(x + Math.cos(a) * d * k, atY, z + Math.sin(a) * d * k));
  const top = ring(taper, y + h);
  tag(loft(p, [ring(1, y), top], color), { snow: 0.75 });
  if (cap) tag(loft(p, [ring(taper * 1.08, y + h - capH * 0.45), ring(taper * 0.86, y + h + capH * 0.55)], cap), { snow: 1 });
}

// Svarvad form av punkter [radie, höjd], nerifrån och upp
function lathe(p, points, color, x = 0, y = 0, z = 0, seg = 10) {
  return mesh(p, geo(`l${seg},${points.join(';')}`, () =>
    new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), seg)), color, x, y, z);
}
// Låda med y i mitten (för delar som ska vridas runt sin mitt)
const cbox = (p, w, h, d, color, x = 0, y = 0, z = 0) => box(p, w, h, d, color, x, y - h / 2, z);
// Några få stora stenblock som sticker ut ur väggarna
function blocks(p, w, h, d, y, x, z, color, n, seed) {
  const rand = seeded(seed);
  for (let i = 0; i < n; i++) {
    const side = i % 4, u = rand() - 0.5, v = Math.floor(rand() * Math.max(1, (h - 0.02) / 0.055)) * 0.055 + 0.012;
    const c = tone(color, i % 3 ? -0.07 : 0.06);
    if (side < 2) box(p, 0.075, 0.045, 0.012, c, x + u * Math.max(0, w - 0.09), y + v, z + (side ? 1 : -1) * d / 2);
    else box(p, 0.012, 0.045, 0.075, c, x + (side === 3 ? 1 : -1) * w / 2, y + v, z + u * Math.max(0, d - 0.09));
  }
}
// Breda tinnar runt en fyrkantig topp. y är takets undersida.
function merlons(p, w, d, y, x, z, color, under) {
  box(p, w, 0.045, d, under, x, y, z);
  tag(box(p, w - 0.08, 0.008, d - 0.08, tone(under, -0.1), x, y + 0.045, z), { snow: 0.85 });
  const row = (len, put) => {
    const n = Math.max(2, Math.round(len / 0.13));
    const m = Math.min(0.075, len / (n * 1.7 - 0.7));
    for (let i = 0; i < n; i++) put(-len / 2 + m / 2 + i * (len - m) / (n - 1), m, i === 0 || i === n - 1);
  };
  row(w, (o, m) => { for (const s of [-1, 1]) tag(box(p, m, 0.065, 0.045, color, x + o, y + 0.045, z + s * (d / 2 - 0.0225)), { snow: 0.85 }); });
  // Hörnen finns redan, så sidorna får bara mellanrummen
  row(d, (o, m, corner) => { if (!corner) for (const s of [-1, 1]) tag(box(p, 0.045, 0.065, m, color, x + s * (w / 2 - 0.0225), y + 0.045, z + o), { snow: 0.85 }); });
}
// Fyrkantigt torn med platt topp
function squareTower(p, x, z, w, h, color, seed, y = 0) {
  box(p, w + 0.035, 0.06, w + 0.035, tone(color, -0.14), x, y, z);
  box(p, w, h, w, color, x, y, z);
  blocks(p, w, h - 0.03, w, y + 0.03, x, z, color, 8, seed);
  merlons(p, w + 0.05, w + 0.05, y + h, x, z, tone(color, 0.06), tone(color, -0.05));
}
// Stort brant sadeltak med rejält utsprång (tegel, spån, skiffer). Nocken längs x, eller längs z med alongZ.
function bigRoof(p, w, d, rise, y, color, gable, x = 0, z = 0, { alongZ = false, over = 0.06, end = 0.045, t = 0.04 } = {}) {
  const g = group3(p, x, y, z, alongZ ? Math.PI / 2 : 0);
  roof(g, w, rise, d, gable);
  const half = d / 2, angle = Math.atan2(rise, half);
  const run = half + over, fall = rise * run / half;
  for (const s of [-1, 1]) {
    tag(cbox(g, w + end * 2, t, Math.hypot(run, fall), s > 0 ? color : tone(color, -0.035), 0, rise - fall / 2 + t * 0.55, s * run / 2), { snow: 0.92 }).rotation.x = s * angle;
  }
  tag(box(g, w + end * 2 + 0.012, 0.045, 0.06, tone(color, -0.08), 0, rise + 0.005), { snow: 0.9 });
  return g;
}
// Tjockt halmtak med mjukt välvd profil. w x d är husets väggar.
function thatch(p, w, d, rise, y, color, gable, x = 0, z = 0, { alongZ = false, over = 0.065, end = 0.05, thick = 0.065 } = {}) {
  const g = group3(p, x, y, z, alongZ ? Math.PI / 2 : 0);
  roof(g, w, rise, d, gable);
  const half = d / 2 + over, high = rise * half / (d / 2), low = rise - high;
  const long = w + end * 2;
  tag(mesh(g, geo(`thatch${long},${half},${high},${thick}`, () => {
    const n = 3, line = [];
    for (let i = -n; i <= n; i++) {
      const k = 1 - Math.abs(i / n);
      line.push([i / n * half, high * (k + 0.12 * Math.sin(k * Math.PI)) - (i ? 0 : high * 0.04)]);
    }
    const points = line.map(([a, b]) => new THREE.Vector2(a, b + thick))
      .concat(line.slice().reverse().map(([a, b]) => new THREE.Vector2(a * 0.95, b - 0.004)));
    const s = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: long, bevelEnabled: false });
    s.translate(0, 0, -long / 2);
    s.rotateY(Math.PI / 2);
    return s;
  }), color, 0, low, 0), { snow: 0.9 });
  tag(box(g, long + 0.025, 0.045, 0.075, tone(color, -0.14), 0, rise + thick - 0.032), { snow: 0.9 });
  return g;
}
// Skala för allt levande: människor, hästar, kor och får, och kärrorna de drar. Husen ritas i en annan skala,
// så talet är valt för att en bybo ska gå in genom en vanlig dörr (cirka 0,22 rutor hög) utan att slå i huvudet.
const LIFE_SCALE = 0.75;
// Enkel öppning med omfattning
function win(p, x, y, z, { w = 0.04, h = 0.065, ry = 0, trim = '#f1e9d6', glass = DARKGLASS, glow = 0 } = {}) {
  const g = group3(p, x, y, z, ry);
  box(g, w + 0.022, h + 0.022, 0.012, trim, 0, -0.011);
  const pane = box(g, w, h, 0.022, glass);
  if (glow) tag(pane, { glow });
}
// Rundbågad träport, framsidan mot +z
function gate(p, x, y, z, w, h, trim = '#e6e0d0', ry = 0) {
  const g = group3(p, x, y, z, ry);
  g.userData.door = w + 0.036; // läses när modellen bakas: därifrån går en liten stig till vägen
  g.userData.doorHeight = h + w / 2;
  box(g, w + 0.036, h, 0.016, trim);
  disc(g, w / 2 + 0.018, 0.016, trim, 0, h, 0, 10);
  box(g, w, h, 0.028, BEAM);
  disc(g, w / 2, 0.028, BEAM, 0, h, 0, 10);
  box(g, 0.008, h + w * 0.35, 0.034, '#5a3418');
  box(g, w * 0.9, 0.012, 0.038, IRON, 0, h * 0.7);
}
// Vimpel som fladdrar
function flag(p, x, y, z, color, stripe = '#f6f1e2') {
  cyl(p, 0.007, 0.009, 0.25, '#3b2a17', x, y, z, 5);
  ball(p, 0.016, '#f2c14e', x, y + 0.26, z);
  const cloth = (key, len, h, tint, lift) => tag(mesh(p, geo(key, () => {
    const g = new THREE.PlaneGeometry(len, h, 6, 1);
    g.translate(len / 2, 0, 0);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (1 - a.getX(i) / len * 0.65));
    return g;
  }), tint, x + 0.006, y + 0.19, z + lift), { flag: 1, double: true, snow: 0 });
  cloth('flagCloth', 0.17, 0.1, color, 0);
  cloth('flagStripe', 0.15, 0.022, stripe, 0.003);
}
// Stor fana på hög stång
function standard(p, x, y, z, color, stripe, s = 1.35) {
  const g = group3(p, x, y, z);
  g.scale.setScalar(s);
  flag(g, 0, 0, 0, color, stripe);
}
// Hängande standar
function banner(p, x, y, z, color, mark = '#f2c14e', ry = 0) {
  const g = group3(p, x, y, z, ry);
  box(g, 0.11, 0.013, 0.02, '#4a2a12', 0, -0.004);
  const hang = (key, w, h, dy, tint, lift) => tag(mesh(g, geo(key, () => {
    const s = new THREE.PlaneGeometry(w, h, 1, 4);
    s.translate(0, -h / 2, 0);
    return s;
  }), tint, 0, dy, lift), { banner: 0.16, double: true, snow: 0 });
  hang('bannerCloth', 0.08, 0.17, 0, color, 0.014);
  hang('bannerMark', 0.028, 0.08, -0.035, mark, 0.018);
}
function torch(p, anim, x, y, z) {
  box(p, 0.016, 0.09, 0.016, WOOD, x, y, z);
  tag(cone(p, 0.018, 0.045, '#ffa229', x, y + 0.09, z, 5), { glow: 1.4 });
  anim.flames.push({ x, y: y + 0.12, z, size: 0.8 });
}
function chimney(p, anim, x, y, z, tall = 0.22, color = STONE_DARK) {
  box(p, 0.09, tall, 0.09, color, x, y, z);
  tag(box(p, 0.115, 0.035, 0.115, tone(color, 0.12), x, y + tall, z), { snow: 0.85 });
  if (anim) anim.smoke.push({ x, y: y + tall + 0.07, z, size: 1 });
}
function barrel(p, x, z, y = 0, s = 1) {
  const g = group3(p, x, y, z);
  g.scale.setScalar(s);
  cyl(g, 0.04, 0.04, 0.105, '#a8713d', 0, 0, 0, 8);
  for (const k of [0.018, 0.074]) cyl(g, 0.045, 0.045, 0.013, IRON, 0, k, 0, 8);
}
function crate(p, x, z, s = 0.09, y = 0, ry = 0.3) {
  const g = group3(p, x, y, z, ry);
  box(g, s, s * 0.85, s, '#b7793a');
  box(g, s * 1.08, s * 0.14, s * 1.08, '#8a5a2b', 0, s * 0.72);
}
function sackAt(p, x, z, color = '#e3d4ae', y = 0) {
  ball(p, 0.052, color, x, y + 0.042, z).rotation.set(x * 11, z * 7, 0.2);
  cone(p, 0.025, 0.04, color, x, y + 0.075, z, 5);
}
// Stockstapel; stockarna ligger längs z
function logPile(p, x, y, z, len, ry = 0) {
  const g = group3(p, x, y, z, ry);
  for (const [dx, dy] of [[-0.082, 0.04], [0, 0.04], [0.082, 0.04], [-0.041, 0.108], [0.041, 0.108], [0, 0.176]]) {
    disc(g, 0.04, len, '#8a5428', dx, dy, 0, 7);
    disc(g, 0.029, len + 0.008, '#e9bd75', dx, dy, 0, 7);
  }
}
function cart(p, x, z, ry, load) {
  const g = group3(p, x, 0, z, ry);
  box(g, 0.19, 0.025, 0.11, '#a8713d', 0, 0.062);
  for (const s of [-0.055, 0.055]) {
    box(g, 0.19, 0.035, 0.014, BEAM, 0, 0.082, s);
    disc(g, 0.048, 0.018, '#5a3418', -0.025, 0.048, s * 1.35, 9);
    strut(g, 0.08, 0.075, s * 0.6, 0.19, 0.02, s * 0.6, 0.012, BEAM);
  }
  for (const [dx, dz] of [[-0.05, -0.022], [0.04, 0.02], [-0.005, 0.004]]) ball(g, 0.043, load, dx, 0.112, dz);
}
// Gärdsgård: få grova stolpar och två slanor
function fence(p, x1, z1, x2, z2, color = '#a8713d') {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  const posts = Math.max(1, Math.round(len / 0.23));
  for (let i = 0; i <= posts; i++) box(p, 0.032, 0.12, 0.032, WOOD, x1 + dx * i / posts, 0, z1 + dz * i / posts);
  for (const y of [0.045, 0.088]) box(p, len, 0.018, 0.014, color, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = -Math.atan2(dz, dx);
}
function bush(p, x, z, r = 0.058, color = '#4fa738') {
  tag(ball(p, r, color, x, r * 0.7, z), { snow: 0.7 });
  tag(ball(p, r * 0.68, tone(color, 0.08), x + r * 0.8, r * 0.45, z + r * 0.3), { snow: 0.7 });
}
// Vitkalkad våning med mörkt korsvirke
function timberStorey(p, w, h, d, y, x = 0, z = 0, wall = PLASTER, beam = '#5a3418') {
  box(p, w, h, d, wall, x, y, z);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(p, 0.034, h, 0.034, beam, x + sx * (w / 2 - 0.008), y, z + sz * (d / 2 - 0.008));
  box(p, w + 0.018, 0.028, d + 0.018, beam, x, y + h - 0.028, z);
  for (const q of [-1, 1]) {
    strut(p, x + q * (w / 2 - 0.02), y + 0.01, z + d / 2 + 0.004, x + q * (w / 2 - 0.11), y + h - 0.02, z + d / 2 + 0.004, 0.022, beam);
    strut(p, x + q * (w / 2 - 0.02), y + 0.01, z - d / 2 - 0.004, x + q * (w / 2 - 0.11), y + h - 0.02, z - d / 2 - 0.004, 0.022, beam);
    box(p, 0.014, h, 0.026, beam, x + q * (w / 2 + 0.002), y, z);
  }
}

// Stående stolpar tätt längs en vägg. Väggen går längs x vid z = at, eller längs z vid x = at med alongZ.
function studRow(p, from, to, n, y, h, at, alongZ = false, beam = '#5a3418') {
  for (let i = 0; i <= n; i++) {
    const u = from + (to - from) * i / n;
    box(p, alongZ ? 0.014 : 0.022, h, alongZ ? 0.022 : 0.014, beam, alongZ ? at : u, y, alongZ ? u : at);
  }
}

// --- Böjda former: skrov, segel, snidade stolpar, spåntak och nät ---
// Yta genom ett rutnät av punkter. Framsidan ligger åt i × j; flip vänder den, fx.double ger båda sidor.
function surf(p, grid, color, fx = {}, flip = false) {
  const points = [];
  const face = (a, b, c) => { for (const v of flip ? [a, c, b] : [a, b, c]) points.push(v.x, v.y, v.z); };
  for (let i = 0; i < grid.length - 1; i++) {
    for (let j = 0; j < grid[i].length - 1; j++) {
      const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
      face(a, b, c);
      face(a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return tag(mesh(p, g, color), fx); // tillfällig; bakas in och kastas
}
// Böjd balk genom punkterna [x, y]. width(t) är tjockleken från början (0) till slutet (1).
function sweep(p, points, width, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const n = points.length * 4, rings = [];
  for (let i = 0; i <= n; i++) {
    const at = curve.getPoint(i / n), dir = curve.getTangent(i / n), k = width(i / n) / 2;
    rings.push([[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([a, b]) => new THREE.Vector3(at.x - dir.y * a * k, at.y + dir.x * a * k, b * k * 0.75)));
  }
  rings.push(rings[n].map(() => curve.getPoint(1))); // lock i änden
  return surf(p, rings, color);
}
// Klinkbyggt skrov längs x med fören mot +x och vattenlinjen på y = 0.
// Ger tillbaka half(t) och rail(t): halva bredden och relingens höjd, där t går från -1 (akter) till 1 (för).
function shipHull(p, { len, beam, side, draft, rise, strakes, color, inside, deck, n = 22 }) {
  const half = t => beam / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.5)), 0.75);
  const rail = t => side + rise * Math.pow(Math.abs(t), 3.2);
  const keel = t => -draft + (draft + side * 0.75 + rise * 0.55) * Math.pow(Math.abs(t), 6);
  const BEND = 1.45;
  // Punkt på skrovets sida s, från kölen (v = 0) till relingen (v = 1)
  const at = (t, v, s, out = 0, up = 0) => {
    const b = half(t), k = keel(t);
    return new THREE.Vector3(
      t * len / 2 * (0.93 + 0.07 * v),
      k + (rail(t) - k) * (1 - Math.cos(v * BEND)) / (1 - Math.cos(BEND)) + up,
      s * (b * Math.sin(v * BEND) / Math.sin(BEND) + out * Math.min(1, b * 14))
    );
  };
  const stations = Array.from({ length: n + 1 }, (_, i) => -1 + 2 * i / n);
  for (const s of [-1, 1]) {
    // Varje bord ligger lite utanpå det under
    for (let j = 0; j < strakes; j++) {
      const low = j / strakes, high = (j + 1) / strakes;
      surf(p, stations.map(t => [at(t, low, s), at(t, low, s, 0.016), at(t, high, s, 0.003)]), tone(color, j % 2 ? 0.05 : -0.02), {}, s < 0);
    }
    surf(p, stations.map(t => [at(t, 0.45, s, -0.02), at(t, 1, s, -0.02)]), inside, {}, s > 0);
    surf(p, stations.map(t => [at(t, 1, s, -0.03, -0.004), at(t, 1, s, -0.03, 0.022), at(t, 1, s, 0.022, 0.022), at(t, 1, s, 0.022)]), tone(color, 0.12), {}, s > 0);
  }
  surf(p, stations.slice(1, -1).map(t => [-1, 1].map(s => {
    const v = at(t, 0.6, s, -0.02);
    v.y = Math.max(0.035, keel(t) + 0.03);
    return v;
  })), deck, {}, true);
  return { half, rail };
}
// Bukigt råsegel med stående ränder, vinden mot +x. Ger tillbaka de två nedre hörnen.
function squareSail(p, x, y, w, h, belly, colors, stripes = 8) {
  const at = (u, v) => new THREE.Vector3(
    x + belly * Math.sin(Math.PI * (0.12 + 0.8 * v)) * (0.45 + 0.55 * Math.cos(u * 1.5)),
    y - v * h + 0.05 * h * v * Math.cos(u * 3),
    u * w / 2 * (1 - 0.1 * v)
  );
  for (let i = 0; i < stripes; i++) {
    const rows = Array.from({ length: 9 }, (_, j) => [0, 0.5, 1].map(k => at(-1 + 2 * (i + k) / stripes, j / 8)));
    surf(p, rows, colors[i % 2], { double: true, snow: 0 });
  }
  return [at(-1, 1), at(1, 1)];
}
// Rundsköld med fyra fält, framsidan mot side (+1 eller -1) längs z
function roundShield(p, x, y, z, side, color, mark) {
  const g = group3(p, x, y, z, side > 0 ? 0 : Math.PI);
  g.rotation.x = side * -0.12;
  disc(g, 0.066, 0.014, '#4a2a12', 0, 0, 0, 14);
  disc(g, 0.058, 0.02, color, 0, 0, 0.002, 14);
  for (const turn of [0, Math.PI]) mesh(g, geo('shieldQuarter', () => new THREE.CircleGeometry(0.057, 5, 0, Math.PI / 2)), mark, 0, 0, 0.0135).rotation.z = turn;
  ball(g, 0.017, '#c9ccd0', 0, 0, 0.014);
}
// Sadeltak av spån i rader, nocken längs x
function shingleRoof(p, w, d, rise, y, color, gable, x = 0, z = 0, { over = 0.05, rows = 5, cols = 8 } = {}) {
  const g = group3(p, x, y, z);
  roof(g, w, rise, d, gable);
  const run = d / 2 + over, fall = rise * run / (d / 2), angle = Math.atan2(rise, d / 2);
  const wide = w + 0.09, long = Math.hypot(run, fall) / rows * 1.35;
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const down = (r + 0.5) / rows, shade = (r * 7 + c * 13) % 5 - 2;
    tag(cbox(g, wide / cols - 0.004, 0.018, long, tone(color, shade * 0.014 - (s < 0 ? 0.02 : 0)),
      -wide / 2 + (c + 0.5) * wide / cols, rise - down * fall + 0.022 + (shade % 2) * 0.002, s * down * run), { snow: 0.92 }).rotation.x = s * (angle - 0.07);
  }
  tag(box(g, wide + 0.02, 0.035, 0.05, tone(color, -0.1), 0, rise + 0.012), { snow: 0.9 });
}
// Fiskenät på tork mellan två stolpar längs x
function fishNet(p, x1, x2, z, top, drop) {
  const THREAD = '#8fa3a8', n = 7, rows = 4;
  for (const x of [x1, x2]) box(p, 0.022, top + 0.03, 0.022, WOOD, x, 0, z);
  box(p, x2 - x1 + 0.05, 0.016, 0.016, WOOD_LIGHT, (x1 + x2) / 2, top, z);
  const across = u => x1 + (x2 - x1) * u;
  const hang = (u, k) => top - drop * (0.75 + 0.25 * Math.sin(u * Math.PI)) * k;
  for (let i = 0; i <= n; i++) strut(p, across(i / n), top, z, across(i / n), hang(i / n, 1), z + 0.02, 0.005, THREAD);
  for (let r = 1; r <= rows; r++) for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    strut(p, across(a), hang(a, r / rows), z + 0.005 * r, across(b), hang(b, r / rows), z + 0.005 * r, 0.005, THREAD);
  }
  for (let i = 0; i < 4; i++) ball(p, 0.013, '#d9803a', across((i + 0.5) / 4), hang((i + 0.5) / 4, 1), z + 0.022);
}

// Runt torn med spetsigt skiffertak. slits är vinklar där det sitter ett fönster (0 = mot +z).
// Med hang växer tornet ut ur ett hörn i stället för att stå på marken.
function roundTower(p, x, z, r, h, roofH, { y = 0, color = STONE, hang = false, slits = [], light = 0, seg = 12 } = {}) {
  if (hang) {
    cyl(p, r, r * 0.35, r * 1.3, tone(color, -0.06), x, y - r * 1.3, z, seg);
    cyl(p, r, r, h, color, x, y, z, seg);
  } else {
    cyl(p, r, r * 1.07, h, color, x, y, z, seg);
    cyl(p, r * 1.12, r * 1.16, 0.05, STONE_DARK, x, y, z, seg);
    cyl(p, r * 1.05, r * 1.06, 0.022, STONE_DARK, x, y + h * 0.6, z, seg);
  }
  cyl(p, r * 1.2, r * 1.02, 0.05, tone(color, -0.05), x, y + h, z, seg);
  tag(cyl(p, r * 1.36, r * 1.36, 0.014, tone(SLATE, -0.08), x, y + h + 0.045, z, seg), { snow: 0.9 });
  tag(cone(p, r * 1.34, roofH, SLATE, x, y + h + 0.05, z, seg), { snow: 0.9 });
  cone(p, 0.012, 0.06, GOLD, x, y + h + 0.03 + roofH, z, 5);
  for (const a of slits) {
    win(p, x + Math.sin(a) * r * 0.985, y + h * 0.72, z + Math.cos(a) * r * 0.985,
      { w: 0.024, h: 0.075, ry: a, trim: STONE_DARK, glass: light ? GLASS : DARKGLASS, glow: light });
  }
}

// Vilka grannar vägen eller muren kopplar till. Bitar: -x, +x, -y, +y
function linkMask(type, gx, gy) {
  const kinds = type === 'road' ? ['road', 'gate', 'castle', 'market', 'bigmarket', 'square', 'tavern'] : ['wall', 'woodwall', 'gate', 'tower', 'castle'];
  let mask = 0;
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy], i) => {
    const b = state?.tiles[gy + dy]?.[gx + dx]?.building;
    if (b && kinds.includes(b.type)) mask |= 1 << i;
  });
  return mask;
}
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
// Hur stor del av rutan vägbädden täcker (anslutningarna går alltid ut till kanten)
const ROAD_W = 0.6;

// === NYA-BYGGNADER START: HELPERS ===
// Gavelformad topp (spetsbåge, taktrekant) i ett tunt plan, framsidan mot +z. y0 är undersidan.
function gablet(p, width, rise, thick, color, y0, x = 0, z = 0) {
  const t = group3(p, x, y0, z, Math.PI / 2);
  return roof(t, thick, rise, width, color);
}
// Spetsbågefönster (gotik), framsidan mot +z. y är fönstrets undersida.
function gothicWin(p, x, y, z, { w = 0.06, h = 0.14, ry = 0, trim = STONE_LIGHT, glass = GLASS, glow = 0, bar = STONE_MID } = {}) {
  const g = group3(p, x, y, z, ry);
  const apex = w * 0.78;
  box(g, w + 0.026, h, 0.012, trim);
  gablet(g, w + 0.026, apex + 0.014, 0.012, trim, h);
  box(g, w + 0.05, 0.012, 0.03, trim, 0, -0.011);
  const pane = box(g, w, h, 0.022, glass);
  const top = gablet(g, w, apex, 0.022, glass, h);
  if (glow) { tag(pane, { glow }); tag(top, { glow }); }
  box(g, 0.009, h + apex * 0.5, 0.032, bar);
  box(g, w, 0.009, 0.032, bar, 0, h * 0.55);
}
// Spetsbågeportal med trädörr och järnbeslag, framsidan mot +z
function gothicDoor(p, x, y, z, w, h, trim = STONE_LIGHT, ry = 0) {
  const g = group3(p, x, y, z, ry);
  g.userData.door = w + 0.06;
  const apex = w * 0.8;
  g.userData.doorHeight = h + apex;
  box(g, w + 0.06, h, 0.024, trim);
  gablet(g, w + 0.06, apex + 0.03, 0.024, trim, h);
  box(g, w + 0.095, 0.016, 0.034, STONE_MID, 0, -0.016);
  box(g, w, h, 0.034, '#5a3418');
  gablet(g, w, apex, 0.034, '#5a3418', h);
  box(g, 0.009, h + apex * 0.55, 0.04, '#3a2210');
  for (const k of [0.28, 0.62]) box(g, w * 0.92, 0.014, 0.042, IRON, 0, h * k);
}
// Rosettfönster: runt glas i stenring med ekrar, framsidan mot +z, mitten i x,y,z
function roseWindow(p, x, y, z, r, ry = 0, trim = STONE_LIGHT) {
  const g = group3(p, x, y, z, ry);
  disc(g, r + 0.022, 0.014, trim, 0, 0, 0, 14);
  tag(disc(g, r, 0.024, GLASS, 0, 0, 0, 14), { glow: 0.7 });
  for (let i = 0; i < 4; i++) cbox(g, r * 2, 0.011, 0.034, STONE_MID).rotation.z = i * Math.PI / 4;
  disc(g, r * 0.3, 0.036, trim, 0, 0, 0, 8);
}
// Halvcylinder (tunnelvalv) med axeln längs x, y är valvets fot. flat < 1 gör det lägre.
function halfVault(p, r, len, color, x, y, z, flat = 0.75, seg = 12) {
  const m = mesh(p, geo(`hv${r},${len},${seg}`, () => new THREE.CylinderGeometry(r, r, len, seg, 1, false, Math.PI, Math.PI)), color, x, y, z);
  m.rotation.z = -Math.PI / 2;
  m.scale.x = flat;
  return m;
}
// Hängande torkad fisk; y är upphängningspunkten
function hangFish(p, x, y, z, len = 0.08, color = '#aeb9bf', ry = 0) {
  const g = group3(p, x, y, z, ry);
  box(g, 0.004, 0.026, 0.004, '#3b2a17', 0, -0.026);
  ball(g, 0.025, color, 0, -0.026 - len / 2, 0).scale.set(0.5, len * 20, 0.75);
  box(g, 0.028, 0.018, 0.004, tone(color, -0.14), 0, -0.026 - len - 0.008);
}
// Hängande skinka eller rökt kött; y är upphängningspunkten
function hangHam(p, x, y, z, s = 1, color = '#a4483a') {
  const g = group3(p, x, y, z);
  g.scale.setScalar(s);
  box(g, 0.004, 0.03, 0.004, '#3b2a17', 0, -0.03);
  ball(g, 0.03, color, 0, -0.066, 0).scale.set(1, 1.3, 0.9);
  ball(g, 0.016, tone(color, 0.1), 0, -0.1, 0.004);
  box(g, 0.008, 0.016, 0.008, '#efe3c4', 0, -0.024 - 0.012);
}
// Torkställning av två kryss-sparrar och en tvärslå mellan x1 och x2 vid z
function dryRack(p, x1, x2, z, top, color = WOOD, lower = false) {
  for (const x of [x1, x2]) {
    strut(p, x, 0, z - 0.06, x, top, z, 0.018, color);
    strut(p, x, 0, z + 0.06, x, top, z, 0.018, color);
  }
  box(p, x2 - x1 + 0.06, 0.018, 0.02, color, (x1 + x2) / 2, top - 0.012, z);
  if (lower) box(p, x2 - x1, 0.014, 0.016, tone(color, 0.08), (x1 + x2) / 2, top * 0.55, z);
}
// Flätad korg, med äpplen eller annat i
function basket(p, x, z, y = 0, fruit = '#d33a2c', n = 5) {
  cyl(p, 0.062, 0.046, 0.055, '#b98a4e', x, y, z, 8);
  cyl(p, 0.066, 0.066, 0.01, '#8a6236', x, y + 0.046, z, 8);
  for (let i = 0; i < n; i++) {
    const a = i / Math.max(1, n - 1) * Math.PI * 2;
    ball(p, 0.025, i % 2 ? fruit : tone(fruit, 0.07), x + (i < n - 1 ? Math.cos(a) * 0.03 : 0), y + 0.066 + (i < n - 1 ? 0 : 0.016), z + (i < n - 1 ? Math.sin(a) * 0.03 : 0));
  }
}
// Salttunna / karkar: kind 0 salt, 1 saltad fisk, 2 lake
function saltVat(p, x, z, kind = 0, y = 0, r = 0.09) {
  cyl(p, r, r * 0.9, 0.105, '#a8713d', x, y, z, 10);
  for (const k of [0.02, 0.078]) cyl(p, r * 1.04, r * 1.04, 0.012, IRON, x, y + k, z, 10);
  if (kind === 0) {
    cyl(p, r * 0.9, r * 0.9, 0.012, '#f6f4ee', x, y + 0.1, z, 10);
    tag(cone(p, r * 0.5, 0.05, '#fbfaf5', x, y + 0.108, z, 7), { snow: 0 });
  } else if (kind === 1) {
    cyl(p, r * 0.9, r * 0.9, 0.012, '#e6e2d6', x, y + 0.1, z, 10);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4;
      const f = ball(p, 0.03, i % 2 ? '#9fb0b8' : '#b9c4c9', x + Math.cos(a) * r * 0.42, y + 0.116, z + Math.sin(a) * r * 0.42);
      f.scale.set(1.6, 0.5, 0.7);
      f.rotation.y = -a + 0.6;
    }
  } else {
    cyl(p, r * 0.9, r * 0.9, 0.012, '#8c9a86', x, y + 0.1, z, 10);
  }
}
// Parkbänk, sittplatsen vänd mot +z
function bench(p, x, z, ry = 0) {
  const g = group3(p, x, 0.012, z, ry);
  for (const s of [-1, 1]) box(g, 0.016, 0.05, 0.06, STONE_MID, s * 0.065, 0);
  box(g, 0.17, 0.016, 0.06, WOOD_LIGHT, 0, 0.05);
  box(g, 0.17, 0.045, 0.012, WOOD, 0, 0.066, -0.028);
}
// Lågpolygon-träd för park och kyrkogård
function parkTree(p, x, z, s = 1, color = '#3f8a32') {
  cyl(p, 0.026 * s, 0.036 * s, 0.17 * s, '#6b3f1d', x, 0.012, z, 6);
  tag(ball(p, 0.15 * s, color, x, 0.27 * s, z), { snow: 0.75, sway: 0.03, base: 0.18 });
  tag(ball(p, 0.11 * s, tone(color, 0.07), x + 0.07 * s, 0.34 * s, z - 0.04 * s), { snow: 0.7, sway: 0.03, base: 0.18 });
  tag(ball(p, 0.1 * s, tone(color, -0.03), x - 0.07 * s, 0.31 * s, z + 0.05 * s), { snow: 0.7, sway: 0.03, base: 0.18 });
}
// Palissadarm av spetsade timmerstockar, från mitten (eller from) ut till rutans kant
function woodArm(g, dx, dy, from) {
  const len = 0.5 - from;
  const at = (a, c) => [dx ? dx * a : c, dy ? dy * a : c];
  const slab = (a, c, l, w, h, y, color) => {
    const [x, z] = at(a, c);
    return box(g, dx ? l : w, h, dy ? l : w, color, x, y, z);
  };
  const bark = ['#7a4a24', '#8a5a30', '#6b3f1d', '#94623a'];
  const n = Math.max(2, Math.round(len / 0.0625));
  const step = len / n;
  for (let i = 0; i < n; i++) {
    const a = from + (i + 0.5) * step;
    for (const s of [-1, 1]) {
      const k = i * 2 + (s > 0 ? 1 : 0);
      const h = 0.35 + ((k * 5) % 4) * 0.016;
      const tint = bark[(k * 3) % 4];
      const [x, z] = at(a, s * 0.085);
      cyl(g, 0.034, 0.038, h, tint, x, 0, z, 6);
      tag(cone(g, 0.036, 0.085, tone(tint, 0.09), x, h, z, 6), { snow: 0.85 });
    }
  }
  const mid = from + len / 2;
  // Gångbräda mellan raderna på tvärbalkar
  for (const c of [-0.03, 0, 0.03]) tag(slab(mid - (c ? 0 : 0.012), c, len - (c ? 0.02 : 0), 0.03, 0.016, 0.335, c ? WOOD_LIGHT : tone(WOOD_LIGHT, -0.06)), { snow: 0.8 });
  const beams = Math.max(1, Math.round(len / 0.125));
  for (let i = 0; i < beams; i++) slab(from + (i + 0.5) * len / beams, 0, 0.035, 0.27, 0.028, 0.3, WOOD);
  // Järnband och rep runt stockarna
  for (const s of [-1, 1]) {
    slab(mid, s * 0.126, len, 0.012, 0.018, 0.12, IRON);
    slab(mid, s * 0.126, len, 0.012, 0.014, 0.27, '#b79a62');
  }
  // Grova stolpar som sticker upp över raden
  slab(from + len * 0.5, 0.085, 0.07, 0.07, 0.43, 0, '#5a3a20');
  slab(from + len * 0.5, -0.085, 0.07, 0.07, 0.43, 0, '#5a3a20');
  for (const s of [-1, 1]) {
    const [x, z] = at(from + len * 0.5, s * 0.085);
    tag(cone(g, 0.05, 0.09, '#a8713d', x, 0.43, z, 4), { snow: 0.85 });
  }
}
// === NYA-BYGGNADER END: HELPERS ===

const MODELS = {
  // 2×2 kungaborg: ringmur med runda torn, porthus med vindbrygga och ett högt kärntorn. Nivå 2 kapell, nivå 3 stor sal.
  castle(g, anim, mask, variant = 0) {
    const lvl = Math.max(1, variant || 1);
    const F = 0.7, wallH = 0.36 + lvl * 0.05;
    box(g, 1.98, 0.014, 1.98, '#b9a57a');
    box(g, 1.24, 0.012, 1.24, '#a99a7c', 0, 0.01, 0);
    for (let i = 0; i < 14; i++) box(g, 0.1, 0.006, 0.07, i % 2 ? '#c4b694' : '#978a6e', ((i * 37) % 11 - 5) * 0.1, 0.02, ((i * 53) % 7) * 0.055 + 0.22);
    const run = (x, z, w, d, seed) => {
      box(g, w, wallH, d, STONE_MID, x, 0, z);
      box(g, w + 0.03, 0.05, d + 0.03, STONE_DARK, x, 0, z);
      blocks(g, w, wallH - 0.06, d, 0.05, x, z, STONE_MID, 8, seed);
      merlons(g, w + 0.03, d + 0.05, wallH, x, z, STONE, STONE_DARK);
    };
    run(0, -F, 1.1, 0.13, 2);
    run(-F, 0, 0.13, 1.1, 3);
    run(F, 0, 0.13, 1.1, 4);
    run(-0.44, F, 0.3, 0.13, 5);
    run(0.44, F, 0.3, 0.13, 6);
    // Hörntorn, de bakre högre. De främre har fana där de bakre har fönster.
    const cornerH = wallH + 0.2 + lvl * 0.07, light = lvl > 1 ? 0.5 : 0;
    for (const sx of [-1, 1]) {
      roundTower(g, sx * F, -F, 0.165, cornerH + 0.2, 0.38, { slits: [sx * Math.PI / 2, Math.PI], light });
      roundTower(g, sx * F, F, 0.165, cornerH, 0.38, { slits: [sx * Math.PI / 2], light });
      banner(g, sx * F, cornerH - 0.03, F + 0.175, RED);
    }
    // Porthus med vindbrygga
    const gateH = wallH + 0.12;
    box(g, 0.34, gateH, 0.24, STONE, 0, 0, F);
    blocks(g, 0.34, gateH - 0.05, 0.24, 0.03, 0, F, STONE, 6, 31);
    merlons(g, 0.36, 0.28, gateH, 0, F, STONE_LIGHT, STONE_DARK);
    gate(g, 0, 0.02, F + 0.12, 0.17, 0.2, '#8d918f');
    for (const x of [-0.055, 0, 0.055]) box(g, 0.011, 0.12, 0.012, IRON, x, 0.17, F + 0.137);
    for (let i = 0; i < 5; i++) box(g, 0.2, 0.014, 0.03, tone(WOOD_LIGHT, i % 2 ? -0.04 : 0.02), 0, 0.014, F + 0.152 + i * 0.032);
    for (const s of [-1, 1]) {
      roundTower(g, s * 0.225, F + 0.03, 0.105, wallH + 0.24, 0.3, { slits: [0], light: 0.6 });
      strut(g, s * 0.09, 0.34, F + 0.125, s * 0.09, 0.03, 0.985, 0.008, IRON);
      torch(g, anim, s * 0.225, 0.14, F + 0.145);
    }
    banner(g, 0, gateH + 0.02, F + 0.15, RED);
    // Kärntornet: spetstak och små torn som hänger ut från hörnen
    const kz = -0.2, kw = 0.64, kd = 0.56, keepH = 0.98 + lvl * 0.22;
    box(g, kw, keepH, kd, KEEP, 0, 0, kz);
    box(g, kw + 0.08, 0.09, kd + 0.08, STONE_DARK, 0, 0, kz);
    for (const k of [0.36, 0.68]) box(g, kw + 0.03, 0.03, kd + 0.03, STONE, 0, keepH * k, kz);
    blocks(g, kw, keepH - 0.12, kd, 0.1, 0, kz, KEEP, 22, 21);
    merlons(g, kw + 0.07, kd + 0.07, keepH, 0, kz, STONE_LIGHT, STONE_MID);
    for (const k of [0.46, 0.78]) for (const s of [-1, 1]) {
      for (const x of [-0.11, 0.11]) win(g, x, keepH * k, kz + s * kd / 2, { w: 0.05, h: 0.1, ry: s > 0 ? 0 : Math.PI, trim: STONE_DARK, glass: GLASS, glow: 0.55 });
      win(g, s * kw / 2, keepH * k, kz, { w: 0.05, h: 0.1, ry: s * Math.PI / 2, trim: STONE_DARK, glass: GLASS, glow: 0.45 });
    }
    gate(g, 0, 0.02, kz + kd / 2 + 0.008, 0.11, 0.15, '#8d918f');
    tag(cone(g, 0.4, 0.62, SLATE, 0, keepH + 0.05, kz, 4), { snow: 0.9 }).rotation.y = Math.PI / 4;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) roundTower(g, sx * kw / 2, kz + sz * kd / 2, 0.08, 0.2, 0.24, { y: keepH - 0.1, hang: true, color: KEEP, slits: [Math.atan2(sx, sz)], light: 0.6, seg: 10 });
      const long = group3(g, sx * 0.24, keepH * 0.64, kz + kd / 2 + 0.02);
      long.scale.set(1.15, 2.1, 1);
      banner(long, 0, 0, 0, RED);
    }
    standard(g, 0, keepH + 0.62, kz, RED, '#f6f1e2', 1.1 + lvl * 0.12);
    // Borggården: brunn, tunnor och låda
    cyl(g, 0.07, 0.08, 0.07, STONE_DARK, 0.36, 0, 0.42, 8);
    cyl(g, 0.052, 0.052, 0.012, WATER, 0.36, 0.065, 0.42, 8);
    for (const s of [-1, 1]) box(g, 0.014, 0.16, 0.014, WOOD, 0.36 + s * 0.07, 0, 0.42);
    tag(roof(g, 0.19, 0.06, 0.13, '#8a5a2b', 0.36, 0.16, 0.42), { snow: 0.9 });
    barrel(g, -0.5, 0.45, 0, 0.85);
    barrel(g, -0.42, 0.5, 0, 0.75);
    crate(g, -0.34, 0.44, 0.075);
    const hall = (x, len, rise, seed) => {
      box(g, 0.25, 0.36, len, STONE_MID, x, 0, -0.12);
      blocks(g, 0.25, 0.32, len, 0.03, x, -0.12, STONE_MID, 8, seed);
      bigRoof(g, len, 0.25, rise, 0.36, SLATE, STONE_LIGHT, x, -0.12, { alongZ: true, over: 0.03, end: 0.02, t: 0.03 });
      gate(g, x, 0.01, -0.114 + len / 2, 0.08, 0.11, WOOD);
    };
    if (lvl >= 2) {
      hall(-0.485, 0.5, 0.24, 61);
      roseWindow(g, -0.485, 0.37, 0.142, 0.04);
      box(g, 0.014, 0.09, 0.014, GOLD, -0.485, 0.62, 0.13);
      box(g, 0.05, 0.014, 0.014, GOLD, -0.485, 0.665, 0.13);
    }
    if (lvl >= 3) {
      hall(0.485, 0.62, 0.26, 62);
      chimney(g, anim, 0.53, 0.5, -0.32, 0.2);
      for (const sx of [-1, 1]) standard(g, sx * F, cornerH + 0.6, -F, RED, '#f6f1e2', 0.8);
    }
  },
  // Husen i STREET_FRONT ligger i homes.js, stores.js och civic.js
  // Gyllene åker (eller grönsaksland) med liten halmtäckt lada och höstack
  farm(g, anim, mask, variant = 0) {
    box(g, 1, 0.035, 1, '#9a6a38');
    const barn = (x, z) => x > 0.04 && z < -0.1; // hörnet med ladan
    if (variant === 2) {
      for (let j = 0; j < 5; j++) {
        const z = -0.34 + j * 0.17;
        box(g, 0.84, 0.022, 0.08, '#7d5128', 0, 0.035, z);
        for (let i = 0; i < 5; i++) {
          const x = -0.32 + i * 0.16;
          if (barn(x, z)) continue;
          if (j % 2) tag(ball(g, 0.05, (i + j) % 3 ? '#ee7d1e' : '#f59b2c', x, 0.09, z), { snow: 0.6 });
          else {
            tag(ball(g, 0.055, '#5fae3c', x, 0.085, z), { snow: 0.6 }).rotation.y = i;
            ball(g, 0.032, '#a4da66', x, 0.125, z);
          }
        }
      }
    } else {
      for (let j = 0; j < 5; j++) {
        const z = -0.34 + j * 0.17;
        const end = j < 2 ? 0.02 : 0.42;
        const n = j < 2 ? 3 : 5;
        const step = (end + 0.42) / n;
        for (let i = 0; i < n; i++) {
          const x = -0.42 + (i + 0.5) * step;
          if (variant === 1 && Math.hypot(x + 0.08, z - 0.02) < 0.12) continue;
          const h = 0.075 + ((i * 7 + j * 3) % 3) * 0.015;
          const gold = (i + j) % 2 ? '#eec23e' : '#e5b432';
          tag(box(g, step - 0.012, h, 0.105, gold, x, 0.035, z), { sway: 0.1, base: 0.05, snow: 0.6 });
          for (const s of [-0.25, 0.25]) tag(cone(g, 0.034, 0.06, '#f8da66', x + s * step, 0.03 + h, z + s * 0.06, 4), { sway: 0.1, base: 0.05, snow: 0.6 });
        }
      }
    }
    if (variant === 1) {
      // Fågelskrämma
      box(g, 0.022, 0.3, 0.022, WOOD, -0.08, 0.03, 0.02);
      box(g, 0.22, 0.02, 0.02, WOOD, -0.08, 0.24, 0.02);
      cyl(g, 0.035, 0.065, 0.12, '#c4452f', -0.08, 0.16, 0.02, 6);
      ball(g, 0.042, '#e9d6a4', -0.08, 0.33, 0.02);
      cone(g, 0.065, 0.06, '#7a5a28', -0.08, 0.35, 0.02, 7);
    }
    // Liten lada
    box(g, 0.27, 0.15, 0.2, '#b5683c', 0.25, 0.03, -0.28);
    for (const s of [-1, 1]) box(g, 0.025, 0.15, 0.21, PLASTER, 0.25 + s * 0.13, 0.03, -0.28);
    box(g, 0.085, 0.11, 0.012, '#4a2a10', 0.25, 0.03, -0.176);
    thatch(g, 0.27, 0.2, 0.15, 0.18, THATCH, '#b5683c', 0.25, -0.28, { over: 0.045, end: 0.03, thick: 0.045 });
    // Höstack
    cyl(g, 0.075, 0.065, 0.08, '#e9c458', -0.34, 0.03, -0.35, 8);
    tag(cone(g, 0.095, 0.12, '#dcaf3c', -0.34, 0.11, -0.35, 8), { snow: 0.85 });
    // Gärdsgård med grind framåt
    fence(g, -0.46, -0.46, 0.46, -0.46);
    fence(g, -0.46, -0.46, -0.46, 0.46);
    fence(g, 0.46, -0.46, 0.46, 0.46);
    fence(g, -0.46, 0.46, -0.11, 0.46);
    fence(g, 0.11, 0.46, 0.46, 0.46);
  },
  // Stenbrott: grå klippavsatser, huggna block och en lyftkran
  quarry(g) {
    const rand = seeded(61);
    for (const [x, y, z, r, h, c] of [
      [-0.27, 0, -0.29, 0.19, 0.2, '#a9adb0'], [0.02, 0, -0.34, 0.15, 0.15, '#b9bcbc'], [-0.31, 0.18, -0.32, 0.13, 0.17, '#bfc2c2'],
      [-0.33, 0.33, -0.33, 0.08, 0.12, '#cbceca'], [0.23, 0, -0.36, 0.11, 0.1, '#9ea3a6'], [-0.34, 0, -0.01, 0.13, 0.15, '#b0b4b5'],
      [-0.36, 0.13, -0.05, 0.08, 0.1, '#c5c8c5'], [-0.07, 0, -0.18, 0.09, 0.07, '#cbceca']
    ]) rockBlock(g, rand, x, y, z, r, h, c, { taper: 0.82 });
    for (const [x, z, r] of [[-0.35, 0.28, 0.07], [-0.23, 0.35, 0.045]]) tag(ball(g, r, '#a9adb0', x, r * 0.65, z), { snow: 0.6 }).rotation.set(x * 9, z * 9, 0);
    // Tillhuggna block
    for (const [x, y, z] of [[-0.04, 0.02, 0.33], [0.09, 0.02, 0.33], [0.025, 0.1, 0.33], [-0.05, 0.02, 0.2]]) tag(box(g, 0.115, 0.08, 0.095, STONE_LIGHT, x, y, z), { snow: 0.65 });
    // Lyftkran med trampbom och hängande block
    box(g, 0.15, 0.035, 0.15, WOOD, 0.32, 0.015, -0.12);
    box(g, 0.055, 0.61, 0.055, BEAM, 0.32, 0.02, -0.12);
    box(g, 0.41, 0.045, 0.045, BEAM, 0.17, 0.595, -0.12);
    strut(g, 0.31, 0.43, -0.12, 0.14, 0.6, -0.12, 0.03, WOOD);
    disc(g, 0.095, 0.03, WOOD, 0.32, 0.19, -0.07, 10);
    disc(g, 0.065, 0.04, '#c99a5e', 0.32, 0.19, -0.07, 10);
    // Repet är en enhet långt och skalas; blocket hänger i änden
    const rope = mover(g, 'rope', 0, 0.59, -0.12);
    box(rope, 0.009, 1, 0.009, '#3b2a17', 0, -1);
    rope.scale.y = 0.22;
    const load = mover(g, 'load', 0, 0.37, -0.12);
    for (const s of [-1, 1]) box(load, 0.007, 0.07, 0.007, '#3b2a17', s * 0.025, -0.055).rotation.z = s * 0.72;
    box(load, 0.115, 0.085, 0.095, STONE_LIGHT, 0, -0.135);
    cart(g, 0.28, 0.18, -0.5, '#b0b4b5');
    // Redskapsskjul
    for (const z of [0.31, 0.43]) {
      box(g, 0.028, 0.14, 0.028, WOOD, 0.43, 0, z);
      box(g, 0.028, 0.2, 0.028, WOOD, 0.27, 0, z);
    }
    tag(cbox(g, 0.23, 0.03, 0.18, '#a8713d', 0.35, 0.185, 0.37), { snow: 0.9 }).rotation.z = -0.35;
    crate(g, 0.35, 0.37, 0.075);
  },
  // === KRONA-JARN START: MODELS ===
  charcoal(g, anim) {
    const sod = '#3a281c', earth = '#5c4030', ember = '#c2410c';
    cyl(g, 0.34, 0.38, 0.12, earth, 0, 0, -0.04, 10);
    cyl(g, 0.26, 0.34, 0.16, sod, 0, 0.1, -0.04, 10);
    cone(g, 0.26, 0.22, '#2a1c14', 0, 0.24, -0.04, 8);
    box(g, 0.07, 0.05, 0.07, sod, 0, 0.42, -0.04);
    chimney(g, anim, 0, 0.46, -0.04, 0.08, '#4a3728');
    tag(box(g, 0.04, 0.03, 0.04, ember, 0, 0.12, 0.28), { glow: 1.2 });
    anim.flames.push({ x: 0, y: 0.16, z: 0.3, size: 0.55 });
    for (const [x, z, ry] of [[-0.34, 0.28, 0.4], [0.32, 0.3, -0.5], [-0.36, -0.32, 1.1]]) {
      logPile(g, x, 0, z, 0.16, ry);
    }
    fence(g, 0, -0.42, 0.7, 0);
    barrel(g, 0.38, -0.28);
    crate(g, -0.38, 0.36, 0.08);
  },
  ironmine(g) {
    const rand = seeded(77);
    const rust = ['#8a4a3a', '#6e3830', '#a85a42', '#5c3228', '#b46848'];
    for (const [x, y, z, r, h, i] of [
      [-0.22, 0, -0.3, 0.22, 0.28, 0], [0.08, 0, -0.34, 0.18, 0.22, 1],
      [-0.28, 0.2, -0.32, 0.14, 0.2, 2], [0.26, 0, -0.3, 0.14, 0.16, 3],
      [-0.34, 0, -0.04, 0.15, 0.18, 4]
    ]) rockBlock(g, rand, x, y, z, r, h, rust[i], { taper: 0.82 });
    box(g, 0.28, 0.22, 0.08, '#1a120e', 0.02, 0.02, 0.02);
    box(g, 0.04, 0.26, 0.04, WOOD, -0.14, 0, 0.06);
    box(g, 0.04, 0.26, 0.04, WOOD, 0.18, 0, 0.06);
    box(g, 0.36, 0.04, 0.04, WOOD, 0.02, 0.24, 0.06);
    box(g, 0.04, 0.04, 0.18, WOOD, -0.14, 0.2, -0.04);
    box(g, 0.04, 0.04, 0.18, WOOD, 0.18, 0.2, -0.04);
    cart(g, 0.28, 0.22, -0.35, '#8a4a3a');
    crate(g, -0.36, 0.32, 0.08);
    crate(g, -0.28, 0.38, 0.07);
    box(g, 0.08, 0.05, 0.05, '#b45309', 0.34, 0.02, 0.34);
    box(g, 0.06, 0.04, 0.07, '#9a4a3a', 0.28, 0.02, 0.38);
    barrel(g, 0.4, -0.12);
  },
  // === KRONA-JARN END: MODELS ===
  // === KRONA-STAD START: MODELS ===
  // Badhus (2×1): badsal med koppartak och lanternin där ångan går ut, varm bassäng och pelargång
  bathhouse(g, anim) {
    const X = -0.43, Z = -0.08, SEAM = tone(COPPER, 0.07), RISE = 0.36;
    box(g, 0.94, 0.05, 0.62, STONE_DARK, X, 0, Z);
    box(g, 0.9, 0.3, 0.58, STONE_LIGHT, X, 0, Z);
    blocks(g, 0.9, 0.26, 0.58, 0.04, X, Z, STONE_LIGHT, 12, 71);
    box(g, 0.92, 0.025, 0.6, WOOD, X, 0.285, Z);
    bigRoof(g, 0.9, 0.58, RISE, 0.3, COPPER, PLASTER, X, Z, { over: 0.05, end: 0.04 });
    box(g, 0.34, 0.2, 0.2, PLASTER, X, 0.55, Z);
    bigRoof(g, 0.34, 0.2, 0.14, 0.75, COPPER, PLASTER, X, Z, { over: 0.035, end: 0.035, t: 0.028 });
    gate(g, X, 0, Z + 0.296, 0.15, 0.15, STONE_MID);
    // Falsar i kopparn, korsvirke i gavlarna och spjälor i lanterninen
    const run = 0.34, fall = RISE * run / 0.29;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        tag(cbox(g, 0.012, 0.012, Math.hypot(run, fall), SEAM, X - 0.46 + i * 0.115, 0.35 + RISE - fall / 2, Z + s * run / 2), { snow: 0.9 }).rotation.x = s * Math.atan2(RISE, 0.29);
      }
      box(g, 0.012, 0.3, 0.026, '#5a3418', X + s * 0.452, 0.3, Z);
      for (const q of [-1, 1]) strut(g, X + s * 0.454, 0.31, Z + q * 0.17, X + s * 0.454, 0.5, Z, 0.02, '#5a3418');
      tag(box(g, 0.3, 0.12, 0.006, GLASS, X, 0.615, Z + s * 0.1), { glow: 0.35 });
      for (let i = 0; i < 6; i++) box(g, 0.018, 0.13, 0.012, WOOD, X - 0.125 + i * 0.05, 0.61, Z + s * 0.102);
      gothicWin(g, X + s * 0.27, 0.085, Z + 0.292, { w: 0.075, h: 0.09, trim: STONE_MID, glow: 0.6 });
    }
    for (const x of [-0.27, 0, 0.27]) gothicWin(g, X + x, 0.085, Z - 0.292, { w: 0.075, h: 0.09, ry: Math.PI, trim: STONE_MID, glow: 0.6 });
    chimney(g, anim, X - 0.3, 0.42, Z - 0.2, 0.32);
    // Pelargång med handdukar på tork
    box(g, 0.92, 0.03, 0.2, STONE_MID, 0.49, 0, -0.33);
    for (let i = 0; i < 4; i++) cyl(g, 0.022, 0.026, 0.26, STONE_LIGHT, 0.12 + i * 0.25, 0.03, -0.26, 8);
    tag(cbox(g, 0.98, 0.03, 0.27, COPPER, 0.5, 0.335, -0.32), { snow: 0.9 }).rotation.x = 0.28;
    for (let i = 0; i < 9; i++) tag(cbox(g, 0.01, 0.01, 0.27, SEAM, 0.06 + i * 0.11, 0.354, -0.32), { snow: 0.9 }).rotation.x = 0.28;
    box(g, 0.76, 0.01, 0.01, WOOD, 0.495, 0.205, -0.236);
    for (const [x, stripe] of [[0.24, RED], [0.48, '#33527a']]) {
      box(g, 0.1, 0.1, 0.01, '#f6f1e2', x, 0.11, -0.232);
      box(g, 0.1, 0.02, 0.012, stripe, x, 0.14, -0.232);
    }
    cyl(g, 0.075, 0.062, 0.085, WOOD_LIGHT, 0.72, 0.03, -0.33, 10);
    cyl(g, 0.079, 0.077, 0.012, IRON, 0.72, 0.075, -0.33, 10);
    cyl(g, 0.066, 0.066, 0.006, WATER, 0.72, 0.112, -0.33, 10);
    // Bassängen med stenkant, trappa och två badande
    const px = 0.5, pz = 0.12, r = 0.33;
    cyl(g, r, r + 0.03, 0.09, STONE, px, 0, pz, 16);
    cyl(g, r - 0.05, r - 0.05, 0.01, WATER, px, 0.086, pz, 16);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2;
      box(g, 0.12, 0.022, 0.075, i % 2 ? STONE_LIGHT : STONE, px + Math.cos(a) * (r - 0.02), 0.088, pz + Math.sin(a) * (r - 0.02)).rotation.y = Math.PI / 2 - a;
    }
    box(g, 0.17, 0.06, 0.07, STONE_MID, px, 0, pz + r + 0.02);
    box(g, 0.2, 0.03, 0.06, STONE_DARK, px, 0, pz + r + 0.055);
    for (const [dx, dz, hair] of [[-0.14, -0.08, '#6b3f1d'], [0.1, 0.06, '#d9a441']]) {
      cyl(g, 0.034, 0.04, 0.035, '#e8b88f', px + dx, 0.088, pz + dz, 7);
      ball(g, 0.03, '#e8b88f', px + dx, 0.148, pz + dz, 1);
      ball(g, 0.031, hair, px + dx, 0.16, pz + dz - 0.008, 1);
    }
    anim.smoke.push({ x: X - 0.1, y: 0.93, z: Z, size: 1 }, { x: X + 0.12, y: 0.93, z: Z, size: 0.8 }, { x: px + 0.08, y: 0.16, z: pz - 0.05, size: 0.7 });
    barrel(g, 0.05, 0.38, 0, 0.85);
    bush(g, -0.93, 0.36, 0.045);
    bush(g, 0.93, 0.4, 0.045);
  },
  // === KRONA-STAD END: MODELS ===
  // Ljus jordväg med några flata stenar
  // Träväg: tilltrampad jord med plankor tvärs över
  road(g, anim, mask) {
    const bed = '#a8855a', edge = '#7d5a33';
    // Bädden är ROAD_W av rutan; anslutningarna går ut till rutans kant så att vägen hänger ihop
    const W = ROAD_W, half = W / 2, arm = 0.5 - half, mid = half + arm / 2 - 0.005;
    const plank = (x, z, w, d, k) => box(g, w, 0.012, d, k % 2 ? '#c99a60' : '#b4834a', x, 0.017, z);
    box(g, W, 0.02, W, bed);
    [-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].forEach((z, k) => plank(0, z, W - 0.08, 0.078, k));
    SIDES.forEach(([dx, dy], i) => {
      if (mask & (1 << i)) {
        box(g, dx ? arm + 0.01 : W, 0.019, dy ? arm + 0.01 : W, bed, dx * mid, 0, dy * mid);
        [half + 0.045, half + 0.145].forEach((at, k) => plank(dx * at, dy * at, dx ? 0.078 : W - 0.08, dy ? 0.078 : W - 0.08, k + i));
      } else {
        box(g, dx ? 0.03 : W - 0.04, 0.027, dy ? 0.03 : W - 0.04, edge, dx * (half + 0.012), 0, dy * (half + 0.012));
      }
    });
  },
  // Stenväg: grå kullersten med kantsten
  stoneroad(g, anim, mask) {
    const bed = '#8f8b81', edge = '#6f6b62';
    const W = ROAD_W, half = W / 2, arm = 0.5 - half, mid = half + arm / 2 - 0.005;
    const lanes = [-0.225, -0.075, 0.075, 0.225];
    const cobble = (x, z, w, d, k) => {
      box(g, w, 0.014, d, k % 3 === 0 ? '#d6d3ca' : k % 3 === 1 ? '#bcb8ad' : '#c9c5bb', x, 0.017, z).rotation.y = ((k * 7) % 5 - 2) * 0.12;
    };
    box(g, W, 0.02, W, bed);
    let n = 0;
    for (const x of lanes) for (const z of lanes) cobble(x, z, 0.135, 0.135, n++);
    SIDES.forEach(([dx, dy], i) => {
      if (mask & (1 << i)) {
        box(g, dx ? arm + 0.01 : W, 0.019, dy ? arm + 0.01 : W, bed, dx * mid, 0, dy * mid);
        for (const at of [half + 0.06, half + 0.15]) {
          for (const side of lanes) cobble(dx * at + (dy ? side : 0), dy * at + (dx ? side : 0), 0.115, 0.115, n++);
        }
        for (const e of [-(half - 0.012), half - 0.012]) box(g, dx ? arm + 0.01 : 0.035, 0.032, dy ? arm + 0.01 : 0.035, edge, dx * mid + (dy ? e : 0), 0, dy * mid + (dx ? e : 0));
      } else {
        box(g, dx ? 0.035 : W - 0.02, 0.032, dy ? 0.035 : W - 0.02, edge, dx * (half + 0.012), 0, dy * (half + 0.012));
      }
    });
  },
  // === KRONA-MAT START: MODELS ===
  fishery(g) {
    const TAR = '#7b4a2a', TAR_DARK = '#5a3418', ROPE = '#d8c79c';
    // Brygga på pålar. Däcket är lågt, för fiskarna går på samma höjd som på marken.
    for (let i = 0; i < 9; i++) box(g, 0.072, 0.016, 0.4 + (i * 5 % 3) * 0.018, tone(WOOD_LIGHT, (i * 7 % 5 - 2) * 0.018), -0.36 + i * 0.082, 0.034, 0.2);
    for (const x of [-0.37, -0.02, 0.3]) {
      cyl(g, 0.02, 0.024, 0.065, WOOD, x, 0, 0.04, 6);
      cyl(g, 0.02, 0.024, 0.14, WOOD, x, 0, 0.38, 6);
      cyl(g, 0.024, 0.024, 0.018, ROPE, x, 0.09, 0.38, 6);
    }
    // Tjärad bod med spåntak
    box(g, 0.46, 0.04, 0.32, STONE_DARK, -0.12, 0, -0.22);
    box(g, 0.42, 0.19, 0.28, TAR, -0.12, 0.035, -0.22);
    for (const s of [-1, 1]) studRow(g, -0.33, 0.09, 9, 0.035, 0.19, -0.22 + s * 0.14, false, TAR_DARK);
    studRow(g, -0.36, -0.08, 6, 0.035, 0.19, 0.09, true, TAR_DARK);
    shingleRoof(g, 0.42, 0.28, 0.2, 0.225, '#8d8272', TAR, -0.12, -0.22);
    gate(g, -0.17, 0.035, -0.074, 0.085, 0.14, WOOD);
    win(g, 0.02, 0.1, -0.072, { w: 0.055, h: 0.055, glass: GLASS, glow: 0.5 });
    // Roddbåten är samma skrov som truppskeppets, fast litet
    const boat = group3(g, 0.2, 0.09, 0.25, -0.12);
    boat.rotation.x = 0.06;
    boat.scale.setScalar(0.9);
    shipHull(boat, { len: 0.5, beam: 0.18, side: 0.05, draft: 0.045, rise: 0.07, strakes: 3, color: '#3f6f8f', inside: BEAM, deck: '#b98548', n: 12 });
    for (const x of [-0.08, 0.07]) box(boat, 0.03, 0.012, 0.13, '#c9965a', x, 0.03);
    strut(boat, -0.17, 0.07, 0.02, 0.16, 0.065, -0.03, 0.01, '#dcb074');
    // Nät och fisk på tork
    fishNet(g, 0.17, 0.43, -0.16, 0.25, 0.15);
    for (const z of [-0.3, -0.02]) box(g, 0.02, 0.2, 0.02, WOOD, -0.43, 0, z);
    box(g, 0.014, 0.014, 0.32, WOOD_LIGHT, -0.43, 0.195, -0.16);
    for (let i = 0; i < 4; i++) hangFish(g, -0.43, 0.195, -0.27 + i * 0.072, 0.07, '#aeb9bf', Math.PI / 2);
    barrel(g, 0.36, -0.33, 0, 0.9);
    barrel(g, 0.27, -0.36, 0, 0.75);
    basket(g, -0.3, 0.12, 0.05, '#aeb9bf', 6);
  },
  orchard(g) {
    box(g, 2, 0.016, 1, '#7a9a48');
    const tree = (x, z, s = 1) => {
      cyl(g, 0.028 * s, 0.022 * s, 0.16 * s, WOOD, x, 0, z, 6);
      tag(ball(g, 0.13 * s, '#3f8a32', x, 0.22 * s, z), { snow: 0.75 });
      tag(ball(g, 0.1 * s, '#4fa738', x + 0.05 * s, 0.26 * s, z - 0.03 * s), { snow: 0.7 });
      for (const [ax, az] of [[-0.05, 0.04], [0.06, 0.02], [0.02, -0.05], [-0.03, -0.04]]) {
        tag(ball(g, 0.018 * s, ax + az > 0 ? '#dc2626' : '#ef4444', x + ax * s, 0.24 * s, z + az * s), { snow: 0.4 });
      }
    };
    tree(-0.62, -0.18, 1.05);
    tree(-0.22, 0.16, 0.92);
    tree(0.18, -0.22, 1);
    tree(0.58, 0.12, 0.88);
    tree(0.78, -0.2, 0.95);
    box(g, 0.32, 0.16, 0.24, STONE_MID, -0.72, 0, 0.22);
    thatch(g, 0.34, 0.26, 0.12, 0.16, THATCH, STONE_DARK, -0.72, 0.22, { over: 0.03, end: 0.025, thick: 0.04 });
    gate(g, -0.72, 0, 0.34, 0.07, 0.09, WOOD);
    crate(g, 0.72, 0.28, 0.08);
    crate(g, 0.58, 0.3, 0.07, 0.08, 0.4);
    sackAt(g, 0.42, 0.28, '#e8c48a');
    fence(g, -0.94, -0.44, 0.94, -0.44);
    fence(g, -0.94, -0.44, -0.94, 0.44);
    fence(g, 0.94, -0.44, 0.94, 0.44);
    // Öppning vid ladans dörr (x = -0.72), så att stigen går rakt ut, och en mitt för kärran
    fence(g, -0.94, 0.44, -0.86, 0.44);
    fence(g, -0.58, 0.44, -0.2, 0.44);
    fence(g, 0.2, 0.44, 0.94, 0.44);
    cart(g, 0.35, -0.02, 0.4, '#dc2626');
  },
  pasture(g) {
    box(g, 2, 0.016, 2, '#6f8f3e');
    fence(g, -0.92, -0.92, 0.92, -0.92);
    fence(g, -0.92, -0.92, -0.92, 0.92);
    fence(g, 0.92, -0.92, 0.92, 0.92);
    fence(g, -0.92, 0.92, -0.18, 0.92);
    fence(g, 0.18, 0.92, 0.92, 0.92);
    box(g, 0.42, 0.18, 0.3, '#c4a574', -0.55, 0, -0.62);
    timberStorey(g, 0.4, 0.14, 0.28, 0.02, -0.55, -0.62, PLASTER);
    thatch(g, 0.44, 0.32, 0.16, 0.16, THATCH, '#a8713d', -0.55, -0.62, { over: 0.04, end: 0.03, thick: 0.05 });
    gate(g, -0.55, 0.02, -0.47, 0.08, 0.1, WOOD);
    const sheep = (x, z, ry = 0) => {
      const s = group3(g, x, 0.02, z, ry);
      s.scale.setScalar(LIFE_SCALE);
      tag(ball(s, 0.075, '#f4f1e8', 0, 0.08, 0), { snow: 0.5 });
      tag(ball(s, 0.042, '#e7e2d6', 0.07, 0.09, 0.01), { snow: 0.4 });
      for (const [lx, lz] of [[-0.04, 0.035], [0.03, 0.035], [-0.04, -0.035], [0.03, -0.035]]) {
        box(s, 0.018, 0.055, 0.018, '#3b2a17', lx, 0, lz);
      }
    };
    sheep(-0.15, 0.1, 0.4);
    sheep(0.22, -0.18, -0.6);
    sheep(0.48, 0.35, 1.1);
    sheep(-0.05, 0.48, 0.2);
    sheep(0.55, -0.45, -0.3);
    sheep(0.12, -0.55, 0.8);
    box(g, 0.28, 0.06, 0.12, WOOD, 0.35, 0, 0.62);
    cyl(g, 0.09, 0.08, 0.1, '#e9c458', 0.62, 0.02, -0.62, 8);
    tag(cone(g, 0.11, 0.14, '#dcaf3c', 0.62, 0.12, -0.62, 8), { snow: 0.85 });
    barrel(g, -0.78, -0.3);
    bush(g, -0.72, 0.55, 0.06);
    bush(g, 0.78, 0.7, 0.05, '#3f8a32');
  },
  well(g) {
    for (let i = 0; i < 18; i++) {
      box(g, 0.09, 0.012, 0.07, i % 2 ? '#c9c5bb' : '#b5b2a6', ((i * 5) % 9 - 4) * 0.08, 0.016, ((i * 7) % 8 - 3.5) * 0.07);
    }
    cyl(g, 0.16, 0.16, 0.14, STONE_MID, 0, 0.012, 0, 12);
    blocks(g, 0.32, 0.12, 0.32, 0.02, 0, 0, STONE, 8, 44);
    cyl(g, 0.11, 0.11, 0.02, '#3b82a8', 0, 0.13, 0, 12);
    for (const s of [-1, 1]) box(g, 0.028, 0.26, 0.028, WOOD, s * 0.14, 0.08, 0);
    box(g, 0.32, 0.028, 0.028, WOOD, 0, 0.33, 0);
    thatch(g, 0.34, 0.22, 0.1, 0.34, THATCH, WOOD, 0, 0, { over: 0.03, end: 0.02, thick: 0.04 });
    cyl(g, 0.045, 0.05, 0.055, WOOD_LIGHT, 0.18, 0.02, 0.22, 8);
    box(g, 0.01, 0.08, 0.01, '#3b2a17', 0.18, 0.07, 0.22);
    barrel(g, -0.32, 0.22);
    crate(g, 0.3, -0.28, 0.08);
    bush(g, -0.34, -0.3, 0.05);
  },
  // === KRONA-MAT END: MODELS ===
  // === NYA-BYGGNADER START: MODELS ===
  // Park (1×1): gräsmatta, grusgångar i kors, fontän, ek, lusthus, blomsterbäddar och bänkar
  park(g, anim) {
    const gravel = '#dccd9f', hedge = '#3f8a32';
    box(g, 1, 0.014, 1, '#74b341');
    // Grusgångar och en rund plats kring fontänen
    box(g, 0.13, 0.006, 0.94, gravel, 0, 0.014, 0);
    box(g, 0.94, 0.006, 0.13, gravel, 0, 0.014, 0);
    cyl(g, 0.23, 0.23, 0.008, gravel, 0, 0.014, 0, 14);
    // Låga häckar runt parken med öppning för gångarna
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      tag(box(g, 0.34, 0.05, 0.04, hedge, k * 0.27, 0.014, s * 0.45), { snow: 0.7 });
      tag(box(g, 0.04, 0.05, 0.34, hedge, s * 0.45, 0.014, k * 0.27), { snow: 0.7 });
    }
    // Fontän: stenbassäng, vatten, pelare, övre skål och vattenstrålar
    cyl(g, 0.17, 0.17, 0.075, STONE_MID, 0, 0.014, 0, 12);
    mesh(g, geo('fountainRim', () => new THREE.TorusGeometry(0.165, 0.02, 5, 14)), STONE_LIGHT, 0, 0.092, 0).rotation.x = Math.PI / 2;
    cyl(g, 0.152, 0.152, 0.008, WATER, 0, 0.088, 0, 12);
    cyl(g, 0.03, 0.042, 0.1, STONE_LIGHT, 0, 0.09, 0, 8);
    cyl(g, 0.085, 0.05, 0.03, STONE_LIGHT, 0, 0.17, 0, 10);
    cyl(g, 0.068, 0.068, 0.006, WATER, 0, 0.196, 0, 10);
    cyl(g, 0.013, 0.018, 0.07, STONE_LIGHT, 0, 0.19, 0, 6);
    tag(cone(g, 0.012, 0.06, '#c9ecfa', 0, 0.255, 0, 5), { snow: 0 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      ball(g, 0.011, '#bfe6f7', Math.cos(a) * 0.1, 0.15, Math.sin(a) * 0.1);
      ball(g, 0.009, '#bfe6f7', Math.cos(a) * 0.125, 0.115, Math.sin(a) * 0.125);
    }
    // Stor ek i nordvästra hörnet
    parkTree(g, -0.26, -0.28, 1.2);
    bush(g, -0.38, -0.1, 0.05);
    // Lusthus: sexkantig paviljong med halmtak
    const gx = 0.3, gz = -0.3;
    cyl(g, 0.15, 0.15, 0.03, WOOD_LIGHT, gx, 0.014, gz, 6);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      box(g, 0.022, 0.2, 0.022, WOOD, gx + Math.sin(a) * 0.12, 0.044, gz + Math.cos(a) * 0.12);
    }
    tag(cone(g, 0.185, 0.15, THATCH, gx, 0.244, gz, 6), { snow: 0.9 });
    ball(g, 0.018, '#f2c14e', gx, 0.4, gz);
    cyl(g, 0.012, 0.012, 0.1, '#6b3f1d', gx, 0.044, gz, 5);
    // Blomsterbäddar med stenkant
    const bed = (x, z, colors) => {
      box(g, 0.28, 0.03, 0.2, STONE_MID, x, 0.014, z);
      box(g, 0.24, 0.032, 0.16, '#5a3d24', x, 0.016, z);
      for (let i = 0; i < 12; i++) {
        const fx = x - 0.095 + (i % 4) * 0.063 + ((i * 7) % 3) * 0.008, fz = z - 0.055 + Math.floor(i / 4) * 0.055;
        tag(ball(g, 0.02, colors[i % colors.length], fx, 0.066 + (i % 2) * 0.008, fz), { snow: 0.5 });
        box(g, 0.004, 0.025, 0.004, '#3f8a32', fx, 0.046, fz);
      }
    };
    bed(-0.3, 0.32, ['#e0382c', '#f6d33a', '#fbf6e8']);
    bed(0.3, 0.32, ['#b455c9', '#f2a2c6', '#fbf6e8', '#4297c8']);
    // Bänkar vända mot gångarna
    bench(g, -0.3, 0.12, Math.PI);
    bench(g, 0.3, -0.1, 0);
    bush(g, 0.4, 0.1, 0.045);
    bush(g, -0.4, 0.42, 0.04, '#3f8a32');
  },
  // Trämur (palissad): tätt ställda spetsade timmerstockar med gångbräda, järnband och rep. Sträcker sig mot grannarna enligt mask.
  woodwall(g, anim, mask) {
    const m = mask || 3;
    const straight = m === 3 || m === 12;
    if (!straight) {
      const bark = ['#7a4a24', '#8a5a30', '#6b3f1d', '#94623a'];
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2 + 0.2, x = Math.cos(a) * 0.115, z = Math.sin(a) * 0.115;
        const h = 0.38 + (i % 3) * 0.016;
        cyl(g, 0.04, 0.044, h, bark[i % 4], x, 0, z, 6);
        tag(cone(g, 0.042, 0.09, tone(bark[i % 4], 0.09), x, h, z, 6), { snow: 0.85 });
      }
      tag(box(g, 0.19, 0.022, 0.19, WOOD_LIGHT, 0, 0.33, 0), { snow: 0.8 });
      cyl(g, 0.05, 0.056, 0.43, '#5a3a20', 0, 0, 0, 7);
      cyl(g, 0.06, 0.06, 0.016, IRON, 0, 0.14, 0, 7);
      cyl(g, 0.06, 0.06, 0.012, '#b79a62', 0, 0.3, 0, 7);
      tag(cone(g, 0.062, 0.11, '#a8713d', 0, 0.43, 0, 7), { snow: 0.85 });
    }
    SIDES.forEach(([dx, dy], i) => {
      if (m & (1 << i)) woodArm(g, dx, dy, straight ? 0 : 0.14);
    });
  },
  // === NYA-BYGGNADER END: MODELS ===
};
// Höjd där livsmätare och varningar hamnar
const HEIGHT = { castle: 2.7, quarry: 0.72, farm: 0.45, road: 0.15, stoneroad: 0.15,
  fishery: 0.62, orchard: 0.72, pasture: 0.55, well: 0.52,
  bathhouse: 0.95,
  charcoal: 0.62, ironmine: 0.72,
  // === NYA-BYGGNADER START: HEIGHT ===
  park: 0.55, woodwall: 0.55,
  // === NYA-BYGGNADER END: HEIGHT ===
};
// Hur många utseenden en byggnadstyp har. Vilket det blir beror på rutan.
const VARIANTS = { farm: 3, market: 2 };
const variantFor = (type, gx, gy) => VARIANTS[type] ? (gx * 7 + gy * 13 + ((gx * gy) % 5)) % VARIANTS[type] : 0;

const templates = new Map(); // "typ.mask.variant" → bakade former
function buildingTemplate(type, mask, variant) {
  const key = `${type}.${mask}.${variant}`;
  if (!templates.has(key)) {
    const draft = new THREE.Group();
    const anim = { smoke: [], flames: [] };
    MODELS[type](draft, anim, mask, variant);
    const baked = bake(draft, type !== 'road', type !== 'road');
    const fit = fitToTile(type, baked.still);
    const pad = groundPad(type, fit);
    if (pad) baked.still = joinGeometry(baked.still, pad);
    templates.set(key, Object.assign(baked, anim, { fit, doors: collectDoors(type, draft) }));
  }
  return templates.get(key);
}

// Roll per byggnadstyp. h är målhöjd i rutenheter (stugan är måttstocken, landmärken är flera gånger högre),
// fill är hur stor del av footprinten kroppen fyller (90:e percentilen av hörnens avstånd från mitten, inte
// yttersta kanten), och pad är marken som fyller hela footprinten under byggnaden, kant i kant mot grannen.
// Utan fill behåller kroppen sin ritade storlek (brunn, torn). ownGround betyder att modellen själv ritar
// marken (åkrar, hagar, park), då läggs ingen platta till. Typer som saknas här (vägar, murar, borg) ritas som de är.
const BUILD_LOOK = {
  // Låga: en våning, tak nära marken
  quarry:       { h: 0.60, fill: 0.84, pad: '#b9b4a4' },
  charcoal:     { h: 0.55, fill: 0.84, pad: '#6b5340' },
  ironmine:     { h: 0.50, fill: 0.84, pad: '#8a6a52' },
  fishery:      { h: 0.55, fill: 0.84, pad: '#c9b48a' },
  // Medel: tydligt högre än stugan
  bathhouse:    { h: 1.00, fill: 0.90, pad: '#c9c3b0' },
  // Stora volymer
  // Landmärken: siluetten ska synas på långt håll
  // Små: kroppen behåller sin storlek, marken fyller rutan
  well:         { h: 0.50, pad: '#c3b089' },
  // Egen mark
  farm:         { ownGround: true },
  orchard:      { ownGround: true },
  pasture:      { ownGround: true },
  park:         { ownGround: true }
};
const FIT_MAX = 1.3, FIT_RATIO = [0.7, 2.2];
function fitToTile(type, geometry) {
  const flat = { xz: 1, y: 1 };
  const look = BUILD_LOOK[type];
  const def = BUILD_DEFS[type];
  if (!look || !def) return flat;
  const pos = geometry.attributes.position;
  if (!pos || !pos.count) return flat;
  const xs = new Float32Array(pos.count), zs = new Float32Array(pos.count);
  let top = 0;
  for (let i = 0; i < pos.count; i++) {
    xs[i] = Math.abs(pos.getX(i));
    zs[i] = Math.abs(pos.getZ(i));
    top = Math.max(top, pos.getY(i));
  }
  const maxX = Math.max(...xs), maxZ = Math.max(...zs);
  xs.sort();
  zs.sort();
  const at = Math.floor(pos.count * 0.9);
  const [w, d] = def.size || [1, 1];
  // Inget får sticka ut över footprinten, inte ens staket och tunnor
  let k = Math.min((w / 2 - 0.005) / maxX, (d / 2 - 0.005) / maxZ, FIT_MAX);
  if (look.fill && xs[at] > 0 && zs[at] > 0) k = Math.min(k, (w * look.fill / 2) / xs[at], (d * look.fill / 2) / zs[at]);
  else if (!look.fill) k = Math.min(k, 1);
  if (look.ownGround) return flat;
  const y = look.h && top > 0 ? Math.min(Math.max(look.h / top, k * FIT_RATIO[0]), k * FIT_RATIO[1]) : k;
  return { xz: k, y };
}

// Marken under byggnaden: en platta som täcker hela footprinten med några sparsamma stenar. Plattan ritas
// förminskad med 1/skalan, så att den efter gruppens förstoring är exakt lika stor som rutorna.
function groundPad(type, fit) {
  const look = BUILD_LOOK[type];
  if (!look || look.ownGround || !look.pad) return null;
  const [w, d] = BUILD_DEFS[type].size || [1, 1];
  const kx = fit.xz, ky = fit.y;
  const draft = new THREE.Group();
  const thick = 0.012;
  box(draft, w / kx, thick / ky, d / kx, look.pad);
  const rand = seeded(type.length * 131 + w * 17 + d);
  const specks = Math.round(7 * w * d);
  for (let i = 0; i < specks; i++) {
    const sw = 0.05 + rand() * 0.05;
    const px = (rand() - 0.5) * (w - 0.14), pz = (rand() - 0.5) * (d - 0.14);
    const m = box(draft, sw / kx, 0.006 / ky, (sw * (0.6 + rand() * 0.5)) / kx, tone(look.pad, (rand() - 0.5) * 0.16), px / kx, thick / ky, pz / kx);
    m.rotation.y = rand() * 3;
  }
  return bake(draft, true).still;
}
// Slår ihop två bakade former med samma attribut
function joinGeometry(a, b) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'fx']) {
    const pa = a.attributes[name], pb = b.attributes[name];
    const data = new Float32Array(pa.array.length + pb.array.length);
    data.set(pa.array, 0);
    data.set(pb.array, pa.array.length);
    out.setAttribute(name, new THREE.Float32BufferAttribute(data, pa.itemSize));
  }
  out.computeBoundingSphere();
  return out;
}

// Dörrar på marknivå som sitter vid byggnadens framkant och pekar rakt åt ett håll, i modellens egna mått.
// Vägarna ritas inte här utan i syncWorld, eftersom de beror på vad som ligger utanför dörren.
function collectDoors(type, draft) {
  if (isPassage(type) || type === 'stoneroad' || isWallType(type)) return [];
  const [w, d] = BUILD_DEFS[type]?.size || [1, 1];
  draft.updateMatrixWorld(true);
  const doors = [];
  draft.traverse(o => {
    if (!o.userData.door) return;
    const pos = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    const dir = new THREE.Vector3(0, 0, 1).transformDirection(o.matrixWorld);
    if (pos.y > 0.1) return;
    let dx = 0, dz = 0;
    if (Math.abs(dir.x) > 0.8) dx = Math.sign(dir.x);
    else if (Math.abs(dir.z) > 0.8) dz = Math.sign(dir.z);
    else return;
    const front = pos.x * dx + pos.z * dz;
    const edge = (dx ? w : d) / 2;
    if (front < edge - 0.5 || front > edge + 0.1) return;
    if (doors.some(k => k.dx === dx && k.dz === dz && Math.abs(k.x - pos.x) + Math.abs(k.z - pos.z) < 0.12)) return;
    doors.push({ x: pos.x, z: pos.z, dx, dz, w: o.userData.door });
  });
  return doors;
}

// Storleken i spelet: modellens anpassning till rutan gånger lite tillväxt per nivå
function levelMulOf(type, level) {
  if (type === 'road' || type === 'stoneroad' || type === 'castle' || type === 'gate' || isWallType(type) || GROWS_UP.has(type)) return 1;
  return 1 + (level - 1) * (BUILD_DEFS[type]?.size ? 0.01 : 0.025);
}
// Husen som fyller tomten växer bara på höjden, annars går de in i grannen
const GROWS_UP = new Set(Object.keys(STREET_FRONT));
const levelRiseOf = (type, level) => GROWS_UP.has(type) ? 1 + (level - 1) * 0.04 : 1;
function applyBuildingScale(group) {
  const u = group.userData;
  const m = u.levelMul || 1, rise = u.rise ?? 1;
  group.scale.set(u.fit.xz * m, u.fit.y * m * rise * (u.levelRise || 1), u.fit.xz * m);
}
function fillBuilding(group, type, mask, variant) {
  group.clear();
  const made = buildingTemplate(type, mask, variant);
  const part = geometry => {
    const m = new THREE.Mesh(geometry, paintMat);
    m.castShadow = type !== 'road';
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  part(made.still);
  const movers = made.movers.map(mover => {
    const m = part(mover.geometry);
    m.position.copy(mover.position);
    m.scale.copy(mover.scale);
    return { kind: mover.kind, mesh: m, x: mover.position.x, y: mover.position.y, z: mover.position.z };
  });
  Object.assign(group.userData, { type, mask, variant, fit: made.fit, anim: { movers, smoke: made.smoke, flames: made.flames } });
  applyBuildingScale(group);
}
function makeBuilding(type, mask = 0, variant = 0) {
  const group = new THREE.Group();
  fillBuilding(group, type, mask || 0, variant);
  return group;
}
