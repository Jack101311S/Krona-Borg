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

  Object.assign(HEIGHT, { quarry: 1.05 });
  for (const type of ['quarry']) {
    BUILD_LOOK[type] = { ownGround: true };
    TURNED_SOURCES.add(type);
    GROWS_UP.add(type); // fyller rutan, så den växer bara på höjden
  }
}
