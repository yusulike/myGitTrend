import * as cheerio from 'cheerio';
import * as fs from 'fs';
import * as path from 'path';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { TrendItem, TrendSnapshot, Period, GlobalSearchIndexItem, TechReport } from '../src/types/trend';
import { generateMockSnapshot } from './mockData';

// Auto-load .env if present in root
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  envContent.split('\n').forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = (match[2] || '').trim().replace(/^['"](.*)['"]$/, '$1');
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
}

export interface RawRepoItem {
  owner: string;
  repo: string;
  url: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  starsPeriod: number;
  since: Period;
}

export function parseTrendingHtml(html: string, since: Period): RawRepoItem[] {
  const $ = cheerio.load(html);
  const items: RawRepoItem[] = [];

  $('article.Box-row').each((_, element) => {
    const $el = $(element);
    const titleLink = $el.find('h2 a');
    const href = titleLink.attr('href') || '';
    const cleanPath = href.replace(/^\//, '').trim();
    const parts = cleanPath.split('/');
    if (parts.length < 2) return;

    const owner = parts[0];
    const repo = parts[1];
    const url = `https://github.com/${owner}/${repo}`;
    const description = $el.find('p').text().trim() || 'No description provided.';
    const language = $el.find('[itemprop="programmingLanguage"]').text().trim() || 'Markdown / Other';

    // Parse stars and forks
    const links = $el.find('div.f6 a');
    let stars = 0;
    let forks = 0;

    links.each((_, link) => {
      const $link = $(link);
      const text = $link.text().replace(/,/g, '').trim();
      const num = parseInt(text, 10);
      if (!isNaN(num)) {
        if ($link.attr('href')?.includes('/stargazers')) {
          stars = num;
        } else if ($link.attr('href')?.includes('/forks')) {
          forks = num;
        }
      }
    });

    // Parse stars in period (e.g. "234 stars today" or "1,200 stars this week")
    const periodText = $el.find('span.float-sm-right, span.d-inline-block.float-sm-right').text().trim();
    const match = periodText.replace(/,/g, '').match(/(\d+)\s+stars/);
    const starsPeriod = match ? parseInt(match[1], 10) : 0;

    items.push({
      owner,
      repo,
      url,
      description,
      language,
      stars,
      forks,
      starsPeriod,
      since,
    });
  });

  return items;
}

export async function fetchReadmeSnippet(owner: string, repo: string): Promise<string> {
  const branches = ['HEAD', 'main', 'master'];
  for (const branch of branches) {
    try {
      const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/README.md`;
      const response = await fetch(url, {
        headers: { 'User-Agent': 'myGitTrend-Collector' },
        signal: AbortSignal.timeout(4000),
      });
      if (response.ok) {
        const text = await response.text();
        return text.slice(0, 5000).trim();
      }
    } catch {
      // Continue to next branch fallback
    }
  }
  return '';
}

export function generateFallbackReport(raw: RawRepoItem): TechReport {
  const lang = raw.language || 'Software';
  return {
    overview: `${raw.repo}는 ${lang} 기반으로 개발된 오픈소스 프로젝트로, ${raw.description}`,
    background: `기존 ${lang} 생태계에서의 복잡성과 개발 생산성 문제를 해결하고 성능 및 개발자 경험을 극대화하기 위해 개발되었습니다.`,
    architecture: [
      `${lang} 기반의 최적화된 내부 구조 설계`,
      `모듈식 아키텍처를 통한 유연한 확장성 제공`,
      `불필요한 외부 의존성을 최소화하여 런타임 오버헤드 감소`,
    ],
    useCases: [
      `${lang} 기반 실무 애플리케이션 개발 팀`,
      `고성능과 빠른 개발 속도가 요구되는 최신 프로젝트`,
    ],
    quickStart: {
      installCommand: `git clone ${raw.url}.git`,
      codeSnippet: `cd ${raw.repo}\n# 프로젝트 README를 참조하여 시작하세요.`,
      language: 'bash',
    },
    prosCons: {
      strengths: [
        `최근 +${raw.starsPeriod.toLocaleString()} 스타를 획득한 급상승 커뮤니티 활성도`,
        `실무에 즉시 참고할 수 있는 현대적인 코드베이스`,
      ],
      considerations: [
        `도입 전 라이선스 및 최신 릴리스 안정성을 검토하는 것을 권장합니다.`,
      ],
    },
  };
}

export function generateFallbackSummary(raw: RawRepoItem): {
  summaryKo: string;
  keyFeaturesKo: string[];
  tags: string[];
  report: TechReport;
} {
  const desc = raw.description;
  const lang = raw.language;

  // Heuristic tag generation
  const tags: string[] = [lang];
  if (/ai|llm|gpt|claude|model|agent/i.test(desc) || /ai|llm/i.test(raw.repo)) tags.push('AI');
  if (/web|react|vue|frontend|css|ui|component/i.test(desc)) tags.push('Frontend');
  if (/backend|server|api|database|sql/i.test(desc)) tags.push('Backend');
  if (/tool|cli|devops|build|package|compiler/i.test(desc)) tags.push('DevTools');

  // Intelligent Korean summary fallback
  let summaryKo = `${raw.repo}는 ${lang} 기반의 오픈소스 프로젝트입니다.`;
  if (desc && desc !== 'No description provided.') {
    summaryKo = `${raw.owner}/${raw.repo} - ${desc}`;
  }

  const keyFeaturesKo = [
    `주 프로그래밍 언어: ${lang}`,
    `깃허브 스타: ${raw.stars.toLocaleString()}개 획득`,
    `최근 증가 추이: +${raw.starsPeriod.toLocaleString()} stars (${raw.since})`,
  ];

  return {
    summaryKo,
    keyFeaturesKo,
    tags: Array.from(new Set(tags)),
    report: generateFallbackReport(raw),
  };
}

let activeWorkingModel = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';

export async function summarizeBatchWithGemini(
  items: RawRepoItem[],
  apiKey: string,
): Promise<Map<string, { summaryKo: string; keyFeaturesKo: string[]; tags: string[]; report?: TechReport }>> {
  const results = new Map<string, { summaryKo: string; keyFeaturesKo: string[]; tags: string[]; report?: TechReport }>();
  if (items.length === 0) return results;

  // Fetch README excerpts concurrently (with safe truncation)
  const readmeSnippets = new Map<string, string>();
  await Promise.all(
    items.map(async (item) => {
      try {
        const snippet = await fetchReadmeSnippet(item.owner, item.repo);
        readmeSnippets.set(`${item.owner}/${item.repo}`, snippet.slice(0, 1500));
      } catch {
        readmeSnippets.set(`${item.owner}/${item.repo}`, '');
      }
    })
  );

  const genAI = new GoogleGenerativeAI(apiKey);
  const candidateModels = Array.from(new Set([
    activeWorkingModel,
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-1.5-flash',
  ]));

  const prompt = `
당신은 전 세계 오픈소스 트렌드를 분석하고 실무 개발자들에게 핵심 기술 가치를 전달하는 수석 소프트웨어 아키텍트이자 테크 큐레이터입니다.
아래 제공된 ${items.length}개의 프로젝트와 README 발췌본을 깊이 있게 분석하여, 한국 개발자가 직관적으로 가치를 체감할 수 있는 최고 품질의 큐레이션 요약 및 1-Page 기술 심층 리포트(TechReport)를 작성해주세요.

[품질 작성 지침]
1. 원문 직역 금지: 단순 영문 번역투를 지양하고, 전문적이고 명쾌한 개발자 언어로 서술하세요.
2. 핵심 요약 (summaryKo):
   - "기존의 어떤 고질적인 문제/한계를 해결하는지", "기존 대안 대비 핵심 차별점/혁신 요소가 무엇인지"를 1~2문장으로 임팩트 있게 작성하세요.
3. 주요 특징 (keyFeaturesKo):
   - 기술적 아키텍처/성능 차별점, 지원 생태계, 실무 추천 대상을 중심으로 3~4개의 명확한 불릿 포인트를 작성하세요.
4. 기술 태그 (tags):
   - "LLM-Agent", "CI-CD", "Zero-Dependency", "In-Memory-DB", "High-Performance" 등 실무 기술 키워드 3~4개를 정확하게 추출하세요.
5. 1-Page 기술 심층 리포트 (report):
   - overview: 프로젝트의 핵심 한 줄 가치 제안 및 솔루션 개요
   - background: 등장 배경 및 기존 기술의 고질적 한계(Pain Point)
   - architecture: 내부 구조, 성능 차별점, 런타임 모델 등 3~4개 기술 불릿
   - useCases: 추천 도입 대상 및 실무 활용처 2~3개 불릿
   - quickStart: installCommand (설치 명령어), codeSnippet (대표 예제 코드 스니펫), language (스니펫 언어)
   - prosCons: strengths (핵심 강점 2개), considerations (도입 시 주의/고려사항 1~2개)

[프로젝트 목록 및 README 발췌]
${items.map((item, idx) => {
  const id = `${item.owner}/${item.repo}`;
  const snippet = readmeSnippets.get(id);
  return `
${idx + 1}. [${id}]
- 주 언어: ${item.language}
- 원문 설명: ${item.description}
- 전체 Star: ${item.stars.toLocaleString()}개 / 최근 급상승: +${item.starsPeriod.toLocaleString()} stars (${item.since})
- README 발췌:
${snippet ? snippet : '(README 제공 안 됨)'}
`;
}).join('\n')}

반드시 아래 JSON 배열 형식으로만 응답해주세요 (마크다운 백틱 없이 순수 JSON만 출력):
[
  {
    "id": "owner/repo",
    "summaryKo": "구체적 문제 해결과 차별점이 드러난 명쾌한 한국어 1~2문장 요약",
    "keyFeaturesKo": ["아키텍처 및 성능 특징", "생태계 및 연동 지원", "실무 적용 이점"],
    "tags": ["태그1", "태그2", "태그3"],
    "report": {
      "overview": "솔루션 개요",
      "background": "등장 배경 및 해결 과제",
      "architecture": ["핵심 아키텍처 1", "성능 차별점 2"],
      "useCases": ["추천 도입 대상 1", "실무 활용처 2"],
      "quickStart": {
        "installCommand": "설치 명령어",
        "codeSnippet": "대표 코드 스니펫",
        "language": "typescript"
      },
      "prosCons": {
        "strengths": ["강점 1", "강점 2"],
        "considerations": ["도입 시 고려사항"]
      }
    }
  }
]
`;

  let success = false;
  for (const modelName of candidateModels) {
    if (success) break;
    try {
      console.log(`[mgt Collector] Calling Gemini API (${modelName}) with batch of ${items.length} repos (1 API request)...`);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      const cleanJson = text.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
      const parsedArray = JSON.parse(cleanJson);

      if (Array.isArray(parsedArray)) {
        for (const entry of parsedArray) {
          if (entry.id && entry.summaryKo) {
            const rawItem = items.find((it) => `${it.owner}/${it.repo}` === entry.id);
            const fallbackReport = rawItem ? generateFallbackReport(rawItem) : undefined;
            const validReport = (entry.report && typeof entry.report === 'object' && entry.report.overview)
              ? entry.report
              : fallbackReport;

            results.set(entry.id, {
              summaryKo: entry.summaryKo,
              keyFeaturesKo: Array.isArray(entry.keyFeaturesKo) ? entry.keyFeaturesKo : [],
              tags: Array.isArray(entry.tags) ? entry.tags : [],
              report: validReport,
            });
          }
        }
        success = true;
        activeWorkingModel = modelName;
        console.log(`[mgt Collector] Successfully summarized with model: ${modelName}`);
      }
    } catch (error: any) {
      console.warn(`[Gemini API] Error with ${modelName} (${error?.status || error?.message}): trying fallback model...`);
      // Brief pause before trying next candidate model
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  // Fill in any missing items in batch with fallback
  for (const item of items) {
    const id = `${item.owner}/${item.repo}`;
    if (!results.has(id)) {
      results.set(id, generateFallbackSummary(item));
    }
  }

  return results;
}

export async function summarizeWithGemini(
  raw: RawRepoItem,
  apiKey: string,
): Promise<{ summaryKo: string; keyFeaturesKo: string[]; tags: string[]; report?: TechReport }> {
  const map = await summarizeBatchWithGemini([raw], apiKey);
  return map.get(`${raw.owner}/${raw.repo}`) || generateFallbackSummary(raw);
}

export async function fetchTrendingForPeriod(since: Period): Promise<RawRepoItem[]> {
  const url = since === 'daily'
    ? 'https://github.com/trending'
    : `https://github.com/trending?since=${since}`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });
    if (!res.ok) {
      console.warn(`Failed to fetch ${url}: HTTP ${res.status}`);
      return [];
    }
    const html = await res.text();
    return parseTrendingHtml(html, since);
  } catch (err) {
    console.warn(`Error fetching ${url}:`, err);
    return [];
  }
}

export async function runCollection(): Promise<TrendSnapshot> {
  const dateStr = new Date().toISOString().split('T')[0];
  const apiKey = process.env.GEMINI_API_KEY;

  console.log(`[mgt Collector] Starting trend collection for ${dateStr}...`);
  if (!apiKey) {
    console.log('[mgt Collector] No GEMINI_API_KEY provided; will use heuristic summarizer.');
  }

  let rawDaily = await fetchTrendingForPeriod('daily');
  let rawWeekly = await fetchTrendingForPeriod('weekly');
  let rawMonthly = await fetchTrendingForPeriod('monthly');

  // Fallback to rich mock data if network or scraping yielded nothing
  if (rawDaily.length === 0 && rawWeekly.length === 0 && rawMonthly.length === 0) {
    console.log('[mgt Collector] No items retrieved from GitHub (offline/blocked), using fallback mock snapshot.');
    const mock = generateMockSnapshot(dateStr);
    saveDataFiles(mock);
    return mock;
  }

  const allRaw = [...rawDaily, ...rawWeekly, ...rawMonthly];

  // 1. Deduplicate unique repositories so we don't summarize the same repo twice
  const uniqueRepoMap = new Map<string, RawRepoItem>();
  for (const raw of allRaw) {
    const id = `${raw.owner}/${raw.repo}`;
    if (!uniqueRepoMap.has(id)) {
      uniqueRepoMap.set(id, raw);
    }
  }

  const uniqueRepos = Array.from(uniqueRepoMap.values());
  console.log(`[mgt Collector] Found ${allRaw.length} total trending items (${uniqueRepos.length} unique repos).`);

  // 2. Batch summarize with Gemini (chunks of 6 repos per request for deep, high-quality analysis)
  // 38 unique repos / 6 = ~6-7 requests total, well within the 500 RPD free tier limit!
  const BATCH_SIZE = 6;
  const aiSummaries = new Map<string, { summaryKo: string; keyFeaturesKo: string[]; tags: string[] }>();

  if (apiKey) {
    for (let i = 0; i < uniqueRepos.length; i += BATCH_SIZE) {
      const chunk = uniqueRepos.slice(i, i + BATCH_SIZE);
      const batchResult = await summarizeBatchWithGemini(chunk, apiKey);
      for (const [id, summary] of batchResult.entries()) {
        aiSummaries.set(id, summary);
      }
      // Small pause between batches if multiple chunks exist
      if (i + BATCH_SIZE < uniqueRepos.length) {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  } else {
    for (const repo of uniqueRepos) {
      aiSummaries.set(`${repo.owner}/${repo.repo}`, generateFallbackSummary(repo));
    }
  }

function isFallbackSummaryItem(item: TrendItem): boolean {
  if (!item.summaryKo) return true;
  const id = item.id || `${item.owner}/${item.repo}`;
  if (item.summaryKo.startsWith(`${id} - `)) return true;
  if (
    Array.isArray(item.keyFeaturesKo) &&
    item.keyFeaturesKo.length > 0 &&
    item.keyFeaturesKo[0].startsWith('주 프로그래밍 언어:')
  ) {
    return true;
  }
  return false;
}

function loadExistingAiSummaries(
  dataDir = path.resolve(process.cwd(), 'public/data')
): Map<string, Pick<TrendItem, 'summaryKo' | 'keyFeaturesKo' | 'tags' | 'report'>> {
  const existing = new Map<string, Pick<TrendItem, 'summaryKo' | 'keyFeaturesKo' | 'tags' | 'report'>>();
  const candidateFiles: string[] = [];

  const latestPath = path.join(dataDir, 'latest.json');
  if (fs.existsSync(latestPath)) {
    candidateFiles.push(latestPath);
  }

  const archivesDir = path.join(dataDir, 'archives');
  if (fs.existsSync(archivesDir)) {
    const archiveFiles = fs
      .readdirSync(archivesDir)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 14)
      .map((f) => path.join(archivesDir, f));
    candidateFiles.push(...archiveFiles);
  }

  for (const filePath of candidateFiles) {
    try {
      const snap: TrendSnapshot = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      for (const item of snap.items || []) {
        const id = item.id || `${item.owner}/${item.repo}`;
        if (existing.has(id) || isFallbackSummaryItem(item)) continue;
        existing.set(id, {
          summaryKo: item.summaryKo,
          keyFeaturesKo: item.keyFeaturesKo,
          tags: item.tags,
          ...(item.report ? { report: item.report } : {}),
        });
      }
    } catch {
      // Ignore unreadable archive files
    }
  }

  return existing;
}

  // 3. Attach AI summaries to all items (preserve existing Korean translation if Gemini omitted an item)
  const existingSummaries = loadExistingAiSummaries();
  const processedItems: TrendItem[] = allRaw.map((raw) => {
    const id = `${raw.owner}/${raw.repo}`;
    const freshAi = aiSummaries.get(id);
    const isFreshFallback = !freshAi || isFallbackSummaryItem({ id, ...raw, ...freshAi });
    const aiData = (!isFreshFallback ? freshAi : existingSummaries.get(id)) || freshAi || generateFallbackSummary(raw);
    return {
      id,
      ...raw,
      ...aiData,
    };
  });

  const languages = Array.from(new Set(processedItems.map((item) => item.language).filter(Boolean))).sort();
  const snapshot: TrendSnapshot = {
    date: dateStr,
    collectedAt: new Date().toISOString(),
    languages: ['All', ...languages],
    items: processedItems,
  };

  saveDataFiles(snapshot);
  return snapshot;
}

function saveDataFiles(snapshot: TrendSnapshot) {
  const dataDir = path.resolve(process.cwd(), 'public/data');
  const archivesDir = path.join(dataDir, 'archives');

  fs.mkdirSync(archivesDir, { recursive: true });

  // 1. Write archive for today
  const archivePath = path.join(archivesDir, `${snapshot.date}.json`);
  fs.writeFileSync(archivePath, JSON.stringify(snapshot, null, 2), 'utf-8');

  // 2. Write latest.json
  const latestPath = path.join(dataDir, 'latest.json');
  fs.writeFileSync(latestPath, JSON.stringify(snapshot, null, 2), 'utf-8');

  // 3. Update archive-index.json
  const indexPath = path.join(dataDir, 'archive-index.json');
  let dateList: string[] = [];
  if (fs.existsSync(indexPath)) {
    try {
      dateList = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
    } catch {
      dateList = [];
    }
  }
  if (!dateList.includes(snapshot.date)) {
    dateList.unshift(snapshot.date);
  }
  fs.writeFileSync(indexPath, JSON.stringify(dateList, null, 2), 'utf-8');

  // 4. Build or update unified search-index.json across all archives
  buildGlobalSearchIndex(dataDir, archivesDir, dateList);

  console.log(`[mgt Collector] Saved data to ${latestPath} and ${archivePath}`);
}

export function buildGlobalSearchIndex(
  dataDir = path.resolve(process.cwd(), 'public/data'),
  archivesDir = path.resolve(process.cwd(), 'public/data/archives'),
  dateList?: string[]
) {
  if (!dateList) {
    const indexPath = path.join(dataDir, 'archive-index.json');
    if (fs.existsSync(indexPath)) {
      try {
        dateList = JSON.parse(fs.readFileSync(indexPath, 'utf-8'));
      } catch {
        dateList = [];
      }
    } else {
      dateList = fs.existsSync(archivesDir)
        ? fs.readdirSync(archivesDir).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''))
        : [];
    }
  }

  const indexMap = new Map<string, GlobalSearchIndexItem>();
  const datesToProcess = dateList || [];

  // Read all available archive files in chronological order (or reverse)
  for (const date of datesToProcess) {
    const filePath = path.join(archivesDir, `${date}.json`);
    if (!fs.existsSync(filePath)) continue;

    try {
      const snap: TrendSnapshot = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      for (const item of snap.items || []) {
        const id = item.id || `${item.owner}/${item.repo}`;
        const existing = indexMap.get(id);

        if (!existing) {
          indexMap.set(id, {
            id,
            owner: item.owner,
            repo: item.repo,
            url: item.url,
            description: item.description,
            language: item.language,
            stars: item.stars,
            forks: item.forks,
            summaryKo: item.summaryKo,
            tags: item.tags || [],
            appearedDates: [date],
            lastAppeared: date,
            maxStarsPeriod: item.starsPeriod || 0,
          });
        } else {
          // Merge history
          if (!existing.appearedDates.includes(date)) {
            existing.appearedDates.push(date);
          }
          if (new Date(date) > new Date(existing.lastAppeared)) {
            existing.lastAppeared = date;
            existing.stars = Math.max(existing.stars, item.stars);
            existing.forks = Math.max(existing.forks, item.forks);
            if (item.summaryKo) existing.summaryKo = item.summaryKo;
          }
          existing.maxStarsPeriod = Math.max(existing.maxStarsPeriod, item.starsPeriod || 0);
        }
      }
    } catch (e) {
      console.warn(`[mgt Collector] Warning: Failed to read archive for indexing ${date}:`, e);
    }
  }

  // Sort by appeared frequency and max stars
  const globalIndex = Array.from(indexMap.values()).sort(
    (a, b) => b.appearedDates.length - a.appearedDates.length || b.stars - a.stars
  );

  const searchIndexPath = path.join(dataDir, 'search-index.json');
  fs.writeFileSync(searchIndexPath, JSON.stringify(globalIndex, null, 2), 'utf-8');
  console.log(`[mgt Collector] Generated global search index (${globalIndex.length} unique repos) at ${searchIndexPath}`);
}

// Self-executing if run directly via CLI (tsx scripts/collector.ts)
if (process.argv[1]?.endsWith('collector.ts')) {
  runCollection()
    .then(() => {
      console.log('[mgt Collector] Successfully completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[mgt Collector] Unhandled error:', err);
      process.exit(1);
    });
}
