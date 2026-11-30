import { SmilePlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FEED_REACTION_OPTIONS } from '../data/studentPortalData';
import type { FeedReactionKey } from '../types/exam';

interface FeedReactionBarProps {
  reactions?: Partial<Record<FeedReactionKey, string[]>>;
  currentUserId?: string;
  language: 'vi' | 'en';
  canReact: boolean;
  onToggleReaction?: (reaction: FeedReactionKey) => void;
}

export function FeedReactionBar({
  reactions,
  currentUserId,
  language,
  canReact,
  onToggleReaction,
}: FeedReactionBarProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPickerOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPickerOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pickerOpen]);

  const activeReactions = FEED_REACTION_OPTIONS.map((opt) => {
    const reactorIds = reactions?.[opt.key] ?? [];
    const hasReacted = currentUserId ? reactorIds.includes(currentUserId) : false;
    return {
      ...opt,
      count: reactorIds.length,
      hasReacted,
    };
  }).filter((item) => item.count > 0);

  if (activeReactions.length === 0 && !canReact) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="relative mt-4 inline-flex flex-wrap items-center gap-2"
    >
      {canReact && (
        <div className="relative">
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            aria-expanded={pickerOpen}
            aria-label={language === 'en' ? 'Choose reaction' : 'Chọn cảm xúc'}
            title={language === 'en' ? 'React to post' : 'Thả cảm xúc'}
            className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
              pickerOpen
                ? 'border-indigo-300 bg-gradient-to-r from-blue-50 to-indigo-50 text-indigo-700 shadow-2xs dark:border-indigo-500/60 dark:from-blue-950/60 dark:to-indigo-950/60 dark:text-sky-300'
                : 'border-indigo-100 bg-white/85 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 dark:border-[#1B3A82] dark:bg-[#0B225B]/60 dark:text-slate-300 dark:hover:bg-[#102E78]'
            }`}
          >
            <SmilePlus className="h-3.5 w-3.5" aria-hidden="true" />
            {activeReactions.length === 0 && (
              <span>{language === 'en' ? 'React' : 'Cảm xúc'}</span>
            )}
          </button>

          {pickerOpen && (
            <div
              role="menu"
              aria-label={language === 'en' ? 'Reaction options' : 'Danh sách cảm xúc'}
              className="absolute bottom-full left-0 z-20 mb-2 inline-flex items-center gap-0.5 rounded-2xl border border-indigo-100 bg-white/95 p-1.5 shadow-xl shadow-indigo-950/10 backdrop-blur-md dark:border-[#1B3A82] dark:bg-[#08173D]/95"
            >
              {FEED_REACTION_OPTIONS.map((opt) => {
                const reactorIds = reactions?.[opt.key] ?? [];
                const hasReacted = currentUserId
                  ? reactorIds.includes(currentUserId)
                  : false;
                const label = language === 'en' ? opt.labelEn : opt.labelVi;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={hasReacted}
                    aria-label={label}
                    title={label}
                    onClick={() => {
                      onToggleReaction?.(opt.key);
                      setPickerOpen(false);
                    }}
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-base transition-transform duration-150 hover:scale-115 ${
                      hasReacted
                        ? 'bg-gradient-to-br from-blue-50 to-indigo-100 ring-1 ring-indigo-300 dark:from-blue-950/80 dark:to-indigo-950/80 dark:ring-cyan-500/50'
                        : 'hover:bg-indigo-50/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <span aria-hidden="true">{opt.emoji}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeReactions.length > 0 && (
        <div
          role="group"
          aria-label={language === 'en' ? 'Post reactions' : 'Cảm xúc bài đăng'}
          className="inline-flex items-center divide-x divide-indigo-100 overflow-hidden rounded-xl border border-indigo-100 bg-white/90 shadow-2xs dark:divide-[#1B3A82] dark:border-[#1B3A82] dark:bg-[#0B225B]/50"
        >
          {activeReactions.map((item) => {
            const label = language === 'en' ? item.labelEn : item.labelVi;
            return (
              <button
                key={item.key}
                type="button"
                disabled={!canReact}
                onClick={() => canReact && onToggleReaction?.(item.key)}
                aria-pressed={item.hasReacted}
                title={`${label} (${item.count})`}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-default ${
                  canReact ? 'cursor-pointer' : ''
                } ${
                  item.hasReacted
                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-[#0057FF] dark:from-blue-950/75 dark:to-indigo-950/70 dark:text-[#22D3EE]'
                    : 'text-slate-700 hover:bg-indigo-50/60 dark:text-slate-200 dark:hover:bg-white/5'
                }`}
              >
                <span className="text-sm leading-none" aria-hidden="true">
                  {item.emoji}
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
