'use strict';
// 3D: veteåkern, äppelgården och fårhagen. Måtten är i rutor och modellerna ritar sin egen mark (ownGround).
// Kännetecken: vete i höga ryggar med kärvar, äppelträd kring en skruvpress, och ett lågt kalkstenshus med högt vasstak.
{
  const { sin, cos, PI } = Math;
  const GRASS = '#8dbb4c',
    SOIL = '#8a5f34',
    SOIL_LIGHT = '#a37543',
    STALK = '#d9ab3e',
    STRAW = '#dcb04a',
    EARS = ['#f3cc55', '#eabb3c', '#f8da78'],
    WICKER = '#94744a',
    LIME = '#d2cdbd',
    SEDGE = '#a58f62',
    TRAIL = '#b99a62';

  /* ---------- Delar ---------- */
  // Litet ax, blad eller äpple: åtta sidor, så att många får plats
  const bead = (p, r, h, color, x, y, z, fx) => {
    const m = mesh(p, geo('bead', () => new THREE.OctahedronGeometry(1)), color, x, y, z);
    m.scale.set(r, h, r);
    return fx ? tag(m, fx) : m;
  };
  // Veteax: spetsig strut utan botten, bara fyra trianglar
  const ear = (p, h, color, x, y, z, fx, r = 0.017) => {
    const m = tag(mesh(p, geo('ear', () => new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0)), color, x, y, z), fx);
    m.scale.set(r, h, r);
    return m;
  };
  const sway = { sway: 0.1, base: 0.05, snow: 0.5 };
  // Gärdesgård: par av störar med långa, lutande slanor emellan
  function polefence(p, x1, z1, x2, z2, rand) {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.19)), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    const at = (a, side) => [x1 + ux * a - uz * side, z1 + uz * a + ux * side];
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const [x, z] = at((i * len) / n, s * 0.014);
      strut(p, x, 0, z, x + (rand() - 0.5) * 0.012, 0.135 + rand() * 0.03, z, 0.014, WOOD);
    }
    for (let i = 0; i < n * 2; i++) {
      const a = (i * len) / (n * 2), b = Math.min(len, a + 0.27), [xa, za] = at(a, 0), [xb, zb] = at(b, 0);
      strut(p, xa, 0.025, za, xb, 0.025 + ((b - a) / 0.27) * 0.095, zb, 0.013, tone('#a08a6c', (rand() - 0.5) * 0.08));
    }
  }
  // Flätat staket: käppar med fyra varv vidjor
  function wattle(p, x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 0.115)), g = group3(p, x1, 0, z1, -Math.atan2(z2 - z1, x2 - x1)), s = len / n;
    for (let i = 0; i <= n; i++) box(g, 0.018, 0.14 + (i % 3) * 0.01, 0.018, WOOD, i * s, 0, 0);
    for (let k = 0; k < 4; k++) {
      const at = (i, y) => new THREE.Vector3(i * s, y, (i + k) % 2 ? 0.016 : -0.016), y = 0.014 + k * 0.03;
      for (let i = 0; i < n; i++) surf(g, [[at(i, y), at(i, y + 0.026)], [at(i + 1, y), at(i + 1, y + 0.026)]], tone(WICKER, (((i * 5 + k * 3) % 4) - 1.5) * 0.035), { double: true });
    }
  }
  // Kallmur av kalksten: mörk kärna, två skift och ojämn krön
  function drywall(p, x1, z1, x2, z2, rand) {
    const len = Math.hypot(x2 - x1, z2 - z1), g = group3(p, x1, 0, z1, -Math.atan2(z2 - z1, x2 - x1));
    box(g, len - 0.02, 0.1, 0.055, tone(LIME, -0.22), len / 2, 0, 0);
    for (let k = 0; k < 3; k++) {
      let a = 0;
      while (a < len - 0.02) {
        let w = Math.min(0.09 + rand() * 0.075, len - a);
        if (len - a - w < 0.06) w = len - a;
        const m = box(g, w - 0.007, k === 2 ? 0.026 + rand() * 0.024 : 0.046, 0.088 - k * 0.012 + rand() * 0.01, tone(LIME, (rand() - 0.55) * 0.13), a + w / 2, k * 0.05, 0);
        if (k === 2) tag(m, { snow: 0.85 }).rotation.y = (rand() - 0.5) * 0.14;
        a += w;
      }
    }
  }
  // Grästuva
  const tuft = (p, x, z, c = '#5f9434') => {
    for (const a of [-1, 0, 1]) strut(p, x + a * 0.012, 0.01, z, x + a * 0.028, 0.048 - Math.abs(a) * 0.012, z + a * 0.008, 0.009, c);
  };
  // Upptrampad mark: en form med mjuk kant genom punkterna
  const trail = (p, key, line, color) =>
    mesh(p, geo(key, () => {
      const shape = new THREE.Shape(new THREE.SplineCurve(line.map(([x, z]) => new THREE.Vector2(x, -z))).getPoints(28));
      return new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false }).rotateX(-PI / 2);
    }), color, 0, 0.0135, 0);

  /* ---------- Årstider ---------- */
  // Numret på utseendet är look + årstid × antal look, se variantFor i models.js. Hösten är 0, så att byggmenyn visar skörden.
  const AUTUMN = 0, WINTER = 1, SPRING = 2, SUMMER = 3;
  // Kråka med näbben mot +x
  function crow(p, x, y, z, ry) {
    const k = group3(p, x, y, z, ry);
    bead(k, 0.019, 0.034, '#23232a', 0, 0.018, 0).rotation.z = -1;
    bead(k, 0.015, 0.015, '#23232a', 0.026, 0.04, 0);
    strut(k, 0.036, 0.04, 0, 0.056, 0.036, 0, 0.008, '#4d4d55');
    strut(k, -0.02, 0.012, 0, -0.055, 0.002, 0, 0.014, '#23232a');
  }

  /* ---------- Veteåker ---------- */
  // Kärve: strån knutna på mitten, med ax upptill
  function sheaf(p, x, y, z, tiltX, tiltZ, s = 1) {
    const g = group3(p, x, y, z);
    g.rotation.set(tiltX, 0, tiltZ);
    g.scale.setScalar(s);
    lathe(g, [[0.036, 0], [0.019, 0.075], [0.04, 0.15]], STRAW, 0, 0, 0, 6);
    cyl(g, 0.023, 0.023, 0.014, '#a8742a', 0, 0.068, 0, 6);
    for (let i = 0; i < 7; i++) {
      const a = i * 1.047, k = i ? 1 : 0;
      ear(g, 0.07, EARS[i % 3], cos(a) * 0.027 * k, 0.135 + (1 - k) * 0.015, sin(a) * 0.027 * k, { snow: 0.6 }, 0.02).rotation.set(sin(a) * 0.4 * k, 0, -cos(a) * 0.4 * k);
    }
  }
  // Skyl: fyra kärvar som stöder varandra
  function stook(p, x, z, ry = 0) {
    const g = group3(p, x, 0.03, z, ry);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) sheaf(g, a * 0.048, 0, b * 0.04, -b * 0.24, a * 0.27, 0.95);
  }
  const ROWS = [-0.34, -0.17, 0, 0.17, 0.34];
  const RIPE = { stalk: STALK, ears: EARS, k: 1 }, GREEN = { stalk: '#7da83a', ears: ['#a4cf4c', '#93c043', '#b8da62'], k: 0.86 };
  // En rygg med vete från x1 till x2, mogen eller grön
  function wheat(g, z, x1, x2, rand, { stalk, ears, k: high } = RIPE) {
    const n = Math.max(1, Math.round((x2 - x1) / 0.076)), s = (x2 - x1) / n;
    for (let i = 0; i < n; i++) {
      const x = x1 + (i + 0.5) * s, h = (0.09 + rand() * 0.022) * high, d = 0.04 + rand() * 0.006, c = tone(stalk, (rand() - 0.5) * 0.035);
      const V = (u, y, q) => new THREE.Vector3(x + u * s, y, z + q);
      surf(g, [-0.5, 0.5].map(u => [V(u, 0.02, d - 0.008), V(u, 0.03 + h, d), V(u, 0.03 + h, -d), V(u, 0.02, 0.008 - d)]), c, sway);
      // Strån längs sidorna och ax överst
      for (let k = 0; k < 4; k++) {
        const q = k < 2 ? 1 : -1;
        ear(g, (0.112 + rand() * 0.02) * high, tone(ears[(i + k) % 3], -0.05), x + ((k % 2) - 0.5) * 0.5 * s + (rand() - 0.5) * 0.01, 0.022, z + q * (d - 0.007), sway, 0.0125).rotation.set(q * 0.13, 0, (rand() - 0.5) * 0.12);
      }
      for (let k = 0; k < 7; k++) {
        const u = ((k % 4) - (k < 4 ? 1.5 : 1)) * 0.25 * s + (rand() - 0.5) * 0.012, q = k < 4 ? 0.026 : -0.02;
        ear(g, 0.062 + rand() * 0.022, ears[(i * 2 + k) % 3], x + u, 0.012 + h + rand() * 0.012, z + q, sway).rotation.set(q * 11 + (rand() - 0.5) * 0.3, rand(), (rand() - 0.5) * 0.5);
      }
    }
    // Gavlarna på ryggen
    for (const x of [x1, x2]) box(g, 0.006, 0.1 * high, 0.074, stalk, x, 0.025, z);
  }
  // Stubb där vetet är skuret
  function stubble(g, z, x1, x2, rand) {
    for (let x = x1 + 0.03; x < x2; x += 0.055) for (const q of [-0.025, 0.025]) tag(cone(g, 0.009, 0.035 + rand() * 0.012, STRAW, x + rand() * 0.02, 0.028, z + q, 3), { snow: 0.4 });
  }
  // Späda skott i två rader på en rygg
  function sprouts(g, z, x1, x2, rand) {
    for (let x = x1 + 0.02; x < x2; x += 0.043) for (const q of [-0.026, 0.026]) for (const s of [-1, 1])
      ear(g, 0.034 + rand() * 0.018, rand() < 0.5 ? '#7cc142' : '#92d255', x + rand() * 0.014, 0.028, z + q, { sway: 0.1, base: 0.04, snow: 0.3 }, 0.009).rotation.z = s * (0.35 + rand() * 0.2);
  }
  // Årder: krokigt träd med bill, styre och dragstång, längs x
  function ard(p, x, z, ry) {
    const g = group3(p, x, 0.02, z, ry);
    sweep(g, [[-0.1, 0.025], [0, 0.055], [0.12, 0.11], [0.3, 0.1]], () => 0.026, WOOD);
    strut(g, -0.02, 0.05, 0, -0.16, 0.19, 0, 0.02, WOOD_LIGHT);
    strut(g, -0.155, 0.185, -0.035, -0.155, 0.185, 0.035, 0.016, WOOD_LIGHT);
    strut(g, -0.1, 0.028, 0, 0.0, 0.008, 0, 0.034, IRON);
    strut(g, 0.29, 0.1, -0.09, 0.29, 0.1, 0.09, 0.02, WOOD_LIGHT);
    strut(g, 0.24, 0.1, 0.01, 0.25, 0, 0.03, 0.014, WOOD);
  }
  function wheatCart(g, loaded) {
    const c = group3(g, -0.2, 0.02, -0.25, 0.1);
    c.scale.setScalar(0.92);
    cartBed(c, 0.3, 0.16, 0.085, 0.05);
    for (const s of [-1, 1]) {
      spokeWheel(c, 0, 0.075, s * 0.105, 0.075);
      strut(c, 0.14, 0.095, s * 0.05, 0.32, 0.03, s * 0.05, 0.016, BEAM);
    }
    box(c, 0.02, 0.02, 0.2, BEAM, 0, 0.066, 0);
    strut(c, 0.27, 0.052, -0.06, 0.27, 0.052, 0.06, 0.014, BEAM);
    if (loaded) for (const [x, y, z, r] of [[-0.02, 0.135, -0.045, -1.5], [-0.02, 0.135, 0.045, -1.5], [0.06, 0.14, 0, 1.5], [-0.05, 0.185, 0.01, -1.4]]) sheaf(c, x - Math.sign(-r) * 0.07, y, z, 0, r, 1);
    else tag(box(c, 0.27, 0.012, 0.13, WOOD_LIGHT, 0, 0.106, 0), { snow: 0.95 });
  }
  MODELS.farm = (g, anim, mask, variant = 0) => {
    const look = variant % 3, season = Math.floor(variant / 3), white = season === WINTER || season === SPRING ? 0.9 : 0.3;
    const rand = seeded(311 + look * 17);
    tag(box(g, 1, 0.014, 1, GRASS), { snow: white });
    tag(box(g, 0.93, 0.005, 0.89, season === SPRING ? tone(SOIL, -0.05) : SOIL, 0, 0.0135, 0), { snow: season === WINTER ? 0.6 : 0.3 });
    // Hur långt varje rygg är skuren: [från, till] är det som står kvar
    const ALL = ROWS.map(() => [-0.45, 0.45]);
    const stand = season !== AUTUMN ? ALL : look === 0 ? [...ALL.slice(0, 3), [-0.45, 0.06], [-0.45, -0.04]] : look === 2 ? [[0.1, 0.45], [0.02, 0.45], ...ALL.slice(2)] : ALL;
    ROWS.forEach((z, j) => {
      tag(box(g, 0.92, 0.012, 0.115, season === SPRING ? tone(SOIL_LIGHT, -0.06) : SOIL_LIGHT, 0, 0.018, z), { snow: season === WINTER ? 0.92 : 0.3 });
      const [a, b] = stand[j];
      // Fågelskrämman står mitt i den mellersta ryggen
      const parts = look === 1 && j === 2 ? [[-0.45, -0.07], [0.13, 0.45]] : [[a, b]];
      for (const [x1, x2] of parts) {
        if (season === AUTUMN) wheat(g, z, x1, x2, rand);
        else if (season === SUMMER) wheat(g, z, x1, x2, rand, GREEN);
        else if (season === WINTER) stubble(g, z, x1, x2, rand);
        else sprouts(g, z, x1, look === 0 && j > 2 ? -0.02 : look === 2 && j > 3 ? 0.08 : x2, rand);
      }
      if (a > -0.45) stubble(g, z, -0.45, a, rand);
      if (b < 0.45) stubble(g, z, b, 0.45, rand);
    });
    polefence(g, -0.485, -0.47, 0.485, -0.47, rand);
    group3(g, 0, 0, 0.45).userData.door = 0.16; // härifrån går stigen till vägen
    // Åkerrenen: tuvor, tussilago på våren, vallmo och blåklint på sommaren och hösten
    for (let i = 0; i < 9; i++) {
      const x = -0.44 + i * 0.11 + rand() * 0.03;
      if (Math.abs(x) < 0.1) continue;
      if (i % 3 === 0) tuft(g, x, 0.473);
      else if (season !== WINTER) {
        const h = 0.04 + rand() * 0.02;
        box(g, 0.006, h, 0.006, '#5f9434', x, 0.012, 0.47);
        bead(g, 0.016, 0.011, season === SPRING ? '#f3cf3a' : i % 3 === 1 ? '#d8392b' : '#4a6fd0', x, 0.016 + h, 0.47, { snow: 0.5 });
      }
    }
    if (look === 0 && season === SPRING) {
      ard(g, 0.16, 0.25, 0.1);
    } else if (look === 0 && season === WINTER) {
      crow(g, 0.2, 0.03, 0.17, 2.6);
      crow(g, 0.05, 0.03, 0.34, 0.4);
      crow(g, -0.291, 0.15, -0.465, 3.1);
    } else if (look === 0 && season === AUTUMN) {
      stook(g, 0.3, 0.18, 0.2);
      stook(g, 0.1, 0.35, 0.5);
      stook(g, 0.36, 0.36, -0.3);
      // En skära och en kärve som väntar på att resas
      sheaf(g, 0.19, 0.05, 0.255, 0, -1.45, 0.9);
    } else if (look === 1) {
      // Fågelskrämma med en kråka på armen
      const c = group3(g, 0.03, 0, 0, 0.12);
      box(c, 0.024, 0.34, 0.024, WOOD, 0, 0.02, 0);
      box(c, 0.32, 0.02, 0.02, WOOD, 0, 0.262, 0);
      cyl(c, 0.042, 0.08, 0.14, '#b8452f', 0, 0.15, 0, 7);
      cyl(c, 0.055, 0.058, 0.014, WOOD, 0, 0.2, 0, 7);
      box(c, 0.05, 0.05, 0.012, '#5f7fae', 0.02, 0.215, 0.05).rotation.z = 0.2;
      for (const s of [-1, 1]) {
        cbox(c, 0.1, 0.05, 0.05, '#b8452f', s * 0.08, 0.27, 0);
        for (let i = 0; i < 4; i++) strut(c, s * 0.13, 0.27, 0, s * 0.178, 0.25 + i * 0.013, (i % 2 - 0.5) * 0.03, 0.009, EARS[i % 3]);
      }
      ball(c, 0.045, '#ead8a8', 0, 0.335, 0, 1);
      for (const s of [-1, 1]) box(c, 0.01, 0.012, 0.008, '#33231a', s * 0.017, 0.335, 0.041);
      cyl(c, 0.078, 0.082, 0.012, '#a87f3a', 0, 0.36, 0, 9);
      cone(c, 0.05, 0.075, '#b98f48', 0, 0.37, 0, 7).rotation.z = 0.12;
      crow(c, -0.13, 0.272, 0, 0.5);
      // Blommor inne bland vetet
      if (season === AUTUMN || season === SUMMER) for (let i = 0; i < 9; i++) bead(g, 0.016, 0.012, i % 2 ? '#4a6fd0' : '#d8392b', -0.38 + i * 0.095, (season === SUMMER ? 0.142 : 0.152) + rand() * 0.02, [-0.255, 0.255, 0.085][i % 3] + 0.02, sway);
    } else if (look === 2 && season === AUTUMN) {
      // Kärra med kärvar, och en skyl som väntar
      wheatCart(g, true);
      stook(g, -0.38, -0.2, 0.4);
    } else if (look === 2 && season === WINTER) wheatCart(g, false);
    else if (look === 2 && season === SPRING) {
      // Utsäde i säckar och en såkorg
      sackAt(g, 0.24, 0.34, '#e3d4ae', 0.03);
      sackAt(g, 0.35, 0.35, '#d6c294', 0.03);
      basket(g, 0.14, 0.35, 0.03, '#e6c05a', 6);
    }
  };

  /* ---------- Äppelgård ---------- */
  const TREES = [[-0.74, -0.24, 1], [-0.25, -0.22, 1.08], [0.24, -0.25, 1], [0.74, -0.22, 1.1], [0.1, 0.19, 0.88], [0.74, 0.22, 0.86]];
  // Äppelträd: kluven, knotig stam. Kala grenar på vintern, blom på våren, grön krona med kart på sommaren och äpplen på hösten.
  function appleTree(g, x, z, s, i, season) {
    const t = group3(g, x, 0.012, z, i * 1.3), leaf = tone('#4f9a37', ((i * 3) % 4 - 1.5) * 0.018), wind = { snow: 0.7, sway: 0.03, base: 0.2 };
    t.scale.setScalar(s);
    cyl(t, 0.028, 0.044, 0.15, '#6f4c30', 0, 0, 0, 7);
    for (const [a, b] of [[0.1, 0.025], [-0.09, 0.05], [0.026, 0.1]]) strut(t, 0, 0.13, 0, a, 0.27, b, 0.028, '#6f4c30');
    if (season === WINTER) {
      const twig = (a, b, t) => tag(strut(g2, ...a, ...b, t, '#6f4c30'), { snow: 0.95 }), g2 = t;
      for (const [k, [a, b]] of [[0.1, 0.025], [-0.09, 0.05], [0.026, 0.1], [0, -0.06]].entries()) {
        const n = Math.hypot(a, b), u = a / n, v = b / n, y = 0.27 + (k === 3) * 0.02;
        if (k === 3) twig([0, 0.13, 0], [a, y, b], 0.026);
        const tip = [a + u * 0.07, y + 0.1, b + v * 0.07];
        twig([a, y, b], tip, 0.018);
        twig([a, y, b], [a * 0.5 - v * 0.05, y + 0.15, b * 0.5 + u * 0.05], 0.016);
        for (const q of [-1, 1]) {
          twig(tip, [tip[0] + (u * 0.4 - v * q) * 0.055, tip[1] + 0.055, tip[2] + (v * 0.4 + u * q) * 0.055], 0.01);
          twig([a + u * 0.03, y + 0.045, b + v * 0.03], [a + u * 0.09 - v * q * 0.06, y + 0.06, b + v * 0.09 + u * q * 0.06], 0.01);
        }
      }
      return;
    }
    const lobes = [[0, 0.41, 0, 0.145, 0.03], [0.115, 0.33, 0.03, 0.115, 0], [-0.105, 0.34, 0.06, 0.115, 0.015], [0.03, 0.315, 0.115, 0.105, -0.01]];
    for (const [a, y, b, r, c] of lobes) {
      const m = tag(ball(t, r, season === SPRING ? tone(['#f7dfe4', '#f3cdd7', '#fbeef0'][i % 3], c * 0.5) : tone(leaf, c), a, y, b, 1), wind);
      m.scale.y = 0.88;
      m.rotation.set(a * 9, i + b * 7, 0);
    }
    // Äpplen, kart och knoppar sitter där en stråle från kronans mitt går ut ur det yttersta klotet
    for (let k = 0; k < (season === SPRING ? 14 : 10); k++) {
      const a = k * 2.4 + i, up = -0.25 + ((k * 7) % 10) * 0.095, d = new THREE.Vector3(cos(a), up, sin(a)).normalize();
      let far = 0.1;
      for (const [x, y, z, r] of lobes) {
        const c = new THREE.Vector3(x, (y - 0.35) / 0.88, z), along = c.dot(d), h = r * r - c.lengthSq() + along * along;
        if (h > 0) far = Math.max(far, along + Math.sqrt(h));
      }
      const at = [d.x * far, 0.35 + d.y * far * 0.88, d.z * far], fx = { snow: 0.3, sway: 0.03, base: 0.2 };
      if (season === AUTUMN) tag(ball(t, 0.023, k % 5 === 4 ? '#eab63a' : k % 2 ? '#e0301f' : '#c9261c', ...at), fx);
      else if (season === SUMMER) bead(t, 0.013, 0.013, k % 3 ? '#a9c94e' : '#c3d765', ...at, fx);
      else bead(t, 0.024, 0.017, k % 2 ? '#6fae45' : '#fffafa', ...at, fx);
    }
    // Fallfrukt på hösten, kronblad på våren
    if (season === SPRING) for (let k = 0; k < 7; k++) box(t, 0.018, 0.004, 0.014, k % 2 ? '#fbeef0' : '#f3cdd7', cos(k * 2.4) * (0.07 + k * 0.022), 0.003, sin(k * 2.4) * (0.07 + k * 0.022)).rotation.y = k;
    if (season === AUTUMN) for (let k = 0; k < 4; k++) bead(t, 0.016, 0.015, k % 2 ? '#d9301f' : '#eab63a', cos(k * 1.9 + i) * (0.1 + k * 0.03), 0.014, sin(k * 1.9 + i) * (0.1 + k * 0.03));
  }
  // Skruvpress, i bruk på hösten: ribbad korg mellan två stolpar, träskruv med handtag och ett ämbar för musten
  function applePress(p, x, z, busy) {
    const g = group3(p, x, 0.012, z);
    box(g, 0.4, 0.05, 0.27, STONE_MID);
    for (let i = 0; i < 4; i++) box(g, 0.37, 0.03, 0.058, tone(WOOD_LIGHT, ((i % 3) - 1) * 0.03), 0, 0.05, (i - 1.5) * 0.061);
    for (const s of [-1, 1]) {
      box(g, 0.05, 0.4, 0.06, WOOD, s * 0.165, 0.05, 0);
      strut(g, s * 0.165, 0.33, 0, s * 0.09, 0.41, 0, 0.026, WOOD);
      for (const q of [-1, 1]) strut(g, s * 0.165, 0.2, 0, s * 0.165, 0.07, q * 0.11, 0.024, WOOD);
    }
    tag(box(g, 0.45, 0.07, 0.085, tone(WOOD, 0.03), 0, 0.4, 0), { snow: 0.9 });
    // Korgen med krossade äpplen
    cyl(g, 0.088, 0.088, busy ? 0.1 : 0.03, busy ? '#c98a3c' : '#7a5232', 0, 0.085, 0, 12);
    for (let i = 0; i < 12; i++) box(g, 0.024, 0.125, 0.012, i % 2 ? '#b98048' : '#a8713d', sin((i * PI) / 6) * 0.095, 0.08, cos((i * PI) / 6) * 0.095).rotation.y = (i * PI) / 6;
    for (const y of [0.1, 0.17]) cyl(g, 0.106, 0.106, 0.012, IRON, 0, y, 0, 12);
    cyl(g, 0.08, 0.08, 0.024, BEAM, 0, 0.215, 0, 10);
    // Skruven med gängor
    cyl(g, 0.02, 0.02, 0.3, WOOD_LIGHT, 0, 0.235, 0, 7);
    for (let i = 0; i < 8; i++) if (i < 4 || i > 5) cyl(g, 0.029, 0.029, 0.011, '#c08a52', 0, 0.29 + i * 0.03, 0, 7).rotation.z = 0.16;
    cyl(g, 0.036, 0.036, 0.04, BEAM, 0, 0.525, 0, 7);
    const h = strut(g, -0.17, 0.545, 0.06, 0.17, 0.545, -0.06, 0.02, WOOD_LIGHT);
    tag(h, { snow: 0.6 });
    // Pip och ämbar med must
    strut(g, 0.03, 0.078, 0.12, 0.03, 0.06, 0.185, 0.026, WOOD);
    cyl(g, 0.056, 0.046, 0.055, WOOD_LIGHT, 0.03, 0, 0.21, 9);
    cyl(g, 0.058, 0.055, 0.01, IRON, 0.03, 0.03, 0.21, 9);
    if (busy) tag(cyl(g, 0.048, 0.048, 0.004, '#d9962c', 0.03, 0.053, 0.21, 9), { snow: 0 });
  }
  // Halmkupor för bin på en bänk under ett litet tak
  function skeps(p, x, z, ry) {
    const g = group3(p, x, 0.012, z, ry);
    for (const s of [-1, 1]) {
      box(g, 0.02, 0.23, 0.02, WOOD, s * 0.17, 0, -0.05);
      box(g, 0.02, 0.19, 0.02, WOOD, s * 0.17, 0, 0.055);
    }
    box(g, 0.37, 0.02, 0.13, WOOD_LIGHT, 0, 0.06, 0);
    for (let i = 0; i < 5; i++) tag(cbox(g, 0.076, 0.016, 0.2, tone('#9a9284', ((i % 3) - 1) * 0.03), (i - 2) * 0.08, 0.222, 0), { snow: 0.9 }).rotation.x = 0.36;
    for (const q of [-0.105, 0, 0.105]) {
      lathe(g, [[0.043, 0], [0.046, 0.03], [0.036, 0.065], [0.013, 0.086], [0, 0.088]], '#dcb154', q, 0.08, 0, 8);
      cyl(g, 0.0475, 0.0475, 0.007, '#b98a3a', q, 0.107, 0, 8);
      box(g, 0.018, 0.014, 0.01, '#33231a', q, 0.082, 0.042);
    }
  }
  function ladder(p, x1, y1, z1, x2, y2, z2, wide = 0.036) {
    for (const s of [-1, 1]) strut(p, x1 + s * wide, y1, z1, x2 + s * wide * 0.7, y2, z2, 0.013, WOOD_LIGHT);
    for (let i = 1; i < 8; i++) {
      const k = i / 8, w = wide * (1 - k * 0.3), x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k, z = z1 + (z2 - z1) * k;
      strut(p, x - w, y, z, x + w, y, z, 0.01, WOOD_LIGHT);
    }
  }
  MODELS.orchard = (g, anim, mask, season = 0) => {
    const GATE = -0.14, harvest = season === AUTUMN;
    tag(box(g, 2, 0.014, 1, '#86b548'), { snow: season === WINTER || season === SPRING ? 0.9 : 0.3 });
    trail(g, 'appleTrail', [[-0.25, 0.48], [-0.28, 0.4], [-0.4, 0.42], [-0.72, 0.4], [-0.82, 0.24], [-0.7, 0.05], [-0.4, -0.02], [-0.1, 0], [0.4, -0.03], [0.44, 0.03], [0.1, 0.04], [-0.12, 0.12], [-0.06, 0.32], [-0.03, 0.48]], TRAIL);
    wattle(g, -0.965, -0.465, 0.965, -0.465);
    wattle(g, -0.965, -0.465, -0.965, 0.465);
    wattle(g, 0.965, -0.465, 0.965, 0.465);
    wattle(g, -0.965, 0.465, GATE - 0.13, 0.465);
    wattle(g, GATE + 0.13, 0.465, 0.965, 0.465);
    // Grindstolpar med ett snidat äpple på tvärbjälken
    for (const s of [-1, 1]) box(g, 0.032, 0.3, 0.032, WOOD, GATE + s * 0.13, 0, 0.465);
    box(g, 0.34, 0.03, 0.036, WOOD, GATE, 0.3, 0.465);
    for (const s of [-1, 1]) strut(g, GATE + s * 0.13, 0.23, 0.465, GATE + s * 0.06, 0.305, 0.465, 0.018, WOOD);
    tag(ball(g, 0.034, '#d9301f', GATE, 0.36, 0.465, 1), { snow: 0.4 });
    strut(g, GATE, 0.385, 0.465, GATE + 0.008, 0.417, 0.465, 0.01, WOOD);
    bead(g, 0.022, 0.009, '#5fa83c', GATE + 0.026, 0.406, 0.465);
    group3(g, GATE, 0, 0.465).userData.door = 0.18;
    TREES.forEach(([x, z, s], i) => appleTree(g, x, z, s, i, season));
    applePress(g, -0.55, 0.17, harvest);
    skeps(g, 0.42, 0.33, -0.12);
    barrel(g, -0.84, 0.14, 0.012, 1.1);
    barrel(g, -0.86, 0.27, 0.012, 1);
    if (harvest) {
      ladder(g, 0.29, 0.012, -0.02, 0.26, 0.36, -0.13);
      basket(g, -0.3, 0.27, 0.014, '#d9301f', 6);
      basket(g, 0.4, 0, 0.014, '#d9301f', 6);
      crate(g, -0.79, 0.385, 0.08, 0.014, 0.2);
      for (let i = 0; i < 4; i++) bead(g, 0.02, 0.02, i % 2 ? '#d9301f' : '#eab63a', -0.805 + (i % 2) * 0.034, 0.092, 0.37 + (i > 1) * 0.03);
    } else if (season === SPRING) {
      // Vårblommor i gräset
      for (let i = 0; i < 12; i++) {
        const x = -0.9 + ((i * 7) % 12) * 0.16, z = i % 2 ? -0.4 + (i % 3) * 0.03 : 0.38 - (i % 3) * 0.03;
        if (z > 0 && x < 0.62) continue;
        box(g, 0.006, 0.035, 0.006, '#5f9434', x, 0.012, z);
        bead(g, 0.015, 0.012, i % 3 ? '#f3cf3a' : '#fffaf0', x, 0.052, z);
      }
    } else if (season === WINTER) {
      crow(g, 0.24, 0.142, 0.462, 3.0);
      crow(g, 0.02, 0.012, -0.05, 0.6);
    }
    for (const [x, z] of [[-0.5, -0.3], [0, -0.33], [0.49, -0.3], [0.52, 0.12], [0.9, 0.02], [-0.02, 0.4], [0.62, 0.42]]) tuft(g, x, z);
  };

  /* ---------- Fårhage ---------- */
  const FLEECE = { white: '#f5f1e6', cream: '#e8dfca', grey: '#9a9691', dark: '#4d4641' };
  // Får längs x med huvudet mot +x. Utegångsfår från Gotland: mörka ben och ansikten, baggen har krökta horn.
  function sheep(p, x, z, ry, wool, { graze = false, ram = false, s = 1, lie = false } = {}) {
    const g = group3(p, x, lie ? -0.03 : 0.014, z, ry), skin = wool === FLEECE.dark ? '#2b2522' : '#4a403a';
    g.scale.setScalar(LIFE_SCALE * s);
    tag(ball(g, 0.078, wool, 0, 0.115, 0, 1), { snow: 0.3 }).scale.set(1.38, 0.95, 0.98);
    for (const [a, y, b, r] of [[0.07, 0.135, 0, 0.052], [-0.075, 0.13, 0, 0.055], [0.03, 0.15, 0.04, 0.044], [-0.03, 0.152, -0.036, 0.046], [0.045, 0.105, -0.05, 0.043], [-0.05, 0.103, 0.048, 0.045], [0, 0.17, 0.004, 0.042]])
      tag(ball(g, r, tone(wool, ((a * 100) % 3) * 0.008), a, y, b), { snow: 0.3 }).rotation.set(a * 30, b * 40, 0);
    ball(g, 0.022, wool, -0.125, 0.12, 0);
    if (!lie) for (const [a, b] of [[0.055, 0.035], [0.065, -0.035], [-0.065, 0.035], [-0.055, -0.035]]) box(g, 0.017, 0.07, 0.017, skin, a, 0, b);
    const h = group3(g, graze ? 0.125 : 0.13, graze ? 0.075 : 0.165, 0);
    h.rotation.z = graze ? -1.05 : -0.4;
    tube(h, [[-0.03, 0, 0.026, 0.026], [0.005, 0, 0.03, 0.026], [0.045, -0.004, 0.02, 0.017], [0.058, -0.005, 0.012, 0.012]], skin, 6);
    ball(h, 0.03, wool, -0.014, 0.018, 0);
    for (const q of [-1, 1]) {
      box(h, 0.009, 0.009, 0.005, '#f0e8d0', 0.02, 0.004, q * 0.0235);
      strut(h, -0.004, 0.008, q * 0.024, -0.016, -0.002, q * 0.055, 0.014, skin);
      if (ram) mesh(h, geo('ramHorn', () => new THREE.TorusGeometry(0.03, 0.01, 4, 9, PI * 1.55).rotateZ(-0.6)), '#d8c69c', -0.012, 0.014, q * 0.038).rotation.y = q * 0.25;
    }
  }
  // Vallhund som sitter och vaktar, nosen mot +x
  function dog(p, x, z, ry) {
    const g = group3(p, x, 0.014, z, ry), C = '#3a2f2a', W = '#f1ece0';
    g.scale.setScalar(LIFE_SCALE);
    tube(g, [[-0.05, 0.03, 0.03, 0.028], [-0.025, 0.055, 0.036, 0.03], [0.012, 0.1, 0.028, 0.025], [0.025, 0.125, 0.018, 0.018]], C, 6);
    strut(g, 0.028, 0.055, 0, 0.022, 0.105, 0, 0.03, W);
    for (const q of [-1, 1]) {
      strut(g, 0.03, 0.08, q * 0.015, 0.036, 0, q * 0.016, 0.013, W);
      strut(g, -0.045, 0.012, q * 0.028, 0.008, 0.006, q * 0.03, 0.018, C);
      cone(g, 0.011, 0.024, C, 0.022, 0.158, q * 0.015, 4);
    }
    ball(g, 0.027, C, 0.03, 0.143, 0);
    strut(g, 0.044, 0.138, 0, 0.074, 0.13, 0, 0.02, W);
    box(g, 0.009, 0.009, 0.01, '#15100c', 0.077, 0.126, 0);
    strut(g, -0.06, 0.018, 0, -0.105, 0.012, 0.025, 0.018, C);
  }
  // Lambhus: låga kalkstensväggar och ett högt, valmat tak av vass i tjocka varv
  function lambHouse(g, X, Z, w, d, rand) {
    const H = 0.24, F = Z + d / 2;
    box(g, w - 0.03, H, d - 0.03, tone(LIME, -0.2), X, 0.01, Z);
    for (let k = 0; k < 5; k++) for (const [len, side] of [[w, 0], [d, 1], [w, 2], [d, 3]]) {
      const n = Math.round(len / 0.125), s = len / n, r = group3(g, X, 0, Z, (side * PI) / 2);
      for (let i = 0; i < n; i++) {
        const u = -len / 2 + (i + 0.5) * s;
        if (side === 0 && Math.abs(u) < 0.1) continue;
        box(r, s - 0.007, 0.046, 0.03, tone(LIME, (rand() - 0.45) * 0.12), u + (k % 2 ? 0.012 : -0.012) * (i > 0 && i < n - 1), 0.012 + k * 0.05, (side % 2 ? w : d) / 2 - 0.012 + rand() * 0.006);
      }
    }
    // Dörröppning med karm, halvdörr och ett lamm som tittar ut
    box(g, 0.19, 0.21, 0.012, '#241710', X, 0.012, F + 0.002);
    for (const s of [-1, 1]) box(g, 0.026, 0.215, 0.04, WOOD, X + s * 0.1, 0.01, F + 0.004);
    box(g, 0.25, 0.028, 0.045, WOOD, X, 0.212, F + 0.004);
    const leaf = group3(g, X - 0.095, 0.02, F + 0.02, -1.95);
    for (let i = 0; i < 4; i++) box(leaf, 0.042, 0.15, 0.014, tone(WOOD_LIGHT, ((i % 3) - 1) * 0.03), 0.024 + i * 0.045, 0, 0);
    for (const y of [0.03, 0.11]) box(leaf, 0.18, 0.016, 0.022, WOOD, 0.09, y, 0);
    sheep(g, X + 0.025, F + 0.045, -1.35, FLEECE.white, { s: 0.68 });
    // Taket: varje varv sticker ut lite över det under
    const RISE = 0.47, OVER = 0.055, N = 5, hx = w / 2 + OVER, hz = d / 2 + OVER, ridge = (w - d) / 2 + 0.05, y0 = H - 0.02;
    const at = k => [ridge + (hx - ridge) * Math.pow(1 - k, 1.12), hz * Math.pow(1 - k, 1.12), y0 + RISE * k];
    for (let k = 0; k < N; k++) {
      const [ax, az, ay] = at(k / N), [bx, bz, by] = at((k + 1) / N), lip = 0.03;
      const P = (u, side, x, y, z) => side === 0 ? new THREE.Vector3(u * x, y, z) : side === 1 ? new THREE.Vector3(x, y, -u * z) : side === 2 ? new THREE.Vector3(-u * x, y, -z) : new THREE.Vector3(-x, y, u * z);
      for (let side = 0; side < 4; side++) {
        const n = Math.max(2, Math.round(((side % 2 ? az : ax) * 2) / 0.12));
        for (let i = 0; i < n; i++) {
          const jag = (rand() - 0.5) * 0.014, c = tone(SEDGE, (rand() - 0.5) * 0.05 - (k % 2) * 0.022);
          surf(group3(g, X, 0, Z), [i / n, (i + 1) / n].map(v => v * 2 - 1).map(u => [
            P(u, side, ax - 0.03, ay - lip + jag, az - 0.03), P(u, side, ax + 0.024, ay - lip + jag, az + 0.024), P(u, side, ax + 0.016, ay + 0.014, az + 0.016), P(u, side, bx, by + 0.01, bz)
          ]), c, { snow: 0.9 });
        }
      }
    }
    const top = y0 + RISE;
    tag(tube(group3(g, X, top + 0.004, Z), [[-ridge - 0.03, -0.012, 0.028, 0.034], [-ridge + 0.03, 0.006, 0.038, 0.044], [0, 0.002, 0.036, 0.042], [ridge - 0.03, 0.006, 0.038, 0.044], [ridge + 0.03, -0.012, 0.028, 0.034]], tone(SEDGE, -0.08), 8), { snow: 0.9 });
    for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) strut(g, X + i * ridge * 0.72, top + 0.075, Z - s * 0.025, X + i * ridge * 0.72, top - 0.05, Z + s * 0.09, 0.015, WOOD);
  }
  function juniper(g, x, z, s) {
    for (const [a, b, r, h, c] of [[0, 0, 0.055, 0.3, 0], [0.055, 0.025, 0.042, 0.2, 0.03], [-0.045, 0.035, 0.04, 0.16, -0.02]])
      lathe(g, [[r * 0.6 * s, 0], [r * s, h * 0.3 * s], [r * 0.75 * s, h * 0.65 * s], [0, h * s]], tone('#4a7a4a', c), x + a * s, 0.012, z + b * s, 7).userData.fx = { snow: 0.7, sway: 0.03, base: 0.05 };
  }
  // [x, z, vridning, ull, val]. De sista två är små.
  const FLOCK = [
    [0.36, -0.05, 0.4, 'white', { graze: true }], [0.62, 0.28, 2.5, 'white', {}], [0.05, 0.28, -0.5, 'grey', { graze: true }], [-0.5, 0.36, 0.3, 'cream', { graze: true }],
    [0.58, -0.42, 3.5, 'cream', { graze: true }], [0.24, 0.6, 0.35, 'dark', { ram: true, s: 1.12 }], [-0.3, 0.62, 2.9, 'white', { lie: true }],
    [-0.62, 0.55, -0.6, 'dark', { s: 0.62 }], [0.44, 0.2, 1, 'white', { s: 0.62 }]
  ];
  MODELS.pasture = g => {
    const rand = seeded(733), GATE = 0.52, E = 0.945, HX = -0.4, HZ = -0.5;
    box(g, 2, 0.014, 2, '#9abf5a');
    trail(g, 'sheepTrail', [[0.4, 1], [0.38, 0.78], [0.2, 0.42], [-0.1, 0.16], [-0.42, 0.06], [-0.55, -0.12], [-0.52, -0.26], [-0.27, -0.26], [-0.18, -0.12], [0.1, 0], [0.42, 0.32], [0.6, 0.7], [0.64, 1]], '#b7b877');
    drywall(g, -0.99, -E, 0.99, -E, rand);
    drywall(g, -E, -E + 0.05, -E, E - 0.05, rand);
    drywall(g, E, -E + 0.05, E, E - 0.05, rand);
    drywall(g, -0.99, E, GATE - 0.15, E, rand);
    drywall(g, GATE + 0.15, E, 0.99, E, rand);
    // Led av slanor, öppen inåt
    for (const s of [-1, 1]) box(g, 0.036, 0.2, 0.036, WOOD, GATE + s * 0.15, 0, E - 0.01);
    const leaf = group3(g, GATE + 0.145, 0, E - 0.04, 1.85);
    for (const y of [0.035, 0.08, 0.125]) box(leaf, 0.27, 0.016, 0.014, WOOD_LIGHT, 0.14, y, 0);
    strut(leaf, 0.02, 0.04, 0, 0.26, 0.13, 0, 0.014, WOOD_LIGHT);
    box(leaf, 0.018, 0.14, 0.02, WOOD, 0.27, 0.012, 0);
    group3(g, GATE, 0, E).userData.door = 0.2;

    lambHouse(g, HX, HZ, 0.74, 0.46, rand);
    for (const [x, z, ry, wool, o] of FLOCK) sheep(g, x, z, ry, FLEECE[wool], o);
    dog(g, 0.77, 0.47, 2.9);

    // Klippbänk med sax och ull i korgar
    const b = group3(g, 0.2, 0.012, -0.66, -0.15);
    box(b, 0.3, 0.022, 0.13, WOOD_LIGHT, 0, 0.075, 0);
    for (const s of [-1, 1]) for (const q of [-1, 1]) strut(b, s * 0.12, 0.08, q * 0.045, s * 0.135, 0, q * 0.06, 0.016, WOOD);
    for (const [x, y, z, r] of [[-0.06, 0.115, 0, 0.045], [-0.1, 0.11, 0.02, 0.032], [-0.02, 0.11, -0.01, 0.036]]) ball(b, r, FLEECE.white, x, y, z);
    for (const s of [-1, 1]) strut(b, 0.06, 0.103, s * 0.008, 0.125, 0.103, s * 0.02, 0.01, IRON);
    for (const [x, z, c] of [[0.42, -0.78, FLEECE.white], [0.55, -0.76, FLEECE.grey], [0.03, -0.8, FLEECE.cream]]) {
      cyl(g, 0.075, 0.055, 0.085, '#b98a4e', x, 0.012, z, 9);
      cyl(g, 0.079, 0.079, 0.012, '#8a6236', x, 0.086, z, 9);
      for (let i = 0; i < 4; i++) ball(g, 0.042, c, x + cos(i * 1.57) * 0.032 * (i < 3), 0.105 + (i === 3) * 0.028, z + sin(i * 1.57) * 0.032 * (i < 3));
    }
    // Vattenho huggen i sten
    box(g, 0.32, 0.075, 0.15, STONE_MID, -0.66, 0.012, 0.02);
    box(g, 0.26, 0.006, 0.092, WATER, -0.66, 0.084, 0.02);
    juniper(g, 0.8, -0.74, 1.25);
    juniper(g, -0.8, 0.77, 1);
    juniper(g, 0.79, 0.66, 0.8);
    for (const [x, z, r] of [[-0.68, 0.8, 0.05], [0.8, -0.56, 0.055], [0.7, -0.62, 0.032], [-0.8, 0.28, 0.04]]) tag(ball(g, r, tone(LIME, -0.03), x, r * 0.5, z), { snow: 0.8 }).rotation.set(x * 9, z * 9, 0);
    for (const [x, z] of [[0.75, 0.02], [0.18, -0.35], [-0.1, 0.45], [-0.75, 0.42], [0.02, 0.8], [-0.45, 0.8], [0.4, -0.55], [-0.24, 0.3]]) {
      tuft(g, x, z, '#6f9a3a');
      if (x > 0) bead(g, 0.012, 0.01, '#fbf6e6', x + 0.05, 0.03, z + 0.03);
    }
  };

  Object.assign(HEIGHT, { farm: 0.45, orchard: 0.75, pasture: 0.8 });
  for (const type of ['farm', 'orchard', 'pasture']) BUILD_LOOK[type] = { ownGround: true };
  for (const type of ['farm', 'orchard', 'pasture']) GROWS_UP.add(type); // fyller sina rutor, så de växer bara på höjden
  VARIANTS.farm = 3;
  SEASONAL.add('farm').add('orchard');

  /* ---------- Var man arbetar ---------- */
  // Bönderna står i fårorna, vända mot en rygg. Skylar, kärra och fågelskrämma undviks.
  WORK_SPOTS.farm = (rnd, kind) => {
    const variant = kind % 3;
    const z = [-0.255, -0.085, 0.085, 0.255][Math.floor(rnd() * 4)];
    let x = -0.36 + rnd() * 0.72;
    if (variant === 0 && z > 0 && x > -0.06) x = -0.36 + rnd() * 0.3;
    if (variant === 2 && z < -0.2 && x < 0.16) x = 0.18 + rnd() * 0.2;
    if (variant === 2 && z < 0 && z > -0.2 && x < 0) x = 0.05 + rnd() * 0.3;
    if (variant === 1 && Math.abs(z) < 0.1 && Math.abs(x - 0.03) < 0.16) x = 0.22 + rnd() * 0.14;
    return { x, z, ax: x, az: z + (rnd() < 0.5 ? -0.085 : 0.085) };
  };
  // Plockarna står vid ett träd, mustaren vid pressen: [x, z, dit man tittar]
  const PICK = [[-0.74, -0.05, -0.74, -0.24], [-0.24, -0.03, -0.25, -0.22], [0.12, -0.08, 0.24, -0.25], [0.7, -0.02, 0.74, -0.22], [0.02, 0.36, 0.1, 0.19], [0.6, 0.12, 0.74, 0.22], [-0.33, 0.13, -0.55, 0.17]];
  WORK_SPOTS.orchard = rnd => {
    const [x, z, ax, az] = PICK[Math.floor(rnd() * PICK.length)];
    return { x, z, ax, az };
  };
  // Herdarna står på fria platser intill ett får, eller vid klippbänken
  const HERD = [[0.3, 0.12, 0], [0.76, 0.14, 1], [0.02, 0.1, 2], [-0.47, 0.2, 3], [0.42, -0.3, 4], [0.1, 0.5, 5], [-0.28, 0.45, 6]];
  WORK_SPOTS.pasture = rnd => {
    const i = Math.floor(rnd() * (HERD.length + 1));
    if (i === HERD.length) return { x: 0.2, z: -0.49, ax: 0.2, az: -0.66 };
    const [x, z, k] = HERD[i];
    return { x, z, ax: FLOCK[k][0], az: FLOCK[k][1] };
  };
}
