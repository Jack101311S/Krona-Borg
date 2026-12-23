'use strict';
// Dimman över motståndarens ö: tunna lager dis ovanpå varandra, tätast där man inget vet. Vad man ser avgörs i js/rules/landing.js.

// Hemifrån syns ön som en siluett i diset på andra sidan havet. Ett tryck på den går dit.

const FOG = { layers: [0.03, 0.35, 0.7, 1.1], unseen: 255, known: 120, fadeSeconds: 0.7 };
const fog = { group: null, n: 0, now: null, data: null, tex: null };
const fogTime = { value: 0 };
const fogColor = { value: new THREE.Color('#e3eaee') };

// Dislager över en ö med n rutor i sidled. mask säger hur tät dimman är i varje ruta.
function mistOver(n, mask) {
  const group = new THREE.Group();
  FOG.layers.forEach((lift, i) => {
    const layer = new THREE.Mesh(new THREE.PlaneGeometry(n * 1.25, n * 1.25).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uMask: { value: mask }, uTime: fogTime, uColor: fogColor, uLayer: { value: i } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        varying vec2 vAt;
        void main() {
          vUv = (uv - 0.5) * 1.25 + 0.5; // dimman når en bit utanför kartan
          vAt = position.xz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D uMask;
        uniform float uTime;
        uniform float uLayer;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec2 vAt;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec2 p = vAt * 0.13 + vec2(uTime * 0.035, uTime * 0.02) * (1.0 + uLayer * 0.4) + uLayer * 7.3;
          float mist = noise(p) * 0.65 + noise(p * 2.7) * 0.35;
          float rim = 1.0 - smoothstep(0.48, 0.58, length(vUv - 0.5) - (mist - 0.5) * 0.08);
          float thick = uLayer < 0.5 ? 0.42 : 0.1 + 0.42 * smoothstep(0.3, 0.75, mist);
          gl_FragColor = vec4(uColor, texture2D(uMask, vUv).r * rim * thick);
          #include <colorspace_fragment>
        }`
    }));
    layer.position.y = TOP + lift;
    layer.renderOrder = 5 + i;
    group.add(layer);
  });
  return group;
}
function dropMist(group) {
  scene.remove(group);
  group.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
}

function makeFog(n) {
  if (fog.group) { dropMist(fog.group); fog.tex.dispose(); }
  fog.n = n;
  fog.now = new Float32Array(n * n).fill(FOG.unseen);
  fog.data = new Uint8Array(n * n).fill(FOG.unseen);
  fog.tex = new THREE.DataTexture(fog.data, n, n, THREE.RedFormat);
  fog.tex.unpackAlignment = 1;
  fog.tex.magFilter = fog.tex.minFilter = THREE.LinearFilter;
  fog.tex.needsUpdate = true;
  fog.group = mistOver(n, fog.tex);
  scene.add(fog.group);
}

function syncFog(t, dt) {
  fogTime.value = t;
  syncFarIsle();
  if (!state.visit) {
    if (fog.group) fog.group.visible = false;
    return;
  }
  const n = state.tiles.length;
  if (fog.n !== n) makeFog(n);
  fog.group.visible = true;
  const step = 255 * dt / FOG.fadeSeconds;
  let changed = false;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (n - 1 - y) * n + x; // texturens rad 0 är största y
    const goal = state.sight[y * n + x] ? 0 : state.tiles[y][x].building ? FOG.known : FOG.unseen;
    const d = goal - fog.now[o];
    if (!d) continue;
    fog.now[o] += Math.max(-step, Math.min(step, d));
    fog.data[o] = fog.now[o];
    changed = true;
  }
  if (changed) fog.tex.needsUpdate = true;
}

/* ---------- Ön på andra sidan havet ---------- */
// Åt det håll kameran tittar från början, så att den syns när man zoomar ut
const FAR_ISLE = { x: -0.6, z: -0.95 };
const FAR_HEIGHT = { forest: 0.75, mountain: 1.5, ironhill: 1.3 };
const farIsle = { group: null, land: null, tiles: null, of: null, day: null };
const farSea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), seaMat);
farSea.position.y = -0.12; // under vågorna
scene.add(farSea);

function makeFarIsle() {
  const all = visit.state.tiles.flat(), n = visit.state.tiles.length;
  const tiles = all.filter(t => t.terrain !== 'water' && t.terrain !== 'bridge');
  const land = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), tiles.length);
  tiles.forEach((t, i) => {
    const h = TOP + (FAR_HEIGHT[t.terrain] || 0) * (0.7 + (t.decorSeed % 7) * 0.09);
    dummy.position.set(t.x + 0.5 - n / 2, h / 2, t.y + 0.5 - n / 2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    land.setMatrixAt(i, dummy.matrix);
  });
  const mask = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  mask.needsUpdate = true;
  const group = mistOver(n, mask);
  group.add(land);
  group.position.set(FAR_ISLE.x * n, 0, FAR_ISLE.z * n);
  scene.add(group);
  Object.assign(farIsle, { group, land, tiles, of: visit, day: null });
}
function syncFarIsle() {
  if (farIsle.group && farIsle.of !== visit) {
    farIsle.land.dispose();
    dropMist(farIsle.group);
    farIsle.group = farIsle.of = null;
  }
  if (!visit) return;
  if (!farIsle.group) makeFarIsle();
  farIsle.group.visible = !state.visit;
  if (state.visit || farIsle.day === state.turn) return;
  farIsle.day = state.turn; // årstidens färger
  const { look } = climateNow();
  const color = new THREE.Color();
  farIsle.tiles.forEach((t, i) => farIsle.land.setColorAt(i, color.set(
    t.terrain === 'forest' ? look.pine : t.terrain === 'mountain' ? '#8f9496' : t.terrain === 'ironhill' ? '#8a6a58' : look.grass)));
  farIsle.land.instanceColor.needsUpdate = true;
}
// Pekar man på ön på andra sidan havet?
function overFarIsle(sx, sy) {
  if (!farIsle.group?.visible) return false;
  const rect = canvas.getBoundingClientRect();
  raycaster.setFromCamera({ x: (sx - rect.left) / rect.width * 2 - 1, y: 1 - (sy - rect.top) / rect.height * 2 }, camera);
  const p = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
  const at = farIsle.group.position;
  return Boolean(p) && Math.hypot(p.x - at.x, p.z - at.z) < mapSize * 0.5;
}
