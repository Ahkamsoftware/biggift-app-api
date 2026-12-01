import React from 'react';
import { Blog } from '../../lib/features/blogSlice';
import { Calendar } from 'lucide-react';

interface BlogMetaProps {
  blog: Blog;
}

const BlogMeta: React.FC<BlogMetaProps> = ({ blog }) => {
  const targetPage = blog.target?.target_page;

  return (
    <div className="mb-8">
      {/* Target Page Badge */}
      {targetPage && (
        <div className="mb-4">
          <span className="blog-card-category capitalize">
            {targetPage.replace(/_/g, ' ')}
          </span>
        </div>
      )}

      {/* Title */}
      <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4 leading-tight">
        {blog.title}
      </h1>

      {/* Description */}
      {blog.content?.description && (
        <p className="text-lg text-muted-foreground mb-6 leading-relaxed">
          {blog.content.description}
        </p>
      )}

      {/* Meta Stats */}
      <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4" />
          <time>
            {new Date(blog.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </time>
        </div>
      </div>
    </div>
  );
};

export default BlogMeta;