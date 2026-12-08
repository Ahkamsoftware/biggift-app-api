import React, { useState } from 'react';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import articlesData from '../../data/articles.json';
import ContactUsFloating from '../Floating/ContactUsFloating';
import ChatFloating from '../Floating/ChatFloating';

const categories = ['All', 'Business Strategy', 'Trends', 'Case Studies', 'Sustainability'];

export default function Blog() {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredArticles = selectedCategory === 'All' 
    ? articlesData 
    : articlesData.filter(article => article.category === selectedCategory);

  return (
    <div className="bg-pink-50 min-h-screen relative overflow-hidden">
      {/* Decorative elements */}
      {/* Floating Components */}
            {/* <ContactUsFloating /> */}
            <ChatFloating />
      <div className="absolute top-4 left-4 w-6 h-6 border-2 border-brand-600 opacity-30 transform rotate-45"></div>
      <div className="absolute top-16 right-8 w-4 h-4 bg-brand-600 opacity-30 rounded-full"></div>
      <div className="absolute bottom-20 left-6 w-5 h-5 border-2 border-brand-600 opacity-30"></div>
      <div className="absolute bottom-8 right-6 w-3 h-3 bg-brand-600 opacity-30"></div>
      
      <div className="max-w-6xl mx-auto px-6 py-12">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900 mb-3">BIGGIFT Blog</h1>
          <p className="text-gray-600 text-base leading-relaxed max-w-2xl mx-auto">
            Insights, trends, and expert advice on corporate gifting, business relationships, 
            and building stronger connections through thoughtful giving.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex justify-center gap-3 mb-8 flex-wrap">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-1 text-sm font-medium rounded-full border transition-colors ${
                selectedCategory === category
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-brand-600 hover:text-white hover:border-brand-600'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Breadcrumb */}
        <div className="text-xs text-gray-600 mb-6">
          <span className="hover:text-gray-800 cursor-pointer">Home</span> 
          <span className="mx-1">&gt;</span>
          <span className="hover:text-gray-800 cursor-pointer">Resources</span>
          <span className="mx-1">&gt;</span>
          <span className="font-semibold text-gray-900">Blog</span>
        </div>

        {/* All Articles Title */}
        <h2 className="text-lg font-semibold text-gray-900 mb-6">All Articles</h2>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {filteredArticles.map(article => (
            <div key={article.id} className="bg-white rounded-lg overflow-hidden shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200">
              {/* Image with category badge */}
              <div className="relative h-48 w-full">
                <img
                  src={article.image}
                  alt={article.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span className="bg-brand-600 text-white text-xs font-semibold px-2 py-1 rounded">
                    {article.category}
                  </span>
                </div>
              </div>
              
              {/* Content */}
              <div className="p-4 relative">
                <h3 className="text-brand-600 font-semibold text-base mb-2 line-clamp-2">
                  {article.title}
                </h3>
                <p className="text-gray-500 text-xs mb-4 line-clamp-3">
                  {article.snippet}
                </p>
                
                {/* Date and Read Time */}
                <div className="flex justify-between items-center text-xs text-gray-400 mb-0">
                  <span>{article.date}</span>
                  <span>{article.readTime}</span>
                </div>

                {/* Read More Link */}
                <div className="absolute bottom-3 right-4">
                  <a 
                    href="#" 
                    className="text-brand-600 text-xs font-semibold hover:text-brand-700 flex items-center gap-1"
                  >
                    Read More →
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Load More Button */}
        <div className="text-center">
          <button className="border border-gray-300 text-gray-700 px-6 py-2 text-sm rounded hover:bg-gray-50 transition-colors">
            Load More Articles
          </button>
        </div>
      </div>
    </div>
  );
}