"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { Exam, ParsedMark, ParsedStudent, ResultSettings, SubjectConfig } from "@/lib/results";
import {
  StudentFormModal,
  StudentViewModal,
  type StudentRecord,
} from "./StudentResultModal";

type BatchInfo = {
  id: number;
  session: string;
  class_no: number;
  is_published: boolean;
  original_filename: string | null;
  total_rows: number;
  imported_rows: number;
  skipped_rows: number;
  updated_at: string;
};

type PreviewSummary = {
  total: number;
  valid: number;
  warnings: number;
  errors: number;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

export default function ResultsAdminPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRequestId = useRef(0);
  const listRequestId = useRef(0);

  const [sessions, setSessions] = useState<string[]>(["2024-25", "2025-26"]);
  const [classes, setClasses] = useState<number[]>([6, 7, 8]);
  const [config, setConfig] = useState<SubjectConfig[]>([]);
  const [settings, setSettings] = useState<ResultSettings>({
    passPercentage: 33,
    minSubjectPercentage: null,
    schoolName: "Smt. Champi Devi Inter College",
  });

  // Filters & active context
  const [session, setSession] = useState("2024-25");
  const [classNo, setClassNo] = useState("6");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Add new session state
  const [addingSession, setAddingSession] = useState(false);
  const [newSessionName, setNewSessionName] = useState("");

  // Import state
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<ParsedStudent[]>([]);
  const [previewSummary, setPreviewSummary] = useState<PreviewSummary | null>(null);
  const [previewFilename, setPreviewFilename] = useState("");
  const [detectedMismatchClass, setDetectedMismatchClass] = useState<number | null>(null);
  const [mode, setMode] = useState<"insert_only" | "upsert" | "replace">("upsert");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [importBusy, setImportBusy] = useState(false);

  // List state
  const [items, setItems] = useState<StudentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(25);
  const [batch, setBatch] = useState<BatchInfo | null>(null);
  const [loadingList, setLoadingList] = useState(true);

  // Feedback
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Modals
  const [viewDetail, setViewDetail] = useState<{
    student: StudentRecord;
    marks: Record<Exam, Record<string, ParsedMark>>;
    config: SubjectConfig[];
  } | null>(null);
  const [formModal, setFormModal] = useState<{
    mode: "create" | "edit";
    student?: StudentRecord;
    marks?: Record<Exam, Record<string, ParsedMark>>;
    config: SubjectConfig[];
  } | null>(null);

  const loadResults = useCallback(async () => {
    const requestId = ++listRequestId.current;
    setLoadingList(true);
    try {
      const qs = new URLSearchParams({
        session,
        class: classNo,
        page: String(page),
      });
      if (search.trim()) qs.set("q", search.trim());

      const response = await fetch(`/api/admin/results?${qs.toString()}`, {
        cache: "no-store",
      });
      if (requestId !== listRequestId.current) return;
      if (response.status === 401) {
        router.push("/admin/login?from=/admin/results");
        return;
      }
      const payload = (await response.json()) as ApiResponse<{
        items: StudentRecord[];
        total: number;
        page: number;
        limit: number;
        sessions: string[];
        classes: number[];
        config: SubjectConfig[];
        settings: ResultSettings;
        batch: BatchInfo | null;
      }>;
      if (requestId !== listRequestId.current) return;

      if (!response.ok || payload.success === false || !payload.data) {
        throw new Error(payload.message || "Unable to load results.");
      }

      const maxPage = Math.max(1, Math.ceil(payload.data.total / payload.data.limit));
      if (page > maxPage) {
        setPage(maxPage);
        return;
      }

      setItems(payload.data.items);
      setTotal(payload.data.total);
      setLimit(payload.data.limit);
      setBatch(payload.data.batch);
      if (payload.data.sessions.length) {
        setSessions(payload.data.sessions);
        if (!payload.data.sessions.includes(session)) {
          previewRequestId.current += 1;
          setPreviewBusy(false);
          setPreviewRows([]);
          setPreviewSummary(null);
          setPreviewFilename("");
          setDetectedMismatchClass(null);
          setSession(payload.data.sessions[0]);
          setPage(1);
        }
      }
      if (payload.data.classes.length) {
        setClasses(payload.data.classes);
        if (!payload.data.classes.some((availableClass) => String(availableClass) === classNo)) {
          previewRequestId.current += 1;
          setPreviewBusy(false);
          setPreviewRows([]);
          setPreviewSummary(null);
          setPreviewFilename("");
          setDetectedMismatchClass(null);
          setClassNo(String(payload.data.classes[0]));
          setPage(1);
        }
      }
      setConfig(payload.data.config);
      if (payload.data.settings) setSettings(payload.data.settings);
    } catch (reason) {
      if (requestId === listRequestId.current) {
        setError(reason instanceof Error ? reason.message : "Unable to load results.");
      }
    } finally {
      if (requestId === listRequestId.current) {
        setLoadingList(false);
      }
    }
  }, [classNo, page, router, search, session]);

  useEffect(() => {
    void Promise.resolve().then(loadResults);
  }, [loadResults]);

  async function handleAddSession() {
    setError("");
    setNotice("");
    const trimmed = newSessionName.trim();
    if (!/^\d{4}-\d{2}$/.test(trimmed)) {
      setError("Enter a session in YYYY-YY format (e.g. 2026-27).");
      return;
    }
    const response = await fetch("/api/admin/results/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    if (response.status === 401) {
      router.push("/admin/login?from=/admin/results");
      return;
    }
    const payload = (await response.json()) as ApiResponse<{
      sessions: string[];
      name: string;
    }>;
    if (!response.ok || payload.success === false) {
      setError(payload.message || "Unable to add session.");
      return;
    }
    if (payload.data?.sessions) setSessions(payload.data.sessions);
    setSession(trimmed);
    setNewSessionName("");
    setAddingSession(false);
    setPage(1);
    setNotice(`Session ${trimmed} added.`);
  }

  async function runPreview(selectedFile?: File | null, overrideClassNo?: string) {
    const targetFile = selectedFile ?? file;
    const targetClass = overrideClassNo ?? classNo;
    if (!targetFile) {
      setError("Choose an .xlsx file first.");
      return;
    }
    const requestId = ++previewRequestId.current;
    setError("");
    setNotice("");
    setDetectedMismatchClass(null);
    setPreviewRows([]);
    setPreviewSummary(null);
    setPreviewFilename("");
    setPreviewBusy(true);
    try {
      const formData = new FormData();
      formData.set("file", targetFile);
      formData.set("session", session);
      formData.set("class", targetClass);

      const response = await fetch("/api/admin/results/preview", {
        method: "POST",
        body: formData,
      });
      if (requestId !== previewRequestId.current) return;
      if (response.status === 401) {
        router.push("/admin/login?from=/admin/results");
        return;
      }
      const payload = (await response.json()) as ApiResponse<{
        rows: ParsedStudent[];
        summary: PreviewSummary;
        filename: string;
        detectedClass: number | null;
        effectiveClass: number;
      }>;
      if (requestId !== previewRequestId.current) return;

      if (!response.ok || payload.success === false || !payload.data) {
        setPreviewRows([]);
        setPreviewSummary(null);
        throw new Error(payload.message || "Unable to preview Excel file.");
      }

      setPreviewRows(payload.data.rows);
      setPreviewSummary(payload.data.summary);
      setPreviewFilename(payload.data.filename);
      setDetectedMismatchClass(payload.data.detectedClass);
      if (payload.data.detectedClass) {
        setError(
          `Sheet contains Class ${payload.data.detectedClass} data, but Class ${targetClass} is selected. Switch the class or fix the file before importing.`
        );
      } else {
        setNotice(
          `Preview ready: ${payload.data.summary.valid} valid rows, ${payload.data.summary.warnings} with warnings, ${payload.data.summary.errors} with errors.`
        );
      }
    } catch (reason) {
      if (requestId === previewRequestId.current) {
        setError(reason instanceof Error ? reason.message : "Unable to preview Excel file.");
      }
    } finally {
      if (requestId === previewRequestId.current) setPreviewBusy(false);
    }
  }

  async function confirmImport() {
    if (!previewRows.length) return;
    if (
      mode === "replace" &&
      !window.confirm(
        `Replace EVERY existing result in Class ${classNo} (${session})? This removes students not in this file.`
      )
    ) {
      return;
    }

    setError("");
    setNotice("");
    setImportBusy(true);
    try {
      const response = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session,
          class: Number(classNo),
          mode,
          filename: previewFilename || file?.name,
          rows: previewRows,
        }),
      });
      if (response.status === 401) {
        router.push("/admin/login?from=/admin/results");
        return;
      }
      const payload = (await response.json()) as ApiResponse<{
        imported: number;
        updated: number;
        skipped: number;
        skippedExisting: number;
      }>;
      if (!response.ok || payload.success === false || !payload.data) {
        throw new Error(payload.message || "Import failed.");
      }

      setNotice(
        `${payload.data.imported} student(s) imported, ${payload.data.updated} updated, ${payload.data.skipped} skipped (${payload.data.skippedExisting} already existed). Batch is unpublished by default—click Publish when ready.`
      );
      setPreviewRows([]);
      setPreviewSummary(null);
      setFile(null);
      setPage(1);
      await loadResults();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Import failed.");
    } finally {
      setImportBusy(false);
    }
  }

  async function togglePublish() {
    if (!batch) return;
    setError("");
    setNotice("");
    const nextPublished = !batch.is_published;
    const response = await fetch("/api/admin/results/batches/publish", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session,
        class: Number(classNo),
        is_published: nextPublished,
      }),
    });
    if (response.status === 401) {
      router.push("/admin/login?from=/admin/results");
      return;
    }
    const payload = (await response.json()) as ApiResponse<{ is_published: boolean }>;
    if (!response.ok || payload.success === false) {
      setError(payload.message || "Unable to update publication status.");
      return;
    }
    setNotice(
      nextPublished
        ? `Class ${classNo} (${session}) results are now PUBLISHED on the public site.`
        : `Class ${classNo} (${session}) results are now UNPUBLISHED.`
    );
    await loadResults();
  }

  async function deleteBatch() {
    if (!batch) return;
    if (
      !window.confirm(
        `Delete the entire Class ${classNo} (${session}) result batch (${batch.imported_rows} students)? This cannot be undone.`
      )
    ) {
      return;
    }
    setError("");
    setNotice("");
    const response = await fetch(
      `/api/admin/results/batches?session=${encodeURIComponent(session)}&class=${encodeURIComponent(classNo)}`,
      { method: "DELETE" }
    );
    if (response.status === 401) {
      router.push("/admin/login?from=/admin/results");
      return;
    }
    const payload = (await response.json()) as ApiResponse<null>;
    if (!response.ok || payload.success === false) {
      setError(payload.message || "Unable to delete batch.");
      return;
    }
    setNotice(`Deleted Class ${classNo} (${session}) batch.`);
    setPage(1);
    await loadResults();
  }

  async function openStudentModal(studentId: number, target: "view" | "edit") {
    setError("");
    const response = await fetch(`/api/admin/results/students/${studentId}`, {
      cache: "no-store",
    });
    if (response.status === 401) {
      router.push("/admin/login?from=/admin/results");
      return;
    }
    const payload = (await response.json()) as ApiResponse<{
      student: StudentRecord;
      marks: Record<Exam, Record<string, ParsedMark>>;
      config: SubjectConfig[];
    }>;
    if (!response.ok || payload.success === false || !payload.data) {
      setError(payload.message || "Unable to load student marks.");
      return;
    }
    if (target === "view") {
      setViewDetail(payload.data);
    } else {
      setFormModal({
        mode: "edit",
        student: payload.data.student,
        marks: payload.data.marks,
        config: payload.data.config,
      });
    }
  }

  async function deleteStudent(student: StudentRecord) {
    if (
      !window.confirm(
        `Delete result for ${student.name} (Roll ${student.roll_no})?`
      )
    ) {
      return;
    }
    setError("");
    setNotice("");
    const response = await fetch(`/api/admin/results/students/${student.id}`, {
      method: "DELETE",
    });
    if (response.status === 401) {
      router.push("/admin/login?from=/admin/results");
      return;
    }
    const payload = (await response.json()) as ApiResponse<null>;
    if (!response.ok || payload.success === false) {
      setError(payload.message || "Unable to delete student.");
      return;
    }
    setNotice(`Deleted result for ${student.name} (Roll ${student.roll_no}).`);
    await loadResults();
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header Card */}
        <header className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B60F17]">
              Content Management
            </p>
            <h1 className="mt-2 text-3xl font-black text-slate-900">Results</h1>
            <p className="mt-1 text-sm text-slate-500">
              Validate, import, edit and publish examination results.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/admin/results/template?class=${encodeURIComponent(classNo)}`}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download Excel template
            </a>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              <Upload className="h-4 w-4" />
              Upload Excel
            </button>
            <a
              href="/student-corner/result"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Globe className="h-4 w-4" />
              View public result page
            </a>
          </div>
        </header>

        {/* Alerts */}
        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <span>{error}</span>
            {detectedMismatchClass ? (
              <button
                type="button"
                onClick={() => {
                  const nextClass = String(detectedMismatchClass);
                  setClassNo(nextClass);
                  setPage(1);
                  void runPreview(file, nextClass);
                }}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
              >
                Switch to Class {detectedMismatchClass} &amp; re-preview
              </button>
            ) : null}
          </div>
        ) : null}
        {notice ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        ) : null}

        {/* A. Import Section */}
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Import Results from Excel</h2>
              <p className="text-xs text-slate-500">
                Select Session and Class, upload a filled .xlsx sheet to preview calculations and
                warnings before saving.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddingSession((prev) => !prev)}
              className="text-xs font-semibold text-[#B60F17] hover:underline"
            >
              {addingSession ? "Cancel new session" : "+ Add new session"}
            </button>
          </div>

          {addingSession ? (
            <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3">
              <input
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                placeholder="e.g. 2026-27"
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => void handleAddSession()}
                className="rounded-xl bg-[#B60F17] px-4 py-2 text-sm font-semibold text-white"
              >
                Save session
              </button>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Session
              </label>
              <select
                value={session}
                onChange={(e) => {
                  previewRequestId.current += 1;
                  setPreviewBusy(false);
                  setError("");
                  setNotice("");
                  setSession(e.target.value);
                  setPreviewRows([]);
                  setPreviewSummary(null);
                  setDetectedMismatchClass(null);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {sessions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Class
              </label>
              <select
                value={classNo}
                onChange={(e) => {
                  previewRequestId.current += 1;
                  setPreviewBusy(false);
                  setError("");
                  setNotice("");
                  setClassNo(e.target.value);
                  setPreviewRows([]);
                  setPreviewSummary(null);
                  setDetectedMismatchClass(null);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {classes.map((c) => (
                  <option key={c} value={String(c)}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                Excel File (.xlsx, max 5 MB)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  setFile(chosen);
                  if (chosen) void runPreview(chosen);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void runPreview()}
              disabled={previewBusy || !file}
              className="rounded-xl bg-slate-800 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {previewBusy ? "Parsing..." : "Upload & preview"}
            </button>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="import-mode"
                checked={mode === "insert_only"}
                onChange={() => setMode("insert_only")}
              />
              Add new students only (never overwrite)
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="import-mode"
                checked={mode === "upsert"}
                onChange={() => setMode("upsert")}
              />
              Add / update (by roll no.)
            </label>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="import-mode"
                checked={mode === "replace"}
                onChange={() => setMode("replace")}
              />
              Replace entire class result
            </label>

            {previewRows.length > 0 ? (
              <button
                type="button"
                onClick={() => void confirmImport()}
                disabled={importBusy || (previewSummary?.valid ?? 0) === 0 || Boolean(detectedMismatchClass)}
                className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#B60F17] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {importBusy ? "Importing..." : "Confirm import"}
              </button>
            ) : null}
          </div>

          {/* Preview Summary & Table */}
          {previewSummary && previewRows.length > 0 ? (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs font-bold uppercase text-slate-500">Total rows</p>
                  <p className="mt-1 text-2xl font-black text-slate-900">{previewSummary.total}</p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-xs font-bold uppercase text-emerald-700">Valid rows</p>
                  <p className="mt-1 text-2xl font-black text-emerald-900">{previewSummary.valid}</p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-bold uppercase text-amber-700">With warnings</p>
                  <p className="mt-1 text-2xl font-black text-amber-900">
                    {previewSummary.warnings}
                  </p>
                </div>
                <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                  <p className="text-xs font-bold uppercase text-red-700">Blocked (errors)</p>
                  <p className="mt-1 text-2xl font-black text-red-900">{previewSummary.errors}</p>
                </div>
              </div>

              <div className="max-h-96 overflow-auto rounded-xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-slate-700">
                    <tr>
                      <th className="px-3 py-2.5">Row</th>
                      <th className="px-3 py-2.5">Roll</th>
                      <th className="px-3 py-2.5">Student Name</th>
                      <th className="px-3 py-2.5">M / HY / A</th>
                      <th className="px-3 py-2.5">Grand Total</th>
                      <th className="px-3 py-2.5">%</th>
                      <th className="px-3 py-2.5">Result</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Messages</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row) => {
                      const hasErr = row.errors.length > 0;
                      const hasWarn = row.warnings.length > 0;
                      return (
                        <tr key={row.row} className="border-t border-slate-200">
                          <td className="px-3 py-2 text-slate-500">{row.row}</td>
                          <td className="px-3 py-2 font-semibold">{row.roll_no || "-"}</td>
                          <td className="px-3 py-2 font-semibold text-slate-900">
                            {row.name || "-"}
                          </td>
                          <td className="px-3 py-2 text-slate-600">
                            {row.monthly_total} / {row.half_yearly_total} / {row.annual_total}
                          </td>
                          <td className="px-3 py-2 font-bold">{row.grand_total}</td>
                          <td className="px-3 py-2">{row.percentage.toFixed(2)}%</td>
                          <td className="px-3 py-2">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                                row.result === "PASS"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {row.result}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                                hasErr
                                  ? "bg-red-100 text-red-800"
                                  : hasWarn
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {hasErr ? "Error" : hasWarn ? "Warning" : "OK"}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-xs text-slate-600">
                            {[...row.errors, ...row.warnings].join("; ") || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </section>

        {/* B. Results List & Batch Controls */}
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Class {classNo} Results · {session}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>
                  Status:{" "}
                  {batch ? (
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 font-bold ${
                        batch.is_published
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {batch.is_published ? "Published" : "Unpublished"}
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-600">
                      No batch yet
                    </span>
                  )}
                </span>
                <span>Total matching students: {total}</span>
                {batch?.original_filename ? (
                  <span>Source: {batch.original_filename}</span>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setFormModal({
                    mode: "create",
                    config,
                  })
                }
                disabled={config.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#B60F17] px-3.5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add student
              </button>

              {batch ? (
                <>
                  <button
                    type="button"
                    onClick={() => void togglePublish()}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                      batch.is_published
                        ? "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {batch.is_published ? "Unpublish" : "Publish results"}
                  </button>

                  <a
                    href={`/api/admin/results/export?session=${encodeURIComponent(session)}&class=${encodeURIComponent(classNo)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    Export Excel
                  </a>

                  <button
                    type="button"
                    onClick={() => void deleteBatch()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 px-3.5 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete batch
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by student name or roll no."
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <p className="text-xs text-slate-500">
              Pass rule: ≥ {settings.passPercentage}%
              {settings.minSubjectPercentage
                ? ` · Min subject: ${settings.minSubjectPercentage}%`
                : ""}
            </p>
          </div>

          <div className="mt-4 overflow-x-auto">
            {loadingList ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading results...</p>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No student results found for Class {classNo} ({session}).
              </p>
            ) : (
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-700">
                  <tr>
                    <th className="px-3 py-3">Roll</th>
                    <th className="px-3 py-3">Name</th>
                    <th className="px-3 py-3">Father&apos;s Name</th>
                    <th className="px-3 py-3 text-right">Monthly</th>
                    <th className="px-3 py-3 text-right">Half-Yearly</th>
                    <th className="px-3 py-3 text-right">Annual</th>
                    <th className="px-3 py-3 text-right">Grand Total</th>
                    <th className="px-3 py-3 text-right">%</th>
                    <th className="px-3 py-3">Result</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((student) => (
                    <tr key={student.id} className="border-t border-slate-200 hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-bold text-slate-900">{student.roll_no}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900">{student.name}</td>
                      <td className="px-3 py-3 text-slate-600">{student.father_name || "-"}</td>
                      <td className="px-3 py-3 text-right">{student.monthly_total}</td>
                      <td className="px-3 py-3 text-right">{student.half_yearly_total}</td>
                      <td className="px-3 py-3 text-right">{student.annual_total}</td>
                      <td className="px-3 py-3 text-right font-bold">{student.grand_total}</td>
                      <td className="px-3 py-3 text-right">{student.percentage.toFixed(2)}%</td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            student.result === "PASS"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {student.result}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openStudentModal(student.id, "view")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => void openStudentModal(student.id, "edit")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteStudent(student)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
              <span className="text-slate-500">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* View Modal */}
      {viewDetail ? (
        <StudentViewModal
          student={viewDetail.student}
          marks={viewDetail.marks}
          config={viewDetail.config}
          onClose={() => setViewDetail(null)}
          onEdit={() => {
            const detail = viewDetail;
            setViewDetail(null);
            setFormModal({
              mode: "edit",
              student: detail.student,
              marks: detail.marks,
              config: detail.config,
            });
          }}
        />
      ) : null}

      {/* Add / Edit Modal */}
      {formModal ? (
        <StudentFormModal
          mode={formModal.mode}
          session={session}
          classNo={Number(classNo)}
          config={formModal.config}
          settings={settings}
          initialStudent={formModal.student}
          initialMarks={formModal.marks}
          onClose={() => setFormModal(null)}
          onSaved={async (msg) => {
            setNotice(msg);
            await loadResults();
          }}
        />
      ) : null}
    </main>
  );
}
