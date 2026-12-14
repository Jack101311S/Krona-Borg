# Byggnadsskala och tomtmark – design

Spel: *Krona & Borg* (`index.html`). Datum: 2026-12-14. Status: förslag, inväntar godkännande. Ingen kod ändrad.

## Syfte

Förra rundan (`2c7c950`, "Anpassa byggnadernas storlek till rutan") förstorade varje modell tills den fyllde cirka 94 % av sin ruta (`fitToTile`, `FIT_FILL`, `FIT_MAX`). Det saknade ett mål och gav två problem:

1. Alla byggnader blir lika stora i förhållande till sin ruta. Storleken säger inget om vad byggnaden är, och siluetten visar inte vem som är viktig.
2. Mellan grannbyggnader syns gräsplättar, vilket förstör stadskänslan. Spelaren bygger fritt och ska få fortsätta göra det, så lösningen måste ligga i byggnaden själv.

Målet är att en by eller stad ska läsas som en by eller stad oavsett hur spelaren placerar husen.

## Mål

1. **Rätt skala per roll.** Varje byggnad får en egen målstorlek utifrån vad den är, mätt relativt de andra byggnaderna, inte relativt sin ruta.
2. **Tydlig hierarki i siluetten.** Stugor låga, medelstora verksamhetsbyggnader tydligt högre, herrgård och lager stora volymer, kyrka, katedral och torn som landmärken.
3. **Hel tomt.** Varje byggnads modell har en markplatta som täcker hela rutan (alla rutor i footprinten), kant i kant. Materialet väljs efter byggnaden. Ingen ruta med byggnad visar gräs som yta.

## Icke-mål

- Ingen bymark som ritas utifrån grannskapet (inga "ringar" av jord runt hus). Prövat som idé och avvisat.
- Ingen rotation av hus mot väg, inga ihopbyggda gavlar, inga regler för hur spelaren får placera.
- Terrängen och gräset utanför byggnadsrutorna rörs inte (tuvor, blommor, stenar och buskar ligger kvar där det inte står något).
- Vägar, murar och borgen ändras inte i skala (de är redan ritade för att fylla sin ruta).
- Inga nya byggnader och ingen ändring av ekonomi eller balans.

## Anti-mål

- Smala byggnader (brunn, torn) får inte bli klumpiga för att fylla ytan. Det är marken som fyller, inte byggnaden.
- Gamla sparfiler får inte gå sönder. Footprints ändras därför inte i första omgången (se Beslut att ta).
- Inga prestandaförluster: markplattorna ligger i modellens bakade geometri, som idag.

## Hur det fungerar idag

- `fitToTile` mäter huvudmassan (90:e percentilen av hörnens avstånd från mitten) och förstorar i sidled upp till 1,3 gånger så att 94 % av rutan fylls. Höjden växer bara halva vägen, högst 1,2 gånger.
- Många modeller ritar redan en platta på marken, oftast `box(g, 0.94, 0.012, 0.94, färg)` (bageri, kvarn, åker, smedja, krog, kyrka, sjukstuga m.fl.). Husen (stuga, korsvirkeshus, herrgård) och några andra har ingen sådan platta och står direkt på gräs.
- Footprints: kyrka 2×1, katedral 2×3, korsvirkeshus 2×1, herrgård 2×2, fårhage 2×2, äppelgård 2×1, sjukstuga 2×1, hamn 2×1, kasern 2×2, stort materiallager, stort matlager, saltkällare och skattkammare 2×2. Övrigt 1×1.

## Approaches

| | Hur | Fördel | Nackdel |
|---|---|---|---|
| A | Behåll "fyll rutan", justera bara `FIT_FILL` och `FIT_MAX` per byggnad | Minst arbete | Hierarkin uppstår inte, gräsplättarna blir kvar |
| **B** | **Målstorlek per roll (relativt stugan) + helrutig markplatta i varje modell** | **Ger hierarki och tät känsla, påverkar inget utanför byggnaden** | **Kräver att varje modells platta ses över, ca 35 modeller** |
| C | Rita om marken runt byggnader efter grannskap | Tätare känsla runt kluster | Avvisat: styr utseendet utifrån, glest byggda hus får ändå gräs |

Valt: **B**.

## Förslag på tabell

Höjd anges relativt stugan (= 1,0). Siffrorna är mina förslag. Bygget mäter dagens höjder först och justerar tabellen mot dem, så att inget blir lägre än idag utan skäl.

| Byggnad | Footprint | Nivå | Höjd | Markplatta |
|---|---|---|---|---|
| Stuga | 1×1 | Låg | 1,0 | Packad jord, ljus |
| Korsvirkeshus | 2×1 | Medel | 1,6 | Packad jord med småsten |
| Köpmansgård | 2×2 | Stor | 2,0 | Gårdsplan av grus och sten |
| Bygghytta | 1×1 | Låg | 0,9 | Flis och spån |
| Fiskeläge | 1×1 | Låg | 0,9 | Sand och planka |
| Rökbod | 1×1 | Låg | 0,9 | Sotig jord |
| Kolmila | 1×1 | Låg | 0,7 | Svart jord och kol |
| Stenbrott | 1×1 | Låg | 0,7 | Grus och sten |
| Järngruva | 1×1 | Låg | 0,9 | Mörk sten och slagg |
| Materiallager | 1×1 | Låg | 1,0 | Plankgolv och jord |
| Matlager | 1×1 | Låg | 1,0 | Plankgolv och halm |
| Stort materiallager | 2×2 | Stor | 1,6 | Plank och grus |
| Stort matlager | 2×2 | Stor | 1,6 | Plank och halm |
| Saltkällare | 2×2 | Stor | 1,5 | Ljus sten |
| Skattkammare | 2×2 | Stor | 1,8 | Huggen sten |
| Smedja | 1×1 | Medel | 1,3 | Sot och sten |
| Bageri | 1×1 | Medel | 1,3 | Ljus jord |
| Bryggeri | 1×1 | Medel | 1,4 | Sten och plank |
| Värdshus | 1×1 | Medel | 1,5 | Kullersten |
| Sjukstuga | 2×1 | Medel | 1,4 | Ljus sten, örtbädd |
| Hamn | 2×1 | Medel | 1,2 | Plank och sten |
| Marknad | 1×1 | Medel | 1,0 | Kullersten |
| Kasern | 2×2 | Medel | 1,6 | Grus, övningsplan |
| Väderkvarn | 1×1 | Medel | 2,2 | Ljus jord, sädesstrå |
| Kyrka | 2×1 | Landmärke | 2,8 | Sten, kyrkogårdsmur |
| Katedral | 2×3 | Landmärke | 4,0 | Sten, torg framför |
| Vakttorn | 1×1 | Landmärke | 3,0 | Sten |
| Brunn | 1×1 | Litet | 0,5 | Kullersten |
| Park | 1×1 | Litet | 0,4 | Gräsmatta och grusgångar (undantaget, parken *är* gräs) |
| Veteåker | 1×1 | Låg | 0,2 | Odlad jord (som idag) |
| Äppelgård | 2×1 | Låg | 1,1 | Gräs med fallfrukt |
| Fårhage | 2×2 | Låg | 0,5 | Trampad äng, staket |
| Vägar, murar, borg | | | oförändrat | oförändrat |

## Beslut att ta

1. **Footprints ändras inte i denna omgång.** Sparfiler bygger på dem, och en kyrka som plötsligt är större kan krocka med husen bredvid. Hierarkin tas i stället med höjd, volym och tomt. Säg till om någon footprint känns fel, så tar vi det som en egen ändring med sparfilsmigrering.
2. **Parken** har gräsmatta som sin egen markplatta. Det är det enda undantaget från "inget gräs".
3. **Kantlinjen mellan plattor.** Grannplattor möts kant i kant. För att slippa flimmer ritas de på olika höjd (några tusendelar) och grannens kant ges en mörkare fog på ena sidan, så att varje tomt syns som en egen yta.

## Vad som lämnas åt byggaren

- Mäta nuvarande höjder och justera tabellen.
- Ersätta `fitToTile`/`FIT_FILL`/`FIT_MAX` med en tabell per typ (skala och höjd), bakad i modellen.
- Gå igenom varje modells markplatta så att den når kanten i hela footprinten.
- Rendera i spelet och ta skärmbilder före och efter, på en by med blandade hus.
