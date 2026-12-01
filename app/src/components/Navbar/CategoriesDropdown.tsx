import React from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { FaTshirt } from 'react-icons/fa'
import { RootState } from '../../lib/store'
import { useMenu } from '../../contexts/MenuContext'
import { Category } from '../../api/categoryApi'

const CategoriesDropdown: React.FC = () => {
  const navigate = useNavigate()
  const { 
    showCategoryDropdown, 
    activeCategory, 
    setActiveCategory,
    selectedCategory,
    selectedSubCategory,
    closeAll
  } = useMenu()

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

  const activeCategoryObj = publicCategories.find((c: Category) => c.name === activeCategory)

  return (
    <div className="absolute top-full left-0 mt-2 z-50">
      <div className="flex bg-white shadow-xl rounded-lg border border-gray-200 overflow-hidden">
        {/* Categories Panel */}
        <div className="w-72 bg-gray-50 border-r border-gray-200">
          <div className="p-4 bg-gray-100 border-b border-gray-200">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FaTshirt className="text-red-500" />
              All Categories
            </h3>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center">
                <div className="w-8 h-8 border-4 border-gray-200 border-t-red-500 rounded-full animate-spin mx-auto mb-3"></div>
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
                            ? 'bg-red-600 text-white'
                            : 'text-gray-700 hover:bg-red-600 hover:text-white'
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
          <div className="w-64 bg-white">
            <div className="p-4 bg-red-50 border-b border-gray-200">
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
                      ? 'bg-red-600 text-white'
                      : 'text-gray-700 hover:bg-red-600 hover:text-white'
                  }`}
                >
                  {subCategory.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default CategoriesDropdown
