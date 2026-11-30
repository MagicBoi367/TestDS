import { GraduationCap, RefreshCw, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useLanguage } from '../utils/i18n';

const FOOTER_SPARK_STORAGE_KEY = 'kythi2025_footer_spark_idx_v1';

const FOOTER_STUDY_SPARKS: Array<{ vi: string; en: string }> = [
  {
    vi: 'Bình tĩnh, tự tin — câu dễ ăn chắc, câu khó để sau!',
    en: 'Stay calm and confident — lock in easy points first!',
  },
  {
    vi: 'Mỗi đề luyện tập hôm nay là một bước gần hơn tới điểm 10!',
    en: 'Every practice test today brings you closer to top marks!',
  },
  {
    vi: 'Đọc kỹ đề bài hai lần trước khi chốt đáp án nhé!',
    en: 'Read each question twice before locking your final answer!',
  },
  {
    vi: 'Hít sâu một hơi, bạn làm tốt hơn mình nghĩ đấy!',
    en: 'Take a deep breath — your preparation is ready to shine!',
  },
  {
    vi: 'Chúc bạn làm bài thật mượt, đúng ý và bứt phá điểm số!',
    en: 'Wishing you a smooth session and a personal-best score!',
  },
  {
    vi: 'Phân bổ thời gian hợp lý: đừng dừng quá lâu ở một câu hỏi!',
    en: 'Pace yourself wisely — never get stuck too long on one item!',
  },
  {
    vi: 'Kiểm tra lại các câu đánh dấu cờ trước khi bấm nộp bài!',
    en: 'Review your flagged questions once more before submitting!',
  },
  {
    vi: 'Kiên trì từng ngày nhỏ sẽ tạo nên kết quả lớn trong phòng thi!',
    en: 'Consistent daily practice builds big results on exam day!',
  },
];

function pickDifferentSparkIndex(lastIndex: number | null): number {
  const total = FOOTER_STUDY_SPARKS.length;
  if (total <= 1) return 0;
  if (lastIndex === null || !Number.isInteger(lastIndex) || lastIndex < 0 || lastIndex >= total) {
    return Math.floor(Math.random() * total);
  }
  const step = 1 + Math.floor(Math.random() * (total - 1));
  return (lastIndex + step) % total;
}

interface AppFooterProps {
  className?: string;
}

export function AppFooter({ className = 'mt-8' }: AppFooterProps) {
  const { language, tx } = useLanguage();
  const isEn = language === 'en';

  const [footerSparkIndex, setFooterSparkIndex] = useState<number>(() => {
    try {
      const savedRaw = localStorage.getItem(FOOTER_SPARK_STORAGE_KEY);
      const savedIdx = savedRaw !== null ? Number.parseInt(savedRaw, 10) : null;
      const nextIdx = pickDifferentSparkIndex(
        savedIdx !== null && !Number.isNaN(savedIdx) ? savedIdx : null,
      );
      localStorage.setItem(FOOTER_SPARK_STORAGE_KEY, String(nextIdx));
      return nextIdx;
    } catch {
      return Math.floor(Math.random() * FOOTER_STUDY_SPARKS.length);
    }
  });

  return (
    <footer
      className={`relative overflow-hidden border-t border-indigo-100/90 bg-white/90 backdrop-blur-sm dark:border-[#132B66] dark:bg-[#061844]/95 ${className}`}
    >
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-[#0057FF]/75 via-[#7C3AED]/70 to-[#06B6D4]/80"
      />
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:flex-row lg:items-center lg:px-8 dark:text-slate-300">
        <div className="flex items-center gap-3">
          <motion.div
            whileHover={{ rotate: -8, scale: 1.08 }}
            transition={{ type: 'spring', stiffness: 360, damping: 18 }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0057FF] via-[#4F46E5] to-[#06B6D4] text-white shadow-md shadow-indigo-500/25"
          >
            <GraduationCap className="h-4 w-4" />
          </motion.div>
          <div>
            <p className="font-semibold text-[#061844] dark:text-white">
              NTPE<span className="bg-gradient-to-r from-[#0057FF] to-[#06B6D4] bg-clip-text text-transparent dark:from-[#60A5FA] dark:to-[#22D3EE]">X</span>ION{' '}
              <span className="font-normal text-slate-400 dark:text-slate-500">·</span>{' '}
              <span className="font-medium text-slate-600 dark:text-slate-300">
                Innovation in Every Exam
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {tx('Hệ thống Thi Trắc nghiệm Trực tuyến', 'Online Assessment Platform')}
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() =>
            setFooterSparkIndex((prev) => {
              const next = (prev + 1) % FOOTER_STUDY_SPARKS.length;
              try {
                localStorage.setItem(FOOTER_SPARK_STORAGE_KEY, String(next));
              } catch {
                // Ignore storage error
              }
              return next;
            })
          }
          title={tx('Nhấn để đổi câu động lực khác', 'Click for another study spark')}
          className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/85 via-white to-cyan-50/80 px-4 py-2.5 text-left shadow-xs transition-all hover:border-indigo-300 hover:shadow-md hover:shadow-indigo-500/10 lg:w-auto lg:min-w-[380px] dark:border-[#1B3A82] dark:from-[#0B225B]/80 dark:via-[#08173D] dark:to-[#083344]/70 dark:hover:border-[#22D3EE]/60"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xs shadow-amber-500/30 transition-transform duration-200 group-hover:rotate-12 group-hover:scale-110">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 overflow-hidden">
              <p className="text-[10px] font-bold tracking-wide text-amber-700 uppercase dark:text-amber-300">
                {tx('Góc tiếp sức ôn thi', 'Study Boost')}
              </p>
              <AnimatePresence mode="wait">
                <motion.p
                  key={footerSparkIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="truncate text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {isEn
                    ? FOOTER_STUDY_SPARKS[footerSparkIndex].en
                    : FOOTER_STUDY_SPARKS[footerSparkIndex].vi}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 bg-white text-indigo-600 transition-all duration-300 group-hover:border-[#0057FF]/50 group-hover:text-[#0057FF] group-hover:rotate-180 dark:border-[#1B3A82] dark:bg-[#08173D] dark:text-cyan-300 dark:group-hover:border-[#22D3EE]/40">
            <RefreshCw className="h-3.5 w-3.5" />
          </span>
        </motion.button>
      </div>
    </footer>
  );
}
