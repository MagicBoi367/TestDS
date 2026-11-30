import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Lock,
  Newspaper,
  Pin,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { derivePrivateClassCode } from '../data/studentPortalData';
import type {
  ClassFeedPost,
  ClassJoinRequest,
  ClassScheduleSlot,
  Exam,
  ExamSubmission,
  FeedPostImage,
  FeedReactionKey,
  GradeLevel,
  Question,
  SubjectId,
  TeacherPrivateClass,
  UserAccount,
} from '../types/exam';
import {
  localizeExamCategory,
  localizeGradeText,
  localizeSubjectName,
  useLanguage,
} from '../utils/i18n';
import {
  areGradesEqual,
  calculateExamMaxRawScore,
  collectAvailableGrades,
  formatExamClassScope,
  formatGradeLabel,
  formatScoreVi,
  getExamDurationMinutes,
  getGradeDescription,
  getSubjectMeta,
} from '../utils/scoring2025';
import { useSubjects } from '../utils/subjectStore';
import { getSubjectTheme, MODULE_ACCENTS } from '../utils/themeColors';
import { ClassAvatar } from './ClassAvatar';
import { FeedReactionBar } from './FeedReactionBar';
import type { AppView } from './Header';
import { SubjectSearchSelect } from './SubjectSearchSelect';
import { WeeklyCalendarSchedule } from './WeeklyCalendarSchedule';

interface AdminHomeOverviewProps {
  currentUser: UserAccount | null;
  exams: Exam[];
  questions: Question[];
  submissions: ExamSubmission[];
  allPrivateClasses: TeacherPrivateClass[];
  classJoinRequests: ClassJoinRequest[];
  classSchedules: ClassScheduleSlot[];
  classFeedPosts: ClassFeedPost[];
  overviewResetNonce?: number;
  onToggleClassFeedPostReaction?: (
    postId: string,
    reaction: FeedReactionKey,
    userId: string,
  ) => void;
  onReviewJoinRequest?: (requestId: string, decision: 'approved' | 'rejected') => void;
  onAddScheduleSlot?: (slot: ClassScheduleSlot) => void;
  onUpdateScheduleSlot?: (slot: ClassScheduleSlot) => void;
  onDeleteScheduleSlot?: (id: string) => void;
  onSelectExamToStart: (exam: Exam) => void;
  onOpenPrintableExam: (exam: Exam) => void;
  onNavigate: (view: AppView) => void;
  onCreateExam: () => void;
  onViewSubmission: (sub: ExamSubmission) => void;
}

function formatOverviewDate(iso: string, language: 'vi' | 'en'): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(language === 'en' ? 'en-GB' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function AdminHomeOverview({
  currentUser,
  exams,
  questions,
  submissions,
  allPrivateClasses,
  classJoinRequests,
  classSchedules,
  classFeedPosts,
  overviewResetNonce = 0,
  onToggleClassFeedPostReaction,
  onReviewJoinRequest,
  onAddScheduleSlot,
  onUpdateScheduleSlot,
  onDeleteScheduleSlot,
  onSelectExamToStart,
  onOpenPrintableExam,
  onNavigate,
  onCreateExam,
  onViewSubmission,
}: AdminHomeOverviewProps) {
  useSubjects();
  const { language, tx } = useLanguage();
  const userKey = currentUser?.id ?? 'admin_guest';
  const [showAllFeedItems, setShowAllFeedItems] = useState(false);
  const [activeFeedLightboxImage, setActiveFeedLightboxImage] =
    useState<FeedPostImage | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel | 'private'>('all');
  const [collapsedGrades, setCollapsedGrades] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!overviewResetNonce) return;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [overviewResetNonce]);

  const classMap = useMemo(
    () => new Map(allPrivateClasses.map((pc) => [pc.id, pc])),
    [allPrivateClasses],
  );

  const systemFeedItems = useMemo(() => {
    const items = classFeedPosts.map((post) => ({
      id: `admin_feed_${post.id}`,
      postId: post.id,
      classId: post.classId,
      teacherName: post.ownerTeacherName,
      kindLabel: post.pinned
        ? tx('Thông báo lớp học · Đã ghim', 'Class Notice · Pinned')
        : tx('Thông báo lớp học', 'Class Notice'),
      title: post.title,
      detail: post.content,
      images: post.images ?? [],
      reactions: post.reactions ?? {},
      createdAt: post.createdAt,
      pinned: post.pinned,
    }));

    items.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
    });

    return items;
  }, [classFeedPosts, tx]);

  const pendingJoinRequests = useMemo(
    () =>
      classJoinRequests.filter(
        (r) => r.status === 'pending' && classMap.has(r.classId),
      ),
    [classJoinRequests, classMap],
  );

  const activeExams = useMemo(
    () => exams.filter((e) => e.status === 'active'),
    [exams],
  );

  const avgScore = useMemo(() => {
    if (submissions.length === 0) return 0;
    return submissions.reduce((acc, s) => acc + s.totalScore, 0) / submissions.length;
  }, [submissions]);

  const baseVisibleExams = useMemo(() => {
    return exams.filter((ex) => {
      if (subjectFilter !== 'all' && ex.subject !== subjectFilter) return false;
      return true;
    });
  }, [exams, subjectFilter]);

  const privateExamsCount = useMemo(
    () => baseVisibleExams.filter((ex) => ex.isPrivate).length,
    [baseVisibleExams],
  );

  const availableGrades = useMemo(
    () => collectAvailableGrades(baseVisibleExams, true),
    [baseVisibleExams],
  );

  const visibleExams = useMemo(() => {
    return baseVisibleExams.filter((ex) => {
      if (gradeFilter === 'private') return Boolean(ex.isPrivate);
      if (gradeFilter !== 'all' && !areGradesEqual(ex.grade, gradeFilter)) return false;
      return true;
    });
  }, [baseVisibleExams, gradeFilter]);

  const groupedByGrade = useMemo(() => {
    return availableGrades
      .map((grade) => ({
        grade,
        label: formatGradeLabel(grade),
        description: getGradeDescription(grade),
        items: visibleExams.filter((ex) => areGradesEqual(ex.grade, grade)),
      }))
      .filter((g) => g.items.length > 0);
  }, [availableGrades, visibleExams]);

  return (
    <div className="flex flex-1 flex-col gap-8">
      <MotionConfig reducedMotion="user">
        <div key={overviewResetNonce} className="flex flex-1 flex-col gap-8">
          {/* ================================================================= */}
          {/* MỤC 1: BẢNG TIN LỚP HỌC TOÀN HỆ THỐNG                             */}
          {/* ================================================================= */}
          <motion.section
            id="portal-overview-feed"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="classroom-section-card scroll-mt-20 relative flex min-h-[340px] flex-col overflow-hidden rounded-2xl border border-indigo-100/90 bg-white/95 backdrop-blur-xs hover:border-blue-200 dark:border-[#1B3A82] dark:bg-[#08173D]/95 dark:hover:border-sky-700/70"
          >
            <div
              aria-hidden="true"
              className={`h-1 w-full shrink-0 bg-gradient-to-r ${MODULE_ACCENTS.classroom.gradientBar}`}
            />
            <div className="flex min-h-0 flex-1 flex-col p-6 sm:p-8">
              <div className="flex shrink-0 flex-col justify-between gap-4 border-b border-slate-200/90 pb-5 sm:flex-row sm:items-end dark:border-[#162C66]">
                <div className="flex items-start gap-3.5">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.classroom.iconBg}`}>
                    <Newspaper className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        {tx('Bảng tin lớp học toàn hệ thống', 'System-wide Class Feed')}
                      </h2>
                      {systemFeedItems.length > 0 && (
                        <span className="font-mono text-xs font-semibold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                          {systemFeedItems.length} {tx('bài viết', 'posts')}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {tx(
                        'Theo dõi nhanh các thông báo và hoạt động mới nhất từ giáo viên trên toàn hệ thống.',
                        'Monitor the latest announcements and updates posted by teachers across the platform.',
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onCreateExam}
                    className="modern-btn-primary group inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    <span>{tx('Tạo đề thi mới', 'Create New Exam')}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('admin')}
                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-rose-200 bg-gradient-to-r from-rose-50 to-amber-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:from-rose-100 hover:to-amber-100 dark:border-rose-800/60 dark:from-rose-950/50 dark:to-amber-950/40 dark:text-rose-300"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{tx('Quản trị Admin', 'Admin Console')}</span>
                  </motion.button>
                </div>
              </div>

              {systemFeedItems.length === 0 ? (
                <div className="group/empty classroom-empty-box mt-6 flex flex-1 min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-gradient-to-b from-slate-50/75 via-slate-50/40 to-white px-6 py-10 text-center hover:border-blue-300/90 hover:from-blue-50/40 hover:via-slate-50/30 hover:to-white hover:shadow-[0_6px_22px_-12px_rgba(0,87,255,0.18)] dark:border-slate-700/85 dark:from-slate-950/45 dark:via-slate-950/20 dark:to-slate-900/35 dark:hover:border-blue-700/70 dark:hover:from-blue-950/30 dark:hover:via-slate-950/20">
                  <div className="classroom-empty-badge mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50/70 text-[#0057FF] ring-1 ring-blue-200/75 shadow-xs transition-[transform,box-shadow] duration-200 ease-out group-hover/empty:-translate-y-0.5 group-hover/empty:scale-105 group-hover/empty:shadow-[0_6px_16px_-4px_rgba(0,87,255,0.22)] dark:from-blue-950/70 dark:to-cyan-950/40 dark:text-[#22D3EE] dark:ring-blue-800/60">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {tx(
                      'Chưa có thông báo lớp học nào được đăng tải trên hệ thống.',
                      'No class announcements published on the platform yet.',
                    )}
                  </p>
                  <p className="mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
                    {tx(
                      'Khi giáo viên đăng tin mới trong lớp học, bài viết sẽ tự động hiển thị tại đây.',
                      'When teachers post updates in their classes, they will appear here automatically.',
                    )}
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-4 -mx-3 min-h-0 max-h-[440px] flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-y-contain pr-1 sm:max-h-[500px] dark:divide-slate-800/80">
                    <AnimatePresence initial={false}>
                      {(showAllFeedItems
                        ? systemFeedItems
                        : systemFeedItems.slice(0, 6)
                      ).map((item, idx) => {
                        const cls = classMap.get(item.classId);
                        const className = cls?.name ?? item.classId;
                        const classCode = cls ? derivePrivateClassCode(cls) : '';
                        const dateText = formatOverviewDate(item.createdAt, language);

                        return (
                          <motion.article
                            key={item.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(idx * 0.035, 0.21),
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="group rounded-xl px-3 py-5 transition-colors duration-150 first:pt-3 last:pb-3 hover:bg-slate-50/85 dark:hover:bg-slate-800/40"
                          >
                            <div className="flex items-start gap-4">
                              <div className="transition-transform duration-200 group-hover:scale-[1.03]">
                                <ClassAvatar
                                  classId={item.classId}
                                  className={className}
                                  avatarUrl={cls?.avatarUrl}
                                  size="md"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#0057FF] dark:text-[#22D3EE]">
                                    {item.pinned && <Pin className="h-3 w-3 shrink-0" />}
                                    <span>{item.kindLabel}</span>
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-slate-700 dark:text-slate-200">
                                    {className}
                                  </span>
                                  {classCode && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono tabular-nums">{classCode}</span>
                                    </>
                                  )}
                                  {item.teacherName && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {tx('GV', 'Teacher')} {item.teacherName}
                                      </span>
                                    </>
                                  )}
                                  {dateText && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="tabular-nums">{dateText}</span>
                                    </>
                                  )}
                                </div>

                                <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 transition-colors group-hover:text-[#0057FF] dark:text-slate-100 dark:group-hover:text-[#22D3EE]">
                                  {item.title}
                                </h3>
                                {item.detail && (
                                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                                    {item.detail}
                                  </p>
                                )}

                                {item.images.length > 0 && (
                                  <div
                                    className={`mt-4 grid gap-3 ${
                                      item.images.length === 1
                                        ? 'max-w-xl grid-cols-1'
                                        : 'max-w-2xl grid-cols-1 sm:grid-cols-2'
                                    }`}
                                  >
                                    {item.images.map((img, imgIdx) => (
                                      <button
                                        key={`${img.name}-${imgIdx}`}
                                        type="button"
                                        onClick={() => setActiveFeedLightboxImage(img)}
                                        className="group/img cursor-pointer overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-left dark:border-slate-700 dark:bg-slate-950"
                                      >
                                        <img
                                          src={img.dataUrl}
                                          alt={img.name}
                                          referrerPolicy="no-referrer"
                                          className="max-h-72 w-full object-cover transition-transform duration-300 ease-out group-hover/img:scale-[1.03]"
                                        />
                                      </button>
                                    ))}
                                  </div>
                                )}

                                <FeedReactionBar
                                  reactions={item.reactions}
                                  currentUserId={userKey}
                                  language={language}
                                  canReact={Boolean(onToggleClassFeedPostReaction)}
                                  onToggleReaction={(reaction) =>
                                    onToggleClassFeedPostReaction?.(
                                      item.postId,
                                      reaction,
                                      userKey,
                                    )
                                  }
                                />
                              </div>
                            </div>
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  </div>

                  {systemFeedItems.length > 6 && (
                    <div className="mt-4 shrink-0 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => setShowAllFeedItems((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#0057FF] transition-colors hover:underline dark:text-[#22D3EE]"
                      >
                        <span>
                          {showAllFeedItems
                            ? tx('Thu gọn bảng tin', 'Show fewer updates')
                            : tx(
                                `Xem tất cả ${systemFeedItems.length} tin lớp học`,
                                `View all ${systemFeedItems.length} class updates`,
                              )}
                        </span>
                        <ArrowRight
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            showAllFeedItems ? '-rotate-90' : 'rotate-90'
                          }`}
                        />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.section>

          {/* ================================================================= */}
          {/* MỤC 2 & MỤC 3: YÊU CẦU CHỜ DUYỆT & PHÒNG THI ĐANG MỞ             */}
          {/* ================================================================= */}
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            {/* MỤC 2: YÊU CẦU VÀO LỚP CHỜ DUYỆT */}
            <motion.section
              id="portal-overview-pending-requests"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="classroom-section-card relative flex flex-col overflow-hidden rounded-2xl border border-amber-200/80 bg-white/95 backdrop-blur-xs hover:border-amber-300 lg:col-span-6 dark:border-amber-800/50 dark:bg-[#08173D]/95 dark:hover:border-amber-600/60"
            >
              <div
                aria-hidden="true"
                className={`h-1 w-full shrink-0 bg-gradient-to-r ${MODULE_ACCENTS.assignments.gradientBar}`}
              />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 dark:border-[#162C66]">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.assignments.iconBg}`}>
                      <ClipboardList className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                        {tx('Yêu cầu vào lớp chờ duyệt', 'Pending Join Requests')}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {tx(
                          'Phê duyệt nhanh học sinh xin tham gia các lớp học trên hệ thống.',
                          'Quickly approve or decline student class join requests.',
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold text-amber-700 tabular-nums dark:text-amber-300">
                    {pendingJoinRequests.length} {tx('chờ duyệt', 'pending')}
                  </span>
                </div>

                {pendingJoinRequests.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.22 }}
                    className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200/90 bg-emerald-50/40 p-6 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20"
                  >
                    <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <Check className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                      {tx(
                        'Không có yêu cầu vào lớp nào đang chờ duyệt',
                        'No pending class join requests',
                      )}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {tx(
                        'Yêu cầu tham gia lớp mới từ học sinh sẽ tự động xuất hiện tại đây.',
                        'New student join requests will appear here automatically.',
                      )}
                    </p>
                  </motion.div>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {pendingJoinRequests.slice(0, 6).map((req, idx) => {
                        const cls = classMap.get(req.classId);
                        const classCode = cls ? derivePrivateClassCode(cls) : '';
                        return (
                          <motion.div
                            key={req.id}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 16 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(idx * 0.04, 0.2),
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="group -mx-3 rounded-xl px-3 py-4 transition-colors duration-150 first:pt-2 last:pb-2 hover:bg-slate-50/85 dark:hover:bg-slate-800/40"
                          >
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-semibold text-[#0057FF] dark:text-[#22D3EE]">
                                {cls?.name ?? req.classId}
                              </span>
                              {classCode && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{classCode}</span>
                                </>
                              )}
                              {req.studentSbd && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    {tx('SBD', 'ID')} {req.studentSbd}
                                  </span>
                                </>
                              )}
                            </div>

                            <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                              {req.studentName}
                            </h3>
                            {req.studentEmail && (
                              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                                {req.studentEmail}
                              </p>
                            )}

                            {onReviewJoinRequest && (
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => onReviewJoinRequest(req.id, 'approved')}
                                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0057FF] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  <span>{tx('Duyệt vào lớp', 'Approve')}</span>
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => onReviewJoinRequest(req.id, 'rejected')}
                                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-300 hover:bg-red-50/70 hover:text-red-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  <span>{tx('Từ chối', 'Decline')}</span>
                                </motion.button>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.section>

            {/* MỤC 3: PHÒNG THI ĐANG MỞ */}
            <motion.section
              id="portal-overview-active-exams"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="classroom-section-card relative flex flex-col overflow-hidden rounded-2xl border border-indigo-200/80 bg-white/95 backdrop-blur-xs hover:border-indigo-300 lg:col-span-6 dark:border-[#1B3A82] dark:bg-[#08173D]/95 dark:hover:border-indigo-500/60"
            >
              <div
                aria-hidden="true"
                className={`h-1 w-full shrink-0 bg-gradient-to-r ${MODULE_ACCENTS.exam.gradientBar}`}
              />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 pb-4 dark:border-[#162C66]">
                  <div className="flex items-start gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.exam.iconBg}`}>
                      <KeyRound className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                        {tx('Phòng thi đang mở', 'Active Exam Rooms')}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {tx(
                          'Truy cập nhanh cấu hình đề, in đề chuẩn A4 hoặc thi thử trực tiếp.',
                          'Quick access to configure exams, print A4 sheets, or preview rooms.',
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                    {activeExams.length} {tx('đang mở', 'active')}
                  </span>
                </div>

                {activeExams.length === 0 ? (
                  <div className="group/empty classroom-empty-box mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-gradient-to-b from-slate-50/75 via-slate-50/40 to-white p-6 text-center hover:border-blue-300/90 hover:from-blue-50/40 hover:via-slate-50/30 hover:to-white dark:border-slate-700/85 dark:from-slate-950/45 dark:via-slate-950/20 dark:to-slate-900/35 dark:hover:border-blue-700/70">
                    <div className="classroom-empty-badge mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-[#0057FF] ring-1 ring-cyan-200/70 transition-transform duration-200 group-hover/empty:scale-105 dark:bg-cyan-500/15 dark:text-[#22D3EE] dark:ring-cyan-500/30">
                      <KeyRound className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {tx('Chưa có phòng thi nào đang mở', 'No active exam rooms')}
                    </p>
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={onCreateExam}
                      className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0057FF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <span>{tx('Tạo đề thi mới', 'Create New Exam')}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                  </div>
                ) : (
                  <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {activeExams.slice(0, 5).map((exam, idx) => {
                        const subjMeta = getSubjectMeta(exam.subject);
                        const totalQ =
                          exam.part1QuestionIds.length +
                          exam.part2QuestionIds.length +
                          exam.part3QuestionIds.length;
                        return (
                          <motion.div
                            key={exam.id}
                            layout
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 16 }}
                            transition={{
                              duration: 0.22,
                              delay: Math.min(idx * 0.04, 0.2),
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="group -mx-3 rounded-xl px-3 py-4 transition-colors duration-150 first:pt-2 last:pb-2 hover:bg-slate-50/85 dark:hover:bg-slate-800/40"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[#0057FF] dark:text-[#22D3EE]">
                                  {localizeSubjectName(exam.subject, subjMeta.name, language)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {localizeGradeText(formatExamClassScope(exam), language)}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {totalQ} {tx('câu', 'qs')} · {getExamDurationMinutes(exam)}{' '}
                                  {tx('phút', 'mins')}
                                </span>
                              </div>
                              <span className="font-mono font-bold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                                {exam.roomCode}
                              </span>
                            </div>

                            <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 transition-colors group-hover:text-[#0057FF] dark:text-slate-100 dark:group-hover:text-[#22D3EE]">
                              {exam.title}
                            </h3>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={() => onSelectExamToStart(exam)}
                                className="group/btn inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#0057FF] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
                              >
                                <span>{tx('Thi thử đề này', 'Preview exam')}</span>
                                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover/btn:translate-x-0.5" />
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={() => onOpenPrintableExam(exam)}
                                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0057FF]/40 hover:bg-blue-50/50 hover:text-[#0057FF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-[#22D3EE]/40 dark:hover:text-[#22D3EE]"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>{tx('In đề A4', 'Print A4')}</span>
                              </motion.button>
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={() => onNavigate('exam_manager')}
                                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                <span>{tx('Cấu hình', 'Configure')}</span>
                              </motion.button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.section>
          </div>

          {/* ================================================================= */}
          {/* MỤC 4: TỔNG HỢP HỆ THỐNG & LỊCH SỬ NỘP BÀI GẦN ĐÂY                */}
          {/* ================================================================= */}
          <motion.section
            id="portal-overview-achievements"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="classroom-section-card scroll-mt-20 relative flex flex-col overflow-hidden rounded-2xl border border-emerald-200/80 bg-white/95 backdrop-blur-xs hover:border-emerald-300 dark:border-emerald-800/50 dark:bg-[#08173D]/95 dark:hover:border-emerald-600/60"
          >
            <div
              aria-hidden="true"
              className={`h-1 w-full shrink-0 bg-gradient-to-r ${MODULE_ACCENTS.results.gradientBar}`}
            />
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200/90 px-6 py-5 lg:flex-row lg:items-center dark:border-[#162C66]">
              <div className="flex items-start gap-3.5">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.results.iconBg}`}>
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {tx('Tổng hợp kết quả & Hiệu suất hệ thống', 'System Results & Performance')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {tx(
                      'Thống kê nhanh ngân hàng đề, lượt nộp bài và chi tiết phiếu điểm 3 phần gần đây.',
                      'Summary of active exams, question bank, and recent 3-part graded submissions.',
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                <dl className="flex flex-wrap items-center divide-x divide-slate-200 rounded-lg border border-slate-200/90 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
                  <div className="px-3.5 py-2">
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {tx('Kỳ thi mở', 'Active')}
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {activeExams.length}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2">
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {tx('Câu hỏi', 'Questions')}
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {questions.length}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2">
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {tx('Đã chấm', 'Graded')}
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
                      {submissions.length}
                    </dd>
                  </div>
                  <div className="px-3.5 py-2">
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {tx('Điểm TB chung', 'Overall Avg')}
                    </dt>
                    <dd className="mt-0.5 font-mono text-sm font-bold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                      {submissions.length > 0 ? formatScoreVi(avgScore) : '—'}
                    </dd>
                  </div>
                </dl>

                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate('results')}
                  className="group inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0057FF] transition-colors hover:border-[#0057FF]/40 hover:bg-blue-50/60 dark:border-slate-700 dark:bg-slate-800 dark:text-[#22D3EE] dark:hover:border-[#22D3EE]/40 dark:hover:bg-slate-800/80"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>{tx('Xem toàn bộ bảng điểm', 'View full gradebook')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                </motion.button>
              </div>
            </div>

            {submissions.length === 0 ? (
              <div className="p-6">
                <div className="group/empty classroom-empty-box flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-gradient-to-b from-slate-50/75 via-slate-50/40 to-white px-6 py-10 text-center hover:border-blue-300/90 hover:from-blue-50/40 hover:via-slate-50/30 hover:to-white dark:border-slate-700/85 dark:from-slate-950/45 dark:via-slate-950/20 dark:to-slate-900/35">
                  <div className="classroom-empty-badge mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-cyan-50/70 text-emerald-600 ring-1 ring-emerald-200/75 dark:from-emerald-950/70 dark:to-cyan-950/40 dark:text-emerald-400 dark:ring-emerald-800/60">
                    <Award className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {tx('Chưa có bài thi nào được nộp.', 'No submissions yet.')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                      <th className="px-6 py-3">{tx('Số báo danh', 'Candidate ID')}</th>
                      <th className="px-6 py-3">{tx('Thí sinh', 'Candidate')}</th>
                      <th className="px-6 py-3">{tx('Kỳ thi', 'Exam')}</th>
                      <th className="px-6 py-3">{tx('Mã đề', 'Paper Code')}</th>
                      <th className="px-6 py-3 text-right">
                        {tx('Điểm Phần I / II / III', 'Part I / II / III')}
                      </th>
                      <th className="px-6 py-3 text-right">{tx('Tổng điểm', 'Total Score')}</th>
                      <th className="px-6 py-3 text-right">{tx('Chi tiết', 'Details')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {submissions.slice(0, 6).map((sub, idx) => {
                      const scoreRatio = Math.max(0, Math.min(1, sub.totalScore / 10));
                      const barTone =
                        sub.totalScore >= 8
                          ? 'bg-emerald-500 dark:bg-emerald-400'
                          : sub.totalScore >= 6.5
                            ? 'bg-[#0057FF] dark:bg-[#22D3EE]'
                            : 'bg-amber-500 dark:bg-amber-400';

                      return (
                        <motion.tr
                          key={sub.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.2,
                            delay: Math.min(idx * 0.035, 0.2),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          onClick={() => onViewSubmission(sub)}
                          className="group cursor-pointer transition-colors hover:bg-blue-50/35 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-6 py-3.5 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                            {sub.studentSbd}
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {sub.studentName}
                            </span>
                            <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                              {tx('Lớp', 'Class')} {sub.studentClass}
                            </span>
                          </td>
                          <td className="max-w-xs truncate px-6 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                            {sub.examTitle}
                          </td>
                          <td className="px-6 py-3.5 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                            {sub.variantCode}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                            {formatScoreVi(sub.part1Score)} / {formatScoreVi(sub.part2Score)} /{' '}
                            {formatScoreVi(sub.part3Score)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <div className="inline-flex flex-col items-end gap-1">
                              <span className="font-mono text-sm font-bold text-[#0057FF] tabular-nums dark:text-[#22D3EE]">
                                {formatScoreVi(sub.totalScore)}
                              </span>
                              <span
                                aria-hidden="true"
                                className="block h-1 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                              >
                                <motion.span
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: scoreRatio }}
                                  transition={{
                                    duration: 0.45,
                                    delay: 0.1 + Math.min(idx * 0.04, 0.2),
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  style={{ transformOrigin: 'left' }}
                                  className={`block h-full w-full rounded-full ${barTone}`}
                                />
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0057FF] group-hover:underline dark:text-[#22D3EE]">
                              <span>{tx('Xem phiếu', 'View report')}</span>
                              <ArrowRight className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                            </span>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.section>

          {/* ================================================================= */}
          {/* MỤC 5: ĐIỀU HÀNH PHÒNG THI THEO KHỐI LỚP                          */}
          {/* ================================================================= */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="classroom-section-card relative overflow-hidden rounded-2xl border border-indigo-100/90 bg-white/95 p-6 backdrop-blur-xs dark:border-[#1B3A82] dark:bg-[#08173D]/95"
          >
            <div
              aria-hidden="true"
              className={`-mx-6 -mt-6 mb-5 h-1 bg-gradient-to-r ${MODULE_ACCENTS.exam.gradientBar}`}
            />
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  {tx('Điều hành phòng thi theo Khối lớp', 'Exam Rooms by Grade Level')}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {tx(
                    'Các đề thi được phân tách gọn gàng theo từng khối / lớp và phạm vi lớp áp dụng',
                    'Exams organized cleanly by grade level and assigned class scope',
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <SubjectSearchSelect
                  allowAll
                  compact
                  allLabel={tx('Tất cả môn học', 'All subjects')}
                  value={subjectFilter}
                  onChange={(val) => setSubjectFilter((val || 'all') as 'all' | SubjectId)}
                  ariaLabel={tx('Lọc theo môn học', 'Filter by subject')}
                  currentUser={currentUser}
                  className="w-48"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label={tx('Phân loại theo khối lớp', 'Filter by grade level')}
                className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={gradeFilter === 'all'}
                  onClick={() => setGradeFilter('all')}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                    gradeFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {tx('Tất cả khối', 'All grades')} ({baseVisibleExams.length})
                </button>

                {availableGrades.map((grade) => {
                  const count = baseVisibleExams.filter((ex) =>
                    areGradesEqual(ex.grade, grade),
                  ).length;
                  const isSelected =
                    gradeFilter !== 'all' &&
                    gradeFilter !== 'private' &&
                    areGradesEqual(gradeFilter, grade);
                  return (
                    <button
                      key={String(grade)}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setGradeFilter(grade)}
                      className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                        isSelected
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-50'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {localizeGradeText(formatGradeLabel(grade), language)} ({count})
                    </button>
                  );
                })}

                {privateExamsCount > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={gradeFilter === 'private'}
                    onClick={() => setGradeFilter('private')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      gradeFilter === 'private'
                        ? 'bg-white text-blue-700 shadow-xs dark:bg-slate-900 dark:text-blue-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>
                      {tx('Đề riêng', 'Private exams')} ({privateExamsCount})
                    </span>
                  </button>
                )}
              </div>
            </div>

            {groupedByGrade.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center dark:border-slate-800 dark:bg-slate-950/30">
                <BookOpen className="mx-auto h-8 w-8 text-slate-400 dark:text-slate-500" />
                <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {tx(
                    'Không có đề thi phù hợp khối lớp hoặc môn học đã chọn',
                    'No exams match the selected grade or subject',
                  )}
                </h3>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {groupedByGrade.map((group) => {
                  const gradeKey = String(group.grade);
                  const isSectionCollapsed =
                    gradeFilter === 'all' && Boolean(collapsedGrades[gradeKey]);

                  return (
                    <div
                      key={gradeKey}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950/50">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                              {localizeGradeText(group.label, language)}
                            </h3>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                              ·
                            </span>
                            <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                              {group.items.length} {tx('phòng thi', 'exam rooms')}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {group.description}
                          </p>
                        </div>

                        {gradeFilter === 'all' && (
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGrades((prev) => ({
                                ...prev,
                                [gradeKey]: !prev[gradeKey],
                              }))
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            {isSectionCollapsed ? (
                              <>
                                <ChevronRight className="h-3.5 w-3.5" />
                                <span>
                                  {tx('Mở rộng', 'Expand')} ({group.items.length})
                                </span>
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" />
                                <span>{tx('Thu gọn', 'Collapse')}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {!isSectionCollapsed && (
                        <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-2 md:divide-y-0 md:gap-px md:bg-slate-200 dark:divide-slate-800 dark:md:bg-slate-800">
                          {group.items.map((exam) => {
                            const subjectMeta = getSubjectMeta(exam.subject);
                            const subjTheme = getSubjectTheme(exam.subject);
                            const totalQ =
                              exam.part1QuestionIds.length +
                              exam.part2QuestionIds.length +
                              exam.part3QuestionIds.length;
                            const maxRaw = calculateExamMaxRawScore(exam);
                            const attempts = submissions.filter(
                              (s) => s.examId === exam.id,
                            ).length;

                            return (
                              <article
                                key={exam.id}
                                className="relative flex flex-col justify-between bg-white p-6 transition-colors duration-150 hover:bg-indigo-50/35 dark:bg-[#08173D] dark:hover:bg-[#0B225B]/55"
                              >
                                <div
                                  aria-hidden="true"
                                  className={`mb-3 h-0.5 w-16 rounded-full bg-gradient-to-r ${subjTheme.gradientBar}`}
                                />
                                <div>
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className={`font-bold ${subjTheme.accentText}`}>
                                        {localizeSubjectName(
                                          exam.subject,
                                          subjectMeta.name,
                                          language,
                                        )}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {localizeGradeText(
                                          formatExamClassScope(exam),
                                          language,
                                        )}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{localizeExamCategory(exam.category, language)}</span>
                                    </div>
                                    <span className="font-mono font-semibold text-blue-700 tabular-nums dark:text-blue-400">
                                      {tx('Mã phòng', 'Room')}: {exam.roomCode}
                                    </span>
                                  </div>

                                  <h4 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                                    {exam.title}
                                  </h4>

                                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                                      <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                                      {getExamDurationMinutes(exam)} {tx('phút', 'mins')}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                      {tx('Tổng', 'Total')} {totalQ} {tx('câu', 'qs')} (
                                      {formatScoreVi(maxRaw)} {tx('điểm', 'pts')})
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                      {attempts} {tx('lượt nộp', 'submissions')}
                                    </span>
                                    {exam.isPrivate && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-400">
                                          <Lock className="h-3.5 w-3.5" />
                                          <span>
                                            {exam.privateClassId &&
                                            classMap.get(exam.privateClassId)
                                              ? `${tx('Lớp', 'Class')} ${classMap.get(exam.privateClassId)?.name}`
                                              : tx('Riêng tư', 'Private')}
                                          </span>
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-2">
                                  <button
                                    type="button"
                                    onClick={() => onOpenPrintableExam(exam)}
                                    className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>{tx('Xem đề chuẩn A4', 'Printable A4')}</span>
                                  </button>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => onNavigate('exam_manager')}
                                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                                    >
                                      <SlidersHorizontal className="h-3.5 w-3.5" />
                                      <span>{tx('Cấu hình', 'Configure')}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={exam.status !== 'active'}
                                      onClick={() => onSelectExamToStart(exam)}
                                      className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-700 dark:disabled:text-slate-400"
                                    >
                                      <span>{tx('Thi thử đề này', 'Preview exam')}</span>
                                      <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </motion.section>

          {/* ================================================================= */}
          {/* MỤC 6: LỊCH HỌC CÁC LỚP (Thứ 2 – Chủ nhật)                       */}
          {/* ================================================================= */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="classroom-section-card relative overflow-hidden rounded-2xl border border-violet-200/80 bg-white/95 p-6 backdrop-blur-xs dark:border-violet-800/50 dark:bg-[#08173D]/95"
          >
            <div
              aria-hidden="true"
              className={`-mx-6 -mt-6 mb-5 h-1 bg-gradient-to-r ${MODULE_ACCENTS.schedule.gradientBar}`}
            />
            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="flex items-start gap-3">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${MODULE_ACCENTS.schedule.iconBg}`}>
                  <CalendarDays className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                    {tx('Lịch học các lớp (Thứ 2 – Chủ nhật)', 'Class Weekly Schedule (Mon – Sun)')}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {tx(
                      'Quản trị viên có quyền thêm, sửa hoặc xóa lịch học của tất cả lớp học trên hệ thống.',
                      'Administrators can add, edit, or delete schedules across all classes.',
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('exam_manager')}
                className="inline-flex cursor-pointer items-center gap-1.5 self-start whitespace-nowrap text-xs font-semibold text-blue-700 hover:underline sm:self-auto dark:text-blue-400"
              >
                <span>{tx('Quản lý lớp & Tài liệu lớp học', 'Manage Classes & Materials')}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <WeeklyCalendarSchedule
              slots={classSchedules}
              classes={allPrivateClasses}
              canEdit
              currentUser={currentUser}
              onAddSlot={onAddScheduleSlot}
              onUpdateSlot={onUpdateScheduleSlot}
              onDeleteSlot={onDeleteScheduleSlot}
              emptyNotice={tx(
                "Chưa có lịch học nào trên hệ thống. Nhấn '+ Thêm lịch' ở từng ngày để xếp lịch.",
                "No weekly schedule entries yet. Click '+ Add slot' on any day to create one.",
              )}
            />
          </motion.section>
        </div>
      </MotionConfig>

      {activeFeedLightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeFeedLightboxImage.name}
          onClick={() => setActiveFeedLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-4 py-2.5 text-xs text-slate-200">
              <span className="truncate font-medium">{activeFeedLightboxImage.name}</span>
              <button
                type="button"
                onClick={() => setActiveFeedLightboxImage(null)}
                aria-label={tx('Đóng ảnh', 'Close image')}
                className="cursor-pointer rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex max-h-[82vh] items-center justify-center bg-slate-950 p-3">
              <img
                src={activeFeedLightboxImage.dataUrl}
                alt={activeFeedLightboxImage.name}
                className="max-h-[78vh] max-w-full rounded object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
