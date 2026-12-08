import React from "react"
import { Link } from "react-router-dom"

export function CallToActionCatelogue() {
  return (
    <section className="w-full my-10 px-6 lg:px-12">
      <div className="bg-brand-600 py-6 px-6 lg:px-8 rounded-lg text-center text-white shadow-md">
        {/* Heading */}
        <h2 className="text-2xl font-bold mb-3">
          Can’t Find What You’re Looking For?
        </h2>

        {/* Subheading */}
        <p className=" text-sm md:text-base opacity-90 mb-6">
          Our team can help you create custom themes and products tailored to your specific needs. 
          Let’s work together to make your corporate gifting memorable.
        </p>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/brand-store#brand-store-form"
            className="rounded-md bg-white px-6 py-2 font-semibold text-brand-600 shadow hover:bg-gray-100 transition"
          >
            Get Custom Quote
          </Link>
          <Link
            to="/catalogue"
            className="rounded-md border border-white px-6 py-2 font-semibold text-white hover:bg-brand-700 transition"
          >
            Browse Full Catalogue
          </Link>
        </div>
      </div>
    </section>
  )
}

export default CallToActionCatelogue
