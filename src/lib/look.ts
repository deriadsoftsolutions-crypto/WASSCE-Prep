/**
 * The site's look, chosen per device in My profile: "circuit" (glass over a picture of robotics parts, the default), "code" (glass over a white page with faint code),
 * "glass" (glass over the green and gold glow) or "normal" (plain solid panels, lightest for old phones).
 * index.html applies the saved choice before the page draws; this changes it while the page is open.
 */
import { liquid } from './liquidNav';

export type Look = 'code' | 'circuit' | 'glass' | 'normal';
const KEY = 'wassce.look3';
const LOOKS: [Look, string, string][] = [
  ['circuit', 'Circuit', 'Glass panels over a light blue picture of an Arduino board, sensor, servo, LEDs and circuit lines.'],
  ['code', 'Code', 'Glass panels over a white page with faint Python code and a green and gold glow.'],
  ['glass', 'Glass', 'Glass panels over a soft green and gold glow, without the code.'],
  ['normal', 'Plain', 'Solid panels, no see-through effects. Best for older or slower phones.'],
];

export function currentLook(): Look {
  let v: string | null = null;
  try { v = localStorage.getItem(KEY); } catch { /* ignore */ }
  return v === 'glass' || v === 'normal' || v === 'code' ? v : 'circuit';
}

export function setLook(look: Look): void {
  try { localStorage.setItem(KEY, look); } catch { /* ignore */ }
  const root = document.documentElement;
  if (look === 'normal') delete root.dataset.look; else root.dataset.look = 'glass';
  if (look === 'code' || look === 'circuit') root.dataset.bg = look; else delete root.dataset.bg;
  liquid(document.querySelector('.mainnav'), 'main', 'a.active');
  liquid(document.querySelector('.t-menu'), 'teacher', ':scope > [aria-current="page"]');
}

/** The "Look of the site" card for My profile. */
export function lookCardHTML(): string {
  const now = currentLook();
  return `<section class="card" data-lookcard>
      <h2>Look of the site</h2>
      <p class="muted" style="margin-top:-4px">Only changes this phone or computer.</p>
      <div class="look-choices">${LOOKS.map(([id, name, about]) => `
        <label class="look-choice"><input type="radio" name="look" value="${id}" ${id === now ? 'checked' : ''} />
          <span class="look-swatch look-${id}" aria-hidden="true"></span>
          <span><b>${name}</b>${id === 'circuit' ? ' <span class="pill">Default</span>' : ''}<br><span class="small muted">${about}</span></span>
        </label>`).join('')}
      </div>
    </section>`;
}

export function mountLookCard(root: HTMLElement): void {
  root.querySelector('[data-lookcard]')?.addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).value as Look;
    if (v) setLook(v);
  });
}
