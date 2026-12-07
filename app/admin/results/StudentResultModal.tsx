"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  EXAMS,
  calculateStudentResult,
  computeMaxTotals,
  type Exam,
  type ParsedMark,
  type ResultSettings,
  type SubjectConfig,
} from "@/lib/results";

export type StudentRecord = {
  id: number;
  session: string;
  class_no: number;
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

type MarksGrid = Record<Exam, Record<string, string>>;

function toEditableGrid(
  config: SubjectConfig[],
  initialMarks?: Record<Exam, Record<string, ParsedMark>>
): MarksGrid {
  const grid: MarksGrid = { monthly: {}, half_yearly: {}, annual: {} };
  for (const exam of EXAMS) {
    for (const s of config) {
      const m = initialMarks?.[exam]?.[s.subject_key];
      if (!m) grid[exam][s.subject_key] = "";
      else if (m.is_absent) grid[exam][s.subject_key] = "AB";
      else if (m.marks === null) grid[exam][s.subject_key] = "";
      else grid[exam][s.subject_key] = String(m.marks);
    }
  }
  return grid;
}

export function StudentViewModal({
  student,
  marks,
  config,
  onClose,
  onEdit,
}: {
  student: StudentRecord;
  marks: Record<Exam, Record<string, ParsedMark>>;
  config: SubjectConfig[];
  onClose: () => void;
  onEdit: () => void;
}) {
  const maxTotals = computeMaxTotals(config);

  const renderCell = (m?: ParsedMark) => {
    if (!m) return "-";
    if (m.is_absent) return <span className="font-bold text-amber-700">AB</span>;
    if (m.marks === null) return "-";
    return m.marks;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#B60F17]">
              Class {student.class_no} · Session {student.session}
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
                <th className="border border-slate-200 px-3 py-2 text-center">Monthly</th>
                <th className="border border-slate-200 px-3 py-2 text-center">Half-Yearly</th>
                <th className="border border-slate-200 px-3 py-2 text-center">Annual</th>
              </tr>
            </thead>
            <tbody>
              {config.map((subject) => (
                <tr key={subject.subject_key} className="border-t border-slate-200">
                  <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-800">
                    {subject.subject_name}
                  </td>
                  <td className="border border-slate-200 px-3 py-2 text-center">
                    {renderCell(marks.monthly?.[subject.subject_key])}{" "}
                    <span className="text-xs text-slate-400">/ {subject.monthly_max}</span>
                  </td>
                  <td className="border border-slate-200 px-3 py-2 text-center">
                    {renderCell(marks.half_yearly?.[subject.subject_key])}{" "}
                    <span className="text-xs text-slate-400">/ {subject.half_yearly_max}</span>
                  </td>
                  <td className="border border-slate-200 px-3 py-2 text-center">
                    {renderCell(marks.annual?.[subject.subject_key])}{" "}
                    <span className="text-xs text-slate-400">/ {subject.annual_max}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 font-bold text-slate-900">
                <td className="border border-slate-200 px-3 py-2">Totals</td>
                <td className="border border-slate-200 px-3 py-2 text-center">
                  {student.monthly_total} / {maxTotals.monthly}
                </td>
                <td className="border border-slate-200 px-3 py-2 text-center">
                  {student.half_yearly_total} / {maxTotals.half_yearly}
                </td>
                <td className="border border-slate-200 px-3 py-2 text-center">
                  {student.annual_total} / {maxTotals.annual}
                </td>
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
          <div className="flex gap-2">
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
  config,
  settings,
  initialStudent,
  initialMarks,
  onClose,
  onSaved,
}: {
  mode: "create" | "edit";
  session: string;
  classNo: number;
  config: SubjectConfig[];
  settings: ResultSettings;
  initialStudent?: StudentRecord | null;
  initialMarks?: Record<Exam, Record<string, ParsedMark>>;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [rollNo, setRollNo] = useState(initialStudent ? String(initialStudent.roll_no) : "");
  const [registerNo, setRegisterNo] = useState(initialStudent?.register_no ?? "");
  const [name, setName] = useState(initialStudent?.name ?? "");
  const [fatherName, setFatherName] = useState(initialStudent?.father_name ?? "");
  const [motherName, setMotherName] = useState(initialStudent?.mother_name ?? "");
  const [dob, setDob] = useState(initialStudent?.dob ?? "");
  const [grid, setGrid] = useState<MarksGrid>(() => toEditableGrid(config, initialMarks));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const maxTotals = useMemo(() => computeMaxTotals(config), [config]);

  const livePreview = useMemo(() => {
    const parsed: Record<Exam, Record<string, ParsedMark>> = {
      monthly: {},
      half_yearly: {},
      annual: {},
    };
    const validationErrors: string[] = [];

    for (const exam of EXAMS) {
      for (const subject of config) {
        const raw = (grid[exam]?.[subject.subject_key] ?? "").trim();
        const max = Number(subject[`${exam}_max` as keyof SubjectConfig]) || 0;
        if (!raw) {
          parsed[exam][subject.subject_key] = { marks: null, is_absent: false };
        } else if (/^abs?$/i.test(raw)) {
          parsed[exam][subject.subject_key] = { marks: null, is_absent: true };
        } else {
          const n = Number(raw);
          if (!Number.isFinite(n) || n < 0 || n > max) {
            validationErrors.push(`${subject.subject_name} (${exam}): must be 0-${max} or AB`);
            parsed[exam][subject.subject_key] = { marks: null, is_absent: false };
          } else {
            parsed[exam][subject.subject_key] = { marks: n, is_absent: false };
          }
        }
      }
    }

    const calc = calculateStudentResult(parsed, config, settings);
    return { calc, validationErrors };
  }, [config, grid, settings]);

  function updateMark(exam: Exam, subjectKey: string, value: string) {
    setGrid((prev) => ({
      ...prev,
      [exam]: {
        ...prev[exam],
        [subjectKey]: value,
      },
    }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (livePreview.validationErrors.length > 0) {
      setError(livePreview.validationErrors[0]);
      return;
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
          session,
          class_no: classNo,
          roll_no: Number(rollNo),
          register_no: registerNo.trim() || null,
          name: name.trim(),
          father_name: fatherName.trim() || null,
          mother_name: motherName.trim() || null,
          dob: dob.trim() || null,
          marks: grid,
        }),
      });
      const payload = (await response.json()) as { success?: boolean; message?: string };
      if (!response.ok || payload.success === false) {
        throw new Error(payload.message || "Unable to save student result.");
      }

      await onSaved(
        mode === "edit" ? "Student result updated." : "Student result added."
      );
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save student result.");
    } finally {
      setSaving(false);
    }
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
              Class {classNo} · Session {session}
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

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            Enter numeric marks, leave blank for &quot;-&quot;, or type <strong>AB</strong> for absent.
          </p>
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-slate-700">
                <th className="border border-slate-200 px-3 py-2">Subject</th>
                <th className="border border-slate-200 px-3 py-2">Monthly</th>
                <th className="border border-slate-200 px-3 py-2">Half-Yearly</th>
                <th className="border border-slate-200 px-3 py-2">Annual</th>
              </tr>
            </thead>
            <tbody>
              {config.map((subject) => (
                <tr key={subject.subject_key}>
                  <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-800">
                    {subject.subject_name}
                  </td>
                  {EXAMS.map((exam) => {
                    const max = Number(subject[`${exam}_max` as keyof SubjectConfig]);
                    return (
                      <td key={exam} className="border border-slate-200 p-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            value={grid[exam]?.[subject.subject_key] ?? ""}
                            onChange={(e) =>
                              updateMark(exam, subject.subject_key, e.target.value)
                            }
                            placeholder="-"
                            className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-sm"
                          />
                          <span className="text-xs text-slate-400">/ {max}</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex flex-wrap gap-5">
            <span>
              Monthly: <strong>{livePreview.calc.monthly_total}</strong> / {maxTotals.monthly}
            </span>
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
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              Cancel
            </button>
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
