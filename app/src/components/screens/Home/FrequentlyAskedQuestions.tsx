import React, { useState } from "react"
import { ChevronDown } from "lucide-react"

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
]

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index)
  }

  return (
    <section className="w-full py-16 px-6 lg:px-20 bg-gray-50">
      {/* Header */}
      <div className="text-center mb-10">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
          Frequently Asked Questions
        </h2>
        <p className="text-gray-600 mt-2 max-w-2xl mx-auto">
          Stay informed with our latest articles on corporate gifting trends,
          strategies, and best practices to help your business succeed.
        </p>
      </div>

      {/* FAQ Card */}
      <div className="bg-white rounded-2xl shadow-md p-6 md:p-10 max-w-4xl mx-auto">
        {faqs.map((faq, index) => (
          <div key={index} className="border-b last:border-none">
            <button
              onClick={() => toggleFAQ(index)}
              className="flex justify-between items-center w-full py-4 text-left font-bold text-gray-900"
            >
              {faq.question}
              <ChevronDown
                className={`w-5 h-5 text-gray-500 transition-transform ${
                  openIndex === index ? "rotate-180" : ""
                }`}
              />
            </button>
            {openIndex === index && (
              <div className="pb-4 text-gray-600 text-sm">
                {faq.answer}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
