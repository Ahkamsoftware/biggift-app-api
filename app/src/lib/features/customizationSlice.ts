import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CustomizationOptions, ZoneCustomization } from '../../api/api';

interface CustomizationState extends CustomizationOptions {
  productId: number | null;
  activeZone: string;
  customizationFee: number;
  isPreviewOpen: boolean;
  zones: Record<string, ZoneCustomization>;
}

const initialZoneState = (): ZoneCustomization => ({
  logo: undefined,
  customText: '',
  fontStyle: 'Arial',
  textColor: '#000000',
  logoX: 50,
  logoY: 30,
  textX: 50,
  textY: 60,
});

const initialState: CustomizationState = {
  productId: null,
  logo: undefined,
  customText: '',
  fontStyle: 'Arial',
  textColor: '#000000',
  color: '#FFFFFF',
  description: '',
  previewMode: 'front',
  activeZone: 'chest', // Default fallback
  customizationFee: 200,
  isPreviewOpen: false,
  zones: {
    chest: initialZoneState(),
  },
};

const customizationSlice = createSlice({
  name: 'customization',
  initialState,
  reducers: {
    setProductId: (state, action: PayloadAction<number>) => {
      state.productId = action.payload;
    },
    setIsPreviewOpen: (state, action: PayloadAction<boolean>) => {
      state.isPreviewOpen = action.payload;
    },
    initBrandingAreas: (state, action: PayloadAction<any[]>) => {
      const brandingAreas = action.payload;
      if (!brandingAreas || brandingAreas.length === 0) return;
      
      const newZones: Record<string, ZoneCustomization> = {};
      brandingAreas.forEach(area => {
        const key = area.name || area.area_identifier || 'chest';
        newZones[key] = {
          ...initialZoneState(),
          backendId: area.id,
          x: area.x ?? area.x_coordinate,
          y: area.y ?? area.y_coordinate,
          width: area.width,
          height: area.height,
          referenceImageUrl: area.reference_image_url ?? area.reference_image?.image_url,
          referenceImageId: area.reference_image_id,
          referenceImageWidth: area.reference_image_width ?? area.reference_image?.width ?? undefined,
          referenceImageHeight: area.reference_image_height ?? area.reference_image?.height ?? undefined,
          corners: area.corners ?? undefined,
          surface: area.surface ?? undefined,
          curvature: area.curvature ?? undefined,
          printMethod: area.print_method ?? undefined,
          customizationPrice: Number(area.customization_price || 0),
        };
      });
      state.zones = newZones;
      state.activeZone = brandingAreas[0].name || brandingAreas[0].area_identifier || 'chest';
      
      // Reset main state
      state.logo = undefined;
      state.customText = '';
      state.fontStyle = 'Arial';
      state.textColor = '#000000';
    },
    setActiveZone: (state, action: PayloadAction<string>) => {
      state.activeZone = action.payload;
      
      // Update previewMode mapping if needed based on area_identifier conventions
      if (action.payload.toLowerCase().includes('back')) {
        state.previewMode = 'back';
      } else if (action.payload.toLowerCase().includes('sleeve') || action.payload.toLowerCase().includes('shoulder')) {
        state.previewMode = 'side';
      } else {
        state.previewMode = 'front';
      }

      // Sync root properties with the newly selected active zone
      const zoneData = state.zones[action.payload];
      if (zoneData) {
        state.logo = zoneData.logo;
        state.customText = zoneData.customText || '';
        state.fontStyle = zoneData.fontStyle || 'Arial';
        state.textColor = zoneData.textColor || '#000000';
      }
    },
    setLogo: (state, action: PayloadAction<File | string | undefined>) => {
      state.logo = action.payload;
      if (state.zones[state.activeZone]) state.zones[state.activeZone].logo = action.payload;
    },
    setCustomText: (state, action: PayloadAction<string>) => {
      state.customText = action.payload;
      if (state.zones[state.activeZone]) state.zones[state.activeZone].customText = action.payload;
    },
    setFontStyle: (state, action: PayloadAction<string>) => {
      state.fontStyle = action.payload;
      if (state.zones[state.activeZone]) state.zones[state.activeZone].fontStyle = action.payload;
    },
    setTextColor: (state, action: PayloadAction<string>) => {
      state.textColor = action.payload;
      if (state.zones[state.activeZone]) state.zones[state.activeZone].textColor = action.payload;
    },
    setColor: (state, action: PayloadAction<string>) => {
      state.color = action.payload;
    },
    setDescription: (state, action: PayloadAction<string>) => {
      state.description = action.payload;
    },
    setPreviewMode: (state, action: PayloadAction<'front' | 'back' | 'side'>) => {
      state.previewMode = action.payload;
      // Do not force active zone switch from preview mode to avoid issues with dynamic zones
    },
    setCustomizationFee: (state, action: PayloadAction<number>) => {
      state.customizationFee = action.payload;
    },
    updateLogoPosition: (state, action: PayloadAction<{ x: number; y: number }>) => {
      const zone = state.zones[state.activeZone];
      if (zone) {
        zone.logoX = action.payload.x;
        zone.logoY = action.payload.y;
      }
    },
    setZonePreview: (state, action: PayloadAction<{ zone: string; dataUrl: string | undefined }>) => {
      const zone = state.zones[action.payload.zone];
      if (zone) zone.mockupPreview = action.payload.dataUrl;
    },
    setLogoScale: (state, action: PayloadAction<number>) => {
      const zone = state.zones[state.activeZone];
      if (zone) zone.logoScale = Math.max(0.15, Math.min(1, action.payload));
    },
    updateTextPosition: (state, action: PayloadAction<{ x: number; y: number }>) => {
      const zone = state.zones[state.activeZone];
      if (zone) {
        zone.textX = action.payload.x;
        zone.textY = action.payload.y;
      }
    },
    resetCustomization: (state) => {
      return { ...initialState, customizationFee: state.customizationFee };
    },
    hydrateFromSavedDesign: (state, action: PayloadAction<{ zones: Record<string, ZoneCustomization>; color: string | null; description: string | null }>) => {
      const { zones, color, description } = action.payload;
      
      // Merge saved zones into existing zones (so we don't lose x/y coordinates from initBrandingAreas)
      Object.keys(zones).forEach(zoneKey => {
        if (state.zones[zoneKey]) {
          state.zones[zoneKey] = {
            ...state.zones[zoneKey],
            logo: zones[zoneKey].logo,
            customText: zones[zoneKey].customText,
            fontStyle: zones[zoneKey].fontStyle,
            textColor: zones[zoneKey].textColor,
            logoX: zones[zoneKey].logoX || state.zones[zoneKey].logoX,
            logoY: zones[zoneKey].logoY || state.zones[zoneKey].logoY,
            textX: zones[zoneKey].textX || state.zones[zoneKey].textX,
            textY: zones[zoneKey].textY || state.zones[zoneKey].textY,
            logoScale: zones[zoneKey].logoScale || state.zones[zoneKey].logoScale,
            mockupPreview: zones[zoneKey].mockupPreview,
          };
        }
      });

      if (color) state.color = color;
      if (description) state.description = description;

      // Sync active zone properties to root
      const zoneData = state.zones[state.activeZone];
      if (zoneData) {
        state.logo = zoneData.logo;
        state.customText = zoneData.customText || '';
        state.fontStyle = zoneData.fontStyle || 'Arial';
        state.textColor = zoneData.textColor || '#000000';
      }
    },
  },
});

export const {
  setProductId,
  setIsPreviewOpen,
  initBrandingAreas,
  setLogoScale,
  setZonePreview,
  setActiveZone,
  setLogo,
  setCustomText,
  setFontStyle,
  setTextColor,
  setColor,
  setDescription,
  setPreviewMode,
  setCustomizationFee,
  resetCustomization,
  updateLogoPosition,
  updateTextPosition,
  hydrateFromSavedDesign,
} = customizationSlice.actions;

export default customizationSlice.reducer;