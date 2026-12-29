import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";
import { BiggyState } from "./BiggyState";

/**
 * Tells the visitor the moment the network drops. It covers the page without
 * unmounting it, so anything typed into a form is still there afterwards.
 */
export function OfflineGate() {
  const [online, setOnline] = useState(() => navigator.onLine);
  const [dismissed, setDismissed] = useState(false);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const up = () => {
      setOnline(true);
      setRestored(true);
      timer = setTimeout(() => setRestored(false), 4000);
    };
    const down = () => {
      setOnline(false);
      setDismissed(false);
      setRestored(false);
    };
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  if (!online && !dismissed) {
    return (
      <div className="fixed inset-0 z-[100] overflow-y-auto bg-gray-50">
        <BiggyState kind="offline" onRetry={() => setOnline(navigator.onLine)} className="min-h-full" />
        <button type="button" onClick={() => setDismissed(true)} className="mx-auto mb-8 block text-sm font-semibold text-gray-600 underline">
          Keep reading what's already here
        </button>
      </div>
    );
  }

  if (online && !restored) return null;
  return (
    <div role="status" className="biggy-line fixed bottom-24 left-1/2 z-[100] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#161618] px-5 py-3 text-sm font-semibold text-white shadow-2xl">
      {online ? <Wifi className="h-4 w-4 text-green-400" aria-hidden="true" /> : <WifiOff className="h-4 w-4 text-brand-400" aria-hidden="true" />}
      {online ? "You're back online" : "You're offline · BG-NET-01"}
    </div>
  );
}
