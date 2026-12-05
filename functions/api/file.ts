/**
 * GET    /api/file?key=<key>[&group=<aid>__<gid>]   download a file (owner, teacher, or a member of the owner's group)
 * DELETE /api/file?key=<key>   remove a file (owner only, e.g. before submitting)
 * Header: Authorization: Bearer <Firebase ID token>.
 */
import { isTeacher, json, verifyRequest, type Env } from '../_lib/auth';

function keyFrom(request: Request): string | null {
  const key = new URL(request.url).searchParams.get('key') ?? '';
  return /^submissions\/[A-Za-z0-9]{1,128}\/[A-Za-z0-9_-]{1,64}\/[^/]{1,200}$/.test(key) ? key : null;
}
const ownerOf = (key: string) => key.split('/')[1];

/**
 * Group work: the file belongs to a member of the same group, for this assignment. Read as the user, so the
 * Firestore rules decide: only members (and teachers) can read groupWork/{aid}__{gid}.
 */
async function groupMate(request: Request, env: Env, key: string, token: string): Promise<boolean> {
  const wid = new URL(request.url).searchParams.get('group') ?? '';
  if (!/^[A-Za-z0-9_-]{1,64}__[A-Za-z0-9_-]{1,64}$/.test(wid) || wid.split('__')[0] !== key.split('/')[2]) return false;
  const host = env.FIRESTORE_EMULATOR_HOST ? `http://${env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
  const res = await fetch(`${host}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/groupWork/${wid}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return false;
  const doc = (await res.json()) as { fields?: { members?: { arrayValue?: { values?: { stringValue?: string }[] } } } };
  const members = (doc.fields?.members?.arrayValue?.values ?? []).map((v) => v.stringValue);
  return members.includes(ownerOf(key));
}

/** A file in the class gallery that this user may see (the Firestore rules decide: same class, from the due date). */
async function inGallery(request: Request, env: Env, key: string, token: string): Promise<boolean> {
  const gid = new URL(request.url).searchParams.get('gallery') ?? '';
  if (!/^[A-Za-z0-9_-]{1,64}__[A-Za-z0-9_-]{1,64}$/.test(gid) || gid.split('__')[0] !== key.split('/')[2]) return false;
  const host = env.FIRESTORE_EMULATOR_HOST ? `http://${env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
  const res = await fetch(`${host}/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/gallery/${gid}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return false;
  const doc = (await res.json()) as { fields?: { files?: { arrayValue?: { values?: { mapValue?: { fields?: { key?: { stringValue?: string } } } }[] } } } };
  return (doc.fields?.files?.arrayValue?.values ?? []).some((v) => v.mapValue?.fields?.key?.stringValue === key);
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  const key = keyFrom(request);
  if (!key) return json({ error: 'Bad file key.' }, 400);
  if (ownerOf(key) !== user.uid && !(await isTeacher(user, env)) && !(await groupMate(request, env, key, user.token)) && !(await inGallery(request, env, key, user.token))) return json({ error: 'Not allowed.' }, 403);

  const obj = await env.SUBMISSIONS.get(key);
  if (!obj) return json({ error: 'File not found.' }, 404);
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('cache-control', 'private, no-store');
  headers.set('x-content-type-options', 'nosniff');
  return new Response(obj.body, { headers });
};

export const onRequestDelete: PagesFunction<Env> = async ({ request, env }) => {
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  const key = keyFrom(request);
  if (!key) return json({ error: 'Bad file key.' }, 400);
  if (ownerOf(key) !== user.uid) return json({ error: 'Not allowed.' }, 403);
  await env.SUBMISSIONS.delete(key);
  return json({ ok: true });
};
