/**
 * Quick comments for marking: one tap adds a sentence to the comment box.
 * A fixed bank, plus the teacher's own recent comments (kept on this device).
 */
import { esc } from './dom';

const BANK = [
  'Well done!', 'Excellent work.', 'Good effort.', 'Clear and well organised.',
  'Explain your reasoning in more detail.', 'Answer every part of the question.', 'Use the correct technical words.',
  'Show your working.', 'Label every value you print.', 'Test your program with more inputs.', 'Check your spelling and punctuation.',
  'Hand in on time next time.', 'See me about this.',
];
const KEY = 'wassce.marking.recentComments';

function recent(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}

/** Remember a comment the teacher typed (the newest first, at most 8, no repeats or bank sentences). */
export function rememberComment(text: string) {
  const t = text.trim();
  if (!t || t.length > 160 || BANK.includes(t)) return;
  const list = [t, ...recent().filter((x) => x !== t)].slice(0, 8);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

/** Chips under a comment box. `rubric` adds a "Comment from the rubric" button. */
export function quickCommentsHTML(rubric = false): string {
  const chip = (t: string, cls = '') => `<button type="button" class="chip ${cls}" data-qc="${esc(t)}" title="${esc(t)}">${esc(t.length > 48 ? `${t.slice(0, 46)}...` : t)}</button>`;
  const mine = recent();
  return `<div class="qc" aria-label="Quick comments">
    ${rubric ? '<button type="button" class="chip chip-accent" data-qcrubric>Comment from the rubric</button>' : ''}
    ${mine.map((t) => chip(t, 'chip-mine')).join('')}${BANK.map((t) => chip(t)).join('')}</div>`;
}

/** Add a quick comment to the comment box in the same card. Returns true when the click was a chip. */
export function handleQuickComment(target: HTMLElement): boolean {
  const b = target.closest<HTMLElement>('[data-qc]');
  if (!b) return false;
  const box = b.closest('[data-learner], [data-markcard]')?.querySelector<HTMLTextAreaElement>('[data-comment]');
  if (box) {
    const add = b.dataset.qc!;
    box.value = box.value.trim() ? `${box.value.trim()} ${add}` : add;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.focus();
  }
  return true;
}
