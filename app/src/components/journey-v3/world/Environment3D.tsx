import { useMemo } from "react";
import * as THREE from "three";
import { SCENE_COUNT, SCENE_SPACING, ZIGZAG_AMPLITUDE } from "./CameraPath";

export function Ground() {
  const totalDepth = SCENE_COUNT * SCENE_SPACING + 20;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, -totalDepth / 2]} receiveShadow>
      <planeGeometry args={[60, totalDepth]} />
      <meshStandardMaterial color="#c4b896" roughness={1} />
    </mesh>
  );
}

const MOOD_SKY: Record<string, string> = {
  warm: "#87CEEB",
  night: "#0a0a2e",
  dramatic: "#6a6a8a",
  golden: "#FFD700",
  green: "#87CEEB",
  dark: "#0a0a1a",
  dawn: "#FF8C00",
};

export function Sky({ mood }: { mood: string }) {
  const color = useMemo(() => {
    return MOOD_SKY[mood] ?? "#87CEEB";
  }, [mood]);

  return <color attach="background" args={[color]} />;
}

export function WorldLighting() {
  return (
    <>
      <ambientLight intensity={0.5} color="#fff5e0" />
      <directionalLight
        position={[10, 20, 5]}
        intensity={0.8}
        color="#ffe8cc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={100}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />
      <hemisphereLight args={["#87CEEB", "#b5a27a", 0.3]} />
    </>
  );
}

export function PathRoad() {
  const roadPoints = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < SCENE_COUNT; i++) {
      const z = -i * SCENE_SPACING;
      const x = (i % 2 === 0 ? -1 : 1) * ZIGZAG_AMPLITUDE;
      pts.push(new THREE.Vector3(x, 0.01, z));
    }
    return pts;
  }, []);

  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(roadPoints, false, "centripetal", 0.5),
    [roadPoints]
  );

  const tubeGeo = useMemo(
    () => new THREE.TubeGeometry(curve, 200, 0.6, 8, false),
    [curve]
  );

  return (
    <mesh geometry={tubeGeo} receiveShadow>
      <meshStandardMaterial color="#a08560" roughness={0.95} />
    </mesh>
  );
}

export function DistantTrees() {
  const trees = useMemo(() => {
    const result: { x: number; z: number; h: number; r: number }[] = [];
    for (let i = 0; i < 80; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;
      result.push({
        x: side * (ZIGZAG_AMPLITUDE + 10 + Math.random() * 15),
        z: -Math.random() * SCENE_COUNT * SCENE_SPACING,
        h: 2 + Math.random() * 3,
        r: 0.6 + Math.random() * 0.8,
      });
    }
    return result;
  }, []);

  return (
    <group>
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh position={[0, t.h * 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.12, t.h * 0.5, 5]} />
            <meshStandardMaterial color="#5C4033" />
          </mesh>
          <mesh position={[0, t.h * 0.7, 0]}>
            <sphereGeometry args={[t.r, 6, 5]} />
            <meshStandardMaterial color={i % 3 === 0 ? "#2d6a2d" : "#3a7a3a"} roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
