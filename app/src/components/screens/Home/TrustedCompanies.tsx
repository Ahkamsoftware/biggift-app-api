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

interface Logo {
  src: string
  name: string
  /** width / height of the (trimmed) image */
  aspect: number
}

const logosRow1: Logo[] = [
  { src: oracle, name: 'Oracle', aspect: 7.22 },
  { src: cgi, name: 'CGI', aspect: 2.07 },
  { src: syniti, name: 'Syniti', aspect: 2.33 },
  { src: tesco, name: 'Tesco', aspect: 3.54 },
  { src: ringCentral, name: 'RingCentral', aspect: 6.46 },
  { src: proxelera, name: 'Proxelera', aspect: 6.63 },
  { src: cocaCola, name: 'Coca-Cola', aspect: 2.88 },
  { src: logixHealth, name: 'LogixHealth', aspect: 4.1 },
]

const logosRow2: Logo[] = [
  { src: healthEdge, name: 'HealthEdge', aspect: 1.07 },
  { src: bridgestone, name: 'Bridgestone', aspect: 1.48 },
  { src: microchip, name: 'Microchip', aspect: 4.08 },
  { src: snitch, name: 'Snitch', aspect: 5.58 },
  { src: ascendion, name: 'Ascendion', aspect: 4.11 },
  { src: swimlane, name: 'Swimlane', aspect: 4.48 },
  { src: azuga, name: 'Azuga', aspect: 3.27 },
  { src: mapei, name: 'Mapei', aspect: 4.07 },
]

/**
 * Optical sizing: give every logo roughly the same visual area, so wide
 * wordmarks and square marks look equally weighted. Clamped to the card.
 */
const LOGO_AREA = 3400
const MAX_W = 136
const MAX_H = 56
function logoSize(aspect: number) {
  let width = Math.sqrt(LOGO_AREA * aspect)
  let height = width / aspect
  if (width > MAX_W) { width = MAX_W; height = width / aspect }
  if (height > MAX_H) { height = MAX_H; width = height * aspect }
  return { width: Math.round(width), height: Math.round(height) }
}

// The track holds two identical copies; sliding it by -50% lands exactly on
// the start of the second copy, so the loop is seamless. Items use a right
// margin (not flex gap) so both halves are the same width.
const scrollStyles = `
  @keyframes logoScrollLeft {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }
  @keyframes logoScrollRight {
    from { transform: translateX(-50%); }
    to { transform: translateX(0); }
  }
  .logo-track-left { animation: logoScrollLeft 45s linear infinite; }
  .logo-track-right { animation: logoScrollRight 45s linear infinite; }
  .logo-marquee:hover .logo-track-left,
  .logo-marquee:hover .logo-track-right { animation-play-state: paused; }
  .logo-marquee {
    -webkit-mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
    mask-image: linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
  }
  @media (prefers-reduced-motion: reduce) {
    .logo-track-left, .logo-track-right { animation: none; }
  }
`

function LogoRow({ logos, direction }: { logos: Logo[]; direction: 'left' | 'right' }) {
  const items = [...logos, ...logos]
  return (
    // Vertical padding leaves room for the card shadow, which overflow-hidden would otherwise clip
    <div className="logo-marquee overflow-hidden w-full py-4">
      <ul className={cn('flex w-max', direction === 'left' ? 'logo-track-left' : 'logo-track-right')}>
        {items.map((logo, index) => {
          const size = logoSize(logo.aspect)
          const isCopy = index >= logos.length
          return (
            <li
              key={index}
              aria-hidden={isCopy || undefined}
              className="mr-6 md:mr-8 flex h-[104px] w-[168px] md:h-[120px] md:w-[190px] flex-shrink-0 items-center justify-center rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <img
                src={logo.src}
                alt={isCopy ? '' : logo.name}
                width={size.width}
                height={size.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                style={{ width: size.width, height: size.height }}
                className="object-contain select-none"
              />
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function TrustedCompaniesSection({ stats = defaultStats, className }: TrustedCompaniesSectionProps) {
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

        {/* Logo carousels - full width */}
        <div className="space-y-2" aria-label="Companies that trust BIGGIFT">
          <LogoRow logos={logosRow1} direction="left" />
          <LogoRow logos={logosRow2} direction="right" />
        </div>
      </section>
    </>
  )
}
