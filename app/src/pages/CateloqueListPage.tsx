import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ChatFloating from '../components/Floating/ChatFloating';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchCatalogues, selectCatalogues, selectLoading, selectError, selectHasMore, selectCurrentPage } from '@/lib/features/catalogueSlice';
import CatalogueCard from '@/components/Cateloque/CatalogueCard';
import ConsultationBanner from '@/components/Cateloque/ConsultationBanner';
import Footer from '@/components/screens/Home/Footer';
import Breadcrumb from '@/components/Blog/Breadcrub';
import { CatalogueBookHeader } from '@/components/PageHeader/CatalogueBookHeader';
import cataloguePublicApi from '@/api/cataloguePublicApi';
import { Reveal } from "@/components/ui/Reveal";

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

  const clearSearch = () => {
    setSearchTerm('');
  };

  const showResults = () => {
    document.getElementById('catalogue-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative bg-gray-50 min-h-screen">
      <ChatFloating />
      <CatalogueBookHeader
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onSearchSubmit={showResults}
        categories={categories}
        onPickCategory={(id) => {
          setSelectedCategoryId(id);
          showResults();
        }}
      />

      <main id="catalogue-list" className="max-w-7xl mx-auto scroll-mt-24 px-4 py-8">
        <Breadcrumb items={[
          { label: 'Home', path: '/' },
          { label: 'Resources', path: '/resources' },
          { label: 'Catalogues', path: '' }
        ]} />

        <div className="mb-8">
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
        <Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {items.map(catalogue => (
            <CatalogueCard
              key={catalogue.id}
              catalogue={catalogue}
            />
          ))}
        </div>
        </Reveal>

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
           <EmptyState
            size="lg"
            mood={searchTerm ? "thinking" : "idle"}
            title={searchTerm ? `No catalogues match "${searchTerm}"` : "No catalogues yet"}
            description={searchTerm ? "Try different keywords, or clear the search to see everything." : "BIGGY is putting together fresh gift catalogues. Check back soon!"}
            action={searchTerm ? (
              <button onClick={clearSearch} className="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition-colors">
                Clear search
              </button>
            ) : undefined}
          />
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
        <Reveal>
        <ConsultationBanner />
        </Reveal>
      </main>

      <Footer />
    </div>
  );
};

export default CatalogueListPage;