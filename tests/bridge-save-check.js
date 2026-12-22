// Kontrollerar att broar (och broar under byggnad) överlever spara/ladda. Kör: node tests/bridge-save-check.js
const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'js', 'rules', file), 'utf8');
const src = read('economy.js') + read('simulation.js');

const cut = (from, to) => {
  const a = src.indexOf(from), b = src.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error('Hittar inte ' + from + ' / ' + to);
  return src.slice(a, b);
};
const blockedSrc = cut('const BLOCKED_TERRAIN', 'const CLEARING');
const loadSrc = cut('function loadGame', 'function hasSavedGame');

let saved = null;
const env = new Function('localStorage', `
  const CONFIG = { saveKey: 'k', gridSize: 0 };
  let state = null;
  const addUnit = () => {}, normalizeTax = x => x, ensureJobOrder = () => {};
  const rescueStuckEnemies = () => {}, recalcPop = () => {}, rebuildVillagers = () => {}, unpackGoods = () => {};
  ${blockedSrc}
  ${loadSrc}
  return { loadGame, getState: () => state };
`)({ getItem: () => saved });

const tile = (x, y, terrain, building) => ({ x, y, terrain, soil: 0, building: building || null });
const road = { type: 'road', level: 1 };
const rows = [[
  tile(0, 0, 'water', null),                                   // vanligt vatten
  tile(1, 0, 'bridge', { ...road }),                           // färdig bro
  tile(2, 0, 'water', { ...road, build: { n: 1 } }),           // bro under byggnad
  tile(3, 0, 'forest', { type: 'house' }),                     // gammalt fel: hus på skog
]];
saved = JSON.stringify({ tiles: rows, enemies: [], units: [], castle: null, seed: 1 });

if (!env.loadGame()) throw new Error('loadGame misslyckades');
const got = env.getState().tiles[0].map(t => t.terrain);
const want = ['water', 'bridge', 'water', 'grass'];
let failures = 0;
want.forEach((w, i) => { if (got[i] !== w) { failures++; console.log(`FAIL ruta ${i}: förväntade ${w}, fick ${got[i]}`); } });
console.log(failures ? `${failures} fel` : 'OK: broar överlever laddning');
process.exit(failures ? 1 : 0);
