import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  History,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ExamSubmission } from '../types/exam';
import {
  localizeAcademicRank,
  localizeCognitiveLevel,
  localizeSubjectName,
  useLanguage,
} from '../utils/i18n';
import { ActionLogModal } from './ActionLogModal';
import {
  classifyAcademicRankTT22,
  formatDurationMMSS,
  formatScoreVi,
  getSubjectMeta,
  isShortAnswerCorrect,
  OPTION_LETTERS,
  scorePart2Question,
} from '../utils/scoring2025';
import { resolvePart2Explanation } from '../utils/examFileParser';
import { getSubjectTheme, MODULE_ACCENTS } from '../utils/themeColors';

interface ExamResultViewProps {
  submission: ExamSubmission;
  attemptSubmissions?: ExamSubmission[];
  showSolutions?: boolean;
  onSelectSubmission?: (sub: ExamSubmission) => void;
  onBack: () => void;
}

export function ExamResultView({
  submission,
  attemptSubmissions,
  showSolutions = true,
  onSelectSubmission,
  onBack,
}: ExamResultViewProps) {
  const { language, tx } = useLanguage();
  const rank = classifyAcademicRankTT22(submission.totalScore);
  const subjectMeta = getSubjectMeta(submission.subject);
  const subjectTheme = getSubjectTheme(submission.subject);

  const rankBadgeTone: Record<typeof rank.tone, string> = {
    emerald:
      'text-emerald-800 bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200/90 shadow-sm shadow-emerald-500/10 dark:text-emerald-200 dark:from-emerald-950/60 dark:to-teal-950/50 dark:border-emerald-700/60',
    blue: 'text-blue-800 bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200/90 shadow-sm shadow-blue-500/10 dark:text-sky-200 dark:from-blue-950/60 dark:to-cyan-950/50 dark:border-blue-700/60',
    amber:
      'text-amber-800 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200/90 shadow-sm shadow-amber-500/10 dark:text-amber-200 dark:from-amber-950/60 dark:to-orange-950/50 dark:border-amber-700/60',
    red: 'text-rose-800 bg-gradient-to-br from-rose-50 to-orange-50 border-rose-200/90 shadow-sm shadow-rose-500/10 dark:text-rose-200 dark:from-rose-950/60 dark:to-orange-950/50 dark:border-rose-700/60',
  };

  const resultMap = new Map(
    submission.questionResults.map((r) => [r.questionId, r]),
  );

  const [actionLogOpen, setActionLogOpen] = useState(false);
  const actionLogsCount = submission.actionLogs?.length ?? 0;

  const breakdownCardCount =
    (submission.part1Total > 0 ? 1 : 0) +
    (submission.part2TotalStatements > 0 ? 1 : 0) +
    (submission.part3Total > 0 ? 1 : 0) +
    1;

  const breakdownGridColsClass =
    breakdownCardCount >= 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : breakdownCardCount === 3
        ? 'grid-cols-1 sm:grid-cols-3'
        : breakdownCardCount === 2
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-1';

  const totalReviewedQuestions =
    submission.variantSnapshot.part1.length +
    submission.variantSnapshot.part2.length +
    submission.variantSnapshot.part3.length;

  const sortedAttempts = useMemo(() => {
    const base =
      attemptSubmissions && attemptSubmissions.length > 0
        ? attemptSubmissions
        : [submission];
    const withActive = base.some((item) => item.id === submission.id)
      ? base
      : [submission, ...base];
    return [...withActive].sort(
      (a, b) =>
        new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime(),
    );
  }, [attemptSubmissions, submission]);

  const activeAttemptIndex = Math.max(
    1,
    sortedAttempts.findIndex((item) => item.id === submission.id) + 1,
  );
  const hasMultipleAttempts = sortedAttempts.length > 1;
  const highestAttemptScore = useMemo(
    () =>
      sortedAttempts.length > 0
        ? Math.max(...sortedAttempts.map((item) => item.totalScore))
        : submission.totalScore,
    [sortedAttempts, submission.totalScore],
  );
  const averageAttemptScore = useMemo(
    () =>
      sortedAttempts.length > 0
        ? sortedAttempts.reduce((acc, item) => acc + item.totalScore, 0) /
          sortedAttempts.length
        : submission.totalScore,
    [sortedAttempts, submission.totalScore],
  );

  const formatSubmittedTimestamp = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(language === 'en' ? 'en-GB' : 'vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-indigo-100 bg-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-indigo-50/40 hover:text-indigo-700 dark:border-[#1B3A82] dark:bg-[#0A1638] dark:text-slate-200 dark:hover:border-sky-500/60 dark:hover:bg-[#132A66] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{tx('Quay lại', 'Back')}</span>
        </button>

        {actionLogsCount > 0 && (
          <button
            type="button"
            onClick={() => setActionLogOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-3.5 py-2 font-mono text-xs font-semibold whitespace-nowrap text-indigo-700 tabular-nums shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-[border-color,background-color,color,transform] duration-150 hover:-translate-y-0.5 hover:border-indigo-400 hover:bg-indigo-100/70 dark:border-indigo-700/60 dark:bg-indigo-950/45 dark:text-indigo-300 dark:hover:border-sky-400 dark:hover:text-sky-200"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>{tx('Xem nhật ký thao tác', 'View action log')} ({actionLogsCount})</span>
          </button>
        )}
      </div>

      {/* Score Certificate Header */}
      <section className="classroom-section-card classroom-stagger-1 relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white shadow-md shadow-indigo-950/[0.04] hover:border-indigo-200 dark:border-[#1B3A82] dark:bg-[#0A1638] dark:shadow-none dark:hover:border-sky-500/45">
        <div
          aria-hidden="true"
          className={`h-1 w-full shrink-0 bg-gradient-to-r ${subjectTheme.gradientBar}`}
        />
        <div className="p-6">
          <div className="flex flex-col justify-between gap-5 border-b border-indigo-100/80 pb-5 md:flex-row md:items-center dark:border-[#1B3A82]">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${subjectTheme.iconBg}`}
              >
                <Award className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${subjectTheme.accentText}`}>
                  {tx(
                    'Phiếu kết quả chấm tự động chuẩn Bộ GD&ĐT 2025',
                    'Automated Score Report · 2025 Assessment Standard',
                  )}
                </p>
                <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-50">
                  {submission.examTitle}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {submission.studentName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {tx('SBD', 'ID')}: {submission.studentSbd}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {tx('Lớp', 'Class')} {submission.studentClass}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${subjectTheme.accentText}`}>
                    {tx('Môn', 'Subject')} {localizeSubjectName(submission.subject, subjectMeta.name, language)}
                  </span>
                  {hasMultipleAttempts && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                        {tx(
                          `Lần ${activeAttemptIndex}/${sortedAttempts.length}`,
                          `Attempt ${activeAttemptIndex}/${sortedAttempts.length}`,
                        )}
                      </span>
                    </>
                  )}
                  {formatSubmittedTimestamp(submission.submittedAt) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatSubmittedTimestamp(submission.submittedAt)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4 self-start md:self-auto">
              <div className="rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/85 via-indigo-50/45 to-cyan-50/75 px-4 py-2 text-left md:text-right dark:border-sky-700/50 dark:from-blue-950/50 dark:via-indigo-950/40 dark:to-cyan-950/40">
                <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {tx('Tổng điểm (Thang 10)', 'Total Score (10.0 Scale)')}
                </span>
                <span className="bg-gradient-to-r from-[#0057FF] via-[#2563EB] to-[#0891B2] bg-clip-text font-mono text-3xl font-extrabold text-transparent tabular-nums sm:text-4xl dark:from-[#38BDF8] dark:via-[#60A5FA] dark:to-[#22D3EE]">
                  {formatScoreVi(submission.totalScore)}
                </span>
              </div>
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-center ${rankBadgeTone[rank.tone]}`}
              >
                <span className="block text-[11px] font-medium opacity-80">
                  {tx('Xếp loại TT 22', 'Performance Tier')}
                </span>
                <span className="font-display text-sm font-bold">
                  {localizeAcademicRank(rank.label, language)}
                </span>
              </div>
            </div>
          </div>

          {/* Parts Breakdown + Proctoring */}
          <div className={`mt-5 grid gap-4 ${breakdownGridColsClass}`}>
            {submission.part1Total > 0 && (
              <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-blue-200/80 bg-gradient-to-br from-blue-50/80 via-white to-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-[0_10px_22px_-12px_rgba(37,99,235,0.28)] dark:border-blue-700/50 dark:from-blue-950/40 dark:via-[#0A1638] dark:to-[#0A1638] dark:shadow-none dark:hover:border-sky-500/60">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0057FF] to-[#0EA5E9]" />
                <div>
                  <p className="text-xs font-semibold text-blue-700 dark:text-sky-300">
                    {tx('Phần I · Nhiều lựa chọn', 'Part I · Multiple Choice')}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatScoreVi(submission.part1Score)} {tx('đ', 'pts')}
                  </p>
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                  {tx('Đúng', 'Correct')} {submission.part1CorrectCount}/{submission.part1Total} {tx('câu', 'qs')}
                </p>
              </div>
            )}

            {submission.part2TotalStatements > 0 && (
              <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_10px_22px_-12px_rgba(13,148,136,0.28)] dark:border-teal-700/50 dark:from-teal-950/40 dark:via-[#0A1638] dark:to-[#0A1638] dark:shadow-none dark:hover:border-teal-500/60">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0D9488] to-[#10B981]" />
                <div>
                  <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                    {tx('Phần II · Đúng/Sai (Lũy tiến)', 'Part II · True/False (Progressive)')}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatScoreVi(submission.part2Score)} {tx('đ', 'pts')}
                  </p>
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                  {tx('Đúng', 'Correct')} {submission.part2CorrectStatements}/{submission.part2TotalStatements} {tx('ý nhỏ', 'items')}
                </p>
              </div>
            )}

            {submission.part3Total > 0 && (
              <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-[0_10px_22px_-12px_rgba(109,40,217,0.28)] dark:border-violet-700/50 dark:from-violet-950/40 dark:via-[#0A1638] dark:to-[#0A1638] dark:shadow-none dark:hover:border-violet-500/60">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#6D28D9] to-[#A855F7]" />
                <div>
                  <p className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                    {tx('Phần III · Trả lời ngắn', 'Part III · Short Answer')}
                  </p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatScoreVi(submission.part3Score)} {tx('đ', 'pts')}
                  </p>
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
                  {tx('Đúng', 'Correct')} {submission.part3CorrectCount}/{submission.part3Total} {tx('câu', 'qs')}
                </p>
              </div>
            )}

            <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-white to-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-[border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-[0_10px_22px_-12px_rgba(217,119,6,0.25)] dark:border-amber-700/50 dark:from-amber-950/35 dark:via-[#0A1638] dark:to-[#0A1638] dark:shadow-none dark:hover:border-amber-500/60">
              <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F59E0B] to-[#F97316]" />
              <div>
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {tx('Thời gian & Giám sát', 'Time & Proctoring')}
                </p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  {formatDurationMMSS(submission.elapsedSeconds)}
                </p>
                {submission.submissionReason === 'timeout' && (
                  <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
                    {tx('Tự động nộp khi hết giờ', 'Auto-submitted on timeout')}
                  </p>
                )}
              </div>
              <p className="mt-2.5 flex items-center gap-1 text-xs">
                {submission.violations.length === 0 ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {tx('Hợp lệ (0 vi phạm)', 'Valid (0 violations)')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {submission.violations.length} {tx('cảnh báo chuyển tab', 'tab-switch alerts')}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* All Attempts Score History (when submitted multiple times) */}
          {hasMultipleAttempts && (
            <div className="mt-6 border-t border-indigo-100/80 pt-5 dark:border-[#1B3A82]">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.exam.iconBg}`}>
                    <History className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {tx(
                        `Điểm tất cả các lần làm bài (${sortedAttempts.length} lần)`,
                        `All Attempt Scores (${sortedAttempts.length} attempts)`,
                      )}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {tx(
                        'Chọn từng lần làm bài để xem chi tiết điểm thành phần và đáp án giải thích.',
                        'Select any attempt to inspect its detailed score breakdown and answer review.',
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums">
                  <span className="text-slate-600 dark:text-slate-300">
                    {tx('Cao nhất:', 'Best:')}{' '}
                    <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                      {formatScoreVi(highestAttemptScore)} {tx('đ', 'pts')}
                    </strong>
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {tx('Trung bình:', 'Average:')}{' '}
                    <strong className="font-mono text-blue-700 dark:text-sky-400">
                      {formatScoreVi(averageAttemptScore)} {tx('đ', 'pts')}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sortedAttempts.map((attempt, idx) => {
                  const isActive = attempt.id === submission.id;
                  const attemptRank = classifyAcademicRankTT22(attempt.totalScore);
                  const isBest =
                    Math.abs(attempt.totalScore - highestAttemptScore) < 0.001;
                  const partFragments: string[] = [];
                  if (attempt.part1Total > 0) {
                    partFragments.push(`PI: ${formatScoreVi(attempt.part1Score)}`);
                  }
                  if (attempt.part2TotalStatements > 0) {
                    partFragments.push(`PII: ${formatScoreVi(attempt.part2Score)}`);
                  }
                  if (attempt.part3Total > 0) {
                    partFragments.push(`PIII: ${formatScoreVi(attempt.part3Score)}`);
                  }

                  return (
                    <button
                      key={attempt.id}
                      type="button"
                      onClick={() => onSelectSubmission?.(attempt)}
                      aria-pressed={isActive}
                      className={`group flex w-full cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-[border-color,box-shadow,background-color,transform] duration-200 hover:-translate-y-0.5 ${
                        isActive
                          ? 'border-blue-500/80 bg-gradient-to-br from-blue-50/85 via-indigo-50/45 to-white ring-2 ring-blue-500/20 shadow-[0_8px_18px_-10px_rgba(0,87,255,0.35)] dark:border-sky-400/70 dark:from-blue-950/55 dark:via-indigo-950/35 dark:to-[#0A1638] dark:ring-sky-400/25'
                          : isBest
                            ? 'border-emerald-200/85 bg-gradient-to-br from-emerald-50/50 to-white hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/25 dark:to-[#0A1638] dark:hover:border-emerald-500/60'
                            : 'border-indigo-100/90 bg-slate-50/60 hover:border-blue-300/80 hover:bg-white hover:shadow-[0_8px_20px_-10px_rgba(15,23,42,0.1)] dark:border-[#1B3A82] dark:bg-[#081331]/80 dark:hover:border-sky-500/50 dark:hover:bg-[#0D1E4B]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-display text-xs font-bold ${
                              isActive
                                ? 'text-[#0057FF] dark:text-[#22D3EE]'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {tx(`Lần ${idx + 1}`, `Attempt ${idx + 1}`)}
                          </span>
                          {isActive ? (
                            <span className="text-[11px] font-semibold text-[#0057FF] dark:text-[#22D3EE]">
                              · {tx('Đang xem', 'Viewing')}
                            </span>
                          ) : isBest ? (
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              · {tx('Cao nhất', 'Best')}
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {localizeAcademicRank(attemptRank.label, language)}
                        </span>
                      </div>

                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <span className="font-mono text-xl font-extrabold text-blue-700 tabular-nums dark:text-sky-300">
                          {formatScoreVi(attempt.totalScore)} {tx('đ', 'pts')}
                        </span>
                        {partFragments.length > 0 && (
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {partFragments.join(' · ')}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-indigo-100/70 pt-2 text-[11px] text-slate-500 tabular-nums dark:border-[#1B3A82] dark:text-slate-400">
                        <span className="font-mono">
                          {formatSubmittedTimestamp(attempt.submittedAt)}
                        </span>
                        <span className="font-mono">
                          {formatDurationMMSS(attempt.elapsedSeconds)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Proctoring Incident Log if any */}
          {submission.violations.length > 0 && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/85 p-4 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold">
                {tx('Nhật ký giám sát phòng thi', 'Proctoring Incident Log')} ({submission.violations.length} {tx('sự kiện', 'events')})
              </p>
              <ul className="mt-2 space-y-1">
                {submission.violations.map((v, i) => (
                  <li key={i} className="font-mono tabular-nums">
                    [{new Date(v.timestamp).toLocaleTimeString(language === 'en' ? 'en-US' : 'vi-VN')}] {v.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Detailed Question-by-Question Review */}
      {showSolutions && (
        <section className="classroom-section-card classroom-stagger-2 relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white shadow-md shadow-indigo-950/[0.04] hover:border-indigo-200 dark:border-[#1B3A82] dark:bg-[#0A1638] dark:shadow-none dark:hover:border-sky-500/45">
          <div
            aria-hidden="true"
            className={`h-1 w-full shrink-0 bg-gradient-to-r ${MODULE_ACCENTS.results.gradientBar}`}
          />
          <div className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100/80 pb-4 dark:border-[#1B3A82]">
              <div className="flex items-start gap-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.results.iconBg}`}>
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {tx('Chi tiết bài làm & Đáp án giải thích', 'Detailed Review & Explanations')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {tx(
                      'Đối chiếu câu trả lời của bạn với đáp án chuẩn và lời giải chi tiết từng phần.',
                      'Compare your answers with the answer key and detailed explanations per section.',
                    )}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                {totalReviewedQuestions} {tx('câu hỏi', 'questions')}
              </span>
            </div>

            <div className="mt-5 space-y-6">

          {/* Part I Review */}
          {submission.variantSnapshot.part1.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#0057FF] to-[#0EA5E9] font-mono text-[11px] font-bold text-white shadow-sm">
                  I
                </span>
                <h3 className="text-sm font-bold text-blue-800 dark:text-sky-300">
                  {tx('Phần I. Trắc nghiệm nhiều lựa chọn', 'Part I. Multiple Choice')}
                </h3>
              </div>
              {submission.variantSnapshot.part1.map((q, idx) => {
                const userChoice = submission.answers.part1[q.id];
                const res = resultMap.get(q.id);
                const isCorrect = res?.isFullyCorrect;

                return (
                  <article
                    key={q.id}
                    style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                    className={`exam-question-card rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-12px_rgba(15,23,42,0.12)] ${
                      isCorrect
                        ? 'border-emerald-200/85 bg-gradient-to-br from-emerald-50/40 via-white to-white hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/25 dark:via-[#0A1638] dark:to-[#0A1638]'
                        : 'border-rose-200/85 bg-gradient-to-br from-rose-50/35 via-white to-white hover:border-rose-300 dark:border-rose-800/50 dark:from-rose-950/25 dark:via-[#0A1638] dark:to-[#0A1638]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {tx('Câu', 'Question')} {idx + 1} · {q.topic} · {localizeCognitiveLevel(q.level, language)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        {isCorrect
                          ? `${tx('Đúng', 'Correct')} (+${formatScoreVi(res?.earned ?? 0)}${tx('đ', ' pts')})`
                          : tx('Sai (0,00đ)', 'Incorrect (0.00 pts)')}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {q.prompt}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {q.options.map((opt, oIdx) => {
                        const isRightAns = q.correctOptionIndex === oIdx;
                        const isUserAns = userChoice === oIdx;
                        let style =
                          'border-slate-200 bg-white text-slate-700 dark:border-[#1B3A82] dark:bg-[#081331]/80 dark:text-slate-300';
                        if (isRightAns) {
                          style =
                            'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold dark:border-emerald-600 dark:bg-emerald-950/55 dark:text-emerald-200';
                        } else if (isUserAns && !isRightAns) {
                          style =
                            'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/45 dark:text-rose-200';
                        }

                        return (
                          <div
                            key={oIdx}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-transform duration-150 hover:-translate-y-0.5 ${style}`}
                          >
                            <span className="flex min-w-0 items-start gap-2 leading-snug">
                              <strong className="shrink-0 font-mono">
                                {OPTION_LETTERS[oIdx]}.
                              </strong>
                              <span className="min-w-0 break-words">{opt}</span>
                            </span>
                            {isRightAns && (
                              <span className="shrink-0 font-semibold text-emerald-700 dark:text-emerald-400">
                                {tx('Đáp án đúng', 'Correct answer')}
                              </span>
                            )}
                            {isUserAns && !isRightAns && (
                              <span className="shrink-0 font-semibold text-rose-600 dark:text-rose-400">
                                {tx('Bạn chọn', 'Your pick')}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-3 rounded-xl border border-indigo-100/80 bg-indigo-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-[#1B3A82] dark:bg-[#0D1E4B]/70 dark:text-slate-200">
                      <strong className="text-indigo-800 dark:text-sky-300">{tx('Lời giải:', 'Explanation:')}</strong> {q.explanation}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {/* Part II Review */}
          {submission.variantSnapshot.part2.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#0D9488] to-[#10B981] font-mono text-[11px] font-bold text-white shadow-sm">
                  II
                </span>
                <h3 className="text-sm font-bold text-teal-800 dark:text-teal-300">
                  {tx(
                    'Phần II. Trắc nghiệm Đúng/Sai (Chấm lũy tiến 0,10 · 0,25 · 0,50 · 1,00)',
                    'Part II. True/False (Progressive 0.10 · 0.25 · 0.50 · 1.00)',
                  )}
                </h3>
              </div>
              {submission.variantSnapshot.part2.map((q, idx) => {
                const userStmts = submission.answers.part2[q.id] ?? {};
                const res = resultMap.get(q.id);
                const correctCount = res?.correctStatementsCount ?? 0;
                const earned = res?.earned ?? scorePart2Question(correctCount, 1.0);

                return (
                  <article
                    key={q.id}
                    style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                    className="exam-question-card rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/35 via-white to-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-[0_10px_22px_-12px_rgba(13,148,136,0.16)] dark:border-teal-800/50 dark:from-teal-950/20 dark:via-[#0A1638] dark:to-[#0A1638] dark:shadow-none dark:hover:border-teal-500/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {tx('Câu', 'Question')} {idx + 1} ({tx('Phần II', 'Part II')}) · {q.topic} · {localizeCognitiveLevel(q.level, language)}
                      </span>
                      <span className="font-mono font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                        {tx('Đúng', 'Correct')} {correctCount}/4 {tx('ý', 'items')} (+{formatScoreVi(earned)}{tx('đ', ' pts')})
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {q.prompt}
                    </p>

                    <div className="mt-3 divide-y divide-teal-100/80 rounded-xl border border-teal-200/70 bg-white/80 dark:divide-[#1B3A82] dark:border-[#1B3A82] dark:bg-[#081331]/80">
                      {(q.statements ?? []).map((stmt) => {
                        const userPick = userStmts[stmt.id];
                        const isMatch = userPick !== undefined && userPick === stmt.isTrue;
                        return (
                          <div
                            key={stmt.id}
                            className="exam-stmt-row flex flex-col justify-between gap-2 px-3.5 py-2.5 text-xs hover:bg-teal-50/40 sm:flex-row sm:items-center dark:hover:bg-[#0D1E4B]"
                          >
                            <span className="text-slate-800 dark:text-slate-200">
                              <strong className="mr-1.5 font-mono text-teal-700 dark:text-teal-300">{stmt.id})</strong>
                              {stmt.text}
                            </span>
                            <div className="flex shrink-0 items-center gap-3 font-mono">
                              <span className="text-slate-600 dark:text-slate-400">
                                {tx('Bạn chọn:', 'Yours:')}{' '}
                                <strong className="text-slate-800 dark:text-slate-200">
                                  {userPick === undefined
                                    ? tx('Bỏ trống', 'Blank')
                                    : userPick
                                      ? tx('Đúng', 'True')
                                      : tx('Sai', 'False')}
                                </strong>
                              </span>
                              <span className="text-slate-900 dark:text-slate-100">
                                {tx('Đáp án:', 'Key:')}{' '}
                                <strong>
                                  {stmt.isTrue ? tx('Đúng', 'True') : tx('Sai', 'False')}
                                </strong>
                              </span>
                              {isMatch ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <XCircle className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="mt-3 rounded-xl border border-teal-100/80 bg-teal-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-teal-800/50 dark:bg-teal-950/30 dark:text-slate-200">
                      <strong className="text-teal-800 dark:text-teal-300">{tx('Giải thích chi tiết:', 'Detailed explanation:')}</strong>{' '}
                      {resolvePart2Explanation(q.statements, q.explanation)}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {/* Part III Review */}
          {submission.variantSnapshot.part3.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#6D28D9] to-[#A855F7] font-mono text-[11px] font-bold text-white shadow-sm">
                  III
                </span>
                <h3 className="text-sm font-bold text-violet-800 dark:text-violet-300">
                  {tx('Phần III. Trắc nghiệm trả lời ngắn', 'Part III. Short Answer')}
                </h3>
              </div>
              {submission.variantSnapshot.part3.map((q, idx) => {
                const userAns = submission.answers.part3[q.id] ?? '';
                const res = resultMap.get(q.id);
                const isCorrect =
                  res?.isFullyCorrect ??
                  isShortAnswerCorrect(userAns, q.shortAnswer, q.acceptedAnswers);

                return (
                  <article
                    key={q.id}
                    style={{ animationDelay: `${Math.min(idx, 8) * 28}ms` }}
                    className={`exam-question-card rounded-2xl border p-5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] hover:-translate-y-0.5 hover:shadow-[0_10px_22px_-12px_rgba(15,23,42,0.12)] ${
                      isCorrect
                        ? 'border-emerald-200/85 bg-gradient-to-br from-emerald-50/40 via-white to-white hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/25 dark:via-[#0A1638] dark:to-[#0A1638]'
                        : 'border-violet-200/85 bg-gradient-to-br from-violet-50/35 via-white to-white hover:border-violet-300 dark:border-violet-800/50 dark:from-violet-950/25 dark:via-[#0A1638] dark:to-[#0A1638]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {tx('Câu', 'Question')} {idx + 1} ({tx('Phần III', 'Part III')}) · {q.topic} · {localizeCognitiveLevel(q.level, language)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        {isCorrect
                          ? `${tx('Chính xác', 'Correct')} (+${formatScoreVi(res?.earned ?? 0)}${tx('đ', ' pts')})`
                          : tx('Chưa đúng (0,00đ)', 'Incorrect (0.00 pts)')}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      {q.prompt}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-2 dark:border-[#1B3A82] dark:bg-[#081331]">
                        <span className="text-slate-600 dark:text-slate-400">
                          {tx('Câu trả lời của bạn:', 'Your answer:')}{' '}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                          {userAns || tx('(Bỏ trống)', '(Blank)')}
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 dark:border-emerald-700/60 dark:bg-emerald-950/45">
                        <span className="text-emerald-800 dark:text-emerald-300">
                          {tx('Đáp án chuẩn:', 'Expected answer:')}{' '}
                        </span>
                        <span className="font-mono font-bold text-emerald-900 dark:text-emerald-200">
                          {q.shortAnswer}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 rounded-xl border border-violet-100/80 bg-violet-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-violet-800/50 dark:bg-violet-950/30 dark:text-slate-200">
                      <strong className="text-violet-800 dark:text-violet-300">{tx('Lời giải:', 'Explanation:')}</strong> {q.explanation}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
            </div>
          </div>
        </section>
      )}
      {actionLogOpen && (
        <ActionLogModal
          submission={submission}
          onClose={() => setActionLogOpen(false)}
        />
      )}
    </div>
  );
}

