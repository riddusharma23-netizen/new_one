"use client";

import type { ResultData, ResultSubject } from "./types";
import {
  formatFullSession,
  formatMarkCell,
  formatShortDob,
} from "./marksheet-utils";

const CLASS_9_SUBJECT_HINDI: Record<string, string> = {
  hindi: "हिन्दी",
  english: "अंग्रेजी",
  math_home_science: "गणित/गृह विज्ञान",
  mathematics: "गणित/गृह विज्ञान",
  social_science: "सामाजिक विज्ञान",
  science: "विज्ञान",
  art: "कला",
  Hindi: "हिन्दी",
  English: "अंग्रेजी",
  Mathematics: "गणित/गृह विज्ञान",
  "Social Science": "सामाजिक विज्ञान",
  Science: "विज्ञान",
  Art: "कला",
};

function resolveClass9SubjectLabel(subject: ResultSubject): string {
  if (subject.subjectKey && CLASS_9_SUBJECT_HINDI[subject.subjectKey]) {
    return CLASS_9_SUBJECT_HINDI[subject.subjectKey];
  }
  return CLASS_9_SUBJECT_HINDI[subject.subject] ?? subject.subject;
}

export default function Class9Marksheet({ data }: { data: ResultData }) {
  const subjects = data.subjects;
  const fullSession = formatFullSession(data.session);
  const dobText = formatShortDob(data.dateOfBirth) || "-";
  const isPass = data.total.status === "PASS";
  const pctText =
    data.total.percentage === null ? "-" : `${data.total.percentage.toFixed(2)}%`;

  return (
    <div className="marksheet-scroll">
      <article className="marksheet-sheet marksheet-9">
        {/* School Header */}
        <header className="marksheet-9__header">
          <div className="marksheet-9__logo-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="श्रीमती चम्पी देवी इण्टर कॉलेज लोगो"
              className="marksheet-9__logo"
            />
          </div>
          <div className="marksheet-9__school-title">
            <h1>श्रीमती चम्पी देवी इण्टर कॉलेज जमों (अलीगढ़)</h1>
          </div>
          <div className="marksheet-9__phone">9548494951</div>
        </header>

        <div className="marksheet-9__subtitle">
          <span>अंकपत्र सत्र {fullSession}</span>
        </div>

        {/* Student Details */}
        <section className="marksheet-9__details" aria-label="Student Details">
          <div className="marksheet-9__details-col">
            <div className="marksheet-9__field">
              <span>अनुक्रमांक</span>
              <span>:</span>
              <strong>{data.rollNo}</strong>
            </div>
            <div className="marksheet-9__field">
              <span>कक्षा</span>
              <span>:</span>
              <strong>{data.class}</strong>
            </div>
            <div className="marksheet-9__field">
              <span>छात्र/छात्रा नाम</span>
              <span>:</span>
              <strong>{data.studentName}</strong>
            </div>
            <div className="marksheet-9__field">
              <span>पिता का नाम</span>
              <span>:</span>
              <strong>{data.fatherName || "-"}</strong>
            </div>
            <div className="marksheet-9__field">
              <span>जन्म तिथि</span>
              <span>:</span>
              <strong>{dobText}</strong>
            </div>
          </div>

          <div className="marksheet-9__details-col">
            <div className="marksheet-9__field">
              <span>छात्र पंजिका सं०</span>
              <span>:</span>
              <strong>{data.registrationNo || "-"}</strong>
            </div>
            <div className="marksheet-9__field marksheet-9__field--spacer" aria-hidden="true">
              <span>&nbsp;</span>
              <span>&nbsp;</span>
              <strong>&nbsp;</strong>
            </div>
            <div className="marksheet-9__field">
              <span>माता का नाम</span>
              <span>:</span>
              <strong>{data.motherName || "-"}</strong>
            </div>
          </div>
        </section>

        {/* Marks Table */}
        <section aria-label="Subject Marks">
          <table className="marksheet-9__table">
            <colgroup>
              <col style={{ width: "17%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "17%" }} />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2}>विषय</th>
                <th colSpan={2}>अर्द्धवार्षिक परीक्षा</th>
                <th colSpan={2}>आन्तरिक मूल्यांकन</th>
                <th colSpan={2}>वार्षिक परीक्षा</th>
                <th rowSpan={2}>कुल पूर्णांक</th>
                <th rowSpan={2}>कुल प्राप्तांक</th>
                <th rowSpan={2}>परीक्षाफल</th>
              </tr>
              <tr>
                <th>पूर्णांक</th>
                <th>प्राप्तांक</th>
                <th>पूर्णांक</th>
                <th>प्राप्तांक</th>
                <th>पूर्णांक</th>
                <th>प्राप्तांक</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub, index) => (
                <tr key={`${sub.subjectKey ?? sub.subject}-${index}`}>
                  <td className="marksheet-9__subject">
                    {resolveClass9SubjectLabel(sub)}
                  </td>
                  <td>{sub.halfYearly.max ?? 70}</td>
                  <td>{formatMarkCell(sub.halfYearly)}</td>
                  <td>{sub.monthly.max ?? 30}</td>
                  <td>{formatMarkCell(sub.monthly)}</td>
                  <td>{sub.annual.max ?? 70}</td>
                  <td>{formatMarkCell(sub.annual)}</td>
                  <td>{sub.total.max ?? 170}</td>
                  <td>{formatMarkCell(sub.total)}</td>
                  {index === 0 ? (
                    <td
                      rowSpan={subjects.length + 1}
                      className="marksheet-9__result-cell"
                    >
                      <div className="marksheet-9__result-stack">
                        <span
                          className={
                            isPass
                              ? "marksheet-9__status marksheet-9__status--pass"
                              : "marksheet-9__status marksheet-9__status--fail"
                          }
                        >
                          {isPass ? "उत्तीर्ण" : "अनुत्तीर्ण"}
                        </span>
                        <div className="marksheet-9__pct-block">
                          <span className="marksheet-9__pct-label">प्रतिशत</span>
                          <strong className="marksheet-9__pct-value">
                            {pctText}
                          </strong>
                        </div>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
              <tr className="marksheet-9__total-row">
                <th>योग</th>
                <td>{data.exams.HALF_YEARLY.max ?? 420}</td>
                <td className="marksheet-9__total-obtain">
                  {data.exams.HALF_YEARLY.obtain ?? "-"}
                </td>
                <td>{data.exams.MONTHLY.max ?? 180}</td>
                <td className="marksheet-9__total-obtain">
                  {data.exams.MONTHLY.obtain ?? "-"}
                </td>
                <td>{data.exams.ANNUAL.max ?? 420}</td>
                <td className="marksheet-9__total-obtain">
                  {data.exams.ANNUAL.obtain ?? "-"}
                </td>
                <td>{data.total.max ?? 1020}</td>
                <td className="marksheet-9__total-obtain">
                  {data.total.obtain ?? "-"}
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* Footer Signatures */}
        <footer className="marksheet-9__signatures">
          <div className="marksheet-9__sig-line">ह० कक्षाध्यापक</div>
          <div className="marksheet-9__sig-center">ह० जाँचकर्ता</div>
          <div className="marksheet-9__sig-line">ह० प्रधानाचार्य</div>
        </footer>
      </article>
    </div>
  );
}
