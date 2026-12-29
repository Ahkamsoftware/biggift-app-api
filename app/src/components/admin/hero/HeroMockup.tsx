import React, { useCallback, useEffect, useRef, useState } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PreviewState } from "@/pages/admin/HeroPreviewPage";

const SIZES = { desktop: { width: 1440, height: 800 }, phone: { width: 390, height: 780 } };

/**
 * The preview page in a frame at a real desktop or phone size, scaled to fit.
 * A frame is used so the design lays itself out for that width.
 */
export function HeroMockup({ state, onChange }: { state: PreviewState; onChange: (path: string, value: string) => void }) {
  const [device, setDevice] = useState<keyof typeof SIZES>("desktop");
  const [ready, setReady] = useState(0);
  const [space, setSpace] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "ready") setReady((n) => n + 1);
      if (event.data?.type === "change") change.current(event.data.path, event.data.value);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);

  const post = useCallback(() => frame.current?.contentWindow?.postMessage({ source: "hero-admin", state }, window.location.origin), [state]);
  useEffect(() => {
    if (ready) post();
  }, [ready, post]);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const watch = new ResizeObserver(([entry]) => setSpace(entry.contentRect.width));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const size = SIZES[device];
  const scale = space ? Math.min(1, space / size.width) : 0;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{state.editable ? "Click any text or picture in the mockup to change it." : "Preview only."}</p>
        <div className="flex gap-1" role="group" aria-label="Mockup size">
          {([["desktop", Monitor, "Desktop"], ["phone", Smartphone, "Phone"]] as const).map(([id, Icon, label]) => (
            <Button key={id} type="button" size="sm" variant={device === id ? "default" : "outline"} aria-pressed={device === id} onClick={() => setDevice(id)}>
              <Icon className="mr-1 h-4 w-4" aria-hidden="true" /> {label}
            </Button>
          ))}
        </div>
      </div>
      <div ref={holder} className="w-full overflow-hidden rounded-xl border bg-muted/40">
        <div className="mx-auto overflow-hidden" style={{ width: size.width * scale, height: size.height * scale }}>
          <iframe
            ref={frame}
            title="Hero mockup"
            src="/admin/hero-preview"
            className="origin-top-left border-0 bg-white"
            style={{ width: size.width, height: size.height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  );
}
