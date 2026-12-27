import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { useScroll } from "@react-three/drei";
import * as THREE from "three";
import { scenes } from "../sceneData";

const SCENE_COUNT = scenes.length;
const SCENE_SPACING = 12;
const ZIGZAG_AMPLITUDE = 8;

function buildPathPoints(): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < SCENE_COUNT; i++) {
    const z = -i * SCENE_SPACING;
    const x = (i % 2 === 0 ? -1 : 1) * ZIGZAG_AMPLITUDE;
    pts.push(new THREE.Vector3(x, 2, z));
  }
  return pts;
}

export function useCameraPath() {
  const curve = useMemo(() => {
    const pts = buildPathPoints();
    return new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
  }, []);

  return { curve, sceneCount: SCENE_COUNT, sceneSpacing: SCENE_SPACING };
}

interface CameraRigProps {
  onProgress?: (progress: number, sceneIndex: number) => void;
}

export function CameraRig({ onProgress }: CameraRigProps) {
  const scroll = useScroll();
  const { curve } = useCameraPath();
  const lookTarget = useRef(new THREE.Vector3());

  useFrame(({ camera }) => {
    const t = scroll.offset;
    const pos = curve.getPointAt(Math.min(t, 0.9999));
    const lookAhead = curve.getPointAt(Math.min(t + 0.02, 0.9999));

    camera.position.lerp(pos, 0.1);
    lookTarget.current.lerp(lookAhead, 0.1);
    camera.lookAt(lookTarget.current);

    const sceneIndex = Math.min(
      Math.floor(t * SCENE_COUNT),
      SCENE_COUNT - 1
    );
    onProgress?.(t, sceneIndex);
  });

  return null;
}

export function PathVisual() {
  const { curve } = useCameraPath();
  const points = useMemo(() => curve.getPoints(200), [curve]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    return g;
  }, [points]);

  return (
    <line>
      <bufferGeometry attach="geometry" {...geometry} />
      <lineBasicMaterial
        attach="material"
        color="#c9a96e"
        linewidth={2}
        transparent
        opacity={0.4}
      />
    </line>
  );
}

export { SCENE_COUNT, SCENE_SPACING, ZIGZAG_AMPLITUDE, buildPathPoints };
