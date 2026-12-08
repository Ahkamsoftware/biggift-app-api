// import React from 'react'
// import { Star } from 'lucide-react'
// import { cn } from '@/lib/utils'

// interface Testimonial {
//   id: number
//   company: string
//   location: string
//   rating: number
//   testimonial: string
//   logo?: string
// }

// interface ClientsTestimonialsProps {
//   testimonials?: Testimonial[]
//   className?: string
// }

// const defaultTestimonials: Testimonial[] = [
//   {
//     id: 1,
//     company: 'Oracle',
//     location: 'India',
//     rating: 5,
//     testimonial: 'Thank you so very much for delivering the materials on time for our program. Really appreciate your efforts.',
//     logo: 'https://logo.clearbit.com/oracle.com'
//   },
//   {
//     id: 2,
//     company: 'TESCO',
//     location: 'India', 
//     rating: 5,
//     testimonial: 'Thank you for the support during our 10-year celebration at HSC. We received positive feedback and look forward to working with you in the future.',
//     logo: 'https://logo.clearbit.com/tesco.com'
//   },
//   {
//     id: 3,
//     company: 'CGI',
//     location: 'India',
//     rating: 5,
//     testimonial: 'Pleasure working with BigGift, prompt & efficient service, responsive relationship management. Sales & production teams did excellent work.',
//     logo: 'https://logo.clearbit.com/cgi.com'
//   },
//   {
//     id: 4,
//     company: 'HealthEDGH',
//     location: 'India',
//     rating: 5,
//     testimonial: 'Impressed with the extensive gifting options and prompt delivery. Quality and packaging were excellent.',
//     logo: 'https://dummyimage.com/80x80/059669/ffffff&text=HE'
//   },
//   {
//     id: 5,
//     company: 'Syniti',
//     location: 'USA',
//     rating: 5,
//     testimonial: 'The quality of products and attention to detail exceeded our expectations. Professional service and timely delivery made our corporate event a huge success.',
//     logo: 'https://dummyimage.com/80x80/7c3aed/ffffff&text=SY'
//   },
//   {
//     id: 6,
//     company: 'Microsoft',
//     location: 'Global',
//     rating: 5,
//     testimonial: 'Outstanding experience working with BigGift. The customization options and quality of branded merchandise helped strengthen our corporate relationships.',
//     logo: 'https://logo.clearbit.com/microsoft.com'
//   }
// ]

// const StarRating: React.FC<{ rating: number; className?: string }> = ({ rating, className }) => {
//   return (
//     <div className={cn('flex items-center gap-1', className)}>
//       {[1, 2, 3, 4, 5].map((star) => (
//         <Star
//           key={star}
//           className={cn(
//             'h-4 w-4',
//             star <= rating 
//               ? 'fill-orange-400 text-orange-400' 
//               : 'text-gray-300'
//           )}
//         />
//       ))}
//     </div>
//   )
// }

// const TestimonialCard: React.FC<{ testimonial: Testimonial; className?: string }> = ({ 
//   testimonial, 
//   className 
// }) => {
//   return (
//     <div 
//       className={cn(
//         'bg-white rounded-2xl p-4 shadow-lg border border-gray-100 w-80 flex-shrink-0 mx-3',
//         className
//       )}
//     >
//       <div className="flex items-start justify-between mb-3">
//         <div className="flex items-center gap-3">
//           <div className="flex-shrink-0">
//             <img
//               src={testimonial.logo}
//               alt={`${testimonial.company} logo`}
//               className="h-10 w-10 rounded-full object-contain bg-gray-50 p-1 border border-gray-200"
//               onError={(e) => {
//                 e.currentTarget.src = `https://dummyimage.com/80x80/6b7280/ffffff&text=${testimonial.company.substring(0, 2).toUpperCase()}`
//               }}
//             />
//           </div>
          
//           <div className="min-w-0">
//             <h3 className="text-base font-bold text-gray-900 truncate">
//               {testimonial.company}
//             </h3>
//             <p className="text-xs text-gray-500">
//               {testimonial.location}
//             </p>
//           </div>
//         </div>

//         <StarRating rating={testimonial.rating} className="flex-shrink-0" />
//       </div>

//       <blockquote className="text-gray-700 leading-relaxed text-xs">
//         "{testimonial.testimonial}"
//       </blockquote>
//     </div>
//   )
// }

// export function ClientsTestimonials({ 
//   testimonials = defaultTestimonials, 
//   className 
// }: ClientsTestimonialsProps) {
//   // Split testimonials into two rows
//   const firstRowTestimonials = testimonials.slice(0, Math.ceil(testimonials.length / 2))
//   const secondRowTestimonials = testimonials.slice(Math.ceil(testimonials.length / 2))
  
//   // Double testimonials for seamless infinite loop
//   const extendedFirstRow = [...firstRowTestimonials, ...firstRowTestimonials, ...firstRowTestimonials]
//   const extendedSecondRow = [...secondRowTestimonials, ...secondRowTestimonials, ...secondRowTestimonials]

//   return (
//     <>
//       {/* CSS-only animations for two-row carousel */}
//       <style>
//         {`
//           @keyframes scroll-right-to-left {
//             0% { transform: translateX(0); }
//             100% { transform: translateX(-100%); }
//           }
          
//           @keyframes scroll-left-to-right {
//             0% { transform: translateX(-100%); }
//             100% { transform: translateX(0); }
//           }
          
//           .carousel-container {
//             overflow: hidden;
//             width: 100vw;
//             margin-left: calc(-50vw + 50%);
//             position: relative;
//           }
          
//           .carousel-row {
//             display: flex;
//             width: max-content;
//             animation-timing-function: linear;
//             animation-iteration-count: infinite;
//             will-change: transform;
//           }
          
//           .carousel-row-first {
//             animation: scroll-right-to-left 40s linear infinite;
//           }
          
//           .carousel-row-second {
//             animation: scroll-left-to-right 40s linear infinite;
//           }
          
//           .carousel-container:hover .carousel-row {
//             animation-play-state: paused;
//           }
//         `}
//       </style>

//       <section className={cn('bg-gray-50 py-20', className)}>
//         <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
//           {/* Section Header */}
//           <div className="text-center mb-16">
//             <h2 className="text-4xl font-bold text-gray-900 mb-4">
//               Clients Testimonials
//             </h2>
//             <p className="text-xl text-gray-600 max-w-2xl mx-auto">
//               Over 500+ companies worldwide trust BIGGIFT for their corporate gifting needs
//             </p>
//           </div>
//         </div>

//         {/* Two-Row Auto Carousel */}
//         <div className="space-y-8">
//           {/* First Row - Right to Left */}
//           <div className="carousel-container">
//             <div className="carousel-row carousel-row-first">
//               {extendedFirstRow.map((testimonial, index) => (
//                 <TestimonialCard
//                   key={`row1-${testimonial.id}-${index}`}
//                   testimonial={testimonial}
//                 />
//               ))}
//             </div>
//           </div>

//           {/* Second Row - Left to Right */}
//           <div className="carousel-container">
//             <div className="carousel-row carousel-row-second">
//               {extendedSecondRow.map((testimonial, index) => (
//                 <TestimonialCard
//                   key={`row2-${testimonial.id}-${index}`}
//                   testimonial={testimonial}
//                 />
//               ))}
//             </div>
//           </div>
//         </div>

       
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
