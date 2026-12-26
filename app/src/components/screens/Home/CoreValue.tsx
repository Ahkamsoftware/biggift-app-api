import React from "react"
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

      {/* Values Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        {values.map((value, index) => (
          <div
            key={index}
            style={{ ["--i" as string]: index }}
            className="reveal-child interactive-card group bg-white p-8 rounded-xl shadow-sm text-center"
          >
            <div className="flex justify-center mb-4">
              <div className="bg-brand-100 p-3 rounded-full transition-transform duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6">
                <value.icon className="h-6 w-6 text-brand-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              {value.title}
            </h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              {value.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
