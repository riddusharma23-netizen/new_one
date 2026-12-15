import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { getPool, queryOne } from "@/lib/db";
import { getIdParam } from "@/lib/list";
import {
  EXAMS,
  calculateStudentResult,
  cleanText,
  normalizeName,
  parseDobValue,
  type Exam,
} from "@/lib/results";
import {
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
    const existing = await queryOne<{
      id: number;
      batch_id: number;
      session: string;
      class_no: number;
    }>("SELECT id, batch_id, session, class_no FROM result_students WHERE id = ? LIMIT 1", [id]);

    if (!existing) {
      return fail("Student result not found.", 404);
    }

    const body = (await request.json()) as {
      roll_no?: number;
      register_no?: string | null;
      name?: string;
      father_name?: string | null;
      mother_name?: string | null;
      dob?: string | null;
      marks?: Partial<Record<Exam, Record<string, unknown>>>;
    };

    const rollNo = Number(body.roll_no);
    const name = cleanText(body.name);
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

    const config = await getSubjectConfig(Number(existing.class_no));
    if (config.length === 0) {
      return fail(`Class ${existing.class_no} is not configured.`);
    }
    const { marks, errors } = validateManualMarksInput(body.marks, config);
    if (errors.length > 0) {
      return fail(errors[0]);
    }

    const settings = await getResultSettings();
    const calc = calculateStudentResult(marks, config, settings);

    const pool = getPool();
    const con = await pool.getConnection();

    try {
      await con.beginTransaction();

      const [conflict] = await con.execute(
        "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? AND id <> ? LIMIT 1",
        [existing.session, existing.class_no, rollNo, id]
      );
      if ((conflict as { id: number }[]).length > 0) {
        await con.rollback();
        return fail(
          `Roll No. ${rollNo} already belongs to another student in Class ${existing.class_no} (${existing.session}).`,
          409
        );
      }

      await con.execute(
        `UPDATE result_students
         SET roll_no = ?, register_no = ?, name = ?, name_normalized = ?,
             father_name = ?, mother_name = ?, dob = ?,
             monthly_total = ?, half_yearly_total = ?, annual_total = ?,
             grand_total = ?, percentage = ?, result = ?
         WHERE id = ?`,
        [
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
        for (const subject of config) {
          const mark = marks[exam][subject.subject_key] ?? {
            marks: null,
            is_absent: false,
          };
          await con.execute(
            "INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent) VALUES (?, ?, ?, ?, ?)",
            [id, exam, subject.subject_key, mark.marks, mark.is_absent ? 1 : 0]
          );
        }
      }

      await con.commit();
      await logActivity(
        session.id,
        "UPDATE",
        "result_students",
        id,
        `Updated result for ${name} (Roll ${rollNo}, Class ${existing.class_no}, ${existing.session})`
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
