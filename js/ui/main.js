// KronaPlay (textkommandon) och uppstart. Laddas sist av reglerna och gränssnittet.

/* ============================================================================
   SPELLÄGE FÖR AI (utan bild)
   En modell läser look() och skickar korta kommandon. Samma regler som spelet.
   ============================================================================ */
function playAdvanceDay() {
  const step = 0.5;
  const steps = Math.max(1, Math.round(CONFIG.daySeconds / step));
  for (let i = 0; i < steps && !state.defeat; i++) {
    updateVillagers(step);
    flowResources(step);
    updateTowers(step);
    updateUnits(step);
    updateEnemies(step);
    updateShips(step);
    updateFires(step);
    if (!state.defeat) updateMigration(step);
  }
  if (!state.defeat) endDay();
}

function playLook(radius = 8) {
  if (!state) return 'inget rike';
  const econ = computeEconomy();
  const cap = state.castle ? getPopCapacity() : 0;
  const raid = state.castle ? getNextRaidTurnInfo() : { turnsLeft: '–' };
  const sign = n => (n > 0 ? '+' : '') + Math.round(n);
  const lines = [
    `år ${yearOf(state.turn)} ${econ.season.name}${state.defeat ? ' FÖRLUST:' + state.defeat : ''}`,
    `guld ${Math.floor(state.gold)} (${sign(perSeason(econ.goldNet))}) vete ${Math.floor(state.wheat)} (${sign(perSeason(econ.wheatNet))}) bröd ${Math.floor(state.bread)} (${sign(perSeason(econ.breadNet))}) trä ${Math.floor(state.wood)} (${sign(perSeason(econ.woodNet ?? econ.woodInc))}) sten ${Math.floor(state.stone)} (${sign(perSeason(econ.stoneInc))})`,
    `fisk ${Math.floor(state.fish || 0)} (${sign(perSeason(econ.fishNet || 0))}) äpplen ${Math.floor(state.apples || 0)} (${sign(perSeason(econ.applesNet || 0))}) kött ${Math.floor(state.meat || 0)} (${sign(perSeason(econ.meatNet || 0))}) öl ${Math.floor(state.beer || 0)} (${sign(perSeason(econ.beerNet || 0))})`,
    `järn ${Math.floor(state.iron || 0)} träkol ${Math.floor(state.charcoal || 0)} verktyg ${Math.floor(state.tools || 0)} vapen ${Math.floor(state.weapons || 0)} rustning ${Math.floor(state.armor || 0)} hudar ${Math.floor(state.hides || 0)} läder ${Math.floor(state.leather || 0)}`,
    `folk ${state.pop}/${cap || '–'} glädje ${Math.round(state.happiness)} hälsa ${Math.round(state.health == null ? 80 : state.health)} skatt ${taxInfo(state.taxRate).pct}% lediga ${getWorkforce().free} soldater ${state.units.length} fiender ${state.enemies.length}`,
    state.castle ? `borg ${state.castle.x},${state.castle.y} · räd om ${raidDaysText(raid.turnsLeft)}` : 'ingen borg, bygg castle X Y på gräs'
  ];
  const away = Object.keys(STORE_NAMES).map(key => [key, goodsOutside(key)]).filter(([, o]) => o.piles + o.homes + o.markets >= 1);
  if (away.length) lines.push('ute (travar/skafferier/marknad) ' + away.map(([key, o]) => `${STORE_NAMES[key]} ${Math.round(o.piles)}/${Math.round(o.homes)}/${Math.round(o.markets)}`).join(', '));
  const wf = getWorkforce();
  const built = [];
  for (const row of state.tiles) {
    for (const t of row) {
      if (!t.building || t.building.type === 'part') continue;
      const b = t.building;
      let extra = `n${b.level}`;
      if (isRuin(b)) extra += ' RUIN';
      else if (b.build) extra += ` byggs ${Math.floor(buildProgress(b.build) * 100)}%`;
      if (isBurning(b)) extra += ` BRINNER ${Math.round(b.fire.heat * 100)}%`;
      if (t.terrain !== 'water') extra += ' jord' + soilGrade(t);
      if (!b.build && JOBS[b.type]) {
        const want = wantedWorkers(b);
        extra += ` ${wf.staffed.get(`${t.x},${t.y}`) || 0}/${want} ${jobGroupOf(b.type)?.id || ''}`;
      }
      if (!b.build && pileFull(b)) extra += ' FULLT';
      if (!b.build && b.hungry > 10) extra += ' INGEN MAT';
      if (b.type === 'lumber' && !b.build) extra += lumberModeOf(b) === 'clear' ? ' fäll' : ' plantera';
      if (b.hp < b.maxHp) extra += ` hp${Math.ceil(b.hp)}`;
      built.push(`${b.type} ${t.x},${t.y} ${extra}`);
    }
  }
  lines.push('jobb ' + visibleJobGroups().map(g => g.id).join(','));
  const chops = chopSites().map(t => `skog ${t.x},${t.y} ${chopStatus(t)} ${Math.floor(chopProgress(t.chop) * 100)}%`);
  if (chops.length) lines.push('skövling ' + chops.join('; '));
  lines.push('byggnader ' + (built.length ? built.join('; ') : 'inga'));
  if (state.units.length) {
    lines.push('soldater ' + state.units.map((u, i) =>
      `${i + 1}:${u.type} ${Math.round(u.x)},${Math.round(u.y)} hp${Math.ceil(u.hp)} ${u.mode || 'near'}${u.guardTile ? '@' + u.guardTile.x + ',' + u.guardTile.y : ''}`
    ).join('; '));
  }
  if (state.enemies.length) {
    lines.push('fiender ' + state.enemies.map(e =>
      `${RAID_MISSION_NAME[e.mission] || e.mission || 'räd'} ${e.x},${e.y} hp${Math.ceil(e.hp)} → ${e.tx},${e.ty}`
    ).join('; '));
  }
  if (state.ships?.length) {
    const phases = { in: 'på väg in', ashore: 'vid stranden', out: 'seglar bort', sink: 'sjunker' };
    lines.push('skepp ' + state.ships.map(s => `${phases[s.phase]} ${s.land.x},${s.land.y} besättning ${s.phase === 'in' ? s.crew : s.aboard}`).join('; '));
  }
  const cx = state.castle ? state.castle.x : Math.floor(CONFIG.gridSize / 2);
  const cy = state.castle ? state.castle.y : Math.floor(CONFIG.gridSize / 2);
  const r = Math.max(4, Math.min(12, radius | 0));
  lines.push(`karta ${cx - r}..${cx + r},${cy - r}..${cy + r} .mager ,vanlig :bördig Tskog ^berg #järnberg ~vatten bokstav=byggnad`);
  for (let y = cy - r; y <= cy + r; y++) {
    let row = '';
    for (let x = cx - r; x <= cx + r; x++) {
      const t = state.tiles[y]?.[x];
      if (!t) { row += ' '; continue; }
      if (t.building) { const a = anchorOf(x, y); row += state.tiles[a.y][a.x].building.type[0]; }
      else if (t.terrain === 'water') row += '~';
      else if (t.terrain === 'bridge') row += '=';
      else if (t.terrain === 'forest') row += 'T';
      else if (t.terrain === 'mountain') row += '^';
      else if (t.terrain === 'ironhill') row += '#';
      else row += ['.', ',', ':'][soilGrade(t)] || ',';
    }
    lines.push(row);
  }
  return lines.join('\n');
}

function playDo(line) {
  const parts = String(line || '').trim().toLowerCase().split(/\s+/);
  const op = parts[0];
  if (!op || op === 'se' || op === 'look') return playLook();
  if (op === 'hjälp' || op === 'help') {
    return [
      'se | nytt | årstid N (spola fram) | vänta N (steg om 15 s)',
      'bygg TYP X Y | reparera X Y | riv X Y | rot X Y | skövla X Y | fyll X Y (vallgrav)',
      'värva sword|archer | bjud | skatt 0–50',
      'arbetare X Y N | tak virke 5 | upp X Y | ner X Y | upp bygge|åker|virke|vakt',
      'handel vete|bröd|trä|sten|öl köp|lasta|sälj | fest X Y',
      'läge N near|all | vakta N X Y | gå N X Y',
      'TYP: castle farm mill bakery bigbakery fishery orchard pasture cowpasture tannery well house lumber quarry market bigmarket tavern brewery church cathedral park square rider guardian infirmary firehouse bathhouse harbor charcoal ironmine smithy granary biggranary smokehouse saltcellar warehouse bigwarehouse teamster stable road stoneroad woodwall wall gate moat tower',
      'uppgradera X Y (Teamster) | smedja X Y tools|weapons|armor | skogshuggare X Y plantera|fäll'
    ].join('\n');
  }
  if (op === 'nytt' || op === 'new') {
    simQuiet = true;
    state = createNewState();
    paused = true;
    hideStartOverlay();
    hideEndScreen();
    CONFIG.gridSize = state.tiles.length;
    simQuiet = false;
    return playLook();
  }
  if (!state) return 'inget rike. skriv: nytt';
  simQuiet = true;
  let out = 'ok';
  try {
    if (op === 'bygg' || op === 'build') {
      const type = parts[1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!BUILD_DEFS[type]) out = 'okänd byggnad';
      else if (!placeBuilding(x, y, type)) out = 'gick inte att bygga';
    } else if (op === 'smedja' || op === 'craft') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const craft = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      if (!b || b.type !== 'smithy') out = 'ingen smedja där';
      else if (!['tools', 'weapons', 'armor'].includes(craft)) out = 'smedja X Y tools|weapons|armor';
      else b.craft = craft;
    } else if (op === 'skogshuggare' || op === 'sågverk' || op === 'virke') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const raw = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      const mode = raw === 'fäll' || raw === 'clear' ? 'clear' : raw === 'plantera' || raw === 'cycle' ? 'cycle' : null;
      if (!b || b.type !== 'lumber') out = 'ingen skogshuggare där';
      else if (!mode) out = 'skogshuggare X Y plantera|fäll';
      else b.lumberMode = mode;
    } else if (op === 'reparera' || op === 'repair') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      const hp = b && b.hp;
      const ruin = isRuin(b);
      if (ruin) rebuildRuin(x, y);
      else repairBuilding(x, y);
      if (!b || (ruin ? isRuin(b) : b.hp === hp)) out = 'gick inte att reparera';
    } else if (op === 'riv' || op === 'demolish') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const had = state.tiles[y]?.[x]?.building;
      demolishBuilding(x, y);
      if (!had || state.tiles[y][x].building) out = 'gick inte att riva';
    } else if (op === 'rot' || op === 'rotate') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !canRotateType(b.type)) out = 'går inte att vrida';
      else rotatePlaced(b);
    } else if (op === 'värva' || op === 'recruit') {
      if (!recruit(parts[1])) out = recruitProblem(parts[1]) || 'gick inte';
    } else if (op === 'bjud' || op === 'nybyggare') {
      if (!buyPerson()) out = personProblem() || 'gick inte';
    } else if (op === 'skatt' || op === 'tax') {
      const raw = String(parts[1] || '').replace('%', '');
      const mapped = raw === 'low' ? 5 : raw === 'high' ? 25 : raw === 'normal' ? 10 : Number(raw);
      if (!Number.isFinite(mapped)) out = 'skatt: 0–50';
      else state.taxRate = normalizeTax(mapped);
    } else if (op === 'skövla' || op === 'spräng' || op === 'clear') {
      out = clearTerrain(Number(parts[1]), Number(parts[2])) ? 'ok' : 'gick inte';
    } else if (op === 'fyll' || op === 'fill') {
      out = fillMoat(Number(parts[1]), Number(parts[2])) ? 'ok' : 'gick inte';
    } else if (op === 'arbetare' || op === 'wanted') {
      const x = Number(parts[1]), y = Number(parts[2]), n = Number(parts[3]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !JOBS[b.type] || Number.isNaN(n)) out = 'arbetare X Y antal';
      else {
        const cap = jobCap(b);
        const next = Math.max(0, Math.min(cap, n));
        b.wanted = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'tak' || op === 'max') {
      const aliases = { virke: 'wood', bygge: 'build', bygg: 'build', vakt: 'tower', åker: 'farm', aker: 'farm', sten: 'quarry' };
      const named = aliases[parts[1]] || JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const n = Number(parts[2]);
      const group = JOB_GROUP_DEFS.find(g => g.id === named);
      if (!group || Number.isNaN(n)) out = 'tak yrke antal';
      else {
        const cap = groupSpotCap(state, group);
        const next = Math.max(0, Math.min(cap, n));
        state.jobMax = state.jobMax || {};
        state.jobMax[named] = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'upp' || op === 'ner') {
      const step = op === 'upp' ? -1 : 1;
      const aliases = { virke: 'wood', bygge: 'build', bygg: 'build', vakt: 'tower', åker: 'farm', aker: 'farm', sten: 'quarry' };
      const named = aliases[parts[1]] || JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const ok = named ? moveJobGroup(named, step) : moveJob(Number(parts[1]), Number(parts[2]), step);
      if (!ok) out = 'gick inte att flytta';
    } else if (op === 'handel' || op === 'trade') {
      const goods = { vete: 'wheat', wheat: 'wheat', bröd: 'bread', brod: 'bread', bread: 'bread', trä: 'wood', tra: 'wood', wood: 'wood', sten: 'stone', stone: 'stone', öl: 'beer', ol: 'beer', beer: 'beer', fisk: 'fish', fish: 'fish', äpplen: 'apples', apples: 'apples', kött: 'meat', kott: 'meat', meat: 'meat' };
      const dirs = { köp: 'buy', kop: 'buy', buy: 'buy', sälj: 'sell', salj: 'sell', sell: 'sell', lasta: 'load', load: 'load' };
      const good = goods[parts[1]], dir = dirs[parts[2]];
      if (!good || !dir) out = 'handel vete|bröd|trä|sten|öl köp|lasta|sälj';
      else if (state[good] == null && !['wheat', 'bread', 'wood', 'stone'].includes(good)) out = 'varan finns inte';
      else if (!trade(good, dir)) out = tradeProblem() || 'gick inte att handla';
    } else if (op === 'uppgradera' || op === 'upgrade') {
      if (!buyGear(Number(parts[1]), Number(parts[2]))) out = 'gick inte att uppgradera';
    } else if (op === 'fest') {
      const x = Number(parts[1]), y = Number(parts[2]);
      if (!holdFest(x, y)) out = festProblem(x, y) || 'gick inte';
    } else if (op === 'läge' || op === 'lage' || op === 'mode') {
      const u = state.units[Number(parts[1]) - 1];
      const mode = parts[2] === 'all' || parts[2] === 'alla' ? 'all' : parts[2] === 'near' || parts[2] === 'nära' || parts[2] === 'nara' ? 'near' : null;
      if (!u || !mode) out = 'läge N near|all';
      else { u.mode = mode; u.guardTile = null; }
    } else if (op === 'vakta' || op === 'guard') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'ingen soldat med det numret';
      else if (!state.tiles[y]?.[x]?.building) out = 'ingen byggnad där';
      else { u.mode = 'guard'; u.guardTile = { x, y }; }
    } else if (op === 'gå' || op === 'go') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'ingen soldat med det numret';
      else moveTo(u, x, y, Math.hypot(x - u.x, y - u.y) / unitSpeed(u));
    } else if (op === 'årstid' || op === 'season' || op === 'vänta' || op === 'wait' || op === 'step') {
      const asSeasons = op === 'årstid' || op === 'season';
      const n = Math.max(1, Math.min(asSeasons ? 8 : 30, Number(parts[1]) || 1)) * (asSeasons ? CONFIG.seasonDays : 1);
      for (let i = 0; i < n && !state.defeat; i++) playAdvanceDay();
    } else out = 'okänt kommando. skriv: hjälp';
  } finally {
    simQuiet = false;
  }
  if (state.defeat) return `slut ${state.defeat} år ${yearOf(state.turn)}\n` + playLook();
  return out === 'ok' ? playLook() : out;
}

window.KronaPlay = { look: playLook, do: playDo, help: () => playDo('hjälp') };

function hideStartOverlay() {
  const overlay = document.getElementById('startOverlay');
  overlay.classList.add('hidden');
  overlay.style.display = 'none';
  overlay.style.pointerEvents = 'none';
}

function handleStartNew(dev = false) {
  sound.click();
  state = createNewState();
  if (dev === true) {
    state.dev = true;
    for (const key of ['gold', 'wheat', 'bread', 'wood', 'stone', 'beer', 'iron', 'charcoal', 'tools', 'weapons', 'armor', 'hides', 'leather', 'fish', 'apples', 'meat']) {
      state[key] = 999999;
    }
    state.health = 100;
    state.happiness = 100;
  }
  paused = false;
  saveGame(true);
  centerCamera();
  hideStartOverlay();
  hideEndScreen();
  startCastleStep();
  updateUI();
  window.View3D?.render(0.016);
}

function handleStartLoad() {
  sound.click();
  if (loadGame()) {
    focusCastle();
    hideStartOverlay();
    startCastleStep();
    paused = Boolean(state.castle);
    updateUI();
    render(0.016);
  } else {
    handleStartNew();
  }
}

document.getElementById('startNewBtn').addEventListener('click', () => handleStartNew());
document.getElementById('startDevBtn').addEventListener('click', () => handleStartNew(true));
document.getElementById('endNewBtn').addEventListener('click', () => {
  if (state.match) { location.reload(); return; }
  cancelBuildSelection();
  handleStartNew();
});
document.getElementById('startLoadBtn').addEventListener('click', handleStartLoad);

function initIcons() {
  const hud = document.getElementById('topHud');
  const hudItems = HUD_LAYOUT.map(k => HUD_GROUPS.find(g => g.key === k) || HUD_RES.find(r => r.key === k));
  hud.innerHTML = hudItems.map(r => `
    <button type="button" class="hud-chip" data-inspect="${r.inspect || r.key}">
      <span class="hud-icon" id="hudIcon${r.id}"></span>
      <span class="hud-val" id="val${r.id}">–</span>
      <span class="hud-sub" id="sub${r.id}"></span>
    </button>`).join('');
  for (const r of hudItems) document.getElementById(`hudIcon${r.id}`).innerHTML = svgIcon(r.icon, 20);
  bindHudInspect();
  document.getElementById('hudIconPop').innerHTML = svgIcon('pop', 20);
  document.getElementById('hudIconHappy').innerHTML = svgIcon('happy', 20);
  document.getElementById('hudIconHealth').innerHTML = svgIcon('health', 20);
  document.getElementById('hudIconSeason').innerHTML = svgIcon('season', 20);
  document.getElementById('buildBtnIcon').innerHTML = svgIcon('build', 18);
  document.getElementById('startBadge').innerHTML = svgIcon('crown', 34);
  document.getElementById('endBadge').innerHTML = svgIcon('crown', 34);
  updateClockButtons();
}

initIcons();
refreshLoadButton();
state = createNewState();
centerCamera();
updateUI();
requestAnimationFrame(loop);
