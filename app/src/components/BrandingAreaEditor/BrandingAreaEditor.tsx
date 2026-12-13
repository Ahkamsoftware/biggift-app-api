import React, { useMemo, useState } from "react";
import { useForm, FormProvider, useFormContext } from "react-hook-form";
import { ImageCanvas } from "./ImageCanvas";
import { CoordinateFields } from "./CoordinateFields";
import { MockupFields } from "./MockupFields";
import { MockupCanvas } from "@/components/customization/mockup/MockupCanvas";
import { rectToQuad, Quad } from "@/components/customization/mockup/homography";
import { BrandingArea } from "./types";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface BrandingAreaEditorProps {
  images: Array<{ id: number; image_url: string; thumbnail_url?: string }>;
  savedAreas: BrandingArea[];
  onChange: (areas: BrandingArea[]) => void;
}

export const BrandingAreaEditor: React.FC<BrandingAreaEditorProps> = ({ images, savedAreas, onChange }) => {
  const [selectedImageId, setSelectedImageId] = useState<string>("");
  const [scaleHook, setScaleHook] = useState<any>(null);
  const { toast } = useToast();

  const methods = useForm<BrandingArea>({
    defaultValues: {
      name: "",
      reference_image_id: 0,
      x_coordinate: 0,
      y_coordinate: 0,
      width: 100,
      height: 100,
      customization_price: 0,
      corners: null,
      surface: "flat",
      curvature: 0.6,
      print_method: "print",
    },
  });

  const selectedImage = images.find((img) => String(img.id) === selectedImageId);

  const handleImageChange = (val: string) => {
    setSelectedImageId(val);
    methods.setValue("reference_image_id", Number(val));
    methods.reset({
      name: "",
      reference_image_id: Number(val),
      x_coordinate: 0,
      y_coordinate: 0,
      width: 100,
      height: 100,
      customization_price: 0,
      corners: null,
      surface: "flat",
      curvature: 0.6,
      print_method: "print",
    });
  };

  const handleCreateDefaultArea = () => {
    if (!scaleHook || !scaleHook.dimensions.naturalWidth) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please wait for reference image to load completely.",
      });
      return;
    }
    // Calculate and round visual coordinates (50, 50, 200, 150) to absolute database pixels
    const dbSize = scaleHook.toDatabase(50, 50, 200, 150);
    methods.setValue("x_coordinate", dbSize.x);
    methods.setValue("y_coordinate", dbSize.y);
    methods.setValue("width", dbSize.width);
    methods.setValue("height", dbSize.height);
    
    toast({
      title: "Area Reset",
      description: "Default branding area box created at center.",
    });
  };

  const handleAddArea = methods.handleSubmit((data) => {
    const nameVal = data.name.trim();
    if (!nameVal) {
      toast({ variant: "destructive", title: "Error", description: "Area name cannot be empty." });
      return;
    }

    const duplicate = savedAreas.some(area => area.name.toLowerCase() === nameVal.toLowerCase());
    if (duplicate) {
      toast({ variant: "destructive", title: "Error", description: "A branding area with this name already exists." });
      return;
    }

    if (data.width <= 0 || data.height <= 0) {
      toast({ variant: "destructive", title: "Error", description: "Dimensions must be positive." });
      return;
    }

    if (data.x_coordinate < 0 || data.y_coordinate < 0) {
      toast({ variant: "destructive", title: "Error", description: "Coordinates cannot be negative." });
      return;
    }

    if (data.customization_price < 0) {
      toast({ variant: "destructive", title: "Error", description: "Price cannot be negative." });
      return;
    }

    const newAreas = [...savedAreas, data];
    onChange(newAreas);
    
    // Clear details for next zone
    methods.setValue("name", "");
    methods.setValue("x_coordinate", 0);
    methods.setValue("y_coordinate", 0);
    methods.setValue("width", 100);
    methods.setValue("height", 100);
    methods.setValue("customization_price", 0);
    methods.setValue("corners", null);

    toast({
      title: "Area Saved",
      description: `Added "${nameVal}" customization zone.`,
    });
  });

  const handleRemoveArea = (idx: number) => {
    const removedName = savedAreas[idx]?.name || "Branding Area";
    onChange(savedAreas.filter((_, i) => i !== idx));
    toast({
      title: "Area Deleted",
      description: `Removed "${removedName}" customization zone.`,
    });
  };

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col md:flex-row gap-6 w-full mt-4">
        {/* Left Form Configuration Panel (35% on Desktop) */}
        <div className="w-full md:w-[35%] space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-700">Select Reference Image*</label>
            <Select value={selectedImageId} onValueChange={handleImageChange}>
              <SelectTrigger className="bg-white border-gray-200">
                <SelectValue placeholder="Choose image" />
              </SelectTrigger>
              <SelectContent>
                {images.map((img) => (
                  <SelectItem key={img.id} value={String(img.id)}>
                    <div className="flex items-center gap-2">
                      {img.thumbnail_url || img.image_url ? (
                        <img
                          src={img.thumbnail_url || img.image_url}
                          alt="preview"
                          className="w-5 h-5 object-cover rounded border"
                        />
                      ) : null}
                      <span>Image #{img.id}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedImage ? (
            <>
              <CoordinateFields />
              <MockupFields />
              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCreateDefaultArea}
                  className="w-1/2 text-xs border-gray-300 hover:bg-gray-50"
                  aria-label="Create default rectangle coordinates"
                >
                  Create Canvas Default
                </Button>
                <Button 
                  type="button" 
                  onClick={handleAddArea} 
                  className="w-1/2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                  aria-label="Save branding area to list"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Save Area to List
                </Button>
              </div>
            </>
          ) : null}

          {/* Configured Branding Areas List */}
          {savedAreas.length > 0 && (
            <div className="border-t border-gray-200 pt-4 space-y-2">
              <label className="text-xs font-semibold text-gray-700">Configured Areas ({savedAreas.length})</label>
              <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                {savedAreas.map((area, idx) => {
                  const refImg = images.find((i) => i.id === area.reference_image_id);
                  return (
                    <div key={idx} className="flex justify-between items-center p-2.5 bg-gray-50 border border-gray-200 rounded-md text-xs">
                      <div className="flex items-center gap-2">
                        {refImg?.thumbnail_url || refImg?.image_url ? (
                          <img
                            src={refImg.thumbnail_url || refImg.image_url}
                            alt="thumb"
                            className="w-7 h-7 object-cover rounded border"
                          />
                        ) : null}
                        <div>
                          <div className="font-semibold text-gray-900">{area.name}</div>
                          <div className="text-gray-500 text-xs">
                            {area.width}x{area.height}px | X:{area.x_coordinate} Y:{area.y_coordinate} | Rs.{area.customization_price}
                          </div>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleRemoveArea(idx)} 
                        className="h-7 w-7 text-brand-600 hover:text-brand-700 hover:bg-brand-50"
                        aria-label={`Delete branding area ${area.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Visual Editor Panel (65% on Desktop) */}
        <div className="w-full md:w-[65%] min-h-[300px]">
          {selectedImage ? (
            <>
              <ImageCanvas imageUrl={selectedImage.image_url} onScaleChange={setScaleHook} />
              <AreaPreview imageUrl={selectedImage.image_url} />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-lg p-10 h-[320px] text-gray-400 text-sm">
              <span className="text-center font-medium">Select a reference image to begin creating branding areas.</span>
            </div>
          )}
        </div>
      </div>
    </FormProvider>
  );
};


/** Storefront mockup of the area being edited, with sample artwork */
const AreaPreview: React.FC<{ imageUrl: string }> = ({ imageUrl }) => {
  const { watch } = useFormContext<BrandingArea>();
  const [x, y, w, h, corners, surface, curvature, method] = watch([
    "x_coordinate", "y_coordinate", "width", "height", "corners", "surface", "curvature", "print_method",
  ]);
  const [failed, setFailed] = useState(false);
  const quad = useMemo(
    () =>
      (Array.isArray(corners) && corners.length === 4
        ? corners.map((c) => [Number(c[0]), Number(c[1])])
        : rectToQuad(Number(x) || 0, Number(y) || 0, Math.max(1, Number(w) || 1), Math.max(1, Number(h) || 1))) as Quad,
    [x, y, w, h, corners],
  );
  const art = useMemo(
    () => ({ logoSrc: null, logoX: 50, logoY: 50, logoScale: 0.6, text: "YOUR LOGO", textX: 50, textY: 50, font: "Arial", textColor: "#1B1B1D" }),
    [],
  );
  if (failed) return null;
  return (
    <div className="mt-3 rounded-lg border border-gray-200 bg-white p-3">
      <div className="mb-2 text-xs font-semibold text-gray-700">Customer preview</div>
      <MockupCanvas
        photoUrl={imageUrl}
        quad={quad}
        surface={surface || "flat"}
        curvature={curvature ?? 0.6}
        method={method || "print"}
        art={art}
        className="mx-auto block max-h-[260px] w-auto max-w-full rounded"
        onError={() => setFailed(true)}
      />
    </div>
  );
};
