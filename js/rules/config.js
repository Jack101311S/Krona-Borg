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
    { id: 'spring', name: 'Vår',    harvestMult: 1.0,  needMult: 1.0,  seaTop: '#0369a1', seaBot: '#0c4a6e' },
    { id: 'summer', name: 'Sommar', harvestMult: 1.1,  needMult: 1.05, seaTop: '#0284c7', seaBot: '#075985' },
    { id: 'autumn', name: 'Höst',   harvestMult: 1.25, needMult: 1.1,  seaTop: '#1d4ed8', seaBot: '#1e3a8a' },
    { id: 'winter', name: 'Vinter', harvestMult: 0.12, needMult: 1.5,  seaTop: '#1e293b', seaBot: '#0f172a' }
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
    label: `${pct} % skatt`,
    goldPerPop: pct / 30,
    happyDelta: -pct / 20
  };
}

const BUILD_DEFS = {
  road: {
    id: 'road',
    cat: 'town',
    name: 'Träväg',
    get shortDesc() { return `Folk går fortare på väg. Byggnader får ligga högst ${BUILD_RANGE} rutor från en väg eller borgen.`; },
    yieldText: 'Mer fart',
    cost: { wood: 1 },
    maxHp: 60,
    popCap: 0
  },
  stoneroad: {
    id: 'stoneroad',
    cat: 'town',
    name: 'Stenväg',
    shortDesc: 'Folk går ännu fortare, och vägen tål mer. Kan också byggas som bro.',
    yieldText: 'Mer fart',
    cost: { stone: 2 },
    maxHp: 80,
    popCap: 0
  },
  house: {
    id: 'house',
    cat: 'town',
    name: 'Stuga',
    get shortDesc() { return `Plats för +${this.popCap} invånare. De betalar skatt, arbetar i byggnaderna och kan bli soldater.`; },
    get yieldText() { return `+${this.popCap} folk`; },
    cost: { wood: 5 },
    maxHp: 100,
    popCap: 5
  },
  farm: {
    id: 'farm',
    cat: 'food',
    name: 'Veteåker',
    shortDesc: 'Skördar vete en gång om året, på hösten. Ger mer på mörk jord, intill väderkvarn och intill vatten.',
    get yieldText() { return `+${goods(PROD.farm.wheat * CONFIG.harvest.wheat.autumn)} vete på hösten`; },
    cost: { wood: 2 },
    maxHp: 70,
    popCap: 0
  },
  mill: {
    id: 'mill',
    cat: 'food',
    name: 'Väderkvarn',
    get shortDesc() { return `Ökar skörden med +${goods(PROD.farm.millBonus)} vete/årstid hos varje åker inom ${CONFIG.millRange} ruta från kvarnen, även snett.`; },
    get yieldText() { return `+${goods(PROD.mill.wheat * CONFIG.harvest.wheat.autumn)} vete på hösten · bonus`; },
    cost: { wood: 5 },
    maxHp: 110,
    popCap: 0
  },
  bakery: {
    id: 'bakery',
    cat: 'food',
    name: 'Bageri',
    shortDesc: 'Bakar bröd av vete. Bröd mättar, och glädjen når bostäder inom räckvidd.',
    get yieldText() { return `-${goods(PROD.bakery.wheat)} vete → +${goods(PROD.bakery.bread)} bröd`; },
    cost: { wood: 5 },
    maxHp: 115,
    popCap: 0,
    auraRange: 4
  },
  bigbakery: {
    id: 'bigbakery',
    cat: 'food',
    name: 'Stort bageri',
    get shortDesc() { return `Två stora ugnar bakar ${BAKERY_SIZE.bigbakery} gånger så mycket bröd som ett vanligt bageri, men behöver också ${BAKERY_SIZE.bigbakery} gånger så mycket vete. Har ${JOBS.bigbakery} arbetare. Tar 2 rutor.`; },
    get yieldText() { return `-${goods(PROD.bakery.wheat * BAKERY_SIZE.bigbakery)} vete → +${goods(PROD.bakery.bread * BAKERY_SIZE.bigbakery)} bröd`; },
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
    name: 'Fiskeläge',
    shortDesc: 'Fiskar vid stranden året om, mest på hösten och minst på vintern. Måste stå intill vatten.',
    get yieldText() { return `+${goods(PROD.fishery.fish * avgHarvest('fish'))} fisk/årstid`; },
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  orchard: {
    id: 'orchard',
    cat: 'food',
    name: 'Äppelgård',
    shortDesc: 'Äppelträd. Skördas en gång om året, på hösten. Tar 2 rutor.',
    get yieldText() { return `+${goods(PROD.orchard.apples * CONFIG.harvest.apples.autumn)} äpplen på hösten`; },
    cost: { wood: 5 },
    maxHp: 80,
    popCap: 0,
    size: [2, 1]
  },
  pasture: {
    id: 'pasture',
    cat: 'food',
    name: 'Fårhage',
    shortDesc: 'Får ger kött på hösten och lite glädje (ullen säljs inte som egen vara). Fåren äter vete året om, och hungriga får ger mindre. Tar 2×2 rutor.',
    get yieldText() { return `-${goods(PROD.pasture.wheat)} vete → +${goods(PROD.pasture.meat * CONFIG.harvest.meat.autumn)} kött på hösten`; },
    cost: { wood: 10 },
    maxHp: 85,
    popCap: 0,
    size: [2, 2]
  },
  cowpasture: {
    id: 'cowpasture',
    cat: 'food',
    name: 'Kohage',
    shortDesc: 'Korna ger hudar till garveriet året om och kött på hösten. De äter mer vete än fåren, och hungriga kor ger ingenting. Tar 2×2 rutor.',
    get yieldText() { return `-${goods(PROD.cowpasture.wheat)} vete → +${goods(PROD.cowpasture.hides)} hudar · kött på hösten`; },
    cost: { gold: 5, wood: 15 },
    maxHp: 90,
    popCap: 0,
    size: [2, 2]
  },
  well: {
    id: 'well',
    cat: 'society',
    name: 'Brunn',
    shortDesc: 'Rent vatten. Bostäder inom räckvidd får bättre hälsa, åkrar mer vete.',
    yieldText: 'Hälsa · mer vete',
    auraRange: 3.2,
    cost: { wood: 3, stone: 5 },
    maxHp: 100,
    popCap: 0
  },
  // === KRONA-MAT END: BUILD_DEFS ===
  townhouse: {
    id: 'townhouse',
    cat: 'town',
    name: 'Korsvirkeshus',
    get shortDesc() { return `Två våningar. Plats för +${this.popCap} invånare. Tar 2 rutor.`; },
    get yieldText() { return `+${this.popCap} folk`; },
    cost: { gold: 30, wood: 15, stone: 5 },
    maxHp: 180,
    popCap: 14,
    size: [2, 1]
  },
  manor: {
    id: 'manor',
    cat: 'town',
    name: 'Köpmansgård',
    get shortDesc() { return `Plats för +${this.popCap} invånare, extra skatt, och glädje till bostäder inom räckvidd. Tar 2×2 rutor.`; },
    get yieldText() { return `+${this.popCap} folk`; },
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
    name: 'Skogshuggare',
    get shortDesc() { return `Fäller och planterar skog inom ${CONFIG.lumberRange} rutor. Kan ställas om till att bara fälla.`; },
    get yieldText() { return `+${goods(PROD.lumber.wood)} trä/årstid`; },
    cost: { wood: 15 },
    maxHp: 95,
    popCap: 0
  },
  quarry: {
    id: 'quarry',
    cat: 'industry',
    name: 'Stenbrott',
    shortDesc: 'Bryter sten. Måste stå intill berg.',
    get yieldText() { return `+${goods(PROD.quarry.stone)} sten/årstid`; },
    cost: { wood: 15 },
    maxHp: 130,
    popCap: 0
  },
  warehouse: {
    id: 'warehouse',
    cat: 'storage',
    name: 'Materiallager',
    shortDesc: 'Plats för mer trä och sten. Två bärare hämtar varor hos producenterna. Är lagret fullt blir varorna liggande där de görs.',
    get yieldText() { return `+${STORE_CAP.warehouse.wood} plats`; },
    cost: { wood: 10 },
    maxHp: 110,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_WAREHOUSE ===
  bigwarehouse: {
    id: 'bigwarehouse',
    cat: 'storage',
    name: 'Stort materiallager',
    shortDesc: 'Plats för mycket mer trä, sten och smide. Fyra bärare hämtar varor hos producenterna. Tar 2×2 rutor.',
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
    name: 'Matlager',
    shortDesc: 'Plats för mer vete och bröd, så att maten räcker över vintern. Två bärare hämtar varor hos producenterna.',
    get yieldText() { return `+${STORE_CAP.granary.wheat} plats`; },
    cost: { wood: 10, stone: 2 },
    maxHp: 100,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_FOOD ===
  biggranary: {
    id: 'biggranary',
    cat: 'storage',
    name: 'Stort matlager',
    shortDesc: 'Magasin för mycket vete, bröd och öl, så att maten räcker länge. Färsk fisk, frukt och kött surnar där. Fyra bärare hämtar varor hos producenterna. Tar 2×2 rutor.',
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
    shortDesc: 'Två personer flyttar varor mellan lager, marknader och hamn. Till fots först, sedan med släpkärra och till sist med häst och vagn. Tar 2×1 rutor.',
    get yieldText() { return `${GEAR[0].load}–${GEAR[2].load} varor/tur`; },
    cost: { gold: 5, wood: 15, stone: 5 },
    maxHp: 120,
    popCap: 0,
    size: [2, 1]
  },
  stable: {
    id: 'stable',
    cat: 'storage',
    name: 'Stall',
    get shortDesc() { return `Börjar med två hästar och föder upp fler åt Teamstern. Hästarna äter vete och äpplen. Tar 2×2 rutor.`; },
    get yieldText() { return `${HERD_CAP.stable} hästar`; },
    cost: { gold: 20, wood: 20, stone: 5 },
    maxHp: 140,
    popCap: 0,
    size: [2, 2]
  },
  smokehouse: {
    id: 'smokehouse',
    cat: 'food',
    name: 'Rökbod',
    shortDesc: 'Röker fisk och kött och bevarar äpplen. Det som ligger här surnar inte.',
    get yieldText() { return `Bevarar ${STORE_CAP.smokehouse.fish}`; },
    cost: { wood: 5, stone: 2 },
    maxHp: 90,
    popCap: 0
  },
  saltcellar: {
    id: 'saltcellar',
    cat: 'storage',
    name: 'Saltkällare',
    shortDesc: 'Salt, rök och sval källare. Bevarar mycket fisk, frukt och kött utan att det surnar. Tar 2×2 rutor.',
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
    name: 'Skattkammare',
    shortDesc: 'Här samlas skatten in och förvaras. Utan den får du inget i skatt. Tar 2×2 rutor.',
    yieldText: 'Skatt',
    cost: { wood: 10, stone: 5 },
    maxHp: 160,
    popCap: 0,
    size: [2, 2]
  },
  lodge: {
    id: 'lodge',
    cat: 'industry',
    name: 'Bygghytta',
    shortDesc: 'Yrkesbyggare som går fortare, bär dubbelt och bygger tre gånger så fort. Utan den bygger vanliga invånare.',
    yieldText: 'Snabbare byggen',
    cost: { wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0
  },
  // === KRONA-JARN START: BUILD_DEFS ===
  tannery: {
    id: 'tannery',
    cat: 'industry',
    name: 'Garveri',
    get shortDesc() { return `Gör läder av hudar och lite trä. Läder blir skor åt invånarna, rustning och skor åt nya soldater och seldon åt Teamsterns hästar. Garveriet luktar: bostäder inom ${BUILD_DEFS.tannery.auraRange} rutor blir mindre glada. Tar 2×1 rutor.`; },
    get yieldText() { return `-${goods(PROD.tannery.hides)} hudar → +${goods(PROD.tannery.leather)} läder`; },
    cost: { gold: 5, wood: 15, stone: 5 },
    maxHp: 120,
    popCap: 0,
    size: [2, 1],
    auraRange: 3
  },
  charcoal: {
    id: 'charcoal',
    cat: 'industry',
    name: 'Kolmila',
    shortDesc: 'Bränner trä till träkol. Står still utan trä.',
    get yieldText() { return `+${goods(PROD.charcoal.charcoal)} träkol/årstid`; },
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  ironmine: {
    id: 'ironmine',
    cat: 'industry',
    name: 'Järngruva',
    shortDesc: 'Bryter järn. Måste stå intill ett järnberg.',
    get yieldText() { return `+${goods(PROD.ironmine.iron)} järn/årstid`; },
    cost: { wood: 5, stone: 5 },
    maxHp: 130,
    popCap: 0
  },
  smithy: {
    id: 'smithy',
    cat: 'industry',
    name: 'Smedja',
    shortDesc: 'Järn och träkol blir verktyg, vapen eller rustning. Välj i rutan.',
    yieldText: 'Järn + träkol → smide',
    cost: { wood: 10, stone: 10 },
    maxHp: 140,
    popCap: 0
  },
  // === KRONA-JARN END: BUILD_DEFS ===
  tavern: {
    id: 'tavern',
    cat: 'society',
    name: 'Värdshus',
    shortDesc: 'Ger guld och höjer glädjen i bostäder inom räckvidd.',
    get yieldText() { return `+${goods(PROD.tavern.gold)} guld · glädje`; },
    cost: { gold: 30, wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0,
    auraRange: 5
  },
  // === KRONA-STAD START: BUILD_DEFS ===
  brewery: {
    id: 'brewery',
    cat: 'food',
    name: 'Bryggeri',
    shortDesc: 'Brygger öl av vete. Öl höjer glädjen men mättar inte.',
    get yieldText() { return `-${goods(PROD.brewery.wheat)} vete → +${goods(PROD.brewery.beer)} öl`; },
    cost: { wood: 10, stone: 5 },
    maxHp: 120,
    popCap: 0
  },
  church: {
    id: 'church',
    cat: 'society',
    name: 'Kyrka',
    shortDesc: 'Höjer glädjen mer än värdshuset, i bostäder inom räckvidd. Ger inget guld. Tar 2 rutor.',
    yieldText: 'glädje',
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
    name: 'Katedral',
    shortDesc: 'Stor gotisk kyrka. Höjer glädjen mer än två kyrkor, i bostäder inom räckvidd. Ger inget guld. Tar 2×3 rutor.',
    yieldText: 'mycket glädje',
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
    name: 'Sjukstuga',
    get shortDesc() { return `Höjer hälsan i hela riket. Varje sjukstuga räcker till ${PROD.infirmary.people} invånare. Tar 2 rutor.`; },
    yieldText: 'hälsa',
    cost: { gold: 35, wood: 10, stone: 10 },
    maxHp: 150,
    popCap: 0,
    size: [2, 1]
  },
  firehouse: {
    id: 'firehouse',
    cat: 'society',
    name: 'Brandkår',
    get shortDesc() { return `Brandmännen rycker ut med brandsprutan inom ${FIRE.brigadeRange} rutor och släcker mycket bättre än invånarna med sina hinkar. Färre bränder startar inom ${FIRE.guardRange} rutor. Tar 2 rutor.`; },
    yieldText: 'släcker bränder',
    cost: { gold: 30, wood: 15, stone: 10 },
    maxHp: 180,
    popCap: 0,
    size: [2, 1],
    auraRange: 8
  },
  bathhouse: {
    id: 'bathhouse',
    cat: 'society',
    name: 'Badhus',
    shortDesc: 'Varma bad höjer glädjen i bostäder inom räckvidd, mer än värdshuset men mindre än kyrkan. Ger inget guld. Tar 2 rutor.',
    yieldText: 'glädje',
    cost: { gold: 20, wood: 15, stone: 10 },
    maxHp: 150,
    popCap: 0,
    size: [2, 1],
    auraRange: 5
  },
  harbor: {
    id: 'harbor',
    cat: 'society',
    name: 'Hamn',
    get shortDesc() { return `Köp och sälj varor. Hamnen har ett eget lager för ${HARBOR_CAP} varor, och bara det som lastats dit kan säljas. Måste stå intill vatten. Tar 2 rutor.`; },
    yieldText: 'handel',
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
    name: 'Marknad',
    shortDesc: 'Marknadsfolket hämtar mat, öl och bränsle från lager och producenter. Hushållen i närheten får kortare väg och fullare skafferi. Gratis för folket.',
    yieldText: 'varor · fest',
    cost: { wood: 10, stone: 5 },
    maxHp: 125,
    popCap: 0
  },
  // === KRONA-STAD END: BUILD_DEFS_MARKET ===
  bigmarket: {
    id: 'bigmarket',
    cat: 'society',
    name: 'Stor marknad',
    get shortDesc() { return `Sju stånd med mat, öl och bränsle, gratis för hushållen. Rymmer ${MARKET_SIZE.bigmarket} gånger så mycket som en vanlig marknad och har ${JOBS.bigmarket} arbetare. Tar 2×2 rutor.`; },
    yieldText: 'varor · fest',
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
    shortDesc: 'Gröna gångar, träd och bänkar. Ger lite glädje åt bostäder inom räckvidd. Tar 1 ruta.',
    yieldText: 'glädje',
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
    name: 'Torg',
    shortDesc: 'Öppen stenlagd plats där lediga invånare träffas. Höjer glädjen i bostäder inom räckvidd, dubbelt så mycket som en park. Tar 2×2 rutor.',
    yieldText: 'glädje',
    cost: { gold: 15, stone: 20 },
    maxHp: 160,
    popCap: 0,
    size: [2, 2],
    auraRange: 6
  },
  rider: {
    id: 'rider',
    cat: 'society',
    name: 'Ryttarkungen',
    shortDesc: 'Bronsstaty av kungen till häst. Höjer glädjen i bostäder inom räckvidd. Tar 1 ruta.',
    yieldText: 'glädje',
    cost: { gold: 35, stone: 10 },
    maxHp: 120,
    popCap: 0,
    auraRange: 5
  },
  guardian: {
    id: 'guardian',
    cat: 'society',
    name: 'Väktaren',
    shortDesc: 'Stenstaty av en riddare på vakt. Höjer glädjen i bostäder inom räckvidd. Tar 1 ruta.',
    yieldText: 'glädje',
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
    name: 'Trämur',
    shortDesc: 'Palissad av spetsade stockar. Billig och snabb, men svag. Kan byggas om till stenmur.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { wood: 2 },
    maxHp: 140,
    popCap: 0
  },
  // === NYA-BYGGNADER END: BUILD_DEFS_WALL ===
  wall: {
    id: 'wall',
    cat: 'defense',
    name: 'Försvarsmur',
    shortDesc: 'Stenmur som kopplar ihop med grannmurar och stoppar fiender. Byggs även om från trämur.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { stone: 4 },
    maxHp: 540,
    popCap: 0
  },
  gate: {
    id: 'gate',
    cat: 'defense',
    name: 'Stadsport',
    shortDesc: 'Vägen går rakt igenom muren. Gallret fälls när sjörövare har landstigit, men ditt folk släpps alltid igenom. Kan byggas på en väg eller mur.',
    get yieldText() { return `${this.maxHp} HP skydd`; },
    cost: { gold: 5, wood: 5, stone: 10 },
    maxHp: 420,
    popCap: 0
  },
  moat: {
    id: 'moat',
    cat: 'defense',
    name: 'Vallgrav',
    shortDesc: 'Grävs på gräs och blir grunt vatten. Den som vadar över går mycket långsammare. Lägg en väg över för att bygga en bro.',
    get yieldText() { return `${CONFIG.wadeSlow} gånger långsammare`; },
    cost: { gold: 2 },
    maxHp: 60,
    popCap: 0
  },
  tower: {
    id: 'tower',
    cat: 'defense',
    name: 'Vakttorn',
    shortDesc: 'Skjuter pilar mot anfallande fiender inom räckhåll.',
    yieldText: 'Skjuter fiender',
    cost: { gold: 5, wood: 5, stone: 10 },
    maxHp: 280,
    popCap: 0
  },
  barracks: {
    id: 'barracks',
    cat: 'defense',
    name: 'Kasern',
    shortDesc: 'Här värvar och tränar du soldater. Tar 2×2 rutor.',
    yieldText: 'Soldater',
    cost: { gold: 15, wood: 10, stone: 5 },
    maxHp: 150,
    popCap: 0,
    size: [2, 2]
  },
  castle: {
    id: 'castle',
    cat: 'defense',
    name: 'Kungaborg',
    shortDesc: 'Rikets hjärta. Tar 2×2 rutor.',
    yieldText: 'Folk · pilar',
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
