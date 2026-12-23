// Kö, inbjudan och brev över Firebase Realtime Database. SDK:t hämtas först när någon vill spela mot en annan.
//   lobby/open      den som väntar i kön: { uid, room, at }
//   rooms/<rum>     host, guest, seed, start, online/<uid>, letters/<avsändare>/<brev>, scores/<uid>, result
//                   live/<avsändare>/map, tick, orders: en landstigning just nu (js/rules/landing.js). Skrivs över hela tiden.
// Vem som får skriva vad bestäms i firebase/database.rules.json.

const NET = { staleMs: 60000, refreshMs: 20000, joinMs: 10000, scoreMs: 30000, startMs: 3000, tickMs: 450 };
let net = null;        // { db, uid }
let netReady = null;
let room = null;       // det rum man sitter i
let seekToken = 0;     // höjs när man avbryter, så att gamla väntningar slutar

const wait = ms => new Promise(done => setTimeout(done, ms));
const newRoomId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const isRoomId = id => /^[a-z0-9]{20}$/.test(id || '');
const roomRef = (id, sub = '') => net.db.ref(`rooms/${id}${sub && '/' + sub}`);
const serverTime = () => firebase.database.ServerValue.TIMESTAMP;

function loadScript(src) {
  return new Promise((done, fail) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = done;
    el.onerror = () => { el.remove(); fail(new Error('kunde inte hämta ' + src)); };
    document.head.append(el);
  });
}

function connectNet() {
  netReady = netReady || (async () => {
    for (const part of ['app', 'auth', 'database']) await loadScript(`${FIREBASE_SDK}firebase-${part}-compat.js`);
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    const auth = firebase.auth(), db = firebase.database();
    if (FIREBASE_EMULATOR) {
      auth.useEmulator(`http://127.0.0.1:${FIREBASE_EMULATOR.auth}`, { disableWarnings: true });
      db.useEmulator('127.0.0.1', FIREBASE_EMULATOR.database);
    }
    // Vänta in den inloggning som telefonen redan har, så att man är samma spelare efter en omladdning
    const known = await new Promise(done => { const stop = auth.onAuthStateChanged(u => { stop(); done(u); }); });
    const user = known || (await auth.signInAnonymously()).user;
    db.ref('.info/serverTimeOffset').on('value', s => { matchClockOffset = s.val() || 0; });
    net = { db, uid: user.uid };
  })().catch(e => { netReady = null; throw e; });
  return netReady;
}

/* --- Rummet --- */
// Talar om för den andra att man är här. Servern skriver själv tiden om kontakten bryts.
function watchPresence(id) {
  const me = roomRef(id, `online/${net.uid}`);
  const link = net.db.ref('.info/connected');
  const here = async () => {
    await me.onDisconnect().set(serverTime());
    await me.set(document.hidden ? serverTime() : true);
  };
  const onLink = s => { if (room) room.linked = s.val() === true; if (s.val()) here().catch(() => {}); };
  const onSight = () => { me.set(document.hidden ? serverTime() : true).catch(() => {}); };
  link.on('value', onLink);
  document.addEventListener('visibilitychange', onSight);
  return () => {
    link.off('value', onLink);
    document.removeEventListener('visibilitychange', onSight);
    me.onDisconnect().cancel();
    me.set(serverTime()).catch(() => {});
  };
}

async function hostRoom(id, name) {
  await roomRef(id).update({ host: { uid: net.uid, name }, seed: Math.floor(Math.random() * 900000) + 10000 });
}

// Tar gästplatsen. Ger rummet, eller null om det är fullt eller inte finns.
async function joinRoom(id, name) {
  try {
    const had = (await roomRef(id).get()).val();
    if (!had?.host) return null;
    if (had.host.uid === net.uid || had.guest?.uid === net.uid) return had;
    await roomRef(id, 'guest').set({ uid: net.uid, name });
    return (await roomRef(id).get()).val();
  } catch (e) {
    return null; // någon annan hann före
  }
}

// Väntar tills båda är i rummet samtidigt och starttiden är satt. giveUp avgör när man slutar vänta.
function waitForStart(id, giveUp) {
  return new Promise(done => {
    const ref = roomRef(id);
    let asked = false, asking = false, latest = null; // asking: servern har inte bekräftat starttiden än
    const stopPresence = watchPresence(id);
    let finished = false;
    const finish = value => {
      if (finished) return;
      finished = true;
      ref.off('value', onRoom);
      clearInterval(timer);
      stopPresence();
      done(value);
    };
    const onRoom = snap => {
      const r = latest = snap.val();
      if (!r?.host) return;
      if (r.start && !asking) return finish(r);
      const both = r.guest && r.online?.[r.host.uid] === true && r.online?.[r.guest.uid] === true;
      if (both && r.host.uid === net.uid && !asked) {
        asked = asking = true;
        ref.child('start').set(Math.round(matchNow()) + NET.startMs)
          .then(() => { asking = false; finish(latest); }, () => { asked = asking = false; });
      }
    };
    ref.on('value', onRoom, () => finish(null));
    const timer = setInterval(() => { if (giveUp(latest)) finish(null); }, 500);
  });
}

/* --- Hitta en motståndare --- */
// En enda plats i kön: är den ledig ställer man sig där, annars tar man den som väntar.
async function findOpponent(name) {
  const token = ++seekToken;
  const gone = () => token !== seekToken;
  await connectNet();
  const open = net.db.ref('lobby/open');
  const mine = newRoomId();
  let hosted = false;
  while (!gone()) {
    if (!hosted) { await hostRoom(mine, name); hosted = true; }
    let taken = null;
    await open.transaction(cur => {
      taken = null;
      if (cur && cur.uid !== net.uid && cur.at > matchNow() - NET.staleMs) { taken = cur; return null; }
      return { uid: net.uid, room: mine, at: serverTime() };
    });
    if (gone()) break;
    if (taken) {
      const r = isRoomId(taken.room) && await joinRoom(taken.room, name);
      if (!r) continue;
      const until = Date.now() + NET.joinMs;
      const started = await waitForStart(taken.room, () => gone() || Date.now() > until);
      if (started) return enterMatch(taken.room, started);
      await roomRef(taken.room, 'guest').remove().catch(() => {});
      continue;
    }
    // Vänta. Platsen förnyas så länge man är kvar, och tas om någon har tagit den utan att komma.
    let missing = 0;
    let nextRefresh = Date.now() + NET.refreshMs;
    let slot = null;
    const onSlot = s => { slot = s.val(); };
    open.on('value', onSlot);
    const started = await waitForStart(mine, r => {
      if (gone()) return true;
      if (slot?.uid === net.uid) {
        missing = 0;
        if (Date.now() > nextRefresh && !document.hidden) {
          nextRefresh = Date.now() + NET.refreshMs;
          open.transaction(cur => (cur && cur.uid === net.uid ? { ...cur, at: serverTime() } : undefined)).catch(() => {});
        }
        return false;
      }
      return ++missing > (NET.joinMs + 2000) / 500 && !r?.guest;
    });
    open.off('value', onSlot);
    if (started) return enterMatch(mine, started);
  }
  open.transaction(cur => (cur && cur.uid === net.uid ? null : undefined)).catch(() => {});
  return null;
}

// Rummets adress ligger i länken. Den som bjöd in har samma länk och hittar tillbaka efter en omladdning.
const inviteLink = id => `${location.href.split('#')[0]}#match=${id}`;
async function openInvite(name, onLink) {
  const token = ++seekToken;
  await connectNet();
  const id = newRoomId();
  await hostRoom(id, name);
  if (token !== seekToken) return null;
  history.replaceState(null, '', inviteLink(id));
  onLink(inviteLink(id));
  const started = await waitForStart(id, () => token !== seekToken);
  return started ? enterMatch(id, started) : null;
}
// Svarar 'full' om länken inte går att använda
async function acceptInvite(id, name, onJoined) {
  const token = ++seekToken;
  await connectNet();
  const r = isRoomId(id) && await joinRoom(id, name);
  if (!r || r.result) { forgetMatch(); return 'full'; }
  if (token !== seekToken) return null;
  onJoined(r, r.host.uid === net.uid);
  const started = r.start ? r : await waitForStart(id, () => token !== seekToken);
  if (started) return enterMatch(id, started);
  if (token !== seekToken) { roomRef(id, 'guest').remove().catch(() => {}); return null; }
  return 'full';
}
function stopSeeking() {
  seekToken++;
  if (location.hash.startsWith('#match=')) history.replaceState(null, '', location.href.split('#')[0]);
}

/* --- Under matchen --- */
function enterMatch(id, r) {
  const host = r.host.uid === net.uid;
  const foe = host ? r.guest : r.host;
  room = { id, foe: foe.uid, foeOnline: true, linked: true, scores: {}, asking: false, askAgain: 0, scored: false, stop: [] };
  history.replaceState(null, '', inviteLink(id));
  startMatch({
    name: cleanName(host ? r.host.name : r.guest.name),
    send: postLetter,
    orders: o => postLive('orders', o),
    live: postFrame,
    update: updateMatchNet,
    giveUp: () => postResult(net.uid, 'gaveup'),
    note: netNote,
    close() {
      room.stop.forEach(stop => stop());
      room = null;
      history.replaceState(null, '', location.href.split('#')[0]);
    }
  }, { room: id, seed: r.seed, start: r.start, foe: cleanName(foe.name) });
  room.stop.push(watchPresence(id));
  const listen = (sub, type, fn) => {
    const ref = roomRef(id, sub);
    ref.on(type, fn);
    room.stop.push(() => ref.off(type, fn));
  };
  listen(`online/${foe.uid}`, 'value', s => { room.foeOnline = s.val() ?? true; });
  listen(`letters/${foe.uid}`, 'child_added', s => { try { receiveMatchLetter(JSON.parse(s.val())); } catch (e) { console.warn('trasigt brev', e); } });
  for (const kind of ['map', 'tick', 'orders']) {
    listen(`live/${foe.uid}/${kind}`, 'value', s => {
      if (!s.val()) return;
      try {
        const data = JSON.parse(s.val());
        if (kind === 'orders') receiveOrders(data);
        else receiveLive(kind, data);
      } catch (e) { console.warn('trasig bild', e); }
    });
  }
  listen('scores', 'value', s => { room.scores = s.val() || {}; });
  listen('result', 'value', s => { if (!room.asking) takeResult(s.val()); });
  return 'started';
}

function postLetter(letter) {
  roomRef(room.id, `letters/${net.uid}/${letter.kind}_${letter.id}`).set(JSON.stringify(letter)).catch(() => {});
}
function postLive(kind, data) {
  roomRef(room.id, `live/${net.uid}/${kind}`).set(JSON.stringify(data)).catch(e => {
    if (!room || room.liveFailed) return;
    room.liveFailed = true;
    console.warn('bilden av striden kom inte fram', e?.message || e);
  });
}
function postFrame({ map, tick }) {
  if (map) postLive('map', map);
  if (!map && Date.now() < (room.nextTick || 0)) return;
  room.nextTick = Date.now() + (tick.ph === 'ashore' ? NET.tickMs : NET.tickMs * 2);
  postLive('tick', tick);
}
const takeResult = r => { if (r && room) endMatch(r.loser !== net.uid, r.reason); };
// Firebase visar det man själv skriver direkt, även om servern sedan säger nej. Därför gäller resultatet först när servern har svarat.
async function postResult(loser, reason) {
  if (room.asking || Date.now() < room.askAgain) return;
  room.asking = true;
  const ref = roomRef(room.id, 'result');
  await ref.set({ loser, reason }).catch(() => {}); // nej betyder att det redan finns ett resultat, eller att det är för tidigt
  const result = await ref.get().then(s => s.val(), () => null);
  if (!room) return;
  room.asking = false;
  room.askAgain = Date.now() + 2000;
  takeResult(result);
}

// Det raden med motståndaren visar om kontakten, eller null
function netNote() {
  if (!room.linked) return 'Du har tappat kontakten';
  if (typeof room.foeOnline !== 'number') return null;
  return `Borta, förlorar om ${clockText(Math.max(0, MATCH.awaySeconds - (matchNow() - room.foeOnline) / 1000))}`;
}

// Anropas flera gånger i sekunden medan matchen pågår
function updateMatchNet() {
  if (!room) return;
  if (state.defeat) { postResult(net.uid, state.defeat); return; }
  if (typeof room.foeOnline === 'number' && matchNow() - room.foeOnline > MATCH.awaySeconds * 1000 + 1000) postResult(room.foe, 'away');
  if (matchSecondsLeft() > 0 || state.match.simmed < MATCH.minutes * 60 - 0.2) return;
  if (!room.scored) {
    room.scored = true;
    room.timeUp = Date.now();
    roomRef(room.id, `scores/${net.uid}`).set(matchScore()).catch(() => {});
  }
  const mine = room.scores[net.uid], theirs = room.scores[room.foe];
  if (mine != null && theirs != null) endMatch(mine === theirs ? null : mine > theirs, 'time', { mine, theirs });
  else if (Date.now() - room.timeUp > NET.scoreMs) endMatch(true, 'time');
}

// Rummet för en match som avbröts av att spelet stängdes
function unfinishedRoom() {
  try {
    const id = JSON.parse(localStorage.getItem(CONFIG.matchSaveKey))?.match?.room;
    return isRoomId(id) ? id : null; // en match mot datorn har ett annat slags id
  } catch (e) { return null; }
}
