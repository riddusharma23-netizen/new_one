import { fail } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { createResultTemplate } from "@/lib/results";
import { getSubjectConfig } from "@/lib/results-db";

export async function GET(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const classNo = Number(new URL(request.url).searchParams.get("class"));
  if (!Number.isInteger(classNo) || classNo <= 0) {
    return fail("Choose a supported class.");
  }

  const config = await getSubjectConfig(classNo);
  if (config.length === 0) {
    return fail("No subject configuration found for this class.", 404);
  }

  const buffer = createResultTemplate(classNo, config);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Class_${classNo}_Results_Template.xlsx"`,
    },
  });
}
