import React, { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function InstagramFeed() {
  const posts = [
    {
      img: "https://picsum.photos/400/400?random=1",
      link: "#",
    },
    {
      img: "https://picsum.photos/400/400?random=2",
      link: "#",
    },
    {
      img: "https://picsum.photos/400/400?random=3",
      link: "#",
    },
    {
      img: "https://picsum.photos/400/400?random=4",
      link: "#",
    },
    {
      img: "https://picsum.photos/400/400?random=5",
      link: "#",
    },
    {
      img: "https://picsum.photos/400/400?random=6",
      link: "#",
    },
  ]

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
            src="https://cdn-icons-png.flaticon.com/512/174/174855.png"
            alt="Instagram"
            className="h-8 w-8"
          />
          <h2 className="text-2xl md:text-3xl font-bold">
            Follow Us On Instagram
          </h2>
        </div>
        <p className="text-gray-600 max-w-2xl mx-auto mb-6">
          Stay updated with our latest corporate gifting projects, client
          success stories, and behind-the-scenes content from the BIGGIFT team.
        </p>

        {/* Follow Button */}
       <a
          href="#"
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
            onClick={handlePrev}
            disabled={startIndex === 0}
            className={`absolute -left-6 top-1/2 -translate-y-1/2 bg-white shadow p-2 rounded-full z-10 ${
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
                className="overflow-hidden rounded-xl shadow hover:scale-105 transform transition bg-white"
              >
                <img
                  src={post.img}
                  alt={`Instagram post ${idx + 1}`}
                  className="w-full h-64 object-cover" // fixed height
                />
              </a>
            ))}
          </div>

          {/* Right Arrow */}
          <button
            onClick={handleNext}
            disabled={startIndex + 5 >= posts.length}
            className={`absolute -right-6 top-1/2 -translate-y-1/2 bg-white shadow p-2 rounded-full z-10 ${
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
