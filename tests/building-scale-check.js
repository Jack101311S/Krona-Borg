// Kontrollerar byggnadernas skala och tomtmark i js/view3d/.
// Kör: node tests/building-scale-check.js [--shot ut.png]
// Kräver Playwright och Chromium. Sätt THREE_DIR till en lokal three@0.160.0 (mappen med build/ och examples/)
// om webbläsaren inte når CDN:en.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const SRC = path.resolve(process.env.INDEX_HTML || path.join(__dirname, '..', 'index.html'));
const THREE_DIR = process.env.THREE_DIR || '';
const shotIdx = process.argv.indexOf('--shot');
const shot = shotIdx >= 0 ? process.argv[shotIdx + 1] : null;
const SKIP = new Set(['part', 'road', 'stoneroad', 'castle', 'woodwall', 'wall', 'gate', 'moat']);
const EPS = 0.02;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    page.on('pageerror', e => console.log('PAGEERROR', e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(SRC).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    await page.click('#startNewBtn');
    await page.waitForTimeout(1000);

    const rows = await page.evaluate(({ skip, withShot }) => {
      // Skripten i js/view3d/ delar namn med sidan, så de går att läsa direkt härifrån
      const d = { makeBuilding, scene, TOP, W, mapSize, camera, controls, BUILD_LOOK }, T = THREE;
      const out = [];
      const types = Object.keys(BUILD_DEFS).filter(t => !skip.includes(t));
      const root = new T.Group();
      d.scene.add(root);
      const cx = d.W(Math.floor(d.mapSize / 2)) + 0.5, cz = d.W(Math.floor(d.mapSize / 2)) + 0.5;
      let x = 0, z = 0, rowMax = 0, col = 0;
      for (const type of types) {
        const [w, h] = BUILD_DEFS[type].size || [1, 1];
        const g = d.makeBuilding(type, 0, 0);
        const pos = g.children[0].geometry.attributes.position;
        const s = g.scale;
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, maxY = 0;
        const col3 = g.children[0].geometry.attributes.color;
        let green = false;
        let gMinX = Infinity, gMaxX = -Infinity, gMinZ = Infinity, gMaxZ = -Infinity;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i) * s.x, py = pos.getY(i) * s.y, pz = pos.getZ(i) * s.z;
          minX = Math.min(minX, px); maxX = Math.max(maxX, px);
          minZ = Math.min(minZ, pz); maxZ = Math.max(maxZ, pz);
          maxY = Math.max(maxY, py);
          if (py <= 0.03) {
            const cr = col3.getX(i), cg = col3.getY(i), cb = col3.getZ(i);
            if (Math.abs(px) > w / 2 - 0.01 && Math.abs(pz) > h / 2 - 0.01 && cg > cr && cg > cb * 1.5) green = true;
            gMinX = Math.min(gMinX, px); gMaxX = Math.max(gMaxX, px);
            gMinZ = Math.min(gMinZ, pz); gMaxZ = Math.max(gMaxZ, pz);
          }
        }
        out.push({ type, w, h, minX, maxX, minZ, maxZ, maxY, gMinX, gMaxX, gMinZ, gMaxZ, green, turf: g.userData.turf, look: d.BUILD_LOOK ? d.BUILD_LOOK[type] || null : null });
        if (withShot) {
          if (col >= 8) { col = 0; x = 0; z += rowMax + 0.5; rowMax = 0; }
          g.position.set(cx + x + w / 2, d.TOP, cz + z + h / 2);
          root.add(g);
          x += w + 0.35; rowMax = Math.max(rowMax, h); col++;
        }
      }
      if (withShot) {
        const plate = new T.Mesh(new T.BoxGeometry(44, 0.02, 26), new T.MeshStandardMaterial({ color: '#62ac34' }));
        plate.position.set(cx + 14, d.TOP - 0.008, cz + 6);
        root.add(plate);
        root.traverse(o => { if (o.isMesh && o !== plate) o.material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); });
        d.controls.target.set(cx + 8, d.TOP, cz + 5);
        d.camera.position.set(cx + 8, 20, cz + 17);
        d.controls.update();
      }
      return out;
    }, { skip: [...SKIP], withShot: Boolean(shot) });

    let failures = 0;
    const fail = (type, msg) => { failures++; console.log(`FAIL ${type}: ${msg}`); };
    for (const r of rows) {
      if (!r.look) { fail(r.type, 'saknas i BUILD_LOOK'); continue; }
      // Inget får sticka ut över footprinten
      if (r.minX < -r.w / 2 - EPS || r.maxX > r.w / 2 + EPS) fail(r.type, `sticker ut i x (${r.minX.toFixed(2)}..${r.maxX.toFixed(2)}, ruta ${r.w})`);
      if (r.minZ < -r.h / 2 - EPS || r.maxZ > r.h / 2 + EPS) fail(r.type, `sticker ut i z (${r.minZ.toFixed(2)}..${r.maxZ.toFixed(2)}, ruta ${r.h})`);
      // Gräs ska vara markens eget (turf), annars blir det en kant mot gräset utanför
      if (r.green) fail(r.type, 'har en egen gräsplatta, använd turf()');
      // Annan mark ska täcka hela footprinten
      if (!r.turf && (r.gMinX > -r.w / 2 + 0.01 || r.gMaxX < r.w / 2 - 0.01)) fail(r.type, `marken täcker inte hela x (${r.gMinX.toFixed(2)}..${r.gMaxX.toFixed(2)}, ruta ${r.w})`);
      if (!r.turf && (r.gMinZ > -r.h / 2 + 0.01 || r.gMaxZ < r.h / 2 - 0.01)) fail(r.type, `marken täcker inte hela z (${r.gMinZ.toFixed(2)}..${r.gMaxZ.toFixed(2)}, ruta ${r.h})`);
      // Höjden ska följa tabellen
      if (r.look.h && Math.abs(r.maxY - r.look.h) > r.look.h * 0.08) fail(r.type, `höjd ${r.maxY.toFixed(2)}, mål ${r.look.h}`);
    }
    console.log(rows.map(r => `${r.type.padEnd(13)} ${r.w}x${r.h} höjd ${r.maxY.toFixed(2)} x ${r.minX.toFixed(2)}..${r.maxX.toFixed(2)} mark ${r.gMinX.toFixed(2)}..${r.gMaxX.toFixed(2)}`).join('\n'));
    if (shot) {
      await page.waitForTimeout(800);
      await page.screenshot({ path: shot, clip: { x: 0, y: 60, width: 1600, height: 700 } });
    }
    console.log(failures ? `${failures} fel` : 'Alla byggnader klarar kontrollen');
    process.exitCode = failures ? 1 : 0;
  } finally {
    await browser.close();
  }
})();
