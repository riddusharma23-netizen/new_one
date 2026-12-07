import { ok } from "@/lib/http";
import { query } from "@/lib/db";

export async function GET() {
  const rows = await query<{ session: string; class_no: number }>(
    "SELECT session, class_no FROM result_batches WHERE is_published = 1 ORDER BY session DESC, class_no ASC"
  );

  const batches = rows.map((r) => ({
    session: r.session,
    class_no: Number(r.class_no),
  }));

  return ok({
    sessions: [...new Set(batches.map((r) => r.session))],
    classes: [...new Set(batches.map((r) => r.class_no))].sort((a, b) => a - b),
    batches,
  });
}
