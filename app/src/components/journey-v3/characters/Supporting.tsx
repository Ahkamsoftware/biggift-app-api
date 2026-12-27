import { CharacterPuppet } from "./CharacterPuppet";
import { POSE_MAP } from "./types";
import type { Pose } from "./types";

interface SupportingProps {
  x?: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  pose?: Pose;
  animate?: boolean;
  expression?: string;
  style?: React.CSSProperties;
  outfit?: string;
  className?: string;
  variant?: number;
}

/* ───── Bank Manager ───── */

function ManagerHead() {
  return (
    <g>
      <ellipse cx={0} cy={4} rx={14} ry={17} fill="#C49A6C" />
      <g transform="translate(-5,1)">
        <ellipse cx={0} cy={0} rx={2.5} ry={3} fill="white" />
        <circle cx={0} cy={0.3} r={1.5} fill="#2C1810" />
        <path d="M-3,-1 Q0,-2.5 3,-1" stroke="#333" strokeWidth={0.8} fill="none" />
      </g>
      <g transform="translate(5,1)">
        <ellipse cx={0} cy={0} rx={2.5} ry={3} fill="white" />
        <circle cx={0} cy={0.3} r={1.5} fill="#2C1810" />
        <path d="M-3,-1 Q0,-2.5 3,-1" stroke="#333" strokeWidth={0.8} fill="none" />
      </g>
      {/* Glasses */}
      <rect x={-8} y={-2} width={6} height={5} rx={1} fill="none" stroke="#666" strokeWidth={0.8} />
      <rect x={2} y={-2} width={6} height={5} rx={1} fill="none" stroke="#666" strokeWidth={0.8} />
      <line x1={-2} y1={0} x2={2} y2={0} stroke="#666" strokeWidth={0.8} />
      <path d="M0,4 L0.5,6" stroke="#B08050" strokeWidth={0.8} fill="none" />
      <path d="M-2,8 Q0,10 2,8" stroke="#8B6B4F" strokeWidth={0.8} fill="none" />
      {/* Mustache */}
      <path d="M-4,7 Q-2,6 0,7 Q2,6 4,7" stroke="#333" strokeWidth={1} fill="none" />
    </g>
  );
}

function ManagerHair() {
  return (
    <path
      d="M-13,-5 Q-14,-16 -8,-22 Q-2,-26 0,-25 Q2,-26 8,-22 Q14,-16 13,-5 L14,0 L-14,0 Z"
      fill="#333"
    />
  );
}

export function BankManager({ x = 0, y = 0, scale = 1, flip = false, pose = "stand", animate }: SupportingProps) {
  return (
    <g transform={`translate(${x},${y})`}>
      <CharacterPuppet
        limbs={POSE_MAP[pose]}
        pose={pose}
        animate={animate}
        flip={flip}
        skin="#C49A6C"
        hairColor="#333"
        outfitColors={{ primary: "#F5F0E8", secondary: "#3D3D3D" }}
        head={<ManagerHead />}
        hair={<ManagerHair />}
        torsoDetail={
          <g>
            <path d="M-4,0 L0,8 L4,0" fill="#F5F0E8" />
            <path d="M-1,8 L0,30 L1,8" fill="#8B0000" />
            {/* ID Badge */}
            <rect x={8} y={15} width={8} height={10} rx={1} fill="white" stroke="#ccc" strokeWidth={0.5} />
            <rect x={9} y={17} width={6} height={3} rx={0.5} fill="#ddd" />
          </g>
        }
        height={200 * scale}
      />
    </g>
  );
}

/* ───── Raj's Father ───── */

function FatherHead() {
  return (
    <g>
      <ellipse cx={0} cy={4} rx={15} ry={18} fill="#C49A6C" />
      <g transform="translate(-5,1)">
        <ellipse cx={0} cy={0} rx={2.5} ry={3} fill="white" />
        <circle cx={0} cy={0.3} r={1.5} fill="#2C1810" />
        <path d="M-3.5,-1.5 L3.5,-1.5" stroke="#888" strokeWidth={0.8} fill="none" />
      </g>
      <g transform="translate(5,1)">
        <ellipse cx={0} cy={0} rx={2.5} ry={3} fill="white" />
        <circle cx={0} cy={0.3} r={1.5} fill="#2C1810" />
        <path d="M-3.5,-1.5 L3.5,-1.5" stroke="#888" strokeWidth={0.8} fill="none" />
      </g>
      <path d="M0,3 L0.5,6.5" stroke="#B08050" strokeWidth={1} fill="none" />
      {/* Warm smile */}
      <path d="M-3,8 Q0,12 3,8" stroke="#8B6B4F" strokeWidth={1} fill="none" />
      {/* Mustache — dignified */}
      <path d="M-5,6.5 Q-3,5.5 0,6.5 Q3,5.5 5,6.5" stroke="#888" strokeWidth={1.5} fill="none" />
      {/* Wrinkle lines */}
      <path d="M-10,0 Q-9,-1 -8,0" stroke="#B08050" strokeWidth={0.4} fill="none" opacity={0.4} />
      <path d="M8,0 Q9,-1 10,0" stroke="#B08050" strokeWidth={0.4} fill="none" opacity={0.4} />
    </g>
  );
}

function FatherHair() {
  return (
    <g>
      {/* Balding with grey remaining hair */}
      <ellipse cx={0} cy={-8} rx={14} ry={10} fill="#C49A6C" />
      <path
        d="M-14,-2 Q-15,-10 -12,-16 Q-10,-18 -8,-16 L-14,-2"
        fill="#999"
      />
      <path
        d="M14,-2 Q15,-10 12,-16 Q10,-18 8,-16 L14,-2"
        fill="#999"
      />
    </g>
  );
}

export function Father({ x = 0, y = 0, scale = 1, flip = false, pose = "stand" }: SupportingProps) {
  return (
    <g transform={`translate(${x},${y})`}>
      <CharacterPuppet
        limbs={POSE_MAP[pose]}
        pose={pose}
        flip={flip}
        skin="#C49A6C"
        hairColor="#999"
        outfitColors={{ primary: "#7EB0D4", secondary: "#5A5A5A" }}
        head={<FatherHead />}
        hair={<FatherHair />}
        height={210 * scale}
      />
    </g>
  );
}

/* ───── Generic Team Member ───── */

export function TeamMember({ x = 0, y = 0, scale = 0.6, flip = false, pose = "stand", variant = 0 }: SupportingProps & { variant?: number }) {
  const skinTones = ["#D4A574", "#C49A6C", "#B8865E", "#D4B896"];
  const skin = skinTones[variant % skinTones.length];

  return (
    <g transform={`translate(${x},${y})`}>
      <CharacterPuppet
        limbs={POSE_MAP[pose]}
        pose={pose}
        flip={flip}
        skin={skin}
        hairColor="#1a1a1a"
        outfitColors={{ primary: "#7ECEC1", secondary: "#3D4F7C" }}
        head={
          <g>
            <ellipse cx={0} cy={4} rx={14} ry={17} fill={skin} />
            <circle cx={-4} cy={1} r={2} fill="#2C1810" />
            <circle cx={4} cy={1} r={2} fill="#2C1810" />
            <path d="M-2,7 Q0,9 2,7" stroke="#8B6B4F" strokeWidth={0.8} fill="none" />
          </g>
        }
        hair={
          <path
            d={variant % 2 === 0
              ? "M-12,-5 Q-14,-18 -8,-23 Q0,-27 8,-23 Q14,-18 12,-5 L13,0 L-13,0 Z"
              : "M-14,-3 Q-16,-16 -10,-22 Q0,-26 10,-22 Q16,-16 14,-3 L15,5 Q14,10 12,8 L-12,8 Q-14,10 -15,5 Z"
            }
            fill="#1a1a1a"
          />
        }
        height={180 * scale}
      />
    </g>
  );
}
