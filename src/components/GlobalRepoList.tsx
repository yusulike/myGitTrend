import { GlobalSearchIndexItem } from '../types/trend';
import { GlobalRepoCard } from './GlobalRepoCard';
import { SearchX, Loader2 } from 'lucide-react';

interface GlobalRepoListProps {
  items: GlobalSearchIndexItem[];
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (id: string) => void;
  onSelectDate?: (date: string) => void;
  onTagClick?: (tag: string) => void;
  isLoading?: boolean;
  onResetFilters?: () => void;
  archiveStartDate?: string;
}

export function GlobalRepoList({
  items,
  isBookmarked,
  onToggleBookmark,
  onSelectDate,
  onTagClick,
  isLoading = false,
  onResetFilters,
  archiveStartDate,
}: GlobalRepoListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#696973] dark:text-[#8993a1]">
        <Loader2 className="w-6 h-6 animate-spin text-[#141413] dark:text-[#eef2f6] mb-3" />
        <p className="text-sm">전체 아카이브 인덱스를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] rounded-xl">
        <div className="w-10 h-10 rounded-full bg-[#f3f3f1] dark:bg-[#1c212b] flex items-center justify-center text-[#696973] dark:text-[#8993a1] mb-3">
          <SearchX className="w-5 h-5" />
        </div>
        <h3 className="text-[15px] font-semibold text-[#141413] dark:text-[#eef2f6] mb-1">
          전체 아카이브에서 일치하는 프로젝트가 없습니다
        </h3>
        <p className="text-[13px] text-[#696973] dark:text-[#8993a1] max-w-sm mb-4">
          검색어 철자를 확인하거나 언어 필터를 전체(All)로 변경해 보세요.
        </p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-lg text-[13px] font-medium bg-[#141413] hover:bg-[#2a2a28] dark:bg-[#eef2f6] dark:hover:bg-white text-white dark:text-[#0e1116] transition-colors"
          >
            필터 초기화
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#696973] dark:text-[#8993a1]">
        <span>
          전체 아카이브 검색 결과{' '}
          <strong className="font-semibold text-[#141413] dark:text-[#eef2f6] tabular-nums">
            {items.length}
          </strong>
          개 프로젝트
        </span>
        {archiveStartDate && (
          <span className="font-mono tabular-nums">수집 시작일 {archiveStartDate}</span>
        )}
      </div>

      <div className="space-y-3.5">
        {items.map((item, idx) => (
          <GlobalRepoCard
            key={item.id}
            item={item}
            rank={idx + 1}
            isBookmarked={isBookmarked(item.id)}
            onToggleBookmark={onToggleBookmark}
            onSelectDate={onSelectDate}
            onTagClick={onTagClick}
          />
        ))}
      </div>
    </div>
  );
}
