import React from 'react';
import { Badge } from '@/components/ui/badge';

interface StorySectionProps {
  story: {
    description: string;
    stats: Array<{
      label: string;
      value: string;
    }>;
    certification: string;
  } | null;
}

const StorySection: React.FC<StorySectionProps> = ({ story }) => {
  if (!story) return null;

  return (
  <section className="w-full py-16 px-6 lg:px-20 bg-white">
      {/* Heading */}
      {/* <div className="mb-12 text-center">
        
      </div> */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Left Content */}
        <div>
            <h2 className="text-3xl font-bold">Our <span className="text-primary">Story</span></h2>
          <p className="text-gray-800 text-lg leading-relaxed mb-6">
            Founded in 2004, BIGGIFT emerged from a simple yet powerful vision: 
            to make corporate gifting meaningful, accessible, and impactful. 
            What started as a small team with big dreams has evolved into a trusted partner 
            for over 500 organizations worldwide.
          </p>
          <p className="text-gray-800 text-lg leading-relaxed mb-10">
            We believe that every gift tells a story, strengthens relationships, 
            and creates moments that matter. Our journey has been marked by continuous innovation, 
            unwavering commitment to quality, and an obsession with customer satisfaction.
          </p>

          {/* Stats */}
          <div className="flex flex-wrap gap-10">
            <div>
              <h3 className="text-2xl font-bold text-brand-600 text-center">22+</h3>
              <p className="text-gray-700">Years of Excellence</p>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-brand-600 text-center">50K+</h3>
              <p className="text-gray-700">Products Delivered</p>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-brand-600 text-center">98%</h3>
              <p className="text-gray-700">Customer Satisfaction</p>
            </div>
          </div>
        </div>

        {/* Right Image */}
        <div className="relative">
          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f"
            alt="Team working"
            className="w-full h-[400px] object-cover rounded-2xl shadow-lg"
          />
          {/* Floating Badge - overlapping */}
          <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg flex items-center gap-3 border border-gray-200">
            <div className="bg-brand-100 p-2 rounded-full">
                <img
            src="lovable-uploads\iso_badge.svg"
            alt="iso_badge"
            className="w-full h-[34px] object-cover rounded-2xl shadow-lg"
          />
              {/* <BadgeCheck className="h-6 w-6 text-brand-600" /> */}
              {/* public\lovable-uploads\iso_badge.svg */}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">ISO 9001:2015</p>
              <p className="text-xs font-bold text-gray-600">Quality Certified</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StorySection;