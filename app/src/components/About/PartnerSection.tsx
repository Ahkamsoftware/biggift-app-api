import React from "react";
import { Button } from "@/components/ui/button";

const PartnerSection: React.FC = () => {
  return (
    <section className="py-16 px-4  bg-brand-100">
      <div className="max-w-4xl mx-auto text-center">
        {/* Heading */}
        <h2 className="text-3xl md:text-4xl font-bold mb-6">
          Ready to <span className="text-primary">Partner with Us?</span>
        </h2>

        {/* Subtext */}
        <p className="text-lg mb-8 opacity-90 max-w-2xl mx-auto">
          Join hundreds of companies who trust BIGGIFT to elevate their corporate gifting
          needs and build stronger business relationships.
        </p>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            size="lg"
            variant="secondary"
            className="bg-primary text-white hover:bg-gray-100"
          >
            Get Started Today
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-black hover:bg-white hover:text-primary"
          >
            Schedule a Consultation
          </Button>
        </div>
      </div>
    </section>
  );
};

export default PartnerSection;
