// components/admin/ProductDetailsModal.tsx
import React from 'react';
import { X, Heart, Share2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Product {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  price: number;
  stock: number;
  orders: number;
  rating: number;
  status: string;
  image: string;
}

interface ProductDetailsModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
}

type TabType = 'description' | 'specifications' | 'branding';

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({
  open,
  onClose,
  product,
}) => {
  const [selectedColor, setSelectedColor] = React.useState('Black');
  const [selectedSize, setSelectedSize] = React.useState('S');
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(0);
  const [activeTab, setActiveTab] = React.useState<TabType>('specifications');

  if (!product) return null;

  // Different images for each thumbnail
  const images = [
    product.image,
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=400&h=400&fit=crop',
  ];

  const specifications = [
    { label: 'Material', value: 'Premium Cotton & Leather' },
    { label: 'Dimensions', value: '30cm x 20cm x 10cm' },
    { label: 'Weight', value: '800g' },
    { label: 'Brand', value: 'BIGGIFT' },
    { label: 'Country of Origin', value: 'India' },
  ];

  const originalPrice = Math.round(product.price * 1.2);
  const discount = Math.round(((originalPrice - product.price) / originalPrice) * 100);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent layout="sections" className="max-w-[1100px] p-0">
        {/* Header */}
        <div className="px-8 py-5 border-b bg-white shrink-0 pr-12">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Product Details</h2>
           
          </div>
        </div><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto">

        {/* Content */}
        <div className="  bg-white">
          <div className="grid grid-cols-[1fr,1.2fr] gap-10 px-8 pt-8 pb-6">
            {/* Left Column - Images */}
            <div className="space-y-4">
              {/* Main Image */}
              <div className="relative bg-gray-50 rounded-xl overflow-hidden" style={{ aspectRatio: '4/3' }}>
                {product.orders > 1000 && (
                  <Badge className="absolute top-4 left-4 bg-brand-600 text-white border-0 px-4 py-1.5 text-sm font-medium">
                    Bestseller
                  </Badge>
                )}
                <button aria-label="Toggle favourite" className="absolute top-4 right-4 w-11 h-11 bg-white rounded-full flex items-center justify-center hover:bg-gray-50 transition-colors shadow-md">
                  <Heart className="w-5 h-5 text-gray-600" />
                </button>
                <img
                  src={images[selectedImageIndex]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Thumbnail Images */}
              <div className="grid grid-cols-4 gap-3">
                {images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`relative bg-gray-50 rounded-lg overflow-hidden aspect-square border-2 transition-all ${
                      selectedImageIndex === index
                        ? 'border-brand-600 ring-2 ring-brand-100'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <img src={img} alt={`View ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column - Product Info */}
            <div className="space-y-6">
              {/* Product Title & SKU */}
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                  {product.name}
                </h1>
                <p className="text-base text-gray-500 font-medium">BGP-{product.id.padStart(3, '0')}</p>
              </div>

              {/* Price */}
              <div className="flex items-center gap-4">
                <p className="text-4xl font-bold text-gray-900">₹{product.price}</p>
                <p className="text-xl text-gray-400 line-through">₹{originalPrice}</p>
                <Badge className="bg-gray-800 text-white border-0 px-3 py-1 text-sm font-semibold">
                  {discount}% OFF
                </Badge>
                <button aria-label="Share" className="ml-auto p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <Share2 className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {/* Stock Status */}
              <div className="flex items-center gap-2 py-2">
                <div className="w-2.5 h-2.5 rounded-full bg-success-600"></div>
                <p className="text-sm text-success-600 font-semibold">
                  In Stock ({product.stock} available)
                </p>
              </div>

              {/* Color Selection */}
              <div>
                <p className="text-base font-semibold text-gray-900 mb-3">
                  Color: {selectedColor}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedColor('Black')}
                    className={`w-12 h-12 rounded-full bg-black border-2 transition-all ${
                      selectedColor === 'Black'
                        ? 'border-gray-900 ring-2 ring-offset-2 ring-gray-400'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  />
                  <button
                    onClick={() => setSelectedColor('White')}
                    className={`w-12 h-12 rounded-full bg-white border-2 transition-all ${
                      selectedColor === 'White'
                        ? 'border-gray-900 ring-2 ring-offset-2 ring-gray-400'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  />
                  <button
                    onClick={() => setSelectedColor('Pink')}
                    className={`w-12 h-12 rounded-full bg-pink-300 border-2 transition-all ${
                      selectedColor === 'Pink'
                        ? 'border-pink-600 ring-2 ring-offset-2 ring-pink-300'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  />
                </div>
              </div>

              {/* Size Selection */}
              <div>
                <p className="text-base font-semibold text-gray-900 mb-3">
                  Size: {selectedSize === 'S' ? 'Small' : selectedSize === 'M' ? 'Medium' : selectedSize === 'L' ? 'Large' : 'Extra Large'}
                </p>
                <div className="flex gap-3">
                  {['S', 'M', 'L', 'XL'].map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[56px] h-12 px-4 rounded-lg border-2 font-semibold text-base transition-all ${
                        selectedSize === size
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <Button className="w-full bg-brand-600 hover:bg-brand-700 text-white h-14 text-base font-semibold rounded-lg">
                Mark As Out Of Stock
              </Button>
            </div>
          </div>

          {/* Full Width Tabs Section */}
          
        </div>
      </div>
<div className="shrink-0 flex flex-wrap items-center justify-end gap-3 px-8 py-4 border-t bg-gray-50/70">
            <div className="px-8">
              {/* Tab Headers */}
              <div className="flex gap-0 border-b">
                <button
                  onClick={() => setActiveTab('description')}
                  className={`pb-4 pt-6 px-1 text-base font-medium transition-colors relative ${
                    activeTab === 'description'
                      ? 'text-brand-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Description
                  {activeTab === 'description' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600"></div>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('specifications')}
                  className={`pb-4 pt-6 px-6 text-base font-medium transition-colors relative ${
                    activeTab === 'specifications'
                      ? 'text-brand-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Specifications
                  {activeTab === 'specifications' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600"></div>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('branding')}
                  className={`pb-4 pt-6 px-6 text-base font-medium transition-colors relative ${
                    activeTab === 'branding'
                      ? 'text-brand-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Branding Areas
                  {activeTab === 'branding' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600"></div>
                  )}
                </button>
              </div>

              {/* Tab Content */}
              <div className="py-6 pb-8">
                {activeTab === 'specifications' && (
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">Specifications</h3>
                    <div className="space-y-0">
                      {specifications.map((spec, index) => (
                        <div
                          key={index}
                          className="flex justify-between py-4 border-b border-gray-100 last:border-0"
                        >
                          <p className="text-base font-medium text-gray-700">{spec.label}</p>
                          <p className="text-base text-gray-600">{spec.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === 'description' && (
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">Description</h3>
                    <p className="text-base text-gray-600 leading-relaxed">
                      {product.name} is a premium quality product designed for corporate gifting.
                      Made with high-quality materials and attention to detail, this product is
                      perfect for businesses looking to make a lasting impression. The product
                      features excellent craftsmanship and durability, making it an ideal choice
                      for promotional events and corporate gifts.
                    </p>
                  </div>
                )}

                {activeTab === 'branding' && (
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-5">Branding Areas</h3>
                    <p className="text-base text-gray-600 leading-relaxed mb-4">
                      Multiple branding options available including screen printing, embroidery,
                      and laser engraving. Contact us for custom branding requirements.
                    </p>
                    <ul className="space-y-2 text-base text-gray-600">
                      <li>• Screen Printing: Front and back</li>
                      <li>• Embroidery: Logo placement on chest area</li>
                      <li>• Laser Engraving: Available for metal components</li>
                      <li>• Heat Transfer: Full-color designs available</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div></DialogContent>
    </Dialog>
  );
};
