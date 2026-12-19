import type { ResultSetHeader } from "mysql2";
import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { getPool } from "@/lib/db";
import {
  EXAMS,
  calculateStudentResult,
  cleanText,
  getEffectiveConfigForStudent,
  inferClass11Stream,
  normalizeName,
  normalizeSessionValue,
  parseDobValue,
  type Exam,
} from "@/lib/results";
import {
  SESSION_REGEX,
  ensureClassConfigExists,
  ensureResultsSchema,
  ensureSessionExists,
  getResultSettings,
  getStudentDetail,
  getSubjectConfig,
  syncBatchCounts,
  validateManualMarksInput,
} from "@/lib/results-db";
import { revalidatePublic } from "@/lib/revalidate";

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    await ensureResultsSchema();
    const body = (await request.json()) as {
      session?: string;
      class_no?: number;
      stream?: string | null;
      roll_no?: number;
      register_no?: string | null;
      name?: string;
      father_name?: string | null;
      mother_name?: string | null;
      dob?: string | null;
      marks?: Partial<Record<Exam, Record<string, unknown>>>;
    };

    const resultSession = normalizeSessionValue(body.session) ?? "";
    const classNo = Number(body.class_no);
    const rollNo = Number(body.roll_no);
    const name = cleanText(body.name);

    if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0 || classNo > 12) {
      return fail("Valid session (YYYY-YY) and class (1-12) are required.");
    }
    if (!Number.isInteger(rollNo) || rollNo <= 0) {
      return fail("Roll No. must be a positive whole number.");
    }
    if (!name) {
      return fail("Student Name is required.");
    }

    const dobRaw = cleanText(body.dob);
    const dob = dobRaw ? parseDobValue(dobRaw) : null;
    if (dobRaw && !dob) {
      return fail("Invalid date of birth format.");
    }

    const config = await getSubjectConfig(classNo);
    if (config.length === 0) {
      return fail(`Class ${classNo} is not configured.`);
    }

    const resolvedStream =
      classNo === 11 ? inferClass11Stream(undefined, body.stream) : null;
    const effectiveConfig =
      classNo === 11
        ? getEffectiveConfigForStudent(11, config, resolvedStream)
        : config;

    const { marks, errors } = validateManualMarksInput(
      body.marks,
      effectiveConfig,
      classNo
    );
    if (errors.length > 0) {
      return fail(errors[0]);
    }

    const settings = await getResultSettings();
    const calc = calculateStudentResult(marks, effectiveConfig, settings);

    const pool = getPool();
    const con = await pool.getConnection();
    let studentId = 0;

    try {
      await con.beginTransaction();
      await ensureSessionExists(con, resultSession);
      await ensureClassConfigExists(con, classNo);

      const [existingStudent] = await con.execute(
        "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? LIMIT 1",
        [resultSession, classNo, rollNo]
      );
      if ((existingStudent as { id: number }[]).length > 0) {
        await con.rollback();
        return fail(`Roll No. ${rollNo} already exists in Class ${classNo} (${resultSession}).`, 409);
      }

      await con.execute(
        `INSERT INTO result_batches (session, class_no, is_published, uploaded_by)
         VALUES (?, ?, 0, ?)
         ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
        [resultSession, classNo, session.id]
      );
      const [batchRows] = await con.execute(
        "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
        [resultSession, classNo]
      );
      const batchId = (batchRows as { id: number }[])[0].id;

      const [insertRes] = await con.execute(
        `INSERT INTO result_students (
           batch_id, session, class_no, stream, roll_no, register_no, name, name_normalized,
           father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
           grand_total, percentage, result
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          batchId,
          resultSession,
          classNo,
          resolvedStream,
          rollNo,
          cleanText(body.register_no) || null,
          name,
          normalizeName(name),
          cleanText(body.father_name) || null,
          cleanText(body.mother_name) || null,
          dob,
          calc.monthly_total,
          calc.half_yearly_total,
          calc.annual_total,
          calc.grand_total,
          calc.percentage,
          calc.result,
        ]
      );

      studentId = (insertRes as ResultSetHeader).insertId;

      for (const exam of EXAMS) {
        if (classNo === 11 && exam === "monthly") continue;
        for (const subject of effectiveConfig) {
          const mark = marks[exam][subject.subject_key] ?? {
            marks: null,
            is_absent: false,
            practical_marks: null,
            is_practical_absent: false,
          };
          await con.execute(
            `INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              studentId,
              exam,
              subject.subject_key,
              mark.marks,
              mark.is_absent ? 1 : 0,
              mark.practical_marks ?? null,
              mark.is_practical_absent ? 1 : 0,
            ]
          );
        }
      }

      await syncBatchCounts(con, batchId);
      await con.commit();

      await logActivity(
        session.id,
        "CREATE",
        "result_students",
        studentId,
        `Added result for ${name} (Roll ${rollNo}, Class ${classNo}, ${resultSession})`
      );
      revalidatePublic();
    } catch (err) {
      await con.rollback();
      throw err;
    } finally {
      con.release();
    }

    const detail = await getStudentDetail(studentId);
    return ok(detail, "Student result added", 201);
  } catch (err) {
    console.error("Add student result error:", err);
    return fail("Unable to add student result.", 500);
  }
}
