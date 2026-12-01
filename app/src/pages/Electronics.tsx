import Navigation from "@/components/Navigation";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";
import { useState } from "react";
import { Helmet } from "react-helmet-async";

const Electronics = () => {
  const [filters, setFilters] = useState({
    priceMin: "",
    priceMax: "",
    categories: [],
    sortBy: "default"
  });

  const electronicsProducts = [
    {
      id: 1,
      name: "Wireless Bluetooth Headphones",
      price: 2499,
      image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop",
      category: "Audio"
    },
    {
      id: 2,
      name: "Power Bank 10000mAh",
      price: 1299,
      image: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=400&h=400&fit=crop",
      category: "Chargers"
    },
    {
      id: 3,
      name: "Wireless Mouse",
      price: 899,
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=400&fit=crop",
      category: "Accessories"
    },
    {
      id: 4,
      name: "USB Flash Drive 32GB",
      price: 599,
      image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=400&fit=crop",
      category: "Storage"
    }
  ];

  const categories = [
    { id: "audio", label: "Audio" },
    { id: "chargers", label: "Chargers" },
    { id: "accessories", label: "Accessories" },
    { id: "storage", label: "Storage" }
  ];

  return (
    <>
      <Helmet>
        <title>Electronics - Corporate Tech Gadgets | CorporateGifts Pro</title>
        <meta name="description" content="Latest tech gadgets, accessories, and electronic devices for modern professionals. Premium corporate electronics gifts with custom branding options." />
        <meta name="keywords" content="corporate electronics, tech gadgets, business electronics, promotional tech, wireless headphones, power banks, corporate tech gifts" />
        <meta property="og:title" content="Electronics - Corporate Tech Gadgets" />
        <meta property="og:description" content="Latest tech gadgets and electronic devices for modern professionals" />
        <link rel="canonical" href="/electronics" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Electronics</h1>
            <p className="text-sm md:text-base lg:text-lg text-gray-600">Latest tech gadgets and electronic devices for modern professionals</p>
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
                products={electronicsProducts} 
                filters={filters}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Electronics;
