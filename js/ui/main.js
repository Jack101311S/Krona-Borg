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
  if (!state) return 'no realm';
  const econ = computeEconomy();
  const cap = state.castle ? getPopCapacity() : 0;
  const raid = state.castle ? getNextRaidTurnInfo() : { turnsLeft: '–' };
  const sign = n => (n > 0 ? '+' : '') + Math.round(n);
  const lines = [
    `year ${yearOf(state.turn)} ${econ.season.name}${state.defeat ? ' DEFEAT:' + state.defeat : ''}`,
    `gold ${Math.floor(state.gold)} (${sign(perSeason(econ.goldNet))}) wheat ${Math.floor(state.wheat)} (${sign(perSeason(econ.wheatNet))}) bread ${Math.floor(state.bread)} (${sign(perSeason(econ.breadNet))}) wood ${Math.floor(state.wood)} (${sign(perSeason(econ.woodNet ?? econ.woodInc))}) stone ${Math.floor(state.stone)} (${sign(perSeason(econ.stoneInc))})`,
    `fish ${Math.floor(state.fish || 0)} (${sign(perSeason(econ.fishNet || 0))}) apples ${Math.floor(state.apples || 0)} (${sign(perSeason(econ.applesNet || 0))}) meat ${Math.floor(state.meat || 0)} (${sign(perSeason(econ.meatNet || 0))}) beer ${Math.floor(state.beer || 0)} (${sign(perSeason(econ.beerNet || 0))})`,
    `iron ${Math.floor(state.iron || 0)} charcoal ${Math.floor(state.charcoal || 0)} tools ${Math.floor(state.tools || 0)} weapons ${Math.floor(state.weapons || 0)} armor ${Math.floor(state.armor || 0)} hides ${Math.floor(state.hides || 0)} leather ${Math.floor(state.leather || 0)}`,
    `pop ${state.pop}/${cap || '–'} happy ${Math.round(state.happiness)} health ${Math.round(state.health == null ? 80 : state.health)} tax ${taxInfo(state.taxRate).pct}% idle ${getWorkforce().free} soldiers ${state.units.length} enemies ${state.enemies.length}`,
    state.castle ? `keep ${state.castle.x},${state.castle.y} · raid in ${raidDaysText(raid.turnsLeft)}` : 'no keep, build castle X Y on grass'
  ];
  const away = Object.keys(STORE_NAMES).map(key => [key, goodsOutside(key)]).filter(([, o]) => o.piles + o.homes + o.markets >= 1);
  if (away.length) lines.push('outside (piles/pantries/market) ' + away.map(([key, o]) => `${STORE_NAMES[key]} ${Math.round(o.piles)}/${Math.round(o.homes)}/${Math.round(o.markets)}`).join(', '));
  const wf = getWorkforce();
  const built = [];
  for (const row of state.tiles) {
    for (const t of row) {
      if (!t.building || t.building.type === 'part') continue;
      const b = t.building;
      let extra = `n${b.level}`;
      if (isRuin(b)) extra += ' RUIN';
      else if (b.build) extra += ` building ${Math.floor(buildProgress(b.build) * 100)}%`;
      if (isBurning(b)) extra += ` BURNING ${Math.round(b.fire.heat * 100)}%`;
      if (t.terrain !== 'water') extra += ' soil' + soilGrade(t);
      if (!b.build && JOBS[b.type]) {
        const want = wantedWorkers(b);
        extra += ` ${wf.staffed.get(`${t.x},${t.y}`) || 0}/${want} ${jobGroupOf(b.type)?.id || ''}`;
      }
      if (!b.build && pileFull(b)) extra += ' FULL';
      if (!b.build && b.hungry > 10) extra += ' NO FOOD';
      if (b.type === 'lumber' && !b.build) extra += lumberModeOf(b) === 'clear' ? ' clear' : ' cycle';
      if (b.hp < b.maxHp) extra += ` hp${Math.ceil(b.hp)}`;
      built.push(`${b.type} ${t.x},${t.y} ${extra}`);
    }
  }
  lines.push('jobs ' + visibleJobGroups().map(g => g.id).join(','));
  const chops = chopSites().map(t => `forest ${t.x},${t.y} ${chopStatus(t)} ${Math.floor(chopProgress(t.chop) * 100)}%`);
  if (chops.length) lines.push('clearing ' + chops.join('; '));
  lines.push('buildings ' + (built.length ? built.join('; ') : 'none'));
  if (state.units.length) {
    lines.push('soldiers ' + state.units.map((u, i) =>
      `${i + 1}:${u.type} ${Math.round(u.x)},${Math.round(u.y)} hp${Math.ceil(u.hp)} ${u.mode || 'near'}${u.guardTile ? '@' + u.guardTile.x + ',' + u.guardTile.y : ''}`
    ).join('; '));
  }
  if (state.enemies.length) {
    lines.push('enemies ' + state.enemies.map(e =>
      `${RAID_MISSION_NAME[e.mission] || e.mission || 'raid'} ${e.x},${e.y} hp${Math.ceil(e.hp)} → ${e.tx},${e.ty}`
    ).join('; '));
  }
  if (state.ships?.length) {
    const phases = { in: 'approaching', ashore: 'ashore', out: 'sailing away', sink: 'sinking' };
    lines.push('ships ' + state.ships.map(s => `${phases[s.phase]} ${s.land.x},${s.land.y} crew ${s.phase === 'in' ? s.crew : s.aboard}`).join('; '));
  }
  const cx = state.castle ? state.castle.x : Math.floor(CONFIG.gridSize / 2);
  const cy = state.castle ? state.castle.y : Math.floor(CONFIG.gridSize / 2);
  const r = Math.max(4, Math.min(12, radius | 0));
  lines.push(`map ${cx - r}..${cx + r},${cy - r}..${cy + r} .poor ,avg :fertile Tforest ^mountain #ironhill ~water letter=building`);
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
  if (!op || op === 'look') return playLook();
  if (op === 'help') {
    return [
      'look | new | season N (fast-forward) | wait N (15 s steps)',
      'build TYPE X Y | repair X Y | demolish X Y | rotate X Y | clear X Y | fill X Y (moat)',
      'recruit sword|archer | invite | tax 0–50',
      'wanted X Y N | max wood 5 | up X Y | down X Y | up build|farm|wood|tower',
      'trade wheat|bread|wood|stone|beer buy|load|sell | feast X Y',
      'mode N near|all | guard N X Y | go N X Y',
      'TYPE: castle farm mill bakery bigbakery fishery orchard pasture cowpasture tannery well house lumber quarry market bigmarket tavern brewery church cathedral park square rider guardian infirmary firehouse bathhouse harbor charcoal ironmine smithy granary biggranary smokehouse saltcellar warehouse bigwarehouse teamster stable road stoneroad woodwall wall gate moat tower',
      'upgrade X Y (Teamster) | craft X Y tools|weapons|armor | lumber X Y cycle|clear'
    ].join('\n');
  }
  if (op === 'new') {
    simQuiet = true;
    state = createNewState();
    paused = true;
    hideStartOverlay();
    hideEndScreen();
    CONFIG.gridSize = state.tiles.length;
    simQuiet = false;
    return playLook();
  }
  if (!state) return 'no realm. type: new';
  simQuiet = true;
  let out = 'ok';
  try {
    if (op === 'build') {
      const type = parts[1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!BUILD_DEFS[type]) out = 'unknown building';
      else if (!placeBuilding(x, y, type)) out = 'could not build';
    } else if (op === 'craft') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const craft = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      if (!b || b.type !== 'smithy') out = 'no smithy there';
      else if (!['tools', 'weapons', 'armor'].includes(craft)) out = 'craft X Y tools|weapons|armor';
      else b.craft = craft;
    } else if (op === 'lumber') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const raw = parts[3];
      const b = state.tiles[y]?.[x]?.building;
      const mode = raw === 'clear' ? 'clear' : raw === 'cycle' ? 'cycle' : null;
      if (!b || b.type !== 'lumber') out = 'no woodcutter there';
      else if (!mode) out = 'lumber X Y cycle|clear';
      else b.lumberMode = mode;
    } else if (op === 'repair') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      const hp = b && b.hp;
      const ruin = isRuin(b);
      if (ruin) rebuildRuin(x, y);
      else repairBuilding(x, y);
      if (!b || (ruin ? isRuin(b) : b.hp === hp)) out = 'could not repair';
    } else if (op === 'demolish') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const had = state.tiles[y]?.[x]?.building;
      demolishBuilding(x, y);
      if (!had || state.tiles[y][x].building) out = 'could not demolish';
    } else if (op === 'rot' || op === 'rotate') {
      const x = Number(parts[1]), y = Number(parts[2]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !canRotateType(b.type)) out = 'cannot rotate';
      else rotatePlaced(b);
    } else if (op === 'recruit') {
      if (!recruit(parts[1])) out = recruitProblem(parts[1]) || 'failed';
    } else if (op === 'invite') {
      if (!buyPerson()) out = personProblem() || 'failed';
    } else if (op === 'tax') {
      const raw = String(parts[1] || '').replace('%', '');
      const mapped = raw === 'low' ? 5 : raw === 'high' ? 25 : raw === 'normal' ? 10 : Number(raw);
      if (!Number.isFinite(mapped)) out = 'tax: 0–50';
      else state.taxRate = normalizeTax(mapped);
    } else if (op === 'clear') {
      out = clearTerrain(Number(parts[1]), Number(parts[2])) ? 'ok' : 'failed';
    } else if (op === 'fill') {
      out = fillMoat(Number(parts[1]), Number(parts[2])) ? 'ok' : 'failed';
    } else if (op === 'wanted') {
      const x = Number(parts[1]), y = Number(parts[2]), n = Number(parts[3]);
      const b = state.tiles[y]?.[x]?.building;
      if (!b || !JOBS[b.type] || Number.isNaN(n)) out = 'wanted X Y count';
      else {
        const cap = jobCap(b);
        const next = Math.max(0, Math.min(cap, n));
        b.wanted = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'max') {
      const named = JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const n = Number(parts[2]);
      const group = JOB_GROUP_DEFS.find(g => g.id === named);
      if (!group || Number.isNaN(n)) out = 'max job count';
      else {
        const cap = groupSpotCap(state, group);
        const next = Math.max(0, Math.min(cap, n));
        state.jobMax = state.jobMax || {};
        state.jobMax[named] = next === cap ? null : next;
        applyStaffing();
      }
    } else if (op === 'up' || op === 'down') {
      const step = op === 'up' ? -1 : 1;
      const named = JOB_GROUP_DEFS.find(g => g.id === parts[1] || g.name.toLowerCase() === parts[1] || g.types.includes(parts[1]))?.id;
      const ok = named ? moveJobGroup(named, step) : moveJob(Number(parts[1]), Number(parts[2]), step);
      if (!ok) out = 'could not move';
    } else if (op === 'trade') {
      const goods = { wheat: 'wheat', bread: 'bread', wood: 'wood', stone: 'stone', beer: 'beer', fish: 'fish', apples: 'apples', meat: 'meat' };
      const dirs = { buy: 'buy', sell: 'sell', load: 'load' };
      const good = goods[parts[1]], dir = dirs[parts[2]];
      if (!good || !dir) out = 'trade wheat|bread|wood|stone|beer buy|load|sell';
      else if (state[good] == null && !['wheat', 'bread', 'wood', 'stone'].includes(good)) out = 'unknown good';
      else if (!trade(good, dir)) out = tradeProblem() || 'could not trade';
    } else if (op === 'upgrade') {
      if (!buyGear(Number(parts[1]), Number(parts[2]))) out = 'could not upgrade';
    } else if (op === 'feast') {
      const x = Number(parts[1]), y = Number(parts[2]);
      if (!holdFest(x, y)) out = festProblem(x, y) || 'failed';
    } else if (op === 'mode') {
      const u = state.units[Number(parts[1]) - 1];
      const mode = parts[2] === 'all' ? 'all' : parts[2] === 'near' ? 'near' : null;
      if (!u || !mode) out = 'mode N near|all';
      else { u.mode = mode; u.guardTile = null; }
    } else if (op === 'guard') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'no soldier with that number';
      else if (!state.tiles[y]?.[x]?.building) out = 'no building there';
      else { u.mode = 'guard'; u.guardTile = { x, y }; }
    } else if (op === 'go') {
      const u = state.units[Number(parts[1]) - 1];
      const x = Number(parts[2]), y = Number(parts[3]);
      if (!u) out = 'no soldier with that number';
      else moveTo(u, x, y, Math.hypot(x - u.x, y - u.y) / unitSpeed(u));
    } else if (op === 'season' || op === 'wait' || op === 'step') {
      const asSeasons = op === 'season';
      const n = Math.max(1, Math.min(asSeasons ? 8 : 30, Number(parts[1]) || 1)) * (asSeasons ? CONFIG.seasonDays : 1);
      for (let i = 0; i < n && !state.defeat; i++) playAdvanceDay();
    } else out = 'unknown command. type: help';
  } finally {
    simQuiet = false;
  }
  if (state.defeat) return `over ${state.defeat} year ${yearOf(state.turn)}\n` + playLook();
  return out === 'ok' ? playLook() : out;
}

window.KronaPlay = { look: playLook, do: playDo, help: () => playDo('help') };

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
