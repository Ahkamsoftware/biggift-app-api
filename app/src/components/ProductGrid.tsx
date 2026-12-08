import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingBag } from "lucide-react";
import { useDispatch } from "react-redux";
import { addToCart } from "@/lib/features/cartSlice";
import { useToast } from "@/hooks/use-toast";
import Product360Viewer from "./Product360Viewer";

interface Product {
  id: number;
  name: string;
  price: number;
  image: string;
  category: string;
}

interface Filters {
  priceMin: string;
  priceMax: string;
  categories: string[];
  sortBy: string;
}

interface ProductGridProps {
  products: Product[];
  filters: Filters;
}

const ProductGrid = ({ products, filters }: ProductGridProps) => {
  console.log('ProductGrid rendering');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [is360ViewOpen, setIs360ViewOpen] = useState(false);
  
  const dispatch = useDispatch();
  const { toast } = useToast();

  const filteredProducts = products.filter(product => {
    const minPrice = filters.priceMin ? parseInt(filters.priceMin) : 0;
    const maxPrice = filters.priceMax ? parseInt(filters.priceMax) : Infinity;
    
    const priceMatch = product.price >= minPrice && product.price <= maxPrice;
    const categoryMatch = filters.categories.length === 0 || 
      filters.categories.some(cat => product.category.toLowerCase().includes(cat));
    
    return priceMatch && categoryMatch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (filters.sortBy) {
      case 'price-low':
        return a.price - b.price;
      case 'price-high':
        return b.price - a.price;
      case 'name':
        return a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });

  const handleImageClick = (product: Product) => {
    setSelectedProduct(product);
    setIs360ViewOpen(true);
  };

  const close360View = () => {
    setIs360ViewOpen(false);
    setSelectedProduct(null);
  };

  const handleAddToCart = (product: Product) => {
    console.log('handleAddToCart called with:', product);
    dispatch(addToCart({
      product: {
        id: product.id,
        name: product.name,
        type: 'product',
        price: product.price,
        category: product.category,
        brand: 'BIGGIFT',
        gender: 'Unisex',
        sleeve: 'None',
        color: 'Default',
        stock: true,
        image: product.image,
        customizationFee: 0,
        views: ['front'],
        images: { front: product.image }
      }
    }));
    toast({
      title: "Added to Cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <p className="text-gray-600">{sortedProducts.length} products found</p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">SORT BY :</span>
          <Select 
            value={filters.sortBy} 
            onValueChange={(value) => {
              console.log('Sort changed to:', value);
            }}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Default" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">Default</SelectItem>
              <SelectItem value="price-low">Price: Low to High</SelectItem>
              <SelectItem value="price-high">Price: High to Low</SelectItem>
              <SelectItem value="name">Name: A to Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {sortedProducts.map((product) => (
          <Card key={product.id} className="group hover:shadow-lg transition-shadow">
            <div className="aspect-square overflow-hidden relative">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                onClick={() => handleImageClick(product)}
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <span className="text-white font-semibold bg-black/50 px-3 py-1 rounded-full text-sm">
                  Click for 360° View
                </span>
              </div>
            </div>
            <CardContent className="p-4">
              <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
                {product.name}
              </h3>
              <p className="text-lg font-bold text-gray-900 mb-3">
                ₹ {product.price.toFixed(2)}
              </p>
              <Button 
                className="w-full bg-brand-600 hover:bg-brand-700 text-white"
                onClick={() => handleAddToCart(product)}
              >
                <ShoppingBag className="h-4 w-4 mr-2" />
                Add To Cart
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {sortedProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No products found matching your criteria.</p>
        </div>
      )}

      {/* 360 Degree Viewer Modal */}
      <Product360Viewer
        isOpen={is360ViewOpen}
        onClose={close360View}
        productName={selectedProduct?.name || ""}
        productImage={selectedProduct?.image || ""}
      />
    </div>
  );
};

export default ProductGrid;
