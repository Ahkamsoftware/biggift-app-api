
import Navigation from "@/components/Navigation";
import CategoryCard from "@/components/CategoryCard";
import { Shirt, Smartphone, ShoppingBag, Coffee, Users, Award, Truck, Star, Gift, CheckCircle, Clock, Palette, Package, Headphones, Shield } from "lucide-react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar/Navbar";
import MainButton from "@/components/MainButton";
import { useSelector } from "react-redux";
import { RootState } from "@/lib/store";


const Index = () => {
  const categories = [
    {
      title: "Apparels",
      description: "Professional corporate clothing, uniforms, and branded apparel for your team.",
      icon: Shirt,
      image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=300&fit=crop",
      link: "/apparels"
    },
    {
      title: "Electronics",
      description: "Latest tech gadgets, accessories, and electronic devices for modern professionals.",
      icon: Smartphone,
      image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop",
      link: "/electronics"
    },
    {
      title: "Bags",
      description: "Premium bags, briefcases, and travel accessories for business professionals.",
      icon: ShoppingBag,
      image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&h=300&fit=crop",
      link: "/bags"
    },
    {
      title: "Drinkware",
      description: "Custom mugs, bottles, and drinkware solutions for office and promotional use.",
      icon: Coffee,
      image: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=300&fit=crop",
      link: "/drinkware"
    },
    {
      title: "Welcome Kits",
      description: "Comprehensive welcome packages and gift sets for new employees and clients.",
      icon: Gift,
      image: "https://images.unsplash.com/photo-1527576539890-dfa815648363?w=400&h=300&fit=crop",
      link: "/welcome-kits"
    }
  ];

  const { publicCategories = [] } = useSelector(
    (state: RootState) => state.categories ?? { publicCategories: [] }
  );

  const displayCategories = publicCategories.slice(0, 5).map((cat) => ({
    title: cat.name,
    description: cat.description || `Explore our collection of premium ${cat.name}.`,
    icon: Package, // Fallback icon since API doesn't provide one
    image: cat.image_url || "https://placehold.co/400x300?text=No+Image",
    link: `/products?category=${encodeURIComponent(cat.name)}`,
  }));

  const finalCategories = displayCategories.length > 0 ? displayCategories : categories.slice(0, 5);

  return (
    <>
      <Helmet>
        <title>BIGGIFT - Premium Corporate Gifts & Business Solutions</title>
        <meta name="description" content="Professional corporate gifts, custom branded merchandise, and business gift solutions. Strengthen your business relationships with premium quality gifts." />
        <meta name="keywords" content="corporate gifts, business gifts, branded merchandise, promotional products, custom gifts, employee gifts, client gifts" />
        <meta property="og:title" content="BIGGIFT - Premium Corporate Gifts" />
        <meta property="og:description" content="Professional corporate gifts, custom branded merchandise, and business gift solutions." />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href="/" />
      </Helmet>

      <div className="min-h-screen bg-gray-50">
        {/* <Navigation /> */}
        <Navbar />

        {/* Hero Section */}
        <section className="relative bg-white overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-16">
            {/* Top Brand Badge */}
            <div className="flex justify-between items-center mb-6">

              <div className="inline-flex items-center px-4 py-2 rounded-full text-sm bg-brand-50 text-brand-600 border border-brand-100">
                <Gift className="w-4 h-4 mr-2" />
                Corporate Gifting Made Simple ✨
              </div>
              <div className="hidden md:flex space-x-2">
                <div className="w-6 h-6 bg-blue-100 rounded-full"></div>
                <div className="w-6 h-6 bg-green-100 rounded-full"></div>
                <div className="w-6 h-6 bg-yellow-100 rounded-full"></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
              {/* Left Content */}
              <div className="text-left">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
                  ✨ Premium Custom{" "}
                  <span className="text-brand-600">Corporate Gifts</span>
                </h1>

                <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                  Transform your corporate relationships with personalized, high-quality branded merchandise.
                  From employee appreciation to client gifts, we make gifting effortless.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 mb-12">
                  <MainButton
                    to="/contact"
                    label="Request Brand Store"
                    icon={Gift}
                  />
                  <Link
                    to="/products"
                    className="inline-flex items-center justify-center px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:border-brand-600 hover:text-brand-600 transition-colors"
                  >
                    <Package className="w-5 h-5 mr-2" />
                    Explore Catalogue
                  </Link>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="text-left">
                    <div className="flex items-center mb-2">
                      <Users className="w-5 h-5 text-success-600 mr-2" />
                      <span className="text-2xl font-bold text-gray-900">500+</span>
                    </div>
                    <p className="text-sm text-gray-600">Happy Clients</p>
                  </div>
                  <div className="text-left">
                    <div className="flex items-center mb-2">
                      <Gift className="w-5 h-5 text-yellow-600 mr-2" />
                      <span className="text-2xl font-bold text-gray-900">10K+</span>
                    </div>
                    <p className="text-sm text-gray-600">Products Delivered</p>
                  </div>
                  <div className="text-left">
                    <div className="flex items-center mb-2">
                      <CheckCircle className="w-5 h-5 text-success-600 mr-2" />
                      <span className="text-2xl font-bold text-gray-900">10K+</span>
                    </div>
                    <p className="text-sm text-gray-600">Satisfaction Rate</p>
                  </div>
                  <div className="text-left">
                    <div className="flex items-center mb-2">
                      <Star className="w-5 h-5 text-yellow-600 mr-2" />
                      <span className="text-2xl font-bold text-gray-900">4.9/5</span>
                    </div>
                    <p className="text-sm text-gray-600">Rating</p>
                    <p className="text-xs text-gray-500">Fast Delivery</p>
                  </div>
                </div>
              </div>

              {/* Right Content - Hero Image */}
              <div className="relative">
                <div className="relative">
                  <img
                    src="/lovable-uploads/dfd9fa59-a6fd-46e0-aadb-1e945425eb44.png"
                    alt="Premium Corporate Gifts"
                    className="w-full h-auto rounded-lg"
                  />
                  {/* Floating elements */}
                  <div className="absolute -top-4 -right-4 bg-white rounded-lg shadow-lg p-3">
                    <div className="flex items-center text-success-600">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      <span className="font-semibold text-sm">Order Confirmed</span>
                    </div>
                    <p className="text-xs text-gray-500">Just Now</p>
                  </div>
                  <div className="absolute top-1/2 -left-4 bg-brand-600 text-white rounded-lg p-3">
                    <div className="text-center">
                      <div className="text-xl font-bold">24h</div>
                      <div className="text-xs">Fast Delivery</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Our Product Categories
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Discover our extensive range of corporate gifts designed to impress clients and motivate employees.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
              {finalCategories.map((category, index) => (
                <CategoryCard
                  key={index}
                  title={category.title}
                  description={category.description}
                  icon={category.icon || Package}
                  image={category.image}
                  link={category.link}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose BIGGIFT Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
                Why Choose BIGGIFT?
              </h2>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
                We make corporate gifting simple, reliable, and impactful. Here's what sets us apart from the competition.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Quality Assured */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Quality Assured</h3>
                <p className="text-gray-600 leading-relaxed">
                  Premium products with rigorous quality checks and international standards compliance.
                </p>
              </div>

              {/* Fast Delivery */}
              <div className="bg-gradient-to-br from-success-50 to-success-100 border border-success-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-success-600 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Clock className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Fast Delivery</h3>
                <p className="text-gray-600 leading-relaxed">
                  Express shipping options and on-time delivery guaranteed for urgent requirements.
                </p>
              </div>

              {/* Custom Branding */}
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Palette className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Custom Branding</h3>
                <p className="text-gray-600 leading-relaxed">
                  Professional design services and unlimited customization options for your brand requirements.
                </p>
              </div>

              {/* Bulk Orders */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Package className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Bulk Orders</h3>
                <p className="text-gray-600 leading-relaxed">
                  Competitive pricing for large quantities with flexible payment terms.
                </p>
              </div>

              {/* 24/7 Support */}
              <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 border border-cyan-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Headphones className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">24/7 Support</h3>
                <p className="text-gray-600 leading-relaxed">
                  Dedicated account managers and round-the-clock customer support.
                </p>
              </div>

              {/* Trusted Partner */}
              <div className="bg-gradient-to-br from-pink-50 to-pink-100 border border-pink-200 rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                <div className="w-16 h-16 bg-pink-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Star className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Trusted Partner</h3>
                <p className="text-gray-600 leading-relaxed">
                  ISO certified processes and trusted by Fortune 500 companies worldwide.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-gray-100 py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
              Ready to get started?
            </h2>
            <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Join 500+ companies who trust BIGGIFT for their corporate gifting needs.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-8 py-4 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 transition-colors text-lg"
              >
                Get Quote
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center justify-center px-8 py-4 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:border-brand-600 hover:text-brand-600 transition-colors text-lg"
              >
                View Catalog
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-800 text-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <p className="text-gray-400 text-lg">
                © 2024 BIGGIFT. All rights reserved.
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
};

export default Index;
