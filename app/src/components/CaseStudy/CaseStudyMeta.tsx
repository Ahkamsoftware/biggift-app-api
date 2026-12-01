import React from 'react';
import { CaseStudyDetail } from '../../lib/features/caseStudiesSlice';

interface CaseStudyMetaProps {
  caseStudy: CaseStudyDetail;
}

const CaseStudyMeta: React.FC<CaseStudyMetaProps> = ({ caseStudy }) => {
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: caseStudy.title,
        text: caseStudy.subtitle,
        url: window.location.href,
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
    }
  };

  return (
    <div className="mb-8">
      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {caseStudy.tags.map((tag) => (
          <span
            key={tag}
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              tag === 'Featured'
                ? 'bg-blue-100 text-blue-600'
                : 'bg-brand-red text-white'
            }`}
          >
            {tag}
          </span>
        ))}
      </div>

      {/* Title */}
      <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
        {caseStudy.title}
      </h1>

      {/* Company */}
      <div className="flex items-center space-x-2 mb-6">
        <div className="w-10 h-10 bg-neutral-100 rounded-full flex items-center justify-center">
          <svg className="w-5 h-5 text-neutral-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
          </svg>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">{caseStudy.company.name}</h2>
          <p className="text-sm text-muted-foreground">{caseStudy.company.description}</p>
        </div>
      </div>

      {/* Meta Stats */}
      <div className="bg-neutral-50 rounded-xl p-6 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Timeline</p>
              <p className="font-semibold text-foreground">{caseStudy.meta.timeline}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Employees</p>
              <p className="font-semibold text-foreground">{caseStudy.meta.employees}</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
              <svg className="w-4 h-4 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Views</p>
              <p className="font-semibold text-foreground">{caseStudy.meta.views} views</p>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={handleShare}
              className="flex items-center space-x-2 bg-brand-red text-white px-4 py-2 rounded-lg hover:bg-brand-red-hover transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
              </svg>
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cover Image */}
      <div className="aspect-video rounded-xl overflow-hidden bg-neutral-100">
        <img
          src={caseStudy.image}
          alt={caseStudy.title}
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
};

export default CaseStudyMeta;