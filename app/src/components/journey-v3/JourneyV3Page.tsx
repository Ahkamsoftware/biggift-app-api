import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { scenes, intro, closing, type SceneDialog } from "./sceneData";
import { Link, useNavigate } from "react-router-dom";

type Phase = "intro" | "scene" | "closing";

/* ─── Dialog Bubble ─── */
function DialogBubble({ dialog }: { dialog: SceneDialog }) {
  const isNarrator = dialog.speaker === "Narrator";

  if (isNarrator) {
    return (
      <motion.div
        className="absolute bottom-36 left-1/2 -translate-x-1/2 w-full max-w-xl px-6"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
      >
        <p className="text-white/90 text-base md:text-lg italic leading-relaxed text-center backdrop-blur-md bg-black/30 border border-white/[0.06] px-7 py-5 rounded-2xl">
          {dialog.text}
        </p>
      </motion.div>
    );
  }

  const isLeft = dialog.side === "left";

  return (
    <motion.div
      className={`absolute bottom-36 ${isLeft ? "left-6 md:left-12" : "right-6 md:right-12"} max-w-sm md:max-w-md`}
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.96 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <div className="inline-block bg-brand text-white text-[11px] font-semibold mb-1.5 tracking-[0.15em] uppercase px-2.5 py-0.5 rounded-md">
        {dialog.speaker}
      </div>
      <div className="relative bg-white/95 text-gray-900 px-5 py-4 rounded-2xl shadow-xl">
        <p className="text-sm md:text-[15px] leading-relaxed">{dialog.text}</p>
        <div
          className={`absolute -bottom-1.5 ${isLeft ? "left-5" : "right-5"} w-3 h-3 bg-white/95 rotate-45`}
        />
      </div>
    </motion.div>
  );
}

/* ─── Dot Navigation ─── */
function DotNav({
  current,
  onGo,
}: {
  current: number;
  onGo: (i: number) => void;
}) {
  let lastAct = 0;

  return (
    <div className="fixed right-3 md:right-5 top-1/2 -translate-y-1/2 flex flex-col items-end gap-[5px] z-30">
      {scenes.map((scene, i) => {
        const isActive = i === current;
        const isPast = i < current;
        const isNewAct = scene.act !== lastAct;
        lastAct = scene.act;

        return (
          <div key={scene.id} className="flex flex-col items-end">
            {isNewAct && i > 0 && <div className="h-2" />}
            {isNewAct && (
              <span className="text-[8px] text-white/25 uppercase tracking-[0.15em] mr-1 mb-1 hidden md:block">
                Act {scene.act}
              </span>
            )}
            <button
              onClick={() => onGo(i)}
              className={`rounded-full transition-all duration-300 ${
                isActive
                  ? "w-2.5 h-2.5 bg-brand-400 shadow-[0_0_6px_rgba(218,37,28,0.5)]"
                  : isPast
                    ? "w-[7px] h-[7px] bg-white/35"
                    : "w-[7px] h-[7px] bg-white/15 hover:bg-white/25"
              }`}
              aria-label={`Go to scene: ${scene.nav}`}
            />
          </div>
        );
      })}
    </div>
  );
}

/* ─── Scroll Hint ─── */
function ScrollHint() {
  return (
    <motion.div
      className="absolute bottom-20 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-white/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <span className="text-[10px] tracking-[0.25em] uppercase">
        Scroll to continue
      </span>
      <motion.svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        animate={{ y: [0, 5, 0] }}
        transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19 9l-7 7-7-7"
        />
      </motion.svg>
    </motion.div>
  );
}

/* ─── Arrow Button ─── */
function ArrowBtn({
  direction,
  onClick,
  disabled,
}: {
  direction: "left" | "right";
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
        disabled
          ? "bg-white/5 text-white/15 cursor-default"
          : "bg-white/10 hover:bg-white/20 text-white/70 hover:text-white active:scale-95 backdrop-blur-sm"
      }`}
      aria-label={direction === "left" ? "Previous" : "Next"}
    >
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d={direction === "left" ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
        />
      </svg>
    </button>
  );
}

/* ═══════════════════════════════════════
   MAIN PAGE COMPONENT
   ═══════════════════════════════════════ */
export default function JourneyV3Page() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("intro");
  const [sceneIdx, setSceneIdx] = useState(0);
  const [dialogIdx, setDialogIdx] = useState(-1);
  const [transitioning, setTransitioning] = useState(false);
  const cooldown = useRef(0);
  const touchStartY = useRef(0);

  const scene = scenes[sceneIdx];
  const totalDialogs = scene?.dialogs?.length ?? 0;

  const advance = useCallback(() => {
    if (transitioning) return;
    const now = Date.now();
    if (now - cooldown.current < 400) return;
    cooldown.current = now;

    if (phase === "intro") {
      setPhase("scene");
      setSceneIdx(0);
      setDialogIdx(-1);
      return;
    }

    if (phase === "closing") return;

    if (dialogIdx < totalDialogs - 1) {
      setDialogIdx((d) => d + 1);
    } else {
      if (sceneIdx < scenes.length - 1) {
        setTransitioning(true);
        setTimeout(() => {
          setSceneIdx((s) => s + 1);
          setDialogIdx(-1);
          setTransitioning(false);
        }, 700);
      } else {
        setPhase("closing");
      }
    }
  }, [phase, sceneIdx, dialogIdx, totalDialogs, transitioning]);

  const goBack = useCallback(() => {
    if (transitioning) return;
    const now = Date.now();
    if (now - cooldown.current < 400) return;
    cooldown.current = now;

    if (phase === "closing") {
      setPhase("scene");
      setSceneIdx(scenes.length - 1);
      setDialogIdx(scenes[scenes.length - 1].dialogs.length - 1);
      return;
    }

    if (phase === "intro") return;

    if (dialogIdx > -1) {
      setDialogIdx((d) => d - 1);
    } else if (sceneIdx > 0) {
      setTransitioning(true);
      const prev = scenes[sceneIdx - 1];
      setTimeout(() => {
        setSceneIdx((s) => s - 1);
        setDialogIdx(prev.dialogs.length - 1);
        setTransitioning(false);
      }, 700);
    } else {
      setPhase("intro");
    }
  }, [phase, sceneIdx, dialogIdx, transitioning]);

  const goToScene = useCallback(
    (idx: number) => {
      if (transitioning || idx === sceneIdx) return;
      setTransitioning(true);
      setTimeout(() => {
        setSceneIdx(idx);
        setDialogIdx(-1);
        setPhase("scene");
        setTransitioning(false);
      }, 700);
    },
    [transitioning, sceneIdx],
  );

  /* Wheel — accumulate delta, trigger once per gesture */
  const wheelAccum = useRef(0);
  const wheelTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    const handle = (e: WheelEvent) => {
      e.preventDefault();
      wheelAccum.current += e.deltaY;
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => {
        const delta = wheelAccum.current;
        wheelAccum.current = 0;
        if (Math.abs(delta) < 30) return;
        if (delta > 0) advance();
        else goBack();
      }, 80);
    };
    window.addEventListener("wheel", handle, { passive: false });
    return () => {
      window.removeEventListener("wheel", handle);
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
    };
  }, [advance, goBack]);

  /* Keyboard */
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " ") {
        e.preventDefault();
        advance();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goBack();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [advance, goBack]);

  /* Touch */
  useEffect(() => {
    const start = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };
    const end = (e: TouchEvent) => {
      const dy = touchStartY.current - e.changedTouches[0].clientY;
      if (dy > 50) advance();
      else if (dy < -50) goBack();
    };
    window.addEventListener("touchstart", start, { passive: true });
    window.addEventListener("touchend", end, { passive: true });
    return () => {
      window.removeEventListener("touchstart", start);
      window.removeEventListener("touchend", end);
    };
  }, [advance, goBack]);

  /* Determine background */
  const bgGradient =
    phase === "intro"
      ? "radial-gradient(ellipse at 50% 60%, #2a0a0a 0%, #1a0808 50%, #0a0404 100%)"
      : phase === "closing"
        ? "radial-gradient(ellipse at 50% 50%, #3d1010 0%, #1a0808 50%, #0a0404 100%)"
        : scene.gradient;

  const bgImage = phase === "scene" ? scene.imagePath : undefined;

  const isAtEnd = dialogIdx >= totalDialogs - 1;
  const isAtStart = dialogIdx <= -1 && sceneIdx === 0;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black select-none cursor-default">
      {/* Background crossfade */}
      <AnimatePresence mode="sync">
        <motion.div
          key={phase === "scene" ? `bg-${sceneIdx}` : phase}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        >
          <div
            className="absolute inset-0"
            style={{ background: bgGradient }}
          />
          {bgImage && (
            <img
              src={bgImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Vignette overlay */}
      <div className="absolute inset-0 pointer-events-none z-[1]">
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/20" />
      </div>

      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="absolute top-5 left-6 md:left-10 z-40 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center text-white/70 hover:text-white transition-all duration-200 active:scale-95"
        aria-label="Go back"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* ─── INTRO ─── */}
      <AnimatePresence>
        {phase === "intro" && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.7 }}
          >
            <motion.span
              className="text-[11px] tracking-[0.35em] uppercase text-brand-400/70 mb-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              {intro.kicker}
            </motion.span>
            <motion.h1
              className="text-5xl md:text-7xl lg:text-8xl font-sans text-white leading-[1.1]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              A journey
              <br />
              <span className="text-brand-400 italic">of giving.</span>
            </motion.h1>
            <motion.p
              className="text-white/50 mt-6 max-w-md text-sm md:text-base leading-relaxed whitespace-pre-line"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
            >
              {intro.subtitle}
            </motion.p>

            <motion.div
              className="absolute bottom-14 flex flex-col items-center gap-2 text-white/35"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.4 }}
            >
              <span className="text-[10px] tracking-[0.25em] uppercase">
                Scroll to begin
              </span>
              <motion.svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                animate={{ y: [0, 6, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 2,
                  ease: "easeInOut",
                }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M19 9l-7 7-7-7"
                />
              </motion.svg>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── SCENE ─── */}
      {phase === "scene" && (
        <>
          {/* Chapter header (always visible) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`header-${sceneIdx}`}
              className="absolute top-5 left-16 md:left-20 z-10"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4 }}
            >
              <div className="flex items-center gap-3">
                <span className="bg-brand text-white text-[10px] font-semibold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full">
                  {scene.nav}
                </span>
                <span className="text-white/30 text-[11px] tracking-wider">
                  {scene.era}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Title card (visible when dialogIdx === -1) */}
          <AnimatePresence>
            {dialogIdx === -1 && (
              <motion.div
                className="absolute left-6 md:left-10 top-1/2 -translate-y-1/2 max-w-sm md:max-w-md z-10"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              >
                <div className="backdrop-blur-xl bg-white/[0.06] border border-white/[0.08] rounded-2xl p-7 md:p-8 shadow-2xl">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-brand-400/60 text-[10px] tracking-[0.2em] uppercase">
                      Act {scene.act}
                    </span>
                    <span className="text-white/20">·</span>
                    <span className="text-white/30 text-[10px]">
                      Scene {sceneIdx + 1} of {scenes.length}
                    </span>
                  </div>
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-semibold text-white leading-tight">
                    {scene.title}
                  </h2>
                  <p className="text-white/60 mt-4 text-sm leading-relaxed">
                    {scene.body[0]}
                  </p>
                  {scene.body[1] && (
                    <p className="text-white/45 mt-2 text-sm leading-relaxed italic">
                      {scene.body[1]}
                    </p>
                  )}
                  {scene.facts && scene.facts.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {scene.facts.map((f) => (
                        <span
                          key={f}
                          className="text-[10px] tracking-wider uppercase text-brand-400/70 bg-brand-400/10 px-2 py-0.5 rounded"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 text-white/30 text-[10px] tracking-[0.2em] uppercase flex items-center gap-2 ml-1">
                  <span>Click → or scroll to continue</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Dialog bubble */}
          <AnimatePresence mode="wait">
            {dialogIdx >= 0 && dialogIdx < totalDialogs && (
              <DialogBubble
                key={`${sceneIdx}-${dialogIdx}`}
                dialog={scene.dialogs[dialogIdx]}
              />
            )}
          </AnimatePresence>

          {/* Quote highlight (shown with last dialog if scene has a quote) */}
          <AnimatePresence>
            {dialogIdx >= 0 && scene.quote && isAtEnd && (
              <motion.div
                className="absolute top-24 right-6 md:right-20 max-w-xs z-10"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                <div className="text-right">
                  <p className="text-white/40 text-sm italic leading-relaxed">
                    &ldquo;{scene.quote.text}&rdquo;
                  </p>
                  <p className="text-brand-400/50 text-[10px] mt-1.5 tracking-wider uppercase">
                    — {scene.quote.by}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scroll hint after last dialog */}
          <AnimatePresence>
            {isAtEnd && dialogIdx >= 0 && <ScrollHint />}
          </AnimatePresence>

          {/* Bottom navigation bar */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-5 z-20">
            <ArrowBtn
              direction="left"
              onClick={goBack}
              disabled={isAtStart}
            />

            {/* Dialog progress dots */}
            <div className="flex items-center gap-1.5">
              {/* Title dot */}
              <div
                className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                  dialogIdx === -1 ? "bg-brand-400" : "bg-white/20"
                }`}
              />
              <div className="w-px h-2 bg-white/10 mx-0.5" />
              {scene.dialogs.map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
                    i <= dialogIdx ? "bg-brand-400" : "bg-white/15"
                  }`}
                />
              ))}
            </div>

            <ArrowBtn
              direction="right"
              onClick={advance}
              disabled={phase === "closing"}
            />
          </div>

          {/* Dot nav */}
          <DotNav current={sceneIdx} onGo={goToScene} />

          {/* Scene counter */}
          <div className="absolute bottom-6 right-6 md:right-16 text-white/20 text-[10px] tracking-wider z-10">
            {sceneIdx + 1} / {scenes.length}
          </div>
        </>
      )}

      {/* ─── CLOSING ─── */}
      <AnimatePresence>
        {phase === "closing" && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 px-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.h2
              className="text-3xl md:text-5xl lg:text-6xl font-semibold text-white leading-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            >
              More than gifts.
              <br />
              <span className="text-brand-400 italic">
                It is the joy of giving.
              </span>
            </motion.h2>
            <motion.p
              className="text-brand-400/50 mt-4 text-xs tracking-[0.3em] uppercase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              {closing.tagline}
            </motion.p>
            <motion.div
              className="flex flex-col sm:flex-row gap-3 mt-8"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1 }}
            >
              {closing.ctas.map((cta) => (
                <Link
                  key={cta.to}
                  to={cta.to}
                  className={
                    cta.to === "/products"
                      ? "px-7 py-2.5 bg-brand text-white text-sm font-medium rounded-full hover:bg-brand-700 transition-colors"
                      : "px-7 py-2.5 border border-white/20 text-white text-sm rounded-full hover:bg-white/5 transition-colors"
                  }
                >
                  {cta.label}
                </Link>
              ))}
            </motion.div>

            <motion.button
              className="mt-10 text-white/25 text-xs tracking-wider hover:text-white/40 transition-colors"
              onClick={() => {
                setPhase("scene");
                setSceneIdx(0);
                setDialogIdx(-1);
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.4 }}
            >
              ↑ Read again from the beginning
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
