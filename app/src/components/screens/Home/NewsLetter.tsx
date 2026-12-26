import React, { useEffect, useRef } from "react"
import { Input } from '@/components/ui/input';
import { useNewsletter } from '@/hooks/useNewsletter';
import { confettiFrom, tieRibbon } from '@/lib/celebrate';
import { RibbonParts } from '@/components/ui/gift-cta';

export default function Newsletter() {
  const { email, setEmail, submitting, done, submit } = useNewsletter("homepage");
  const submitRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!done) return;
    tieRibbon(submitRef.current);
    confettiFrom(submitRef.current);
  }, [done]);
  return (
    <section className="w-full py-10 px-4 sm:px-6 lg:px-20">
      <div className="max-w-7xl mx-auto bg-brand-100 rounded-xl shadow-sm text-center p-6 sm:p-10">
        {/* Heading */}
        <h2 className="text-xl md:text-2xl font-bold mb-3">
          Stay Updated With <span className="text-primary">Our Newsletter</span>
        </h2>
        <p className="text-gray-600 mb-6">
          Get the latest corporate gifting insights, trends, and exclusive
          offers delivered to your inbox weekly.
        </p>

        {/* Input + Button */}
        <form onSubmit={submit} noValidate className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-0 max-w-md mx-auto">
          <label htmlFor="newsletter-email" className="sr-only">Email for newsletter</label>
          <Input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email" size="lg" className="flex-1 sm:rounded-r-none"
          />
          <button
            ref={submitRef}
            type="submit"
            disabled={submitting}
            className="gift-ribbon bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-medium px-6 py-3 rounded-lg sm:rounded-l-none sm:rounded-r-lg transition-all hover:shadow-lg active:scale-[0.97]"
          >
            {submitting ? "Subscribing…" : "Subscribe"}
            <RibbonParts />
          </button>
        </form>
      </div>
    </section>
  )
}
