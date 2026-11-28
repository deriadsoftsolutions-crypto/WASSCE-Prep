/**
 * POST /api/push/subscribe   { subscription }   (signed-in learner)
 * Turns phone alerts on for this phone. The class and year come from the learner's own profile.
 */
import { json, verifyRequest } from '../../_lib/auth';
import { allowedEndpoint, learnerProfile, ready, type PushEnv } from '../../_lib/push';

export const onRequestPost: PagesFunction<PushEnv> = async ({ request, env }) => {
  if (!env.PUSH_DB) return json({ error: 'Phone alerts are not set up on this site yet.' }, 503);
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  const body = (await request.json().catch(() => null)) as { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } } } | null;
  const s = body?.subscription;
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys.auth || !allowedEndpoint(s.endpoint, env)) return json({ error: 'This browser cannot receive alerts.' }, 400);
  if (s.keys.p256dh.length > 200 || s.keys.auth.length > 50 || s.endpoint.length > 800) return json({ error: 'Bad subscription.' }, 400);
  const p = await learnerProfile(user, env);
  await ready(env.PUSH_DB);
  // One phone belongs to one person at a time (shared tablets: the last to turn alerts on).
  await env.PUSH_DB.prepare('INSERT OR REPLACE INTO subs (endpoint, uid, class_id, year, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(s.endpoint, user.uid, p?.classId ?? null, p?.year ?? null, s.keys.p256dh, s.keys.auth, Date.now()).run();
  return json({ ok: true });
};
