# Huvudflod från kust till kust – design

Status: genomförd 2026-12-14. Ersätter flodnätet i `2026-12-12-floder-design.md`. Se `tests/rivers-check.js`.

## Syfte
Floderna ska se ut som en Themsen: en stor flod som slingrar sig över ön från kust till kust, med mindre floder som mynnar i den. Inga lösa kortfloder som tar slut inne på land. Inget land får ligga instängt bakom djupt hav.

## Design
1. **Huvudflod.** Två kustpunkter på ungefär motsatta sidor väljs (paret som ligger längst isär av några försök). Billigaste vägen mellan dem (Dijkstra, 8 riktningar) följer låg mark och brus och går gärna nära mitten men aldrig närmare än 10 rutor. Vägen hålls borta från stranden. Bredden växer från 2 rutor vid ena änden till 5 vid mynningen och minskar aldrig.
2. **Bifloder.** Höjdkartan fylls med huvudfloden som enda utlopp, så all mark lutar mot den. Kusten är en svag ås så att vattnet inte rinner längs stranden. Flöde räknas upp (8 riktningar) och rutor över en tröskel blir bifloder, bredd 1–3. Bifloder som inte når huvudfloden eller en sjö, och stumpar kortare än 10 rutor, tas bort.
3. **Landmassor (`joinLandmasses`).** Land räknas som nåbart från mitten över land, grunt vatten (högst två rutor från land) och floder. Land som ligger bakom djupt hav binds ihop med en landtunga (högst 14 rutor), annars sänks det. Körs före och efter floderna.

## Oförändrat
Flodflaggan `t.river`, bro-regeln i `isDeep`, mitten (radie 7) fri från vatten, kartstorlek 112.

## Verifiering
`node tests/rivers-check.js 60` kontrollerar för 60 seeds: alla floder når hav eller sjö, ingen bredare än 5, mitten fri, varje flodruta går att bygga bro över, ingen landruta ligger bakom djupt hav, och någon flod rör havet på två ställen minst 40 rutor isär.
