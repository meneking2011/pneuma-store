"use client";

import { useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges, RoundedBox, Sparkles } from "@react-three/drei";
import { MathUtils, type Group } from "three";
import { dive, smoothstep } from "./diveState";

/**
 * Illustrative exploded-view model built from primitives (no external assets, no network).
 * It stands in for a real product GLB until models are uploaded to Firebase Storage.
 * Layer order, top to bottom: comfort cover, support foam, cooling core, stable base.
 */
type LayerSpec = {
  color: string;
  glow: number;
  opacity: number;
  height: number;
  size: [number, number];
  rest: number;
  open: number;
};

const LAYERS: LayerSpec[] = [
  { color: "#8B5CF6", glow: 0.35, opacity: 0.34, height: 0.16, size: [3.2, 1.9], rest: 0.42, open: 1.65 },
  { color: "#2563EB", glow: 0.25, opacity: 0.92, height: 0.46, size: [3.0, 1.75], rest: 0.1, open: 0.55 },
  { color: "#22D3EE", glow: 0.8, opacity: 0.85, height: 0.2, size: [2.6, 1.5], rest: -0.2, open: -0.55 },
  { color: "#FDBA74", glow: 0.15, opacity: 0.95, height: 0.18, size: [3.2, 1.9], rest: -0.42, open: -1.6 },
];

function Layer({ spec, index }: { spec: LayerSpec; index: number }) {
  const ref = useRef<Group>(null);

  useFrame(() => {
    const group = ref.current;
    if (!group) return;
    group.position.y = MathUtils.lerp(spec.rest, spec.open, dive.open);
    group.rotation.y = (index - 1.5) * 0.18 * dive.open;
  });

  return (
    <group ref={ref}>
      <RoundedBox
        args={[spec.size[0], spec.height, spec.size[1]]}
        radius={Math.min(0.12, spec.height / 2 - 0.01)}
        smoothness={4}
      >
        <meshPhysicalMaterial
          color={spec.color}
          emissive={spec.color}
          emissiveIntensity={spec.glow}
          roughness={0.35}
          metalness={0.1}
          transparent
          opacity={spec.opacity}
        />
        <Edges threshold={20} color="#9ae9ff" />
      </RoundedBox>
    </group>
  );
}

/** Reads scroll progress, damps it, and moves the camera through the product. */
function Rig({ children }: { children: ReactNode }) {
  const root = useRef<Group>(null);

  useFrame((state, delta) => {
    const p = dive.progress;
    dive.open = MathUtils.damp(dive.open, smoothstep(0.12, 0.5, p), 4, delta);
    dive.inside = MathUtils.damp(dive.inside, smoothstep(0.5, 1, p), 4, delta);

    const camera = state.camera;
    const sway = state.pointer.x * 0.4 * (1 - dive.inside);
    camera.position.set(sway, MathUtils.lerp(0.6, 0.15, dive.inside), MathUtils.lerp(7.2, 3.4, dive.inside));
    camera.lookAt(0, 0, 0);

    const group = root.current;
    if (group) {
      group.rotation.y = state.clock.elapsedTime * 0.12 + p * 1.2;
      group.rotation.x = MathUtils.lerp(0.45, 0.15, dive.inside);
    }
  });

  return <group ref={root}>{children}</group>;
}

export default function ExplodedScene({ active }: { active: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.6]}
      camera={{ position: [0, 0.6, 7.2], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.55} />
      <pointLight position={[4, 5, 4]} intensity={60} color="#22D3EE" />
      <pointLight position={[-5, -2, 3]} intensity={45} color="#8B5CF6" />
      <pointLight position={[0, -4, -4]} intensity={30} color="#FDBA74" />
      <Rig>
        {LAYERS.map((spec, index) => (
          <Layer key={spec.color} spec={spec} index={index} />
        ))}
      </Rig>
      <Sparkles count={60} scale={[8, 5, 4]} size={2.2} speed={0.4} color="#9ae9ff" />
    </Canvas>
  );
}
