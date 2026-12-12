# Boende med egen glädje och hälsa – design

Spel: *Krona & Borg* (`index.html`). Datum: 2026-12-12. Status: inlagd i `index.html` 2026-12-12.

## Syfte

Idag är glädje och hälsa två globala tal och invånarna ett räknat tal (`state.pop`) utan hem. Kyrkor och brunnar räknas ut per hus men slås ihop till ett medelvärde, och utflyttning och död drabbar "någon" slumpmässigt. Spelaren kan alltså inte se *var* i byn det är dåligt, och bygget av kyrkor och brunnar känns inte i kartan.

Målet är att varje hus har sin egen glädje (som spelaren ser på en karta), att varje invånare har egen hälsa, och att det är de olyckliga och sjuka som drabbas.

## Mål

1. **Resursraden** högst upp går guld, trä, sten, vete, bröd, fisk, äpplen, kött, öl, järn, träkol, verktyg, vapen, rustning. *(Klart och pushat.)*
2. **Glädje per hus.** Varje hustyp har en grundglädje. Närhet till kyrka, domkyrka, värdshus, torg, bageri, herrgård och park höjer den. Skatt, mat, kyla och trängsel drar lika mycket av alla hus.
3. **Glädjevy.** Klick på Glädje i övre/nedre raden öppnar en vy där varje bostad är färgad från mörkrött (lite glädje) till mörkgrönt (mycket). Ett litet panel visar snitt, förklaring av färgerna och hur många som är missnöjda.
4. **Husruta.** Klick på ett hus visar husets glädje, vad som just nu höjer och sänker den (med tecken och tal), samt boende och deras hälsa.
5. **Utflyttning.** Ingen flyttar automatiskt. Under 40 % glädje *börjar* invånarna i huset flytta ut. Oddsen per boende och dag växer kvadratiskt ju lägre glädjen är, så varje hus har sin egen takt.
6. **Hälsa per invånare.** Snittet visas i menyn. Frisk invånare dör inte. Låg hälsa ger bara ökad *risk* per dag, ingen tröskel där någon dör direkt.


## Icke-mål

- Inga namn eller id på invånare, ingen individuell livshistoria.
- Byinvånarna (figurerna som bär varor) ändras inte och bor inte i sina hus.
- Inga nya byggnader. Ingen ny omvägning av ekonomin, bara glädje och hälsa.
- **Floder och åar rörs inte i detta bygge.** Idén att göra dem mer sammanhängande (kartgenereringen `carveRivers`) är parkerad till senare.
- Ingen omtrimning av hela balansen. Snittglädjen i ett typiskt rike ska landa nära dagens.

## Anti-mål

- Spelet får inte bli omöjligt: ett litet välskött rike ska fortfarande kunna ha över 60 % i snitt och få inflyttning.
- Ingen prestandaförsämring: ingen beräkning per hus får ske varje bildruta.
- Gamla sparfiler får inte tappa folk eller kasta fel.

## Beslutade av dig

- Invånarna lagras per hus (alternativ C): varje hus har en lista över sina boende. Glädje räknas per hus. Hälsa är individuell. `state.pop` blir summan av listorna.
- Utflyttning börjar under 40, med kvadratiskt växande odds, och sker i olika takt per hus.
- Död är risk, inte tröskel.
- Skatten sänker lika för alla. Kyrka, brunn m.fl. är lokala.
- Glädjekartan går mörkrött till mörkgrönt.

## Approaches

| | Hur | Fördel | Nackdel |
|---|---|---|---|
| A | Varje invånare är en post med id och hem | Mest frihet | Allt som ändrar `pop` (ca tio ställen) och byinvånarna skrivs om |
| B | Bara per hus: antal, glädje, snitthälsa | Enklast | Ingen individuell hälsa, frisk kan inte skyddas |
| **C** | **Hus har lista över boende, bara hälsa är individuell** | **Ger det som beskrivits, litet ingrepp** | **Glädje delas av alla i huset** |

Valt: **C**.

## Mina val (kontrollera dessa)

Alla tal ligger som rattar i `CONFIG.balance` så att de går att ändra.

- **Grundglädje (bestämd av dig):** hus 50, radhus 62, herrgård 74. Borgen står kvar på 60 (min gissning, du nämnde den inte). Dagens globala bas är 54.
- **Målet per hus:** `grund + 8 × (summan av lokala bidrag + globala bidrag)`, begränsat 5–100. Samma formel och samma 8 som idag, men lokala bidrag kommer från just det husets närhet i stället för ett medelvärde. Husets värde glider mot målet med samma takt som idag (0,1 per dag).
- **Globala bidrag** (lika för alla hus): skatt, mat, kyla, hälsa under 40 (trängselstraffet `crowd` är borttaget). Rånarstöld och kidnappning, samt fest, ändrar alla husens värden direkt, som idag.
- **Lokala bidrag:** kyrka, domkyrka, värdshus, torg, bageri, herrgård, park, med dagens räckvidd, nivåfaktor och bemanning. Utspädningen (`SERVICE_CAP`) är borttagen: varje hus inom räckvidd får hela bonusen, bara den starkaste byggnaden per typ räknas. Räknas per hus på samma sätt som dagens `serviceAuraDeltas`, men utan att summeras till ett snitt.
- **Utflyttning (kvadratisk, bestämd av dig):** per boende och dag är oddsen `0` vid husglädje ≥ 40, annars `0,2 × ((40 − glädje) / 40)²`. Vid 30 ca 1,3 %, vid 20 ca 5 %, vid 10 ca 11 %, vid 0 20 % per boende och dag. Varje boende slår för sig, så ett hus med fler boende tappar fler. Slaget görs en gång per dag (ingen timer per hus). Soldater trimmas som idag om fler soldater än folk återstår. Maxvärdet 0,2 är min gissning och ligger som ratt.
- **Inflyttning:** som idag. Snittet (viktat efter antal boende) ≥ 60, mat finns, plats finns. Den nye flyttar in i huset med ledig plats och högst glädje. Ny invånare börjar på hälsa 80.
- **Hälsa per invånare:** målet är dagens formel (bas 52 + 8 × summan), plus brunn från just det husets bästa brunn (som idag, men per hus) och en personlig konstitution fast per invånare mellan –8 och +8 (så att boende i samma hus inte har exakt samma hälsa). Sjukstugan är global (kapacitetsandel) och växer jämnt med antalet. Sjukdomen är lika stor oavsett folkmängd.
- **Dödsrisk:** per invånare och dag, `0` vid hälsa ≥ 35, annars `0,06 × ((35 − hälsa) / 35)²`. Vid hälsa 0 ca 6 % per dag (ca 40 % per årstid), vid 17 ca 1,5 % per dag. Dagens regel "flyttade av hunger" tas bort.
- **Rivning av hus:** de boende flyttar till andra hus med plats, annars flyttar de ut.
- **Kidnappning och stupad soldat:** en slumpmässig invånare tas bort.
- **Köpt nybyggare:** flyttar in i borgen (eller första hus med plats).
- **Sparfiler:** samma nyckel. Vid inläsning av gammal fil fördelas `pop` över husen, hälsan sätts till sparad hälsa och husens glädje till sparad glädje.
- **Färgskala:** mörkrött `#7f1d1d` till mörkgrönt `#14532d` över 0–100, interpolerad i HSL så att mitten inte blir lerig. Platta under husets fotavtryck (tre.js), i glädjevyn. Övriga byggnader oförändrade.
- **Menyn:** Glädje-rutan öppnar glädjevyn. Hälsa-rutan och Folk-rutan öppnar fortfarande invånarrutan, med snittet, antal missnöjda och sjuka.

## Rör vid

`CONFIG.balance`, `createNewState`, `serviceAuraDeltas`, `computeEconomy` (mål per hus och per invånare), `endDay`, `updateMigration`, `buyPerson`, `raidKidnap`, soldatdöd, `removeBuildingAt`, `getPopCapacity`/`recalcPop`, laddning av sparfil, HUD-rutorna, husrutan, nytt lager i tre.js för färgplattor.

## Överlåtet åt byggaren

Exakt utseende på glädjepanelen och husrutan. Var cachen för husens mål läggs (en gång per dag och vid byggändring, inte per bildruta). Små tal i balansen om första provkörning visar att snittglädjen hamnar långt från dagens.

## Utfall av provkörning

Trängselstraffet `crowd` och sjukdomen `disease` är borttagna helt (vintern drar fortfarande hälsa), annars gick 100-200 invånare inte att göra glada eller friska även med många tjänster. Siffrorna nedan är från ett mellansteg, före att sjukdomen togs bort. Alla provkörningar har skatt 10 % (neutral). Provkörning med 150 invånare i 37 radhus: utan tjänster ca 53 % glädje och 48 hälsa, ingen flyttar ut. Med 4 kyrkor, 2 värdshus, 2 torg, domkyrka, park, 2 brunnar och 4 sjukstugor ca 68-72 % glädje och 71 hälsa, och byn växte till 191. Med de gamla talen låg samma välbyggda by på 44 % glädje och 54 hälsa.

## Kontroll

Provkör med `simQuiet` över många dagar: (1) snittet landar nära dagens, (2) hus under 40 tappar folk i olika takt, och ett hus på 39 nästan ingen, (3) ingen dör med hälsa över 35, (4) gammal sparfil laddas, (5) inga fel i konsolen, (6) glädjevyn byter färg när kyrka byggs.
