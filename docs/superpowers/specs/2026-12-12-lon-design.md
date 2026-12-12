# Lön

Lön är ett reglage per yrkesgrupp (Ingen, Normal, Hög) i yrkesraden, plus ett för soldater.

- **Effektivitet:** Ingen 100 %, Normal 115 %, Hög 130 %. Bonusen multiplicerar bemanningen i `jobScale`. För soldater och torn blir det anfallstakt.
- **Kostnad:** guld per arbetare och dag enligt `WAGE_LEVELS` (visas som ca 0,5 och 1,5 guld per årstid). Soldater kostar 3 gånger så mycket. `UNIT_UPKEEP` är sänkt till 1.
- **Glädje:** Normal +0,3 och Hög +0,8 i `happyDelta`, viktat mot invånarantalet.
- **Tom kassa:** Lönen betalas inte, bonusen uteblir och glädjen får ett avdrag.
- **Grupper med lön:** åker, kvarn, bageri, fiske, äpplen, får, virke, sten, järn, smedja och vakt. Standard är Ingen, utom för vakt och soldater som har Normal.
- **Utan lön:** skatt, bygge, kolmila, värdshus, öl, kyrka, sjukstuga, marknad och hamn. Skatt skulle alltid löna sig, bygge har ingen produktionssiffra att skala och resten drivs av underhåll.
