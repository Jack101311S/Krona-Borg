'use strict';
// 3D: saltkällare, skattkammare, kasern, vakttorn och den lilla marknaden. Var och en har en egen siluett, så att de går att hitta
// bland bostadshusen: gräskulle, stenhus med förgylld nock, länga bakom palissad, brett torn med vårdkase och stånd kring en stor våg.
// Måtten är i rutor och modellerna ritar sin egen mark (ownGround).
{
  const { plot, tileRows, lamp, panes, TIMBER, yard, slats } = TOWN_KIT;
  const TURF = '#6faa3c',
    LEAD = '#4c5468',
    TAR = '#4d545e',
    SALT = '#fbfaf5',
    DRIFT = '#a59c90',
    COIN = '#ffc928',
    COIN_DARK = '#c98a12';
  const { cos, sin, PI } = Math;
  const way = (g, x, z, w) => {
    group3(g, x, 0, z).userData.door = w; // härifrån går stigen till vägen
  };
  const gilt = m => tag(m, { snow: 0, glow: 0.22 });
  // Stenar i förband runt en rund mur
  const ringStones = (g, x, z, r, y, h, rows, n, color, skip = () => false) => {
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        if ((i * 5 + k * 3) % 4 === 1) continue;
        const a = ((i + (k % 2) / 2) / n) * PI * 2;
        if (skip(a, k)) continue;
        const R = r(k / rows);
        box(g, ((PI * 2 * R) / n) * 0.86, (h / rows) * 0.8, 0.02, tone(color, (((i * 7 + k * 5) % 5) - 2) * 0.022), x + sin(a) * R, y + (k * h) / rows, z + cos(a) * R).rotation.y = a;
      }
  };
  // Riddarsköld med spetsig fot, framsidan mot +z. kind: 0 kors, 1 delad på mitten, 2 bjälke
  const heater = (g, x, y, z, color, mark, kind = 0, k = 1) => {
    const p = group3(g, x, y, z);
    p.scale.set(k, k, 1);
    const plate = (w, h, d, c, lift) =>
      mesh(
        p,
        geo(`heater${w},${h},${d}`, () => {
          const s = new THREE.Shape([
            [0, -h],
            [w * 0.62, -h * 0.5],
            [w, 0],
            [w, h * 0.62],
            [-w, h * 0.62],
            [-w, 0],
            [-w * 0.62, -h * 0.5]
          ].map(([a, b]) => new THREE.Vector2(a, b)));
          return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
        }),
        c,
        0,
        0,
        lift
      );
    plate(0.064, 0.09, 0.01, '#4a2a12', 0);
    plate(0.055, 0.079, 0.016, color, 0);
    if (kind === 1) box(p, 0.055, 0.072, 0.004, mark, 0.0275, -0.023, 0.017);
    else cbox(p, 0.11, 0.024, 0.004, mark, 0, 0.012, 0.017);
    if (kind === 0) box(p, 0.024, 0.11, 0.004, mark, 0, -0.061, 0.018);
  };
  // Låg spetsad palissad längs en linje
  const stakes = (g, x1, z1, x2, z2, h = 0.27) => {
    const len = Math.hypot(x2 - x1, z2 - z1),
      n = Math.max(1, Math.round(len / 0.088));
    for (let i = 0; i <= n; i++) {
      const c = ['#7a4a24', '#8a5a30', '#6b3f1d', '#94623a'][(i * 3) % 4],
        H = h + ((i * 5) % 4) * 0.012,
        x = x1 + ((x2 - x1) * i) / n,
        z = z1 + ((z2 - z1) * i) / n;
      cyl(g, 0.038, 0.042, H, c, x, 0, z, 6);
      tag(cone(g, 0.04, 0.075, tone(c, 0.1), x, H, z, 6), { snow: 0.85 });
    }
    const rail = cbox(g, len, 0.022, 0.02, WOOD, (x1 + x2) / 2, h * 0.68, (z1 + z2) / 2);
    rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    const s = x1 === x2 ? -Math.sign(x1) : 0;
    rail.position.x += s * 0.046;
    if (!s) rail.position.z -= 0.046;
  };

  /* ---------- Vakttorn (1×1) ----------
     Brett fyrkantigt torn som fyller nästan hela rutan, med skyttekurar av trä och en fana på taket. */
  MODELS.tower = (g, anim, mask) => {
    box(g, 1, 0.012, 1, '#bcb09a');
    const sq = (top, base, h, c, y) => {
      cyl(g, top * Math.SQRT1_2, base * Math.SQRT1_2, h, c, 0, y, 0, 4).rotation.y = PI / 4;
    };
    const B = 0.2,
      H = 1.2,
      half = y => 0.41 - (0.03 * (y - B)) / H; // murens halva bredd på höjden y
    sq(0.95, 0.97, 0.06, tone(STONE_DARK, -0.06), 0);
    sq(0.84, 0.94, 0.16, STONE_DARK, 0.06);
    sq(0.76, 0.82, H, KEEP, B);
    for (const y of [0.6, 1.02]) sq(half(y) * 2 + 0.03, half(y) * 2 + 0.035, 0.028, STONE_MID, y);
    for (let s = 0; s < 4; s++) {
      const p = group3(g, 0, 0, 0, (s * PI) / 2),
        door = s === 0;
      // Murens stenar i förband
      for (let k = 0; k < 11; k++) {
        const y = B + 0.03 + k * 0.104,
          at = half(y + 0.04);
        for (let i = 0; i < 5; i++) {
          const x = (i - 2 + (k % 2) * 0.5) * 0.15;
          if ((i * 3 + k * 5 + s) % 5 < 2 || Math.abs(x) > at - 0.12 || (door && Math.abs(x) < 0.17 && y < 0.42) || (Math.abs(x) < 0.09 && y > 0.6 && y < 1)) continue;
          box(p, 0.125, 0.078, 0.014, tone(KEEP, (((i + k * 2) % 4) - 2) * 0.022), x, y, at);
        }
        // Hörnkedjor, växelvis långa och korta
        const w = k % 2 ? 0.13 : 0.08;
        for (const q of [-1, 1]) box(p, w, 0.09, 0.02, tone(STONE_LIGHT, k % 3 ? 0 : -0.03), q * (at - w / 2 + 0.004), y - 0.006, at + 0.002);
      }
      // Skottglugg med korsad springa
      const zs = half(0.82) + 0.006;
      box(p, 0.11, 0.25, 0.022, STONE_LIGHT, 0, 0.68, zs);
      box(p, 0.026, 0.19, 0.028, DARKGLASS, 0, 0.71, zs);
      box(p, 0.07, 0.024, 0.028, DARKGLASS, 0, 0.79, zs);
      // Skyttekur av trä på knektar
      const z = 0.425;
      for (const q of [-1, 1]) strut(p, q * 0.13, 1.06, 0.385, q * 0.13, 1.2, 0.46, 0.034, TIMBER);
      box(p, 0.36, 0.03, 0.13, TIMBER, 0, 1.18, z);
      for (let i = 0; i < 6; i++) box(p, 0.056, 0.24, 0.11, tone('#8a5a30', (((i * 3) % 4) - 1.5) * 0.022), (i - 2.5) * 0.058, 1.2, z);
      for (const x of [-0.09, 0.09]) box(p, 0.03, 0.1, 0.114, '#241811', x, 1.27, z);
      box(p, 0.36, 0.02, 0.122, TIMBER, 0, 1.4, z);
      for (let i = 0; i < 4; i++) tag(cbox(p, 0.096, 0.02, 0.15, tone(DRIFT, ((i % 3) - 1) * 0.03), (i - 1.5) * 0.099, 1.452, z - 0.012), { snow: 0.92 }).rotation.x = 0.36;
    }
    // Utkragning och tinnar
    sq(0.86, 0.76, 0.1, STONE_DARK, 1.39);
    box(g, 0.9, 0.045, 0.9, STONE_MID, 0, 1.49);
    tag(box(g, 0.76, 0.008, 0.76, tone(STONE_MID, -0.08), 0, 1.535), { snow: 0.85 });
    for (let s = 0; s < 4; s++) {
      const p = group3(g, 0, 0, 0, (s * PI) / 2);
      box(p, 0.9, 0.05, 0.075, STONE_LIGHT, 0, 1.53, 0.4125);
      for (let i = 0; i < 4; i++) {
        const x = -0.375 + i * 0.24; // hörnen tas av nästa sida
        box(p, 0.15, 0.09, 0.075, tone(STONE_LIGHT, (i % 2) * -0.015), x, 1.575, 0.4125);
        tag(box(p, 0.165, 0.022, 0.09, STONE_MID, x, 1.66, 0.4125), { snow: 0.9 });
      }
    }
    // Porten på marken, med bommar av järn, trappsten, fackla och riksbanér
    const F = half(0.2) + 0.012;
    box(g, 0.24, 0.2, 0.05, STONE_LIGHT, 0, 0.012, F);
    disc(g, 0.12, 0.05, STONE_LIGHT, 0, 0.212, F, 12);
    gate(g, 0, 0.012, F + 0.026, 0.14, 0.17, STONE_DARK);
    box(g, 0.28, 0.022, 0.06, STONE_MID, 0, 0.01, F + 0.045);
    torch(g, anim, 0.19, 0.25, F + 0.03);
    {
      const b = group3(g, -0.24, 0.62, half(0.5) + 0.016);
      b.scale.set(1.25, 1.75, 1);
      banner(b, 0, 0, 0, RED);
    }
    // På taket: stenplattor, fana, piltunna och lucka
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++) tag(box(g, 0.17, 0.008, 0.17, tone(STONE_MID, (((i * 3 + k * 5) % 4) - 2.5) * 0.02), (i - 1.5) * 0.18, 1.54, (k - 1.5) * 0.18), { snow: 0.85 });
    cyl(g, 0.06, 0.07, 0.05, STONE_DARK, 0, 1.54, 0, 8);
    standard(g, 0, 1.56, 0, RED, '#f6f1e2', 2);
    barrel(g, -0.27, 0.26, 1.546, 0.9);
    for (let i = 0; i < 4; i++) strut(g, -0.27 + (i - 1.5) * 0.015, 1.6, 0.26, -0.27 + (i - 1.5) * 0.03, 1.74, 0.25 + (i % 2) * 0.02, 0.008, '#e8d9b0');
    box(g, 0.17, 0.02, 0.17, WOOD_LIGHT, 0.26, 1.546, -0.24);
    box(g, 0.17, 0.008, 0.02, IRON, 0.26, 1.566, -0.24);
    SIDES.forEach(([dx, dy], i) => {
      if (mask & (1 << i)) wallArm(g, dx, dy, 0.37);
    });
  };

  /* ---------- Saltkällare (2×2) ----------
     Murat källarvalv under en gräskulle och ett stängt sjudhus av trä. Allt salt ligger inne, utanför finns bara ved och en tom kärra. */
  MODELS.saltcellar = (g, anim) => {
    yard(g, 2, 2, '#c3b391');
    const X = -0.325,
      R = 0.59,
      F = 0.34;
    // Kullen: gräs över valvet, rundad baktill
    const rand = seeded(204),
      N = 12,
      M = 9,
      grid = [];
    for (let j = 0; j <= M; j++) {
      const t = j / M,
        k = Math.sqrt(Math.max(0.0, 1 - Math.pow(1 - Math.min(1, t * 2.1), 2)));
      grid.push(
        Array.from({ length: N + 1 }, (_, i) => {
          const a = (i / N) * PI,
            edge = i % N === 0,
            r = R * k * (1 + (edge ? 0 : (rand() - 0.5) * 0.05));
          return new THREE.Vector3(X + cos(a) * r * (1 + 0.1 * (1 - sin(a))), edge ? 0 : 0.012 + Math.pow(sin(a), 0.85) * r * 1.08, -0.95 + t * (F + 0.93));
        })
      );
    }
    surf(g, grid, TURF, { snow: 0.95 }, true);
    const crest = (x, z) => 0.012 + Math.sqrt(Math.max(0, 1 - Math.pow((x - X) / R, 2))) * R * 1.08 * (z < -0.5 ? 0.93 : 1);
    for (let i = 0; i < 26; i++) {
      const x = X + (rand() - 0.5) * 0.95,
        z = -0.65 + rand() * 0.85,
        y = crest(x, z) - 0.012;
      if (i % 3) tag(cone(g, 0.022, 0.05 + rand() * 0.03, tone('#86c04a', (rand() - 0.5) * 0.08), x, y, z, 4), { snow: 0.7 });
      else tag(ball(g, 0.016, ['#f2c14e', '#f6f1e2', '#e88fb0'][(i / 3) % 3 | 0], x, y + 0.02, z), { snow: 0.6 });
    }
    bush(g, X - 0.5, -0.72, 0.07);
    // Gaveln: huggen sten som följer valvet, med valvstenar i kanten
    const arch = (r, d, c, z) => {
      const m = mesh(
        g,
        geo(`cellar${r},${d}`, () => {
          const s = new THREE.Shape([new THREE.Vector2(-r, 0), new THREE.Vector2(r, 0)]);
          for (let i = 1; i < 14; i++) s.lineTo(cos((i / 14) * PI) * r, sin((i / 14) * PI) * r * 1.1);
          return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
        }),
        c,
        X,
        0,
        z
      );
      return m;
    };
    arch(0.62, 0.11, STONE_MID, F - 0.05);
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) / 15) * PI,
        v = cbox(g, 0.11, 0.128, 0.15, tone(STONE_LIGHT, (((i * 3) % 4) - 2) * 0.018), X + cos(a) * 0.63, sin(a) * 0.69 + 0.01, F + 0.005);
      v.rotation.z = Math.atan2(sin(a) * 0.63, cos(a) * 0.69);
      tag(v, { snow: 0.5 });
    }
    for (let k = 0; k < 6; k++)
      for (let i = -4; i < 5; i++) {
        const x = i * 0.13 + (k % 2) * 0.065,
          y = 0.03 + k * 0.096;
        if (Math.hypot(x / 0.5, (y + 0.05) / 0.58) > 1 || (Math.abs(x) < 0.19 && y < 0.36) || (i * 3 + k * 5 + 40) % 4 === 0) continue;
        box(g, 0.112, 0.076, 0.012, tone(STONE, (((i + k * 2 + 9) % 4) - 1.5) * 0.025), X + x, y, F + 0.064);
      }
    // Källarporten: dubbel, med djup valvbåge och trappstenar
    const D = F + 0.07;
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * PI;
      cbox(g, 0.075, 0.062, 0.06, i % 2 ? STONE_LIGHT : STONE_DARK, X + cos(a) * 0.15, 0.22 + sin(a) * 0.15, D).rotation.z = a;
    }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(g, 0.075, 0.07, 0.06, k % 2 ? STONE_LIGHT : STONE_DARK, X + s * 0.15, 0.012 + k * 0.07, D);
    gate(g, X, 0.012, D + 0.004, 0.2, 0.2, '#241811');
    for (const y of [0.06]) box(g, 0.18, 0.014, 0.038, IRON, X, y, D + 0.004);
    box(g, 0.38, 0.03, 0.09, STONE_MID, X, 0.006, D + 0.07);
    box(g, 0.32, 0.02, 0.09, STONE_LIGHT, X, 0.006, D + 0.15);
    for (const s of [-1, 1]) lamp(g, X + s * 0.25, 0.24, D - 0.01);
    // Saltmärket över porten: vit salthög på blå botten
    disc(g, 0.1, 0.02, IRON, X, 0.49, F + 0.07, 14);
    disc(g, 0.086, 0.03, '#2f62b8', X, 0.49, F + 0.07, 14);
    cone(g, 0.058, 0.082, SALT, X, 0.445, F + 0.085, 6).scale.z = 0.25;
    // Låga stödmurar
    for (const s of [-1, 1]) {
      const x = X + s * 0.6;
      if (s < 0) {
        box(g, 0.07, 0.15, 0.24, STONE_MID, x, 0, F + 0.14);
        tag(box(g, 0.09, 0.025, 0.26, STONE_LIGHT, x, 0.15, F + 0.14), { snow: 0.85 });
      }
    }
    // Lufttrummor som sticker upp ur gräset
    for (const [x, z] of [
      [X - 0.02, -0.04],
      [X + 0.03, -0.5]
    ]) {
      box(g, 0.11, 0.26, 0.11, STONE_MID, x, 0.56, z);
      for (const s of [-1, 1]) for (const y of [0.74, 0.775]) box(g, 0.07, 0.016, 0.116, '#241811', x, y, z);
      tag(box(g, 0.145, 0.028, 0.145, STONE_LIGHT, x, 0.82, z), { snow: 0.9 });
    }
    // Sjudhuset: stängda brädväggar, dörr, glöd i fönstret och ånga genom takhuven
    const sx = 0.65,
      sz = -0.5,
      w = 0.56,
      d = 0.72,
      f = sz + d / 2;
    box(g, w + 0.05, 0.06, d + 0.05, STONE_DARK, sx, 0, sz);
    box(g, w - 0.03, 0.44, d - 0.03, '#4b3a2c', sx, 0, sz);
    for (const b of [-1, 1]) slats(g, sx - w / 2, sx + w / 2, 0.05, 0.41, sz + b * (d / 2 - 0.005), '#8d8174');
    for (const a of [-1, 1]) {
      slats(group3(g, sx + a * (w / 2 - 0.005), 0, sz, PI / 2), -d / 2, d / 2, 0.05, 0.41, 0, '#8d8174');
      for (const b of [-1, 1]) box(g, 0.045, 0.46, 0.045, TIMBER, sx + (a * w) / 2, 0, sz + (b * d) / 2);
    }
    for (const b of [-1, 1]) box(g, w + 0.05, 0.04, 0.05, TIMBER, sx, 0.43, sz + (b * d) / 2);
    tileRows(group3(g, sx, 0, sz), w - 0.02, d, 0.28, 0.46, DRIFT, '#8d8174', { over: 0.05, rows: 5, cols: 6 });
    box(g, 0.24, 0.07, 0.12, '#241811', sx, 0.71, sz);
    tileRows(group3(g, sx, 0, sz), 0.22, 0.15, 0.07, 0.78, DRIFT, '#8d8174', { over: 0.03, rows: 2, cols: 3 });
    gate(g, sx - 0.12, 0.012, f + 0.012, 0.14, 0.16, TIMBER);
    box(g, 0.2, 0.022, 0.07, STONE_MID, sx - 0.12, 0.01, f + 0.05);
    win(g, sx + 0.14, 0.19, f + 0.012, { w: 0.1, h: 0.09, trim: TIMBER, glass: '#ff9a3a', glow: 0.9 });
    box(g, 0.01, 0.09, 0.03, TIMBER, sx + 0.14, 0.19, f + 0.012);
    win(g, sx + w / 2 + 0.008, 0.19, sz, { w: 0.1, h: 0.09, ry: PI / 2, trim: TIMBER, glass: '#ff9a3a', glow: 0.9 });
    anim.smoke.push({ x: sx - 0.06, y: 0.9, z: sz, size: 1.2 }, { x: sx + 0.07, y: 0.9, z: sz, size: 1 });
    // Ved till elden under eget tak
    logPile(g, 0.8, 0.012, 0.2, 0.3);
    logPile(g, 0.8, 0.2, 0.2, 0.3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, 0.03, a < 0 ? 0.46 : 0.4, 0.03, TIMBER, 0.8 + a * 0.15, 0, 0.2 + b * 0.16);
    for (let i = 0; i < 4; i++) tag(cbox(g, 0.4, 0.022, 0.095, tone(DRIFT, ((i % 3) - 1) * 0.03), 0.795, 0.44, 0.05 + i * 0.1), { snow: 0.92 }).rotation.z = -0.2;
    // Tom kärra som väntar vid porten
    const c = group3(g, 0.5, 0.012, 0.68, 0.35);
    cartBed(c, 0.36, 0.2, 0.09, 0.055);
    for (const q of [-1, 1]) {
      spokeWheel(c, -0.03, 0.08, q * 0.13, 0.08);
      strut(c, 0.17, 0.1, q * 0.07, 0.34, 0.012, q * 0.06, 0.02, WOOD);
    }
    bush(g, -0.86, 0.62, 0.055);
    bush(g, 0.88, 0.76, 0.045);
    way(g, X, 0.9, 0.26);
  };

  /* ---------- Skattkammare (2×2) ----------
     Stadshus i kalksten med blytak och förgylld nock. Tre utseenden, så att flera kan stå i samma stad: trappgavel med valvgång,
     spetsgavel med trapptorn och långhus med mittgavel. Mynt på gaveln, järngaller och järnport. Guldet ligger inlåst. */
  const LIMESTONE = ['#e9e2cd', '#e2cda0', '#d6d8d2'];
  // Mynt med kors, framsidan mot +z
  const coin = (p, x, y, z, r, t = 0.028) => {
    disc(p, r * 1.13, t * 0.7, IRON, x, y, z, 16);
    gilt(disc(p, r, t, COIN, x, y, z, 16));
    disc(p, r * 0.7, t * 1.25, COIN_DARK, x, y, z, 14);
    gilt(cbox(p, r * 0.24, r * 1.2, t * 1.45, COIN, x, y, z));
    gilt(cbox(p, r * 1.2, r * 0.24, t * 1.45, COIN, x, y, z));
  };
  // Stenar i förband på en vägg mot +z. holes är öppningar som ska vara fria: [vänster, höger, nederkant, överkant]
  const ashlar = (p, x1, x2, y1, y2, z, c, holes = []) => {
    const rows = Math.round((y2 - y1) / 0.085),
      h = (y2 - y1) / rows,
      n = Math.round((x2 - x1) / 0.16),
      w = (x2 - x1) / n;
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        const x = x1 + (i + 0.5 + (k % 2) * 0.5) * w,
          y = y1 + k * h;
        if ((i * 3 + k * 5) % 5 < 2 || x + w / 2 > x2 + 0.001) continue;
        if (holes.some(([a, b, lo, hi]) => x + w / 2 > a && x - w / 2 < b && y + h > lo && y < hi)) continue;
        box(p, w - 0.014, h - 0.012, 0.012, tone(c, (((i + k * 2) % 4) - 1.7) * 0.022), x, y, z);
      }
  };
  // Stadig kropp: sockel, liv, hörnkedjor och list under taket
  const hall = (g, x, w, back, front, h, c, sides = [-1, 1]) => {
    const z = (back + front) / 2,
      d = front - back;
    box(g, w + 0.05, 0.07, d + 0.05, tone(c, -0.17), x, 0, z);
    box(g, w, h, d, c, x, 0, z);
    box(g, w + 0.03, 0.026, d + 0.03, tone(c, 0.05), x, h - 0.026, z);
    for (const s of sides)
      for (const at of [front, back])
        for (let k = 0; k * 0.09 + 0.16 < h; k++) {
          const a = k % 2 ? 0.12 : 0.075,
            b = k % 2 ? 0.075 : 0.12;
          box(g, a, 0.078, b, tone(c, k % 3 ? 0.055 : 0.03), x + s * (w / 2 - a / 2 + 0.009), 0.075 + k * 0.09, at + Math.sign(z - at) * (b / 2 - 0.009));
        }
  };
  // Tak av blyplåtar med förgylld nockkam. Nocken går längs z om along är satt.
  const leadRoof = (g, x, z, len, w, rise, y, c, along) => {
    const p = group3(g, x, 0, z, along ? PI / 2 : 0);
    tileRows(p, len - 0.09, w, rise, y, LEAD, c, { over: 0.022, rows: 5, cols: Math.round(len / 0.15) });
    gilt(box(p, len - 0.05, 0.022, 0.03, GOLD, 0, y + rise + 0.044));
    const n = Math.round(len / 0.13);
    for (let i = 0; i < n; i++) gilt(cone(p, 0.017, 0.05, GOLD, ((i + 0.5) / n - 0.5) * (len - 0.05), y + rise + 0.062, 0, 4));
  };
  // Trappgavel med täckstenar på varje steg
  const stepGable = (g, x, z, w, y, rise, n, c, t = 0.1) => {
    const s = rise / n;
    for (let k = 0; k <= n; k++) {
      const wide = k < n ? w * (1 - k / n) + 0.05 : 0.15;
      box(g, wide, s, t, c, x, y + k * s, z);
      tag(box(g, wide + 0.024, 0.024, t + 0.024, tone(c, 0.06), x, y + (k + 1) * s - 0.012, z), { snow: 0.85 });
    }
  };
  // Rundbågad blindnisch, eller fönster med järngaller om glow är satt
  const niche = (p, x, y, z, w, h, c, glow = 0) => {
    const r = w / 2;
    box(p, w + 0.034, h + 0.012, 0.018, tone(c, 0.07), x, y - 0.012, z);
    disc(p, r + 0.017, 0.018, tone(c, 0.07), x, y + h, z, 12);
    const glass = [box(p, w, h, 0.026, glow ? GLASS : tone(c, -0.16), x, y, z), disc(p, r, 0.026, glow ? GLASS : tone(c, -0.16), x, y + h, z, 12)];
    if (!glow) return;
    for (const m of glass) tag(m, { glow });
    box(p, w + 0.06, 0.018, 0.04, tone(c, 0.05), x, y - 0.024, z);
    for (const q of [-0.25, 0.25]) box(p, 0.009, h + r * 0.8, 0.036, IRON, x + q * w, y, z);
    for (const q of [0.3, 0.8]) box(p, w, 0.009, 0.036, IRON, x, y + h * q, z);
  };
  // Järnbeslagen port med bågstenar, trappsten och lyktor
  const strongDoor = (g, x, z, c) => {
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * PI;
      cbox(g, 0.05, 0.052, 0.03, tone(c, i % 2 ? 0.07 : -0.13), x + cos(a) * 0.12, 0.145 + sin(a) * 0.12, z + 0.006).rotation.z = a - PI / 2;
    }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) box(g, 0.05, 0.066, 0.03, tone(c, k ? -0.13 : 0.07), x + s * 0.12, 0.012 + k * 0.068, z + 0.006);
    gate(g, x, 0.012, z + 0.008, 0.17, 0.133, tone(c, -0.13));
    for (const y of [0.04, 0.085, 0.165]) {
      box(g, y > 0.15 ? 0.14 : 0.168, 0.016, 0.042, IRON, x, y, z + 0.008);
      for (const q of [-0.055, 0.055]) box(g, 0.011, 0.011, 0.048, '#8f959e', x + q, y + 0.003, z + 0.008);
    }
    gilt(box(g, 0.032, 0.038, 0.05, COIN, x + 0.028, 0.112, z + 0.008));
    box(g, 0.32, 0.022, 0.09, tone(c, -0.1), x, 0.01, z + 0.05);
    for (const s of [-1, 1]) lamp(g, x + s * 0.19, 0.19, z);
  };
  // Valvgång: en mur med n rundbågar från x1 till x2, framsidan i z
  const arcade = (g, x1, x2, z, h, n, c, t = 0.07) => {
    const span = (x2 - x1) / n,
      r = span / 2 - 0.028,
      y0 = 0.15;
    mesh(
      g,
      geo(`arcade${n},${(x2 - x1).toFixed(3)},${h},${t}`, () => {
        const pts = [[0, h], [0, y0]];
        for (let i = 0; i < n; i++) for (let k = 0; k <= 8; k++) pts.push([(i + 0.5) * span - cos((k / 8) * PI) * r, y0 + sin((k / 8) * PI) * r]);
        pts.push([x2 - x1, y0], [x2 - x1, h]);
        return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: t, bevelEnabled: false });
      }),
      c,
      x1,
      0,
      z - t
    );
    for (let i = 0; i <= n; i++) {
      const x = x1 + i * span + (i === 0 ? 0.028 : i === n ? -0.028 : 0);
      box(g, 0.075, 0.03, 0.08, tone(c, -0.13), x, 0.01, z - t / 2);
      cyl(g, 0.025, 0.028, 0.1, tone(c, 0.05), x, 0.04, z - t / 2, 8);
      box(g, 0.07, 0.026, 0.08, tone(c, 0.07), x, 0.132, z - t / 2);
    }
  };
  const paving = g => {
    yard(g, 2, 2, '#b9b4a4');
    for (let i = 0; i < 39; i++)
      box(g, 0.125, 0.006, 0.075, tone('#cfcabb', ((i % 4) - 2) * 0.02), ((i % 13) - 6) * 0.145 + (i > 12 && i < 26 ? 0.05 : 0), 0.013, 0.78 + ((i / 13) | 0) * 0.086).rotation.y = ((i % 5) - 2) * 0.04;
  };
  // Mur kring bakgården, från framkanten z1 och runt baksidan
  const courtWall = (g, z1, c) => {
    const d = z1 + 0.95;
    for (const s of [-1, 1]) {
      box(g, 0.06, 0.2, d, tone(c, -0.05), s * 0.94, 0, z1 - d / 2);
      tag(box(g, 0.085, 0.025, d, tone(c, 0.05), s * 0.94, 0.2, z1 - d / 2), { snow: 0.85 });
    }
    box(g, 1.82, 0.02, d - 0.14, '#7eae4b', 0, 0, (z1 - 1.02) / 2);
    box(g, 1.94, 0.2, 0.06, tone(c, -0.05), 0, 0, -0.94);
    tag(box(g, 1.965, 0.025, 0.085, tone(c, 0.05), 0, 0.2, -0.94), { snow: 0.85 });
    ashlar(group3(g, 0, 0, -0.97, PI), -0.95, 0.95, 0.02, 0.19, 0, tone(c, -0.05));
  };
  // Takkupa med gallerfönster och eget blytak, framsidan mot +z. y är där den möter takets sluttning.
  const dormer = (g, x, y, z, ry, c, k = 1) => {
    const p = group3(g, x, y, z, ry);
    p.scale.setScalar(k);
    box(p, 0.16, 0.14, 0.24, c, 0, -0.02, -0.12);
    gablet(p, 0.16, 0.09, 0.24, c, 0.12, 0, -0.12);
    for (const s of [-1, 1]) tag(cbox(p, 0.135, 0.018, 0.28, tone(LEAD, s * 0.02), s * 0.05, 0.17, -0.12), { snow: 0.92 }).rotation.z = -s * 0.844;
    niche(p, 0, 0.025, 0, 0.066, 0.05, c, 0.6);
    gilt(ball(p, 0.017, GOLD, 0, 0.232, 0.012));
  };
  // Rad av små konsoler under en list
  const corbels = (p, x1, x2, y, z, n, c) => {
    for (let i = 0; i < n; i++) box(p, 0.03, 0.036, 0.03, tone(c, i % 2 ? 0.05 : -0.07), x1 + ((i + 0.5) * (x2 - x1)) / n, y, z + 0.01);
  };
  // Ankarslut: korslagda järn som håller bjälklagen i muren
  const anchor = (p, x, y, z) => {
    for (const s of [-1, 1]) cbox(p, 0.013, 0.085, 0.016 + s * 0.001, IRON, x, y, z + 0.008).rotation.z = s * 0.7;
  };
  // Blindnisch med en målad sköld
  const shieldNiche = (g, x, y, z, w, h, c, color, mark, kind) => {
    niche(g, x, y, z, w, h, c);
    heater(g, x, y + h * 0.5 + 0.022, z + 0.01, color, mark, kind, 0.52);
  };
  const vane = (g, x, y, z) => {
    cyl(g, 0.007, 0.009, 0.15, IRON, x, y, z, 5);
    gilt(ball(g, 0.018, GOLD, x, y + 0.05, z));
    gilt(cbox(g, 0.09, 0.042, 0.008, GOLD, x + 0.045, y + 0.12, z));
    gilt(cone(g, 0.012, 0.04, GOLD, x, y + 0.15, z, 4));
  };
  // Låga stenpollare med järnkedja mot gatan
  const chain = (g, xs, c) => {
    const z = 0.95;
    xs.forEach((x, i) => {
      cyl(g, 0.022, 0.03, 0.09, tone(c, -0.08), x, 0.01, z, 6);
      tag(ball(g, 0.026, tone(c, 0.05), x, 0.112, z), { snow: 0.7 });
      const b = xs[i + 1];
      if (b === undefined) return;
      const m = (x + b) / 2;
      strut(g, x, 0.085, z, m, 0.05, z, 0.011, IRON);
      strut(g, m, 0.05, z, b, 0.085, z, 0.011, IRON);
    });
  };
  // Bakdörr med trappsten, bänk och örtsängar på gården. x och z är dörrens plats i gårdens egna mått.
  const court = (g, x, z, c, beds) => {
    const p = group3(g, x, 0, z, PI);
    box(p, 0.17, 0.15, 0.02, tone(c, -0.13), 0, 0.02, 0.005);
    disc(p, 0.085, 0.02, tone(c, -0.13), 0, 0.17, 0.005, 12);
    box(p, 0.125, 0.145, 0.03, BEAM, 0, 0.02, 0.005);
    disc(p, 0.0625, 0.03, BEAM, 0, 0.165, 0.005, 12);
    for (const y of [0.05, 0.13]) box(p, 0.12, 0.014, 0.036, IRON, 0, y, 0.005);
    box(p, 0.22, 0.03, 0.09, tone(c, -0.08), 0, 0, 0.055);
    for (const b of beds) {
      box(g, 0.22, 0.035, 0.12, tone(c, -0.1), b, 0.01, z - 0.1);
      box(g, 0.19, 0.04, 0.09, '#5b3d24', b, 0.01, z - 0.1);
      for (let i = 0; i < 4; i++) tag(box(g, 0.034, 0.03, 0.05, ['#5f9f3a', '#8a63b5', '#5f9f3a', '#e8c23f'][i], b - 0.066 + i * 0.044, 0.045, z - 0.1), { snow: 0.6 });
    }
  };
  const back = (g, z) => group3(g, 0, 0, z, PI);
  const side = (g, x) => group3(g, x, 0, 0, Math.sign(x) * (PI / 2)); // lokalt x är -z på högra sidan och +z på vänstra

  const treasuries = [
    // Trappgavel mot gatan och en lägre länga med valvgång
    g => {
      const c = LIMESTONE[0],
        X = -0.43,
        F = 0.74,
        B = -0.52;
      courtWall(g, -0.3, c);
      hall(g, X, 1, B, F, 0.76, c);
      leadRoof(g, X, 0.11, 1.18, 1, 0.5, 0.76, c, true);
      stepGable(g, X, F - 0.05, 1, 0.76, 0.5, 4, c);
      stepGable(g, X, B + 0.05, 1, 0.76, 0.5, 4, c);
      ashlar(g, X - 0.36, X + 0.36, 0.09, 0.7, F, c, [[X - 0.21, X + 0.21, 0, 0.3], [X - 0.42, X + 0.42, 0.38, 0.62]]);
      box(g, 1.03, 0.024, 0.03, tone(c, 0.05), X, 0.335, F);
      for (const x of [-0.29, 0, 0.29]) niche(g, X + x, 0.42, F, 0.09, 0.13, c, 0.6);
      for (const s of [-1, 1]) shieldNiche(g, X + s * 0.24, 0.81, F, 0.085, 0.1, c, s < 0 ? RED : '#2f62b8', '#f2c14e', s < 0 ? 2 : 0);
      corbels(g, X - 0.4, X + 0.4, 0.698, F, 9, c);
      for (const x of [-0.145, 0.145]) banner(g, X + x, 0.63, F + 0.004, RED);
      for (const s of [-1, 1]) anchor(g, X + s * 0.38, 0.27, F);
      vane(g, X, 1.385, F - 0.05);
      for (const z of [-0.12, 0.34]) dormer(g, X - 0.37, 0.89, z, -PI / 2, c);
      chain(g, [0.13, 0.4, 0.67, 0.93], c);
      court(g, X, B, c, [-0.7, -0.16]);
      niche(g, X, 1.17, F, 0.06, 0.05, c);
      coin(g, X, 0.98, F + 0.008, 0.1);
      strongDoor(g, X, F, c);
      const b = back(g, B);
      ashlar(b, -X - 0.36, -X + 0.36, 0.09, 0.7, 0, c, [[-X - 0.3, -X + 0.3, 0.38, 0.62], [-X - 0.12, -X + 0.12, 0, 0.26]]);
      for (const x of [-0.18, 0.18]) niche(b, -X + x, 0.42, 0, 0.08, 0.11, c, 0.5);
      niche(b, -X, 0.88, 0, 0.08, 0.11, c);
      const l = side(g, X - 0.5);
      ashlar(l, B + 0.14, F - 0.14, 0.09, 0.7, 0, c, [[-0.2, 0.42, 0.38, 0.62]]);
      for (const z of [-0.12, 0.34]) niche(l, z, 0.42, 0, 0.08, 0.11, c, 0.5);
      // Längan: valvgång nere, små gallerfönster uppe
      const W1 = 0.07,
        W2 = 0.93,
        f = 0.52,
        m = (W1 + W2) / 2;
      box(g, W2 - W1, 0.3, 0.62, tone(c, -0.07), m, 0, -0.01);
      box(g, W2 - W1, 0.24, 0.82, c, m, 0.29, f - 0.41);
      box(g, 0.05, 0.3, 0.2, c, W2 - 0.025, 0, f - 0.12);
      arcade(g, W1, W2, f, 0.3, 4, c);
      box(g, W2 - W1 + 0.015, 0.024, 0.85, tone(c, 0.05), m, 0.29, f - 0.41);
      ashlar(g, W1 + 0.02, W2 - 0.02, 0.33, 0.51, f, c, [[0.17, 0.33, 0.3, 0.55], [0.42, 0.58, 0.3, 0.55], [0.67, 0.83, 0.3, 0.55]]);
      for (const x of [0.25, 0.5, 0.75]) niche(g, x, 0.37, f, 0.07, 0.07, c, 0.6);
      for (const x of [0.29, 0.71]) box(g, 0.13, 0.16, 0.02, '#3d2a1c', x, 0.01, 0.302);
      for (const x of [0.33, 0.67]) dormer(g, x, 0.6, f - 0.09, 0, c, 0.8);
      box(g, 0.2, 0.02, 0.07, '#7a4a24', m, 0.06, 0.34);
      for (const s of [-1, 1]) box(g, 0.02, 0.05, 0.06, TIMBER, m + s * 0.075, 0.012, 0.34);
      leadRoof(g, m, f - 0.41, W2 - W1 - 0.03, 0.82, 0.32, 0.53, c, false);
      const r = group3(g, W2 - 0.02, 0, f - 0.41, PI / 2);
      stepGable(r, 0, 0, 0.82, 0.53, 0.33, 3, c, 0.07);
      niche(r, 0, 0.56, 0.036, 0.07, 0.08, c, 0.5);
      ashlar(side(g, W2), -0.42, 0.24, 0.05, 0.5, 0, c);
      const w = back(g, -0.3);
      for (const x of [-0.7, -0.35]) niche(w, x, 0.33, 0, 0.07, 0.08, c, 0.5);
      parkTree(g, 0.62, -0.66, 0.95);
      way(g, X, 0.88, 0.24);
    },
    // Spetsgavel med hörnspiror och ett runt trapptorn
    g => {
      const c = LIMESTONE[1],
        X = 0.38,
        F = 0.74,
        B = -0.52,
        H = 0.74,
        rise = 0.52;
      courtWall(g, -0.3, c);
      hall(g, X, 1.06, B, F, H, c);
      leadRoof(g, X, 0.11, 1.18, 1.06, rise, H, c, true);
      for (const [z, s] of [[F - 0.05, 1], [B + 0.05, -1]]) {
        gablet(g, 1.12, rise + 0.07, 0.1, c, H, X, z);
        // Täckstenar längs gavelns kanter
        for (const q of [-1, 1]) {
          const a = Math.atan2(rise + 0.07, 0.56),
            L = Math.hypot(rise + 0.07, 0.56);
          for (let i = 0; i < 6; i++)
            tag(cbox(g, L / 6 - 0.008, 0.035, 0.125, tone(c, i % 2 ? 0.07 : 0.04), X + q * 0.56 * (1 - (i + 0.5) / 6), H + ((rise + 0.07) * (i + 0.5)) / 6 + 0.012, z), { snow: 0.85 }).rotation.z = -q * a;
          box(g, 0.12, 0.2, 0.12, c, X + q * 0.51, H - 0.02, z);
          box(g, 0.15, 0.025, 0.15, tone(c, 0.06), X + q * 0.51, H + 0.17, z);
          tag(cone(g, 0.085, 0.17, LEAD, X + q * 0.51, H + 0.195, z, 4), { snow: 0.9 }).rotation.y = PI / 4;
          gilt(ball(g, 0.018, GOLD, X + q * 0.51, H + 0.37, z));
        }
        box(g, 0.1, 0.06, 0.13, tone(c, 0.06), X, H + rise + 0.045, z);
        gilt(cone(g, 0.022, 0.09, GOLD, X, H + rise + 0.105, z, 6));
      }
      ashlar(g, X - 0.4, X + 0.4, 0.09, 0.7, F, c, [[X - 0.21, X + 0.21, 0, 0.3], [X - 0.45, X + 0.45, 0.38, 0.62]]);
      box(g, 1.09, 0.024, 0.03, tone(c, 0.05), X, 0.335, F);
      for (const x of [-0.33, -0.11, 0.11, 0.33]) niche(g, X + x, 0.42, F, 0.09, 0.12, c, 0.6);
      for (const s of [-1, 1]) shieldNiche(g, X + s * 0.27, 0.79, F, 0.085, 0.1, c, s < 0 ? '#2f62b8' : RED, '#f2c14e', s < 0 ? 0 : 2);
      niche(g, X, 1.1, F, 0.075, 0.06, c);
      corbels(g, X - 0.42, X + 0.42, 0.678, F, 10, c);
      for (const s of [-1, 1]) {
        banner(g, X + s * 0.32, 0.3, F + 0.012, '#2f62b8');
        anchor(g, X + s * 0.43, 0.255, F);
      }
      for (const z of [-0.12, 0.34]) dormer(g, X + 0.39, 0.87, z, PI / 2, c);
      dormer(g, X - 0.39, 0.87, -0.14, -PI / 2, c);
      chain(g, [-0.93, -0.7, -0.47, -0.24], c);
      court(g, X, B, c, [0.11, 0.65]);
      coin(g, X, 0.93, F + 0.008, 0.105);
      strongDoor(g, X, F, c);
      const b = back(g, B);
      ashlar(b, -X - 0.4, -X + 0.4, 0.09, 0.7, 0, c, [[-X - 0.3, -X + 0.3, 0.38, 0.62], [-X - 0.12, -X + 0.12, 0, 0.26]]);
      for (const x of [-0.2, 0.2]) niche(b, -X + x, 0.42, 0, 0.08, 0.11, c, 0.5);
      niche(b, -X, 0.86, 0, 0.08, 0.11, c);
      const r = side(g, X + 0.53);
      ashlar(r, -F + 0.14, -B - 0.14, 0.09, 0.7, 0, c, [[-0.42, 0.2, 0.38, 0.62]]);
      for (const z of [-0.34, 0.12]) niche(r, z, 0.42, 0, 0.08, 0.11, c, 0.5);
      // Trapptornet
      const tx = -0.31,
        tz = 0.46;
      cyl(g, 0.225, 0.235, 0.07, tone(c, -0.17), tx, 0, tz, 14);
      cyl(g, 0.195, 0.205, 0.95, c, tx, 0.03, tz, 14);
      ringStones(g, tx, tz, () => 0.196, 0.1, 0.84, 9, 9, c, (a, k) => cos(a) < -0.55);
      cyl(g, 0.225, 0.2, 0.05, tone(c, 0.06), tx, 0.96, tz, 14);
      tag(cone(g, 0.265, 0.4, LEAD, tx, 1.01, tz, 14), { snow: 0.9 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * PI * 2 + 0.2;
        strut(g, tx + sin(a) * 0.262, 1.022, tz + cos(a) * 0.262, tx, 1.405, tz, 0.014, tone(LEAD, 0.07));
      }
      gilt(ball(g, 0.03, GOLD, tx, 1.42, tz));
      gilt(cone(g, 0.012, 0.08, GOLD, tx, 1.44, tz, 6));
      for (const [a, y] of [[-0.45, 0.24], [0.1, 0.46], [-0.7, 0.68]]) niche(group3(g, tx + sin(a) * 0.197, 0, tz + cos(a) * 0.197, a), 0, y, 0, 0.045, 0.09, c, 0.6);
      // Lågt sidohus med stenmur mot gatan
      const wx = -0.68;
      hall(g, wx, 0.5, -0.3, 0.5, 0.4, c, [-1]);
      leadRoof(g, wx, 0.1, 0.82, 0.5, 0.24, 0.4, c, true);
      gablet(g, 0.49, 0.235, 0.05, c, 0.4, wx, 0.475);
      gablet(g, 0.49, 0.235, 0.05, c, 0.4, wx, -0.275);
      niche(g, wx - 0.06, 0.17, 0.5, 0.075, 0.09, c, 0.6);
      const l = side(g, wx - 0.25);
      ashlar(l, -0.18, 0.38, 0.09, 0.36, 0, c, [[0.02, 0.18, 0.14, 0.32]]);
      niche(l, 0.1, 0.17, 0, 0.07, 0.08, c, 0.5);
      parkTree(g, -0.62, -0.64, 0.95);
      for (const x of [-0.3, -0.18]) bush(g, x, -0.8, 0.055);
      way(g, X, 0.88, 0.24);
    },
    // Långsidan mot gatan: valvgång på var sida om en hög mittgavel
    g => {
      const c = LIMESTONE[2],
        F = 0.68,
        B = -0.24,
        H = 0.64,
        Z = (F + B) / 2,
        D = F - B;
      courtWall(g, B, c);
      box(g, 1.9, 0.07, D - 0.16, tone(c, -0.17), 0, 0, Z - 0.09);
      box(g, 1.86, 0.32, D - 0.2, tone(c, -0.07), 0, 0, Z - 0.1);
      box(g, 1.86, H - 0.3, D, c, 0, 0.3, Z);
      for (const s of [-1, 1]) {
        box(g, 0.05, 0.31, 0.22, c, s * 0.905, 0, F - 0.13);
        arcade(g, s < 0 ? -0.93 : 0.3, s < 0 ? -0.3 : 0.93, F, 0.31, 3, c);
        ashlar(g, s < 0 ? -0.92 : 0.32, s < 0 ? -0.32 : 0.92, 0.35, 0.61, F, c, [-0.5, -0.29, 0.29, 0.5].map((_, i) => [s * 0.62 + (i % 2 ? 0.17 : -0.17) - 0.08, s * 0.62 + (i % 2 ? 0.17 : -0.17) + 0.08, 0.38, 0.58]));
        for (const x of [-0.17, 0.17]) niche(g, s * 0.62 + x, 0.41, F, 0.085, 0.09, c, 0.6);
        box(g, 0.14, 0.17, 0.02, '#3d2a1c', s * 0.62, 0.01, F - 0.196);
        banner(g, s * 0.62, 0.575, F + 0.012, s < 0 ? RED : '#2f62b8');
        dormer(g, s * 0.62, 0.76, F - 0.13, 0, c);
        dormer(g, s * 0.42, 0.76, B + 0.13, PI, c);
        box(g, 0.2, 0.02, 0.07, '#7a4a24', s * 0.83, 0.06, 0.53);
        for (const q of [-1, 1]) box(g, 0.02, 0.05, 0.06, TIMBER, s * 0.83 + q * 0.075, 0.012, 0.53);
        chain(g, [0.32, 0.62, 0.92].map(x => s * x), c);
        const p = group3(g, s * 0.895, 0, Z, (s * PI) / 2);
        stepGable(p, 0, 0, D, H, 0.44, 4, c, 0.075);
        niche(p, 0, 0.72, 0.038, 0.08, 0.1, c, 0.5);
        const e = side(g, s * 0.93);
        ashlar(e, s < 0 ? B + 0.05 : -F + 0.05, s < 0 ? F - 0.05 : -B - 0.05, 0.09, 0.6, 0, c, [[s * -Z - 0.09, s * -Z + 0.09, 0.32, 0.56]]);
        niche(e, s * -Z, 0.36, 0, 0.08, 0.11, c, 0.5);
      }
      box(g, 1.88, 0.024, D + 0.02, tone(c, 0.05), 0, 0.3, Z);
      box(g, 1.88, 0.024, D + 0.03, tone(c, 0.05), 0, H - 0.024, Z);
      leadRoof(g, 0, Z, 1.75, D, 0.44, H, c, false);
      // Mittgaveln
      const f = 0.76;
      hall(g, 0, 0.6, 0.3, f, 0.8, c);
      stepGable(g, 0, f - 0.045, 0.6, 0.8, 0.36, 3, c, 0.09);
      leadRoof(g, 0, 0.46, 0.44, 0.6, 0.26, 0.8, c, true);
      ashlar(g, -0.17, 0.17, 0.3, 0.74, f, c, [[-0.2, 0.2, 0.38, 0.62]]);
      box(g, 0.63, 0.024, 0.03, tone(c, 0.05), 0, 0.335, f);
      for (const x of [-0.12, 0.12]) niche(g, x, 0.42, f, 0.09, 0.13, c, 0.6);
      coin(g, 0, 0.9, f + 0.008, 0.095);
      strongDoor(g, 0, f, c);
      corbels(g, -0.24, 0.24, 0.738, f, 6, c);
      vane(g, 0, 1.29, f - 0.045);
      court(g, 0, B, c, [-0.3, 0.3]);
      const b = back(g, B);
      ashlar(b, -0.88, 0.88, 0.09, 0.6, 0, c, [[-0.7, -0.5, 0.3, 0.58], [-0.3, -0.1, 0.3, 0.58], [0.1, 0.3, 0.3, 0.58], [0.5, 0.7, 0.3, 0.58], [-0.12, 0.12, 0, 0.26]]);
      for (const x of [-0.6, -0.2, 0.2, 0.6]) niche(b, x, 0.36, 0, 0.08, 0.11, c, 0.5);
      for (const s of [-1, 1]) parkTree(g, s * 0.6, -0.62, 0.9);
      way(g, 0, 0.88, 0.24);
    }
  ];
  VARIANTS.treasury = treasuries.length;
  MODELS.treasury = (g, anim, mask, v = 0) => {
    paving(g);
    treasuries[v % treasuries.length](g);
  };

  /* ---------- Kasern (2×2) ----------
     Lång länga med loftgång där sköldarna hänger, bakom palissad och portbåge. Övningsgård framför. */
  MODELS.barracks = (g, anim) => {
    yard(g, 2, 2, '#d0b27a');
    const B = -0.92,
      F = -0.36,
      z = (B + F) / 2,
      d = F - B,
      W2 = 0.91,
      G = 0.3,
      U = 0.26,
      V = -0.17; // loftgångens framkant
    // Stenvåning och korsvirke
    box(g, W2 * 2 + 0.03, 0.05, d + 0.03, STONE_DARK, 0, 0, z);
    box(g, W2 * 2, G, d, STONE_MID, 0, 0, z);
    blocks(g, W2 * 2, G - 0.03, d, 0.04, 0, z, STONE_MID, 34, 91);
    timberStorey(g, W2 * 2 - 0.01, U, d, G, 0, z, PLASTER, TIMBER);
    for (const at of [B, F]) studRow(g, -W2 + 0.15, W2 - 0.15, 10, G, U, at, false, TIMBER);
    // Loftgången: golv, stolpar, räcke
    for (let i = 0; i < 14; i++) box(g, (W2 * 2) / 14 - 0.006, 0.022, V - F + 0.02, tone(WOOD_LIGHT, ((i % 3) - 1) * 0.025), -W2 + (i + 0.5) * ((W2 * 2) / 14), G, (F + V) / 2);
    box(g, W2 * 2, 0.045, 0.04, TIMBER, 0, G - 0.03, V);
    for (let i = 0; i < 6; i++) {
      const x = -W2 + 0.025 + (i * (W2 * 2 - 0.05)) / 5;
      box(g, 0.05, G + U, 0.05, TIMBER, x, 0, V);
      box(g, 0.085, 0.03, 0.085, STONE_DARK, x, 0, V);
      for (const s of [-1, 1]) {
        if ((i === 0 && s < 0) || (i === 5 && s > 0)) continue;
        strut(g, x, G + U - 0.1, V, x + s * 0.08, G + U - 0.01, V, 0.022, TIMBER);
        strut(g, x, G - 0.13, V, x + s * 0.08, G - 0.03, V, 0.022, TIMBER);
      }
    }
    for (const y of [0.05, 0.125]) box(g, W2 * 2, 0.018, 0.02, WOOD, 0, G + y, V);
    box(g, W2 * 2, 0.04, 0.04, TIMBER, 0, G + U - 0.035, V);
    // Sköldar på rad längs räcket
    const arms = [
      [RED, '#f6f1e2'],
      ['#2f62b8', GOLD],
      ['#f6f1e2', RED],
      [GOLD, '#2f62b8']
    ];
    for (let i = 0; i < 10; i++) {
      const x = -0.8 + i * 0.178;
      heater(g, x, G + 0.1, V + 0.02, ...arms[i % 4], [0, 1, 0, 2][i % 4]);
    }
    // Tak över både hus och loftgång
    const top = G + U,
      rz = (B + V) / 2 + 0.005;
    tileRows(group3(g, 0, 0, rz), W2 * 2 - 0.05, V - B + 0.03, 0.42, top, TAR, PLASTER, { over: 0.035, rows: 6, cols: 14 });
    for (const s of [-1, 1]) {
      box(g, 0.016, 0.38, 0.022, TIMBER, s * (W2 - 0.012), top, rz);
      box(g, 0.016, 0.022, 0.36, TIMBER, s * (W2 - 0.012), top + 0.19, rz);
      win(g, s * (W2 - 0.006), top + 0.07, rz + 0.09, { w: 0.06, h: 0.075, ry: (s * PI) / 2, trim: WOOD, glass: GLASS, glow: 0.5 });
      gilt(ball(g, 0.026, GOLD, s * W2, top + 0.475, rz));
    }
    tag(box(g, W2 * 2 + 0.07, 0.066, 0.07, tone(TAR, 0.06), 0, top + 0.41, rz), { snow: 0.9 });
    for (const x of [-0.45, 0.5]) {
      chimney(g, anim, x, top + 0.24, rz - 0.13, 0.32, STONE_MID);
      box(g, 0.09, 0.2, 0.09, STONE_MID, x, top + 0.05, rz - 0.13);
    }
    // Dörrar och fönster
    for (const x of [-0.36, 0.36]) {
      gate(g, x, 0.012, F + 0.006, 0.13, 0.16, STONE_LIGHT);
      box(g, 0.2, 0.022, 0.07, STONE_DARK, x, 0.01, F + 0.045);
    }
    for (const x of [-0.72, 0, 0.7]) win(g, x, 0.13, F + 0.004, { w: 0.09, h: 0.075, trim: STONE_LIGHT, glass: DARKGLASS });
    panes(g, 0, G + 0.09, F, 5, 0.36, { h: 0.095, glow: 0.6 });
    panes(g, 0, G + 0.09, B, 5, 0.36, { ry: PI });
    for (const s of [-1, 1]) win(g, s * W2, 0.13, z, { w: 0.07, h: 0.075, ry: (s * PI) / 2, trim: STONE_LIGHT });
    for (const x of [-0.24, 0.24]) torch(g, anim, x, 0.13, F + 0.02);
    // Trappa upp till loftgången
    for (let i = 0; i < 7; i++) box(g, 0.055, 0.018, 0.12, i % 2 ? WOOD_LIGHT : '#b98148', 0.4 + i * 0.056, 0.04 + i * 0.043, V + 0.09);
    for (const q of [0.032, 0.148]) strut(g, 0.36, 0.012, V + q, 0.78, G + 0.01, V + q, 0.026, TIMBER);
    strut(g, 0.36, 0.16, V + 0.148, 0.78, G + 0.14, V + 0.148, 0.016, WOOD);
    for (const [x, y] of [
      [0.38, 0.01],
      [0.78, 0.0]
    ])
      box(g, 0.026, x < 0.5 ? 0.17 : G + 0.15, 0.026, TIMBER, x, y, V + 0.148);
    box(g, 0.13, 0.022, 0.15, WOOD_LIGHT, 0.83, G, V + 0.085);
    // Palissad och port med riksvapen och fanor
    for (const s of [-1, 1]) {
      stakes(g, s * 0.93, V + 0.1, s * 0.93, 0.93);
      stakes(g, s * 0.845, 0.93, s * 0.36, 0.93);
      box(g, 0.075, 0.6, 0.075, TIMBER, s * 0.27, 0, 0.92);
      box(g, 0.12, 0.05, 0.12, STONE_DARK, s * 0.27, 0, 0.92);
      strut(g, s * 0.27, 0.4, 0.92, s * 0.15, 0.55, 0.92, 0.032, TIMBER);
      const p = group3(g, s * 0.27, 0.32, 0.962);
      p.scale.set(1.05, 1.35, 1);
      banner(p, 0, 0, 0, s < 0 ? RED : '#2f62b8');
      cone(g, 0.045, 0.07, GOLD, s * 0.38, 0.62, 0.92, 4);
    }
    box(g, 0.82, 0.07, 0.085, TIMBER, 0, 0.56, 0.92);
    box(g, 0.76, 0.022, 0.11, tone(DRIFT, -0.05), 0, 0.63, 0.92);
    // Korslagda svärd på sköld över porten
    for (const s of [-1, 1]) {
      strut(g, s * -0.11, 0.55, 0.972, s * 0.1, 0.76, 0.972, 0.02, '#dbe3ec');
      strut(g, s * -0.115, 0.6, 0.976, s * -0.06, 0.545, 0.976, 0.018, GOLD);
      strut(g, s * -0.11, 0.55, 0.972, s * -0.14, 0.52, 0.972, 0.022, WOOD);
    }
    heater(g, 0, 0.665, 0.972, RED, '#f6f1e2', 0, 1.35);
    // Övningsgården: sandplan, halmdocka, måltavla, vapenställ
    cyl(g, 0.24, 0.24, 0.006, '#e6cf98', -0.52, 0.014, 0.4, 14);
    const dummy = group3(g, -0.52, 0.014, 0.4, 0.25);
    dummy.scale.setScalar(0.95);
    for (const ry of [0, PI / 2]) box(dummy, 0.15, 0.022, 0.03, WOOD).rotation.y = ry;
    box(dummy, 0.03, 0.2, 0.03, WOOD);
    cyl(dummy, 0.048, 0.056, 0.13, '#d9b25a', 0, 0.12, 0, 8);
    cyl(dummy, 0.059, 0.059, 0.016, '#7a4a24', 0, 0.15, 0, 8);
    box(dummy, 0.23, 0.024, 0.024, BEAM, 0, 0.215);
    ball(dummy, 0.042, '#e9d6a4', 0, 0.295, 0, 1);
    cyl(dummy, 0.022, 0.048, 0.035, '#8d918f', 0, 0.315, 0, 8);
    heater(dummy, -0.115, 0.21, 0.02, RED, '#f6f1e2', 1, 0.85);
    strut(dummy, 0.11, 0.22, 0.02, 0.16, 0.36, 0.02, 0.016, '#c99a5e');
    const butt = group3(g, 0.6, 0.014, 0.44, -0.2);
    for (const s of [-1, 1]) strut(butt, s * 0.11, 0, 0.03, s * 0.04, 0.27, -0.02, 0.024, WOOD);
    strut(butt, 0, 0, -0.13, 0, 0.27, -0.03, 0.024, WOOD);
    [
      [0.135, '#d9b25a'],
      [0.11, '#f6f1e2'],
      [0.082, RED],
      [0.053, '#f6f1e2'],
      [0.026, GOLD]
    ].forEach(([r, c], i) => disc(butt, r, 0.036 + i * 0.006, c, 0, 0.185, 0.005, 14));
    for (const [x, y] of [
      [0.018, 0.205],
      [-0.045, 0.16],
      [0.05, 0.13]
    ]) {
      strut(butt, x, y, 0.02, x * 1.15, y + 0.012, 0.11, 0.007, '#5a3418');
      box(butt, 0.02, 0.02, 0.02, '#f6f1e2', x * 1.15, y + 0.001, 0.11);
    }
    const rack = group3(g, -0.76, 0.012, 0.0, PI / 2 - 0.25);
    for (const x of [-0.13, 0.13]) box(rack, 0.026, 0.19, 0.026, WOOD, x, 0, 0);
    for (const y of [0.05, 0.16]) box(rack, 0.3, 0.02, 0.022, BEAM, 0, y);
    for (let i = 0; i < 6; i++) {
      const x = -0.1 + i * 0.04;
      strut(rack, x, 0, 0.05, x, 0.31, -0.012, 0.011, '#c99a5e');
      cone(rack, 0.015, 0.05, '#dbe3ec', x, 0.305, -0.012, 4);
    }
    box(g, 0.13, 0.08, 0.1, '#d9b25a', 0.36, 0.012, 0.66).rotation.y = 0.5;
    box(g, 0.012, 0.084, 0.104, '#a8622e', 0.36, 0.012, 0.66).rotation.y = 0.5;
    barrel(g, -0.83, 0.78, 0.012, 1.2);
    barrel(g, -0.72, 0.83, 0.012, 1);
    crate(g, 0.8, 0.8, 0.11, 0.012, 0.2);
    crate(g, 0.8, 0.79, 0.08, 0.11, 0.6);
    for (const s of [-1, 1]) standard(g, s * 0.27, 0.63, 0.92, s < 0 ? RED : '#2f62b8', '#f6f1e2', 1.15);
    way(g, 0, 0.9, 0.3);
  };

  /* ---------- Marknad (1×1) ----------
     Öppen plats med stadens våg i mitten, ett stånd, en kärra som säljer direkt från flaket och varor på en matta. Två utseenden. */
  MODELS.market = (g, anim, mask, v = 0) => {
    box(g, 1, 0.014, 1, '#cdbd97');
    for (let i = 0; i < 26; i++) box(g, 0.11, 0.006, 0.08, i % 3 ? '#ddd0ad' : '#b9a87f', (((i * 37) % 17) - 8) * 0.053, 0.012, (((i * 59) % 19) - 9) * 0.048).rotation.y = ((i % 5) - 2) * 0.1;
    const [main, second, rug] = v ? ['#2f62b8', '#e2a526', '#9c3b34'] : [RED, '#3f9a46', '#6b4b8f'];
    // Ståndet: brett randigt tygtak med uddar, bröd och frukt på disken
    const s = group3(g, -0.15, 0.014, -0.27),
      w = 0.62,
      n = 7;
    for (const q of [-1, 1]) {
      box(s, 0.032, 0.5, 0.032, TIMBER, q * 0.28, 0, -0.16);
      box(s, 0.032, 0.36, 0.032, TIMBER, q * 0.28, 0, 0.13);
      strut(s, q * 0.28, 0.485, -0.16, q * 0.28, 0.35, 0.13, 0.022, WOOD);
      ball(s, 0.022, GOLD, q * 0.28, 0.52, -0.16);
    }
    const desk = group3(s, 0, 0, 0);
    stallTable(desk, 0.5, v ? 'fish' : 'bread', 0.02);
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? '#f8f1e0' : main,
        x = -w / 2 + ((i + 0.5) * w) / n;
      tag(cbox(s, w / n, 0.018, 0.4, c, x, 0.435, 0), { snow: 0.75 }).rotation.x = 0.43;
      box(s, w / n, 0.035, 0.012, c, x, 0.315, 0.184);
      cone(s, w / n / 2, 0.03, c, x, 0.287, 0.184, 4).rotation.x = PI;
    }
    if (v) for (const x of [-0.16, -0.05, 0.06, 0.17]) hangFish(s, x, 0.35, 0.12, 0.075, x > 0 ? '#9fb0b8' : '#c4ced3');
    else for (const x of [-0.17, 0, 0.17]) hangHam(s, x, 0.35, 0.12, 0.8, x ? '#a4483a' : '#b0533f');
    // Kärran som är sitt eget stånd, med parasoll
    const c = group3(g, 0.33, 0.014, -0.12, PI / 2);
    cartBed(c, 0.42, 0.22, 0.11, 0.055);
    for (const q of [-1, 1]) {
      spokeWheel(c, 0.02, 0.085, q * 0.145, 0.085);
      strut(c, -0.2, 0.115, q * 0.08, -0.36, 0.02, q * 0.07, 0.02, WOOD);
    }
    box(c, 0.024, 0.11, 0.024, WOOD, 0.17, 0, 0);
    for (let i = 0; i < 10; i++) {
      const x = -0.15 + (i % 5) * 0.075,
        q = i < 5 ? -0.05 : 0.05;
      if (v) WARES.pots(c, x, q, i);
      else WARES.greens(c, x, q, i);
    }
    box(c, 0.018, 0.5, 0.018, WOOD, 0.0, 0.12, 0);
    const eave = 0.52;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8,
        b = a + PI / 4,
        r = 0.165,
        p = (q, y, k = r) => new THREE.Vector3(cos(q) * k, y, sin(q) * k);
      surf(c, [[p(a, eave - 0.03), p(b, eave - 0.03)], [p(a, eave), p(b, eave)], [p(a, 0.63, 0.001), p(b, 0.63, 0.001)]], i % 2 ? '#f8f1e0' : second, { double: true, snow: 0.7 });
    }
    ball(c, 0.018, GOLD, 0, 0.64, 0);
    // Stadens våg på trappsten: krönt stolpe, vågbalk, skålar i kedjor
    const vx = 0.1,
      vz = 0.22,
      vy = 0.6,
      A = 0.2;
    cyl(g, 0.12, 0.13, 0.03, STONE_DARK, vx, 0.012, vz, 8);
    cyl(g, 0.085, 0.095, 0.03, STONE_LIGHT, vx, 0.042, vz, 8);
    box(g, 0.05, 0.62, 0.05, TIMBER, vx, 0.07, vz);
    for (const y of [0.16, 0.5]) box(g, 0.06, 0.016, 0.06, IRON, vx, y, vz);
    for (const q of [-1, 1]) strut(g, vx + q * 0.075, 0.07, vz, vx, 0.2, vz, 0.024, TIMBER);
    crown(g, vx, 0.69, vz, 0.036);
    const tilt = v ? -0.03 : 0.03;
    strut(g, vx - A, vy + tilt, vz + 0.04, vx + A, vy - tilt, vz + 0.04, 0.026, IRON);
    disc(g, 0.032, 0.05, GOLD, vx, vy, vz + 0.04, 10);
    for (const q of [-1, 1]) {
      const X = vx + q * A,
        Y = vy - q * tilt,
        P = Y - 0.29;
      ball(g, 0.016, GOLD, X, Y, vz + 0.04);
      for (let i = 0; i < 3; i++) {
        const a = (i * PI * 2) / 3 + 0.5;
        strut(g, X, Y, vz + 0.04, X + cos(a) * 0.075, P + 0.02, vz + 0.04 + sin(a) * 0.075, 0.007, IRON);
      }
      cyl(g, 0.088, 0.06, 0.022, '#d9a441', X, P, vz + 0.04, 12);
      if (q === (v ? -1 : 1)) {
        for (const [a, r] of [
          [-0.03, 0.026],
          [0.028, 0.02]
        ])
          cyl(g, r * 0.8, r, r * 2, IRON, X + a, P + 0.02, vz + 0.04, 7);
      } else sackAt(g, X, vz + 0.04, '#e3d4ae', P + 0.012);
    }
    // Mattan med tyg och krukor
    const m = group3(g, -0.3, 0.014, 0.24, 0.06);
    box(m, 0.3, 0.008, 0.3, rug);
    for (const q of [-1, 1]) {
      box(m, 0.3, 0.01, 0.022, GOLD, 0, 0, q * 0.12);
      for (let i = 0; i < 7; i++) box(m, 0.01, 0.006, 0.022, '#f8f1e0', -0.135 + i * 0.045, 0, q * 0.16);
    }
    for (let i = 0; i < 3; i++) disc(m, 0.03, 0.17, ['#9a55b4', '#4297c8', '#c8443a'][(i + v) % 3], -0.085 + i * 0.062, 0.038, -0.02, 8);
    disc(m, 0.03, 0.17, '#ece5d2', -0.054, 0.09, -0.02, 8);
    for (const [x, q, i] of [
      [0.105, -0.07, 0],
      [0.11, 0.02, 1],
      [0.09, 0.09, 2]
    ]) {
      const p = group3(m, x, -0.147, q);
      WARES.pots(p, 0, 0, i);
    }
    basket(g, -0.42, 0.02, 0.014, v ? '#8ac43f' : '#e0382c');
    basket(g, 0.4, 0.4, 0.014, '#f6a63a');
    barrel(g, 0.42, -0.42, 0.014, 1.05);
    crate(g, -0.41, 0.43, 0.09, 0.014, 0.15);
    sackAt(g, 0.27, 0.43, '#d6c294', 0.014);
    way(g, -0.08, 0.46, 0.18);
  };

  Object.assign(HEIGHT, { tower: 2.0, saltcellar: 0.95, treasury: 1.35, barracks: 1.2, market: 0.75 });
  for (const type of ['tower', 'saltcellar', 'treasury', 'barracks', 'market']) {
    BUILD_LOOK[type] = { ownGround: true };
    TURNED_SOURCES.add(type);
  }
}
