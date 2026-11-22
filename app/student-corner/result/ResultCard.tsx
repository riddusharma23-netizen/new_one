"use client";

import { Download } from "lucide-react";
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

function MarkCells({ marks }: { marks: SubjectMarks | ExamSummary }) {
  return (
    <>
      <td>{marks.max ?? ""}</td>
      <td>{marks.obtain ?? ""}</td>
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
    <table className="result-report__table">
      <colgroup>
        <col className="result-report__subject-column" />
        {Array.from({ length: 8 }, (_, index) => (
          <col key={index} />
        ))}
      </colgroup>
      <thead>
        <tr className="result-report__exam-headings">
          <th rowSpan={2}>Subject</th>
          <th colSpan={2}>Two-Monthly Exam</th>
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
  );
}

function SummaryField({ label, value = "" }: { label: string; value?: string }) {
  return (
    <div className="result-report__summary-field">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export default function ResultCard({ data }: { data: ResultData }) {
  function downloadResult() {
    const originalTitle = document.title;
    const safeName = data.studentName.trim().replace(/[^a-z0-9]+/gi, "-");
    const printStyles = document.createElement("style");
    printStyles.media = "print";
    printStyles.textContent = "@page { size: A4 portrait; margin: 7mm; }";
    document.head.appendChild(printStyles);
    document.title = `${safeName}-${data.session}-result`;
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
      <div className="result-report__download no-print">
        <button
          type="button"
          onClick={downloadResult}
          className="inline-flex items-center gap-2 rounded-full bg-[#B60F17] px-5 py-3 font-semibold text-white shadow-md transition hover:bg-[#920b12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2"
        >
          <Download size={18} />
          Download Result PDF
        </button>
        <p>Choose “Save as PDF” in the print dialog.</p>
      </div>

      <article className="result-report">
        <header className="result-report__header">
          <h1>Smt. Champi Devi Inter College</h1>
          <p>Jamo, Aligarh</p>
        </header>

        <div className="result-report__title">
          <h2>School Result Card</h2>
          <p>Academic year {academicYear(data.session)}</p>
        </div>

        <section className="result-report__student-details">
          <div className="result-report__student-fields">
            <SummaryField label="Student’s name" value={data.studentName} />
            <SummaryField label="Father’s name (Mr.)" value={data.fatherName} />
            <SummaryField label="Mother’s name (Mrs.)" value={data.motherName} />
            <SummaryField label="Class" value={data.class} />
            <SummaryField label="Student register no." value={data.registrationNo} />
            <SummaryField label="Roll no." value={data.rollNo} />
            <SummaryField label="Date of birth (in words)" value={dateInWords(data.dateOfBirth)} />
            <SummaryField label="Date of birth (in figures)" value={dateInFigures(data.dateOfBirth)} />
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
            <SummaryField label="Pass / Fail" value={data.total.status} />
            <SummaryField
              label="Percentage"
              value={data.total.percentage === null ? "" : `${data.total.percentage}%`}
            />
            <SummaryField label="Division (I / II / III)" />
            <SummaryField label="Grace marks" />
            <SummaryField label="Class rank" />
            <SummaryField label="Special distinction" />
            <SummaryField label="Conduct" />
          </div>
        </section>

        <footer className="result-report__signatures">
          <div>Class Teacher’s Signature</div>
          <div>Examiner’s Signature</div>
          <div>Principal’s Signature</div>
        </footer>
      </article>
    </div>
  );
}
