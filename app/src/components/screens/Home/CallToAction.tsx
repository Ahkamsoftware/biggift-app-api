import React from "react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

const scrollToGetInTouch = () => {
  const el = document.getElementById('get-in-touch');
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

export default function CallToAction() {
  return (
    <div className="w-full flex justify-center py-8 px-4">
      <div className="relative flex w-full max-w-4xl flex-col items-center gap-4 sm:flex-row sm:justify-between rounded-xl border bg-white px-4 sm:px-6 py-6 shadow-md">
        {/* Left Content */}
        <div className="text-center sm:text-left">
  <h3 className="text-lg font-bold text-gray-900">
    Ready to get started?
  </h3>
  <p className="text-sm text-gray-600">
    Join 500+ companies who trust BIGGIFT for their corporate gifting needs.
  </p>
</div>

        {/* Divider (hidden on mobile) */}
        <div className="hidden h-12 w-px bg-gray-200 sm:block"></div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            gift="unwrap"
            className="bg-brand-600 hover:bg-brand-700 text-white"
            onClick={scrollToGetInTouch}
          >
            Get Quote
          </Button>
          <Link to="/catalogue">
            <Button variant="outline">View Catalog</Button>
          </Link>
        </div>

       
      </div>
    </div>
  )
}
