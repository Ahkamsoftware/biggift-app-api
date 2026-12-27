import { EmptyState } from "@/components/feedback/EmptyState";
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

import { ImpactHeader } from '@/components/PageHeader/ImpactHeader';
import Breadcrumb from '@/components/Blog/Breadcrub';
import CaseStudyCard from '@/components/CaseStudy/CaseStudyCard';
import ConsultationBanner from '@/components/CaseStudy/ConsultationBanner';
import Footer from '@/components/screens/Home/Footer';
import { useNavigate } from 'react-router-dom';
import { Reveal } from "@/components/ui/Reveal";

const CaseStudyListPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  const caseStudies = useSelector(selectCaseStudies);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const hasMore = useSelector(selectHasMore);
  const currentPage = useSelector(selectCurrentPage);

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

  const clearSearch = () => {
    setSearchTerm('');
  };

  const handleConsultationClick = () => {
    navigate('/contact');
  };

  const handleBrowseCatalogue = () => {
    navigate('/catalogue');
  };

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Case Studies' },
  ];

  const showResults = () => {
    document.getElementById('case-study-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-background">
      <ChatFloating />

      <ImpactHeader searchValue={searchTerm} onSearchChange={setSearchTerm} onSearchSubmit={showResults} />

      <main id="case-study-list" className="container mx-auto scroll-mt-24 px-4 py-8">
        <Breadcrumb items={breadcrumbItems} />

        {loading && caseStudies.length === 0 ? (
          <div className="py-20 text-center" role="status">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading case studies...</p>
          </div>
        ) : error && caseStudies.length === 0 ? (
          <div className="py-20 text-center" role="alert">
            <p className="text-destructive mb-4">Error loading case studies: {error}</p>
            <button onClick={() => dispatch(fetchCaseStudies({ page: 1, page_size: 9, search: debouncedSearch || undefined }))} className="btn-primary">
              Try Again
            </button>
          </div>
        ) : caseStudies.length > 0 ? (
          <>
            <div className="mb-8">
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
            </div>

            <Reveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {caseStudies.map((caseStudy) => (
                <CaseStudyCard key={caseStudy.id} caseStudy={caseStudy} />
              ))}
            </div>
            </Reveal>

            {hasMore && (
              <Reveal>
              <div className="text-center mb-12">
                <button
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="bg-background border border-border text-foreground px-8 py-3 rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors font-medium disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Load More Case Studies'}
                </button>
              </div>
              </Reveal>
            )}
          </>
        ) : (
          <EmptyState
            size="lg"
            mood={searchTerm ? "thinking" : "idle"}
            title={searchTerm ? `No case studies match "${searchTerm}"` : "No case studies yet"}
            description={searchTerm ? "Try different keywords, or clear the search to see everything." : "BIGGY is collecting success stories from our clients. Check back soon!"}
            action={searchTerm ? (
              <button onClick={clearSearch} className="bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition-colors">
                Clear search
              </button>
            ) : undefined}
          />
        )}

        <Reveal>
        <ConsultationBanner
          onPrimaryClick={handleConsultationClick}
          onSecondaryClick={handleBrowseCatalogue}
        />
        </Reveal>
      </main>

      <Footer />
    </div>
  );
};

export default CaseStudyListPage;
