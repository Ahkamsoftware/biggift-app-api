import React from "react"
import { ArrowRight, Eye } from "lucide-react"
import { cn } from "@/lib/utils"
import { Link } from "react-router-dom"

export interface Theme {
  title: string
  description: string
  image: string
  features: string[]
  link: string
}

interface ProductThemesProps {
  themes: Theme[]
  className?: string
}

export function ProductThemes({ themes, className }: ProductThemesProps) {
  return (
    <section className={cn("w-full py-12 px-6 lg:px-12 bg-gray-50", className)}>
      {/* Heading */}
      <div className="mb-12 text-center">
        <h2 className="text-3xl font-bold">Our Product <span className="text-primary">Themes</span></h2>
        <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">
          Discover our curated collection of corporate gifts organized by themes and occasions. 
          Find the perfect gifts for every business need and celebration.
        </p>
      </div>

      {/* Themes Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {themes.map(({ title, description, image, features, link }, i) => (
          <div
            key={i}
            style={{ ["--i" as string]: i }}
            className="reveal-child interactive-card group flex flex-col overflow-hidden rounded-sm bg-white shadow-md"
          >
            {/* Image */}
            <img
              src={image}
              alt={title}
              className="card-zoom h-48 w-full object-cover"
            />

            {/* Content */}
            <div className="flex flex-col flex-1 p-6">
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <p className="mt-2 text-sm text-gray-600">{description}</p>
<p className="mt-3 text-sm text-gray-600 ">Key Features:</p>
              {/* Features */}
              <div className="mt-3 flex flex-wrap gap-2">
                {features.map((f, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-brand-50 px-3 py-1 text-xs font-medium text-brand-600"
                  >
                    {f}
                  </span>
                ))}
              </div>

              {/* Button */}
              <Link
                to={link}
               className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-black font-semibold shadow hover:bg-brand-600 hover:text-white transition"

              >
                <Eye className="h-4 w-4" />
                View All
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* View Product Themes Button */}
      <div className="mt-10 flex justify-center">
        <Link
          to="/themes"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white shadow hover:bg-brand-700 transition"
        >
          View Product Themes&nbsp;<ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
