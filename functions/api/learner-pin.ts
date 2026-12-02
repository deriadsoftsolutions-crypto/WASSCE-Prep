/**
 * POST /api/learner-pin   (teacher only)   { uid }  ->  { pin }
 * Gives a learner a new random 6-digit PIN (their Firebase sign-in password), for a learner who forgot it.
 * Changing someone else's password needs Firebase admin rights, so this uses a service account key kept as the
 * Cloudflare secret FIREBASE_SERVICE_ACCOUNT (the whole JSON file from Firebase: Project settings, Service accounts,
 * Generate new private key). Only learner accounts can be reset, never a teacher's.
 */
import { isTeacher, json, verifyRequest, type Env } from '../_lib/auth';

interface PinEnv extends Env { FIREBASE_SERVICE_ACCOUNT?: string }
interface ServiceAccount { client_email: string; private_key: string; token_uri?: string }

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : b instanceof Uint8Array ? b : new Uint8Array(b);
  let s = ''; for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let cached: { token: string; expires: number } | null = null;

/** An OAuth access token for the service account (signed JWT, exchanged at Google's token endpoint). */
async function adminToken(sa: ServiceAccount): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const aud = sa.token_uri ?? 'https://oauth2.googleapis.com/token';
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
    iss: sa.client_email, aud, iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/cloud-platform',
  }))}`;
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const res = await fetch(aud, {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(sig)}` }),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const t = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: t.access_token, expires: Date.now() + t.expires_in * 1000 };
  return t.access_token;
}

/** A random 6-digit PIN that is not too easy to guess (no 111111, no 123456). */
function newPin(): string {
  for (;;) {
    const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
    const p = String(n).padStart(6, '0');
    if (/^(\d)\1+$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p)) continue;
    return p;
  }
}

export const onRequestPost: PagesFunction<PinEnv> = async ({ request, env }) => {
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  if (!(await isTeacher(user, env))) return json({ error: 'Only teachers can reset a PIN.' }, 403);
  const uid = String(((await request.json().catch(() => null)) as { uid?: string } | null)?.uid ?? '');
  if (!/^[A-Za-z0-9]{6,128}$/.test(uid)) return json({ error: 'Unknown learner.' }, 400);

  // Only learner accounts: the learner profile must exist, and the account must not be a teacher's.
  const fsHost = env.FIRESTORE_EMULATOR_HOST ? `http://${env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
  const docs = `${fsHost}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const asTeacher = { headers: { Authorization: `Bearer ${user.token}` } };
  const [lr, tr] = await Promise.all([fetch(`${docs}/learners/${uid}`, asTeacher), fetch(`${docs}/teachers/${uid}`, asTeacher)]);
  if (!lr.ok) return json({ error: 'That learner was not found.' }, 404);
  if (tr.ok) return json({ error: 'A teacher account cannot be reset here.' }, 403);

  const pin = newPin();
  let url: string; let auth: string;
  if (env.FIREBASE_AUTH_EMULATOR === '1') {
    url = `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`;
    auth = 'Bearer owner';
  } else {
    if (!env.FIREBASE_SERVICE_ACCOUNT) return json({ error: 'not-set-up' }, 501);
    let sa: ServiceAccount;
    try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT); } catch { return json({ error: 'The FIREBASE_SERVICE_ACCOUNT secret is not valid JSON. Paste the whole key file.' }, 500); }
    try { auth = `Bearer ${await adminToken(sa)}`; } catch { return json({ error: 'Google did not accept the service account key. Generate a new key and paste it again.' }, 502); }
    url = `https://identitytoolkit.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/accounts:update`;
  }
  const res = await fetch(url, { method: 'POST', headers: { Authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify({ localId: uid, password: pin }) });
  if (!res.ok) return json({ error: `Could not change the PIN (${res.status}).` }, 502);
  return json({ pin });
};
