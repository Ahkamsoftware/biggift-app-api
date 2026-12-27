import { useMemo } from "react";
import * as THREE from "three";
import { scenes, type Scene } from "../sceneData";
import { SCENE_SPACING, ZIGZAG_AMPLITUDE } from "./CameraPath";

interface SceneStageProps {
  scene: Scene;
  index: number;
  active: boolean;
}

function moodToColors(mood: Scene["environment"]["mood"]) {
  switch (mood) {
    case "warm":
      return { ground: "#b5a27a", ambient: "#fff5e0", sun: "#ffcc66" };
    case "night":
      return { ground: "#2a2a4a", ambient: "#1a1a3e", sun: "#6677aa" };
    case "dramatic":
      return { ground: "#5a5a6a", ambient: "#a0a0b0", sun: "#cc8844" };
    case "golden":
      return { ground: "#c9a96e", ambient: "#ffe8b0", sun: "#ffaa33" };
    case "green":
      return { ground: "#4a7c4a", ambient: "#e0ffe0", sun: "#88cc44" };
    case "dark":
      return { ground: "#1a1a2a", ambient: "#222233", sun: "#4455aa" };
    case "dawn":
      return { ground: "#b08060", ambient: "#ffd4a0", sun: "#ff7733" };
    default:
      return { ground: "#b5a27a", ambient: "#fff5e0", sun: "#ffcc66" };
  }
}

export function SceneStage({ scene, index, active }: SceneStageProps) {
  const z = -index * SCENE_SPACING;
  const x = (index % 2 === 0 ? -1 : 1) * ZIGZAG_AMPLITUDE;
  const colors = useMemo(() => moodToColors(scene.environment.mood), [scene.environment.mood]);

  return (
    <group position={[x, 0, z]}>
      {/* Ground plane for this scene */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color={colors.ground} roughness={0.9} />
      </mesh>

      {/* Scene-local point light */}
      {active && (
        <pointLight
          position={[0, 6, 2]}
          color={colors.sun}
          intensity={1.2}
          distance={20}
          castShadow
        />
      )}

      {/* Prop hint markers — simple geometric representations */}
      <SceneProps scene={scene} />
    </group>
  );
}

function SceneProps({ scene }: { scene: Scene }) {
  const propElements = useMemo(() => {
    return scene.props.map((prop, i) => {
      const angle = (i / scene.props.length) * Math.PI * 2;
      const radius = 3 + Math.random() * 3;
      const px = Math.cos(angle) * radius;
      const pz = Math.sin(angle) * radius;

      switch (prop) {
        case "garage-building":
        case "multi-marketing-sign":
        case "office-building":
        case "bangalore-skyline":
          return (
            <group key={prop} position={[px, 0, pz - 2]}>
              <mesh position={[0, 1.5, 0]} castShadow>
                <boxGeometry args={[2.5, 3, 2]} />
                <meshStandardMaterial color="#d4a574" roughness={0.8} />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <boxGeometry args={[2.8, 0.4, 2.3]} />
                <meshStandardMaterial color="#8B4513" roughness={0.7} />
              </mesh>
            </group>
          );

        case "wooden-table":
        case "desk":
          return (
            <group key={prop} position={[px * 0.4, 0, pz * 0.3]}>
              <mesh position={[0, 0.7, 0]} castShadow>
                <boxGeometry args={[1.2, 0.08, 0.6]} />
                <meshStandardMaterial color="#8B6914" roughness={0.6} />
              </mesh>
              {[-0.5, 0.5].map((lx) =>
                [-0.2, 0.2].map((lz) => (
                  <mesh key={`${lx}-${lz}`} position={[lx, 0.35, lz]}>
                    <boxGeometry args={[0.06, 0.7, 0.06]} />
                    <meshStandardMaterial color="#6B4914" />
                  </mesh>
                ))
              )}
            </group>
          );

        case "wooden-chair":
          return (
            <group key={prop} position={[px * 0.3 + 1, 0, pz * 0.3]}>
              <mesh position={[0, 0.4, 0]} castShadow>
                <boxGeometry args={[0.5, 0.06, 0.5]} />
                <meshStandardMaterial color="#8B6914" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.7, -0.22]}>
                <boxGeometry args={[0.5, 0.6, 0.06]} />
                <meshStandardMaterial color="#8B6914" />
              </mesh>
            </group>
          );

        case "scooter":
          return (
            <group key={prop} position={[px * 0.4, 0, pz * 0.3]}>
              <mesh position={[0, 0.5, 0]} castShadow>
                <boxGeometry args={[0.6, 0.4, 1.4]} />
                <meshStandardMaterial color="#2d5a2d" roughness={0.5} />
              </mesh>
              {[-0.5, 0.5].map((wz) => (
                <mesh key={wz} position={[0, 0.25, wz]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.25, 0.25, 0.08, 16]} />
                  <meshStandardMaterial color="#333" />
                </mesh>
              ))}
            </group>
          );

        case "mandap":
        case "temple":
          return (
            <group key={prop} position={[px, 0, pz - 3]}>
              {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([cx, cz], ci) => (
                <mesh key={ci} position={[cx, 1.5, cz]} castShadow>
                  <cylinderGeometry args={[0.08, 0.08, 3, 8]} />
                  <meshStandardMaterial color="#c9a96e" />
                </mesh>
              ))}
              <mesh position={[0, 3.2, 0]}>
                <coneGeometry args={[1.8, 1.2, 4]} />
                <meshStandardMaterial color="#cc3333" roughness={0.7} />
              </mesh>
            </group>
          );

        case "howrah-bridge":
          return (
            <group key={prop} position={[px, 0, pz - 4]}>
              <mesh position={[-2, 2, 0]} castShadow>
                <boxGeometry args={[0.3, 4, 0.3]} />
                <meshStandardMaterial color="#808080" />
              </mesh>
              <mesh position={[2, 2, 0]} castShadow>
                <boxGeometry args={[0.3, 4, 0.3]} />
                <meshStandardMaterial color="#808080" />
              </mesh>
              <mesh position={[0, 3.8, 0]}>
                <boxGeometry args={[4.5, 0.2, 0.5]} />
                <meshStandardMaterial color="#808080" />
              </mesh>
            </group>
          );

        case "sunrise":
          return (
            <mesh key={prop} position={[0, 4, pz - 6]}>
              <sphereGeometry args={[1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshBasicMaterial color="#FF8C00" />
            </mesh>
          );

        case "india-map":
        case "world-map":
          return (
            <mesh key={prop} position={[px, 2.5, pz - 4]} rotation={[0, 0, 0]}>
              <planeGeometry args={[4, 3]} />
              <meshStandardMaterial color="#e8dcc8" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
          );

        case "tree-with-broken-branches":
        case "new-sprouts":
          return (
            <group key={prop} position={[px, 0, pz]}>
              <mesh position={[0, 1.2, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.15, 2.4, 6]} />
                <meshStandardMaterial color="#5C4033" />
              </mesh>
              <mesh position={[0, 2.8, 0]}>
                <sphereGeometry args={[0.8, 8, 6]} />
                <meshStandardMaterial color="#2d5a2d" roughness={0.9} />
              </mesh>
            </group>
          );

        default:
          return null;
      }
    });
  }, [scene.props]);

  return <>{propElements}</>;
}

export function AllSceneStages({ activeIndex }: { activeIndex: number }) {
  return (
    <>
      {scenes.map((scene, i) => (
        <SceneStage
          key={scene.id}
          scene={scene}
          index={i}
          active={Math.abs(i - activeIndex) <= 1}
        />
      ))}
    </>
  );
}
