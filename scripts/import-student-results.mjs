import fs from "node:fs";
import XLSX from "xlsx";
import mysql from "mysql2/promise";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;

const ASSESSMENTS = [
  { type: "MONTHLY", start: 7, totalIndex: 17 },
  { type: "HALF_YEARLY", start: 18, totalIndex: 28 },
  { type: "ANNUAL", start: 29, totalIndex: 39 },
];
const SUBJECT_COUNT = 10;

function parseArguments(args) {
  const options = { dryRun: false, sheet: "Sheet1" };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--file" || arg === "--session" || arg === "--sheet") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) {
        throw new Error(`Missing value after ${arg}.`);
      }
      options[arg.slice(2)] = value;
      index += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (!options.file || !options.session) {
    throw new Error(
      'Usage: node scripts/import-student-results.mjs --file "<workbook.xlsx>" --session YYYY-YY [--dry-run]'
    );
  }
  if (!/^\d{4}-\d{2}$/.test(options.session)) {
    throw new Error("Session must use the YYYY-YY format, such as 2024-25.");
  }
  if (!fs.existsSync(options.file)) {
    throw new Error(`Workbook not found: ${options.file}`);
  }

  return options;
}

function requiredNumber(value, label) {
  if (value === null || value === undefined || value === "") {
    throw new Error(`Missing ${label} in the workbook.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid ${label} in the workbook.`);
  }
  return parsed;
}

function marksValue(value, label) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid marks for ${label}.`);
  }
  return parsed;
}

function headerMaximum(value, label) {
  const match = String(value ?? "").match(/(\d+)\s*$/);
  if (!match) throw new Error(`Could not read maximum marks for ${label}.`);
  return Number(match[1]);
}

function dateValue(value) {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) throw new Error("Invalid student date of birth in the workbook.");
    return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid student date of birth in the workbook.");
  }
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function parseWorkbook(file, sheetName, session) {
  const workbook = XLSX.readFile(file, { cellDates: false });
  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) throw new Error(`Worksheet "${sheetName}" was not found.`);

  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: null,
    raw: true,
  });
  const headers = rows[1];
  if (!headers || headers.length < 43) {
    throw new Error("The selected worksheet does not have the expected result columns.");
  }

  const subjectNamesForExam = (start) =>
    Array.from({ length: SUBJECT_COUNT }, (_, index) =>
      String(headers[start + index] ?? "").split(/\r?\n/)[0].trim()
    );
  const subjects = subjectNamesForExam(7);
  if (subjects.some((subject) => !subject)) {
    throw new Error("A subject name is missing from the workbook.");
  }
  const assessments = ASSESSMENTS.map(({ type, start, totalIndex }) => {
    const examSubjects = subjectNamesForExam(start);
    if (examSubjects.some((subject, index) => subject !== subjects[index])) {
      throw new Error(`The subject columns do not match for ${type}.`);
    }
    const subjectMarks = examSubjects.map((subject, index) => ({
      subject,
      max: headerMaximum(headers[start + index], subject),
      obtain: null,
    }));
    const max = subjectMarks.reduce((sum, item) => sum + item.max, 0);
    if (max !== headerMaximum(headers[totalIndex], `${type} total`)) {
      throw new Error(`The ${type} maximum does not match its subject columns.`);
    }
    return { type, start, totalIndex, subjectMarks, max };
  });

  const overallMax = headerMaximum(headers[40], "overall total");
  if (overallMax !== assessments.reduce((sum, exam) => sum + exam.max, 0)) {
    throw new Error("The overall maximum does not match the assessment columns.");
  }

  const dataRows = rows.slice(2).filter((row) => row?.[0] != null && row?.[3]);
  if (dataRows.length === 0) throw new Error("No student rows were found.");

  const seenRollNumbers = new Set();
  const students = dataRows.map((row) => {
    const rollNo = String(row[0]).trim();
    if (seenRollNumbers.has(rollNo)) {
      throw new Error(`Duplicate roll number ${rollNo} in the workbook.`);
    }
    seenRollNumbers.add(rollNo);

    const examResults = assessments.map((exam) => {
      const subjectMarks = exam.subjectMarks.map((subject, index) => ({
        ...subject,
        obtain: marksValue(row[exam.start + index], subject.subject),
      }));
      const computedTotal = subjectMarks.reduce(
        (sum, subject) => sum + (subject.obtain ?? 0),
        0
      );
      const reportedTotal = requiredNumber(row[exam.totalIndex], `${exam.type} total`);
      if (computedTotal !== reportedTotal) {
        throw new Error(`Marks total mismatch for roll number ${rollNo} (${exam.type}).`);
      }
      return { type: exam.type, max: exam.max, obtain: reportedTotal, subjectMarks };
    });

    const maxMarks = overallMax;
    const obtainMarks = requiredNumber(row[40], `overall total for roll number ${rollNo}`);
    const computedOverall = examResults.reduce((sum, exam) => sum + exam.obtain, 0);
    if (computedOverall !== obtainMarks) {
      throw new Error(`Overall total mismatch for roll number ${rollNo}.`);
    }

    const percentage = requiredNumber(row[41], `percentage for roll number ${rollNo}`);
    const computedPercentage = (obtainMarks / maxMarks) * 100;
    if (Math.abs(computedPercentage - percentage) > 0.02) {
      throw new Error(`Percentage mismatch for roll number ${rollNo}.`);
    }

    const sourceStatus = String(row[42] ?? "").trim().toLowerCase();
    const status = sourceStatus.includes("pass")
      ? "PASS"
      : sourceStatus.includes("fail")
        ? "FAIL"
        : null;
    if (!status) throw new Error(`Invalid result status for roll number ${rollNo}.`);

    return {
      student: {
        studentName: String(row[3]).trim(),
        fatherName: row[4] == null ? null : String(row[4]).trim(),
        motherName: row[5] == null ? null : String(row[5]).trim(),
        dateOfBirth: dateValue(row[6]),
        classLabel: String(row[2]).trim(),
        rollNo,
        registrationNo: row[1] == null ? null : String(row[1]).trim(),
        session,
      },
      maxMarks,
      obtainMarks,
      percentage: Number(percentage.toFixed(2)),
      status,
      examResults,
    };
  });

  return students;
}

async function importStudents(students) {
  loadEnvConfig(process.cwd());
  for (const name of ["DB_HOST", "DB_USER", "DB_NAME"]) {
    if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? "",
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
  });

  try {
    await connection.beginTransaction();

    for (const record of students) {
      const student = record.student;
      await connection.execute(
        `INSERT INTO students
           (student_name, father_name, mother_name, date_of_birth, class_label,
            roll_no, registration_no, session)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           student_name = VALUES(student_name),
           father_name = VALUES(father_name),
           mother_name = VALUES(mother_name),
           date_of_birth = VALUES(date_of_birth),
           class_label = VALUES(class_label),
           registration_no = VALUES(registration_no)`,
        [
          student.studentName,
          student.fatherName,
          student.motherName,
          student.dateOfBirth,
          student.classLabel,
          student.rollNo,
          student.registrationNo,
          student.session,
        ]
      );

      const [studentRows] = await connection.execute(
        "SELECT id FROM students WHERE roll_no = ? AND session = ?",
        [student.rollNo, student.session]
      );
      const studentId = studentRows[0]?.id;
      if (!studentId) throw new Error(`Could not resolve student roll number ${student.rollNo}.`);

      await connection.execute(
        `INSERT INTO results
           (student_id, session, overall_grade, max_marks, obtain_marks, percentage, result_status)
         VALUES (?, ?, NULL, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           overall_grade = NULL,
           max_marks = VALUES(max_marks),
           obtain_marks = VALUES(obtain_marks),
           percentage = VALUES(percentage),
           result_status = VALUES(result_status)`,
        [
          studentId,
          student.session,
          record.maxMarks,
          record.obtainMarks,
          record.percentage,
          record.status,
        ]
      );

      const [resultRows] = await connection.execute(
        "SELECT id FROM results WHERE student_id = ? AND session = ?",
        [studentId, student.session]
      );
      const resultId = resultRows[0]?.id;
      if (!resultId) throw new Error(`Could not save result for roll number ${student.rollNo}.`);

      await connection.execute("DELETE FROM result_subjects WHERE result_id = ?", [resultId]);

      const subjectRows = record.examResults.flatMap((exam) =>
        exam.subjectMarks.map((subject) => [
          resultId,
          exam.type,
          subject.subject,
          subject.max,
          subject.obtain,
          null,
        ])
      );
      const placeholders = subjectRows.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");
      await connection.execute(
        `INSERT INTO result_subjects
           (result_id, exam_type, subject, max_marks, obtain_marks, grade)
         VALUES ${placeholders}`,
        subjectRows.flat()
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    await connection.end();
  }
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const students = parseWorkbook(options.file, options.sheet, options.session);

  if (options.dryRun) {
    const subjectScores = students.reduce(
      (sum, student) =>
        sum + student.examResults.reduce((examSum, exam) => examSum + exam.subjectMarks.length, 0),
      0
    );
    console.log(
      JSON.stringify({
        dryRun: true,
        students: students.length,
        overallResults: students.length,
        subjectScores,
        pass: students.filter((student) => student.status === "PASS").length,
        fail: students.filter((student) => student.status === "FAIL").length,
        blankSubjectScores: students.reduce(
          (sum, student) =>
            sum +
            student.examResults.reduce(
              (examSum, exam) =>
                examSum + exam.subjectMarks.filter((subject) => subject.obtain === null).length,
              0
            ),
          0
        ),
        session: options.session,
      })
    );
    return;
  }

  await importStudents(students);
  console.log(
    `Imported ${students.length} student results and ${
      students.length * ASSESSMENTS.length * SUBJECT_COUNT
    } subject scores for session ${options.session}.`
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Student result import failed.");
  process.exitCode = 1;
});
