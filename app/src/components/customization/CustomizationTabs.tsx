import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';
import { RootState } from '../../lib/store';
import { setActiveZone } from '../../lib/features/customizationSlice';

export const CustomizationTabs: React.FC = () => {
  const dispatch = useDispatch();
  const { activeZone, zones } = useSelector((s: RootState) => s.customization);
  const zoneKeys = Object.keys(zones || {});

  if (zoneKeys.length === 0) return null;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-foreground">Customization Area</h3>
      <Tabs value={activeZone} onValueChange={(v) => dispatch(setActiveZone(v))}>
        <TabsList 
          className="grid w-full gap-2 bg-transparent p-0"
          style={{ gridTemplateColumns: `repeat(${zoneKeys.length}, minmax(0, 1fr))` }}
        >
          {zoneKeys.map((zoneKey) => (
            <TabsTrigger
              key={zoneKey}
              value={zoneKey}
              className="capitalize rounded-md border text-sm h-9 data-[state=active]:bg-corporate-red data-[state=active]:text-white data-[state=active]:border-corporate-red"
            >
              {zoneKey.replace(/_/g, ' ')}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
};
