// Datorns sida av matchen, i den dolda sidan bot.html. Spelet skickar tid och brev, och får brev och läget tillbaka.

const hostReply = data => parent.postMessage({ bot: true, ...data }, '*');

const hostTasks = {
  start({ level, name, setup, save }) {
    if (save) botResume(save);
    else botStart(level, name, setup);
  },
  letter({ letter }) { botReceive(letter); },
  orders({ orders }) { receiveOrders(orders); },
  // Spelar fram till samma tid som spelaren, men högst några sekunder åt gången så att bilden inte hackar
  play({ until }) {
    const m = state.match;
    const dt = Math.min(until - m.simmed, 3);
    if (dt <= 0) return;
    m.start = matchNow() - until * 1000; // fredstiden följer spelarens klocka, även efter en paus
    botPlay(dt);
    m.simmed += dt;
  },
  save() { hostReply({ save: botPack() }); }
};

window.addEventListener('message', e => {
  if (e.source !== parent || !Object.hasOwn(hostTasks, e.data?.task)) return;
  try {
    hostTasks[e.data.task](e.data);
    if (e.data.task === 'save') return;
    hostReply({ task: e.data.task, letters: botOutbox(), live: liveFrame(), simmed: state.match.simmed, score: matchScore(), defeat: state.defeat || null });
  } catch (err) {
    console.error('datorn', err);
    hostReply({ task: e.data.task, error: String(err?.message || err) });
  }
});
hostReply({ ready: true });
