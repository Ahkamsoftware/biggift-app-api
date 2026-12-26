import React from "react"
import { Calendar, Clock, ArrowRight } from "lucide-react"

const articles = [
  {
    category: "Business Strategy",
    title: "The Psychology Of Corporate Gifting: Building Stronger....",
    description:
      "Discover how thoughtful corporate gifts can strengthen professional relationships and boost employee morale through ...",
    date: "1/15/2024",
    readTime: "5 min read",
    image:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?fit=crop&w=600&q=80",
    link: "#",
  },
  {
    category: "Trends",
    title: "2024 Corporate Gifting Trends: What To Expect This Year",
    description:
      "Stay ahead of the curve with our comprehensive guide to corporate gifting trends shaping the business landscape in ...",
    date: "1/15/2024",
    readTime: "5 min read",
    image:
      "https://images.unsplash.com/photo-1607082349566-187342175e2f?fit=crop&w=600&q=80",
    link: "#",
  },
  {
    category: "Trends",
    title: "2024 Corporate Gifting Trends: What To Expect This Year",
    description:
      "Stay ahead of the curve with our comprehensive guide to corporate gifting trends shaping the business landscape in ...",
    date: "1/15/2024",
    readTime: "5 min read",
    image:
      "https://images.unsplash.com/photo-1607082349566-187342175e2f?fit=crop&w=600&q=80",
    link: "#",
  },
]

export default function LatestInsights() {
  return (
    <section className="w-full py-16 px-4 sm:px-6 lg:px-20 bg-gray-50">
      <div className="max-w-6xl mx-auto text-center mb-12">
        <h2 className="text-2xl md:text-3xl font-bold mb-4">
          Latest <span className="text-primary">Insights</span>
        </h2>
        <p className="text-gray-600 max-w-3xl mx-auto">
          Stay informed with our latest articles on corporate gifting trends,
          strategies, and best practices to help your business succeed.
        </p>
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 max-w-6xl mx-auto">
        {articles.map((article, index) => (
          <div
            key={index}
            style={{ ["--i" as string]: index }}
            className="reveal-child interactive-card group bg-white rounded-xl shadow-sm overflow-hidden"
          >
            {/* Image */}
            <div className="relative overflow-hidden">
              <img
                src={article.image}
                alt={article.title}
                className="card-zoom w-full h-48 object-cover"
              />
              <span className="absolute top-3 left-3 bg-brand-600 text-white text-xs font-medium px-3 py-1 rounded">
                {article.category}
              </span>
            </div>

            {/* Content */}
            <div className="p-6">
              <h3 className="text-lg font-semibold text-brand-600 mb-2">
                {article.title}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed mb-4">
                {article.description}
              </p>

              {/* Meta Info */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-gray-500">
                <div className="flex items-center gap-3 whitespace-nowrap">
                  <span className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    {article.date}
                  </span>
                  <span className="flex items-center">
                    <Clock className="h-4 w-4 mr-1" />
                    {article.readTime}
                  </span>
                </div>
                <a
                  href={article.link}
                  className="text-brand-600 font-medium flex items-center whitespace-nowrap"
                >
                  Read More <ArrowRight className="h-4 w-4 ml-1" />
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Button */}
      <div className="text-center mt-12">
        <button className="bg-brand-600 hover:bg-brand-700 text-white px-6 py-3 rounded-lg flex items-center mx-auto">
          View All Category <ArrowRight className="h-5 w-5 ml-2" />
        </button>
      </div>
    </section>
  )
}
