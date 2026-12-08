// import React from 'react'
// import { cn } from '@/lib/utils'
// // imports
// import oracle from '@/assets/company_images/oracle.png';
// import cgi from '@/assets/company_images/cgi.png';
// import syniti from '@/assets/company_images/syniti.png';
// import tesco from '@/assets/company_images/tesco.png';
// import ringCentral from '@/assets/company_images/ring_central.png';
// import proxelera from '@/assets/company_images/proxelera.png';
// import cocaCola from '@/assets/company_images/coca_cola.png';
// import logixHealth from '@/assets/company_images/logix_health.png';

// import healthEdge from '@/assets/company_images/health_edge.png';
// import bridgestone from '@/assets/company_images/bridgestone.png';
// import microchip from '@/assets/company_images/microchip.png';
// import snitch from '@/assets/company_images/snitch.png';
// import ascendion from '@/assets/company_images/ascendion.png';
// import swimlane from '@/assets/company_images/swimlane.png';
// import azuga from '@/assets/company_images/azuga.png';
// import mapei from '@/assets/company_images/mapei.png';
// interface StatsData {
//   value: string
//   label: string
//   color: 'red' | 'blue' | 'green' | 'orange'
// }

// interface TrustedCompaniesSectionProps {
//   stats?: StatsData[]
//   className?: string
// }

// const defaultStats: StatsData[] = [
//   { value: '500+', label: 'Happy Clients', color: 'red' },
//   { value: '20+', label: 'Cities Served', color: 'red' },
//   { value: '99.8%', label: 'On-Time Delivery', color: 'red' },
//   { value: '4.9/5', label: 'Customer Rating', color: 'red' }
// ]

// const logosRow1 = [
//   oracle,
//   cgi,
//   syniti,
//   tesco,
//   ringCentral,
//   proxelera,
//   cocaCola,
//   logixHealth,
// ];

// const logosRow2 = [
//   healthEdge,
//   bridgestone,
//   microchip,
//   snitch,
//   ascendion,
//   swimlane,
//   azuga,
//   mapei,
// ];
// // Alternative working logos with CDN services
// const alternativeLogosRow1 = [
//   // Using logoipsum for consistent placeholders
//   'https://logoipsum.com/logo1.svg',
//   'https://logoipsum.com/logo2.svg', 
//   'https://logoipsum.com/logo3.svg',
//   'https://logoipsum.com/logo4.svg',
//   'https://logoipsum.com/logo5.svg',
//   'https://logoipsum.com/logo6.svg',
//   'https://logoipsum.com/logo7.svg'
// ]

// const alternativeLogosRow2 = [
//   'https://logoipsum.com/logo8.svg',
//   'https://logoipsum.com/logo9.svg',
//   'https://logoipsum.com/logo10.svg',
//   'https://logoipsum.com/logo11.svg',
//   'https://logoipsum.com/logo12.svg',
//   'https://logoipsum.com/logo13.svg',
//   'https://logoipsum.com/logo14.svg'
// ]

// // CSS Keyframes for smooth infinite scrolling
// const scrollStyles = `
//   @keyframes scrollLeft {
//     0% { transform: translateX(0); }
//     100% { transform: translateX(-50%); }
//   }
  
//   @keyframes scrollRight {
//     0% { transform: translateX(-50%); }
//     100% { transform: translateX(0); }
//   }
  
//   .scroll-left {
//     animation: scrollLeft 30s linear infinite;
//   }
  
//   .scroll-right {
//     animation: scrollRight 30s linear infinite;
//   }
  
//   .scroll-container:hover .scroll-left,
//   .scroll-container:hover .scroll-right {
//     animation-play-state: paused;
//   }
// `

// // export function TrustedCompaniesSection({ stats = defaultStats, className }: TrustedCompaniesSectionProps) {
// //   // Double the logos for seamless infinite scroll
// //   const extendedLogosRow1 = [...logosRow1, ...logosRow1]
// //   const extendedLogosRow2 = [...logosRow2, ...logosRow2]

// //   return (
// //     <>
// //       <style>{scrollStyles}</style>
// //       <section className={cn('bg-gray-50 py-20', className)}>
// //         <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
// //           {/* Header */}
// //           <div className="text-center mb-16">
// //             <h2 className="text-4xl font-bold text-gray-900 mb-4">
// //               Trusted By Leading Companies
// //             </h2>
// //             <p className="text-xl text-gray-600 max-w-2xl mx-auto">
// //               Over 500+ companies worldwide trust BIGGIFT for their corporate gifting needs
// //             </p>
// //           </div>

// //           {/* Stats Grid */}
// //           <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
// //             {stats.map((stat, index) => (
// //               <div key={index} className="text-center">
// //                 <div className="text-3xl md:text-4xl font-bold text-brand-600 mb-2">
// //                   {stat.value}
// //                 </div>
// //                 <div className="text-gray-600 font-medium">
// //                   {stat.label}
// //                 </div>
// //               </div>
// //             ))}
// //           </div>

// //           {/* Logo Carousels */}
// //           <div className="space-y-12">
// //             {/* First Row - Left to Right */}
// //             <div className="scroll-container overflow-hidden w-full">
// //               <div className="flex scroll-left gap-12 items-center">
// //                 {extendedLogosRow1.map((logo, index) => (
// //                   <div
// //                     key={index}
// //                     className="flex-shrink-0 bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
// //                   >
// //                     <img
// //                       src={logo}
// //                       alt={`Company logo ${index + 1}`}
// //                       className="h-16 w-32 object-contain filter grayscale-0 hover:grayscale-0 transition-all duration-300"
// //                       onError={(e) => {
// //                         // Fallback to logoipsum if main logo fails
// //                         e.currentTarget.src = `https://dummyimage.com/160x80/6b7280/ffffff&text=LOGO${index + 1}`
// //                       }}
// //                     />
// //                   </div>
// //                 ))}
// //               </div>
// //             </div>

// //             {/* Second Row - Right to Left */}
// //             <div className="scroll-container overflow-hidden">
// //               <div className="flex scroll-right gap-12 items-center">
// //                 {extendedLogosRow2.map((logo, index) => (
// //                   <div
// //                     key={index}
// //                     className="flex-shrink-0 bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
// //                   >
// //                     <img
// //                       src={logo}
// //                       alt={`Company logo ${index + 1}`}
// //                       className="h-16 w-32 object-contain filter grayscale-0 hover:grayscale-0 transition-all duration-300"
// //                       onError={(e) => {
// //                         // Fallback to colored placeholder
// //                         e.currentTarget.src = `https://dummyimage.com/160x80/ef4444/ffffff&text=LOGO${index + 8}`
// //                       }}
// //                     />
// //                   </div>
// //                 ))}
// //               </div>
// //             </div>
// //           </div>
// //         </div>
// //       </section>
// //     </>
// //   )
// // }

// export function TrustedCompaniesSection({ stats = defaultStats, className }: TrustedCompaniesSectionProps) {
//   // Double the logos for seamless infinite scroll
//   const extendedLogosRow1 = [...logosRow1, ...logosRow1]
//   const extendedLogosRow2 = [...logosRow2, ...logosRow2]

//   return (
//     <>
//       <style>{scrollStyles}</style>
//       <section className={cn('bg-gray-50 py-20', className)}>
//         {/* Header and Stats - Keep centered */}
//         <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
//           {/* Header */}
//           <div className="text-center mb-16">
//             <h2 className="text-4xl font-bold text-gray-900 mb-4">
//               Trusted By Leading Companies
//             </h2>
//             <p className="text-xl text-gray-600 max-w-2xl mx-auto">
//               Over 500+ companies worldwide trust BIGGIFT for their corporate gifting needs
//             </p>
//           </div>

//           {/* Stats Grid */}
//           <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
//             {stats.map((stat, index) => (
//               <div key={index} className="text-center">
//                 <div className="text-3xl md:text-4xl font-bold text-brand-600 mb-2">
//                   {stat.value}
//                 </div>
//                 <div className="text-gray-600 font-medium">
//                   {stat.label}
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* Logo Carousels - Full Width */}
//         <div className="space-y-12">
//           {/* First Row - Left to Right */}
//           <div className="scroll-container overflow-hidden w-full">
//             <div className="flex scroll-left gap-12 items-center">
//               {extendedLogosRow1.map((logo, index) => (
//                 <div
//                   key={index}
//                   className="flex-shrink-0 bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
//                 >
//                   <img
//                     src={logo}
//                     alt={`Company logo ${index + 1}`}
//                     className="h-16 w-32 object-contain filter grayscale-0 hover:grayscale-0 transition-all duration-300"
//                     onError={(e) => {
//                       e.currentTarget.src = `https://dummyimage.com/160x80/6b7280/ffffff&text=LOGO${index + 1}`
//                     }}
//                   />
//                 </div>
//               ))}
//             </div>
//           </div>

//           {/* Second Row - Right to Left */}
//           <div className="scroll-container overflow-hidden w-full">
//             <div className="flex scroll-right gap-12 items-center">
//               {extendedLogosRow2.map((logo, index) => (
//                 <div
//                   key={index}
//                   className="flex-shrink-0 bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
//                 >
//                   <img
//                     src={logo}
//                     alt={`Company logo ${index + 1}`}
//                     className="h-16 w-32 object-contain filter grayscale-0 hover:grayscale-0 transition-all duration-300"
//                     onError={(e) => {
//                       e.currentTarget.src = `https://dummyimage.com/160x80/ef4444/ffffff&text=LOGO${index + 8}`
//                     }}
//                   />
//                 </div>
//               ))}
//             </div>
//           </div>
//         </div>
//       </section>
//     </>
//   )
// }
import React from 'react'
import { cn } from '@/lib/utils'

// imports
import oracle from '@/assets/company_images/oracle.png';
import cgi from '@/assets/company_images/cgi.png';
import syniti from '@/assets/company_images/syniti.png';
import tesco from '@/assets/company_images/tesco.png';
import ringCentral from '@/assets/company_images/ring_central.png';
import proxelera from '@/assets/company_images/proxelera.png';
import cocaCola from '@/assets/company_images/coca_cola.png';
import logixHealth from '@/assets/company_images/logix_health.png';
import healthEdge from '@/assets/company_images/health_edge.png';
import bridgestone from '@/assets/company_images/bridgestone.png';
import microchip from '@/assets/company_images/microchip.png';
import snitch from '@/assets/company_images/snitch.png';
import ascendion from '@/assets/company_images/ascendion.png';
import swimlane from '@/assets/company_images/swimlane.png';
import azuga from '@/assets/company_images/azuga.png';
import mapei from '@/assets/company_images/mapei.png';

interface StatsData {
  value: string
  label: string
  color: 'red' | 'blue' | 'green' | 'orange'
}

interface TrustedCompaniesSectionProps {
  stats?: StatsData[]
  className?: string
}

const defaultStats: StatsData[] = [
  { value: '500+', label: 'Happy Clients', color: 'red' },
  { value: '20+', label: 'Cities Served', color: 'red' },
  { value: '99.8%', label: 'On-Time Delivery', color: 'red' },
  { value: '4.9/5', label: 'Customer Rating', color: 'red' }
]

const logosRow1 = [
  oracle,
  cgi,
  syniti,
  tesco,
  ringCentral,
  proxelera,
  cocaCola,
  logixHealth,
];

const logosRow2 = [
  healthEdge,
  bridgestone,
  microchip,
  snitch,
  ascendion,
  swimlane,
  azuga,
  mapei,
];

// CSS Keyframes for smooth infinite scrolling
const scrollStyles = `
  @keyframes scrollLeft {
    0% { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  
  @keyframes scrollRight {
    0% { transform: translateX(-50%); }
    100% { transform: translateX(0); }
  }
  
  .scroll-left {
    animation: scrollLeft 40s linear infinite;
  }
  
  .scroll-right {
    animation: scrollRight 40s linear infinite;
  }
  
  .scroll-container:hover .scroll-left,
  .scroll-container:hover .scroll-right {
    animation-play-state: paused;
  }
`

export function TrustedCompaniesSection({ stats = defaultStats, className }: TrustedCompaniesSectionProps) {
  // Triple the logos for smoother infinite scroll
  const extendedLogosRow1 = [...logosRow1, ...logosRow1, ...logosRow1]
  const extendedLogosRow2 = [...logosRow2, ...logosRow2, ...logosRow2]

  return (
    <>
      <style>{scrollStyles}</style>
      <section className={cn('bg-gray-50 py-20', className)}>
        {/* Header and Stats - Keep centered */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Trusted By Leading Companies
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Over 500+ companies worldwide trust BIGGIFT for their corporate gifting needs
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-brand-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Logo Carousels - Full Width */}
        <div className="space-y-8">
          {/* First Row - Left to Right */}
          <div className="scroll-container overflow-hidden w-full p-2">
            <div className="flex scroll-left gap-8 items-center">
              {extendedLogosRow1.map((logo, index) => (
                <div
                  key={index}
                  className="flex-shrink-0 bg-white rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow duration-300 w-[180px] h-[120px] flex items-center justify-center"
                >
                  <img
                    src={logo}
                    alt={`Company logo ${index + 1}`}
                    className="max-h-[70px] max-w-[140px] w-auto h-auto object-contain"
                    onError={(e) => {
                      e.currentTarget.src = `https://dummyimage.com/140x70/e5e7eb/6b7280&text=LOGO`
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Second Row - Right to Left */}
          <div className="scroll-container overflow-hidden w-full p-2">
            <div className="flex scroll-right gap-8 items-center">
              {extendedLogosRow2.map((logo, index) => (
                <div
                  key={index}
                  className="flex-shrink-0 bg-white rounded-xl p-8 shadow-md hover:shadow-lg transition-shadow duration-300 w-[180px] h-[120px] flex items-center justify-center"
                >
                  <img
                    src={logo}
                    alt={`Company logo ${index + 1}`}
                    className="max-h-[70px] max-w-[140px] w-auto h-auto object-contain"
                    onError={(e) => {
                      e.currentTarget.src = `https://dummyimage.com/140x70/e5e7eb/6b7280&text=LOGO`
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
