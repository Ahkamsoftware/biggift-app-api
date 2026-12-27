import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../lib/store';
import ChatFloating from '../components/Floating/ChatFloating';

import Footer from '@/components/screens/Home/Footer';
import { fetchThemes } from '@/lib/features/themesSlice';
import { ThemeShowcaseHeader } from '@/components/PageHeader/ThemeShowcaseHeader';
import { EmptyState } from '@/components/feedback/EmptyState';
import Breadcrumb from '@/components/Blog/Breadcrub';
import ThemeCard from '@/components/Themes/ThemeCard';
import NeedCustomCatalogue from '@/components/Themes/NeedCustomCatalogue';
import { Reveal } from "@/components/ui/Reveal";

const ThemesPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { items: themes, loading, error } = useSelector((state: RootState) => state.themes);

  const [searchTerm, setSearchTerm] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchTerm.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    dispatch(fetchThemes(search ? { search } : undefined));
  }, [dispatch, search]);

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Themes' },
  ];

  const navigate = useNavigate();

  const handleThemeViewAll = (slug: string) => {
    navigate(`/themes/${slug}`);
  };


  const showResults = () => {
    document.getElementById('theme-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-background">
         
          
          {/* Floating Components */}
          <ChatFloating />
      <ThemeShowcaseHeader searchValue={searchTerm} onSearchChange={setSearchTerm} onSearchSubmit={showResults} />

          <div className="container mx-auto px-4 py-6">
         {/* Hero Section */}

      <Reveal>
      <section id="theme-list" className="container mx-auto scroll-mt-24 px-4 pb-16">
        <h2 className="text-2xl md:text-3xl font-bold mb-8">
          Explore All <span className="text-primary">Themes</span>
       </h2>

        {loading ? (
          <div className="py-20 text-center" role="status">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading themes...</p>
          </div>
        ) : error ? (
          <div className="py-20 text-center" role="alert">
            <p className="text-destructive mb-4">Error loading themes: {error}</p>
            <button onClick={() => dispatch(fetchThemes(search ? { search } : undefined))} className="btn-primary">
              Try Again
            </button>
          </div>
        ) : themes.length === 0 ? (
          <EmptyState
            size="lg"
            mood={search ? "thinking" : "idle"}
            title={search ? `No themes match "${search}"` : "No themes yet"}
            description={search ? "Try different keywords, or clear the search to see everything." : "Check back soon!"}
            action={search ? (
              <button onClick={() => setSearchTerm('')} className="btn-primary">
                Clear search
              </button>
            ) : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {themes.map((theme) => (
              <ThemeCard key={theme.id} theme={theme} onViewAll={() => handleThemeViewAll(theme.slug)} />
            ))}
          </div>
        )}
       </section>
      </Reveal>

       {/* Need Custom Catalogue Section */}
       <Reveal>
       <NeedCustomCatalogue />
       </Reveal>
      
       {/* Footer */}
       
       </div>
<Footer />
          </div>
    // <div className="min-h-screen bg-background">
     
      
  );
};

export default ThemesPage;