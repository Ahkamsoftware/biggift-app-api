import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronLeft, Share2, Calendar } from 'lucide-react';
import ChatFloating from '../components/Floating/ChatFloating';
import {
  fetchBlogDetail,
  selectBlogDetail,
  selectLoading,
  selectError,
  clearBlogDetail,
} from '../lib/features/blogSlice';
import { AppDispatch } from '../lib/store';
import Footer from '@/components/screens/Home/Footer';


const BlogViewPage: React.FC = () => {
  const { id: slug } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();

  const blogDetail = useSelector(selectBlogDetail);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  useEffect(() => {
    if (slug) {
      dispatch(fetchBlogDetail(slug));
    }
    return () => {
      dispatch(clearBlogDetail());
    };
  }, [slug, dispatch]);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: blogDetail?.title,
        text: blogDetail?.content?.description || '',
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading && !blogDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading article...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading article: {error}</p>
          <Link to="/blog" className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600">
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  if (!blogDetail) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Article Not Found</h2>
          <p className="text-gray-600 mb-6">
            The article you're looking for doesn't exist or has been moved.
          </p>
          <Link to="/blog" className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600">
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  const heroImage = blogDetail.media?.desktop_banner || blogDetail.media?.thumbnail;
  const targetPage = blogDetail.target?.target_page;
  const contentBlocks = blogDetail.content?.content_blocks || [];
  const description = blogDetail.content?.description || '';

  return (
    <div className="min-h-screen bg-gray-50">
      <ChatFloating />

      <main className="max-w-7xl container mx-auto px-4 py-6">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center space-x-2 text-sm text-gray-600 mb-6">
          <Link to="/" className="hover:text-gray-900">Home</Link>
          <ChevronLeft className="w-4 h-4 rotate-180" />
          <Link to="/blog" className="hover:text-gray-900">Blog</Link>
          {targetPage && (
            <>
              <ChevronLeft className="w-4 h-4 rotate-180" />
              <span className="capitalize">{targetPage.replace(/_/g, ' ')}</span>
            </>
          )}
          <ChevronLeft className="w-4 h-4 rotate-180" />
          <span className="text-gray-900 truncate">{blogDetail.title}</span>
        </nav>

        {/* Back to Blog Link */}
        <div className="mb-6">
          <Link
            to="/blog"
            className="inline-flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Back To Blog</span>
          </Link>
        </div>

        <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-sm overflow-hidden">
          {/* Article Header */}
          <div className="p-8">
            {/* Target Page Badge */}
            {targetPage && (
              <div className="mb-4">
                <span className="bg-red-500 text-white px-3 py-1 rounded text-sm font-medium capitalize">
                  {targetPage.replace(/_/g, ' ')}
                </span>
              </div>
            )}

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 leading-tight">
              {blogDetail.title}
            </h1>

            {/* Description */}
            {description && (
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                {description}
              </p>
            )}

            {/* Meta Information */}
            <div className="flex items-center justify-between border-b border-gray-200 pb-6 mb-6">
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {new Date(blogDetail.created_at).toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Featured Image */}
            {heroImage && (
              <div className="mb-8">
                <img
                  src={heroImage}
                  alt={blogDetail.title}
                  className="w-full h-64 md:h-96 object-cover rounded-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}

            {/* Article Content - Render content blocks */}
            <div className="prose prose-lg max-w-none mb-8">
              {contentBlocks
                .sort((a, b) => a.order - b.order)
                .map((block, index) => (
                  <div key={index} className="mb-6">
                    {block.type === 'heading' && (
                      <h2 className="text-2xl font-bold text-gray-900 mb-4">
                        {typeof block.value === 'string' ? block.value : ''}
                      </h2>
                    )}
                    {block.type === 'paragraph' && (
                      <div
                        className="text-gray-700 leading-relaxed mb-4"
                        dangerouslySetInnerHTML={{
                          __html: typeof block.value === 'string' ? block.value : ''
                        }}
                      />
                    )}
                    {block.type === 'text' && (
                      <div
                        className="text-gray-700 leading-relaxed mb-4"
                        dangerouslySetInnerHTML={{
                          __html: typeof block.value === 'string' ? block.value : ''
                        }}
                      />
                    )}
                    {block.type === 'html' && (
                      <div
                        className="text-gray-700 leading-relaxed mb-4"
                        dangerouslySetInnerHTML={{
                          __html: typeof block.value === 'string' ? block.value : ''
                        }}
                      />
                    )}
                    {block.type === 'image' && (
                      <div className="my-6">
                        <img
                          src={typeof block.value === 'string' ? block.value : block.value?.url || ''}
                          alt={block.value?.alt || blogDetail.title}
                          className="w-full rounded-lg"
                        />
                      </div>
                    )}
                    {block.type === 'list' && Array.isArray(block.value) && (
                      <ul className="list-disc list-inside space-y-2 mb-4">
                        {block.value.map((item: string, itemIndex: number) => (
                          <li key={itemIndex} className="text-gray-700">
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
            </div>

            {/* Share Action */}
            <div className="flex items-center justify-end border-t border-gray-200 pt-6 mb-8">
              <button
                onClick={handleShare}
                className="flex items-center space-x-2 text-gray-600 hover:text-blue-500 transition-colors"
              >
                <Share2 className="w-5 h-5" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BlogViewPage;