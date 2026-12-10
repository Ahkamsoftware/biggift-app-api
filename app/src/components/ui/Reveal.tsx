import React from "react";
import { cn } from "@/lib/utils";
import { useInView } from "@/hooks/useInView";

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Extra delay in ms, for staggering neighbours. */
  delay?: number;
}

/** Fades its content up the first time it scrolls into view (styles: .reveal in index.css). */
export function Reveal({ delay = 0, className, style, children, ...rest }: RevealProps) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cn("reveal", inView && "in-view", className)}
      style={{ ...style, ["--reveal-delay" as string]: `${delay}ms` }}
      {...rest}
    >
      {children}
    </div>
  );
}

export default Reveal;
