/**
 * POST /api/push/test   (signed-in)
 * Sends a test alert to every phone where this person turned alerts on, and says what each phone's
 * push service answered, so a problem can be seen instead of guessed.
 */
import { json, verifyRequest } from '../../_lib/auth';
import { SUBJECT, ready, vapidKeys, type PushEnv } from '../../_lib/push';
import { sendPush } from '../../_lib/webpush';

export const onRequestPost: PagesFunction<PushEnv> = async ({ request, env }) => {
  if (!env.PUSH_DB) return json({ error: 'Phone alerts are not set up on this site yet.' }, 503);
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  await ready(env.PUSH_DB);
  const rows = (await env.PUSH_DB.prepare('SELECT endpoint, p256dh, auth FROM subs WHERE uid = ? LIMIT 10').bind(user.uid).all<{
    endpoint: string; p256dh: string; auth: string;
  }>()).results;
  const keys = await vapidKeys(env.PUSH_DB);
  const message = { title: 'Test alert', body: 'Phone alerts work on this phone.', url: '/notifications', tag: 'test' };
  const results = await Promise.all(rows.map(async (r) => {
    const service = new URL(r.endpoint).hostname;
    try {
      const res = await sendPush({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, message, keys, SUBJECT);
      if (res.gone) await env.PUSH_DB!.prepare('DELETE FROM subs WHERE endpoint = ?').bind(r.endpoint).run();
      return { service, status: res.status, ok: res.ok, gone: res.gone, reason: res.ok ? '' : res.reason ?? '' };
    } catch (e) {
      return { service, status: 0, ok: false, gone: false, reason: String((e as Error).message ?? e).slice(0, 200) };
    }
  }));
  return json({ phones: rows.length, results });
};
