// import React, { createContext, useContext, useState, ReactNode } from 'react'

// interface MenuContextType {
//   // Desktop states
//   activeCategory: string | null
//   activeSubCategory: string | null
//   showCategoryDropdown: boolean
//   showLoginDropdown: boolean
//   showSourcesDropdown: boolean
  
//   // Mobile states
//   drawerOpen: boolean
//   drawerSection: 'products' | 'sources' | 'login' | null
  
//   // Navigation states
//   currentScreen: 'Home' | 'Product' | 'Source' | 'Blog' | 'CaseStudy'
//   selectedCategory: string | null
//   selectedSubCategory: string | null
//   selectedSource: string | null
  
//   // Actions
//   setActiveCategory: (category: string | null) => void
//   setActiveSubCategory: (subCategory: string | null) => void
//   toggleCategoryDropdown: () => void
//   toggleLoginDropdown: () => void
//   toggleSourcesDropdown: () => void
//   toggleDrawer: () => void
//   setDrawerSection: (section: 'products' | 'sources' | 'login' | null) => void
//   closeAll: () => void
  
//   // Navigation actions
//   goHome: () => void
//   navigateToProduct: (category: string, subCategory?: string) => void
//   navigateToSource: (source: string) => void
  
//   // Helper functions for highlighting - THESE WERE MISSING
//   isHomeActive: () => boolean
//   isProductsActive: () => boolean
//   isSourcesActive: () => boolean
// }

// const MenuContext = createContext<MenuContextType | null>(null)

// export const useMenu = () => {
//   const context = useContext(MenuContext)
//   if (!context) {
//     console.error('useMenu must be used within MenuProvider')
//     throw new Error('useMenu must be used within MenuProvider')
//   }
//   return context
// }

// export const MenuProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
//   // Menu states
//   const [activeCategory, setActiveCategory] = useState<string | null>(null)
//   const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null)
//   const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
//   const [showLoginDropdown, setShowLoginDropdown] = useState(false)
//   const [showSourcesDropdown, setShowSourcesDropdown] = useState(false)
//   const [drawerOpen, setDrawerOpen] = useState(false)
//   const [drawerSection, setDrawerSection] = useState<'products' | 'sources' | 'login' | null>(null)
  
//   // Navigation states
//   const [currentScreen, setCurrentScreen] = useState<'Home' | 'Product' | 'Source'>('Home')
//   const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
//   const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null)
//   const [selectedSource, setSelectedSource] = useState<string | null>(null)

//   const toggleCategoryDropdown = () => {
//     setShowCategoryDropdown(!showCategoryDropdown)
//     setShowLoginDropdown(false)
//     setShowSourcesDropdown(false)
//   }

//   const toggleLoginDropdown = () => {
//     setShowLoginDropdown(!showLoginDropdown)
//     setShowCategoryDropdown(false)
//     setShowSourcesDropdown(false)
//   }

//   const toggleSourcesDropdown = () => {
//     setShowSourcesDropdown(!showSourcesDropdown)
//     setShowCategoryDropdown(false)
//     setShowLoginDropdown(false)
//   }

//   const toggleDrawer = () => {
//     console.log('Toggle drawer called, current state:', drawerOpen)
//     setDrawerOpen(!drawerOpen)
//     if (!drawerOpen) {
//       setDrawerSection(null)
//     }
//   }

//   const closeAll = () => {
//     setShowCategoryDropdown(false)
//     setShowLoginDropdown(false)
//     setShowSourcesDropdown(false)
//     setDrawerOpen(false)
//     setDrawerSection(null)
//     setActiveCategory(null)
//     setActiveSubCategory(null)
//   }

//   // Navigation functions
//   const goHome = () => {
//     setCurrentScreen('Home')
//     setSelectedCategory(null)
//     setSelectedSubCategory(null)
//     setSelectedSource(null)
//     closeAll()
//   }

//   const navigateToProduct = (category: string, subCategory?: string) => {
//     setSelectedCategory(category)
//     setSelectedSubCategory(subCategory || null)
//     setCurrentScreen('Product')
//     closeAll()
//   }

//   const navigateToSource = (source: string) => {
//     setSelectedSource(source)
//     setCurrentScreen('Source')
//     closeAll()
//   }

//   // Helper functions for highlighting - FIXED: These were missing from the provider value
//   const isHomeActive = () => currentScreen === 'Home'
//   const isProductsActive = () => currentScreen === 'Product'
//   const isSourcesActive = () => currentScreen === 'Source'

//   return (
//     <MenuContext.Provider value={{
//       activeCategory,
//       activeSubCategory,
//       showCategoryDropdown,
//       showLoginDropdown,
//       showSourcesDropdown,
//       drawerOpen,
//       drawerSection,
//       currentScreen,
//       selectedCategory,
//       selectedSubCategory,
//       selectedSource,
//       setActiveCategory,
//       setActiveSubCategory,
//       toggleCategoryDropdown,
//       toggleLoginDropdown,
//       toggleSourcesDropdown,
//       toggleDrawer,
//       setDrawerSection,
//       closeAll,
//       goHome,
//       navigateToProduct,
//       navigateToSource,
//       // FIXED: Added the missing helper functions to the provider value
//       isHomeActive,
//       isProductsActive,
//       isSourcesActive
//     }}>
//       {children}
//     </MenuContext.Provider>
//   )
// }
import { log } from 'console'
import React, { createContext, useContext, useState, ReactNode } from 'react'

type ScreenType = 
  | 'Home' 
  | 'Product' 
  | 'Blog' 
  | 'BlogDetail' 
  | 'CaseStudies' 
  | 'CaseStudiesDetail' 
  | 'Catalogue' 
  | 'BrandStore' 
  | 'Themes' 
  | 'AboutUs' 
  | 'NormalUserLogin' 
  | 'ClientAdminLogin' 
  | 'EmployeeLogin' 
  | 'ClientEmployeeDashboard'
  | 'MyProfile'
  | 'AdminDashboard'
  | 'ProductManagement'
  | 'BrandStores'
  | 'VoucherTransactions'
  | 'ProductRequests'
  | 'CustomerInquiries'
  | 'BannerManagement'
  | 'RoleManagement'
  | 'Settings'
  | 'UserManagement'

interface MenuContextType {
  // Desktop states
  activeCategory: string | null
  activeSubCategory: string | null
  showCategoryDropdown: boolean
  showLoginDropdown: boolean
  showSourcesDropdown: boolean
  
  // Mobile states
  drawerOpen: boolean
  drawerSection: 'products' | 'sources' | 'login' | null
  
  // Navigation states
  currentScreen: ScreenType
  selectedCategory: string | null
  selectedSubCategory: string | null
  selectedSource: string | null
  
  // Actions
  setActiveCategory: (category: string | null) => void
  setActiveSubCategory: (subCategory: string | null) => void
  toggleCategoryDropdown: () => void
  toggleLoginDropdown: () => void
  toggleSourcesDropdown: () => void
  /** Open exactly one desktop dropdown (or none). Used for hover-to-open. */
  openMenu: (menu: 'category' | 'sources' | 'login' | null) => void
  toggleDrawer: () => void
  setDrawerSection: (section: 'products' | 'sources' | 'login' | null) => void
  closeAll: () => void
  
  // Navigation actions
  goHome: () => void
  navigateToProduct: (category?: string, subCategory?: string) => void
  navigateToBlog: () => void
  navigateToBlogDetail: (postId?: string) => void
  navigateToCaseStudies: () => void
  navigateToCaseStudiesDetail: (studyId?: string) => void
  navigateToCatalogue: () => void
  navigateToBrandStore: () => void
  navigateToThemes: () => void
  navigateToAboutUs: () => void
  navigateToNormalUserLogin: () => void
  navigateToClientAdminLogin: () => void
  navigateToEmployeeLogin: () => void
  navigateToMyProfile: () => void
  navigateToAdminDashboard: () => void
  navigateToProductManagement: () => void
  navigateToBrandStores: () => void
  navigateToVoucherTransactions: () => void
  navigateToProductRequests: () => void
  navigateToCustomerInquiries: () => void
  navigateToBannerManagement: () => void
  navigateToRoleManagement: () => void
  navigateToSettings: () => void
  navigateToUserManagement: () => void
  
  // Helper functions for highlighting
  isHomeActive: () => boolean
  isProductsActive: () => boolean
  isSourcesActive: () => boolean
  isBrandStoreActive: () => boolean
  isThemesActive: () => boolean
  isAboutUsActive: () => boolean
}

const MenuContext = createContext<MenuContextType | null>(null)

export const useMenu = () => {
  const context = useContext(MenuContext)
  if (!context) {
    console.error('useMenu must be used within MenuProvider')
    throw new Error('useMenu must be used within MenuProvider')
  }
  return context
}

export const MenuProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Menu states
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [activeSubCategory, setActiveSubCategory] = useState<string | null>(null)
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [showLoginDropdown, setShowLoginDropdown] = useState(false)
  const [showSourcesDropdown, setShowSourcesDropdown] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerSection, setDrawerSection] = useState<'products' | 'sources' | 'login' | null>(null)
  
  // Navigation states
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('Home')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null)
  const [selectedSource, setSelectedSource] = useState<string | null>(null)

  const toggleCategoryDropdown = () => {
    setShowCategoryDropdown(!showCategoryDropdown)
    setShowLoginDropdown(false)
    setShowSourcesDropdown(false)
  }

  const toggleLoginDropdown = () => {
    setShowLoginDropdown(!showLoginDropdown)
    setShowCategoryDropdown(false)
    setShowSourcesDropdown(false)
  }

  const toggleSourcesDropdown = () => {
    setShowSourcesDropdown(!showSourcesDropdown)
    setShowCategoryDropdown(false)
    setShowLoginDropdown(false)
  }

  const openMenu = (menu: 'category' | 'sources' | 'login' | null) => {
    setShowCategoryDropdown(menu === 'category')
    setShowSourcesDropdown(menu === 'sources')
    setShowLoginDropdown(menu === 'login')
  }

  const toggleDrawer = () => {
    setDrawerOpen(!drawerOpen)
    if (!drawerOpen) {
      setDrawerSection(null)
    }
  }

  const closeAll = () => {
    setShowCategoryDropdown(false)
    setShowLoginDropdown(false)
    setShowSourcesDropdown(false)
    setDrawerOpen(false)
    setDrawerSection(null)
    setActiveCategory(null)
    setActiveSubCategory(null)
  }

  // Navigation functions
  const goHome = () => {
    setCurrentScreen('Home')
    setSelectedCategory(null)
    setSelectedSubCategory(null)
    setSelectedSource(null)
    closeAll()
  }

  const navigateToProduct = (category?: string, subCategory?: string) => {
    setSelectedCategory(category || null)
    setSelectedSubCategory(subCategory || null)
    setCurrentScreen('Product')
    closeAll()
  }

  const navigateToBlog = () => {
    setCurrentScreen('Blog')
    setSelectedSource('Blog')
    closeAll()
  }

  const navigateToBlogDetail = (postId?: string) => {
    setCurrentScreen('BlogDetail')
    setSelectedSource('Blog')
    closeAll()
  }

  const navigateToCaseStudies = () => {
    setCurrentScreen('CaseStudies')
    setSelectedSource('Case Studies')
    closeAll()
  }

  const navigateToCaseStudiesDetail = (studyId?: string) => {
    setCurrentScreen('CaseStudiesDetail')
    setSelectedSource('Case Studies')
    closeAll()
  }

  const navigateToCatalogue = () => {
    setCurrentScreen('Catalogue')
    setSelectedSource('Catalogue')
    closeAll()
  }

  const navigateToBrandStore = () => {
    setCurrentScreen('BrandStore')
    closeAll()
  }

  const navigateToThemes = () => {
    setCurrentScreen('Themes')
    closeAll()
  }

  const navigateToAboutUs = () => {
    setCurrentScreen('AboutUs')
    closeAll()
  }

  const navigateToNormalUserLogin = () => {
    console.log('Navigating to Normal User Login')
    setCurrentScreen('NormalUserLogin')
    closeAll()
  }

  const navigateToClientAdminLogin = () => {
    setCurrentScreen('ClientAdminLogin')
    closeAll()
  }

  const navigateToEmployeeLogin = () => {
    setCurrentScreen('EmployeeLogin')
    closeAll()
  }

  const navigateToMyProfile = () => {
    setCurrentScreen('MyProfile')
    closeAll()
  }

  const navigateToAdminDashboard = () => {
    setCurrentScreen('AdminDashboard')
    closeAll()
  }

  const navigateToProductManagement = () => {
    setCurrentScreen('ProductManagement')
    closeAll()
  }

  const navigateToBrandStores = () => {
    setCurrentScreen('BrandStores')
    closeAll()
  }

  const navigateToVoucherTransactions = () => {
    setCurrentScreen('VoucherTransactions')
    closeAll()
  }

  const navigateToProductRequests = () => {
    setCurrentScreen('ProductRequests')
    closeAll()
  }

  const navigateToCustomerInquiries = () => {
    setCurrentScreen('CustomerInquiries')
    closeAll()
  }

  const navigateToBannerManagement = () => {
    setCurrentScreen('BannerManagement')
    closeAll()
  }

  const navigateToRoleManagement = () => {
    setCurrentScreen('RoleManagement')
    closeAll()
  }

  const navigateToSettings = () => {
    setCurrentScreen('Settings')
    closeAll()
  }

  const navigateToUserManagement = () => {
    setCurrentScreen('UserManagement')
    closeAll()
  }

  // Helper functions for highlighting
  const isHomeActive = () => currentScreen === 'Home'
  const isProductsActive = () => currentScreen === 'Product'
  const isSourcesActive = () => ['Blog', 'BlogDetail', 'CaseStudies', 'CaseStudiesDetail', 'Catalogue'].includes(currentScreen)
  const isBrandStoreActive = () => currentScreen === 'BrandStore'
  const isThemesActive = () => currentScreen === 'Themes'
  const isAboutUsActive = () => currentScreen === 'AboutUs'

  return (
    <MenuContext.Provider value={{
      activeCategory,
      activeSubCategory,
      showCategoryDropdown,
      showLoginDropdown,
      showSourcesDropdown,
      drawerOpen,
      drawerSection,
      currentScreen,
      selectedCategory,
      selectedSubCategory,
      selectedSource,
      setActiveCategory,
      setActiveSubCategory,
      toggleCategoryDropdown,
      toggleLoginDropdown,
      toggleSourcesDropdown,
      openMenu,
      toggleDrawer,
      setDrawerSection,
      closeAll,
      goHome,
      navigateToProduct,
      navigateToBlog,
      navigateToBlogDetail,
      navigateToCaseStudies,
      navigateToCaseStudiesDetail,
      navigateToCatalogue,
      navigateToBrandStore,
      navigateToThemes,
      navigateToAboutUs,
      navigateToNormalUserLogin,
      navigateToClientAdminLogin,
      navigateToEmployeeLogin,
      navigateToMyProfile,
      navigateToAdminDashboard,
      navigateToProductManagement,
      navigateToBrandStores,
      navigateToVoucherTransactions,
      navigateToProductRequests,
      navigateToCustomerInquiries,
      navigateToBannerManagement,
      navigateToRoleManagement,
      navigateToSettings,
      navigateToUserManagement,
      isHomeActive,
      isProductsActive,
      isSourcesActive,
      isBrandStoreActive,
      isThemesActive,
      isAboutUsActive
    }}>
      {children}
    </MenuContext.Provider>
  )
}
