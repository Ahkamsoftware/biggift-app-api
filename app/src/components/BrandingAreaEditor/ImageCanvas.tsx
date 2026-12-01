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

  const visualStyle = scaling.toVisual(
    Number(dbX) || 0,
    Number(dbY) || 0,
    Number(dbWidth) || 0,
    Number(dbHeight) || 0
  );

  return (
    <div className="relative flex flex-col items-center bg-slate-50 border border-slate-200 rounded-lg p-4 w-full">
      <div ref={containerRef} className="relative max-w-full overflow-hidden select-none">
        {imgError ? (
          <div className="flex flex-col items-center justify-center h-[300px] text-slate-400">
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
            {scaling.dimensions.naturalWidth > 0 && (
              <>
                {/* Visual target rectangle */}
                <div
                  ref={targetRef}
                  className="absolute border-2 border-dashed border-red-500 bg-red-500/12 shadow-[0_0_0_2px_white,0_0_0_4px_#ef4444] transition-shadow cursor-move"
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
        <div className="flex gap-6 mt-4 py-2 px-4 bg-slate-100 rounded text-xs text-slate-700 font-mono w-full justify-center">
          <div>Position: X: {dbX || 0} | Y: {dbY || 0}</div>
          <div className="border-l border-slate-300"></div>
          <div>Size: W: {dbWidth || 0} | H: {dbHeight || 0}</div>
        </div>
      )}
    </div>
  );
};
