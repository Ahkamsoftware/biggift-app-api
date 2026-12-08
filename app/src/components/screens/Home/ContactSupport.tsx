import React from "react"
import { MessageCircle } from "lucide-react"

export default function ContactSupport() {
  return (
    <section className="w-full bg-brand-600 text-white rounded-lg py-6 px-4 sm:px-8 text-center max-w-6xl mx-auto my-4">
      <h2 className="text-2xl md:text-3xl font-bold mb-3">
        Still Have Questions?
      </h2>
      <p className="text-white/90 mb-6 max-w-2xl mx-auto">
        Our team is here to help! Get in touch for personalized assistance with
        your corporate gifting needs.
      </p>
      <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 max-w-sm sm:max-w-none mx-auto">
        {/* Chat With Biggy */}
        <button className="flex items-center justify-center gap-2 px-6 py-2 rounded-md bg-white text-brand-600 font-medium hover:bg-gray-100 transition">
          <MessageCircle className="w-5 h-5" />
          Chat With Biggy
        </button>

        {/* Contact Sales Team */}
        <button className="px-6 py-2 rounded-md border border-white text-white font-medium hover:bg-brand-700 transition">
          Contact Sales Team
        </button>
      </div>
    </section>
  )
}
