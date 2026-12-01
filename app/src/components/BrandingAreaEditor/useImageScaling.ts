import { useState, useCallback, RefObject } from "react";
import { ImageDimensions } from "./types";

export const useImageScaling = (imgRef: RefObject<HTMLImageElement>) => {
  const [dimensions, setDimensions] = useState<ImageDimensions>({
    naturalWidth: 0,
    naturalHeight: 0,
    displayedWidth: 0,
    displayedHeight: 0,
  });

  const handleImageLoad = useCallback(() => {
    if (imgRef.current) {
      setDimensions({
        naturalWidth: imgRef.current.naturalWidth,
        naturalHeight: imgRef.current.naturalHeight,
        displayedWidth: imgRef.current.clientWidth,
        displayedHeight: imgRef.current.clientHeight,
      });
    }
  }, [imgRef]);

  const updateDisplayDimensions = useCallback(() => {
    if (imgRef.current) {
      setDimensions((prev) => ({
        ...prev,
        displayedWidth: imgRef.current?.clientWidth || 0,
        displayedHeight: imgRef.current?.clientHeight || 0,
      }));
    }
  }, [imgRef]);

  // Translate database absolute coordinates to local display CSS pixels
  const toVisual = useCallback((dbX: number, dbY: number, dbW: number, dbH: number) => {
    const { naturalWidth, naturalHeight, displayedWidth, displayedHeight } = dimensions;
    if (!naturalWidth || !naturalHeight) return { left: 0, top: 0, width: 0, height: 0 };

    const scaleX = displayedWidth / naturalWidth;
    const scaleY = displayedHeight / naturalHeight;

    return {
      left: dbX * scaleX,
      top: dbY * scaleY,
      width: dbW * scaleX,
      height: dbH * scaleY,
    };
  }, [dimensions]);

  // Translate local visual coordinates back to original database resolution coordinates
  const toDatabase = useCallback((visualLeft: number, visualTop: number, visualWidth: number, visualHeight: number) => {
    const { naturalWidth, naturalHeight, displayedWidth, displayedHeight } = dimensions;
    if (!displayedWidth || !displayedHeight) return { x: 0, y: 0, width: 0, height: 0 };

    const scaleX = displayedWidth / naturalWidth;
    const scaleY = displayedHeight / naturalHeight;

    return {
      x: Math.round(visualLeft / scaleX),
      y: Math.round(visualTop / scaleY),
      width: Math.round(visualWidth / scaleX),
      height: Math.round(visualHeight / scaleY),
    };
  }, [dimensions]);

  return {
    dimensions,
    handleImageLoad,
    updateDisplayDimensions,
    toVisual,
    toDatabase,
  };
};
