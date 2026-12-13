import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../lib/store';
import { setColor } from '../../lib/features/customizationSlice';
import { colorHex } from './mockup/source';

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

export const ColorSelector: React.FC = () => {
  const dispatch = useDispatch();
  const selectedColor = useSelector((s: RootState) => s.customization.color);
  const product = useSelector((s: RootState) => s.productDetail.product);
  const productColors = product?.colors || [];

  const colorsToRender = productColors.length > 0 ? productColors : PRESET_COLORS;
  
  // Start on the product's first colour (the store default '#FFFFFF' is not a product colour)
  React.useEffect(() => {
    if (!colorsToRender.length) return;
    const valid = selectedColor && colorsToRender.some((c) => c.toLowerCase() === selectedColor.toLowerCase());
    if (!valid) dispatch(setColor(colorsToRender[0]));
  }, [selectedColor, colorsToRender, dispatch]);

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-sm font-medium text-foreground">Choose Product Color</div>
        {selectedColor && <div className="text-xs text-muted-foreground">{selectedColor}</div>}
      </div>

      <div className="flex flex-wrap gap-2">
        {colorsToRender.map((c) => {
          const isSelected = selectedColor ? selectedColor.toLowerCase() === c.toLowerCase() : false;
          const hexColor = colorHex(product, c) || c;
          const hasPhoto = Boolean(product?.colorSwatches?.find((sw) => sw.name.toLowerCase() === c.toLowerCase())?.imageIds.length);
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
              title={`${c}${hasPhoto ? ' (photo)' : ''}`}
              aria-label={c}
              aria-pressed={isSelected}
            />
          );
        })}
      </div>
    </div>
  );
};
