import { useState, useMemo, useEffect, useRef } from 'react';
import { useTrendData } from './hooks/useTrendData';
import { useGlobalSearch } from './hooks/useGlobalSearch';
import { useBookmarks } from './hooks/useBookmarks';
import { useDarkMode } from './hooks/useDarkMode';
import { Header } from './components/Header';
import { SearchInput } from './components/SearchInput';
import { SearchScopeTabs } from './components/SearchScopeTabs';
import { FilterBar } from './components/FilterBar';
import { RepoList } from './components/RepoList';
import { GlobalRepoList } from './components/GlobalRepoList';
import { BookmarkDrawer, BookmarkItem } from './components/BookmarkDrawer';
import { TechReportModal } from './components/TechReportModal';
import { FilterState, createDefaultFilterState, TrendItem, GlobalSearchIndexItem } from './types/trend';
import { AlertCircle, RefreshCw, ExternalLink, ChevronDown } from 'lucide-react';
import { DateSelector } from './components/DateSelector';
import { parseRouteFromLocation, buildRouteUrl, updateDocumentMeta } from './utils/routing';

export default function App() {
  const initialRoute = useMemo(() => parseRouteFromLocation(), []);
  const [selectedDate, setSelectedDate] = useState<string>(initialRoute.date);
  const [filter, setFilter] = useState<FilterState>(() => ({
    ...createDefaultFilterState(),
    ...(initialRoute.period ? { selectedPeriod: initialRoute.period } : {}),
    ...(initialRoute.language ? { selectedLanguage: initialRoute.language } : {}),
  }));
  const [isBookmarkDrawerOpen, setIsBookmarkDrawerOpen] = useState(false);
  const [selectedReportItem, setSelectedReportItem] = useState<TrendItem | null>(null);
  const pendingRepoIdRef = useRef<string | null>(initialRoute.repoId);

  const { data, availableDates, isLoading, error, reload } = useTrendData(selectedDate);
  const { indexData: globalIndex, isLoading: isGlobalLoading } = useGlobalSearch();
  const { bookmarks, isBookmarked, toggleBookmark, clearBookmarks } = useBookmarks();
  const { isDark, toggleDarkMode } = useDarkMode();

  // Resolve initial /repo/{owner}/{repo} URL into TechReportModal once data loads
  useEffect(() => {
    const targetId = pendingRepoIdRef.current;
    if (!targetId || !data?.items) return;
    const found = data.items.find((item) => item.id.toLowerCase() === targetId.toLowerCase());
    if (found) {
      setSelectedReportItem(found);
      pendingRepoIdRef.current = null;
    }
  }, [data]);

  // Sync browser URL and dynamic document metadata with current view state
  useEffect(() => {
    const nextUrl = buildRouteUrl({
      date: selectedDate,
      repoId: selectedReportItem?.id ?? null,
      period: filter.selectedPeriod,
      language: filter.selectedLanguage,
    });

    if (typeof window !== 'undefined') {
      const currentFull = `${window.location.pathname}${window.location.search}`;
      if (currentFull !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    }

    const periodKo =
      filter.selectedPeriod === 'daily'
        ? '일간'
        : filter.selectedPeriod === 'weekly'
        ? '주간'
        : '월간';

    if (selectedReportItem) {
      const [owner, repo] = selectedReportItem.id.split('/');
      updateDocumentMeta({
        title: `${selectedReportItem.id} 한국어 요약 & AI 기술 분석 | myGitTrend`,
        description: selectedReportItem.summaryKo || selectedReportItem.description,
        canonicalPath:
          owner && repo
            ? `/repo/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/`
            : '/',
      });
    } else if (selectedDate) {
      updateDocumentMeta({
        title: `${selectedDate} GitHub ${periodKo} 트렌드 AI 한국어 요약 | myGitTrend`,
        description: `${selectedDate} 기준 GitHub ${periodKo} 급상승 오픈소스 프로젝트들을 AI(Gemini)가 한국어로 요약한 아카이브입니다.`,
        canonicalPath: `/archive/${selectedDate}/`,
      });
    } else {
      updateDocumentMeta({
        title:
          filter.selectedPeriod === 'daily'
            ? 'mgt (myGitTrend) - AI 기반 GitHub 트렌드 한국어 요약'
            : `GitHub ${periodKo} 트렌드 AI 한국어 요약 | myGitTrend`,
        description:
          'GitHub의 일간/주간/월간 급상승 오픈소스 트렌드 프로젝트를 AI(Gemini)가 한국어로 명쾌하게 요약해주는 큐레이션 대시보드',
        canonicalPath: '/',
      });
    }
  }, [selectedDate, filter.selectedPeriod, filter.selectedLanguage, selectedReportItem]);

  const archiveStartDate = useMemo(() => {
    if (!availableDates || availableDates.length === 0) return '';
    const sorted = [...availableDates].sort();
    return sorted[0];
  }, [availableDates]);

  const rankedItems = useMemo(() => {
    if (!data?.items || data.items.length === 0) return [];
    return [...data.items]
      .filter((it) => it.since === filter.selectedPeriod)
      .sort((a, b) => (b.starsPeriod || 0) - (a.starsPeriod || 0));
  }, [data, filter.selectedPeriod]);

  const availableLanguages = useMemo(() => {
    if (!data?.items) return ['All'];
    const langs = new Set<string>();
    data.items.forEach((item) => {
      if (item.language && item.language !== 'Markdown / Other') {
        langs.add(item.language);
      }
    });
    return ['All', ...Array.from(langs).sort()];
  }, [data]);

  const filteredItems = useMemo(() => {
    if (!data?.items) return [];

    const result = data.items.filter((item) => {
      if (item.since !== filter.selectedPeriod) return false;

      if (
        filter.selectedLanguage !== 'All' &&
        item.language !== filter.selectedLanguage
      ) {
        return false;
      }

      if (filter.search.trim()) {
        const query = filter.search.toLowerCase().trim();
        const matchName = item.repo.toLowerCase().includes(query);
        const matchOwner = item.owner.toLowerCase().includes(query);
        const matchSummary = item.summaryKo.toLowerCase().includes(query);
        const matchDesc = item.description.toLowerCase().includes(query);
        const matchTag = item.tags.some((t) => t.toLowerCase().includes(query));

        if (!matchName && !matchOwner && !matchSummary && !matchDesc && !matchTag) {
          return false;
        }
      }

      return true;
    });

    result.sort((a, b) => {
      if (filter.sortBy === 'starsPeriod') {
        return b.starsPeriod - a.starsPeriod;
      }
      if (filter.sortBy === 'starsTotal') {
        return b.stars - a.stars;
      }
      if (filter.sortBy === 'name') {
        return a.repo.localeCompare(b.repo);
      }
      return 0;
    });

    return result;
  }, [data, filter]);

  const globalLanguages = useMemo(() => {
    if (!globalIndex || globalIndex.length === 0) return ['All'];
    const langs = new Set<string>();
    globalIndex.forEach((item) => {
      if (item.language && item.language !== 'Markdown / Other') {
        langs.add(item.language);
      }
    });
    return ['All', ...Array.from(langs).sort()];
  }, [globalIndex]);

  const periodCounts = useMemo(() => {
    if (!data?.items) return { daily: 0, weekly: 0, monthly: 0, total: 0 };
    let daily = 0;
    let weekly = 0;
    let monthly = 0;
    for (const item of data.items) {
      if (item.since === 'daily') daily++;
      else if (item.since === 'weekly') weekly++;
      else if (item.since === 'monthly') monthly++;
    }
    return { daily, weekly, monthly, total: data.items.length };
  }, [data]);

  const filteredGlobalItems = useMemo(() => {
    if (!globalIndex || globalIndex.length === 0) return [];

    const result = globalIndex.filter((item) => {
      if (
        filter.selectedLanguage !== 'All' &&
        item.language !== filter.selectedLanguage
      ) {
        return false;
      }

      if (filter.search.trim()) {
        const query = filter.search.toLowerCase().trim();
        const matchName = item.repo.toLowerCase().includes(query);
        const matchOwner = item.owner.toLowerCase().includes(query);
        const matchSummary = item.summaryKo?.toLowerCase().includes(query);
        const matchDesc = item.description?.toLowerCase().includes(query);
        const matchTag = item.tags?.some((t) => t.toLowerCase().includes(query));

        if (!matchName && !matchOwner && !matchSummary && !matchDesc && !matchTag) {
          return false;
        }
      }

      return true;
    });

    result.sort((a, b) => {
      if (filter.sortBy === 'starsPeriod') {
        return (
          (b.maxStarsPeriod || 0) - (a.maxStarsPeriod || 0) ||
          b.appearedDates.length - a.appearedDates.length
        );
      }
      if (filter.sortBy === 'starsTotal') {
        return b.stars - a.stars;
      }
      if (filter.sortBy === 'name') {
        return a.repo.localeCompare(b.repo);
      }
      return 0;
    });

    return result;
  }, [globalIndex, filter]);

  const bookmarkedItems = useMemo<BookmarkItem[]>(() => {
    const currentById = new Map<string, TrendItem>();
    if (data?.items) {
      for (const item of data.items) {
        if (!currentById.has(item.id)) {
          currentById.set(item.id, item);
        }
      }
    }

    const globalById = new Map<string, GlobalSearchIndexItem>();
    if (globalIndex) {
      for (const item of globalIndex) {
        if (!globalById.has(item.id)) {
          globalById.set(item.id, item);
        }
      }
    }

    return bookmarks.map((id) => {
      const current = currentById.get(id);
      if (current) {
        return {
          id: current.id,
          url: current.url,
          summaryKo: current.summaryKo,
          language: current.language,
          stars: current.stars,
        };
      }

      const archived = globalById.get(id);
      if (archived) {
        return {
          id: archived.id,
          url: archived.url,
          summaryKo: archived.summaryKo,
          language: archived.language,
          stars: archived.stars,
        };
      }

      return {
        id,
        url: `https://github.com/${id}`,
      };
    });
  }, [data, globalIndex, bookmarks]);

  const handleTagClick = (tag: string) => {
    setFilter((prev) => ({
      ...prev,
      search: tag,
    }));
  };

  const handleResetFilters = () => {
    setFilter(createDefaultFilterState());
  };

  const handleScrollToCard = (id: string) => {
    if (filter.searchScope !== 'current') {
      setFilter((prev) => ({ ...prev, searchScope: 'current' }));
    }
    const cardId = `repo-card-${id.replace(/[/.]/g, '-')}`;
    const el = document.getElementById(cardId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-[#0969da]', 'dark:ring-[#58a6ff]');
      setTimeout(() => {
        el.classList.remove('ring-2', 'ring-[#0969da]', 'dark:ring-[#58a6ff]');
      }, 1800);
    }
  };

  const periodLabelKo =
    filter.selectedPeriod === 'daily'
      ? '오늘'
      : filter.selectedPeriod === 'weekly'
      ? '이번 주'
      : '이번 달';

  const formattedDate = data?.date ? data.date.replace(/-/g, '.') : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f8f7] dark:bg-[#0e1116] text-[#141413] dark:text-[#eef2f6]">
      <Header
        bookmarkCount={bookmarks.length}
        onOpenBookmarks={() => setIsBookmarkDrawerOpen(true)}
        isDark={isDark}
        onToggleDarkMode={toggleDarkMode}
      />

      <main className="flex-1 max-w-[1140px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-12 sm:pt-7">
        {/* Compact Editorial Masthead */}
        <div className="flex items-start justify-between gap-3 pb-4 mb-5 border-b border-[#e6e5e2] dark:border-[#262c36]">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#141413] dark:text-[#eef2f6]">
                {formattedDate ? (
                  <time dateTime={data?.date} className="tabular-nums">
                    {formattedDate}
                  </time>
                ) : (
                  'GitHub 트렌드'
                )}
              </h2>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-md ${
                  selectedDate
                    ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/20'
                    : 'bg-[#efeeeb] dark:bg-[#1c212b] text-[#52525b] dark:text-[#b4becb]'
                }`}
              >
                {selectedDate ? '아카이브' : '최신 수집'}
              </span>
            </div>
            {data && (
              <p className="mt-1 text-[13px] text-[#696973] dark:text-[#8993a1] tabular-nums">
                일간 {periodCounts.daily} · 주간 {periodCounts.weekly} · 월간 {periodCounts.monthly}개 요약
              </p>
            )}
          </div>

          {/* Mobile/Tablet Date Selector Trigger */}
          <div className="lg:hidden shrink-0">
            <DateSelector
              availableDates={availableDates}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              variant="popover"
              align="right"
            />
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="mb-5 p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-xl flex items-center justify-between gap-3 text-rose-800 dark:text-rose-200">
            <div className="flex items-center gap-2 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={reload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#151921] border border-rose-200 dark:border-rose-800 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              다시 시도
            </button>
          </div>
        )}

        {/* Asymmetric 2-Column Reading Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-6 lg:gap-8 items-start">
          {/* Primary Reading Column */}
          <div className="min-w-0 space-y-5">
            {/* Controls */}
            <section aria-label="검색 및 필터" className="space-y-3.5">
              <SearchInput
                value={filter.search}
                onChange={(val) => setFilter((prev) => ({ ...prev, search: val }))}
              />

              <SearchScopeTabs
                searchScope={filter.searchScope}
                onScopeChange={(scope) => setFilter((prev) => ({ ...prev, searchScope: scope }))}
                currentCount={filteredItems.length}
                globalCount={filteredGlobalItems.length}
                selectedDate={selectedDate}
                searchQuery={filter.search}
              />

              <FilterBar
                filter={filter}
                languages={filter.searchScope === 'all' ? globalLanguages : availableLanguages}
                onFilterChange={setFilter}
                totalCount={
                  filter.searchScope === 'all'
                    ? globalIndex.length
                    : data?.items.filter((i) => i.since === filter.selectedPeriod).length || 0
                }
                filteredCount={
                  filter.searchScope === 'all' ? filteredGlobalItems.length : filteredItems.length
                }
                hidePeriod={filter.searchScope === 'all'}
                archiveStartDate={archiveStartDate}
              />
            </section>

            {/* Mobile Collapsible Quick-Jump Leaderboard */}
            {filter.searchScope === 'current' && rankedItems.length > 0 && (
              <details className="lg:hidden group bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] rounded-xl">
                <summary className="list-none cursor-pointer px-4 py-3 flex items-center justify-between text-[13.5px] font-semibold text-[#141413] dark:text-[#eef2f6] select-none">
                  <span>{periodLabelKo} 급상승 TOP {Math.min(rankedItems.length, 5)} 바로가기</span>
                  <ChevronDown className="w-4 h-4 text-[#696973] dark:text-[#8993a1] transition-transform group-open:rotate-180" />
                </summary>
                <ol className="border-t border-[#e6e5e2] dark:border-[#262c36] divide-y divide-[#f0efec] dark:divide-[#1f2530]">
                  {rankedItems.slice(0, 5).map((item, idx) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleScrollToCard(item.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span className="font-mono text-xs text-[#696973] dark:text-[#8993a1] tabular-nums w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13.5px] font-medium text-[#141413] dark:text-[#eef2f6] truncate">
                          {item.repo}
                        </span>
                      </button>
                      <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                        +{item.starsPeriod.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {/* Repository Feed */}
            <section aria-label="트렌드 프로젝트 목록">
              {filter.searchScope === 'all' ? (
                <GlobalRepoList
                  items={filteredGlobalItems}
                  isBookmarked={isBookmarked}
                  onToggleBookmark={toggleBookmark}
                  onSelectDate={(date) => {
                    setSelectedDate(date);
                    setFilter((prev) => ({ ...prev, searchScope: 'current' }));
                  }}
                  onTagClick={handleTagClick}
                  isLoading={isGlobalLoading}
                  onResetFilters={handleResetFilters}
                  archiveStartDate={archiveStartDate}
                />
              ) : (
                <RepoList
                  items={filteredItems}
                  isBookmarked={isBookmarked}
                  onToggleBookmark={toggleBookmark}
                  onTagClick={handleTagClick}
                  onOpenReport={setSelectedReportItem}
                  isLoading={isLoading}
                  onResetFilters={handleResetFilters}
                />
              )}
            </section>
          </div>

          {/* Desktop Right Sticky Sidebar */}
          <aside className="hidden lg:flex flex-col gap-5 sticky top-20">
            {/* Inline Archive Calendar */}
            {availableDates.length > 0 && (
              <div className="bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] rounded-xl p-4">
                <DateSelector
                  availableDates={availableDates}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  variant="inline"
                />
              </div>
            )}

            {/* Rising Leaderboard */}
            {rankedItems.length > 0 && (
              <div className="bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] rounded-xl p-4">
                <div className="flex items-baseline justify-between gap-2 pb-2.5 mb-2 border-b border-[#e6e5e2] dark:border-[#262c36]">
                  <h3 className="text-[13px] font-semibold text-[#141413] dark:text-[#eef2f6]">
                    {periodLabelKo} 급상승 순위
                  </h3>
                  <span className="font-mono text-xs text-[#696973] dark:text-[#8993a1] tabular-nums">
                    TOP {Math.min(rankedItems.length, 10)}
                  </span>
                </div>

                <ol className="space-y-0.5 max-h-[340px] overflow-y-auto pr-0.5">
                  {rankedItems.slice(0, 10).map((item, idx) => (
                    <li
                      key={item.id}
                      className="group flex items-center justify-between gap-2 px-1.5 py-1.5 rounded-md hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleScrollToCard(item.id)}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left focus-visible:outline-none"
                        title={`${item.repo} 카드로 이동`}
                      >
                        <span
                          className={`font-mono text-xs tabular-nums w-4 shrink-0 ${
                            idx < 3
                              ? 'font-semibold text-[#141413] dark:text-[#eef2f6]'
                              : 'text-[#82828a] dark:text-[#6e7785]'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-[13px] font-medium text-[#141413] dark:text-[#eef2f6] group-hover:text-[#0969da] dark:group-hover:text-[#58a6ff] truncate transition-colors">
                          {item.repo}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                          +{item.starsPeriod.toLocaleString()}
                        </span>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-0.5 rounded text-[#82828a] hover:text-[#141413] dark:text-[#6e7785] dark:hover:text-[#eef2f6] opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          title="GitHub 레포지토리 바로가기"
                          aria-label={`${item.repo} GitHub 페이지 열기`}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      </main>

      <BookmarkDrawer
        isOpen={isBookmarkDrawerOpen}
        onClose={() => setIsBookmarkDrawerOpen(false)}
        items={bookmarkedItems}
        onToggleBookmark={toggleBookmark}
        onClearAll={clearBookmarks}
      />

      <TechReportModal
        item={selectedReportItem}
        isOpen={selectedReportItem !== null}
        onClose={() => setSelectedReportItem(null)}
      />

      <footer className="mt-auto border-t border-[#e6e5e2] dark:border-[#262c36] py-6 text-xs text-[#696973] dark:text-[#8993a1]">
        <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#141413] dark:text-[#eef2f6]">myGitTrend</span>
            <span>·</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-3">
            <span>GitHub Actions & Gemini</span>
            <span>·</span>
            <a
              href="https://github.com/trending"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#141413] dark:hover:text-[#eef2f6] underline underline-offset-2 transition-colors"
            >
              GitHub Trending
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
