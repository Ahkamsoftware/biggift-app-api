import { Seo } from "@/components/Seo";
import React, { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch } from '../lib/store';
import { fetchThemeDetail, selectThemeDetail, selectLoading, selectError } from '../lib/features/themesSlice';
import Breadcrumb from '@/components/Blog/Breadcrub';
import Footer from '@/components/screens/Home/Footer';
import ChatFloating from '../components/Floating/ChatFloating';
import { ArrowLeft, Check, Star } from 'lucide-react';

const ThemeViewPage: React.FC = () => {
  const { id: slug } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  
  const themeDetail = useSelector(selectThemeDetail);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  useEffect(() => {
    if (slug) {
      dispatch(fetchThemeDetail(slug));
    }
  }, [slug, dispatch]);

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Themes', path: '/themes' },
    { label: themeDetail?.title || 'Theme Details' },
  ];

  if (loading && !themeDetail) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading theme details...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <main className="flex-1 flex items-center justify-center py-12">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-destructive mb-4">Error loading theme</h2>
            <p className="text-muted-foreground mb-6">{error}</p>
            <button 
              onClick={() => slug && dispatch(fetchThemeDetail(slug))}
              className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-brand-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!themeDetail) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <main className="flex-1 flex items-center justify-center py-12">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="mb-6 flex justify-center">
              <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <h2 className="text-3xl font-bold text-foreground mb-4">Theme Not Found</h2>
            <p className="text-muted-foreground mb-8">
              The theme you're looking for doesn't exist or has been moved.
            </p>
            <Link 
              to="/themes"
              className="inline-flex items-center justify-center bg-primary text-white px-8 py-3 rounded-full font-semibold hover:bg-brand-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Themes
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Seo title={themeDetail.title} description={themeDetail.description} image={themeDetail.banner_image_url || themeDetail.thumbnail_image_url || undefined} />
      <ChatFloating />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <Reveal hero>
          <button
            onClick={() => navigate('/themes')}
            className="flex items-center text-muted-foreground hover:text-primary transition-colors mb-6 group"
          >
            <ArrowLeft className="w-4 h-4 mr-2 transform group-hover:-translate-x-1 transition-transform" />
            Back to Themes
          </button>

          <Breadcrumb items={breadcrumbItems} />
          </Reveal>

          <Reveal>
          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden mt-8">
            <div className="md:flex">
              {/* Theme Image */}
              <div className="md:w-1/2 bg-muted relative">
                <img 
                  src={themeDetail.banner_image_url || themeDetail.thumbnail_image_url || '/placeholder.svg'} 
                  alt={themeDetail.title}
                  className="w-full h-full object-cover min-h-[400px]"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/placeholder.svg';
                  }}
                />
                {themeDetail.is_featured && (
                  <div className="absolute top-4 left-4 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-sm font-bold flex items-center shadow-lg">
                    <Star className="w-4 h-4 mr-1 fill-current" />
                    Featured
                  </div>
                )}
              </div>

              {/* Theme Info */}
              <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center">
                <div className="flex flex-wrap gap-2 mb-4">
                  {themeDetail.theme_type && (
                    <span className="bg-brand-50 text-primary text-xs px-3 py-1 rounded-full font-medium border border-brand-100">
                      {themeDetail.theme_type}
                    </span>
                  )}
                  {themeDetail.selection_mode && (
                    <span className="bg-brand-50 text-primary text-xs px-3 py-1 rounded-full font-medium border border-brand-100">
                      Mode: {themeDetail.selection_mode}
                    </span>
                  )}
                </div>

                <FlipText as="h1" onMount className="text-3xl md:text-4xl font-bold text-foreground mb-4">{themeDetail.title}</FlipText>
                
                <p className="text-lg text-muted-foreground leading-relaxed mb-8">
                  {themeDetail.description}
                </p>

                {themeDetail.key_features && themeDetail.key_features.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-xl font-semibold mb-4 flex items-center">
                      <Sparkles className="w-5 h-5 mr-2 text-primary" />
                      Key Features
                    </h3>
                    <ul className="space-y-3">
                      {themeDetail.key_features.map((feature, index) => (
                        <li key={index} className="flex items-start">
                          <Check className="w-5 h-5 text-success-600 mr-3 shrink-0 mt-0.5" />
                          <span className="text-muted-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
          </Reveal>
        </div>
      </main>
      <Footer />
    </div>
  );
};

// Also needed for the Sparkles icon since it wasn't imported above
import { Sparkles } from 'lucide-react';
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";

export default ThemeViewPage;
