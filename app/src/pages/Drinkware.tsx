import Navigation from "@/components/Navigation";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";
import { useState } from "react";
import { Helmet } from "react-helmet-async";

const Drinkware = () => {
  const [filters, setFilters] = useState({
    priceMin: "",
    priceMax: "",
    categories: [],
    sortBy: "default"
  });

  const drinkwareProducts = [
    {
      id: 1,
      name: "Stainless Steel Coffee Mug",
      price: 899,
      image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=400&fit=crop",
      category: "Mugs"
    },
    {
      id: 2,
      name: "Insulated Water Bottle",
      price: 1299,
      image: "https://images.unsplash.com/photo-1618160702438-9b02ab6515c9?w=400&h=400&fit=crop",
      category: "Bottles"
    },
    {
      id: 3,
      name: "Ceramic Tea Set",
      price: 2499,
      image: "https://images.unsplash.com/photo-1571741140327-619d6df6b43b?w=400&h=400&fit=crop",
      category: "Tea Sets"
    },
    {
      id: 4,
      name: "Glass Coffee Cups Set",
      price: 1599,
      image: "https://images.unsplash.com/photo-1511018421-e6fd91c30b88?w=400&h=400&fit=crop",
      category: "Coffee Cups"
    }
  ];

  const categories = [
    { id: "mugs", label: "Mugs" },
    { id: "bottles", label: "Bottles" },
    { id: "tea-sets", label: "Tea Sets" },
    { id: "coffee-cups", label: "Coffee Cups" },
    { id: "flasks", label: "Flasks" },
    { id: "tumblers", label: "Tumblers" }
  ];

  return (
    <>
      <Helmet>
        <title>Drinkware - Custom Mugs & Bottles | CorporateGifts Pro</title>
        <meta name="description" content="Custom mugs, bottles, and drinkware solutions for office and promotional use. Branded coffee mugs, water bottles, and corporate drinkware." />
        <meta name="keywords" content="corporate drinkware, custom mugs, branded bottles, promotional drinkware, office mugs, corporate coffee cups, water bottles" />
        <meta property="og:title" content="Drinkware - Custom Mugs & Bottles" />
        <meta property="og:description" content="Custom mugs, bottles, and drinkware solutions for office and promotional use" />
        <link rel="canonical" href="/drinkware" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Drinkware</h1>
            <p className="text-sm md:text-base lg:text-lg text-gray-600">Custom mugs, bottles, and drinkware solutions for office and promotional use</p>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 md:gap-8">
            <div className="lg:w-1/4">
              <ProductFilters 
                filters={filters} 
                setFilters={setFilters} 
                categories={categories}
              />
            </div>
            
            <div className="lg:w-3/4">
              <ProductGrid 
                products={drinkwareProducts} 
                filters={filters}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Drinkware;
