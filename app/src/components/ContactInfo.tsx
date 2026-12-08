
import { MapPin, Phone, Mail, Clock } from "lucide-react";

const ContactInfo = () => {
  const contactInfo = [
    {
      icon: MapPin,
      title: "Our Office",
      details: ["123 Business District", "Corporate Plaza, Suite 500", "New York, NY 10001"]
    },
    {
      icon: Phone,
      title: "Phone Numbers",
      details: ["+1 (555) 123-4567", "+1 (555) 123-4568", "Toll-free: 1-800-GIFTS-PRO"]
    },
    {
      icon: Mail,
      title: "Email Us",
      details: ["rajanppit@gmail.com", "sales@corporategiftspro.com", "support@corporategiftspro.com"]
    },
    {
      icon: Clock,
      title: "Business Hours",
      details: ["Monday - Friday: 8:00 AM - 6:00 PM", "Saturday: 9:00 AM - 4:00 PM", "Sunday: Closed"]
    }
  ];

  return (
    <div className="space-y-6 md:space-y-8">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 md:mb-6">Contact Information</h2>
        <p className="text-base sm:text-lg text-gray-600 mb-6 md:mb-8">
          We're here to help you find the perfect corporate gifts. Reach out to us through any of the channels below.
        </p>
      </div>

      <div className="space-y-4 md:space-y-6">
        {contactInfo.map((info, index) => (
          <div key={index} className="bg-white p-4 md:p-6 rounded-lg shadow-md">
            <div className="flex items-start space-x-3 md:space-x-4">
              <div className="bg-blue-100 p-2 md:p-3 rounded-full flex-shrink-0">
                <info.icon className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">
                  {info.title}
                </h3>
                <div className="space-y-1">
                  {info.details.map((detail, detailIndex) => (
                    <p key={detailIndex} className="text-sm md:text-base text-gray-600 break-words">
                      {detail}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Emergency Contact */}
      <div className="bg-brand-50 border border-brand-100 p-4 md:p-6 rounded-lg">
        <h3 className="text-base md:text-lg font-semibold text-brand-700 mb-2">
          Urgent Orders?
        </h3>
        <p className="text-brand-700 text-sm md:text-base">
          For urgent or same-day orders, please call our priority line at{" "}
          <span className="font-semibold break-words">+1 (555) 911-GIFT</span> or email{" "}
          <span className="font-semibold break-words">rajanppit@gmail.com</span>
        </p>
      </div>
    </div>
  );
};

export default ContactInfo;
