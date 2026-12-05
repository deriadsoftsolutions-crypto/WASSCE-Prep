import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, browserSessionPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
} from 'firebase/firestore';
import { firebaseConfig } from './config';

export const app = initializeApp(firebaseConfig);
/**
 * Sign-in without Google's pop-up/redirect helper (this site never signs in with pop-ups). getAuth() includes it,
 * and on phones (iPhones especially) it loads apis.google.com and a hidden page from the Firebase domain at start-up,
 * which held the first screen blank for seconds. Same storage as getAuth(), so everyone stays signed in.
 */
export const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] });
/** Firestore with an on-device cache: reads work offline and writes are queued until Wi-Fi returns. */
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

// For local testing only: `VITE_FIREBASE_EMULATOR=1 npm run dev` with the Firebase emulators running.
if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
