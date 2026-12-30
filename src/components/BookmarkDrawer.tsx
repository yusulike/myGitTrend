import { useEffect } from 'react';
import { X, Bookmark, Trash2, ExternalLink, Star } from 'lucide-react';

export interface BookmarkItem {
  id: string;
  url: string;
  summaryKo?: string;
  language?: string;
  stars?: number;
}

interface BookmarkDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: BookmarkItem[];
  onToggleBookmark: (id: string) => void;
  onClearAll: () => void;
}

export function BookmarkDrawer({
  isOpen,
  onClose,
  items,
  onToggleBookmark,
  onClearAll,
}: BookmarkDrawerProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="저장한 레포지토리">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 dark:bg-black/70 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8 sm:pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-[#151921] shadow-2xl flex flex-col border-l border-[#e6e5e2] dark:border-[#262c36]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#e6e5e2] dark:border-[#262c36] flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[#141413] dark:text-[#eef2f6]">
              저장한 레포지토리 ({items.length})
            </h2>
            <div className="flex items-center gap-1">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="w-8 h-8 inline-flex items-center justify-center text-[#696973] dark:text-[#8993a1] hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors"
                  title="모두 삭제"
                  aria-label="모두 삭제"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 inline-flex items-center justify-center text-[#696973] dark:text-[#8993a1] hover:text-[#141413] dark:hover:text-[#eef2f6] rounded-lg hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors"
                title="닫기"
                aria-label="닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 text-[#696973] dark:text-[#8993a1]">
                <Bookmark className="w-8 h-8 mb-3 stroke-[1.5] text-[#c8c7c2] dark:text-[#3b434f]" />
                <p className="text-sm font-medium text-[#141413] dark:text-[#eef2f6]">
                  아직 북마크한 레포지토리가 없습니다
                </p>
                <p className="text-xs text-[#696973] dark:text-[#8993a1] mt-1 max-w-xs">
                  관심 있는 프로젝트의 북마크 아이콘을 눌러 저장해 보세요.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#ecebe8] dark:divide-[#222833]">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 first:pt-0 flex items-start justify-between gap-3 group"
                  >
                    <div className="min-w-0 flex-1">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[14px] font-semibold text-[#141413] dark:text-[#eef2f6] hover:text-[#0969da] dark:hover:text-[#58a6ff] inline-flex items-center gap-1 break-all transition-colors"
                      >
                        <span>{item.id}</span>
                        <ExternalLink className="w-3 h-3 text-[#82828a] dark:text-[#6e7785] shrink-0" />
                      </a>
                      <p className="text-[13px] leading-relaxed text-[#52525b] dark:text-[#b4becb] mt-1 line-clamp-2">
                        {item.summaryKo || '현재 트렌드 목록에 없는 저장된 레포지토리입니다.'}
                      </p>
                      {(item.language || typeof item.stars === 'number') && (
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-[#696973] dark:text-[#8993a1] tabular-nums">
                          {item.language && (
                            <span className="font-medium text-[#3f3f46] dark:text-[#c4ccd6]">
                              {item.language}
                            </span>
                          )}
                          {item.language && typeof item.stars === 'number' && <span>·</span>}
                          {typeof item.stars === 'number' && (
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3 h-3 text-[#82828a] dark:text-[#6e7785]" />
                              {item.stars.toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item.id)}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-md text-[#82828a] dark:text-[#6e7785] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-[#f3f3f1] dark:hover:bg-[#1c212b] transition-colors shrink-0"
                      title="북마크 해제"
                      aria-label={`${item.id} 북마크 해제`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
