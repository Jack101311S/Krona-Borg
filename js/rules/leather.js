// Läder: skor åt invånarna, rustning och skor åt soldater och seldon åt Teamsterns hästar.

/* ============================================================================
   Kohagen ger hudar och garveriet gör läder av dem (se computeEconomy). Läder är alltid en bonus:
   - Hushållen hämtar läder till skafferiet. Så länge det räcker har alla i huset skor, och skorna slits hela tiden.
   - En ny soldat tar ett läder ur lagret och får skor, och läderrustning om det inte finns någon av järn.
   - Teamsterns hästar får seldon en gång. Det räcker så länge Teamstern står kvar.
   ============================================================================ */
// BALANS
const YEAR_DAYS = CONFIG.seasonDays * CONFIG.seasons.length;
const SHOE_LEATHER = 0.25;     // läder per person och år
const SHOE_SPEED = 1.2;
const LEATHER_KIT = { hp: 20, armor: 2, speed: 1.15 }; // järnrustning ger 40 och 4
const HARNESS_LEATHER = 1;     // räcker till seldon åt Teamsterns båda hästar
const HARNESS_SPEED = 2;       // hästvagn med seldon, WAGON_SPEED utan

// ---------- Skor ----------
const hasShoes = leather => (leather || 0) > 0.01;
const shoeSpeed = v => v.shod ? SHOE_SPEED : 1;
// Figurerna hör inte till något visst hus, så lika stor andel av dem som av de boende går i skor
function putOnShoes() {
  let folk = 0, shod = 0;
  for (const { b } of homeListOf(state)) {
    const n = (b.folk || []).length;
    folk += n;
    if (b.type !== 'castle' && hasShoes(b.pantry?.leather)) shod += n;
  }
  const n = folk ? Math.round(villagers.length * shod / folk) : 0;
  villagers.forEach((v, i) => { v.shod = i < n; });
}
const shoeText = b => hasShoes(b.pantry?.leather)
  ? 'Everyone in the house has shoes and walks faster.'
  : 'No shoes. The household fetches leather when there is more than the soldiers need.';

// ---------- Soldater ----------
function wearLeather(u) {
  if ((state.leather || 0) < 1) return;
  addGoods('leather', -1, u);
  u.shod = true;
  if (u.armored) return;
  u.leather = true;
  u.armorBonus = LEATHER_KIT.armor;
  u.hp += LEATHER_KIT.hp;
}
const unitSpeed = u => UNIT_DEFS[u.type].speed * (u.shod ? LEATHER_KIT.speed : 1);
function kitText(u) {
  const kit = [u.armored ? 'iron armor' : u.leather ? 'leather armor' : '', u.shod ? 'shoes' : ''].filter(Boolean);
  return kit.length ? ` · Has ${kit.join(' and ')}` : '';
}

// ---------- Hästar ----------
const hasHarness = b => (b.in?.leather || 0) >= HARNESS_LEATHER;
