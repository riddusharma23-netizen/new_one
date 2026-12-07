"use client";

import { useState } from "react";
import ResultSearch from "@/app/student-corner/result/ResultSearch";
import ResultCard from "@/app/student-corner/result/ResultCard";
import type { ResultData } from "./types";

export default function ResultPage() {
  const [result, setResult] = useState<ResultData | null>(null);

  return (
    <main className="result-page min-h-screen bg-[#f4f8fc] py-20">
      <div className="max-w-6xl mx-auto px-5">
        <div className="result-search-wrap">
          <ResultSearch onResult={setResult} />
        </div>

        {result && (
          <div className="result-card-wrap mt-10">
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
