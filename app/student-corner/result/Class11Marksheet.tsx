"use client";

import type { ResultData, ResultSubject } from "./types";
import {
  formatFullSession,
  formatMarkCell,
  formatPartCell,
  formatShortDob,
} from "./marksheet-utils";

const STREAM_HINDI_LABELS: Record<string, string> = {
  science_math: "विज्ञान (गणित)",
  science_bio: "विज्ञान (जीव विज्ञान)",
  arts: "कला वर्ग",
};

const DIVISION_HINDI_LABELS: Record<string, string> = {
  First: "प्रथम",
  Second: "द्वितीय",
  Third: "तृतीय",
};

const CLASS_11_SUBJECT_HINDI: Record<string, string> = {
  hindi: "हिन्दी",
  english: "अंग्रेजी",
  physics: "भौतिक विज्ञान",
  chemistry: "रसायन विज्ञान",
  mathematics: "गणित",
  biology: "जीव विज्ञान",
  sociology: "समाज शास्त्र",
  home_science: "गृह विज्ञान",
  art: "कला",
  naitik_khel: "नै. खेल एवं शारी. शिक्षा",
  Hindi: "हिन्दी",
  English: "अंग्रेजी",
  Physics: "भौतिक विज्ञान",
  Chemistry: "रसायन विज्ञान",
  Mathematics: "गणित",
  Biology: "जीव विज्ञान",
  Sociology: "समाज शास्त्र",
  "Home Science": "गृह विज्ञान",
  Art: "कला",
};

function resolveClass11SubjectLabel(subject: ResultSubject): string {
  if (subject.subjectKey && CLASS_11_SUBJECT_HINDI[subject.subjectKey]) {
    return CLASS_11_SUBJECT_HINDI[subject.subjectKey];
  }
  return CLASS_11_SUBJECT_HINDI[subject.subject] ?? subject.subject;
}

function sumPart(
  subjects: ResultSubject[],
  exam: "halfYearly" | "annual",
  part: "theory" | "practical"
): string {
  let sum = 0;
  let hasAny = false;
  for (const s of subjects) {
    const cell = s[exam];
    if (part === "theory") {
      const val =
        cell.theory !== undefined
          ? cell.theory
          : cell.obtain;
      if (val !== null && val !== undefined && !cell.isAbsent) {
        sum += Number(val);
        hasAny = true;
      }
    } else if (
      cell.practical !== null &&
      cell.practical !== undefined &&
      !cell.isPracticalAbsent
    ) {
      sum += Number(cell.practical);
      hasAny = true;
    }
  }
  return hasAny ? String(Math.round((sum + Number.EPSILON) * 100) / 100) : "-";
}

export default function Class11Marksheet({ data }: { data: ResultData }) {
  const fullSession = formatFullSession(data.session);
  const dobText = formatShortDob(data.dateOfBirth) || "-";
  const streamLabel = data.stream ? STREAM_HINDI_LABELS[data.stream] ?? "" : "";
  const isPass = data.total.status === "PASS";
  const pctText =
    data.total.percentage === null ? "-" : `${data.total.percentage.toFixed(2)}%`;
  const divisionHindi = data.total.division
    ? DIVISION_HINDI_LABELS[data.total.division] ?? data.total.division
    : "-";

  const aggregateSubjects = data.subjects.filter((s) => s.isAggregate !== false);
  const extraSubjects = data.subjects.filter((s) => s.isAggregate === false);

  const hyMax = data.exams.HALF_YEARLY.max ?? 500;
  const hyObtain = data.exams.HALF_YEARLY.obtain;
  const hySatisfactory =
    hyObtain !== null && hyMax > 0
      ? (hyObtain / hyMax) * 100 >= 33
        ? "सन्तोषजनक"
        : "असन्तोषजनक"
      : "-";

  const weakSubjects = aggregateSubjects
    .filter((sub) => {
      const max = sub.halfYearly.max ?? 0;
      const obt = sub.halfYearly.obtain;
      return max > 0 && obt !== null && (obt / max) * 100 < 33;
    })
    .map((sub) => resolveClass11SubjectLabel(sub));

  const distinctionSubjects = aggregateSubjects
    .filter((sub) => {
      const max = sub.total.max ?? 0;
      const obt = sub.total.obtain;
      return max > 0 && obt !== null && (obt / max) * 100 >= 75;
    })
    .map((sub) => resolveClass11SubjectLabel(sub));

  // Total body rows: aggregate subjects + 1 "सम्पूर्ण योग" + extra subjects (e.g. नै. खेल एवं शारी. शिक्षा)
  const totalSpanRows = aggregateSubjects.length + 1 + extraSubjects.length;

  return (
    <div className="marksheet-scroll">
      <article className="marksheet-sheet marksheet-11">
        {/* School Header matching Photo 2 style */}
        <header className="marksheet-11__header">
          <div className="marksheet-11__logo-wrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="श्रीमती चम्पी देवी इण्टर कॉलेज लोगो"
              className="marksheet-11__logo"
            />
          </div>
          <div className="marksheet-11__school-title">
            <h1>श्रीमती चम्पी देवी इण्टर कॉलेज जमों (अलीगढ़)</h1>
            <p className="marksheet-11__subtitle">
              <span>प्रगति पत्र वर्ष {fullSession}</span>
            </p>
          </div>
          <div className="marksheet-11__phone">9548494951</div>
        </header>

        {/* Student Details (exact labels from Photo 1) */}
        <section className="marksheet-11__student-info" aria-label="Student Details">
          <div className="marksheet-11__info-row marksheet-11__info-row--3">
            <div className="marksheet-11__info-field">
              <span>नाम छात्र/छात्रा :</span>
              <strong>{data.studentName}</strong>
            </div>
            <div className="marksheet-11__info-field">
              <span>पिता का नाम श्री :</span>
              <strong>{data.fatherName || "-"}</strong>
            </div>
            <div className="marksheet-11__info-field">
              <span>माता का नाम :</span>
              <strong>{data.motherName || "-"}</strong>
            </div>
          </div>
          <div className="marksheet-11__info-row marksheet-11__info-row--4">
            <div className="marksheet-11__info-field">
              <span>कक्षा व वर्ग :</span>
              <strong>
                {data.class}
                {streamLabel ? ` · ${streamLabel}` : ""}
              </strong>
            </div>
            <div className="marksheet-11__info-field">
              <span>जन्मतिथि :</span>
              <strong>{dobText}</strong>
            </div>
            <div className="marksheet-11__info-field">
              <span>अनुक्रमांक :</span>
              <strong>{data.rollNo}</strong>
            </div>
            <div className="marksheet-11__info-field">
              <span>छात्र पंजिका संख्या :</span>
              <strong>{data.registrationNo || "-"}</strong>
            </div>
          </div>
        </section>

        {/* Main Pragati Patra Table */}
        <section aria-label="Subject Marks">
          <table className="marksheet-11__table">
            <colgroup>
              <col style={{ width: "4.2%" }} />
              <col style={{ width: "12.3%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "5.5%" }} />
              <col style={{ width: "6.5%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "5.5%" }} />
              <col style={{ width: "6.5%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "5.5%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr>
                <th rowSpan={2} className="marksheet-11__serial-head">
                  क्रमांक
                </th>
                <th rowSpan={2}>विषय</th>
                <th rowSpan={2}>पूर्णांक</th>
                <th colSpan={3}>अर्द्धवार्षिक परीक्षा प्राप्तांक</th>
                <th rowSpan={2}>विशेष विवरण अर्द्ध वार्षिक परीक्षा</th>
                <th rowSpan={2}>पूर्णांक</th>
                <th colSpan={3}>वार्षिक परीक्षा प्राप्तांक</th>
                <th colSpan={2}>महायोग</th>
                <th rowSpan={2}>परीक्षाफल</th>
              </tr>
              <tr>
                <th>प्राप्तांक</th>
                <th>प्रयोगात्मक</th>
                <th>योग</th>
                <th>प्राप्तांक</th>
                <th>प्रयोगात्मक</th>
                <th>योग</th>
                <th>पूर्णांक</th>
                <th>प्राप्तांक</th>
              </tr>
            </thead>
            <tbody>
              {aggregateSubjects.map((sub, index) => (
                <tr key={`${sub.subjectKey ?? sub.subject}-${index}`}>
                  <td>{index + 1}.</td>
                  <td className="marksheet-11__subject">
                    {resolveClass11SubjectLabel(sub)}
                  </td>
                  <td>{sub.halfYearly.max ?? 100}</td>
                  <td>{formatPartCell(sub.halfYearly, "theory")}</td>
                  <td>
                    {sub.hasPractical
                      ? formatPartCell(sub.halfYearly, "practical")
                      : "-"}
                  </td>
                  <td className="font-semibold">
                    {formatMarkCell(sub.halfYearly)}
                  </td>

                  {index === 0 ? (
                    <td
                      rowSpan={totalSpanRows}
                      className="marksheet-11__side-panel"
                    >
                      <div className="marksheet-11__panel-block">
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            उपस्थिति
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            परीक्षाफल
                          </span>
                          <span className="marksheet-11__panel-val font-bold">
                            {hySatisfactory}
                          </span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            कक्षा में स्थान
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            वर्ग में स्थान
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__weak-box">
                          <p className="marksheet-11__weak-title">
                            निम्न विषयों में छात्र/छात्रा कमजोर है ध्यान दें:-
                          </p>
                          <p className="marksheet-11__weak-list">
                            {weakSubjects.length > 0
                              ? weakSubjects.join(", ")
                              : "कोई नहीं"}
                          </p>
                        </div>
                      </div>
                    </td>
                  ) : null}

                  <td>{sub.annual.max ?? 100}</td>
                  <td>{formatPartCell(sub.annual, "theory")}</td>
                  <td>
                    {sub.hasPractical
                      ? formatPartCell(sub.annual, "practical")
                      : "-"}
                  </td>
                  <td className="font-semibold">
                    {formatMarkCell(sub.annual)}
                  </td>
                  <td>{sub.total.max ?? 200}</td>
                  <td className="font-bold">{formatMarkCell(sub.total)}</td>

                  {index === 0 ? (
                    <td
                      rowSpan={totalSpanRows}
                      className="marksheet-11__side-panel"
                    >
                      <div className="marksheet-11__panel-block">
                        <div className="marksheet-11__panel-item">
                          <span
                            className={
                              isPass
                                ? "marksheet-11__result-pill marksheet-11__result-pill--pass"
                                : "marksheet-11__result-pill marksheet-11__result-pill--fail"
                            }
                          >
                            {isPass ? "उत्तीर्ण" : "अनुत्तीर्ण"}
                          </span>
                          <strong className="text-[12px] text-slate-900">
                            {pctText}
                          </strong>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            श्रेणी
                          </span>
                          <span className="marksheet-11__panel-val font-bold">
                            {divisionHindi}
                          </span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            कृपांक
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            वर्ग में स्थान
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            कक्षा में स्थान
                          </span>
                          <span className="marksheet-11__panel-val font-bold">
                            {data.total.rank ? `#${data.total.rank}` : "—"}
                          </span>
                        </div>
                        <div className="marksheet-11__panel-item marksheet-11__panel-item--col">
                          <span className="marksheet-11__panel-label">
                            विशेष योग्यता
                          </span>
                          <span className="marksheet-11__panel-val text-[9.5px] leading-tight">
                            {distinctionSubjects.length > 0
                              ? distinctionSubjects.join(", ")
                              : "—"}
                          </span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            अधिवेशन
                          </span>
                          <span className="marksheet-11__panel-val font-semibold">
                            {fullSession}
                          </span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            उपस्थिति
                          </span>
                          <span className="marksheet-11__panel-val">—</span>
                        </div>
                        <div className="marksheet-11__panel-item">
                          <span className="marksheet-11__panel-label">
                            आचरण/चरित्र
                          </span>
                          <span className="marksheet-11__panel-val font-semibold">
                            उत्तम
                          </span>
                        </div>
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}

              {/* Grand Total Row (सम्पूर्ण योग) */}
              <tr className="marksheet-11__total-row">
                <td></td>
                <th className="marksheet-11__subject">सम्पूर्ण योग</th>
                <td>{data.exams.HALF_YEARLY.max ?? 500}</td>
                <td>{sumPart(aggregateSubjects, "halfYearly", "theory")}</td>
                <td>{sumPart(aggregateSubjects, "halfYearly", "practical")}</td>
                <td className="marksheet-11__total-obtain">
                  {data.exams.HALF_YEARLY.obtain ?? "-"}
                </td>
                <td>{data.exams.ANNUAL.max ?? 500}</td>
                <td>{sumPart(aggregateSubjects, "annual", "theory")}</td>
                <td>{sumPart(aggregateSubjects, "annual", "practical")}</td>
                <td className="marksheet-11__total-obtain">
                  {data.exams.ANNUAL.obtain ?? "-"}
                </td>
                <td>{data.total.max ?? 1000}</td>
                <td className="marksheet-11__total-obtain">
                  {data.total.obtain ?? "-"}
                </td>
              </tr>

              {/* Non-Aggregate Extra Subject Row (नै. खेल एवं शारी. शिक्षा) */}
              {extraSubjects.map((sub, idx) => (
                <tr
                  key={`${sub.subjectKey ?? sub.subject}-extra-${idx}`}
                  className="marksheet-11__extra-row"
                >
                  <td>*</td>
                  <td className="marksheet-11__subject">
                    {resolveClass11SubjectLabel(sub)}
                  </td>
                  <td>{sub.halfYearly.max ?? 100}</td>
                  <td>{formatPartCell(sub.halfYearly, "theory")}</td>
                  <td>{formatPartCell(sub.halfYearly, "practical")}</td>
                  <td className="font-semibold">
                    {formatMarkCell(sub.halfYearly)}
                  </td>
                  <td>{sub.annual.max ?? 100}</td>
                  <td>{formatPartCell(sub.annual, "theory")}</td>
                  <td>{formatPartCell(sub.annual, "practical")}</td>
                  <td className="font-semibold">
                    {formatMarkCell(sub.annual)}
                  </td>
                  <td>{sub.total.max ?? 200}</td>
                  <td className="font-bold">{formatMarkCell(sub.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Footer Signature Section matching Photo 1 */}
        <footer className="marksheet-11__footer">
          <div className="marksheet-11__sig-list">
            <div className="marksheet-11__sig-row">
              <span>कक्षाध्यापक के हस्ताक्षर</span>
            </div>
            <div className="marksheet-11__sig-row">
              <span>निरीक्षक के हस्ताक्षर</span>
            </div>
            <div className="marksheet-11__sig-row">
              <span>संस्था प्रधान के हस्ताक्षर</span>
            </div>
            <div className="marksheet-11__sig-row">
              <span>पिता/संरक्षक के हस्ताक्षर</span>
            </div>
          </div>

          <div className="marksheet-11__remarks-box">
            <div className="marksheet-11__remarks-row">
              <span>नोट: नै. खेल एवं शारी. शिक्षा के अंक सम्पूर्ण योग (1000) में सम्मिलित नहीं हैं।</span>
            </div>
            <div className="marksheet-11__remarks-row"></div>
            <div className="marksheet-11__remarks-row"></div>
            <div className="marksheet-11__remarks-row"></div>
          </div>

          <div className="marksheet-11__seal-box">
            <span>हस्ताक्षर व सील संस्था प्रधान</span>
          </div>
        </footer>
      </article>
    </div>
  );
}
