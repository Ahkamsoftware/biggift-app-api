import Navigation from "@/components/Navigation";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";
import { useState } from "react";
import { Helmet } from "react-helmet-async";

const Apparels = () => {
  const [filters, setFilters] = useState({
    priceMin: "",
    priceMax: "",
    categories: [],
    sortBy: "default"
  });

  const apparelProducts = [
    {
      id: 1,
      name: "Premium Corporate Shirt",
      price: 1299,
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop",
      category: "Shirts"
    },
    {
      id: 2,
      name: "Executive Polo T-Shirt",
      price: 899,
      image: "https://images.unsplash.com/photo-1503341338985-95d90909b9c1?w=400&h=400&fit=crop",
      category: "T-Shirts"
    },
    {
      id: 3,
      name: "Corporate Blazer",
      price: 3499,
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
      category: "Blazers"
    },
    {
      id: 4,
      name: "Business Casual Jacket",
      price: 2799,
      image: "https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=400&h=400&fit=crop",
      category: "Jackets"
    }
  ];

  const categories = [
    { id: "shirts", label: "Shirts" },
    { id: "tshirts", label: "T-Shirts" },
    { id: "blazers", label: "Blazers" },
    { id: "jackets", label: "Jackets" },
    { id: "trousers", label: "Trousers" },
    { id: "uniforms", label: "Uniforms" }
  ];

  return (
    <>
      <Helmet>
        <title>Apparels - Corporate Clothing & Uniforms | CorporateGifts Pro</title>
        <meta name="description" content="Professional corporate clothing, uniforms, and branded apparel for your team. Custom corporate shirts, blazers, and business attire." />
        <meta name="keywords" content="corporate apparel, business clothing, custom uniforms, branded shirts, corporate blazers, professional attire, company uniforms" />
        <meta property="og:title" content="Apparels - Corporate Clothing & Uniforms" />
        <meta property="og:description" content="Professional corporate clothing and uniforms for your team" />
        <link rel="canonical" href="/apparels" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Apparels</h1>
            <p className="text-sm md:text-base lg:text-lg text-gray-600">Professional corporate clothing and uniforms for your team</p>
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
                products={apparelProducts} 
                filters={filters}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Apparels;
