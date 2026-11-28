/** GET /api/push/key: this site's public push key (made on first use). */
import { json } from '../../_lib/auth';
import { ready, vapidKeys, type PushEnv } from '../../_lib/push';

export const onRequestGet: PagesFunction<PushEnv> = async ({ env }) => {
  if (!env.PUSH_DB) return json({ error: 'Phone alerts are not set up on this site yet.' }, 503);
  await ready(env.PUSH_DB);
  return json({ publicKey: (await vapidKeys(env.PUSH_DB)).publicKey });
};
