import { Search, X } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = '레포 이름, 키워드, 요약 검색...',
}: SearchInputProps) {
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#696973] dark:text-[#8993a1]">
        <Search className="w-4 h-4" />
      </div>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-11 pl-10 pr-10 bg-white dark:bg-[#151921] border border-[#e2e1dd] dark:border-[#262c36] rounded-lg text-[14px] placeholder-[#82828a] dark:placeholder-[#768190] focus:outline-none focus:border-[#0969da] dark:focus:border-[#58a6ff] focus:ring-2 focus:ring-[#0969da]/15 dark:focus:ring-[#58a6ff]/20 transition-colors text-[#141413] dark:text-[#eef2f6]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute inset-y-0 right-0 px-3 flex items-center text-[#696973] hover:text-[#141413] dark:text-[#8993a1] dark:hover:text-[#eef2f6] transition-colors"
          title="검색어 지우기"
          aria-label="검색어 지우기"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
