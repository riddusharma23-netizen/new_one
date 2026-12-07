import { fail } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  EXAMS,
  buildResultWorkbook,
  formatMysqlDate,
  type Exam,
  type ExportStudentRow,
  type ParsedMark,
} from "@/lib/results";
import { SESSION_REGEX, getSubjectConfig } from "@/lib/results-db";

export async function GET(request: Request) {
  const { session, error } = await requireAdmin();
  if (!session) return fail(error ?? "Authentication required", 401);

  const params = new URL(request.url).searchParams;
  const resultSession = (params.get("session") ?? "").trim();
  const classNo = Number(params.get("class"));

  if (!SESSION_REGEX.test(resultSession) || !Number.isInteger(classNo) || classNo <= 0) {
    return fail("Valid session and class are required.");
  }

  const config = await getSubjectConfig(classNo);
  if (config.length === 0) {
    return fail("No subject configuration found for this class.", 404);
  }

  const students = await query<{
    id: number;
    roll_no: number;
    register_no: string | null;
    class_no: number;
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
    `SELECT id, roll_no, register_no, class_no, name, father_name, mother_name, dob,
            monthly_total, half_yearly_total, annual_total, grand_total, percentage, result
     FROM result_students
     WHERE session = ? AND class_no = ?
     ORDER BY roll_no ASC`,
    [resultSession, classNo]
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
    }>(
      `SELECT student_id, exam_type, subject_key, marks, is_absent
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

  const buffer = buildResultWorkbook(classNo, config, exportRows);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Class_${classNo}_${resultSession}_Results.xlsx"`,
    },
  });
}
