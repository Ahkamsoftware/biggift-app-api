import { useEffect, useRef, useState } from "react";
import type { LimbAngles, Pose, WALK_FRAMES } from "./types";
import { POSE_MAP } from "./types";
import { WALK_FRAMES as walkFrames } from "./types";

interface PuppetProps {
  limbs: LimbAngles;
  pose: Pose;
  animate?: boolean;
  flip?: boolean;
  skin?: string;
  hairColor?: string;
  outfitColors: { primary: string; secondary: string; accent?: string };
  head: React.ReactNode;
  hair: React.ReactNode;
  torsoDetail?: React.ReactNode;
  accessories?: React.ReactNode;
  height?: number;
}

const T = "0.35s cubic-bezier(.4,0,.2,1)";

export function CharacterPuppet({
  limbs: staticLimbs,
  pose,
  animate = false,
  flip = false,
  skin = "#D4A574",
  hairColor = "#1a1a2e",
  outfitColors,
  head,
  hair,
  torsoDetail,
  accessories,
  height = 200,
}: PuppetProps) {
  const [frame, setFrame] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (pose !== "walk" || !animate) return;
    let last = 0;
    const fps = 6;
    const tick = (t: number) => {
      if (t - last > 1000 / fps) {
        setFrame((f) => (f + 1) % walkFrames.length);
        last = t;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [pose, animate]);

  const limbs = pose === "walk" && animate ? walkFrames[frame] : staticLimbs;

  const sc = height / 200;
  const tx = flip ? `scale(-${sc},${sc})` : `scale(${sc})`;

  return (
    <g transform={tx} style={{ transition: `transform ${T}` }}>
      {/* LEFT LEG (behind) */}
      <g
        transform={`translate(42,120)`}
        style={{ transition: `transform ${T}`, transformOrigin: "0 0" }}
      >
        <g style={{ transform: `rotate(${limbs.leftUpperLeg}deg)`, transition: `transform ${T}`, transformOrigin: "0 0" }}>
          <rect x={-5} y={0} width={10} height={35} rx={4} fill={outfitColors.secondary} />
          <g style={{ transform: `rotate(${limbs.leftLowerLeg}deg)`, transition: `transform ${T}`, transformOrigin: "0 35px" }}>
            <rect x={-5} y={35} width={10} height={32} rx={4} fill={outfitColors.secondary} />
            <ellipse cx={0} cy={70} rx={7} ry={4} fill="#4a3728" />
          </g>
        </g>
      </g>

      {/* RIGHT LEG (front) */}
      <g
        transform={`translate(58,120)`}
        style={{ transition: `transform ${T}`, transformOrigin: "0 0" }}
      >
        <g style={{ transform: `rotate(${limbs.rightUpperLeg}deg)`, transition: `transform ${T}`, transformOrigin: "0 0" }}>
          <rect x={-5} y={0} width={10} height={35} rx={4} fill={outfitColors.secondary} />
          <g style={{ transform: `rotate(${limbs.rightLowerLeg}deg)`, transition: `transform ${T}`, transformOrigin: "0 35px" }}>
            <rect x={-5} y={35} width={10} height={32} rx={4} fill={outfitColors.secondary} />
            <ellipse cx={0} cy={70} rx={7} ry={4} fill="#4a3728" />
          </g>
        </g>
      </g>

      {/* TORSO */}
      <g
        transform="translate(50,55)"
        style={{ transform: `rotate(${limbs.torsoLean}deg)`, transition: `transform ${T}`, transformOrigin: "0 0" }}
      >
        <path
          d="M-18,0 Q-20,30 -15,65 L15,65 Q20,30 18,0 Z"
          fill={outfitColors.primary}
          stroke={outfitColors.primary}
          strokeWidth={0.5}
        />
        {torsoDetail}

        {/* LEFT ARM (behind) */}
        <g transform="translate(-16,5)">
          <g style={{ transform: `rotate(${limbs.leftUpperArm}deg)`, transition: `transform ${T}`, transformOrigin: "0 0" }}>
            <rect x={-4} y={0} width={8} height={28} rx={4} fill={outfitColors.primary} />
            <g style={{ transform: `rotate(${limbs.leftLowerArm}deg)`, transition: `transform ${T}`, transformOrigin: "0 28px" }}>
              <rect x={-3.5} y={28} width={7} height={25} rx={3.5} fill={skin} />
              <circle cx={0} cy={55} r={4} fill={skin} />
            </g>
          </g>
        </g>

        {/* RIGHT ARM (front) */}
        <g transform="translate(16,5)">
          <g style={{ transform: `rotate(${limbs.rightUpperArm}deg)`, transition: `transform ${T}`, transformOrigin: "0 0" }}>
            <rect x={-4} y={0} width={8} height={28} rx={4} fill={outfitColors.primary} />
            <g style={{ transform: `rotate(${limbs.rightLowerArm}deg)`, transition: `transform ${T}`, transformOrigin: "0 28px" }}>
              <rect x={-3.5} y={28} width={7} height={25} rx={3.5} fill={skin} />
              <circle cx={0} cy={55} r={4} fill={skin} />
            </g>
          </g>
        </g>

        {/* NECK */}
        <rect x={-4} y={-10} width={8} height={12} rx={3} fill={skin} />

        {/* HEAD */}
        <g
          transform="translate(0,-35)"
          style={{ transform: `rotate(${limbs.headTilt}deg)`, transition: `transform ${T}`, transformOrigin: "0 25px" }}
        >
          {head}
          {hair}
        </g>
      </g>

      {accessories}
    </g>
  );
}
