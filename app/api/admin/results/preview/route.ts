import { fail, ok } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  getDefaultSubjectConfigForClass,
  normalizeSessionValue,
  parseUniversalResultWorkbook,
} from "@/lib/results";
import { getAllSubjectConfigsMap, getResultSettings } from "@/lib/results-db";

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    const form = await request.formData();
    const file = form.get("file");
    const rawSession = String(form.get("session") ?? "").trim();
    const defaultSession = rawSession ? normalizeSessionValue(rawSession) : "";

    if (
      !(file instanceof File) ||
      !file.name.toLowerCase().endsWith(".xlsx") ||
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      return fail("Upload a valid .xlsx file up to 5 MB.");
    }

    if (rawSession && !defaultSession) {
      return fail("Enter Academic Session in YYYY-YY format (e.g. 2025-26).");
    }

    const [workbookBuffer, settings, configsByClass] = await Promise.all([
      file.arrayBuffer(),
      getResultSettings(),
      getAllSubjectConfigsMap(),
    ]);

    const parsed = parseUniversalResultWorkbook(workbookBuffer, {
      defaultSession: defaultSession ?? "",
      getConfigForClass: (classNo) =>
        configsByClass[classNo] ?? getDefaultSubjectConfigForClass(classNo),
      passPercentage: settings.passPercentage,
      minSubjectPercentage: settings.minSubjectPercentage,
    });

    if (parsed.rows.length === 0) {
      return fail("No student rows were found in the uploaded Excel sheet.");
    }

    if (!defaultSession && !parsed.hasSessionColumn) {
      return fail("Select or enter a Default Academic Session (e.g. 2025-26) before uploading.");
    }

    const batchRows = await query<{
      id: number;
      session: string;
      class_no: number;
      is_published: number;
      imported_rows: number;
    }>("SELECT id, session, class_no, is_published, imported_rows FROM result_batches");

    const batchMap = new Map(
      batchRows.map((b) => [`${b.session}::${Number(b.class_no)}`, b])
    );

    const breakdownMap = new Map<
      string,
      {
        session: string;
        class_no: number;
        total: number;
        valid: number;
        warnings: number;
        errors: number;
        existingBatch: {
          id: number;
          is_published: boolean;
          imported_rows: number;
        } | null;
      }
    >();

    for (const row of parsed.rows) {
      const key = `${row.session || "?"}::${row.class_no}`;
      let entry = breakdownMap.get(key);
      if (!entry) {
        const existing =
          row.session && row.class_no > 0
            ? batchMap.get(`${row.session}::${row.class_no}`)
            : undefined;
        entry = {
          session: row.session || defaultSession || "",
          class_no: row.class_no,
          total: 0,
          valid: 0,
          warnings: 0,
          errors: 0,
          existingBatch: existing
            ? {
                id: existing.id,
                is_published: Boolean(existing.is_published),
                imported_rows: Number(existing.imported_rows),
              }
            : null,
        };
        breakdownMap.set(key, entry);
      }
      entry.total += 1;
      if (row.errors.length > 0) entry.errors += 1;
      else {
        entry.valid += 1;
        if (row.warnings.length > 0) entry.warnings += 1;
      }
    }

    const classBreakdown = [...breakdownMap.values()].sort(
      (a, b) => b.session.localeCompare(a.session) || a.class_no - b.class_no
    );

    return ok({
      rows: parsed.rows,
      summary: {
        total: parsed.rows.length,
        valid: parsed.rows.filter((r) => r.errors.length === 0).length,
        warnings: parsed.rows.filter((r) => r.errors.length === 0 && r.warnings.length > 0).length,
        errors: parsed.rows.filter((r) => r.errors.length > 0).length,
      },
      classes: classBreakdown,
      detectedClasses: parsed.detectedClasses,
      detectedSessions: parsed.detectedSessions,
      hasSessionColumn: parsed.hasSessionColumn,
      detectedTitleSession: parsed.detectedTitleSession,
      filename: file.name,
    });
  } catch (err) {
    console.error("Result preview error:", err);
    return fail("Unable to parse the Excel file. Ensure it matches the universal proforma.", 400);
  }
}
