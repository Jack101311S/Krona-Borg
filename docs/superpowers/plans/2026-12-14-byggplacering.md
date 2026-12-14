# Tydligare byggplacering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Med en byggnad vald visar spelet var det är för långt från väg eller borg, färgar spöket grönt eller rött, skriver skälet vid rött och visar väderkvarnens grannrutor.

**Architecture:** Regeln lever kvar i `canBuildOn`. En ny ren funktion `buildBlockReason` ger skälet som text (och är enda källan till toasten). Zon, spökfärg, skälrad och kvarnmarkering ritas i modulskriptets `syncMarks`/`syncGhost`, som redan körs varje bildruta.

**Tech Stack:** En fil, `index.html` (klassiskt skript för spellogik, `type="module"` för three.js-vyn). Test med Playwright/Chromium i `tests/`.

**Spec:** `docs/superpowers/specs/2026-12-14-byggplacering-design.md`

## Global Constraints

- Allt i `index.html`, inga nya beroenden.
- `canBuildOn`, `tooFarFromRoad` och `BUILD_RANGE` (12 rutor, fyra riktningar) ändras inte. Inga hårdkodade värden som dubblerar dem.
- Texter på svenska, inga tankstreck i text (använd bindestreck eller kort tankstreck).
- Borgens utseende och "nytt sätt att rita byggnader" ingår inte.
- `marks` rymmer 64*64*2 instanser: zonen får aldrig skriva förbi det.

## Review Focus

- Ingen borg än (`state.castle` är null): ingen zon, inget "för långt"-skäl.
- Väg och bro vald: ingen zon, aldrig rött på grund av avstånd.
- Stor byggnad (2x2) med markören i kartans hörn: `buildBlockReason` får inte kasta fel, ger skäl.
- Kvarn nära kartkanten: grannrutor utanför kartan hoppas över utan fel.
- Byte från vald byggnad till ingen: zon, spökfärg och skälrad försvinner direkt.

---

### Task 1: `buildBlockReason` och gemensam toast

**Files:**
- Create: `tests/build-placement-check.js`
- Modify: `index.html` (efter `canBuildOn`, ca rad 4085; `placeBuilding`, ca rad 4322)

**Interfaces:**
- Produces: `buildBlockReason(def, tile) -> string | null` (global i klassiska skriptet). `null` betyder att det går att bygga och att man har råd. Texterna: `För långt från väg eller borg (högst ${BUILD_RANGE} rutor)`, `Kan inte bygga här`, `För lite resurser`, samt specifika: `Kräver skog inom ${CONFIG.lumberRange} rutor`, `Måste stå intill berg`, `Måste stå intill järnberg`, `Måste stå intill vatten`, `Rutan är upptagen`, `Rutan är blockerad`, `Fiender i vägen`.
- Produces: testskriptets hjälpare `launch()` som startar spelet och returnerar `{ page, browser }`, återanvänds av Task 2-5.

- [ ] **Step 1: Skriv testet.** Skapa `tests/build-placement-check.js` efter mönstret i `tests/building-scale-check.js` (samma `INDEX_HTML`, `THREE_DIR`, `--shot`, injicerad `window.__dbg`, klick på `#startNewBtn`). Första kontrollerna:
  - för varje `id` i `BUILD_DEFS` (utom `castle`) och 60 slumpade rutor (fast seed): `(buildBlockReason(def, tile) === null) === (canBuildOn(def, tile) && canAfford(def.cost))`.
  - en landruta längre än `BUILD_RANGE` från närmaste väg/borg ger för `farm` ett skäl som börjar med `För långt`.
  - `buildBlockReason(BUILD_DEFS.farm, <vattenruta>)` är inte `null`.
  - med `state.castle = null`-läge (nytt spel före borg): ingen byggtyp utom `castle` ger ett skäl som börjar med `För långt`.
  - 2x2-byggnad vid `(CONFIG.gridSize-1, CONFIG.gridSize-1)` kastar inte och ger ett skäl.
  Skriptet skriver `PASS`/`FAIL <namn>` per kontroll och avslutar med exit-kod 1 vid fel.
- [ ] **Step 2: Förberedelse och körning.** Hämta three: `npm pack three@0.160.0` i en ny tom mapp under scratchpad, packa upp, sätt `THREE_DIR` till `package/`. Kör `THREE_DIR=... node tests/build-placement-check.js`. Förväntat: FAIL, `buildBlockReason is not defined`.
- [ ] **Step 3: Implementera `buildBlockReason(def, tile)`** i `index.html` direkt efter `canBuildOn`. Logik: `canBuildOn` sann -> `canAfford(def.cost) ? null : 'För lite resurser'`. Annars första träffen i samma ordning som `canBuildOn` kontrollerar (för långt via `tooFarFromRoad`, fiende via `enemyAt`, upptagen/blockerad/`chop`, byggspecifika krav), med `Kan inte bygga här` som sista utväg. Rutor utanför kartan (`state.tiles[y]?.[x]` saknas) räknas som `Rutan är blockerad`.
- [ ] **Step 4: Låt `placeBuilding` använda den.** Ersätt toasten vid `!canBuildOn` med `showToast(buildBlockReason(def, tile))`. `För lite resurser`-vägarna lämnas.
- [ ] **Step 5: Kör testet.** Förväntat: alla PASS. Kör även `node tests/rivers-check.js 5` så att inget annat gått sönder.
- [ ] **Step 6: Commit.** `git add tests/build-placement-check.js index.html && git commit -m "Byggskäl som text och gemensam toast"`

### Task 2: Zon för "för långt från väg"

**Files:**
- Modify: `index.html` (klassiskt skript: ny `roadDistanceMap`; modulskript: `syncMarks`, ca rad 12101)
- Test: `tests/build-placement-check.js`

**Interfaces:**
- Consumes: `tooFarFromRoad(def, tile)`, `BUILD_RANGE`.
- Produces: `roadDistanceMap(s = state) -> Int16Array | null` (längd `gridSize*gridSize`, index `y*gridSize+x`, Manhattan-avstånd till närmaste väg eller borgruta, `32767` om ingen finns, `null` om `s.castle` saknas). Cachas mot en signatur av antal och summerade koordinater för alla `road`/`castle`-rutor, och räknas om bara när den ändras.

- [ ] **Step 1: Skriv testerna.** (a) för 200 slumpade rutor: `(roadDistanceMap()[y*n+x] > BUILD_RANGE) === tooFarFromRoad(BUILD_DEFS.farm, tile)`. (b) före borg: `roadDistanceMap()` är `null`. (c) med `selectedBuildId = 'farm'` efter 400 ms: antalet instanser i `marks` (`__dbg.marks.count`) är större än 0 och högst `64*64*2`; med `selectedBuildId = null`: noll zonrutor (inga andra markeringar vald, så `count === 0`); med `selectedBuildId = 'road'` och med `'bridge'`-typen om den finns: `count === 0`.
- [ ] **Step 2: Kör.** Förväntat: FAIL (`roadDistanceMap` saknas).
- [ ] **Step 3: Implementera `roadDistanceMap`.** Flerkälls-BFS över gridet i fyra riktningar utan hänsyn till terräng (matchar `tooFarFromRoad`s ruta/Manhattan-regel).
- [ ] **Step 4: Rita zonen i `syncMarks`.** När `selDef` finns och inte är `castle` eller väg/bro (`isRoadBuild`): markera rutor med avstånd `BUILD_RANGE + 1` till `BUILD_RANGE + 6` som inte är vatten, bergsterräng eller har byggnad. Rutor på avstånd exakt `BUILD_RANGE + 1` får en starkare ton (kantlinjen). Färg `#ef4444` låg opacitet via `markColor`; justera tonen mot skärmdump. `mark()` får en spärr: gör ingenting om `n >= marks.instanceMatrix.count`.
- [ ] **Step 5: Kör testet till PASS, commit.** `git commit -m "Zon som visar var det är för långt från väg"`

### Task 3: Grönt/rött spöke

**Files:**
- Modify: `index.html` (`syncGhost`, ca rad 12025, och dess anrop ca rad 13601)
- Test: `tests/build-placement-check.js`

**Interfaces:**
- Consumes: `canBuildOn`, `canAfford`, `BUILD_DEFS`.
- Produces: `window.__dbg.getGhost()` i testets injektion (returnerar modulens `ghost`); funktionen `tintGhost(ok: boolean) -> void` i modulskriptet. Delade material `ghostOkMat` (`#4ade80`) och `ghostBadMat` (`#ef4444`), båda `MeshLambertMaterial({ flatShading: true, transparent: true, opacity: 0.6, depthWrite: false })`.

- [ ] **Step 1: Skriv testet.** Hitta en byggbar ruta för `farm` (`canBuildOn` sann, nära väg/borg) och en ogiltig (vatten). Sätt `selectedBuildId = 'farm'` och `pendingBuildTile` till respektive ruta, vänta 300 ms. Kontrollera att alla `Mesh` i `__dbg.getGhost()` har `material.color` lika med grön respektive röd, och att spöket är samma objekt (`uuid`) före och efter bytet mellan rutor på samma plats (färgbyte bygger inte om modellen). Med för lite resurser (`state.wood = 0`) på giltig ruta: rött.
- [ ] **Step 2: Kör.** Förväntat: FAIL.
- [ ] **Step 3: Implementera.** `syncGhost` behåller dagens signatur (typ, ruta, rotation) och tar bort kloningen via `ghostMats`. Efter att spöket skapats eller bekräftats kör den `tintGhost(canBuildOn(def, tile) && canAfford(def.cost))`, som sätter varje meshs `material` till rätt delat material bara om det skiljer sig.
- [ ] **Step 4: Kör testet till PASS, commit.** `git commit -m "Spöket blir grönt eller rött"`

### Task 4: Skälrad vid rött spöke

**Files:**
- Modify: `index.html` (HTML nära övriga overlay-element, CSS i `<style>`, `syncMarks` slutet)
- Test: `tests/build-placement-check.js`

**Interfaces:**
- Consumes: `buildBlockReason` (Task 1), `pendingBuildTile`, `selectedBuildId`.
- Produces: elementet `#placeTip` (visas med `display:block` eller `none`, text = skälet) och `syncPlaceTip(def, tile) -> void` i modulskriptet.

- [ ] **Step 1: Skriv testet.** Rött fall (vatten): `#placeTip` är synligt och texten är lika med `buildBlockReason(...)`. Giltigt fall: dolt. Efter `selectedBuildId = null`: dolt. Markören i kartans hörn med 2x2-byggnad: inget `pageerror`.
- [ ] **Step 2: Kör.** Förväntat: FAIL (elementet saknas).
- [ ] **Step 3: Implementera.** Lägg `#placeTip` (position fixed, `pointer-events:none`, liten mörk ruta med ljus text, samma typsnitt som toasten). `syncPlaceTip` projicerar rutans mittpunkt (`TOP + 1.2` över marken) med `camera` till skärmkoordinater och placerar elementet där, eller gömmer det när `selectedBuildId` eller `pendingBuildTile` saknas eller skälet är `null`.
- [ ] **Step 4: Kör testet till PASS, commit.** `git commit -m "Skälrad vid markören när det inte går att bygga"`

### Task 5: Väderkvarnens grannrutor

**Files:**
- Modify: `index.html` (`getActiveTowerRangeInfo`, ca rad 7612, och rutfyllnaden i `syncMarks`)
- Test: `tests/build-placement-check.js`

**Interfaces:**
- Consumes: `getActiveTowerRangeInfo()`, `neighbors(x, y)` (fyra riktningar, samma regel som kvarnbonusen i `getAdjacencyBonusText`).
- Produces: för typen `mill` returnerar `getActiveTowerRangeInfo()` `{ x, y, range: 1, cells, color: '#f5d76e' }`, och `syncMarks` lägger en extra markering (`#a3e635`) på grannrutor med färdig åker (`building.type === 'farm' && !building.build`).

- [ ] **Step 1: Skriv testet.** `selectedBuildId = 'mill'` med `pendingBuildTile` mitt på land: `getActiveTowerRangeInfo()` är inte `null` och `range === 1`. Antalet markeringar i `marks` är fotavtryck + fyra grannrutor (+1 per åker bland dem). Kvarn vid `(0, 0)`: inget fel. Vald byggd kvarn (`selectedBuildId = null`, `selectedInspectTile` på kvarnen): samma markering. Kvarn under byggnation (`b.build` satt) ger ingen åkermarkering för grannar utan färdig åker.
- [ ] **Step 2: Kör.** Förväntat: FAIL (`null`).
- [ ] **Step 3: Implementera** `mill`-fallet i `info(...)` (ingen `auraRange` finns, så `range` sätts till 1 med en kommentar att det motsvarar `neighbors`). Åkermarkeringen läggs i `syncMarks` direkt efter range-loopen.
- [ ] **Step 4: Kör testet till PASS, commit.** `git commit -m "Väderkvarnen visar sina grannrutor"`

### Task 6: Verifiering, TODO och push

**Files:**
- Modify: `TODO.md`

- [ ] **Step 1: Skärmdumpar.** Kör `node tests/build-placement-check.js --shot <fil>.png` för fyra lägen: zon med vald åker, rött spöke med skälrad, grönt spöke, kvarn med markerade grannar. Titta på dem och justera färg och opacitet i tabellerna från Task 2-3 tills zonen är tydlig utan att dölja terrängen.
- [ ] **Step 2: Hela testsviten.** Kör `node tests/building-scale-check.js`, `node tests/rivers-check.js 20` och `node tests/bridge-save-check.js`. Förväntat: alla PASS som före ändringen.
- [ ] **Step 3: Uppdatera `TODO.md`.** Bocka av raderna om byggzon, grön/röd modell och kvarnens räckvidd i "Gränssnitt och byggplacering", flytta dem till "Klart".
- [ ] **Step 4: Commit och push.** `git add TODO.md && git commit -m "Bocka av byggplacering" && git push -u origin claude/bold-darwin-yu74zd`
