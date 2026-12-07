import type mysql from "mysql2/promise";
import { query, queryOne } from "@/lib/db";
import {
  EXAMS,
  cleanText,
  formatMysqlDate,
  parseMarkCell,
  type Exam,
  type ParsedMark,
  type ResultSettings,
  type SubjectConfig,
} from "@/lib/results";

export const SESSION_REGEX = /^\d{4}-\d{2}$/;

export async function getResultSettings(): Promise<ResultSettings> {
  const rows = await query<{ setting_key: string; setting_value: string | null }>(
    "SELECT setting_key, setting_value FROM result_settings"
  );
  const map = new Map(rows.map((r) => [r.setting_key, r.setting_value]));
  const passRaw = Number(map.get("pass_percentage"));
  const minSubRaw = map.get("min_subject_percentage");
  const minSubjectPercentage =
    minSubRaw !== undefined && minSubRaw !== null && cleanText(minSubRaw) !== "" && Number.isFinite(Number(minSubRaw))
      ? Number(minSubRaw)
      : null;

  return {
    passPercentage: Number.isFinite(passRaw) && passRaw > 0 ? passRaw : 33,
    minSubjectPercentage,
    schoolName: cleanText(map.get("school_name")) || "Smt. Champi Devi Inter College",
  };
}

export async function getSubjectConfig(classNo: number): Promise<SubjectConfig[]> {
  const rows = await query<SubjectConfig>(
    "SELECT subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max FROM result_subject_config WHERE class_no = ? ORDER BY display_order",
    [classNo]
  );
  return rows.map((r) => ({
    ...r,
    display_order: Number(r.display_order),
    monthly_max: Number(r.monthly_max),
    half_yearly_max: Number(r.half_yearly_max),
    annual_max: Number(r.annual_max),
  }));
}

export async function getSupportedClasses(): Promise<number[]> {
  const rows = await query<{ class_no: number }>(
    "SELECT DISTINCT class_no FROM result_subject_config ORDER BY class_no"
  );
  return rows.map((r) => Number(r.class_no));
}

export async function getResultSessions(): Promise<string[]> {
  const rows = await query<{ name: string }>(
    "SELECT name FROM result_sessions WHERE active = 1 ORDER BY name DESC"
  );
  return rows.map((r) => r.name);
}

export async function ensureSessionExists(con: mysql.PoolConnection, session: string) {
  await con.execute("INSERT IGNORE INTO result_sessions (name, active) VALUES (?, 1)", [session]);
}

export function validateManualMarksInput(
  rawMarks: Partial<Record<Exam, Record<string, unknown>>> | undefined,
  config: SubjectConfig[]
) {
  const marks: Record<Exam, Record<string, ParsedMark>> = {
    monthly: {},
    half_yearly: {},
    annual: {},
  };
  const errors: string[] = [];
  const warnings: string[] = [];
  const examLabels: Record<Exam, string> = {
    monthly: "Monthly",
    half_yearly: "Half-Yearly",
    annual: "Annual",
  };

  for (const exam of EXAMS) {
    for (const subject of config) {
      const max = Number(subject[`${exam}_max` as keyof SubjectConfig]) || 0;
      const cell = rawMarks?.[exam]?.[subject.subject_key];

      // Accept either raw string/number ("18", "AB", "") or { marks, is_absent } object
      if (cell && typeof cell === "object" && "is_absent" in cell) {
        const obj = cell as { marks?: unknown; is_absent?: unknown };
        if (obj.is_absent) {
          marks[exam][subject.subject_key] = { marks: null, is_absent: true };
        } else {
          marks[exam][subject.subject_key] = parseMarkCell(
            obj.marks ?? "",
            max,
            `${examLabels[exam]} ${subject.subject_name}`,
            errors,
            warnings
          );
        }
      } else {
        marks[exam][subject.subject_key] = parseMarkCell(
          cell ?? "",
          max,
          `${examLabels[exam]} ${subject.subject_name}`,
          errors,
          warnings
        );
      }
    }
  }

  return { marks, errors, warnings };
}

export async function syncBatchCounts(con: mysql.PoolConnection, batchId: number) {
  const [rows] = await con.execute(
    "SELECT COUNT(*) AS cnt FROM result_students WHERE batch_id = ?",
    [batchId]
  );
  const count = Number((rows as { cnt: number }[])[0]?.cnt ?? 0);
  await con.execute(
    "UPDATE result_batches SET imported_rows = ?, total_rows = GREATEST(total_rows, ?) WHERE id = ?",
    [count, count, batchId]
  );
}

export type DbStudentRow = {
  id: number;
  batch_id: number;
  session: string;
  class_no: number;
  roll_no: number;
  register_no: string | null;
  name: string;
  name_normalized: string;
  father_name: string | null;
  mother_name: string | null;
  dob: Date | string | null;
  monthly_total: number;
  half_yearly_total: number;
  annual_total: number;
  grand_total: number;
  percentage: number;
  result: "PASS" | "FAIL";
  is_published: number;
};

export async function getStudentDetail(studentId: number) {
  const student = await queryOne<DbStudentRow>(
    `SELECT rs.*, rb.is_published
     FROM result_students rs
     JOIN result_batches rb ON rb.id = rs.batch_id
     WHERE rs.id = ?
     LIMIT 1`,
    [studentId]
  );
  if (!student) return null;

  const config = await getSubjectConfig(Number(student.class_no));
  const markRows = await query<{
    exam_type: Exam;
    subject_key: string;
    marks: number | null;
    is_absent: number;
  }>(
    "SELECT exam_type, subject_key, marks, is_absent FROM result_marks WHERE student_id = ?",
    [student.id]
  );

  const marks: Record<Exam, Record<string, ParsedMark>> = {
    monthly: {},
    half_yearly: {},
    annual: {},
  };

  for (const exam of EXAMS) {
    for (const s of config) {
      marks[exam][s.subject_key] = { marks: null, is_absent: false };
    }
  }

  for (const row of markRows) {
    marks[row.exam_type][row.subject_key] = {
      marks: row.is_absent || row.marks === null ? null : Number(row.marks),
      is_absent: Boolean(row.is_absent),
    };
  }

  return {
    student: {
      id: student.id,
      batch_id: student.batch_id,
      session: student.session,
      class_no: Number(student.class_no),
      roll_no: Number(student.roll_no),
      register_no: student.register_no,
      name: student.name,
      father_name: student.father_name,
      mother_name: student.mother_name,
      dob: formatMysqlDate(student.dob),
      monthly_total: Number(student.monthly_total),
      half_yearly_total: Number(student.half_yearly_total),
      annual_total: Number(student.annual_total),
      grand_total: Number(student.grand_total),
      percentage: Number(student.percentage),
      result: student.result,
      is_published: Boolean(student.is_published),
    },
    marks,
    config,
  };
}
