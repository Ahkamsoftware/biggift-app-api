import { Suspense, useState, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { ScrollControls, Scroll } from "@react-three/drei";
import { CameraRig, PathVisual } from "./CameraPath";
import { AllSceneStages } from "./SceneStage";
import { Ground, Sky, WorldLighting, PathRoad, DistantTrees } from "./Environment3D";
import { scenes } from "../sceneData";
import { SceneOverlay } from "../scenes/SceneOverlay";
import { JourneyIntro } from "../ui/JourneyIntro";
import { JourneyClosing } from "../ui/JourneyClosing";
import { ProgressNav } from "../ui/ProgressNav";

export function WorldCanvas() {
  const [activeScene, setActiveScene] = useState(0);
  const [progress, setProgress] = useState(0);

  const handleProgress = useCallback((p: number, idx: number) => {
    setProgress(p);
    setActiveScene(idx);
  }, []);

  const activeMood = scenes[activeScene]?.environment?.mood ?? "warm";

  return (
    <div className="fixed inset-0 w-screen h-screen">
      <Canvas
        shadows
        camera={{ fov: 60, near: 0.1, far: 200, position: [0, 2, 5] }}
        gl={{ antialias: true, alpha: false }}
        dpr={[1, 1.5]}
      >
        <Sky mood={activeMood} />
        <WorldLighting />

        <ScrollControls pages={scenes.length + 2} damping={0.15}>
          <Suspense fallback={null}>
            <CameraRig onProgress={handleProgress} />
            <Ground />
            <PathRoad />
            <PathVisual />
            <DistantTrees />
            <AllSceneStages activeIndex={activeScene} />
          </Suspense>

          {/* HTML overlay scrolling with the 3D world */}
          <Scroll html style={{ width: "100%" }}>
            <JourneyIntro />

            {scenes.map((scene, i) => (
              <SceneOverlay
                key={scene.id}
                scene={scene}
                index={i}
                active={i === activeScene}
                totalScenes={scenes.length}
              />
            ))}

            <JourneyClosing />
          </Scroll>
        </ScrollControls>
      </Canvas>

      {/* Fixed UI on top of everything */}
      <ProgressNav
        scenes={scenes}
        activeIndex={activeScene}
        progress={progress}
      />
    </div>
  );
}
