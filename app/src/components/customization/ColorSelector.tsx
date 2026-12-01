import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../lib/store';
import { setColor } from '../../lib/features/customizationSlice';

const PRESET_COLORS = [
  '#FFFFFF', // White
  '#000000', // Black
  '#FF0000', // Red
  '#0000FF', // Blue
  '#00FF00', // Green
  '#FFFF00', // Yellow
  '#FFA500', // Orange
  '#800080', // Purple
  '#808080', // Gray
  '#4A90E2', // Light Blue
  '#2ECC71', // Emerald
  '#F1C40F', // Sun Flower
];

const getColorHexFromName = (colorName: string): string => {
  if (colorName.startsWith('#')) return colorName;
  
  const nameToHex: Record<string, string> = {
    white: '#FFFFFF',
    black: '#000000',
    red: '#FF0000',
    blue: '#0000FF',
    green: '#00FF00',
    yellow: '#FFFF00',
    orange: '#FFA500',
    purple: '#800080',
    gray: '#808080',
    navy: '#000080',
    maroon: '#800000',
    olive: '#808000',
    teal: '#008080',
    silver: '#C0C0C0',
    pink: '#FFC0CB',
  };
  
  const normalized = colorName.toLowerCase().trim();
  return nameToHex[normalized] || normalized; // fallback to CSS color name
};

export const ColorSelector: React.FC = () => {
  const dispatch = useDispatch();
  const selectedColor = useSelector((s: RootState) => s.customization.color);
  const productColors = useSelector((s: RootState) => s.productDetail.product?.colors || []);

  const colorsToRender = productColors.length > 0 ? productColors : PRESET_COLORS;
  
  // Default selection if not already set
  React.useEffect(() => {
    if (!selectedColor && colorsToRender.length > 0) {
      dispatch(setColor(colorsToRender[0]));
    }
  }, [selectedColor, colorsToRender, dispatch]);

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-foreground">Choose Product Color</div>

      <div className="flex flex-wrap gap-2">
        {colorsToRender.map((c) => {
          const isSelected = selectedColor ? selectedColor.toLowerCase() === c.toLowerCase() : false;
          const hexColor = getColorHexFromName(c);
          return (
            <button
              key={c}
              onClick={() => dispatch(setColor(c))}
              className={`w-7 h-7 rounded-full border-2 transition-all ${
                isSelected
                  ? 'border-corporate-red ring-2 ring-corporate-red/30 scale-110 shadow-sm'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              style={{ backgroundColor: hexColor }}
              title={c}
            />
          );
        })}
      </div>
    </div>
  );
};
