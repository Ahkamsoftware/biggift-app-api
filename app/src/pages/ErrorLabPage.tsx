import React, { useState } from "react";
import { BiggyState } from "@/components/errors/BiggyState";
import { BiggyLoader } from "@/components/errors/BiggyLoader";
import { ERRORS, type ErrorKind } from "@/lib/errors";
import { cn } from "@/lib/utils";

/** Development only: see every error, loading and offline screen at /error-lab. */
export default function ErrorLabPage() {
  const [view, setView] = useState<ErrorKind | "loading" | "section">("offline");
  const views = [...(Object.keys(ERRORS) as ErrorKind[]), "loading", "section"] as const;
  return (
    <div className="pb-10">
      <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-2 p-4">
        {views.map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", view === v ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white text-gray-700")}>
            {v === "loading" || v === "section" ? v : `${ERRORS[v].code} · ${v}`}
          </button>
        ))}
      </div>
      {view === "loading" ? (
        <BiggyLoader key="loading" delay={0} />
      ) : view === "section" ? (
        <BiggyState kind="crash" compact onRetry={() => {}} />
      ) : (
        // no-op retry so the countdown can be watched without reloading the lab
        <BiggyState key={view} kind={view} onRetry={() => {}} />
      )}
    </div>
  );
}
