import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";

const NotFound = () => (
  <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4">
    <Seo title="Page not found" noindex />
    <div className="text-center max-w-md">
      <p className="text-sm font-semibold text-brand-600 mb-2">404</p>
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Page not found</h1>
      <p className="text-gray-600 mb-6">
        The page you're looking for doesn't exist or has moved.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Link
          to="/"
          className="inline-flex justify-center rounded-md bg-brand-600 px-5 py-2.5 text-white font-medium hover:bg-brand-700"
        >
          Go to home page
        </Link>
        <Link
          to="/products"
          className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-5 py-2.5 text-gray-800 font-medium hover:bg-gray-50"
        >
          Browse products
        </Link>
      </div>
    </div>
  </div>
);

export default NotFound;
