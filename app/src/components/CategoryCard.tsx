
import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";

interface CategoryCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  image: string;
  link: string;
}

const CategoryCard = ({ title, description, icon: Icon, image, link }: CategoryCardProps) => {
  return (
    <Link to={link} className="block">
      <div className="group bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
        <div className="relative h-36 sm:h-40 md:h-48 bg-gray-200 overflow-hidden">
          <img 
            src={image} 
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-black bg-opacity-20 group-hover:bg-opacity-10 transition-all duration-300"></div>
          <div className="absolute top-2 left-2 sm:top-4 sm:left-4 bg-white p-1.5 sm:p-2 rounded-full shadow-md">
            <Icon className="h-4 w-4 sm:h-5 sm:w-5 md:h-6 md:w-6 text-blue-600" />
          </div>
        </div>
        <div className="p-4 sm:p-5 md:p-6">
          <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 group-hover:text-brand-600 transition-colors line-clamp-2">
            {title}
          </h3>
          <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-3">
            {description}
          </p>
          <button className="text-brand-600 font-medium text-xs sm:text-sm hover:text-brand-700 transition-colors">
            Explore {title} →
          </button>
        </div>
      </div>
    </Link>
  );
};

export default CategoryCard;
