import { ok } from "@/lib/http";
import { query } from "@/lib/db";
import { EXCLUDED_PUBLIC_RESULT_CLASSES } from "@/lib/results";
import { getResultSessions, getSupportedClasses } from "@/lib/results-db";

const excludedPublicClasses = new Set<number>(EXCLUDED_PUBLIC_RESULT_CLASSES);

export async function GET() {
  const [rows, classes, activeSessions] = await Promise.all([
    query<{ session: string; class_no: number }>(
      "SELECT session, class_no FROM result_batches WHERE is_published = 1 ORDER BY session DESC, class_no ASC"
    ),
    getSupportedClasses(),
    getResultSessions(),
  ]);

  const batches = rows
    .map((r) => ({
      session: r.session,
      class_no: Number(r.class_no),
    }))
    .filter((r) => !excludedPublicClasses.has(r.class_no));

  const publishedSessions = [...new Set(batches.map((r) => r.session))];
  const allSessions = [...new Set([...activeSessions, ...publishedSessions])].sort((a, b) =>
    b.localeCompare(a)
  );
  const availableClasses = classes.filter((c) => !excludedPublicClasses.has(c));

  return ok({
    sessions: allSessions,
    allSessions,
    publishedSessions,
    classes: availableClasses,
    allClasses: availableClasses,
    batches,
  });
}
