import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ProductTabsProps {
  description: {
    text: string;
    features: string[];
  };
  specifications: {
    material: string;
    dimensions: string;
    weight: string;
    brand: string;
    countryOfOrigin: string;
  };
  brandingAreas?: {
    front: string;
    back: string;
    sides: string;
    top: string;
    handle: string;
  };
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export const ProductTabs = ({
  description,
  specifications,
  brandingAreas = {
    front: 'Logo placement available - 15cm x 8cm',
    back: 'Custom text or design - 12cm x 6cm',
    sides: 'Side branding possible - 8cm x 4cm each side',
    top: 'Top surface branding - 10cm x 5cm',
    handle: 'Handle customization available'
  },
  activeTab = 'description',
  onTabChange
}: ProductTabsProps) => {
  return (
    <div className="w-full">
      <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
        <TabsList className="inline-flex w-auto max-w-full overflow-x-auto justify-start bg-transparent border-b border-gray-200 rounded-none h-auto p-0 gap-0">
          <TabsTrigger 
            value="description" 
            className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-brand-600 data-[state=active]:text-brand-600 border-b-2 border-transparent pb-3 pt-3 px-3 sm:px-6 rounded-none shrink-0 font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Description
          </TabsTrigger>
          <TabsTrigger 
            value="specifications"
            className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-brand-600 data-[state=active]:text-brand-600 border-b-2 border-transparent pb-3 pt-3 px-3 sm:px-6 rounded-none shrink-0 font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Specifications
          </TabsTrigger>
          <TabsTrigger 
            value="branding"
            className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-brand-600 data-[state=active]:text-brand-600 border-b-2 border-transparent pb-3 pt-3 px-3 sm:px-6 rounded-none shrink-0 font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Branding Areas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="description" className="mt-8 space-y-8">
          <div>
            <h2 className="text-2xl font-bold mb-6 text-gray-900">Product Description</h2>
            <p className="text-gray-600 leading-relaxed text-base">
              {description.text}
            </p>
          </div>

          <div>
            <h3 className="text-xl font-bold mb-4 text-gray-900">Key Features</h3>
            <ul className="space-y-3">
              {description.features.map((feature, index) => (
                <li key={index} className="flex items-start gap-3">
                  <div className="w-1 h-1 bg-gray-800 rounded-full mt-2.5 flex-shrink-0" />
                  <span className="text-gray-600 text-base leading-relaxed">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="specifications" className="mt-8">
          <h2 className="text-2xl font-bold mb-8 text-black">Specifications</h2>
          <div className="space-y-6">
            {Object.entries(specifications).map(([key, value]) => (
              <div key={key} className="flex items-start gap-4">
                <span className="flex-1 text-black font-medium text-base text-left">
                  {key === 'countryOfOrigin' ? 'Country of Origin' : key.charAt(0).toUpperCase() + key.slice(1)}
                </span>
                <span className="flex-[7] text-gray-600 text-base text-left">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="branding" className="mt-8">
          <h2 className="text-2xl font-bold mb-8 text-black">Branding Areas</h2>
          <div className="space-y-6">
            {Object.entries(brandingAreas).map(([area, description]) => (
              <div key={area} className="flex items-start gap-4">
                <span className="flex-1 text-black font-medium text-base text-left capitalize">
                  {area}
                </span>
                <span className="flex-[7] text-gray-600 text-base text-left">
                  {description}
                </span>
              </div>
            ))}
          </div>
          
          <div className="mt-8 p-6 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-3 text-gray-900">Customization Options</h3>
            <div className="space-y-2 text-sm text-gray-600">
              <p>• Screen printing, embossing, and laser engraving available</p>
              <p>• Full-color digital printing for complex designs</p>
              <p>• Minimum order quantity: 50 pieces for custom branding</p>
              <p>• Setup fee applies for new branding designs</p>
              <p>• Contact our design team for artwork specifications</p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
