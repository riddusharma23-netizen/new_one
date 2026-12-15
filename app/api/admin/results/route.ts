import { fail, ok, parsePositiveInt } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { getPool, query, queryOne } from "@/lib/db";
import {
  EXAMS,
  calculateStudentResult,
  cleanText,
  formatMysqlDate,
  normalizeName,
  type ParsedStudent,
} from "@/lib/results";
import {
  SESSION_REGEX,
  ensureSessionExists,
  getResultSessions,
  getResultSettings,
  getSubjectConfig,
  getSupportedClasses,
  validateManualMarksInput,
} from "@/lib/results-db";
import { revalidatePublic } from "@/lib/revalidate";

export async function GET(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const params = new URL(request.url).searchParams;
  const classRaw = params.get("class");
  const classNo = classRaw ? Number(classRaw) : 0;
  const resultSession = (params.get("session") ?? "").trim();
  const q = (params.get("q") ?? "").trim();
  const page = parsePositiveInt(params.get("page"), 1);
  const limit = 25;
  const safeLimit = Math.max(1, Math.trunc(limit));
  const safeOffset = Math.max(0, (Math.trunc(page) - 1) * safeLimit);

  const where = ["1=1"];
  const args: (string | number)[] = [];

  if (resultSession) {
    where.push("rs.session = ?");
    args.push(resultSession);
  }
  if (Number.isInteger(classNo) && classNo > 0) {
    where.push("rs.class_no = ?");
    args.push(classNo);
  }
  if (q) {
    where.push("(rs.name_normalized LIKE ? OR CAST(rs.roll_no AS CHAR) LIKE ?)");
    args.push(`%${normalizeName(q)}%`, `%${q}%`);
  }

  const condition = where.join(" AND ");
  const count = await queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM result_students rs WHERE ${condition}`,
    args
  );

  const rows = await query<{
    id: number;
    batch_id: number;
    session: string;
    class_no: number;
    roll_no: number;
    register_no: string | null;
    name: string;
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
  }>(
    `SELECT rs.*, rb.is_published
     FROM result_students rs
     JOIN result_batches rb ON rb.id = rs.batch_id
     WHERE ${condition}
     ORDER BY rs.session DESC, rs.class_no ASC, rs.roll_no ASC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    args
  );

  const [sessions, classes, settings, batch, config] = await Promise.all([
    getResultSessions(),
    getSupportedClasses(),
    getResultSettings(),
    resultSession && Number.isInteger(classNo) && classNo > 0
      ? queryOne<{
          id: number;
          session: string;
          class_no: number;
          is_published: number;
          original_filename: string | null;
          total_rows: number;
          imported_rows: number;
          skipped_rows: number;
          updated_at: Date | string;
        }>("SELECT * FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1", [
          resultSession,
          classNo,
        ])
      : Promise.resolve(null),
    Number.isInteger(classNo) && classNo > 0 ? getSubjectConfig(classNo) : Promise.resolve([]),
  ]);

  return ok({
    items: rows.map((r) => ({
      ...r,
      class_no: Number(r.class_no),
      roll_no: Number(r.roll_no),
      dob: formatMysqlDate(r.dob),
      monthly_total: Number(r.monthly_total),
      half_yearly_total: Number(r.half_yearly_total),
      annual_total: Number(r.annual_total),
      grand_total: Number(r.grand_total),
      percentage: Number(r.percentage),
      is_published: Boolean(r.is_published),
    })),
    total: Number(count?.total ?? 0),
    page,
    limit,
    sessions,
    classes,
    settings,
    config,
    batch: batch
      ? {
          id: batch.id,
          session: batch.session,
          class_no: Number(batch.class_no),
          is_published: Boolean(batch.is_published),
          original_filename: batch.original_filename,
          total_rows: Number(batch.total_rows),
          imported_rows: Number(batch.imported_rows),
          skipped_rows: Number(batch.skipped_rows),
          updated_at: batch.updated_at,
        }
      : null,
  });
}

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    const body = (await request.json()) as {
      session?: string;
      class?: number;
      mode?: "insert_only" | "upsert" | "replace";
      filename?: string;
      rows?: ParsedStudent[];
    };

    const resultSession = cleanText(body.session);
    const classNo = Number(body.class);
    const mode =
      body.mode === "replace" || body.mode === "upsert"
        ? body.mode
        : "insert_only";

    if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0 || !Array.isArray(body.rows)) {
      return fail("Invalid import request.");
    }

    const config = await getSubjectConfig(classNo);
    if (config.length === 0) {
      return fail(`Class ${classNo} is not configured.`);
    }
    const settings = await getResultSettings();

    const validRows: ParsedStudent[] = [];
    const seenRolls = new Set<number>();
    let skipped = 0;

    for (const raw of body.rows) {
      if (!raw || (Array.isArray(raw.errors) && raw.errors.length > 0)) {
        skipped++;
        continue;
      }

      const roll = Number(raw.roll_no);
      const name = cleanText(raw.name);
      if (!Number.isInteger(roll) || roll <= 0 || !name || seenRolls.has(roll)) {
        skipped++;
        continue;
      }

      const { marks, errors } = validateManualMarksInput(raw.marks, config);
      if (errors.length > 0) {
        skipped++;
        continue;
      }

      seenRolls.add(roll);
      const calc = calculateStudentResult(marks, config, settings);
      validRows.push({
        row: Number(raw.row) || 0,
        roll_no: roll,
        register_no: cleanText(raw.register_no) || null,
        name,
        name_normalized: normalizeName(name),
        father_name: cleanText(raw.father_name) || null,
        mother_name: cleanText(raw.mother_name) || null,
        dob: formatMysqlDate(raw.dob),
        marks,
        monthly_total: calc.monthly_total,
        half_yearly_total: calc.half_yearly_total,
        annual_total: calc.annual_total,
        grand_total: calc.grand_total,
        percentage: calc.percentage,
        result: calc.result,
        warnings: [],
        errors: [],
      });
    }

    if (validRows.length === 0) {
      return fail("There are no valid rows to import.");
    }

    const pool = getPool();
    const con = await pool.getConnection();
    try {
      await con.beginTransaction();
      await ensureSessionExists(con, resultSession);

      await con.execute(
        `INSERT INTO result_batches (session, class_no, original_filename, total_rows, imported_rows, skipped_rows, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           original_filename = VALUES(original_filename),
           total_rows = VALUES(total_rows),
           imported_rows = VALUES(imported_rows),
           skipped_rows = VALUES(skipped_rows),
           uploaded_by = VALUES(uploaded_by)`,
        [
          resultSession,
          classNo,
          cleanText(body.filename) || null,
          body.rows.length,
          validRows.length,
          skipped,
          session.id,
        ]
      );

      const [batchRows] = await con.execute(
        "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
        [resultSession, classNo]
      );
      const batchId = (batchRows as { id: number }[])[0].id;

      if (mode === "replace") {
        await con.execute("DELETE FROM result_students WHERE batch_id = ?", [batchId]);
      }

      let inserted = 0;
      let updated = 0;
      let skippedExisting = 0;

      for (const row of validRows) {
        const [found] = await con.execute(
          "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? LIMIT 1",
          [resultSession, classNo, row.roll_no]
        );
        const existing = (found as { id: number }[])[0];
        if (mode === "insert_only" && existing) {
          skippedExisting++;
          continue;
        }
        if (existing) updated++;

        const [studentWrite] = await con.execute(
          `INSERT INTO result_students (
             batch_id, session, class_no, roll_no, register_no, name, name_normalized,
             father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
             grand_total, percentage, result
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ${mode === "insert_only" ? "" : `ON DUPLICATE KEY UPDATE
             batch_id = VALUES(batch_id),
             register_no = VALUES(register_no),
             name = VALUES(name),
             name_normalized = VALUES(name_normalized),
             father_name = VALUES(father_name),
             mother_name = VALUES(mother_name),
             dob = VALUES(dob),
             monthly_total = VALUES(monthly_total),
             half_yearly_total = VALUES(half_yearly_total),
             annual_total = VALUES(annual_total),
             grand_total = VALUES(grand_total),
             percentage = VALUES(percentage),
             result = VALUES(result)`}`,
          [
            batchId,
            resultSession,
            classNo,
            row.roll_no,
            row.register_no,
            row.name,
            row.name_normalized,
            row.father_name,
            row.mother_name,
            row.dob,
            row.monthly_total,
            row.half_yearly_total,
            row.annual_total,
            row.grand_total,
            row.percentage,
            row.result,
          ]
        );

        const writeResult = studentWrite as { insertId: number };
        if (!existing) inserted++;

        let studentId = writeResult.insertId;
        if (mode !== "insert_only") {
          const [idRows] = await con.execute(
            "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? LIMIT 1",
            [resultSession, classNo, row.roll_no]
          );
          studentId = (idRows as { id: number }[])[0].id;
        }

        if (mode !== "insert_only") {
          await con.execute("DELETE FROM result_marks WHERE student_id = ?", [studentId]);
        }
        for (const exam of EXAMS) {
          for (const subject of config) {
            const mark = row.marks[exam][subject.subject_key] ?? {
              marks: null,
              is_absent: false,
            };
            await con.execute(
              "INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent) VALUES (?, ?, ?, ?, ?)",
              [studentId, exam, subject.subject_key, mark.marks, mark.is_absent ? 1 : 0]
            );
          }
        }
      }

      const [batchCountRows] = await con.execute(
        "SELECT COUNT(*) AS count FROM result_students WHERE batch_id = ?",
        [batchId]
      );
      const importedRows = Number((batchCountRows as { count: number }[])[0]?.count ?? 0);
      await con.execute(
        "UPDATE result_batches SET imported_rows = ?, skipped_rows = ? WHERE id = ?",
        [importedRows, skipped + skippedExisting, batchId]
      );

      await con.commit();
      await logActivity(
        session.id,
        "IMPORT",
        "result_batches",
        batchId,
        `Imported ${validRows.length} result rows for Class ${classNo} (${resultSession})`
      );
      revalidatePublic();

      return ok(
        { imported: inserted, updated, skipped: skipped + skippedExisting, skippedExisting },
        "Results imported successfully"
      );
    } catch (err) {
      await con.rollback();
      throw err;
    } finally {
      con.release();
    }
  } catch (err) {
    console.error("Result import error:", err);
    return fail("Unable to import results.", 500);
  }
}
