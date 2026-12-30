import { SearchScope } from '../types/trend';

interface SearchScopeTabsProps {
  searchScope: SearchScope;
  onScopeChange: (scope: SearchScope) => void;
  currentCount: number;
  globalCount: number;
  selectedDate?: string;
  searchQuery: string;
}

export function SearchScopeTabs({
  searchScope,
  onScopeChange,
  currentCount,
  globalCount,
  selectedDate,
  searchQuery,
}: SearchScopeTabsProps) {
  const dateLabel = selectedDate ? selectedDate : '실시간 최신';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e6e5e2] dark:border-[#262c36]">
      <div className="flex items-center gap-5 -mb-px overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onScopeChange('current')}
          className={`inline-flex items-center gap-1.5 py-2.5 text-[13.5px] border-b-2 transition-colors whitespace-nowrap ${
            searchScope === 'current'
              ? 'border-[#141413] dark:border-[#eef2f6] text-[#141413] dark:text-[#eef2f6] font-semibold'
              : 'border-transparent text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] font-medium'
          }`}
        >
          <span>선택 일자 ({dateLabel})</span>
          <span className="font-mono text-xs tabular-nums text-[#696973] dark:text-[#8993a1]">
            {currentCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onScopeChange('all')}
          className={`inline-flex items-center gap-1.5 py-2.5 text-[13.5px] border-b-2 transition-colors whitespace-nowrap ${
            searchScope === 'all'
              ? 'border-[#141413] dark:border-[#eef2f6] text-[#141413] dark:text-[#eef2f6] font-semibold'
              : 'border-transparent text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] font-medium'
          }`}
        >
          <span>전체 아카이브</span>
          <span className="font-mono text-xs tabular-nums text-[#696973] dark:text-[#8993a1]">
            {globalCount}
          </span>
        </button>
      </div>

      {searchQuery.trim() && searchScope === 'current' && currentCount === 0 && globalCount > 0 && (
        <button
          type="button"
          onClick={() => onScopeChange('all')}
          className="text-left sm:text-right pb-2 sm:pb-0 text-[13px] text-[#0969da] dark:text-[#58a6ff] hover:underline font-medium"
        >
          이 날짜에 결과가 없습니다 · 전체 아카이브 {globalCount}건 보기 →
        </button>
      )}
    </div>
  );
}
