'use strict';
// 3D: eld i byggnader. Lågor, rök, gnistor, sken på marken, hus som förkolnar och ruinen som blir kvar.
// Vyn läser bara building.fire = { heat, char }: heat 0–1 är hur mycket det brinner, char 0–1 hur mycket som brunnit upp.
// Alla bränder delar fyra ritanrop. Inga extra ljuskällor används, så att mobiler orkar.

const syncFires = (() => {
  const FIRE_MAX = 420, SOOT_MAX = 320, SPARK_MAX = 180, GLOW_MAX = 24;
  const dummyF = new THREE.Object3D();
  const tint = new THREE.Color();

  /* ---------- Delade moln ---------- */
  // En låga: kantig droppe med ljus botten och röd topp
  const flameGeo = new THREE.LatheGeometry(
    [[0, 0], [0.32, 0.12], [0.4, 0.3], [0.27, 0.58], [0.11, 0.84], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6
  ).toNonIndexed();
  const flamePos = flameGeo.attributes.position;
  const flameTint = new Float32Array(flamePos.count * 3);
  for (let i = 0; i < flamePos.count; i += 3) {
    // En färg per yta, så att lågan får samma kantiga stil som husen
    const h = (flamePos.getY(i) + flamePos.getY(i + 1) + flamePos.getY(i + 2)) / 3;
    tint.set(h < 0.24 ? '#fff0a0' : h < 0.45 ? '#ffd049' : h < 0.7 ? '#ff9a24' : '#f2571b');
    for (let c = 0; c < 3; c++) tint.toArray(flameTint, (i + c) * 3);
  }
  flameGeo.setAttribute('color', new THREE.BufferAttribute(flameTint, 3));
  const fire = new THREE.InstancedMesh(flameGeo, new THREE.MeshBasicMaterial({ vertexColors: true }), FIRE_MAX);

  const sootGeo = new THREE.IcosahedronGeometry(0.1, 0);
  const sootFade = new THREE.InstancedBufferAttribute(new Float32Array(SOOT_MAX), 1);
  sootGeo.setAttribute('aFade', sootFade);
  const sootMat = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, transparent: true, opacity: 0.86, depthWrite: false });
  sootMat.onBeforeCompile = smokeMat.onBeforeCompile;
  const soot = new THREE.InstancedMesh(sootGeo, sootMat, SOOT_MAX);

  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: '#ffb340' }), SPARK_MAX);

  // Skenet på marken är en mjuk fläck som läggs ovanpå gräset
  const spot = document.createElement('canvas');
  spot.width = spot.height = 64;
  const pen = spot.getContext('2d');
  const fade = pen.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,120,40,1)');
  fade.addColorStop(0.45, 'rgba(255,85,20,0.45)');
  fade.addColorStop(1, 'rgba(255,70,10,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  const glow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    GLOW_MAX
  );
  const clouds = [glow, fire, sparks, soot];
  for (const cloud of clouds) {
    cloud.frustumCulled = false;
    cloud.count = 0;
    scene.add(cloud);
  }
  for (const cloud of [fire, soot, glow]) cloud.setColorAt(0, tint.set('#ffffff'));

  /* ---------- Husets eget material medan det brinner ----------
     Huset sotas och försvinner bit för bit uppifrån, med glödande kanter runt hålen. */
  function burnShader(shader) {
    paintMat.onBeforeCompile(shader);
    Object.assign(shader.uniforms, this.userData.burn);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBurn;')
      .replace('vFx = fx.xy;', 'vFx = fx.xy;\nvBurn = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBurn;
        uniform float uChar;
        uniform float uHeat;
        uniform float uTop;
        uniform float uGround;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 kbCell = floor(vBurn * 15.0 + 0.013);
        float kbRand = fract(sin(dot(kbCell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float kbLeft = kbRand * 0.34 + (1.0 - clamp(vBurn.y / uTop, 0.0, 1.0)) * 0.66;
        float kbGone = uChar * 1.12 - 0.1;
        bool kbGround = vBurn.y < uGround;
        if (!kbGround && kbLeft < kbGone) discard;
        float kbSoot = kbGround ? smoothstep(0.1, 0.9, uChar) * (0.8 + 0.15 * kbRand) : smoothstep(0.34, 0.0, kbLeft - kbGone - uChar * 0.3) * smoothstep(0.0, 0.18, uChar);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.018, 0.016) * (0.7 + kbRand), kbSoot * 0.95);
        float kbEdge = kbGround ? 0.0 : smoothstep(0.1, 0.0, kbLeft - kbGone) * smoothstep(0.0, 0.1, uChar);
        float kbPulse = 0.75 + 0.25 * sin(uTime * 6.0 + kbRand * 30.0);
        totalEmissiveRadiance *= 1.0 - kbSoot;
        totalEmissiveRadiance += vec3(1.0, 0.27, 0.03) * (kbEdge * kbPulse * 1.3 + (kbGround ? 0.0 : 0.13 * (1.0 - kbSoot))) * uHeat;`);
  }
  function burnMaterial(top, ground) {
    const m = paintMat.clone();
    m.side = THREE.DoubleSide;
    m.userData.burn = { uChar: { value: 0 }, uHeat: { value: 0 }, uTop: { value: top }, uGround: { value: ground } };
    m.onBeforeCompile = burnShader;
    m.customProgramCacheKey = () => 'burn';
    return m;
  }

  /* ---------- Ruinen: skorstenen, stenfoten och svarta stolpar ---------- */
  function ruinGeometry(type, w, d, high, chimneyAt) {
    return geo(`ruin.${type}.${chimneyAt ? `${chimneyAt.x.toFixed(2)},${chimneyAt.z.toFixed(2)}` : ''}`, () => {
      const g = new THREE.Group();
      const rand = seeded(w * 31 + d * 17 + type.length * 5);
      const X = w * 0.29, Z = d * 0.2;
      const COAL = '#231d1a', COAL_LIGHT = '#3b312b';
      // Stenfot med luckor
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6 * w; i++) if (rand() > 0.2) box(g, 0.085, 0.035 + rand() * 0.05, 0.05, tone('#9a938b', (rand() - 0.5) * 0.1), -X + (i + 0.5) * 2 * X / (6 * w), 0, s * Z);
        for (let i = 0; i < 4 * d; i++) if (rand() > 0.2) box(g, 0.05, 0.035 + rand() * 0.05, 0.085, tone('#9a938b', (rand() - 0.5) * 0.1), s * X, 0, -Z + (i + 0.5) * 2 * Z / (4 * d));
      }
      // Stolpar i olika höjd och takstolar som hunnit rasa
      const wall = high * 0.42, ridge = high * 0.78;
      const posts = Math.round(3 * w);
      for (const s of [-1, 1]) for (let i = 0; i <= posts; i++) {
        const x = -X + i * 2 * X / posts, h = wall * (0.35 + rand() * 0.65);
        strut(g, x, 0, s * Z, x + (rand() - 0.5) * 0.05, h, s * Z + (rand() - 0.5) * 0.04, 0.032, i % 2 ? COAL : COAL_LIGHT);
      }
      strut(g, -X, wall * 0.96, -Z, X * 0.35, wall * 0.9, -Z, 0.03, COAL);
      strut(g, -X * 0.5, wall, -Z, -X * 0.5, ridge, 0, 0.028, COAL);
      strut(g, -X * 0.5, ridge, 0, -X * 0.5, wall, Z, 0.028, COAL_LIGHT);
      strut(g, X * 0.2, wall * 0.9, -Z, X * 0.26, ridge * 0.86, -Z * 0.2, 0.028, COAL);
      strut(g, X * 0.95, 0.02, Z * 0.6, -X * 0.1, wall * 0.72, -Z * 0.7, 0.03, COAL);
      // Aska, bråte och glöd
      for (let i = 0; i < 9 * w * d; i++) {
        const m = box(g, 0.05 + rand() * 0.1, 0.02 + rand() * 0.045, 0.04 + rand() * 0.07, tone('#6a625c', (rand() - 0.5) * 0.08), (rand() - 0.5) * X * 1.8, 0.01, (rand() - 0.5) * Z * 1.8);
        m.rotation.y = rand() * 3;
      }
      for (let i = 0; i < 5 * w * d; i++) strut(g, (rand() - 0.5) * X * 2, 0.03, (rand() - 0.5) * Z * 2, (rand() - 0.5) * X * 2.4, 0.05 + rand() * 0.06, (rand() - 0.5) * Z * 2.4, 0.026, COAL);
      for (let i = 0; i < 8 * w * d; i++) tag(box(g, 0.03, 0.03, 0.03, '#ff6a1c', (rand() - 0.5) * X * 1.7, 0.03, (rand() - 0.5) * Z * 1.7), { glow: 1.3 });
      if (chimneyAt) {
        const h = high * 0.86;
        for (let i = 0; i < 7; i++) box(g, 0.115 - i * 0.004, h / 7 - 0.004, 0.115 - i * 0.004, tone('#aaa299', (rand() - 0.5) * 0.08 - i * 0.022), chimneyAt.x, i * h / 7, chimneyAt.z);
        box(g, 0.2, 0.1, 0.18, '#8d857c', chimneyAt.x, 0, chimneyAt.z);
      }
      return bake(g, true).still;
    });
  }

  /* ---------- Var lågorna sitter: utspridda över tak och väggar ---------- */
  function flameSpots(geometry, count, top, stone) {
    const p = geometry.attributes.position, n = geometry.attributes.normal;
    const rand = seeded(p.count);
    const out = [];
    for (let tries = 0; tries < 6000 && out.length < count; tries++) {
      const i = Math.floor(rand() * p.count / 3) * 3;
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      const roofish = n.getY(i) > 0.25 && y > top * 0.45;
      if (!roofish && !(out.length % 3 === 2 && y > top * 0.15 && Math.abs(n.getY(i)) < 0.2)) continue;
      const a = rand(), b = rand() * (1 - a), c = 1 - a - b;
      const at = { seed: rand() * 10 };
      for (const k of ['X', 'Y', 'Z']) at[k.toLowerCase()] = p[`get${k}`](i) * a + p[`get${k}`](i + 1) * b + p[`get${k}`](i + 2) * c;
      if (stone && Math.hypot(at.x - stone.x, at.z - stone.z) < 0.1) continue; // skorstenen brinner inte
      if (out.some(o => Math.hypot(o.x - at.x, o.y - at.y, o.z - at.z) < 0.07)) continue;
      out.push(at);
    }
    // Elden börjar i en punkt och äter sig utåt
    const start = out[0];
    if (start) for (const o of out) o.far = Math.hypot(o.x - start.x, o.z - start.z);
    const most = Math.max(0.01, ...out.map(o => o.far));
    for (const o of out) o.far /= most;
    return out;
  }

  const burning = new Map(); // "x,y" → { group, mat, ruin, spots, top, w, d }
  function light(key, group) {
    const { type, fit } = group.userData;
    const still = group.children[0].geometry;
    const [w, d] = sizeOf(type);
    const p = still.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    const source = group.userData.anim.smoke[0];
    const ruin = new THREE.Mesh(ruinGeometry(type, w, d, top * fit.y, source && { x: source.x * fit.xz, z: source.z * fit.xz }), paintMat);
    ruin.castShadow = ruin.receiveShadow = true;
    ruin.position.copy(group.position);
    ruin.position.y += 0.012;
    ruin.rotation.y = group.rotation.y;
    buildingGroup.add(ruin);
    const rec = { group, mat: burnMaterial(top, 0.0185 / fit.y), ruin, spots: flameSpots(still, Math.min(34, 17 * w * d), top, source), top, w, d };
    burning.set(key, rec);
    return rec;
  }
  function quench(key) {
    const rec = burning.get(key);
    buildingGroup.remove(rec.ruin);
    rec.mat.dispose();
    for (const m of rec.group.children) {
      m.material = paintMat;
      m.castShadow = true;
    }
    burning.delete(key);
  }

  const used = { fire: 0, soot: 0, spark: 0, glow: 0 };
  const cycle = v => v - Math.floor(v);
  const spotAt = new THREE.Vector3();
  function drawFire(rec, look, t) {
    const { group, w, d } = rec;
    const base = group.position, own = base.x * 1.7 + base.z * 2.9;
    const { heat, char } = look;
    const spread = Math.sqrt(w * d);
    // Lågorna följer med ner när taket rasar
    const sink = Math.max(0, 1 - Math.max(0, char - 0.25) * 1.05);
    for (const s of rec.spots) {
      const grip = Math.max(0, Math.min(1, (heat * 1.35 - s.far) * 3));
      if (grip <= 0) continue;
      spotAt.set(s.x, s.y * sink, s.z).multiply(group.scale).applyAxisAngle(THREE.Object3D.DEFAULT_UP, group.rotation.y).add(base);
      for (let i = 0; i < 3 && used.fire < FIRE_MAX; i++) {
        const k = cycle(t * (0.95 + cycle(s.seed) * 0.4) + i / 3 + s.seed);
        const size = grip * (0.2 + 0.18 * heat + 0.05 * Math.sin(s.seed * 9)) * Math.sin(Math.min(1, k * 1.5 + 0.18) * Math.PI) ** 0.7;
        if (!(size > 0.01)) continue;
        dummyF.position.set(spotAt.x + k * k * 0.13 + Math.sin(t * 5 + s.seed * 7 + i) * 0.018, spotAt.y - 0.03 + k * 0.24 * grip, spotAt.z + Math.cos(t * 4 + s.seed * 5 + i) * 0.018);
        dummyF.scale.set(size * 0.72, size * (1.15 + 0.2 * Math.sin(t * 15 + s.seed * 20)), size * 0.72);
        dummyF.rotation.set(Math.sin(t * 7 + s.seed * 3) * 0.12, s.seed * 6 + t, -0.16 + Math.sin(t * 9 + s.seed * 11) * 0.13);
        dummyF.updateMatrix();
        fire.setMatrixAt(used.fire, dummyF.matrix);
        const cool = 1 - k * 0.32;
        fire.setColorAt(used.fire++, tint.setRGB(1, cool, cool * cool));
      }
    }
    // Röken: mörk och tjock när det brinner, ljus och tunn när det pyr
    const amount = Math.max(heat, char * 0.22);
    const puffs = Math.round((8 + 24 * amount) * Math.min(1.7, spread));
    const high = rec.top * group.userData.fit.y * (0.35 + 0.55 * sink);
    for (let i = 0; i < puffs && used.soot < SOOT_MAX; i++) {
      const k = cycle(t * 0.21 + i / puffs + own * 0.13);
      const r = cycle(i * 0.618 + own), r2 = cycle(i * 0.377 + own * 2);
      const curl = Math.sin(t * 0.9 + i * 2.4) * 0.09 * k;
      dummyF.position.set(
        base.x + (r - 0.5) * 0.42 * w + k * k * 0.95 + curl,
        base.y + high + k * (1.0 + 1.35 * amount),
        base.z + (r2 - 0.5) * 0.36 * d + k * 0.18 - curl
      );
      dummyF.scale.setScalar((0.7 + k * 1.55) * (0.45 + 0.75 * amount) * (0.8 + r * 0.45));
      dummyF.rotation.set(i + k * 2, i * 2 + k * 2, i);
      dummyF.updateMatrix();
      soot.setMatrixAt(used.soot, dummyF.matrix);
      const dark = 0.045 + (1 - heat) * 0.2 + k * 0.13;
      const lit = heat * Math.max(0, 1 - k * 4.5) * 0.5;
      soot.setColorAt(used.soot, tint.setRGB(dark + lit, dark + lit * 0.3, dark * 1.02));
      sootFade.setX(used.soot++, Math.min(1, k * 8) * (1 - k) ** 0.8 * Math.min(1, amount * 1.8));
    }
    // Gnistor
    const count = Math.round(13 * heat * spread);
    for (let i = 0; i < count && used.spark < SPARK_MAX; i++) {
      const k = cycle(t * (0.34 + cycle(i * 0.31) * 0.22) + i * 0.618 + own);
      const a = i * 2.4 + t * 0.8;
      dummyF.position.set(base.x + Math.cos(a) * (0.12 + k * 0.3) * w + k * k * 0.8, base.y + high * 0.7 + k * 1.75, base.z + Math.sin(a) * (0.12 + k * 0.3) * d);
      dummyF.scale.setScalar(Math.max(0.01, (1 - k) * (0.7 + 0.5 * Math.sin(t * 20 + i))));
      dummyF.rotation.set(t * 3 + i, t * 2, 0);
      dummyF.updateMatrix();
      sparks.setMatrixAt(used.spark++, dummyF.matrix);
    }
    if (heat > 0.02 && used.glow < GLOW_MAX) {
      const flick = 0.86 + 0.09 * Math.sin(t * 11 + own) + 0.05 * Math.sin(t * 23 + own);
      dummyF.position.set(base.x, TOP + 0.03, base.z);
      dummyF.rotation.set(0, group.rotation.y, 0);
      dummyF.scale.set((w + 1.7) * (0.7 + 0.3 * heat), 1, (d + 1.7) * (0.7 + 0.3 * heat));
      dummyF.updateMatrix();
      glow.setMatrixAt(used.glow, dummyF.matrix);
      glow.setColorAt(used.glow++, tint.setScalar(0.4 * heat * flick));
    }
  }

  return function syncFires(t) {
    used.fire = used.soot = used.spark = used.glow = 0;
    for (const [key, entry] of buildings) {
      const { gx, gy } = entry.group.userData.cell;
      const look = state.tiles[gy]?.[gx]?.building?.fire;
      let rec = burning.get(key);
      if (rec && (!look || rec.group !== entry.group)) {
        quench(key);
        rec = null;
      }
      if (!look) continue;
      rec = rec || light(key, entry.group);
      const burn = rec.mat.userData.burn;
      burn.uChar.value = look.char;
      burn.uHeat.value = look.heat;
      rec.ruin.visible = look.char > 0.2;
      for (const m of entry.group.children) {
        m.material = rec.mat;
        m.castShadow = look.char < 0.6;
      }
      drawFire(rec, look, t);
    }
    for (const key of burning.keys()) if (!buildings.has(key)) quench(key);
    fire.count = used.fire;
    soot.count = used.soot;
    sparks.count = used.spark;
    glow.count = used.glow;
    for (const cloud of clouds) {
      cloud.instanceMatrix.needsUpdate = true;
      if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;
    }
    sootFade.needsUpdate = true;
  };
})();
