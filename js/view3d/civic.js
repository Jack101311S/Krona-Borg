'use strict';
// 3D: saltkällare, skattkammare, kasern, vakttorn och den lilla marknaden. Var och en har en egen siluett, så att de går att hitta
// bland bostadshusen: gräskulle, rund stenkammare, länga bakom palissad, brett torn med vårdkase och stånd kring en stor våg.
// Måtten är i rutor och modellerna ritar sin egen mark (ownGround).
{
  const { plot, tileRows, lamp, panes, TIMBER, yard, slats } = TOWN_KIT;
  const TURF = '#6faa3c',
    LEAD = '#434b60',
    TAR = '#4d545e',
    SALT = '#fbfaf5',
    DRIFT = '#a59c90',
    COIN = '#ffc928',
    COIN_DARK = '#c98a12',
    ROPE = '#3b2a17';
  const { cos, sin, PI } = Math;
  const way = (g, x, z, w) => {
    group3(g, x, 0, z).userData.door = w; // härifrån går stigen till vägen
  };
  const gilt = m => tag(m, { snow: 0, glow: 0.22 });
  // Stenar i förband runt en rund mur
  const ringStones = (g, z, r, y, h, rows, n, color, skip = () => false) => {
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < n; i++) {
        if ((i * 5 + k * 3) % 4 === 1) continue;
        const a = ((i + (k % 2) / 2) / n) * PI * 2;
        if (skip(a, k)) continue;
        const R = r(k / rows);
        box(g, ((PI * 2 * R) / n) * 0.86, (h / rows) * 0.8, 0.02, tone(color, (((i * 7 + k * 5) % 5) - 2) * 0.022), sin(a) * R, y + (k * h) / rows, z + cos(a) * R).rotation.y = a;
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
     Brett fyrkantigt torn som fyller nästan hela rutan, med skyttekurar av trä och en vårdkase på taket. */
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
    // Vårdkasen: järnkorg på trefot, med ved och eld som varnar riket
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      strut(g, cos(a) * 0.13, 1.54, sin(a) * 0.13, cos(a) * 0.05, 1.7, sin(a) * 0.05, 0.022, IRON);
    }
    cyl(g, 0.1, 0.055, 0.03, IRON, 0, 1.68, 0, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      strut(g, cos(a) * 0.08, 1.7, sin(a) * 0.08, cos(a) * 0.14, 1.83, sin(a) * 0.14, 0.014, IRON);
      strut(g, cos(a) * 0.125, 1.8, sin(a) * 0.125, cos(a + PI / 4) * 0.125, 1.8, sin(a + PI / 4) * 0.125, 0.014, IRON);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26;
      strut(g, cos(a) * 0.085, 1.72, sin(a) * 0.085, cos(a + 2.6) * 0.04, 1.88, sin(a + 2.6) * 0.04, 0.03, i % 2 ? '#7b4e25' : '#5d3a1b');
    }
    tag(cone(g, 0.075, 0.2, '#ff8a22', 0, 1.77, 0, 6), { glow: 1.4 });
    tag(cone(g, 0.045, 0.13, '#ffd46b', 0.03, 1.79, 0.03, 5), { glow: 1.6 });
    anim.flames.push({ x: 0, y: 1.96, z: 0, size: 1.9 });
    anim.smoke.push({ x: 0, y: 2.06, z: 0, size: 0.8 });
    // På taket: fana, vedtrave, piltunna och lucka
    standard(g, -0.3, 1.53, -0.3, RED, '#f6f1e2', 1.5);
    logPile(group3(g, 0.27, 1.54, 0.24), 0, 0, 0, 0.16);
    barrel(g, -0.27, 0.26, 1.54, 0.9);
    for (let i = 0; i < 4; i++) strut(g, -0.27 + (i - 1.5) * 0.015, 1.6, 0.26, -0.27 + (i - 1.5) * 0.03, 1.74, 0.25 + (i % 2) * 0.02, 0.008, '#e8d9b0');
    box(g, 0.17, 0.02, 0.17, WOOD_LIGHT, 0.26, 1.54, -0.24);
    box(g, 0.17, 0.008, 0.02, IRON, 0.26, 1.56, -0.24);
    SIDES.forEach(([dx, dy], i) => {
      if (mask & (1 << i)) wallArm(g, dx, dy, 0.37);
    });
  };

  /* ---------- Saltkällare (2×2) ----------
     Murat källarvalv under en gräskulle, saltsjuderi med panna under tak, och ett stort vitt saltberg. */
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
    // Saltmärket över porten: vit tunna på blå sköld
    disc(g, 0.082, 0.02, IRON, X, 0.475, F + 0.07, 14);
    disc(g, 0.07, 0.03, '#2f62b8', X, 0.475, F + 0.07, 14);
    cone(g, 0.045, 0.062, SALT, X, 0.44, F + 0.085, 6).scale.z = 0.25;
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
    // Sjuderiet: tak på stolpar, murad eldstad, järnpanna med saltlake som kokar
    const sx = 0.66,
      sz = -0.52,
      w = 0.56,
      d = 0.72;
    for (const a of [-1, 1])
      for (const b of [-1, 0, 1]) {
        if (!b && a < 0) continue;
        box(g, 0.05, 0.44, 0.05, TIMBER, sx + (a * w) / 2, 0, sz + (b * d) / 2);
        box(g, 0.085, 0.03, 0.085, STONE_MID, sx + (a * w) / 2, 0, sz + (b * d) / 2);
      }
    for (const b of [-1, 1]) {
      box(g, w + 0.05, 0.045, 0.05, TIMBER, sx, 0.42, sz + (b * d) / 2);
      for (const a of [-1, 1]) strut(g, sx + (a * w) / 2, 0.29, sz + (b * d) / 2, sx + a * (w / 2 - 0.12), 0.43, sz + (b * d) / 2, 0.026, TIMBER);
    }
    slats(g, sx - w / 2, sx + w / 2, 0.01, 0.42, sz - d / 2 - 0.01, '#8d8174');
    tileRows(group3(g, sx, 0, sz), w - 0.02, d, 0.26, 0.46, DRIFT, '#8d8174', { over: 0.05, rows: 5, cols: 6 });
    box(g, 0.24, 0.07, 0.12, '#241811', sx, 0.69, sz);
    tileRows(group3(g, sx, 0, sz), 0.22, 0.15, 0.07, 0.76, DRIFT, '#8d8174', { over: 0.03, rows: 2, cols: 3 });
    box(g, 0.42, 0.15, 0.42, STONE_DARK, sx, 0.01, sz - 0.02);
    blocks(g, 0.42, 0.13, 0.42, 0.02, sx, sz - 0.02, STONE_DARK, 14, 207);
    for (const x of [-0.1, 0.1]) {
      box(g, 0.12, 0.09, 0.02, '#1d1510', sx + x, 0.02, sz + 0.186);
      tag(box(g, 0.09, 0.04, 0.026, '#ff8a22', sx + x, 0.022, sz + 0.188), { glow: 1.2 });
      anim.flames.push({ x: sx + x, y: 0.075, z: sz + 0.2, size: 0.45 });
    }
    box(g, 0.48, 0.055, 0.48, IRON, sx, 0.16, sz - 0.02);
    box(g, 0.43, 0.012, 0.43, '#dfe9ea', sx, 0.208, sz - 0.02);
    for (const [x, z] of [
      [-0.12, 0.08],
      [0.1, 0.1],
      [0.13, -0.1],
      [-0.06, -0.12]
    ])
      cyl(g, 0.045, 0.05, 0.008, SALT, sx + x, 0.218, sz + z, 7);
    strut(g, sx - 0.05, 0.22, sz - 0.05, sx - w / 2 + 0.03, 0.36, sz + d / 2 - 0.04, 0.018, WOOD_LIGHT);
    anim.smoke.push({ x: sx - 0.06, y: 0.86, z: sz, size: 1.2 }, { x: sx + 0.07, y: 0.86, z: sz, size: 1 });
    logPile(g, 0.68, 0.01, 0.0, 0.16, PI / 2);
    // Saltberget i sin låda, med skyffel
    const hx = 0.62,
      hz = 0.5;
    const heap = [
      [0.27, 0],
      [0.24, 0.07],
      [0.17, 0.17],
      [0.08, 0.28],
      [0, 0.33]
    ];
    tag(lathe(g, heap, SALT, hx, 0.012, hz, 9), { snow: 0 });
    for (let i = 0; i < 9; i++) tag(ball(g, 0.028, i % 2 ? '#ffffff' : '#e9eef0', hx + cos(i * 0.7) * 0.25, 0.03, hz + sin(i * 0.7) * 0.25), { snow: 0 });
    for (const s of [-1, 1]) {
      box(g, 0.62, 0.075, 0.026, s < 0 ? WOOD : WOOD_LIGHT, hx, 0.012, hz + s * 0.29);
      box(g, 0.026, 0.075, 0.58, WOOD_LIGHT, hx + s * 0.3, 0.012, hz);
      for (const q of [-1, 1]) box(g, 0.036, 0.11, 0.036, TIMBER, hx + s * 0.3, 0.012, hz + q * 0.29);
    }
    const spade = group3(g, hx - 0.09, 0.13, hz + 0.13);
    spade.rotation.set(0.3, 0, 0.3);
    box(spade, 0.02, 0.26, 0.02, WOOD_LIGHT);
    box(spade, 0.085, 0.09, 0.016, '#7a4a24', 0, 0.24);
    box(spade, 0.085, 0.022, 0.02, IRON, 0, 0.325);
    // Silltunnor på hög, öppna kar och saltsäckar
    for (const x of [-0.84, -0.7]) barrel(g, x, 0.78, 0.012, 1.45);
    barrel(g, -0.77, 0.78, 0.165, 1.45);
    saltVat(g, -0.66, 0.58, 1, 0.012, 0.075);
    saltVat(g, 0.03, 0.62, 0, 0.012, 0.085);
    saltVat(g, 0.08, 0.82, 1, 0.012, 0.085);
    for (const [x, z] of [
      [-0.12, 0.8],
      [-0.03, 0.88]
    ])
      sackAt(g, x, z, '#f3f0e6', 0.012);
    way(g, X, 0.9, 0.26);
  };

  /* ---------- Skattkammare (2×2) ----------
     Rund stenkammare med blytak och förgyllda ribbor, som östersjöländernas rundkyrkor. Mynt över porten och på spiran. */
  MODELS.treasury = (g, anim) => {
    yard(g, 2, 2, '#b9b4a4');
    const Z = -0.24,
      R = 0.64,
      T = 0.84;
    for (let i = 0; i < 30; i++)
      box(g, 0.13, 0.008, 0.1, tone('#cfcabb', ((i % 4) - 2) * 0.02), ((i % 6) - 2.5) * 0.15 + ((i / 6) & 1) * 0.06, 0.014, 0.42 + ((i / 6) | 0) * 0.112).rotation.y = ((i % 5) - 2) * 0.05;
    // Muren: sockel, lutande liv, stenar i förband och krans med konsoler
    cyl(g, 0.72, 0.735, 0.07, tone(STONE_DARK, -0.05), 0, 0, Z, 20);
    cyl(g, 0.67, 0.71, 0.07, STONE_DARK, 0, 0.07, Z, 20);
    cyl(g, 0.61, R, T - 0.1, KEEP, 0, 0.1, Z, 20);
    const front = a => Math.abs(((a + PI) % (PI * 2)) - PI) < 0.42;
    ringStones(g, Z, k => R - 0.004 - k * 0.028, 0.16, 0.6, 7, 24, KEEP, (a, k) => front(a) && k < 6);
    cyl(g, 0.655, 0.645, 0.035, STONE_MID, 0, 0.5, Z, 20);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * PI * 2;
      box(g, 0.05, 0.06, 0.07, STONE_DARK, sin(a) * 0.635, T - 0.06, Z + cos(a) * 0.635).rotation.y = a;
    }
    cyl(g, 0.7, 0.67, 0.05, STONE_LIGHT, 0, T, Z, 20);
    // Strävpelare
    for (const a of [1.05, 2.1, PI, -2.1, -1.05]) {
      const p = group3(g, sin(a) * 0.66, 0, Z + cos(a) * 0.66, a);
      box(p, 0.13, 0.42, 0.11, STONE_MID);
      box(p, 0.15, 0.06, 0.13, STONE_DARK);
      tag(cbox(p, 0.14, 0.03, 0.14, STONE_LIGHT, 0, 0.435, -0.005), { snow: 0.85 }).rotation.x = 0.5;
    }
    // Smala fönster med galler och ljus innanför
    for (const a of [0.62, -0.62, 1.57, -1.57, 2.62, -2.62]) {
      const w = group3(g, sin(a) * 0.625, 0.58, Z + cos(a) * 0.625, a);
      box(w, 0.12, 0.18, 0.024, STONE_LIGHT, 0, -0.02, 0.008);
      disc(w, 0.06, 0.024, STONE_LIGHT, 0, 0.16, 0.008, 10);
      tag(box(w, 0.07, 0.15, 0.032, GLASS, 0, 0, 0.008), { glow: 0.6 });
      for (const x of [-0.018, 0.018]) box(w, 0.009, 0.16, 0.044, IRON, x, 0, 0.008);
      for (const y of [0.045, 0.1]) box(w, 0.078, 0.009, 0.044, IRON, 0, y, 0.008);
    }
    // Taket: blyplåtar i rader och förgyllda ribbor
    const rise = 0.54,
      E = 0.765,
      y0 = T + 0.05;
    tag(cone(g, E, rise, tone(LEAD, -0.06), 0, y0, Z, 20), { snow: 0.9 });
    const slope = Math.atan2(rise, E),
      rows = 5;
    for (let k = 0; k < rows; k++) {
      const f = (k + 0.5) / rows,
        r = E * (1 - f),
        n = Math.max(8, Math.round((r * PI * 2) / 0.17));
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) / 2) / n) * PI * 2,
          q = group3(g, sin(a) * r * 0.99, y0 + rise * f + 0.012, Z + cos(a) * r * 0.99, a);
        tag(cbox(q, ((PI * 2 * r) / n) * (0.97 + 0.1 * (k > 2)), 0.016, (Math.hypot(rise, E) / rows) * 1.12, tone(LEAD, (((i * 7 + k * 3) % 5) - 2) * 0.016)), { snow: 0.92 }).rotation.x = slope - 0.05;
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      gilt(strut(g, sin(a) * E, y0 + 0.016, Z + cos(a) * E, sin(a) * 0.1, y0 + rise * 0.87 + 0.035, Z + cos(a) * 0.1, 0.026, GOLD));
      gilt(ball(g, 0.026, GOLD, sin(a) * E, y0 + 0.02, Z + cos(a) * E));
    }
    // Lanternin med förgylld huv och ett mynt på spetsen
    const L = y0 + rise * 0.82;
    cyl(g, 0.15, 0.17, 0.05, STONE_LIGHT, 0, L, Z, 8);
    tag(cyl(g, 0.085, 0.085, 0.13, GLASS, 0, L + 0.05, Z, 8), { glow: 0.8 });
    for (let i = 0; i < 8; i++) box(g, 0.026, 0.13, 0.026, STONE_LIGHT, sin((i * PI) / 4) * 0.115, L + 0.05, Z + cos((i * PI) / 4) * 0.115);
    cyl(g, 0.155, 0.145, 0.025, STONE_LIGHT, 0, L + 0.18, Z, 8);
    gilt(cone(g, 0.165, 0.15, GOLD, 0, L + 0.2, Z, 8));
    gilt(cyl(g, 0.01, 0.012, 0.07, GOLD, 0, L + 0.33, Z, 6));
    // Mynt med kors, framsidan mot +z
    const coin = (p, x, y, z, r, t) => {
      disc(p, r * 1.13, t * 0.7, IRON, x, y, z, 16);
      gilt(disc(p, r, t, COIN, x, y, z, 16));
      disc(p, r * 0.7, t * 1.25, COIN_DARK, x, y, z, 14);
      gilt(cbox(p, r * 0.24, r * 1.2, t * 1.45, COIN, x, y, z));
      gilt(cbox(p, r * 1.2, r * 0.24, t * 1.45, COIN, x, y, z));
    };
    coin(g, 0, L + 0.45, Z, 0.058, 0.024);
    // Portalen: utbyggd, med gavel, stort mynt och järnport
    const P = 0.53;
    box(g, 0.5, 0.06, 0.25, STONE_DARK, 0, 0, P - 0.1);
    box(g, 0.46, 0.44, 0.24, STONE_LIGHT, 0, 0.02, P - 0.12);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) box(g, k % 2 ? 0.06 : 0.09, 0.075, 0.016, k % 2 ? STONE_MID : STONE, s * (0.23 - (k % 2 ? 0.03 : 0.045)), 0.07 + k * 0.078, P + 0.002);
    gablet(g, 0.5, 0.27, 0.26, STONE_LIGHT, 0.46, 0, P - 0.12);
    for (const s of [-1, 1]) tag(strut(g, s * 0.29, 0.445, P - 0.11, 0, 0.765, P - 0.11, 0.03, tone(LEAD, 0.02)), { snow: 0.9 }).scale.z = 0.32;
    coin(g, 0, 0.545, P + 0.012, 0.078, 0.028);
    for (let i = 0; i < 9; i++) {
      const a = ((i + 0.5) / 9) * PI;
      cbox(g, 0.055, 0.052, 0.035, i % 2 ? STONE_LIGHT : STONE_DARK, cos(a) * 0.125, 0.22 + sin(a) * 0.125, P + 0.008).rotation.z = a;
    }
    gate(g, 0, 0.012, P + 0.012, 0.17, 0.2, STONE_DARK);
    for (const y of [0.05, 0.1, 0.2]) {
      box(g, 0.168, 0.02, 0.042, IRON, 0, y, P + 0.012);
      for (const x of [-0.055, 0.055]) box(g, 0.012, 0.012, 0.048, '#8f959e', x, y + 0.004, P + 0.012);
    }
    gilt(box(g, 0.036, 0.042, 0.05, COIN, 0.028, 0.128, P + 0.012));
    box(g, 0.3, 0.028, 0.08, STONE_MID, 0, 0.012, P + 0.06);
    for (const s of [-1, 1]) torch(g, anim, s * 0.185, 0.17, P + 0.024);
    // Skattmasens räknebord med rutig duk, bok och mynt
    const coins = (p, x, y, z, h, r = 0.022) => {
      gilt(cyl(p, r, r, h, COIN, x, y, z, 8));
      for (let k = 0.02; k < h - 0.006; k += 0.028) cyl(p, r * 1.05, r * 1.05, 0.005, COIN_DARK, x, y + k, z, 8);
    };
    const table = group3(g, -0.58, 0.012, 0.62, 0.14);
    table.scale.setScalar(1.25);
    for (const x of [-0.13, 0.13]) for (const z of [-0.065, 0.065]) box(table, 0.028, 0.1, 0.028, WOOD, x, 0, z);
    box(table, 0.34, 0.025, 0.2, '#7a4a24', 0, 0.095);
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) tag(box(table, 0.046, 0.008, 0.046, (i + k) % 2 ? '#f4eeda' : '#2e7d4f', (i - 3) * 0.046, 0.119, (k - 1.5) * 0.046), { snow: 0.1 });
    for (const x of [-1, 1]) box(table, 0.32, 0.05, 0.006, '#2e7d4f', 0, 0.072, x * 0.101);
    [
      [-0.12, -0.04, 0.09],
      [-0.07, -0.05, 0.06],
      [-0.075, 0.005, 0.04],
      [-0.02, -0.04, 0.115],
      [-0.12, 0.035, 0.025],
      [0.03, -0.05, 0.05]
    ].forEach(([x, z, h]) => coins(table, x, 0.126, z, h));
    box(table, 0.09, 0.014, 0.07, '#8a2f24', 0.09, 0.126, 0.02).rotation.y = -0.25;
    box(table, 0.08, 0.01, 0.06, '#f8f1dc', 0.09, 0.139, 0.02).rotation.y = -0.25;
    cyl(table, 0.012, 0.015, 0.024, IRON, 0.12, 0.126, -0.05, 7);
    strut(table, 0.12, 0.14, -0.05, 0.145, 0.21, -0.06, 0.008, '#f8f1dc');
    // Järnbeslagna kistor, en öppen
    const chest = (x, y, z, ry, open, s) => {
      const c = group3(g, x, y, z, ry);
      c.scale.setScalar(s);
      box(c, 0.17, 0.085, 0.115, '#7a4a24');
      for (const q of [-0.062, 0.062]) box(c, 0.022, 0.09, 0.123, IRON, q);
      if (open) {
        const lid = group3(c, 0, 0.085, -0.057);
        lid.rotation.x = 1.25;
        box(lid, 0.17, 0.028, 0.115, '#7a4a24', 0, -0.014, -0.057);
        for (const q of [-0.062, 0.062]) box(lid, 0.022, 0.036, 0.121, IRON, q, -0.018, -0.057);
        gilt(box(c, 0.145, 0.014, 0.092, COIN, 0, 0.082));
        for (const [a, b, r] of [
          [-0.035, 0.005, 0.034],
          [0.03, -0.008, 0.038],
          [0.002, 0.02, 0.028],
          [0.052, 0.022, 0.022],
          [-0.052, -0.022, 0.024]
        ])
          gilt(ball(c, r, COIN, a, 0.095, b)).scale.y = 0.75;
      } else {
        box(c, 0.176, 0.025, 0.12, '#8a5528', 0, 0.083);
        tag(box(c, 0.164, 0.022, 0.085, '#7a4a24', 0, 0.108), { snow: 0.85 });
        for (const q of [-0.062, 0.062]) box(c, 0.024, 0.052, 0.125, IRON, q, 0.082);
        gilt(box(c, 0.028, 0.034, 0.012, COIN, 0, 0.062, 0.061));
      }
    };
    chest(0.45, 0.012, 0.66, -0.2, true, 1.4);
    chest(0.76, 0.012, 0.5, -0.12, false, 1.3);
    chest(0.75, 0.18, 0.49, 0.06, false, 1.1);
    for (const [x, z, s] of [
      [0.7, 0.74, 1.15],
      [0.82, 0.7, 0.95],
      [-0.84, 0.44, 1.1]
    ]) {
      const p = group3(g, x, 0.012, z);
      p.scale.setScalar(s);
      lathe(
        p,
        [
          [0, 0],
          [0.038, 0],
          [0.052, 0.03],
          [0.042, 0.066],
          [0.014, 0.087],
          [0, 0.089]
        ],
        '#c9a464',
        0,
        0,
        0,
        7
      );
      cyl(p, 0.025, 0.014, 0.025, '#c9a464', 0, 0.084, 0, 6);
      cyl(p, 0.018, 0.018, 0.01, RED, 0, 0.08, 0, 6);
      gilt(disc(p, 0.019, 0.012, COIN, 0, 0.038, 0.048, 8));
    }
    for (let i = 0; i < 7; i++) gilt(cyl(g, 0.02, 0.02, 0.007, COIN, 0.36 + ((i * 5) % 7) * 0.045, 0.014, 0.8 + ((i * 3) % 4) * 0.02, 7));
    // Stenpollare med kedja mot gatan
    const post = [-0.93, -0.58, -0.22, 0.22, 0.58, 0.93];
    for (const x of post) {
      cyl(g, 0.036, 0.046, 0.15, STONE_MID, x, 0.01, 0.93, 8);
      tag(ball(g, 0.042, STONE_LIGHT, x, 0.18, 0.93, 1), { snow: 0.7 });
    }
    post.forEach((a, i) => {
      const b = post[i + 1];
      if (b === undefined || i === 2) return;
      const pt = t => [a + (b - a) * t, 0.13 - sin(t * PI) * 0.045, 0.93];
      for (let k = 0; k < 6; k++) strut(g, ...pt(k / 6), ...pt((k + 1) / 6), k % 2 ? 0.014 : 0.02, IRON);
    });
    for (const s of [-1, 1]) bush(g, s * 0.88, -0.86, 0.06);
    way(g, 0, 0.88, 0.24);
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

  Object.assign(HEIGHT, { tower: 2.0, saltcellar: 0.95, treasury: 1.8, barracks: 1.2, market: 0.75 });
  for (const type of ['tower', 'saltcellar', 'treasury', 'barracks', 'market']) {
    BUILD_LOOK[type] = { ownGround: true };
    TURNED_SOURCES.add(type);
  }
}
