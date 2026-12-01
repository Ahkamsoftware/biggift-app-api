import React from 'react';
import { useSelector } from 'react-redux';
import { selectBlogs } from '../../lib/features/blogSlice';
import BlogCard from './BlogCard';

interface RelatedArticlesProps {
  currentBlogSlug?: string;
  maxItems?: number;
}

const RelatedArticles: React.FC<RelatedArticlesProps> = ({
  currentBlogSlug,
  maxItems = 3,
}) => {
  const allBlogs = useSelector(selectBlogs);

  // Show other blogs as "related", excluding the current one
  const relatedBlogs = allBlogs
    .filter(blog => blog.slug !== currentBlogSlug)
    .slice(0, maxItems);

  if (relatedBlogs.length === 0) {
    return null;
  }

  return (
    <section className="mt-16">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-foreground mb-2">
          Related Articles
        </h2>
        <p className="text-muted-foreground">
          Discover more insights and expert advice on corporate gifting
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {relatedBlogs.map((blog) => (
          <BlogCard key={blog.id} blog={blog} />
        ))}
      </div>
    </section>
  );
};

export default RelatedArticles;