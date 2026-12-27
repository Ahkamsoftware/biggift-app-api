import { type Scene } from "../sceneData";
import { SceneCharacters } from "./SceneCharacters";

interface SceneOverlayProps {
  scene: Scene;
  index: number;
  active: boolean;
  totalScenes: number;
}

export function SceneOverlay({ scene, index, active, totalScenes }: SceneOverlayProps) {
  return (
    <div
      data-scene={scene.id}
      className="w-full flex items-center"
      style={{
        height: "100vh",
        pointerEvents: "none",
      }}
    >
      <div
        className="relative w-full h-full flex items-center px-4 md:px-12 lg:px-20"
        style={{
          opacity: active ? 1 : 0.1,
          transition: "opacity 0.6s ease",
        }}
      >
        {/* Text panel — left side */}
        <div
          className="max-w-md z-10 rounded-2xl px-5 py-4"
          style={{
            pointerEvents: active ? "auto" : "none",
            transform: active ? "translateX(0)" : "translateX(-20px)",
            transition: "all 0.6s cubic-bezier(.4,0,.2,1)",
            background: active ? "rgba(0,0,0,0.35)" : "transparent",
            backdropFilter: active ? "blur(8px)" : "none",
            WebkitBackdropFilter: active ? "blur(8px)" : "none",
          }}
        >
          <span className="text-xs font-mono uppercase tracking-widest text-amber-300/80 block mb-1">
            {scene.era}
          </span>
          <h2 className="text-xl md:text-2xl lg:text-3xl font-serif font-bold text-white leading-tight mb-3 drop-shadow-lg">
            {scene.title}
          </h2>
          {scene.body.map((p, i) => (
            <p
              key={i}
              className="text-sm md:text-base text-white/85 leading-relaxed mb-2 drop-shadow-md"
            >
              {p}
            </p>
          ))}

          {scene.quote && (
            <blockquote className="mt-3 pl-3 border-l-2 border-amber-400/60">
              <p className="text-sm italic text-amber-100/90">
                &ldquo;{scene.quote.text}&rdquo;
              </p>
              {scene.quote.translation && (
                <p className="text-xs text-amber-200/70 mt-1">
                  — {scene.quote.translation}
                </p>
              )}
              <cite className="text-xs text-amber-300/60 not-italic block mt-1">
                — {scene.quote.by}
              </cite>
            </blockquote>
          )}

          {scene.facts && scene.facts.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {scene.facts.map((fact, i) => (
                <span
                  key={i}
                  className="inline-block text-xs px-2 py-1 rounded-full bg-white/10 text-white/80 backdrop-blur-sm"
                >
                  {fact}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Characters — right side */}
        <div className="absolute right-4 md:right-12 lg:right-20 bottom-16 md:bottom-24">
          <SceneCharacters characters={scene.characters} active={active} />
        </div>
      </div>
    </div>
  );
}
