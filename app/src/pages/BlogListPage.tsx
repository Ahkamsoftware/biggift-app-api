import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ChatFloating from '../components/Floating/ChatFloating';
import {
  fetchBlogs,
  selectBlogs,
  selectLoading,
  selectError,
  selectHasMore,
  selectCurrentPage,
} from '../lib/features/blogSlice';
import { AppDispatch } from '../lib/store';
import Breadcrumb from '@/components/Blog/Breadcrub';
import BlogCard from '@/components/Blog/BlogCard';
import Footer from '@/components/screens/Home/Footer';
import { IndexHeader } from '@/components/PageHeader/IndexHeader';
import { BLOG_DESCRIPTION, BLOG_TOPICS } from '@/components/PageHeader/blogTopics';
import type { HeaderStory } from '@/components/PageHeader/types';
import { Reveal } from "@/components/ui/Reveal";

const BlogListPage: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const blogs = useSelector(selectBlogs);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const hasMore = useSelector(selectHasMore);
  const currentPage = useSelector(selectCurrentPage);

  // Newest posts for the header; kept while the list below is being searched
  const [stories, setStories] = useState<HeaderStory[]>([]);
  useEffect(() => {
    if (debouncedSearch || loading) return;
    setStories(
      blogs.slice(0, 4).map((blog) => ({
        title: blog.title,
        href: `/blog/${blog.slug}`,
        image: blog.media?.thumbnail || blog.media?.desktop_banner,
      }))
    );
  }, [blogs, loading, debouncedSearch]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch blogs on mount and when search changes
  useEffect(() => {
    dispatch(fetchBlogs({
      page: 1,
      page_size: 9,
      search: debouncedSearch || undefined,
    }));
  }, [dispatch, debouncedSearch]);

  const handleLoadMore = useCallback(() => {
    dispatch(fetchBlogs({
      page: currentPage + 1,
      page_size: 9,
      search: debouncedSearch || undefined,
    }));
  }, [dispatch, currentPage, debouncedSearch]);

  const showResults = () => {
    document.getElementById('blog-articles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Blog' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <ChatFloating />

      <IndexHeader
        eyebrow="The BIGGIFT Blog"
        description={BLOG_DESCRIPTION}
        topics={BLOG_TOPICS}
        stories={stories}
        searchPlaceholder="Search articles..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        onSearchSubmit={showResults}
      />

      <main id="blog-articles" className="container mx-auto scroll-mt-24 px-4 py-8">
        {/* Breadcrumb */}
        <Breadcrumb items={breadcrumbItems} />

        {/* Blog Grid */}
        {loading && blogs.length === 0 ? (
          <div className="py-20 text-center" role="status">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading blogs...</p>
          </div>
        ) : error && blogs.length === 0 ? (
          <div className="py-20 text-center" role="alert">
            <p className="text-destructive mb-4">Error loading blogs: {error}</p>
            <button
              onClick={() => dispatch(fetchBlogs({ page: 1, page_size: 9, search: debouncedSearch || undefined }))}
              className="btn-primary"
            >
              Try Again
            </button>
          </div>
        ) : blogs.length > 0 ? (
          <>
            {/* All Articles Header (search lives in the page header) */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground">
                All Articles
                {searchTerm && (
                  <span className="text-muted-foreground text-lg font-normal ml-2">
                    ({blogs.length} result{blogs.length !== 1 ? 's' : ''} for "{searchTerm}")
                  </span>
                )}
              </h2>
            </div>

            {/* Blog Cards Grid */}
            <Reveal>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
              {blogs.map((blog) => (
                <BlogCard key={blog.id} blog={blog} />
              ))}
            </div>
            </Reveal>

            {/* Load More Button */}
            {hasMore && (
              <Reveal>
              <div className="text-center mb-8">
                <button
                  onClick={handleLoadMore}
                  disabled={loading}
                  className="btn-outline px-8 py-3 text-lg disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Load More Articles'}
                </button>
              </div>
              </Reveal>
            )}
          </>
        ) : (
          <EmptyState
            size="lg"
            mood={searchTerm ? "thinking" : "idle"}
            title={searchTerm ? `No articles match "${searchTerm}"` : "No articles yet"}
            description={searchTerm ? "Try different keywords, or clear the search to see everything." : "BIGGY is busy writing fresh gifting ideas. Check back soon!"}
            action={searchTerm ? (
              <button onClick={clearSearch} className="btn-primary">
                Clear search
              </button>
            ) : undefined}
          />
        )}
      </main>

      <Footer />
    </div>
  );
};

export default BlogListPage;
