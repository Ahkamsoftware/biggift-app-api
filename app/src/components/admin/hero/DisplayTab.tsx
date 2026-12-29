/** Which design customers see: one, a rotation, or the seasonal banners. */
import React from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { VERSIONS, versionById } from "@/components/HomeHero/registry";
import type { HeroDocument, VersionId } from "@/components/HomeHero/types";
import { cn } from "@/lib/utils";
import { move, RowActions } from "./FieldEditor";

const thumb = (id: string) => `/images/hero-thumbs/${id}.webp`;

const MODES = [
  { id: "single", title: "Show one version", text: "Every customer sees the design you pick." },
  { id: "rotate", title: "Rotate versions", text: "The design changes by itself, in your order." },
  { id: "seasonal", title: "Seasonal banners", text: "A carousel of banners that follows your season dates." },
] as const;

export function describe(doc: HeroDocument): string {
  const name = (id: string) => versionById(id)?.label ?? id;
  if (doc.mode === "single") return `Every customer sees ${name(doc.single.version)}.`;
  if (doc.mode === "seasonal") return `Customers see the seasonal carousel, moving every ${doc.seasonal.slideSeconds} seconds.`;
  const { order, strategy, every, unit } = doc.rotate;
  const names = order.map(name).join(" → ");
  if (strategy === "per_visit") return `Each visitor sees the next design every time they reload: ${names}.`;
  const period = every === 1 ? (unit === "days" ? "day" : "hour") : `${every} ${unit}`;
  return `Everyone sees the same design, changing every ${period}${unit === "days" ? " at midnight (India time)" : ""}: ${names}.`;
}

export function DisplayTab({ doc, onChange }: { doc: HeroDocument; onChange: (next: HeroDocument) => void }) {
  const { order, strategy, every, unit } = doc.rotate;
  const rotate = (patch: Partial<HeroDocument["rotate"]>) => onChange({ ...doc, rotate: { ...doc.rotate, ...patch } });
  const included = order.map((id) => versionById(id)!).filter(Boolean);
  const excluded = VERSIONS.filter((v) => !order.includes(v.id));
  const radio = "h-4 w-4 accent-[#DA251C]";

  return (
    <div className="space-y-6">
      <p className="rounded-lg border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-medium text-gray-900" role="status">{describe(doc)}</p>

      <fieldset>
        <legend className="mb-2 font-semibold">What should the home page show?</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {MODES.map((mode) => (
            <label key={mode.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-4", doc.mode === mode.id && "border-brand-600 ring-2 ring-brand-600/20")}>
              <input type="radio" name="hero-mode" className={radio} checked={doc.mode === mode.id} onChange={() => onChange({ ...doc, mode: mode.id })} />
              <span>
                <span className="block font-semibold">{mode.title}</span>
                <span className="block text-sm text-muted-foreground">{mode.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {doc.mode === "single" && (
        <fieldset>
          <legend className="mb-2 font-semibold">Version to show</legend>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {VERSIONS.map((v) => (
              <label key={v.id} className={cn("cursor-pointer overflow-hidden rounded-xl border", doc.single.version === v.id && "border-brand-600 ring-2 ring-brand-600/20")}>
                <img src={thumb(v.id)} alt="" className="aspect-video w-full border-b object-cover" />
                <span className="flex gap-2 p-3">
                  <input type="radio" name="hero-version" className={radio} checked={doc.single.version === v.id} onChange={() => onChange({ ...doc, single: { version: v.id } })} />
                  <span>
                    <span className="block text-sm font-semibold">V{v.number} · {v.label}</span>
                    <span className="block text-xs text-muted-foreground">{v.summary}</span>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {doc.mode === "rotate" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-4">
            <h3 className="mb-1 font-semibold">Versions in the rotation</h3>
            <p className="mb-3 text-sm text-muted-foreground">Shown from top to bottom. Keep at least two.</p>
            <ol className="space-y-2">
              {included.map((v, i) => (
                <li key={v.id} className="flex items-center gap-3 rounded-lg border p-2">
                  <input type="checkbox" className={radio} checked aria-label={`Include ${v.label}`} onChange={() => rotate({ order: order.filter((id) => id !== v.id) })} />
                  <img src={thumb(v.id)} alt="" className="h-10 w-16 rounded object-cover" />
                  <span className="flex-1 text-sm font-medium">{i + 1}. V{v.number} · {v.label}</span>
                  <RowActions name={v.label} index={i} count={included.length} min={0} onMove={(to) => rotate({ order: move(order, i, to) })} onRemove={() => rotate({ order: order.filter((id) => id !== v.id) })} />
                </li>
              ))}
            </ol>
            {excluded.length > 0 && (
              <ul className="mt-3 space-y-2">
                {excluded.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 rounded-lg border border-dashed p-2 opacity-70">
                    <input type="checkbox" className={radio} checked={false} aria-label={`Include ${v.label}`} onChange={() => rotate({ order: [...order, v.id as VersionId] })} />
                    <span className="text-sm">V{v.number} · {v.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="space-y-3 p-4">
            <h3 className="font-semibold">When should it change?</h3>
            <label className="flex gap-3 text-sm">
              <input type="radio" name="hero-strategy" className={radio} checked={strategy === "per_visit"} onChange={() => rotate({ strategy: "per_visit" })} />
              <span><b>On every reload</b><br /><span className="text-muted-foreground">Each visitor moves through the list on their own.</span></span>
            </label>
            <label className="flex gap-3 text-sm">
              <input type="radio" name="hero-strategy" className={radio} checked={strategy === "interval"} onChange={() => rotate({ strategy: "interval" })} />
              <span><b>After a set time</b><br /><span className="text-muted-foreground">Everyone sees the same design; counted from when you publish.</span></span>
            </label>
            {strategy === "interval" && (
              <div className="flex items-center gap-2 pl-7 text-sm">
                <span>Every</span>
                <Input type="number" min={1} max={90} value={every} aria-label="How often" className="w-20" onChange={(e) => rotate({ every: Math.min(90, Math.max(1, Math.floor(Number(e.target.value)) || 1)) })} />
                <select value={unit} aria-label="Unit of time" onChange={(e) => rotate({ unit: e.target.value as "hours" | "days" })} className="h-10 rounded-md border bg-background px-3">
                  <option value="hours">hours</option>
                  <option value="days">days</option>
                </select>
              </div>
            )}
          </Card>
        </div>
      )}

      {doc.mode === "seasonal" && <p className="text-sm text-muted-foreground">Set the dates and banners in the Seasonal banners tab.</p>}
    </div>
  );
}
