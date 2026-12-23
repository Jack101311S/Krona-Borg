# Krona & Borg

Svenskt medeltida stadsbygge med försvar i 3D, för webbläsare och mobil. Spelas ensam, mot datorn eller mot en annan spelare. Fienden är Vitaliebröderna, sjörövare i Östersjön omkring år 1400.

Spelet: https://jack101311s.github.io/Krona-Borg/ (stort K och B krävs). Allt som mergas till `main` publiceras där.

## Så jobbar vi

- Svara och skriv speltexter på enkel svenska, utan jargong. Använd aldrig långt tankstreck, bara kort (–).
- Lämna ändringar som en pull request. Merga först när Adam har sagt ja till just den.
- Hus, skepp och andra modeller: använd skillen `rita-hus`. En version i taget och godkännande mellan stegen.
- Säg vad som inte är provat, till exempel på en riktig telefon.
- Öppna punkter finns i `TODO.md`. Bocka av det som blir klart.

## Koden

- `js/rules/` är spelets regler och vet inget om 3D. `js/ui/` är menyer och styrning, `js/view3d/` är 3D-vyn, `js/net/` är matcher över Firebase och `js/bot/` är datormotståndaren.
- Vanliga skript som delar globala namn. Ordningen i `index.html` spelar roll. Inget byggsteg, inga ES-moduler och bara relativa sökvägar, så att spelet även går att öppna direkt från disk.
- En ny regelfil ska in i både `index.html` och `bot.html`. En ny fil i `js/bot/` som bara `bot.html` laddar behöver en `prefetch`-rad i `index.html`.
- three.js är låst till 0.160.0. Kod för nyare versioner fungerar ofta inte.
- Balans: `PROD`, `CONFIG.balance` och `TOWER_STATS`. Texter i spelet ska läsa värdena därifrån, aldrig ha egna siffror.
- Gamla sparfiler ska fortsätta fungera. Byt inte en byggnads interna typnamn, bara namnet som visas.
- `firebase/database.rules.json` publiceras för hand i Firebase-konsolen. Ändras filen måste Adam få veta det innan ändringen läggs ut.

## Prova

Kör det test som hör till det du har ändrat, till exempel `node tests/homes-check.js`. Överst i varje fil i `tests/` står vad den kontrollerar och kräver. De flesta behöver Playwright. Når webbläsaren inte cdn.jsdelivr.net: kör `npm i three@0.160.0` i en mapp utanför repot och sätt `THREE_DIR` till `node_modules/three` där.

`KronaPlay.do('hjälp')` i webbläsarens konsol visar textkommandon som bygger, spolar fram och läser av riket.

Spela med riktiga tryck i mobilformat (skillen `web-game-playtest`):

```bash
python3 -m http.server 8123 --bind 127.0.0.1
node .claude/skills/web-game-playtest/scripts/playtest.mjs http://127.0.0.1:8123/ --plan tests/playtest/start.json --out /tmp/provspel --timeout-ms 30000
```

Planen startar ett rike, ställer ut borgen och öppnar byggmenyn. Skriv en egen plan för det du har ändrat. Tryck på kartan går till `#gameCanvas`, inte `#view3d`. Mappen efter `--out` får inte finnas sedan tidigare. 3D-vyn är långsam utan grafikkort, så räkna med en knapp minut.

## Skills i repot

| Skill | När |
|---|---|
| `rita-hus` | nya eller omritade byggnader och modeller |
| `web-game-playtest` | prova något i spelet som en spelare gör det |
| `threejs-performance` | spelet hackar, eller nya modeller är tunga |
| `threejs-geometry` | bygga en form som inte finns bland byggdelarna |
| `threejs-debug-profiler` | svart bild, fel i 3D-vyn eller tryck som inte fungerar |

De fyra sista kommer från GitHub, se `.claude/skills/KALLOR.md`. Säger de emot den här filen gäller den här filen.
