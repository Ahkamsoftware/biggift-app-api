import { Seo } from "@/components/Seo";
import React, { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import ChatFloating from '../components/Floating/ChatFloating';
import {
  fetchCaseStudyDetail,
  selectCaseStudyDetail,
  selectLoading,
  selectError,
} from '../lib/features/caseStudiesSlice';
import { AppDispatch } from '../lib/store';
import Breadcrumb from '@/components/Blog/Breadcrub';
import ConsultationBanner from '@/components/CaseStudy/ConsultationBanner';
import Footer from '@/components/screens/Home/Footer';

import { Building, Calendar, CheckCircle, Eye, User } from 'lucide-react';
import { safeHtml } from '@/utils/safeHtml';
import FlipText from "@/motion/FlipText";
import { Reveal } from "@/components/ui/Reveal";

const ContentSection: React.FC<{ 
  title: string; 
  htmlContent?: string | null;
  isEmpty?: boolean;
}> = ({ title, htmlContent, isEmpty = false }) => {
  if (isEmpty || !htmlContent) return null;
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
      <div 
        className="text-gray-700 leading-relaxed text-lg prose max-w-none"
        dangerouslySetInnerHTML={safeHtml(htmlContent)}
      />
    </div>
  );
};

const CaseStudyViewPage: React.FC = () => {
  const { id: slug } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  
  const caseStudyDetail = useSelector(selectCaseStudyDetail);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  useEffect(() => {
    if (slug) {
      dispatch(fetchCaseStudyDetail(slug));
    }
  }, [slug, dispatch]);

  const handleConsultationClick = () => {
    navigate('/contact');
  };

  const handleMoreCaseStudies = () => {
    navigate('/case-studies');
  };

  if (loading && !caseStudyDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading case study...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">Error loading case study: {error}</p>
          <Link to="/case-studies" className="btn-primary">
            Back to Case Studies
          </Link>
        </div>
      </div>
    );
  }

  if (!caseStudyDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Case Study Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The case study you're looking for doesn't exist or has been moved.
          </p>
          <Link to="/case-studies" className="btn-primary">
            Back to Case Studies
          </Link>
        </div>
      </div>
    );
  }

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Case Studies', path: '/case-studies' },
    { label: caseStudyDetail.title },
  ];

  const imageUrl = caseStudyDetail.media?.desktop_banner || caseStudyDetail.media?.thumbnail;

  return (
    <div className="min-h-screen bg-background">
      <Seo title={caseStudyDetail.title} />
      <ChatFloating />

      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <Reveal hero>
        <Breadcrumb items={breadcrumbItems} />

        {/* Back to Case Studies Link */}
        <div className="mb-6">
          <Link
            to="/case-studies"
            className="inline-flex items-center space-x-2 text-brand-600 hover:text-brand-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Back To Case Studies</span>
          </Link>
        </div>
        </Reveal>

        <Reveal>
        <div className="max-w-7xl mx-auto">
          {/* Tags */}
          <div className="flex gap-2 mb-4">
            {caseStudyDetail.is_featured && (
              <span className="px-3 py-1 rounded text-sm font-medium bg-gray-600 text-white">
                Featured
              </span>
            )}
            {caseStudyDetail.industry && (
              <span className="px-3 py-1 rounded text-sm font-medium bg-brand-600 text-white">
                {caseStudyDetail.industry}
              </span>
            )}
          </div>

          {/* Title */}
          <FlipText as="h1" onMount className="text-4xl font-bold text-gray-900 mb-2">{caseStudyDetail.title}</FlipText>

          {/* Company Info */}
          <div className="flex items-center gap-2 mb-6">
            <Building className="w-5 h-5 text-gray-600" />
            <span className="text-gray-700 font-medium">{caseStudyDetail.client_name}</span>
          </div>

          <div className="bg-brand-50 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-4">
              <div className="flex-1">
                {/* Meta Information Row */}
                <div className="flex flex-wrap gap-6 text-sm mb-4">
                  {caseStudyDetail.published_at && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-700">
                        {new Date(caseStudyDetail.published_at).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {caseStudyDetail.duration && (
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-700">Duration: {caseStudyDetail.duration}</span>
                    </div>
                  )}
                </div>

                {/* Authors Row */}
                <div className="flex flex-wrap items-center gap-4 text-sm pt-4 border-t border-brand-100">
                  {caseStudyDetail.author_name && (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-600" />
                      <span className="text-gray-700">{caseStudyDetail.author_name}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          {imageUrl && (
            <div className="mb-8">
              <img 
                src={imageUrl} 
                alt={caseStudyDetail.title}
                className="w-full h-64 md:h-96 object-cover rounded-lg shadow-sm"
                loading="lazy"
                onError={(e) => {
                  { const img = e.currentTarget as HTMLImageElement; if (!img.src.endsWith("/placeholder.svg")) img.src = "/placeholder.svg"; }
                }}
              />
            </div>
          )}

          <ContentSection title="The Challenge" htmlContent={caseStudyDetail.challenge} isEmpty={!caseStudyDetail.challenge} />
          <ContentSection title="Our Solution" htmlContent={caseStudyDetail.solution} isEmpty={!caseStudyDetail.solution} />
          <ContentSection title="Implementation Process" htmlContent={caseStudyDetail.implementation_process} isEmpty={!caseStudyDetail.implementation_process} />
          <ContentSection title="Implementation Details" htmlContent={caseStudyDetail.implementation_details} isEmpty={!caseStudyDetail.implementation_details} />
          <ContentSection title="Results" htmlContent={caseStudyDetail.result} isEmpty={!caseStudyDetail.result} />
          
          {caseStudyDetail.highlights && caseStudyDetail.highlights.length > 0 && (
            <div className="bg-brand-50 rounded-xl p-6 sm:p-8 mb-12">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-6 sm:mb-8">
                Outstanding Results
              </h2>
              
              <div className="max-w-7xl mx-auto space-y-4">
                {caseStudyDetail.highlights.map((highlight, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <CheckCircle className="w-6 h-6 text-success-600 flex-shrink-0 mt-0.5" />
                    <div 
                      className="text-gray-700 text-lg leading-relaxed font-semibold prose max-w-none"
                      dangerouslySetInnerHTML={safeHtml(highlight)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          </div>
          </Reveal>

          {/* Consultation Banner */}
          <Reveal>
          <ConsultationBanner
            title="Ready to Transform Your Corporate Gifting?"
            description="Let's discuss how we can help you achieve similar results for your organization."
            primaryButton="Get Free Consultation"
            onPrimaryClick={handleConsultationClick}
            secondaryButton="More Case Studies"
            onSecondaryClick={handleMoreCaseStudies}
          />
          </Reveal>
      </main>

      <Footer />
    </div>
  );
};

export default CaseStudyViewPage;