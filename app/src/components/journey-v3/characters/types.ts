export type Pose = "stand" | "walk" | "sit" | "gesture" | "carry" | "ride";

export type Outfit =
  | "wedding"
  | "casual"
  | "professional"
  | "festive"
  | "kurta";

export interface LimbAngles {
  headTilt: number;
  torsoLean: number;
  leftUpperArm: number;
  leftLowerArm: number;
  rightUpperArm: number;
  rightLowerArm: number;
  leftUpperLeg: number;
  leftLowerLeg: number;
  rightUpperLeg: number;
  rightLowerLeg: number;
}

export interface CharacterProps {
  x?: number;
  y?: number;
  scale?: number;
  flip?: boolean;
  outfit?: Outfit;
  pose?: Pose;
  animate?: boolean;
  expression?: "happy" | "surprised" | "determined" | "worried" | "neutral";
  className?: string;
  style?: React.CSSProperties;
}

export const WALK_FRAMES: LimbAngles[] = [
  { headTilt: 0, torsoLean: -2, leftUpperArm: 30, leftLowerArm: -20, rightUpperArm: -30, rightLowerArm: -10, leftUpperLeg: -25, leftLowerLeg: 15, rightUpperLeg: 25, rightLowerLeg: -30 },
  { headTilt: 1, torsoLean: 0, leftUpperArm: 15, leftLowerArm: -10, rightUpperArm: -15, rightLowerArm: -5, leftUpperLeg: -10, leftLowerLeg: 5, rightUpperLeg: 10, rightLowerLeg: -10 },
  { headTilt: 0, torsoLean: -2, leftUpperArm: -30, leftLowerArm: -10, rightUpperArm: 30, rightLowerArm: -20, leftUpperLeg: 25, leftLowerLeg: -30, rightUpperLeg: -25, rightLowerLeg: 15 },
  { headTilt: -1, torsoLean: 0, leftUpperArm: -15, leftLowerArm: -5, rightUpperArm: 15, rightLowerArm: -10, leftUpperLeg: 10, leftLowerLeg: -10, rightUpperLeg: -10, rightLowerLeg: 5 },
];

export const STAND_POSE: LimbAngles = {
  headTilt: 0, torsoLean: 0,
  leftUpperArm: 8, leftLowerArm: -5,
  rightUpperArm: -8, rightLowerArm: -5,
  leftUpperLeg: 2, leftLowerLeg: 0,
  rightUpperLeg: -2, rightLowerLeg: 0,
};

export const SIT_POSE: LimbAngles = {
  headTilt: 0, torsoLean: 5,
  leftUpperArm: 10, leftLowerArm: -70,
  rightUpperArm: -10, rightLowerArm: -70,
  leftUpperLeg: 80, leftLowerLeg: -80,
  rightUpperLeg: 80, rightLowerLeg: -80,
};

export const GESTURE_POSE: LimbAngles = {
  headTilt: 5, torsoLean: -3,
  leftUpperArm: 8, leftLowerArm: -5,
  rightUpperArm: -120, rightLowerArm: -30,
  leftUpperLeg: 2, leftLowerLeg: 0,
  rightUpperLeg: -2, rightLowerLeg: 0,
};

export const CARRY_POSE: LimbAngles = {
  headTilt: -3, torsoLean: 10,
  leftUpperArm: 40, leftLowerArm: -60,
  rightUpperArm: -40, rightLowerArm: -60,
  leftUpperLeg: -15, leftLowerLeg: 10,
  rightUpperLeg: 15, rightLowerLeg: -15,
};

export const POSE_MAP: Record<Pose, LimbAngles> = {
  stand: STAND_POSE,
  walk: WALK_FRAMES[0],
  sit: SIT_POSE,
  gesture: GESTURE_POSE,
  carry: CARRY_POSE,
  ride: { ...SIT_POSE, leftUpperArm: 30, leftLowerArm: -40, rightUpperArm: -30, rightLowerArm: -40 },
};
