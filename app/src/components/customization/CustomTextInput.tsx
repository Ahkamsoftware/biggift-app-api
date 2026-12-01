import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { RootState } from '../../lib/store';
import { setCustomText, setDescription } from '../../lib/features/customizationSlice';

export const CustomTextInput: React.FC = () => {
  const dispatch = useDispatch();
  const { customText, activeZone, description } = useSelector((state: RootState) => state.customization);
  const activeZoneData = useSelector((state: RootState) => state.customization.zones[activeZone]);
  const hasLogo = !!activeZoneData?.logo;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="custom-text" className="text-sm font-medium capitalize flex justify-between items-center">
          <span>Custom Text ({activeZone})</span>
          {hasLogo && <span className="text-xs text-corporate-red">Remove logo to add text</span>}
        </Label>
        <Input
          id="custom-text"
          placeholder="Company Name"
          value={customText}
          onChange={(e) => dispatch(setCustomText(e.target.value))}
          disabled={hasLogo}
          className={hasLogo ? "bg-muted/50 cursor-not-allowed" : ""}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="customization-description" className="text-sm font-medium">
          Customization Description
        </Label>
        <Textarea
          id="customization-description"
          placeholder="Enter the customize design and color needed"
          value={description || ''}
          onChange={(e) => dispatch(setDescription(e.target.value))}
          rows={3}
        />
      </div>
    </div>
  );
};