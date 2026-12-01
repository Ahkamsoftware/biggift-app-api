import React from "react";
import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";

export const CoordinateFields: React.FC = () => {
  const { register, formState: { errors } } = useFormContext();

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700">Area Name*</label>
        <Input
          {...register("name", { required: "Area name is required" })}
          placeholder="e.g. Front Chest Print"
          className="bg-white border-slate-200"
        />
        {errors.name && (
          <span className="text-[10px] text-red-500 font-medium">{errors.name.message as string}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 font-mono">X Coordinate (px)</label>
          <Input
            type="number"
            {...register("x_coordinate", { valueAsNumber: true, min: 0 })}
            className="bg-white border-slate-200"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 font-mono">Y Coordinate (px)</label>
          <Input
            type="number"
            {...register("y_coordinate", { valueAsNumber: true, min: 0 })}
            className="bg-white border-slate-200"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 font-mono">Width (px)</label>
          <Input
            type="number"
            {...register("width", { valueAsNumber: true, min: 1 })}
            className="bg-white border-slate-200"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 font-mono">Height (px)</label>
          <Input
            type="number"
            {...register("height", { valueAsNumber: true, min: 1 })}
            className="bg-white border-slate-200"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-700 font-mono">Customization Price (Rs.)*</label>
        <Input
          type="number"
          step="0.01"
          {...register("customization_price", { valueAsNumber: true, min: 0 })}
          className="bg-white border-slate-200"
        />
      </div>
    </div>
  );
};
