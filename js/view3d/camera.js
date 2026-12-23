'use strict';
// 3D: kamera, klick i världen, mätare, byggmenyns bilder och bildrutan. Skapar window.View3D.

/* ---------- Kamera ---------- */
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, {
  enableDamping: true,
  dampingFactor: 0.1,
  screenSpacePanning: false,
  zoomToCursor: true,
  minDistance: 3.5,
  maxDistance: 180,
  minPolarAngle: 0.15,
  maxPolarAngle: 1.3,
  keyPanSpeed: 24,
  mouseButtons: { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN },
  // Pekskärm: ett finger drar kartan, två fingrar zoomar och vrider
  touches: { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE },
  panSpeed: 1.4,
  rotateSpeed: 0.8,
  zoomSpeed: 1.2
});
controls.listenToKeyEvents(window);

function focus(gx, gy, distance) {
  controls.target.set(W(gx), TOP, W(gy));
  const dir = new THREE.Vector3(0.45, 0.75, 0.7).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, distance);
  controls.update();
}
const portrait = () => window.innerWidth < window.innerHeight;
const focusMap = () => focus(mapSize / 2, mapSize / 2, portrait() ? mapSize * 3.05 : mapSize * 1.95);
function focusCastleView() {
  if (!state?.castle) return focusMap();
  focus(state.castle.x + 0.5, state.castle.y + 0.5, portrait() ? 19 : 13);
}

const UP = new THREE.Vector3(0, 1, 0);

// WASD flyttar så länge tangenten hålls nere, i förhållande till hur kameran är vriden
const MOVE_KEYS = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] };
const held = new Set();
window.addEventListener('keydown', e => {
  if (MOVE_KEYS[e.code] && !e.metaKey && !e.ctrlKey && !e.altKey) held.add(e.code);
});
window.addEventListener('keyup', e => held.delete(e.code));
window.addEventListener('blur', () => held.clear());

function moveWithKeys(dt) {
  let side = 0, ahead = 0;
  for (const code of held) {
    side += MOVE_KEYS[code][0];
    ahead += MOVE_KEYS[code][1];
  }
  if (!side && !ahead) return;
  const forward = controls.target.clone().sub(camera.position).setY(0).normalize();
  const right = forward.clone().cross(UP);
  const move = forward.multiplyScalar(ahead).addScaledVector(right, side).normalize()
    .multiplyScalar(camera.position.distanceTo(controls.target) * 0.9 * dt); // snabbare när man zoomat ut
  controls.target.add(move);
  camera.position.add(move);
}

// Man ska inte kunna tappa bort ön ute till havs
function keepOnMap() {
  const limit = mapSize / 2 + 2;
  const t = controls.target;
  const dx = Math.max(-limit, Math.min(limit, t.x)) - t.x;
  const dz = Math.max(-limit, Math.min(limit, t.z)) - t.z;
  const dy = TOP - t.y;
  if (!dx && !dz && !dy) return;
  const shift = new THREE.Vector3(dx, dy, dz);
  t.add(shift);
  camera.position.add(shift);
}

/* ---------- Skärmkoordinater ---------- */
const point = new THREE.Vector3();
let view = { vw: 1, vh: 1 };
// Var en punkt i spelet hamnar på skärmen, och hur många pixlar en ruta är där
function project(gx, gy, height = 0) {
  point.set(W(gx), TOP + height, W(gy));
  const dist = camera.position.distanceTo(point);
  point.project(camera);
  if (point.z > 1) return null;
  return {
    x: (point.x + 1) / 2 * view.vw,
    y: (1 - point.y) / 2 * view.vh,
    unit: view.vh / (2 * Math.tan(camera.fov * Math.PI / 360) * dist)
  };
}

const raycaster = new THREE.Raycaster();
const ground = new THREE.Plane(UP, -TOP);
// Vilken ruta man trycker på: först hus och berg, annars marken
// Klick på vilken ruta som helst i en stor byggnad räknas som klick på byggnaden
function pick(sx, sy) {
  const cell = pickCell(sx, sy);
  if (!cell || !state) return cell;
  const a = anchorOf(cell.gx, cell.gy);
  return { gx: a.x, gy: a.y };
}
function pickCell(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  raycaster.setFromCamera({ x: (sx - rect.left) / rect.width * 2 - 1, y: 1 - (sy - rect.top) / rect.height * 2 }, camera);
  const hit = raycaster.intersectObjects([...buildingGroup.children, ...mountains], true)[0];
  if (hit && !selectedBuildId) {
    let o = hit.object;
    while (o && !o.userData.cell) o = o.parent;
    if (o) return o.userData.cell;
  }
  const p = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
  if (!p) return null;
  const gx = Math.floor(p.x + mapSize / 2), gy = Math.floor(p.z + mapSize / 2);
  return gx >= 0 && gy >= 0 && gx < mapSize && gy < mapSize ? { gx, gy } : null;
}

/* ---------- Text, mätare och gnistor ovanpå 3D-bilden ---------- */
function bar(p, w, ratio, color) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, 6);
  ctx.fillStyle = color;
  ctx.fillRect(p.x - w / 2, p.y, w * Math.max(0, ratio), 4);
}
function idleBadge(p, r) {
  ctx.fillStyle = '#a12f25';
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff7ed';
  ctx.beginPath();
  ctx.arc(p.x, p.y - r * 0.28, r * 0.27, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(p.x - r * 0.45, p.y + r * 0.08, r * 0.9, r * 0.42);
  ctx.beginPath();
  ctx.moveTo(p.x - r * 0.7, p.y + r * 0.7);
  ctx.lineTo(p.x + r * 0.7, p.y - r * 0.7);
  ctx.stroke();
}

function drawOverlay(dt, econ) {
  const idle = econ.idle;
  const staffed = econ.staffed || new Map();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (const row of state.tiles) {
    for (const t of row) {
      if (t.chop) {
        const at = project(t.x + 0.5, t.y + 0.5, 0.75);
        if (at) bar(at, clamp(at.unit * 0.6, 20, 60), chopProgress(t.chop), '#c99455');
        continue;
      }
      const b = t.building;
      if (!b || b.type === 'part') continue;
      const [fw, fh] = sizeOf(b.type, b.rot);
      if (isRuin(b)) continue;
      if (b.build) {
        const at = project(t.x + fw / 2, t.y + fh / 2, 0.75);
        if (at) {
          bar(at, clamp(at.unit * 0.6, 20, 60), buildProgress(b.build), '#d8a638');
          const wait = state.visit ? '' : buildStatus(t);
          if (wait.startsWith('Bygge väntar')) {
            ctx.font = '800 11px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeText(wait, at.x, at.y - 10);
            ctx.fillStyle = '#fecaca';
            ctx.fillText(wait, at.x, at.y - 10);
          }
        }
        continue;
      }
      if (b.type === 'road') continue;
      const cap = state.visit ? 0 : jobCap(b);
      const got = staffed.get(`${t.x},${t.y}`) || 0;
      const isIdle = idle.has(`${t.x},${t.y}`);
      const shortStaff = cap > 0 && got < cap && !CARRIER_TYPES.includes(b.type);
      // Full trave, tomt skafferi och kallt hus syns ovanför taket
      const note = isBurning(b) ? 'Brinner!' : pileFull(b) ? 'Fullt' : b.hungry > 10 ? 'Ingen mat' : b.cold && b.folk?.length ? 'Fryser' : '';
      if (!isIdle && !shortStaff && !note && b.hp >= b.maxHp) continue;
      const p = project(t.x + fw / 2, t.y + fh / 2, HEIGHT[b.type]);
      if (!p) continue;
      if (b.hp < b.maxHp) bar(p, clamp(p.unit * 0.6, 20, 60), b.hp / b.maxHp, b.hp / b.maxHp > 0.45 ? '#facc15' : '#ef4444');
      if (isIdle) idleBadge({ x: p.x, y: p.y - 14 }, clamp(p.unit * 0.13, 7, 13));
      else if (shortStaff || note) {
        const label = [note, shortStaff ? `${got}/${cap}` : ''].filter(Boolean).join(' · ');
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeText(label, p.x, p.y - 12);
        ctx.fillStyle = note && note !== 'Fullt' ? '#fecaca' : '#fef3c7';
        ctx.fillText(label, p.x, p.y - 12);
      }
    }
  }
  for (const [list, color, height, full] of [
    [state.units, '#4ade80', 0.41, u => unitMaxHp(u)],
    [state.enemies, '#ef4444', 0.48, e => e.maxHp]
  ]) {
    for (const o of list) {
      const at = drawPos(o);
      const p = project(at.x + 0.5, at.y + 0.5, height);
      if (p) bar(p, clamp(p.unit * 0.4, 16, 40), o.hp / Math.max(1, full(o)), color);
    }
  }

  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.t += figureDt(dt) * 2.8;
    if (a.t >= 1) { arrows.splice(i, 1); continue; }
    const along = k => project(a.sx + (a.tx - a.sx) * k, a.sy + (a.ty - a.sy) * k, (a.sz || 0.3) + Math.sin(k * Math.PI) * 0.9);
    const head = along(a.t), tail = along(Math.max(0, a.t - 0.1));
    if (!head || !tail) continue;
    ctx.lineCap = 'round';
    for (const [color, width] of [['#451a03', 4], ['#fde68a', 2]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(head.x, head.y);
      ctx.stroke();
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const q = particles[i];
    q.gx += q.vx * dt;
    q.gy += q.vy * dt;
    q.z += q.vz * dt;
    q.vz -= 4.2 * dt;
    q.life -= dt;
    if (q.life <= 0) { particles.splice(i, 1); continue; }
    const p = project(q.gx, q.gy, q.z * 0.6);
    if (!p) continue;
    ctx.globalAlpha = Math.min(1, q.life);
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, q.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.life -= dt;
    ft.rise += dt * 32;
    if (ft.life <= 0) { floatingTexts.splice(i, 1); continue; }
    const p = project(ft.gx, ft.gy, 0.8);
    if (!p) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.font = '800 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(ft.text, p.x, p.y - ft.rise);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, p.x, p.y - ft.rise);
    ctx.restore();
  }

  if (window.dragSelectBox) {
    const { x1, y1, x2, y2 } = window.dragSelectBox;
    const rx = Math.min(x1, x2), ry = Math.min(y1, y2);
    const rw = Math.abs(x2 - x1), rh = Math.abs(y2 - y1);
    ctx.save();
    ctx.fillStyle = 'rgba(216, 166, 56, 0.18)';
    ctx.strokeStyle = '#ffe566';
    ctx.lineWidth = 2;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
  }
}

/* ---------- Bilder till byggmenyn ---------- */
let studio = null;
const previews = new Map();
function preview(type) {
  const w = 76, h = 72;
  if (!previews.has(type)) {
    if (!studio) {
      studio = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      studio.setPixelRatio(2);
      studio.setSize(w, h);
    }
    const stage = new THREE.Scene();
    addLights(stage);
    const [pw, pd] = sizeOf(type);
  const zoom = pw * pd >= 6 ? 2.1 : pw === 2 && pd === 2 ? 1.7 : pw === 2 ? 1.45 : 1;
  box(stage, pw, 0.12, pd, '#7cc444', 0, -0.12);
    stage.add(makeBuilding(type, type === 'road' || isWallType(type) ? 3 : 0, type === 'castle' ? 1 : 0));
    const height = Math.max(0.5, HEIGHT[type]);
    const cam3 = new THREE.PerspectiveCamera(28, w / h, 0.1, 50);
    const distance = (1.9 + height * 1.15) * zoom;
    cam3.position.set(0.5, 0.62, 0.62).normalize().multiplyScalar(distance).add(new THREE.Vector3(0, height * 0.4, 0));
    cam3.lookAt(0, height * 0.4, 0);
    studio.render(stage, cam3);
    const copy = document.createElement('canvas');
    copy.width = w * 2;
    copy.height = h * 2;
    copy.getContext('2d').drawImage(studio.domElement, 0, 0);
    previews.set(type, copy);
  }
  const c = document.createElement('canvas');
  c.className = 'b-preview';
  c.width = w * 2;
  c.height = h * 2;
  c.setAttribute('aria-hidden', 'true');
  c.getContext('2d').drawImage(previews.get(type), 0, 0);
  return c;
}

/* ---------- Bildrutan ---------- */
let t = 0;
function render(dt) {
  animTime += dt;
  figureTime += figureDt(dt);
  t += dt;
  const { vw, vh } = getViewSize();
  if (vw < 10 || vh < 10 || !state) return;
  syncMapSize();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (view.vw !== vw || view.vh !== vh) {
    view = { vw, vh };
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
  }

  moveWithKeys(dt);
  controls.update();
  keepOnMap();
  camera.updateMatrixWorld();

  const econ = state.visit ? { idle: new Set() } : computeEconomy(state); // på motståndarens ö syns bara det som skickats
  const threats = state.castle ? getCoastalThreatTiles() : [];
  syncWorld();
  syncGhost();
  syncBuildZone();
  syncJoyView();
  syncMarks(threats, t);
  syncPiles();
  syncFigures();
  syncShips(t);
  syncFires(t);
  syncFog(t, dt);
  for (const entry of buildings.values()) animateBuildings(entry.group, t, dt);
  waves(t);
  renderer.render(scene, camera);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  drawOverlay(dt, econ);
}

// Vrid kameran runt punkten i mitten av skärmen (knappar för pekskärm)
function rotateView(angle) {
  const off = camera.position.clone().sub(controls.target);
  off.applyAxisAngle(UP, angle);
  camera.position.copy(controls.target).add(off);
  controls.update();
}
window.View3D = { render, pick, overFarIsle, project, preview, doorSpot, workSpot, focusMap, focusCastle: focusCastleView, focusOn: (x, y) => focus(x + 0.5, y + 0.5, portrait() ? 19 : 13), rotateView, camera, controls };

// Hindra webbläsaren från att zooma hela sidan med två fingrar (iOS)
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault()));
const size = getViewSize();
camera.aspect = size.vw / size.vh;
camera.updateProjectionMatrix();
focusCastleView();
