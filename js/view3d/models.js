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
function planks(p, x, z, n, len, ry = 0, color = '#e2b571') {
  const g = group3(p, x, 0, z, ry);
  for (const s of [-0.32, 0.32]) box(g, 0.025, 0.02, 0.15, '#5a3519', s * len);
  for (let i = 0; i < n; i++) box(g, len - (i % 2) * 0.03, 0.02, 0.13, i % 2 ? color : tone(color, -0.08), ((i % 3) - 1) * 0.008, 0.02 + i * 0.023);
}
function stump(p, x, z) {
  cyl(p, 0.034, 0.048, 0.05, '#7a4a24', x, 0, z, 7);
  cyl(p, 0.026, 0.026, 0.007, '#e9bd75', x, 0.049, z, 7);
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
  const kinds = type === 'road' ? ['road', 'castle', 'market', 'bigmarket', 'square', 'tavern'] : ['wall', 'woodwall', 'tower', 'castle'];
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

// Murbit från mitten ut till rutans kant. Tinnarna sitter med jämnt avstånd över rutgränserna.
function wallArm(g, dx, dy, from) {
  const len = 0.5 - from;
  const slab = (a, across, l, w, h, y, color) =>
    box(g, dx ? l : w, h, dy ? l : w, color, dx * a + (dy ? across : 0), y, dy * a + (dx ? across : 0));
  const mid = from + len / 2;
  slab(mid, 0, len, 0.25, 0.065, 0, STONE_DARK);
  slab(mid, 0, len, 0.2, 0.31, 0, STONE_MID);
  tag(slab(mid, 0, len, 0.235, 0.035, 0.31, STONE_DARK), { snow: 0.85 });
  for (const s of [-1, 1]) {
    for (const at of from > 0.05 ? [0.375] : [0.125, 0.375]) tag(slab(at, s * 0.088, 0.13, 0.06, 0.085, 0.345, STONE_LIGHT), { snow: 0.85 });
    slab(from + len * (s > 0 ? 0.3 : 0.65), s * 0.101, 0.095, 0.012, 0.055, 0.1, STONE);
    slab(from + len * (s > 0 ? 0.68 : 0.3), s * 0.101, 0.085, 0.012, 0.05, 0.215, STONE_DARK);
  }
}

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
  // Vitkalkade stugor med mörkt korsvirke och tjocka halmtak, fyra utseenden
  house(g, anim, mask, variant = 0) {
    if (variant === 1) {
      // Tvåvåningshus med stenbotten, utkragad övervåning och gaveln framåt
      box(g, 0.43, 0.21, 0.4, STONE_MID, 0, 0, -0.03);
      blocks(g, 0.43, 0.2, 0.4, 0, 0, -0.03, STONE_MID, 6, 41);
      gate(g, -0.08, 0, 0.175, 0.095, 0.11, WOOD);
      win(g, 0.11, 0.07, 0.175, { w: 0.065, h: 0.07, trim: WOOD });
      box(g, 0.53, 0.03, 0.5, WOOD, 0, 0.205, -0.03);
      timberStorey(g, 0.51, 0.19, 0.48, 0.235, 0, -0.03);
      for (const x of [-0.11, 0.11]) win(g, x, 0.29, 0.212, { w: 0.065, h: 0.075, trim: WOOD });
      thatch(g, 0.48, 0.51, 0.27, 0.425, '#c99a3c', PLASTER, 0, -0.03, { alongZ: true, end: 0.04, over: 0.055 });
      win(g, 0, 0.48, 0.215, { w: 0.05, h: 0.065, trim: WOOD });
      chimney(g, anim, 0.17, 0.5, -0.17, 0.21);
      barrel(g, 0.35, 0.22);
      bush(g, -0.36, 0.2);
    } else if (variant === 2) {
      // Vinkelbyggd stuga med liten täppa
      box(g, 0.58, 0.04, 0.34, STONE_DARK, -0.07, 0, -0.17);
      timberStorey(g, 0.55, 0.21, 0.31, 0.03, -0.07, -0.17);
      thatch(g, 0.55, 0.31, 0.24, 0.24, '#e6bf52', PLASTER, -0.07, -0.17, { over: 0.045 });
      box(g, 0.26, 0.04, 0.3, STONE_DARK, 0.13, 0, 0.09);
      timberStorey(g, 0.23, 0.17, 0.28, 0.03, 0.13, 0.08);
      thatch(g, 0.3, 0.23, 0.2, 0.2, '#d6aa42', PLASTER, 0.13, 0.07, { alongZ: true, over: 0.05, end: 0.035, thick: 0.055 });
      gate(g, 0.13, 0.03, 0.222, 0.085, 0.095, WOOD);
      win(g, -0.2, 0.09, -0.012, { w: 0.07, h: 0.07, trim: WOOD });
      win(g, -0.345, 0.09, -0.17, { w: 0.06, h: 0.07, ry: -Math.PI / 2, trim: WOOD });
      chimney(g, anim, -0.23, 0.38, -0.22, 0.19);
      fence(g, -0.43, 0.37, -0.08, 0.37);
      fence(g, -0.43, 0.1, -0.43, 0.37);
      for (let i = 0; i < 3; i++) tag(ball(g, 0.037, i % 2 ? '#8fcf5a' : '#5fa83c', -0.33 + i * 0.095, 0.025, 0.22), { snow: 0.7 });
      bush(g, 0.36, -0.1, 0.065);
    } else if (variant === 3) {
      // Smal stuga med gaveln framåt och ett vedskjul
      box(g, 0.39, 0.04, 0.53, STONE_DARK, -0.1, 0, -0.02);
      timberStorey(g, 0.36, 0.22, 0.5, 0.03, -0.1, -0.02);
      thatch(g, 0.5, 0.36, 0.31, 0.25, '#b89c4c', PLASTER, -0.1, -0.02, { alongZ: true });
      gate(g, -0.13, 0.03, 0.235, 0.09, 0.11, WOOD);
      win(g, -0.1, 0.32, 0.232, { w: 0.055, h: 0.065, trim: WOOD });
      win(g, -0.283, 0.1, -0.02, { w: 0.07, h: 0.075, ry: -Math.PI / 2, trim: WOOD });
      chimney(g, anim, -0.2, 0.42, -0.15, 0.2);
      logPile(g, 0.27, 0, -0.1, 0.2);
      for (const z of [-0.22, 0.02]) box(g, 0.03, 0.23, 0.03, BEAM, 0.39, 0, z);
      tag(cbox(g, 0.3, 0.03, 0.3, '#8a5a2b', 0.25, 0.26, -0.1), { snow: 0.9 }).rotation.z = -0.28;
      stump(g, 0.27, 0.24);
      bush(g, 0.37, 0.36, 0.05);
    } else {
      // Den vanliga stugan
      box(g, 0.6, 0.04, 0.42, STONE_DARK, -0.02, 0, -0.04);
      timberStorey(g, 0.57, 0.25, 0.39, 0.03, -0.02, -0.04);
      thatch(g, 0.57, 0.39, 0.27, 0.285, THATCH, PLASTER, -0.02, -0.04, { over: 0.045 });
      gate(g, -0.04, 0.03, 0.16, 0.1, 0.125, WOOD);
      for (const x of [-0.19, 0.14]) win(g, x, 0.11, 0.16, { w: 0.07, h: 0.075, trim: WOOD });
      for (const s of [-1, 1]) win(g, -0.02 + s * 0.29, 0.345, -0.04, { w: 0.05, h: 0.06, ry: s * Math.PI / 2, trim: WOOD });
      chimney(g, anim, -0.2, 0.43, -0.11, 0.2);
      barrel(g, 0.36, 0.19);
      bush(g, -0.38, 0.23);
      fence(g, -0.43, -0.39, 0.43, -0.39);
    }
  },
  // Korsvirkeshus (2x1): lång tvåvåningslänga med utkragad övervåning, tvärgavel, tegeltak och liten gård
  townhouse(g, anim) {
    const tile = '#cc4a2c', beam = '#5a3418', daub = '#e9cf9c', brick = '#a9604a';
    // Längan: stenfot, bottenvåning, bjälklag med konsoler och utkragad övervåning
    const hx = -0.22, hz = -0.09;
    box(g, 1.24, 0.05, 0.46, STONE_DARK, hx, 0, hz);
    timberStorey(g, 1.2, 0.22, 0.42, 0.05, hx, hz, daub);
    box(g, 1.29, 0.032, 0.53, WOOD, hx, 0.268, hz);
    timberStorey(g, 1.27, 0.22, 0.51, 0.3, hx, hz);
    for (const x of [-0.24, -0.02, 0.2, 0.37]) strut(g, x, 0.19, 0.12, x, 0.272, 0.17, 0.028, WOOD);
    studRow(g, -0.23, 0.39, 4, 0.3, 0.2, 0.166);
    studRow(g, -0.8, 0.36, 7, 0.3, 0.2, -0.346);
    for (const x of [-0.13, 0.08, 0.28]) win(g, x, 0.36, 0.17, { w: 0.075, h: 0.09, trim: beam, glass: GLASS, glow: 0.5 });
    studRow(g, -0.8, 0.36, 7, 0.05, 0.2, -0.302);
    for (const x of [-0.551, -0.22, 0.111]) {
      win(g, x, 0.36, -0.35, { w: 0.07, h: 0.085, ry: Math.PI, trim: beam });
      win(g, x, 0.12, -0.306, { w: 0.07, h: 0.08, ry: Math.PI, trim: beam });
    }
    win(g, 0.418, 0.36, hz, { w: 0.07, h: 0.085, ry: Math.PI / 2, trim: beam });
    bigRoof(g, 1.27, 0.51, 0.3, 0.52, tile, PLASTER, hx, hz, { over: 0.05, end: 0.04 });
    // Takpannornas rader
    for (const k of [0.34, 0.67]) for (const s of [-1, 1]) {
      tag(cbox(g, 1.356, 0.014, 0.024, tone(tile, -0.09), hx, 0.82 - 0.359 * k + 0.05, hz + s * 0.305 * k), { snow: 0.9 }).rotation.x = s * Math.atan2(0.3, 0.255);
    }
    // Tvärgaveln mot gatan
    const wx = -0.6;
    box(g, 0.46, 0.05, 0.3, STONE_DARK, wx, 0, 0.14);
    timberStorey(g, 0.42, 0.22, 0.28, 0.05, wx, 0.13, daub);
    box(g, 0.51, 0.032, 0.35, WOOD, wx, 0.268, 0.155);
    timberStorey(g, 0.49, 0.22, 0.33, 0.3, wx, 0.155);
    for (const s of [-1, 1]) strut(g, wx + s * 0.19, 0.19, 0.27, wx + s * 0.19, 0.272, 0.325, 0.028, WOOD);
    bigRoof(g, 0.44, 0.49, 0.29, 0.52, tile, PLASTER, wx, 0.105, { alongZ: true, over: 0.04, end: 0.035 });
    // Gavelns virke
    box(g, 0.45, 0.024, 0.014, beam, wx, 0.52, 0.327);
    box(g, 0.022, 0.25, 0.014, beam, wx, 0.52, 0.327);
    for (const s of [-1, 1]) strut(g, wx + s * 0.17, 0.53, 0.329, wx + s * 0.015, 0.66, 0.329, 0.02, beam);
    win(g, wx, 0.36, 0.322, { w: 0.15, h: 0.095, trim: beam, glass: GLASS, glow: 0.6 });
    box(g, 0.012, 0.095, 0.03, beam, wx, 0.36, 0.322);
    win(g, wx, 0.12, 0.272, { w: 0.13, h: 0.085, trim: beam });
    box(g, 0.17, 0.028, 0.045, BEAM, wx, 0.075, 0.29);
    for (let i = 0; i < 4; i++) tag(ball(g, 0.022, i % 2 ? RED : '#f2c14e', wx - 0.055 + i * 0.037, 0.113, 0.295), { snow: 0.5 });
    // Dörr med skärmtak och trappsten
    gate(g, -0.13, 0.05, 0.122, 0.11, 0.115, WOOD);
    tag(cbox(g, 0.22, 0.022, 0.11, tile, -0.13, 0.255, 0.18), { snow: 0.9 }).rotation.x = 0.42;
    box(g, 0.17, 0.035, 0.09, STONE_MID, -0.13, 0, 0.17);
    for (const x of [0.09, 0.28]) win(g, x, 0.12, 0.122, { w: 0.08, h: 0.085, trim: beam });
    win(g, -0.822, 0.12, -0.12, { w: 0.07, h: 0.08, ry: -Math.PI / 2, trim: beam });
    win(g, -0.857, 0.36, -0.12, { w: 0.07, h: 0.085, ry: -Math.PI / 2, trim: beam });
    // Två tegelskorstenar
    chimney(g, anim, 0.2, 0.68, -0.16, 0.24, brick);
    chimney(g, null, -0.34, 0.7, -0.17, 0.2, brick);
    // Bänk, tunna och buskar mot gatan
    box(g, 0.2, 0.022, 0.065, BEAM, 0.18, 0.065, 0.24);
    for (const x of [0.1, 0.26]) box(g, 0.022, 0.065, 0.05, WOOD, x, 0, 0.24);
    barrel(g, 0.39, 0.2, 0, 1.1);
    bush(g, -0.9, 0.31, 0.045);
    bush(g, -0.28, 0.37, 0.045);
    // Gården: vedstapel, kryddland och tvättlina
    logPile(g, 0.68, 0, -0.29, 0.22, Math.PI / 2);
    crate(g, 0.86, -0.3, 0.09);
    barrel(g, 0.53, -0.3);
    for (const x of [0.54, 0.9]) box(g, 0.022, 0.26, 0.022, WOOD, x, 0, -0.07);
    box(g, 0.36, 0.006, 0.006, '#3b2a17', 0.72, 0.245, -0.07);
    for (const [x, w, c] of [[0.63, 0.1, '#f6f1e2'], [0.77, 0.075, '#4f78b8'], [0.855, 0.045, '#c4452f']]) {
      tag(box(g, w, 0.11, 0.01, c, x, 0.135, -0.07), { snow: 0 });
    }
    box(g, 0.32, 0.028, 0.2, '#7d5128', 0.71, 0, 0.19);
    for (let i = 0; i < 6; i++) tag(ball(g, 0.038, i % 2 ? '#8fcf5a' : '#5fa83c', 0.62 + (i % 3) * 0.09, 0.045, 0.14 + Math.floor(i / 3) * 0.095), { snow: 0.7 });
    fence(g, 0.5, -0.43, 0.94, -0.43);
    fence(g, 0.94, -0.43, 0.94, 0.43);
    fence(g, 0.52, 0.43, 0.94, 0.43);
  },
  // Köpmansgård (2x2): U-format hus med stenbotten, tätt korsvirke och skiffertak kring en stenlagd gård med port
  manor(g, anim) {
    const slate = '#58899a', beam = '#4a2a12', stone = '#d9d4c2', trim = '#8f8a7a', gold = '#f2c14e';
    const glass = { w: 0.07, h: 0.1, trim: beam, glass: GLASS, glow: 0.7 };
    const low = { w: 0.065, h: 0.09, trim };
    // Stenläggningen på gården och framför porten
    box(g, 1.04, 0.012, 1.13, '#b5b2a6', 0, 0.008, 0.18);
    box(g, 0.62, 0.012, 0.22, '#b5b2a6', 0, 0.008, 0.84);
    for (let i = 0; i < 46; i++) {
      const x = ((i * 37) % 23 - 11) * 0.034, z = -0.34 + ((i * 29) % 46) * 0.02;
      box(g, 0.062, 0.007, 0.05, i % 3 ? '#cbc8bb' : '#999689', x, 0.019, z).rotation.y = (i % 5 - 2) * 0.2;
    }
    for (let i = 0; i < 10; i++) box(g, 0.075, 0.007, 0.055, i % 3 ? '#cbc8bb' : '#999689', ((i * 7) % 10 - 4.5) * 0.054, 0.019, 0.79 + (i % 3) * 0.058);

    // Stora huset längst bak
    box(g, 1.78, 0.06, 0.49, STONE_DARK, 0, 0, -0.665);
    box(g, 1.74, 0.29, 0.45, stone, 0, 0, -0.665);
    blocks(g, 1.74, 0.27, 0.45, 0.02, 0, -0.665, stone, 18, 101);
    box(g, 1.78, 0.034, 0.52, beam, 0, 0.285, -0.65);
    timberStorey(g, 1.76, 0.25, 0.5, 0.315, 0, -0.65, PLASTER, beam);
    studRow(g, -0.44, 0.44, 8, 0.315, 0.23, -0.398, false, beam);
    studRow(g, -0.85, 0.85, 14, 0.315, 0.23, -0.902, false, beam);
    bigRoof(g, 1.76, 0.5, 0.33, 0.565, slate, PLASTER, 0, -0.65, { over: 0.05, end: 0.04 });
    for (const x of [-0.275, 0.275]) win(g, x, 0.39, -0.394, glass);
    for (const x of [-0.63, -0.21, 0.21, 0.63]) {
      win(g, x, 0.39, -0.904, { ...glass, ry: Math.PI });
      win(g, x, 0.11, -0.892, { ...low, ry: Math.PI });
    }
    // Entrén mot gården
    gate(g, 0, 0.05, -0.438, 0.14, 0.15, STONE_LIGHT);
    box(g, 0.3, 0.025, 0.11, STONE_MID, 0, 0.012, -0.39);
    box(g, 0.23, 0.025, 0.07, STONE_LIGHT, 0, 0.035, -0.41);
    for (const x of [-0.27, 0.27]) win(g, x, 0.1, -0.438, { ...low, w: 0.085 });
    for (const s of [-1, 1]) torch(g, anim, s * 0.14, 0.13, -0.42);
    // Frontespisen över entrén
    box(g, 0.34, 0.27, 0.15, PLASTER, 0, 0.315, -0.425);
    for (const x of [-0.162, 0.162]) box(g, 0.03, 0.27, 0.022, beam, x, 0.315, -0.35);
    box(g, 0.36, 0.028, 0.17, beam, 0, 0.56, -0.425);
    bigRoof(g, 0.28, 0.34, 0.24, 0.585, slate, PLASTER, 0, -0.46, { alongZ: true, over: 0.04, end: 0.035 });
    win(g, 0, 0.385, -0.348, { ...glass, w: 0.17, h: 0.12 });
    box(g, 0.012, 0.12, 0.03, beam, 0, 0.385, -0.348);
    disc(g, 0.04, 0.014, gold, 0, 0.66, -0.318, 10);
    disc(g, 0.022, 0.022, '#2f62b8', 0, 0.66, -0.318, 8);
    ball(g, 0.03, gold, 0, 0.87, -0.3);

    // Flyglarna med gaveln mot gatan
    for (const s of [-1, 1]) {
      const x = s * 0.69, out = s * Math.PI / 2;
      box(g, 0.4, 0.06, 1.17, STONE_DARK, x, 0, 0.145);
      box(g, 0.36, 0.29, 1.15, stone, x, 0, 0.145);
      blocks(g, 0.36, 0.27, 1.15, 0.02, x, 0.145, stone, 16, 105 + s);
      box(g, 0.43, 0.034, 1.2, beam, x, 0.285, 0.165);
      timberStorey(g, 0.41, 0.21, 1.18, 0.315, x, 0.17, PLASTER, beam);
      studRow(g, -0.3, 0.68, 8, 0.315, 0.19, x - s * 0.207, true, beam);
      studRow(g, -0.3, 0.68, 8, 0.315, 0.19, x + s * 0.207, true, beam);
      bigRoof(g, 1.41, 0.41, 0.28, 0.525, slate, PLASTER, x, 0.055, { alongZ: true, over: 0.045, end: 0.04 });
      // Gaveln
      box(g, 0.37, 0.024, 0.014, beam, x, 0.525, 0.762);
      box(g, 0.022, 0.24, 0.014, beam, x, 0.525, 0.762);
      for (const q of [-1, 1]) strut(g, x + q * 0.145, 0.535, 0.764, x + q * 0.015, 0.66, 0.764, 0.02, beam);
      ball(g, 0.028, gold, x, 0.865, 0.79);
      for (const q of [-0.085, 0.085]) win(g, x + q, 0.37, 0.763, glass);
      win(g, x, 0.1, 0.722, { ...low, w: 0.12 });
      for (const z of [-0.12, 0.19, 0.5]) {
        win(g, x + s * 0.208, 0.37, z, { ...glass, ry: out });
        win(g, x + s * 0.182, 0.1, z, { ...low, ry: out });
        win(g, x - s * 0.208, 0.37, z, { ...glass, ry: -out });
      }
    }
    // Vänster flygel har bostadsdörr, höger har magasinsportar
    gate(g, -0.508, 0.02, 0.02, 0.1, 0.13, STONE_LIGHT, Math.PI / 2);
    win(g, -0.508, 0.1, 0.34, { ...low, ry: Math.PI / 2 });
    gate(g, 0.508, 0.02, -0.05, 0.13, 0.13, trim, -Math.PI / 2);
    gate(g, 0.508, 0.02, 0.36, 0.13, 0.13, trim, -Math.PI / 2);

    // Skorstenar
    chimney(g, anim, -0.45, 0.76, -0.73, 0.27, stone);
    chimney(g, null, 0.45, 0.76, -0.73, 0.27, stone);
    chimney(g, anim, -0.76, 0.68, 0.1, 0.22, stone);

    // Muren mot gatan med porthus och öppna portar
    const front = 0.665;
    for (const s of [-1, 1]) {
      box(g, 0.33, 0.18, 0.075, stone, s * 0.35, 0, front);
      tag(box(g, 0.33, 0.028, 0.105, slate, s * 0.35, 0.18, front), { snow: 0.9 });
      box(g, 0.085, 0.31, 0.11, stone, s * 0.185, 0, front);
      box(g, 0.1, 0.05, 0.125, STONE_DARK, s * 0.185, 0, front);
      // Portbladen står öppna ut mot gatan
      const leaf = group3(g, s * 0.14, 0.02, front + 0.04, s * 1.9);
      box(leaf, 0.13, 0.22, 0.02, BEAM, -s * 0.065);
      for (const y of [0.05, 0.16]) box(leaf, 0.12, 0.014, 0.028, IRON, -s * 0.065, y);
      // Buske i kruka utanför
      cyl(g, 0.05, 0.038, 0.07, '#b4573a', s * 0.36, 0.012, 0.79, 8);
      tag(ball(g, 0.058, '#3f8f34', s * 0.36, 0.12, 0.79), { snow: 0.7 });
    }
    box(g, 0.455, 0.075, 0.11, stone, 0, 0.27, front);
    box(g, 0.47, 0.022, 0.125, beam, 0, 0.345, front);
    bigRoof(g, 0.43, 0.11, 0.075, 0.365, slate, stone, 0, front, { over: 0.028, end: 0.025, t: 0.026 });
    disc(g, 0.03, 0.014, gold, 0, 0.308, front + 0.06, 10);
    for (const s of [-1, 1]) torch(g, anim, s * 0.245, 0.12, front + 0.07);

    // Brunnen
    const bx = -0.2, bz = 0.3;
    cyl(g, 0.1, 0.11, 0.1, STONE_MID, bx, 0.012, bz, 10);
    cyl(g, 0.072, 0.072, 0.008, WATER, bx, 0.108, bz, 10);
    for (const s of [-1, 1]) box(g, 0.022, 0.22, 0.022, WOOD, bx + s * 0.088, 0.08, bz);
    bigRoof(g, 0.2, 0.15, 0.08, 0.29, '#a8532f', WOOD, bx, bz, { over: 0.025, end: 0.02, t: 0.022 });
    // Lastad kärra, tunnor, lådor och säckar
    const wagon = group3(g, 0.17, 0.02, 0.17);
    wagon.scale.setScalar(1.35);
    cart(wagon, 0, 0, 2.15, '#e3d4ae');
    for (const [x, z] of [[0.42, -0.27], [0.41, -0.17], [0.32, -0.28]]) barrel(g, x, z, 0.02, 1.2);
    barrel(g, 0.415, -0.23, 0.146, 1.1);
    crate(g, 0.4, 0.52, 0.12, 0.02, 0.15);
    crate(g, 0.27, 0.54, 0.095, 0.02, -0.4);
    crate(g, 0.4, 0.52, 0.08, 0.122, 0.7);
    sackAt(g, -0.42, -0.25, '#e3d4ae', 0.02);
    sackAt(g, -0.33, -0.28, '#d3c090', 0.02);
    sackAt(g, 0.41, 0.11, '#e3d4ae', 0.02);
    bush(g, -0.42, 0.54, 0.055);
    // Lastbom med bal på magasinets sida
    box(g, 0.17, 0.028, 0.028, beam, 0.42, 0.5, 0.19);
    box(g, 0.007, 0.15, 0.007, '#3b2a17', 0.35, 0.355, 0.19);
    box(g, 0.075, 0.065, 0.065, '#d8bd84', 0.35, 0.295, 0.19);
    // Trädgård på sidorna om porthuset
    for (const s of [-1, 1]) {
      fence(g, s * 0.5, 0.93, s * 0.93, 0.93);
      for (let i = 0; i < 3; i++) bush(g, s * (0.56 + i * 0.13), 0.85, 0.036, i % 2 ? '#5fa83c' : '#4fa738');
    }
  },
  // Bageri: rött tegeltak, stor kupolugn med glöd och skylt med kringla
  bakery(g, anim) {
    const plaster = '#f0d3a0', clay = '#d98a5c';
    box(g, 0.51, 0.05, 0.43, STONE_DARK, -0.17, 0, -0.1);
    timberStorey(g, 0.48, 0.29, 0.4, 0.04, -0.17, -0.1, plaster);
    bigRoof(g, 0.48, 0.4, 0.28, 0.33, '#d9602f', plaster, -0.17, -0.1, { over: 0.045 });
    gate(g, -0.3, 0.04, 0.105, 0.085, 0.12, WOOD);
    win(g, -0.09, 0.13, 0.105, { w: 0.15, h: 0.09, trim: WOOD, glass: GLASS, glow: 0.7 });
    // Randig markis över disken
    for (let i = 0; i < 5; i++) {
      tag(cbox(g, 0.048, 0.016, 0.15, i % 2 ? '#f8f1e0' : RED, -0.186 + i * 0.048, 0.265, 0.165), { snow: 0.7 }).rotation.x = 0.42;
    }
    box(g, 0.24, 0.025, 0.1, '#a8713d', -0.09, 0.095, 0.17);
    for (const x of [-0.19, 0.01]) box(g, 0.022, 0.095, 0.022, WOOD, x, 0, 0.2);
    for (let i = 0; i < 3; i++) ball(g, 0.033, i % 2 ? '#eeb04a' : '#d58a2e', -0.165 + i * 0.075, 0.14, 0.175).scale.set(1.15, 0.75, 0.9);
    // Stora kupolugnen
    box(g, 0.34, 0.12, 0.34, STONE_MID, 0.26, 0, 0.09);
    lathe(g, [[0.165, 0], [0.152, 0.075], [0.11, 0.14], [0.05, 0.175], [0, 0.182]], clay, 0.26, 0.12, 0.09, 10);
    box(g, 0.14, 0.1, 0.05, '#a8532f', 0.26, 0.12, 0.225);
    tag(box(g, 0.09, 0.065, 0.02, '#ff7a1a', 0.26, 0.128, 0.247), { glow: 1.5 });
    box(g, 0.17, 0.022, 0.07, STONE_LIGHT, 0.26, 0.105, 0.265);
    anim.flames.push({ x: 0.26, y: 0.15, z: 0.268, size: 1 });
    chimney(g, anim, 0.26, 0.22, 0.03, 0.36, '#b4573a');
    chimney(g, anim, -0.33, 0.48, -0.17, 0.2);
    sackAt(g, 0.28, -0.22);
    sackAt(g, 0.39, -0.2);
    sackAt(g, 0.34, -0.31, '#d3c090');
    barrel(g, 0.17, -0.34);
    logPile(g, 0.33, 0, 0.37, 0.12, Math.PI / 2);
    // Skylt med kringla
    box(g, 0.025, 0.32, 0.025, WOOD, -0.42, 0, 0.32);
    box(g, 0.12, 0.016, 0.016, WOOD, -0.37, 0.3, 0.32);
    mesh(g, geo('pretzel', () => new THREE.TorusGeometry(0.043, 0.016, 5, 9)), '#e89a30', -0.35, 0.23, 0.32);
  },
  // Stolpkvarn: trähus på stenfot med fyra stora segelvingar
  mill(g, anim) {
    const board = '#c8955a', cap = '#8f4a2c';
    cyl(g, 0.34, 0.35, 0.014, '#c3a570', 0, 0, 0, 12);
    cyl(g, 0.22, 0.25, 0.19, STONE_MID, 0, 0, -0.02, 8);
    cyl(g, 0.1, 0.25, 0.1, STONE_DARK, 0, 0.19, -0.02, 8);
    box(g, 0.07, 0.12, 0.07, WOOD, 0, 0.25, -0.02);
    box(g, 0.33, 0.39, 0.34, board, 0, 0.35, -0.02);
    for (const x of [-0.16, 0.16]) for (const z of [-0.185, 0.145]) box(g, 0.032, 0.4, 0.032, WOOD, x, 0.345, z);
    box(g, 0.36, 0.032, 0.37, WOOD, 0, 0.345, -0.02);
    for (const x of [-0.07, 0.07]) box(g, 0.012, 0.39, 0.35, tone(board, -0.1), x, 0.35, -0.02);
    bigRoof(g, 0.34, 0.33, 0.24, 0.74, cap, board, 0, -0.02, { alongZ: true, over: 0.045, end: 0.035 });
    for (const s of [-1, 1]) win(g, s * 0.168, 0.52, -0.02, { w: 0.055, h: 0.07, ry: s * Math.PI / 2, trim: WOOD });
    gate(g, 0, 0.012, 0.22, 0.095, 0.1, WOOD);
    // Trappan och styrbommen på baksidan
    strut(g, 0.075, 0.37, -0.2, 0.075, 0.02, -0.43, 0.026, WOOD);
    strut(g, -0.075, 0.37, -0.2, -0.075, 0.02, -0.43, 0.026, WOOD);
    for (let i = 1; i < 5; i++) box(g, 0.16, 0.016, 0.035, '#a8713d', 0, 0.37 - i * 0.07, -0.2 - i * 0.046);
    disc(g, 0.032, 0.14, WOOD, 0, 0.665, 0.2, 7);
    const wheel = mover(g, 'spin', 0, 0.665, 0.285);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = i * Math.PI / 2 + 0.3;
      box(arm, 0.026, 0.47, 0.02, WOOD, 0, 0.01);
      box(arm, 0.125, 0.35, 0.01, '#f8f1da', 0.072, 0.125, -0.004);
      for (const y of [0.125, 0.29, 0.455]) box(arm, 0.14, 0.016, 0.018, BEAM, 0.072, y);
      box(arm, 0.014, 0.35, 0.018, BEAM, 0.138, 0.125);
      wheel.add(arm);
    }
    disc(wheel, 0.052, 0.055, '#5a3418', 0, 0, 0.012, 8);
    disc(wheel, 0.022, 0.075, '#f2c14e', 0, 0, 0.016, 7);
    sackAt(g, 0.31, 0.27);
    sackAt(g, 0.4, 0.19, '#d3c090');
    sackAt(g, 0.35, 0.22, '#ecdfbc', 0.065);
    cart(g, -0.31, 0.3, 0.4, '#ecd58e');
    bush(g, -0.32, -0.3, 0.065);
    bush(g, 0.3, -0.32);
  },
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
  // Sågverk: öppet träskjul med stort gyllene halmtak, ramsåg på bockar och stockstaplar
  lumber(g) {
    for (const x of [-0.4, -0.13, 0.14]) for (const z of [-0.37, 0.0]) {
      box(g, 0.048, 0.25, 0.048, BEAM, x, 0, z);
      strut(g, x, 0.16, z, x + (x > 0 ? -0.075 : 0.075), 0.25, z, 0.022, BEAM);
    }
    for (const z of [-0.37, 0.0]) box(g, 0.62, 0.035, 0.04, WOOD, -0.13, 0.245, z);
    box(g, 0.56, 0.19, 0.025, '#a8713d', -0.13, 0.012, -0.375);
    // Tjockt halmtak med träklädda gavlar
    thatch(g, 0.58, 0.42, 0.28, 0.275, THATCH, '#a8713d', -0.13, -0.185, { over: 0.06, end: 0.04, thick: 0.085 });
    planks(g, -0.15, -0.22, 5, 0.36);
    // Bockarna med stocken
    const x = -0.2, z = 0.21, len = 0.37;
    for (const s of [-1, 1]) {
      for (const q of [-1, 1]) strut(g, x + s * len * 0.34, 0.1, z, x + s * len * 0.34 + s * 0.015, 0, z + q * 0.065, 0.022, WOOD);
      box(g, 0.03, 0.025, 0.11, WOOD, x + s * len * 0.34, 0.085, z);
    }
    strut(g, x - len / 2, 0.14, z, x + len / 2, 0.14, z, 0.07, '#9a6232');
    for (const s of [-1, 1]) box(g, 0.008, 0.05, 0.05, '#eec47e', x + s * (len / 2 + 0.003), 0.115, z);
    // Ramsågen går upp och ner
    const saw = mover(g, 'saw', x + 0.02, 0.16, z);
    for (const s of [-0.085, 0.085]) box(saw, 0.016, 0.2, 0.016, '#b98a4c', 0, -0.09, s);
    for (const y of [-0.09, 0.1]) box(saw, 0.018, 0.018, 0.19, '#b98a4c', 0, y);
    box(saw, 0.008, 0.18, 0.035, '#dbe3ec', 0, -0.075);
    for (let i = 0; i < 7; i++) box(g, 0.022, 0.008, 0.014, '#eec47e', -0.27 + ((i * 29) % 13) * 0.016, 0.012, 0.3 + ((i * 17) % 7) * 0.016).rotation.y = i;
    logPile(g, 0.31, 0, 0.17, 0.36);
    logPile(g, 0.33, 0, -0.27, 0.27, Math.PI / 2);
    for (const pz of [0.0, 0.34]) for (const px of [0.17, 0.45]) box(g, 0.025, 0.13, 0.025, BEAM, px, 0, pz);
    stump(g, -0.41, 0.36);
  },
  // Bygghytta: öppen verkstad med pulpettak av tegel, trampkran med hängande block, huggen sten och timmer
  lodge(g) {
    const tile = '#c4553a', oak = '#5a3418', rope = '#3b2a17', pale = '#e2b571';
    // Verkstaden: vitkalkad bakvägg och gavlar i korsvirke, öppen framåt
    box(g, 0.54, 0.05, 0.04, STONE_DARK, -0.18, 0, -0.42);
    box(g, 0.52, 0.37, 0.028, PLASTER, -0.18, 0.012, -0.42);
    box(g, 0.48, 0.25, 0.012, '#6a4a2c', -0.18, 0.012, -0.402);
    studRow(g, -0.43, 0.07, 4, 0.012, 0.37, -0.438);
    for (const x of [-0.44, 0.08]) {
      const side = (y1, y2) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => new THREE.Vector3(x + sx * 0.014, sz > 0 ? y1 : y2, -0.31 + sz * 0.11));
      loft(g, [side(0.012, 0.012), side(0.3, 0.38)], PLASTER);
      box(g, 0.05, 0.05, 0.24, STONE_DARK, x, 0, -0.31);
      for (const [z, h] of [[-0.42, 0.39], [-0.31, 0.34], [-0.14, 0.29]]) box(g, 0.042, h, 0.034, oak, x, 0, z);
      strut(g, x, 0.03, -0.41, x, 0.31, -0.22, 0.024, oak);
    }
    box(g, 0.036, 0.29, 0.036, oak, -0.18, 0, -0.14);
    box(g, 0.57, 0.036, 0.04, oak, -0.18, 0.27, -0.14);
    for (const [x, q] of [[-0.44, 1], [-0.18, -1], [-0.18, 1], [0.08, -1]]) strut(g, x, 0.2, -0.137, x + q * 0.08, 0.28, -0.137, 0.022, oak);
    // Pulpettaket, högst längst bak
    const slope = Math.atan2(0.13, 0.4), long = Math.hypot(0.13, 0.4);
    tag(cbox(g, 0.58, 0.038, long, tile, -0.18, 0.375, -0.28), { snow: 0.92 }).rotation.x = slope;
    for (const k of [-0.28, 0.03, 0.34]) tag(cbox(g, 0.592, 0.016, 0.03, tone(tile, -0.11), -0.18, 0.4 - k * 0.13, -0.28 + k * 0.4), { snow: 0.9 }).rotation.x = slope;
    tag(box(g, 0.592, 0.035, 0.04, tone(tile, -0.14), -0.18, 0.435, -0.46), { snow: 0.9 });
    // Arbetsbänk med verktyg under taket
    box(g, 0.28, 0.025, 0.09, WOOD_LIGHT, -0.27, 0.11, -0.16);
    for (const x of [-0.39, -0.15]) box(g, 0.025, 0.11, 0.07, WOOD, x, 0, -0.16);
    box(g, 0.09, 0.012, 0.016, IRON, -0.31, 0.135, -0.14);
    box(g, 0.05, 0.035, 0.035, pale, -0.2, 0.135, -0.14);
    barrel(g, 0.0, -0.2, 0.01);
    // Trampkranen: stort ihåligt hjul som snickarna går i
    const wx = 0.3, wy = 0.2, wz = -0.02, r = 0.165, n = 12;
    const at = (i, k = 1) => [wx + Math.cos(i / n * Math.PI * 2) * r * k, wy + Math.sin(i / n * Math.PI * 2) * r * k];
    for (let i = 0; i < n; i++) {
      const [ax, ay] = at(i), [bx, by] = at(i + 1);
      for (const s of [-0.055, 0.055]) {
        strut(g, ax, ay, wz + s, bx, by, wz + s, 0.028, BEAM);
        if (i % 2 === 0) strut(g, wx, wy, wz + s, ax, ay, wz + s, 0.016, WOOD_LIGHT);
      }
      box(g, 0.022, 0.014, 0.11, pale, ax, ay - 0.007, wz);
    }
    disc(g, 0.032, 0.23, oak, wx, wy, wz, 8);
    // Mast, bom och stag
    for (const s of [-1, 1]) {
      box(g, 0.1, 0.035, 0.07, STONE_MID, 0.32, 0.008, wz + s * 0.11);
      strut(g, 0.32, 0.02, wz + s * 0.11, 0.3, 0.75, wz + s * 0.015, 0.04, oak);
    }
    box(g, 0.43, 0.045, 0.048, BEAM, 0.155, 0.72, wz);
    box(g, 0.036, 0.17, 0.036, oak, 0.3, 0.75, wz);
    strut(g, 0.3, 0.52, wz, 0.12, 0.73, wz, 0.032, oak);
    for (const x of [-0.03, 0.365]) strut(g, 0.3, 0.915, wz, x, 0.765, wz, 0.01, rope);
    strut(g, wx - 0.025, wy, wz, 0.025, 0.72, wz, 0.008, rope);
    disc(g, 0.032, 0.062, IRON, 0, 0.72, wz, 8);
    // Repet och blocket rör sig (måste hänga vid x = 0)
    const line = mover(g, 'rope', 0, 0.71, wz);
    box(line, 0.009, 1, 0.009, rope, 0, -1);
    line.scale.y = 0.22;
    const load = mover(g, 'load', 0, 0.49, wz);
    for (const s of [-1, 1]) box(load, 0.007, 0.07, 0.007, rope, s * 0.028, -0.055).rotation.z = s * 0.74;
    box(load, 0.13, 0.085, 0.095, STONE_LIGHT, 0, -0.135);
    // Trave med huggna kvadrar
    const ashlar = (x, y, z, c, ry = 0) => tag(box(g, 0.11, 0.08, 0.1, c, x, y, z), { snow: 0.65 }).rotation.y = ry;
    for (const [i, x] of [0.17, 0.285, 0.4].entries()) ashlar(x, 0.012, 0.35, [STONE_LIGHT, STONE_MID, STONE][i]);
    ashlar(0.228, 0.092, 0.35, STONE, 0.05);
    ashlar(0.343, 0.092, 0.35, STONE_LIGHT, -0.04);
    ashlar(0.285, 0.172, 0.35, STONE_LIGHT, 0.12);
    ashlar(0.39, 0.012, 0.22, STONE, -0.3);
    // Halvfärdigt block på huggbänken, med klubba, mejsel och flis
    box(g, 0.14, 0.06, 0.11, WOOD, -0.01, 0.012, 0.22);
    tag(box(g, 0.13, 0.065, 0.105, STONE_LIGHT, -0.01, 0.072, 0.22), { snow: 0.4 });
    tag(box(g, 0.065, 0.045, 0.105, STONE_LIGHT, -0.042, 0.137, 0.22), { snow: 0.4 });
    disc(g, 0.026, 0.05, '#a8713d', 0.032, 0.163, 0.23, 8);
    box(g, 0.012, 0.012, 0.085, oak, 0.032, 0.14, 0.275);
    strut(g, -0.02, 0.182, 0.2, 0.012, 0.235, 0.19, 0.012, IRON);
    for (let i = 0; i < 8; i++) box(g, 0.024, 0.014, 0.018, i % 2 ? STONE_LIGHT : STONE, -0.09 + ((i * 29) % 13) * 0.014, 0.012, 0.31 + ((i * 17) % 7) * 0.016).rotation.y = i;
    // Sågbock med bjälke och såg
    for (const x of [-0.28, -0.14]) {
      for (const q of [-1, 1]) strut(g, x, 0.1, 0.07, x, 0.012, 0.07 + q * 0.055, 0.02, WOOD);
      box(g, 0.03, 0.022, 0.09, WOOD, x, 0.09, 0.07);
    }
    box(g, 0.25, 0.045, 0.045, pale, -0.21, 0.112, 0.07);
    box(g, 0.012, 0.075, 0.1, '#dbe3ec', -0.21, 0.13, 0.075);
    box(g, 0.022, 0.03, 0.035, oak, -0.21, 0.17, 0.135);
    // Bilade bjälkar i en stapel med strön emellan
    for (let row = 0; row < 3; row++) {
      for (const z of [0.2, 0.39]) box(g, 0.2 - row * 0.02, 0.012, 0.022, oak, -0.33, 0.012 + row * 0.06, z);
      for (let i = 0; i < 3 - row; i++) {
        const x = -0.33 + (i - (2 - row) / 2) * 0.062;
        box(g, 0.052, 0.048, 0.31 - row * 0.02, row % 2 ? '#a8713d' : '#b98250', x, 0.024 + row * 0.06, 0.29);
        box(g, 0.036, 0.032, 0.318 - row * 0.02, pale, x, 0.032 + row * 0.06, 0.29);
      }
    }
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
  smithy(g, anim) {
    const tile = '#c4553a', plaster = '#efe6d2';
    box(g, 0.62, 0.05, 0.5, STONE_DARK, -0.08, 0, -0.06);
    timberStorey(g, 0.58, 0.32, 0.46, 0.04, -0.08, -0.06, plaster);
    bigRoof(g, 0.6, 0.48, 0.26, 0.36, tile, plaster, -0.08, -0.06, { over: 0.04 });
    gate(g, -0.08, 0.04, 0.18, 0.12, 0.16, WOOD);
    win(g, -0.28, 0.16, 0.175, { w: 0.07, h: 0.08, trim: WOOD, glass: GLASS, glow: 0.5 });
    box(g, 0.28, 0.12, 0.22, STONE_MID, 0.28, 0, 0.12);
    box(g, 0.18, 0.1, 0.04, '#7c2d12', 0.28, 0.1, 0.22);
    tag(box(g, 0.1, 0.07, 0.03, '#ff7a1a', 0.28, 0.11, 0.24), { glow: 1.6 });
    anim.flames.push({ x: 0.28, y: 0.16, z: 0.26, size: 0.9 });
    chimney(g, anim, 0.28, 0.22, 0.04, 0.42, STONE_DARK);
    box(g, 0.12, 0.05, 0.08, IRON, -0.06, 0.02, 0.32);
    box(g, 0.04, 0.08, 0.04, IRON, -0.06, 0.07, 0.32);
    box(g, 0.16, 0.03, 0.1, WOOD, -0.28, 0.1, 0.12);
    box(g, 0.12, 0.01, 0.02, IRON, -0.28, 0.13, 0.12);
    barrel(g, 0.4, -0.28);
    crate(g, -0.38, 0.34, 0.08);
    logPile(g, 0.36, 0, -0.34, 0.14, Math.PI / 2);
    box(g, 0.025, 0.28, 0.025, WOOD, 0.42, 0, 0.3);
    const sign = mover(g, 'swing', 0.38, 0.26, 0.3);
    box(sign, 0.1, 0.08, 0.02, '#8a4a3a', 0, -0.06);
    box(sign, 0.06, 0.014, 0.024, IRON, 0, -0.05);
  },
  // === KRONA-JARN END: MODELS ===
  // Värdshus: korsvirke på stenbotten, stor frontgavel på stolpar, spåntak, tunnskjul och svängande skylt
  tavern(g, anim) {
    const slate = '#4c6a92', X = -0.06;
    const lit = { trim: WOOD, glass: GLASS, glow: 0.8 };
    box(g, 0.68, 0.2, 0.44, STONE_MID, X, 0, -0.13);
    blocks(g, 0.68, 0.18, 0.44, 0, X, -0.13, STONE_MID, 8, 51);
    box(g, 0.79, 0.03, 0.55, WOOD, X, 0.195, -0.13);
    timberStorey(g, 0.76, 0.2, 0.52, 0.22, X, -0.13);
    shingleRoof(g, 0.76, 0.52, 0.32, 0.42, slate, PLASTER, X, -0.13, { over: 0.055, cols: 7 });
    // Frontgaveln skjuter ut över porten
    box(g, 0.38, 0.028, 0.27, WOOD, X, 0.195, 0.1);
    timberStorey(g, 0.36, 0.2, 0.25, 0.22, X, 0.1);
    shingleRoof(group3(g, X, 0, 0.04, Math.PI / 2), 0.34, 0.36, 0.25, 0.42, slate, PLASTER, 0, 0, { over: 0.04, rows: 4, cols: 4 });
    gate(g, X, 0, 0.095, 0.13, 0.11, '#e6e0d0');
    win(g, X, 0.275, 0.226, { w: 0.1, h: 0.09, ...lit });
    win(g, X, 0.47, 0.226, { w: 0.06, h: 0.07, ...lit });
    win(g, X - 0.382, 0.28, -0.05, { w: 0.07, h: 0.085, ry: -Math.PI / 2, ...lit });
    for (const s of [-1, 1]) {
      box(g, 0.035, 0.2, 0.035, WOOD, X + s * 0.155, 0, 0.205);
      win(g, X + s * 0.232, 0.28, 0.132, { w: 0.055, h: 0.085, ...lit });
      win(g, X + s * 0.25, 0.065, 0.093, { w: 0.085, h: 0.08, ...lit });
      win(g, X + s * 0.14, 0.28, -0.392, { w: 0.07, h: 0.085, ry: Math.PI, ...lit });
      torch(g, anim, X + s * 0.105, 0.09, 0.105);
    }
    chimney(g, anim, 0.2, 0.56, -0.24, 0.26);
    // Skjul med öltunnor på sidan
    tag(cbox(g, 0.17, 0.025, 0.4, tone(slate, -0.04), 0.41, 0.215, -0.12), { snow: 0.9 }).rotation.z = -0.38;
    for (const z of [-0.29, 0.05]) box(g, 0.024, 0.17, 0.024, WOOD, 0.465, 0, z);
    for (const [y, z] of [[0.045, -0.24], [0.045, -0.14], [0.045, -0.04], [0.13, -0.19], [0.13, -0.09]]) {
      const keg = group3(g, 0.36, y, z, Math.PI / 2);
      disc(keg, 0.045, 0.13, WOOD_LIGHT, 0, 0, 0, 9);
      for (const k of [-0.045, 0.045]) disc(keg, 0.048, 0.014, IRON, 0, 0, k, 9);
    }
    // Uteservering
    for (const x of [-0.31, 0.16]) {
      cyl(g, 0.072, 0.072, 0.018, WOOD_LIGHT, x, 0.08, 0.36, 9);
      cyl(g, 0.018, 0.026, 0.08, WOOD, x, 0, 0.36, 5);
      for (const s of [-1, 1]) {
        cyl(g, 0.026, 0.03, 0.05, BEAM, x + s * 0.105, 0, 0.36, 6);
        cyl(g, 0.014, 0.014, 0.032, GOLD, x + s * 0.03, 0.098, 0.355 + s * 0.02, 6);
      }
    }
    // Svängande skylt
    box(g, 0.03, 0.44, 0.03, WOOD, 0.42, 0, 0.36);
    box(g, 0.19, 0.02, 0.02, WOOD, 0.35, 0.41, 0.36);
    strut(g, 0.42, 0.33, 0.36, 0.34, 0.41, 0.36, 0.014, WOOD);
    const sign = mover(g, 'swing', 0.32, 0.41, 0.36);
    for (const s of [-0.045, 0.045]) box(sign, 0.006, 0.03, 0.006, IRON, s, -0.03);
    box(sign, 0.145, 0.12, 0.018, RED, 0, -0.15);
    box(sign, 0.05, 0.06, 0.03, GOLD, -0.008, -0.13);
    box(sign, 0.056, 0.02, 0.032, '#fff8e8', -0.008, -0.072);
    box(sign, 0.018, 0.034, 0.03, GOLD, 0.03, -0.118);
  },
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
  // Torg: stenlagd plats, tre randiga stånd och ett marknadskors
  market(g, anim, mask, variant = 0) {
    for (let i = 0; i < 9; i++) box(g, 0.13, 0.008, 0.1, i % 2 ? '#ddd0ad' : '#b9a87f', ((i * 37) % 9 - 4) * 0.095, 0.021, ((i * 59) % 11 - 5) * 0.075);
    const stall = (x, z, ry, color, goods) => {
      const s = group3(g, x, 0.02, z, ry);
      for (const px of [-0.15, 0.15]) {
        box(s, 0.026, 0.31, 0.026, BEAM, px, 0, -0.09);
        box(s, 0.026, 0.24, 0.026, BEAM, px, 0, 0.09);
      }
      box(s, 0.31, 0.09, 0.13, '#a8713d', 0, 0, 0.03);
      box(s, 0.34, 0.022, 0.17, BEAM, 0, 0.09, 0.04);
      for (let i = 0; i < 5; i++) {
        const stripe = i % 2 ? '#f8f1e0' : color;
        tag(cbox(s, 0.074, 0.022, 0.28, stripe, -0.148 + i * 0.074, 0.29, 0.015), { snow: 0.75 }).rotation.x = 0.34;
        box(s, 0.074, 0.045, 0.012, stripe, -0.148 + i * 0.074, 0.19, 0.147);
      }
      for (let i = 0; i < 4; i++) ball(s, 0.036, goods[i % goods.length], -0.11 + i * 0.073, 0.138, 0.06);
    };
    stall(-0.22, -0.25, 0, variant ? '#2f62b8' : RED, ['#eeb04a', '#d58a2e']);
    stall(0.23, -0.25, 0, variant ? RED : '#3f9a46', ['#e0382c', '#8ac43f', '#f6a63a']);
    stall(-0.27, 0.19, Math.PI / 2, variant ? '#e2a526' : '#2f62b8', ['#9a55b4', '#4297c8', '#ece5d2']);
    // Marknadskorset på sina trappsteg
    box(g, 0.2, 0.04, 0.2, STONE_DARK, 0.15, 0.02, 0.13);
    box(g, 0.13, 0.04, 0.13, STONE_MID, 0.15, 0.06, 0.13);
    box(g, 0.048, 0.33, 0.048, STONE_LIGHT, 0.15, 0.1, 0.13);
    box(g, 0.14, 0.038, 0.04, STONE_LIGHT, 0.15, 0.34, 0.13);
    ball(g, 0.032, '#f2c14e', 0.15, 0.455, 0.13);
    crate(g, 0.36, 0.34, 0.11, 0.025);
    crate(g, 0.35, 0.33, 0.075, 0.12, 0.9);
    barrel(g, -0.37, 0.4, 0.025);
    barrel(g, 0.4, 0.0, 0.025, 0.9);
    sackAt(g, -0.24, 0.41, '#e3d4ae', 0.025);
    cart(g, 0.06, 0.37, 0.25, variant ? '#e0382c' : '#8ac43f');
  },
  // === KRONA-STAD START: MODELS ===
  // Bryggeri: korsvirkeshall, kopparpanna, tunnor och rök från mäsken
  brewery(g, anim) {
    const tile = '#c4553a', copper = '#b87333', mash = '#8a5a28';
    box(g, 0.62, 0.05, 0.5, STONE_DARK, -0.06, 0, -0.08);
    timberStorey(g, 0.58, 0.28, 0.46, 0.05, -0.06, -0.08, PLASTER);
    box(g, 0.64, 0.03, 0.52, WOOD, -0.06, 0.33, -0.08);
    thatch(g, 0.62, 0.5, 0.26, 0.36, THATCH, PLASTER, -0.06, -0.08, { over: 0.05, end: 0.04 });
    gate(g, -0.06, 0.012, 0.155, 0.1, 0.12, WOOD);
    for (const x of [-0.22, 0.1]) win(g, x, 0.16, 0.155, { w: 0.07, h: 0.08, trim: WOOD, glass: GLASS, glow: 0.5 });
    win(g, -0.355, 0.16, -0.08, { w: 0.06, h: 0.075, ry: -Math.PI / 2, trim: WOOD });
    chimney(g, anim, 0.16, 0.52, -0.18, 0.22, '#8a5340');
    lathe(g, [[0.09, 0], [0.1, 0.05], [0.085, 0.14], [0.05, 0.18], [0.02, 0.2]], copper, 0.28, 0.012, 0.12, 10);
    cyl(g, 0.07, 0.08, 0.04, mash, 0.28, 0.16, 0.12, 8);
    barrel(g, 0.38, 0.28, 0);
    barrel(g, 0.38, 0.16, 0);
    barrel(g, 0.28, 0.34, 0.1);
    sackAt(g, -0.34, 0.28, '#e3d4ae');
    crate(g, 0.36, -0.28, 0.08);
    bush(g, -0.38, -0.32, 0.05);
  },
  // Sockenkyrka (2×1): skeppet i sten, skiffertak, västtorn med tinnar och kors
  church(g, anim) {
    const slate = '#4a6178', ashlar = '#d5d0c4';
    box(g, 1.18, 0.06, 0.52, STONE_DARK, 0.22, 0, -0.04);
    box(g, 1.12, 0.42, 0.48, ashlar, 0.22, 0, -0.04);
    blocks(g, 1.12, 0.4, 0.48, 0.02, 0.22, -0.04, ashlar, 14, 77);
    bigRoof(g, 1.14, 0.52, 0.34, 0.42, slate, PLASTER, 0.22, -0.04, { over: 0.045, end: 0.04 });
    squareTower(g, -0.62, -0.04, 0.4, 0.78, STONE, 41);
    box(g, 0.04, 0.16, 0.04, STONE_LIGHT, -0.62, 0.86, -0.04);
    box(g, 0.14, 0.03, 0.03, STONE_LIGHT, -0.62, 0.98, -0.04);
    gate(g, 0.08, 0.02, 0.205, 0.12, 0.16, STONE_LIGHT);
    box(g, 0.2, 0.03, 0.08, STONE_MID, 0.08, 0, 0.26);
    for (const x of [-0.16, 0.32, 0.58]) {
      win(g, x, 0.2, 0.205, { w: 0.055, h: 0.12, trim: STONE_DARK, glass: GLASS, glow: 0.7 });
    }
    for (const x of [-0.1, 0.38, 0.64]) win(g, x, 0.2, -0.285, { w: 0.05, h: 0.11, ry: Math.PI, trim: STONE_DARK, glass: GLASS });
    win(g, -0.62, 0.42, 0.165, { w: 0.07, h: 0.1, trim: STONE_DARK, glass: GLASS, glow: 0.6 });
    banner(g, 0.22, 0.55, 0.22, RED);
    bush(g, -0.88, 0.32, 0.05);
    bush(g, 0.78, 0.34, 0.045);
    box(g, 0.08, 0.12, 0.04, STONE_MID, 0.72, 0, 0.28);
  },
  // Sjukstuga (2×1): lång korsvirkeslänga, örtagård och bårar vid dörren
  infirmary(g, anim) {
    const daub = '#efe3c4', tile = '#b4573a';
    box(g, 1.42, 0.05, 0.5, STONE_DARK, 0, 0, -0.08);
    timberStorey(g, 1.38, 0.26, 0.46, 0.05, 0, -0.08, daub);
    box(g, 1.44, 0.03, 0.52, WOOD, 0, 0.31, -0.08);
    timberStorey(g, 1.4, 0.2, 0.5, 0.34, 0, -0.08);
    bigRoof(g, 1.42, 0.52, 0.28, 0.54, tile, PLASTER, 0, -0.08, { over: 0.045, end: 0.04 });
    gate(g, -0.35, 0.012, 0.155, 0.11, 0.13, WOOD);
    tag(cbox(g, 0.22, 0.02, 0.1, tile, -0.35, 0.26, 0.2), { snow: 0.9 }).rotation.x = 0.4;
    for (const x of [-0.08, 0.18, 0.44]) win(g, x, 0.16, 0.155, { w: 0.07, h: 0.08, trim: WOOD, glass: GLASS, glow: 0.45 });
    for (const x of [-0.5, -0.1, 0.3]) win(g, x, 0.42, 0.175, { w: 0.065, h: 0.075, trim: WOOD, glass: GLASS });
    chimney(g, anim, 0.52, 0.7, -0.16, 0.2, '#8a5340');
    box(g, 0.55, 0.03, 0.28, '#6b4a28', 0.35, 0.012, 0.28);
    for (let i = 0; i < 6; i++) tag(ball(g, 0.035, i % 2 ? '#5fa83c' : '#8fcf5a', 0.18 + (i % 3) * 0.12, 0.05, 0.22 + Math.floor(i / 3) * 0.1), { snow: 0.55 });
    box(g, 0.22, 0.04, 0.1, WOOD_LIGHT, -0.62, 0.08, 0.22);
    box(g, 0.18, 0.03, 0.08, '#efe6d2', -0.62, 0.12, 0.22);
    barrel(g, 0.72, -0.28);
    crate(g, 0.72, 0.22, 0.08);
    bush(g, -0.82, -0.3, 0.05);
  },
  // Hamn (2×1): bod med tegeltak, kaj av plank, kran och last
  harbor(g, anim) {
    const tile = '#c4553a', dock = '#8a6236';
    for (let i = 0; i < 7; i++) box(g, 1.62, 0.02, 0.07, i % 2 ? dock : '#a8713d', 0, 0.012, 0.12 + i * 0.05);
    box(g, 1.72, 0.04, 0.08, dock, 0, 0.02, 0.44);
    for (const x of [-0.78, -0.26, 0.26, 0.78]) box(g, 0.05, 0.16, 0.05, WOOD, x, -0.08, 0.46);
    box(g, 0.86, 0.05, 0.48, STONE_DARK, -0.28, 0, -0.16);
    timberStorey(g, 0.82, 0.28, 0.44, 0.05, -0.28, -0.16, PLASTER);
    box(g, 0.88, 0.03, 0.5, WOOD, -0.28, 0.33, -0.16);
    bigRoof(g, 0.86, 0.48, 0.26, 0.36, tile, PLASTER, -0.28, -0.16, { over: 0.04, end: 0.035 });
    gate(g, -0.28, 0.012, 0.065, 0.11, 0.13, WOOD);
    win(g, -0.52, 0.16, 0.065, { w: 0.07, h: 0.075, trim: WOOD, glass: GLASS });
    win(g, -0.04, 0.16, 0.065, { w: 0.07, h: 0.075, trim: WOOD, glass: GLASS });
    box(g, 0.12, 0.04, 0.12, WOOD, 0.48, 0.012, -0.18);
    box(g, 0.05, 0.52, 0.05, BEAM, 0.48, 0.02, -0.18);
    box(g, 0.38, 0.04, 0.04, BEAM, 0.52, 0.52, 0.02);
    strut(g, 0.48, 0.38, -0.18, 0.38, 0.53, 0.02, 0.028, WOOD);
    const rope = mover(g, 'rope', 0.7, 0.52, 0.18);
    box(rope, 0.008, 1, 0.008, '#3b2a17', 0, -1);
    rope.scale.y = 0.18;
    const load = mover(g, 'load', 0.7, 0.34, 0.18);
    box(load, 0.12, 0.08, 0.1, WOOD_LIGHT, 0, -0.12);
    barrel(g, 0.22, 0.22, 0.02);
    barrel(g, 0.34, 0.3, 0.02);
    crate(g, 0.55, 0.28, 0.09);
    crate(g, 0.72, 0.12, 0.08);
    sackAt(g, -0.7, 0.22, '#e3d4ae');
    cart(g, 0.72, -0.28, 0.2, '#8ac43f');
    chimney(g, anim, -0.52, 0.52, -0.28, 0.18);
  },
  // === KRONA-STAD END: MODELS ===
  // Mur av stora ljusa stenblock med breda tinnar
  wall(g, anim, mask) {
    // Utan grannar står muren rakt, annars sträcker den sig mot dem
    const m = mask || 3;
    const straight = m === 3 || m === 12;
    if (!straight) {
      box(g, 0.34, 0.065, 0.34, STONE_DARK);
      box(g, 0.29, 0.43, 0.29, STONE);
      merlons(g, 0.34, 0.34, 0.43, 0, 0, STONE_LIGHT, STONE_DARK);
      blocks(g, 0.29, 0.42, 0.29, 0.07, 0, 0, STONE, 4, 71);
    }
    SIDES.forEach(([dx, dy], i) => {
      if (m & (1 << i)) wallArm(g, dx, dy, straight ? 0 : 0.14);
    });
  },
  // Kraftigt fyrkantigt stentorn med platt krenelerad topp
  tower(g, anim, mask) {
    box(g, 0.52, 0.07, 0.52, STONE_DARK);
    box(g, 0.45, 0.1, 0.45, STONE_MID, 0, 0.06);
    box(g, 0.38, 0.68, 0.38, KEEP, 0, 0.08);
    blocks(g, 0.38, 0.5, 0.38, 0.18, 0, 0, KEEP, 14, 81);
    // Utkragad topp på konsoler
    box(g, 0.44, 0.05, 0.44, STONE_DARK, 0, 0.72);
    box(g, 0.49, 0.07, 0.49, STONE, 0, 0.76);
    merlons(g, 0.52, 0.52, 0.83, 0, 0, STONE_LIGHT, STONE_MID);
    standard(g, 0, 0.87, 0, RED, '#f6f1e2', 1.35);
    gate(g, 0, 0.16, 0.192, 0.095, 0.11, '#8d918f');
    box(g, 0.14, 0.08, 0.06, STONE_DARK, 0, 0.08, 0.235);
    banner(g, 0, 0.66, 0.196, RED);
    for (let i = 1; i < 4; i++) win(g, Math.sin(i * Math.PI / 2) * 0.192, 0.47, Math.cos(i * Math.PI / 2) * 0.192, { w: 0.028, h: 0.11, ry: i * Math.PI / 2, trim: STONE_DARK });
    torch(g, anim, -0.12, 0.2, 0.2);
    // Anslut till muren bredvid
    SIDES.forEach(([dx, dy], i) => {
      if (mask & (1 << i)) wallArm(g, dx, dy, 0.19);
    });
  },
  // Materiallager: stort brädskjul med spåntak och vidöppna portar, gård med timmer och huggen sten
  warehouse(g) {
    const board = '#b98250', shingle = '#80533a';
    // Skjulet: tre brädväggar, öppet framåt med mörkt inre
    const cx = -0.15, cz = -0.19;
    box(g, 0.54, 0.05, 0.035, STONE_DARK, cx, 0, -0.405);
    box(g, 0.52, 0.3, 0.025, board, cx, 0.012, -0.4);
    for (const s of [-1, 1]) {
      box(g, 0.05, 0.05, 0.44, STONE_DARK, cx + s * 0.255, 0, cz);
      box(g, 0.028, 0.3, 0.42, board, cx + s * 0.255, 0.012, cz);
      for (let i = 0; i < 4; i++) box(g, 0.036, 0.29, 0.016, tone(board, -0.14), cx + s * 0.255, 0.012, -0.34 + i * 0.1);
    }
    box(g, 0.48, 0.008, 0.4, '#6a5238', cx, 0.012, cz);
    box(g, 0.48, 0.28, 0.012, '#4a2e18', cx, 0.012, -0.383);
    // Grova stolpar, bärbjälke och snedsträvor kring öppningen
    for (const x of [-0.255, 0, 0.255]) box(g, x ? 0.052 : 0.038, 0.31, 0.052, WOOD, cx + x, 0, 0.02);
    box(g, 0.57, 0.045, 0.058, WOOD, cx, 0.29, 0.02);
    for (const [x, q] of [[-0.255, 1], [0, -1], [0, 1], [0.255, -1]]) strut(g, cx + x, 0.21, 0.025, cx + x + q * 0.08, 0.295, 0.025, 0.024, WOOD);
    // Lagret inne i skjulet
    for (let i = 0; i < 6; i++) box(g, 0.19, 0.024, 0.2, i % 2 ? '#e8bc78' : '#cf9d5c', cx - 0.125 + (i % 3 - 1) * 0.006, 0.02 + i * 0.028, -0.1);
    for (const [x, y] of [[0.075, 0.02], [0.175, 0.02], [0.125, 0.102]]) tag(box(g, 0.092, 0.078, 0.11, STONE_LIGHT, cx + x, y, -0.07), { snow: 0 });
    // Spåntak med gaveln framåt
    const top = bigRoof(g, 0.46, 0.54, 0.25, 0.325, shingle, '#c8955a', cx, cz, { alongZ: true, over: 0.035, end: 0.03 });
    const angle = Math.atan2(0.25, 0.27), run = 0.305, fall = 0.25 * run / 0.27;
    for (const s of [-1, 1]) for (const k of [0.36, 0.68]) {
      tag(cbox(top, 0.555, 0.016, 0.028, tone(shingle, -0.11), 0, 0.25 - fall * k + 0.052, s * run * k), { snow: 0.9 }).rotation.x = s * angle;
    }
    // Vindslucka med lastbom
    box(g, 0.11, 0.1, 0.012, WOOD, cx, 0.355, 0.04);
    box(g, 0.082, 0.082, 0.018, '#3d2512', cx, 0.364, 0.04);
    box(g, 0.026, 0.026, 0.11, WOOD, cx, 0.485, 0.08);
    box(g, 0.007, 0.09, 0.007, '#3b2a17', cx, 0.396, 0.125);
    box(g, 0.062, 0.05, 0.052, STONE_LIGHT, cx, 0.35, 0.125);
    // Timmerupplaget till höger: stockar mellan störar
    logPile(g, 0.31, 0.012, -0.22, 0.38);
    logPile(g, 0.31, 0.225, -0.22, 0.34);
    for (const z of [-0.34, -0.1]) for (const x of [0.165, 0.455]) box(g, 0.026, 0.27, 0.026, WOOD, x, 0, z);
    // Stora travar huggen sten längst fram
    const stone = (x, y, z, k, ry = 0) => {
      tag(box(g, 0.108, 0.082, 0.098, [STONE_LIGHT, STONE, STONE_MID][k % 3], x, y, z), { snow: 0.65 }).rotation.y = ry;
    };
    let k = 0;
    for (const z of [0.215, 0.325]) for (const x of [0.15, 0.265, 0.38]) stone(x, 0.012, z, k++);
    for (const x of [0.207, 0.323]) stone(x, 0.094, 0.27, k++, 0.06);
    stone(0.265, 0.176, 0.27, 0, -0.14);
    stone(0.04, 0.012, 0.37, 1, 0.45);
    stone(0.39, 0.012, 0.09, 2, -0.2);
    // Plankstapel och dragkärra framtill till vänster
    planks(g, -0.27, 0.36, 6, 0.3);
    planks(g, -0.31, 0.19, 3, 0.24, 0.08, '#d3a05e');
    cart(g, -0.07, 0.2, -1.15, '#b0b4b5');
  },
  // Matlager: spannmålsbod upplyft på svampformade stenar, valmat tegeltak, lastramp och vindspel
  granary(g) {
    const wall = '#e7c184', beam = '#6b3f1d', tile = '#bd4a30';
    const cx = -0.08, cz = -0.12;
    // Stöttestenarna håller råttorna borta
    for (const dx of [-0.235, 0, 0.235]) for (const dz of [-0.18, 0.18]) {
      cyl(g, 0.028, 0.044, 0.1, STONE_MID, cx + dx, 0.008, cz + dz, 7);
      tag(lathe(g, [[0, 0], [0.07, 0], [0.072, 0.022], [0.042, 0.044], [0, 0.048]], STONE_LIGHT, cx + dx, 0.105, cz + dz, 8), { snow: 0.6 });
    }
    box(g, 0.54, 0.04, 0.43, beam, cx, 0.15, cz);
    box(g, 0.49, 0.27, 0.38, wall, cx, 0.19, cz);
    // Tätt timmerverk
    for (const x of [-0.238, -0.12, 0.12, 0.238]) for (const s of [-1, 1]) box(g, 0.026, 0.27, 0.016, beam, cx + x, 0.19, cz + s * 0.19);
    for (const z of [-0.183, -0.065, 0.065, 0.183]) for (const s of [-1, 1]) box(g, 0.016, 0.27, 0.026, beam, cx + s * 0.245, 0.19, cz + z);
    box(g, 0.505, 0.022, 0.395, beam, cx, 0.31, cz);
    // Valmat tak av rött tegel (lutar åt alla fyra håll)
    const ring = (w, d, y) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => new THREE.Vector3(cx + sx * w / 2, y, cz + sz * d / 2));
    box(g, 0.6, 0.026, 0.49, tone(tile, -0.14), cx, 0.45, cz);
    tag(loft(g, [ring(0.62, 0.51, 0.47), ring(0.46, 0.34, 0.575)], tile), { snow: 0.92 });
    tag(loft(g, [ring(0.46, 0.34, 0.575), ring(0.22, 0.015, 0.73)], tone(tile, 0.035)), { snow: 0.92 });
    tag(box(g, 0.25, 0.03, 0.045, tone(tile, -0.11), cx, 0.72, cz), { snow: 0.9 });
    // Luftningshuv på nocken
    box(g, 0.095, 0.075, 0.085, wall, cx, 0.72, cz);
    for (const y of [0.745, 0.77]) box(g, 0.065, 0.011, 0.092, beam, cx, y, cz);
    bigRoof(g, 0.1, 0.095, 0.06, 0.795, tile, wall, cx, cz, { over: 0.022, end: 0.018, t: 0.022 });
    // Dörr och ramp
    const front = cz + 0.19;
    box(g, 0.15, 0.21, 0.016, beam, cx, 0.19, front + 0.004);
    box(g, 0.115, 0.19, 0.024, '#8a5528', cx, 0.19, front + 0.004);
    box(g, 0.007, 0.19, 0.03, '#4a2a12', cx, 0.19, front + 0.004);
    for (const y of [0.23, 0.33]) box(g, 0.1, 0.012, 0.032, IRON, cx, y, front + 0.004);
    box(g, 0.19, 0.025, 0.07, '#a8713d', cx, 0.165, front + 0.045);
    const from = front + 0.07, to = 0.4, rise = 0.17;
    const slope = Math.atan2(rise, to - from), long = Math.hypot(rise, to - from);
    cbox(g, 0.15, 0.022, long, '#b98250', cx, 0.012 + rise / 2, (from + to) / 2).rotation.x = slope;
    for (let i = 1; i < 6; i++) {
      cbox(g, 0.162, 0.012, 0.018, beam, cx, 0.027 + rise * (1 - i / 6), from + (to - from) * i / 6).rotation.x = slope;
    }
    // Stående säck med hopknuten hals
    const sack = (x, z, y = 0.01, c = '#d8bd84') => {
      lathe(g, [[0, 0], [0.04, 0], [0.052, 0.032], [0.044, 0.07], [0.015, 0.092], [0, 0.094]], c, x, y, z, 7);
      cyl(g, 0.024, 0.015, 0.024, c, x, y + 0.088, z, 6);
      cyl(g, 0.018, 0.018, 0.01, '#7a4a24', x, y + 0.084, z, 6);
    };
    // Lucka under takkupan på gaveln, med vindspel och säck i repet
    const side = cx + 0.245;
    box(g, 0.12, 0.15, 0.15, wall, side - 0.005, 0.44, cz);
    box(g, 0.016, 0.115, 0.095, beam, side + 0.055, 0.455, cz);
    box(g, 0.022, 0.095, 0.07, '#3d2512', side + 0.055, 0.465, cz);
    bigRoof(g, 0.14, 0.15, 0.09, 0.59, tile, wall, side, cz, { over: 0.025, end: 0.022, t: 0.024 });
    box(g, 0.17, 0.026, 0.026, beam, side + 0.12, 0.578, cz);
    disc(g, 0.026, 0.018, IRON, side + 0.19, 0.572, cz, 8);
    box(g, 0.007, 0.25, 0.007, '#3b2a17', side + 0.19, 0.31, cz);
    sack(side + 0.19, cz, 0.205, '#e8d6a8');
    // Säckar med mjöl och säd nedanför
    for (const [x, z, c] of [
      [0.27, -0.04], [0.37, 0.0, '#e8d6a8'], [0.29, 0.07, '#c9a96c'], [0.39, -0.11, '#c9a96c'], [0.37, -0.28], [0.28, -0.33, '#e8d6a8']
    ]) sack(x, z, 0.01, c);
    // En säck ligger tvärs över två andra
    const lying = group3(g, 0.335, 0.115, 0.025, 0.7);
    lathe(lying, [[0, 0], [0.032, 0.004], [0.042, 0.04], [0.032, 0.085], [0.012, 0.1], [0, 0.102]], '#e8d6a8', 0.05, 0, 0, 7).rotation.z = Math.PI / 2;
    // Tunnor och en brödkorg
    for (const [x, z] of [[0.28, 0.31], [0.39, 0.28], [0.35, 0.39]]) barrel(g, x, z, 0.008, 1.25);
    cyl(g, 0.07, 0.052, 0.055, '#a8713d', 0.13, 0.012, 0.33, 8);
    for (const [dx, dz, dy] of [[-0.03, -0.012, 0], [0.028, -0.02, 0], [0.004, 0.027, 0], [0, 0, 0.026]]) {
      ball(g, 0.029, dy ? '#eeb04a' : '#d58a2e', 0.13 + dx, 0.073 + dy, 0.33 + dz).scale.set(1.2, 0.75, 0.9);
    }
    cart(g, -0.31, 0.28, 1.9, '#ecd58e');
    crate(g, -0.39, 0.09, 0.085, 0.01);
    bush(g, -0.39, -0.37, 0.055);
  },
  // Kasern: stenlänga med korsvirkesvåning och flackt vakttorn, övningsgård med docka, vapenställ och måltavla
  barracks(g, anim) {
    const slate = '#59616e';
    // Längan
    const hx = 0.11, hz = -0.28;
    box(g, 0.6, 0.05, 0.31, STONE_DARK, hx, 0, hz);
    box(g, 0.57, 0.23, 0.28, STONE_MID, hx, 0, hz);
    blocks(g, 0.57, 0.22, 0.28, 0, hx, hz, STONE_MID, 8, 91);
    box(g, 0.6, 0.03, 0.31, WOOD, hx, 0.228, hz);
    timberStorey(g, 0.58, 0.15, 0.29, 0.256, hx, hz);
    bigRoof(g, 0.58, 0.29, 0.19, 0.405, slate, PLASTER, hx, hz, { over: 0.035, end: 0.03 });
    chimney(g, anim, 0.28, 0.52, -0.34, 0.15);
    gate(g, 0.05, 0.012, -0.136, 0.1, 0.12, '#e6e0d0');
    torch(g, anim, -0.045, 0.08, -0.125);
    torch(g, anim, 0.145, 0.08, -0.125);
    for (const x of [-0.05, 0.15, 0.31]) win(g, x, 0.295, -0.132, { w: 0.045, h: 0.065, trim: WOOD, glass: GLASS, glow: 0.6 });
    banner(g, 0.23, 0.36, -0.118, RED);
    banner(g, 0.39, 0.36, -0.118, RED);
    win(g, 0.397, 0.09, -0.28, { w: 0.03, h: 0.075, ry: Math.PI / 2, trim: STONE_DARK });
    // Vakttornet
    const tx = -0.29, tz = -0.27;
    squareTower(g, tx, tz, 0.26, 0.58, STONE, 93);
    win(g, tx, 0.43, tz + 0.132, { w: 0.028, h: 0.095, trim: STONE_DARK });
    win(g, tx - 0.132, 0.43, tz, { w: 0.028, h: 0.095, ry: -Math.PI / 2, trim: STONE_DARK });
    gate(g, tx, 0.012, tz + 0.134, 0.075, 0.09, '#8d918f');
    banner(g, tx, 0.37, tz + 0.14, RED);
    standard(g, tx, 0.62, tz, RED, '#f6f1e2', 1.35);
    // Vapenställ med spjut och sköldar
    const rack = group3(g, 0.31, 0.012, -0.045);
    for (const x of [-0.11, 0.11]) box(rack, 0.026, 0.17, 0.026, WOOD, x, 0, 0);
    for (const y of [0.05, 0.15]) box(rack, 0.25, 0.022, 0.022, BEAM, 0, y);
    for (let i = 0; i < 5; i++) {
      const x = -0.075 + i * 0.037;
      strut(rack, x, 0, 0.045, x, 0.27, -0.008, 0.011, '#c99a5e');
      cone(rack, 0.016, 0.05, '#dbe3ec', x, 0.265, -0.008, 4);
    }
    for (const [x, c] of [[-0.085, RED], [0.085, '#2f62b8']]) {
      disc(rack, 0.045, 0.016, c, x, 0.058, 0.055, 9);
      disc(rack, 0.014, 0.026, '#f2c14e', x, 0.058, 0.057, 7);
    }
    // Träningsdocka av halm på stolpe
    const dummy3 = group3(g, -0.2, 0.012, 0.15, 0.3);
    for (const ry of [0, Math.PI / 2]) box(dummy3, 0.15, 0.022, 0.03, WOOD).rotation.y = ry;
    box(dummy3, 0.03, 0.2, 0.03, WOOD);
    cyl(dummy3, 0.048, 0.056, 0.13, '#d9b25a', 0, 0.12, 0, 8);
    cyl(dummy3, 0.059, 0.059, 0.016, '#7a4a24', 0, 0.15, 0, 8);
    box(dummy3, 0.23, 0.024, 0.024, BEAM, 0, 0.215);
    ball(dummy3, 0.042, '#e9d6a4', 0, 0.295, 0);
    cyl(dummy3, 0.022, 0.048, 0.035, '#8d918f', 0, 0.315, 0, 8);
    disc(dummy3, 0.052, 0.018, RED, -0.115, 0.205, 0.022, 9);
    disc(dummy3, 0.017, 0.028, '#f6f1e2', -0.115, 0.205, 0.024, 7);
    strut(dummy3, 0.11, 0.22, 0.02, 0.15, 0.34, 0.02, 0.016, '#c99a5e');
    // Måltavla på trebock
    const butt = group3(g, 0.28, 0.012, 0.22, -0.18);
    for (const s of [-1, 1]) strut(butt, s * 0.095, 0, 0.02, s * 0.035, 0.22, -0.02, 0.022, WOOD);
    strut(butt, 0, 0, -0.12, 0, 0.22, -0.025, 0.022, WOOD);
    [[0.12, '#d9b25a'], [0.098, '#f6f1e2'], [0.073, RED], [0.047, '#f6f1e2'], [0.023, '#f2c14e']].forEach(([r, c], i) => {
      disc(butt, r, 0.036 + i * 0.006, c, 0, 0.165, 0.005, 12);
    });
    for (const [x, y] of [[0.018, 0.185], [-0.045, 0.14], [0.05, 0.12]]) {
      strut(butt, x, y, 0.02, x * 1.15, y + 0.012, 0.11, 0.007, '#5a3418');
      box(butt, 0.022, 0.022, 0.022, '#f6f1e2', x * 1.15, y + 0.001, 0.11);
    }
    // Höbal, tunna och staket med öppning framåt
    box(g, 0.11, 0.07, 0.085, '#d9b25a', 0.01, 0.012, 0.32).rotation.y = 0.5;
    barrel(g, -0.39, -0.04, 0.012);
    crate(g, -0.38, 0.06, 0.07, 0.012);
    fence(g, -0.45, -0.1, -0.45, 0.45);
    fence(g, 0.45, -0.1, 0.45, 0.45);
    fence(g, -0.45, 0.45, -0.13, 0.45);
    fence(g, 0.13, 0.45, 0.45, 0.45);
    g.scale.set(1.95, 1.45, 1.95);
  },
  // Skattkammare: tjockt stenvalv med skiffertak, järnbeslagen port och gallerfönster, räknebord med rutig duk och kistor med mynt
  treasury(g, anim) {
    const slate = '#465a70', gold = '#ffc928', goldDark = '#c98a12', oak = '#7a4a24';
    // Guldet snöar inte över och glimmar svagt så att det syns uppifrån
    const gilt = m => tag(m, { snow: 0, glow: 0.22 });
    for (const [x, z] of [[-0.08, 0.13], [0.07, 0.17], [-0.02, 0.27], [0.05, 0.38], [-0.07, 0.4]]) box(g, 0.12, 0.007, 0.085, '#d8d4c6', x, 0.01, z);
    // Valvet: hög sockel, tjocka murar och strävpelare i hörnen
    const cz = -0.2, front = 0.01;
    box(g, 0.62, 0.075, 0.46, STONE_DARK, 0, 0, cz);
    box(g, 0.56, 0.33, 0.42, STONE, 0, 0.05, cz);
    blocks(g, 0.56, 0.3, 0.42, 0.075, 0, cz, STONE, 14, 117);
    for (const sx of [-1, 1]) for (const z of [-0.375, -0.025]) {
      box(g, 0.095, 0.22, 0.095, STONE_MID, sx * 0.28, 0, z);
      tag(box(g, 0.11, 0.025, 0.11, STONE_LIGHT, sx * 0.28, 0.22, z), { snow: 0.85 });
      box(g, 0.06, 0.13, 0.06, STONE_MID, sx * 0.28, 0.245, z);
    }
    box(g, 0.6, 0.032, 0.455, STONE_LIGHT, 0, 0.36, cz);
    // Skiffertak med gaveln framåt, stenskoning längs gavelkanterna
    const eave = 0.39, rise = 0.27;
    bigRoof(g, 0.42, 0.56, rise, eave, slate, STONE_LIGHT, 0, cz, { alongZ: true, over: 0.045, end: 0.02, t: 0.045 });
    for (const z of [front + 0.025, -0.41 - 0.025]) {
      for (const s of [-1, 1]) tag(strut(g, s * 0.32, eave + 0.012, z, 0, eave + rise + 0.055, z, 0.042, STONE_LIGHT), { snow: 0.7 });
      for (const s of [-1, 1]) tag(box(g, 0.072, 0.055, 0.058, STONE, s * 0.315, eave - 0.025, z), { snow: 0.85 });
    }
    // Förgyllt mynt på nockspetsen
    box(g, 0.05, 0.05, 0.05, STONE, 0, eave + rise + 0.05, front + 0.025);
    gilt(disc(g, 0.04, 0.018, gold, 0, eave + rise + 0.135, front + 0.025, 12));
    // Stort mynt med kors på gaveln
    disc(g, 0.089, 0.022, IRON, 0, 0.485, front + 0.006, 14);
    gilt(disc(g, 0.077, 0.036, gold, 0, 0.485, front + 0.006, 14));
    disc(g, 0.052, 0.044, goldDark, 0, 0.485, front + 0.006, 14);
    gilt(box(g, 0.018, 0.088, 0.05, gold, 0, 0.441, front + 0.006));
    gilt(box(g, 0.088, 0.018, 0.05, gold, 0, 0.476, front + 0.006));
    // Järnbeslagen port i djup stenomfattning
    box(g, 0.19, 0.2, 0.035, STONE_LIGHT, 0, 0.012, front);
    disc(g, 0.095, 0.035, STONE_LIGHT, 0, 0.212, front, 12);
    box(g, 0.13, 0.2, 0.05, '#5a3418', 0, 0.012, front);
    disc(g, 0.065, 0.05, '#5a3418', 0, 0.212, front, 12);
    for (const y of [0.05, 0.12, 0.19]) {
      box(g, 0.132, 0.022, 0.06, IRON, 0, y, front);
      for (const x of [-0.045, 0.045]) box(g, 0.012, 0.012, 0.068, '#8f959e', x, y + 0.005, front);
    }
    gilt(box(g, 0.026, 0.034, 0.066, gold, 0.025, 0.145, front));
    box(g, 0.2, 0.025, 0.05, STONE_DARK, 0, 0.008, front + 0.04);
    // Små gallerfönster
    const barred = (x, y, z, ry) => {
      const w = group3(g, x, y, z, ry);
      box(w, 0.105, 0.115, 0.016, STONE_LIGHT, 0, -0.015);
      box(w, 0.075, 0.085, 0.024, '#1f2029');
      for (const bx of [-0.022, 0, 0.022]) box(w, 0.009, 0.092, 0.036, IRON, bx, -0.003);
      box(w, 0.084, 0.01, 0.038, IRON, 0, 0.038);
    };
    for (const s of [-1, 1]) {
      barred(s * 0.17, 0.17, front, 0);
      barred(s * 0.28, 0.19, cz, s * Math.PI / 2);
    }
    barred(0, 0.19, -0.41, Math.PI);
    torch(g, anim, -0.108, 0.13, front + 0.04);
    // Myntstapel
    const coins = (p, x, y, z, h, r = 0.022) => {
      gilt(cyl(p, r, r, h, gold, x, y, z, 8));
      for (let k = 0.018; k < h - 0.006; k += 0.022) cyl(p, r * 1.04, r * 1.04, 0.005, goldDark, x, y + k, z, 8);
    };
    // Skattmasens räknebord med rutig duk
    const table = group3(g, -0.24, 0.012, 0.24, 0.12);
    for (const x of [-0.12, 0.12]) for (const z of [-0.065, 0.065]) box(table, 0.028, 0.1, 0.028, WOOD, x, 0, z);
    box(table, 0.32, 0.025, 0.2, oak, 0, 0.095);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
      tag(box(table, 0.048, 0.008, 0.044, (i + k) % 2 ? '#f4eeda' : '#2e7d4f', -0.12 + i * 0.048, 0.119, -0.066 + k * 0.044), { snow: 0.1 });
    }
    for (const [x, z, h] of [[-0.095, -0.035, 0.085], [-0.045, -0.05, 0.06], [-0.05, 0.002, 0.038], [0.005, -0.035, 0.105], [-0.1, 0.035, 0.022]]) coins(table, x, 0.126, z, h);
    // Räkenskapsbok och bläckhorn
    box(table, 0.085, 0.016, 0.07, '#8a2f24', 0.085, 0.126, 0.025).rotation.y = -0.25;
    box(table, 0.074, 0.008, 0.06, '#f8f1dc', 0.085, 0.14, 0.025).rotation.y = -0.25;
    cyl(table, 0.012, 0.015, 0.024, IRON, 0.105, 0.126, -0.05, 7);
    strut(table, 0.105, 0.14, -0.05, 0.13, 0.21, -0.062, 0.008, '#f8f1dc');
    // Pall bakom bordet
    box(g, 0.09, 0.055, 0.065, BEAM, -0.27, 0.012, 0.095);
    // Järnbeslagen kista; öppen kista visar guldet
    const chest = (x, z, ry, open, s = 1) => {
      const c = group3(g, x, 0.012, z, ry);
      c.scale.setScalar(s);
      box(c, 0.17, 0.085, 0.115, oak);
      for (const bx of [-0.062, 0.062]) box(c, 0.022, 0.09, 0.123, IRON, bx);
      if (open) {
        const lid = group3(c, 0, 0.085, -0.057);
        lid.rotation.x = 1.25;
        box(lid, 0.17, 0.028, 0.115, oak, 0, -0.014, -0.057);
        for (const bx of [-0.062, 0.062]) box(lid, 0.022, 0.036, 0.121, IRON, bx, -0.018, -0.057);
        gilt(box(c, 0.145, 0.014, 0.092, gold, 0, 0.082));
        for (const [dx, dz, r] of [[-0.035, 0.005, 0.034], [0.03, -0.008, 0.038], [0.002, 0.02, 0.028], [0.052, 0.022, 0.022], [-0.052, -0.022, 0.024]]) {
          gilt(ball(c, r, gold, dx, 0.095, dz)).scale.y = 0.75;
        }
      } else {
        box(c, 0.176, 0.025, 0.12, '#8a5528', 0, 0.083);
        tag(box(c, 0.164, 0.022, 0.085, oak, 0, 0.108), { snow: 0.85 });
        for (const bx of [-0.062, 0.062]) box(c, 0.024, 0.052, 0.125, IRON, bx, 0.082);
        gilt(box(c, 0.028, 0.034, 0.012, gold, 0, 0.062, 0.061));
      }
    };
    chest(0.16, 0.25, -0.22, true, 1.12);
    chest(0.36, 0.08, -Math.PI / 2 + 0.1, false);
    // Penningpåsar
    const purse = (x, z, s = 1, y = 0.012) => {
      const p = group3(g, x, y, z);
      p.scale.setScalar(s);
      lathe(p, [[0, 0], [0.038, 0], [0.052, 0.03], [0.042, 0.066], [0.014, 0.087], [0, 0.089]], '#c9a464', 0, 0, 0, 7);
      cyl(p, 0.025, 0.014, 0.025, '#c9a464', 0, 0.084, 0, 6);
      cyl(p, 0.018, 0.018, 0.01, RED, 0, 0.08, 0, 6);
      gilt(disc(p, 0.019, 0.012, gold, 0, 0.038, 0.048, 8));
    };
    purse(0.38, 0.22, 1.05);
    purse(0.345, -0.045, 0.9);
    purse(0.08, 0.36, 0.95);
    purse(-0.39, 0.09, 1.1);
    // Utspillda mynt och staplar på marken
    coins(g, 0.15, 0.012, 0.39, 0.03);
    coins(g, 0.2, 0.012, 0.405, 0.014);
    for (const [x, z] of [[0.27, 0.38], [0.115, 0.42], [0.3, 0.33], [0.23, 0.44]]) gilt(cyl(g, 0.019, 0.019, 0.007, gold, x, 0.012, z, 8));
    // Svängande skylt med mynt
    box(g, 0.028, 0.4, 0.028, WOOD, 0.445, 0, 0.35);
    box(g, 0.16, 0.018, 0.018, WOOD, 0.385, 0.37, 0.35);
    const sign = mover(g, 'swing', 0.36, 0.37, 0.35);
    for (const s of [-0.03, 0.03]) box(sign, 0.006, 0.04, 0.006, IRON, s, -0.04);
    disc(sign, 0.068, 0.016, IRON, 0, -0.1, 0, 14);
    gilt(disc(sign, 0.058, 0.028, gold, 0, -0.1, 0, 14));
    disc(sign, 0.04, 0.034, goldDark, 0, -0.1, 0, 14);
    gilt(box(sign, 0.014, 0.066, 0.04, gold, 0, -0.133));
    gilt(box(sign, 0.066, 0.014, 0.04, gold, 0, -0.107));
    // Pollare i sten vid framkanten
    for (const x of [-0.43, -0.19]) {
      box(g, 0.042, 0.075, 0.042, STONE_MID, x, 0.012, 0.43);
      tag(ball(g, 0.026, STONE_LIGHT, x, 0.1, 0.43), { snow: 0.7 });
    }
    g.scale.set(1.95, 1.45, 1.95);
  },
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
    gate(g, -0.17, 0.035, -0.074, 0.085, 0.1, WOOD);
    win(g, 0.02, 0.1, -0.072, { w: 0.055, h: 0.055, glass: GLASS, glow: 0.5 });
    // Roddbåten är samma skrov som långskeppets, fast litet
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
  // Rökbod (1×1): mörk brädbod med brant spåntak, rök ur nockluckan, torkställning med fisk och kött
  smokehouse(g, anim) {
    const board = '#6e4a2c', batten = '#4a2e18', shingle = '#6f6254', soot = '#2c2018';
    const cx = 0, cz = -0.14, w = 0.44, d = 0.36;
    // Stenfot, bräder med läkt och sotig dörr
    box(g, w + 0.04, 0.045, d + 0.04, STONE_DARK, cx, 0.008, cz);
    box(g, w, 0.28, d, board, cx, 0.045, cz);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(g, 0.016, 0.28, 0.012, batten, cx - w / 2 + 0.04 + i * (w - 0.08) / 5, 0.045, cz + s * (d / 2 + 0.003));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(g, 0.012, 0.28, 0.016, batten, cx + s * (w / 2 + 0.003), 0.045, cz - d / 2 + 0.05 + i * (d - 0.1) / 4);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.03, 0.3, 0.03, WOOD, cx + sx * (w / 2 - 0.004), 0.04, cz + sz * (d / 2 - 0.004));
    const front = cz + d / 2;
    box(g, 0.13, 0.17, 0.014, soot, cx, 0.05, front + 0.004);
    box(g, 0.1, 0.15, 0.022, '#3d2813', cx, 0.05, front + 0.006);
    box(g, 0.007, 0.15, 0.028, soot, cx, 0.05, front + 0.006);
    for (const y of [0.1, 0.17]) box(g, 0.09, 0.012, 0.03, IRON, cx, y, front + 0.006);
    box(g, 0.16, 0.04, 0.04, soot, cx, 0.22, front + 0.004);
    win(g, cx + 0.15, 0.2, front + 0.006, { w: 0.04, h: 0.045, trim: WOOD, glass: '#1d1610' });
    // Brant spåntak med rökhuv på nocken
    const top = bigRoof(g, w + 0.02, d + 0.02, 0.27, 0.325, shingle, board, cx, cz, { over: 0.045, end: 0.035 });
    for (const s of [-1, 1]) for (const k of [0.36, 0.7]) {
      const run = (d / 2 + 0.055), fall = 0.27 * run / (d / 2 + 0.01), a = Math.atan2(0.27, d / 2 + 0.01);
      tag(cbox(top, w + 0.07, 0.014, 0.024, tone(shingle, -0.06), 0, 0.27 - fall * k + 0.045, s * run * k), { snow: 0.9 }).rotation.x = s * a;
    }
    box(g, 0.13, 0.065, 0.12, WOOD, cx, 0.575, cz);
    for (let i = 0; i < 3; i++) box(g, 0.1, 0.012, 0.126, soot, cx, 0.585 + i * 0.019, cz);
    bigRoof(g, 0.17, 0.15, 0.05, 0.64, shingle, board, cx, cz, { over: 0.025, end: 0.02, t: 0.024 });
    anim.smoke.push({ x: cx, y: 0.72, z: cz, size: 1.2 });
    // Torkställning med fisk och kött, glöd under
    dryRack(g, 0.08, 0.42, 0.28, 0.36, WOOD, true);
    for (let i = 0; i < 6; i++) hangFish(g, 0.1 + i * 0.056, 0.355, 0.28 + (i % 2) * 0.012, 0.075 + (i % 3) * 0.012, i % 2 ? '#b7c1c6' : '#9fb0b8');
    for (let i = 0; i < 4; i++) hangFish(g, 0.12 + i * 0.09, 0.2, 0.28, 0.06, i % 2 ? '#c9b48a' : '#b9a272');
    hangHam(g, 0.2, 0.355, 0.296, 0.85);
    hangHam(g, 0.34, 0.355, 0.264, 0.8, '#8f3d32');
    for (const [dx, dz] of [[-0.05, 0], [0.05, 0.01], [0, 0.05], [0, -0.045]]) ball(g, 0.022, STONE_DARK, 0.25 + dx, 0.025, 0.28 + dz);
    cyl(g, 0.04, 0.04, 0.008, '#2a1c14', 0.25, 0.012, 0.28, 7);
    tag(cone(g, 0.022, 0.04, '#ff8a22', 0.25, 0.018, 0.28, 5), { glow: 1.2 });
    anim.flames.push({ x: 0.25, y: 0.045, z: 0.28, size: 0.5 });
    anim.smoke.push({ x: 0.25, y: 0.1, z: 0.28, size: 0.55 });
    // Tunnor, vedtrave och lite saltat
    barrel(g, -0.38, 0.28, 0.012, 1.1);
    barrel(g, -0.28, 0.36, 0.012, 1.0);
    logPile(g, -0.36, 0.012, -0.1, 0.3);
    sackAt(g, 0.4, -0.02, '#f1ede2', 0.012);
    crate(g, 0.38, 0.4, 0.075, 0.012, 0.2);
    bush(g, -0.4, -0.4, 0.05);
  },
  // Saltkällare (2×2): stenvalv med trappa ner, rökhus med skorsten, saltkar, tunnor och torkställning
  saltcellar(g, anim) {
    const tile = '#b9553a', shingle = '#6f6254', board = '#6e4a2c', batten = '#4a2e18', soot = '#2c2018';
    // Stenhallen med lågt tegelvalv och valvbågar av huggen sten
    const hx = -0.41, hz = -0.46;
    box(g, 1.06, 0.04, 0.6, STONE_DARK, hx, 0, hz);
    box(g, 1.02, 0.2, 0.56, STONE, hx, 0.04, hz);
    blocks(g, 1.02, 0.18, 0.56, 0.05, hx, hz, STONE, 20, 201);
    tag(halfVault(g, 0.28, 1.02, tile, hx, 0.24, hz, 0.72), { snow: 0.9 });
    for (let i = 0; i < 5; i++) tag(halfVault(g, 0.292, 0.035, STONE_LIGHT, -0.85 + i * 0.22, 0.24, hz, 0.74), { snow: 0.85 });
    tag(halfVault(g, 0.28, 0.03, STONE_LIGHT, -0.915, 0.24, hz, 0.72), { snow: 0.85 });
    for (const x of [-0.88, -0.3, -0.1]) {
      box(g, 0.07, 0.22, 0.06, STONE_MID, x, 0, -0.155);
      tag(box(g, 0.085, 0.02, 0.075, STONE_LIGHT, x, 0.22, -0.152), { snow: 0.85 });
    }
    for (const x of [-0.72, -0.22]) {
      box(g, 0.055, 0.09, 0.055, STONE_MID, x, 0.4, hz + 0.05);
      tag(box(g, 0.075, 0.02, 0.075, STONE_LIGHT, x, 0.49, hz + 0.05), { snow: 0.85 });
    }
    // Källardörr och trappa ner i en stenfattad schakt
    gate(g, -0.5, 0.012, -0.186, 0.15, 0.14, STONE_LIGHT);
    box(g, 0.24, 0.004, 0.27, '#1d1812', -0.5, 0.012, -0.05);
    const stepTop = [0.07, 0.056, 0.042, 0.03, 0.02];
    stepTop.forEach((top, i) => box(g, 0.2, top - 0.012, 0.05, i % 2 ? WOOD : WOOD_LIGHT, -0.5, 0.012, 0.045 - i * 0.05));
    for (const x of [-0.65, -0.35]) {
      box(g, 0.04, 0.09, 0.28, STONE_MID, x, 0, -0.04);
      tag(box(g, 0.052, 0.014, 0.292, STONE_LIGHT, x, 0.09, -0.04), { snow: 0.85 });
    }
    torch(g, anim, -0.72, 0.012, 0.03);
    // Rökhuset: mörka bräder, brant spåntak, rökhuv och skorsten
    const sx = 0.4, sw = 0.5, sd = 0.56;
    box(g, sw + 0.04, 0.04, sd + 0.04, STONE_DARK, sx, 0, hz);
    box(g, sw, 0.3, sd, board, sx, 0.04, hz);
    for (let i = 0; i < 7; i++) box(g, 0.016, 0.3, 0.012, batten, sx - sw / 2 + 0.04 + i * (sw - 0.08) / 6, 0.04, hz + sd / 2 + 0.003);
    for (let i = 0; i < 8; i++) box(g, 0.012, 0.3, 0.016, batten, sx + sw / 2 + 0.003, 0.04, hz - sd / 2 + 0.04 + i * (sd - 0.08) / 7);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.032, 0.32, 0.032, WOOD, sx + a * (sw / 2 - 0.004), 0.04, hz + b * (sd / 2 - 0.004));
    const sf = hz + sd / 2;
    box(g, 0.16, 0.21, 0.014, soot, sx, 0.04, sf + 0.004);
    box(g, 0.13, 0.19, 0.022, '#3d2813', sx, 0.04, sf + 0.006);
    box(g, 0.008, 0.19, 0.028, soot, sx, 0.04, sf + 0.006);
    for (const y of [0.1, 0.18]) box(g, 0.12, 0.012, 0.03, IRON, sx, y, sf + 0.006);
    const roofTop = bigRoof(g, sd, sw + 0.04, 0.3, 0.34, shingle, board, sx, hz, { alongZ: true, over: 0.045, end: 0.035 });
    const half = sw / 2 + 0.02, run = half + 0.045, fall = 0.3 * run / half, ang = Math.atan2(0.3, half);
    for (const s of [-1, 1]) for (const k of [0.34, 0.68]) {
      tag(cbox(roofTop, sd + 0.075, 0.014, 0.026, tone(shingle, -0.07), 0, 0.3 - fall * k + 0.045, s * run * k), { snow: 0.9 }).rotation.x = s * ang;
    }
    box(g, 0.12, 0.07, 0.13, WOOD, sx, 0.62, hz + 0.02);
    for (let i = 0; i < 3; i++) box(g, 0.134, 0.012, 0.1, soot, sx, 0.632 + i * 0.019, hz + 0.02);
    bigRoof(g, 0.16, 0.15, 0.05, 0.69, shingle, board, sx, hz + 0.02, { alongZ: true, over: 0.025, end: 0.02, t: 0.024 });
    anim.smoke.push({ x: sx, y: 0.78, z: hz + 0.02, size: 1.3 });
    chimney(g, anim, 0.58, 0.3, hz - 0.14, 0.46, STONE_MID);
    banner(g, 0.56, 0.3, sf + 0.012, '#2f62b8', '#f6f1e2');
    // Vedtrave vid rökhuset
    logPile(g, 0.8, 0.012, hz - 0.02, 0.42);
    logPile(g, 0.8, 0.22, hz - 0.02, 0.38);
    for (const z of [hz - 0.2, hz + 0.18]) for (const x of [0.675, 0.925]) box(g, 0.024, 0.28, 0.024, WOOD, x, 0.012, z);
    // Saltkar med salt och saltad fisk på rad, och ett arbetsbord
    [1, 0, 1, 2].forEach((kind, i) => saltVat(g, -0.82 + i * 0.2, 0.3, kind, 0.012));
    for (const x of [-0.8, -0.2]) for (const z of [0.46, 0.58]) box(g, 0.022, 0.09, 0.022, WOOD, x, 0.012, z);
    box(g, 0.7, 0.025, 0.16, WOOD_LIGHT, -0.5, 0.1, 0.52);
    for (let i = 0; i < 5; i++) {
      const f = ball(g, 0.03, i % 2 ? '#9fb0b8' : '#b9c4c9', -0.74 + i * 0.1, 0.139, 0.52 + (i % 2 ? 0.02 : -0.02));
      f.scale.set(1.7, 0.45, 0.7);
      f.rotation.y = i * 0.5;
    }
    cyl(g, 0.045, 0.036, 0.04, '#f2efe6', -0.26, 0.125, 0.52, 8);
    // Tunnor i hög, saltsäckar och saltbinge
    for (const x of [-0.82, -0.68, -0.54]) barrel(g, x, 0.74, 0.012, 1.3);
    for (const x of [-0.75, -0.61]) barrel(g, x, 0.74, 0.15, 1.3);
    for (const [x, z] of [[-0.3, 0.74], [-0.2, 0.8], [-0.26, 0.88], [-0.38, 0.84]]) sackAt(g, x, z, '#f3f0e6', 0.012);
    tag(cone(g, 0.12, 0.1, '#fbfaf5', -0.02, 0.012, 0.78, 8), { snow: 0 });
    box(g, 0.012, 0.11, 0.012, WOOD, 0.07, 0.012, 0.8);
    // Torkställning med fisk och kött över en rökeld
    dryRack(g, 0.28, 0.82, 0.3, 0.42, WOOD, true);
    for (let i = 0; i < 9; i++) hangFish(g, 0.31 + i * 0.058, 0.41, 0.3 + (i % 2) * 0.014, 0.08 + (i % 3) * 0.012, i % 2 ? '#b7c1c6' : '#9fb0b8');
    for (let i = 0; i < 5; i++) hangHam(g, 0.34 + i * 0.1, 0.23, 0.3, 0.8, i % 2 ? '#8f3d32' : '#a4483a');
    for (const [dx, dz] of [[-0.06, 0], [0.06, 0.01], [0, 0.06], [0, -0.055]]) ball(g, 0.026, STONE_DARK, 0.55 + dx, 0.028, 0.3 + dz);
    cyl(g, 0.05, 0.05, 0.008, '#2a1c14', 0.55, 0.012, 0.3, 7);
    tag(cone(g, 0.026, 0.05, '#ff8a22', 0.55, 0.02, 0.3, 5), { glow: 1.2 });
    anim.flames.push({ x: 0.55, y: 0.05, z: 0.3, size: 0.6 });
    anim.smoke.push({ x: 0.55, y: 0.12, z: 0.3, size: 0.6 });
    // Korgar med äpplen, kärra och lådor
    basket(g, 0.3, 0.62, 0.012);
    basket(g, 0.44, 0.7, 0.012);
    basket(g, 0.58, 0.62, 0.012, '#8ac43f');
    basket(g, 0.37, 0.8, 0.012, '#d33a2c', 4);
    cart(g, 0.72, 0.76, 2.6, '#d33a2c');
    crate(g, 0.86, 0.46, 0.09, 0.012, 0.2);
    crate(g, 0.86, 0.46, 0.07, 0.1, 0.7);
    fence(g, 0.92, 0.38, 0.92, 0.92);
    bush(g, -0.86, 0.86, 0.05);
    bush(g, 0.86, 0.86, 0.055);
    bush(g, 0.15, 0.86, 0.045);
  },
  // Stort materiallager (2×2): långt brädskjul, stenlager, kran, timmer, huggen sten och plankor
  bigwarehouse(g, anim) {
    const board = '#b98250', shingle = '#80533a', slate = '#59616e';
    // Brädskjulet: tre väggar, öppet framåt med mörkt inre
    const cx = -0.46, cz = -0.55, w = 0.92, d = 0.66;
    box(g, w + 0.04, 0.045, d + 0.04, STONE_DARK, cx, 0, cz);
    box(g, w, 0.32, 0.03, board, cx, 0.012, cz - d / 2 + 0.015);
    box(g, w - 0.04, 0.3, 0.012, '#4a2e18', cx, 0.012, cz - d / 2 + 0.036);
    for (const s of [-1, 1]) {
      box(g, 0.03, 0.32, d - 0.04, board, cx + s * (w / 2 - 0.015), 0.012, cz);
      for (let i = 0; i < 6; i++) box(g, 0.036, 0.31, 0.016, tone(board, -0.14), cx + s * (w / 2 - 0.015), 0.012, cz - d / 2 + 0.07 + i * 0.1);
    }
    for (let i = 0; i < 9; i++) box(g, 0.036, 0.31, 0.016, tone(board, -0.14), cx - w / 2 + 0.1 + i * 0.1, 0.012, cz - d / 2 - 0.004);
    box(g, w - 0.04, 0.008, d - 0.06, '#6a5238', cx, 0.012, cz);
    // Grova stolpar, bärbjälke och snedsträvor kring öppningen
    const front = cz + d / 2;
    for (let i = 0; i < 6; i++) box(g, 0.05, 0.37, 0.05, WOOD, cx - w / 2 + 0.03 + i * (w - 0.06) / 5, 0, front + 0.01);
    box(g, w + 0.06, 0.045, 0.06, WOOD, cx, 0.33, front + 0.01);
    for (let i = 0; i < 5; i++) {
      const x = cx - w / 2 + 0.03 + i * (w - 0.06) / 5;
      strut(g, x + 0.02, 0.24, front + 0.012, x + 0.1, 0.33, front + 0.012, 0.022, WOOD);
    }
    // Lagret inne i skjulet: plankor, säckar, tunnor och sten
    planks(g, -0.78, -0.45, 6, 0.3, 0.05);
    planks(g, -0.78, -0.62, 5, 0.3, -0.04, '#d3a05e');
    planks(g, -0.5, -0.42, 7, 0.3, 0.02, '#cf9d5c');
    for (let i = 0; i < 6; i++) box(g, 0.2, 0.024, 0.18, i % 2 ? '#e8bc78' : '#cf9d5c', -0.22, 0.02 + i * 0.028, -0.62);
    for (const [x, z] of [[-0.12, -0.4], [-0.02, -0.46], [-0.08, -0.55], [-0.3, -0.36]]) sackAt(g, x, z, '#d8bd84', 0.012);
    for (const [x, y] of [[-0.64, 0.02], [-0.52, 0.02], [-0.58, 0.102]]) tag(box(g, 0.1, 0.08, 0.1, STONE_LIGHT, x, y, -0.78), { snow: 0 });
    // Spåntaket med två lastluckor och lastbom
    const top = bigRoof(g, w + 0.04, d + 0.04, 0.3, 0.37, shingle, '#c8955a', cx, cz, { over: 0.04, end: 0.035 });
    const half = (d + 0.04) / 2, run = half + 0.04, fall = 0.3 * run / half, ang = Math.atan2(0.3, half);
    for (const s of [-1, 1]) for (const k of [0.34, 0.68]) {
      tag(cbox(top, w + 0.11, 0.016, 0.028, tone(shingle, -0.11), 0, 0.3 - fall * k + 0.052, s * run * k), { snow: 0.9 }).rotation.x = s * ang;
    }
    for (const hx of [-0.74, -0.18]) {
      const dz = cz + 0.2;
      box(g, 0.15, 0.14, 0.2, board, hx, 0.47, dz - 0.1);
      box(g, 0.1, 0.11, 0.014, '#3d2512', hx, 0.485, dz + 0.004);
      bigRoof(g, 0.2, 0.17, 0.07, 0.61, shingle, board, hx, dz - 0.1, { alongZ: true, over: 0.02, end: 0.03, t: 0.022 });
      box(g, 0.024, 0.024, 0.14, WOOD, hx, 0.635, dz + 0.0);
      box(g, 0.006, 0.1, 0.006, '#3b2a17', hx, 0.53, dz + 0.065);
      tag(box(g, 0.056, 0.045, 0.05, STONE_LIGHT, hx, 0.49, dz + 0.065), { snow: 0 });
    }
    box(g, 0.14, 0.06, 0.1, WOOD, cx + 0.2, 0.64, cz);
    for (let i = 0; i < 2; i++) box(g, 0.16, 0.012, 0.11, '#3d2512', cx + 0.2, 0.66 + i * 0.022, cz);
    bigRoof(g, 0.16, 0.12, 0.04, 0.7, shingle, board, cx + 0.2, cz, { over: 0.02, end: 0.02, t: 0.02 });
    // Stenlagret: huggna väggar, skiffertak, stor port och lastlucka i gaveln
    const sx = 0.5, sz = -0.6, sw = 0.74, sd = 0.58;
    box(g, sw + 0.04, 0.045, sd + 0.04, STONE_DARK, sx, 0, sz);
    box(g, sw, 0.36, sd, '#d5d0c4', sx, 0.04, sz);
    blocks(g, sw, 0.34, sd, 0.05, sx, sz, '#d5d0c4', 22, 313);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      box(g, 0.06, 0.38, 0.06, STONE_MID, sx + a * (sw / 2 - 0.005), 0.012, sz + b * (sd / 2 - 0.005));
    }
    bigRoof(g, sd + 0.02, sw + 0.04, 0.3, 0.4, slate, STONE_LIGHT, sx, sz, { alongZ: true, over: 0.05, end: 0.045 });
    const sf = sz + sd / 2;
    gate(g, sx, 0.04, sf + 0.004, 0.2, 0.23, STONE_LIGHT);
    box(g, 0.24, 0.025, 0.06, STONE_MID, sx, 0.012, sf + 0.045);
    box(g, 0.13, 0.12, 0.014, '#3d2512', sx, 0.45, sf + 0.004);
    box(g, 0.14, 0.012, 0.03, WOOD, sx, 0.57, sf + 0.006);
    box(g, 0.026, 0.026, 0.15, WOOD, sx, 0.575, sf + 0.07);
    box(g, 0.006, 0.12, 0.006, '#3b2a17', sx, 0.455, sf + 0.14);
    box(g, 0.05, 0.04, 0.045, '#e8d6a8', sx, 0.415, sf + 0.14);
    for (const x of [-0.22, 0.22]) win(g, sx + x, 0.2, sf + 0.004, { w: 0.03, h: 0.1, trim: STONE_DARK });
    for (const s of [-1, 1]) for (const z of [-0.18, 0.18]) win(g, sx + s * (sw / 2 + 0.004), 0.2, sz + z, { w: 0.03, h: 0.1, ry: s * Math.PI / 2, trim: STONE_DARK });
    // Timmerupplag med stockar mellan störar
    logPile(g, -0.8, 0.012, 0.22, 0.46);
    logPile(g, -0.8, 0.225, 0.22, 0.42);
    logPile(g, -0.54, 0.012, 0.22, 0.46);
    logPile(g, -0.54, 0.225, 0.22, 0.42);
    for (const z of [0.0, 0.44]) for (const x of [-0.94, -0.67, -0.4]) box(g, 0.028, 0.3, 0.028, WOOD, x, 0.012, z);
    // Stora travar huggen sten och ett block på bockar
    const stone = (x, y, z, k, ry = 0) => {
      tag(box(g, 0.108, 0.082, 0.098, [STONE_LIGHT, STONE, STONE_MID][k % 3], x, y, z), { snow: 0.65 }).rotation.y = ry;
    };
    let k = 0;
    for (const z of [0.1, 0.22, 0.34]) for (const x of [0.6, 0.72, 0.84]) stone(x, 0.012, z, k++);
    for (const z of [0.16, 0.28]) for (const x of [0.66, 0.78]) stone(x, 0.094, z, k++, 0.05);
    stone(0.72, 0.176, 0.22, 0, -0.1);
    stone(0.9, 0.012, 0.5, 1, 0.4);
    stone(0.58, 0.012, 0.5, 2, -0.3);
    // Kranen: stolpe på stensockel, lastbom med motvikt, linor och ett hängande block
    const kx = 0.1, kz = 0.34;
    box(g, 0.2, 0.05, 0.2, STONE_DARK, kx, 0.012, kz);
    box(g, 0.14, 0.03, 0.14, STONE_MID, kx, 0.062, kz);
    box(g, 0.06, 0.66, 0.06, WOOD, kx, 0.09, kz);
    for (const s of [-1, 1]) strut(g, kx + s * 0.1, 0.07, kz, kx, 0.4, kz, 0.026, WOOD);
    for (const s of [-1, 1]) strut(g, kx, 0.07, kz + s * 0.1, kx, 0.4, kz, 0.026, WOOD);
    box(g, 0.09, 0.03, 0.09, IRON, kx, 0.75, kz);
    strut(g, kx - 0.04, 0.8, kz, kx + 0.5, 0.79, kz, 0.034, WOOD);
    strut(g, kx - 0.2, 0.775, kz, kx, 0.8, kz, 0.034, WOOD);
    strut(g, kx + 0.04, 0.73, kz, kx + 0.42, 0.78, kz, 0.02, BEAM);
    tag(box(g, 0.075, 0.05, 0.06, STONE_DARK, kx - 0.2, 0.73, kz), { snow: 0.5 });
    box(g, 0.006, 0.34, 0.006, '#3b2a17', kx + 0.48, 0.45, kz);
    box(g, 0.024, 0.022, 0.024, IRON, kx + 0.48, 0.43, kz);
    tag(box(g, 0.1, 0.075, 0.09, STONE_LIGHT, kx + 0.48, 0.355, kz), { snow: 0 });
    disc(g, 0.018, 0.014, IRON, kx + 0.48, 0.795, kz + 0.025, 8);
    // Plankstaplar, kärror, tunnor och lådor
    planks(g, -0.2, 0.2, 6, 0.3, 0.08);
    planks(g, -0.2, 0.42, 3, 0.24, -0.1, '#d3a05e');
    cart(g, 0.3, 0.68, -0.4, '#b0b4b5');
    cart(g, -0.2, 0.7, 1.8, '#e2b571');
    cart(g, -0.62, 0.64, 0.5, '#8a5428');
    for (const [x, z] of [[0.72, 0.78], [0.84, 0.72], [0.78, 0.86]]) barrel(g, x, z, 0.012, 1.25);
    crate(g, 0.45, 0.86, 0.1, 0.012, 0.2);
    crate(g, 0.43, 0.85, 0.07, 0.11, 0.8);
    for (const [x, z, c] of [[-0.82, 0.82, '#d8bd84'], [-0.7, 0.86, '#c9a96c'], [-0.84, 0.7, '#e8d6a8']]) sackAt(g, x, z, c, 0.012);
    banner(g, cx + 0.45, 0.3, front + 0.04, '#2f62b8');
    bush(g, -0.9, 0.9, 0.05);
    bush(g, 0.9, 0.9, 0.05);
  },
  // Stort matlager (2×2): långt spannmålsmagasin på stöttestenar, valmat rött tegeltak, luckor med vindspel, ramp, säckar och kärror
  biggranary(g, anim) {
    const wall = '#e7c184', beam = '#6b3f1d', tile = '#bd4a30';
    const cx = -0.14, cz = -0.34, w = 1.28, d = 0.62;
    // Stöttestenarna håller råttorna borta
    for (let i = 0; i < 6; i++) for (const dz of [-0.22, 0.22]) {
      const x = cx - 0.5 + i * 0.2;
      cyl(g, 0.028, 0.044, 0.1, STONE_MID, x, 0.008, cz + dz, 7);
      tag(lathe(g, [[0, 0], [0.07, 0], [0.072, 0.022], [0.042, 0.044], [0, 0.048]], STONE_LIGHT, x, 0.105, cz + dz, 8), { snow: 0.6 });
    }
    box(g, w + 0.06, 0.04, d + 0.04, beam, cx, 0.15, cz);
    box(g, w, 0.34, d, wall, cx, 0.19, cz);
    // Tätt timmerverk runt hela huset
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(g, 0.026, 0.34, 0.016, beam, cx - 0.64 + i * 0.16, 0.19, cz + s * d / 2);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(g, 0.016, 0.34, 0.026, beam, cx + s * w / 2, 0.19, cz - 0.31 + i * 0.155);
    for (const i of [1, 4, 7]) for (const s of [-1, 1]) {
      strut(g, cx - 0.64 + i * 0.16, 0.2, cz + s * (d / 2 + 0.004), cx - 0.64 + (i + 1) * 0.16, 0.5, cz + s * (d / 2 + 0.004), 0.016, beam);
    }
    box(g, w + 0.015, 0.022, d + 0.015, beam, cx, 0.53, cz);
    // Valmat tak av rött tegel i två brytningar, med hörnribbor
    const ring = (rw, rd, y) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => new THREE.Vector3(cx + sx * rw / 2, y, cz + sz * rd / 2));
    box(g, 1.38, 0.026, 0.68, tone(tile, -0.14), cx, 0.54, cz);
    tag(loft(g, [ring(1.44, 0.76, 0.56), ring(1.12, 0.56, 0.69)], tile), { snow: 0.92 });
    tag(loft(g, [ring(1.12, 0.56, 0.69), ring(0.8, 0.024, 0.96)], tone(tile, 0.035)), { snow: 0.92 });
    tag(box(g, 0.84, 0.03, 0.05, tone(tile, -0.11), cx, 0.955, cz), { snow: 0.9 });
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      tag(strut(g, cx + sx * 0.72, 0.565, cz + sz * 0.38, cx + sx * 0.56, 0.695, cz + sz * 0.28, 0.022, tone(tile, -0.12)), { snow: 0.9 });
      tag(strut(g, cx + sx * 0.56, 0.695, cz + sz * 0.28, cx + sx * 0.4, 0.96, cz + sz * 0.012, 0.022, tone(tile, -0.12)), { snow: 0.9 });
    }
    // Luftningshuvar på nocken
    for (const x of [cx - 0.26, cx + 0.26]) {
      box(g, 0.1, 0.075, 0.085, wall, x, 0.93, cz);
      for (const y of [0.955, 0.98]) box(g, 0.065, 0.011, 0.092, beam, x, y, cz);
      bigRoof(g, 0.1, 0.095, 0.06, 1.005, tile, wall, x, cz, { over: 0.022, end: 0.018, t: 0.022 });
    }
    // Stående säck med hopknuten hals
    const sack = (x, z, y = 0.012, c = '#d8bd84') => {
      lathe(g, [[0, 0], [0.04, 0], [0.052, 0.032], [0.044, 0.07], [0.015, 0.092], [0, 0.094]], c, x, y, z, 7);
      cyl(g, 0.024, 0.015, 0.024, c, x, y + 0.088, z, 6);
      cyl(g, 0.018, 0.018, 0.01, '#7a4a24', x, y + 0.084, z, 6);
    };
    // Tre luckor i takfallet, de yttre med lyftbom och säck, mittenluckan med vindspel
    [-0.42, 0, 0.42].forEach((off, i) => {
      const x = cx + off, dz = cz + 0.2;
      box(g, 0.14, 0.14, 0.2, wall, x, 0.72, dz - 0.1);
      box(g, 0.095, 0.1, 0.014, '#3d2512', x, 0.735, dz + 0.004);
      box(g, 0.012, 0.1, 0.018, beam, x, 0.735, dz + 0.006);
      bigRoof(g, 0.2, 0.18, 0.075, 0.86, tile, wall, x, dz - 0.1, { alongZ: true, over: 0.025, end: 0.03, t: 0.024 });
      box(g, 0.024, 0.024, 0.15, beam, x, 0.885, dz + 0.02);
      if (i === 1) {
        disc(g, 0.034, 0.016, IRON, x + 0.03, 0.9, dz + 0.1, 8);
        box(g, 0.006, 0.13, 0.006, '#3b2a17', x + 0.03, 0.775, dz + 0.1);
        sack(x + 0.03, dz + 0.1, 0.69, '#e8d6a8');
      } else {
        box(g, 0.006, 0.07, 0.006, '#3b2a17', x, 0.825, dz + 0.09);
        sack(x, dz + 0.09, 0.735, i ? '#e8d6a8' : '#d8bd84');
      }
    });
    // Dubbel stordörr med lastramp och ett par steg till sidodörren
    const front = cz + d / 2;
    box(g, 0.24, 0.24, 0.016, beam, cx, 0.19, front + 0.004);
    box(g, 0.2, 0.22, 0.024, '#8a5528', cx, 0.19, front + 0.004);
    box(g, 0.008, 0.22, 0.03, '#4a2a12', cx, 0.19, front + 0.004);
    for (const y of [0.24, 0.36]) box(g, 0.19, 0.012, 0.032, IRON, cx, y, front + 0.004);
    box(g, 0.3, 0.025, 0.09, '#a8713d', cx, 0.165, front + 0.05);
    const from = front + 0.095, to = 0.52, rise = 0.17;
    const slope = Math.atan2(rise, to - from), long = Math.hypot(rise, to - from);
    cbox(g, 0.24, 0.022, long, '#b98250', cx, 0.012 + rise / 2, (from + to) / 2).rotation.x = slope;
    for (let i = 1; i < 8; i++) {
      cbox(g, 0.252, 0.012, 0.018, beam, cx, 0.027 + rise * (1 - i / 8), from + (to - from) * i / 8).rotation.x = slope;
    }
    for (const s of [-1, 1]) box(g, 0.02, 0.07, 0.02, WOOD, cx + s * 0.135, 0.19, front + 0.12);
    gate(g, cx - 0.56, 0.19, front + 0.004, 0.09, 0.16, beam);
    [0.15, 0.1, 0.05].forEach((top, i) => box(g, 0.14, top - 0.012, 0.045, i % 2 ? '#b98250' : '#a8713d', cx - 0.56, 0.012, front + 0.04 + i * 0.045));
    // Säckar på rampens sida och i travar
    for (const [x, z, c] of [[0.35, 0.02], [0.45, 0.06, '#e8d6a8'], [0.4, 0.14, '#c9a96c'], [0.3, 0.12, '#e8d6a8'], [0.5, 0.2], [0.34, 0.24, '#c9a96c']]) sack(x, z, 0.012, c || '#d8bd84');
    for (const [x, z, c] of [[-0.62, 0.1], [-0.72, 0.14, '#e8d6a8'], [-0.66, 0.24, '#c9a96c']]) sack(x, z, 0.012, c || '#d8bd84');
    const lying = group3(g, 0.42, 0.105, 0.12, 0.7);
    lathe(lying, [[0, 0], [0.032, 0.004], [0.042, 0.04], [0.032, 0.085], [0.012, 0.1], [0, 0.102]], '#e8d6a8', 0.05, 0, 0, 7).rotation.z = Math.PI / 2;
    // Kornsilo på stöttor, vid sidan av magasinet
    for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) {
      cyl(g, 0.026, 0.04, 0.1, STONE_MID, 0.74 + dx, 0.012, -0.5 + dz, 7);
    }
    box(g, 0.28, 0.03, 0.28, beam, 0.74, 0.11, -0.5);
    cyl(g, 0.15, 0.15, 0.24, wall, 0.74, 0.14, -0.5, 10);
    for (let i = 0; i < 3; i++) cyl(g, 0.155, 0.155, 0.014, beam, 0.74, 0.18 + i * 0.07, -0.5, 10);
    tag(cone(g, 0.19, 0.2, tile, 0.74, 0.38, -0.5, 10), { snow: 0.92 });
    box(g, 0.07, 0.11, 0.014, '#3d2512', 0.74, 0.16, -0.345);
    // Tunnor, brödkorg och kärror i gården
    for (const [x, z] of [[-0.55, 0.52], [-0.43, 0.46], [-0.5, 0.64]]) barrel(g, x, z, 0.012, 1.25);
    barrel(g, -0.8, 0.5, 0.012, 1.25);
    cyl(g, 0.07, 0.052, 0.055, '#a8713d', 0.1, 0.012, 0.62, 8);
    for (const [dx, dz, dy] of [[-0.03, -0.012, 0], [0.028, -0.02, 0], [0.004, 0.027, 0], [0, 0, 0.026]]) {
      ball(g, 0.029, dy ? '#eeb04a' : '#d58a2e', 0.1 + dx, 0.073 + dy, 0.62 + dz).scale.set(1.2, 0.75, 0.9);
    }
    cart(g, -0.12, 0.76, 0.5, '#ecd58e');
    cart(g, 0.52, 0.76, 2.4, '#e8d6a8');
    cart(g, -0.8, 0.8, 1.2, '#c9a96c');
    crate(g, 0.8, 0.5, 0.09, 0.012, 0.2);
    crate(g, 0.8, 0.5, 0.07, 0.1, 0.8);
    for (const [x, z] of [[0.7, 0.36], [0.8, 0.28]]) sack(x, z, 0.012, '#e8d6a8');
    cyl(g, 0.09, 0.08, 0.1, '#e9c458', 0.74, 0.012, 0.78, 8);
    tag(cone(g, 0.11, 0.14, '#dcaf3c', 0.74, 0.11, 0.78, 8), { snow: 0.85 });
    fence(g, 0.92, 0.1, 0.92, 0.92);
    bush(g, -0.86, 0.86, 0.055);
    bush(g, 0.86, -0.86, 0.05);
  },
  // Katedral (2×3, bredd 2 i x, djup 3 i z, portalen mot +z): gotik i perpendicular style med västtorn och spira, långskepp,
  // sidoskepp, strävbågar, tvärskepp med rosettfönster, kor med absid, kyrkogård med mur och lych-grind
  cathedral(g, anim) {
    const slate = '#4a6178', ashlar = '#d5d0c4', shingle = '#6f6254';
    // Mark: sand, gräs och en grusgång till portalen
    box(g, 1.8, 0.006, 2.74, '#8cb35a', 0, 0.012, 0);
    box(g, 0.17, 0.008, 0.32, '#dcd3b4', 0, 0.014, 1.2);
    for (let i = 0; i < 4; i++) box(g, 0.13, 0.006, 0.05, i % 2 ? '#cfc6a6' : '#e6dec2', 0, 0.022, 1.08 + i * 0.07);
    // Långskeppet med sidoskepp (lägre) och skiffertak
    const nz = -0.065, nl = 1.23;
    box(g, 0.6, 0.05, nl + 0.04, STONE_DARK, 0, 0, nz);
    box(g, 0.56, 0.74, nl, ashlar, 0, 0.05, nz);
    blocks(g, 0.56, 0.72, nl, 0.06, 0, nz, ashlar, 22, 501);
    const az = 0.105, al = 0.89;
    for (const s of [-1, 1]) {
      box(g, 0.27, 0.05, al + 0.04, STONE_DARK, s * 0.385, 0, az);
      box(g, 0.23, 0.37, al, ashlar, s * 0.395, 0.05, az);
      blocks(g, 0.23, 0.35, al, 0.06, s * 0.395, az, ashlar, 8, 510 + s);
      bigRoof(g, al + 0.02, 0.26, 0.12, 0.42, slate, ashlar, s * 0.395, az, { alongZ: true, over: 0.03, end: 0.03 });
    }
    bigRoof(g, nl + 0.02, 0.62, 0.27, 0.79, slate, ashlar, 0, nz, { alongZ: true, over: 0.05, end: 0.035 });
    // Gotiska fönster i högfönsterraden och sidoskeppen
    for (const s of [-1, 1]) for (const z of [0.45, 0.25, 0.05, -0.15]) {
      gothicWin(g, s * 0.284, 0.56, z, { w: 0.06, h: 0.13, ry: s * Math.PI / 2, glow: 0.6 });
      gothicWin(g, s * 0.504, 0.14, z, { w: 0.07, h: 0.17, ry: s * Math.PI / 2, glow: 0.5 });
    }
    for (const s of [-1, 1]) gothicWin(g, s * 0.39, 0.14, 0.558, { w: 0.08, h: 0.18, glow: 0.5 });
    // Strävpelare och strävbågar från sidoskeppets yttervägg upp mot högfönsterraden
    for (const s of [-1, 1]) for (const z of [0.35, 0.15, -0.05, -0.25]) {
      box(g, 0.07, 0.5, 0.1, STONE_MID, s * 0.535, 0, z);
      tag(box(g, 0.082, 0.02, 0.112, STONE_LIGHT, s * 0.535, 0.5, z), { snow: 0.85 });
      cone(g, 0.04, 0.1, STONE_LIGHT, s * 0.535, 0.52, z, 4);
      tag(strut(g, s * 0.535, 0.49, z, s * 0.29, 0.7, z, 0.034, STONE_MID), { snow: 0.8 });
    }
    // Tvärskeppet med rosettfönster i gavlarna
    for (const s of [-1, 1]) {
      const tx = s * 0.56, tz = -0.51;
      box(g, 0.6, 0.05, 0.38, STONE_DARK, tx, 0, tz);
      box(g, 0.56, 0.57, 0.34, ashlar, tx, 0.05, tz);
      blocks(g, 0.56, 0.55, 0.34, 0.06, tx, tz, ashlar, 10, 520 + s);
      bigRoof(g, 0.58, 0.38, 0.21, 0.62, slate, ashlar, tx, tz, { over: 0.04, end: 0.03 });
      roseWindow(g, s * 0.846, 0.42, tz, 0.085, s * Math.PI / 2);
      for (const dz of [-0.08, 0.08]) gothicWin(g, s * 0.844, 0.07, tz + dz, { w: 0.045, h: 0.12, ry: s * Math.PI / 2, glow: 0.5 });
      for (const x of [0.46, 0.66]) gothicWin(g, s * x, 0.2, -0.336, { w: 0.07, h: 0.2, glow: 0.5 });
      for (const [px, pz] of [[s * 0.85, -0.335], [s * 0.85, -0.685]]) {
        box(g, 0.07, 0.5, 0.07, STONE_MID, px, 0, pz);
        cone(g, 0.04, 0.1, STONE_LIGHT, px, 0.5, pz, 4);
      }
    }
    flag(g, 0.62, 0.84, -0.51, RED);
    flag(g, -0.62, 0.84, -0.51, '#2f62b8');
    // Koret med absid
    box(g, 0.56, 0.05, 0.4, STONE_DARK, 0, 0, -0.84);
    box(g, 0.52, 0.5, 0.34, ashlar, 0, 0.05, -0.85);
    blocks(g, 0.52, 0.48, 0.34, 0.06, 0, -0.85, ashlar, 8, 530);
    bigRoof(g, 0.34, 0.58, 0.22, 0.55, slate, ashlar, 0, -0.85, { alongZ: true, over: 0.04, end: 0.03 });
    cyl(g, 0.33, 0.34, 0.05, STONE_DARK, 0, 0, -1.0, 6);
    cyl(g, 0.3, 0.3, 0.5, ashlar, 0, 0.05, -1.0, 6);
    tag(cone(g, 0.34, 0.24, slate, 0, 0.55, -1.0, 6), { snow: 0.9 });
    for (const s of [-1, 1]) for (const z of [-0.76, -0.9]) gothicWin(g, s * 0.264, 0.16, z, { w: 0.055, h: 0.15, ry: s * Math.PI / 2, glow: 0.55 });
    for (const s of [-1, 1]) {
      const a = (s > 0 ? 150 : 210) * Math.PI / 180;
      gothicWin(g, Math.sin(a) * 0.264, 0.16, -1.0 + Math.cos(a) * 0.264, { w: 0.07, h: 0.16, ry: a, glow: 0.6 });
    }
    for (const s of [-1, 1]) {
      box(g, 0.06, 0.4, 0.06, STONE_MID, s * 0.265, 0, -0.69);
      cone(g, 0.035, 0.09, STONE_LIGHT, s * 0.265, 0.4, -0.69, 4);
    }
    // Spiretopp på korsningen
    box(g, 0.1, 0.07, 0.1, ashlar, 0, 1.0, -0.51);
    tag(cone(g, 0.08, 0.3, slate, 0, 1.07, -0.51, 8), { snow: 0.9 });
    ball(g, 0.014, '#f2c14e', 0, 1.385, -0.51);
    // Västtornet med portal, fönster, tinnar, hörnpinnaklar och spira
    squareTower(g, 0, 0.8, 0.52, 1.12, STONE, 541);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const bx = sx * 0.27, bz = 0.8 + sz * 0.27;
      box(g, 0.07, 0.7, 0.07, STONE_MID, bx, 0, bz);
      box(g, 0.055, 0.3, 0.055, STONE_MID, bx, 0.7, bz);
      cone(g, 0.04, 0.09, STONE_LIGHT, bx, 1.0, bz, 4);
      box(g, 0.05, 0.12, 0.05, STONE_LIGHT, sx * 0.235, 1.165, 0.8 + sz * 0.235);
      cone(g, 0.04, 0.1, STONE_LIGHT, sx * 0.235, 1.285, 0.8 + sz * 0.235, 4);
    }
    box(g, 0.56, 0.02, 0.54, STONE_LIGHT, 0, 0.44, 0.8);
    box(g, 0.56, 0.02, 0.54, STONE_LIGHT, 0, 0.93, 0.8);
    gothicDoor(g, 0, 0.06, 1.062, 0.12, 0.2, STONE_LIGHT);
    box(g, 0.24, 0.02, 0.09, STONE_MID, 0, 0.012, 1.1);
    box(g, 0.18, 0.02, 0.06, STONE_LIGHT, 0, 0.032, 1.095);
    gothicWin(g, 0, 0.52, 1.062, { w: 0.12, h: 0.26, glow: 0.8 });
    for (const [x, z, ry] of [[0, 1.066, 0], [0.266, 0.8, Math.PI / 2], [-0.266, 0.8, -Math.PI / 2], [0, 0.534, Math.PI]]) {
      gothicWin(g, x, 0.97, z, { w: 0.07, h: 0.12, ry, glass: DARKGLASS, trim: STONE_LIGHT });
    }
    for (const s of [-1, 1]) {
      gothicWin(g, s * 0.266, 0.52, 0.8, { w: 0.08, h: 0.2, ry: s * Math.PI / 2, glow: 0.5 });
      torch(g, anim, s * 0.17, 0.012, 1.12);
    }
    banner(g, -0.17, 0.84, 1.07, RED);
    banner(g, 0.17, 0.84, 1.07, '#2f62b8');
    tag(lathe(g, [[0.2, 0], [0.19, 0.04], [0.17, 0.1], [0.13, 0.25], [0.085, 0.42], [0.04, 0.54], [0, 0.6]], '#5b6b7b', 0, 1.165, 0.8, 8), { snow: 0.9 });
    ball(g, 0.022, '#f2c14e', 0, 1.78, 0.8);
    box(g, 0.012, 0.09, 0.012, '#f2c14e', 0, 1.79, 0.8);
    box(g, 0.05, 0.012, 0.012, '#f2c14e', 0, 1.845, 0.8);
    // Kyrkogårdsmur med lych-grind
    const wall = (x1, z1, x2, z2) => {
      const len = Math.hypot(x2 - x1, z2 - z1), a = -Math.atan2(z2 - z1, x2 - x1);
      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      box(g, len, 0.075, 0.045, STONE_MID, mx, 0.012, mz).rotation.y = a;
      tag(box(g, len, 0.014, 0.06, STONE_LIGHT, mx, 0.087, mz), { snow: 0.85 }).rotation.y = a;
    };
    wall(-0.915, 1.33, -0.17, 1.33);
    wall(0.17, 1.33, 0.915, 1.33);
    wall(-0.915, -1.38, 0.915, -1.38);
    wall(-0.915, -1.38, -0.915, 1.33);
    wall(0.915, -1.38, 0.915, 1.33);
    for (const [x, z] of [[-0.915, 1.33], [0.915, 1.33], [-0.915, -1.38], [0.915, -1.38], [-0.17, 1.33], [0.17, 1.33]]) {
      box(g, 0.065, 0.11, 0.065, STONE_MID, x, 0.012, z);
      tag(cone(g, 0.04, 0.05, STONE_LIGHT, x, 0.122, z, 4), { snow: 0.85 });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.036, 0.26, 0.036, WOOD, sx * 0.11, 0.012, 1.33 + sz * 0.065);
    for (const sz of [-1, 1]) box(g, 0.25, 0.03, 0.03, BEAM, 0, 0.25, 1.33 + sz * 0.065);
    bigRoof(g, 0.15, 0.3, 0.1, 0.275, shingle, BEAM, 0, 1.33, { alongZ: true, over: 0.02, end: 0.015, t: 0.03 });
    // Kyrkogård: gravstenar, kors, gravkista och träd
    const grave = (x, z, ry, kind) => {
      const q = group3(g, x, 0.012, z, ry);
      box(q, 0.06, 0.008, 0.13, '#8a7a5a', 0, 0, 0.09);
      if (kind === 0) {
        box(q, 0.05, 0.05, 0.014, STONE_MID);
        disc(q, 0.025, 0.014, STONE_MID, 0, 0.05, 0, 8);
      } else if (kind === 1) {
        box(q, 0.016, 0.1, 0.014, STONE_LIGHT);
        box(q, 0.056, 0.016, 0.014, STONE_LIGHT, 0, 0.058);
      } else {
        box(q, 0.1, 0.05, 0.16, STONE, 0, 0, 0.05);
        box(q, 0.11, 0.014, 0.17, STONE_LIGHT, 0, 0.05, 0.05);
      }
    };
    [[0.5, 1.15, 0.1, 0], [0.72, 1.2, -0.1, 1], [0.78, 0.9, 0.2, 0], [0.62, 0.9, 0, 2], [0.78, 0.62, 0.1, 1], [0.66, 0.62, -0.1, 0],
      [0.74, 0.3, 0.05, 0], [0.7, 0.05, 0, 1], [0.8, -0.2, 0.1, 0],
      [-0.5, 1.12, -0.1, 1], [-0.74, 1.15, 0.1, 0], [-0.64, 0.88, 0, 0], [-0.78, 0.85, -0.2, 1], [-0.7, 0.55, 0.1, 2],
      [-0.78, 0.25, -0.1, 0], [-0.66, 0.02, 0, 0], [-0.8, -0.2, 0.1, 1]].forEach(([x, z, ry, k]) => grave(x, z, ry, k));
    // Kors av sten vid porten
    box(g, 0.16, 0.03, 0.16, STONE_MID, -0.4, 0.012, 1.14);
    box(g, 0.1, 0.03, 0.1, STONE, -0.4, 0.042, 1.14);
    box(g, 0.03, 0.2, 0.03, STONE_LIGHT, -0.4, 0.072, 1.14);
    box(g, 0.1, 0.03, 0.03, STONE_LIGHT, -0.4, 0.2, 1.14);
    const yew = (x, z, s = 1) => {
      cyl(g, 0.02 * s, 0.028 * s, 0.1 * s, '#5a3418', x, 0.012, z, 6);
      tag(cone(g, 0.11 * s, 0.32 * s, '#2f6b34', x, 0.09 * s, z, 7), { snow: 0.8, sway: 0.02, base: 0.15 });
    };
    yew(0.65, -1.05, 1.1);
    yew(-0.65, -1.05, 1.0);
    yew(0.8, -0.85, 0.8);
    parkTree(g, 0.74, 1.12, 0.7);
    parkTree(g, -0.74, 1.12, 0.62, '#4fa738');
    for (const [x, z, r] of [[0.86, 1.28, 0.045], [-0.86, 1.28, 0.05], [0.24, 1.28, 0.04], [-0.24, 1.28, 0.04], [0.84, -1.34, 0.05], [-0.84, -1.34, 0.05],
      [0.58, 0.56, 0.04], [-0.58, 0.56, 0.04], [0.45, -1.3, 0.045], [-0.45, -1.3, 0.045]]) bush(g, x, z, r);
  },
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
const HEIGHT = { castle: 2.7, tower: 1.25, mill: 1.18, tavern: 0.98, house: 0.8, bakery: 0.8, market: 0.55, lumber: 0.72, quarry: 0.72, wall: 0.6, farm: 0.45, road: 0.15, stoneroad: 0.15, warehouse: 0.72, granary: 0.95, barracks: 1.52, townhouse: 1.02, manor: 1.12, treasury: 1.32, lodge: 1.05,
  fishery: 0.62, orchard: 0.72, pasture: 0.55, well: 0.52,
  brewery: 0.82, church: 1.18, infirmary: 0.92, bathhouse: 0.95, harbor: 0.72,
  charcoal: 0.62, ironmine: 0.72, smithy: 0.88,
  // === NYA-BYGGNADER START: HEIGHT ===
  smokehouse: 0.7, saltcellar: 0.8, bigwarehouse: 0.9, biggranary: 1.1, cathedral: 1.9, park: 0.55, woodwall: 0.55,
  // === NYA-BYGGNADER END: HEIGHT ===
};
// Hur många utseenden en byggnadstyp har. Vilket det blir beror på rutan.
const VARIANTS = { house: 4, farm: 3, market: 2 };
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
  house:        { h: 0.75, fill: 0.84, pad: '#c3a570' },
  lumber:       { h: 0.70, fill: 0.84, pad: '#c3a570' },
  lodge:        { h: 0.75, fill: 0.84, pad: '#d2c29c' },
  quarry:       { h: 0.60, fill: 0.84, pad: '#b9b4a4' },
  charcoal:     { h: 0.55, fill: 0.84, pad: '#6b5340' },
  ironmine:     { h: 0.50, fill: 0.84, pad: '#8a6a52' },
  fishery:      { h: 0.55, fill: 0.84, pad: '#c9b48a' },
  smokehouse:   { h: 0.75, fill: 0.84, pad: '#bfae86' },
  warehouse:    { h: 0.75, fill: 0.84, pad: '#bcb09a' },
  granary:      { h: 0.85, fill: 0.84, pad: '#c3a570' },
  // Medel: tydligt högre än stugan
  smithy:       { h: 0.95, fill: 0.88, pad: '#8a7a62' },
  bakery:       { h: 0.95, fill: 0.88, pad: '#c3a570' },
  brewery:      { h: 1.05, fill: 0.88, pad: '#c3a570' },
  tavern:       { h: 1.15, fill: 0.88, pad: '#c3a570' },
  market:       { h: 0.60, fill: 0.88, pad: '#cdbd97' },
  mill:         { h: 1.60, fill: 0.88, pad: '#c9b48a' },
  infirmary:    { h: 1.10, fill: 0.88, pad: '#c3a570' },
  bathhouse:    { h: 1.00, fill: 0.90, pad: '#c9c3b0' },
  harbor:       { h: 0.90, fill: 0.88, pad: '#b9a57a' },
  townhouse:    { h: 1.20, fill: 0.88, pad: '#c3a570' },
  barracks:     { h: 1.30, fill: 0.90, pad: '#d6bb84' },
  // Stora volymer
  manor:        { h: 1.50, fill: 0.92, pad: '#c3a570' },
  bigwarehouse: { h: 1.10, fill: 0.92, pad: '#bcb09a' },
  biggranary:   { h: 1.30, fill: 0.92, pad: '#c3a570' },
  saltcellar:   { h: 1.10, fill: 0.92, pad: '#bdb398' },
  treasury:     { h: 1.50, fill: 0.92, pad: '#b9b4a4' },
  // Landmärken: siluetten ska synas på långt håll
  church:       { h: 2.00, fill: 0.94, pad: '#c9c3b0' },
  cathedral:    { h: 3.00, fill: 0.94, pad: '#c4be9f' },
  tower:        { h: 2.20, pad: '#bcb09a' },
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
  if (type === 'road' || type === 'stoneroad' || isWallType(type)) return [];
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
  if (type === 'road' || type === 'stoneroad' || type === 'castle' || isWallType(type)) return 1;
  return 1 + (level - 1) * (BUILD_DEFS[type]?.size ? 0.01 : 0.025);
}
function applyBuildingScale(group) {
  const u = group.userData;
  const m = u.levelMul || 1, rise = u.rise ?? 1;
  group.scale.set(u.fit.xz * m, u.fit.y * m * rise, u.fit.xz * m);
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
    return { kind: mover.kind, mesh: m, y: mover.position.y, z: mover.position.z };
  });
  Object.assign(group.userData, { type, mask, variant, fit: made.fit, anim: { movers, smoke: made.smoke, flames: made.flames } });
  applyBuildingScale(group);
}
function makeBuilding(type, mask = 0, variant = 0) {
  const group = new THREE.Group();
  fillBuilding(group, type, mask || 0, variant);
  return group;
}
