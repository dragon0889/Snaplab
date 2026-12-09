"use client";

import { useMemo } from "react";
import * as THREE from "three";

/**
 * Simple code-drawn electronics, 1 unit = 1 cm. Each part stands with its base at y = 0 and its front along -X
 * (the pose comes from anchorPose). They are placed at the ANCHOR_* points of the LDraw model.
 */
const BLUE = "#0055bf";
const SILVER = "#d0d4d8";
const BLACK = "#1b2a34";
const WHITE = "#f4f4f4";
const GREEN = "#1f8a4c";

export function Sonar() {
  return (
    <group>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[0.3, 2, 4.5]} />
        <meshStandardMaterial color={BLUE} />
      </mesh>
      {[-1.1, 1.1].map((z) => (
        <mesh key={z} position={[-0.35, 1.1, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.8, 0.8, 0.5, 24]} />
          <meshStandardMaterial color={SILVER} metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function Servo() {
  return (
    <group>
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[2.3, 2.3, 1.2]} />
        <meshStandardMaterial color={BLUE} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.5, 16]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>
    </group>
  );
}

export function SuperbitBoard() {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[5, 0.4, 6]} />
        <meshStandardMaterial color={GREEN} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <boxGeometry args={[4.2, 0.5, 5]} />
        <meshStandardMaterial color={BLACK} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[1.6, 0.05, 1.6]} />
        <meshStandardMaterial color="#c91a09" emissive="#c91a09" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

export function Wire({ points, color }: { points: THREE.Vector3[]; color: string }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.08, 8, false), [points]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
