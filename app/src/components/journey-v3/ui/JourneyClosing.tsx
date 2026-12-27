import { closing } from "../sceneData";

export function JourneyClosing() {
  return (
    <div className="flex items-center justify-center w-full" style={{ height: "100vh" }}>
      <div className="text-center px-6 max-w-2xl">
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-serif font-bold text-white mb-3 drop-shadow-lg">
          {closing.title}
        </h2>
        <p className="text-lg text-amber-200/80 mb-8">{closing.tagline}</p>
        <div className="flex gap-4 justify-center flex-wrap" style={{ pointerEvents: "auto" }}>
          {closing.ctas.map((cta) => (
            <a
              key={cta.to}
              href={cta.to}
              className="inline-block px-6 py-3 rounded-full text-sm font-medium transition-all hover:scale-105"
              style={{
                background: cta.to === "/products" ? "#c9a96e" : "transparent",
                color: cta.to === "/products" ? "#1a1a1a" : "#c9a96e",
                border: "1px solid #c9a96e",
              }}
            >
              {cta.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
