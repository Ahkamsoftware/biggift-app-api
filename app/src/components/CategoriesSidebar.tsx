
import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const CategoriesSidebar = () => {
  const location = useLocation();

  const categories = [
    { name: "Apparels", path: "/apparels" },
    { name: "Electronics", path: "/electronics" },
    { name: "Bags", path: "/bags" },
    { name: "Drinkware", path: "/drinkware" },
    { name: "Welcome Kits", path: "/welcome-kits" },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden w-full">
      <div className="bg-brand-600 text-white px-3 sm:px-4 py-2 sm:py-3">
        <h3 className="font-semibold text-base sm:text-lg flex items-center">
          <span className="mr-2">≡</span>
          CATEGORIES
        </h3>
      </div>
      <div className="divide-y divide-gray-200">
        {categories.map((category) => (
          <Link
            key={category.path}
            to={category.path}
            className={`flex items-center justify-between px-3 sm:px-4 py-2 sm:py-3 hover:bg-gray-50 transition-colors ${
              isActive(category.path) ? "bg-brand-50 text-brand-600 border-r-4 border-brand-600" : "text-gray-700"
            }`}
          >
            <span className="font-medium text-sm sm:text-base">{category.name}</span>
            <ChevronRight className="h-3 w-3 sm:h-4 sm:w-4 text-gray-400 flex-shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default CategoriesSidebar;
