import { liquid } from './lib/liquidNav';

export type Cleanup = (() => void) | void;
export type RouteHandler = (el: HTMLElement, params: Record<string, string>) => Cleanup | Promise<Cleanup>;

interface Route {
  re: RegExp;
  keys: string[];
  handler: RouteHandler;
  nav?: string;
}

const routes: Route[] = [];
let cleanup: Cleanup;
let notFound: RouteHandler = (el) => {
  el.innerHTML = '<h1>Page not found</h1><p><a href="/">Go home</a></p>';
};

export function route(path: string, handler: RouteHandler, nav?: string) {
  const keys: string[] = [];
  const re = new RegExp(
    '^' + path.replace(/\/:(\w+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$',
  );
  routes.push({ re, keys, handler, nav });
}

export function setNotFound(h: RouteHandler) {
  notFound = h;
}

export function navigate(path: string, replace = false) {
  if (replace) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  void render();
}

/** Guard that pages can set (e.g. during a mock) to confirm leaving. */
let leaveGuard: (() => boolean) | null = null;
export function setLeaveGuard(fn: (() => boolean) | null) {
  leaveGuard = fn;
}

export async function render(opts: { keepScroll?: boolean } = {}) {
  const app = document.getElementById('app')!;
  const keptY = window.scrollY;
  if (opts.keepScroll) app.style.minHeight = `${app.offsetHeight}px`; // no jump while it redraws
  if (typeof cleanup === 'function') cleanup();
  cleanup = undefined;
  leaveGuard = null;
  const path = location.pathname;
  window.dispatchEvent(new CustomEvent('route-changed', { detail: path }));
  let nav = '';
  // Each page gets a fresh container, so listeners a page adds never pile up across visits.
  app.innerHTML = '';
  const page = document.createElement('div');
  app.appendChild(page);
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) {
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      nav = r.nav ?? '';
      document.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === nav));
      liquid(document.querySelector('.mainnav'), 'main', 'a.active');
      cleanup = await r.handler(page, params);
      app.style.minHeight = '';
      // Jump to #section if the link asked for one, otherwise start at the top.
      const target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
      if (opts.keepScroll) window.scrollTo(0, keptY);
      else if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
      return;
    }
  }
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.remove('active'));
  liquid(document.querySelector('.mainnav'), 'main', 'a.active');
  cleanup = await notFound(page, {});
}

/**
 * Newer data arrived after a page was drawn from the device's copy: draw the page again, keeping the scroll
 * position, but only on pages that just show information, and never while the learner is typing or a dialog is open.
 */
const REFRESHABLE = [/^\/$/, /^\/learn(\/[^/]+)?\/?$/, /^\/assignments\/?$/, /^\/progress\/?$/, /^\/notifications\/?$/, /^\/study\//, /^\/lessons\/[^/]+\/?$/];
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
export function refreshIfIdle() {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    const busy = leaveGuard || document.querySelector('.modal-back') || document.activeElement?.matches('input, textarea, select, [contenteditable]');
    if (busy || !REFRESHABLE.some((re) => re.test(location.pathname))) return;
    void render({ keepScroll: true });
  }, 300);
}

export function startRouter() {
  document.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest('a');
    if (!a || a.target || a.hasAttribute('download') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    if (leaveGuard && !leaveGuard()) return;
    if (href !== location.pathname) navigate(href);
  });
  window.addEventListener('popstate', () => void render());
  void render();
}
