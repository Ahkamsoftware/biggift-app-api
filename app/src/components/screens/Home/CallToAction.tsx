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
    <div className="w-full flex justify-center py-8">
      <div className="relative flex w-full max-w-4xl items-center justify-between rounded-xl border bg-white px-6 py-6 shadow-md">
        {/* Left Content */}
        <div className="text-center">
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
        <div className="flex items-center gap-3">
          <Button
            className="bg-red-600 hover:bg-red-700 text-white"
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
