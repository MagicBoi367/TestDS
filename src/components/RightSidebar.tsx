import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Compass,
  Copy,
  Database,
  FileSpreadsheet,
  GraduationCap,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Newspaper,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Settings,
  Share2,
  ShieldCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type ComponentType } from 'react';
import type { UserAccount, UserRole } from '../types/exam';
import { useLanguage } from '../utils/i18n';
import { ClassAvatar } from './ClassAvatar';
import type { AppView } from './Header';
import type {
  StudentClassRoomTab,
  StudentHomeSectionId,
} from './StudentHomeDashboard';
import type { TeacherClassRoomTab } from './TeacherHomeDashboard';

export interface ClassroomSidebarInfo {
  id: string;
  name: string;
  code: string;
  avatarUrl?: string;
  subjectName: string;
  gradeLabel: string;
  teacherName: string;
  description?: string;
  createdAt: string;
  memberCount?: number;
  pendingCount?: number;
  shareCount?: number;
  sharePermission?: 'view' | 'edit' | null;
  isOwner?: boolean;
  canEdit?: boolean;
  canShare?: boolean;
  approvalRequired?: boolean;
  examsCount?: number;
  materialsCount?: number;
  assignmentsCount?: number;
}

interface RightSidebarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  role: UserRole;
  currentUser: UserAccount | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenProfile: (tab?: 'view_edit' | 'password') => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  unreadAlertsCount: number;
  pendingJoinRequestsCount?: number;
  activeStudentSection?: StudentHomeSectionId | null;
  onSelectStudentSection?: (sectionId: StudentHomeSectionId) => void;
  activeStudentClass?: ClassroomSidebarInfo | null;
  activeStudentClassTab?: StudentClassRoomTab | null;
  onSelectStudentClassTab?: (tab: StudentClassRoomTab) => void;
  onExitStudentClass?: () => void;
  onLeaveStudentClass?: () => void;
  activeTeacherClass?: ClassroomSidebarInfo | null;
  activeTeacherClassTab?: TeacherClassRoomTab | null;
  activeTeacherClassPendingCount?: number;
  onSelectTeacherClassTab?: (tab: TeacherClassRoomTab) => void;
  onOpenTeacherClassEdit?: () => void;
  onOpenTeacherClassShare?: () => void;
  onOpenTeacherClassAvatar?: () => void;
  onStopShareTeacherClass?: () => void;
  onExitTeacherClass?: () => void;
}

interface SidebarNavItem {
  id: AppView;
  label: string;
  shortHint: string;
  icon: ComponentType<{ className?: string }>;
  teacherOnly?: boolean;
  adminOnly?: boolean;
}

const SIDEBAR_ITEMS: (SidebarNavItem & {
  activeClass: string;
  iconActiveClass: string;
  iconIdleClass: string;
})[] = [
  {
    id: 'portal',
    label: 'Phòng thi',
    shortHint: '1',
    icon: Compass,
    activeClass:
      'bg-gradient-to-r from-blue-50 to-cyan-50/80 font-semibold text-[#0057FF] ring-1 ring-inset ring-blue-200/80 shadow-2xs dark:from-blue-950/75 dark:to-cyan-950/45 dark:text-[#22D3EE] dark:ring-blue-700/60',
    iconActiveClass: 'text-[#0057FF] dark:text-[#22D3EE]',
    iconIdleClass: 'text-blue-500/80 group-hover:text-[#0057FF] dark:text-sky-400/80 dark:group-hover:text-[#22D3EE]',
  },
  {
    id: 'exam_manager',
    label: 'Tổ chức đề thi',
    shortHint: '2',
    icon: FileSpreadsheet,
    teacherOnly: true,
    activeClass:
      'bg-gradient-to-r from-indigo-50 to-blue-50/80 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 shadow-2xs dark:from-indigo-950/75 dark:to-blue-950/45 dark:text-indigo-300 dark:ring-indigo-700/60',
    iconActiveClass: 'text-indigo-600 dark:text-indigo-300',
    iconIdleClass: 'text-indigo-500/80 group-hover:text-indigo-700 dark:text-indigo-400/80 dark:group-hover:text-indigo-300',
  },
  {
    id: 'question_bank',
    label: 'Ngân hàng câu hỏi',
    shortHint: '3',
    icon: Database,
    teacherOnly: true,
    activeClass:
      'bg-gradient-to-r from-violet-50 to-purple-50/80 font-semibold text-violet-700 ring-1 ring-inset ring-violet-200/80 shadow-2xs dark:from-violet-950/75 dark:to-purple-950/45 dark:text-violet-300 dark:ring-violet-700/60',
    iconActiveClass: 'text-violet-600 dark:text-violet-300',
    iconIdleClass: 'text-violet-500/80 group-hover:text-violet-700 dark:text-violet-400/80 dark:group-hover:text-violet-300',
  },
  {
    id: 'results',
    label: 'Kết quả thi',
    shortHint: '4',
    icon: BarChart3,
    activeClass:
      'bg-gradient-to-r from-emerald-50 to-teal-50/80 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80 shadow-2xs dark:from-emerald-950/75 dark:to-teal-950/45 dark:text-emerald-300 dark:ring-emerald-700/60',
    iconActiveClass: 'text-emerald-600 dark:text-emerald-300',
    iconIdleClass: 'text-emerald-500/80 group-hover:text-emerald-700 dark:text-emerald-400/80 dark:group-hover:text-emerald-300',
  },
  {
    id: 'admin',
    label: 'Quản trị Admin',
    shortHint: '5',
    icon: ShieldCheck,
    adminOnly: true,
    activeClass:
      'bg-gradient-to-r from-rose-50 to-amber-50/80 font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/80 shadow-2xs dark:from-rose-950/75 dark:to-amber-950/45 dark:text-rose-300 dark:ring-rose-700/60',
    iconActiveClass: 'text-rose-600 dark:text-rose-300',
    iconIdleClass: 'text-rose-500/80 group-hover:text-rose-700 dark:text-rose-400/80 dark:group-hover:text-rose-300',
  },
];

const STUDENT_SECTION_ITEMS: {
  id: StudentHomeSectionId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  studentOnly?: boolean;
  activeClass: string;
  iconActiveClass: string;
  iconIdleClass: string;
}[] = [
  {
    id: 'classes',
    label: 'Lớp học',
    icon: GraduationCap,
    activeClass:
      'bg-gradient-to-r from-blue-50 to-sky-50 font-semibold text-[#0057FF] ring-1 ring-inset ring-blue-200/80 shadow-2xs dark:from-blue-950/75 dark:to-sky-950/45 dark:text-sky-300 dark:ring-blue-700/60',
    iconActiveClass: 'text-[#0057FF] dark:text-sky-300',
    iconIdleClass: 'text-blue-500/80 group-hover:text-[#0057FF] dark:text-sky-400/80 dark:group-hover:text-sky-300',
  },
  {
    id: 'exams',
    label: 'Bài thi',
    icon: KeyRound,
    studentOnly: true,
    activeClass:
      'bg-gradient-to-r from-indigo-50 to-blue-50 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 shadow-2xs dark:from-indigo-950/75 dark:to-blue-950/45 dark:text-indigo-300 dark:ring-indigo-700/60',
    iconActiveClass: 'text-indigo-600 dark:text-indigo-300',
    iconIdleClass: 'text-indigo-500/80 group-hover:text-indigo-700 dark:text-indigo-400/80 dark:group-hover:text-indigo-300',
  },
  {
    id: 'schedule',
    label: 'Lịch học',
    icon: CalendarDays,
    activeClass:
      'bg-gradient-to-r from-violet-50 to-indigo-50 font-semibold text-violet-700 ring-1 ring-inset ring-violet-200/80 shadow-2xs dark:from-violet-950/75 dark:to-indigo-950/45 dark:text-violet-300 dark:ring-violet-700/60',
    iconActiveClass: 'text-violet-600 dark:text-violet-300',
    iconIdleClass: 'text-violet-500/80 group-hover:text-violet-700 dark:text-violet-400/80 dark:group-hover:text-violet-300',
  },
];

export function RightSidebar({
  activeView,
  onNavigate,
  role,
  currentUser,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenAuth: _onOpenAuth,
  onOpenProfile: _onOpenProfile,
  onOpenSettings,
  onLogout,
  unreadAlertsCount,
  pendingJoinRequestsCount = 0,
  activeStudentSection,
  onSelectStudentSection,
  activeStudentClass = null,
  activeStudentClassTab = null,
  onSelectStudentClassTab,
  onExitStudentClass,
  onLeaveStudentClass,
  activeTeacherClass = null,
  activeTeacherClassTab = null,
  activeTeacherClassPendingCount = 0,
  onSelectTeacherClassTab,
  onOpenTeacherClassEdit,
  onOpenTeacherClassShare,
  onOpenTeacherClassAvatar,
  onStopShareTeacherClass,
  onExitTeacherClass,
}: RightSidebarProps) {
  const { language, t, tx } = useLanguage();
  const [classInfoExpanded, setClassInfoExpanded] = useState(true);
  const [copiedClassCode, setCopiedClassCode] = useState(false);
  const [confirmStopShare, setConfirmStopShare] = useState(false);
  const [confirmLeaveStudent, setConfirmLeaveStudent] = useState(false);

  const isStaff = role === 'teacher' || role === 'admin';
  const isInTeacherClass =
    role === 'teacher' &&
    (activeView === 'portal' || activeView === 'results') &&
    Boolean(activeTeacherClass);
  const isInStudentClass =
    role === 'student' &&
    (activeView === 'portal' || activeView === 'results') &&
    Boolean(activeStudentClass);
  const activeClassroom = isInTeacherClass
    ? activeTeacherClass
    : isInStudentClass
      ? activeStudentClass
      : null;

  useEffect(() => {
    setCopiedClassCode(false);
    setConfirmStopShare(false);
    setConfirmLeaveStudent(false);
  }, [activeClassroom?.id]);

  const handleCopyClassCode = () => {
    if (!activeClassroom) return;
    navigator.clipboard?.writeText(activeClassroom.code).catch(() => {});
    setCopiedClassCode(true);
    window.setTimeout(() => {
      setCopiedClassCode(false);
    }, 2000);
  };

  const navLabelByView: Record<AppView, string> = {
    portal: tx('Tổng quan', 'Overview'),
    exam_manager: t.navExamManager,
    question_bank: t.navQuestionBank,
    results: !isStaff ? t.navMyResults : t.navResults,
    admin: t.navAdmin,
    intro: t.navIntroFull,
  };

  const sectionLabelById: Record<StudentHomeSectionId, string> = {
    classes: t.navClasses,
    schedule: t.navSchedule,
    materials: t.navMaterials,
    assignments: t.navAssignments,
    exams: t.navExams,
    scores: t.navScores,
  };

  const visibleItems = SIDEBAR_ITEMS.filter((item) => {
    if (item.adminOnly && role !== 'admin') return false;
    if (item.teacherOnly && !isStaff) return false;
    if (item.id === 'results' && !isStaff) return false;
    if (
      role === 'teacher' &&
      (item.id === 'exam_manager' ||
        item.id === 'question_bank' ||
        item.id === 'results')
    ) {
      return false;
    }
    return true;
  }).map((item) => ({
    ...item,
    label: navLabelByView[item.id] ?? item.label,
  }));

  const renderSidebarBody = (isCompact: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col justify-between overflow-hidden">
      {/* Top section: Header + Nav items */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        {isCompact ? (
          <div className="flex justify-center pb-1">
            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={tx('Đóng cột menu bên phải', 'Close right menu')}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label={tx('Mở rộng cột menu bên phải', 'Expand right sidebar')}
                title={tx('Mở rộng cột menu (M)', 'Expand sidebar (M)')}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white dark:focus-visible:outline-blue-400"
              >
                <PanelRightOpen className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : null}

        {/* Navigation Links: Classroom Menu (Teacher & Student without Members) vs Default Navigation */}
        {activeClassroom ? (
          <nav
            aria-label={
              isInTeacherClass
                ? tx('Menu trong lớp học giáo viên', 'Teacher class menu')
                : tx('Menu trong lớp học học sinh', 'Student class menu')
            }
            className="space-y-1"
          >
            {!isCompact && (
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <span className="truncate text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
                  {t.sidebarClassMenuHeading}
                </span>
                {isMobileDrawer ? (
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    aria-label={tx('Đóng cột menu bên phải', 'Close right menu')}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleCollapse}
                    aria-label={tx('Thu gọn cột menu bên phải', 'Collapse right sidebar')}
                    title={tx('Thu gọn cột menu (M)', 'Collapse sidebar (M)')}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white dark:focus-visible:outline-blue-400"
                  >
                    <PanelRightClose className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
            {!isCompact && (
              <div className="mb-2.5 overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-blue-50/85 via-indigo-50/45 to-cyan-50/70 shadow-xs dark:border-[#1B3A82] dark:from-[#0B225B]/75 dark:via-[#08173D] dark:to-[#083344]/55">
                <div
                  aria-hidden="true"
                  className="h-1 w-full bg-gradient-to-r from-[#0057FF] via-[#6366F1] to-[#06B6D4]"
                />
                <div className="p-2.5">
                <div className="flex items-start gap-2.5">
                  <ClassAvatar
                    classId={activeClassroom.id}
                    className={activeClassroom.name}
                    avatarUrl={activeClassroom.avatarUrl}
                    size="sm"
                    editable={Boolean(
                      isInTeacherClass && activeClassroom.canEdit && onOpenTeacherClassAvatar,
                    )}
                    editTitle={tx('Đổi ảnh đại diện lớp học', 'Change class avatar')}
                    onEditClick={() => {
                      onOpenTeacherClassAvatar?.();
                      if (isMobileDrawer) onCloseMobile();
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      title={activeClassroom.name}
                      className="line-clamp-2 text-xs leading-snug font-bold text-[#061844] dark:text-slate-100"
                    >
                      {activeClassroom.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      {activeClassroom.subjectName} · {activeClassroom.gradeLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setClassInfoExpanded((v) => !v)}
                    aria-expanded={classInfoExpanded}
                    title={
                      classInfoExpanded
                        ? tx('Thu gọn thông tin lớp học', 'Collapse class info')
                        : tx('Xem thông tin lớp học', 'Expand class info')
                    }
                    className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-blue-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-blue-900/40 dark:hover:text-white"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        classInfoExpanded ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleCopyClassCode}
                    title={tx('Sao chép mã lớp học', 'Copy class code')}
                    className="inline-flex min-w-0 cursor-pointer items-center gap-1 rounded-md border border-blue-200 bg-white/90 px-2 py-1 font-mono text-[11px] font-bold text-[#0057FF] tabular-nums transition-colors hover:bg-blue-50 dark:border-blue-800/70 dark:bg-slate-900/80 dark:text-[#22D3EE] dark:hover:bg-blue-950/60"
                  >
                    {copiedClassCode ? (
                      <Check className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">
                      {copiedClassCode
                        ? tx('Đã chép', 'Copied')
                        : `${tx('Mã', 'Code')}: ${activeClassroom.code}`}
                    </span>
                  </button>

                  <span className="truncate text-[10px] font-semibold">
                    {isInTeacherClass ? (
                      activeClassroom.isOwner || currentUser?.role === 'admin' ? (
                        (activeClassroom.shareCount ?? 0) > 0 ? (
                          <span className="text-[#0057FF] dark:text-[#22D3EE]">
                            {tx(
                              `Chia sẻ (${activeClassroom.shareCount} GV)`,
                              `Shared (${activeClassroom.shareCount})`,
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            {tx('Riêng tư', 'Private')}
                          </span>
                        )
                      ) : activeClassroom.sharePermission ? (
                        <span className="text-cyan-700 dark:text-cyan-300">
                          {activeClassroom.sharePermission === 'edit'
                            ? tx('Được sửa', 'Can edit')
                            : tx('Chỉ xem', 'View only')}
                        </span>
                      ) : null
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {tx('Đã tham gia', 'Enrolled')}
                      </span>
                    )}
                  </span>
                </div>

                {classInfoExpanded && (
                  <div className="mt-2 space-y-1.5 border-t border-blue-200/70 pt-2 text-[11px] dark:border-blue-900/50">
                    <dl className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="shrink-0 text-slate-500 dark:text-slate-400">
                          {tx('Giáo viên', 'Teacher')}
                        </dt>
                        <dd className="truncate font-semibold text-slate-800 dark:text-slate-200">
                          {activeClassroom.teacherName}
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <dt className="shrink-0 text-slate-500 dark:text-slate-400">
                          {tx('Tạo ngày', 'Created')}
                        </dt>
                        <dd className="font-mono text-slate-700 tabular-nums dark:text-slate-300">
                          {new Date(activeClassroom.createdAt).toLocaleDateString(
                            language === 'en' ? 'en-US' : 'vi-VN',
                          )}
                        </dd>
                      </div>
                    </dl>

                    {activeClassroom.description?.trim() && (
                      <p
                        title={activeClassroom.description}
                        className="line-clamp-3 border-t border-blue-200/50 pt-1.5 text-[11px] leading-relaxed text-slate-600 dark:border-blue-900/40 dark:text-slate-400"
                      >
                        {activeClassroom.description}
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-blue-200/70 pt-2 dark:border-blue-900/50">
                  {isInTeacherClass ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenTeacherClassEdit?.();
                          if (isMobileDrawer) onCloseMobile();
                        }}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      >
                        {activeClassroom.canEdit ? (
                          <>
                            <Pencil className="h-3 w-3 shrink-0 text-[#0057FF] dark:text-[#22D3EE]" />
                            <span>{tx('Chỉnh sửa', 'Edit')}</span>
                          </>
                        ) : (
                          <>
                            <Info className="h-3 w-3 shrink-0 text-[#0057FF] dark:text-[#22D3EE]" />
                            <span>{tx('Chi tiết', 'Details')}</span>
                          </>
                        )}
                      </button>

                      {activeClassroom.canShare && onOpenTeacherClassShare && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenTeacherClassShare();
                            if (isMobileDrawer) onCloseMobile();
                          }}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-50 dark:border-blue-900/60 dark:bg-slate-800 dark:text-blue-300 dark:hover:bg-slate-700"
                        >
                          <Share2 className="h-3 w-3 shrink-0" />
                          <span>
                            {tx('Chia sẻ', 'Share')}
                            {(activeClassroom.shareCount ?? 0) > 0
                              ? ` (${activeClassroom.shareCount})`
                              : ''}
                          </span>
                        </button>
                      )}

                      {((activeClassroom.canShare && (activeClassroom.shareCount ?? 0) > 0) ||
                        (!activeClassroom.isOwner &&
                          currentUser?.role !== 'admin' &&
                          Boolean(activeClassroom.sharePermission))) &&
                        onStopShareTeacherClass &&
                        (confirmStopShare ? (
                          <div className="flex w-full items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmStopShare(false);
                                onStopShareTeacherClass();
                                if (isMobileDrawer) onCloseMobile();
                              }}
                              className="flex-1 cursor-pointer whitespace-nowrap rounded-lg bg-amber-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                            >
                              {tx('Xác nhận dừng', 'Confirm stop')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmStopShare(false)}
                              className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {tx('Hủy', 'Cancel')}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmStopShare(true)}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            {activeClassroom.canShare ? (
                              <Lock className="h-3 w-3 shrink-0" />
                            ) : (
                              <UserX className="h-3 w-3 shrink-0" />
                            )}
                            <span>{tx('Dừng chia sẻ', 'Stop Sharing')}</span>
                          </button>
                        ))}
                    </>
                  ) : (
                    onLeaveStudentClass &&
                    (confirmLeaveStudent ? (
                      <div className="flex w-full items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmLeaveStudent(false);
                            onLeaveStudentClass();
                            if (isMobileDrawer) onCloseMobile();
                          }}
                          className="flex-1 cursor-pointer whitespace-nowrap rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-red-700"
                        >
                          {tx('Xác nhận rời lớp', 'Confirm leave')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmLeaveStudent(false)}
                          className="cursor-pointer whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          {tx('Hủy', 'Cancel')}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmLeaveStudent(true)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <LogOut className="h-3 w-3 shrink-0" />
                        <span>{tx('Rời lớp học', 'Leave class')}</span>
                      </button>
                    ))
                  )}
                </div>
                </div>
              </div>
            )}
            {isCompact && isInTeacherClass && (
              <button
                type="button"
                title={
                  activeClassroom.canEdit
                    ? tx('Chỉnh sửa thông tin lớp học', 'Edit class information')
                    : tx('Thông tin lớp học', 'Class information')
                }
                onClick={() => {
                  onOpenTeacherClassEdit?.();
                  if (isMobileDrawer) onCloseMobile();
                }}
                className="mx-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 text-[#0057FF] transition-colors hover:bg-blue-100 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-[#22D3EE]"
              >
                {activeClassroom.canEdit ? (
                  <Pencil className="h-4 w-4" />
                ) : (
                  <Info className="h-4 w-4" />
                )}
              </button>
            )}
            {(
              [
                {
                  key: 'home',
                  label: tx('Tổng quan', 'Overview'),
                  icon: Compass,
                  isActive: false,
                  onClick: () => {
                    if (isInTeacherClass) {
                      onExitTeacherClass?.();
                    } else {
                      onExitStudentClass?.();
                    }
                    onNavigate('portal');
                  },
                },
                {
                  key: 'overview',
                  label: tx('Tổng quan lớp học', 'Class Overview'),
                  icon: GraduationCap,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'overview'
                      : activeStudentClassTab === 'overview'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('overview')
                      : onSelectStudentClassTab?.('overview'),
                },
                {
                  key: 'feed',
                  label: tx('Bảng tin', 'Class Feed'),
                  icon: Newspaper,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'feed'
                      : activeStudentClassTab === 'feed'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('feed')
                      : onSelectStudentClassTab?.('feed'),
                },
                ...(isInTeacherClass
                  ? [
                      {
                        key: 'students',
                        label: tx('Thành viên', 'Members'),
                        icon: Users,
                        isActive:
                          activeView === 'portal' && activeTeacherClassTab === 'students',
                        badge:
                          activeTeacherClassPendingCount > 0
                            ? activeTeacherClassPendingCount
                            : undefined,
                        onClick: () => onSelectTeacherClassTab?.('students'),
                      },
                    ]
                  : []),
                {
                  key: 'materials',
                  label: t.navMaterials,
                  icon: BookOpen,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'materials'
                      : activeStudentClassTab === 'materials'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('materials')
                      : onSelectStudentClassTab?.('materials'),
                },
                {
                  key: 'assignments',
                  label: t.navAssignments,
                  icon: ClipboardList,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'assignments'
                      : activeStudentClassTab === 'assignments'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('assignments')
                      : onSelectStudentClassTab?.('assignments'),
                },
                {
                  key: 'exams',
                  label: t.navExams,
                  icon: KeyRound,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'exams'
                      : activeStudentClassTab === 'exams'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('exams')
                      : onSelectStudentClassTab?.('exams'),
                },
                {
                  key: 'scores',
                  label: t.navResults,
                  icon: BarChart3,
                  isActive:
                    activeView === 'results' ||
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'scores'
                      : activeStudentClassTab === 'scores'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('scores')
                      : onSelectStudentClassTab?.('scores'),
                },
                {
                  key: 'schedule',
                  label: t.navSchedule,
                  icon: CalendarDays,
                  isActive:
                    activeView === 'portal' &&
                    (isInTeacherClass
                      ? activeTeacherClassTab === 'schedule'
                      : activeStudentClassTab === 'schedule'),
                  onClick: () =>
                    isInTeacherClass
                      ? onSelectTeacherClassTab?.('schedule')
                      : onSelectStudentClassTab?.('schedule'),
                },
              ] as {
                key: string;
                label: string;
                icon: ComponentType<{ className?: string }>;
                isActive: boolean;
                badge?: number;
                onClick: () => void;
              }[]
            ).map((entry) => {
              const Icon = entry.icon;
              const colorByKey: Record<string, { active: string; iconActive: string; iconIdle: string }> = {
                home: {
                  active: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200/80 dark:bg-blue-950/60 dark:text-sky-300',
                  iconActive: 'text-blue-600 dark:text-sky-300',
                  iconIdle: 'text-slate-500 group-hover:text-blue-600 dark:text-slate-400 dark:group-hover:text-sky-300',
                },
                overview: {
                  active: 'bg-gradient-to-r from-blue-50 to-cyan-50/80 font-semibold text-[#0057FF] ring-1 ring-inset ring-blue-200/80 dark:from-blue-950/70 dark:to-cyan-950/40 dark:text-cyan-300 dark:ring-blue-700/60',
                  iconActive: 'text-[#0057FF] dark:text-cyan-300',
                  iconIdle: 'text-blue-500/80 group-hover:text-[#0057FF] dark:text-cyan-400/80 dark:group-hover:text-cyan-300',
                },
                feed: {
                  active: 'bg-gradient-to-r from-sky-50 to-indigo-50/80 font-semibold text-sky-700 ring-1 ring-inset ring-sky-200/80 dark:from-sky-950/70 dark:to-indigo-950/40 dark:text-sky-300 dark:ring-sky-700/60',
                  iconActive: 'text-sky-600 dark:text-sky-300',
                  iconIdle: 'text-sky-500/80 group-hover:text-sky-700 dark:text-sky-400/80 dark:group-hover:text-sky-300',
                },
                students: {
                  active: 'bg-gradient-to-r from-rose-50 to-orange-50/80 font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/80 dark:from-rose-950/70 dark:to-orange-950/40 dark:text-rose-300 dark:ring-rose-700/60',
                  iconActive: 'text-rose-600 dark:text-rose-300',
                  iconIdle: 'text-rose-500/80 group-hover:text-rose-700 dark:text-rose-400/80 dark:group-hover:text-rose-300',
                },
                materials: {
                  active: 'bg-gradient-to-r from-teal-50 to-emerald-50/80 font-semibold text-teal-700 ring-1 ring-inset ring-teal-200/80 dark:from-teal-950/70 dark:to-emerald-950/40 dark:text-teal-300 dark:ring-teal-700/60',
                  iconActive: 'text-teal-600 dark:text-teal-300',
                  iconIdle: 'text-teal-500/80 group-hover:text-teal-700 dark:text-teal-400/80 dark:group-hover:text-teal-300',
                },
                assignments: {
                  active: 'bg-gradient-to-r from-amber-50 to-orange-50/80 font-semibold text-amber-700 ring-1 ring-inset ring-amber-200/80 dark:from-amber-950/70 dark:to-orange-950/40 dark:text-amber-300 dark:ring-amber-700/60',
                  iconActive: 'text-amber-600 dark:text-amber-300',
                  iconIdle: 'text-amber-500/80 group-hover:text-amber-700 dark:text-amber-400/80 dark:group-hover:text-amber-300',
                },
                exams: {
                  active: 'bg-gradient-to-r from-indigo-50 to-blue-50/80 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 dark:from-indigo-950/70 dark:to-blue-950/40 dark:text-indigo-300 dark:ring-indigo-700/60',
                  iconActive: 'text-indigo-600 dark:text-indigo-300',
                  iconIdle: 'text-indigo-500/80 group-hover:text-indigo-700 dark:text-indigo-400/80 dark:group-hover:text-indigo-300',
                },
                scores: {
                  active: 'bg-gradient-to-r from-emerald-50 to-cyan-50/80 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200/80 dark:from-emerald-950/70 dark:to-cyan-950/40 dark:text-emerald-300 dark:ring-emerald-700/60',
                  iconActive: 'text-emerald-600 dark:text-emerald-300',
                  iconIdle: 'text-emerald-500/80 group-hover:text-emerald-700 dark:text-emerald-400/80 dark:group-hover:text-emerald-300',
                },
                schedule: {
                  active: 'bg-gradient-to-r from-violet-50 to-indigo-50/80 font-semibold text-violet-700 ring-1 ring-inset ring-violet-200/80 dark:from-violet-950/70 dark:to-indigo-950/40 dark:text-violet-300 dark:ring-violet-700/60',
                  iconActive: 'text-violet-600 dark:text-violet-300',
                  iconIdle: 'text-violet-500/80 group-hover:text-violet-700 dark:text-violet-400/80 dark:group-hover:text-violet-300',
                },
              };
              const palette = colorByKey[entry.key] ?? colorByKey.home;
              return (
                <button
                  key={entry.key}
                  type="button"
                  title={entry.label}
                  aria-current={entry.isActive ? 'page' : undefined}
                  onClick={() => {
                    entry.onClick();
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  className={`group flex cursor-pointer items-center rounded-xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 ${
                    entry.key === 'home' ? 'not-italic ' : ''
                  }${
                    isCompact
                      ? 'mx-auto h-10 w-10 justify-center'
                      : 'w-full justify-between gap-2.5 px-2.5 py-2'
                  } ${
                    entry.isActive
                      ? palette.active
                      : 'font-medium text-slate-700 hover:bg-slate-100/85 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        entry.isActive ? palette.iconActive : palette.iconIdle
                      }`}
                    />
                    {!isCompact && (
                      <span className="truncate text-[13px] leading-5">{entry.label}</span>
                    )}
                  </span>
                  {!isCompact && entry.badge !== undefined && (
                    <span className="font-mono text-[11px] font-bold text-amber-600 tabular-nums dark:text-amber-400">
                      {entry.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <>
            <nav aria-label={tx('Menu chức năng bên phải', 'Right navigation menu')} className="space-y-1">
              {!isCompact && (
                <div className="mb-1 flex items-center justify-end">
                  {isMobileDrawer ? (
                    <button
                      type="button"
                      onClick={onCloseMobile}
                      aria-label={tx('Đóng cột menu bên phải', 'Close right menu')}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onToggleCollapse}
                      aria-label={tx('Thu gọn cột menu bên phải', 'Collapse right sidebar')}
                      title={tx('Thu gọn cột menu (M)', 'Collapse sidebar (M)')}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white dark:focus-visible:outline-blue-400"
                    >
                      <PanelRightClose className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeView === item.id &&
                  !(
                    (role === 'student' || role === 'teacher' || role === 'admin') &&
                    item.id === 'portal' &&
                    activeStudentSection
                  );
                const showAlertCount = isStaff && item.id === 'results' && unreadAlertsCount > 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    title={
                      isCompact
                        ? `${item.label} (${tx('Phím', 'Key')} ${item.shortHint})`
                        : `${tx('Phím tắt', 'Shortcut')}: ${item.shortHint}`
                    }
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      if (item.id === 'portal') {
                        window.requestAnimationFrame(() => {
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        });
                      }
                      onNavigate(item.id);
                      if (isMobileDrawer) onCloseMobile();
                    }}
                    className={`group flex cursor-pointer items-center rounded-xl transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 ${
                      item.id === 'portal' ? 'not-italic ' : ''
                    }${
                      isCompact
                        ? 'mx-auto h-10 w-10 justify-center'
                        : 'w-full justify-between gap-2.5 px-2.5 py-2'
                    } ${
                      isActive
                        ? item.activeClass
                        : 'font-medium text-slate-700 hover:bg-slate-100/85 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isActive ? item.iconActiveClass : item.iconIdleClass
                        }`}
                      />
                      {!isCompact && (
                        <span className="truncate text-[13px] leading-5">{item.label}</span>
                      )}
                    </span>

                    {!isCompact && (
                      <span className="flex shrink-0 items-center gap-1.5">
                        {showAlertCount && (
                          <span className="font-mono text-[11px] font-bold text-red-600 tabular-nums dark:text-red-400">
                            {unreadAlertsCount}
                          </span>
                        )}
                        <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-slate-200/90 bg-slate-50 px-1 font-mono text-[10px] font-semibold text-slate-400 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">
                          {item.shortHint}
                        </kbd>
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Portal Sections (Student & Teacher outside class) */}
            {(role === 'student' || role === 'teacher') && onSelectStudentSection && (
              <>
                <div className="mx-1 h-px bg-slate-200/80 dark:bg-slate-800" />
                <nav
                  aria-label={
                    role === 'teacher' ? t.sidebarTeacherSectionHeading : t.sidebarStudentSectionHeading
                  }
                  className="space-y-1"
                >
                  {STUDENT_SECTION_ITEMS.filter(
                    (sec) => !(sec.studentOnly && role !== 'student'),
                  ).map((sec) => {
                    const Icon = sec.icon;
                    const secLabel = sectionLabelById[sec.id] ?? sec.label;
                    const isActive =
                      activeView === 'portal' && activeStudentSection === sec.id;
                    const showPending =
                      role === 'teacher' &&
                      sec.id === 'classes' &&
                      pendingJoinRequestsCount > 0;

                    return (
                      <button
                        key={sec.id}
                        type="button"
                        title={secLabel}
                        onClick={() => {
                          onSelectStudentSection(sec.id);
                          if (isMobileDrawer) onCloseMobile();
                        }}
                        className={`group flex cursor-pointer items-center rounded-xl transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400 ${
                          isCompact
                            ? 'mx-auto h-10 w-10 justify-center'
                            : 'w-full justify-between gap-2.5 px-2.5 py-2'
                        } ${
                          isActive
                            ? sec.activeClass
                            : 'font-medium text-slate-700 hover:bg-slate-100/85 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive ? sec.iconActiveClass : sec.iconIdleClass
                            }`}
                          />
                          {!isCompact && (
                            <span className="truncate text-[13px] leading-5">{secLabel}</span>
                          )}
                        </span>
                        {!isCompact && showPending && (
                          <span className="font-mono text-[11px] font-bold text-amber-600 tabular-nums dark:text-amber-400">
                            {pendingJoinRequestsCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </>
            )}
          </>
        )}

        <div className="mx-1 h-px bg-slate-200/80 dark:bg-slate-800" />

        {/* Quick Actions & Utilities */}
        <div className="space-y-1">
          {!isCompact && (
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              {t.sidebarUtilitiesHeading}
            </p>
          )}

          <button
            type="button"
            title={t.settingsTitle}
            onClick={() => {
              onOpenSettings();
              if (isMobileDrawer) onCloseMobile();
            }}
            className={`group flex cursor-pointer items-center rounded-lg font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100/90 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white dark:focus-visible:outline-blue-400 ${
              isCompact
                ? 'mx-auto h-10 w-10 justify-center'
                : 'w-full gap-2.5 px-2.5 py-2'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0 text-slate-500 transition-colors group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200" />
            {!isCompact && (
              <span className="truncate text-[13px] leading-5">{t.sidebarSettingsLabel}</span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Session Footer */}
      {currentUser && (
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          {isCompact ? (
            <div className="flex justify-center">
              <button
                type="button"
                title={`${t.menuLogout} (${currentUser.fullName})`}
                onClick={onLogout}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-red-600 transition-colors hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                onLogout();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.menuLogout}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent right-hand collapsible sidebar */}
      <aside
        aria-label={tx('Thanh menu bên phải', 'Right sidebar')}
        className={`no-print hidden shrink-0 border-l border-indigo-100/90 bg-white/90 backdrop-blur-md transition-[width] duration-150 ease-out md:sticky md:top-16 md:block md:h-[calc(100vh-4rem)] dark:border-[#162C66] dark:bg-[#071333]/92 ${
          collapsed ? 'w-16' : 'w-64'
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile slide-over right drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs md:hidden dark:bg-slate-950/75"
          onClick={onCloseMobile}
        >
          <aside
            aria-label={tx('Thanh menu bên phải trên di động', 'Mobile right sidebar')}
            className="h-full w-72 border-l border-indigo-100 bg-white/95 shadow-2xl backdrop-blur-md dark:border-[#162C66] dark:bg-[#071333]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
