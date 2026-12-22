import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = process.env.SITE_URL || 'https://yusulike.github.io/myGitTrend/';
const ARCHIVE_INDEX_PATH = path.resolve(process.cwd(), 'public/data/archive-index.json');
const SITEMAP_OUTPUT_PATH = path.resolve(process.cwd(), 'public/sitemap.xml');

function getLatestDate(): string {
  try {
    const raw = fs.readFileSync(ARCHIVE_INDEX_PATH, 'utf-8');
    const dates: unknown = JSON.parse(raw);
    if (Array.isArray(dates) && dates.length > 0 && typeof dates[0] === 'string') {
      return dates[0];
    }
  } catch {
    // Fallback to today's UTC date if archive-index.json is missing or invalid
  }
  return new Date().toISOString().slice(0, 10);
}

function generateSitemap(): void {
  const baseUrl = SITE_URL.endsWith('/') ? SITE_URL : `${SITE_URL}/`;
  const lastmod = getLatestDate();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

  fs.mkdirSync(path.dirname(SITEMAP_OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(SITEMAP_OUTPUT_PATH, xml, 'utf-8');
  console.log(`Generated sitemap.xml (lastmod: ${lastmod}) -> ${SITEMAP_OUTPUT_PATH}`);
}

generateSitemap();
