/**
 * Tap-to-score buttons (0, 1, 2 ... max) for marking. Up to 10 marks show as buttons;
 * more than that, or a half mark already given, shows a number box instead.
 */
export function scoreRowHTML(id: string, max: number, value: number | null | undefined, label = ''): string {
  const v = value ?? null;
  const asButtons = max <= 10 && Number.isInteger(max) && (v === null || Number.isInteger(v));
  const inner = asButtons
    ? Array.from({ length: max + 1 }, (_, n) => `<button type="button" class="score-btn" data-score="${n}" aria-pressed="${v === n}" aria-label="${n} mark${n === 1 ? '' : 's'}">${n}</button>`).join('')
    : `<input type="number" class="score-input" data-scoreinput min="0" max="${max}" step="0.5" value="${v ?? ''}" aria-label="Mark out of ${max}" /> <span class="muted small">/ ${max}</span>`;
  return `<div class="score-btns" role="group" aria-label="${label || 'Mark'}" data-scorerow="${id}" data-max="${max}" data-val="${v ?? ''}">${inner}</div>`;
}

/** Handle a tap on a score button. Returns the row that changed, or null if the click was something else. */
export function handleScoreClick(target: HTMLElement): HTMLElement | null {
  const b = target.closest<HTMLElement>('[data-score]');
  const row = b?.closest<HTMLElement>('[data-scorerow]');
  if (!b || !row) return null;
  row.dataset.val = b.dataset.score!;
  row.querySelectorAll('[data-score]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  return row;
}

/** Keep data-val in step when the number box is used. Returns the row, or null. */
export function handleScoreInput(target: HTMLElement): HTMLElement | null {
  const inp = target.closest<HTMLInputElement>('[data-scoreinput]');
  const row = inp?.closest<HTMLElement>('[data-scorerow]');
  if (!inp || !row) return null;
  row.dataset.val = inp.value;
  return row;
}

/** The score in a row, or null when nothing (or something out of range) is chosen. */
export function readScore(row: HTMLElement): number | null {
  if (row.dataset.val === '' || row.dataset.val === undefined) return null;
  const v = Number(row.dataset.val);
  return v >= 0 && v <= Number(row.dataset.max) ? v : null;
}
