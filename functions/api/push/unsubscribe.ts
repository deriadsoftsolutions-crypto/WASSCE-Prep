/** POST /api/push/unsubscribe   { endpoint }   (signed-in): this phone stops getting alerts for this person. */
import { json, verifyRequest } from '../../_lib/auth';
import { ready, type PushEnv } from '../../_lib/push';

export const onRequestPost: PagesFunction<PushEnv> = async ({ request, env }) => {
  if (!env.PUSH_DB) return json({ ok: true });
  const user = await verifyRequest(request, env);
  if (!user) return json({ error: 'Please sign in again.' }, 401);
  const body = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  if (!body?.endpoint) return json({ error: 'No endpoint.' }, 400);
  await ready(env.PUSH_DB);
  await env.PUSH_DB.prepare('DELETE FROM subs WHERE endpoint = ? AND uid = ?').bind(body.endpoint, user.uid).run();
  return json({ ok: true });
};
