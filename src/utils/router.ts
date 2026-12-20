/**
 * Routing helpers supporting both standard root hosting (localhost, Cloud Run, custom domains)
 * and static subpath hosting (GitHub Pages: https://<user>.github.io/<repo>/).
 */

export const KNOWN_APP_ROUTE_PREFIXES = [
  '/home',
  '/features',
  '/models',
  '/pricing',
  '/developers',
  '/api-docs',
  '/download',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/auth',
  '/app',
  '/admin',
];

export function normalizeRoutePath(rawPath: string | null | undefined): string {
  if (!rawPath) return '/';
  let cleaned = rawPath.trim();
  if (!cleaned) return '/';

  // Strip leading hash if passed directly
  if (cleaned.startsWith('#')) {
    cleaned = cleaned.slice(1);
  }
  // Strip query string / fragment when matching route paths
  const qIndex = cleaned.indexOf('?');
  if (qIndex !== -1) cleaned = cleaned.slice(0, qIndex);
  const hIndex = cleaned.indexOf('#');
  if (hIndex !== -1) cleaned = cleaned.slice(0, hIndex);

  if (!cleaned.startsWith('/')) {
    cleaned = `/${cleaned}`;
  }
  if (cleaned.length > 1 && cleaned.endsWith('/')) {
    cleaned = cleaned.replace(/\/+$/, '');
  }
  return cleaned || '/';
}

export function isKnownAppRoute(path: string): boolean {
  const normalized = normalizeRoutePath(path);
  if (normalized === '/') return true;
  return KNOWN_APP_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

/**
 * Detect whether the app is running under GitHub Pages or a non-root subpath,
 * where `window.history.pushState(..., '/features')` would break relative `./assets/` URLs
 * and cause 404s on refresh.
 */
export function shouldUseHashRouting(loc: {
  hostname?: string;
  pathname?: string;
  protocol?: string;
}): boolean {
  const hostname = (loc.hostname || '').toLowerCase();
  const pathname = loc.pathname || '/';
  const protocol = loc.protocol || 'https:';

  if (protocol === 'file:') return true;
  if (hostname.endsWith('.github.io')) return true;

  // If served from a non-root subpath like /my-repo/ or /my-repo/index.html
  const normalized = normalizeRoutePath(pathname);
  if (normalized !== '/' && normalized !== '/index.html' && !isKnownAppRoute(normalized)) {
    return true;
  }

  return false;
}

/**
 * Resolve the active KLYRO route from `pathname` and `hash`.
 */
export function resolveAppRoute(loc: {
  hostname?: string;
  pathname?: string;
  hash?: string;
  protocol?: string;
}): string {
  const hash = loc.hash || '';
  if (hash.startsWith('#/')) {
    return normalizeRoutePath(hash.slice(1));
  }
  if (hash === '#' || hash === '#/') {
    return '/';
  }

  const pathname = normalizeRoutePath(loc.pathname || '/');
  if (pathname === '/index.html') return '/';

  if (shouldUseHashRouting(loc)) {
    // On subpath deployments like /repo-name/ or /repo-name/models, check if the tail is a known route
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length <= 1) {
      return isKnownAppRoute(pathname) && !(loc.hostname || '').toLowerCase().endsWith('.github.io')
        ? pathname
        : '/';
    }
    const tail = `/${segments.slice(1).join('/')}`;
    return isKnownAppRoute(tail) ? tail : '/';
  }

  return pathname;
}

/**
 * Navigate cleanly using hash URLs on GitHub Pages / subpath hosting,
 * and History pushState on standard root domains.
 */
export function navigateToAppRoute(path: string): string {
  const target = normalizeRoutePath(path);
  if (typeof window === 'undefined') return target;

  if (shouldUseHashRouting(window.location)) {
    const nextHash = `#${target}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    return target;
  }

  if (window.location.pathname !== target) {
    window.history.pushState({}, '', target);
  }
  return target;
}
