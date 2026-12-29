# Stilguide för 3D-modeller

Riktmärkena är koggen (`js/view3d/ships.js`) och fiskeläget (`fishery` i `js/view3d/models.js`).

## Stil
- **Siluetten först.** Byggnaden ska kännas igen på långt håll på form och takfärg, utan detaljer.
- **En egen sak per byggnad.** Något som bara den har: stridstorn, roddbåt, bassäng, öltunnor.
- **Få men tydliga detaljer.** Kantiga former och rena färger, inga texturer. Variera tonen lite mellan plankor, spån och stenar (`tone`).
- **Spår av liv.** Mat, varor, tvätt, rök eller ljus i fönstren visar vad huset används till.
- **Takfärger:** halmgult för stugor, blått för värdshus, koppargrönt för badhus, skiffergrått för borg och kyrka, rött för handel och hantverk.

## Regler
- Återanvänd byggdelarna i `models.js` innan du ritar nytt: `shipHull`, `squareSail`, `roundShield`, `sweep`, `shingleRoof`, `fishNet`, `roundTower`, `timberStorey`, `bigRoof`, `thatch`, `gate`, `win`.
- Hästar, hjul, kärror, timmerväggar och hö finns i `js/view3d/stable.js`: `standingHorse`, `spokeWheel`, `cartBed`, `logWall`, `hayHeap`. `makeHorse`, `makeHandcart` och `makeWagon` ger ekipage som rör sig.
- Kor, hudar, garvkar, höhäck och höstack finns i `js/view3d/cattle.js`: `cow`, `hide`, `hideFrame`, `tanVat`, `hayRack`, `hayStack`, `pail`.
- Kyrkan, hamnen, väderkvarnen och smedjan finns i `js/view3d/village.js`. De är ritade i rutans egna mått (`ownGround`), så rök, lågor och rep hamnar där de ritas. Står röken eller elden en bit från mitten ska typen också in i `TURNED_SOURCES`.
- I `js/view3d/town.js` finns `pretzel`, `loaf`, `plinth`, `crown`, `flowerBed`, `marketStall` och `marketTent`.
- Bostadshusen (fyra utseenden av varje) och bageri, värdshus, bryggeri och sjukstuga finns i `js/view3d/homes.js`. De står nära gatan med gården bakom och fyller nästan hela tomtens bredd, så att grannar bildar en gata: mitt emellan by och stad.
- Skogshuggare, bygghytta, rökbod, materiallager och matlager finns i `js/view3d/stores.js`. Husen får inte bli för lika varandra, för då blir de svåra att hitta: varje ny sort ska ha en egen siluett, en egen takfärg och något utanför som visar vad den gör.
- Saltkällare, skattkammare, kasern, vakttorn och den lilla marknaden finns i `js/view3d/civic.js`. Kännetecknen är gräskullen med stenvalvet, kalkstenshuset med mörkt blytak, förgylld nock och mynt på gaveln, palissaden med sköldarna, tornets skyttekurar och fana och stadens våg. Skattkammaren är ett stadshus med tre utseenden (trappgavel, spetsgavel med trapptorn, långhus med mittgavel), eftersom en stad ofta har flera. Takkupan `dormer`, sköldnischen `shieldNiche`, kedjan `chain` och ankarslutet `anchor` ligger i samma fil. Där finns också riddarskölden `heater` och den låga palissaden `stakes`. Använd inte rundsköldar (`roundShield`) på nya hus: de hör till en äldre tid än år 1400.
- Brunn, park och trämur finns i `js/view3d/commons.js`. Brunnen är en vanlig bybrunn: rund stenring, litet spåntak på två stolpar, vev och hink. Kanten når en bybo till midjan (0,10 rutor) och taket är klart lägre än husens (0,52). Håll den enkel: lång svängel såg ut som industri, och figurer, sköldar och spira blev för mycket. Parken är en lustgård med flätstaket och rosenbåge (två utseenden: lind eller majstång), och trämuren är en dubbel palissad på jordvall med knuttimrade hörn. Trämuren är lika bred som stenmuren (0,5 med vallen), så att den möter torn, port och stenmur.
- Veteåkern, äppelgården och fårhagen finns i `js/view3d/fields.js`. Kännetecknen är vetet i ryggar med skylar, skruvpressen bland äppelträden och kalkstensmuren kring ett lågt hus med högt vasstak. Kohagen har trägärdsgård, spåntak och stora djur, fårhagen stenmur, vasstak och många små djur. Där finns också gärdesgården `polefence`, det flätade staketet `wattle`, kallmuren `drywall`, äppelträdet och fåren.
- Veteåkern och äppelgården byter utseende med årstiden: späda skott och blom på våren, grönt på sommaren, skörd på hösten, stubb och kala träd med snö på vintern. En byggnad som ska göra likadant läggs i `SEASONAL` i `models.js` och får årstiden genom numret på utseendet (höst 0, vinter 1, vår 2, sommar 3, gånger antalet utseenden).
- Stenbrott, kolmila och järngruva finns i `js/view3d/mines.js` och hör hemma i terrängen. Kännetecknen är den ljusa stentrappan med trebent lyftbock, den svarta rykande milan och det roströda berget med gruvöppning och gruvlave. Baksidan (-z) växer ihop med berget: `mineRot` i `economy.js` vänder gruvorna rätt när de byggs.
- Varor och guld ska ligga där de hör hemma. En skattkammare eller källare har inget värdefullt framme på gården.
- Vakttornet ska fylla nästan hela sin ruta och får bara växa på höjden.
- Storleken bestäms i `BUILD_LOOK`. Inget får sticka ut över rutorna.
- **Människans mått:** en bybo är cirka 0,21 rutor hög. En dörr på marknivå ska bli 0,20–0,24 hög i spelet (efter `BUILD_LOOK`), portar för kärror högre. Människor, djur och kärror skalas med `LIFE_SCALE` i `models.js`. Test: `tests/people-scale-check.js`.
- Figurerna går på markhöjd. Bryggor och golv där folk arbetar behöver därför vara låga.
- **Gräs runt ett hus ritas aldrig.** Anropa `turf(g, 0.012)` i stället för att lägga en grön platta, så syns markens eget gräs utan skarv i alla årstider. Mark av jord, trä eller sten ritas som vanligt och får ha en kant.
- Porten ska sitta nära framkanten (+z), annars ritas ingen stig till vägen.
- Riktvärden för vikt: vanligt hus högst cirka 3 500 trianglar (vakttorn, marknad och park cirka 4 600), veteåker cirka 4 500, hus på 2×1 rutor cirka 6 500 (äppelgården 7 600), landmärke och 2×2 rutor högst cirka 11 000, katedralen på 2×3 rutor högst 16 000.

## Arbetsgång
En version i taget, och Adam säger till mellan stegen.
1. **Skiss:** rätt form, höjd och grundfärger utan detaljer, bredvid en vanlig stuga. Tre eller fyra hus i samma bild.
2. **Justering:** bara det Adam nämner ändras.
3. **Detaljer** på samma modell.
4. **In i spelet:** bild från spelet och en gemensam pull request. Kör `tests/building-scale-check.js`.
