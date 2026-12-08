import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchVendorCatalog } from '@/lib/features/vendorCatalogSlice';
import { productApi } from '@/api/productApi';
import { 
  Search, 
  Filter, 
  RefreshCw, 
  SlidersHorizontal, 
  ChevronLeft, 
  ChevronRight,
  Package,
  Check,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Dropdown from '@/components/atoms/Dropdown';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function VendorCatalog() {
  const dispatch = useDispatch<AppDispatch>();
  const { products, loading, error, pagination } = useSelector(
    (state: RootState) => state.vendorCatalog
  );

  // Filter and Query States
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name');
  const [sortDesc, setSortDesc] = useState<boolean>(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);

  // Categories list fetched from public API
  const [categories, setCategories] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  // Quick View Modal
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  // Debounce search query
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1); // Reset to page 1 on new search
    }, 400);

    return () => clearTimeout(handler);
  }, [search]);

  // Load categories on mount
  useEffect(() => {
    const loadCategories = async () => {
      setCategoriesLoading(true);
      try {
        const data = await productApi.getPublicCategories();
        setCategories(data);
      } catch (err) {
        console.error('Failed to load categories', err);
      } finally {
        setCategoriesLoading(false);
      }
    };
    loadCategories();
  }, []);

  // Fetch catalog on query parameter changes
  useEffect(() => {
    const params: any = {
      page,
      size: pageSize,
      sort_by: sortBy,
      sort_desc: sortDesc,
    };

    if (debouncedSearch.trim()) {
      params.search = debouncedSearch;
    }

    if (categoryId && categoryId !== 'all') {
      params.category_id = parseInt(categoryId);
    }

    dispatch(fetchVendorCatalog(params));
  }, [dispatch, page, pageSize, debouncedSearch, categoryId, sortBy, sortDesc]);

  const handleClearFilters = () => {
    setSearch('');
    setCategoryId('all');
    setSortBy('name');
    setSortDesc(false);
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && (!pagination || newPage <= pagination.total_pages)) {
      setPage(newPage);
    }
  };

  const handleSortChange = (value: string) => {
    if (value === 'name-asc') {
      setSortBy('name');
      setSortDesc(false);
    } else if (value === 'name-desc') {
      setSortBy('name');
      setSortDesc(true);
    } else if (value === 'price-asc') {
      setSortBy('price');
      setSortDesc(false);
    } else if (value === 'price-desc') {
      setSortBy('price');
      setSortDesc(true);
    } else if (value === 'created_at-desc' || value === 'newest') {
      setSortBy('created_at');
      setSortDesc(true);
    }
    setPage(1);
  };

  const handleOpenQuickView = (product: any) => {
    setSelectedProduct(product);
    setIsQuickViewOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Browse Catalog</h2>
          <p className="text-sm text-gray-500 mt-1">
            Explore products published and curated specifically for your store.
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => dispatch(fetchVendorCatalog({ page, size: pageSize, search: debouncedSearch, sort_by: sortBy, sort_desc: sortDesc, category_id: categoryId !== 'all' ? parseInt(categoryId) : undefined }))}
          className="border-brand-100 text-brand-700 hover:bg-brand-50"
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Sync Catalog
        </Button>
      </div>

      {/* Filters and Search Bar */}
      <Card className="border-brand-100 shadow-sm">
        <CardContent className="p-4 md:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search Input */}
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search catalog by name, sku, or keywords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 border-gray-200 focus-visible:ring-brand-600 focus-visible:border-brand-600"
              />
            </div>

            {/* Category Select */}
            <Dropdown
              value={categoryId}
              onChange={(value) => {
                setCategoryId(value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Categories' },
                ...categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
              ]}
              placeholder="All Categories"
            />

            {/* Sorting Select */}
            <Dropdown
              value={`${sortBy}-${sortDesc ? 'desc' : 'asc'}`}
              onChange={handleSortChange}
              options={[
                { value: 'name-asc', label: 'Name (A - Z)' },
                { value: 'name-desc', label: 'Name (Z - A)' },
                { value: 'price-asc', label: 'Price (Low to High)' },
                { value: 'price-desc', label: 'Price (High to Low)' },
                { value: 'created_at-desc', label: 'Newest Added' },
              ]}
              placeholder="Sort by"
            />
          </div>

          {/* Active Filters Clear Options */}
          {(debouncedSearch || categoryId !== 'all' || sortBy !== 'name' || sortDesc) && (
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
              <span className="text-gray-500">
                Active filters detected.
              </span>
              <button
                onClick={handleClearFilters}
                className="text-brand-600 hover:text-brand-700 font-medium transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Grid Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} className="border-gray-100 animate-pulse overflow-hidden">
              <div className="aspect-square bg-gray-200" />
              <CardContent className="p-4 space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-5 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
                <div className="h-8 bg-gray-200 rounded w-full mt-4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card className="border-destructive/30 bg-destructive/5 p-8 text-center">
          <CardContent className="flex flex-col items-center justify-center space-y-4">
            <AlertTriangle className="h-12 w-12 text-brand-600" />
            <h3 className="text-lg font-semibold text-destructive">Failed to load catalog products</h3>
            <p className="text-sm text-destructive max-w-md">
              {error}
            </p>
            <Button
              onClick={() => dispatch(fetchVendorCatalog({ page, size: pageSize, search: debouncedSearch, sort_by: sortBy, sort_desc: sortDesc, category_id: categoryId !== 'all' ? parseInt(categoryId) : undefined }))}
              className="bg-brand-600 hover:bg-brand-700 text-white"
            >
              Retry Connection
            </Button>
          </CardContent>
        </Card>
      ) : products.length === 0 ? (
        <Card className="border-gray-200 p-12 text-center">
          <CardContent className="flex flex-col items-center justify-center space-y-4">
            <Package className="h-16 w-16 text-gray-300" />
            <h3 className="text-lg font-semibold text-gray-800">No products found</h3>
            <p className="text-sm text-gray-500 max-w-sm">
              We couldn't find any products in your catalog. Try adjusting your search keywords or category filters.
            </p>
            {(debouncedSearch || categoryId !== 'all') && (
              <Button
                variant="outline"
                onClick={handleClearFilters}
                className="border-brand-100 text-brand-700 hover:bg-brand-50"
              >
                Reset Filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <Card 
                key={product.id} 
                className="group border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col h-full"
              >
                {/* Product Thumbnail */}
                <div className="relative overflow-hidden aspect-square bg-gray-50">
                  <img
                    src={product.thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600'}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600';
                    }}
                  />
                  {product.is_customizable && (
                    <Badge className="absolute top-3 left-3 bg-brand-600 hover:bg-brand-700 text-white font-medium">
                      Customizable
                    </Badge>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <Button
                      size="sm"
                      className="bg-white text-gray-900 hover:bg-gray-100 shadow-sm"
                      onClick={() => handleOpenQuickView(product)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Quick View
                    </Button>
                  </div>
                </div>

                {/* Product Details */}
                <CardContent className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs uppercase font-semibold text-brand-600 tracking-wider">
                      {product.subcategory?.name || 'Catalog Product'}
                    </span>
                    <h3 className="font-semibold text-gray-900 mt-1 line-clamp-1 group-hover:text-brand-600 transition-colors">
                      {product.name}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      SKU: {product.sku}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      {product.offer_price ? (
                        <div className="flex items-baseline space-x-1.5">
                          <span className="text-base font-bold text-gray-900">
                            ₹{Number(product.offer_price).toLocaleString()}
                          </span>
                          <span className="text-xs text-gray-400 line-through">
                            ₹{Number(product.base_price).toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-base font-bold text-gray-900">
                          ₹{Number(product.base_price).toLocaleString()}
                        </span>
                      )}
                      <p className="text-xs text-gray-400">Excl. Tax ({product.tax_rate}%)</p>
                    </div>
                    
                    <Badge variant="outline" className="border-gray-200 text-gray-500 text-xs">
                      ID: {product.id}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination Controls */}
          {pagination && pagination.total_pages > 1 && (
            <div className="flex items-center justify-between pt-6 border-t border-gray-100">
              <span className="text-xs text-gray-500">
                Showing {products.length} of {pagination.total_count} products
              </span>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1 || loading}
                  className="h-8 border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Prev
                </Button>
                <div className="text-xs text-gray-700 font-medium px-2">
                  Page {page} of {pagination.total_pages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === pagination.total_pages || loading}
                  className="h-8 border-gray-200 text-gray-700 hover:bg-gray-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick View Dialog Modal */}
      {selectedProduct && (
        <Dialog open={isQuickViewOpen} onOpenChange={setIsQuickViewOpen}>
          <DialogContent layout="sections" className="max-w-2xl border-brand-100">
            <DialogHeader className="shrink-0 border-b pr-12 px-6 pt-6 pb-4">
              <DialogTitle className="text-xl font-bold text-gray-900">
                {selectedProduct.name}
              </DialogTitle>
              <DialogDescription className="text-xs font-semibold text-brand-600 uppercase tracking-wider">
                Category: {selectedProduct.subcategory?.name || 'N/A'}
              </DialogDescription>
            </DialogHeader><div data-dialog-body="" className="flex-1 min-h-0 overflow-y-auto px-6 py-5">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {/* Left Column: Image */}
              <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden border">
                <img
                  src={selectedProduct.thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600'}
                  alt={selectedProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Right Column: Specifications and details */}
              <div className="flex flex-col justify-between">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-400 uppercase">Product Description</h4>
                    <p className="text-sm text-gray-700 mt-1 line-clamp-4 leading-relaxed">
                      {selectedProduct.description || 'No description provided for this curated catalog product.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase">SKU</h4>
                      <p className="text-sm font-medium text-gray-800">{selectedProduct.sku}</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase">Status</h4>
                      <Badge className="bg-success-100 text-success-800 hover:bg-success-200 border-none text-xs mt-0.5">
                        {selectedProduct.status || 'Active'}
                      </Badge>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase">Tax Rate</h4>
                      <p className="text-sm font-medium text-gray-800">{selectedProduct.tax_rate}% GST</p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase">Customization</h4>
                      <p className="text-sm font-medium text-gray-800">
                        {selectedProduct.is_customizable ? 'Supported' : 'No'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-gray-400 uppercase">Price Breakdown</h4>
                    {selectedProduct.offer_price ? (
                      <div className="flex items-baseline space-x-2 mt-1">
                        <span className="text-2xl font-bold text-gray-900">
                          ₹{Number(selectedProduct.offer_price).toLocaleString()}
                        </span>
                        <span className="text-sm text-gray-400 line-through">
                          ₹{Number(selectedProduct.base_price).toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-2xl font-bold text-gray-900 mt-1 block">
                        ₹{Number(selectedProduct.base_price).toLocaleString()}
                      </span>
                    )}
                  </div>
                  
                  <Button 
                    className="bg-brand-600 hover:bg-brand-700 text-white"
                    onClick={() => setIsQuickViewOpen(false)}
                  >
                    <Check className="h-4 w-4 mr-2" />
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </div></DialogContent>
        </Dialog>
      )}
    </div>
  );
}
