
import { Link, useLocation } from "react-router-dom";
import { ShoppingCart, ChevronDown, ChevronRight, Shirt } from "lucide-react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/lib/store";
import { fetchPublicCategories } from "@/lib/features/categoriesSlice";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import CartSidebar from "./CartSidebar";

const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const dispatch = useDispatch<AppDispatch>();
  const { detailedCategories } = useSelector((state: RootState) => state.categories);
  const [activeCategory, setActiveCategory] = useState<any>(null);

  useEffect(() => {
    dispatch(fetchPublicCategories());
  }, [dispatch]);

  // Make sure we have an active category set initially for the desktop hover menu
  useEffect(() => {
    if (detailedCategories.length > 0 && !activeCategory) {
      setActiveCategory(detailedCategories[0]);
    }
  }, [detailedCategories, activeCategory]);

  const sourceCategories = [
    { name: "Catalogue", path: "/catalogue" },
    { name: "Blog", path: "/blog" },
    { name: "Case Studies", path: "/case-studies" },
  ];

  const loginOptions = [
    { name: "User Login", path: "/login/normal" },
    { name: "Admin Login", path: "/login/admin" },
    { name: "Client Admin Login", path: "/login/client-admin" },
  ];

  return (
    <nav className="bg-white shadow-sm border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <div className="h-10 w-auto flex items-center">
              <img
                src="/lovable-uploads/0cbd2354-fcec-42dd-9018-4a574a4b908b.png"
                alt="BigGift Logo"
                className="h-full w-auto max-w-[150px] object-contain"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fallback = document.createElement('span');
                  fallback.textContent = 'BigGift';
                  fallback.className = 'text-xl font-bold text-brand-600';
                  e.currentTarget.parentNode?.appendChild(fallback);
                }}
              />
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            <Link
              to="/"
              className={`px-3 py-2 text-sm font-medium transition-colors ${isActive("/")
                  ? "text-brand-600"
                  : "text-gray-700 hover:text-brand-600"
                }`}
            >
              Home
            </Link>

            {/* Products Dropdown - Mega Menu */}
            <div className="relative group">
              <button className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-600 transition-colors">
                Products
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
              
              {/* Mega Menu Container */}
              <div className="absolute left-0 mt-2 w-[600px] bg-white rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 border overflow-hidden">
                <div className="flex h-[400px]">
                  {/* Left Pane - Categories */}
                  <div className="w-1/2 bg-gray-50 border-r py-4 flex flex-col">
                    <div className="px-6 pb-4 border-b flex items-center font-bold text-gray-900">
                      <Shirt className="w-5 h-5 mr-2 text-brand-600" /> All Categories
                    </div>
                    <div className="overflow-y-auto flex-1 py-2 px-3">
                      {detailedCategories.map((category) => (
                        <div
                          key={category.id}
                          onMouseEnter={() => setActiveCategory(category)}
                          className={`flex items-center justify-between px-4 py-3 mb-1 rounded-md cursor-pointer transition-colors ${
                            activeCategory?.id === category.id
                              ? "bg-brand-600 text-white"
                              : "text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          <span className="font-medium text-sm">{category.name}</span>
                          <ChevronRight className="w-4 h-4" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Pane - Subcategories */}
                  <div className="w-1/2 bg-white p-6 overflow-y-auto">
                    {activeCategory && (
                      <>
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{activeCategory.name}</h3>
                        <p className="text-sm text-gray-500 mb-6 border-b pb-4">Choose from our collection</p>
                        
                        <div className="space-y-4">
                          {activeCategory.subcategories?.map((sub: any) => (
                            <Link
                              key={sub.id}
                              to={`/products?category=${activeCategory.slug}&subcategory=${sub.slug}`}
                              className="block text-sm font-semibold text-gray-700 hover:text-brand-600 transition-colors"
                            >
                              {sub.name}
                            </Link>
                          ))}
                          {(!activeCategory.subcategories || activeCategory.subcategories.length === 0) && (
                            <p className="text-sm text-gray-400">No subcategories available.</p>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sources Dropdown */}
            <div className="relative group">
              <button className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-600 transition-colors">
                Sources
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  {sourceCategories.map((category) => (
                    <Link
                      key={category.path}
                      to={category.path}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-brand-600 transition-colors"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <Link
              to="/brand-store"
              className={`px-3 py-2 text-sm font-medium transition-colors ${isActive("/brand-store")
                  ? "text-brand-600"
                  : "text-gray-700 hover:text-brand-600"
                }`}
            >
              Brand Store
            </Link>

            <Link
              to="/themes"
              className={`px-3 py-2 text-sm font-medium transition-colors ${isActive("/themes")
                  ? "text-brand-600"
                  : "text-gray-700 hover:text-brand-600"
                }`}
            >
              Themes
            </Link>

            <Link
              to="/about-us"
              className={`px-3 py-2 text-sm font-medium transition-colors ${isActive("/about-us")
                  ? "text-brand-600"
                  : "text-gray-700 hover:text-brand-600"
                }`}
            >
              About Us
            </Link>

            {/* Login Dropdown */}
            <div className="relative group">
              <button className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-600 transition-colors">
                Login
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
              <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  {loginOptions.map((option) => (
                    <Link
                      key={option.path}
                      to={option.path}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-brand-600 transition-colors"
                    >
                      {option.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Cart */}
            <CartSidebar />
          </div>

          {/* Mobile menu button and cart */}
          <div className="lg:hidden flex items-center space-x-4">
            <CartSidebar />
            <button
              onClick={toggleMenu}
              className="p-2 rounded-md text-gray-700 hover:text-brand-600 hover:bg-gray-50"
            >
              <div className="w-6 h-6 flex flex-col justify-center items-center">
                <span className={`block h-0.5 w-6 bg-current transform transition duration-300 ease-in-out ${isMenuOpen ? 'rotate-45 translate-y-1.5' : ''}`} />
                <span className={`block h-0.5 w-6 bg-current transform transition duration-300 ease-in-out ${isMenuOpen ? 'opacity-0' : 'my-1'}`} />
                <span className={`block h-0.5 w-6 bg-current transform transition duration-300 ease-in-out ${isMenuOpen ? '-rotate-45 -translate-y-1.5' : ''}`} />
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="lg:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-gray-50">
              <Link
                to="/"
                onClick={toggleMenu}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive("/")
                    ? "text-brand-600 bg-brand-50"
                    : "text-gray-700 hover:text-brand-600 hover:bg-white"
                  }`}
              >
                Home
              </Link>

              {/* Mobile Products Section */}
              <div className="px-3 py-2">
                <div className="text-gray-900 font-medium text-sm mb-2">Products</div>
                <div className="pl-4 space-y-3">
                  {detailedCategories.map((category) => (
                    <div key={category.id} className="space-y-1">
                      <div className="text-sm font-semibold text-gray-800">{category.name}</div>
                      <div className="pl-3 space-y-1">
                        {category.subcategories?.map((sub: any) => (
                          <Link
                            key={sub.id}
                            to={`/products?category=${category.slug}&subcategory=${sub.slug}`}
                            onClick={toggleMenu}
                            className="block py-1 text-xs text-gray-600 hover:text-brand-600 transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Mobile Sources Section */}
              <div className="px-3 py-2">
                <div className="text-gray-900 font-medium text-sm mb-2">Sources</div>
                <div className="pl-4 space-y-1">
                  {sourceCategories.map((category) => (
                    <Link
                      key={category.path}
                      to={category.path}
                      onClick={toggleMenu}
                      className="block px-3 py-2 rounded-md text-xs text-gray-700 hover:text-brand-600 hover:bg-white transition-colors"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                to="/brand-store"
                onClick={toggleMenu}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive("/brand-store")
                    ? "text-brand-600 bg-brand-50"
                    : "text-gray-700 hover:text-brand-600 hover:bg-white"
                  }`}
              >
                Brand Store
              </Link>

              <Link
                to="/themes"
                onClick={toggleMenu}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive("/themes")
                    ? "text-brand-600 bg-brand-50"
                    : "text-gray-700 hover:text-brand-600 hover:bg-white"
                  }`}
              >
                Themes
              </Link>

              <Link
                to="/about-us"
                onClick={toggleMenu}
                className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive("/about-us")
                    ? "text-brand-600 bg-brand-50"
                    : "text-gray-700 hover:text-brand-600 hover:bg-white"
                  }`}
              >
                About Us
              </Link>

              {/* Mobile Login Section */}
              <div className="px-3 py-2">
                <div className="text-gray-900 font-medium text-sm mb-2">Login</div>
                <div className="pl-4 space-y-1">
                  {loginOptions.map((option) => (
                    <Link
                      key={option.path}
                      to={option.path}
                      onClick={toggleMenu}
                      className="block px-3 py-2 rounded-md text-xs text-gray-700 hover:text-brand-600 hover:bg-white transition-colors"
                    >
                      {option.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;
