import React from 'react';
import { Blog } from '../../lib/features/blogSlice';
import { Share2 } from 'lucide-react';

interface BlogContentProps {
  blog: Blog;
}

const BlogContent: React.FC<BlogContentProps> = ({ blog }) => {
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: blog.title,
        text: blog.content?.description || '',
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const contentBlocks = blog.content?.content_blocks || [];
  const heroImage = blog.media?.desktop_image_url || blog.media?.thumbnail_image_url;

  return (
    <article className="prose prose-lg max-w-none">
      {/* Cover Image */}
      {heroImage && (
        <div className="relative mb-8 rounded-xl overflow-hidden">
          <img
            src={heroImage}
            alt={blog.title}
            className="w-full h-64 md:h-80 object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Article Content */}
      <div className="space-y-6 text-foreground">
        {contentBlocks
          .sort((a, b) => a.order - b.order)
          .map((block, index) => {
            switch (block.type) {
              case 'paragraph':
              case 'text':
              case 'html':
                return (
                  <div
                    key={index}
                    className="text-base leading-relaxed text-muted-foreground"
                    dangerouslySetInnerHTML={{
                      __html: typeof block.value === 'string' ? block.value : ''
                    }}
                  />
                );

              case 'heading':
                return (
                  <h2 key={index} className="text-2xl font-bold text-foreground mt-8 mb-4">
                    {typeof block.value === 'string' ? block.value : ''}
                  </h2>
                );

              case 'image':
                return (
                  <div key={index} className="my-6">
                    <img
                      src={typeof block.value === 'string' ? block.value : block.value?.url || ''}
                      alt={block.value?.alt || blog.title}
                      className="w-full rounded-lg"
                    />
                  </div>
                );

              case 'list':
                return Array.isArray(block.value) ? (
                  <ul key={index} className="space-y-2 ml-6">
                    {block.value.map((item: string, itemIndex: number) => (
                      <li key={itemIndex} className="text-muted-foreground relative">
                        <span className="absolute -left-6 top-2 w-2 h-2 bg-primary rounded-full"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null;

              default:
                return null;
            }
          })}
      </div>

      {/* Article Actions */}
      <div className="flex items-center justify-end py-6 mt-8 border-t border-border">
        <button
          onClick={handleShare}
          className="flex items-center space-x-2 text-muted-foreground hover:text-primary transition-colors"
        >
          <Share2 className="w-5 h-5" />
          <span>Share</span>
        </button>
      </div>
    </article>
  );
};

export default BlogContent;