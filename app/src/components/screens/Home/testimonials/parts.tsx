import React from "react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import FlipText from "@/motion/FlipText";
import { cn } from "@/lib/utils";

export function Heading() {
  return (
    <div className="mb-12 text-center">
      <h2 className="text-2xl font-bold md:text-3xl">
        <FlipText as="span" className="text-gray-900">Clients</FlipText>{" "}
        <FlipText as="span" className="text-primary" startDelay={0.3}>Testimonials</FlipText>
      </h2>
      <p className="mt-2 text-gray-600">
        Over 500+ companies worldwide trust BIGGIFT for their corporate gifting needs
      </p>
    </div>
  );
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("flex gap-1", className)} role="img" aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: count }, (_, i) => (
        <Star key={i} className="h-4 w-4 fill-orange-400 text-orange-400" aria-hidden="true" />
      ))}
    </div>
  );
}

/** Arrows and "3 / 20": the way to reach any testimonial however many there are. */
export function Pager({ active, count, onPrevious, onNext, className }: {
  active: number;
  count: number;
  onPrevious: () => void;
  onNext: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-center gap-6", className)}>
      <button type="button" onClick={onPrevious} aria-label="Previous testimonial" className="rounded-full border border-gray-300 bg-white p-3 text-gray-700 transition-colors hover:border-brand-600 hover:text-brand-600">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <span className="w-16 text-center text-sm font-semibold tabular-nums text-gray-600">
        {active + 1} / {count}
      </span>
      <button type="button" onClick={onNext} aria-label="Next testimonial" className="rounded-full bg-brand-600 p-3 text-white transition-colors hover:bg-brand-700">
        <ArrowRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
