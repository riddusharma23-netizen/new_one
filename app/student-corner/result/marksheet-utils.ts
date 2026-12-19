import type { SubjectMarks } from "./types";

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Convert "2025-26" into "2025-2026" for Hindi marksheet headings. */
export function formatFullSession(session: string): string {
  const match = session.trim().match(/^(\d{4})\s*[-/]\s*(\d{2,4})$/);
  if (!match) return session;
  const start = Number(match[1]);
  if (match[2].length === 4) return `${start}-${match[2]}`;
  const century = Math.floor(start / 100) * 100;
  let endYear = century + Number(match[2]);
  if (endYear < start) endYear += 100;
  return `${start}-${endYear}`;
}

/** Format "2011-12-25" as "25-Dec-2011" to match the printed Class 9/11 marksheet style. */
export function formatShortDob(value: string | null): string {
  if (!value) return "";
  const [y, m, d] = value.slice(0, 10).split("-");
  const year = Number(y);
  const monthIdx = Number(m) - 1;
  const day = Number(d);
  if (!year || monthIdx < 0 || monthIdx > 11 || !day) return value;
  return `${String(day).padStart(2, "0")}-${MONTHS_SHORT[monthIdx]}-${year}`;
}

export function formatMarkCell(marks?: SubjectMarks): string {
  if (!marks) return "-";
  if (marks.isAbsent && marks.isPracticalAbsent) return "AB";
  if (marks.isAbsent && (marks.obtain === null || marks.obtain === undefined)) return "AB";
  if (marks.obtain === null || marks.obtain === undefined) return "-";
  return String(marks.obtain);
}

export function formatPartCell(
  marks: SubjectMarks | undefined,
  part: "theory" | "practical"
): string {
  if (!marks) return "-";
  if (part === "theory") {
    if (marks.isAbsent) return "AB";
    if (marks.theory !== undefined) {
      return marks.theory === null ? "-" : String(marks.theory);
    }
    return marks.obtain === null || marks.obtain === undefined ? "-" : String(marks.obtain);
  }
  if (marks.isPracticalAbsent) return "AB";
  if (marks.practical === null || marks.practical === undefined) return "-";
  return String(marks.practical);
}
