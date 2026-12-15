"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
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

const IMPORT_MODES: {
  id: "insert_only" | "upsert" | "replace";
  label: string;
  hint: string;
}[] = [
  { id: "upsert", label: "Add / Update", hint: "Match by roll no." },
  { id: "insert_only", label: "Add New Only", hint: "Skip existing" },
  { id: "replace", label: "Replace Class", hint: "Overwrite all" },
];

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
  const [isDragging, setIsDragging] = useState(false);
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
      setPreviewFilename("");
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

  const pageStats = useMemo(() => {
    if (items.length === 0) return { passCount: 0, avgPct: 0 };
    const passCount = items.filter((s) => s.result === "PASS").length;
    const avgPct = items.reduce((acc, s) => acc + s.percentage, 0) / items.length;
    return { passCount, avgPct };
  }, [items]);

  function handleSelectedFile(chosen: File | null) {
    setFile(chosen);
    if (chosen) void runPreview(chosen);
  }

  function clearPreview() {
    previewRequestId.current += 1;
    setPreviewBusy(false);
    setFile(null);
    setPreviewRows([]);
    setPreviewSummary(null);
    setPreviewFilename("");
    setDetectedMismatchClass(null);
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Hero Header */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101a2b] via-[#17253d] to-[#23192d] p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#c91520]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Examination Control Center
              </div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                Student Results Management
              </h1>
              <p className="max-w-2xl text-sm text-slate-300">
                Import Excel mark sheets, validate subject scores, manage individual records, and
                control public result publication for {settings.schoolName}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`/api/admin/results/template?class=${encodeURIComponent(classNo)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Download className="h-4 w-4" />
                Class {classNo} Template
              </a>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#c91520] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-950/40 transition hover:bg-[#a8111a]"
              >
                <Upload className="h-4 w-4" />
                Upload Excel
              </button>
              <a
                href="/student-corner/result"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
              >
                <Globe className="h-4 w-4 text-[#c91520]" />
                Public Portal
              </a>
            </div>
          </div>

          {/* KPI Summary Strip */}
          <div className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Active Context</span>
                <Layers className="h-4 w-4 text-amber-300" />
              </div>
              <p className="mt-1.5 text-xl font-black text-white">
                Class {classNo} · {session}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Total Students</span>
                <Users className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums text-white">{total}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Batch Status</span>
                <Globe className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-lg font-black">
                {batch ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      batch.is_published
                        ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40"
                        : "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        batch.is_published ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    {batch.is_published ? "Published Live" : "Draft (Unpublished)"}
                  </span>
                ) : (
                  <span className="text-sm font-semibold text-slate-400">No batch uploaded</span>
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Page Average</span>
                <Award className="h-4 w-4 text-rose-300" />
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums text-white">
                {items.length > 0 ? `${pageStats.avgPct.toFixed(1)}%` : "—"}
                {items.length > 0 ? (
                  <span className="ml-2 text-xs font-medium text-slate-300">
                    ({pageStats.passCount}/{items.length} Pass)
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </header>

        {/* Feedback Banners */}
        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-800 shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
            <div className="flex items-center gap-2">
              {detectedMismatchClass ? (
                <button
                  type="button"
                  onClick={() => {
                    const nextClass = String(detectedMismatchClass);
                    setClassNo(nextClass);
                    setPage(1);
                    void runPreview(file, nextClass);
                  }}
                  className="rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-800"
                >
                  Switch to Class {detectedMismatchClass} &amp; re-preview
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setError("")}
                className="rounded-lg p-1 text-red-500 hover:bg-red-100"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}

        {notice ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-900 shadow-sm">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="rounded-lg p-1 text-emerald-600 hover:bg-emerald-100"
              aria-label="Dismiss notice"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Section A: Context Selector & Excel Import Studio */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Session, Class &amp; Excel Import
              </h2>
              <p className="text-xs text-slate-500">
                Choose the academic session and class, then drop an .xlsx file to validate marks
                before saving.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAddingSession((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#c91520]/30 hover:bg-red-50/50 hover:text-[#c91520]"
            >
              <Plus className="h-3.5 w-3.5" />
              {addingSession ? "Cancel new session" : "Add new session"}
            </button>
          </div>

          {addingSession ? (
            <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <input
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                placeholder="Enter session (e.g. 2026-27)"
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium outline-none focus:border-[#c91520]"
              />
              <button
                type="button"
                onClick={() => void handleAddSession()}
                className="rounded-xl bg-[#c91520] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#a8111a]"
              >
                Save session
              </button>
            </div>
          ) : null}

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Session & Class Controls */}
            <div className="space-y-4 lg:col-span-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Academic Session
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#c91520] focus:ring-2 focus:ring-[#c91520]/15"
                  >
                    {sessions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 outline-none transition focus:border-[#c91520] focus:ring-2 focus:ring-[#c91520]/15"
                  >
                    {classes.map((c) => (
                      <option key={c} value={String(c)}>
                        Class {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Import Mode Segmented Control */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Import Mode
                </label>
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
                  {IMPORT_MODES.map((m) => {
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`rounded-xl px-2.5 py-2 text-left transition ${
                          active
                            ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <p className="text-xs font-bold">{m.label}</p>
                        <p className="text-[10px] text-slate-500">{m.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drag & Drop Excel Upload Zone */}
            <div className="lg:col-span-7">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Excel Mark Sheet (.xlsx, max 5 MB)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={(e) => {
                  const chosen = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  handleSelectedFile(chosen);
                }}
                className="hidden"
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  if (dropped) handleSelectedFile(dropped);
                }}
                className={`flex flex-col justify-between gap-3 rounded-2xl border-2 border-dashed p-5 transition sm:flex-row sm:items-center ${
                  isDragging
                    ? "border-[#c91520] bg-red-50/40"
                    : "border-slate-300 bg-slate-50/60 hover:border-slate-400"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#c91520] shadow-sm ring-1 ring-slate-200">
                    {previewBusy ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {file ? file.name : "Drop your .xlsx file here, or click Browse"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {file
                        ? `${(file.size / 1024).toFixed(1)} KB · Ready for Class ${classNo} (${session})`
                        : "Supports the official Class template with Monthly, Half-Yearly & Annual marks."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {file ? (
                    <button
                      type="button"
                      onClick={clearPreview}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Clear
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={previewBusy}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {previewBusy ? "Parsing..." : file ? "Change file" : "Browse file"}
                  </button>
                  {previewRows.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => void confirmImport()}
                      disabled={
                        importBusy ||
                        (previewSummary?.valid ?? 0) === 0 ||
                        Boolean(detectedMismatchClass)
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#c91520] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#a8111a] disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {importBusy ? "Importing..." : "Confirm Import"}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Preview Summary & Table */}
          {previewSummary && previewRows.length > 0 ? (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-6">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Total Rows
                  </p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-slate-900">
                    {previewSummary.total}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Valid Rows
                  </p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-emerald-900">
                    {previewSummary.valid}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    With Warnings
                  </p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-amber-900">
                    {previewSummary.warnings}
                  </p>
                </div>
                <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-red-700">
                    Blocked (Errors)
                  </p>
                  <p className="mt-1 text-2xl font-black tabular-nums text-red-900">
                    {previewSummary.errors}
                  </p>
                </div>
              </div>

              <div className="max-h-96 overflow-auto rounded-2xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-100 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-3.5 py-3">Row</th>
                      <th className="px-3.5 py-3">Roll</th>
                      <th className="px-3.5 py-3">Student Name</th>
                      <th className="px-3.5 py-3">M / HY / A</th>
                      <th className="px-3.5 py-3">Grand Total</th>
                      <th className="px-3.5 py-3">%</th>
                      <th className="px-3.5 py-3">Result</th>
                      <th className="px-3.5 py-3">Status</th>
                      <th className="px-3.5 py-3">Messages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {previewRows.map((row) => {
                      const hasErr = row.errors.length > 0;
                      const hasWarn = row.warnings.length > 0;
                      return (
                        <tr key={row.row} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5 tabular-nums text-slate-500">{row.row}</td>
                          <td className="px-3.5 py-2.5 font-bold tabular-nums text-slate-900">
                            {row.roll_no || "-"}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                            {row.name || "-"}
                          </td>
                          <td className="px-3.5 py-2.5 tabular-nums text-slate-600">
                            {row.monthly_total} / {row.half_yearly_total} / {row.annual_total}
                          </td>
                          <td className="px-3.5 py-2.5 font-bold tabular-nums">
                            {row.grand_total}
                          </td>
                          <td className="px-3.5 py-2.5 tabular-nums">
                            {row.percentage.toFixed(2)}%
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                row.result === "PASS"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {row.result}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                hasErr
                                  ? "bg-red-100 text-red-800"
                                  : hasWarn
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {hasErr ? (
                                <AlertCircle className="h-3 w-3" />
                              ) : hasWarn ? (
                                <AlertTriangle className="h-3 w-3" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {hasErr ? "Error" : hasWarn ? "Warning" : "OK"}
                            </span>
                          </td>
                          <td className="px-3.5 py-2.5 text-xs text-slate-600">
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

        {/* Section B: Student Results Table & Batch Controls */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl font-black text-slate-900">
                  Class {classNo} Results · {session}
                </h2>
                {batch ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold ${
                      batch.is_published
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        batch.is_published ? "bg-emerald-600" : "bg-amber-600"
                      }`}
                    />
                    {batch.is_published ? "Published" : "Unpublished"}
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-slate-600">
                    No batch yet
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>
                  Matching students: <strong className="text-slate-700">{total}</strong>
                </span>
                <span>
                  Pass rule: <strong className="text-slate-700">≥ {settings.passPercentage}%</strong>
                  {settings.minSubjectPercentage
                    ? ` · Min subject: ${settings.minSubjectPercentage}%`
                    : ""}
                </span>
                {batch?.original_filename ? (
                  <span className="truncate">
                    Source: <strong className="text-slate-700">{batch.original_filename}</strong>
                  </span>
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#c91520] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#a8111a] disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Student
              </button>

              {batch ? (
                <>
                  <button
                    type="button"
                    onClick={() => void togglePublish()}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      batch.is_published
                        ? "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    }`}
                  >
                    {batch.is_published ? "Unpublish" : "Publish Results"}
                  </button>

                  <a
                    href={`/api/admin/results/export?session=${encodeURIComponent(session)}&class=${encodeURIComponent(classNo)}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                    Export Excel
                  </a>

                  <button
                    type="button"
                    onClick={() => void deleteBatch()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Batch
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by student name or roll number..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-10 pr-9 text-sm outline-none transition focus:border-[#c91520] focus:bg-white focus:ring-2 focus:ring-[#c91520]/15"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Data Table */}
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
            {loadingList ? (
              <div className="flex flex-col items-center justify-center gap-2 py-14 text-sm text-slate-500">
                <Loader2 className="h-6 w-6 animate-spin text-[#c91520]" />
                <span>Loading student results...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <FileSpreadsheet className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-slate-800">
                  No results found for Class {classNo} ({session})
                </p>
                <p className="max-w-md text-xs text-slate-500">
                  {search
                    ? "Try clearing your search filter or checking a different roll number."
                    : "Upload an Excel mark sheet above or click Add Student to create records."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3.5">Roll No.</th>
                      <th className="px-4 py-3.5">Student</th>
                      <th className="px-4 py-3.5">Father&apos;s Name</th>
                      <th className="px-4 py-3.5 text-right">Monthly</th>
                      <th className="px-4 py-3.5 text-right">Half-Yearly</th>
                      <th className="px-4 py-3.5 text-right">Annual</th>
                      <th className="px-4 py-3.5 text-right">Grand Total</th>
                      <th className="px-4 py-3.5 text-right">%</th>
                      <th className="px-4 py-3.5">Result</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {items.map((student) => (
                      <tr key={student.id} className="transition hover:bg-slate-50/80">
                        <td className="px-4 py-3.5">
                          <span className="inline-flex min-w-[2.5rem] items-center justify-center rounded-lg bg-slate-100 px-2 py-1 text-xs font-black tabular-nums text-slate-800">
                            {student.roll_no}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-slate-900">{student.name}</p>
                          {student.register_no ? (
                            <p className="text-[11px] text-slate-500">Reg: {student.register_no}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {student.father_name || "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                          {student.monthly_total}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                          {student.half_yearly_total}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                          {student.annual_total}
                        </td>
                        <td className="px-4 py-3.5 text-right font-extrabold tabular-nums text-slate-900">
                          {student.grand_total}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                          {student.percentage.toFixed(2)}%
                        </td>
                        <td className="px-4 py-3.5">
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
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openStudentModal(student.id, "view")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => void openStudentModal(student.id, "edit")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteStudent(student)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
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
              </div>
            )}
          </div>

          {totalPages > 1 ? (
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
              <span className="text-xs font-medium text-slate-500">
                Page <strong className="text-slate-800">{page}</strong> of{" "}
                <strong className="text-slate-800">{totalPages}</strong> · {total} total
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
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
