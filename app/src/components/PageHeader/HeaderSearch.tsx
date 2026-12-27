import React from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PageHeaderProps } from "./types";

type Props = Pick<PageHeaderProps, "searchPlaceholder" | "searchValue" | "onSearchChange" | "onSearchSubmit"> & {
  className?: string;
};

export function HeaderSearch({ searchPlaceholder, searchValue, onSearchChange, onSearchSubmit, className }: Props) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearchSubmit();
      }}
      className={cn(
        "group flex items-center gap-2 rounded-full border border-gray-200 bg-white p-1.5 pl-5 shadow-lg shadow-black/5 transition-shadow focus-within:border-brand-600 focus-within:ring-4 focus-within:ring-brand-600/15",
        className,
      )}
    >
      <Search className="h-5 w-5 shrink-0 text-gray-400 transition-colors group-focus-within:text-brand-600" aria-hidden="true" />
      <input
        type="text"
        value={searchValue}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
        className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-500 sm:text-base"
      />
      {searchValue && (
        <button type="button" onClick={() => onSearchChange("")} aria-label="Clear search" className="rounded-full p-1 text-gray-400 hover:text-gray-700">
          <X className="h-4 w-4" />
        </button>
      )}
      <button
        type="submit"
        className="group/btn flex h-10 shrink-0 items-center gap-2 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 sm:px-5"
      >
        <span className="hidden sm:inline">Search</span>
        <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" aria-hidden="true" />
      </button>
    </form>
  );
}
