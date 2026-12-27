import React from "react"
import { SpotlightCards } from "@/components/PageHeader/SpotlightCards"
import { Heart, Award, Users, Globe, Shield, TrendingUp } from "lucide-react"

const values = [
  {
    icon: Heart,
    title: "Customer First",
    description:
      "Every decision we make puts our customers and their success at the center of everything we do.",
  },
  {
    icon: Award,
    title: "Quality Excellence",
    description:
      "We maintain the highest standards in product quality and service delivery, exceeding expectations every time.",
  },
  {
    icon: Users,
    title: "Partnership",
    description:
      "We build long-term relationships based on trust, transparency, and mutual growth with our clients.",
  },
  {
    icon: Globe,
    title: "Innovation",
    description:
      "Continuously evolving to meet changing market needs with creative solutions and cutting-edge technology.",
  },
  {
    icon: Shield,
    title: "Integrity",
    description:
      "Operating with honesty, transparency, and ethical business practices in all our interactions.",
  },
  {
    icon: TrendingUp,
    title: "Growth Mindset",
    description:
      "Embracing challenges and continuously learning to drive success for our clients and ourselves.",
  },
]

export default function CoreValues() {
  return (
    <section
      className="w-full py-16 px-6 lg:px-20 bg-brand-50"
    >
      <div className="max-w-6xl mx-auto text-center mb-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-4">
          Our <span className="text-primary">Core Values</span>
        </h2>
        <p className="text-gray-700 max-w-3xl mx-auto">
          These principles guide everything we do and shape our commitment to
          excellence in every interaction with our clients and partners.
        </p>
      </div>

      <SpotlightCards
        className="mx-auto max-w-6xl sm:grid-cols-2 md:grid-cols-3"
        cards={values.map(({ icon, title, description }) => ({ icon, title, text: description }))}
      />
    </section>
  )
}
