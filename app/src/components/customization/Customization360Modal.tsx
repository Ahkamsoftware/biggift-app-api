import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Download, Play, Pause, RotateCcw, Move, X } from 'lucide-react';
import { Button } from '../ui/button';
import { RootState } from '../../lib/store';
import { setIsPreviewOpen, setActiveZone } from '../../lib/features/customizationSlice';
import { VectorTshirt } from './VectorTshirt';

export const Customization360Modal: React.FC = () => {
  const dispatch = useDispatch();
  
  // Customization Slice State
  const { isPreviewOpen, activeZone, zones, productId, color } = useSelector(
    (state: RootState) => state.customization
  );

  const product = useSelector((state: RootState) =>
    state.products.products.find((p) => p.id === productId)
  );

  const detailedProduct = useSelector((state: RootState) => state.productDetail.product);

  // 360 rotation states
  const [angle, setAngle] = useState<number>(0); // 0 to 359 degrees
  const [isDragging, setIsDragging] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [lastMouseX, setLastMouseX] = useState(0);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const autoRotateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const isApparel = 
    product?.category?.toLowerCase() === 'apparels' || 
    product?.category?.toLowerCase() === 'apparel' ||
    product?.name?.toLowerCase()?.includes('shirt') ||
    product?.name?.toLowerCase()?.includes('hoodie') ||
    product?.name?.toLowerCase()?.includes('polo') ||
    product?.name?.toLowerCase()?.includes('t-shirt') ||
    product?.name?.toLowerCase()?.includes('tshirt') ||
    product?.name?.toLowerCase()?.includes('wear') ||
    Number(productId) === 18;

  // Determine which visual view is active based on rotation angle
  const getRotationView = useCallback((deg: number): {
    view: 'front' | 'back' | 'side';
    isLeftShoulder: boolean;
  } => {
    const normAngle = ((deg % 360) + 360) % 360;
    if (isApparel) {
      if (normAngle >= 45 && normAngle < 135) {
        return { view: 'side', isLeftShoulder: false };
      } else if (normAngle >= 135 && normAngle < 225) {
        return { view: 'back', isLeftShoulder: false };
      } else if (normAngle >= 225 && normAngle < 315) {
        return { view: 'side', isLeftShoulder: true };
      } else {
        return { view: 'front', isLeftShoulder: false };
      }
    } else {
      // Non-apparel: only front and back
      if (normAngle >= 90 && normAngle < 270) {
        return { view: 'back', isLeftShoulder: false };
      } else {
        return { view: 'front', isLeftShoulder: false };
      }
    }
  }, [isApparel]);

  const currentRotationView = getRotationView(angle);

  // Sync activeZone tab with rotation view if dragging/rotating
  useEffect(() => {
    if (isPreviewOpen && isDragging) {
      // Try to auto-select a zone based on rotation view if it exists
      const potentialZones = Object.keys(zones || {});
      const targetView = currentRotationView.view;
      let match = '';
      if (targetView === 'front') match = potentialZones.find(z => z.toLowerCase().includes('front') || z.toLowerCase().includes('chest')) || '';
      else if (targetView === 'back') match = potentialZones.find(z => z.toLowerCase().includes('back')) || '';
      else if (targetView === 'side') match = potentialZones.find(z => z.toLowerCase().includes('sleeve') || z.toLowerCase().includes('shoulder')) || '';
      
      if (match && match !== activeZone) {
        dispatch(setActiveZone(match));
      }
    }
  }, [currentRotationView.view, activeZone, isPreviewOpen, isDragging, dispatch, zones]);

  // Handle auto-rotation
  useEffect(() => {
    if (isAutoRotating && isPreviewOpen) {
      autoRotateIntervalRef.current = setInterval(() => {
        setAngle((prev) => (prev + 2) % 360);
      }, 50); // 20 frames per second
    } else {
      if (autoRotateIntervalRef.current) {
        clearInterval(autoRotateIntervalRef.current);
      }
    }
    return () => {
      if (autoRotateIntervalRef.current) {
        clearInterval(autoRotateIntervalRef.current);
      }
    };
  }, [isAutoRotating, isPreviewOpen]);

  // Reset angle when modal opens
  useEffect(() => {
    if (isPreviewOpen) {
      setAngle(0);
      setIsAutoRotating(false);
    }
  }, [isPreviewOpen]);

  // Rotate to specific zone
  const rotateToZone = (zone: 'chest' | 'back' | 'shoulder') => {
    setIsAutoRotating(false);
    if (zone === 'chest') setAngle(0);
    else if (zone === 'back') setAngle(180);
    else if (zone === 'shoulder') setAngle(90);
  };

  // Drag listeners
  const handleStart = (clientX: number) => {
    setIsDragging(true);
    setLastMouseX(clientX);
    setIsAutoRotating(false);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging) return;
    const deltaX = clientX - lastMouseX;
    const sensitivity = 0.8;
    setAngle((prev) => {
      const newAngle = (prev - deltaX * sensitivity) % 360;
      return newAngle < 0 ? 360 + newAngle : newAngle;
    });
    setLastMouseX(clientX);
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  // Safe image resolver
  const getProductImageForView = (view: 'front' | 'back' | 'side') => {
    if (detailedProduct && Number(detailedProduct.id) === productId && detailedProduct.images?.length > 0) {
      const images = detailedProduct.images;
      if (view === 'front') return images[0];
      if (view === 'back') return images[1] || images[0];
      if (view === 'side') return images[2] || images[0];
      return images[0];
    }

    if (!product) return null;
    if (product.images) {
      if (product.images[view]) return product.images[view];
      
      const keyMap = { front: 'image1', back: 'image2', side: 'image3' };
      const fallbackKey = keyMap[view];
      if (product.images[fallbackKey]) return product.images[fallbackKey];

      const values = Object.values(product.images) as string[];
      if (view === 'front' && values.length > 0) return values[0];
      if (view === 'back' && values.length > 1) return values[1];
      if (view === 'side' && values.length > 2) return values[2];
      if (values.length > 0) return values[0];
    }
    return product.image;
  };

  const getLogoPreview = (logoFile: File | string | undefined) => {
    if (logoFile instanceof File) {
      return URL.createObjectURL(logoFile);
    }
    return logoFile;
  };

  // Determine dynamic local horizontal skew/tilt for 3D Y-tilt illusion
  const getTiltTransform = () => {
    const norm = angle % 90;
    const offset = norm - 45; 
    const tiltY = -(offset / 45) * 12;
    return `perspective(800px) rotateY(${tiltY}deg)`;
  };

  if (!product || !activeZone) return null;

  const { view, isLeftShoulder } = currentRotationView;
  const activeZoneData = zones[activeZone];
  const hasDynamicCoordinates = Boolean(activeZoneData && activeZoneData.referenceImageUrl && activeZoneData.width && activeZoneData.height);
  const shouldRenderVector = isApparel && !hasDynamicCoordinates;

  // Only show the overlay if the 3D rotation aligns with the activeZone's logical side
  const isOverlayVisible = () => {
    if (!activeZone) return false;
    if (activeZone.toLowerCase().includes('back')) return view === 'back';
    if (activeZone.toLowerCase().includes('shoulder') || activeZone.toLowerCase().includes('sleeve')) return view === 'side';
    return view === 'front';
  };

  return (
    <Dialog open={isPreviewOpen} onOpenChange={(open) => dispatch(setIsPreviewOpen(open))}>
      <DialogContent className="max-w-3xl w-full p-0 overflow-hidden bg-background rounded-xl">
        <DialogHeader className="p-5 pb-2 border-b flex flex-row items-center justify-between">
          <div>
            <DialogTitle className="text-xl font-bold">
              360° Customization Preview
            </DialogTitle>
            <p className="text-xs text-muted-foreground mt-0.5 capitalize">
              Active view: <span className="font-semibold text-corporate-red">{activeZone.replace(/_/g, ' ')} View</span> ({Math.round(angle)}°)
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full border hover:bg-muted"
            aria-label="Download preview"
            onClick={() => {
              // Future export placeholder
            }}
          >
            <Download className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="p-5 flex flex-col items-center gap-4 bg-muted/5">
          <div className="flex bg-muted/40 rounded-lg p-0.5 border border-border flex-wrap gap-1">
            {Object.keys(zones || {}).map((zoneKey) => (
              <button
                key={zoneKey}
                onClick={() => {
                  setIsAutoRotating(false);
                  if (zoneKey.toLowerCase().includes('back')) setAngle(180);
                  else if (zoneKey.toLowerCase().includes('shoulder') || zoneKey.toLowerCase().includes('sleeve')) setAngle(90);
                  else setAngle(0);
                  dispatch(setActiveZone(zoneKey));
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all capitalize ${
                  activeZone === zoneKey ? 'bg-white shadow text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {zoneKey.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          {/* Interactive Viewer Box */}
          <div className="relative w-full rounded-xl bg-white overflow-hidden select-none border shadow-inner">
            <div
              ref={containerRef}
              className="relative w-full aspect-[4/3] max-h-[380px] md:max-h-[440px] mx-auto cursor-grab active:cursor-grabbing flex items-center justify-center overflow-hidden"
              onMouseDown={(e) => handleStart(e.clientX)}
              onMouseMove={(e) => handleMove(e.clientX)}
              onMouseUp={handleEnd}
              onMouseLeave={handleEnd}
              onTouchStart={(e) => handleStart(e.touches[0].clientX)}
              onTouchMove={(e) => handleMove(e.touches[0].clientX)}
              onTouchEnd={handleEnd}
            >
              <div
                className="w-full h-full relative flex items-center justify-center transition-transform duration-100 ease-out"
                style={{ transform: getTiltTransform() }}
              >
                {shouldRenderVector ? (
                  <div 
                    className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none transition-all duration-300"
                    style={{
                      transform: isLeftShoulder ? 'scaleX(-1)' : 'none',
                    }}
                  >
                    <VectorTshirt 
                      color={color || '#FFFFFF'} 
                      view={view} 
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <img
                    src={hasDynamicCoordinates ? activeZoneData.referenceImageUrl : (getProductImageForView(view) || product.image)}
                    alt={`${product.name} - 360 preview`}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none transition-all duration-300"
                    style={{
                      transform: (!hasDynamicCoordinates && isLeftShoulder) ? 'scaleX(-1)' : 'none',
                      filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.06))',
                    }}
                    draggable={false}
                    onLoad={(e) => setImgSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                  />
                )}

                {/* DYNAMIC DESIGN AREA OVERLAY */}
                {activeZoneData && isOverlayVisible() && (
                  <div
                    className="absolute pointer-events-none transition-opacity duration-300 flex flex-col items-center justify-center"
                    style={hasDynamicCoordinates && imgSize.w && imgSize.h ? {
                      left: `${(activeZoneData.x! / imgSize.w) * 100}%`,
                      top: `${(activeZoneData.y! / imgSize.h) * 100}%`,
                      width: `${(activeZoneData.width! / imgSize.w) * 100}%`,
                      height: `${(activeZoneData.height! / imgSize.h) * 100}%`,
                    } : {
                      top: activeZone.toLowerCase().includes('shoulder') ? '20%' : '23%',
                      left: activeZone.toLowerCase().includes('shoulder') ? (isLeftShoulder ? '36%' : '44%') : '35%',
                      width: activeZone.toLowerCase().includes('shoulder') ? '20%' : '30%',
                      height: activeZone.toLowerCase().includes('shoulder') ? '20%' : '24%',
                    }}
                  >
                    <div className="absolute inset-0 border border-dashed border-corporate-red/35 rounded-md flex items-center justify-center bg-corporate-red/[0.01]">
                      {(!activeZoneData.logo && !activeZoneData.customText) && (
                        <span className="text-xs text-corporate-red/50 uppercase font-semibold tracking-wider text-center px-1">
                          {activeZone.replace(/_/g, ' ')} Area
                        </span>
                      )}
                    </div>

                    {activeZoneData.logo && getLogoPreview(activeZoneData.logo) && (
                      <div
                        className="absolute flex items-center justify-center"
                        style={{
                          left: `${activeZoneData.logoX ?? 50}%`,
                          top: `${activeZoneData.logoY ?? 30}%`,
                          transform: 'translate(-50%, -50%)',
                          maxWidth: activeZone.toLowerCase().includes('shoulder') ? '75%' : '65%',
                          maxHeight: activeZone.toLowerCase().includes('shoulder') ? '60%' : '55%',
                        }}
                      >
                        <img
                          src={getLogoPreview(activeZoneData.logo)!}
                          alt={`${activeZone} logo`}
                          className="max-w-full max-h-full object-contain filter drop-shadow-sm"
                        />
                      </div>
                    )}

                    {activeZoneData.customText && (
                      <div
                        className="absolute flex items-center justify-center text-center"
                        style={{
                          left: `${activeZoneData.textX ?? 50}%`,
                          top: `${activeZoneData.textY ?? 60}%`,
                          transform: 'translate(-50%, -50%)',
                          maxWidth: '95%',
                        }}
                      >
                        <p
                          className="text-center font-bold px-2 truncate w-full"
                          style={{
                            fontFamily: activeZoneData.fontStyle || 'Arial',
                            color: activeZoneData.textColor || '#000000',
                            fontSize: activeZone.toLowerCase().includes('shoulder') ? '10px' : '14px',
                            textShadow: '0 1px 2px rgba(255,255,255,0.8)',
                          }}
                        >
                          {activeZoneData.customText}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Drag helper indicator */}
            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-sm px-2 py-1 rounded flex items-center gap-1.5 pointer-events-none">
              <Move className="h-3 w-3 text-white animate-bounce" />
              <span className="text-xs text-white font-medium">Drag to Rotate</span>
            </div>

            {/* Rotation slider overlay */}
            <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-border shadow-sm flex items-center gap-2 max-w-[200px] md:max-w-xs">
              <button
                onClick={() => setIsAutoRotating(!isAutoRotating)}
                className={`p-1 rounded-md transition-colors ${
                  isAutoRotating ? 'bg-corporate-red text-white' : 'bg-muted hover:bg-muted-foreground/15 text-muted-foreground'
                }`}
                title={isAutoRotating ? 'Pause Spin' : 'Play Spin'}
              >
                {isAutoRotating ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <input
                type="range"
                min="0"
                max="359"
                value={Math.round(angle)}
                onChange={(e) => {
                  setIsAutoRotating(false);
                  setAngle(Number(e.target.value));
                }}
                className="w-20 md:w-28 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-corporate-red"
              />
              <button aria-label="Reset View"
                onClick={() => {
                  setIsAutoRotating(false);
                  setAngle(0);
                }}
                className="p-1 rounded-md bg-muted hover:bg-muted-foreground/15 text-muted-foreground"
                title="Reset View"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
