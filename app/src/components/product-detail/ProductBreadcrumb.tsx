import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProductBreadcrumbProps {
  productTitle?: string;
  category?: string;
}

export const ProductBreadcrumb = ({ productTitle, category }: ProductBreadcrumbProps) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <li>
          <Link to="/" className="hover:text-foreground transition-colors">Home</Link>
        </li>
        <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
        <li>
          <Link to="/products" className="hover:text-foreground transition-colors">Products</Link>
        </li>
        {category && (
          <>
            <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
            <li>
              <Link
                to={`/products?category=${encodeURIComponent(category)}`}
                className="hover:text-foreground transition-colors"
              >
                {category}
              </Link>
            </li>
          </>
        )}
        <li aria-hidden="true"><ChevronRight className="h-4 w-4" /></li>
        <li aria-current="page" className="text-foreground font-medium line-clamp-1">
          {productTitle || 'Product'}
        </li>
      </ol>
    </nav>
  );
};
