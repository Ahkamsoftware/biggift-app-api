import Navigation from "@/components/Navigation";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";
import { useState } from "react";
import { Helmet } from "react-helmet-async";

const Bags = () => {
  const [filters, setFilters] = useState({
    priceMin: "",
    priceMax: "",
    categories: [],
    sortBy: "default"
  });

  const bagsProducts = [
    {
      id: 1,
      name: "Executive Leather Briefcase",
      price: 4499,
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=400&fit=crop",
      category: "Briefcases"
    },
    {
      id: 2,
      name: "Business Laptop Bag",
      price: 2299,
      image: "https://images.unsplash.com/photo-1520367445158-6d4dcafb3345?w=400&h=400&fit=crop",
      category: "Laptop Bags"
    },
    {
      id: 3,
      name: "Travel Duffle Bag",
      price: 1899,
      image: "https://images.unsplash.com/photo-1563298723-dcfebaa392e3?w=400&h=400&fit=crop",
      category: "Travel Bags"
    },
    {
      id: 4,
      name: "Professional Backpack",
      price: 1599,
      image: "https://images.unsplash.com/photo-1581605405669-fcdf81165afa?w=400&h=400&fit=crop",
      category: "Backpacks"
    }
  ];

  const categories = [
    { id: "briefcases", label: "Briefcases" },
    { id: "laptop-bags", label: "Laptop Bags" },
    { id: "travel-bags", label: "Travel Bags" },
    { id: "backpacks", label: "Backpacks" },
    { id: "tote-bags", label: "Tote Bags" },
    { id: "messenger-bags", label: "Messenger Bags" }
  ];

  return (
    <>
      <Helmet>
        <title>Bags - Premium Business Bags & Briefcases | CorporateGifts Pro</title>
        <meta name="description" content="Premium bags, briefcases, and travel accessories for business professionals. Executive leather briefcases, laptop bags, and corporate travel gear." />
        <meta name="keywords" content="corporate bags, business briefcases, laptop bags, travel bags, executive bags, professional backpacks, conference bags" />
        <meta property="og:title" content="Bags - Premium Business Bags & Briefcases" />
        <meta property="og:description" content="Premium bags, briefcases, and travel accessories for business professionals" />
        <link rel="canonical" href="/bags" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          <div className="mb-6 md:mb-8">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Bags</h1>
            <p className="text-sm md:text-base lg:text-lg text-gray-600">Premium bags, briefcases, and travel accessories for business professionals</p>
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
                products={bagsProducts} 
                filters={filters}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Bags;
