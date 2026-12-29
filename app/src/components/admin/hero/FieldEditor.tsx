/* eslint-disable @typescript-eslint/no-explicit-any -- hero content is a nested document whose shape follows the field list */
/** Every field of a design or slide as a form, including what the mockup can't show at once. */
import React, { useState } from "react";
import { ArrowDown, ArrowUp, ImageUp, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { heroApi } from "@/api/heroApi";
import { apiErrorMessage } from "@/lib/apiError";
import { useToast } from "@/hooks/use-toast";
import type { Field } from "@/components/HomeHero/registry";
import { linkOk } from "./paths";

interface Props {
  fields: Field[];
  value: any;
  /** path of `value` inside the content, "" at the top */
  path: string;
  onChange: (path: string, value: unknown) => void;
  onFocus: (path: string) => void;
}

export const move = <T,>(items: T[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** Up, down and remove for one row of a list. */
export function RowActions({ name, index, count, min, onMove, onRemove }: { name: string; index: number; count: number; min: number; onMove: (to: number) => void; onRemove: () => void }) {
  return (
    <span className="flex gap-1">
      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp className="h-4 w-4" /></Button>
      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(index + 1)}><ArrowDown className="h-4 w-4" /></Button>
      <Button type="button" size="icon" variant="ghost" className="h-7 w-7" aria-label={`Remove ${name}`} disabled={count <= min} onClick={onRemove}><Trash2 className="h-4 w-4" /></Button>
    </span>
  );
}

function ImageField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange((await heroApi.uploadImage(file)).url);
    } catch (error) {
      toast({ title: "Image not uploaded", description: apiErrorMessage(error, "Please try another file"), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImageUp className="h-5 w-5 text-muted-foreground" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}. JPG, PNG or WebP up to 5 MB.</p>
        <div className="mt-1 flex items-center gap-3 text-sm">
          <label className="cursor-pointer font-medium text-brand-600 focus-within:underline">
            {busy ? <Loader2 className="inline h-4 w-4 animate-spin" aria-label="Uploading" /> : value ? "Replace" : "Upload"}
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={`${value ? "Replace" : "Upload"} ${label}`} className="sr-only" disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          {value && <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => onChange("")}>Remove</button>}
        </div>
      </div>
    </div>
  );
}

export function FieldEditor({ fields, value, path, onChange, onFocus }: Props) {
  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const at = path ? `${path}.${field.key}` : field.key;
        const current = value?.[field.key];
        const id = `hero-${at}`;

        if (field.type === "image") {
          return (
            <div key={field.key} onFocus={() => onFocus(at)} onPointerDown={() => onFocus(at)}>
              <ImageField label={field.label} hint={field.hint} value={current ?? ""} onChange={(url) => onChange(at, url)} />
            </div>
          );
        }

        if (field.type === "list" || field.type === "strings") {
          const items: any[] = current ?? [];
          const name = field.type === "list" ? field.itemName : "Answer";
          const blank = () => (field.type === "strings" ? "New answer" : items.length ? structuredClone(items[items.length - 1]) : { image: "" });
          return (
            <fieldset key={field.key} className="rounded-lg border p-3">
              <legend className="px-1 text-sm font-semibold">{field.label}</legend>
              <div className="space-y-3">
                {items.map((item, i) => (
                  <div key={i} className="rounded-lg bg-muted/40 p-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase text-muted-foreground">{name} {i + 1}</p>
                      <RowActions name={`${name} ${i + 1}`} index={i} count={items.length} min={field.minItems} onMove={(to) => onChange(at, move(items, i, to))} onRemove={() => onChange(at, items.filter((_, n) => n !== i))} />
                    </div>
                    {field.type === "strings" ? (
                      <Input aria-label={`${field.label} ${i + 1}`} value={item} maxLength={field.max} onFocus={() => onFocus(`${at}.${i}`)} onChange={(e) => onChange(`${at}.${i}`, e.target.value)} />
                    ) : (
                      <FieldEditor fields={field.fields} value={item} path={`${at}.${i}`} onChange={onChange} onFocus={onFocus} />
                    )}
                  </div>
                ))}
              </div>
              {items.length < field.maxItems && (
                <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => onChange(at, [...items, blank()])}>
                  <Plus className="mr-1 h-4 w-4" /> Add {name.toLowerCase()}
                </Button>
              )}
            </fieldset>
          );
        }

        if (field.type === "color") {
          return (
            <label key={field.key} className="flex items-center justify-between gap-3 text-sm font-medium">
              {field.label}
              <input type="color" value={current ?? "#000000"} onFocus={() => onFocus(at)} onChange={(e) => onChange(at, e.target.value)} className="h-9 w-16 cursor-pointer rounded border bg-background" />
            </label>
          );
        }

        const invalid = field.type === "link" && !linkOk(current ?? "");
        const max = field.type === "text" ? field.max : 500;
        const Control = field.type === "text" && field.long ? Textarea : Input;
        return (
          <div key={field.key}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <label htmlFor={id} className="text-sm font-medium">{field.label}</label>
              {field.type === "text" && <span className="text-xs text-muted-foreground">{(current ?? "").length}/{max}</span>}
            </div>
            <Control id={id} value={current ?? ""} maxLength={max} aria-invalid={invalid} placeholder={field.type === "link" ? "/catalogue or https://…" : undefined} onFocus={() => onFocus(at)} onChange={(e) => onChange(at, e.target.value)} />
            {invalid && <p className="mt-1 text-xs text-brand-600">Start with / for a page on this site, or with https://</p>}
          </div>
        );
      })}
    </div>
  );
}
