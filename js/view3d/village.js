'use strict';
// 3D: kyrkan, katedralen, hamnen, väderkvarnen och smedjan. Reglerna finns inte här, bara utseendet.
// Modellerna ritas i rutans egna mått (ownGround), så rök, lågor och rep hamnar där de ritas.
{
  const LIME = '#efeae0', SPIRE = '#5d6672', TILE = '#c04f36', FALU_RED = '#9a3d2b', OCHRE = '#c98f3c', WHITE = '#f1ead9';
  const CLOTH = '#f3ead0', ROPE = '#d8c79c', DARK = '#33231a', SHINGLE = '#8d8272';

  // Marken: en platta kant i kant med rutorna och några sparsamma stenar
  function ground(g, w, d, color, seed) {
    box(g, w - 0.004, 0.012, d - 0.004, color);
    const rand = seeded(seed);
    for (let i = 0; i < 7 * w * d; i++) {
      const s = 0.05 + rand() * 0.05;
      box(g, s, 0.006, s * (0.6 + rand() * 0.5), tone(color, (rand() - 0.5) * 0.14), (rand() - 0.5) * (w - 0.14), 0.012, (rand() - 0.5) * (d - 0.14)).rotation.y = rand() * 3;
    }
  }
  // Plats där folk går in fast huset saknar vanlig dörr i marknivå
  function entrance(g, x, z, w = 0.12) {
    group3(g, x, 0, z).userData.door = w;
  }
  // Spåntak med nocken längs z
  function gableRoof(g, w, len, rise, y, color, gable, x, z, look) {
    shingleRoof(group3(g, x, y, z, Math.PI / 2), len, w, rise, 0, color, gable, 0, 0, look);
  }
  // Spetsigt tak av spån i varv. seg = 4 ger en fyrkantig spira.
  function shingleCone(p, x, y, z, r, h, color, rows, seg) {
    const g = group3(p, x, y, z, seg === 4 ? Math.PI / 4 : 0);
    for (let i = 0; i < rows; i++) {
      const low = 1 - i / rows, high = 1 - (i + 1) / rows;
      tag(cyl(g, Math.max(0.004, r * high), r * low + 0.012, h / rows, tone(color, ((i * 5) % 3 - 1) * 0.022), 0, i * h / rows, 0, seg), { snow: 0.9 });
    }
  }
  // Stående brädor med omväxlande ton på en vägg vänd mot z (eller x)
  function boards(p, from, to, n, y, h, at, color, alongZ = false) {
    const step = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const u = from + (i + 0.5) * step, c = tone(color, ((i * 7) % 5 - 2) * 0.014);
      box(p, alongZ ? 0.012 : step - 0.008, h, alongZ ? step - 0.008 : 0.012, c, alongZ ? at : u, y, alongZ ? u : at);
    }
  }
  function ropeCoil(p, x, y, z, r = 0.05) {
    for (let i = 0; i < 3; i++) mesh(p, geo(`coil${r}`, () => new THREE.TorusGeometry(r, 0.011, 4, 10).rotateX(Math.PI / 2)), tone(ROPE, i % 2 ? -0.05 : 0), x, y + 0.011 + i * 0.017, z);
  }
  // Fyrkantig spira där varje spån har sin egen ton. r är avståndet till hörnen.
  function shingleSpire(p, x, y, z, r, h, color, rows) {
    shingleCone(p, x, y, z, r, h, tone(color, -0.05), rows, 4);
    for (let side = 0; side < 4; side++) {
      const f = group3(p, x, y, z, side * Math.PI / 2);
      for (let i = 0; i < rows - 1; i++) {
        const low = (r * (1 - i / rows) + 0.012) * Math.SQRT1_2 + 0.003, high = r * (1 - (i + 1) / rows) * Math.SQRT1_2 + 0.003;
        const n = Math.max(2, Math.round(low * 2 / 0.066)), y1 = i * h / rows + 0.004, y2 = (i + 1) * h / rows;
        for (let k = 0; k < n; k++) {
          const a = -1 + 2 * (k + 0.05) / n, b = -1 + 2 * (k + 0.95) / n;
          surf(f, [[a * low, a * high], [b * low, b * high]].map(([u, v]) => [new THREE.Vector3(u, y1, low), new THREE.Vector3(v, y2, high)]), tone(color, ((i * 7 + k * 5 + side * 3) % 5 - 2) * 0.02), { snow: 0.9 });
        }
      }
    }
  }
  // Skiffertak i förband med nocken längs x. Varje skiffer har bara ovansida och framkant, så det går att lägga många.
  function slateRoof(p, w, d, rise, y, x, z, rows, cols, over, color = SPIRE, gable = LIME) {
    bigRoof(p, w, d, rise, y, tone(color, -0.02), gable, x, z, { over, end: 0.045, t: 0.014 });
    const rand = seeded(rows * 31 + cols), run = d / 2 + over, wide = w + 0.09, step = wide / cols, slope = rise / (d / 2);
    for (let side = 0; side < 2; side++) {
      const f = group3(p, x, y, z, side * Math.PI);
      for (let i = 0; i < rows; i++) {
        const z1 = (i + 1) / rows * run, z2 = i / rows * run, shift = i % 2 ? -0.5 : 0;
        for (let k = 0; k < cols + (i % 2); k++) {
          const a = Math.max(0, k + shift) * step - wide / 2 + 0.002, b = Math.min(cols, k + 1 + shift) * step - wide / 2 - 0.002;
          surf(f, [a, b].map(u => [new THREE.Vector3(u, rise - z1 * slope + 0.008, z1), new THREE.Vector3(u, rise - z1 * slope + 0.034, z1), new THREE.Vector3(u, rise - z2 * slope + 0.02, z2)]), tone(color, (rand() - 0.5) * 0.085), { snow: 0.92 });
        }
      }
    }
  }
  // Spetsbågefönster med blyinfattat färgat glas i djup stenomfattning
  function stainedWin(p, x, y, z, w, h, ry, glow, seed) {
    const g = group3(p, x, y, z, ry), apex = w * 0.78;
    const panes = ['#3f74c9', GLASS, '#c8402f', GLASS, '#3f9a6b', '#3f74c9', '#e08a2c'];
    gothicWin(g, 0, 0, 0, { w, h, trim: STONE_MID, glow, bar: DARK });
    for (let i = 0; i < 6; i++) tag(box(g, w / 2 - 0.007, h / 3 - 0.007, 0.026, panes[(i * 3 + seed) % 7], (i % 2 ? 1 : -1) * w / 4, Math.floor(i / 2) * h / 3 + 0.003), { glow });
    for (const s of [-1, 1]) strut(g, s * (w / 2 + 0.022), h - 0.008, 0.012, 0, h + apex + 0.03, 0.012, 0.018, STONE_LIGHT);
    box(g, w + 0.07, 0.016, 0.04, STONE_LIGHT, 0, -0.02);
  }
  // Hörnstenar: varannan lång åt var sitt håll. sx och sz säger åt vilket håll hörnet vetter.
  function quoins(p, x, z, sx, sz, y, n) {
    for (let i = 0; i < n; i++) {
      const a = i % 2 ? 0.075 : 0.045, b = i % 2 ? 0.045 : 0.075;
      box(p, a, 0.05, b, tone(STONE_MID, ((i * 7) % 5 - 2) * 0.018), x - sx * (a / 2 - 0.006), y + i * 0.062, z - sz * (b / 2 - 0.006));
    }
  }
  // Platt bit glas eller mörk fog, framsidan mot +z. Spetsig upptill om tip är sant.
  function pane(p, x1, y1, x2, y2, z, color, fx = {}, tip = false) {
    const m = (x1 + x2) / 2;
    return surf(p, [[x1, y1, tip ? m : x1], [x2, y1, tip ? m : x2]].map(([x, y, top]) => [new THREE.Vector3(x, y, z), new THREE.Vector3(top, y2, z)]), color, { snow: 0, ...fx });
  }
  // Högt gotiskt fönster med blyinfattat glas i rutor. Bara framsidan ritas, så många får plats på katedralen.
  const LEADED = ['#3f74c9', GLASS, '#c8402f', '#7fb0e8', GLASS, '#3f9a6b', '#e08a2c'];
  function lancet(p, x, y, z, w, h, ry, { glow = 0.6, rows = 3, cols = 2, seed = 0, hood = true } = {}) {
    const g = group3(p, x, y, z, ry), apex = w * 0.95;
    box(g, w + 0.026, h, 0.014, STONE_LIGHT);
    gablet(g, w + 0.026, apex + 0.016, 0.014, STONE_LIGHT, h);
    pane(g, -w / 2, 0, w / 2, h, 0.0085, DARK);
    pane(g, -w / 2, h, w / 2, h + apex, 0.0085, DARK, {}, true);
    const cw = w / cols, ch = h / rows;
    for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) pane(g, -w / 2 + k * cw + 0.004, i * ch + 0.004, -w / 2 + (k + 1) * cw - 0.004, (i + 1) * ch - 0.004, 0.011, LEADED[(i * 3 + k * 2 + seed) % 7], { glow });
    pane(g, -w / 2 + 0.008, h + 0.004, w / 2 - 0.008, h + apex - 0.012, 0.011, LEADED[(seed + 1) % 7], { glow }, true);
    box(g, w + 0.05, 0.014, 0.034, STONE_LIGHT, 0, -0.014);
    if (hood) for (const s of [-1, 1]) strut(g, s * (w / 2 + 0.02), h - 0.006, 0.01, 0, h + apex + 0.026, 0.01, 0.015, STONE_MID);
  }
  // Rosettfönster med färgade blad runt en gyllene mitt
  function petalRose(p, x, y, z, r, ry) {
    const g = group3(p, x, y, z, ry);
    disc(g, r + 0.028, 0.016, STONE_LIGHT, 0, 0, 0, 16);
    disc(g, r, 0.024, DARK, 0, 0, 0, 16);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, f = group3(g, 0, 0, 0.0135);
      f.rotation.z = a;
      pane(f, -r * 0.3, r * 0.42, r * 0.3, r * 0.93, 0, ['#c8402f', '#3f74c9', GLASS, '#3f74c9'][i % 4], { glow: 0.7 });
      pane(f, -r * 0.13, r * 0.38, r * 0.13, r * 0.16, 0.001, '#e08a2c', { glow: 0.7, double: true }, true);
    }
    tag(disc(g, r * 0.2, 0.032, GLASS, 0, 0, 0, 8), { glow: 0.8 });
  }
  // Fial: smal spets, med förgylld kula om knob är sant, på strävpelare och torn
  function pinnacle(p, x, y, z, w, h, knob = false) {
    box(p, w, h * 0.36, w, STONE_LIGHT, x, y, z);
    box(p, w + 0.014, 0.012, w + 0.014, STONE_MID, x, y + h * 0.36, z);
    tag(cone(p, w * 0.68, h * 0.62, STONE_LIGHT, x, y + h * 0.37, z, 4), { snow: 0.85 }).rotation.y = Math.PI / 4;
    if (knob) ball(p, w * 0.2, GOLD, x, y + h, z);
  }
  // Åttkantig svängd spira av skiffer. profile är [radie, höjd] nerifrån och upp.
  function slateSpire(p, x, y, z, profile, color, rows) {
    lathe(p, profile, tone(color, -0.05), x, y, z, 8);
    const top = profile[profile.length - 1][1], rand = seeded(rows * 17);
    const radius = h => { let i = 0; while (i < profile.length - 2 && h > profile[i + 1][1]) i++; const [r1, h1] = profile[i], [r2, h2] = profile[i + 1]; return r1 + (r2 - r1) * (h - h1) / (h2 - h1); };
    for (let side = 0; side < 8; side++) {
      const f = group3(p, x, y, z, (side + 0.5) * Math.PI / 4);
      for (let i = 0; i < rows - 1; i++) {
        const y1 = i * top / rows, y2 = (i + 1) * top / rows, c = Math.cos(Math.PI / 8), t = Math.tan(Math.PI / 8);
        const low = radius(y1) * c + 0.013, high = radius(y2) * c + 0.004, n = low * t * 2 > 0.1 ? 3 : low * t * 2 > 0.05 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const a = -1 + 2 * k / n + 0.04, b = -1 + 2 * (k + 1) / n - 0.04;
          surf(f, [a, b].map(u => [new THREE.Vector3(u * low * t, y1, low), new THREE.Vector3(u * high * t, y2, high)]), tone(color, (rand() - 0.5) * 0.085), { snow: 0.9 });
        }
      }
    }
  }
  function graveLight(p, x, z) {
    box(p, 0.026, 0.008, 0.026, IRON, x, 0.012, z);
    tag(box(p, 0.02, 0.03, 0.02, '#ffb347', x, 0.02, z), { glow: 1.5, snow: 0 });
    tag(cone(p, 0.02, 0.016, IRON, x, 0.05, z, 4), { snow: 0 });
  }
  function gravestone(p, x, z, ry, cross) {
    const s = group3(p, x, 0.012, z, ry);
    if (cross) {
      box(s, 0.022, 0.14, 0.02, STONE_MID);
      box(s, 0.085, 0.022, 0.02, STONE_MID, 0, 0.085);
    } else {
      box(s, 0.075, 0.08, 0.025, STONE_MID);
      disc(s, 0.0375, 0.025, STONE_MID, 0, 0.08, 0, 10);
    }
    box(s, 0.085, 0.012, 0.13, '#7fa04a', 0, 0, 0.075);
  }

  Object.assign(MODELS, {
    // Kyrka (2×1): vitkalkad landskyrka med spånklädd spira, vapenhus, kor med absid och kyrkogård med runsten
    church(g, anim) {
      const Z = -0.1, TX = -0.68;
      ground(g, 2, 1, '#8fae55', 31);
      // Tornet är öppet där klockan hänger
      box(g, 0.5, 0.06, 0.5, STONE_DARK, TX, 0, Z);
      box(g, 0.46, 0.72, 0.46, LIME, TX, 0, Z);
      box(g, 0.485, 0.022, 0.485, STONE_LIGHT, TX, 0.42, Z);
      box(g, 0.49, 0.028, 0.49, STONE_MID, TX, 0.71, Z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.125, 0.23, 0.125, LIME, TX + sx * 0.1675, 0.735, Z + sz * 0.1675);
      for (const s of [-1, 1]) {
        box(g, 0.46, 0.075, 0.06, LIME, TX, 0.94, Z + s * 0.2);
        box(g, 0.06, 0.075, 0.46, LIME, TX + s * 0.2, 0.94, Z);
        for (const e of [-1, 1]) {
          strut(g, TX + e * 0.105, 0.885, Z + s * 0.2, TX + e * 0.05, 0.945, Z + s * 0.2, 0.045, LIME);
          strut(g, TX + s * 0.2, 0.885, Z + e * 0.105, TX + s * 0.2, 0.945, Z + e * 0.05, 0.045, LIME);
        }
      }
      box(g, 0.34, 0.03, 0.03, WOOD, TX, 0.915, Z);
      const bell = mover(g, 'bell', TX, 0.915, Z);
      lathe(bell, [[0.085, -0.155], [0.08, -0.14], [0.058, -0.09], [0.05, -0.04], [0.025, -0.012], [0, -0.008]], '#d9a441', 0, 0, 0, 10);
      ball(bell, 0.018, IRON, 0, -0.155, 0);
      box(g, 0.51, 0.035, 0.51, STONE_LIGHT, TX, 1.012, Z);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(g, 0.035, 0.028, 0.02, STONE_MID, TX + (i - 2) * 0.1, 0.985, Z + s * 0.24);
      shingleSpire(g, TX, 1.047, Z, 0.36, 0.86, SPIRE, 11);
      // Ljudgluggar i spiran, hörnstenar och ankarslut
      for (let i = 0; i < 4; i++) {
        const f = group3(g, TX, 1.2, Z, i * Math.PI / 2);
        box(f, 0.075, 0.075, 0.09, LIME, 0, 0, 0.185);
        box(f, 0.042, 0.055, 0.012, DARK, 0, 0.01, 0.229);
        const cap = group3(f, 0, 0.075, 0.185, Math.PI / 2);
        tag(roof(cap, 0.115, 0.06, 0.1, tone(SPIRE, -0.04)), { snow: 0.9 });
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (sz > 0) quoins(g, TX + sx * 0.23, Z + sz * 0.23, sx, sz, 0.065, 10);
      for (let i = 0; i < 4; i++) {
        const f = group3(g, TX, 0, Z, i * Math.PI / 2);
        for (const s of [-1, 1]) {
          strut(f, s * 0.108, 0.745, 0.234, s * 0.108, 0.885, 0.234, 0.02, STONE_MID);
          strut(f, s * 0.108, 0.88, 0.234, 0, 0.965, 0.234, 0.02, STONE_MID);
        }
        box(f, 0.22, 0.05, 0.016, BEAM, 0, 0.738, 0.215);
      }
      for (const s of [-1, 1]) for (const q of [-1, 1]) strut(g, TX + s * 0.115 - 0.02, 0.36 - q * 0.022, Z + 0.236, TX + s * 0.115 + 0.02, 0.36 + q * 0.022, Z + 0.236, 0.008, IRON);
      ball(g, 0.03, GOLD, TX, 1.915, Z, 1);
      box(g, 0.02, 0.15, 0.02, GOLD, TX, 1.93, Z);
      box(g, 0.095, 0.02, 0.02, GOLD, TX, 2.015, Z);
      stainedWin(g, TX, 0.15, Z + 0.232, 0.07, 0.13, 0, 0.7, 2);
      // Solur i blått och guld
      disc(g, 0.078, 0.014, STONE_MID, TX, 0.575, Z + 0.234, 16);
      disc(g, 0.066, 0.02, '#2f5fa8', TX, 0.575, Z + 0.235, 16);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI / 2 + i * Math.PI / 6;
        cbox(g, 0.008, 0.02, 0.006, GOLD, TX + Math.sin(a) * 0.052, 0.575 + Math.cos(a) * 0.052, Z + 0.247).rotation.z = -a;
      }
      strut(g, TX, 0.6, Z + 0.246, TX + 0.018, 0.545, Z + 0.275, 0.009, GOLD);
      disc(g, 0.012, 0.012, GOLD, TX, 0.6, Z + 0.244, 8);
      gothicWin(g, TX - 0.232, 0.5, Z, { w: 0.05, h: 0.09, ry: -Math.PI / 2, trim: STONE_MID });
      gothicWin(g, TX, 0.5, Z - 0.232, { w: 0.05, h: 0.09, ry: Math.PI, trim: STONE_MID });

      // Långhuset
      box(g, 0.89, 0.06, 0.6, STONE_DARK, -0.02, 0, Z);
      box(g, 0.86, 0.5, 0.56, LIME, -0.03, 0, Z);
      for (const s of [-1, 1]) box(g, 0.86, 0.026, 0.026, STONE_LIGHT, -0.03, 0.455, Z + s * 0.285);
      slateRoof(g, 0.86, 0.56, 0.46, 0.5, -0.03, Z, 9, 13, 0.045);
      [-0.31, 0.29].forEach((x, i) => stainedWin(g, x, 0.17, Z + 0.282, 0.09, 0.16, 0, 0.8, i * 2));
      quoins(g, 0.4, Z + 0.28, 1, 1, 0.065, 6);
      // Rosettfönster i östra gaveln, ovanför koret, och järnkors på nocken
      roseWindow(g, 0.404, 0.79, Z, 0.045, Math.PI / 2, STONE_MID);
      for (const [x, y] of [[0.43, 0.97], [0.725, 0.72]]) {
        box(g, 0.013, 0.1, 0.013, IRON, x, y, Z);
        box(g, 0.013, 0.013, 0.06, IRON, x, y + 0.06, Z);
      }
      // Putsen har släppt här och var så att stenen syns
      for (const [x, y, k] of [[-0.42, 0.09, 0], [-0.17, 0.33, 1], [0.2, 0.09, 2]]) for (let i = 0; i < 4; i++) {
        box(g, 0.036 + (i * 3 + k) % 3 * 0.008, 0.024, 0.01, tone(STONE_MID, ((i * 5 + k) % 4 - 2) * 0.03), x + (i % 2) * 0.046 - (i > 1 ? 0.014 : 0), y + Math.floor(i / 2) * 0.029, Z + 0.281);
      }
      for (const x of [-0.31, -0.02, 0.27]) gothicWin(g, x, 0.19, Z - 0.282, { w: 0.075, h: 0.15, ry: Math.PI, trim: STONE_MID });
      // Strävpelare med sneda avtäckningar
      for (const s of [-1, 1]) for (const x of [-0.19, 0.18, 0.385]) {
        if (s > 0 && x < 0.3) continue;
        box(g, 0.055, 0.3, 0.07, LIME, x, 0, Z + s * 0.31);
        tag(cbox(g, 0.065, 0.02, 0.1, SPIRE, x, 0.315, Z + s * 0.31), { snow: 0.9 }).rotation.x = s * 0.6;
      }
      // Koret och absiden
      box(g, 0.35, 0.05, 0.46, STONE_DARK, 0.56, 0, Z);
      box(g, 0.34, 0.38, 0.42, LIME, 0.55, 0, Z);
      slateRoof(g, 0.32, 0.42, 0.33, 0.38, 0.55, Z, 7, 6, 0.04);
      cyl(g, 0.198, 0.198, 0.05, STONE_DARK, 0.72, 0, Z, 14);
      cyl(g, 0.18, 0.18, 0.31, LIME, 0.72, 0, Z, 14);
      shingleCone(g, 0.72, 0.31, Z, 0.215, 0.2, SPIRE, 4, 14);
      stainedWin(g, 0.55, 0.12, Z + 0.212, 0.075, 0.13, 0, 0.8, 3);
      cyl(g, 0.19, 0.19, 0.022, STONE_LIGHT, 0.72, 0.275, Z, 14);
      for (const a of [0.45, 1.22, 1.92, 2.7]) box(g, 0.022, 0.24, 0.022, STONE_LIGHT, 0.72 + Math.sin(a) * 0.18, 0.045, Z + Math.cos(a) * 0.18).rotation.y = a;
      gothicWin(g, 0.55, 0.13, Z - 0.212, { w: 0.06, h: 0.12, ry: Math.PI, trim: STONE_MID });
      for (const a of [0.9, Math.PI / 2, 2.24]) gothicWin(g, 0.72 + Math.sin(a) * 0.178, 0.11, Z + Math.cos(a) * 0.178, { w: 0.045, h: 0.1, ry: a, trim: STONE_MID, glow: 0.6 });

      // Vapenhuset
      const px = 0.02;
      box(g, 0.29, 0.04, 0.24, STONE_DARK, px, 0, 0.25);
      box(g, 0.26, 0.24, 0.22, LIME, px, 0, 0.25);
      slateRoof(group3(g, px, 0.24, 0.255, Math.PI / 2), 0.2, 0.26, 0.2, 0, 0, 0, 5, 4, 0.035);
      gothicDoor(g, px, 0.02, 0.364, 0.11, 0.13, STONE_MID);
      for (const y of [0.055, 0.105]) box(g, 0.095, 0.01, 0.012, IRON, px, y, 0.383);
      roseWindow(g, px, 0.3, 0.362, 0.026, 0, STONE_MID);
      for (const s of [-1, 1]) {
        quoins(g, px + s * 0.13, 0.36, s, 1, 0.04, 3);
        cyl(g, 0.011, 0.013, 0.13, STONE_LIGHT, px + s * 0.077, 0.03, 0.376, 7);
        box(g, 0.032, 0.014, 0.03, STONE_MID, px + s * 0.077, 0.16, 0.374);
      }
      box(g, 0.011, 0.075, 0.011, GOLD, px, 0.455, 0.365);
      box(g, 0.045, 0.011, 0.011, GOLD, px, 0.497, 0.365);
      for (const s of [-1, 1]) wallLantern(g, px + s * 0.108, 0.17, 0.385);
      for (let i = 0; i < 3; i++) box(g, 0.17 - i * 0.012, 0.012, 0.034, tone(STONE_LIGHT, i % 2 ? -0.05 : 0), px, 0.012, 0.405 + i * 0.037);

      // Kyrkogården: bogårdsmur, gravar, runsten och ett träd
      const wall = (x1, x2) => {
        const n = Math.round((x2 - x1) / 0.125), step = (x2 - x1) / n;
        for (let i = 0; i < n; i++) box(g, step - 0.006, 0.04 + (i * 5 % 3) * 0.007, 0.045, tone(STONE_MID, ((i * 7) % 5 - 2) * 0.02), x1 + (i + 0.5) * step, 0.01, 0.468);
      };
      wall(-0.985, -0.15);
      wall(0.19, 0.985);
      gravestone(g, -0.27, 0.27, 0.08, false);
      gravestone(g, -0.84, 0.24, 0.1, true);
      gravestone(g, 0.33, 0.29, -0.06, true);
      gravestone(g, 0.47, 0.27, 0.05, false);
      for (const [x, z, c] of [[-0.29, 0.38, RED], [-0.25, 0.385, GOLD], [0.45, 0.375, '#f6f1e2'], [0.49, 0.38, '#c86fa8']]) tag(ball(g, 0.016, c, x, 0.032, z), { snow: 0.3 });
      const rune = group3(g, -0.52, 0.01, 0.32, 0.12);
      loft(rune, [[0.095, 0], [0.1, 0.12], [0.07, 0.23], [0.025, 0.27]].map(([r, y]) => [[-1, 1], [-1, -1], [1, -1], [1, 1]].map(([a, b]) => new THREE.Vector3(a * r + y * 0.05, y, b * 0.028))), '#a9aca6');
      // Ormslingan med runor, målad i rött
      const snake = Array.from({ length: 15 }, (_, i) => {
        const a = 3.75 - i * 0.375;
        return [0.008 + Math.cos(a) * 0.062 + Math.sin(a) * 0.012, 0.125 + Math.sin(a) * 0.088];
      });
      for (let i = 0; i < 14; i++) strut(rune, ...snake[i], 0.029, ...snake[i + 1], 0.029, 0.013, '#b5301f');
      for (let i = 0; i < 4; i++) box(rune, 0.008, 0.03, 0.008, '#b5301f', -0.024 + i * 0.02, 0.085 + (i % 2) * 0.012, 0.028);
      strut(rune, -0.02, 0.15, 0.029, 0.035, 0.165, 0.029, 0.009, '#b5301f');
      // Grindstolpar med öppna järngrindar, gravljus, blommor, bänk och murgröna på tornet
      for (const s of [-1, 1]) {
        const gx = px + s * 0.155;
        box(g, 0.055, 0.125, 0.055, STONE_MID, gx, 0, 0.465);
        box(g, 0.068, 0.014, 0.068, STONE_LIGHT, gx, 0.125, 0.465);
        ball(g, 0.024, STONE_LIGHT, gx, 0.158, 0.465, 1);
        const leaf = group3(g, gx - s * 0.03, 0.02, 0.445, s > 0 ? Math.PI / 2 + 0.25 : Math.PI / 2 - 0.25);
        for (const y of [0.01, 0.068]) box(leaf, 0.085, 0.008, 0.008, IRON, 0.045, y);
        for (let i = 0; i < 4; i++) box(leaf, 0.007, 0.095, 0.007, IRON, 0.008 + i * 0.024, 0);
      }
      for (const [x, z] of [[-0.31, 0.375], [-0.8, 0.345], [0.37, 0.385], [-0.4, 0.4]]) graveLight(g, x, z);
      const petals = [RED, '#f6f1e2', '#c86fa8', GOLD, '#7a68c8'];
      for (let i = 0; i < 9; i++) {
        const x = i < 4 ? -0.61 + i * 0.055 : 0.27 + (i - 4) * 0.085, z = i < 4 ? 0.4 + (i % 2) * 0.016 : 0.4 + (i % 2) * 0.014;
        tag(ball(g, 0.024, '#5f9a3c', x, 0.03, z), { snow: 0.4 });
        tag(ball(g, 0.017, petals[i % 5], x, 0.058, z), { snow: 0.3 });
      }
      bench(g, 0.62, 0.2);
      for (let i = 0; i < 13; i++) {
        const y = 0.03 + i * 0.027, wide = 0.075 * (1 - i / 17);
        tag(ball(g, 0.036 - i * 0.0011, tone('#4f8a35', ((i * 7) % 5 - 2) * 0.025), TX - 0.2 + ((i * 5) % 7 / 3 - 1) * wide + wide * 0.5, y, Z + 0.236), { snow: 0.5 }).scale.z = 0.5;
      }
      parkTree(g, 0.83, 0.29, 0.85);
      bush(g, -0.93, 0.37, 0.04);
      bush(g, 0.64, 0.4, 0.035);
    },

    // Katedral (2×3): västtorn med spira, långhus med sidoskepp och strävbågar, tvärskepp med rosettfönster, kor med absid
    cathedral(g, anim) {
      const slate = '#4a6178', ashlar = '#d5d0c4', T = 0.8, H = 2.12;
      ground(g, 2, 3, '#8cb35a', 71);
      const each = f => { for (const s of [-1, 1]) f(s); };
      const roofZ = (w, len, rise, y, x, z, rows, cols, over) => slateRoof(group3(g, x, y, z, Math.PI / 2), len, w, rise, 0, 0, 0, rows, cols, over, slate, ashlar);

      // Långhuset med krön, förgylld nock och högfönster
      const nz = -0.065, nl = 1.23;
      box(g, 0.6, 0.07, nl + 0.04, STONE_DARK, 0, 0, nz);
      box(g, 0.56, 1.21, nl, ashlar, 0, 0.05, nz);
      blocks(g, 0.56, 0.5, nl, 0.72, 0, nz, ashlar, 8, 501);
      roofZ(0.56, nl, 0.44, 1.26, 0, nz, 8, 11, 0.045);
      for (let i = 0; i < 13; i++) tag(cone(g, 0.013, 0.055, GOLD, 0, 1.735, 0.46 - i * 0.068, 4), { snow: 0 });
      each(s => {
        box(g, 0.024, 0.026, 0.9, STONE_LIGHT, s * 0.287, 1.2, 0.1);
        for (let i = 0; i < 4; i++) lancet(g, s * 0.282, 0.86, 0.45 - i * 0.2, 0.075, 0.2, s * Math.PI / 2, { seed: i * 2, glow: 0.65, rows: 2, hood: false });
      });

      // Sidoskeppen, strävpelarna med fialer och dubbla strävbågar
      const az = 0.105, al = 0.89;
      each(s => {
        box(g, 0.27, 0.07, al + 0.04, STONE_DARK, s * 0.385, 0, az);
        box(g, 0.23, 0.62, al, ashlar, s * 0.395, 0.05, az);
        blocks(g, 0.23, 0.55, al, 0.08, s * 0.395, az, ashlar, 6, 510 + s);
        roofZ(0.23, al, 0.19, 0.67, s * 0.395, az, 3, 9, 0.03);
        box(g, 0.02, 0.024, al, STONE_LIGHT, s * 0.514, 0.625, az);
        for (let i = 0; i < 4; i++) lancet(g, s * 0.512, 0.2, 0.45 - i * 0.2, 0.085, 0.26, s * Math.PI / 2, { seed: i * 3 + 1, glow: 0.55, hood: false });
        lancet(g, s * 0.395, 0.2, 0.553, 0.09, 0.27, 0, { seed: 4, glow: 0.6 });
        for (const z of [0.35, 0.15, -0.05, -0.25]) {
          box(g, 0.13, 0.3, 0.075, STONE_MID, s * 0.55, 0, z);
          tag(cbox(g, 0.1, 0.018, 0.085, STONE_LIGHT, s * 0.585, 0.32, z), { snow: 0.85 }).rotation.z = -s * 0.75;
          box(g, 0.075, 0.6, 0.065, STONE_MID, s * 0.53, 0.28, z);
          pinnacle(g, s * 0.53, 0.87, z, 0.06, 0.26);
          tag(strut(g, s * 0.52, 0.84, z, s * 0.285, 1.14, z, 0.034, STONE_LIGHT), { snow: 0.8 });
          strut(g, s * 0.52, 0.7, z, s * 0.285, 0.98, z, 0.024, STONE_MID);
          // Vattenkastare
          strut(g, s * 0.565, 0.8, z, s * 0.635, 0.825, z, 0.022, STONE_DARK);
        }
      });

      // Tvärskeppet
      const tz = -0.51;
      each(s => {
        const tx = s * 0.56, out = s * Math.PI / 2;
        box(g, 0.6, 0.07, 0.38, STONE_DARK, tx, 0, tz);
        box(g, 0.56, 0.94, 0.34, ashlar, tx, 0.05, tz);
        blocks(g, 0.56, 0.88, 0.34, 0.08, tx, tz, ashlar, 7, 520 + s);
        slateRoof(g, 0.56, 0.34, 0.34, 0.99, tx, tz, 6, 6, 0.04, slate, ashlar);
        petalRose(g, s * 0.846, 0.72, tz, 0.1, out);
        for (const k of [-1, 0, 1]) lancet(g, s * 0.842, 0.14, tz + k * 0.085, 0.048, 0.24, out, { cols: 1, seed: 3 + k * 2, hood: false });
        for (const x of [0.47, 0.67]) {
          lancet(g, s * x, 0.3, tz + 0.172, 0.08, 0.34, 0, { rows: 4, seed: Math.round(x * 10), glow: 0.6 });
          lancet(g, s * x, 0.3, tz - 0.172, 0.08, 0.34, Math.PI, { rows: 4, seed: Math.round(x * 10) + 2, glow: 0.5 });
        }
        box(g, 0.02, 0.022, 0.35, STONE_LIGHT, s * 0.844, 0.52, tz);
        for (const z of [tz - 0.175, tz + 0.175]) {
          box(g, 0.085, 0.46, 0.085, STONE_MID, s * 0.85, 0, z);
          box(g, 0.07, 0.46, 0.07, STONE_MID, s * 0.85, 0.46, z);
          box(g, 0.095, 0.016, 0.095, STONE_LIGHT, s * 0.85, 0.46, z);
          pinnacle(g, s * 0.85, 0.92, z, 0.06, 0.27);
        }
        flag(g, s * 0.66, 1.34, tz, s > 0 ? RED : '#2f62b8');
      });

      // Koret och absiden
      box(g, 0.56, 0.07, 0.4, STONE_DARK, 0, 0, -0.84);
      box(g, 0.52, 0.83, 0.34, ashlar, 0, 0.05, -0.85);
      roofZ(0.52, 0.34, 0.36, 0.88, 0, -0.85, 6, 4, 0.04);
      cyl(g, 0.33, 0.34, 0.07, STONE_DARK, 0, 0, -1.0, 6);
      cyl(g, 0.3, 0.3, 0.83, ashlar, 0, 0.05, -1.0, 6);
      cyl(g, 0.315, 0.315, 0.026, STONE_LIGHT, 0, 0.83, -1.0, 6);
      shingleCone(g, 0, 0.88, -1.0, 0.33, 0.4, slate, 7, 6);
      ball(g, 0.022, GOLD, 0, 1.295, -1.0, 1);
      each(s => {
        lancet(g, s * 0.263, 0.26, -0.79, 0.08, 0.34, s * Math.PI / 2, { rows: 4, seed: 3 });
        for (const deg of [90, 150]) {
          const a = s * deg * Math.PI / 180;
          lancet(g, Math.sin(a) * 0.263, 0.26, -1.0 + Math.cos(a) * 0.263, 0.095, 0.36, a, { rows: 4, seed: deg, glow: 0.65 });
        }
        for (const [x, z] of [[0.275, -0.88], [0.27, -1.155]]) {
          box(g, 0.06, 0.7, 0.06, STONE_MID, s * x, 0, z);
          pinnacle(g, s * x, 0.7, z, 0.052, 0.24);
        }
      });
      box(g, 0.06, 0.7, 0.06, STONE_MID, 0, 0, -1.31);
      pinnacle(g, 0, 0.7, -1.31, 0.052, 0.24);
      // Takryttaren på korsningen
      cyl(g, 0.07, 0.08, 0.16, STONE_LIGHT, 0, 1.62, tz, 8);
      for (let i = 0; i < 4; i++) box(g, 0.03, 0.08, 0.17, DARK, 0, 1.665, tz).rotation.y = i * Math.PI / 4;
      slateSpire(g, 0, 1.78, tz, [[0.1, 0], [0.07, 0.1], [0, 0.52]], slate, 7);
      ball(g, 0.02, GOLD, 0, 2.31, tz, 1);

      // Västtornet: hörnsträvor i tre steg, gesimser, klocka, ljudgluggar och krön
      box(g, 0.56, 0.08, 0.56, STONE_DARK, 0, 0, T);
      box(g, 0.52, H, 0.52, STONE, 0, 0, T);
      blocks(g, 0.52, H - 0.1, 0.52, 0.08, 0, T, STONE, 18, 541);
      for (const y of [0.7, 1.36, 1.63]) {
        box(g, 0.56, 0.026, 0.56, STONE_LIGHT, 0, y, T);
        box(g, 0.54, 0.014, 0.54, STONE_MID, 0, y - 0.014, T);
      }
      each(sx => each(sz => {
        const x = sx * 0.262, z = T + sz * 0.262;
        [[0.105, 0, 0.7], [0.088, 0.7, 0.66], [0.07, 1.36, 0.46]].forEach(([w, y, h]) => {
          box(g, w, h, w, STONE_MID, x, y, z);
          box(g, w + 0.016, 0.018, w + 0.016, STONE_LIGHT, x, y + h - 0.018, z);
        });
        pinnacle(g, x, 1.82, z, 0.056, 0.26);
      }));
      box(g, 0.58, 0.05, 0.58, STONE_MID, 0, H, T);
      for (let i = 0; i < 4; i++) {
        const f = group3(g, 0, 0, T, i * Math.PI / 2);
        for (let k = 0; k < 5; k++) {
          box(f, 0.03, 0.026, 0.022, STONE_LIGHT, (k - 2) * 0.1, H - 0.028, 0.272);
          box(f, 0.05, 0.075, 0.035, STONE_LIGHT, (k - 2) * 0.09, H + 0.05, 0.272);
        }
        pinnacle(f, 0.262, H + 0.05, 0.262, 0.068, 0.36, true);
        // Parade ljudgluggar med snedställda luckor
        for (const s of [-1, 1]) {
          lancet(f, s * 0.085, 1.7, 0.262, 0.085, 0.24, 0, { rows: 1, cols: 1, glow: 0, seed: 0 });
          pane(f, s * 0.085 - 0.042, 1.7, s * 0.085 + 0.042, 1.94, 0.274, DARKGLASS);
          pane(f, s * 0.085 - 0.042, 1.94, s * 0.085 + 0.042, 2.02, 0.274, DARKGLASS, {}, true);
          for (let k = 0; k < 4; k++) surf(f, [-0.04, 0.04].map(u => [new THREE.Vector3(s * 0.085 + u, 1.722 + k * 0.055, 0.292), new THREE.Vector3(s * 0.085 + u, 1.75 + k * 0.055, 0.275)]), STONE_MID, { snow: 0 });
        }
        if (i !== 2) {
          disc(f, 0.098, 0.018, STONE_LIGHT, 0, 1.505, 0.266, 16);
          disc(f, 0.083, 0.026, '#24487f', 0, 1.505, 0.266, 16);
          for (let k = 0; k < 12; k++) {
            const a = k * Math.PI / 6;
            pane(f, Math.sin(a) * 0.067 - 0.005, 1.505 + Math.cos(a) * 0.067 - 0.005, Math.sin(a) * 0.067 + 0.005, 1.505 + Math.cos(a) * 0.067 + 0.005, 0.281, GOLD);
          }
          strut(f, 0, 1.505, 0.284, 0.03, 1.535, 0.284, 0.011, GOLD);
          strut(f, 0, 1.505, 0.284, -0.012, 1.56, 0.284, 0.008, GOLD);
        }
        if (i % 2) lancet(f, 0, 0.84, 0.262, 0.12, 0.34, 0, { rows: 4, seed: i, glow: 0.55 });
      }
      slateSpire(g, 0, H + 0.05, T, [[0.245, 0], [0.215, 0.07], [0.18, 0.2], [0.125, 0.48], [0.07, 0.8], [0.03, 1.02], [0, 1.12]], '#5b6b7b', 15);
      for (let i = 0; i < 4; i++) {
        const f = group3(g, 0, H + 0.2, T, i * Math.PI / 2);
        box(f, 0.07, 0.1, 0.07, STONE_LIGHT, 0, 0, 0.17);
        pane(f, -0.022, 0.012, 0.022, 0.085, 0.2065, DARK);
        const cap = group3(f, 0, 0.1, 0.165, Math.PI / 2);
        tag(roof(cap, 0.1, 0.08, 0.095, slate), { snow: 0.9 });
      }
      ball(g, 0.034, GOLD, 0, H + 1.18, T, 1);
      box(g, 0.02, 0.17, 0.02, GOLD, 0, H + 1.19, T);
      box(g, 0.1, 0.02, 0.02, GOLD, 0, H + 1.28, T);

      // Västfasaden: stora fönstret, tre stenfigurer och trappstegsportal
      const F = T + 0.262;
      each(s => lancet(g, s * 0.05, 0.86, F, 0.088, 0.3, 0, { rows: 4, seed: s + 2, glow: 0.85, hood: false }));
      petalRose(g, 0, 1.25, F + 0.004, 0.052, 0);
      each(s => strut(g, s * 0.112, 1.14, F + 0.008, 0, 1.345, F + 0.008, 0.02, STONE_LIGHT));
      box(g, 0.35, 0.15, 0.014, STONE_LIGHT, 0, 0.54, F);
      for (const x of [-0.11, 0, 0.11]) {
        pane(g, x - 0.043, 0.552, x + 0.043, 0.645, F + 0.0085, '#77756e');
        pane(g, x - 0.043, 0.645, x + 0.043, 0.685, F + 0.0085, '#77756e', {}, true);
        box(g, 0.06, 0.014, 0.036, STONE_MID, x, 0.548, F + 0.016);
        cyl(g, 0.017, 0.024, 0.066, STONE_LIGHT, x, 0.562, F + 0.022, 6);
        ball(g, 0.0155, '#efe9da', x, 0.64, F + 0.022);
        box(g, 0.024, 0.009, 0.024, GOLD, x, 0.652, F + 0.022);
      }
      [[0.27, 0.27, 0.02, STONE_MID], [0.225, 0.245, 0.045, STONE_LIGHT], [0.18, 0.22, 0.066, STONE_MID]].reverse().forEach(([w, h, d, c], i) => {
        each(s => box(g, 0.024, h, 0.03 + (2 - i) * 0.02 - 0.01, c, s * (w / 2 - 0.012), 0.05, F + 0.012 + i * 0.012));
        each(s => strut(g, s * (w / 2 - 0.012), h + 0.045, F + 0.012 + i * 0.016, 0, h + 0.05 + w * 0.62, F + 0.012 + i * 0.016, 0.024, c));
      });
      gothicDoor(g, 0, 0.06, F, 0.12, 0.19, STONE_LIGHT);
      tag(disc(g, 0.02, 0.02, GOLD, 0, 0.3, F + 0.02, 8), { glow: 0.3 });
      ball(g, 0.018, GOLD, 0, 0.51, F + 0.04, 1);
      each(s => {
        cyl(g, 0.012, 0.014, 0.2, STONE_LIGHT, s * 0.15, 0.05, F + 0.035, 7);
        box(g, 0.036, 0.018, 0.036, STONE_MID, s * 0.15, 0.25, F + 0.035);
        torch(g, anim, s * 0.2, 0.012, F + 0.075);
      });
      for (let i = 0; i < 3; i++) box(g, 0.32 - i * 0.05, 0.016, 0.12 - i * 0.03, i % 2 ? STONE_LIGHT : STONE_MID, 0, 0.012 + i * 0.016, F + 0.06 - i * 0.015);
      banner(g, -0.163, 1.3, F + 0.012, RED);
      banner(g, 0.163, 1.3, F + 0.012, '#2f62b8');

      // Bogårdsmuren med stiglucka
      const wall = (x1, z1, x2, z2) => {
        const len = Math.hypot(x2 - x1, z2 - z1), a = -Math.atan2(z2 - z1, x2 - x1), w = group3(g, (x1 + x2) / 2, 0.012, (z1 + z2) / 2, a);
        box(w, len, 0.085, 0.045, STONE_MID);
        const n = Math.round(len / 0.24);
        for (let i = 0; i < n; i++) tag(box(w, len / n - 0.008, 0.02, 0.062, tone(STONE_LIGHT, ((i * 5) % 3 - 1) * 0.02), -len / 2 + (i + 0.5) * len / n, 0.085), { snow: 0.85 });
      };
      const X = 0.96, N = -1.46, S = 1.455;
      wall(-X, S, -0.18, S); wall(0.18, S, X, S); wall(-X, N, X, N); wall(-X, N, -X, S); wall(X, N, X, S);
      for (const [x, z] of [[-X, S], [X, S], [-X, N], [X, N], [-0.18, S], [0.18, S], [-X, 0], [X, 0]]) {
        box(g, 0.07, 0.14, 0.07, STONE_MID, x, 0.012, z);
        tag(cone(g, 0.056, 0.06, STONE_LIGHT, x, 0.152, z, 4), { snow: 0.85 }).rotation.y = Math.PI / 4;
      }
      const LZ = 1.4;
      each(sx => {
        each(sz => box(g, 0.032, 0.3, 0.032, WOOD, sx * 0.115, 0.012, LZ + sz * 0.055));
        strut(g, sx * 0.115, 0.22, LZ + 0.055, sx * 0.05, 0.3, LZ + 0.055, 0.02, WOOD);
      });
      each(sz => box(g, 0.27, 0.03, 0.03, BEAM, 0, 0.3, LZ + sz * 0.055));
      slateRoof(group3(g, 0, 0.33, LZ, Math.PI / 2), 0.09, 0.27, 0.13, 0, 0, 0, 4, 2, 0.02, '#6f6254', BEAM);
      // Gång av stenplattor
      for (let i = 0; i < 8; i++) box(g, 0.075, 0.008, 0.055, tone('#d4cdb8', ((i * 7) % 5 - 2) * 0.02), (i % 2 ? 1 : -1) * 0.042, 0.012, 1.215 + Math.floor(i / 2) * 0.064);

      // Kyrkogården
      [[0.5, 1.2, 0.1, 0], [0.8, 1.02, -0.1, 1], [0.8, 0.68, 0.1, 1], [0.8, 0.2, 0.05, 0], [0.8, -0.1, 0, 1],
        [-0.8, 1.0, 0.1, 0], [-0.8, 0.68, -0.1, 1], [-0.8, 0.25, -0.1, 0], [-0.8, -0.08, 0, 1]].forEach(([x, z, a, cross]) => gravestone(g, x, z, a, cross));
      box(g, 0.11, 0.055, 0.19, STONE, 0.66, 0.012, 0.68);
      tag(box(g, 0.125, 0.016, 0.205, STONE_LIGHT, 0.66, 0.067, 0.68), { snow: 0.85 });
      for (const [x, z] of [[0.56, 1.29], [-0.72, 1.08], [0.71, 0.75], [-0.55, 0.98]]) graveLight(g, x, z);
      const petals = [RED, '#f6f1e2', '#c86fa8', GOLD, '#7a68c8'];
      for (let i = 0; i < 8; i++) {
        const x = (i % 2 ? 1 : -1) * (0.3 + Math.floor(i / 2) * 0.052), z = 1.385 - (i % 3) * 0.018;
        tag(ball(g, 0.024, '#5f9a3c', x, 0.03, z), { snow: 0.4 });
        tag(ball(g, 0.017, petals[(i * 3) % 5], x, 0.058, z), { snow: 0.3 });
      }
      // Stenkors på trappsteg
      box(g, 0.17, 0.03, 0.17, STONE_MID, -0.42, 0.012, 1.2);
      box(g, 0.11, 0.03, 0.11, STONE, -0.42, 0.042, 1.2);
      box(g, 0.032, 0.25, 0.032, STONE_LIGHT, -0.42, 0.072, 1.2);
      box(g, 0.12, 0.032, 0.032, STONE_LIGHT, -0.42, 0.235, 1.2);
      mesh(g, geo('crossRing', () => new THREE.TorusGeometry(0.038, 0.009, 4, 12)), STONE_LIGHT, -0.42, 0.251, 1.2);
      bench(g, 0.36, 1.12, 0.1);
      const yew = (x, z, s) => {
        cyl(g, 0.02 * s, 0.028 * s, 0.12 * s, '#5a3418', x, 0.012, z, 6);
        [[0.12, 0.3, 0.1], [0.095, 0.26, 0.24], [0.06, 0.2, 0.38]].forEach(([r, h, y], i) => tag(cone(g, r * s, h * s, tone('#2f6b34', i * 0.025), x, y * s, z, 7), { snow: 0.8, sway: 0.02, base: 0.15 }));
      };
      yew(0.66, -1.12, 1.15);
      yew(-0.66, -1.12, 1.05);
      yew(0.82, -0.86, 0.85);
      parkTree(g, 0.78, 1.26, 0.8);
      parkTree(g, -0.78, 1.26, 0.7, '#4fa738');
      for (const [x, z] of [[-0.6, 0.6], [0.62, 0.5], [0.4, -1.38], [-0.42, -1.38], [0.88, 0.42], [-0.88, 0.45]]) bush(g, x, z, 0.042);
      // Murgröna på tvärskeppet
      for (let i = 0; i < 12; i++) tag(ball(g, 0.036 - i * 0.0011, tone('#4f8a35', ((i * 7) % 5 - 2) * 0.025), 0.76 - ((i * 5) % 7) * 0.012 * (1 - i / 14), 0.04 + i * 0.034, tz + 0.18), { snow: 0.5 }).scale.z = 0.5;
    },

    // Hamn (2×1): två smala magasin med gaveln mot vattnet, kaj och en trampkran där hjulet drar upp lasten
    harbor(g, anim) {
      ground(g, 2, 1, '#b9a57a', 47);
      // Kajen: låga plankor, för folk går på markhöjd
      for (let i = 0; i < 24; i++) box(g, 0.077, 0.02, 0.345, tone('#a8713d', ((i * 7) % 5 - 2) * 0.02), -0.949 + i * 0.0825, 0.012, 0.315);
      box(g, 1.98, 0.045, 0.03, WOOD, 0, 0, 0.482);
      for (let i = 0; i < 7; i++) {
        const x = -0.93 + i * 0.31;
        cyl(g, 0.028, 0.03, 0.14, WOOD, x, 0, 0.455, 7);
        cyl(g, 0.031, 0.031, 0.01, tone(WOOD, 0.1), x, 0.138, 0.455, 7);
        if (i % 2) for (const y of [0.07, 0.088]) cyl(g, 0.035, 0.035, 0.014, ROPE, x, y, 0.455, 8);
      }

      // Magasinen: brädväggar, varuluckor i varje våning och hissbom i gaveln
      const store = (x, color, h, trim, seed) => {
        const w = 0.45, front = 0.13, back = -0.45, mid = (front + back) / 2, d = front - back;
        box(g, w + 0.02, 0.05, d + 0.03, STONE_DARK, x, 0, mid);
        box(g, w, h, d, tone(color, -0.05), x, 0.01, mid);
        for (const z of [front + 0.004, back - 0.004]) boards(g, x - w / 2, x + w / 2, 8, 0.05, h - 0.04, z, color);
        for (const s of [-1, 1]) boards(g, back, front, 9, 0.05, h - 0.04, x + s * (w / 2 + 0.002), color, true);
        gableRoof(g, w, d, 0.36, h, TILE, color, x, mid, { rows: 4, cols: 6, over: 0.02 });
        for (const s of [-1, 1]) {
          box(g, 0.026, h - 0.02, 0.026, trim, x + s * (w / 2 - 0.01), 0.04, front + 0.006);
          strut(g, x + s * (w / 2 + 0.012), h - 0.015, front + 0.055, x, h + 0.372, front + 0.055, 0.026, trim);
        }
        box(g, w, 0.024, 0.02, trim, x, h * 0.52, front + 0.012);
        box(g, w, 0.024, 0.02, trim, x, h - 0.01, front + 0.012);
        // Port nere, lucka på övervåningen med gods innanför, liten lucka under nocken
        gate(g, x, 0.02, front + 0.012, 0.11, 0.155, trim);
        box(g, 0.13, 0.13, 0.012, DARK, x, h * 0.52 + 0.04, front + 0.009);
        for (const s of [-1, 1]) {
          const leaf = group3(g, x + s * 0.066, h * 0.52 + 0.035, front + 0.014, s > 0 ? -0.55 : 0.55 + Math.PI);
          box(leaf, 0.07, 0.14, 0.012, trim, 0.035);
          for (const y of [0.03, 0.1]) box(leaf, 0.062, 0.01, 0.016, IRON, 0.035, y);
        }
        if (seed) for (const [dx, y] of [[-0.03, 0], [0.032, 0], [0, 0.05]]) ball(g, 0.033, y ? '#ecdfbc' : '#e3d4ae', x + dx, h * 0.52 + 0.07 + y, front + 0.012);
        else crate(g, x, front + 0.002, 0.075, h * 0.52 + 0.04, 0.1);
        win(g, x, h + 0.09, front + 0.014, { w: 0.055, h: 0.07, trim, glass: GLASS, glow: 0.6 });
        for (const s of [-1, 1]) win(g, x + s * 0.145, 0.12, front + 0.014, { w: 0.045, h: 0.06, trim, glass: GLASS, glow: 0.5 });
        // Hissbommen med block, rep och krok
        box(g, 0.032, 0.032, 0.2, WOOD, x, h + 0.225, front + 0.05);
        disc(g, 0.024, 0.018, IRON, x, h + 0.205, front + 0.13, 8);
        box(g, 0.007, 0.16, 0.007, ROPE, x, h + 0.035, front + 0.13);
        box(g, 0.02, 0.022, 0.012, IRON, x, h + 0.018, front + 0.13);
      };
      store(-0.715, OCHRE, 0.56, WHITE, 1);
      store(-0.225, FALU_RED, 0.5, WHITE, 0);
      box(g, 0.018, 0.018, 0.12, WOOD, -0.225, 0.32, 0.18);

      // Trampkranen: hjulet är vänt mot kajen och bommen går snett ut över kanten
      const cx = 0.42, cz = -0.14;
      box(g, 0.68, 0.03, 0.42, STONE_MID, cx, 0, cz);
      for (const s of [-1, 1]) {
        for (const z of [-0.16, 0.16]) {
          strut(g, cx + s * 0.29, 0.02, cz + z, cx + s * 0.17, 0.68, cz + z, 0.05, WOOD);
          box(g, 0.08, 0.035, 0.08, STONE_LIGHT, cx + s * 0.29, 0.025, cz + z);
        }
        strut(g, cx + s * 0.265, 0.14, cz - 0.16, cx + s * 0.2, 0.52, cz + 0.16, 0.026, BEAM);
        strut(g, cx + s * 0.265, 0.14, cz + 0.16, cx + s * 0.2, 0.52, cz - 0.16, 0.026, BEAM);
      }
      box(g, 0.44, 0.045, 0.38, BEAM, cx, 0.66, cz);
      for (const s of [-1, 1]) box(g, 0.5, 0.05, 0.035, WOOD, cx, 0.655, cz + s * 0.175);
      shingleRoof(g, 0.36, 0.34, 0.2, 0.725, TILE, WOOD_LIGHT, cx, cz, { rows: 4, cols: 5, over: 0.045 });
      box(g, 0.05, 0.05, 0.42, WOOD, cx, 0.305, cz);
      const wheel = mover(g, 'tread', cx, 0.33, cz + 0.02);
      for (const z of [-0.07, 0.07]) {
        mesh(wheel, geo('treadRim', () => new THREE.TorusGeometry(0.248, 0.02, 4, 20)), WOOD_LIGHT, 0, 0, z);
        for (let i = 0; i < 4; i++) cbox(wheel, 0.026, 0.47, 0.018, BEAM, 0, 0, z).rotation.z = i * Math.PI / 4;
        disc(wheel, 0.05, 0.03, WOOD, 0, 0, z, 8);
      }
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10;
        cbox(wheel, 0.074, 0.012, 0.13, tone('#8a5528', i % 2 ? 0.03 : -0.02), Math.sin(a) * 0.236, Math.cos(a) * 0.236).rotation.z = -a;
      }
      const tip = [0.84, 1.2, 0.28];
      strut(g, cx + 0.05, 0.69, cz + 0.11, ...tip, 0.05, BEAM);
      strut(g, cx - 0.17, 0.92, cz, ...tip, 0.012, ROPE);
      strut(g, cx + 0.1, 0.5, cz + 0.17, cx + 0.215, 0.905, cz + 0.225, 0.03, WOOD);
      disc(g, 0.042, 0.026, '#5a3418', tip[0], tip[1], tip[2] + 0.03, 10);
      disc(g, 0.014, 0.05, IRON, tip[0], tip[1], tip[2] + 0.03, 6);
      const rope = mover(g, 'rope', tip[0], tip[1], tip[2]);
      box(rope, 0.009, 1, 0.009, ROPE, 0, -1);
      rope.scale.y = CRANE_DROP.harbor[0];
      const load = mover(g, 'load', tip[0], tip[1] - 0.22, tip[2]);
      box(load, 0.024, 0.03, 0.018, IRON, 0, -0.03);
      for (const s of [-1, 1]) strut(load, 0, -0.02, 0, s * 0.062, -0.085, 0, 0.008, ROPE);
      box(load, 0.14, 0.11, 0.12, '#b7793a', 0, -0.195);
      for (const y of [-0.19, -0.108]) box(load, 0.15, 0.018, 0.13, '#8a5a2b', 0, y);

      // Gods och liv på kajen
      barrel(g, 0.3, 0.27, 0.03, 1.1);
      barrel(g, 0.4, 0.24, 0.03, 1.1);
      barrel(g, 0.36, 0.33, 0.03, 0.9);
      crate(g, 0.56, 0.24, 0.1, 0.03, 0.2);
      crate(g, 0.57, 0.24, 0.075, 0.125, 0.7);
      sackAt(g, -0.93, 0.3, '#e3d4ae', 0.03);
      sackAt(g, -0.86, 0.33, '#d3c090', 0.03);
      ropeCoil(g, 0.16, 0.032, 0.37);
      basket(g, -0.5, 0.36, 0.03, '#aeb9bf', 6);
      // Tygbalar från andra sidan havet
      for (const [y, c, a] of [[0.03, '#4f78b8', 0.1], [0.075, '#c4452f', -0.12]]) {
        const bale = group3(g, 0.93, y, -0.3, a);
        cbox(bale, 0.09, 0.045, 0.2, c, 0, 0.022);
        for (const z of [-0.05, 0.05]) cbox(bale, 0.095, 0.05, 0.01, ROPE, 0, 0.022, z);
      }
      // Ankare lutat mot kranen
      const anchor = group3(g, 0.1, 0.13, 0.1, 0.35);
      anchor.rotation.x = -0.3;
      cbox(anchor, 0.018, 0.2, 0.016, IRON);
      cbox(anchor, 0.1, 0.016, 0.016, WOOD, 0, 0.075);
      mesh(anchor, geo('anchorArc', () => new THREE.TorusGeometry(0.07, 0.011, 4, 9, Math.PI).rotateZ(Math.PI)), IRON, 0, -0.035);
      mesh(anchor, geo('anchorRing', () => new THREE.TorusGeometry(0.02, 0.006, 4, 8)), IRON, 0, 0.115);
      // Lykta på stolpe och en mås
      box(g, 0.022, 0.32, 0.022, WOOD, 0.95, 0.02, 0.18);
      box(g, 0.022, 0.018, 0.08, WOOD, 0.95, 0.32, 0.205);
      wallLantern(g, 0.95, 0.255, 0.235);
      const gull = group3(g, 0, 0.148, 0.455, 0.7);
      ball(gull, 0.026, '#fbfaf5', 0, 0.036, 0, 1).scale.set(1.5, 0.85, 0.85);
      ball(gull, 0.017, '#fbfaf5', 0.034, 0.064, 0, 1);
      cbox(gull, 0.02, 0.007, 0.008, '#e8a02c', 0.057, 0.062);
      for (const s of [-1, 1]) {
        cbox(gull, 0.06, 0.018, 0.008, '#9aa5ad', -0.012, 0.042, s * 0.021);
        box(gull, 0.004, 0.018, 0.004, '#e8a02c', 0, 0, s * 0.008);
      }
    },

    // Väderkvarn: faluröd stubbkvarn på bockar. Hela huset vrids mot vinden med styrbommen på baksidan.
    mill(g, anim) {
      const Z = -0.06, FRONT = Z + 0.24, BACK = Z - 0.24;
      ground(g, 1, 1, '#c9b48a', 13);
      // Stubben, korsbockarna och stöden
      for (const a of [Math.PI / 4, -Math.PI / 4]) {
        const b = group3(g, 0, 0, Z, a);
        box(b, 0.76, 0.055, 0.07, a > 0 ? WOOD : tone(WOOD, 0.03), 0, a > 0 ? 0.055 : 0.075);
        for (const s of [-1, 1]) {
          box(b, 0.12, 0.062, 0.12, STONE_MID, s * 0.33, 0);
          box(b, 0.09, 0.02, 0.09, STONE_LIGHT, s * 0.33, 0.055);
          strut(b, s * 0.33, 0.11, 0, s * 0.05, 0.42, 0, 0.052, WOOD);
          cyl(b, 0.011, 0.011, 0.012, IRON, s * 0.33, 0.128, 0, 6);
        }
      }
      cyl(g, 0.055, 0.065, 0.4, tone(WOOD, -0.03), 0, 0.05, Z, 8);
      for (const y of [0.3, 0.38]) cyl(g, 0.063, 0.063, 0.014, IRON, 0, y, Z, 8);
      // Stommen
      for (const x of [-0.15, 0, 0.15]) box(g, 0.045, 0.045, 0.54, WOOD, x, 0.415, Z);
      box(g, 0.42, 0.03, 0.5, BEAM, 0, 0.45, Z);
      box(g, 0.39, 0.58, 0.47, tone(FALU_RED, -0.05), 0, 0.48, Z);
      for (const z of [FRONT, BACK]) boards(g, -0.2, 0.2, 8, 0.48, 0.58, z, FALU_RED);
      for (const s of [-1, 1]) boards(g, BACK, FRONT, 9, 0.48, 0.58, s * 0.2, FALU_RED, true);
      for (const x of [-0.2, 0.2]) for (const z of [FRONT, BACK]) box(g, 0.032, 0.59, 0.032, WHITE, x, 0.475, z);
      for (const z of [FRONT, BACK]) box(g, 0.4, 0.024, 0.024, WHITE, 0, 1.045, z);
      gableRoof(g, 0.4, 0.46, 0.32, 1.06, SHINGLE, FALU_RED, 0, Z, { rows: 5, cols: 6, over: 0.045 });
      for (const z of [FRONT + 0.032, BACK - 0.032]) for (const s of [-1, 1]) strut(g, s * 0.235, 1.03, z, 0, 1.388, z, 0.024, WHITE);
      for (const s of [-1, 1]) win(g, s * 0.207, 0.7, Z + 0.02, { w: 0.075, h: 0.09, ry: s * Math.PI / 2, trim: WHITE, glass: GLASS, glow: 0.6 });
      win(g, 0, 0.58, FRONT + 0.008, { w: 0.08, h: 0.1, trim: WHITE, glass: GLASS, glow: 0.6 });
      win(g, 0, 1.13, BACK - 0.008, { w: 0.05, h: 0.06, ry: Math.PI, trim: WHITE });
      // Dörren, trappan och styrbommen
      box(g, 0.16, 0.24, 0.014, WHITE, 0, 0.48, BACK - 0.008);
      box(g, 0.125, 0.22, 0.02, WOOD_LIGHT, 0, 0.48, BACK - 0.01);
      box(g, 0.012, 0.03, 0.03, IRON, 0.04, 0.58, BACK - 0.012);
      for (const s of [-1, 1]) {
        strut(g, s * 0.075, 0.45, BACK - 0.01, s * 0.075, 0.02, -0.465, 0.024, WOOD);
        strut(g, s * 0.085, 0.6, BACK - 0.02, s * 0.085, 0.17, -0.475, 0.014, WOOD_LIGHT);
        for (const [y, z] of [[0.02, -0.468], [0.24, -0.39]]) box(g, 0.016, y < 0.1 ? 0.16 : 0.18, 0.016, WOOD_LIGHT, s * 0.085, y, z);
      }
      for (let i = 1; i < 7; i++) box(g, 0.15, 0.014, 0.035, '#a8713d', 0, 0.45 - i * 0.062, BACK - 0.012 - i * 0.0225);
      strut(g, 0.13, 0.44, BACK + 0.02, 0.2, 0.1, -0.47, 0.03, BEAM);
      // Vingarna: spjälor med segelduk
      const HUB = 1.02;
      disc(g, 0.036, 0.16, WOOD, 0, HUB, FRONT + 0.03, 8);
      box(g, 0.13, 0.13, 0.02, WHITE, 0, HUB - 0.065, FRONT + 0.006);
      const wheel = mover(g, 'spin', 0, HUB, FRONT + 0.115);
      for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = i * Math.PI / 2 + 0.42;
        box(arm, 0.028, 0.52, 0.022, WOOD);
        tag(box(arm, 0.115, 0.375, 0.008, CLOTH, 0.073, 0.13, -0.006), { snow: 0 });
        for (let k = 0; k < 6; k++) box(arm, 0.135, 0.011, 0.016, BEAM, 0.07, 0.125 + k * 0.0755);
        for (const x of [0.073, 0.134]) box(arm, 0.011, 0.39, 0.016, BEAM, x, 0.123);
        box(arm, 0.034, 0.39, 0.01, tone(WOOD_LIGHT, 0.05), -0.028, 0.123);
        wheel.add(arm);
      }
      disc(wheel, 0.056, 0.05, '#5a3418', 0, 0, 0.012, 8);
      disc(wheel, 0.036, 0.066, IRON, 0, 0, 0.014, 8);
      disc(wheel, 0.02, 0.08, GOLD, 0, 0, 0.016, 7);
      // Kvarnsten lutad mot en stolpe, säckar, kärve och kärra
      const stone = group3(g, -0.36, 0.105, 0.3, 0.3);
      stone.rotation.x = -0.28;
      disc(stone, 0.1, 0.034, '#b3b2a8', 0, 0, 0, 14);
      disc(stone, 0.024, 0.04, DARK, 0, 0, 0.001, 8);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        cbox(stone, 0.008, 0.055, 0.004, '#8b8a82', Math.sin(a) * 0.06, Math.cos(a) * 0.06, 0.018).rotation.z = -a;
      }
      box(g, 0.026, 0.13, 0.026, WOOD, -0.35, 0.01, 0.255);
      sackAt(g, -0.17, 0.38);
      sackAt(g, -0.24, 0.42, '#d3c090');
      sackAt(g, -0.2, 0.395, '#ecdfbc', 0.065);
      cart(g, 0.36, -0.36, 2.6, '#ecd58e');
      for (const [x, z] of [[-0.4, -0.38], [-0.32, -0.43]]) {
        cyl(g, 0.022, 0.05, 0.08, '#e0bd62', x, 0.01, z, 7);
        tag(cyl(g, 0.05, 0.022, 0.07, '#ecc760', x, 0.09, z, 7), { snow: 0.4 });
        cyl(g, 0.027, 0.027, 0.014, '#b98a3c', x, 0.083, z, 7);
      }
      bush(g, 0.43, 0.08, 0.04);
      entrance(g, 0.04, 0.34);
    },

    // Smedja: öppen verkstad under tegeltak, murad ässja med glöd mot gatan, bälg, städ och slipsten
    smithy(g, anim) {
      const FX = -0.2, FZ = 0.1;
      ground(g, 1, 1, '#8a7a62', 59);
      box(g, 0.88, 0.035, 0.54, STONE_DARK, 0, 0, -0.18);
      box(g, 0.82, 0.4, 0.06, STONE_MID, 0, 0.03, -0.41);
      box(g, 0.06, 0.4, 0.46, STONE_MID, 0.38, 0.03, -0.2);
      box(g, 0.06, 0.4, 0.3, STONE_MID, -0.38, 0.03, -0.26);
      blocks(g, 0.82, 0.37, 0.06, 0.04, 0, -0.41, STONE_MID, 14, 61);
      blocks(g, 0.82, 0.37, 0.46, 0.04, 0, -0.2, STONE_MID, 0, 62);
      for (const [y, z] of [[0.08, -0.32], [0.16, -0.12], [0.25, -0.26], [0.32, -0.08]]) for (const s of [-1, 1]) if (s > 0 || z < -0.15) box(g, 0.012, 0.05, 0.09, y > 0.2 ? STONE_LIGHT : STONE_DARK, s * 0.411, y, z);
      win(g, 0.413, 0.2, -0.2, { w: 0.07, h: 0.08, ry: Math.PI / 2, trim: WOOD, glass: GLASS, glow: 0.8 });
      win(g, 0.05, 0.2, -0.443, { w: 0.08, h: 0.08, ry: Math.PI, trim: WOOD, glass: GLASS, glow: 0.8 });
      // Stolpar med snedsträvor och takbjälke
      for (const x of [0.1, 0.385]) {
        box(g, 0.07, 0.03, 0.07, STONE_LIGHT, x, 0.02, 0.07);
        box(g, 0.042, 0.37, 0.042, WOOD, x, 0.04, 0.07);
      }
      strut(g, 0.1, 0.3, 0.07, 0.19, 0.4, 0.07, 0.026, WOOD);
      strut(g, 0.385, 0.3, 0.07, 0.295, 0.4, 0.07, 0.026, WOOD);
      box(g, 0.86, 0.045, 0.045, BEAM, 0, 0.395, 0.07);
      shingleRoof(g, 0.8, 0.52, 0.32, 0.43, TILE, PLASTER, 0, -0.17, { rows: 6, cols: 9, over: 0.05 });
      for (const s of [-1, 1]) {
        for (const q of [-1, 1]) strut(g, s * 0.408, 0.44, -0.17 + q * 0.24, s * 0.408, 0.74, -0.17, 0.022, WOOD);
        box(g, 0.014, 0.28, 0.022, WOOD, s * 0.403, 0.44, -0.17);
        box(g, 0.014, 0.022, 0.26, WOOD, s * 0.403, 0.56, -0.17);
      }

      // Ässjan: härd, öppning med valv, kåpa och skorsten
      const ring = (rx, rz, y, z) => [[-1, 1], [-1, -1], [1, -1], [1, 1]].map(([a, b]) => new THREE.Vector3(FX + a * rx, y, z + b * rz));
      box(g, 0.45, 0.15, 0.42, STONE_MID, FX, 0.01, FZ);
      blocks(g, 0.45, 0.14, 0.42, 0.015, FX, FZ, STONE_MID, 9, 63);
      box(g, 0.47, 0.025, 0.44, STONE_LIGHT, FX, 0.15, FZ);
      for (const s of [-1, 1]) {
        box(g, 0.07, 0.2, 0.39, STONE_DARK, FX + s * 0.185, 0.17, FZ);
        for (const y of [0.18, 0.25, 0.32]) box(g, 0.08, 0.045, 0.02, tone(STONE_MID, y > 0.2 && y < 0.3 ? -0.05 : 0.02), FX + s * 0.185, y, FZ + 0.196);
        strut(g, FX + s * 0.15, 0.3, FZ + 0.19, FX + s * 0.07, 0.365, FZ + 0.19, 0.04, STONE_DARK);
      }
      box(g, 0.3, 0.2, 0.05, '#2a1c16', FX, 0.17, -0.02);
      tag(box(g, 0.29, 0.02, 0.26, '#e2560f', FX, 0.17, 0.14), { glow: 1.3, snow: 0 });
      for (let i = 0; i < 14; i++) {
        const c = ['#ff7a1a', '#ffb347', '#3a2620', '#e8480c'][i % 4];
        tag(ball(g, 0.026 + (i % 3) * 0.005, c, FX - 0.115 + ((i * 5) % 7) * 0.038, 0.198 + (i % 2) * 0.012, 0.06 + ((i * 3) % 5) * 0.047), { glow: i % 4 === 2 ? 0 : 1.6, snow: 0 });
      }
      anim.flames.push({ x: FX - 0.03, y: 0.2, z: 0.13, size: 0.9 }, { x: FX + 0.06, y: 0.2, z: 0.17, size: 0.65 });
      loft(g, [ring(0.24, 0.22, 0.36, FZ), ring(0.24, 0.22, 0.41, FZ), ring(0.115, 0.11, 0.64, 0.06), ring(0.1, 0.1, 1.05, 0.06)], STONE_DARK);
      box(g, 0.49, 0.03, 0.45, STONE_LIGHT, FX, 0.35, FZ);
      const rand = seeded(64);
      for (let i = 0; i < 12; i++) {
        const y = 0.66 + (i % 6) * 0.062, side = i < 6;
        box(g, side ? 0.07 : 0.012, 0.04, side ? 0.012 : 0.07, tone(STONE_DARK, 0.05 - rand() * 0.1), side ? FX + (rand() - 0.5) * 0.12 : FX + (i % 2 ? 1 : -1) * 0.107, y, side ? 0.166 : 0.06 + (rand() - 0.5) * 0.1);
      }
      box(g, 0.25, 0.035, 0.25, STONE_MID, FX, 1.04, 0.06);
      tag(box(g, 0.22, 0.03, 0.22, STONE_LIGHT, FX, 1.075, 0.06), { snow: 0.9 });
      box(g, 0.13, 0.008, 0.13, '#2a1c16', FX, 1.1, 0.06);
      anim.smoke.push({ x: FX, y: 1.12, z: 0.06, size: 1.15 });
      // Hästsko över öppningen
      horseshoe(g, FX, 0.46, FZ + 0.215, 0.035, IRON);

      // Bälgen intill ässjan
      const bellows = group3(g, 0.12, 0.17, -0.13, Math.PI);
      for (const [y, a] of [[0, 0], [0.075, 0.28]]) cbox(bellows, 0.17, 0.016, 0.12, WOOD_LIGHT, 0, y).rotation.z = -a;
      cbox(bellows, 0.13, 0.06, 0.105, '#8c5130', -0.01, 0.035);
      strut(bellows, 0.08, 0.01, 0, 0.15, 0.01, 0, 0.026, IRON);
      for (const x of [-0.05, 0.05]) box(g, 0.022, 0.14, 0.1, WOOD, 0.12 + x, 0.03, -0.13);
      // Verktyg på väggen och färdigt smide
      box(g, 0.3, 0.018, 0.02, WOOD, 0.2, 0.33, -0.37);
      for (let i = 0; i < 4; i++) {
        box(g, 0.01, 0.1, 0.01, i % 2 ? WOOD_LIGHT : IRON, 0.09 + i * 0.072, 0.225, -0.365);
        box(g, i % 2 ? 0.045 : 0.026, 0.024, 0.02, IRON, 0.09 + i * 0.072, 0.215, -0.365);
      }
      for (const [x, a] of [[0.3, 0.12], [0.34, -0.06]]) {
        const sword = group3(g, x, 0.03, 0.115);
        sword.rotation.set(-0.16, 0, a);
        box(sword, 0.018, 0.17, 0.007, '#c9ced4', 0, 0);
        box(sword, 0.06, 0.012, 0.014, GOLD, 0, 0.17);
        box(sword, 0.013, 0.05, 0.013, WOOD, 0, 0.18);
      }

      // Städet på stubben med glödande järn och slägga
      const ax = 0.15, az = 0.25;
      cyl(g, 0.072, 0.082, 0.1, WOOD, ax, 0.012, az, 9);
      cyl(g, 0.075, 0.075, 0.012, IRON, ax, 0.07, az, 9);
      box(g, 0.1, 0.02, 0.07, IRON, ax, 0.112, az);
      box(g, 0.055, 0.04, 0.045, IRON, ax, 0.13, az);
      box(g, 0.14, 0.038, 0.072, tone(IRON, 0.06), ax, 0.168, az);
      cone(g, 0.034, 0.1, tone(IRON, 0.06), ax + 0.115, 0.137, az, 6).rotation.z = -Math.PI / 2;
      tag(box(g, 0.12, 0.012, 0.016, '#ff9a2e', ax - 0.03, 0.206, az + 0.012), { glow: 1.8, snow: 0 }).rotation.y = 0.35;
      strut(g, ax + 0.005, 0.03, az + 0.13, ax + 0.03, 0.17, az + 0.055, 0.013, WOOD_LIGHT);
      box(g, 0.06, 0.036, 0.034, IRON, ax + 0.004, 0.012, az + 0.135);
      // Vattenho framför ässjan
      box(g, 0.2, 0.075, 0.09, WOOD, -0.33, 0.012, 0.41);
      box(g, 0.17, 0.006, 0.062, WATER, -0.33, 0.085, 0.41);
      for (const x of [-0.41, -0.25]) box(g, 0.014, 0.082, 0.096, IRON, x, 0.012, 0.41);
      // Slipsten vid gaveln
      for (const s of [-1, 1]) strut(g, -0.425, 0.01, -0.02 + s * 0.045, -0.425, 0.13, -0.02 + s * 0.03, 0.014, WOOD);
      disc(g, 0.066, 0.026, '#b9b6aa', -0.425, 0.13, -0.02, 12);
      // Kolhög, ved och skylt
      cone(g, 0.075, 0.07, '#2a211c', -0.455 + 0.05, 0.01, -0.46 + 0.05, 7);
      box(g, 0.024, 0.36, 0.024, WOOD, 0.455, 0.01, 0.2);
      box(g, 0.17, 0.018, 0.022, WOOD, 0.385, 0.35, 0.2);
      const sign = mover(g, 'swing', 0.375, 0.35, 0.2);
      for (const x of [-0.035, 0.035]) box(sign, 0.005, 0.03, 0.005, IRON, x, -0.03);
      box(sign, 0.115, 0.1, 0.016, '#5a3418', 0, -0.13);
      box(sign, 0.055, 0.028, 0.022, '#c9ced4', 0, -0.075);
      box(sign, 0.014, 0.045, 0.022, OCHRE, 0, -0.118);
      entrance(g, 0.02, 0.36);
    }
  });

  Object.assign(HEIGHT, { church: 2.1, cathedral: 3.4, harbor: 1.3, mill: 1.65, smithy: 1.2 });
  for (const type of ['church', 'cathedral', 'harbor', 'mill', 'smithy']) {
    BUILD_LOOK[type] = { ownGround: true };
    TURNED_SOURCES.add(type);
  }
}
