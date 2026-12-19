import { fail } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  DEFAULT_SUBJECT_CONFIG,
  EXAMS,
  buildResultWorkbook,
  buildUniversalResultWorkbook,
  formatMysqlDate,
  type Exam,
  type ExportStudentRow,
  type ParsedMark,
} from "@/lib/results";
import { SESSION_REGEX, ensureResultsSchema, getSubjectConfig } from "@/lib/results-db";

export async function GET(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  await ensureResultsSchema();

  const params = new URL(request.url).searchParams;
  const sessionRaw = (params.get("session") ?? "").trim();
  const resultSession = sessionRaw.toLowerCase() === "all" ? "" : sessionRaw;
  const classRaw = (params.get("class") ?? "").trim().toLowerCase();
  const classNo = classRaw && classRaw !== "all" ? Number(classRaw) : 0;

  if (resultSession && !SESSION_REGEX.test(resultSession)) {
    return fail("Invalid session format.");
  }
  if (classRaw && classRaw !== "all" && (!Number.isInteger(classNo) || classNo <= 0)) {
    return fail("Invalid class.");
  }

  const isSingleClass = Number.isInteger(classNo) && classNo > 0;
  const config = isSingleClass
    ? await getSubjectConfig(classNo)
    : DEFAULT_SUBJECT_CONFIG;
  if (config.length === 0) {
    return fail("No subject configuration found.", 404);
  }

  const where = ["1=1"];
  const args: (string | number)[] = [];
  if (resultSession) {
    where.push("session = ?");
    args.push(resultSession);
  }
  if (Number.isInteger(classNo) && classNo > 0) {
    where.push("class_no = ?");
    args.push(classNo);
  }

  const students = await query<{
    id: number;
    session: string;
    roll_no: number;
    register_no: string | null;
    class_no: number;
    stream: string | null;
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
  }>(
    `SELECT id, session, roll_no, register_no, class_no, stream, name, father_name, mother_name, dob,
            monthly_total, half_yearly_total, annual_total, grand_total, percentage, result
     FROM result_students
     WHERE ${where.join(" AND ")}
     ORDER BY session DESC, class_no ASC, roll_no ASC`,
    args
  );

  const studentIds = students.map((s) => s.id);
  const marksByStudent = new Map<number, Record<Exam, Record<string, ParsedMark>>>();

  if (studentIds.length > 0) {
    const placeholders = studentIds.map(() => "?").join(",");
    const markRows = await query<{
      student_id: number;
      exam_type: Exam;
      subject_key: string;
      marks: number | null;
      is_absent: number;
      practical_marks: number | null;
      is_practical_absent: number;
    }>(
      `SELECT student_id, exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent
       FROM result_marks
       WHERE student_id IN (${placeholders})`,
      studentIds
    );

    for (const row of markRows) {
      let map = marksByStudent.get(row.student_id);
      if (!map) {
        map = { monthly: {}, half_yearly: {}, annual: {} };
        marksByStudent.set(row.student_id, map);
      }
      map[row.exam_type][row.subject_key] = {
        marks: row.is_absent || row.marks === null ? null : Number(row.marks),
        is_absent: Boolean(row.is_absent),
        practical_marks:
          row.is_practical_absent || row.practical_marks === null
            ? null
            : Number(row.practical_marks),
        is_practical_absent: Boolean(row.is_practical_absent),
      };
    }
  }

  const exportRows: ExportStudentRow[] = students.map((s) => {
    const existingMarks = marksByStudent.get(s.id) ?? {
      monthly: {},
      half_yearly: {},
      annual: {},
    };
    for (const exam of EXAMS) {
      if (!existingMarks[exam]) existingMarks[exam] = {};
    }
    return {
      roll_no: Number(s.roll_no),
      register_no: s.register_no,
      class_no: Number(s.class_no),
      session: s.session,
      stream: s.stream,
      name: s.name,
      father_name: s.father_name,
      mother_name: s.mother_name,
      dob: formatMysqlDate(s.dob),
      marks: existingMarks,
      monthly_total: Number(s.monthly_total),
      half_yearly_total: Number(s.half_yearly_total),
      annual_total: Number(s.annual_total),
      grand_total: Number(s.grand_total),
      percentage: Number(s.percentage),
      result: s.result,
    };
  });

  const buffer = isSingleClass
    ? buildResultWorkbook(classNo, config, exportRows)
    : buildUniversalResultWorkbook(
        config,
        exportRows,
        resultSession ? `${resultSession} Results` : "All Results"
      );

  const filename = isSingleClass
    ? `Class_${classNo}_${resultSession || "All"}_Results.xlsx`
    : resultSession
      ? `Results_${resultSession}_All_Classes.xlsx`
      : "Results_All_Sessions.xlsx";

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
