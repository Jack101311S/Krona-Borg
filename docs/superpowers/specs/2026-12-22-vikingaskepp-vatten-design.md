# Vikingaskepp och vadning – design

Status: godkänd av Adam 2026-12-22.

## Syfte
Räderna ska synas komma från havet så att man hinner förbereda sig, och vatten ska bromsa i stället för att stänga ute.

## Vatten
- Vikingar, soldater och invånare kan vada i grunt vatten (floder och högst två rutor från land, samma gräns som för broar). Djupt hav stoppar alla.
- Vadning tar tre gånger så lång tid som mark (`CONFIG.wadeSlow`). Vägvalen räknar med det, så bron vinner när omvägen är rimlig.
- Vikingarna får vada runt en mur som slutar vid vattnet. Det är ett medvetet val: stränder behöver torn eller soldater.
- Vem som helst som vadar sjunker ner till midjan.
- Ingen rekryteras eller flyttas ner i vattnet, och en trupp som skickas till land ställer sig på land.

## Skepp
- Ett till tre långskepp, högst sju vikingar i varje (`CONFIG.raids`). De dyker upp vid kartkanten när varningen kommer, fyra dagar före landstigningen, och når stranden när räden landar.
- De landar bara vid öppet hav, aldrig i floder. Platsen väljs när skeppen syns och markeras på kartan.
- Skeppet ligger kvar under striden. Vikingar som flyr vadar ut och går ombord. När ingen ur besättningen är kvar i land seglar skeppet bort. Om ingen kom ombord sjunker det.
- Skeppen går inte att skjuta på i den här versionen.

## Tillvägagångssätt
1. **Skeppen som egna objekt i `state.ships`, med rutten sparad (valt).** Klarar spara och ladda och håller modellen skild från reglerna.
2. Skeppen bara som en effekt i 3D-vyn. Enklare, men flykten ombord och landningsplatsen hamnar i otakt med reglerna.

## Utbytbar modell
Reglerna ligger i `js/rules/ships.js`, ritningen i `js/view3d/ships.js`. Bara `drawLongship` behöver bytas när den riktiga modellen finns.

## Verifiering
`node tests/ships-check.js` och ett genomspelat anfall i webbläsaren.
