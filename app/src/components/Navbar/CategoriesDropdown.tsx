import React from 'react'
import LiquidGlass from '@/components/ui/LiquidGlass'
import { useSelector } from 'react-redux'
import { useLocation, useNavigate } from 'react-router-dom'
import { FaTshirt } from 'react-icons/fa'
import { RootState } from '../../lib/store'
import { useMenu } from '../../contexts/MenuContext'
import { Category } from '../../api/categoryApi'
import NavMenuPortal from './NavMenuPortal'

const CategoriesDropdown: React.FC = () => {
  const navigate = useNavigate()
  const { 
    showCategoryDropdown, 
    activeCategory, 
    setActiveCategory,
    closeAll
  } = useMenu()

  // The current selection comes from the URL (/products?category=…&subCategory=…),
  // so the item you picked stays highlighted after the menu closes and on refresh.
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const onProducts = location.pathname.startsWith('/products')
  const selectedCategory = onProducts ? params.get('category') : null
  const selectedSubCategory = onProducts ? params.get('subCategory') : null

  const { 
    publicCategories = [], 
    loading = false 
  } = useSelector((state: RootState) => state.categories ?? {
    publicCategories: [], 
    loading: false 
  })

  if (!showCategoryDropdown) return null

  const handleCategoryClick = (categoryName: string) => {
    setActiveCategory(categoryName)
  }

  // Go to category only if no subcategories
  const handleCategoryNavigate = (categoryName: string) => {
    navigate(`/products?category=${encodeURIComponent(categoryName)}`)
    closeAll()
  }

  const handleSubCategoryNavigate = (categoryName: string, subCategoryName: string) => {
    navigate(`/products?category=${encodeURIComponent(categoryName)}&subCategory=${encodeURIComponent(subCategoryName)}`)
    closeAll()
  }

  // Until you hover another category, show the subcategories of the one you're viewing
  const shownCategory = activeCategory ?? selectedCategory
  const activeCategoryObj = publicCategories.find((c: Category) => c.name === shownCategory)

  return (
    <NavMenuPortal align="left">
      <LiquidGlass variant="menu" borderRadius={16} className="flex overflow-hidden">
        {/* Categories Panel */}
        <div className="w-72 bg-white/20 border-r border-white/50 dark:bg-transparent dark:border-white/10">
          <div className="p-4 bg-white/30 border-b border-white/50 dark:bg-white/[0.04] dark:border-white/10">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FaTshirt className="text-brand-600" />
              All Categories
            </h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-brand-600 rounded-full animate-spin mx-auto mb-3"></div>
                <p className="text-gray-600 text-sm">Loading Categories...</p>
              </div>
            ) : (
              <div className="p-2">
                {publicCategories.length > 0 ? (
                  publicCategories.map((category: Category) => {
                    const hasSub = category.subcategories && category.subcategories.length > 0;
                    return (
                      <button
                        key={category.id}
                        onMouseEnter={() => handleCategoryClick(category.name)}
                        onClick={() =>
                          hasSub
                            ? handleCategoryClick(category.name)
                            : handleCategoryNavigate(category.name)
                        }
                        className={`w-full text-left px-4 py-3 rounded-md mb-1 font-medium transition-colors ${
                          activeCategory === category.name || selectedCategory === category.name
                            ? 'bg-brand-600 text-white'
                            : 'text-gray-700 hover:bg-brand-600 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>{category.name}</span>
                          {hasSub && (
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" />
                            </svg>
                          )}
                        </div>
                      </button>
                    )
                  })
                ) : (
                  <div className="p-4 text-center text-gray-500">
                    No categories available
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Subcategories Panel */}
        {activeCategoryObj && activeCategoryObj.subcategories && activeCategoryObj.subcategories.length > 0 && (
          <div className="w-64 bg-white/30 dark:bg-white/[0.03]">
            <div className="p-4 bg-brand-50/50 border-b border-white/50 dark:bg-brand-600/10 dark:border-white/10">
              <h4 className="font-bold text-gray-800">{activeCategoryObj.name}</h4>
              <p className="text-gray-600 text-sm mt-1">Choose from our collection</p>
            </div>
            <div className="p-2">
              {activeCategoryObj.subcategories.map((subCategory) => (
                <button
                  key={subCategory.id}
                  onClick={() => handleSubCategoryNavigate(activeCategoryObj.name, subCategory.name)}
                  className={`w-full text-left px-4 py-3 rounded-md mb-1 font-medium transition-colors ${
                    selectedSubCategory === subCategory.name && selectedCategory === activeCategoryObj.name
                      ? 'bg-brand-600 text-white'
                      : 'text-gray-700 hover:bg-brand-600 hover:text-white'
                  }`}
                >
                  {subCategory.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </LiquidGlass>
    </NavMenuPortal>
  )
}

export default CategoriesDropdown
