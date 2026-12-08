import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../lib/store';
import ContactUsFloating from '../components/Floating/ContactUsFloating';
import ChatFloating from '../components/Floating/ChatFloating';

import Footer from '@/components/screens/Home/Footer';
import { fetchThemes } from '@/lib/features/themesSlice';
import HeroSection from '@/components/Themes/HeroSection';
import Breadcrumb from '@/components/Blog/Breadcrub';
import ThemeCard from '@/components/Themes/ThemeCard';
import NeedCustomCatalogue from '@/components/Themes/NeedCustomCatalogue';

const ThemesPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { items: themes, loading, error } = useSelector((state: RootState) => state.themes);

  useEffect(() => {
    dispatch(fetchThemes());
  }, [dispatch]);

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Themes' },
  ];

  const navigate = useNavigate();

  const handleThemeViewAll = (slug: string) => {
    navigate(`/themes/${slug}`);
  };

  const handleRequestCatalogue = () => {
    console.log('Request custom catalogue');
    // Open modal or navigate to request form
  };

  const handleContactSales = () => {
    console.log('Contact sales team');
    // Open contact modal or navigate to contact page
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
      
        <div className="container mx-auto px-4 py-16 text-center">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-48 mx-auto mb-4"></div>
            <div className="h-4 bg-muted rounded w-96 mx-auto"></div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
      
        <div className="container mx-auto px-4 py-16 text-center">
          <div className="text-destructive">
            <h2 className="text-2xl font-bold mb-4">Error Loading Themes</h2>
            <p>{error}</p>
            <button 
              onClick={() => dispatch(fetchThemes())}
              className="mt-4 bg-brand-600 text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
         
          
          {/* Floating Components */}
          {/* <ContactUsFloating /> */}
          <ChatFloating />
      <HeroSection />

          <div className="container mx-auto px-4 py-6">
         {/* Hero Section */}
     
      <section className="container mx-auto px-4 pb-16">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-8">
          All Themes
       </h2>
        
        {/* Theme Cards Grid */}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {themes.map((theme) => (
           <ThemeCard
              key={theme.id}
              theme={theme}
              onViewAll={() => handleThemeViewAll(theme.slug)}
             />
           ))}
         </div>
       </section>
      
       {/* Need Custom Catalogue Section */}
       <NeedCustomCatalogue 
         onRequestCatalogue={handleRequestCatalogue}
         onContactSales={handleContactSales}
     />
      
       {/* Footer */}
       
       </div>
<Footer />
          </div>
    // <div className="min-h-screen bg-background">
     
      
    //   {/* Hero Section */}
    //   <HeroSection />
      
    //   {/* Breadcrumb */}
    //   <div className="container mx-auto px-4 py-6">
    //     <Breadcrumb items={breadcrumbItems} />
    //   </div>
      
    //   {/* All Product Catalogues Section */}
    //   <section className="container mx-auto px-4 pb-16">
    //     <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-8">
    //       All Themes
    //     </h2>
        
    //     {/* Theme Cards Grid */}
    //     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
    //       {themes.map((theme) => (
    //         <ThemeCard
    //           key={theme.id}
    //           theme={theme}
    //           onViewAll={() => handleThemeViewAll(theme.id)}
    //         />
    //       ))}
    //     </div>
    //   </section>
      
    //   {/* Need Custom Catalogue Section */}
    //   <NeedCustomCatalogue 
    //     onRequestCatalogue={handleRequestCatalogue}
    //     onContactSales={handleContactSales}
    //   />
      
    //   {/* Footer */}
    //   <Footer />
      
    //   {/* Floating Buttons */}
    //   <div className="fixed left-4 top-1/2 transform -translate-y-1/2 z-50">
    //     <ContactUsFloating />
    //   </div>
    //   <div className="fixed bottom-6 right-6 z-50">
    //     <ChatFloating />
    //   </div>
    // </div>
  );
};

export default ThemesPage;