import React, { useState, useRef, useEffect, useCallback } from "react";
import { Plus, Minus, HelpCircle } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

const faqs = [
  {
    question: "What is minimum order quantity for corporate gifts?",
    answer:
      "Minimum order quantities vary by product category: Apparel (50 pieces), Tech accessories (25 pieces), Office supplies (100 pieces), Drinkware (50 pieces). For premium gifts and custom items, we can accommodate smaller quantities with adjusted pricing. Contact us for specific requirements.",
  },
  {
    question: "How long does it take to deliver customized products?",
    answer:
      "Delivery timelines depend on product type, customization required, and order quantity. Typically, it ranges from 7–15 business days.",
  },
  {
    question: "What customisation options are available?",
    answer:
      "We offer logo printing, engraving, custom packaging, personalized notes, and more to make your gifts unique.",
  },
  {
    question: "Do you provide samples before placing bulk orders?",
    answer:
      "Yes, samples are available upon request so you can check quality before finalizing large orders.",
  },
  {
    question: "What is a Brand Store and how it works?",
    answer:
      "A Brand Store is a dedicated online portal for your employees or clients to choose gifts from a curated collection. It simplifies large-scale gifting.",
  },
  {
    question: "What are your payment terms and options?",
    answer:
      "We accept online transfers, credit cards, and corporate invoicing with flexible payment terms depending on order size.",
  },
  {
    question: "Do you ship internationally?",
    answer:
      "Yes, we provide international shipping with reliable logistics partners to deliver gifts globally.",
  },
  {
    question: "Can you handle large corporate events and bulk orders?",
    answer:
      "Absolutely! We specialize in handling events and bulk corporate gifting with seamless logistics and timely delivery.",
  },
  {
    question: "What quality standards do you follow?",
    answer:
      "We maintain strict quality checks to ensure all gifts meet corporate standards for durability and presentation.",
  },
  {
    question: "Do you offer eco-friendly and sustainable gift options?",
    answer:
      "Yes, we offer a wide range of sustainable, eco-friendly, and reusable gift options.",
  },
];

function CollapsibleAnswer({ open, children }: { open: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  const measure = useCallback(() => {
    if (ref.current) setHeight(ref.current.scrollHeight);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  useEffect(() => {
    measure();
  }, [children, measure]);

  return (
    <div
      className="overflow-hidden transition-all duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]"
      style={{ maxHeight: open ? height : 0, opacity: open ? 1 : 0 }}
    >
      <div ref={ref} className="pb-5 pr-10">
        {children}
      </div>
    </div>
  );
}

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  const left = faqs.slice(0, 5);
  const right = faqs.slice(5);

  return (
    <section className="w-full py-20 px-4 sm:px-6 lg:px-20 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <Reveal>
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-600 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
              <HelpCircle className="w-4 h-4" />
              Got Questions?
            </div>
            <h2 className="text-3xl md:text-4xl font-bold">
              Frequently <span className="text-primary">Asked Questions</span>
            </h2>
            <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-base">
              Everything you need to know about our corporate gifting services.
              Can't find what you're looking for?{" "}
              <a href="#get-in-touch" className="text-brand-600 font-medium hover:underline">
                Get in touch
              </a>
            </p>
          </div>
        </Reveal>

        {/* Two-column accordion */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-0">
          {/* Left column */}
          <div>
            {left.map((faq, i) => {
              const idx = i;
              const isOpen = openIndex === idx;
              return (
                <Reveal key={idx} delay={i * 60}>
                  <div
                    className={`group border border-gray-100 rounded-xl mb-3 transition-all duration-300 ${
                      isOpen
                        ? "bg-brand-50/60 border-brand-100 shadow-sm"
                        : "bg-white hover:border-gray-200 hover:shadow-sm"
                    }`}
                  >
                    <button
                      onClick={() => toggle(idx)}
                      className="flex items-start gap-4 w-full text-left p-5"
                      aria-expanded={isOpen}
                    >
                      <span
                        className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-colors duration-300 ${
                          isOpen
                            ? "bg-brand-600 text-white"
                            : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 font-semibold text-gray-900 text-[15px] leading-snug pt-1">
                        {faq.question}
                      </span>
                      <span
                        className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 mt-0.5 ${
                          isOpen
                            ? "bg-brand-600 text-white rotate-0"
                            : "bg-gray-100 text-gray-500 group-hover:bg-gray-200"
                        }`}
                      >
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    <CollapsibleAnswer open={isOpen}>
                      <div className="px-5 pl-[4.25rem]">
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </CollapsibleAnswer>
                  </div>
                </Reveal>
              );
            })}
          </div>

          {/* Right column */}
          <div>
            {right.map((faq, i) => {
              const idx = i + 5;
              const isOpen = openIndex === idx;
              return (
                <Reveal key={idx} delay={i * 60 + 100}>
                  <div
                    className={`group border border-gray-100 rounded-xl mb-3 transition-all duration-300 ${
                      isOpen
                        ? "bg-brand-50/60 border-brand-100 shadow-sm"
                        : "bg-white hover:border-gray-200 hover:shadow-sm"
                    }`}
                  >
                    <button
                      onClick={() => toggle(idx)}
                      className="flex items-start gap-4 w-full text-left p-5"
                      aria-expanded={isOpen}
                    >
                      <span
                        className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-colors duration-300 ${
                          isOpen
                            ? "bg-brand-600 text-white"
                            : "bg-gray-100 text-gray-400 group-hover:bg-gray-200"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 font-semibold text-gray-900 text-[15px] leading-snug pt-1">
                        {faq.question}
                      </span>
                      <span
                        className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 mt-0.5 ${
                          isOpen
                            ? "bg-brand-600 text-white rotate-0"
                            : "bg-gray-100 text-gray-500 group-hover:bg-gray-200"
                        }`}
                      >
                        {isOpen ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    <CollapsibleAnswer open={isOpen}>
                      <div className="px-5 pl-[4.25rem]">
                        <p className="text-gray-600 text-sm leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </CollapsibleAnswer>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
