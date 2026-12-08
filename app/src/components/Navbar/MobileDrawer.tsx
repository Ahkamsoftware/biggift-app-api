// import React from 'react'
// import { useMenu } from '../../contexts/MenuContext'
// import { FaTimes, FaChevronDown, FaChevronRight, FaUser, FaBlog, FaBox, FaTshirt } from 'react-icons/fa'

// const MobileDrawer: React.FC = () => {
//   const { 
//     drawerOpen, 
//     drawerSection, 
//     toggleDrawer, 
//     setDrawerSection,
//     activeCategory,
//     setActiveCategory,
//     goHome,
//     navigateToProduct,
//     navigateToSource,
//     isHomeActive,
//     isProductsActive,
//     isSourcesActive
//   } = useMenu()

//   if (!drawerOpen) return null

//   const categories = [
//     'Apparels', 'Bags', 'Office Accessories', 'Stationery', 
//     'Gadgets', 'Home & Living', 'Travel', 'Wellness',
//     'Awards & Ceremonies', 'Gourment', 'Cake & Flowers', 'Kits'
//   ]

//   const subcategories: Record<string, string[]> = {
//     'Apparels': ['T-Shirts', 'Shirts', 'Jackets & Hoodies', 'Caps'],
//     'Bags': ['Backpacks', 'Laptop Bags', 'Travel Bags', 'Handbags'],
//     'Office Accessories': ['Desk Items', 'Storage', 'Tech Accessories'],
//     'Stationery': ['Pens', 'Notebooks', 'Office Supplies'],
//     'Gadgets': ['Tech Gadgets', 'Smart Devices', 'Audio'],
//     'Home & Living': ['Decor', 'Kitchen', 'Furniture']
//   }

//   const loginItems = [
//     { label: 'Normal user Login', icon: FaUser },
//     { label: 'Client Admin Login', icon: FaUser },
//     { label: 'Employee Login', icon: FaUser },
//     { label: 'My Profile', icon: FaUser },
//   ]

//   const sourceItems = [
//     { label: 'Case Study', icon: FaBlog },
//     { label: 'Blog', icon: FaBlog },
//   ]

//   const handleCategoryToggle = (category: string) => {
//     setActiveCategory(activeCategory === category ? null : category)
//   }

//   const handleSubCategoryClick = (category: string, subCategory: string) => {
//     navigateToProduct(category, subCategory)
//   }

//   const handleCategoryClick = (category: string) => {
//     navigateToProduct(category)
//   }

//   const handleSourceClick = (source: string) => {
//     navigateToSource(source)
//   }

//   const handleHomeClick = () => {
//     goHome()
//   }

//   return (
//     <>
//       {/* Backdrop */}
//       <div 
//         className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
//         onClick={toggleDrawer}
//       />
      
//       {/* Drawer */}
//       <div className={`fixed right-0 top-0 h-full w-80 bg-white shadow-xl z-50 lg:hidden transform transition-transform duration-300 ease-in-out ${
//         drawerOpen ? 'translate-x-0' : 'translate-x-full'
//       }`}>
//         {/* Drawer Header */}
//         <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
//           <div className="flex items-center gap-2">
//             <FaTshirt className="text-brand-600 text-xl" />
//             <h2 className="text-lg font-bold text-gray-800">Menu</h2>
//           </div>
//           <button 
//             onClick={toggleDrawer} 
//             className="p-2 hover:bg-gray-100 rounded-md transition-colors"
//           >
//             <FaTimes className="w-5 h-5 text-gray-600" />
//           </button>
//         </div>

//         {/* Drawer Content */}
//         <div className="flex-1 overflow-y-auto h-full pb-6">
//           {!drawerSection ? (
//             /* Main Menu */
//             <div className="p-4">
//               <div className="space-y-2">
//                 <button 
//                   onClick={handleHomeClick}
//                   className={`block w-full text-left p-3 rounded-md font-semibold border transition-colors ${
//                     isHomeActive() 
//                       ? 'text-brand-600 bg-brand-50 border-brand-100' 
//                       : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
//                   }`}
//                 >
//                   Home
//                 </button>
                
//                 <button
//                   onClick={() => setDrawerSection('products')}
//                   className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium border transition-colors ${
//                     isProductsActive()
//                       ? 'text-brand-600 bg-brand-50 border-brand-100'
//                       : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
//                   }`}
//                 >
//                   <div className="flex items-center gap-2">
//                     <FaBox className={isProductsActive() ? 'text-brand-600' : 'text-gray-500'} />
//                     <span>Products</span>
//                   </div>
//                   <FaChevronRight className="w-4 h-4 text-gray-400" />
//                 </button>

//                 <button
//                   onClick={() => setDrawerSection('sources')}
//                   className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium border transition-colors ${
//                     isSourcesActive()
//                       ? 'text-brand-600 bg-brand-50 border-brand-100'
//                       : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
//                   }`}
//                 >
//                   <div className="flex items-center gap-2">
//                     <FaBlog className={isSourcesActive() ? 'text-brand-600' : 'text-gray-500'} />
//                     <span>Sources</span>
//                   </div>
//                   <FaChevronRight className="w-4 h-4 text-gray-400" />
//                 </button>

//                 {['Brand Store', 'Themes', 'About Us'].map((item, idx) => (
//                   <button 
//                     key={idx}
//                     onClick={toggleDrawer}
//                     className="block w-full text-left p-3 rounded-md font-medium text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
//                   >
//                     {item}
//                   </button>
//                 ))}
//               </div>
              
//               {/* Login Section */}
//               <div className="mt-6 pt-4 border-t border-gray-200">
//                 <button
//                   onClick={() => setDrawerSection('login')}
//                   className="w-full flex items-center justify-between p-3 rounded-md text-left font-medium text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
//                 >
//                   <div className="flex items-center gap-2">
//                     <FaUser className="text-gray-500" />
//                     <span>Login</span>
//                   </div>
//                   <FaChevronRight className="w-4 h-4 text-gray-400" />
//                 </button>
//               </div>
//             </div>
//           ) : (
//             /* Submenu Content */
//             <div>
//               {/* Back Button */}
//               <div className="p-4 border-b border-gray-200 bg-gray-50">
//                 <button
//                   onClick={() => setDrawerSection(null)}
//                   className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium transition-colors"
//                 >
//                   <svg className="w-4 h-4 rotate-180" fill="currentColor" viewBox="0 0 20 20">
//                     <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
//                   </svg>
//                   <span>Back</span>
//                 </button>
//               </div>

//               <div className="p-4">
//                 {drawerSection === 'products' && (
//                   <div>
//                     <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
//                       <FaBox className="text-brand-600" />
//                       Categories
//                     </h3>
//                     <div className="space-y-2">
//                       {categories.map((category, idx) => (
//                         <div key={idx}>
//                           <button
//                             onClick={() => subcategories[category] ? handleCategoryToggle(category) : handleCategoryClick(category)}
//                             className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium hover:bg-gray-50 border border-gray-200 transition-colors ${
//                               activeCategory === category ? 'bg-brand-50 text-brand-600 border-brand-100' : 'text-gray-700'
//                             }`}
//                           >
//                             <span>{category}</span>
//                             {subcategories[category] && (
//                               <FaChevronDown className={`w-4 h-4 transition-transform ${
//                                 activeCategory === category ? 'rotate-180' : ''
//                               }`} />
//                             )}
//                           </button>
                          
//                           {/* Subcategories */}
//                           {activeCategory === category && subcategories[category] && (
//                             <div className="ml-4 mt-2 space-y-1">
//                               {subcategories[category].map((sub, sidx) => (
//                                 <button
//                                   key={sidx}
//                                   onClick={() => handleSubCategoryClick(category, sub)}
//                                   className="w-full text-left p-2 rounded text-sm text-gray-600 hover:bg-brand-600 hover:text-white border border-gray-100 transition-colors"
//                                 >
//                                   {sub}
//                                 </button>
//                               ))}
//                             </div>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 )}

//                 {drawerSection === 'sources' && (
//                   <div className="space-y-2">
//                     <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
//                       <FaBlog className="text-brand-600" />
//                       Sources
//                     </h3>
//                     {sourceItems.map((item, idx) => (
//                       <button
//                         key={idx}
//                         onClick={() => handleSourceClick(item.label)}
//                         className="w-full flex items-center gap-3 p-3 rounded-md text-left font-medium border border-gray-200 transition-colors text-gray-700 hover:bg-brand-600 hover:text-white"
//                       >
//                         <item.icon />
//                         <span>{item.label}</span>
//                       </button>
//                     ))}
//                   </div>
//                 )}

//                 {drawerSection === 'login' && (
//                   <div className="space-y-2">
//                     <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
//                       <FaUser className="text-brand-600" />
//                       Login Options
//                     </h3>
//                     {loginItems.map((item, idx) => (
//                       <button
//                         key={idx}
//                         onClick={toggleDrawer}
//                         className={`w-full flex items-center gap-3 p-3 rounded-md text-left font-medium border border-gray-200 transition-colors ${
//                           idx === 0 ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-brand-600 hover:text-white'
//                         }`}
//                       >
//                         <item.icon />
//                         <span>{item.label}</span>
//                       </button>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </>
//   )
// }

// export default MobileDrawer

import React from 'react'
import { useMenu } from '../../contexts/MenuContext'
import { FaTimes, FaChevronDown, FaChevronRight, FaUser, FaBlog, FaBox, FaTshirt } from 'react-icons/fa'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '../../lib/store'
import { logout } from '../../lib/features/authenticationSlice'
import { useNavigate } from 'react-router-dom'

const MobileDrawer: React.FC = () => {
  const { 
    drawerOpen, 
    drawerSection, 
    toggleDrawer, 
    setDrawerSection,
    activeCategory,
    setActiveCategory,
    navigateToProduct,
    isHomeActive,
    isProductsActive,
    isSourcesActive,
    isBrandStoreActive,
    isThemesActive,
    isAboutUsActive
  } = useMenu()

  const { normalUser } = useSelector((state: RootState) => state.authentication)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  if (!drawerOpen) return null

  const categories = [
    'Apparels', 'Bags', 'Office Accessories', 'Stationery', 
    'Gadgets', 'Home & Living', 'Travel', 'Wellness',
    'Awards & Ceremonies', 'Gourment', 'Cake & Flowers', 'Kits'
  ]

  const subcategories: Record<string, string[]> = {
    'Apparels': ['T-Shirts', 'Shirts', 'Jackets & Hoodies', 'Caps'],
    'Bags': ['Backpacks', 'Laptop Bags', 'Travel Bags', 'Handbags'],
    'Office Accessories': ['Desk Items', 'Storage', 'Tech Accessories'],
    'Stationery': ['Pens', 'Notebooks', 'Office Supplies'],
    'Gadgets': ['Tech Gadgets', 'Smart Devices', 'Audio'],
    'Home & Living': ['Decor', 'Kitchen', 'Furniture']
  }

  const loginItems = [
    { label: 'Normal user Login', icon: FaUser, onClick: () => { navigate("/login/normal"); toggleDrawer(); } },
    { label: 'Client Admin Login', icon: FaUser, onClick: () => { navigate("/login/client-admin"); toggleDrawer(); } },
    { label: 'Employee Login', icon: FaUser, onClick: () => { navigate("/login/employee"); toggleDrawer(); } },
    { label: 'My Profile', icon: FaUser, onClick: () => { navigate("/dashboard"); toggleDrawer(); } },
  ]

  const sourceItems = [
    { label: 'Blog', icon: FaBlog, onClick: () => { navigate("/blog"); toggleDrawer(); } },
    { label: 'Case Studies', icon: FaBlog, onClick: () => { navigate("/case-studies"); toggleDrawer(); } },
    { label: 'Catalogue', icon: FaBlog, onClick: () => { navigate("/catalogue"); toggleDrawer(); } },
  ]

  const handleCategoryToggle = (category: string) => {
    setActiveCategory(activeCategory === category ? null : category)
  }

  const handleSubCategoryClick = (category: string, subCategory: string) => {
    navigate(`/products?category=${encodeURIComponent(category)}&subCategory=${encodeURIComponent(subCategory)}`)
    toggleDrawer()
  }

  const handleCategoryClick = (category: string) => {
    navigate(`/products?category=${encodeURIComponent(category)}`)
    toggleDrawer()
  }

  const handleHomeClick = () => {
    navigate("/")
    toggleDrawer()
  }

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
        onClick={toggleDrawer}
      />
      
      {/* Drawer */}
      <div className={`fixed right-0 top-0 h-full w-80 bg-white shadow-xl z-50 lg:hidden transform transition-transform duration-300 ease-in-out ${
        drawerOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        {/* Drawer Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center gap-2">
            <FaTshirt className="text-brand-600 text-xl" />
            <h2 className="text-lg font-bold text-gray-800">Menu</h2>
          </div>
          <button 
            onClick={toggleDrawer} 
            className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          >
            <FaTimes className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto h-full pb-6">
          {!drawerSection ? (
            /* Main Menu */
            <div className="p-4">
              <div className="space-y-2">
                <button 
                  onClick={handleHomeClick}
                  className={`block w-full text-left p-3 rounded-md font-semibold border transition-colors ${
                    isHomeActive() 
                      ? 'text-brand-600 bg-brand-50 border-brand-100' 
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Home
                </button>
                
                <button
                  onClick={() => setDrawerSection('products')}
                  className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium border transition-colors ${
                    isProductsActive()
                      ? 'text-brand-600 bg-brand-50 border-brand-100'
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FaBox className={isProductsActive() ? 'text-brand-600' : 'text-gray-500'} />
                    <span>Products</span>
                  </div>
                  <FaChevronRight className="w-4 h-4 text-gray-400" />
                </button>

                <button
                  onClick={() => setDrawerSection('sources')}
                  className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium border transition-colors ${
                    isSourcesActive()
                      ? 'text-brand-600 bg-brand-50 border-brand-100'
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FaBlog className={isSourcesActive() ? 'text-brand-600' : 'text-gray-500'} />
                    <span>Sources</span>
                  </div>
                  <FaChevronRight className="w-4 h-4 text-gray-400" />
                </button>

                <button 
                  onClick={() => { navigate("/brand-store"); toggleDrawer(); }}
                  className={`block w-full text-left p-3 rounded-md font-medium border transition-colors ${
                    isBrandStoreActive()
                      ? 'text-brand-600 bg-brand-50 border-brand-100'
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Brand Store
                </button>

                <button 
                  onClick={() => { navigate("/themes"); toggleDrawer(); }}
                  className={`block w-full text-left p-3 rounded-md font-medium border transition-colors ${
                    isThemesActive()
                      ? 'text-brand-600 bg-brand-50 border-brand-100'
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  Themes
                </button>

                <button 
                  onClick={() => { navigate("/about-us"); toggleDrawer(); }}
                  className={`block w-full text-left p-3 rounded-md font-medium border transition-colors ${
                    isAboutUsActive()
                      ? 'text-brand-600 bg-brand-50 border-brand-100'
                      : 'text-gray-700 bg-white border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  About Us
                </button>
              </div>
              
              {/* Login / Profile Section */}
              <div className="mt-6 pt-4 border-t border-gray-200">
                {normalUser ? (
                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        navigate("/dashboard");
                        toggleDrawer();
                      }}
                      className="w-full flex items-center gap-2 p-3 rounded-md text-left font-semibold text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
                    >
                      <FaUser className="text-brand-600" />
                      <span>Profile</span>
                    </button>
                    <button
                      onClick={() => {
                        dispatch(logout());
                        localStorage.clear();
                        toggleDrawer();
                        navigate("/");
                      }}
                      className="w-full flex items-center gap-2 p-3 rounded-md text-left font-semibold text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
                    >
                      <FaUser className="text-gray-500" />
                      <span>Logout</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDrawerSection('login')}
                    className="w-full flex items-center justify-between p-3 rounded-md text-left font-medium text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FaUser className="text-gray-500" />
                      <span>Login</span>
                    </div>
                    <FaChevronRight className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Submenu Content */
            <div>
              {/* Back Button */}
              <div className="p-4 border-b border-gray-200 bg-gray-50">
                <button
                  onClick={() => setDrawerSection(null)}
                  className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium transition-colors"
                >
                  <svg className="w-4 h-4 rotate-180" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
                  </svg>
                  <span>Back</span>
                </button>
              </div>

              <div className="p-4">
                {drawerSection === 'products' && (
                  <div>
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <FaBox className="text-brand-600" />
                      Categories
                    </h3>
                    <div className="space-y-2">
                      {categories.map((category, idx) => (
                        <div key={idx}>
                          <button
                            onClick={() => subcategories[category] ? handleCategoryToggle(category) : handleCategoryClick(category)}
                            className={`w-full flex items-center justify-between p-3 rounded-md text-left font-medium hover:bg-gray-50 border border-gray-200 transition-colors ${
                              activeCategory === category ? 'bg-brand-50 text-brand-600 border-brand-100' : 'text-gray-700'
                            }`}
                          >
                            <span>{category}</span>
                            {subcategories[category] && (
                              <FaChevronDown className={`w-4 h-4 transition-transform ${
                                activeCategory === category ? 'rotate-180' : ''
                              }`} />
                            )}
                          </button>
                          
                          {/* Subcategories */}
                          {activeCategory === category && subcategories[category] && (
                            <div className="ml-4 mt-2 space-y-1">
                              {subcategories[category].map((sub, sidx) => (
                                <button
                                  key={sidx}
                                  onClick={() => handleSubCategoryClick(category, sub)}
                                  className="w-full text-left p-2 rounded text-sm text-gray-600 hover:bg-brand-600 hover:text-white border border-gray-100 transition-colors"
                                >
                                  {sub}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {drawerSection === 'sources' && (
                  <div className="space-y-2">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <FaBlog className="text-brand-600" />
                      Sources
                    </h3>
                    {sourceItems.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={item.onClick}
                        className="w-full flex items-center gap-3 p-3 rounded-md text-left font-medium border border-gray-200 transition-colors text-gray-700 hover:bg-brand-600 hover:text-white"
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {drawerSection === 'login' && (
                  <div className="space-y-2">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <FaUser className="text-brand-600" />
                      Login Options
                    </h3>
                    {loginItems.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={item.onClick}
                        className={`w-full flex items-center gap-3 p-3 rounded-md text-left font-medium border border-gray-200 transition-colors ${
                          idx === 0 ? 'bg-brand-600 text-white' : 'text-gray-700 hover:bg-brand-600 hover:text-white'
                        }`}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default MobileDrawer
