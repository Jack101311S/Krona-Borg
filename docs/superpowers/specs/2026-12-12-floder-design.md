# Större och mer sammanhängande floder – design

Status: godkänd av användaren 2026-12-12. Genomförandet väntar tills ändringen av lönesystem och byggnadspriser i `index.html` är klar. Börja inte före det.

## Syfte
Floderna ska vara längre, bredare och sammanhängande, som riktiga floder: många bäckar som möts till några stora floder som slingrar mot havet.

## Mål
- Längre floder som alltid når havet (inga som tar slut mitt i landet).
- Bäckar som flyter ihop och blir bredare nedströms.
- Bredd 1–5 rutor, bredast vid mynningen.
- Man kan alltid bygga bro över floder, men inte alltid över sjöar.

## Inte mål
- Ingen ändring av sjögenerering, byggregler, brokostnad eller kartstorlek (112).
- Mitten (radie 7 från centrum) hålls fri från vatten som i dag.

## Nuläge
`carveRivers` (index.html, ca rad 1578) låter varje ruta välja lägsta grannen. Det ger korta, hackiga enrutiga spår, 2–3 huvudfloder och 2–5 bifloder. Bro-regeln `isDeep` (ca rad 3333) gör vatten grunt bara om det ligger högst två rutor från land, vilket klarar floder upp till 4 rutor men inte 5.

## Tillvägagångssätt (valt: flödesackumulering)
Alternativ som övervägdes: (1) förbättra dagens grannval med höjdutjämning, som ger längre men stela floder; (3) handritade slingor, som ger sämre följsamhet mot terrängen. Valt: (2) hydrologi med flödesackumulering, eftersom det ger naturliga sammanflöden och slingor och bara ersätter en funktion.

## Design
1. **Flodnät (ersätter `carveRivers`).** Fyll gropar i höjdkartan så att allt vatten har väg ut mot havet. Ge varje ruta en rinnriktning (lägsta grannen, med lite brus för slingor). Räkna hur många rutor som rinner ihop i varje ruta (flöde). Rutor över en flödeströsk blir flod. Källor ligger högt uppe i landet.
2. **Bredd efter flöde.** 1 ruta för bäckar, sedan 2, 3, 4 och högst 5 vid de största mynningarna. Bredden växer stegvis nedströms och minskar aldrig mot havet.
3. **Flodflagga.** Varje vattenruta som skapas av floder får `river = true`. Sjöar och hav får den inte.
4. **Bro-regel.** I `isDeep` räknas en ruta med `river` alltid som grund, så bro kan byggas över hela floden. Sjöar och hav följer dagens regel.

## Byggarens val (justera vid behov)
- Cirka 3–4 stora floder plus några bifloder.
- Bredast vid mynningen, men bara där flödet är stort.
- Mitten fri som i dag.

## Verifiering
Generera ett tiotal seeds och kontrollera att alla floder når havet, att ingen är bredare än 5, att mitten är fri och att varje flodruta går att bygga bro över.
