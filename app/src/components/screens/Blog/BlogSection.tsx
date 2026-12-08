import React from 'react';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import articlesData from '../../../data/articles.json';

interface BlogSectionProps {
  activeCategory: string;
}

export default function BlogSection({ activeCategory }: BlogSectionProps) {
  // Filter articles based on active category
  const filteredArticles = activeCategory === 'All' 
    ? articlesData 
    : articlesData.filter(article => article.category === activeCategory);

  return (
    <div className="bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Section Title with Dynamic Count */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {activeCategory === 'All' ? 'All Articles' : `${activeCategory} Articles`}
          </h2>
          <p className="text-gray-600 text-sm">
            {filteredArticles.length} article{filteredArticles.length !== 1 ? 's' : ''} found
          </p>
        </div>
        
        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.length > 0 ? (
            filteredArticles.map(article => (
              <div key={article.id} className="bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
                
                {/* Image with category badge */}
                <div className="relative h-48 w-full">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="bg-brand-600 text-white text-xs font-semibold px-3 py-1 rounded">
                      {article.category}
                    </span>
                  </div>
                </div>
                
                {/* Content */}
                <div className="p-5 relative pb-16">
                  <h3 className="text-brand-600 font-semibold text-base mb-3 leading-tight">
                    {article.title}
                  </h3>
                  
                  <p className="text-gray-600 text-sm mb-4 leading-relaxed">
                    {article.snippet}
                  </p>
                  
                  {/* Date and Read Time */}
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      <span>{article.date}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{article.readTime}</span>
                    </div>
                  </div>

                  {/* Read More Link */}
                  <div className="absolute bottom-4 right-5">
                    <a 
                      href="#" 
                      className="text-brand-600 text-sm font-semibold hover:text-brand-700 flex items-center gap-1 transition-colors"
                    >
                      Read More <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">No articles found for "{activeCategory}"</p>
            </div>
          )}
        </div>

        {/* Load More Button - Only show if articles exist */}
        {filteredArticles.length > 0 && (
          <div className="text-center mt-8">
            <button className="border border-gray-300 text-gray-700 px-6 py-2 text-sm rounded hover:bg-gray-50 transition-colors">
              Load More Articles
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
