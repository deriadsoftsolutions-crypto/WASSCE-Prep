/**
 * Marking rubrics read from an assignment's instructions, for tap-to-score marking.
 * Any line that ends in "(n)" or "(n marks)" is a marking line, for example
 *   "- Three or more realistic positive impacts (3)"   or   "2. List THREE positive impacts... (3)".
 * Heading lines such as "Marking (20 marks)" or "Total: 20 marks" are ignored.
 * The rubric is used only when its lines add up to the assignment's total marks.
 */
export interface Criterion { text: string; max: number }

const LINE = /^\s*(?:[-*•]\s*|\d+[.)]\s*|[a-z][.)]\s+)?(.+?)\s*\((\d+(?:\.\d+)?)(?:\s*marks?)?\)\s*[.:]?\s*$/i;

export function parseRubric(instructions: string, maxMarks: number): Criterion[] | null {
  const out: Criterion[] = [];
  for (const raw of (instructions ?? '').split('\n')) {
    const m = LINE.exec(raw);
    if (!m) continue;
    const text = m[1].trim();
    if (/^(marking|total|marks)\b/i.test(text)) continue;
    out.push({ text, max: Number(m[2]) });
  }
  const sum = out.reduce((s, c) => s + c.max, 0);
  return out.length >= 2 && Math.abs(sum - maxMarks) < 1e-9 ? out : null;
}

/** A short name for a criterion, for comments: the first part, up to about 70 characters. */
export function shortCriterion(text: string): string {
  let t = text.replace(/\s*\(.*$/, '').replace(/[:.]\s.*$/, '').trim();
  if (t.length > 70) t = `${t.slice(0, 70).replace(/\s+\S*$/, '')}...`;
  return t.charAt(0).toLowerCase() + t.slice(1);
}

/** A comment written from the rubric scores: what went well, and what to work on. */
export function rubricComment(criteria: Criterion[], scores: (number | null)[]): string {
  const rows = criteria.map((c, i) => ({ c, s: scores[i] ?? 0, lost: c.max - (scores[i] ?? 0) }));
  const strong = rows.filter((r) => r.s >= r.c.max).sort((x, y) => y.c.max - x.c.max).slice(0, 2);
  const weak = rows.filter((r) => r.s <= r.c.max / 2).sort((x, y) => y.lost - x.lost).slice(0, 2);
  const total = rows.reduce((s, r) => s + r.s, 0), max = rows.reduce((s, r) => s + r.c.max, 0);
  const parts: string[] = [];
  if (!weak.length && total >= max) parts.push('Excellent work: full marks on every part.');
  else if (strong.length) parts.push(`Well done on ${strong.map((r) => shortCriterion(r.c.text)).join(', and on ')}.`);
  if (weak.length) parts.push(`To improve: ${weak.map((r) => shortCriterion(r.c.text)).join('; ')}.`);
  else if (total < max) parts.push('Check the marking points to see where the last marks were lost.');
  return parts.join(' ');
}
