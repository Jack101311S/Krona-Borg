# Byggnadsskala och tomtmark – genomförandeplan

> För den som genomför: följ stegen i ordning, checkrutorna markerar läget.

**Mål:** Varje byggnad får målhöjd och kroppsbredd efter sin roll, och en helrutig markplatta som täcker hela footprinten.

**Arkitektur:** En tabell `BUILD_LOOK` per byggnadstyp ersätter `fitToTile`. Modellernas egna stora markplattor tas bort. En generell platta (färg + några stenar) ritas i `buildingTemplate`, förskalad med 1/skalan så att den efter gruppens skalning blir exakt lika stor som rutorna, och slås ihop med modellens form (ett ritanrop per hus som förut). Åkrar, äppelgård, fårhage och park behåller sin egen mark men får exakt rutstorlek.

**Spec:** `docs/superpowers/specs/2026-12-14-byggnadsskala-design.md`

## Globala krav

- Footprints ändras inte (sparfiler).
- Vägar, murar och borgen oförändrade.
- Inga nya ritanrop per byggnad.
- Svensk text i kommentarer, samma stil som övrig kod.

## Review Focus

- 2×1-, 2×2- och 2×3-byggnader vridna ett kvarts varv: plattan ska fortfarande täcka hela footprinten.
- Byggnad under uppbyggnad (`rise` < 1): plattan får inte försvinna eller bli tjock.
- Nivåtillväxt (`levelMulOf`): plattan följer med och går inte utanför rutorna märkbart.
- Smala byggnader (brunn, torn): kroppen förstoras inte, bara plattan fyller.

---

### Task 1: Mätverktyg som kontrollerar skala och tomt

**Files:** Create `tests/building-scale-check.js`

- [x] Skriv testet: laddar `index.html` i Chromium (webbläsare via Playwright, `THREE_DIR` valfritt för lokal three), startar ett rike, bygger varje byggnadstyp med `makeBuilding` och mäter. Tillåt `BUILD_LOOK` att saknas (då FAIL).
  - För varje typ utom väg, mur och borg: kroppens bredd ≤ footprint, mätt utan markplattan.
  - Plattans yta täcker `w × d` rutor (±0,01).
  - Höjden ligger inom 8 % av `BUILD_LOOK[type].h`.
- [x] Kör det, bekräfta att det fallerar på nuvarande kod.
- [x] Commit.

### Task 2: Tabell, skala och markplatta

**Files:** Modify `index.html` (modellerna, `buildingTemplate`, `fitToTile`)

**Interfaces:**
- Produces: `BUILD_LOOK: { [type]: { h?: number, fill?: number, pad?: string, ownGround?: true } }`
- Produces: `fitToTile(type, geometry)` returnerar `{ xz, y }` från tabellen (samma form som förut).
- Produces: `groundPad(type, kxz, ky): THREE.BufferGeometry` (baked, i modellens koordinater förskalad med `1/kxz`, `1/ky`).

- [x] Ta bort modellernas stora markplattor (listan i spec: townhouse, manor, bakery, lumber, lodge, quarry, charcoal, ironmine, smithy, tavern, market, brewery, church, infirmary, harbor, warehouse, granary, barracks, treasury, fishery, well, smokehouse, saltcellar, bigwarehouse, biggranary, cathedral). Färgen flyttas till `BUILD_LOOK[type].pad`.
- [x] `farm`, `orchard`, `pasture`, `park`: ändra markplattan till exakt rutstorlek (1 / 2×1 / 2×2 / 1) och markera `ownGround`.
- [x] Skriv `BUILD_LOOK` med målhöjd (rutenheter) och fill per nivå: låg 0,84, medel 0,88, stor 0,92, landmärke 0,94, liten naturlig.
- [x] `fitToTile`: horisontell skala från `fill` (som förut, tak `FIT_MAX`), höjdskala från `h` (kvot höjd/naturlig, begränsad till 0,7–2,2 gånger `xz`).
- [x] `buildingTemplate`: efter `fit`, bygg `groundPad` och slå ihop med `still`.
- [x] Kör Task 1-testet till PASS, commit.

### Task 3: Titta och justera

- [x] Rendera katalog före och efter, jämför, justera höjder och färger i tabellen så att hierarkin syns.
- [x] Kontrollera vriden 2×1, byggnad under uppbyggnad och snö. Provat i spelet 2026-12-14, inga fel i konsolen:
  - Kyrka (2×1) i alla fyra vridningar och korsvirkeshus i tre: marken täcker hela footprinten.
  - Kyrka och stuga under uppbyggnad (byggställning): marken syns och följer med.
  - Vinter: taken blir vita, markplattorna blir bara något blekare (samma beteende som de gamla plattorna).
  - Inte provat: katedral (2×3) och herrgård vridna, samt korsvirkeshus i fjärde vridningen (placeringarna föll utanför gräsblocket i testet).
- [x] Uppdatera specens tabell med de slutliga värdena. Commit och push.
