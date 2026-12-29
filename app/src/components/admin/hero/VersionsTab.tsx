import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { VERSIONS, versionById } from "@/components/HomeHero/registry";
import type { HeroDocument, VersionId } from "@/components/HomeHero/types";
import { confirmAction } from "@/lib/notify";
import { FieldEditor } from "./FieldEditor";
import { HeroMockup } from "./HeroMockup";
import { setIn } from "./paths";

export function VersionsTab({ doc, defaults, editable, onChange }: {
  doc: HeroDocument;
  defaults: HeroDocument;
  editable: boolean;
  /** takes an updater so edits arriving from the mockup build on the latest draft */
  onChange: (update: (doc: HeroDocument) => HeroDocument) => void;
}) {
  const [id, setId] = useState<VersionId>(doc.single.version);
  const [focus, setFocus] = useState<string | null>(null);
  const meta = versionById(id)!;
  const content = doc.versions[id];
  const set = (path: string, value: unknown) => onChange((d) => setIn(d, `versions.${id}.${path}`, value));

  const reset = async () => {
    if (!(await confirmAction({ title: `Reset ${meta.label}?`, description: "Its text and pictures go back to the built-in ones. Nothing changes for customers until you publish.", confirmLabel: "Reset" }))) return;
    onChange((d) => setIn(d, `versions.${id}`, defaults.versions[id]));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Version to edit">
        {VERSIONS.map((v) => (
          <Button key={v.id} type="button" size="sm" variant={v.id === id ? "default" : "outline"} aria-pressed={v.id === id} onClick={() => { setId(v.id); setFocus(null); }}>
            V{v.number} · {v.label}
          </Button>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <HeroMockup state={{ kind: "version", version: id, content, focus, editable }} onChange={set} />
        </div>
        <Card className="max-h-[75vh] overflow-y-auto p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-semibold">{meta.label}: all fields</h3>
            {editable && <Button type="button" variant="ghost" size="sm" onClick={reset}><RotateCcw className="mr-1 h-4 w-4" /> Reset</Button>}
          </div>
          <fieldset disabled={!editable} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocus(null)}>
            <FieldEditor key={id} fields={meta.fields} value={content} path="" onChange={set} onFocus={setFocus} />
          </fieldset>
        </Card>
      </div>
    </div>
  );
}
