/* ============================================================================
   KONTROLLPANEL (CONFIG & BUILD_DEFS) - ENKEL ATT JUSTERA FÖR BALANS
   ============================================================================ */
const CONFIG = {
  gridSize: 112,
  newMapSize: 112,
  forestWood: 4,
  lumberRange: 6,
  lumberForestCap: 0.5,
  lumberPlantWork: 16,
  lumberDigWork: 4,
  lumberClearMult: 1.5,
  mountainCost: 25,
  saveKey: 'krona_och_borg_iso_v7',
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
  strikeSeconds: 2,    // tid mellan två hugg eller skott
  // === BALANS START: CONFIG ===
  // Rattarna för hur svårt spelet är. Glädje och hälsa dras varje dag mot ett mål som räknas ut av
  // maten, tjänsterna och folkmängden (base + scale × summan av effekterna), i stället för att bara växa.
  balance: {
    happyBase: 54, happyScale: 8, happyRate: 0.1,
    healthBase: 52, healthScale: 8, healthRate: 0.1,
    infirmaryMax: 2.5,    // hälsobidrag när sjukstugorna räcker till alla invånare. Mindre täckning ger proportionellt mindre.
    wellHealth: 1.2,      // hälsobidrag till bostäder inom räckvidd av en brunn (per nivå)
    winterCold: 0.2,      // hälsoavdrag på vintern
    heatPerPop: 0.2,      // ved per invånare och dag på vintern (före OUTPUT). Utan ved fryser folk.
    // Boende med egen glädje och hälsa
    baseJoy: { house: 50, townhouse: 62, manor: 74, castle: 60 }, // grundglädje per hustyp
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
    baseSize: 3,         // antal vikingar i en räd mot en nästan tom by
    maxSize: 20,         // tak för antalet, så spelet klarar av dem
    maxPower: 10,        // tak för styrkan (nivå 10 = 174 hälsa och 37 skada per viking)
    fullPop: 3000        // vid så här många invånare nås båda taken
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
    shortDesc: 'Folk går fortare på väg. Byggnader får ligga högst 12 rutor från en väg eller borgen.',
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
    shortDesc: 'Plats för +5 invånare. De betalar skatt, arbetar i byggnaderna och kan bli soldater.',
    yieldText: '+4 folk',
    cost: { wood: 5 },
    maxHp: 100,
    popCap: 5
  },
  farm: {
    id: 'farm',
    cat: 'food',
    name: 'Veteåker',
    shortDesc: 'Skördar vete en gång om året, på hösten. Ger mer på mörk jord, intill väderkvarn och intill vatten.',
    yieldText: '+17 vete på hösten',
    cost: { wood: 2 },
    maxHp: 70,
    popCap: 0
  },
  mill: {
    id: 'mill',
    cat: 'food',
    name: 'Väderkvarn',
    shortDesc: 'Ökar skörden hos intilliggande åkrar.',
    yieldText: '+8 vete på hösten · bonus',
    cost: { wood: 5 },
    maxHp: 110,
    popCap: 0
  },
  bakery: {
    id: 'bakery',
    cat: 'food',
    name: 'Bageri',
    shortDesc: 'Bakar bröd av vete. Bröd mättar, och glädjen når bostäder inom räckvidd.',
    yieldText: '-28 vete → +42 bröd',
    cost: { wood: 5 },
    maxHp: 115,
    popCap: 0,
    auraRange: 4
  },
  // === KRONA-MAT START: BUILD_DEFS ===
  fishery: {
    id: 'fishery',
    cat: 'food',
    name: 'Fiskeläge',
    shortDesc: 'Fiskar vid stranden året om, mest på hösten och minst på vintern. Måste stå intill vatten.',
    yieldText: '+6 fisk/årstid',
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  orchard: {
    id: 'orchard',
    cat: 'food',
    name: 'Äppelgård',
    shortDesc: 'Äppelträd. Skördas en gång om året, på hösten. Tar 2 rutor.',
    yieldText: '+25 äpplen på hösten',
    cost: { wood: 5 },
    maxHp: 80,
    popCap: 0,
    size: [2, 1]
  },
  pasture: {
    id: 'pasture',
    cat: 'food',
    name: 'Fårhage',
    shortDesc: 'Får ger kött på hösten och lite glädje (ullen säljs inte som egen vara). Tar 2×2 rutor.',
    yieldText: '+14 kött på hösten',
    cost: { wood: 10 },
    maxHp: 85,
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
    shortDesc: 'Två våningar. Plats för +14 invånare. Tar 2 rutor.',
    yieldText: '+10 folk',
    cost: { gold: 30, wood: 15, stone: 5 },
    maxHp: 180,
    popCap: 14,
    size: [2, 1]
  },
  manor: {
    id: 'manor',
    cat: 'town',
    name: 'Köpmansgård',
    shortDesc: 'Plats för +32 invånare, extra skatt, och glädje till bostäder inom räckvidd. Tar 2×2 rutor.',
    yieldText: '+22 folk',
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
    name: 'Sågverk',
    shortDesc: 'Fäller och planterar skog inom 6 rutor. Kan ställas om till att bara fälla.',
    yieldText: '+14 trä/årstid',
    cost: { wood: 15 },
    maxHp: 95,
    popCap: 0
  },
  quarry: {
    id: 'quarry',
    cat: 'industry',
    name: 'Stenbrott',
    shortDesc: 'Bryter sten. Måste stå intill berg.',
    yieldText: '+8 sten/årstid',
    cost: { wood: 15 },
    maxHp: 130,
    popCap: 0
  },
  warehouse: {
    id: 'warehouse',
    cat: 'storage',
    name: 'Materiallager',
    shortDesc: 'Plats för mer trä och sten. Är lagret fullt går det nya förlorat.',
    yieldText: '+60 plats',
    cost: { wood: 10 },
    maxHp: 110,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_WAREHOUSE ===
  bigwarehouse: {
    id: 'bigwarehouse',
    cat: 'storage',
    name: 'Stort materiallager',
    shortDesc: 'Plats för mycket mer trä, sten och smide. Är lagret fullt går det nya förlorat. Tar 2×2 rutor.',
    yieldText: '+160 plats',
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
    shortDesc: 'Plats för mer vete och bröd, så att maten räcker över vintern.',
    yieldText: '+60 plats',
    cost: { wood: 10, stone: 2 },
    maxHp: 100,
    popCap: 0
  },
  // === NYA-BYGGNADER START: BUILD_DEFS_FOOD ===
  biggranary: {
    id: 'biggranary',
    cat: 'storage',
    name: 'Stort matlager',
    shortDesc: 'Magasin för mycket vete, bröd och öl, så att maten räcker länge. Färsk fisk, frukt och kött surnar där. Tar 2×2 rutor.',
    yieldText: '+160 plats',
    cost: { wood: 20, stone: 5 },
    maxHp: 190,
    popCap: 0,
    size: [2, 2]
  },
  smokehouse: {
    id: 'smokehouse',
    cat: 'food',
    name: 'Rökbod',
    shortDesc: 'Röker fisk och kött och bevarar äpplen. Det som ligger här surnar inte.',
    yieldText: 'Bevarar 30',
    cost: { wood: 5, stone: 2 },
    maxHp: 90,
    popCap: 0
  },
  saltcellar: {
    id: 'saltcellar',
    cat: 'storage',
    name: 'Saltkällare',
    shortDesc: 'Salt, rök och sval källare. Bevarar mycket fisk, frukt och kött utan att det surnar. Tar 2×2 rutor.',
    yieldText: 'Bevarar 100',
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
  charcoal: {
    id: 'charcoal',
    cat: 'industry',
    name: 'Kolmila',
    shortDesc: 'Bränner trä till träkol. Står still utan trä.',
    yieldText: '+8 träkol/årstid',
    cost: { wood: 5 },
    maxHp: 90,
    popCap: 0
  },
  ironmine: {
    id: 'ironmine',
    cat: 'industry',
    name: 'Järngruva',
    shortDesc: 'Bryter järn. Måste stå intill ett järnberg.',
    yieldText: '+6 järn/årstid',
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
    yieldText: '+14 guld · glädje',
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
    yieldText: '-14 vete → +11 öl',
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
    shortDesc: 'Höjer hälsan i hela riket. Varje sjukstuga räcker till 26 invånare. Tar 2 rutor.',
    yieldText: 'hälsa',
    cost: { gold: 35, wood: 10, stone: 10 },
    maxHp: 150,
    popCap: 0,
    size: [2, 1]
  },
  harbor: {
    id: 'harbor',
    cat: 'society',
    name: 'Hamn',
    shortDesc: 'Köp och sälj varor. Måste stå intill vatten. Ger inget guld per årstid. Tar 2 rutor.',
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
    shortDesc: 'Torgfest som höjer glädjen i bostäder inom räckvidd. Ger inget guld.',
    yieldText: 'glädje · fest',
    cost: { wood: 10, stone: 5 },
    maxHp: 125,
    popCap: 0,
    auraRange: 5
  },
  // === KRONA-STAD END: BUILD_DEFS_MARKET ===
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
  // === NYA-BYGGNADER START: BUILD_DEFS_WALL ===
  woodwall: {
    id: 'woodwall',
    cat: 'defense',
    name: 'Trämur',
    shortDesc: 'Palissad av spetsade stockar. Billig och snabb, men svag. Kan byggas om till stenmur.',
    yieldText: '140 HP skydd',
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
    yieldText: '360 HP skydd',
    cost: { stone: 4 },
    maxHp: 360,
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
const HAPPY_AURA = { church: 2.2, tavern: 1.2, market: 0.9, bakery: 0.4, manor: 0.4, cathedral: 5.5, park: 0.6 };
const HOME_TYPES = { house: 1, townhouse: 1, manor: 1, castle: 1 };

// === BALANS START: UPKEEP_COSTS ===
// Underhåll i guld per dag (före OUTPUT) för byggnader som har folk i tjänst. Torn och soldater har egna poster.
const UPKEEP = { church: 2, cathedral: 5, infirmary: 3, barracks: 3, harbor: 2, market: 2, treasury: 1, lodge: 2,
  smithy: 2, brewery: 1, park: 1, saltcellar: 1 };
// === BALANS END: UPKEEP_COSTS ===

// Trämur och stenmur är två slags mur: de kopplar ihop sig och stoppar fiender på samma sätt
const isWallType = type => type === 'wall' || type === 'woodwall';

/* ============================================================================
   EGENDESIGNADE VEKTORIKONER (SVG)
   ============================================================================ */
function svgIcon(name, size = 20) {
  const s = size;
  const map = {
    gold: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#b45309" stroke-width="2"/><path d="M12 6.5v11M9.5 9.5c0-1.1 1.1-2 2.5-2s2.5.9 2.5 2-1.1 1.8-2.5 2-2.5.9-2.5 2 1.1 2 2.5 2 2.5-.9 2.5-2" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    sword: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M20 3l-1 5-9 9-3-3 9-9 4-2Z" fill="#e2e8f0" stroke="#1e293b" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 13l7 7M7 17l-3 3" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    archer: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 3c9 2 11 16 0 18" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/><path d="M7 3v18" stroke="#475569" stroke-width="1"/><path d="M3 12h16M16 9l4 3-4 3" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    happy: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#78350f" stroke-width="1.8"/><circle cx="9" cy="10" r="1.4" fill="#2a2015"/><circle cx="15" cy="10" r="1.4" fill="#2a2015"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4" stroke="#2a2015" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    wheat: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 22V7" stroke="#a16207" stroke-width="2" stroke-linecap="round"/><g fill="#eab308" stroke="#854d0e" stroke-width="1"><ellipse cx="12" cy="4.5" rx="2.3" ry="3.4"/><ellipse cx="8" cy="9" rx="2.2" ry="3.6" transform="rotate(-38 8 9)"/><ellipse cx="16" cy="9" rx="2.2" ry="3.6" transform="rotate(38 16 9)"/><ellipse cx="8" cy="14.5" rx="2.2" ry="3.6" transform="rotate(-38 8 14.5)"/><ellipse cx="16" cy="14.5" rx="2.2" ry="3.6" transform="rotate(38 16 14.5)"/></g></svg>`,
    bread: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 14c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V14Z" fill="#d97706" stroke="#78350f" stroke-width="1.8"/><path d="M9 8.2v4.3M15 8.2v4.3" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    mats: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="13" width="11" height="6" rx="2" fill="#b45309" stroke="#78350f" stroke-width="1.6"/><polygon points="11,13 16,5 21,13 19,19 13,19" fill="#94a3b8" stroke="#475569" stroke-width="1.6"/></svg>`,
    wood: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="8" width="18" height="8" rx="4" fill="#b45309" stroke="#78350f" stroke-width="1.8"/><circle cx="17" cy="12" r="2.2" fill="#fde68a"/></svg>`,
    stone: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="5,18 3.5,11 9,5 17,6 20.5,12 18,18" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/><path d="M9 5l1 7-5 1M17 6l-2 6 5.5 0" stroke="#e2e8f0" stroke-width="1.2"/></svg>`,
    pop: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8.5" r="3.2" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><path d="M3.5 18.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><circle cx="16.5" cy="9.5" r="2.4" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.4"/><path d="M14.5 18.5c.3-2.1 1.9-3.6 3.8-3.6 1.8 0 3.1 1.4 3.2 3.6" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.4"/></svg>`,
    season: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#1e293b" stroke="#93c5fd" stroke-width="1.8"/><path d="M12 7v5l3.5 2" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/></svg>`,
    build: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.8"/><path d="M12.5 6.5l5 5" stroke="#78350f" stroke-width="1.8"/></svg>`,
    next: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 5l9 7-9 7V5Z" fill="#f8fafc"/><path d="M15 6h4v12h-4z" fill="#93c5fd"/></svg>`,
    crown: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 18l2-10 5 4 2-6 2 6 5-4 2 10H3Z" fill="#fbbf24" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/><rect x="3" y="18" width="18" height="2.5" rx="1" fill="#f59e0b"/></svg>`,
    check: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#052e16" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    warehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,10 12,4 22,10" fill="#a16207" stroke="#422006" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 10v10M20 10v10" stroke="#422006" stroke-width="2"/><circle cx="9" cy="17" r="3" fill="#d6a35c" stroke="#422006" stroke-width="1.4"/><rect x="13" y="14" width="6" height="6" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/></svg>`,
    granary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="3,10 12,3 21,10" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="5" y="10" width="14" height="7" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><path d="M7 17v4M12 17v4M17 17v4" stroke="#475569" stroke-width="2.2"/></svg>`,
    barracks: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 3l14 14M19 3L5 17" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/><path d="M3.5 15.500l5 5M20.500 15.500l-5 5" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    townhouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1,11 7,5 17,5 23,11" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="11" width="18" height="9" fill="#fef3c7" stroke="#422006" stroke-width="1.6"/><path d="M9 11v9M15 11v9M3 15.5h18" stroke="#422006" stroke-width="1.3"/></svg>`,
    manor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,9 7,3 12,9" fill="#475569" stroke="#1e293b" stroke-width="1.5" stroke-linejoin="round"/><polygon points="9,12 15.500,5 22,12" fill="#475569" stroke="#1e293b" stroke-width="1.5" stroke-linejoin="round"/><rect x="3" y="9" width="8" height="11" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.5"/><rect x="11" y="12" width="10" height="8" fill="#fde68a" stroke="#1e293b" stroke-width="1.5"/><path d="M14.500 20v-3.500h3V20" fill="#78350f"/></svg>`,
    treasury: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="9" width="18" height="11" rx="1.5" fill="#92400e" stroke="#422006" stroke-width="1.7"/><path d="M3 10c0-4 3-6 9-6s9 2 9 6" fill="#b45309" stroke="#422006" stroke-width="1.7"/><path d="M3 11.500h18" stroke="#422006" stroke-width="1.5"/><circle cx="12" cy="14.500" r="3" fill="#fbbf24" stroke="#78350f" stroke-width="1.4"/></svg>`,
    lodge: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M13 9.500 4.500 19.500" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/><path d="M10.500 5.500 14 3l7 7-2.500 3.500-3-1.500-3.500-3.500z" fill="#94a3b8" stroke="#334155" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
    // === KRONA-JARN START: SVG ===
    charcoal: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="17" rx="8" ry="3.2" fill="#3f2a1d" stroke="#1c1008" stroke-width="1.6"/><path d="M5 16c1-6 4-10 7-10s6 4 7 10" fill="#5a3a28" stroke="#1c1008" stroke-width="1.6"/><path d="M10 7c.4-2 1.2-3.5 2-3.5s1.6 1.5 2 3.5" fill="#6b4428" stroke="#1c1008" stroke-width="1.4"/><path d="M11 4.2c.2-1.4.8-2.2 1-2.2s.8.8 1 2.2" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    ironmine: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,20 7,8 12,14 16,7 22,20" fill="#9a4a3a" stroke="#4a1c14" stroke-width="1.8"/><path d="M8 20v-6h8v6" fill="#1e1410" stroke="#4a1c14" stroke-width="1.6"/><path d="M14 5l5 4" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    smithy: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 19V10l8-5 8 5v9H4Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.7"/><path d="M4 10l8 5 8-5" stroke="#334155" stroke-width="1.5"/><rect x="9" y="13" width="6" height="6" fill="#7c2d12" stroke="#431407" stroke-width="1.4"/><path d="M12 11v2" stroke="#f97316" stroke-width="2" stroke-linecap="round"/></svg>`,
    iron: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="8" width="16" height="8" rx="1.5" fill="#b45309" stroke="#7c2d12" stroke-width="1.8"/><path d="M7 8v8M12 8v8M17 8v8" stroke="#fed7aa" stroke-width="1.4"/></svg>`,
    tools: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 4l2 2-6 6-2-2 6-6Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.5"/><path d="M14 8l8 8-3 3-8-8" fill="#b45309" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    weapons: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M20 3l-1 5-9 9-3-3 9-9 4-2Z" fill="#e2e8f0" stroke="#1e293b" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 13l7 7" stroke="#b45309" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    armor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.7"/><path d="M12 7v10M8 11h8" stroke="#e2e8f0" stroke-width="1.5"/></svg>`,
    // === KRONA-JARN END: SVG ===
    road: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#b45309" stroke="#78350f" stroke-width="1.8"/><path d="M12 6v4M12 14v4" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    stoneroad: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#94a3b8" stroke="#1e293b" stroke-width="1.8"/><path d="M12 6v4M12 14v4" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    house: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="3,12 12,4 21,12" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/><rect x="6" y="12" width="12" height="8" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><rect x="10.2" y="15" width="3.6" height="5" fill="#92400e"/></svg>`,
    farm: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" fill="#65a30d" stroke="#365314" stroke-width="1.8"/><path d="M3 10h18M3 15h18M8 5v14M16 5v14" stroke="#bef264" stroke-width="1.4"/></svg>`,
    mill: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="7,20 9.5,10 14.5,10 17,20" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/><path d="M6 5l12 12M18 5L6 17" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="11" r="2" fill="#334155"/></svg>`,
    bakery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 19v-7a8 8 0 0 1 16 0v7H4Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.8"/><path d="M9 19v-4a3 3 0 0 1 6 0v4" fill="#fef3c7"/></svg>`,
    // === KRONA-MAT START: SVG ===
    fishery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 12c4-5 8-5 12 0-4 5-8 5-12 0Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.7"/><path d="M16 12l5-3v6l-5-3Z" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="1.5"/><circle cx="8" cy="12" r="1.2" fill="#0c4a6e"/></svg>`,
    orchard: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 21V11" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="9" r="6.2" fill="#4d7c0f" stroke="#365314" stroke-width="1.6"/><circle cx="9.2" cy="8.2" r="1.5" fill="#dc2626"/><circle cx="14" cy="10" r="1.4" fill="#ef4444"/><circle cx="12.5" cy="6.5" r="1.2" fill="#f87171"/></svg>`,
    pasture: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="14" rx="6.5" ry="4.2" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/><circle cx="17.2" cy="12.2" r="2.4" fill="#e2e8f0" stroke="#334155" stroke-width="1.4"/><path d="M7 18v2.5M11 18.5V21M13.5 18.5V21M17 17.5v2.5" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    well: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="18" rx="7" ry="3.2" fill="#94a3b8" stroke="#1e293b" stroke-width="1.6"/><path d="M6 18V11h12v7" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.6"/><path d="M5 11h14" stroke="#1e293b" stroke-width="1.8"/><path d="M7 7h10l-2 4H9L7 7Z" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/><path d="M12 7V4.5" stroke="#78350f" stroke-width="1.8"/></svg>`,
    fish: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 12c5-6 10-6 14 0-4 6-9 6-14 0Z" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.7"/><path d="M17 12l5-4v8l-5-4Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="1.5"/><circle cx="8" cy="11.2" r="1.15" fill="#0c4a6e"/></svg>`,
    apples: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 21c-5.2-1.2-7-6-6.2-10.2C6.6 7 10 6.2 12 8c2-1.8 5.4-1 6.2 2.8C19 15 16.8 19.8 12 21Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.7"/><path d="M12 8c0-3 2-5 4.5-5" stroke="#365314" stroke-width="1.8" stroke-linecap="round"/><path d="M12 8c1.2-2 3.2-2.6 4.2-1.4" fill="#4d7c0f"/></svg>`,
    meat: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 14c0-5 4-9 9-9 4 0 7 2.2 8 6-3 1-5 3-6 6-4 0-8-1.2-11-3Z" fill="#fca5a5" stroke="#9f1239" stroke-width="1.7"/><path d="M13 5.2c2 .2 4 1.4 5 3.4" stroke="#fecdd3" stroke-width="1.5" stroke-linecap="round"/><circle cx="8.5" cy="12.5" r="1.1" fill="#9f1239"/></svg>`,
    health: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 20s-7.5-4.6-9.2-9.2C1.4 7.4 3.6 4 7.2 4 9.2 4 10.7 5 12 6.6 13.3 5 14.8 4 16.8 4c3.6 0 5.8 3.4 4.4 6.8C19.5 15.4 12 20 12 20Z" fill="#e11d48" stroke="#9f1239" stroke-width="1.7"/></svg>`,
    // === KRONA-MAT END: SVG ===
    lumber: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="12,3 5,13 19,13" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/><rect x="10.2" y="13" width="3.6" height="7" fill="#92400e"/><path d="M16 17l4 3" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/></svg>`,
    quarry: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,19 8,7 13,13 17,8 22,19" fill="#64748b" stroke="#1e293b" stroke-width="1.8"/><path d="M15 4l5 5" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    tavern: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 6h10v11a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V6Z" fill="#d97706" stroke="#78350f" stroke-width="1.8"/><path d="M17 9h2.5a2 2 0 0 1 0 4H17" stroke="#d97706" stroke-width="2"/><path d="M7 9.5h10" stroke="#fef08a" stroke-width="2"/></svg>`,
    market: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 10l2-5h14l2 5H3Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/><rect x="5" y="10" width="14" height="9" fill="#fef3c7" stroke="#78350f" stroke-width="1.6"/><path d="M9 5v5M15 5v5" stroke="#fef3c7" stroke-width="1.6"/></svg>`,
    // === KRONA-STAD START: SVG ===
    brewery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="8" width="16" height="12" rx="1.5" fill="#e8d5a8" stroke="#5a3418" stroke-width="1.7"/><path d="M4 12h16" stroke="#5a3418" stroke-width="1.5"/><path d="M3 8l9-4 9 4" fill="#c4553a" stroke="#7c2d12" stroke-width="1.6"/><ellipse cx="9" cy="16" rx="2.4" ry="3" fill="#b45309" stroke="#78350f" stroke-width="1.4"/><ellipse cx="15" cy="16" rx="2.4" ry="3" fill="#b45309" stroke="#78350f" stroke-width="1.4"/></svg>`,
    church: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 20V10l6-4 6 4v10H3Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.7"/><rect x="15" y="4" width="6" height="16" fill="#94a3b8" stroke="#1e293b" stroke-width="1.6"/><path d="M14 4h8v3h-3V4h-2v3h-3V4Z" fill="#64748b" stroke="#1e293b" stroke-width="1.3"/><path d="M18 2v4M16 4h4" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round"/><path d="M7 20v-4h4v4" fill="#78350f"/></svg>`,
    infirmary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 20V11l9-6 9 6v9H3Z" fill="#fef3c7" stroke="#78350f" stroke-width="1.7"/><path d="M3 11l9-6 9 6" fill="#c4553a" stroke="#7c2d12" stroke-width="1.6"/><path d="M12 13v6M9 16h6" stroke="#a12f25" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    harbor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2 16h20" stroke="#78350f" stroke-width="2.2"/><path d="M4 16V9h8v7" fill="#d6b17a" stroke="#5a3418" stroke-width="1.6"/><path d="M4 9l4-3 4 3" fill="#c4553a" stroke="#7c2d12" stroke-width="1.5"/><path d="M14 8v8M14 8h6l-1.5 4H14" stroke="#475569" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 19c3-2 5 2 8 0s5 2 8 0 4 2 6 0" stroke="#0369a1" stroke-width="1.8" fill="none"/></svg>`,
    beer: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 8h8v10a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V8Z" fill="#d97706" stroke="#78350f" stroke-width="1.7"/><path d="M15 10h2.6a2.2 2.2 0 0 1 0 4.4H15" stroke="#d97706" stroke-width="1.8"/><path d="M8 6.2c.6-1.4 2-2.2 4-2.2s3.4.8 4 2.2" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    // === KRONA-STAD END: SVG ===
    wall: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 20V8h4v3h3V8h2v3h3V8h4v12H4Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    tower: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="7" y="7" width="10" height="13" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.8"/><path d="M6 7V4h3v2h2V4h2v2h2V4h3v3H6Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.5"/><rect x="10.5" y="10" width="3" height="5" rx="1.5" fill="#0f172a"/></svg>`,
    castle: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="9" width="16" height="11" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/><path d="M3 9V5h3v2h3V5h2v2h2V5h3v2h3V5h2v4H3Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/><path d="M10 20v-5a2 2 0 0 1 4 0v5" fill="#78350f"/></svg>`,
    save: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 4h11l3 3v13H5V4Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.8"/><rect x="8" y="4" width="7" height="5" fill="#e0f2fe"/><rect x="8" y="13" width="8" height="5" fill="#0f172a"/></svg>`,
    trash: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" stroke="#fca5a5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    wrench: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17l3 3 4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.4 2.4-2.4-2.4 2.2-2Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.6"/></svg>`,
    sound: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="4,9 9,9 15,4 15,20 9,15 4,15" fill="#f8fafc"/><path d="M18 9a4 4 0 0 1 0 6" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`,
    soundOff: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="4,9 9,9 15,4 15,20 9,15 4,15" fill="#94a3b8"/><path d="M18 9l4 6M22 9l-4 6" stroke="#f87171" stroke-width="2" stroke-linecap="round"/></svg>`,
    flag: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 20V4" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/><path d="M5 5h13l-3 4.5 3 4.5H5V5Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
    pause: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="6" y="5" width="4.5" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1" fill="currentColor"/></svg>`,
    play: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 5.5v13l12-6.5L8 5.5Z" fill="currentColor"/></svg>`,
    rewind: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M11 6v12L2.5 12 11 6Z" fill="currentColor"/><path d="M21 6v12l-8.5-6L21 6Z" fill="currentColor"/></svg>`,
    forward: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 6v12l8.5-6L3 6Z" fill="currentColor"/><path d="M13 6v12l8.5-6L13 6Z" fill="currentColor"/></svg>`,
    skip1: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 6v12l11-6L7 6Z" fill="currentColor"/></svg>`,
    skip2: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 6v12l8.5-6L3 6Z" fill="currentColor"/><path d="M13 6v12l8.5-6L13 6Z" fill="currentColor"/></svg>`,
    skip3: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M1.5 6.5v11L8 12 1.5 6.5Z" fill="currentColor"/><path d="M8.5 6.5v11L15 12 8.5 6.5Z" fill="currentColor"/><path d="M15.5 6.5v11L22 12 15.5 6.5Z" fill="currentColor"/></svg>`,
    plus: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    minus: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    grip: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 6h8M8 12h8M8 18h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    prioUp: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 14l6-7 6 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    prioDown: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 10l6 7 6-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // === NYA-BYGGNADER START: ICONS ===
    smokehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 4c-1.6-1 1.4-2.2 0-3.6" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/><polygon points="3,13 12,5 21,13" fill="#6b5a4a" stroke="#2a1c10" stroke-width="1.7" stroke-linejoin="round"/><rect x="5.500" y="13" width="13" height="7.500" fill="#a8713d" stroke="#2a1c10" stroke-width="1.6"/><path d="M9 14.500v3.200M12 14.500v4M15 14.500v3.200" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/></svg>`,
    saltcellar: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2.500 20v-6c0-4 4-7 9.500-7s9.500 3 9.500 7v6h-19Z" fill="#b9553a" stroke="#431407" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 20v-4a3 3 0 0 1 6 0v4" fill="#1e293b" stroke="#431407" stroke-width="1.4"/><path d="M6 11c.8-1.600 2-2.600 3.500-3M18 11c-.8-1.600-2-2.600-3.500-3" stroke="#fde68a" stroke-width="1.3" stroke-linecap="round"/><rect x="3.500" y="16.500" width="4" height="3.500" fill="#f8fafc" stroke="#334155" stroke-width="1.3"/><path d="M18.500 3c-1 1 .8 1.800 0 3" stroke="#94a3b8" stroke-width="1.500" stroke-linecap="round"/></svg>`,
    bigwarehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1,11 9,5 17,11" fill="#a16207" stroke="#422006" stroke-width="1.6" stroke-linejoin="round"/><path d="M2.500 11v9.500M15.500 11v9.500" stroke="#422006" stroke-width="2"/><circle cx="6" cy="17.500" r="2.400" fill="#d6a35c" stroke="#422006" stroke-width="1.3"/><circle cx="10.800" cy="17.500" r="2.400" fill="#d6a35c" stroke="#422006" stroke-width="1.3"/><rect x="17" y="15" width="5.500" height="5.500" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/><path d="M19 20.500V3h3.500M19 4.500l-4 3M22 3v4" stroke="#7c2d12" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    biggranary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1.500,11 5.500,4 18.500,4 22.500,11" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="11" width="18" height="6.500" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><path d="M5 17.500v3.500M9.500 17.500v3.500M14.500 17.500v3.500M19 17.500v3.500" stroke="#475569" stroke-width="2.200"/><rect x="10" y="12.500" width="4" height="5" fill="#92400e" stroke="#78350f" stroke-width="1"/><path d="M8.500 4V2.500M15.500 4V2.500" stroke="#7c2d12" stroke-width="1.800" stroke-linecap="round"/></svg>`,
    cathedral: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 1.500 15 9v11H9V9l3-7.500Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 20v-6.500H2.500V20H9ZM15 20v-6.500h6.500V20H15Z" fill="#e2e8f0" stroke="#334155" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.700 20v-3.200a1.300 1.300 0 0 1 2.600 0V20" fill="#1e293b"/><circle cx="12" cy="11.500" r="1.500" fill="#fbbf24" stroke="#334155" stroke-width="1"/><path d="M5 17v-1.500M19 17v-1.500" stroke="#475569" stroke-width="1.600" stroke-linecap="round"/></svg>`,
    park: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#65a30d" stroke="#365314" stroke-width="1.8"/><path d="M12 4v16M3 12h18" stroke="#fde68a" stroke-width="2.200"/><circle cx="12" cy="12" r="3.200" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.500"/><circle cx="7" cy="8" r="2.500" fill="#166534" stroke="#052e16" stroke-width="1.200"/><circle cx="17" cy="16.500" r="1.400" fill="#f472b6"/><circle cx="7.500" cy="16.500" r="1.300" fill="#fbbf24"/></svg>`,
    woodwall: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2.500 20.500V9l2.200-3.500L6.900 9v11.500M6.900 20.500V8l2.200-3.500L11.300 8v12.500M11.300 20.500V9l2.200-3.500L15.700 9v11.500M15.700 20.500V8l2.200-3.500L20.100 8v12.500M20.100 20.500V9l1.400-2.300" fill="#a8713d" stroke="#3b2210" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"/><path d="M2.500 14h19" stroke="#334155" stroke-width="1.800"/></svg>`,
    // === NYA-BYGGNADER END: ICONS ===
  };
  return map[name] || map.gold;
}

/* ============================================================================
   LJUDMOTOR (WEB AUDIO)
   ============================================================================ */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      return null;
    }
  }
  tone(freq, type = 'triangle', dur = 0.12, vol = 0.08, delay = 0) {
    try {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {}
  }
  click() { this.tone(520, 'sine', 0.06, 0.05); }
  build() {}
  turn() {}
  alert() {}
}

/* ============================================================================
   SPELTILLSTÅND, PLACERINGS-SPÖKE & KARTGENERATOR
   ============================================================================ */
const sound = new SoundEngine();

let state = null;
let selectedBuildId = null;
let pendingBuildTile = null; // { x, y } för ghost-förhandsvisning & bekräftelse
let pendingBuildRot = 0; // 0–3, 90° per steg, R vrider
let selectedInspectTile = null; // { x, y } för senast valda/inspekterade ruta
let activeCategory = 'town';
let activeSheet = null;
let joyView = false; // glädjevyn: bostäderna färgas från mörkrött till mörkgrönt
let villagers = [];
let arrows = [];
let particles = [];
let floatingTexts = [];
let animTime = 0;
let figureTime = 0; // figurernas klocka, står stilla vid paus

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function valueNoise2(rng, cells) {
  const grid = [];
  for (let y = 0; y <= cells; y++) {
    grid[y] = [];
    for (let x = 0; x <= cells; x++) grid[y][x] = rng();
  }
  return (u, v) => {
    const x = Math.max(0, Math.min(cells - 0.0001, u * cells));
    const y = Math.max(0, Math.min(cells - 0.0001, v * cells));
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = grid[y0][x0], b = grid[y0][x0 + 1];
    const c = grid[y0 + 1][x0], d = grid[y0 + 1][x0 + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function fbmNoise2(rng, octaves, baseCells) {
  const layers = [];
  let cells = baseCells, amp = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    layers.push({ n: valueNoise2(rng, Math.max(2, Math.round(cells))), amp });
    norm += amp;
    amp *= 0.52;
    cells *= 2.05;
  }
  return (u, v) => {
    let t = 0;
    for (const l of layers) t += l.n(u, v) * l.amp;
    return t / norm;
  };
}

const MAP_DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const MAP_DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function mapFlood(sx, sy, ok, dirs, limit) {
  const seen = new Set();
  if (!ok(sx, sy)) return seen;
  const q = [[sx, sy]];
  seen.add(sx + ',' + sy);
  for (let i = 0; i < q.length; i++) {
    if (limit && seen.size > limit) return seen;
    const [x, y] = q[i];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || !ok(nx, ny)) continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  return seen;
}

function mapDistField(n, at, starts, pass) {
  const dist = Array.from({ length: n }, () => Array(n).fill(999));
  const q = [];
  for (const [x, y] of starts) {
    dist[y][x] = 0;
    q.push([x, y]);
  }
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of MAP_DIRS4) {
      const nx = x + dx, ny = y + dy;
      if (!at(nx, ny) || dist[ny][nx] <= dist[y][x] + 1) continue;
      if (pass && !pass(nx, ny)) continue;
      dist[ny][nx] = dist[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  return dist;
}

// ---------- Floder ----------
// Kartan får en huvudflod som rinner från kust till kust, runt mitten, och bredast mot ena mynningen.
// Från den rinner mindre floder in mot landet: höjdkartan fylls med huvudfloden som utlopp, flödet
// räknas upp genom avrinningsträdet och rutor med stort flöde blir bifloder (bredd 1-3). Alla bifloder
// mynnar i huvudfloden, så inga floder tar slut utan att höra ihop med den. Flodrutor får t.river = true
// och går alltid att bygga bro över.
const RIVER_MAX_WIDTH = 5;

function makeMinHeap() {
  const heap = [];
  return {
    get size() { return heap.length; },
    push(pr, k) {
      heap.push([pr, k]);
      for (let i = heap.length - 1; i > 0;) {
        const up = (i - 1) >> 1;
        if (heap[up][0] <= heap[i][0]) break;
        [heap[up], heap[i]] = [heap[i], heap[up]];
        i = up;
      }
    },
    pop() {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          const l = i * 2 + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    },
  };
}

function carveRivers(tiles, n, rng, height, riverNoise, distSea) {
  const center = Math.floor(n / 2);
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const fromCenter = t => Math.hypot(t.x - center, t.y - center);
  const all = tiles.flat();
  const idx = t => t.y * n + t.x;
  const wiggle = fbmNoise2(rng, 3, 14);

  // Havet är vatten som hänger ihop med kartkanten. Sjöar räknas som land i avrinningen och rinner över.
  const seaKeys = mapFlood(0, 0, (x, y) => { const t = at(x, y); return t && t.terrain === 'water'; }, MAP_DIRS4);
  const isSea = t => seaKeys.has(t.x + ',' + t.y);

  // En flodruta med bredd w: en skiva med radie w/2 runt mittlinjen. Jämn bredd förskjuts en halv ruta åt sidan.
  const addSlice = (into, t, w, flowsX) => {
    into.add(t);
    if (w <= 1) return;
    const side = wiggle(t.x / n, t.y / n) > 0.5 ? 0.5 : -0.5;
    const cx = flowsX || w % 2 ? 0 : side, cy = flowsX && w % 2 === 0 ? side : 0;
    const reach = Math.ceil(w / 2) + 1;
    for (let oy = -reach; oy <= reach; oy++) {
      for (let ox = -reach; ox <= reach; ox++) {
        if (Math.hypot(ox - cx, oy - cy) > w / 2 + 0.01) continue;
        const nb = at(t.x + ox, t.y + oy);
        if (nb && nb.terrain === 'grass' && fromCenter(nb) >= 7) into.add(nb);
      }
    }
  };

  // ---------- Huvudfloden: kust till kust ----------
  const MAIN_CLEAR = 10;
  const stepCost = t => {
    if (t.terrain !== 'grass') return Infinity;
    const d = fromCenter(t);
    if (d < MAIN_CLEAR) return Infinity;
    // Lågt land och brus ger dalar att följa. Floden vill gärna gå nära mitten och undviker att hålla sig vid kusten.
    const c = 1 + height[t.y][t.x] * 4 + (riverNoise(t.x / n, t.y / n) - 0.5) * 22
      + Math.max(0, d - 16) * 0.1 + Math.max(0, 7 - distSea[t.y][t.x]) * 1.3;
    return Math.max(0.3, c);
  };
  // En diagonal rörelse behöver en ruta vid sidan, annars hänger inte flodrutorna ihop. Välj den billigaste.
  const elbowOf = (p, q) => {
    if (p.x === q.x || p.y === q.y) return null;
    const a = at(q.x, p.y), b = at(p.x, q.y);
    const ca = stepCost(a), cb = stepCost(b);
    if (ca === Infinity && cb === Infinity) return undefined;
    return ca <= cb ? a : b;
  };
  const findPath = (a, b) => {
    const dist = new Float64Array(n * n).fill(Infinity);
    const prev = new Int32Array(n * n).fill(-1);
    const heap = makeMinHeap();
    dist[idx(a)] = 0;
    heap.push(0, idx(a));
    while (heap.size) {
      const [d, k] = heap.pop();
      if (d > dist[k]) continue;
      if (k === idx(b)) break;
      const cx = k % n, cy = (k - cx) / n;
      for (const [dx, dy] of MAP_DIRS8) {
        const nb = at(cx + dx, cy + dy);
        if (!nb) continue;
        let c = stepCost(nb);
        if (c === Infinity) continue;
        if (dx && dy) {
          if (elbowOf(all[k], nb) === undefined) continue;
          c *= 1.41;
        }
        const nd = d + c, nk = idx(nb);
        if (nd < dist[nk]) { dist[nk] = nd; prev[nk] = k; heap.push(nd, nk); }
      }
    }
    if (prev[idx(b)] < 0) return null;
    const path = [];
    for (let k = idx(b); k >= 0; k = prev[k]) path.push(all[k]);
    path.reverse();
    // Gör vägen fyrvägs-sammanhängande med armbågsrutor
    const line = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const e = elbowOf(path[i - 1], path[i]);
      if (e) line.push(e);
      line.push(path[i]);
    }
    return line;
  };

  // Mynningarna ska ligga på ordentlig kust, inte på smala uddar där floden skulle äta upp allt land
  const landAround = t => {
    let c = 0;
    for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) { const nb = at(t.x + ox, t.y + oy); if (nb && nb.terrain === 'grass') c++; }
    return c;
  };
  const coast = all.filter(t => t.terrain === 'grass' && fromCenter(t) >= MAIN_CLEAR
    && MAP_DIRS4.some(([dx, dy]) => { const nb = at(t.x + dx, t.y + dy); return nb && isSea(nb); })
    && landAround(t) >= 22);
  const angDiff = (a, b) => { const d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const coastNear = a => {
    const c = coast.filter(t => angDiff(Math.atan2(t.y - center, t.x - center), a) < 0.2);
    return c.length ? c[Math.floor(rng() * c.length)] : null;
  };
  // Prova några par av kustpunkter på ungefär motsatta sidor och ta det par som ligger längst isär
  let main = null;
  for (let attempt = 0; attempt < 40 && (!main || attempt < 8); attempt++) {
    const a0 = rng() * Math.PI * 2;
    const a1 = a0 + Math.PI + (rng() - 0.5) * (attempt < 20 ? 1.1 : 2.4);
    const a = coastNear(a0), b = coastNear(a1);
    if (!a || !b || a === b) continue;
    const span = Math.hypot(a.x - b.x, a.y - b.y);
    if (main && span <= main.span) continue;
    const path = findPath(a, b);
    if (path) main = { path, span };
  }

  const river = new Set();
  const centerline = new Set();
  const mainTiles = new Set();
  if (main) {
    // Källänden är smal och mynningen bred. Bredden minskar aldrig mot mynningen.
    const path = rng() < 0.5 ? main.path : main.path.slice().reverse();
    const L = path.length;
    let wPrev = 2;
    path.forEach((t, i) => {
      const s = i / Math.max(1, L - 1);
      const w = Math.min(RIVER_MAX_WIDTH, Math.max(wPrev, Math.round(2 + 3 * Math.pow(s, 2.2) + (wiggle(t.x / n, t.y / n) - 0.5) * 0.7)));
      wPrev = w;
      const a = path[Math.min(L - 1, i + 1)], b = path[Math.max(0, i - 1)];
      addSlice(mainTiles, t, w, a.x !== b.x && a.y === b.y);
      centerline.add(t);
    });
  }
  for (const t of mainTiles) river.add(t);

  // ---------- Bifloder: avrinning mot huvudfloden ----------
  if (main) {
    const isLake = t => t.terrain === 'water' && !isSea(t);
    // Avstånd till huvudfloden, så att marken lutar mot den
    const distMain = new Int16Array(n * n).fill(999);
    const dq = [];
    for (const t of mainTiles) { distMain[idx(t)] = 0; dq.push(t); }
    for (let i = 0; i < dq.length; i++) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(dq[i].x + dx, dq[i].y + dy);
        if (!nb || isSea(nb) || distMain[idx(nb)] <= distMain[idx(dq[i])] + 1) continue;
        distMain[idx(nb)] = distMain[idx(dq[i])] + 1;
        dq.push(nb);
      }
    }
    // Effektiv höjd: terrängen, lutning mot huvudfloden, brus som får bifloderna att slingra, och mitten höjs så att inget rinner genom den
    const eff = new Float32Array(n * n);
    for (const t of all) {
      let h = height[t.y][t.x] + (riverNoise(t.x / n, t.y / n) - 0.5) * 0.22 + (wiggle(t.x / n, t.y / n) - 0.5) * 0.14;
      h += Math.min(distMain[idx(t)], 45) * 0.005;
      // Kusten är en svag ås, så att vattnet rinner inåt mot floden och inte längs stranden
      h += Math.max(0, 7 - distSea[t.y][t.x]) * 0.035;
      if (fromCenter(t) < 9) h += 2;
      eff[idx(t)] = h;
    }

    // Priority-flood med huvudfloden som utlopp: varje ruta får en förälder närmare floden
    const parent = new Int32Array(n * n).fill(-1);
    const done = new Uint8Array(n * n);
    const heap = makeMinHeap();
    for (const t of all) if (isSea(t)) done[idx(t)] = 1;
    for (const t of mainTiles) { done[idx(t)] = 1; heap.push(-1e9, idx(t)); }
    const order = [];
    while (heap.size) {
      const [pr, k] = heap.pop();
      const cx = k % n, cy = (k - cx) / n;
      for (const [dx, dy] of MAP_DIRS8) {
        const nb = at(cx + dx, cy + dy);
        if (!nb || done[idx(nb)]) continue;
        const nk = idx(nb);
        done[nk] = 1;
        parent[nk] = k;
        order.push(nk);
        heap.push(Math.max(eff[nk], pr + 1e-5), nk);
      }
    }

    // Flöde: varje ruta bidrar med sig själv till sin förälder, nedströms
    const flow = new Int32Array(n * n);
    for (const t of all) if (!isSea(t)) flow[idx(t)] = 1;
    for (let i = order.length - 1; i >= 0; i--) {
      const k = order[i], p = parent[k];
      if (p >= 0 && flow[k]) flow[p] += flow[k];
    }
    let land = 0;
    for (const t of all) if (t.terrain !== 'water') land++;

    // Trösklar som andel av landytan: bäck börjar, sedan bredd 2 och 3
    const steps = [0.016, 0.08, 0.2].map(f => Math.max(2, Math.round(f * land)));
    const widthOf = f => { let w = 0; for (const s of steps) if (f >= s) w++; return w; };

    // Bifloder som inte når huvudfloden eller en sjö (t.ex. för att de möter mitten) tas bort
    const trib = new Set();
    for (const k of order) {
      const t = all[k];
      // Bifloder håller sig borta från kusten (utom där de når huvudfloden), annars kryper de längs stranden
      if (t.terrain !== 'grass' || fromCenter(t) < 7 || (distSea[t.y][t.x] < 3 && distMain[idx(t)] > 3) || !widthOf(flow[k])) continue;
      const p = parent[k];
      if (mainTiles.has(all[p]) || isLake(all[p]) || trib.has(p)) trib.add(k);
    }
    // Korta stumpar vid huvudfloden ser ut som skåror, ta bort dem
    const childCount = new Int32Array(n * n);
    for (const k of trib) if (trib.has(parent[k])) childCount[parent[k]]++;
    const MIN_STUB = 10;
    for (let pass = 0; pass < 3; pass++) {
      for (const k of [...trib]) {
        if (!trib.has(k) || childCount[k] > 0) continue;
        const chain = [k];
        let cur = k;
        while (trib.has(parent[cur]) && childCount[parent[cur]] === 1) { cur = parent[cur]; chain.push(cur); }
        if (chain.length >= MIN_STUB) continue;
        for (const c of chain) trib.delete(c);
        if (trib.has(parent[cur])) childCount[parent[cur]]--;
      }
    }

    for (const k of trib) {
      const t = all[k], p = all[parent[k]], w = widthOf(flow[k]);
      const flowsX = p.x !== t.x && p.y === t.y;
      centerline.add(t);
      addSlice(river, t, w, flowsX);
      // Diagonalt steg: en ruta vid sidan håller ihop floden
      if (p.x !== t.x && p.y !== t.y) {
        const a = at(p.x, t.y), b = at(t.x, p.y);
        const ok = e => e.terrain === 'grass' && fromCenter(e) >= 7 && !mainTiles.has(e);
        const e = ok(a) && ok(b) ? (eff[idx(a)] <= eff[idx(b)] ? a : b) : ok(a) ? a : ok(b) ? b : null;
        if (e) { centerline.add(e); addSlice(river, e, w, false); }
      }
    }
  }

  // Vid krökar och sammanflöden kan skivorna överlappa så att floden blir för tjock. Ta bort överskottet
  // (aldrig själva mittlinjen) så att bredden håller sig inom RIVER_MAX_WIDTH.
  const limit = RIVER_MAX_WIDTH / 2 + 0.5;
  for (let pass = 0; pass < 3; pass++) {
    const drop = [];
    for (const t of river) {
      if (centerline.has(t)) continue;
      let landD = 99, openWater = false;
      for (let oy = -4; oy <= 4; oy++) {
        for (let ox = -4; ox <= 4; ox++) {
          const nb = at(t.x + ox, t.y + oy);
          if (!nb) continue;
          const d = Math.hypot(ox, oy);
          if (nb.terrain === 'water' && !river.has(nb)) { if (d <= 4.5) openWater = true; }
          else if (!river.has(nb) && d < landD) landD = d;
        }
      }
      if (!openWater && landD > limit) drop.push(t);
    }
    if (!drop.length) break;
    for (const t of drop) river.delete(t);
  }
  for (const t of river) {
    t.terrain = 'water';
    t.river = true;
  }
}

// ---------- Landmassor ----------
// Allt land ska gå att nå från mitten, över land eller grunt vatten (högst två rutor från land, och floder).
// Land bakom djupt hav binds ihop med en landtunga, eller sänks om det är litet eller för långt bort.
function joinLandmasses(tiles, n) {
  const center = Math.floor(n / 2);
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const all = tiles.flat();
  const edgeOf = t => Math.min(t.x, t.y, n - 1 - t.x, n - 1 - t.y);
  for (let guard = 0; guard < 60; guard++) {
    const passable = new Set();
    for (const t of all) {
      if (t.terrain !== 'water' || t.river) { passable.add(t); continue; }
    }
    for (const t of all) {
      if (t.terrain === 'water') continue;
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) {
        const nb = at(t.x + ox, t.y + oy);
        if (nb) passable.add(nb);
      }
    }
    const comp = new Map();
    const comps = [];
    for (const t of all) {
      if (!passable.has(t) || comp.has(t)) continue;
      const list = [t];
      comp.set(t, comps.length);
      for (let i = 0; i < list.length; i++) {
        for (const [dx, dy] of MAP_DIRS4) {
          const nb = at(list[i].x + dx, list[i].y + dy);
          if (nb && passable.has(nb) && !comp.has(nb)) { comp.set(nb, comps.length); list.push(nb); }
        }
      }
      comps.push(list);
    }
    const mainId = comp.get(at(center, center));
    let target = -1, size = 0;
    comps.forEach((list, id) => {
      if (id === mainId) return;
      const landN = list.filter(t => t.terrain !== 'water').length;
      if (landN > size) { size = landN; target = id; }
    });
    if (target < 0) return;
    const mine = comps[target];
    const sink = () => { for (const t of mine) if (t.terrain !== 'water') t.terrain = 'water'; };
    if (size < 30) { sink(); continue; }

    // Kortaste vägen över djupt vatten från landmassan till fastlandet
    const prev = new Map();
    const q = [];
    for (const t of mine) { prev.set(t, null); q.push(t); }
    let hit = null;
    for (let i = 0; i < q.length && !hit; i++) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(q[i].x + dx, q[i].y + dy);
        if (!nb || prev.has(nb)) continue;
        if (comp.get(nb) === mainId) { hit = q[i]; break; }
        if (nb.terrain !== 'water' || edgeOf(nb) < 2) continue;
        prev.set(nb, q[i]);
        q.push(nb);
      }
    }
    const gap = [];
    for (let t = hit; t && !mine.includes(t); t = prev.get(t)) gap.push(t);
    if (!hit || gap.length > 14) { sink(); continue; }
    // Landtungan: vägen och en ruta runt den, så den blir ungefär tre rutor bred
    const bridge = new Set(gap);
    for (const t of gap) {
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(t.x + dx, t.y + dy);
        if (nb && nb.terrain === 'water' && !nb.river && edgeOf(nb) >= 2) bridge.add(nb);
      }
    }
    for (const t of bridge) if (t.terrain === 'water' && !t.river) t.terrain = 'grass';
  }
}

function generateMap(n, rng) {
  const center = Math.floor(n / 2);
  const tiles = [];
  const height = [];
  for (let y = 0; y < n; y++) {
    const row = [];
    height[y] = [];
    for (let x = 0; x < n; x++) {
      row.push({ x, y, terrain: 'water', building: null, decorSeed: Math.floor(rng() * 1000) });
    }
    tiles.push(row);
  }
  const at = (x, y) => (tiles[y] && tiles[y][x]) || null;
  const fromCenter = (x, y) => Math.hypot(x - center, y - center);
  const landAt = (x, y) => {
    const t = at(x, y);
    return t && t.terrain !== 'water';
  };

  const landNoise = fbmNoise2(rng, 5, 3);
  const detailNoise = fbmNoise2(rng, 4, 9);
  const warpX = fbmNoise2(rng, 4, 4);
  const warpY = fbmNoise2(rng, 4, 4);
  const basinNoise = fbmNoise2(rng, 4, 5);
  const riverNoise = fbmNoise2(rng, 4, 8);
  const forestNoise = valueNoise2(rng, 5);

  const rot = rng() * Math.PI;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const stretch = 0.66 + rng() * 0.48;
  const islandScale = 0.52 + rng() * 0.06;
  const lobeCount = 3 + Math.floor(rng() * 3);
  const lobePhase = rng() * Math.PI * 2;
  const lobeAmp = 0.17 + rng() * 0.1;
  const fineLobes = 7 + Math.floor(rng() * 5);
  const finePhase = rng() * Math.PI * 2;
  const warpAmt = 0.17 + rng() * 0.07;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n;
      const wu = u + (warpX(u, v) - 0.5) * warpAmt;
      const wv = v + (warpY(u, v) - 0.5) * warpAmt;
      const dx = x - center, dy = y - center;
      const lx = (dx * cosR + dy * sinR) / (n * islandScale);
      const ly = (-dx * sinR + dy * cosR) / (n * islandScale * stretch);
      const ang = Math.atan2(ly, lx);
      const radial = Math.hypot(lx, ly) * (
        1 + lobeAmp * Math.sin(ang * lobeCount + lobePhase)
        + lobeAmp * 0.38 * Math.sin(ang * fineLobes + finePhase)
      );
      const elev = landNoise(wu, wv) * 0.66 + detailNoise(u, v) * 0.34;
      const falloff = Math.pow(Math.min(1.5, Math.max(0, radial)), 1.2);
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y) / (n * 0.5);
      let h = elev * 0.95 - falloff * 0.38 + 0.07;
      if (edge < 0.16) h -= (0.16 - edge) * 1.8;
      if (fromCenter(x, y) < 8) h += (8 - fromCenter(x, y)) * 0.04;
      height[y][x] = h;
    }
  }

  const targetLand = n * n * (0.34 + rng() * 0.08);
  let lo = -0.2, hi = 0.9, seaLevel = 0.32;
  for (let i = 0; i < 8; i++) {
    seaLevel = (lo + hi) / 2;
    let land = 0;
    for (let y = 1; y < n - 1; y++) {
      for (let x = 1; x < n - 1; x++) {
        if (fromCenter(x, y) < 5.5 || height[y][x] > seaLevel) land++;
      }
    }
    if (land > targetLand) lo = seaLevel;
    else hi = seaLevel;
  }

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y);
      if (edge < 1) continue;
      if (fromCenter(x, y) < 5.5 || (height[y][x] > seaLevel && edge > 1)) {
        tiles[y][x].terrain = 'grass';
      }
    }
  }

  let sea = mapFlood(0, 0, (x, y) => at(x, y) && at(x, y).terrain === 'water', MAP_DIRS4);
  let distSea = mapDistField(n, at, [...sea].map(k => k.split(',').map(Number)));

  const lakeSeeds = [];
  for (let y = 5; y < n - 5; y++) {
    for (let x = 5; x < n - 5; x++) {
      if (!landAt(x, y) || fromCenter(x, y) < 10 || distSea[y][x] < 6) continue;
      const b = basinNoise(x / n, y / n);
      lakeSeeds.push({ x, y, score: b * 0.6 + height[y][x] * 0.4, h: height[y][x] });
    }
  }
  lakeSeeds.sort((a, b) => a.score - b.score);
  const usedLakes = [];
  const wantedLakes = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < lakeSeeds.length && usedLakes.length < wantedLakes && i < 90; i++) {
    const seed = lakeSeeds[i];
    if (usedLakes.some(s => Math.hypot(s.x - seed.x, s.y - seed.y) < 13)) continue;
    const maxH = seed.h + 0.048 + rng() * 0.035;
    const body = mapFlood(seed.x, seed.y, (x, y) => {
      const t = at(x, y);
      if (!t || t.terrain !== 'grass') return false;
      if (fromCenter(x, y) < 7.5) return false;
      if (distSea[y][x] < 3) return false;
      return height[y][x] <= maxH;
    }, MAP_DIRS8, 170);
    if (body.size < 10 || body.size > 150) continue;
    let touchesSea = false;
    for (const k of body) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of MAP_DIRS8) if (sea.has((x + dx) + ',' + (y + dy))) touchesSea = true;
    }
    if (touchesSea) continue;
    for (const k of body) {
      const [px, py] = k.split(',').map(Number);
      tiles[py][px].terrain = 'water';
    }
    usedLakes.push(seed);
  }

  for (let pass = 0; pass < 2; pass++) {
    const next = tiles.map(row => row.map(t => t.terrain));
    for (let y = 2; y < n - 2; y++) {
      for (let x = 2; x < n - 2; x++) {
        if (fromCenter(x, y) < 6) continue;
        let landN = 0;
        for (const [dx, dy] of MAP_DIRS4) if (landAt(x + dx, y + dy)) landN++;
        if (tiles[y][x].terrain === 'grass' && landN <= 1) next[y][x] = 'water';
        else if (tiles[y][x].terrain === 'water' && landN === 4 && distSea[y][x] > 3) next[y][x] = 'grass';
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) tiles[y][x].terrain = next[y][x];
  }

  const mainLand = mapFlood(center, center, landAt, MAP_DIRS4);
  const visited = new Set(mainLand);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (!landAt(x, y) || visited.has(x + ',' + y)) continue;
      const piece = mapFlood(x, y, landAt, MAP_DIRS4);
      for (const k of piece) visited.add(k);
      if (piece.size < 40) {
        for (const k of piece) {
          const [px, py] = k.split(',').map(Number);
          tiles[py][px].terrain = 'water';
        }
      }
    }
  }

  joinLandmasses(tiles, n);
  sea = mapFlood(0, 0, (x, y) => at(x, y) && at(x, y).terrain === 'water', MAP_DIRS4);
  distSea = mapDistField(n, at, [...sea].map(k => k.split(',').map(Number)));
  carveRivers(tiles, n, rng, height, riverNoise, distSea);
  joinLandmasses(tiles, n);

  const patch = (terrain, sx, sy, size) => {
    const start = at(sx, sy);
    if (!start || start.terrain !== 'grass') return 0;
    const edge = [start];
    let made = 0;
    while (edge.length && made < size) {
      const t = edge.splice(Math.floor(rng() * Math.min(edge.length, 4)), 1)[0];
      if (t.terrain !== 'grass') continue;
      t.terrain = terrain;
      made++;
      for (const [dx, dy] of MAP_DIRS4) {
        const nb = at(t.x + dx, t.y + dy);
        if (nb && nb.terrain === 'grass' && fromCenter(nb.x, nb.y) > 1.8) edge.push(nb);
      }
    }
    return made;
  };
  const scatterPatches = (terrain, count, minSize, maxSize, minDist, maxDist) => {
    for (let placed = 0, tries = 0; placed < count && tries < 1400; tries++) {
      const a = rng() * Math.PI * 2;
      const d = minDist + rng() * (maxDist - minDist);
      const x = Math.round(center + Math.cos(a) * d);
      const y = Math.round(center + Math.sin(a) * d);
      if (patch(terrain, x, y, minSize + Math.floor(rng() * (maxSize - minSize + 1)))) placed++;
    }
  };

  scatterPatches('mountain', 5 + Math.floor(rng() * 4), 1, 5, 8, n * 0.4);
  // === KRONA-JARN START: MAP_IRONHILL ===
  scatterPatches('ironhill', 3, 1, 4, 8, n * 0.4);
  // === KRONA-JARN END: MAP_IRONHILL ===

  const woods = 12 + Math.floor(rng() * 10);
  for (let i = 0; i < woods; i++) {
    const a = rng() * Math.PI * 2;
    const d = 5 + rng() * (n * 0.42);
    const size = rng() < 0.28 ? 10 + Math.floor(rng() * 16) : 28 + Math.floor(rng() * 50);
    patch('forest', Math.round(center + Math.cos(a) * d), Math.round(center + Math.sin(a) * d), size);
  }
  for (const row of tiles) {
    for (const t of row) {
      if (t.terrain !== 'grass' || fromCenter(t.x, t.y) <= 3.2) continue;
      const density = forestNoise(t.x / n, t.y / n);
      if (density > 0.62 && rng() < 0.55) t.terrain = 'forest';
      else if (density > 0.46 && rng() < 0.22) t.terrain = 'forest';
    }
  }

  const soilA = valueNoise2(rng, 5);
  const soilB = valueNoise2(rng, 10);
  for (const row of tiles) {
    for (const t of row) {
      if (t.terrain === 'water' || t.terrain === 'bridge') { t.soil = 0; continue; }
      const v = soilA(t.x / n, t.y / n) * 0.72 + soilB(t.x / n, t.y / n) * 0.28;
      t.soil = v > 0.66 ? 2 : v > 0.4 ? 1 : 0;
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const next = tiles.map(row => row.map(t => t.soil));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (tiles[y][x].terrain === 'water') continue;
        let rich = 0, mid = 0, count = 0;
        for (const [dx, dy] of MAP_DIRS4) {
          const nb = at(x + dx, y + dy);
          if (!nb || nb.terrain === 'water') continue;
          count++;
          if (nb.soil === 2) rich++;
          if (nb.soil >= 1) mid++;
        }
        if (!count) continue;
        if (rich >= 2 && rng() < 0.4) next[y][x] = 2;
        else if (mid >= 3 && next[y][x] === 0 && rng() < 0.22) next[y][x] = 1;
      }
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) tiles[y][x].soil = next[y][x];
    }
  }
  return tiles;
}


function createNewState() {
  CONFIG.gridSize = CONFIG.newMapSize;
  const n = CONFIG.gridSize;
  const seed = Math.floor(Math.random() * 900000) + 10000;
  const rng = seededRandom(seed);
  const center = Math.floor(n / 2);

  const tiles = generateMap(n, rng);

  const s = {
    seed,
    turn: 9,         // spelet startar på sommaren (tur 1-8 är våren)
    seasonIdx: 1,
    gold: CONFIG.startResources.gold,
    wheat: CONFIG.startResources.wheat,
    bread: CONFIG.startResources.bread,
    wood: CONFIG.startResources.wood,
    stone: CONFIG.startResources.stone,
    beer: CONFIG.startResources.beer ?? 0,
    // === KRONA-JARN START: STATE_RES ===
    iron: 0,
    charcoal: 0,
    tools: 0,
    weapons: 0,
    armor: 0,
    // === KRONA-JARN END: STATE_RES ===
    happiness: CONFIG.startResources.happiness,
    // === KRONA-MAT START: NEW_STATE ===
    fish: CONFIG.startResources.fish ?? 0,
    apples: CONFIG.startResources.apples ?? 0,
    meat: CONFIG.startResources.meat ?? 0,
    health: CONFIG.startResources.health ?? 80,
    // === KRONA-MAT END: NEW_STATE ===
    taxRate: CONFIG.startResources.taxRate,
    pop: 6,
    tiles,
    castle: null, // spelaren placerar den själv
    enemies: [],
    units: []
  };

  rebuildVillagers(s);
  return s;
}

// ===== Invånarnas vardag =====
// Den som har jobb går till arbetsplatsen, arbetar och bär varorna dit de behövs.
// Lediga går mellan sitt hem och värdshuset, handelsboden eller borgen.
// Lagertyper som räknas som samma slags ställe när folk bär varor: de går till närmaste av dem
const FOOD_STORES = ['granary', 'biggranary'];
const FRESH_STORES = ['smokehouse', 'saltcellar'];
const MAT_STORES = ['warehouse', 'bigwarehouse'];
const VILLAGER_JOBS = {
  farm:   { kind: 0, carry: 'wheat', to: ['mill', 'bakery', FOOD_STORES, 'castle'] },
  mill:   { kind: 5, carry: 'flour', to: ['bakery', FOOD_STORES, 'castle'] },
  bakery: { kind: 3, carry: 'bread', to: [FOOD_STORES, 'house', 'townhouse', 'manor', 'castle'] },
  // === KRONA-MAT START: VILLAGER_JOBS ===
  fishery: { kind: 0, carry: 'fish', to: [FRESH_STORES, FOOD_STORES, 'castle'] },
  orchard: { kind: 0, carry: 'apples', to: [FRESH_STORES, FOOD_STORES, 'castle'] },
  pasture: { kind: 0, carry: 'meat', to: [FRESH_STORES, FOOD_STORES, 'castle'] },
  // === KRONA-MAT END: VILLAGER_JOBS ===
  lumber: { kind: 6, carry: 'wood',  to: [MAT_STORES, 'castle'] },
  quarry: { kind: 7, carry: 'stone', to: [MAT_STORES, 'castle'] },
  // === KRONA-STAD START: VILLAGER_JOBS ===
  market: { kind: 3, carry: 'beer',  to: [FOOD_STORES, 'castle'] },
  brewery: { kind: 3, carry: 'beer', to: [FOOD_STORES, 'tavern', 'castle'] },
  church: { kind: 3, carry: null, to: ['castle'] },
  cathedral: { kind: 3, carry: null, to: ['castle'] },
  infirmary: { kind: 3, carry: null, to: ['castle'] },
  harbor: { kind: 1, carry: 'wheat', to: [FOOD_STORES, 'castle'] },
  // === KRONA-STAD END: VILLAGER_JOBS ===
  tavern: { kind: 3, carry: 'gold',  to: ['castle'] },
  tower:  { kind: 2, carry: null,    to: ['castle'] }, // vakten går sin runda
  lodge:  { kind: 4, carry: 'wood',  to: [MAT_STORES, 'castle'] },
  // === KRONA-JARN START: VILLAGER_JOBS ===
  charcoal: { kind: 6, carry: 'charcoal', to: [MAT_STORES, 'castle'] },
  ironmine: { kind: 7, carry: 'iron', to: [MAT_STORES, 'castle'] },
  smithy: { kind: 4, carry: 'tools', to: [MAT_STORES, 'castle'] }
  // === KRONA-JARN END: VILLAGER_JOBS ===
};
const CARRY_COLORS = { wheat: '#facc15', flour: '#f8fafc', bread: '#d97706', wood: '#c99455', stone: '#94a3b8', gold: '#fbbf24',
  fish: '#38bdf8', apples: '#dc2626', meat: '#f87171', beer: '#b45309',
  charcoal: '#3f2a1d', iron: '#b45309', tools: '#94a3b8', weapons: '#e2e8f0', armor: '#64748b'
};
let villagersState = null;
let jobTimer = 0;

function rebuildVillagers(s = state) {
  if (s !== villagersState) {
    villagers = [];
    villagersState = s;
  }
  syncVillagers(s);
}

function villagerJobSlots(s, wf) {
  const slots = [];
  const sites = buildSites(s);
  let proN = 0;
  let woodJobs = null;
  ensureJobOrder(s);
  for (const gid of s.jobOrder) {
    const group = JOB_GROUP_DEFS.find(g => g.id === gid);
    if (!group || !groupHasWork(s, group)) continue;
    for (const t of groupBuildings(s, group)) {
      const n = wf.staffed.get(`${t.x},${t.y}`) || 0;
      for (let i = 0; i < n; i++) {
        if (group.extra === 'sites' && sites.length) {
          const site = sites[proN++ % sites.length];
          slots.push(`build:${site.x},${site.y},pro`);
        } else if (group.extra === 'chop') {
          // Först planteras det som väntar på det, sedan fälls det som är markerat
          woodJobs ??= [
            ...plantSites(s).map(p => `plant:${p.x},${p.y}`),
            ...chopSites(s).map(c => `chop:${c.x},${c.y}`)
          ];
          if (woodJobs.length) slots.push(woodJobs[proN++ % woodJobs.length]);
          else slots.push(`${t.x},${t.y}`);
        } else slots.push(`${t.x},${t.y}`);
      }
    }
    if (group.extra === 'chop') {
      for (const t of wf.building) {
        if (t.chop) slots.push(`chop:${t.x},${t.y}`);
      }
    }
    if (group.extra === 'sites') {
      for (const t of wf.building) {
        if (t.building?.build) slots.push(`build:${t.x},${t.y}`);
      }
    }
  }
  return slots;
}
function syncVillagers(s = state) {
  if (!s || !s.castle) { villagers = []; return; }
  const count = Math.max(0, s.pop - (s.units || []).length);
  const wf = getWorkforce(s);
  const slots = villagerJobSlots(s, wf).slice(0, count);

  const colors = ['#38bdf8', '#fbbf24', '#f472b6', '#a78bfa', '#34d399'];
  villagers.length = Math.min(villagers.length, count);
  while (villagers.length < count) {
    const i = villagers.length;
    const ox = (Math.random() - 0.5) * 0.36, oy = (Math.random() - 0.5) * 0.36;
    villagers.push({
      gx: s.castle.x + 0.8 + ox, gy: s.castle.y + 0.8 + oy, ox, oy,
      job: null, mode: 'new', path: [], wait: Math.random() * 2, carry: null, facing: 1,
      speed: 0.65 + Math.random() * 0.25,
      color: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2
    });
  }

  const taken = slots.map(() => false);
  const next = villagers.map(() => null);
  for (let vi = 0; vi < villagers.length; vi++) {
    const job = villagers[vi].job;
    if (!job) continue;
    const i = slots.findIndex((id, j) => !taken[j] && id === job);
    if (i >= 0) {
      taken[i] = true;
      next[vi] = job;
    }
  }
  let si = 0;
  for (let vi = 0; vi < villagers.length; vi++) {
    if (next[vi]) continue;
    while (si < slots.length && taken[si]) si++;
    if (si >= slots.length) break;
    next[vi] = slots[si];
    taken[si] = true;
    si++;
  }
  for (let vi = 0; vi < villagers.length; vi++) {
    const v = villagers[vi];
    const job = next[vi];
    if (job !== v.job) Object.assign(v, { job, mode: 'new', path: [], carry: null, wait: Math.random() });
  }
}

// ---- Fri gång: vägen jämnas ut till raka sträckor i valfri vinkel, men vägar föredras starkt ----
const ROAD_COST = 0.3;
const WALK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const roadAt = t => t?.building?.type === 'road';
const blockedTerrain = t => !t || t.terrain === 'water' || t.terrain === 'mountain' || t.terrain === 'ironhill';

// Är den raka linjen mellan rutornas mitt fri? Kollar även strax vid sidan så ingen glider genom ett hörn.
function lineClear(a, b, passable) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / 0.2));
  const sx = len ? -(b.y - a.y) / len * 0.18 : 0, sy = len ? (b.x - a.x) / len * 0.18 : 0;
  for (let i = 0; i <= n; i++) {
    const px = a.x + 0.5 + (b.x - a.x) * i / n, py = a.y + 0.5 + (b.y - a.y) * i / n;
    for (const k of [0, 1, -1]) {
      const t = state.tiles[Math.floor(py + sy * k)]?.[Math.floor(px + sx * k)];
      if (!t || !passable(t)) return false;
    }
  }
  return true;
}
// Gångkostnad längs linjen: längd gånger underlagets kostnad
function lineCost(a, b, costAt) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.max(1, Math.ceil(len / 0.25));
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const t = state.tiles[Math.floor(a.y + 0.5 + (b.y - a.y) * f)]?.[Math.floor(a.x + 0.5 + (b.x - a.x) * f)];
    sum += costAt(t) * len / n;
  }
  return sum;
}
// pts[0] är där man står. Hoppar över mellanpunkter när en rak linje är fri och inte dyrare än rutvägen.
function smoothPath(pts, passable, costAt, maxLen = Infinity) {
  const out = [];
  let i = 0;
  while (i < pts.length - 1) {
    let pick = i + 1, orig = lineCost(pts[i], pts[i + 1], costAt);
    for (let j = i + 2; j < pts.length; j++) {
      if (Math.hypot(pts[j].x - pts[i].x, pts[j].y - pts[i].y) > maxLen) break;
      orig += lineCost(pts[j - 1], pts[j], costAt);
      if (lineCost(pts[i], pts[j], costAt) <= orig + 1e-6 && lineClear(pts[i], pts[j], passable)) pick = j;
    }
    out.push(pts[pick]);
    i = pick;
  }
  return out;
}
const walkTileCost = t => !t ? 1 : roadAt(t) ? ROAD_COST : t.building ? 2 : t.terrain === 'forest' ? 1.6 : 1;

// Kortaste gångvägen runt vatten och berg, helst längs vägar
function walkPath(from, to) {
  const start = state.tiles[from.y]?.[from.x];
  const goal = state.tiles[to.y]?.[to.x];
  if (!start || !goal) return null;
  if (start === goal) return [goal];
  const n = CONFIG.gridSize;
  const idx = t => t.y * n + t.x;
  const si = idx(start), gi = idx(goal);
  const gScore = new Float64Array(n * n);
  const came = new Int32Array(n * n);
  const closed = new Uint8Array(n * n);
  gScore.fill(1e12);
  came.fill(-1);
  gScore[si] = 0;
  const heap = [si];
  const fOf = i => {
    const x = i % n, y = (i - x) / n;
    return gScore[i] + Math.hypot(x - goal.x, y - goal.y) * ROAD_COST;
  };
  const bubbleUp = i => {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fOf(heap[p]) <= fOf(heap[i])) break;
      const t = heap[p]; heap[p] = heap[i]; heap[i] = t;
      i = p;
    }
  };
  const bubbleDown = i => {
    for (;;) {
      let s = i, l = i * 2 + 1, r = l + 1;
      if (l < heap.length && fOf(heap[l]) < fOf(heap[s])) s = l;
      if (r < heap.length && fOf(heap[r]) < fOf(heap[s])) s = r;
      if (s === i) break;
      const t = heap[s]; heap[s] = heap[i]; heap[i] = t;
      i = s;
    }
  };
  while (heap.length) {
    const curI = heap[0];
    const last = heap.pop();
    if (heap.length) { heap[0] = last; bubbleDown(0); }
    if (closed[curI]) continue;
    closed[curI] = 1;
    if (curI === gi) {
      const path = [];
      for (let i = gi; i !== si; i = came[i]) {
        const x = i % n, y = (i - x) / n;
        path.unshift(state.tiles[y][x]);
      }
      return path.length ? path : [goal];
    }
    const cx = curI % n, cy = (curI - cx) / n;
    for (const [dx, dy] of WALK_DIRS) {
      const nb = state.tiles[cy + dy]?.[cx + dx];
      if (blockedTerrain(nb)) continue;
      if (dx && dy && (blockedTerrain(state.tiles[cy][cx + dx]) || blockedTerrain(state.tiles[cy + dy][cx]))) continue;
      const step = walkTileCost(nb) * (dx && dy ? Math.SQRT2 : 1);
      const ni = idx(nb);
      const ng = gScore[curI] + step;
      if (ng >= gScore[ni]) continue;
      came[ni] = curI;
      gScore[ni] = ng;
      heap.push(ni);
      bubbleUp(heap.length - 1);
    }
  }
  return null;
}

function nearestBuilding(types, from) {
  for (const entry of types) {
    // En post kan vara en lista (till exempel liten och stor ladugård): då gäller närmaste av dem
    const kinds = Array.isArray(entry) ? entry : [entry];
    let best = null;
    for (const row of state.tiles) {
      for (const t of row) {
        if (!t.building || t.building.build || !kinds.includes(t.building.type)) continue;
        if (!best || Math.hypot(t.x - from.x, t.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y)) best = t;
      }
    }
    if (best) return best;
  }
  return state.tiles[state.castle.y][state.castle.x];
}

function walkTo(v, tile, mode) {
  const here = {
    x: Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gx))),
    y: Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gy)))
  };
  const rough = walkPath(here, tile);
  if (!rough) { v.wait = 3; v.mode = 'new'; return; }
  const path = smoothPath([state.tiles[here.y][here.x], ...rough], t => !blockedTerrain(t), walkTileCost);
  // Mitt på rutorna längs vägen, och framför huset när man är framme
  // Sista stoppet är framför dörren (eller på stigen från den) om byggnaden har en, annars i rutans sydöstra del
  const a = anchorOf(tile.x, tile.y);
  const door = window.View3D?.doorSpot?.(a.x, a.y);
  // Utomhusjobb (gård, äppelplantage, fiskeläge, hage) har en egen arbetsplats som slumpas för varje tur,
  // helst en som ingen annan på samma ställe redan står på
  const at = state.tiles[a.y]?.[a.x]?.building;
  v.workAim = null;
  v.workKey = null;
  let spot = null;
  if (mode === 'toWork' && at && !at.build) {
    const key = `${a.x},${a.y}`;
    for (let i = 0; i < 8; i++) {
      const c = window.View3D?.workSpot?.(a.x, a.y);
      if (!c) break;
      spot = c;
      if (!villagers.some(o => o !== v && o.workKey === key && Math.hypot(o.workX - c.x, o.workY - c.y) < 0.22)) break;
    }
    if (spot) Object.assign(v, { workAim: { x: spot.ax, y: spot.ay }, workKey: key, workX: spot.x, workY: spot.y });
  } else if (mode === 'toTree' || mode === 'toPlant' || mode === 'toSite') {
    // Skogshuggare, planterare och byggare ställer sig runt trädet, plantan eller bygget, vända mot det
    const m = /^(?:chop|plant|build):(\d+),(\d+)/.exec(v.job || '');
    const cx = (m ? +m[1] : tile.x) + 0.5, cy = (m ? +m[2] : tile.y) + 0.5;
    const key = `${cx},${cy}`;
    const r = mode === 'toTree' ? 0.36 : mode === 'toPlant' ? 0.26 : 0.5;
    for (let i = 0; i < 8; i++) {
      const ang = Math.random() * Math.PI * 2;
      let sx = cx + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r;
      sx = Math.max(tile.x + 0.08, Math.min(tile.x + 0.92, sx));
      sy = Math.max(tile.y + 0.08, Math.min(tile.y + 0.92, sy));
      spot = { x: sx, y: sy, ax: cx, ay: cy };
      if (!villagers.some(o => o !== v && o.workKey === key && Math.hypot(o.workX - sx, o.workY - sy) < 0.22)) break;
    }
    Object.assign(v, { workAim: { x: cx, y: cy }, workKey: key, workX: spot.x, workY: spot.y });
  }
  v.path = path.map((t, i) => i === path.length - 1
    ? (spot ? { x: spot.x, y: spot.y }
      : door ? { x: door.x + v.ox * 0.4, y: door.y + v.oy * 0.4 } : { x: t.x + 0.8 + v.ox, y: t.y + 0.7 + v.oy })
    : { x: t.x + 0.5 + v.ox, y: t.y + 0.5 + v.oy });
  // Hem, på besök och med leverans går man in genom dörren och väntar inne, och det gör de som arbetar inomhus
  // (bageri, kvarn, krog, kyrka och så vidare). Utomhusarbetare står kvar och arbetar.
  v.enterNext = Boolean(!spot && door && (mode === 'toHome' || mode === 'toVisit' || mode === 'deliver'
    || (mode === 'toWork' && INDOOR_WORK.has(at?.type))));
  if (v.enterNext) v.path.push({ x: door.inX, y: door.inY });
  v.mode = mode;
}

// Vad invånaren gör härnäst när hen är framme och har väntat klart
function nextErrand(v) {
  if (v.job) {
    const [x, y] = v.job.split(',').map(Number);
    const work = state.tiles[y][x];
    const job = work.building && VILLAGER_JOBS[work.building.type];
    if (!job) { v.job = null; v.mode = 'new'; return; }
    v.kind = job.kind;
    if (v.mode === 'atWork') {
      // === KRONA-JARN START: SMITHY_CARRY ===
      v.carry = work.building.type === 'smithy' ? (work.building.craft || 'tools') : job.carry;
      // === KRONA-JARN END: SMITHY_CARRY ===
      walkTo(v, nearestBuilding(job.to, work), 'deliver');
    } else {
      v.carry = null;
      walkTo(v, work, 'toWork');
    }
    return;
  }
  v.kind = Math.floor(v.phase * 10) % 2 ? 1 : 4;
  v.carry = null;
  const here = { x: v.gx, y: v.gy };
  if (v.mode === 'atHome') walkTo(v, nearestBuilding(['tavern', 'market', 'castle'], here), 'toVisit');
  else walkTo(v, nearestBuilding(['house', 'townhouse', 'manor', 'castle'], here), 'toHome');
}

const INDOOR_WORK = new Set(['bakery', 'mill', 'brewery', 'tavern', 'church', 'cathedral', 'infirmary', 'smithy', 'lodge']);
const ARRIVALS = { toWork: ['atWork', 5], deliver: ['delivered', 1], toHome: ['atHome', 6], toVisit: ['visiting', 4] };

function stepAlongPath(v, dt) {
  if (!v.path.length) {
    v.walking = false;
    return false;
  }
  v.walking = true;
  const target = v.path[0];
  const dx = target.x - v.gx, dy = target.y - v.gy;
  const dist = Math.hypot(dx, dy);
  const tile = state.tiles[Math.floor(v.gy)]?.[Math.floor(v.gx)];
  const road = tile?.building?.type === 'road' ? tile.building : null;
  const step = v.speed * (road ? (road.level > 1 ? 2.2 : 1.6) : 1) * (isPro(v) ? 1.6 : 1) * dt;
  if (Math.abs(dx - dy) > 0.05) v.facing = dx - dy < 0 ? -1 : 1;
  if (dist > step) {
    v.gx += dx / dist * step;
    v.gy += dy / dist * step;
    return true;
  }
  v.gx = target.x;
  v.gy = target.y;
  v.path.shift();
  v.walking = v.path.length > 0;
  return v.walking;
}

// En yrkesbyggare från bygghyttan: går fortare, bär dubbelt och bygger tre gånger så fort
const isPro = v => Boolean(v.job?.endsWith(',pro'));

function builderSite(v) {
  if (!v.job?.startsWith('build:')) return null;
  const [x, y] = v.job.slice(6).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.building?.build ? t : null;
}

function buildWalkTarget(site) {
  if (site.terrain !== 'water') return site;
  return neighbors(site.x, site.y).find(nb => nb.terrain !== 'water') || site;
}

function atBuildSite(v, site) {
  const x = Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gx)));
  const y = Math.max(0, Math.min(CONFIG.gridSize - 1, Math.floor(v.gy)));
  if (x === site.x && y === site.y) return true;
  if (site.terrain !== 'water') return false;
  return neighbors(site.x, site.y).some(nb => nb.x === x && nb.y === y && nb.terrain !== 'water');
}

function nextBuilderErrand(v) {
  const site = builderSite(v);
  if (!site) {
    v.job = null;
    v.mode = 'new';
    v.carry = null;
    return;
  }
  const c = ensureBuild(site.building.build);
  v.kind = 4;
  if (c.delivered < c.trips) {
    if (v.mode === 'atStore') {
      v.carry = c.loads[c.delivered % Math.max(1, c.loads.length)] || 'wood';
      walkTo(v, buildWalkTarget(site), 'toSite');
      return;
    }
    v.carry = null;
    const store = nearestStore(site.x, site.y);
    c.from = store.building?.type || 'castle';
    walkTo(v, store, 'toStore');
    return;
  }
  v.carry = null;
  v.kind = 7;
  if (atBuildSite(v, site)) {
    v.mode = 'atWork';
    v.path = [];
    v.walking = false;
    return;
  }
  walkTo(v, buildWalkTarget(site), 'toSite');
}

function onBuilderArrive(v, site) {
  const c = ensureBuild(site.building.build);
  if (v.mode === 'toStore') {
    v.mode = 'atStore';
    v.wait = 0.8;
    v.walking = false;
    v.kind = 4;
    return;
  }
  if (v.mode === 'toSite') {
    if (v.carry && c.delivered < c.trips) c.delivered = Math.min(c.trips, c.delivered + (isPro(v) ? 2 : 1));
    v.carry = null;
    v.walking = false;
    if (c.delivered < c.trips) {
      v.mode = 'new';
      v.wait = 0.4;
    } else {
      v.mode = 'atWork';
      v.kind = 7;
      v.wait = 0;
    }
  }
}

function updateBuilder(v, dt) {
  const site = builderSite(v);
  if (!site) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  const c = ensureBuild(site.building.build);
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toStore' || v.mode === 'toSite') {
    onBuilderArrive(v, site);
    return;
  }
  if (v.mode === 'atWork' && c.delivered >= c.trips) {
    c.workLeft = Math.max(0, c.workLeft - dt * (isPro(v) ? 3 : 1));
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) nextBuilderErrand(v);
}

function chopTile(v) {
  if (!v.job?.startsWith('chop:')) return null;
  const [x, y] = v.job.slice(5).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.chop ? t : null;
}

function updateChopper(v, dt) {
  const tile = chopTile(v);
  if (!tile) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  const c = tile.chop;
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toTree') {
    v.mode = 'atWork';
    v.kind = 6;
    v.walking = false;
    v.carry = null;
    return;
  }
  if (v.mode === 'toStore') {
    c.done = true;
    v.carry = null;
    v.job = null;
    v.mode = 'new';
    return;
  }
  if (v.mode === 'atWork') {
    c.workLeft = Math.max(0, c.workLeft - dt);
    v.kind = 6;
    v.walking = false;
    if (c.workLeft <= 0) {
      tile.terrain = 'grass';
      v.carry = 'wood';
      walkTo(v, nearestStore(tile.x, tile.y), 'toStore');
    }
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) {
    v.kind = 6;
    walkTo(v, tile, 'toTree');
  }
}

function plantTile(v) {
  if (!v.job?.startsWith('plant:')) return null;
  const [x, y] = v.job.slice(6).split(',').map(Number);
  const t = state.tiles[y]?.[x];
  return t?.sprout && t.sprout.planted === false && !t.building ? t : null;
}

function updatePlanter(v, dt) {
  const tile = plantTile(v);
  if (!tile) {
    v.job = null;
    v.mode = 'new';
    v.path = [];
    v.carry = null;
    v.wait = 0.4;
    return;
  }
  if (stepAlongPath(v, dt)) return;
  if (v.mode === 'toPlant') {
    v.mode = 'atWork';
    v.kind = 5;
    v.walking = false;
    v.carry = null;
    return;
  }
  if (v.mode === 'atWork') {
    const sp = tile.sprout;
    sp.dig = Math.max(0, (sp.dig ?? CONFIG.lumberDigWork) - dt);
    v.kind = 5;
    v.walking = false;
    if (sp.dig <= 0) {
      sp.planted = true;
      v.job = null;
      v.mode = 'new';
      v.carry = null;
      v.wait = 0.4;
    }
    return;
  }
  v.wait -= dt;
  if (v.wait <= 0) {
    v.kind = 5;
    walkTo(v, tile, 'toPlant');
  }
}

function updateVillagers(dt) {
  if (dt <= 0) return;
  jobTimer += dt;
  if (jobTimer >= 1) { jobTimer = 0; syncVillagers(); }
  for (const v of villagers) {
    // Den som tilldelas ett jobb utomhus kommer ut ur huset först
    if (v.hidden && /^(chop|plant|build):/.test(v.job || '')) v.hidden = false;
    if (v.job?.startsWith('chop:')) {
      updateChopper(v, dt);
      continue;
    }
    if (v.job?.startsWith('plant:')) {
      updatePlanter(v, dt);
      continue;
    }
    if (v.job?.startsWith('build:')) {
      updateBuilder(v, dt);
      continue;
    }
    if (v.path.length) {
      stepAlongPath(v, dt);
      if (!v.path.length) {
        const [mode, wait] = ARRIVALS[v.mode] || ['new', 1];
        v.mode = mode;
        v.wait = wait + Math.random() * 2;
        if (mode === 'delivered') v.carry = null;
        // Framme vid dörren: in i huset och väntar där (syns inte)
        v.hidden = Boolean(v.enterNext);
        v.enterNext = false;
      }
      continue;
    }
    v.wait -= dt;
    if (v.wait <= 0) {
      v.hidden = false; // kommer ut genom dörren och går vidare
      nextErrand(v);
    }
  }
  if (!state) return;
  for (const t of buildSites()) {
    const c = ensureBuild(t.building.build);
    if (c.delivered >= c.trips && c.workLeft <= 0) finishBuilding(t);
  }
  for (const t of chopSites()) {
    if (t.chop.done) finishChop(t);
  }
  updateSprouts(dt);
}

function getPopCapacity(s = state) {
  let cap = 0;
  for (let y = 0; y < CONFIG.gridSize; y++) {
    for (let x = 0; x < CONFIG.gridSize; x++) {
      const b = s.tiles[y][x].building;
      if (b && !b.build) {
        const def = BUILD_DEFS[b.type];
        cap += (def.popCap || 0) * b.level;
      }
    }
  }
  return Math.max(4, cap);
}

// === BOENDE START: HELPERS ===
// Varje färdigt bostadshus har en lista över sina boende (b.folk) och sin egen glädje (b.joy).
// s.pop är alltid summan av listorna, s.happiness och s.health är viktade medelvärden för menyn.
function homeListOf(s = state) {
  const homes = [];
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build || !HOME_TYPES[b.type]) continue;
      homes.push({ x: t.x, y: t.y, b, cap: (BUILD_DEFS[b.type].popCap || 0) * b.level });
    }
  }
  return homes;
}
function baseJoyOf(type) {
  return CONFIG.balance.baseJoy[type] ?? 55;
}
function newResident() {
  const c = CONFIG.balance.constitution;
  return { hp: CONFIG.balance.newcomerHealth, con: Math.round((Math.random() * 2 - 1) * c * 10) / 10 };
}
function joyOf(s, b) {
  if (b.joy == null) b.joy = s.happiness ?? baseJoyOf(b.type);
  return b.joy;
}
// Bostaden med ledig plats och högst glädje (eller först med plats om before är satt)
function bestHomeWithRoom(s, homes = homeListOf(s)) {
  let best = null, bestJoy = -1;
  for (const h of homes) {
    if (!h.b.folk) h.b.folk = [];
    if (h.b.folk.length >= h.cap) continue;
    const j = joyOf(s, h.b);
    if (j > bestJoy) { best = h; bestJoy = j; }
  }
  return best;
}
function syncPop(s = state, homes = homeListOf(s)) {
  if (!homes.length) return;
  let n = 0, hp = 0, joy = 0;
  for (const h of homes) {
    const f = h.b.folk || (h.b.folk = []);
    n += f.length;
    for (const r of f) hp += r.hp;
    joy += joyOf(s, h.b) * f.length;
  }
  s.pop = n;
  if (n > 0) {
    s.health = hp / n;
    s.happiness = Math.round(joy / n * 10) / 10;
  }
}
function trimUnits(s = state) {
  while ((s.units || []).length > s.pop) s.units.pop();
}
// Ny invånare flyttar in. Utan angivet hem blir det bostaden med plats och högst glädje.
function addResident(s = state, home = null) {
  const homes = homeListOf(s);
  let h = home ? homes.find(x => x.b === home.b || (x.x === home.x && x.y === home.y)) : null;
  if (h && (h.b.folk || []).length >= h.cap) h = null;
  if (!h) h = bestHomeWithRoom(s, homes);
  if (!h) return null;
  (h.b.folk || (h.b.folk = [])).push(newResident());
  syncPop(s, homes);
  return h;
}
// En invånare försvinner: ur angivet hem, annars slumpvis bland alla
function removeResident(s = state, home = null) {
  const homes = homeListOf(s).filter(h => (h.b.folk || []).length > 0);
  let pool = home ? homes.filter(h => h.b === home.b) : [];
  if (!pool.length) pool = homes;
  if (!pool.length) return false;
  const total = pool.reduce((n, h) => n + h.b.folk.length, 0);
  let pick = Math.floor(Math.random() * total);
  for (const h of pool) {
    if (pick < h.b.folk.length) { h.b.folk.splice(pick, 1); break; }
    pick -= h.b.folk.length;
  }
  syncPop(s);
  return true;
}
// Fördelar saknade invånare på bostäderna och tar bort överskott. Gamla sparfiler har bara s.pop.
function recalcPop(s = state) {
  if (!s.castle) return;
  const homes = homeListOf(s);
  if (!homes.length) {
    const cap = getPopCapacity(s);
    if (s.pop > cap) s.pop = cap;
    return;
  }
  let have = 0;
  for (const h of homes) {
    if (!h.b.folk) h.b.folk = [];
    have += h.b.folk.length;
  }
  // Först den som inte får plats: boende utöver bostadens kapacitet flyttar till ett hem med plats
  for (const h of homes) {
    while (h.b.folk.length > h.cap) {
      const r = h.b.folk.pop();
      const to = bestHomeWithRoom(s, homes.filter(x => x !== h));
      if (to) to.b.folk.push(r);
    }
  }
  have = homes.reduce((n, h) => n + h.b.folk.length, 0);
  // s.pop ensam (nytt rike eller gammal fil) fylls på: hälsa från sparad hälsa, glädje från sparad glädje
  const want = Math.min(Math.max(0, s.pop || 0), getPopCapacity(s));
  while (have < want) {
    const h = bestHomeWithRoom(s, homes);
    if (!h) break;
    h.b.folk.push({ hp: s.health ?? CONFIG.balance.newcomerHealth, con: newResident().con });
    have++;
  }
  syncPop(s, homes);
}
// === BOENDE END: HELPERS ===

function soilGrade(tile) {
  return tile && tile.terrain !== 'water' ? (tile.soil ?? 1) : 0;
}
function soilBonus(tile) {
  return [0, 2, 4][soilGrade(tile)] || 0;
}
function soilName(tile) {
  return ['Mager jord', 'Vanlig jord', 'Bördig jord'][soilGrade(tile)] || 'Jord';
}

function neighbors(x, y) {
  const out = [];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < CONFIG.gridSize && ny < CONFIG.gridSize) {
      out.push(state.tiles[ny][nx]);
    }
  }
  return out;
}
function auraRangeOf(b) {
  const type = b?.type || b;
  const lvl = b?.level || 1;
  const base = BUILD_DEFS[type]?.auraRange;
  if (!base) return 0;
  return base + (lvl - 1) * 0.4;
}
function inAuraOf(tx, ty, tType, tRot, ax, ay, auraB) {
  const range = auraRangeOf(auraB);
  if (!range) return false;
  for (const [hx, hy] of footprint(tx, ty, tType, tRot || 0)) {
    for (const [cx, cy] of footprint(ax, ay, auraB.type, auraB.rot || 0)) {
      if (Math.hypot(hx - cx, hy - cy) <= range) return true;
    }
  }
  return false;
}
function listWells(s) {
  const wells = [];
  for (const row of s.tiles) {
    for (const t of row) {
      if (t.building?.type === 'well' && !t.building.build) wells.push(t);
    }
  }
  return wells;
}
function wellsCovering(wells, x, y, type = 'farm', rot = 0) {
  let n = 0;
  for (const w of wells) {
    if (inAuraOf(x, y, type, rot, w.x, w.y, w.building)) n++;
  }
  return n;
}
function auraHomeStats(s, x, y, b) {
  let reached = 0, all = 0;
  for (const row of s.tiles) {
    for (const t of row) {
      const tb = t.building;
      if (!tb || tb.build || !HOME_TYPES[tb.type]) continue;
      all++;
      if (inAuraOf(t.x, t.y, tb.type, tb.rot, x, y, b)) reached++;
    }
  }
  return { reached, all };
}
function auraFarmCount(s, x, y, b) {
  let n = 0;
  for (const row of s.tiles) {
    for (const t of row) {
      const tb = t.building;
      if (!tb || tb.build || tb.type !== 'farm') continue;
      if (inAuraOf(t.x, t.y, 'farm', 0, x, y, b)) n++;
    }
  }
  return n;
}
function serviceAuraDeltas(s, wf) {
  const sources = { church: [], tavern: [], market: [], bakery: [], manor: [], cathedral: [], park: [] };
  const homes = [];
  for (const row of s.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      if (HOME_TYPES[b.type]) {
        homes.push({ x: t.x, y: t.y, b, cap: (BUILD_DEFS[b.type].popCap || 0) * b.level });
      }
      if (HAPPY_AURA[b.type] == null) continue;
      const scale = JOBS[b.type] ? jobScale(wf, t.x, t.y, b) : 1;
      if (JOBS[b.type] && scale <= 0) continue;
      const lvlMult = 1 + (b.level - 1) * 0.45;
      sources[b.type].push({ x: t.x, y: t.y, b, strength: HAPPY_AURA[b.type] * lvlMult * scale });
    }
  }
  let happy = 0;
  const perHome = [];
  const totalCap = homes.reduce((n, h) => n + h.cap, 0);
  // Varje bostad inom räckvidd av en bemannad glädjebyggnad får hela dess bonus, utan utspädning.
  // Bara den starkaste byggnaden av varje typ räknas per bostad, så ingen dubbelbonus.
  if (totalCap) {
    for (const home of homes) {
      const share = home.cap / totalCap;
      let local = 0;
      const parts = {};
      for (const type of Object.keys(sources)) {
        let best = 0;
        for (const src of sources[type]) {
          if (src.strength > best && inAuraOf(home.x, home.y, home.b.type, home.b.rot, src.x, src.y, src.b)) best = src.strength;
        }
        local += best;
        if (best > 0) parts[type] = best;
      }
      happy += local * share;
      perHome.push({ x: home.x, y: home.y, b: home.b, happy: local, health: 0, parts });
    }
  }
  // Brunnar: varje bostad får hälsa av den bästa brunnen inom räckhåll (inte av alla)
  let health = 0;
  const wells = listWells(s);
  if (totalCap && wells.length) {
    for (const home of homes) {
      let best = 0;
      for (const w of wells) {
        const lvlMult = 1 + (w.building.level - 1) * 0.45;
        if (CONFIG.balance.wellHealth * lvlMult > best && inAuraOf(home.x, home.y, home.b.type, home.b.rot, w.x, w.y, w.building)) best = CONFIG.balance.wellHealth * lvlMult;
      }
      health += best * home.cap / totalCap;
      const ph = perHome.find(p => p.b === home.b);
      if (ph) ph.health = best;
    }
  }
  // happy och health är kapacitetsviktade medel (som förr). perHome har varje bostads egna bidrag.
  return { happy, health, perHome };
}

function getAdjacencyBonusText(buildId, x, y) {
  const adj = neighbors(x, y);
  const notes = [];
  if (buildId === 'farm') {
    let mills = 0, water = 0;
    for (const nb of adj) {
      if (nb.building && !nb.building.build && nb.building.type === 'mill') mills++;
      if (nb.terrain === 'water') water++;
    }
    if (mills > 0) notes.push(`+${mills * 3} vete intill väderkvarn`);
    if (water > 0) notes.push(`+${water * 2} vete intill vatten`);
    const wellN = state ? wellsCovering(listWells(state), x, y) : 0;
    if (wellN > 0) notes.push(`+${wellN * 2} vete från ${wellN} brunn`);
    const soil = soilBonus(state.tiles[y][x]);
    if (soil > 0) notes.push(`+${soil} vete på ${soilName(state.tiles[y][x]).toLowerCase()}`);
    else notes.push(soilName(state.tiles[y][x]));
  } else if (buildId === 'mill') {
    let farms = 0;
    for (const nb of adj) {
      if (nb.building && !nb.building.build && nb.building.type === 'farm') farms++;
    }
    if (farms > 0) notes.push(`Stärker ${farms} veteåker`);
  // === KRONA-STAD START: ADJACENCY ===
  } else if (buildId === 'harbor') {
    const cells = footprint(x, y, 'harbor', pendingBuildRot);
    const water = cells.some(([cx, cy]) => neighbors(cx, cy).some(nb => nb.terrain === 'water' || nb.terrain === 'bridge'));
    const sand = cells.some(([cx, cy]) => state.tiles[cy]?.[cx]?.terrain === 'sand')
      || cells.some(([cx, cy]) => neighbors(cx, cy).some(nb => nb.terrain === 'sand'));
    if (water) notes.push('Intill vatten');
    if (sand) notes.push('Strandläge: lätt lastning');
  // === KRONA-STAD END: ADJACENCY ===
  } else if (isWallType(buildId)) {
    let walls = 0;
    for (const nb of adj) if (nb.building && (isWallType(nb.building.type) || nb.building.type === 'tower' || nb.building.type === 'castle')) walls++;
    if (walls > 0) notes.push(`Kopplar ihop med ${walls} mur/torn`);
  } else if (buildId === 'road') {
    let roads = 0;
    for (const nb of adj) if (nb.building && (nb.building.type === 'road' || nb.building.type === 'castle')) roads++;
    if (roads > 0) notes.push(`Ansluter till ${roads} väg/port`);
  } else if (buildId === 'ironmine') {
    notes.push(hasTerrainNeighbor(x, y, 'ironhill') ? 'Intill järnberg' : 'Måste stå intill järnberg');
  } else if (buildId === 'lumber') {
    notes.push(hasTerrainInRange(x, y, 'forest') ? `Skog inom ${CONFIG.lumberRange} rutor` : `Kräver skog inom ${CONFIG.lumberRange} rutor`);
  }

  const text = notes.length > 0 ? `Effekt och bonus: ${notes.join(' · ')}` : BUILD_DEFS[buildId].shortDesc;
  return JOBS[buildId] && getWorkforce().free < JOBS[buildId] ? `Obs: för få lediga invånare, bygg hus. ${text}` : text;
}

/**
 * Beräknar exakt nuvarande effekt för en byggnad på en given ruta (x, y)
 * vid en vald nivå (`overrideLevel`), inklusive grannar och anslutna kullerstensvägar.
 */
// === KRONA-JARN START: TOOL_MULT ===
const JARN_TOOL_TYPES = { farm: 1, lumber: 1, quarry: 1, charcoal: 1, ironmine: 1, fishery: 1, orchard: 1, pasture: 1 };
function jarnToolMult(s, type) {
  return (s && s.tools > 0 && JARN_TOOL_TYPES[type]) ? 1.25 : 1;
}
function lumberModeOf(b) {
  return b?.lumberMode === 'clear' ? 'clear' : 'cycle';
}
function lumberSeasonWood(s, b, lvlMult, season, scaleMult) {
  let wood = Math.round(5 * lvlMult * Math.max(0.5, season.harvestMult) * scaleMult * jarnToolMult(s, 'lumber'));
  if (lumberModeOf(b) === 'clear') wood = Math.round(wood * CONFIG.lumberClearMult);
  return wood;
}
// === KRONA-JARN END: TOOL_MULT ===
function getBuildingTileEffect(x, y, overrideLevel = null, s = state) {
  const tile = s.tiles[y][x];
  const b = tile.building;
  if (!b) return null;

  const lvl = overrideLevel || b.level;
  const def = BUILD_DEFS[b.type];
  const season = CONFIG.seasons[s.seasonIdx % CONFIG.seasons.length];
  const lvlMult = 1 + (lvl - 1) * 0.45;
  const adj = neighbors(x, y);

  // Efter uppgradering visas full bemanning, annars de som faktiskt jobbar där nu
  const cap = jobCap({ type: b.type, level: lvl });
  const got = !cap ? 0 : lvl !== b.level ? cap : (getWorkforce(s).staffed.get(`${x},${y}`) || 0);
  const scale = cap ? got / cap : 1;
  const scaleMult = b.type === 'tower' ? 1 : scale;
  const maxHp = Math.round(def.maxHp * (1 + (lvl - 1) * 0.35));

  const lines = [];
  const synergi = [];
  // === KRONA-JARN START: TOOL_SYNERGY ===
  if (jarnToolMult(s, b.type) > 1) synergi.push('Verktyg ger +25 %');
  // === KRONA-JARN END: TOOL_SYNERGY ===

  if (b.type === 'castle') {
    const popC = (def.popCap || 6) * lvl;
    const range = (4.2 + (lvl - 1) * 0.7).toFixed(1);
    lines.push(`+${popC} folkplats`);
    lines.push(`Tornen skjuter ${9 * lvl} pilskada · Räckvidd ${range} rutor`);
    lines.push(`Litet lager: ${STORE_CAP.castle.wood * lvl} av varje resurs`);
  } else if (b.type === 'treasury') {
    const tax = taxInfo(s.taxRate);
    lines.push(`Skatt: +${goods(s.pop * tax.goldPerPop)} guld/årstid · Förvarar ${STORE_CAP.treasury.gold * lvl} guld`);
  } else if (b.type === 'lodge') {
    const n = jobCap({ type: 'lodge', level: lvl });
    lines.push(`${n} yrkesbyggare · bär dubbelt och bygger tre gånger så fort`);
  } else if (b.type === 'warehouse') {
    lines.push(`Plats för ${STORE_CAP.warehouse.wood * lvl} trä och ${STORE_CAP.warehouse.stone * lvl} sten, plus järn, träkol och smide`);
  // === NYA-BYGGNADER START: TILE_EFFECT_STORES ===
  } else if (b.type === 'bigwarehouse') {
    lines.push(`Plats för ${STORE_CAP.bigwarehouse.wood * lvl} trä och ${STORE_CAP.bigwarehouse.stone * lvl} sten, plus järn, träkol och smide`);
  } else if (b.type === 'biggranary') {
    lines.push(`Plats för ${STORE_CAP.biggranary.wheat * lvl} vete, ${STORE_CAP.biggranary.bread * lvl} bröd, ${STORE_CAP.biggranary.beer * lvl} öl och ${STORE_CAP.biggranary.fish * lvl} fisk, äpplen och kött (färskt surnar)`);
  } else if (b.type === 'smokehouse' || b.type === 'saltcellar') {
    lines.push(`Bevarar ${STORE_CAP[b.type].fish * lvl} fisk, ${STORE_CAP[b.type].apples * lvl} äpplen och ${STORE_CAP[b.type].meat * lvl} kött. Det som ligger här surnar inte`);
  // === NYA-BYGGNADER END: TILE_EFFECT_STORES ===
  } else if (b.type === 'granary') {
    // === KRONA-MAT START: GRANARY_TEXT ===
    lines.push(`Plats för ${STORE_CAP.granary.wheat * lvl} vete, ${STORE_CAP.granary.bread * lvl} bröd, ${STORE_CAP.granary.fish * lvl} fisk, ${STORE_CAP.granary.apples * lvl} äpplen, ${STORE_CAP.granary.meat * lvl} kött och ${STORE_CAP.granary.beer * lvl} öl`);
    // === KRONA-MAT END: GRANARY_TEXT ===
  } else if (b.type === 'barracks') {
    lines.push('Här värvar du soldater');
  } else if (b.type === 'house' || b.type === 'townhouse') {
    const popC = (def.popCap || 4) * lvl;
    lines.push(`+${popC} invånarplats`);
  } else if (b.type === 'manor') {
    const homes = auraHomeStats(s, x, y, { type: 'manor', level: lvl, rot: b.rot });
    lines.push(`+${def.popCap * lvl} invånarplats · +${goods(Math.round(4 * (1 + (lvl - 1) * 0.45) * scaleMult))} guld/årstid · +${perSeason(0.4)} glädje inom ${auraRangeOf({ type: 'manor', level: lvl }).toFixed(1)} rutor (${homes.reached} bostäder)`);
  } else if (b.type === 'farm') {
    let bonus = soilBonus(tile);
    if (bonus) synergi.push(`+${goods(bonus)} vete från ${soilName(tile).toLowerCase()}`);
    let mills = 0, water = 0;
    for (const nb of adj) {
      if (nb.terrain === 'water') { bonus += 2; water++; }
      if (nb.building && !nb.building.build && nb.building.type === 'mill') { bonus += 3; mills++; }
    }
    const wellN = wellsCovering(listWells(s), x, y);
    bonus += wellN * 2;
    const w = Math.round((4 + bonus) * lvlMult * harvestOf('wheat', season) * scaleMult * jarnToolMult(s, 'farm'));
    lines.push(`+${goods(w)} vete/årstid (${season.name})`);
    if (mills > 0) synergi.push(`+${goods(mills * 3)} vete från ${mills} väderkvarn`);
    if (water > 0) synergi.push(`+${goods(water * 2)} vete från ${water} vattenruta`);
    if (wellN > 0) synergi.push(`+${goods(wellN * 2)} vete från ${wellN} brunn`);
  } else if (b.type === 'mill') {
    let nearFarms = 0;
    for (const nb of adj) {
      if (nb.building && !nb.building.build && nb.building.type === 'farm') nearFarms++;
    }
    const w = Math.round((2 + nearFarms * 2) * lvlMult * harvestOf('wheat', season) * scaleMult);
    lines.push(`+${goods(w)} vete/årstid · Höjer skörden hos intilliggande åkrar`);
    if (nearFarms > 0) synergi.push(`Stärker ${nearFarms} intilliggande veteåker`);
  } else if (b.type === 'bakery') {
    const reqWheat = Math.max(1, Math.round(10 * lvlMult * scale));
    const outBread = Math.round(15 * lvlMult * scaleMult);
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`-${goods(reqWheat)} vete → +${goods(outBread)} bröd/årstid · +${perSeason(0.4 * scale)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder)`);
  // === KRONA-MAT START: TILE_EFFECT ===
  } else if (b.type === 'fishery') {
    const fish = Math.round(4 * lvlMult * harvestOf('fish', season) * scaleMult);
    lines.push(`+${goods(fish)} fisk/årstid (${season.name})`);
  } else if (b.type === 'orchard') {
    const apples = Math.round(4 * lvlMult * harvestOf('apples', season) * scaleMult);
    lines.push(`+${goods(apples)} äpplen/årstid (${season.name})`);
  } else if (b.type === 'pasture') {
    const meat = Math.round(2 * lvlMult * harvestOf('meat', season) * scaleMult);
    lines.push(`+${goods(meat)} kött/årstid (${season.name}) · +${perSeason(0.3 * scale)} glädje`);
  } else if (b.type === 'well') {
    const homes = auraHomeStats(s, x, y, b);
    const farms = auraFarmCount(s, x, y, b);
    lines.push(`Rent vatten inom ${auraRangeOf(b).toFixed(1)} rutor · ${homes.reached} bostäder hälsa · ${farms} åkrar +${goods(2)} vete var`);
  // === KRONA-MAT END: TILE_EFFECT ===
  } else if (b.type === 'lumber') {
    const wood = lumberSeasonWood(s, b, lvlMult, season, scaleMult);
    const mode = lumberModeOf(b);
    lines.push(mode === 'clear'
      ? `+${goods(wood)} trä/årstid · bara fäller inom ${CONFIG.lumberRange} rutor`
      : `+${goods(wood)} trä/årstid · fäller och planterar inom ${CONFIG.lumberRange} rutor`);
  } else if (b.type === 'quarry') {
    const stone = Math.round(3 * lvlMult * scaleMult * jarnToolMult(s, b.type));
    lines.push(`+${goods(stone)} sten/årstid`);
  // === KRONA-JARN START: TILE_EFFECT ===
  } else if (b.type === 'charcoal') {
    const reqWood = Math.max(1, Math.round(4 * lvlMult * scale));
    const out = Math.round(3 * lvlMult * scaleMult * jarnToolMult(s, 'charcoal'));
    lines.push(`-${goods(reqWood)} trä → +${goods(out)} träkol/årstid`);
  } else if (b.type === 'ironmine') {
    const iron = Math.round(2 * lvlMult * scaleMult * jarnToolMult(s, 'ironmine'));
    lines.push(`+${goods(iron)} järn/årstid`);
  } else if (b.type === 'smithy') {
    const craft = b.craft || 'tools';
    const reqIron = Math.max(1, Math.round(2 * lvlMult * scale));
    const reqCoal = Math.max(1, Math.round(2 * lvlMult * scale));
    const out = Math.round(3 * lvlMult * scaleMult);
    const names = { tools: 'verktyg', weapons: 'vapen', armor: 'rustning' };
    lines.push(`-${goods(reqIron)} järn −${goods(reqCoal)} träkol → +${goods(out)} ${names[craft] || 'verktyg'}/årstid`);
  // === KRONA-JARN END: TILE_EFFECT ===
  } else if (b.type === 'tavern') {
    const g = Math.round(5 * lvlMult * scaleMult);
    const h = 1.2 * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${goods(g)} guld/årstid · +${perSeason(h)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder)`);
  // === KRONA-STAD START: TILE_EFFECT ===
  } else if (b.type === 'market') {
    const h = 0.9 * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder) · Fest för 15 guld`);
  } else if (b.type === 'brewery') {
    const reqWheat = Math.max(1, Math.round(5 * lvlMult * scale));
    const outBeer = Math.round(4 * lvlMult * scaleMult);
    lines.push(`-${goods(reqWheat)} vete → +${goods(outBeer)} öl/årstid`);
  } else if (b.type === 'church') {
    const h = 2.2 * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder)`);
  // === NYA-BYGGNADER START: TILE_EFFECT_CULTURE ===
  } else if (b.type === 'cathedral') {
    const h = 5.5 * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder)`);
  } else if (b.type === 'park') {
    const h = 0.6 * lvlMult;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} glädje inom ${auraRangeOf(b).toFixed(1)} rutor (${homes.reached} bostäder)`);
  // === NYA-BYGGNADER END: TILE_EFFECT_CULTURE ===
  } else if (b.type === 'infirmary') {
    const hp = 1.4 * lvlMult * scale;
    lines.push(`+${perSeason(hp)} hälsa/årstid · färre dödsfall`);
  } else if (b.type === 'harbor') {
    lines.push('Köp och sälj varor. Inget guld per årstid.');
    const cells = footprint(x, y, 'harbor', b.rot);
    if (cells.some(([cx, cy]) => s.tiles[cy]?.[cx]?.terrain === 'sand')) synergi.push('Strandläge: lätt lastning');
  // === KRONA-STAD END: TILE_EFFECT ===
  } else if (b.type === 'tower') {
    const dmg = 22 * lvl;
    const range = (3.6 + (lvl - 1) * 0.7).toFixed(1);
    lines.push(`${dmg} pilskada · Räckvidd ${range} rutor · Underhåll ${goods(2)} guld/årstid`);
  } else if (b.type === 'wall') {
    lines.push(`Skyddsmur med ${maxHp} HP`);
  } else if (b.type === 'woodwall') {
    lines.push(`Trämur med ${maxHp} HP · kan byggas om till stenmur`);
  } else if (b.type === 'road') {
    let conn = 0;
    for (const nb of adj) if (nb.building && (nb.building.type === 'road' || nb.building.type === 'castle')) conn++;
    lines.push(getRoadLinked(s).has(`${x},${y}`) ? 'Leder till borgen' : 'Leder inte till borgen än');
    if (lvl > 1) lines.push('Folk går snabbare och vägen tål mer');
  }

  // === BALANS START: TILE_CAP ===
  if (b.type === 'infirmary') lines.push(`Räcker till ${Math.round(26 * lvlMult * scale)} invånare`);
  // === BALANS END: TILE_CAP ===
  if (UPKEEP[b.type]) lines.push(`Underhåll ${goods(UPKEEP[b.type])} guld/årstid`);
  let summary = lines.join(' · ');
  if (cap) {
    if (lvl !== b.level) summary = `Med ${cap} arbetare: ${summary}`;
    else if (!got) summary = `Står still: 0/${cap} arbetare`;
    else if (got < cap) summary = `${got}/${cap} arbetare · ${summary}`;
  }
  return {
    level: lvl,
    maxHp,
    summary,
    synergyText: synergi.length > 0 ? synergi.join(' · ') : 'Inga extra grannsynergier på denna ruta'
  };
}

function spawnFloatingText(gx, gy, text, color = '#fef08a') {
  floatingTexts.push({
    gx: gx + 0.5,
    gy: gy + 0.5,
    text,
    color,
    life: 1.45,
    maxLife: 1.45,
    rise: 0
  });
}

let econMemo = null;
function computeEconomy(s = state) {
  const now = performance.now();
  if (econMemo && econMemo.s === s && econMemo.turn === s.turn && now - econMemo.at < 250) return econMemo.value;
  const season = CONFIG.seasons[s.seasonIdx % CONFIG.seasons.length];
  const tax = taxInfo(s.taxRate);

  let goldInc = 0;
  let goldExp = (s.units || []).length * UNIT_UPKEEP;
  const wf = getWorkforce(s);
  const { idle } = wf;
  // Skatt kommer bara in om det finns en skattkammare med någon som jobbar där
  const collecting = s.tiles.flat().some(t => t.building?.type === 'treasury' && !t.building.build && (wf.staffed.get(`${t.x},${t.y}`) || 0) > 0);
  if (collecting) goldInc = s.pop * tax.goldPerPop;
  let wheatInc = 0;
  let wheatUsed = 0;
  let breadInc = 0;
  let breadUsed = 0;
  // === KRONA-MAT START: ECON_VARS ===
  let fishInc = 0, applesInc = 0, meatInc = 0;
  let fishUsed = 0, applesUsed = 0, meatUsed = 0;
  let healthDelta = 0;
  let healMult = 1;
  let infirmCap = 0; // BALANS: sjukstugor räcker till ett visst antal invånare
  const satietyNeed = s.pop * 0.45 * season.needMult * OUTPUT;
  // === KRONA-MAT END: ECON_VARS ===
  let woodInc = 0;
  let stoneInc = 0;
  let happyDelta = tax.happyDelta;
  const taxGold = goldInc;
  const yields = [];   // vad varje byggnad faktiskt producerar denna tur
  const bakeries = []; // bakar efter att all veteskörd är räknad
  // === KRONA-STAD START: ECON_STATE ===
  const breweries = [];
  let beerInc = 0;
  let beerUsed = 0;
  // === KRONA-STAD END: ECON_STATE ===
  // === KRONA-JARN START: ECON_LISTS ===
  const charcoals = [];
  const smithies = [];
  let ironInc = 0, ironUsed = 0;
  let charcoalInc = 0, charcoalUsed = 0;
  let toolsInc = 0, toolsUsed = 0;
  let weaponsInc = 0, armorInc = 0;
  let toolWork = false;
  let woodUsed = 0;
  // === KRONA-JARN END: ECON_LISTS ===
  const addYield = (x, y, amount, unit, color) => {
    const n = Math.round(amount * OUTPUT);
    if (n > 0) yields.push({ x, y, text: `+${n} ${unit}`, color });
  };

  // === KRONA-MAT START: BREAD_HAPPY_MOVED ===
  // Brödglädje räknas efter rätterna (nedan), så fisk/äpple/kött kan ersätta bröd.
  // === KRONA-MAT END: BREAD_HAPPY_MOVED ===

  if (season.id === 'winter') happyDelta -= 0.8;
  if (season.id === 'spring') happyDelta += 0.3;
  const wells = listWells(s);

  for (let y = 0; y < CONFIG.gridSize; y++) {
    for (let x = 0; x < CONFIG.gridSize; x++) {
      const t = s.tiles[y][x];
      const b = t.building;
      if (!b || b.build) continue;
      const scale = jobScale(wf, x, y, b);
      if (JOBS[b.type] && scale <= 0) continue;
      const lvlMult = 1 + (b.level - 1) * 0.45;
      const adj = neighbors(x, y);
      const scaleMult = scale;
      goldExp += UPKEEP[b.type] || 0; // BALANS: underhåll för byggnader som har folk i tjänst

      if (b.type === 'manor') {
        const g = collecting ? Math.round(4 * lvlMult * scaleMult) : 0;
        goldInc += g;
        addYield(x, y, g, 'guld', '#fbbf24');
      } else if (b.type === 'farm') {
        let bonus = soilBonus(t);
        for (const nb of adj) {
          if (nb.terrain === 'water') bonus += 2;
          if (nb.building && !nb.building.build && nb.building.type === 'mill') bonus += 3;
        }
        bonus += wellsCovering(wells, x, y) * 2;
        const w = Math.round((4 + bonus) * lvlMult * harvestOf('wheat', season) * scaleMult * jarnToolMult(s, 'farm'));
        wheatInc += w;
        if (w) toolWork = true;
        addYield(x, y, w, 'vete', '#fde047');
      } else if (b.type === 'mill') {
        let nearFarms = 0;
        for (const nb of adj) {
          if (nb.building && !nb.building.build && nb.building.type === 'farm') nearFarms++;
        }
        const w = Math.round((2 + nearFarms * 2) * lvlMult * harvestOf('wheat', season) * scaleMult);
        wheatInc += w;
        addYield(x, y, w, 'vete', '#fde047');
      } else if (b.type === 'bakery') {
        const reqWheat = Math.max(1, Math.round(10 * lvlMult * scale));
        bakeries.push({ x, y, reqWheat, fullBread: 15 * lvlMult * scaleMult });
      // === KRONA-MAT START: ECON_BUILDINGS ===
      } else if (b.type === 'fishery') {
        const fish = Math.round(4 * lvlMult * harvestOf('fish', season) * scaleMult);
        fishInc += fish;
        addYield(x, y, fish, 'fisk', '#7dd3fc');
      } else if (b.type === 'orchard') {
        const apples = Math.round(4 * lvlMult * harvestOf('apples', season) * scaleMult);
        applesInc += apples;
        addYield(x, y, apples, 'äpplen', '#f87171');
      } else if (b.type === 'pasture') {
        const meat = Math.round(2 * lvlMult * harvestOf('meat', season) * scaleMult);
        meatInc += meat;
        addYield(x, y, meat, 'kött', '#fda4af');
        happyDelta += 0.3 * scale;
      // === KRONA-MAT END: ECON_BUILDINGS ===
      } else if (b.type === 'lumber') {
        const wood = lumberSeasonWood(s, b, lvlMult, season, scaleMult);
        woodInc += wood;
        if (wood) toolWork = true;
        addYield(x, y, wood, 'trä', '#fdba74');
      } else if (b.type === 'quarry') {
        const stone = Math.round(3 * lvlMult * scaleMult * jarnToolMult(s, 'quarry'));
        stoneInc += stone;
        if (stone) toolWork = true;
        addYield(x, y, stone, 'sten', '#e2e8f0');
      // === KRONA-JARN START: COMPUTE ===
      } else if (b.type === 'charcoal') {
        const reqWood = Math.max(1, Math.round(4 * lvlMult * scale));
        charcoals.push({ x, y, reqWood, fullOut: 3 * lvlMult * scaleMult * jarnToolMult(s, 'charcoal') });
      } else if (b.type === 'ironmine') {
        const iron = Math.round(2 * lvlMult * scaleMult * jarnToolMult(s, 'ironmine'));
        ironInc += iron;
        if (iron) toolWork = true;
        addYield(x, y, iron, 'järn', '#fb923c');
      } else if (b.type === 'smithy') {
        smithies.push({
          x, y,
          craft: b.craft || 'tools',
          reqIron: Math.max(1, Math.round(2 * lvlMult * scale)),
          reqCoal: Math.max(1, Math.round(2 * lvlMult * scale)),
          fullOut: 3 * lvlMult * scaleMult
        });
      // === KRONA-JARN END: COMPUTE ===
      } else if (b.type === 'tavern') {
        const g = Math.round(5 * lvlMult * scaleMult);
        goldInc += g;
        addYield(x, y, g, 'guld', '#fbbf24');
      // === KRONA-STAD START: COMPUTE ===
      } else if (b.type === 'brewery') {
        const reqWheat = Math.max(1, Math.round(5 * lvlMult * scale));
        breweries.push({ x, y, reqWheat, fullBeer: 4 * lvlMult * scaleMult });
      } else if (b.type === 'infirmary') {
        infirmCap += 26 * lvlMult * scale;
        healMult = 0.25;
      } else if (b.type === 'harbor') {
        // bara handel, inget guld
      // === KRONA-STAD END: COMPUTE ===
      } else if (b.type === 'tower') {
        goldExp += 2;
      }
    }
  }
  // Lön: kostar guld per arbetare och ger gladare folk. Tom kassa betyder utebliven lön.
  let wageCost = 0, wageHappy = 0, unpaidWorkers = 0;
  {
    const paid = wagesPaid(s);
    const addWage = (id, n, mult) => {
      const lvl = wageLevel(s, id);
      if (!lvl || !n) return;
      if (!paid) { unpaidWorkers += n; return; }
      wageCost += n * WAGE_LEVELS[lvl].cost * mult;
      wageHappy += n * WAGE_LEVELS[lvl].happy;
    };
    for (const g of JOB_GROUP_DEFS) {
      if (!WAGE_GROUPS.has(g.id)) continue;
      let n = 0;
      for (const t of groupBuildings(s, g)) n += wf.staffed.get(`${t.x},${t.y}`) || 0;
      addWage(g.id, n, 1);
    }
    addWage('soldier', (s.units || []).length, SOLDIER_WAGE_MULT);
    happyDelta += wageHappy / Math.max(1, s.pop);
    happyDelta -= 0.5 * Math.min(1, unpaidWorkers / Math.max(1, s.pop));
    goldExp += wageCost;
  }
  // Tjänster och brunnar är lokala: varje bostad får sina egna bidrag (se homeTargets nedan)
  const aura = serviceAuraDeltas(s, wf);

  goldInc *= OUTPUT;
  goldExp *= OUTPUT;
  wheatInc *= OUTPUT;
  woodInc *= OUTPUT;
  stoneInc *= OUTPUT;
  // === KRONA-MAT START: ECON_SCALE ===
  fishInc *= OUTPUT;
  applesInc *= OUTPUT;
  meatInc *= OUTPUT;
  ironInc *= OUTPUT;
  // === KRONA-MAT END: ECON_SCALE ===

  // Bagerierna delar på samma vetelager; räcker det inte bakas det mindre
  let wheatLeft = s.wheat + wheatInc;
  for (const bk of bakeries) {
    const need = bk.reqWheat * OUTPUT;
    const used = Math.min(need, wheatLeft);
    wheatLeft -= used;
    wheatUsed += used;
    const share = bk.fullBread * used / need;
    breadInc += share * OUTPUT;
    addYield(bk.x, bk.y, share, 'bröd', '#4ade80');
  }
  // === KRONA-STAD START: BEER_COOK ===
  for (const br of breweries) {
    const need = br.reqWheat * OUTPUT;
    const used = Math.min(need, wheatLeft);
    wheatLeft -= used;
    wheatUsed += used;
    const share = need > 0 ? br.fullBeer * used / need : 0;
    beerInc += share * OUTPUT;
    addYield(br.x, br.y, share, 'öl', '#b45309');
  }
  if ((s.beer || 0) + beerInc > 0) {
    beerUsed = Math.min((s.beer || 0) + beerInc, s.pop * 0.05 * OUTPUT);
    if (beerUsed > 0) happyDelta += 0.45;
  }
  // === KRONA-STAD END: BEER_COOK ===
  // === KRONA-JARN START: COMPUTE_CONVERT ===
  let woodLeft = (s.wood || 0) + woodInc;
  for (const ck of charcoals) {
    const need = ck.reqWood * OUTPUT;
    const used = Math.min(need, woodLeft);
    woodLeft -= used;
    woodUsed += used;
    const share = need ? ck.fullOut * used / need : 0;
    charcoalInc += share * OUTPUT;
    if (share) toolWork = true;
    addYield(ck.x, ck.y, share, 'träkol', '#a8a29e');
  }
  let ironLeft = (s.iron || 0) + ironInc;
  let charcoalLeft = (s.charcoal || 0) + charcoalInc;
  for (const sm of smithies) {
    const needI = sm.reqIron * OUTPUT;
    const needC = sm.reqCoal * OUTPUT;
    const share = Math.min(1, needI ? ironLeft / needI : 1, needC ? charcoalLeft / needC : 1);
    const usedI = needI * share;
    const usedC = needC * share;
    ironLeft -= usedI;
    charcoalLeft -= usedC;
    ironUsed += usedI;
    charcoalUsed += usedC;
    const made = sm.fullOut * share;
    const madeOut = made * OUTPUT;
    if (sm.craft === 'weapons') weaponsInc += madeOut;
    else if (sm.craft === 'armor') armorInc += madeOut;
    else toolsInc += madeOut;
    addYield(sm.x, sm.y, made, sm.craft === 'weapons' ? 'vapen' : sm.craft === 'armor' ? 'rustning' : 'verktyg', '#cbd5e1');
  }
  if ((s.tools || 0) > 0 && toolWork) toolsUsed = 1 / CONFIG.seasonDays;
  // === BALANS START: HEAT ===
  // På vintern går ved åt till värme. Räcker inte veden fryser folk.
  const B = CONFIG.balance;
  let heatNeed = 0, heatShort = false;
  if (season.id === 'winter' && s.pop > 0) {
    heatNeed = s.pop * B.heatPerPop * OUTPUT;
    const used = Math.min(heatNeed, Math.max(0, woodLeft));
    woodLeft -= used;
    woodUsed += used;
    heatShort = used < heatNeed - 1e-9;
  }
  // === BALANS END: HEAT ===
  // === KRONA-JARN END: COMPUTE_CONVERT ===
  yields.sort((a, b) => a.y - b.y || a.x - b.x);

  // === KRONA-MAT START: FOOD_MEALS ===
  let remain = satietyNeed;
  const takeMeal = (stock, inc, fill) => {
    const avail = Math.max(0, stock || 0) + Math.max(0, inc);
    const takeFill = Math.min(remain, avail * fill);
    remain -= takeFill;
    return fill ? takeFill / fill : 0;
  };
  breadUsed = takeMeal(s.bread, breadInc, CONFIG.breadFill);
  applesUsed = takeMeal(s.apples, applesInc, 1);
  fishUsed = takeMeal(s.fish, fishInc, 1);
  meatUsed = takeMeal(s.meat, meatInc, 2);
  const hasBread = (s.bread || 0) > 0 || breadInc > 0;
  const hasFruit = (s.apples || 0) > 0 || applesInc > 0;
  const hasProtein = (s.fish || 0) > 0 || (s.meat || 0) > 0 || fishInc > 0 || meatInc > 0;
  const dishes = (hasBread ? 1 : 0) + (hasFruit ? 1 : 0) + (hasProtein ? 1 : 0);
  if (dishes === 0) {
    healthDelta -= 7.5;
    happyDelta -= 10 / CONFIG.seasonDays;
  } else if (dishes === 1) {
    healthDelta -= 1.6;
  } else if (dishes === 2) {
    healthDelta += 0.35;
  } else {
    healthDelta += 1.1;
    happyDelta += 0.5;
  }
  if (hasBread) happyDelta += 0.6;
  const hpNow = s.health == null ? 80 : s.health;
  if (hpNow > 70) happyDelta += 0.25;
  if (hpNow < 40) happyDelta -= 0.5;
  // === KRONA-MAT END: FOOD_MEALS ===

  // === BALANS START: TARGETS ===
  // Sjukstugan räcker bara till så många invånare, sedan sjukdom
  // Sjukstugornas bidrag växer jämnt med antalet tills de räcker till alla invånare
  healthDelta += B.infirmaryMax * Math.min(1, infirmCap / Math.max(1, s.pop));
  if (season.id === 'winter') healthDelta -= B.winterCold;
  if (heatShort) { healthDelta -= 1.5; happyDelta -= 0.8; }
  // Glädje och hälsa närmar sig ett mål i stället för att växa utan tak
  // rawHappy och rawHealth är de globala bidragen (lika för alla). Husets mål lägger till husets egen grundglädje
  // och lokala tjänster, invånarens mål lägger till husets brunn och invånarens konstitution.
  const rawHappy = happyDelta, rawHealth = healthDelta;
  const homeTargets = [];
  let folkSum = 0, joyTargetSum = 0, hpTargetSum = 0;
  for (const ph of aura.perHome) {
    const joyTarget = Math.max(5, Math.min(100, baseJoyOf(ph.b.type) + B.happyScale * (rawHappy + ph.happy)));
    const hpBase = B.healthBase + B.healthScale * (rawHealth + ph.health);
    const folk = (ph.b.folk || []).length;
    homeTargets.push({ x: ph.x, y: ph.y, b: ph.b, joyTarget, hpBase, localHappy: ph.happy, localHealth: ph.health, parts: ph.parts });
    folkSum += folk;
    joyTargetSum += joyTarget * folk;
    hpTargetSum += Math.max(0, Math.min(100, hpBase)) * folk;
  }
  const happyTarget = folkSum ? joyTargetSum / folkSum : Math.max(5, Math.min(100, B.happyBase + B.happyScale * (rawHappy + aura.happy)));
  const healthTarget = folkSum ? hpTargetSum / folkSum : Math.max(0, Math.min(100, B.healthBase + B.healthScale * (rawHealth + aura.health)));
  // Förändring per dag för menyn: medelvärdet mot medelmålet
  happyDelta = (happyTarget - (s.happiness ?? 70)) * B.happyRate;
  healthDelta = (healthTarget - hpNow) * B.healthRate;
  // === BALANS END: TARGETS ===

  const value = {
    season,
    tax,
    taxGold: Math.round(taxGold * OUTPUT),
    yields,
    goldNet: goldInc - goldExp,
    goldInc,
    goldExp,
    wageExp: wageCost * OUTPUT,
    unpaidWorkers,
    wheatNet: wheatInc - wheatUsed,
    wheatInc,
    wheatUsed,
    breadNet: breadInc - breadUsed,
    breadInc,
    breadUsed,
    woodInc,
    woodUsed,
    woodNet: woodInc - woodUsed,
    stoneInc,
    beerNet: beerInc - beerUsed,
    beerInc,
    beerUsed,
    ironInc,
    ironUsed,
    ironNet: ironInc - ironUsed,
    charcoalInc,
    charcoalUsed,
    charcoalNet: charcoalInc - charcoalUsed,
    toolsInc,
    toolsUsed,
    toolsNet: toolsInc - toolsUsed,
    weaponsInc,
    armorInc,
    happyDelta,
    happyTarget, healthTarget, rawHappy, rawHealth, heatNeed, heatShort, homeTargets,
    idle,
    staffed: wf.staffed,
    // === KRONA-MAT START: ECON_RETURN ===
    fishInc, applesInc, meatInc,
    fishUsed, applesUsed, meatUsed,
    fishNet: fishInc - fishUsed,
    applesNet: applesInc - applesUsed,
    meatNet: meatInc - meatUsed,
    healthDelta,
    healMult,
    dishes
    // === KRONA-MAT END: ECON_RETURN ===
  };
  econMemo = { s, turn: s.turn, at: now, value };
  return value;
}

function canAfford(cost) {
  if (!cost) return true;
  // === KRONA-MAT START: CAN_AFFORD ===
  for (const [key, n] of Object.entries(cost)) {
    if (n && (state[key] || 0) < n) return false;
  }
  return true;
  // === KRONA-MAT END: CAN_AFFORD ===
}

function payCost(cost) {
  if (!cost) return;
  // === KRONA-MAT START: PAY_COST ===
  for (const [key, n] of Object.entries(cost)) {
    if (n) state[key] = (state[key] || 0) - n;
  }
  // === KRONA-MAT END: PAY_COST ===
}

const TERRAIN_NAMES = { grass: 'gräs', forest: 'skog', mountain: 'berg', sand: 'strand', water: 'vatten',
  // === KRONA-JARN START: TERRAIN_NAMES ===
  ironhill: 'järnberg'
  // === KRONA-JARN END: TERRAIN_NAMES ===
};
const BLOCKED_TERRAIN = ['water', 'mountain', 'forest', 'bridge',
  // === KRONA-JARN START: BLOCKED ===
  'ironhill'
  // === KRONA-JARN END: BLOCKED ===
];
const CLEARING = {
  forest: { button: 'Skövla skogen', note: `En invånare fäller och bär hem ${CONFIG.forestWood} trä. Skogen växer inte tillbaka.` },
  mountain: { button: `Spräng berget (${CONFIG.mountainCost} guld)`, note: 'Berget försvinner för gott.' },
  // === KRONA-JARN START: CLEARING ===
  ironhill: { button: `Spräng järnberget (${CONFIG.mountainCost} guld)`, note: 'Järnberget försvinner för gott.' }
  // === KRONA-JARN END: CLEARING ===
};
const isRock = t => t && (t.terrain === 'mountain' || t.terrain === 'ironhill');

function hasTerrainNeighbor(x, y, kind) {
  return neighbors(x, y).some(nb => nb.terrain === kind);
}
function tilesInChebyshev(x, y, range, s = state) {
  const out = [];
  if (!s?.tiles) return out;
  const n = s.tiles.length;
  const r = range | 0;
  for (let ty = Math.max(0, y - r); ty <= Math.min(n - 1, y + r); ty++) {
    for (let tx = Math.max(0, x - r); tx <= Math.min(n - 1, x + r); tx++) {
      if (Math.max(Math.abs(tx - x), Math.abs(ty - y)) > r) continue;
      out.push(s.tiles[ty][tx]);
    }
  }
  return out;
}
function hasTerrainInRange(x, y, kind, range = CONFIG.lumberRange) {
  return tilesInChebyshev(x, y, range).some(t => t.terrain === kind);
}

// Hur många rutor byggnaden tar (bredd, djup). Vriden ett kvarts varv byter de plats.
function sizeOf(type, rot = 0) {
  const [w, h] = BUILD_DEFS[type]?.size || [1, 1];
  return rot & 1 ? [h, w] : [w, h];
}
function footprint(x, y, type, rot) {
  const [w, h] = sizeOf(type, rot);
  const cells = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) cells.push([x + dx, y + dy]);
  return cells;
}
// Alla rutor i en stor byggnad pekar på hörnrutan där byggnaden finns
function anchorOf(x, y) {
  const b = state?.tiles[y]?.[x]?.building;
  return b?.type === 'part' ? { x: b.at.x, y: b.at.y } : { x, y };
}
function removeBuildingAt(x, y) {
  const b = state.tiles[y][x].building;
  if (!b) return;
  for (const [px, py] of footprint(x, y, b.type, b.rot)) state.tiles[py][px].building = null;
  // De boende flyttar till andra bostäder med plats, annars flyttar de ut
  if (b.folk && b.folk.length) {
    const homes = homeListOf(state);
    for (const r of b.folk) {
      const to = bestHomeWithRoom(state, homes);
      if (to) to.b.folk.push(r);
    }
    b.folk = [];
    syncPop(state, homes);
    if (!homes.length) state.pop = 0;
    trimUnits(state);
    rebuildVillagers(state);
  }
  bumpRaidWalk();
  // Rivs vägen på en bro försvinner bron
  const t = state.tiles[y][x];
  if (t.terrain === 'bridge') {
    t.terrain = 'water';
    walkCache.delete(state.tiles);
  }
}
// En byggnad som redan står vrids ett halvt varv om den är avlång, så att den ligger kvar på sina rutor
function rotatePlaced(b) {
  const [w, h] = sizeOf(b.type);
  b.rot = ((b.rot || 0) + (w === h ? 1 : 2)) & 3;
}

// ---------- Grunt och djupt vatten ----------
// Vatten högst två rutor från land är grunt, och bara där går det att bygga broar. Floder är alltid grunda.
const SHALLOW_REACH = 2;
const depthCache = new WeakMap();
function isDeep(t, s = state) {
  if (!t || t.terrain !== 'water') return false;
  // Floder går alltid att bygga bro över, hur breda de än är
  if (t.river) return false;
  let shallow = depthCache.get(s.tiles);
  if (!shallow) {
    shallow = new Set();
    // Utgår från riktigt land, så att en bro inte gör vattnet bortom den grunt
    let edge = s.tiles.flat().filter(l => l.terrain !== 'water' && l.terrain !== 'bridge');
    for (let d = 0; d < SHALLOW_REACH; d++) {
      const next = [];
      for (const from of edge) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const w = s.tiles[from.y + dy]?.[from.x + dx];
          if (!w || (w.terrain !== 'water' && w.terrain !== 'bridge') || shallow.has(w)) continue;
          shallow.add(w);
          next.push(w);
        }
      }
      edge = next;
    }
    depthCache.set(s.tiles, shallow);
  }
  return !shallow.has(t);
}
const BRIDGE_COST = { wood: 3 };
const STONE_BRIDGE_COST = { gold: 1, stone: 3 };
const isRoadBuild = id => id === 'road' || id === 'stoneroad';
// Väg på vatten blir en bro och kostar mer
function costFor(buildId, tile) {
  if (isRoadBuild(buildId) && tile?.terrain === 'water') {
    return buildId === 'stoneroad' ? STONE_BRIDGE_COST : BRIDGE_COST;
  }
  return BUILD_DEFS[buildId].cost;
}

function castleCellOk(t) {
  if (!t || t.building) return false;
  return t.terrain !== 'water' && t.terrain !== 'bridge' && t.terrain !== 'mountain' && t.terrain !== 'ironhill';
}

// Hur långt från närmaste väg eller borg man får bygga (rutor, i fyra riktningar). Vägar och broar är undantagna.
const BUILD_RANGE = 12;
function tooFarFromRoad(def, tile) {
  if (!state || !state.castle || !def || tile?.x === undefined) return false;
  if (def.id === 'castle' || isRoadBuild(def.id)) return false;
  for (let dy = -BUILD_RANGE; dy <= BUILD_RANGE; dy++) {
    const rest = BUILD_RANGE - Math.abs(dy);
    const row = state.tiles[tile.y + dy];
    if (!row) continue;
    for (let dx = -rest; dx <= rest; dx++) {
      const b = row[tile.x + dx]?.building;
      if (b && (b.type === 'road' || b.type === 'castle')) return false;
    }
  }
  return true;
}
function canBuildOn(def, tile) {
  // Första borgen får stå var som helst på land, även skog
  if (def?.id === 'castle') {
    if (!state || state.castle) return false;
    if (!tile) return false;
    if (tile.x === undefined) return castleCellOk(tile);
    const cells = footprint(tile.x, tile.y, 'castle', pendingBuildRot);
    const landOk = cells.every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return castleCellOk(t) && !enemyAt(x, y);
    });
    if (!landOk) return false;
    const mid = Math.floor(CONFIG.gridSize / 2);
    return floodDistances(mid, mid)[tile.y][tile.x] !== Infinity;
  }
  if (tile?.chop) return false;
  if (def?.id === 'stoneroad' && isWoodRoad(tile) && !(state && enemyAt(tile.x, tile.y))) return true;
  if (isRoadBuild(def?.id) && state && tile.terrain === 'water') {
    // En bro måste börja vid land och byggs sedan ruta för ruta ut över vattnet
    return !tile.building && !isDeep(tile) && !enemyAt(tile.x, tile.y)
      && neighbors(tile.x, tile.y).some(nb => nb.terrain !== 'water' || nb.building?.type === 'road');
  }
  if (!def || tile.building || BLOCKED_TERRAIN.includes(tile.terrain)) return false;
  if (state && enemyAt(tile.x, tile.y)) return false;
  if (tooFarFromRoad(def, tile)) return false;
  // === KRONA-STAD START: CAN_BUILD ===
  if (def.id === 'harbor') {
    if (!state || tile.x === undefined) return !tile.building && !BLOCKED_TERRAIN.includes(tile.terrain);
    const cells = footprint(tile.x, tile.y, def.id, pendingBuildRot);
    const landOk = cells.every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return t && !t.building && !t.chop && !BLOCKED_TERRAIN.includes(t.terrain) && !enemyAt(x, y);
    });
    const waterOk = cells.some(([x, y]) => neighbors(x, y).some(nb => nb.terrain === 'water' || nb.terrain === 'bridge'));
    return landOk && waterOk;
  }
  // === KRONA-STAD END: CAN_BUILD ===
  if (def.size && state && tile.x !== undefined) {
    const cellsOk = footprint(tile.x, tile.y, def.id, pendingBuildRot).every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return t && !t.building && !t.chop && !BLOCKED_TERRAIN.includes(t.terrain) && !enemyAt(x, y);
    });
    if (!cellsOk) return false;
    return true;
  }
  if (def.id === 'quarry' && !hasTerrainNeighbor(tile.x, tile.y, 'mountain')) return false;
  if (def.id === 'lumber' && !hasTerrainInRange(tile.x, tile.y, 'forest')) return false;
  // === KRONA-MAT START: CAN_BUILD ===
  if (def.id === 'fishery' && !neighbors(tile.x, tile.y).some(nb => nb.terrain === 'water' || nb.terrain === 'bridge')) return false;
  // === KRONA-MAT END: CAN_BUILD ===
  // === KRONA-JARN START: CAN_BUILD ===
  if (def.id === 'ironmine' && !hasTerrainNeighbor(tile.x, tile.y, 'ironhill')) return false;
  // === KRONA-JARN END: CAN_BUILD ===
  return true;
}

function plantSites(s = state) {
  return s.tiles.flat().filter(t => t.sprout && t.sprout.planted === false && !t.building);
}
function chopSites(s = state) {
  return s.tiles.flat().filter(t => t.chop).sort((a, b) => a.chop.n - b.chop.n);
}
function canPlantForest(t) {
  return Boolean(t && !t.building && !t.chop && !t.sprout && t.terrain === 'grass');
}
function lumberPatch(s, mx, my) {
  const tiles = tilesInChebyshev(mx, my, CONFIG.lumberRange, s);
  let plantable = 0, forest = 0;
  for (const t of tiles) {
    if (t.building || t.terrain === 'water' || t.terrain === 'bridge' || t.terrain === 'mountain' || t.terrain === 'ironhill') continue;
    plantable++;
    if (t.terrain === 'forest' || t.sprout) forest++;
  }
  return { tiles, plantable, forest, share: plantable ? forest / plantable : 1 };
}
function forestNeighborCount(t) {
  let n = 0;
  for (const nb of neighbors(t.x, t.y)) if (nb.terrain === 'forest' || nb.sprout) n++;
  return n;
}
function pickPlantTile(s, mx, my, avoid) {
  const patch = lumberPatch(s, mx, my);
  if (patch.share >= CONFIG.lumberForestCap) return null;
  const cands = [];
  for (const t of patch.tiles) {
    if (!canPlantForest(t) || t === avoid) continue;
    // Aldrig intill byggnader
    if (neighbors(t.x, t.y).some(nb => nb.building)) continue;
    // Skötselskog: ny skog växer upp i lundar. Närmast den fällda platsen och intill träd som redan står.
    const near = forestNeighborCount(t);
    const dFelled = avoid ? Math.max(Math.abs(t.x - avoid.x), Math.abs(t.y - avoid.y)) : 3;
    const score = near * 3 - dFelled * 2.5 + Math.random() * 3;
    cands.push({ t, score });
  }
  cands.sort((a, b) => b.score - a.score);
  return cands.length ? cands[0].t : null;
}
function startSprout(t) {
  t.sprout = { work: CONFIG.lumberPlantWork, workLeft: CONFIG.lumberPlantWork, planted: false, dig: CONFIG.lumberDigWork };
}
function millReplant(s, mx, my, felled) {
  const mill = s.tiles[my]?.[mx]?.building;
  if (!mill || mill.type !== 'lumber' || mill.build || lumberModeOf(mill) === 'clear') return;
  const spot = pickPlantTile(s, mx, my, felled);
  if (spot) startSprout(spot);
}
function finishSprout(t) {
  delete t.sprout;
  if (t.building || t.terrain !== 'grass') return;
  t.terrain = 'forest';
}
function updateSprouts(dt) {
  if (!state || dt <= 0) return;
  for (const row of state.tiles) {
    for (const t of row) {
      if (!t.sprout || t.sprout.planted === false) continue;
      t.sprout.workLeft -= dt;
      if (t.sprout.workLeft <= 0) finishSprout(t);
    }
  }
}
function millChopWood(b) {
  const base = CONFIG.forestWood;
  return lumberModeOf(b) === 'clear' ? Math.round(base * CONFIG.lumberClearMult) : base;
}
function ensureAutoChopForMill(s, millTile, want) {
  const mx = millTile.x, my = millTile.y;
  const mill = millTile.building;
  const mine = t => t.chop?.auto && t.chop.millX === mx && t.chop.millY === my;
  if (want <= 0) {
    for (const t of chopSites(s)) {
      if (mine(t) && t.chop.workLeft === t.chop.work) delete t.chop;
    }
    return;
  }
  const marked = chopSites(s).filter(mine);
  if (marked.length >= want) return;
  const cands = [];
  for (const t of tilesInChebyshev(mx, my, CONFIG.lumberRange, s)) {
    if (t.terrain !== 'forest' || t.building || t.chop) continue;
    // Avverka lundvis: fortsätt där man redan huggit, ta hellre träd mitt i en lund än enstaka kantträd
    const d = Math.max(Math.abs(t.x - mx), Math.abs(t.y - my));
    const fn = forestNeighborCount(t);
    const recent = marked.some(m => Math.max(Math.abs(m.x - t.x), Math.abs(m.y - t.y)) <= 2) ? -3 : 0;
    cands.push({ t, d: d * 0.5 + Math.random() * 6 - fn * 1.2 + recent });
  }
  cands.sort((a, b) => a.d - b.d);
  for (const { t } of cands) {
    if (marked.length >= want) break;
    s.buildCount = (s.buildCount || 0) + 1;
    t.chop = { n: s.buildCount, wood: millChopWood(mill), work: 8, workLeft: 8, auto: true, millX: mx, millY: my };
    marked.push(t);
  }
}
function laborN(t) {
  return t.building?.build?.n ?? t.chop?.n ?? 0;
}
function laborSites(s = state) {
  return [...buildSites(s), ...chopSites(s)].sort((a, b) => laborN(a) - laborN(b));
}
function startChop(x, y) {
  const tile = state.tiles[y]?.[x];
  if (!tile || tile.building || tile.terrain !== 'forest' || tile.chop) return false;
  state.buildCount = (state.buildCount || 0) + 1;
  tile.chop = { n: state.buildCount, wood: CONFIG.forestWood, work: 8, workLeft: 8 };
  rebuildVillagers(state);
  if (simQuiet) return true;
  spawnFloatingText(x, y, 'Fällning', '#fdba74');
  sound.click();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function finishChop(t) {
  const wood = t.chop?.wood || CONFIG.forestWood;
  const millX = t.chop?.millX, millY = t.chop?.millY;
  const auto = Boolean(t.chop?.auto);
  delete t.chop;
  if (t.terrain === 'forest') t.terrain = 'grass';
  const got = addGoods('wood', wood);
  if (auto && millX != null) millReplant(state, millX, millY, t);
  rebuildVillagers(state);
  if (simQuiet) return;
  spawnBurst(t.x, t.y, '#d6d3d1', 12);
  spawnFloatingText(t.x, t.y, got ? `+${got} trä` : 'Lagret är fullt', '#fdba74');
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function chopProgress(c) {
  if (!c) return 0;
  return Math.max(0, Math.min(1, 1 - c.workLeft / (c.work || 8)));
}
function chopStatus(t) {
  const hands = villagers.filter(v => v.job === `chop:${t.x},${t.y}`);
  if (!hands.length) return 'Väntar på en ledig invånare';
  const v = hands[0];
  if (v.carry === 'wood') return 'Bär trä till lagret';
  if (v.mode === 'atWork') return 'Fäller skogen';
  return 'Går till skogen';
}
function clearTerrain(x, y) {
  const tile = state.tiles[y][x];
  if (tile.building) return false;
  if (tile.terrain === 'forest') return startChop(x, y);
  if (!isRock(tile)) return false;
  if (state.gold < CONFIG.mountainCost) {
    showToast('För lite guld');
    return false;
  }
  state.gold -= CONFIG.mountainCost;
  spawnFloatingText(x, y, `-${CONFIG.mountainCost} guld`, '#fbbf24');
  tile.terrain = 'grass';
  spawnBurst(x, y, '#d6d3d1', 18);
  sound.build();
  saveGame(true);
  updateUI();
  return true;
}

function canRotateType(type) {
  return Boolean(type) && type !== 'road' && !isWallType(type) && type !== 'part';
}

function buildingYaw(rot) {
  return ((rot || 0) & 3) * Math.PI / 2;
}

function rotateWithR() {
  if (!state) return;
  if (selectedBuildId) {
    if (canRotateType(selectedBuildId)) {
      pendingBuildRot = (pendingBuildRot + 1) & 3;
      sound.click();
      renderPlacePanel();
    }
    return;
  }
  const tiles = selectedTiles.length
    ? selectedTiles
    : (selectedInspectTile ? [selectedInspectTile] : []);
  let turned = 0;
  for (const pos of tiles) {
    const b = state.tiles[pos.y]?.[pos.x]?.building;
    if (!b || !canRotateType(b.type)) continue;
    rotatePlaced(b);
    turned += 1;
  }
  if (turned) {
    sound.click();
    saveGame(true);
  }
}

function findVacateTile(ox, oy) {
  const origin = state.tiles[oy]?.[ox];
  if (!origin) return null;
  const seen = new Set([`${ox},${oy}`]);
  const queue = [origin];
  while (queue.length) {
    const t = queue.shift();
    for (const nb of neighbors(t.x, t.y)) {
      const k = `${nb.x},${nb.y}`;
      if (seen.has(k)) continue;
      seen.add(k);
      if (canStandOn(nb)) return nb;
      if (nb.terrain !== 'water' && nb.terrain !== 'mountain' && nb.terrain !== 'ironhill') queue.push(nb);
    }
  }
  return null;
}

function vacateUnitsForBuild(x, y) {
  for (const u of state.units || []) {
    if (u.dest && u.dest.x === x && u.dest.y === y) u.dest = null;
  }
  const u = unitAt(x, y);
  if (!u) return;
  const spot = findVacateTile(x, y);
  if (!spot) return;
  const d = UNIT_DEFS[u.type];
  moveTo(u, spot.x, spot.y, (spot.building ? 0.5 : 1) / d.speed);
}

function isWoodRoad(tile) {
  const b = tile?.building;
  return Boolean(b && b.type === 'road' && (b.level || 1) < 2 && !b.build);
}
function placeBuilding(x, y, buildId) {
  const def = BUILD_DEFS[buildId];
  const tile = state.tiles[y][x];
  if (!canBuildOn(def, tile)) {
    showToast(tooFarFromRoad(def, tile) ? `För långt från väg eller borg (högst ${BUILD_RANGE} rutor)` : 'Kan inte bygga här');
    return false;
  }
  if (buildId === 'stoneroad' && isWoodRoad(tile)) {
    const cost = upgradeCost(tile.building);
    if (!canAfford(cost)) {
      showToast('För lite resurser');
      return false;
    }
    payCost(cost);
    const b = tile.building;
    b.level = 2;
    b.maxHp = Math.round(BUILD_DEFS.road.maxHp * 1.35);
    b.hp = b.maxHp;
    bumpRaidWalk();
    if (simQuiet) return true;
    spawnBurst(x, y, '#fbbf24', 14);
    spawnFloatingText(x, y, 'Stenväg', '#fde047');
    sound.build();
    saveGame(true);
    updateUI();
    return true;
  }
  const cost = costFor(buildId, tile);
  if (!canAfford(cost)) {
    showToast('För lite resurser');
    return false;
  }

  let rot = canRotateType(buildId) ? pendingBuildRot : 0;
  // Fiskeläget har bryggan åt ett håll och vänder sig mot vattnet om den vridning man har inte redan gör det
  if (buildId === 'fishery') {
    const facing = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // åt vilket håll bryggan pekar vid vridning 0–3
    const wet = r => {
      const nb = state.tiles[y + facing[r][1]]?.[x + facing[r][0]];
      return Boolean(nb && (nb.terrain === 'water' || nb.terrain === 'bridge'));
    };
    if (!wet(rot)) rot = [0, 1, 2, 3].find(wet) ?? rot;
  }
  const cells = footprint(x, y, buildId, rot);
  if (buildId === 'castle') {
    for (const [px, py] of cells) {
      const t = state.tiles[py][px];
      if (t.terrain === 'forest') t.terrain = 'grass';
      t.chop = null;
      t.sprout = null;
    }
  }
  // Soldater flyttar undan innan rutorna blir upptagna
  if (!simQuiet) for (const [px, py] of cells) vacateUnitsForBuild(px, py);
  payCost(cost);
  bumpRaidWalk();
  tile.building = {
    type: buildId,
    level: 1,
    hp: def.maxHp,
    maxHp: def.maxHp,
    rot
  };
  if (buildId === 'stoneroad') {
    tile.building.type = 'road';
    tile.building.level = 2;
    tile.building.maxHp = Math.round(BUILD_DEFS.road.maxHp * 1.35);
    tile.building.hp = tile.building.maxHp;
  }
  // === KRONA-JARN START: PLACE_CRAFT ===
  if (buildId === 'smithy') tile.building.craft = 'tools';
  if (buildId === 'lumber') tile.building.lumberMode = 'cycle';
  // === KRONA-JARN END: PLACE_CRAFT ===
  for (const [px, py] of cells) {
    const cell = state.tiles[py][px];
    if (cell.sprout) delete cell.sprout;
  }
  for (const [px, py] of cells.slice(1)) state.tiles[py][px].building = { type: 'part', at: { x, y }, level: 1, hp: 1, maxHp: 1 };
  // Borgen står direkt, allt annat måste byggas
  if (buildId !== 'castle') tile.building.build = newConstruction(x, y, buildId);

  if (buildId === 'castle') {
    state.castle = { x, y };
    if (!simQuiet) {
      selectedBuildId = null;
      pendingBuildTile = null;
      renderPlacePanel();
    }
  }
  recalcPop(state);
  rebuildVillagers(state);
  if (simQuiet) return true;
  selectedInspectTile = { x, y };
  spawnBurst(x, y, '#4ade80', 16);
  spawnFloatingText(x, y, `${def.name}`, '#86efac');
  sound.build();
  saveGame(true);
  updateUI();
  showToast(buildId === 'castle'
    ? 'Borgen står. Skövla skog för trä, sedan åker och stuga.'
    : `${def.name} påbörjad. Invånare bär material från lagret.`);
  return true;
}
// ---------- Tid: år med fyra årstider ----------
// Spelet räknar i små steg, men spelaren ser bara år och årstider
const perSeason = v => Math.round(v * CONFIG.seasonDays);
const harvestOf = (kind, season) => CONFIG.harvest[kind][season.id];
// All produktion, mat och sold går genom samma ratt. Lägre tal = långsammare spel.
const OUTPUT = 0.35;
const goods = v => perSeason(v * OUTPUT);
const yearOf = turn => Math.floor((turn - 1) / (CONFIG.seasonDays * CONFIG.seasons.length)) + 1;

// ---------- Lager: varje resurs har ett tak ----------
// Borgen är ett litet lager för allt. Guldet ryms mest i skattkammaren (900).
const STORE_CAP = {
  castle:    { gold: 150, wood: 120, stone: 120, wheat: 120, bread: 120,
    fish: 120, apples: 120, meat: 120, beer: 120,
    iron: 120, charcoal: 120, tools: 120, weapons: 120, armor: 120
  },
  treasury:  { gold: 900 },
  warehouse: { wood: 180, stone: 180, iron: 180, charcoal: 180, tools: 180, weapons: 180, armor: 180 },
  granary:   { wheat: 180, bread: 180, fish: 180, apples: 180, meat: 180, beer: 180 },
  // === NYA-BYGGNADER START: STORE_CAP ===
  bigwarehouse: { wood: 480, stone: 480, iron: 480, charcoal: 480, tools: 480, weapons: 480, armor: 480 },
  biggranary:   { wheat: 480, bread: 480, fish: 480, apples: 480, meat: 480, beer: 480 },
  // Bevarande lager: det som ligger här surnar inte (se spoilFresh)
  smokehouse:   { fish: 90, apples: 90, meat: 90 },
  saltcellar:   { fish: 300, apples: 300, meat: 300 }
  // === NYA-BYGGNADER END: STORE_CAP ===
};
// ---------- Bevarande: färsk fisk, frukt och kött surnar om det inte ligger i en rökbod eller saltkällare ----------
const FRESH_GOODS = ['fish', 'apples', 'meat'];
const SPOIL_RATE = 0.2; // andel av det obevarade som surnar varje årstid
function preservedCap(key, s = state) {
  let cap = 0;
  for (const t of s.tiles.flat()) {
    const b = t.building;
    if (b && !b.build && FRESH_STORES.includes(b.type)) cap += (STORE_CAP[b.type]?.[key] || 0) * b.level;
  }
  return cap;
}
// Körs när en årstid byts. Returnerar vad som surnade, så att det kan visas för spelaren.
function spoilFresh(s = state) {
  const lost = {};
  for (const key of FRESH_GOODS) {
    const excess = Math.max(0, (s[key] || 0) - preservedCap(key, s));
    const n = Math.floor(excess * SPOIL_RATE);
    if (n > 0) {
      s[key] = Math.max(0, s[key] - n);
      lost[key] = n;
    }
  }
  return lost;
}
const STORE_NAMES = { gold: 'guld', wood: 'trä', stone: 'sten', wheat: 'vete', bread: 'bröd',
  fish: 'fisk', apples: 'äpplen', meat: 'kött', beer: 'öl',
  iron: 'järn', charcoal: 'träkol', tools: 'verktyg', weapons: 'vapen', armor: 'rustning'
};
const HUD_RES = [
  { id: 'Gold', key: 'gold', name: 'Guld', inspect: 'gold', icon: 'gold' },
  { id: 'Wood', key: 'wood', name: 'Trä', inspect: 'wood', icon: 'wood' },
  { id: 'Stone', key: 'stone', name: 'Sten', inspect: 'stone', icon: 'stone' },
  { id: 'Wheat', key: 'wheat', name: 'Vete', inspect: 'wheat', icon: 'wheat' },
  { id: 'Bread', key: 'bread', name: 'Bröd', inspect: 'bread', icon: 'bread' },
  { id: 'Fish', key: 'fish', name: 'Fisk', inspect: 'fish', icon: 'fish' },
  { id: 'Apples', key: 'apples', name: 'Äpplen', inspect: 'apples', icon: 'apples' },
  { id: 'Meat', key: 'meat', name: 'Kött', inspect: 'meat', icon: 'meat' },
  { id: 'Beer', key: 'beer', name: 'Öl', inspect: 'beer', icon: 'beer' },
  { id: 'Iron', key: 'iron', name: 'Järn', inspect: 'iron', icon: 'iron' },
  { id: 'Charcoal', key: 'charcoal', name: 'Träkol', inspect: 'charcoal', icon: 'charcoal' },
  { id: 'Tools', key: 'tools', name: 'Verktyg', inspect: 'tools', icon: 'tools' },
  { id: 'Weapons', key: 'weapons', name: 'Vapen', inspect: 'weapons', icon: 'weapons' },
  { id: 'Armor', key: 'armor', name: 'Rustning', inspect: 'armor', icon: 'armor' }
];
// Samlingsrutor i toppraden: en ruta för all mat och en för utrustning
const HUD_GROUPS = [
  { id: 'Food', key: 'food', name: 'Mat', icon: 'bread', members: ['bread', 'fish', 'apples', 'meat', 'beer'] },
  { id: 'Gear', key: 'gear', name: 'Utrustning', icon: 'tools', members: ['tools', 'armor', 'weapons'] }
];
const hudGroupOf = key => HUD_GROUPS.find(g => g.members.includes(key));
// Ordningen i toppraden: en vanlig resurs eller en samlingsruta
const HUD_LAYOUT = ['gold', 'wood', 'stone', 'wheat', 'food', 'iron', 'charcoal', 'gear'];
const RES_BLURB = {
  gold: 'Skatt ger guld. Soldater tar guld.',
  wheat: 'Åkrar ger vete. Bageri och bryggeri tar vete.',
  bread: 'Bagerier bakar bröd. Folket äter.',
  fish: 'Fiskelägen ger fisk. Folket äter. Obevarad fisk surnar: rökbod och saltkällare bevarar.',
  apples: 'Äppelgårdar ger äpplen. Folket äter. Obevarade äpplen surnar: rökbod och saltkällare bevarar.',
  meat: 'Fårhagar ger kött. Folket äter. Obevarat kött surnar: rökbod och saltkällare bevarar.',
  beer: 'Bryggeri gör öl av vete. Öl höjer glädjen.',
  wood: 'Sågverk och skövling ger trä.',
  stone: 'Stenbrott ger sten.',
  iron: 'Järngruvor ger järn. Smedjan tar järn.',
  charcoal: 'Kolmilor gör träkol av trä. Smedjan tar träkol.',
  tools: 'Smedjan gör verktyg. De ger mer produktion.',
  weapons: 'Smedjan gör vapen. Soldater blir starkare.',
  armor: 'Smedjan gör rustning. Soldater tål mer.'
};
function storeCap(key, s = state) {
  if (!s.castle) return Infinity;
  let cap = 0;
  for (const t of s.tiles.flat()) {
    const b = t.building;
    if (b && !b.build) cap += (STORE_CAP[b.type]?.[key] || 0) * b.level;
  }
  return cap;
}
// Det som inte får plats går förlorat, men inget som redan ligger i lagret försvinner
function addGoods(key, n) {
  const before = state[key];
  state[key] = n > 0 ? Math.max(before, Math.min(storeCap(key), before + n)) : Math.max(0, before + n);
  return state[key] - before;
}
const isFull = key => state[key] >= storeCap(key);
function fullNote(keys) {
  const full = keys.filter(isFull).map(k => STORE_NAMES[k]);
  if (!full.length) return '';
  const where = keys.includes('gold') ? 'en skattkammare till' : keys.includes('wood') ? 'ett materiallager' : 'ett matlager';
  return `<div class="sheet-sub neg">Fullt med ${full.join(' och ')}. Det nya går förlorat. Bygg ${where}.</div>`;
}
// Närmaste ställe att hämta byggmaterial: ett materiallager eller borgen
function nearestStore(x, y) {
  const stores = state.tiles.flat().filter(t => t.building && !t.building.build && (MAT_STORES.includes(t.building.type) || t.building.type === 'castle'));
  stores.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return stores[0] || state.tiles[state.castle.y][state.castle.x];
}

// ---------- Byggen: invånare bär material från lager och spikar på plats ----------
// Inget byggs av klockan. Tills lagren finns hämtas allt i borgen.
function newConstruction(x, y, type) {
  const cost = BUILD_DEFS[type].cost || {};
  const heavy = (cost.wood || 0) + (cost.stone || 0);
  const small = type === 'road' || type === 'stoneroad' || isWallType(type);
  const from = nearestStore(x, y);
  const work = type === 'road' ? 2 : type === 'stoneroad' ? 3 : Math.max(4, Math.round(((cost.gold || 0) + heavy) / 2));
  state.buildCount = (state.buildCount || 0) + 1;
  return {
    n: state.buildCount,
    from: from.building.type,
    trips: small ? 1 : Math.max(1, Math.min(4, Math.ceil(heavy / 8))),
    delivered: 0,
    work,
    workLeft: work,
    loads: [cost.wood ? 'wood' : null, cost.stone ? 'stone' : null].filter(Boolean)
  };
}
function ensureBuild(c) {
  if (!c) return c;
  if (c.trips == null) c.trips = 1;
  if (c.delivered == null) c.delivered = 0;
  if (c.work == null) c.work = 4;
  if (c.workLeft == null) c.workLeft = c.work;
  if (!c.loads) c.loads = ['wood'];
  return c;
}
function buildProgress(c) {
  ensureBuild(c);
  const haul = c.trips ? c.delivered / c.trips : 1;
  const labor = c.work ? 1 - c.workLeft / c.work : 1;
  return Math.max(0, Math.min(1, haul * 0.65 + labor * 0.35));
}
function buildSites(s = state) {
  return s.tiles.flat().filter(t => t.building?.build).sort((a, b) => a.building.build.n - b.building.build.n);
}
function finishBuilding(t) {
  delete t.building.build;
  if (t.terrain === 'water') {
    t.terrain = 'bridge';
    walkCache.delete(state.tiles); // nu går det att gå här
  }
  recalcPop(state);
  rebuildVillagers(state);
  if (simQuiet) return;
  spawnBurst(t.x, t.y, '#4ade80', 16);
  const doneName = t.building.type === 'road' && t.building.level > 1 ? 'Stenväg' : BUILD_DEFS[t.building.type].name;
  spawnFloatingText(t.x, t.y, `${doneName} klar`, '#86efac');
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function buildStatus(t) {
  const c = ensureBuild(t.building.build);
  const spot = `build:${t.x},${t.y}`;
  const hands = villagers.filter(v => v.job === spot || v.job === `${spot},pro`);
  if (!hands.length) {
    const g = JOB_GROUP_DEFS.find(x => x.id === 'build');
    if (g && groupMaxWorkers(state, g) <= 0) return 'Bygge väntar: taket för Bygge är 0';
    return 'Bygge väntar: ingen ledig byggare';
  }
  const pros = hands.filter(isPro).length;
  if (c.delivered >= c.trips) {
    const who = hands.length > 1 ? `${hands.length} bygger` : pros ? 'Yrkesbyggaren bygger' : 'Invånaren bygger';
    return pros && hands.length > 1 ? `${who}, varav ${pros} yrkesbyggare` : who;
  }
  const carrying = hands.find(v => v.carry);
  if (carrying) {
    const what = carrying.carry === 'stone' ? 'sten' : 'trä';
    return `Bär ${what} från ${MAT_STORES.includes(c.from) ? 'materiallagret' : 'borgen'}`;
  }
  return 'Går efter material i lagret';
}

// ---------- Folk: varje yrke är en rad, inte varje hus ----------
const JOBS = { farm: 2, mill: 1, bakery: 2,
  fishery: 2, orchard: 2, pasture: 2,
  lumber: 2, quarry: 2, lodge: 2, charcoal: 2, ironmine: 2, smithy: 2,
  treasury: 1, market: 1, tavern: 1, brewery: 2, church: 1, cathedral: 2, infirmary: 2, harbor: 2,
  tower: 1 };
const JOB_GROUP_DEFS = [
  { id: 'build', name: 'Bygge', icon: 'lodge', types: ['lodge'], extra: 'sites' },
  { id: 'farm', name: 'Åker', icon: 'farm', types: ['farm'] },
  { id: 'mill', name: 'Kvarn', icon: 'mill', types: ['mill'] },
  { id: 'bakery', name: 'Bageri', icon: 'bakery', types: ['bakery'] },
  { id: 'fishery', name: 'Fiske', icon: 'fishery', types: ['fishery'] },
  { id: 'orchard', name: 'Äpplen', icon: 'orchard', types: ['orchard'] },
  { id: 'pasture', name: 'Får', icon: 'pasture', types: ['pasture'] },
  { id: 'wood', name: 'Virke', icon: 'lumber', types: ['lumber'], extra: 'chop' },
  { id: 'quarry', name: 'Sten', icon: 'quarry', types: ['quarry'] },
  { id: 'charcoal', name: 'Kolmila', icon: 'charcoal', types: ['charcoal'] },
  { id: 'ironmine', name: 'Järn', icon: 'ironmine', types: ['ironmine'] },
  { id: 'smithy', name: 'Smedja', icon: 'smithy', types: ['smithy'] },
  { id: 'treasury', name: 'Skatt', icon: 'treasury', types: ['treasury'] },
  { id: 'market', name: 'Torg', icon: 'market', types: ['market'] },
  { id: 'tavern', name: 'Värdshus', icon: 'tavern', types: ['tavern'] },
  { id: 'brewery', name: 'Öl', icon: 'brewery', types: ['brewery'] },
  { id: 'church', name: 'Kyrka', icon: 'church', types: ['church', 'cathedral'] },
  { id: 'infirmary', name: 'Sjukstuga', icon: 'infirmary', types: ['infirmary'] },
  { id: 'harbor', name: 'Hamn', icon: 'harbor', types: ['harbor'] },
  { id: 'tower', name: 'Vakt', icon: 'tower', types: ['tower'] }
];
// ---------- Lön: ändrar bara hur effektiv byggnaden är, och gör folket gladare ----------
// BALANS: cost är guld per arbetare och dag före OUTPUT, happy är glädje (som andra poster i happyDelta) när alla arbetar
const WAGE_LEVELS = [
  { name: 'Ingen', eff: 1, cost: 0, happy: 0 },
  { name: 'Normal', eff: 1.15, cost: 0.18, happy: 0.3 },
  { name: 'Hög', eff: 1.3, cost: 0.54, happy: 0.8 }
];
const SOLDIER_WAGE_MULT = 3; // soldater är yrkesmän och kostar mer
const WAGE_GROUPS = new Set(['farm', 'mill', 'bakery', 'fishery', 'orchard', 'pasture', 'wood', 'quarry', 'ironmine', 'smithy', 'tower']);
const WAGE_DEFAULT = { tower: 1, soldier: 1 };
function wageLevel(s, id) {
  const v = s.wages && s.wages[id];
  return v == null ? (WAGE_DEFAULT[id] ?? 0) : Math.max(0, Math.min(WAGE_LEVELS.length - 1, v | 0));
}
// Lön betalas bara så länge det finns guld i kassan
const wagesPaid = s => (s.gold || 0) > 0;
function wageEff(s, id) {
  if (!wagesPaid(s)) return 1;
  if (id !== 'soldier' && !WAGE_GROUPS.has(id)) return 1;
  return WAGE_LEVELS[wageLevel(s, id)].eff;
}
function cycleWage(id) {
  if (id !== 'soldier' && !WAGE_GROUPS.has(id)) return;
  state.wages = state.wages || {};
  state.wages[id] = (wageLevel(state, id) + 1) % WAGE_LEVELS.length;
  econMemo = null;
  applyStaffing();
}
const JOB_GROUP_BY_TYPE = Object.fromEntries(JOB_GROUP_DEFS.flatMap(g => g.types.map(t => [t, g])));

function defaultJobOrder() {
  return JOB_GROUP_DEFS.map(g => g.id);
}
function ensureJobOrder(s) {
  const all = defaultJobOrder();
  const cur = Array.isArray(s.jobOrder) ? s.jobOrder.filter(id => all.includes(id)) : [];
  s.jobOrder = [...cur, ...all.filter(id => !cur.includes(id))];
  return s.jobOrder;
}
function jobGroupOf(type) {
  return JOB_GROUP_BY_TYPE[type];
}
function groupBuildings(s, group) {
  return s.tiles.flat().filter(t => t.building && !t.building.build && group.types.includes(t.building.type));
}
function groupSpotCap(s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += jobCap(t.building);
  if (group.extra === 'chop') n += chopSites(s).filter(t => !t.chop.auto).length;
  if (group.extra === 'sites') n = Math.max(n, buildSites(s).length * 3);
  return n;
}
function groupMaxWorkers(s, group) {
  const cap = groupSpotCap(s, group);
  const set = s.jobMax && s.jobMax[group.id];
  if (set == null) return cap;
  return Math.max(0, Math.min(cap, set | 0));
}
function groupDemand(s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += wantedWorkers(t.building);
  if (group.extra === 'chop') n += chopSites(s).filter(t => !t.chop.auto).length;
  if (group.extra === 'sites') n = Math.max(n, buildSites(s).length * 3);
  return Math.min(n, groupMaxWorkers(s, group));
}
function groupHasWork(s, group) {
  if (groupBuildings(s, group).length) return true;
  if (group.extra === 'chop' && chopSites(s).length) return true;
  if (group.extra === 'sites' && buildSites(s).length) return true;
  return false;
}
function visibleJobGroups(s = state) {
  ensureJobOrder(s);
  return s.jobOrder.map(id => JOB_GROUP_DEFS.find(g => g.id === id)).filter(g => g && groupHasWork(s, g));
}

function jobCap(b) {
  if (!b || !JOBS[b.type]) return 0;
  return JOBS[b.type] + (b.level - 1);
}
function wantedWorkers(b) {
  const cap = jobCap(b);
  if (!cap) return 0;
  const w = b.wanted;
  if (w == null) return cap;
  return Math.max(0, Math.min(cap, w | 0));
}
function jobScale(wf, x, y, b) {
  if (!b || !JOBS[b.type]) return 1;
  const cap = jobCap(b);
  if (!cap) return 0;
  return (wf.staffed.get(`${x},${y}`) || 0) / cap * (wf.eff?.get(jobGroupOf(b.type)?.id) ?? 1);
}

function jobList(s = state) {
  ensureJobOrder(s);
  const rank = t => {
    const g = jobGroupOf(t.building.type);
    const i = g ? s.jobOrder.indexOf(g.id) : 1e9;
    return i < 0 ? 1e9 : i;
  };
  return s.tiles.flat()
    .filter(t => t.building && !t.building.build && JOBS[t.building.type])
    .sort((a, b) => rank(a) - rank(b) || a.y - b.y || a.x - b.x);
}

function getWorkforce(s = state) {
  ensureJobOrder(s);
  const soldiers = (s.units || []).length;
  let free = Math.max(0, s.pop - soldiers);
  let working = 0;
  const idle = new Set();
  const staffed = new Map();
  const building = [];
  const eff = new Map([...WAGE_GROUPS].map(id => [id, wageEff(s, id)]));
  for (const gid of s.jobOrder) {
    const group = JOB_GROUP_DEFS.find(g => g.id === gid);
    if (!group || !groupHasWork(s, group)) continue;
    const places = groupBuildings(s, group);
    let budget = groupMaxWorkers(s, group);
    for (const t of places) {
      const want = wantedWorkers(t.building);
      const got = Math.min(want, Math.max(0, free), budget);
      staffed.set(`${t.x},${t.y}`, got);
      free -= got;
      budget -= got;
      working += got;
      if (want > 0 && got === 0) idle.add(`${t.x},${t.y}`);
    }
    if (group.extra === 'chop') {
      for (const t of places) ensureAutoChopForMill(s, t, staffed.get(`${t.x},${t.y}`) || 0);
      for (const t of chopSites(s)) {
        if (t.chop.auto) continue;
        if (free <= 0 || budget <= 0) break;
        building.push(t);
        free -= 1;
        budget -= 1;
        working += 1;
      }
    }
    if (group.extra === 'sites') {
      let already = 0;
      for (const t of places) already += staffed.get(`${t.x},${t.y}`) || 0;
      let remain = Math.min(budget, Math.max(0, buildSites(s).length * 3 - already));
      for (const t of buildSites(s)) {
        const n = Math.min(3, remain, free);
        for (let i = 0; i < n; i++) building.push(t);
        remain -= n;
        free -= n;
        budget -= n;
        working += n;
        if (free <= 0 || remain <= 0) break;
      }
    }
  }
  return { idle, working, soldiers, free: Math.max(0, free), staffed, building, eff };
}

function adjustWanted(x, y, delta) {
  const b = state.tiles[y]?.[x]?.building;
  if (!b || !JOBS[b.type]) return;
  const cap = jobCap(b);
  const next = Math.max(0, Math.min(cap, wantedWorkers(b) + delta));
  b.wanted = next === cap ? null : next; // null = alltid fullt, även efter uppgradering
  applyStaffing();
}
function moveJobGroup(id, step) {
  const vis = visibleJobGroups(state).map(g => g.id);
  const i = vis.indexOf(id);
  return reorderJobGroupAt(id, i + step);
}
function reorderJobGroupAt(id, toIndex) {
  const vis = visibleJobGroups(state).map(g => g.id);
  const from = vis.indexOf(id);
  const dest = Math.max(0, Math.min(vis.length - 1, toIndex | 0));
  if (from < 0 || from === dest) return false;
  vis.splice(from, 1);
  vis.splice(dest, 0, id);
  return applyVisibleJobOrder(vis);
}
function applyVisibleJobOrder(ids) {
  const vis = visibleJobGroups(state).map(g => g.id);
  if (!ids.length || ids.join() === vis.join()) return false;
  const visSet = new Set(ids);
  if (ids.length !== vis.length || vis.some(id => !visSet.has(id))) return false;
  const order = ensureJobOrder(state);
  let n = 0;
  for (let i = 0; i < order.length; i++) {
    if (visSet.has(order[i])) order[i] = ids[n++];
  }
  applyStaffing();
  return true;
}
function adjustGroupMax(id, delta) {
  const group = JOB_GROUP_DEFS.find(g => g.id === id);
  if (!group) return;
  const cap = groupSpotCap(state, group);
  const cur = groupMaxWorkers(state, group);
  const next = Math.max(0, Math.min(cap, cur + delta));
  state.jobMax = state.jobMax || {};
  state.jobMax[id] = next === cap ? null : next;
  applyStaffing();
}
function moveJob(x, y, step) {
  const t = state.tiles[y]?.[x];
  const g = jobGroupOf(t?.building?.type);
  return g ? moveJobGroup(g.id, step) : false;
}
function applyStaffing() {
  rebuildVillagers(state);
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function workerRow(x, y, b, wf) {
  const cap = jobCap(b);
  const want = wantedWorkers(b);
  const got = wf.staffed.get(`${x},${y}`) || 0;
  return `<div class="staff-row">
    <button type="button" class="act-btn staff-btn" data-wanted="${x},${y},-1" ${want <= 0 ? 'disabled' : ''} aria-label="Färre arbetare" title="Färre arbetare">${svgIcon('minus', 18)}</button>
    <div class="staff-mid${got < want ? ' short' : ''}" title="${got} arbetar här. Plats för ${cap}.">${svgIcon('pop', 18)} ${got}/${cap}</div>
    <button type="button" class="act-btn staff-btn" data-wanted="${x},${y},1" ${want >= cap ? 'disabled' : ''} aria-label="Fler arbetare" title="Fler arbetare">${svgIcon('plus', 18)}</button>
  </div>`;
}
function staffControls(x, y) {
  const b = state.tiles[y][x].building;
  if (!JOBS[b.type]) return '';
  return `<div class="staff-box">${workerRow(x, y, b, getWorkforce())}</div>`;
}
function groupGot(wf, s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += wf.staffed.get(`${t.x},${t.y}`) || 0;
  if (group.extra === 'chop') n += wf.building.filter(t => t.chop).length;
  if (group.extra === 'sites') n += wf.building.filter(t => t.building?.build).length;
  return n;
}
function wageButton(id) {
  const lvl = wageLevel(state, id);
  const L = WAGE_LEVELS[lvl];
  const mult = id === 'soldier' ? SOLDIER_WAGE_MULT : 1;
  const per = Math.round(L.cost * mult * OUTPUT * CONFIG.seasonDays * 10) / 10;
  const tip = `Lön: ${L.name}. ` + (lvl
    ? `+${Math.round((L.eff - 1) * 100)} % ${id === 'soldier' || id === 'tower' ? 'anfallstakt' : 'effektivitet'}, gladare folk. Kostar ${per} guld per arbetare och årstid.`
    : 'Ingen lön och ingen bonus. Tryck för att höja.');
  return `<button type="button" class="act-btn staff-btn wage-btn${lvl ? ' paid' : ''}" data-wage="${id}" aria-label="Lön ${L.name}" title="${tip}">${svgIcon('gold', 16)} ${L.name}</button>`;
}
function soldierWageRow() {
  if (!(state.units || []).length && !finishedBarracks().length) return '';
  return `<div class="staff-box wage-row">
      <span></span>
      <div class="job-name">${svgIcon('tower', 18)} Soldater</div>
      <span></span>
      <div class="staff-mid">${(state.units || []).length}</div>
      <span></span>
      ${wageButton('soldier')}
  </div>`;
}
function jobOverview() {
  const groups = visibleJobGroups();
  if (!groups.length) return '<div class="sheet-sub">Inga arbetsplatser än. Bygg till exempel en veteåker.</div>';
  const wf = getWorkforce();
  return `<div class="job-list">
    <div class="job-head">Arbeten</div>
    <div class="sheet-sub">Dra i strecken för ordning. Plus och minus sätter taket för yrket.</div>
    ${groups.map((g, i) => {
      const cap = groupSpotCap(state, g);
      const max = groupMaxWorkers(state, g);
      const got = groupGot(wf, state, g);
      const first = groupBuildings(state, g)[0];
      const open = first ? `data-open="${first.x},${first.y}"` : '';
      const wageBtn = WAGE_GROUPS.has(g.id) ? wageButton(g.id) : '<span></span>';
      return `<div class="staff-box job-row" data-job="${g.id}">
          <button type="button" class="act-btn staff-btn job-drag" data-job-drag="${g.id}" aria-label="Dra ${g.name}" title="Dra för att ändra ordning">${svgIcon('grip', 18)}</button>
          <button type="button" class="job-name" ${open} title="${g.name}">${i + 1}. ${svgIcon(g.icon, 18)} ${g.name}</button>
          <button type="button" class="act-btn staff-btn" data-job-max="${g.id},-1" ${max <= 0 ? 'disabled' : ''} aria-label="Färre ${g.name}" title="Färre arbetare">${svgIcon('minus', 18)}</button>
          <div class="staff-mid${got < max ? ' short' : ''}" title="${got} arbetar. Tak ${max} av ${cap} platser.">${got}/${cap}</div>
          <button type="button" class="act-btn staff-btn" data-job-max="${g.id},1" ${max >= cap ? 'disabled' : ''} aria-label="Fler ${g.name}" title="Fler arbetare">${svgIcon('plus', 18)}</button>
          ${wageBtn}
      </div>`;
    }).join('')}
    ${soldierWageRow()}
  </div>`;
}

// ---------- Vägar: ger fart och byggräckvidd, ingen produktionsbonus ----------
function getRoadLinked(s = state) {
  const linked = new Set();
  if (!s.castle) return linked;
  const queue = [s.tiles[s.castle.y][s.castle.x]];
  const seen = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    for (const nb of neighbors(queue[i].x, queue[i].y)) {
      linked.add(`${nb.x},${nb.y}`);
      if (nb.building && nb.building.type === 'road' && !nb.building.build && !seen.has(nb)) {
        seen.add(nb);
        queue.push(nb);
      }
    }
  }
  return linked;
}

// ---------- Soldater ----------
const UNIT_DEFS = {
  // atk = skada per hugg/skott, speed = rutor per sekund
  // En enhet ritas som en liten trupp figurer, men har en enda uppsättning värden
  sword: { name: 'Svärdsman', cost: { gold: 10, bread: 3, weapons: 1 }, hp: 140, atk: 14, armor: 6, range: 1, speed: 1.1 },
  archer: { name: 'Bågskytt', cost: { gold: 10, wood: 4, bread: 2, weapons: 1 }, hp: 85, atk: 9, armor: 2, range: 3, speed: 0.75 }
};
const UNIT_UPKEEP = 1; // plus lön (se WAGE_LEVELS)
let selectedUnitIds = new Set();
let selectedTiles = []; // [{ x, y }] för markerade byggnader eller skog/berg
let pickingGuardBuilding = false;
function getSelectedUnits() {
  if (!state || !state.units) { selectedUnitIds.clear(); return []; }
  const alive = new Set(state.units.map(u => u.id));
  for (const id of selectedUnitIds) {
    if (!alive.has(id)) selectedUnitIds.delete(id);
  }
  return state.units.filter(u => selectedUnitIds.has(u.id));
}

function getBoxSelection(box) {
  const result = { unitIds: [], buildingTiles: [], terrainTiles: [] };
  if (!box || !state || !window.View3D) return result;
  const minX = Math.min(box.x1, box.x2), maxX = Math.max(box.x1, box.x2);
  const minY = Math.min(box.y1, box.y2), maxY = Math.max(box.y1, box.y2);
  const inBox = (p) => p && p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;

  for (const u of (state.units || [])) {
    const at = drawPos(u);
    if (inBox(window.View3D.project(at.x + 0.5, at.y + 0.5, 0.3))) result.unitIds.push(u.id);
  }
  if (result.unitIds.length > 0) return result;

  for (const row of state.tiles) {
    for (const t of row) {
      if (t.building && t.building.type !== 'part') {
        if (inBox(window.View3D.project(t.x + 0.5, t.y + 0.5, 0.25))) result.buildingTiles.push({ x: t.x, y: t.y });
      } else if (t.terrain === 'forest' || t.terrain === 'mountain' || t.terrain === 'ironhill') {
        if (inBox(window.View3D.project(t.x + 0.5, t.y + 0.5, 0.2))) result.terrainTiles.push({ x: t.x, y: t.y });
      }
    }
  }
  if (result.buildingTiles.length > 0) result.terrainTiles = [];
  return result;
}

const tileGap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const unitAt = (x, y) => (state.units || []).find(u => u.x === x && u.y === y);
const enemyAt = (x, y) => state.enemies.find(e => e.x === x && e.y === y);

function canStandOn(t) {
  if (t.terrain === 'water' || t.terrain === 'mountain' || t.terrain === 'ironhill') return false;
  if (t.building && t.building.type !== 'road') return false;
  return !unitAt(t.x, t.y) && !enemyAt(t.x, t.y);
}

// Kortaste vägen (utan startrutan) till en ruta som uppfyller isGoal. Vägar föredras starkt.
function findRoute(u, isGoal) {
  const start = state.tiles[u.y][u.x];
  const heap = [{ t: start, cost: 0, prev: null }];
  const best = new Map([[start, 0]]);
  const less = (p, q) => p.cost < q.cost;
  const push = n => {
    heap.push(n);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0;;) {
        let m = i;
        const l = i * 2 + 1, r = l + 1;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  const open = t => !blockedTerrain(t) && (!t.building || t.building.type === 'road');
  while (heap.length) {
    const cur = pop();
    if (cost_stale(best, cur)) continue;
    if (cur.prev && isGoal(cur.t)) {
      const route = [];
      for (let n = cur; n.prev; n = n.prev) route.unshift(n.t);
      return route;
    }
    for (const [dx, dy] of WALK_DIRS) {
      const nb = state.tiles[cur.t.y + dy]?.[cur.t.x + dx];
      if (!nb || !canStandOn(nb)) continue;
      if (dx && dy && !(open(state.tiles[cur.t.y][cur.t.x + dx]) && open(state.tiles[cur.t.y + dy][cur.t.x]))) continue;
      const cost = cur.cost + (roadAt(nb) ? ROAD_COST : 1) * (dx && dy ? Math.SQRT2 : 1);
      if (best.has(nb) && best.get(nb) <= cost) continue;
      best.set(nb, cost);
      push({ t: nb, cost, prev: cur });
    }
  }
  return null;
}
const cost_stale = (best, n) => best.get(n.t) < n.cost;
const findStep = (u, isGoal) => findRoute(u, isGoal)?.[0] || null;

// Går rakt mot en punkt några rutor fram längs vägen, i valfri vinkel. Returnerar rutan man går till.
function unitWalk(u, route) {
  const pts = [{ x: u.x, y: u.y }, ...route];
  const to = smoothPath(pts, t => (t.x === u.x && t.y === u.y) || canStandOn(t), t => roadAt(t) ? ROAD_COST : 1, 3.5)[0];
  const secs = lineCost(pts[0], to, t => roadAt(t) ? 0.5 : 1) / UNIT_DEFS[u.type].speed;
  moveTo(u, to.x, to.y, secs);
  return state.tiles[to.y][to.x];
}

function findSpawnTile(from = state.castle) {
  const open = state.tiles.flat().filter(canStandOn);
  open.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
  return open[0];
}

function addUnit(type, from) {
  const spot = findSpawnTile(from);
  if (!spot) return null;
  const u = { id: `u${Date.now()}_${Math.floor(Math.random() * 1e6)}`, type, x: spot.x, y: spot.y, hp: UNIT_DEFS[type].hp, mode: 'near' };
  state.units.push(u);
  return u;
}

function unitMaxHp(u) {
  return UNIT_DEFS[u.type].hp + (u.armored ? 40 : 0);
}
function unitArmor(u) {
  return UNIT_DEFS[u.type].armor + (u.armorBonus || 0);
}

const finishedBarracks = () => state.tiles.flat().filter(t => t.building?.type === 'barracks' && !t.building.build);
function recruitProblem(type) {
  if (!state.castle) return 'Placera borgen först';
  if (!finishedBarracks().length) return 'Bygg en kasern för att värva soldater';
  if (getWorkforce().free < 1) {
    return state.pop - state.units.length > 0 ? 'Alla arbetar. Bygg ett hus så flyttar fler in.' : 'Inget ledigt folk';
  }
  return canAfford(UNIT_DEFS[type].cost) ? null : 'För lite resurser';
}

function recruit(type) {
  const problem = recruitProblem(type);
  if (problem) { showToast(problem); return false; }
  // Soldaten kommer ut ur den kasern man står i, annars den första
  const open = selectedInspectTile && state.tiles[selectedInspectTile.y]?.[selectedInspectTile.x];
  const barracks = finishedBarracks();
  const u = addUnit(type, barracks.includes(open) ? open : barracks[0]);
  if (!u) return false;
  payCost(UNIT_DEFS[type].cost);
  // === KRONA-JARN START: ARMOR_RECRUIT ===
  if ((state.armor || 0) > 0) {
    state.armor -= 1;
    u.armored = true;
    u.armorBonus = 4;
    u.hp += 40;
  }
  // === KRONA-JARN END: ARMOR_RECRUIT ===
  if (simQuiet) return true;
  sound.build();
  saveGame(true);
  updateUI();
  spawnBurst(u.x, u.y, '#60a5fa', 14);
  refreshOpenSheet();
  return true;
}

function recruitButtons() {
  return Object.entries(UNIT_DEFS).map(([type, d]) => {
    return `<button type="button" class="act-btn primary" data-recruit="${type}" ${recruitProblem(type) ? 'disabled' : ''}>${d.name} ${formatCostTags(d.cost)}</button>`;
  }).join('');
}
const recruitHelp = () => `Varje soldat tar 1 ledig invånare och kostar ${goods(UNIT_UPKEEP)} guld per årstid, plus lön.`;
// Varor säljs billigare än de köps in. Priserna följer årstiden.
const TRADE_LOT = 5;
const TRADE_GOODS = {
  wheat: { name: 'Vete', buy: 3, sell: 1 },
  bread: { name: 'Bröd', buy: 5, sell: 2 },
  wood:  { name: 'Trä',  buy: 4, sell: 2 },
  stone: { name: 'Sten', buy: 5, sell: 3 },
  // === KRONA-STAD START: TRADE_GOODS ===
  fish: { name: 'Fisk', buy: 4, sell: 2 },
  apples: { name: 'Äpplen', buy: 4, sell: 2 },
  meat: { name: 'Kött', buy: 5, sell: 3 },
  beer: { name: 'Öl', buy: 5, sell: 2 }
  // === KRONA-STAD END: TRADE_GOODS ===
};
const PERSON_COST = { gold: 10, bread: 3 };

function currentTrade(good) {
  const g = TRADE_GOODS[good];
  const season = CONFIG.seasons[(state?.seasonIdx || 0) % CONFIG.seasons.length];
  let buy = g.buy;
  let sell = g.sell;
  if (season.id === 'winter') {
    if (good === 'wheat' || good === 'bread') { buy = Math.round(buy * 1.5); sell = Math.round(sell * 1.35); }
    if (good === 'wood') { buy = Math.round(buy * 1.25); sell = Math.round(sell * 1.15); }
  } else if (season.id === 'autumn' && good === 'wheat') {
    buy = Math.round(buy * 0.8);
    sell = Math.round(sell * 0.85);
  } else if (season.id === 'summer' && (good === 'wood' || good === 'stone')) {
    buy = Math.round(buy * 0.9);
  }
  sell = Math.min(sell, buy - 1);
  return { name: g.name, buy, sell };
}

// null = handeln är öppen, annars skälet till att den är stängd
function tradeProblem() {
  // === KRONA-STAD START: TRADE_PROBLEM ===
  const harbors = state.tiles.flat().filter(t => t.building && !t.building.build && t.building.type === 'harbor');
  if (!harbors.length) return 'Bygg en hamn för att köpa och sälja.';
  const wf = getWorkforce();
  if (harbors.every(t => (wf.staffed.get(`${t.x},${t.y}`) || 0) < 1)) return 'Hamnen saknar arbetare.';
  return null;
  // === KRONA-STAD END: TRADE_PROBLEM ===
}
function tradeGoodIds() {
  return Object.keys(TRADE_GOODS).filter(id => ['wheat', 'bread', 'wood', 'stone'].includes(id) || state[id] != null);
}
function canTrade(good, dir) {
  if (tradeProblem()) return false;
  const g = currentTrade(good);
  return dir === 'buy' ? state.gold >= g.buy && state[good] + TRADE_LOT <= storeCap(good) : state[good] >= TRADE_LOT;
}
function trade(good, dir) {
  if (!canTrade(good, dir)) return false;
  const g = currentTrade(good);
  if (dir === 'buy') {
    state.gold -= g.buy;
    state[good] += TRADE_LOT;
  } else {
    state[good] -= TRADE_LOT;
    addGoods('gold', g.sell);
  }
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function tradeSection(goods) {
  const problem = tradeProblem();
  if (problem) return `<div class="trade-box"><div class="sheet-sub">${problem}</div></div>`;
  const rows = (goods || tradeGoodIds()).map(id => {
    const g = currentTrade(id);
    const buyLabel = `Köp ${TRADE_LOT} ${g.name} för ${g.buy} guld`;
    const sellLabel = `Sälj ${TRADE_LOT} ${g.name} för ${g.sell} guld`;
    return `<div class="trade-row">
      <div class="trade-good" title="${g.name}">
        <span class="trade-icon">${svgIcon(id, 22)}</span>
        <span class="trade-have">${state[id]}</span>
      </div>
      <button type="button" class="act-btn primary trade-btn" data-trade="${id}:buy" ${canTrade(id, 'buy') ? '' : 'disabled'} aria-label="${buyLabel}" title="${buyLabel}">${svgIcon('plus', 14)}${svgIcon('gold', 14)}${g.buy}</button>
      <button type="button" class="act-btn trade-btn" data-trade="${id}:sell" ${canTrade(id, 'sell') ? '' : 'disabled'} aria-label="${sellLabel}" title="${sellLabel}">${svgIcon('minus', 14)}${svgIcon('gold', 14)}${g.sell}</button>
    </div>`;
  }).join('');
  return `<div class="trade-box"><div class="trade-list">${rows}</div></div>`;
}

function personProblem() {
  if (state.pop >= getPopCapacity(state)) return 'Bygg fler bostadshus först';
  if (!canAfford(PERSON_COST)) return 'Du har inte råd';
  return null;
}
function buyPerson() {
  const problem = personProblem();
  if (problem) { showToast(problem); return false; }
  state.gold -= PERSON_COST.gold;
  state.bread -= PERSON_COST.bread;
  // Köpt nybyggare flyttar in i borgen, annars första bostad med plats
  const castleTile = state.castle ? state.tiles[state.castle.y]?.[state.castle.x]?.building : null;
  const castleHome = castleTile && castleTile.type === 'castle' ? { b: castleTile, x: state.castle.x, y: state.castle.y } : null;
  addResident(state, castleHome);
  rebuildVillagers(state);
  spawnBurst(state.castle.x, state.castle.y, '#4ade80', 10);
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
// === KRONA-STAD START: FEST ===
const FEST_COST = { gold: 15 };
let armedFest = null;
function festProblem(x, y) {
  const b = state.tiles[y]?.[x]?.building;
  if (!b || b.build || b.type !== 'market') return 'Fest hålls på marknaden.';
  if (state.gold < FEST_COST.gold) return 'Du har inte råd med fest.';
  return null;
}
function holdFest(x, y) {
  ({ x, y } = anchorOf(x, y));
  const problem = festProblem(x, y);
  if (problem) { if (!simQuiet) showToast(problem); return false; }
  state.gold -= FEST_COST.gold;
  state.happiness = Math.round(Math.min(100, state.happiness + 8) * 10) / 10;
  // Festen höjer glädjen i alla bostäder
  for (const h of homeListOf(state)) h.b.joy = Math.round(Math.min(100, joyOf(state, h.b) + 8) * 10) / 10;
  const room = Math.max(0, getPopCapacity(state) - state.pop);
  let n = 0;
  for (let i = 0; i < Math.min(2, room); i++) if (addResident(state)) n++;
  syncPop(state);
  armedFest = null;
  rebuildVillagers(state);
  spawnBurst(x, y, '#fbbf24', 14);
  spawnFloatingText(x, y, n ? `Fest +${n} folk` : 'Fest', '#fde047');
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function disarmFest() {
  if (!armedFest) return;
  armedFest = null;
  const btn = document.getElementById('festBtn');
  if (btn) {
    btn.innerHTML = svgIcon('happy', 20);
    btn.classList.remove('primary');
    btn.setAttribute('aria-label', 'Håll fest');
    btn.title = 'Håll fest';
  }
}
function festButton(x, y) {
  const armed = armedFest === `${x},${y}`;
  const poor = state.gold < FEST_COST.gold;
  return `<div class="action-row"><button type="button" class="act-btn staff-btn${armed ? ' primary' : ''}" id="festBtn" ${poor ? 'disabled' : ''} aria-label="${armed ? 'Bekräfta fest' : 'Håll fest'}" title="${armed ? 'Bekräfta fest' : 'Håll fest'}">${svgIcon(armed ? 'check' : 'happy', 20)}</button></div>`;
}
function bindFestButton(x, y) {
  document.getElementById('festBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    if (armedFest !== `${x},${y}`) {
      armedFest = `${x},${y}`;
      const btn = e.currentTarget;
      btn.innerHTML = svgIcon('check', 20);
      btn.classList.add('primary');
      btn.setAttribute('aria-label', 'Bekräfta fest');
      btn.title = 'Bekräfta fest';
      return;
    }
    holdFest(x, y);
  });
}
document.addEventListener('pointerdown', e => {
  if (!armedFest) return;
  if (e.target.closest && e.target.closest('#festBtn')) return;
  disarmFest();
}, true);
// === KRONA-STAD END: FEST ===

function personButton() {
  const full = state.pop >= getPopCapacity(state);
  return `<div class="action-row"><button type="button" class="act-btn primary" data-buy-person ${personProblem() ? 'disabled' : ''}>
    ${full ? 'Inga lediga bostäder' : `Bjud in en nybyggare ${formatCostTags(PERSON_COST)}`}</button></div>`;
}

// Sekunder mellan flyttar. Positivt = in, negativt = ut, 0 = ingen flyttar.
function migrationSeconds() {
  const h = state.happiness;
  if (h >= CONFIG.balance.joinFrom) {
    // === KRONA-MAT START: MIGRATION_FOOD ===
    const hasMeal = (state.bread || 0) > 0 || (state.fish || 0) > 0 || (state.apples || 0) > 0 || (state.meat || 0) > 0;
    if (!hasMeal || state.pop >= getPopCapacity(state)) return 0;
    // === KRONA-MAT END: MIGRATION_FOOD ===
    return Math.round(45 - (h - CONFIG.balance.joinFrom) * (20 / (100 - CONFIG.balance.joinFrom)));   // 40 → en per 45 s, 100 → en per 25 s
  }
  return 0; // Utflyttning sker per bostad i applyDailyFolk
}
function migrationText() {
  const s = migrationSeconds();
  const low = homeListOf(state).filter(h => (h.b.folk || []).length && joyOf(state, h.b) < CONFIG.balance.leaveBelow).length;
  if (s > 0) return `Folk flyttar in, ${CONFIG.balance.joinBatch} åt gången ungefär var ${s * CONFIG.balance.joinBatch}:e sekund.${low ? ` ${low} bostäder har missnöjda som flyttar ut.` : ''}`;
  if (low) return `Folk flyttar ut ur ${low} bostäder med under ${CONFIG.balance.leaveBelow} glädje. Öppna glädjevyn och se var.`;
  if (state.happiness < CONFIG.balance.joinFrom) return `Ingen flyttar in. Snittglädjen måste upp till ${CONFIG.balance.joinFrom}, och bostäder under ${CONFIG.balance.leaveBelow} tappar folk.`;
  // === KRONA-MAT START: MIGRATION_TEXT ===
  const hasMeal = (state.bread || 0) > 0 || (state.fish || 0) > 0 || (state.apples || 0) > 0 || (state.meat || 0) > 0;
  if (!hasMeal) return 'Ingen flyttar in utan mat (bröd, fisk, äpplen eller kött).';
  // === KRONA-MAT END: MIGRATION_TEXT ===
  return 'Fullt i husen. Bygg bostäder så att fler kan flytta in.';
}
function updateMigration(dt) {
  const s = migrationSeconds();
  // Byter riktningen börjar väntan om
  if (!s || Math.sign(state.moving || 0) !== Math.sign(s)) state.moving = 0;
  if (!s) return;
  const batch = CONFIG.balance.joinBatch;
  state.moving = (state.moving || 0) + dt / (s * batch);
  if (Math.abs(state.moving) < 1) return;
  state.moving = 0;
  let first = null, n = 0;
  for (let i = 0; i < batch; i++) {
    const home = addResident(state);
    if (!home) break;
    first = first || home;
    n++;
  }
  if (!first) return;
  spawnFloatingText(first.x, first.y, `+${n} invånare`, '#4ade80');
  rebuildVillagers(state);
  refreshOpenSheet();
}

function bindRecruitButtons(root) {
  root.querySelectorAll('[data-trade]').forEach(btn => btn.addEventListener('click', () => trade(...btn.dataset.trade.split(':'))));
  root.querySelector('[data-buy-person]')?.addEventListener('click', buyPerson);
  root.querySelectorAll('[data-recruit]').forEach(btn => btn.addEventListener('click', () => recruit(btn.dataset.recruit)));
  // === KRONA-JARN START: BIND_CRAFT ===
  root.querySelectorAll('[data-craft]').forEach(btn => btn.addEventListener('click', () => {
    const [sx, sy, craft] = btn.dataset.craft.split(',');
    const bld = state.tiles[Number(sy)]?.[Number(sx)]?.building;
    if (!bld || bld.type !== 'smithy') return;
    bld.craft = craft;
    sound.click();
    saveGame(true);
    openTileSheet(Number(sx), Number(sy));
    updateUI();
  }));
  root.querySelectorAll('[data-lumber]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sx, sy, mode] = btn.dataset.lumber.split(',');
      const bld = state.tiles[Number(sy)]?.[Number(sx)]?.building;
      if (!bld || bld.type !== 'lumber') return;
      bld.lumberMode = mode === 'clear' ? 'clear' : 'cycle';
      sound.click();
      saveGame(true);
      openTileSheet(Number(sx), Number(sy));
      updateUI();
    });
  });
  // === KRONA-JARN END: BIND_CRAFT ===
  root.querySelectorAll('[data-wanted]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    adjustWanted(...btn.dataset.wanted.split(',').map(Number));
  }));
  root.querySelectorAll('[data-move]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    moveJob(...btn.dataset.move.split(',').map(Number));
  }));
  root.querySelectorAll('[data-move-job]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    const [id, step] = btn.dataset.moveJob.split(',');
    moveJobGroup(id, Number(step));
  }));
  root.querySelectorAll('[data-job-max]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    const [id, delta] = btn.dataset.jobMax.split(',');
    adjustGroupMax(id, Number(delta));
  }));
  root.querySelectorAll('[data-wage]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    cycleWage(btn.dataset.wage);
  }));
  root.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    openTileSheet(...btn.dataset.open.split(',').map(Number));
  }));
  bindJobDrag(root);
}

function bindJobDrag(root) {
  const list = root.querySelector('.job-list');
  if (!list) return;
  list.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (e.target.closest('[data-job-max], [data-wage]')) return;
    const fromHandle = e.target.closest('[data-job-drag]');
    if (e.pointerType === 'touch' && !fromHandle) return;
    const row = e.target.closest('.job-row');
    if (!row || !list.contains(row)) return;
    if (fromHandle) e.preventDefault();
    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;
    let placeholder = null;
    let offsetX = 0;
    let offsetY = 0;
    const sheet = document.getElementById('sheetModal');

    const placeSlot = y => {
      const items = [...list.querySelectorAll('.job-row, .job-placeholder')];
      for (const item of items) {
        if (item === placeholder) continue;
        const box = item.getBoundingClientRect();
        if (y < box.top + box.height / 2) {
          item.before(placeholder);
          return;
        }
      }
      const last = items.filter(el => el !== placeholder).pop();
      if (last) last.after(placeholder);
    };

    const lift = ev => {
      dragging = true;
      const rect = row.getBoundingClientRect();
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      placeholder = document.createElement('div');
      placeholder.className = 'job-placeholder';
      placeholder.style.height = rect.height + 'px';
      row.after(placeholder);
      row.classList.add('job-ghost');
      row.style.width = rect.width + 'px';
      row.style.left = rect.left + 'px';
      row.style.top = rect.top + 'px';
      document.body.appendChild(row);
      sheet?.classList.add('job-dragging');
      try { list.setPointerCapture(pointerId); } catch (err) {}
    };

    const onMove = ev => {
      if (ev.pointerId !== pointerId) return;
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8) return;
        ev.preventDefault();
        lift(ev);
      }
      ev.preventDefault();
      row.style.left = (ev.clientX - offsetX) + 'px';
      row.style.top = (ev.clientY - offsetY) + 'px';
      placeSlot(ev.clientY);
      if (sheet) {
        const box = sheet.getBoundingClientRect();
        if (ev.clientY < box.top + 40) sheet.scrollTop -= 14;
        else if (ev.clientY > box.bottom - 40) sheet.scrollTop += 14;
      }
    };

    const onUp = ev => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
      try { list.releasePointerCapture(pointerId); } catch (err) {}
      sheet?.classList.remove('job-dragging');
      if (!dragging) return;
      placeholder.replaceWith(row);
      row.classList.remove('job-ghost');
      row.style.cssText = '';
      const ids = [...list.querySelectorAll('.job-row')].map(r => r.dataset.job);
      if (applyVisibleJobOrder(ids)) sound.click();
    };

    window.addEventListener('pointermove', onMove, { capture: true, passive: false });
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
  });
}

function attackWith(u, e) {
  const d = UNIT_DEFS[u.type];
  e.hp -= d.atk;
  u.cd = CONFIG.strikeSeconds / wageEff(state, 'soldier');
  if (d.range > 1) arrows.push({ sx: u.x + 0.5, sy: u.y + 0.5, tx: e.x + 0.5, ty: e.y + 0.5, t: 0 });
  spawnBurst(e.x, e.y, '#60a5fa', 8);
  spawnFloatingText(e.x, e.y, `-${d.atk} HP`, '#93c5fd');
}

const targetsFor = u => state.enemies.filter(e => e.hp > 0 && tileGap(u, e) <= UNIT_DEFS[u.type].range);

function selectUnit(id, additive = false) {
  if (!additive) closeAllDrawers();
  else {
    document.getElementById('buildDrawer').classList.remove('open');
    document.getElementById('sheetModal').classList.remove('open');
    document.getElementById('openBuildBtn').classList.remove('active');
    activeSheet = null;
  }
  selectedTiles = [];
  if (additive && selectedUnitIds.has(id)) selectedUnitIds.delete(id);
  else selectedUnitIds.add(id);
  selectedInspectTile = null;
  renderUnitPanel();
}

function selectUnits(ids) {
  closeAllDrawers();
  selectedTiles = [];
  selectedUnitIds = new Set(ids);
  selectedInspectTile = null;
  renderUnitPanel();
}

function selectTileGroup(tiles) {
  closeAllDrawers();
  selectedUnitIds.clear();
  selectedTiles = tiles;
  selectedInspectTile = tiles.length === 1 ? { x: tiles[0].x, y: tiles[0].y } : null;
  renderUnitPanel();
}

function tileIsSelectable(tile) {
  return Boolean(tile && (tile.building || tile.terrain === 'forest' || tile.terrain === 'mountain' || tile.terrain === 'ironhill'));
}

function currentTileSelection() {
  const tiles = selectedTiles.map(t => ({ x: t.x, y: t.y }));
  if (selectedInspectTile) {
    const it = state?.tiles[selectedInspectTile.y]?.[selectedInspectTile.x];
    if (tileIsSelectable(it) && !tiles.some(t => t.x === selectedInspectTile.x && t.y === selectedInspectTile.y)) {
      tiles.push({ x: selectedInspectTile.x, y: selectedInspectTile.y });
    }
  }
  return tiles;
}

function selectTile(x, y, additive = false) {
  const tile = state?.tiles[y]?.[x];
  if (!tileIsSelectable(tile)) return false;
  let tiles = [];
  if (additive) {
    tiles = currentTileSelection();
    const idx = tiles.findIndex(t => t.x === x && t.y === y);
    if (idx >= 0) tiles.splice(idx, 1);
    else tiles.push({ x, y });
  } else {
    tiles = [{ x, y }];
  }
  selectTileGroup(tiles);
  return true;
}

function addTilesToSelection(added) {
  const tiles = currentTileSelection();
  for (const t of added) {
    if (!tiles.some(s => s.x === t.x && s.y === t.y)) tiles.push({ x: t.x, y: t.y });
  }
  selectTileGroup(tiles);
}

function renderUnitPanel() {
  const panel = document.getElementById('unitPanel');
  const actionsEl = document.getElementById('multiTileActions');
  const selected = getSelectedUnits();

  if (selected.length === 0 && selectedTiles.length > 0 && state) {
    selectedTiles = selectedTiles.filter(({ x, y }) => {
      const t = state.tiles[y]?.[x];
      return t && (t.building || t.terrain === 'forest' || t.terrain === 'mountain' || t.terrain === 'ironhill');
    });
  }

  panel.classList.toggle('visible', selected.length > 0 || selectedTiles.length > 0);
  if (selected.length === 0 && selectedTiles.length === 0) {
    actionsEl.style.display = 'none';
    actionsEl.innerHTML = '';
    return;
  }

  const icon = document.getElementById('unitIcon');
  if (selected.length > 0) {
    const commonMode = selected.every(u => (u.mode || 'near') === (selected[0].mode || 'near'))
      ? (selected[0].mode || 'near')
      : null;

    if (selected.length === 1) {
      const u = selected[0];
      const d = UNIT_DEFS[u.type];
      if (icon.dataset.type !== u.type) {
        icon.dataset.type = u.type;
        icon.innerHTML = svgIcon(u.type, 26);
      }
      document.getElementById('unitTitle').textContent = d.name;
      document.getElementById('unitHp').textContent = `HP ${Math.ceil(u.hp)}/${unitMaxHp(u)}`;
      document.getElementById('unitStats').textContent = `Skada ${d.atk} · Försvar ${unitArmor(u)} · Räckvidd ${d.range} · ${d.speed >= 1 ? 'Snabb' : 'Långsam'}`;
      const guardB = u.mode === 'guard' && u.guardTile && state.tiles[u.guardTile.y]?.[u.guardTile.x]?.building;
      const modeHint = (u.mode || 'near') === 'all' ? 'Attackerar alla fiender på ön'
        : (u.mode || 'near') === 'guard' && guardB ? `Vaktar ${BUILD_DEFS[guardB.type].name} (${u.guardTile.x + 1}, ${u.guardTile.y + 1})`
        : (u.mode || 'near') === 'guard' ? 'Välj en byggnad att vakta'
        : 'Attackerar bara fiender i närheten';
      document.getElementById('unitHint').textContent =
        pickingGuardBuilding ? `${TAP} på den byggnad soldaten ska vakta`
        : u.targetId ? 'Anfaller fienden'
        : u.dest ? `På väg. ${TAP} på en annan plats för att ändra.`
        : modeHint;
    } else {
      const swords = selected.filter(u => u.type === 'sword').length;
      const archers = selected.filter(u => u.type === 'archer').length;
      const firstType = selected[0].type;
      if (icon.dataset.type !== firstType) {
        icon.dataset.type = firstType;
        icon.innerHTML = svgIcon(firstType, 26);
      }
      const parts = [];
      if (swords) parts.push(`${swords} ${swords > 1 ? 'svärdsmän' : 'svärdsman'}`);
      if (archers) parts.push(`${archers} bågskytt${archers > 1 ? 'ar' : ''}`);
      document.getElementById('unitTitle').textContent = `${selected.length} soldater valda`;
      document.getElementById('unitHp').textContent = parts.join(', ');
      const totalHp = Math.ceil(selected.reduce((s, u) => s + u.hp, 0));
      const maxHp = selected.reduce((s, u) => s + unitMaxHp(u), 0);
      document.getElementById('unitStats').textContent = `Total HP ${totalHp}/${maxHp}`;
      document.getElementById('unitHint').textContent =
        pickingGuardBuilding ? `${TAP} på den byggnad gruppen ska vakta`
        : commonMode === 'all' ? 'Attackerar alla fiender på ön'
        : commonMode === 'guard' ? `Vaktar en byggnad. ${TAP} dit gruppen ska gå.`
        : commonMode === 'near' ? 'Attackerar bara fiender i närheten'
        : `${TAP} dit gruppen ska gå, eller på en fiende för att anfalla`;
    }

    actionsEl.style.display = 'flex';
    actionsEl.innerHTML = '';
    const modes = [
      ['all', 'Alla på ön'],
      ['near', 'Bara nära'],
      ['guard', 'Vakta byggnad']
    ];
    for (const [m, label] of modes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = (m === 'guard' && pickingGuardBuilding) || (!pickingGuardBuilding && commonMode === m);
      btn.className = `place-btn${isActive ? ' confirm' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        sound.click();
        if (m === 'guard') {
          pickingGuardBuilding = true;
          renderUnitPanel();
          return;
        }
        pickingGuardBuilding = false;
        for (const u of selected) {
          u.mode = m;
          u.guardTile = null;
        }
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    return;
  }

  // Flera markerade byggnader eller skog/berg
  const tiles = selectedTiles.map(({ x, y }) => state.tiles[y][x]);
  const buildings = tiles.filter(t => t.building);
  actionsEl.style.display = 'flex';
  actionsEl.innerHTML = '';

  if (buildings.length > 0) {
    const firstType = buildings[0].building.type;
    if (icon.dataset.type !== firstType) {
      icon.dataset.type = firstType;
      icon.innerHTML = svgIcon(firstType, 26);
    }
    const damaged = buildings.filter(t => t.building.hp < t.building.maxHp);
    const demolishable = buildings.filter(t => t.building.type !== 'castle');

    document.getElementById('unitTitle').textContent = `${buildings.length} byggnad${buildings.length > 1 ? 'er' : ''} vald${buildings.length > 1 ? 'a' : ''}`;
    document.getElementById('unitHp').textContent = '';
    document.getElementById('unitStats').textContent = '';
    document.getElementById('unitHint').textContent = (IS_TOUCH ? 'Välj åtgärd.' : 'Välj åtgärd. R vrider byggnaderna.');

    if (damaged.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Reparera (${damaged.length})`;
      btn.addEventListener('click', () => {
        let count = 0;
        for (const t of damaged) if (repairBuilding(t.x, t.y)) count++;
        if (count > 0) showToast(`Reparerade ${count} byggnad${count > 1 ? 'er' : ''}`);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    if (demolishable.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn cancel';
      btn.textContent = `Riv (${demolishable.length})`;
      btn.addEventListener('click', () => {
        for (const t of demolishable) demolishBuilding(t.x, t.y);
        selectedTiles = [];
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
  } else {
    const forests = tiles.filter(t => t.terrain === 'forest');
    const mountains = tiles.filter(t => t.terrain === 'mountain' || t.terrain === 'ironhill');
    const firstIcon = forests.length ? 'wood' : mountains.some(t => t.terrain === 'ironhill') ? 'iron' : 'stone';
    if (icon.dataset.type !== firstIcon) {
      icon.dataset.type = firstIcon;
      icon.innerHTML = svgIcon(firstIcon, 26);
    }
    const parts = [];
    if (forests.length) parts.push(`${forests.length} skog${forests.length > 1 ? 'ar' : ''}`);
    const hills = mountains.filter(t => t.terrain === 'mountain').length;
    const ironhills = mountains.filter(t => t.terrain === 'ironhill').length;
    if (hills) parts.push(`${hills} berg`);
    if (ironhills) parts.push(`${ironhills} järnberg`);
    document.getElementById('unitTitle').textContent = parts.join(' och ');
    document.getElementById('unitHp').textContent = '';
    document.getElementById('unitStats').innerHTML = forests.length
      ? withResIcons(`Ger +${forests.length * CONFIG.forestWood} trä`)
      : withResIcons(`Kostar ${mountains.length * CONFIG.mountainCost} guld`);
    document.getElementById('unitHint').textContent = 'Rensa markerade rutor på en gång';

    if (forests.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Skövla (${forests.length})`;
      btn.addEventListener('click', () => {
        for (const t of forests) clearTerrain(t.x, t.y);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    if (mountains.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Spräng (${mountains.length})`;
      btn.addEventListener('click', () => {
        for (const t of mountains) clearTerrain(t.x, t.y);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
  }
}

function canWalkThrough(t) {
  if (t.terrain === 'water' || t.terrain === 'mountain' || t.terrain === 'ironhill') return false;
  if (t.building && t.building.type !== 'road') return false;
  return !enemyAt(t.x, t.y);
}

function assignGroupDestinations(units, cx, cy) {
  if (units.length === 1) {
    const tile = state.tiles[cy][cx];
    if (canStandOn(tile) && findStep(units[0], t => t === tile)) {
      units[0].dest = { x: cx, y: cy };
      units[0].targetId = null;
      return true;
    }
    return false;
  }
  const reserved = new Set();
  const candidates = [];
  const seen = new Set([`${cx},${cy}`]);
  const queue = [state.tiles[cy][cx]];
  while (queue.length && candidates.length < units.length * 4) {
    const t = queue.shift();
    const occupant = unitAt(t.x, t.y);
    if (canWalkThrough(t) && (!occupant || selectedUnitIds.has(occupant.id))) {
      candidates.push(t);
    }
    for (const nb of neighbors(t.x, t.y)) {
      const k = `${nb.x},${nb.y}`;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(nb);
      }
    }
  }
  let assigned = false;
  const sorted = [...units].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  for (const u of sorted) {
    const spot = candidates.find(t => !reserved.has(`${t.x},${t.y}`) && ((t.x === u.x && t.y === u.y) || findStep(u, g => g === t)));
    if (spot) {
      reserved.add(`${spot.x},${spot.y}`);
      u.dest = (spot.x === u.x && spot.y === u.y) ? null : { x: spot.x, y: spot.y };
      u.targetId = null;
      assigned = true;
    }
  }
  return assigned;
}

// Returnerar true om trycket handlade om en soldat
function handleUnitTap(pt, cell, shiftKey = false) {
  if (!state.castle) return false;
  // Figuren sticker upp ovanför sin ruta, så träffytan följer figuren
  const hit = list => list.find(o => {
    const at = drawPos(o);
    const p = window.View3D?.project(at.x + 0.5, at.y + 0.5, 0.3);
    return p && Math.hypot(pt.x - p.x, pt.y - p.y) < Math.max(18, p.unit * 0.35);
  }) || (cell && list.find(o => o.x === cell.gx && o.y === cell.gy));

  const selected = getSelectedUnits();
  if (pickingGuardBuilding) {
    if (!selected.length) {
      pickingGuardBuilding = false;
    } else {
      const mine = hit(state.units);
      if (mine) {
        pickingGuardBuilding = false;
        sound.click();
        selectUnit(mine.id, shiftKey);
        return true;
      }
      if (cell) {
        const tile = state.tiles[cell.gy][cell.gx];
        if (tile?.building && tile.building.type !== 'road') {
          for (const u of selected) {
            u.mode = 'guard';
            u.guardTile = { x: cell.gx, y: cell.gy };
            u.dest = null;
            u.targetId = null;
          }
          pickingGuardBuilding = false;
          sound.click();
          renderUnitPanel();
          return true;
        }
      }
      return true;
    }
  }
  if (selected.length > 0) {
    const foe = hit(state.enemies);
    if (foe) {
      for (const u of selected) {
        u.targetId = foe.id;
        u.dest = null;
      }
      sound.click();
      renderUnitPanel();
      return true;
    }
  }
  const mine = hit(state.units);
  if (mine) {
    sound.click();
    selectUnit(mine.id, shiftKey);
    return true;
  }
  if (selected.length > 0 && cell) {
    if (assignGroupDestinations(selected, cell.gx, cell.gy)) {
      sound.click();
      renderUnitPanel();
      return true;
    }
  }
  if (selected.length > 0) {
    selectedUnitIds.clear();
    renderUnitPanel();
    return true;
  }
  return false;
}

// Går dit hen blivit skickad, jagar sitt mål och följer inställningen (alla, nära eller vakta byggnad)
function updateUnits(dt) {
  for (const u of state.units) {
    const d = UNIT_DEFS[u.type];
    advanceAnim(u, dt);
    u.cd = Math.max(0, (u.cd || 0) - dt);
    if (!state.enemies.some(e => tileGap(u, e) <= 1) && state.bread > 0 && u.hp < d.hp) u.hp = Math.min(d.hp, u.hp + dt);

    const target = u.targetId && state.enemies.find(e => e.id === u.targetId && e.hp > 0);
    if (u.targetId && !target) u.targetId = null;

    if (u.mode === 'guard' && (!u.guardTile || !state.tiles[u.guardTile.y]?.[u.guardTile.x]?.building)) {
      u.mode = 'near';
      u.guardTile = null;
    }
    if (u.md && u.mt < u.md) continue; // mitt i ett steg

    const mode = u.mode || 'near';
    let autoTarget = null;
    if (!u.dest && !target) {
      const living = state.enemies.filter(e => e.hp > 0);
      if (mode === 'all') {
        autoTarget = living.sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      } else if (mode === 'guard' && u.guardTile) {
        const radius = Math.max(d.range, 4);
        autoTarget = living
          .filter(e => tileGap(u.guardTile, e) <= radius || tileGap(u, e) <= radius)
          .sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      } else {
        const radius = Math.max(d.range, 4);
        autoTarget = living
          .filter(e => tileGap(u, e) <= radius)
          .sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      }
    }

    const activeTarget = target || autoTarget;
    const chasing = activeTarget && tileGap(u, activeTarget) > d.range;
    if (u.dest || chasing) {
      const goal = u.dest && state.tiles[u.dest.y][u.dest.x];
      const route = findRoute(u, goal ? t => t === goal : t => tileGap(t, activeTarget) <= d.range);
      if (route) {
        const step = unitWalk(u, route);
        if (step === goal) u.dest = null;
        continue;
      }
      u.dest = null;
    } else if (mode === 'guard' && u.guardTile && !activeTarget && tileGap(u, u.guardTile) > 2) {
      const route = findRoute(u, t => tileGap(t, u.guardTile) <= 1);
      if (route) {
        unitWalk(u, route);
        continue;
      }
    }

    if (u.cd > 0) continue;
    const inRange = targetsFor(u);
    const foe = (activeTarget && inRange.includes(activeTarget)) ? activeTarget : inRange.sort((a, b) => a.hp - b.hp)[0];
    if (foe) attackWith(u, foe);
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}

function startCastleStep() {
  selectedUnitIds.clear();
  selectedTiles = [];
  pendingBuildTile = null;
  pendingBuildRot = 0;
  selectedBuildId = state && !state.castle ? 'castle' : null;
  renderPlacePanel();
}

function focusCastle() {
  window.View3D?.focusCastle();
}

// Räknesteg kvar till nästa räd, och ungefär hur många sekunder det blir
function getNextRaidTurnInfo() {
  const t = state.turn;
  const { firstTurn, intervalTurns } = CONFIG.raids;
  const turnsLeft = t < firstTurn ? firstTurn - t : intervalTurns - ((t - firstTurn) % intervalTurns);
  const seconds = Math.max(0, Math.ceil(turnsLeft * CONFIG.daySeconds - (state.dayTime || 0)));
  return { turnsLeft, seconds, imminent: turnsLeft <= 1 };
}

function raidDaysText(turnsLeft) {
  return turnsLeft === 1 ? '1 dag' : `${turnsLeft} dagar`;
}

function getCoastalThreatTiles() {
  const raidInfo = getNextRaidTurnInfo();
  const list = [];
  // Förvarning: visa rutorna där nästa räd faktiskt landstiger
  if (raidInfo.imminent && raidInfo.turnsLeft > 0) {
    for (const [x, y] of pickRaidSpawnTiles(state.turn + raidInfo.turnsLeft)) {
      list.push({ x, y, urgent: false });
    }
  }
  for (const e of state.enemies) {
    if (e.hp > 0) list.push({ x: e.x, y: e.y, urgent: true });
  }
  return list;
}

// Antal steg till (sx, sy) från varje landruta. Vattnet ändras aldrig under ett spel.
const walkCache = new WeakMap();
function floodDistances(sx, sy) {
  let cache = walkCache.get(state.tiles);
  if (!cache) walkCache.set(state.tiles, cache = new Map());
  const key = `${sx},${sy}`;
  if (cache.has(key)) return cache.get(key);
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  dist[sy][sx] = 0;
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const nb of neighbors(x, y)) {
      if (nb.terrain === 'water' || dist[nb.y][nb.x] !== Infinity) continue;
      dist[nb.y][nb.x] = dist[y][x] + 1;
      queue.push([nb.x, nb.y]);
    }
  }
  cache.set(key, dist);
  return dist;
}

function castlePos() {
  const mid = Math.floor(CONFIG.gridSize / 2);
  return state.castle || { x: mid, y: mid };
}

function walkDistances() {
  const c = castlePos();
  return floodDistances(c.x, c.y);
}

// Fiender går runt hus: bara vatten och byggnader (utom väg) stoppar
let raidWalkGen = 0;
const raidFloodMemo = new Map();
function bumpRaidWalk() {
  raidWalkGen++;
  raidFloodMemo.clear();
}
function raidPassable(x, y) {
  const t = state.tiles[y]?.[x];
  if (!t || t.terrain === 'water') return false;
  const b = t.building;
  return !b || b.type === 'road';
}
const RAID_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function raidSteps(x, y) {
  const out = [];
  for (const [dx, dy] of RAID_DIRS) {
    const nx = x + dx, ny = y + dy;
    if (!raidPassable(nx, ny)) continue;
    if (dx && dy && !(raidPassable(x + dx, y) && raidPassable(x, y + dy))) continue;
    const road = state.tiles[ny][nx].building ? ROAD_COST : 1;
    out.push([nx, ny, road * (dx && dy ? Math.SQRT2 : 1)]);
  }
  return out;
}
function raidFlood(tx, ty) {
  const key = `${tx},${ty},${raidWalkGen}`;
  const hit = raidFloodMemo.get(key);
  if (hit) return hit;
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  const queue = [];
  const tile = state.tiles[ty]?.[tx];
  const b = tile?.building && tile.building.type !== 'part' ? tile.building : null;
  const cells = b ? footprint(tx, ty, b.type, b.rot) : [[tx, ty]];
  for (const [x, y] of cells) {
    if (!state.tiles[y]?.[x]) continue;
    dist[y][x] = 0;
    queue.push([x, y]);
  }
  // Fiender går i alla riktningar: en diagonal kostar 1,41 och får inte skära hörn
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [nx, ny, cost] of raidSteps(x, y)) {
      const d = dist[y][x] + cost;
      if (d >= dist[ny][nx]) continue;
      dist[ny][nx] = d;
      queue.push([nx, ny]);
    }
  }
  raidFloodMemo.set(key, dist);
  return dist;
}
const RAID_MISSION_NAME = {
  loot: 'rån',
  kidnap: 'kidnappning',
  castle: 'stormning',
  burn: 'brand',
  flee: 'flykt'
};
function missionGoal(e) {
  if (!e) return castlePos();
  if (e.mission === 'flee') return { x: e.homeX, y: e.homeY };
  if (e.tx != null && e.ty != null) return { x: e.tx, y: e.ty };
  return castlePos();
}
function nearRaidTarget(e) {
  const g = missionGoal(e);
  const tile = state.tiles[g.y]?.[g.x];
  const b = tile?.building && tile.building.type !== 'part' ? tile.building : null;
  if (e.mission === 'flee' || !b) return e.x === g.x && e.y === g.y;
  return footprint(g.x, g.y, b.type, b.rot).some(([x, y]) => tileGap(e, { x, y }) <= 1);
}
function enemyStepCandidates(x, y, who) {
  const e = who || state.enemies.find(en => en.x === x && en.y === y);
  const goal = missionGoal(e);
  const dist = raidFlood(goal.x, goal.y);
  const here = dist[y][x];
  if (here === Infinity) return [];
  const pack = state.enemies.filter(en => en !== e && en.hp > 0 && (en.wave == null || en.wave === e.wave));
  const px = pack.length ? pack.reduce((s, p) => s + p.x, 0) / pack.length : x;
  const py = pack.length ? pack.reduce((s, p) => s + p.y, 0) / pack.length : y;
  return raidSteps(x, y)
    .map(([nx, ny, cost]) => ({ x: nx, y: ny, cost }))
    .filter(nb => dist[nb.y][nb.x] < here)
    .sort((a, b) => dist[a.y][a.x] - dist[b.y][b.x]
      || Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py)
      || Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y))
    .map(nb => [nb.x, nb.y]);
}
// Fienden går rakt mot en punkt några rutor fram i valfri vinkel, så länge det inte är dyrare än vägen
function enemyRoute(e) {
  const goal = missionGoal(e);
  const dist = raidFlood(goal.x, goal.y);
  const pts = [{ x: e.x, y: e.y }];
  for (let k = 0; k < 6; k++) {
    const last = pts[pts.length - 1];
    const nxt = enemyStepCandidates(last.x, last.y, e)[0];
    if (!nxt) break;
    pts.push({ x: nxt[0], y: nxt[1] });
    if (dist[nxt[1]][nxt[0]] < 1.5) break;
  }
  if (pts.length < 2) return null;
  const to = smoothPath(pts, t => raidPassable(t.x, t.y), t => roadAt(t) ? ROAD_COST : 1, 3.5)[0];
  return { x: to.x, y: to.y, secs: CONFIG.enemyStepSeconds * Math.hypot(to.x - e.x, to.y - e.y) };
}
function pickRaidTarget(mission, used) {
  const built = state.tiles.flat().filter(t => t.building && t.building.type !== 'part' && !t.building.build);
  const unused = t => !used.has(`${t.x},${t.y}`);
  if (mission === 'loot') {
    const treas = built.find(t => t.building.type === 'treasury' && unused(t));
    if (treas) return { x: treas.x, y: treas.y };
    if (state.castle) return { x: state.castle.x, y: state.castle.y };
    return null;
  }
  if (mission === 'castle') {
    return state.castle ? { x: state.castle.x, y: state.castle.y } : null;
  }
  if (mission === 'kidnap') {
    const homes = built.filter(t => ['house', 'townhouse', 'manor'].includes(t.building.type) && unused(t));
    if (!homes.length) return pickRaidTarget('loot', used);
    const c = castlePos();
    homes.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    return { x: homes[0].x, y: homes[0].y, keep: 'kidnap' };
  }
  if (mission === 'burn') {
    const rank = { warehouse: 0, granary: 1, mill: 2, bakery: 3, lumber: 4, harbor: 5, smithy: 6, tavern: 7, farm: 8, house: 9 };
    const cands = built.filter(t =>
      t.building.type !== 'castle' && t.building.type !== 'road' && !isWallType(t.building.type) && unused(t));
    cands.sort((a, b) => (rank[a.building.type] ?? 20) - (rank[b.building.type] ?? 20));
    if (!cands.length) return pickRaidTarget('loot', used);
    return { x: cands[0].x, y: cands[0].y, keep: 'burn' };
  }
  return pickRaidTarget('loot', used);
}
function raidMissionPlan(n, wave) {
  const early = ['loot', 'burn', 'kidnap'];
  const later = ['loot', 'castle', 'burn', 'kidnap'];
  const cycle = wave < 2 ? early : later;
  const main = cycle[wave % cycle.length];
  const side = cycle[(wave + 1) % cycle.length];
  const nMain = Math.max(1, Math.ceil(n * 0.75));
  return Array.from({ length: n }, (_, i) => i < nMain ? main : side);
}
function startFlee(e) {
  e.mission = 'flee';
  e.tx = e.homeX;
  e.ty = e.homeY;
}
function raidSteal(e) {
  const wave = e.wave || 0;
  const take = (key, n) => {
    const got = Math.min(Math.floor(state[key] || 0), n);
    if (got > 0) addGoods(key, -got);
    return got;
  };
  const gold = take('gold', 8 + wave * 6);
  const wood = take('wood', 6 + wave * 4);
  const bread = take('bread', 4 + wave * 2);
  const stone = gold + wood + bread === 0 ? take('stone', 6 + wave * 3) : 0;
  const bits = [
    gold && `${gold} guld`,
    wood && `${wood} trä`,
    bread && `${bread} bröd`,
    stone && `${stone} sten`
  ].filter(Boolean);
  shiftAllJoy(state, -3);
  showToast(bits.length ? `Rånare stal ${bits.join(', ')}` : 'Rånarna fann tomma kistor');
  startFlee(e);
}
function raidKidnap(e) {
  if (state.pop > 0) {
    removeResident(state);
    trimUnits(state);
    shiftAllJoy(state, -10);
    recalcPop(state);
    rebuildVillagers(state);
    showToast('Rånarna kidnappade en invånare');
    if (state.pop === 0) state.defeat = 'deserted';
  } else {
    showToast('Rånarna fann ingen att ta');
  }
  startFlee(e);
}
function raidHitBuilding(e, nx, ny, isTarget) {
  const hit = anchorOf(nx, ny);
  const b = state.tiles[hit.y]?.[hit.x]?.building;
  if (!b) return false;
  if (e.atkCd > 0) return true;
  e.atkCd = CONFIG.strikeSeconds;
  const dmg = enemyHit(e);
  b.hp -= dmg;
  spawnBurst(nx, ny, '#f87171', 8);
  spawnFloatingText(nx, ny, `-${dmg} HP`, '#f87171');
  if (b.hp > 0) return true;
  if (b.type === 'castle') {
    b.hp = 0;
    state.defeat = 'castle';
    return true;
  }
  const name = BUILD_DEFS[b.type].name;
  removeBuildingAt(hit.x, hit.y);
  recalcPop(state);
  rebuildVillagers(state);
  showToast(`${name} brändes`);
  if (isTarget && e.mission === 'burn') startFlee(e);
  else if (!isTarget) e.wrecksLeft = Math.max(0, (e.wrecksLeft || 0) - 1);
  return true;
}
function blockingRaidNeighbor(e) {
  const goal = missionGoal(e);
  const nbs = neighbors(e.x, e.y).filter(t => t.building && t.building.type !== 'road');
  nbs.sort((a, b) => {
    const wa = isWallType(a.building.type) ? 0 : 1;
    const wb = isWallType(b.building.type) ? 0 : 1;
    if (wa !== wb) return wa - wb;
    return Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y);
  });
  return nbs[0] || null;
}

function canWalkToCenter(x, y) {
  return walkDistances()[y][x] !== Infinity;
}

const oceanCache = new WeakMap();
function getOceanTiles() {
  let ocean = oceanCache.get(state.tiles);
  if (ocean) return ocean;
  const n = CONFIG.gridSize;
  ocean = Array.from({ length: n }, () => new Array(n).fill(false));
  const queue = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if ((x === 0 || y === 0 || x === n - 1 || y === n - 1) && state.tiles[y][x].terrain === 'water') {
        ocean[y][x] = true;
        queue.push([x, y]);
      }
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const nb of neighbors(x, y)) {
      if (nb.terrain !== 'water' || ocean[nb.y][nb.x]) continue;
      ocean[nb.y][nb.x] = true;
      queue.push([nb.x, nb.y]);
    }
  }
  oceanCache.set(state.tiles, ocean);
  return ocean;
}

// Landstigningsplatser: tomma kustrutor på land vid öppet hav (inte insjöar) med en gångväg till borgen
function getLandingTiles() {
  const ocean = getOceanTiles();
  const out = [];
  for (const row of state.tiles) {
    for (const t of row) {
      if (t.terrain === 'water' || t.building || unitAt(t.x, t.y)) continue;
      if (!neighbors(t.x, t.y).some(nb => ocean[nb.y][nb.x])) continue;
      if (canWalkToCenter(t.x, t.y)) out.push([t.x, t.y]);
    }
  }
  return out;
}

function raidWave(turn) {
  if (turn < CONFIG.raids.firstTurn) return 0;
  return Math.floor((turn - CONFIG.raids.firstTurn) / CONFIG.raids.intervalTurns);
}
function raidGrowth() {
  return Math.sqrt(Math.min(1, (state?.pop || 0) / CONFIG.raids.fullPop));
}
function getRaidSize(turn) {
  const r = CONFIG.raids;
  return Math.round(r.baseSize + (r.maxSize - r.baseSize) * raidGrowth());
}
function getRaidPower() {
  return CONFIG.raids.maxPower * raidGrowth();
}

// Väljer en egen ruta åt varje fiende så länge det finns lediga
function pickRaidSpawnTiles(turn, count = getRaidSize(turn)) {
  const landing = getLandingTiles();
  if (!landing.length) return [];
  const taken = new Set(state.enemies.map(e => `${e.x},${e.y}`));
  const free = landing.filter(([x, y]) => !taken.has(`${x},${y}`));
  if (!free.length) return landing.slice(0, count);
  const seed = free[(turn * 11) % free.length];
  free.sort((a, b) => {
    const da = Math.abs(a[0] - seed[0]) + Math.abs(a[1] - seed[1]);
    const db = Math.abs(b[0] - seed[0]) + Math.abs(b[1] - seed[1]);
    return da - db || a[1] - b[1] || a[0] - b[0];
  });
  return free.slice(0, count);
}

// Flyttar fiender som sitter fast (t.ex. i vattnet i en äldre sparfil)
function rescueStuckEnemies() {
  const stuck = state.enemies.filter(e => state.tiles[e.y][e.x].terrain === 'water' || !canWalkToCenter(e.x, e.y));
  if (!stuck.length) return;
  state.enemies = state.enemies.filter(e => !stuck.includes(e));
  const spots = pickRaidSpawnTiles(state.turn, stuck.length);
  spots.forEach(([x, y], i) => state.enemies.push({ ...stuck[i], x, y }));
}

function spawnEnemiesIfDue() {
  const t = state.turn;
  if (t < CONFIG.raids.firstTurn) return;
  if ((t - CONFIG.raids.firstTurn) % CONFIG.raids.intervalTurns !== 0) return;

  const spots = pickRaidSpawnTiles(t);
  const wave = raidWave(t);
  const plan = raidMissionPlan(spots.length, wave);
  const used = new Set();
  const landed = [];
  const shared = new Map();
  spots.forEach(([ex, ey], i) => {
    const wanted = plan[i];
    let packed = shared.get(wanted);
    if (!packed) {
      let mission = wanted;
      let target = pickRaidTarget(mission, used);
      if (target?.keep) mission = target.keep;
      else if (mission === 'kidnap' || mission === 'burn') {
        if (!target || (state.castle && target.x === state.castle.x && target.y === state.castle.y)) mission = 'loot';
      }
      if (!target) target = state.castle ? { x: state.castle.x, y: state.castle.y } : { x: ex, y: ey };
      packed = { mission, target };
      shared.set(wanted, packed);
      used.add(`${target.x},${target.y}`);
    }
    const { mission, target } = packed;
    const power = getRaidPower();
    const hp = Math.round(34 + power * 14);
    const wrecksLeft = mission === 'castle' ? 4 : 1;
    const foe = {
      id: Date.now() + '_' + i + '_' + Math.random(),
      x: ex,
      y: ey,
      hp,
      maxHp: hp,
      atk: Math.round(7 + power * 3),
      mission,
      tx: target.x,
      ty: target.y,
      homeX: ex,
      homeY: ey,
      wave,
      wrecksLeft
    };
    state.enemies.push(foe);
    landed.push(foe);
    spawnFloatingText(ex, ey, RAID_MISSION_NAME[mission] || 'Fiende', '#f87171');
  });
  if (!spots.length) return;
  const kinds = [...new Set(landed.map(e => RAID_MISSION_NAME[e.mission]))].join(', ');
  showToast(`${spots.length} fiender har landstigit: ${kinds}`);
  sound.alert();
}

// Rörelsen ritas mjukt från förra rutan till den nya
function moveTo(o, x, y, seconds) {
  o.fx = o.x;
  o.fy = o.y;
  o.mt = 0;
  o.md = seconds;
  o.x = x;
  o.y = y;
}
function advanceAnim(o, dt) {
  if (o.md) o.mt = Math.min(o.md, o.mt + dt);
}
function drawPos(o) {
  if (!o.md) return o;
  const t = o.mt / o.md;
  return { x: o.fx + (o.x - o.fx) * t, y: o.fy + (o.y - o.fy) * t };
}

let towerCooldowns = new WeakMap();
function fireArrow(fromX, fromY, e, dmg, height = 0.55) {
  e.hp -= dmg;
  arrows.push({ sx: fromX, sy: fromY, tx: e.x + 0.5, ty: e.y + 0.5, t: 0, sz: height });
  spawnBurst(e.x, e.y, '#fbbf24', 7);
  spawnFloatingText(e.x, e.y, `-${dmg} HP`, '#fde047');
}
function updateTowers(dt) {
  if (!state.enemies.length) return;
  const wf = getWorkforce();
  const idle = wf.idle;
  const towerEff = wf.eff.get('tower') || 1;
  for (const row of state.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      const isCastle = b.type === 'castle';
      if (b.type !== 'tower' && !isCastle) continue;
      if (!isCastle && idle.has(`${t.x},${t.y}`)) continue;
      const cd = (towerCooldowns.get(b) || 0) - dt;
      towerCooldowns.set(b, cd);
      if (cd > 0) continue;
      const range = (isCastle ? 4.2 : 3.6) + (b.level - 1) * 0.7;
      const dmg = 9 * b.level;
      const foes = state.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= range);
      if (!foes.length) continue;
      if (isCastle) {
        const corners = [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]];
        const taken = new Set();
        for (const [dx, dy] of corners) {
          const cx = t.x + 0.5 + dx, cy = t.y + 0.5 + dy;
          const e = foes
            .filter(f => !taken.has(f) && f.hp > 0)
            .sort((a, b) => Math.hypot(a.x + 0.5 - cx, a.y + 0.5 - cy) - Math.hypot(b.x + 0.5 - cx, b.y + 0.5 - cy))[0];
          if (!e) continue;
          taken.add(e);
          fireArrow(cx, cy, e, dmg, 1.15);
        }
      } else {
        fireArrow(t.x + 0.5, t.y + 0.5, foes[0], dmg, 0.85);
      }
      towerCooldowns.set(b, CONFIG.strikeSeconds / (isCastle ? 1 : towerEff));
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}

// Fienders anfallsvärde gällde per tur; ett hugg är en del av det
const enemyHit = e => Math.round(e.atk * 0.28);

function updateEnemies(dt) {
  for (const e of state.enemies) {
    advanceAnim(e, dt);
    e.moveCd = (e.moveCd ?? CONFIG.enemyStepSeconds) - dt;
    e.atkCd = Math.max(0, (e.atkCd || 0) - dt);
    if (!e.mission) {
      e.mission = 'castle';
      e.tx = castlePos().x;
      e.ty = castlePos().y;
      e.homeX = e.homeX ?? e.x;
      e.homeY = e.homeY ?? e.y;
      e.wrecksLeft = e.wrecksLeft ?? 1;
    }

    // En soldat intill hejdar fienden, som slåss i stället för att gå vidare
    const guard = state.units.find(u => tileGap(u, e) <= 1);
    if (guard) {
      if (e.atkCd > 0) continue;
      e.atkCd = CONFIG.strikeSeconds;
      const dmg = Math.max(2, enemyHit(e) - unitArmor(guard));
      guard.hp -= dmg;
      spawnBurst(guard.x, guard.y, '#f87171', 8);
      spawnFloatingText(guard.x, guard.y, `-${dmg} HP`, '#f87171');
      if (guard.hp <= 0) {
        state.units = state.units.filter(u => u !== guard);
        removeResident(state);
        showToast(`${UNIT_DEFS[guard.type].name} stupade`);
        if (state.pop === 0) state.defeat = 'deserted';
      }
      continue;
    }

    if (nearRaidTarget(e)) {
      if (e.mission === 'flee') {
        e.hp = 0;
        spawnFloatingText(e.x, e.y, 'Flyr', '#fdba74');
        continue;
      }
      if (e.mission === 'loot') { raidSteal(e); continue; }
      if (e.mission === 'kidnap') { raidKidnap(e); continue; }
      const g = missionGoal(e);
      const cell = footprint(
        g.x, g.y,
        state.tiles[g.y][g.x].building?.type || 'castle',
        state.tiles[g.y][g.x].building?.rot
      ).find(([x, y]) => tileGap(e, { x, y }) <= 1);
      if (cell) raidHitBuilding(e, cell[0], cell[1], true);
      continue;
    }

    const next = enemyStepCandidates(e.x, e.y)[0];
    if (!next) {
      const block = blockingRaidNeighbor(e);
      if (block && (e.wrecksLeft > 0 || e.mission === 'castle')) {
        raidHitBuilding(e, block.x, block.y, false);
      } else if (e.mission !== 'flee') {
        startFlee(e);
      } else {
        e.hp = 0;
      }
      continue;
    }
    if (e.moveCd <= 0) {
      const r = enemyRoute(e) || { x: next[0], y: next[1], secs: CONFIG.enemyStepSeconds };
      e.moveCd = r.secs;
      moveTo(e, r.x, r.y, r.secs);
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}

function emitTurnFloatingPopups(econ) {
  for (const item of econ.yields.slice(0, 14)) {
    spawnFloatingText(item.x, item.y, item.text, item.color);
  }
  if (econ.taxGold > 0) {
    spawnFloatingText(state.castle.x, state.castle.y, `+${econ.taxGold} skatt`, '#fbbf24');
  }
}

function showEndScreen(title, text) {
  closeAllDrawers();
  document.getElementById('endTitle').textContent = title;
  document.getElementById('endText').textContent = text;
  document.getElementById('endOverlay').style.display = 'flex';
}

function hideEndScreen() {
  document.getElementById('endOverlay').style.display = 'none';
}

// Kontrolleras efter varje tur
function checkOutcome() {
  if (!state.defeat) return;
  if (simQuiet) return;
  // Ett förlorat rike ska inte gå att ladda igen
  try { localStorage.removeItem(CONFIG.saveKey); } catch (e) {}
  refreshLoadButton();
  const why = state.defeat === 'castle'
    ? 'Fienderna har stormat kungaborgen.'
    : 'Brödet tog slut och alla invånare har lämnat ön.';
  sound.alert();
  showEndScreen('Riket har fallit', `${why} Du höll ut till ${CONFIG.seasons[state.seasonIdx].name.toLowerCase()}n år ${yearOf(state.turn)}.`);
}

// === BOENDE START: DAILY ===
// Ändrar glädjen i alla bostäder lika mycket (rånare, fest)
function shiftAllJoy(s, delta) {
  for (const h of homeListOf(s)) h.b.joy = Math.round(Math.max(0, Math.min(100, joyOf(s, h.b) + delta)) * 10) / 10;
  syncPop(s);
  if (!homeListOf(s).length) s.happiness = Math.max(0, Math.min(100, (s.happiness || 0) + delta));
}
// Oddsen växer kvadratiskt: 0 vid tröskeln, max vid 0.
function riskCurve(value, threshold, max) {
  if (value >= threshold) return 0;
  const t = (threshold - value) / threshold;
  return max * t * t;
}
// Varje bostads glädje glider mot sitt mål, varje invånares hälsa mot sitt. Missnöjda flyttar ut, sjuka kan dö.
function applyDailyFolk(s, econ) {
  const B = CONFIG.balance;
  const homes = homeListOf(s);
  if (!homes.length) return;
  const targets = new Map((econ.homeTargets || []).map(t => [t.b, t]));
  let left = 0, died = 0;
  for (const h of homes) {
    const folk = h.b.folk || (h.b.folk = []);
    const t = targets.get(h.b);
    const joy = joyOf(s, h.b);
    if (t) h.b.joy = Math.round(Math.max(5, Math.min(100, joy + (t.joyTarget - joy) * B.happyRate)) * 10) / 10;
    const base = t ? t.hpBase : B.healthBase;
    const keep = [];
    for (const r of folk) {
      r.hp = Math.max(0, Math.min(100, r.hp + (Math.max(0, Math.min(100, base + r.con)) - r.hp) * B.healthRate));
      if (Math.random() < riskCurve(r.hp, B.dieBelow, B.dieMax)) { died++; continue; }
      if (Math.random() < riskCurve(h.b.joy, B.leaveBelow, B.leaveMax)) { left++; continue; }
      keep.push(r);
    }
    h.b.folk = keep;
  }
  syncPop(s, homes);
  trimUnits(s);
  if (died || left) {
    rebuildVillagers(s);
    if (!simQuiet) {
      const msg = [left && `${left} flyttade ut`, died && `${died} dog`].filter(Boolean).join(', ');
      showToast(msg.charAt(0).toUpperCase() + msg.slice(1));
    }
  }
  if (s.pop <= 0) s.defeat = 'deserted';
}
// === BOENDE END: DAILY ===

// Körs när en dag har gått: folk flyttar in eller ut, årstiden byts och räder landstiger
function endDay() {
  const econ = computeEconomy(state);

  applyDailyFolk(state, econ);

  if (!simQuiet) emitTurnFloatingPopups(econ);
  const oldSeason = state.seasonIdx;
  state.turn += 1;
  state.seasonIdx = Math.floor((state.turn - 1) / CONFIG.seasonDays) % CONFIG.seasons.length;
  // === NYA-BYGGNADER START: SPOIL ===
  if (state.seasonIdx !== oldSeason) {
    const lost = spoilFresh(state);
    const names = Object.keys(lost).map(k => `${lost[k]} ${STORE_NAMES[k]}`);
    if (names.length && !simQuiet) showToast(`Surnat: ${names.join(', ')}. Bygg rökbod eller saltkällare.`);
  }
  // === NYA-BYGGNADER END: SPOIL ===
  spawnEnemiesIfDue();
  if (!simQuiet) {
    sound.turn();
    saveGame(true);
    refreshOpenSheet();
  }
}

// Resurserna rinner in löpande; hela enheter flyttas över till förrådet
function flowResources(dt) {
  const econ = computeEconomy(state);
  const rates = { gold: econ.goldNet, wheat: econ.wheatNet, bread: econ.breadNet, wood: econ.woodNet ?? econ.woodInc, stone: econ.stoneInc,
    fish: econ.fishNet, apples: econ.applesNet, meat: econ.meatNet, beer: econ.beerNet || 0,
    iron: econ.ironNet || 0, charcoal: econ.charcoalNet || 0, tools: econ.toolsNet || 0, weapons: econ.weaponsInc || 0, armor: econ.armorInc || 0
  };
  state.acc = state.acc || {};
  for (const [key, perDay] of Object.entries(rates)) {
    state.acc[key] = (state.acc[key] || 0) + perDay * dt / CONFIG.daySeconds;
    const whole = Math.trunc(state.acc[key]);
    if (whole) {
      state.acc[key] -= whole;
      addGoods(key, whole);
    }
  }
}

let paused = false;
let simQuiet = false;
let gameSpeed = 1;
let hudTimer = 0;
let saveTimer = 0;

const isRunning = () => Boolean(state && state.castle && !state.defeat && !paused &&
  document.getElementById('startOverlay').style.display === 'none');

// Ett litet tidssteg i spelet
function simulate(dt) {
  updateVillagers(dt);
  flowResources(dt);
  updateTowers(dt);
  updateUnits(dt);
  updateEnemies(dt);
  if (!state.defeat) updateMigration(dt);
  state.dayTime = (state.dayTime || 0) + dt;
  if (state.dayTime >= CONFIG.daySeconds && !state.defeat) {
    state.dayTime -= CONFIG.daySeconds;
    endDay();
  }
}

function tickGame(dt) {
  if (!isRunning()) return;
  // Vid 2× körs två vanliga steg, så att rörelser och strider räknas lika noga
  const steps = Math.ceil(gameSpeed);
  for (let i = 0; i < steps && !state.defeat; i++) simulate(dt * gameSpeed / steps);
  if (state.defeat) {
    updateHud();
    checkOutcome();
    return;
  }
  hudTimer += dt;
  if (hudTimer >= 0.25) {
    hudTimer = 0;
    refreshLive();
  }
  saveTimer += dt;
  if (saveTimer >= 5) {
    saveTimer = 0;
    saveGame(true);
  }
}

// Uppdaterar siffror och knappar utan att bygga om öppna menyer
function refreshLive() {
  updateHud();
  renderUnitPanel();
  if (selectedBuildId) renderPlacePanel();
  if (document.getElementById('buildDrawer').classList.contains('open')) {
    for (const card of document.querySelectorAll('.build-card')) {
      card.classList.toggle('unaffordable', !canAfford(BUILD_DEFS[card.dataset.id].cost));
    }
  }
  if (activeSheet) {
    document.querySelectorAll('[data-recruit]').forEach(b => { b.disabled = Boolean(recruitProblem(b.dataset.recruit)); });
    document.querySelectorAll('[data-trade]').forEach(b => { b.disabled = !canTrade(...b.dataset.trade.split(':')); });
    document.querySelectorAll('[data-buy-person]').forEach(b => { b.disabled = Boolean(personProblem()); });
  }
}

// Öppna informationsrutor ritas om en gång per dag, utan att tappa rullningsläget
function refreshOpenSheet() {
  if (joyView) renderJoyPanel();
  if (!activeSheet) return;
  const modal = document.getElementById('sheetModal');
  const top = modal.scrollTop;
  if (activeSheet.type === 'tile') openTileSheet(activeSheet.x, activeSheet.y);
  else openHudSheet(activeSheet.key);
  modal.scrollTop = top;
}

function setPaused(value) {
  paused = value;
  updateClockButtons();
}

function updateClockButtons() {
  const pause = document.getElementById('pauseBtn');
  pause.innerHTML = svgIcon(paused ? 'play' : 'pause', 22);
  pause.setAttribute('aria-label', paused ? 'Fortsätt' : 'Pausa');
  pause.title = paused ? 'Fortsätt' : 'Pausa';
  pause.classList.toggle('next-btn', paused);
  pause.classList.toggle('active', false);
  const skipIcon = { 0.5: 'skip1', 1: 'skip2', 2: 'skip3' };
  const ready = Boolean(state && state.castle);
  pause.disabled = !ready;
  document.querySelectorAll('[data-speed]').forEach(btn => {
    const speed = Number(btn.dataset.speed);
    btn.innerHTML = svgIcon(skipIcon[speed], 20);
    btn.classList.toggle('active', !paused && gameSpeed === speed);
    btn.disabled = !ready;
  });
}

/* ============================================================================
   SPARA / LADDA
   ============================================================================ */
function saveGame(silent = false) {
  try {
    if (simQuiet) return;
    if (!state) return;
    localStorage.setItem(CONFIG.saveKey, JSON.stringify(state));
    if (!silent) showToast('Riket är sparat');
    refreshLoadButton();
  } catch (e) {
    if (!silent) showToast('Kunde inte spara');
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(CONFIG.saveKey);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.tiles) return false;
    state = parsed;
    CONFIG.gridSize = state.tiles.length;
    state.enemies = state.enemies || [];
    for (const row of state.tiles) {
      for (const t of row) {
        if (t.terrain === 'fertile') { t.terrain = 'grass'; t.soil = 2; }
        // Vatten och bro hör hit: en bro (även en som byggs) har alltid en väg-byggnad på sig
        if (t.terrain === 'hill' || t.terrain === 'sand' || (t.building && t.terrain !== 'water' && t.terrain !== 'bridge' && BLOCKED_TERRAIN.includes(t.terrain))) t.terrain = 'grass';
        if (t.soil == null && t.terrain !== 'water') t.soil = ((t.x * 73 + t.y * 157 + (state.seed || 3)) % 10) > 7 ? 2 : ((t.x * 73 + t.y * 157) % 10) > 3 ? 1 : 0;
      }
    }
    if (state.castle === undefined) {
      const t = state.tiles.flat().find(t => t.building && t.building.type === 'castle');
      state.castle = t ? { x: t.x, y: t.y } : null;
    }
    if (!state.units) {
      state.units = [];
      for (let i = 0; state.castle && i < Math.min(3, state.soldiers || 0); i++) addUnit('sword');
      delete state.soldiers;
    }
    if (state.fish == null) state.fish = 0;
    if (state.apples == null) state.apples = 0;
    if (state.meat == null) state.meat = 0;
    if (state.health == null) state.health = 80;
    if (state.beer == null) state.beer = 0;
    for (const key of ['iron', 'charcoal', 'tools', 'weapons', 'armor']) {
      if (state[key] == null) state[key] = 0;
    }
    state.taxRate = normalizeTax(state.taxRate);
    ensureJobOrder(state);
    if (!state.jobMax || typeof state.jobMax !== 'object') state.jobMax = {};
    if (!state.wages || typeof state.wages !== 'object') state.wages = {};
    for (const row of state.tiles) {
      for (const tt of row) {
        if (tt.building?.type === 'smithy' && !tt.building.craft) tt.building.craft = 'tools';
        if (tt.building?.type === 'lumber' && !tt.building.lumberMode) tt.building.lumberMode = 'cycle';
      }
    }
    rescueStuckEnemies();
    recalcPop(state);
    rebuildVillagers(state);
    return true;
  } catch (e) {
    return false;
  }
}

function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(CONFIG.saveKey));
  } catch (e) {
    return false;
  }
}

function refreshLoadButton() {
  const btn = document.getElementById('startLoadBtn');
  if (btn) btn.style.display = hasSavedGame() ? 'flex' : 'none';
}

/* ============================================================================
   UI, PLACERINGSBEKRÄFTELSE, BYGGMENY & DETALJPANEL
   ============================================================================ */
let toastTimer = null;
function showToast(msg) {
  if (simQuiet) return;
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

function closeAllDrawers() {
  armedFest = null;
  document.getElementById('buildDrawer').classList.remove('open');
  document.getElementById('sheetModal').classList.remove('open');
  document.getElementById('openBuildBtn').classList.remove('active');
  activeSheet = null;
  selectedUnitIds.clear();
  selectedTiles = [];
  pickingGuardBuilding = false;
  document.getElementById('unitPanel').classList.remove('visible');
}

const RES_NAMES = { gold: 'guld', wood: 'trä', stone: 'sten', wheat: 'vete', bread: 'bröd',
  fish: 'fisk', apples: 'äpplen', meat: 'kött', beer: 'öl',
  iron: 'järn', charcoal: 'träkol', tools: 'verktyg', weapons: 'vapen', armor: 'rustning'
};
const RES_KEYS = { guld: 'gold', trä: 'wood', sten: 'stone', vete: 'wheat', bröd: 'bread', öl: 'beer',
  järn: 'iron', träkol: 'charcoal', verktyg: 'tools', vapen: 'weapons', rustning: 'armor'
};

function formatCostTags(cost) {
  return Object.entries(cost || {})
    .filter(([, amount]) => amount > 0)
    .map(([key, amount]) => {
      const cant = state && amount > state[key] ? ' cant' : '';
      return `<span class="cost-tag${cant}" title="${RES_NAMES[key] || key}">${svgIcon(key, 12)} ${amount}</span>`;
    })
    .join('');
}

function withResIcons(text) {
  if (!text) return '';
  return String(text).replace(/([+\-]?\d+(?:[.,]\d+)?)\s*(guld|träkol|trä|sten|vete|bröd|järn|verktyg|vapen|rustning)/g, (_, n, word) => {
    const key = RES_KEYS[word];
    return `<span class="cost-tag" title="${word}">${svgIcon(key, 12)} ${n}</span>`;
  });
}

const IS_TOUCH = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
const TAP = IS_TOUCH ? 'Tryck' : 'Klicka';
const tapLower = IS_TOUCH ? 'tryck' : 'klicka';

function renderPlacePanel() {
  const panel = document.getElementById('placePanel');
  if (!selectedBuildId || !state) {
    panel.classList.remove('visible');
    return;
  }
  const def = BUILD_DEFS[selectedBuildId];
  panel.classList.add('visible');
  document.getElementById('placeIcon').innerHTML = svgIcon(def.id, 24);
  document.getElementById('placeTitle').firstChild.textContent = def.name;
  const isCastle = def.id === 'castle';
  document.getElementById('placeTitle').firstChild.textContent = isCastle ? 'Placera din borg' : def.name;
  document.getElementById('placeCosts').innerHTML = formatCostTags(def.cost);
  document.getElementById('cancelBuildBtn').style.display = isCastle ? 'none' : '';
  document.getElementById('rotateBuildBtn').classList.toggle('show', canRotateType(def.id));

  const confirmBtn = document.getElementById('confirmBuildBtn');
  if (!pendingBuildTile) {
    confirmBtn.textContent = isCastle ? 'Placera här' : 'Bygg här';
    document.getElementById('placeCoords').textContent = '';
    document.getElementById('placeBonus').innerHTML = isCastle
      ? (IS_TOUCH ? 'Tryck där riket ska börja. Dra för att flytta kartan. Fiender landstiger vid kusten.'
                  : 'Klicka där riket ska börja. R vrider borgen. Fiender landstiger vid kusten.')
      : (IS_TOUCH ? 'Tryck på en grön ruta för att välja plats' : 'Rör musen och klicka för att placera · R vrider · Esc avslutar');
    document.getElementById('placeBonus').className = 'place-bonus hint';
    confirmBtn.disabled = true;
    return;
  }

  const { x, y } = pendingBuildTile;
  const tile = state.tiles[y][x];
  const valid = canBuildOn(def, tile);
  const affordable = canAfford(def.cost);

  document.getElementById('placeCoords').textContent = `Ruta (${x + 1}, ${y + 1})`;
  const bonusEl = document.getElementById('placeBonus');
  bonusEl.innerHTML = isCastle ? 'Här byggs borgen. Förlorar du den förlorar du spelet.' : withResIcons(getAdjacencyBonusText(def.id, x, y));
  bonusEl.className = 'place-bonus';

  confirmBtn.disabled = !(valid && affordable);
  const label = isCastle ? 'Placera här' : 'Bygg här';
  if (!confirmBtn.querySelector('svg') || confirmBtn.textContent.trim() !== label) {
    confirmBtn.innerHTML = `${svgIcon('check', 16)} <span>${label}</span>`;
  }
}

function cancelBuildSelection() {
  selectedBuildId = state && !state.castle ? 'castle' : null;
  pendingBuildTile = null;
  pendingBuildRot = 0;
  renderPlacePanel();
  renderBuildList();
}

function renderBuildList() {
  if (!state) return;
  const list = document.getElementById('buildList');
  const items = Object.values(BUILD_DEFS).filter(d => d.id !== 'castle' && d.cat === activeCategory);
  list.innerHTML = '';

  for (const def of items) {
    const ok = canAfford(def.cost);
    const isSel = selectedBuildId === def.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = def.id;
    btn.className = `build-card ${isSel ? 'selected' : ''} ${ok ? '' : 'unaffordable'}`;
    btn.innerHTML = `
      <div class="b-info">
        <div class="b-top">
          <span class="b-name">${def.name}</span>
          <span class="b-yield">${withResIcons(def.yieldText)}</span>
        </div>
        <div class="b-desc">${withResIcons(def.shortDesc)}</div>
        <div class="b-costs">${formatCostTags(def.cost)}${JOBS[def.id] ? `<span class="cost-tag">${svgIcon('pop', 12)} ${JOBS[def.id]} arbetare</span>` : ''}</div>
      </div>
    `;
    btn.prepend(createBuildingPreview(def.id));
    btn.addEventListener('click', () => {
      sound.click();
      if (selectedBuildId === def.id) {
        cancelBuildSelection();
      } else {
        selectedBuildId = def.id;
        pendingBuildRot = 0;
        if (selectedInspectTile && canBuildOn(def, state.tiles[selectedInspectTile.y][selectedInspectTile.x])) {
          pendingBuildTile = { x: selectedInspectTile.x, y: selectedInspectTile.y };
        } else {
          pendingBuildTile = null;
        }
        closeAllDrawers();
        renderBuildList();
        renderPlacePanel();
        showToast(`${TAP} på kartan för att placera ${def.name}`);
      }
    });
    list.appendChild(btn);
  }
}

// Priser hålls till jämna tal: 1-5, sedan 10, 15, 20 …
const niceCost = v => v <= 5 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5;
// Träväg kan bli stenväg, allt annat har tre nivåer
function upgradeCost(b) {
  if (b.type === 'road') return { stone: 2 };
  // Trämuren byggs om till en stenmur (kostar som en ny stenmur, ingen ny mur ska bli dyrare)
  if (b.type === 'woodwall') return { stone: 4 };
  if (b.type === 'castle') return b.level === 1
    ? { gold: 60, wood: 20, stone: 20 }
    : { gold: 150, wood: 30, stone: 40 };
  const cost = {};
  for (const [key, v] of Object.entries(BUILD_DEFS[b.type].cost)) if (v) cost[key] = niceCost(v * (b.level + 0.5));
  return cost;
}

function repairBuilding(x, y) {
  ({ x, y } = anchorOf(x, y));
  const b = state.tiles[y][x].building;
  if (!b || b.hp >= b.maxHp) return;
  const cost = { wood: 2, stone: 1 };
  if (!canAfford(cost)) {
    showToast('För lite resurser för reparation');
    return;
  }
  payCost(cost);
  b.hp = b.maxHp;
  spawnBurst(x, y, '#38bdf8', 12);
  spawnFloatingText(x, y, 'Reparerad!', '#7dd3fc');
  sound.build();
  saveGame(true);
  updateUI();
  openTileSheet(x, y);
  showToast('Byggnad reparerad');
}

function demolishBuilding(x, y) {
  ({ x, y } = anchorOf(x, y));
  const tile = state.tiles[y][x];
  const b = tile.building;
  if (!b || b.type === 'castle') return;
  const def = BUILD_DEFS[b.type];
  // Man får tillbaka hälften när man river
  addGoods('gold', Math.floor((def.cost.gold || 0) * 0.5));
  addGoods('wood', Math.floor((def.cost.wood || 0) * 0.5));
  addGoods('stone', Math.floor((def.cost.stone || 0) * 0.5));
  removeBuildingAt(x, y);
  recalcPop(state);
  rebuildVillagers(state);
  spawnBurst(x, y, '#94a3b8', 14);
  spawnFloatingText(x, y, 'Riven', '#cbd5e1');
  sound.click();
  saveGame(true);
  closeAllDrawers();
  updateUI();
  showToast(`${def.name} riven`);
}

function resourceRate(econ, key) {
  if (key === 'stone') return econ.stoneInc || 0;
  return econ[`${key}Net`] ?? econ[`${key}Inc`] ?? 0;
}
function resourceSheetHtml(key, econ) {
  const r = HUD_RES.find(x => x.key === key);
  if (!r) return '';
  const have = Math.floor(state[key] || 0);
  const cap = state.castle ? storeCap(key) : null;
  const net = resourceRate(econ, key);
  const inc = econ[`${key}Inc`];
  const used = econ[`${key}Used`];
  const sign = n => `${n >= 0 ? '+' : ''}${perSeason(n)}`;
  const grp = hudGroupOf(key);
  return `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(r.icon, 24)}</div>
          <div>
            <div class="sheet-title">${r.name}</div>
            <div class="sheet-sub">${RES_BLURB[key] || ''}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">I lagret</div><div class="stat-num">${have}</div></div>
        <div class="stat-box"><div class="stat-label">Lagertak</div><div class="stat-num">${cap == null ? '–' : cap}</div></div>
        <div class="stat-box"><div class="stat-label">Förändring/årstid</div><div class="stat-num ${net >= 0 ? 'pos' : 'neg'}">${sign(net)}</div></div>
        ${inc != null ? `<div class="stat-box"><div class="stat-label">Kommer in/årstid</div><div class="stat-num pos">${sign(inc)}</div></div>` : ''}
        ${used != null ? `<div class="stat-box"><div class="stat-label">Går åt/årstid</div><div class="stat-num neg">-${perSeason(used)}</div></div>` : ''}
      </div>
      ${fullNote([key])}
      ${TRADE_GOODS[key] ? tradeSection([key]) : ''}
      ${grp ? `<button type="button" class="act-btn" id="sheetBackBtn" data-back="${grp.key}">‹ ${grp.name}</button>` : ''}
  `;
}
// Samlingsrutan: varje resurs i gruppen med lager och förändring. Tryck på en rad för detaljer.
function groupSheetHtml(gkey, econ) {
  const g = HUD_GROUPS.find(x => x.key === gkey);
  if (!g) return '';
  const rows = g.members.map(k => {
    const r = HUD_RES.find(x => x.key === k);
    const have = Math.floor(state[k] || 0);
    const cap = state.castle ? storeCap(k) : null;
    const net = resourceRate(econ, k);
    const n = perSeason(net);
    const full = state.castle && isFull(k);
    return `<button type="button" class="group-row" data-res="${k}">
        <span class="group-ico">${svgIcon(r.icon, 20)}</span>
        <span class="group-name">${r.name}</span>
        <span class="group-have ${full ? 'neg' : ''}">${have}${cap == null ? '' : ` / ${cap}`}</span>
        <span class="group-rate ${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : ''}${n}</span>
      </button>`;
  }).join('');
  const total = g.members.reduce((n, k) => n + Math.floor(state[k] || 0), 0);
  return `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(g.icon, 24)}</div>
          <div>
            <div class="sheet-title">${g.name}</div>
            <div class="sheet-sub">Totalt ${total}. Förändring per årstid till höger.</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="group-list">${rows}</div>
      ${g.key === 'food' ? fullNote(g.members) : ''}
  `;
}

// === BOENDE START: JOY_VIEW ===
function setJoyView(on) {
  joyView = Boolean(on) && Boolean(state);
  renderJoyPanel();
}
function joyStats() {
  const homes = homeListOf(state).filter(h => (h.b.folk || []).length > 0);
  let folk = 0, unhappy = 0, sick = 0, homesLow = 0, hp = 0, joy = 0;
  for (const h of homes) {
    const n = h.b.folk.length, j = joyOf(state, h.b);
    folk += n; joy += j * n;
    if (j < CONFIG.balance.leaveBelow) { unhappy += n; homesLow++; }
    for (const r of h.b.folk) { hp += r.hp; if (r.hp < CONFIG.balance.dieBelow) sick++; }
  }
  return { homes: homes.length, folk, unhappy, homesLow, sick, joy: folk ? joy / folk : state.happiness, hp: folk ? hp / folk : state.health };
}
function renderJoyPanel() {
  const el = document.getElementById('joyPanel');
  if (!el) return;
  if (!joyView || !state) { el.classList.remove('show'); return; }
  const st = joyStats();
  const stops = [0, 25, 50, 75, 100].map(v => `${joyCss(v)} ${v}%`).join(', ');
  el.innerHTML = `
    <div class="joy-title"><span>Glädje per bostad</span><button type="button" class="joy-close" id="joyCloseBtn" aria-label="Stäng glädjevyn">&times;</button></div>
    <div class="joy-scale" style="background: linear-gradient(90deg, ${stops})"></div>
    <div class="joy-ends"><span>0</span><span>${CONFIG.balance.leaveBelow} flyttar ut</span><span>100</span></div>
    <div class="joy-row"><span>Snitt</span><b>${Math.round(st.joy)}</b></div>
    <div class="joy-row"><span>Missnöjda invånare</span><b class="${st.unhappy ? 'neg' : ''}">${st.unhappy}</b></div>
    <div class="joy-row"><span>Bostäder under ${CONFIG.balance.leaveBelow}</span><b class="${st.homesLow ? 'neg' : ''}">${st.homesLow} av ${st.homes}</b></div>
    <div class="joy-row"><span>Sjuka (hälsa under ${CONFIG.balance.dieBelow})</span><b class="${st.sick ? 'neg' : ''}">${st.sick}</b></div>`;
  el.classList.add('show');
  document.getElementById('joyCloseBtn')?.addEventListener('click', () => setJoyView(false));
}
// Mörkrött #7f1d1d till mörkgrönt #14532d över 0-100, blandat i HSL så att mitten inte blir lerig
function joyColorRgb(v) {
  const t = Math.max(0, Math.min(1, v / 100));
  const a = [0, 0.63, 0.30], b = [0.395, 0.62, 0.20]; // H (0-1), S, L
  const h = a[0] + (b[0] - a[0]) * t, s = a[1] + (b[1] - a[1]) * t, l = a[2] + (b[2] - a[2]) * t;
  const f = n => {
    const k = (n + h * 12) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
function joyCss(v) {
  return 'rgb(' + joyColorRgb(v).map(c => Math.round(c * 255)).join(',') + ')';
}
const SERVICE_NAMES = { church: 'Kyrka', tavern: 'Värdshus', market: 'Torg', bakery: 'Bageri', manor: 'Herrgård', cathedral: 'Domkyrka', park: 'Park' };
// Husrutan: husets glädje, vad som höjer och sänker den, samt de boende och deras hälsa
function houseFolkHtml(b) {
  const B = CONFIG.balance;
  const econ = computeEconomy(state);
  const t = (econ.homeTargets || []).find(x => x.b === b);
  const folk = b.folk || [];
  const joy = joyOf(state, b);
  const sign = n => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n * 10) / 10)}`;
  const line = (label, n) => `<div class="why-line"><span>${label}</span><b class="${n >= 0 ? 'pos' : 'neg'}">${sign(n)}</b></div>`;
  let why = '';
  if (t) {
    const S = B.happyScale;
    const tax = taxInfo(state.taxRate);
    const other = S * econ.rawHappy - S * tax.happyDelta;
    why += `<div class="why-line"><span>Grundglädje för ${BUILD_DEFS[b.type].name.toLowerCase()}</span><b>${baseJoyOf(b.type)}</b></div>`;
    for (const [type, v] of Object.entries(t.parts || {})) why += line(SERVICE_NAMES[type] || type, S * v);
    why += line('Skatt', S * tax.happyDelta);
    why += line('Mat, årstid och övrigt', other);
    why += `<div class="why-line"><span>Målet för huset</span><b>${Math.round(t.joyTarget)}</b></div>`;
  }
  const risk = riskCurve(joy, B.leaveBelow, B.leaveMax);
  const people = folk.map((r, i) => `<div class="why-line"><span>Invånare ${i + 1}</span><b class="${r.hp < B.dieBelow ? 'neg' : ''}">hälsa ${Math.round(r.hp)}</b></div>`).join('');
  const avgHp = folk.length ? folk.reduce((n, r) => n + r.hp, 0) / folk.length : 0;
  return `<div class="house-folk">
    <div class="effect-head">Glädje i huset: ${Math.round(joy)}</div>
    ${why}
    <div class="sheet-sub">${joy < B.leaveBelow
      ? `Under ${B.leaveBelow} glädje: varje boende flyttar ut med ca ${(risk * 100).toFixed(1)} % chans per dag.`
      : `Över ${B.leaveBelow} glädje: ingen flyttar ut härifrån.`}</div>
    <div class="effect-head" style="margin-top:8px">Boende ${folk.length}/${(BUILD_DEFS[b.type].popCap || 0) * b.level}${folk.length ? ` · snitthälsa ${Math.round(avgHp)}` : ''}</div>
    ${people || '<div class="sheet-sub">Tomt</div>'}
  </div>`;
}
// === BOENDE END: JOY_VIEW ===

function openHudSheet(key) {
  if (!state) return;
  if (key === 'happy') {
    closeAllDrawers();
    setJoyView(!joyView);
    return;
  }
  closeAllDrawers();
  activeSheet = { type: 'hud', key };
  const modal = document.getElementById('sheetModal');
  const econ = computeEconomy(state);

  let html = '';
  if (key === 'gold') {
    const tax = taxInfo(state.taxRate);
    const happyTax = perSeason(tax.happyDelta);
    html = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon('gold', 24)}</div>
          <div>
            <div class="sheet-title">Statskassa och skatt</div>
            <div class="sheet-sub">${tax.label} (${econ.goldNet >= 0 ? '+' : ''}${perSeason(econ.goldNet)}/årstid)</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">I kassan</div><div class="stat-num">${Math.floor(state.gold || 0)}</div></div>
        <div class="stat-box"><div class="stat-label">Lagertak</div><div class="stat-num">${state.castle ? storeCap('gold') : '–'}</div></div>
        <div class="stat-box"><div class="stat-label">Skatter (${state.pop} folk)</div><div class="stat-num pos">+${perSeason(econ.goldInc)}</div></div>
        <div class="stat-box"><div class="stat-label">Underhåll (soldater, torn, hus)</div><div class="stat-num neg">-${perSeason(econ.goldExp - econ.wageExp)}</div></div>
        <div class="stat-box"><div class="stat-label">Löner</div><div class="stat-num neg">-${perSeason(econ.wageExp)}</div></div>
        <div class="stat-box"><div class="stat-label">Glädje från skatt</div><div class="stat-num ${happyTax >= 0 ? 'pos' : 'neg'}">${happyTax >= 0 ? '+' : ''}${happyTax}/årstid</div></div>
      </div>
      ${state.tiles.flat().some(t => t.building?.type === 'treasury' && !t.building.build) ? fullNote(['gold']) : '<div class="sheet-sub neg">Ingen skatt kommer in. Bygg en skattkammare.</div>'}
      <div class="staff-box">
        <div class="tax-row">
          <button type="button" class="act-btn staff-btn" id="taxDownBtn" ${tax.pct <= 0 ? 'disabled' : ''} aria-label="Sänk skatten" title="Sänk skatten">${svgIcon('minus', 18)}</button>
          <div class="tax-mid">${tax.pct} %</div>
          <button type="button" class="act-btn staff-btn" id="taxUpBtn" ${tax.pct >= 50 ? 'disabled' : ''} aria-label="Höj skatten" title="Höj skatten">${svgIcon('plus', 18)}</button>
        </div>
        <div class="sheet-sub">0–50 %, i steg om 5. Högre skatt ger mer guld och sänker glädjen.</div>
      </div>
    `;
  } else if (key === 'pop') {
    const cap = getPopCapacity(state);
    html = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon('pop', 24)}</div>
          <div>
            <div class="sheet-title">Invånare och soldater</div>
            <div class="sheet-sub">Bostäder: ${state.pop}/${cap} · Glädje: ${Math.round(state.happiness)} · Hälsa: ${Math.round(state.health == null ? 80 : state.health)}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">Arbetar i byggnader</div><div class="stat-num">${getWorkforce().working}</div></div>
        <div class="stat-box"><div class="stat-label">Soldater</div><div class="stat-num">${state.units.length}</div></div>
        <div class="stat-box"><div class="stat-label">Lediga</div><div class="stat-num">${getWorkforce().free}</div></div>
        <div class="stat-box"><div class="stat-label">Byggnader utan arbetare</div><div class="stat-num ${econ.idle.size ? 'neg' : ''}">${econ.idle.size}</div></div>
        <div class="stat-box"><div class="stat-label">Glädjeförändring/årstid</div><div class="stat-num ${econ.happyDelta >= 0 ? 'pos' : 'neg'}">${econ.happyDelta >= 0 ? '+' : ''}${perSeason(econ.happyDelta)}</div></div>
        <!-- === KRONA-MAT START: POP_HEALTH === -->
        <div class="stat-box"><div class="stat-label">Hälsa</div><div class="stat-num ${(state.health == null ? 80 : state.health) < 40 ? 'neg' : ''}">${Math.round(state.health == null ? 80 : state.health)}</div></div>
        <!-- === KRONA-MAT END: POP_HEALTH === -->
        ${(() => { const js = joyStats(); return `
        <div class="stat-box"><div class="stat-label">Missnöjda (glädje under ${CONFIG.balance.leaveBelow})</div><div class="stat-num ${js.unhappy ? 'neg' : ''}">${js.unhappy}</div></div>
        <div class="stat-box"><div class="stat-label">Sjuka (hälsa under ${CONFIG.balance.dieBelow})</div><div class="stat-num ${js.sick ? 'neg' : ''}">${js.sick}</div></div>`; })()}
      </div>
      ${jobOverview()}
      <div class="sheet-sub">${migrationText()}</div>
      <div class="sheet-sub">Glädjen strävar mot ${Math.round(econ.happyTarget)} och hälsan mot ${Math.round(econ.healthTarget)}. Fler invånare kräver fler kyrkor, värdshus och sjukstugor.${econ.heatShort ? ' <b class="neg">Veden räcker inte, folk fryser.</b>' : ''}</div>
      ${personButton()}
      <div class="sheet-sub">Folket arbetar i byggnaderna och betalar skatt. ${finishedBarracks().length ? 'Soldater värvar du i kasernen.' : 'Bygg en kasern för att värva soldater.'}</div>
    `;
  } else if (HUD_GROUPS.some(g => g.key === key)) {
    html = groupSheetHtml(key, econ);
  } else if (HUD_RES.some(r => r.key === key)) {
    html = resourceSheetHtml(key, econ);
  } else {
    return;
  }

  modal.innerHTML = html;
  modal.classList.add('open');

  document.getElementById('sheetCloseBtn')?.addEventListener('click', closeAllDrawers);
  modal.querySelectorAll('.group-row').forEach(row => row.addEventListener('click', () => {
    sound.click();
    openHudSheet(row.getAttribute('data-res'));
  }));
  document.getElementById('sheetBackBtn')?.addEventListener('click', e => {
    sound.click();
    openHudSheet(e.currentTarget.getAttribute('data-back'));
  });
  document.getElementById('taxDownBtn')?.addEventListener('click', () => {
    state.taxRate = normalizeTax(taxInfo(state.taxRate).pct - 5);
    sound.click();
    saveGame(true);
    openHudSheet('gold');
    updateUI();
  });
  document.getElementById('taxUpBtn')?.addEventListener('click', () => {
    state.taxRate = normalizeTax(taxInfo(state.taxRate).pct + 5);
    sound.click();
    saveGame(true);
    openHudSheet('gold');
    updateUI();
  });
  bindRecruitButtons(modal);
}

function openTileSheet(x, y) {
  if (!state) return;
  ({ x, y } = anchorOf(x, y));
  closeAllDrawers();
  selectedInspectTile = { x, y };
  const tile = state.tiles[y][x];
  const b = tile.building;
  activeSheet = { type: 'tile', key: `${x},${y}`, x, y };
  const modal = document.getElementById('sheetModal');

  if (!b) {
    const terrainNames = {
      grass: soilName(tile),
      forest: 'Skog',
      mountain: 'Berg',
      sand: 'Strand',
      water: 'Vatten',
      bridge: 'Bro',
      ironhill: 'Järnberg'
    };
    const clearing = CLEARING[tile.terrain];
    const tooPoor = isRock(tile) && state.gold < CONFIG.mountainCost;
    const chopping = tile.chop;
    const sub = chopping
      ? `${chopStatus(tile)} · ${Math.floor(chopProgress(tile.chop) * 100)} %`
      : tile.terrain === 'water' ? (isDeep(tile) ? 'Djupt vatten. Här går det inte att bygga.' : 'Grunt vatten. Lägg en väg här för att bygga en bro.')
      : tile.terrain === 'bridge' ? 'Här går man över vattnet'
      : clearing ? withResIcons(clearing.note)
      : tile.terrain === 'grass' ? `${soilName(tile)} · Åker ger +${goods(soilBonus(tile))} vete per årstid`
      : 'Ledig mark att bygga på';
    modal.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(chopping || tile.terrain === 'forest' ? 'wood' : tile.terrain === 'ironhill' ? 'iron' : tile.terrain === 'mountain' ? 'stone' : 'road', 22)}</div>
          <div>
            <div class="sheet-title">${chopping ? 'Skog' : (terrainNames[tile.terrain] || 'Mark')} · ruta (${x + 1}, ${y + 1})</div>
            <div class="sheet-sub">${sub}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      ${tile.terrain === 'water' || tile.terrain === 'bridge' || chopping ? '' : `<div class="action-row">
        ${clearing
          ? `<button type="button" class="act-btn primary" id="sheetClear" ${tooPoor ? 'disabled' : ''}>${withResIcons(clearing.button)}</button>`
          : `<button type="button" class="act-btn primary" id="sheetOpenBuild">${svgIcon('build', 16)} Öppna Byggmeny</button>`}
      </div>`}
    `;
    modal.classList.add('open');
    document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
    document.getElementById('sheetClear')?.addEventListener('click', () => {
      if (clearTerrain(x, y)) closeAllDrawers();
    });
    document.getElementById('sheetOpenBuild')?.addEventListener('click', () => {
      closeAllDrawers();
      document.getElementById('buildDrawer').classList.add('open');
      document.getElementById('openBuildBtn').classList.add('active');
      renderBuildList();
    });
    return;
  }

  const def = BUILD_DEFS[b.type];
  if (b.build) {
    modal.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(b.type, 24)}</div>
          <div>
            <div class="sheet-title">${tile.terrain === 'water' ? 'Bro' : def.name} byggs</div>
            <div class="sheet-sub">${buildStatus(tile)} · ${Math.floor(buildProgress(b.build) * 100)} %</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="action-row"><button type="button" class="act-btn warn" id="cancelSiteBtn">${svgIcon('trash', 15)} Avbryt bygget</button></div>
    `;
    modal.classList.add('open');
    document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
    document.getElementById('cancelSiteBtn').addEventListener('click', () => { demolishBuilding(x, y); closeAllDrawers(); });
    return;
  }
  const curEff = getBuildingTileEffect(x, y, b.level, state);
  const isRoad = b.type === 'road';

  modal.innerHTML = `
    <div class="sheet-header">
      <div class="sheet-title-wrap">
        <div class="b-icon-box">${svgIcon(b.type, 24)}</div>
        <div>
          <div class="sheet-title">${tile.terrain === 'bridge' ? (b.level > 1 ? 'Stenbro' : 'Träbro') : isRoad && b.level > 1 ? 'Stenväg' : def.name}</div>
          <div class="sheet-sub">Ruta (${x + 1}, ${y + 1}) · HP ${Math.ceil(b.hp)}/${b.maxHp}</div>
        </div>
      </div>
      <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
    </div>

    ${JOBS[b.type] ? staffControls(x, y) : ''}
    ${b.type === 'harbor' ? tradeSection(tradeGoodIds()) : ''}
    ${b.type === 'market' ? festButton(x, y) : ''}

    <div class="effect-compare">
      <div class="effect-card">
        <div class="effect-head">Nuvarande effekt</div>
        <div class="effect-main pos">${withResIcons(curEff.summary)}</div>
        <div class="effect-sub">${withResIcons(curEff.synergyText)}</div>
      </div>
    </div>

    ${HOME_TYPES[b.type] ? houseFolkHtml(b) : ''}
    ${b.type === 'castle' ? personButton() : ''}
    ${b.type === 'barracks' ? `<div class="sheet-sub">${withResIcons(recruitHelp())}</div><div class="action-row">${recruitButtons()}</div>` : ''}
    ${b.type === 'smithy' ? `<div class="sheet-sub">Smeden gör ${({ tools: 'verktyg', weapons: 'vapen', armor: 'rustning' }[b.craft || 'tools'])}. Kräver järn och träkol.</div>
      <div class="action-row">
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'tools' ? 'primary' : ''}" data-craft="${x},${y},tools">${svgIcon('tools', 15)} Verktyg</button>
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'weapons' ? 'primary' : ''}" data-craft="${x},${y},weapons">${svgIcon('weapons', 15)} Vapen</button>
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'armor' ? 'primary' : ''}" data-craft="${x},${y},armor">${svgIcon('armor', 15)} Rustning</button>
      </div>` : ''}
    ${b.type === 'lumber' ? `<div class="sheet-sub">${lumberModeOf(b) === 'clear' ? 'Bara fäller, mer trä. Skogen kommer inte tillbaka.' : 'Fäller och planterar i närheten, så skogen hålls gles men vid liv.'}</div>
      <div class="action-row">
        <button type="button" class="act-btn ${lumberModeOf(b) === 'cycle' ? 'primary' : ''}" data-lumber="${x},${y},cycle">${svgIcon('lumber', 15)} Fäll och plantera</button>
        <button type="button" class="act-btn ${lumberModeOf(b) === 'clear' ? 'primary' : ''}" data-lumber="${x},${y},clear">${svgIcon('wood', 15)} Bara fäll</button>
      </div>` : ''}


    <div class="action-row">
      ${b.hp < b.maxHp ? `<button type="button" class="act-btn warn" id="repBtn">${svgIcon('wrench', 15)} Reparera</button>` : ''}
      ${b.type !== 'castle' ? `<button type="button" class="act-btn danger" id="demBtn">${svgIcon('trash', 15)} Riv</button>` : ''}
    </div>
  `;
  bindRecruitButtons(modal);
  bindFestButton(x, y);
  modal.classList.add('open');
  document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
  document.getElementById('repBtn')?.addEventListener('click', () => repairBuilding(x, y));
  document.getElementById('demBtn')?.addEventListener('click', () => demolishBuilding(x, y));
}

function foodSeasonsLeft(s, econ) {
  const stock = (s.bread || 0) + (s.fish || 0) + (s.apples || 0) + (s.meat || 0);
  const used = (econ.breadUsed || 0) + (econ.fishUsed || 0) + (econ.applesUsed || 0) + (econ.meatUsed || 0);
  const made = (econ.breadInc || 0) + (econ.fishInc || 0) + (econ.applesInc || 0) + (econ.meatInc || 0);
  const drain = used - made;
  if (drain <= 0) return Infinity;
  return stock / (drain * CONFIG.seasonDays);
}
function updateWarnBanner(econ) {
  const el = document.getElementById('warnBanner');
  if (!el) return;
  if (!state?.castle) { el.classList.remove('show'); el.replaceChildren(); return; }
  const lines = [];
  const raidInfo = getNextRaidTurnInfo();
  const nEnemies = state.enemies.length;
  if (nEnemies > 0) {
    lines.push(nEnemies === 1 ? 'En viking anfaller' : 'Vikingarna anfaller');
  } else if (raidInfo.turnsLeft <= 4) {
    lines.push(`Vikingarna landstiger om ${raidDaysText(raidInfo.turnsLeft)}`);
  }
  const stock = (state.bread || 0) + (state.fish || 0) + (state.apples || 0) + (state.meat || 0);
  const extra = (state.fish || 0) + (state.apples || 0) + (state.meat || 0);
  const left = foodSeasonsLeft(state, econ);
  if (stock <= 0 && (econ.dishes || 0) === 0) lines.push('Maten är slut, folket svälter');
  else if (Number.isFinite(left) && left <= 2) {
    const n = Math.max(1, Math.round(left));
    const word = n === 1 ? '1 årstid' : `${n} årstider`;
    lines.push(extra > 0 ? `Maten räcker ${word}` : `Bröd räcker ${word}`);
  } else if ((state.health == null ? 80 : state.health) < 20) {
    lines.push('Hälsan är låg, någon dör eller flyttar vid nästa årstid');
  }
  el.replaceChildren(...lines.map(text => {
    const line = document.createElement('div');
    line.className = 'warn-line';
    line.textContent = text;
    return line;
  }));
  el.classList.toggle('show', lines.length > 0);
}

function updateHud() {
  if (!state) return;
  const econ = computeEconomy(state);
  // Innan borgen står visas platsen den kommer att ge
  const cap = state.castle ? getPopCapacity(state) : BUILD_DEFS.castle.popCap;
  const raidInfo = getNextRaidTurnInfo();

  const HUD_NAMES = Object.fromEntries([
    ...HUD_RES.map(r => [r.id, r.name]),
    ...HUD_GROUPS.map(g => [g.id, g.name]),
    ['Pop', 'Folk'], ['Happy', 'Glädje'], ['Health', 'Hälsa'], ['Season', 'Tid']
  ]);
  const show = (key, value, text, change) => {
    const val = document.getElementById(`val${key}`);
    if (!val) return;
    val.textContent = value;
    const chip = val.closest('.hud-chip');
    chip.title = HUD_NAMES[key];
    chip.setAttribute('aria-label', `${HUD_NAMES[key]}: ${value} ${text}`);
    const el = document.getElementById(`sub${key}`);
    el.textContent = text;
    el.className = `hud-sub ${change > 0 ? 'pos' : change < 0 ? 'neg' : ''}`;
  };
  for (const r of HUD_RES) {
    const full = !!state.castle && isFull(r.key);
    show(r.id, String(Math.floor(state[r.key] || 0)), '', 0);
    const chip = document.getElementById(`val${r.id}`)?.closest('.hud-chip');
    if (!chip) continue;
    chip.classList.toggle('full', full);
    chip.classList.remove('lost');
    if (state.castle) chip.title += ` ${Math.floor(state[r.key] || 0)} av ${storeCap(r.key)}`;
  }
  for (const g of HUD_GROUPS) {
    const total = g.members.reduce((n, k) => n + Math.floor(state[k] || 0), 0);
    show(g.id, String(total), '', 0);
    const chip = document.getElementById(`val${g.id}`)?.closest('.hud-chip');
    if (!chip) continue;
    const anyFull = !!state.castle && g.members.some(k => isFull(k));
    chip.classList.toggle('full', anyFull);
    chip.title += ': ' + g.members.map(k => `${HUD_NAMES[HUD_RES.find(r => r.key === k).id]} ${Math.floor(state[k] || 0)}`).join(', ');
  }
  show('Pop', `${state.pop}/${cap}`, `${getWorkforce().free} lediga`, 0);
  show('Happy', `${Math.round(state.happiness)}`, '', 0);
  // === KRONA-MAT START: HUD_HEALTH_VAL ===
  show('Health', `${Math.round(state.health == null ? 80 : state.health)}`, '', 0);
  const healthChip = document.getElementById('valHealth')?.closest('.hud-chip');
  if (healthChip) healthChip.classList.toggle('alert', (state.health == null ? 80 : state.health) < 20);
  // === KRONA-MAT END: HUD_HEALTH_VAL ===
  updateWarnBanner(econ);
  show('Season', `${econ.season.name} år ${yearOf(state.turn)}`, '', 0);
  const seasonChip = document.getElementById('chipSeason');
  seasonChip.title = state.enemies.length > 0
    ? `${econ.season.name} · ${state.enemies.length} ${state.enemies.length === 1 ? 'fiende' : 'fiender'}`
    : `${econ.season.name} · räd om ${raidDaysText(raidInfo.turnsLeft)}`;
  if (state.enemies.length > 0 || raidInfo.imminent) seasonChip.classList.add('alert');
  else seasonChip.classList.remove('alert');


  document.getElementById('openBuildBtn').disabled = !state.castle;
  updateClockButtons();
}

function updateUI() {
  if (!state) return;
  updateHud();
  renderUnitPanel();

  if (document.getElementById('buildDrawer').classList.contains('open')) {
    renderBuildList();
  }
  if (selectedBuildId) {
    renderPlacePanel();
  }
}

/* ============================================================================
   ISOMETRISK 2.5D-PROJEKTION & DETALJERAD ARKITEKTUR-RENDERING
   ============================================================================ */
function getViewSize() {
  const rect = canvas.getBoundingClientRect();
  const vw = rect.width > 10 ? rect.width : (window.innerWidth || document.documentElement.clientWidth || 360);
  const vh = rect.height > 10 ? rect.height : (window.innerHeight || document.documentElement.clientHeight || 640);
  return { vw, vh };
}

function centerCamera() {
  window.View3D?.focusMap();
}

function spawnBurst(gx, gy, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 0.7 + Math.random() * 1.4;
    particles.push({
      gx: gx + 0.5,
      gy: gy + 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: 1.5 + Math.random() * 1.6,
      z: 0.2,
      life: 0.65 + Math.random() * 0.3,
      color,
      size: 2.5 + Math.random() * 2.2
    });
  }
}

function getActiveTowerRangeInfo() {
  const info = (type, level, x, y, rot) => {
    const tower = type === 'tower' || type === 'castle';
    const range = tower
      ? ((type === 'castle' ? 4.2 : 3.6) + (Math.max(1, level) - 1) * 0.7)
      : auraRangeOf({ type, level });
    if (!range) return null;
    return {
      x, y, range,
      cells: footprint(x, y, type, rot || 0),
      color: tower ? '#38bdf8' : '#f5d76e'
    };
  };
  if (pendingBuildTile && selectedBuildId) {
    return info(selectedBuildId, 1, pendingBuildTile.x, pendingBuildTile.y, pendingBuildRot);
  }
  if (!selectedBuildId && selectedInspectTile && state) {
    const at = anchorOf(selectedInspectTile.x, selectedInspectTile.y);
    const b = state.tiles[at.y]?.[at.x]?.building;
    if (b && !b.build) return info(b.type, b.level, at.x, at.y, b.rot);
  }
  return null;
}

// Förhandsbild av en byggnad till byggmenyn
function createBuildingPreview(type) {
  return window.View3D ? window.View3D.preview(type) : document.createElement('canvas');
}

const figureDt = dt => isRunning() ? dt * gameSpeed : 0;

let lastFrame = performance.now();
function loop(now) {
  const rawDt = (now - lastFrame) / 1000;
  lastFrame = now;
  const dt = Number.isFinite(rawDt) ? Math.max(0.001, Math.min(0.05, rawDt)) : 0.016;
  tickGame(dt);
  window.View3D?.render(dt);
  requestAnimationFrame(loop);
}

/* ============================================================================
   PEK- & KNAPPHANTERING
   ============================================================================ */
// Vänsterdrag flyttar kameran; Shift+vänsterdrag ritar markeringsruta; högerdrag vrider kameran
const pointers = new Set();
let tapStart = null;
let dragStart = null;
let rightStart = null;
window.dragSelectBox = null;

canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  pointers.add(e.pointerId);
  const isMouse = e.pointerType === 'mouse';
  if (pointers.size === 1 && e.button === 0) {
    tapStart = { x: e.clientX, y: e.clientY, isMouse, shiftKey: e.shiftKey };
    if (isMouse && e.shiftKey && !selectedBuildId && state?.castle) {
      dragStart = { x: e.clientX, y: e.clientY, shiftKey: true };
      if (window.View3D?.controls) window.View3D.controls.enabled = false;
    }
  } else {
    tapStart = null;
    dragStart = null;
    window.dragSelectBox = null;
    if (window.View3D?.controls) window.View3D.controls.enabled = true;
  }
  rightStart = isMouse && pointers.size === 1 && e.button === 2 ? { x: e.clientX, y: e.clientY } : null;
});

window.addEventListener('pointermove', (e) => {
  if (dragStart && !selectedBuildId) {
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 8) {
      tapStart = null;
      window.dragSelectBox = { x1: dragStart.x, y1: dragStart.y, x2: e.clientX, y2: e.clientY };
    }
  } else if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 8) {
    tapStart = null;
  }

  if (e.pointerType === 'mouse' && selectedBuildId && state && window.View3D && !window.dragSelectBox) {
    const cell = window.View3D.pick(e.clientX, e.clientY);
    if (cell) {
      if (!pendingBuildTile || pendingBuildTile.x !== cell.gx || pendingBuildTile.y !== cell.gy) {
        pendingBuildTile = { x: cell.gx, y: cell.gy };
        renderPlacePanel();
      }
    } else if (pendingBuildTile) {
      pendingBuildTile = null;
      renderPlacePanel();
    }
  }
});

window.addEventListener('pointerup', (e) => {
  pointers.delete(e.pointerId);
  if (window.View3D?.controls) window.View3D.controls.enabled = true;
  const box = window.dragSelectBox;
  const dStart = dragStart;
  const rStart = rightStart;
  const tap = tapStart;
  window.dragSelectBox = null;
  dragStart = null;
  rightStart = null;
  tapStart = null;

  if (box && e.button === 0 && state && window.View3D) {
    const sel = getBoxSelection(box);
    if (sel.unitIds.length > 0) {
      selectUnits(sel.unitIds);
      sound.click();
    } else if (sel.buildingTiles.length > 0) {
      if (selectedTiles.length || selectedInspectTile) addTilesToSelection(sel.buildingTiles);
      else selectTileGroup(sel.buildingTiles);
      sound.click();
    } else if (sel.terrainTiles.length > 0) {
      if (selectedTiles.length || selectedInspectTile) addTilesToSelection(sel.terrainTiles);
      else selectTileGroup(sel.terrainTiles);
      sound.click();
    } else {
      selectedUnitIds.clear();
      selectedTiles = [];
      renderUnitPanel();
    }
    return;
  }

  if (e.button === 2 && rStart && Math.hypot(e.clientX - rStart.x, e.clientY - rStart.y) <= 8) {
    if (selectedBuildId && selectedBuildId !== 'castle') {
      sound.click();
      cancelBuildSelection();
    }
    return;
  }

  if (tap && pointers.size === 0) handleTap(tap);
});

window.addEventListener('pointercancel', (e) => {
  pointers.delete(e.pointerId);
  if (window.View3D?.controls) window.View3D.controls.enabled = true;
  tapStart = null;
  dragStart = null;
  rightStart = null;
  window.dragSelectBox = null;
});

window.addEventListener('keydown', (e) => {
  if (e.target?.closest?.('input, textarea')) return;
  if (e.key === 'Escape') {
    if (pickingGuardBuilding) {
      pickingGuardBuilding = false;
      sound.click();
      renderUnitPanel();
    } else if (selectedBuildId && selectedBuildId !== 'castle') {
      sound.click();
      cancelBuildSelection();
    } else if (selectedUnitIds.size > 0 || selectedTiles.length > 0) {
      sound.click();
      selectedUnitIds.clear();
      selectedTiles = [];
      renderUnitPanel();
    }
  }
  if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    rotateWithR();
  }
});

function handleTap(pt) {
  if (!state || !window.View3D) return;
  const cell = window.View3D.pick(pt.x, pt.y);
  if (cell) {
    if (selectedBuildId) {
      const def = BUILD_DEFS[selectedBuildId];
      const tile = state.tiles[cell.gy][cell.gx];
      if (canBuildOn(def, tile)) {
        if (pt.isMouse) {
          const placed = placeBuilding(cell.gx, cell.gy, selectedBuildId);
          if (placed) {
            if (!selectedBuildId) {
              renderPlacePanel();
            } else if (!canAfford(BUILD_DEFS[selectedBuildId].cost)) {
              cancelBuildSelection();
            } else {
              pendingBuildTile = { x: cell.gx, y: cell.gy };
              renderPlacePanel();
            }
          }
        } else {
          pendingBuildTile = { x: cell.gx, y: cell.gy };
          sound.click();
          renderPlacePanel();
        }
      } else {
        showToast(def.id === 'castle' ? 'Borgen måste stå på land, inte på vatten eller berg'
          : tile.building ? 'Här står det redan en byggnad'
          : tile.terrain === 'forest' ? 'Skövla skogen först: avbryt bygget och tryck på den'
          : tile.terrain === 'mountain' ? 'Spräng berget först: avbryt bygget och tryck på det'
          : tile.terrain === 'ironhill' ? 'Spräng järnberget först: avbryt bygget och tryck på det'
          : isRoadBuild(def.id) && isDeep(tile) ? 'Vattnet är för djupt för en bro'
          : isRoadBuild(def.id) && tile.terrain === 'water' ? 'Börja bron vid land'
          : tile.terrain === 'water' || tile.terrain === 'bridge' ? 'Det går inte att bygga på vatten'
          : def.id === 'quarry' ? 'Stenbrottet måste stå intill ett berg'
          : def.id === 'ironmine' ? 'Järngruvan måste stå intill ett järnberg'
          : def.id === 'lumber' ? `Sågverket måste stå inom ${CONFIG.lumberRange} rutor från en skog`
          : def.id === 'fishery' ? 'Fiskeläget måste stå intill vatten'
          : def.id === 'harbor' ? 'Hamnen måste stå intill vatten'
          : 'Det går inte att bygga här');
      }
    } else if (pt.shiftKey && !unitAt(cell.gx, cell.gy) && selectTile(cell.gx, cell.gy, true)) {
      sound.click();
    } else if (!handleUnitTap(pt, cell, Boolean(pt.shiftKey))) {
      openTileSheet(cell.gx, cell.gy);
    }
  } else if (!handleUnitTap(pt, null, Boolean(pt.shiftKey))) {
    closeAllDrawers();
  }
}

function bindHudInspect() {
  document.querySelectorAll('.hud-chip[data-inspect]').forEach(chip => {
    chip.addEventListener('click', () => {
      sound.click();
      openHudSheet(chip.getAttribute('data-inspect'));
    });
  });
}

document.getElementById('unitCloseBtn').addEventListener('click', () => {
  sound.click();
  pickingGuardBuilding = false;
  selectedUnitIds.clear();
  selectedTiles = [];
  renderUnitPanel();
});

// Bekräftelseknappar i placeringspanelen
document.getElementById('rotateBuildBtn').addEventListener('click', () => rotateWithR());
document.getElementById('confirmBuildBtn').addEventListener('click', () => {
  if (!selectedBuildId || !pendingBuildTile) return;
  const { x, y } = pendingBuildTile;
  const placed = placeBuilding(x, y, selectedBuildId);
  if (placed) {
    pendingBuildTile = null;
    if (!selectedBuildId) {
      renderPlacePanel();
    } else if (!canAfford(BUILD_DEFS[selectedBuildId].cost)) {
      cancelBuildSelection();
    } else {
      renderPlacePanel();
    }
  }
});

document.getElementById('cancelBuildBtn').addEventListener('click', () => {
  sound.click();
  cancelBuildSelection();
});

// Nedre meny & byggmeny
document.getElementById('openBuildBtn').addEventListener('click', () => {
  sound.click();
  const drawer = document.getElementById('buildDrawer');
  const willOpen = !drawer.classList.contains('open');
  closeAllDrawers();
  if (willOpen) {
    drawer.classList.add('open');
    document.getElementById('openBuildBtn').classList.add('active');
    renderBuildList();
  }
});

document.getElementById('closeDrawerBtn').addEventListener('click', () => {
  sound.click();
  closeAllDrawers();
});

document.getElementById('pauseBtn').addEventListener('click', () => {
  sound.click();
  setPaused(!paused);
});
document.querySelectorAll('[data-speed]').forEach(btn => {
  btn.addEventListener('click', () => {
    sound.click();
    gameSpeed = Number(btn.dataset.speed);
    setPaused(false);
  });
});
// 1, 2 och 3 väljer halv, normal och dubbel fart
window.addEventListener('keydown', e => {
  const speed = { 1: 0.5, 2: 1, 3: 2 }[e.key];
  if (!speed || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !state || !state.castle || e.target?.closest?.('input, textarea')) return;
  e.preventDefault();
  document.querySelector(`[data-speed="${speed}"]`).click();
});

// Mellanslag pausar på dator
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || !state || !state.castle || e.target.closest('button')) return;
  e.preventDefault();
  setPaused(!paused);
});

document.querySelectorAll('.cat-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    sound.click();
    document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeCategory = tab.getAttribute('data-cat');
    renderBuildList();
  });
});

/* ============================================================================
   SPELLÄGE FÖR AI (utan bild)
   En modell läser look() och skickar korta kommandon. Samma regler som spelet.
   ============================================================================ */
function playAdvanceDay() {
  const step = 0.5;
  const steps = Math.max(1, Math.round(CONFIG.daySeconds / step));
  for (let i = 0; i < steps && !state.defeat; i++) {
    updateVillagers(step);
    flowResources(step);
    updateTowers(step);
    updateUnits(step);
    updateEnemies(step);
    if (!state.defeat) updateMigration(step);
  }
  if (!state.defeat) endDay();
}

function playLook(radius = 8) {
  if (!state) return 'inget rike';
  const econ = computeEconomy();
  const cap = state.castle ? getPopCapacity() : 0;
  const raid = state.castle ? getNextRaidTurnInfo() : { turnsLeft: '–' };
  const sign = n => (n > 0 ? '+' : '') + Math.round(n);
  const lines = [
    `år ${yearOf(state.turn)} ${econ.season.name}${state.defeat ? ' FÖRLUST:' + state.defeat : ''}`,
    `guld ${Math.floor(state.gold)} (${sign(perSeason(econ.goldNet))}) vete ${Math.floor(state.wheat)} (${sign(perSeason(econ.wheatNet))}) bröd ${Math.floor(state.bread)} (${sign(perSeason(econ.breadNet))}) trä ${Math.floor(state.wood)} (${sign(perSeason(econ.woodNet ?? econ.woodInc))}) sten ${Math.floor(state.stone)} (${sign(perSeason(econ.stoneInc))})`,
    `fisk ${Math.floor(state.fish || 0)} (${sign(perSeason(econ.fishNet || 0))}) äpplen ${Math.floor(state.apples || 0)} (${sign(perSeason(econ.applesNet || 0))}) kött ${Math.floor(state.meat || 0)} (${sign(perSeason(econ.meatNet || 0))}) öl ${Math.floor(state.beer || 0)} (${sign(perSeason(econ.beerNet || 0))})`,
    `järn ${Math.floor(state.iron || 0)} träkol ${Math.floor(state.charcoal || 0)} verktyg ${Math.floor(state.tools || 0)} vapen ${Math.floor(state.weapons || 0)} rustning ${Math.floor(state.armor || 0)}`,
    `folk ${state.pop}/${cap || '–'} glädje ${Math.round(state.happiness)} hälsa ${Math.round(state.health == null ? 80 : state.health)} skatt ${taxInfo(state.taxRate).pct}% lediga ${getWorkforce().free} soldater ${state.units.length} fiender ${state.enemies.length}`,
    state.castle ? `borg ${state.castle.x},${state.castle.y} · räd om ${raidDaysText(raid.turnsLeft)}` : 'ingen borg, bygg castle X Y på gräs'
  ];
  const wf = getWorkforce();
  const built = [];
  for (const row of state.tiles) {
    for (const t of row) {
      if (!t.building || t.building.type === 'part') continue;
      const b = t.building;
      let extra = `n${b.level}`;
      if (b.build) extra += ` byggs ${Math.floor(buildProgress(b.build) * 100)}%`;
      if (t.terrain !== 'water') extra += ' jord' + soilGrade(t);
      if (!b.build && JOBS[b.type]) {
        const want = wantedWorkers(b);
        extra += ` ${wf.staffed.get(`${t.x},${t.y}`) || 0}/${want} ${jobGroupOf(b.type)?.id || ''}`;
      }
      if (b.type === 'lumber' && !b.build) extra += lumberModeOf(b) === 'clear' ? ' fäll' : ' plantera';
      if (b.hp < b.maxHp) extra += ` hp${Math.ceil(b.hp)}`;
      built.push(`${b.type} ${t.x},${t.y} ${extra}`);
    }
  }
  lines.push('jobb ' + visibleJobGroups().map(g => g.id).join(','));
  const chops = chopSites().map(t => `skog ${t.x},${t.y} ${chopStatus(t)} ${Math.floor(chopProgress(t.chop) * 100)}%`);
  if (chops.length) lines.push('skövling ' + chops.join('; '));
  lines.push('byggnader ' + (built.length ? built.join('; ') : 'inga'));
  if (state.units.length) {
    lines.push('soldater ' + state.units.map((u, i) =>
      `${i + 1}:${u.type} ${Math.round(u.x)},${Math.round(u.y)} hp${Math.ceil(u.hp)} ${u.mode || 'near'}${u.guardTile ? '@' + u.guardTile.x + ',' + u.guardTile.y : ''}`
    ).join('; '));
  }
  if (state.enemies.length) {
    lines.push('fiender ' + state.enemies.map(e =>
      `${RAID_MISSION_NAME[e.mission] || e.mission || 'räd'} ${e.x},${e.y} hp${Math.ceil(e.hp)} → ${e.tx},${e.ty}`
    ).join('; '));
  }
  const cx = state.castle ? state.castle.x : Math.floor(CONFIG.gridSize / 2);
  const cy = state.castle ? state.castle.y : Math.floor(CONFIG.gridSize / 2);
  const r = Math.max(4, Math.min(12, radius | 0));
  lines.push(`karta ${cx - r}..${cx + r},${cy - r}..${cy + r} .mager ,vanlig :bördig Tskog ^berg #järnberg ~vatten bokstav=byggnad`);
  for (let y = cy - r; y <= cy + r; y++) {
    let row = '';
    for (let x = cx - r; x <= cx + r; x++) {
      const t = state.tiles[y]?.[x];
      if (!t) { row += ' '; continue; }
      if (t.building) { const a = anchorOf(x, y); row += state.tiles[a.y][a.x].building.type[0]; }
      else if (t.terrain === 'water') row += '~';
      else if (t.terrain === 'bridge') row += '=';
      else if (t.terrain === 'forest') row += 'T';
      else if (t.terrain === 'mountain') row += '^';
      else if (t.terrain === 'ironhill') row += '#';
      else row += ['.', ',', ':'][soilGrade(t)] || ',';
    }
    lines.push(row);
  }
  return lines.join('\n');
}

function playDo(line) {
  const parts = String(line || '').trim().toLowerCase().split(/\s+/);
  const op = parts[0];
  if (!op || op === 'se' || op === 'look') return playLook();
  if (op === 'hjälp' || op === 'help') {
    return [
      'se | nytt | årstid N (spola fram) | vänta N (steg om 15 s)',
      'bygg TYP X Y | reparera X Y | riv X Y | rot X Y | skövla X Y',
      'värva sword|archer | bjud | skatt 0–50',
      'arbetare X Y N | tak virke 5 | upp X Y | ner X Y | upp bygge|åker|virke|vakt',
      'handel vete|bröd|trä|sten|öl köp|sälj | fest X Y',
      'läge N near|all | vakta N X Y | gå N X Y',
      'TYP: castle farm mill bakery fishery orchard pasture well house lumber quarry market tavern brewery church cathedral park infirmary harbor charcoal ironmine smithy granary biggranary smokehouse saltcellar warehouse bigwarehouse road stoneroad woodwall wall tower',
      'smedja X Y tools|weapons|armor | sågverk X Y plantera|fäll'
    ].join('\n');
  }
  if (op === 'nytt' || op === 'new') {
    simQuiet = true;
    state = createNewState();
    paused = true;
    hideStartOverlay();
    hideEndScreen();
    CONFIG.gridSize = state.tiles.length;
    simQuiet = false;
    return playLook();
  }
  if (!state) return 'inget rike. skriv: nytt';
  simQuiet = true;
  let out = 'ok';
  try {
    if (op === 'bygg' || op === 'build') {
      const type = parts[1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!BUILD_DEFS[type]) out = 'okänd byggnad';
      else if (!placeBuilding(x, y, type)) out = 'gick inte att bygga';
    } else if (op === 'smedja' || op === 'craft') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const craft = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      if (!b || b.type !== 'smithy') out = 'ingen smedja där';
      else if (!['tools', 'weapons', 'armor'].includes(craft)) out = 'smedja X Y tools|weapons|armor';
      else b.craft = craft;
    } else if (op === 'sågverk' || op === 'virke') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const raw = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      const mode = raw === 'fäll' || raw === 'clear' ? 'clear' : raw === 'plantera' || raw === 'cycle' ? 'cycle' : null;
      if (!b || b.type !== 'lumber') out = 'inget sågverk där';
      else if (!mode) out = 'sågverk X Y plantera|fäll';
      else b.lumberMode = mode;
    } else if (op === 'reparera' || op === 'repair') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      const hp = b && b.hp;
      repairBuilding(x, y);
      if (!b || b.hp === hp) out = 'gick inte att reparera';
    } else if (op === 'riv' || op === 'demolish') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const had = state.tiles[y]?.[x]?.building;
      demolishBuilding(x, y);
      if (!had || state.tiles[y][x].building) out = 'gick inte att riva';
    } else if (op === 'rot' || op === 'rotate') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !canRotateType(b.type)) out = 'går inte att vrida';
      else rotatePlaced(b);
    } else if (op === 'värva' || op === 'recruit') {
      if (!recruit(parts[1])) out = recruitProblem(parts[1]) || 'gick inte';
    } else if (op === 'bjud' || op === 'nybyggare') {
      if (!buyPerson()) out = personProblem() || 'gick inte';
    } else if (op === 'skatt' || op === 'tax') {
      const raw = String(parts[1] || '').replace('%', '');
      const mapped = raw === 'low' ? 5 : raw === 'high' ? 25 : raw === 'normal' ? 10 : Number(raw);
      if (!Number.isFinite(mapped)) out = 'skatt: 0–50';
      else state.taxRate = normalizeTax(mapped);
    } else if (op === 'skövla' || op === 'spräng' || op === 'clear') {
      out = clearTerrain(Number(parts[1]), Number(parts[2])) ? 'ok' : 'gick inte';
    } else if (op === 'arbetare' || op === 'wanted') {
      const x = Number(parts[1]), y = Number(parts[2]), n = Number(parts[3]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !JOBS[b.type] || Number.isNaN(n)) out = 'arbetare X Y antal';
      else {
        const cap = jobCap(b);
        const next = Math.max(0, Math.min(cap, n));
        b.wanted = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'tak' || op === 'max') {
      const aliases = { virke: 'wood', bygge: 'build', bygg: 'build', vakt: 'tower', åker: 'farm', aker: 'farm', sten: 'quarry' };
      const named = aliases[parts[1]] || JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const n = Number(parts[2]);
      const group = JOB_GROUP_DEFS.find(g => g.id === named);
      if (!group || Number.isNaN(n)) out = 'tak yrke antal';
      else {
        const cap = groupSpotCap(state, group);
        const next = Math.max(0, Math.min(cap, n));
        state.jobMax = state.jobMax || {};
        state.jobMax[named] = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'upp' || op === 'ner') {
      const step = op === 'upp' ? -1 : 1;
      const aliases = { virke: 'wood', bygge: 'build', bygg: 'build', vakt: 'tower', åker: 'farm', aker: 'farm', sten: 'quarry' };
      const named = aliases[parts[1]] || JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const ok = named ? moveJobGroup(named, step) : moveJob(Number(parts[1]), Number(parts[2]), step);
      if (!ok) out = 'gick inte att flytta';
    } else if (op === 'handel' || op === 'trade') {
      const goods = { vete: 'wheat', wheat: 'wheat', bröd: 'bread', brod: 'bread', bread: 'bread', trä: 'wood', tra: 'wood', wood: 'wood', sten: 'stone', stone: 'stone', öl: 'beer', ol: 'beer', beer: 'beer', fisk: 'fish', fish: 'fish', äpplen: 'apples', apples: 'apples', kött: 'meat', kott: 'meat', meat: 'meat' };
      const dirs = { köp: 'buy', kop: 'buy', buy: 'buy', sälj: 'sell', salj: 'sell', sell: 'sell' };
      const good = goods[parts[1]], dir = dirs[parts[2]];
      if (!good || !dir) out = 'handel vete|bröd|trä|sten|öl köp|sälj';
      else if (state[good] == null && !['wheat', 'bread', 'wood', 'stone'].includes(good)) out = 'varan finns inte';
      else if (!trade(good, dir)) out = tradeProblem() || 'gick inte att handla';
    } else if (op === 'fest') {
      const x = Number(parts[1]), y = Number(parts[2]);
      if (!holdFest(x, y)) out = festProblem(x, y) || 'gick inte';
    } else if (op === 'läge' || op === 'lage' || op === 'mode') {
      const u = state.units[Number(parts[1]) - 1];
      const mode = parts[2] === 'all' || parts[2] === 'alla' ? 'all' : parts[2] === 'near' || parts[2] === 'nära' || parts[2] === 'nara' ? 'near' : null;
      if (!u || !mode) out = 'läge N near|all';
      else { u.mode = mode; u.guardTile = null; }
    } else if (op === 'vakta' || op === 'guard') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'ingen soldat med det numret';
      else if (!state.tiles[y]?.[x]?.building) out = 'ingen byggnad där';
      else { u.mode = 'guard'; u.guardTile = { x, y }; }
    } else if (op === 'gå' || op === 'go') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'ingen soldat med det numret';
      else moveTo(u, x, y, Math.hypot(x - u.x, y - u.y) / (UNIT_DEFS[u.type].speed || 1));
    } else if (op === 'årstid' || op === 'season' || op === 'vänta' || op === 'wait' || op === 'step') {
      const asSeasons = op === 'årstid' || op === 'season';
      const n = Math.max(1, Math.min(asSeasons ? 8 : 30, Number(parts[1]) || 1)) * (asSeasons ? CONFIG.seasonDays : 1);
      for (let i = 0; i < n && !state.defeat; i++) playAdvanceDay();
    } else out = 'okänt kommando. skriv: hjälp';
  } finally {
    simQuiet = false;
  }
  if (state.defeat) return `slut ${state.defeat} år ${yearOf(state.turn)}\n` + playLook();
  return out === 'ok' ? playLook() : out;
}

window.KronaPlay = { look: playLook, do: playDo, help: () => playDo('hjälp') };

function hideStartOverlay() {
  const overlay = document.getElementById('startOverlay');
  overlay.classList.add('hidden');
  overlay.style.display = 'none';
  overlay.style.pointerEvents = 'none';
}

function handleStartNew() {
  sound.click();
  state = createNewState();
  paused = false;
  saveGame(true);
  centerCamera();
  hideStartOverlay();
  hideEndScreen();
  startCastleStep();
  updateUI();
  window.View3D?.render(0.016);
}

function handleStartLoad() {
  sound.click();
  if (loadGame()) {
    focusCastle();
    hideStartOverlay();
    startCastleStep();
    paused = Boolean(state.castle);
    updateUI();
    render(0.016);
  } else {
    handleStartNew();
  }
}

document.getElementById('startNewBtn').addEventListener('click', handleStartNew);
document.getElementById('endNewBtn').addEventListener('click', () => {
  cancelBuildSelection();
  handleStartNew();
});
document.getElementById('startLoadBtn').addEventListener('click', handleStartLoad);

function initIcons() {
  const hud = document.getElementById('topHud');
  const hudItems = HUD_LAYOUT.map(k => HUD_GROUPS.find(g => g.key === k) || HUD_RES.find(r => r.key === k));
  hud.innerHTML = hudItems.map(r => `
    <button type="button" class="hud-chip" data-inspect="${r.inspect || r.key}">
      <span class="hud-icon" id="hudIcon${r.id}"></span>
      <span class="hud-val" id="val${r.id}">–</span>
      <span class="hud-sub" id="sub${r.id}"></span>
    </button>`).join('');
  for (const r of hudItems) document.getElementById(`hudIcon${r.id}`).innerHTML = svgIcon(r.icon, 20);
  bindHudInspect();
  document.getElementById('hudIconPop').innerHTML = svgIcon('pop', 20);
  document.getElementById('hudIconHappy').innerHTML = svgIcon('happy', 20);
  document.getElementById('hudIconHealth').innerHTML = svgIcon('health', 20);
  document.getElementById('hudIconSeason').innerHTML = svgIcon('season', 20);
  document.getElementById('buildBtnIcon').innerHTML = svgIcon('build', 18);
  document.getElementById('startBadge').innerHTML = svgIcon('crown', 34);
  document.getElementById('endBadge').innerHTML = svgIcon('crown', 34);
  updateClockButtons();
}

initIcons();
refreshLoadButton();
state = createNewState();
centerCamera();
updateUI();
requestAnimationFrame(loop);
