import type { SubjectId } from '../types/exam';

export interface SubjectThemeTokens {
  key: string;
  gradientBar: string;
  iconBg: string;
  softBg: string;
  softBorder: string;
  accentText: string;
  hoverBorder: string;
  solidBtn: string;
  ringAccent: string;
}

export interface ModuleAccentTokens {
  gradientBar: string;
  iconBg: string;
  softBg: string;
  softBorder: string;
  accentText: string;
  hoverBorder: string;
}

const SUBJECT_PRESETS: Record<string, SubjectThemeTokens> = {
  toan: {
    key: 'toan',
    gradientBar: 'from-[#0057FF] via-[#2563EB] to-[#06B6D4]',
    iconBg: 'bg-gradient-to-br from-[#0057FF] to-[#0284C7] text-white shadow-sm shadow-blue-500/25',
    softBg: 'bg-blue-50/75 dark:bg-blue-950/35',
    softBorder: 'border-blue-200/80 dark:border-blue-700/50',
    accentText: 'text-blue-700 dark:text-sky-300',
    hoverBorder: 'hover:border-blue-300 dark:hover:border-sky-500/60',
    solidBtn: 'bg-gradient-to-r from-[#0057FF] to-[#0284C7] text-white hover:from-[#0046D5] hover:to-[#0369A1]',
    ringAccent: 'ring-blue-500/20 dark:ring-sky-400/25',
  },
  vat_li: {
    key: 'vat_li',
    gradientBar: 'from-[#0284C7] via-[#06B6D4] to-[#22D3EE]',
    iconBg: 'bg-gradient-to-br from-[#0284C7] to-[#06B6D4] text-white shadow-sm shadow-cyan-500/25',
    softBg: 'bg-cyan-50/75 dark:bg-cyan-950/35',
    softBorder: 'border-cyan-200/80 dark:border-cyan-700/50',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    hoverBorder: 'hover:border-cyan-300 dark:hover:border-cyan-500/60',
    solidBtn: 'bg-gradient-to-r from-[#0284C7] to-[#06B6D4] text-white hover:from-[#0369A1] hover:to-[#0891B2]',
    ringAccent: 'ring-cyan-500/20 dark:ring-cyan-400/25',
  },
  hoa_hoc: {
    key: 'hoa_hoc',
    gradientBar: 'from-[#059669] via-[#10B981] to-[#14B8A6]',
    iconBg: 'bg-gradient-to-br from-[#059669] to-[#14B8A6] text-white shadow-sm shadow-emerald-500/25',
    softBg: 'bg-emerald-50/75 dark:bg-emerald-950/35',
    softBorder: 'border-emerald-200/80 dark:border-emerald-700/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-500/60',
    solidBtn: 'bg-gradient-to-r from-[#059669] to-[#0D9488] text-white hover:from-[#047857] hover:to-[#0F766E]',
    ringAccent: 'ring-emerald-500/20 dark:ring-emerald-400/25',
  },
  tin_hoc: {
    key: 'tin_hoc',
    gradientBar: 'from-[#6D28D9] via-[#7C3AED] to-[#A855F7]',
    iconBg: 'bg-gradient-to-br from-[#6D28D9] to-[#9333EA] text-white shadow-sm shadow-violet-500/25',
    softBg: 'bg-violet-50/75 dark:bg-violet-950/35',
    softBorder: 'border-violet-200/80 dark:border-violet-700/50',
    accentText: 'text-violet-700 dark:text-violet-300',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-500/60',
    solidBtn: 'bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] text-white hover:from-[#5B21B6] hover:to-[#6D28D9]',
    ringAccent: 'ring-violet-500/20 dark:ring-violet-400/25',
  },
  tieng_anh: {
    key: 'tieng_anh',
    gradientBar: 'from-[#E11D48] via-[#F43F5E] to-[#FB7185]',
    iconBg: 'bg-gradient-to-br from-[#E11D48] to-[#F97316] text-white shadow-sm shadow-rose-500/25',
    softBg: 'bg-rose-50/75 dark:bg-rose-950/35',
    softBorder: 'border-rose-200/80 dark:border-rose-700/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-500/60',
    solidBtn: 'bg-gradient-to-r from-[#E11D48] to-[#F97316] text-white hover:from-[#BE123C] hover:to-[#EA580C]',
    ringAccent: 'ring-rose-500/20 dark:ring-rose-400/25',
  },
};

const FALLBACK_PALETTES: SubjectThemeTokens[] = [
  {
    key: 'indigo',
    gradientBar: 'from-[#4F46E5] via-[#6366F1] to-[#38BDF8]',
    iconBg: 'bg-gradient-to-br from-[#4F46E5] to-[#6366F1] text-white shadow-sm shadow-indigo-500/25',
    softBg: 'bg-indigo-50/75 dark:bg-indigo-950/35',
    softBorder: 'border-indigo-200/80 dark:border-indigo-700/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-500/60',
    solidBtn: 'bg-gradient-to-r from-[#4F46E5] to-[#2563EB] text-white hover:from-[#4338CA] hover:to-[#1D4ED8]',
    ringAccent: 'ring-indigo-500/20 dark:ring-indigo-400/25',
  },
  {
    key: 'amber',
    gradientBar: 'from-[#D97706] via-[#F59E0B] to-[#F97316]',
    iconBg: 'bg-gradient-to-br from-[#D97706] to-[#F97316] text-white shadow-sm shadow-amber-500/25',
    softBg: 'bg-amber-50/80 dark:bg-amber-950/35',
    softBorder: 'border-amber-200/80 dark:border-amber-700/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-500/60',
    solidBtn: 'bg-gradient-to-r from-[#D97706] to-[#EA580C] text-white hover:from-[#B45309] hover:to-[#C2410C]',
    ringAccent: 'ring-amber-500/20 dark:ring-amber-400/25',
  },
  {
    key: 'teal',
    gradientBar: 'from-[#0D9488] via-[#14B8A6] to-[#06B6D4]',
    iconBg: 'bg-gradient-to-br from-[#0D9488] to-[#06B6D4] text-white shadow-sm shadow-teal-500/25',
    softBg: 'bg-teal-50/75 dark:bg-teal-950/35',
    softBorder: 'border-teal-200/80 dark:border-teal-700/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    hoverBorder: 'hover:border-teal-300 dark:hover:border-teal-500/60',
    solidBtn: 'bg-gradient-to-r from-[#0D9488] to-[#0891B2] text-white hover:from-[#0F766E] hover:to-[#0E7490]',
    ringAccent: 'ring-teal-500/20 dark:ring-teal-400/25',
  },
  {
    key: 'fuchsia',
    gradientBar: 'from-[#C026D3] via-[#D946EF] to-[#EC4899]',
    iconBg: 'bg-gradient-to-br from-[#C026D3] to-[#EC4899] text-white shadow-sm shadow-fuchsia-500/25',
    softBg: 'bg-fuchsia-50/75 dark:bg-fuchsia-950/35',
    softBorder: 'border-fuchsia-200/80 dark:border-fuchsia-700/50',
    accentText: 'text-fuchsia-700 dark:text-fuchsia-300',
    hoverBorder: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-500/60',
    solidBtn: 'bg-gradient-to-r from-[#C026D3] to-[#DB2777] text-white hover:from-[#A21CAF] hover:to-[#BE185D]',
    ringAccent: 'ring-fuchsia-500/20 dark:ring-fuchsia-400/25',
  },
];

export function getSubjectTheme(subjectId?: SubjectId | string): SubjectThemeTokens {
  if (!subjectId) {
    return SUBJECT_PRESETS.toan;
  }
  const normalized = subjectId.toLowerCase().trim();
  if (SUBJECT_PRESETS[normalized]) {
    return SUBJECT_PRESETS[normalized];
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
}

export const MODULE_ACCENTS = {
  classroom: {
    gradientBar: 'from-[#0057FF] via-[#0EA5E9] to-[#06B6D4]',
    iconBg: 'bg-gradient-to-br from-[#0057FF] to-[#0EA5E9] text-white shadow-sm shadow-blue-500/25',
    softBg: 'bg-blue-50/70 dark:bg-blue-950/30',
    softBorder: 'border-blue-200/80 dark:border-blue-700/50',
    accentText: 'text-blue-700 dark:text-sky-300',
    hoverBorder: 'hover:border-blue-300 dark:hover:border-sky-500/60',
  },
  exam: {
    gradientBar: 'from-[#4F46E5] via-[#2563EB] to-[#38BDF8]',
    iconBg: 'bg-gradient-to-br from-[#4F46E5] to-[#2563EB] text-white shadow-sm shadow-indigo-500/25',
    softBg: 'bg-indigo-50/70 dark:bg-indigo-950/30',
    softBorder: 'border-indigo-200/80 dark:border-indigo-700/50',
    accentText: 'text-indigo-700 dark:text-indigo-300',
    hoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-500/60',
  },
  materials: {
    gradientBar: 'from-[#0D9488] via-[#10B981] to-[#06B6D4]',
    iconBg: 'bg-gradient-to-br from-[#0D9488] to-[#10B981] text-white shadow-sm shadow-teal-500/25',
    softBg: 'bg-teal-50/70 dark:bg-teal-950/30',
    softBorder: 'border-teal-200/80 dark:border-teal-700/50',
    accentText: 'text-teal-700 dark:text-teal-300',
    hoverBorder: 'hover:border-teal-300 dark:hover:border-teal-500/60',
  },
  assignments: {
    gradientBar: 'from-[#F59E0B] via-[#F97316] to-[#FB7185]',
    iconBg: 'bg-gradient-to-br from-[#F59E0B] to-[#F97316] text-white shadow-sm shadow-orange-500/25',
    softBg: 'bg-amber-50/75 dark:bg-amber-950/30',
    softBorder: 'border-amber-200/80 dark:border-amber-700/50',
    accentText: 'text-amber-700 dark:text-amber-300',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-500/60',
  },
  results: {
    gradientBar: 'from-[#059669] via-[#10B981] to-[#06B6D4]',
    iconBg: 'bg-gradient-to-br from-[#059669] to-[#06B6D4] text-white shadow-sm shadow-emerald-500/25',
    softBg: 'bg-emerald-50/70 dark:bg-emerald-950/30',
    softBorder: 'border-emerald-200/80 dark:border-emerald-700/50',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-500/60',
  },
  schedule: {
    gradientBar: 'from-[#7C3AED] via-[#6366F1] to-[#3B82F6]',
    iconBg: 'bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white shadow-sm shadow-violet-500/25',
    softBg: 'bg-violet-50/70 dark:bg-violet-950/30',
    softBorder: 'border-violet-200/80 dark:border-violet-700/50',
    accentText: 'text-violet-700 dark:text-violet-300',
    hoverBorder: 'hover:border-violet-300 dark:hover:border-violet-500/60',
  },
  admin: {
    gradientBar: 'from-[#E11D48] via-[#F97316] to-[#F59E0B]',
    iconBg: 'bg-gradient-to-br from-[#E11D48] to-[#F97316] text-white shadow-sm shadow-rose-500/25',
    softBg: 'bg-rose-50/70 dark:bg-rose-950/30',
    softBorder: 'border-rose-200/80 dark:border-rose-700/50',
    accentText: 'text-rose-700 dark:text-rose-300',
    hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-500/60',
  },
} satisfies Record<string, ModuleAccentTokens>;
