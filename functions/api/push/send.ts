/**
 * POST /api/push/send   (teacher only)
 *   { to: { audience?: string[] } | { uids: string[] }, message: { title, body, url, tag? }, offset? }
 * Sends to at most 40 phones per request (the free plan allows 50 outside requests per run);
 * the teacher's device asks again with `next` until it is null.
 */
import { json, verifyRequest } from '../../_lib/auth';
import { SUBJECT, inAudience, isTeacher, ready, vapidKeys, type PushEnv } from '../../_lib/push';
import { sendPush } from '../../_lib/webpush';

const BATCH = 40;

export const onRequestPost: PagesFunction<PushEnv> = async ({ request, env }) => {
  if (!env.PUSH_DB) return json({ error: 'Phone alerts are not set up on this site yet.' }, 503);
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  if (!(await isTeacher(user, env))) return json({ error: 'Only teachers can send alerts.' }, 403);
  const body = (await request.json().catch(() => null)) as {
    to?: { audience?: string[]; uids?: string[] }; message?: { title?: string; body?: string; url?: string; tag?: string }; offset?: number;
  } | null;
  const m = body?.message;
  if (!m?.title) return json({ error: 'No message.' }, 400);
  const message = {
    title: String(m.title).slice(0, 120), body: String(m.body ?? '').slice(0, 300),
    url: String(m.url ?? '/notifications').startsWith('/') ? String(m.url ?? '/notifications').slice(0, 300) : '/notifications',
    tag: m.tag ? String(m.tag).slice(0, 80) : undefined,
  };
  await ready(env.PUSH_DB);
  const rows = (await env.PUSH_DB.prepare('SELECT endpoint, uid, class_id, year, p256dh, auth FROM subs ORDER BY endpoint').all<{
    endpoint: string; uid: string; class_id: string | null; year: number | null; p256dh: string; auth: string;
  }>()).results;
  const uids = body?.to?.uids;
  const aud = body?.to?.audience ?? [];
  const targets = rows.filter((r) => (uids ? uids.includes(r.uid) : inAudience(aud, r.class_id, r.year)));
  const offset = Math.max(0, Number(body?.offset ?? 0) || 0);
  const batch = targets.slice(offset, offset + BATCH);
  const keys = await vapidKeys(env.PUSH_DB);
  const results = await Promise.all(batch.map((r) => sendPush({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, message, keys, SUBJECT)
    .catch(() => ({ ok: false, gone: false, status: 0 }))));
  const gone = batch.filter((_, i) => results[i].gone);
  if (gone.length) await env.PUSH_DB.batch(gone.map((r) => env.PUSH_DB!.prepare('DELETE FROM subs WHERE endpoint = ?').bind(r.endpoint)));
  const next = offset + BATCH < targets.length ? offset + BATCH : null;
  return json({ sent: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok && !r.gone).length, removed: gone.length, total: targets.length, next });
};
