import { fail, ok, parsePositiveInt } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { getPool, query, queryOne } from "@/lib/db";
import {
  DEFAULT_SUBJECT_CONFIG,
  EXAMS,
  calculateStudentResult,
  cleanText,
  formatMysqlDate,
  getEffectiveConfigForStudent,
  inferClass11Stream,
  normalizeName,
  normalizeSessionValue,
  type ParsedStudent,
  type SubjectConfig,
  type UniversalParsedStudent,
} from "@/lib/results";
import {
  SESSION_REGEX,
  ensureClassConfigExists,
  ensureResultsSchema,
  ensureSessionExists,
  getAllSubjectConfigsMap,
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

  await ensureResultsSchema();

  const params = new URL(request.url).searchParams;
  const classRaw = (params.get("class") ?? "").trim().toLowerCase();
  const classNo = classRaw && classRaw !== "all" ? Number(classRaw) : 0;
  const sessionRaw = (params.get("session") ?? "").trim();
  const resultSession = sessionRaw.toLowerCase() === "all" ? "" : sessionRaw;
  const resultFilter = (params.get("result") ?? "").trim().toUpperCase();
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
  if (resultFilter === "PASS" || resultFilter === "FAIL") {
    where.push("rs.result = ?");
    args.push(resultFilter);
  }
  if (q) {
    const qNorm = `%${normalizeName(q)}%`;
    const qLike = `%${q}%`;
    where.push(
      "(rs.name_normalized LIKE ? OR CAST(rs.roll_no AS CHAR) LIKE ? OR LOWER(COALESCE(rs.register_no, '')) LIKE ? OR LOWER(COALESCE(rs.father_name, '')) LIKE ?)"
    );
    args.push(qNorm, qLike, qNorm, qNorm);
  }

  const condition = where.join(" AND ");
  const stats = await queryOne<{
    total: number;
    pass_count: number | null;
    avg_percentage: number | null;
  }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN rs.result = 'PASS' THEN 1 ELSE 0 END) AS pass_count,
            AVG(rs.percentage) AS avg_percentage
     FROM result_students rs
     WHERE ${condition}`,
    args
  );

  const rows = await query<{
    id: number;
    batch_id: number;
    session: string;
    class_no: number;
    stream: string | null;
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

  const batchSql = resultSession
    ? "SELECT * FROM result_batches WHERE session = ? ORDER BY session DESC, class_no ASC"
    : "SELECT * FROM result_batches ORDER BY session DESC, class_no ASC";
  const batchArgs = resultSession ? [resultSession] : [];

  const [sessions, classes, settings, batchRows, config, configsByClass] = await Promise.all([
    getResultSessions(),
    getSupportedClasses(),
    getResultSettings(),
    query<{
      id: number;
      session: string;
      class_no: number;
      is_published: number;
      original_filename: string | null;
      total_rows: number;
      imported_rows: number;
      skipped_rows: number;
      updated_at: Date | string;
    }>(batchSql, batchArgs),
    Number.isInteger(classNo) && classNo > 0
      ? getSubjectConfig(classNo)
      : Promise.resolve(DEFAULT_SUBJECT_CONFIG),
    getAllSubjectConfigsMap(),
  ]);

  const batches = batchRows.map((b) => ({
    id: b.id,
    session: b.session,
    class_no: Number(b.class_no),
    is_published: Boolean(b.is_published),
    original_filename: b.original_filename,
    total_rows: Number(b.total_rows),
    imported_rows: Number(b.imported_rows),
    skipped_rows: Number(b.skipped_rows),
    updated_at: b.updated_at,
  }));

  const batch =
    resultSession && Number.isInteger(classNo) && classNo > 0
      ? batches.find((b) => b.session === resultSession && b.class_no === classNo) ?? null
      : null;

  const totalCount = Number(stats?.total ?? 0);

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
    total: totalCount,
    summary: {
      totalStudents: totalCount,
      passCount: Number(stats?.pass_count ?? 0),
      avgPercentage: stats?.avg_percentage !== null && stats?.avg_percentage !== undefined ? Number(stats.avg_percentage) : 0,
    },
    page,
    limit,
    sessions,
    classes,
    settings,
    config,
    configsByClass,
    batches,
    batch,
  });
}

type IncomingRow = Partial<UniversalParsedStudent> & Partial<ParsedStudent>;

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    await ensureResultsSchema();
    const body = (await request.json()) as {
      session?: string;
      class?: number;
      mode?: "insert_only" | "upsert" | "replace";
      filename?: string;
      rows?: IncomingRow[];
    };

    const fallbackSession = normalizeSessionValue(body.session) ?? "";
    const fallbackClass = Number(body.class);
    const mode =
      body.mode === "replace" || body.mode === "insert_only"
        ? body.mode
        : "upsert";

    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      return fail("There are no rows to import.");
    }

    const settings = await getResultSettings();
    const configCache = new Map<number, SubjectConfig[]>();

    async function loadConfig(classNo: number) {
      const cached = configCache.get(classNo);
      if (cached) return cached;
      const loaded = await getSubjectConfig(classNo);
      configCache.set(classNo, loaded);
      return loaded;
    }

    const grouped = new Map<
      string,
      {
        session: string;
        classNo: number;
        config: SubjectConfig[];
        totalRows: number;
        skippedInvalid: number;
        rows: UniversalParsedStudent[];
      }
    >();
    const seenRollKeys = new Set<string>();
    let totalSkippedInvalid = 0;

    for (const raw of body.rows) {
      const rowSession =
        normalizeSessionValue(raw?.session) ??
        (SESSION_REGEX.test(fallbackSession) ? fallbackSession : "");
      const rowClassNo = Number(raw?.class_no ?? fallbackClass);
      const bucketKey = `${rowSession || "?"}::${Number.isInteger(rowClassNo) ? rowClassNo : 0}`;

      if (!raw || (Array.isArray(raw.errors) && raw.errors.length > 0)) {
        totalSkippedInvalid++;
        const existingBucket = grouped.get(bucketKey);
        if (existingBucket) {
          existingBucket.totalRows += 1;
          existingBucket.skippedInvalid += 1;
        }
        continue;
      }

      if (!SESSION_REGEX.test(rowSession) || !Number.isInteger(rowClassNo) || rowClassNo <= 0 || rowClassNo > 12) {
        totalSkippedInvalid++;
        continue;
      }

      const config = await loadConfig(rowClassNo);
      if (config.length === 0) {
        totalSkippedInvalid++;
        continue;
      }

      const roll = Number(raw.roll_no);
      const name = cleanText(raw.name);
      const rollScopeKey = `${rowSession}::${rowClassNo}::${roll}`;
      if (!Number.isInteger(roll) || roll <= 0 || !name || seenRollKeys.has(rollScopeKey)) {
        totalSkippedInvalid++;
        continue;
      }

      const resolvedStream =
        rowClassNo === 11 ? inferClass11Stream(raw.marks, raw.stream) : null;
      const effectiveConfig =
        rowClassNo === 11
          ? getEffectiveConfigForStudent(11, config, resolvedStream, raw.marks)
          : config;

      const { marks, errors } = validateManualMarksInput(
        raw.marks,
        effectiveConfig,
        rowClassNo
      );
      if (errors.length > 0) {
        totalSkippedInvalid++;
        continue;
      }

      seenRollKeys.add(rollScopeKey);
      const calc = calculateStudentResult(marks, effectiveConfig, settings);

      let bucket = grouped.get(bucketKey);
      if (!bucket) {
        bucket = {
          session: rowSession,
          classNo: rowClassNo,
          config,
          totalRows: 0,
          skippedInvalid: 0,
          rows: [],
        };
        grouped.set(bucketKey, bucket);
      }

      bucket.totalRows += 1;
      bucket.rows.push({
        row: Number(raw.row) || 0,
        session: rowSession,
        class_no: rowClassNo,
        stream: resolvedStream,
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

    const totalValid = [...grouped.values()].reduce((acc, g) => acc + g.rows.length, 0);
    if (totalValid === 0) {
      return fail("There are no valid rows to import.");
    }

    const pool = getPool();
    const con = await pool.getConnection();
    try {
      await con.beginTransaction();

      let totalInserted = 0;
      let totalUpdated = 0;
      let totalSkippedExisting = 0;
      const affectedBatches: Array<{
        session: string;
        class_no: number;
        imported: number;
        updated: number;
      }> = [];

      const sortedGroups = [...grouped.values()].sort(
        (a, b) => b.session.localeCompare(a.session) || a.classNo - b.classNo
      );

      for (const group of sortedGroups) {
        await ensureSessionExists(con, group.session);
        await ensureClassConfigExists(con, group.classNo);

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
            group.session,
            group.classNo,
            cleanText(body.filename) || null,
            group.totalRows,
            group.rows.length,
            group.skippedInvalid,
            session.id,
          ]
        );

        const [batchRows] = await con.execute(
          "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
          [group.session, group.classNo]
        );
        const batchId = (batchRows as { id: number }[])[0].id;

        if (mode === "replace") {
          await con.execute("DELETE FROM result_students WHERE batch_id = ?", [batchId]);
        }

        let groupInserted = 0;
        let groupUpdated = 0;
        let groupSkippedExisting = 0;

        for (const row of group.rows) {
          const [found] = await con.execute(
            "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? LIMIT 1",
            [group.session, group.classNo, row.roll_no]
          );
          const existing = (found as { id: number }[])[0];
          if (mode === "insert_only" && existing) {
            groupSkippedExisting++;
            continue;
          }
          if (existing) groupUpdated++;
          else groupInserted++;

          const [studentWrite] = await con.execute(
            `INSERT INTO result_students (
               batch_id, session, class_no, stream, roll_no, register_no, name, name_normalized,
               father_name, mother_name, dob, monthly_total, half_yearly_total, annual_total,
               grand_total, percentage, result
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ${mode === "insert_only" ? "" : `ON DUPLICATE KEY UPDATE
               batch_id = VALUES(batch_id),
               stream = VALUES(stream),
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
              group.session,
              group.classNo,
              row.stream ?? null,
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

          let studentId = (studentWrite as { insertId: number }).insertId;
          if (mode !== "insert_only") {
            const [idRows] = await con.execute(
              "SELECT id FROM result_students WHERE session = ? AND class_no = ? AND roll_no = ? LIMIT 1",
              [group.session, group.classNo, row.roll_no]
            );
            studentId = (idRows as { id: number }[])[0].id;
            await con.execute("DELETE FROM result_marks WHERE student_id = ?", [studentId]);
          }

          const effectiveRowConfig =
            group.classNo === 11
              ? getEffectiveConfigForStudent(11, group.config, row.stream, row.marks)
              : group.config;

          const markValues: (string | number | null)[] = [];
          const markPlaceholders: string[] = [];
          for (const exam of EXAMS) {
            if (group.classNo === 11 && exam === "monthly") continue;
            for (const subject of effectiveRowConfig) {
              const mark = row.marks[exam]?.[subject.subject_key] ?? {
                marks: null,
                is_absent: false,
                practical_marks: null,
                is_practical_absent: false,
              };
              markPlaceholders.push("(?, ?, ?, ?, ?, ?, ?)");
              markValues.push(
                studentId,
                exam,
                subject.subject_key,
                mark.marks,
                mark.is_absent ? 1 : 0,
                mark.practical_marks ?? null,
                mark.is_practical_absent ? 1 : 0
              );
            }
          }
          if (markPlaceholders.length > 0) {
            await con.execute(
              `INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent) VALUES ${markPlaceholders.join(",")}`,
              markValues
            );
          }
        }

        const [batchCountRows] = await con.execute(
          "SELECT COUNT(*) AS count FROM result_students WHERE batch_id = ?",
          [batchId]
        );
        const importedRows = Number((batchCountRows as { count: number }[])[0]?.count ?? 0);
        await con.execute(
          "UPDATE result_batches SET imported_rows = ?, skipped_rows = ? WHERE id = ?",
          [importedRows, group.skippedInvalid + groupSkippedExisting, batchId]
        );

        totalInserted += groupInserted;
        totalUpdated += groupUpdated;
        totalSkippedExisting += groupSkippedExisting;
        affectedBatches.push({
          session: group.session,
          class_no: group.classNo,
          imported: groupInserted,
          updated: groupUpdated,
        });
      }

      await con.commit();
      await logActivity(
        session.id,
        "IMPORT",
        "result_batches",
        null,
        `Imported ${totalValid} result rows across ${affectedBatches.map((b) => `Class ${b.class_no} (${b.session})`).join(", ")}`
      );
      revalidatePublic();

      return ok(
        {
          imported: totalInserted,
          updated: totalUpdated,
          skipped: totalSkippedInvalid + totalSkippedExisting,
          skippedExisting: totalSkippedExisting,
          affectedBatches,
        },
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
