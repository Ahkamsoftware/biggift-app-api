/* eslint-disable @typescript-eslint/no-explicit-any -- hero content is a nested document whose shape follows the field list */
/**
 * The mockup inside the admin's frame: the real hero component with click-to-edit
 * on its text and images. It only talks to the page that embeds it.
 */
import React, { useEffect, useRef, useState } from "react";
import { BannerHero } from "@/components/HomeHero/BannerHero";
import { HeroEditContext } from "@/components/HomeHero/edit";
import { SLIDE_FIELDS, versionById } from "@/components/HomeHero/registry";
import { fieldAt, getIn } from "@/components/admin/hero/paths";
import { heroApi } from "@/api/heroApi";
import { apiErrorMessage } from "@/lib/apiError";

export interface PreviewState {
  kind: "version" | "slides";
  version?: string;
  content?: any;
  slides?: any[];
  focus: string | null;
  editable: boolean;
}

interface Popover {
  path: string;
  top: number;
  left: number;
}

const STYLE = `
  [data-hero-editing] * { pointer-events: auto !important; }
  [data-hero-text], [data-hero-image] { outline: 2px dashed #2563eb; outline-offset: 2px; box-shadow: 0 0 0 4px rgb(255 255 255 / 0.65); }
  [data-hero-text] { cursor: text; }
  [data-hero-image] { cursor: pointer; }
`;

const send = (message: object) => window.parent.postMessage({ source: "hero-preview", ...message }, window.location.origin);

export default function HeroPreviewPage() {
  const [state, setState] = useState<PreviewState | null>(null);
  const [popover, setPopover] = useState<Popover | null>(null);
  const [status, setStatus] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const imagePath = useRef("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.source !== "hero-admin") return;
      setState(event.data.state);
    };
    window.addEventListener("message", receive);
    send({ type: "ready" });
    return () => window.removeEventListener("message", receive);
  }, []);

  // a different design or slide: close the little editor
  useEffect(() => setPopover(null), [state?.kind, state?.version]);

  // clicks are taken before the hero sees them
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (box.current?.contains(target) || target === fileInput.current) return;
      const keyboard = !event.clientX && !event.clientY;
      // overlays can sit on top of what was clicked, so look through the stack
      const stack = keyboard ? [target] : (document.elementsFromPoint(event.clientX, event.clientY) as HTMLElement[]);
      const find = (attr: string) => stack.find((el) => el.hasAttribute(attr));
      const textEl = state?.editable ? find("data-hero-text") : undefined;
      const imageEl = state?.editable && !textEl ? find("data-hero-image") : undefined;
      // links must never leave the mockup
      if (textEl || imageEl || target.closest("a")) event.preventDefault();
      if (textEl) {
        event.stopPropagation();
        const rect = textEl.getBoundingClientRect();
        setPopover({
          path: textEl.getAttribute("data-hero-text")!,
          top: Math.min(rect.bottom + 8, window.innerHeight - 150),
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 328)),
        });
      } else if (imageEl) {
        event.stopPropagation();
        imagePath.current = imageEl.getAttribute("data-hero-image")!;
        fileInput.current?.click();
      } else {
        setPopover(null);
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [state?.editable]);

  if (!state) return <p className="p-6 text-sm text-gray-500">Loading the mockup…</p>;

  const meta = state.kind === "version" ? versionById(state.version ?? "") : undefined;
  const source = state.kind === "version" ? state.content : { slides: state.slides };
  const pathField = (path: string) => {
    if (meta) return fieldAt(meta.fields, path);
    const [, index, ...rest] = path.split(".");
    return fieldAt(SLIDE_FIELDS[state.slides?.[Number(index)]?.layout as "composed" | "artwork"] ?? [], rest.join("."));
  };
  const field = popover ? pathField(popover.path) : undefined;
  const value = popover ? String(getIn(source, popover.path) ?? "") : "";

  const upload = async (file?: File) => {
    if (!file) return;
    setStatus("Uploading…");
    try {
      const { url } = await heroApi.uploadImage(file);
      send({ type: "change", path: imagePath.current, value: url });
      setStatus("");
    } catch (error) {
      setStatus(apiErrorMessage(error, "The image could not be uploaded"));
    }
  };

  return (
    <HeroEditContext.Provider value={{ editing: true, focus: state.focus }}>
      <style>{STYLE}</style>
      <div data-hero-editing={state.editable ? "" : undefined}>
        {meta ? <meta.Component key={meta.id} content={state.content} /> : <BannerHero slides={state.slides ?? []} />}
      </div>

      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Replace picture" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
      {status && <p role="status" className="fixed left-1/2 top-3 z-[100] -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm text-white">{status}</p>}
      {popover && field && (field.type === "text" || field.type === "link") && (
        <div ref={box} className="fixed z-[100] w-80 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-2xl" style={{ top: popover.top, left: popover.left }}>
          <label className="block text-xs font-semibold text-gray-600" htmlFor="hero-popover">{field.label}</label>
          <textarea
            id="hero-popover"
            key={popover.path}
            autoFocus
            rows={2}
            value={value}
            maxLength={field.type === "text" ? field.max : 500}
            onChange={(e) => send({ type: "change", path: popover.path, value: e.target.value.replace(/\n/g, " ") })}
            onKeyDown={(e) => { if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); setPopover(null); } }}
            className="mt-1 w-full resize-none rounded-lg border border-gray-200 bg-white p-2 text-sm text-gray-900 outline-none focus:border-brand-600"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
            <span>{field.type === "text" ? `${value.length}/${field.max}` : ""}</span>
            <button type="button" onClick={() => setPopover(null)} className="rounded-md bg-brand-600 px-3 py-1 font-semibold text-white">Done</button>
          </div>
        </div>
      )}
    </HeroEditContext.Provider>
  );
}
