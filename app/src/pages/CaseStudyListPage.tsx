import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ChatFloating from '../components/Floating/ChatFloating';
import {
  fetchCaseStudies,
  selectCaseStudies,
  selectLoading,
  selectError,
  selectHasMore,
  selectCurrentPage,
} from '../lib/features/caseStudiesSlice';
import { AppDispatch } from '../lib/store';

import { Gift, Heart, Sparkles, Search } from 'lucide-react';
import Breadcrumb from '@/components/Blog/Breadcrub';
import CaseStudyCard from '@/components/CaseStudy/CaseStudyCard';
import ConsultationBanner from '@/components/CaseStudy/ConsultationBanner';
import Footer from '@/components/screens/Home/Footer';

const CaseStudyListPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  const caseStudies = useSelector(selectCaseStudies);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const hasMore = useSelector(selectHasMore);
  const currentPage = useSelector(selectCurrentPage);

  const bgIcons = [
    { Icon: Gift, className: 'top-10 left-8 w-10 h-10 animate-bounce text-red-400 opacity-60' },
    { Icon: Gift, className: 'top-32 right-16 w-8 h-8 animate-pulse text-red-300 opacity-40' },
    { Icon: Heart, className: 'bottom-16 right-24 w-12 h-12 animate-bounce text-red-400 opacity-50' },
    { Icon: Sparkles, className: 'bottom-20 left-16 w-10 h-10 animate-spin-slow text-red-300 opacity-40' },
    { Icon: Heart, className: 'top-1/3 left-1/2 w-8 h-8 animate-pulse text-red-300 opacity-40' },
  ];

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch case studies on mount and when search changes
  useEffect(() => {
    dispatch(fetchCaseStudies({
      page: 1,
      page_size: 9,
      search: debouncedSearch || undefined,
    }));
  }, [dispatch, debouncedSearch]);

  const handleLoadMore = useCallback(() => {
    dispatch(fetchCaseStudies({
      page: currentPage + 1,
      page_size: 9,
      search: debouncedSearch || undefined,
    }));
  }, [dispatch, currentPage, debouncedSearch]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  const handleConsultationClick = () => {
    console.log('Request consultation clicked');
  };

  const handleDownloadClick = () => {
    console.log('Download all case studies clicked');
  };

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Case Studies' },
  ];

  if (loading && caseStudies.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading case studies...</p>
        </div>
      </div>
    );
  }

  if (error && caseStudies.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">Error loading case studies: {error}</p>
          <button onClick={() => dispatch(fetchCaseStudies({ page: 1, page_size: 9 }))} className="btn-primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <ChatFloating />

      <section className="relative bg-red-100 py-20 overflow-hidden">
        {bgIcons.map(({ Icon, className }, idx) => (
          <Icon key={idx} className={`absolute ${className}`} />
        ))}

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h1 className="text-5xl font-bold text-foreground mb-6">
              Success Stories
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Discover how organizations across industries have transformed their business relationships 
              and achieved remarkable results through strategic corporate gifting initiatives.
            </p>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 py-8">
        {caseStudies.length > 0 ? (
          <>
            <Breadcrumb items={breadcrumbItems} />

            <div className="mb-8 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  All Case Studies
                  {searchTerm && (
                    <span className="text-muted-foreground text-lg font-normal ml-2">
                      ({caseStudies.length} result{caseStudies.length !== 1 ? 's' : ''} for "{searchTerm}")
                    </span>
                  )}
                </h2>
              </div>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search case studies..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                  className="pl-10 pr-10 py-2 w-64 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm"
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {caseStudies.map((caseStudy) => (
                <CaseStudyCard key={caseStudy.id} caseStudy={caseStudy} />
              ))}
            </div>

            {hasMore && (
              <div className="text-center mb-12">
                <button
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="bg-background border border-border text-foreground px-8 py-3 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors font-medium disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Load More Case Studies'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <div className="mb-4">
              <svg className="w-16 h-16 mx-auto text-neutral-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">No case studies found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm 
                ? `No case studies match "${searchTerm}". Try different keywords.` 
                : "We're working on adding new case studies. Please check back soon!"
              }
            </p>
            {searchTerm && (
              <button 
                onClick={clearSearch} 
                className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Clear Search
              </button>
            )}
          </div>
        )}

        <ConsultationBanner 
          onPrimaryClick={handleConsultationClick}
          onSecondaryClick={handleDownloadClick}
        />
      </main>

      <Footer />
    </div>
  );
};

export default CaseStudyListPage;
