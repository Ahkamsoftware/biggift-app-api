import React from "react";
import { useFormContext } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/**
 * How the storefront live mockup should render artwork in this area:
 * surface shape, print finish, and optional perspective corners.
 */
export const MockupFields: React.FC = () => {
  const { watch, setValue } = useFormContext();
  const surface = watch("surface") || "flat";
  const method = watch("print_method") || "print";
  const curvature = Number(watch("curvature") ?? 0.6);
  const corners = watch("corners");

  const togglePerspective = (on: boolean) => {
    if (!on) {
      setValue("corners", null, { shouldDirty: true });
      return;
    }
    const x = Number(watch("x_coordinate")) || 0;
    const y = Number(watch("y_coordinate")) || 0;
    const w = Number(watch("width")) || 100;
    const h = Number(watch("height")) || 100;
    setValue("corners", [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { shouldDirty: true });
  };

  return (
    <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50/60 p-3">
      <div className="text-xs font-semibold text-gray-700">Live preview realism</div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs text-gray-600">Surface</label>
          <Select value={surface} onValueChange={(v) => setValue("surface", v, { shouldDirty: true })}>
            <SelectTrigger className="h-9 bg-white border-gray-200 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="flat">Flat (box, notebook)</SelectItem>
              <SelectItem value="cylinder">Curved (mug, bottle, cap)</SelectItem>
              <SelectItem value="fabric">Fabric (apparel, bags)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-gray-600">Finish</label>
          <Select value={method} onValueChange={(v) => setValue("print_method", v, { shouldDirty: true })}>
            <SelectTrigger className="h-9 bg-white border-gray-200 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="print">Print</SelectItem>
              <SelectItem value="embroidery">Embroidery</SelectItem>
              <SelectItem value="engrave">Engrave / laser</SelectItem>
              <SelectItem value="emboss">Emboss / deboss</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {surface === "cylinder" && (
        <label className="flex items-center gap-3 text-xs text-gray-600">
          Curvature
          <input
            type="range"
            min={10}
            max={100}
            value={Math.round(curvature * 100)}
            onChange={(e) => setValue("curvature", Number(e.target.value) / 100, { shouldDirty: true })}
            className="flex-1"
            aria-label="Curvature"
          />
          <span className="w-8 text-right font-mono">{Math.round(curvature * 100)}</span>
        </label>
      )}

      <label className="flex items-start gap-2 text-xs text-gray-600">
        <input
          type="checkbox"
          checked={Array.isArray(corners) && corners.length === 4}
          onChange={(e) => togglePerspective(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          Adjust perspective
          <span className="block text-gray-400">Drag the 4 corner dots onto the surface's corners when it is photographed at an angle.</span>
        </span>
      </label>
    </div>
  );
};
