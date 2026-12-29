import React, { useEffect, useState } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { heroApi } from "@/api/heroApi";
import { SLIDE_FIELDS } from "@/components/HomeHero/registry";
import type { HeroDocument, Season, Slide } from "@/components/HomeHero/types";
import { confirmAction } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { FieldEditor, move, RowActions } from "./FieldEditor";
import { HeroMockup } from "./HeroMockup";
import { setIn } from "./paths";

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const newSlide = (layout: Slide["layout"]): Slide => ({
  id: `slide-${uid()}`, layout, tag: "New banner", title: "Your headline here", text: "", ctaLabel: "Explore", link: "/themes",
  from: "#B51E17", via: "#DA251C", accent: "#FFFFFF", photos: [{ image: "/lovable-uploads/corp.png" }], desktopImage: "", mobileImage: "", alt: "",
});

export function SeasonsTab({ doc, editable, onChange }: { doc: HeroDocument; editable: boolean; onChange: (update: (doc: HeroDocument) => HeroDocument) => void }) {
  const seasons = doc.seasonal.seasons;
  const [key, setKey] = useState(seasons[0]?.key ?? "");
  const [slideAt, setSlideAt] = useState(0);
  const [name, setName] = useState("");
  const [on, setOn] = useState("");
  const [dated, setDated] = useState<{ slides: Slide[]; warnings: string[] } | null>(null);

  const index = Math.max(0, seasons.findIndex((s) => s.key === key));
  const season: Season | undefined = seasons[index];
  const slide = season?.slides[Math.min(slideAt, season.slides.length - 1)];
  const at = season ? Math.max(0, Math.min(slideAt, season.slides.length - 1)) : 0;

  const setSeasons = (update: (seasons: Season[]) => Season[]) => onChange((d) => ({ ...d, seasonal: { ...d.seasonal, seasons: update(d.seasonal.seasons) } }));
  const patch = (values: Partial<Season>) => setSeasons((all) => all.map((s, i) => (i === index ? { ...s, ...values } : s)));
  const setSlide = (path: string, value: unknown) => onChange((d) => setIn(d, `seasonal.seasons.${index}.slides.${path}`, value));

  // what the draft would show on the chosen day, worked out by the server
  useEffect(() => {
    if (!on) return setDated(null);
    let alive = true;
    const timer = setTimeout(() => {
      heroApi.preview(doc, on).then((result) => alive && setDated(result)).catch(() => alive && setDated(null));
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [on, doc]);

  const addSeason = () => {
    const label = name.trim();
    if (!label) return;
    const slug = `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "season"}-${uid().slice(-4)}`;
    setSeasons((all) => [...all, { key: slug, name: label, enabled: true, allYear: false, start: null, end: null, slides: [newSlide("composed")] }]);
    setKey(slug);
    setSlideAt(0);
    setName("");
  };

  const removeSeason = async () => {
    if (!season || !(await confirmAction({ title: `Remove ${season.name}?`, description: "The season and its banners are removed from the draft.", confirmLabel: "Remove", destructive: true }))) return;
    setSeasons((all) => all.filter((s) => s.key !== season.key));
    setKey(seasons.find((s) => s.key !== season.key)?.key ?? "");
  };

  const status = (s: Season) => (!s.enabled ? "Off" : s.allYear ? "All year" : s.start && s.end ? `${s.start} to ${s.end}` : "No dates yet");

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-end gap-6 p-4">
        <label className="text-sm font-medium">
          Seconds per banner: {doc.seasonal.slideSeconds}
          <input type="range" min={2} max={10} value={doc.seasonal.slideSeconds} disabled={!editable} onChange={(e) => onChange((d) => ({ ...d, seasonal: { ...d.seasonal, slideSeconds: Number(e.target.value) } }))} className="block w-56 accent-[#DA251C]" />
        </label>
        <label className="text-sm font-medium">
          Preview a date
          <Input type="date" value={on} onChange={(e) => setOn(e.target.value)} className="mt-1 w-44" />
        </label>
        {on && <Button type="button" variant="ghost" size="sm" onClick={() => setOn("")}>Back to editing</Button>}
        <p className="max-w-md text-sm text-muted-foreground">While a dated season is running, only its banners show. Otherwise the all-year sets show. A season higher in the list wins if two overlap.</p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[17rem_1fr]">
        <Card className="h-fit p-3">
          <ul className="space-y-1">
            {seasons.map((s, i) => (
              <li key={s.key} className={cn("flex items-center gap-1 rounded-lg", s.key === season?.key && "bg-brand-50")}>
                <button type="button" aria-current={s.key === season?.key} onClick={() => { setKey(s.key); setSlideAt(0); setOn(""); }} className="min-w-0 flex-1 px-2 py-2 text-left">
                  <span className={cn("block truncate text-sm font-semibold", s.key === season?.key && "text-gray-900")}>{s.name}</span>
                  <span className={cn("block truncate text-xs", s.key === season?.key ? "text-gray-600" : "text-muted-foreground")}>{status(s)}</span>
                </button>
                {editable && s.key === season?.key && (
                  <span className="text-gray-900"><RowActions name={s.name} index={i} count={seasons.length} min={1} onMove={(to) => setSeasons((all) => move(all, i, to))} onRemove={removeSeason} /></span>
                )}
              </li>
            ))}
          </ul>
          {editable && seasons.length < 20 && (
            <div className="mt-3 flex gap-2">
              <Input value={name} maxLength={40} placeholder="New season name" aria-label="New season name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addSeason()} />
              <Button type="button" size="icon" variant="outline" aria-label="Add season" disabled={!name.trim()} onClick={addSeason}><Plus className="h-4 w-4" /></Button>
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-4">
          {on ? (
            <>
              <p role="status" className="text-sm font-medium">On {on}: {dated ? `${dated.slides.length} banner(s) — ${dated.slides.map((s) => s.tag || s.alt || "banner").join(", ") || "none, so V1 shows instead"}` : "checking…"}</p>
              {dated && dated.slides.length > 0 && <HeroMockup state={{ kind: "slides", slides: dated.slides, focus: null, editable: false }} onChange={() => undefined} />}
            </>
          ) : season ? (
            <>
              <Card className="flex flex-wrap items-end gap-4 p-4">
                <label className="text-sm font-medium">
                  Season name
                  <Input value={season.name} maxLength={40} disabled={!editable} onChange={(e) => e.target.value && patch({ name: e.target.value })} className="mt-1 w-56" />
                </label>
                <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#DA251C]" checked={season.enabled} disabled={!editable} onChange={(e) => patch({ enabled: e.target.checked })} /> Switched on</label>
                <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#DA251C]" checked={season.allYear} disabled={!editable} onChange={(e) => patch({ allYear: e.target.checked, ...(e.target.checked ? { start: null, end: null } : {}) })} /> All year</label>
                {!season.allYear && (
                  <>
                    <label className="text-sm font-medium">Starts<Input type="date" value={season.start ?? ""} disabled={!editable} onChange={(e) => patch({ start: e.target.value || null, ...(season.end && e.target.value > season.end ? { end: e.target.value } : {}) })} className="mt-1 w-44" /></label>
                    <label className="text-sm font-medium">Ends<Input type="date" value={season.end ?? ""} min={season.start ?? undefined} disabled={!editable} onChange={(e) => patch({ end: e.target.value && season.start && e.target.value < season.start ? season.start : e.target.value || null })} className="mt-1 w-44" /></label>
                  </>
                )}
              </Card>

              <div className="flex flex-wrap items-center gap-2">
                {season.slides.map((s, i) => (
                  <Button key={s.id} type="button" size="sm" variant={i === at ? "default" : "outline"} aria-pressed={i === at} onClick={() => setSlideAt(i)}>Banner {i + 1}</Button>
                ))}
                {editable && season.slides.length < 10 && (
                  <>
                    <Button type="button" size="sm" variant="outline" onClick={() => { patch({ slides: [...season.slides, newSlide("composed")] }); setSlideAt(season.slides.length); }}><Plus className="mr-1 h-4 w-4" /> Text + photos</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => { patch({ slides: [...season.slides, newSlide("artwork")] }); setSlideAt(season.slides.length); }}><Plus className="mr-1 h-4 w-4" /> Designed banner</Button>
                  </>
                )}
              </div>

              {slide ? (
                <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
                  <div className="min-w-0">
                    <HeroMockup state={{ kind: "slides", slides: season.slides, focus: `slides.${at}`, editable }} onChange={(path, value) => setSlide(path.replace(/^slides\./, ""), value)} />
                  </div>
                  <Card className="max-h-[75vh] overflow-y-auto p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold">Banner {at + 1}</h3>
                      {editable && (
                        <RowActions name={`banner ${at + 1}`} index={at} count={season.slides.length} min={0} onMove={(to) => { patch({ slides: move(season.slides, at, to) }); setSlideAt(to); }} onRemove={() => { patch({ slides: season.slides.filter((_, i) => i !== at) }); setSlideAt(Math.max(0, at - 1)); }} />
                      )}
                    </div>
                    <fieldset disabled={!editable} className="space-y-4">
                      <label className="block text-sm font-medium">
                        Style
                        <select value={slide.layout} onChange={(e) => setSlide(`${at}.layout`, e.target.value)} className="mt-1 h-10 w-full rounded-md border bg-background px-3">
                          <option value="composed">Text + product photos</option>
                          <option value="artwork">Full designed banner image</option>
                        </select>
                      </label>
                      <FieldEditor key={slide.id} fields={SLIDE_FIELDS[slide.layout]} value={slide} path="" onChange={(path, value) => setSlide(`${at}.${path}`, value)} onFocus={() => undefined} />
                    </fieldset>
                  </Card>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><AlertTriangle className="h-4 w-4" /> This season has no banners yet.</p>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
