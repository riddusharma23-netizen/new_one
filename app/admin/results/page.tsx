"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CalendarDays,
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
import {
  ALL_CLASSES,
  CLASS_11_STREAM_OPTIONS,
  DEFAULT_SUBJECT_CONFIG,
  normalizeSessionValue,
  type Exam,
  type ParsedMark,
  type ResultSettings,
  type SubjectConfig,
  type UniversalParsedStudent,
} from "@/lib/results";
import type { ResultData } from "@/app/student-corner/result/types";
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

type PreviewClassBreakdown = {
  session: string;
  class_no: number;
  total: number;
  valid: number;
  warnings: number;
  errors: number;
  existingBatch: {
    id: number;
    is_published: boolean;
    imported_rows: number;
  } | null;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data?: T;
};

const IMPORT_MODES: {
  id: "upsert" | "insert_only" | "replace";
  label: string;
}[] = [
  { id: "upsert", label: "Add & Update existing (Recommended)" },
  { id: "insert_only", label: "Only add new students" },
  { id: "replace", label: "Replace matching class batches" },
];

export default function ResultsAdminPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRequestId = useRef(0);
  const listRequestId = useRef(0);
  const initializedSession = useRef(false);

  const [sessions, setSessions] = useState<string[]>(["2025-26", "2024-25"]);
  const [classes, setClasses] = useState<number[]>([...ALL_CLASSES]);
  const [config, setConfig] = useState<SubjectConfig[]>(DEFAULT_SUBJECT_CONFIG);
  const [configsByClass, setConfigsByClass] = useState<Record<number, SubjectConfig[]>>({});
  const [settings, setSettings] = useState<ResultSettings>({
    passPercentage: 33,
    minSubjectPercentage: null,
    schoolName: "Smt. Champi Devi Inter College",
  });

  // Single simple Session input for uploads + filters for directory
  const [uploadSession, setUploadSession] = useState("2024-25");
  const [filterSession, setFilterSession] = useState("2024-25");
  const [filterClass, setFilterClass] = useState("all");
  const [filterResult, setFilterResult] = useState<"ALL" | "PASS" | "FAIL">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Import state
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewRows, setPreviewRows] = useState<UniversalParsedStudent[]>([]);
  const [previewSummary, setPreviewSummary] = useState<PreviewSummary | null>(null);
  const [previewClasses, setPreviewClasses] = useState<PreviewClassBreakdown[]>([]);
  const [previewFilename, setPreviewFilename] = useState("");
  const [hasSessionColumn, setHasSessionColumn] = useState(false);
  const [detectedTitleSession, setDetectedTitleSession] = useState<string | null>(null);
  const [previewDefaultSession, setPreviewDefaultSession] = useState("");
  const [mode, setMode] = useState<"upsert" | "insert_only" | "replace">("upsert");
  const [previewBusy, setPreviewBusy] = useState(false);
  const [importBusy, setImportBusy] = useState(false);

  // Directory state
  const [items, setItems] = useState<StudentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [summaryStats, setSummaryStats] = useState({
    totalStudents: 0,
    passCount: 0,
    avgPercentage: 0,
  });
  const [limit, setLimit] = useState(25);
  const [batches, setBatches] = useState<BatchInfo[]>([]);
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
    resultData?: ResultData | null;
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
        session: filterSession,
        class: filterClass,
        page: String(page),
      });
      if (filterResult !== "ALL") qs.set("result", filterResult);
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
        summary: {
          totalStudents: number;
          passCount: number;
          avgPercentage: number;
        };
        page: number;
        limit: number;
        sessions: string[];
        classes: number[];
        config: SubjectConfig[];
        configsByClass?: Record<number, SubjectConfig[]>;
        settings: ResultSettings;
        batches: BatchInfo[];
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
      setSummaryStats(
        payload.data.summary ?? {
          totalStudents: payload.data.total,
          passCount: 0,
          avgPercentage: 0,
        }
      );
      setLimit(payload.data.limit);
      setBatches(payload.data.batches ?? []);
      setBatch(payload.data.batch);
      if (payload.data.sessions.length > 0) {
        setSessions(payload.data.sessions);
        if (!initializedSession.current) {
          initializedSession.current = true;
          const preferred = payload.data.sessions.includes(filterSession)
            ? filterSession
            : payload.data.sessions[0];
          setUploadSession(preferred);
          if (preferred !== filterSession && filterSession !== "all") {
            setFilterSession(preferred);
          }
        }
      }
      if (payload.data.classes.length > 0) {
        setClasses(payload.data.classes);
      }
      if (payload.data.config.length > 0) {
        setConfig(payload.data.config);
      }
      if (payload.data.configsByClass) {
        setConfigsByClass(payload.data.configsByClass);
      }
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
  }, [filterClass, filterResult, filterSession, page, router, search]);

  useEffect(() => {
    void Promise.resolve().then(loadResults);
  }, [loadResults]);

  async function runPreview(selectedFile?: File | null, overrideSession?: string) {
    const targetFile = selectedFile ?? file;
    const rawSession = overrideSession ?? uploadSession;
    const normalizedSession = normalizeSessionValue(rawSession);

    if (!targetFile) {
      setError("Choose an .xlsx file first.");
      return;
    }
    if (rawSession.trim() && !normalizedSession) {
      setError("Enter Academic Session in YYYY-YY format (e.g. 2025-26).");
      return;
    }

    const requestId = ++previewRequestId.current;
    setError("");
    setNotice("");
    setPreviewRows([]);
    setPreviewSummary(null);
    setPreviewClasses([]);
    setPreviewFilename("");
    setHasSessionColumn(false);
    setDetectedTitleSession(null);
    setPreviewBusy(true);

    try {
      const formData = new FormData();
      formData.set("file", targetFile);
      if (normalizedSession) formData.set("session", normalizedSession);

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
        rows: UniversalParsedStudent[];
        summary: PreviewSummary;
        classes: PreviewClassBreakdown[];
        filename: string;
        hasSessionColumn: boolean;
        detectedTitleSession: string | null;
      }>;
      if (requestId !== previewRequestId.current) return;

      if (!response.ok || payload.success === false || !payload.data) {
        throw new Error(payload.message || "Unable to preview Excel file.");
      }

      setPreviewRows(payload.data.rows);
      setPreviewSummary(payload.data.summary);
      setPreviewClasses(payload.data.classes ?? []);
      setPreviewFilename(payload.data.filename);
      setHasSessionColumn(payload.data.hasSessionColumn);
      setDetectedTitleSession(payload.data.detectedTitleSession);
      setPreviewDefaultSession(normalizedSession ?? "");

      const classSummaryText = (payload.data.classes ?? [])
        .map((c) => `Class ${c.class_no} (${c.valid}/${c.total})`)
        .join(", ");

      setNotice(
        `Preview ready: ${payload.data.summary.valid} valid rows across ${classSummaryText || "sheet"}${
          payload.data.summary.warnings > 0
            ? `, ${payload.data.summary.warnings} warnings`
            : ""
        }${
          payload.data.summary.errors > 0
            ? `, ${payload.data.summary.errors} errors`
            : ""
        }.`
      );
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
    const targetBatchesText = previewClasses
      .map((c) => `Class ${c.class_no} (${c.session})`)
      .join(", ");

    if (
      mode === "replace" &&
      !window.confirm(
        `Replace EVERY existing result in: ${targetBatchesText}? Students missing from this sheet will be removed.`
      )
    ) {
      return;
    }

    setError("");
    setNotice("");
    setImportBusy(true);
    try {
      const normalizedSession = normalizeSessionValue(uploadSession) ?? "";
      const response = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session: normalizedSession,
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
        affectedBatches: Array<{
          session: string;
          class_no: number;
          imported: number;
          updated: number;
        }>;
      }>;
      if (!response.ok || payload.success === false || !payload.data) {
        throw new Error(payload.message || "Import failed.");
      }

      const affected = payload.data.affectedBatches ?? [];
      const uniqueSessions = [...new Set(affected.map((b) => b.session))];
      const uniqueClasses = [...new Set(affected.map((b) => b.class_no))];

      if (uniqueSessions.length === 1) {
        setFilterSession(uniqueSessions[0]);
        setUploadSession(uniqueSessions[0]);
      } else if (uniqueSessions.length > 1) {
        setFilterSession("all");
      }
      if (uniqueClasses.length === 1) {
        setFilterClass(String(uniqueClasses[0]));
      } else {
        setFilterClass("all");
      }

      setNotice(
        `Saved ${payload.data.imported} new + ${payload.data.updated} updated student(s) (${payload.data.skipped} skipped). Use Publish when ready to go live.`
      );
      clearPreview();
      setPage(1);
      await loadResults();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Import failed.");
    } finally {
      setImportBusy(false);
    }
  }

  async function togglePublishBatch(targetSession: string, targetClass: number, nextPublished: boolean) {
    setError("");
    setNotice("");
    const response = await fetch("/api/admin/results/batches/publish", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session: targetSession,
        class: targetClass,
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
        ? `Class ${targetClass} (${targetSession}) results are now PUBLISHED.`
        : `Class ${targetClass} (${targetSession}) results are now UNPUBLISHED.`
    );
    await loadResults();
  }

  async function togglePublishAllInSession(targetSession: string, nextPublished: boolean) {
    setError("");
    setNotice("");
    const response = await fetch("/api/admin/results/batches/publish", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session: targetSession,
        publishAll: true,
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
        ? `All classes for ${targetSession} are now PUBLISHED.`
        : `All classes for ${targetSession} are now UNPUBLISHED.`
    );
    await loadResults();
  }

  async function deleteBatch(targetBatch: BatchInfo) {
    if (
      !window.confirm(
        `Delete the entire Class ${targetBatch.class_no} (${targetBatch.session}) batch (${targetBatch.imported_rows} students)? This cannot be undone.`
      )
    ) {
      return;
    }
    setError("");
    setNotice("");
    const response = await fetch(
      `/api/admin/results/batches?session=${encodeURIComponent(targetBatch.session)}&class=${encodeURIComponent(String(targetBatch.class_no))}`,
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
    setNotice(`Deleted Class ${targetBatch.class_no} (${targetBatch.session}) batch.`);
    if (filterClass === String(targetBatch.class_no)) {
      setFilterClass("all");
    }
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
      resultData?: ResultData | null;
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
        `Delete result for ${student.name} (Class ${student.class_no}, Roll ${student.roll_no})?`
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
    setNotice(
      `Deleted result for ${student.name} (Class ${student.class_no}, Roll ${student.roll_no}).`
    );
    await loadResults();
  }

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
    setPreviewClasses([]);
    setPreviewFilename("");
    setHasSessionColumn(false);
    setDetectedTitleSession(null);
    setPreviewDefaultSession("");
  }

  function handleSessionSelect(nextSession: string) {
    setUploadSession(nextSession);
    setFilterSession(nextSession);
    setFilterClass("all");
    setPage(1);
    if (file && !hasSessionColumn) {
      void runPreview(file, nextSession);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const publishedCount = useMemo(
    () => batches.filter((b) => b.is_published).length,
    [batches]
  );

  const passRate = useMemo(() => {
    if (summaryStats.totalStudents === 0) return 0;
    return (summaryStats.passCount / summaryStats.totalStudents) * 100;
  }, [summaryStats]);

  const modalDefaultSession = useMemo(() => {
    if (filterSession !== "all") return filterSession;
    return normalizeSessionValue(uploadSession) ?? sessions[0] ?? "2025-26";
  }, [filterSession, sessions, uploadSession]);

  const modalDefaultClass = useMemo(() => {
    if (filterClass !== "all") {
      const parsed = Number(filterClass);
      if (Number.isInteger(parsed) && parsed > 0) return parsed;
    }
    return batches[0]?.class_no ?? 6;
  }, [batches, filterClass]);

  const allSessionBatchesPublished =
    filterSession !== "all" && batches.length > 0 && batches.every((b) => b.is_published);

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 sm:px-6 lg:px-8">
      <div className="admin-results-shell mx-auto max-w-7xl space-y-6">
        {/* Hero Header */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101a2b] via-[#17253d] to-[#23192d] p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#c91520]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                Unified Examination Control
              </div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                Student Results Management
              </h1>
              <p className="max-w-2xl text-sm text-slate-300">
                One unified entry system and uniform proforma across all classes (1–12) for{" "}
                {settings.schoolName}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="/api/admin/results/template"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Download className="h-4 w-4" />
                Universal Proforma
              </a>
              <a
                href="/api/admin/results/template?class=9"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Download className="h-4 w-4" />
                Class 9 Proforma
              </a>
              <a
                href="/api/admin/results/template?class=11"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                <Download className="h-4 w-4" />
                Class 11 Proforma
              </a>
              <button
                type="button"
                onClick={() =>
                  setFormModal({
                    mode: "create",
                    config,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#c91520] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-950/40 transition hover:bg-[#a8111a]"
              >
                <Plus className="h-4 w-4" />
                Add Student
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
                <span>Viewing Scope</span>
                <Layers className="h-4 w-4 text-amber-300" />
              </div>
              <p className="mt-1.5 text-xl font-black text-white">
                {filterClass === "all" ? "All Classes" : `Class ${filterClass}`} ·{" "}
                {filterSession === "all" ? "All Years" : filterSession}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Students Matched</span>
                <Users className="h-4 w-4 text-sky-300" />
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums text-white">
                {summaryStats.totalStudents}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Published Batches</span>
                <Globe className="h-4 w-4 text-emerald-300" />
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums text-white">
                {batches.length > 0 ? (
                  <>
                    {publishedCount} / {batches.length}{" "}
                    <span className="text-xs font-semibold text-emerald-300">Live</span>
                  </>
                ) : (
                  <span className="text-sm font-semibold text-slate-400">No batches yet</span>
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Average &amp; Pass Rate</span>
                <Award className="h-4 w-4 text-rose-300" />
              </div>
              <p className="mt-1.5 text-xl font-black tabular-nums text-white">
                {summaryStats.totalStudents > 0
                  ? `${summaryStats.avgPercentage.toFixed(1)}%`
                  : "—"}
                {summaryStats.totalStudents > 0 ? (
                  <span className="ml-2 text-xs font-medium text-slate-300">
                    ({passRate.toFixed(0)}% Pass)
                  </span>
                ) : null}
              </p>
            </div>
          </div>
        </header>

        {/* Feedback Banners */}
        {error ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-800 shadow-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 text-red-500 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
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

        {/* Section A: Single Unified Entry / Upload */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Single Result Upload — All Classes
              </h2>
              <p className="text-xs text-slate-500">
                Drop any Excel sheet (single class or mixed classes 1–12). Class is auto-detected
                from the sheet using the same universal proforma.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
              10-Subject Uniform Proforma
            </span>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            {/* Single Year / Session Input */}
            <div className="space-y-2.5 lg:col-span-4">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <CalendarDays className="h-3.5 w-3.5 text-[#c91520]" />
                Default Academic Year / Session
              </label>

              <div className="flex gap-2">
                <input
                  list="upload-session-list"
                  value={uploadSession}
                  onChange={(e) => setUploadSession(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const norm = normalizeSessionValue(uploadSession);
                      if (norm) {
                        setUploadSession(norm);
                        if (file && !hasSessionColumn && norm !== previewDefaultSession) {
                          void runPreview(file, norm);
                        }
                      }
                    }
                  }}
                  onBlur={() => {
                    const norm = normalizeSessionValue(uploadSession);
                    if (norm) {
                      if (norm !== uploadSession) setUploadSession(norm);
                      if (file && !hasSessionColumn && norm !== previewDefaultSession) {
                        void runPreview(file, norm);
                      }
                    }
                  }}
                  placeholder="e.g. 2025-26"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none transition focus:border-[#c91520] focus:ring-2 focus:ring-[#c91520]/15"
                />
                <datalist id="upload-session-list">
                  {sessions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {sessions.map((s) => {
                  const active = normalizeSessionValue(uploadSession) === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleSessionSelect(s)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        active
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] leading-relaxed text-slate-500">
                Used automatically when your Excel file has no <strong>Session</strong> column. If
                the file includes a Session column, each row&apos;s own year is used.
              </p>
            </div>

            {/* Single Drag & Drop Excel Upload Zone */}
            <div className="lg:col-span-8">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Upload className="h-3.5 w-3.5 text-[#c91520]" />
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
                className={`flex min-h-[108px] flex-col justify-between gap-4 rounded-2xl border-2 border-dashed p-5 transition sm:flex-row sm:items-center ${
                  isDragging
                    ? "border-[#c91520] bg-red-50/40"
                    : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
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
                      {file ? file.name : "Drop your .xlsx sheet here, or click Browse"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {file
                        ? `${(file.size / 1024).toFixed(1)} KB · Default year: ${normalizeSessionValue(uploadSession) || "Not set"}`
                        : "Supports Class 6/7/8 sheets, mixed multi-class sheets, or the Universal Proforma."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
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
                </div>
              </div>
            </div>
          </div>

          {/* Preview Summary & Table */}
          {previewSummary && previewRows.length > 0 ? (
            <div className="mt-6 space-y-4 border-t border-slate-200 pt-6">
              {detectedTitleSession &&
              !hasSessionColumn &&
              detectedTitleSession !== normalizeSessionValue(uploadSession) ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                  <span>
                    Sheet heading mentions <strong>{detectedTitleSession}</strong>, while Default
                    Year is set to <strong>{uploadSession}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSessionSelect(detectedTitleSession)}
                    className="rounded-lg bg-amber-700 px-3 py-1 font-bold text-white hover:bg-amber-800"
                  >
                    Use {detectedTitleSession}
                  </button>
                </div>
              ) : null}

              {/* Auto-detected Classes Breakdown */}
              {previewClasses.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Detected in file:
                  </span>
                  {previewClasses.map((grp) => (
                    <span
                      key={`${grp.session}-${grp.class_no}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-800"
                    >
                      <span>
                        Class {grp.class_no} · {grp.session}
                      </span>
                      <span className="text-emerald-700">({grp.valid} valid)</span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                        {grp.existingBatch
                          ? `Updates (${grp.existingBatch.imported_rows} existing)`
                          : "New batch"}
                      </span>
                    </span>
                  ))}
                </div>
              ) : null}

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
                      <th className="px-3.5 py-3">Session</th>
                      <th className="px-3.5 py-3">Class</th>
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
                          <td className="px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                            {row.session || "—"}
                          </td>
                          <td className="px-3.5 py-2.5">
                            <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800">
                              {row.class_no > 0 ? `Class ${row.class_no}` : "—"}
                            </span>
                          </td>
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

              <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    If roll exists:
                  </label>
                  <select
                    value={mode}
                    onChange={(e) =>
                      setMode(e.target.value as "upsert" | "insert_only" | "replace")
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-[#c91520]"
                  >
                    {IMPORT_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={clearPreview}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void confirmImport()}
                    disabled={importBusy || previewSummary.valid === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#c91520] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#a8111a] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {importBusy
                      ? "Saving..."
                      : `Confirm & Save ${previewSummary.valid} Student${
                          previewSummary.valid === 1 ? "" : "s"
                        }`}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Section B: Unified Results Directory & Class Batch Status */}
        <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/80">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900">
                Results Directory · {filterSession === "all" ? "All Sessions" : filterSession}
                {filterClass !== "all" ? ` · Class ${filterClass}` : " · All Classes"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Matching students: <strong className="text-slate-700">{total}</strong> · Pass rule:{" "}
                <strong className="text-slate-700">≥ {settings.passPercentage}%</strong>
                {settings.minSubjectPercentage
                  ? ` · Min subject: ${settings.minSubjectPercentage}%`
                  : ""}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/api/admin/results/export?session=${encodeURIComponent(filterSession)}&class=${encodeURIComponent(filterClass)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
                Export Excel
              </a>

              {filterSession !== "all" && filterClass === "all" && batches.length > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    void togglePublishAllInSession(filterSession, !allSessionBatchesPublished)
                  }
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    allSessionBatchesPublished
                      ? "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                      : "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                  }`}
                >
                  {allSessionBatchesPublished
                    ? `Unpublish All (${filterSession})`
                    : `Publish All (${filterSession})`}
                </button>
              ) : null}

              {batch ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      void togglePublishBatch(batch.session, batch.class_no, !batch.is_published)
                    }
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      batch.is_published
                        ? "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                        : "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                    }`}
                  >
                    {batch.is_published ? "Unpublish" : "Publish Results"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteBatch(batch)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Batch
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {/* Session & Class Filter Strip */}
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Year:
              </span>
              <button
                type="button"
                onClick={() => {
                  setFilterSession("all");
                  setFilterClass("all");
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  filterSession === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Years
              </button>
              {sessions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setFilterSession(s);
                    setUploadSession(s);
                    setFilterClass("all");
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    filterSession === s
                      ? "bg-[#c91520] text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Class Batches & Quick Publish Strip */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Class:
              </span>
              <button
                type="button"
                onClick={() => {
                  setFilterClass("all");
                  setPage(1);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  filterClass === "all"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Classes
              </button>

              {batches.map((b) => {
                const isSelected =
                  filterClass === String(b.class_no) &&
                  (filterSession === "all" || filterSession === b.session);
                return (
                  <div
                    key={b.id}
                    className={`inline-flex items-center overflow-hidden rounded-xl border text-xs font-bold transition ${
                      isSelected
                        ? "border-[#c91520] bg-red-50/70 text-[#c91520]"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFilterSession(b.session);
                        setFilterClass(String(b.class_no));
                        setPage(1);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-white/70"
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          b.is_published ? "bg-emerald-500" : "bg-amber-400"
                        }`}
                      />
                      <span>
                        Class {b.class_no}
                        {filterSession === "all" ? ` (${b.session})` : ""}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        · {b.imported_rows}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void togglePublishBatch(b.session, b.class_no, !b.is_published)
                      }
                      title={b.is_published ? "Click to Unpublish" : "Click to Publish Live"}
                      className={`border-l px-2 py-1.5 text-[10px] font-extrabold uppercase transition ${
                        b.is_published
                          ? "border-emerald-200 bg-emerald-100/80 text-emerald-800 hover:bg-emerald-200"
                          : "border-amber-200 bg-amber-100/80 text-amber-900 hover:bg-amber-200"
                      }`}
                    >
                      {b.is_published ? "Live" : "Draft"}
                    </button>
                  </div>
                );
              })}

              <select
                aria-label="Filter by any class 1-12"
                value={filterClass}
                onChange={(e) => {
                  setFilterClass(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-[#c91520]"
              >
                <option value="all">Jump to Class...</option>
                {classes.map((c) => (
                  <option key={c} value={String(c)}>
                    Class {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search & Result Status Filter */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, roll no., register no., or father's name..."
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

            <div className="flex items-center gap-1.5">
              {(["ALL", "PASS", "FAIL"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setFilterResult(status);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                    filterResult === status
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {status === "ALL" ? "All Results" : status}
                </button>
              ))}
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
                  No results found for{" "}
                  {filterClass === "all" ? "All Classes" : `Class ${filterClass}`} (
                  {filterSession === "all" ? "All Years" : filterSession})
                </p>
                <p className="max-w-md text-xs text-slate-500">
                  {search || filterResult !== "ALL"
                    ? "Try clearing your search or status filter."
                    : "Drop an Excel mark sheet above or click Add Student to create records."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                    <tr>
                      <th className="px-4 py-3.5">Class</th>
                      {filterSession === "all" ? (
                        <th className="px-4 py-3.5">Session</th>
                      ) : null}
                      <th className="px-4 py-3.5">Roll No.</th>
                      <th className="px-4 py-3.5">Student</th>
                      <th className="px-4 py-3.5">Father&apos;s Name</th>
                      <th className="px-4 py-3.5 text-right">
                        {filterClass === "9" ? "Internal" : filterClass === "11" ? "—" : "Monthly"}
                      </th>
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
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                            Class {student.class_no}
                          </span>
                          {student.class_no === 11 && student.stream ? (
                            <p className="mt-1 text-[10px] font-semibold text-slate-500">
                              {CLASS_11_STREAM_OPTIONS.find((o) => o.id === student.stream)?.label ??
                                student.stream}
                            </p>
                          ) : null}
                        </td>
                        {filterSession === "all" ? (
                          <td className="px-4 py-3.5 text-xs font-semibold text-slate-600">
                            {student.session}
                          </td>
                        ) : null}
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
                          {student.class_no === 11 ? "—" : student.monthly_total}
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
          resultData={viewDetail.resultData}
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

      {/* Unified Add / Edit Modal */}
      {formModal ? (
        <StudentFormModal
          mode={formModal.mode}
          session={modalDefaultSession}
          classNo={modalDefaultClass}
          sessions={sessions}
          classes={classes}
          config={formModal.config}
          configsByClass={configsByClass}
          settings={settings}
          initialStudent={formModal.student}
          initialMarks={formModal.marks}
          onClose={() => setFormModal(null)}
          onSaved={async (msg, meta) => {
            setNotice(msg);
            if (meta) {
              setFilterSession(meta.session);
              setUploadSession(meta.session);
              setFilterClass(String(meta.classNo));
            }
            await loadResults();
          }}
        />
      ) : null}
    </main>
  );
}
