import React, { useState } from "react"
import { Star, ChevronLeft, ChevronRight } from "lucide-react"

export default function GoogleReviews() {
  const reviews = [
    {
      name: "Rajesh Krishnan",
      company: "Tech Core Solution",
      initials: "RK",
      rating: 5,
      date: "2024-01-20",
      feedback:
        "Exceptional service and quality products! BIGGIFT helped us create amazing welcome kits for our new employees. The customization options are fantastic and the delivery was right on time.",
    },
    {
      name: "Priya Sharma",
      company: "FinanceFirst Bank",
      initials: "PS",
      rating: 5,
      date: "2024-01-18",
      feedback:
        "Outstanding experience from start to finish. The team at BIGGIFT understood our requirements perfectly and delivered premium quality gifts that impressed our clients. The brand store feature is a game-changer for our company.",
    },
    {
      name: "Amit Patel",
      company: "EcoGreen Corp",
      initials: "AP",
      rating: 4,
      date: "2024-01-15",
      feedback:
        "We have been working with BIGGIFT for over 2 years now. Their eco-friendly product range aligns perfectly with our sustainability goals. Customer service is good, and quality is consistently reliable.",
    },
    {
      name: "Sneha Rao",
      company: "Innovatech",
      initials: "SR",
      rating: 5,
      date: "2024-01-25",
      feedback:
        "BIGGIFT made it so easy for us to manage bulk gifting with zero hassle. The customization options are excellent, and our clients loved the thoughtful gifts.",
    },
    {
      name: "Arjun Mehta",
      company: "FutureVision",
      initials: "AM",
      rating: 4,
      date: "2024-01-22",
      feedback:
        "Highly professional team. Quick delivery, high-quality products, and great customer support. Will definitely order again for our next project.",
    },
    {
      name: "Vikram Malhotra",
      company: "Alpha Developers",
      initials: "VM",
      rating: 5,
      date: "2024-01-26",
      feedback:
        "Fantastic experience! The customization interface was smooth, and the corporate gifts were a huge hit at our annual meet. Excellent packaging and delivery coordination.",
    },
    {
      name: "Neha Gupta",
      company: "Apex Healthcare",
      initials: "NG",
      rating: 5,
      date: "2024-01-24",
      feedback:
        "Super responsive support and premium merchandise. They helped us select and customize 500+ gift boxes on very short notice. Exceptional performance!",
    }
  ]

  // Calculate dynamic stats from reviews data
  const totalCount = reviews.length
  const starCounts = {
    5: reviews.filter((r) => r.rating === 5).length,
    4: reviews.filter((r) => r.rating === 4).length,
    3: reviews.filter((r) => r.rating === 3).length,
    2: reviews.filter((r) => r.rating === 2).length,
    1: reviews.filter((r) => r.rating === 1).length,
  }
  const averageRating = (
    reviews.reduce((acc, r) => acc + r.rating, 0) / totalCount
  ).toFixed(1)

  const [filter, setFilter] = useState<"all" | "5" | "4" | "recent">("all")
  const [startIndex, setStartIndex] = useState(0)

  // Filter and sort reviews
  let filteredReviews = [...reviews]
  if (filter === "5") {
    filteredReviews = reviews.filter((r) => r.rating === 5)
  } else if (filter === "4") {
    filteredReviews = reviews.filter((r) => r.rating === 4)
  } else if (filter === "recent") {
    filteredReviews = [...reviews].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    )
  }

  const visibleReviews = filteredReviews.slice(startIndex, startIndex + 3)

  const handleFilterChange = (newFilter: "all" | "5" | "4" | "recent") => {
    setFilter(newFilter)
    setStartIndex(0) // Reset pagination
  }

  const handlePrev = () => {
    if (startIndex > 0) {
      setStartIndex(startIndex - 1)
    }
  }

  const handleNext = () => {
    if (startIndex + 3 < filteredReviews.length) {
      setStartIndex(startIndex + 1)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })
  }

  const getGridColsClass = (count: number) => {
    if (count === 1) return "md:grid-cols-1 max-w-md mx-auto"
    if (count === 2) return "md:grid-cols-2 max-w-2xl mx-auto"
    return "md:grid-cols-3"
  }

  return (
    <section className="w-full bg-blue-50 py-16 px-6 lg:px-20">
      <div className="max-w-6xl mx-auto text-center">
        {/* Header */}
        <div className="flex justify-center items-center gap-2 mb-4">
          <img
            src="/lovable-uploads/google.svg"
            alt="Google"
            className="h-8"
          />
          <h2 className="text-2xl md:text-3xl font-bold">Google Reviews</h2>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto mb-10">
          See what our satisfied clients are saying about their experience with
          BIGGIFT. <br /> Real feedback from real businesses.
        </p>

        {/* Rating Card */}
        <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            {/* Average Rating Block */}
            <div className="text-center md:border-r md:border-gray-100 md:pr-8">
              <h3 className="text-5xl font-bold text-gray-900 mb-2">{averageRating}</h3>
              <div className="flex justify-center text-yellow-400 mb-2">
                {Array.from({ length: 5 }).map((_, i) => {
                  const ratingVal = parseFloat(averageRating)
                  const isFull = i < Math.floor(ratingVal)
                  const isHalf = !isFull && (ratingVal % 1) >= 0.5
                  return (
                    <Star
                      key={i}
                      className={`w-6 h-6 ${
                        isFull || isHalf ? "fill-yellow-400 text-yellow-400" : "text-gray-200"
                      }`}
                    />
                  )
                })}
              </div>
              <p className="text-sm text-gray-500 font-medium">Based on {totalCount} verified reviews</p>
              <div className="mt-4 flex justify-center">
                <a
                  href="https://www.google.com/search?sca_esv=77c54c512549c0a1&sxsrf=ANbL-n5iB-ZkEF49CflQYh-vmiLswq4iWg:1780157227520&si=AL3DRZEsmMGCryMMFSHJ3StBhOdZ2-6yYkXd_doETEE1OR-qOWKZGAe03mbXxHy-C1_kJdWjzvMjKT7lDElWZphL5OeAiyGNNh58qGy5bXe0DOhCdW_yRhIGkMelhpGwTI-k_oLxl_va&q=BIGGIFT+Reviews&sa=X&ved=2ahUKEwiogMO5suGUAxX7R2wGHRtRJKwQ0bkNegQIJhAH&biw=1440&bih=812&dpr=2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 border border-brand-600 text-brand-600 rounded-lg hover:bg-brand-50 transition text-sm font-semibold"
                >
                  <img
                    src="/lovable-uploads/google.svg"
                    alt="Google"
                    className="h-5"
                  />
                  View On Google
                  <img
                    src="/lovable-uploads/google_link.svg"
                    alt="Google"
                    className="h-5 w-5"
                  />
                </a>
              </div>
            </div>

            {/* Distribution Graph */}
            <div className="col-span-2 flex flex-col gap-2">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = starCounts[star as 1 | 2 | 3 | 4 | 5] || 0
                const pct = totalCount > 0 ? (count / totalCount) * 100 : 0
                return (
                  <div key={star} className="flex items-center gap-3">
                    <span className="w-3 text-sm font-semibold text-gray-700">{star}</span>
                    <Star className="w-4 h-4 text-yellow-400 fill-current shrink-0" />
                    <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-12 text-right text-xs text-gray-500 font-medium">
                      {count} ({Math.round(pct)}%)
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {[
            { id: "all", label: "All Reviews" },
            { id: "5", label: "5 Stars" },
            { id: "4", label: "4 Stars" },
            { id: "recent", label: "Most Recent" },
          ].map((tab) => {
            const isActive = filter === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => handleFilterChange(tab.id as any)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border ${
                  isActive
                    ? "bg-brand-600 border-brand-600 text-white shadow-sm"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Reviews Carousel */}
        {filteredReviews.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <p className="text-gray-500">No reviews found matching this filter.</p>
          </div>
        ) : (
          <div className="relative flex items-center">
            {/* Left Button */}
            {filteredReviews.length > 3 && (
              <button aria-label="Previous"
                onClick={handlePrev}
                disabled={startIndex === 0}
                className={`absolute -left-6 lg:-left-8 top-1/2 -translate-y-1/2 bg-white shadow-md border border-gray-100 p-3 rounded-full hover:bg-gray-50 transition z-10 ${
                  startIndex === 0 ? "opacity-30 cursor-not-allowed" : ""
                }`}
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
            )}

            {/* Visible Reviews */}
            <div className={`grid grid-cols-1 ${getGridColsClass(filteredReviews.length)} gap-6 w-full transition-all duration-300`}>
              {visibleReviews.map((review, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-left hover:shadow-md transition duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-inner">
                          {review.initials}
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-800">{review.name}</h4>
                          <p className="text-xs text-gray-500">{review.company}</p>
                        </div>
                      </div>
                      <div className="flex text-yellow-400">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                        {Array.from({ length: 5 - review.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 text-gray-200" />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed mb-4">"{review.feedback}"</p>
                  </div>
                  <p className="text-xs text-gray-400 mt-auto font-medium">{formatDate(review.date)}</p>
                </div>
              ))}
            </div>

            {/* Right Button */}
            {filteredReviews.length > 3 && (
              <button aria-label="Next"
                onClick={handleNext}
                disabled={startIndex + 3 >= filteredReviews.length}
                className={`absolute -right-6 lg:-right-8 top-1/2 -translate-y-1/2 bg-white shadow-md border border-gray-100 p-3 rounded-full hover:bg-gray-50 transition z-10 ${
                  startIndex + 3 >= filteredReviews.length
                    ? "opacity-30 cursor-not-allowed"
                    : ""
                }`}
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
