import { test } from 'node:test';
import assert from 'node:assert/strict';
import { b64url, encryptPayload, fromB64url, makeVapidKeys, vapidHeader } from '../functions/_lib/webpush.ts';

const te = new TextEncoder();
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
const cat = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };

/** What the phone does with an alert (RFC 8291). */
async function phoneDecrypt(body: Uint8Array, ua: CryptoKeyPair, uaPublic: Uint8Array, auth: Uint8Array) {
  const salt = body.slice(0, 16);
  const rs = new DataView(body.buffer, body.byteOffset + 16, 4).getUint32(0);
  const idlen = body[20];
  const asPublic = body.slice(21, 21 + idlen);
  const cipher = body.slice(21 + idlen);
  const asKey = await crypto.subtle.importKey('raw', asPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const ikm = await hkdf(auth, ecdh, cat(te.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aes, cipher));
  assert.equal(plain[plain.length - 1], 2, 'last-record delimiter');
  return { rs, text: new TextDecoder().decode(plain.slice(0, -1)) };
}

test('an alert encrypted for a phone can only be read with that phone\'s keys', async () => {
  const ua = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
  const uaPublic = new Uint8Array((await crypto.subtle.exportKey('raw', ua.publicKey)) as ArrayBuffer);
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const sub = { endpoint: 'https://push.example/abc', keys: { p256dh: b64url(uaPublic), auth: b64url(auth) } };
  const msg = JSON.stringify({ title: 'New test: Python 3 check', body: '12 questions', url: '/tests/x' });
  const body = await encryptPayload(sub, te.encode(msg));
  const out = await phoneDecrypt(body, ua, uaPublic, auth);
  assert.equal(out.text, msg);
  assert.equal(out.rs, 4096);
  const wrongAuth = crypto.getRandomValues(new Uint8Array(16));
  await assert.rejects(phoneDecrypt(body, ua, uaPublic, wrongAuth), 'another phone cannot read it');
});

test('VAPID header: signed by the site key, for the push service, expiring within a day', async () => {
  const keys = await makeVapidKeys();
  const now = 1_800_000_000;
  const h = await vapidHeader('https://fcm.googleapis.com/fcm/send/xyz', keys, 'https://kostechrobotics.pages.dev', now);
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(h)!;
  assert.ok(m, h);
  const claims = JSON.parse(new TextDecoder().decode(fromB64url(m[2])));
  assert.equal(claims.aud, 'https://fcm.googleapis.com');
  assert.ok(claims.exp > now && claims.exp <= now + 24 * 3600);
  assert.equal(claims.sub, 'https://kostechrobotics.pages.dev');
  assert.equal(m[4], keys.publicKey);
  const pub = await crypto.subtle.importKey('raw', fromB64url(keys.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, fromB64url(m[3]), te.encode(`${m[1]}.${m[2]}`)));
});

import { allowedEndpoint, inAudience } from '../functions/_lib/push.ts';
test('alerts only go to real push services', () => {
  const env = {} as never;
  assert.ok(allowedEndpoint('https://fcm.googleapis.com/fcm/send/abc', env));
  assert.ok(allowedEndpoint('https://updates.push.services.mozilla.com/wpush/v2/x', env));
  assert.ok(allowedEndpoint('https://web.push.apple.com/QH', env));
  assert.ok(!allowedEndpoint('https://evil.example/x', env));
  assert.ok(!allowedEndpoint('http://fcm.googleapis.com/x', env), 'https only');
  assert.ok(!allowedEndpoint('http://127.0.0.1:9333/x', env), 'local stand-in only in emulator tests');
  assert.ok(allowedEndpoint('http://127.0.0.1:9333/x', { PUSH_ALLOW_LOCAL: '1', FIREBASE_AUTH_EMULATOR: '1' } as never));
});
test('server audience rule matches the site', () => {
  assert.ok(inAudience([], '2scia', 2));
  assert.ok(inAudience(['2scia'], '2scia', 2));
  assert.ok(inAudience(['year:2'], '2scib', 2));
  assert.ok(!inAudience(['2scia'], '2scib', 2));
  assert.ok(!inAudience(['year:3'], null, null));
});
