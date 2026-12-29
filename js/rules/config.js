// Balans och byggnader: CONFIG, BUILD_DEFS och underhåll.

/* ============================================================================
   KONTROLLPANEL (CONFIG & BUILD_DEFS) - ENKEL ATT JUSTERA FÖR BALANS
   ============================================================================ */
const CONFIG = {
  gridSize: 112,
  newMapSize: 112,
  forestWood: 4,
  lumberRange: 6,
  millRange: 1,         // väderkvarnen når så många rutor åt varje håll, även snett
  lumberForestCap: 0.5,
  lumberPlantWork: 16,
  lumberDigWork: 4,
  lumberClearMult: 1.5,
  mountainCost: 25,
  saveKey: 'krona_och_borg_iso_v7',
  matchSaveKey: 'krona_och_borg_match_v1', // en pågående match skriver aldrig över det egna riket
  seasonDays: 8,
  breadFill: 2 / 3,   // hur mycket ett bröd mättar. Bagerierna ger mer bröd, men folk blir inte mer mätta av det.
  // Skördekurva per råvara och årstid. Allt skördas på hösten, en gång om året.
  // Årssumman är ca 57 % av den gamla (vete 3,47, äpplen 3,74, fisk och kött 4,0 årstidsenheter).
  harvest: {
    wheat:  { spring: 0, summer: 0, autumn: 1.5,  winter: 0 },
    apples: { spring: 0, summer: 0, autumn: 2.15, winter: 0 },
    fish:   { spring: 0.55, summer: 0.6, autumn: 0.7, winter: 0.45 }, // fiske pågår året om, mest på hösten
    meat:   { spring: 0, summer: 0, autumn: 2.3,  winter: 0 } // slakt på hösten, sedan rökeri och saltbod
  },
  startResources: {
    gold: 0,
    wheat: 0,
    bread: 45,
    wood: 10,
    stone: 0,
    beer: 0,
    health: 80,
    happiness: 72,
    // === KRONA-MAT START: START_RES ===
    fish: 0,
    apples: 0,
    meat: 0,
    health: 80,
    // === KRONA-MAT END: START_RES ===
    taxRate: 10
  },
  seasons: [
    { id: 'spring', name: 'Spring',    harvestMult: 1.0,  needMult: 1.0,  seaTop: '#0369a1', seaBot: '#0c4a6e' },
    { id: 'summer', name: 'Summer', harvestMult: 1.1,  needMult: 1.05, seaTop: '#0284c7', seaBot: '#075985' },
    { id: 'autumn', name: 'Autumn',   harvestMult: 1.25, needMult: 1.1,  seaTop: '#1d4ed8', seaBot: '#1e3a8a' },
    { id: 'winter', name: 'Winter', harvestMult: 0.12, needMult: 1.5,  seaTop: '#1e293b', seaBot: '#0f172a' }
  ],
  // Realtid, i sekunder vid normal hastighet
  daySeconds: 15,      // ett räknesteg; seasonDays steg = en årstid, fyra årstider = ett år
  enemyStepSeconds: 3.4, // en fiende går en ruta
  wadeSlow: 3,         // så många gånger längre tid tar det att vada en ruta än att gå på mark
  strikeSeconds: 2,    // tid mellan två hugg eller skott
  // === BALANS START: CONFIG ===
  // Rattarna för hur svårt spelet är. Glädje och hälsa dras varje dag mot ett mål som räknas ut av
  // maten, tjänsterna och folkmängden (base + scale × summan av effekterna), i stället för att bara växa.
  balance: {
    happyBase: 50, happyScale: 7, happyRate: 0.1,
    happyCap: 45,         // det mesta glädjen kan höjas över grundglädjen. Varje extra glädjekälla ger lite mindre än den förra.
    healthBase: 52, healthScale: 8, healthRate: 0.1,
    infirmaryMax: 2.5,    // hälsobidrag när sjukstugorna räcker till alla invånare. Mindre täckning ger proportionellt mindre.
    wellHealth: 1.2,      // hälsobidrag till bostäder inom räckvidd av en brunn (per nivå)
    winterCold: 0.2,      // hälsoavdrag på vintern
    heatPerPop: 0.2,      // ved per invånare och dag på vintern (före OUTPUT). Utan ved fryser folk.
    // Boende med egen glädje och hälsa
    baseJoy: { house: 46, townhouse: 58, manor: 70, castle: 56 }, // grundglädje per hustyp
    joinFrom: 40,         // från denna snittglädje flyttar nya invånare in
    joinBatch: 3,         // så många flyttar in åt gången (takten per person är oförändrad)
    leaveBelow: 40,       // under denna glädje börjar invånarna flytta ut
    leaveMax: 0.2,        // utflyttningsodds per boende och dag vid 0 glädje (växer kvadratiskt)
    dieBelow: 35,         // under denna hälsa finns dödsrisk
    dieMax: 0.06,         // dödsrisk per invånare och dag vid 0 hälsa (växer kvadratiskt)
    newcomerHealth: 80,   // hälsa hos en ny invånare
    constitution: 8,      // personlig hälsa, fast per invånare, mellan -8 och +8
  },
  // === BALANS END: CONFIG ===
  raids: {
    firstTurn: 80,       // första räden kommer senare än de följande (18 min efter start; start är tur 9)
    intervalTurns: 56,   // sedan var 14:e minut
    // Räderna växer med byn, inte med tiden. Växer snabbast i början och planar sedan ut (kvadratrot).
    baseSize: 3,         // antal sjörövare i en räd mot en nästan tom by
    maxSize: 20,         // tak för antalet, så spelet klarar av dem
    maxPower: 10,        // tak för styrkan (nivå 10 = 174 hälsa och 37 skada per sjörövare)
    fullPop: 3000,       // vid så här många invånare nås båda taken
    sightTurns: 4,       // så många dagar före landstigningen syns skeppen
    shipCrew: 7,         // högst så många sjörövare per skepp
    maxShips: 3,
    shipGap: 3,          // minsta avstånd mellan två skepp på stranden (rutor)
    shipSpeed: 1.6       // rutor per sekund när skeppen seglar hem
  }
};

function normalizeTax(rate) {
  if (rate === 'low') return 5;
  if (rate === 'high') return 25;
  if (rate === 'normal') return 10;
  const n = Number(rate);
  if (!Number.isFinite(n)) return 10;
  return Math.max(0, Math.min(50, Math.round(n / 5) * 5));
}
function taxInfo(rate) {
  const pct = normalizeTax(rate);
  return {
    pct,
    label: `${pct}% tax`,
    goldPerPop: pct / 30,
    happyDelta: -pct / 20
  };
}

const BUILD_DEFS = {
  road: {
    id: 'road',
    cat: 'town',
    name: 'Wood Road',
    get shortDesc() { return `Villagers walk faster on roads. Buildings must be within ${BUILD_RANGE} tiles of a road or the keep.`; },
    yieldText: 'Faster travel',
    cost: { wood: 1 },
    maxHp: 60,
    popCap: 0
  },
  stoneroad: {
    id: 'stoneroad',
    cat: 'town',
    name: 'Stone Road',
    shortDesc: 'Villagers walk even faster, and the road is sturdier. Can also be built as a bridge.',
    yieldText: 'Faster travel',
    cost: { stone: 2 },
    maxHp: 80,
    popCap: 0
  },
  house: {
    id: 'house',
    cat: 'town',
    name: 'Cottage',
    get shortDesc() { return `Housing for +${this.popCap} villagers. They pay taxes, work in buildings and can become soldiers.`; },
    get yieldText() { return `+${this.popCap} pop`; },
    cost: { wood: 5 },
    maxHp: 100,
    popCap: 5
  },
  farm: {
    id: 'farm',
    cat: 'food',
    name: 'Wheat Field',
    shortDesc: 'Harvests wheat once a year, in autumn. Yields more on dark soil, next to a windmill and next to water.',
    get yieldText() { return `+${goods(PROD.farm.wheat * CONFIG.harvest.wheat.autumn)} wheat in autumn`; },
    cost: { wood: 2 },
    maxHp: 70,
    popCap: 0
  },
  mill: {
    id: 'mill',
    cat: 'food',
    name: 'Windmill',
    get shortDesc() { return `Boosts harvest by +${goods(PROD.farm.millBonus)} wheat/season for each field within ${CONFIG.millRange} ${CONFIG.millRange === 1 ? 'tile' : 'tiles'} of the mill, including diagonally.`; },
    get yieldText() { return `+${goods(PROD.mill.wheat * CONFIG.harvest.wheat.autumn)} wheat in autumn · bonus`; },
    cost: { wood: 5 },
    maxHp: 110,
    popCap: 0
  },
  bakery: {
    id: 'bakery',
    cat: 'food',
    name: 'Bakery',
    shortDesc: 'Bakes bread from wheat. Bread feeds your people and spreads happiness to nearby homes.',
    get yieldText() { return `-${goods(PROD.bakery.wheat)} wheat → +${goods(PROD.bakery.bread)} bread`; },
    cost: { wood: 5 },
    maxHp: 115,
    popCap: 0,
    auraRange: 4
  },
  bigbakery: {
    id: 'bigbakery',
    cat: 'food',
    name: 'Great Bakery',
    get shortDesc() { return `Two large ovens bake ${BAKERY_SIZE.bigbakery} times as much bread as a regular bakery, and need ${BAKERY_SIZE.bigbakery} times as much wheat. Has ${JOBS.bigbakery} workers. Takes 2 tiles.`; },
    get yieldText() { return `-${goods(PROD.bakery.wheat * BAKERY_SIZE.bigbakery)} wheat → +${goods(PROD.bakery.bread * BAKERY_SIZE.bigbakery)} bread`; },
    cost: { gold: 5, wood: 12, stone: 5 },
    maxHp: 200,
    popCap: 0,
    size: [2, 1],
    auraRange: 5
  },
  // === KRONA-MAT START: BUILD_DEFS ===
  fishery: {
    id: 'fishery',
    cat: 'food',
    name: 'Fishing Hut',
    shortDesc: 'Fishes along the shore all year, most in autumn and least in winter. Must be built next to water.',
    get yieldText() { return `+${goods(PROD.fishery.fish * avgHarvest('fish'))} fish/season`; },
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  orchard: {
    id: 'orchard',
    cat: 'food',
    name: 'Apple Orchard',
    shortDesc: 'Apple trees. Harvested once a year, in autumn. Takes 2 tiles.',
    get yieldText() { return `+${goods(PROD.orchard.apples * CONFIG.harvest.apples.autumn)} apples in autumn`; },
    cost: { wood: 5 },
    maxHp: 80,
    popCap: 0,
    size: [2, 1]
  },
  pasture: {
    id: 'pasture',
    cat: 'food',
    name: 'Sheep Pasture',
    shortDesc: 'Sheep yield meat in autumn and a little happiness (wool is not sold separately). Sheep eat wheat year-round, and hungry sheep yield less. Takes 2×2 tiles.',
    get yieldText() { return `-${goods(PROD.pasture.wheat)} wheat → +${goods(PROD.pasture.meat * CONFIG.harvest.meat.autumn)} meat in autumn`; },
    cost: { wood: 10 },
    maxHp: 85,
    popCap: 0,
    size: [2, 2]
  },
  cowpasture: {
    id: 'cowpasture',
    cat: 'food',
    name: 'Cattle Pasture',
    shortDesc: 'Cattle yield hides for the tannery year-round and meat in autumn. They eat more wheat than sheep, and hungry cattle yield nothing. Takes 2×2 tiles.',
    get yieldText() { return `-${goods(PROD.cowpasture.wheat)} wheat → +${goods(PROD.cowpasture.hides)} hides · meat in autumn`; },
    cost: { gold: 5, wood: 15 },
    maxHp: 90,
    popCap: 0,
    size: [2, 2]
  },
  well: {
    id: 'well',
    cat: 'society',
    name: 'Well',
    shortDesc: 'Clean water. Homes in range gain better health, wheat fields yield more wheat.',
    yieldText: 'Health · more wheat',
    auraRange: 3.2,
    cost: { wood: 3, stone: 5 },
    maxHp: 100,
    popCap: 0
  },
  // === KRONA-MAT END: BUILD_DEFS ===
  townhouse: {
    id: 'townhouse',
    cat: 'town',
    name: 'Townhouse',
    get shortDesc() { return `Two stories. Housing for +${this.popCap} villagers. Takes 2 tiles.`; },
    get yieldText() { return `+${this.popCap} pop`; },
    cost: { gold: 30, wood: 15, stone: 5 },
    maxHp: 180,
    popCap: 14,
    size: [2, 1]
  },
  manor: {
    id: 'manor',
    cat: 'town',
    name: 'Merchant Manor',
    get shortDesc() { return `Housing for +${this.popCap} villagers, extra tax, and happiness for nearby homes. Takes 2×2 tiles.`; },
    get yieldText() { return `+${this.popCap} pop`; },
    cost: { gold: 120, wood: 40, stone: 30 },
    maxHp: 320,
    popCap: 32,
    size: [2, 2],
    auraRange: 4
  },
  // Övriga rutor under en stor byggnad. Syns inte i byggmenyn.
  part: { id: 'part', cat: 'hidden', name: '', cost: {}, maxHp: 1, popCap: 0 },
  lumber: {
    id: 'lumber',
    cat: 'industry',
    name: 'Woodcutter',
    get shortDesc() { return `Fells and replants forest within ${CONFIG.lumberRange} tiles. Can be set to clear-cut only.`; },
    get yieldText() { return `+${goods(PROD.lumber.wood)} wood/season`; },
    cost: { wood: 15 },
    maxHp: 95,
    popCap: 0
  },
  quarry: {
    id: 'quarry',
    cat: 'industry',
    name: 'Stone Quarry',
    shortDesc: 'Quarries stone. Must be built next to a mountain.',
    get yieldText() { return `+${goods(PROD.quarry.stone)} stone/season`; },
    cost: { wood: 15 },
    maxHp: 130,
    popCap: 0
  },
  warehouse: {
    id: 'warehouse',
    cat: 'storage',
    name: 'Warehouse',
    shortDesc: 'Stores more wood and stone. Two carriers fetch goods from producers. When full, goods pile up at workplaces.',
    get yieldText() { return `+${STORE_CAP.warehouse.wood} plats`; },
    cost: { wood: 10 },
    maxHp: 110,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_WAREHOUSE ===
  bigwarehouse: {
    id: 'bigwarehouse',
    cat: 'storage',
    name: 'Great Warehouse',
    shortDesc: 'Stores much more wood, stone and forged goods. Four carriers fetch goods from producers. Takes 2×2 tiles.',
    get yieldText() { return `+${STORE_CAP.bigwarehouse.wood} plats`; },
    cost: { wood: 20, stone: 10 },
    maxHp: 200,
    popCap: 0,
    size: [2, 2]
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_WAREHOUSE ===
  granary: {
    id: 'granary',
    cat: 'storage',
    name: 'Granary',
    shortDesc: 'Stores more wheat and bread to last through winter. Two carriers fetch goods from producers.',
    get yieldText() { return `+${STORE_CAP.granary.wheat} plats`; },
    cost: { wood: 10, stone: 2 },
    maxHp: 100,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_FOOD ===
  biggranary: {
    id: 'biggranary',
    cat: 'storage',
    name: 'Great Granary',
    shortDesc: 'Storehouse for lots of wheat, bread and beer so food lasts. Fresh fish, apples and meat spoil here. Four carriers fetch goods from producers. Takes 2×2 tiles.',
    get yieldText() { return `+${STORE_CAP.biggranary.wheat} plats`; },
    cost: { wood: 20, stone: 5 },
    maxHp: 190,
    popCap: 0,
    size: [2, 2]
  },
  teamster: {
    id: 'teamster',
    cat: 'storage',
    name: 'Teamster',
    shortDesc: 'Two workers move goods between stores, markets and harbor. On foot first, then with handcarts, and finally horse and wagon. Takes 2×1 tiles.',
    get yieldText() { return `${GEAR[0].load}–${GEAR[2].load} goods/trip`; },
    cost: { gold: 5, wood: 15, stone: 5 },
    maxHp: 120,
    popCap: 0,
    size: [2, 1]
  },
  stable: {
    id: 'stable',
    cat: 'storage',
    name: 'Stable',
    get shortDesc() { return `Starts with two horses and breeds more for the Teamster. Horses eat wheat and apples. Takes 2×2 tiles.`; },
    get yieldText() { return `${HERD_CAP.stable} horses`; },
    cost: { gold: 20, wood: 20, stone: 5 },
    maxHp: 140,
    popCap: 0,
    size: [2, 2]
  },
  smokehouse: {
    id: 'smokehouse',
    cat: 'food',
    name: 'Smokehouse',
    shortDesc: 'Smokes fish and meat and preserves apples. Goods stored here do not spoil.',
    get yieldText() { return `Bevarar ${STORE_CAP.smokehouse.fish}`; },
    cost: { wood: 5, stone: 2 },
    maxHp: 90,
    popCap: 0
  },
  saltcellar: {
    id: 'saltcellar',
    cat: 'storage',
    name: 'Salt Cellar',
    shortDesc: 'Salt, smoke and cool cellar. Preserves lots of fish, apples and meat without spoiling. Takes 2×2 tiles.',
    get yieldText() { return `Bevarar ${STORE_CAP.saltcellar.fish}`; },
    cost: { wood: 15, stone: 10 },
    maxHp: 160,
    popCap: 0,
    size: [2, 2]
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_FOOD ===
  treasury: {
    id: 'treasury',
    cat: 'storage',
    name: 'Treasury',
    shortDesc: 'Collects and stores taxes. Without it you earn no tax income. Takes 2×2 tiles.',
    yieldText: 'Tax',
    cost: { wood: 10, stone: 5 },
    maxHp: 160,
    popCap: 0,
    size: [2, 2]
  },
  lodge: {
    id: 'lodge',
    cat: 'industry',
    name: 'Builders\' Lodge',
    shortDesc: 'Skilled builders who walk faster, carry twice as much and build three times faster. Without it, ordinary villagers build.',
    yieldText: 'Faster building',
    cost: { wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0
  },
  // === KRONA-JARN START: BUILD_DEFS ===
  tannery: {
    id: 'tannery',
    cat: 'industry',
    name: 'Tannery',
    get shortDesc() { return `Turns hides and a little wood into leather. Leather makes shoes for villagers, armor and boots for new soldiers, and harnesses for Teamster horses. The tannery smells: homes within ${BUILD_DEFS.tannery.auraRange} tiles lose happiness. Takes 2×1 tiles.`; },
    get yieldText() { return `-${goods(PROD.tannery.hides)} hides → +${goods(PROD.tannery.leather)} leather`; },
    cost: { gold: 5, wood: 15, stone: 5 },
    maxHp: 120,
    popCap: 0,
    size: [2, 1],
    auraRange: 3
  },
  charcoal: {
    id: 'charcoal',
    cat: 'industry',
    name: 'Charcoal Kiln',
    shortDesc: 'Burns wood into charcoal. Stops without wood.',
    get yieldText() { return `+${goods(PROD.charcoal.charcoal)} charcoal/season`; },
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  ironmine: {
    id: 'ironmine',
    cat: 'industry',
    name: 'Iron Mine',
    shortDesc: 'Mines iron. Must be built next to an iron hill.',
    get yieldText() { return `+${goods(PROD.ironmine.iron)} iron/season`; },
    cost: { wood: 5, stone: 5 },
    maxHp: 130,
    popCap: 0
  },
  smithy: {
    id: 'smithy',
    cat: 'industry',
    name: 'Smithy',
    shortDesc: 'Turns iron and charcoal into tools, weapons or armor. Choose in the panel.',
    yieldText: 'Iron + charcoal → forged',
    cost: { wood: 10, stone: 10 },
    maxHp: 140,
    popCap: 0
  },
  // === KRONA-JARN END: BUILD_DEFS ===
  tavern: {
    id: 'tavern',
    cat: 'society',
    name: 'Tavern',
    shortDesc: 'Earns gold and raises happiness in nearby homes.',
    get yieldText() { return `+${goods(PROD.tavern.gold)} gold · happiness`; },
    cost: { gold: 30, wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0,
    auraRange: 5
  },
  // === KRONA-STAD START: BUILD_DEFS ===
  brewery: {
    id: 'brewery',
    cat: 'food',
    name: 'Brewery',
    shortDesc: 'Brews beer from wheat. Beer raises happiness but does not feed people.',
    get yieldText() { return `-${goods(PROD.brewery.wheat)} wheat → +${goods(PROD.brewery.beer)} beer`; },
    cost: { wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0
  },
  church: {
    id: 'church',
    cat: 'society',
    name: 'Church',
    shortDesc: 'Raises happiness in nearby homes more than a tavern. Earns no gold. Takes 2 tiles.',
    yieldText: 'happiness',
    cost: { gold: 10, wood: 15, stone: 15 },
    maxHp: 180,
    popCap: 0,
    size: [2, 1],
    auraRange: 6
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_CATHEDRAL ===
  cathedral: {
    id: 'cathedral',
    cat: 'society',
    name: 'Cathedral',
    shortDesc: 'Grand gothic church. Raises happiness in nearby homes more than two churches. Earns no gold. Takes 2×3 tiles.',
    yieldText: 'high happiness',
    cost: { gold: 80, wood: 25, stone: 40 },
    maxHp: 320,
    popCap: 0,
    size: [2, 3],
    auraRange: 8
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_CATHEDRAL ===
  infirmary: {
    id: 'infirmary',
    cat: 'society',
    name: 'Infirmary',
    get shortDesc() { return `Raises health across the realm. Each infirmary covers ${PROD.infirmary.people} villagers. Takes 2 tiles.`; },
    yieldText: 'health',
    cost: { gold: 35, wood: 10, stone: 10 },
    maxHp: 150,
    popCap: 0,
    size: [2, 1]
  },
  firehouse: {
    id: 'firehouse',
    cat: 'society',
    name: 'Firehouse',
    get shortDesc() { return `Firefighters respond with a pump within ${FIRE.brigadeRange} tiles and put out fires much faster than villagers with buckets. Fewer fires start within ${FIRE.guardRange} tiles. Takes 2 tiles.`; },
    yieldText: 'fights fires',
    cost: { gold: 30, wood: 15, stone: 10 },
    maxHp: 180,
    popCap: 0,
    size: [2, 1],
    auraRange: 8
  },
  bathhouse: {
    id: 'bathhouse',
    cat: 'society',
    name: 'Bathhouse',
    shortDesc: 'Warm baths raise happiness in nearby homes, more than a tavern but less than a church. Earns no gold. Takes 2 tiles.',
    yieldText: 'happiness',
    cost: { gold: 20, wood: 15, stone: 10 },
    maxHp: 150,
    popCap: 0,
    size: [2, 1],
    auraRange: 5
  },
  harbor: {
    id: 'harbor',
    cat: 'society',
    name: 'Harbor',
    get shortDesc() { return `Buy and sell goods. The harbor has its own store for ${HARBOR_CAP} goods, and only goods loaded there can be sold. Must be built next to water. Takes 2 tiles.`; },
    yieldText: 'trade',
    cost: { gold: 40, wood: 20, stone: 10 },
    maxHp: 140,
    popCap: 0,
    size: [2, 1]
  },
  // === KRONA-STAD END: BUILD_DEFS ===
  // === KRONA-STAD START: BUILD_DEFS_MARKET ===
  market: {
    id: 'market',
    cat: 'society',
    name: 'Market',
    shortDesc: 'Market workers fetch food, beer and fuel from stores and producers. Nearby households have a shorter walk and fuller pantries. Free for villagers.',
    yieldText: 'goods · feast',
    cost: { wood: 10, stone: 5 },
    maxHp: 125,
    popCap: 0
  },
  // === KRONA-STAD END: BUILD_DEFS_MARKET ===
  bigmarket: {
    id: 'bigmarket',
    cat: 'society',
    name: 'Great Market',
    get shortDesc() { return `Seven stalls of food, beer and fuel, free for households. Holds ${MARKET_SIZE.bigmarket} times as much as a regular market and has ${JOBS.bigmarket} workers. Takes 2×2 tiles.`; },
    yieldText: 'goods · feast',
    cost: { gold: 10, wood: 25, stone: 10 },
    maxHp: 220,
    popCap: 0,
    size: [2, 2]
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_PARK ===
  park: {
    id: 'park',
    cat: 'society',
    name: 'Park',
    shortDesc: 'Green paths, trees and benches. Gives a little happiness to nearby homes. Takes 1 tile.',
    yieldText: 'happiness',
    cost: { wood: 10 },
    maxHp: 60,
    popCap: 0,
    auraRange: 4
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_PARK ===
  // === TORG START: BUILD_DEFS_SQUARE ===
  square: {
    id: 'square',
    cat: 'society',
    name: 'Town Square',
    shortDesc: 'Open cobbled square where idle villagers gather. Raises happiness in nearby homes, twice as much as a park. Takes 2×2 tiles.',
    yieldText: 'happiness',
    cost: { gold: 15, stone: 20 },
    maxHp: 160,
    popCap: 0,
    size: [2, 2],
    auraRange: 6
  },
  rider: {
    id: 'rider',
    cat: 'society',
    name: 'Equestrian King',
    shortDesc: 'Bronze statue of the king on horseback. Raises happiness in nearby homes. Takes 1 tile.',
    yieldText: 'happiness',
    cost: { gold: 35, stone: 10 },
    maxHp: 120,
    popCap: 0,
    auraRange: 5
  },
  guardian: {
    id: 'guardian',
    cat: 'society',
    name: 'The Guardian',
    shortDesc: 'Stone statue of a knight on watch. Raises happiness in nearby homes. Takes 1 tile.',
    yieldText: 'happiness',
    cost: { gold: 15, stone: 15 },
    maxHp: 140,
    popCap: 0,
    auraRange: 4
  },
  // === TORG END: BUILD_DEFS_SQUARE ===
  // === NYA-BYGGNADER START: BUILD_DEFS_WALL ===
  woodwall: {
    id: 'woodwall',
    cat: 'defense',
    name: 'Wooden Wall',
    shortDesc: 'Palisade of sharpened logs. Cheap and fast, but weak. Can be upgraded to a stone wall.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { wood: 2 },
    maxHp: 140,
    popCap: 0
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_WALL ===
  wall: {
    id: 'wall',
    cat: 'defense',
    name: 'Stone Wall',
    shortDesc: 'Stone wall that links with adjacent walls and blocks enemies. Also upgraded from wooden wall.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { stone: 4 },
    maxHp: 540,
    popCap: 0
  },
  gate: {
    id: 'gate',
    cat: 'defense',
    name: 'City Gate',
    shortDesc: 'The road runs straight through the wall. The portcullis drops when raiders land, while your people always pass through. Can be built on a road or wall.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { gold: 5, wood: 5, stone: 10 },
    maxHp: 420,
    popCap: 0
  },
  moat: {
    id: 'moat',
    cat: 'defense',
    name: 'Moat',
    shortDesc: 'Dug on grass to create shallow water. Anyone wading across moves much slower. Lay a road across to build a bridge.',
    get yieldText() { return `${CONFIG.wadeSlow}× slower`; },
    cost: { gold: 2 },
    maxHp: 60,
    popCap: 0
  },
  tower: {
    id: 'tower',
    cat: 'defense',
    name: 'Watchtower',
    shortDesc: 'Fires arrows at attacking enemies in range.',
    yieldText: 'Shoots enemies',
    cost: { gold: 5, wood: 5, stone: 10 },
    maxHp: 280,
    popCap: 0
  },
  barracks: {
    id: 'barracks',
    cat: 'defense',
    name: 'Barracks',
    shortDesc: 'Recruit and train soldiers here. Takes 2×2 tiles.',
    yieldText: 'Soldiers',
    cost: { gold: 15, wood: 10, stone: 5 },
    maxHp: 150,
    popCap: 0,
    size: [2, 2]
  },
  castle: {
    id: 'castle',
    cat: 'defense',
    name: 'Royal Keep',
    shortDesc: 'Heart of the realm. Takes 2×2 tiles.',
    yieldText: 'People · arrows',
    cost: { gold: 0, wood: 0, stone: 0 },
    maxHp: 500,
    popCap: 5,
    size: [2, 2]
  }
};
// Garveriets lukt drar ner glädjen. Bara den värsta räknas för varje bostad.
const HAPPY_AURA = { church: 2.2, tavern: 1.2, bathhouse: 1.6, bakery: 0.4, bigbakery: 0.5, manor: 0.4, cathedral: 5.5, park: 0.6, square: 1.2, rider: 0.7, guardian: 0.5, tannery: -0.6 };
const HOME_TYPES = { house: 1, townhouse: 1, manor: 1, castle: 1 };
// Hus som fyller tomten och vänder fasaden mot vägen när de byggs
const STREET_FRONT = {
  house: 1, townhouse: 1, manor: 1, bakery: 1, tavern: 1, brewery: 1, infirmary: 1,
  lumber: 1, lodge: 1, smokehouse: 1, warehouse: 1, bigwarehouse: 1, granary: 1, biggranary: 1,
  saltcellar: 1, treasury: 1, barracks: 1, market: 1, park: 1
};

// === BALANS START: UPKEEP_COSTS ===
// Underhåll i guld per dag (före OUTPUT) för byggnader som har folk i tjänst. Torn och soldater har egna poster.
const UPKEEP = { church: 2, cathedral: 5, infirmary: 5, firehouse: 3, bathhouse: 2, barracks: 3, harbor: 2, market: 2, bigmarket: 5, treasury: 1, lodge: 2,
  smithy: 2, brewery: 1, park: 1, square: 1, saltcellar: 1, tannery: 1 };
// === BALANS END: UPKEEP_COSTS ===

// Trämur och stenmur är två slags mur: de kopplar ihop sig och stoppar fiender på samma sätt
const isWallType = type => type === 'wall' || type === 'woodwall';
// Här går det egna folket igenom. Sjörövare släpps bara fram på vägen, porten måste de slå sönder.
const isPassage = type => type === 'road' || type === 'gate';
