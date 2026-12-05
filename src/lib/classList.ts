/**
 * Reading learners' names from a class list (text taken from a PDF, or pasted).
 * Each line is cleaned: numbering, index numbers, dates, gender columns and headings are dropped, and
 * ALL-CAPS names are written normally ("OWUSU AMA SERWAA" -> "Owusu Ama Serwaa"). Pure, for the unit tests.
 */

const HEADINGS = /\b(name|names|surname|other ?names?|first ?name|gender|sex|class|form|school|list|register|index|no|s\/n|sn|serial|total|boys|girls|students?|learners?|pupils?|page|robotics|stem|shs|senior|high|technical|teacher|year|programme|program|house|date|signature|remarks?|attendance|science|arts|business|agric|general|department)\b/i;
const GENDER = /^(m|f|male|female|boy|girl)$/i;

/** "OWUSU" -> "Owusu", "ASANTE-MENSAH" -> "Asante-Mensah", "o'neil" -> "O'Neil"; mixed case is kept. */
export function tidyWord(w: string): string {
  if (w !== w.toUpperCase() && w !== w.toLowerCase()) return w;
  return w.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase());
}

/** One line of a class list -> a name, or null if the line is not a learner's name. */
export function nameFromLine(line: string): string | null {
  const raw = line.replace(/[|,;\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!raw || HEADINGS.test(raw)) return null;
  const words = raw.split(' ')
    .map((w) => w.replace(/^[.()[\]:#*-]+|[.()[\]:#*]+$/g, ''))
    .filter((w) => w && !/\d/.test(w) && !GENDER.test(w));
  if (!words.every((w) => /^[\p{L}][\p{L}'’-]*$/u.test(w))) return null;
  const real = words.filter((w) => w.replace(/[-'’]/g, '').length >= 2);
  if (real.length < 2 || real.length > 5 || real.length !== words.length) return null;
  return real.map(tidyWord).join(' ');
}

/** Every name in the text, in order, without repeats (ignoring case and spacing). */
export function namesFromText(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const n = nameFromLine(line);
    if (!n) continue;
    const key = n.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key); out.push(n);
  }
  return out;
}

/** "Owusu Ama Serwaa" -> "Ama Serwaa Owusu" (surname moved to the end). */
export const surnameLast = (name: string) => { const w = name.split(' '); return w.length > 1 ? [...w.slice(1), w[0]].join(' ') : name; };

/** Same person? Names compared without case, spacing or punctuation, in any word order. */
export function sameName(a: string, b: string): boolean {
  const key = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean).sort().join(' ');
  return key(a) === key(b);
}

/** A 6-digit PIN that is not easy to guess (no 111111, 123456, 654321...) and does not start with 0 (clearer on a slip). */
export function randomPin(rand: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32): string {
  for (;;) {
    const p = String(100_000 + Math.floor(rand() * 900_000));
    if (/^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p)) continue;
    return p;
  }
}
