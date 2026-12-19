import type mysql from "mysql2/promise";
import { getPool, query, queryOne } from "@/lib/db";
import {
  ALL_CLASSES,
  DEFAULT_CLASS_11_CONFIG,
  DEFAULT_CLASS_9_CONFIG,
  EXAMS,
  buildResultDataFromRecord,
  cleanText,
  formatMysqlDate,
  getDefaultSubjectConfigForClass,
  getSubjectPartLimits,
  parseMarkCell,
  type Class11Stream,
  type Exam,
  type ParsedMark,
  type ResultSettings,
  type SubjectConfig,
} from "@/lib/results";

export const SESSION_REGEX = /^\d{4}-\d{2}$/;

let resultsSchemaPromise: Promise<void> | null = null;

async function safeAlter(con: mysql.PoolConnection, sql: string) {
  try {
    await con.execute(sql);
  } catch (err) {
    const code =
      typeof err === "object" && err && "code" in err
        ? String((err as { code: string }).code)
        : "";
    if (code !== "ER_DUP_FIELDNAME") throw err;
  }
}

export function ensureResultsSchema(): Promise<void> {
  if (resultsSchemaPromise) return resultsSchemaPromise;

  resultsSchemaPromise = (async () => {
    const con = await getPool().getConnection();
    try {
      await safeAlter(
        con,
        "ALTER TABLE result_subject_config ADD COLUMN half_yearly_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER annual_max"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_subject_config ADD COLUMN annual_practical_max DECIMAL(6,2) NOT NULL DEFAULT 0 AFTER half_yearly_practical_max"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_subject_config ADD COLUMN is_aggregate TINYINT(1) NOT NULL DEFAULT 1 AFTER annual_practical_max"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_subject_config ADD COLUMN stream VARCHAR(30) NULL AFTER is_aggregate"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_students ADD COLUMN stream VARCHAR(30) NULL AFTER class_no"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_marks ADD COLUMN practical_marks DECIMAL(6,2) NULL AFTER is_absent"
      );
      await safeAlter(
        con,
        "ALTER TABLE result_marks ADD COLUMN is_practical_absent TINYINT(1) NOT NULL DEFAULT 0 AFTER practical_marks"
      );

      // Migrate Class 9 subject config if still on old generic 10-subject proforma
      const [c9Check] = await con.execute(
        "SELECT COUNT(*) AS cnt FROM result_subject_config WHERE class_no = 9 AND subject_key = 'math_home_science'"
      );
      if (Number((c9Check as { cnt: number }[])[0]?.cnt ?? 0) === 0) {
        await con.execute("DELETE FROM result_subject_config WHERE class_no = 9");
        for (const s of DEFAULT_CLASS_9_CONFIG) {
          await con.execute(
            `INSERT IGNORE INTO result_subject_config
               (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
             VALUES (9, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              s.subject_key,
              s.subject_name,
              s.display_order,
              s.monthly_max,
              s.half_yearly_max,
              s.annual_max,
              s.half_yearly_practical_max ?? 0,
              s.annual_practical_max ?? 0,
              s.is_aggregate === false ? 0 : 1,
              s.stream ?? null,
            ]
          );
        }
      }

      // Migrate Class 11 subject config if still on old generic 10-subject proforma
      const [c11Check] = await con.execute(
        "SELECT COUNT(*) AS cnt FROM result_subject_config WHERE class_no = 11 AND subject_key = 'physics'"
      );
      if (Number((c11Check as { cnt: number }[])[0]?.cnt ?? 0) === 0) {
        await con.execute("DELETE FROM result_subject_config WHERE class_no = 11");
        for (const s of DEFAULT_CLASS_11_CONFIG) {
          await con.execute(
            `INSERT IGNORE INTO result_subject_config
               (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max, half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
             VALUES (11, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              s.subject_key,
              s.subject_name,
              s.display_order,
              s.monthly_max,
              s.half_yearly_max,
              s.annual_max,
              s.half_yearly_practical_max ?? 0,
              s.annual_practical_max ?? 0,
              s.is_aggregate === false ? 0 : 1,
              s.stream ?? null,
            ]
          );
        }
      }
    } finally {
      con.release();
    }
  })().catch((err) => {
    resultsSchemaPromise = null;
    throw err;
  });

  return resultsSchemaPromise;
}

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
  await ensureResultsSchema();
  const rows = await query<
    SubjectConfig & { is_aggregate?: number | boolean }
  >(
    `SELECT subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
            half_yearly_practical_max, annual_practical_max, is_aggregate, stream
     FROM result_subject_config
     WHERE class_no = ?
     ORDER BY display_order`,
    [classNo]
  );
  if (rows.length > 0) {
    return rows.map((r) => ({
      ...r,
      display_order: Number(r.display_order),
      monthly_max: Number(r.monthly_max),
      half_yearly_max: Number(r.half_yearly_max),
      annual_max: Number(r.annual_max),
      half_yearly_practical_max: Number(r.half_yearly_practical_max ?? 0),
      annual_practical_max: Number(r.annual_practical_max ?? 0),
      is_aggregate: r.is_aggregate === undefined ? true : Boolean(r.is_aggregate),
      stream: r.stream ?? null,
    }));
  }
  if (Number.isInteger(classNo) && classNo >= 1 && classNo <= 12) {
    return getDefaultSubjectConfigForClass(classNo);
  }
  return [];
}

export async function ensureClassConfigExists(
  con: mysql.PoolConnection,
  classNo: number
): Promise<SubjectConfig[]> {
  await ensureResultsSchema();
  const [existing] = await con.execute(
    `SELECT subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
            half_yearly_practical_max, annual_practical_max, is_aggregate, stream
     FROM result_subject_config
     WHERE class_no = ?
     ORDER BY display_order`,
    [classNo]
  );
  const rows = existing as Array<SubjectConfig & { is_aggregate?: number | boolean }>;
  if (rows.length > 0) {
    return rows.map((r) => ({
      ...r,
      display_order: Number(r.display_order),
      monthly_max: Number(r.monthly_max),
      half_yearly_max: Number(r.half_yearly_max),
      annual_max: Number(r.annual_max),
      half_yearly_practical_max: Number(r.half_yearly_practical_max ?? 0),
      annual_practical_max: Number(r.annual_practical_max ?? 0),
      is_aggregate: r.is_aggregate === undefined ? true : Boolean(r.is_aggregate),
      stream: r.stream ?? null,
    }));
  }

  const defaults = getDefaultSubjectConfigForClass(classNo);
  for (const subject of defaults) {
    await con.execute(
      `INSERT IGNORE INTO result_subject_config
         (class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
          half_yearly_practical_max, annual_practical_max, is_aggregate, stream)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        classNo,
        subject.subject_key,
        subject.subject_name,
        subject.display_order,
        subject.monthly_max,
        subject.half_yearly_max,
        subject.annual_max,
        subject.half_yearly_practical_max ?? 0,
        subject.annual_practical_max ?? 0,
        subject.is_aggregate === false ? 0 : 1,
        subject.stream ?? null,
      ]
    );
  }
  return defaults;
}

export async function getAllSubjectConfigsMap(): Promise<Record<number, SubjectConfig[]>> {
  await ensureResultsSchema();
  const rows = await query<
    SubjectConfig & { class_no: number; is_aggregate?: number | boolean }
  >(
    `SELECT class_no, subject_key, subject_name, display_order, monthly_max, half_yearly_max, annual_max,
            half_yearly_practical_max, annual_practical_max, is_aggregate, stream
     FROM result_subject_config
     ORDER BY class_no, display_order`
  );

  const grouped: Record<number, SubjectConfig[]> = {};
  for (const r of rows) {
    const classNo = Number(r.class_no);
    if (!grouped[classNo]) grouped[classNo] = [];
    grouped[classNo].push({
      subject_key: r.subject_key,
      subject_name: r.subject_name,
      display_order: Number(r.display_order),
      monthly_max: Number(r.monthly_max),
      half_yearly_max: Number(r.half_yearly_max),
      annual_max: Number(r.annual_max),
      half_yearly_practical_max: Number(r.half_yearly_practical_max ?? 0),
      annual_practical_max: Number(r.annual_practical_max ?? 0),
      is_aggregate: r.is_aggregate === undefined ? true : Boolean(r.is_aggregate),
      stream: r.stream ?? null,
    });
  }

  for (const c of ALL_CLASSES) {
    if (!grouped[c] || grouped[c].length === 0) {
      grouped[c] = getDefaultSubjectConfigForClass(c);
    }
  }
  return grouped;
}

export async function getSupportedClasses(): Promise<number[]> {
  const rows = await query<{ class_no: number }>(
    "SELECT DISTINCT class_no FROM result_subject_config ORDER BY class_no"
  );
  const merged = new Set<number>([...ALL_CLASSES, ...rows.map((r) => Number(r.class_no))]);
  return [...merged].filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b);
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
  config: SubjectConfig[],
  classNo = 0
) {
  const marks: Record<Exam, Record<string, ParsedMark>> = {
    monthly: {},
    half_yearly: {},
    annual: {},
  };
  const errors: string[] = [];
  const warnings: string[] = [];
  const examLabels: Record<Exam, string> = {
    monthly: classNo === 9 ? "Internal Assessment" : "Monthly",
    half_yearly: "Half-Yearly",
    annual: "Annual",
  };

  for (const exam of EXAMS) {
    for (const subject of config) {
      if (classNo === 11 && exam === "monthly") {
        marks[exam][subject.subject_key] = {
          marks: null,
          is_absent: false,
          practical_marks: null,
          is_practical_absent: false,
        };
        continue;
      }

      const limits = getSubjectPartLimits(classNo, subject, exam);
      const cell = rawMarks?.[exam]?.[subject.subject_key];

      if (cell && typeof cell === "object" && ("is_absent" in cell || "marks" in cell || "practical_marks" in cell)) {
        const obj = cell as {
          marks?: unknown;
          is_absent?: unknown;
          practical_marks?: unknown;
          is_practical_absent?: unknown;
        };
        const theoryParsed = obj.is_absent
          ? { marks: null, is_absent: true }
          : parseMarkCell(
              obj.marks ?? "",
              limits.theoryMax,
              `${examLabels[exam]} ${subject.subject_name}${limits.hasPractical ? " (Theory)" : ""}`,
              errors,
              warnings
            );

        let pracParsed: { marks: number | null; is_absent: boolean } = {
          marks: null,
          is_absent: false,
        };
        if (limits.hasPractical) {
          if (obj.is_practical_absent) {
            pracParsed = { marks: null, is_absent: true };
          } else if (
            obj.practical_marks !== undefined &&
            obj.practical_marks !== null &&
            cleanText(obj.practical_marks) !== ""
          ) {
            pracParsed = parseMarkCell(
              obj.practical_marks,
              limits.practicalMax,
              `${examLabels[exam]} ${subject.subject_name} (Practical)`,
              errors,
              warnings
            );
          }
        }

        if (
          limits.flexiblePractical &&
          theoryParsed.marks !== null &&
          pracParsed.marks !== null &&
          theoryParsed.marks + pracParsed.marks > limits.totalMax
        ) {
          errors.push(
            `${examLabels[exam]} ${subject.subject_name}: Theory + Practical (${theoryParsed.marks + pracParsed.marks}) exceeds ${limits.totalMax}`
          );
        }

        marks[exam][subject.subject_key] = {
          marks: theoryParsed.marks,
          is_absent: theoryParsed.is_absent,
          practical_marks: pracParsed.marks,
          is_practical_absent: pracParsed.is_absent,
        };
      } else {
        const parsed = parseMarkCell(
          cell ?? "",
          limits.theoryMax,
          `${examLabels[exam]} ${subject.subject_name}`,
          errors,
          warnings
        );
        marks[exam][subject.subject_key] = {
          ...parsed,
          practical_marks: null,
          is_practical_absent: false,
        };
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
  stream: Class11Stream | string | null;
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
  await ensureResultsSchema();
  const student = await queryOne<DbStudentRow>(
    `SELECT rs.*, rb.is_published
     FROM result_students rs
     JOIN result_batches rb ON rb.id = rs.batch_id
     WHERE rs.id = ?
     LIMIT 1`,
    [studentId]
  );
  if (!student) return null;

  const [config, settings, rankRow, markRows] = await Promise.all([
    getSubjectConfig(Number(student.class_no)),
    getResultSettings(),
    queryOne<{ class_rank: number }>(
      "SELECT 1 + COUNT(*) AS class_rank FROM result_students WHERE session = ? AND class_no = ? AND grand_total > ?",
      [student.session, Number(student.class_no), Number(student.grand_total)]
    ),
    query<{
      exam_type: Exam;
      subject_key: string;
      marks: number | null;
      is_absent: number;
      practical_marks: number | null;
      is_practical_absent: number;
    }>(
      "SELECT exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent FROM result_marks WHERE student_id = ?",
      [student.id]
    ),
  ]);

  const marks: Record<Exam, Record<string, ParsedMark>> = {
    monthly: {},
    half_yearly: {},
    annual: {},
  };

  for (const exam of EXAMS) {
    for (const s of config) {
      marks[exam][s.subject_key] = {
        marks: null,
        is_absent: false,
        practical_marks: null,
        is_practical_absent: false,
      };
    }
  }

  for (const row of markRows) {
    marks[row.exam_type][row.subject_key] = {
      marks: row.is_absent || row.marks === null ? null : Number(row.marks),
      is_absent: Boolean(row.is_absent),
      practical_marks:
        row.is_practical_absent || row.practical_marks === null
          ? null
          : Number(row.practical_marks),
      is_practical_absent: Boolean(row.is_practical_absent),
    };
  }

  const dobStr = formatMysqlDate(student.dob);
  const resultData = buildResultDataFromRecord({
    schoolName: settings.schoolName,
    session: student.session,
    classNo: Number(student.class_no),
    stream: student.stream ?? null,
    rollNo: Number(student.roll_no),
    registerNo: student.register_no,
    studentName: student.name,
    fatherName: student.father_name,
    motherName: student.mother_name,
    dateOfBirth: dobStr,
    monthlyTotal: Number(student.monthly_total),
    halfYearlyTotal: Number(student.half_yearly_total),
    annualTotal: Number(student.annual_total),
    grandTotal: Number(student.grand_total),
    percentage: Number(student.percentage),
    result: student.result,
    rank: rankRow ? Number(rankRow.class_rank) : null,
    config,
    marks,
  });

  return {
    student: {
      id: student.id,
      batch_id: student.batch_id,
      session: student.session,
      class_no: Number(student.class_no),
      stream: student.stream ?? null,
      roll_no: Number(student.roll_no),
      register_no: student.register_no,
      name: student.name,
      father_name: student.father_name,
      mother_name: student.mother_name,
      dob: dobStr,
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
    resultData,
  };
}
