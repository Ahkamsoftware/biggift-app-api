import React, { useState, useCallback, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Info, Upload } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { RootState } from '../../lib/store';
import { setLogo, updateLogoPosition, updateTextPosition } from '../../lib/features/customizationSlice';
import { useToast } from '../../hooks/use-toast';
import { VectorTshirt } from './VectorTshirt';

export const LivePreview: React.FC = () => {
  const dispatch = useDispatch();
  const { toast } = useToast();
  
  const customization = useSelector((state: RootState) => state.customization);
  const { activeZone, zones, productId } = customization;

  const product = useSelector((state: RootState) =>
    state.products.products.find((p) => p.id === productId)
  );

  const detailedProduct = useSelector((state: RootState) => state.productDetail.product);
  
  // Dragging states
  const [isDragOver, setIsDragOver] = useState(false);
  const [draggingElement, setDraggingElement] = useState<'logo' | 'text' | null>(null);
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const designAreaRef = useRef<HTMLDivElement>(null);

  // Determine active view mode based on active zone
  const getActiveView = (): 'front' | 'back' | 'side' => {
    if (activeZone === 'back') return 'back';
    if (activeZone === 'shoulder') return 'side';
    return 'front';
  };

  const activeView = getActiveView();
  const activeZoneData = zones[activeZone] || {};

  const isApparel = 
    product?.category?.toLowerCase() === 'apparels' || 
    product?.category?.toLowerCase() === 'apparel' ||
    product?.name?.toLowerCase().includes('shirt') ||
    product?.name?.toLowerCase().includes('hoodie') ||
    product?.name?.toLowerCase().includes('polo') ||
    product?.name?.toLowerCase().includes('t-shirt') ||
    product?.name?.toLowerCase().includes('tshirt') ||
    product?.name?.toLowerCase().includes('wear') ||
    Number(productId) === 18;

  const hasDynamicCoordinates = Boolean(activeZoneData.referenceImageUrl && activeZoneData.width && activeZoneData.height);
  const shouldRenderVector = isApparel && !hasDynamicCoordinates;

  // Resolve product image for front, back, or side
  const getProductImageForView = (view: 'front' | 'back' | 'side') => {
    const detailedProductNumericId = detailedProduct ? (parseInt(detailedProduct.id.replace('BGP-', '')) || 0) : 0;
    if (detailedProduct && detailedProductNumericId === productId && detailedProduct.images?.length > 0) {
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

  // Direct drop to upload handler
  const handleFileDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please drop an image file (PNG, JPG, etc.)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please drop an image smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Str = event.target?.result as string;
      dispatch(setLogo(base64Str));
      toast({
        title: "Logo Uploaded via Drop",
        description: `Your logo has been uploaded to the ${activeZone} zone successfully.`,
      });
    };
    reader.readAsDataURL(file);
  }, [activeZone, dispatch, toast]);

  // Position updates on mouse/touch drag
  const handleOverlayMouseMove = useCallback((e: React.MouseEvent) => {
    if (!draggingElement) return;
    e.preventDefault();

    const container = designAreaRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    const clampedX = Math.max(0, Math.min(100, x));
    const clampedY = Math.max(0, Math.min(100, y));

    if (draggingElement === 'logo') {
      dispatch(updateLogoPosition({ x: clampedX, y: clampedY }));
    } else if (draggingElement === 'text') {
      dispatch(updateTextPosition({ x: clampedX, y: clampedY }));
    }
  }, [draggingElement, dispatch]);

  const handleOverlayTouchMove = useCallback((e: React.TouchEvent) => {
    if (!draggingElement) return;
    e.preventDefault();

    const container = designAreaRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const touch = e.touches[0];
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;

    const clampedX = Math.max(0, Math.min(100, x));
    const clampedY = Math.max(0, Math.min(100, y));

    if (draggingElement === 'logo') {
      dispatch(updateLogoPosition({ x: clampedX, y: clampedY }));
    } else if (draggingElement === 'text') {
      dispatch(updateTextPosition({ x: clampedX, y: clampedY }));
    }
  }, [draggingElement, dispatch]);

  const handleOverlayDragEnd = useCallback(() => {
    setDraggingElement(null);
  }, []);

  // Dynamic preview title
  const previewTitle = `Live Preview – ${activeZone.replace(/_/g, ' ').toUpperCase()}`;

  if (!product) {
    return (
      <Card className="h-full">
        <CardContent className="h-full flex items-center justify-center">
          <p className="text-muted-foreground">Loading product...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-extrabold tracking-tight">
          {previewTitle}
        </h2>
        <div className="bg-corporate-red text-white px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider">
          {activeZone} VIEW
        </div>
      </div>

      {/* Static Preview card */}
      <Card className="border border-border/60 rounded-xl overflow-hidden shadow-sm">
        <CardContent className="p-4 bg-white">
          <div className="relative w-full rounded-xl overflow-hidden border border-border/20">
            <div
              className={`relative w-full aspect-[4/3] max-h-[420px] md:max-h-[500px] mx-auto flex items-center justify-center bg-white transition-all ${
                isDragOver ? 'ring-4 ring-corporate-red/50 ring-dashed bg-corporate-red/5 scale-[0.99]' : ''
              }`}
              onDragOver={(e) => {
                if (!draggingElement) {
                  e.preventDefault();
                  setIsDragOver(true);
                }
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragOver(false);
              }}
              onDrop={handleFileDrop}
            >
              {shouldRenderVector ? (
                <div className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none">
                  <VectorTshirt 
                    color={customization.color || '#FFFFFF'} 
                    view={activeView} 
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                <img
                  src={hasDynamicCoordinates ? activeZoneData.referenceImageUrl : (getProductImageForView(activeView) || product.image)}
                  alt={`${product.name} - ${activeZone} view`}
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{ filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.05))' }}
                  onLoad={(e) => setImgSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                />
              )}

              {/* Drag over overlay screen */}
              {isDragOver && (
                <div className="absolute inset-0 bg-corporate-red/5 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 z-30 pointer-events-none">
                  <div className="p-4 rounded-full bg-corporate-red text-white shadow-lg animate-bounce">
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-corporate-red uppercase tracking-wider">
                    Drop to upload logo ({activeZone})
                  </p>
                </div>
              )}

              {/* DYNAMIC DESIGN AREA OVERLAY */}
              {activeZoneData && (
                <div
                  ref={designAreaRef}
                  className="absolute pointer-events-auto select-none"
                  style={hasDynamicCoordinates && imgSize.w && imgSize.h ? {
                    left: `${(activeZoneData.x! / imgSize.w) * 100}%`,
                    top: `${(activeZoneData.y! / imgSize.h) * 100}%`,
                    width: `${(activeZoneData.width! / imgSize.w) * 100}%`,
                    height: `${(activeZoneData.height! / imgSize.h) * 100}%`,
                  } : {
                    top: activeZone.toLowerCase().includes('shoulder') ? '20%' : '23%',
                    left: activeZone.toLowerCase().includes('shoulder') ? '44%' : '35%',
                    width: activeZone.toLowerCase().includes('shoulder') ? '20%' : '30%',
                    height: activeZone.toLowerCase().includes('shoulder') ? '20%' : '24%',
                  }}
                  onMouseMove={handleOverlayMouseMove}
                  onMouseUp={handleOverlayDragEnd}
                  onMouseLeave={handleOverlayDragEnd}
                  onTouchMove={handleOverlayTouchMove}
                  onTouchEnd={handleOverlayDragEnd}
                >
                  <div className="absolute inset-0 border border-dashed border-corporate-red/30 rounded-md pointer-events-none flex items-center justify-center bg-corporate-red/[0.01]">
                    {(!activeZoneData.logo && !activeZoneData.customText) && (
                      <span className="text-[10px] text-corporate-red/50 uppercase font-semibold tracking-wider text-center px-1">
                        {activeZone.replace(/_/g, ' ')} Area
                      </span>
                    )}
                  </div>

                  {activeZoneData.logo && getLogoPreview(activeZoneData.logo) && (
                    <div
                      className="absolute cursor-grab active:cursor-grabbing flex items-center justify-center hover:ring-2 hover:ring-corporate-red/60 rounded p-1 z-20"
                      style={{
                        left: `${activeZoneData.logoX ?? 50}%`,
                        top: `${activeZoneData.logoY ?? 30}%`,
                        transform: 'translate(-50%, -50%)',
                        maxWidth: activeZone.toLowerCase().includes('shoulder') ? '75%' : '65%',
                        maxHeight: activeZone.toLowerCase().includes('shoulder') ? '60%' : '55%',
                        pointerEvents: 'auto',
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setDraggingElement('logo');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        setDraggingElement('logo');
                      }}
                    >
                      <img
                        src={getLogoPreview(activeZoneData.logo)!}
                        alt={`${activeZone} logo`}
                        className="max-w-full max-h-full object-contain filter drop-shadow-sm pointer-events-none"
                      />
                    </div>
                  )}

                  {activeZoneData.customText && (
                    <div
                      className="absolute cursor-grab active:cursor-grabbing flex items-center justify-center hover:ring-2 hover:ring-corporate-red/60 rounded p-1 z-10"
                      style={{
                        left: `${activeZoneData.textX ?? 50}%`,
                        top: `${activeZoneData.textY ?? 60}%`,
                        transform: 'translate(-50%, -50%)',
                        maxWidth: '95%',
                        pointerEvents: 'auto',
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        setDraggingElement('text');
                      }}
                      onTouchStart={(e) => {
                        e.stopPropagation();
                        setDraggingElement('text');
                      }}
                    >
                      <p
                        className="text-center font-bold px-2 truncate w-full pointer-events-none"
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
        </CardContent>
      </Card>

      {/* Customization Details Summary card */}
      <Card className="rounded-xl overflow-hidden border border-border/40">
        <div className="flex items-start justify-between p-4 bg-muted/15">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-corporate-red" />
            <div>
              <div className="font-semibold text-sm">Zone-Specific Customization Fee</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Customize independent branding areas
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-semibold text-sm text-corporate-red">+₹{activeZoneData?.customizationPrice || 0}</div>
            <div className="text-[10px] text-muted-foreground">For this zone</div>
          </div>
        </div>
      </Card>
    </div>
  );
};
