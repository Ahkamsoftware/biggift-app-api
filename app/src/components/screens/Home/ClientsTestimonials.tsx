
       
//       </section>
//     </>
//   )
// }
import React from "react"
import { Star } from "lucide-react"
import oracle from '@/assets/company_images/oracle.png';
import tesco from '@/assets/company_images/tesco.png';
import cgi from '@/assets/company_images/cgi.png';
import healthEdge from '@/assets/company_images/health_edge.png';
import syniti from '@/assets/company_images/syniti.png';
const testimonials = [
  {
    company: "Oracle",
    location: "India",
    logo: oracle,
    rating: 5,
    feedback:
      "Thank you so very much for delivering the materials on time for our program. Really appreciate your efforts.",
  },
  {
    company: "TESCO",
    location: "India",
    logo: tesco,
    rating: 5,
    feedback:
      "Thank you for the support during our 10-year celebration at HSC. We received positive feedback and look forward to working with you in the future.",
  },
  {
    company: "CGI",
    location: "India",
    logo: cgi,
    rating: 5,
    feedback:
      "Pleasure working with BigGift, prompt & efficient service, responsive relationship management. Sales & production teams did excellent work.",
  },
  {
    company: "HealthEdge",
    location: "India",
    logo: healthEdge,
    rating: 5,
    feedback:
      "Impressed with the extensive gifting options and prompt delivery. Quality and packaging were excellent.",
  },
  {
    company: "Syniti",
    location: "India",
    logo: syniti,
    rating: 5,
    feedback:
      "BigGift has been a trusted partner for us with exceptional service and great product quality.",
  },
]

export default function TestimonialsCarousel() {
  return (
    <section className="w-full py-16 bg-gray-50">
      {/* Header - Keep centered with padding */}
      <div className="text-center mb-12 px-6 lg:px-20">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
          Clients Testimonials
        </h2>
        <p className="text-gray-600 mt-2">
          Over 500+ companies worldwide trust BIGGIFT for their corporate
          gifting needs
        </p>
      </div>

      {/* Carousel (2 rows, auto-scroll) - Full Width */}
      <div className="space-y-4">
        {[0, 1].map((row) => (
          // py-4 gives the card shadow + rounded corners room so overflow-hidden doesn't clip them;
          // the mask fades cards out at the screen edges instead of slicing them.
          <div
            key={row}
            className="overflow-hidden w-full py-4 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
          >
            <div
              // w-max: -50% must be half the track (one full set), not half the viewport
              className={`flex w-max hover:[animation-play-state:paused] ${
                row % 2 === 0 ? "animate-marquee" : "animate-marquee-reverse"
              }`}
            >
              {[...testimonials, ...testimonials].map((t, idx) => (
                <div
                  key={idx}
                  // mr-6 (not space-x/gap) so both halves are identical and the loop doesn't jump
                  className="flex-shrink-0 w-80 sm:w-96 mr-6 flex flex-col bg-white rounded-xl shadow-md p-6"
                >
                  {/* Logo + Company */}
                  <div className="flex items-center mb-4">
                    <img
                      src={t.logo}
                      alt={t.company}
                      className="w-10 h-10 object-contain mr-3"
                    />
                    <div>
                      <h4 className="font-semibold text-gray-900">
                        {t.company}
                      </h4>
                      <p className="text-gray-500 text-sm">{t.location}</p>
                    </div>
                  </div>

                  {/* Feedback */}
                  <p className="text-gray-600 text-sm mb-4">{t.feedback}</p>

                  {/* Rating */}
                  <div className="flex mt-auto">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 text-orange-400 fill-orange-400"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
