/**
 * Group work.
 *
 *   groupSets/{setId}   the teacher's groups for one class: { name, classId, className, year,
 *                       groups: { [gid]: { name, members: [uid], names: { [uid]: name } } }, createdAt, updatedAt }
 *                       Reusable: an assignment names the set it uses (assignment.groupSetId).
 *   groupWork/{aid}__{gid}   one group's space for one assignment: notes, tasks with roles, and (sub-collection)
 *                       messages. Only the members and teachers can read or change it (firestore.rules).
 *
 * The hand-in itself is saved for EVERY member (learners/{uid}/submissions/{aid}, with groupId), so Classwork,
 * notifications, marking, portfolios and learner profiles treat it like any other hand-in. The rules let a
 * group member write a group-mate's hand-in for that assignment, until the teacher marks it.
 */
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db } from './app';
import { forgetShared, getDoc, getDocs, shared } from './reads';
import type { Assignment, Submission } from './assignments';

export interface Group { name: string; members: string[]; names: Record<string, string> }
export interface GroupSet {
  id: string; name: string; classId: string; className: string; year: number;
  groups: Record<string, Group>; createdAt: number; updatedAt: number;
}
export interface Task { id: string; text: string; role: string; assignee: string; done: boolean }
export interface GroupWork {
  id: string; assignmentId: string; setId: string; groupId: string; groupName: string;
  members: string[]; names: Record<string, string>;
  notes: string; notesBy: string; notesAt: number; tasks: Task[]; updatedAt: number;
}
export interface Message { id: string; uid: string; name: string; text: string; at: number }

export const workId = (assignmentId: string, groupId: string) => `${assignmentId}__${groupId}`;
export const ROLES = ['Leader', 'Researcher', 'Writer', 'Builder', 'Programmer', 'Tester', 'Presenter', 'Timekeeper'];

/* ---------- Teacher: group sets ---------- */

async function listGroupSetsNow(): Promise<GroupSet[]> {
  const snap = await getDocs(collection(db, 'groupSets'));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<GroupSet, 'id'>), id: d.id })).sort((a, b) => b.updatedAt - a.updatedAt);
}
export const listGroupSets = () => shared('listGroupSets', listGroupSetsNow);

export async function saveGroupSet(set: Omit<GroupSet, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: number }): Promise<string> {
  forgetShared();
  const ref = set.id ? doc(db, 'groupSets', set.id) : doc(collection(db, 'groupSets'));
  const data = { name: set.name, classId: set.classId, className: set.className, year: set.year, groups: set.groups, createdAt: set.createdAt ?? Date.now(), updatedAt: Date.now() };
  await setDoc(ref, JSON.parse(JSON.stringify(data)));
  // Groups already working on an assignment follow the change (who is in them, and their names).
  if (set.id) {
    const work = await getDocs(query(collection(db, 'groupWork'), where('setId', '==', set.id))).catch(() => null);
    const batch = writeBatch(db);
    let n = 0;
    work?.forEach((d) => {
      const g = set.groups[(d.data() as GroupWork).groupId];
      if (g) { batch.update(d.ref, { members: g.members, names: g.names, groupName: g.name }); n++; }
    });
    if (n) await batch.commit();
  }
  return ref.id;
}

export async function deleteGroupSet(id: string): Promise<void> {
  forgetShared();
  await deleteDoc(doc(db, 'groupSets', id));
}

/** Random groups of about `size`, from a list of learners (the last group takes any remainder). */
export function randomGroups(learners: { id: string; name: string }[], size: number, seed = Date.now()): Record<string, Group> {
  const list = [...learners];
  let s = seed % 2147483647 || 1;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const count = Math.max(1, Math.round(list.length / Math.max(2, size)));
  const groups: Record<string, Group> = {};
  for (let g = 0; g < count; g++) groups[`g${g + 1}`] = { name: `Group ${g + 1}`, members: [], names: {} };
  list.forEach((l, i) => { const g = groups[`g${(i % count) + 1}`]; g.members.push(l.id); g.names[l.id] = l.name; });
  return groups;
}

/* ---------- Learners: my group ---------- */

export async function getGroupSet(id: string): Promise<GroupSet | null> {
  const s = await getDoc(doc(db, 'groupSets', id));
  return s.exists() ? { ...(s.data() as Omit<GroupSet, 'id'>), id: s.id } : null;
}

export function groupOf(set: GroupSet, uid: string): { gid: string; group: Group } | null {
  for (const [gid, group] of Object.entries(set.groups)) if (group.members.includes(uid)) return { gid, group };
  return null;
}

/** The group's space for this assignment: made the first time a member opens it. */
export async function openGroupWork(a: Assignment, set: GroupSet, gid: string): Promise<GroupWork> {
  const id = workId(a.id, gid);
  const ref = doc(db, 'groupWork', id);
  const s = await getDoc(ref);
  if (s.exists()) return { ...(s.data() as Omit<GroupWork, 'id'>), id };
  const g = set.groups[gid];
  const fresh: Omit<GroupWork, 'id'> = {
    assignmentId: a.id, setId: set.id, groupId: gid, groupName: g.name, members: g.members, names: g.names,
    notes: '', notesBy: '', notesAt: 0, tasks: [], updatedAt: Date.now(),
  };
  await setDoc(ref, fresh);
  return { ...fresh, id };
}

export function watchGroupWork(id: string, cb: (w: GroupWork | null) => void): () => void {
  return onSnapshot(doc(db, 'groupWork', id), (s) => cb(s.exists() ? { ...(s.data() as Omit<GroupWork, 'id'>), id } : null), () => cb(null));
}

export async function saveNotes(id: string, notes: string, by: string): Promise<void> {
  await updateDoc(doc(db, 'groupWork', id), { notes: notes.slice(0, 20000), notesBy: by, notesAt: Date.now(), updatedAt: Date.now() });
}

export async function saveTasks(id: string, tasks: Task[]): Promise<void> {
  await updateDoc(doc(db, 'groupWork', id), { tasks: JSON.parse(JSON.stringify(tasks.slice(0, 40))), updatedAt: Date.now() });
}

/* ---------- Messages ---------- */

export function watchMessages(id: string, cb: (m: Message[]) => void): () => void {
  const q = query(collection(db, 'groupWork', id, 'messages'), orderBy('at', 'desc'), limit(100));
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ ...(d.data() as Omit<Message, 'id'>), id: d.id })).reverse()), () => cb([]));
}

export async function sendMessage(id: string, me: { id: string; name: string }, text: string): Promise<void> {
  const t = text.trim();
  if (!t) return;
  if (t.length > 1000) throw new Error('Keep messages under 1000 letters.');
  await setDoc(doc(collection(db, 'groupWork', id, 'messages')), { uid: me.id, name: me.name, text: t, at: Date.now() });
}

export async function deleteMessage(workIdValue: string, messageId: string): Promise<void> {
  await deleteDoc(doc(db, 'groupWork', workIdValue, 'messages', messageId));
}

/** Teacher: every group space for an assignment (notes, tasks), to see while marking. */
export async function groupWorkFor(assignmentId: string): Promise<GroupWork[]> {
  const snap = await getDocs(query(collection(db, 'groupWork'), where('assignmentId', '==', assignmentId)));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<GroupWork, 'id'>), id: d.id }));
}

/* ---------- The shared hand-in ---------- */

/** Hand in for the whole group: the same work is saved for every member, marked with who handed it in. */
export async function groupSubmit(a: Assignment, set: GroupSet, gid: string, me: { id: string; name: string }, work: Pick<Submission, 'text' | 'files'>): Promise<void> {
  const g = set.groups[gid];
  const now = Date.now();
  const batch = writeBatch(db);
  for (const uid of g.members) {
    const s: Submission = {
      assignmentId: a.id, learnerId: uid, learnerName: g.names[uid] ?? '', className: set.className,
      text: work.text, files: work.files, submittedAt: now, late: !!(a.dueAt && now > a.dueAt),
      groupId: gid, groupName: g.name, submittedBy: me.id, submittedByName: me.name,
    };
    batch.set(doc(db, 'learners', uid, 'submissions', a.id), JSON.parse(JSON.stringify(s)));
  }
  await batch.commit();
}
