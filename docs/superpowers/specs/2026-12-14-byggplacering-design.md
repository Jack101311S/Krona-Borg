# Tydligare byggplacering – design

Status: godkänd 2026-12-14. Gäller punkterna under "Gränssnitt och byggplacering" i `TODO.md`, utom borgens utseende.

## Syfte
Spelaren ska se var man får bygga, varför en ruta inte går, och om en byggnad kan stå där markören är, utan att behöva klicka och få en toast. Det ska gå att läsa av med en blick.

## Mål
- Zon: med en byggnad vald syns var det är för långt från väg eller borg.
- Spöket: byggnadens egen modell blir grön (går att bygga) eller röd (går inte). Alla färger i modellen byts.
- Orsak: vid rött visas en kort rad med skälet.
- Väderkvarnen visar sin effekt (grannrutorna) när den är vald eller placeras.

## Inte mål
- Borgen pampigare och "nytt sätt att rita fler byggnader" (egna punkter i `TODO.md`).
- Ändrade byggregler. `canBuildOn` och `BUILD_RANGE` (12 rutor, fyra riktningar) lämnas som de är.

## Nuläge
- `tooFarFromRoad` och `canBuildOn` avgör om man får bygga. Skälet visas bara som toast vid klick.
- `syncGhost` klonar modellens material med 60 % opacitet i originalfärger. Giltighet syns bara på ramen i `syncMarks`.
- `getActiveTowerRangeInfo` ger räckvidd för torn och glädjebyggnader. Väderkvarnen har ingen `auraRange`: bonusen är +3 vete för åkrar på intilliggande rutor.

## Approaches
1. **Utöka det som finns (vald).** Zonen och kvarnens grannrutor ritas med `marks`-instanserna, spöket färgas om i `syncGhost`, skälet kommer från samma kontroller som `canBuildOn` men som text. Minst ny kod, samma stil som övrig overlay.
2. Egna overlay-lager och egen valideringsmodul. Renare men större omskrivning av kod som fungerar.
3. Bara färga spöket och hoppa över zonen. Billigast, men löser inte "var kan jag bygga".

## Design
1. **Zon.** När en byggtyp är vald (inte väg, bro, borg) tonas rutor som `tooFarFromRoad` räknar som för långt bort. Räkningen görs en gång per ändring av vägar eller borg, inte per bildruta. Zonens kant får en tunn linje. Upptagna och blockerade rutor ritas inte om.
2. **Spöket.** `syncGhost` byter alla material till en enda färg: grön om `canBuildOn` och `canAfford` båda är sanna, annars röd. Färg och opacitet delas mellan spöken som i dag (`ghostMats`). Signaturen för spöket får giltighet med, så att färgen byts utan att modellen byggs om i onödan.
3. **Orsak.** En ren funktion `buildBlockReason(def, tile)` returnerar texten eller null, i samma ordning som kontrollerna i `canBuildOn`: för långt från väg, vatten eller berg, upptagen ruta, fiende, kräver skog, kräver berg intill, kräver vatten, för lite resurser. Texten visas vid markören när spöket är rött. Toasten vid klick använder samma funktion så att texterna inte glider isär.
4. **Väderkvarn.** `getActiveTowerRangeInfo` får ett fall för `mill`: rutorna intill fotavtrycket markeras, och åkrar bland dem får starkare ton. Gäller både vid placering och när en byggd kvarn är vald.

## Constraints
- Allt i `index.html`, ingen ny beroende. Inga hårdkodade värden: `BUILD_RANGE` och kvarnbonusens avstånd läses från samma ställe som reglerna.
- Prestanda: `marks` har plats för 64×64×2 instanser. Zonen får inte fylla hela kartan (112×112) varje bildruta. Rita bara det som syns eller begränsa till rutor nära väg/borg-kanten.

## Verifiering
- Testskript i `tests/` i samma stil som `building-scale-check.js`: laddar spelet i Chromium, kontrollerar att `buildBlockReason` stämmer med `canBuildOn` för varje byggtyp och att spöket blir grönt/rött.
- Skärmdumpar: byggnad vald vid kanten av zonen, rött spöke med orsak, grönt spöke, väderkvarn med markerade grannrutor.

## Kvar åt byggaren
- Exakt färgton och opacitet för zon, grön och röd (välj utifrån skärmdumparna).
- Var orsaksraden placeras så att den inte täcker modellen.
