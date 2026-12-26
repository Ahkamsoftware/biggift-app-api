import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useState } from "react"
import { Star, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"
import { fetchGoogleReviews, GoogleReview, GoogleReviewsResponse } from "@/api/googleReviewsApi"

/**
 * Live reviews from the BigGift Google Maps listing.
 * Data: GET /api/v1/public/google-reviews (backend calls Google Places API and caches it).
 * Google returns the overall rating + total count and at most 5 reviews; there is no
 * per-star breakdown, so none is shown. If reviews can't be loaded the section hides
 * itself rather than showing placeholder reviews.
 */

type Filter = "all" | "5" | "4" | "recent"
const PAGE = 3

function Stars({ value, size = "w-4 h-4" }: { value: number; size?: string }) {
  return (
    <div className="flex" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`${size} ${i < Math.round(value) ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`}
        />
      ))}
    </div>
  )
}

function Avatar({ review }: { review: GoogleReview }) {
  const [broken, setBroken] = useState(false)
  const initials = review.author.name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
  if (review.author.photo_url && !broken) {
    return (
      <img
        src={review.author.photo_url}
        alt=""
        referrerPolicy="no-referrer" // Google profile photos refuse some referrers
        onError={() => setBroken(true)}
        className="w-10 h-10 rounded-full object-cover shrink-0"
      />
    )
  }
  return (
    <div className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
      {initials || "G"}
    </div>
  )
}

function ReviewCard({ review }: { review: GoogleReview }) {
  const name = review.author.profile_url ? (
    <a
      href={review.author.profile_url}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-gray-800 hover:text-brand-600 truncate"
    >
      {review.author.name}
    </a>
  ) : (
    <span className="font-semibold text-gray-800 truncate">{review.author.name}</span>
  )

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 text-left hover:shadow-md transition duration-200 flex flex-col">
      <div className="flex items-center gap-3 mb-3 min-w-0">
        <Avatar review={review} />
        <div className="min-w-0 flex flex-col">
          {name}
          {review.relative_time && <span className="text-xs text-gray-500">{review.relative_time}</span>}
        </div>
      </div>
      <Stars value={review.rating} />
      {review.text && (
        <p className="text-gray-600 text-sm leading-relaxed mt-3 line-clamp-6">{review.text}</p>
      )}
      {review.review_url && (
        <a
          href={review.review_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-brand-600"
        >
          Read on Google <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-6 animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-gray-200" />
        <div className="h-3 w-28 bg-gray-200 rounded" />
      </div>
      <div className="h-3 w-full bg-gray-100 rounded mb-2" />
      <div className="h-3 w-5/6 bg-gray-100 rounded mb-2" />
      <div className="h-3 w-2/3 bg-gray-100 rounded" />
    </div>
  )
}

export default function GoogleReviews() {
  const [data, setData] = useState<GoogleReviewsResponse | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [filter, setFilter] = useState<Filter>("all")
  const [startIndex, setStartIndex] = useState(0)

  useEffect(() => {
    let cancelled = false
    fetchGoogleReviews()
      .then((res) => {
        if (cancelled) return
        setData(res)
        setStatus("ready")
      })
      .catch(() => !cancelled && setStatus("error"))
    return () => {
      cancelled = true
    }
  }, [])

  // Nothing real to show: hide the section rather than render placeholder reviews.
  if (status === "error" || (status === "ready" && (!data || data.reviews.length === 0))) return null

  const reviews = data?.reviews ?? []
  let filtered = reviews
  if (filter === "5") filtered = reviews.filter((r) => r.rating === 5)
  else if (filter === "4") filtered = reviews.filter((r) => r.rating === 4)
  else if (filter === "recent")
    filtered = [...reviews].sort(
      (a, b) => new Date(b.publish_time ?? 0).getTime() - new Date(a.publish_time ?? 0).getTime()
    )
  const visible = filtered.slice(startIndex, startIndex + PAGE)
  const canPrev = startIndex > 0
  const canNext = startIndex + PAGE < filtered.length

  const gridCols =
    visible.length === 1 ? "md:grid-cols-1 max-w-md mx-auto" : visible.length === 2 ? "md:grid-cols-2 max-w-2xl mx-auto" : "md:grid-cols-3"

  return (
    <section className="w-full bg-surface-light py-16 px-6 lg:px-20">
      <div className="max-w-6xl mx-auto text-center">
        {/* Header */}
        <div className="flex justify-center items-center gap-2 mb-4">
          <img src="/lovable-uploads/google.svg" alt="Google" className="h-8" />
          <h2 className="text-2xl md:text-3xl font-bold">Google <span className="text-primary">Reviews</span></h2>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto mb-10">
          What our clients say about BIGGIFT on Google Maps.
        </p>

        {/* Overall rating (live from Google) */}
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-10">
          {status === "loading" || !data ? (
            <div className="h-24 animate-pulse flex items-center justify-center gap-6">
              <div className="h-12 w-16 bg-gray-200 rounded" />
              <div className="h-4 w-48 bg-gray-100 rounded" />
            </div>
          ) : (
            <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-10">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-bold text-gray-900">
                  {data.rating != null ? data.rating.toFixed(1) : "–"}
                </span>
                <div className="text-left">
                  <Stars value={data.rating ?? 0} size="w-6 h-6" />
                  <p className="text-sm text-gray-500 font-medium mt-1">
                    Based on {data.total_reviews.toLocaleString()} Google reviews
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {data.maps_url && (
                  <a
                    href={data.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 border border-brand-600 text-brand-600 rounded-lg hover:bg-brand-50 transition text-sm font-semibold"
                  >
                    <img src="/lovable-uploads/google.svg" alt="" className="h-5" />
                    View on Google
                  </a>
                )}
                {data.write_review_url && (
                  <a
                    href={data.write_review_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition text-sm font-semibold"
                  >
                    Write a review
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        {status === "ready" && (
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {([
              { id: "all", label: "All Reviews" },
              { id: "5", label: "5 Stars" },
              { id: "4", label: "4 Stars" },
              { id: "recent", label: "Most Recent" },
            ] as { id: Filter; label: string }[]).map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setFilter(tab.id)
                  setStartIndex(0)
                }}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 border ${
                  filter === tab.id
                    ? "bg-brand-600 border-brand-600 text-white shadow-sm"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Reviews */}
        {status === "loading" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <EmptyState
              mood="thinking"
              title="No reviews with this rating"
              description="Pick another filter to see what our clients are saying."
            />
          </div>
        ) : (
          <div className="relative flex items-center">
            {filtered.length > PAGE && (
              <button
                aria-label="Previous reviews"
                onClick={() => canPrev && setStartIndex(startIndex - 1)}
                disabled={!canPrev}
                className={`absolute -left-6 lg:-left-8 top-1/2 -translate-y-1/2 bg-white shadow-md border border-gray-100 p-3 rounded-full hover:bg-gray-50 transition z-10 ${
                  canPrev ? "" : "opacity-30 cursor-not-allowed"
                }`}
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
            )}

            <div className={`grid grid-cols-1 ${gridCols} gap-6 w-full`}>
              {visible.map((review, idx) => (
                <ReviewCard key={`${review.author.name}-${review.publish_time ?? idx}`} review={review} />
              ))}
            </div>

            {filtered.length > PAGE && (
              <button
                aria-label="Next reviews"
                onClick={() => canNext && setStartIndex(startIndex + 1)}
                disabled={!canNext}
                className={`absolute -right-6 lg:-right-8 top-1/2 -translate-y-1/2 bg-white shadow-md border border-gray-100 p-3 rounded-full hover:bg-gray-50 transition z-10 ${
                  canNext ? "" : "opacity-30 cursor-not-allowed"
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
