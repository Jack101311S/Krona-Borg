// Match mot datorn. Samma match som mot en människa (js/rules/match.js), men breven går till en dold sida (bot.html)
// där datorn spelar sitt eget rike. Ingen server behövs, och matchen väntar medan spelet är stängt.

const BOT_ROOM = 'dator-';
const BOT_FOES = {
  easy:   { label: 'Lugn', foe: 'Fogden Ulf', text: 'anfaller sent' },
  normal: { label: 'Listig', foe: 'Jarl Orm', text: 'slår till när du är svag' },
  hard:   { label: 'Skoningslös', foe: 'Drottning Sigrid', text: 'stormar din borg' }
};
const BOT_SAVE_SECONDS = 20;
const botSaveKey = `${CONFIG.matchSaveKey}_dator`;

function botLink(level, setup, save) {
  const frame = document.createElement('iframe');
  frame.src = 'bot.html';
  frame.hidden = true;
  frame.title = 'Datorns rike';
  frame.setAttribute('aria-hidden', 'true');
  let ready = false, busy = false, broken = false;
  let last = { simmed: 0, score: 0, defeat: null };
  let savedAt = 0;
  let waitingOrders = null;
  const waiting = []; // brev som väntar på att datorn ska komma i gång
  const ask = msg => frame.contentWindow.postMessage(msg, '*');

  function hear(e) {
    if (e.source !== frame.contentWindow || !e.data?.bot) return;
    const d = e.data;
    if (d.ready) {
      ask({ task: 'start', level, name: BOT_FOES[level].foe, setup, save });
      return;
    }
    if (d.save) {
      try { localStorage.setItem(botSaveKey, d.save); } catch (err) {}
      return;
    }
    if (d.error) { broken = true; busy = false; return; }
    if (d.task === 'start') { 
      ready = true;
      waiting.splice(0).forEach(letter => ask({ task: 'letter', letter }));
      if (waitingOrders) ask({ task: 'orders', orders: waitingOrders });
    }
    if (d.task === 'play') busy = false;
    last = d;
    if (d.live) {
      if (d.live.map) receiveLive('map', d.live.map);
      receiveLive('tick', d.live.tick);
    }
    if (d.letters.length) {
      d.letters.forEach(receiveMatchLetter);
      saveBoth();
    }
    // Ligger datorn efter spelar den vidare direkt
    if (d.task === 'play') play();
  }
  // Efter varje brev sparas båda rikena, annars kan en räd försvinna om spelet laddas om
  function saveBoth() {
    if (!state.match || state.match.over) return;
    saveGame(true);
    savedAt = state.match.simmed;
    ask({ task: 'save' });
  }
  function play() {
    const until = state?.match?.simmed;
    if (!ready || busy || broken || last.defeat || !(until - last.simmed > 0.2)) return;
    busy = true;
    ask({ task: 'play', until });
  }
  window.addEventListener('message', hear);
  document.body.append(frame);

  return {
    name: matchName,
    send(letter) {
      if (!ready) { waiting.push(letter); return; }
      ask({ task: 'letter', letter });
      ask({ task: 'save' });
    },
    orders(orders) {
      if (ready) ask({ task: 'orders', orders });
      else waitingOrders = orders;
    },
    update() {
      const m = state.match;
      // Var spelet stängt eller i bakgrunden fortsätter matchen där den var
      if (state.castle && matchElapsed() - m.simmed > 3 && matchSecondsLeft() > 0) m.start = matchNow() - m.simmed * 1000;
      if (state.defeat) return endMatch(false, state.defeat);
      if (last.defeat) return endMatch(true, last.defeat);
      if (matchSecondsLeft() <= 0 && (broken || last.simmed >= m.simmed - 1)) {
        const mine = matchScore(), theirs = last.score;
        return endMatch(mine === theirs ? null : mine > theirs, 'time', { mine, theirs });
      }
      play();
      if (ready && m.simmed - savedAt > BOT_SAVE_SECONDS) saveBoth();
    },
    giveUp() { endMatch(false, 'gaveup'); },
    note() { return broken ? 'Datorn har stannat. Ladda om spelet.' : null; },
    close() {
      window.removeEventListener('message', hear);
      frame.remove();
      try { localStorage.removeItem(botSaveKey); } catch (e) {}
    }
  };
}

function startBotMatch(level) {
  const setup = {
    room: `${BOT_ROOM}${level}-${Date.now().toString(36)}`,
    seed: Math.floor(Math.random() * 900000) + 10000,
    start: matchNow(),
    foe: BOT_FOES[level].foe
  };
  startMatch(botLink(level, setup), setup);
}

// En avbruten match mot datorn: båda rikena måste finnas kvar
function unfinishedBotMatch() {
  try {
    const m = JSON.parse(localStorage.getItem(CONFIG.matchSaveKey))?.match;
    const save = localStorage.getItem(botSaveKey);
    const level = m?.room?.startsWith(BOT_ROOM) && m.room.split('-')[1];
    return save && !m.over && BOT_FOES[level] ? { level, save, setup: { room: m.room, foe: m.foe, seed: 0, start: m.start } } : null;
  } catch (e) { return null; }
}
function resumeBotMatch({ level, save, setup }) {
  startMatch(botLink(level, setup, save), setup);
  state.match.start = matchNow() - state.match.simmed * 1000;
}

function openBotLobby() {
  const old = unfinishedBotMatch();
  showLobby({
    title: 'Spela mot datorn',
    text: `Datorn har ett eget rike på en likadan ö och följer samma regler som du. Fäll borgen innan den fäller din. Matchen tar högst ${MATCH.minutes} minuter och väntar när du stänger spelet. Ditt sparade rike rörs inte.`,
    buttons: [
      ...(old ? [[`Fortsätt mot ${old.setup.foe}`, () => resumeBotMatch(old), true]] : []),
      ...Object.entries(BOT_FOES).map(([level, f]) => [`${f.label} – ${f.text}`, () => startBotMatch(level), !old && level === 'normal']),
      ['Tillbaka', backToStart]
    ]
  });
}
document.getElementById('startBotBtn').addEventListener('click', () => { sound.click(); openBotLobby(); });
