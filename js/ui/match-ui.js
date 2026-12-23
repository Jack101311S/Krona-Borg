// Allt man ser av en match: startsidans knapp, kön, raden med motståndaren, rutan för att skicka soldater och slutet.

const MATCH_NAMES = ['Birka', 'Sigtuna', 'Uppåkra', 'Visby', 'Skara', 'Tumba', 'Hedeby', 'Ribe', 'Trelleborg', 'Vadstena', 'Kalmar', 'Lödöse', 'Skänninge', 'Söderköping', 'Tälje', 'Arboga', 'Enköping', 'Köping', 'Lund', 'Nyköping'];
const MATCH_TITLES = ['Jarlen av', 'Drottningen av', 'Fogden i', 'Hövdingen i', 'Riddaren av', 'Väktaren av'];
const pickOne = list => list[Math.floor(Math.random() * list.length)];
const matchName = `${pickOne(MATCH_TITLES)} ${pickOne(MATCH_NAMES)}`;
let raidPlan = { sword: 0, archer: 0, cargo: Infinity }; // alla varubåtar följer med om man inte väljer annat
const pendingInvite = (location.hash.match(/^#match=([a-z0-9]{20})$/) || [])[1] || null;

/* --- Före matchen --- */
const lobby = document.getElementById('lobbyOverlay');
function showLobby({ title, text, link = null, busy = false, buttons = [] }) {
  document.getElementById('startOverlay').style.display = 'none';
  lobby.style.display = 'flex';
  document.getElementById('lobbyTitle').textContent = title;
  document.getElementById('lobbyText').textContent = text;
  document.getElementById('lobbyBusy').style.display = busy ? 'block' : 'none';
  document.getElementById('lobbyLink').textContent = link || '';
  document.getElementById('lobbyLink').style.display = link ? 'block' : 'none';
  document.getElementById('lobbyButtons').replaceChildren(...buttons.map(([label, run, main]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `start-btn ${main ? 'main' : 'sec'}`;
    b.textContent = label;
    b.addEventListener('click', () => { sound.click(); run(b); });
    return b;
  }));
}
function hideLobby() { lobby.style.display = 'none'; }
function backToStart() {
  stopSeeking();
  hideLobby();
  document.getElementById('startOverlay').style.display = 'flex';
}
const cancelButton = ['Avbryt', backToStart];

function lobbyFailed(e) {
  console.warn('match', e?.message || e);
  showLobby({ title: 'Ingen kontakt', text: 'Det gick inte att nå servern. Kontrollera internet och försök igen.', buttons: [['Försök igen', openLobby, true], ['Tillbaka', backToStart]] });
}
function openLobby() {
  showLobby({
    title: 'Spela mot någon',
    text: `Ni börjar samtidigt med varsitt nytt rike. Den som fäller den andres borg vinner, och Vitaliebröderna anfaller er båda. En match tar högst ${MATCH.minutes} minuter och går inte att pausa. Ditt sparade rike rörs inte. Du heter ${matchName}.`,
    buttons: [['Hitta en motståndare', seekOpponent, true], ['Bjud in en vän', inviteFriend], ['Tillbaka', backToStart]]
  });
}
async function seekOpponent() {
  showLobby({ title: 'Söker motståndare', text: 'Du paras ihop med nästa som söker. Låt spelet vara öppet.', busy: true, buttons: [cancelButton] });
  try { await findOpponent(matchName); } catch (e) { lobbyFailed(e); }
}
function showInvite(link) {
  const copy = async b => {
    try { await navigator.clipboard.writeText(link); b.textContent = 'Kopierad'; } catch (e) { b.textContent = 'Markera länken och kopiera'; }
  };
  const share = () => navigator.share({ title: 'Krona & Borg', text: 'Spela mot mig i Krona & Borg', url: link }).catch(() => {});
  showLobby({
    title: 'Bjud in en vän',
    text: 'Skicka länken. Matchen börjar när ni båda har spelet öppet.',
    link, busy: true,
    buttons: [navigator.share ? ['Dela länken', share, true] : ['Kopiera länken', copy, true], cancelButton]
  });
}
async function inviteFriend() {
  showLobby({ title: 'Bjud in en vän', text: 'Skapar en länk.', busy: true, buttons: [cancelButton] });
  try { await openInvite(matchName, showInvite); } catch (e) { lobbyFailed(e); }
}
async function followInvite(id) {
  showLobby({ title: 'Ansluter', text: 'Letar upp matchen.', busy: true, buttons: [cancelButton] });
  try {
    const res = await acceptInvite(id, matchName, (r, mine) => {
      if (mine) showInvite(inviteLink(id));
      else showLobby({ title: `Match mot ${cleanName(r.host.name)}`, text: 'Matchen börjar när ni båda har spelet öppet.', busy: true, buttons: [cancelButton] });
    });
    if (res === 'full') {
      stopSeeking();
      showLobby({ title: 'Länken gäller inte', text: 'Matchen är slut eller redan full.', buttons: [['Spela mot någon annan', openLobby, true], ['Tillbaka', backToStart]] });
    }
  } catch (e) { lobbyFailed(e); }
}

/* --- Under matchen --- */
function startMatchView() {
  hideLobby();
  hideStartOverlay();
  hideEndScreen();
  closeAllDrawers();
  paused = false;
  document.body.classList.add('in-match');
  if (state.castle) focusCastle(); else centerCamera();
  startCastleStep();
  updateUI();
  updateMatchBar();
  showToast(`Matchen mot ${state.match.foe} har börjat`);
}

function updateMatchBar() {
  const m = state?.match;
  if (!m) return;
  const calm = matchCalmLeft();
  updateVisitButton();
  // Freden räknas ned även medan rutan är öppen
  const sendBtn = activeSheet?.type === 'match' && document.getElementById('raidSendBtn');
  if (sendBtn) {
    const { off, text } = raidSendState();
    if (sendBtn.disabled !== off) sendBtn.disabled = off;
    if (sendBtn.textContent !== text) sendBtn.textContent = text;
  }
  document.getElementById('matchFoe').textContent = `Mot ${m.foe}`;
  document.getElementById('matchTime').textContent = clockText(matchSecondsLeft());
  document.getElementById('matchNote').textContent = matchLink?.note() || (calm > 0 ? `Fred i ${clockText(calm)}`
    : awaySoldiers() ? `${awaySoldiers()} soldater ute` : 'Skicka soldater');
}

// Vad Skicka-knappen säger just nu, och om den går att trycka på
function raidSendState() {
  const total = raidPlan.sword + raidPlan.archer;
  const problem = matchRaidProblem() || (finishedHarbors().length ? null : 'Bygg en hamn för att skicka soldater') || (ledAway() ? 'Dina skepp är redan ute' : null) || (boatSeats() ? null : boatCount('troop') ? 'Truppskeppet är inte klart' : 'Bygg ett truppskepp i hamnen') || (state.units.length ? null : 'Du har inga soldater hemma. Värva i kasernen.');
  return { off: Boolean(problem) || !total, text: problem || (total ? `Skicka ${total} ${total === 1 ? 'soldat' : 'soldater'}` : 'Välj soldater') };
}
function matchSheetHtml() {
  const count = type => state.units.filter(u => u.type === type).length;
  for (const type of ['sword', 'archer']) raidPlan[type] = Math.min(raidPlan[type], count(type));
  const total = raidPlan.sword + raidPlan.archer;
  const cargo = freeBoats('cargo').length;
  raidPlan.cargo = Math.min(raidPlan.cargo, cargo);
  const send = raidSendState();
  const row = type => `
    <div class="staff-row">
      <button type="button" class="act-btn staff-btn" data-raid="${type}:-1" ${raidPlan[type] <= 0 ? 'disabled' : ''} aria-label="Färre">${svgIcon('minus', 18)}</button>
      <div class="staff-mid">${svgIcon(type, 20)} ${raidPlan[type]} av ${count(type)} ${type === 'sword' ? 'svärdsmän' : 'bågskyttar'}</div>
      <button type="button" class="act-btn staff-btn" data-raid="${type}:1" ${raidPlan[type] >= count(type) || total >= boatSeats() ? 'disabled' : ''} aria-label="Fler">${svgIcon('plus', 18)}</button>
    </div>`;
  return `
    <div class="sheet-header">
      <div class="sheet-title-wrap">
        <div class="b-icon-box">${svgIcon('sword', 24)}</div>
        <div><div class="sheet-title">Räd mot ${state.match.foe}</div>
        <div class="sheet-sub">Du har ${state.pop} invånare. ${awaySoldiers() ? `${awaySoldiers()} soldater är ute.` : 'Soldater som är ute försvarar inte hemma.'}</div></div>
      </div>
      <button type="button" class="close-x" id="sheetCloseBtn" aria-label="Stäng">&times;</button>
    </div>
    <div class="staff-box">${row('sword')}${row('archer')}${cargo ? `
    <div class="staff-row">
      <button type="button" class="act-btn staff-btn" data-raid="cargo:-1" ${raidPlan.cargo <= 0 ? 'disabled' : ''} aria-label="Färre">${svgIcon('minus', 18)}</button>
      <div class="staff-mid">${svgIcon('harbor', 20)} ${raidPlan.cargo} av ${cargo} ${cargo === 1 ? 'varubåt' : 'varubåtar'}</div>
      <button type="button" class="act-btn staff-btn" data-raid="cargo:1" ${raidPlan.cargo >= cargo ? 'disabled' : ''} aria-label="Fler">${svgIcon('plus', 18)}</button>
    </div>` : ''}</div>
    ${boatSeats() ? `<div class="sheet-sub">Truppskeppen hemma rymmer ${boatSeats()} soldater. ${total ? `Du kan ta hem ${boatHold({ ...boatsFor(total), cargo: raidPlan.cargo })} varor.` : ''}</div>` : ''}
    <div class="sheet-sub">Du styr dem själv på ön: plundra, bränn hus eller storma borgen. Faller den har du vunnit.</div>
    <div class="action-row"><button type="button" class="act-btn primary" id="raidSendBtn" ${send.off ? 'disabled' : ''}>${send.text}</button></div>
    ${state.match.log.length ? `<div class="stat-grid">${state.match.log.map(l => `<div class="stat-box"><div class="stat-label">${l.text}</div><div class="stat-label">${clockText(l.at)}</div></div>`).join('')}</div>` : ''}
    <div class="action-row"><button type="button" class="act-btn danger" id="giveUpBtn">Ge upp matchen</button></div>`;
}
function openMatchSheet() {
  if (!state?.match) return;
  closeAllDrawers();
  activeSheet = { type: 'match' };
  const modal = document.getElementById('sheetModal');
  modal.innerHTML = matchSheetHtml();
  modal.classList.add('open');
  document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
  modal.querySelectorAll('[data-raid]').forEach(b => b.addEventListener('click', () => {
    const [type, d] = b.dataset.raid.split(':');
    raidPlan[type] = Math.max(0, raidPlan[type] + Number(d));
    sound.click();
    openMatchSheet();
  }));
  document.getElementById('raidSendBtn').addEventListener('click', () => {
    // De friskaste går först
    const crew = ['sword', 'archer'].flatMap(type => state.units.filter(u => u.type === type).sort((a, b) => b.hp - a.hp).slice(0, raidPlan[type]));
    if (!sendMatchRaid(crew.map(u => u.id), 'led', raidPlan.cargo)) return;
    raidPlan = { sword: 0, archer: 0, cargo: Infinity };
    sound.build();
    closeAllDrawers();
    updateUI();
  });
  let sure = false;
  document.getElementById('giveUpBtn').addEventListener('click', e => {
    if (sure) { matchLink?.giveUp(); closeAllDrawers(); return; }
    sure = true;
    e.currentTarget.textContent = 'Tryck igen för att ge upp';
  });
}

function showMatchEnd(won, reason, scores) {
  const foe = state.match.foe;
  const why = {
    castle: won ? `Borgen hos ${foe} har fallit.` : 'Din borg har fallit.',
    deserted: won ? `Alla har lämnat riket hos ${foe}.` : 'Alla invånare har lämnat ditt rike.',
    away: won ? `${foe} lämnade matchen.` : 'Du var borta för länge.',
    gaveup: won ? `${foe} gav upp.` : 'Du gav upp.',
    time: scores ? `Tiden är ute. Invånare och soldater: du ${scores.mine}, ${foe} ${scores.theirs}.` : `Tiden är ute och ${foe} svarade inte.`
  }[reason] || '';
  sound.alert();
  updateMatchBar();
  document.getElementById('endNewBtn').textContent = 'Till startsidan';
  showEndScreen(won === null ? 'Oavgjort' : won ? 'Du vann' : 'Du förlorade', why);
}

document.getElementById('matchBar').addEventListener('click', () => { sound.click(); openMatchSheet(); });
document.getElementById('startMatchBtn').addEventListener('click', () => { sound.click(); openLobby(); });
if (FIREBASE_CONFIG) {
  document.getElementById('startMatchBtn').style.display = 'flex';
  const unfinished = pendingInvite || unfinishedRoom();
  if (unfinished) followInvite(unfinished);
}
