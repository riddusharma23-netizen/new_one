import { fail, ok } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { detectResultWorkbookClass, parseResultWorkbook } from "@/lib/results";
import {
  SESSION_REGEX,
  getResultSettings,
  getSubjectConfig,
} from "@/lib/results-db";

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    const form = await request.formData();
    const file = form.get("file");
    const classNo = Number(form.get("class"));
    const resultSession = String(form.get("session") ?? "").trim();

    if (
      !(file instanceof File) ||
      !file.name.toLowerCase().endsWith(".xlsx") ||
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    ) {
      return fail("Upload a valid .xlsx file up to 5 MB.");
    }

    if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0) {
      return fail("Valid session and class are required.");
    }

    const workbookBuffer = await file.arrayBuffer();
    const detectedClass = detectResultWorkbookClass(workbookBuffer);

    const config = await getSubjectConfig(classNo);
    if (config.length === 0) {
      return fail(`Class ${classNo} is not configured in result_subject_config.`);
    }

    const settings = await getResultSettings();
    const rows = parseResultWorkbook(
      workbookBuffer,
      classNo,
      config,
      settings.passPercentage,
      settings.minSubjectPercentage
    );

    if (rows.length === 0) {
      return fail("No student rows were found in the uploaded Excel sheet.");
    }

    const existingBatch = await queryOne<{
      id: number;
      is_published: number;
      imported_rows: number;
    }>("SELECT id, is_published, imported_rows FROM result_batches WHERE session = ? AND class_no = ?", [
      resultSession,
      classNo,
    ]);

    return ok({
      rows,
      summary: {
        total: rows.length,
        valid: rows.filter((r) => r.errors.length === 0).length,
        warnings: rows.filter((r) => r.errors.length === 0 && r.warnings.length > 0).length,
        errors: rows.filter((r) => r.errors.length > 0).length,
      },
      detectedClass: detectedClass && detectedClass !== classNo ? detectedClass : null,
      effectiveClass: classNo,
      filename: file.name,
      existingBatch: existingBatch
        ? {
            id: existingBatch.id,
            is_published: Boolean(existingBatch.is_published),
            imported_rows: Number(existingBatch.imported_rows),
          }
        : null,
    });
  } catch (err) {
    console.error("Result preview error:", err);
    return fail("Unable to parse the Excel file. Ensure it matches the template layout.", 400);
  }
}
