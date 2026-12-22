import fs from 'node:fs';
import path from 'node:path';
import type { TrendItem, TrendSnapshot } from '../src/types/trend';

const SITE_URL = (process.env.SITE_URL || 'https://yusulike.github.io/myGitTrend').replace(/\/$/, '');
const DIST_DIR = path.resolve(process.cwd(), 'dist');
const DATA_DIR = path.resolve(process.cwd(), 'public/data');
const PUBLIC_SITEMAP_PATH = path.resolve(process.cwd(), 'public/sitemap.xml');
const DIST_SITEMAP_PATH = path.resolve(DIST_DIR, 'sitemap.xml');

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function readJson<T>(filePath: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return null;
  }
}

function adjustRelativeAssets(html: string, depth: number): string {
  if (depth === 0) return html;
  const prefix = '../'.repeat(depth);
  return html
    .replace(/(href|src)="\.\/([^"]+)"/g, `$1="${prefix}$2"`);
}

function replaceMetaAndRoot(
  templateHtml: string,
  options: {
    title: string;
    description: string;
    canonicalUrl: string;
    jsonLd?: unknown;
    rootHtml: string;
    depth: number;
  }
): string {
  let html = adjustRelativeAssets(templateHtml, options.depth);
  const safeTitle = escapeHtml(options.title);
  const safeDesc = escapeHtml(options.description);
  const safeCanonical = escapeHtml(options.canonicalUrl);

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${safeCanonical}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );

  if (options.jsonLd) {
    const ldScript = `\n    <script type="application/ld+json">${escapeJsonLd(options.jsonLd)}</script>\n  </head>`;
    html = html.replace(/<\/head>/, ldScript);
  }

  html = html.replace(
    /<div id="root"><\/div>/,
    `<div id="root">${options.rootHtml}</div>`
  );

  return html;
}

function renderRepoListHtml(items: TrendItem[], date: string, prefixToRoot: string, archiveDates?: string[]): string {
  const dailyItems = items.filter((i) => i.since === 'daily');
  const displayItems = (dailyItems.length > 0 ? dailyItems : items).slice(0, 30);

  const listItemsHtml = displayItems
    .map((item) => {
      const [owner, repo] = item.id.split('/');
      const repoHref =
        owner && repo
          ? `${prefixToRoot}repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/`
          : item.url;
      return `
        <article>
          <h3><a href="${escapeHtml(repoHref)}">${escapeHtml(item.id)}</a></h3>
          <p>${escapeHtml(item.summaryKo || item.description)}</p>
          <p>${escapeHtml(item.language)} · ★ ${item.stars.toLocaleString()} (+${item.starsPeriod.toLocaleString()})</p>
        </article>`;
    })
    .join('\n');

  const archiveNavHtml =
    archiveDates && archiveDates.length > 0
      ? `<nav aria-label="날짜별 아카이브">
          <h2>날짜별 GitHub 트렌드 아카이브</h2>
          <ul>
            ${archiveDates
              .slice(0, 30)
              .map((d) => `<li><a href="${prefixToRoot}archive/${d}/">${d} GitHub 트렌드</a></li>`)
              .join('')}
          </ul>
        </nav>`
      : '';

  return `
    <main>
      <header>
        <h1>myGitTrend - ${escapeHtml(date)} GitHub 트렌드 AI 한국어 요약</h1>
        <p>GitHub의 급상승 오픈소스 프로젝트를 AI(Gemini)가 한국어로 요약해 제공합니다.</p>
      </header>
      <section>
        <h2>급상승 오픈소스 프로젝트</h2>
        ${listItemsHtml}
      </section>
      ${archiveNavHtml}
    </main>`;
}

function renderRepoDetailHtml(item: TrendItem, date: string): string {
  const report = item.report;
  const featuresHtml =
    item.keyFeaturesKo?.length
      ? `<h3>핵심 기능</h3><ul>${item.keyFeaturesKo.map((f: string) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
      : '';
  const reportHtml = report
    ? `
      <section>
        <h2>AI 1-Page 기술 리포트</h2>
        ${report.overview ? `<p>${escapeHtml(report.overview)}</p>` : ''}
        ${report.background ? `<p>${escapeHtml(report.background)}</p>` : ''}
        ${
          report.architecture?.length
            ? `<h3>아키텍처</h3><ul>${report.architecture.map((a: string) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>`
            : ''
        }
        ${
          report.useCases?.length
            ? `<h3>활용 사례</h3><ul>${report.useCases.map((u: string) => `<li>${escapeHtml(u)}</li>`).join('')}</ul>`
            : ''
        }
      </section>`
    : '';

  return `
    <main>
      <nav><a href="../../../">← myGitTrend 홈으로 돌아가기</a></nav>
      <article>
        <h1>${escapeHtml(item.id)} 한국어 요약 &amp; AI 기술 분석</h1>
        <p>${escapeHtml(item.summaryKo || item.description)}</p>
        <p>언어: ${escapeHtml(item.language)} · Stars: ${item.stars.toLocaleString()} · 수집일: <time datetime="${escapeHtml(date)}">${escapeHtml(date)}</time></p>
        <p><a href="${escapeHtml(item.url)}" rel="noopener noreferrer">GitHub 저장소 바로가기</a></p>
        ${featuresHtml}
        ${reportHtml}
      </article>
    </main>`;
}

function buildItemListJsonLd(items: TrendItem[], pageUrl: string, name: string) {
  const top = items.slice(0, 20);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url: pageUrl,
    numberOfItems: top.length,
    itemListElement: top.map((item, idx) => {
      const [owner, repo] = item.id.split('/');
      const itemUrl =
        owner && repo
          ? `${SITE_URL}/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/`
          : item.url;
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.id,
        url: itemUrl,
      };
    }),
  };
}

function buildRepoJsonLd(item: TrendItem, canonicalUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: item.id,
    description: item.summaryKo || item.description,
    codeRepository: item.url,
    programmingLanguage: item.language,
    url: canonicalUrl,
    inLanguage: 'ko-KR',
  };
}

interface SitemapEntry {
  loc: string;
  lastmod: string;
  changefreq: 'daily' | 'weekly';
  priority: string;
}

function writeSitemap(entries: SitemapEntry[]): void {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${escapeHtml(e.loc)}</loc>
    <lastmod>${escapeHtml(e.lastmod)}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  fs.mkdirSync(path.dirname(PUBLIC_SITEMAP_PATH), { recursive: true });
  fs.writeFileSync(PUBLIC_SITEMAP_PATH, xml, 'utf-8');
  if (fs.existsSync(DIST_DIR)) {
    fs.writeFileSync(DIST_SITEMAP_PATH, xml, 'utf-8');
  }
}

function prerender(): void {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    throw new Error(`dist/index.html not found at ${templatePath}. Run vite build first.`);
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf-8');
  const latest = readJson<TrendSnapshot>(path.join(DATA_DIR, 'latest.json'));
  const archiveDates = readJson<string[]>(path.join(DATA_DIR, 'archive-index.json')) || [];
  const latestDate = latest?.date || archiveDates[0] || new Date().toISOString().slice(0, 10);

  const sitemapEntries: SitemapEntry[] = [
    {
      loc: `${SITE_URL}/`,
      lastmod: latestDate,
      changefreq: 'daily',
      priority: '1.0',
    },
  ];

  // 1. Prerender Home (dist/index.html)
  if (latest) {
    const homeHtml = replaceMetaAndRoot(templateHtml, {
      title: 'mgt (myGitTrend) - AI 기반 GitHub 트렌드 한국어 요약',
      description:
        'GitHub의 일간/주간/월간 급상승 오픈소스 트렌드 프로젝트를 AI(Gemini)가 한국어로 명쾌하게 요약해주는 큐레이션 대시보드',
      canonicalUrl: `${SITE_URL}/`,
      jsonLd: buildItemListJsonLd(latest.items, `${SITE_URL}/`, `${latest.date} GitHub 트렌드`),
      rootHtml: renderRepoListHtml(latest.items, latest.date, './', archiveDates),
      depth: 0,
    });
    fs.writeFileSync(templatePath, homeHtml, 'utf-8');
  }

  // 2. Prerender Archive pages (dist/archive/{date}/index.html)
  let archiveCount = 0;
  for (const date of archiveDates) {
    const snapshot = readJson<TrendSnapshot>(path.join(DATA_DIR, 'archives', `${date}.json`));
    if (!snapshot) continue;

    const canonicalUrl = `${SITE_URL}/archive/${date}/`;
    const archiveHtml = replaceMetaAndRoot(templateHtml, {
      title: `${date} GitHub 트렌드 AI 한국어 요약 | myGitTrend`,
      description: `${date} 기준 GitHub 급상승 오픈소스 프로젝트 ${snapshot.items.length}개를 AI(Gemini)가 한국어로 요약한 아카이브입니다.`,
      canonicalUrl,
      jsonLd: buildItemListJsonLd(snapshot.items, canonicalUrl, `${date} GitHub 트렌드`),
      rootHtml: renderRepoListHtml(snapshot.items, date, '../../'),
      depth: 2,
    });

    const outDir = path.join(DIST_DIR, 'archive', date);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), archiveHtml, 'utf-8');
    archiveCount++;

    sitemapEntries.push({
      loc: canonicalUrl,
      lastmod: date,
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  // 3. Prerender Repo Tech Report pages (dist/repo/{owner}/{repo}/index.html) from latest snapshot
  const repoMap = new Map<string, { item: TrendItem; date: string }>();
  if (latest) {
    for (const item of latest.items) {
      if (!repoMap.has(item.id)) {
        repoMap.set(item.id, { item, date: latest.date });
      }
    }
  }

  let repoCount = 0;
  for (const { item, date } of repoMap.values()) {
    const [owner, repo] = item.id.split('/');
    if (!owner || !repo) continue;

    const canonicalUrl = `${SITE_URL}/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/`;
    const repoHtml = replaceMetaAndRoot(templateHtml, {
      title: `${item.id} 한국어 요약 & AI 기술 분석 | myGitTrend`,
      description: item.summaryKo || item.description,
      canonicalUrl,
      jsonLd: buildRepoJsonLd(item, canonicalUrl),
      rootHtml: renderRepoDetailHtml(item, date),
      depth: 3,
    });

    const outDir = path.join(DIST_DIR, 'repo', owner, repo);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), repoHtml, 'utf-8');
    repoCount++;

    sitemapEntries.push({
      loc: canonicalUrl,
      lastmod: date,
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  // 4. Write comprehensive sitemap.xml
  writeSitemap(sitemapEntries);

  console.log(
    `[Prerender] Completed: 1 home, ${archiveCount} archive pages, ${repoCount} repo pages, ${sitemapEntries.length} sitemap URLs.`
  );
}

prerender();
