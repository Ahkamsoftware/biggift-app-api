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
import { Gift, Heart, Sparkles, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import FlipText from "@/motion/FlipText";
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

  const bgIcons = [
    { Icon: Gift, className: "top-10 left-8 w-10 h-10 animate-bounce text-brand-600 opacity-60" },
    { Icon: Gift, className: "top-32 right-16 w-8 h-8 animate-bounce text-brand-600 opacity-40" },
    { Icon: Heart, className: "bottom-16 right-24 w-12 h-12 animate-bounce text-brand-600 opacity-50" },
    { Icon: Sparkles, className: "bottom-20 left-16 w-10 h-10 animate-bounce text-brand-600 opacity-40" },
    { Icon: Heart, className: "top-1/3 left-1/2 w-8 h-8 animate-bounce text-brand-600 opacity-40" },
  ];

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

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const clearSearch = () => {
    setSearchTerm('');
  };

  const breadcrumbItems = [
    { label: 'Home', path: '/' },
    { label: 'Resources', path: '/resources' },
    { label: 'Blog' },
  ];

  if (loading && blogs.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading blogs...</p>
        </div>
      </div>
    );
  }

  if (error && blogs.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">Error loading blogs: {error}</p>
          <button
            onClick={() => dispatch(fetchBlogs({ page: 1, page_size: 9 }))}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <ChatFloating />

      <Reveal hero>
      <section className="relative bg-brand-100 py-20 overflow-hidden">
        {/* Floating background icons */}
        {bgIcons.map(({ Icon, className }, idx) => (
          <Icon key={idx} className={`absolute ${className}`} />
        ))}

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <h1 className="text-5xl font-bold mb-6">
              <FlipText as="span" onMount className="text-foreground">BIGGIFT</FlipText>{' '}
              <FlipText as="span" onMount className="text-primary" startDelay={0.3}>Blog</FlipText>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              Insights, trends, and expert advice on corporate gifting, business
              relationships, and building stronger connections through thoughtful giving.
            </p>
          </div>
        </div>
      </section>
      </Reveal>

      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <Breadcrumb items={breadcrumbItems} />

        {/* Blog Grid */}
        {blogs.length > 0 ? (
          <>
            {/* All Articles Header with Search */}
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-foreground">
                All Articles
                {searchTerm && (
                  <span className="text-muted-foreground text-lg font-normal ml-2">
                    ({blogs.length} result{blogs.length !== 1 ? 's' : ''} for "{searchTerm}")
                  </span>
                )}
              </h2>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <Input
                  type="text"
                  placeholder="Search articles..."
                  value={searchTerm}
                  onChange={handleSearchChange} className="pl-10 pr-10 w-64 rounded-lg"
                />
                {searchTerm && (
                  <button
                    onClick={clearSearch}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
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
