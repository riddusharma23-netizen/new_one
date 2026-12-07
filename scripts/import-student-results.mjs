import fs from "node:fs";
import path from "node:path";
import XLSX from "xlsx";
import mysql from "mysql2/promise";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
const EXAMS = [{ type: "MONTHLY", start: 7 }, { type: "HALF_YEARLY", start: 18 }, { type: "ANNUAL", start: 29 }];
const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
const norm = (v) => clean(v).toLowerCase();
const number = (v) => { const text = clean(v).replace(/%$/, ""); return text === "" ? null : Number(text); };
const mark = (v) => { const n = number(v); return n === null || !Number.isFinite(n) || n < 0 ? null : n; };
const resultStatus = (v) => /fail/i.test(clean(v)) ? "FAIL" : /pass|paas/i.test(clean(v)) ? "PASS" : null;

function parseArgs(argv) {
  const o = { dryRun: false, file: null, session: null, sheet: null, source: "IMPORT" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--dry-run") o.dryRun = true;
    else if (["--file", "--session", "--sheet", "--source"].includes(argv[i])) o[argv[i].slice(2)] = argv[++i];
    else throw new Error(`Unknown option: ${argv[i]}`);
  }
  if (!o.file || !o.session || !/^\d{4}-\d{2}$/.test(o.session)) throw new Error('Usage: node scripts/import-student-results.mjs --file "workbook.xlsx" --session YYYY-YY --source HINDI|ENGLISH [--dry-run]');
  if (!fs.existsSync(o.file)) throw new Error(`Workbook not found: ${o.file}`);
  return o;
}

function parseDate(value) {
  if (value === null || value === undefined || clean(value) === "") return null;
  if (typeof value === "number") { const d = XLSX.SSF.parse_date_code(value); return d ? `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}` : null; }
  const d = new Date(value); return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function parseSheet(rows, sheet, session, log) {
  const headerIndex = rows.slice(0, 12).findIndex((row) => row?.some((v) => /roll|क्रमांक|अनुक्रम/i.test(clean(v))) && row.some((v) => /name|नाम/i.test(clean(v))));
  if (headerIndex < 0) { log.skipped.push(`${sheet}: no student header`); return []; }
  const headers = rows[headerIndex] || [];
  const find = (...patterns) => headers.findIndex((h) => patterns.some((p) => p.test(clean(h))));
  const roll = find(/roll|रोल|क्रमांक|अनुक्रम/i), name = find(/student.*name|name|विद्यार्थी|छात्र.*नाम/i), cls = find(/^class|कक्षा/i), reg = find(/reg|पंजी|पंजिका/i), father = find(/father|पिता/i), mother = find(/mother|माता/i), dob = find(/dob|जन्म/i);
  const subjects = headers.slice(7, 17).map((h) => clean(h).split(/\r?\n/)[0]).filter(Boolean);
  if (roll < 0 || name < 0 || subjects.length !== 10) { log.skipped.push(`${sheet}: unsupported layout`); return []; }
  const records = [], seen = new Set();
  for (const row of rows.slice(headerIndex + 1)) {
    const rollNo = clean(row[roll]), studentName = clean(row[name]);
    if (!rollNo || !studentName || /total|signature|हस्ताक्षर|principal|प्रधानाचार्य|class teacher/i.test(`${studentName} ${rollNo}`)) { if (rollNo || studentName) log.skipped.push(`${sheet}: non-student row`); continue; }
    const key = `${norm(rollNo)}|${norm(row[cls])}|${session}`;
    if (seen.has(key)) { log.conflicts.push(`${sheet}: duplicate ${rollNo}`); continue; }
    seen.add(key);
    const exams = EXAMS.map((exam) => ({ type: exam.type, subjectMarks: subjects.map((subject, i) => ({ subject, max: Number((clean(headers[exam.start + i]).match(/(\d+)\s*$/) || [])[1] || 0), obtain: mark(row[exam.start + i]) })) }));
    const record = { sheet, student: { studentName, fatherName: father < 0 ? null : clean(row[father]) || null, motherName: mother < 0 ? null : clean(row[mother]) || null, dateOfBirth: dob < 0 ? null : parseDate(row[dob]), classLabel: cls < 0 ? "" : clean(row[cls]), rollNo, registrationNo: reg < 0 ? null : clean(row[reg]) || null, session }, exams, maxMarks: 1500, obtainMarks: number(row[40]), percentage: number(row[41]), status: resultStatus(row[42]) };
    if (!record.student.classLabel || record.obtainMarks === null || !record.status) { log.skipped.push(`${sheet}: incomplete row ${rollNo}`); continue; }
    records.push(record);
  }
  return records;
}

function parseWorkbook(file, session, selectedSheet, source) {
  const workbook = XLSX.readFile(file, { cellDates: false }); const log = { skipped: [], conflicts: [] }; const records = [];
  const seen = new Map();
  for (const sheet of workbook.SheetNames.filter((s) => !selectedSheet || s === selectedSheet)) {
    for (const record of parseSheet(XLSX.utils.sheet_to_json(workbook.Sheets[sheet], { header: 1, defval: null, raw: true }), sheet, session, log)) {
      const key = `${source}|${norm(record.student.rollNo)}|${norm(record.student.classLabel)}|${session}`;
      const previous = seen.get(key);
      if (previous) {
        if (norm(previous.student.studentName) !== norm(record.student.studentName)) log.conflicts.push(`${sheet}: conflicting duplicate register ${record.student.registrationNo}`);
        continue;
      }
      seen.set(key, record); records.push(record);
    }
  }
  if (!records.length) throw new Error("No importable student rows found.");
  return { records, log };
}

async function save(records, log, file, source) {
  const connection = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD ?? process.env.DB_PASS ?? "", database: process.env.DB_NAME, port: Number(process.env.DB_PORT || 3306) });
  try { await connection.beginTransaction();
    for (const record of records) {
      const s = record.student;
      await connection.execute(`INSERT INTO students (student_name,father_name,mother_name,date_of_birth,class_label,roll_no,registration_no,session,import_source,normalized_name,normalized_roll_no,normalized_class_label,normalized_session) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE student_name=VALUES(student_name),father_name=COALESCE(VALUES(father_name),father_name),mother_name=COALESCE(VALUES(mother_name),mother_name),date_of_birth=COALESCE(VALUES(date_of_birth),date_of_birth),class_label=VALUES(class_label),registration_no=COALESCE(VALUES(registration_no),registration_no),normalized_name=VALUES(normalized_name),normalized_roll_no=VALUES(normalized_roll_no),normalized_class_label=VALUES(normalized_class_label),normalized_session=VALUES(normalized_session)`, [s.studentName,s.fatherName,s.motherName,s.dateOfBirth,s.classLabel,s.rollNo,s.registrationNo,s.session,source,norm(s.studentName),norm(s.rollNo),norm(s.classLabel),norm(s.session)]);
      const [[student]] = await connection.execute("SELECT id FROM students WHERE roll_no=? AND class_label=? AND session=? AND import_source=? LIMIT 1", [s.rollNo,s.classLabel,s.session,source]);
      await connection.execute(`INSERT INTO results (student_id,session,max_marks,obtain_marks,percentage,result_status) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE max_marks=VALUES(max_marks),obtain_marks=VALUES(obtain_marks),percentage=VALUES(percentage),result_status=VALUES(result_status)`, [student.id,s.session,record.maxMarks,record.obtainMarks,record.percentage,record.status]);
      const [[result]] = await connection.execute("SELECT id FROM results WHERE student_id=? AND session=?", [student.id,s.session]);
      for (const exam of record.exams) for (const subject of exam.subjectMarks) {
        const source = `${path.basename(file)} / ${record.sheet}`;
        const [updated] = await connection.execute("UPDATE result_subjects SET max_marks=?,obtain_marks=?,source_sheet=? WHERE result_id=? AND exam_type=? AND subject=?", [subject.max,subject.obtain,source,result.id,exam.type,subject.subject]);
        if (!updated.affectedRows) await connection.execute("INSERT INTO result_subjects (result_id,exam_type,subject,max_marks,obtain_marks,source_sheet) VALUES (?,?,?,?,?,?)", [result.id,exam.type,subject.subject,subject.max,subject.obtain,source]);
      }
    }
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; } finally { await connection.end(); }
  console.log(JSON.stringify({ imported: records.length, skipped: log.skipped, conflicts: log.conflicts }));
}

async function main() { loadEnvConfig(process.cwd()); const options = parseArgs(process.argv.slice(2)); const parsed = parseWorkbook(options.file, options.session, options.sheet, options.source); if (options.dryRun) console.log(JSON.stringify({ dryRun: true, source: options.source, records: parsed.records.length, skipped: parsed.log.skipped, conflicts: parsed.log.conflicts })); else await save(parsed.records, parsed.log, options.file, options.source); }
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
