'use strict';
/* ============================================================================
   3D-VYN
   Ritar spelets läge med three.js. Reglerna ligger i js/rules/ och vet
   inget om 3D; det enda de använder härifrån är window.View3D.
   three.js läggs på window av modulen i index.html.
   Ruta (x, y) har sin mitt i spelkoordinat (x + 0.5, y + 0.5).
   ============================================================================ */

let mapSize = CONFIG.gridSize;
const TOP = 0.4; // markytans höjd; havet ligger på 0
const W = g => g - mapSize / 2;
function syncMapSize() {
  mapSize = CONFIG.gridSize;
  const half = mapSize / 2 + 6;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: mapSize + 50 });
  sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = mapSize * 4.2;
  scene.fog.far = mapSize * 7.5;
  camera.far = Math.max(800, mapSize * 6);
  camera.updateProjectionMatrix();
  controls.maxDistance = Math.max(220, mapSize * 3.2);
}

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.id = 'view3d';
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9cc7e4');
scene.fog = new THREE.Fog('#9cc7e4', 80, 190);
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 900);

function addLights(target) {
  const sky = new THREE.HemisphereLight('#eef7ff', '#80a050', 1.55);
  target.add(sky);
  const dir = new THREE.DirectionalLight('#fff1d0', 2.3);
  dir.position.set(14, 24, 8);
  target.add(dir);
  return { hemi: sky, sun: dir };
}
const { hemi, sun } = addLights(scene);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 95 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;

/* ---------- Byggklossar (former och färger återanvänds) ---------- */
const mats = new Map();
const mat = color => {
  if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return mats.get(color);
};
const geos = new Map();
const geo = (key, make) => {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
};
function mesh(parent, g, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(g, mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
// y anger alltid undersidan
const box = (p, w, h, d, color, x = 0, y = 0, z = 0) =>
  mesh(p, geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), color, x, y + h / 2, z);
const cyl = (p, rt, rb, h, color, x = 0, y = 0, z = 0, seg = 12) =>
  mesh(p, geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), color, x, y + h / 2, z);
const cone = (p, r, h, color, x = 0, y = 0, z = 0, seg = 12) =>
  mesh(p, geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), color, x, y + h / 2, z);
const ball = (p, r, color, x, y, z, detail = 0) =>
  mesh(p, geo(`i${r},${detail}`, () => new THREE.IcosahedronGeometry(r, detail)), color, x, y, z);
// Sadeltak med nocken längs x-axeln
function roof(p, w, h, d, color, x = 0, y = 0, z = 0) {
  return mesh(p, geo(`r${w},${h},${d}`, () => {
    const shape = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    g.translate(0, 0, -w / 2);
    g.rotateY(Math.PI / 2);
    return g;
  }), color, x, y, z);
}

/* ---------- Målarmaterialet ----------
   Allt detaljerat bakas ihop till en enda form med färg per hörn, så att varje
   hus bara kostar ett ritanrop. Attributet fx styr snö, lyssken, vaj och fladder. */
// Eldsken: de starkaste bränderna lyser upp väggar och tak runt sig (xyz + styrka). Räknas per hörn, så det är billigt.
const FIRE_LIGHTS = 4;
const fxUniforms = { uTime: { value: 0 }, uSnow: { value: 0 }, uAutumn: { value: 0 },
  uFires: { value: Array.from({ length: FIRE_LIGHTS }, () => new THREE.Vector4()) } };
const paintMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
paintMat.onBeforeCompile = shader => {
  shader.uniforms.uTime = fxUniforms.uTime;
  shader.uniforms.uSnow = fxUniforms.uSnow;
  shader.uniforms.uAutumn = fxUniforms.uAutumn;
  shader.uniforms.uFires = fxUniforms.uFires;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 fx;
      uniform float uTime;
      uniform vec4 uFires[${FIRE_LIGHTS}];
      varying vec2 vFx;
      varying float vFire;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 kbAt = instanceMatrix[3].xz;
      #else
        vec2 kbAt = modelMatrix[3].xz;
      #endif
      float kbPhase = kbAt.x * 1.7 + kbAt.y * 2.3;
      transformed.x += sin(uTime * 1.7 + kbPhase + position.z * 5.0) * fx.z;
      transformed.z += cos(uTime * 1.3 + kbPhase + position.x * 5.0) * fx.z * 0.6;
      transformed.z += sin(fx.w * 26.0 - uTime * 7.0 + kbPhase) * fx.w * 0.22;
      transformed.y += cos(fx.w * 19.0 - uTime * 5.0 + kbPhase) * fx.w * 0.07;
      vFx = fx.xy;
      vFire = 0.0;
      if (uFires[0].w > 0.0) {
        #ifdef USE_INSTANCING
          mat4 kbTo = modelMatrix * instanceMatrix;
        #else
          mat4 kbTo = modelMatrix;
        #endif
        vec3 kbPos = (kbTo * vec4(transformed, 1.0)).xyz;
        vec3 kbNormal = normalize(mat3(kbTo) * normal);
        for (int i = 0; i < ${FIRE_LIGHTS}; i++) {
          vec3 kbRay = uFires[i].xyz - kbPos;
          float kbFar = dot(kbRay, kbRay);
          vFire += uFires[i].w * max(0.0, dot(kbNormal, kbRay / sqrt(kbFar + 0.01)) * 0.8 + 0.2) / (0.35 + kbFar * 1.1);
        }
      }`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform float uTime;
      uniform float uSnow;
      uniform float uAutumn;
      varying vec2 vFx;
      varying float vFire;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float kbGreen = diffuseColor.g - max(diffuseColor.r, diffuseColor.b);
      float kbLeaf = smoothstep(0.08, 0.2, kbGreen) * smoothstep(0.56, 0.66, diffuseColor.g);
      vec3 kbFall = mix(diffuseColor.rgb, vec3(0.85, 0.45, 0.16), 0.88);
      diffuseColor.rgb = mix(diffuseColor.rgb, kbFall, kbLeaf * uAutumn);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.86, 0.93), clamp(vFx.x * uSnow + kbLeaf * uSnow * 0.45, 0.0, 1.0));`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vFx.y * (0.55 + 0.12 * sin(uTime * 7.0 + vFx.y * 40.0) * sin(uTime * 2.3));
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.42, 0.12) * min(vFire, 2.2);`);
};

// Märker en del med effekter innan den bakas
const tag = (m, effects) => {
  m.userData.fx = Object.assign(m.userData.fx || {}, effects);
  return m;
};

const bakeV = new THREE.Vector3();
const bakeA = new THREE.Vector3();
const bakeB = new THREE.Vector3();
const bakeN = new THREE.Vector3();
// Slår ihop alla delar i en lista [{ mesh, matrix }] till en form
function mergeParts(parts, snowy, shadeGround) {
  const position = [], normal = [], color = [], fx = [];
  parts.forEach(({ part, matrix }, index) => {
    const source = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    const p = source.attributes.position;
    const f = part.userData.fx || {};
    const base = part.material.color;
    const jitter = 1 + ((index * 37) % 7 - 3) * 0.014;
    const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i + 2 < p.count; i += 3) {
      for (let c = 0; c < 3; c++) corners[c].fromBufferAttribute(p, i + c).applyMatrix4(matrix);
      bakeA.subVectors(corners[1], corners[0]);
      bakeB.subVectors(corners[2], corners[0]);
      bakeN.crossVectors(bakeA, bakeB);
      if (bakeN.lengthSq() < 1e-14) continue;
      bakeN.normalize();
      let snow = 0;
      if (snowy && bakeN.y > 0.35) snow = f.snow ?? 0.3;
      // Dubbelsidiga delar (tyg) får en baksida med omvänd ordning
      const orders = f.double ? [[0, 1, 2], [0, 2, 1]] : [[0, 1, 2]];
      orders.forEach((order, side) => {
        for (const c of order) {
          const v = corners[c];
          bakeV.fromBufferAttribute(p, i + c);
          position.push(v.x, v.y, v.z);
          const flip = side ? -1 : 1;
          normal.push(bakeN.x * flip, bakeN.y * flip, bakeN.z * flip);
          const ao = shadeGround && bakeN.y < 0.5 ? 0.8 + 0.2 * Math.min(1, Math.max(0, v.y / 0.26)) : 1;
          color.push(base.r * jitter * ao, base.g * jitter * ao, base.b * jitter * ao);
          const sway = f.sway ? f.sway * Math.max(0, v.y - (f.base ?? 0.04)) : 0;
          const cloth = f.flag ? Math.max(0, bakeV.x) * f.flag : f.banner ? Math.max(0, -bakeV.y) * f.banner : 0;
          fx.push(snow, f.glow || 0, sway, cloth);
        }
      });
    }
    if (source !== part.geometry) source.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  out.setAttribute('fx', new THREE.Float32BufferAttribute(fx, 4));
  out.computeBoundingSphere();
  return out;
}
// Bakar en grupp. Undergrupper med userData.mover blir egna former som kan röra sig.
function bake(root, snowy = false, shadeGround = false) {
  root.updateMatrixWorld(true);
  const still = [], movers = [];
  const walk = (o, list, inverse) => {
    if (o.userData.mover && o !== root) {
      const own = [];
      const back = new THREE.Matrix4().copy(o.matrixWorld).invert();
      for (const child of o.children) walk(child, own, back);
      movers.push({ kind: o.userData.mover, position: o.position.clone(), scale: o.scale.clone(), parts: own });
      return;
    }
    if (o.isMesh) list.push({ part: o, matrix: inverse ? new THREE.Matrix4().multiplyMatrices(inverse, o.matrixWorld) : o.matrixWorld.clone() });
    for (const child of o.children) walk(child, list, inverse);
  };
  walk(root, still, null);
  return {
    still: mergeParts(still, snowy, shadeGround),
    movers: movers.map(m => ({ kind: m.kind, position: m.position, scale: m.scale, geometry: mergeParts(m.parts, snowy, false) }))
  };
}
// En bakad form för terrängen, byggd en gång per nyckel
const baked = (key, draw) => geo(key, () => {
  const g = new THREE.Group();
  draw(g);
  return bake(g, true).still;
});
const seeded = seed => {
  let s = (Math.abs(Math.floor(seed)) * 7919 + 104729) % 2147483646 + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
