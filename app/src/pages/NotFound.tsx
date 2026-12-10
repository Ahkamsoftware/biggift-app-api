import { useState } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import BiggyMascot from "@/components/Floating/BiggyMascot";

const NotFound = () => {
  // BIGGY looks puzzled, and cheers up when you head somewhere useful.
  const [hopeful, setHopeful] = useState(false);
  const cheer = { onMouseEnter: () => setHopeful(true), onMouseLeave: () => setHopeful(false), onFocus: () => setHopeful(true), onBlur: () => setHopeful(false) };

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-gray-50 px-4">
      <Seo title="Page not found" noindex />
      <div className="text-center max-w-md animate-in fade-in-0 zoom-in-95 duration-500 motion-reduce:animate-none">
        <BiggyMascot size={104} mood={hopeful ? "happy" : "thinking"} className="mx-auto mb-4" />
        <p className="text-sm font-semibold text-brand-600 mb-2">404</p>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">Page not found</h1>
        <p className="text-gray-600 mb-6">
          The page you're looking for doesn't exist or has moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            {...cheer}
            className="inline-flex justify-center rounded-md bg-brand-600 px-5 py-2.5 text-white font-medium transition-all hover:bg-brand-700 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.97]"
          >
            Go to home page
          </Link>
          <Link
            to="/products"
            {...cheer}
            className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-5 py-2.5 text-gray-800 font-medium transition-all hover:bg-gray-50 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Browse products
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
