import React from "react"
import { Eye, Target } from "lucide-react"

export default function VisionMission() {
  return (
    <section className="w-full py-16 px-6 lg:px-20 bg-gray-50">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
        
        {/* Vision Card */}
        <div className="border border-brand-600 rounded-xl bg-white p-8 shadow-sm text-center hover:shadow-md transition">
          <div className="flex justify-center mb-4">
            <div className="bg-brand-100 p-3 rounded-full">
              <Eye className="h-6 w-6 text-brand-600" />
            </div>
          </div>
          <h3 className="text-xl font-semibold mb-3">Our <span className="text-primary">Vision</span></h3>
          <p className="text-gray-600 leading-relaxed">
            To become the global leader in corporate gifting solutions, enabling
            businesses worldwide to build stronger relationships and create
            lasting impressions through thoughtfully curated, high-quality
            branded merchandise.
          </p>
        </div>

        {/* Mission Card */}
        <div className="border border-brand-600 rounded-xl bg-white p-8 shadow-sm text-center hover:shadow-md transition">
          <div className="flex justify-center mb-4">
            <div className="bg-brand-100 p-3 rounded-full">
              <Target className="h-6 w-6 text-brand-600" />
            </div>
          </div>
          <h3 className="text-xl font-semibold mb-3">Our <span className="text-primary">Mission</span></h3>
          <p className="text-gray-600 leading-relaxed">
            To simplify corporate gifting by providing exceptional products,
            seamless customization, and outstanding service that helps our
            clients strengthen their business relationships and enhance their
            brand presence in the marketplace.
          </p>
        </div>
      </div>
    </section>
  )
}
