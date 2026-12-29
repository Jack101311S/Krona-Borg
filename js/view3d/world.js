'use strict';
// 3D: rök, terräng, hav, byggnader i världen, byggzon och markeringar.

/* ---------- Rök och lågor (alla delar två ritanrop) ---------- */
const SMOKE_MAX = 480, FLAME_MAX = 200;
const smokeGeo = new THREE.IcosahedronGeometry(0.05, 0);
const smokeFade = new THREE.InstancedBufferAttribute(new Float32Array(SMOKE_MAX), 1);
smokeGeo.setAttribute('aFade', smokeFade);
smokeMat.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aFade;\nvarying float vFade;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vFade;')
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
};
const smokeCloud = new THREE.InstancedMesh(smokeGeo, smokeMat, SMOKE_MAX);
const flameCloud = new THREE.InstancedMesh(
  new THREE.ConeGeometry(0.022, 0.07, 5).translate(0, 0.022, 0),
  new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0.9, depthWrite: false }),
  FLAME_MAX
);
for (const cloud of [smokeCloud, flameCloud]) {
  cloud.frustumCulled = false;
  cloud.count = 0;
  scene.add(cloud);
}
const puffDummy = new THREE.Object3D();
let smokeUsed = 0, flameUsed = 0;

// Grannmask i världen → mask i husets egna riktningar när huset är vridet
function turnedMask(mask, yaw) {
  const turns = ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4;
  let out = mask;
  for (let i = 0; i < turns; i++) {
    // Ett kvarts varv: eget -x pekar mot +y, +x mot -y, -y mot -x och +y mot +x
    out = ((out >> 3) & 1) | (((out >> 2) & 1) << 1) | ((out & 1) << 2) | (((out >> 1) & 1) << 3);
  }
  return out;
}

// Hur långt ned lyftkranarnas last hänger i mitten, och hur mycket den hissas
const CRANE_DROP = { harbor: [0.6, 0.2] };
// Husen vid gatan: rök och lågor sitter långt från mitten och måste vridas med huset
const TURNED_SOURCES = new Set(Object.keys(STREET_FRONT));
function sourceSpot(group, source) {
  if (!TURNED_SOURCES.has(group.userData.type)) return source;
  const cos = Math.cos(group.rotation.y), sin = Math.sin(group.rotation.y);
  return { x: source.x * cos + source.z * sin, y: source.y, z: source.z * cos - source.x * sin };
}

function animateBuildings(group, t, dt) {
  const u = group.userData;
  if (u.cell) {
    let { variant, mask } = u;
    if (!u.placed) {
      u.placed = true;
      const { gx, gy } = u.cell;
      variant = variantFor(u.type, gx, gy);
    } else if (SEASONAL.has(u.type) && !state?.tiles[u.cell.gy]?.[u.cell.gx]?.building?.fire) variant = variantFor(u.type, u.cell.gx, u.cell.gy);
    // Tornet växer ihop med murar som byggs intill. Masken vrids tillbaka så att
    // armarna pekar rätt även när spelaren har roterat tornet.
    if (u.type === 'tower') mask = turnedMask(linkMask('wall', u.cell.gx, u.cell.gy), group.rotation.y);
    if (variant !== u.variant || mask !== u.mask) fillBuilding(group, u.type, mask, variant);
  }
  const a = u.anim;
  const own = group.position.x * 1.7 + group.position.z * 2.9;
  for (const m of a.movers) {
    if (m.kind === 'spin') m.mesh.rotation.z -= dt * (1.15 + Math.sin(t * 0.45 + own) * 0.4);
    else if (m.kind === 'bell') m.mesh.rotation.x = fireAlarm ? Math.sin(t * 7) * 0.5 : 0; // klämtar när det brinner
    else if (m.kind === 'swing') m.mesh.rotation.x = Math.sin(t * 2.1 + own) * 0.22 + Math.sin(t * 3.7 + own) * 0.06;
    else if (m.kind === 'grate') {
      const goal = !u.cell || gateOpen(u.cell.gx, u.cell.gy) ? GRATE_OPEN : 1;
      m.mesh.scale.y += (goal - m.mesh.scale.y) * Math.min(1, dt * (goal === 1 ? 5 : 3));
    }
    else if (m.kind === 'tread') m.mesh.rotation.z = Math.sin(t * 0.8 + own) * 2.6; // går i takt med lasten
    else if (m.kind === 'saw') m.mesh.position.y = m.y + Math.sin(t * 6 + own) * 0.038 * Math.min(1, Math.max(0, Math.sin(t * 0.7 + own) * 3 + 1.5));
    else {
      // Lyftkranen: blocket hissas upp och ner och gungar lite
      const [hang, lift] = CRANE_DROP[u.type] || [0.22, 0.09];
      const drop = hang + Math.sin(t * 0.8 + own) * lift;
      const sway = Math.sin(t * 1.7 + own) * 0.07;
      m.mesh.rotation.z = sway;
      if (m.kind === 'rope') m.mesh.scale.y = drop;
      else m.mesh.position.set(m.x + Math.sin(sway) * drop, m.y + 0.22 - Math.cos(sway) * drop, m.z);
    }
  }
  const s = group.scale.x, tall = group.scale.y, base = group.position; // höjden kan vara skalad för sig
  const alight = Boolean(u.cell && state.tiles[u.cell.gy]?.[u.cell.gx]?.building?.fire); // då ryker det från elden i stället (fire.js)
  if (!alight) a.smoke.forEach((source, n) => {
    const at = sourceSpot(group, source);
    for (let i = 0; i < 4 && smokeUsed < SMOKE_MAX; i++) {
      const k = (t * 0.24 + i / 4 + own * 0.13 + n * 0.37) % 1;
      const life = k < 0 ? k + 1 : k;
      const wobble = Math.sin(t * 1.3 + i * 2 + own) * 0.025 * life;
      puffDummy.position.set(
        base.x + (at.x + life * life * 0.26 + wobble) * s,
        base.y + at.y * tall + life * 0.55 * s,
        base.z + (at.z + life * 0.07 - wobble) * s
      );
      puffDummy.scale.setScalar((0.5 + life * 1.6) * source.size * s);
      puffDummy.rotation.set(life * 2 + i, life * 3, 0);
      puffDummy.updateMatrix();
      smokeCloud.setMatrixAt(smokeUsed, puffDummy.matrix);
      smokeFade.setX(smokeUsed, Math.min(1, life * 7) * (1 - life) * (1 - life * 0.3));
      smokeUsed++;
    }
  });
  a.flames.forEach((source, n) => {
    if (flameUsed >= FLAME_MAX) return;
    const flick = Math.sin(t * 13 + own + n * 4) * 0.18 + Math.sin(t * 23 + n * 9 + own) * 0.14;
    const at = sourceSpot(group, source);
    puffDummy.position.set(base.x + at.x * s, base.y + at.y * tall, base.z + at.z * s);
    puffDummy.scale.set(source.size * s * (1 - flick * 0.4), source.size * s * (1 + flick), source.size * s * (1 - flick * 0.4));
    puffDummy.rotation.set(0, t * 3 + n, Math.sin(t * 9 + own + n) * 0.14);
    puffDummy.updateMatrix();
    flameCloud.setMatrixAt(flameUsed++, puffDummy.matrix);
  });
}

/* ---------- Terräng ---------- */
const SEASONS = {
  spring: { grass: '#86cc4a', pine: '#2f9049', leaf: '#6dc03c', sea: '#3d97d0', sky: '#c2e4f5' },
  summer: { grass: '#7cc444', pine: '#2f8a45', leaf: '#4fa738', sea: '#3d9bd6', sky: '#bfe4f6' },
  autumn: { grass: '#b3b148', pine: '#47753a', leaf: '#e3922b', sea: '#4384b3', sky: '#cddbe2' },
  winter: { grass: '#e3ecf1', pine: '#4f7f6c', leaf: '#b4c6c0', sea: '#4a7da6', sky: '#c4d6e4' }
};
const SEASON_IDS = ['spring', 'summer', 'autumn', 'winter'];
const _climateA = new THREE.Color();
const _climateB = new THREE.Color();
const _tintC = new THREE.Color();
function lerpHex(a, b, t) {
  return '#' + _climateA.set(a).lerp(_climateB.set(b), t).getHexString();
}
function climateNow() {
  const days = CONFIG.seasonDays || 8;
  const daySec = CONFIG.daySeconds || 15;
  const turn = Math.max(1, state?.turn || 1);
  const dayFrac = Math.max(0, Math.min(0.999, (state?.dayTime || 0) / daySec));
  const phase = ((turn - 1) + dayFrac) / days;
  const idx = ((Math.floor(phase) % 4) + 4) % 4;
  const mix = phase - Math.floor(phase);
  const from = SEASONS[SEASON_IDS[idx]];
  const to = SEASONS[SEASON_IDS[(idx + 1) % 4]];
  const look = {
    grass: lerpHex(from.grass, to.grass, mix),
    pine: lerpHex(from.pine, to.pine, mix),
    leaf: lerpHex(from.leaf, to.leaf, mix),
    sea: lerpHex(from.sea, to.sea, mix),
    sky: lerpHex(from.sky, to.sky, mix)
  };
  const year = (idx + mix) / 4;
  let snow = 0;
  if (year < 0.1) snow = 1 - year / 0.1;
  else if (year < 0.62) snow = 0;
  else if (year < 0.78) snow = (year - 0.62) / 0.16;
  else snow = 1;
  let autumn = 0;
  if (year < 0.4) autumn = 0;
  else if (year < 0.52) autumn = (year - 0.4) / 0.12;
  else if (year < 0.7) autumn = 1;
  else if (year < 0.82) autumn = 1 - (year - 0.7) / 0.12;
  return { look, snow: Math.max(0, Math.min(1, snow)), autumn: Math.max(0, Math.min(1, autumn)), mix, idx };
}
let climateMeshes = [];
function trackClimate(mesh, items, colorOf) {
  if (!mesh) return;
  climateMeshes.push({ mesh, items, colorOf });
}
function applyClimate() {
  const { look, snow, autumn } = climateNow();
  fxUniforms.uSnow.value = snow;
  fxUniforms.uAutumn.value = autumn;
  seaMat.color.set(look.sea);
  scene.background.set(look.sky);
  scene.fog.color.set(look.sky);
  foamMat.opacity = 0.38 + (1 - snow) * 0.28;
  sun.intensity = 2.3 - snow * 0.65;
  sun.color.set(lerpHex('#fff1d0', '#dce4ee', snow));
  hemi.intensity = 1.55 - snow * 0.28;
  hemi.color.set(lerpHex('#eef7ff', '#d7dee6', snow));
  hemi.groundColor.set(lerpHex('#80a050', '#8d9a90', snow * 0.7 + autumn * 0.3));
  const c = _tintC;
  for (const { mesh, items, colorOf } of climateMeshes) {
    items.forEach((item, i) => {
      c.set(colorOf(look, item, snow));
      mesh.setColorAt(i, c);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}
const terrainGroup = new THREE.Group();
scene.add(terrainGroup);
const white = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
const dummy = new THREE.Object3D();
let mountains = [];
let hideables = []; // smådetaljer som göms när något byggs på rutan

// Vitt skum som andas längs stränderna
const foamMat = new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.6, depthWrite: false });
foamMat.onBeforeCompile = shader => {
  shader.uniforms.uTime = fxUniforms.uTime;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float foamPhase = uTime * 1.6 + instanceMatrix[3].x * 1.1 + instanceMatrix[3].z * 1.4;
      transformed.z = transformed.z * (0.75 + 0.45 * sin(foamPhase + position.x * 5.0)) + 0.025 * sin(foamPhase);
      transformed.y += 0.012 * sin(foamPhase + position.x * 7.0);`);
};

function instances(g, color, list, place, material = white, shadows = true) {
  if (!list.length) return null;
  const m = new THREE.InstancedMesh(g, material, list.length);
  const c = new THREE.Color();
  list.forEach((item, i) => {
    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    const shade = place(item, dummy);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    m.setColorAt(i, c.set(color).offsetHSL(0, 0, shade || 0));
  });
  m.castShadow = shadows;
  m.receiveShadow = true;
  m.frustumCulled = false;
  terrainGroup.add(m);
  return m;
}
// Bakade detaljer; items har x, z (världen), k (storlek), turn och eventuellt tile
function scatter(g, items, y, shadows = false) {
  const m = instances(g, '#ffffff', items, (d, o) => {
    o.position.set(d.x, y, d.z);
    o.rotation.y = d.turn || 0;
    o.scale.setScalar(d.k || 1);
    return d.shade || 0;
  }, paintMat, shadows);
  if (!m) return;
  items.forEach((d, i) => {
    if (!d.tile) return;
    const matrix = new THREE.Matrix4();
    m.getMatrixAt(i, matrix);
    hideables.push({ mesh: m, i, x: d.tile.x, y: d.tile.y, matrix, hidden: false });
  });
}
const noMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
function hideUnderBuildings() {
  for (const h of hideables) {
    const covered = Boolean(state?.tiles[h.y]?.[h.x]?.building);
    if (covered === h.hidden) continue;
    h.hidden = covered;
    h.mesh.setMatrixAt(h.i, covered ? noMatrix : h.matrix);
    h.mesh.instanceMatrix.needsUpdate = true;
  }
}

// Träd: fem sorter. Löv och snö styrs av klimat-shader, så de inte hoppar vid årstidsbyte.
function treeGeometry(kind) {
  const look = SEASONS.summer;
  return baked(`tree${kind}`, g => {
    const leaves = (m, amount = 0.05) => tag(m, { sway: amount, base: 0.15, snow: 0.55 });
    const trunk = h => cyl(g, 0.034, 0.048, h, '#7a4a24', 0, 0, 0, 5);
    if (kind < 2) {
      trunk(0.13);
      const tiers = kind === 0
        ? [[0.23, 0.32, 0.09], [0.17, 0.31, 0.27]]
        : [[0.18, 0.27, 0.09], [0.145, 0.27, 0.25], [0.105, 0.27, 0.41]];
      tiers.forEach(([r, h, y], i) => {
        leaves(cone(g, r, h, tone(look.pine, i * 0.045 - kind * 0.025), 0, y, 0, 7), 0.05).rotation.y = i * 0.5;
      });
    } else if (kind === 2) {
      const leaf = look.leaf;
      trunk(0.22);
      leaves(ball(g, 0.2, leaf, 0, 0.36, 0, 1));
      leaves(ball(g, 0.12, tone(leaf, 0.07), 0.09, 0.48, 0.05));
    } else if (kind === 3) {
      const leaf = tone(look.leaf, 0.08);
      trunk(0.26);
      leaves(ball(g, 0.15, leaf, 0, 0.41, 0, 1), 0.07).scale.set(0.95, 1.2, 0.95);
      leaves(ball(g, 0.085, tone(leaf, 0.06), 0.06, 0.57, 0.02), 0.07);
    } else {
      const leaf = tone(look.leaf, -0.06, 0.015);
      trunk(0.18);
      leaves(ball(g, 0.18, leaf, -0.05, 0.31, 0, 1)).scale.set(1.1, 0.9, 1);
      leaves(ball(g, 0.14, tone(leaf, 0.07), 0.13, 0.35, 0.04));
      for (let i = 0; i < 3; i++) leaves(box(g, 0.032, 0.032, 0.032, '#e0382c', Math.sin(i * 2.4) * 0.15 - 0.04, 0.3 + i * 0.04, 0.14 + (i % 2) * 0.03));
    }
  });
}

// Berg av stora kantiga stenblock. Snö på topparna kommer via klimat-shader.
function mountainGeometry(shape) {
  return geo(`mountain${shape}`, () => {
    const g = new THREE.Group();
    const rand = seeded(shape * 31 + 7);
    const k = 0.84 + (shape % 5) * 0.08;
    const flip = shape % 2 ? -1 : 1;
    const block = (x, y, z, r, h, color) =>
      rockBlock(g, rand, x * flip, y * k, z, r, h * k, color, { seg: 5, taper: 0.78, capH: 0.055 });
    block(-0.06, 0, -0.06, 0.46, 0.4, '#999ea3');
    block(-0.12, 0.37, -0.1, 0.34, 0.33, '#abb0b3');
    block(-0.08, 0.67, -0.11, 0.23, 0.29, '#bbbfc0');
    block(0.2, 0, 0.12, 0.29, 0.34, '#aeb2b4');
    block(0.17, 0.31, 0.08, 0.19, 0.22, '#bdc1c1');
    block(-0.23, 0, 0.21, 0.23, 0.23, '#a2a7aa');
    block(0.09, 0, 0.33, 0.13, 0.13, '#b6babb');
    block(0.24, 0, -0.26, 0.19, 0.21, '#91969c');
    for (let i = 0; i < 3; i++) {
      const a = i * 2.2 + rand();
      ball(g, 0.05 + rand() * 0.04, '#a9adb0', Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4).rotation.set(a, a * 2, 0);
    }
    const pine = SEASONS.summer.pine;
    for (const [x, z] of [[0.38, 0.33], [-0.06, 0.41]]) {
      tag(cone(g, 0.075, 0.17, pine, x * flip, 0.02, z, 6), { snow: 0.45 });
      tag(cone(g, 0.052, 0.13, tone(pine, 0.07), x * flip, 0.12, z, 6), { snow: 0.8 });
    }
    return bake(g, true).still;
  });
}

// === KRONA-JARN START: IRONHILL_GEO ===
function ironhillGeometry(shape) {
  return geo(`ironhill${shape}`, () => {
    const g = new THREE.Group();
    const rand = seeded(shape * 41 + 19);
    const k = 0.84 + (shape % 5) * 0.08;
    const flip = shape % 2 ? -1 : 1;
    const rust = ['#7a3a32', '#8f4a3c', '#6a322a', '#a05640', '#5c2c26', '#b46848'];
    const block = (x, y, z, r, h, color) =>
      rockBlock(g, rand, x * flip, y * k, z, r, h * k, color, { seg: 5, taper: 0.78, capH: 0.055 });
    block(-0.06, 0, -0.06, 0.46, 0.4, rust[0]);
    block(-0.12, 0.37, -0.1, 0.34, 0.33, rust[1]);
    block(-0.08, 0.67, -0.11, 0.23, 0.29, rust[2]);
    block(0.2, 0, 0.12, 0.29, 0.34, rust[3]);
    block(0.17, 0.31, 0.08, 0.19, 0.22, rust[4]);
    block(-0.23, 0, 0.21, 0.23, 0.23, rust[5]);
    block(0.09, 0, 0.33, 0.13, 0.13, rust[1]);
    block(0.24, 0, -0.26, 0.19, 0.21, rust[0]);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.2 + rand();
      ball(g, 0.05 + rand() * 0.04, rust[i % rust.length], Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4).rotation.set(a, a * 2, 0);
    }
    return bake(g, true).still;
  });
}
// === KRONA-JARN END: IRONHILL_GEO ===

function buildTerrain() {
  for (const child of [...terrainGroup.children]) {
    terrainGroup.remove(child);
    if (child.isInstancedMesh) child.dispose();
  }
  mountains = [];
  hideables = [];
  climateMeshes = [];
  const look = climateNow().look;
  const all = state.tiles.flat();
  // Under en bro rinner floden, så där ritas vatten och ingen mark
  const wet = t => t.terrain === 'water' || t.terrain === 'bridge';
  const land = all.filter(t => !wet(t));
  const at = (t, o, y) => o.position.set(W(t.x + 0.5), y, W(t.y + 0.5));

  const dirtBySoil = ['#c4a46e', '#9a6a38', '#543318'];
  for (const grade of [0, 1, 2]) {
    const tiles = land.filter(t => (t.soil ?? 1) === grade);
    instances(geo('soil', () => new THREE.BoxGeometry(1, 0.9, 1)), dirtBySoil[grade], tiles, (t, o) => {
      at(t, o, TOP - 0.55);
      return (t.decorSeed % 5 - 2) * 0.008;
    });
  }
  for (const grade of [0, 1, 2]) {
    const tiles = land.filter(t => (t.soil ?? 1) === grade);
    // Bara ovansidan, en aning in över grannen. Med sidor syns en tunn streckad linje mellan rutorna.
    const turf = instances(geo('turf', () => new THREE.PlaneGeometry(1.002, 1.002).rotateX(-Math.PI / 2)), soilTurfHex(look.grass, grade), tiles, (t, o) => {
      at(t, o, TOP);
    });
    trackClimate(turf, tiles, lookNow => soilTurfHex(lookNow.grass, grade));
  }

  /* Stränder: gräskant, jordlager, stenar, skum och vass */
  const edges = [];
  for (const t of land) {
    SIDES.forEach(([dx, dy], i) => {
      const next = state.tiles[t.y + dy]?.[t.x + dx];
      if (next && !wet(next)) return;
      edges.push({ t, dx, dy, turn: dx ? Math.PI / 2 : 0, seed: t.decorSeed * 5 + i });
    });
  }
  const alongEdge = (e, o, out, slide, y) => o.position.set(
    W(e.t.x + 0.5) + e.dx * out + (e.dy ? slide : 0), y,
    W(e.t.y + 0.5) + e.dy * out + (e.dx ? slide : 0)
  );
  // Vallgraven har murade kanter i stället för gräs och stenar
  const moatEdges = edges.filter(e => state.tiles[e.t.y + e.dy]?.[e.t.x + e.dx]?.moat);
  drawMoatBanks(moatEdges);
  const wild = edges.filter(e => !moatEdges.includes(e));
  for (const grade of [0, 1, 2]) {
    const lips = wild.filter(e => (e.t.soil ?? 1) === grade);
    const lipMesh = instances(geo('lip', () => new THREE.BoxGeometry(1.04, 0.11, 0.075)), soilTurfHex(look.grass, grade), lips, (e, o) => {
      alongEdge(e, o, 0.485, 0, TOP - 0.045);
      o.rotation.y = e.turn;
    });
    trackClimate(lipMesh, lips, lookNow => soilTurfHex(lookNow.grass, grade));
  }
  instances(geo('strata', () => new THREE.BoxGeometry(1.02, 0.06, 0.04)), '#7c5028', wild, (e, o) => {
    alongEdge(e, o, 0.495, 0, 0.17 + (e.seed % 3) * 0.02);
    o.rotation.y = e.turn;
  });
  const shoreStones = wild.flatMap(e => [0, 1].map(n => ({ e, n, r: seeded(e.seed * 11 + n)() })));
  const pebbles = instances(geo('pebble', () => new THREE.IcosahedronGeometry(0.1, 0)), '#a2a5a3', shoreStones, ({ e, n, r }, o) => {
    alongEdge(e, o, 0.49 + r * 0.05, (n - 0.5) * 0.46 + (r - 0.5) * 0.16, 0.03 + r * 0.07);
    o.scale.set(0.6 + r * 0.8, 0.5 + ((r * 7) % 1) * 0.7, 0.6 + ((r * 3) % 1) * 0.6);
    o.rotation.set(r * 6, r * 11, r * 4);
    return (r - 0.5) * 0.12;
  });
  trackClimate(pebbles, shoreStones, (lookNow, item, snow) => lerpHex('#a2a5a3', '#bac5ce', snow));
  instances(geo('foam', () => new THREE.PlaneGeometry(1.02, 0.1, 8, 1).rotateX(-Math.PI / 2)), '#ffffff', wild, (e, o) => {
    alongEdge(e, o, 0.6, 0, 0.088);
    o.rotation.y = e.turn;
  }, foamMat, false);

  const reeds = [];
  for (const e of edges) {
    if (e.seed % 7 !== 0) continue;
    const r = seeded(e.seed)();
    reeds.push({
      x: W(e.t.x + 0.5) + e.dx * 0.62 + (e.dy ? (r - 0.5) * 0.6 : 0),
      z: W(e.t.y + 0.5) + e.dy * 0.62 + (e.dx ? (r - 0.5) * 0.6 : 0),
      k: 0.8 + r * 0.5,
      turn: r * 6
    });
  }
  scatter(baked('reeds', g => {
    for (let i = 0; i < 5; i++) {
      const x = Math.sin(i * 2.4) * 0.06, z = Math.cos(i * 2.4) * 0.06, h = 0.18 + (i % 3) * 0.05;
      tag(cone(g, 0.012, h, '#6f9a3c', x, -0.02, z, 3), { sway: 0.14, base: 0, snow: 0.4 });
      if (i % 2 === 0) tag(cyl(g, 0.012, 0.012, 0.05, '#7a4a24', x, h - 0.04, z, 5), { sway: 0.14, base: 0 });
    }
  }), reeds, 0.04);

  const pads = [];
  for (const t of all) {
    if (t.terrain !== 'water' || t.decorSeed % 3) continue;
    const banks = SIDES.filter(([dx, dy]) => {
      const n = state.tiles[t.y + dy]?.[t.x + dx];
      return n && !wet(n);
    }).length;
    if (banks < 2) continue;
    const rand = seeded(t.decorSeed);
    pads.push({ x: W(t.x + 0.5) + (rand() - 0.5) * 0.4, z: W(t.y + 0.5) + (rand() - 0.5) * 0.4, k: 0.8 + rand() * 0.5, turn: rand() * 6 });
  }
  scatter(baked('lilies', g => {
    for (const [x, z, r] of [[0, 0, 0.09], [0.15, 0.07, 0.065], [-0.07, 0.14, 0.05]]) {
      cyl(g, r, r, 0.012, '#4c8a35', x, 0, z, 8);
      cyl(g, r * 0.55, r * 0.55, 0.006, '#66a544', x, 0.01, z, 7);
    }
    for (let i = 0; i < 5; i++) cone(g, 0.016, 0.045, '#f7c6d6', Math.sin(i * 1.256) * 0.022, 0.012, Math.cos(i * 1.256) * 0.022, 4);
    ball(g, 0.016, '#ffd34d', 0, 0.04, 0);
  }), pads, 0.088);

  /* Grunt vatten är ljusare, så att man ser var det går att bygga broar */
  const shallowSet = all.filter(t => t.terrain === 'bridge' || (t.terrain === 'water' && !isDeep(t)));
  const shallowMesh = instances(geo('shallow', () => new THREE.BoxGeometry(1, 0.004, 1)), tone(look.sea, 0.09), shallowSet, (t, o) => { at(t, o, 0.082); });
  trackClimate(shallowMesh, shallowSet, lookNow => tone(lookNow.sea, 0.09));

  /* Broar: plank, räcken och stenfot, vända längs vägen över vattnet */
  const bridges = all.filter(t => t.terrain === 'bridge').map(t => {
    const ways = (dx, dy) => [-1, 1].filter(k => {
      const n = state.tiles[t.y + dy * k]?.[t.x + dx * k];
      return n && n.terrain !== 'water';
    }).length;
    return { x: W(t.x + 0.5), z: W(t.y + 0.5), k: 1, turn: ways(1, 0) >= ways(0, 1) ? 0 : Math.PI / 2 };
  });
  scatter(baked('bridge', g => {
    box(g, 1.02, 0.06, 0.66, '#8a5a2b', 0, -0.055, 0);
    for (let i = 0; i < 6; i++) box(g, 0.14, 0.015, 0.64, i % 2 ? '#c08e52' : '#b07d46', -0.425 + i * 0.17, 0, 0);
    for (const z of [-0.31, 0.31]) {
      for (const x of [-0.46, 0, 0.46]) box(g, 0.055, 0.19, 0.055, '#6f4620', x, 0, z);
      box(g, 1.02, 0.035, 0.04, '#a8763f', 0, 0.16, z);
    }
    box(g, 0.16, 0.5, 0.5, '#b9b4a8', 0, -0.55, 0);
  }), bridges, TOP, true);

  /* Gräsmarken: tuvor, blommor, stenar och buskar */
  const tufts = [], flowers = [[], []], rocks = [], shrubs = [];
  for (const t of all) {
    if (t.terrain !== 'grass' && t.terrain !== 'forest') continue;
    const rand = seeded(t.decorSeed * 13 + t.x * 101 + t.y);
    const spot = (extra = {}) => ({ tile: t, x: W(t.x + 0.5) + (rand() - 0.5) * 0.8, z: W(t.y + 0.5) + (rand() - 0.5) * 0.8, k: 0.7 + rand() * 0.6, turn: rand() * 6.3, ...extra });
    const n = Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) tufts.push(spot());
    if (rand() < 0.2) flowers[Math.floor(rand() * 2)].push(spot());
    if (rand() < 0.09) rocks.push(spot());
    if (rand() < (t.terrain === 'forest' ? 0.4 : 0.035)) shrubs.push(spot());
  }
  const blade = '#62ac34';
  scatter(baked('tuft', g => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1;
      const b = cone(g, 0.022, 0.065 + i * 0.015, tone(blade, (i % 2) * 0.05), Math.sin(a) * 0.03, -0.005, Math.cos(a) * 0.03, 3);
      b.rotation.set(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3);
      tag(b, { sway: 0.2, base: 0.01, snow: 0.5 });
    }
  }), tufts, TOP);
  [['#f6f3ea', '#ffd34d'], ['#e8647c', '#9d74d8']].forEach((colors, v) => {
    scatter(baked(`flowers${v}`, g => {
      for (let i = 0; i < 5; i++) {
        const x = Math.sin(i * 2.4) * (0.03 + i * 0.012), z = Math.cos(i * 2.4) * (0.03 + i * 0.012);
        tag(cone(g, 0.007, 0.06, '#4f8f3a', x, 0, z, 3), { sway: 0.2, base: 0.01, snow: 0.35 });
        tag(ball(g, 0.017, colors[i % 2], x, 0.063, z), { sway: 0.2, base: 0.01, snow: 0.55 });
      }
    }), flowers[v], TOP);
  });
  scatter(baked('rocks', g => {
    ball(g, 0.07, '#adb1b3', 0, 0.028, 0).rotation.set(0.4, 1, 0);
    ball(g, 0.04, '#c3c6c4', 0.08, 0.016, 0.025).rotation.set(1, 0.2, 0.5);
  }), rocks, TOP, true);
  scatter(baked('shrub', g => {
    const c = '#48982f';
    tag(ball(g, 0.085, c, 0, 0.05, 0), { snow: 0.55 });
    tag(ball(g, 0.058, tone(c, 0.07), 0.075, 0.035, 0.025), { snow: 0.45 });
  }), shrubs, TOP, true);

  /* Skog */
  const trees = all.filter(t => t.terrain === 'forest').flatMap(t => {
    const rand = seeded(t.decorSeed + t.x * 57 + t.y * 131);
    const mostlyPine = rand() < 0.62;
    const spots = [[-0.25, -0.22], [0.23, -0.1], [-0.08, 0.25]];
    if (rand() < 0.5) spots.push([0.29, 0.29]);
    return spots.map(([dx, dz]) => {
      const pine = rand() < (mostlyPine ? 0.88 : 0.2);
      return {
        x: W(t.x + 0.5) + dx + (rand() - 0.5) * 0.14,
        z: W(t.y + 0.5) + dz + (rand() - 0.5) * 0.14,
        k: 0.68 + rand() * 0.5,
        turn: rand() * 6.3,
        shade: (rand() - 0.5) * 0.14,
        kind: pine ? (rand() < 0.65 ? 0 : 1) : 2 + Math.floor(rand() * 3)
      };
    });
  });
  for (let kind = 0; kind < 5; kind++) scatter(treeGeometry(kind), trees.filter(t => t.kind === kind), TOP, true);

  /* Berg */
  for (const t of all.filter(t => t.terrain === 'mountain')) {
    const g = new THREE.Group();
    g.position.set(W(t.x + 0.5), TOP, W(t.y + 0.5));
    g.userData.cell = { gx: t.x, gy: t.y };
    const m = new THREE.Mesh(mountainGeometry(t.decorSeed % 7), paintMat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    terrainGroup.add(g);
    mountains.push(g);
  }
  // === KRONA-JARN START: IRONHILL_MESH ===
  for (const t of all.filter(t => t.terrain === 'ironhill')) {
    const g = new THREE.Group();
    g.position.set(W(t.x + 0.5), TOP, W(t.y + 0.5));
    g.userData.cell = { gx: t.x, gy: t.y };
    const m = new THREE.Mesh(ironhillGeometry(t.decorSeed % 7), paintMat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    terrainGroup.add(g);
    mountains.push(g);
  }
  // === KRONA-JARN END: IRONHILL_MESH ===
}


/* ---------- Plantor: jordhög, grodd och unga träd ---------- */
const saplingGroup = new THREE.Group();
scene.add(saplingGroup);
let saplingSig = '';
function saplingGeometry(stage) {
  const look = SEASONS.summer;
  return baked(`sapling${stage}`, g => {
    cyl(g, 0.07, 0.1, 0.035, '#6b4a2b', 0, 0, 0, 7);
    ball(g, 0.045, '#7a5632', 0.05, 0.02, 0.03);
    if (stage === 1) {
      tag(cone(g, 0.025, 0.09, tone(look.pine, 0.1), 0, 0.035, 0, 5), { sway: 0.1, base: 0.04 });
    }
  });
}
function syncSaplings() {
  const list = [];
  let sig = '';
  for (const row of state.tiles) {
    for (const t of row) {
      const sp = t.sprout;
      if (!sp || t.building) continue;
      const g = sp.planted === false ? -1 : Math.max(0, Math.min(1, 1 - sp.workLeft / (sp.work || CONFIG.lumberPlantWork)));
      const q = g < 0 ? -1 : Math.round(g * 12);
      list.push({ t, q });
      sig += `${t.x},${t.y},${q};`;
    }
  }
  if (sig === saplingSig) return;
  saplingSig = sig;
  for (const child of [...saplingGroup.children]) {
    saplingGroup.remove(child);
    child.dispose?.();
  }
  const buckets = new Map();
  const add = (key, geometry, item) => {
    if (!buckets.has(key)) buckets.set(key, { geometry, items: [] });
    buckets.get(key).items.push(item);
  };
  for (const { t, q } of list) {
    const rand = seeded(t.decorSeed + t.x * 57 + t.y * 131);
    const base = { x: W(t.x + 0.5) + (rand() - 0.5) * 0.3, z: W(t.y + 0.5) + (rand() - 0.5) * 0.3, turn: rand() * 6.3 };
    const kind = rand() < 0.6 ? (rand() < 0.65 ? 0 : 1) : 2 + Math.floor(rand() * 3);
    if (q < 0) add('mound', saplingGeometry(0), { ...base, k: 1 });
    else if (q < 3) add('seed', saplingGeometry(1), { ...base, k: 1 + q * 0.15 });
    else add(`tree${kind}`, treeGeometry(kind), { ...base, k: 0.3 + (q / 12) * 0.4 });
  }
  const c = new THREE.Color('#ffffff');
  for (const { geometry, items } of buckets.values()) {
    const m = new THREE.InstancedMesh(geometry, paintMat, items.length);
    items.forEach((d, i) => {
      dummy.position.set(d.x, TOP, d.z);
      dummy.rotation.set(0, d.turn, 0);
      dummy.scale.setScalar(d.k);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, c);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    saplingGroup.add(m);
  }
}

/* ---------- Hav ---------- */
const seaGeo = new THREE.PlaneGeometry(220, 220, 130, 130);
seaGeo.rotateX(-Math.PI / 2);
const seaMat = new THREE.MeshLambertMaterial({ color: '#3d9bd6', flatShading: true });
const sea = new THREE.Mesh(seaGeo, seaMat);
sea.receiveShadow = true;
scene.add(sea);
const seaPos = seaGeo.attributes.position;
// Anropas en gång per bildruta, efter att husen animerats
function waves(t) {
  for (let i = 0; i < seaPos.count; i++) {
    const x = seaPos.getX(i), z = seaPos.getZ(i);
    seaPos.setY(i, Math.sin(x * 1.1 + t * 1.5) * 0.034 + Math.sin(z * 1.4 + t * 1.1) * 0.034 + Math.sin((x + z) * 0.55 - t * 0.9) * 0.012);
  }
  seaPos.needsUpdate = true;

  fxUniforms.uTime.value = t;
  hideUnderBuildings();
  smokeCloud.count = smokeUsed;
  smokeCloud.instanceMatrix.needsUpdate = true;
  smokeFade.needsUpdate = true;
  flameCloud.count = flameUsed;
  flameCloud.instanceMatrix.needsUpdate = true;
  smokeUsed = flameUsed = 0;
}

/* ---------- Håller världen i takt med spelet ---------- */
const buildingGroup = new THREE.Group();
scene.add(buildingGroup);
const buildings = new Map(); // "x,y" → { sig, group }
let terrainSig = '';

// Hur högt bygget har kommit: inget förrän materialet är framburet
const siteRise = c => {
  ensureBuild(c);
  const haul = c.trips ? c.delivered / c.trips : 1;
  const labor = c.work ? 1 - c.workLeft / c.work : 1;
  return Math.max(0, Math.min(1, haul * 0.45 + labor * 0.55));
};
function makeScaffold(type) {
  const g = new THREE.Group();
  const [w, d] = sizeOf(type);
  g.scale.set(w, 1, d);
  if (type !== 'road') {
    const h = Math.max(0.3, HEIGHT[type] * 0.75);
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) box(g, 0.035, h, 0.035, '#8a5a2b', x, 0, z);
    for (const y of [h * 0.55, h - 0.03]) {
      for (const side of [-0.42, 0.42]) {
        box(g, 0.88, 0.025, 0.025, '#b07d46', 0, y, side);
        box(g, 0.025, 0.025, 0.88, '#b07d46', side, y, 0);
      }
    }
  }
  // Materialhög
  for (let i = 0; i < 3; i++) box(g, 0.22, 0.04, 0.05, '#c99455', 0.22, i * 0.04, 0.34);
  box(g, 0.09, 0.07, 0.09, '#c9c5bb', -0.28, 0, 0.34);
  return g;
}
function removeBuilding(entry) {
  buildingGroup.remove(entry.group);
  if (entry.scaffold) buildingGroup.remove(entry.scaffold);
  if (entry.paths) pathGroup.remove(entry.paths);
}

/* ---------- Stigar från dörrarna till vägen ----------
   Har en byggnad en dörr som pekar mot en väg i rutan intill går en liten stig dit, av trä eller sten
   beroende på vägen. Var dörren sitter läses ur modellen (collectDoors), så det gäller alla byggnader. */
const pathGroup = new THREE.Group();
scene.add(pathGroup);
const PATH_W = 0.16;
const pathGeos = new Map();
function doorPathGeo(stone, len) {
  const key = `${stone ? 1 : 0}.${Math.round(len * 20)}`;
  if (!pathGeos.has(key)) {
    const g = new THREE.Group();
    box(g, PATH_W, 0.017, len, stone ? '#8f8b81' : '#a8855a', 0, 0, len / 2);
    let k = 0;
    if (stone) {
      for (let z = 0.06; z < len - 0.03; z += 0.075, k++) {
        for (const x of [-0.04, 0.04]) {
          box(g, 0.065, 0.012, 0.06, k % 3 === 0 ? '#d6d3ca' : k % 3 === 1 ? '#bcb8ad' : '#c9c5bb', x, 0.011, z).rotation.y = ((k * 7) % 5 - 2) * 0.1;
        }
      }
      for (const x of [-PATH_W / 2 + 0.01, PATH_W / 2 - 0.01]) box(g, 0.02, 0.022, len, '#6f6b62', x, 0, len / 2);
    } else {
      for (let z = 0.05; z < len - 0.02; z += 0.085, k++) box(g, PATH_W - 0.02, 0.011, 0.05, k % 2 ? '#c99a60' : '#b4834a', 0, 0.011, z);
    }
    pathGeos.set(key, bake(g, false, false).still);
  }
  return pathGeos.get(key);
}
// Möjliga stigar för en byggnad: var dörrarna hamnar i världen och vilken ruta som ligger utanför dem.
function doorCandidates(t, b, variant) {
  const out = [];
  if (b.build || !BUILD_DEFS[b.type]) return out;
  const { doors, fit } = buildingTemplate(b.type, 0, variant);
  if (!doors.length) return out;
  const sc = fit.xz * levelMulOf(b.type, b.level);
  const [fw, fh] = sizeOf(b.type, b.rot);
  const yaw = buildingYaw(b.rot), cos = Math.round(Math.cos(yaw)), sin = Math.round(Math.sin(yaw));
  const cells = footprint(t.x, t.y, b.type, b.rot);
  for (const d of doors) {
    const lx = d.x * sc, lz = d.z * sc;
    const wx = t.x + fw / 2 + lx * cos + lz * sin, wz = t.y + fh / 2 - lx * sin + lz * cos;
    const dx = d.dx * cos + d.dz * sin, dz = -d.dx * sin + d.dz * cos;
    const gx = Math.floor(wx - dx * 0.05), gy = Math.floor(wz - dz * 0.05);
    if (!cells.some(([cx, cy]) => cx === gx && cy === gy)) continue;
    const nx = gx + dx, ny = gy + dz;
    // Var vägbädden börjar: ROAD_W/2 från mitten av grannrutan
    const bedEdge = dx ? nx + 0.5 - dx * ROAD_W / 2 : ny + 0.5 - dz * ROAD_W / 2;
    const along = dx ? (bedEdge - wx) * dx : (bedEdge - wz) * dz;
    const len = along + 0.04;
    if (len < 0.05 || len > 0.95) continue;
    out.push({ nx, ny, x: wx, z: wz, yaw: Math.atan2(dx, dz), len });
  }
  return out;
}
// Var man står när man är framme vid en byggnad: strax utanför dörren, helst en som har en väg utanför.
// Ger null om byggnaden inte har någon dörr (eller inte är ritad än).
function doorSpot(gx, gy) {
  const entry = buildings.get(`${gx},${gy}`);
  if (!entry || !entry.cands || !entry.cands.length || !state) return null;
  const roadOutside = c => {
    const nb = state.tiles[c.ny]?.[c.nx]?.building;
    return Boolean(nb && nb.type === 'road' && !nb.build);
  };
  const c = entry.cands.find(roadOutside) || entry.cands[0];
  return { x: c.x + Math.sin(c.yaw) * 0.14, y: c.z + Math.cos(c.yaw) * 0.14, inX: c.x, inY: c.z };
}
/* ---------- Var man arbetar ----------
   Äppelplockare står vid ett träd, fiskare på bryggan, herdar bland fåren och bönder mellan raderna.
   Platsen slumpas för varje tur, så att inte alla står på samma ställe. Mått i modellens egna koordinater.
   Åkern, äppelgården och hagarna har sina i fields.js och cattle.js. */
const WORK_SPOTS = {
  // På bryggan, vänd ut mot vattnet (+z). Båten ligger till höger.
  fishery(rnd) {
    const x = -0.28 + rnd() * 0.26, z = 0.16 + rnd() * 0.18;
    return { x, z, ax: x, az: z + 1 };
  },
  // Stenhuggare vid brottväggen eller vid bänken med det halvfärdiga blocket
  quarry(rnd) {
    if (rnd() < 0.6) { const x = -0.1 + rnd() * 0.2; return { x, z: 0.04 + rnd() * 0.04, ax: x, az: -0.14 }; }
    return { x: -0.2, z: 0.44, ax: -0.33, az: 0.35 };
  },
  // Skogshuggare vid huggkubben eller de nyplanterade granarna
  lumber(rnd) {
    if (rnd() < 0.6) return { x: 0.13 + rnd() * 0.05, z: 0.42, ax: 0.02, az: 0.36 };
    return { x: -0.24 + rnd() * 0.04, z: 0.38, ax: -0.38, az: 0.38 };
  },
  // Kolare framför milan, vid stegen eller vid den nya milan
  charcoal(rnd) {
    if (rnd() < 0.3) return { x: -0.18, z: 0.42, ax: -0.34, az: 0.34 };
    return { x: 0.02 + rnd() * 0.12, z: 0.22 + rnd() * 0.06, ax: -0.15, az: -0.14 };
  },
  // Gruvarbetare vid skrädstenen, schaktet eller skottkärran
  ironmine(rnd) {
    const k = rnd();
    if (k < 0.4) return { x: 0.03, z: 0.37, ax: 0, az: 0.25 };
    if (k < 0.7) return { x: 0.2 + rnd() * 0.1, z: 0.13, ax: 0.26, az: -0.1 };
    return { x: -0.3, z: 0.24, ax: -0.19, az: 0.24 };
  }
};
const workVec = new THREE.Vector3();
function workSpot(gx, gy) {
  const entry = buildings.get(`${gx},${gy}`);
  const gen = entry && WORK_SPOTS[entry.group.userData.type];
  const b = state?.tiles[gy]?.[gx]?.building;
  if (!gen || !b || b.build) return null;
  const group = entry.group;
  group.updateMatrixWorld(true);
  const sp = gen(Math.random, group.userData.variant);
  const half = mapSize / 2;
  group.localToWorld(workVec.set(sp.x, 0, sp.z));
  const x = workVec.x + half, y = workVec.z + half;
  group.localToWorld(workVec.set(sp.ax, 0, sp.az));
  return { x, y, ax: workVec.x + half, ay: workVec.z + half };
}
function syncDoorPaths(entry, t, b) {
  if (isPassage(b.type) || isWallType(b.type) || b.type === 'moat') return;
  if (entry.candRot !== (b.rot || 0)) {
    entry.candRot = b.rot || 0;
    entry.cands = doorCandidates(t, b, b.type === 'castle' ? b.level : variantFor(b.type, t.x, t.y));
    entry.pathSig = null;
  }
  let sig = '';
  const active = [];
  for (const c of entry.cands) {
    const nb = state.tiles[c.ny]?.[c.nx]?.building;
    if (nb && nb.type === 'road' && !nb.build) {
      sig += (nb.level > 1 ? 2 : 1);
      active.push({ c, stone: nb.level > 1 });
    } else sig += 0;
  }
  if (sig === entry.pathSig) return;
  entry.pathSig = sig;
  if (entry.paths) { pathGroup.remove(entry.paths); entry.paths = null; }
  if (!active.length) return;
  const g = new THREE.Group();
  for (const { c, stone } of active) {
    const m = new THREE.Mesh(doorPathGeo(stone, c.len), paintMat);
    m.receiveShadow = true;
    m.position.set(W(c.x), TOP, W(c.z));
    m.rotation.y = c.yaw;
    g.add(m);
  }
  entry.paths = g;
  pathGroup.add(g);
}

function syncWorld() {
  let sig = '';
  const seen = new Set();
  for (const row of state.tiles) {
    for (const t of row) {
      sig += t.terrain[0] + t.terrain[1] + (t.soil ?? 1);
      const b = t.building;
      if (!b || b.type === 'part') continue;
      const key = `${t.x},${t.y}`;
      const mask = buildMask(b.type, t.x, t.y, true);
      const bsig = `${b.type}.${b.level}.${mask}.${isRuin(b) ? 'ruin' : b.build ? 'site' : ''}`;
      seen.add(key);
      let entry = buildings.get(key);
      if (entry && entry.sig === bsig) {
        entry.group.rotation.y = buildingYaw(b.rot);
        if (b.build && !isRuin(b)) {
          entry.group.userData.rise = 0.12 + 0.88 * siteRise(b.build);
          applyBuildingScale(entry.group);
        }
        syncDoorPaths(entry, t, b);
        continue;
      }
      if (entry) removeBuilding(entry);
      const group = makeBuilding(b.type === 'road' && b.level > 1 ? 'stoneroad' : b.type, mask, b.type === 'castle' ? b.level : 0);
      const [fw, fh] = sizeOf(b.type, b.rot);
      group.position.set(W(t.x + fw / 2), TOP, W(t.y + fh / 2));
      group.rotation.y = buildingYaw(b.rot);
      // Stora byggnader växer mindre, så att de inte går in i grannarna. Borgen ritas om per nivå.
      // Modellen är redan anpassad till rutan, så uppgraderingar växer bara lite för att inte gå in i grannarna.
      group.userData.levelMul = levelMulOf(b.type, b.level);
      group.userData.levelRise = levelRiseOf(b.type, b.level);
      applyBuildingScale(group);
      group.userData.cell = { gx: t.x, gy: t.y };
      buildingGroup.add(group);
      let scaffold = null;
      if (b.build && !isRuin(b)) {
        group.userData.rise = 0.12 + 0.88 * siteRise(b.build);
        applyBuildingScale(group);
        scaffold = makeScaffold(b.type);
        scaffold.position.copy(group.position);
        scaffold.rotation.y = group.rotation.y;
        scaffold.userData.cell = group.userData.cell;
        buildingGroup.add(scaffold);
      }
      entry = { sig: bsig, group, scaffold, paths: null, pathSig: '', cands: null, candRot: -1 };
      buildings.set(key, entry);
      syncDoorPaths(entry, t, b);
    }
  }
  for (const [key, entry] of buildings) {
    if (seen.has(key)) continue;
    removeBuilding(entry);
    buildings.delete(key);
  }
  if (sig !== terrainSig) {
    terrainSig = sig;
    buildTerrain();
  }
  syncSaplings();
  applyClimate();
}

// Genomskinlig förhandsvisning av det man håller på att bygga: hela modellen blir grön där det går att bygga, annars röd
const ghostMats = {
  ok: new THREE.MeshLambertMaterial({ color: '#4ade80', emissive: '#14532d', transparent: true, opacity: 0.62, depthWrite: false }),
  bad: new THREE.MeshLambertMaterial({ color: '#ef4444', emissive: '#7f1d1d', transparent: true, opacity: 0.62, depthWrite: false })
};
let ghost = null;
function syncGhost() {
  const rot = selectedBuildId && canRotateType(selectedBuildId) ? pendingBuildRot : 0;
  const def = selectedBuildId ? BUILD_DEFS[selectedBuildId] : null;
  const tile = def && pendingBuildTile ? state.tiles[pendingBuildTile.y]?.[pendingBuildTile.x] : null;
  const valid = tile ? canBuildOn(def, tile) && canAfford(def.cost) : false;
  const sig = tile ? `${selectedBuildId}.${pendingBuildTile.x}.${pendingBuildTile.y}.${rot}.${valid ? 1 : 0}` : '';
  if (ghost && ghost.userData.sig === sig) return;
  if (ghost) { scene.remove(ghost); ghost = null; }
  if (!sig) return;
  const { x, y } = pendingBuildTile;
  ghost = makeBuilding(selectedBuildId, buildMask(selectedBuildId, x, y), variantFor(selectedBuildId, x, y));
  const mat = valid ? ghostMats.ok : ghostMats.bad;
  ghost.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    o.material = mat;
    o.castShadow = false;
    o.receiveShadow = false;
  });
  const [gw, gh] = sizeOf(selectedBuildId, rot);
  ghost.position.set(W(x + gw / 2), TOP, W(y + gh / 2));
  ghost.rotation.y = buildingYaw(rot);
  ghost.userData.sig = sig;
  scene.add(ghost);
}

/* ---------- Byggzon: grönt där vald byggnad får stå, rött där det är för långt från väg ---------- */
const zone = { mesh: null, tex: null, data: null, n: 0, sig: '', at: 0 };
function roadDistances(n) {
  // Samma mått som tooFarFromRoad: rutor i rak linje (x + y) från närmaste väg eller borg, utan hänsyn till terräng
  const dist = new Int16Array(n * n).fill(32767);
  const queue = [];
  for (const row of state.tiles) for (const t of row) {
    const b = t.building;
    if (b && (isPassage(b.type) || b.type === 'castle')) { dist[t.y * n + t.x] = 0; queue.push(t.y * n + t.x); }
  }
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i], d = dist[k] + 1;
    if (d > BUILD_RANGE + 1) continue;
    const x = k % n, y = (k / n) | 0;
    if (x > 0 && dist[k - 1] > d) { dist[k - 1] = d; queue.push(k - 1); }
    if (x < n - 1 && dist[k + 1] > d) { dist[k + 1] = d; queue.push(k + 1); }
    if (y > 0 && dist[k - n] > d) { dist[k - n] = d; queue.push(k - n); }
    if (y < n - 1 && dist[k + n] > d) { dist[k + n] = d; queue.push(k + n); }
  }
  return dist;
}
function syncBuildZone() {
  const def = selectedBuildId ? BUILD_DEFS[selectedBuildId] : null;
  const show = def && state?.castle && def.id !== 'castle' && !isRoadBuild(def.id);
  if (!show) {
    if (zone.mesh) zone.mesh.visible = false;
    zone.sig = '';
    return;
  }
  const n = state.tiles.length;
  if (!zone.mesh || zone.n !== n) {
    if (zone.mesh) { scene.remove(zone.mesh); zone.tex.dispose(); }
    zone.n = n;
    zone.data = new Uint8Array(n * n * 4);
    zone.tex = new THREE.DataTexture(zone.data, n, n, THREE.RGBAFormat);
    zone.tex.magFilter = THREE.NearestFilter;
    zone.tex.minFilter = THREE.NearestFilter;
    zone.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(n, n).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: zone.tex, transparent: true, depthWrite: false })
    );
    zone.mesh.position.set(W(n / 2), TOP + 0.06, W(n / 2));
    zone.mesh.renderOrder = 1;
    scene.add(zone.mesh);
    zone.sig = '';
  }
  zone.mesh.visible = true;
  const now = performance.now();
  const sig = `${def.id}.${pendingBuildRot}.${state.buildCount || 0}.${state.turn}`;
  if (sig === zone.sig && now - zone.at < 2000) return;
  zone.sig = sig;
  zone.at = now;
  const dist = roadDistances(n);
  const data = zone.data;
  data.fill(0);
  for (const row of state.tiles) for (const t of row) {
    // Texturens rad 0 ligger längst ner (största y) när plattan ligger ner
    const o = ((n - 1 - t.y) * n + t.x) * 4;
    const open = !t.building && !t.chop && !BLOCKED_TERRAIN.includes(t.terrain);
    if (!open) continue;
    if (dist[t.y * n + t.x] > BUILD_RANGE) {
      data[o] = 230; data[o + 1] = 30; data[o + 2] = 30; data[o + 3] = 135;
    } else if (canBuildOn(def, t)) {
      data[o] = 190; data[o + 1] = 255; data[o + 2] = 120; data[o + 3] = 80;
    }
  }
  zone.tex.needsUpdate = true;
}

/* ---------- Glädjevy: färgad platta under varje bostad ---------- */
const joyGroup = new THREE.Group();
joyGroup.visible = false;
scene.add(joyGroup);
const joyPlateGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
let joySig = '';
function syncJoyView() {
  if (!joyView || !state) {
    if (joyGroup.visible) { joyGroup.visible = false; joySig = ''; }
    return;
  }
  const homes = homeListOf(state);
  const sig = homes.map(h => `${h.x},${h.y},${h.b.type},${h.b.rot || 0},${Math.round(joyOf(state, h.b))},${(h.b.folk || []).length ? 1 : 0}`).join('|');
  joyGroup.visible = true;
  if (sig === joySig) return;
  joySig = sig;
  for (const m of [...joyGroup.children]) { joyGroup.remove(m); m.material.dispose(); }
  for (const h of homes) {
    const [fw, fh] = sizeOf(h.b.type, h.b.rot);
    const [r, g, b] = joyColorRgb(joyOf(state, h.b));
    const empty = !(h.b.folk || []).length;
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), transparent: true, opacity: empty ? 0.35 : 0.9, depthWrite: false });
    const plate = new THREE.Mesh(joyPlateGeo, mat);
    // Lite större än fotavtrycket så att färgen syns runt huset
    plate.scale.set(fw + 0.55, 1, fh + 0.55);
    plate.position.set(W(h.x + fw / 2), TOP + 0.09, W(h.y + fh / 2));
    plate.renderOrder = 2;
    joyGroup.add(plate);
  }
}

/* ---------- Markerade rutor ---------- */
const marks = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(0.92, 0.92).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }),
  64 * 64 * 2
);
marks.frustumCulled = false;
scene.add(marks);
const frameMat = new THREE.MeshBasicMaterial({ color: '#ffe566' });
const selectFrame = new THREE.Group();
for (const [dx, dz, w, d] of [[0, -0.47, 1, 0.06], [0, 0.47, 1, 0.06], [-0.47, 0, 0.06, 1], [0.47, 0, 0.06, 1]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), frameMat);
  m.position.set(dx, 0, dz);
  selectFrame.add(m);
}
scene.add(selectFrame);
const markColor = new THREE.Color();

/* ---------- Räckvidd: en hel färgad yta med en linje runt ytterkanten, inga linjer mellan rutorna ---------- */
const EDGE_W = 0.09;
const rangeEdge = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial(),
  1024
);
rangeEdge.frustumCulled = false;
rangeEdge.visible = false;
scene.add(rangeEdge);
const rangeFill = new THREE.Mesh(
  new THREE.BufferGeometry(),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.52, depthWrite: false })
);
rangeFill.frustumCulled = false;
rangeFill.visible = false;
rangeFill.renderOrder = 2; // ovanpå byggzonen
scene.add(rangeFill);
// Rutorna delar hörn med varandra, så att inga skarvar syns i den genomskinliga ytan
function fillGeometry(tiles) {
  const at = new Map(), pos = [], index = [];
  const corner = (x, y) => {
    const key = `${x},${y}`;
    if (!at.has(key)) { at.set(key, pos.length / 3); pos.push(W(x), TOP + 0.08, W(y)); }
    return at.get(key);
  };
  for (const { x, y } of tiles) {
    const a = corner(x, y), b = corner(x + 1, y), c = corner(x + 1, y + 1), d = corner(x, y + 1);
    index.push(a, d, c, a, c, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  return geo;
}
let rangeKey = '';
function syncRange() {
  const range = getActiveTowerRangeInfo();
  rangeEdge.visible = rangeFill.visible = Boolean(range);
  if (!range || range.key === rangeKey) return;
  rangeKey = range.key;
  rangeEdge.material.color.set(range.color);
  rangeFill.material.color.set(range.color);
  const tiles = range.tiles();
  rangeFill.geometry.dispose();
  rangeFill.geometry = fillGeometry(tiles);
  const inside = new Set(tiles.map(t => `${t.x},${t.y}`));
  let n = 0;
  for (const t of tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    // Bara sidor där nästa ruta ligger utanför räckvidden får en linje
    if (inside.has(`${t.x + dx},${t.y + dy}`) || n >= rangeEdge.instanceMatrix.count) continue;
    dummy.position.set(W(t.x + 0.5 + dx / 2), TOP + 0.085, W(t.y + 0.5 + dy / 2));
    dummy.rotation.set(0, 0, 0);
    // En linjebredd längre än rutan, så att hörnen blir hela
    dummy.scale.set(dx ? EDGE_W : 1 + EDGE_W, 1, dy ? EDGE_W : 1 + EDGE_W);
    dummy.updateMatrix();
    rangeEdge.setMatrixAt(n++, dummy.matrix);
  }
  rangeEdge.count = n;
  rangeEdge.instanceMatrix.needsUpdate = true;
}

function syncMarks(threats, t) {
  let n = 0;
  const mark = (x, y, color, lift = 0) => {
    dummy.position.set(W(x + 0.5), TOP + 0.075 + lift, W(y + 0.5));
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    marks.setMatrixAt(n, dummy.matrix);
    marks.setColorAt(n, markColor.set(color));
    n++;
  };
  syncRange();
  const selectedUnits = getSelectedUnits();
  for (const sel of selectedUnits) {
    if (sel.dest) mark(sel.dest.x, sel.dest.y, '#2563eb', 0.01);
  }
  const boxPreview = window.dragSelectBox ? getBoxSelection(window.dragSelectBox) : null;
  const liveTiles = boxPreview
    ? (boxPreview.buildingTiles.length ? boxPreview.buildingTiles : boxPreview.terrainTiles)
    : selectedTiles;
  // En ensam vald byggnad markeras inte, men väljer man flera på en gång syns vilka som är med
  const single = !boxPreview && liveTiles.length === 1 && state.tiles[liveTiles[0].y][liveTiles[0].x].building;
  if (!single) for (const t of liveTiles) mark(t.x, t.y, '#ffe566', 0.012);
  for (const th of threats) {
    if (!th.urgent && Math.sin(t * 6) > -0.2) mark(th.x, th.y, '#f59e0b', 0.015);
  }
  marks.count = n;
  marks.instanceMatrix.needsUpdate = true;
  if (marks.instanceColor) marks.instanceColor.needsUpdate = true;

  // Ramen visar vald skog, berg och mark. Byggnader får ingen ram.
  const focus = selectedBuildId ? null : selectedInspectTile;
  selectFrame.visible = Boolean(focus && !state.tiles[focus.y][focus.x].building);
  if (selectFrame.visible) selectFrame.position.set(W(focus.x + 0.5), TOP + 0.09 + Math.sin(t * 5) * 0.015, W(focus.y + 0.5));
}
