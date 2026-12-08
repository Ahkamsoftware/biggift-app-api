import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar } from 'lucide-react';
import { Blog } from '../../lib/features/blogSlice';

interface BlogCardProps {
  blog: Blog;
  size?: 'default' | 'large';
}

const BlogCard: React.FC<BlogCardProps> = ({ blog, size = 'default' }) => {
  const isLarge = size === 'large';

  const imageUrl =
    blog.media?.thumbnail ||
    blog.media?.desktop_banner ||
    '/placeholder.svg';

  const excerpt = blog.content?.description || blog.seo?.meta_description || '';

  const targetPage = blog.target?.target_page;

  return (
    <article
      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden group"
    >
      <div className="relative">
        {/* Target Page Badge */}
        {targetPage && (
          <div className="absolute top-3 left-3 z-10">
            <span className="bg-brand-600 text-white px-3 py-1 rounded text-sm font-medium capitalize">
              {targetPage.replace(/_/g, ' ')}
            </span>
          </div>
        )}

        {/* Clickable Image */}
        <Link to={`/blog/${blog.slug}`}>
          <div className={`relative overflow-hidden ${isLarge ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}>
            <img
              src={imageUrl}
              alt={blog.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
              onError={(e) => {
                { const img = e.currentTarget as HTMLImageElement; if (!img.src.endsWith("/placeholder.svg")) img.src = "/placeholder.svg"; }
              }}
            />
          </div>
        </Link>
      </div>

      {/* Content */}
      <div className="p-6">
        <Link to={`/blog/${blog.slug}`}>
          <h3 className={`font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-brand-600 transition-colors leading-tight ${
            isLarge ? 'text-xl' : 'text-lg'
          }`}>
            {blog.title}
          </h3>
        </Link>

        {excerpt && (
          <p className="text-gray-600 mb-6 line-clamp-3 leading-relaxed text-sm">
            {excerpt}
          </p>
        )}

        {/* Meta Information */}
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>
                {new Date(blog.created_at).toLocaleDateString('en-US', {
                  month: 'numeric',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </span>
            </div>
          </div>

          <Link
            to={`/blog/${blog.slug}`}
            className="inline-flex items-center space-x-1 text-brand-600 hover:text-brand-600 font-medium text-sm transition-colors group/link"
          >
            <span>Read More</span>
            <svg
              className="w-4 h-4 transition-transform group-hover/link:translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </article>
  );
};

export default BlogCard;
