// Egna båtar: byggs vid hamnen, tar soldater till motståndarens ö och byte hem. De används bara i match (rivals.js).
// state.boats = [{ id, type, left, away }]. left är sekunder kvar av bygget, away är räden båten är ute på.

const BOATS = {
  troop: { name: 'Troop ship', plural: 'troop ships', crew: CONFIG.raids.shipCrew, hold: 50, max: CONFIG.raids.maxShips, secs: 60, cost: { wood: 30, gold: 15 } },
  cargo: { name: 'Cargo boat', plural: 'cargo boats', crew: 0, hold: 150, max: 2, secs: 60, cost: { wood: 25, gold: 15 } }
};
const BOAT_TYPES = Object.keys(BOATS);
const boatsOf = (s = state) => (s.boats = s.boats || []);
const boatCount = type => boatsOf().filter(b => b.type === type).length;
const freeBoats = type => boatsOf().filter(b => b.type === type && !b.left && !b.away);
const boatSeats = () => freeBoats('troop').length * BOATS.troop.crew;
// boats i en räd är antal av varje slag: { troop, cargo }
const boatHold = boats => BOAT_TYPES.reduce((n, type) => n + (boats?.[type] || 0) * BOATS[type].hold, 0);
const boatsFor = soldiers => ({ troop: Math.ceil(soldiers / BOATS.troop.crew), cargo: 0 });

// Antalen kommer från en annan spelares telefon. Ett brev utan båtar får så många truppskepp som soldaterna kräver.
function cleanBoats(boats, soldiers) {
  const least = boatsFor(soldiers);
  const whole = (type, min) => Math.max(min, Math.min(BOATS[type].max, Math.floor(Number(boats?.[type])) || 0));
  return { troop: whole('troop', least.troop), cargo: whole('cargo', 0) };
}

// null = båten går att bygga
function boatProblem(type) {
  if (!finishedHarbors().length) return 'Build a harbor first';
  if (boatCount(type) >= BOATS[type].max) return `At most ${BOATS[type].max} ${BOATS[type].plural}`;
  if (boatsOf().filter(b => b.left).length >= finishedHarbors().length) return 'The harbor is already building a boat';
  return canAfford(BOATS[type].cost) ? null : 'Not enough resources';
}
function buildBoat(type) {
  if (!Object.hasOwn(BOATS, type)) return false;
  const problem = boatProblem(type);
  if (problem) { showToast(problem); return false; }
  payCost(BOATS[type].cost, finishedHarbors()[0]);
  state.boatN = (state.boatN || 0) + 1;
  boatsOf().push({ id: state.boatN, type, left: BOATS[type].secs });
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function updateBoats(dt) {
  if (!state.boats?.some(b => b.left) || !finishedHarbors().length) return;
  for (const b of state.boats) {
    if (!b.left) continue;
    b.left = Math.max(0, b.left - dt);
    if (b.left) continue;
    showToast(b.type === 'troop' ? 'Troop ship ready' : 'Cargo boat ready');
    refreshOpenSheet();
  }
}

// Båtarna som följer med räden. boats anger hur många av varje slag.
function sendBoats(boats, raidId) {
  for (const type of BOAT_TYPES) for (const b of freeBoats(type).slice(0, boats[type])) b.away = raidId;
}
// Någon överlevde: alla båtar kommer hem. Annars är de förlorade.
function returnBoats(raidId, home) {
  if (home) for (const b of boatsOf()) { if (b.away === raidId) delete b.away; }
  else state.boats = boatsOf().filter(b => b.away !== raidId);
}

const boatAbout = type => type === 'troop' ? `carries ${BOATS.troop.crew} soldiers and ${BOATS.troop.hold} goods` : `brings home ${BOATS.cargo.hold} more goods`;
function boatSection() {
  if (!state.match) return '';
  const rows = BOAT_TYPES.map(type => {
    const d = BOATS[type], all = boatsOf().filter(b => b.type === type);
    const building = all.find(b => b.left), away = all.filter(b => b.away).length;
    const have = [`${all.filter(b => !b.left).length} of ${d.max}`, away && `${away} away`, building && `one ready in ${clockText(building.left)}`].filter(Boolean).join(', ');
    const problem = boatProblem(type);
    return `<div class="boat-row">
      <div><b>${d.name}</b><div class="sheet-sub">${have} · ${boatAbout(type)}</div></div>
      <button type="button" class="act-btn primary" data-boat="${type}" ${problem ? 'disabled' : ''} aria-label="Build ${d.name.toLowerCase()}" title="${problem || `Build ${d.name.toLowerCase()}`}">Build ${formatCostTags(d.cost)}</button>
    </div>`;
  }).join('');
  return `<div class="trade-box">${rows}<div class="sheet-sub">If all soldiers fall, the boats are lost.</div></div>`;
}
