import { intro } from "../sceneData";

export function JourneyIntro() {
  return (
    <div className="flex items-center justify-center w-full" style={{ height: "100vh" }}>
      <div className="text-center px-6 max-w-2xl">
        <span className="text-xs font-mono uppercase tracking-[0.3em] text-amber-300/70 block mb-4">
          {intro.kicker}
        </span>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-4 drop-shadow-lg leading-tight">
          {intro.title}
        </h1>
        <p className="text-lg md:text-xl text-white/70 whitespace-pre-line leading-relaxed mb-6">
          {intro.subtitle}
        </p>
        <p className="text-sm text-white/50 max-w-md mx-auto">{intro.body}</p>
        <div className="mt-8 animate-bounce">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="mx-auto text-amber-300/60"
          >
            <path
              d="M12 5v14m0 0l-7-7m7 7l7-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-xs text-white/40 mt-2 block">Scroll to begin</span>
        </div>
      </div>
    </div>
  );
}
