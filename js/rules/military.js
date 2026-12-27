// Strid: soldater, räder, belägring och torn.

// ---------- Soldater ----------
const UNIT_DEFS = {
  // atk = skada per hugg/skott, speed = rutor per sekund
  // En enhet ritas som en liten trupp figurer, men har en enda uppsättning värden
  sword: { name: 'Swordsman', cost: { gold: 10, bread: 3, weapons: 1 }, hp: 140, atk: 14, armor: 6, range: 1, speed: 1.1 },
  archer: { name: 'Archer', cost: { gold: 10, wood: 4, bread: 2, weapons: 1 }, hp: 85, atk: 9, armor: 2, range: 3, speed: 0.75 }
};
const UNIT_UPKEEP = 1; // plus lön (se WAGE_LEVELS)
let selectedUnitIds = new Set();
let selectedTiles = []; // [{ x, y }] för markerade byggnader eller skog/berg
let pickingGuardBuilding = false;
function getSelectedUnits() {
  if (!state || !state.units) { selectedUnitIds.clear(); return []; }
  const alive = new Set(state.units.map(u => u.id));
  for (const id of selectedUnitIds) {
    if (!alive.has(id)) selectedUnitIds.delete(id);
  }
  return state.units.filter(u => selectedUnitIds.has(u.id));
}

function getBoxSelection(box) {
  const result = { unitIds: [], buildingTiles: [], terrainTiles: [] };
  if (!box || !state || !window.View3D) return result;
  const minX = Math.min(box.x1, box.x2), maxX = Math.max(box.x1, box.x2);
  const minY = Math.min(box.y1, box.y2), maxY = Math.max(box.y1, box.y2);
  const inBox = (p) => p && p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;

  for (const u of (state.units || [])) {
    const at = drawPos(u);
    if (inBox(window.View3D.project(at.x + 0.5, at.y + 0.5, 0.3))) result.unitIds.push(u.id);
  }
  if (result.unitIds.length > 0) return result;

  for (const row of state.tiles) {
    for (const t of row) {
      if (t.building && t.building.type !== 'part') {
        if (inBox(window.View3D.project(t.x + 0.5, t.y + 0.5, 0.25))) result.buildingTiles.push({ x: t.x, y: t.y });
      } else if (t.terrain === 'forest' || t.terrain === 'mountain' || t.terrain === 'ironhill') {
        if (inBox(window.View3D.project(t.x + 0.5, t.y + 0.5, 0.2))) result.terrainTiles.push({ x: t.x, y: t.y });
      }
    }
  }
  if (result.buildingTiles.length > 0) result.terrainTiles = [];
  return result;
}

const tileGap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const unitAt = (x, y) => (state.units || []).find(u => u.x === x && u.y === y);
const enemyAt = (x, y) => state.enemies.find(e => e.x === x && e.y === y);

// Soldater får stå och vada i grunt vatten. Den som ska ställas på land kollar isWading också.
function canStandOn(t) {
  if (blockedTerrain(t)) return false;
  if (t.building && !isPassage(t.building.type)) return false;
  return !unitAt(t.x, t.y) && !enemyAt(t.x, t.y);
}

// Kortaste vägen (utan startrutan) till en ruta som uppfyller isGoal. Vägar föredras starkt.
function findRoute(u, isGoal) {
  const start = state.tiles[u.y][u.x];
  const heap = [{ t: start, cost: 0, prev: null }];
  const best = new Map([[start, 0]]);
  const less = (p, q) => p.cost < q.cost;
  const push = n => {
    heap.push(n);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let i = 0;;) {
        let m = i;
        const l = i * 2 + 1, r = l + 1;
        if (l < heap.length && less(heap[l], heap[m])) m = l;
        if (r < heap.length && less(heap[r], heap[m])) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  const open = t => !blockedTerrain(t) && (!t.building || isPassage(t.building.type));
  while (heap.length) {
    const cur = pop();
    if (cost_stale(best, cur)) continue;
    if (cur.prev && isGoal(cur.t)) {
      const route = [];
      for (let n = cur; n.prev; n = n.prev) route.unshift(n.t);
      return route;
    }
    for (const [dx, dy] of WALK_DIRS) {
      const nb = state.tiles[cur.t.y + dy]?.[cur.t.x + dx];
      if (!nb || !canStandOn(nb)) continue;
      if (dx && dy && !(open(state.tiles[cur.t.y][cur.t.x + dx]) && open(state.tiles[cur.t.y + dy][cur.t.x]))) continue;
      const cost = cur.cost + soldierCost(nb) * (dx && dy ? Math.SQRT2 : 1);
      if (best.has(nb) && best.get(nb) <= cost) continue;
      best.set(nb, cost);
      push({ t: nb, cost, prev: cur });
    }
  }
  return null;
}
const soldierCost = t => isWading(t) ? CONFIG.wadeSlow : roadAt(t) ? ROAD_COST : 1;
const cost_stale = (best, n) => best.get(n.t) < n.cost;
const findStep = (u, isGoal) => findRoute(u, isGoal)?.[0] || null;

// Går rakt mot en punkt några rutor fram längs vägen, i valfri vinkel. Returnerar rutan man går till.
function unitWalk(u, route) {
  const pts = [{ x: u.x, y: u.y }, ...route];
  // Ett steg går helt på land eller helt i vatten, så att farten stämmer med underlaget
  const wet = isWading(state.tiles[u.y][u.x]);
  const to = smoothPath(pts, t => (t.x === u.x && t.y === u.y) || (canStandOn(t) && isWading(t) === wet), soldierCost, 3.5)[0];
  const secs = lineCost(pts[0], to, t => isWading(t) ? CONFIG.wadeSlow : roadAt(t) ? 0.5 : 1) / unitSpeed(u);
  moveTo(u, to.x, to.y, secs);
  return state.tiles[to.y][to.x];
}

function findSpawnTile(from = state.castle) {
  const open = state.tiles.flat().filter(t => canStandOn(t) && !isWading(t));
  open.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
  return open[0];
}

function addUnit(type, from) {
  const spot = findSpawnTile(from);
  if (!spot) return null;
  const u = { id: `u${Date.now()}_${Math.floor(Math.random() * 1e6)}`, type, x: spot.x, y: spot.y, hp: UNIT_DEFS[type].hp, mode: 'near' };
  state.units.push(u);
  return u;
}

function unitMaxHp(u) {
  return UNIT_DEFS[u.type].hp + (u.armored ? 40 : u.leather ? LEATHER_KIT.hp : 0);
}
function unitArmor(u) {
  return UNIT_DEFS[u.type].armor + (u.armorBonus || 0);
}

const finishedBarracks = () => state.tiles.flat().filter(t => t.building?.type === 'barracks' && !t.building.build);
function recruitProblem(type) {
  if (!state.castle) return 'Place your keep first';
  if (!finishedBarracks().length) return 'Build a barracks to recruit soldiers';
  if (getWorkforce().free < 1) {
    return state.pop - soldierCount() > 0 ? 'Everyone is working. Build a house so more move in.' : 'No idle villagers';
  }
  return canAfford(UNIT_DEFS[type].cost) ? null : 'Not enough resources';
}

function recruit(type) {
  const problem = recruitProblem(type);
  if (problem) { showToast(problem); return false; }
  // Soldaten kommer ut ur den kasern man står i, annars den första
  const open = selectedInspectTile && state.tiles[selectedInspectTile.y]?.[selectedInspectTile.x];
  const barracks = finishedBarracks();
  const u = addUnit(type, barracks.includes(open) ? open : barracks[0]);
  if (!u) return false;
  payCost(UNIT_DEFS[type].cost);
  // === KRONA-JARN START: ARMOR_RECRUIT ===
  if ((state.armor || 0) > 0) {
    state.armor -= 1;
    u.armored = true;
    u.armorBonus = 4;
    u.hp += 40;
  }
  wearLeather(u);
  // === KRONA-JARN END: ARMOR_RECRUIT ===
  if (simQuiet) return true;
  sound.build();
  saveGame(true);
  updateUI();
  spawnBurst(u.x, u.y, '#60a5fa', 14);
  refreshOpenSheet();
  return true;
}

function recruitButtons() {
  return Object.entries(UNIT_DEFS).map(([type, d]) => {
    return `<button type="button" class="act-btn primary" data-recruit="${type}" ${recruitProblem(type) ? 'disabled' : ''}>${d.name} ${formatCostTags(d.cost)}</button>`;
  }).join('');
}
const recruitHelp = () => `Each soldier takes 1 idle villager and costs ${goods(UNIT_UPKEEP)} gold per season, plus wages. If leather is available, the soldier gets leather armor and shoes.`;

function attackWith(u, e) {
  const d = UNIT_DEFS[u.type];
  const dmg = Math.max(2, d.atk - (e.armor || 0)); // bara soldater från en annan spelare har rustning
  e.hp -= dmg;
  u.cd = CONFIG.strikeSeconds / wageEff(state, 'soldier');
  if (d.range > 1) arrows.push({ sx: u.x + 0.5, sy: u.y + 0.5, tx: e.x + 0.5, ty: e.y + 0.5, t: 0 });
  spawnBurst(e.x, e.y, '#60a5fa', 8);
  spawnFloatingText(e.x, e.y, `-${dmg} HP`, '#93c5fd');
}

const targetsFor = u => state.enemies.filter(e => e.hp > 0 && tileGap(u, e) <= UNIT_DEFS[u.type].range);

function selectUnit(id, additive = false) {
  if (!additive) closeAllDrawers();
  else {
    document.getElementById('buildDrawer').classList.remove('open');
    document.getElementById('sheetModal').classList.remove('open');
    document.getElementById('openBuildBtn').classList.remove('active');
    activeSheet = null;
  }
  selectedTiles = [];
  if (additive && selectedUnitIds.has(id)) selectedUnitIds.delete(id);
  else selectedUnitIds.add(id);
  selectedInspectTile = null;
  renderUnitPanel();
}

function selectUnits(ids) {
  closeAllDrawers();
  selectedTiles = [];
  selectedUnitIds = new Set(ids);
  selectedInspectTile = null;
  renderUnitPanel();
}

function selectTileGroup(tiles) {
  closeAllDrawers();
  selectedUnitIds.clear();
  selectedTiles = tiles;
  selectedInspectTile = tiles.length === 1 ? { x: tiles[0].x, y: tiles[0].y } : null;
  renderUnitPanel();
}

function tileIsSelectable(tile) {
  return Boolean(tile && (tile.building || tile.terrain === 'forest' || tile.terrain === 'mountain' || tile.terrain === 'ironhill'));
}

function currentTileSelection() {
  const tiles = selectedTiles.map(t => ({ x: t.x, y: t.y }));
  if (selectedInspectTile) {
    const it = state?.tiles[selectedInspectTile.y]?.[selectedInspectTile.x];
    if (tileIsSelectable(it) && !tiles.some(t => t.x === selectedInspectTile.x && t.y === selectedInspectTile.y)) {
      tiles.push({ x: selectedInspectTile.x, y: selectedInspectTile.y });
    }
  }
  return tiles;
}

function selectTile(x, y, additive = false) {
  const tile = state?.tiles[y]?.[x];
  if (!tileIsSelectable(tile)) return false;
  let tiles = [];
  if (additive) {
    tiles = currentTileSelection();
    const idx = tiles.findIndex(t => t.x === x && t.y === y);
    if (idx >= 0) tiles.splice(idx, 1);
    else tiles.push({ x, y });
  } else {
    tiles = [{ x, y }];
  }
  selectTileGroup(tiles);
  return true;
}

function addTilesToSelection(added) {
  const tiles = currentTileSelection();
  for (const t of added) {
    if (!tiles.some(s => s.x === t.x && s.y === t.y)) tiles.push({ x: t.x, y: t.y });
  }
  selectTileGroup(tiles);
}

function renderUnitPanel() {
  if (visit?.on) { onVisit(renderVisitPanel); return; }
  const panel = document.getElementById('unitPanel');
  const actionsEl = document.getElementById('multiTileActions');
  const selected = getSelectedUnits();

  if (selected.length === 0 && selectedTiles.length > 0 && state) {
    selectedTiles = selectedTiles.filter(({ x, y }) => {
      const t = state.tiles[y]?.[x];
      return t && (t.building || t.terrain === 'forest' || t.terrain === 'mountain' || t.terrain === 'ironhill');
    });
  }

  panel.classList.toggle('visible', selected.length > 0 || selectedTiles.length > 0);
  if (selected.length === 0 && selectedTiles.length === 0) {
    actionsEl.style.display = 'none';
    actionsEl.innerHTML = '';
    return;
  }

  const icon = document.getElementById('unitIcon');
  if (selected.length > 0) {
    const commonMode = selected.every(u => (u.mode || 'near') === (selected[0].mode || 'near'))
      ? (selected[0].mode || 'near')
      : null;

    if (selected.length === 1) {
      const u = selected[0];
      const d = UNIT_DEFS[u.type];
      if (icon.dataset.type !== u.type) {
        icon.dataset.type = u.type;
        icon.innerHTML = svgIcon(u.type, 26);
      }
      document.getElementById('unitTitle').textContent = d.name;
      document.getElementById('unitHp').textContent = `HP ${Math.ceil(u.hp)}/${unitMaxHp(u)}`;
      document.getElementById('unitStats').textContent = `Damage ${d.atk} · Armor ${unitArmor(u)} · Range ${d.range} · ${unitSpeed(u) >= 1 ? 'Fast' : 'Slow'}${kitText(u)}`;
      const guardB = u.mode === 'guard' && u.guardTile && state.tiles[u.guardTile.y]?.[u.guardTile.x]?.building;
      const modeHint = (u.mode || 'near') === 'all' ? 'Attacks all enemies on the island'
        : (u.mode || 'near') === 'guard' && guardB ? `Guarding ${BUILD_DEFS[guardB.type].name} (${u.guardTile.x + 1}, ${u.guardTile.y + 1})`
        : (u.mode || 'near') === 'guard' ? 'Choose a building to guard'
        : 'Attacks nearby enemies only';
      document.getElementById('unitHint').textContent =
        pickingGuardBuilding ? `${TAP} the building for the soldier to guard`
        : u.targetId ? 'Attacking enemy'
        : u.dest ? `On the way. ${TAP} another spot to change.`
        : modeHint;
    } else {
      const swords = selected.filter(u => u.type === 'sword').length;
      const archers = selected.filter(u => u.type === 'archer').length;
      const firstType = selected[0].type;
      if (icon.dataset.type !== firstType) {
        icon.dataset.type = firstType;
        icon.innerHTML = svgIcon(firstType, 26);
      }
      const parts = [];
      if (swords) parts.push(`${swords} ${swords > 1 ? 'swordsmen' : 'swordsman'}`);
      if (archers) parts.push(`${archers} archer${archers > 1 ? 's' : ''}`);
      document.getElementById('unitTitle').textContent = `${selected.length} soldiers selected`;
      document.getElementById('unitHp').textContent = parts.join(', ');
      const totalHp = Math.ceil(selected.reduce((s, u) => s + u.hp, 0));
      const maxHp = selected.reduce((s, u) => s + unitMaxHp(u), 0);
      document.getElementById('unitStats').textContent = `Total HP ${totalHp}/${maxHp}`;
      document.getElementById('unitHint').textContent =
        pickingGuardBuilding ? `${TAP} the building for the group to guard`
        : commonMode === 'all' ? 'Attacks all enemies on the island'
        : commonMode === 'guard' ? `Guarding a building. ${TAP} where the group should go.`
        : commonMode === 'near' ? 'Attacks nearby enemies only'
        : `${TAP} where the group should go, or an enemy to attack`;
    }

    actionsEl.style.display = 'flex';
    actionsEl.innerHTML = '';
    const modes = [
      ['all', 'All on island'],
      ['near', 'Nearby only'],
      ['guard', 'Guard building']
    ];
    for (const [m, label] of modes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = (m === 'guard' && pickingGuardBuilding) || (!pickingGuardBuilding && commonMode === m);
      btn.className = `place-btn${isActive ? ' confirm' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        sound.click();
        if (m === 'guard') {
          pickingGuardBuilding = true;
          renderUnitPanel();
          return;
        }
        pickingGuardBuilding = false;
        for (const u of selected) {
          u.mode = m;
          u.guardTile = null;
        }
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    return;
  }

  // Flera markerade byggnader eller skog/berg
  const tiles = selectedTiles.map(({ x, y }) => state.tiles[y][x]);
  const buildings = tiles.filter(t => t.building);
  actionsEl.style.display = 'flex';
  actionsEl.innerHTML = '';

  if (buildings.length > 0) {
    const firstType = buildings[0].building.type;
    if (icon.dataset.type !== firstType) {
      icon.dataset.type = firstType;
      icon.innerHTML = svgIcon(firstType, 26);
    }
    const damaged = buildings.filter(t => t.building.hp < t.building.maxHp);
    const demolishable = buildings.filter(t => t.building.type !== 'castle');

    document.getElementById('unitTitle').textContent = `${buildings.length} building${buildings.length > 1 ? 's' : ''} selected`;
    document.getElementById('unitHp').textContent = '';
    document.getElementById('unitStats').textContent = '';
    document.getElementById('unitHint').textContent = (IS_TOUCH ? 'Choose action.' : 'Choose action. R rotates buildings.');

    if (damaged.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Repair (${damaged.length})`;
      btn.addEventListener('click', () => {
        let count = 0;
        for (const t of damaged) if (repairBuilding(t.x, t.y)) count++;
        if (count > 0) showToast(`Repaired ${count} building${count > 1 ? 's' : ''}`);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    if (demolishable.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn cancel';
      btn.textContent = `Demolish (${demolishable.length})`;
      btn.addEventListener('click', () => {
        for (const t of demolishable) demolishBuilding(t.x, t.y);
        selectedTiles = [];
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
  } else {
    const forests = tiles.filter(t => t.terrain === 'forest');
    const mountains = tiles.filter(t => t.terrain === 'mountain' || t.terrain === 'ironhill');
    const firstIcon = forests.length ? 'wood' : mountains.some(t => t.terrain === 'ironhill') ? 'iron' : 'stone';
    if (icon.dataset.type !== firstIcon) {
      icon.dataset.type = firstIcon;
      icon.innerHTML = svgIcon(firstIcon, 26);
    }
    const parts = [];
    if (forests.length) parts.push(`${forests.length} forest${forests.length > 1 ? 's' : ''}`);
    const hills = mountains.filter(t => t.terrain === 'mountain').length;
    const ironhills = mountains.filter(t => t.terrain === 'ironhill').length;
    if (hills) parts.push(`${hills} mountain${hills > 1 ? 's' : ''}`);
    if (ironhills) parts.push(`${ironhills} iron hill${ironhills > 1 ? 's' : ''}`);
    document.getElementById('unitTitle').textContent = parts.join(' and ');
    document.getElementById('unitHp').textContent = '';
    document.getElementById('unitStats').innerHTML = forests.length
      ? withResIcons(`Yields +${forests.length * CONFIG.forestWood} wood`)
      : withResIcons(`Costs ${mountains.length * CONFIG.mountainCost} gold`);
    document.getElementById('unitHint').textContent = 'Clear selected tiles at once';

    if (forests.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Clear (${forests.length})`;
      btn.addEventListener('click', () => {
        for (const t of forests) clearTerrain(t.x, t.y);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
    if (mountains.length > 0) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'place-btn confirm';
      btn.textContent = `Blast (${mountains.length})`;
      btn.addEventListener('click', () => {
        for (const t of mountains) clearTerrain(t.x, t.y);
        renderUnitPanel();
      });
      actionsEl.appendChild(btn);
    }
  }
}

function canWalkThrough(t) {
  if (blockedTerrain(t)) return false;
  if (t.building && !isPassage(t.building.type)) return false;
  return !enemyAt(t.x, t.y);
}

function assignGroupDestinations(units, cx, cy) {
  if (units.length === 1) {
    const tile = state.tiles[cy][cx];
    if (canStandOn(tile) && findStep(units[0], t => t === tile)) {
      units[0].dest = { x: cx, y: cy };
      units[0].targetId = null;
      return true;
    }
    return false;
  }
  const reserved = new Set();
  // En trupp som skickas till land ska inte få platser ute i vattnet
  const wetOk = isWading(state.tiles[cy][cx]);
  const candidates = [];
  const seen = new Set([`${cx},${cy}`]);
  const queue = [state.tiles[cy][cx]];
  while (queue.length && candidates.length < units.length * 4) {
    const t = queue.shift();
    const occupant = unitAt(t.x, t.y);
    if (canWalkThrough(t) && (wetOk || !isWading(t)) && (!occupant || selectedUnitIds.has(occupant.id))) {
      candidates.push(t);
    }
    for (const nb of neighbors(t.x, t.y)) {
      const k = `${nb.x},${nb.y}`;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(nb);
      }
    }
  }
  let assigned = false;
  const sorted = [...units].sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
  for (const u of sorted) {
    const spot = candidates.find(t => !reserved.has(`${t.x},${t.y}`) && ((t.x === u.x && t.y === u.y) || findStep(u, g => g === t)));
    if (spot) {
      reserved.add(`${spot.x},${spot.y}`);
      u.dest = (spot.x === u.x && spot.y === u.y) ? null : { x: spot.x, y: spot.y };
      u.targetId = null;
      assigned = true;
    }
  }
  return assigned;
}

// Figuren man tryckte på. Den sticker upp ovanför sin ruta, så träffytan följer figuren.
const figureAt = (list, pt, cell) => list.find(o => {
  const at = drawPos(o);
  const p = window.View3D?.project(at.x + 0.5, at.y + 0.5, 0.3);
  return p && Math.hypot(pt.x - p.x, pt.y - p.y) < Math.max(18, p.unit * 0.35);
}) || (cell && list.find(o => o.x === cell.gx && o.y === cell.gy));

// Returnerar true om trycket handlade om en soldat
function handleUnitTap(pt, cell, shiftKey = false) {
  if (!state.castle) return false;
  const hit = list => figureAt(list, pt, cell);

  const selected = getSelectedUnits();
  if (pickingGuardBuilding) {
    if (!selected.length) {
      pickingGuardBuilding = false;
    } else {
      const mine = hit(state.units);
      if (mine) {
        pickingGuardBuilding = false;
        sound.click();
        selectUnit(mine.id, shiftKey);
        return true;
      }
      if (cell) {
        const tile = state.tiles[cell.gy][cell.gx];
        if (tile?.building && tile.building.type !== 'road') {
          for (const u of selected) {
            u.mode = 'guard';
            u.guardTile = { x: cell.gx, y: cell.gy };
            u.dest = null;
            u.targetId = null;
          }
          pickingGuardBuilding = false;
          sound.click();
          renderUnitPanel();
          return true;
        }
      }
      return true;
    }
  }
  if (selected.length > 0) {
    const foe = hit(state.enemies);
    if (foe) {
      for (const u of selected) {
        u.targetId = foe.id;
        u.dest = null;
      }
      sound.click();
      renderUnitPanel();
      return true;
    }
  }
  const mine = hit(state.units);
  if (mine) {
    sound.click();
    selectUnit(mine.id, shiftKey);
    return true;
  }
  if (selected.length > 0 && cell) {
    if (assignGroupDestinations(selected, cell.gx, cell.gy)) {
      sound.click();
      renderUnitPanel();
      return true;
    }
  }
  if (selected.length > 0) {
    selectedUnitIds.clear();
    renderUnitPanel();
    return true;
  }
  return false;
}

// Går dit hen blivit skickad, jagar sitt mål och följer inställningen (alla, nära eller vakta byggnad)
function updateUnits(dt) {
  for (const u of state.units) {
    const d = UNIT_DEFS[u.type];
    advanceAnim(u, dt);
    u.cd = Math.max(0, (u.cd || 0) - dt);
    if (!state.enemies.some(e => tileGap(u, e) <= 1) && state.bread > 0 && u.hp < d.hp) u.hp = Math.min(d.hp, u.hp + dt);

    const target = u.targetId && state.enemies.find(e => e.id === u.targetId && e.hp > 0);
    if (u.targetId && !target) u.targetId = null;

    if (u.mode === 'guard' && (!u.guardTile || !state.tiles[u.guardTile.y]?.[u.guardTile.x]?.building)) {
      u.mode = 'near';
      u.guardTile = null;
    }
    if (u.md && u.mt < u.md) continue; // mitt i ett steg

    const mode = u.mode || 'near';
    let autoTarget = null;
    if (!u.dest && !target) {
      const living = state.enemies.filter(e => e.hp > 0);
      if (mode === 'all') {
        autoTarget = living.sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      } else if (mode === 'guard' && u.guardTile) {
        const radius = Math.max(d.range, 4);
        autoTarget = living
          .filter(e => tileGap(u.guardTile, e) <= radius || tileGap(u, e) <= radius)
          .sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      } else {
        const radius = Math.max(d.range, 4);
        autoTarget = living
          .filter(e => tileGap(u, e) <= radius)
          .sort((a, b) => tileGap(u, a) - tileGap(u, b))[0] || null;
      }
    }

    const activeTarget = target || autoTarget;
    const chasing = activeTarget && tileGap(u, activeTarget) > d.range;
    if (u.dest || chasing) {
      const goal = u.dest && state.tiles[u.dest.y][u.dest.x];
      const route = findRoute(u, goal ? t => t === goal : t => tileGap(t, activeTarget) <= d.range);
      if (route) {
        const step = unitWalk(u, route);
        if (step === goal) u.dest = null;
        continue;
      }
      u.dest = null;
    } else if (mode === 'guard' && u.guardTile && !activeTarget && tileGap(u, u.guardTile) > 2) {
      const route = findRoute(u, t => tileGap(t, u.guardTile) <= 1);
      if (route) {
        unitWalk(u, route);
        continue;
      }
    }

    if (u.cd > 0) continue;
    const inRange = targetsFor(u);
    const foe = (activeTarget && inRange.includes(activeTarget)) ? activeTarget : inRange.sort((a, b) => a.hp - b.hp)[0];
    if (foe) attackWith(u, foe);
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}

function startCastleStep() {
  selectedUnitIds.clear();
  selectedTiles = [];
  pendingBuildTile = null;
  pendingBuildRot = 0;
  buildTurned = false;
  selectedBuildId = state && !state.castle ? 'castle' : null;
  renderPlacePanel();
}

function focusCastle() {
  window.View3D?.focusCastle();
}

// Räknesteg kvar till nästa räd, och ungefär hur många sekunder det blir
function getNextRaidTurnInfo() {
  const t = state.turn;
  const { firstTurn, intervalTurns } = CONFIG.raids;
  const turnsLeft = t < firstTurn ? firstTurn - t : intervalTurns - ((t - firstTurn) % intervalTurns);
  const seconds = Math.max(0, Math.ceil(turnsLeft * CONFIG.daySeconds - (state.dayTime || 0)));
  return { turnsLeft, seconds, imminent: turnsLeft <= 1 };
}

function raidDaysText(turnsLeft) {
  return turnsLeft === 1 ? '1 day' : `${turnsLeft} days`;
}

function getCoastalThreatTiles() {
  const list = [];
  // Förvarning: visa stränderna som skeppen är på väg mot
  for (const ship of (state.ships || []).filter(s => s.phase === 'in')) list.push({ ...ship.land, urgent: false });
  for (const e of state.enemies) {
    if (e.hp > 0) list.push({ x: e.x, y: e.y, urgent: true });
  }
  return list;
}

// Antal steg till (sx, sy) från varje ruta. Utan wade räknas bara land, med wade även grunt vatten.
const walkCache = new WeakMap();
function floodDistances(sx, sy, wade = false) {
  let cache = walkCache.get(state.tiles);
  if (!cache) walkCache.set(state.tiles, cache = new Map());
  const key = `${sx},${sy},${wade}`;
  if (cache.has(key)) return cache.get(key);
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  dist[sy][sx] = 0;
  const queue = [[sx, sy]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const nb of neighbors(x, y)) {
      if ((wade ? isDeep(nb) : nb.terrain === 'water') || dist[nb.y][nb.x] !== Infinity) continue;
      dist[nb.y][nb.x] = dist[y][x] + 1;
      queue.push([nb.x, nb.y]);
    }
  }
  cache.set(key, dist);
  return dist;
}

function castlePos() {
  const mid = Math.floor(CONFIG.gridSize / 2);
  return state.castle || { x: mid, y: mid };
}

function walkDistances() {
  const c = castlePos();
  return floodDistances(c.x, c.y, true);
}

// Fiender går runt hus och vadar i grunt vatten: bara djupt vatten och byggnader (utom väg) stoppar
let raidWalkGen = 0;
const raidFloodMemo = new Map();
function bumpRaidWalk() {
  raidWalkGen++;
  raidFloodMemo.clear();
}
function raidPassable(x, y) {
  const t = state.tiles[y]?.[x];
  if (!t || isDeep(t)) return false;
  const b = t.building;
  return !b || b.type === 'road';
}
const RAID_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function raidSteps(x, y) {
  const out = [];
  for (const [dx, dy] of RAID_DIRS) {
    const nx = x + dx, ny = y + dy;
    if (!raidPassable(nx, ny)) continue;
    if (dx && dy && !(raidPassable(x + dx, y) && raidPassable(x, y + dy))) continue;
    out.push([nx, ny, soldierCost(state.tiles[ny][nx]) * (dx && dy ? Math.SQRT2 : 1)]);
  }
  return out;
}
function raidFlood(tx, ty) {
  const key = `${tx},${ty},${raidWalkGen}`;
  const hit = raidFloodMemo.get(key);
  if (hit) return hit;
  if (raidFloodMemo.size > 80) raidFloodMemo.clear();
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  const queue = [];
  const tile = state.tiles[ty]?.[tx];
  const b = tile?.building && tile.building.type !== 'part' ? tile.building : null;
  const cells = b ? footprint(tx, ty, b.type, b.rot) : [[tx, ty]];
  for (const [x, y] of cells) {
    if (!state.tiles[y]?.[x]) continue;
    dist[y][x] = 0;
    queue.push([x, y]);
  }
  // Fiender går i alla riktningar: en diagonal kostar 1,41 och får inte skära hörn
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [nx, ny, cost] of raidSteps(x, y)) {
      const d = dist[y][x] + cost;
      if (d >= dist[ny][nx]) continue;
      dist[ny][nx] = d;
      queue.push([nx, ny]);
    }
  }
  raidFloodMemo.set(key, dist);
  return dist;
}
const RAID_MISSION_NAME = {
  loot: 'plunder',
  kidnap: 'kidnap',
  castle: 'siege',
  led: 'raid',
  burn: 'arson',
  flee: 'flee'
};
function missionGoal(e) {
  if (!e) return castlePos();
  if (e.mission === 'flee') return { x: e.homeX, y: e.homeY };
  if (e.tx != null && e.ty != null) return { x: e.tx, y: e.ty };
  return castlePos();
}
function nearRaidTarget(e) {
  const g = missionGoal(e);
  const tile = state.tiles[g.y]?.[g.x];
  const b = tile?.building && tile.building.type !== 'part' ? tile.building : null;
  if (e.mission === 'flee' || !b) return e.x === g.x && e.y === g.y;
  return footprint(g.x, g.y, b.type, b.rot).some(([x, y]) => tileGap(e, { x, y }) <= 1);
}
function enemyStepCandidates(x, y, who) {
  const e = who || state.enemies.find(en => en.x === x && en.y === y);
  const goal = missionGoal(e);
  const dist = raidFlood(goal.x, goal.y);
  const here = dist[y][x];
  if (here === Infinity) return [];
  const pack = state.enemies.filter(en => en !== e && en.hp > 0 && (en.wave == null || en.wave === e.wave));
  const px = pack.length ? pack.reduce((s, p) => s + p.x, 0) / pack.length : x;
  const py = pack.length ? pack.reduce((s, p) => s + p.y, 0) / pack.length : y;
  return raidSteps(x, y)
    .map(([nx, ny, cost]) => ({ x: nx, y: ny, cost }))
    .filter(nb => dist[nb.y][nb.x] < here)
    .sort((a, b) => dist[a.y][a.x] - dist[b.y][b.x]
      || Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py)
      || Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y))
    .map(nb => [nb.x, nb.y]);
}
const enemyWalkSeconds = (e, to) => CONFIG.enemyStepSeconds * lineCost(e, to, t => isWading(t) ? CONFIG.wadeSlow : 1);
// Fienden går rakt mot en punkt några rutor fram i valfri vinkel, så länge det inte är dyrare än vägen
function enemyRoute(e) {
  const goal = missionGoal(e);
  const dist = raidFlood(goal.x, goal.y);
  const pts = [{ x: e.x, y: e.y }];
  for (let k = 0; k < 6; k++) {
    const last = pts[pts.length - 1];
    const nxt = enemyStepCandidates(last.x, last.y, e)[0];
    if (!nxt) break;
    pts.push({ x: nxt[0], y: nxt[1] });
    if (dist[nxt[1]][nxt[0]] < 1.5) break;
  }
  if (pts.length < 2) return null;
  const wet = isWading(state.tiles[e.y][e.x]);
  const to = smoothPath(pts, t => raidPassable(t.x, t.y) && isWading(t) === wet, soldierCost, 3.5)[0];
  return { x: to.x, y: to.y, secs: enemyWalkSeconds(e, to) };
}
function pickRaidTarget(mission, used) {
  const built = state.tiles.flat().filter(t => t.building && t.building.type !== 'part' && !t.building.build);
  const unused = t => !used.has(`${t.x},${t.y}`);
  if (mission === 'loot') {
    const treas = built.find(t => t.building.type === 'treasury' && unused(t));
    if (treas) return { x: treas.x, y: treas.y };
    if (state.castle) return { x: state.castle.x, y: state.castle.y };
    return null;
  }
  if (mission === 'castle') {
    return state.castle ? { x: state.castle.x, y: state.castle.y } : null;
  }
  if (mission === 'kidnap') {
    const homes = built.filter(t => ['house', 'townhouse', 'manor'].includes(t.building.type) && unused(t));
    if (!homes.length) return pickRaidTarget('loot', used);
    const c = castlePos();
    homes.sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
    return { x: homes[0].x, y: homes[0].y, keep: 'kidnap' };
  }
  if (mission === 'burn') {
    const rank = { warehouse: 0, granary: 1, mill: 2, bakery: 3, bigbakery: 3, lumber: 4, harbor: 5, smithy: 6, tavern: 7, farm: 8, house: 9 };
    const cands = built.filter(t =>
      t.building.type !== 'castle' && !isPassage(t.building.type) && !isWallType(t.building.type) && unused(t));
    cands.sort((a, b) => (rank[a.building.type] ?? 20) - (rank[b.building.type] ?? 20));
    if (!cands.length) return pickRaidTarget('loot', used);
    return { x: cands[0].x, y: cands[0].y, keep: 'burn' };
  }
  return pickRaidTarget('loot', used);
}
function raidMissionPlan(n, wave) {
  const early = ['loot', 'burn', 'kidnap'];
  const later = ['loot', 'castle', 'burn', 'kidnap'];
  const cycle = wave < 2 ? early : later;
  const main = cycle[wave % cycle.length];
  const side = cycle[(wave + 1) % cycle.length];
  const nMain = Math.max(1, Math.ceil(n * 0.75));
  return Array.from({ length: n }, (_, i) => i < nMain ? main : side);
}
function startFlee(e) {
  e.mission = 'flee';
  e.tx = e.homeX;
  e.ty = e.homeY;
}
function raidSteal(e) {
  const wave = e.wave || 0;
  // Soldater från en annan spelare tar inte mer än deras båtar rymmer
  let room = e.raid ? Math.floor(shipRoom(raidOfEnemy(e))) : Infinity;
  const full = room <= 0;
  const take = (key, n) => {
    const got = Math.max(0, Math.min(Math.floor(state[key] || 0), n, room));
    room -= got;
    if (got > 0) addGoods(key, -got, e);
    return got;
  };
  const gold = take('gold', 8 + wave * 6);
  const wood = take('wood', 6 + wave * 4);
  const bread = take('bread', 4 + wave * 2);
  const stone = gold + wood + bread === 0 ? take('stone', 6 + wave * 3) : 0;
  const bits = [
    gold && `${gold} gold`,
    wood && `${wood} wood`,
    bread && `${bread} bread`,
    stone && `${stone} stone`
  ].filter(Boolean);
  if (e.raid) e.loot = { gold, wood, bread, stone };
  shiftAllJoy(state, -3);
  showToast(bits.length ? `Raiders stole ${bits.join(', ')}` : full ? 'The raiders\' boats were already full' : 'The raiders found empty chests');
  startFlee(e);
}
function raidKidnap(e) {
  if (state.pop > 0) {
    removeResident(state);
    if (e.raid) e.captives = 1;
    trimUnits(state);
    shiftAllJoy(state, -10);
    recalcPop(state);
    rebuildVillagers(state);
    showToast('Raiders kidnapped a villager');
    if (state.pop === 0) state.defeat = 'deserted';
  } else {
    showToast('The raiders found no one to take');
  }
  startFlee(e);
}
function raidHitBuilding(e, nx, ny, isTarget) {
  const hit = anchorOf(nx, ny);
  const b = state.tiles[hit.y]?.[hit.x]?.building;
  if (!b) return false;
  if (e.atkCd > 0) return true;
  e.atkCd = CONFIG.strikeSeconds;
  // Den som är ute efter att bränna tänder eld på huset och springer. Stenhus och murar slås sönder i stället.
  if (isTarget && e.mission === 'burn' && (isBurning(b) || igniteBuilding(hit.x, hit.y, FIRE.raidHeat))) {
    startFlee(e);
    return true;
  }
  const dmg = enemyHit(e);
  b.hp -= dmg;
  spawnBurst(nx, ny, '#f87171', 8);
  spawnFloatingText(nx, ny, `-${dmg} HP`, '#f87171');
  if (b.hp > 0) return true;
  if (b.type === 'castle') {
    b.hp = 0;
    state.defeat = 'castle';
    if (e.raid) state.felledBy = e.raid;
    return true;
  }
  const name = BUILD_DEFS[b.type].name;
  removeBuildingAt(hit.x, hit.y);
  recalcPop(state);
  rebuildVillagers(state);
  showToast(isRuin(b) ? 'Raiders cleared a ruin' : `${name} destroyed`);
  if (isTarget && e.mission === 'burn') startFlee(e);
  else if (!isTarget) e.wrecksLeft = Math.max(0, (e.wrecksLeft || 0) - 1);
  return true;
}
// Belägring: när målet inte går att nå runt husen räknas byggnader som passerbara men dyra.
// Porten är lättast att bryta igenom, sedan trämur och stenmur. Andra hus är dyrare. Bara djupt vatten stoppar.
const SIEGE_COST = { gate: 4, woodwall: 5, wall: 8, other: 9 };
const siegeMemo = new Map();
function siegeFlood(tx, ty) {
  const key = `${tx},${ty},${raidWalkGen}`;
  const hit = siegeMemo.get(key);
  if (hit) return hit;
  if (siegeMemo.size > 24) siegeMemo.clear();
  const n = CONFIG.gridSize;
  const dist = Array.from({ length: n }, () => new Array(n).fill(Infinity));
  const tile = state.tiles[ty]?.[tx];
  const b = tile?.building && tile.building.type !== 'part' ? tile.building : null;
  const cells = b ? footprint(tx, ty, b.type, b.rot) : [[tx, ty]];
  // Enkel Dijkstra med hink per kostnad (kostnaderna är små heltal)
  const buckets = [[]];
  for (const [x, y] of cells) {
    if (!state.tiles[y]?.[x]) continue;
    dist[y][x] = 0;
    buckets[0].push(x, y);
  }
  for (let d = 0; d < buckets.length; d++) {
    const q = buckets[d];
    if (!q) continue;
    for (let i = 0; i < q.length; i += 2) {
      const x = q[i], y = q[i + 1];
      if (dist[y][x] !== d) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        const t = state.tiles[ny]?.[nx];
        if (!t || isDeep(t)) continue;
        const bb = t.building;
        const cost = !bb || bb.type === 'road' ? (isWading(t) ? CONFIG.wadeSlow : 1) : SIEGE_COST[bb.type] ?? SIEGE_COST.other;
        const nd = d + cost;
        if (nd >= dist[ny][nx]) continue;
        dist[ny][nx] = nd;
        (buckets[nd] || (buckets[nd] = [])).push(nx, ny);
      }
    }
  }
  siegeMemo.set(key, dist);
  return dist;
}
// Nästa steg mot målet genom murar och hus. { x, y, wreck } där wreck betyder att rutan måste brytas ner först.
function siegeStep(e) {
  const goal = missionGoal(e);
  const dist = siegeFlood(goal.x, goal.y);
  const here = dist[e.y]?.[e.x];
  if (here == null || here === Infinity) return null;
  let best = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const t = state.tiles[e.y + dy]?.[e.x + dx];
    if (!t) continue;
    const d = dist[t.y][t.x];
    if (d >= here) continue;
    if (!best || d < dist[best.y][best.x]) best = t;
  }
  if (!best) return null;
  const wreck = Boolean(best.building && best.building.type !== 'road');
  if (!wreck && e.mission !== 'led' && enemyAt(best.x, best.y)) return null;
  return { x: best.x, y: best.y, wreck };
}
function blockingRaidNeighbor(e) {
  const goal = missionGoal(e);
  const nbs = neighbors(e.x, e.y).filter(t => t.building && t.building.type !== 'road');
  nbs.sort((a, b) => {
    const wa = SIEGE_COST[a.building.type] ?? SIEGE_COST.other;
    const wb = SIEGE_COST[b.building.type] ?? SIEGE_COST.other;
    if (wa !== wb) return wa - wb;
    return Math.hypot(a.x - goal.x, a.y - goal.y) - Math.hypot(b.x - goal.x, b.y - goal.y);
  });
  return nbs[0] || null;
}

function canWalkToCenter(x, y) {
  return walkDistances()[y][x] !== Infinity;
}

function raidWave(turn) {
  if (turn < CONFIG.raids.firstTurn) return 0;
  return Math.floor((turn - CONFIG.raids.firstTurn) / CONFIG.raids.intervalTurns);
}
function raidGrowth() {
  return Math.sqrt(Math.min(1, (state?.pop || 0) / CONFIG.raids.fullPop));
}
function getRaidSize(turn) {
  const r = CONFIG.raids;
  return Math.round(r.baseSize + (r.maxSize - r.baseSize) * raidGrowth());
}
function getRaidPower() {
  return CONFIG.raids.maxPower * raidGrowth();
}

// Flyttar fiender som sitter fast (t.ex. i djupt vatten i en äldre sparfil) till en strand
function rescueStuckEnemies() {
  const stuck = state.enemies.filter(e => isDeep(state.tiles[e.y][e.x]) || !canWalkToCenter(e.x, e.y));
  if (!stuck.length) return;
  const beach = landingSpots().map(s => s.land);
  state.enemies = state.enemies.filter(e => !stuck.includes(e));
  stuck.forEach((e, i) => {
    if (!beach.length) return;
    const at = beach[i % beach.length];
    state.enemies.push({ ...e, x: at.x, y: at.y, fx: at.x, fy: at.y, mt: 0, md: 0 });
  });
}

function spawnEnemiesIfDue() {
  const t = state.turn;
  if (t < CONFIG.raids.firstTurn) return;
  if ((t - CONFIG.raids.firstTurn) % CONFIG.raids.intervalTurns !== 0) return;

  // Skeppen har normalt setts redan. En sparfil från samma dag som räden får dem direkt vid stranden.
  const ships = incomingShips().length ? incomingShips() : launchShips(t, 1);
  const taken = new Set();
  const spots = [];
  for (const ship of ships) {
    for (const tile of disembarkTiles(ship, taken)) spots.push([tile.x, tile.y, ship]);
    ship.phase = 'ashore';
    ship.t = 0;
  }
  const wave = raidWave(t);
  const plan = raidMissionPlan(spots.length, wave);
  const used = new Set();
  const landed = [];
  const shared = new Map();
  spots.forEach(([ex, ey, ship], i) => {
    const wanted = plan[i];
    let packed = shared.get(wanted);
    if (!packed) {
      let mission = wanted;
      let target = pickRaidTarget(mission, used);
      if (target?.keep) mission = target.keep;
      else if (mission === 'kidnap' || mission === 'burn') {
        if (!target || (state.castle && target.x === state.castle.x && target.y === state.castle.y)) mission = 'loot';
      }
      if (!target) target = state.castle ? { x: state.castle.x, y: state.castle.y } : { x: ex, y: ey };
      packed = { mission, target };
      shared.set(wanted, packed);
      used.add(`${target.x},${target.y}`);
    }
    const { mission, target } = packed;
    const power = getRaidPower();
    const hp = Math.round(34 + power * 14);
    const wrecksLeft = mission === 'castle' ? 4 : 1;
    const foe = {
      id: Date.now() + '_' + i + '_' + Math.random(),
      x: ex,
      y: ey,
      hp,
      maxHp: hp,
      atk: Math.round(7 + power * 3),
      mission,
      tx: target.x,
      ty: target.y,
      // Flykten går ut till skeppet
      homeX: ship.water.x,
      homeY: ship.water.y,
      ship: ship.id,
      wave,
      wrecksLeft
    };
    state.enemies.push(foe);
    landed.push(foe);
    spawnFloatingText(ex, ey, RAID_MISSION_NAME[mission] || 'Enemy', '#f87171');
  });
  if (!spots.length) return;
  const kinds = [...new Set(landed.map(e => RAID_MISSION_NAME[e.mission]))].join(', ');
  showToast(`${spots.length} ${spots.length === 1 ? 'Victual Brother' : 'Victual Brothers'} landed: ${kinds}`);
  sound.alert();
}

// Rörelsen ritas mjukt från förra rutan till den nya
function moveTo(o, x, y, seconds) {
  o.fx = o.x;
  o.fy = o.y;
  o.mt = 0;
  o.md = seconds;
  o.x = x;
  o.y = y;
}
function advanceAnim(o, dt) {
  if (o.md) o.mt = Math.min(o.md, o.mt + dt);
}
function drawPos(o) {
  if (!o.md) return o;
  const t = o.mt / o.md;
  return { x: o.fx + (o.x - o.fx) * t, y: o.fy + (o.y - o.fy) * t };
}

// Torn och borg: räckvidd och pilskada. Rutan för byggnaden och ringen på kartan läser härifrån.
const TOWER_STATS = { tower: { range: 3.6, dmg: 9 }, castle: { range: 4.2, dmg: 9 }, rangePerLevel: 0.7, upkeep: 2 };
function towerRange(type, level) {
  return TOWER_STATS[type].range + (Math.max(1, level) - 1) * TOWER_STATS.rangePerLevel;
}
const towerDmg = (type, level) => TOWER_STATS[type].dmg * Math.max(1, level);
let towerCooldowns = new WeakMap();
function fireArrow(fromX, fromY, e, dmg, height = 0.55) {
  e.hp -= dmg;
  arrows.push({ sx: fromX, sy: fromY, tx: e.x + 0.5, ty: e.y + 0.5, t: 0, sz: height });
  spawnBurst(e.x, e.y, '#fbbf24', 7);
  spawnFloatingText(e.x, e.y, `-${dmg} HP`, '#fde047');
}
function updateTowers(dt) {
  if (!state.enemies.length) return;
  const wf = getWorkforce();
  const idle = wf.idle;
  const towerEff = wf.eff.get('tower') || 1;
  for (const row of state.tiles) {
    for (const t of row) {
      const b = t.building;
      if (!b || b.build) continue;
      const isCastle = b.type === 'castle';
      if (b.type !== 'tower' && !isCastle) continue;
      if (!isCastle && idle.has(`${t.x},${t.y}`)) continue;
      const cd = (towerCooldowns.get(b) || 0) - dt;
      towerCooldowns.set(b, cd);
      if (cd > 0) continue;
      const range = towerRange(b.type, b.level);
      const dmg = towerDmg(b.type, b.level);
      const foes = state.enemies.filter(e => e.hp > 0 && Math.hypot(e.x - t.x, e.y - t.y) <= range);
      if (!foes.length) continue;
      if (isCastle) {
        const corners = [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]];
        const taken = new Set();
        for (const [dx, dy] of corners) {
          const cx = t.x + 0.5 + dx, cy = t.y + 0.5 + dy;
          const e = foes
            .filter(f => !taken.has(f) && f.hp > 0)
            .sort((a, b) => Math.hypot(a.x + 0.5 - cx, a.y + 0.5 - cy) - Math.hypot(b.x + 0.5 - cx, b.y + 0.5 - cy))[0];
          if (!e) continue;
          taken.add(e);
          fireArrow(cx, cy, e, dmg, 1.15);
        }
      } else {
        fireArrow(t.x + 0.5, t.y + 0.5, foes[0], dmg, 1.55); // från tornets skyttekurar
      }
      towerCooldowns.set(b, CONFIG.strikeSeconds / (isCastle ? 1 : towerEff));
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}

// Fienders anfallsvärde gällde per tur; ett hugg är en del av det
const ENEMY_HIT_SHARE = 0.28;
const enemyHit = e => Math.round(e.atk * ENEMY_HIT_SHARE);

function updateEnemies(dt) {
  for (const e of state.enemies) {
    advanceAnim(e, dt);
    e.moveCd = (e.moveCd ?? CONFIG.enemyStepSeconds) - dt;
    e.atkCd = Math.max(0, (e.atkCd || 0) - dt);
    if (!e.mission) {
      e.mission = 'castle';
      e.tx = castlePos().x;
      e.ty = castlePos().y;
      e.homeX = e.homeX ?? e.x;
      e.homeY = e.homeY ?? e.y;
      e.wrecksLeft = e.wrecksLeft ?? 1;
    }

    if (e.mission === 'led') { updateLed(e); continue; } // styrs av sin egen spelare (landing.js)

    // En soldat intill hejdar fienden, som slåss i stället för att gå vidare
    const guard = state.units.find(u => tileGap(u, e) <= 1);
    if (guard) {
      if (e.atkCd <= 0) strikeSoldier(e, guard, Math.max(2, enemyHit(e) - unitArmor(guard)));
      continue;
    }

    if (nearRaidTarget(e)) {
      if (e.mission === 'flee') {
        boardShip(e); // före hp = 0: en annan spelares soldat seglar hem med den hälsa den har
        e.hp = 0;
        e.gone = true; // flydde, stupade inte
        spawnFloatingText(e.x, e.y, 'Flyr', '#fdba74');
        continue;
      }
      if (e.mission === 'loot') { raidSteal(e); continue; }
      if (e.mission === 'kidnap') { raidKidnap(e); continue; }
      const g = missionGoal(e);
      const cell = footprint(
        g.x, g.y,
        state.tiles[g.y][g.x].building?.type || 'castle',
        state.tiles[g.y][g.x].building?.rot
      ).find(([x, y]) => tileGap(e, { x, y }) <= 1);
      if (cell) raidHitBuilding(e, cell[0], cell[1], true);
      continue;
    }

    const next = enemyStepCandidates(e.x, e.y)[0];
    if (!next) {
      // Går målet inte att nå runt husen bryter sjörövarna sig igenom muren i stället för att fly
      const siege = siegeStep(e);
      if (siege?.wreck) {
        raidHitBuilding(e, siege.x, siege.y, false);
        continue;
      }
      if (siege) {
        if (e.moveCd <= 0) {
          e.moveCd = enemyWalkSeconds(e, siege);
          moveTo(e, siege.x, siege.y, e.moveCd);
        }
        continue;
      }
      const block = blockingRaidNeighbor(e);
      if (block && (e.wrecksLeft > 0 || e.mission === 'castle')) {
        raidHitBuilding(e, block.x, block.y, false);
      } else if (e.mission !== 'flee') {
        startFlee(e);
      } else {
        e.hp = 0;
      }
      continue;
    }
    if (e.moveCd <= 0) {
      const r = enemyRoute(e) || { x: next[0], y: next[1], secs: enemyWalkSeconds(e, { x: next[0], y: next[1] }) };
      e.moveCd = r.secs;
      moveTo(e, r.x, r.y, r.secs);
    }
  }
  state.enemies = state.enemies.filter(e => e.hp > 0);
}
