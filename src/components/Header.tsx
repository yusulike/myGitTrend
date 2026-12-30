import { Bookmark, Moon, Sun } from 'lucide-react';

interface HeaderProps {
  bookmarkCount: number;
  onOpenBookmarks: () => void;
  isDark: boolean;
  onToggleDarkMode: () => void;
}

export function Header({
  bookmarkCount,
  onOpenBookmarks,
  isDark,
  onToggleDarkMode,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#f8f8f7]/90 dark:bg-[#0e1116]/90 backdrop-blur-md border-b border-[#e6e5e2] dark:border-[#262c36]">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Brand */}
        <a
          href="./"
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] dark:focus-visible:ring-[#58a6ff] rounded-md"
        >
          <span className="w-7 h-7 rounded-md bg-[#141413] dark:bg-[#eef2f6] text-[#f8f8f7] dark:text-[#0e1116] flex items-center justify-center shrink-0">
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="6" cy="18" r="2.8" />
              <circle cx="6" cy="6" r="2.8" />
              <path d="M6 8.8v6.4" />
              <path d="M9 15l9-9" />
              <path d="M13 6h5v5" />
            </svg>
          </span>

          <div className="flex items-baseline gap-2">
            <h1 className="font-bold text-[16px] tracking-[-0.02em] text-[#141413] dark:text-[#eef2f6]">
              <span className="font-normal text-[#696973] dark:text-[#8993a1]">my</span>GitTrend
            </h1>
            <span className="hidden md:inline text-xs text-[#696973] dark:text-[#8993a1]">
              GitHub 트렌드 한국어 요약
            </span>
          </div>
        </a>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenBookmarks}
            className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg text-[13px] font-medium bg-white dark:bg-[#151921] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] border border-[#e6e5e2] dark:border-[#262c36] text-[#141413] dark:text-[#eef2f6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] dark:focus-visible:ring-[#58a6ff]"
            title="북마크 모아보기"
            aria-label={`북마크 모아보기 (${bookmarkCount}개)`}
          >
            <Bookmark
              className={`w-4 h-4 ${
                bookmarkCount > 0
                  ? 'text-amber-600 dark:text-amber-400 fill-amber-500 dark:fill-amber-400'
                  : 'text-[#696973] dark:text-[#8993a1]'
              }`}
            />
            <span className="hidden sm:inline">북마크</span>
            {bookmarkCount > 0 && (
              <span className="font-mono text-xs font-semibold tabular-nums text-[#141413] dark:text-[#eef2f6] bg-[#f3f3f1] dark:bg-[#262c36] px-1.5 py-0.5 rounded">
                {bookmarkCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#52525b] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] hover:bg-[#ecebe8] dark:hover:bg-[#1c212b] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] dark:focus-visible:ring-[#58a6ff]"
            title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            aria-label="테마 전환"
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <a
            href="https://github.com/yusulike/myGitTrend"
            target="_blank"
            rel="noopener noreferrer"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#52525b] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] hover:bg-[#ecebe8] dark:hover:bg-[#1c212b] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] dark:focus-visible:ring-[#58a6ff]"
            title="GitHub 저장소 바로가기"
            aria-label="GitHub 저장소 바로가기"
          >
            <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
}
