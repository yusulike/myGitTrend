import React, { useState } from 'react';
import { TrendItem } from '../types/trend';
import {
  Star,
  GitFork,
  Bookmark,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react';

interface RepoCardProps {
  item: TrendItem;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onTagClick?: (tag: string) => void;
  onOpenReport?: (item: TrendItem) => void;
  rank?: number;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#e0c740',
  Python: '#3572A5',
  Rust: '#c27a56',
  Go: '#00ADD8',
  'C++': '#e04572',
  C: '#64748b',
  Java: '#b07219',
  Kotlin: '#8f63e8',
  Swift: '#e04d34',
  PHP: '#4F5D95',
  Ruby: '#9e2627',
};

export function RepoCard({
  item,
  isBookmarked,
  onToggleBookmark,
  onTagClick,
  onOpenReport,
  rank,
}: RepoCardProps) {
  const [copied, setCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const handleCopyClone = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(`git clone ${item.url}.git`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const periodLabel =
    item.since === 'daily'
      ? 'stars today'
      : item.since === 'weekly'
      ? 'stars this week'
      : 'stars this month';

  const langColor = LANGUAGE_COLORS[item.language] || '#8b949e';
  const cardId = `repo-card-${item.id.replace(/[/.]/g, '-')}`;

  return (
    <article
      id={cardId}
      className="group bg-white dark:bg-[#151921] border border-[#e6e5e2] dark:border-[#262c36] hover:border-[#cfceca] dark:hover:border-[#3a4352] rounded-xl p-4 sm:p-5 transition-colors scroll-mt-20"
    >
      {/* Top Row: Rank + Repo Title + Quick Actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 flex items-baseline gap-2.5">
          {typeof rank === 'number' && (
            <span
              className={`font-mono text-xs tabular-nums shrink-0 ${
                rank <= 3
                  ? 'font-semibold text-[#141413] dark:text-[#eef2f6]'
                  : 'text-[#82828a] dark:text-[#6e7785]'
              }`}
            >
              {String(rank).padStart(2, '0')}
            </span>
          )}

          <h3 className="min-w-0 text-[16px] sm:text-[17px] leading-snug tracking-[-0.015em] break-words">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-baseline gap-1 flex-wrap text-[#141413] dark:text-[#eef2f6] hover:text-[#0969da] dark:hover:text-[#58a6ff] transition-colors"
            >
              <span className="font-normal text-[#696973] dark:text-[#8993a1]">
                {item.owner} /
              </span>
              <span className="font-semibold">{item.repo}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#82828a] dark:text-[#6e7785] self-center shrink-0 opacity-70 group-hover:opacity-100 transition-opacity" />
            </a>
          </h3>
        </div>

        <div className="flex items-center gap-1 shrink-0 -mt-1 -mr-1">
          <button
            type="button"
            onClick={handleCopyClone}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors"
            title="git clone 명령어 복사"
            aria-label="git clone 명령어 복사"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleBookmark(item.id)}
            className={`w-8 h-8 inline-flex items-center justify-center rounded-lg transition-colors ${
              isBookmarked
                ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
                : 'text-[#696973] dark:text-[#8993a1] hover:text-amber-600 dark:hover:text-amber-400 hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b]'
            }`}
            title={isBookmarked ? '북마크 제거' : '북마크 추가'}
            aria-label={isBookmarked ? '북마크 제거' : '북마크 추가'}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inline Metadata Row (clean typography, no badge soup) */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-[#52525b] dark:text-[#8993a1] tabular-nums">
        {item.language && (
          <span className="inline-flex items-center gap-1.5 font-medium text-[#3f3f46] dark:text-[#c4ccd6]">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: langColor }}
              aria-hidden="true"
            />
            {item.language}
          </span>
        )}

        <span className="inline-flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-[#82828a] dark:text-[#6e7785]" />
          <span>{item.stars.toLocaleString()}</span>
        </span>

        <span className="inline-flex items-center gap-1">
          <GitFork className="w-3.5 h-3.5 text-[#82828a] dark:text-[#6e7785]" />
          <span>{item.forks.toLocaleString()}</span>
        </span>

        {item.starsPeriod > 0 && (
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
            +{item.starsPeriod.toLocaleString()} {periodLabel}
          </span>
        )}
      </div>

      {/* Korean Summary (primary reading content, airy & unadorned) */}
      <p className="mt-3.5 text-[14.5px] sm:text-[15px] leading-[1.68] text-[#18181b] dark:text-[#eef2f6] font-normal">
        {item.summaryKo}
      </p>

      {/* Key Features */}
      {item.keyFeaturesKo && item.keyFeaturesKo.length > 0 && (
        <ul className="mt-3 space-y-1.5 pl-3.5 border-l-2 border-[#e6e5e2] dark:border-[#262c36]">
          {item.keyFeaturesKo.map((feat, idx) => (
            <li
              key={idx}
              className="text-[13.5px] leading-[1.58] text-[#4b5563] dark:text-[#b4becb]"
            >
              {feat}
            </li>
          ))}
        </ul>
      )}

      {/* Footer Row: Tags + Original Toggle + Report Button */}
      <div className="mt-4 pt-3.5 border-t border-[#f0efec] dark:border-[#1f2530] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {item.tags &&
            item.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick?.(tag)}
                className="text-xs px-2 py-1 rounded-md bg-[#f4f3f0] dark:bg-[#1c212b] text-[#52525b] dark:text-[#9aa4b2] hover:text-[#141413] dark:hover:text-[#eef2f6] hover:bg-[#eae9e5] dark:hover:bg-[#252c38] transition-colors"
              >
                #{tag}
              </button>
            ))}

          <button
            type="button"
            onClick={() => setShowOriginal(!showOriginal)}
            className="inline-flex items-center gap-0.5 text-xs text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] px-1.5 py-1 transition-colors"
          >
            <span>원문 {showOriginal ? '접기' : '보기'}</span>
            {showOriginal ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {onOpenReport && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenReport(item);
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-medium border border-[#d9d8d4] dark:border-[#303846] bg-[#fafaf9] dark:bg-[#1c212b] text-[#141413] dark:text-[#eef2f6] hover:bg-[#141413] hover:text-white hover:border-[#141413] dark:hover:bg-[#eef2f6] dark:hover:text-[#0e1116] dark:hover:border-[#eef2f6] transition-colors shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>한페이지 정리</span>
          </button>
        )}
      </div>

      {showOriginal && (
        <p className="mt-3 text-[13px] leading-relaxed text-[#52525b] dark:text-[#9aa4b2] bg-[#f8f8f7] dark:bg-[#0e1116] border border-[#e6e5e2] dark:border-[#262c36] px-3.5 py-2.5 rounded-lg">
          {item.description}
        </p>
      )}
    </article>
  );
}
