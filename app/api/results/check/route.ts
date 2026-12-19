import { fail, ok } from "@/lib/http";
import { query, queryOne } from "@/lib/db";
import {
  EXCLUDED_PUBLIC_RESULT_CLASSES,
  EXAMS,
  buildResultDataFromRecord,
  formatMysqlDate,
  normalizeName,
  type Exam,
  type ParsedMark,
} from "@/lib/results";
import {
  SESSION_REGEX,
  ensureResultsSchema,
  getResultSettings,
  getSubjectConfig,
} from "@/lib/results-db";

type MarkRow = {
  exam_type: Exam;
  subject_key: string;
  marks: number | null;
  is_absent: number;
  practical_marks: number | null;
  is_practical_absent: number;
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
    (EXCLUDED_PUBLIC_RESULT_CLASSES as readonly number[]).includes(classNo) ||
    !SESSION_REGEX.test(session)
  ) {
    return missing();
  }

  await ensureResultsSchema();

  const student = await queryOne<{
    id: number;
    stream: string | null;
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
      "SELECT exam_type, subject_key, marks, is_absent, practical_marks, is_practical_absent FROM result_marks WHERE student_id = ?",
      [student.id]
    ),
    queryOne<{ class_rank: number }>(
      "SELECT 1 + COUNT(*) AS class_rank FROM result_students WHERE session = ? AND class_no = ? AND grand_total > ?",
      [session, classNo, Number(student.grand_total)]
    ),
  ]);

  const marks: Record<Exam, Record<string, ParsedMark>> = {
    monthly: {},
    half_yearly: {},
    annual: {},
  };
  for (const exam of EXAMS) {
    for (const s of config) {
      marks[exam][s.subject_key] = {
        marks: null,
        is_absent: false,
        practical_marks: null,
        is_practical_absent: false,
      };
    }
  }
  for (const m of markRows) {
    marks[m.exam_type][m.subject_key] = {
      marks: m.is_absent || m.marks === null ? null : Number(m.marks),
      is_absent: Boolean(m.is_absent),
      practical_marks:
        m.is_practical_absent || m.practical_marks === null
          ? null
          : Number(m.practical_marks),
      is_practical_absent: Boolean(m.is_practical_absent),
    };
  }

  return ok(
    buildResultDataFromRecord({
      schoolName: settings.schoolName,
      session,
      classNo,
      stream: student.stream ?? null,
      rollNo: roll,
      registerNo: student.register_no,
      studentName: student.name,
      fatherName: student.father_name,
      motherName: student.mother_name,
      dateOfBirth: formatMysqlDate(student.dob),
      monthlyTotal: Number(student.monthly_total),
      halfYearlyTotal: Number(student.half_yearly_total),
      annualTotal: Number(student.annual_total),
      grandTotal: Number(student.grand_total),
      percentage: Number(student.percentage),
      result: student.result,
      rank: rankRow ? Number(rankRow.class_rank) : null,
      config,
      marks,
    })
  );
}
