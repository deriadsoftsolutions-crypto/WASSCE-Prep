/**
 * Teacher page, Notices: short messages to learners, for all classes, a STEM year or chosen classes.
 * Learners see them under the bell (Notifications). They travel in the catalog: no extra reads.
 */
import { esc, fmtDate } from '../lib/dom';
import { confirmDialog, toast } from '../lib/ui';
import { icon } from '../lib/icons';
import { audienceLabel, type ClassInfo } from '../lib/audience';
import { listClasses } from '../firebase/classes';
import { deleteNotice, listNotices, saveNotice, type Notice } from '../firebase/notices';
import { audiencePickerHTML, readAudience, wireAudiencePicker } from './audiencePicker';

export async function mountTeacherNotices(host: HTMLElement) {
  host.innerHTML = '<p class="muted">Loading notices...</p>';
  let notices: Notice[] = [];
  let classes: ClassInfo[] = [];
  const load = async () => { [notices, classes] = await Promise.all([listNotices(), listClasses().catch(() => [])]); };
  try { await load(); } catch { host.innerHTML = '<p class="mark-bad">Could not load notices. Check your internet connection.</p>'; return; }

  const render = () => {
    host.innerHTML = `
      <div class="page-head"><h2 style="margin:0">Notices</h2><span class="muted">${notices.length} sent</span></div>
      <p class="muted" style="margin-top:-6px">A notice appears under the bell for the learners you choose, within seconds. Use it for reminders, changes to the timetable, or things to bring to class.</p>
      <div data-pushinfo></div>
      <form class="card stack" data-notice novalidate>
        <h3 style="margin:0">New notice</h3>
        <label class="field"><span>Title</span><input name="title" maxlength="90" required placeholder="e.g. Bring your robot kits on Thursday" /></label>
        <label class="field"><span>Message</span><textarea name="body" rows="3" maxlength="600" placeholder="A few sentences. Links are clickable."></textarea></label>
        <label class="field"><span>Link (optional): a page or file on this site, or a web address</span><input name="link" maxlength="300" placeholder="e.g. /teaching/society-1/edubot-scenario.pdf" /></label>
        ${audiencePickerHTML([], classes)}
        <div data-err></div>
        <div class="row"><button class="btn btn-primary" type="submit">${icon('megaphone', 18)} Send notice</button></div>
      </form>
      ${notices.length ? `<h3>Sent</h3><div class="due-list">${notices.map((n) => `<div class="due-row" data-nid="${esc(n.id)}">
          ${icon('megaphone', 22)}
          <span class="due-main"><b>${esc(n.title)}</b><br><span class="due-sub">${esc(n.body.slice(0, 140))}${n.body.length > 140 ? '...' : ''}</span>
            <br><span class="due-sub">For ${esc(audienceLabel(n.classIds, classes))} · ${esc(fmtDate(n.createdAt))}</span></span>
          <button class="btn btn-sm btn-danger" type="button" data-del>Delete</button></div>`).join('')}</div>
        <p class="muted small">Learners see notices from the last 30 days.</p>` : ''}`;
    wireAudiencePicker(host, classes);
    void import('../firebase/push').then(async (p) => {
      const box = host.querySelector('[data-pushinfo]') as HTMLElement | null;
      if (!box) return;
      box.innerHTML = (await p.pushAvailable())
        ? `<p class="small" style="margin:-4px 0 12px">${icon('bell', 16)} Learners who turned on <b>phone alerts</b> also get it on their phone, even when the site is closed.</p>`
        : `<p class="small muted" style="margin:-4px 0 12px">${icon('bell', 16)} Phone alerts are not set up yet: learners see notices under the bell while the site is open. To send them to phones too, set up the free D1 database (see the README, "Phone alerts").</p>`;
    });
  };
  render();

  host.onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target as HTMLFormElement;
    const fd = new FormData(f);
    const title = String(fd.get('title') ?? '').trim();
    const body = String(fd.get('body') ?? '').trim();
    const link = String(fd.get('link') ?? '').trim();
    const err = (m: string) => { (f.querySelector('[data-err]') as HTMLElement).innerHTML = `<p class="mark-bad" style="margin:0">${esc(m)}</p>`; };
    if (!title) return err('Give the notice a title.');
    if (link && !/^(https?:\/\/|\/)/.test(link)) return err('The link must start with https:// or / (a page or file on this site).');
    const btn = f.querySelector('button[type=submit]') as HTMLButtonElement;
    btn.disabled = true;
    try {
      await saveNotice({ title, body, link, classIds: readAudience(f, classes) });
      toast('Notice sent.');
      await load(); render();
    } catch (ex) { console.error(ex); btn.disabled = false; err('Could not send. Check your internet connection and that the latest rules are published.'); }
  };
  host.onclick = async (e) => {
    const t = e.target as HTMLElement;
    const row = t.closest<HTMLElement>('[data-nid]');
    if (!row || !t.closest('[data-del]')) return;
    const n = notices.find((x) => x.id === row.dataset.nid)!;
    if (!(await confirmDialog(`Delete the notice "${n.title}"? Learners will no longer see it.`, 'Delete', true))) return;
    await deleteNotice(n.id); await load(); render();
  };
}
