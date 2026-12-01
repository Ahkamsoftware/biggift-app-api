import React from "react"

export default function Newsletter() {
  return (
    <section className="w-full py-10 px-6 lg:px-20">
      <div className="max-w-7xl mx-auto bg-[#FFEAEA] rounded-xl shadow-sm text-center p-10">
        {/* Heading */}
        <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-3">
          Stay Updated With Our Newsletter
        </h2>
        <p className="text-gray-600 mb-6">
          Get the latest corporate gifting insights, trends, and exclusive
          offers delivered to your inbox weekly.
        </p>

        {/* Input + Button */}
        <div className="flex items-center justify-center max-w-md mx-auto">
          <input
            type="email"
            placeholder="Enter your email"
            className="flex-1 px-4 py-3 rounded-l-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-red-500"
          />
          <button className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 py-3 rounded-r-lg">
            Subscribe
          </button>
        </div>
      </div>
    </section>
  )
}
