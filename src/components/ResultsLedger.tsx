import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BellRing,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Loader2,
  Pause,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  Exam,
  ExamSubmission,
  Question,
  TeacherAlert,
  UserAccount,
  UserRole,
} from '../types/exam';
import {
  classifyAcademicRankTT22,
  formatDurationMMSS,
  formatGradeLabel,
  formatScoreVi,
  getSubjectMeta,
  normalizeClassName,
  roundScore,
} from '../utils/scoring2025';
import {
  localizeAcademicRank,
  localizeGradeText,
  localizeSubjectName,
  useLanguage,
} from '../utils/i18n';
import { listAccountsSync, subscribeAccounts } from '../utils/authStore';
import {
  buildExamExcelFilename,
  cleanExcelText,
  exportExamHistoryToExcel,
  getSubmissionStudentIdentityKey,
  numberExamAttemptsAndFilter,
  resolveSubmissionClassName,
  resolveSubmissionSchoolName,
} from '../utils/excelHistoryExport';
import { ActionLogModal } from './ActionLogModal';
import { PrintableResultsModal } from './PrintableResultsModal';
import { getSubjectTheme, MODULE_ACCENTS } from '../utils/themeColors';

function parseExcelAttemptFilter(
  raw: string,
): { mode: 'all' } | { mode: 'number'; value: number } | { mode: 'invalid' } {
  const trimmed = cleanExcelText(raw).toLowerCase();
  if (!trimmed || trimmed === 'tất cả' || trimmed === 'tat ca' || trimmed === 'all') {
    return { mode: 'all' };
  }
  if (/^\d+$/.test(trimmed)) {
    const parsed = Number.parseInt(trimmed, 10);
    if (parsed >= 1) {
      return { mode: 'number', value: parsed };
    }
  }
  return { mode: 'invalid' };
}

function normalizeLookupText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase();
}

interface ResultsLedgerProps {
  submissions: ExamSubmission[];
  exams: Exam[];
  questions?: Question[];
  role?: UserRole;
  currentUser?: UserAccount | null;
  isDark: boolean;
  alerts?: TeacherAlert[];
  focusAlert?: { sbd: string; nonce: number } | null;
  initialFilter?: { examId?: string; className?: string; nonce: number } | null;
  onMarkAlertRead?: (id: string) => void;
  onViewSubmission: (sub: ExamSubmission) => void;
  onBack?: (classId?: string, examId?: string) => void;
}

type ChartMode = 'histogram' | 'rank_tt22' | 'part_mastery';

const SCORE_BANDS = [
  { label: '< 3,5', min: 0, max: 3.499, color: '#DC2626', statusText: 'Chưa đạt' },
  { label: '3,5 – 4,9', min: 3.5, max: 4.999, color: '#D97706', statusText: 'Chưa đạt' },
  { label: '5,0 – 6,4', min: 5.0, max: 6.499, color: '#0284C7', statusText: 'Đạt' },
  { label: '6,5 – 7,9', min: 6.5, max: 7.999, color: '#1D4ED8', statusText: 'Khá' },
  { label: '8,0 – 8,9', min: 8.0, max: 8.999, color: '#059669', statusText: 'Tốt' },
  { label: '9,0 – 10', min: 9.0, max: 10.01, color: '#047857', statusText: 'Tốt' },
];

interface ChartTooltipPayloadItem {
  value?: number;
  name?: string;
  payload?: {
    label?: string;
    statusText?: string;
    count?: number;
    percent?: number;
    color?: string;
    avgPct?: number;
    avgEarned?: number;
    avgMax?: number;
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<ChartTooltipPayloadItem>;
}

function HistogramTooltip({ active, payload }: CustomTooltipProps) {
  const { language, tx } = useLanguage();
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-indigo-100 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-sm dark:border-[#1B3A82] dark:bg-[#0A1638]/95">
      <p className="font-display font-bold text-slate-900 dark:text-slate-50">
        {tx('Khoảng điểm', 'Score band')} {item.label} ({localizeAcademicRank(item.statusText ?? '', language)})
      </p>
      <p className="mt-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
        {tx('Số lượng:', 'Count:')} <strong>{item.count}</strong> {tx('thí sinh', 'candidates')} ({item.percent}%)
      </p>
    </div>
  );
}

function RankTooltip({ active, payload }: CustomTooltipProps) {
  const { tx } = useLanguage();
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-indigo-100 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-sm dark:border-[#1B3A82] dark:bg-[#0A1638]/95">
      <p className="font-display font-bold text-slate-900 dark:text-slate-50">
        {tx('Xếp loại:', 'Rank:')} {item.label}
      </p>
      <p className="mt-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
        {item.count} {tx('bài', 'submissions')} ({item.percent}%)
      </p>
    </div>
  );
}

function PartMasteryTooltip({ active, payload }: CustomTooltipProps) {
  const { tx } = useLanguage();
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-indigo-100 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-sm dark:border-[#1B3A82] dark:bg-[#0A1638]/95">
      <p className="font-display font-bold text-slate-900 dark:text-slate-50">{item.label}</p>
      <p className="mt-1 font-mono text-slate-700 tabular-nums dark:text-slate-300">
        {tx('Tỷ lệ đạt trung bình:', 'Average accuracy:')} <strong>{item.avgPct}%</strong>
      </p>
      <p className="mt-0.5 font-mono text-slate-500 tabular-nums dark:text-slate-400">
        {tx('Điểm TB:', 'Avg score:')} {formatScoreVi(item.avgEarned ?? 0)} / {formatScoreVi(item.avgMax ?? 0)}{tx('đ', ' pts')}
      </p>
    </div>
  );
}

function pickDefaultExamId(examList: Exam[], subs: ExamSubmission[]): string {
  if (examList.length === 0) return '';
  const validIds = new Set(examList.map((e) => e.id));
  let latestSub: ExamSubmission | null = null;
  let latestTs = -1;
  for (const s of subs) {
    if (!validIds.has(s.examId)) continue;
    const ts = new Date(s.submittedAt).getTime();
    if (!latestSub || ts > latestTs) {
      latestSub = s;
      latestTs = ts;
    }
  }
  if (latestSub) return latestSub.examId;
  return examList[0]?.id ?? '';
}

export function ResultsLedger({
  submissions,
  exams,
  questions = [],
  role = 'teacher',
  currentUser = null,
  isDark,
  alerts = [],
  focusAlert = null,
  initialFilter = null,
  onMarkAlertRead,
  onViewSubmission,
  onBack,
}: ResultsLedgerProps) {
  const { language, tx } = useLanguage();
  const isStudent = (currentUser?.role ?? role) === 'student';
  const chartColors = {
    grid: isDark ? '#1B3A82' : '#E0E7FF',
    axisLine: isDark ? '#2B4C9B' : '#C7D2FE',
    tick: isDark ? '#94A3B8' : '#475569',
    tickStrong: isDark ? '#E2E8F0' : '#0F172A',
    cursorFill: isDark ? 'rgba(30, 58, 138, 0.35)' : 'rgba(224, 231, 255, 0.55)',
  };
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState<string>(
    () => initialFilter?.examId ?? pickDefaultExamId(exams, submissions),
  );
  const [classFilter, setClassFilter] = useState(() =>
    initialFilter?.className ? normalizeClassName(initialFilter.className) : 'all',
  );
  const [integrityFilter, setIntegrityFilter] = useState<
    'all' | 'alerts' | 'pauses' | 'clean'
  >('all');
  const [attemptFilter, setAttemptFilter] = useState<string>('all');
  const [chartMode, setChartMode] = useState<ChartMode>('histogram');
  const [showAnalyticsPanel, setShowAnalyticsPanel] = useState(true);
  const [printReportOpen, setPrintReportOpen] = useState(false);
  const [selectedLogSubmission, setSelectedLogSubmission] = useState<ExamSubmission | null>(null);
  const [accounts, setAccounts] = useState<UserAccount[]>(() => listAccountsSync());
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [exportExamId, setExportExamId] = useState('');
  const [exportExamTitle, setExportExamTitle] = useState('');
  const [exportClassQuery, setExportClassQuery] = useState('');
  const [exportSchoolQuery, setExportSchoolQuery] = useState('');
  const [exportSessionLabel, setExportSessionLabel] = useState('1');
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [excelExportError, setExcelExportError] = useState<string | null>(null);

  useEffect(() => subscribeAccounts(setAccounts), []);

  useEffect(() => {
    if (!focusAlert) return;
    setSearch(focusAlert.sbd);
    setClassFilter('all');
    setIntegrityFilter('all');
    setAttemptFilter('all');
    const matched = submissions.find(
      (s) => s.studentSbd.toLowerCase() === focusAlert.sbd.toLowerCase(),
    );
    if (matched) {
      setExamFilter(matched.examId);
      setSelectedLogSubmission(matched);
    } else {
      const alertMatch = alerts.find(
        (a) => a.studentSbd.toLowerCase() === focusAlert.sbd.toLowerCase(),
      );
      if (alertMatch?.examId) {
        setExamFilter(alertMatch.examId);
      }
    }
  }, [focusAlert, submissions, alerts]);

  useEffect(() => {
    if (!initialFilter) return;
    setSearch('');
    setIntegrityFilter('all');
    setAttemptFilter('all');
    setClassFilter(initialFilter.className ? normalizeClassName(initialFilter.className) : 'all');
    if (initialFilter.examId) {
      setExamFilter(initialFilter.examId);
    }
  }, [initialFilter]);

  const examMap = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams]);

  const effectiveExamId = useMemo(() => {
    if (exams.some((e) => e.id === examFilter)) {
      return examFilter;
    }
    return pickDefaultExamId(exams, submissions);
  }, [examFilter, exams, submissions]);

  const selectedExam = useMemo(
    () => (effectiveExamId ? examMap.get(effectiveExamId) ?? null : null),
    [effectiveExamId, examMap],
  );

  const examSubmissions = useMemo(
    () =>
      effectiveExamId
        ? submissions.filter((s) => s.examId === effectiveExamId)
        : submissions,
    [effectiveExamId, submissions],
  );

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const { attemptBySubmissionId, maxAttemptCount } = useMemo(() => {
    const byStudent = new Map<string, ExamSubmission[]>();
    for (const sub of examSubmissions) {
      const key = getSubmissionStudentIdentityKey(sub, accountMap);
      const list = byStudent.get(key);
      if (list) {
        list.push(sub);
      } else {
        byStudent.set(key, [sub]);
      }
    }

    const metaMap = new Map<string, { attemptNumber: number; totalAttempts: number }>();
    let maxCount = 0;
    for (const list of byStudent.values()) {
      const sorted = [...list].sort((a, b) => {
        const ta = new Date(a.submittedAt).getTime();
        const tb = new Date(b.submittedAt).getTime();
        if (ta !== tb) return ta - tb;
        return a.id.localeCompare(b.id);
      });
      const total = sorted.length;
      if (total > maxCount) maxCount = total;
      sorted.forEach((sub, idx) => {
        metaMap.set(sub.id, { attemptNumber: idx + 1, totalAttempts: total });
      });
    }
    return { attemptBySubmissionId: metaMap, maxAttemptCount: maxCount };
  }, [examSubmissions, accountMap]);

  const hasMultipleAttempts = maxAttemptCount > 1;
  const effectiveAttemptFilter =
    hasMultipleAttempts &&
    attemptFilter !== 'all' &&
    Number.isInteger(Number(attemptFilter)) &&
    Number(attemptFilter) >= 1 &&
    Number(attemptFilter) <= maxAttemptCount
      ? attemptFilter
      : 'all';

  useEffect(() => {
    setAttemptFilter('all');
  }, [effectiveExamId]);

  const filtered = useMemo(() => {
    const rawQ = search.trim().toLowerCase();
    const normQ = normalizeLookupText(search);
    const hasDiacritics = rawQ !== normQ;
    const targetAttempt =
      effectiveAttemptFilter !== 'all' ? Number.parseInt(effectiveAttemptFilter, 10) : null;

    return examSubmissions.filter((s) => {
      if (
        classFilter !== 'all' &&
        normalizeClassName(s.studentClass) !== normalizeClassName(classFilter)
      ) {
        return false;
      }
      if (targetAttempt !== null) {
        const attemptNum = attemptBySubmissionId.get(s.id)?.attemptNumber;
        if (attemptNum !== targetAttempt) return false;
      }
      const logs = s.actionLogs ?? [];
      const hasPauses = logs.some((l) => l.type === 'paused_exam');
      const hasAlerts =
        s.violations.length > 0 ||
        logs.some((l) => l.type === 'fullscreen_exited' || l.type === 'network_offline');
      if (integrityFilter === 'alerts' && !hasAlerts) return false;
      if (integrityFilter === 'pauses' && !hasPauses) return false;
      if (integrityFilter === 'clean' && (hasAlerts || hasPauses)) return false;
      if (rawQ) {
        if (hasDiacritics) {
          const matchesRaw =
            s.studentName.toLowerCase().includes(rawQ) ||
            s.studentSbd.toLowerCase().includes(rawQ);
          if (!matchesRaw) return false;
        } else {
          const matchesNorm =
            normalizeLookupText(s.studentName).includes(normQ) ||
            normalizeLookupText(s.studentSbd).includes(normQ);
          if (!matchesNorm) return false;
        }
      }
      return true;
    });
  }, [
    examSubmissions,
    classFilter,
    integrityFilter,
    search,
    effectiveAttemptFilter,
    attemptBySubmissionId,
  ]);

  const unreadAlerts = useMemo(
    () =>
      alerts.filter(
        (a) => !a.read && (!effectiveExamId || a.examId === effectiveExamId),
      ),
    [alerts, effectiveExamId],
  );

  const analytics = useMemo(() => {
    const n = filtered.length;
    if (n === 0) {
      return {
        avg: 0,
        highest: 0,
        passRate: 0,
        bands: SCORE_BANDS.map((b) => ({ ...b, count: 0, percent: 0 })),
        rankData: [
          { label: tx('Tốt (≥ 8,0)', 'Good (≥ 8.0)'), count: 0, percent: 0, color: '#059669' },
          { label: tx('Khá (6,5–7,9)', 'Fair (6.5–7.9)'), count: 0, percent: 0, color: '#1D4ED8' },
          { label: tx('Đạt (5,0–6,4)', 'Pass (5.0–6.4)'), count: 0, percent: 0, color: '#0284C7' },
          { label: tx('Chưa đạt (< 5,0)', 'Below pass (< 5.0)'), count: 0, percent: 0, color: '#DC2626' },
        ],
        partData: [
          { label: tx('Phần I · Nhiều lựa chọn', 'Part I · Multiple Choice'), avgPct: 0, avgEarned: 0, avgMax: 0, color: '#1D4ED8' },
          { label: tx('Phần II · Đúng/Sai lũy tiến', 'Part II · True/False Scaled'), avgPct: 0, avgEarned: 0, avgMax: 0, color: '#0284C7' },
          { label: tx('Phần III · Trả lời ngắn', 'Part III · Short Answer'), avgPct: 0, avgEarned: 0, avgMax: 0, color: '#059669' },
        ],
      };
    }

    const total = filtered.reduce((acc, s) => acc + s.totalScore, 0);
    const highest = Math.max(...filtered.map((s) => s.totalScore));
    const passed = filtered.filter((s) => s.totalScore >= 5.0).length;

    const bands = SCORE_BANDS.map((b) => {
      const count = filtered.filter((s) => s.totalScore >= b.min && s.totalScore <= b.max).length;
      return {
        ...b,
        count,
        percent: Math.round((count / n) * 100),
      };
    });

    const totCount = filtered.filter((s) => s.totalScore >= 8.0).length;
    const khaCount = filtered.filter((s) => s.totalScore >= 6.5 && s.totalScore < 8.0).length;
    const datCount = filtered.filter((s) => s.totalScore >= 5.0 && s.totalScore < 6.5).length;
    const chuaDatCount = filtered.filter((s) => s.totalScore < 5.0).length;

    const rankData = [
      { label: tx('Tốt (≥ 8,0)', 'Good (≥ 8.0)'), count: totCount, percent: Math.round((totCount / n) * 100), color: '#059669' },
      { label: tx('Khá (6,5–7,9)', 'Fair (6.5–7.9)'), count: khaCount, percent: Math.round((khaCount / n) * 100), color: '#1D4ED8' },
      { label: tx('Đạt (5,0–6,4)', 'Pass (5.0–6.4)'), count: datCount, percent: Math.round((datCount / n) * 100), color: '#0284C7' },
      { label: tx('Chưa đạt (< 5,0)', 'Below pass (< 5.0)'), count: chuaDatCount, percent: Math.round((chuaDatCount / n) * 100), color: '#DC2626' },
    ];

    let p1EarnedSum = 0;
    let p1MaxSum = 0;
    let p2EarnedSum = 0;
    let p2MaxSum = 0;
    let p3EarnedSum = 0;
    let p3MaxSum = 0;

    for (const sub of filtered) {
      const ex = examMap.get(sub.examId);
      const p1Unit = ex?.part1PointPerQ ?? 0.25;
      const p2Unit = ex?.part2PointMaxPerQ ?? 1.0;
      const p3Unit = ex?.part3PointPerQ ?? 0.5;

      p1EarnedSum += sub.part1Score;
      p1MaxSum += sub.part1Total * p1Unit;
      p2EarnedSum += sub.part2Score;
      p2MaxSum += (sub.part2TotalStatements / 4) * p2Unit;
      p3EarnedSum += sub.part3Score;
      p3MaxSum += sub.part3Total * p3Unit;
    }

    const partData = [
      {
        label: tx('Phần I · Nhiều lựa chọn', 'Part I · Multiple Choice'),
        avgPct: p1MaxSum > 0 ? Math.round((p1EarnedSum / p1MaxSum) * 100) : 0,
        avgEarned: roundScore(p1EarnedSum / n),
        avgMax: roundScore(p1MaxSum / n),
        color: '#1D4ED8',
      },
      {
        label: tx('Phần II · Đúng/Sai lũy tiến', 'Part II · True/False Scaled'),
        avgPct: p2MaxSum > 0 ? Math.round((p2EarnedSum / p2MaxSum) * 100) : 0,
        avgEarned: roundScore(p2EarnedSum / n),
        avgMax: roundScore(p2MaxSum / n),
        color: '#0284C7',
      },
      {
        label: tx('Phần III · Trả lời ngắn', 'Part III · Short Answer'),
        avgPct: p3MaxSum > 0 ? Math.round((p3EarnedSum / p3MaxSum) * 100) : 0,
        avgEarned: roundScore(p3EarnedSum / n),
        avgMax: roundScore(p3MaxSum / n),
        color: '#059669',
      },
    ];

    return {
      avg: total / n,
      highest,
      passRate: Math.round((passed / n) * 100),
      bands,
      rankData,
      partData,
    };
  }, [filtered, examMap, language]);

  const activeExamLabel = useMemo(() => {
    if (selectedExam) return selectedExam.title;
    return tx('Chưa chọn bài thi', 'No exam selected');
  }, [selectedExam, tx]);

  const activeClassLabel =
    classFilter === 'all' ? tx('Tất cả các lớp', 'All classes') : tx(`Lớp ${classFilter}`, `Class ${classFilter}`);

  const selectedExportExam = useMemo(
    () => exams.find((e) => e.id === exportExamId) ?? exams[0] ?? null,
    [exams, exportExamId],
  );

  const parsedExportAttempt = useMemo(
    () => parseExcelAttemptFilter(exportSessionLabel),
    [exportSessionLabel],
  );

  const exportSessionToken =
    parsedExportAttempt.mode === 'number'
      ? String(parsedExportAttempt.value)
      : parsedExportAttempt.mode === 'all'
        ? 'ALL'
        : '0';

  const exportMatchedSubmissions = useMemo(() => {
    if (!selectedExportExam) return [];
    if (parsedExportAttempt.mode === 'invalid') return [];
    const examSubs = submissions.filter((s) => s.examId === selectedExportExam.id);
    const attemptScoped = numberExamAttemptsAndFilter(
      examSubs,
      accountMap,
      parsedExportAttempt.mode === 'number' ? parsedExportAttempt.value : null,
    ).map((item) => item.submission);

    const normalizedClassQuery = normalizeClassName(cleanExcelText(exportClassQuery));
    const normalizedSchoolQuery = cleanExcelText(exportSchoolQuery).toLowerCase();

    return attemptScoped.filter((s) => {
      if (normalizedClassQuery) {
        const resolvedClass = normalizeClassName(resolveSubmissionClassName(s, accountMap));
        if (!resolvedClass.includes(normalizedClassQuery)) {
          return false;
        }
      }
      if (normalizedSchoolQuery) {
        const resolvedSchool = resolveSubmissionSchoolName(s, accountMap).toLowerCase();
        if (!resolvedSchool.includes(normalizedSchoolQuery)) {
          return false;
        }
      }
      return true;
    });
  }, [
    accountMap,
    exportClassQuery,
    exportSchoolQuery,
    parsedExportAttempt,
    selectedExportExam,
    submissions,
  ]);

  const handleOpenExcelModal = () => {
    if (isStudent) return;
    const defaultExam =
      selectedExam ??
      exams.find((e) => submissions.some((s) => s.examId === e.id)) ??
      exams[0];
    setExportExamId(defaultExam?.id ?? '');
    setExportExamTitle(defaultExam?.title ?? '');
    setExportClassQuery(classFilter === 'all' ? '' : classFilter);
    setExportSchoolQuery('');
    setExportSessionLabel('1');
    setExcelExportError(null);
    setExcelModalOpen(true);
  };

  const handleConfirmExcelExport = async () => {
    if (isStudent || isExportingExcel) return;
    if (!selectedExportExam) {
      setExcelExportError(tx('Vui lòng chọn bài thi cần xuất.', 'Please select an exam to export.'));
      return;
    }
    if (exportMatchedSubmissions.length === 0) {
      setExcelExportError(tx('Không có bài làm nào khớp bộ lọc', 'No attempts match the current filter'));
      return;
    }
    const effectiveTitle = cleanExcelText(exportExamTitle) || selectedExportExam.title;
    setExcelExportError(null);
    setIsExportingExcel(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      await exportExamHistoryToExcel({
        exam: selectedExportExam,
        submissions: exportMatchedSubmissions,
        questions,
        accounts,
        sessionLabel: exportSessionToken,
        customTitle: effectiveTitle,
        attemptNumber: parsedExportAttempt.mode === 'number' ? parsedExportAttempt.value : null,
      });
      setExcelModalOpen(false);
    } catch (err) {
      setExcelExportError(
        err instanceof Error
          ? err.message
          : tx('Không thể xuất file Excel. Vui lòng thử lại.', 'Failed to export Excel file.'),
      );
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <>
      <div className={`mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 ${printReportOpen ? 'no-print' : ''}`}>
        {onBack && (
          <div className="mb-4 flex items-center">
            <button
              type="button"
              onClick={() => onBack(selectedExam?.privateClassId, selectedExam?.id)}
              className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-indigo-50/60 hover:text-blue-700 dark:border-[#1B3A82] dark:bg-[#0A1638] dark:text-slate-200 dark:hover:border-sky-500/60 dark:hover:bg-[#0D1E4B] dark:hover:text-sky-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{tx('Quay lại', 'Back')}</span>
            </button>
          </div>
        )}

        <div className="relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white p-6 shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
          <div
            className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
              selectedExam ? getSubjectTheme(selectedExam.subject).gradientBar : MODULE_ACCENTS.results.gradientBar
            }`}
          />
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <p
                className={`text-xs font-semibold ${
                  selectedExam ? getSubjectTheme(selectedExam.subject).accentText : MODULE_ACCENTS.results.accentText
                }`}
              >
                {selectedExam
                  ? `${isStudent ? tx('Kết quả bài thi của tôi', 'My Exam Result') : tx('Bảng điểm bài thi', 'Exam Score Ledger')} · ${tx('Mã phòng', 'Room')} ${selectedExam.roomCode}`
                  : isStudent
                    ? tx('Hồ sơ điểm số & Lịch sử làm bài cá nhân', 'Score Profile & Personal Attempt History')
                    : tx('Thống kê phổ điểm & Nhật ký giám sát phòng thi', 'Score Distribution & Proctoring Logs')}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {selectedExam
                  ? selectedExam.title
                  : isStudent
                    ? tx('Lịch sử bài thi & Kết quả của tôi', 'My Exam History & Results')
                    : tx('Bảng điểm & Kết quả thi trực tuyến', 'Online Exam Ledger & Results')}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {selectedExam
                  ? `${localizeSubjectName(selectedExam.subject, getSubjectMeta(selectedExam.subject).name, language)} · ${localizeGradeText(formatGradeLabel(selectedExam.grade), language)} · ${examSubmissions.length} ${tx('bài nộp thuộc bài thi này', 'submissions for this exam')}`
                  : isStudent
                    ? currentUser
                      ? tx(
                          `Chỉ hiển thị các bài thi do tài khoản ${currentUser.fullName} (SBD ${currentUser.studentSbd ?? '—'}) đã nộp.`,
                          `Showing only exams submitted by ${currentUser.fullName} (ID ${currentUser.studentSbd ?? '—'}).`,
                        )
                      : tx(
                          'Chỉ hiển thị các bài thi do chính bạn đã nộp trong phiên làm bài hiện tại.',
                          'Showing only exams submitted by your account.',
                        )
                    : tx(
                        'Chọn một bài thi để xem điểm thành phần, phổ điểm, nhật ký giám sát và xuất báo cáo PDF / Excel.',
                        'Select an exam to inspect score breakdowns, distributions, proctoring logs, and export PDF / Excel.',
                      )}
              </p>
            </div>

            {!isStudent && (
              <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                <button
                  type="button"
                  disabled={filtered.length === 0}
                  onClick={() => setPrintReportOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/80 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-indigo-300 dark:hover:bg-[#132B69]"
                >
                  <FileText className="h-4 w-4" />
                  <span>{tx('Xuất PDF lưu trữ', 'Export PDF')}</span>
                </button>
                <button
                  type="button"
                  disabled={exams.length === 0 || isExportingExcel}
                  onClick={handleOpenExcelModal}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-500/25 transition-all hover:from-[#047857] hover:to-[#0F766E] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none dark:disabled:from-slate-800 dark:disabled:to-slate-800 dark:disabled:text-slate-500"
                >
                  {isExportingExcel ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-4 w-4" />
                  )}
                  <span>
                    {isExportingExcel
                      ? tx('Đang xuất...', 'Exporting...')
                      : tx('Xuất Excel', 'Export Excel')}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

      {/* Live Unread Proctoring Alerts Banner (Staff only) */}
      {!isStudent && unreadAlerts.length > 0 && (
        <div
          role="region"
          aria-label={tx('Cảnh báo hành vi bất thường mới nhận', 'New proctoring anomaly alerts')}
          className="relative mt-6 overflow-hidden rounded-2xl border border-amber-300/90 bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-white p-5 shadow-xs dark:border-amber-700/60 dark:bg-[#0A1638]"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F59E0B] via-[#F97316] to-[#EF4444]" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
              <BellRing className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="tabular-nums">
                {tx(
                  `Cảnh báo giám sát phòng thi trực tiếp (${unreadAlerts.length} thông báo mới)`,
                  `Live proctoring alerts (${unreadAlerts.length} new)`,
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIntegrityFilter('alerts')}
              className="cursor-pointer whitespace-nowrap text-xs font-semibold text-blue-700 hover:underline dark:text-sky-400"
            >
              {tx('Lọc danh sách có cảnh báo', 'Filter flagged submissions')}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {unreadAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-amber-200/90 bg-white px-3.5 py-2.5 text-xs shadow-xs dark:border-amber-800/60 dark:bg-[#081331]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                    {alert.studentName} · <span className="font-mono tabular-nums">{alert.studentSbd}</span>
                  </p>
                  <p className="mt-0.5 truncate font-medium text-rose-700 dark:text-rose-400">
                    {alert.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {alert.roomCode} · {new Date(alert.timestamp).toLocaleTimeString(language === 'en' ? 'en-US' : 'vi-VN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onMarkAlertRead?.(alert.id);
                    setSearch(alert.studentSbd);
                    const matched = submissions.find((s) => s.studentSbd === alert.studentSbd);
                    if (matched) setSelectedLogSubmission(matched);
                  }}
                  className="shrink-0 cursor-pointer rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-sky-300 dark:hover:bg-[#132B69]"
                >
                  {tx('Kiểm tra', 'Inspect')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPIs + Interactive Recharts Distribution Panel */}
      {!showAnalyticsPanel ? (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white px-5 py-3 shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <BarChart3 className="h-4 w-4 text-blue-600 dark:text-sky-400" />
            <span>
              {tx(
                'Bảng thống kê & biểu đồ phân tích kết quả thi đang tắt',
                'Analytics & chart panel is hidden',
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowAnalyticsPanel(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-indigo-100 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-sky-300 dark:hover:bg-[#132B69]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{tx('Bật bảng thống kê', 'Show panel')}</span>
          </button>
        </div>
      ) : (
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-3 gap-3 lg:col-span-4 lg:grid-cols-1">
          <div className="relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white p-5 shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0057FF] to-[#0EA5E9]" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{tx('Điểm trung bình', 'Average score')}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-blue-700 tabular-nums dark:text-sky-300">
              {formatScoreVi(analytics.avg)}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {tx(`Tính trên ${filtered.length} bài thi`, `Across ${filtered.length} submissions`)}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white p-5 shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#6D28D9] to-[#A855F7]" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{tx('Điểm cao nhất', 'Highest score')}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-violet-700 tabular-nums dark:text-violet-300">
              {formatScoreVi(analytics.highest)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tx('Thang chuẩn 10,00', '10.00-point scale')}
            </p>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white p-5 shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#059669] to-[#14B8A6]" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{tx('Tỷ lệ đạt (≥ 5,00)', 'Pass rate (≥ 5.00)')}</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
              {analytics.passRate}%
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {tx('Theo Thông tư 22/2021', 'Per Circular 22/2021')}
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white p-6 shadow-xs lg:col-span-8 dark:border-[#1B3A82] dark:bg-[#0A1638]">
          <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${MODULE_ACCENTS.results.gradientBar}`} />
          <div className="flex flex-col justify-between gap-3 border-b border-indigo-100/80 pb-4 sm:flex-row sm:items-center dark:border-[#1B3A82]/70">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                {tx('Biểu đồ phân tích kết quả thi (Recharts)', 'Exam Results Analytics Chart (Recharts)')}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {tx(
                  `Dữ liệu cập nhật theo bộ lọc lớp & kỳ thi (n = ${filtered.length} bài)`,
                  `Updated live by class & exam filters (n = ${filtered.length})`,
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <div
                role="tablist"
                aria-label={tx('Chế độ biểu đồ phân tích', 'Analytics chart view')}
                className="flex flex-wrap items-center gap-1 rounded-xl border border-indigo-100 bg-indigo-50/70 p-1 dark:border-[#1B3A82] dark:bg-[#081331]"
              >
                {(
                  [
                    { id: 'histogram', label: tx('Phổ điểm 0–10', 'Score bands 0–10') },
                    { id: 'rank_tt22', label: tx('Xếp loại TT 22', 'Circular 22 ranks') },
                    { id: 'part_mastery', label: tx('Theo 3 Phần', 'By 3 Parts') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={chartMode === tab.id}
                    onClick={() => setChartMode(tab.id)}
                    className={`cursor-pointer whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      chartMode === tab.id
                        ? 'bg-gradient-to-r from-[#0057FF] to-[#0284C7] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAnalyticsPanel(false)}
                title={tx('Tắt bảng thống kê & biểu đồ', 'Hide analytics & chart panel')}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-slate-900 dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-300 dark:hover:bg-[#0D1E4B] dark:hover:text-white"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>{tx('Tắt bảng', 'Hide panel')}</span>
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500 dark:text-slate-400">
              {tx('Không có dữ liệu bài thi để hiển thị biểu đồ cho bộ lọc hiện tại.', 'No exam submissions match the current filters for charting.')}
            </div>
          ) : chartMode === 'histogram' ? (
            <div className="mt-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.bands}
                    margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 12, fill: chartColors.tick }}
                      axisLine={{ stroke: chartColors.axisLine }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: chartColors.tick }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<HistogramTooltip />}
                      cursor={{ fill: chartColors.cursorFill }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                      {analytics.bands.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-red-600" />
                  <span>{tx('< 3,5 (Kém)', '< 3.5 (Poor)')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
                  <span>{tx('3,5 – 4,9 (Chưa đạt)', '3.5 – 4.9 (Below pass)')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-sky-600" />
                  <span>{tx('5,0 – 6,4 (Đạt)', '5.0 – 6.4 (Pass)')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-blue-700" />
                  <span>{tx('6,5 – 7,9 (Khá)', '6.5 – 7.9 (Fair)')}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                  <span>{tx('8,0 – 10,0 (Tốt)', '8.0 – 10.0 (Good)')}</span>
                </span>
              </div>
            </div>
          ) : chartMode === 'rank_tt22' ? (
            <div className="mt-5 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
              <div className="h-60 w-full sm:col-span-6">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.rankData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke={isDark ? '#0A1638' : '#FFFFFF'}
                    >
                      {analytics.rankData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<RankTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2.5 sm:col-span-6">
                {analytics.rankData.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between rounded-xl border border-indigo-100/80 bg-indigo-50/40 px-3.5 py-2.5 text-xs dark:border-[#1B3A82]/70 dark:bg-[#081331]"
                  >
                    <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                      <span
                        className="h-3 w-3 rounded-xs"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.label}</span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {item.count} {tx('bài', 'subs')} ({item.percent}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.partData}
                    layout="vertical"
                    margin={{ top: 8, right: 24, left: 12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chartColors.grid} />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fontSize: 12, fill: chartColors.tick }}
                      axisLine={{ stroke: chartColors.axisLine }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={175}
                      tick={{ fontSize: 12, fill: chartColors.tickStrong, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<PartMasteryTooltip />}
                      cursor={{ fill: chartColors.cursorFill }}
                    />
                    <Bar dataKey="avgPct" radius={[0, 6, 6, 0]} barSize={28}>
                      {analytics.partData.map((entry) => (
                        <Cell key={entry.label} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Results Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-indigo-100/90 bg-white shadow-xs dark:border-[#1B3A82] dark:bg-[#0A1638]">
        <div className="flex flex-col gap-3 border-b border-indigo-100/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-[#1B3A82]/70">
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <input
                id="results-ledger-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label={tx('Tìm kết quả thi theo tên hoặc SBD', 'Search exam results by name or SBD')}
                placeholder={tx(
                  'Tìm kết quả thi theo họ tên hoặc SBD...',
                  'Search exam results by full name or student ID (SBD)...',
                )}
                className="h-9.5 w-full rounded-xl border border-indigo-200/80 bg-white pr-8 pl-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label={tx('Xóa từ khóa tìm kiếm', 'Clear search')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-1 text-slate-400 hover:bg-indigo-50 hover:text-slate-700 dark:hover:bg-[#0D1E4B] dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasMultipleAttempts && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="results-ledger-attempt-filter"
                  className="whitespace-nowrap text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {tx('Số lần làm bài', 'Attempt')}
                </label>
                <select
                  id="results-ledger-attempt-filter"
                  value={effectiveAttemptFilter}
                  onChange={(e) => setAttemptFilter(e.target.value)}
                  className="h-9.5 cursor-pointer rounded-xl border border-indigo-200/80 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:focus:border-sky-400"
                >
                  <option value="all">{tx('Tất cả', 'All')}</option>
                  {Array.from({ length: maxAttemptCount }, (_, idx) => idx + 1).map((num) => (
                    <option key={num} value={String(num)}>
                      {tx(`Lần ${num}`, `Attempt ${num}`)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium tabular-nums">
              {tx(
                `Hiển thị ${filtered.length} / ${examSubmissions.length} bài thi`,
                `Showing ${filtered.length} / ${examSubmissions.length} results`,
              )}
            </span>
            {(search.trim() !== '' ||
              classFilter !== 'all' ||
              integrityFilter !== 'all' ||
              effectiveAttemptFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setClassFilter('all');
                  setIntegrityFilter('all');
                  setAttemptFilter('all');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-sky-300 dark:hover:bg-[#132B69]"
              >
                <X className="h-3 w-3" />
                <span>{tx('Đặt lại', 'Reset')}</span>
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {isStudent && submissions.length === 0
                ? tx('Bạn chưa có bài thi nào đã nộp', 'You have no submitted exams yet')
                : tx('Chưa có dữ liệu bài thi phù hợp', 'No matching exam records found')}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isStudent && submissions.length === 0
                ? tx(
                    'Hệ thống chỉ hiển thị lịch sử những bài thi do chính tài khoản của bạn đã nộp. Hãy vào Phòng thi để bắt đầu làm bài.',
                    'Only exams submitted by your account are shown here. Enter an Exam Room to get started.',
                  )
                : search.trim()
                  ? tx(
                      'Không tìm thấy thí sinh nào có tên hoặc SBD khớp với từ khóa đã nhập.',
                      'No student name or ID (SBD) matches your search query.',
                    )
                  : tx(
                      'Thử thay đổi bộ lọc tìm kiếm hoặc vào làm một bài thi mẫu ở mục Phòng thi.',
                      'Try adjusting your filters or complete a practice exam in the Exam Room.',
                    )}
            </p>
            {(search.trim() !== '' ||
              classFilter !== 'all' ||
              integrityFilter !== 'all' ||
              effectiveAttemptFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setClassFilter('all');
                  setIntegrityFilter('all');
                  setAttemptFilter('all');
                }}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-sky-300 dark:hover:bg-[#132B69]"
              >
                <X className="h-3.5 w-3.5" />
                <span>{tx('Xóa tìm kiếm', 'Clear search')}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-indigo-100 bg-indigo-50/60 text-xs font-semibold text-slate-700 dark:border-[#1B3A82] dark:bg-[#0D1E4B]/90 dark:text-slate-200">
                  <th className="px-5 py-3.5">{tx('SBD', 'ID')}</th>
                  <th className="px-5 py-3.5">{tx('Họ và tên', 'Full Name')}</th>
                  {hasMultipleAttempts && (
                    <th className="px-5 py-3.5 whitespace-nowrap">
                      {tx('Số lần làm bài', 'Attempt')}
                    </th>
                  )}
                  <th className="px-5 py-3.5">{tx('Lớp', 'Class')}</th>
                  <th className="px-5 py-3.5">{tx('Kỳ thi / Môn', 'Exam / Subject')}</th>
                  <th className="px-5 py-3.5 text-right">{tx('Tổng điểm', 'Total Score')}</th>
                  <th className="px-5 py-3.5">{tx('Xếp loại', 'Rank')}</th>
                  <th className="px-5 py-3.5">{tx('Giám sát', 'Proctoring')}</th>
                  <th className="px-5 py-3.5">{tx('Nhật ký thao tác', 'Activity Log')}</th>
                  <th className="px-5 py-3.5 text-right">{tx('Thời gian', 'Duration')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-100/70 dark:divide-[#1B3A82]/60">
                {filtered.map((sub) => {
                  const rank = classifyAcademicRankTT22(sub.totalScore);
                  const logs = sub.actionLogs ?? [];
                  const pauseCount = logs.filter((l) => l.type === 'paused_exam').length;
                  const attemptInfo = attemptBySubmissionId.get(sub.id) ?? {
                    attemptNumber: 1,
                    totalAttempts: 1,
                  };
                  const rowSubjectTheme = getSubjectTheme(sub.subject);
                  return (
                    <tr
                      key={sub.id}
                      onClick={() => onViewSubmission(sub)}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/45 dark:hover:bg-[#0D1E4B]/55"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                        {sub.studentSbd}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {sub.studentName}
                        </p>
                      </td>
                      {hasMultipleAttempts && (
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center rounded-lg border border-blue-200/80 bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 tabular-nums dark:border-blue-800/70 dark:bg-blue-950/50 dark:text-sky-300">
                            {tx(
                              `Lần ${attemptInfo.attemptNumber}/${attemptInfo.totalAttempts}`,
                              `#${attemptInfo.attemptNumber}/${attemptInfo.totalAttempts}`,
                            )}
                          </span>
                        </td>
                      )}
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                        {sub.studentClass}
                      </td>
                      <td className="max-w-[230px] px-5 py-3.5">
                        <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                          {sub.examTitle}
                        </p>
                        <p className={`text-[11px] font-medium ${rowSubjectTheme.accentText}`}>
                          {localizeSubjectName(sub.subject, getSubjectMeta(sub.subject).name, language)}
                          {examMap.get(sub.examId)?.isPrivate ? tx(' · Đề riêng tư', ' · Private') : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm font-bold text-blue-700 tabular-nums dark:text-sky-300">
                        {formatScoreVi(sub.totalScore)}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {localizeAcademicRank(rank.label, language)}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <div className="space-y-0.5">
                          {sub.violations.length === 0 ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>{tx('Hợp lệ', 'Verified')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span className="tabular-nums">
                                {sub.violations.length} {tx('cảnh báo', 'alerts')}
                              </span>
                            </span>
                          )}
                          {pauseCount > 0 && (
                            <div className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 tabular-nums dark:text-slate-400">
                              <Pause className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
                              <span>{tx(`Tạm dừng ${pauseCount} lần`, `Paused ${pauseCount}x`)}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLogSubmission(sub);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200/80 bg-indigo-50/50 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-indigo-700 tabular-nums transition-colors hover:border-blue-500 hover:bg-indigo-100/70 dark:border-[#1B3A82] dark:bg-[#0D1E4B] dark:text-sky-300 dark:hover:border-sky-400 dark:hover:bg-[#132B69]"
                        >
                          <Activity className="h-3.5 w-3.5" />
                          <span>{tx('Nhật ký', 'Logs')} ({logs.length})</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatDurationMMSS(sub.elapsedSeconds)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </div>

      {printReportOpen && (
        <PrintableResultsModal
          submissions={filtered}
          exam={selectedExam}
          examLabel={activeExamLabel}
          classLabel={activeClassLabel}
          stats={analytics}
          onClose={() => setPrintReportOpen(false)}
        />
      )}

      {selectedLogSubmission && (
        <ActionLogModal
          submission={selectedLogSubmission}
          onClose={() => setSelectedLogSubmission(null)}
          onViewFullSubmission={onViewSubmission}
        />
      )}

      {!isStudent &&
        excelModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tx('Xuất file Excel lịch sử làm bài', 'Export exam attempt history to Excel')}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060E24]/65 p-4 backdrop-blur-sm dark:bg-[#040917]/80"
            onClick={() => {
              if (!isExportingExcel) setExcelModalOpen(false);
            }}
          >
            <div
              className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-indigo-100/90 bg-white shadow-2xl dark:border-[#1B3A82] dark:bg-[#0A1638]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-1 w-full bg-gradient-to-r from-[#059669] via-[#10B981] to-[#06B6D4]" />
              <div className="flex items-start justify-between gap-4 border-b border-indigo-100/80 px-6 py-4 dark:border-[#1B3A82]/70">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-[#0D9488] text-white shadow-sm shadow-emerald-500/25">
                    <FileSpreadsheet className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                      {tx('Xuất file Excel lịch sử làm bài', 'Export Exam History (.xlsx)')}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {tx(
                        'Xuất đủ 6 sheet chuẩn định dạng: Bảng điểm, Phổ điểm, Bài làm chi tiết, Thông tin câu, Tỉ lệ đúng sai và Điểm các lần làm bài.',
                        'Generates 6 formatted sheets: Scores, Distribution, Detailed Answers, Question Info, Accuracy, and Attempt History.',
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isExportingExcel}
                  onClick={() => setExcelModalOpen(false)}
                  aria-label={tx('Đóng', 'Close')}
                  className="cursor-pointer rounded-xl p-1.5 text-slate-500 transition-colors hover:bg-indigo-50 hover:text-slate-800 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-[#0D1E4B] dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6 text-xs">
                <div>
                  <label
                    htmlFor="excel-export-exam-title"
                    className="mb-1.5 block font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {tx('Tên bài thi', 'Exam Name')}
                  </label>
                  <input
                    id="excel-export-exam-title"
                    type="text"
                    value={exportExamTitle}
                    onChange={(e) => setExportExamTitle(e.target.value)}
                    placeholder={selectedExportExam?.title ?? tx('Nhập tên bài thi...', 'Enter exam name...')}
                    className="h-10 w-full rounded-xl border border-indigo-200/80 bg-white px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="excel-export-class-search"
                      className="mb-1.5 block font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {tx('Lọc theo lớp', 'Filter by Class')}
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        id="excel-export-class-search"
                        type="text"
                        aria-label={tx('Tìm tên lớp học của học sinh', 'Search student class name')}
                        value={exportClassQuery}
                        onChange={(e) => setExportClassQuery(e.target.value)}
                        placeholder={tx('Tất cả (hoặc nhập tên lớp)', 'All (or type class)')}
                        className="h-10 w-full rounded-xl border border-indigo-200/80 bg-white pr-7 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
                      />
                      {exportClassQuery && (
                        <button
                          type="button"
                          aria-label={tx('Xóa bộ lọc lớp', 'Clear class filter')}
                          onClick={() => setExportClassQuery('')}
                          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-indigo-50 hover:text-slate-700 dark:hover:bg-[#0D1E4B] dark:hover:text-slate-200"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="excel-export-school-search"
                      className="mb-1.5 block font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {tx('Lọc theo trường', 'Filter by School')}
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                      <input
                        id="excel-export-school-search"
                        type="text"
                        aria-label={tx('Tìm tên trường học', 'Search school name')}
                        value={exportSchoolQuery}
                        onChange={(e) => setExportSchoolQuery(e.target.value)}
                        placeholder={tx('Tất cả (hoặc nhập tên trường)', 'All (or type school)')}
                        className="h-10 w-full rounded-xl border border-indigo-200/80 bg-white pr-7 pl-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
                      />
                      {exportSchoolQuery && (
                        <button
                          type="button"
                          aria-label={tx('Xóa bộ lọc trường', 'Clear school filter')}
                          onClick={() => setExportSchoolQuery('')}
                          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-indigo-50 hover:text-slate-700 dark:hover:bg-[#0D1E4B] dark:hover:text-slate-200"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="excel-export-attempt-number"
                      className="mb-1.5 block font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {tx('Lần làm bài', 'Attempt #')}
                    </label>
                    <div className="relative">
                      <input
                        id="excel-export-attempt-number"
                        type="text"
                        aria-label={tx('Lần làm bài', 'Attempt #')}
                        value={exportSessionLabel}
                        onChange={(e) => setExportSessionLabel(e.target.value)}
                        placeholder={tx('Tất cả (VD: 1, 2...)', 'All (e.g. 1, 2...)')}
                        className="h-10 w-full rounded-xl border border-indigo-200/80 bg-white pr-7 pl-3 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
                      />
                      {exportSessionLabel && (
                        <button
                          type="button"
                          aria-label={tx('Xóa bộ lọc lần làm bài (chọn tất cả)', 'Clear attempt filter')}
                          onClick={() => setExportSessionLabel('')}
                          className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-slate-400 hover:bg-indigo-50 hover:text-slate-700 dark:hover:bg-[#0D1E4B] dark:hover:text-slate-200"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/25">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300">
                      {tx('Số bài làm khớp bộ lọc:', 'Matching attempts:')}
                    </span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                      {exportMatchedSubmissions.length} {tx('bài', 'attempts')}
                    </span>
                  </div>
                  {selectedExportExam && (
                    <p className="mt-1.5 truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {tx('Tên file:', 'Filename:')}{' '}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {buildExamExcelFilename(
                          cleanExcelText(exportExamTitle) || selectedExportExam.title,
                          exportSessionToken,
                        )}
                      </span>
                    </p>
                  )}
                </div>

                {selectedExportExam && exportMatchedSubmissions.length === 0 ? (
                  <p role="alert" className="font-medium text-rose-600 dark:text-rose-400">
                    {tx('Không có bài làm nào khớp bộ lọc', 'No attempts match the current filter')}
                  </p>
                ) : (
                  excelExportError && (
                    <p role="alert" className="font-medium text-rose-600 dark:text-rose-400">
                      {excelExportError}
                    </p>
                  )
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-indigo-100/80 px-6 py-4 dark:border-[#1B3A82]/70">
                <button
                  type="button"
                  disabled={isExportingExcel}
                  onClick={() => setExcelModalOpen(false)}
                  className="cursor-pointer rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-indigo-50/70 disabled:opacity-50 dark:border-[#1B3A82] dark:bg-[#081331] dark:text-slate-200 dark:hover:bg-[#0D1E4B]"
                >
                  {tx('Hủy', 'Cancel')}
                </button>
                <button
                  type="button"
                  disabled={
                    !selectedExportExam ||
                    isExportingExcel ||
                    exportMatchedSubmissions.length === 0
                  }
                  onClick={() => void handleConfirmExcelExport()}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-500/25 transition-all hover:from-[#047857] hover:to-[#0F766E] disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none dark:disabled:from-slate-800 dark:disabled:to-slate-800 dark:disabled:text-slate-500"
                >
                  {isExportingExcel ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isExportingExcel
                      ? tx('Đang xuất...', 'Exporting...')
                      : tx('Xuất Excel', 'Export Excel')}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
