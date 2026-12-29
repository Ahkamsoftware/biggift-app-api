import React from "react"
import { LucideIcon } from "lucide-react"
import { SpotlightCards, type SpotlightTone } from "@/components/PageHeader/SpotlightCards"
import { cn } from "@/lib/utils"

export  interface Feature {
  icon: LucideIcon
  title: string
  description: string
  color: SpotlightTone
}

interface FeaturesSectionProps {
  heading: string
  headingHighlight?: string
  subheading: string
  features: Feature[]
  className?: string
}

export function FeaturesSection({ heading, headingHighlight, subheading, features, className }: FeaturesSectionProps) {
  return (
    <section className={cn("w-full py-12 px-6 lg:px-24 bg-gray-50", className)}>
      {/* Heading */}
      <div className="mb-6 text-center">
        <h2 className="text-3xl font-bold">{headingHighlight ? (<>{heading} <span className="text-primary">{headingHighlight}</span></>) : heading}</h2>
        <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">{subheading}</p>
      </div>

      <SpotlightCards
        className="mx-auto max-w-6xl sm:grid-cols-2 lg:grid-cols-3"
        cards={features.map(({ icon, title, description, color }) => ({ icon, title, color, text: description }))}
      />
    </section>
  )
}
