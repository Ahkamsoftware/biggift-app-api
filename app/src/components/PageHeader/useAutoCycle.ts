import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/** Steps a highlight through `length` items; holds while the reader is on them. */
export function useAutoCycle(length: number, ms: number, start = 0, stopped = false) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(start);
  const [paused, setPaused] = useState(false);
  const running = !stopped && !paused && !reduce && length > 1;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setActive((a) => (a + 1) % length), ms);
    return () => clearTimeout(timer);
  }, [running, active, length, ms]);

  return {
    active,
    setActive,
    running,
    holdProps: {
      onPointerEnter: () => setPaused(true),
      onPointerLeave: () => setPaused(false),
      onFocus: () => setPaused(true),
      onBlur: () => setPaused(false),
    },
  };
}
