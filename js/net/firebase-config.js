// Projektets firebaseConfig från Firebase-konsolen. Den är gjord för att ligga öppet i en webbsida;
// det som skyddar databasen är reglerna i firebase/database.rules.json.
// Är den null syns inte knappen för att spela mot någon. Testerna sätter window.KRONA_FIREBASE.
const FIREBASE_CONFIG = window.KRONA_FIREBASE ? window.KRONA_FIREBASE.config : {
  apiKey: 'AIzaSyA_4LQ-S9X4vxVmB-aDzyfmz6YlBJKmxd4',
  authDomain: 'krona-och-borg.firebaseapp.com',
  databaseURL: 'https://krona-och-borg-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'krona-och-borg',
  storageBucket: 'krona-och-borg.firebasestorage.app',
  messagingSenderId: '626704142562',
  appId: '1:626704142562:web:709747e727668115854ebb'
};
const FIREBASE_EMULATOR = window.KRONA_FIREBASE?.emulator || null;
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
