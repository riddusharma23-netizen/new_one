import * as XLSX from "xlsx";
import type { ResultData, ResultSubject } from "@/app/student-corner/result/types";

export const SUBJECTS = [
  "hindi",
  "mathematics",
  "sanskrit",
  "english",
  "science",
  "social_science",
  "computer",
  "general_knowledge",
  "sports",
  "art",
] as const;

export const ALL_CLASSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const EXCLUDED_PUBLIC_RESULT_CLASSES = [8, 10, 12] as const;

export const PUBLIC_RESULT_CLASSES = ALL_CLASSES.filter(
  (c) => !(EXCLUDED_PUBLIC_RESULT_CLASSES as readonly number[]).includes(c)
);

export const EXAMS = ["monthly", "half_yearly", "annual"] as const;
export type Exam = (typeof EXAMS)[number];

export type Class11Stream = "science_math" | "science_bio" | "arts";

export const CLASS_11_STREAM_OPTIONS: Array<{
  id: Class11Stream;
  label: string;
  hindiLabel: string;
  subjectKeys: string[];
}> = [
  {
    id: "science_math",
    label: "Science (Maths)",
    hindiLabel: "विज्ञान (गणित)",
    subjectKeys: ["hindi", "english", "physics", "chemistry", "mathematics", "naitik_khel"],
  },
  {
    id: "science_bio",
    label: "Science (Biology)",
    hindiLabel: "विज्ञान (जीव विज्ञान)",
    subjectKeys: ["hindi", "english", "physics", "chemistry", "biology", "naitik_khel"],
  },
  {
    id: "arts",
    label: "Arts",
    hindiLabel: "कला वर्ग",
    subjectKeys: ["hindi", "english", "sociology", "home_science", "art", "naitik_khel"],
  },
];

export type SubjectConfig = {
  subject_key: string;
  subject_name: string;
  display_order: number;
  monthly_max: number;
  half_yearly_max: number;
  annual_max: number;
  half_yearly_practical_max?: number;
  annual_practical_max?: number;
  is_aggregate?: boolean;
  stream?: string | null;
};

export const DEFAULT_SUBJECT_CONFIG: SubjectConfig[] = [
  { subject_key: "hindi", subject_name: "Hindi", display_order: 1, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "mathematics", subject_name: "Mathematics", display_order: 2, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "sanskrit", subject_name: "Sanskrit", display_order: 3, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "english", subject_name: "English", display_order: 4, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "science", subject_name: "Science", display_order: 5, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "social_science", subject_name: "Social Science", display_order: 6, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "computer", subject_name: "Computer", display_order: 7, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "general_knowledge", subject_name: "General Knowledge", display_order: 8, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "sports", subject_name: "Sports and Physical Education", display_order: 9, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "art", subject_name: "Art", display_order: 10, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
];

export const DEFAULT_CLASS_9_CONFIG: SubjectConfig[] = [
  { subject_key: "hindi", subject_name: "Hindi", display_order: 1, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
  { subject_key: "english", subject_name: "English", display_order: 2, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
  { subject_key: "math_home_science", subject_name: "Math/Home Science", display_order: 3, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
  { subject_key: "social_science", subject_name: "Social Science", display_order: 4, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
  { subject_key: "science", subject_name: "Science", display_order: 5, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
  { subject_key: "art", subject_name: "Art", display_order: 6, monthly_max: 30, half_yearly_max: 70, annual_max: 70, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true },
];

export const DEFAULT_CLASS_11_CONFIG: SubjectConfig[] = [
  { subject_key: "hindi", subject_name: "Hindi", display_order: 1, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true, stream: "common" },
  { subject_key: "english", subject_name: "English", display_order: 2, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true, stream: "common" },
  { subject_key: "physics", subject_name: "Physics", display_order: 3, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 30, annual_practical_max: 30, is_aggregate: true, stream: "science" },
  { subject_key: "chemistry", subject_name: "Chemistry", display_order: 4, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 30, annual_practical_max: 30, is_aggregate: true, stream: "science" },
  { subject_key: "mathematics", subject_name: "Mathematics", display_order: 5, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true, stream: "science_math" },
  { subject_key: "biology", subject_name: "Biology", display_order: 6, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 30, annual_practical_max: 30, is_aggregate: true, stream: "science_bio" },
  { subject_key: "sociology", subject_name: "Sociology", display_order: 7, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true, stream: "arts" },
  { subject_key: "home_science", subject_name: "Home Science", display_order: 8, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 30, annual_practical_max: 30, is_aggregate: true, stream: "arts" },
  { subject_key: "art", subject_name: "Art", display_order: 9, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 0, annual_practical_max: 0, is_aggregate: true, stream: "arts" },
  { subject_key: "naitik_khel", subject_name: "Moral, Sports & Physical Education", display_order: 10, monthly_max: 0, half_yearly_max: 100, annual_max: 100, half_yearly_practical_max: 30, annual_practical_max: 30, is_aggregate: false, stream: "common" },
];

export function getDefaultSubjectConfigForClass(classNo: number): SubjectConfig[] {
  if (classNo === 9) return DEFAULT_CLASS_9_CONFIG;
  if (classNo === 11) return DEFAULT_CLASS_11_CONFIG;
  return DEFAULT_SUBJECT_CONFIG;
}

export type ResultSettings = {
  passPercentage: number;
  minSubjectPercentage: number | null;
  schoolName: string;
};

export type ParsedMark = {
  marks: number | null;
  is_absent: boolean;
  practical_marks?: number | null;
  is_practical_absent?: boolean;
};

export type ParsedStudent = {
  row: number;
  roll_no: number;
  register_no: string | null;
  stream?: Class11Stream | null;
  name: string;
  name_normalized: string;
  father_name: string | null;
  mother_name: string | null;
  dob: string | null;
  marks: Record<Exam, Record<string, ParsedMark>>;
  monthly_total: number;
  half_yearly_total: number;
  annual_total: number;
  grand_total: number;
  percentage: number;
  result: "PASS" | "FAIL";
  warnings: string[];
  errors: string[];
};

export type UniversalParsedStudent = ParsedStudent & {
  class_no: number;
  session: string;
};

export type MaxTotals = {
  monthly: number;
  half_yearly: number;
  annual: number;
  grand: number;
};

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const ROMAN_CLASS_MAP: Record<string, number> = {
  i: 1,
  ii: 2,
  iii: 3,
  iv: 4,
  v: 5,
  vi: 6,
  vii: 7,
  viii: 8,
  ix: 9,
  x: 10,
  xi: 11,
  xii: 12,
};

/** Normalize academic session inputs such as "2024-25", "2024-2025", or "2024/25" into YYYY-YY. */
export function normalizeSessionValue(value: unknown): string | null {
  const raw = cleanText(value);
  if (!raw) return null;

  const shortMatch = raw.match(/^(\d{4})\s*[-/]\s*(\d{2})$/);
  if (shortMatch) {
    return `${shortMatch[1]}-${shortMatch[2]}`;
  }

  const longMatch = raw.match(/^(\d{4})\s*[-/]\s*(\d{4})$/);
  if (longMatch) {
    const startYear = Number(longMatch[1]);
    const endYear = Number(longMatch[2]);
    if (endYear === startYear + 1) {
      return `${startYear}-${String(endYear % 100).padStart(2, "0")}`;
    }
  }

  return null;
}

/** Parse class labels like "6", "Class 6", "6th", or "VI" into an integer 1-12. */
export function parseClassNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 1 && value <= 12 ? value : null;
  }
  const raw = cleanText(value);
  if (!raw) return null;

  const stripped = raw
    .toLowerCase()
    .replace(/^(class|std|standard|grade)[\s.:_-]*/i, "")
    .replace(/(st|nd|rd|th)$/i, "")
    .trim();

  if (/^\d{1,2}$/.test(stripped)) {
    const num = Number(stripped);
    return num >= 1 && num <= 12 ? num : null;
  }

  return ROMAN_CLASS_MAP[stripped] ?? null;
}

export function normalizeName(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function cleanText(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatValidYmd(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDobValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;

  if (typeof value === "number" && Number.isFinite(value)) {
    const serial = Math.floor(value);
    if (serial < 1) return null;
    // Excel serial dates count from 1899-12-30 (for serial >= 61 after the 1900 leap-year quirk)
    const adjusted = serial < 60 ? serial + 1 : serial;
    const utcDate = new Date(Date.UTC(1899, 11, 30) + adjusted * 86_400_000);
    return formatValidYmd(
      utcDate.getUTCFullYear(),
      utcDate.getUTCMonth() + 1,
      utcDate.getUTCDate()
    );
  }

  if (value instanceof Date && !Number.isNaN(value.valueOf())) {
    return formatValidYmd(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }

  const raw = cleanText(value);
  if (!raw) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoMatch) {
    return formatValidYmd(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // DD-MMM-YYYY or DD/MMM/YYYY or DD MMM YYYY (e.g. 4-Aug-2013, 11/Sep/2013)
  const namedMonthMatch = raw.match(/^(\d{1,2})[-\s/]([A-Za-z]+)[-\s/](\d{2,4})$/);
  if (namedMonthMatch) {
    const day = Number(namedMonthMatch[1]);
    const month = MONTH_MAP[namedMonthMatch[2].toLowerCase()];
    let year = Number(namedMonthMatch[3]);
    if (year < 100) year += year >= 50 ? 1900 : 2000;
    if (month) return formatValidYmd(year, month, day);
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return formatValidYmd(Number(dmyMatch[3]), Number(dmyMatch[2]), Number(dmyMatch[1]));
  }

  return null;
}

export function formatMysqlDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.valueOf())) return null;
    return formatValidYmd(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  return parseDobValue(str);
}

export function computeMaxTotals(config: SubjectConfig[]): MaxTotals {
  let monthly = 0;
  let half_yearly = 0;
  let annual = 0;
  for (const subject of config) {
    if (subject.is_aggregate === false) continue;
    monthly += Number(subject.monthly_max) || 0;
    half_yearly += Number(subject.half_yearly_max) || 0;
    annual += Number(subject.annual_max) || 0;
  }
  return {
    monthly: round2(monthly),
    half_yearly: round2(half_yearly),
    annual: round2(annual),
    grand: round2(monthly + half_yearly + annual),
  };
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function normalizeClass11Stream(value: unknown): Class11Stream | null {
  const cleaned = cleanText(value).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleaned) return null;
  if (
    cleaned === "sciencemath" ||
    cleaned === "sciencemaths" ||
    cleaned === "pcm" ||
    cleaned === "math" ||
    cleaned === "maths" ||
    cleaned === "mathematics"
  ) {
    return "science_math";
  }
  if (
    cleaned === "sciencebio" ||
    cleaned === "sciencebiology" ||
    cleaned === "pcb" ||
    cleaned === "bio" ||
    cleaned === "biology"
  ) {
    return "science_bio";
  }
  if (cleaned === "arts" || cleaned === "art" || cleaned === "humanities") {
    return "arts";
  }
  return null;
}

function hasFilledMark(cell?: ParsedMark): boolean {
  if (!cell) return false;
  return (
    cell.is_absent ||
    cell.is_practical_absent === true ||
    (cell.marks !== null && cell.marks !== undefined) ||
    (cell.practical_marks !== null && cell.practical_marks !== undefined)
  );
}

export function inferClass11Stream(
  marks?: Partial<Record<Exam, Record<string, ParsedMark>>>,
  explicitStream?: Class11Stream | string | null
): Class11Stream {
  const normalized = normalizeClass11Stream(explicitStream);
  if (normalized) return normalized;

  const hasSub = (key: string) =>
    hasFilledMark(marks?.half_yearly?.[key]) || hasFilledMark(marks?.annual?.[key]);

  if (hasSub("biology")) return "science_bio";
  if (hasSub("mathematics")) return "science_math";
  if (hasSub("sociology") || hasSub("home_science") || hasSub("art")) return "arts";
  if (hasSub("physics") || hasSub("chemistry")) return "science_math";
  return "science_math";
}

export function getEffectiveConfigForStudent(
  classNo: number,
  config: SubjectConfig[],
  stream?: Class11Stream | string | null,
  marks?: Partial<Record<Exam, Record<string, ParsedMark>>>
): SubjectConfig[] {
  const base =
    config.length > 0
      ? [...config].sort((a, b) => a.display_order - b.display_order)
      : [...getDefaultSubjectConfigForClass(classNo)];

  if (classNo !== 11) {
    return base;
  }

  const resolvedStream = inferClass11Stream(marks, stream);
  const option =
    CLASS_11_STREAM_OPTIONS.find((opt) => opt.id === resolvedStream) ??
    CLASS_11_STREAM_OPTIONS[0];

  const byKey = new Map<string, SubjectConfig>();
  for (const s of DEFAULT_CLASS_11_CONFIG) {
    byKey.set(s.subject_key, s);
  }
  for (const s of base) {
    byKey.set(s.subject_key, s);
  }

  return option.subjectKeys
    .map((key) => byKey.get(key))
    .filter((s): s is SubjectConfig => Boolean(s));
}

export function getSubjectPartLimits(
  classNo: number,
  subject: SubjectConfig,
  exam: Exam
): {
  totalMax: number;
  theoryMax: number;
  practicalMax: number;
  hasPractical: boolean;
  flexiblePractical: boolean;
} {
  const totalMax = Number(subject[`${exam}_max` as keyof SubjectConfig]) || 0;
  if (classNo !== 11 || exam === "monthly" || totalMax <= 0) {
    return {
      totalMax,
      theoryMax: totalMax,
      practicalMax: 0,
      hasPractical: false,
      flexiblePractical: false,
    };
  }

  if (subject.subject_key === "naitik_khel") {
    return {
      totalMax,
      theoryMax: totalMax,
      practicalMax: 50,
      hasPractical: true,
      flexiblePractical: true,
    };
  }

  if (subject.subject_key === "art") {
    return {
      totalMax,
      theoryMax: totalMax,
      practicalMax: 30,
      hasPractical: true,
      flexiblePractical: true,
    };
  }

  const configPracMax = Number(subject[`${exam}_practical_max` as keyof SubjectConfig]) || 0;
  if (configPracMax > 0) {
    return {
      totalMax,
      theoryMax: Math.max(0, round2(totalMax - configPracMax)),
      practicalMax: configPracMax,
      hasPractical: true,
      flexiblePractical: false,
    };
  }

  return {
    totalMax,
    theoryMax: totalMax,
    practicalMax: 0,
    hasPractical: false,
    flexiblePractical: false,
  };
}

export function getParsedMarkTotal(cell?: ParsedMark): number {
  if (!cell) return 0;
  const theory = !cell.is_absent && cell.marks !== null && cell.marks !== undefined ? Number(cell.marks) : 0;
  const practical =
    !cell.is_practical_absent &&
    cell.practical_marks !== null &&
    cell.practical_marks !== undefined
      ? Number(cell.practical_marks)
      : 0;
  return round2(theory + practical);
}

export function calculateStudentResult(
  marks: Record<Exam, Record<string, ParsedMark>>,
  config: SubjectConfig[],
  settings: Pick<ResultSettings, "passPercentage" | "minSubjectPercentage"> = {
    passPercentage: 33,
    minSubjectPercentage: null,
  }
) {
  const aggregateSubjects = config.filter((s) => s.is_aggregate !== false);
  const maxTotals = computeMaxTotals(aggregateSubjects);
  const totals: Record<Exam, number> = {
    monthly: 0,
    half_yearly: 0,
    annual: 0,
  };

  let subjectRulePassed = true;

  for (const subject of aggregateSubjects) {
    let subjectObtain = 0;
    let subjectMax = 0;

    for (const exam of EXAMS) {
      const cell = marks[exam]?.[subject.subject_key];
      const val = getParsedMarkTotal(cell);
      totals[exam] += val;
      subjectObtain += val;
      subjectMax += Number(subject[`${exam}_max` as keyof SubjectConfig]) || 0;
    }

    if (
      settings.minSubjectPercentage !== null &&
      settings.minSubjectPercentage > 0 &&
      subjectMax > 0
    ) {
      const subjectPct = (subjectObtain / subjectMax) * 100;
      if (subjectPct < settings.minSubjectPercentage) {
        subjectRulePassed = false;
      }
    }
  }

  const monthly_total = round2(totals.monthly);
  const half_yearly_total = round2(totals.half_yearly);
  const annual_total = round2(totals.annual);
  const grand_total = round2(monthly_total + half_yearly_total + annual_total);
  const percentage = maxTotals.grand > 0 ? round2((grand_total / maxTotals.grand) * 100) : 0;
  const passed = percentage >= settings.passPercentage && subjectRulePassed;

  return {
    monthly_total,
    half_yearly_total,
    annual_total,
    grand_total,
    percentage,
    result: (passed ? "PASS" : "FAIL") as "PASS" | "FAIL",
  };
}

export function computeDivision(percentage: number, result: "PASS" | "FAIL"): string | null {
  if (result !== "PASS") return null;
  if (percentage >= 60) return "First";
  if (percentage >= 45) return "Second";
  if (percentage >= 33) return "Third";
  return null;
}

export function parseMarkCell(
  value: unknown,
  max: number,
  label: string,
  errors: string[],
  warnings: string[]
): ParsedMark {
  if (value === null || value === undefined || cleanText(value) === "") {
    warnings.push(`${label}: blank mark`);
    return { marks: null, is_absent: false };
  }

  const raw = cleanText(value);
  if (/^abs?$/i.test(raw)) {
    return { marks: null, is_absent: true };
  }

  const num = Number(raw);
  if (!Number.isFinite(num)) {
    errors.push(`${label}: marks must be numeric or AB`);
    return { marks: null, is_absent: false };
  }

  if (num < 0 || num > max) {
    errors.push(`${label}: ${num} is outside 0-${max}`);
    return { marks: null, is_absent: false };
  }

  return { marks: round2(num), is_absent: false };
}

function isSessionHeader(headerLower: string): boolean {
  if (!headerLower || headerLower.includes("half")) return false;
  return (
    headerLower.includes("session") ||
    headerLower.includes("academic year") ||
    /^year(\s*\(.*\))?$/.test(headerLower) ||
    headerLower === "yr"
  );
}

function findHeaderRowIndex(rows: unknown[][]): {
  headerRowIndex: number;
  dataStartIndex: number;
  isRecognizedHeader: boolean;
} {
  const limit = Math.min(8, rows.length);
  for (let i = 0; i < limit; i++) {
    const row = rows[i] ?? [];
    const scanLimit = Math.min(12, row.length);
    let rollIdx = -1;
    let hasClassOrName = false;
    for (let c = 0; c < scanLimit; c++) {
      const h = cleanText(row[c]).toLowerCase();
      if (!h) continue;
      if (rollIdx < 0 && h.includes("roll")) {
        rollIdx = c;
      } else if (h === "class" || h.startsWith("class") || h.includes("name")) {
        hasClassOrName = true;
      }
    }
    if (rollIdx >= 0 && hasClassOrName) {
      return { headerRowIndex: i, dataStartIndex: i + 1, isRecognizedHeader: true };
    }
  }
  return { headerRowIndex: 1, dataStartIndex: 2, isRecognizedHeader: false };
}

function parseSubjectColumnMeta(value: unknown): {
  subjectKey: string;
  part: "theory" | "practical";
} | null {
  const original = cleanText(value);
  if (!original) return null;

  const isPractical = /(practical|prac|\(pr\)|प्रयोगात्मक)/i.test(original);
  const raw = original
    .replace(/\([^)]*\)/g, " ")
    .replace(/m\.?m\.?\s*\d+/gi, " ")
    .replace(/\b(theory|practical|prac|optional|marks|th|pr)\b/gi, " ")
    .replace(/प्राप्तांक|प्रयोगात्मक|पूर्णांक/g, " ")
    .replace(/\b\d+\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const hindiAliases: Array<[RegExp, string]> = [
    [/हिंदी|हिन्दी/, "hindi"],
    [/गणित\s*[/\\]\s*गृह\s*विज्ञान|गणित\s+गृह\s*विज्ञान/, "math_home_science"],
    [/गृह\s*विज्ञान/, "home_science"],
    [/समाज\s*शास्त्र|समाजशास्त्र/, "sociology"],
    [/भौतिक(?:\s*विज्ञान)?/, "physics"],
    [/रसायन(?:\s*विज्ञान)?/, "chemistry"],
    [/जीव(?:\s*विज्ञान)?/, "biology"],
    [/नै\.?\s*खेल|नैतिक|शारी\.?\s*शिक्षा|शारीरिक\s*शिक्षा/, "naitik_khel"],
    [/गणित/, "mathematics"],
    [/संस्कृत/, "sanskrit"],
    [/अंग्रेजी|अंग्रेज़ी/, "english"],
    [/सामजिक|सामाजिक/, "social_science"],
    [/विज्ञान/, "science"],
    [/कंप्यूटर|कम्प्यूटर/, "computer"],
    [/सामान्य\s*ज्ञान/, "general_knowledge"],
    [/खेल|शा\.?\s*शिक्षा/, "sports"],
    [/कला/, "art"],
  ];

  for (const [pattern, key] of hindiAliases) {
    if (pattern.test(raw)) {
      return { subjectKey: key, part: isPractical ? "practical" : "theory" };
    }
  }

  const cleaned = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleaned) return null;

  const aliases: Record<string, string> = {
    hindi: "hindi",
    hindilanguage: "hindi",
    math: "mathematics",
    maths: "mathematics",
    mathematics: "mathematics",
    mathematicshomescience: "math_home_science",
    mathhomescience: "math_home_science",
    mathshomescience: "math_home_science",
    mathematicsorhomescience: "math_home_science",
    mathorhomescience: "math_home_science",
    physics: "physics",
    phy: "physics",
    chemistry: "chemistry",
    chem: "chemistry",
    biology: "biology",
    bio: "biology",
    sociology: "sociology",
    soc: "sociology",
    homescience: "home_science",
    homesci: "home_science",
    naitikkhel: "naitik_khel",
    naitik: "naitik_khel",
    naitikyogkhel: "naitik_khel",
    moralphysical: "naitik_khel",
    moralscience: "naitik_khel",
    sanskrit: "sanskrit",
    skt: "sanskrit",
    english: "english",
    eng: "english",
    science: "science",
    sci: "science",
    socialscience: "social_science",
    socialstudies: "social_science",
    socialsci: "social_science",
    social: "social_science",
    samajikvigyan: "social_science",
    sst: "social_science",
    ssc: "social_science",
    computer: "computer",
    comp: "computer",
    generalknowledge: "general_knowledge",
    gk: "general_knowledge",
    sports: "sports",
    sportsandphysicaleducation: "sports",
    sportsphysicaleducation: "sports",
    physicaleducation: "sports",
    sportsphysicalexercise: "sports",
    art: "art",
    drawing: "art",
  };

  const subjectKey = aliases[cleaned] ?? cleaned;
  return { subjectKey, part: isPractical ? "practical" : "theory" };
}

function normalizeSubjectAlias(value: unknown): string {
  return parseSubjectColumnMeta(value)?.subjectKey ?? "";
}

type DynamicSubjectCol = {
  exam: Exam;
  subjectKey: string;
  part: "theory" | "practical";
  col: number;
};

type WorkbookLayout = {
  headerRowIndex: number;
  dataStartIndex: number;
  isClassicPositional: boolean;
  rollCol: number;
  registerCol: number;
  classCol: number;
  sessionCol: number | null;
  streamCol: number | null;
  nameCol: number;
  fatherCol: number;
  motherCol: number;
  dobCol: number;
  subjectCols: Record<Exam, Array<{ subject: SubjectConfig; col: number }>>;
  dynamicSubjectCols: DynamicSubjectCol[];
  totalCols: Record<Exam, number | null>;
  grandTotalCol: number | null;
  percentageCol: number | null;
  resultCol: number | null;
};

function buildStandardLayout(
  sorted: SubjectConfig[],
  dataStartIndex: number,
  headerRowIndex = 1
): WorkbookLayout {
  const starts: Record<Exam, number> = { monthly: 7, half_yearly: 18, annual: 29 };
  const subjectCols = {
    monthly: sorted.map((subject, i) => ({ subject, col: starts.monthly + i })),
    half_yearly: sorted.map((subject, i) => ({ subject, col: starts.half_yearly + i })),
    annual: sorted.map((subject, i) => ({ subject, col: starts.annual + i })),
  };
  return {
    headerRowIndex,
    dataStartIndex,
    isClassicPositional: true,
    rollCol: 0,
    registerCol: 1,
    classCol: 2,
    sessionCol: null,
    streamCol: null,
    nameCol: 3,
    fatherCol: 4,
    motherCol: 5,
    dobCol: 6,
    subjectCols,
    dynamicSubjectCols: [
      ...subjectCols.monthly.map((e) => ({ exam: "monthly" as const, subjectKey: e.subject.subject_key, part: "theory" as const, col: e.col })),
      ...subjectCols.half_yearly.map((e) => ({ exam: "half_yearly" as const, subjectKey: e.subject.subject_key, part: "theory" as const, col: e.col })),
      ...subjectCols.annual.map((e) => ({ exam: "annual" as const, subjectKey: e.subject.subject_key, part: "theory" as const, col: e.col })),
    ],
    totalCols: { monthly: 17, half_yearly: 28, annual: 39 },
    grandTotalCol: 40,
    percentageCol: 41,
    resultCol: 42,
  };
}

function detectExamFromGroupLabel(groupLower: string): Exam | null {
  if (!groupLower) return null;
  if (
    groupLower.includes("month") ||
    groupLower.includes("internal") ||
    groupLower.includes("assess") ||
    groupLower.includes("आन्तरिक") ||
    groupLower.includes("आंतरिक") ||
    groupLower.includes("मूल्यांकन")
  ) {
    return "monthly";
  }
  if (
    groupLower.includes("half") ||
    groupLower.includes("अर्द्ध") ||
    groupLower.includes("अर्ध")
  ) {
    return "half_yearly";
  }
  if (groupLower.includes("annual") || groupLower.includes("वार्षिक")) {
    return "annual";
  }
  return null;
}

function resolveWorkbookLayout(
  sheet: XLSX.WorkSheet,
  rows: unknown[][],
  sorted: SubjectConfig[]
): WorkbookLayout {
  const { headerRowIndex, dataStartIndex, isRecognizedHeader } = findHeaderRowIndex(rows);
  const headerRow = rows[headerRowIndex] ?? [];

  let lastNonEmptyCol = -1;
  for (let c = headerRow.length - 1; c >= 0; c--) {
    if (cleanText(headerRow[c]) !== "") {
      lastNonEmptyCol = c;
      break;
    }
  }

  // Unrecognized placeholder header (e.g. unit test positional fixtures): use classic 43-col layout
  if (!isRecognizedHeader) {
    return buildStandardLayout(sorted, dataStartIndex, headerRowIndex);
  }

  // Dynamic mapping for classic, universal (with Session col), Class 9/11 sheets, or omitted subjects
  const groupRow: unknown[] = headerRowIndex > 0 ? [...(rows[headerRowIndex - 1] ?? [])] : [];
  for (const merge of sheet["!merges"] ?? []) {
    if (merge.s.r <= headerRowIndex - 1 && merge.e.r >= headerRowIndex - 1) {
      const label = cleanText(rows[merge.s.r]?.[merge.s.c]);
      if (label) {
        for (let c = merge.s.c; c <= merge.e.c; c++) {
          if (!cleanText(groupRow[c])) groupRow[c] = label;
        }
      }
    }
  }

  let rollCol = -1;
  let registerCol = -1;
  let classCol = -1;
  let sessionCol: number | null = null;
  let streamCol: number | null = null;
  let nameCol = -1;
  let fatherCol = -1;
  let motherCol = -1;
  let dobCol = -1;
  const studentColIndices = new Set<number>();
  const totalCols: Record<Exam, number | null> = {
    monthly: null,
    half_yearly: null,
    annual: null,
  };
  let grandTotalCol: number | null = null;
  let percentageCol: number | null = null;
  let resultCol: number | null = null;

  const genericTotalCols: number[] = [];

  for (let c = 0; c <= lastNonEmptyCol; c++) {
    const h = cleanText(headerRow[c]).toLowerCase();
    const g = cleanText(groupRow[c]).toLowerCase();
    if (!h) continue;

    if (c <= 12 && !detectExamFromGroupLabel(g)) {
      if (rollCol < 0 && h.includes("roll")) { rollCol = c; studentColIndices.add(c); continue; }
      if (registerCol < 0 && h.includes("reg")) { registerCol = c; studentColIndices.add(c); continue; }
      if (classCol < 0 && (h === "class" || h.startsWith("class"))) { classCol = c; studentColIndices.add(c); continue; }
      if (sessionCol === null && isSessionHeader(h)) { sessionCol = c; studentColIndices.add(c); continue; }
      if (streamCol === null && (h.includes("stream") || h.includes("faculty") || h.includes("वर्ग"))) { streamCol = c; studentColIndices.add(c); continue; }
      if (fatherCol < 0 && h.includes("father")) { fatherCol = c; studentColIndices.add(c); continue; }
      if (motherCol < 0 && h.includes("mother")) { motherCol = c; studentColIndices.add(c); continue; }
      if (dobCol < 0 && (h.includes("birth") || h.includes("dob"))) { dobCol = c; studentColIndices.add(c); continue; }
      if (nameCol < 0 && h.includes("name")) { nameCol = c; studentColIndices.add(c); continue; }
    }

    if (sessionCol === null && isSessionHeader(h)) {
      sessionCol = c;
    } else if (/grand\s*total|सम्पूर्ण\s*योग|महायोग/i.test(h)) {
      grandTotalCol = c;
    } else if (/percentage|^%$|प्रतिशत/i.test(h) || h.includes("%")) {
      percentageCol = c;
    } else if (/^result$|परीक्षाफल/i.test(h) || h.startsWith("result")) {
      resultCol = c;
    } else if (/(monthly|internal|आन्तरिक|आंतरिक).*total/i.test(h)) {
      totalCols.monthly = c;
    } else if (/half[-\s]*yearly.*total|अर्द्धवार्षिक.*योग/i.test(h)) {
      totalCols.half_yearly = c;
    } else if (/annual.*total|वार्षिक.*योग/i.test(h)) {
      totalCols.annual = c;
    } else if (/\btotal\b|योग/i.test(h)) {
      const groupExam = detectExamFromGroupLabel(g);
      if (groupExam) totalCols[groupExam] = c;
      else genericTotalCols.push(c);
    }
  }

  const firstMarkCol = studentColIndices.size > 0 ? Math.max(...studentColIndices) + 1 : 7;
  if (rollCol < 0) rollCol = 0;
  if (registerCol < 0) registerCol = 1;
  if (classCol < 0) classCol = 2;
  if (nameCol < 0) nameCol = 3;
  if (fatherCol < 0) fatherCol = 4;
  if (motherCol < 0) motherCol = 5;
  if (dobCol < 0) dobCol = 6;

  for (const c of genericTotalCols) {
    if (totalCols.monthly === null) totalCols.monthly = c;
    else if (totalCols.half_yearly === null) totalCols.half_yearly = c;
    else if (totalCols.annual === null) totalCols.annual = c;
  }

  // Classic 43-column layout without Session/Stream column
  if (
    sessionCol === null &&
    streamCol === null &&
    rollCol === 0 &&
    classCol === 2 &&
    nameCol === 3 &&
    totalCols.monthly === 17 &&
    totalCols.half_yearly === 28 &&
    totalCols.annual === 39 &&
    lastNonEmptyCol >= 42 &&
    sorted.length === 10
  ) {
    return buildStandardLayout(sorted, dataStartIndex, headerRowIndex);
  }

  const subjectByKey = new Map<string, SubjectConfig>();
  for (const s of sorted) {
    subjectByKey.set(s.subject_key, s);
    subjectByKey.set(normalizeSubjectAlias(s.subject_name), s);
  }

  const subjectCols: WorkbookLayout["subjectCols"] = {
    monthly: [],
    half_yearly: [],
    annual: [],
  };
  const dynamicSubjectCols: DynamicSubjectCol[] = [];

  const summaryCols = new Set(
    [
      sessionCol,
      streamCol,
      totalCols.monthly,
      totalCols.half_yearly,
      totalCols.annual,
      grandTotalCol,
      percentageCol,
      resultCol,
    ].filter((v): v is number => v !== null)
  );

  // Determine exam section boundaries by total columns when groupRow isn't merged/filled
  const orderedTotals = (["monthly", "half_yearly", "annual"] as Exam[])
    .filter((exam) => totalCols[exam] !== null)
    .map((exam) => ({ exam, col: totalCols[exam] as number }))
    .sort((a, b) => a.col - b.col);

  for (let c = firstMarkCol; c <= lastNonEmptyCol; c++) {
    if (summaryCols.has(c)) continue;
    const h = cleanText(headerRow[c]);
    if (!h) continue;

    const g = cleanText(groupRow[c]).toLowerCase();
    let exam = detectExamFromGroupLabel(g);
    if (!exam) {
      const nextTotal = orderedTotals.find((t) => c < t.col);
      if (nextTotal) exam = nextTotal.exam;
    }

    if (!exam) continue;

    const meta = parseSubjectColumnMeta(h);
    if (!meta) continue;

    dynamicSubjectCols.push({
      exam,
      subjectKey: meta.subjectKey,
      part: meta.part,
      col: c,
    });

    if (meta.part === "theory") {
      const subject = subjectByKey.get(meta.subjectKey);
      if (subject && !subjectCols[exam].some((entry) => entry.subject.subject_key === subject.subject_key)) {
        subjectCols[exam].push({ subject, col: c });
      }
    }
  }

  return {
    headerRowIndex,
    dataStartIndex,
    isClassicPositional: false,
    rollCol,
    registerCol,
    classCol,
    sessionCol,
    streamCol,
    nameCol,
    fatherCol,
    motherCol,
    dobCol,
    subjectCols,
    dynamicSubjectCols,
    totalCols,
    grandTotalCol,
    percentageCol,
    resultCol,
  };
}

export function detectResultWorkbookClass(buffer: ArrayBuffer): number | null {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return null;

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  });

  const { headerRowIndex, dataStartIndex, isRecognizedHeader } = findHeaderRowIndex(rows);
  let classCol = 2;
  if (isRecognizedHeader) {
    const headerRow = rows[headerRowIndex] ?? [];
    for (let c = 0; c <= Math.min(10, headerRow.length - 1); c++) {
      const h = cleanText(headerRow[c]).toLowerCase();
      if (h === "class" || h.startsWith("class")) {
        classCol = c;
        break;
      }
    }
  }

  const classes = new Set<number>();
  for (const row of rows.slice(dataStartIndex)) {
    const values = row as unknown[];
    const sheetClass = parseClassNumber(values[classCol]);
    if (sheetClass !== null) {
      classes.add(sheetClass);
    }
  }

  return classes.size === 1 ? classes.values().next().value ?? null : null;
}

function detectTitleSession(rows: unknown[][], beforeRow: number): string | null {
  for (let r = 0; r < beforeRow; r++) {
    for (const cell of rows[r] ?? []) {
      const text = cleanText(cell);
      if (!text) continue;
      const match = text.match(/\b(\d{4}\s*[-/]\s*(?:\d{4}|\d{2}))\b/);
      if (match) {
        const normalized = normalizeSessionValue(match[1]);
        if (normalized) return normalized;
      }
    }
  }
  return null;
}

function resolveSubjectKeyForClass(classNo: number, subjectKey: string): string {
  if (classNo === 9 && (subjectKey === "mathematics" || subjectKey === "home_science")) {
    return "math_home_science";
  }
  return subjectKey;
}

function parseRowMarksAndTotals(
  sheet: XLSX.WorkSheet,
  rows: unknown[][],
  index: number,
  layout: WorkbookLayout,
  sorted: SubjectConfig[],
  passPercentage: number,
  minSubjectPercentage: number | null,
  errors: string[],
  warnings: string[],
  classNo = 0
) {
  const row = rows[index] ?? [];
  const examLabels: Record<Exam, string> = {
    monthly: classNo === 9 ? "Internal Assessment" : "Monthly",
    half_yearly: "Half-Yearly",
    annual: "Annual",
  };
  const marks = {} as ParsedStudent["marks"];
  const examTotals: Record<Exam, number> = { monthly: 0, half_yearly: 0, annual: 0 };

  if (layout.isClassicPositional) {
    for (const exam of EXAMS) {
      marks[exam] = {};
      for (const subject of sorted) {
        marks[exam][subject.subject_key] = { marks: null, is_absent: false };
      }

      for (const { subject, col } of layout.subjectCols[exam]) {
        const max = Number(subject[`${exam}_max` as keyof SubjectConfig]) || 0;
        const parsedMark = parseMarkCell(
          row[col],
          max,
          `${examLabels[exam]} ${subject.subject_name}`,
          errors,
          warnings
        );
        marks[exam][subject.subject_key] = parsedMark;
        if (!parsedMark.is_absent && parsedMark.marks !== null) {
          examTotals[exam] = round2(examTotals[exam] + parsedMark.marks);
        }
      }
    }
  } else {
    const colLookup = new Map<string, number>();
    for (const entry of layout.dynamicSubjectCols) {
      const resolvedKey = resolveSubjectKeyForClass(classNo, entry.subjectKey);
      const mapKey = `${entry.exam}:${resolvedKey}:${entry.part}`;
      if (!colLookup.has(mapKey)) {
        colLookup.set(mapKey, entry.col);
      }
    }

    const prelimMarks: Partial<Record<Exam, Record<string, ParsedMark>>> = {
      half_yearly: {},
      annual: {},
    };
    if (classNo === 11) {
      for (const subject of sorted) {
        for (const exam of ["half_yearly", "annual"] as const) {
          const tCol = colLookup.get(`${exam}:${subject.subject_key}:theory`);
          const pCol = colLookup.get(`${exam}:${subject.subject_key}:practical`);
          const tHas = tCol !== undefined && cleanText(row[tCol]) !== "";
          const pHas = pCol !== undefined && cleanText(row[pCol]) !== "";
          if (tHas || pHas) {
            prelimMarks[exam]![subject.subject_key] = {
              marks: tHas ? 1 : null,
              is_absent: false,
              practical_marks: pHas ? 1 : null,
            };
          }
        }
      }
    }

    const explicitStream =
      classNo === 11 && layout.streamCol !== null
        ? normalizeClass11Stream(row[layout.streamCol])
        : null;
    if (classNo === 11 && layout.streamCol !== null && cleanText(row[layout.streamCol]) && !explicitStream) {
      warnings.push(
        `Unrecognized Class 11 stream "${cleanText(row[layout.streamCol])}"; auto-detected from marks`
      );
    }

    const resolvedStream: Class11Stream | null =
      classNo === 11 ? inferClass11Stream(prelimMarks, explicitStream) : null;
    const effectiveSorted =
      classNo === 11
        ? getEffectiveConfigForStudent(11, sorted, resolvedStream, prelimMarks)
        : sorted;

    for (const exam of EXAMS) {
      marks[exam] = {};
      for (const subject of effectiveSorted) {
        marks[exam][subject.subject_key] = {
          marks: null,
          is_absent: false,
          practical_marks: null,
          is_practical_absent: false,
        };
      }

      if (classNo === 11 && exam === "monthly") continue;

      for (const subject of effectiveSorted) {
        const tCol = colLookup.get(`${exam}:${subject.subject_key}:theory`);
        const pCol = colLookup.get(`${exam}:${subject.subject_key}:practical`);
        const limits = getSubjectPartLimits(classNo, subject, exam);

        const nextCell: ParsedMark = {
          marks: null,
          is_absent: false,
          practical_marks: null,
          is_practical_absent: false,
        };

        if (tCol !== undefined) {
          const parsedTheory = parseMarkCell(
            row[tCol],
            limits.theoryMax,
            `${examLabels[exam]} ${subject.subject_name}${limits.hasPractical ? " (Theory)" : ""}`,
            errors,
            warnings
          );
          nextCell.marks = parsedTheory.marks;
          nextCell.is_absent = parsedTheory.is_absent;
        }

        if (pCol !== undefined && limits.hasPractical) {
          const rawPrac = row[pCol];
          if (!(limits.flexiblePractical && cleanText(rawPrac) === "")) {
            const parsedPrac = parseMarkCell(
              rawPrac,
              limits.practicalMax,
              `${examLabels[exam]} ${subject.subject_name} (Practical)`,
              errors,
              warnings
            );
            nextCell.practical_marks = parsedPrac.marks;
            nextCell.is_practical_absent = parsedPrac.is_absent;
          }
        }

        if (
          limits.flexiblePractical &&
          nextCell.marks !== null &&
          nextCell.practical_marks !== null &&
          nextCell.marks + nextCell.practical_marks > limits.totalMax
        ) {
          errors.push(
            `${examLabels[exam]} ${subject.subject_name}: Theory + Practical (${nextCell.marks + nextCell.practical_marks}) exceeds ${limits.totalMax}`
          );
        }

        marks[exam][subject.subject_key] = nextCell;
        if (subject.is_aggregate !== false) {
          examTotals[exam] = round2(examTotals[exam] + getParsedMarkTotal(nextCell));
        }
      }
    }

    for (const exam of EXAMS) {
      const totalCol = layout.totalCols[exam];
      if (totalCol !== null) {
        const providedText = cleanText(row[totalCol]);
        if (providedText !== "") {
          const providedTotal = Number(providedText);
          if (Number.isFinite(providedTotal) && Math.abs(providedTotal - examTotals[exam]) > 0.01) {
            warnings.push(
              `${examLabels[exam]} total in Excel (${providedTotal}) differs from calculated (${examTotals[exam]})`
            );
          }
        }
      }
    }

    const calculated = calculateStudentResult(marks, effectiveSorted, {
      passPercentage,
      minSubjectPercentage,
    });

    if (layout.percentageCol !== null) {
      const pctRaw = row[layout.percentageCol];
      const pctText = cleanText(pctRaw);
      if (pctText !== "") {
        const pctCell = sheet[XLSX.utils.encode_cell({ r: index, c: layout.percentageCol })];
        const isPercentFormatted =
          typeof pctRaw === "number" &&
          ((typeof pctCell?.w === "string" && pctCell.w.includes("%")) ||
            (typeof pctCell?.z === "string" && pctCell.z.includes("%")));

        const providedPercentage = isPercentFormatted
          ? round2(pctRaw * 100)
          : Number(pctText.replace(/%$/, ""));

        if (
          Number.isFinite(providedPercentage) &&
          Math.abs(providedPercentage - calculated.percentage) > 0.02
        ) {
          warnings.push(
            `Percentage in Excel (${providedPercentage}) differs from calculated (${calculated.percentage})`
          );
        } else if (!Number.isFinite(providedPercentage)) {
          warnings.push("Percentage in Excel is not numeric; the value was calculated from marks");
        }
      }
    }

    if (layout.resultCol !== null) {
      const providedResult = cleanText(row[layout.resultCol]).toUpperCase();
      if (providedResult !== "") {
        const normalizedResult =
          /^(PASS|PAAS)$/.test(providedResult) ? "PASS" :
          providedResult === "FAIL" ? "FAIL" :
          null;

        if (normalizedResult === null) {
          warnings.push("Result in Excel is not recognized; the value was calculated from marks");
        } else if (normalizedResult !== calculated.result) {
          warnings.push(
            `Result in Excel (${normalizedResult}) differs from calculated (${calculated.result})`
          );
        }
      }
    }

    if (layout.grandTotalCol !== null) {
      const providedGrandText = cleanText(row[layout.grandTotalCol]);
      if (providedGrandText !== "") {
        const providedGrand = Number(providedGrandText);
        if (
          Number.isFinite(providedGrand) &&
          Math.abs(providedGrand - calculated.grand_total) > 0.01
        ) {
          warnings.push(
            `Grand total in Excel (${providedGrand}) differs from calculated (${calculated.grand_total})`
          );
        }
      }
    }

    return { marks, calculated, stream: resolvedStream };
  }

  for (const exam of EXAMS) {
    const totalCol = layout.totalCols[exam];
    if (totalCol !== null) {
      const providedText = cleanText(row[totalCol]);
      if (providedText !== "") {
        const providedTotal = Number(providedText);
        if (Number.isFinite(providedTotal) && Math.abs(providedTotal - examTotals[exam]) > 0.01) {
          warnings.push(
            `${examLabels[exam]} total in Excel (${providedTotal}) differs from calculated (${examTotals[exam]})`
          );
        }
      }
    }
  }

  const calculated = calculateStudentResult(marks, sorted, {
    passPercentage,
    minSubjectPercentage,
  });

  if (layout.percentageCol !== null) {
    const pctRaw = row[layout.percentageCol];
    const pctText = cleanText(pctRaw);
    if (pctText !== "") {
      const pctCell = sheet[XLSX.utils.encode_cell({ r: index, c: layout.percentageCol })];
      const isPercentFormatted =
        typeof pctRaw === "number" &&
        ((typeof pctCell?.w === "string" && pctCell.w.includes("%")) ||
          (typeof pctCell?.z === "string" && pctCell.z.includes("%")));

      const providedPercentage = isPercentFormatted
        ? round2(pctRaw * 100)
        : Number(pctText.replace(/%$/, ""));

      if (
        Number.isFinite(providedPercentage) &&
        Math.abs(providedPercentage - calculated.percentage) > 0.02
      ) {
        warnings.push(
          `Percentage in Excel (${providedPercentage}) differs from calculated (${calculated.percentage})`
        );
      } else if (!Number.isFinite(providedPercentage)) {
        warnings.push("Percentage in Excel is not numeric; the value was calculated from marks");
      }
    }
  }

  if (layout.resultCol !== null) {
    const providedResult = cleanText(row[layout.resultCol]).toUpperCase();
    if (providedResult !== "") {
      const normalizedResult =
        /^(PASS|PAAS)$/.test(providedResult) ? "PASS" :
        providedResult === "FAIL" ? "FAIL" :
        null;

      if (normalizedResult === null) {
        warnings.push("Result in Excel is not recognized; the value was calculated from marks");
      } else if (normalizedResult !== calculated.result) {
        warnings.push(
          `Result in Excel (${normalizedResult}) differs from calculated (${calculated.result})`
        );
      }
    }
  }

  if (layout.grandTotalCol !== null) {
    const providedGrandText = cleanText(row[layout.grandTotalCol]);
    if (providedGrandText !== "") {
      const providedGrand = Number(providedGrandText);
      if (
        Number.isFinite(providedGrand) &&
        Math.abs(providedGrand - calculated.grand_total) > 0.01
      ) {
        warnings.push(
          `Grand total in Excel (${providedGrand}) differs from calculated (${calculated.grand_total})`
        );
      }
    }
  }

  return { marks, calculated, stream: null as Class11Stream | null };
}

export function parseResultWorkbook(
  buffer: ArrayBuffer,
  classNo: number,
  config: SubjectConfig[],
  passPercentage = 33,
  minSubjectPercentage: number | null = null
): ParsedStudent[] {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  });

  const sorted = [...config].sort((a, b) => a.display_order - b.display_order);
  const layout = resolveWorkbookLayout(sheet, rows, sorted);

  const seenRolls = new Set<number>();
  const seenRegisters = new Set<string>();
  const parsedRows: ParsedStudent[] = [];

  for (let index = layout.dataStartIndex; index < rows.length; index++) {
    const row = rows[index] ?? [];
    const hasAnyValue = row.some((value) => value !== null && cleanText(value) !== "");
    if (!hasAnyValue) continue;

    // Ignore untouched template starter rows that only have Class/Session/Stream pre-filled.
    const onlyMetaColFilled = row.every(
      (value, colIdx) =>
        colIdx === layout.classCol ||
        colIdx === layout.sessionCol ||
        colIdx === layout.streamCol ||
        value === null ||
        cleanText(value) === ""
    );
    if (onlyMetaColFilled) continue;

    const warnings: string[] = [];
    const errors: string[] = [];
    const rowNo = index + 1;

    const rawClass = cleanText(row[layout.classCol]);
    const sheetClass = parseClassNumber(rawClass);
    if (sheetClass === null || sheetClass !== classNo) {
      errors.push(`Sheet says class ${rawClass || "blank"} but you selected class ${classNo}`);
    }

    const rollRaw = cleanText(row[layout.rollCol]);
    const roll = Number(rollRaw);
    if (!rollRaw || !Number.isInteger(roll) || roll <= 0) {
      errors.push("Roll No. is required and must be a positive whole number");
    } else if (seenRolls.has(roll)) {
      errors.push(`Duplicate Roll No. ${roll} in this file`);
    } else {
      seenRolls.add(roll);
    }

    const registerNo = cleanText(row[layout.registerCol]) || null;
    if (registerNo) {
      if (seenRegisters.has(registerNo)) {
        warnings.push(`Duplicate register number ${registerNo} in this file`);
      }
      seenRegisters.add(registerNo);
    }

    const name = cleanText(row[layout.nameCol]);
    if (!name) {
      errors.push("Student Name is required");
    }

    const dobRaw = cleanText(row[layout.dobCol]);
    const dob = parseDobValue(row[layout.dobCol]);
    if (dobRaw && !dob) {
      warnings.push(`Date of birth "${dobRaw}" could not be parsed`);
    }

    const { marks, calculated, stream } = parseRowMarksAndTotals(
      sheet,
      rows,
      index,
      layout,
      sorted,
      passPercentage,
      minSubjectPercentage,
      errors,
      warnings,
      classNo
    );

    parsedRows.push({
      row: rowNo,
      roll_no: Number.isInteger(roll) && roll > 0 ? roll : 0,
      register_no: registerNo,
      stream,
      name,
      name_normalized: normalizeName(name),
      father_name: cleanText(row[layout.fatherCol]) || null,
      mother_name: cleanText(row[layout.motherCol]) || null,
      dob,
      marks,
      monthly_total: calculated.monthly_total,
      half_yearly_total: calculated.half_yearly_total,
      annual_total: calculated.annual_total,
      grand_total: calculated.grand_total,
      percentage: calculated.percentage,
      result: calculated.result,
      warnings,
      errors,
    });
  }

  return parsedRows;
}

/**
 * Parse a workbook containing any class (1-12) or multiple classes and optional Session column.
 * Falls back to `defaultSession` when the Session column is absent or blank on a row.
 */
export function parseUniversalResultWorkbook(
  buffer: ArrayBuffer,
  options: {
    defaultSession: string;
    getConfigForClass?: (classNo: number) => SubjectConfig[];
    passPercentage?: number;
    minSubjectPercentage?: number | null;
  }
): {
  rows: UniversalParsedStudent[];
  detectedSessions: string[];
  detectedClasses: number[];
  hasSessionColumn: boolean;
  detectedTitleSession: string | null;
} {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      rows: [],
      detectedSessions: [],
      detectedClasses: [],
      hasSessionColumn: false,
      detectedTitleSession: null,
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  });

  const baseConfig = [...DEFAULT_SUBJECT_CONFIG].sort((a, b) => a.display_order - b.display_order);
  const layout = resolveWorkbookLayout(sheet, rows, baseConfig);
  const detectedTitleSession = detectTitleSession(rows, layout.headerRowIndex);
  const normalizedDefaultSession = normalizeSessionValue(options.defaultSession);
  const passPercentage = options.passPercentage ?? 33;
  const minSubjectPercentage = options.minSubjectPercentage ?? null;

  const seenRollKeys = new Set<string>();
  const seenRegisterKeys = new Set<string>();
  const parsedRows: UniversalParsedStudent[] = [];
  const detectedSessionsSet = new Set<string>();
  const detectedClassesSet = new Set<number>();

  for (let index = layout.dataStartIndex; index < rows.length; index++) {
    const row = rows[index] ?? [];
    const hasAnyValue = row.some((value) => value !== null && cleanText(value) !== "");
    if (!hasAnyValue) continue;

    // Ignore untouched template starter rows that only have Class/Session/Stream pre-filled.
    const onlyMetaColFilled = row.every(
      (value, colIdx) =>
        colIdx === layout.classCol ||
        colIdx === layout.sessionCol ||
        colIdx === layout.streamCol ||
        value === null ||
        cleanText(value) === ""
    );
    if (onlyMetaColFilled) continue;

    const warnings: string[] = [];
    const errors: string[] = [];
    const rowNo = index + 1;

    const rawClass = cleanText(row[layout.classCol]);
    const parsedClass = parseClassNumber(row[layout.classCol]);
    if (parsedClass === null) {
      errors.push(
        rawClass
          ? `Invalid class "${rawClass}" (expected Class 1 to 12)`
          : "Class is required (1 to 12)"
      );
    }
    const effectiveClass = parsedClass ?? 0;

    let effectiveSession = normalizedDefaultSession ?? "";
    if (layout.sessionCol !== null) {
      const rawSession = cleanText(row[layout.sessionCol]);
      if (rawSession) {
        const parsedSession = normalizeSessionValue(rawSession);
        if (!parsedSession) {
          errors.push(`Invalid session "${rawSession}" (use YYYY-YY, e.g. 2025-26)`);
        } else {
          effectiveSession = parsedSession;
        }
      }
    }
    if (!effectiveSession) {
      errors.push("Session / Year is required (e.g. 2025-26)");
    }

    if (effectiveClass > 0) detectedClassesSet.add(effectiveClass);
    if (effectiveSession) detectedSessionsSet.add(effectiveSession);

    const rollRaw = cleanText(row[layout.rollCol]);
    const roll = Number(rollRaw);
    const rollScopeKey = `${effectiveSession}::${effectiveClass}::${roll}`;
    if (!rollRaw || !Number.isInteger(roll) || roll <= 0) {
      errors.push("Roll No. is required and must be a positive whole number");
    } else if (seenRollKeys.has(rollScopeKey)) {
      errors.push(
        `Duplicate Roll No. ${roll} in Class ${effectiveClass || "?"} (${effectiveSession || "current session"})`
      );
    } else {
      seenRollKeys.add(rollScopeKey);
    }

    const registerNo = cleanText(row[layout.registerCol]) || null;
    if (registerNo) {
      const regScopeKey = `${effectiveSession}::${effectiveClass}::${registerNo}`;
      if (seenRegisterKeys.has(regScopeKey)) {
        warnings.push(`Duplicate register number ${registerNo} in Class ${effectiveClass || "?"}`);
      }
      seenRegisterKeys.add(regScopeKey);
    }

    const name = cleanText(row[layout.nameCol]);
    if (!name) {
      errors.push("Student Name is required");
    }

    const dobRaw = cleanText(row[layout.dobCol]);
    const dob = parseDobValue(row[layout.dobCol]);
    if (dobRaw && !dob) {
      warnings.push(`Date of birth "${dobRaw}" could not be parsed`);
    }

    const classConfig =
      effectiveClass > 0 && options.getConfigForClass
        ? [...options.getConfigForClass(effectiveClass)].sort(
            (a, b) => a.display_order - b.display_order
          )
        : layout.isClassicPositional
          ? baseConfig
          : [...getDefaultSubjectConfigForClass(effectiveClass)];

    const { marks, calculated, stream } = parseRowMarksAndTotals(
      sheet,
      rows,
      index,
      layout,
      classConfig,
      passPercentage,
      minSubjectPercentage,
      errors,
      warnings,
      effectiveClass
    );

    parsedRows.push({
      row: rowNo,
      class_no: effectiveClass,
      session: effectiveSession,
      roll_no: Number.isInteger(roll) && roll > 0 ? roll : 0,
      register_no: registerNo,
      stream,
      name,
      name_normalized: normalizeName(name),
      father_name: cleanText(row[layout.fatherCol]) || null,
      mother_name: cleanText(row[layout.motherCol]) || null,
      dob,
      marks,
      monthly_total: calculated.monthly_total,
      half_yearly_total: calculated.half_yearly_total,
      annual_total: calculated.annual_total,
      grand_total: calculated.grand_total,
      percentage: calculated.percentage,
      result: calculated.result,
      warnings,
      errors,
    });
  }

  return {
    rows: parsedRows,
    detectedSessions: [...detectedSessionsSet].sort().reverse(),
    detectedClasses: [...detectedClassesSet].sort((a, b) => a - b),
    hasSessionColumn: layout.sessionCol !== null,
    detectedTitleSession,
  };
}

function buildHeaders(config: SubjectConfig[], includeSessionCol = false) {
  const sorted = [...config].sort((a, b) => a.display_order - b.display_order);
  const maxTotals = computeMaxTotals(sorted);
  const studentHeaders = includeSessionCol
    ? [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Session (Optional)",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ]
    : [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ];
  const labels = (exam: Exam) =>
    sorted.map((s) => `${s.subject_name} (${Number(s[`${exam}_max` as keyof SubjectConfig])})`);

  const padCount = studentHeaders.length;
  const row1 = [
    ...Array(padCount).fill(null),
    "Monthly Examination",
    ...Array(sorted.length).fill(null),
    "Half-Yearly Examination",
    ...Array(sorted.length).fill(null),
    "Annual Examination",
    ...Array(sorted.length).fill(null),
    null,
    null,
    null,
  ];

  const row2 = [
    ...studentHeaders,
    ...labels("monthly"),
    `Monthly Total (M.M. ${maxTotals.monthly})`,
    ...labels("half_yearly"),
    `Half-Yearly Total (M.M. ${maxTotals.half_yearly})`,
    ...labels("annual"),
    `Annual Total (M.M. ${maxTotals.annual})`,
    `Grand Total (${maxTotals.grand})`,
    "Percentage",
    "Result",
  ];

  const monthlyStart = padCount;
  const monthlyEnd = monthlyStart + sorted.length;
  const halfStart = monthlyEnd + 1;
  const halfEnd = halfStart + sorted.length;
  const annualStart = halfEnd + 1;
  const annualEnd = annualStart + sorted.length;

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: monthlyStart }, e: { r: 0, c: monthlyEnd } },
    { s: { r: 0, c: halfStart }, e: { r: 0, c: halfEnd } },
    { s: { r: 0, c: annualStart }, e: { r: 0, c: annualEnd } },
  ];

  return { sorted, row1, row2, merges };
}

function buildClass9Headers(config: SubjectConfig[], includeSessionCol = true) {
  const sorted = [...config].sort((a, b) => a.display_order - b.display_order);
  const maxTotals = computeMaxTotals(sorted);
  const studentHeaders = includeSessionCol
    ? [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Session (Optional)",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ]
    : [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ];
  const labels = (exam: Exam) =>
    sorted.map((s) => `${s.subject_name} (${Number(s[`${exam}_max` as keyof SubjectConfig])})`);

  const padCount = studentHeaders.length;
  const row1 = [
    ...Array(padCount).fill(null),
    "Half-Yearly Examination",
    ...Array(sorted.length).fill(null),
    "Internal Assessment",
    ...Array(sorted.length).fill(null),
    "Annual Examination",
    ...Array(sorted.length).fill(null),
    null,
    null,
    null,
  ];

  const row2 = [
    ...studentHeaders,
    ...labels("half_yearly"),
    `Half-Yearly Total (M.M. ${maxTotals.half_yearly})`,
    ...labels("monthly"),
    `Internal Total (M.M. ${maxTotals.monthly})`,
    ...labels("annual"),
    `Annual Total (M.M. ${maxTotals.annual})`,
    `Grand Total (${maxTotals.grand})`,
    "Percentage",
    "Result",
  ];

  const halfStart = padCount;
  const halfEnd = halfStart + sorted.length;
  const intStart = halfEnd + 1;
  const intEnd = intStart + sorted.length;
  const annualStart = intEnd + 1;
  const annualEnd = annualStart + sorted.length;

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: halfStart }, e: { r: 0, c: halfEnd } },
    { s: { r: 0, c: intStart }, e: { r: 0, c: intEnd } },
    { s: { r: 0, c: annualStart }, e: { r: 0, c: annualEnd } },
  ];

  return { sorted, row1, row2, merges };
}

function buildClass11Headers(config: SubjectConfig[], includeSessionCol = true) {
  const sorted = [...config].sort((a, b) => a.display_order - b.display_order);
  const studentHeaders = includeSessionCol
    ? [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Session (Optional)",
        "Stream",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ]
    : [
        "Roll No.",
        "Student Register No.",
        "Class",
        "Stream",
        "Student Name",
        "Father's Name",
        "Mother's Name",
        "Date of Birth",
      ];

  type ExamColSpec = { subject: SubjectConfig; part: "theory" | "practical"; label: string };
  const makeExamSpecs = (exam: "half_yearly" | "annual"): ExamColSpec[] => {
    const specs: ExamColSpec[] = [];
    for (const s of sorted) {
      const limits = getSubjectPartLimits(11, s, exam);
      if (limits.hasPractical) {
        const theoryNote = limits.flexiblePractical ? `${limits.theoryMax}` : `${limits.theoryMax}`;
        const pracNote = limits.flexiblePractical ? "Optional" : `${limits.practicalMax}`;
        specs.push({
          subject: s,
          part: "theory",
          label: `${s.subject_name} Theory (${theoryNote})`,
        });
        specs.push({
          subject: s,
          part: "practical",
          label: `${s.subject_name} Practical (${pracNote})`,
        });
      } else {
        specs.push({
          subject: s,
          part: "theory",
          label: `${s.subject_name} (${limits.theoryMax})`,
        });
      }
    }
    return specs;
  };

  const hySpecs = makeExamSpecs("half_yearly");
  const annSpecs = makeExamSpecs("annual");
  const padCount = studentHeaders.length;

  const row1 = [
    ...Array(padCount).fill(null),
    "Half-Yearly Examination",
    ...Array(hySpecs.length).fill(null),
    "Annual Examination",
    ...Array(annSpecs.length).fill(null),
    null,
    null,
    null,
  ];

  const row2 = [
    ...studentHeaders,
    ...hySpecs.map((c) => c.label),
    "Half-Yearly Total (M.M. 500)",
    ...annSpecs.map((c) => c.label),
    "Annual Total (M.M. 500)",
    "Grand Total (1000)",
    "Percentage",
    "Result",
  ];

  const hyStart = padCount;
  const hyEnd = hyStart + hySpecs.length;
  const annStart = hyEnd + 1;
  const annEnd = annStart + annSpecs.length;

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: hyStart }, e: { r: 0, c: hyEnd } },
    { s: { r: 0, c: annStart }, e: { r: 0, c: annEnd } },
  ];

  return { sorted, hySpecs, annSpecs, row1, row2, merges };
}

export function createResultTemplate(classNo: number, config: SubjectConfig[]): Uint8Array {
  if (classNo === 9) {
    const class9Cfg = config.length > 0 ? config : DEFAULT_CLASS_9_CONFIG;
    const { sorted, row1, row2, merges } = buildClass9Headers(class9Cfg, true);
    const ws = XLSX.utils.aoa_to_sheet([
      row1,
      row2,
      [null, null, 9],
      [null, null, 9],
    ]);
    ws["!merges"] = merges;
    ws["!cols"] = [
      { wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 15 },
      ...Array(sorted.length * 3 + 6).fill({ wch: 16 }),
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Class 9 Results");
    return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  }

  if (classNo === 11) {
    const class11Cfg = config.length > 0 ? config : DEFAULT_CLASS_11_CONFIG;
    const { hySpecs, annSpecs, row1, row2, merges } = buildClass11Headers(class11Cfg, true);
    const ws = XLSX.utils.aoa_to_sheet([
      row1,
      row2,
      [null, null, 11, null, "Science (Maths)"],
      [null, null, 11, null, "Arts"],
    ]);
    ws["!merges"] = merges;
    ws["!cols"] = [
      { wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 18 }, { wch: 18 }, { wch: 24 }, { wch: 22 }, { wch: 22 }, { wch: 15 },
      ...Array(hySpecs.length + annSpecs.length + 5).fill({ wch: 18 }),
    ];
    const guideSheet = XLSX.utils.aoa_to_sheet([
      ["Smt. Champi Devi Inter College — Class 11 Results Proforma Guide"],
      [],
      ["Stream Value", "Main 5 Subjects (Grand Total = 1000)", "Extra Subject (Outside 1000)"],
      ["Science (Maths)", "Hindi (100), English (100), Physics (70+30), Chemistry (70+30), Mathematics (100)", "Naitik / Khel (100)"],
      ["Science (Bio)", "Hindi (100), English (100), Physics (70+30), Chemistry (70+30), Biology (70+30)", "Naitik / Khel (100)"],
      ["Arts", "Hindi (100), English (100), Sociology (100), Home Science (70+30), Art (100)", "Naitik / Khel (100)"],
      [],
      ["Note", "Leave subjects of other streams blank. Enter AB for absent."],
    ]);
    guideSheet["!cols"] = [{ wch: 22 }, { wch: 76 }, { wch: 26 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Class 11 Results");
    XLSX.utils.book_append_sheet(wb, guideSheet, "How To Fill");
    return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  }

  const { row1, row2, merges } = buildHeaders(config, false);
  const ws = XLSX.utils.aoa_to_sheet([
    row1,
    row2,
    [null, null, classNo],
    [null, null, classNo],
  ]);
  ws["!merges"] = merges;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Class ${classNo} Results`);
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

/** Create one universal proforma template usable for any class (1-12) and single or mixed sessions. */
export function createUniversalResultTemplate(
  config: SubjectConfig[] = DEFAULT_SUBJECT_CONFIG
): Uint8Array {
  const { sorted, row1, row2, merges } = buildHeaders(config, true);
  const ws = XLSX.utils.aoa_to_sheet([row1, row2]);
  ws["!merges"] = merges;
  ws["!cols"] = [
    { wch: 10 }, // Roll No.
    { wch: 18 }, // Student Register No.
    { wch: 10 }, // Class
    { wch: 18 }, // Session (Optional)
    { wch: 24 }, // Student Name
    { wch: 22 }, // Father's Name
    { wch: 22 }, // Mother's Name
    { wch: 15 }, // Date of Birth
    ...Array(sorted.length * 3 + 6).fill({ wch: 14 }),
  ];

  const guideRows = [
    ["Smt. Champi Devi Inter College — Universal Results Proforma Guide"],
    [],
    ["Column", "How to Fill", "Example"],
    ["Roll No.", "Required positive whole number (unique per Class & Session)", "101"],
    ["Student Register No.", "Optional school registration number", "REG-101"],
    ["Class", "Required class from 1 to 12 (multiple classes allowed in the same sheet)", "6"],
    ["Session (Optional)", "Academic year in YYYY-YY format; leave blank to use selected year in panel", "2025-26"],
    ["Student Name", "Required student full name", "Palak"],
    ["Father's Name / Mother's Name", "Optional parent names", "Ramesh / Sunita"],
    ["Date of Birth", "Optional date (e.g. 4-Aug-2013 or 2013-08-04)", "4-Aug-2013"],
    ["Subject Marks", "Numeric marks within max limit, blank for '-', or AB for absent", "18 or AB"],
    ["Totals / % / Result", "Optional — automatically calculated and verified during upload", "Auto"],
  ];
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet["!cols"] = [{ wch: 28 }, { wch: 62 }, { wch: 18 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Results Proforma");
  XLSX.utils.book_append_sheet(wb, guideSheet, "How To Fill");
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export type ExportStudentRow = {
  roll_no: number;
  register_no: string | null;
  class_no: number;
  session?: string;
  stream?: Class11Stream | string | null;
  name: string;
  father_name: string | null;
  mother_name: string | null;
  dob: string | null;
  marks: Record<Exam, Record<string, ParsedMark>>;
  monthly_total: number;
  half_yearly_total: number;
  annual_total: number;
  grand_total: number;
  percentage: number;
  result: "PASS" | "FAIL";
};

export function buildResultWorkbook(
  classNo: number,
  config: SubjectConfig[],
  students: ExportStudentRow[]
): Uint8Array {
  const cellValue = (mark?: ParsedMark) => {
    if (!mark) return "";
    if (mark.is_absent) return "AB";
    return mark.marks === null ? "" : Number(mark.marks);
  };
  const pracValue = (mark?: ParsedMark) => {
    if (!mark) return "";
    if (mark.is_practical_absent) return "AB";
    return mark.practical_marks === null || mark.practical_marks === undefined
      ? ""
      : Number(mark.practical_marks);
  };

  if (classNo === 9) {
    const class9Cfg = config.length > 0 ? config : DEFAULT_CLASS_9_CONFIG;
    const { sorted, row1, row2, merges } = buildClass9Headers(class9Cfg, true);
    const dataRows = students.map((student) => [
      student.roll_no,
      student.register_no ?? "",
      student.class_no,
      student.session ?? "",
      student.name,
      student.father_name ?? "",
      student.mother_name ?? "",
      student.dob ?? "",
      ...sorted.map((s) => cellValue(student.marks.half_yearly?.[s.subject_key])),
      Number(student.half_yearly_total),
      ...sorted.map((s) => cellValue(student.marks.monthly?.[s.subject_key])),
      Number(student.monthly_total),
      ...sorted.map((s) => cellValue(student.marks.annual?.[s.subject_key])),
      Number(student.annual_total),
      Number(student.grand_total),
      Number(student.percentage),
      student.result,
    ]);
    const ws = XLSX.utils.aoa_to_sheet([row1, row2, ...dataRows]);
    ws["!merges"] = merges;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Class 9 Results");
    return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  }

  if (classNo === 11) {
    const class11Cfg = config.length > 0 ? config : DEFAULT_CLASS_11_CONFIG;
    const { hySpecs, annSpecs, row1, row2, merges } = buildClass11Headers(class11Cfg, true);
    const dataRows = students.map((student) => {
      const stream = inferClass11Stream(student.marks, student.stream);
      const streamLabel =
        CLASS_11_STREAM_OPTIONS.find((o) => o.id === stream)?.label ?? stream;
      return [
        student.roll_no,
        student.register_no ?? "",
        student.class_no,
        student.session ?? "",
        streamLabel,
        student.name,
        student.father_name ?? "",
        student.mother_name ?? "",
        student.dob ?? "",
        ...hySpecs.map((spec) =>
          spec.part === "practical"
            ? pracValue(student.marks.half_yearly?.[spec.subject.subject_key])
            : cellValue(student.marks.half_yearly?.[spec.subject.subject_key])
        ),
        Number(student.half_yearly_total),
        ...annSpecs.map((spec) =>
          spec.part === "practical"
            ? pracValue(student.marks.annual?.[spec.subject.subject_key])
            : cellValue(student.marks.annual?.[spec.subject.subject_key])
        ),
        Number(student.annual_total),
        Number(student.grand_total),
        Number(student.percentage),
        student.result,
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([row1, row2, ...dataRows]);
    ws["!merges"] = merges;
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Class 11 Results");
    return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
  }

  const { sorted, row1, row2, merges } = buildHeaders(config, false);

  const dataRows = students.map((student) => [
    student.roll_no,
    student.register_no ?? "",
    student.class_no,
    student.name,
    student.father_name ?? "",
    student.mother_name ?? "",
    student.dob ?? "",
    ...sorted.map((s) => cellValue(student.marks.monthly?.[s.subject_key])),
    Number(student.monthly_total),
    ...sorted.map((s) => cellValue(student.marks.half_yearly?.[s.subject_key])),
    Number(student.half_yearly_total),
    ...sorted.map((s) => cellValue(student.marks.annual?.[s.subject_key])),
    Number(student.annual_total),
    Number(student.grand_total),
    Number(student.percentage),
    student.result,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([row1, row2, ...dataRows]);
  ws["!merges"] = merges;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Class ${classNo} Results`);
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function buildUniversalResultWorkbook(
  config: SubjectConfig[],
  students: ExportStudentRow[],
  sheetTitle = "All Results"
): Uint8Array {
  const { sorted, row1, row2, merges } = buildHeaders(config, true);

  const cellValue = (mark?: ParsedMark) => {
    if (!mark) return "";
    if (mark.is_absent) return "AB";
    return mark.marks === null ? "" : Number(mark.marks);
  };

  const dataRows = students.map((student) => [
    student.roll_no,
    student.register_no ?? "",
    student.class_no,
    student.session ?? "",
    student.name,
    student.father_name ?? "",
    student.mother_name ?? "",
    student.dob ?? "",
    ...sorted.map((s) => cellValue(student.marks.monthly?.[s.subject_key])),
    Number(student.monthly_total),
    ...sorted.map((s) => cellValue(student.marks.half_yearly?.[s.subject_key])),
    Number(student.half_yearly_total),
    ...sorted.map((s) => cellValue(student.marks.annual?.[s.subject_key])),
    Number(student.annual_total),
    Number(student.grand_total),
    Number(student.percentage),
    student.result,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([row1, row2, ...dataRows]);
  ws["!merges"] = merges;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle.slice(0, 31));
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function buildResultDataFromRecord(params: {
  schoolName: string;
  session: string;
  classNo: number;
  stream?: Class11Stream | string | null;
  rollNo: number | string;
  registerNo?: string | null;
  studentName: string;
  fatherName?: string | null;
  motherName?: string | null;
  dateOfBirth: string | null;
  monthlyTotal: number;
  halfYearlyTotal: number;
  annualTotal: number;
  grandTotal: number;
  percentage: number;
  result: "PASS" | "FAIL";
  rank?: number | null;
  config: SubjectConfig[];
  marks: Record<Exam, Record<string, ParsedMark>>;
}): ResultData {
  const { classNo, config, marks } = params;
  const resolvedStream =
    classNo === 11 ? inferClass11Stream(marks, params.stream) : null;
  const effectiveConfig =
    classNo === 11
      ? getEffectiveConfigForStudent(11, config, resolvedStream, marks)
      : [...config].sort((a, b) => a.display_order - b.display_order);

  const subjects: ResultSubject[] = effectiveConfig.map((subjectCfg) => {
    const buildExamCell = (exam: Exam, maxVal: number) => {
      const m = marks[exam]?.[subjectCfg.subject_key];
      if (!m) {
        return {
          max: maxVal,
          obtain: null,
          isAbsent: false,
          theory: null,
          practical: null,
          isPracticalAbsent: false,
        };
      }
      const theory =
        m.is_absent || m.marks === null || m.marks === undefined
          ? null
          : Number(m.marks);
      const practical =
        m.is_practical_absent ||
        m.practical_marks === null ||
        m.practical_marks === undefined
          ? null
          : Number(m.practical_marks);
      const hasAnyNumeric = theory !== null || practical !== null;
      return {
        max: maxVal,
        obtain: hasAnyNumeric ? round2((theory ?? 0) + (practical ?? 0)) : null,
        isAbsent: Boolean(m.is_absent),
        theory,
        practical,
        isPracticalAbsent: Boolean(m.is_practical_absent),
      };
    };

    const monthly = buildExamCell("monthly", Number(subjectCfg.monthly_max) || 0);
    const halfYearly = buildExamCell(
      "half_yearly",
      Number(subjectCfg.half_yearly_max) || 0
    );
    const annual = buildExamCell("annual", Number(subjectCfg.annual_max) || 0);

    const activeExams = classNo === 11 ? [halfYearly, annual] : [monthly, halfYearly, annual];
    const hasAnyNumeric = activeExams.some((c) => c.obtain !== null);
    const totalObtain = hasAnyNumeric
      ? round2(activeExams.reduce((acc, c) => acc + (c.obtain ?? 0), 0))
      : null;

    const hyLimits = getSubjectPartLimits(classNo, subjectCfg, "half_yearly");
    const annLimits = getSubjectPartLimits(classNo, subjectCfg, "annual");

    return {
      subject: subjectCfg.subject_name,
      subjectKey: subjectCfg.subject_key,
      isAggregate: subjectCfg.is_aggregate !== false,
      hasPractical: hyLimits.hasPractical || annLimits.hasPractical,
      monthly,
      halfYearly,
      annual,
      total: {
        max:
          (classNo === 11 ? 0 : Number(subjectCfg.monthly_max) || 0) +
          (Number(subjectCfg.half_yearly_max) || 0) +
          (Number(subjectCfg.annual_max) || 0),
        obtain: totalObtain,
        isAbsent: false,
      },
    };
  });

  const maxTotals = computeMaxTotals(effectiveConfig);
  const pct = Number(params.percentage);
  const division = computeDivision(pct, params.result);

  return {
    schoolName: params.schoolName,
    studentName: params.studentName,
    fatherName: params.fatherName ?? "",
    motherName: params.motherName ?? "",
    registrationNo: params.registerNo ?? "",
    dateOfBirth: params.dateOfBirth,
    class: String(classNo),
    stream: resolvedStream,
    rollNo: String(params.rollNo),
    session: params.session,
    subjects,
    exams: {
      MONTHLY: { max: maxTotals.monthly, obtain: Number(params.monthlyTotal) },
      HALF_YEARLY: { max: maxTotals.half_yearly, obtain: Number(params.halfYearlyTotal) },
      ANNUAL: { max: maxTotals.annual, obtain: Number(params.annualTotal) },
    },
    total: {
      max: maxTotals.grand,
      obtain: Number(params.grandTotal),
      percentage: pct,
      status: params.result,
      division,
      rank: params.rank ?? null,
    },
  };
}
