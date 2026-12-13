import React from 'react';
import { VectorTshirt } from '../customization/VectorTshirt';

interface DesignThumbnailProps {
  design: any;
}

export const DesignThumbnail: React.FC<DesignThumbnailProps> = ({ design }) => {
  const zonesData = design.zones_data || {};
  const color = design.color_selection || '#FFFFFF';
  
  // Is this an apparel product that uses VectorTshirt?
  const isApparel = 
    design.product?.category?.toLowerCase() === 'apparels' || 
    design.product?.category?.toLowerCase() === 'apparel' ||
    design.product?.name?.toLowerCase().includes('shirt') ||
    design.product?.name?.toLowerCase().includes('hoodie') ||
    design.product?.name?.toLowerCase().includes('polo') ||
    design.product?.name?.toLowerCase().includes('t-shirt') ||
    design.product?.name?.toLowerCase().includes('tshirt') ||
    design.product?.name?.toLowerCase().includes('wear') ||
    Number(design.product_id) === 18;

  // We will try to render the first customized zone, or fallback to 'chest'
  const customizedZoneKeys = Object.keys(zonesData).filter(
    key => zonesData[key].logo || zonesData[key].customText
  );
  
  const activeZoneKey = customizedZoneKeys.length > 0 ? customizedZoneKeys[0] : 'chest';
  const activeZoneData = zonesData[activeZoneKey];

  // Map zone key to view ('front', 'back', 'side')
  const getActiveView = (zone: string): 'front' | 'back' | 'side' => {
    if (zone.toLowerCase().includes('back')) return 'back';
    if (zone.toLowerCase().includes('shoulder') || zone.toLowerCase().includes('sleeve')) return 'side';
    return 'front';
  };

  const activeView = getActiveView(activeZoneKey);

  const hasDynamicCoordinates = Boolean(activeZoneData?.referenceImageUrl && activeZoneData?.width && activeZoneData?.height);
  const shouldRenderVector = isApparel && !hasDynamicCoordinates;

  // Photo-real render captured in the customiser: show it as-is
  if (activeZoneData?.mockupPreview) {
    return (
      <div className="relative w-full h-full bg-white overflow-hidden flex items-center justify-center">
        <img
          src={activeZoneData.mockupPreview}
          alt={design.product?.name || "Product"}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-white overflow-hidden flex items-center justify-center">
      {shouldRenderVector ? (
        <div className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none">
          <VectorTshirt 
            color={color} 
            view={activeView} 
            className="w-full h-full object-contain"
          />
        </div>
      ) : (
        <img
          src={hasDynamicCoordinates && activeZoneData.referenceImageUrl ? activeZoneData.referenceImageUrl : (design.product?.thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600')}
          alt={design.product?.name || "Product"}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none"
        />
      )}

      {/* Render the customizations natively */}
      {activeZoneData && (
        <div
          className="absolute pointer-events-none"
          style={hasDynamicCoordinates ? {
            left: `${(activeZoneData.x / 1000) * 100}%`, // Need approximate natural dimensions if we don't know it, but usually backend returns percentages or raw coordinates. Assuming we fallback:
            top: `${(activeZoneData.y / 1000) * 100}%`,
            width: `${(activeZoneData.width / 1000) * 100}%`,
            height: `${(activeZoneData.height / 1000) * 100}%`,
          } : {
            top: activeZoneKey.toLowerCase().includes('shoulder') ? '20%' : '23%',
            left: activeZoneKey.toLowerCase().includes('shoulder') ? '44%' : '35%',
            width: activeZoneKey.toLowerCase().includes('shoulder') ? '20%' : '30%',
            height: activeZoneKey.toLowerCase().includes('shoulder') ? '24%' : '24%',
          }}
        >
          {activeZoneData.logo && (
            <div
              className="absolute flex items-center justify-center"
              style={{
                left: `${activeZoneData.logoX ?? 50}%`,
                top: `${activeZoneData.logoY ?? 30}%`,
                transform: 'translate(-50%, -50%)',
                maxWidth: activeZoneKey.toLowerCase().includes('shoulder') ? '75%' : '65%',
                maxHeight: activeZoneKey.toLowerCase().includes('shoulder') ? '60%' : '55%',
              }}
            >
              <img
                src={activeZoneData.logo}
                alt="Logo"
                className="max-w-full max-h-full object-contain"
              />
            </div>
          )}

          {activeZoneData.customText && (
            <div
              className="absolute flex items-center justify-center w-full"
              style={{
                left: `${activeZoneData.textX ?? 50}%`,
                top: `${activeZoneData.textY ?? 60}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <p
                className="text-center font-bold px-1 truncate w-full"
                style={{
                  fontFamily: activeZoneData.fontStyle || 'Arial',
                  color: activeZoneData.textColor || '#000000',
                  fontSize: activeZoneKey.toLowerCase().includes('shoulder') ? '8px' : '10px',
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
  );
};
