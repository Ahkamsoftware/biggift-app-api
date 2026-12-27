import { CharacterPuppet } from "./CharacterPuppet";
import type { CharacterProps } from "./types";
import { POSE_MAP } from "./types";

const SKIN = "#C49A6C";
const HAIR = "#1a1a1a";

const OUTFITS: Record<string, { primary: string; secondary: string; accent?: string }> = {
  wedding:      { primary: "#6B2D5B", secondary: "#4A1E42", accent: "#D4AF37" },
  casual:       { primary: "#4A6FA5", secondary: "#3D4F7C", accent: "#E8E8E8" },
  professional: { primary: "#2C2C2C", secondary: "#3D3D3D", accent: "#FFFFFF" },
  festive:      { primary: "#B8860B", secondary: "#DAA520", accent: "#FFF8DC" },
  kurta:        { primary: "#DAA520", secondary: "#B8860B", accent: "#FFF8DC" },
};

function DineshHead({ expression = "neutral" }: { expression?: string }) {
  const mouthD =
    expression === "happy"
      ? "M-3,8 Q0,11 3,8"
      : expression === "surprised"
      ? "M-2,9 Q0,12 2,9"
      : "M-3,9 L3,9";

  return (
    <g>
      {/* Face — slightly more angular/longer than Raj */}
      <ellipse cx={0} cy={4} rx={15} ry={19} fill={SKIN} />
      {/* Jawline definition */}
      <path d="M-12,10 Q-10,20 0,22 Q10,20 12,10" stroke="#B08050" strokeWidth={0.5} fill="none" opacity={0.3} />
      {/* Eyes — calm, supportive */}
      <g transform="translate(-5.5,1)">
        <ellipse cx={0} cy={0} rx={3} ry={3.5} fill="white" />
        <ellipse cx={0.3} cy={0.3} rx={2} ry={2.2} fill="#2C1810" />
        <circle cx={0.8} cy={-0.3} r={0.7} fill="white" />
        <path d="M-3,-1.5 Q0,-3 3,-1.5" stroke="#1a1a1a" strokeWidth={1} fill="none" />
      </g>
      <g transform="translate(5.5,1)">
        <ellipse cx={0} cy={0} rx={3} ry={3.5} fill="white" />
        <ellipse cx={-0.3} cy={0.3} rx={2} ry={2.2} fill="#2C1810" />
        <circle cx={-0.8} cy={-0.3} r={0.7} fill="white" />
        <path d="M-3,-1.5 Q0,-3 3,-1.5" stroke="#1a1a1a" strokeWidth={1} fill="none" />
      </g>
      {/* Nose — straight, defined */}
      <path d="M0,2 L1,6 Q0,7.5 -1,6" stroke="#B08050" strokeWidth={1} fill="none" />
      {/* Mouth */}
      <path d={mouthD} stroke="#8B6B4F" strokeWidth={1} fill={expression === "happy" ? "#C49A6C" : "none"} strokeLinecap="round" />
      {/* Eyebrows — straight, strong */}
      <path d="M-8.5,-3 L-2.5,-4" stroke="#1a1a1a" strokeWidth={1.2} fill="none" />
      <path d="M2.5,-4 L8.5,-3" stroke="#1a1a1a" strokeWidth={1.2} fill="none" />
      {/* Ears */}
      <ellipse cx={-14.5} cy={4} rx={3} ry={5} fill={SKIN} />
      <ellipse cx={14.5} cy={4} rx={3} ry={5} fill={SKIN} />
    </g>
  );
}

function DineshHair() {
  return (
    <g>
      {/* Short, neat hair */}
      <path
        d="M-14,-6 Q-16,-18 -10,-24 Q-4,-28 0,-27 Q4,-28 10,-24 Q16,-18 14,-6
           L15,-2 Q16,0 14,2 L-14,2 Q-16,0 -15,-2 Z"
        fill={HAIR}
      />
      {/* Salt-and-pepper at temples */}
      <path d="M-14,-4 Q-13,-8 -12,-12" stroke="#666" strokeWidth={1.5} fill="none" opacity={0.5} />
      <path d="M14,-4 Q13,-8 12,-12" stroke="#666" strokeWidth={1.5} fill="none" opacity={0.5} />
      {/* Hair texture */}
      <path d="M-5,-24 Q-3,-22 -4,-19" stroke="#2a2a2a" strokeWidth={0.7} fill="none" />
      <path d="M3,-24 Q5,-22 4,-19" stroke="#2a2a2a" strokeWidth={0.7} fill="none" />
    </g>
  );
}

export function Dinesh({
  x = 0,
  y = 0,
  scale = 1,
  flip = false,
  outfit = "professional",
  pose = "stand",
  animate = false,
  expression = "neutral",
  className,
  style,
}: CharacterProps) {
  const colors = OUTFITS[outfit] || OUTFITS.professional;
  const limbs = POSE_MAP[pose];

  const torsoDetail = outfit === "wedding" ? (
    <g>
      {/* Sherwani details — ornate front panel */}
      <path d="M-3,0 L-3,55 L3,55 L3,0" fill={colors.accent} opacity={0.3} />
      <line x1={0} y1={10} x2={0} y2={55} stroke={colors.accent} strokeWidth={0.5} opacity={0.5} />
      {/* Gold buttons */}
      <circle cx={0} cy={15} r={1.5} fill="#D4AF37" />
      <circle cx={0} cy={25} r={1.5} fill="#D4AF37" />
      <circle cx={0} cy={35} r={1.5} fill="#D4AF37" />
    </g>
  ) : outfit === "professional" ? (
    <g>
      {/* Suit lapels */}
      <path d="M-4,0 L-14,25 L-8,26 L0,10 Z" fill="#1a1a1a" />
      <path d="M4,0 L14,25 L8,26 L0,10 Z" fill="#1a1a1a" />
      {/* Tie */}
      <path d="M-2,0 L0,30 L2,0" fill="#8B0000" />
      {/* White shirt peek */}
      <path d="M-4,0 L0,10 L4,0" fill="white" />
    </g>
  ) : outfit === "casual" ? (
    <g>
      {/* Polo collar */}
      <path d="M-6,0 Q-4,-3 0,-2 Q4,-3 6,0" stroke="#3A5A8A" strokeWidth={1.5} fill="none" />
      {/* Polo buttons */}
      <circle cx={0} cy={5} r={1} fill="#3A5A8A" />
      <circle cx={0} cy={10} r={1} fill="#3A5A8A" />
    </g>
  ) : null;

  return (
    <g transform={`translate(${x},${y})`} className={className} style={style}>
      <CharacterPuppet
        limbs={limbs}
        pose={pose}
        animate={animate}
        flip={flip}
        skin={SKIN}
        hairColor={HAIR}
        outfitColors={colors}
        head={<DineshHead expression={expression} />}
        hair={<DineshHair />}
        torsoDetail={torsoDetail}
        height={220 * scale}
      />
    </g>
  );
}
