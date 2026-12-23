'use strict';
// 3D: eld i byggnader. Lågor, rök, gnistor, sken på grannhusen, tak som brinner igenom, takstolar som rasar och ruinen.
// Vyn läser bara building.fire = { heat, char }: heat 0–1 är hur mycket det brinner, char 0–1 hur mycket som brunnit upp.
// Alla bränder delar sex ritanrop och inga riktiga ljuskällor används, så att mobiler orkar.

const syncFires = (() => {
  const FLAME_CARDS = 260, PUFF_MAX = 360, SPARK_BITS = 260, TIMBER_MAX = 520, DROP_MAX = 160, GLOW_MAX = 24;
  const dummyF = new THREE.Object3D();
  const tint = new THREE.Color();
  const cycle = v => v - Math.floor(v);
  const clamp01 = v => Math.max(0, Math.min(1, v));

  // Brus som går att lägga kant i kant. Det formar lågor, rök och brännhål.
  const noiseTex = (() => {
    const N = 128, rand = seeded(77), data = new Uint8Array(N * N * 4), sum = new Float32Array(N * N);
    for (const [cells, weight] of [[8, 0.5], [16, 0.3], [32, 0.2]]) {
      const grid = Array.from({ length: cells * cells }, rand);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * cells, fy = y / N * cells, ix = Math.floor(fx), iy = Math.floor(fy);
        const sx = (fx - ix) ** 2 * (3 - 2 * (fx - ix)), sy = (fy - iy) ** 2 * (3 - 2 * (fy - iy));
        const at = (a, b) => grid[(b % cells) * cells + (a % cells)];
        sum[y * N + x] += weight * ((at(ix, iy) * (1 - sx) + at(ix + 1, iy) * sx) * (1 - sy) + (at(ix, iy + 1) * (1 - sx) + at(ix + 1, iy + 1) * sx) * sy);
      }
    }
    for (let i = 0; i < N * N; i++) data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = Math.max(0, Math.min(255, (sum[i] - 0.5) * 1.7 * 255 + 128)), data[i * 4 + 3] = 255;
    const tex = new THREE.DataTexture(data, N, N);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  })();
  const shared = { uTime: fxUniforms.uTime, uNoise: { value: noiseTex } };
  const extra = (geometry, name, count) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    geometry.setAttribute(name, a);
    return a;
  };

  /* ---------- Lågor: ytor vända mot kameran där bruset river upp tungor i fem färgsteg ---------- */
  const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const flameData = extra(flameGeo, 'aFlame', FLAME_CARDS); // frö, styrka, lutning, fart
  const flames = new THREE.InstancedMesh(flameGeo, new THREE.ShaderMaterial({
    uniforms: shared,
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 aFlame;
      varying vec2 vUv;
      varying vec4 vFlame;
      void main() {
        vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
        vFlame = aFlame;
        vec3 at = instanceMatrix[3].xyz;
        float wide = length(instanceMatrix[0].xyz), tall = length(instanceMatrix[1].xyz);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        at += normalize(cameraPosition - at) * 0.13; // framför taket, inte halvt inne i det
        vec3 up = normalize(vec3(0.0, 1.0, 0.0) + 0.55 * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
        at += right * position.x * wide + up * position.y * tall + vec3(aFlame.z, 0.0, aFlame.z * 0.25) * position.y * position.y * tall;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uNoise;
      varying vec2 vUv;
      varying vec4 vFlame;
      void main() {
        float t = uTime * vFlame.w, y = vUv.y;
        float slow = texture2D(uNoise, vec2(vUv.x * 0.16 + vFlame.x, y * 0.22 - t * 0.42 + vFlame.x * 3.1)).r;
        float fast = texture2D(uNoise, vec2(vUv.x * 0.34 + vFlame.x * 1.7, y * 0.36 - t * 0.8)).r;
        float x = vUv.x + (slow - 0.5) * 0.9 * y;
        float wide = mix(0.86, 0.1, pow(y, 0.8)) * smoothstep(-0.06, 0.16, y);
        float body = 1.0 - abs(x) / max(wide, 0.01);
        float v = body * 0.8 + (slow * 0.55 + fast * 0.45 - 0.5) * (0.7 + 1.5 * y) - y * 0.42 + 0.12 - (1.0 - vFlame.y) * 0.3;
        if (v < 0.0 || abs(vUv.x) > 0.98) discard;
        vec3 c = v < 0.1 ? vec3(0.74, 0.15, 0.05) : v < 0.25 ? vec3(0.94, 0.34, 0.07) : v < 0.43 ? vec3(1.0, 0.58, 0.11) : v < 0.64 ? vec3(1.0, 0.8, 0.27) : vec3(1.0, 0.95, 0.68);
        gl_FragColor = vec4(c, 1.0);
      }`
  }), FLAME_CARDS);

  /* ---------- Rök och ånga: knöliga moln som luckras upp i stället för att bli genomskinliga ---------- */
  const puffGeo = new THREE.IcosahedronGeometry(0.1, 2);
  const puffData = extra(puffGeo, 'aPuff', PUFF_MAX); // ljushet, värme i färgen, eldsken underifrån, hur upplöst
  const puffs = new THREE.InstancedMesh(puffGeo, new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: `
      attribute vec4 aPuff;
      varying vec4 vPuff;
      varying vec3 vAt;
      varying vec3 vWorld;
      void main() {
        vPuff = aPuff;
        float seed = aPuff.y * 40.0;
        vec3 n = normalize(position);
        vec3 p = position * (1.0 + 0.2 * sin(n.x * 5.0 + seed) * sin(n.y * 4.0 + seed * 1.7) + 0.14 * sin(n.z * 7.0 + seed * 2.3));
        vAt = p;
        vec4 w = instanceMatrix * vec4(p, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform sampler2D uNoise;
      varying vec4 vPuff;
      varying vec3 vAt;
      varying vec3 vWorld;
      void main() {
        float hole = texture2D(uNoise, vec2(vAt.x + vAt.z * 0.7, vAt.y + vAt.z * 0.4) * 1.9 + vPuff.y * 3.0).r;
        if (hole < vPuff.w) discard;
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        float sun = clamp(dot(n, vec3(0.48, 0.83, 0.28)) * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = vPuff.x * mix(vec3(0.62, 0.63, 0.68), vec3(1.42, 1.38, 1.32), floor(sun * 4.0 + 0.5) / 4.0);
        c += vec3(1.0, 0.36, 0.06) * vPuff.z * (0.35 + 0.65 * clamp(-n.y * 0.7 + 0.5, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`
  }), PUFF_MAX);

  /* ---------- Gnistor, virke, vatten och sken på marken ---------- */
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const sparks = new THREE.InstancedMesh(unit, new THREE.MeshBasicMaterial(), SPARK_BITS);
  const timber = new THREE.InstancedMesh(unit, new THREE.MeshLambertMaterial({ flatShading: true }), TIMBER_MAX);
  timber.castShadow = timber.receiveShadow = true;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#7cc8ee', emissive: '#1f5f86', flatShading: true }), DROP_MAX);
  const spot = document.createElement('canvas');
  spot.width = spot.height = 64;
  const pen = spot.getContext('2d');
  const fade = pen.createRadialGradient(32, 32, 2, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,95,25,1)');
  fade.addColorStop(0.45, 'rgba(255,70,12,0.42)');
  fade.addColorStop(1, 'rgba(255,60,8,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  const glow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    GLOW_MAX
  );
  const clouds = { flames, puffs, sparks, timber, drops, glow };
  const used = {};
  for (const cloud of Object.values(clouds)) {
    cloud.frustumCulled = false;
    cloud.count = 0;
    scene.add(cloud);
  }
  for (const cloud of [sparks, timber, glow]) cloud.setColorAt(0, tint.set('#ffffff'));
  const place = (name, color) => {
    const cloud = clouds[name];
    dummyF.updateMatrix();
    cloud.setMatrixAt(used[name], dummyF.matrix);
    if (color) cloud.setColorAt(used[name], color);
    return used[name]++;
  };
  const room = name => used[name] < clouds[name].instanceMatrix.count;

  /* ---------- Husets material medan det brinner ----------
     Taket brinner igenom från den punkt där elden började. Hålens kanter glöder, utanför dem är det
     svart och längst ut brunt. Nederdelen av väggarna och skorstenen blir kvar som ruin. */
  function burnShader(shader) {
    paintMat.onBeforeCompile(shader);
    Object.assign(shader.uniforms, this.userData.burn, { uNoise: shared.uNoise });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBurn;')
      .replace('vFx = fx.xy;', 'vFx = fx.xy;\nvBurn = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBurn;
        uniform float uChar;
        uniform float uHeat;
        uniform float uTop;
        uniform float uGround;
        uniform vec3 uStart;
        uniform vec3 uStone;
        uniform sampler2D uNoise;`)
      .replace('#include <emissivemap_fragment>', `
        float kbNoise = texture2D(uNoise, vec2(vBurn.x + vBurn.z * 0.7, vBurn.y + vBurn.z * 0.45) * 0.9).r * 0.6
          + texture2D(uNoise, vec2(vBurn.x - vBurn.z * 0.6, vBurn.y + vBurn.x * 0.3) * 2.7).r * 0.4;
        float kbHigh = clamp(vBurn.y / uTop, 0.0, 1.0);
        float kbMost = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float kbGray = 1.0 - (kbMost - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(kbMost, 0.01);
        bool kbGround = vBurn.y < uGround;
        bool kbChimney = kbGray > 0.72 && max(abs(vBurn.x - uStone.x), abs(vBurn.z - uStone.z)) < 0.075;
        float kbLeft = kbNoise * (0.42 - 0.24 * uChar) + 0.12 * uChar + (1.0 - kbHigh) * 0.58 + min(0.32, distance(vBurn, uStart) * 0.5) * (1.0 - uChar);
        float kbGap = kbLeft - (uChar * 0.76 - 0.06);
        if (!kbGround && !kbChimney && uChar > 0.0 && kbGap < 0.0) discard;
        float kbDid = smoothstep(0.0, 0.12, uChar);
        float kbBlack = (1.0 - smoothstep(0.07, 0.17, kbGap)) * kbDid;
        float kbBrown = (1.0 - smoothstep(0.14, 0.36, kbGap)) * kbDid;
        float kbAll = smoothstep(0.25, 0.95, uChar);
        if (kbGround) { kbBlack = 0.0; kbBrown = smoothstep(0.1, 0.8, uChar); kbAll *= 0.75 + 0.3 * kbNoise; }
        if (kbChimney) { kbBlack = 0.0; kbBrown = 0.0; kbAll *= 0.6 * kbNoise + 0.2; }
        bool kbGlass = !kbGround && kbMost < 0.08 && diffuseColor.b > diffuseColor.r * 1.25;
        vec3 kbCoal = vec3(0.016, 0.013, 0.012) * (0.6 + kbNoise * 1.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.32, 0.2, 0.13), kbBrown);
        diffuseColor.rgb = mix(diffuseColor.rgb, kbCoal, max(kbBlack, kbAll * 0.93));
        #include <emissivemap_fragment>
        totalEmissiveRadiance *= 1.0 - max(kbBlack, kbAll);
        if (!kbGround && !kbChimney) {
          float kbPulse = 0.7 + 0.3 * sin(uTime * 5.0 + kbNoise * 40.0);
          float kbRim = (1.0 - smoothstep(0.012, 0.05, kbGap)) * kbDid;
          float kbVein = smoothstep(0.035, 0.0, abs(kbNoise - 0.52)) * kbBlack;
          totalEmissiveRadiance += (vec3(1.0, 0.24, 0.02) * (kbRim * 1.25 + kbVein * 0.7) + vec3(0.9, 0.6, 0.15) * (1.0 - smoothstep(0.0, 0.018, kbGap)) * kbDid) * kbPulse * uHeat;
          if (kbGlass) totalEmissiveRadiance += vec3(1.0, 0.4, 0.06) * uHeat * (0.8 + 0.2 * sin(uTime * 9.0 + vBurn.x * 30.0));
        }`);
  }
  function burnMaterial(values) {
    const m = paintMat.clone();
    m.side = THREE.DoubleSide;
    m.userData.burn = { uChar: { value: 0 }, uHeat: { value: 0 }, ...Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }])) };
    m.onBeforeCompile = burnShader;
    m.customProgramCacheKey = () => 'burn';
    return m;
  }

  /* ---------- Läser husets form: tak, fönster, nock och takfot ---------- */
  const GLASS_DARK = new THREE.Color(DARKGLASS), GLASS_LIT = new THREE.Color(GLASS);
  const near = (c, i, to) => Math.abs(c.getX(i) - to.r) + Math.abs(c.getY(i) - to.g) + Math.abs(c.getZ(i) - to.b) < 0.05;
  function readHouse(geometry, stones, count) {
    const { position: p, normal: n, color: c } = geometry.attributes;
    const rand = seeded(p.count);
    let top = 0;
    const slope = [], panes = [];
    const offStone = (x, z) => stones.every(s => Math.max(Math.abs(x - s.x), Math.abs(z - s.z)) > 0.1);
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      if (!offStone(x, z)) continue;
      for (let k = 0; k < 3; k++) top = Math.max(top, p.getY(i + k));
      if (n.getY(i) > 0.3 && n.getY(i) < 0.97) slope.push({ i, x, y, z });
      if (Math.abs(n.getY(i)) < 0.2 && y > 0.05 && (near(c, i, GLASS_DARK) || near(c, i, GLASS_LIT))) panes.push({ x, y, z, nx: n.getX(i), nz: n.getZ(i) });
    }
    const roofs = slope.filter(s => s.y > top * 0.4);
    // Nocken: de högsta punkterna på taket. Den riktning de sträcker ut sig i är nockens.
    const pts = [];
    for (const s of roofs) for (let k = 0; k < 3; k++) pts.push([p.getX(s.i + k), p.getY(s.i + k), p.getZ(s.i + k)]);
    // Små snedställda ytor (gavelkulor, äpplen) räknas inte: nocken hittas på de stora takfallen.
    const large = s => {
      const [a, b, c] = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, s.i + k));
      return b.sub(a).cross(c.sub(a)).length() > 0.004;
    };
    const ridge = Math.max(0, ...roofs.filter(large).flatMap(s => [0, 1, 2].map(k => p.getY(s.i + k)))) || top;
    const crest = pts.filter(q => q[1] > ridge - 0.05 && q[1] < ridge + 0.02);
    const span = (list, a) => [Math.min(...list.map(q => q[a])), Math.max(...list.map(q => q[a]))];
    let truss = null;
    if (crest.length) {
      const sx = span(crest, 0), sz = span(crest, 2);
      const alongX = sx[1] - sx[0] >= sz[1] - sz[0];
      const [from, to] = alongX ? sx : sz, mid = alongX ? (sz[0] + sz[1]) / 2 : (sx[0] + sx[1]) / 2;
      const flank = pts.filter(q => { const a = q[alongX ? 0 : 2]; return a > from - 0.02 && a < to + 0.02; });
      const ys = flank.map(q => q[1]).sort((a, b) => a - b);
      const eave = ys[Math.floor(ys.length * 0.12)] ?? top * 0.5;
      const off = flank.filter(q => q[1] < eave + 0.05).map(q => Math.abs(q[alongX ? 2 : 0] - mid)).sort((a, b) => a - b);
      truss = { alongX, from: from + 0.05, to: to - 0.05, mid, ridge: ridge - 0.055, eave: Math.max(0.08, eave - 0.02), half: (off[Math.floor(off.length / 2)] ?? 0.2) * 0.86 };
    }
    // Lågornas platser, utspridda över taket
    const spots = [];
    for (let tries = 0; tries < 4000 && roofs.length && spots.length < count; tries++) {
      const { i } = roofs[Math.floor(rand() * roofs.length)];
      const a = rand(), b = rand() * (1 - a), k = 1 - a - b;
      const at = ['X', 'Y', 'Z'].map(d => p[`get${d}`](i) * a + p[`get${d}`](i + 1) * b + p[`get${d}`](i + 2) * k);
      if (!offStone(at[0], at[2]) || spots.some(o => Math.hypot(o.x - at[0], o.y - at[1], o.z - at[2]) < 0.085)) continue;
      spots.push({ x: at[0], y: at[1], z: at[2], seed: rand() * 9 });
    }
    // Har huset inget lutande tak (kolmila, åker) brinner det över hela ytan
    if (!spots.length) for (let i = 0; i < count; i++) spots.push({ x: (rand() - 0.5) * 0.6, y: top * 0.5, z: (rand() - 0.5) * 0.6, seed: rand() * 9 });
    const start = spots[0];
    const most = Math.max(0.01, ...spots.map(o => Math.hypot(o.x - start.x, o.z - start.z)));
    for (const o of spots) o.far = Math.hypot(o.x - start.x, o.z - start.z) / most;
    const windows = [];
    for (const w of panes) {
      if (windows.length < 7 && !windows.some(o => Math.hypot(o.x - w.x, o.y - w.y, o.z - w.z) < 0.09)) windows.push({ ...w, seed: rand() * 9 });
    }
    return { top, spots, windows, truss, start };
  }

  const burning = new Map(); // "x,y" → hur huset brinner i vyn
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function light(key, group) {
    const { type, fit } = group.userData;
    const still = group.children[0].geometry;
    const [w, d] = sizeOf(type);
    const stone = group.userData.anim.smoke[0] || null;
    const shape = readHouse(still, group.userData.anim.smoke, Math.min(24, Math.round(11 * w * d + 3)));
    const mat = burnMaterial({ uTop: shape.top, uGround: 0.0185 / fit.y, uStart: V(shape.start.x, shape.start.y, shape.start.z), uStone: stone ? V(stone.x, 0, stone.z) : V(99, 0, 99) });
    const world = v => v.multiply(group.scale).applyAxisAngle(THREE.Object3D.DEFAULT_UP, group.rotation.y).add(group.position);
    for (const s of shape.spots) s.at = world(V(s.x, s.y, s.z));
    for (const s of shape.windows) {
      s.at = world(V(s.x, s.y, s.z));
      s.out = V(s.nx, 0, s.nz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, group.rotation.y);
    }
    // Takstolarna: står först som skelett under taket, rasar sedan en i taget och blir till bråte
    const beams = [];
    const rand = seeded(group.position.x * 13 + group.position.z * 7 + 900);
    const ground = TOP + 0.03;
    const heap = () => world(V((rand() - 0.5) * 0.5 * w, 0, (rand() - 0.5) * 0.36 * d)).setY(ground + rand() * 0.07);
    const beam = (a, b, thick, falls) => {
      world(a); world(b);
      const mid = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length();
      const q0 = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), dir.normalize());
      const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 0.6, rand() * Math.PI, (rand() - 0.5) * 0.7));
      beams.push({ p0: mid, p1: heap().add(V(0, 0.03, 0)), q0, q1, len, thick, falls, tone: rand() });
    };
    if (shape.truss) {
      const { alongX, from, to, mid, ridge, eave, half } = shape.truss;
      const at = (along, across, y) => alongX ? V(along, y, mid + across) : V(mid + across, y, along);
      const n = Math.max(3, Math.round((to - from) / 0.13));
      for (let i = 0; i <= n; i++) {
        const a = from + (to - from) * i / n;
        for (const s of [-1, 1]) beam(at(a, s * half, eave), at(a, 0, ridge), 0.03, i === 1 || (i === n && s > 0) ? 9 : 0.5 + rand() * 0.38);
        if (i % 2) beam(at(a, -half * 0.55, eave + (ridge - eave) * 0.45), at(a, half * 0.55, eave + (ridge - eave) * 0.45), 0.024, i === 1 ? 9 : 0.5 + rand() * 0.3);
      }
      beam(at(from, 0, ridge), at(from + (to - from) * 0.45, 0, ridge), 0.036, 0.9);
      beam(at(from + (to - from) * 0.45, 0, ridge), at(to, 0, ridge), 0.036, 0.62);
      for (const s of [-1, 1]) beam(at(from, s * half, eave), at(to, s * half, eave), 0.036, s > 0 ? 0.8 : 9);
      for (const a of [from, to]) for (const s of [-1, 1]) beam(at(a, s * half * 0.92, 0), at(a, s * half * 0.92, eave), 0.042, a === to && s < 0 ? 0.86 : 9);
    }
    const rubble = [];
    for (let i = 0; i < 16 * w * d; i++) rubble.push({ at: heap(), spin: rand() * 3, tilt: (rand() - 0.5) * 0.7, w: 0.05 + rand() * 0.1, h: 0.025 + rand() * 0.05, d: 0.03 + rand() * 0.06, when: 0.3 + rand() * 0.6, tone: rand() });
    const rec = { group, mat, ...shape, beams, rubble, w, d, high: shape.top * fit.y };
    burning.set(key, rec);
    return rec;
  }
  function quench(key) {
    const rec = burning.get(key);
    rec.mat.dispose();
    for (const m of rec.group.children) {
      m.material = paintMat;
      m.castShadow = true;
    }
    burning.delete(key);
  }

  function flameCard(at, seed, wide, tall, strength, lean) {
    if (!room('flames') || wide < 0.03) return;
    dummyF.position.copy(at);
    dummyF.quaternion.identity();
    dummyF.scale.set(wide, tall, 1);
    flameData.setXYZW(place('flames'), seed, strength, lean, 0.85 + cycle(seed) * 0.4);
  }
  function puff(x, y, z, size, spin, shade, seed, lit, gone) {
    if (!room('puffs')) return;
    dummyF.position.set(x, y, z);
    dummyF.scale.setScalar(size);
    dummyF.rotation.set(spin, spin * 1.7, seed * 6);
    puffData.setXYZW(place('puffs'), shade, seed, lit, gone);
  }

  const spotAt = new THREE.Vector3();
  function drawFire(rec, look, t) {
    const { group, w, d } = rec;
    const base = group.position, own = cycle(base.x * 0.37 + base.z * 0.71) * 9;
    const { heat, char } = look;
    const spread = Math.sqrt(w * d);
    // Lågorna följer med ner när taket rasar
    const sink = 1 - clamp01((char - 0.35) / 0.55) * 0.82;
    for (const s of rec.spots) {
      const grip = clamp01((heat * 1.5 - s.far * 0.9) * 2.2);
      if (grip <= 0) continue;
      const breath = 1 + 0.14 * Math.sin(t * 3.1 + s.seed * 5) + 0.08 * Math.sin(t * 7.3 + s.seed * 9);
      const size = (0.45 + 0.55 * grip) * (0.72 + 0.5 * cycle(s.seed * 1.9)) * breath * (0.62 + 0.38 * heat);
      spotAt.copy(s.at);
      spotAt.y = base.y + (s.at.y - base.y) * sink - 0.05;
      flameCard(spotAt, s.seed, 0.36 * size, 0.62 * size * (1 - 0.25 * (1 - sink)), 0.5 + 0.5 * grip, 0.22);
    }
    // Ur fönstren slår elden ut och slickar väggen uppåt
    const inside = clamp01((heat - 0.35) * 2.4) * clamp01((0.72 - char) * 5);
    if (inside > 0) for (const s of rec.windows) {
      spotAt.copy(s.at).addScaledVector(s.out, 0.035);
      spotAt.y -= 0.035;
      flameCard(spotAt, s.seed, 0.17 * inside, (0.3 + 0.07 * Math.sin(t * 6 + s.seed * 7)) * inside, 0.95, 0.12);
    }

    // Takstolar och bråte: glöder medan det brinner, svarta efteråt
    const show = clamp01((char - 0.03) * 12);
    if (show > 0) {
      for (const b of rec.beams) {
        if (!room('timber')) break;
        const k = clamp01((char - b.falls) / 0.045);
        dummyF.position.lerpVectors(b.p0, b.p1, k);
        dummyF.position.y = b.p0.y + (b.p1.y - b.p0.y) * k * k;
        dummyF.quaternion.slerpQuaternions(b.q0, b.q1, k);
        dummyF.scale.set(b.len * (1 - 0.35 * k), b.thick, b.thick);
        const ember = heat * (0.25 + 0.2 * Math.sin(t * 4 + b.tone * 30)) * (0.4 + b.tone * 0.6);
        const wood = 0.02 + 0.03 * b.tone;
        place('timber', tint.setRGB(wood + ember * 1.6, wood * 0.85 + ember * 0.34, wood * 0.75 + ember * 0.04));
      }
      for (const r of rec.rubble) {
        const k = clamp01((char - r.when) / 0.08);
        if (!k || !room('timber')) continue;
        dummyF.position.copy(r.at);
        dummyF.rotation.set(r.tilt, r.spin, r.tilt * 0.6);
        dummyF.scale.set(r.w * k, r.h * k, r.d * k);
        const ember = r.tone > 0.72 ? (0.3 + heat) * (0.55 + 0.35 * Math.sin(t * 3 + r.tone * 60)) * (look.out ? 0 : 1) : 0;
        const ash = 0.03 + 0.12 * r.tone * r.tone;
        place('timber', tint.setRGB(ash + ember * 1.5, ash * 0.95 + ember * 0.3, ash * 0.9));
      }
    }

    // Röken: tät och svart från elden, ljusnar och löses upp uppåt. När det bara pyr är den tunn och grå.
    const amount = Math.max(heat, look.out ? 0 : char * 0.16);
    const n = Math.round((5 + 38 * amount) * Math.min(1.8, spread));
    const high = rec.high * (0.3 + 0.62 * sink);
    if (amount > 0.01) for (let i = 0; i < n; i++) {
      const k = cycle(t * 0.17 + i / n + own);
      const r = cycle(i * 0.618 + own), r2 = cycle(i * 0.377 + own * 2);
      const swirl = i * 2.4 + t * 0.7 + k * 3, wide = 0.05 + k * 0.3;
      puff(
        base.x + (r - 0.5) * 0.4 * w * (1 - k * 0.4) + k ** 1.7 * 1.15 + Math.cos(swirl) * wide,
        base.y + high + 0.1 + k * (1.0 + 1.7 * amount),
        base.z + (r2 - 0.5) * 0.34 * d * (1 - k * 0.4) + k * 0.22 + Math.sin(swirl) * wide,
        (0.45 + 1.45 * Math.sqrt(k)) * (0.45 + 0.6 * amount) * (0.55 + r * 0.75) * Math.min(1, k * 9),
        i + k * 1.6 + t * 0.15,
        0.09 + (1 - heat) * 0.2 + k * 0.3 + r2 * 0.1, r, heat * Math.max(0, 1 - k * 5) * 0.75,
        clamp01((k - 0.4) / 0.6) * 0.95
      );
    }

    // Gnistor: virvlar upp, drar ut sig i fartriktningen och svalnar från gult till rött
    const count = Math.round(26 * heat * spread);
    for (let i = 0; i < count && room('sparks'); i++) {
      const k = cycle(t * (0.3 + cycle(i * 0.31) * 0.3) + i * 0.618 + own);
      const a = i * 2.4 + t * 1.3 + k * 4, wide = (0.1 + k * 0.32) * (0.5 + cycle(i * 0.77));
      dummyF.position.set(base.x + Math.cos(a) * wide * w + k * k * 1.0, base.y + high * 0.75 + k * (1.3 + cycle(i * 0.43) * 1.1), base.z + Math.sin(a) * wide * d);
      const size = (1 - k * 0.75) * (0.015 + 0.015 * cycle(i * 0.53)) * (0.75 + 0.25 * Math.sin(t * 25 + i * 3));
      dummyF.scale.set(size, size * 2.6, size);
      dummyF.rotation.set(Math.sin(a) * 0.7, a, -0.5 + Math.cos(a) * 0.6);
      place('sparks', tint.setRGB(1, 0.75 * (1 - k) ** 1.3 + 0.08, 0.3 * (1 - k) ** 3));
    }
    if (heat > 0.02 && room('glow')) {
      const flick = 0.86 + 0.09 * Math.sin(t * 11 + own) + 0.05 * Math.sin(t * 23 + own);
      dummyF.position.set(base.x, TOP + 0.03, base.z);
      dummyF.rotation.set(0, group.rotation.y, 0);
      dummyF.scale.set((w + 1.6) * (0.7 + 0.3 * heat), 1, (d + 1.6) * (0.7 + 0.3 * heat));
      place('glow', tint.setScalar(0.34 * heat * flick));
      lights.push({ x: base.x, y: base.y + rec.high * 0.35 + 0.35, z: base.z, w: 0.62 * heat * flick * Math.min(1.5, spread) });
    }
  }

  // Vatten som kastas: en båge av droppar och ånga där det träffar elden
  function drawSplashes(t) {
    if (typeof splashes === 'undefined') return;
    for (const s of splashes) {
      const fx = W(s.x), fz = W(s.y), tx = W(s.tx), tz = W(s.ty), n = s.big ? 16 : 11;
      for (let i = 0; i < n && room('drops'); i++) {
        const k = (s.age - i * 0.018) / 0.5;
        if (k <= 0 || k >= 1) continue;
        const j = cycle(i * 0.618 + s.x) - 0.5, j2 = cycle(i * 0.377 + s.y) - 0.5;
        dummyF.position.set(fx + (tx - fx) * k + j * 0.22 * k, TOP + 0.2 + (s.high - 0.2) * k + Math.sin(k * Math.PI) * 0.3 + j2 * 0.12 * k, fz + (tz - fz) * k + j2 * 0.22 * k);
        dummyF.rotation.set(i, t * 6, 0);
        dummyF.scale.set(0.02 + 0.014 * cycle(i * 0.7), 0.026, 0.02);
        place('drops');
      }
      const steam = (s.age - 0.42) / 1.3;
      if (steam > 0 && steam < 1) for (let i = 0; i < 6; i++) {
        const a = i * 1.9 + s.x;
        puff(tx + Math.cos(a) * (0.06 + steam * 0.16) + steam * 0.2, TOP + s.high + steam * (0.35 + 0.1 * (i % 3)), tz + Math.sin(a) * (0.06 + steam * 0.16),
          (0.5 + steam * 1.1) * (0.7 + 0.12 * i), i + steam, 0.5 + 0.05 * (i % 3), cycle(i * 0.31 + s.x), 0, steam * steam * 0.9);
      }
    }
  }

  let lights = [];
  return function syncFires(t) {
    for (const name of Object.keys(clouds)) used[name] = 0;
    lights = [];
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
      for (const m of entry.group.children) {
        m.material = rec.mat;
        m.castShadow = look.char < 0.5;
      }
      drawFire(rec, look, t);
    }
    for (const key of burning.keys()) if (!buildings.has(key)) burning.delete(key);
    drawSplashes(t);
    lights.sort((a, b) => b.w - a.w);
    fxUniforms.uFires.value.forEach((u, i) => lights[i] ? u.set(lights[i].x, lights[i].y, lights[i].z, lights[i].w) : u.set(0, 0, 0, 0));
    for (const [name, cloud] of Object.entries(clouds)) {
      cloud.count = used[name];
      if (!used[name]) continue;
      cloud.instanceMatrix.needsUpdate = true;
      if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;
    }
    flameData.needsUpdate = puffData.needsUpdate = true;
  };
})();
