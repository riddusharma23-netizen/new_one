import fs from "node:fs";
import path from "node:path";
import XLSX from "xlsx";
import mysql from "mysql2/promise";
import nextEnv from "@next/env";
import { parseResultWorkbook, formatMysqlDate, normalizeName } from "../lib/results.ts";

const { loadEnvConfig } = nextEnv;
const EXAMS = ["monthly", "half_yearly", "annual"];
const EXAM_COLUMNS = { monthly: 8, half_yearly: 19, annual: 30 };
const REQUIRED_HEADERS = [
  "rollno",
  "studentregisterno",
  "class",
  "studentname",
  "fathersname",
  "mothersname",
  "dateofbirth",
];

function parseArgs(argv) {
  const options = { session: "", files: [], apply: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--session") options.session = argv[++i] ?? "";
    else if (argv[i] === "--file") options.files.push(argv[++i] ?? "");
    else if (argv[i] === "--apply") options.apply = true;
    else throw new Error(`Unknown option: ${argv[i]}`);
  }

  if (!/^\d{4}-\d{2}$/.test(options.session) || options.files.length === 0) {
    throw new Error(
      'Usage: node scripts/import-student-results.mjs --session YYYY-YY --file "workbook.xlsx" [--file "another.xlsx"] [--apply]'
    );
  }

  for (const file of options.files) {
    if (!file.toLowerCase().endsWith(".xlsx") || !fs.existsSync(file)) {
      throw new Error(`Workbook not found or not an .xlsx file: ${path.basename(file)}`);
    }
    if (fs.statSync(file).size === 0 || fs.statSync(file).size > 5 * 1024 * 1024) {
      throw new Error(`Workbook must be non-empty and no larger than 5 MB: ${path.basename(file)}`);
    }
  }
  return options;
}

function cleanText(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ");
}

function normalizeHeader(value) {
  return cleanText(value).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalizeSubjectHeader(value) {
  return cleanText(value)
    .replace(/\s*\(.*$/, "")
    .replace(/\s+M\.?M\.?.*$/i, "")
    .replace(/\s+\d+\s*$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function validateWorkbookLayout(rows, config, filename, sheet) {
  if (rows.length < 3 || Math.max(...rows.slice(0, 2).map((row) => row.length)) < 43) {
    throw new Error(`${path.basename(filename)} / ${sheet}: expected two header rows and 43 columns.`);
  }

  for (let column = 0; column < REQUIRED_HEADERS.length; column += 1) {
    if (normalizeHeader(rows[1][column]) !== REQUIRED_HEADERS[column]) {
      throw new Error(
        `${path.basename(filename)} / ${sheet}: unsupported header at row 2, column ${column + 1}.`
      );
    }
  }

  const sorted = [...config].sort((a, b) => Number(a.display_order) - Number(b.display_order));
  for (const [exam, start] of Object.entries(EXAM_COLUMNS)) {
    for (let subjectIndex = 0; subjectIndex < sorted.length; subjectIndex += 1) {
      const expected = normalizeSubjectHeader(sorted[subjectIndex].subject_name);
      const actual = normalizeSubjectHeader(rows[1][start - 1 + subjectIndex]);
      if (actual !== expected) {
        throw new Error(
          `${path.basename(filename)} / ${sheet}: unexpected ${exam} subject header at row 2, column ${start + subjectIndex}.`
        );
      }
    }
  }
  return sorted;
}

function getIssueColumn(message, config) {
  const text = message.toLowerCase();
  if (text.includes("class")) return 3;
  if (text.includes("roll no")) return 1;
  if (text.includes("register number")) return 2;
  if (text.includes("student name")) return 4;
  if (text.includes("date of birth")) return 7;
  if (text.includes("grand total")) return 41;
  if (text.includes("percentage")) return 42;
  if (text.includes("result in excel")) return 43;
  if (text.includes("monthly total")) return 18;
  if (text.includes("half-yearly total")) return 29;
  if (text.includes("annual total")) return 40;

  const exam = text.includes("monthly")
    ? "monthly"
    : text.includes("half-yearly")
      ? "half_yearly"
      : text.includes("annual")
        ? "annual"
        : null;
  const subjectIndex = config.findIndex((subject) =>
    text.includes(String(subject.subject_name).toLowerCase())
  );
  if (exam && subjectIndex >= 0) return EXAM_COLUMNS[exam] + subjectIndex;
  return null;
}

function issueCode(message, severity) {
  const text = message.toLowerCase();
  if (text.includes("outside")) return "mark-out-of-range";
  if (text.includes("duplicate roll")) return "duplicate-roll";
  if (text.includes("register number")) return "duplicate-register-warning";
  if (text.includes("percentage")) return "source-percentage-mismatch";
  if (text.includes("result in excel")) return "source-result-mismatch";
  if (text.includes("differs from calculated")) return "source-total-mismatch";
  if (text.includes("date of birth")) return "invalid-date";
  if (text.includes("class")) return "class-mismatch";
  if (text.includes("student name")) return "missing-student-name";
  if (text.includes("blank mark")) return "blank-mark";
  return severity === "error" ? "invalid-row" : "source-data-warning";
}

function makeIssue(file, sheet, row, message, severity, config) {
  return {
    file: path.basename(file),
    sheet,
    row,
    column: getIssueColumn(message, config),
    severity,
    code: issueCode(message, severity),
  };
}

function studentFingerprint(student, config) {
  return JSON.stringify({
    roll_no: student.roll_no,
    register_no: cleanText(student.register_no),
    name: normalizeName(student.name),
    father_name: normalizeName(student.father_name),
    mother_name: normalizeName(student.mother_name),
    dob: student.dob,
    marks: EXAMS.map((exam) =>
      config.map((subject) => student.marks[exam][subject.subject_key])
    ),
  });
}

function sameNullableText(left, right) {
  return normalizeName(left) === normalizeName(right);
}

function sameNumber(left, right) {
  if (left === null || left === undefined || right === null || right === undefined) {
    return left === right;
  }
  return Math.abs(Number(left) - Number(right)) < 0.01;
}

function matchesExisting(student, existing, marksByStudent, config) {
  if (
    existing.name_normalized !== student.name_normalized ||
    !sameNullableText(existing.register_no, student.register_no) ||
    !sameNullableText(existing.father_name, student.father_name) ||
    !sameNullableText(existing.mother_name, student.mother_name) ||
    formatMysqlDate(existing.dob) !== student.dob ||
    !sameNumber(existing.monthly_total, student.monthly_total) ||
    !sameNumber(existing.half_yearly_total, student.half_yearly_total) ||
    !sameNumber(existing.annual_total, student.annual_total) ||
    !sameNumber(existing.grand_total, student.grand_total) ||
    !sameNumber(existing.percentage, student.percentage) ||
    existing.result !== student.result
  ) {
    return false;
  }

  const storedMarks = marksByStudent.get(Number(existing.id));
  if (!storedMarks) return false;
  for (const exam of EXAMS) {
    for (const subject of config) {
      const stored = storedMarks.get(`${exam}:${subject.subject_key}`);
      const source = student.marks[exam][subject.subject_key];
      if (
        !stored ||
        Boolean(stored.is_absent) !== Boolean(source.is_absent) ||
        !sameNumber(stored.marks, source.marks)
      ) {
        return false;
      }
    }
  }
  return true;
}

async function loadEnvironmentAndConnect() {
  loadEnvConfig(process.cwd());
  const required = ["DB_HOST", "DB_USER", "DB_NAME"];
  for (const name of required) {
    if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
  }
  return mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? "",
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    timezone: "Z",
  });
}

async function loadClassConfig(connection, classNo) {
  const [rows] = await connection.execute(
    `SELECT subject_key, subject_name, display_order, monthly_max,
            half_yearly_max, annual_max
     FROM result_subject_config
     WHERE class_no = ?
     ORDER BY display_order`,
    [classNo]
  );
  if (!rows.length) throw new Error(`Class ${classNo} has no configured result subjects.`);
  return rows.map((row) => ({
    ...row,
    display_order: Number(row.display_order),
    monthly_max: Number(row.monthly_max),
    half_yearly_max: Number(row.half_yearly_max),
    annual_max: Number(row.annual_max),
  }));
}

async function loadSettings(connection) {
  const [rows] = await connection.execute(
    "SELECT setting_key, setting_value FROM result_settings WHERE setting_key IN (?, ?)",
    ["pass_percentage", "min_subject_percentage"]
  );
  const settings = new Map(rows.map((row) => [row.setting_key, row.setting_value]));
  const passPercentage = Number(settings.get("pass_percentage"));
  const minimumRaw = settings.get("min_subject_percentage");
  return {
    passPercentage:
      Number.isFinite(passPercentage) && passPercentage > 0 ? passPercentage : 33,
    minSubjectPercentage:
      minimumRaw !== null && minimumRaw !== undefined && Number.isFinite(Number(minimumRaw))
        ? Number(minimumRaw)
        : null,
  };
}

async function parseFiles(files, connection, settings) {
  const classes = new Map();
  const issues = [];
  let duplicateRows = 0;
  const candidateRows = new Map();
  const conflictingKeys = new Set();
  const fingerprints = new Map();

  for (const file of files) {
    const workbookBuffer = fs.readFileSync(file);
    const workbook = XLSX.read(workbookBuffer, { type: "buffer", cellDates: false });
    if (workbook.SheetNames.length !== 1) {
      throw new Error(`${path.basename(file)}: expected one worksheet; found ${workbook.SheetNames.length}.`);
    }

    const sheet = workbook.SheetNames[0];
    const worksheetRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheet], {
      header: 1,
      defval: null,
      raw: true,
    });
    const firstStudentRow = worksheetRows.slice(2).find((row) => row?.some((value) => cleanText(value)));
    const classNo = Number(firstStudentRow?.[2]);
    if (!Number.isInteger(classNo) || classNo <= 0) {
      throw new Error(`${path.basename(file)} / ${sheet}: unable to determine the class from column C.`);
    }

    const config = await loadClassConfig(connection, classNo);
    const sortedConfig = validateWorkbookLayout(worksheetRows, config, file, sheet);
    const dataRows = worksheetRows.slice(2).filter((row) => row?.some((value) => cleanText(value)));
    const buffer = workbookBuffer.buffer.slice(
      workbookBuffer.byteOffset,
      workbookBuffer.byteOffset + workbookBuffer.byteLength
    );
    const parsedRows = parseResultWorkbook(
      buffer,
      classNo,
      sortedConfig,
      settings.passPercentage,
      settings.minSubjectPercentage
    );

    let bucket = classes.get(classNo);
    if (!bucket) {
      bucket = {
        classNo,
        config: sortedConfig,
        totalRows: 0,
        invalidRows: 0,
        duplicateRows: 0,
        identicalExistingRows: 0,
        conflictingExistingRows: 0,
        rows: [],
        files: new Set(),
      };
      classes.set(classNo, bucket);
    }
    bucket.totalRows += dataRows.length;
    bucket.files.add(path.basename(file));

    for (const row of parsedRows) {
      for (const warning of row.warnings) {
        issues.push(makeIssue(file, sheet, row.row, warning, "warning", sortedConfig));
      }
      if (row.errors.length > 0) {
        bucket.invalidRows += 1;
        for (const error of row.errors) {
          issues.push(makeIssue(file, sheet, row.row, error, "error", sortedConfig));
        }
        continue;
      }

      const key = `${classNo}:${row.roll_no}`;
      const fingerprint = studentFingerprint(row, sortedConfig);
      if (fingerprints.has(key)) {
        if (fingerprints.get(key) === fingerprint) {
          duplicateRows += 1;
          bucket.duplicateRows += 1;
          continue;
        }
        if (!conflictingKeys.has(key)) {
          const first = candidateRows.get(key);
          issues.push({
            file: path.basename(file),
            sheet,
            row: row.row,
            column: 1,
            severity: "error",
            code: "conflicting-duplicate-roll",
          });
          if (first) {
            issues.push({
              file: first.file,
              sheet: first.sheet,
              row: first.student.row,
              column: 1,
              severity: "error",
              code: "conflicting-duplicate-roll",
            });
          }
          conflictingKeys.add(key);
        }
        continue;
      }
      fingerprints.set(key, fingerprint);
      candidateRows.set(key, { file, sheet, student: row, classNo, config: sortedConfig });
    }
  }

  for (const [key, candidate] of candidateRows) {
    if (!conflictingKeys.has(key)) classes.get(candidate.classNo).rows.push(candidate);
  }

  return {
    classes: [...classes.values()].sort((a, b) => a.classNo - b.classNo),
    issues,
    duplicateRows,
  };
}

async function loadExistingRows(connection, session, classNo, config) {
  const [students] = await connection.execute(
    `SELECT id, roll_no, register_no, name_normalized, father_name, mother_name, dob,
            monthly_total, half_yearly_total, annual_total, grand_total, percentage, result
     FROM result_students
     WHERE session = ? AND class_no = ?
     FOR UPDATE`,
    [session, classNo]
  );
  const [marks] = await connection.execute(
    `SELECT rm.student_id, rm.exam_type, rm.subject_key, rm.marks, rm.is_absent
     FROM result_marks rm
     JOIN result_students rs ON rs.id = rm.student_id
     WHERE rs.session = ? AND rs.class_no = ?
     FOR UPDATE`,
    [session, classNo]
  );
  const marksByStudent = new Map();
  for (const mark of marks) {
    const id = Number(mark.student_id);
    if (!marksByStudent.has(id)) marksByStudent.set(id, new Map());
    marksByStudent.get(id).set(`${mark.exam_type}:${mark.subject_key}`, mark);
  }

  const byRoll = new Map(students.map((student) => [Number(student.roll_no), student]));
  return {
    byRoll,
    marksByStudent,
    rows: students.length,
    config,
  };
}

async function insertStudentsAndMarks(connection, batchId, session, bucket, candidates) {
  const insertedStudents = [];
  const studentColumns = [
    "batch_id", "session", "class_no", "roll_no", "register_no", "name", "name_normalized",
    "father_name", "mother_name", "dob", "monthly_total", "half_yearly_total", "annual_total",
    "grand_total", "percentage", "result",
  ];

  for (let offset = 0; offset < candidates.length; offset += 100) {
    const chunk = candidates.slice(offset, offset + 100);
    const placeholders = chunk.map(() => `(${studentColumns.map(() => "?").join(",")})`).join(",");
    const values = chunk.flatMap(({ student }) => [
      batchId,
      session,
      bucket.classNo,
      student.roll_no,
      student.register_no,
      student.name,
      student.name_normalized,
      student.father_name,
      student.mother_name,
      student.dob,
      student.monthly_total,
      student.half_yearly_total,
      student.annual_total,
      student.grand_total,
      student.percentage,
      student.result,
    ]);
    await connection.execute(
      `INSERT INTO result_students (${studentColumns.join(",")}) VALUES ${placeholders}`,
      values
    );
    insertedStudents.push(...chunk);
  }

  if (insertedStudents.length === 0) return 0;

  const rollNos = insertedStudents.map(({ student }) => student.roll_no);
  const [rows] = await connection.execute(
    `SELECT id, roll_no FROM result_students
     WHERE session = ? AND class_no = ? AND roll_no IN (${rollNos.map(() => "?").join(",")})`,
    [session, bucket.classNo, ...rollNos]
  );
  const studentIds = new Map(rows.map((row) => [Number(row.roll_no), Number(row.id)]));
  const markRows = [];
  for (const { student } of insertedStudents) {
    const studentId = studentIds.get(student.roll_no);
    for (const exam of EXAMS) {
      for (const subject of bucket.config) {
        const mark = student.marks[exam][subject.subject_key] ?? {
          marks: null,
          is_absent: false,
        };
        markRows.push([
          studentId,
          exam,
          subject.subject_key,
          mark.marks,
          mark.is_absent ? 1 : 0,
        ]);
      }
    }
  }

  for (let offset = 0; offset < markRows.length; offset += 500) {
    const chunk = markRows.slice(offset, offset + 500);
    const placeholders = chunk.map(() => "(?,?,?,?,?)").join(",");
    await connection.execute(
      `INSERT INTO result_marks (student_id, exam_type, subject_key, marks, is_absent)
       VALUES ${placeholders}`,
      chunk.flat()
    );
  }
  return insertedStudents.length;
}

async function importRows(connection, session, parsed) {
  await connection.beginTransaction();
  try {
    await connection.execute(
      "INSERT INTO result_sessions (name, active) VALUES (?, 1) ON DUPLICATE KEY UPDATE active = 1",
      [session]
    );

    let imported = 0;
    let identicalExisting = 0;
    let conflictingExisting = 0;
    const details = [];

    for (const bucket of parsed.classes) {
      const skipped = bucket.invalidRows + bucket.duplicateRows;
      const filenames = [...bucket.files].join(", ").slice(0, 255);
      await connection.execute(
        `INSERT INTO result_batches
           (session, class_no, original_filename, total_rows, imported_rows, skipped_rows)
         VALUES (?, ?, ?, ?, 0, ?)
         ON DUPLICATE KEY UPDATE
           original_filename = VALUES(original_filename),
           total_rows = VALUES(total_rows),
           skipped_rows = VALUES(skipped_rows),
           updated_at = CURRENT_TIMESTAMP`,
        [session, bucket.classNo, filenames, bucket.totalRows, skipped]
      );
      const [batchRows] = await connection.execute(
        "SELECT id, is_published FROM result_batches WHERE session = ? AND class_no = ? LIMIT 1",
        [session, bucket.classNo]
      );
      const batch = batchRows[0];
      const existing = await loadExistingRows(connection, session, bucket.classNo, bucket.config);
      const newRows = [];

      for (const candidate of bucket.rows) {
        const previous = existing.byRoll.get(candidate.student.roll_no);
        if (!previous) {
          newRows.push(candidate);
        } else if (
          matchesExisting(candidate.student, previous, existing.marksByStudent, bucket.config)
        ) {
          identicalExisting += 1;
          bucket.identicalExistingRows += 1;
        } else {
          conflictingExisting += 1;
          bucket.conflictingExistingRows += 1;
          details.push({
            class: bucket.classNo,
            file: path.basename(candidate.file),
            row: candidate.student.row,
            column: 1,
            severity: "conflict",
            code: "existing-roll-has-different-data",
          });
        }
      }

      if (Number(batch.is_published) === 1 && newRows.length > 0) {
        throw new Error(
          `Class ${bucket.classNo} (${session}) is already published. Unpublish it before adding new records.`
        );
      }

      imported += await insertStudentsAndMarks(
        connection,
        Number(batch.id),
        session,
        bucket,
        newRows
      );

      const [countRows] = await connection.execute(
        "SELECT COUNT(*) AS count FROM result_students WHERE batch_id = ?",
        [batch.id]
      );
      const savedCount = Number(countRows[0]?.count ?? 0);
      const skippedTotal = skipped + bucket.conflictingExistingRows;
      await connection.execute(
        "UPDATE result_batches SET imported_rows = ?, skipped_rows = ? WHERE id = ?",
        [savedCount, skippedTotal, batch.id]
      );
    }

    await connection.commit();
    return {
      imported,
      alreadyPresent: identicalExisting,
      conflictingExisting,
      details,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const connection = await loadEnvironmentAndConnect();
  try {
    await connection.ping();
    const settings = await loadSettings(connection);
    const parsed = await parseFiles(options.files, connection, settings);
    const summary = {
      mode: options.apply ? "apply" : "dry-run",
      session: options.session,
      sourceFiles: options.files.map((file) => path.basename(file)),
      classes: parsed.classes.map((bucket) => ({
        class: bucket.classNo,
        sourceRows: bucket.totalRows,
        validUniqueRows: bucket.rows.length,
        invalidRows: bucket.invalidRows,
        duplicateRows: bucket.duplicateRows,
      })),
      duplicateRows: parsed.duplicateRows,
      issues: parsed.issues,
    };

    if (options.apply) {
      const result = await importRows(connection, options.session, parsed);
      summary.importResult = result;
    }
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  const code = error?.code ? ` (${error.code})` : "";
  console.error(`Student results import failed${code}: ${error.message}`);
  process.exitCode = 1;
});
