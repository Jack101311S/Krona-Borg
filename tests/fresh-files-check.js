// Kontrollerar att sidan lagar sig själv när webbläsaren blandar gamla och nya filer efter en publicering.
// Kör: node tests/fresh-files-check.js
// Kräver Playwright och Chromium. Startar en egen liten server med samma cache-regler som GitHub Pages. 3D behövs inte.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const FIRST = 'Mon, 01 Dec 2025 10:00:00 GMT';
const SECOND = 'Tue, 02 Dec 2025 10:00:00 GMT';

(async () => {
  let failures = 0;
  const check = (name, ok, info = '') => {
    if (!ok) failures++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info !== '' ? ` (${info})` : ''}`);
  };

  // dates(fil) ger filens datum. Filen får en rad som visar vilken version som kördes.
  let dates = () => FIRST;

  const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.slice(1) || 'index.html';
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file)) return res.writeHead(404).end();
    const date = dates(name);

    res.writeHead(200, { 'Content-Type': TYPES[path.extname(name)], 'Last-Modified': date, 'Cache-Control': 'max-age=600' });
    if (req.method === 'HEAD') return res.end();
    let body = fs.readFileSync(file, 'utf8');
    if (name.endsWith('.js')) body += `\n(window.ran ||= {})[${JSON.stringify(name)}] = ${JSON.stringify(date)};`;
    res.end(body);
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}/`;
  // Playwrights page.route stänger av webbläsarens cache, så CDN:en stoppas med en flagga i stället
  const browser = await chromium.launch({ args: ['--no-sandbox', '--host-resolver-rules=MAP cdn.jsdelivr.net ~NOTFOUND'] });

  // Besöker sidan med första versionen i cachen, publicerar nästa och öppnar sidan igen
  async function visit({ before = () => FIRST, after, query = '', start = false }) {
    const context = await browser.newContext();
    let page = await context.newPage();
    dates = before;
    await page.goto(url + query);
    await page.waitForTimeout(1200);
    await page.close();
    page = await context.newPage();
    dates = after;

    let navigations = 0;
    page.on('framenavigated', () => navigations++);
    if (start) await page.addInitScript(() => document.addEventListener('readystatechange', () => document.readyState === 'interactive' && document.getElementById('startNewBtn').click()));
    await page.goto(url + query);
    await page.waitForTimeout(2000);
    const result = await page.evaluate(() => ({
      files: Object.values(window.ran), date: Date.parse(document.lastModified), href: location.href
    }));
    await context.close();
    return { ...result, navigations };
  }
  const allNew = r => r.files.length > 10 && r.files.every(d => d === SECOND) && r.date === Date.parse(SECOND);

  try {
    let r = await visit({ after: () => FIRST });
    check('oförändrad sida laddas inte om', r.navigations === 1, `${r.navigations} laddningar`);

    r = await visit({ after: () => SECOND, query: '?match=abc' });
    check('gammal sida i cachen byts mot den nya', allNew(r), `${r.navigations} laddningar`);
    check('adressen är kvar efter omladdningen', r.href.endsWith('?match=abc'), r.href);
    check('en omladdning räcker', r.navigations === 2, `${r.navigations} laddningar`);

    // Första besöket fick redan en blandning: ny sida, men ett skript från förra versionen
    r = await visit({ before: n => n === 'js/rules/villagers.js' ? FIRST : SECOND, after: () => SECOND });
    check('gammalt skript med ny sida byts ut', allNew(r), `${r.navigations} laddningar`);

    r = await visit({ after: () => SECOND, start: true });
    check('ett startat spel avbryts inte', r.navigations === 1, `${r.navigations} laddningar`);

    // En server där filerna har olika datum, till exempel en lokal server
    const own = n => n.startsWith('js/ui') ? FIRST : SECOND;
    r = await visit({ before: own, after: own });
    check('olika datum på servern ger ingen omladdning', r.navigations === 1, `${r.navigations} laddningar`);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failures ? `${failures} fel` : 'Allt stämmer');
  process.exit(failures ? 1 : 0);
})();
