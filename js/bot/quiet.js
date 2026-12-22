// Gör reglerna tysta och snabba när de körs utan bild: ingen skärm, inget ljud, ingen sparfil.
// Laddas efter reglerna. Själva spelreglerna ändras inte.
simQuiet = true;
saveGame = () => {};
showToast = () => {};
updateUI = () => {};
applyStaffing = () => rebuildVillagers(state);
refreshOpenSheet = () => {};
closeAllDrawers = () => {};
renderPlacePanel = () => {};
openTileSheet = () => {};
spawnBurst = () => {};
spawnFloatingText = () => {};
emitTurnFloatingPopups = () => {};

// Reglerna letar ofta igenom hela kartan efter byggnader. Här görs det en gång per tidssteg.
let quietScan = null;
function quietTiles(s) {
  if (quietScan?.s === s) return quietScan;
  const built = [], chops = [], sprouts = [];
  for (const row of s.tiles) for (const t of row) {
    if (t.sprout) sprouts.push(t);
    if (t.building) built.push(t);
    else if (t.terrain === 'forest' || t.chop) chops.push(t); // ett fällt träd är gräs men bärs fortfarande hem
  }
  return quietScan = { s, built, chops, sprouts };
}
const quietNew = fn => (...args) => { quietScan = null; const out = fn(...args); quietScan = null; return out; };
simulate = quietNew(simulate);
placeBuilding = quietNew(placeBuilding);
removeBuildingAt = quietNew(removeBuildingAt);
demolishBuilding = quietNew(demolishBuilding);
startSprout = quietNew(startSprout);
createNewState = quietNew(createNewState);
groupBuildings = (s, group) => quietTiles(s).built.filter(t => t.building && !t.building.build && group.types.includes(t.building.type));
buildSites = (s = state) => quietTiles(s).built.filter(t => t.building?.build && !isRuin(t.building)).sort((a, b) => a.building.build.n - b.building.build.n);
chopSites = (s = state) => quietTiles(s).chops.filter(t => t.chop).sort((a, b) => a.chop.n - b.chop.n);
plantSites = (s = state) => quietTiles(s).sprouts.filter(t => t.sprout && t.sprout.planted === false && !t.building);
homeListOf = (s = state) => quietTiles(s).built
  .filter(t => t.building && !t.building.build && HOME_TYPES[t.building.type])
  .map(t => ({ x: t.x, y: t.y, b: t.building, cap: (BUILD_DEFS[t.building.type].popCap || 0) * t.building.level }));
