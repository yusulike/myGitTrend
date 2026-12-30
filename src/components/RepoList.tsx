import { TrendItem } from '../types/trend';
import { RepoCard } from './RepoCard';
import { SearchX, Loader2 } from 'lucide-react';

interface RepoListProps {
  items: TrendItem[];
  isBookmarked: (id: string) => boolean;
  onToggleBookmark: (id: string) => void;
  onTagClick?: (tag: string) => void;
  onOpenReport?: (item: TrendItem) => void;
  isLoading?: boolean;
  onResetFilters?: () => void;
}

export function RepoList({
  items,
  isBookmarked,
  onToggleBookmark,
  onTagClick,
  onOpenReport,
  isLoading = false,
  onResetFilters,
}: RepoListProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#696973] dark:text-[#8993a1]">
        <Loader2 className="w-6 h-6 animate-spin text-[#141413] dark:text-[#eef2f6] mb-3" />
        <p className="text-sm">트렌드 데이터를 불러오는 중입니다...</p>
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
          검색 및 필터 조건에 맞는 프로젝트가 없습니다
        </h3>
        <p className="text-[13px] text-[#696973] dark:text-[#8993a1] max-w-sm mb-4">
          다른 검색어를 입력하거나 언어·기간 필터를 조정해 보세요.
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
      {items.map((item, idx) => (
        <RepoCard
          key={item.id}
          item={item}
          rank={idx + 1}
          isBookmarked={isBookmarked(item.id)}
          onToggleBookmark={onToggleBookmark}
          onTagClick={onTagClick}
          onOpenReport={onOpenReport}
        />
      ))}
    </div>
  );
}
