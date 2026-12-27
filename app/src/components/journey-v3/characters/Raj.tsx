import { CharacterPuppet } from "./CharacterPuppet";
import type { CharacterProps } from "./types";
import { POSE_MAP } from "./types";

const SKIN = "#D4A574";
const HAIR = "#1a1a2e";

const OUTFITS: Record<string, { primary: string; secondary: string; accent?: string }> = {
  wedding:      { primary: "#C94C4C", secondary: "#E8A87C", accent: "#D4AF37" },
  casual:       { primary: "#E8836B", secondary: "#5B5EA6", accent: "#9B2335" },
  professional: { primary: "#2C3E6B", secondary: "#3D4F7C", accent: "#E8836B" },
  festive:      { primary: "#D4357F", secondary: "#F5E6CC", accent: "#D4AF37" },
  kurta:        { primary: "#6B8E6B", secondary: "#4A6741", accent: "#D4AF37" },
};

function RajHead({ expression = "happy" }: { expression?: string }) {
  const mouthD =
    expression === "happy"
      ? "M-4,8 Q0,13 4,8"
      : expression === "surprised"
      ? "M-3,9 Q0,12 3,9"
      : expression === "worried"
      ? "M-3,10 Q0,8 3,10"
      : "M-4,9 L4,9";

  return (
    <g>
      {/* Face */}
      <ellipse cx={0} cy={5} rx={16} ry={18} fill={SKIN} />
      {/* Bindi */}
      <circle cx={0} cy={-4} r={1.8} fill="#C94C4C" />
      {/* Eyes - Ghibli style: large, warm */}
      <g transform="translate(-6,2)">
        <ellipse cx={0} cy={0} rx={3.5} ry={4} fill="white" />
        <ellipse cx={0.5} cy={0.5} rx={2.2} ry={2.5} fill="#2C1810" />
        <circle cx={1} cy={-0.5} r={0.8} fill="white" />
        <path d="M-3.5,-2 Q0,-4 3.5,-2" stroke="#1a1a2e" strokeWidth={1} fill="none" />
      </g>
      <g transform="translate(6,2)">
        <ellipse cx={0} cy={0} rx={3.5} ry={4} fill="white" />
        <ellipse cx={-0.5} cy={0.5} rx={2.2} ry={2.5} fill="#2C1810" />
        <circle cx={-1} cy={-0.5} r={0.8} fill="white" />
        <path d="M-3.5,-2 Q0,-4 3.5,-2" stroke="#1a1a2e" strokeWidth={1} fill="none" />
      </g>
      {/* Nose */}
      <path d="M0,3 Q2,6 0,7" stroke={SKIN} strokeWidth={1.2} fill="none" filter="url(#shadow-sm)" />
      {/* Mouth */}
      <path d={mouthD} stroke="#C94C4C" strokeWidth={1.2} fill={expression === "happy" ? "#E8836B" : "none"} strokeLinecap="round" />
      {/* Earrings */}
      <circle cx={-15} cy={6} r={2.5} fill="#D4AF37" />
      <circle cx={-15} cy={10} r={1.5} fill="#D4AF37" />
      <circle cx={15} cy={6} r={2.5} fill="#D4AF37" />
      <circle cx={15} cy={10} r={1.5} fill="#D4AF37" />
      {/* Eyebrows */}
      <path d="M-9,-3 Q-6,-5 -3,-3" stroke="#1a1a2e" strokeWidth={1} fill="none" />
      <path d="M3,-3 Q6,-5 9,-3" stroke="#1a1a2e" strokeWidth={1} fill="none" />
    </g>
  );
}

function RajHair() {
  return (
    <g>
      {/* Main hair volume - shoulder length, wavy */}
      <path
        d="M-17,-5 Q-20,-18 -12,-24 Q-5,-28 0,-27 Q5,-28 12,-24 Q20,-18 17,-5
           L18,2 Q19,15 16,22 Q14,25 12,20 Q10,15 11,5
           L-11,5 Q-10,15 -12,20 Q-14,25 -16,22 Q-19,15 -18,2 Z"
        fill={HAIR}
      />
      {/* Wave texture */}
      <path d="M-14,8 Q-12,5 -10,8 Q-8,11 -6,8" stroke="#2a2a4e" strokeWidth={0.8} fill="none" />
      <path d="M10,8 Q12,5 14,8 Q16,11 15,14" stroke="#2a2a4e" strokeWidth={0.8} fill="none" />
      {/* Bangs / forehead fringe */}
      <path
        d="M-12,-20 Q-8,-14 -4,-16 Q0,-18 4,-16 Q8,-14 12,-20"
        stroke="#2a2a4e"
        strokeWidth={0.6}
        fill="none"
      />
      {/* Hair shine highlights */}
      <path d="M-5,-22 Q-3,-20 -4,-17" stroke="#3a3a5e" strokeWidth={1.5} fill="none" opacity={0.4} />
      <path d="M5,-22 Q7,-20 6,-17" stroke="#3a3a5e" strokeWidth={1.5} fill="none" opacity={0.4} />
    </g>
  );
}

export function Raj({
  x = 0,
  y = 0,
  scale = 1,
  flip = false,
  outfit = "professional",
  pose = "stand",
  animate = false,
  expression = "happy",
  className,
  style,
}: CharacterProps) {
  const colors = OUTFITS[outfit] || OUTFITS.professional;
  const limbs = POSE_MAP[pose];

  const torsoDetail = outfit === "wedding" ? (
    <g>
      {/* Saree drape across torso */}
      <path d="M-15,5 Q0,15 15,5 Q18,25 15,50 L-15,50 Q-18,25 -15,5" fill={colors.accent} opacity={0.4} />
      <path d="M-10,10 Q0,8 10,10" stroke={colors.accent} strokeWidth={0.5} fill="none" />
      <path d="M-12,20 Q0,18 12,20" stroke={colors.accent} strokeWidth={0.5} fill="none" />
    </g>
  ) : outfit === "professional" ? (
    <g>
      {/* Blazer lapels */}
      <path d="M-5,0 L-12,20 L-8,22 L0,8 Z" fill={colors.primary} stroke="#1a2a4a" strokeWidth={0.3} />
      <path d="M5,0 L12,20 L8,22 L0,8 Z" fill={colors.primary} stroke="#1a2a4a" strokeWidth={0.3} />
      {/* Inner top color peek */}
      <path d="M-5,0 L0,8 L5,0" fill={colors.accent || "#E8836B"} />
      {/* Buttons */}
      <circle cx={0} cy={25} r={1.2} fill="#1a2a4a" />
      <circle cx={0} cy={35} r={1.2} fill="#1a2a4a" />
    </g>
  ) : null;

  return (
    <g transform={`translate(${x},${y})`} className={className} style={style}>
      <defs>
        <filter id="shadow-sm">
          <feDropShadow dx={0} dy={1} stdDeviation={0.5} floodOpacity={0.15} />
        </filter>
      </defs>
      <CharacterPuppet
        limbs={limbs}
        pose={pose}
        animate={animate}
        flip={flip}
        skin={SKIN}
        hairColor={HAIR}
        outfitColors={colors}
        head={<RajHead expression={expression} />}
        hair={<RajHair />}
        torsoDetail={torsoDetail}
        height={200 * scale}
      />
    </g>
  );
}
