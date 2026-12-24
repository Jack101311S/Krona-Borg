'use strict';
// 3D: stenbrottet, kolmilan och järngruvan. De hör hemma i terrängen: baksidan (-z) växer ihop med berget och
// framsidan (+z) är öppen arbetsplats. Kännetecken: ljus stentrappa med trebent lyftbock, svart rykande mila, och
// rostrött berg med gruvöppning och gruvlave. Måtten är i rutor och modellerna ritar sin egen mark (ownGround).
Object.assign(CRANE_DROP, { quarry: [0.34, 0.11], ironmine: [0.3, 0.12] });
{
  const { tileRows, TIMBER, DARK } = TOWN_KIT;
  const ROPE = '#3b2a17',
    PALE = '#f0cd8c';
  const { cos, sin, PI } = Math;
  const way = (g, x, z, w) => {
    group3(g, x, 0, z).userData.door = w; // härifrån går stigen till vägen
  };
  // Marken: en platta kant i kant med rutan, med flisor i samma ton
  const ground = (g, color, seed, n = 16) => {
    box(g, 1, 0.012, 1, color);
    const rand = seeded(seed);
    for (let i = 0; i < n; i++) {
      const s = 0.03 + rand() * 0.05;
      box(g, s, 0.006, s * 0.7, tone(color, (rand() - 0.5) * 0.14), (rand() - 0.5) * 0.88, 0.012, 0.02 + rand() * 0.42).rotation.y = rand() * 3;
    }
  };
  // Stege mellan två punkter som ligger rakt framför varandra
  const ladder = (g, x, y1, z1, y2, z2, w = 0.075, n = 6) => {
    for (const s of [-1, 1]) strut(g, x + (s * w) / 2, y1, z1, x + (s * w) / 2, y2, z2, 0.014, WOOD);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.7) / n;
      cbox(g, w, 0.011, 0.011, WOOD_LIGHT, x, y1 + (y2 - y1) * t, z1 + (z2 - z1) * t);
    }
  };
  // Korphacka eller slägga som står lutad: skaftet från marken till huvudet
  const tool = (g, x1, z1, x2, y2, z2, pick) => {
    strut(g, x1, 0.012, z1, x2, y2, z2, 0.014, WOOD_LIGHT);
    if (pick) {
      strut(g, x2, y2, z2, x2 - 0.06, y2 - 0.022, z2, 0.016, IRON);
      strut(g, x2, y2, z2, x2 + 0.06, y2 - 0.022, z2, 0.016, IRON);
    } else cbox(g, 0.06, 0.032, 0.032, IRON, x2, y2, z2);
  };

  /* ---------- Stenbrott (1×1) ----------
     Ljus kalksten bruten i raka avsatser som en jättetrappa, med en trebent lyftbock framför. */
  MODELS.quarry = g => {
    const LIME = '#ece7d6';
    ground(g, '#d8cfb8', 311);
    const rand = seeded(312);
    // Avsats: kärna, och framför den lager av brutna block. Vänster arm (L) och bakre vägg bildar ett hörn.
    const bench = (y, h, x2, zFront, armX, armZ, courses, color) => {
      const x1 = -0.5,
        z1 = -0.5,
        t = 0.03;
      const back = z1 + t,
        left = x1 + t;
      box(g, x2 - left - 0.01, h, zFront - t - back, tone(color, -0.05), (left + x2 - 0.01) / 2, y, (back + zFront - t) / 2);
      if (armX) box(g, armX - t - left, h, armZ - t - back, tone(color, -0.05), (left + armX - t) / 2, y, (back + armZ - t) / 2);
      const ch = h / courses;
      const run = (from, to, put) => {
        for (let k = 0; k < courses; k++)
          for (let at = from; at < to - 0.01; ) {
            let w = 0.13 + rand() * rand() * 0.34;
            if (to - at - w < 0.09) w = to - at;
            put(at + w / 2, w - 0.002, y + k * ch, tone(color, (rand() - 0.5) * 0.08 - (k % 2) * 0.03), rand() * 0.026 - 0.008);
            at += w;
          }
      };
      run(armX || x1, x2, (u, w, yy, c, out) => box(g, w, ch - 0.003, t + out, c, u, yy, zFront - t + (t + out) / 2));
      run(z1, zFront, (u, w, yy, c, out) => box(g, 0.02, ch - 0.003, w, c, x2 - 0.01, yy, u));
      if (armX) {
        run(zFront, armZ, (u, w, yy, c, out) => box(g, t + out, ch - 0.003, w, c, armX - t + (t + out) / 2, yy, u));
        run(x1, armX, (u, w, yy, c, out) => box(g, w, ch - 0.003, t + out, c, u, yy, armZ - t + (t + out) / 2));
      }
      // Baksidan och vänstersidan syns när berget intill är lågt
      run(x1, x2, (u, w, yy, c, out) => box(g, w, ch, t - 0.008 + out / 2, tone(c, -0.05), u, yy, back - (t - 0.008 + out / 2) / 2));
      run(z1, armX ? armZ : zFront, (u, w, yy, c, out) => box(g, t - 0.008 + out / 2, ch, w, tone(c, -0.02), left - (t - 0.008 + out / 2) / 2, yy, u));
      // Slät överyta
      tag(box(g, x2 - x1 - 0.03, 0.008, zFront - z1 - 0.02, tone(color, 0.02), (x1 + x2) / 2, y + h - 0.004, (z1 + zFront) / 2), { snow: 0.85 });
      if (armX) tag(box(g, armX - x1 - 0.01, 0.008, armZ - zFront, tone(color, 0.02), (x1 + armX) / 2, y + h - 0.004, (armZ + zFront) / 2 - 0.006), { snow: 0.85 });
    };
    bench(0, 0.17, 0.49, -0.14, -0.17, 0.2, 2, tone(LIME, -0.045));
    bench(0.17, 0.17, 0.46, -0.25, -0.3, 0.02, 3, LIME);
    bench(0.34, 0.17, 0.2, -0.36, 0, 0, 3, tone(LIME, -0.03));
    bench(0.51, 0.13, -0.16, -0.36, 0, 0, 2, tone(LIME, 0.01));
    // Torv, en och en liten gran överst på berget
    const TURF = '#6faa3c';
    tag(box(g, 0.33, 0.026, 0.13, TURF, -0.335, 0.638, -0.434), { snow: 0.95 });
    tag(box(g, 0.24, 0.022, 0.1, tone(TURF, -0.02), 0.06, 0.508, -0.45), { snow: 0.95 });
    for (const [x, y, z, k] of [
      [-0.38, 0.66, -0.43, 1],
      [0.09, 0.525, -0.45, 0.8]
    ]) {
      tag(cone(g, 0.062 * k, 0.15 * k, '#3f7d3a', x, y, z, 6), { snow: 0.5 });
      tag(cone(g, 0.044 * k, 0.12 * k, '#4a8a42', x, y + 0.08 * k, z, 6), { snow: 0.8 });
    }
    for (const [x, y, z] of [
      [-0.24, 0.67, -0.42],
      [0.35, 0.35, -0.42],
      [-0.44, 0.35, -0.08]
    ])
      tag(ball(g, 0.036, '#5f9c3a', x, y, z), { snow: 0.7 });
    // Kilar i rad där nästa block ska spräckas loss
    for (let i = 0; i < 6; i++) box(g, 0.014, 0.022, 0.014, IRON, -0.12 + i * 0.045, 0.336, -0.3);
    for (let i = 0; i < 5; i++) box(g, 0.014, 0.022, 0.014, IRON, -0.235, 0.166, -0.09 + i * 0.045);
    // Lösbrutet block på avsatsen och skärv nedanför väggen
    tag(box(g, 0.13, 0.09, 0.08, tone(LIME, 0.02), 0.36, 0.34, -0.33), { snow: 0.7 }).rotation.y = 0.25;
    for (let i = 0; i < 11; i++) ball(g, 0.016 + rand() * 0.02, tone(LIME, -0.04 - rand() * 0.07), -0.12 + rand() * 0.55, 0.022, -0.1 + rand() * 0.05).rotation.set(i, i * 2, 0);
    // Gråsten i kanten, så att brottet går ihop med berget bredvid
    for (const [x, z, r, h] of [
      [-0.42, 0.25, 0.055, 0.07],
      [-0.35, 0.235, 0.035, 0.04],
      [0.44, -0.09, 0.038, 0.06]
    ])
      rockBlock(g, rand, x, 0.01, z, r, h, '#aeb2b4');
    ladder(g, -0.05, 0.012, -0.03, 0.2, -0.13, 0.08, 5);
    ladder(g, -0.21, 0.17, -0.17, 0.37, -0.245, 0.07, 5);
    // Lyftbocken: tre ben, block i toppen och vev mellan de främre benen
    const T = [0.24, 0.93, 0.0],
      feet = [
        [0.04, 0.012, 0.12],
        [0.45, 0.012, 0.12],
        [0.25, 0.17, -0.19]
      ];
    for (const [x, y, z] of feet) {
      strut(g, x, y, z, T[0] + (T[0] - x) * 0.05, T[1] + 0.04, T[2] - z * 0.05, 0.036, TIMBER);
      box(g, 0.075, 0.018, 0.075, WOOD, x, y - 0.002, z);
    }
    for (const y of [0.86, 0.885]) box(g, 0.075, 0.014, 0.075, ROPE, T[0], y, T[2]);
    disc(g, 0.036, 0.03, WOOD_LIGHT, T[0], 0.83, T[2], 10);
    disc(g, 0.014, 0.038, IRON, T[0], 0.83, T[2], 6);
    const DY = 0.24,
      DZ = 0.095,
      drum = cyl(g, 0.026, 0.026, 0.24, WOOD_LIGHT, 0.245, DY - 0.12, DZ, 8);
    drum.rotation.z = PI / 2;
    for (const x of [0.2, 0.225, 0.25]) cyl(g, 0.031, 0.031, 0.02, ROPE, x, DY - 0.01, DZ, 8).rotation.z = PI / 2;
    for (const s of [-1, 1]) {
      strut(g, 0.245 + s * 0.12, DY, DZ, 0.245 + s * 0.17, DY, DZ, 0.014, IRON);
      strut(g, 0.245 + s * 0.17, DY, DZ, 0.245 + s * 0.17, DY + s * 0.06, DZ + 0.03, 0.014, WOOD_LIGHT);
    }
    strut(g, 0.225, DY, DZ, T[0] - 0.03, 0.83, T[2], 0.008, ROPE);
    const rope = mover(g, 'rope', T[0], 0.81, T[2]);
    box(rope, 0.01, 1, 0.01, ROPE, 0, -1);
    rope.scale.y = CRANE_DROP.quarry[0];
    const load = mover(g, 'load', T[0], 0.59, T[2]);
    for (const s of [-1, 1]) strut(load, 0, 0.005, 0, s * 0.055, -0.065, 0, 0.009, IRON);
    tag(box(load, 0.13, 0.09, 0.1, tone(LIME, 0.02), 0, -0.145), { snow: 0.6 });
    for (const s of [-1, 1]) box(load, 0.012, 0.035, 0.03, IRON, s * 0.068, -0.095);
    // Stenhuggarens bänk med ett halvfärdigt kapitäl, klubba och mejsel
    box(g, 0.13, 0.055, 0.1, WOOD, -0.33, 0.012, 0.35);
    box(g, 0.09, 0.022, 0.09, tone(LIME, 0.02), -0.33, 0.067, 0.35);
    cyl(g, 0.055, 0.032, 0.05, LIME, -0.33, 0.089, 0.35, 8);
    tag(box(g, 0.1, 0.02, 0.1, tone(LIME, 0.03), -0.33, 0.139, 0.35), { snow: 0.7 });
    cbox(g, 0.05, 0.026, 0.026, WOOD_LIGHT, -0.235, 0.026, 0.4).rotation.y = 0.5;
    strut(g, -0.22, 0.02, 0.34, -0.17, 0.02, 0.36, 0.009, IRON);
    for (let i = 0; i < 9; i++) box(g, 0.02, 0.01, 0.016, tone(LIME, 0.03), -0.42 + ((i * 7) % 9) * 0.026, 0.014, 0.42 + ((i * 5) % 4) * 0.012).rotation.y = i;
    // Släde med ett hugget block
    const sled = group3(g, -0.03, 0.012, 0.29, 0.35);
    for (const s of [-1, 1]) {
      box(sled, 0.23, 0.02, 0.022, TIMBER, 0, 0, s * 0.05);
      strut(sled, 0.11, 0.012, s * 0.05, 0.15, 0.04, s * 0.05, 0.02, TIMBER);
    }
    for (const x of [-0.07, 0.07]) box(sled, 0.024, 0.016, 0.13, WOOD_LIGHT, x, 0.02);
    tag(box(sled, 0.15, 0.085, 0.095, tone(LIME, 0.02), 0, 0.036), { snow: 0.6 });
    for (const x of [-0.035, 0.035]) box(sled, 0.008, 0.088, 0.099, ROPE, x, 0.036);
    tool(g, -0.13, 0.255, -0.155, 0.2, 0.2, true);
    tool(g, -0.36, 0.26, -0.37, 0.19, 0.205, false);
    way(g, 0.08, 0.46, 0.2);
  };

  /* ---------- Kolmila (1×1) ----------
     Rund mila av rest ved under granris och svart stybb, som ryker ur hål i sidorna. Bredvid en ny mila utan täcke
     och kolarens koja med torvtak. */
  MODELS.charcoal = (g, anim) => {
    ground(g, '#6e5c46', 321);
    const X = -0.15,
      Z = -0.14,
      R = 0.32,
      STYBB = '#3b3331',
      BARK = ['#8a5a30', '#a8713d', '#7a4c28', '#c08a4e'];
    // Milans form: radien på höjden y
    const H = 0.5,
      round = t => R * Math.pow(Math.max(0, 1 - Math.pow(t, 2.1)), 0.62);
    // Svedd mark och utdragen stybb runt om
    cyl(g, R + 0.018, R + 0.022, 0.01, '#40362f', X, 0.01, Z, 18);
    // Resta vedträn i foten
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2,
        c = BARK[(i * 7) % 4];
      strut(g, X + sin(a) * (R - 0.005), 0.012, Z + cos(a) * (R - 0.005), X + sin(a) * (R - 0.04), 0.15, Z + cos(a) * (R - 0.04), 0.052, c);
    }
    // Granris mellan veden och täcket
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * PI * 2,
        r = round(0.24) + 0.012,
        q = group3(g, X + sin(a) * r, 0.125 + (i % 3) * 0.006, Z + cos(a) * r, a);
      tag(cbox(q, 0.089, 0.05, 0.02, i % 2 ? '#3f6b38' : '#4d7a3f'), { snow: 0.6 }).rotation.set(-0.3, 0, ((i % 3) - 1) * 0.22);
    }
    // Täcket av stybb, ojämnt och kantigt. Milan är varm, så snön ligger knappt kvar
    const rand = seeded(322),
      rows = 7,
      seg = 18,
      grid = [];
    for (let j = 0; j <= rows; j++) {
      const t = 0.24 + (0.76 * j) / rows,
        ring = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * PI * 2,
          r = (round(t) + (j === 0 ? 0.012 : 0)) * (1 + (j < rows ? (rand() - 0.5) * 0.07 : 0));
        ring.push(new THREE.Vector3(X + sin(a) * r, H * t + (j && j < rows ? (rand() - 0.5) * 0.014 : 0), Z + cos(a) * r));
      }
      ring.push(ring[0].clone());
      grid.push(ring);
    }
    for (let j = 0; j < rows; j++) surf(g, [grid[j], grid[j + 1]], tone(STYBB, [0.035, 0.0, 0.02, -0.01, 0.015, 0.0, 0.03][j]), { snow: 0.12 }, true);
    // Torvor som lappar täcket
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.3,
        t = 0.34 + ((i * 5) % 9) * 0.05,
        q = group3(g, X + sin(a) * round(t), H * t, Z + cos(a) * round(t), a);
      tag(cbox(q, 0.085, 0.06, 0.022, i % 3 ? '#5b4a35' : '#5f7a3a', 0, 0, 0.004), { snow: 0.25 }).rotation.x = -0.35 - t * 0.6;
    }
    // Krön med lock av torv och röken därifrån
    cyl(g, 0.055, 0.075, 0.03, '#5b4a35', X, H - 0.012, Z, 8);
    cyl(g, 0.032, 0.032, 0.008, '#17100d', X, H + 0.016, Z, 8);
    anim.smoke.push({ x: X, y: H + 0.07, z: Z, size: 1.35 });
    // Rökhål i sidorna, tre med glöd
    [0.35, 1.5, 2.8, 4.1, 5.45].forEach((a, i) => {
      const t = 0.52,
        r = round(t) + 0.006,
        q = group3(g, X + sin(a) * r, H * t, Z + cos(a) * r, a);
      const hot = i === 0 || i === 1 || i === 4;
      disc(q, 0.027, 0.02, '#241b18', 0, 0, 0, 7);
      tag(disc(q, 0.017, 0.026, hot ? '#ff8a22' : '#0f0b0a', 0, 0, 0, 6), { glow: hot ? 1.2 : 0 });
      if (i !== 2) anim.smoke.push({ x: X + sin(a) * (r + 0.03), y: H * t + 0.05, z: Z + cos(a) * (r + 0.03), size: 0.6 });
    });
    // Kolarstege: en stock med urhuggna steg
    const A = 0.95,
      p1 = [X + sin(A) * (R + 0.05), 0.012, Z + cos(A) * (R + 0.05)],
      p2 = [X + sin(A) * 0.15, H - 0.02, Z + cos(A) * 0.15];
    strut(g, ...p1, ...p2, 0.042, '#a8713d');
    for (let i = 1; i < 7; i++) {
      const t = i / 7,
        q = group3(g, p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t + 0.018, p1[2] + (p2[2] - p1[2]) * t, A);
      cbox(q, 0.062, 0.016, 0.032, PALE);
    }
    // Kolarkojan: gavel av stockar, torvtak ned till marken
    const kx = 0.345,
      kz = -0.31,
      w = 0.27,
      d = 0.3,
      h = 0.33;
    const hut = group3(g, kx, 0, kz);
    roof(group3(hut, 0, 0, 0, PI / 2), d - 0.03, h - 0.02, w - 0.03, '#6b4a2c');
    const SL = Math.hypot(h, w / 2),
      tilt = Math.atan2(w / 2, h);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < 3; i++) {
          const t = (k + 0.5) / 3,
            c = tone((i + k) % 3 ? '#6f8a42' : '#7f9a4c', (((i * 5 + k * 3) % 4) - 1.5) * 0.02);
          tag(cbox(hut, 0.034, SL / 3 - 0.002, d / 3 - 0.002, c, s * (w / 2) * (1 - t), h * t, (i - 1) * (d / 3)), { snow: 0.92 }).rotation.z = s * tilt;
        }
      // Vindskidor som korsas i nocken
      for (const z of [-d / 2 - 0.004, d / 2 + 0.004]) strut(hut, s * (w / 2 + 0.008), 0.01, z, -s * 0.03, h + 0.075, z, 0.02, WOOD);
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.03 + i * 0.045,
        half = (w / 2) * (1 - y / h) - 0.014;
      if (half > 0.01) cbox(hut, half * 2, 0.036, 0.024, i % 2 ? '#8a5a30' : '#7a4c28', 0, y, d / 2 - 0.02);
    }
    box(hut, 0.115, 0.2, 0.03, TIMBER, 0, 0.01, d / 2 - 0.014);
    box(hut, 0.085, 0.185, 0.036, '#1c130e', 0, 0.01, d / 2 - 0.014);
    tag(cbox(hut, 0.05, 0.19, 0.01, '#8a5a30', 0.062, 0.105, d / 2 + 0.02), {}).rotation.y = -0.9;
    // Ny mila på gång: rest ved i två varv, ännu utan täcke
    const nx = -0.34,
      nz = 0.34;
    for (const [n, r1, r2, y1, y2] of [
      [13, 0.115, 0.06, 0.012, 0.15],
      [9, 0.066, 0.018, 0.13, 0.245]
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * PI * 2 + y1,
          e = [nx + sin(a) * r2, y2 + (i % 3) * 0.008, nz + cos(a) * r2];
        strut(g, nx + sin(a) * r1, y1, nz + cos(a) * r1, ...e, 0.04, BARK[(i * 3 + n) % 4]);
        strut(g, e[0], e[1] - 0.004, e[2], e[0] - sin(a) * 0.002, e[1] + 0.005, e[2] - cos(a) * 0.002, 0.034, PALE);
      }
    // Ved i trave, vattentunna, stybbskyffel och kolkorg
    const pile = group3(g, 0.445, 0, 0.0);
    for (const z of [-0.115, 0.115]) box(pile, 0.022, 0.14, 0.022, WOOD, 0, 0.01, z);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 5; i++) {
        const z = (i - 2 + (k % 2 ? 0.2 : 0)) * 0.04;
        box(pile, 0.09, 0.034, 0.036, BARK[(i * 3 + k) % 4], 0, 0.012 + k * 0.036, z);
        box(pile, 0.094, 0.022, 0.024, PALE, 0, 0.018 + k * 0.036, z);
      }
    barrel(g, 0.245, -0.09, 0.012, 1.15);
    cyl(g, 0.036, 0.036, 0.006, WATER, 0.245, 0.13, -0.09, 8);
    cyl(g, 0.055, 0.042, 0.07, '#a8713d', -0.12, 0.012, 0.35, 9);
    cyl(g, 0.059, 0.057, 0.014, WOOD, -0.12, 0.07, 0.35, 9);
    for (let i = 0; i < 6; i++) ball(g, 0.022, i % 2 ? '#1f1917' : '#332a27', -0.12 + cos(i * 1.05) * 0.03, 0.09, 0.35 + sin(i * 1.05) * 0.03);
    strut(g, -0.035, 0.012, 0.32, -0.03, 0.2, 0.225, 0.013, WOOD_LIGHT);
    cbox(g, 0.055, 0.06, 0.012, WOOD, -0.029, 0.215, 0.218).rotation.x = -0.45;
    for (let i = 0; i < 8; i++) ball(g, 0.014, '#241c19', -0.2 + i * 0.045, 0.018, 0.235 + ((i * 5) % 4) * 0.02);
    way(g, 0.08, 0.46, 0.2);
  };

  /* ---------- Järngruva (1×1) ----------
     Rostrött berg med timrad gruvöppning, och en gruvlave med litet tak över schaktet där malmtunnan hissas upp. */
  MODELS.ironmine = g => {
    const RUST = ['#8f4a3c', '#a05640', '#7a3a32', '#b46848'];
    ground(g, '#a07a60', 331);
    const rand = seeded(332);
    for (const [x, y, z, r, h, i] of [
      [-0.275, 0, -0.275, 0.19, 0.4, 0],
      [-0.06, 0, -0.29, 0.17, 0.34, 2],
      [-0.4, 0, -0.03, 0.085, 0.27, 1],
      [-0.41, 0, 0.1, 0.07, 0.14, 2],
      [0.02, 0, -0.12, 0.075, 0.22, 3],
      [-0.28, 0.43, -0.29, 0.155, 0.18, 1],
      [-0.08, 0.36, -0.32, 0.125, 0.12, 0],
      [-0.29, 0.6, -0.31, 0.115, 0.11, 3],
      [0.17, 0, -0.39, 0.092, 0.24, 1],
      [0.32, 0, -0.4, 0.085, 0.17, 0],
      [0.425, 0, -0.33, 0.062, 0.24, 2],
      [0.45, 0, -0.2, 0.042, 0.1, 3],
      // Malmådror: mörka band mellan blocken
      [-0.28, 0.395, -0.285, 0.163, 0.04, 4],
      [-0.08, 0.335, -0.31, 0.142, 0.03, 4]
    ])
      rockBlock(g, rand, x, y, z, r, h, i === 4 ? '#56505c' : RUST[i], { taper: i === 4 ? 0.95 : 0.82 });
    // Gruvöppningen: timmerstöd i tre led in i mörkret
    const ax = -0.19,
      az = 0.05;
    box(g, 0.19, 0.235, 0.16, '#140d0a', ax, 0.012, az - 0.09);
    for (let i = 0; i < 3; i++) {
      const z = az - i * 0.03,
        k = 1 - i * 0.12;
      for (const s of [-1, 1]) strut(g, ax + s * 0.112 * k, 0.012, z, ax + s * 0.092 * k, 0.24 * k, z, 0.036, i ? '#3d2413' : WOOD);
      cbox(g, 0.27 * k, 0.038, 0.036, i ? '#4a2c17' : BEAM, ax, 0.25 * k, z);
    }
    // Tak av klovor med jord och sten på
    for (let i = 0; i < 6; i++)
      tag(cbox(g, 0.046, 0.02, 0.14, tone(WOOD_LIGHT, ((i % 3) - 1) * 0.03), ax + (i - 2.5) * 0.048, 0.283, az - 0.025), { snow: 0.9 }).rotation.x = 0.16;
    for (const [x, r, i] of [
      [-0.085, 0.036, 1],
      [-0.01, 0.026, 3],
      [0.07, 0.034, 0]
    ])
      ball(g, r, RUST[i], ax + x, 0.31, az - 0.06).rotation.set(x * 20, 1, 0);
    // Lykta på stolpen
    const L = group3(g, ax + 0.135, 0.16, az + 0.035);
    box(L, 0.01, 0.01, 0.05, IRON, 0, 0.055, -0.02);
    tag(box(L, 0.032, 0.042, 0.032, GLASS), { glow: 1.2 });
    box(L, 0.04, 0.01, 0.04, IRON, 0, 0.042);
    // Gången av plank ut ur gruvan, och skottkärran med malm
    for (const s of [-1, 1]) box(g, 0.036, 0.012, 0.4, WOOD_LIGHT, ax + s * 0.034, 0.012, az + 0.16);
    for (let i = 0; i < 5; i++) box(g, 0.13, 0.01, 0.024, WOOD, ax, 0.01, az + 0.0 + i * 0.085);
    const b = group3(g, ax, 0.022, 0.24, 0.08);
    disc(b, 0.036, 0.016, TIMBER, 0, 0.036, 0.12, 9).rotation.set(PI / 2, 0, PI / 2);
    for (const s of [-1, 1]) {
      strut(b, s * 0.014, 0.036, 0.125, s * 0.045, 0.085, -0.13, 0.013, WOOD);
      strut(b, s * 0.036, 0.075, -0.05, s * 0.038, 0, -0.06, 0.013, WOOD);
      box(b, 0.012, 0.045, 0.13, WOOD_LIGHT, s * 0.047, 0.066, 0.015);
    }
    box(b, 0.095, 0.012, 0.13, WOOD, 0, 0.062, 0.015);
    for (const z of [-0.05, 0.08]) box(b, 0.1, 0.045, 0.012, WOOD_LIGHT, 0, 0.066, z);
    for (let i = 0; i < 6; i++) ball(b, 0.026, RUST[i % 4], ((i % 2) - 0.5) * 0.04, 0.112 + (i === 5) * 0.012, 0.015 + (((i / 2) | 0) - 1) * 0.034).rotation.set(i, i * 2, 0);
    // Schaktet: knuttimrad krage kring ett svart hål
    const sx = 0.26,
      sz = -0.1,
      q = 0.13;
    box(g, q * 2, 0.012, q * 2, '#140d0a', sx, 0.013, sz);
    for (let k = 0; k < 3; k++) {
      const y = 0.012 + k * 0.032,
        c = [WOOD, '#8a5a30', '#7a4c28'][k];
      for (const s of [-1, 1]) {
        box(g, q * 2 + 0.07, 0.03, 0.034, c, sx, y, sz + s * q);
        box(g, 0.034, 0.03, q * 2 + 0.07, tone(c, 0.03), sx + s * q, y + 0.012, sz);
      }
    }
    // Laven: fyra lutande ben med kryss, hissvals med vev och spåntak
    const TOP_Y = 0.66,
      leg = (a, c, y) => {
        const t = y / TOP_Y;
        return [sx + a * (0.165 - 0.075 * t), y, sz + c * (0.155 - 0.07 * t)];
      };
    for (const a of [-1, 1])
      for (const c of [-1, 1]) {
        strut(g, ...leg(a, c, 0.012), ...leg(a, c, TOP_Y), 0.034, TIMBER);
        const f = leg(a, c, 0.012);
        box(g, 0.06, 0.02, 0.06, STONE_DARK, f[0], 0.006, f[2]);
      }
    for (const a of [-1, 1]) {
      strut(g, ...leg(a, -1, 0.14), ...leg(a, 1, 0.33), 0.016, WOOD);
      strut(g, ...leg(a, 1, 0.14), ...leg(a, -1, 0.33), 0.016, WOOD);
      strut(g, ...leg(a, -1, 0.36), ...leg(a, 1, 0.36), 0.028, TIMBER);
      strut(g, ...leg(-1, a, TOP_Y - 0.012), ...leg(1, a, TOP_Y - 0.012), 0.032, TIMBER);
      strut(g, ...leg(a, -1, TOP_Y - 0.012), ...leg(a, 1, TOP_Y - 0.012), 0.032, TIMBER);
    }
    // Valsen med rep och vev
    const VY = 0.54;
    for (const a of [-1, 1]) strut(g, ...leg(a, -1, VY - 0.035), ...leg(a, 1, VY - 0.035), 0.026, TIMBER);
    cyl(g, 0.034, 0.034, 0.24, WOOD_LIGHT, sx, VY - 0.12, sz, 8).rotation.z = PI / 2;
    for (let i = 0; i < 4; i++) cyl(g, 0.041, 0.041, 0.02, ROPE, sx - 0.034 + i * 0.022, VY - 0.01, sz, 8).rotation.z = PI / 2;
    for (const a of [-1, 1]) {
      strut(g, sx + a * 0.12, VY, sz, sx + a * 0.15, VY, sz, 0.016, IRON);
      strut(g, sx + a * 0.15, VY, sz, sx + a * 0.15, VY - 0.045, sz + a * 0.04, 0.014, IRON);
      strut(g, sx + a * 0.15, VY - 0.045, sz + a * 0.04, sx + a * 0.19, VY - 0.045, sz + a * 0.04, 0.016, WOOD_LIGHT);
    }
    tileRows(group3(g, sx, 0, sz), 0.24, 0.22, 0.14, TOP_Y, '#4d545e', WOOD, { over: 0.05, rows: 3, cols: 5 });
    tag(box(g, 0.356, 0.042, 0.056, '#59616c', sx, TOP_Y + 0.149, sz), { snow: 0.9 });
    const rope = mover(g, 'rope', sx, VY - 0.03, sz);
    box(rope, 0.01, 1, 0.01, ROPE, 0, -1);
    rope.scale.y = CRANE_DROP.ironmine[0];
    // Malmtunnan
    const load = mover(g, 'load', sx, VY - 0.25, sz);
    for (const a of [-1, 1]) strut(load, 0, 0.005, 0, a * 0.05, -0.05, 0, 0.009, IRON);
    cyl(load, 0.056, 0.043, 0.085, '#8a5a30', 0, -0.135, 0, 9);
    for (const y of [-0.125, -0.07]) cyl(load, 0.0575, 0.054, 0.014, IRON, 0, y, 0, 9);
    for (let i = 0; i < 4; i++) ball(load, 0.026, RUST[i], cos(i * 1.57) * 0.024, -0.048, sin(i * 1.57) * 0.024);
    // Skrädbänk: malmen slås sönder på en sten, och högen med skrädd malm intill
    box(g, 0.1, 0.05, 0.085, '#8f8a86', 0.0, 0.012, 0.25).rotation.y = 0.3;
    ball(g, 0.026, RUST[3], 0.005, 0.075, 0.25);
    strut(g, 0.03, 0.068, 0.235, 0.09, 0.02, 0.3, 0.012, WOOD_LIGHT);
    cbox(g, 0.03, 0.03, 0.045, IRON, 0.03, 0.075, 0.235);
    tag(cone(g, 0.085, 0.07, RUST[2], -0.385, 0.012, 0.36, 7), { snow: 0.5 });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.03 + (i % 3) * 0.027;
      ball(g, 0.022 + (i % 2) * 0.006, i % 4 === 3 ? '#5d5661' : RUST[i % 4], -0.385 + cos(a) * r, 0.08 - r * 0.6, 0.36 + sin(a) * r).rotation.set(i, a, 0);
    }
    tool(g, -0.03, 0.09, -0.045, 0.2, 0.0, true);
    way(g, -0.04, 0.46, 0.2);
  };

  Object.assign(HEIGHT, { quarry: 1.05, charcoal: 0.7, ironmine: 0.95 });
  for (const type of ['quarry', 'charcoal', 'ironmine']) {
    BUILD_LOOK[type] = { ownGround: true };
    TURNED_SOURCES.add(type);
    GROWS_UP.add(type); // fyller rutan, så den växer bara på höjden
  }
}
