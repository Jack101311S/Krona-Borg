'use strict';
// 3D: lager och verkstäder (skogshuggare, bygghytta, rökbod, materiallager och matlager). Var och en har egen siluett, takfärg och
// kännetecken, så att de går att hitta bland bostadshusen. Måtten är i rutor och modellerna ritar sin egen mark (ownGround).
Object.assign(CRANE_DROP, { lodge: [0.28, 0.09], bigwarehouse: [0.42, 0.18] });
{
  const DRIFT = '#a59c90',
    GREYWOOD = '#8d8174',
    CANVAS = '#f1ead9',
    FLAGBLUE = '#4f78b8',
    LOGD = '#6a4e3b',
    SOOTY = '#4b4540',
    BARNWOOD = '#7a5233',
    BARNROOF = '#8c5236',
    PINELOG = '#c08a4e',
    MOSS = '#5f7a3a',
    PALE = '#f0cd8c';
  const { plot, tileRows, lamp, TIMBER, YARD, DARK } = TOWN_KIT;
  const yard = (g, w, d, c = YARD) => {
    plot(g, w, d);
    box(g, w - 0.05, 0.014, d - 0.05, c);
    for (let i = 0; i < w * 7; i++)
      box(g, 0.07, 0.006, 0.05, i % 3 ? '#c9bfa6' : '#a59a82', -w / 2 + 0.07 + i * 0.138, 0.015, d / 2 - 0.06 - ((i * 5) % 3) * 0.04).rotation.y = ((i % 5) - 2) * 0.2;
  };
  // Pulpettak av breda bräder, högst längst bak
  const pent = (g, x, w, back, front, yb, yf, c, n = Math.round(w / 0.11)) => {
    const L = Math.hypot(yb - yf, front - back),
      a = Math.atan2(yb - yf, front - back);
    for (let i = 0; i < n; i++)
      tag(cbox(g, w / n - 0.006, 0.03, L, tone(c, (((i * 7) % 3) - 1) * 0.03), x - w / 2 + ((i + 0.5) * w) / n, (yb + yf) / 2, (back + front) / 2), {
        snow: 0.92
      }).rotation.x = a;
    for (const k of [0.3, 0.75])
      tag(cbox(g, w + 0.01, 0.018, 0.03, tone(c, -0.1), x, yb + (yf - yb) * k + 0.022, back + (front - back) * k), { snow: 0.9 }).rotation.x = a;
  };
  const posts = (g, xs, z, h) => {
    for (const x of xs) box(g, 0.045, h, 0.045, TIMBER, x, 0, z);
  };
  const ashlar = (g, x, y, z, i = 0, ry = 0, s = 1) => {
    tag(box(g, 0.13 * s, 0.095 * s, 0.115 * s, [STONE_LIGHT, STONE, STONE_MID][i % 3], x, y, z), { snow: 0.6 }).rotation.y = ry;
  };
  // Trave huggen sten
  const pyramid = (g, x, z, n) => {
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n - k; i++)
        for (let j = 0; j < n - k; j++)
          if (!k || i === 0 || j === 0 || i === n - k - 1 || j === n - k - 1 || k === n - 1)
            ashlar(g, x + (i - (n - k - 1) / 2) * 0.138, 0.012 + k * 0.098, z + (j - (n - k - 1) / 2) * 0.122, i + j + k, (((i * 3 + j + k) % 3) - 1) * 0.05);
  };
  // Timmertrave av runda stockar med ljusa ändar, längs z
  const logs = (g, x, z, len, rows, r = 0.055, ry = 0) => {
    const p = group3(g, x, 0, z, ry);
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < rows - k; i++) {
        const X = (i - (rows - k - 1) / 2) * r * 2.05,
          Y = 0.012 + r + k * r * 1.75;
        const s = len - ((i + k) % 2) * 0.03;
        const a = cyl(p, r, r, s, i % 2 ? '#8a5a2b' : '#7b4e25', X, Y, -s / 2, 8);
        a.rotation.x = Math.PI / 2;
        a.position.set(X, Y, 0);
        const b = cyl(p, r * 0.8, r * 0.8, s + 0.008, PALE, X, Y, 0, 8);
        b.rotation.x = Math.PI / 2;
        b.position.set(X, Y, 0);
      }
  };
  // Plank på hög
  const planksUp = (g, x, z, w, d, n, c1 = PALE, c2 = '#d9a862') => {
    for (let i = 0; i < n; i++) box(g, w - (i % 2) * 0.014, 0.028, d, i % 2 ? c1 : c2, x, 0.012 + i * 0.034, z);
  };
  // Brädvägg med springor, längs x
  const slats = (g, x1, x2, y, h, z, c, n = Math.round((x2 - x1) / 0.055)) => {
    const s = (x2 - x1) / n;
    for (let i = 0; i < n; i++) box(g, s - 0.007, h - ((i * 5) % 3) * 0.008, 0.022, tone(c, (((i * 7) % 4) - 1.5) * 0.02), x1 + s * (i + 0.5), y, z);
  };
  Object.assign(TOWN_KIT, { yard, slats });
  const chips = (g, x, z, n, c, r = 0.12) => {
    for (let i = 0; i < n; i++)
      box(g, 0.022, 0.008, 0.014, c, x + Math.cos(i * 2.4) * r * (((i % 4) + 1) / 4), 0.014, z + Math.sin(i * 2.4) * r * 0.6 * (((i % 4) + 1) / 4)).rotation.y = i;
  };
  const brace = (g, x, y, z, s, c = TIMBER) => strut(g, x, y - 0.09, z, x + s * 0.085, y, z, 0.024, c);
  const strop = (g, x, y, z, s = 1) => {
    for (const q of [-1, 1]) strut(g, x + q * 0.06 * s, y, z, x, y + 0.075 * s, z, 0.009, '#3b2a17');
  };
  // Timmervägg runt om, med knutar i hörnen
  const logHouse = (g, x, z, w, d, h, rows, c = LOGD) => {
    box(g, w + 0.03, 0.05, d + 0.03, STONE_DARK, x, 0, z);
    for (const s of [-1, 1]) {
      logWall(g, w, h, 0.045, 0.04, x, z + s * (d / 2 - 0.022), c, rows);
      logWall(g, 0.045, h, d, 0.04, x + s * (w / 2 - 0.022), z, c, rows);
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let i = 0; i < rows; i++) {
          const y = 0.04 + ((i + 0.5) * h) / rows;
          box(g, i % 2 ? 0.05 : 0.1, h / rows - 0.01, i % 2 ? 0.1 : 0.05, tone(c, -0.03), x + a * (w / 2 - 0.02), y - h / rows / 2, z + b * (d / 2 - 0.02));
        }
  };
  // Lada: spåntak på två takfall med nocken längs z, och en öppen gavel
  const gableWall = (g, w, h, c, x, y, z) => gablet(g, w, h, 0.04, c, y, x, z);
  const rafters = (g, x, half, z, low, top, tie, eave) => {
    for (const s of [-1, 1]) {
      box(g, 0.06, eave, 0.06, TIMBER, x + s * half, 0, z);
      strut(g, x + s * half, eave, z, x, top, z, 0.06, TIMBER);
    }
    const w = half * (1 - (tie - eave) / (top - eave));
    box(g, w * 2, 0.05, 0.05, TIMBER, x, tie, z);
  };
  const barnRoof = (g, x, half, back, front, low, top, rows, cols) => {
    const a = Math.atan2(top - low, half),
      L = Math.hypot(top - low, half),
      D = front - back;
    for (const s of [-1, 1]) {
      tag(cbox(g, L, 0.03, D - 0.02, tone(BARNROOF, -0.12), x + (s * half) / 2, (top + low) / 2 - 0.004, (back + front) / 2), { snow: 0.9 }).rotation.z = -s * a;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const k = (r + 0.5) / rows,
            q = ((r * 7 + c * 13) % 5) - 2;
          tag(
            cbox(
              g,
              (L / rows) * 1.3,
              0.02,
              D / cols - 0.005,
              tone(BARNROOF, q * 0.014 - (s < 0 ? 0.02 : 0)),
              x + s * half * k,
              top - (top - low) * k + 0.02 + (q % 2) * 0.002,
              back + ((c + 0.5) * D) / cols
            ),
            { snow: 0.92 }
          ).rotation.z = -s * (a - 0.06);
        }
      strut(g, x + s * (half + 0.0), low + 0.005, front + 0.005, x, top + 0.02, front + 0.005, 0.034, TIMBER);
    }
    box(g, 0.09, 0.05, D + 0.03, tone(BARNROOF, -0.1), x, top + 0.005, (back + front) / 2);
  };
  // Den öppna gavelns stomme på stenar, med tvärbjälke och knän
  const openGable = (g, x, half, z, top, tie, eave) => {
    rafters(g, x, half, z, 0, top, tie, eave);
    for (const s of [-1, 1]) {
      box(g, 0.085, 0.035, 0.085, STONE_MID, x + s * half, 0, z);
      strut(g, x + s * half * 0.98, eave - 0.08, z, x + s * half * 0.72, eave + (top - eave) * 0.27, z, 0.03, TIMBER);
    }
    box(g, 0.04, top - tie - 0.04, 0.045, TIMBER, x, tie, z);
  };
  // Maten: kärvar, säckar, tunna med ostar och hängande skinkor
  const food = (g, x, y, z, k) => {
    const p = group3(g, x, y, z);
    p.scale.setScalar(k);
    const sheaf = (X, Y, Z) => {
      cyl(p, 0.036, 0.06, 0.085, '#dcae3a', X, Y, Z, 8);
      cyl(p, 0.044, 0.044, 0.016, '#a8622e', X, Y + 0.078, Z, 8);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        strut(
          p,
          X + Math.cos(a) * 0.022,
          Y + 0.085,
          Z + Math.sin(a) * 0.022,
          X + Math.cos(a) * 0.062,
          Y + 0.185,
          Z + Math.sin(a) * 0.05,
          0.03,
          i % 2 ? '#f3cc55' : '#e8b93c'
        );
      }
    };
    for (const [X, Y, Z] of [
      [-0.3, 0, 0.03],
      [-0.17, 0, 0.05],
      [-0.235, 0.15, 0.02],
      [-0.24, 0, -0.1]
    ])
      sheaf(X, Y, Z);
    const sack = (X, Y, Z, c) => {
      lathe(
        p,
        [
          [0, 0],
          [0.055, 0],
          [0.072, 0.04],
          [0.062, 0.09],
          [0.022, 0.12],
          [0, 0.122]
        ],
        c,
        X,
        Y,
        Z,
        9
      );
      cyl(p, 0.034, 0.02, 0.03, c, X, Y + 0.114, Z, 7);
      cyl(p, 0.025, 0.025, 0.01, '#7a4a24', X, Y + 0.112, Z, 7);
    };
    for (const [X, Y, Z, c] of [
      [0.14, 0, 0.05, '#efe2bd'],
      [0.28, 0, 0.04, '#e0cc98'],
      [0.21, 0.105, 0.03, '#efe2bd'],
      [0.21, 0, -0.08, '#e0cc98']
    ])
      sack(X, Y, Z, c);
    barrel(p, -0.02, 0.08, 0, 1.35);
    for (const [X, Y] of [
      [-0.03, 0.142],
      [-0.022, 0.17]
    ])
      cyl(p, 0.042, 0.042, 0.026, '#f0c95a', X, Y, 0.08, 10);
    for (const X of [-0.13, -0.05, 0.03, 0.11]) hangHam(p, X, 0.435, 0.11, 1.25, X > 0 ? '#a4483a' : '#b0533f');
    box(p, 0.36, 0.016, 0.016, TIMBER, 0, 0.43, 0.11);
  };

  // Brädgård: skjul med snedtak längst bak och travar av timmer, plank och huggen sten
  MODELS.warehouse = g => {
    yard(g, 1, 1);
    slats(g, -0.455, 0.455, 0.01, 0.44, -0.45, GREYWOOD);
    for (const s of [-1, 1]) {
      const p = group3(g, s * 0.445, 0, -0.265, Math.PI / 2);
      slats(p, -0.18, 0.18, 0.01, 0.36, 0, GREYWOOD);
    }
    posts(g, [-0.44, 0, 0.44], -0.06, 0.36);
    for (const x of [-0.44, 0, 0.44]) box(g, 0.075, 0.03, 0.075, STONE_MID, x, 0, -0.06);
    box(g, 0.94, 0.04, 0.05, TIMBER, 0, 0.34, -0.06);
    for (const [x, s] of [
      [-0.44, 1],
      [0, -1],
      [0, 1],
      [0.44, -1]
    ])
      brace(g, x, 0.345, -0.055, s);
    pent(g, 0, 0.97, -0.49, 0.0, 0.56, 0.38, DRIFT);
    for (const x of [-0.36, 0.05, 0.3]) tag(box(g, 0.09, 0.035, 0.07, STONE_MID, x, 0.47, -0.23), { snow: 0.9 });
    // Hyllorna i skjulet
    planksUp(g, -0.22, -0.24, 0.36, 0.2, 8);
    for (let i = 0; i < 3; i++) ashlar(g, 0.12 + i * 0.14, 0.012, -0.24, i);
    ashlar(g, 0.19, 0.11, -0.24, 1);
    ashlar(g, 0.33, 0.11, -0.24, 2);
    // Travarna mot gatan, med störar som håller timret
    logs(g, -0.3, 0.22, 0.42, 3, 0.058);
    for (const x of [-0.485, -0.112]) for (const z of [0.1, 0.34]) box(g, 0.024, 0.25, 0.024, TIMBER, x, 0, z);
    for (const z of [0.06, 0.34]) box(g, 0.17, 0.022, 0.03, TIMBER, 0.015, 0.008, z);
    for (let i = 0; i < 9; i++) {
      box(g, 0.165, 0.024, 0.4 - (i % 3) * 0.012, i % 2 ? PALE : '#d9a862', 0.015 + ((i % 3) - 1) * 0.004, 0.03 + i * 0.032, 0.2);
      if (i % 3 === 2) for (const z of [0.08, 0.32]) box(g, 0.17, 0.008, 0.02, TIMBER, 0.015, 0.054 + i * 0.032, z);
    }
    pyramid(g, 0.285, 0.22, 3);
    strut(g, 0.46, 0.0, 0.42, 0.36, 0.3, 0.3, 0.018, WOOD_LIGHT);
    const h = group3(g, 0.0, 0.33, 0.0);
    box(h, 0.012, 0.05, 0.012, IRON, 0, -0.04, 0);
    lamp(g, 0, 0.22, -0.04);
    group3(g, 0.12, 0, 0.47).userData.door = 0.18; // härifrån går stigen till vägen
  };

  // Stor brädgård: skjul i vinkel runt en hög kran, med höga travar mot gatan
  MODELS.bigwarehouse = g => {
    yard(g, 2, 2);
    slats(g, -0.95, 0.95, 0.01, 0.55, -0.94, GREYWOOD);
    {
      const p = group3(g, 0.94, 0, -0.7, Math.PI / 2);
      slats(p, -0.24, 0.24, 0.01, 0.44, 0, GREYWOOD, 8);
    }
    posts(g, [-0.3, 0.1, 0.52, 0.93], -0.46, 0.42);
    for (const x of [-0.3, 0.1, 0.52, 0.93]) box(g, 0.08, 0.03, 0.08, STONE_MID, x, 0, -0.46);
    box(g, 1.3, 0.05, 0.055, TIMBER, 0.31, 0.4, -0.46);
    for (const [x, s] of [
      [-0.3, 1],
      [0.1, -1],
      [0.1, 1],
      [0.52, -1],
      [0.52, 1],
      [0.93, -1]
    ])
      brace(g, x, 0.405, -0.455, s);
    pent(g, 0, 1.97, -0.985, -0.4, 0.68, 0.44, DRIFT);
    const L = group3(g, -0.7, 0, 0.1, Math.PI / 2);
    slats(L, -0.68, 0.68, 0.01, 0.55, -0.24, GREYWOOD);
    for (const x of [-0.62, -0.2, 0.22, 0.64]) {
      box(L, 0.05, 0.42, 0.05, TIMBER, x, 0, 0.22);
      box(L, 0.08, 0.03, 0.08, STONE_MID, x, 0, 0.22);
    }
    for (const [x, s] of [
      [-0.62, 1],
      [-0.2, -1],
      [-0.2, 1],
      [0.22, -1],
      [0.22, 1],
      [0.64, -1]
    ])
      brace(L, x, 0.405, 0.225, s);
    box(L, 1.34, 0.05, 0.055, TIMBER, 0, 0.4, 0.22);
    pent(L, -0.02, 1.42, -0.28, 0.28, 0.68, 0.44, DRIFT);
    for (const a of [-0.05, 0.28]) planksUp(g, a, -0.7, 0.28, 0.3, 9);
    for (const [a, i] of [
      [0.58, 0],
      [0.72, 1],
      [0.86, 2]
    ]) {
      ashlar(g, a - 0.02, 0.012, -0.68, i);
      ashlar(g, a - 0.02, 0.11, -0.68, i + 1);
    }
    for (const z of [0.5, 0.15, -0.2]) planksUp(g, -0.72, z, 0.28, 0.26, z > 0.4 ? 9 : 6);
    for (const x of [-0.6, -0.3, 0.1, 0.5, 0.8]) tag(box(g, 0.1, 0.035, 0.08, STONE_MID, x, 0.6, -0.76), { snow: 0.9 });
    logs(g, -0.1, 0.6, 0.62, 4, 0.062);
    for (const x of [-0.38, 0.18]) for (const z of [0.4, 0.8]) box(g, 0.028, 0.32, 0.028, TIMBER, x, 0, z);
    pyramid(g, 0.68, 0.62, 4);
    planksUp(g, 0.74, 0.08, 0.3, 0.36, 10);
    for (const z of [-0.05, 0.2]) box(g, 0.31, 0.008, 0.02, TIMBER, 0.74, 0.35, z);
    // Kranen: huggen sockel, stolpe med strävor, bom med motvikt, vinsch och block i rep
    const k = 0.24,
      z = -0.02;
    box(g, 0.3, 0.05, 0.3, STONE_DARK, k, 0.01, z);
    box(g, 0.24, 0.05, 0.24, STONE_MID, k, 0.06, z);
    box(g, 0.085, 1.26, 0.085, TIMBER, k, 0.09, z);
    for (const y of [0.35, 0.75, 1.1]) box(g, 0.098, 0.022, 0.098, IRON, k, y, z);
    for (const s of [-1, 1]) {
      strut(g, k + s * 0.13, 0.1, z, k, 0.6, z, 0.036, TIMBER);
      strut(g, k, 0.1, z + s * 0.13, k, 0.6, z, 0.036, TIMBER);
    }
    const T = [k + 0.4, 1.42, z + 0.44];
    strut(g, k - 0.18, 1.26, z - 0.2, k + 0.42, 1.42, z + 0.46, 0.06, TIMBER);
    strut(g, k, 0.95, z, k + 0.25, 1.36, z + 0.27, 0.038, TIMBER);
    box(g, 0.12, 0.1, 0.12, STONE_DARK, k - 0.17, 1.14, z - 0.19);
    for (const s of [-1, 1]) box(g, 0.012, 0.13, 0.012, IRON, k - 0.17 + s * 0.05, 1.14, z - 0.19);
    const w = disc(g, 0.05, 0.16, WOOD_LIGHT, k, 0.42, z + 0.09, 8);
    for (const s of [-1, 1])
      for (const a of [0, 1.57])
        strut(
          g,
          k + Math.cos(a) * 0.1,
          0.42 + Math.sin(a) * 0.1,
          z + 0.09 + s * 0.085,
          k - Math.cos(a) * 0.1,
          0.42 - Math.sin(a) * 0.1,
          z + 0.09 + s * 0.085,
          0.014,
          WOOD
        );
    strut(g, k, 0.45, z + 0.09, k + 0.02, 1.3, z + 0.1, 0.009, '#3b2a17');
    disc(g, 0.04, 0.05, IRON, T[0], T[1] - 0.02, T[2], 8).rotation.y = 0.7;
    const line = mover(g, 'rope', T[0], T[1] - 0.03, T[2]);
    box(line, 0.012, 1, 0.012, '#3b2a17', 0, -1);
    line.scale.y = CRANE_DROP.bigwarehouse[0];
    const load = mover(g, 'load', T[0], T[1] - 0.25, T[2]);
    strop(load, 0, -0.075, 0);
    ashlar(load, 0, -0.19, 0, 0, 0.2, 1.2);
    cart(g, 0.36, 0.9, 1.5, '#b0b4b5');
    barrel(g, -0.44, 0.9, 0.012, 1.2);
    barrel(g, -0.36, 0.92, 0.012, 1.05);
    group3(g, 0.29, 0, 0.96).userData.door = 0.22; // härifrån går stigen till vägen
  };

  // Matlager: låg bred lada med spåntak nästan ned till marken och öppen gavel där maten syns
  MODELS.granary = g => {
    plot(g, 1, 1);
    box(g, 0.88, 0.02, 0.8, '#b08a55', 0, 0, -0.03);
    for (const q of [-1, 1]) box(g, 0.09, 0.04, 0.8, STONE_MID, q * 0.4, 0, -0.04);
    barnRoof(g, 0, 0.465, -0.44, 0.34, 0.22, 0.82, 7, 6);
    for (const q of [-1, 1]) {
      const w = group3(g, q * 0.4, 0, -0.05, Math.PI / 2);
      slats(w, -0.37, 0.37, 0.03, 0.21, 0, BARNWOOD, 11);
    }
    gableWall(g, 0.8, 0.5, '#4a2e1a', 0, 0.24, 0.0);
    box(g, 0.8, 0.25, 0.04, '#4a2e1a', 0, 0, 0.0);
    gableWall(g, 0.8, 0.5, BARNWOOD, 0, 0.24, -0.4);
    {
      const w = group3(g, 0, 0, -0.42);
      slats(w, -0.39, 0.39, 0.03, 0.23, 0, BARNWOOD, 13);
      for (let i = -4; i < 5; i++) box(w, 0.012, 0.46 - Math.abs(i) * 0.1, 0.012, tone(BARNWOOD, -0.1), i * 0.085, 0.25, -0.002);
    }
    openGable(g, 0, 0.4, 0.31, 0.76, 0.5, 0.24);
    food(g, 0, 0.02, 0.19, 1.1);
    barrel(g, -0.44, 0.42, 0.012, 0.95);
    group3(g, 0, 0, 0.42).userData.door = 0.24; // härifrån går stigen till vägen
  };

  // Stort matlager: lång lada med spåntak och en hög öppen portal mitt på långsidan
  MODELS.biggranary = g => {
    plot(g, 2, 2);
    box(g, 1.9, 0.02, 1.5, '#b08a55', 0, 0, 0);
    const L = group3(g, 0, 0, -0.22, Math.PI / 2);
    barnRoof(L, 0, 0.62, -0.93, 0.93, 0.26, 1.0, 9, 13);
    for (const q of [-0.84, 0.84]) {
      gableWall(L, 1.06, 0.66, BARNWOOD, 0, 0.28, q);
      box(L, 1.06, 0.3, 0.04, BARNWOOD, 0, 0, q);
      const w = group3(L, 0, 0, q + Math.sign(q) * 0.02);
      slats(w, -0.53, 0.53, 0.04, 0.27, 0, BARNWOOD, 18);
      for (let i = -5; i < 6; i++) box(w, 0.014, 0.62 - Math.abs(i) * 0.1, 0.014, tone(BARNWOOD, -0.1), i * 0.088, 0.3, 0);
      box(w, 1.06, 0.035, 0.03, TIMBER, 0, 0.29, 0);
    }
    for (const q of [-1, 1]) {
      const w = group3(L, q * 0.52, 0, 0, Math.PI / 2);
      slats(w, -0.84, 0.84, 0.04, 0.26, 0, BARNWOOD, 26);
      box(L, 0.1, 0.045, 1.7, STONE_MID, q * 0.52, 0, 0);
      for (const z of [-0.84, -0.56, 0.56, 0.84]) box(L, 0.05, 0.3, 0.05, TIMBER, q * 0.54, 0, z);
    }
    barnRoof(g, 0, 0.62, -0.2, 0.8, 0.26, 0.98, 8, 7);
    for (const q of [-1, 1]) {
      const w = group3(g, q * 0.52, 0, 0.54, Math.PI / 2);
      slats(w, -0.22, 0.22, 0.02, 0.28, 0, BARNWOOD, 7);
    }
    gableWall(g, 1.04, 0.64, '#4a2e1a', 0, 0.28, 0.36);
    box(g, 1.04, 0.3, 0.04, '#4a2e1a', 0, 0, 0.36);
    openGable(g, 0, 0.52, 0.77, 0.92, 0.6, 0.29);
    food(g, 0.02, 0.02, 0.6, 1.25);
    cart(g, -0.76, 0.72, 0.4, '#ecd58e');
    for (const [x, z] of [
      [0.68, 0.6],
      [0.8, 0.62]
    ])
      barrel(g, x, z, 0.012, 1.3);
    sackAt(g, 0.72, 0.76, '#e3d4ae', 0.012);
    sackAt(g, 0.83, 0.78, '#d3c090', 0.012);
    strut(g, -0.6, 0.02, 0.56, -0.52, 0.36, 0.44, 0.016, WOOD_LIGHT);
    group3(g, 0, 0, 0.88).userData.door = 0.3; // härifrån går stigen till vägen
  };

  // Bygghytta: halvfärdigt valv med ställning, trampkran och stenhuggarnas segeltak
  MODELS.lodge = g => {
    yard(g, 1, 1, '#cfc4a8');
    // Trampkranen, hjulet mot gatan
    const cx = 0.245,
      cz = -0.2,
      r = 0.23,
      cy = r + 0.03,
      top = 1.06,
      n = 16,
      X = Math.cos,
      Y = Math.sin;
    const wheel = mover(g, 'tread', cx, cy, cz);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832;
      for (const s of [-0.065, 0.065]) {
        strut(wheel, X(a) * r, Y(a) * r, s, X(b) * r, Y(b) * r, s, 0.034, i % 2 ? '#8a5428' : '#7d4b22');
        if (i % 2 === 0) strut(wheel, 0, 0, s, X(a) * r, Y(a) * r, s, 0.018, WOOD_LIGHT);
      }
      box(wheel, 0.026, 0.018, 0.13, '#e8bc78', X(a) * r, Y(a) * r - 0.009, 0);
    }
    disc(wheel, 0.045, 0.17, TIMBER, 0, 0, 0, 8);
    for (const s of [-1, 1]) {
      strut(g, cx, 0.02, cz + s * 0.13, cx, top, cz + s * 0.015, 0.045, TIMBER);
      box(g, 0.14, 0.03, 0.07, TIMBER, cx, 0.01, cz + s * 0.13);
      box(g, 0.05, 0.05, 0.03, IRON, cx, cy - 0.025, cz + s * 0.085);
    }
    strut(g, cx + 0.18, top - 0.09, cz, -0.2, top + 0.1, cz, 0.052, TIMBER);
    strut(g, cx, top - 0.36, cz, -0.02, top + 0.04, cz, 0.034, TIMBER);
    strut(g, cx, cy, cz, cx + 0.03, top - 0.03, cz, 0.01, '#3b2a17');
    for (const y of [0.6, 0.9]) box(g, 0.06, 0.022, 0.07, IRON, cx, y, cz);
    disc(g, 0.038, 0.05, IRON, -0.19, top + 0.1, cz, 9);
    const line = mover(g, 'rope', -0.19, top + 0.08, cz);
    box(line, 0.012, 1, 0.012, '#3b2a17', 0, -1);
    line.scale.y = CRANE_DROP.lodge[0];
    const load = mover(g, 'load', -0.19, top - 0.14, cz);
    strop(load, 0, -0.075, 0);
    ashlar(load, 0, -0.17, 0, 0, 0.2, 1.05);
    // Valvet: kvadrar, valvstenar och valvbåge av trä under
    const ax = -0.2,
      az = 0.12;
    for (const s of [-1, 1]) {
      box(g, 0.16, 0.03, 0.2, STONE_DARK, ax + s * 0.19, 0.0, az);
      for (let k = 0; k < 4; k++)
        tag(box(g, 0.135 - (k % 2) * 0.012, 0.082, 0.17, [STONE_LIGHT, STONE, STONE_MID][(k + (s > 0)) % 3], ax + s * 0.19, 0.028 + k * 0.086, az), { snow: 0.5 });
      box(g, 0.155, 0.02, 0.19, STONE_LIGHT, ax + s * 0.19, 0.37, az);
    }
    for (let i = 0; i < 9; i++) {
      if (i === 5 || i === 4) continue;
      const a = ((i + 0.5) / 9) * Math.PI;
      const q = cbox(g, 0.1, 0.064, 0.17, [STONE_LIGHT, STONE, '#dcd6c8'][i % 3], ax + X(a) * 0.19, 0.39 + Y(a) * 0.19, az);
      q.rotation.z = a;
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI,
        b = ((i + 1) / 7) * Math.PI;
      strut(g, ax + X(a) * 0.125, 0.38 + Y(a) * 0.125, az, ax + X(b) * 0.125, 0.38 + Y(b) * 0.125, az, 0.03, WOOD_LIGHT);
    }
    for (const s of [-1, 1]) box(g, 0.03, 0.36, 0.03, WOOD_LIGHT, ax + s * 0.108, 0.01, az);
    box(g, 0.24, 0.026, 0.03, WOOD_LIGHT, ax, 0.36, az);
    // Ställningen med stege, hink och verktyg
    for (const x of [ax - 0.28, ax + 0.29]) box(g, 0.024, 0.68, 0.024, WOOD_LIGHT, x, 0, az + 0.14);
    for (const y of [0.2, 0.42]) box(g, 0.61, 0.02, 0.022, WOOD_LIGHT, ax, y, az + 0.14);
    for (let i = 0; i < 3; i++) box(g, 0.58 - (i % 2) * 0.02, 0.016, 0.034, i % 2 ? '#e8bc78' : '#d9a862', ax, 0.44, az + 0.105 + i * 0.036);
    strut(g, ax - 0.28, 0.02, az + 0.15, ax + 0.29, 0.42, az + 0.15, 0.016, WOOD_LIGHT);
    for (const x of [ax - 0.28, ax + 0.29]) for (const y of [0.2, 0.42]) box(g, 0.034, 0.034, 0.034, '#d9c48e', x, y - 0.008, az + 0.14);
    for (const s of [-0.03, 0.03]) strut(g, ax + 0.2 + s, 0, az + 0.26, ax + 0.2 + s, 0.52, az + 0.165, 0.014, WOOD);
    for (let i = 0; i < 5; i++) box(g, 0.06, 0.012, 0.014, WOOD, ax + 0.2, 0.07 + i * 0.09, az + 0.247 - i * 0.0165);
    cyl(g, 0.028, 0.022, 0.04, WOOD, ax - 0.18, 0.456, az + 0.14, 8);
    cyl(g, 0.022, 0.022, 0.006, '#e8e2d2', ax - 0.18, 0.492, az + 0.14, 8);
    ashlar(g, ax + 0.03, 0.456, az + 0.13, 1, 0.1, 0.6);
    // Segeltaket med huggbänk under
    posts(g, [-0.455, -0.03], -0.13, 0.31);
    posts(g, [-0.455, -0.03], -0.45, 0.44);
    pent(g, -0.24, 0.49, -0.47, -0.1, 0.46, 0.32, CANVAS, 5);
    for (const q of [-0.44, -0.24, -0.04]) tag(cbox(g, 0.05, 0.012, 0.4, FLAGBLUE, q, 0.412, -0.285), { snow: 0.9 }).rotation.x = Math.atan2(0.14, 0.37);
    for (let i = 0; i < 7; i++) tag(box(g, 0.05, 0.04, 0.008, i % 2 ? CANVAS : FLAGBLUE, -0.445 + i * 0.068, 0.275, -0.09), { snow: 0 });
    box(g, 0.17, 0.1, 0.12, TIMBER, -0.3, 0.01, -0.24);
    ashlar(g, -0.3, 0.11, -0.24, 0);
    disc(g, 0.022, 0.05, WOOD_LIGHT, -0.24, 0.225, -0.22, 8);
    pyramid(g, 0.33, 0.3, 2);
    ashlar(g, 0.13, 0.012, 0.42, 1, 0.3);
    chips(g, 0.12, 0.36, 12, STONE_LIGHT, 0.13);
    ashlar(g, -0.42, 0.012, 0.42, 0, -0.15);
    strut(g, -0.36, 0.012, 0.44, -0.33, 0.16, 0.4, 0.014, WOOD_LIGHT);
    box(g, 0.05, 0.03, 0.03, IRON, -0.33, 0.15, 0.4);
    group3(g, 0.05, 0, 0.47).userData.door = 0.18; // härifrån går stigen till vägen
  };

  // Rökbod: låg knuttimrad bod med svart spåntak, rök ur nocken och fisk på tork
  MODELS.smokehouse = (g, anim) => {
    plot(g, 1, 1);
    box(g, 0.42, 0.014, 0.6, YARD, 0.29, 0, 0.12);
    const x = -0.18,
      z = -0.02,
      w = 0.52,
      d = 0.54,
      F = z + d / 2;
    logHouse(g, x, z, w, d, 0.21, 5);
    tileRows(group3(g, x, 0, z), w - 0.02, d, 0.25, 0.25, SOOTY, LOGD, { over: 0.06, rows: 5, cols: 7 });
    for (const s of [-1, 1])
      for (const q of [-1, 1]) strut(g, x + s * (w / 2 + 0.035), 0.5 - 0.27 * 1.16, z + q * (d / 2 + 0.045), x + s * (w / 2 + 0.035), 0.53, z, 0.026, TIMBER);
    box(g, 0.25, 0.065, 0.11, '#241c18', x, 0.47, z);
    for (let i = 0; i < 3; i++) for (const e of [-1, 1]) tag(box(g, 0.24, 0.008, 0.01, '#c9682a', x, 0.482 + i * 0.018, z + e * 0.055), { glow: 0.5 });
    for (const a of [-1, 0, 1]) box(g, 0.018, 0.075, 0.12, LOGD, x + a * 0.115, 0.47, z);
    tileRows(group3(g, x, 0, z), 0.24, 0.13, 0.06, 0.54, SOOTY, LOGD, { over: 0.03, rows: 2, cols: 4 });
    anim.smoke.push({ x: x - 0.06, y: 0.62, z, size: 1.15 }, { x: x + 0.08, y: 0.62, z, size: 0.9 });
    gate(g, x, 0.03, F + 0.004, 0.14, 0.17, WOOD);
    box(g, 0.2, 0.025, 0.08, STONE_MID, x, 0.004, F + 0.04);
    for (const y of [0.2]) box(g, 0.1, 0.03, 0.012, '#1d1510', x - 0.17, y - 0.03, F + 0.004);
    // Torkställningen med fisk, och glöd under
    const Z = 0.16;
    for (const q of [0.17, 0.47]) for (const e of [-1, 1]) strut(g, q, 0, Z + e * 0.07, q, 0.44, Z, 0.022, TIMBER);
    box(g, 0.36, 0.02, 0.022, TIMBER, 0.32, 0.42, Z);
    box(g, 0.32, 0.016, 0.018, TIMBER, 0.32, 0.25, Z);
    for (let i = 0; i < 6; i++) hangFish(g, 0.2 + i * 0.048, 0.42, Z, 0.09, i % 2 ? '#cfd8dd' : '#a9b8c0');
    for (let i = 0; i < 4; i++) hangHam(g, 0.22 + i * 0.066, 0.25, Z, 0.85, i % 2 ? '#8f3d32' : '#a4483a');
    for (let i = 0; i < 6; i++) ball(g, 0.02, STONE_DARK, 0.32 + Math.cos(i * 1.05) * 0.06, 0.02, Z + Math.sin(i * 1.05) * 0.05);
    tag(cone(g, 0.03, 0.04, '#ff8a22', 0.32, 0.014, Z, 5), { glow: 1.2 });
    barrel(g, 0.42, 0.38, 0.012, 1.15);
    barrel(g, 0.31, 0.42, 0.012, 1);
    sackAt(g, 0.2, 0.4, '#f1ede2', 0.012);
    logPile(g, -0.34, 0.01, -0.4, 0.14);
    logPile(g, -0.08, 0.01, -0.4, 0.14);
    parkTree(g, 0.33, -0.3, 0.85);
  };

  // Skogshuggare: stockstuga av runda ljusa stockar med mosstak, timmertrave, huggkubbe med yxa, stubbar och en gran
  MODELS.lumber = g => {
    plot(g, 1, 1);
    box(g, 0.98, 0.014, 0.42, '#b99a68', 0, 0, 0.28);
    const x = -0.165,
      z = -0.12,
      w = 0.5,
      d = 0.5,
      rows = 5,
      r = 0.036,
      F = z + d / 2 + r;
    // En stock längs x eller z, med ljusa ändar
    const log = (len, X, Y, Z, alongZ, c) => {
      const p = group3(g, X, Y, Z);
      for (const [R, L, C] of [
        [r, len, c],
        [r * 0.74, len + 0.008, '#f2d59c']
      ])
        cyl(p, R, R, L, C, 0, -L / 2, 0, 8);
      if (alongZ) p.rotation.x = Math.PI / 2;
      else p.rotation.z = Math.PI / 2;
    };
    box(g, w + 0.03, 0.045, d + 0.03, STONE_DARK, x, 0, z);
    box(g, w - 0.02, rows * r * 1.8, d - 0.02, '#8a5c30', x, 0.02, z);
    for (let i = 0; i < rows; i++) {
      const y = 0.03 + r + i * r * 1.8,
        c = tone(PINELOG, ((i % 3) - 1) * 0.025);
      for (const s of [-1, 1]) {
        log(w + 0.09, x, y, z + (s * d) / 2, false, c);
        log(d + 0.09, x + (s * w) / 2, y + r * 0.9, z, true, c);
      }
    }
    // Gavlarna av kortare och kortare stockar, och mosstaket med vindskivor
    const H = 0.03 + rows * r * 1.8 + r,
      rise = 0.34;
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) log((w + 0.02) * (1 - (i + 0.45) / 4.4), x, H + r * 0.5 + i * r * 2, z + s * (d / 2 + 0.005), false, tone(PINELOG, (i % 2) * 0.02));
    const top = group3(g, x, 0, z, Math.PI / 2);
    tileRows(top, d, w, rise, H, MOSS, '#a87840', { over: 0.07, rows: 5, cols: 6 });
    for (const s of [-1, 1])
      for (const e of [-1, 1])
        strut(g, x + s * (w / 2 + 0.07), H - rise * 0.28 + 0.02, z + e * (d / 2 + 0.055), x + s * -0.015, H + rise + 0.035, z + e * (d / 2 + 0.055), 0.026, '#8a5c30');
    for (const [a, b] of [
      [-0.14, 0.1],
      [0.11, -0.12],
      [0.16, 0.14],
      [-0.1, -0.16]
    ]) {
      const k = Math.abs(a) / (w / 2);
      tag(ball(g, 0.035, '#7a9648', x + a, H + rise * (1 - k) + 0.035, z + b, 0), { snow: 0.8 }).scale.y = 0.45;
    }
    // Dörr, fönster och ett älghorn på gaveln
    gate(g, x - 0.09, 0.03, F - 0.004, 0.14, 0.17, WOOD);
    box(g, 0.2, 0.028, 0.09, STONE_MID, x - 0.09, 0.004, F + 0.03);
    win(g, x + 0.13, 0.17, F - 0.006, { w: 0.085, h: 0.09, trim: WOOD, glass: GLASS, glow: 0.6 });
    box(g, 0.008, 0.09, 0.03, WOOD, x + 0.13, 0.17, F);
    box(g, 0.085, 0.008, 0.03, WOOD, x + 0.13, 0.215, F);
    for (const s of [-1, 1]) strut(g, x + s * 0.045, 0.47, F + 0.01, x + s * 0.075, 0.555, F + 0.01, 0.012, '#efe3c4');
    for (const s of [-1, 1]) strut(g, x + s * 0.06, 0.51, F + 0.01, x + s * 0.105, 0.535, F + 0.01, 0.01, '#efe3c4');
    box(g, 0.05, 0.03, 0.02, WOOD, x, 0.45, F + 0.005);
    // Granen bakom, kvist för kvist
    cyl(g, 0.035, 0.045, 0.2, TIMBER, 0.33, 0, -0.3, 7);
    for (let i = 0; i < 6; i++) tag(cone(g, 0.17 - 0.023 * i, 0.24, i % 2 ? '#2f6b3a' : '#2a6035', 0.33, 0.14 + i * 0.135, -0.3, 9), { snow: 0.6 }).rotation.y = i * 0.7;
    // Timmertraven mellan störar
    logs(g, 0.33, 0.05, 0.34, 3, 0.05);
    for (const X of [0.175, 0.485]) for (const Z of [-0.06, 0.16]) box(g, 0.02, 0.26, 0.02, TIMBER, X, 0, Z);
    // Huggkubben med yxa, kluven ved och stubbar med rötter
    const stub = (X, Z, R, h) => {
      cyl(g, R, R * 1.15, h, '#7d5128', X, 0, Z, 9);
      cyl(g, R * 0.86, R * 0.86, 0.01, PALE, X, h, Z, 9);
      cyl(g, R * 0.4, R * 0.4, 0.012, '#d9a862', X, h, Z, 7);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + 0.4;
        strut(g, X, 0.03, Z, X + Math.cos(a) * R * 1.6, 0.008, Z + Math.sin(a) * R * 1.6, 0.022, '#6f4522');
      }
    };
    stub(0.02, 0.36, 0.07, 0.12);
    strut(g, 0.02, 0.14, 0.36, 0.17, 0.29, 0.36, 0.024, WOOD);
    const axe = group3(g, 0.02, 0.15, 0.36);
    axe.rotation.z = -0.78;
    box(axe, 0.075, 0.05, 0.02, '#b9c6d0', -0.012, -0.01, 0);
    box(axe, 0.012, 0.056, 0.012, '#e6edf2', -0.05, -0.013, 0);
    for (const [X, Z, a] of [
      [-0.08, 0.45, 0.4],
      [-0.09, 0.35, -0.5],
      [0.09, 0.45, 1.2]
    ]) {
      const p = group3(g, X, 0.012, Z, a);
      box(p, 0.1, 0.04, 0.045, PALE);
      box(p, 0.1, 0.012, 0.046, '#7d5128');
    }
    chips(g, 0.03, 0.37, 10, PALE, 0.12);
    for (let i = 0; i < 4; i++) box(g, 0.045, 0.04, 0.13, i % 2 ? PALE : '#d9a862', x + w / 2 + 0.075, 0.012 + i * 0.042, z - 0.12 + (i % 2) * 0.01);
    stub(-0.43, 0.25, 0.045, 0.06);
    // Nyplanterade granar
    for (const [X, Z] of [
      [-0.45, 0.43],
      [-0.37, 0.4],
      [-0.36, 0.3]
    ]) {
      cyl(g, 0.04, 0.05, 0.016, '#6b4a2c', X, 0.012, Z, 7);
      cone(g, 0.034, 0.075, '#5fae45', X, 0.025, Z, 6);
      cone(g, 0.024, 0.06, '#74c255', X, 0.07, Z, 6);
    }
  };
}
Object.assign(HEIGHT, { lumber: 1.0, lodge: 1.25, smokehouse: 0.75, warehouse: 0.7, bigwarehouse: 1.45, granary: 0.95, biggranary: 1.15 });
for (const type of ['lumber', 'lodge', 'smokehouse', 'warehouse', 'bigwarehouse', 'granary', 'biggranary']) BUILD_LOOK[type] = { ownGround: true };
