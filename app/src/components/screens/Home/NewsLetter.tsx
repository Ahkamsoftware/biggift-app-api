import React from "react"
import { Input } from '@/components/ui/input';

export default function Newsletter() {
  return (
    <section className="w-full py-10 px-4 sm:px-6 lg:px-20">
      <div className="max-w-7xl mx-auto bg-brand-100 rounded-xl shadow-sm text-center p-6 sm:p-10">
        {/* Heading */}
        <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-3">
          Stay Updated With Our Newsletter
        </h2>
        <p className="text-gray-600 mb-6">
          Get the latest corporate gifting insights, trends, and exclusive
          offers delivered to your inbox weekly.
        </p>

        {/* Input + Button */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-0 max-w-md mx-auto">
          <Input
            type="email"
            placeholder="Enter your email" size="lg" className="flex-1 sm:rounded-r-none"
          />
          <button className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-6 py-3 rounded-lg sm:rounded-l-none sm:rounded-r-lg">
            Subscribe
          </button>
        </div>
      </div>
    </section>
  )
}
