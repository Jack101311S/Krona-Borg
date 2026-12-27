// Allt man ser av en match: startsidans knapp, kön, raden med motståndaren, rutan för att skicka soldater och slutet.

const MATCH_NAMES = ['Birka', 'Sigtuna', 'Visby', 'Skara', 'Hedeby', 'Ribe', 'Trelleborg', 'Vadstena', 'Kalmar', 'Arboga', 'Lund', 'York', 'Whitby', 'Bergen', 'Trondheim', 'Roskilde', 'Aarhus', 'Durham', 'Lincoln', 'Norwich'];
const MATCH_TITLES = ['Jarl of', 'Queen of', 'Bailiff of', 'Chief of', 'Knight of', 'Warden of'];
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
const cancelButton = ['Cancel', backToStart];

function lobbyFailed(e) {
  console.warn('match', e?.message || e);
  showLobby({ title: 'No connection', text: 'Could not reach the server. Check your internet connection and try again.', buttons: [['Try again', openLobby, true], ['Back', backToStart]] });
}
function openLobby() {
  showLobby({
    title: 'Play against someone',
    text: `You both start a new realm at the same time. Whoever fells the other's keep wins, and the Victual Brothers raid you both. The match has no time limit and cannot be paused. Your saved realm is untouched. You are ${matchName}.`,
    buttons: [['Find an opponent', seekOpponent, true], ['Invite a friend', inviteFriend], ['Back', backToStart]]
  });
}
async function seekOpponent() {
  showLobby({ title: 'Searching for opponent', text: 'You will be matched with the next player searching. Keep the game open.', busy: true, buttons: [cancelButton] });
  try { await findOpponent(matchName); } catch (e) { lobbyFailed(e); }
}
function showInvite(link) {
  const copy = async b => {
    try { await navigator.clipboard.writeText(link); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Select link and copy'; }
  };
  const share = () => navigator.share({ title: 'Crown & Keep', text: 'Play against me in Crown & Keep', url: link }).catch(() => {});
  showLobby({
    title: 'Invite a friend',
    text: 'Send the link. The match starts when you both have the game open.',
    link, busy: true,
    buttons: [navigator.share ? ['Share link', share, true] : ['Copy link', copy, true], cancelButton]
  });
}
async function inviteFriend() {
  showLobby({ title: 'Invite a friend', text: 'Creating a link.', busy: true, buttons: [cancelButton] });
  try { await openInvite(matchName, showInvite); } catch (e) { lobbyFailed(e); }
}
async function followInvite(id) {
  showLobby({ title: 'Connecting', text: 'Looking up the match.', busy: true, buttons: [cancelButton] });
  try {
    const res = await acceptInvite(id, matchName, (r, mine) => {
      if (mine) showInvite(inviteLink(id));
      else showLobby({ title: `Match against ${cleanName(r.host.name)}`, text: 'The match starts when you both have the game open.', busy: true, buttons: [cancelButton] });
    });
    if (res === 'full') {
      stopSeeking();
      showLobby({ title: 'Link no longer valid', text: 'The match has ended or is already full.', buttons: [['Play someone else', openLobby, true], ['Back', backToStart]] });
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
  showToast(`Match against ${state.match.foe} has begun`);
}

function updateMatchBar() {
  const m = state?.match;
  if (!m) return;
  updateVisitButton();
  // Båtar och soldater kan bli klara medan rutan är öppen
  const sendBtn = activeSheet?.type === 'match' && document.getElementById('raidSendBtn');
  if (sendBtn) {
    const { off, text } = raidSendState();
    if (sendBtn.disabled !== off) sendBtn.disabled = off;
    if (sendBtn.textContent !== text) sendBtn.textContent = text;
  }
  document.getElementById('matchFoe').textContent = `Vs ${m.foe}`;
  document.getElementById('matchTime').textContent = clockText(Math.max(0, matchElapsed()));
  document.getElementById('matchNote').textContent = matchLink?.note() || (awaySoldiers() ? `${awaySoldiers()} soldiers away` : 'Send soldiers');
}

// Vad Skicka-knappen säger just nu, och om den går att trycka på
function raidSendState() {
  const total = raidPlan.sword + raidPlan.archer;
  const problem = matchRaidProblem() || (finishedHarbors().length ? null : 'Build a harbor to send soldiers') || (ledAway() ? 'Your ships are already away' : null) || (boatSeats() ? null : boatCount('troop') ? 'Troop ship is not ready' : 'Build a troop ship at the harbor') || (state.units.length ? null : 'You have no soldiers at home. Recruit at the barracks.');
  return { off: Boolean(problem) || !total, text: problem || (total ? `Send ${total} ${total === 1 ? 'soldier' : 'soldiers'}` : 'Choose soldiers') };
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
      <button type="button" class="act-btn staff-btn" data-raid="${type}:-1" ${raidPlan[type] <= 0 ? 'disabled' : ''} aria-label="Fewer">${svgIcon('minus', 18)}</button>
      <div class="staff-mid">${svgIcon(type, 20)} ${raidPlan[type]} of ${count(type)} ${type === 'sword' ? 'swordsmen' : 'archers'}</div>
      <button type="button" class="act-btn staff-btn" data-raid="${type}:1" ${raidPlan[type] >= count(type) || total >= boatSeats() ? 'disabled' : ''} aria-label="More">${svgIcon('plus', 18)}</button>
    </div>`;
  return `
    <div class="sheet-header">
      <div class="sheet-title-wrap">
        <div class="b-icon-box">${svgIcon('sword', 24)}</div>
        <div><div class="sheet-title">Raid against ${state.match.foe}</div>
        <div class="sheet-sub">You have ${state.pop} villagers. ${awaySoldiers() ? `${awaySoldiers()} soldiers are away.` : 'Soldiers away do not defend at home.'}</div></div>
      </div>
      <button type="button" class="close-x" id="sheetCloseBtn" aria-label="Close">&times;</button>
    </div>
    <div class="staff-box">${row('sword')}${row('archer')}${cargo ? `
    <div class="staff-row">
      <button type="button" class="act-btn staff-btn" data-raid="cargo:-1" ${raidPlan.cargo <= 0 ? 'disabled' : ''} aria-label="Fewer">${svgIcon('minus', 18)}</button>
      <div class="staff-mid">${svgIcon('harbor', 20)} ${raidPlan.cargo} of ${cargo} ${cargo === 1 ? 'cargo boat' : 'cargo boats'}</div>
      <button type="button" class="act-btn staff-btn" data-raid="cargo:1" ${raidPlan.cargo >= cargo ? 'disabled' : ''} aria-label="More">${svgIcon('plus', 18)}</button>
    </div>` : ''}</div>
    ${boatSeats() ? `<div class="sheet-sub">Troop ships at home hold ${boatSeats()} soldiers. ${total ? `You can bring home ${boatHold({ ...boatsFor(total), cargo: raidPlan.cargo })} goods.` : ''}</div>` : ''}
    <div class="sheet-sub">You command them on the island: plunder, burn buildings or storm the keep. Fell it to win.</div>
    <div class="action-row"><button type="button" class="act-btn primary" id="raidSendBtn" ${send.off ? 'disabled' : ''}>${send.text}</button></div>
    ${state.match.log.length ? `<div class="stat-grid">${state.match.log.map(l => `<div class="stat-box"><div class="stat-label">${l.text}</div><div class="stat-label">${clockText(l.at)}</div></div>`).join('')}</div>` : ''}
    <div class="action-row"><button type="button" class="act-btn danger" id="giveUpBtn">Forfeit match</button></div>`;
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
    e.currentTarget.textContent = 'Tap again to forfeit';
  });
}

function showMatchEnd(won, reason) {
  const foe = state.match.foe;
  const why = {
    castle: won ? `${foe}'s keep has fallen.` : 'Your keep has fallen.',
    deserted: won ? `Everyone has left ${foe}'s realm.` : 'All villagers have left your realm.',
    away: won ? `${foe} left the match.` : 'You were away too long.',
    gaveup: won ? `${foe} forfeited.` : 'You forfeited.'
  }[reason] || '';
  sound.alert();
  updateMatchBar();
  document.getElementById('endNewBtn').textContent = 'Back to start';
  showEndScreen(won ? 'You won' : 'You lost', why);
}

document.getElementById('matchBar').addEventListener('click', () => { sound.click(); openMatchSheet(); });
document.getElementById('startMatchBtn').addEventListener('click', () => { sound.click(); openLobby(); });
if (FIREBASE_CONFIG) {
  document.getElementById('startMatchBtn').style.display = 'flex';
  const unfinished = pendingInvite || unfinishedRoom();
  if (unfinished) followInvite(unfinished);
}
