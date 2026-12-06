/** Profile page (/profile): photo (approved by a teacher), details, year, portfolio status, PIN and sign out. */
import { esc } from '../lib/dom';
import { icon } from '../lib/icons';
import { askYear, learner, signOutOrSwitch } from '../lib/session';
import { usingFirebase } from '../storage';
import { avatarHTML } from '../lib/avatar';
import { getPhoto, photoFromFile, submitPhoto, type PhotoDoc } from '../firebase/profilePhoto';
import { changePin, isTeacher } from '../firebase/account';
import { getMeta } from '../firebase/portfolio';
import type { Learner } from '../types';
import { lookCardHTML, mountLookCard } from '../lib/look';

const STATUS: Record<string, string> = { building: 'Building', 'handed-in': 'Handed in', returned: 'Returned for changes', marked: 'Marked' };

export async function profilePage(el: HTMLElement) {
  const l = learner();
  if (!usingFirebase || !l) { el.innerHTML = '<h1>My profile</h1><p class="muted">Sign in to see your profile.</p>'; return; }
  el.innerHTML = '<div class="skel"><span class="tall"></span><span></span></div>';
  if (await isTeacher().catch(() => false)) {
    el.innerHTML = `<h1>My profile</h1><div class="card"><p style="margin-top:0"><b>${esc(l.name)}</b>, teacher account.</p>
      <div class="row"><a class="btn" href="/teacher">Teacher dashboard</a><button class="btn" data-act="signout" type="button">Sign out</button></div></div>
      ${lookCardHTML()}`;
    el.querySelector('[data-act=signout]')!.addEventListener('click', () => void signOutOrSwitch());
    mountLookCard(el);
    return;
  }
  const year = l.year ?? 1;
  // Ask for everything at once (one wait for the server, not three).
  const details = import('../firebase/profileDetails').then((pd) => pd.myDetails());
  details.catch(() => {});
  const [photo0, meta] = await Promise.all([
    getPhoto(l.id).catch((): PhotoDoc => ({ pending: null, pendingAt: null, approved: null, approvedAt: null, rejectedReason: null })),
    getMeta(l.id, year).catch(() => null),
  ]);
  let photo: PhotoDoc = photo0;

  const statusHTML = () => photo.pending
    ? `<span class="mark-ok">Waiting for your teacher to approve your new photo.</span> ${avatarHTML(l.name, photo.pending, 48)}`
    : photo.rejectedReason
      ? `<span class="mark-bad">Your teacher did not approve your last photo: ${esc(photo.rejectedReason)}</span>`
      : photo.approved ? '<span class="muted">Your teacher approved this photo. Only you and your teachers can see it.</span>'
        : '<span class="muted">Add a photo of your face. Your teacher checks it first, and only you and your teachers can see it.</span>';

  el.innerHTML = `
    <h1>My profile</h1>
    <section class="card profile-head">
      <div data-bigavatar>${avatarHTML(l.name, photo.approved, 120)}</div>
      <div class="profile-main">
        <h2 style="margin:0">${esc(l.name)}</h2>
        <p style="margin:4px 0 12px">${esc(l.className)}, STEM ${year}</p>
        <p class="small" data-photostatus style="margin:0 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${statusHTML()}</p>
        <div class="row">
          <label class="btn btn-primary"><input type="file" accept="image/*" capture="user" data-photo-cam hidden />${icon('upload', 20)} Take a photo</label>
          <label class="btn"><input type="file" accept="image/*" data-photo-file hidden />Choose a photo</label>
        </div>
        <p class="mark-bad small" data-photoerr style="margin:8px 0 0"></p>
      </div>
    </section>
    <section class="card" data-details><h2>My details</h2><p class="muted">Loading...</p></section>
    <section class="card">
      <h2>My class and year</h2>
      ${l.classId
        ? `<p style="margin:-4px 0 0">You are in <b>${esc(l.className)}</b>, <b>STEM ${year}</b>. The site shows lessons, classwork and your portfolio for your class and year. If this is wrong, ask your teacher to move you.</p>`
        : `<p style="margin-top:-4px">You are in <b>STEM ${year}</b>. The site shows lessons, materials and your portfolio for this year.</p>
      <button class="btn" data-act="year" type="button">Change my year</button>`}
    </section>
    <section class="card">
      <h2>My portfolio</h2>
      <p style="margin-top:-4px">STEM ${year} portfolio: <b>${STATUS[meta?.status ?? 'building']}</b></p>
      <a class="btn" href="/portfolio">Open my portfolio</a>
    </section>
    <form class="card" data-pinform novalidate>
      <h2>Change my PIN</h2>
      <div class="grid-2">
        <label class="field"><span>Current PIN</span><input name="cur" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" /></label>
        <span></span>
        <label class="field"><span>New 6-digit PIN</span><input name="new1" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" /></label>
        <label class="field"><span>New PIN again</span><input name="new2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" /></label>
      </div>
      <div class="row"><button class="btn btn-primary" data-pinsave type="button">Change PIN</button><span data-pinmsg class="small"></span></div>
    </form>
    ${lookCardHTML()}
    <section class="card">
      <h2>Sign out</h2>
      <p style="margin-top:-4px">On a shared tablet, sign out when you finish.</p>
      <button class="btn" data-act="signout" type="button">Sign out</button>
    </section>`;

  void mountDetails(el.querySelector('[data-details]') as HTMLElement, l, details);
  mountLookCard(el);
  const status = el.querySelector('[data-photostatus]') as HTMLElement;
  const err = el.querySelector('[data-photoerr]') as HTMLElement;
  el.addEventListener('change', async (e) => {
    const inp = e.target as HTMLInputElement;
    if (inp.type !== 'file' || !inp.files?.length) return;
    const file = inp.files[0];
    inp.value = '';
    err.textContent = '';
    try {
      status.textContent = 'Preparing your photo...';
      const url = await photoFromFile(file);
      status.textContent = 'Sending...';
      await submitPhoto(l.id, url);
      photo = { ...photo, pending: url, pendingAt: Date.now(), rejectedReason: null };
    } catch (ex) {
      err.textContent = (ex as Error).message || 'Could not send the photo. Check your internet connection.';
    }
    status.innerHTML = statusHTML();
  });
  el.addEventListener('click', async (e) => {
    const t = e.target as HTMLElement;
    const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'signout') return void signOutOrSwitch();
    if (act === 'year' && !l.classId) { await askYear(l.year); return void profilePage(el); }
    if (!t.closest('[data-pinsave]')) return;
    const fd = new FormData(el.querySelector('[data-pinform]') as HTMLFormElement);
    const [cur, n1, n2] = ['cur', 'new1', 'new2'].map((k) => String(fd.get(k) ?? '').trim());
    const msg = el.querySelector('[data-pinmsg]') as HTMLElement;
    const say = (ok: boolean, text: string) => { msg.innerHTML = `<span class="${ok ? 'mark-ok' : 'mark-bad'}">${esc(text)}</span>`; };
    if (!/^\d{6}$/.test(cur)) return say(false, 'Type your current PIN (6 digits).');
    if (!/^\d{6}$/.test(n1)) return say(false, 'Your new PIN must be 6 digits.');
    if (n1 !== n2) return say(false, 'The new PINs do not match.');
    if (n1 === cur) return say(false, 'Choose a PIN different from your current one.');
    const btn = t.closest('[data-pinsave]') as HTMLButtonElement;
    btn.disabled = true;
    try {
      await changePin(cur, n1);
      (el.querySelector('[data-pinform]') as HTMLFormElement).reset();
      say(true, 'PIN changed. Use your new PIN next time you sign in.');
    } catch (ex) {
      say(false, (ex as Error).message);
    } finally {
      btn.disabled = false;
    }
  });
}

/** "My details": the name others see (changed after the teacher approves), the sign-in name, date of birth and birthday sharing. */
async function mountDetails(box: HTMLElement, l: Learner, first?: Promise<Awaited<ReturnType<typeof import('../firebase/profileDetails').myDetails>>>) {
  const pd = await import('../firebase/profileDetails');
  const { checkDob } = await import('../lib/birthdays');
  let d: Awaited<ReturnType<typeof pd.myDetails>>;
  try { d = await (first ?? pd.myDetails()); } catch { box.innerHTML = '<h2>My details</h2><p class="mark-bad">Could not load your details. Check your internet connection.</p>'; return; }
  const draw = (msg = '') => {
    const today = new Date();
    box.innerHTML = `<h2>My details</h2>
      <div class="detail-block">
        <h3>My name</h3>
        <p style="margin:0">Your classmates and teacher see: <b>${esc(d.name)}</b></p>
        ${d.pendingName ? `<p class="mark-ok" style="margin:6px 0">Waiting for your teacher to approve your new name: <b>${esc(d.pendingName)}</b>. <button class="btn btn-sm" type="button" data-cancelname>Cancel</button></p>` : ''}
        ${d.nameRejected ? `<p class="mark-bad" style="margin:6px 0">Your teacher did not approve your last name change: ${esc(d.nameRejected)}</p>` : ''}
        ${d.pendingName ? '' : `<form class="row" data-nameform style="margin-top:8px;align-items:end">
          <label class="field" style="margin:0;flex:1 1 220px"><span>Change it to</span><input name="name" maxlength="40" autocomplete="name" placeholder="First name and surname" /></label>
          <button class="btn" type="submit">Ask my teacher</button></form>`}
        <p class="small sign-in-name">${icon('lock', 16)} To sign in, always type: <b>${esc(d.signInName)}</b></p>
      </div>
      <form class="detail-block" data-dobform novalidate>
        <h3>My birthday</h3>
        <label class="field" style="max-width:260px"><span>Date of birth</span><input type="date" name="dob" value="${esc(d.dob)}" max="${today.getFullYear() - 10}-12-31" min="${today.getFullYear() - 30}-01-01" /></label>
        ${d.classId
          ? `<label class="switch"><input type="checkbox" name="share" ${d.shareBirthday ? 'checked' : ''} /> Tell my classmates on my birthday</label>
             <p class="muted small" style="margin:4px 0 10px">Only the day is shared with your class (${esc(l.className)}), never the year or your age. Your date of birth stays private: only you and your teachers see it.</p>`
          : '<p class="muted small">Your date of birth stays private: only you and your teachers see it. (Birthday notices for classmates start once your teacher puts you in a class.)</p>'}
        <button class="btn btn-primary" type="submit">Save my birthday</button>
      </form>
      ${msg ? `<p class="small" data-detailmsg style="margin:10px 0 0">${msg}</p>` : ''}`;
  };
  draw();
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const fd = new FormData(f);
    const btn = f.querySelector('button[type=submit]') as HTMLButtonElement;
    btn.disabled = true;
    try {
      if (f.matches('[data-nameform]')) {
        const name = String(fd.get('name') ?? '').trim().replace(/\s+/g, ' ');
        if (name === d.name) throw new Error('That is already your name.');
        await pd.requestName(name);
        d = { ...d, pendingName: name, nameRejected: '' };
        draw('<span class="mark-ok">Sent. Your teacher will check your new name.</span>');
      } else {
        const dob = String(fd.get('dob') ?? '');
        if (dob) { const err = checkDob(dob); if (err) throw new Error(err); }
        const share = fd.get('share') === 'on';
        await pd.saveBirthday({ dob, share, name: d.name, classId: d.classId });
        d = { ...d, dob, shareBirthday: share && !!dob };
        draw(`<span class="mark-ok">Saved.${share && dob ? ' Your class will see a birthday notice on the day.' : ''}</span>`);
      }
    } catch (ex) { btn.disabled = false; draw(`<span class="mark-bad">${esc((ex as Error).message || 'Could not save. Check your internet connection.')}</span>`); }
  });
  box.addEventListener('click', async (e) => {
    if (!(e.target as HTMLElement).closest('[data-cancelname]')) return;
    try { await pd.cancelNameRequest(); d = { ...d, pendingName: '' }; draw(); } catch { draw('<span class="mark-bad">Could not cancel. Check your internet connection.</span>'); }
  });
}
