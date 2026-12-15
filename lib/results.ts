import * as XLSX from "xlsx";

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

export const EXAMS = ["monthly", "half_yearly", "annual"] as const;
export type Exam = (typeof EXAMS)[number];

export type SubjectConfig = {
  subject_key: string;
  subject_name: string;
  display_order: number;
  monthly_max: number;
  half_yearly_max: number;
  annual_max: number;
};

export type ResultSettings = {
  passPercentage: number;
  minSubjectPercentage: number | null;
  schoolName: string;
};

export type ParsedMark = {
  marks: number | null;
  is_absent: boolean;
};

export type ParsedStudent = {
  row: number;
  roll_no: number;
  register_no: string | null;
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

export function calculateStudentResult(
  marks: Record<Exam, Record<string, ParsedMark>>,
  config: SubjectConfig[],
  settings: Pick<ResultSettings, "passPercentage" | "minSubjectPercentage"> = {
    passPercentage: 33,
    minSubjectPercentage: null,
  }
) {
  const maxTotals = computeMaxTotals(config);
  const totals: Record<Exam, number> = {
    monthly: 0,
    half_yearly: 0,
    annual: 0,
  };

  let subjectRulePassed = true;

  for (const subject of config) {
    let subjectObtain = 0;
    let subjectMax = 0;

    for (const exam of EXAMS) {
      const cell = marks[exam]?.[subject.subject_key];
      const val = cell && !cell.is_absent && cell.marks !== null ? Number(cell.marks) : 0;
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

function findHeaderRowIndex(rows: unknown[][]): {
  headerRowIndex: number;
  dataStartIndex: number;
  isRecognizedHeader: boolean;
} {
  const limit = Math.min(6, rows.length);
  for (let i = 0; i < limit; i++) {
    const row = rows[i] ?? [];
    const col0 = cleanText(row[0]).toLowerCase();
    const col2 = cleanText(row[2]).toLowerCase();
    const col3 = cleanText(row[3]).toLowerCase();
    const hasRoll = col0.includes("roll");
    const hasClassOrName = col2.includes("class") || col3.includes("name");
    if (hasRoll && hasClassOrName) {
      return { headerRowIndex: i, dataStartIndex: i + 1, isRecognizedHeader: true };
    }
  }
  return { headerRowIndex: 1, dataStartIndex: 2, isRecognizedHeader: false };
}

function normalizeSubjectAlias(value: unknown): string {
  const raw = cleanText(value)
    .replace(/\([^)]*\)/g, " ")
    .replace(/m\.?m\.?\s*\d+/gi, " ")
    .replace(/\b\d+\b/g, " ")
    .trim();

  const hindiAliases: Array<[RegExp, string]> = [
    [/हिंदी|हिन्दी/, "hindi"],
    [/गणित/, "mathematics"],
    [/संस्कृत/, "sanskrit"],
    [/अंग्रेजी|अंग्रेज़ी/, "english"],
    [/सामजिक|सामाजिक/, "social_science"],
    [/विज्ञान/, "science"],
    [/कंप्यूटर|कम्प्यूटर/, "computer"],
    [/सामान्य\s*ज्ञान/, "general_knowledge"],
    [/खेल|शा\.?\s*शिक्षा|शारीरिक/, "sports"],
    [/कला/, "art"],
  ];

  for (const [pattern, key] of hindiAliases) {
    if (pattern.test(raw)) return key;
  }

  const cleaned = raw.toLowerCase().replace(/[^a-z0-9]/g, "");

  const aliases: Record<string, string> = {
    hindi: "hindi",
    hindilanguage: "hindi",
    math: "mathematics",
    maths: "mathematics",
    mathematics: "mathematics",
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

  return aliases[cleaned] ?? cleaned;
}

type WorkbookLayout = {
  dataStartIndex: number;
  rollCol: number;
  registerCol: number;
  classCol: number;
  nameCol: number;
  fatherCol: number;
  motherCol: number;
  dobCol: number;
  subjectCols: Record<Exam, Array<{ subject: SubjectConfig; col: number }>>;
  totalCols: Record<Exam, number | null>;
  grandTotalCol: number | null;
  percentageCol: number | null;
  resultCol: number | null;
};

function buildStandardLayout(
  sorted: SubjectConfig[],
  dataStartIndex: number
): WorkbookLayout {
  const starts: Record<Exam, number> = { monthly: 7, half_yearly: 18, annual: 29 };
  return {
    dataStartIndex,
    rollCol: 0,
    registerCol: 1,
    classCol: 2,
    nameCol: 3,
    fatherCol: 4,
    motherCol: 5,
    dobCol: 6,
    subjectCols: {
      monthly: sorted.map((subject, i) => ({ subject, col: starts.monthly + i })),
      half_yearly: sorted.map((subject, i) => ({ subject, col: starts.half_yearly + i })),
      annual: sorted.map((subject, i) => ({ subject, col: starts.annual + i })),
    },
    totalCols: { monthly: 17, half_yearly: 28, annual: 39 },
    grandTotalCol: 40,
    percentageCol: 41,
    resultCol: 42,
  };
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

  // Standard 43-column positional layout (cols A..AQ)
  if (!isRecognizedHeader || (lastNonEmptyCol >= 42 && sorted.length === 10)) {
    return buildStandardLayout(sorted, dataStartIndex);
  }

  // Dynamic mapping for sheets with extra title rows or omitted subject columns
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

    if (c <= 6) {
      if (h.includes("roll")) { rollCol = c; studentColIndices.add(c); continue; }
      if (h.includes("reg")) { registerCol = c; studentColIndices.add(c); continue; }
      if (h === "class" || h.startsWith("class")) { classCol = c; studentColIndices.add(c); continue; }
      if (h.includes("father")) { fatherCol = c; studentColIndices.add(c); continue; }
      if (h.includes("mother")) { motherCol = c; studentColIndices.add(c); continue; }
      if (h.includes("birth") || h.includes("dob")) { dobCol = c; studentColIndices.add(c); continue; }
      if (h.includes("name")) { nameCol = c; studentColIndices.add(c); continue; }
    }

    if (/grand\s*total/i.test(h)) {
      grandTotalCol = c;
    } else if (/percentage|^%$/i.test(h) || h.includes("%")) {
      percentageCol = c;
    } else if (/^result$/i.test(h) || h.startsWith("result")) {
      resultCol = c;
    } else if (/monthly.*total/i.test(h)) {
      totalCols.monthly = c;
    } else if (/half[-\s]*yearly.*total/i.test(h)) {
      totalCols.half_yearly = c;
    } else if (/annual.*total/i.test(h)) {
      totalCols.annual = c;
    } else if (/\btotal\b/i.test(h)) {
      if (g.includes("month")) totalCols.monthly = c;
      else if (g.includes("half")) totalCols.half_yearly = c;
      else if (g.includes("annual")) totalCols.annual = c;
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

  // If all three totals match the standard 43-column indices, keep positional layout
  if (totalCols.monthly === 17 && totalCols.half_yearly === 28 && totalCols.annual === 39) {
    return buildStandardLayout(sorted, dataStartIndex);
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

  const summaryCols = new Set(
    [
      totalCols.monthly,
      totalCols.half_yearly,
      totalCols.annual,
      grandTotalCol,
      percentageCol,
      resultCol,
    ].filter((v): v is number => v !== null)
  );

  for (let c = firstMarkCol; c <= lastNonEmptyCol; c++) {
    if (summaryCols.has(c)) continue;
    const h = cleanText(headerRow[c]);
    if (!h) continue;

    const g = cleanText(groupRow[c]).toLowerCase();
    let exam: Exam | null = null;
    if (g.includes("month")) exam = "monthly";
    else if (g.includes("half")) exam = "half_yearly";
    else if (g.includes("annual")) exam = "annual";
    else if (totalCols.monthly !== null && c < totalCols.monthly) exam = "monthly";
    else if (totalCols.half_yearly !== null && c < totalCols.half_yearly) exam = "half_yearly";
    else if (totalCols.annual !== null && c < totalCols.annual) exam = "annual";

    if (!exam) continue;

    const alias = normalizeSubjectAlias(h);
    const subject = subjectByKey.get(alias);
    if (subject && !subjectCols[exam].some((entry) => entry.subject.subject_key === subject.subject_key)) {
      subjectCols[exam].push({ subject, col: c });
    }
  }

  return {
    dataStartIndex,
    rollCol,
    registerCol,
    classCol,
    nameCol,
    fatherCol,
    motherCol,
    dobCol,
    subjectCols,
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
    for (let c = 0; c <= Math.min(6, headerRow.length - 1); c++) {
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
    const rawClass = cleanText(values[classCol]);
    const sheetClass = Number(rawClass);
    if (rawClass && Number.isInteger(sheetClass) && sheetClass > 0) {
      classes.add(sheetClass);
    }
  }

  return classes.size === 1 ? classes.values().next().value ?? null : null;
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
  const examLabels: Record<Exam, string> = {
    monthly: "Monthly",
    half_yearly: "Half-Yearly",
    annual: "Annual",
  };

  const seenRolls = new Set<number>();
  const seenRegisters = new Set<string>();
  const parsedRows: ParsedStudent[] = [];

  for (let index = layout.dataStartIndex; index < rows.length; index++) {
    const row = rows[index] ?? [];
    const hasAnyValue = row.some((value) => value !== null && cleanText(value) !== "");
    if (!hasAnyValue) continue;

    // Ignore untouched template starter rows that only have Class pre-filled in Col C.
    const onlyClassColFilled = row.every(
      (value, colIdx) => colIdx === layout.classCol || value === null || cleanText(value) === ""
    );
    if (onlyClassColFilled) continue;

    const warnings: string[] = [];
    const errors: string[] = [];
    const rowNo = index + 1;

    const rawClass = cleanText(row[layout.classCol]);
    const sheetClass = Number(rawClass);
    if (!Number.isInteger(sheetClass) || sheetClass !== classNo) {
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

    const marks = {} as ParsedStudent["marks"];
    const examTotals: Record<Exam, number> = { monthly: 0, half_yearly: 0, annual: 0 };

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

    parsedRows.push({
      row: rowNo,
      roll_no: Number.isInteger(roll) && roll > 0 ? roll : 0,
      register_no: registerNo,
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

function buildHeaders(config: SubjectConfig[]) {
  const sorted = [...config].sort((a, b) => a.display_order - b.display_order);
  const maxTotals = computeMaxTotals(sorted);
  const studentHeaders = [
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

  const row1 = [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    "Monthly Examination",
    ...Array(10).fill(null),
    "Half-Yearly Examination",
    ...Array(10).fill(null),
    "Annual Examination",
    ...Array(10).fill(null),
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

  return { sorted, row1, row2 };
}

export function createResultTemplate(classNo: number, config: SubjectConfig[]): Uint8Array {
  const { row1, row2 } = buildHeaders(config);
  const ws = XLSX.utils.aoa_to_sheet([
    row1,
    row2,
    [null, null, classNo],
    [null, null, classNo],
  ]);
  ws["!merges"] = [
    XLSX.utils.decode_range("H1:R1"),
    XLSX.utils.decode_range("S1:AC1"),
    XLSX.utils.decode_range("AD1:AN1"),
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Class ${classNo} Results`);
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export type ExportStudentRow = {
  roll_no: number;
  register_no: string | null;
  class_no: number;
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
  const { sorted, row1, row2 } = buildHeaders(config);

  const cellValue = (mark?: ParsedMark) => {
    if (!mark) return "";
    if (mark.is_absent) return "AB";
    return mark.marks === null ? "" : Number(mark.marks);
  };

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
  ws["!merges"] = [
    XLSX.utils.decode_range("H1:R1"),
    XLSX.utils.decode_range("S1:AC1"),
    XLSX.utils.decode_range("AD1:AN1"),
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Class ${classNo} Results`);
  return new Uint8Array(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}
