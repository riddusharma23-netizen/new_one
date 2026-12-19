import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import {
  DEFAULT_CLASS_9_CONFIG,
  DEFAULT_CLASS_11_CONFIG,
  DEFAULT_SUBJECT_CONFIG,
  buildResultDataFromRecord,
  buildResultWorkbook,
  buildUniversalResultWorkbook,
  calculateStudentResult,
  computeDivision,
  createResultTemplate,
  createUniversalResultTemplate,
  detectResultWorkbookClass,
  getEffectiveConfigForStudent,
  normalizeName,
  normalizeSessionValue,
  parseClassNumber,
  parseDobValue,
  parseResultWorkbook,
  parseUniversalResultWorkbook,
} from "../lib/results.ts";

const CLASS6_CONFIG = [
  { subject_key: "hindi", subject_name: "Hindi", display_order: 1, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "mathematics", subject_name: "Mathematics", display_order: 2, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "sanskrit", subject_name: "Sanskrit", display_order: 3, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "english", subject_name: "English", display_order: 4, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "science", subject_name: "Science", display_order: 5, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "social_science", subject_name: "Social Science", display_order: 6, monthly_max: 20, half_yearly_max: 100, annual_max: 100 },
  { subject_key: "computer", subject_name: "Computer", display_order: 7, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "general_knowledge", subject_name: "General Knowledge", display_order: 8, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "sports", subject_name: "Sports and Physical Education", display_order: 9, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
  { subject_key: "art", subject_name: "Art", display_order: 10, monthly_max: 20, half_yearly_max: 50, annual_max: 50 },
];

function makeWorkbookBuffer(rows) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, "Results");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
}

// 1. Date parsing tests
assert.equal(parseDobValue("4-Aug-2013"), "2013-08-04");
assert.equal(parseDobValue("11/Sep/2013"), "2013-09-11");
assert.equal(parseDobValue("31-Feb-2013"), null);
assert.equal(parseDobValue(41490), "2013-08-04");

// 2. Normalization & Division tests
assert.equal(normalizeName("  VANSH   PACHAURI  "), "vansh pachauri");
assert.equal(computeDivision(60, "PASS"), "First");
assert.equal(computeDivision(59.8, "PASS"), "Second");
assert.equal(computeDivision(33, "PASS"), "Third");
assert.equal(computeDivision(32.99, "FAIL"), null);

// 3. Template generation & re-parse (untouched starter rows ignored)
const tplBytes = createResultTemplate(6, CLASS6_CONFIG);
const tplParsed = parseResultWorkbook(
  tplBytes.buffer.slice(tplBytes.byteOffset, tplBytes.byteOffset + tplBytes.byteLength),
  6,
  CLASS6_CONFIG
);
assert.equal(tplParsed.length, 0);

// 4. Acceptance test: Palak (897/1500 = 59.80% PASS), SAGAR mismatch warning, AB/blank, duplicate register warning, out-of-range error
const header1 = Array(43).fill(null);
const header2 = Array(43).fill("H");

const palakRow = [
  601, "831", 6, "  Palak  ", "Ramesh", "Sunita", "4-Aug-2013",
  14, 15, 13, 12, 14, 13, 12, 13, 13, 13, 132,
  60, 58, 30, 32, 30, 58, 28, 27, 28, 27, 378,
  62, 60, 31, 33, 31, 60, 28, 28, 27, 27, 387,
  897, "59.8%", "paas",
];

const sagarRow = [
  849, "831", 6, "SAGAR", "Mahesh", "Geeta", "11/Sep/2013",
  10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 100,
  30, 30, 20, 20, 20, 30, 20, 25, 20, 20, 268,
  30, 30, 20, 20, 20, 30, "AB", "", 20, 20, 190,
  581, "38.73%", "PaSS",
];

const badRow = [
  602, "832", 7, "Invalid Student", "F", "M", "bad-date",
  25, 10, 10, 10, 10, 10, 10, 10, 10, 10, 115,
  50, 50, 25, 25, 25, 50, 25, 25, 25, 25, 325,
  50, 50, 25, 25, 25, 50, 25, 25, 25, 25, 325,
  765, 51, "PASS",
];

const buf = makeWorkbookBuffer([header1, header2, palakRow, sagarRow, badRow]);
const parsed = parseResultWorkbook(buf, 6, CLASS6_CONFIG, 33, null);
assert.equal(parsed.length, 3);

assert.equal(parsed[0].name, "Palak");
assert.equal(parsed[0].dob, "2013-08-04");
assert.equal(parsed[0].monthly_total, 132);
assert.equal(parsed[0].half_yearly_total, 378);
assert.equal(parsed[0].annual_total, 387);
assert.equal(parsed[0].grand_total, 897);
assert.equal(parsed[0].percentage, 59.8);
assert.equal(parsed[0].result, "PASS");
assert.equal(parsed[0].errors.length, 0);

assert.equal(parsed[1].dob, "2013-09-11");
assert.equal(parsed[1].half_yearly_total, 235);
assert.equal(parsed[1].annual_total, 190);
assert.equal(parsed[1].grand_total, 525);
assert.equal(parsed[1].marks.annual.computer.is_absent, true);
assert.equal(parsed[1].marks.annual.computer.marks, null);
assert.equal(parsed[1].marks.annual.general_knowledge.is_absent, false);
assert.equal(parsed[1].marks.annual.general_knowledge.marks, null);
assert.equal(parsed[1].errors.length, 0);
assert.ok(parsed[1].warnings.some((w) => w.includes("Half-Yearly total in Excel (268) differs from calculated (235)")));
assert.ok(parsed[1].warnings.some((w) => w.includes("Grand total in Excel (581) differs from calculated (525)")));
assert.ok(parsed[1].warnings.some((w) => w.includes("Duplicate register number 831")));

assert.ok(parsed[2].errors.some((e) => e.includes("Sheet says class 7 but you selected class 6")));
assert.ok(parsed[2].errors.some((e) => e.includes("25 is outside 0-20")));
assert.ok(parsed[2].warnings.some((w) => w.includes("Date of birth")));

// 5. Source summary fields that disagree with marks are reported, not trusted silently.
const inconsistentSummaryRow = [...palakRow];
inconsistentSummaryRow[41] = "0%";
inconsistentSummaryRow[42] = "FAIL";
const inconsistentSummary = parseResultWorkbook(
  makeWorkbookBuffer([header1, header2, inconsistentSummaryRow]),
  6,
  CLASS6_CONFIG
)[0];
assert.ok(inconsistentSummary.warnings.some((w) => w.includes("Percentage in Excel")));
assert.ok(inconsistentSummary.warnings.some((w) => w.includes("Result in Excel")));

// 5. minSubjectPercentage setting test
const strictCalc = calculateStudentResult(parsed[1].marks, CLASS6_CONFIG, {
  passPercentage: 33,
  minSubjectPercentage: 33,
});
assert.equal(strictCalc.result, "FAIL");

// 6. Export round-trip test
const exported = buildResultWorkbook(6, CLASS6_CONFIG, [
  {
    roll_no: parsed[1].roll_no,
    register_no: parsed[1].register_no,
    class_no: 6,
    name: parsed[1].name,
    father_name: parsed[1].father_name,
    mother_name: parsed[1].mother_name,
    dob: parsed[1].dob,
    marks: parsed[1].marks,
    monthly_total: parsed[1].monthly_total,
    half_yearly_total: parsed[1].half_yearly_total,
    annual_total: parsed[1].annual_total,
    grand_total: parsed[1].grand_total,
    percentage: parsed[1].percentage,
    result: parsed[1].result,
  },
]);
const reImported = parseResultWorkbook(
  exported.buffer.slice(exported.byteOffset, exported.byteOffset + exported.byteLength),
  6,
  CLASS6_CONFIG
);
assert.equal(reImported.length, 1);
assert.equal(reImported[0].grand_total, 525);
assert.equal(reImported[0].marks.annual.computer.is_absent, true);

// 7. 3-row header sheet (title row + merged group row + column header row) + omitted subject columns + % formatted cell
const titleRow = ["SMT. CHAMPI DEVI INTER COLLEGE"];
const groupRow35 = [
  null, null, null, null, null, null, null,
  "Monthly Examination", null, null, null, null, null, null, null, null, null,
  "Half-Yearly Examination", null, null, null, null,
  "Annual Examination", null, null, null, null, null, null, null, null, null,
];
const colHeaderRow35 = [
  "Roll No.", "Student Register No.", "Class", "Student Name", "Father's Name", "Mother's Name", "Date of Birth",
  "Hindi (20)", "Mathematics (20)", "Sanskrit (20)", "English (20)", "Science (20)", "Social Science (20)", "Computer (20)", "General Knowledge (20)", "Art (20)", "Monthly Total",
  "Hindi (100)", "Mathematics (100)", "English (50)", "Science (50)", "Half-Yearly Total",
  "Hindi (100)", "Mathematics (100)", "Sanskrit (50)", "English (50)", "Science (50)", "Social Science (100)", "Computer (50)", "General Knowledge (50)", "Art (50)", "Annual Total",
  "Grand Total", "Percentage", "Result",
];
const neeteshRow35 = [
  101, "901", 6, "Neetesh", "Rajesh", "Kamla", "15-Jul-2014",
  18, 19, 17, 16, 18, 19, 17, 15, 12, 151,
  80, 85, 40, 45, 250,
  82, 88, 42, 44, 43, 86, 40, 41, 44, 510,
  911, 0.6073, "PASS",
];
const wb35 = XLSX.utils.book_new();
const ws35 = XLSX.utils.aoa_to_sheet([titleRow, groupRow35, colHeaderRow35, neeteshRow35]);
ws35["!merges"] = [
  XLSX.utils.decode_range("H2:Q2"),
  XLSX.utils.decode_range("R2:V2"),
  XLSX.utils.decode_range("W2:AF2"),
];
ws35["AH4"] = { t: "n", v: 911 / 1500, z: "0.00%", w: "60.73%" };
XLSX.utils.book_append_sheet(wb35, ws35, "Sheet1");
const buf35 = XLSX.write(wb35, { type: "array", bookType: "xlsx" });

assert.equal(detectResultWorkbookClass(buf35), 6);
const parsed35 = parseResultWorkbook(buf35, 6, CLASS6_CONFIG, 33, null);
assert.equal(parsed35.length, 1);
assert.equal(parsed35[0].errors.length, 0);
assert.equal(parsed35[0].name, "Neetesh");
assert.equal(parsed35[0].monthly_total, 151);
assert.equal(parsed35[0].half_yearly_total, 250);
assert.equal(parsed35[0].annual_total, 510);
assert.equal(parsed35[0].grand_total, 911);
assert.equal(parsed35[0].percentage, 60.73);
assert.equal(parsed35[0].result, "PASS");
assert.equal(parsed35[0].warnings.length, 0);

// 8. Class & session normalization helpers
assert.equal(parseClassNumber("6"), 6);
assert.equal(parseClassNumber("Class 9"), 9);
assert.equal(parseClassNumber("10th"), 10);
assert.equal(parseClassNumber("XII"), 12);
assert.equal(parseClassNumber("13"), null);
assert.equal(normalizeSessionValue("2024-25"), "2024-25");
assert.equal(normalizeSessionValue("2024-2025"), "2024-25");
assert.equal(normalizeSessionValue("2025/26"), "2025-26");
assert.equal(normalizeSessionValue("2024-2028"), null);

// 9. Universal template blank parse + multi-class / multi-session round-trip
const uniTpl = createUniversalResultTemplate(DEFAULT_SUBJECT_CONFIG);
const uniTplParsed = parseUniversalResultWorkbook(
  uniTpl.buffer.slice(uniTpl.byteOffset, uniTpl.byteOffset + uniTpl.byteLength),
  { defaultSession: "2025-26" }
);
assert.equal(uniTplParsed.rows.length, 0);
assert.equal(uniTplParsed.hasSessionColumn, true);

const uniExported = buildUniversalResultWorkbook(DEFAULT_SUBJECT_CONFIG, [
  {
    roll_no: 101,
    register_no: "R-6",
    class_no: 6,
    session: "2024-25",
    name: "Aarav",
    father_name: "Rakesh",
    mother_name: "Sunita",
    dob: "2014-05-10",
    marks: parsed[0].marks,
    monthly_total: parsed[0].monthly_total,
    half_yearly_total: parsed[0].half_yearly_total,
    annual_total: parsed[0].annual_total,
    grand_total: parsed[0].grand_total,
    percentage: parsed[0].percentage,
    result: parsed[0].result,
  },
  {
    roll_no: 101, // same roll in Class 10 is valid!
    register_no: "R-10",
    class_no: 10,
    session: "2025-26",
    name: "Priya",
    father_name: "Suresh",
    mother_name: "Meena",
    dob: "2010-08-12",
    marks: parsed[0].marks,
    monthly_total: parsed[0].monthly_total,
    half_yearly_total: parsed[0].half_yearly_total,
    annual_total: parsed[0].annual_total,
    grand_total: parsed[0].grand_total,
    percentage: parsed[0].percentage,
    result: parsed[0].result,
  },
]);
const uniParsed = parseUniversalResultWorkbook(
  uniExported.buffer.slice(uniExported.byteOffset, uniExported.byteOffset + uniExported.byteLength),
  { defaultSession: "2025-26" }
);
assert.equal(uniParsed.rows.length, 2);
assert.equal(uniParsed.rows[0].errors.length, 0);
assert.equal(uniParsed.rows[1].errors.length, 0);
assert.equal(uniParsed.rows[0].class_no, 6);
assert.equal(uniParsed.rows[0].session, "2024-25");
assert.equal(uniParsed.rows[1].class_no, 10);
assert.equal(uniParsed.rows[1].session, "2025-26");
assert.deepEqual(uniParsed.detectedClasses, [6, 10]);

// 10. Legacy 43-col sheet without Session column + mixed classes using defaultSession
const mixedClass6Row = [...palakRow];
const mixedClass9Row = [...palakRow];
mixedClass9Row[0] = 601; // same roll 601, different class 9
mixedClass9Row[2] = "Class 9";
mixedClass9Row[3] = "Rohan";
const duplicateClass6Row = [...palakRow];
duplicateClass6Row[3] = "Duplicate Roll";
const mixedBuf = makeWorkbookBuffer([
  ["SMT. CHAMPI DEVI INTER COLLEGE 2024-25"],
  header2,
  mixedClass6Row,
  mixedClass9Row,
  duplicateClass6Row,
]);
const mixedParsed = parseUniversalResultWorkbook(mixedBuf, { defaultSession: "2024-25" });
assert.equal(mixedParsed.rows.length, 3);
assert.equal(mixedParsed.hasSessionColumn, false);
assert.equal(mixedParsed.detectedTitleSession, "2024-25");
assert.equal(mixedParsed.rows[0].errors.length, 0);
assert.equal(mixedParsed.rows[1].errors.length, 0);
assert.equal(mixedParsed.rows[1].class_no, 9);
assert.equal(mixedParsed.rows[1].session, "2024-25");
assert.ok(mixedParsed.rows[2].errors.some((e) => e.includes("Duplicate Roll No. 601")));

// 11. Class 9 template, Photo 2 exact numbers (ADITY: 201 + 124 + 196 = 521 / 1020 = 51.08% PASS), and round-trip export/import
const c9Tpl = createResultTemplate(9, DEFAULT_CLASS_9_CONFIG);
const c9TplParsed = parseUniversalResultWorkbook(
  c9Tpl.buffer.slice(c9Tpl.byteOffset, c9Tpl.byteOffset + c9Tpl.byteLength),
  { defaultSession: "2025-26", getConfigForClass: () => DEFAULT_CLASS_9_CONFIG }
);
assert.equal(c9TplParsed.rows.length, 0);

const adityMarks = {
  half_yearly: {
    hindi: { marks: 30, is_absent: false },
    english: { marks: 29, is_absent: false },
    math_home_science: { marks: 25, is_absent: false },
    social_science: { marks: 40, is_absent: false },
    science: { marks: 35, is_absent: false },
    art: { marks: 42, is_absent: false },
  },
  monthly: {
    hindi: { marks: 22, is_absent: false },
    english: { marks: 19, is_absent: false },
    math_home_science: { marks: 21, is_absent: false },
    social_science: { marks: 19, is_absent: false },
    science: { marks: 20, is_absent: false },
    art: { marks: 23, is_absent: false },
  },
  annual: {
    hindi: { marks: 24, is_absent: false },
    english: { marks: 25, is_absent: false },
    math_home_science: { marks: 42, is_absent: false },
    social_science: { marks: 42, is_absent: false },
    science: { marks: 40, is_absent: false },
    art: { marks: 23, is_absent: false },
  },
};
const adityCalc = calculateStudentResult(adityMarks, DEFAULT_CLASS_9_CONFIG);
assert.equal(adityCalc.half_yearly_total, 201);
assert.equal(adityCalc.monthly_total, 124);
assert.equal(adityCalc.annual_total, 196);
assert.equal(adityCalc.grand_total, 521);
assert.equal(adityCalc.percentage, 51.08);
assert.equal(adityCalc.result, "PASS");

const c9Exported = buildResultWorkbook(9, DEFAULT_CLASS_9_CONFIG, [
  {
    roll_no: 926,
    register_no: "922",
    class_no: 9,
    session: "2025-26",
    name: "ADITY",
    father_name: "RAJU SINGH",
    mother_name: "ANJALI DEVI",
    dob: "2011-12-25",
    marks: adityMarks,
    monthly_total: adityCalc.monthly_total,
    half_yearly_total: adityCalc.half_yearly_total,
    annual_total: adityCalc.annual_total,
    grand_total: adityCalc.grand_total,
    percentage: adityCalc.percentage,
    result: adityCalc.result,
  },
]);
const c9Reparsed = parseUniversalResultWorkbook(
  c9Exported.buffer.slice(c9Exported.byteOffset, c9Exported.byteOffset + c9Exported.byteLength),
  { defaultSession: "2025-26", getConfigForClass: () => DEFAULT_CLASS_9_CONFIG }
);
assert.equal(c9Reparsed.rows.length, 1);
assert.equal(c9Reparsed.rows[0].errors.length, 0);
assert.equal(c9Reparsed.rows[0].warnings.length, 0);
assert.equal(c9Reparsed.rows[0].grand_total, 521);
assert.equal(c9Reparsed.rows[0].percentage, 51.08);

// 12. Class 11 template, Science & Arts streams, Theory+Practical, Naitik/Khel excluded from 1000 total
const c11Tpl = createResultTemplate(11, DEFAULT_CLASS_11_CONFIG);
const c11TplParsed = parseUniversalResultWorkbook(
  c11Tpl.buffer.slice(c11Tpl.byteOffset, c11Tpl.byteOffset + c11Tpl.byteLength),
  { defaultSession: "2025-26", getConfigForClass: () => DEFAULT_CLASS_11_CONFIG }
);
assert.equal(c11TplParsed.rows.length, 0);

const c11ScienceMarks = {
  monthly: {},
  half_yearly: {
    hindi: { marks: 75, is_absent: false },
    english: { marks: 70, is_absent: false },
    physics: { marks: 48, is_absent: false, practical_marks: 25, is_practical_absent: false },
    chemistry: { marks: 45, is_absent: false, practical_marks: 24, is_practical_absent: false },
    mathematics: { marks: 80, is_absent: false },
    naitik_khel: { marks: 60, is_absent: false, practical_marks: 25, is_practical_absent: false },
  },
  annual: {
    hindi: { marks: 80, is_absent: false },
    english: { marks: 72, is_absent: false },
    physics: { marks: 52, is_absent: false, practical_marks: 26, is_practical_absent: false },
    chemistry: { marks: 50, is_absent: false, practical_marks: 25, is_practical_absent: false },
    mathematics: { marks: 85, is_absent: false },
    naitik_khel: { marks: 64, is_absent: false, practical_marks: 26, is_practical_absent: false },
  },
};
const c11SciConfig = getEffectiveConfigForStudent(11, DEFAULT_CLASS_11_CONFIG, "science_math", c11ScienceMarks);
const c11SciCalc = calculateStudentResult(c11ScienceMarks, c11SciConfig);
// HY = 75+70+73+69+80 = 367, Ann = 80+72+78+75+85 = 390, Grand = 757 / 1000 = 75.7% (naitik_khel excluded!)
assert.equal(c11SciCalc.monthly_total, 0);
assert.equal(c11SciCalc.half_yearly_total, 367);
assert.equal(c11SciCalc.annual_total, 390);
assert.equal(c11SciCalc.grand_total, 757);
assert.equal(c11SciCalc.percentage, 75.7);
assert.equal(c11SciCalc.result, "PASS");

const c11ArtsMarks = {
  monthly: {},
  half_yearly: {
    hindi: { marks: 65, is_absent: false },
    english: { marks: 60, is_absent: false },
    sociology: { marks: 70, is_absent: false },
    home_science: { marks: 45, is_absent: false, practical_marks: 25, is_practical_absent: false },
    art: { marks: 75, is_absent: false },
    naitik_khel: { marks: 80, is_absent: false },
  },
  annual: {
    hindi: { marks: 68, is_absent: false },
    english: { marks: 62, is_absent: false },
    sociology: { marks: 72, is_absent: false },
    home_science: { marks: 48, is_absent: false, practical_marks: 26, is_practical_absent: false },
    art: { marks: 78, is_absent: false },
    naitik_khel: { marks: 84, is_absent: false },
  },
};
const c11ArtsConfig = getEffectiveConfigForStudent(11, DEFAULT_CLASS_11_CONFIG, "arts", c11ArtsMarks);
const c11ArtsCalc = calculateStudentResult(c11ArtsMarks, c11ArtsConfig);
// HY = 65+60+70+70+75 = 340, Ann = 68+62+72+74+78 = 354, Grand = 694 / 1000 = 69.4%
assert.equal(c11ArtsCalc.grand_total, 694);
assert.equal(c11ArtsCalc.percentage, 69.4);

const c11Exported = buildResultWorkbook(11, DEFAULT_CLASS_11_CONFIG, [
  {
    roll_no: 1101,
    register_no: "REG-1101",
    class_no: 11,
    session: "2025-26",
    stream: "science_math",
    name: "Aarav Kumar",
    father_name: "Mahesh Kumar",
    mother_name: "Sunita Devi",
    dob: "2009-04-15",
    marks: c11ScienceMarks,
    monthly_total: 0,
    half_yearly_total: c11SciCalc.half_yearly_total,
    annual_total: c11SciCalc.annual_total,
    grand_total: c11SciCalc.grand_total,
    percentage: c11SciCalc.percentage,
    result: c11SciCalc.result,
  },
  {
    roll_no: 1102,
    register_no: "REG-1102",
    class_no: 11,
    session: "2025-26",
    stream: "arts",
    name: "Pooja Sharma",
    father_name: "Dinesh Sharma",
    mother_name: "Rekha Devi",
    dob: "2009-08-20",
    marks: c11ArtsMarks,
    monthly_total: 0,
    half_yearly_total: c11ArtsCalc.half_yearly_total,
    annual_total: c11ArtsCalc.annual_total,
    grand_total: c11ArtsCalc.grand_total,
    percentage: c11ArtsCalc.percentage,
    result: c11ArtsCalc.result,
  },
]);
const c11Reparsed = parseUniversalResultWorkbook(
  c11Exported.buffer.slice(c11Exported.byteOffset, c11Exported.byteOffset + c11Exported.byteLength),
  { defaultSession: "2025-26", getConfigForClass: () => DEFAULT_CLASS_11_CONFIG }
);
assert.equal(c11Reparsed.rows.length, 2);
assert.equal(c11Reparsed.rows[0].errors.length, 0);
assert.equal(c11Reparsed.rows[0].warnings.length, 0);
assert.equal(c11Reparsed.rows[0].stream, "science_math");
assert.equal(c11Reparsed.rows[0].grand_total, 757);
assert.equal(c11Reparsed.rows[0].marks.half_yearly.physics.marks, 48);
assert.equal(c11Reparsed.rows[0].marks.half_yearly.physics.practical_marks, 25);
assert.equal(c11Reparsed.rows[0].marks.annual.naitik_khel.marks, 64);
assert.equal(c11Reparsed.rows[1].errors.length, 0);
assert.equal(c11Reparsed.rows[1].warnings.length, 0);
assert.equal(c11Reparsed.rows[1].stream, "arts");
assert.equal(c11Reparsed.rows[1].grand_total, 694);

const c11Payload = buildResultDataFromRecord({
  schoolName: "Smt. Champi Devi Inter College",
  session: "2025-26",
  classNo: 11,
  stream: "science_math",
  rollNo: 1101,
  registerNo: "REG-1101",
  studentName: "Aarav Kumar",
  fatherName: "Mahesh Kumar",
  motherName: "Sunita Devi",
  dateOfBirth: "2009-04-15",
  monthlyTotal: 0,
  halfYearlyTotal: 367,
  annualTotal: 390,
  grandTotal: 757,
  percentage: 75.7,
  result: "PASS",
  rank: 1,
  config: DEFAULT_CLASS_11_CONFIG,
  marks: c11ScienceMarks,
});
assert.equal(c11Payload.total.max, 1000);
assert.equal(c11Payload.subjects.length, 6);
assert.equal(c11Payload.subjects[5].isAggregate, false);
assert.equal(c11Payload.subjects[2].halfYearly.theory, 48);
assert.equal(c11Payload.subjects[2].halfYearly.practical, 25);
assert.equal(c11Payload.subjects[2].halfYearly.obtain, 73);

console.log("ALL RESULTS UNIT & ACCEPTANCE TESTS PASSED");
