import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
} from 'lucide-react';

export interface DateSelectorProps {
  availableDates: string[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  variant?: 'popover' | 'inline';
  align?: 'left' | 'right';
  className?: string;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad2 = (n: number) => String(n).padStart(2, '0');

function parseDateStr(str: string): { year: number; month: number; day: number } | null {
  if (!str) return null;
  const parts = str.split('-').map(Number);
  if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }
  return null;
}

function formatDateStr(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export function DateSelector({
  availableDates,
  selectedDate,
  onSelectDate,
  variant = 'popover',
  align = 'right',
  className = '',
}: DateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const availableSet = useMemo(() => new Set(availableDates), [availableDates]);

  const initialView = useMemo(() => {
    if (selectedDate) {
      const parsed = parseDateStr(selectedDate);
      if (parsed) return { year: parsed.year, month: parsed.month };
    }
    if (availableDates.length > 0) {
      const sorted = [...availableDates].sort();
      const latest = sorted[sorted.length - 1];
      const parsed = parseDateStr(latest);
      if (parsed) return { year: parsed.year, month: parsed.month };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [selectedDate, availableDates]);

  const [viewYear, setViewYear] = useState(initialView.year);
  const [viewMonth, setViewMonth] = useState(initialView.month);

  const triggerLabel = useMemo(() => {
    if (!selectedDate) {
      return '실시간 최신';
    }
    const parsed = parseDateStr(selectedDate);
    if (!parsed) return selectedDate;
    return `${parsed.year}.${pad2(parsed.month + 1)}.${pad2(parsed.day)}`;
  }, [selectedDate]);

  const todayStr = useMemo(() => {
    const d = new Date();
    return formatDateStr(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  useEffect(() => {
    if (selectedDate) {
      const parsed = parseDateStr(selectedDate);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      }
    } else if (availableDates.length > 0) {
      const sorted = [...availableDates].sort();
      const latest = sorted[sorted.length - 1];
      const parsed = parseDateStr(latest);
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      }
    } else {
      const now = new Date();
      setViewYear(now.getFullYear());
      setViewMonth(now.getMonth());
    }
  }, [selectedDate, availableDates]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (availableDates.length === 0 && !selectedDate) {
    return null;
  }

  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDate = (dateStr: string) => {
    onSelectDate(dateStr);
    setIsOpen(false);
  };

  const handleSelectLatest = () => {
    onSelectDate('');
    setIsOpen(false);
  };

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const totalDaysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const totalDaysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const calendarContent = (
    <div
      role="dialog"
      aria-label="날짜 선택 달력"
      className={
        variant === 'inline'
          ? 'w-full'
          : `absolute ${
              align === 'left' ? 'left-0' : 'right-0'
            } top-full mt-2 w-[min(calc(100vw-2rem),19rem)] p-4 rounded-xl bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] shadow-lg dark:shadow-black/60 z-50`
      }
    >
      {/* Month Header & Controls */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1">
          <h3 className="text-[13px] font-semibold text-[#141413] dark:text-[#eef2f6] tracking-tight tabular-nums">
            {viewYear}년 {viewMonth + 1}월
          </h3>
          <div className="flex items-center ml-0.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="이전 달"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#696973] hover:text-[#141413] dark:text-[#8993a1] dark:hover:text-[#eef2f6] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="다음 달"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#696973] hover:text-[#141413] dark:text-[#8993a1] dark:hover:text-[#eef2f6] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSelectLatest}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] ${
            !selectedDate
              ? 'bg-[#141413] text-white dark:bg-[#eef2f6] dark:text-[#0e1116]'
              : 'bg-[#f3f3f1] dark:bg-[#1c212b] text-[#3f3f46] dark:text-[#c4ccd6] hover:bg-[#e6e5e2] dark:hover:bg-[#262c36]'
          }`}
        >
          <span>실시간 최신</span>
          {!selectedDate && <Check className="w-3 h-3" />}
        </button>
      </div>

      {/* Weekdays Row */}
      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {WEEKDAYS.map((day, idx) => (
          <span
            key={day}
            className={`text-[11px] font-medium py-1 ${
              idx === 0
                ? 'text-rose-600/80 dark:text-rose-400/80'
                : idx === 6
                ? 'text-[#0969da]/80 dark:text-[#58a6ff]/80'
                : 'text-[#696973] dark:text-[#8993a1]'
            }`}
          >
            {day}
          </span>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {Array.from({ length: firstDayOfWeek }).map((_, idx) => {
          const dayNum = totalDaysInPrevMonth - firstDayOfWeek + idx + 1;
          return (
            <div
              key={`prev-${idx}`}
              className="h-8 flex items-center justify-center text-xs text-[#c8c7c2] dark:text-[#3b434f] select-none tabular-nums"
            >
              {dayNum}
            </div>
          );
        })}

        {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const dateStr = formatDateStr(viewYear, viewMonth, day);
          const isAvailable = availableSet.has(dateStr);
          const isSelected = selectedDate === dateStr;
          const isToday = todayStr === dateStr;

          if (!isAvailable) {
            return (
              <div
                key={dateStr}
                aria-disabled="true"
                title="수집된 트렌드 데이터가 없는 날짜입니다"
                className="h-8 flex items-center justify-center text-xs text-[#c8c7c2] dark:text-[#3b434f] rounded select-none cursor-not-allowed tabular-nums"
              >
                <span>{day}</span>
              </div>
            );
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => handleSelectDate(dateStr)}
              title={`${dateStr} 트렌드 보기`}
              className={`relative h-8 flex flex-col items-center justify-center rounded-md text-xs font-medium transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] ${
                isSelected
                  ? 'bg-[#141413] text-white dark:bg-[#eef2f6] dark:text-[#0e1116] font-semibold'
                  : 'text-[#141413] dark:text-[#eef2f6] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b]'
              } ${isToday && !isSelected ? 'ring-1 ring-[#0969da]/50 dark:ring-[#58a6ff]/50' : ''}`}
            >
              <span>{day}</span>
              <span
                className={`absolute bottom-1 w-1 h-1 rounded-full ${
                  isSelected
                    ? 'bg-white dark:bg-[#0e1116]'
                    : 'bg-[#0969da] dark:bg-[#58a6ff]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Footer note */}
      <div className="mt-3 pt-2.5 border-t border-[#e6e5e2] dark:border-[#262c36] flex items-center justify-between text-xs text-[#696973] dark:text-[#8993a1]">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0969da] dark:bg-[#58a6ff] shrink-0" />
          <span>수집 데이터 보유일</span>
        </span>
        <span className="tabular-nums font-medium text-[#3f3f46] dark:text-[#c4ccd6]">
          총 {availableDates.length}개 보관 중
        </span>
      </div>
    </div>
  );

  if (variant === 'inline') {
    return <div className={`w-full ${className}`}>{calendarContent}</div>;
  }

  return (
    <div className={`relative inline-flex items-center ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label="아카이브 날짜 선택 달력 열기"
        className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium border transition-colors select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0969da] ${
          isOpen
            ? 'bg-[#f3f3f1] dark:bg-[#1c212b] text-[#141413] dark:text-[#eef2f6] border-[#cfceca] dark:border-[#3a4352]'
            : selectedDate
            ? 'bg-white dark:bg-[#151921] text-[#0969da] dark:text-[#58a6ff] border-[#0969da]/40 dark:border-[#58a6ff]/40'
            : 'bg-white hover:bg-[#f3f3f1] dark:bg-[#151921] dark:hover:bg-[#1c212b] border-[#e6e5e2] dark:border-[#262c36] text-[#141413] dark:text-[#eef2f6]'
        }`}
      >
        <CalendarIcon className="w-4 h-4 text-[#696973] dark:text-[#8993a1] shrink-0" />
        <span className="tabular-nums">{triggerLabel}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#696973] dark:text-[#8993a1] transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : 'rotate-0'
          }`}
        />
      </button>

      {isOpen && calendarContent}
    </div>
  );
}
