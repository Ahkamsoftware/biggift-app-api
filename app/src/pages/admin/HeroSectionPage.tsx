/** Admin → Hero Section: what the home hero shows, and its text and pictures. */
import React, { useCallback, useEffect, useState } from "react";
import { History, Loader2 } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import { DisplayTab, describe } from "@/components/admin/hero/DisplayTab";
import { SeasonsTab } from "@/components/admin/hero/SeasonsTab";
import { VersionsTab } from "@/components/admin/hero/VersionsTab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { heroApi, type AdminHero, type HeroAccess, type HeroRevision } from "@/api/heroApi";
import type { HeroDocument } from "@/components/HomeHero/types";
import { apiErrorMessage } from "@/lib/apiError";
import { confirmAction } from "@/lib/notify";
import { useToast } from "@/hooks/use-toast";

const TABS = [
  { id: "display", label: "Display" },
  { id: "versions", label: "Versions" },
  { id: "seasons", label: "Seasonal banners" },
] as const;

export default function HeroSectionPage() {
  const [access, setAccess] = useState<HeroAccess | null>(null);
  const [server, setServer] = useState<AdminHero | null>(null);
  const [doc, setDoc] = useState<HeroDocument | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("display");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<HeroRevision[] | null>(null);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const accept = (next: AdminHero) => {
    setServer(next);
    setDoc(next.draft);
  };

  const load = useCallback(async () => {
    setError("");
    try {
      const mine = await heroApi.access();
      setAccess(mine);
      if (mine.read) accept(await heroApi.get());
    } catch (e) {
      setError(apiErrorMessage(e, "The hero section could not be loaded"));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const dirty = !!doc && !!server && JSON.stringify(doc) !== JSON.stringify(server.draft);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = useCallback((change: (d: HeroDocument) => HeroDocument) => setDoc((d) => (d ? change(d) : d)), []);

  /** Runs a change on the server and reports what went wrong in words. */
  const run = async (title: string, action: () => Promise<AdminHero>) => {
    setBusy(true);
    try {
      accept(await action());
      toast({ title });
    } catch (e) {
      const conflict = (e as { response?: { status?: number } })?.response?.status === 409;
      toast({ title: conflict ? "Changed by someone else" : "That did not work", description: apiErrorMessage(e, "Please try again"), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  if (!access || (access.read && !doc)) {
    return (
      <AdminLayout>
        {error ? (
          <Card className="p-6">
            <p role="alert">{error}</p>
            <Button className="mt-3" onClick={() => void load()}>Try again</Button>
          </Card>
        ) : (
          <Loader2 className="mx-auto mt-10 h-8 w-8 animate-spin text-brand-600" aria-label="Loading" />
        )}
      </AdminLayout>
    );
  }
  if (!access.read || !server || !doc) {
    return (
      <AdminLayout>
        <Card className="p-6">You don't have access to the hero section. Ask a super admin to add it to your role.</Card>
      </AdminLayout>
    );
  }

  const state = dirty ? "Unsaved changes" : server.has_unpublished_changes ? "Saved draft, not published" : "Live";

  const publish = async () => {
    if (!(await confirmAction({ title: "Publish to customers?", description: describe(doc), confirmLabel: "Publish" }))) return;
    await run("Published. Customers see it on their next visit.", async () => {
      // the draft on screen is what goes live
      const latest = dirty ? await heroApi.saveDraft(doc, server.revision) : server;
      accept(latest);
      return heroApi.publish(latest.revision);
    });
  };

  const discard = async () => {
    if (!(await confirmAction({ title: "Discard draft changes?", description: "The draft goes back to what customers see now.", confirmLabel: "Discard", destructive: true }))) return;
    await run("Draft reset to the live version", () => heroApi.discard(server.revision));
  };

  const openHistory = async () => {
    try {
      setHistory(await heroApi.revisions());
    } catch (e) {
      toast({ title: "History could not be loaded", description: apiErrorMessage(e, "Please try again"), variant: "destructive" });
    }
  };

  const restore = async (id: number) => {
    setHistory(null);
    await run("Restored into the draft. Publish to make it live.", () => heroApi.restore(id, server.revision));
  };

  return (
    <AdminLayout>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Hero Section</h1>
            <p className="text-sm text-muted-foreground">The top of the home page, as customers see it.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={state === "Live" ? "secondary" : "default"} data-testid="hero-state">{state}</Badge>
            <Button variant="ghost" size="sm" onClick={openHistory}><History className="mr-1 h-4 w-4" /> History</Button>
            {access.update && (
              <>
                <Button variant="outline" size="sm" disabled={busy || (!dirty && !server.has_unpublished_changes)} onClick={discard}>Discard</Button>
                <Button variant="outline" size="sm" disabled={busy || !dirty} onClick={() => run("Draft saved", () => heroApi.saveDraft(doc, server.revision))}>Save draft</Button>
              </>
            )}
            {access.publish && (
              <Button size="sm" disabled={busy || (!dirty && !server.has_unpublished_changes)} onClick={publish}>
                {busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />} Publish
              </Button>
            )}
          </div>
        </div>

        {!dirty && (server.problems.length > 0 || server.warnings.length > 0) && (
          <Card className="space-y-1 p-4 text-sm">
            {server.problems.map((p) => <p key={p} className="text-brand-600">Fix before publishing: {p}</p>)}
            {server.warnings.map((w) => <p key={w} className="text-muted-foreground">{w}</p>)}
          </Card>
        )}

        <div role="tablist" aria-label="Hero section settings" className="flex gap-1 border-b">
          {TABS.map((t) => (
            <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === t.id ? "border-brand-600 text-brand-600" : "border-transparent text-muted-foreground"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === "display" && (
          <fieldset disabled={!access.update}>
            <DisplayTab doc={doc} onChange={setDoc} />
          </fieldset>
        )}
        {tab === "versions" && <VersionsTab doc={doc} defaults={server.defaults} editable={access.update} onChange={update} />}
        {tab === "seasons" && <SeasonsTab doc={doc} editable={access.update} onChange={update} />}
      </div>

      <Dialog open={!!history} onOpenChange={(open) => !open && setHistory(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Published history</DialogTitle>
            <DialogDescription>Restoring puts an earlier version into your draft. Customers see it only after you publish.</DialogDescription>
          </DialogHeader>
          {history?.length ? (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {history.map((item, i) => (
                <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                  <span>
                    <span className="block font-medium">{new Date(item.published_at).toLocaleString()} {i === 0 && "(live)"}</span>
                    <span className="text-muted-foreground">{item.published_by ?? "Unknown"} · {item.mode}</span>
                  </span>
                  {access.update && <Button size="sm" variant="outline" onClick={() => restore(item.id)}>Restore</Button>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nothing has been published yet.</p>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
