import React from "react"
import { LucideIcon, ShieldCheck, Clock, Palette, Package, Headphones, Star } from "lucide-react"
import { cn } from "@/lib/utils"

export  interface Feature {
  icon: LucideIcon
  title: string
  description: string
  color: "blue" | "green" | "yellow" | "purple" | "teal" | "pink"
}

interface FeaturesSectionProps {
  heading: string
  headingHighlight?: string
  subheading: string
  features: Feature[]
  className?: string
}

export function FeaturesSection({ heading, headingHighlight, subheading, features, className }: FeaturesSectionProps) {
     const bgStyles: Record<Feature["color"], string> = {
    blue: "bg-blue-50",
    green: "bg-green-50",
    yellow: "bg-yellow-50",
    purple: "bg-purple-50",
    teal: "bg-teal-50",
    pink: "bg-pink-50",
  }
  const colorStyles: Record<Feature["color"], string> = {
    blue: "border-blue-300 bg-blue-50 text-blue-600",
    green: "border-green-300 bg-green-50 text-green-600",
    yellow: "border-yellow-300 bg-yellow-50 text-yellow-600",
    purple: "border-purple-300 bg-purple-50 text-purple-600",
    teal: "border-teal-300 bg-teal-50 text-teal-600",
    pink: "border-pink-300 bg-pink-50 text-pink-600",
  }
 const borderStyles: Record<Feature["color"], string> = {
    blue: "border-blue-300",
    green: "border-green-300",
    yellow: "border-yellow-300",
    purple: "border-purple-300",
    teal: "border-teal-300",
    pink: "border-pink-300",
  }

  return (
    <section className={cn("w-full py-12 px-6 lg:px-24 bg-gray-50", className)}>
      {/* Heading */}
      <div className="mb-6 text-center">
        <h2 className="text-3xl font-bold">{headingHighlight ? (<>{heading} <span className="text-primary">{headingHighlight}</span></>) : heading}</h2>
        <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">{subheading}</p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, description, color }, i) => (
          <div
            key={i}
            style={{ ["--i" as string]: i }}
            className={cn(
              "reveal-child interactive-card group rounded-2xl p-6 text-center shadow-sm border-2 flex flex-col justify-center items-center", // ⬅ border is thicker now
             
              borderStyles[color]
            )}
          >
            {/* Icon */}
            <div className="mb-4 flex justify-center">
              <div className={cn("rounded-full p-3 transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6", colorStyles[color])}>
                <Icon className="h-6 w-6" />
              </div>
            </div>

            {/* Title */}
            <h3 className="mb-2 text-lg font-semibold text-gray-900">{title}</h3>

            {/* Description */}
            <p className="text-sm text-gray-600 line-clamp-3">{description}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
