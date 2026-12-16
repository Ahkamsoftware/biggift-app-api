// components/admin/OptionMultiSelect.tsx
// Multi-select for a master product option (Colour, Size), styled like the
// Category select. Opens upward, searches, and can add a new master value.
import React from "react";
import { Check, ChevronDown, Loader2, Plus, Search, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface OptionItem {
  value: string;
  label: string;
}

interface OptionMultiSelectProps {
  label: string;
  /** Singular noun used in placeholders and the create action, e.g. "colour". */
  noun: string;
  items: OptionItem[];
  selected: string[];
  onToggle: (value: string) => void;
  /** Adds a master value and resolves with its id, which then gets selected. */
  onCreate?: (name: string) => Promise<string | void>;
  disabled?: boolean;
}

export function OptionMultiSelect({ label, noun, items, selected, onToggle, onCreate, disabled }: OptionMultiSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [newName, setNewName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");
  const id = React.useId();

  const q = query.trim().toLowerCase();
  const filtered = items.filter((i) => i.label.toLowerCase().includes(q));
  const labelOf = (v: string) => items.find((i) => i.value === v)?.label ?? v;

  const startCreate = () => {
    setNewName(query.trim());
    setError("");
    setCreating(true);
  };

  const submitCreate = async () => {
    const name = newName.trim();
    if (!name || !onCreate) return;
    if (items.some((i) => i.label.trim().toLowerCase() === name.toLowerCase())) {
      setError(`“${name}” already exists.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const newId = await onCreate(name);
      if (newId && !selected.includes(newId)) onToggle(newId);
      setCreating(false);
      setNewName("");
      setQuery("");
    } catch {
      setError(`Could not add this ${noun}. Please try again.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm text-gray-700">
        {label}
      </label>
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setCreating(false);
            setQuery("");
            setError("");
          }
        }}
      >
        <PopoverTrigger asChild disabled={disabled}>
          <button
            id={id}
            type="button"
            aria-haspopup="listbox"
            className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-surface px-3 py-2 text-sm transition-[border-color,box-shadow] focus:outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={cn("truncate", selected.length === 0 && "text-muted-foreground")}>
              {selected.length === 0
                ? `Select ${noun}s`
                : selected.length <= 2
                  ? selected.map(labelOf).join(", ")
                  : `${selected.length} ${noun}s selected`}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          avoidCollisions={false}
          className="w-[var(--radix-popover-trigger-width)] min-w-[240px] overflow-hidden p-0"
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <div className="border-b p-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={`Search ${noun}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-9 pl-9"
              />
            </div>
          </div>

          {onCreate &&
            (creating ? (
              <div className="space-y-2 border-b p-2">
                <div className="flex gap-2">
                  <Input
                    autoFocus
                    placeholder={`New ${noun} name`}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void submitCreate();
                      }
                      if (e.key === "Escape") {
                        e.stopPropagation();
                        setCreating(false);
                      }
                    }}
                    className="h-9"
                  />
                  <Button type="button" size="sm" className="h-9 bg-brand-600 text-white hover:bg-brand-700" disabled={!newName.trim() || saving} onClick={() => void submitCreate()}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" className="h-9 px-2" aria-label="Cancel" onClick={() => setCreating(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {error && <p className="text-xs text-destructive">{error}</p>}
              </div>
            ) : (
              <button
                type="button"
                onClick={startCreate}
                className="flex w-full items-center gap-3 bg-brand-600 px-4 py-2.5 text-sm text-white transition-colors hover:bg-brand-700"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                  <Plus className="h-3.5 w-3.5" />
                </span>
                <span className="font-medium">Create new {noun}</span>
              </button>
            ))}

          <div role="listbox" aria-multiselectable className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                {items.length === 0 ? `No ${noun}s yet. Create the first one above.` : `No ${noun}s match “${query}”.`}
              </p>
            ) : (
              filtered.map((item) => {
                const on = selected.includes(item.value);
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => onToggle(item.value)}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-accent focus:bg-accent focus:outline-none"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary",
                        on && "bg-primary text-primary-foreground",
                      )}
                    >
                      {on && <Check className="h-3 w-3" />}
                    </span>
                    {item.label}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
