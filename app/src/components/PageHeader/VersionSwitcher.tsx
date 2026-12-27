import React from "react";
import { cn } from "@/lib/utils";

/** TEMPORARY: design-review toggle. Delete once a header version is chosen. */
export function VersionSwitcher<T extends string>({ options, value, onChange }: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Header design version"
      className={cn(
        "fixed bottom-5 left-3 z-[60] gap-0.5 whitespace-nowrap rounded-3xl border border-gray-200 bg-white p-1 shadow-2xl shadow-black/20 sm:left-1/2 sm:flex sm:-translate-x-1/2 sm:gap-1 sm:rounded-full",
        // long lists wrap into rows on phones
        options.length > 12 ? "grid grid-cols-7" : options.length > 9 ? "grid grid-cols-6" : "flex",
      )}
    >
      {options.map((option, i) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          aria-label={`Version ${i + 1}: ${option.label}`}
          title={option.label}
          onClick={() => onChange(option.id)}
          className={cn(
            "rounded-full px-1 py-2 text-sm sm:px-2 font-semibold transition-colors sm:px-3",
            value === option.id ? "bg-brand-600 text-white" : "text-gray-600 hover:text-gray-900",
          )}
        >
          V{i + 1}
          {/* only the chosen one is spelled out, so they all fit on one line */}
          {value === option.id && <span className="hidden md:inline"> · {option.label}</span>}
        </button>
      ))}
    </div>
  );
}
