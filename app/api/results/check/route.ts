import { fail, ok } from "@/lib/http";
import { query, queryOne } from "@/lib/db";
import {
  computeDivision,
  computeMaxTotals,
  formatMysqlDate,
  normalizeName,
  type Exam,
} from "@/lib/results";
import { SESSION_REGEX, getResultSettings, getSubjectConfig } from "@/lib/results-db";
import type { ResultSubject } from "@/app/student-corner/result/types";

type MarkRow = {
  exam_type: Exam;
  subject_key: string;
  marks: number | null;
  is_absent: number;
};

const hits = new Map<string, { count: number; until: number }>();

function allowed(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const now = Date.now();
  const old = hits.get(ip);
  const state = !old || old.until < now ? { count: 0, until: now + 60_000 } : old;
  state.count++;
  hits.set(ip, state);
  return state.count <= 20;
}

export async function POST(request: Request) {
  if (!allowed(request)) {
    return fail("Too many requests. Please try again in a minute.", 429);
  }

  let body: {
    studentName?: string;
    rollNo?: string;
    class?: number | string;
    session?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail("Invalid request body.", 400);
  }

  const name = normalizeName(body.studentName);
  const roll = Number(String(body.rollNo ?? "").trim());
  const classNo = Number(body.class);
  const session = String(body.session ?? "").trim();

  const missing = () =>
    fail("No result found. Please check the name, roll number, class and session.", 404);

  if (
    !name ||
    !Number.isInteger(roll) ||
    roll <= 0 ||
    !Number.isInteger(classNo) ||
    classNo <= 0 ||
    !SESSION_REGEX.test(session)
  ) {
    return missing();
  }

  const student = await queryOne<{
    id: number;
    name: string;
    father_name: string | null;
    mother_name: string | null;
    register_no: string | null;
    dob: Date | string | null;
    monthly_total: number;
    half_yearly_total: number;
    annual_total: number;
    grand_total: number;
    percentage: number;
    result: "PASS" | "FAIL";
  }>(
    `SELECT rs.*
     FROM result_students rs
     JOIN result_batches rb ON rb.id = rs.batch_id
     WHERE rb.is_published = 1
       AND rs.session = ?
       AND rs.class_no = ?
       AND rs.roll_no = ?
       AND rs.name_normalized = ?
     LIMIT 1`,
    [session, classNo, roll, name]
  );

  if (!student) {
    return missing();
  }

  const [config, settings, markRows, rankRow] = await Promise.all([
    getSubjectConfig(classNo),
    getResultSettings(),
    query<MarkRow>(
      "SELECT exam_type, subject_key, marks, is_absent FROM result_marks WHERE student_id = ?",
      [student.id]
    ),
    queryOne<{ class_rank: number }>(
      "SELECT 1 + COUNT(*) AS class_rank FROM result_students WHERE session = ? AND class_no = ? AND grand_total > ?",
      [session, classNo, Number(student.grand_total)]
    ),
  ]);

  const markMap = new Map<string, MarkRow>();
  for (const m of markRows) {
    markMap.set(`${m.exam_type}:${m.subject_key}`, m);
  }

  const subjects: ResultSubject[] = config.map((subjectCfg) => {
    const buildExamCell = (exam: Exam, maxVal: number) => {
      const m = markMap.get(`${exam}:${subjectCfg.subject_key}`);
      if (!m) {
        return { max: maxVal, obtain: null, isAbsent: false };
      }
      if (m.is_absent) {
        return { max: maxVal, obtain: null, isAbsent: true };
      }
      return {
        max: maxVal,
        obtain: m.marks === null ? null : Number(m.marks),
        isAbsent: false,
      };
    };

    const monthly = buildExamCell("monthly", subjectCfg.monthly_max);
    const halfYearly = buildExamCell("half_yearly", subjectCfg.half_yearly_max);
    const annual = buildExamCell("annual", subjectCfg.annual_max);

    const hasAnyNumeric =
      monthly.obtain !== null || halfYearly.obtain !== null || annual.obtain !== null;
    const totalObtain = hasAnyNumeric
      ? (monthly.obtain ?? 0) + (halfYearly.obtain ?? 0) + (annual.obtain ?? 0)
      : null;

    return {
      subject: subjectCfg.subject_name,
      monthly,
      halfYearly,
      annual,
      total: {
        max: subjectCfg.monthly_max + subjectCfg.half_yearly_max + subjectCfg.annual_max,
        obtain: totalObtain,
        isAbsent: false,
      },
    };
  });

  const maxTotals = computeMaxTotals(config);
  const percentage = Number(student.percentage);
  const division = computeDivision(percentage, student.result);

  return ok({
    schoolName: settings.schoolName,
    studentName: student.name,
    fatherName: student.father_name ?? "",
    motherName: student.mother_name ?? "",
    registrationNo: student.register_no ?? "",
    dateOfBirth: formatMysqlDate(student.dob),
    class: String(classNo),
    rollNo: String(roll),
    session,
    subjects,
    exams: {
      MONTHLY: { max: maxTotals.monthly, obtain: Number(student.monthly_total) },
      HALF_YEARLY: { max: maxTotals.half_yearly, obtain: Number(student.half_yearly_total) },
      ANNUAL: { max: maxTotals.annual, obtain: Number(student.annual_total) },
    },
    total: {
      max: maxTotals.grand,
      obtain: Number(student.grand_total),
      percentage,
      status: student.result,
      division,
      rank: rankRow ? Number(rankRow.class_rank) : null,
    },
  });
}
