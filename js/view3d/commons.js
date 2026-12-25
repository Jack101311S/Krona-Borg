'use strict';
// 3D: brunn, park och trämur. Brunnen känns igen på den långa svängeln med guldtuppen, parken på flätstaketet med rosenbågen
// och trämuren på de ljusa spetsarna och de knuttimrade hörnen. Måtten är i rutor och brunnen och parken ritar sin egen mark.
{
  const { cos, sin, PI } = Math;
  const BARK = ['#7a4a24', '#8a5a30', '#6b3f1d', '#94623a'],
    CUT = '#e2b878',
    HEMP = '#cdb27a',
    LEAF = '#4f9a35',
    EARTH = '#5a3d24',
    WICKER = '#a07a48';
  // Laggkärl med järnband och handtag. full visar vattnet
  const bucket = (g, x, y, z, s = 1, full = true) => {
    const b = group3(g, x, y, z);
    b.scale.setScalar(s);
    cyl(b, 0.042, 0.034, 0.066, WOOD_LIGHT, 0, 0, 0, 8);
    cyl(b, 0.043, 0.041, 0.01, IRON, 0, 0.042, 0, 8);
    cyl(b, 0.035, 0.035, 0.004, full ? WATER : '#4a2a12', 0, 0.065, 0, 8);
    for (const q of [-1, 1]) strut(b, q * 0.04, 0.06, 0, 0, 0.115, 0, 0.008, IRON);
  };
  // Liten kantig blomma, lättare än en kula
  const bloom = (g, r, c, x, y, z) => mesh(g, geo(`bloom${r}`, () => new THREE.OctahedronGeometry(r)), c, x, y, z);
  const tuft = (g, x, z, h = 0.05) => {
    for (const [a, b, k] of [
      [-0.014, 0, 0.8],
      [0.012, 0.008, 1],
      [0.002, -0.014, 0.65]
    ])
      tag(cone(g, 0.011, h * k, '#7fb648', x + a, 0.012, z + b, 4), { snow: 0.6 });
  };

  /* ---------- Brunn (1×1) ----------
     Stadens prydnadsbrunn: åttkantigt stenkar med målade sköldar på ett trappsteg, snidad stolpe med krona, målad svängel
     och ett rosenklätt hörn. Karet står mitt i rutan, för dit går de som släcker eld. */
  MODELS.well = g => {
    const BLUE = '#2f62b8',
      CREAM = '#f6f1e2',
      gilt = m => tag(m, { snow: 0, glow: 0.2 });
    // Åttkant med en plan sida mot +z
    const octa = (top, base, h, c, y) => {
      const m = cyl(g, top, base, h, c, 0, y, 0, 8);
      m.rotation.y = PI / 8;
      return m;
    };
    // Stenlagd plats i mönster: ljus kant, mörk ring och en stjärna av ljusa plattor
    box(g, 1, 0.012, 1, '#a9a596');
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const at = -0.44 + i * 0.11;
        box(g, 0.1, 0.007, 0.1, tone('#d2cdbe', (i % 2) * -0.045), at, 0.012, s * 0.44);
        if (i % 8) box(g, 0.1, 0.007, 0.1, tone('#d2cdbe', (i % 2) * -0.045), s * 0.44, 0.012, at);
      }
    cyl(g, 0.385, 0.385, 0.006, '#8b8d88', 0, 0.012, 0, 16);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      box(g, 0.085, 0.006, 0.1, i % 2 ? '#c9705a' : '#e6e0cf', sin(a) * 0.325, 0.017, cos(a) * 0.325).rotation.y = a;
    }
    // Trappsteget och karet med list upptill och nedtill
    tag(octa(0.272, 0.28, 0.026, STONE_MID, 0.012), { snow: 0.85 });
    octa(0.222, 0.228, 0.024, STONE_LIGHT, 0.038);
    const wall = lathe(g, [[0.196, 0], [0.196, 0.13], [0.128, 0.13], [0.122, 0.02]], STONE, 0, 0.06, 0, 8);
    wall.rotation.y = PI / 8;
    const rim = lathe(g, [[0.196, 0], [0.222, 0.012], [0.222, 0.034], [0.124, 0.034], [0.124, 0]], STONE_LIGHT, 0, 0.185, 0, 8);
    rim.rotation.y = PI / 8;
    tag(rim, { snow: 0.7 });
    octa(0.123, 0.123, 0.01, '#2f7fae', 0.125);
    // Varje sida: en nisch med spetsbåge och en målad sköld. Hörnen har smala kolonner med förgyllda knoppar.
    for (let i = 0; i < 8; i++) {
      const p = group3(g, 0, 0, 0, (i * PI) / 4),
        z = 0.181;
      box(p, 0.108, 0.085, 0.01, STONE_DARK, 0, 0.068, z);
      gablet(p, 0.108, 0.028, 0.01, STONE_DARK, 0.153, 0, z);
      const shield = mesh(
        p,
        geo('wellshield', () => {
          const s = new THREE.Shape([[0, -0.042], [0.034, -0.012], [0.034, 0.034], [-0.034, 0.034], [-0.034, -0.012]].map(([a, b]) => new THREE.Vector2(a, b)));
          return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
        }),
        i % 2 ? BLUE : RED,
        0,
        0.12,
        z + 0.004
      );
      tag(shield, { snow: 0 });
      if (i % 2) for (const y of [0.132, 0.106]) gilt(cbox(p, y > 0.12 ? 0.066 : 0.05, 0.011, 0.004, GOLD, 0, y, z + 0.018));
      else {
        gilt(cbox(p, 0.013, 0.064, 0.004, GOLD, 0, 0.123, z + 0.018));
        gilt(cbox(p, 0.06, 0.013, 0.004, GOLD, 0, 0.132, z + 0.018));
      }
      const c = group3(g, 0, 0, 0, ((i + 0.5) * PI) / 4);
      cyl(c, 0.014, 0.017, 0.125, STONE_LIGHT, 0, 0.06, 0.197, 6);
      gilt(bloom(c, 0.021, GOLD, 0, 0.232, 0.205));
    }
    // Stolpen på en huggen sockel, målad i band som en majstång och krönt med en förgylld krona
    const P = -0.28;
    {
      const s = group3(g, P, 0, P, PI / 4);
      box(s, 0.17, 0.035, 0.17, STONE_MID, 0, 0.012);
      box(s, 0.135, 0.1, 0.135, STONE_LIGHT, 0, 0.047);
      tag(box(s, 0.155, 0.02, 0.155, STONE_MID, 0, 0.147), { snow: 0.8 });
      for (let k = 0; k < 4; k++) gilt(cbox(group3(s, 0, 0, 0, (k * PI) / 2), 0.04, 0.04, 0.006, GOLD, 0, 0.097, 0.069)).rotation.z = PI / 4;
      cyl(s, 0.036, 0.042, 0.39, BARK[0], 0, 0.165, 0, 8);
      for (let k = 0; k < 4; k++) cyl(s, 0.043, 0.044, 0.028, k % 2 ? CREAM : RED, 0, 0.25 + k * 0.064, 0, 8);
      gilt(cyl(s, 0.052, 0.044, 0.024, GOLD, 0, 0.535, 0, 8));
      // Klykan: två snidade skänklar kring svängeln, med en bult emellan
      for (const q of [-1, 1]) {
        strut(s, q * 0.024, 0.55, 0, q * 0.052, 0.73, 0, 0.032, BARK[0]);
        gilt(ball(s, 0.024, GOLD, q * 0.054, 0.75, 0));
      }
      strut(s, -0.07, 0.65, 0, 0.07, 0.65, 0, 0.016, IRON);
    }
    // Svängeln från motvikten bak i hörnet till spetsen rakt över karet
    const at = t => [-0.45 * (1 - t), 0.44 + 0.55 * t, -0.45 * (1 - t)];
    strut(g, ...at(0.02), ...at(0.5), 0.044, BARK[1]);
    strut(g, ...at(0.45), ...at(1), 0.032, BARK[1]);
    for (let k = 0; k < 5; k++) strut(g, ...at(0.5 + k * 0.095), ...at(0.535 + k * 0.095), 0.039, k % 2 ? CREAM : RED);
    gilt(strut(g, ...at(0.2), ...at(0.24), 0.054, GOLD));
    // Motvikten: ett klot av huggen sten i järnband
    tag(ball(g, 0.062, STONE_LIGHT, -0.428, 0.415, -0.428, 1), { snow: 0.8 });
    const band = mesh(g, geo('wellband', () => new THREE.TorusGeometry(0.061, 0.008, 4, 10)), IRON, -0.428, 0.415, -0.428);
    band.rotation.y = PI / 4;
    // Förgylld tupp på spetsen
    {
      const c = group3(g, 0.004, 0.99, 0.004, -PI / 4);
      gilt(cyl(c, 0.006, 0.008, 0.045, GOLD, 0, 0, 0, 5));
      gilt(ball(c, 0.026, GOLD, 0, 0.062, 0)).scale.set(1.25, 0.85, 0.6);
      gilt(strut(c, 0.018, 0.066, 0, 0.034, 0.1, 0, 0.018, GOLD));
      gilt(strut(c, -0.02, 0.064, 0, -0.05, 0.108, 0, 0.02, GOLD));
      tag(box(c, 0.02, 0.014, 0.007, RED, 0.034, 0.106), { snow: 0 });
      gilt(cone(c, 0.007, 0.02, GOLD, 0.052, 0.09, 0, 4)).rotation.z = -PI / 2;
    }
    // Kedjan och ämbaret med förgyllda band
    for (let k = 0; k < 11; k++) box(g, k % 2 ? 0.006 : 0.017, 0.052, k % 2 ? 0.017 : 0.006, IRON, 0, 0.4 + k * 0.0525);
    bucket(g, 0, 0.29, 0, 1.05);
    gilt(cyl(g, 0.0465, 0.0455, 0.01, GOLD, 0, 0.3, 0, 8));
    // Ho av huggen sten med blomrankor i relief
    const h = group3(g, 0, 0.012, 0.405);
    for (const x of [-0.13, 0.13]) box(h, 0.05, 0.022, 0.11, STONE_DARK, x);
    box(h, 0.36, 0.025, 0.115, STONE_MID, 0, 0.022);
    for (const q of [-1, 1]) {
      tag(box(h, 0.38, 0.062, 0.022, STONE_LIGHT, 0, 0.034, q * 0.052), { snow: 0.6 });
      tag(box(h, 0.024, 0.062, 0.1, STONE_LIGHT, q * 0.178, 0.034), { snow: 0.6 });
    }
    box(h, 0.34, 0.008, 0.086, WATER, 0, 0.078);
    for (let i = 0; i < 5; i++) gilt(cbox(h, 0.024, 0.024, 0.006, i % 2 ? GOLD : '#d9a93a', -0.13 + i * 0.065, 0.066, 0.064)).rotation.z = PI / 4;
    // Blomsterurnor i framhörnen
    const flowers = [[RED, CREAM], ['#e88fb0', '#f6d33a']];
    for (const s of [-1, 1]) {
      const u = group3(g, s * 0.39, 0.018, 0.36);
      lathe(u, [[0.045, 0], [0.028, 0.025], [0.058, 0.075], [0.066, 0.09], [0.05, 0.09]], STONE_LIGHT, 0, 0, 0, 8);
      tag(ball(u, 0.056, LEAF, 0, 0.11, 0), { snow: 0.6 });
      for (let i = 0; i < 8; i++) tag(bloom(u, 0.022, flowers[s > 0 ? 1 : 0][i % 2], sin(i * 0.785) * 0.046, 0.125 + (i % 2) * 0.022, cos(i * 0.785) * 0.046), { snow: 0.3 });
    }
    // Rosor som klättrar på sockeln och stolpen, och en klippt buske i det fria hörnet
    for (let i = 0; i < 7; i++) {
      const a = i * 2.2,
        y = 0.05 + i * 0.055,
        r = i < 2 ? 0.1 : 0.04;
      tag(ball(g, 0.036 - i * 0.002, tone(LEAF, (i % 3) * 0.03 - 0.03), P + sin(a) * r, y, P + cos(a) * r), { snow: 0.6 });
      tag(bloom(g, 0.021, i % 3 === 1 ? CREAM : '#d8436a', P + sin(a) * (r + 0.02), y + 0.016, P + cos(a) * (r + 0.02)), { snow: 0.3 });
    }
    {
      const b = group3(g, 0.39, 0.018, -0.38);
      box(b, 0.11, 0.05, 0.11, STONE_LIGHT);
      cyl(b, 0.012, 0.012, 0.07, WOOD, 0, 0.05, 0, 5);
      tag(ball(b, 0.068, LEAF, 0, 0.16, 0, 1), { snow: 0.7 });
      tag(ball(b, 0.038, tone(LEAF, 0.05), 0, 0.245, 0), { snow: 0.7 });
    }
    // Två änder som letar efter spill
    for (const [x, z, r, c] of [
      [0.37, -0.08, 2.2, '#f6f1e2'],
      [0.4, 0.08, -0.6, '#a8713d']
    ]) {
      const d = group3(g, x, 0.02, z, r);
      ball(d, 0.03, c, 0, 0.028, 0).scale.set(1.35, 0.85, 0.9);
      cone(d, 0.014, 0.035, c, -0.042, 0.026, 0, 4).rotation.z = 0.9;
      box(d, 0.014, 0.034, 0.014, c, 0.034, 0.034);
      ball(d, 0.016, c === '#a8713d' ? '#2e7d4f' : c, 0.036, 0.072, 0);
      box(d, 0.02, 0.007, 0.013, '#f0a030', 0.056, 0.066);
    }
  };

  /* ---------- Park (1×1) ----------
     Medeltida lustgård: flätstaket, rosenbåge, örtsängar och en källa. Mitt i står en lind med gräsbänk, eller en majstång. */
  const wattle = (g, x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1),
      n = Math.max(2, Math.round(len / 0.13)),
      f = group3(g, (x1 + x2) / 2, 0.014, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1));
    for (let i = 0; i <= n; i++) tag(box(f, 0.02, 0.125 + (i % 2) * 0.012, 0.02, BARK[2], -len / 2 + (len * i) / n), { snow: 0.7 });
    // Varje vidja går växelvis framför och bakom störarna
    for (let k = 0; k < 5; k++) {
      const row = y => Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(-len / 2 + (len * i) / n, y, ((i + k) % 2 ? 1 : -1) * 0.016));
      surf(f, [row(0.004 + k * 0.021), row(0.024 + k * 0.021)], tone(WICKER, ((k * 2) % 3 - 1) * 0.045), { double: true, snow: 0.3 });
    }
  };
  const herbBed = (g, x, z, w, d, kinds) => {
    const b = group3(g, x, 0.014, z);
    box(b, w - 0.02, 0.034, d - 0.02, EARTH);
    for (const s of [-1, 1]) {
      box(b, w, 0.042, 0.016, WOOD_LIGHT, 0, 0, (s * d) / 2);
      box(b, 0.016, 0.042, d, BARK[1], (s * w) / 2, 0, 0);
    }
    const rows = kinds.length;
    kinds.forEach(([leaf, flower, tall], r) => {
      for (let i = 0; i < 4; i++) {
        const px = (i - 1.5) * (w / 4.5) + (r % 2) * 0.012,
          pz = ((r + 0.5) / rows - 0.5) * (d - 0.03);
        tag(cone(b, 0.024, tall, leaf, px, 0.03, pz, 5), { snow: 0.6 });
        tag(bloom(b, 0.019, flower, px, 0.03 + tall, pz), { snow: 0.4 });
      }
    });
  };
  MODELS.park = (g, anim, mask, v = 0) => {
    const gravel = '#dccd9f',
      Z = -0.06,
      E = 0.47;
    box(g, 1, 0.014, 1, '#74b341');
    box(g, 0.17, 0.006, 0.5, gravel, 0, 0.014, 0.25);
    cyl(g, 0.31, 0.31, 0.006, gravel, 0, 0.014, Z, 14);
    for (let i = 0; i < 9; i++) box(g, 0.026, 0.005, 0.02, i % 2 ? '#c4b382' : '#efe3bd', ((i * 5) % 7 - 3) * 0.02, 0.019, 0.16 + i * 0.036);
    // Flätstaket runt om, öppet under rosenbågen
    wattle(g, -E, -E, E, -E);
    wattle(g, -E, -E, -E, E);
    wattle(g, E, -E, E, E);
    for (const s of [-1, 1]) wattle(g, s * E, E, s * 0.13, E);
    // Rosenbågen
    const arc = i => [cos((i / 6) * PI) * 0.125, 0.25 + sin((i / 6) * PI) * 0.12];
    for (const z of [0.42, 0.48]) {
      for (const s of [-1, 1]) box(g, 0.02, 0.24, 0.02, WOOD_LIGHT, s * 0.125, 0.014, z);
      for (let i = 0; i < 6; i++) strut(g, ...arc(i), z, ...arc(i + 1), z, 0.018, WOOD_LIGHT);
    }
    const bower = [[-0.13, 0.07], [-0.125, 0.16], ...[6, 5, 4, 3, 2, 1, 0].map(arc), [0.125, 0.16], [0.13, 0.07]];
    bower.forEach(([x, y], i) => {
      tag(ball(g, 0.038 + (i % 3) * 0.004, tone(LEAF, ((i % 3) - 1) * 0.03), x, y, 0.45), { snow: 0.7 });
      tag(bloom(g, 0.021, i % 3 === 1 ? '#fbeef0' : '#d8436a', x * 1.08 + (i % 2 ? 0.02 : -0.016), y + 0.022, 0.477), { snow: 0.3 });
      if (i % 2) tag(bloom(g, 0.019, '#e8708f', x * 1.05, y + 0.038, 0.44), { snow: 0.3 });
    });
    // Örtsängar längs sidorna
    herbBed(g, -0.31, 0.3, 0.24, 0.24, [['#5f9c46', '#8a63c8', 0.05], ['#3f8a32', '#f6d33a', 0.035], ['#6aa84a', '#e0382c', 0.045]]);
    herbBed(g, 0.31, 0.3, 0.24, 0.24, [['#6aa84a', '#fbf6e8', 0.05], ['#3f8a32', '#e88fb0', 0.035], ['#5f9c46', '#4f7fd0', 0.045]]);
    // Källan: stenkar med vattenpip av trä
    const kx = 0.36,
      kz = -0.35;
    cyl(g, 0.085, 0.095, 0.06, STONE_MID, kx, 0.014, kz, 8);
    for (let i = 0; i < 8; i++) tag(box(g, 0.062, 0.018, 0.032, tone(STONE_LIGHT, -(i % 3) * 0.025), kx + sin((i * PI) / 4) * 0.078, 0.07, kz + cos((i * PI) / 4) * 0.078), { snow: 0.85 }).rotation.y = (i * PI) / 4;
    cyl(g, 0.066, 0.066, 0.006, WATER, kx, 0.072, kz, 8);
    box(g, 0.045, 0.19, 0.045, BARK[0], kx + 0.055, 0.014, kz - 0.055);
    tag(cone(g, 0.042, 0.04, BARK[3], kx + 0.055, 0.204, kz - 0.055, 4), { snow: 0.9 });
    strut(g, kx + 0.05, 0.16, kz - 0.05, kx + 0.005, 0.145, kz - 0.005, 0.02, CUT);
    tag(strut(g, kx + 0.004, 0.145, kz - 0.004, kx, 0.076, kz, 0.009, '#c9ecfa'), { snow: 0 });
    bench(g, -0.37, 0.05, PI / 2);
    bench(g, 0.37, 0.02, -PI / 2);
    if (v === 0) {
      // Linden, med gräsbänk runt stammen
      cyl(g, 0.175, 0.18, 0.06, WICKER, 0, 0.014, Z, 12);
      for (let i = 0; i < 12; i++) box(g, 0.016, 0.072, 0.016, BARK[2], sin((i * PI) / 6) * 0.178, 0.014, Z + cos((i * PI) / 6) * 0.178);
      tag(cyl(g, 0.17, 0.176, 0.022, '#86c04a', 0, 0.07, Z, 12), { snow: 0.9 });
      cyl(g, 0.036, 0.062, 0.36, WOOD, 0, 0.08, Z, 7);
      for (let i = 0; i < 4; i++) strut(g, 0, 0.32, Z, cos(i * 1.6 + 0.4) * 0.14, 0.48, Z + sin(i * 1.6 + 0.4) * 0.14, 0.028, WOOD);
      const crown = (r, x, y, z, c, detail = 0) => tag(ball(g, r, c, x, y, Z + z, detail), { snow: 0.75, sway: 0.025, base: 0.3 });
      crown(0.235, 0, 0.62, 0, '#5a9f37', 1);
      for (let i = 0; i < 7; i++) crown(0.125 + (i % 3) * 0.012, sin(i * 0.898) * 0.185, 0.53 + (i % 2) * 0.05, cos(i * 0.898) * 0.185, tone('#5a9f37', ((i % 3) - 1.2) * 0.03));
      for (let i = 0; i < 5; i++) crown(0.115, sin(i * 1.257 + 0.5) * 0.12, 0.735 + (i % 2) * 0.03, cos(i * 1.257 + 0.5) * 0.12, tone('#6bb040', (i % 2) * 0.03));
      crown(0.1, 0.01, 0.87, 0, '#7cbc49');
      // Lindblommor
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          y = 0.5 + (i / 14) * 0.36,
          r = 0.3 - Math.abs(y - 0.6) * 0.5;
        tag(bloom(g, 0.018, '#e9e08a', sin(a) * r, y, Z + cos(a) * r), { snow: 0.2, sway: 0.025, base: 0.3 });
      }
    } else {
      // Majstången: lövklädd, med tvärslå, två kransar och band. Nedtrampad dansring runt om.
      const M = 1.02;
      cyl(g, 0.1, 0.12, 0.03, STONE_MID, 0, 0.014, Z, 8);
      for (let i = 0; i < 7; i++) ball(g, 0.034, tone(STONE_DARK, (i % 3) * 0.045), sin(i * 0.9) * 0.085, 0.05, Z + cos(i * 0.9) * 0.085);
      cyl(g, 0.014, 0.024, M, WOOD_LIGHT, 0, 0.02, Z, 6);
      const blooms = ['#fbf6e8', '#e0382c', '#f6d33a', '#5b86d6'];
      for (let i = 0; i < 13; i++) {
        const y = 0.14 + i * 0.067;
        tag(ball(g, 0.036, tone(LEAF, ((i % 3) - 1) * 0.035), sin(i * 2) * 0.012, y, Z + cos(i * 2) * 0.012), { snow: 0.6 });
        tag(bloom(g, 0.017, blooms[i % 4], sin(i * 1.7) * 0.034, y + 0.018, Z + Math.abs(cos(i * 1.7)) * 0.034), { snow: 0.2 });
      }
      const bar = 0.78;
      for (let i = -4; i <= 4; i++) {
        if (!i) continue;
        tag(ball(g, 0.031, tone(LEAF, (i % 2) * 0.03), i * 0.05, bar, Z), { snow: 0.6 });
      }
      for (const s of [-1, 1]) strut(g, s * 0.2, bar, Z, 0, 0.95, Z, 0.014, LEAF);
      const wreath = (x, y, r, n, flat) => {
        const ring = tag(mesh(g, geo(`wreath${r}`, () => new THREE.TorusGeometry(r, 0.02, 4, n)), LEAF, x, y, Z), { snow: 0.5 });
        if (flat) ring.rotation.x = PI / 2;
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * PI * 2;
          tag(bloom(g, 0.018, blooms[i % 4], x + sin(a) * r, y + (flat ? 0.014 : cos(a) * r), Z + (flat ? cos(a) * r : (i % 2 ? 1 : -1) * 0.014)), { snow: 0.2 });
        }
      };
      for (const s of [-1, 1]) {
        box(g, 0.006, 0.05, 0.006, HEMP, s * 0.185, bar - 0.06, Z);
        wreath(s * 0.185, bar - 0.125, 0.068, 9, false);
      }
      wreath(0, 0.5, 0.1, 10, true);
      for (let i = 0; i < 4; i++) strut(g, sin((i * PI) / 2) * 0.1, 0.5, Z + cos((i * PI) / 2) * 0.1, 0, 0.62, Z, 0.006, HEMP);
      for (let i = 0; i < 6; i++) tag(strut(g, sin((i * PI) / 3) * 0.1, 0.49, Z + cos((i * PI) / 3) * 0.1, sin((i * PI) / 3) * 0.103, 0.37 + (i % 2) * 0.035, Z + cos((i * PI) / 3) * 0.103, 0.011, ['#e0382c', '#f6f1e2', '#3f6fc0'][i % 3]), { snow: 0 });
      flag(g, 0, M - 0.06, Z, RED, GOLD);
      for (let i = 0; i < 16; i++) box(g, 0.04, 0.004, 0.022, '#b9a878', sin(i * 0.393) * 0.235, 0.02, Z + cos(i * 0.393) * 0.235).rotation.y = i * 0.393;
    }
    bush(g, -0.36, -0.36, 0.06, '#3f8a32');
    for (const [x, z, c] of [
      [-0.27, -0.4, '#fbf6e8'],
      [-0.4, -0.24, '#f6d33a'],
      [0.18, -0.41, '#fbf6e8'],
      [-0.12, -0.41, '#e88fb0'],
      [0.42, -0.16, '#f6d33a'],
      [-0.42, -0.12, '#e88fb0']
    ]) {
      tuft(g, x, z, 0.045);
      tag(bloom(g, 0.015, c, x, 0.062, z), { snow: 0.4 });
    }
    group3(g, 0, 0, 0.47).userData.door = 0.17; // härifrån går stigen till vägen
  };

  /* ---------- Trämur ----------
     Två rader spetsade stockar på en jordvall, med gångbräda mellan. Lika bred som stenmuren, så att den möter torn och port.
     variant (0–2): grästuvor, skottglugg med luckor, eller lutande pålar och stenar att kasta. */
  const stake = (g, x, z, h, r, c, y = 0) => {
    lathe(g, [[r * 1.06, y], [r, h]], c, x, 0, z, 6);
    tag(lathe(g, [[r, h], [0, h + r * 2.1]], tone(CUT, ((h * 1000) % 5) * 0.012 - 0.03), x, 0, z, 6), { snow: 0.6 });
  };
  const ROW = 0.165,
    STEP = 0.1,
    WALK = 0.27;
  const palisade = (g, dx, dy, from, variant) => {
    const len = 0.5 - from,
      mid = from + len / 2,
      rand = seeded(variant * 83 + (dx + 2) * 17 + (dy + 2) * 31);
    const spot = (a, c) => [dx * a + (dy ? c : 0), dy * a + (dx ? c : 0)];
    const slab = (a, c, l, w, h, y, color) => {
      const [x, z] = spot(a, c);
      return box(g, dx ? l : w, h, dy ? l : w, color, x, y, z);
    };
    // Jordvallen i två steg
    tag(slab(mid, 0, len, 0.5, 0.045, 0, '#7f9a48'), { snow: 0.9 });
    slab(mid, 0, len, 0.43, 0.05, 0.03, '#8b6b43');
    // Gångbräda på tvärslåar
    slab(mid, 0, len, 0.26, 0.02, WALK - 0.025, BARK[2]);
    for (let a = STEP / 2; a < 0.5; a += STEP) {
      if (a - STEP / 2 < from - 0.02) continue;
      tag(slab(a, 0, STEP - 0.012, 0.25, 0.016, WALK, tone(WOOD_LIGHT, (rand() - 0.5) * 0.08)), { snow: 0.85 });
    }
    const slot = variant === 1 && from < 0.2;
    for (const s of [-1, 1]) {
      for (let a = STEP / 2; a < 0.5; a += STEP) {
        if (a < from) continue;
        const k = Math.round(a / STEP - 0.5),
          low = slot && k === 2;
        const [x, z] = spot(a, s * (ROW + (rand() - 0.5) * 0.012));
        if (low) lathe(g, [[0.05, 0.03], [0.047, 0.27], [0, 0.275]], BARK[1], x, 0, z, 6);
        else stake(g, x, z, 0.405 + rand() * 0.05, 0.047, tone(BARK[(k * 3 + (s > 0 ? 1 : 0) + variant) % 4], (rand() - 0.5) * 0.03), 0.02);
      }
      // Långslåar med repsurrningar
      slab(mid, s * (ROW + 0.052), len, 0.022, 0.034, 0.16, tone(BARK[3], 0.02));
      slab(mid, s * (ROW - 0.05), len, 0.02, 0.028, 0.35, BARK[2]);
      for (const a of [0.15, 0.35]) if (a > from) slab(a, s * (ROW + 0.054), 0.026, 0.03, 0.05, 0.152, HEMP);
      if (slot) {
        // Uppfälld lucka över gluggen, stöttad mot stockarna
        const [x, z] = spot(0.25, s * (ROW + 0.055));
        const hatch = tag(cbox(g, dx ? 0.13 : 0.09, 0.016, dx ? 0.09 : 0.13, WOOD_LIGHT, x, 0.405, z), { snow: 0.85 });
        hatch.rotation[dx ? 'x' : 'z'] = (dx ? 1 : -1) * s * 0.35;
        for (const e of [-0.05, 0.05]) {
          const [x1, z1] = spot(0.25 + e, s * (ROW + 0.045)),
            [x2, z2] = spot(0.25 + e, s * (ROW + 0.088));
          strut(g, x1, 0.31, z1, x2, 0.392, z2, 0.013, BARK[2]);
        }
      }
      if (variant === 0)
        for (const a of [0.12, 0.37]) {
          if (a < from) continue;
          const [x, z] = spot(a + rand() * 0.06, s * 0.232);
          tag(cone(g, 0.014, 0.06, '#8cc04e', x, 0.035, z, 4), { snow: 0.6 });
          tag(cone(g, 0.011, 0.045, '#79ae42', x + 0.014, 0.035, z + 0.01, 4), { snow: 0.6 });
        }
      if (variant === 2)
        for (const a of [0.1, 0.3]) {
          // Pålar som lutar utåt ur vallen
          if (a < from) continue;
          const [x1, z1] = spot(a, s * 0.2),
            [x2, z2] = spot(a, s * 0.275),
            [x3, z3] = spot(a, s * 0.3);
          strut(g, x1, 0.05, z1, x2, 0.17, z2, 0.032, BARK[0]);
          strut(g, x2, 0.17, z2, x3, 0.21, z3, 0.018, CUT);
        }
    }
    if (variant === 2 && from < 0.2)
      for (const [a, c, r] of [
        [0.16, 0.05, 0.03],
        [0.21, 0.07, 0.026],
        [0.185, 0.06, 0.028]
      ]) {
        const [x, z] = spot(a, c);
        tag(ball(g, r, STONE_MID, x, WALK + (a === 0.185 ? 0.062 : 0.035), z), { snow: 0.8 });
      }
  };
  // Hörn, korsningar och murslut: ett knuttimrat fyrkantigt bröstvärn, högre än muren
  const crib = (g, variant) => {
    const H = 0.44,
      n = 5,
      R = 0.21,
      t = H / n;
    tag(box(g, 0.62, 0.04, 0.62, '#7f9a48'), { snow: 0.9 });
    box(g, 0.56, 0.045, 0.56, '#8b6b43', 0, 0.025);
    box(g, 0.4, H, 0.4, BARK[2]);
    for (let k = 0; k < n; k++)
      for (const s of [-1, 1]) {
        const c = tone(BARK[(k * 3 + (s > 0 ? 1 : 0) + variant) % 4], 0.02);
        // Varannan stock ligger ett halvt skift högre, som i en riktig knut
        const log = (alongX, y) => {
          const l = group3(g, alongX ? 0 : s * R, y, alongX ? s * R : 0, alongX ? PI / 2 : 0);
          disc(l, t * 0.52, 0.56, c, 0, 0, 0, 6);
          for (const e of [-1, 1]) disc(l, t * 0.4, 0.006, CUT, 0, 0, e * 0.281, 6);
        };
        log(true, 0.05 + (k + 0.5) * t);
        if (k < n - 1) log(false, 0.05 + (k + 1) * t);
      }
    for (let i = 0; i < 4; i++) tag(box(g, 0.108, 0.022, 0.46, tone(WOOD_LIGHT, ((i % 3) - 1) * 0.03), (i - 1.5) * 0.115, H + 0.045, 0), { snow: 0.85 });
    // Bröstvärn av korta spetsade pålar, högst i hörnen
    for (let s = 0; s < 4; s++) {
      const p = group3(g, 0, H + 0.03, 0, (s * PI) / 2);
      stake(p, -0.215, 0.215, 0.17, 0.042, BARK[(s + variant) % 4]);
      for (let i = 0; i < 3; i++) stake(p, (i - 1) * 0.105, 0.225, 0.085 + ((i + s) % 2) * 0.012, 0.038, BARK[(i + s * 2) % 4]);
      box(p, 0.42, 0.022, 0.018, BARK[2], 0, 0.055, 0.262);
    }
    // Tunna och spjut till vakten
    barrel(g, 0.09, 0.08, H + 0.065, 0.95);
    for (const x of [-0.02, 0.03]) strut(g, x - 0.05, H + 0.07, -0.06, x - 0.07, H + 0.3, -0.13, 0.01, CUT);
    for (const x of [-0.02, 0.03]) strut(g, x - 0.07, H + 0.3, -0.13, x - 0.074, H + 0.345, -0.144, 0.016, IRON);
  };
  MODELS.woodwall = (g, anim, mask, variant = 0) => {
    // Utan grannar står muren rakt, annars sträcker den sig mot dem
    const m = mask || 3,
      straight = m === 3 || m === 12;
    if (!straight) crib(g, variant);
    SIDES.forEach(([dx, dy], i) => {
      if (m & (1 << i)) palisade(g, dx, dy, straight ? 0 : 0.27, variant);
    });
  };

  Object.assign(HEIGHT, { well: 1.15, park: 1.0, woodwall: 0.65 });
  Object.assign(VARIANTS, { park: 2, woodwall: 3 });
  for (const type of ['well', 'park']) BUILD_LOOK[type] = { ownGround: true };
}
