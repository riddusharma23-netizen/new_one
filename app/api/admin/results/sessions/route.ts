import { fail, ok } from "@/lib/http";
import { logActivity, requireAdmin } from "@/lib/auth";
import { execute, queryOne } from "@/lib/db";
import { normalizeSessionValue } from "@/lib/results";
import { SESSION_REGEX, getResultSessions } from "@/lib/results-db";

export async function GET() {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const sessions = await getResultSessions();
  return ok({ sessions });
}

export async function POST(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  try {
    const body = (await request.json()) as { name?: string };
    const name = normalizeSessionValue(body.name) ?? "";

    if (!SESSION_REGEX.test(name)) {
      return fail("Session must match YYYY-YY format (e.g. 2026-27).");
    }

    await execute(
      "INSERT INTO result_sessions (name, active) VALUES (?, 1) ON DUPLICATE KEY UPDATE active = 1",
      [name]
    );
    const created = await queryOne<{ id: number }>(
      "SELECT id FROM result_sessions WHERE name = ? LIMIT 1",
      [name]
    );
    await logActivity(
      session.id,
      "CREATE",
      "result_sessions",
      created?.id ?? null,
      `Added result session ${name}`
    );

    const sessions = await getResultSessions();
    return ok({ sessions, name }, `Session ${name} ready`, 201);
  } catch (err) {
    console.error("Add session error:", err);
    return fail("Unable to add session.", 500);
  }
}
