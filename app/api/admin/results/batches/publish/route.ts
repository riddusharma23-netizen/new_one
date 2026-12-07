import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { execute, queryOne } from "@/lib/db";
import { SESSION_REGEX } from "@/lib/results-db";
import { revalidatePublic } from "@/lib/revalidate";

export async function PATCH(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    const body = (await request.json()) as {
      session?: string;
      class?: number;
      is_published?: boolean;
    };

    const resultSession = String(body.session ?? "").trim();
    const classNo = Number(body.class);
    const isPublished = Boolean(body.is_published);

    if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0) {
      return fail("Valid session and class are required.");
    }

    const batch = await queryOne<{ id: number }>(
      "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
      [resultSession, classNo]
    );
    if (!batch) {
      return fail("Result batch not found", 404);
    }

    await execute("UPDATE result_batches SET is_published = ? WHERE id = ?", [
      isPublished ? 1 : 0,
      batch.id,
    ]);

    await logActivity(
      session.id,
      isPublished ? "PUBLISH" : "UNPUBLISH",
      "result_batches",
      batch.id,
      `${isPublished ? "Published" : "Unpublished"} Class ${classNo} (${resultSession}) results`
    );
    revalidatePublic();

    return ok(
      { is_published: isPublished },
      isPublished ? "Results published" : "Results unpublished"
    );
  } catch (err) {
    console.error("Publish batch error:", err);
    return fail("Unable to update publication status.", 500);
  }
}
