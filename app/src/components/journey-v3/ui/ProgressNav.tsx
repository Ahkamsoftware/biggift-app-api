import { type Scene } from "../sceneData";

interface Props {
  scenes: Scene[];
  activeIndex: number;
  progress: number;
}

export function ProgressNav({ scenes, activeIndex, progress }: Props) {
  const activeScene = scenes[activeIndex];

  return (
    <>
      {/* Scene indicator — top right */}
      <div className="fixed top-6 right-6 z-50 text-right pointer-events-none">
        <span className="text-xs font-mono uppercase tracking-widest text-amber-300/60 block">
          {activeScene?.era}
        </span>
        <span className="text-sm font-medium text-white/80">
          {activeScene?.nav}
        </span>
      </div>

      {/* Dot nav — right edge */}
      <nav className="fixed right-3 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-1.5 items-center">
        {scenes.map((s, i) => {
          const isActive = i === activeIndex;
          const isPast = i < activeIndex;
          return (
            <div
              key={s.id}
              title={s.nav}
              className="relative group"
            >
              <div
                className="w-2 h-2 rounded-full transition-all duration-300"
                style={{
                  background: isActive
                    ? "#c9a96e"
                    : isPast
                    ? "rgba(201,169,110,0.5)"
                    : "rgba(255,255,255,0.2)",
                  transform: isActive ? "scale(1.5)" : "scale(1)",
                  boxShadow: isActive ? "0 0 8px rgba(201,169,110,0.6)" : "none",
                }}
              />
              {/* Tooltip */}
              <span className="absolute right-5 top-1/2 -translate-y-1/2 text-xs text-white/70 bg-black/60 px-2 py-0.5 rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                {s.nav}
              </span>
            </div>
          );
        })}
      </nav>

      {/* Progress bar — bottom */}
      <div className="fixed bottom-0 left-0 right-0 h-0.5 z-50 bg-white/10">
        <div
          className="h-full bg-amber-400/60 transition-all duration-200"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </>
  );
}
