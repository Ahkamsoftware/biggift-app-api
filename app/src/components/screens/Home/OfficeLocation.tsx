import { MapPin, Navigation, Phone, Clock, Eye } from "lucide-react";
import { brandConfig } from "@/config/brandConfig";

/** "Visit our office" section: address card + embedded Google Map of the corporate office. */
export default function OfficeLocation() {
  const { contact } = brandConfig;
  const [primaryPhone] = contact.phones;

  return (
    <section
      id="office-location"
      aria-labelledby="office-location-heading"
      className="w-full py-16 px-4 sm:px-6 lg:px-20 bg-white scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <h2 id="office-location-heading" className="text-2xl md:text-3xl font-bold">
            Visit Our <span className="text-primary">Corporate Office</span>
          </h2>
          <p className="text-gray-600 mt-2">
            Drop by to see our gifting collections in person, or get directions below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {/* Address card */}
          <div className="bg-gray-50 rounded-xl shadow-sm p-6 flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <MapPin className="text-brand-600 w-6 h-6 mt-1 shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-semibold">{contact.officeName}</h3>
                <address className="not-italic text-sm text-gray-600 leading-relaxed">
                  {contact.addressLines.map((line) => (
                    <span key={line} className="block">{line}</span>
                  ))}
                </address>
              </div>
            </div>

            {primaryPhone && (
              <div className="flex items-start gap-3">
                <Phone className="text-brand-600 w-6 h-6 mt-1 shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${primaryPhone.replace(/\s/g, "")}`}
                  className="text-sm text-gray-600 hover:text-brand-600 mt-1"
                >
                  {primaryPhone}
                </a>
              </div>
            )}

            <div className="flex items-start gap-3">
              <Clock className="text-brand-600 w-6 h-6 mt-1 shrink-0" aria-hidden="true" />
              <p className="text-sm text-gray-600 whitespace-pre-line mt-1">{contact.workingHours}</p>
            </div>

            <div className="mt-auto flex gap-3">
              <a
                href={contact.addressMapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                Get Directions
                <span className="sr-only">(opens Google Maps in a new tab)</span>
              </a>
              <a
                href={contact.officeStreetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-900 text-white py-3 px-4 rounded-lg font-semibold transition-colors"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                Office View
                <span className="sr-only">(opens 360° interior view in a new tab)</span>
              </a>
            </div>
          </div>

          {/* Map */}
          <div className="lg:col-span-2 rounded-xl overflow-hidden shadow-sm border border-gray-200 bg-gray-100 min-h-[300px] sm:min-h-[380px]">
            <iframe
              title={`Map showing ${contact.officeName}, ${contact.address}`}
              src={contact.mapEmbedUrl}
              className="w-full h-full min-h-[300px] sm:min-h-[380px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
