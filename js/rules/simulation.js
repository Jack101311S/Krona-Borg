// Speltakten: dagsslut, vinst och förlust, tidssteg samt spara och ladda.

function emitTurnFloatingPopups(econ) {
  for (const item of econ.yields.slice(0, 14)) {
    spawnFloatingText(item.x, item.y, item.text, item.color);
  }
  if (econ.taxGold > 0) {
    spawnFloatingText(state.castle.x, state.castle.y, `+${econ.taxGold} skatt`, '#fbbf24');
  }
}

function showEndScreen(title, text) {
  closeAllDrawers();
  document.getElementById('endTitle').textContent = title;
  document.getElementById('endText').textContent = text;
  document.getElementById('endOverlay').style.display = 'flex';
}

function hideEndScreen() {
  document.getElementById('endOverlay').style.display = 'none';
}

// Kontrolleras efter varje tur
function checkOutcome() {
  if (!state.defeat) return;
  if (simQuiet || state.match) return; // en match avslutas av endMatch
  // Ett förlorat rike ska inte gå att ladda igen
  try { localStorage.removeItem(CONFIG.saveKey); } catch (e) {}
  refreshLoadButton();
  const why = state.defeat === 'castle'
    ? 'Fienderna har stormat kungaborgen.'
    : 'Brödet tog slut och alla invånare har lämnat ön.';
  sound.alert();
  showEndScreen('Riket har fallit', `${why} Du höll ut till ${CONFIG.seasons[state.seasonIdx].name.toLowerCase()}n år ${yearOf(state.turn)}.`);
}

// === BOENDE START: DAILY ===
// Ändrar glädjen i alla bostäder lika mycket (rånare, fest)
function shiftAllJoy(s, delta) {
  for (const h of homeListOf(s)) h.b.joy = Math.round(Math.max(0, Math.min(100, joyOf(s, h.b) + delta)) * 10) / 10;
  syncPop(s);
  if (!homeListOf(s).length) s.happiness = Math.max(0, Math.min(100, (s.happiness || 0) + delta));
}
// Oddsen växer kvadratiskt: 0 vid tröskeln, max vid 0.
function riskCurve(value, threshold, max) {
  if (value >= threshold) return 0;
  const t = (threshold - value) / threshold;
  return max * t * t;
}
// Varje bostads glädje glider mot sitt mål, varje invånares hälsa mot sitt. Missnöjda flyttar ut, sjuka kan dö.
function applyDailyFolk(s, econ) {
  const B = CONFIG.balance;
  const homes = homeListOf(s);
  if (!homes.length) return;
  const targets = new Map((econ.homeTargets || []).map(t => [t.b, t]));
  let left = 0, died = 0;
  for (const h of homes) {
    const folk = h.b.folk || (h.b.folk = []);
    const t = targets.get(h.b);
    const joy = joyOf(s, h.b);
    if (t) h.b.joy = Math.round(Math.max(5, Math.min(100, joy + (t.joyTarget - joy) * B.happyRate)) * 10) / 10;
    const base = t ? t.hpBase : B.healthBase;
    const keep = [];
    for (const r of folk) {
      r.hp = Math.max(0, Math.min(100, r.hp + (Math.max(0, Math.min(100, base + r.con)) - r.hp) * B.healthRate));
      if (Math.random() < riskCurve(r.hp, B.dieBelow, B.dieMax)) { died++; continue; }
      if (Math.random() < riskCurve(h.b.joy, B.leaveBelow, B.leaveMax)) { left++; continue; }
      keep.push(r);
    }
    h.b.folk = keep;
  }
  syncPop(s, homes);
  trimUnits(s);
  if (died || left) {
    rebuildVillagers(s);
    if (!simQuiet) {
      const msg = [left && `${left} flyttade ut`, died && `${died} dog`].filter(Boolean).join(', ');
      showToast(msg.charAt(0).toUpperCase() + msg.slice(1));
    }
  }
  if (s.pop <= 0) s.defeat = 'deserted';
}
// === BOENDE END: DAILY ===

// Körs när en dag har gått: folk flyttar in eller ut, årstiden byts och räder landstiger
function endDay() {
  const econ = computeEconomy(state);

  applyDailyFolk(state, econ);

  if (!simQuiet) emitTurnFloatingPopups(econ);
  const oldSeason = state.seasonIdx;
  state.turn += 1;
  state.seasonIdx = Math.floor((state.turn - 1) / CONFIG.seasonDays) % CONFIG.seasons.length;
  // === NYA-BYGGNADER START: SPOIL ===
  if (state.seasonIdx !== oldSeason) {
    const lost = spoilFresh(state);
    spoilPlaces(state);
    const names = Object.keys(lost).map(k => `${lost[k]} ${STORE_NAMES[k]}`);
    if (names.length && !simQuiet) showToast(`Surnat: ${names.join(', ')}. Bygg rökbod eller saltkällare.`);
  }
  // === NYA-BYGGNADER END: SPOIL ===
  startFires();
  spawnEnemiesIfDue();
  if (!simQuiet) {
    sound.turn();
    saveGame(true);
    refreshOpenSheet();
  }
}

// Resurserna rinner in löpande; hela enheter flyttas över till förrådet
function flowResources(dt) {
  const econ = computeEconomy(state);
  flowPlaces(dt, econ);
  feedHerds(dt);
  // Guld, slitage på verktyg och det borgens folk äter dras direkt, borgens lager först. Allt annat bärs.
  const rates = { gold: econ.goldNet, tools: -econ.toolsUsed };
  for (const [key, n] of Object.entries(econ.castleUsed)) rates[key] = (rates[key] || 0) - n;
  state.acc = state.acc || {};
  for (const [key, perDay] of Object.entries(rates)) {
    state.acc[key] = (state.acc[key] || 0) + perDay * dt / CONFIG.daySeconds;
    const whole = Math.trunc(state.acc[key]);
    if (whole) {
      state.acc[key] -= whole;
      addGoods(key, whole);
    }
  }
}

let paused = false;
let simQuiet = false;
let gameSpeed = 1;
let hudTimer = 0;
let saveTimer = 0;

const isRunning = () => Boolean(state && state.castle && !state.defeat && !paused &&
  document.getElementById('startOverlay').style.display === 'none');

// Ett litet tidssteg i spelet
function simulate(dt) {
  updateVillagers(dt);
  updateFires(dt);
  flowResources(dt);
  updateTowers(dt);
  updateUnits(dt);
  updateEnemies(dt);
  updateShips(dt);
  updateBoats(dt);
  if (!state.defeat) updateMigration(dt);
  state.dayTime = (state.dayTime || 0) + dt;
  if (state.dayTime >= CONFIG.daySeconds && !state.defeat) {
    state.dayTime -= CONFIG.daySeconds;
    endDay();
  }
}

function tickGame(dt) {
  if (state?.match) {
    if (state.match.over) return;
    simulateMatch();
  } else {
    if (!isRunning()) return;
    // Vid 2× körs två vanliga steg, så att rörelser och strider räknas lika noga
    const steps = Math.ceil(gameSpeed);
    for (let i = 0; i < steps && !state.defeat; i++) simulate(dt * gameSpeed / steps);
  }
  if (state.defeat && !state.match) {
    updateHud();
    checkOutcome();
    return;
  }
  hudTimer += dt;
  if (hudTimer >= 0.25) {
    hudTimer = 0;
    refreshLive();
    if (state.match) { updateMatchBar(); updateMatch(); }
  }
  saveTimer += dt;
  if (saveTimer >= 5) {
    saveTimer = 0;
    saveGame(true);
  }
}

// Uppdaterar siffror och knappar utan att bygga om öppna menyer
function refreshLive() {
  updateHud();
  renderUnitPanel();
  if (selectedBuildId) renderPlacePanel();
  if (document.getElementById('buildDrawer').classList.contains('open')) {
    for (const card of document.querySelectorAll('.build-card')) {
      card.classList.toggle('unaffordable', !canAfford(BUILD_DEFS[card.dataset.id].cost));
    }
  }
  if (activeSheet) {
    document.querySelectorAll('[data-recruit]').forEach(b => { b.disabled = Boolean(recruitProblem(b.dataset.recruit)); });
    document.querySelectorAll('[data-trade]').forEach(b => { b.disabled = !canTrade(...b.dataset.trade.split(':')); });
    document.querySelectorAll('[data-buy-person]').forEach(b => { b.disabled = Boolean(personProblem()); });
  }
}

// Öppna informationsrutor ritas om en gång per dag, utan att tappa rullningsläget
function refreshOpenSheet() {
  if (joyView) renderJoyPanel();
  if (!activeSheet) return;
  const modal = document.getElementById('sheetModal');
  const top = modal.scrollTop;
  if (activeSheet.type === 'match') openMatchSheet();
  else if (activeSheet.type === 'tile') openTileSheet(activeSheet.x, activeSheet.y);
  else openHudSheet(activeSheet.key);
  modal.scrollTop = top;
}

function setPaused(value) {
  if (state?.match) return; // en match följer serverns klocka
  paused = value;
  updateClockButtons();
}

function updateClockButtons() {
  const pause = document.getElementById('pauseBtn');
  pause.innerHTML = svgIcon(paused ? 'play' : 'pause', 22);
  pause.setAttribute('aria-label', paused ? 'Fortsätt' : 'Pausa');
  pause.title = paused ? 'Fortsätt' : 'Pausa';
  pause.classList.toggle('next-btn', paused);
  pause.classList.toggle('active', false);
  const skipIcon = { 0.5: 'skip1', 1: 'skip2', 2: 'skip3' };
  const ready = Boolean(state && state.castle);
  pause.disabled = !ready;
  document.querySelectorAll('[data-speed]').forEach(btn => {
    const speed = Number(btn.dataset.speed);
    btn.innerHTML = svgIcon(skipIcon[speed], 20);
    btn.classList.toggle('active', !paused && gameSpeed === speed);
    btn.disabled = !ready;
  });
}

/* ============================================================================
   SPARA / LADDA
   ============================================================================ */
function saveGame(silent = false) {
  try {
    if (simQuiet) return;
    if (!state || state.visit) return;
    localStorage.setItem(state.match ? CONFIG.matchSaveKey : CONFIG.saveKey, JSON.stringify({ ...state, inHands: goodsInHands() }));
    if (!silent) showToast('Riket är sparat');
    refreshLoadButton();
  } catch (e) {
    if (!silent) showToast('Kunde inte spara');
  }
}

const loadMatch = () => loadGame(CONFIG.matchSaveKey);
function loadGame(key = CONFIG.saveKey) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.tiles) return false;
    state = parsed;
    CONFIG.gridSize = state.tiles.length;
    state.enemies = state.enemies || [];
    state.ships = state.ships || [];
    for (const row of state.tiles) {
      for (const t of row) {
        if (t.terrain === 'fertile') { t.terrain = 'grass'; t.soil = 2; }
        // Vatten och bro hör hit: en bro (även en som byggs) har alltid en väg-byggnad på sig
        if (t.terrain === 'hill' || t.terrain === 'sand' || (t.building && t.terrain !== 'water' && t.terrain !== 'bridge' && BLOCKED_TERRAIN.includes(t.terrain))) t.terrain = 'grass';
        if (t.soil == null && t.terrain !== 'water') t.soil = ((t.x * 73 + t.y * 157 + (state.seed || 3)) % 10) > 7 ? 2 : ((t.x * 73 + t.y * 157) % 10) > 3 ? 1 : 0;
      }
    }
    if (state.castle === undefined) {
      const t = state.tiles.flat().find(t => t.building && t.building.type === 'castle');
      state.castle = t ? { x: t.x, y: t.y } : null;
    }
    if (!state.units) {
      state.units = [];
      for (let i = 0; state.castle && i < Math.min(3, state.soldiers || 0); i++) addUnit('sword');
      delete state.soldiers;
    }
    if (state.fish == null) state.fish = 0;
    if (state.apples == null) state.apples = 0;
    if (state.meat == null) state.meat = 0;
    if (state.health == null) state.health = 80;
    if (state.beer == null) state.beer = 0;
    for (const key of ['iron', 'charcoal', 'tools', 'weapons', 'armor', 'hides', 'leather']) {
      if (state[key] == null) state[key] = 0;
    }
    state.taxRate = normalizeTax(state.taxRate);
    ensureJobOrder(state);
    if (!state.jobMax || typeof state.jobMax !== 'object') state.jobMax = {};
    if (!state.wages || typeof state.wages !== 'object') state.wages = {};
    for (const row of state.tiles) {
      for (const tt of row) {
        // Stenmuren tål mer än förr. Murar i äldre sparfiler följer med och är lika hela som de var.
        if (tt.building?.type === 'wall' && tt.building.maxHp > 0) {
          const max = Math.round(BUILD_DEFS.wall.maxHp * (1 + ((tt.building.level || 1) - 1) * 0.35));
          if (tt.building.maxHp < max) {
            tt.building.hp = Math.round(tt.building.hp * max / tt.building.maxHp);
            tt.building.maxHp = max;
          }
        }
        if (tt.building?.type === 'smithy' && !tt.building.craft) tt.building.craft = 'tools';
        if (tt.building?.type === 'lumber' && !tt.building.lumberMode) tt.building.lumberMode = 'cycle';
      }
    }
    rescueStuckEnemies();
    recalcPop(state);
    unpackGoods(state);
    rebuildVillagers(state);
    return true;
  } catch (e) {
    return false;
  }
}

function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(CONFIG.saveKey));
  } catch (e) {
    return false;
  }
}

function refreshLoadButton() {
  const btn = document.getElementById('startLoadBtn');
  if (btn) btn.style.display = hasSavedGame() ? 'flex' : 'none';
}
