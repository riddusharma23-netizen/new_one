import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { getPool, queryOne } from "@/lib/db";
import { getIdParam } from "@/lib/list";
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

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Ctx) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const id = await getIdParam(context.params);
  if (!id) return fail("Invalid student id.");

  const detail = await getStudentDetail(id);
  if (!detail) return fail("Student result not found.", 404);

  return ok(detail);
}

export async function PUT(request: Request, context: Ctx) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const id = await getIdParam(context.params);
  if (!id) return fail("Invalid student id.");

  try {
    await ensureResultsSchema();
    const existing = await queryOne<{
      id: number;
      batch_id: number;
      session: string;
      class_no: number;
      stream: string | null;
    }>("SELECT id, batch_id, session, class_no, stream FROM result_students WHERE id = ? LIMIT 1", [id]);

    if (!existing) {
      return fail("Student result not found.", 404);
    }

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

    const targetSession =
      body.session !== undefined
        ? normalizeSessionValue(body.session) ?? ""
        : existing.session;
    const targetClassNo =
      body.class_no !== undefined ? Number(body.class_no) : Number(existing.class_no);
    const rollNo = Number(body.roll_no);
    const name = cleanText(body.name);

    if (
      !SESSION_REGEX.test(targetSession) ||
      !Number.isInteger(targetClassNo) ||
      targetClassNo <= 0 ||
      targetClassNo > 12
    ) {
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

    const config = await getSubjectConfig(targetClassNo);
    if (config.length === 0) {
      return fail(`Class ${targetClassNo} is not configured.`);
    }

    const resolvedStream =
      targetClassNo === 11
        ? inferClass11Stream(undefined, body.stream !== undefined ? body.stream : existing.stream)
        : null;
    const effectiveConfig =
      targetClassNo === 11
        ? getEffectiveConfigForStudent(11, config, resolvedStream)
        : config;

    const { marks, errors } = validateManualMarksInput(
      body.marks,
      effectiveConfig,
      targetClassNo
    );
    if (errors.length > 0) {
      return fail(errors[0]);
    }

    const settings = await getResultSettings();
    const calc = calculateStudentResult(marks, effectiveConfig, settings);

    const pool = getPool();
    const con = await pool.getConnection();

    try {
      await con.beginTransaction();

      const [conflict] = await con.execute(
        "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? AND id <> ? LIMIT 1",
        [targetSession, targetClassNo, rollNo, id]
      );
      if ((conflict as { id: number }[]).length > 0) {
        await con.rollback();
        return fail(
          `Roll No. ${rollNo} already belongs to another student in Class ${targetClassNo} (${targetSession}).`,
          409
        );
      }

      let targetBatchId = existing.batch_id;
      const batchChanged =
        targetSession !== existing.session || targetClassNo !== Number(existing.class_no);
      if (batchChanged) {
        await ensureSessionExists(con, targetSession);
        await ensureClassConfigExists(con, targetClassNo);
        await con.execute(
          `INSERT INTO result_batches (session, class_no, is_published, uploaded_by)
           VALUES (?, ?, 0, ?)
           ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
          [targetSession, targetClassNo, session.id]
        );
        const [batchRows] = await con.execute(
          "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
          [targetSession, targetClassNo]
        );
        targetBatchId = (batchRows as { id: number }[])[0].id;
      }

      await con.execute(
        `UPDATE result_students
         SET batch_id = ?, session = ?, class_no = ?, stream = ?,
             roll_no = ?, register_no = ?, name = ?, name_normalized = ?,
             father_name = ?, mother_name = ?, dob = ?,
             monthly_total = ?, half_yearly_total = ?, annual_total = ?,
             grand_total = ?, percentage = ?, result = ?
         WHERE id = ?`,
        [
          targetBatchId,
          targetSession,
          targetClassNo,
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
          id,
        ]
      );

      await con.execute("DELETE FROM result_marks WHERE student_id = ?", [id]);
      for (const exam of EXAMS) {
        if (targetClassNo === 11 && exam === "monthly") continue;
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
              id,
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

      if (batchChanged) {
        await syncBatchCounts(con, existing.batch_id);
        await syncBatchCounts(con, targetBatchId);
      }

      await con.commit();
      await logActivity(
        session.id,
        "UPDATE",
        "result_students",
        id,
        `Updated result for ${name} (Roll ${rollNo}, Class ${targetClassNo}, ${targetSession})`
      );
      revalidatePublic();
    } catch (err) {
      await con.rollback();
      throw err;
    } finally {
      con.release();
    }

    const detail = await getStudentDetail(id);
    return ok(detail, "Student result updated");
  } catch (err) {
    console.error("Update student result error:", err);
    return fail("Unable to update student result.", 500);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const id = await getIdParam(context.params);
  if (!id) return fail("Invalid student id.");

  const existing = await queryOne<{
    id: number;
    batch_id: number;
    name: string;
    roll_no: number;
  }>("SELECT id, batch_id, name, roll_no FROM result_students WHERE id = ? LIMIT 1", [id]);

  if (!existing) {
    return fail("Student result not found.", 404);
  }

  const pool = getPool();
  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    await con.execute("DELETE FROM result_students WHERE id = ?", [id]);
    await syncBatchCounts(con, existing.batch_id);
    await con.commit();
  } catch (err) {
    await con.rollback();
    throw err;
  } finally {
    con.release();
  }

  await logActivity(
    session.id,
    "DELETE",
    "result_students",
    id,
    `Deleted result for ${existing.name} (Roll ${existing.roll_no})`
  );
  revalidatePublic();

  return ok(null, "Student result deleted");
}
