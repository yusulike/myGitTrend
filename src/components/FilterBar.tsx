import { FilterState, Period, SortOption } from '../types/trend';
import { ChevronDown, RotateCcw } from 'lucide-react';

interface FilterBarProps {
  filter: FilterState;
  languages: string[];
  onFilterChange: (newFilter: FilterState) => void;
  totalCount: number;
  filteredCount: number;
  hidePeriod?: boolean;
  archiveStartDate?: string;
}

const PERIOD_OPTIONS: { label: string; value: Period }[] = [
  { label: '오늘', value: 'daily' },
  { label: '이번 주', value: 'weekly' },
  { label: '이번 달', value: 'monthly' },
];

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: '급상승순', value: 'starsPeriod' },
  { label: '누적 스타순', value: 'starsTotal' },
  { label: '이름순', value: 'name' },
];

export function FilterBar({
  filter,
  languages,
  onFilterChange,
  totalCount,
  filteredCount,
  hidePeriod = false,
  archiveStartDate,
}: FilterBarProps) {
  const isFiltered =
    filter.search !== '' ||
    filter.selectedLanguage !== 'All' ||
    filter.sortBy !== 'starsPeriod';

  const resetFilters = () => {
    onFilterChange({
      ...filter,
      search: '',
      selectedLanguage: 'All',
      sortBy: 'starsPeriod',
    });
  };

  return (
    <div className="space-y-3">
      {/* Top row: Period control + Sort & Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        {!hidePeriod ? (
          <div
            role="group"
            aria-label="트렌드 기간 선택"
            className="grid grid-cols-3 sm:inline-flex p-0.5 bg-[#efeeeb] dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] rounded-lg"
          >
            {PERIOD_OPTIONS.map(({ label, value }) => {
              const isActive = filter.selectedPeriod === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, selectedPeriod: value })}
                  className={`px-3.5 py-1.5 rounded-md text-[13px] transition-colors ${
                    isActive
                      ? 'bg-white dark:bg-[#232934] text-[#141413] dark:text-[#eef2f6] font-semibold shadow-sm'
                      : 'text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] font-medium'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-[13px] text-[#52525b] dark:text-[#8993a1]">
            전체 아카이브 누적 목록
            {archiveStartDate ? (
              <span className="font-mono text-xs ml-1.5 text-[#696973] dark:text-[#8993a1]">
                ({archiveStartDate} ~ 현재)
              </span>
            ) : null}
          </p>
        )}

        {/* Right: Count + Sort + Reset */}
        <div className="flex items-center justify-between sm:justify-end gap-2">
          <span className="text-xs text-[#696973] dark:text-[#8993a1] tabular-nums">
            {filteredCount === totalCount ? (
              <>
                총 <strong className="font-semibold text-[#141413] dark:text-[#eef2f6]">{totalCount}</strong>개
              </>
            ) : (
              <>
                <strong className="font-semibold text-[#141413] dark:text-[#eef2f6]">{filteredCount}</strong> / {totalCount}개
              </>
            )}
          </span>

          <div className="flex items-center gap-1.5">
            <div className="relative">
              <select
                value={filter.sortBy}
                onChange={(e) =>
                  onFilterChange({ ...filter, sortBy: e.target.value as SortOption })
                }
                aria-label="정렬 기준"
                className="appearance-none h-8 bg-white dark:bg-[#151921] border border-[#e2e1dd] dark:border-[#262c36] text-[13px] text-[#141413] dark:text-[#eef2f6] rounded-lg pl-2.5 pr-7 focus:outline-none focus:border-[#0969da] dark:focus:border-[#58a6ff] cursor-pointer"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-white dark:bg-[#151921] text-[#141413] dark:text-[#eef2f6]"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#696973] dark:text-[#8993a1] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {isFiltered && (
              <button
                type="button"
                onClick={resetFilters}
                title="필터 초기화"
                aria-label="필터 초기화"
                className="h-8 px-2.5 text-xs font-medium text-[#52525b] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] bg-white dark:bg-[#151921] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] border border-[#e2e1dd] dark:border-[#262c36] rounded-lg transition-colors inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">초기화</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Language Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {languages.map((lang) => {
          const isActive = filter.selectedLanguage === lang;
          return (
            <button
              key={lang}
              type="button"
              onClick={() => onFilterChange({ ...filter, selectedLanguage: lang })}
              className={`shrink-0 px-3 py-1.5 rounded-full text-[13px] transition-colors ${
                isActive
                  ? 'bg-[#141413] text-white dark:bg-[#eef2f6] dark:text-[#0e1116] font-semibold'
                  : 'bg-white dark:bg-[#151921] text-[#3f3f46] dark:text-[#b4becb] border border-[#e6e5e2] dark:border-[#262c36] hover:border-[#cfceca] dark:hover:border-[#3a4352] hover:text-[#141413] dark:hover:text-[#eef2f6] font-medium'
              }`}
            >
              {lang}
            </button>
          );
        })}
      </div>
    </div>
  );
}
