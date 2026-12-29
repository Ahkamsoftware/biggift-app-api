import React, { useEffect, useState } from "react";
import BiggyMascot from "@/components/Floating/BiggyMascot";
import { cn } from "@/lib/utils";

/** After how long, in seconds, BIGGY says something new. */
const STAGES = [
  { after: 0, text: "Unwrapping your page" },
  { after: 5, text: "Taking a little longer than usual" },
  { after: 15, text: "Still trying. The connection or our server is slow" },
];

/** Waiting screen. Stays blank for a moment so quick loads don't flash it. */
export function BiggyLoader({ label, delay = 350, className }: { label?: string; delay?: number; className?: string }) {
  const [shown, setShown] = useState(delay === 0);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setShown(true), delay),
      ...STAGES.slice(1).map((s, i) => setTimeout(() => setStage(i + 1), s.after * 1000)),
    ];
    return () => timers.forEach(clearTimeout);
  }, [delay]);

  const text = stage === 0 && label ? label : STAGES[stage].text;

  return (
    <div role="status" aria-busy="true" className={cn("flex min-h-[60vh] w-full flex-col items-center justify-center px-4 text-center", className)}>
      {shown && (
        <>
          <div className="biggy-jump">
            <BiggyMascot mood={stage === 2 ? "sad" : stage === 1 ? "thinking" : "happy"} size={96} />
          </div>
          <span aria-hidden="true" className="biggy-shadow mt-1 h-2 w-16 rounded-full bg-black/10" />
          <p key={text} className="biggy-line mt-5 font-semibold text-gray-800">
            {text}
            <span aria-hidden="true" className="biggy-dots"><i>.</i><i>.</i><i>.</i></span>
          </p>
          {stage === 2 && (
            <div className="biggy-line mt-4">
              <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                Reload page
              </button>
              <p className="mt-2 text-xs text-gray-500">Code BG-NET-02</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
