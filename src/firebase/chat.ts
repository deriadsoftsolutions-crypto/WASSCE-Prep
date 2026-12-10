/**
 * Class chat: one room per class.
 *
 *   chatRooms/{classId}             the teacher's settings: { closed, fromHour, toHour, muted: { [uid]: name }, updatedAt }
 *                                   (no document = open all day, nobody muted)
 *   chatRooms/{classId}/messages/*  { uid, name, text, at (server time), teacher? }
 *
 * Learners read and write only their own class's room; teachers read and write every room, delete any message,
 * mute learners, close the room or set chat hours (firestore.rules checks all of it, using Ghana time = UTC).
 * To keep within the free plan, only the newest 30 messages are watched, and only while the chat is on screen.
 */
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, startAfter, type Timestamp } from 'firebase/firestore';
import { db } from './app';
import { getDoc, getDocs } from './reads';

export interface ChatMessage { id: string; uid: string; name: string; text: string; at: number; teacher?: boolean; pending?: boolean }
export interface ChatRoom { closed: boolean; fromHour: number; toHour: number; muted: Record<string, string> }

export const PAGE = 30;
export const MAX_LEN = 500;
const DEFAULT_ROOM: ChatRoom = { closed: false, fromHour: 0, toHour: 24, muted: {} };

const msgs = (classId: string) => collection(db, 'chatRooms', classId, 'messages');

function toMessage(id: string, d: Record<string, unknown>, pending: boolean): ChatMessage {
  const at = d.at as Timestamp | null;
  return { id, uid: String(d.uid ?? ''), name: String(d.name ?? ''), text: String(d.text ?? ''), at: at ? at.toMillis() : Date.now(), teacher: d.teacher === true, pending };
}

/** Live: the newest 30 messages, oldest first. Returns a function that stops listening. */
export function watchChat(classId: string, cb: (m: ChatMessage[]) => void, onError: (e: Error) => void): () => void {
  const q = query(msgs(classId), orderBy('at', 'desc'), limit(PAGE));
  return onSnapshot(q, { includeMetadataChanges: false }, (s) => {
    cb(s.docs.map((d) => toMessage(d.id, d.data({ serverTimestamps: 'estimate' }), d.metadata.hasPendingWrites)).reverse());
  }, onError);
}

/** Older messages, before the oldest one shown (30 at a time), oldest first. */
export async function olderMessages(classId: string, before: number): Promise<ChatMessage[]> {
  const { Timestamp: TS } = await import('firebase/firestore');
  const s = await getDocs(query(msgs(classId), orderBy('at', 'desc'), startAfter(TS.fromMillis(before)), limit(PAGE)));
  return s.docs.map((d) => toMessage(d.id, d.data(), false)).reverse();
}

export async function sendChat(classId: string, me: { id: string; name: string }, text: string, teacher = false): Promise<void> {
  const t = text.trim();
  if (!t) return;
  if (t.length > MAX_LEN) throw new Error(`Keep messages under ${MAX_LEN} letters.`);
  await setDoc(doc(msgs(classId)), { uid: me.id, name: me.name, text: t, at: serverTimestamp(), ...(teacher ? { teacher: true } : {}) });
}

export const deleteChat = (classId: string, id: string) => deleteDoc(doc(db, 'chatRooms', classId, 'messages', id));

export async function getRoom(classId: string): Promise<ChatRoom> {
  const s = await getDoc(doc(db, 'chatRooms', classId));
  return s.exists() ? { ...DEFAULT_ROOM, ...(s.data() as Partial<ChatRoom>) } : { ...DEFAULT_ROOM };
}

/** Live room settings (closed, hours, muted), so a learner sees at once when the teacher closes the room. */
export function watchRoom(classId: string, cb: (r: ChatRoom) => void): () => void {
  return onSnapshot(doc(db, 'chatRooms', classId), (s) => cb(s.exists() ? { ...DEFAULT_ROOM, ...(s.data() as Partial<ChatRoom>) } : { ...DEFAULT_ROOM }), () => cb({ ...DEFAULT_ROOM }));
}

/** Teacher: change the room's settings. */
export async function saveRoom(classId: string, r: ChatRoom): Promise<void> {
  await setDoc(doc(db, 'chatRooms', classId), { closed: r.closed, fromHour: r.fromHour, toHour: r.toHour, muted: r.muted, updatedAt: serverTimestamp() });
}

/** Ghana time is UTC all year, so the hours are simply UTC hours. */
export const ghanaHour = (now = Date.now()) => new Date(now).getUTCHours();

/** Why this learner cannot send now, or null if they can. */
export function cannotSend(r: ChatRoom, uid: string, now = Date.now()): string | null {
  if (r.closed) return 'Your teacher has closed the chat for now.';
  if (r.muted[uid]) return 'Your teacher has paused your messages. You can still read the chat.';
  const h = ghanaHour(now);
  if (h < r.fromHour || h >= r.toHour) return `The chat is open from ${hourLabel(r.fromHour)} to ${hourLabel(r.toHour)}.`;
  return null;
}

export function hourLabel(h: number): string {
  if (h === 0 || h === 24) return 'midnight';
  if (h === 12) return 'noon';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}
