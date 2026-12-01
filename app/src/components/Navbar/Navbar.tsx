
import React, { useEffect, useRef, useState } from "react";
import { useMenu } from "../../contexts/MenuContext";
import CategoriesDropdown from "./CategoriesDropdown";
import MobileDrawer from "./MobileDrawer";
import MenuList from "./MenuList";
import DropdownMenu from "./DropdownMenu";
import { FaShoppingCart, FaBars, FaChevronDown, FaUser, FaUserShield, FaUserTie, FaUserCircle } from "react-icons/fa";
import { useNavigate, useLocation } from "react-router-dom";
import cartIcon from "../../assets/images/cart-icon.svg"
import { brandConfig } from "@/config/brandConfig";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../../lib/store";
import { logout } from "../../lib/features/authenticationSlice";
import { fetchPublicCategories } from "../../lib/features/categoriesSlice";
import CartSidebar from "../CartSidebar";

const Navbar: React.FC = () => {
  const {
    showCategoryDropdown,
    showLoginDropdown,
    showSourcesDropdown,
    toggleCategoryDropdown,
    toggleLoginDropdown,
    toggleSourcesDropdown,
    toggleDrawer,
    closeAll,
    selectedSource,
  } = useMenu();

  const dispatch = useDispatch();
  const navRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  
  // Read auth state from Redux authenticationSlice
  const { user, normalUser, token } = useSelector((state: RootState) => state.authentication);
  const isAuthenticated = !!token || !!user || !!normalUser;

  const [userType, setUserType] = useState<'normal' | 'client-admin' | 'employee' | null>(null);
  const isActive = (path: string) => location.pathname.startsWith(path);

  // Glass effect activates when content scrolls behind
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        closeAll();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [closeAll]);

  useEffect(() => {
    dispatch(fetchPublicCategories());
  }, [dispatch]);

  const loginItems = [
    {
      label: "Normal user Login",
      icon: FaUser,
      active: false,
      onClick: () => { navigate("/login/normal"); closeAll(); },
      bgColor: "bg-red-500",
      textColor: "text-white"
    },
    {
      label: "Admin Login",
      icon: FaUser,
      active: false,
      onClick: () => { navigate("/login/admin"); closeAll(); },
    },
     {
      label: "Client Admin Login",
      icon: FaUserShield,
      active: false,
      onClick: () => { navigate("/login/client-admin"); closeAll(); },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
    {
      label: "Employee Login",
      icon: FaUserTie,
      active: false,
      onClick: () => { navigate("/login/employee"); closeAll(); },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
  ];

  // Profile menu items - shown when authenticated
  const profileItems = [
    {
      label: "My Profile",
      icon: FaUserCircle,
      active: false,
      onClick: () => { navigate("/profile"); closeAll(); },
      bgColor: "bg-red-500",
      textColor: "text-white"
    },
    {
      label: "My Orders",
      icon: FaUser,
      active: false,
      onClick: () => { navigate("/orders"); closeAll(); },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
    {
      label: "Logout",
      icon: FaUser,
      active: false,
      onClick: () => {
        dispatch(logout());
        localStorage.clear();
        setUserType(null);
        navigate("/");
        closeAll();
      },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
  ];

  const sourceItems = [
    {
      label: "Blog",
      active: selectedSource === "Blog",
      onClick: () => { navigate("/blog"); closeAll(); },
    },
    {
      label: "Case Studies",
      active: selectedSource === "Case Studies",
      onClick: () => { navigate("/case-studies"); closeAll(); },
    },
    {
      label: "Catalogue",
      active: selectedSource === "Catalogue",
      onClick: () => { navigate("/catalogue"); closeAll(); },
    },
  ];
const menuItems = isAuthenticated ? profileItems : loginItems;
  const buttonLabel = isAuthenticated ? "Profile" : "Login";
  return (
    <>
       <nav
        ref={navRef}
        className={`
         
          sticky top-0 left-0 right-0 z-50 h-20
          transition-all duration-700 ease-out
          ${scrolled
            ? `
            bg-transparent
              backdrop-blur-[1px]
              backdrop-saturate-[70%]
              shadow-[0_8px_30px_rgba(0,0,0,0.08)]
            `
            : `
              bg-transparent
              backdrop-blur-0
              shadow-none
            `
          }
        `}
        style={{
          backgroundColor: "transparent",
          WebkitBackdropFilter: scrolled
            ? "blur(14px) saturate(180%)"
            : "none",
        }}
      >
        {/* Glass gradient overlay - only visible when scrolled */}
        <div 
          className={`
            absolute inset-0 pointer-events-none
            bg-gradient-to-b from-white/[0.12] via-transparent to-transparent
            transition-opacity duration-700
            ${scrolled ? 'opacity-100' : 'opacity-0'}
          `}
        />

        {/* Subtle top edge highlight for glass effect */}
        <div 
          className={`
            absolute top-0 left-0 right-0 h-px
            bg-gradient-to-r from-transparent via-white/40 to-transparent
            transition-opacity duration-700
            ${scrolled ? 'opacity-100' : 'opacity-0'}
          `}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Logo */}
            <div 
              className="flex-shrink-0 cursor-pointer transform transition-all duration-300 hover:scale-105" 
              onClick={() => navigate("/")}
            >
              <img
                className="h-10 lg:h-12 w-auto"
                src={brandConfig.logo}
                alt={brandConfig.logoAlt}
              />
            </div>
            {/* Right Side Container */}
            <div className="flex items-center space-x-8">
              {/* Desktop Navigation */}
              <div className="hidden lg:flex lg:items-center lg:space-x-8">
                <button
                  onClick={() => navigate("/")}
                  className={`
                    font-bold text-lg 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/") && location.pathname === "/" 
                      ? "text-red-500" 
                      : "text-gray-900 hover:text-red-500"
                    }
                  `}
                >
                  Home
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                    transform origin-left transition-transform duration-300
                    ${isActive("/") && location.pathname === "/" 
                      ? 'scale-x-100' 
                      : 'scale-x-0 group-hover:scale-x-100'
                    }
                  `}></span>
                </button>

                {/* Products Dropdown */}
                <div className="relative">
                  <button
                    onClick={toggleCategoryDropdown}
                    className={`
                      flex items-center gap-2 font-semibold text-lg 
                      transition-all duration-300 
                      relative overflow-hidden group
                      ${showCategoryDropdown
                        ? "text-red-500"
                        : "text-gray-900 hover:text-red-500"
                      }
                    `}
                  >
                    Products
                    <FaChevronDown className={`
                      w-3 h-3 transition-transform duration-300 
                      ${showCategoryDropdown ? "rotate-180" : ""}
                    `} />
                    <span className={`
                      absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                      transform origin-left transition-transform duration-300
                      ${showCategoryDropdown ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                    `}></span>
                  </button>
                  <CategoriesDropdown />
                </div>
                {/* Sources Dropdown */}
                <div className="relative">
                  <button
                    onClick={toggleSourcesDropdown}
                    className={`
                      flex items-center gap-2 font-semibold text-lg 
                      transition-all duration-300 
                      relative overflow-hidden group
                      ${showSourcesDropdown
                        ? "text-red-500"
                        : "text-gray-900 hover:text-red-500"
                      }
                    `}
                  >
                    Sources
                    <FaChevronDown className={`
                      w-3 h-3 transition-transform duration-300 
                      ${showSourcesDropdown ? "rotate-180" : ""}
                    `} />
                    <span className={`
                      absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                      transform origin-left transition-transform duration-300
                      ${showSourcesDropdown ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                    `}></span>
                  </button>
                  {showSourcesDropdown && (
                    <DropdownMenu className="w-64">
                      <MenuList items={sourceItems} variant="login" />
                    </DropdownMenu>
                  )}
                </div>

                <button
                  onClick={() => navigate("/brand-store")}
                  className={`
                    font-semibold text-lg 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/brand-store") 
                      ? "text-red-500" 
                      : "text-gray-900 hover:text-red-500"
                    }
                  `}
                >
                  Brand Store
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                    transform origin-left transition-transform duration-300
                    ${isActive("/brand-store") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>

                <button
                  onClick={() => navigate("/themes")}
                  className={`
                    font-semibold text-lg 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/themes") 
                      ? "text-red-500" 
                      : "text-gray-900 hover:text-red-500"
                    }
                  `}
                >
                  Themes
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                    transform origin-left transition-transform duration-300
                    ${isActive("/themes") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>

                <button
                  onClick={() => navigate("/about-us")}
                  className={`
                    font-semibold text-lg 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/about-us") 
                      ? "text-red-500" 
                      : "text-gray-900 hover:text-red-500"
                    }
                  `}
                >
                  About Us
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                    transform origin-left transition-transform duration-300
                    ${isActive("/about-us") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>
              </div>
              {/* Login & Cart Actions */}
              <div className="flex items-center space-x-6">
                {normalUser ? (
                  <div className="hidden lg:flex items-center space-x-6">
                    <button
                      onClick={() => navigate("/dashboard")}
                      className={`
                        font-semibold text-lg transition-all duration-300 relative overflow-hidden group
                        ${isActive("/dashboard") ? "text-red-500" : "text-gray-900 hover:text-red-500"}
                      `}
                    >
                      Profile
                      <span className={`
                        absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                        transform origin-left transition-transform duration-300
                        ${isActive("/dashboard") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                      `}></span>
                    </button>
                    <button
                      onClick={() => {
                        dispatch(logout());
                        localStorage.clear();
                        setUserType(null);
                        navigate("/");
                      }}
                      className="font-semibold text-lg text-gray-900 hover:text-red-500 transition-all duration-300"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="hidden lg:block relative">
                    <button
                      onClick={toggleLoginDropdown}
                      className={`
                        flex items-center gap-2 font-semibold text-lg 
                        transition-all duration-300 
                        relative overflow-hidden group
                        ${showLoginDropdown ? "text-red-500" : "text-gray-900 hover:text-red-500"}
                      `}
                    >
                      {buttonLabel}
                      <FaChevronDown className={`
                        w-3 h-3 transition-transform duration-300 
                        ${showLoginDropdown ? "rotate-180" : ""}
                      `} />
                      <span className={`
                        absolute bottom-0 left-0 w-full h-0.5 bg-red-500
                        transform origin-left transition-transform duration-300
                        ${showLoginDropdown ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                      `}></span>
                    </button>
                    {showLoginDropdown && (
                      <DropdownMenu className="w-64">
                        <MenuList items={menuItems} variant="login" />
                      </DropdownMenu>
                    )}
                  </div>
                )}

                <CartSidebar />

                <button 
                  onClick={toggleDrawer} 
                  className="
                    lg:hidden p-2 
                    text-gray-900 hover:text-red-500 
                    transition-all duration-300 
                    backdrop-blur-sm bg-white/20 
                    hover:bg-white/40 
                    rounded-sm 
                    hover:scale-110 
                    transform
                  "
                >
                  <FaBars className="w-6 h-6" />
                </button>
                </div>
            </div>
          </div>
        </div>
      </nav>
      <MobileDrawer />
    </>
  );
};

export default Navbar;
