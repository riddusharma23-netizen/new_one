"use client";

import { useState } from "react";
import { Award, CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import ResultSearch from "@/app/student-corner/result/ResultSearch";
import ResultCard from "@/app/student-corner/result/ResultCard";
import type { ResultData } from "./types";

const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${(i * 37) % 100}%`,
  animationDelay: `${i * 0.5}s`,
}));

export default function ResultPage() {
  const [result, setResult] = useState<ResultData | null>(null);

  return (
    <main className="result-page relative min-h-screen bg-[#f6f7fb] overflow-hidden">
      {/* Background Live Wallpaper */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-mesh opacity-40">
        <div className="bg-blob bg-blob1"></div>
        <div className="bg-blob bg-blob2"></div>
        <div className="bg-blob bg-blob3"></div>

        {particles.map((particle) => (
          <span
            key={particle.id}
            className="particle"
            style={{
              left: particle.left,
              animationDelay: particle.animationDelay,
            }}
          />
        ))}
      </div>

      {/* Portal Hero Header (hidden on print) */}
      <section className="result-search-wrap relative overflow-hidden bg-gradient-to-br from-[#101a2b] via-[#1b2438] to-[#2d141d] pt-14 pb-32 text-white shadow-lg">
        <div className="bg-blob bg-blob1 !opacity-20"></div>
        <div className="bg-blob bg-blob2 !opacity-15"></div>
        <div className="bg-blob bg-blob3 !opacity-20"></div>

        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#B60F17]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-[#FF6A00]/15 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-200 backdrop-blur">
                <Award className="h-3.5 w-3.5" />
                Student Corner · Examination Cell
              </div>
              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-tight">
                Examination Result Portal
              </h1>
              <p className="mt-2.5 text-sm text-slate-300 sm:text-base">
                Smt. Champi Devi Inter College, Jamon (Aligarh) — Access verified subject-wise
                marks, division, and printable A4 mark sheets.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 backdrop-blur-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Verified Records
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 backdrop-blur-sm">
                <FileText className="h-4 w-4 text-amber-300" />
                PDF Marksheet
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 backdrop-blur-sm">
                <CheckCircle2 className="h-4 w-4 text-sky-300" />
                Instant Lookup
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="result-search-wrap relative z-10 -mt-12">
          <ResultSearch onResult={setResult} />
        </div>

        {result && (
          <div className="result-card-wrap mt-12">
            <ResultCard
              data={result}
              onReset={() => {
                setResult(null);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        )}
      </div>
    </main>
  );
}
