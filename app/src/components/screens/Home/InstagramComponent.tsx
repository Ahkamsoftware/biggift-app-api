import React, { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function InstagramFeed() {
  // Our own product photography, each linking to the brand's Instagram profile.
  const PROFILE = "https://www.instagram.com/official_biggift/"
  const posts = [
    { img: "/images/products/polo1.jpg", alt: "Branded polo t-shirt" },
    { img: "/images/products/mug-set1.jpg", alt: "Custom printed mug set" },
    { img: "/images/products/notebook1.jpg", alt: "Branded notebook" },
    { img: "/images/products/bottle1.jpg", alt: "Custom water bottle" },
    { img: "/images/products/laptop-bag1.jpg", alt: "Branded laptop bag" },
    { img: "/images/products/pen-set1.jpg", alt: "Executive pen set" },
  ].map((p) => ({ ...p, link: PROFILE }))

  const [startIndex, setStartIndex] = useState(0)
  const visiblePosts = posts.slice(startIndex, startIndex + 5)

  const handlePrev = () => {
    if (startIndex > 0) setStartIndex(startIndex - 1)
  }

  const handleNext = () => {
    if (startIndex + 5 < posts.length) setStartIndex(startIndex + 1)
  }

  return (
    <section className="w-full bg-gradient-to-b from-pink-50 to-pink-100 py-16 px-6 lg:px-20">
      <div className="max-w-7xl mx-auto text-center">
        {/* Header */}
        <div className="flex justify-center items-center gap-2 mb-3">
          <img
            src="/lovable-uploads/instagram.svg"
            alt=""
            className="h-8 w-8"
          />
          <h2 className="text-2xl md:text-3xl font-bold">
            Follow Us On <span className="text-primary">Instagram</span>
          </h2>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto mb-6">
          Stay updated with our latest corporate gifting projects, client
          success stories, and behind-the-scenes content from the BIGGIFT team.
        </p>

        {/* Follow Button */}
       <a
          href="https://www.instagram.com/official_biggift/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition"
        >
          <img
            src="/lovable-uploads/instagram.svg"
            alt="Instagram"
            className="h-5 w-5"
          />
          Follow @Official_biggift
          <img
            src="/lovable-uploads/insta_link.svg"
            alt="Instagram"
            className="h-5 w-5"
          />
        </a>


        {/* Carousel */}
        <div className="relative mt-12">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={handlePrev}
            disabled={startIndex === 0}
            aria-label="Previous posts"
            className={`hidden md:flex absolute -left-6 top-1/2 -translate-y-1/2 bg-white shadow p-2 rounded-full z-10 ${
              startIndex === 0 ? "opacity-40 cursor-not-allowed" : ""
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Posts */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {visiblePosts.map((post, idx) => (
              <a
                key={idx}
                href={post.link}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${post.alt} - see more on Instagram`}
                className={`overflow-hidden rounded-xl shadow hover:scale-105 transform transition bg-white ${idx === 4 ? "hidden md:block" : ""}`}
              >
                <img
                  src={post.img}
                  alt={post.alt}
                  loading="lazy"
                  className="w-full aspect-square md:aspect-auto md:h-64 object-cover"
                />
              </a>
            ))}
          </div>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={handleNext}
            disabled={startIndex + 5 >= posts.length}
            aria-label="Next posts"
            className={`hidden md:flex absolute -right-6 top-1/2 -translate-y-1/2 bg-white shadow p-2 rounded-full z-10 ${
              startIndex + 5 >= posts.length
                ? "opacity-40 cursor-not-allowed"
                : ""
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </section>
  )
}
