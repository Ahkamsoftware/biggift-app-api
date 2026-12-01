import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Label } from '../ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { RootState } from '../../lib/store';
import { setFontStyle } from '../../lib/features/customizationSlice';

const FONT_OPTIONS = [
  { value: 'Arial', label: 'Arial' },
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Open Sans', label: 'Open Sans' },
  { value: 'Lato', label: 'Lato' },
];
export const FontSelector: React.FC = () => {
  const dispatch = useDispatch();
  const fontStyle = useSelector((s: RootState) => s.customization.fontStyle);
  const activeZone = useSelector((state: RootState) => state.customization.activeZone);
  const activeZoneData = useSelector((state: RootState) => state.customization.zones[activeZone]);
  const hasLogo = !!activeZoneData?.logo;

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">Font Style</div>
      <Select value={fontStyle} onValueChange={(v) => dispatch(setFontStyle(v))} disabled={hasLogo}>
        <SelectTrigger id="font-select" className={hasLogo ? "bg-muted/50 cursor-not-allowed" : ""}>
          <SelectValue placeholder="Arial" />
        </SelectTrigger>
        <SelectContent>
          {FONT_OPTIONS.map((font) => (
            <SelectItem key={font.value} value={font.value}>
              <span style={{ fontFamily: font.value }}>{font.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
