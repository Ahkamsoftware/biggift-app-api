import React from "react";
import { Link } from "react-router-dom";
import { CaseStudy } from "../../lib/features/caseStudiesSlice";
import { ArrowRightIcon, Building, EyeIcon, UserIcon } from "lucide-react";
import { safeHtml } from '@/utils/safeHtml';

interface CaseStudyCardProps {
  caseStudy: CaseStudy;
}

const CaseStudyCard: React.FC<CaseStudyCardProps> = ({ caseStudy }) => {
  const imageUrl = caseStudy.media?.thumbnail || caseStudy.media?.desktop_banner || '/placeholder-casestudy.jpg';
  
  return (
    <div 
      className="bg-card rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group w-full h-full flex flex-col"
    >
      {/* Image with overlay tags */}
      <div className="relative h-60 rounded-t-xl overflow-hidden">
        <div className="aspect-video rounded-lg overflow-hidden bg-gray-100">
          <img
            src={imageUrl}
            alt={caseStudy.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              { const img = e.currentTarget as HTMLImageElement; if (!img.src.endsWith("/placeholder.svg")) img.src = "/placeholder.svg"; }
            }}
          />

          {/* Overlay Tags */}
          <div className="absolute top-8 left-8 flex flex-wrap justify-between gap-y-2 w-[calc(100%-4rem)]">
            {caseStudy.is_featured && (
              <span className="px-3 py-1 rounded-full text-sm font-medium shadow-md bg-gray-600 text-white">
                Featured
              </span>
            )}
            {caseStudy.industry && (
              <span className="px-3 py-1 rounded-full text-sm font-medium shadow-md bg-primary text-white">
                {caseStudy.industry}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-grow">
        {/* Title */}
        <h3 className="text-lg font-semibold text-brand-600 mb-3 line-clamp-2">
          {caseStudy.title}
        </h3>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Building className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-700">
              {caseStudy.client_name}
            </span>
          </div>

        </div>
        {/* Challenge */}
        <div className="mb-4 flex-grow">
          <h4 className="text-sm font-semibold text-gray-900 mb-1">Challenge</h4>
          <div 
            className="text-sm text-gray-600 line-clamp-2"
            dangerouslySetInnerHTML={safeHtml(caseStudy.challenge)}
          />
        </div>
        
        {/* Results */}
        {caseStudy.highlights && caseStudy.highlights.length > 0 && (
          <>
            <h4 className="text-sm font-semibold text-foreground mb-2">
              Results
            </h4>
            <div className="flex gap-4 items-stretch mb-4">
              {caseStudy.highlights.slice(0, 2).map((highlight, index) => (
                <div
                  key={index}
                  className="flex-1 bg-brand-50 p-3 rounded flex flex-col justify-between"
                >
                  <div 
                    className="text-sm font-semibold text-brand-600 line-clamp-3 prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={safeHtml(highlight)}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-gray-100 mt-auto">
          <div className="flex items-center gap-3 text-xs text-gray-500">
            {caseStudy.author_name && (
              <div className="flex items-center gap-1">
                <UserIcon className="w-3 h-3" />
                <span>{caseStudy.author_name}</span>
              </div>
            )}
          </div>
          
          <Link 
            to={`/case-studies/${caseStudy.slug}`} 
            className="text-sm font-semibold text-brand-600 hover:text-brand-600 flex items-center gap-1 transition-colors"
          >
            View Study
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CaseStudyCard;
