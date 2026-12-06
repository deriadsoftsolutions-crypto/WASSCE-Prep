/**
 * "Liquid" tab indicator for the glass look: instead of a green block behind the open tab, a clear glass lens
 * sits under it. When the tab changes, the lens flows to the new tab like a drop of water: it stretches across
 * both tabs, thins as it moves, overshoots a little and settles. Used by the main menu and the teacher menu.
 * Only runs with <html data-look="glass">; people who ask for reduced motion get the lens without the flow.
 */
type Box = { x: number; y: number; w: number; h: number };

/** Where each menu's lens was last, so the teacher menu (drawn afresh for every section) can flow from it. */
const last = new Map<string, Box>();

const glassOn = () => document.documentElement.dataset.look === 'glass';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function boxOf(nav: HTMLElement, item: HTMLElement): Box {
  const n = nav.getBoundingClientRect(), r = item.getBoundingClientRect();
  return { x: r.left - n.left - nav.clientLeft + nav.scrollLeft, y: r.top - n.top - nav.clientTop + nav.scrollTop, w: r.width, h: r.height };
}
const frame = (b: Box) => ({ transform: `translate(${b.x}px, ${b.y}px)`, width: `${b.w}px`, height: `${b.h}px` });

/** Put the lens of `nav` under its active item (found with `activeSel`), flowing there from where it was. */
export function liquid(nav: HTMLElement | null, key: string, activeSel: string): void {
  if (!nav) return;
  let lens = nav.querySelector<HTMLElement>(':scope > .liquid-lens');
  if (!glassOn()) { lens?.remove(); return; }
  const item = nav.querySelector<HTMLElement>(activeSel);
  if (!item || item.offsetParent === null) { if (lens) lens.style.opacity = '0'; return; }
  if (!lens) {
    lens = document.createElement('span');
    lens.className = 'liquid-lens'; lens.setAttribute('aria-hidden', 'true');
    nav.prepend(lens);
  }
  const to = boxOf(nav, item);
  const from = last.get(key);
  last.set(key, to);
  Object.assign(lens.style, frame(to), { opacity: '1' });
  if (!from || calm() || (Math.abs(from.x - to.x) < 1 && Math.abs(from.y - to.y) < 1)) return;

  // Stretch over both tabs (thinner across the way it moves), overshoot a touch past the new tab, settle.
  const across = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
  const x1 = Math.min(from.x, to.x), x2 = Math.max(from.x + from.w, to.x + to.w);
  const y1 = Math.min(from.y, to.y), y2 = Math.max(from.y + from.h, to.y + to.h);
  const h = (from.h + to.h) / 2, w = (from.w + to.w) / 2;
  const stretch: Box = across
    ? { x: x1, w: x2 - x1, h: h * 0.82, y: (from.y + to.y) / 2 + h * 0.09 }
    : { y: y1, h: y2 - y1, w: w * 0.92, x: (from.x + to.x) / 2 + w * 0.04 };
  const dir = across ? Math.sign(to.x - from.x) : Math.sign(to.y - from.y);
  const over: Box = across
    ? { ...to, x: to.x + dir * to.w * 0.04, w: to.w * 1.04, y: to.y + to.h * 0.03, h: to.h * 0.94 }
    : { ...to, y: to.y + dir * to.h * 0.08, x: to.x + to.w * 0.02, w: to.w * 0.96 };
  lens.animate(
    [{ ...frame(from), offset: 0 }, { ...frame(stretch), offset: 0.42 }, { ...frame(over), offset: 0.78 }, { ...frame(to), offset: 1 }],
    { duration: 560, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)' },
  );
}

/**
 * Keep the lens under the active item when the menu or any item in it changes size: rotating a phone, links
 * appearing, or a count such as "1 open" filling in after the menu is drawn (which pushes the later items along).
 */
export function followResizes(nav: HTMLElement | null, key: string, activeSel: string): void {
  if (!nav || typeof ResizeObserver === 'undefined') return;
  let first = true; // the observer also calls back once at the start: that one must not stop the flow
  let queued = false;
  const settle = () => {
    queued = false;
    if (!nav.isConnected) { ro.disconnect(); return; }
    const flowing = nav.querySelector<HTMLElement>(':scope > .liquid-lens')?.getAnimations() ?? [];
    if (flowing.length) { void Promise.all(flowing.map((a) => a.finished.catch(() => null))).then(settle); return; }
    last.delete(key); liquid(nav, key, activeSel);
  };
  const ro = new ResizeObserver(() => {
    if (first) { first = false; return; }
    if (!queued) { queued = true; requestAnimationFrame(settle); }
  });
  ro.observe(nav);
  for (const child of Array.from(nav.children)) if (!child.classList.contains('liquid-lens')) ro.observe(child);
}
