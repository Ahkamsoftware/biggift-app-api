import React from 'react';
import { ShoppingCart, ChevronDown, User } from 'lucide-react';
import { useSelector } from 'react-redux';
import { RootState } from '@/lib/store';
import { brandConfig } from '@/config/brandConfig';

const Header: React.FC = () => {
  const { totalItems } = useSelector((state: RootState) => state.cartSub);

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <img src={brandConfig.logo} alt={brandConfig.logoAlt} className="h-8 w-auto" />
          </div>

          {/* Navigation Menu */}
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#" className="text-gray-700 hover:text-brand-600 transition-colors font-medium">Home</a>
            <div className="relative group">
              <button className="flex items-center text-brand-600 hover:text-brand-600 transition-colors font-medium">
                Products
                <ChevronDown className="ml-1 w-4 h-4" />
              </button>
            </div>
            <div className="relative group">
              <button className="flex items-center text-gray-700 hover:text-brand-600 transition-colors font-medium">
                Sources
                <ChevronDown className="ml-1 w-4 h-4" />
              </button>
            </div>
            <a href="#" className="text-gray-700 hover:text-brand-600 transition-colors font-medium">Brand Store</a>
            <a href="#" className="text-gray-700 hover:text-brand-600 transition-colors font-medium">Themes</a>
            <a href="#" className="text-gray-700 hover:text-brand-600 transition-colors font-medium">About Us</a>
          </nav>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-6">
            <button className="flex items-center text-gray-700 hover:text-brand-600 transition-colors font-medium">
              <User className="w-4 h-4 mr-1" />
              Login
              <ChevronDown className="ml-1 w-4 h-4" />
            </button>
            
            <button className="relative flex items-center text-gray-700 hover:text-brand-600 transition-colors">
              <ShoppingCart className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-brand-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;