import { ok } from "@/lib/http";
import { query } from "@/lib/db";
import { getSupportedClasses } from "@/lib/results-db";

export async function GET() {
  const [rows, classes] = await Promise.all([
    query<{ session: string; class_no: number }>(
      "SELECT session, class_no FROM result_batches WHERE is_published = 1 ORDER BY session DESC, class_no ASC"
    ),
    getSupportedClasses(),
  ]);

  const batches = rows.map((r) => ({
    session: r.session,
    class_no: Number(r.class_no),
  }));
  const publishedClasses = [...new Set(batches.map((r) => r.class_no))].sort((a, b) => a - b);

  return ok({
    sessions: [...new Set(batches.map((r) => r.session))],
    classes: publishedClasses.length > 0 ? publishedClasses : classes,
    allClasses: classes,
    batches,
  });
}
