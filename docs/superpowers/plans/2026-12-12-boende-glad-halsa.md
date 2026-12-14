# Boende med egen glädje och hälsa – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Varje bostad får egen glädje (synlig på en färgkarta), varje invånare egen hälsa, och utflyttning och död drabbar bara dem som är missnöjda eller sjuka.

**Architecture:** Alla regler ligger i det klassiska `<script>` i `index.html` (global `state`, globala funktioner). Varje färdig bostad (`house`, `townhouse`, `manor`, `castle`) får `b.residents = [{hp, con}]` och `b.happy`. `state.pop`, `state.happiness` och `state.health` finns kvar men räknas av `syncPop` från bostäderna, så all gammal kod som läser dem fungerar. 3D-modulen ritar glädjekartan genom den befintliga `syncMarks`.

**Tech Stack:** En fil (`index.html`), vanilla JS, three.js 0.160 från CDN. Test: Node 18+ `node:test` plus Playwright (förinstallerat, `require('playwright')`) mot `file://`-sidan.

**Spec:** `docs/superpowers/specs/2026-12-12-boende-glad-halsa-design.md`

## Global Constraints

- Allt i `index.html`. Nya kodavsnitt omges av `// === BOENDE START: NAMN ===` och `// === BOENDE END: NAMN ===` som resten av filen.
- Sparnyckeln `krona_och_borg_iso_v7` ändras inte. Gamla sparfiler migreras vid inläsning.
- Grundglädje: `house` 50, `townhouse` 62, `manor` 74, `castle` 60.
- Mål per hus: `clamp(5, 100, bas + CONFIG.balance.happyScale × (lokalt + globalt))`. Husets värde glider mot målet med `CONFIG.balance.happyRate` (0,1 per dag), avrundat till en decimal.
- Hälsomål per invånare: `clamp(0, 100, healthBase + healthScale × (globalt + brunn i huset)) + con`, sedan `clamp(0, 100)`. `con` är heltal –8 till +8, fast per invånare. Ny invånare börjar på hp 80.
- Dödsrisk per invånare och dag: `0` vid hp ≥ 35, annars `0,06 × ((35 − hp) / 35)²`. Dagens regel "flyttade av hunger" tas bort.
- Utflyttningsodds per invånare och dag: `0` vid husglädje ≥ 40, annars `0,2 × ((40 − glädje) / 40)²`.
- Inflyttning som idag: snittglädje ≥ 60, mat finns, plats finns. Ny invånare flyttar till huset med ledig plats och högst glädje.
- Färgskala för glädjekartan: 0 → `#7f1d1d`, 100 → `#14532d`, interpolerad i HSL.
- Allt synligt språk på svenska. Använd tankstreck `–`, aldrig långt tankstreck.
- Floder och åar rörs inte.
- Alla tal som är balans ligger i `CONFIG.balance` eller som `const` med `// === BALANS ===`-markör.

## Review Focus

1. Gammal sparfil med `pop` större än bostadsplatserna, eller med bostäder under byggnation: ingen krasch, inget folk försvinner utan skäl. Test i Uppgift 2.
2. Sista invånaren försvinner (död, utflytt, kidnappning): `state.defeat` blir `'deserted'` och snitten blir inte `NaN`. Test i Uppgift 2 och 5.
3. Fler soldater än invånare efter utflytt eller död: `state.units` kortas. Test i Uppgift 5.
4. Bostad under byggnation eller på 0 platser får aldrig invånare, och ett hus utan boende ger inget `NaN` i glädjekartan eller husrutan. Test i Uppgift 2 och 7.
5. Rivning av ett fullt hus: de boende flyttar till andra hus med plats, annars flyttar de ut. Ingen invånare är kvar i en borttagen byggnad. Test i Uppgift 6.

---

## File Structure

- Modify: `index.html` (alla regler, HUD, husruta, 3D-lager).
- Create: `tests/harness.cjs` (starta sida, platt testvärld, hjälpare).
- Create: `tests/boende.test.cjs` (alla tester, körs med `node --test tests/`).
- Create: `tests/baseline.json` (mätvärden från gamla koden, Uppgift 1).
- Create: `.gitignore` med `node_modules/`.

---

### Task 1: Testutrustning och mätvärden från gamla koden

**Files:**
- Create: `tests/harness.cjs`, `tests/boende.test.cjs`, `tests/baseline.json`, `.gitignore`

**Interfaces:**
- Produces (`tests/harness.cjs`):
  - `openGame({ three?: boolean }): Promise<{ page, errors: string[], close(): Promise<void> }>` – startar Chromium, laddar `file://…/index.html`. Med `three: false` avbryts alla anrop till `cdn.jsdelivr.net` (spelets regler fungerar ändå). Med `three: true` serveras `three@0.160.0` ur `tests/node_modules/three` (installera med `npm i --no-save three@0.160.0` i `tests/`). `errors` samlar `pageerror` och `console.error`.
  - `flatWorld(page): Promise<void>` – kör `simQuiet`-läget: `createNewState()`, gör rutorna x,y i 40..72 till `grass` utan byggnader, sätter `state.castle` via `placeBuilding(56, 56, 'castle')`, `paused = true`.
  - `place(page, type, x, y): Promise<void>` – `placeBuilding` och sedan direkt färdig (`finishBuilding`).
  - `days(page, n): Promise<void>` – kör `endDay()` n gånger med `simQuiet = true`.
  - `setRand(page, fn: string)` – ersätter slumpen i spelet (finns efter Uppgift 2, se där).

- [ ] **Step 1: Skriv harness** med funktionerna ovan. Harnessen får inte anropa något som ännu inte finns i gamla koden utom `setRand` (som är ett tomt steg tills Uppgift 2).
- [ ] **Step 2: Skriv mätskript** i `tests/boende.test.cjs` som kör scenariot: `flatWorld`, borg på (56,56), 4 `house` (gå intill borgen), 1 `well`, 1 `church`, `state.bread = 500`, `state.pop = 20`, `days(24)`. Skriv `{ happiness, health, pop }` till `tests/baseline.json` (kör på `main`-koden, alltså före alla ändringar).
- [ ] **Step 3: Kör** `cd tests && npm i --no-save three@0.160.0 && node --test .` Förväntat: scenariot går igenom, `baseline.json` finns, `errors` är tom.
- [ ] **Step 4: Commit** `git add tests .gitignore && git commit -m "Testutrustning och mätvärden före boendeändringen"`

---

### Task 2: Boende i husen, `state.pop` blir härledd

**Files:**
- Modify: `index.html` – `createNewState`, `placeBuilding` (borgen), `finishBuilding`, `getPopCapacity`/`recalcPop`, `loadGame`, nya hjälpare vid `HOME_TYPES`.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Produces (globala funktioner):
  - `const HOME_BASE_HAPPY = { house: 50, townhouse: 62, manor: 74, castle: 60 }`
  - `let boendeRand = Math.random` (all slump i boendereglerna går genom `boendeRand()`; tester sätter den).
  - `listHomes(s = state): { x: number, y: number, b: Building }[]` – färdiga bostadsankare (inte `part`, inte `b.build`).
  - `homeCapOf(b): number` = `popCap × level`.
  - `ensureHome(b): Building` – ger `b.residents = []` och `b.happy = HOME_BASE_HAPPY[b.type]` om de saknas.
  - `newResident(): { hp: number, con: number }` – hp 80, `con` heltal i –8..8 via `boendeRand`.
  - `addResident(s = state, happy?: number): boolean` – lägger invånaren i färdigt hus med plats och högst `b.happy`, `false` om platsen saknas.
  - `removeResident(s = state, home?: Building): boolean` – tar en slumpad invånare ur `home`, annars ur ett slumpat hus med boende.
  - `syncPop(s = state): void` – sätter `s.pop` = summan av boende, `s.happiness` = boendeviktat snitt av `b.happy` (behåller förra värdet om ingen bor kvar), `s.health` = snitt av `hp` (80 om ingen bor kvar), kortar `s.units` till `s.pop`, och sätter `s.defeat = 'deserted'` om `s.castle && s.pop <= 0`.
  - `distributePop(s, n, happy, hp): void` – fördelar n invånare på husen (borgen först, sedan fyllnad), används av borgplacering och sparmigrering.
- Consumes: ingenting från tidigare uppgifter.

- [ ] **Step 1: Skriv tester** (alla använder `flatWorld`):
  - `borgen_ger_sex_boende`: efter `flatWorld` har borgens `residents.length === 6`, alla `hp === 80` före `con`-justering (`hp === 80`), `state.pop === 6`.
  - `pop_ar_summan`: lägg ett färdigt `house`, `addResident` fyra gånger, `state.pop === 6 + 4` förutsatt plats, `syncPop()` ändrar inget.
  - `bygge_under_uppforande_far_ingen`: ett `house` med `b.build` satt tar inte emot `addResident` (returnerar `false` när bara det huset har plats).
  - `ingen_kvar_ger_defeat`: töm alla hus med `removeResident` tills inga finns, `syncPop()`, då `state.defeat === 'deserted'` och `Number.isFinite(state.happiness)` och `Number.isFinite(state.health)`.
  - `gammal_sparfil_migreras`: bygg ett gammalt tillstånd (`pop: 14`, `happiness: 66`, `health: 55`, inga `residents`, två `house` plus borg, ett hus med `b.build`), `JSON.stringify` till `localStorage`, `loadGame()`, då är `state.pop === 14` (högst platserna, dvs. `Math.min(14, kapacitet)`), alla boende har `hp === 55`, alla färdiga hus `b.happy === 66`, byggande hus har `residents` tom eller saknas, `errors` tom.
- [ ] **Step 2: Kör** `node --test tests/` – ska ge FAIL (funktionerna finns inte).
- [ ] **Step 3: Implementera** hjälparna ovan. Anrop: `placeBuilding` borgsgrenen anropar `distributePop(state, state.pop, CONFIG.startResources.happiness, CONFIG.startResources.health)` efter att `state.castle` satts. `finishBuilding` anropar `ensureHome` och `syncPop`. `recalcPop` ersätts av: kapacitetsöverskott flyttas via `removeResident` tills `pop <= cap`. `loadGame` anropar migreringen när något färdigt hus saknar `residents`: `distributePop(state, Math.min(state.pop, cap), state.happiness, state.health)`, och anropar alltid `syncPop`. Ersätt i `loadGame` den gamla raden `state.health == null`-fallbacken med samma värde. Ersätt alla direkta skrivningar `state.pop += n` / `-= 1` (leta med `grep -n "pop -= \|pop += \|\.pop = " index.html`: `buyPerson`, `holdFest`, `updateMigration`, `raidKidnap`, soldatens död i fiendeloopen, `endDay`) med `addResident`/`removeResident` följt av `syncPop(state)`; deras egna regler ändras i senare uppgifter, här bara bytet av lagring.
- [ ] **Step 4: Kör** `node --test tests/` – ska ge PASS, `errors` tom.
- [ ] **Step 5: Commit** `git commit -am "Boende lagras per hus, pop räknas av syncPop"`

---

### Task 3: Glädje per hus

**Files:**
- Modify: `index.html` – `serviceAuraDeltas` (läggs till bredvid, inte raderas), `computeEconomy`, `endDay`.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `listHomes`, `ensureHome`, `syncPop`, `HOME_BASE_HAPPY` (Uppgift 2).
- Produces:
  - `serviceAuraPerHome(s, wf): Map<string, { happy: number, health: number, parts: { label: string, value: number }[] }>` – nyckel `"x,y"` för husets ankare. Samma räckvidd, nivåfaktor, bemanning och utspädning (`SERVICE_CAP`/`ratio`) som `serviceAuraDeltas`, men utan `share`-viktning, och `health` är husets bästa brunn. `parts` har en rad per källtyp med `value = 8 × bidrag` avrundat, etikett svensk typnamn (t.ex. "Kyrka").
  - `computeEconomy` returnerar nya fält `globalHappy: number` (allt som idag läggs i `happyDelta` utom `aura.happy`) och `globalHealth: number` (allt utom `aura.health`), och `happyTarget`/`healthTarget` blir de boendeviktade snitten av husens mål.
  - `homeHappyInfo(s = state): Map<string, { target: number, parts: { label: string, value: number }[] }>` – memoiserad på `s`, `s.turn`, och 250 ms som `computeEconomy`; `target = clamp(5, 100, HOME_BASE_HAPPY[type] + CONFIG.balance.happyScale × (aura.happy + econ.globalHappy))`. `parts` börjar med `{ label: 'Grundglädje', value: bas }` och slutar med globala rader (Skatt, Mat, Kyla, Trängsel, Fest/rån) för de som inte är noll.
  - `endDay` glider varje hus `b.happy` mot sitt mål med `CONFIG.balance.happyRate`, avrundat till en decimal, och anropar `syncPop`.
  - `shiftAllHappy(s: State, delta: number): void` – lägger `delta` på varje färdigt hus `b.happy`, begränsat 5–100, anropar `syncPop`.

- [ ] **Step 1: Skriv tester:**
  - `hus_har_olika_mal`: borg, ett `house` vid (60,56) och ett `house` långt bort (40,40), en `church` intill det första. `homeHappyInfo()` ger högre `target` för det första, och skillnaden är exakt `Math.round(8 × 2.2 × ratio)`-konsistent: `target1 − target2 > 5`.
  - `skatt_slar_lika`: sätt `state.taxRate = 30`, då sjunker båda husens `target` med samma tal jämfört med skatt 10.
  - `grundvarden`: i ett tomt tillstånd utan servicebyggnader, med `state.taxRate = 10`, `state.bread = 100`: `parts[0]` är `{ label: 'Grundglädje', value: 50 }` för `house`, 62 för `townhouse`, 74 för `manor`.
  - `hus_glider`: efter `days(1)` har ett hus med `b.happy = 20` och `target = 70` värdet `25` (±0,1).
  - `snitt_visas`: `state.happiness` är det boendeviktade snittet av husens `b.happy` efter `syncPop`.
  - `tomt_hus_ger_inte_nan`: ett färdigt hus utan boende: `homeHappyInfo` ger ändliga tal och `syncPop` ger ändligt `state.happiness`.
  - `fest_och_ran`: `shiftAllHappy(state, -10)` sänker varje hus 10, men aldrig under 5.
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera.** `computeEconomy` bryts upp så att den globala delen (skatt, årstid, mat, öl, kyla, sjukstuga, trängsel) summeras utan `serviceAuraDeltas`. Behåll `serviceAuraDeltas` om något annat anropar den (kolla med grep), annars ta bort den. Ersätt `state.happiness = …` i `endDay`, `holdFest`, `raidSteal` (–3) och `raidKidnap` (–10) med `shiftAllHappy`. `holdFest` använder `+8`.
- [ ] **Step 4: Kör** – PASS.
- [ ] **Step 5: Commit** `git commit -am "Glädje räknas per hus"`

---

### Task 4: Hälsa per invånare och dödsrisk

**Files:**
- Modify: `index.html` – `computeEconomy` (hälsodelen), `endDay`.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `serviceAuraPerHome(...).health`, `globalHealth`, `newResident`, `boendeRand`.
- Produces:
  - `deathRisk(hp: number): number` – formeln i Global Constraints.
  - `residentHealthTarget(home: Building, r: {hp, con}, s?: State): number` – `clamp(0,100, clamp(0,100, healthBase + healthScale × (econ.globalHealth + brunn)) + r.con)`.
  - `endDay` flyttar varje invånares `hp` mot sitt mål med `CONFIG.balance.healthRate`, slår sedan `boendeRand() < deathRisk(hp)` för varje invånare och tar bort dem som dör (toast "En invånare dog" om `!simQuiet`), anropar `syncPop`. Regeln "flyttade av hunger" och hälsotröskeln i `endDay` tas bort. `state.health` är snittet.

- [ ] **Step 1: Skriv tester:**
  - `dodsrisk_formel`: `deathRisk(35) === 0`, `deathRisk(60) === 0`, `deathRisk(0) === 0.06`, `Math.abs(deathRisk(17.5) - 0.015) < 1e-9`.
  - `frisk_dor_inte`: `boendeRand = () => 0` (värsta slumpen), alla invånare `hp = 70`, brödet rikligt, `days(3)`: `state.pop` oförändrad.
  - `sjuk_riskerar`: `boendeRand = () => 0`, alla `hp = 10` och inget bröd, `days(1)`: `state.pop` har minskat.
  - `hog_slump_skonar`: `boendeRand = () => 0.99`, alla `hp = 5`: `days(1)` dödar ingen.
  - `con_ger_spridning`: efter `days(10)` med olika `con` har invånarna i samma hus olika `hp`.
  - `brunn_hjalper_lokalt`: ett hus med `well` intill och ett utan: efter `days(20)` har det första högre snitt-`hp`.
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera** enligt signaturerna. Kontrollera med `grep -n "health" index.html` att `state.health`-läsare (`computeEconomy` rad `hpNow`, HUD) fortfarande får ett tal.
- [ ] **Step 4: Kör** – PASS.
- [ ] **Step 5: Commit** `git commit -am "Hälsa per invånare och dödsrisk"`

---

### Task 5: Utflyttning per hus, inflyttning, soldater

**Files:**
- Modify: `index.html` – `migrationSeconds`, `migrationText`, `updateMigration`, `endDay`, `buyPerson`, `holdFest`, `raidKidnap`, soldatens död.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `addResident`, `removeResident`, `syncPop`, `boendeRand`.
- Produces:
  - `leaveOdds(happy: number): number` – formeln i Global Constraints.
  - `endDay` slår för varje invånare i varje hus med `b.happy < 40`: `boendeRand() < leaveOdds(b.happy)` tar bort invånaren (toast "En missnöjd invånare flyttade ut" om `!simQuiet`).
  - `migrationSeconds(): number` returnerar nu bara inflyttning (positivt tal eller 0). Den negativa grenen försvinner. `updateMigration` flyttar in med `addResident`. `migrationText` har texten: "Ingen flyttar in. Över 60 % glädje i snitt flyttar folk in. Hus under 40 % tappar invånare." för snitt under 60.

- [ ] **Step 1: Skriv tester:**
  - `utflyttning_odds`: `leaveOdds(40) === 0`, `leaveOdds(60) === 0`, `leaveOdds(0) === 0.2`, `Math.abs(leaveOdds(20) - 0.05) < 1e-9`, `leaveOdds(39) < 0.001`.
  - `bara_det_olyckliga_huset_tappar`: två hus med varsin fullt belagd; `b.happy = 20` i det ena och `80` i det andra, `boendeRand = () => 0`; `days(1)`: det olyckliga huset har färre boende, det glada lika många. Snittet är över 40 men utflytten sker ändå.
  - `hus_pa_39_tappar_nastan_ingen`: `boendeRand = () => 0.01`, alla boende i hus med `b.happy = 39`: ingen flyttar (`leaveOdds(39) < 0.001 < 0.01`).
  - `soldater_kortas`: `state.units` har 5 soldater (`addUnit('sword')`), invånarna minskas till 3: `state.units.length === 3`.
  - `sista_flyttar_ger_defeat`: bara ett hus med en invånare på `b.happy = 5`, `boendeRand = () => 0`: efter `days(1)` är `state.defeat === 'deserted'`.
  - `inflyttning_till_gladaste_huset`: två hus med plats, glädje 55 och 80, `addResident` hamnar i det andra.
  - `nybyggare_och_fest`: `buyPerson()` och `holdFest` lägger folk via `addResident` så att `state.pop` och summan av boende stämmer.
  - `kidnappning_och_stupad_soldat`: `raidKidnap` och en stupad soldat minskar summan av boende med 1 och `state.pop` är samma tal.
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera.**
- [ ] **Step 4: Kör** – PASS.
- [ ] **Step 5: Commit** `git commit -am "Utflyttning per hus med kvadratiska odds"`

---

### Task 6: Rivning och uppgradering

**Files:**
- Modify: `index.html` – `removeBuildingAt`, `upgradeBuilding`, `getPopCapacity`.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `addResident`, `syncPop`, `ensureHome`.
- Produces: `removeBuildingAt` flyttar de boende i den rivna bostaden till andra hus med plats via `addResident` (glädjen och `hp` följer med invånaren: ny post, samma `hp`), de som inte får plats flyttar ut, och anropar `syncPop`.

- [ ] **Step 1: Skriv tester:**
  - `rivning_flyttar_folk`: hus A med 4 boende, hus B med plats för 4: riv A, `state.pop` oförändrad, B har 4 boende, A:s tile saknar byggnad.
  - `rivning_utan_plats`: hus A med 4 boende, inga andra hus med plats: riv A, `state.pop` minskar med 4, summan av boende stämmer.
  - `uppgradering_ger_plats`: höj nivå på ett hus: `homeCapOf` växer och `addResident` lyckas för fler.
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera** (spara boende innan tiles töms).
- [ ] **Step 4: Kör** – PASS.
- [ ] **Step 5: Commit** `git commit -am "Rivning flyttar boende"`

---

### Task 7: Glädjevy, panel och husruta

**Files:**
- Modify: `index.html` – HUD-knappen för Glädje (rad med `data-inspect="pop"` runt `hudIconHappy`, ändras till `data-inspect="happy"`), `openHudSheet`, ny panel `#happyPanel` i HTML och CSS (samma stil som `.place-panel`), `openTileSheet`.
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `homeHappyInfo`, `listHomes` (tidigare uppgifter). `happyColor` definieras här och används sedan av Uppgift 8.
- Produces:
  - `let happyView = false` (global).
  - `setHappyView(on: boolean): void` – sätter `happyView`, visar eller döljer `#happyPanel`, stänger ev. öppna lådor och ark.
  - `happyColor(h: number): string` – `'#rrggbb'`, 0 → `#7f1d1d`, 100 → `#14532d`, interpolerat i HSL, klämd till 0–100. Hör hit (används av både panelen och 3D).
  - `homeSheetHtml(x: number, y: number): string` – HTML med: rubrik "Glädje 63 %", rad "Mål 66 %", lista av `parts` med klass `pos`/`neg` och tecken (t.ex. "+9 Kyrka", "–6 Trängsel"), samt "Boende 8/10 · Hälsa snitt 71 · lägst 44". Visas i `openTileSheet` för färdiga bostäder.
  - Panelen visar: snittglädje, antal invånare under 40, en färgrad med skala 0–100, och en knapp Stäng. Klick på Glädje-rutan igen stänger.
  - Hälsa- och Folk-rutan öppnar fortfarande invånarrutan, som nu visar hälsosnitt, antal sjuka (hp < 35) och antal missnöjda (i hus under 40).

- [ ] **Step 1: Skriv tester:**
  - `farg_ändpunkter`: `happyColor(0) === '#7f1d1d'`, `happyColor(100) === '#14532d'`, `happyColor(-5) === happyColor(0)`, `happyColor(50)` är en giltig hexfärg.
  - `glädjerutan_togglar_vy`: klick på `[data-inspect="happy"]` ger `happyView === true` och `#happyPanel` synlig, andra klicket ger `false`.
  - `husruta_visar_orsaker`: `openTileSheet` på ett hus med kyrka intill innehåller texten "Grundglädje", "Kyrka" och en `pos`-rad.
  - `husruta_utan_boende`: ett tomt hus ger inga `NaN` eller `undefined` i `homeSheetHtml`.
  - `glädjevy_utan_bostäder`: `happyView = true` direkt efter `flatWorld` utan hus, panelen visar ett snitt och inga fel (`errors` tom).
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera.** Kopiera panelens CSS-mönster från `.place-panel`. Texter på svenska med `–`.
- [ ] **Step 4: Kör** – PASS.
- [ ] **Step 5: Commit** `git commit -am "Glädjevy, panel och husruta"`

---

### Task 8: Glädjekartan i 3D

**Files:**
- Modify: `index.html` – `syncMarks` i modulskriptet.
- Test: `tests/boende.test.cjs` (med `openGame({ three: true })`)

**Interfaces:**
- Consumes: `happyView`, `listHomes`, `happyColor`, `footprint`.
- Produces: när `happyView` är sant lägger `syncMarks` en platta (`mark(x, y, happyColor(b.happy), 0.02)`) på varje ruta i varje färdig bostads fotavtryck. Plattornas kapacitet (`64 × 64 × 2`) räcker. Eventuellt höjs materialets opacitet från `0.45` till `0.8` i `marks`-materialet enbart om färgerna annars blir svåra att skilja (avgör med skärmbild).

- [ ] **Step 1: Skriv test** `kartan_ritas`: med `three: true`, `flatWorld`, två hus med `b.happy = 10` och `90`, `happyView = true`, `View3D.render(0.016)`, sedan läs `marks.count` via ett tillfälligt `window.__marksCount` som modulen sätter efter `marks.count = n` (ta bort raden i steg 5 om den inte behövs), förvänta `marks.count >= antal bostadsrutor`.
- [ ] **Step 2: Kör** – FAIL.
- [ ] **Step 3: Implementera.**
- [ ] **Step 4: Kör** – PASS. Ta en skärmbild (`deviceScaleFactor: 1`) med två hus (rött och grönt) och kontrollera visuellt att färgerna syns mot marken. Justera opaciteten vid behov.
- [ ] **Step 5: Commit** `git commit -am "Glädjekarta i 3D"`

---

### Task 9: Balanskontroll mot gamla värden och avslut

**Files:**
- Modify: `index.html` (endast `CONFIG.balance`-tal vid behov)
- Test: `tests/boende.test.cjs`

**Interfaces:**
- Consumes: `tests/baseline.json` (Uppgift 1), allt tidigare.

- [ ] **Step 1: Skriv test** `balans_nara_gamla`: samma scenario som i Uppgift 1 (4 hus, brunn, kyrka, bröd 500, `pop = 20` via `distributePop`, `days(24)`). Förvänta `Math.abs(state.happiness − baseline.happiness) <= 12` och `Math.abs(state.health − baseline.health) <= 12`.
- [ ] **Step 2: Kör.** Om det fallerar: justera enbart `CONFIG.balance`-talen i små steg tills det håller, och skriv i commit-meddelandet vilka.
- [ ] **Step 3: Rökprov i helhet.** Kör `node --test tests/` i sin helhet, och starta en lång simulering: `flatWorld`, 12 hus, kyrka, brunn, bröd 2000, `days(200)`. Förvänta: `errors` tom, inga `NaN` i `state`, minst 1 invånare kvar eller `defeat` satt.
- [ ] **Step 4: Uppdatera designfilen** så att `Status:` högst upp säger "Byggd".
- [ ] **Step 5: Commit och push** `git commit -am "Balanskontroll och slutgiltig verifiering"` och `git push origin HEAD:claude/wizardly-maxwell-gnmfcx`.

---

## Självgranskning

- **Spec-täckning:** mål 1 (resursraden) gjort före planen. Mål 2 → Uppgift 3. Mål 3 → Uppgift 7 och 8. Mål 4 → Uppgift 7. Mål 5 → Uppgift 5. Mål 6 → Uppgift 4. Sparfilsmigrering → Uppgift 2. Rivning → Uppgift 6. Balans → Uppgift 9. Floder ingår inte.
- **Typkonsistens:** `listHomes`, `ensureHome`, `addResident`, `removeResident`, `syncPop`, `distributePop`, `homeHappyInfo`, `serviceAuraPerHome`, `happyColor`, `happyView`, `boendeRand`, `deathRisk`, `leaveOdds` används med samma namn i alla uppgifter.
- **Proportion:** planen bygger på signaturer och testnamn, inte på kropparna.
