import React from "react";

const categories = [
  "All",
  "Business Strategy",
  "Trends",
  "Case Studies",
  "Sustainability",
];

function Balloon({ className = "", size = 48, color = "#FAD4DA", style = {} }) {
  return (
    <svg
      aria-hidden
      className={className}
      width={size}
      height={size * 1.6}
      viewBox="0 0 64 100"
      fill="none"
      style={style}
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="32" cy="32" rx="26" ry="28" fill={color} opacity="0.95" />
      <path d="M32 60 C32 72, 25 80, 32 92" stroke="#7A1F26" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M32 60 C32 72, 39 80, 32 92" stroke="#7A1F26" strokeWidth="0.8" strokeLinecap="round" opacity="0.2" />
      <ellipse cx="26" cy="26" rx="6" ry="4" fill="#ffffff" opacity="0.25" />
    </svg>
  );
}

function Gift({ className = "", size = 36, color = "#F8DDE0", style = {} }) {
  return (
    <svg
      aria-hidden
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={style}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="2" y="7" width="20" height="12" rx="2" fill={color} />
      <path d="M12 7v12" stroke="#E35A5A" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M6 7c0-2 2-3 4-3s4 1 4 3" stroke="#E35A5A" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export default function BlogHeader({ active = "All" }) {
  return (
    <header className="relative bg-[#fdeff1]"> 
      {/* large faint background word */}
      {/* <div className="pointer-events-none absolute inset-0 flex items-start justify-center">
        <span className="hidden md:inline-block text-[6.5rem] lg:text-[8rem] font-extrabold text-black/5 leading-none select-none">
          BIGGIFT
        </span>
      </div> */}

      {/* Decorative icons (balloons, gifts, squiggles) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* left balloons cluster */}
        <div className="absolute left-6 top-10 transform -translate-x-1/2 md:left-16 md:top-20">
          <Balloon size={48} className="" color="#FFDDE1" />
          <div className="mt-6 -ml-2">
            <Balloon size={36} color="#FCEBEF" />
          </div>
        </div>

        {/* right gift icons */}
        <div className="absolute right-8 top-24 md:right-20 md:top-28">
          <Gift size={44} color="#FAD6DA" />
        </div>

        {/* small squiggles and tiny gifts */}
        <div className="absolute left-1/2 transform -translate-x-1/2 -translate-y-4 opacity-60">
          <svg width="160" height="20" viewBox="0 0 160 20" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 10 C20 0, 40 20, 60 10 C80 0, 100 20, 120 10 C140 0, 160 20, 180 10" stroke="#F6C7CC" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Main content container */}
      <div className="max-w-6xl mx-auto px-6 py-16 relative z-10">
        <div className="text-center md:text-center">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold text-gray-900">
            BIGGIFT Blog
          </h1>

          <p className="mt-4 max-w-3xl mx-auto text-sm md:text-base text-gray-600">
            Insights, trends, and expert advice on corporate gifting, business relationships, and building
            stronger connections through thoughtful giving.
          </p>
        </div>

        {/* category pills */}
        <div className="mt-8 flex justify-center gap-3 flex-wrap">
          {categories.map((cat) => {
            const isActive = cat === active;
            return (
              <button
                key={cat}
                type="button"
                className={`inline-flex items-center justify-center min-w-[92px] px-4 py-2 rounded-md text-sm font-medium transition-shadow duration-150 ${
                  isActive
                    ? "bg-red-600 text-white shadow-md"
                    : "bg-white border border-gray-200 text-gray-700 hover:shadow-sm"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      

     
    </header>
  );
}
