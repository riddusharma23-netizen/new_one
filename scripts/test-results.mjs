import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import {
  buildResultWorkbook,
  calculateStudentResult,
  computeDivision,
  createResultTemplate,
  detectResultWorkbookClass,
  normalizeName,
  parseDobValue,
  parseResultWorkbook,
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

console.log("ALL RESULTS UNIT & ACCEPTANCE TESTS PASSED");
