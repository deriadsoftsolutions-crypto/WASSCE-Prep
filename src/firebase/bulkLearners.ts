/**
 * Teacher: create learner accounts from a class list, with a random PIN each, and keep the PINs for printing
 * slips. Each account is exactly what the learner would get by signing up themselves (same sign-in name, class
 * and PIN rules), so they sign in by choosing their class and typing their name and PIN.
 *
 * Accounts are made with a second, temporary Firebase sign-in (an extra app instance kept in memory), so the
 * teacher stays signed in, and no admin key is needed. Firebase limits how many accounts one connection can make
 * in a short time (about 100 an hour); if it says "too many", the rest are left for later and the teacher tries again.
 *
 *   pinSlips/{classId}   { [uid]: { name, pin, at } }   teacher-only (firestore.rules): the first PIN, for slips.
 */
import { deleteApp, initializeApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, inMemoryPersistence, initializeAuth, signOut, updateProfile } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getFirestore, setDoc } from 'firebase/firestore';
import { db } from './app';
import { firebaseConfig, LEARNER_EMAIL_DOMAIN } from './config';
import { getDoc } from './reads';
import { randomPin } from '../lib/classList';
import type { SchoolClass } from './classes';

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export interface Created { name: string; status: 'created' | 'exists' | 'later' | 'failed'; uid?: string; pin?: string; error?: string }
export interface Slip { name: string; pin: string; at: number }

export async function createLearnerAccounts(names: string[], cls: SchoolClass, onProgress?: (done: number, total: number) => void): Promise<Created[]> {
  const app2 = initializeApp(firebaseConfig, `class-list-${Date.now()}`);
  const auth2 = initializeAuth(app2, { persistence: inMemoryPersistence });
  const db2 = getFirestore(app2);
  if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') {
    connectAuthEmulator(auth2, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db2, '127.0.0.1', 8080);
  }
  const out: Created[] = [];
  let stop = false;
  try {
    for (const name of names) {
      if (stop) { out.push({ name, status: 'later' }); continue; }
      const pin = randomPin();
      try {
        const cred = await createUserWithEmailAndPassword(auth2, `${slug(name).slice(0, 40)}.${cls.id}@${LEARNER_EMAIL_DOMAIN}`, pin);
        await updateProfile(cred.user, { displayName: name }).catch(() => {});
        // The profile is written as the new learner (the rules let each account create its own profile).
        await setDoc(doc(db2, 'learners', cred.user.uid), { name, className: cls.name, year: cls.year, createdAt: Date.now(), role: 'learner', classId: cls.id, loginKey: cls.id, addedBy: 'class-list' });
        await signOut(auth2);
        out.push({ name, status: 'created', uid: cred.user.uid, pin });
      } catch (e) {
        const code = (e as { code?: string }).code ?? '';
        if (code === 'auth/email-already-in-use') out.push({ name, status: 'exists' });
        else if (code === 'auth/too-many-requests' || code === 'auth/quota-exceeded') { stop = true; out.push({ name, status: 'later' }); }
        else out.push({ name, status: 'failed', error: code || (e as Error).message });
        await signOut(auth2).catch(() => {});
      }
      onProgress?.(out.length, names.length);
    }
  } finally {
    await deleteApp(app2).catch(() => {});
  }
  // Keep the first PINs for the slips (teacher-only).
  const made = out.filter((x) => x.status === 'created');
  if (made.length) {
    await setDoc(doc(db, 'pinSlips', cls.id), Object.fromEntries(made.map((x) => [x.uid!, { name: x.name, pin: x.pin!, at: Date.now() }])), { merge: true });
  }
  return out;
}

/** Teacher: the PIN slips kept for a class (the first PIN of each account made from a class list). */
export async function pinSlips(classId: string): Promise<Record<string, Slip>> {
  const s = await getDoc(doc(db, 'pinSlips', classId));
  return (s.exists() ? s.data() : {}) as Record<string, Slip>;
}
