import { fail, ok } from "@/lib/http";
import { query } from "@/lib/db";
import type { ExamType, ResultData, ResultSubject } from "@/app/student-corner/result/types";

interface ResultRow {
  student_name: string;
  father_name: string | null;
  mother_name: string | null;
  registration_no: string | null;
  date_of_birth: Date | string | null;
  class_label: string | null;
  roll_no: string;
  session: string;
  exam_type: ExamType;
  result_max_marks: number | null;
  result_obtain_marks: number | null;
  percentage: number | string | null;
  result_status: "PASS" | "FAIL";
  subject: string;
  subject_max_marks: number;
  subject_obtain_marks: number | null;
}

const SUBJECT_EXAM_KEYS: Record<ExamType, "monthly" | "halfYearly" | "annual"> = {
  MONTHLY: "monthly",
  HALF_YEARLY: "halfYearly",
  ANNUAL: "annual",
};
const EXAM_TYPES: ExamType[] = ["MONTHLY", "HALF_YEARLY", "ANNUAL"];

function numberOrNull(value: number | string | null) {
  return value === null ? null : Number(value);
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const studentName = params.get("studentName")?.trim();
  const rollNo = params.get("rollNo")?.trim();
  const studentClass = params.get("class")?.trim();
  const session = params.get("session")?.trim();

  if (!studentName || !rollNo || !studentClass || !session) {
    return fail("studentName, rollNo, class, and session are required.", 400);
  }

  try {
    const rows = await query<ResultRow>(
      `SELECT
         s.student_name,
         s.father_name,
         s.mother_name,
         s.registration_no,
         s.date_of_birth,
         s.class_label,
         s.roll_no,
         s.session,
         r.max_marks AS result_max_marks,
         r.obtain_marks AS result_obtain_marks,
         r.percentage,
         r.result_status,
         rs.exam_type,
         rs.subject,
         rs.max_marks AS subject_max_marks,
         rs.obtain_marks AS subject_obtain_marks
       FROM students s
       INNER JOIN results r
         ON r.student_id = s.id AND r.session = s.session
       INNER JOIN result_subjects rs ON rs.result_id = r.id
       WHERE s.normalized_roll_no = LOWER(TRIM(?))
         AND s.normalized_class_label = LOWER(TRIM(?))
         AND s.normalized_session = LOWER(TRIM(?))
         AND s.normalized_name = LOWER(TRIM(?))
       ORDER BY FIELD(rs.exam_type, 'MONTHLY', 'HALF_YEARLY', 'ANNUAL'), rs.id`,
      [rollNo, studentClass, session, studentName]
    );

    if (rows.length === 0) {
      return fail("No result found for the details provided.", 404);
    }

    const first = rows[0];
    const subjects = new Map<string, ResultSubject>();
    const exams: ResultData["exams"] = {
      MONTHLY: { max: 0, obtain: null },
      HALF_YEARLY: { max: 0, obtain: null },
      ANNUAL: { max: 0, obtain: null },
    };

    for (const row of rows) {
      let subject = subjects.get(row.subject);
      if (!subject) {
        subject = {
          subject: row.subject,
          monthly: { max: null, obtain: null },
          halfYearly: { max: null, obtain: null },
          annual: { max: null, obtain: null },
          total: { max: 0, obtain: null },
        };
        subjects.set(row.subject, subject);
      }

      const score = {
        max: Number(row.subject_max_marks),
        obtain: numberOrNull(row.subject_obtain_marks),
      };
      subject[SUBJECT_EXAM_KEYS[row.exam_type]] = score;
      subject.total.max = (subject.total.max ?? 0) + score.max;
      if (score.obtain !== null) {
        subject.total.obtain = (subject.total.obtain ?? 0) + score.obtain;
      }

      const exam = exams[row.exam_type];
      exam.max = (exam.max ?? 0) + score.max;
      if (score.obtain !== null) {
        exam.obtain = (exam.obtain ?? 0) + score.obtain;
      }
    }

    for (const examType of EXAM_TYPES) {
      if (exams[examType].max === 0) exams[examType].max = null;
    }

    const data: ResultData = {
      studentName: first.student_name,
      fatherName: first.father_name ?? "",
      motherName: first.mother_name ?? "",
      registrationNo: first.registration_no ?? "",
      dateOfBirth: first.date_of_birth
        ? first.date_of_birth instanceof Date
          ? first.date_of_birth.toISOString().slice(0, 10)
          : String(first.date_of_birth).slice(0, 10)
        : null,
      class: first.class_label ?? "",
      rollNo: first.roll_no,
      session: first.session,
      subjects: [...subjects.values()],
      exams,
      total: {
        max: numberOrNull(first.result_max_marks),
        obtain: numberOrNull(first.result_obtain_marks),
        percentage: numberOrNull(first.percentage),
        status: first.result_status,
      },
    };

    return ok(data);
  } catch (error) {
    console.error("Student result lookup failed:", error);
    return fail("Unable to load the student result.", 500);
  }
}
