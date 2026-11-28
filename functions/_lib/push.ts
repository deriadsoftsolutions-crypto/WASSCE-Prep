/**
 * Phone alerts (Web Push): which phones get alerts, kept in a Cloudflare D1 database (free plan),
 * so sending costs no Firebase reads.
 *   subs    endpoint (key), uid, class_id, year, p256dh, auth, created_at
 *   config  k = 'vapid': this site's push key pair, made on first use and never leaving Cloudflare
 * If the PUSH_DB binding is missing (not set up yet), the endpoints answer 503 and the site carries on.
 */
import { isTeacher as isTeacherDoc, type AuthUser, type Env } from './auth';
import { makeVapidKeys, type VapidKeys } from './webpush';

export interface PushEnv extends Env {
  PUSH_DB?: D1Database;
  /** Local testing only: allow http://127.0.0.1 push endpoints (a stand-in push service). */
  PUSH_ALLOW_LOCAL?: string;
}

export const SUBJECT = 'https://kostechrobotics.pages.dev';

export async function ready(db: D1Database) {
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS subs (endpoint TEXT PRIMARY KEY, uid TEXT NOT NULL, class_id TEXT, year INTEGER, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS subs_uid ON subs (uid)'),
    db.prepare('CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
  ]);
}

export async function vapidKeys(db: D1Database): Promise<VapidKeys> {
  const row = await db.prepare("SELECT v FROM config WHERE k = 'vapid'").first<{ v: string }>();
  if (row) return JSON.parse(row.v) as VapidKeys;
  const made = await makeVapidKeys();
  await db.prepare("INSERT OR IGNORE INTO config (k, v) VALUES ('vapid', ?)").bind(JSON.stringify(made)).run();
  const again = await db.prepare("SELECT v FROM config WHERE k = 'vapid'").first<{ v: string }>();
  return JSON.parse(again!.v) as VapidKeys; // two first requests at once: both use the one stored
}

/** Push services browsers use (alerts are only ever sent to these). */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /^web\.push\.apple\.com$/, /(^|\.)push\.apple\.com$/];
export function allowedEndpoint(endpoint: string, env: PushEnv): boolean {
  try {
    const u = new URL(endpoint);
    if (env.PUSH_ALLOW_LOCAL === '1' && env.FIREBASE_AUTH_EMULATOR === '1' && u.protocol === 'http:' && u.hostname === '127.0.0.1') return true;
    return u.protocol === 'https:' && PUSH_HOSTS.some((re) => re.test(u.hostname));
  } catch { return false; }
}

const firestore = (env: Env) => (env.FIRESTORE_EMULATOR_HOST ? `http://${env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com');

/** The learner's class and year, read as the learner (one read, only when they turn alerts on). */
export async function learnerProfile(user: AuthUser, env: Env): Promise<{ classId: string; year: number | null } | null> {
  const res = await fetch(`${firestore(env)}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/learners/${encodeURIComponent(user.uid)}`, { headers: { Authorization: `Bearer ${user.token}` } });
  if (!res.ok) return null;
  const f = ((await res.json()) as { fields?: Record<string, { stringValue?: string; integerValue?: string }> }).fields ?? {};
  const className = f.className?.stringValue ?? '';
  const classId = f.classId?.stringValue || className.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '').slice(0, 16);
  const year = f.year?.integerValue ? Number(f.year.integerValue) : null;
  return { classId, year };
}

export const isTeacher = isTeacherDoc;

/** Same rule as src/lib/audience.ts: [] = everyone; 'year:N'; or class ids. */
export function inAudience(aud: string[], classId: string | null, year: number | null): boolean {
  if (!aud.length) return true;
  return (!!classId && aud.includes(classId)) || (!!year && aud.includes(`year:${year}`));
}
