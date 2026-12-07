import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { execute, queryOne } from "@/lib/db";
import { SESSION_REGEX } from "@/lib/results-db";
import { revalidatePublic } from "@/lib/revalidate";

export async function DELETE(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const params = new URL(request.url).searchParams;
  let resultSession = (params.get("session") ?? "").trim();
  let classNo = Number(params.get("class"));

  if (!resultSession || !classNo) {
    try {
      const body = (await request.json()) as { session?: string; class?: number };
      resultSession = (body.session ?? "").trim();
      classNo = Number(body.class);
    } catch {
      // ignore empty body
    }
  }

  if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0) {
    return fail("Valid session and class are required.");
  }

  const batch = await queryOne<{ id: number }>(
    "SELECT id FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
    [resultSession, classNo]
  );
  if (!batch) {
    return fail("Result batch not found.", 404);
  }

  await execute("DELETE FROM result_batches WHERE id = ?", [batch.id]);
  await logActivity(
    session.id,
    "DELETE",
    "result_batches",
    batch.id,
    `Deleted results batch for Class ${classNo} (${resultSession})`
  );
  revalidatePublic();

  return ok(null, "Result batch deleted");
}
