


import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, SlidersHorizontal } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { SearchBar } from "@/components/ui/SearchBar";
import { SortDropdown } from "@/components/Product/SortDropdown";
import { FilterSidebar } from "@/components/Product/FilterSidebar";
import { ProductCardSkeleton } from "@/components/ui/product-skeleton";
import { ProductCard } from "@/components/Product/ProductCard";
import { RootState, AppDispatch } from '../lib/store';
import { fetchProducts, setFilters, clearFilters } from '../lib/features/productsSlice';
import Breadcrumb from '@/components/Blog/Breadcrub';
import ChatFloating from '@/components/Floating/ChatFloating';
import ClearFilter from '@/components/molecules/ClearFilter';
import Navbar from '@/components/Navbar/Navbar';
import { useLocation } from 'react-router-dom';
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";

export const ProductScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { products, filteredProducts, loading, error, filters } = useSelector(
    (state: RootState) => state.products
  );
  const searchParams = new URLSearchParams(location.search);
  const categoryParam = searchParams.get('category');
  const subCategoryParam = searchParams.get('subcategory') || searchParams.get('subCategory');

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Products', path: '/products' },
  ];

  if (categoryParam) {
    const formattedCategory = categoryParam.charAt(0).toUpperCase() + categoryParam.slice(1);
    if (subCategoryParam) {
      breadcrumbItems.push({ label: formattedCategory, path: `/products?category=${categoryParam}` });
      breadcrumbItems.push({ label: subCategoryParam } as any);
    } else {
      breadcrumbItems.push({ label: formattedCategory } as any);
    }
  } else {
    breadcrumbItems.push({ label: 'All Categories' } as any);
  }
  useEffect(() => {
    dispatch(fetchProducts());
    
    // Parse URL to set initial filters based on category and subCategory
    const lowerCategoryParam = categoryParam?.toLowerCase();

    if (lowerCategoryParam) {
      const initialFilters = {
        categoryFilters: {
          [lowerCategoryParam]: {
            includeAll: !subCategoryParam,
            subcategories: subCategoryParam ? [subCategoryParam] : []
          }
        }
      };
      dispatch(setFilters(initialFilters as any));
    } else {
      // Back on plain /products: drop the category filter from the previous URL.
      dispatch(setFilters({ categoryFilters: {} }));
    }
    // categoryParam/subCategoryParam are derived from location.search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch, location.search]);

  const handleSearchChange = (searchQuery: string) => {
    dispatch(setFilters({ searchQuery }));
  };

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-destructive mb-2">Error Loading Products</h1>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
    
      <ChatFloating />
      {/* Header */}
      {/* <div className="bg-background border-b border-border sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
            <Breadcrumb items={breadcrumbItems} />
            
          <h1 className="text-2xl font-bold mb-1">
            <FlipText as="span" onMount className="text-gray-900">Ultimate Corporate</FlipText>{' '}
            <FlipText as="span" onMount className="text-primary" startDelay={0.4}>Gifting Hub</FlipText>
          </h1>
          <p className="text-gray-600 text-md">Transform your corporate gifting strategy with our handpicked collection.</p>



          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            
          
            <div className="flex flex-col sm:flex-row gap-4 lg:items-center">
          
              <SortDropdown />
            </div>
          </div>
        </div>
      </div> */}
      {/* Main Content Section */}
      <Reveal hero>
      <div className=" border-b border-gray-200">
        <div className="max-w-full mx-auto px-6 py-4
                sm:mx-2 md:mx-4 lg:mx-8">
          <Breadcrumb items={breadcrumbItems} />
          <h1 className="text-2xl font-bold mb-1">
            <FlipText as="span" onMount className="text-gray-900">Ultimate Corporate</FlipText>{' '}
            <FlipText as="span" onMount className="text-primary" startDelay={0.4}>Gifting Hub</FlipText>
          </h1>
          <p className="text-gray-600 text-md">Transform your corporate gifting strategy with our handpicked collection.</p>
        </div>
      </div>
      </Reveal>
      <Reveal>
      <div className="max-w-full mx-auto px-4 sm:px-6 py-4
                sm:mx-2 md:mx-4 lg:mx-8 flex flex-col lg:flex-row lg:items-start gap-3 lg:gap-0">
        {/* Sidebar */}
        <div className="hidden lg:block w-80 p-4 shadow-sm">
          <ClearFilter />
        </div>

        {/* Mobile / tablet filter controls */}
        <div className="flex lg:hidden items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="flex-1 gap-2 rounded-2xl">
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[88vw] max-w-sm p-0 overflow-y-auto">
              <SheetTitle className="sr-only">Filters</SheetTitle>
              <FilterSidebar className="!w-full border-r-0" />
            </SheetContent>
          </Sheet>
          <div className="flex-1">
            <ClearFilter />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 lg:p-6 min-w-0">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <div className="text-sm text-gray-600 font-medium">
              {filteredProducts.length} Products Found
            </div>
            <SortDropdown />
          </div>
        </div>
      </div>
      </Reveal>

      <Reveal>
      <div className="max-w-full mx-auto px-4 sm:px-6 py-4
                sm:mx-2 md:mx-4 lg:mx-8 flex">

        <FilterSidebar className="hidden lg:block sticky top-[120px] h-[calc(100vh-120px)] overflow-y-auto" />


        <div className="flex-1 min-w-0 lg:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {loading && (
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading products...
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            products.length === 0 ? (
              <EmptyState
                size="lg"
                title="No gifts here yet"
                description="BIGGY is stocking the shelves with new corporate gifts. Check back soon!"
              />
            ) : (
              <EmptyState
                size="lg"
                mood="thinking"
                title="No gifts match your filters"
                description="BIGGY looked everywhere. Try a different search, or clear the filters to see every gift."
                action={
                  <Button variant="outline" onClick={() => dispatch(clearFilters())}>
                    Clear filters
                  </Button>
                }
              />
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product, i) => (
                <div key={product.id} className="stagger-item" style={{ ["--i" as string]: i }}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </Reveal>
    </div>
  );
};