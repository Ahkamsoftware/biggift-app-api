import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ChatFloating from '../components/Floating/ChatFloating';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchCatalogues, selectCatalogues, selectLoading, selectError, selectHasMore, selectCurrentPage } from '@/lib/features/catalogueSlice';
import CatalogueCard from '@/components/Cateloque/CatalogueCard';
import ConsultationBanner from '@/components/Cateloque/ConsultationBanner';
import Footer from '@/components/screens/Home/Footer';
import Breadcrumb from '@/components/Blog/Breadcrub';
import { Gift, Heart, Search, Sparkles } from 'lucide-react';
import cataloguePublicApi from '@/api/cataloguePublicApi';
import { Input } from '@/components/ui/input';

const bgIcons = [
  { Icon: Gift, className: "top-10 left-8 w-10 h-10 animate-bounce text-brand-600 opacity-60" },
  { Icon: Gift, className: "top-32 right-16 w-8 h-8 animate-pulse text-brand-600 opacity-40" },
  { Icon: Heart, className: "bottom-16 right-24 w-12 h-12 animate-bounce text-brand-600 opacity-50" },
  { Icon: Sparkles, className: "bottom-20 left-16 w-10 h-10 animate-spin-slow text-brand-600 opacity-40" },
  { Icon: Heart, className: "top-1/3 left-1/2 w-8 h-8 animate-pulse text-brand-600 opacity-40" },
];

const CatalogueListPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  
  const items = useSelector(selectCatalogues);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const hasMore = useSelector(selectHasMore);
  const currentPage = useSelector(selectCurrentPage);

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  const [categories, setCategories] = useState<Array<{id: number; name: string}>>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  // Fetch categories
  useEffect(() => {
    cataloguePublicApi.getCategories().then((data) => {
      if (Array.isArray(data)) {
        setCategories(data);
      }
    });
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load catalogue data
  useEffect(() => {
    dispatch(fetchCatalogues({
      page: 1,
      page_size: 9,
      search: debouncedSearch || undefined,
      category_id: selectedCategoryId || undefined,
    }));
  }, [dispatch, debouncedSearch, selectedCategoryId]);

  const handleLoadMore = useCallback(() => {
    dispatch(fetchCatalogues({
      page: currentPage + 1,
      page_size: 9,
      search: debouncedSearch || undefined,
      category_id: selectedCategoryId || undefined,
    }));
  }, [dispatch, currentPage, debouncedSearch, selectedCategoryId]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  return (
    <div className="relative bg-gray-50 min-h-screen">
      <ChatFloating />
      <section className="relative bg-brand-100 py-20 overflow-hidden">
        {bgIcons.map(({ Icon, className }, idx) => (
          <Icon key={idx} className={`absolute ${className}`} />
        ))}

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h1 className="text-5xl font-bold text-foreground mb-6">
              Product Catalogue
            </h1>
            <div className="max-w-3xl mx-auto flex flex-col items-center gap-6">
              <p className="text-xl text-muted-foreground leading-relaxed">
                Discover our collection of premium corporate gifts and branded merchandise. Find the perfect products to elevate your brand.
              </p>
              <a
                href="/download/full-catalogue.pdf"
                className="bg-brand-600 text-white px-6 py-3 rounded font-semibold shadow hover:bg-brand-700 transition inline-block"
                download
              >
                Download Full Catalogue
              </a>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <Breadcrumb items={[
          { label: 'Home', path: '/' },
          { label: 'Resources', path: '/resources' },
          { label: 'Catalogues', path: '' }
        ]} />

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              All Catalogues
              {searchTerm && (
                <span className="text-muted-foreground text-lg font-normal ml-2">
                  ({items.length} result{items.length !== 1 ? 's' : ''} for "{searchTerm}")
                </span>
              )}
            </h2>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-auto">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <Input
              type="text"
              placeholder="Search catalogues..."
              value={searchTerm}
              onChange={handleSearchChange} className="pl-10 pr-10 w-full sm:w-64 rounded-lg"
            />
            {searchTerm && (
              <button
                onClick={clearSearch}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-8">
            <button
              onClick={() => setSelectedCategoryId(null)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors border ${
                selectedCategoryId === null
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors border ${
                  selectedCategoryId === cat.id
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Catalogue Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {items.map(catalogue => (
            <CatalogueCard
              key={catalogue.id}
              catalogue={catalogue}
            />
          ))}
        </div>

        {loading && items.length === 0 && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-600 mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading catalogues...</p>
          </div>
        )}

        {error && items.length === 0 && (
          <div className="text-center py-12 text-destructive text-lg">Failed to load catalogues: {error}</div>
        )}

        {!loading && !error && items.length === 0 && (
           <div className="text-center py-12">
             <div className="mb-4">
               <svg className="w-16 h-16 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
               </svg>
             </div>
             <h3 className="text-xl font-semibold text-foreground mb-2">No catalogues found</h3>
             <p className="text-muted-foreground mb-4">
               {searchTerm 
                 ? `No catalogues match "${searchTerm}". Try different keywords.` 
                 : "We're working on adding new catalogues. Please check back soon!"
               }
             </p>
             {searchTerm && (
               <button 
                 onClick={clearSearch} 
                 className="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition-colors"
               >
                 Clear Search
               </button>
             )}
           </div>
        )}

        {/* Load More Button */}
        {hasMore && (
          <div className="text-center mb-12">
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="bg-background border border-border text-foreground px-8 py-3 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors font-medium disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load More Catalogues'}
            </button>
          </div>
        )}

        {/* Consultation Banner CTA */}
        <ConsultationBanner />
      </main>

      <Footer />
    </div>
  );
};

export default CatalogueListPage;