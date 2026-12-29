'use strict';
// 3D: människor och Vitaliebröder.

/* ---------- Människor ---------- */

// Allt ligger i en egen funktion så att namnen inte krockar med resten av modulen.
const { syncFigures, selectRing, people } = (() => {
  /* Varje figur är några få nät: bål, huvud, två armar, två ben och det hen håller i.
     Delarna slås ihop med färgen i hörnen, så att alla figurer delar ett material.
     Figuren tittar åt +z och har sin högra sida åt -x.
     Armvinkel (rotation.x): 0 = hänger, -PI/2 = rakt fram, -PI = rakt upp.
     Redskapens vinkel anges mot kroppen: 0 = uppåt, PI/2 = framåt, PI = nedåt. */
  const skinMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const HIP = 0.095;
  const NECK = 0.125;          // över höften
  const SHOULDER_X = 0.066;
  const SHOULDER_Y = 0.108;    // över höften
  const HAND = -0.093;         // under axeln

  /* ----- Delar ----- */
  const tmpColor = new THREE.Color();
  function paint(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    flat.deleteAttribute('uv');
    if (rx) flat.rotateX(rx);
    if (ry) flat.rotateY(ry);
    if (rz) flat.rotateZ(rz);
    flat.translate(x, y, z);
    tmpColor.set(color);
    const n = flat.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) tmpColor.toArray(colors, i * 3);
    flat.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return flat;
  }
  // x, y, z är delens mitt
  const B = (w, h, d, c, x, y, z, rx, ry, rz) => paint(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  const C = (rt, rb, h, seg, c, x, y, z, rx, ry, rz) => paint(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z, rx, ry, rz);
  const K = (r, h, seg, c, x, y, z, rx, ry, rz) => paint(new THREE.ConeGeometry(r, h, seg), c, x, y, z, rx, ry, rz);
  function S(r, c, x, y, z, sx = 1, sy = 1, sz = 1, detail = 0) {
    const g = new THREE.IcosahedronGeometry(r, detail);
    g.scale(sx, sy, sz);
    return paint(g, c, x, y, z);
  }

  // Halvklot för hjälmar och mössor, med underkanten i y så att ansiktet syns
  function D(r, c, x, y, z, sx = 1, sy = 1, sz = 1) {
    const g = new THREE.SphereGeometry(r, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(sx, sy, sz);
    return paint(g, c, x, y, z);
  }

  const shapes = new Map();
  function shape(key, parts) {
    if (!shapes.has(key)) {
      const list = parts();
      shapes.set(key, mergeFigureGeo(list));
      for (const g of list) g.dispose();
    }
    return shapes.get(key);
  }

  const WOOD = '#8a5a2b', DARKWOOD = '#5b3a1c', STEEL = '#dbe3ec', IRON = '#6b7280', GOLD = '#f2c230', LEATHER = '#6b4423';
  const SKINS = ['#fcd9b6', '#f1c27d', '#e8b48a', '#fbd0a8'];
  const HAIRS = ['#6b3f1d', '#2b1d12', '#d9a441', '#a8481c'];

  // rival: en annan spelares soldater går i rött
  function roleColors(role, shirt, rival) {
    if (rival) return { shirt: role === 'sword' ? '#7d858f' : '#8f2d24', sleeve: role === 'sword' ? '#7d858f' : '#5e3a2a', pants: '#3a2f2a', boot: '#241a14', badge: '#a82a20' };
    if (role === 'sword') return { shirt: '#9aa5b1', sleeve: '#9aa5b1', pants: '#3f4756', boot: '#2b2118', badge: '#2f55b8' };
    if (role === 'archer') return { shirt: '#3b7a3f', sleeve: '#8a6a3f', pants: '#5a4630', boot: '#33261a' };
    if (role === 'enemy') return { shirt: '#26282c', sleeve: '#33363b', pants: '#8a8271', boot: '#1c1713' };
    const pants = { v0: '#6b5234', v6: '#3f4a33', v7: '#4b4a46', v3: '#5a4a42', v5: '#6a6258', v1: '#35385c' }[role] || '#4a4038';
    const own = { v6: '#a63d2f', v7: '#7b7468', v2: '#47608f', tavern: '#8c3b52', fireman: '#a8322a' }[role] || shirt;
    return { shirt: own, sleeve: own, pants, boot: '#3a2a1c' };
  }

  const legGeo = c => shape(`leg${c.pants}${c.boot}`, () => [
    B(0.035, 0.068, 0.038, c.pants, 0, -0.032, 0),
    B(0.041, 0.03, 0.056, c.boot, 0, -0.08, 0.008),
    B(0.043, 0.01, 0.042, c.boot, 0, -0.063, 0)
  ]);

  const armGeo = (role, c, skin) => shape(`arm${role}${c.sleeve}${skin}`, () => {
    const parts = [
      S(0.024, c.sleeve, 0, -0.004, 0),
      C(0.019, 0.022, 0.062, 6, c.sleeve, 0, -0.033, 0),
      C(0.015, 0.014, 0.024, 6, skin, 0, -0.072, 0),
      S(0.019, skin, 0, HAND, 0)
    ];
    if (role === 'sword') parts.push(S(0.031, STEEL, 0, 0.002, 0, 1, 0.75, 1), C(0.019, 0.018, 0.026, 6, IRON, 0, -0.07, 0));
    if (role === 'archer') parts.push(C(0.019, 0.018, 0.028, 6, LEATHER, 0, -0.069, 0));
    if (role === 'enemy') parts.push(C(0.021, 0.02, 0.026, 6, '#e6dcc2', 0, -0.066, 0));
    return parts;
  });

  const torsoGeo = (role, c) => shape(`torso${role}${c.shirt}${c.badge || ''}`, () => {
    const parts = [
      C(0.043, 0.056, 0.118, 8, c.shirt, 0, 0.062, 0),
      C(0.056, 0.064, 0.034, 8, c.shirt, 0, -0.004, 0),     // tunikans fåll
      C(0.0575, 0.0585, 0.018, 8, LEATHER, 0, 0.026, 0),    // bälte
      B(0.022, 0.018, 0.008, GOLD, 0, 0.026, 0.058),
      C(0.02, 0.022, 0.018, 6, SKINS[0], 0, 0.124, 0)       // hals
    ];
    const apron = (color, top = 0.095) => parts.push(
      B(0.068, top, 0.008, color, 0, top / 2 - 0.016, 0.058, -0.08),
      B(0.008, 0.04, 0.008, color, -0.024, 0.098, 0.046, -0.25),
      B(0.008, 0.04, 0.008, color, 0.024, 0.098, 0.046, -0.25)
    );
    if (role === 'sword') {
      parts.push(
        B(0.062, 0.12, 0.01, c.badge, 0, 0.045, 0.054, -0.09),
        B(0.062, 0.12, 0.01, c.badge, 0, 0.045, -0.054, 0.09),
        B(0.014, 0.06, 0.006, GOLD, 0, 0.072, 0.058, -0.09),
        B(0.042, 0.014, 0.006, GOLD, 0, 0.08, 0.058, -0.09),
        C(0.046, 0.05, 0.014, 8, STEEL, 0, 0.114, 0),
        B(0.018, 0.085, 0.022, DARKWOOD, 0.062, -0.006, -0.012, 0.5)  // skida
      );
    } else if (role === 'archer') {
      parts.push(
        B(0.018, 0.145, 0.008, LEATHER, 0, 0.064, 0.052, -0.08, 0, 0.65),
        C(0.025, 0.02, 0.11, 6, LEATHER, -0.014, 0.085, -0.07, 0, 0, 0.45),  // koger
        K(0.045, 0.05, 8, c.badge ? '#6d1f18' : '#2c5e31', 0, 0.1, -0.012)
      );
      for (const [x, y] of [[-0.044, 0.15], [-0.032, 0.158], [-0.052, 0.162]]) {
        parts.push(B(0.005, 0.034, 0.005, WOOD, x, y, -0.07, 0, 0, 0.45), B(0.013, 0.016, 0.004, '#f8fafc', x - 0.007, y + 0.016, -0.07, 0, 0, 0.45));
      }
    } else if (role === 'enemy') {
      // Vadderad jacka: lång, svart, med benvita stickningar och brett bälte
      parts.push(C(0.058, 0.074, 0.05, 8, '#26282c', 0, -0.022, 0), C(0.0745, 0.0755, 0.008, 8, '#e6dcc2', 0, -0.046, 0), C(0.0585, 0.0595, 0.022, 8, '#7a4a24', 0, 0.026, 0));
      for (const x of [-0.026, 0, 0.026]) parts.push(B(0.005, 0.085, 0.005, '#e6dcc2', x, 0.076, 0.05 - Math.abs(x) * 0.25, -0.1));
      for (const h of [0.056, 0.084]) parts.push(C(0.0535 - h * 0.09, 0.0545 - h * 0.09, 0.004, 8, '#4a4d52', 0, h, 0)); // vaddens sömmar
      parts.push(
        B(0.026, 0.02, 0.008, '#c9ccd0', 0, 0.026, 0.06), B(0.014, 0.01, 0.01, '#7a4a24', 0, 0.026, 0.061),
        S(0.022, LEATHER, -0.058, 0.004, 0.02), S(0.007, GOLD, -0.066, 0.008, 0.038),              // penningpung
        B(0.012, 0.06, 0.014, DARKWOOD, 0.058, -0.002, 0.026, 0.25), B(0.022, 0.007, 0.01, IRON, 0.058, 0.03, 0.034), // dolk
        C(0.03, 0.03, 0.012, 8, '#cbb98a', 0.02, 0.008, -0.066, Math.PI / 2), C(0.014, 0.014, 0.014, 8, '#26282c', 0.02, 0.008, -0.067, Math.PI / 2) // reprulle
      );
    } else if (role === 'v0') {
      parts.push(
        B(0.016, 0.09, 0.008, '#4d6b8f', -0.022, 0.078, 0.052, -0.1),
        B(0.016, 0.09, 0.008, '#4d6b8f', 0.022, 0.078, 0.052, -0.1),
        B(0.064, 0.045, 0.008, '#4d6b8f', 0, 0.048, 0.058, -0.08)
      );
    } else if (role === 'v3') {
      apron('#f8fafc');
    } else if (role === 'tavern') {
      apron('#e7dcc0', 0.07);
    } else if (role === 'v5') {
      apron('#efe9d8');
      parts.push(S(0.014, '#ffffff', 0.02, 0.05, 0.062, 1, 1, 0.3));
    } else if (role === 'v7') {
      apron(LEATHER, 0.085);
    } else if (role === 'fireman') {
      parts.push(
        B(0.02, 0.15, 0.008, '#e3c04a', 0, 0.064, 0.053, -0.08, 0, 0.65),
        C(0.048, 0.054, 0.016, 8, LEATHER, 0, 0.11, 0),
        B(0.075, 0.012, 0.09, '#e3c04a', 0, 0.004, 0)
      );
    } else if (role === 'v6') {
      parts.push(
        B(0.006, 0.09, 0.006, '#2b1d12', 0, 0.075, 0.052, -0.1),
        B(0.075, 0.006, 0.006, '#2b1d12', 0, 0.065, 0.053),
        B(0.022, 0.12, 0.008, LEATHER, 0, 0.064, -0.052, 0.08, 0, 0.6)
      );
    } else if (role === 'v1') {
      parts.push(
        B(0.026, 0.108, 0.008, '#7c2d5e', -0.03, 0.062, 0.051, -0.1),
        B(0.026, 0.108, 0.008, '#7c2d5e', 0.03, 0.062, 0.051, -0.1),
        S(0.026, LEATHER, 0.062, 0.016, 0.014),
        S(0.007, GOLD, 0, 0.09, 0.052)
      );
    } else if (role === 'v2') {
      parts.push(C(0.047, 0.052, 0.04, 8, IRON, 0, 0.098, 0), B(0.03, 0.03, 0.008, GOLD, 0, 0.065, 0.054));
    } else {
      parts.push(C(0.03, 0.048, 0.018, 8, '#efe3c4', 0, 0.117, 0));
    }
    return parts;
  });

  const headGeo = (role, variant) => shape(`head${role}.${variant}`, () => {
    const skin = SKINS[variant], hair = HAIRS[role === 'enemy' ? (variant % 2 ? 3 : 2) : (variant + 1) % 4];
    const y = 0.045; // huvudets mitt över nacken
    const parts = [
      S(0.048, skin, 0, y, 0, 1, 1, 0.96, 1),
      B(0.009, 0.012, 0.006, '#1f1308', -0.017, y + 0.003, 0.046),
      B(0.009, 0.012, 0.006, '#1f1308', 0.017, y + 0.003, 0.046),
      B(0.011, 0.014, 0.012, skin, 0, y - 0.01, 0.049)
    ];
    const hairBack = () => parts.push(S(0.046, hair, 0, y + 0.012, -0.015, 1.08, 1, 1));
    const beard = (color, s = 1) => parts.push(
      S(0.027 * s, color, 0, y - 0.03, 0.03, 1.25, 1, 0.8),
      B(0.034 * s, 0.008, 0.008, color, 0, y - 0.019, 0.05)
    );
    if (role === 'sword') {
      parts.push(
        D(0.055, STEEL, 0, y + 0.017, -0.003, 1, 0.95, 1),
        C(0.057, 0.057, 0.012, 10, IRON, 0, y + 0.02, -0.003),
        B(0.011, 0.034, 0.008, IRON, 0, y + 0.006, 0.054),
        B(0.012, 0.04, 0.05, IRON, -0.047, y - 0.004, -0.006),
        B(0.012, 0.04, 0.05, IRON, 0.047, y - 0.004, -0.006),
        B(0.013, 0.036, 0.062, '#d9342b', 0, y + 0.08, -0.014, -0.25)
      );
    } else if (role === 'archer') {
      hairBack();
      parts.push(
        K(0.062, 0.078, 8, '#2f6b34', 0, y + 0.058, -0.012, -0.32),
        C(0.062, 0.064, 0.012, 8, '#285a2c', 0, y + 0.026, -0.006, -0.12),
        B(0.007, 0.07, 0.018, '#f43f5e', 0.042, y + 0.072, -0.02, -0.6, 0, -0.25)
      );
    } else if (role === 'enemy') {
      const COWL = ['#2f4f4a', '#2f4f4a', '#e6dcc2', '#2f4f4a'][variant];
      // Struthätta runt hals och axlar
      parts.push(C(0.05, 0.078, 0.036, 8, COWL, 0, y - 0.06, -0.002));
      if (variant === 1 || variant === 3) {
        parts.push(S(0.056, COWL, 0, y + 0.008, -0.014, 1.04, 1.08, 1, 1), K(0.022, 0.11, 6, COWL, 0, y + 0.012, -0.088, -2.1));
      } else hairBack();
      if (variant === 0 || variant === 3) parts.push( // järnhatt med brett brätte
        C(0.056, 0.092, 0.018, 12, '#8d959e', 0, y + 0.03, -0.002),
        C(0.0925, 0.0925, 0.005, 12, '#6b7280', 0, y + 0.021, -0.002),
        C(0.0575, 0.0575, 0.01, 12, LEATHER, 0, y + 0.042, -0.002),
        B(0.005, 0.05, 0.008, LEATHER, -0.044, y - 0.012, 0.02), B(0.005, 0.05, 0.008, LEATHER, 0.044, y - 0.012, 0.02),
        D(0.056, '#a3abb4', 0, y + 0.034, -0.002, 1, 0.9, 1)
        );
      if (variant === 2) parts.push( // knuten duk
        S(0.052, COWL, 0, y + 0.02, -0.008, 1.04, 0.86, 1.02, 1), K(0.016, 0.05, 5, COWL, 0.014, y + 0.002, -0.066, -2.3),
        C(0.0545, 0.0545, 0.009, 10, '#26282c', 0, y + 0.024, -0.006),
        B(0.022, 0.018, 0.006, '#1c1713', 0.017, y + 0.003, 0.049), B(0.05, 0.005, 0.005, '#1c1713', 0.012, y + 0.013, 0.047, 0, 0, 0.25)); // lapp för ögat
      if (variant === 1) parts.push(S(0.03, '#e6dcc2', 0, y - 0.028, 0.026, 1.2, 0.8, 0.8)); // halsduk för munnen
      if (variant !== 1) beard(hair, variant === 2 ? 1.2 : 1);
    } else if (role === 'v0') {
      hairBack();
      parts.push(
        C(0.088, 0.092, 0.01, 10, '#f2cc3a', 0, y + 0.034, -0.004, -0.1),
        C(0.035, 0.05, 0.038, 8, '#f2cc3a', 0, y + 0.056, -0.006, -0.1),
        C(0.049, 0.051, 0.011, 8, '#b3392f', 0, y + 0.044, -0.005, -0.1)
      );
    } else if (role === 'v3') {
      hairBack();
      parts.push(
        C(0.043, 0.041, 0.034, 8, '#f8fafc', 0, y + 0.048, -0.004),
        S(0.047, '#ffffff', 0, y + 0.076, -0.008, 1.1, 0.7, 1.1, 1)
      );
      if (variant % 2) beard(hair);
    } else if (role === 'v5') {
      hairBack();
      beard('#e5e1d8');
      parts.push(
        D(0.054, '#e9e2cf', 0, y + 0.017, -0.004, 1, 0.75, 1),
        K(0.025, 0.055, 6, '#e9e2cf', 0.012, y + 0.056, -0.034, -1.1)
      );
    } else if (role === 'v6') {
      hairBack();
      beard(hair, 1.15);
      parts.push(
        D(0.055, '#2f6b34', 0, y + 0.018, -0.004, 1, 0.8, 1),
        B(0.05, 0.008, 0.03, '#245427', 0, y + 0.03, 0.05, 0.12)
      );
    } else if (role === 'fireman') {
      // Läderhjälm med kam och brett nackskydd
      if (variant % 2) beard(hair);
      parts.push(
        D(0.056, '#7a2c1e', 0, y + 0.017, -0.004, 1, 1, 1),
        C(0.062, 0.074, 0.01, 10, '#5b2117', 0, y + 0.018, -0.012, -0.12),
        B(0.012, 0.022, 0.09, GOLD, 0, y + 0.07, -0.006),
        B(0.026, 0.03, 0.008, GOLD, 0, y + 0.04, 0.047, -0.35)
      );
    } else if (role === 'v7') {
      beard(hair);
      parts.push(
        D(0.055, '#8a6a42', 0, y + 0.017, -0.004, 1, 0.85, 1),
        C(0.056, 0.056, 0.012, 8, LEATHER, 0, y + 0.02, -0.005)
      );
    } else if (role === 'v2') {
      hairBack();
      parts.push(
        C(0.072, 0.076, 0.01, 10, IRON, 0, y + 0.027, -0.002),
        D(0.052, STEEL, 0, y + 0.028, -0.002, 1, 0.82, 1),
        S(0.011, '#dc2626', 0, y + 0.074, -0.004)
      );
    } else if (role === 'v1') {
      hairBack();
      parts.push(
        C(0.067, 0.07, 0.013, 10, '#7c2d5e', 0, y + 0.034, -0.004, -0.14),
        S(0.049, '#933873', 0, y + 0.05, -0.012, 1.15, 0.62, 1.15, 1),
        B(0.007, 0.065, 0.016, '#fbbf24', -0.048, y + 0.078, -0.022, -0.7, 0, 0.3)
      );
      if (variant > 1) beard(hair, 0.8);
    } else if (role === 'tavern') {
      hairBack();
      beard(hair, 1.2);
    } else if (variant % 2) {
      // Huvudduk och fläta
      parts.push(
        S(0.052, ['#e11d48', '#0ea5e9'][variant >> 1], 0, y + 0.018, -0.012, 1.05, 0.95, 1.02, 1),
        S(0.02, hair, 0, y - 0.025, -0.052),
        S(0.015, hair, 0, y - 0.052, -0.056)
      );
    } else {
      hairBack();
      parts.push(S(0.043, hair, 0, y + 0.03, -0.002, 1.08, 0.65, 1.05));
      if (variant === 2) beard(hair);
    }
    return parts;
  });

  /* ----- Redskap, med greppet i origo och skaftet uppåt (+y) ----- */
  const shaft = (from, to, color = WOOD, r = 0.0075) => C(r, r, to - from, 5, color, 0, (from + to) / 2, 0);
  const TOOLS = {
    sword: () => [
      shaft(-0.022, 0.018, DARKWOOD, 0.008),
      S(0.011, GOLD, 0, -0.027, 0),
      B(0.017, 0.011, 0.06, GOLD, 0, 0.022, 0),
      B(0.008, 0.135, 0.023, STEEL, 0, 0.094, 0),
      K(0.0125, 0.032, 4, STEEL, 0, 0.177, 0)
    ],
    falchion: () => [
      shaft(-0.022, 0.018, DARKWOOD, 0.008), B(0.015, 0.011, 0.05, IRON, 0, 0.022, 0),
      B(0.008, 0.08, 0.022, STEEL, 0, 0.066, 0), B(0.008, 0.062, 0.034, STEEL, 0, 0.13, 0.005), B(0.008, 0.026, 0.018, STEEL, 0, 0.168, 0.012, 0.5)
    ],
    boathook: () => [
      shaft(-0.13, 0.26, '#8a5a2b', 0.008), K(0.014, 0.06, 4, STEEL, 0, 0.288, 0),
      B(0.055, 0.013, 0.011, IRON, -0.026, 0.235, 0), B(0.013, 0.05, 0.011, IRON, -0.05, 0.215, 0)
    ],
    axe: () => [
      shaft(-0.04, 0.17),
      B(0.017, 0.028, 0.034, IRON, 0, 0.148, 0.014),
      B(0.011, 0.058, 0.022, STEEL, 0, 0.146, 0.04)
    ],
    pick: () => [
      shaft(-0.04, 0.17),
      B(0.021, 0.025, 0.04, IRON, 0, 0.162, 0),
      K(0.012, 0.065, 5, '#aab4c0', 0, 0.156, 0.047, Math.PI / 2 + 0.2),
      K(0.012, 0.065, 5, '#aab4c0', 0, 0.156, -0.047, -Math.PI / 2 - 0.2)
    ],
    hoe: () => [
      shaft(-0.07, 0.2),
      B(0.02, 0.018, 0.026, IRON, 0, 0.196, 0.008),
      B(0.058, 0.012, 0.05, STEEL, 0, 0.19, 0.038, 0.55)
    ],
    shovel: () => [
      shaft(-0.06, 0.15),
      B(0.058, 0.065, 0.012, '#b98a52', 0, 0.178, 0),
      B(0.008, 0.065, 0.022, '#a87942', -0.029, 0.178, 0.006),
      B(0.008, 0.065, 0.022, '#a87942', 0.029, 0.178, 0.006),
      S(0.02, '#fbf7ea', 0, 0.185, -0.012, 1.1, 1.2, 0.6)
    ],
    peel: () => [
      shaft(-0.04, 0.15),
      B(0.064, 0.072, 0.009, '#c59a63', 0, 0.18, 0),
      S(0.025, '#d98a2b', 0, 0.184, -0.02, 1.2, 1, 0.75)
    ],
    spear: () => [
      shaft(-0.115, 0.24, DARKWOOD, 0.007),
      C(0.011, 0.011, 0.012, 6, GOLD, 0, 0.238, 0),
      K(0.017, 0.062, 4, STEEL, 0, 0.274, 0),
      B(0.004, 0.036, 0.048, '#d9342b', 0, 0.205, -0.028)
    ],
    // Fiskespö med lina och flöte, och herdestav med krök
    rod: () => [
      shaft(-0.07, 0.3, '#8a6a3a', 0.0055),
      C(0.0015, 0.0015, 0.12, 4, '#e5e7eb', 0, 0.36, 0),
      S(0.009, '#ef4444', 0, 0.425, 0)
    ],
    crook: () => [
      shaft(-0.09, 0.27, '#7a5a2e', 0.0075),
      B(0.012, 0.012, 0.05, '#7a5a2e', 0, 0.272, 0.02),
      B(0.012, 0.032, 0.012, '#7a5a2e', 0, 0.255, 0.044)
    ],
    mug: () => [
      C(0.022, 0.02, 0.045, 8, WOOD, 0, 0.014, 0.012),
      C(0.0225, 0.0225, 0.007, 8, IRON, 0, 0.012, 0.012),
      S(0.021, '#fffbea', 0, 0.04, 0.012, 1, 0.6, 1)
    ]
  };

  /* ----- Det som hålls i vänster hand ----- */
  const OFFHAND = {
    shield: (color = '#2f55b8') => [
      B(0.092, 0.075, 0.012, color, 0, 0.015, 0),
      K(0.065, 0.058, 4, color, 0, -0.051, 0, Math.PI, Math.PI / 4),
      B(0.1, 0.012, 0.016, STEEL, 0, 0.056, 0),
      B(0.014, 0.1, 0.006, GOLD, 0, -0.004, 0.009),
      B(0.064, 0.014, 0.006, GOLD, 0, 0.018, 0.009)
    ],
    rivalShield: () => OFFHAND.shield('#a82a20'),
    buckler: () => [
      C(0.052, 0.052, 0.012, 12, '#26282c', 0, 0, 0, Math.PI / 2), C(0.054, 0.054, 0.006, 12, '#8d959e', 0, 0, -0.004, Math.PI / 2),
      B(0.1, 0.016, 0.004, '#e6dcc2', 0, 0, 0.008), ...[0, 1, 2, 3, 4, 5].map(i => S(0.0055, '#c9ccd0', Math.cos(i * 1.047 + 0.52) * 0.042, Math.sin(i * 1.047 + 0.52) * 0.042, 0.007)), S(0.02, '#a3abb4', 0, 0, 0.012, 1, 1, 0.8)
    ],
    bow: () => [...bowLimbs(), B(0.0035, 0.152, 0.0035, '#f1f5f9', 0, 0, -0.047)],
    // Spänd båge med pil på strängen
    bowDrawn: () => [
      ...bowLimbs(),
      B(0.0035, 0.106, 0.0035, '#f1f5f9', 0, 0.038, -0.083, 0.77),
      B(0.0035, 0.106, 0.0035, '#f1f5f9', 0, -0.038, -0.083, -0.77),
      B(0.006, 0.006, 0.17, '#e8c98a', 0, 0.004, -0.036),
      K(0.011, 0.028, 4, STEEL, 0, 0.004, 0.062, Math.PI / 2),
      B(0.003, 0.022, 0.03, '#f8fafc', 0, 0.004, -0.103)
    ]
  };
  function bowLimbs() {
    const R = 0.085, arc = 2.2;
    const g = new THREE.TorusGeometry(R, 0.0075, 4, 10, arc);
    g.rotateZ(-arc / 2);
    g.rotateY(-Math.PI / 2);
    g.translate(0, 0, -R);
    return [paint(g, '#7a4a24'), B(0.018, 0.032, 0.018, LEATHER, 0, 0, 0)];
  }

  /* ----- Bördor, i bålens koordinater ----- */
  const LOADS = {
    // Hinken bärs i höger hand, med eller utan vatten
    bucket: () => [
      C(0.036, 0.028, 0.055, 8, '#8a5a2b', 0.088, 0.03, 0.045), C(0.0375, 0.0375, 0.007, 8, '#3a3d44', 0.088, 0.045, 0.045),
      C(0.031, 0.031, 0.004, 8, '#3b2712', 0.088, 0.057, 0.045), B(0.006, 0.05, 0.006, '#3a3d44', 0.054, 0.08, 0.045, 0, 0, -0.5), B(0.006, 0.05, 0.006, '#3a3d44', 0.122, 0.08, 0.045, 0, 0, 0.5)
    ],
    water: () => [...LOADS.bucket(), C(0.032, 0.032, 0.008, 8, '#5fb6e6', 0.088, 0.058, 0.045)],
    wheat: () => {
      const parts = [];
      for (const [x, z, lean] of [[-0.045, 0, 0.32], [-0.022, 0.012, 0.16], [0, -0.008, 0], [0.022, 0.012, -0.16], [0.045, 0, -0.32], [-0.012, -0.016, 0.08], [0.014, -0.016, -0.08]]) {
        parts.push(
          C(0.007, 0.007, 0.12, 4, '#d9b23a', x * 0.7, 0.1, 0.098 + z, 0, 0, lean),
          S(0.016, '#facc15', x * 0.7 - Math.sin(lean) * 0.072, 0.1 + Math.cos(lean) * 0.072, 0.098 + z, 0.8, 1.7, 0.8)
        );
      }
      parts.push(B(0.056, 0.016, 0.046, '#a16207', 0, 0.083, 0.096));
      return parts;
    },
    // Korg med äpplen, fiskar på ett snöre, skinka och ett litet öltråg, buret framför kroppen
    apples: () => [
      C(0.05, 0.036, 0.05, 8, '#b98a52', 0, 0.075, 0.1),
      S(0.017, '#dc2626', -0.02, 0.108, 0.1), S(0.017, '#ef4444', 0.022, 0.106, 0.095),
      S(0.016, '#dc2626', 0, 0.114, 0.118), S(0.015, '#f87171', 0.004, 0.116, 0.084)
    ],
    fish: () => [
      B(0.075, 0.012, 0.012, '#6b4a2b', 0, 0.124, 0.098),
      S(0.03, '#94a3b8', -0.026, 0.092, 0.1, 1.7, 0.55, 0.6), S(0.03, '#cbd5e1', 0.026, 0.086, 0.106, 1.7, 0.55, 0.6)
    ],
    meat: () => [
      S(0.045, '#c46a5a', 0, 0.09, 0.105, 1.1, 0.8, 0.9),
      C(0.009, 0.009, 0.05, 5, '#e8d9bd', 0.052, 0.095, 0.105, 0, 0, Math.PI / 2)
    ],
    beer: () => [
      C(0.04, 0.04, 0.06, 8, '#8a5a2b', 0, 0.085, 0.1),
      C(0.0415, 0.0415, 0.008, 8, '#3a3d44', 0, 0.07, 0.1), C(0.0415, 0.0415, 0.008, 8, '#3a3d44', 0, 0.1, 0.1)
    ],
    flour: () => [
      S(0.062, '#f1ecdc', -0.04, 0.145, -0.072, 1, 1.15, 0.9, 1),
      C(0.014, 0.022, 0.03, 6, '#e4dcc4', -0.052, 0.218, -0.058, 0.35, 0, 0.25),
      C(0.018, 0.018, 0.008, 6, LEATHER, -0.049, 0.209, -0.062, 0.35, 0, 0.25),
      B(0.03, 0.03, 0.006, '#c2a86a', -0.04, 0.14, -0.131)
    ],
    bread: () => [
      C(0.062, 0.048, 0.044, 8, '#a8713d', 0, 0.072, 0.11),
      C(0.066, 0.066, 0.01, 8, DARKWOOD, 0, 0.094, 0.11),
      S(0.027, '#e0a043', -0.025, 0.106, 0.1, 1.5, 0.9, 0.9),
      S(0.027, '#d98a2b', 0.027, 0.106, 0.118, 0.9, 0.9, 1.5),
      S(0.025, '#eab256', 0.004, 0.124, 0.104, 1.3, 0.85, 0.9)
    ],
    wood: () => {
      const parts = [];
      for (const [x, y] of [[-0.098, 0.15], [-0.056, 0.153], [-0.078, 0.188]]) {
        parts.push(
          C(0.023, 0.023, 0.23, 7, '#92602e', x, y, -0.005, Math.PI / 2),
          C(0.017, 0.017, 0.236, 7, '#e9bd75', x, y, -0.005, Math.PI / 2)
        );
      }
      return parts;
    },
    stone: () => [
      B(0.105, 0.072, 0.072, '#a8b0ba', 0, 0.075, 0.11),
      B(0.05, 0.008, 0.074, '#c3cad3', -0.026, 0.114, 0.11),
      B(0.107, 0.006, 0.03, '#8b939e', 0, 0.065, 0.096)
    ],
    gold: () => [
      S(0.041, '#a16a2c', 0, 0.065, 0.1, 1, 0.95, 0.9, 1),
      C(0.022, 0.014, 0.024, 6, '#b97d36', 0, 0.107, 0.1),
      C(0.018, 0.018, 0.008, 6, GOLD, 0, 0.099, 0.1),
      C(0.014, 0.014, 0.006, 8, '#fde047', -0.014, 0.124, 0.104, 1.2, 0, 0.4),
      C(0.014, 0.014, 0.006, 8, GOLD, 0.016, 0.12, 0.096, 0.9, 0, -0.5),
      S(0.012, '#fde047', 0, 0.063, 0.137, 1, 1, 0.35)
    ],
    // === KRONA-JARN START: LOADS ===
    charcoal: () => [
      S(0.05, '#3f2a1d', 0, 0.07, 0.1, 1.1, 0.9, 1),
      S(0.032, '#2a1c14', -0.03, 0.09, 0.09, 1, 0.8, 1),
      S(0.028, '#5a3a28', 0.028, 0.085, 0.11, 1, 0.7, 0.9)
    ],
    iron: () => [
      B(0.1, 0.05, 0.07, '#b45309', 0, 0.07, 0.11),
      B(0.07, 0.04, 0.05, '#9a4a3a', 0.02, 0.11, 0.1)
    ],
    tools: () => [
      B(0.1, 0.04, 0.04, '#92400e', 0, 0.08, 0.1),
      B(0.03, 0.03, 0.1, '#94a3b8', 0.04, 0.09, 0.08)
    ],
    weapons: () => [
      B(0.02, 0.14, 0.02, '#e2e8f0', 0.02, 0.08, 0.08, 0, 0, 0.6),
      B(0.05, 0.02, 0.03, '#92400e', 0.02, 0.06, 0.1)
    ],
    armor: () => [
      S(0.055, '#94a3b8', 0, 0.09, 0.1, 1.1, 1.2, 0.7),
      B(0.08, 0.05, 0.04, '#64748b', 0, 0.06, 0.1)
    ],
    hides: () => [
      C(0.032, 0.032, 0.17, 7, '#d9b98a', 0.085, 0.085, 0.1, 0, 0, Math.PI / 2),
      C(0.024, 0.024, 0.174, 7, '#b5743f', 0.087, 0.085, 0.1, 0, 0, Math.PI / 2)
    ],
    leather: () => [
      B(0.12, 0.022, 0.08, '#8c5130', 0, 0.065, 0.11),
      B(0.115, 0.022, 0.078, '#a8683c', 0, 0.088, 0.11),
      B(0.014, 0.05, 0.084, '#e3d4ae', 0, 0.076, 0.11)
    ]
    // === KRONA-JARN END: LOADS ===
  };

  /* ----- Bygg en figur ----- */
  function part(parent, g, x, y, z, shadow) {
    const m = new THREE.Mesh(g, skinMat);
    m.position.set(x, y, z);
    m.castShadow = Boolean(shadow);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const TOOL_OF = { sword: 'sword', v0: 'hoe', v2: 'spear', v3: 'peel', v5: 'shovel', v6: 'axe', v7: 'pick', tavern: 'mug', fisher: 'rod', herder: 'crook' };
  const OFF_OF = { sword: 'shield', archer: 'bow' };

  function makePerson(look) {
    const { role, variant } = look;
    const c = roleColors(role, look.shirt, look.rival);
    const g = new THREE.Group();
    g.rotation.order = 'YXZ'; // först vridning, sedan lutning i figurens egen riktning
    const upper = new THREE.Group();
    upper.position.y = HIP;
    g.add(upper);
    part(upper, torsoGeo(role, c), 0, 0, 0, true);

    const head = new THREE.Group();
    head.position.y = NECK;
    upper.add(head);
    part(head, headGeo(role, variant), 0, 0, 0, true);

    const [armR, armL] = [-1, 1].map(side => {
      const arm = new THREE.Group();
      arm.position.set(side * SHOULDER_X, SHOULDER_Y, 0);
      upper.add(arm);
      part(arm, armGeo(role, c, SKINS[variant]), 0, 0, 0);
      return arm;
    });
    const [legR, legL] = [-1, 1].map(side => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.026, HIP, 0);
      g.add(leg);
      part(leg, legGeo(c), 0, 0, 0);
      return leg;
    });

    // Vitaliebröderna har huggare och bucklare, eller änterhake
    const toolName = role === 'enemy' ? (variant % 2 ? 'boathook' : 'falchion') : TOOL_OF[role];
    const tool = toolName ? part(armR, shape(`tool-${toolName}`, TOOLS[toolName]), 0, HAND, 0) : null;
    const offName = look.rival && role === 'sword' ? 'rivalShield' : (role === 'enemy' ? (variant % 2 ? null : 'buckler') : OFF_OF[role]);
    let off = null;
    if (offName) {
      // Skölden sitter strax utanför handen så att den inte skär genom armen
      const isShield = offName !== 'bow';
      off = part(armL, shape(`off-${offName}`, OFFHAND[offName]), isShield ? 0.027 : 0, isShield ? HAND + 0.012 : HAND, isShield ? 0.006 : 0);
    }
    const load = role === 'sword' || role === 'archer' || role === 'enemy' ? null : part(upper, shape('load-wheat', LOADS.wheat), 0, 0, 0, true);
    if (load) load.visible = false;
    scene.add(g);
    return { g, upper, head, armR, armL, legR, legL, tool, off, load };
  }

  /* ----- Ställningar ----- */
  // aR/aL = armar (x = framåt/uppåt, z = i sidled), leg = ben, tool/off = redskapens vinkel
  const REST = {
    aRx: 0, aRz: -0.12, aLx: 0, aLz: 0.12, legR: 0, legL: 0,
    lean: 0, twist: 0, roll: 0, headX: 0, headY: 0, bob: 0,
    tool: 1.0, off: 0, offYaw: 0, pull: 0
  };
  const KEYS = Object.keys(REST);
  const P = { ...REST }; // arbetsyta, fylls på nytt för varje figur
  const mix = (a, b, k) => a + (b - a) * k;
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const smooth = x => { const k = clamp01(x); return k * k * (3 - 2 * k); };

  // Vilande: andas, flyttar tyngden och tittar sig omkring
  function idlePose(time, seed) {
    const breath = Math.sin(time * 2.3 + seed);
    P.aRz -= breath * 0.025;
    P.aLz += breath * 0.025;
    P.aRx += Math.sin(time * 1.1 + seed) * 0.04;
    P.aLx -= Math.sin(time * 1.1 + seed) * 0.04;
    P.bob += breath * 0.0022;
    P.headY = Math.max(-0.75, Math.min(0.75, Math.sin(time * 0.62 + seed * 3) * 1.5)) * (Math.sin(time * 0.23 + seed) > -0.3 ? 1 : 0);
    P.headX = Math.sin(time * 0.9 + seed * 2) * 0.05;
    P.roll = Math.sin(time * 0.7 + seed) * 0.025;
  }

  // Gång: benen och armarna följer sträckan figuren har gått
  function walkPose(stride, amount, heavy) {
    const s = Math.sin(stride);
    P.legR = mix(P.legR, s * 0.75, amount);
    P.legL = mix(P.legL, -s * 0.75, amount);
    P.aRx = mix(P.aRx, -s * 0.65, amount);
    P.aLx = mix(P.aLx, s * 0.65, amount);
    P.bob = mix(P.bob, Math.abs(Math.cos(stride)) * (heavy ? 0.02 : 0.015) - 0.006, amount);
    P.roll = mix(P.roll, s * (heavy ? 0.11 : 0.055), amount);
    P.twist = mix(P.twist, s * 0.14, amount);
    P.lean = mix(P.lean, heavy ? 0.17 : 0.09, amount);
    P.headY *= 1 - amount;
    P.headX *= 1 - amount;
  }

  // Ett arbetsslag: långsamt upp (0 → 1), snabbt ner och en kort paus
  function swing(u) {
    if (u < 0.58) return smooth(u / 0.58);
    if (u < 0.72) { const k = (u - 0.58) / 0.14; return 1 - k * k; }
    return 0;
  }
  const bothHands = (x, spread) => {
    P.aRx = P.aLx = x;
    P.aRz = spread;
    P.aLz = -spread;
  };
  const stance = () => { P.legR = 0.28; P.legL = -0.3; };

  const WORK = {
    // Bonden hackar i jorden
    v0(time) {
      const w = swing((time * 0.75) % 1);
      stance();
      bothHands(mix(-0.55, -1.9, w), 0.4);
      P.tool = mix(2.45, 0.55, w);
      P.lean = mix(0.42, 0.05, w);
      P.headX = 0.15;
    },
    // Skogshuggaren tar sats från sidan och hugger
    v6(time) {
      const w = swing((time * 0.85) % 1);
      stance();
      bothHands(mix(-1.05, -2.35, w), 0.42);
      P.tool = mix(1.95, -0.7, w);
      P.twist = mix(0.45, -0.85, w);
      P.lean = mix(0.28, -0.05, w);
      P.headY = -P.twist * 0.7;
    },
    // Stenhuggaren slår med hackan över huvudet
    v7(time) {
      const w = swing((time * 0.8) % 1);
      stance();
      bothHands(mix(-0.7, -3.05, w), 0.38);
      P.tool = mix(2.35, -0.8, w);
      P.lean = mix(0.55, -0.18, w);
      P.bob = mix(-0.012, 0.006, w);
      P.headX = mix(0.2, -0.15, w);
    },
    // Mjölnaren skyfflar säd
    v5(time) {
      const k = Math.sin(time * 3.4);
      const up = smooth(k * 0.5 + 0.5);
      stance();
      bothHands(mix(-0.5, -1.55, up), 0.36);
      P.tool = mix(2.25, 1.05, up);
      P.twist = Math.cos(time * 1.7) * 0.55;
      P.lean = mix(0.42, 0.02, up);
      P.headX = mix(0.2, -0.05, up);
    },
    // Bagaren skjuter in och drar ut brödspaden
    v3(time) {
      const reach = smooth(Math.sin(time * 2.2) * 0.75 + 0.5);
      stance();
      bothHands(mix(-0.55, -1.4, reach), 0.36);
      P.tool = mix(1.35, 1.65, reach);
      P.lean = mix(-0.02, 0.38, reach);
      P.legL = mix(-0.15, -0.45, reach);
      P.pull = mix(0.012, -0.018, reach);
    },
    // Värden höjer stopet och vinkar in gäster
    tavern(time) {
      const toast = smooth(Math.sin(time * 1.6) * 1.6);
      P.aRx = mix(-0.9, -2.35, toast);
      P.aRz = mix(0.1, -0.2, toast);
      P.tool = mix(0, -0.35, toast);
      P.aLx = -0.2;
      P.aLz = 0.5 + Math.sin(time * 5) * 0.12 * toast;
      P.headX = -0.18 * toast;
      P.bob = Math.abs(Math.sin(time * 3.2)) * 0.008;
    },
    // Handelsmannen räknar mynt och ropar ut sina varor
    v1(time) {
      const call = smooth(Math.sin(time * 1.25) * 2);
      const talk = Math.sin(time * 7);
      P.aRx = mix(-1.0, -2.45, call);
      P.aRz = mix(0.25, -0.45 + talk * 0.15, call);
      P.aLx = mix(-1.0 + talk * 0.08, -0.7, call);
      P.aLz = mix(-0.25, 0.7, call);
      P.headX = mix(0.25, -0.12, call);
      P.headY = Math.sin(time * 0.8) * 0.45 * call;
    },
    // Plockaren sträcker sig upp i trädet med ena handen och håller korgen i den andra
    picker(time, seed) {
      const reach = smooth(Math.sin(time * 1.5 + seed) * 1.4 + 0.2);
      P.legR = 0.1; P.legL = -0.1;
      P.aRx = mix(-0.55, -2.9, reach);
      P.aRz = mix(-0.15, -0.35, reach);
      P.aLx = -0.95;
      P.aLz = 0.3;
      P.lean = mix(0.12, -0.12, reach);
      P.headX = mix(0.1, -0.5, reach);
      P.tool = 0;
    },
    // Fiskaren kastar ut linan, väntar och drar in den
    fisher(time, seed) {
      const u = ((time * 0.15) % 1 + 1) % 1;
      let tool, arm;
      if (u < 0.1) { const k = smooth(u / 0.1); tool = mix(1.2, -0.3, k); arm = mix(-1.1, -2.1, k); }
      else if (u < 0.18) { const k = smooth((u - 0.1) / 0.08); tool = mix(-0.3, 1.45, k); arm = mix(-2.1, -1.1, k); }
      else if (u < 0.85) { tool = 1.45 + Math.sin(time * 1.3 + seed) * 0.03; arm = -1.1; }
      else { const k = smooth((u - 0.85) / 0.15); tool = mix(1.45, 1.0, k); arm = mix(-1.1, -1.3, k); }
      stance();
      P.aRx = arm; P.aRz = -0.15;
      P.aLx = -0.7; P.aLz = -0.3;
      P.tool = tool;
      P.lean = 0.06;
      P.headX = 0.1 + Math.sin(time * 0.8 + seed) * 0.04;
    },
    // Herden lutar sig mot staven, spanar över djuren och böjer sig ibland ner till dem
    herder(time, seed) {
      const bend = smooth(Math.sin(time * 0.45 + seed * 2) * 2.2 - 0.9);
      P.aRx = -0.55; P.aRz = -0.1;
      P.aLx = mix(0.1, -1.25, bend);
      P.aLz = mix(0.1, 0.25, bend);
      P.tool = 0.12;
      P.lean = mix(0.02, 0.4, bend);
      P.headY = Math.sin(time * 0.5 + seed) * 0.7 * (1 - bend);
      P.headX = mix(0.05, 0.25, bend);
      P.roll = Math.sin(time * 0.6 + seed) * 0.03;
      P.legR = 0.08; P.legL = -0.08;
    },
    // Vakten står i givakt och spanar
    v2(time, seed) {
      P.aRx = -0.45;
      P.aRz = -0.2;
      P.tool = 0;
      P.headY = Math.sin(time * 0.9 + seed) * 0.9;
    }
  };

  // Så här ser det ut att bära de olika varorna
  function carryPose(kind) {
    if (kind === 'bucket' || kind === 'water') {
      P.aRx = -0.3; P.aRz = 0.12; P.roll += kind === 'water' ? -0.1 : 0;
    } else if (kind === 'wood') {
      P.aRx = -2.55; P.aRz = -0.1; P.roll += 0.06; P.lean += 0.05;
    } else if (kind === 'flour') {
      P.aRx = -2.85; P.aRz = 0.05; P.lean += 0.22; P.headX = -0.1;
    } else if (kind === 'stone') {
      bothHands(-0.95, 0.2); P.lean = -0.13; P.twist *= 0.4;
    } else if (kind === 'gold') {
      bothHands(-1.1, 0.42); P.twist *= 0.5;
    } else {
      bothHands(-1.15, 0.2); P.twist *= 0.4; P.lean = -0.02;
    }
  }

  // Redskapet när man går: över axeln, spjutet upprätt, annars undanstoppat
  function shoulderTool() {
    P.aRx = -0.75;
    P.aRz = -0.24;
    P.tool = -0.75;
  }

  /* Anfallet följer spelets nedkylning: p = 0 är ögonblicket då skadan delas ut.
     lift = vapnet höjt, hit = vapnet nedhugget, båda 0 = beredd. */
  function strikeShape(p) {
    if (p < 0.09) { const k = p / 0.09; return { lift: 1 - k * k, hit: k * k }; }
    if (p < 0.26) return { lift: 0, hit: 1 };
    if (p < 0.48) return { lift: 0, hit: 1 - smooth((p - 0.26) / 0.22) };
    return { lift: smooth((p - 0.64) / 0.33), hit: 0 };
  }
  function slashPose(p) {
    const { lift, hit } = strikeShape(p);
    const rest = 1 - lift - hit;
    stance();
    P.aRx = -0.85 * rest - 2.75 * lift - 0.75 * hit;
    P.aRz = -0.3 * rest - 0.55 * lift + 0.6 * hit;
    P.tool = 0.55 * rest - 0.95 * lift + 2.15 * hit;
    P.twist = -0.6 * lift + 0.55 * hit;
    P.lean = 0.1 * rest - 0.08 * lift + 0.34 * hit;
    P.legL = -0.3 - hit * 0.28;
    P.bob = -0.008 * hit;
    P.headY = -P.twist * 0.7;
    // Skölden hålls framför kroppen
    P.aLx = -1.05 + hit * 0.45;
    P.aLz = -0.3 + hit * 0.55;
    P.off = 0;
    P.offYaw = -P.twist * 0.6 - 0.15;
  }
  // Bågen: släpp vid p = 0, hämta ny pil, spänn och sikta
  function shootPose(p) {
    const draw = smooth((p - 0.38) / 0.42);
    const loose = p < 0.28 ? 1 - smooth((p - 0.12) / 0.16) : 0;
    stance();
    P.twist = -0.55;
    P.headY = 0.5;
    P.aLx = -1.6;
    P.aLz = 0.55;
    P.off = 0;
    // Höger hand: vid strängen, bakåt vid släppet
    P.aRx = mix(-1.6, -1.75, draw);
    P.aRz = mix(0.85 + draw * 0.1, -0.25, loose);
    P.pull = draw * 0.038 + loose * 0.025;
    P.lean = -0.05 * draw + 0.04 * loose;
  }

  /* ----- Håll figurerna i takt med spelet ----- */
  const people = new Map(); // spelobjekt → figur
  const dying = [];
  let lastTime = 0;
  let lastState = null;
  let dt = 0;

  function figureOf(o, look, size) {
    let rec = people.get(o);
    if (rec && rec.sig === look.sig) return rec;
    const old = rec;
    if (old) scene.remove(old.g);
    rec = Object.assign(makePerson(look), {
      sig: look.sig,
      yaw: old ? old.yaw : null,
      goal: old ? old.goal : null,
      stride: old ? old.stride : 0,
      move: old ? old.move : null,
      last: old?.last,
      sink: old?.sink,
      cur: old?.cur
    });
    rec.g.scale.setScalar(size);
    people.set(o, rec);
    return rec;
  }

  // Vattenytan ligger så långt under marken att det här når midjan. Den som är mindre sjunker mindre.
  const wadeSink = size => 0.43 - 0.11 * (1 - size);
  // Flyttar figuren och räknar fram steg och riktning ur hur långt den kommit
  function travel(rec, gx, gy, walking, size) {
    const x = W(gx), z = W(gy);
    if (rec.last) {
      const dx = x - rec.last.x, dz = z - rec.last.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.0004 && d < 0.8) {
        rec.goal = Math.atan2(dx, dz);
        rec.stride += d / (0.25 * size) * Math.PI * 2;
      }
      rec.last.x = x;
      rec.last.z = z;
    } else {
      rec.last = { x, z };
    }
    const want = walking ? 1 : 0;
    rec.move = rec.move === null ? want : mix(rec.move, want, 1 - Math.exp(-11 * dt));
    rec.g.position.set(x, TOP + 0.03, z);
    // Den som vadar sjunker ner till midjan. Glider mjukt mellan strand och vatten.
    const deep = isWading(state.tiles[Math.floor(gy)]?.[Math.floor(gx)]) ? wadeSink(size) : 0;
    rec.sink = rec.sink == null ? deep : mix(rec.sink, deep, 1 - Math.exp(-7 * dt));
  }

  const aim = (rec, dx, dy) => { if (dx || dy) rec.goal = Math.atan2(dx, dy); };

  // Vrid kortaste vägen och glid mjukt in i den nya ställningen
  function apply(rec, size) {
    if (rec.yaw === null) rec.yaw = rec.goal ?? 0;
    else if (rec.goal !== null) {
      const diff = Math.atan2(Math.sin(rec.goal - rec.yaw), Math.cos(rec.goal - rec.yaw));
      rec.yaw += diff * (1 - Math.exp(-11 * dt));
    }
    if (!rec.cur) rec.cur = { ...P };
    else {
      const k = 1 - Math.exp(-28 * dt);
      for (const key of KEYS) rec.cur[key] += (P[key] - rec.cur[key]) * k;
    }
    const c = rec.cur;
    rec.g.rotation.y = rec.yaw;
    rec.g.position.y = TOP + 0.03 - rec.sink + c.bob * size;
    rec.upper.rotation.set(c.lean, c.twist, c.roll);
    rec.head.rotation.set(c.headX, c.headY, 0);
    rec.armR.rotation.set(c.aRx, 0, c.aRz);
    rec.armR.position.z = -c.pull;
    rec.armL.rotation.set(c.aLx, 0, c.aLz);
    rec.legR.rotation.x = c.legR;
    rec.legL.rotation.x = c.legL;
    if (rec.tool) rec.tool.rotation.x = c.tool - c.aRx;
    if (rec.off) rec.off.rotation.set(c.off - c.aLx, c.offYaw, 0);
  }

  // Teamsterns släpkärra, vagn och ledda häst följer den som går (v.rig, se js/rules/teamster.js)
  const RIGS = { cart: () => makeHandcart(), wagon: coat => makeWagon(coat), lead: coat => makeHorse(coat), pump: () => makePump() }; // ritas i stable.js, som laddas efteråt
  const LEAD_BEHIND = 0.42 * LIFE_SCALE; // så långt bakom ledaren går hästen
  const rigs = new Map(); // invånare → { kind, model, way, load }
  function dropRig(v) {
    const rig = rigs.get(v);
    if (!rig) return;
    scene.remove(rig.model.g);
    rigs.delete(v);
  }
  function syncRig(v, rec, before) {
    let rig = rigs.get(v);
    if (rig && rig.kind !== v.rig) { dropRig(v); rig = null; }
    if (!v.rig) return;
    if (!rig) {
      rigs.set(v, rig = { kind: v.rig, model: RIGS[v.rig](Math.floor(v.phase * 7) % 4), way: 0, load: null });
      scene.add(rig.model.g);
    }
    const { g, roll, setLoad } = rig.model;
    const back = v.rig === 'lead' ? LEAD_BEHIND : 0;
    const at = rec.g.position;
    g.position.set(at.x - Math.sin(rec.yaw) * back, TOP + 0.02 - rec.sink * 0.4, at.z - Math.cos(rec.yaw) * back);
    g.rotation.y = rec.yaw;
    if (before) {
      const d = Math.hypot(at.x - before.x, at.z - before.z);
      if (d > 0 && d < 0.8) roll(rig.way += d);
    }
    if (!setLoad) return;
    const total = sumGoods(v.load);
    const step = total ? Math.max(1, Math.min(4, Math.ceil(total / rigLoad(v.rig) * 4))) : 0;
    const load = step ? `${v.carry}.${step}` : null;
    if (load !== rig.load) setLoad(step ? v.carry : null, step);
    rig.load = load;
  }

  const VILLAGER_SIZE = 0.85 * LIFE_SCALE;
  function updateVillagerFigure(v, seen) {
    const kind = v.kind ?? 4;
    let jx = null, jy = null;
    if (v.job) {
      const at = v.job.match(/(-?\d+),(-?\d+)/);
      if (at) { jx = Number(at[1]); jy = Number(at[2]); }
    }
    const atTavern = kind === 3 && jx !== null && state.tiles[jy]?.[jx]?.building?.type === 'tavern';
    // Plockare, fiskare och herdar har egna rörelser och redskap, resten följer sin sort
    const jobType = jx !== null ? state.tiles[jy]?.[jx]?.building?.type : null;
    const role = atTavern ? 'tavern' : { orchard: 'picker', fishery: 'fisher', pasture: 'herder', cowpasture: 'herder', firehouse: 'fireman' }[jobType] || `v${kind}`;
    const variant = Math.floor(v.phase * 7) % 4;
    const rec = figureOf(v, { sig: `${role}.${variant}.${v.color}`, role, variant, shirt: v.color }, VILLAGER_SIZE);
    seen.add(v);
    rec.g.visible = !v.hidden; // inne i huset syns man inte
    if (v.hidden) { dropRig(v); return; }

    const before = rec.last && { ...rec.last };
    const walking = Boolean(v.walking);
    const working = !walking && v.mode === 'atWork';
    const carry = LOADS[v.carry] && !v.rig ? v.carry : null;
    travel(rec, v.gx, v.gy, walking, VILLAGER_SIZE);
    if (rec.goal === null) rec.goal = v.phase;
    if (working && v.workAim) aim(rec, v.workAim.x - v.gx, v.workAim.y - v.gy);
    else if (working && jx !== null) aim(rec, jx + 0.5 - v.gx, jy + 0.5 - v.gy);

    Object.assign(P, REST);
    const time = figureTime + v.phase;
    let showTool = false;
    if (working && WORK[role]) {
      WORK[role](time, v.phase);
      showTool = true;
    } else {
      idlePose(figureTime, v.phase);
      // Står och pratar när hen är på besök
      if (!walking && v.mode === 'visiting') {
        const g = smooth(Math.sin(time * 1.4) * 2);
        P.aRx = mix(P.aRx, -1.1 + Math.sin(time * 6) * 0.2, g);
        P.aRz = mix(P.aRz, -0.25, g);
        P.headX = mix(P.headX, Math.sin(time * 5) * 0.1, g);
      }
    }
    if (rec.move > 0.01) walkPose(rec.stride, rec.move, false);
    if (!working && !carry) {
      if (kind === 2) {
        P.aRx = -0.45; P.aRz = -0.2; P.tool = 0;
        showTool = true;
      } else if (kind === 0 || kind === 5 || kind === 6 || kind === 7) {
        shoulderTool();
        showTool = true;
      }
    }
    if (carry) carryPose(carry);
    if (v.duty && !walking && v.workAim && v.rig === 'pump') aim(rec, v.gx - v.workAim.x, v.gy - v.workAim.y); // sprutan står bakom, mot elden
    else if (v.duty && !walking && v.workAim) {
      aim(rec, v.workAim.x - v.gx, v.workAim.y - v.gy);
      if (v.mode === 'fill') { bothHands(-0.9, 0.3); P.lean = 0.5; }
      else { const k = v.duty.phase === 'thrown' ? 1 : 0; bothHands(mix(-0.5, -1.9, k), 0.25); P.lean = mix(-0.2, 0.3, k); }
    }
    if (v.rig === 'cart') { P.aRx = P.aLx = 0.3; P.aRz = -0.12; P.aLz = 0.12; P.twist *= 0.3; P.lean += 0.12; }
    if (v.rig === 'lead') P.aRx = 0.55;
    if (v.rig === 'pump') {
      if (walking) { P.aRx = P.aLx = 0.3; P.twist *= 0.3; P.lean += 0.14; }
      else if (v.duty?.shots > 0) { bothHands(-1.15 + Math.sin(time * 9) * 0.45, 0.2); P.lean = 0.12 + Math.sin(time * 9) * 0.12; }
    }

    if (rec.tool) rec.tool.visible = showTool && !carry;
    const loadKind = carry || (working && role === 'picker' && CONFIG.seasons[state.seasonIdx].id === 'autumn' ? 'apples' : null); // plockaren har korgen med sig vid skörden
    rec.load.visible = Boolean(loadKind);
    if (loadKind) rec.load.geometry = shape(`load-${loadKind}`, LOADS[loadKind]);
    apply(rec, VILLAGER_SIZE);
    syncRig(v, rec, before);
    if (v.rig === 'wagon') rec.g.visible = false; // kusken sitter på vagnen
  }

  const SOLDIER_SIZE = 1.0 * LIFE_SCALE;
  const MELEE_STEP = 0.32; // andel av avståndet till fienden som en kämpe kliver fram i närstrid
  // En soldat i spelet ritas som en liten trupp om tre figurer. Värdena är ändå en enda soldats.
  const SQUAD = [{ f: 0.13, s: 0 }, { f: -0.13, s: -0.2 }, { f: -0.13, s: 0.2 }]; // framåt, åt höger (rutor)
  const squadKeys = new WeakMap();
  const squadHeading = new WeakMap();
  function squadKey(u, i) {
    if (i === 0) return u;
    let keys = squadKeys.get(u);
    if (!keys) squadKeys.set(u, keys = []);
    // Hjälpobjektet följer soldatens hälsa så att hela truppen faller när soldaten stupar
    return keys[i] || (keys[i] = { get hp() { return u.hp; } });
  }
  function updateUnitFigure(u, seen, liveBoxUnitIds = null, foes = state.enemies) {
    const rival = foes !== state.enemies;
    const cd = u.cd ?? u.atkCd ?? 0;
    const role = u.type === 'sword' ? 'sword' : 'archer';
    const at = drawPos(u);
    const walking = Boolean(u.md && u.mt < u.md);
    let foe = null;
    if (!walking) {
      const range = UNIT_DEFS[u.type].range;
      foe = foes.find(e => e.id === u.targetId && tileGap(u, e) <= range)
        || foes.find(e => tileGap(u, e) <= range);
    }
    const strikeTime = CONFIG.strikeSeconds || 1;
    // Hugget får svinga klart även när det fällde fienden
    const fighting = !walking && (Boolean(foe) || cd > strikeTime * 0.6);
    const p = clamp01(1 - cd / strikeTime);

    // I närstrid kliver truppen fram mot fienden, så att de möts mitt emellan rutorna i stället för att hugga i luften
    let cx = at.x, cy = at.y;
    if (foe && role === 'sword' && tileGap(u, foe) <= 1) {
      cx += (foe.x - u.x) * MELEE_STEP;
      cy += (foe.y - u.y) * MELEE_STEP;
    }
    let heading = squadHeading.get(u) ?? 0;
    for (let i = 0; i < SQUAD.length; i++) {
      const key = squadKey(u, i);
      const variant = (String(u.id).charCodeAt(String(u.id).length - 1) + i) % 4;
      const rec = figureOf(key, { sig: `u${role}.${variant}${rival ? 'r' : ''}`, role, variant, rival }, SOLDIER_SIZE);
      seen.add(key);
      if (i === 0 && rec.yaw !== null) heading = rec.yaw;
      const fx = Math.sin(heading), fy = Math.cos(heading); // framåt
      const o = SQUAD[i];
      const keepGoal = rec.goal, keepStride = rec.stride;
      travel(rec, cx + 0.5 + fx * o.f + fy * o.s, cy + 0.5 + fy * o.f - fx * o.s, walking, SOLDIER_SIZE);
      // När truppen står stilla och bara ordnar sig ska figurerna inte vända sig eller ta steg
      if (!walking) { rec.goal = keepGoal; rec.stride = keepStride; }
      if (rec.goal === null) rec.goal = 0;
      if (foe) aim(rec, foe.x - u.x, foe.y - u.y);

      Object.assign(P, REST);
      const seed = variant * 1.7 + i * 0.9;
      idlePose(figureTime, seed);
      if (role === 'sword') {
        P.aRx = -0.25; P.aRz = -0.22; P.tool = 1.25;
        P.aLx = -0.3; P.aLz = 0.2; P.off = 0; P.offYaw = 0.85;
      } else {
        P.aLx = -0.45; P.aLz = 0.18; P.off = 0.35;
      }
      if (rec.move > 0.01) {
        walkPose(rec.stride, rec.move, false);
        // Vapenarmarna svänger mindre än tomma händer
        P.aRx = mix(P.aRx, -0.3 + P.aRx * 0.5, rec.move);
        P.aLx = mix(P.aLx, -0.4 + P.aLx * 0.3, rec.move);
      }
      if (fighting) {
        if (role === 'sword') slashPose(p);
        else shootPose(p);
      }
      if (role === 'archer') {
        rec.off.geometry = fighting && p > 0.42
          ? shape('off-bowDrawn', OFFHAND.bowDrawn)
          : shape('off-bow', OFFHAND.bow);
      }
      apply(rec, SOLDIER_SIZE);
    }
    squadHeading.set(u, heading);
    if (selectedUnitIds.has(u.id) || (liveBoxUnitIds && liveBoxUnitIds.has(u.id))) {
      placeSelectRing(W(at.x + 0.5), W(at.y + 0.5), isWading(state.tiles[Math.floor(at.y + 0.5)]?.[Math.floor(at.x + 0.5)]) ? wadeSink(SOLDIER_SIZE) : 0);
    }
  }

  const ENEMY_SIZE = 1.1 * LIFE_SCALE;
  function updateEnemyFigure(e, seen) {
    const id = String(e.id);
    const variant = id.charCodeAt(id.length - 1) % 4;
    const rec = figureOf(e, { sig: `e${variant}`, role: 'enemy', variant }, ENEMY_SIZE);
    seen.add(e);

    const at = drawPos(e);
    const walking = Boolean(e.md && e.mt < e.md);
    // Sjörövaren kliver fram mot soldaten den slåss med (se MELEE_STEP)
    const foe = walking ? null : state.units.find(u => tileGap(u, e) <= 1);
    const lunge = foe ? MELEE_STEP : 0;
    travel(rec, at.x + 0.5 + (foe ? (foe.x - e.x) * lunge : 0), at.y + 0.5 + (foe ? (foe.y - e.y) * lunge : 0), walking, ENEMY_SIZE);
    const attacking = !walking && e.atkCd > 0;
    if (!walking) {
      const guard = state.units.find(u => tileGap(u, e) <= 1);
      if (guard) aim(rec, guard.x - e.x, guard.y - e.y);
      else {
        const goal = missionGoal(e);
        aim(rec, goal.x - e.x, goal.y - e.y);
      }
    }
    if (rec.goal === null) rec.goal = 0;

    Object.assign(P, REST);
    const seed = variant * 2.1 + 1;
    idlePose(figureTime, seed);
    // Hotfull hållning: bredbent, framåtlutad, vapnet redo
    P.lean = 0.14;
    P.legR = 0.16; P.legL = -0.16;
    P.aRx = -0.55; P.aRz = -0.4; P.tool = 0.35;
    P.aLx = -0.5; P.aLz = 0.3; P.off = 0; P.offYaw = 0.55;
    if (rec.move > 0.01) {
      walkPose(rec.stride, rec.move, true);
      P.aRx = mix(P.aRx, -0.75 + P.aRx * 0.45, rec.move);
      P.aLx = mix(P.aLx, -0.55 + P.aLx * 0.3, rec.move);
    }
    if (attacking) slashPose(clamp01(1 - e.atkCd / (CONFIG.strikeSeconds || 1)));
    apply(rec, ENEMY_SIZE);
  }

  /* ----- Stupade faller omkull och tonar bort ----- */
  function startDying(rec) {
    rec.age = 0;
    rec.baseY = rec.g.position.y;
    dying.push(rec);
    if (dying.length > 10) endDying(0);
  }
  function endDying(i) {
    const [rec] = dying.splice(i, 1);
    scene.remove(rec.g);
    rec.fade?.dispose();
  }
  function updateDying() {
    for (let i = dying.length - 1; i >= 0; i--) {
      const rec = dying[i];
      rec.age += dt;
      if (rec.age > 2.2) { endDying(i); continue; }
      const fall = clamp01(rec.age / 0.5);
      rec.g.rotation.x = -fall * fall * Math.PI / 2 * 0.96;
      rec.armR.rotation.x = mix(rec.cur?.aRx || 0, -2.6, fall);
      rec.armL.rotation.x = mix(rec.cur?.aLx || 0, -2.3, fall);
      rec.g.position.y = rec.baseY + Math.sin(fall * Math.PI) * 0.05 + fall * 0.04;
      if (rec.age > 1.3) {
        if (!rec.fade) {
          rec.fade = skinMat.clone();
          rec.fade.transparent = true;
          rec.g.traverse(o => {
            if (!o.isMesh) return;
            o.material = rec.fade;
            o.castShadow = false;
          });
        }
        const k = clamp01((rec.age - 1.3) / 0.9);
        rec.fade.opacity = 1 - k;
        rec.g.position.y -= k * 0.08;
      }
    }
  }

  const selectRingGeo = new THREE.TorusGeometry(0.2, 0.025, 6, 24).rotateX(Math.PI / 2);
  const selectRings = [];
  let selectRingCount = 0;
  function placeSelectRing(x, z, sink = 0) {
    let ring = selectRings[selectRingCount];
    if (!ring) {
      ring = new THREE.Mesh(selectRingGeo, frameMat);
      scene.add(ring);
      selectRings.push(ring);
    }
    ring.visible = true;
    ring.position.set(x, TOP + 0.1 - sink * 0.85, z);
    selectRingCount++;
  }

  function syncFigures() {
    // Spelets figurklocka står stilla vid paus, så då rör sig ingenting
    dt = Math.max(0, Math.min(0.2, figureTime - lastTime));
    lastTime = figureTime;
    const sameGame = state === lastState;
    if (!sameGame) {
      while (dying.length) endDying(0);
      lastState = state;
    }

    const seen = new Set();
    const liveBoxUnitIds = window.dragSelectBox ? new Set(getBoxSelection(window.dragSelectBox).unitIds) : null;
    for (const v of villagers) updateVillagerFigure(v, seen);
    selectRingCount = 0;
    for (const u of state.units) updateUnitFigure(u, seen, liveBoxUnitIds);
    for (let i = selectRingCount; i < selectRings.length; i++) selectRings[i].visible = false;
    for (const e of state.enemies) {
      if (e.type) updateUnitFigure(e, seen, null, state.units);
      else updateEnemyFigure(e, seen);
    }

    for (const [o, rec] of people) {
      if (seen.has(o)) continue;
      dropRig(o);
      people.delete(o);
      // Bara den som stupat i strid faller; vid nytt eller laddat spel försvinner alla direkt
      if (sameGame && o.hp <= 0 && !o.gone) startDying(rec);
      else scene.remove(rec.g);
    }
    updateDying();
  }

  return { syncFigures, people };
})();
