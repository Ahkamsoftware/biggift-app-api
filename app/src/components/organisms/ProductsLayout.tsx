import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/lib/store';
import { fetchProducts } from '@/lib/features/productsSlice';
import FilterSidebar from '@/components/molecules/FilterSidebar';
import SortDropdown from '@/components/molecules/SortDropdown';
import ProductGrid from './ProductGrid';
import Header from './Header';
import Breadcrumb from '../Blog/Breadcrub';
import ContactUsFloating from '../Floating/ContactUsFloating';
import ChatFloating from '../Floating/ChatFloating';

const ProductsLayout: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { filteredProducts } = useSelector((state: RootState) => state.products);
const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Products', path: '/products' },
    { label: 'Apparels' },
  ];
  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  return (
    <div className="min-h-screen bg-gray-50">
    {/* Floating Components */}
      {/* <ContactUsFloating /> */}
      <ChatFloating />
       
      {/* Main Content Section */}
      <div className=" border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
            <Breadcrumb items={breadcrumbItems} />
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Ultimate Corporate Gifting Hub</h1>
          <p className="text-gray-600 text-md">Transform your corporate gifting strategy with our handpicked collection.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto flex ">
        {/* Sidebar */}
        <FilterSidebar />

        {/* Main Content */}
        <div className="flex-1 p-6 bg-gray-50">
          {/* Top Bar */}
          <div className="flex justify-between items-center mb-4">
            <div className="text-sm text-gray-600 font-medium">
              {filteredProducts.length} Products Found
            </div>
            <SortDropdown />
          </div>

          {/* Product Grid */}
          <ProductGrid />
        </div>
      </div>
    </div>
  );
};

export default ProductsLayout;