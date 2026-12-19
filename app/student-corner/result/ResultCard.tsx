"use client";

import { useEffect } from "react";
import { Download, RotateCcw } from "lucide-react";
import Class9Marksheet from "./Class9Marksheet";
import Class11Marksheet from "./Class11Marksheet";
import type { ExamSummary, ResultData, ResultSubject, SubjectMarks } from "./types";

const SUBJECT_LABELS: Record<string, string> = {
  हिंदी: "Hindi (Language)",
  गणित: "Mathematics",
  संस्कृत: "Sanskrit",
  अंग्रेजी: "English",
  विज्ञान: "Science",
  "सामजिक विज्ञान": "Social Studies",
  कंप्यूटर: "Computer",
  "सामान्य ज्ञान": "General Knowledge",
  "खेल एवं शा.शिक्षा": "Sports & Physical Exercise",
  कला: "Art",
};

function academicYear(session: string) {
  const [start] = session.split("-");
  const nextYear = Number(start) + 1;
  return Number.isNaN(nextYear) ? session : `${start} - ${nextYear}`;
}

function dateInWords(value: string | null) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function dateInFigures(value: string | null) {
  if (!value) return "";
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

function formatMarkDisplay(marks: SubjectMarks | ExamSummary) {
  if ("isAbsent" in marks && marks.isAbsent) return "AB";
  if (marks.obtain === null || marks.obtain === undefined) return "-";
  return marks.obtain;
}

function MarkCells({ marks }: { marks: SubjectMarks | ExamSummary }) {
  const display = formatMarkDisplay(marks);
  return (
    <>
      <td>{marks.max ?? ""}</td>
      <td className={display === "AB" ? "font-bold text-amber-700" : ""}>{display}</td>
    </>
  );
}

function SubjectsTable({
  subjects,
  data,
  showGrandTotal = false,
}: {
  subjects: ResultSubject[];
  data: ResultData;
  showGrandTotal?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="result-report__table min-w-[540px]">
        <colgroup>
          <col className="result-report__subject-column" />
          {Array.from({ length: 8 }, (_, index) => (
            <col key={index} />
          ))}
        </colgroup>
        <thead>
          <tr className="result-report__exam-headings">
            <th rowSpan={2}>Subject</th>
            <th colSpan={2}>Monthly Exam</th>
            <th colSpan={2}>Half-Yearly Exam</th>
            <th colSpan={2}>Annual Exam</th>
            <th colSpan={2}>Total</th>
          </tr>
          <tr className="result-report__marks-headings">
            <th>Max.</th>
            <th>Marks</th>
            <th>Max.</th>
            <th>Marks</th>
            <th>Max.</th>
            <th>Marks</th>
            <th>Max.</th>
            <th>Marks</th>
          </tr>
        </thead>
        <tbody>
          {subjects.map((subject, index) => (
            <tr key={`${subject.subject}-${index}`}>
              <td className="result-report__subject-name">
                {SUBJECT_LABELS[subject.subject] ?? subject.subject}
              </td>
              <MarkCells marks={subject.monthly} />
              <MarkCells marks={subject.halfYearly} />
              <MarkCells marks={subject.annual} />
              <MarkCells marks={subject.total} />
            </tr>
          ))}
        </tbody>
        {showGrandTotal && (
          <tfoot>
            <tr>
              <th className="result-report__subject-name">Grand Total</th>
              <MarkCells marks={data.exams.MONTHLY} />
              <MarkCells marks={data.exams.HALF_YEARLY} />
              <MarkCells marks={data.exams.ANNUAL} />
              <MarkCells marks={data.total} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function SummaryField({
  label,
  value = "",
  badge,
}: {
  label: string;
  value?: string;
  badge?: "PASS" | "FAIL";
}) {
  return (
    <div className="result-report__summary-field">
      <span>{label}</span>
      {badge ? (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
            badge === "PASS"
              ? "bg-emerald-100 text-emerald-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {value}
        </span>
      ) : (
        <strong>{value}</strong>
      )}
    </div>
  );
}

export default function ResultCard({
  data,
  onReset,
}: {
  data: ResultData;
  onReset?: () => void;
}) {
  const classNum = Number(String(data.class ?? "").replace(/\D/g, ""));
  const isClass9 = classNum === 9;
  const isClass11 = classNum === 11;
  const isLandscape = isClass9 || isClass11;
  const pageRule = isLandscape
    ? "@page { size: A4 landscape; margin: 6mm; }"
    : "@page { size: A4 portrait; margin: 7mm; }";

  // Keep @page orientation synced for both the Download button and Ctrl+P.
  useEffect(() => {
    const printStyles = document.createElement("style");
    printStyles.media = "print";
    printStyles.dataset.resultPageRule = "true";
    printStyles.textContent = pageRule;
    document.head.appendChild(printStyles);
    return () => {
      printStyles.remove();
    };
  }, [pageRule]);

  function downloadResult() {
    const originalTitle = document.title;
    const safeName = data.studentName.trim().replace(/[^a-z0-9]+/gi, "-");
    const printStyles = document.createElement("style");
    printStyles.media = "print";
    printStyles.textContent = pageRule;
    document.head.appendChild(printStyles);
    document.title = `${safeName}-${data.session}-class-${classNum || data.class}-result`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = originalTitle;
        printStyles.remove();
      },
      { once: true }
    );
    window.print();
  }

  return (
    <div className="result-print-area">
      <div className="result-report__download no-print flex-wrap">
        <button
          type="button"
          onClick={downloadResult}
          className="inline-flex items-center gap-2 rounded-full bg-[#B60F17] px-5 py-3 font-semibold text-white shadow-md transition hover:bg-[#920b12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
        >
          <Download size={18} />
          Print / Download PDF
        </button>
        {onReset ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RotateCcw size={16} />
            Check another result
          </button>
        ) : null}
        <p className="w-full text-center sm:w-auto">
          {isLandscape
            ? "Choose “Save as PDF” in A4 Landscape mode."
            : "Choose “Save as PDF” in the print dialog."}
        </p>
      </div>

      {isClass9 ? (
        <Class9Marksheet data={data} />
      ) : isClass11 ? (
        <Class11Marksheet data={data} />
      ) : (
        <article className="result-report">
        <header className="result-report__header">
          <h1>{data.schoolName || "Smt. Champi Devi Inter College"}</h1>
          <p>Jamon, Aligarh</p>
        </header>

        <div className="result-report__title">
          <h2>Examination Result {data.session}</h2>
          <p>Academic year {academicYear(data.session)}</p>
        </div>

        <section className="result-report__student-details">
          <div className="result-report__student-fields">
            <SummaryField label="Student’s name" value={data.studentName} />
            <SummaryField label="Father’s name (Mr.)" value={data.fatherName || "-"} />
            <SummaryField label="Mother’s name (Mrs.)" value={data.motherName || "-"} />
            <SummaryField label="Class" value={data.class} />
            <SummaryField label="Student register no." value={data.registrationNo || "-"} />
            <SummaryField label="Roll no." value={data.rollNo} />
            <SummaryField
              label="Date of birth (in words)"
              value={dateInWords(data.dateOfBirth) || "-"}
            />
            <SummaryField
              label="Date of birth (in figures)"
              value={dateInFigures(data.dateOfBirth) || "-"}
            />
          </div>
          <div className="result-report__photo" aria-label="Student photo placeholder">
            Student Photo
          </div>
        </section>

        <section className="result-report__tables" aria-label="Subject marks">
          <SubjectsTable subjects={data.subjects.slice(0, 6)} data={data} />
          <SubjectsTable subjects={data.subjects.slice(6)} data={data} showGrandTotal />
        </section>

        <section className="result-report__summary">
          <h3>Result Summary</h3>
          <div className="result-report__summary-grid">
            <SummaryField
              label="Grand Total"
              value={
                data.total.obtain !== null && data.total.max !== null
                  ? `${data.total.obtain} / ${data.total.max}`
                  : "-"
              }
            />
            <SummaryField
              label="Percentage"
              value={data.total.percentage === null ? "-" : `${data.total.percentage.toFixed(2)}%`}
            />
            <SummaryField
              label="Result"
              value={data.total.status}
              badge={data.total.status}
            />
            <SummaryField
              label="Division (I / II / III)"
              value={data.total.division || "-"}
            />
            <SummaryField
              label="Class rank"
              value={data.total.rank ? `#${data.total.rank}` : "-"}
            />
            <SummaryField label="Conduct" value="Good" />
          </div>
          <div className="px-3 py-2 border-t border-gray-400 flex items-center justify-between text-xs font-semibold">
            <span>Attendance</span>
            <span className="flex-1 mx-4 border-b border-dotted border-gray-400"></span>
            <span>75%</span>
          </div>
        </section>

        <footer className="result-report__signatures">
          <div>Exam Controller</div>
          <div>Principal</div>
        </footer>
        </article>
      )}
    </div>
  );
}
