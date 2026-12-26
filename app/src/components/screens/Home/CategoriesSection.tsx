import React from "react"
import { cn } from "@/lib/utils"
import { ArrowRight } from "lucide-react"
import { Link } from "react-router-dom"

interface Category {
  title: string
  description: string
  image: string
  link: string
}

interface CategoriesSectionProps {
  heading: string
  headingHighlight?: string
  subheading: string
  categories: Category[]
  className?: string
}

export function CategoriesSection({
  heading,
  headingHighlight,
  subheading,
  categories,
  className,
}: CategoriesSectionProps) {
  return (
    <section className={cn("w-full py-12 pb-0 px-6 lg:px-12 bg-white", className)}>
      {/* Heading */}
      <div className="mb-6 text-center">
        <h2 className="text-3xl font-bold">{headingHighlight ? (<>{heading} <span className="text-primary">{headingHighlight}</span></>) : heading}</h2>
        <p className="mt-3 text-lg text-gray-600 max-w-2xl mx-auto">
          {subheading}
        </p>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {categories.map(({ title, description, image, link }, i) => (
          <div
            key={i}
            style={{ ["--i" as string]: i }}
            className="reveal-child interactive-card group flex flex-col overflow-hidden rounded-2xl bg-white shadow-md"
          >
            {/* Image */}
            <img
              src={image}
              alt={title}
              className="card-zoom h-40 w-full object-cover"
            />

            {/* Content */}
            <div className="flex flex-col flex-1 p-4">
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <p className="mt-2 text-sm text-gray-600 line-clamp-2">
                {description}
              </p>
              <Link
                to={link}
                className="mt-4 inline-flex items-center text-sm font-semibold text-brand-600 hover:underline"
              >
                Explore {title}
                <span className="ml-1" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* View All Button */}
      <div className="mt-10 flex justify-center">
        <Link
          to="/products"
          className="inline-flex items-center rounded-lg bg-brand-600 px-6 py-3 font-semibold text-white shadow hover:bg-brand-700 transition"
        >
          View All Categories&nbsp;<ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
