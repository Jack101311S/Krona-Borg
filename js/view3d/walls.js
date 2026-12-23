'use strict';
// 3D: stenmur, stadsport och vallgravens stensatta kanter.

/* ---------- Stenmur ----------
   Tjock mur med gångväg mellan två rader tinnar. variant (0–2) flyttar stenar, skottgluggar och mossa,
   så att en lång mur inte ser ut som samma bit om och om igen. */
const WALL_T = 0.46, WALL_H = 0.44, MOSS = '#6f8f3f';

// Murbit från mitten ut till rutans kant. Tinnar och stenar sitter med jämnt avstånd över rutgränserna.
function wallArm(g, dx, dy, from, variant = 0) {
  const len = 0.5 - from, mid = from + len / 2, half = WALL_T / 2;
  const rand = seeded(variant * 97 + (dx + 2) * 13 + (dy + 2) * 29);
  const slab = (a, across, l, w, h, y, color) =>
    box(g, dx ? l : w, h, dy ? l : w, color, dx * a + (dy ? across : 0), y, dy * a + (dx ? across : 0));
  // Sockel i två steg, murliv, kragsten
  slab(mid, 0, len, WALL_T + 0.09, 0.05, 0, tone(STONE_DARK, -0.05));
  slab(mid, 0, len, WALL_T + 0.05, 0.045, 0.05, STONE_DARK);
  slab(mid, 0, len, WALL_T, WALL_H, 0, STONE_MID);
  tag(slab(mid, 0, len, WALL_T + 0.05, 0.035, WALL_H, STONE_DARK), { snow: 0.85 });
  // Gångväg av slitna stenplattor
  const flags = Math.max(1, Math.round(len / 0.125));
  for (let i = 0; i < flags; i++) {
    tag(slab(from + (i + 0.5) * len / flags, 0, len / flags - 0.012, WALL_T - 0.13, 0.01, WALL_H + 0.035, tone('#b9b09a', (rand() - 0.5) * 0.09)), { snow: 0.85 });
  }
  for (const s of [-1, 1]) {
    // Tinnar med täcksten, var fjärdedels ruta
    for (const at of [0.125, 0.375]) {
      if (at < from) continue;
      slab(at, s * (half - 0.025), 0.14, 0.075, 0.085, WALL_H + 0.035, STONE_LIGHT);
      tag(slab(at, s * (half - 0.025), 0.16, 0.095, 0.022, WALL_H + 0.12, tone(STONE_LIGHT, -0.07)), { snow: 0.9 });
    }
    // Synliga stenblock i tre skift
    for (let row = 0; row < 3; row++) {
      const step = 0.25, shift = row % 2 ? 0.125 : 0;
      for (let at = shift + 0.0625; at < 0.5; at += step) {
        if (at - 0.06 < from || rand() < 0.22) continue;
        slab(at + (rand() - 0.5) * 0.03, s * (half + 0.004), 0.095 + rand() * 0.035, 0.014, 0.078, 0.112 + row * 0.106, tone(STONE_MID, (rand() - 0.45) * 0.17));
      }
    }
    // Skottglugg i var tredje murbit, mossa vid foten i en annan
    if (variant === 1 && from < 0.2) {
      slab(0.25, s * (half + 0.006), 0.085, 0.02, 0.2, 0.17, STONE_LIGHT);
      slab(0.25, s * (half + 0.012), 0.026, 0.02, 0.15, 0.195, DARKGLASS);
    }
    if (variant === 2) {
      const at = from + len * (0.35 + rand() * 0.3);
      for (const [k, r, y] of [[-0.07, 0.035, 0.1], [0, 0.05, 0.105], [0.065, 0.032, 0.1], [0.02, 0.03, 0.15]]) {
        const tuft = ball(g, r, tone(MOSS, k * 0.4), dx * (at + k) + (dy ? s * (half + 0.012) : 0), y, dy * (at + k) + (dx ? s * (half + 0.012) : 0));
        tuft.scale.y = 0.75;
      }
    }
  }
}
// Hörn, korsningar och murslut: en kraftig pelare som är högre än muren
function wallPost(g, variant) {
  box(g, 0.66, 0.05, 0.66, tone(STONE_DARK, -0.05));
  box(g, 0.63, 0.05, 0.63, STONE_DARK, 0, 0.05);
  box(g, 0.57, 0.57, 0.57, STONE);
  blocks(g, 0.57, 0.5, 0.57, 0.1, 0, 0, STONE, 16, 71 + variant);
  // Ljusa hörnstenar
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 4; i++) {
    box(g, i % 2 ? 0.12 : 0.075, 0.09, i % 2 ? 0.075 : 0.12, STONE_LIGHT, x * (i % 2 ? 0.234 : 0.257), 0.11 + i * 0.112, z * (i % 2 ? 0.257 : 0.234));
  }
  merlons(g, 0.65, 0.65, 0.57, 0, 0, STONE_LIGHT, STONE_DARK);
}

/* ---------- Stadsport ----------
   En ruta. Vägen går längs z, eller längs x när masken är 1. Gallret är en rörlig del som hänger i valvets topp. */
const GATE_W = 0.42, GATE_SPRING = 0.44, GATE_D = 0.54, GATE_TOP = GATE_SPRING + GATE_W / 2;
const GRATE_OPEN = 0.36;
function gateArch(width, spring, outer, top, depth) {
  return geo(`gatearch${width},${spring},${outer},${top},${depth}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-outer, 0); s.lineTo(-outer, top); s.lineTo(outer, top); s.lineTo(outer, 0);
    s.lineTo(width / 2, 0); s.lineTo(width / 2, spring);
    s.absarc(0, spring, width / 2, 0, Math.PI, false);
    s.lineTo(-width / 2, 0);
    const e = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 9 });
    e.translate(0, 0, -depth / 2);
    return e;
  });
}

/* ---------- Vallgrav ---------- */
// Stensatt kant, en ruta lång. Marken ligger inåt (−z) och vattnet utåt (+z), y = 0 är markytan.
const moatBankGeo = kind => baked(`moatbank${kind}`, g => {
  const rand = seeded(kind * 41 + 5);
  box(g, 1.02, 0.42, 0.05, tone(STONE_DARK, -0.09), 0, -0.45, 0.005);
  for (let row = 0; row < 3; row++) {
    const n = 5, shift = row % 2 ? 0.5 : 0;
    for (let i = 0; i < n; i++) {
      const w = 1 / n - 0.018;
      const c = tone(row === 0 ? '#8f978a' : STONE_MID, (rand() - 0.55) * 0.15);
      box(g, w * (0.9 + rand() * 0.1), 0.098, 0.055, c, -0.5 + (i + 0.5 + shift * 0.5) / n - (shift ? 0.05 : 0), -0.375 + row * 0.108, 0.018 + rand() * 0.014);
    }
  }
  // Täckstenar i markhöjd
  for (let i = 0; i < 4; i++) {
    tag(box(g, 0.235, 0.05, 0.13 + rand() * 0.025, tone(STONE_LIGHT, -0.05 - rand() * 0.08), -0.375 + i * 0.25, -0.036, -0.01), { snow: 0.9 });
  }
  // Grönt i vattenlinjen
  for (let i = 0; i < 2; i++) box(g, 0.13 + rand() * 0.1, 0.045, 0.03, tone(MOSS, -0.06), (rand() - 0.5) * 0.8, -0.35, 0.045);
});
// Spetsade pålar som lutar ut över vattnet
const moatStakesGeo = () => baked('moatstakes', g => {
  [-0.2, 0, 0.2].forEach((x, i) => {
    const s = group3(g, x, -0.42, 0.02, (i - 1) * 0.12);
    s.rotation.x = 0.5;
    const h = 0.4 + (i % 2) * 0.05;
    cyl(s, 0.026, 0.032, h, i % 2 ? '#8a5a30' : '#7a4a24', 0, 0, 0, 6);
    tag(cone(s, 0.028, 0.1, '#d9b27a', 0, h, 0, 6), { snow: 0.5 });
  });
  box(g, 0.52, 0.03, 0.03, '#5a3a20', 0, -0.2, 0.13);
});
// Lägger ut kanter och pålar. edges är strandkanterna där grannrutan är vallgrav.
function drawMoatBanks(edges) {
  const place = (e, out) => ({
    x: W(e.t.x + 0.5) + e.dx * out, z: W(e.t.y + 0.5) + e.dy * out,
    turn: Math.atan2(e.dx, e.dy), shade: (e.seed % 5 - 2) * 0.008
  });
  for (const kind of [0, 1]) scatter(moatBankGeo(kind), edges.filter(e => e.seed % 2 === kind).map(e => place(e, 0.475)), TOP, true);
  // Inga pålar där en bro möter kanten
  const free = edges.filter(e => e.seed % 3 === 0 && state.tiles[e.t.y + e.dy]?.[e.t.x + e.dx]?.terrain === 'water');
  scatter(moatStakesGeo(), free.map(e => place(e, 0.53)), TOP, true);
}

Object.assign(MODELS, {
  wall(g, anim, mask, variant = 0) {
    // Utan grannar står muren rakt, annars sträcker den sig mot dem
    const m = mask || 3;
    const straight = m === 3 || m === 12;
    if (!straight) wallPost(g, variant);
    SIDES.forEach(([dx, dy], i) => {
      if (m & (1 << i)) wallArm(g, dx, dy, straight ? 0 : 0.285, variant);
    });
  },
  gate(root, anim, mask) {
    const ry = mask & 1 ? Math.PI / 2 : 0;
    const g = group3(root, 0, 0, 0, ry);
    const T = 0.9, front = GATE_D / 2;
    // Stenlagd väg genom porten
    box(g, GATE_W + 0.1, 0.02, 1, '#8f8b81');
    for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) {
      box(g, 0.125, 0.014, 0.108, ['#d6d3ca', '#bcb8ad', '#c9c5bb'][(i * 2 + k) % 3], (k - 1) * 0.14, 0.017, -0.4375 + i * 0.125).rotation.y = ((i * 7 + k) % 5 - 2) * 0.05;
    }
    for (const s of [-1, 1]) for (const z of [-0.385, 0.385]) box(g, 0.035, 0.035, 0.23, '#6f6b62', s * (GATE_W / 2 + 0.035), 0, z);
    // Porthuset och valvets ljusa bågstenar
    mesh(g, gateArch(GATE_W, GATE_SPRING, 0.36, T, GATE_D), STONE);
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 8; i++) {
        const a = i / 8 * Math.PI, r = GATE_W / 2 + 0.035;
        const stone = cbox(g, 0.075, 0.068, 0.03, i === 4 ? STONE_LIGHT : tone(STONE_LIGHT, i % 2 ? -0.09 : -0.03), Math.cos(a) * r, GATE_SPRING + Math.sin(a) * r, s * front);
        stone.rotation.z = a;
      }
      box(g, 0.62, 0.03, 0.03, STONE_DARK, 0, T - 0.05, s * front);
      banner(g, 0, T - 0.02, s * (front + 0.02), RED, GOLD, s > 0 ? 0 : Math.PI);
      // Facklor på var sin sida om valvet
      for (const x of [-1, 1]) {
        const px = x * 0.335, pz = s * (front + 0.085);
        box(g, 0.014, 0.07, 0.014, WOOD, px, 0.4, pz);
        tag(cone(g, 0.017, 0.042, '#ffa229', px, 0.47, pz, 5), { glow: 1.4 });
        anim.flames.push(mask & 1 ? { x: pz, y: 0.5, z: -px, size: 0.8 } : { x: px, y: 0.5, z: pz, size: 0.8 });
      }
    }
    merlons(g, 0.7, GATE_D + 0.05, T, 0, 0, STONE_LIGHT, STONE_DARK);
    // Fyra runda torn med skiffertak, som på borgen
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      roundTower(g, x * 0.345, z * 0.215, 0.112, 1.0, 0.36, { slits: [z > 0 ? 0 : Math.PI], light: 0.5 });
    }
    // Muren fortsätter ut till rutans kant
    for (const s of [-1, 1]) wallArm(g, s, 0, 0.36);
    // Gallret: bjälkar med järnband. Skalas uppåt från valvets topp när porten öppnas.
    const grate = mover(root, 'grate', 0, GATE_TOP, 0);
    grate.scale.y = GRATE_OPEN;
    const bars = group3(grate, 0, 0, 0, ry);
    const z = front - 0.09, arch = x => GATE_SPRING + Math.sqrt(Math.max(0, (GATE_W / 2) ** 2 - x * x));
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.06, top = arch(x);
      box(bars, 0.026, top - 0.06, 0.026, i % 2 ? '#4a3020' : '#573a26', x, 0.06 - GATE_TOP, z);
      const tip = cone(bars, 0.016, 0.045, IRON, x, 0.018 - GATE_TOP, z, 4);
      tip.rotation.x = Math.PI;
    }
    for (let y = 0.13; y < GATE_TOP - 0.03; y += 0.1) {
      const w = y < GATE_SPRING ? GATE_W : 2 * Math.sqrt(Math.max(0, (GATE_W / 2) ** 2 - (y - GATE_SPRING) ** 2));
      box(bars, w, 0.022, 0.036, IRON, 0, y - GATE_TOP, z);
    }
  },
  // Vallgraven är mark och ritas i buildTerrain. Här finns bara bilden i byggmenyn (mask 0) och själva grävplatsen (mask 1).
  moat(g, anim, mask) {
    if (mask) {
      box(g, 0.98, 0.012, 0.98, '#6b4522');
      box(g, 0.8, 0.014, 0.8, '#543318', 0, 0.004);
      const rand = seeded(17);
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2;
        ball(g, 0.07 + rand() * 0.05, i % 2 ? '#8a6236' : '#7a5230', Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4);
      }
      strut(g, 0.12, 0, 0.05, 0.2, 0.34, -0.02, 0.022, WOOD_LIGHT);
      box(g, 0.075, 0.09, 0.014, IRON, 0.11, 0, 0.055);
      return;
    }
    box(g, 0.98, 0.03, 0.5, WATER, 0, 0, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) box(g, 0.235, 0.1, 0.14, tone(STONE_LIGHT, -0.04 - (i % 2) * 0.06), -0.3675 + i * 0.245, 0, s * 0.31);
      for (let i = 0; i < 5; i++) box(g, 0.18, 0.07, 0.03, tone(STONE_MID, (i % 3 - 1) * 0.04), -0.39 + i * 0.195, 0, s * 0.235);
    }
    for (const x of [-0.25, -0.05, 0.15]) {
      const s = group3(g, x, 0, -0.2);
      s.rotation.x = 0.45;
      cyl(s, 0.022, 0.028, 0.26, '#8a5a30', 0, 0, 0, 6);
      cone(s, 0.024, 0.08, '#d9b27a', 0, 0.26, 0, 6);
    }
  }
});
Object.assign(HEIGHT, { wall: 0.65, gate: 1.4, moat: 0.25 });
VARIANTS.wall = 3;

// Vilken mask modellen ritas med: vilka grannar den kopplar till, åt vilket håll porten står, eller att graven grävs
function buildMask(type, gx, gy, digging = false) {
  if (type === 'road' || isWallType(type)) return linkMask(type, gx, gy);
  if (type === 'gate') return gateAxis(gx, gy);
  return type === 'moat' && digging ? 1 : 0;
}
// Gallret fälls när det finns sjörövare i land, och lyfts en stund när någon av de egna ska igenom
function gateOpen(gx, gy) {
  if (!state?.enemies.length) return true;
  const near = (x, y, r) => Math.hypot(x - gx, y - gy) < r;
  if (state.enemies.some(e => near(e.x, e.y, 1.8))) return false;
  return villagers.some(v => !v.hidden && near(v.gx - 0.5, v.gy - 0.5, 0.9)) || state.units.some(u => { const p = drawPos(u); return near(p.x, p.y, 0.9); });
}
