'use strict';
// 3D: bostadshusen (stuga, korsvirkeshus och köpmansgård) och bageri, värdshus, bryggeri och sjukstuga, mitt emellan by och stad.
// Fasaden står nära gatan (+z), gården ligger bakom och grannarna skiljs av smala gluggar.
// Måtten är i rutor och modellerna ritar sin egen mark (ownGround). Bostadshusen har fyra utseenden var, se VARIANTS.
const TOWN_KIT = {}; // delar som stores.js och civic.js också använder
{
  const LIME = '#efe6d2',
    OCHRE = '#dba552',
    ROSE = '#c9705a',
    SAGE = '#a9b795',
    SKY = '#a9bcc4',
    BRICK = '#b2563f',
    TILE = '#c04f36',
    TILE2 = '#a8452f',
    SLATEB = '#58788a',
    TIMBER = '#4d2d17',
    DARK = '#33231a',
    YARD = '#b59b70',
    COBBLE = '#b3aa98',
    LAWN = '#7eae4b',
    CHIM = '#a9604a',
    TRIM = '#efe4cc';
  const BLOOMS = ['#d33a2c', '#f2c14e', '#e88fb0', '#f6f1e2'];
  const plot = (g, w, d) => {
    box(g, w, 0.012, d, LAWN);
    box(g, w, 0.016, 0.2, YARD, 0, 0, d / 2 - 0.1);
    for (let i = 0; i < w * 7; i++)
      box(g, 0.07, 0.006, 0.05, i % 3 ? '#c9bfa6' : '#a59a82', -w / 2 + 0.07 + i * 0.138, 0.015, d / 2 - 0.046 - ((i * 5) % 3) * 0.04).rotation.y = ((i % 5) - 2) * 0.2;
  };
  // Kropp av våningar som kragar ut lite. Stenfot, tätt virke fram och bak, konsoler under utkragningen.
  function storeys(g, x, w, back, front, list, wall, { jet = 0.03, studs = true } = {}) {
    let y = 0;
    box(g, w, 0.045, front - (list.length - 1) * jet - back + 0.02, STONE_DARK, x, 0.004, (front - (list.length - 1) * jet + back) / 2);
    list.forEach((h, i) => {
      const f = front - (list.length - 1 - i) * jet,
        d = f - back,
        z = (f + back) / 2,
        n = Math.max(2, Math.round(w / 0.15));
      timberStorey(g, w - 0.012, h, d, y, x, z, wall, TIMBER);
      if (studs) for (const at of [f, back]) studRow(g, x - w / 2 + 0.1, x + w / 2 - 0.1, n - 1, y + (i ? 0 : 0.045), h - (i ? 0 : 0.045), at, false, TIMBER);
      if (i) {
        box(g, w - 0.004, 0.03, d + 0.012, TIMBER, x, y - 0.012, z);
        for (let k = 0; k <= n; k++) box(g, 0.022, 0.024, 0.03, WOOD_LIGHT, x - w / 2 + 0.03 + (k * (w - 0.06)) / n, y - 0.034, f - 0.008);
      }
      y += h;
    });
    return y;
  }
  // Fönster med spröjs, och luckor och blomlåda där det passar
  function panes(g, x, y, z, n, gap, { shut = null, box: bloom = false, ry = 0, glow = 0, h = 0.1, w = 0.075, glass = glow ? GLASS : DARKGLASS } = {}) {
    for (let i = 0; i < n; i++) {
      const p = group3(g, x, y, z, ry),
        u = (i - (n - 1) / 2) * gap;
      win(p, u, 0, 0.004, { w, h, trim: TRIM, glass, glow });
      if (Math.abs(ry) < 3) {
        box(p, 0.008, h, 0.032, TRIM, u, 0, 0.004);
        box(p, w, 0.008, 0.032, TRIM, u, h * 0.55, 0.004);
      }
      if (shut)
        for (const s of [-1, 1]) {
          box(p, 0.036, h + 0.012, 0.014, shut, u + s * (w / 2 + 0.031), -0.006, 0.01);
          box(p, 0.03, 0.008, 0.018, tone(shut, -0.12), u + s * (w / 2 + 0.031), h * 0.5, 0.01);
        }
      if (bloom) {
        box(p, w + 0.05, 0.026, 0.036, WOOD_LIGHT, u, -0.038, 0.022);
        for (let k = 0; k < 3; k++) tag(box(p, 0.028, 0.026, 0.026, BLOOMS[(k + i) % 4], u - 0.036 + k * 0.036, -0.014, 0.024), { snow: 0.5 }).rotation.y = k;
      }
    }
  }
  // Virket i en gavel mot +z eller -z
  function gableWork(g, x, w, y, rise, z, k = 0.52) {
    const s = Math.sign(z - 0) || 1,
      q = z + 0.003 * s;
    box(g, w * 0.94, 0.026, 0.014, TIMBER, x, y, q);
    box(g, w * (1 - k) * 0.92, 0.02, 0.014, TIMBER, x, y + rise * k, q);
    box(g, 0.022, rise * 0.86, 0.014, TIMBER, x, y, q);
    for (const e of [-1, 1]) strut(g, x + e * w * 0.36, y + 0.02, q, x + e * w * 0.17, y + rise * k, q, 0.018, TIMBER);
  }
  function tiles(g, x, w, back, front, y, rise, color, wall, alongZ) {
    const long = alongZ ? front - back : w,
      span = alongZ ? w - 0.05 : front - back,
      p = group3(g, x, 0, (front + back) / 2, alongZ ? Math.PI / 2 : 0);
    tileRows(p, long - (alongZ ? 0.03 : 0.1), span, rise, y, color, wall, { over: alongZ ? 0.014 : 0.045, rows: 5, cols: Math.max(4, Math.round(long / 0.14)) });
  }
  // Som shingleRoof, men med mörk botten mellan pannorna och väggfärg bara i gavlarna
  function tileRows(p, w, d, rise, y, color, wall, o) {
    shingleRoof(p, w, d, rise, y, color, tone(color, -0.12), 0, 0, o);
    for (const s of [-1, 1]) roof(p, 0.03, rise, d, wall, s * (w / 2 - 0.0145 + 0.012), y);
  }
  function straw(g, x, w, back, front, y, rise, color, wall, alongZ) {
    const long = alongZ ? front - back : w - 0.045,
      r = alongZ
        ? thatch(g, long, w - 0.08, rise, y, color, wall, x, (front + back) / 2, { alongZ: true, over: 0.03, end: 0.02, thick: 0.055 })
        : thatch(g, long, front - back, rise, y, color, wall, x, (front + back) / 2, { over: 0.035, end: 0.008, thick: 0.055 });
    // Ryggträn i kors och ett par bindkäppar
    const n = Math.max(2, Math.round(long / 0.17)),
      half = (alongZ ? w - 0.08 : front - back) / 2;
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1])
        strut(
          r,
          -long / 2 + 0.05 + (i * (long - 0.1)) / (n - 1),
          rise + 0.085,
          -s * 0.022,
          -long / 2 + 0.05 + (i * (long - 0.1)) / (n - 1),
          rise - 0.02,
          s * 0.095,
          0.013,
          WOOD
        );
    for (const s of [-1, 1])
      for (const k of [0.36, 0.76]) {
        const v = 1 - k;
        tag(cbox(r, long - 0.02, 0.012, 0.018, tone(color, -0.12), 0, rise * v + 0.058 + rise * 0.12 * Math.sin(v * Math.PI), s * half * k), { snow: 0.9 });
      }
  }
  function stack(g, anim, x, y, z, h, c = STONE_DARK) {
    chimney(g, anim, x, y, z, h, c);
    box(g, 0.09, 0.16, 0.09, c, x, y - 0.16, z); // ned genom takfallet, så att ingen kant svävar
    box(g, 0.1, 0.018, 0.1, tone(c, -0.08), x, y + h * 0.62, z);
    for (const s of [-1, 1]) box(g, 0.03, 0.035, 0.03, DARK, x + s * 0.022, y + h + 0.03, z);
  }
  function door(g, x, z, w = 0.12, h = 0.16, trim = WOOD) {
    gate(g, x, 0.012, z, w, h, trim);
    box(g, w + 0.07, 0.022, 0.06, STONE_MID, x, 0.01, z + 0.035);
    ball(g, 0.009, GOLD, x + w * 0.28, 0.1, z + 0.018);
  }
  function plank(g, x1, x2, z) {
    const n = Math.max(2, Math.round((x2 - x1) / 0.045)),
      s = (x2 - x1) / n;
    for (let i = 0; i < n; i++) box(g, s - 0.006, 0.16 + ((i * 3) % 4) * 0.008, 0.018, i % 2 ? '#8a6238' : '#7a5530', x1 + s * (i + 0.5), 0.01, z);
    for (const y of [0.05, 0.13]) box(g, x2 - x1, 0.016, 0.03, WOOD, (x1 + x2) / 2, y, z - 0.006);
  }
  function beds(g, x, z, n) {
    for (let i = 0; i < n; i++) {
      box(g, 0.26, 0.03, 0.07, '#7d5128', x, 0.01, z + i * 0.1);
      for (let k = 0; k < 4; k++) {
        const c = [
          ['#8fcf5a', '#5fa83c'],
          ['#5fa83c', '#d9803a'],
          ['#7fbf4a', '#c9486a']
        ][i % 3][k % 2];
        tag(ball(g, 0.026, c, x - 0.095 + k * 0.063, 0.045, z + i * 0.1), { snow: 0.7 });
      }
    }
  }
  function shed(g, x, z, w = 0.3) {
    const n = Math.round(w / 0.05);
    for (let i = 0; i < n; i++) box(g, w / n - 0.004, 0.18, 0.2, i % 2 ? '#7d5a38' : '#8a6540', x - w / 2 + ((i + 0.5) * w) / n, 0.01, z);
    box(g, 0.09, 0.13, 0.21, DARK, x, 0.01, z);
    for (let i = 0; i < 5; i++)
      tag(cbox(g, (w + 0.04) / 5 - 0.004, 0.026, 0.26, tone('#8d8272', ((i % 3) - 1) * 0.025), x - (w + 0.04) / 2 + ((i + 0.5) * (w + 0.04)) / 5, 0.213, z), {
        snow: 0.9
      }).rotation.x = 0.22;
  }
  function seat(g, x, z, w = 0.18) {
    box(g, w, 0.018, 0.05, WOOD_LIGHT, x, 0.06, z);
    for (const s of [-1, 1]) box(g, 0.018, 0.055, 0.04, WOOD, x + s * w * 0.36, 0.008, z);
  }
  function wash(g, x1, x2, z) {
    for (const x of [x1, x2]) box(g, 0.018, 0.24, 0.018, WOOD, x, 0, z);
    box(g, x2 - x1, 0.006, 0.006, '#3b2a17', (x1 + x2) / 2, 0.225, z);
    [
      ['#f6f1e2', 0.3],
      ['#4f78b8', 0.22],
      ['#c4452f', 0.18]
    ].forEach(([c, k], i) => tag(box(g, (x2 - x1) * k, 0.1 - i * 0.012, 0.008, c, x1 + (x2 - x1) * [0.22, 0.55, 0.82][i], 0.125 + i * 0.012, z), { snow: 0 }));
  }
  function hive(g, x, z) {
    box(g, 0.1, 0.03, 0.08, WOOD, x, 0.01, z);
    lathe(
      g,
      [
        [0.044, 0],
        [0.046, 0.03],
        [0.036, 0.065],
        [0.012, 0.088],
        [0, 0.09]
      ],
      '#d9ad4e',
      x,
      0.04,
      z,
      9
    );
    box(g, 0.018, 0.014, 0.01, DARK, x, 0.048, z + 0.044);
  }
  function hen(g, x, z, ry, c = '#f3ead0') {
    const p = group3(g, x, 0.012, z, ry);
    ball(p, 0.024, c, 0, 0.032, 0).scale.set(1.3, 1, 0.9);
    ball(p, 0.013, c, 0.03, 0.058, 0);
    box(p, 0.012, 0.012, 0.006, RED, 0.03, 0.068, 0);
    cone(p, 0.006, 0.014, '#e8a33a', 0.046, 0.052, 0, 4).rotation.z = -1.57;
    box(p, 0.012, 0.03, 0.014, tone(c, -0.1), -0.034, 0.036, 0);
  }
  function apples(g, x, z, s) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      box(g, 0.026, 0.026, 0.026, i % 3 ? RED : '#e8b13a', x + Math.cos(a) * 0.125 * s, (0.2 + (i % 3) * 0.04) * s, z + Math.sin(a) * 0.125 * s);
    }
  }
  function lamp(g, x, y, z) {
    box(g, 0.012, 0.012, 0.06, IRON, x, y + 0.05, z + 0.03);
    tag(box(g, 0.03, 0.042, 0.03, GLASS, x, y, z + 0.055), { glow: 1 });
    box(g, 0.038, 0.01, 0.038, IRON, x, y + 0.042, z + 0.055);
  }

  Object.assign(TOWN_KIT, { plot, tileRows, lamp, panes, TIMBER, YARD, DARK });

  const cottage = (g, anim, mask, v = 0) => {
    plot(g, 1, 1);
    const B = -0.12,
      F = 0.4;
    if (v === 1) {
      // gavelstugan: äppelträd och bikupor
      const y = storeys(g, -0.13, 0.62, B - 0.06, F, [0.36], SAGE);
      straw(g, -0.13, 0.62, B - 0.06, F, y, 0.4, '#d3a541', LIME, true);
      gableWork(g, -0.13, 0.54, y, 0.4, F);
      gableWork(g, -0.13, 0.54, y, 0.4, B - 0.06);
      door(g, -0.26, F);
      panes(g, 0.0, 0.16, F, 1, 0, { shut: '#3f6f8f', box: true, glow: 0.5 });
      panes(g, -0.13, 0.46, F, 1, 0, { w: 0.07, h: 0.09 });
      panes(g, -0.13, 0.15, B - 0.06, 1, 0, { ry: Math.PI });
      panes(g, 0.174, 0.15, 0.1, 1, 0, { ry: Math.PI / 2, shut: '#3f6f8f' });
      plank(g, 0.2, 0.49, F - 0.1);
      parkTree(g, 0.33, 0.0, 0.95);
      apples(g, 0.33, 0, 0.95);
      beds(g, -0.2, -0.43, 2);
      hive(g, 0.2, -0.36);
      hive(g, 0.35, -0.38);
      stack(g, anim, 0.0, 0.62, -0.02, 0.2);
      bush(g, -0.41, F + 0.03, 0.035);
    } else if (v === 2) {
      // stugan med frontgavel: tvätt på gården
      const y = storeys(g, -0.04, 0.84, B, F - 0.03, [0.35], ROSE);
      straw(g, -0.04, 0.84, B, F - 0.03, y, 0.36, THATCH, ROSE);
      storeys(g, 0.14, 0.36, 0.1, F + 0.03, [0.4], LIME);
      straw(g, 0.14, 0.36, 0.02, F + 0.03, 0.4, 0.24, '#d3a541', LIME, true);
      gableWork(g, 0.14, 0.28, 0.4, 0.24, F + 0.03, 0.6);
      door(g, -0.18, F - 0.03);
      panes(g, -0.36, 0.15, F - 0.03, 1, 0, { box: true });
      panes(g, 0.14, 0.16, F + 0.03, 1, 0, { w: 0.13, glow: 0.6, box: true });
      panes(g, 0.14, 0.43, F + 0.03, 1, 0, { w: 0.06, h: 0.07 });
      for (const x of [-0.25, 0.1]) panes(g, x, 0.15, B, 1, 0, { ry: Math.PI });
      plank(g, 0.38, 0.49, F - 0.1);
      shed(g, -0.3, -0.36);
      wash(g, -0.08, 0.2, -0.34);
      parkTree(g, 0.36, -0.3, 0.75);
      stack(g, anim, -0.3, 0.6, 0.06, 0.24);
      barrel(g, -0.45, F + 0.02, 0.012, 0.8);
    } else if (v === 3) {
      // stugan med övervåning: köksträdgård och höns
      const y = storeys(g, 0.14, 0.6, B, F, [0.3, 0.16], OCHRE);
      straw(g, 0.14, 0.6, B, F, y, 0.38, '#c2a04a', OCHRE, true);
      gableWork(g, 0.14, 0.52, y, 0.38, F);
      gableWork(g, 0.14, 0.52, y, 0.38, B);
      door(g, 0.14, F - 0.03, 0.12, 0.14);
      panes(g, 0.14, 0.12, F - 0.03, 2, 0.36, { glow: 0.5 });
      panes(g, 0.14, 0.34, F, 3, 0.17, { h: 0.075 });
      panes(g, 0.14, 0.54, F, 1, 0, { w: 0.06, h: 0.07 });
      panes(g, 0.14, 0.15, B, 2, 0.3, { ry: Math.PI });
      storeys(g, -0.29, 0.28, B, F - 0.12, [0.24], LIME);
      straw(g, -0.29, 0.28, B, F - 0.12, 0.24, 0.24, '#b8923a', LIME);
      panes(g, -0.29, 0.09, F - 0.12, 1, 0, { shut: '#5a7f4a' });
      fence(g, -0.47, F + 0.04, -0.2, F + 0.04);
      for (let i = 0; i < 4; i++) tag(ball(g, 0.026, BLOOMS[i], -0.42 + i * 0.07, 0.045, F - 0.04), { snow: 0.5 });
      beds(g, -0.26, -0.43, 2);
      shed(g, 0.27, -0.35);
      hen(g, 0.02, -0.27, 0.6);
      hen(g, -0.03, -0.38, 2.4, '#b5703a');
      stack(g, anim, 0.28, 0.62, 0.05, 0.24);
    } else {
      // långstugan: bänk vid dörren och vedstapel
      const y = storeys(g, 0.05, 0.86, B, F - 0.02, [0.35], LIME);
      straw(g, 0.05, 0.86, B, F - 0.02, y, 0.38, THATCH, LIME);
      door(g, 0.0, F - 0.02);
      panes(g, -0.24, 0.15, F - 0.02, 1, 0, { shut: '#a63d2f', box: true, glow: 0.5 });
      panes(g, 0.27, 0.15, F - 0.02, 2, 0.19, { shut: '#a63d2f' });
      for (const x of [-0.2, 0.25]) panes(g, x, 0.15, B, 1, 0, { ry: Math.PI });
      seat(g, 0.24, F + 0.03);
      plank(g, -0.49, -0.38, F - 0.1);
      parkTree(g, -0.33, -0.32, 0.8);
      beds(g, 0.0, -0.43, 2);
      logPile(g, 0.33, 0.01, -0.3, 0.22);
      stack(g, anim, 0.26, 0.6, 0.05, 0.24);
      barrel(g, -0.12, F + 0.03, 0.012, 0.75);
    }
  };
  const townhouse0 = (g, anim) => {
    plot(g, 2, 1);
    const B = -0.16,
      F = 0.42,
      A = OCHRE,
      M = LIME,
      S = '#3f6f5a';
    let y = storeys(g, -0.52, 0.74, B - 0.06, F, [0.34, 0.3], A);
    tiles(g, -0.52, 0.74, B - 0.06, F, y, 0.46, TILE, A, true);
    gableWork(g, -0.52, 0.68, y, 0.46, F);
    gableWork(g, -0.52, 0.68, y, 0.46, B - 0.06);
    door(g, -0.7, F - 0.03, 0.13, 0.17);
    panes(g, -0.4, 0.15, F - 0.03, 2, 0.19, { h: 0.11, box: true, glow: 0.5 });
    panes(g, -0.52, 0.44, F, 3, 0.21, { shut: S, h: 0.11, glow: 0.5 });
    panes(g, -0.52, 0.7, F, 1, 0, { w: 0.09 });
    panes(g, -0.52, 0.15, B - 0.06, 2, 0.3, { ry: Math.PI });
    panes(g, -0.52, 0.44, B - 0.06, 3, 0.2, { ry: Math.PI });
    for (const z of [-0.02, 0.24]) panes(g, -0.888, 0.44, z, 1, 0, { ry: -Math.PI / 2 });
    lamp(g, -0.585, 0.2, F - 0.03);
    // Skylt: en gyllene kringla av järn på arm
    box(g, 0.012, 0.012, 0.08, IRON, -0.84, 0.325, F + 0.03);
    disc(g, 0.045, 0.012, S, -0.84, 0.27, F + 0.055, 10);
    disc(g, 0.024, 0.018, GOLD, -0.84, 0.27, F + 0.055, 8);
    y = storeys(g, 0.2, 0.7, B, F - 0.06, [0.42], M);
    tiles(g, 0.2, 0.7, B, F - 0.06, y, 0.38, TILE2, M);
    gate(g, 0.36, 0.012, F - 0.06, 0.22, 0.17, STONE_LIGHT);
    panes(g, 0.03, 0.17, F - 0.06, 2, 0.2, { shut: S, h: 0.11 });
    for (const x of [-0.02, 0.36]) panes(g, x, 0.17, B, 1, 0, { ry: Math.PI });
    // Takkupa
    {
      const x = 0.06;
      box(g, 0.16, 0.13, 0.16, M, x, 0.54, 0.2);
      panes(g, x, 0.565, 0.28, 1, 0, { w: 0.06, h: 0.07, glow: 0.5 });
      bigRoof(g, 0.2, 0.16, 0.09, 0.665, TILE2, M, x, 0.19, { alongZ: true, over: 0.02, end: 0.015, t: 0.024 });
    }
    seat(g, 0.05, F - 0.01, 0.2);
    barrel(g, 0.19, F - 0.005, 0.012, 0.85);
    const a = 0.57,
      b = 0.98;
    plank(g, a, b, F - 0.1);
    parkTree(g, 0.77, 0.02, 1.25);
    apples(g, 0.77, 0.02, 1.25);
    beds(g, 0.76, -0.41, 2);
    shed(g, -0.62, -0.345, 0.4);
    wash(g, 0.12 - 0.2, 0.12 + 0.2, -0.36);
    hen(g, 0.5, -0.3, 1);
    logPile(g, -0.3, 0.01, -0.36, 0.18);
    stack(g, anim, -0.36, 0.86, -0.02, 0.3, CHIM);
    stack(g, anim, 0.3, 0.68, -0.0, 0.26, CHIM);
  };
  const manor0 = (g, anim) => {
    plot(g, 2, 2);
    const F = 0.88,
      b = 0.24;
    box(g, 0.9, 0.018, 0.8, COBBLE, 0.05, 0, -0.18);
    for (let i = 0; i < 40; i++)
      box(g, 0.085, 0.007, 0.07, i % 3 ? '#c9c3b2' : '#9d9686', -0.33 + (i % 8) * 0.108, 0.017, -0.52 + Math.floor(i / 8) * 0.16 + (i % 2) * 0.02).rotation.y =
        ((i % 5) - 2) * 0.15;
    const x = -0.46,
      w = 0.86,
      H = 0.76;
    box(g, w + 0.02, 0.06, F - b + 0.02, STONE_DARK, x, 0, (F + b) / 2);
    box(g, w, H, F - b, BRICK, x, 0, (F + b) / 2);
    // Enstaka tegel i avvikande ton
    const rnd = seeded(77);
    for (let i = 0; i < 34; i++) box(g, 0.05, 0.018, 0.008, tone(BRICK, i % 2 ? 0.05 : -0.05), x + (rnd() - 0.5) * (w - 0.1), 0.07 + rnd() * (H - 0.1), i % 4 ? F : b);
    {
      const p = group3(g, x, 0, (F + b) / 2 - 0.0, Math.PI / 2);
      tileRows(p, F - b - 0.17, w - 0.06, 0.46, H, SLATEB, BRICK, { over: 0.012, rows: 6, cols: 4 });
    }
    for (const z of [F - 0.035, b + 0.035])
      for (let i = 0; i < 4; i++) {
        const q = w - i * 0.21;
        box(g, q, 0.145, 0.07, BRICK, x, H + i * 0.145, z);
        tag(box(g, q + 0.014, 0.022, 0.085, STONE_LIGHT, x, H + (i + 1) * 0.145 - 0.01, z), { snow: 0.9 });
      }
    for (const y of [0.38, 0.76]) box(g, w + 0.004, 0.022, 0.016, STONE_LIGHT, x, y, F + 0.003);
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) box(g, k % 2 ? 0.05 : 0.08, 0.05, 0.012, STONE_LIGHT, x + s * (w / 2 - (k % 2 ? 0.025 : 0.04)), 0.08 + k * 0.14, F + 0.001);
    // Blindnischer i trappgaveln, ankarslut och vapensköld
    for (const s of [-1, 1]) {
      box(g, 0.055, 0.13, 0.012, LIME, x + s * 0.27, 0.8, F);
      box(g, 0.05, 0.1, 0.012, LIME, x + s * 0.16, 0.945, F);
      box(g, 0.014, 0.09, 0.016, IRON, x + s * 0.385, 0.56, F);
      box(g, 0.05, 0.014, 0.016, IRON, x + s * 0.385, 0.6, F);
    }
    door(g, x, F, 0.2, 0.17, STONE_LIGHT);
    box(g, 0.36, 0.02, 0.09, STONE_MID, x, 0.006, F + 0.05);
    for (const s of [-1, 1]) {
      panes(g, x + s * 0.27, 0.15, F, 1, 0, { h: 0.13 });
      lamp(g, x + s * 0.155, 0.2, F);
    }
    panes(g, x, 0.49, F, 4, 0.19, { h: 0.15, glow: 0.7 });
    panes(g, x, 0.87, F, 2, 0.17, { h: 0.11 });
    disc(g, 0.05, 0.016, GOLD, x, 1.1, F + 0.004, 10);
    disc(g, 0.034, 0.024, '#2f62b8', x, 1.1, F + 0.004, 8);
    ball(g, 0.028, GOLD, x, 1.375, F - 0.035);
    panes(g, x, 0.5, b, 3, 0.2, { ry: Math.PI });
    panes(g, x, 0.87, b, 2, 0.18, { ry: Math.PI });
    for (const z of [0.42, 0.68]) panes(g, x - w / 2, 0.49, z, 1, 0, { ry: -Math.PI / 2, h: 0.13 });
    // Längan med inkörsport och lyftbom över lastluckan
    let y = storeys(g, 0.42, 0.86, b, F - 0.04, [0.34, 0.26], LIME);
    tiles(g, 0.42, 0.86, b, F - 0.04, y, 0.4, SLATEB, LIME);
    gate(g, 0.42, 0.012, F - 0.07, 0.26, 0.17, STONE_LIGHT);
    for (const s of [-1, 1]) panes(g, 0.42 + s * 0.29, 0.14, F - 0.07, 1, 0, { box: true, h: 0.11 });
    panes(g, 0.42, 0.42, F - 0.04, 4, 0.2, { shut: '#3f5f8f', h: 0.1, glow: 0.5 });
    panes(g, 0.42, 0.42, b, 4, 0.19, { ry: Math.PI });
    panes(g, 0.42, 0.14, b, 2, 0.5, { ry: Math.PI });
    gate(g, 0.42, 0.012, b, 0.22, 0.17, STONE_LIGHT, Math.PI);
    {
      const z = 0.7;
      box(g, 0.2, 0.17, 0.2, LIME, 0.42, 0.72, z);
      box(g, 0.1, 0.13, 0.012, DARK, 0.42, 0.735, z + 0.1);
      bigRoof(g, 0.24, 0.2, 0.12, 0.885, SLATEB, LIME, 0.42, z - 0.01, { alongZ: true, over: 0.02, end: 0.02, t: 0.026 });
      box(g, 0.022, 0.022, 0.16, WOOD, 0.42, 0.905, z + 0.13);
      box(g, 0.006, 0.26, 0.006, DARK, 0.42, 0.645, z + 0.2);
      sackAt(g, 0.42, z + 0.2, '#e3d4ae', 0.57);
    }
    // Flygel mot gården
    timberStorey(g, 0.46, 0.42, 1.0, 0, -0.7, -0.27, OCHRE, TIMBER);
    box(g, 0.475, 0.05, 1.01, STONE_DARK, -0.7, 0, -0.27);
    for (const s of [-1, 1]) studRow(g, -0.7, 0.16, 7, 0.05, 0.35, -0.7 + s * 0.232, true, TIMBER);
    studRow(g, -0.86, -0.54, 3, 0.05, 0.35, -0.772, false, TIMBER);
    tiles(g, -0.7, 0.48, -0.79, 0.23, 0.42, 0.34, SLATEB, OCHRE, true);
    gableWork(g, -0.7, 0.4, 0.42, 0.34, -0.79);
    for (let i = 0; i < 3; i++) {
      panes(g, -0.932, 0.17, -0.6 + i * 0.32, 1, 0, { ry: -Math.PI / 2 });
      if (i !== 1) panes(g, -0.468, 0.17, -0.6 + i * 0.32, 1, 0, { ry: Math.PI / 2, glow: 0.5 });
    }
    gate(g, -0.468, 0.012, -0.28, 0.12, 0.16, WOOD, Math.PI / 2);
    shed(g, 0.1, -0.8, 0.6);
    cart(g, -0.1, -0.42, 0.5, '#c9486a');
    crate(g, -0.28, -0.62, 0.1, 0.012);
    crate(g, -0.27, -0.61, 0.07, 0.1, 0.9);
    barrel(g, -0.36, 0.06, 0.012);
    barrel(g, -0.27, 0.13, 0.012, 0.85);
    sackAt(g, -0.33, -0.5);
    // Brunn på gården
    cyl(g, 0.08, 0.085, 0.09, STONE_MID, 0.2, 0.012, -0.12, 10);
    cyl(g, 0.06, 0.06, 0.006, WATER, 0.2, 0.1, -0.12, 10);
    for (const s of [-1, 1]) box(g, 0.018, 0.24, 0.018, WOOD, 0.2 + s * 0.075, 0.01, -0.12);
    bigRoof(g, 0.17, 0.13, 0.07, 0.24, SLATEB, WOOD, 0.2, -0.12, { over: 0.02, end: 0.015, t: 0.022 });
    fence(g, 0.94, 0.2, 0.94, -0.94);
    fence(g, 0.45, -0.94, 0.94, -0.94);
    parkTree(g, 0.72, -0.1, 1.5);
    apples(g, 0.72, -0.1, 1.5);
    parkTree(g, 0.68, -0.66, 1.2, '#5a9a3a');
    beds(g, 0.36, -0.55, 3);
    bench(g, 0.5, 0.1, 0);
    for (const s of [-1, 1]) {
      bush(g, x + s * 0.36, F + 0.05, 0.04);
    }
    stack(g, anim, -0.2, 0.98, 0.4, 0.36, CHIM);
    stack(g, anim, 0.68, 0.86, 0.42, 0.3, CHIM);
    stack(g, anim, -0.74, 0.66, -0.5, 0.26, CHIM);
  };
  const BACK = Math.PI,
    RED_SHUT = '#8f3b2f',
    BLUE_SHUT = '#3f5f8f',
    GREEN_SHUT = '#3f6f5a';
  // Långt hus med hög frontgavel i mitten
  const townhouse1 = (g, anim) => {
    plot(g, 2, 1);
    const B = -0.16,
      F = 0.4;
    let y = storeys(g, -0.14, 1.66, B, F - 0.02, [0.34, 0.27], ROSE);
    tiles(g, -0.14, 1.66, B, F - 0.02, y, 0.38, TILE, ROSE);
    for (const s of [-1, 1]) {
      panes(g, -0.14 + s * 0.53, 0.15, F - 0.05, 2, 0.24, { h: 0.11, box: s < 0, glow: s < 0 ? 0.5 : 0 });
      panes(g, -0.14 + s * 0.53, 0.42, F - 0.02, 2, 0.24, { shut: BLUE_SHUT, glow: s > 0 ? 0.5 : 0 });
    }
    y = storeys(g, -0.14, 0.5, 0.06, F + 0.03, [0.34, 0.27, 0.18], LIME);
    tiles(g, -0.14, 0.5, 0.06, F + 0.03, y, 0.32, TILE2, LIME, true);
    gableWork(g, -0.14, 0.42, y, 0.32, F + 0.03);
    door(g, -0.14, F - 0.03, 0.15, 0.17);
    lamp(g, -0.02, 0.2, F - 0.03);
    panes(g, -0.14, 0.43, F, 2, 0.2, { h: 0.12, glow: 0.5 });
    panes(g, -0.14, 0.67, F + 0.03, 2, 0.16, { h: 0.08 });
    panes(g, -0.14, 0.86, F + 0.03, 1, 0, { w: 0.05, h: 0.07 });
    panes(g, -0.14, 0.15, B, 4, 0.36, { ry: BACK });
    panes(g, -0.14, 0.42, B, 4, 0.36, { ry: BACK });
    seat(g, -0.66, F + 0.03);
    barrel(g, 0.28, F + 0.03, 0.012, 0.8);
    bush(g, -0.92, F - 0.03, 0.04);
    plank(g, 0.7, 0.98, F - 0.1);
    parkTree(g, 0.84, 0.0, 0.95);
    apples(g, 0.84, 0, 0.95);
    beds(g, 0.6, -0.42, 2);
    shed(g, -0.7, -0.345, 0.4);
    wash(g, -0.3, 0.1, -0.34);
    hive(g, 0.86, -0.34);
    stack(g, anim, -0.62, 0.8, 0.0, 0.3, CHIM);
    stack(g, anim, 0.42, 0.8, 0.0, 0.3, CHIM);
  };
  // Två gavelhus bredvid varandra och en hög port in till gården
  const townhouse2 = (g, anim) => {
    plot(g, 2, 1);
    const B = -0.18,
      F = 0.42;
    let y = storeys(g, -0.65, 0.66, B, F, [0.33, 0.29], SKY);
    tiles(g, -0.65, 0.66, B, F, y, 0.44, TILE2, SKY, true);
    gableWork(g, -0.65, 0.6, y, 0.44, F);
    gableWork(g, -0.65, 0.6, y, 0.44, B);
    door(g, -0.8, F - 0.03);
    panes(g, -0.55, 0.14, F - 0.03, 1, 0, { w: 0.14, h: 0.11, box: true, glow: 0.5 });
    panes(g, -0.65, 0.41, F, 2, 0.26, { shut: RED_SHUT, h: 0.11 });
    panes(g, -0.65, 0.68, F, 1, 0, { w: 0.07 });
    y = storeys(g, 0.01, 0.64, B + 0.04, F - 0.04, [0.32, 0.2], OCHRE);
    tiles(g, 0.01, 0.64, B + 0.04, F - 0.04, y, 0.42, TILE, OCHRE, true);
    gableWork(g, 0.01, 0.58, y, 0.42, F - 0.04);
    gableWork(g, 0.01, 0.58, y, 0.42, B + 0.04);
    door(g, 0.16, F - 0.07);
    panes(g, -0.09, 0.14, F - 0.07, 1, 0, { w: 0.14, h: 0.11, glow: 0.5 });
    panes(g, 0.01, 0.36, F - 0.04, 3, 0.18, { h: 0.09, box: true });
    panes(g, 0.01, 0.58, F - 0.04, 1, 0);
    for (const x of [-0.65, 0.01]) {
      panes(g, x, 0.14, x ? B + 0.04 : B, 2, 0.26, { ry: BACK });
    }
    // Porten: grova stolpar, tak av spån och halvöppna dörrar
    for (const x of [0.42, 0.9]) {
      box(g, 0.055, 0.44, 0.055, TIMBER, x, 0, F - 0.12);
      strut(g, x, 0.3, F - 0.12, x + (x < 0.6 ? 1 : -1) * 0.11, 0.43, F - 0.12, 0.026, TIMBER);
    }
    box(g, 0.56, 0.045, 0.06, TIMBER, 0.66, 0.42, F - 0.12);
    bigRoof(g, 0.58, 0.16, 0.09, 0.465, TILE2, TIMBER, 0.66, F - 0.12, { over: 0.03, end: 0.01, t: 0.026 });
    for (const s of [-1, 1]) {
      const p = group3(g, 0.66 + s * 0.21, 0.012, F - 0.12, s * 2.2);
      box(p, 0.19, 0.32, 0.022, BEAM, -s * 0.095);
      for (const h of [0.06, 0.24]) box(p, 0.17, 0.016, 0.03, IRON, -s * 0.09, h);
    }
    box(g, 0.42, 0.018, 0.62, COBBLE, 0.66, 0, -0.02);
    parkTree(g, 0.82, -0.3, 1.15);
    cart(g, 0.62, -0.06, 1.3, '#d9ad4e');
    logPile(g, 0.42, 0.01, -0.36, 0.2);
    shed(g, -0.1, -0.345, 0.36);
    beds(g, -0.7, -0.42, 2);
    crate(g, 0.44, 0.1, 0.09, 0.012);
    lamp(g, -0.68, 0.2, F - 0.03);
    barrel(g, -0.29, F, 0.012, 0.8);
    stack(g, anim, -0.47, 0.84, 0.0, 0.3, CHIM);
    stack(g, anim, 0.17, 0.72, 0.02, 0.28, CHIM);
  };
  // Stenhus med öppen loftgång och en liten bod med markis
  const townhouse3 = (g, anim) => {
    plot(g, 2, 1);
    const B = -0.16,
      F = 0.42,
      x = 0.33,
      w = 1.26;
    box(g, w, 0.36, F - B - 0.04, STONE, x, 0, (F - 0.04 + B) / 2);
    blocks(g, w, 0.33, F - B - 0.04, 0.02, x, (F - 0.04 + B) / 2, STONE, 22, 61);
    box(g, w + 0.01, 0.05, F - B - 0.02, STONE_DARK, x, 0, (F - 0.04 + B) / 2);
    // Loftet: väggen står indragen bakom räcket
    timberStorey(g, w - 0.012, 0.28, 0.4, 0.36, x, B + 0.2, SAGE, TIMBER);
    studRow(g, x - 0.5, x + 0.5, 6, 0.36, 0.28, B + 0.4, false, TIMBER);
    box(g, w, 0.03, F - B, WOOD, x, 0.35, (F + B) / 2);
    for (let i = 0; i < 6; i++) box(g, 0.03, 0.27, 0.03, TIMBER, x - w / 2 + 0.03 + (i * (w - 0.06)) / 5, 0.375, F - 0.025);
    box(g, w - 0.02, 0.022, 0.026, WOOD_LIGHT, x, 0.47, F - 0.022);
    for (let i = 0; i < 22; i++) box(g, 0.013, 0.09, 0.013, WOOD_LIGHT, x - w / 2 + 0.06 + (i * (w - 0.12)) / 21, 0.38, F - 0.022);
    box(g, w, 0.03, 0.035, TIMBER, x, 0.625, F - 0.025);
    tiles(g, x, w, B, F, 0.64, 0.38, TILE, SAGE);
    panes(g, x, 0.43, B + 0.4, 3, 0.34, { w: 0.09, h: 0.12, glow: 0.6 });
    gate(g, x + 0.38, 0.012, F - 0.04, 0.22, 0.17, STONE_LIGHT);
    door(g, x - 0.12, F - 0.04);
    panes(g, x - 0.38, 0.15, F - 0.04, 1, 0, { h: 0.11 });
    panes(g, x + 0.1, 0.15, F - 0.04, 1, 0, { h: 0.11 });
    panes(g, x, 0.14, B, 3, 0.36, { ry: BACK });
    panes(g, x, 0.44, B, 3, 0.36, { ry: BACK });
    // Sängkläder på vädring över räcket
    tag(box(g, 0.13, 0.1, 0.034, '#c4452f', x + 0.24, 0.395, F - 0.022), { snow: 0 });
    tag(box(g, 0.1, 0.08, 0.034, '#f6f1e2', x + 0.39, 0.415, F - 0.022), { snow: 0 });
    // Boden
    const y = storeys(g, -0.65, 0.62, B + 0.02, F - 0.1, [0.36], LIME);
    tiles(g, -0.65, 0.62, B + 0.02, F - 0.1, y, 0.34, TILE2, LIME, true);
    gableWork(g, -0.65, 0.56, y, 0.34, F - 0.1);
    gableWork(g, -0.65, 0.56, y, 0.34, B + 0.02);
    panes(g, -0.65, 0.45, F - 0.1, 1, 0);
    box(g, 0.34, 0.15, 0.016, DARK, -0.57, 0.13, F - 0.1);
    box(g, 0.38, 0.024, 0.1, WOOD_LIGHT, -0.57, 0.12, F - 0.06);
    for (let i = 0; i < 5; i++)
      tag(box(g, 0.055, 0.03, 0.05, ['#d9803a', '#e2c079', '#c4452f', '#7fae4a', '#e2c079'][i], -0.7 + i * 0.066, 0.144, F - 0.055), { snow: 0 });
    for (let i = 0; i < 6; i++) tag(cbox(g, 0.07, 0.012, 0.16, i % 2 ? '#f6f1e2' : '#c4452f', -0.745 + i * 0.07, 0.315, F - 0.03), { snow: 0.8 }).rotation.x = 0.45;
    door(g, -0.86, F - 0.1, 0.1, 0.15);
    parkTree(g, -0.72, -0.33, 0.8);
    apples(g, -0.72, -0.33, 0.8);
    beds(g, 0.0, -0.42, 2);
    shed(g, 0.5, -0.345, 0.4);
    hen(g, -0.3, -0.36, 1);
    hen(g, -0.38, -0.28, 3, '#b5703a');
    logPile(g, 0.82, 0.01, -0.34, 0.2);
    stack(g, anim, 0.0, 0.84, 0.0, 0.3, CHIM);
    stack(g, anim, 0.74, 0.84, 0.0, 0.3, CHIM);
  };
  // Gård med brunn, odling och träd bakom köpmansgårdarna
  function court(g, x, z, w, d) {
    box(g, w, 0.018, d, COBBLE, x, 0, z);
    const n = Math.floor(w / 0.12),
      m = Math.floor(d / 0.17);
    for (let i = 0; i < n * m; i++)
      box(g, 0.085, 0.007, 0.07, i % 3 ? '#c9c3b2' : '#9d9686', x - w / 2 + 0.07 + (i % n) * 0.115, 0.017, z - d / 2 + 0.09 + Math.floor(i / n) * 0.16).rotation.y =
        ((i % 5) - 2) * 0.15;
  }
  function drawWell(g, x, z) {
    cyl(g, 0.08, 0.085, 0.09, STONE_MID, x, 0.012, z, 10);
    cyl(g, 0.06, 0.06, 0.006, WATER, x, 0.1, z, 10);
    for (const s of [-1, 1]) box(g, 0.018, 0.24, 0.018, WOOD, x + s * 0.075, 0.01, z);
    bigRoof(g, 0.17, 0.13, 0.07, 0.24, SLATEB, WOOD, x, z, { over: 0.02, end: 0.015, t: 0.022 });
  }
  // Envåningsflygel längs z med gaveln bakåt
  function wing(g, x, from, to, wall, side) {
    const m = (from + to) / 2;
    timberStorey(g, 0.46, 0.42, to - from, 0, x, m, wall, TIMBER);
    box(g, 0.475, 0.05, to - from + 0.01, STONE_DARK, x, 0, m);
    for (const s of [-1, 1]) studRow(g, from + 0.12, to - 0.12, 5, 0.05, 0.35, x + s * 0.232, true, TIMBER);
    tiles(g, x, 0.48, from - 0.02, to, 0.42, 0.34, SLATEB, wall, true);
    gableWork(g, x, 0.4, 0.42, 0.34, from - 0.02);
    for (const z of [from + 0.2, to - 0.2]) for (const s of [-1, 1]) panes(g, x + s * 0.232, 0.17, z, 1, 0, { ry: (s * Math.PI) / 2, glow: s === side ? 0.5 : 0 });
    gate(g, x + side * 0.232, 0.012, m, 0.12, 0.16, WOOD, (side * Math.PI) / 2);
  }
  // Rådmansgården: bred korsvirkesfasad, hög mittgavel med port och takryttare
  const manor1 = (g, anim) => {
    plot(g, 2, 2);
    court(g, 0, -0.2, 0.9, 0.8);
    const F = 0.88,
      b = 0.26;
    let y = storeys(g, 0, 1.92, b, F - 0.04, [0.36, 0.3], OCHRE);
    tiles(g, 0, 1.92, b, F - 0.04, y, 0.4, SLATEB, OCHRE);
    for (const s of [-1, 1]) {
      panes(g, s * 0.66, 0.15, F - 0.07, 2, 0.26, { h: 0.12, box: true, glow: 0.5 });
      panes(g, s * 0.66, 0.45, F - 0.04, 2, 0.26, { shut: RED_SHUT, h: 0.12, glow: s < 0 ? 0.6 : 0 });
      const x = s * 0.68;
      box(g, 0.17, 0.13, 0.18, LIME, x, 0.76, 0.72);
      panes(g, x, 0.785, 0.81, 1, 0, { w: 0.07, h: 0.075 });
      bigRoof(g, 0.22, 0.17, 0.1, 0.885, SLATEB, LIME, x, 0.71, { alongZ: true, over: 0.02, end: 0.015, t: 0.024 });
    }
    y = storeys(g, 0, 0.72, b + 0.02, F + 0.02, [0.36, 0.3, 0.24], LIME);
    tiles(g, 0, 0.72, b + 0.02, F + 0.02, y, 0.42, SLATEB, LIME, true);
    gableWork(g, 0, 0.66, y, 0.42, F + 0.02);
    gableWork(g, 0, 0.66, y, 0.42, b + 0.02);
    gate(g, 0, 0.012, F - 0.04, 0.26, 0.18, STONE_LIGHT);
    for (const s of [-1, 1]) lamp(g, s * 0.2, 0.2, F - 0.04);
    panes(g, 0, 0.46, F - 0.01, 4, 0.165, { h: 0.13, glow: 0.6 });
    panes(g, 0, 0.74, F + 0.02, 3, 0.2, { h: 0.11, box: true });
    panes(g, 0, 0.98, F + 0.02, 1, 0);
    disc(g, 0.045, 0.016, GOLD, 0, 1.17, F + 0.026, 10);
    disc(g, 0.03, 0.024, RED, 0, 1.17, F + 0.026, 8);
    // Takryttare med klocka
    {
      const z = 0.56;
      for (const a of [-1, 1]) for (const c of [-1, 1]) box(g, 0.02, 0.16, 0.02, TIMBER, a * 0.05, 1.27, z + c * 0.05);
      box(g, 0.15, 0.03, 0.15, TIMBER, 0, 1.26, z);
      cone(g, 0.03, 0.05, GOLD, 0, 1.34, z, 8);
      const c = cone(g, 0.115, 0.17, SLATEB, 0, 1.43, z, 4);
      c.rotation.y = Math.PI / 4;
      tag(c, { snow: 0.9 });
      ball(g, 0.02, GOLD, 0, 1.61, z);
    }
    for (const h of [0.15, 0.45]) panes(g, 0, h, b, h < 0.2 ? 2 : 6, h < 0.2 ? 1.1 : 0.3, { ry: BACK });
    gate(g, 0, 0.012, b, 0.22, 0.17, STONE_LIGHT, BACK);
    wing(g, 0.72, -0.76, 0.24, ROSE, -1);
    shed(g, -0.05, -0.8, 0.5);
    drawWell(g, 0.1, -0.2);
    parkTree(g, -0.72, -0.12, 1.4);
    apples(g, -0.72, -0.12, 1.4);
    parkTree(g, -0.66, -0.64, 1.15, '#5a9a3a');
    beds(g, -0.36, -0.66, 3);
    fence(g, -0.94, 0.2, -0.94, -0.94);
    fence(g, -0.94, -0.94, -0.45, -0.94);
    cart(g, -0.2, 0.02, 0.4, '#c9486a');
    barrel(g, 0.4, -0.5, 0.012);
    crate(g, 0.38, -0.02, 0.1, 0.012);
    bush(g, -0.42, F + 0.04, 0.04);
    bush(g, 0.42, F + 0.04, 0.04);
    stack(g, anim, -0.42, 0.94, 0.5, 0.32, CHIM);
    stack(g, anim, 0.45, 0.94, 0.5, 0.32, CHIM);
    stack(g, anim, 0.76, 0.66, -0.5, 0.26, CHIM);
  };
  // Packhuset: högt kalkat stenhus med lastluckor och trapptorn, muren släpper in blicken i trädgården
  const manor2 = (g, anim) => {
    plot(g, 2, 2);
    court(g, 0.32, 0.1, 0.9, 0.7);
    const F = 0.88,
      b = 0.1,
      x = -0.52,
      w = 0.84,
      H = 0.98;
    box(g, w + 0.02, 0.07, F - b + 0.02, STONE_DARK, x, 0, (F + b) / 2);
    box(g, w, H, F - b, LIME, x, 0, (F + b) / 2);
    blocks(g, w, H - 0.1, F - b, 0.07, x, (F + b) / 2, '#d9cfb8', 24, 91);
    tiles(g, x, w, b, F, H, 0.52, SLATEB, LIME, true);
    for (const z of [F - 0.03, b + 0.03])
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const q = [w / 2 - 0.03, w / 3 - 0.02, w / 6 - 0.01][i],
            h = [0.02, 0.2, 0.37][i];
          tag(box(g, 0.07, 0.13, 0.07, STONE_LIGHT, x + s * q, H + h, z), { snow: 0.9 });
        }
    box(g, 0.1, 0.13, 0.07, STONE_LIGHT, x, H + 0.47, F - 0.03);
    ball(g, 0.026, GOLD, x, H + 0.62, F - 0.03);
    // Lastluckor ovanför varandra under lyftbommen
    door(g, x, F, 0.2, 0.17, STONE_LIGHT);
    for (const y of [0.42, 0.7, 1.0]) {
      box(g, 0.2, 0.18, 0.014, STONE_LIGHT, x, y - 0.015, F);
      box(g, 0.14, 0.15, 0.024, BEAM, x, y, F);
      box(g, 0.008, 0.15, 0.03, DARK, x, y, F);
      for (const s of [-1, 1]) box(g, 0.06, 0.012, 0.032, IRON, x + s * 0.036, y + 0.1, F);
    }
    box(g, 0.03, 0.03, 0.15, WOOD, x, 1.24, F + 0.02);
    box(g, 0.006, 0.62, 0.006, DARK, x, 0.63, F + 0.085);
    crate(g, x, F + 0.05, 0.09, 0.55, 0);
    for (const y of [0.15, 0.44, 0.72]) for (const s of [-1, 1]) panes(g, x + s * 0.28, y, F, 1, 0, { h: 0.12, glow: y === 0.44 ? 0.7 : 0 });
    for (const y of [0.2, 0.5, 0.8]) panes(g, x, y, b, 2, 0.34, { ry: BACK, h: 0.12 });
    for (const z of [0.34, 0.64]) for (const y of [0.44, 0.72]) panes(g, x - w / 2, y, z, 1, 0, { ry: -Math.PI / 2, h: 0.12 });
    // Trapptornet
    {
      const tx = 0.02,
        tz = 0.56;
      cyl(g, 0.17, 0.18, 1.02, LIME, tx, 0, tz, 10);
      cyl(g, 0.185, 0.19, 0.07, STONE_DARK, tx, 0, tz, 10);
      for (const y of [0.5, 1.0]) cyl(g, 0.18, 0.18, 0.03, STONE_LIGHT, tx, y, tz, 10);
      tag(cone(g, 0.205, 0.42, SLATEB, tx, 1.03, tz, 10), { snow: 0.9 });
      ball(g, 0.022, GOLD, tx, 1.46, tz);
      [
        [0, 0.3],
        [0.7, 0.55],
        [0.2, 0.8]
      ].forEach(([a, y]) => panes(g, tx + Math.sin(a) * 0.165, y, tz + Math.cos(a) * 0.165, 1, 0, { ry: a, w: 0.045, h: 0.1, glow: 0.6 }));
      gate(g, tx, 0.012, tz + 0.165, 0.1, 0.15, STONE_LIGHT);
    }
    // Muren med port, och trädgården innanför
    for (const [c, l] of [
      [0.31, 0.26],
      [0.85, 0.22]
    ]) {
      box(g, l, 0.2, 0.07, LIME, c, 0, F - 0.05);
      tag(box(g, l + 0.01, 0.03, 0.1, SLATEB, c, 0.2, F - 0.05), { snow: 0.9 });
    }
    for (const s of [-1, 1]) box(g, 0.06, 0.34, 0.09, STONE_LIGHT, 0.59 + s * 0.13, 0, F - 0.05);
    bigRoof(g, 0.32, 0.11, 0.08, 0.34, SLATEB, LIME, 0.59, F - 0.05, { over: 0.03, end: 0.02, t: 0.024 });
    gate(g, 0.59, 0.012, F - 0.06, 0.17, 0.17, STONE_LIGHT);
    tag(box(g, 0.07, 0.2, 0.07, LIME, 0.93, 0, 0.52), { snow: 0 });
    box(g, 0.05, 0.2, 0.62, LIME, 0.955, 0, 0.5);
    tag(box(g, 0.08, 0.03, 0.62, SLATEB, 0.95, 0.2, 0.5), { snow: 0.9 });
    parkTree(g, 0.74, 0.5, 1.35);
    apples(g, 0.74, 0.5, 1.35);
    drawWell(g, 0.42, 0.3);
    // Korsvirkeslänga längst bak
    const y = storeys(g, 0.3, 1.3, -0.72, -0.2, [0.36, 0.22], OCHRE);
    tiles(g, 0.3, 1.3, -0.72, -0.2, y, 0.36, SLATEB, OCHRE);
    door(g, 0.3, -0.23);
    panes(g, 0.62, 0.15, -0.23, 2, 0.24, { glow: 0.5 });
    panes(g, 0.0, 0.15, -0.23, 2, 0.24);
    panes(g, 0.3, 0.4, -0.2, 5, 0.23, { h: 0.09, box: true });
    panes(g, 0.3, 0.15, -0.72, 4, 0.3, { ry: BACK });
    panes(g, 0.3, 0.4, -0.72, 5, 0.24, { ry: BACK, h: 0.09 });
    parkTree(g, -0.7, -0.3, 1.2, '#5a9a3a');
    beds(g, -0.68, -0.8, 3);
    hive(g, -0.86, -0.02);
    fence(g, -0.94, 0.02, -0.94, -0.94);
    fence(g, -0.94, -0.94, 0.94, -0.94);
    wash(g, 0.4, 0.8, -0.84);
    barrel(g, -0.02, F - 0.08, 0.012);
    sackAt(g, -0.2, F + 0.04);
    stack(g, anim, x + 0.2, 1.2, 0.4, 0.36, CHIM);
    stack(g, anim, 0.0, 0.8, -0.46, 0.28, CHIM);
    stack(g, anim, 0.7, 0.8, -0.46, 0.28, CHIM);
  };
  // Trelängsgården: två gavlar mot gatan, porthus mellan dem och stora huset innerst
  const manor3 = (g, anim) => {
    plot(g, 2, 2);
    court(g, 0, 0.2, 0.86, 1.2);
    const F = 0.88;
    // Stora huset
    let y = storeys(g, 0, 1.86, -0.72, -0.16, [0.36, 0.3], LIME);
    tiles(g, 0, 1.86, -0.72, -0.16, y, 0.42, SLATEB, LIME);
    y = storeys(g, 0, 0.5, -0.5, -0.1, [0.36, 0.3, 0.18], LIME);
    tiles(g, 0, 0.5, -0.5, -0.1, y, 0.3, SLATEB, LIME, true);
    gableWork(g, 0, 0.44, y, 0.3, -0.1);
    door(g, 0, -0.16, 0.16, 0.17);
    panes(g, 0, 0.45, -0.13, 2, 0.2, { h: 0.12, glow: 0.6 });
    panes(g, 0, 0.7, -0.1, 2, 0.17, { h: 0.09 });
    panes(g, 0, 0.15, -0.72, 5, 0.34, { ry: BACK });
    panes(g, 0, 0.44, -0.72, 5, 0.34, { ry: BACK });
    // Flyglarna: tegel till vänster, korsvirke till höger
    {
      const x = -0.7,
        w = 0.54,
        H = 0.62,
        b = -0.1;
      box(g, w + 0.02, 0.06, F - b, STONE_DARK, x, 0, (F + b) / 2 + 0.01);
      box(g, w, H, F - b, BRICK, x, 0, (F + b) / 2);
      tileRows(group3(g, x, 0, (F + b) / 2 - 0.03, Math.PI / 2), F - b - 0.12, w - 0.06, 0.38, H, SLATEB, BRICK, { over: 0.014, rows: 4, cols: 6 });
      for (let i = 0; i < 4; i++) {
        const q = w - i * 0.13;
        box(g, q, 0.12, 0.07, BRICK, x, H + i * 0.12, F - 0.035);
        tag(box(g, q + 0.012, 0.022, 0.085, STONE_LIGHT, x, H + (i + 1) * 0.12 - 0.01, F - 0.035), { snow: 0.9 });
      }
      box(g, w + 0.004, 0.022, 0.016, STONE_LIGHT, x, 0.35, F + 0.003);
      panes(g, x, 0.15, F, 2, 0.24, { h: 0.12 });
      panes(g, x, 0.42, F, 2, 0.22, { h: 0.13, glow: 0.7 });
      panes(g, x, 0.74, F, 1, 0, { h: 0.11 });
      ball(g, 0.024, GOLD, x, H + 0.5, F - 0.035);
      gate(g, x + w / 2, 0.012, 0.3, 0.13, 0.16, STONE_LIGHT, Math.PI / 2);
      for (const z of [0.08, 0.55]) {
        panes(g, x + w / 2, 0.4, z, 1, 0, { ry: Math.PI / 2, glow: 0.6 });
        panes(g, x - w / 2, 0.4, z, 1, 0, { ry: -Math.PI / 2 });
      }
    }
    y = storeys(g, 0.7, 0.54, -0.1, F, [0.34, 0.26], ROSE);
    tiles(g, 0.7, 0.54, -0.1, F, y, 0.42, SLATEB, ROSE, true);
    gableWork(g, 0.7, 0.48, y, 0.42, F);
    door(g, 0.58, F - 0.03);
    panes(g, 0.8, 0.15, F - 0.03, 1, 0, { box: true, glow: 0.5 });
    panes(g, 0.7, 0.42, F, 2, 0.23, { shut: GREEN_SHUT, h: 0.11 });
    panes(g, 0.7, 0.68, F, 1, 0);
    for (const z of [0.12, 0.6]) for (const s of [-1, 1]) panes(g, 0.7 + s * 0.266, 0.42, z, 1, 0, { ry: (s * Math.PI) / 2, glow: s < 0 ? 0.6 : 0 });
    gate(g, 0.434, 0.012, 0.36, 0.14, 0.16, WOOD, -Math.PI / 2);
    // Porthuset
    for (const s of [-1, 1]) {
      box(g, 0.22, 0.24, 0.08, LIME, s * 0.32, 0, F - 0.12);
      tag(box(g, 0.22, 0.03, 0.11, SLATEB, s * 0.32, 0.24, F - 0.12), { snow: 0.9 });
      box(g, 0.07, 0.4, 0.12, STONE_LIGHT, s * 0.19, 0, F - 0.12);
      lamp(g, s * 0.19, 0.24, F - 0.06);
      const p = group3(g, s * 0.155, 0.012, F - 0.08, s * 2.0);
      box(p, 0.15, 0.3, 0.022, BEAM, -s * 0.075);
      for (const h of [0.06, 0.22]) box(p, 0.14, 0.014, 0.03, IRON, -s * 0.075, h);
    }
    box(g, 0.46, 0.06, 0.13, STONE_LIGHT, 0, 0.38, F - 0.12);
    bigRoof(g, 0.48, 0.14, 0.11, 0.44, SLATEB, LIME, 0, F - 0.12, { over: 0.035, end: 0.02, t: 0.026 });
    drawWell(g, -0.18, 0.3);
    parkTree(g, 0.22, 0.36, 1.1);
    cart(g, -0.12, 0.04, 0.3, '#d9ad4e');
    crate(g, 0.34, 0.04, 0.1, 0.012);
    barrel(g, -0.35, 0.66, 0.012);
    beds(g, -0.7, -0.93, 1);
    beds(g, -0.3, -0.93, 1);
    shed(g, 0.6, -0.85, 0.5);
    bush(g, 0.1, -0.86, 0.07);
    hen(g, -0.02, 0.5, 1.2);
    hen(g, 0.08, 0.2, 4, '#b5703a');
    stack(g, anim, -0.55, 0.92, -0.44, 0.34, CHIM);
    stack(g, anim, 0.55, 0.92, -0.44, 0.34, CHIM);
    stack(g, anim, -0.6, 0.86, 0.4, 0.28, CHIM);
    stack(g, anim, 0.8, 0.88, 0.4, 0.28, CHIM);
  };

  const TOWNHOUSES = [townhouse0, townhouse1, townhouse2, townhouse3],
    MANORS = [manor0, manor1, manor2, manor3];
  MODELS.house = cottage;
  MODELS.townhouse = (g, anim, mask, v = 0) => TOWNHOUSES[v](g, anim);
  MODELS.manor = (g, anim, mask, v = 0) => MANORS[v](g, anim);

  // ---------- Husen längs gatan ----------
  const PEACH = '#e8b98a',
    INN = '#4c6a92',
    COPPER2 = '#d98545',
    HOT = '#ff7a1a',
    AWN = ['#c4452f', '#f6f1e2'];
  function pretzelSign(g, x, y, z) {
    const r = geo('pretzel', () => new THREE.TorusGeometry(0.043, 0.016, 5, 9));
    mesh(g, r, '#e89a30', x - 0.026, y, z).scale.setScalar(0.8);
    mesh(g, r, '#e89a30', x + 0.026, y, z).scale.setScalar(0.8);
    strut(g, x - 0.03, y - 0.03, z, x + 0.03, y - 0.055, z, 0.018, '#e89a30');
    strut(g, x + 0.03, y - 0.03, z, x - 0.03, y - 0.055, z, 0.018, '#e89a30');
  }
  function keg(g, x, y, z, len = 0.15, r = 0.046) {
    disc(g, r, len, WOOD_LIGHT, x, y, z, 10);
    disc(g, r * 0.8, len + 0.006, BEAM, x, y, z, 10);
    for (const s of [-1, 1]) disc(g, r * 1.05, 0.012, IRON, x, y, z + s * len * 0.34, 10);
  }
  function herb(g, x, z, c, n = 4) {
    box(g, 0.2, 0.03, 0.1, '#7d5128', x, 0.012, z);
    for (let i = 0; i < n; i++) {
      tag(cone(g, 0.018, 0.06, '#5fa83c', x - 0.07 + i * 0.047, 0.04, z + ((i % 2) - 0.5) * 0.03, 5), { snow: 0.6 });
      box(g, 0.014, 0.014, 0.014, c, x - 0.07 + i * 0.047, 0.095, z + ((i % 2) - 0.5) * 0.03);
    }
  }
  // Bageri: gavelhus med disk under markis och den murade ugnen i gluggen mot grannen
  MODELS.bakery = (g, anim) => {
    plot(g, 1, 1);
    const B = -0.18,
      F = 0.36,
      x = -0.14,
      w = 0.66;
    const y = storeys(g, x, w, B, F, [0.36], PEACH);
    tiles(g, x, w, B, F, y, 0.42, TILE, PEACH, true);
    gableWork(g, x, w - 0.06, y, 0.42, F);
    gableWork(g, x, w - 0.06, y, 0.42, B);
    panes(g, x, y + 0.1, F, 1, 0, { shut: '#3f6f5a', glow: 0.5 });
    door(g, x - 0.2, F);
    panes(g, x - 0.33, 0.16, 0.1, 1, 0, { ry: -Math.PI / 2 });
    panes(g, x, 0.15, B, 2, 0.28, { ry: Math.PI });
    // Butiksluckan: varmt ljus, brödhyllor och disk under randig markis
    box(g, 0.3, 0.18, 0.012, TIMBER, x + 0.1, 0.115, F);
    tag(box(g, 0.27, 0.15, 0.016, '#f0b95a', x + 0.1, 0.13, F), { glow: 0.6 });
    for (let r = 0; r < 2; r++) {
      box(g, 0.26, 0.01, 0.03, WOOD, x + 0.1, 0.175 + r * 0.05, F + 0.008);
      if (!r) for (let i = 0; i < 5; i++) box(g, 0.034, 0.022, 0.024, i % 2 ? '#d58a2e' : '#b8701f', x - 0.01 + i * 0.054, 0.185, F + 0.014);
    }
    box(g, 0.34, 0.024, 0.11, WOOD_LIGHT, x + 0.1, 0.12, F + 0.05);
    for (const s of [-1, 1]) {
      box(g, 0.02, 0.115, 0.02, WOOD, x + 0.1 + s * 0.145, 0.006, F + 0.085);
      strut(g, x + 0.1 + s * 0.17, 0.25, F + 0.01, x + 0.1 + s * 0.17, 0.3, F + 0.12, 0.01, IRON);
    }
    for (let i = 0; i < 6; i++) {
      tag(cbox(g, 0.058, 0.014, 0.15, AWN[i % 2], x - 0.045 + i * 0.058, 0.315, F + 0.06), { snow: 0.8 }).rotation.x = 0.45;
      box(g, 0.05, 0.026, 0.008, AWN[i % 2], x - 0.045 + i * 0.058, 0.258, F + 0.128);
    }
    for (let i = 0; i < 3; i++) ball(g, 0.03, ['#eeb04a', '#d58a2e', '#e3a03c'][i], x - 0.02 + i * 0.062, 0.158, F + 0.05).scale.set(1.1, 0.75, 0.95);
    cyl(g, 0.036, 0.03, 0.03, '#b98a4e', x + 0.21, 0.144, F + 0.05, 8);
    for (let i = 0; i < 3; i++) strut(g, x + 0.2 + i * 0.01, 0.16, F + 0.05, x + 0.185 + i * 0.024, 0.225, F + 0.045, 0.014, '#d99a3c');
    box(g, 0.012, 0.012, 0.1, IRON, x - 0.29, 0.36, F + 0.05);
    box(g, 0.006, 0.03, 0.006, IRON, x - 0.29, 0.335, F + 0.085);
    pretzelSign(g, x - 0.29, 0.295, F + 0.085);
    // Ugnen i gluggen
    box(g, 0.29, 0.13, 0.4, STONE_MID, 0.345, 0, 0.1);
    blocks(g, 0.29, 0.12, 0.4, 0, 0.345, 0.1, STONE_MID, 10, 31);
    lathe(
      g,
      [
        [0.14, 0],
        [0.13, 0.07],
        [0.09, 0.13],
        [0, 0.165]
      ],
      '#d98a5c',
      0.345,
      0.13,
      0.12,
      10
    );
    cyl(g, 0.144, 0.146, 0.02, '#b4623c', 0.345, 0.13, 0.12, 10);
    box(g, 0.15, 0.11, 0.05, '#a8532f', 0.345, 0.13, 0.235);
    tag(box(g, 0.1, 0.075, 0.02, HOT, 0.345, 0.138, 0.257), { glow: 1.5 });
    box(g, 0.18, 0.022, 0.07, STONE_LIGHT, 0.345, 0.116, 0.285);
    anim.flames.push({ x: 0.345, y: 0.16, z: 0.275, size: 1 });
    stack(g, anim, 0.345, 0.2, -0.04, 0.62, CHIM);
    strut(g, 0.47, 0.02, 0.37, 0.455, 0.4, 0.25, 0.014, WOOD_LIGHT);
    box(g, 0.055, 0.075, 0.012, WOOD_LIGHT, 0.455, 0.36, 0.255);
    // Gården: vete, ved och mjölsäckar
    shed(g, -0.24, -0.36);
    logPile(g, 0.35, 0.01, -0.34, 0.2);
    sackAt(g, 0.02, -0.3);
    sackAt(g, 0.1, -0.35, '#d3c090');
    sackAt(g, 0.07, -0.25);
    barrel(g, 0.18, -0.42, 0.012, 0.8);
    bush(g, -0.45, F + 0.05, 0.035);
  };
  // Värdshus: stenbotten, utkragad övervåning, blått tak och tunnskjul
  MODELS.tavern = (g, anim) => {
    plot(g, 1, 1);
    const B = -0.18,
      F = 0.36,
      x = -0.08,
      w = 0.74,
      lit = { glow: 0.8 };
    box(g, w - 0.02, 0.34, F - B - 0.05, STONE_MID, x, 0, (F - 0.05 + B) / 2);
    box(g, w, 0.05, F - B - 0.03, STONE_DARK, x, 0, (F - 0.05 + B) / 2);
    blocks(g, w - 0.02, 0.28, F - B - 0.05, 0.05, x, (F - 0.05 + B) / 2, STONE_MID, 18, 51);
    const p = group3(g, 0, 0.34);
    const y = 0.28;
    timberStorey(p, w - 0.012, y, F - B, 0, x, (F + B) / 2, LIME, TIMBER);
    for (const z of [F, B]) studRow(p, x - w / 2 + 0.1, x + w / 2 - 0.1, 4, 0, y, z, false, TIMBER);
    box(p, w + 0.01, 0.03, F - B + 0.02, TIMBER, x, -0.015, (F + B) / 2);
    for (let i = 0; i < 7; i++) box(p, 0.026, 0.03, 0.06, WOOD_LIGHT, x - w / 2 + 0.05 + (i * (w - 0.1)) / 6, -0.042, F - 0.02);
    tiles(p, x, w, B, F, y, 0.46, INN, LIME, true);
    gableWork(p, x, w - 0.06, y, 0.46, F);
    gableWork(p, x, w - 0.06, y, 0.46, B);
    panes(p, x, 0.09, F, 3, 0.22, { ...lit, h: 0.12, shut: '#8f3b2f', box: true });
    panes(p, x, y + 0.11, F, 1, 0, lit);
    for (const z of [0, 0.2]) panes(p, x - w / 2 + 0.004, 0.09, z, 1, 0, { ry: -Math.PI / 2, ...lit, h: 0.12 });
    panes(p, x, 0.09, B, 3, 0.2, { ry: Math.PI });
    gate(g, x, 0.012, F - 0.05, 0.17, 0.17, STONE_LIGHT);
    box(g, 0.27, 0.022, 0.07, STONE_MID, x, 0.01, F - 0.02);
    for (const s of [-1, 1]) {
      panes(g, x + s * 0.25, 0.14, F - 0.05, 1, 0, { ...lit, w: 0.1, h: 0.11 });
      lamp(g, x + s * 0.135, 0.17, F - 0.05);
    }
    // Tunnskjulet i gluggen
    for (let i = 0; i < 3; i++) tag(cbox(g, 0.2, 0.024, 0.135, tone(INN, i % 2 ? -0.03 : -0.07), 0.4, 0.285, -0.1 + i * 0.14), { snow: 0.9 }).rotation.z = -0.3;
    for (const z of [-0.14, 0.24]) box(g, 0.026, 0.25, 0.026, WOOD, 0.478, 0, z);
    for (const z of [0.17, 0.0])
      for (const [a, b] of [
        [0.355, 0.06],
        [0.445, 0.06],
        [0.4, 0.143]
      ])
        keg(g, a, b, z, 0.14, 0.042);
    // Skylten hänger från hörnstolpen, fri från fönstren: en guldkrus på rund träskiva
    box(g, 0.19, 0.02, 0.02, IRON, x + w / 2 + 0.075, 0.6, F - 0.03);
    strut(g, x + w / 2, 0.5, F - 0.03, x + w / 2 + 0.1, 0.6, F - 0.03, 0.014, IRON);
    const sign = mover(g, 'swing', x + w / 2 + 0.105, 0.6, F - 0.03);
    for (const s of [-0.03, 0.03]) box(sign, 0.007, 0.04, 0.007, IRON, s, -0.04);
    disc(sign, 0.078, 0.018, '#4a2a12', 0, -0.105, 0, 14);
    disc(sign, 0.067, 0.024, '#2f4a6e', 0, -0.105, 0, 14);
    box(sign, 0.052, 0.058, 0.034, GOLD, -0.008, -0.14);
    box(sign, 0.06, 0.02, 0.038, '#fff8e8', -0.008, -0.084);
    for (const [a, b, c, d] of [
      [0.03, 0.01, -0.1, 0.024],
      [0.03, 0.01, -0.132, 0.024],
      [0.04, 0.034, -0.132, 0.01]
    ])
      box(sign, d, b, 0.03, GOLD, a, c);
    // Långbord med krus på gatan, trädgård bakom
    seat(g, -0.31, F + 0.105, 0.2);
    box(g, 0.2, 0.018, 0.06, WOOD_LIGHT, -0.31, 0.09, F + 0.045);
    for (const s of [-1, 1]) box(g, 0.018, 0.09, 0.05, WOOD, -0.31 + s * 0.075, 0.006, F + 0.045);
    for (let i = 0; i < 3; i++) cyl(g, 0.013, 0.013, 0.03, GOLD, -0.36 + i * 0.05, 0.108, F + 0.035 + (i % 2) * 0.02, 6);
    barrel(g, 0.17, F + 0.06, 0.012, 0.85);
    parkTree(g, -0.3, -0.35, 0.75);
    apples(g, -0.3, -0.35, 0.75);
    for (const [a, b] of [
      [0.0, -0.34],
      [0.24, -0.36]
    ]) {
      cyl(g, 0.065, 0.065, 0.016, WOOD_LIGHT, a, 0.085, b, 9);
      cyl(g, 0.016, 0.024, 0.08, WOOD, a, 0.006, b, 5);
      for (const s of [-1, 1]) cyl(g, 0.024, 0.028, 0.05, BEAM, a + s * 0.095, 0.01, b, 6);
    }
    stack(g, anim, x + 0.12, 0.8, -0.02, 0.36);
  };
  // Bryggeri: halva huset är öppet mot gatan med kopparkitteln över elden
  MODELS.brewery = (g, anim) => {
    plot(g, 1, 1);
    const B = -0.2,
      F = 0.36,
      z0 = (F + B) / 2;
    storeys(g, -0.24, 0.44, B, F, [0.42], OCHRE);
    box(g, 0.94, 0.05, F - B, OCHRE, 0, 0.4, z0);
    // Brygghallen är öppen mot gatan: vägg bak och på sidan, stenlagt golv
    box(g, 0.5, 0.42, 0.04, OCHRE, 0.22, 0, B + 0.02);
    studRow(g, 0.06, 0.42, 3, 0.03, 0.38, B, false, TIMBER);
    box(g, 0.04, 0.42, F - B - 0.04, OCHRE, 0.445, 0, z0 - 0.02);
    studRow(g, B + 0.08, F - 0.12, 3, 0.02, 0.38, 0.467, true, TIMBER);
    box(g, 0.44, 0.018, F - B - 0.04, COBBLE, 0.22, 0, z0);
    for (let i = 0; i < 12; i++)
      box(g, 0.08, 0.006, 0.07, i % 3 ? '#c9c3b2' : '#9d9686', 0.06 + (i % 4) * 0.105, 0.017, -0.06 + Math.floor(i / 4) * 0.15).rotation.y = ((i % 5) - 2) * 0.12;
    for (const x of [0.02, 0.44]) {
      box(g, 0.045, 0.44, 0.045, TIMBER, x, 0, F - 0.02);
      strut(g, x, 0.3, F - 0.02, x + (x < 0.2 ? 0.1 : -0.1), 0.42, F - 0.02, 0.026, TIMBER);
    }
    box(g, 0.5, 0.045, 0.05, TIMBER, 0.22, 0.41, F - 0.02);
    tiles(g, 0, 0.96, B, F, 0.44, 0.34, TILE, OCHRE);
    // Lanterninen släpper ut ångan
    box(g, 0.36, 0.1, 0.13, DARK, 0, 0.72, z0);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) box(g, 0.02, 0.1, 0.012, TIMBER, -0.168 + i * 0.056, 0.72, z0 + s * 0.068);
    bigRoof(g, 0.42, 0.18, 0.1, 0.82, TILE2, TIMBER, 0, z0, { over: 0.03, end: 0, t: 0.03 });
    anim.smoke.push({ x: 0, y: 0.86, z: z0 + 0.1, size: 0.8 });
    gate(g, -0.24, 0.012, F, 0.2, 0.18, STONE_LIGHT);
    lamp(g, -0.09, 0.24, F);
    panes(g, -0.24, 0.16, B, 2, 0.2, { ry: Math.PI });
    panes(g, -0.463, 0.17, z0, 1, 0, { ry: -Math.PI / 2 });
    // Kopparkitteln på sin murade eldstad
    cyl(g, 0.14, 0.15, 0.1, STONE_DARK, 0.23, 0.015, 0.2, 10);
    for (let i = 0; i < 5; i++)
      box(
        g,
        0.06,
        0.03,
        0.012,
        i % 2 ? STONE_MID : '#8a8e8c',
        0.23 + Math.sin(i * 1.1 - 2.2) * 0.145,
        0.03 + (i % 2) * 0.04,
        0.2 + Math.cos(i * 1.1 - 2.2) * 0.145
      ).rotation.y = i * 1.1 - 2.2;
    tag(box(g, 0.09, 0.06, 0.02, HOT, 0.23, 0.022, 0.345), { glow: 1.5 });
    box(g, 0.12, 0.014, 0.03, STONE_LIGHT, 0.23, 0.084, 0.345);
    anim.flames.push({ x: 0.23, y: 0.04, z: 0.36, size: 0.9 });
    lathe(
      g,
      [
        [0.12, 0],
        [0.135, 0.06],
        [0.11, 0.14],
        [0.045, 0.19],
        [0.035, 0.24]
      ],
      COPPER2,
      0.23,
      0.115,
      0.2,
      12
    );
    cyl(g, 0.137, 0.137, 0.014, tone(COPPER2, -0.12), 0.23, 0.17, 0.2, 12);
    strut(g, 0.23, 0.35, 0.2, 0.36, 0.3, 0.1, 0.03, COPPER2);
    strut(g, 0.36, 0.31, 0.1, 0.36, 0.12, 0.1, 0.026, COPPER2);
    cyl(g, 0.07, 0.06, 0.12, WOOD_LIGHT, 0.36, 0.018, 0.08, 10);
    for (const y of [0.04, 0.1]) cyl(g, 0.074, 0.07, 0.012, IRON, 0.36, y, 0.08, 10);
    for (let i = 0; i < 2; i++) keg(g, 0.08 + i * 0.09, 0.065, -0.08, 0.14, 0.042);
    keg(g, 0.125, 0.145, -0.08, 0.14, 0.042);
    // Humle på stör vid väggen, tunnor och maltsäckar
    box(g, 0.012, 0.36, 0.012, WOOD, -0.46, 0, F + 0.02);
    for (let i = 0; i < 7; i++) tag(ball(g, 0.021, i % 2 ? '#8fcf5a' : '#6fb54a', -0.45 + Math.sin(i * 2) * 0.018, 0.05 + i * 0.05, F + 0.03), { snow: 0.5 });
    barrel(g, -0.06, F + 0.07, 0.012, 0.95);
    sackAt(g, -0.38, F + 0.08);
    sackAt(g, -0.3, -0.3, '#d3c090');
    sackAt(g, -0.21, -0.33);
    logPile(g, -0.36, 0.01, -0.36, 0.18);
    parkTree(g, 0.33, -0.36, 0.75);
    crate(g, 0.05, -0.36, 0.1, 0.012);
    crate(g, 0.05, -0.36, 0.08, 0.098, 0.8);
    stack(g, anim, 0.3, 0.6, -0.02, 0.4, CHIM);
  };
  // Sjukstuga (2x1): långhus med valvgång, klockstapel och örtagård
  MODELS.infirmary = (g, anim) => {
    plot(g, 2, 1);
    const B = -0.18,
      F = 0.4,
      x = -0.28,
      w = 1.36,
      G = F - 0.16;
    box(g, w, 0.69, G - B, LIME, x, 0, (G + B) / 2);
    box(g, w + 0.01, 0.05, G - B + 0.01, STONE_DARK, x, 0, (G + B) / 2);
    box(g, w, 0.31, 0.16, LIME, x, 0.38, F - 0.08);
    box(g, w - 0.02, 0.02, 0.17, COBBLE, x, 0, F - 0.075);
    // Valvgången
    for (let i = 0; i < 6; i++) {
      const u = x - w / 2 + 0.05 + (i * (w - 0.1)) / 5;
      box(g, 0.062, 0.34, 0.062, STONE_LIGHT, u, 0.02, F - 0.045);
      box(g, 0.085, 0.04, 0.085, STONE_MID, u, 0.01, F - 0.045);
      box(g, 0.085, 0.03, 0.085, STONE_MID, u, 0.355, F - 0.045);
    }
    for (let i = 0; i < 5; i++) {
      const u = x - w / 2 + 0.05 + ((i + 0.5) * (w - 0.1)) / 5;
      for (const [r, c, z] of [
        [0.118, STONE_LIGHT, F - 0.004],
        [0.098, DARK, F + 0.002]
      ])
        halfVault(g, r, 0.016, c, u, 0.382, z, 0.8).rotation.set(0, Math.PI / 2, -Math.PI / 2);
    }
    box(g, w + 0.012, 0.022, 0.012, STONE_LIGHT, x, 0.505, F + 0.003);
    tiles(g, x, w, B, F, 0.69, 0.35, TILE2, LIME);
    panes(g, x, 0.54, F, 5, (w - 0.1) / 5, { glow: 0.5, h: 0.075 });
    for (const y of [0.15, 0.42]) panes(g, x, y, B, 5, 0.25, { ry: Math.PI });
    for (const y of [0.15, 0.42]) panes(g, x - w / 2 + 0.004, y, 0.03, 1, 0, { ry: -Math.PI / 2 });
    door(g, x, G, 0.15, 0.18);
    lamp(g, x + 0.12, 0.19, G);
    for (const i of [-2, -1, 1, 2]) panes(g, x + i * 0.252, 0.17, G, 1, 0, { glow: i % 2 ? 0.6 : 0 });
    // Bänk med filt, tvättfat och krycka i valvgången
    seat(g, x - 0.25, G + 0.05, 0.17);
    tag(box(g, 0.08, 0.014, 0.052, '#4f78b8', x - 0.28, 0.078, G + 0.05), { snow: 0 });
    cyl(g, 0.034, 0.026, 0.022, COPPER2, x + 0.25, 0.1, G + 0.05, 9);
    box(g, 0.07, 0.08, 0.05, WOOD, x + 0.25, 0.02, G + 0.05);
    // Skylt: vit duk med grönt örtkors
    box(g, 0.012, 0.012, 0.09, IRON, x + 0.63, 0.61, F + 0.04);
    tag(box(g, 0.09, 0.11, 0.01, '#f6f1e2', x + 0.63, 0.485, F + 0.075), { snow: 0 });
    box(g, 0.022, 0.07, 0.016, '#4f8f45', x + 0.63, 0.505, F + 0.075);
    box(g, 0.062, 0.022, 0.016, '#4f8f45', x + 0.63, 0.532, F + 0.075);
    // Klockstapeln
    {
      const z = 0.11;
      box(g, 0.18, 0.07, 0.18, LIME, x, 0.95, z);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.025, 0.18, 0.025, TIMBER, x + a * 0.06, 1.02, z + b * 0.06);
      cone(g, 0.034, 0.07, GOLD, x, 1.08, z, 8);
      box(g, 0.13, 0.018, 0.018, TIMBER, x, 1.15, z);
      const c = cone(g, 0.14, 0.22, SLATEB, x, 1.19, z, 4);
      c.rotation.y = Math.PI / 4;
      tag(c, { snow: 0.9 });
      ball(g, 0.018, GOLD, x, 1.42, z);
    }
    // Örtagården bakom låg mur med grind
    for (const [a, l] of [
      [0.5, 0.14],
      [0.84, 0.26]
    ]) {
      box(g, l, 0.13, 0.06, LIME, a, 0, F - 0.04);
      tag(box(g, l + 0.01, 0.025, 0.09, TILE2, a, 0.13, F - 0.04), { snow: 0.9 });
    }
    for (let i = 0; i < 3; i++) box(g, 0.036, 0.13, 0.018, '#8a6238', 0.6 + i * 0.045, 0.012, F - 0.04);
    box(g, 0.13, 0.016, 0.026, WOOD, 0.645, 0.1, F - 0.04);
    box(g, 0.06, 0.13, 0.72, LIME, 0.95, 0, 0.0);
    tag(box(g, 0.085, 0.025, 0.72, TILE2, 0.95, 0.13, 0.0), { snow: 0.9 });
    box(g, 0.09, 0.014, 0.62, COBBLE, 0.68, 0, 0.02);
    ['#8a5fb0', '#f2c14e', '#f6f1e2'].forEach((c, i) => {
      herb(g, 0.52, 0.18 - i * 0.15, c);
    });
    ['#e88fb0', '#8a5fb0'].forEach((c, i) => herb(g, 0.83, 0.2 - i * 0.15, c));
    parkTree(g, 0.8, -0.28, 1.1);
    apples(g, 0.8, -0.28, 1.1);
    hive(g, 0.5, -0.36);
    bench(g, 0.62, -0.36);
    // Lakan på tork och ved på baksidan
    wash(g, -0.75, -0.35, -0.34);
    wash(g, -0.3, 0.1, -0.34);
    logPile(g, 0.26, 0.01, -0.34, 0.18);
    barrel(g, -0.88, -0.32, 0.012, 0.9);
    stack(g, anim, x - 0.45, 0.9, 0.02, 0.28, CHIM);
    stack(g, anim, x + 0.45, 0.9, 0.02, 0.28, CHIM);
  };
}
Object.assign(HEIGHT, { house: 0.95, townhouse: 1.25, manor: 1.45, bakery: 0.95, tavern: 1.3, brewery: 1.1, infirmary: 1.5 });
Object.assign(BUILD_LOOK, {
  house: { ownGround: true },
  townhouse: { ownGround: true },
  manor: { ownGround: true },
  bakery: { ownGround: true },
  tavern: { ownGround: true },
  brewery: { ownGround: true },
  infirmary: { ownGround: true }
});
Object.assign(VARIANTS, { house: 4, townhouse: 4, manor: 4 });
