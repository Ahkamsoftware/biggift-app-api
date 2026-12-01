
import Navigation from "@/components/Navigation";
import ProductGrid from "@/components/ProductGrid";
import ProductFilters from "@/components/ProductFilters";
import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";

const WelcomeKits = () => {
  const [filters, setFilters] = useState({
    priceMin: "",
    priceMax: "",
    categories: [],
    sortBy: "default"
  });

  const welcomeKitsProducts = [
    {
      id: 1,
      name: "Executive Welcome Kit - Premium Leather Set",
      price: 4999,
      image: "https://images.unsplash.com/photo-1527576539890-dfa815648363?w=400&h=400&fit=crop",
      category: "Executive Kits"
    },
    {
      id: 2,
      name: "New Employee Starter Package",
      price: 2999,
      image: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=400&fit=crop",
      category: "Employee Kits"
    },
    {
      id: 3,
      name: "Corporate Welcome Gift Box",
      price: 3499,
      image: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=400&h=400&fit=crop",
      category: "Gift Boxes"
    },
    {
      id: 4,
      name: "Conference Welcome Bag with Essentials",
      price: 1999,
      image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=400&fit=crop",
      category: "Conference Kits"
    },
    {
      id: 5,
      name: "Branded Onboarding Kit - Tech Bundle",
      price: 3999,
      image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=400&fit=crop",
      category: "Tech Bundles"
    },
    {
      id: 6,
      name: "Client Appreciation Gift Set",
      price: 2499,
      image: "https://images.unsplash.com/photo-1607627000458-210e8d2bdb1d?w=400&h=400&fit=crop",
      category: "Client Gifts"
    },
    {
      id: 7,
      name: "Eco-Friendly Welcome Package",
      price: 2799,
      image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop",
      category: "Eco-Friendly"
    },
    {
      id: 8,
      name: "Luxury Corporate Gift Hamper",
      price: 5999,
      image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=400&fit=crop",
      category: "Luxury Hampers"
    },
    {
      id: 9,
      name: "Remote Work Welcome Kit",
      price: 3299,
      image: "https://images.unsplash.com/photo-1572021335469-31706a17aaef?w=400&h=400&fit=crop",
      category: "Remote Work"
    },
    {
      id: 10,
      name: "Wellness & Health Welcome Package",
      price: 2899,
      image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&h=400&fit=crop",
      category: "Wellness Kits"
    },
    {
      id: 11,
      name: "Personalized Welcome Gift Set",
      price: 3799,
      image: "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=400&fit=crop",
      category: "Personalized"
    },
    {
      id: 12,
      name: "Budget-Friendly Welcome Kit",
      price: 1499,
      image: "https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=400&fit=crop",
      category: "Budget Kits"
    }
  ];

  const categories = [
    { id: "executive-kits", label: "Executive Kits" },
    { id: "employee-kits", label: "Employee Kits" },
    { id: "gift-boxes", label: "Gift Boxes" },
    { id: "conference-kits", label: "Conference Kits" },
    { id: "tech-bundles", label: "Tech Bundles" },
    { id: "client-gifts", label: "Client Gifts" },
    { id: "eco-friendly", label: "Eco-Friendly" },
    { id: "luxury-hampers", label: "Luxury Hampers" },
    { id: "remote-work", label: "Remote Work" },
    { id: "wellness-kits", label: "Wellness Kits" },
    { id: "personalized", label: "Personalized" },
    { id: "budget-kits", label: "Budget Kits" }
  ];

  const scrollToProducts = () => {
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <Helmet>
        <title>Welcome Kits - Corporate Gift Sets & Onboarding Packages | CorporateGifts Pro</title>
        <meta name="description" content="Premium corporate welcome kits and gift sets for employees, clients, and business partners. Custom onboarding packages, executive gifts, and branded welcome boxes." />
        <meta name="keywords" content="welcome kits, corporate gifts, employee onboarding, client gifts, executive packages, branded gift sets, business welcome gifts, corporate hampers" />
        <meta property="og:title" content="Welcome Kits - Corporate Gift Sets & Onboarding Packages" />
        <meta property="og:description" content="Premium corporate welcome kits and gift sets for employees, clients, and business partners" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="/welcome-kits" />
        <link rel="canonical" href="/welcome-kits" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "Welcome Kits",
            "description": "Premium corporate welcome kits and gift sets",
            "url": "/welcome-kits",
            "mainEntity": {
              "@type": "ItemList",
              "numberOfItems": welcomeKitsProducts.length,
              "itemListElement": welcomeKitsProducts.map((product, index) => ({
                "@type": "Product",
                "position": index + 1,
                "name": product.name,
                "category": product.category,
                "offers": {
                  "@type": "Offer",
                  "price": product.price / 100,
                  "priceCurrency": "INR"
                }
              }))
            }
          })}
        </script>
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        <Navigation />
        
        {/* Hero Section */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-12 md:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">Welcome Kits & Corporate Gift Sets</h1>
              <p className="text-lg md:text-xl lg:text-2xl text-blue-100 mb-6">Make a lasting first impression with our premium welcome packages</p>
              <p className="text-base md:text-lg text-blue-200 max-w-3xl mx-auto mb-8">
                From employee onboarding to client appreciation, our curated welcome kits combine quality, 
                functionality, and brand impact to create memorable experiences for your recipients.
              </p>
              <Button 
                onClick={scrollToProducts}
                size="lg"
                className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-8 py-3"
              >
                VIEW ALL PRODUCTS
              </Button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
          {/* Features Section */}
          <div className="mb-8 md:mb-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              <div className="text-center p-6 bg-white rounded-lg shadow-sm">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Customizable Packages</h3>
                <p className="text-gray-600 text-sm">Tailor each welcome kit to match your brand and recipient needs</p>
              </div>
              <div className="text-center p-6 bg-white rounded-lg shadow-sm">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Premium Quality</h3>
                <p className="text-gray-600 text-sm">Carefully selected items that reflect your company's standards</p>
              </div>
              <div className="text-center p-6 bg-white rounded-lg shadow-sm">
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Ship</h3>
                <p className="text-gray-600 text-sm">Fast processing and delivery for your urgent requirements</p>
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div id="products-section" className="flex flex-col lg:flex-row gap-6 md:gap-8">
            <div className="lg:w-1/4">
              <ProductFilters 
                filters={filters} 
                setFilters={setFilters} 
                categories={categories}
              />
            </div>
            
            <div className="lg:w-3/4">
              <ProductGrid 
                products={welcomeKitsProducts} 
                filters={filters}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default WelcomeKits;
