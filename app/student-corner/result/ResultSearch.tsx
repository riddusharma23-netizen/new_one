"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  FileDown,
  GraduationCap,
  Hash,
  HelpCircle,
  Layers,
  Loader2,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import type { ResultData } from "./types";

interface ResultForm {
  studentName: string;
  rollNo: string;
  studentClass: string;
  session: string;
}

interface ResultSearchProps {
  onResult: (data: ResultData | null) => void;
}

function Dropdown({
  label,
  icon,
  value,
  options,
  placeholder,
  disabled = false,
  formatOption,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  formatOption?: (val: string) => string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
        {icon} {label}
      </label>
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          className="flex h-12 w-full items-center justify-between rounded-xl border border-slate-300 bg-white/60 backdrop-blur-sm px-3.5 text-sm font-semibold text-slate-900 outline-none transition hover:border-slate-400 focus:border-[#B60F17] focus:bg-white focus:ring-2 focus:ring-[#B60F17]/15 disabled:opacity-60 shadow-sm"
        >
          <span className={value ? "text-slate-900" : "font-normal text-slate-400"}>
            {value ? (formatOption ? formatOption(value) : value) : placeholder}
          </span>
          <ChevronDown
            size={16}
            className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && options.length > 0 && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
            <div className="absolute z-30 mt-2 grid max-h-56 w-full grid-cols-2 gap-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl sm:grid-cols-3">
              {options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`rounded-xl py-2.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] ${
                    opt === value
                      ? "bg-gradient-to-br from-[#B60F17] to-[#FF6A00] text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {formatOption ? formatOption(opt) : opt}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ResultSearch({ onResult }: ResultSearchProps) {
  const [sessions, setSessions] = useState<string[]>([]);
  const [allClasses, setAllClasses] = useState<string[]>([]);
  const [publishedBatches, setPublishedBatches] = useState<
    Array<{ session: string; class_no: number }>
  >([]);
  const [form, setForm] = useState<ResultForm>({
    studentName: "",
    rollNo: "",
    studentClass: "",
    session: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [optionsLoaded, setOptionsLoaded] = useState(false);

  useEffect(() => {
    void fetch("/api/results/options", { cache: "no-store" })
      .then((r) => r.json())
      .then((payload) => {
        const data = (payload.data ?? {}) as {
          sessions?: string[];
          classes?: number[];
          batches?: Array<{ session: string; class_no: number }>;
        };
        const nextSessions = data.sessions ?? [];
        const nextClasses = (data.classes ?? []).map(String);
        const nextBatches = data.batches ?? [];
        setSessions(nextSessions);
        setAllClasses(nextClasses);
        setPublishedBatches(nextBatches);
        setForm((current) => {
          const nextSession = current.session || nextSessions[0] || "";
          const sessionClasses = nextBatches
            .filter((b) => b.session === nextSession)
            .map((b) => String(b.class_no));
          return {
            ...current,
            session: nextSession,
            studentClass:
              current.studentClass || (sessionClasses.length === 1 ? sessionClasses[0] : ""),
          };
        });
      })
      .catch(() => {
        setError("Unable to load published sessions and classes.");
      })
      .finally(() => setOptionsLoaded(true));
  }, []);

  const visibleClasses = (() => {
    if (!form.session || publishedBatches.length === 0) return allClasses;
    const forSession = [
      ...new Set(
        publishedBatches
          .filter((b) => b.session === form.session)
          .map((b) => b.class_no)
      ),
    ]
      .sort((a, b) => a - b)
      .map(String);
    return forSession.length > 0 ? forSession : allClasses;
  })();

  const update = (field: keyof ResultForm, value: string) => {
    setForm((f) => {
      if (field === "session") {
        const forNewSession = publishedBatches
          .filter((b) => b.session === value)
          .map((b) => String(b.class_no));
        const keepsClass =
          forNewSession.length === 0 || forNewSession.includes(f.studentClass);
        return {
          ...f,
          session: value,
          studentClass: keepsClass
            ? f.studentClass
            : forNewSession.length === 1
              ? forNewSession[0]
              : "",
        };
      }
      return { ...f, [field]: value };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.studentName.trim()) {
      setError("Please enter the student's full name.");
      return;
    }
    if (!form.rollNo.trim()) {
      setError("Please enter the roll number.");
      return;
    }
    if (!form.studentClass) {
      setError("Please select a class.");
      return;
    }
    if (!form.session) {
      setError("Please select an academic session.");
      return;
    }

    onResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/results/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: form.studentName.trim(),
          rollNo: form.rollNo.trim(),
          class: form.studentClass,
          session: form.session,
        }),
      });
      const payload = (await response.json()) as {
        success?: boolean;
        message?: string;
        data?: ResultData;
      };

      if (!response.ok || !payload.success || !payload.data) {
        setError(
          payload.message ||
            "No result found. Please check the name, roll number, class and session."
        );
        return;
      }

      onResult(payload.data);
    } catch {
      setError("Could not contact the result service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const noPublishedResults = optionsLoaded && sessions.length === 0;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Main Search Card */}
      <div className="rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-200/80 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-3xl border-b border-slate-100 bg-gradient-to-r from-[#B60F17] via-[#d3330f] to-[#FF6A00] px-6 py-5 text-white sm:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/95 text-[#B60F17] shadow-md">
              <GraduationCap size={24} />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/85">
                Student Verification
              </p>
              <h2 className="text-xl font-black tracking-tight sm:text-2xl">
                Check Examination Result
              </h2>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white backdrop-blur-sm">
            <span
              className={`h-2 w-2 rounded-full ${
                noPublishedResults ? "bg-amber-300" : "bg-emerald-300"
              }`}
            />
            {noPublishedResults ? "Awaiting Publication" : "Results Active"}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
          <p className="text-sm text-slate-600">
            Enter your details exactly as printed on your school admit card or register.
          </p>

          {noPublishedResults ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">
              <AlertCircle size={18} className="shrink-0 text-amber-600" />
              <span>
                Examination results have not been published yet. Please check back later.
              </span>
            </div>
          ) : null}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <User size={14} className="text-[#B60F17]" /> Student Name
              </label>
              <div className="relative">
                <input
                  value={form.studentName}
                  onChange={(e) => update("studentName", e.target.value)}
                  placeholder="Enter student's full name"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-white/60 backdrop-blur-sm px-3.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 outline-none transition hover:border-slate-400 focus:border-[#B60F17] focus:bg-white focus:ring-2 focus:ring-[#B60F17]/15 shadow-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <Hash size={14} className="text-[#B60F17]" /> Roll Number
              </label>
              <input
                value={form.rollNo}
                onChange={(e) => update("rollNo", e.target.value)}
                placeholder="e.g. 101"
                className="h-12 w-full rounded-xl border border-slate-300 bg-white/60 backdrop-blur-sm px-3.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 outline-none transition hover:border-slate-400 focus:border-[#B60F17] focus:bg-white focus:ring-2 focus:ring-[#B60F17]/15 shadow-sm"
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Dropdown
              label="Class"
              icon={<Layers size={14} className="text-[#B60F17]" />}
              value={form.studentClass}
              options={visibleClasses}
              placeholder={optionsLoaded ? "Select Class" : "Loading classes..."}
              disabled={noPublishedResults}
              formatOption={(v) => `Class ${v}`}
              onChange={(v) => update("studentClass", v)}
            />
            <Dropdown
              label="Session"
              icon={<CalendarDays size={14} className="text-[#B60F17]" />}
              value={form.session}
              options={sessions}
              placeholder={optionsLoaded ? "Select Session" : "Loading sessions..."}
              disabled={noPublishedResults}
              onChange={(v) => update("session", v)}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
              <AlertCircle size={18} className="shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={loading || noPublishedResults}
              className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#B60F17] via-[#d3330f] to-[#FF6A00] px-8 text-sm font-bold text-white shadow-lg shadow-[#B60F17]/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#B60F17]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6A00] focus-visible:ring-offset-2 disabled:opacity-60 disabled:hover:translate-y-0 sm:w-auto"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Search size={18} className="transition group-hover:scale-110" />
              )}
              {loading ? "Searching Records..." : "View Result"}
            </button>

            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <ShieldCheck size={15} className="shrink-0 text-emerald-600" />
              Official Examination Portal · SCDIC
            </p>
          </div>
        </form>
      </div>

      {/* Right Sidebar: Instructions & Live Status */}
      <aside className="flex flex-col justify-between gap-5 rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200/80 lg:col-span-4">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-[#B60F17]">
              <BookOpenCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">How to Check Result</h3>
              <p className="text-[11px] text-slate-500">Quick instructions for students</p>
            </div>
          </div>

          <ol className="space-y-3.5 text-xs text-slate-600">
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                1
              </span>
              <span>
                Enter your <strong className="text-slate-800">Full Name</strong> and{" "}
                <strong className="text-slate-800">Roll Number</strong> as recorded in the school
                register.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                2
              </span>
              <span>
                Select your <strong className="text-slate-800">Class</strong> and{" "}
                <strong className="text-slate-800">Academic Session</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                3
              </span>
              <span>
                Click <strong className="text-slate-800">View Result</strong> to inspect Monthly,
                Half-Yearly, and Annual marks.
              </span>
            </li>
          </ol>

          {/* Published Sessions Box */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Published Sessions
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {sessions.length > 0 ? (
                sessions.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-100/80 px-2.5 py-1 text-xs font-bold text-emerald-800"
                  >
                    <CheckCircle2 size={12} />
                    {s}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  {optionsLoaded ? "No sessions published yet" : "Checking..."}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <FileDown size={14} />
            PDF Download Tip
          </div>
          <p className="leading-relaxed text-amber-900/85">
            After your marksheet opens, click <strong>Print / Download PDF</strong> and choose{" "}
            <em>Save as PDF</em> (A4 Landscape for Class 9 &amp; 11, A4 Portrait for other classes).
          </p>
          <p className="flex items-start gap-1.5 border-t border-amber-200/70 pt-2 text-[11px] text-amber-900/80">
            <HelpCircle size={13} className="mt-0.5 shrink-0" />
            For any correction in marks or spelling, contact the school office.
          </p>
        </div>
      </aside>
    </div>
  );
}
