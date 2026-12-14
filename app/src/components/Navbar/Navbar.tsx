
import React, { useEffect, useRef, useState } from "react";
import { useMenu } from "../../contexts/MenuContext";
import CategoriesDropdown from "./CategoriesDropdown";
import MobileDrawer from "./MobileDrawer";
import MenuList from "./MenuList";
import DropdownMenu from "./DropdownMenu";
import { FaShoppingCart, FaBars, FaChevronDown, FaUser, FaUserShield, FaUserTie, FaUserCircle, FaSignOutAlt } from "react-icons/fa";
import Avatar from "@/components/atoms/Avatar";
import { useNavigate, useLocation } from "react-router-dom";
import cartIcon from "../../assets/images/cart-icon.svg"
import { brandConfig } from "@/config/brandConfig";
import LiquidGlass from "@/components/ui/LiquidGlass";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/lib/store";
import { RootState } from "../../lib/store";
import { fetchPublicCategories } from "../../lib/features/categoriesSlice";
import CartSidebar from "../CartSidebar";
import { ThemeToggle } from "@/theme/ThemeToggle";
import { useLogout } from "@/hooks/useLogout";

const Navbar: React.FC = () => {
  const {
    showCategoryDropdown,
    showLoginDropdown,
    showSourcesDropdown,
    openMenu,
    toggleDrawer,
    closeAll,
  } = useMenu();

  const dispatch = useDispatch<AppDispatch>();
  const navRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  
  // Read auth state from Redux authenticationSlice
  const { user, normalUser, token } = useSelector((state: RootState) => state.authentication);
  const isAuthenticated = !!token || !!user || !!normalUser;

  const [userType, setUserType] = useState<'normal' | 'client-admin' | 'employee' | null>(null);
  const isActive = (path: string) => location.pathname.startsWith(path);

  const signOut = useLogout();
  const handleLogout = async () => {
    if (await signOut("/")) setUserType(null);
  };

  // ---- Desktop dropdowns: open on hover, close when the pointer leaves ----
  type MenuName = 'category' | 'sources' | 'login';
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPointer = useRef<string>('keyboard');
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  // Small delay so the pointer can cross the gap between the trigger and its panel
  const hoverProps = (menu: MenuName) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cancelClose();
      openMenu(menu);
    },
    onPointerLeave: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      cancelClose();
      closeTimer.current = setTimeout(() => openMenu(null), 150);
    },
  });
  // Mouse: hover already opened it, so a click keeps it open.
  // Touch / keyboard: click toggles.
  const triggerProps = (menu: MenuName, isOpen: boolean) => ({
    onPointerDown: (e: React.PointerEvent) => { lastPointer.current = e.pointerType; },
    onClick: () => {
      openMenu(lastPointer.current === 'mouse' ? menu : isOpen ? null : menu);
      lastPointer.current = 'keyboard';
    },
    'aria-haspopup': 'menu' as const,
    'aria-expanded': isOpen,
  });
  useEffect(() => () => cancelClose(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') openMenu(null); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openMenu]);

  // Highlight a menu while it's open OR while you're on one of its pages,
  // so the choice you made in the dropdown stays visible after it closes.
  const sourcePaths = ['/blog', '/case-studies', '/catalogue'];
  const productsActive = showCategoryDropdown || isActive('/products');
  const sourcesActive = showSourcesDropdown || sourcePaths.some(isActive);
  const loginActive = showLoginDropdown || isActive('/login') || isActive('/profile') || isActive('/orders');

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
      const target = event.target as Element;
      // dropdown panels render on <body> (NavMenuPortal) but belong to the nav
      if (target.closest?.("[data-nav-portal]")) return;
      if (navRef.current && !navRef.current.contains(target)) {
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
      active: location.pathname === "/login/normal",
      onClick: () => { navigate("/login/normal"); closeAll(); },
      bgColor: "bg-brand-600",
      textColor: "text-white"
    },
    {
      label: "Admin Login",
      icon: FaUser,
      active: location.pathname === "/login/admin",
      onClick: () => { navigate("/login/admin"); closeAll(); },
    },
     {
      label: "Client Admin Login",
      icon: FaUserShield,
      active: location.pathname === "/login/client-admin",
      onClick: () => { navigate("/login/client-admin"); closeAll(); },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
    {
      label: "Employee Login",
      icon: FaUserTie,
      active: location.pathname === "/login/employee",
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
      active: location.pathname === "/profile",
      onClick: () => { navigate("/profile"); closeAll(); },
      bgColor: "bg-brand-600",
      textColor: "text-white"
    },
    {
      label: "My Orders",
      icon: FaUser,
      active: location.pathname === "/orders",
      onClick: () => { navigate("/orders"); closeAll(); },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
    {
      label: "Logout",
      icon: FaUser,
      active: false,
      onClick: () => {
        closeAll();
        void handleLogout();
      },
      bgColor: "bg-white",
      textColor: "text-gray-900"
    },
  ];

  const sourceItems = [
    {
      label: "Blog",
      active: isActive("/blog"),
      onClick: () => { navigate("/blog"); closeAll(); },
    },
    {
      label: "Case Studies",
      active: isActive("/case-studies"),
      onClick: () => { navigate("/case-studies"); closeAll(); },
    },
    {
      label: "Catalogue",
      active: isActive("/catalogue"),
      onClick: () => { navigate("/catalogue"); closeAll(); },
    },
  ];
const menuItems = isAuthenticated ? profileItems : loginItems;
  const buttonLabel = isAuthenticated ? "Profile" : "Login";
  return (
    <>
      <nav
        ref={navRef}
        className="sticky top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 pb-2"
      >
        {/* Floating Apple-style Liquid Glass capsule: clear glass that bends the content
            behind it (refraction on Chromium desktop; plain light blur elsewhere) */}
        <LiquidGlass
          variant="liquid"
          refraction
          borderRadius={9999}
          className="lg-host max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8"
        >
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
            <div className="flex items-center space-x-4 xl:space-x-8">
              {/* Desktop Navigation */}
              <div className="hidden lg:flex lg:items-center lg:space-x-4 xl:space-x-8">
                <button
                  onClick={() => navigate("/")}
                  className={`
                    font-bold text-base xl:text-lg whitespace-nowrap 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/") && location.pathname === "/" 
                      ? "text-brand-600" 
                      : "text-gray-900 hover:text-brand-600"
                    }
                  `}
                >
                  Home
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                    transform origin-left transition-transform duration-300
                    ${isActive("/") && location.pathname === "/" 
                      ? 'scale-x-100' 
                      : 'scale-x-0 group-hover:scale-x-100'
                    }
                  `}></span>
                </button>

                {/* Products Dropdown */}
                <div className="relative" {...hoverProps('category')}>
                  <button
                    {...triggerProps('category', showCategoryDropdown)}
                    className={`
                      flex items-center gap-2 font-semibold text-base xl:text-lg whitespace-nowrap 
                      transition-all duration-300 
                      relative overflow-hidden group
                      ${productsActive
                        ? "text-brand-600"
                        : "text-gray-900 hover:text-brand-600"
                      }
                    `}
                  >
                    Products
                    <FaChevronDown className={`
                      w-3 h-3 transition-transform duration-300 
                      ${showCategoryDropdown ? "rotate-180" : ""}
                    `} />
                    <span className={`
                      absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                      transform origin-left transition-transform duration-300
                      ${productsActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                    `}></span>
                  </button>
                  <CategoriesDropdown />
                </div>
                {/* Sources Dropdown */}
                <div className="relative" {...hoverProps('sources')}>
                  <button
                    {...triggerProps('sources', showSourcesDropdown)}
                    className={`
                      flex items-center gap-2 font-semibold text-base xl:text-lg whitespace-nowrap 
                      transition-all duration-300 
                      relative overflow-hidden group
                      ${sourcesActive
                        ? "text-brand-600"
                        : "text-gray-900 hover:text-brand-600"
                      }
                    `}
                  >
                    Sources
                    <FaChevronDown className={`
                      w-3 h-3 transition-transform duration-300 
                      ${showSourcesDropdown ? "rotate-180" : ""}
                    `} />
                    <span className={`
                      absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                      transform origin-left transition-transform duration-300
                      ${sourcesActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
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
                    font-semibold text-base xl:text-lg whitespace-nowrap 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/brand-store") 
                      ? "text-brand-600" 
                      : "text-gray-900 hover:text-brand-600"
                    }
                  `}
                >
                  Brand Store
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                    transform origin-left transition-transform duration-300
                    ${isActive("/brand-store") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>

                <button
                  onClick={() => navigate("/themes")}
                  className={`
                    font-semibold text-base xl:text-lg whitespace-nowrap 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/themes") 
                      ? "text-brand-600" 
                      : "text-gray-900 hover:text-brand-600"
                    }
                  `}
                >
                  Themes
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                    transform origin-left transition-transform duration-300
                    ${isActive("/themes") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>

                <button
                  onClick={() => navigate("/about-us")}
                  className={`
                    font-semibold text-base xl:text-lg whitespace-nowrap 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/about-us") 
                      ? "text-brand-600" 
                      : "text-gray-900 hover:text-brand-600"
                    }
                  `}
                >
                  About Us
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                    transform origin-left transition-transform duration-300
                    ${isActive("/about-us") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>

                <button
                  onClick={() => navigate("/our-journey")}
                  className={`
                    font-semibold text-base xl:text-lg whitespace-nowrap 
                    transition-all duration-300 
                    relative overflow-hidden group
                    ${isActive("/our-journey") 
                      ? "text-brand-600" 
                      : "text-gray-900 hover:text-brand-600"
                    }
                  `}
                >
                  Our Story
                  <span className={`
                    absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                    transform origin-left transition-transform duration-300
                    ${isActive("/our-journey") ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                  `}></span>
                </button>
              </div>
              {/* Login & Cart Actions */}
              <div className="flex items-center space-x-6">
                {normalUser ? (
                  /* Signed-in customer: avatar opens a menu with Profile & Logout (hover or click) */
                  <div className="hidden lg:block relative" {...hoverProps('login')}>
                    <button
                      {...triggerProps('login', showLoginDropdown)}
                      aria-label="Account menu"
                      className={`flex items-center gap-1.5 rounded-full p-0.5 transition-all duration-300 ${
                        showLoginDropdown || isActive("/dashboard") || isActive("/profile")
                          ? "ring-2 ring-brand-600 ring-offset-2"
                          : "hover:ring-2 hover:ring-brand-600/40 hover:ring-offset-2"
                      }`}
                    >
                      <Avatar
                        src={normalUser.profile_image_url || undefined}
                        alt={normalUser.full_name || normalUser.email_address || "Account"}
                        size="sm"
                        className="w-10 h-10 text-sm"
                      />
                      <FaChevronDown className={`w-3 h-3 mr-1 text-gray-700 transition-transform duration-300 ${showLoginDropdown ? "rotate-180" : ""}`} />
                    </button>
                    {showLoginDropdown && (
                      <DropdownMenu className="w-64">
                        <div className="flex items-center gap-3 px-3 py-3 mb-1 border-b border-white/60">
                          <Avatar
                            src={normalUser.profile_image_url || undefined}
                            alt={normalUser.full_name || normalUser.email_address || "Account"}
                            size="md"
                            className="w-11 h-11 text-sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{normalUser.full_name || "My account"}</p>
                            {normalUser.email_address && (
                              <p className="truncate text-xs text-gray-500">{normalUser.email_address}</p>
                            )}
                          </div>
                        </div>
                        <MenuList
                          variant="login"
                          items={[
                            {
                              label: "My Profile",
                              icon: FaUserCircle,
                              active: isActive("/dashboard") || isActive("/profile"),
                              onClick: () => { navigate("/dashboard"); closeAll(); },
                            },
                            {
                              label: "Logout",
                              icon: FaSignOutAlt,
                              onClick: () => { closeAll(); void handleLogout(); },
                            },
                          ]}
                        />
                      </DropdownMenu>
                    )}
                  </div>
                ) : (
                  <div className="hidden lg:block relative" {...hoverProps('login')}>
                    <button
                      {...triggerProps('login', showLoginDropdown)}
                      className={`
                        flex items-center gap-2 font-semibold text-base xl:text-lg whitespace-nowrap 
                        transition-all duration-300 
                        relative overflow-hidden group
                        ${loginActive ? "text-brand-600" : "text-gray-900 hover:text-brand-600"}
                      `}
                    >
                      {buttonLabel}
                      <FaChevronDown className={`
                        w-3 h-3 transition-transform duration-300 
                        ${showLoginDropdown ? "rotate-180" : ""}
                      `} />
                      <span className={`
                        absolute bottom-0 left-0 w-full h-0.5 bg-brand-600
                        transform origin-left transition-transform duration-300
                        ${loginActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'}
                      `}></span>
                    </button>
                    {showLoginDropdown && (
                      <DropdownMenu className="w-64">
                        <MenuList items={menuItems} variant="login" />
                      </DropdownMenu>
                    )}
                  </div>
                )}

                <ThemeToggle />

                <CartSidebar />

                <LiquidGlass
                  as="button"
                  type="button"
                  aria-label="Open menu"
                  onClick={toggleDrawer}
                  variant="prominent"
                  interactive
                  borderRadius={12}
                  className="lg:hidden p-2 text-gray-900 hover:text-brand-600"
                >
                  <FaBars className="w-6 h-6" />
                </LiquidGlass>
                </div>
            </div>
          </div>
        </LiquidGlass>
      </nav>
      <MobileDrawer />
    </>
  );
};

export default Navbar;
