/**
 * Phone alerts (Web Push), browser side.
 * Learners turn them on from Notifications; the teacher's actions send them through /api/push/send
 * (notices, newly published lessons, tests and assignments, marks, released results).
 * Costs no Firebase reads: which phones get alerts is kept on Cloudflare (functions/_lib/push.ts).
 */
import { auth } from './app';

export type PushSupport = 'ok' | 'unsupported' | 'ios-home-screen' | 'denied';

export function pushSupport(): PushSupport {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (ios && !standalone) return 'ios-home-screen'; // iPhones: only from the Home Screen icon (iOS 16.4 and later)
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

const token = async () => { const t = await auth.currentUser?.getIdToken(); if (!t) throw new Error('Please sign in again.'); return t; };

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

let publicKey: string | null = null;

/** Is the site set up for alerts (the server has its database)? Also keeps the key for enablePush. */
export async function pushAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/api/push/key');
    if (!res.ok) return false;
    publicKey = ((await res.json()) as { publicKey: string }).publicKey;
    return true;
  } catch { return false; }
}

/** Does this phone get alerts now? */
export async function pushIsOn(): Promise<boolean> {
  const reg = await registration();
  return !!(await reg?.pushManager.getSubscription().catch(() => null));
}

const keyBytes = (b64: string) => {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function saveSubscription(sub: PushSubscription) {
  const r = await fetch('/api/push/subscribe', {
    method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ subscription: sub.toJSON() }),
  });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'Could not turn alerts on. Try again.');
}

/**
 * Ask the phone's permission and turn alerts on. Throws a message the learner can read.
 * The permission question comes first, straight from the tap: iPhones ignore it after a network wait.
 */
export async function enablePush(): Promise<void> {
  if (pushSupport() !== 'ok') throw new Error('This browser cannot show alerts.');
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Alerts were not allowed. You can allow them in your settings for this site (on an iPhone: Settings, Notifications, then this app).');
  if (!publicKey && !(await pushAvailable())) throw new Error('Phone alerts are not switched on for this site yet. Ask your teacher.');
  const reg = (await registration()) ?? (await navigator.serviceWorker.ready.catch(() => null));
  if (!reg) throw new Error('Please reload the page and try again.');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey!) }); }
    catch (e) { throw new Error(`Could not reach this phone's alert service (${(e as Error).name || 'error'}). Check your internet connection and try again.`); }
  }
  await saveSubscription(sub);
  try { localStorage.setItem('wassce.pushSync', String(Date.now())); } catch { /* private mode */ }
}

/** Alerts are on in this browser: remind the server about once a day (a shared tablet may have been taken over). */
export async function resyncPush(): Promise<void> {
  try {
    const last = Number(localStorage.getItem('wassce.pushSync') ?? 0);
    if (Date.now() - last < 24 * 3600 * 1000) return;
    const sub = await (await registration())?.pushManager.getSubscription();
    if (!sub) return;
    await saveSubscription(sub);
    localStorage.setItem('wassce.pushSync', String(Date.now()));
  } catch { /* try again next visit */ }
}

export interface TestResult { phones: number; results: { service: string; status: number; ok: boolean; gone: boolean; reason: string }[] }

/** Send a test alert to this person's own phones; says what each push service answered. */
export async function testPush(): Promise<TestResult> {
  const r = await fetch('/api/push/test', { method: 'POST', headers: { Authorization: `Bearer ${await token()}` } });
  const body = (await r.json().catch(() => ({}))) as TestResult & { error?: string };
  if (!r.ok) throw new Error(body.error ?? 'Could not send a test alert.');
  return body;
}

/** Turn alerts off on this phone (also done when a learner signs out, for shared tablets). */
export async function disablePush(): Promise<void> {
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  if (!sub) return;
  try {
    await fetch('/api/push/unsubscribe', {
      method: 'POST', headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: sub.endpoint }),
    });
  } catch { /* offline: the server forgets it when a send fails */ }
  await sub.unsubscribe().catch(() => undefined);
}

export interface AlertMessage { title: string; body: string; url: string; tag?: string }

/**
 * Teacher: send an alert to a class audience ([] = everyone; 'year:N'; class ids) or to some learners.
 * Sent in batches of 40 phones. Never throws: alerts are a bonus, the bell still shows everything.
 */
export async function sendAlert(to: { audience: string[] } | { uids: string[] }, message: AlertMessage): Promise<{ sent: number; total: number }> {
  let offset: number | null = 0;
  let sent = 0; let total = 0;
  try {
    const t = await token();
    while (offset !== null) {
      const res = await fetch('/api/push/send', {
        method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, message, offset }),
      });
      if (!res.ok) break;
      const r = (await res.json()) as { sent: number; total: number; next: number | null };
      sent += r.sent; total = r.total; offset = r.next;
    }
  } catch { /* offline or not set up */ }
  if ('audience' in to) void import('../lib/ui').then(({ toast }) => toast(total ? `Phone alert sent to ${sent} of ${total} phone${total === 1 ? '' : 's'}.` : 'No learner in this class has turned on phone alerts yet. They still see it in the bell.', 4000));
  return { sent, total };
}
