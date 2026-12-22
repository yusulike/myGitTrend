import { Period } from '../types/trend';

export const SITE_ORIGIN = 'https://yusulike.github.io/myGitTrend';

export interface ParsedRoute {
  date: string;
  repoId: string | null;
  period: Period | null;
  language: string | null;
}

const ARCHIVE_PATH_RE = /\/archive\/(\d{4}-\d{2}-\d{2})\/?$/;
const REPO_PATH_RE = /\/repo\/([^/]+)\/([^/]+)\/?$/;

/**
 * Returns the app's root base path without a trailing slash.
 * Works on GitHub Pages (/myGitTrend), custom domains (''), and nested routes (/archive/..., /repo/...).
 */
export function getAppBasePath(): string {
  if (typeof window === 'undefined') return '';
  let pathname = window.location.pathname || '/';

  if (ARCHIVE_PATH_RE.test(pathname)) {
    pathname = pathname.replace(ARCHIVE_PATH_RE, '');
  } else if (REPO_PATH_RE.test(pathname)) {
    pathname = pathname.replace(REPO_PATH_RE, '');
  }

  // Strip index.html if present
  pathname = pathname.replace(/\/index\.html$/, '');
  // Remove trailing slash
  return pathname.replace(/\/$/, '');
}

/**
 * Returns the base URL prefix for fetching /data/* assets regardless of current nested route.
 */
export function getDataBaseUrl(): string {
  const appBase = getAppBasePath();
  if (appBase) return appBase;
  const envBase = (import.meta.env?.BASE_URL || './').replace(/\/$/, '');
  return envBase === '.' ? '' : envBase;
}

export function parseRouteFromLocation(): ParsedRoute {
  if (typeof window === 'undefined') {
    return { date: '', repoId: null, period: null, language: null };
  }

  const pathname = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);

  let date = '';
  let repoId: string | null = null;

  const archiveMatch = pathname.match(ARCHIVE_PATH_RE);
  if (archiveMatch) {
    date = archiveMatch[1];
  } else if (params.get('date') && /^\d{4}-\d{2}-\d{2}$/.test(params.get('date')!)) {
    date = params.get('date')!;
  }

  const repoMatch = pathname.match(REPO_PATH_RE);
  if (repoMatch) {
    repoId = `${decodeURIComponent(repoMatch[1])}/${decodeURIComponent(repoMatch[2])}`;
  } else if (params.get('repo')) {
    repoId = params.get('repo');
  }

  const rawPeriod = params.get('period');
  const period: Period | null =
    rawPeriod === 'daily' || rawPeriod === 'weekly' || rawPeriod === 'monthly'
      ? rawPeriod
      : null;

  const language = params.get('lang') || null;

  return { date, repoId, period, language };
}

export function buildRouteUrl(options: {
  date?: string;
  repoId?: string | null;
  period?: Period;
  language?: string;
}): string {
  const base = getAppBasePath();
  let path = `${base}/`;

  if (options.repoId) {
    const [owner, repo] = options.repoId.split('/');
    if (owner && repo) {
      path = `${base}/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/`;
    }
  } else if (options.date) {
    path = `${base}/archive/${options.date}/`;
  }

  const params = new URLSearchParams();
  if (!options.repoId && options.period && options.period !== 'daily') {
    params.set('period', options.period);
  }
  if (!options.repoId && options.language && options.language !== 'All') {
    params.set('lang', options.language);
  }

  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export function updateDocumentMeta(options: {
  title: string;
  description: string;
  canonicalPath?: string;
}): void {
  if (typeof document === 'undefined') return;

  document.title = options.title;

  const setMeta = (selector: string, content: string) => {
    const el = document.querySelector<HTMLMetaElement>(selector);
    if (el) el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', options.description);
  setMeta('meta[property="og:title"]', options.title);
  setMeta('meta[property="og:description"]', options.description);
  setMeta('meta[name="twitter:title"]', options.title);
  setMeta('meta[name="twitter:description"]', options.description);

  if (options.canonicalPath !== undefined) {
    const canonicalUrl = `${SITE_ORIGIN}${options.canonicalPath}`;
    setMeta('meta[property="og:url"]', canonicalUrl);
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (link) link.setAttribute('href', canonicalUrl);
  }
}
