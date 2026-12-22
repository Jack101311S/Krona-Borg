// Allt man ser och trycker på när man styr sina soldater på motståndarens ö. Reglerna och bilden finns i js/rules/landing.js.

const VISIT_TOOLS = {
  loot: ['Plundra', `${TAP} på ett lager, en verkstad, borgen eller ett bostadshus.`],
  burn: ['Bränn', `${TAP} på ett hus så tänder de eld på det.`],
  storm: ['Storma', `${TAP} på en mur, ett hus eller borgen. Faller borgen vinner du.`]
};
const visitBtn = document.getElementById('visitBtn');
let homeCamera = null; // var kameran stod hemma

function enterVisit() {
  if (!visit?.state || visit.on) return;
  cancelBuildSelection();
  closeAllDrawers();
  setJoyView(false);
  selectedInspectTile = null;
  const { camera, controls } = window.View3D;
  homeCamera = { at: camera.position.clone(), to: controls.target.clone() };
  visit.on = true;
  document.body.classList.add('visiting');
  delete document.getElementById('multiTileActions').dataset.sig;
  const s = visit.state;
  onVisit(() => {
    if (s.units.length) selectedUnitIds = new Set(s.units.map(u => u.id));
    const at = s.units[0] || s.ships[0]?.land || s.castle;
    View3D.focusOn(at.x, at.y);
  });
  renderUnitPanel();
  updateVisitButton();
}
function leaveVisit() {
  if (!visit?.on) return;
  visit.on = false;
  document.body.classList.remove('visiting');
  closeAllDrawers();
  const { camera, controls } = window.View3D;
  camera.position.copy(homeCamera.at);
  controls.target.copy(homeCamera.to);
  controls.update();
  updateVisitButton();
}

function updateVisitButton() {
  const ready = Boolean(visit?.state && visit.tick);
  visitBtn.hidden = !ready;
  if (!ready) return;
  visitBtn.textContent = visit.on ? 'Hem till byn' : visit.tick.ph === 'sailing' ? 'Se skeppen' : 'Styr soldaterna';
  if (visit.said === visit.tick.ph || visit.tick.ph !== 'ashore' && visit.said) return;
  visit.said = visit.tick.ph;
  showToast(visit.tick.ph === 'sailing' ? 'Skeppen närmar sig ön. Välj var de ska lägga till.' : 'Soldaterna är i land. Styr dem nu.');
  sound.alert();
  if (visit.on) onVisit(() => { selectVisitors(state.units.map(u => u.id)); });
}
visitBtn.addEventListener('click', () => {
  sound.click();
  if (visit?.on) leaveVisit();
  else enterVisit();
});

/* --- Allt härifrån körs inuti onVisit: state är motståndarens ö --- */
function selectVisitors(ids) {
  selectedUnitIds = new Set(ids);
  if (ids.length) sound.click();
  renderVisitPanel();
}

function visitTap(pt) {
  const cell = window.View3D.pick(pt.x, pt.y);
  if (visit.tick.ph === 'sailing') {
    if (!cell) return;
    chooseBeach(cell.gx, cell.gy);
    sound.click();
    showToast('Skeppen styr mot stranden närmast där');
    return;
  }
  const mine = figureAt(state.units, pt, cell);
  const selected = getSelectedUnits();
  const foe = !mine && figureAt(state.enemies.filter(e => e.type), pt, cell);
  if (mine) {
    const only = selected.length === 1 && selected[0] === mine;
    selectVisitors(only ? [] : [mine.id]);
    return;
  }
  if (!selected.length || !cell) { selectVisitors([]); return; }
  const tile = state.tiles[cell.gy][cell.gx];
  const b = tile.building;
  if (foe) {
    for (const u of selected) Object.assign(u, { targetId: foe.id, dest: null });
    giveOrders(selected.map(u => ({ u, k: 'hit', t: foe.id })));
  } else if (b && !isPassage(b.type)) {
    const k = visit.tool;
    if (k === 'loot' && !b.goods) { showToast(isDwelling(b.type) ? 'Ingen är hemma' : 'Här finns inget att ta'); return; }
    if (k === 'burn' && isBurning(b)) { showToast('Det brinner redan'); return; }
    for (const u of selected) Object.assign(u, { targetId: null, dest: { x: cell.gx, y: cell.gy } });
    giveOrders(selected.map(u => ({ u, k, x: cell.gx, y: cell.gy })));
    const amount = k === 'loot' ? isDwelling(b.type) ? `, ${b.goods} bor här` : `, omkring ${b.goods} varor` : '';
    showToast(`${VISIT_TOOLS[k][0]}: ${BUILD_DEFS[b.type].name}${amount}`);
  } else {
    if (!assignGroupDestinations(selected, cell.gx, cell.gy)) { showToast('Dit går det inte att gå'); return; }
    giveOrders(selected.filter(u => u.dest).map(u => ({ u, k: 'move', ...u.dest })));
  }
  sound.click();
  renderVisitPanel();
}

function renderVisitPanel() {
  const panel = document.getElementById('unitPanel');
  const { tick } = visit;
  const busy = activeSheet || document.getElementById('buildDrawer').classList.contains('open');
  panel.classList.toggle('visible', !busy);
  if (busy || !tick) return;
  const selected = getSelectedUnits();
  const sailing = tick.ph === 'sailing';
  const icon = document.getElementById('unitIcon');
  const type = selected[0]?.type || 'sword';
  if (icon.dataset.type !== type) { icon.dataset.type = type; icon.innerHTML = svgIcon(type, 26); }
  const text = (id, value) => { document.getElementById(id).textContent = value; };
  const stored = sumGoods(tick.loot), carried = tick.me.reduce((n, row) => n + row[11], 0);
  if (sailing) {
    text('unitTitle', 'Skeppen är på väg');
    text('unitHp', clockText(tick.left));
    text('unitStats', '');
    text('unitHint', `${TAP} på en strand för att välja var de lägger till.`);
  } else {
    text('unitTitle', selected.length === 1 ? UNIT_DEFS[type].name : `${selected.length} av ${state.units.length} soldater valda`);
    text('unitHp', selected.length ? `HP ${Math.ceil(selected.reduce((n, u) => n + u.hp, 0))}` : '');
    text('unitStats', `Byte ${stored} av ${tick.hold}${carried ? `, bärs ${carried}` : ''}${tick.cap ? ` · ${tick.cap} ${tick.cap === 1 ? 'fånge' : 'fångar'}` : ''} · Avfärd ${clockText(tick.left)}`);
    text('unitHint', !state.units.length ? 'Alla är ombord eller har stupat.'
      : !selected.length ? `${TAP} på en soldat för att välja den.`
      : `${VISIT_TOOLS[visit.tool][1]}`);
  }
  // Knapparna byts bara när något ändrats, annars kan ett tryck försvinna
  const actions = document.getElementById('multiTileActions');
  const sig = `visit.${tick.ph}.${visit.tool}.${selected.length > 0}.${selected.length === state.units.length}`;
  actions.style.display = sailing ? 'none' : 'flex';
  if (actions.dataset.sig === sig && actions.children.length) return;
  actions.dataset.sig = sig;
  const button = (label, run, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `place-btn ${cls}`;
    b.textContent = label;
    b.addEventListener('click', () => { sound.click(); onVisit(() => { run(); renderVisitPanel(); }); });
    return b;
  };
  const tools = Object.entries(VISIT_TOOLS).map(([id, [label]]) => {
    const b = button(label, () => { visit.tool = id; }, visit.tool === id ? 'confirm' : '');
    b.setAttribute('aria-pressed', visit.tool === id);
    return b;
  });
  const all = selected.length < state.units.length ? [button('Välj alla', () => selectVisitors(state.units.map(u => u.id)))] : [];
  const home = selected.length ? [button('Till skeppen', () => {
    const list = getSelectedUnits();
    for (const u of list) u.dest = u.targetId = null;
    giveOrders(list.map(u => ({ u, k: 'home' })));
    showToast('De valda går ombord');
  }, 'cancel')] : [];
  actions.replaceChildren(...(selected.length ? tools : []), ...all, ...home);
}
