// Kontrollerar veteåkern, äppelgården och fårhagen (js/view3d/fields.js): tomt, öppning mot vägen, vikt och var folk arbetar.
// Kör: node tests/fields-check.js (kräver Playwright; sätt THREE_DIR som i building-scale-check.js)
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const THREE_DIR = process.env.THREE_DIR || '';

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    if (THREE_DIR) {
      await page.route('**/cdn.jsdelivr.net/npm/three@0.160.0/**', route => {
        const rel = route.request().url().split('three@0.160.0/')[1];
        route.fulfill({ body: fs.readFileSync(path.join(THREE_DIR, rel)), contentType: 'text/javascript' });
      });
    }
    await page.goto(pathToFileURL(path.join(__dirname, '..', 'index.html')).href);
    await page.waitForFunction(() => window.View3D, null, { timeout: 60000 });
    const failures = await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      const out = [];
      const ok = (cond, msg) => { if (!cond) out.push(msg); };
      const LIMIT = { farm: 4600, orchard: 7700, pasture: 11000 };
      const rnd = seeded(42);
      for (const type of Object.keys(LIMIT)) {
        const [w, d] = BUILD_DEFS[type].size || [1, 1];
        ok(levelMulOf(type, 3) === 1 && levelRiseOf(type, 3) > 1, `${type} ska bara växa på höjden`);
        for (let v = 0; v < (VARIANTS[type] || 1); v++) {
          const b = new THREE.Box3().setFromObject(makeBuilding(type, 0, v));
          ok(b.min.x > -w / 2 - 0.005 && b.max.x < w / 2 + 0.005 && b.min.z > -d / 2 - 0.005 && b.max.z < d / 2 + 0.005,
            `${type} ${v} sticker ut: x ${b.min.x.toFixed(3)}..${b.max.x.toFixed(3)}, z ${b.min.z.toFixed(3)}..${b.max.z.toFixed(3)}`);
          const made = buildingTemplate(type, 0, v);
          ok(made.doors.some(k => k.dz === 1), `${type} ${v} saknar öppning mot vägen`);
          const n = made.still.attributes.position.count / 3;
          ok(n <= LIMIT[type], `${type} ${v} har ${n} trianglar`);
          // Där folk arbetar ska marken vara fri: inget högre än en tuva precis där de står
          const body = new THREE.Mesh(made.still, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
          for (let i = 0; i < 60; i++) {
            const s = WORK_SPOTS[type](rnd, v);
            ok(Math.abs(s.x) < w / 2 && Math.abs(s.z) < d / 2, `${type} ${v}: arbetsplats utanför tomten`);
            const hit = new THREE.Raycaster(new THREE.Vector3(s.x, 0.18, s.z), new THREE.Vector3(0, -1, 0)).intersectObject(body)[0];
            ok(hit ? hit.point.y < 0.08 : made.turf, `${type} ${v}: något står i vägen vid ${s.x.toFixed(2)}, ${s.z.toFixed(2)} (${hit?.point.y.toFixed(2)})`);
          }
        }
      }
      return [...new Set(out)];
    });
    for (const f of [...errors, ...failures]) console.log('FAIL', f);
    if (errors.length || failures.length) process.exitCode = 1;
    else console.log('Åker, äppelgård och fårhage: allt stämmer');
  } finally {
    await browser.close();
  }
})();
