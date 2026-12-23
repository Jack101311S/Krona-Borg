---
name: rita-hus
description: Arbetsgång och checklista för att rita nya byggnader, skepp och andra 3D-modeller i Krona & Borg, eller rita om gamla. Använd när någon ber om en skiss, ett nytt hus, mer detaljer, ett annat utseende eller en bild på en byggnad, och alltid innan en sådan bild visas för Adam.
---

# Rita hus i Krona & Borg

Läs `docs/stilguide-modeller.md` först. Där står stil, byggdelar, mått och viktgränser. Den här filen säger i vilken ordning arbetet görs och vad som kontrolleras innan en bild visas.

## Ordningen

Gör en version i taget, aldrig flera alternativ att välja mellan. Vänta på Adams svar mellan stegen, om han inte har bett om allt på en gång. Han ska inte behöva beskriva huset: föreslå själv.

1. **Skiss.** Bara form, höjd och grundfärger. Inga fönsterbågar, varor, skyltar eller småsaker. Tre eller fyra hus i samma bild, bredvid en vanlig stuga. En skiss som redan har detaljer är fel, även om den är fin.
2. **Justering.** Ändra bara det Adam nämner. Rör inte det han inte har kommenterat, men räkna det inte som godkänt.
3. **Detaljer** på samma modell, när formen är godkänd.
4. **In i spelet** när detaljerna är godkända: bild från spelet och en gemensam pull request för omgången. Den läggs ut först när Adam säger till.

Ber Adam om mer detaljer på ett hus som redan finns, behåll form och färger. Rita inte om det.

## Det här ska huset klara

- **Går att hitta.** Inget hus får vara för likt ett annat. Det ska skilja sig på minst två av tre: siluett, takfärg och ett tydligt kännetecken. Jämför med alla hus i spelet, inte bara med dem i samma omgång.
- **Hör hemma i tiden.** Östersjön omkring år 1400. Kontrollera material, byggsätt och redskap.
- **Ser ut som det det är.** Någon som inte vet namnet ska kunna gissa. Ett lager ska inte se ut som ett bostadshus.
- **Passar bland grannarna.** Mitt emellan by och stad: varken ensam gård eller sluten stadsgata.
- **Landmärken** som kyrka, borg och katedral ska ha klart fler detaljer än vanliga hus.

## Checklista före varje bild

Öppna bilden själv och titta på den i full storlek. Rätta felen innan bilden visas.

I varje steg:
- [ ] Bilden visar rätt steg. En skiss är bara en skiss.
- [ ] En vanlig stuga står med som mått.
- [ ] Huset går att skilja från grannarna även på håll, från spelets vinkel. Ta en bild i liten storlek, cirka 844 × 480, med huset i en by.
- [ ] Inget svävar. Titta från minst två håll, särskilt på skorstenar, skyltar, trappor, bommar och tak.
- [ ] Inget sticker ut över rutorna eller går genom en vägg.

Från detaljsteget:
- [ ] Skyltar har ett motiv och täcker inga fönster eller dörrar.
- [ ] Dörrar på marknivå är 0,20–0,24 rutor höga i spelet, och en bybo i bilden ryms i dörren.
- [ ] Dörren sitter nära framkanten, mot vägen.
- [ ] Rök, eld och ljus kommer från rätt ställe, även när huset är vridet.
- [ ] Antalet trianglar ligger under gränsen i stilguiden.

Innan pull requesten:
- [ ] Alla nivåer och utseenden av huset är med på bild.
- [ ] `building-scale-check`, `people-scale-check` och testet för filen som ändrats går igenom: `homes-check`, `town-check`, `village-check`, `walls-check`, `leather-check`, `fire-check` eller `ships-check`.
- [ ] Nytt hus eller ändrad kostnad: kontrollera om `botWants` i `js/bot/brain.js` ska känna till det.
- [ ] Nya byggdelar och färger är inskrivna i stilguiden.

`homes-check` hittar svävande skorstenar, men bara på husen i `js/view3d/homes.js`. Titta själv på de andra.

## När bilden visas

Skriv kort vad varje hus är och vad man känner igen det på. Ställ en fråga: vad ska ändras? Säg vad som inte är kontrollerat.

## Bilder och skisskod

Skisser ligger utanför repot, i projektets delade mapp `/mnt/project-files/modellprov/<omgång>/`, med skisskod, bildskript och bilder för varje steg. Där finns bildskript att utgå från, till exempel `omgang-3/rita-i-spelet.js` som bygger en provby och fotar den. Finns inte mappen, spara i en tillfällig mapp och lägg inte skisserna i repot.
