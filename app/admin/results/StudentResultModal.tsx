"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, X } from "lucide-react";
import {
  ALL_CLASSES,
  CLASS_11_STREAM_OPTIONS,
  EXAMS,
  calculateStudentResult,
  computeMaxTotals,
  getDefaultSubjectConfigForClass,
  getEffectiveConfigForStudent,
  getSubjectPartLimits,
  inferClass11Stream,
  normalizeSessionValue,
  round2,
  type Class11Stream,
  type Exam,
  type ParsedMark,
  type ResultSettings,
  type SubjectConfig,
} from "@/lib/results";
import ResultCard from "@/app/student-corner/result/ResultCard";
import type { ResultData } from "@/app/student-corner/result/types";

export type StudentRecord = {
  id: number;
  session: string;
  class_no: number;
  stream?: Class11Stream | string | null;
  roll_no: number;
  register_no: string | null;
  name: string;
  father_name: string | null;
  mother_name: string | null;
  dob: string | null;
  monthly_total: number;
  half_yearly_total: number;
  annual_total: number;
  grand_total: number;
  percentage: number;
  result: "PASS" | "FAIL";
  is_published: boolean;
};

type CellInput = {
  marks: string;
  practical: string;
};

type MarksGrid = Record<Exam, Record<string, CellInput>>;

function toEditableGrid(
  config: SubjectConfig[],
  initialMarks?: Record<Exam, Record<string, ParsedMark>>
): MarksGrid {
  const grid: MarksGrid = { monthly: {}, half_yearly: {}, annual: {} };
  for (const exam of EXAMS) {
    for (const s of config) {
      const m = initialMarks?.[exam]?.[s.subject_key];
      const marksText = !m
        ? ""
        : m.is_absent
          ? "AB"
          : m.marks === null
            ? ""
            : String(m.marks);
      const pracText = !m
        ? ""
        : m.is_practical_absent
          ? "AB"
          : m.practical_marks === null || m.practical_marks === undefined
            ? ""
            : String(m.practical_marks);
      grid[exam][s.subject_key] = { marks: marksText, practical: pracText };
    }
  }
  return grid;
}

function streamLabel(stream?: string | null) {
  if (!stream) return "";
  const opt = CLASS_11_STREAM_OPTIONS.find((o) => o.id === stream);
  return opt ? `${opt.label} (${opt.hindiLabel})` : stream;
}

export function StudentViewModal({
  student,
  marks,
  config,
  resultData,
  onClose,
  onEdit,
}: {
  student: StudentRecord;
  marks: Record<Exam, Record<string, ParsedMark>>;
  config: SubjectConfig[];
  resultData?: ResultData | null;
  onClose: () => void;
  onEdit: () => void;
}) {
  const [showMarksheetPreview, setShowMarksheetPreview] = useState(false);

  const isClass9 = student.class_no === 9;
  const isClass11 = student.class_no === 11;
  const effectiveConfig = useMemo(
    () =>
      isClass11
        ? getEffectiveConfigForStudent(11, config, student.stream, marks)
        : config,
    [config, isClass11, marks, student.stream]
  );
  const maxTotals = useMemo(
    () => computeMaxTotals(effectiveConfig),
    [effectiveConfig]
  );

  const renderStandardCell = (m?: ParsedMark) => {
    if (!m) return "-";
    if (m.is_absent) return <span className="font-bold text-amber-700">AB</span>;
    if (m.marks === null) return "-";
    return m.marks;
  };

  const renderClass11Cell = (subject: SubjectConfig, exam: "half_yearly" | "annual") => {
    const m = marks[exam]?.[subject.subject_key];
    const limits = getSubjectPartLimits(11, subject, exam);
    if (!limits.hasPractical) {
      return (
        <>
          {renderStandardCell(m)}{" "}
          <span className="text-xs text-slate-400">/ {limits.totalMax}</span>
        </>
      );
    }
    const thText = !m ? "-" : m.is_absent ? "AB" : m.marks === null ? "-" : m.marks;
    const prText = !m
      ? "-"
      : m.is_practical_absent
        ? "AB"
        : m.practical_marks === null || m.practical_marks === undefined
          ? "-"
          : m.practical_marks;
    const hasAny =
      (m && !m.is_absent && m.marks !== null) ||
      (m && !m.is_practical_absent && m.practical_marks !== null && m.practical_marks !== undefined);
    const total = hasAny
      ? round2(
          (m && !m.is_absent && m.marks !== null ? Number(m.marks) : 0) +
            (m && !m.is_practical_absent && m.practical_marks !== null && m.practical_marks !== undefined
              ? Number(m.practical_marks)
              : 0)
        )
      : "-";
    return (
      <div className="text-xs leading-snug">
        <span className="font-bold text-slate-900">{total}</span>{" "}
        <span className="text-slate-400">/ {limits.totalMax}</span>
        <div className="text-[11px] text-slate-500">
          Th: {thText} · Pr: {prText}
        </div>
      </div>
    );
  };

  if (showMarksheetPreview && resultData) {
    return (
      <div className="admin-marksheet-modal fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4">
        <div className="admin-marksheet-modal__panel w-full max-w-6xl rounded-2xl bg-white p-6 shadow-2xl">
          <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Marksheet Preview · Class {student.class_no} · {student.name}
              </h3>
              <p className="text-xs text-slate-500">
                Exact printable layout as shown on the public result portal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMarksheetPreview(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
              Back to Details
            </button>
          </div>
          <ResultCard data={resultData} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B60F17]">
              Class {student.class_no}
              {isClass11 && student.stream ? ` · ${streamLabel(student.stream)}` : ""} · Session{" "}
              {student.session}
            </p>
            <h3 className="mt-1 text-2xl font-black text-slate-900">
              {student.name} (Roll {student.roll_no})
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Father: {student.father_name || "-"} · Mother: {student.mother_name || "-"} · Reg:{" "}
              {student.register_no || "-"} · DOB: {student.dob || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-slate-700">
                <th className="border border-slate-200 px-3 py-2">Subject</th>
                {isClass9 ? (
                  <>
                    <th className="border border-slate-200 px-3 py-2 text-center">
                      Half-Yearly (अर्द्धवार्षिक)
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-center">
                      Internal Assessment (आन्तरिक)
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-center">
                      Annual (वार्षिक)
                    </th>
                  </>
                ) : isClass11 ? (
                  <>
                    <th className="border border-slate-200 px-3 py-2 text-center">
                      Half-Yearly (Th + Pr)
                    </th>
                    <th className="border border-slate-200 px-3 py-2 text-center">
                      Annual (Th + Pr)
                    </th>
                  </>
                ) : (
                  <>
                    <th className="border border-slate-200 px-3 py-2 text-center">Monthly</th>
                    <th className="border border-slate-200 px-3 py-2 text-center">Half-Yearly</th>
                    <th className="border border-slate-200 px-3 py-2 text-center">Annual</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {effectiveConfig.map((subject) => (
                <tr
                  key={subject.subject_key}
                  className={`border-t border-slate-200 ${
                    subject.is_aggregate === false ? "bg-amber-50/50" : ""
                  }`}
                >
                  <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-800">
                    {subject.subject_name}
                    {subject.is_aggregate === false ? (
                      <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Extra (outside 1000)
                      </span>
                    ) : null}
                  </td>
                  {isClass9 ? (
                    <>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.half_yearly?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.half_yearly_max}</span>
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.monthly?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.monthly_max}</span>
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.annual?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.annual_max}</span>
                      </td>
                    </>
                  ) : isClass11 ? (
                    <>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderClass11Cell(subject, "half_yearly")}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderClass11Cell(subject, "annual")}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.monthly?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.monthly_max}</span>
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.half_yearly?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.half_yearly_max}</span>
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center">
                        {renderStandardCell(marks.annual?.[subject.subject_key])}{" "}
                        <span className="text-xs text-slate-400">/ {subject.annual_max}</span>
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold text-slate-900">
                <td className="border border-slate-200 px-3 py-2">Totals</td>
                {isClass9 ? (
                  <>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.half_yearly_total} / {maxTotals.half_yearly}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.monthly_total} / {maxTotals.monthly}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.annual_total} / {maxTotals.annual}
                    </td>
                  </>
                ) : isClass11 ? (
                  <>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.half_yearly_total} / {maxTotals.half_yearly}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.annual_total} / {maxTotals.annual}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.monthly_total} / {maxTotals.monthly}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.half_yearly_total} / {maxTotals.half_yearly}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center">
                      {student.annual_total} / {maxTotals.annual}
                    </td>
                  </>
                )}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4">
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-slate-500">Grand Total:</span>{" "}
              <strong className="text-slate-900">
                {student.grand_total} / {maxTotals.grand}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">Percentage:</span>{" "}
              <strong className="text-slate-900">{student.percentage.toFixed(2)}%</strong>
            </div>
            <div>
              <span className="text-slate-500">Result:</span>{" "}
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  student.result === "PASS"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {student.result}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {resultData ? (
              <button
                type="button"
                onClick={() => setShowMarksheetPreview(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                <FileText className="h-4 w-4 text-[#B60F17]" />
                Preview / Print Marksheet
              </button>
            ) : null}
            <button
              type="button"
              onClick={onEdit}
              className="rounded-xl bg-[#B60F17] px-4 py-2 text-sm font-semibold text-white"
            >
              Edit student
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentFormModal({
  mode,
  session,
  classNo,
  sessions = [],
  classes = [...ALL_CLASSES],
  config,
  configsByClass,
  settings,
  initialStudent,
  initialMarks,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  session: string;
  classNo: number;
  sessions?: string[];
  classes?: number[];
  config: SubjectConfig[];
  configsByClass?: Record<number, SubjectConfig[]>;
  settings: ResultSettings;
  initialStudent?: StudentRecord | null;
  initialMarks?: Record<Exam, Record<string, ParsedMark>>;
  onClose: () => void;
  onSaved: (message: string, meta?: { session: string; classNo: number }) => Promise<void>;
}) {
  const [selectedSession, setSelectedSession] = useState(
    initialStudent?.session ?? session
  );
  const [selectedClassNo, setSelectedClassNo] = useState(
    String(initialStudent?.class_no ?? (classNo > 0 ? classNo : 6))
  );
  const [selectedStream, setSelectedStream] = useState<Class11Stream>(() =>
    inferClass11Stream(initialMarks, initialStudent?.stream)
  );
  const [rollNo, setRollNo] = useState(initialStudent ? String(initialStudent.roll_no) : "");
  const [registerNo, setRegisterNo] = useState(initialStudent?.register_no ?? "");
  const [name, setName] = useState(initialStudent?.name ?? "");
  const [fatherName, setFatherName] = useState(initialStudent?.father_name ?? "");
  const [motherName, setMotherName] = useState(initialStudent?.mother_name ?? "");
  const [dob, setDob] = useState(initialStudent?.dob ?? "");

  const targetClassNum = Number(selectedClassNo) || 6;
  const isClass9 = targetClassNum === 9;
  const isClass11 = targetClassNum === 11;

  const classBaseConfig = useMemo(() => {
    if (configsByClass?.[targetClassNum]?.length) {
      return configsByClass[targetClassNum];
    }
    if (initialStudent && initialStudent.class_no === targetClassNum && config.length > 0) {
      return config;
    }
    return getDefaultSubjectConfigForClass(targetClassNum);
  }, [config, configsByClass, initialStudent, targetClassNum]);

  const activeConfig = useMemo(
    () =>
      isClass11
        ? getEffectiveConfigForStudent(11, classBaseConfig, selectedStream)
        : [...classBaseConfig].sort((a, b) => a.display_order - b.display_order),
    [classBaseConfig, isClass11, selectedStream]
  );

  const [grid, setGrid] = useState<MarksGrid>(() => {
    const seedSubjects = [
      ...config,
      ...getDefaultSubjectConfigForClass(9),
      ...getDefaultSubjectConfigForClass(11),
    ];
    return toEditableGrid(seedSubjects, initialMarks);
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedToast, setSavedToast] = useState("");

  const maxTotals = useMemo(() => computeMaxTotals(activeConfig), [activeConfig]);

  const livePreview = useMemo(() => {
    const parsed: Record<Exam, Record<string, ParsedMark>> = {
      monthly: {},
      half_yearly: {},
      annual: {},
    };
    const validationErrors: string[] = [];

    for (const exam of EXAMS) {
      if (isClass11 && exam === "monthly") continue;
      for (const subject of activeConfig) {
        const cell = grid[exam]?.[subject.subject_key] ?? { marks: "", practical: "" };
        const rawTh = cell.marks.trim();
        const rawPr = cell.practical.trim();
        const limits = getSubjectPartLimits(targetClassNum, subject, exam);

        const nextMark: ParsedMark = {
          marks: null,
          is_absent: false,
          practical_marks: null,
          is_practical_absent: false,
        };

        if (!rawTh) {
          nextMark.marks = null;
        } else if (/^abs?$/i.test(rawTh)) {
          nextMark.is_absent = true;
        } else {
          const n = Number(rawTh);
          if (!Number.isFinite(n) || n < 0 || n > limits.theoryMax) {
            validationErrors.push(
              `${subject.subject_name} (${exam}${limits.hasPractical ? " Theory" : ""}): must be 0-${limits.theoryMax} or AB`
            );
          } else {
            nextMark.marks = n;
          }
        }

        if (limits.hasPractical && rawPr) {
          if (/^abs?$/i.test(rawPr)) {
            nextMark.is_practical_absent = true;
          } else {
            const p = Number(rawPr);
            if (!Number.isFinite(p) || p < 0 || p > limits.practicalMax) {
              validationErrors.push(
                `${subject.subject_name} (${exam} Practical): must be 0-${limits.practicalMax} or AB`
              );
            } else {
              nextMark.practical_marks = p;
            }
          }
        }

        if (
          limits.flexiblePractical &&
          nextMark.marks !== null &&
          nextMark.practical_marks !== null &&
          nextMark.marks + nextMark.practical_marks > limits.totalMax
        ) {
          validationErrors.push(
            `${subject.subject_name} (${exam}): Theory + Practical exceeds ${limits.totalMax}`
          );
        }

        parsed[exam][subject.subject_key] = nextMark;
      }
    }

    const calc = calculateStudentResult(parsed, activeConfig, settings);
    return { calc, validationErrors };
  }, [activeConfig, grid, isClass11, settings, targetClassNum]);

  function updateMark(
    exam: Exam,
    subjectKey: string,
    part: "marks" | "practical",
    value: string
  ) {
    setGrid((prev) => ({
      ...prev,
      [exam]: {
        ...prev[exam],
        [subjectKey]: {
          marks: prev[exam]?.[subjectKey]?.marks ?? "",
          practical: prev[exam]?.[subjectKey]?.practical ?? "",
          [part]: value,
        },
      },
    }));
  }

  async function saveStudent(addAnother: boolean) {
    setError("");
    setSavedToast("");

    const normalizedSession = normalizeSessionValue(selectedSession);
    if (!normalizedSession) {
      setError("Enter Academic Session in YYYY-YY format (e.g. 2025-26).");
      return;
    }

    const targetClass = Number(selectedClassNo);
    if (!Number.isInteger(targetClass) || targetClass < 1 || targetClass > 12) {
      setError("Select a valid Class (1 to 12).");
      return;
    }

    if (livePreview.validationErrors.length > 0) {
      setError(livePreview.validationErrors[0]);
      return;
    }

    const payloadMarks: Record<Exam, Record<string, unknown>> = {
      monthly: {},
      half_yearly: {},
      annual: {},
    };
    for (const exam of EXAMS) {
      if (targetClass === 11 && exam === "monthly") continue;
      for (const subject of activeConfig) {
        const cell = grid[exam]?.[subject.subject_key] ?? { marks: "", practical: "" };
        if (targetClass === 11) {
          const th = cell.marks.trim();
          const pr = cell.practical.trim();
          payloadMarks[exam][subject.subject_key] = {
            marks: /^abs?$/i.test(th) ? "" : th,
            is_absent: /^abs?$/i.test(th),
            practical_marks: /^abs?$/i.test(pr) ? "" : pr,
            is_practical_absent: /^abs?$/i.test(pr),
          };
        } else {
          payloadMarks[exam][subject.subject_key] = cell.marks;
        }
      }
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "edit" && initialStudent
          ? `/api/admin/results/students/${initialStudent.id}`
          : "/api/admin/results/students";
      const method = mode === "edit" ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session: normalizedSession,
          class_no: targetClass,
          stream: targetClass === 11 ? selectedStream : null,
          roll_no: Number(rollNo),
          register_no: registerNo.trim() || null,
          name: name.trim(),
          father_name: fatherName.trim() || null,
          mother_name: motherName.trim() || null,
          dob: dob.trim() || null,
          marks: payloadMarks,
        }),
      });
      const payload = (await response.json()) as { success?: boolean; message?: string };
      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Unable to save student result.");
      }

      const msg =
        mode === "edit"
          ? `Updated ${name.trim()} (Class ${targetClass} · ${normalizedSession}).`
          : `Added ${name.trim()} (Roll ${rollNo}, Class ${targetClass} · ${normalizedSession}).`;

      await onSaved(msg, { session: normalizedSession, classNo: targetClass });

      if (addAnother && mode === "create") {
        setSelectedSession(normalizedSession);
        setRollNo((prev) => {
          const next = Number(prev);
          return Number.isInteger(next) && next > 0 ? String(next + 1) : "";
        });
        setRegisterNo("");
        setName("");
        setFatherName("");
        setMotherName("");
        setDob("");
        setGrid(toEditableGrid(activeConfig));
        setSavedToast(msg);
      } else {
        onClose();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save student result.");
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void saveStudent(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B60F17]">
              {isClass9
                ? "Class 9 Marksheet (अर्द्धवार्षिक + आन्तरिक + वार्षिक)"
                : isClass11
                  ? "Class 11 Pragati Patra (Theory + Practical)"
                  : "Uniform Proforma"}{" "}
              · Class {selectedClassNo} · Session {selectedSession || "—"}
            </p>
            <h3 className="mt-1 text-2xl font-black text-slate-900">
              {mode === "edit" ? "Edit student result" : "Add student result"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {savedToast ? (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800">
            {savedToast} Ready for the next student.
          </p>
        ) : null}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Academic Session *
            </label>
            <input
              required
              list="modal-session-options"
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
              placeholder="e.g. 2025-26"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
            />
            <datalist id="modal-session-options">
              {sessions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Class *
            </label>
            <select
              value={selectedClassNo}
              onChange={(e) => setSelectedClassNo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
            >
              {classes.map((c) => (
                <option key={c} value={String(c)}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>
          {isClass11 ? (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Class 11 Stream *
              </label>
              <select
                value={selectedStream}
                onChange={(e) => setSelectedStream(e.target.value as Class11Stream)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                {CLASS_11_STREAM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} · {opt.hindiLabel}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Roll No. *
            </label>
            <input
              required
              type="number"
              min={1}
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Register No.
            </label>
            <input
              value={registerNo}
              onChange={(e) => setRegisterNo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Student Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Father&apos;s Name
            </label>
            <input
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Mother&apos;s Name
            </label>
            <input
              value={motherName}
              onChange={(e) => setMotherName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Date of Birth
            </label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <p className="mb-2 text-xs text-slate-500">
            {isClass9
              ? 'Class 9 subjects (6 subjects, Half-Yearly 70 + Internal 30 + Annual 70 = 1020). Enter numeric marks, blank for "-", or AB for absent.'
              : isClass11
                ? 'Class 11 subjects (5 main subjects = 1000; Naitik/Khel shown separately outside Grand Total). Enter Theory & Practical marks or AB.'
                : 'Same 10-subject proforma for classes 1-8, 10, 12. Enter numeric marks, leave blank for "-", or type AB for absent.'}
          </p>
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-slate-700">
                <th className="border border-slate-200 px-3 py-2">Subject</th>
                {isClass9 ? (
                  <>
                    <th className="border border-slate-200 px-3 py-2">Half-Yearly (70)</th>
                    <th className="border border-slate-200 px-3 py-2">Internal Assessment (30)</th>
                    <th className="border border-slate-200 px-3 py-2">Annual (70)</th>
                  </>
                ) : isClass11 ? (
                  <>
                    <th className="border border-slate-200 px-3 py-2">Half-Yearly (100)</th>
                    <th className="border border-slate-200 px-3 py-2">Annual (100)</th>
                  </>
                ) : (
                  <>
                    <th className="border border-slate-200 px-3 py-2">Monthly</th>
                    <th className="border border-slate-200 px-3 py-2">Half-Yearly</th>
                    <th className="border border-slate-200 px-3 py-2">Annual</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {activeConfig.map((subject) => {
                const examColumns: Exam[] = isClass9
                  ? ["half_yearly", "monthly", "annual"]
                  : isClass11
                    ? ["half_yearly", "annual"]
                    : ["monthly", "half_yearly", "annual"];

                return (
                  <tr
                    key={subject.subject_key}
                    className={subject.is_aggregate === false ? "bg-amber-50/40" : ""}
                  >
                    <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-800">
                      {subject.subject_name}
                      {subject.is_aggregate === false ? (
                        <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          Extra (outside 1000)
                        </span>
                      ) : null}
                    </td>
                    {examColumns.map((exam) => {
                      const limits = getSubjectPartLimits(targetClassNum, subject, exam);
                      const cell = grid[exam]?.[subject.subject_key] ?? {
                        marks: "",
                        practical: "",
                      };
                      return (
                        <td key={exam} className="border border-slate-200 p-1.5">
                          {limits.hasPractical ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold uppercase text-slate-400">
                                  Th
                                </span>
                                <input
                                  value={cell.marks}
                                  onChange={(e) =>
                                    updateMark(exam, subject.subject_key, "marks", e.target.value)
                                  }
                                  placeholder="-"
                                  className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                                />
                                <span className="text-[11px] text-slate-400">
                                  /{limits.theoryMax}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-bold uppercase text-slate-400">
                                  Pr
                                </span>
                                <input
                                  value={cell.practical}
                                  onChange={(e) =>
                                    updateMark(
                                      exam,
                                      subject.subject_key,
                                      "practical",
                                      e.target.value
                                    )
                                  }
                                  placeholder="-"
                                  className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-center text-sm"
                                />
                                <span className="text-[11px] text-slate-400">
                                  /{limits.practicalMax}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <input
                                value={cell.marks}
                                onChange={(e) =>
                                  updateMark(exam, subject.subject_key, "marks", e.target.value)
                                }
                                placeholder="-"
                                className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-sm"
                              />
                              <span className="text-xs text-slate-400">/ {limits.totalMax}</span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap gap-5">
            {!isClass11 ? (
              <span>
                {isClass9 ? "Internal:" : "Monthly:"}{" "}
                <strong>{livePreview.calc.monthly_total}</strong> / {maxTotals.monthly}
              </span>
            ) : null}
            <span>
              Half-Yearly: <strong>{livePreview.calc.half_yearly_total}</strong> /{" "}
              {maxTotals.half_yearly}
            </span>
            <span>
              Annual: <strong>{livePreview.calc.annual_total}</strong> / {maxTotals.annual}
            </span>
            <span>
              Grand Total: <strong>{livePreview.calc.grand_total}</strong> / {maxTotals.grand}
            </span>
            <span>
              %: <strong>{livePreview.calc.percentage.toFixed(2)}%</strong>
            </span>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                livePreview.calc.result === "PASS"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {livePreview.calc.result}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              Cancel
            </button>
            {mode === "create" ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveStudent(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#B60F17]/30 bg-red-50 px-4 py-2 font-semibold text-[#B60F17] hover:bg-red-100 disabled:opacity-60"
              >
                <Plus className="h-4 w-4" />
                Save &amp; Add Another
              </button>
            ) : null}
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#B60F17] px-5 py-2 font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : mode === "edit" ? "Save changes" : "Add student"}
            </button>
          </div>
        </div>

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        ) : null}
      </form>
    </div>
  );
}
