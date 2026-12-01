
import { MapPin } from "lucide-react";

const ContactMap = () => {
  return (
    <section className="bg-white py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6 md:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 md:mb-4">Visit Our Showroom</h2>
          <p className="text-sm sm:text-base text-gray-600 px-4 sm:px-0">
            Schedule an appointment to see our products in person and discuss your corporate gifting needs.
          </p>
        </div>
        <div className="bg-gray-200 h-48 sm:h-56 md:h-64 lg:h-72 rounded-lg flex items-center justify-center mx-4 sm:mx-0">
          <div className="text-center px-4">
            <MapPin className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 text-gray-400 mx-auto mb-3 md:mb-4" />
            <p className="text-sm sm:text-base text-gray-600 mb-2">Interactive map would be displayed here</p>
            <p className="text-xs sm:text-sm text-gray-500 break-words">123 Business District, Corporate Plaza, Suite 500</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactMap;
