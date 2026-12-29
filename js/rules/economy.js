// Ekonomi: produktion, lager, byggregler, skog, jobb, löner, handel, fest och flyttar.

/**
 * Beräknar exakt nuvarande effekt för en byggnad på en given ruta (x, y)
 * vid en vald nivå (`overrideLevel`), inklusive grannar och anslutna kullerstensvägar.
 */
// === KRONA-JARN START: TOOL_MULT ===
const JARN_TOOL_TYPES = { farm: 1, lumber: 1, quarry: 1, charcoal: 1, ironmine: 1, fishery: 1, orchard: 1, pasture: 1 };
function jarnToolMult(s, type) {
  return (s && s.tools > 0 && JARN_TOOL_TYPES[type]) ? 1.25 : 1;
}
function lumberModeOf(b) {
  return b?.lumberMode === 'clear' ? 'clear' : 'cycle';
}
function lumberSeasonWood(s, b, lvlMult, season, scaleMult) {
  let wood = Math.round(PROD.lumber.wood * lvlMult * Math.max(0.5, season.harvestMult) * scaleMult * jarnToolMult(s, 'lumber'));
  if (lumberModeOf(b) === 'clear') wood = Math.round(wood * CONFIG.lumberClearMult);
  return wood;
}
// === KRONA-JARN END: TOOL_MULT ===
function getBuildingTileEffect(x, y, overrideLevel = null, s = state) {
  const tile = s.tiles[y][x];
  const b = tile.building;
  if (!b) return null;

  const lvl = overrideLevel || b.level;
  const def = BUILD_DEFS[b.type];
  const season = CONFIG.seasons[s.seasonIdx % CONFIG.seasons.length];
  const lvlMult = 1 + (lvl - 1) * 0.45;
  const adj = neighbors(x, y);

  // Efter uppgradering visas full bemanning, annars de som faktiskt jobbar där nu
  const cap = jobCap({ type: b.type, level: lvl });
  const got = !cap ? 0 : lvl !== b.level ? cap : (getWorkforce(s).staffed.get(`${x},${y}`) || 0);
  const scale = cap ? got / cap : 1;
  const scaleMult = b.type === 'tower' ? 1 : scale;
  const maxHp = Math.round(def.maxHp * (1 + (lvl - 1) * 0.35));

  const lines = [];
  const synergi = [];
  // === KRONA-JARN START: TOOL_SYNERGY ===
  if (jarnToolMult(s, b.type) > 1) synergi.push('Tools give +25%');
  // === KRONA-JARN END: TOOL_SYNERGY ===

  if (b.type === 'castle') {
    const popC = (def.popCap || 6) * lvl;
    const range = towerRange('castle', lvl).toFixed(1);
    lines.push(`+${popC} housing`);
    lines.push(`Towers deal ${towerDmg('castle', lvl)} arrow damage · Range ${range} tiles`);
    lines.push(`Small store: ${STORE_CAP.castle.wood * lvl} of each resource`);
  } else if (b.type === 'treasury') {
    const tax = taxInfo(s.taxRate);
    lines.push(`Tax: +${goods(s.pop * tax.goldPerPop)} gold/season · Stores ${STORE_CAP.treasury.gold * lvl} gold`);
  } else if (b.type === 'lodge') {
    const n = jobCap({ type: 'lodge', level: lvl });
    lines.push(`${n} skilled builders · carry double and build 3× faster`);
  } else if (b.type === 'warehouse') {
    lines.push(`Stores ${STORE_CAP.warehouse.wood * lvl} wood and ${STORE_CAP.warehouse.stone * lvl} stone, plus iron, charcoal and forged goods`);
  // === NYA-BYGGNADER START: TILE_EFFECT_STORES ===
  } else if (b.type === 'bigwarehouse') {
    lines.push(`Stores ${STORE_CAP.bigwarehouse.wood * lvl} wood and ${STORE_CAP.bigwarehouse.stone * lvl} stone, plus iron, charcoal and forged goods`);
  } else if (b.type === 'biggranary') {
    lines.push(`Stores ${STORE_CAP.biggranary.wheat * lvl} wheat, ${STORE_CAP.biggranary.bread * lvl} bread, ${STORE_CAP.biggranary.beer * lvl} beer and ${STORE_CAP.biggranary.fish * lvl} fish, apples and meat (fresh spoils)`);
  } else if (b.type === 'smokehouse' || b.type === 'saltcellar') {
    lines.push(`Preserves ${STORE_CAP[b.type].fish * lvl} fish, ${STORE_CAP[b.type].apples * lvl} apples and ${STORE_CAP[b.type].meat * lvl} meat. Goods here do not spoil`);
  // === NYA-BYGGNADER END: TILE_EFFECT_STORES ===
  } else if (b.type === 'granary') {
    // === KRONA-MAT START: GRANARY_TEXT ===
    lines.push(`Stores ${STORE_CAP.granary.wheat * lvl} wheat, ${STORE_CAP.granary.bread * lvl} bread, ${STORE_CAP.granary.fish * lvl} fish, ${STORE_CAP.granary.apples * lvl} apples, ${STORE_CAP.granary.meat * lvl} meat and ${STORE_CAP.granary.beer * lvl} beer`);
    // === KRONA-MAT END: GRANARY_TEXT ===
  } else if (b.type === 'barracks') {
    lines.push('Recruit soldiers here');
  } else if (b.type === 'house' || b.type === 'townhouse') {
    const popC = (def.popCap || 4) * lvl;
    lines.push(`+${popC} housing`);
  } else if (b.type === 'manor') {
    const homes = auraHomeStats(s, x, y, { type: 'manor', level: lvl, rot: b.rot });
    lines.push(`+${def.popCap * lvl} housing · +${goods(Math.round(PROD.manor.gold * (1 + (lvl - 1) * 0.45) * scaleMult))} gold/season · +${perSeason(HAPPY_AURA.manor)} happiness within ${auraRangeOf({ type: 'manor', level: lvl }).toFixed(1)} tiles (${homes.reached} homes)`);
  } else if (b.type === 'farm') {
    let bonus = soilBonus(tile);
    if (bonus) synergi.push(`+${goods(bonus)} wheat from ${soilName(tile).toLowerCase()}`);
    let mills = 0, water = 0;
    for (const nb of adj) {
      if (nb.terrain === 'water' && !nb.moat) { bonus += PROD.farm.waterBonus; water++; }
    }
    for (const nb of millReach(x, y, s)) if (builtNear(nb, 'mill')) { bonus += PROD.farm.millBonus; mills++; }
    const wellN = wellsCovering(listWells(s), x, y);
    bonus += wellN * PROD.farm.wellBonus;
    const w = Math.round((PROD.farm.wheat + bonus) * lvlMult * harvestOf('wheat', season) * scaleMult * jarnToolMult(s, 'farm'));
    lines.push(`+${goods(w)} wheat/season (${season.name})`);
    if (mills > 0) synergi.push(`+${goods(mills * PROD.farm.millBonus)} wheat from ${mills} ${mills === 1 ? 'windmill' : 'windmills'}`);
    if (water > 0) synergi.push(`+${goods(water * PROD.farm.waterBonus)} wheat from ${water} water ${water === 1 ? 'tile' : 'tiles'}`);
    if (wellN > 0) synergi.push(`+${goods(wellN * PROD.farm.wellBonus)} wheat from ${wellN} ${wellN === 1 ? 'well' : 'wells'}`);
  } else if (b.type === 'mill') {
    const nearFarms = millReach(x, y, s).filter(nb => builtNear(nb, 'farm')).length;
    const w = Math.round((PROD.mill.wheat + nearFarms * PROD.mill.perFarm) * lvlMult * harvestOf('wheat', season) * scaleMult);
    lines.push(`+${goods(w)} wheat/season · Boosts harvest of fields within ${CONFIG.millRange} ${CONFIG.millRange === 1 ? 'tile' : 'tiles'}, including diagonally`);
    if (nearFarms > 0) synergi.push(`Boosts ${nearFarms} nearby ${nearFarms === 1 ? 'wheat field' : 'wheat fields'}`);
  } else if (BAKERY_SIZE[b.type]) {
    const reqWheat = Math.max(1, Math.round(PROD.bakery.wheat * BAKERY_SIZE[b.type] * lvlMult * scale));
    const outBread = Math.round(PROD.bakery.bread * BAKERY_SIZE[b.type] * lvlMult * scaleMult);
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`-${goods(reqWheat)} wheat → +${goods(outBread)} bread/season · +${perSeason(HAPPY_AURA[b.type] * scale)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  // === KRONA-MAT START: TILE_EFFECT ===
  } else if (b.type === 'fishery') {
    const fish = Math.round(PROD.fishery.fish * lvlMult * harvestOf('fish', season) * scaleMult);
    lines.push(`+${goods(fish)} fish/season (${season.name})`);
  } else if (b.type === 'orchard') {
    const apples = Math.round(PROD.orchard.apples * lvlMult * harvestOf('apples', season) * scaleMult);
    lines.push(`+${goods(apples)} apples/season (${season.name})`);
  } else if (b.type === 'pasture') {
    const meat = Math.round(PROD.pasture.meat * lvlMult * harvestOf('meat', season) * scaleMult);
    const feed = PROD.pasture.wheat * lvlMult * scale;
    lines.push(`Sheep eat ${goods(feed)} wheat/season · +${goods(meat)} meat/season (${season.name}) · +${perSeason(PROD.pasture.happy * scale)} happiness`);
  } else if (b.type === 'cowpasture') {
    const meat = Math.round(PROD.cowpasture.meat * lvlMult * harvestOf('meat', season) * scaleMult);
    lines.push(`Cattle eat ${goods(PROD.cowpasture.wheat * lvlMult * scale)} wheat/season · +${goods(PROD.cowpasture.hides * lvlMult * scaleMult)} hides and +${goods(meat)} meat/season (${season.name})`);
  } else if (b.type === 'tannery') {
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`-${goods(PROD.tannery.hides * lvlMult * scale)} hides −${goods(PROD.tannery.wood * lvlMult * scale)} wood → +${goods(PROD.tannery.leather * lvlMult * scaleMult)} leather/season`);
    lines.push(`Smell gives ${perSeason(HAPPY_AURA.tannery * lvlMult * scale)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  } else if (b.type === 'well') {
    const homes = auraHomeStats(s, x, y, b);
    const farms = auraFarmCount(s, x, y, b);
    lines.push(`Clean water within ${auraRangeOf(b).toFixed(1)} tiles · ${homes.reached} homes health · ${farms} fields +${goods(PROD.farm.wellBonus)} wheat each`);
  // === KRONA-MAT END: TILE_EFFECT ===
  } else if (b.type === 'lumber') {
    const wood = lumberSeasonWood(s, b, lvlMult, season, scaleMult);
    const mode = lumberModeOf(b);
    lines.push(mode === 'clear'
      ? `+${goods(wood)} wood/season · clear-cutting within ${CONFIG.lumberRange} tiles`
      : `+${goods(wood)} wood/season · felling & replanting within ${CONFIG.lumberRange} tiles`);
  } else if (b.type === 'quarry') {
    const stone = Math.round(PROD.quarry.stone * lvlMult * scaleMult * jarnToolMult(s, b.type));
    lines.push(`+${goods(stone)} stone/season`);
  // === KRONA-JARN START: TILE_EFFECT ===
  } else if (b.type === 'charcoal') {
    const reqWood = Math.max(1, Math.round(PROD.charcoal.wood * lvlMult * scale));
    const out = Math.round(PROD.charcoal.charcoal * lvlMult * scaleMult * jarnToolMult(s, 'charcoal'));
    lines.push(`-${goods(reqWood)} wood → +${goods(out)} charcoal/season`);
  } else if (b.type === 'ironmine') {
    const iron = Math.round(PROD.ironmine.iron * lvlMult * scaleMult * jarnToolMult(s, 'ironmine'));
    lines.push(`+${goods(iron)} iron/season`);
  } else if (b.type === 'smithy') {
    const craft = b.craft || 'tools';
    const reqIron = Math.max(1, Math.round(PROD.smithy.iron * lvlMult * scale));
    const reqCoal = Math.max(1, Math.round(PROD.smithy.charcoal * lvlMult * scale));
    const out = Math.round(PROD.smithy.out * lvlMult * scaleMult);
    const names = { tools: 'tools', weapons: 'weapons', armor: 'armor' };
    lines.push(`-${goods(reqIron)} iron −${goods(reqCoal)} charcoal → +${goods(out)} ${names[craft] || 'tools'}/season`);
  // === KRONA-JARN END: TILE_EFFECT ===
  } else if (b.type === 'tavern') {
    const g = Math.round(PROD.tavern.gold * lvlMult * scaleMult);
    const h = HAPPY_AURA.tavern * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${goods(g)} gold/season · +${perSeason(h)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  // === KRONA-STAD START: TILE_EFFECT ===
  } else if (b.type === 'teamster') {
    lines.push(teamsterText(b));
  } else if (b.type === 'stable') {
    lines.push(stableText(b, got));
  } else if (MARKET_SIZE[b.type]) {
    lines.push(`Goods near homes, free for households · Feast for ${FEST_COST.gold} gold`);
  } else if (b.type === 'brewery') {
    const reqWheat = Math.max(1, Math.round(PROD.brewery.wheat * lvlMult * scale));
    const outBeer = Math.round(PROD.brewery.beer * lvlMult * scaleMult);
    lines.push(`-${goods(reqWheat)} wheat → +${goods(outBeer)} beer/season`);
  } else if (b.type === 'church' || b.type === 'bathhouse') {
    const h = HAPPY_AURA[b.type] * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  // === NYA-BYGGNADER START: TILE_EFFECT_CULTURE ===
  } else if (b.type === 'cathedral') {
    const h = HAPPY_AURA.cathedral * lvlMult * scale;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  } else if (['park', 'square', 'rider', 'guardian'].includes(b.type)) {
    const h = HAPPY_AURA[b.type] * lvlMult;
    const homes = auraHomeStats(s, x, y, b);
    lines.push(`+${perSeason(h)} happiness within ${auraRangeOf(b).toFixed(1)} tiles (${homes.reached} homes)`);
  // === NYA-BYGGNADER END: TILE_EFFECT_CULTURE ===
  } else if (b.type === 'infirmary') {
    const hp = 1.4 * lvlMult * scale;
    lines.push(`+${perSeason(hp)} health/season · fewer deaths`);
  } else if (b.type === 'firehouse') {
    lines.push(`Responds within ${FIRE.brigadeRange} tiles · fewer fires within ${FIRE.guardRange} tiles`);
  } else if (b.type === 'harbor') {
    lines.push(`Buy and sell goods · harbor store ${harborTotal(s)} of ${harborCap(s)}`);
    const cells = footprint(x, y, 'harbor', b.rot);
    if (cells.some(([cx, cy]) => s.tiles[cy]?.[cx]?.terrain === 'sand')) synergi.push('Beachfront: easy loading');
  // === KRONA-STAD END: TILE_EFFECT ===
  } else if (b.type === 'tower') {
    const dmg = towerDmg('tower', lvl);
    const range = towerRange('tower', lvl).toFixed(1);
    lines.push(`${dmg} arrow damage · Range ${range} tiles · Upkeep ${goods(TOWER_STATS.upkeep)} gold/season`);
  } else if (b.type === 'wall') {
    lines.push(`Stone wall with ${maxHp} HP`);
  } else if (b.type === 'gate') {
    lines.push(`Gate with ${maxHp} HP`);
    lines.push(s.enemies?.length ? 'Portcullis lowered, only your people can pass' : 'Open, portcullis drops when raiders land');
  } else if (b.type === 'woodwall') {
    lines.push(`Wooden wall with ${maxHp} HP · can be upgraded to stone wall`);
  } else if (b.type === 'road') {
    let conn = 0;
    for (const nb of adj) if (nb.building && (isPassage(nb.building.type) || nb.building.type === 'castle')) conn++;
    lines.push(getRoadLinked(s).has(`${x},${y}`) ? 'Connected to the keep' : 'Not yet connected to the keep');
    if (lvl > 1) lines.push('Villagers walk faster and the road is sturdier');
  }

  // === BALANS START: TILE_CAP ===
  if (b.type === 'infirmary') lines.push(`Covers ${Math.round(PROD.infirmary.people * lvlMult * scale)} villagers`);
  // === BALANS END: TILE_CAP ===
  if (UPKEEP[b.type]) lines.push(`Upkeep ${goods(UPKEEP[b.type])} gold/season`);
  let summary = lines.join(' · ');
  if (cap && CARRIER_TYPES.includes(b.type)) summary += ` · ${got} of ${cap} carriers`;
  else if (cap) {
    if (lvl !== b.level) summary = `With ${cap} workers: ${summary}`;
    else if (!got) summary = `Idle: 0/${cap} workers`;
    else if (got < cap) summary = `${got}/${cap} workers · ${summary}`;
  }
  return {
    level: lvl,
    maxHp,
    summary,
    synergyText: synergi.length > 0 ? synergi.join(' · ') : 'No extra neighbor bonuses on this tile'
  };
}

function spawnFloatingText(gx, gy, text, color = '#fef08a') {
  floatingTexts.push({
    gx: gx + 0.5,
    gy: gy + 0.5,
    text,
    color,
    life: 1.45,
    maxLife: 1.45,
    rise: 0
  });
}

let econMemo = null;
function computeEconomy(s = state) {
  const now = performance.now();
  if (econMemo && econMemo.s === s && econMemo.turn === s.turn && now - econMemo.at < 250) return econMemo.value;
  const season = CONFIG.seasons[s.seasonIdx % CONFIG.seasons.length];
  const tax = taxInfo(s.taxRate);

  let goldInc = 0;
  let goldExp = soldierCount(s) * UNIT_UPKEEP;
  const wf = getWorkforce(s);
  const { idle } = wf;
  // Skatt kommer bara in om det finns en skattkammare med någon som jobbar där
  const collecting = s.tiles.flat().some(t => t.building?.type === 'treasury' && !t.building.build && (wf.staffed.get(`${t.x},${t.y}`) || 0) > 0);
  if (collecting) goldInc = s.pop * tax.goldPerPop;
  let wheatInc = 0;
  let wheatUsed = 0;
  let breadInc = 0;
  let breadUsed = 0;
  // === KRONA-MAT START: ECON_VARS ===
  let fishInc = 0, applesInc = 0, meatInc = 0;
  let fishUsed = 0, applesUsed = 0, meatUsed = 0;
  let healthDelta = 0;
  let healMult = 1;
  let infirmCap = 0; // BALANS: sjukstugor räcker till ett visst antal invånare
  // === KRONA-MAT END: ECON_VARS ===
  let woodInc = 0;
  let stoneInc = 0;
  let happyDelta = tax.happyDelta;
  const taxGold = goldInc;
  const yields = [];   // vad varje byggnad faktiskt producerar denna tur
  const flows = [];    // vad varje byggnad gör per dag i full gång (se flowPlaces)
  // Full trave eller slut på råvaror: då står arbetet still och räknas som noll
  const flow = (b, use, out, always = false) => {
    const scaled = o => Object.fromEntries(Object.entries(o).map(([key, n]) => [key, n * OUTPUT]));
    flows.push({ b, use: scaled(use), out: scaled(out), always });
    const need = Object.keys(use).some(key => (b.in?.[key] || 0) < 0.01);
    return need || (!always && pileFull(b)) ? 0 : 1;
  };
  // === KRONA-STAD START: ECON_STATE ===
  let beerInc = 0;
  let beerUsed = 0;
  // === KRONA-STAD END: ECON_STATE ===
  // === KRONA-JARN START: ECON_LISTS ===
  let ironInc = 0, ironUsed = 0;
  let charcoalInc = 0, charcoalUsed = 0;
  let toolsInc = 0, toolsUsed = 0;
  let weaponsInc = 0, armorInc = 0;
  let hidesInc = 0, hidesUsed = 0, leatherInc = 0;
  let toolWork = false;
  let woodUsed = 0;
  // === KRONA-JARN END: ECON_LISTS ===
  const addYield = (x, y, amount, unit, color) => {
    const n = Math.round(amount * OUTPUT);
    if (n > 0) yields.push({ x, y, text: `+${n} ${unit}`, color });
  };


  if (season.id === 'winter') happyDelta -= 0.8;
  if (season.id === 'spring') happyDelta += 0.3;
  const wells = listWells(s);

  for (let y = 0; y < CONFIG.gridSize; y++) {
    for (let x = 0; x < CONFIG.gridSize; x++) {
      const t = s.tiles[y][x];
      const b = t.building;
      if (!b || b.build) continue;
      const scale = jobScale(wf, x, y, b);
      if (JOBS[b.type] && scale <= 0) continue;
      const lvlMult = 1 + (b.level - 1) * 0.45;
      const adj = neighbors(x, y);
      const scaleMult = scale;
      goldExp += UPKEEP[b.type] || 0; // BALANS: underhåll för byggnader som har folk i tjänst

      if (b.type === 'manor') {
        const g = collecting ? Math.round(PROD.manor.gold * lvlMult * scaleMult) : 0;
        goldInc += g;
        addYield(x, y, g, 'gold', '#fbbf24');
      } else if (b.type === 'farm') {
        let bonus = soilBonus(t);
        for (const nb of adj) {
          if (nb.terrain === 'water' && !nb.moat) bonus += PROD.farm.waterBonus;
        }
        for (const nb of millReach(x, y, s)) if (builtNear(nb, 'mill')) bonus += PROD.farm.millBonus;
        bonus += wellsCovering(wells, x, y) * PROD.farm.wellBonus;
        const w = Math.round((PROD.farm.wheat + bonus) * lvlMult * harvestOf('wheat', season) * scaleMult * jarnToolMult(s, 'farm'));
        const run = flow(b, {}, { wheat: w });
        wheatInc += w * run;
        if (w * run) toolWork = true;
        addYield(x, y, w * run, 'wheat', '#fde047');
      } else if (b.type === 'mill') {
        const nearFarms = millReach(x, y, s).filter(nb => builtNear(nb, 'farm')).length;
        const w = Math.round((PROD.mill.wheat + nearFarms * PROD.mill.perFarm) * lvlMult * harvestOf('wheat', season) * scaleMult);
        const run = flow(b, {}, { wheat: w });
        wheatInc += w * run;
        addYield(x, y, w * run, 'wheat', '#fde047');
      } else if (BAKERY_SIZE[b.type]) {
        const reqWheat = Math.max(1, Math.round(PROD.bakery.wheat * BAKERY_SIZE[b.type] * lvlMult * scale));
        const bread = PROD.bakery.bread * BAKERY_SIZE[b.type] * lvlMult * scaleMult;
        const run = flow(b, { wheat: reqWheat }, { bread });
        wheatUsed += reqWheat * run;
        breadInc += bread * run;
        addYield(x, y, bread * run, 'bread', '#4ade80');
      // === KRONA-MAT START: ECON_BUILDINGS ===
      } else if (b.type === 'fishery') {
        const fish = Math.round(PROD.fishery.fish * lvlMult * harvestOf('fish', season) * scaleMult);
        const run = flow(b, {}, { fish });
        fishInc += fish * run;
        addYield(x, y, fish * run, 'fish', '#7dd3fc');
      } else if (b.type === 'orchard') {
        const apples = Math.round(PROD.orchard.apples * lvlMult * harvestOf('apples', season) * scaleMult);
        const run = flow(b, {}, { apples });
        applesInc += apples * run;
        addYield(x, y, apples * run, 'apples', '#f87171');
      } else if (b.type === 'pasture') {
        // Fåren äter vete ur sin krubba året om, även när köttet inte är hämtat. Hungriga får ger varken kött eller glädje.
        const feed = PROD.pasture.wheat * lvlMult * scale;
        const meat = Math.round(PROD.pasture.meat * lvlMult * harvestOf('meat', season) * scaleMult);
        const run = flow(b, { wheat: feed }, { meat }, true);
        const gives = pileFull(b) ? 0 : meat * run;
        wheatUsed += feed * run;
        meatInc += gives;
        happyDelta += PROD.pasture.happy * scale * run;
        addYield(x, y, gives, 'meat', '#fda4af');
      } else if (b.type === 'cowpasture') {
        // Som fåren: korna äter även när ingen har hämtat det de ger
        const feed = PROD.cowpasture.wheat * lvlMult * scale;
        const hides = PROD.cowpasture.hides * lvlMult * scaleMult;
        const meat = Math.round(PROD.cowpasture.meat * lvlMult * harvestOf('meat', season) * scaleMult);
        const run = flow(b, { wheat: feed }, { hides, meat }, true);
        const gives = pileFull(b) ? 0 : run;
        wheatUsed += feed * run;
        hidesInc += hides * gives;
        meatInc += meat * gives;
        addYield(x, y, meat * gives, 'meat', '#fda4af');
      // === KRONA-MAT END: ECON_BUILDINGS ===
      } else if (b.type === 'lumber') {
        const wood = lumberSeasonWood(s, b, lvlMult, season, scaleMult);
        const run = flow(b, {}, { wood });
        woodInc += wood * run;
        if (wood * run) toolWork = true;
        addYield(x, y, wood * run, 'wood', '#fdba74');
      } else if (b.type === 'quarry') {
        const stone = Math.round(PROD.quarry.stone * lvlMult * scaleMult * jarnToolMult(s, 'quarry'));
        const run = flow(b, {}, { stone });
        stoneInc += stone * run;
        if (stone * run) toolWork = true;
        addYield(x, y, stone * run, 'stone', '#e2e8f0');
      // === KRONA-JARN START: COMPUTE ===
      } else if (b.type === 'charcoal') {
        const reqWood = Math.max(1, Math.round(PROD.charcoal.wood * lvlMult * scale));
        const charcoal = PROD.charcoal.charcoal * lvlMult * scaleMult * jarnToolMult(s, 'charcoal');
        const run = flow(b, { wood: reqWood }, { charcoal });
        woodUsed += reqWood * run;
        charcoalInc += charcoal * run;
        if (run) toolWork = true;
        addYield(x, y, charcoal * run, 'charcoal', '#a8a29e');
      } else if (b.type === 'tannery') {
        const hides = PROD.tannery.hides * lvlMult * scale, wood = PROD.tannery.wood * lvlMult * scale;
        const leather = PROD.tannery.leather * lvlMult * scaleMult;
        const run = flow(b, { hides, wood }, { leather });
        hidesUsed += hides * run;
        woodUsed += wood * run;
        leatherInc += leather * run;
        addYield(x, y, leather * run, 'leather', '#d6a26a');
      } else if (b.type === 'ironmine') {
        const iron = Math.round(PROD.ironmine.iron * lvlMult * scaleMult * jarnToolMult(s, 'ironmine'));
        const run = flow(b, {}, { iron });
        ironInc += iron * run;
        if (iron * run) toolWork = true;
        addYield(x, y, iron * run, 'iron', '#fb923c');
      } else if (b.type === 'smithy') {
        const craft = b.craft || 'tools';
        const iron = Math.max(1, Math.round(PROD.smithy.iron * lvlMult * scale));
        const charcoal = Math.max(1, Math.round(PROD.smithy.charcoal * lvlMult * scale));
        const made = PROD.smithy.out * lvlMult * scaleMult;
        const run = flow(b, { iron, charcoal }, { [craft]: made });
        ironUsed += iron * run;
        charcoalUsed += charcoal * run;
        if (craft === 'weapons') weaponsInc += made * run;
        else if (craft === 'armor') armorInc += made * run;
        else toolsInc += made * run;
        addYield(x, y, made * run, STORE_NAMES[craft], '#cbd5e1');
      // === KRONA-JARN END: COMPUTE ===
      } else if (b.type === 'tavern') {
        const g = Math.round(PROD.tavern.gold * lvlMult * scaleMult);
        goldInc += g;
        addYield(x, y, g, 'gold', '#fbbf24');
      // === KRONA-STAD START: COMPUTE ===
      } else if (b.type === 'brewery') {
        const reqWheat = Math.max(1, Math.round(PROD.brewery.wheat * lvlMult * scale));
        const beer = PROD.brewery.beer * lvlMult * scaleMult;
        const run = flow(b, { wheat: reqWheat }, { beer });
        wheatUsed += reqWheat * run;
        beerInc += beer * run;
        addYield(x, y, beer * run, 'beer', '#b45309');
      } else if (b.type === 'infirmary') {
        infirmCap += PROD.infirmary.people * lvlMult * scale;
        healMult = 0.25;
      } else if (b.type === 'harbor') {
        // bara handel, inget guld
      // === KRONA-STAD END: COMPUTE ===
      } else if (b.type === 'tower') {
        goldExp += TOWER_STATS.upkeep;
      }
    }
  }
  // Hästarna äter oavsett om någon arbetar i stallet
  for (const { b } of goodsPlaces(s).herds) {
    const eats = herdEats(b);
    wheatUsed += eats.wheat;
    applesUsed += eats.apples;
  }
  // Lön: kostar guld per arbetare och ger gladare folk. Tom kassa betyder utebliven lön.
  let wageCost = 0, wageHappy = 0, unpaidWorkers = 0;
  {
    const paid = wagesPaid(s);
    const addWage = (id, n, mult) => {
      const lvl = wageLevel(s, id);
      if (!lvl || !n) return;
      if (!paid) { unpaidWorkers += n; return; }
      wageCost += n * WAGE_LEVELS[lvl].cost * mult;
      wageHappy += n * WAGE_LEVELS[lvl].happy;
    };
    for (const g of JOB_GROUP_DEFS) {
      if (!WAGE_GROUPS.has(g.id)) continue;
      let n = 0;
      for (const t of groupBuildings(s, g)) n += wf.staffed.get(`${t.x},${t.y}`) || 0;
      addWage(g.id, n, 1);
    }
    addWage('soldier', soldierCount(s), SOLDIER_WAGE_MULT);
    happyDelta += wageHappy / Math.max(1, s.pop);
    happyDelta -= 0.5 * Math.min(1, unpaidWorkers / Math.max(1, s.pop));
    goldExp += wageCost;
  }
  // Tjänster och brunnar är lokala: varje bostad får sina egna bidrag (se homeTargets nedan)
  const aura = serviceAuraDeltas(s, wf);

  goldInc *= OUTPUT;
  goldExp *= OUTPUT;
  wheatInc *= OUTPUT;
  woodInc *= OUTPUT;
  stoneInc *= OUTPUT;
  // === KRONA-MAT START: ECON_SCALE ===
  fishInc *= OUTPUT;
  applesInc *= OUTPUT;
  meatInc *= OUTPUT;
  ironInc *= OUTPUT;
  breadInc *= OUTPUT;
  beerInc *= OUTPUT;
  charcoalInc *= OUTPUT;
  toolsInc *= OUTPUT;
  weaponsInc *= OUTPUT;
  armorInc *= OUTPUT;
  wheatUsed *= OUTPUT;
  woodUsed *= OUTPUT;
  ironUsed *= OUTPUT;
  charcoalUsed *= OUTPUT;
  hidesInc *= OUTPUT;
  hidesUsed *= OUTPUT;
  leatherInc *= OUTPUT;
  // === KRONA-MAT END: ECON_SCALE ===
  if ((s.tools || 0) > 0 && toolWork) toolsUsed = 1 / CONFIG.seasonDays;
  yields.sort((a, b) => a.y - b.y || a.x - b.x);

  // Mat, värme och öl räknas hus för hus ur varje skafferi. Borgens folk tar ur borgens lager.
  settleStores(s);
  const B = CONFIG.balance;
  const larders = new Map();
  const usedAtHome = {};
  let castleUsed = {};
  let heatShort = false, dishSum = 0, eaters = 0;
  for (const { b } of aura.perHome) {
    const isCastle = b.type === 'castle';
    const folk = (b.folk || []).length;
    const u = homeUse((isCastle ? b.stock : b.pantry) || {}, folk, season, 1, isCastle);
    larders.set(b, u);
    if (!folk) continue;
    for (const [key, n] of Object.entries(u.used)) usedAtHome[key] = (usedAtHome[key] || 0) + n;
    if (isCastle) castleUsed = u.used;
    heatShort ||= u.cold;
    dishSum += u.dishes * folk;
    eaters += folk;
  }
  const dishes = eaters ? dishSum / eaters : 0;
  breadUsed = usedAtHome.bread || 0;
  applesUsed = applesUsed * OUTPUT + (usedAtHome.apples || 0);
  fishUsed = usedAtHome.fish || 0;
  meatUsed = usedAtHome.meat || 0;
  beerUsed = usedAtHome.beer || 0;
  woodUsed += usedAtHome.wood || 0;
  charcoalUsed += usedAtHome.charcoal || 0;
  const hpNow = s.health == null ? 80 : s.health;
  if (hpNow > 70) happyDelta += 0.25;
  if (hpNow < 40) happyDelta -= 0.5;

  // === BALANS START: TARGETS ===
  // Sjukstugan räcker bara till så många invånare, sedan sjukdom
  // Sjukstugornas bidrag växer jämnt med antalet tills de räcker till alla invånare
  healthDelta += B.infirmaryMax * Math.min(1, infirmCap / Math.max(1, s.pop));
  if (season.id === 'winter') healthDelta -= B.winterCold;
  // Glädje och hälsa närmar sig ett mål i stället för att växa utan tak
  // rawHappy och rawHealth är de globala bidragen (lika för alla). Husets mål lägger till husets egen grundglädje
  // och lokala tjänster, invånarens mål lägger till husets brunn och invånarens konstitution.
  const rawHappy = happyDelta, rawHealth = healthDelta;
  const homeTargets = [];
  let folkSum = 0, joyTargetSum = 0, hpTargetSum = 0;
  for (const ph of aura.perHome) {
    // Skafferiet hör till huset: mat, värme och öl läggs till de lokala bidragen
    const larder = larders.get(ph.b);
    ph.happy += larder.happy;
    ph.health += larder.health;
    ph.parts = { ...ph.parts, ...larder.parts };
    const joyTarget = Math.max(5, Math.min(100, baseJoyOf(ph.b.type) + joyGain(rawHappy + ph.happy)));
    const hpBase = B.healthBase + B.healthScale * (rawHealth + ph.health);
    const folk = (ph.b.folk || []).length;
    homeTargets.push({ x: ph.x, y: ph.y, b: ph.b, joyTarget, hpBase, localHappy: ph.happy, localHealth: ph.health, parts: ph.parts });
    folkSum += folk;
    joyTargetSum += joyTarget * folk;
    hpTargetSum += Math.max(0, Math.min(100, hpBase)) * folk;
  }
  const happyTarget = folkSum ? joyTargetSum / folkSum : Math.max(5, Math.min(100, B.happyBase + joyGain(rawHappy + aura.happy)));
  const healthTarget = folkSum ? hpTargetSum / folkSum : Math.max(0, Math.min(100, B.healthBase + B.healthScale * (rawHealth + aura.health)));
  // Förändring per dag för menyn: medelvärdet mot medelmålet
  happyDelta = (happyTarget - (s.happiness ?? 70)) * B.happyRate;
  healthDelta = (healthTarget - hpNow) * B.healthRate;
  // === BALANS END: TARGETS ===

  const value = {
    season,
    tax,
    taxGold: Math.round(taxGold * OUTPUT),
    yields,
    goldNet: goldInc - goldExp,
    goldInc,
    goldExp,
    wageExp: wageCost * OUTPUT,
    unpaidWorkers,
    wheatNet: wheatInc - wheatUsed,
    wheatInc,
    wheatUsed,
    breadNet: breadInc - breadUsed,
    breadInc,
    breadUsed,
    woodInc,
    woodUsed,
    woodNet: woodInc - woodUsed,
    stoneInc,
    beerNet: beerInc - beerUsed,
    beerInc,
    beerUsed,
    ironInc,
    ironUsed,
    ironNet: ironInc - ironUsed,
    charcoalInc,
    charcoalUsed,
    charcoalNet: charcoalInc - charcoalUsed,
    toolsInc,
    toolsUsed,
    toolsNet: toolsInc - toolsUsed,
    weaponsInc,
    armorInc,
    hidesInc,
    hidesUsed,
    hidesNet: hidesInc - hidesUsed,
    leatherInc,
    leatherUsed: usedAtHome.leather || 0,
    leatherNet: leatherInc - (usedAtHome.leather || 0),
    happyDelta,
    happyTarget, healthTarget, rawHappy, rawHealth, heatShort, homeTargets,
    flows, castleUsed,
    idle,
    staffed: wf.staffed,
    // === KRONA-MAT START: ECON_RETURN ===
    fishInc, applesInc, meatInc,
    fishUsed, applesUsed, meatUsed,
    fishNet: fishInc - fishUsed,
    applesNet: applesInc - applesUsed,
    meatNet: meatInc - meatUsed,
    healthDelta,
    healMult,
    dishes
    // === KRONA-MAT END: ECON_RETURN ===
  };
  econMemo = { s, turn: s.turn, at: now, value };
  return value;
}

function canAfford(cost) {
  if (!cost) return true;
  if (state && state.dev) return true;
  // === KRONA-MAT START: CAN_AFFORD ===
  for (const [key, n] of Object.entries(cost)) {
    if (n && (state[key] || 0) + pileGoods(key) < n) return false;
  }
  return true;
  // === KRONA-MAT END: CAN_AFFORD ===
}

// at är byggplatsen: då tas trä och sten från det närmaste stället. Svarar varifrån det mesta kom.
function payCost(cost, at = null) {
  if (!cost) return null;
  if (state && state.dev) return null; // developer mode: allt är gratis
  let from = null;
  // === KRONA-MAT START: PAY_COST ===
  for (const [key, n] of Object.entries(cost)) {
    if (!n) continue;
    if (PILE_PAY.includes(key)) from = takeForBuild(key, n, at) || from;
    else state[key] = (state[key] || 0) - n;
  }
  return from;
  // === KRONA-MAT END: PAY_COST ===
}

const TERRAIN_NAMES = { grass: 'grass', forest: 'forest', mountain: 'mountain', sand: 'beach', water: 'water',
  // === KRONA-JARN START: TERRAIN_NAMES ===
  ironhill: 'iron hill'
  // === KRONA-JARN END: TERRAIN_NAMES ===
};
const BLOCKED_TERRAIN = ['water', 'mountain', 'forest', 'bridge',
  // === KRONA-JARN START: BLOCKED ===
  'ironhill'
  // === KRONA-JARN END: BLOCKED ===
];
const CLEARING = {
  forest: { button: 'Clear forest', note: `A villager fells and carries home ${CONFIG.forestWood} wood. The forest will not grow back.` },
  mountain: { button: `Blast mountain (${CONFIG.mountainCost} gold)`, note: 'The mountain is removed permanently.' },
  // === KRONA-JARN START: CLEARING ===
  ironhill: { button: `Blast iron hill (${CONFIG.mountainCost} gold)`, note: 'The iron hill is removed permanently.' }
  // === KRONA-JARN END: CLEARING ===
};
const isRock = t => t && (t.terrain === 'mountain' || t.terrain === 'ironhill');

function hasTerrainNeighbor(x, y, kind) {
  return neighbors(x, y).some(nb => nb.terrain === kind);
}
function tilesInChebyshev(x, y, range, s = state) {
  const out = [];
  if (!s?.tiles) return out;
  const n = s.tiles.length;
  const r = range | 0;
  for (let ty = Math.max(0, y - r); ty <= Math.min(n - 1, y + r); ty++) {
    for (let tx = Math.max(0, x - r); tx <= Math.min(n - 1, x + r); tx++) {
      if (Math.max(Math.abs(tx - x), Math.abs(ty - y)) > r) continue;
      out.push(s.tiles[ty][tx]);
    }
  }
  return out;
}
// Rutorna som väderkvarnen når: en kvadrat runt den, utan kvarnens egen ruta.
// Avståndet är lika åt båda hållen, så åkern hittar sina kvarnar med samma funktion.
function millReach(x, y, s = state) {
  return tilesInChebyshev(x, y, CONFIG.millRange, s).filter(t => t.x !== x || t.y !== y);
}
const builtNear = (t, type) => t.building?.type === type && !t.building.build;
function hasTerrainInRange(x, y, kind, range = CONFIG.lumberRange) {
  return tilesInChebyshev(x, y, range).some(t => t.terrain === kind);
}

// Hur många rutor byggnaden tar (bredd, djup). Vriden ett kvarts varv byter de plats.
function sizeOf(type, rot = 0) {
  const [w, h] = BUILD_DEFS[type]?.size || [1, 1];
  return rot & 1 ? [h, w] : [w, h];
}
function footprint(x, y, type, rot) {
  const [w, h] = sizeOf(type, rot);
  const cells = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) cells.push([x + dx, y + dy]);
  return cells;
}
// Alla rutor i en stor byggnad pekar på hörnrutan där byggnaden finns
function anchorOf(x, y) {
  const b = state?.tiles[y]?.[x]?.building;
  return b?.type === 'part' ? { x: b.at.x, y: b.at.y } : { x, y };
}
// De boende flyttar till andra bostäder med plats, annars flyttar de ut. Ger hur många som lämnade riket.
function rehouseFolk(b) {
  if (!b.folk?.length) return 0;
  const homes = homeListOf(state);
  let left = 0;
  for (const r of b.folk) {
    const to = bestHomeWithRoom(state, homes);
    if (to) to.b.folk.push(r);
    else left++;
  }
  b.folk = [];
  syncPop(state, homes);
  if (!homes.length) state.pop = 0;
  trimUnits(state);
  rebuildVillagers(state);
  return left;
}
function removeBuildingAt(x, y) {
  const b = state.tiles[y][x].building;
  if (!b) return;
  for (const [px, py] of footprint(x, y, b.type, b.rot)) state.tiles[py][px].building = null;
  rescueStock(b, { x, y });
  rehouseFolk(b);
  bumpRaidWalk();
  // Rivs vägen på en bro försvinner bron
  const t = state.tiles[y][x];
  if (t.terrain === 'bridge') {
    t.terrain = 'water';
    walkCache.delete(state.tiles);
    evacuateTile(x, y);
  }
}
// Närmaste ruta runt (x, y) som uppfyller ok, i ringar utåt
function nearestTileWhere(x, y, ok, maxR = 10) {
  for (let r = 1; r <= maxR; r++) {
    let best = null, bestD = Infinity;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const t = state.tiles[y + dy]?.[x + dx];
      if (!t || !ok(t)) continue;
      const d = Math.hypot(dx, dy);
      if (d < bestD) { best = t; bestD = d; }
    }
    if (best) return best;
  }
  return null;
}
// Rivs en bro hoppar alla som står på den i land i stället för att hamna i vattnet
function evacuateTile(x, y) {
  for (const o of [...(state.units || []), ...(state.enemies || [])]) {
    if (o.x !== x || o.y !== y) continue;
    const to = nearestTileWhere(x, y, t => canStandOn(t) && !isWading(t));
    if (!to) continue;
    Object.assign(o, { x: to.x, y: to.y, fx: to.x, fy: to.y, mt: 0, md: 0 });
  }
  const dry = t => !isWading(t) && !blockedTerrain(t) && (!t.building || isPassage(t.building.type));
  for (const v of villagers) {
    const onIt = Math.floor(v.gx) === x && Math.floor(v.gy) === y;
    // Den som var på väg över bron väljer en ny väg
    if (!onIt && (v.path || []).some(p => Math.floor(p.x) === x && Math.floor(p.y) === y)) {
      Object.assign(v, { path: [], mode: 'new', wait: 0.3 });
      continue;
    }
    if (!onIt) continue;
    const to = nearestTileWhere(x, y, dry);
    if (!to) continue;
    Object.assign(v, { gx: to.x + 0.5, gy: to.y + 0.5, path: [], mode: 'new', wait: 0.3 });
  }
}
// En byggnad som redan står vrids ett halvt varv om den är avlång, så att den ligger kvar på sina rutor
function rotatePlaced(b) {
  const [w, h] = sizeOf(b.type);
  b.rot = ((b.rot || 0) + (w === h ? 1 : 2)) & 3;
}

// ---------- Grunt och djupt vatten ----------
// Vatten högst två rutor från land är grunt, och bara där går det att bygga broar. Floder är alltid grunda.
const SHALLOW_REACH = 2;
const depthCache = new WeakMap();
function isDeep(t, s = state) {
  if (!t || t.terrain !== 'water') return false;
  // Floder går alltid att bygga bro över, hur breda de än är
  if (t.river) return false;
  let shallow = depthCache.get(s.tiles);
  if (!shallow) {
    shallow = new Set();
    // Utgår från riktigt land, så att en bro inte gör vattnet bortom den grunt
    // och räknar vallgraven som land, så att djupet i havet inte ändras när man gräver
    let edge = s.tiles.flat().filter(l => l.moat || (l.terrain !== 'water' && l.terrain !== 'bridge'));
    for (let d = 0; d < SHALLOW_REACH; d++) {
      const next = [];
      for (const from of edge) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const w = s.tiles[from.y + dy]?.[from.x + dx];
          if (!w || (w.terrain !== 'water' && w.terrain !== 'bridge') || shallow.has(w)) continue;
          shallow.add(w);
          next.push(w);
        }
      }
      edge = next;
    }
    depthCache.set(s.tiles, shallow);
  }
  return !shallow.has(t);
}
// Den som står här vadar. En bro under bygge räknas också som vatten.
const isWading = t => t?.terrain === 'water';
// Hav, sjö eller flod. I vallgraven går det inte att fiska eller lägga till, och den vattnar inga åkrar.
const isOpenWater = t => Boolean(t && !t.moat && (t.terrain === 'water' || t.terrain === 'bridge'));
const BRIDGE_COST = { wood: 3 };
const STONE_BRIDGE_COST = { gold: 1, stone: 3 };
const isRoadBuild = id => id === 'road' || id === 'stoneroad';
// Väg på vatten blir en bro och kostar mer
function costFor(buildId, tile) {
  if (isRoadBuild(buildId) && tile?.terrain === 'water') {
    return buildId === 'stoneroad' ? STONE_BRIDGE_COST : BRIDGE_COST;
  }
  return BUILD_DEFS[buildId].cost;
}

function castleCellOk(t) {
  if (!t || t.building) return false;
  return t.terrain !== 'water' && t.terrain !== 'bridge' && t.terrain !== 'mountain' && t.terrain !== 'ironhill';
}

// Hur långt från närmaste väg eller borg man får bygga (rutor, i fyra riktningar). Vägar och broar är undantagna.
const BUILD_RANGE = 12;
function tooFarFromRoad(def, tile) {
  if (!state || !state.castle || !def || tile?.x === undefined) return false;
  if (def.id === 'castle' || isRoadBuild(def.id)) return false;
  for (let dy = -BUILD_RANGE; dy <= BUILD_RANGE; dy++) {
    const rest = BUILD_RANGE - Math.abs(dy);
    const row = state.tiles[tile.y + dy];
    if (!row) continue;
    for (let dx = -rest; dx <= rest; dx++) {
      const b = row[tile.x + dx]?.building;
      if (b && (isPassage(b.type) || b.type === 'castle')) return false;
    }
  }
  return true;
}
// Ett berg (sammanhängande berg och järnberg) har plats för högst så här många gruvor runt sig
const MINES_PER_HILL = 2;
const MINE_TYPES = ['quarry', 'ironmine'];
function rockCluster(x, y, s = state) {
  const start = s.tiles[y]?.[x];
  if (!isRock(start)) return [];
  const seen = new Set([start]);
  const queue = [start];
  for (let i = 0; i < queue.length && queue.length < 600; i++) {
    const t = queue[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nb = s.tiles[t.y + dy]?.[t.x + dx];
      if (nb && !seen.has(nb) && isRock(nb)) { seen.add(nb); queue.push(nb); }
    }
  }
  return queue;
}
function minesAroundCluster(cluster, s = state) {
  const mines = new Set();
  for (const t of cluster) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nb = s.tiles[t.y + dy]?.[t.x + dx];
      if (nb?.building && MINE_TYPES.includes(nb.building.type)) mines.add(nb);
    }
  }
  return mines.size;
}
// Sant om någon av bergen intill rutan redan har fullt med gruvor
function hillFull(x, y, s = state) {
  if (!s?.tiles) return false;
  const done = new Set();
  for (const nb of [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => s.tiles[y + dy]?.[x + dx])) {
    if (!isRock(nb) || done.has(nb)) continue;
    const cluster = rockCluster(nb.x, nb.y, s);
    for (const t of cluster) done.add(t);
    if (minesAroundCluster(cluster, s) >= MINES_PER_HILL) return true;
  }
  return false;
}
function canBuildOn(def, tile) {
  // Första borgen får stå var som helst på land, även skog
  if (def?.id === 'castle') {
    if (!state || state.castle) return false;
    if (!tile) return false;
    if (tile.x === undefined) return castleCellOk(tile);
    const cells = footprint(tile.x, tile.y, 'castle', pendingBuildRot);
    const landOk = cells.every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return castleCellOk(t) && !enemyAt(x, y);
    });
    if (!landOk) return false;
    const mid = Math.floor(CONFIG.gridSize / 2);
    return floodDistances(mid, mid)[tile.y][tile.x] !== Infinity;
  }
  if (tile?.chop) return false;
  if (def?.id === 'stoneroad' && isWoodRoad(tile) && !(state && enemyAt(tile.x, tile.y))) return true;
  if (def?.id === 'gate' && canBecomeGate(tile) && !(state && enemyAt(tile.x, tile.y))) return true;
  if (def?.id === 'moat' && tile.terrain !== 'grass') return false;
  if (isRoadBuild(def?.id) && state && tile.terrain === 'water') {
    // En bro måste börja vid land och byggs sedan ruta för ruta ut över vattnet
    return !tile.building && !isDeep(tile) && !enemyAt(tile.x, tile.y)
      && neighbors(tile.x, tile.y).some(nb => nb.terrain !== 'water' || nb.building?.type === 'road');
  }
  if (!def || tile.building || BLOCKED_TERRAIN.includes(tile.terrain)) return false;
  if (state && enemyAt(tile.x, tile.y)) return false;
  if (tooFarFromRoad(def, tile)) return false;
  // === KRONA-STAD START: CAN_BUILD ===
  if (def.id === 'harbor') {
    if (!state || tile.x === undefined) return !tile.building && !BLOCKED_TERRAIN.includes(tile.terrain);
    const cells = footprint(tile.x, tile.y, def.id, pendingBuildRot);
    const landOk = cells.every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return t && !t.building && !t.chop && !BLOCKED_TERRAIN.includes(t.terrain) && !enemyAt(x, y);
    });
    const waterOk = cells.some(([x, y]) => neighbors(x, y).some(isOpenWater));
    return landOk && waterOk;
  }
  // === KRONA-STAD END: CAN_BUILD ===
  if (def.size && state && tile.x !== undefined) {
    const cellsOk = footprint(tile.x, tile.y, def.id, pendingBuildRot).every(([x, y]) => {
      const t = state.tiles[y]?.[x];
      return t && !t.building && !t.chop && !BLOCKED_TERRAIN.includes(t.terrain) && !enemyAt(x, y);
    });
    if (!cellsOk) return false;
    return true;
  }
  if (def.id === 'quarry' && !hasTerrainNeighbor(tile.x, tile.y, 'mountain')) return false;
  if (def.id === 'lumber' && !hasTerrainInRange(tile.x, tile.y, 'forest')) return false;
  // === KRONA-MAT START: CAN_BUILD ===
  if (def.id === 'fishery' && !neighbors(tile.x, tile.y).some(isOpenWater)) return false;
  // === KRONA-MAT END: CAN_BUILD ===
  // === KRONA-JARN START: CAN_BUILD ===
  if (def.id === 'ironmine' && !hasTerrainNeighbor(tile.x, tile.y, 'ironhill')) return false;
  // === KRONA-JARN END: CAN_BUILD ===
  if (MINE_TYPES.includes(def.id) && state && tile.x !== undefined && hillFull(tile.x, tile.y)) return false;
  return true;
}

function plantSites(s = state) {
  return s.tiles.flat().filter(t => t.sprout && t.sprout.planted === false && !t.building);
}
function chopSites(s = state) {
  return s.tiles.flat().filter(t => t.chop).sort((a, b) => a.chop.n - b.chop.n);
}
function canPlantForest(t) {
  return Boolean(t && !t.building && !t.chop && !t.sprout && t.terrain === 'grass');
}
function lumberPatch(s, mx, my) {
  const tiles = tilesInChebyshev(mx, my, CONFIG.lumberRange, s);
  let plantable = 0, forest = 0;
  for (const t of tiles) {
    if (t.building || t.terrain === 'water' || t.terrain === 'bridge' || t.terrain === 'mountain' || t.terrain === 'ironhill') continue;
    plantable++;
    if (t.terrain === 'forest' || t.sprout) forest++;
  }
  return { tiles, plantable, forest, share: plantable ? forest / plantable : 1 };
}
function forestNeighborCount(t) {
  let n = 0;
  for (const nb of neighbors(t.x, t.y)) if (nb.terrain === 'forest' || nb.sprout) n++;
  return n;
}
function pickPlantTile(s, mx, my, avoid) {
  const patch = lumberPatch(s, mx, my);
  if (patch.share >= CONFIG.lumberForestCap) return null;
  const cands = [];
  for (const t of patch.tiles) {
    if (!canPlantForest(t) || t === avoid) continue;
    // Aldrig intill byggnader
    if (neighbors(t.x, t.y).some(nb => nb.building)) continue;
    // Skötselskog: ny skog växer upp i lundar. Närmast den fällda platsen och intill träd som redan står.
    const near = forestNeighborCount(t);
    const dFelled = avoid ? Math.max(Math.abs(t.x - avoid.x), Math.abs(t.y - avoid.y)) : 3;
    const score = near * 3 - dFelled * 2.5 + Math.random() * 3;
    cands.push({ t, score });
  }
  cands.sort((a, b) => b.score - a.score);
  return cands.length ? cands[0].t : null;
}
function startSprout(t) {
  t.sprout = { work: CONFIG.lumberPlantWork, workLeft: CONFIG.lumberPlantWork, planted: false, dig: CONFIG.lumberDigWork };
}
function millReplant(s, mx, my, felled) {
  const mill = s.tiles[my]?.[mx]?.building;
  if (!mill || mill.type !== 'lumber' || mill.build || lumberModeOf(mill) === 'clear') return;
  const spot = pickPlantTile(s, mx, my, felled);
  if (spot) startSprout(spot);
}
function finishSprout(t) {
  delete t.sprout;
  if (t.building || t.terrain !== 'grass') return;
  t.terrain = 'forest';
}
function updateSprouts(dt) {
  if (!state || dt <= 0) return;
  for (const row of state.tiles) {
    for (const t of row) {
      if (!t.sprout || t.sprout.planted === false) continue;
      t.sprout.workLeft -= dt;
      if (t.sprout.workLeft <= 0) finishSprout(t);
    }
  }
}
function millChopWood(b) {
  const base = CONFIG.forestWood;
  return lumberModeOf(b) === 'clear' ? Math.round(base * CONFIG.lumberClearMult) : base;
}
function ensureAutoChopForMill(s, millTile, want) {
  const mx = millTile.x, my = millTile.y;
  const mill = millTile.building;
  const mine = t => t.chop?.auto && t.chop.millX === mx && t.chop.millY === my;
  if (want <= 0 || pileFull(mill)) {
    for (const t of chopSites(s)) {
      if (mine(t) && t.chop.workLeft === t.chop.work) delete t.chop;
    }
    return;
  }
  const marked = chopSites(s).filter(mine);
  if (marked.length >= want) return;
  const cands = [];
  for (const t of tilesInChebyshev(mx, my, CONFIG.lumberRange, s)) {
    if (t.terrain !== 'forest' || t.building || t.chop) continue;
    // Avverka lundvis: fortsätt där man redan huggit, ta hellre träd mitt i en lund än enstaka kantträd
    const d = Math.max(Math.abs(t.x - mx), Math.abs(t.y - my));
    const fn = forestNeighborCount(t);
    const recent = marked.some(m => Math.max(Math.abs(m.x - t.x), Math.abs(m.y - t.y)) <= 2) ? -3 : 0;
    cands.push({ t, d: d * 0.5 + Math.random() * 6 - fn * 1.2 + recent });
  }
  cands.sort((a, b) => a.d - b.d);
  for (const { t } of cands) {
    if (marked.length >= want) break;
    s.buildCount = (s.buildCount || 0) + 1;
    t.chop = { n: s.buildCount, wood: millChopWood(mill), work: 8, workLeft: 8, auto: true, millX: mx, millY: my };
    marked.push(t);
  }
}
function laborN(t) {
  return t.building?.build?.n ?? t.chop?.n ?? 0;
}
function laborSites(s = state) {
  return [...buildSites(s), ...chopSites(s)].sort((a, b) => laborN(a) - laborN(b));
}
function startChop(x, y) {
  const tile = state.tiles[y]?.[x];
  if (!tile || tile.building || tile.terrain !== 'forest' || tile.chop) return false;
  state.buildCount = (state.buildCount || 0) + 1;
  tile.chop = { n: state.buildCount, wood: CONFIG.forestWood, work: 8, workLeft: 8 };
  rebuildVillagers(state);
  if (simQuiet) return true;
  spawnFloatingText(x, y, 'Clearing', '#fdba74');
  sound.click();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function finishChop(t) {
  const wood = t.chop?.wood || CONFIG.forestWood;
  const millX = t.chop?.millX, millY = t.chop?.millY;
  const auto = Boolean(t.chop?.auto);
  delete t.chop;
  if (t.terrain === 'forest') t.terrain = 'grass';
  // Skogshuggarens egna träd hamnar i traven vid stugan, det du själv markerat går till lagret
  const mill = auto && state.tiles[millY]?.[millX]?.building;
  let got = wood;
  if (mill?.type === 'lumber' && !mill.build) {
    got = Math.min(wood, Math.max(0, Math.floor(outCap(mill) - sumGoods(outOf(mill)))));
    mill.out.wood = (mill.out.wood || 0) + got;
  } else got = addGoods('wood', wood, t);
  if (auto && millX != null) millReplant(state, millX, millY, t);
  rebuildVillagers(state);
  if (simQuiet) return;
  spawnBurst(t.x, t.y, '#d6d3d1', 12);
  spawnFloatingText(t.x, t.y, got ? `+${got} wood` : 'Full', '#fdba74');
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function chopProgress(c) {
  if (!c) return 0;
  return Math.max(0, Math.min(1, 1 - c.workLeft / (c.work || 8)));
}
function chopStatus(t) {
  const hands = villagers.filter(v => v.job === `chop:${t.x},${t.y}`);
  if (!hands.length) return 'Waiting for an idle villager';
  const v = hands[0];
  if (v.carry === 'wood') return 'Carrying wood to storage';
  if (v.mode === 'atWork') return 'Clearing the forest';
  return 'Walking to the forest';
}
function clearTerrain(x, y) {
  const tile = state.tiles[y][x];
  if (tile.building) return false;
  if (tile.terrain === 'forest') return startChop(x, y);
  if (!isRock(tile)) return false;
  if (state.gold < CONFIG.mountainCost) {
    showToast('Not enough gold');
    return false;
  }
  state.gold -= CONFIG.mountainCost;
  spawnFloatingText(x, y, `-${CONFIG.mountainCost} gold`, '#fbbf24');
  tile.terrain = 'grass';
  spawnBurst(x, y, '#d6d3d1', 18);
  sound.build();
  saveGame(true);
  updateUI();
  return true;
}

function canRotateType(type) {
  return Boolean(type) && !isPassage(type) && !isWallType(type) && type !== 'moat' && type !== 'part';
}

function buildingYaw(rot) {
  return ((rot || 0) & 3) * Math.PI / 2;
}

const FACING = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // åt vilket håll framsidan pekar vid vridning 0–3
// Stenbrott och järngruva har ryggen mot sitt berg, och helst en väg framför sig
const MINE_ROCK = { quarry: 'mountain', ironmine: 'ironhill' };
function mineRot(type, x, y) {
  const was = pendingBuildRot;
  let best = was, most = 0;
  for (const rot of [was, was ^ 2, was ^ 1, was ^ 3]) {
    const [dx, dy] = FACING[rot];
    if (state.tiles[y - dy]?.[x - dx]?.terrain !== MINE_ROCK[type]) continue;
    const front = state.tiles[y + dy]?.[x + dx];
    const score = front?.building && isPassage(front.building.type) ? 3 : front && !isRock(front) ? 2 : 1;
    if (score > most) { best = rot; most = score; }
  }
  return best;
}
// Husen i STREET_FRONT vänder fasaden mot vägen. Ger vridningen med mest väg framför sig, eller den man redan har.
// Med sameCells prövas bara vridningar som täcker samma rutor.
function streetRot(type, x, y, sameCells = false) {
  const was = pendingBuildRot;
  if (!buildTurned && MINE_ROCK[type]) return mineRot(type, x, y);
  if (buildTurned || !STREET_FRONT[type]) return was;
  const [w, h] = sizeOf(type, was);
  let best = was, most = 0;
  for (const rot of [was, was ^ 2, was ^ 1, was ^ 3]) {
    const [rw, rh] = sizeOf(type, rot);
    if (sameCells && (rw !== w || rh !== h)) continue;
    const [dx, dy] = FACING[rot];
    const roads = footprint(x, y, type, rot).filter(([cx, cy]) => {
      const b = state.tiles[cy + dy]?.[cx + dx]?.building;
      return b && isPassage(b.type);
    }).length / (dx ? rh : rw);
    if (roads <= most) continue;
    pendingBuildRot = rot; // canBuildOn räknar med den vridning som är vald
    const fits = sameCells || canBuildOn(BUILD_DEFS[type], state.tiles[y][x]);
    pendingBuildRot = was;
    if (fits) { best = rot; most = roads; }
  }
  return best;
}
// Välj rutan för huset man håller på att placera
function pickBuildTile(x, y) {
  pendingBuildTile = { x, y };
  pendingBuildRot = streetRot(selectedBuildId, x, y);
}

function rotateWithR() {
  if (!state) return;
  if (selectedBuildId) {
    if (canRotateType(selectedBuildId)) {
      pendingBuildRot = (pendingBuildRot + 1) & 3;
      buildTurned = true;
      sound.click();
      renderPlacePanel();
    }
    return;
  }
  const tiles = selectedTiles.length
    ? selectedTiles
    : (selectedInspectTile ? [selectedInspectTile] : []);
  let turned = 0;
  for (const pos of tiles) {
    const b = state.tiles[pos.y]?.[pos.x]?.building;
    if (!b || !canRotateType(b.type)) continue;
    rotatePlaced(b);
    turned += 1;
  }
  if (turned) {
    sound.click();
    saveGame(true);
  }
}

function findVacateTile(ox, oy) {
  const origin = state.tiles[oy]?.[ox];
  if (!origin) return null;
  const seen = new Set([`${ox},${oy}`]);
  const queue = [origin];
  while (queue.length) {
    const t = queue.shift();
    for (const nb of neighbors(t.x, t.y)) {
      const k = `${nb.x},${nb.y}`;
      if (seen.has(k)) continue;
      seen.add(k);
      if (canStandOn(nb) && !isWading(nb)) return nb;
      if (nb.terrain !== 'water' && nb.terrain !== 'mountain' && nb.terrain !== 'ironhill') queue.push(nb);
    }
  }
  return null;
}

function vacateUnitsForBuild(x, y) {
  for (const u of state.units || []) {
    if (u.dest && u.dest.x === x && u.dest.y === y) u.dest = null;
  }
  const u = unitAt(x, y);
  if (!u) return;
  const spot = findVacateTile(x, y);
  if (!spot) return;
  moveTo(u, spot.x, spot.y, (spot.building ? 0.5 : 1) / unitSpeed(u));
}

function isWoodRoad(tile) {
  const b = tile?.building;
  return Boolean(b && b.type === 'road' && (b.level || 1) < 2 && !b.build);
}
// En färdig väg eller mur kan göras om till port
function canBecomeGate(tile) {
  const b = tile?.building;
  if (!b || b.build || tile.terrain === 'water' || tile.terrain === 'bridge') return false;
  return b.type === 'road' || isWallType(b.type);
}
// Åt vilket håll porten släpper igenom: 0 längs y, 1 längs x. Den ställer sig efter murarna och vägen runt den.
function gateAxis(x, y) {
  const at = (dx, dy) => state?.tiles[y + dy]?.[x + dx]?.building?.type;
  const count = (dx, dy, ok) => [-1, 1].filter(k => ok(at(dx * k, dy * k))).length;
  const wall = type => isWallType(type) || type === 'tower' || type === 'gate';
  const road = type => type === 'road';
  return 2 * (count(0, 1, wall) - count(1, 0, wall)) + count(1, 0, road) - count(0, 1, road) > 0 ? 1 : 0;
}
// Vallgrav: marken blir grunt vatten som går att vada i och bygga bro över, precis som en flod
function digMoat(t) {
  Object.assign(t, { building: null, terrain: 'water', river: true, moat: true });
  walkCache.delete(state.tiles);
  bumpRaidWalk();
}
const MOAT_FILL_COST = { gold: 1 };
function fillMoat(x, y) {
  const t = state.tiles[y]?.[x];
  if (!t?.moat || t.terrain !== 'water' || t.building) return false;
  if (!canAfford(MOAT_FILL_COST)) {
    showToast('Not enough gold');
    return false;
  }
  payCost(MOAT_FILL_COST);
  t.terrain = 'grass';
  delete t.river;
  delete t.moat;
  walkCache.delete(state.tiles);
  bumpRaidWalk();
  if (simQuiet) return true;
  spawnBurst(x, y, '#9a6a38', 14);
  sound.build();
  saveGame(true);
  updateUI();
  return true;
}
function placeBuilding(x, y, buildId) {
  const def = BUILD_DEFS[buildId];
  const tile = state.tiles[y][x];
  if (!canBuildOn(def, tile)) {
    showToast(tooFarFromRoad(def, tile) ? `Too far from a road or the keep (max ${BUILD_RANGE} tiles)` : 'Cannot build here');
    return false;
  }
  if (buildId === 'stoneroad' && isWoodRoad(tile)) {
    const cost = upgradeCost(tile.building);
    if (!canAfford(cost)) {
      showToast('Not enough resources');
      return false;
    }
    payCost(cost);
    const b = tile.building;
    b.level = 2;
    b.maxHp = Math.round(BUILD_DEFS.road.maxHp * 1.35);
    b.hp = b.maxHp;
    bumpRaidWalk();
    if (simQuiet) return true;
    spawnBurst(x, y, '#fbbf24', 14);
    spawnFloatingText(x, y, 'Stone Road', '#fde047');
    sound.build();
    saveGame(true);
    updateUI();
    return true;
  }
  const cost = costFor(buildId, tile);
  if (!canAfford(cost)) {
    showToast('Not enough resources');
    return false;
  }

  let rot = canRotateType(buildId) ? streetRot(buildId, x, y, true) : 0;
  // Fiskeläget har bryggan åt ett håll och vänder sig mot vattnet om den vridning man har inte redan gör det
  if (buildId === 'fishery') {
    const wet = r => {
      const nb = state.tiles[y + FACING[r][1]]?.[x + FACING[r][0]];
      return isOpenWater(nb);
    };
    if (!wet(rot)) rot = [0, 1, 2, 3].find(wet) ?? rot;
  }
  const cells = footprint(x, y, buildId, rot);
  if (buildId === 'castle') {
    for (const [px, py] of cells) {
      const t = state.tiles[py][px];
      if (t.terrain === 'forest') t.terrain = 'grass';
      t.chop = null;
      t.sprout = null;
    }
  }
  // Soldater flyttar undan innan rutorna blir upptagna
  if (!simQuiet && buildId !== 'gate') for (const [px, py] of cells) vacateUnitsForBuild(px, py);
  const src = payCost(cost, { x, y });
  bumpRaidWalk();
  const was = tile.building; // porten kan ersätta en väg eller mur
  tile.building = {
    type: buildId,
    level: 1,
    hp: def.maxHp,
    maxHp: def.maxHp,
    rot
  };
  if (buildId === 'stoneroad') {
    tile.building.type = 'road';
    tile.building.level = 2;
    tile.building.maxHp = Math.round(BUILD_DEFS.road.maxHp * 1.35);
    tile.building.hp = tile.building.maxHp;
  }
  // === KRONA-JARN START: PLACE_CRAFT ===
  if (buildId === 'smithy') tile.building.craft = 'tools';
  if (buildId === 'lumber') tile.building.lumberMode = 'cycle';
  // === KRONA-JARN END: PLACE_CRAFT ===
  for (const [px, py] of cells) {
    const cell = state.tiles[py][px];
    if (cell.sprout) delete cell.sprout;
  }
  for (const [px, py] of cells.slice(1)) state.tiles[py][px].building = { type: 'part', at: { x, y }, level: 1, hp: 1, maxHp: 1 };
  // Borgen står direkt, allt annat måste byggas
  if (buildId !== 'castle') tile.building.build = newConstruction(x, y, buildId, src);
  if (was) tile.building.build.was = was;

  if (buildId === 'castle') {
    state.castle = { x, y };
    if (!simQuiet) {
      selectedBuildId = null;
      pendingBuildTile = null;
      renderPlacePanel();
    }
  }
  recalcPop(state);
  rebuildVillagers(state);
  if (simQuiet) return true;
  selectedInspectTile = { x, y };
  spawnBurst(x, y, '#4ade80', 16);
  spawnFloatingText(x, y, `${def.name}`, '#86efac');
  sound.build();
  saveGame(true);
  updateUI();
  showToast(buildId === 'castle'
    ? 'Keep placed. Clear forest for wood, then build a wheat field and cottage.'
    : buildId === 'moat' ? 'Moat started. Villagers are digging.'
    : `${def.name} started. Villagers are carrying materials.`);
  return true;
}
// ---------- Tid: år med fyra årstider ----------
// Spelet räknar i små steg, men spelaren ser bara år och årstider
const perSeason = v => Math.round(v * CONFIG.seasonDays);
const harvestOf = (kind, season) => CONFIG.harvest[kind][season.id];
// All produktion, mat och sold går genom samma ratt. Lägre tal = långsammare spel.
const OUTPUT = 0.35;
// ---------- Produktion: grundtal per dag före OUTPUT och skördekurva ----------
// BALANS: ändra här. Ekonomin, rutan för byggnaden och byggmenyn läser alla härifrån.
const PROD = {
  farm:      { wheat: 4, millBonus: 3, waterBonus: 2, wellBonus: 2 },
  mill:      { wheat: 2, perFarm: 2 },
  bakery:    { wheat: 15, bread: 28 },
  brewery:   { wheat: 5, beer: 4 },
  fishery:   { fish: 4 },
  orchard:   { apples: 4 },
  pasture:   { meat: 2, wheat: 1.5, happy: 0.3 }, // fåren äter vete året om, hungriga får ger mindre kött
  cowpasture: { meat: 2, hides: 1, wheat: 2.5 },
  tannery:   { hides: 2, wood: 1, leather: 2 }, // två kohagar räcker till ett garveri
  lumber:    { wood: 4 },
  quarry:    { stone: 3 },
  charcoal:  { wood: 4, charcoal: 3 },
  ironmine:  { iron: 2 },
  smithy:    { iron: 2, charcoal: 2, out: 2 },
  tavern:    { gold: 5 },
  manor:     { gold: 4 },
  infirmary: { people: 45 } // så många invånare räcker en sjukstuga till
};
const avgHarvest = kind => CONFIG.seasons.reduce((n, se) => n + harvestOf(kind, se), 0) / CONFIG.seasons.length;
const goods = v => perSeason(v * OUTPUT);
const yearOf = turn => Math.floor((turn - 1) / (CONFIG.seasonDays * CONFIG.seasons.length)) + 1;

// ---------- Lager: varje resurs har ett tak ----------
// Borgen är ett litet lager för allt. Guldet ryms mest i skattkammaren (900).
const STORE_CAP = {
  castle:    { gold: 150, wood: 120, stone: 120, wheat: 120, bread: 120,
    fish: 120, apples: 120, meat: 120, beer: 120,
    iron: 120, charcoal: 120, tools: 120, weapons: 120, armor: 120, hides: 120, leather: 120
  },
  treasury:  { gold: 900 },
  warehouse: { wood: 180, stone: 180, iron: 180, charcoal: 180, tools: 180, weapons: 180, armor: 180, hides: 180, leather: 180 },
  granary:   { wheat: 180, bread: 180, fish: 180, apples: 180, meat: 180, beer: 180 },
  // === NYA-BYGGNADER START: STORE_CAP ===
  bigwarehouse: { wood: 480, stone: 480, iron: 480, charcoal: 480, tools: 480, weapons: 480, armor: 480, hides: 480, leather: 480 },
  biggranary:   { wheat: 480, bread: 480, fish: 480, apples: 480, meat: 480, beer: 480 },
  // Bevarande lager: det som ligger här surnar inte (se spoilFresh)
  smokehouse:   { fish: 90, apples: 90, meat: 90 },
  saltcellar:   { fish: 300, apples: 300, meat: 300 }
  // === NYA-BYGGNADER END: STORE_CAP ===
};
// ---------- Bevarande: färsk fisk, frukt och kött surnar om det inte ligger i en rökbod eller saltkällare ----------
const FRESH_GOODS = ['fish', 'apples', 'meat'];
const SPOIL_RATE = 0.2; // andel av det obevarade som surnar varje årstid
// Körs när en årstid byts. Returnerar vad som surnade, så att det kan visas för spelaren.
function spoilFresh(s = state) {
  const lost = {};
  settleStores(s);
  for (const { b } of goodsPlaces(s).stores) {
    for (const key of FRESH_GOODS) {
      if (keepsFresh(b, key)) continue;
      const n = Math.floor((b.stock?.[key] || 0) * SPOIL_RATE);
      if (n <= 0) continue;
      b.stock[key] -= n;
      s[key] -= n;
      lost[key] = (lost[key] || 0) + n;
    }
  }
  return lost;
}
const STORE_NAMES = { gold: 'gold', wood: 'wood', stone: 'stone', wheat: 'wheat', bread: 'bread',
  fish: 'fish', apples: 'apples', meat: 'meat', beer: 'beer',
  iron: 'iron', charcoal: 'charcoal', tools: 'tools', weapons: 'weapons', armor: 'armor', hides: 'hides', leather: 'leather'
};
const HUD_RES = [
  { id: 'Gold', key: 'gold', name: 'Gold', inspect: 'gold', icon: 'gold' },
  { id: 'Wood', key: 'wood', name: 'Wood', inspect: 'wood', icon: 'wood' },
  { id: 'Stone', key: 'stone', name: 'Stone', inspect: 'stone', icon: 'stone' },
  { id: 'Wheat', key: 'wheat', name: 'Wheat', inspect: 'wheat', icon: 'wheat' },
  { id: 'Bread', key: 'bread', name: 'Bread', inspect: 'bread', icon: 'bread' },
  { id: 'Fish', key: 'fish', name: 'Fish', inspect: 'fish', icon: 'fish' },
  { id: 'Apples', key: 'apples', name: 'Apples', inspect: 'apples', icon: 'apples' },
  { id: 'Meat', key: 'meat', name: 'Meat', inspect: 'meat', icon: 'meat' },
  { id: 'Beer', key: 'beer', name: 'Beer', inspect: 'beer', icon: 'beer' },
  { id: 'Iron', key: 'iron', name: 'Iron', inspect: 'iron', icon: 'iron' },
  { id: 'Charcoal', key: 'charcoal', name: 'Charcoal', inspect: 'charcoal', icon: 'charcoal' },
  { id: 'Tools', key: 'tools', name: 'Tools', inspect: 'tools', icon: 'tools' },
  { id: 'Weapons', key: 'weapons', name: 'Weapons', inspect: 'weapons', icon: 'weapons' },
  { id: 'Armor', key: 'armor', name: 'Armor', inspect: 'armor', icon: 'armor' },
  { id: 'Hides', key: 'hides', name: 'Hides', inspect: 'hides', icon: 'hides' },
  { id: 'Leather', key: 'leather', name: 'Leather', inspect: 'leather', icon: 'leather' }
];
// Samlingsrutor i toppraden: en ruta för all mat och en för utrustning
const HUD_GROUPS = [
  { id: 'Food', key: 'food', name: 'Food', icon: 'bread', members: ['bread', 'fish', 'apples', 'meat', 'beer'] },
  { id: 'Gear', key: 'gear', name: 'Gear', icon: 'tools', members: ['tools', 'armor', 'weapons', 'leather', 'hides'] }
];
const hudGroupOf = key => HUD_GROUPS.find(g => g.members.includes(key));
// Ordningen i toppraden: en vanlig resurs eller en samlingsruta
const HUD_LAYOUT = ['gold', 'wood', 'stone', 'wheat', 'food', 'iron', 'charcoal', 'gear'];
const RES_BLURB = {
  gold: 'Taxes earn gold. Soldiers cost gold.',
  wheat: 'Fields grow wheat. Bakeries and breweries use wheat.',
  bread: 'Bakeries bake bread. Villagers eat it.',
  fish: 'Fishing huts catch fish. Villagers eat it. Unpreserved fish spoils: smokehouses and salt cellars preserve it.',
  apples: 'Orchards grow apples. Villagers eat them. Unpreserved apples spoil: smokehouses and salt cellars preserve them.',
  meat: 'Pastures yield meat. Villagers eat it. Unpreserved meat spoils: smokehouses and salt cellars preserve it.',
  beer: 'Breweries brew beer from wheat. Beer raises happiness.',
  wood: 'Woodcutters and clearing yield wood. Building, charcoal kilns and hearths use wood.',
  stone: 'Stone quarries mine stone.',
  iron: 'Iron mines extract iron. The smithy uses iron.',
  charcoal: 'Charcoal kilns burn wood into charcoal. The smithy and home hearths use charcoal.',
  tools: 'The smithy forges tools. Tools boost production.',
  weapons: 'The smithy forges weapons. Soldiers hit harder.',
  armor: 'The smithy forges armor. Soldiers take less damage.',
  hides: 'Cattle pastures yield hides. The tannery turns them into leather.',
  leather: 'The tannery makes leather. Used for villagers\' shoes, soldier armor and boots, and Teamster harnesses.'
};
function storeCap(key, s = state) {
  if (!s.castle) return Infinity;
  let cap = 0;
  for (const t of s.tiles.flat()) {
    const b = t.building;
    if (b && !b.build) cap += (STORE_CAP[b.type]?.[key] || 0) * b.level;
  }
  return cap;
}
// Det som inte får plats går förlorat, men inget som redan ligger i lagret försvinner
// at är där varan kommer ifrån eller behövs: då används det närmaste lagret. Annars räknas det från borgen.
function addGoods(key, n, at = null) {
  const before = state[key];
  if (key === 'gold' || !state.castle) {
    state[key] = n > 0 ? Math.max(before, Math.min(storeCap(key), before + n)) : Math.max(0, before + n);
  } else {
    settleStores();
    if (n > 0) putInStores(key, n, at || castleTile());
    else takeFromStores(key, -n, at || castleTile());
  }
  return state[key] - before;
}
const isFull = key => state[key] >= storeCap(key);
function fullNote(keys) {
  const full = keys.filter(isFull).map(k => STORE_NAMES[k]);
  if (!full.length) return '';
  const where = keys.includes('gold') ? 'another treasury' : keys.includes('wood') ? 'a warehouse' : 'a granary';
  return `<div class="sheet-sub neg">Full of ${full.join(' and ')}. Carriers cannot fit more, so new goods pile up at producers. Build ${where}.</div>`;
}
// Närmaste ställe att hämta byggmaterial: ett materiallager eller borgen
function nearestStore(x, y) {
  const stores = state.tiles.flat().filter(t => t.building && !t.building.build && (MAT_STORES.includes(t.building.type) || t.building.type === 'castle'));
  stores.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return stores[0] || state.tiles[state.castle.y][state.castle.x];
}

// ---------- Byggen: invånare bär material från lager och spikar på plats ----------
// Inget byggs av klockan. Tills lagren finns hämtas allt i borgen.
function newConstruction(x, y, type, src = null) {
  const cost = BUILD_DEFS[type].cost || {};
  const heavy = (cost.wood || 0) + (cost.stone || 0);
  const small = type === 'road' || type === 'stoneroad' || isWallType(type);
  const from = (src?.x != null && state.tiles[src.y][src.x].building) ? state.tiles[src.y][src.x] : nearestStore(x, y);
  const work = type === 'road' ? 2 : type === 'stoneroad' ? 3 : Math.max(4, Math.round(((cost.gold || 0) + heavy) / 2));
  state.buildCount = (state.buildCount || 0) + 1;
  return {
    n: state.buildCount,
    from: from.building.type,
    src: { x: from.x, y: from.y }, // därifrån bärs materialet
    trips: type === 'moat' ? 0 : small ? 1 : Math.max(1, Math.min(4, Math.ceil(heavy / 8))),
    delivered: 0,
    work,
    workLeft: work,
    loads: [cost.wood ? 'wood' : null, cost.stone ? 'stone' : null].filter(Boolean)
  };
}
function ensureBuild(c) {
  if (!c || c.ruin) return c;
  if (c.trips == null) c.trips = 1;
  if (c.delivered == null) c.delivered = 0;
  if (c.work == null) c.work = 4;
  if (c.workLeft == null) c.workLeft = c.work;
  if (!c.loads) c.loads = ['wood'];
  return c;
}
function buildProgress(c) {
  if (c?.ruin) return 0;
  ensureBuild(c);
  const haul = c.trips ? c.delivered / c.trips : 1;
  const labor = c.work ? 1 - c.workLeft / c.work : 1;
  return Math.max(0, Math.min(1, haul * 0.65 + labor * 0.35));
}
function buildSites(s = state) {
  return s.tiles.flat().filter(t => t.building?.build && !isRuin(t.building)).sort((a, b) => a.building.build.n - b.building.build.n);
}
function finishBuilding(t) {
  const type = t.building.type;
  delete t.building.build;
  if (type === 'moat') digMoat(t);
  else if (t.terrain === 'water') {
    t.terrain = 'bridge';
    walkCache.delete(state.tiles); // nu går det att gå här
    bumpRaidWalk();
  }
  recalcPop(state);
  rebuildVillagers(state);
  if (simQuiet) return;
  spawnBurst(t.x, t.y, '#4ade80', 16);
  const doneName = type === 'road' && t.building.level > 1 ? 'Stone Road' : BUILD_DEFS[type].name;
  spawnFloatingText(t.x, t.y, `${doneName} done`, '#86efac');
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function buildStatus(t) {
  if (isRuin(t.building)) return 'Burned down';
  const c = ensureBuild(t.building.build);
  const spot = `build:${t.x},${t.y}`;
  const hands = villagers.filter(v => v.job === spot || v.job === `${spot},pro`);
  if (!hands.length) {
    const g = JOB_GROUP_DEFS.find(x => x.id === 'build');
    if (g && groupMaxWorkers(state, g) <= 0) return 'Build waiting: Build cap is 0';
    return 'Build waiting: no idle builder';
  }
  const pros = hands.filter(isPro).length;
  if (c.delivered >= c.trips) {
    const who = hands.length > 1 ? `${hands.length} building` : pros ? 'Skilled builder working' : 'Villager building';
    return pros && hands.length > 1 ? `${who}, including ${pros} skilled` : who;
  }
  const carrying = hands.find(v => v.carry);
  if (carrying) {
    const what = carrying.carry === 'stone' ? 'stone' : 'wood';
    return `Carrying ${what} from ${{ castle: 'the keep', lumber: 'the woodcutter', quarry: 'the quarry' }[c.from] || 'the warehouse'}`;
  }
  return 'Fetching materials';
}

// ---------- Folk: varje yrke är en rad, inte varje hus ----------
const JOBS = { castle: 2, warehouse: 2, bigwarehouse: 4, granary: 2, biggranary: 4, // bärare
  farm: 1, mill: 1, bakery: 3, bigbakery: 6,
  fishery: 2, orchard: 2, pasture: 2,
  lumber: 2, quarry: 2, lodge: 2, charcoal: 2, ironmine: 2, smithy: 2,
  treasury: 1, market: 2, bigmarket: 4, tavern: 1, brewery: 2, church: 1, cathedral: 2, infirmary: 2, firehouse: 3, bathhouse: 1, harbor: 2,
  teamster: 2, stable: 1,
  cowpasture: 2, tannery: 2,
  tower: 1 };
const CARRIER_TYPES = ['castle', 'warehouse', 'bigwarehouse', 'granary', 'biggranary'];
const JOB_GROUP_DEFS = [
  { id: 'carry', name: 'Carriers', icon: 'warehouse', types: CARRIER_TYPES, extra: 'carry' },
  { id: 'team', name: 'Teamster', icon: 'teamster', types: ['teamster'] },
  { id: 'build', name: 'Build', icon: 'lodge', types: ['lodge'], extra: 'sites' },
  { id: 'farm', name: 'Fields', icon: 'farm', types: ['farm'] },
  { id: 'mill', name: 'Mill', icon: 'mill', types: ['mill'] },
  { id: 'bakery', name: 'Bakery', icon: 'bakery', types: ['bakery', 'bigbakery'] },
  { id: 'fishery', name: 'Fishing', icon: 'fishery', types: ['fishery'] },
  { id: 'orchard', name: 'Apples', icon: 'orchard', types: ['orchard'] },
  { id: 'pasture', name: 'Sheep', icon: 'pasture', types: ['pasture'] },
  { id: 'cowpasture', name: 'Cattle', icon: 'cowpasture', types: ['cowpasture'] },
  { id: 'stable', name: 'Stable', icon: 'stable', types: ['stable'] },
  { id: 'wood', name: 'Timber', icon: 'lumber', types: ['lumber'], extra: 'chop' },
  { id: 'quarry', name: 'Stone', icon: 'quarry', types: ['quarry'] },
  { id: 'charcoal', name: 'Charcoal', icon: 'charcoal', types: ['charcoal'] },
  { id: 'ironmine', name: 'Iron', icon: 'ironmine', types: ['ironmine'] },
  { id: 'smithy', name: 'Smithy', icon: 'smithy', types: ['smithy'] },
  { id: 'tannery', name: 'Tannery', icon: 'tannery', types: ['tannery'] },
  { id: 'treasury', name: 'Tax', icon: 'treasury', types: ['treasury'] },
  { id: 'market', name: 'Market', icon: 'market', types: ['market', 'bigmarket'] },
  { id: 'tavern', name: 'Tavern', icon: 'tavern', types: ['tavern'] },
  { id: 'brewery', name: 'Beer', icon: 'brewery', types: ['brewery'] },
  { id: 'church', name: 'Church', icon: 'church', types: ['church', 'cathedral'] },
  { id: 'infirmary', name: 'Infirmary', icon: 'infirmary', types: ['infirmary'] },
  { id: 'firehouse', name: 'Firehouse', icon: 'firehouse', types: ['firehouse'] },
  { id: 'bathhouse', name: 'Bathhouse', icon: 'bathhouse', types: ['bathhouse'] },
  { id: 'harbor', name: 'Harbor', icon: 'harbor', types: ['harbor'] },
  { id: 'tower', name: 'Watch', icon: 'tower', types: ['tower'] }
];
// ---------- Lön: ändrar bara hur effektiv byggnaden är, och gör folket gladare ----------
// BALANS: cost är guld per arbetare och dag före OUTPUT, happy är glädje (som andra poster i happyDelta) när alla arbetar
const WAGE_LEVELS = [
  { name: 'None', eff: 1, cost: 0, happy: 0 },
  { name: 'Normal', eff: 1.15, cost: 0.18, happy: 0.3 },
  { name: 'High', eff: 1.3, cost: 0.54, happy: 0.8 }
];
const SOLDIER_WAGE_MULT = 3; // soldater är yrkesmän och kostar mer
const WAGE_GROUPS = new Set(['farm', 'mill', 'bakery', 'fishery', 'orchard', 'pasture', 'wood', 'quarry', 'ironmine', 'smithy', 'cowpasture', 'tannery', 'tower']);
const WAGE_DEFAULT = { tower: 1, soldier: 1 };
function wageLevel(s, id) {
  const v = s.wages && s.wages[id];
  return v == null ? (WAGE_DEFAULT[id] ?? 0) : Math.max(0, Math.min(WAGE_LEVELS.length - 1, v | 0));
}
// Lön betalas bara så länge det finns guld i kassan
const wagesPaid = s => (s.gold || 0) > 0;
function wageEff(s, id) {
  if (!wagesPaid(s)) return 1;
  if (id !== 'soldier' && !WAGE_GROUPS.has(id)) return 1;
  return WAGE_LEVELS[wageLevel(s, id)].eff;
}
function cycleWage(id) {
  if (id !== 'soldier' && !WAGE_GROUPS.has(id)) return;
  state.wages = state.wages || {};
  state.wages[id] = (wageLevel(state, id) + 1) % WAGE_LEVELS.length;
  econMemo = null;
  applyStaffing();
}
const JOB_GROUP_BY_TYPE = Object.fromEntries(JOB_GROUP_DEFS.flatMap(g => g.types.map(t => [t, g])));

function defaultJobOrder() {
  return JOB_GROUP_DEFS.map(g => g.id);
}
function ensureJobOrder(s) {
  const all = defaultJobOrder();
  const cur = Array.isArray(s.jobOrder) ? s.jobOrder.filter(id => all.includes(id)) : [];
  if (!cur.includes('carry')) cur.unshift('carry'); // gamla sparfiler: utan bärare stannar allt
  if (!cur.includes('team')) cur.splice(cur.indexOf('carry') + 1, 0, 'team');
  s.jobOrder = [...cur, ...all.filter(id => !cur.includes(id))];
  return s.jobOrder;
}
function jobGroupOf(type) {
  return JOB_GROUP_BY_TYPE[type];
}
function groupBuildings(s, group) {
  return s.tiles.flat().filter(t => t.building && !t.building.build && group.types.includes(t.building.type));
}
function groupSpotCap(s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += jobCap(t.building);
  if (group.extra === 'chop') n += chopSites(s).filter(t => !t.chop.auto).length;
  if (group.extra === 'sites') n = Math.max(n, buildSites(s).length * 3);
  if (group.extra === 'carry') n = Math.min(n, goodsPlaces(s).makers.length); // högst en bärare per producent
  return n;
}
function groupMaxWorkers(s, group) {
  const cap = groupSpotCap(s, group);
  const set = s.jobMax && s.jobMax[group.id];
  if (set == null) return cap;
  return Math.max(0, Math.min(cap, set | 0));
}
function groupDemand(s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += wantedWorkers(t.building);
  if (group.extra === 'chop') n += chopSites(s).filter(t => !t.chop.auto).length;
  if (group.extra === 'sites') n = Math.max(n, buildSites(s).length * 3);
  return Math.min(n, groupMaxWorkers(s, group));
}
function groupHasWork(s, group) {
  if (group.extra === 'carry') return goodsPlaces(s).makers.length > 0;
  if (groupBuildings(s, group).length) return true;
  if (group.extra === 'chop' && chopSites(s).length) return true;
  if (group.extra === 'sites' && buildSites(s).length) return true;
  return false;
}
function visibleJobGroups(s = state) {
  ensureJobOrder(s);
  return s.jobOrder.map(id => JOB_GROUP_DEFS.find(g => g.id === id)).filter(g => g && groupHasWork(s, g));
}

function jobCap(b) {
  if (!b || !JOBS[b.type]) return 0;
  return JOBS[b.type] + (b.level - 1);
}
function wantedWorkers(b) {
  const cap = jobCap(b);
  if (!cap || isBurning(b)) return 0; // ingen arbetar i ett brinnande hus
  const w = b.wanted;
  if (w == null) return cap;
  return Math.max(0, Math.min(cap, w | 0));
}
function jobScale(wf, x, y, b) {
  if (!b || !JOBS[b.type]) return 1;
  const cap = jobCap(b);
  if (!cap) return 0;
  return (wf.staffed.get(`${x},${y}`) || 0) / cap * (wf.eff?.get(jobGroupOf(b.type)?.id) ?? 1);
}

function jobList(s = state) {
  ensureJobOrder(s);
  const rank = t => {
    const g = jobGroupOf(t.building.type);
    const i = g ? s.jobOrder.indexOf(g.id) : 1e9;
    return i < 0 ? 1e9 : i;
  };
  return s.tiles.flat()
    .filter(t => t.building && !t.building.build && JOBS[t.building.type])
    .sort((a, b) => rank(a) - rank(b) || a.y - b.y || a.x - b.x);
}

function getWorkforce(s = state) {
  ensureJobOrder(s);
  const soldiers = soldierCount(s);
  let free = Math.max(0, s.pop - soldiers);
  // Hushållens egna folk räknas bort först: de sköter hemmet på heltid
  const keepers = [];
  for (const h of homeListOf(s)) {
    const n = Math.min(free, keepersOf(h.b));
    for (let i = 0; i < n; i++) keepers.push(h);
    free -= n;
  }
  let working = 0;
  const idle = new Set();
  const staffed = new Map();
  const building = [];
  const eff = new Map([...WAGE_GROUPS].map(id => [id, wageEff(s, id)]));
  for (const gid of s.jobOrder) {
    const group = JOB_GROUP_DEFS.find(g => g.id === gid);
    if (!group || !groupHasWork(s, group)) continue;
    const places = groupBuildings(s, group);
    let budget = groupMaxWorkers(s, group);
    for (const t of places) {
      const want = wantedWorkers(t.building);
      const got = Math.min(want, Math.max(0, free), budget);
      staffed.set(`${t.x},${t.y}`, got);
      free -= got;
      budget -= got;
      working += got;
      if (want > 0 && got === 0 && group.extra !== 'carry') idle.add(`${t.x},${t.y}`);
    }
    if (group.extra === 'chop') {
      for (const t of places) ensureAutoChopForMill(s, t, staffed.get(`${t.x},${t.y}`) || 0);
      for (const t of chopSites(s)) {
        if (t.chop.auto) continue;
        if (free <= 0 || budget <= 0) break;
        building.push(t);
        free -= 1;
        budget -= 1;
        working += 1;
      }
    }
    if (group.extra === 'sites') {
      let already = 0;
      for (const t of places) already += staffed.get(`${t.x},${t.y}`) || 0;
      let remain = Math.min(budget, Math.max(0, buildSites(s).length * 3 - already));
      for (const t of buildSites(s)) {
        const n = Math.min(3, remain, free);
        for (let i = 0; i < n; i++) building.push(t);
        remain -= n;
        free -= n;
        budget -= n;
        working += n;
        if (free <= 0 || remain <= 0) break;
      }
    }
  }
  return { idle, working, soldiers, free: Math.max(0, free), staffed, building, keepers, eff };
}

function adjustWanted(x, y, delta) {
  const b = state.tiles[y]?.[x]?.building;
  if (!b || !JOBS[b.type]) return;
  const cap = jobCap(b);
  const next = Math.max(0, Math.min(cap, wantedWorkers(b) + delta));
  b.wanted = next === cap ? null : next; // null = alltid fullt, även efter uppgradering
  applyStaffing();
}
function moveJobGroup(id, step) {
  const vis = visibleJobGroups(state).map(g => g.id);
  const i = vis.indexOf(id);
  return reorderJobGroupAt(id, i + step);
}
function reorderJobGroupAt(id, toIndex) {
  const vis = visibleJobGroups(state).map(g => g.id);
  const from = vis.indexOf(id);
  const dest = Math.max(0, Math.min(vis.length - 1, toIndex | 0));
  if (from < 0 || from === dest) return false;
  vis.splice(from, 1);
  vis.splice(dest, 0, id);
  return applyVisibleJobOrder(vis);
}
function applyVisibleJobOrder(ids) {
  const vis = visibleJobGroups(state).map(g => g.id);
  if (!ids.length || ids.join() === vis.join()) return false;
  const visSet = new Set(ids);
  if (ids.length !== vis.length || vis.some(id => !visSet.has(id))) return false;
  const order = ensureJobOrder(state);
  let n = 0;
  for (let i = 0; i < order.length; i++) {
    if (visSet.has(order[i])) order[i] = ids[n++];
  }
  applyStaffing();
  return true;
}
function adjustGroupMax(id, delta) {
  const group = JOB_GROUP_DEFS.find(g => g.id === id);
  if (!group) return;
  const cap = groupSpotCap(state, group);
  const cur = groupMaxWorkers(state, group);
  const next = Math.max(0, Math.min(cap, cur + delta));
  state.jobMax = state.jobMax || {};
  state.jobMax[id] = next === cap ? null : next;
  applyStaffing();
}
function moveJob(x, y, step) {
  const t = state.tiles[y]?.[x];
  const g = jobGroupOf(t?.building?.type);
  return g ? moveJobGroup(g.id, step) : false;
}
function applyStaffing() {
  rebuildVillagers(state);
  saveGame(true);
  updateUI();
  refreshOpenSheet();
}
function workerRow(x, y, b, wf) {
  const cap = jobCap(b);
  const want = wantedWorkers(b);
  const got = wf.staffed.get(`${x},${y}`) || 0;
  return `<div class="staff-row">
    <button type="button" class="act-btn staff-btn" data-wanted="${x},${y},-1" ${want <= 0 ? 'disabled' : ''} aria-label="Fewer workers" title="Fewer workers">${svgIcon('minus', 18)}</button>
    <div class="staff-mid${got < want ? ' short' : ''}" title="${got} working here. Capacity ${cap}.">${svgIcon('pop', 18)} ${got}/${cap}</div>
    <button type="button" class="act-btn staff-btn" data-wanted="${x},${y},1" ${want >= cap ? 'disabled' : ''} aria-label="More workers" title="More workers">${svgIcon('plus', 18)}</button>
  </div>`;
}
function staffControls(x, y) {
  const b = state.tiles[y][x].building;
  if (!JOBS[b.type]) return '';
  return `<div class="staff-box">${workerRow(x, y, b, getWorkforce())}</div>`;
}
function groupGot(wf, s, group) {
  let n = 0;
  for (const t of groupBuildings(s, group)) n += wf.staffed.get(`${t.x},${t.y}`) || 0;
  if (group.extra === 'chop') n += wf.building.filter(t => t.chop).length;
  if (group.extra === 'sites') n += wf.building.filter(t => t.building?.build).length;
  return n;
}
function wageButton(id) {
  const lvl = wageLevel(state, id);
  const L = WAGE_LEVELS[lvl];
  const mult = id === 'soldier' ? SOLDIER_WAGE_MULT : 1;
  const per = Math.round(L.cost * mult * OUTPUT * CONFIG.seasonDays * 10) / 10;
  const tip = `Wage: ${L.name}. ` + (lvl
    ? `+${Math.round((L.eff - 1) * 100)}% ${id === 'soldier' || id === 'tower' ? 'attack rate' : 'efficiency'}, happier people. Costs ${per} gold per worker per season.`
    : 'No wage and no bonus. Tap to raise.');
  return `<button type="button" class="act-btn staff-btn wage-btn${lvl ? ' paid' : ''}" data-wage="${id}" aria-label="Wage ${L.name}" title="${tip}">${svgIcon('gold', 16)} ${L.name}</button>`;
}
function soldierWageRow() {
  if (!soldierCount() && !finishedBarracks().length) return '';
  return `<div class="staff-box wage-row">
      <span></span>
      <div class="job-name">${svgIcon('tower', 18)} Soldiers</div>
      <span></span>
      <div class="staff-mid">${soldierCount()}</div>
      <span></span>
      ${wageButton('soldier')}
  </div>`;
}
function jobOverview() {
  const groups = visibleJobGroups();
  if (!groups.length) return '<div class="sheet-sub">No workplaces yet. Build a wheat field, for example.</div>';
  const wf = getWorkforce();
  return `<div class="job-list">
    <div class="job-head">Jobs</div>
    <div class="sheet-sub">Drag the handles to reorder. Plus and minus set the worker cap for each job.</div>
    ${groups.map((g, i) => {
      const cap = groupSpotCap(state, g);
      const max = groupMaxWorkers(state, g);
      const got = groupGot(wf, state, g);
      const first = groupBuildings(state, g)[0];
      const open = first ? `data-open="${first.x},${first.y}"` : '';
      const wageBtn = WAGE_GROUPS.has(g.id) ? wageButton(g.id) : '<span></span>';
      return `<div class="staff-box job-row" data-job="${g.id}">
          <button type="button" class="act-btn staff-btn job-drag" data-job-drag="${g.id}" aria-label="Drag ${g.name}" title="Drag to reorder">${svgIcon('grip', 18)}</button>
          <button type="button" class="job-name" ${open} title="${g.name}">${i + 1}. ${svgIcon(g.icon, 18)} ${g.name}</button>
          <button type="button" class="act-btn staff-btn" data-job-max="${g.id},-1" ${max <= 0 ? 'disabled' : ''} aria-label="Fewer ${g.name}" title="Fewer workers">${svgIcon('minus', 18)}</button>
          <div class="staff-mid${got < max ? ' short' : ''}" title="${got} working. Cap ${max} of ${cap} spots.">${got}/${cap}</div>
          <button type="button" class="act-btn staff-btn" data-job-max="${g.id},1" ${max >= cap ? 'disabled' : ''} aria-label="More ${g.name}" title="More workers">${svgIcon('plus', 18)}</button>
          ${wageBtn}
      </div>`;
    }).join('')}
    ${soldierWageRow()}
  </div>`;
}

// ---------- Vägar: ger fart och byggräckvidd, ingen produktionsbonus ----------
function getRoadLinked(s = state) {
  const linked = new Set();
  if (!s.castle) return linked;
  // Alla borgens rutor räknas, inte bara hörnrutan
  const queue = footprint(s.castle.x, s.castle.y, 'castle', s.tiles[s.castle.y][s.castle.x].building?.rot).map(([x, y]) => s.tiles[y][x]);
  const seen = new Set(queue);
  for (let i = 0; i < queue.length; i++) {
    for (const nb of neighbors(queue[i].x, queue[i].y)) {
      linked.add(`${nb.x},${nb.y}`);
      if (nb.building && isPassage(nb.building.type) && (!nb.building.build || nb.building.build.was?.type === 'road') && !seen.has(nb)) {
        seen.add(nb);
        queue.push(nb);
      }
    }
  }
  return linked;
}

// Varor säljs billigare än de köps in. Priserna följer årstiden.
const TRADE_LOT = 5;
const TRADE_GOODS = {
  wheat: { name: 'Wheat', buy: 3, sell: 1 },
  bread: { name: 'Bread', buy: 5, sell: 2 },
  wood:  { name: 'Wood',  buy: 4, sell: 2 },
  stone: { name: 'Stone', buy: 5, sell: 3 },
  // === KRONA-STAD START: TRADE_GOODS ===
  fish: { name: 'Fish', buy: 4, sell: 2 },
  apples: { name: 'Apples', buy: 4, sell: 2 },
  meat: { name: 'Meat', buy: 5, sell: 3 },
  beer: { name: 'Beer', buy: 5, sell: 2 }
  // === KRONA-STAD END: TRADE_GOODS ===
};
const PERSON_COST = { gold: 10, bread: 3 };

function currentTrade(good) {
  const g = TRADE_GOODS[good];
  const season = CONFIG.seasons[(state?.seasonIdx || 0) % CONFIG.seasons.length];
  let buy = g.buy;
  let sell = g.sell;
  if (season.id === 'winter') {
    if (good === 'wheat' || good === 'bread') { buy = Math.round(buy * 1.5); sell = Math.round(sell * 1.35); }
    if (good === 'wood') { buy = Math.round(buy * 1.25); sell = Math.round(sell * 1.15); }
  } else if (season.id === 'autumn' && good === 'wheat') {
    buy = Math.round(buy * 0.8);
    sell = Math.round(sell * 0.85);
  } else if (season.id === 'summer' && (good === 'wood' || good === 'stone')) {
    buy = Math.round(buy * 0.9);
  }
  sell = Math.min(sell, buy - 1);
  return { name: g.name, buy, sell };
}

// null = handeln är öppen, annars skälet till att den är stängd
function tradeProblem() {
  // === KRONA-STAD START: TRADE_PROBLEM ===
  const harbors = state.tiles.flat().filter(t => t.building && !t.building.build && t.building.type === 'harbor');
  if (!harbors.length) return 'Build a harbor to buy and sell.';
  const wf = getWorkforce();
  if (harbors.every(t => (wf.staffed.get(`${t.x},${t.y}`) || 0) < 1)) return 'The harbor has no workers.';
  return null;
  // === KRONA-STAD END: TRADE_PROBLEM ===
}
// Hamnens lager: bara det som har lastats in i hamnen kan säljas. Köpta varor läggs på bryggan och bärs hem.
const HARBOR_CAP = 60; // varor per hamn och nivå, alla slag tillsammans
function harborCap(s = state) {
  let cap = 0;
  for (const t of s.tiles.flat()) if (t.building?.type === 'harbor' && !t.building.build) cap += HARBOR_CAP * t.building.level;
  return cap;
}
const harborStock = (s = state) => (s.harborStock = s.harborStock || {});
const harborTotal = (s = state) => Object.values(harborStock(s)).reduce((n, v) => n + (v || 0), 0);
function tradeGoodIds() {
  return Object.keys(TRADE_GOODS).filter(id => ['wheat', 'bread', 'wood', 'stone'].includes(id) || state[id] != null);
}
// Varor som ska till hamnen: spelaren beställer, hamnens folk och Teamstern bär dit dem
const harborOrder = (s = state) => (s.harborOrder = s.harborOrder || {});
const orderedTotal = (s = state) => sumGoods(harborOrder(s));
// Hamnen med plats för en köpt vara på bryggan
const harborWithRoom = () => goodsPlaces().harbors.find(p => stillThere(p) && sumGoods(p.b.out) + TRADE_LOT <= outCap(p.b));
function canTrade(good, dir) {
  if (tradeProblem()) return false;
  const g = currentTrade(good);
  if (dir === 'buy') return state.gold >= g.buy && Boolean(harborWithRoom());
  if (dir === 'load') return state[good] >= (harborOrder()[good] || 0) + TRADE_LOT && harborTotal() + orderedTotal() + TRADE_LOT <= harborCap();
  return (harborStock()[good] || 0) >= TRADE_LOT;
}
function trade(good, dir) {
  if (!canTrade(good, dir)) return false;
  const g = currentTrade(good);
  if (dir === 'buy') {
    const { b } = harborWithRoom();
    state.gold -= g.buy;
    outOf(b)[good] = (b.out[good] || 0) + TRADE_LOT;
  } else if (dir === 'load') {
    harborOrder()[good] = (harborOrder()[good] || 0) + TRADE_LOT;
  } else {
    harborStock()[good] -= TRADE_LOT;
    addGoods('gold', g.sell);
  }
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function tradeSection(goods) {
  const problem = tradeProblem();
  if (problem) return `<div class="trade-box"><div class="sheet-sub">${problem}</div></div>`;
  const rows = (goods || tradeGoodIds()).map(id => {
    const g = currentTrade(id);
    const buyLabel = `Buy ${TRADE_LOT} ${g.name} for ${g.buy} gold`;
    const sellLabel = `Sell ${TRADE_LOT} ${g.name} from harbor store for ${g.sell} gold`;
    const loadLabel = `Order ${TRADE_LOT} ${g.name} to harbor store`;
    const inPort = Math.floor(harborStock()[id] || 0), ordered = Math.round(harborOrder()[id] || 0);
    return `<div class="trade-row">
      <div class="trade-good" title="${g.name}: ${Math.floor(state[id])} in stores, ${inPort} at harbor, ${ordered} on the way">
        <span class="trade-icon">${svgIcon(id, 22)}</span>
        <span class="trade-have">${Math.floor(state[id])}<span class="trade-port">${inPort}${ordered ? `+${ordered}` : ''}</span></span>
      </div>
      <button type="button" class="act-btn primary trade-btn" data-trade="${id}:buy" ${canTrade(id, 'buy') ? '' : 'disabled'} aria-label="${buyLabel}" title="${buyLabel}">${svgIcon('plus', 14)}${svgIcon('gold', 14)}${g.buy}</button>
      <button type="button" class="act-btn trade-btn" data-trade="${id}:load" ${canTrade(id, 'load') ? '' : 'disabled'} aria-label="${loadLabel}" title="${loadLabel}">${svgIcon('harbor', 14)}${TRADE_LOT}</button>
      <button type="button" class="act-btn trade-btn" data-trade="${id}:sell" ${canTrade(id, 'sell') ? '' : 'disabled'} aria-label="${sellLabel}" title="${sellLabel}">${svgIcon('minus', 14)}${svgIcon('gold', 14)}${g.sell}</button>
    </div>`;
  }).join('');
  return `<div class="trade-box"><div class="sheet-sub">Harbor store: ${harborTotal()} of ${harborCap()}. Order goods there with the boat button and harbor workers and Teamsters will haul them. Only goods that have arrived can be sold. Bought goods are carried home from the dock.</div><div class="trade-list">${rows}</div></div>`;
}

function personProblem() {
  if (state.pop >= getPopCapacity(state)) return 'Build more housing first';
  if (!canAfford(PERSON_COST)) return 'Not enough resources';
  return null;
}
function buyPerson() {
  const problem = personProblem();
  if (problem) { showToast(problem); return false; }
  state.gold -= PERSON_COST.gold;
  state.bread -= PERSON_COST.bread;
  // Köpt nybyggare flyttar in i borgen, annars första bostad med plats
  const castleTile = state.castle ? state.tiles[state.castle.y]?.[state.castle.x]?.building : null;
  const castleHome = castleTile && castleTile.type === 'castle' ? { b: castleTile, x: state.castle.x, y: state.castle.y } : null;
  addResident(state, castleHome);
  rebuildVillagers(state);
  spawnBurst(state.castle.x, state.castle.y, '#4ade80', 10);
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
// === KRONA-STAD START: FEST ===
const FEST_COST = { gold: 15 };
let armedFest = null;
function festProblem(x, y) {
  const b = state.tiles[y]?.[x]?.building;
  if (!b || b.build || !MARKET_SIZE[b.type]) return 'Feasts are held at the market.';
  if (state.gold < FEST_COST.gold) return 'You cannot afford a feast.';
  return null;
}
function holdFest(x, y) {
  ({ x, y } = anchorOf(x, y));
  const problem = festProblem(x, y);
  if (problem) { if (!simQuiet) showToast(problem); return false; }
  state.gold -= FEST_COST.gold;
  state.happiness = Math.round(Math.min(100, state.happiness + 8) * 10) / 10;
  // Festen höjer glädjen i alla bostäder
  for (const h of homeListOf(state)) h.b.joy = Math.round(Math.min(100, joyOf(state, h.b) + 8) * 10) / 10;
  const room = Math.max(0, getPopCapacity(state) - state.pop);
  let n = 0;
  for (let i = 0; i < Math.min(2, room); i++) if (addResident(state)) n++;
  syncPop(state);
  armedFest = null;
  rebuildVillagers(state);
  spawnBurst(x, y, '#fbbf24', 14);
  spawnFloatingText(x, y, n ? `Feast +${n} pop` : 'Feast', '#fde047');
  sound.build();
  saveGame(true);
  updateUI();
  refreshOpenSheet();
  return true;
}
function disarmFest() {
  if (!armedFest) return;
  armedFest = null;
  const btn = document.getElementById('festBtn');
  if (btn) {
    btn.innerHTML = svgIcon('happy', 20);
    btn.classList.remove('primary');
    btn.setAttribute('aria-label', 'Hold feast');
    btn.title = 'Hold feast';
  }
}
function festButton(x, y) {
  const armed = armedFest === `${x},${y}`;
  const poor = state.gold < FEST_COST.gold;
  return `<div class="action-row"><button type="button" class="act-btn staff-btn${armed ? ' primary' : ''}" id="festBtn" ${poor ? 'disabled' : ''} aria-label="${armed ? 'Confirm feast' : 'Hold feast'}" title="${armed ? 'Confirm feast' : 'Hold feast'}">${svgIcon(armed ? 'check' : 'happy', 20)}</button></div>`;
}
function bindFestButton(x, y) {
  document.getElementById('festBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    if (armedFest !== `${x},${y}`) {
      armedFest = `${x},${y}`;
      const btn = e.currentTarget;
      btn.innerHTML = svgIcon('check', 20);
      btn.classList.add('primary');
      btn.setAttribute('aria-label', 'Confirm feast');
      btn.title = 'Confirm feast';
      return;
    }
    holdFest(x, y);
  });
}
document.addEventListener('pointerdown', e => {
  if (!armedFest) return;
  if (e.target.closest && e.target.closest('#festBtn')) return;
  disarmFest();
}, true);
// === KRONA-STAD END: FEST ===

function personButton() {
  const full = state.pop >= getPopCapacity(state);
  return `<div class="action-row"><button type="button" class="act-btn primary" data-buy-person ${personProblem() ? 'disabled' : ''}>
    ${full ? 'No vacant housing' : `Invite a settler ${formatCostTags(PERSON_COST)}`}</button></div>`;
}

// Sekunder mellan flyttar. Positivt = in, negativt = ut, 0 = ingen flyttar.
function migrationSeconds() {
  const h = state.happiness;
  if (h >= CONFIG.balance.joinFrom) {
    // === KRONA-MAT START: MIGRATION_FOOD ===
    const hasMeal = (state.bread || 0) > 0 || (state.fish || 0) > 0 || (state.apples || 0) > 0 || (state.meat || 0) > 0;
    if (!hasMeal || state.pop >= getPopCapacity(state)) return 0;
    // === KRONA-MAT END: MIGRATION_FOOD ===
    return Math.round(45 - (h - CONFIG.balance.joinFrom) * (20 / (100 - CONFIG.balance.joinFrom)));   // 40 → en per 45 s, 100 → en per 25 s
  }
  return 0; // Utflyttning sker per bostad i applyDailyFolk
}
function migrationText() {
  const s = migrationSeconds();
  const low = homeListOf(state).filter(h => (h.b.folk || []).length && joyOf(state, h.b) < CONFIG.balance.leaveBelow).length;
  if (s > 0) return `Villagers are moving in, ${CONFIG.balance.joinBatch} at a time about every ${s * CONFIG.balance.joinBatch} seconds.${low ? ` ${low} homes have unhappy residents leaving.` : ''}`;
  if (low) return `Villagers are leaving ${low} homes with happiness below ${CONFIG.balance.leaveBelow}. Open the happiness view to see where.`;
  if (state.happiness < CONFIG.balance.joinFrom) return `No one is moving in. Average happiness must reach ${CONFIG.balance.joinFrom}, and homes below ${CONFIG.balance.leaveBelow} lose villagers.`;
  // === KRONA-MAT START: MIGRATION_TEXT ===
  const hasMeal = (state.bread || 0) > 0 || (state.fish || 0) > 0 || (state.apples || 0) > 0 || (state.meat || 0) > 0;
  if (!hasMeal) return 'No one moves in without food (bread, fish, apples or meat).';
  // === KRONA-MAT END: MIGRATION_TEXT ===
  return 'Housing is full. Build more homes so more villagers can move in.';
}
function updateMigration(dt) {
  const s = migrationSeconds();
  // Byter riktningen börjar väntan om
  if (!s || Math.sign(state.moving || 0) !== Math.sign(s)) state.moving = 0;
  if (!s) return;
  const batch = CONFIG.balance.joinBatch;
  state.moving = (state.moving || 0) + dt / (s * batch);
  if (Math.abs(state.moving) < 1) return;
  state.moving = 0;
  let first = null, n = 0;
  for (let i = 0; i < batch; i++) {
    const home = addResident(state);
    if (!home) break;
    first = first || home;
    n++;
  }
  if (!first) return;
  spawnFloatingText(first.x, first.y, `+${n} villagers`, '#4ade80');
  rebuildVillagers(state);
  refreshOpenSheet();
}
