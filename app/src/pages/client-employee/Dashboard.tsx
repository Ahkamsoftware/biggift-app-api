import { ThemeToggle } from '@/theme/ThemeToggle';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, ShoppingBag, User, Wallet, History, CreditCard, ChevronRight } from 'lucide-react';
import Footer from '@/components/screens/Home/Footer';
import { Input } from '@/components/ui/input';

const ClientEmployeeDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center gap-4">
          {/* Logo Section */}
          <div className="flex items-center gap-4">
            <img src="/lovable-uploads/corp.png" alt="Oracle" className="h-6 sm:h-8 object-contain" />
            <div className="h-8 w-px bg-gray-300 mx-2 hidden sm:block"></div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-800 hidden sm:block tracking-wide">
              BIGGY <span className="text-gray-500 font-normal">BRAND STORE</span>
            </h1>
          </div>

          {/* Search and Profile */}
          <div className="flex items-center gap-4 flex-1 justify-end">
            <div className="relative max-w-md w-full hidden md:block">
              <Input
                type="text"
                placeholder="Search Products" className="pl-10 pr-4 bg-gray-50 rounded-lg"
              />
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            </div>

            <ThemeToggle />
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-10 h-10 bg-brand-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
                J
              </div>
              <div className="hidden lg:block text-sm">
                <div className="font-semibold text-gray-900">John Smith</div>
                <div className="text-xs text-gray-500">Oracle India</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Hero Section */}
        <div className="w-full h-48 sm:h-64 md:h-80 rounded-2xl overflow-hidden mb-8 shadow-lg relative bg-gray-900">
          <img
            src="https://images.unsplash.com/photo-1556761175-4b46a572b786?q=80&w=1974&auto=format&fit=crop"
            alt="Corporate Meeting"
            className="w-full h-full object-cover opacity-90 hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

          {/* Left Sidebar */}
          <div className="lg:col-span-1 space-y-6">

            {/* Wallet Card */}
            <Card interactive className="group bg-brand-600 text-white p-6 rounded-2xl shadow-lg border-none overflow-hidden relative stagger-item">
              <div className="absolute top-0 right-0 p-4 opacity-10 transition-transform duration-500 ease-out-soft group-hover:rotate-12 group-hover:scale-110">
                <Wallet size={100} />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Biggy Wallet</h2>
                    <p className="text-xs text-white/80">Digital Vouchers</p>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="text-4xl font-bold mb-1">2,500</div>
                  <p className="text-sm font-medium opacity-90">Points</p>
                  <p className="text-xs mt-1 text-white/70">₹2,500 equivalent (1 Point = ₹1)</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    className="bg-white text-brand-600 hover:bg-gray-100 dark:bg-[#ffffff] dark:hover:bg-[#f3f4f6] font-semibold border-none rounded-lg h-9 text-xs"
                    onClick={() => navigate('/client-employee/wallet')}
                  >
                    Top Up
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-white/20 text-white border-white/40 hover:bg-white/30 dark:bg-[rgb(255_255_255/0.2)] dark:text-[#ffffff] dark:border-[rgb(255_255_255/0.4)] dark:hover:bg-[rgb(255_255_255/0.3)] backdrop-blur-sm h-9 text-xs"
                    onClick={() => navigate('/client-employee/transaction-history')}
                  >
                    History
                  </Button>
                </div>
              </div>
            </Card>

            {/* Quick Links */}
            <Card className="bg-white rounded-2xl p-2 shadow-sm border border-gray-100 stagger-item" style={{ ["--i" as string]: 1 }}>
              <div className="p-4 pb-2">
                <h3 className="font-bold text-gray-900 text-lg">Quick Links</h3>
              </div>
              <nav className="flex flex-col gap-1 p-2">
                {[
                  { icon: ShoppingBag, label: 'My Orders', path: '/client-employee/orders' },
                  { icon: User, label: 'Profile', path: '/client-employee/profile' },
                  { icon: Wallet, label: 'Wallet', path: '/client-employee/wallet' },
                  { icon: History, label: 'Transaction History', path: '/client-employee/transaction-history' },
                ].map((link, idx) => (
                  <button
                    key={idx}
                    onClick={() => navigate(link.path)}
                    className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 active:scale-[0.98] group transition-all duration-200 text-left w-full"
                  >
                    <div className="flex items-center gap-3 text-gray-600 group-hover:text-brand-600">
                      <link.icon size={18} />
                      <span className="text-sm font-medium">{link.label}</span>
                    </div>
                    <ChevronRight size={16} className="text-gray-300 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
              </nav>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Product Categories</h2>
              <p className="text-gray-500 text-sm mt-1">All products come pre-branded with your company logo.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Apparels',
                  products: 12,
                  image: '/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png',
                  desc: 'Luxury gifts for executive and high-value client relationships. Features premium fabrics.'
                },
                {
                  title: 'Electronics',
                  products: 15,
                  image: '/lovable-uploads/f418f720-5bf4-4a9d-8c98-5fec61db60d7.png',
                  desc: 'High-tech gadgets and accessories perfect for the modern professional workspace.'
                },
                {
                  title: 'Bags',
                  products: 8,
                  image: '/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png', // Fallback image if specific one missing
                  desc: 'Stylish and functional bags for travel, work, and every day commmute.'
                },
                {
                  title: 'Drinkware',
                  products: 12,
                  image: '/lovable-uploads/dfd9fa59-a6fd-46e0-aadb-1e945425eb44.png',
                  desc: 'Premium bottles, mugs and tumblers designed to keep beverages at the perfect temperature.'
                },
                {
                  title: 'Welcome Kits',
                  products: 5,
                  image: '/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png', // Fallback
                  desc: 'Curated sets of essentials to welcome new team members in style.'
                },
                {
                  title: 'Shoes',
                  products: 4,
                  image: '/lovable-uploads/f418f720-5bf4-4a9d-8c98-5fec61db60d7.png', // Fallback
                  desc: 'Comfortable and trendy footwear options for casual and corporate wear.'
                }
              ].map((category, index) => (
                <div
                  key={index}
                  style={{ ["--i" as string]: index + 2 }}
                  className="stagger-item interactive-card bg-white rounded-2xl border border-gray-100 overflow-hidden group cursor-pointer flex flex-col h-full"
                >
                  <div className="relative h-56 overflow-hidden bg-gray-100">
                    <img
                      src={category.image}
                      alt={category.title}
                      className="card-zoom w-full h-full object-cover"
                    />
                    <Badge className="absolute bottom-4 left-4 bg-brand-600 hover:bg-brand-700 text-white border-none px-3 py-1 shadow-md">
                      {category.products} Products
                    </Badge>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-brand-600 transition-colors">
                      {category.title}
                    </h3>
                    <p className="text-gray-500 text-sm mb-6 line-clamp-2 flex-1">
                      {category.desc}
                    </p>

                    <Button
                      gift="unwrap"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium h-10 rounded-xl shadow-sm hover:shadow-md"
                    >
                      Browse Products
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Contact Trigger (Visual only based on image) */}
      <div className="fixed left-0 top-1/2 -translate-y-1/2 bg-brand-600 text-white py-3 px-1 rounded-r-md writing-mode-vertical text-xs font-bold cursor-pointer hover:bg-brand-700 transition-colors shadow-lg z-40 hidden md:block" style={{ writingMode: 'vertical-rl' }}>
        Contact Us
      </div>
    </div>
  );
};

export default ClientEmployeeDashboard;
