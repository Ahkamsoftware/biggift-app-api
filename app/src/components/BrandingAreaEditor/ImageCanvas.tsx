import React, { useRef, useEffect, useState } from "react";
import Moveable from "react-moveable";
import { useFormContext } from "react-hook-form";
import { useImageScaling } from "./useImageScaling";

interface ImageCanvasProps {
  imageUrl: string;
  onScaleChange: (scaling: ReturnType<typeof useImageScaling>) => void;
}

export const ImageCanvas: React.FC<ImageCanvasProps> = ({ imageUrl, onScaleChange }) => {
  const { watch, setValue } = useFormContext();
  const imgRef = useRef<HTMLImageElement>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imgError, setImgError] = useState(false);

  const scaling = useImageScaling(imgRef);

  // Expose scaling handlers to main editor
  useEffect(() => {
    onScaleChange(scaling);
  }, [scaling, onScaleChange]);

  // Handle window resizing to adjust display dimensions dynamically
  useEffect(() => {
    const handleResize = () => {
      scaling.updateDisplayDimensions();
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [scaling]);

  // Bidirectional listener: watch DB inputs to update visual layout
  const dbX = watch("x_coordinate");
  const dbY = watch("y_coordinate");
  const dbWidth = watch("width");
  const dbHeight = watch("height");

  const corners: number[][] | null = watch("corners");
  const hasCorners = Array.isArray(corners) && corners.length === 4;
  const [dragCorner, setDragCorner] = useState<number | null>(null);

  // Drag a perspective corner; the rectangle fields follow the corners' bounds
  useEffect(() => {
    if (dragCorner === null) return;
    const move = (e: PointerEvent) => {
      const img = imgRef.current;
      if (!img || !hasCorners) return;
      const r = img.getBoundingClientRect();
      const vx = Math.max(0, Math.min(r.width, e.clientX - r.left));
      const vy = Math.max(0, Math.min(r.height, e.clientY - r.top));
      const p = scaling.toDatabase(vx, vy, 0, 0);
      const next = corners!.map((c, i) => (i === dragCorner ? [p.x, p.y] : c));
      setValue("corners", next, { shouldDirty: true });
      const xs = next.map((c) => c[0]);
      const ys = next.map((c) => c[1]);
      setValue("x_coordinate", Math.min(...xs), { shouldDirty: true });
      setValue("y_coordinate", Math.min(...ys), { shouldDirty: true });
      setValue("width", Math.max(1, Math.max(...xs) - Math.min(...xs)), { shouldDirty: true });
      setValue("height", Math.max(1, Math.max(...ys) - Math.min(...ys)), { shouldDirty: true });
    };
    const up = () => setDragCorner(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragCorner, corners, hasCorners, scaling, setValue]);

  const visualStyle = scaling.toVisual(
    Number(dbX) || 0,
    Number(dbY) || 0,
    Number(dbWidth) || 0,
    Number(dbHeight) || 0
  );

  return (
    <div className="relative flex flex-col items-center bg-gray-50 border border-gray-200 rounded-lg p-4 w-full">
      <div ref={containerRef} className="relative max-w-full overflow-hidden select-none">
        {imgError ? (
          <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
            <span>Failed to load reference image.</span>
          </div>
        ) : (
          <>
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Reference Canvas"
              onLoad={scaling.handleImageLoad}
              onError={() => setImgError(true)}
              className="max-h-[400px] w-auto h-auto object-contain block max-w-full"
            />
            {scaling.dimensions.naturalWidth > 0 && hasCorners && (
              <>
                <svg
                  className="absolute inset-0 pointer-events-none"
                  width={scaling.dimensions.displayedWidth}
                  height={scaling.dimensions.displayedHeight}
                >
                  <polygon
                    points={corners!
                      .map((c) => {
                        const v = scaling.toVisual(c[0], c[1], 0, 0);
                        return `${v.left},${v.top}`;
                      })
                      .join(" ")}
                    fill="rgba(218,37,28,0.12)"
                    stroke="#DA251C"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                </svg>
                {corners!.map((c, i) => {
                  const v = scaling.toVisual(c[0], c[1], 0, 0);
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-label={["Top-left", "Top-right", "Bottom-right", "Bottom-left"][i] + " corner"}
                      className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#DA251C] shadow cursor-grab active:cursor-grabbing touch-none"
                      style={{ left: v.left, top: v.top }}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setDragCorner(i);
                      }}
                    />
                  );
                })}
              </>
            )}
            {scaling.dimensions.naturalWidth > 0 && !hasCorners && (
              <>
                {/* Visual target rectangle */}
                <div
                  ref={targetRef}
                  className="absolute border-2 border-dashed border-brand-600 bg-brand-600/12 shadow-[0_0_0_2px_white,0_0_0_4px_#ef4444] transition-shadow cursor-move"
                  style={{
                    left: `${visualStyle.left}px`,
                    top: `${visualStyle.top}px`,
                    width: `${visualStyle.width}px`,
                    height: `${visualStyle.height}px`,
                  }}
                />
                <Moveable
                  target={targetRef}
                  draggable={true}
                  resizable={true}
                  keepRatio={false}
                  origin={false}
                  throttleDrag={0}
                  throttleResize={0}
                  bounds={{
                    left: 0,
                    top: 0,
                    right: scaling.dimensions.displayedWidth,
                    bottom: scaling.dimensions.displayedHeight,
                  }}
                  onDrag={(e) => {
                    e.target.style.left = `${e.left}px`;
                    e.target.style.top = `${e.top}px`;
                    const dbCoords = scaling.toDatabase(e.left, e.top, e.width, e.height);
                    setValue("x_coordinate", dbCoords.x, { shouldDirty: true });
                    setValue("y_coordinate", dbCoords.y, { shouldDirty: true });
                  }}
                  onResize={(e) => {
                    e.target.style.width = `${e.width}px`;
                    e.target.style.height = `${e.height}px`;
                    e.target.style.left = `${e.drag.beforeTranslate[0]}px`;
                    e.target.style.top = `${e.drag.beforeTranslate[1]}px`;
                    const dbCoords = scaling.toDatabase(
                      e.drag.beforeTranslate[0],
                      e.drag.beforeTranslate[1],
                      e.width,
                      e.height
                    );
                    setValue("x_coordinate", dbCoords.x, { shouldDirty: true });
                    setValue("y_coordinate", dbCoords.y, { shouldDirty: true });
                    setValue("width", dbCoords.width, { shouldDirty: true });
                    setValue("height", dbCoords.height, { shouldDirty: true });
                  }}
                />
              </>
            )}
          </>
        )}
      </div>

      {/* Live Info Panel */}
      {scaling.dimensions.naturalWidth > 0 && (
        <div className="flex gap-6 mt-4 py-2 px-4 bg-gray-100 rounded text-xs text-gray-700 font-mono w-full justify-center">
          <div>Position: X: {dbX || 0} | Y: {dbY || 0}</div>
          <div className="border-l border-gray-300"></div>
          <div>Size: W: {dbWidth || 0} | H: {dbHeight || 0}</div>
        </div>
      )}
    </div>
  );
};
