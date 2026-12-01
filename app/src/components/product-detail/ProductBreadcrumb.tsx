import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProductBreadcrumbProps {
  productTitle?: string;
}

export const ProductBreadcrumb = ({ productTitle }: ProductBreadcrumbProps) => {
  return (
    <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
      <Link to="/" className="hover:text-foreground transition-colors">
        Home
      </Link>
      <ChevronRight className="h-4 w-4" />
      <Link to="/themes" className="hover:text-foreground transition-colors">
        Themes
      </Link>
      <ChevronRight className="h-4 w-4" />
      <Link to="/welcome-kits" className="hover:text-foreground transition-colors">
        Welcome Kits
      </Link>
      <ChevronRight className="h-4 w-4" />
      <span className="text-foreground font-medium">
        {productTitle || 'Product'}
      </span>
    </nav>
  );
};