/**
 * Milestone 1 / Sprint 1.3 — 3D Renderer for Physical Flying & Floor-Resting Props.
 * Registers each prop's Three.js Group ref so 60Hz parabolic physics runs with ZERO React re-renders.
 */
import React, {useEffect, useRef} from 'react';
import type * as THREE from 'three';
import type {FlyingPropRuntime} from '../engine/flyingProps';
import {DetailedPressCamera, getEnvelopeTexture} from '../engine/propAssets';

const SingleFlyingProp = React.memo(function SingleFlyingProp({
  prop,
  registerRef,
}: {
  prop: FlyingPropRuntime;
  registerRef: (id: number, g: THREE.Group | null) => void;
}) {
  const grpRef = useRef<THREE.Group>(null);
  useEffect(() => {
    registerRef(prop.id, grpRef.current);
    return () => registerRef(prop.id, null);
  }, [prop.id, registerRef]);

  return (
    <group
      ref={grpRef}
      position={[prop.x, prop.y, prop.z]}
      rotation={[prop.rx, prop.ry, prop.rz]}>
      {(prop.kind === 'guard_cap' ||
        prop.kind === 'warden_cap' ||
        prop.kind === 'director_cap') && (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.175, 0.168, 0.065, 16]} />
            <meshStandardMaterial
              color={prop.kind === 'director_cap' ? '#d4af37' : '#1e293b'}
              metalness={prop.kind === 'director_cap' ? 0.72 : 0.1}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.06, 0.01]} castShadow>
            <cylinderGeometry args={[0.21, 0.17, 0.08, 16]} />
            <meshStandardMaterial
              color={
                prop.kind === 'director_cap'
                  ? '#881337'
                  : prop.kind === 'warden_cap'
                    ? '#7f1d1d'
                    : '#0f172a'
              }
              roughness={0.48}
            />
          </mesh>
          <mesh position={[0, -0.02, -0.17]} rotation={[0.18, 0, 0]} scale={[1.0, 0.25, 0.75]}>
            <sphereGeometry args={[0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#09090b" roughness={0.22} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.045, -0.18]}>
            <octahedronGeometry args={[0.04, 0]} />
            <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}

      {prop.kind === 'top_hat' && (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.025, 16]} />
            <meshStandardMaterial color={prop.color} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.155, 0.145, 0.25, 16]} />
            <meshStandardMaterial color={prop.color} roughness={0.38} />
          </mesh>
        </group>
      )}

      {prop.kind === 'beret' && (
        <mesh scale={[1.15, 0.42, 1.1]} castShadow>
          <sphereGeometry args={[0.18, 14, 10]} />
          <meshStandardMaterial color={prop.color} roughness={0.6} />
        </mesh>
      )}

      {prop.kind === 'sunglasses' && (
        <group>
          <mesh position={[-0.06, 0, 0]} castShadow>
            <boxGeometry args={[0.095, 0.048, 0.022]} />
            <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.12} />
          </mesh>
          <mesh position={[0.06, 0, 0]} castShadow>
            <boxGeometry args={[0.095, 0.048, 0.022]} />
            <meshStandardMaterial color="#09090b" metalness={0.85} roughness={0.12} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.04, 0.015, 0.018]} />
            <meshStandardMaterial color="#facc15" metalness={0.85} />
          </mesh>
        </group>
      )}

      {prop.kind === 'baton' && (
        <group>
          <mesh castShadow>
            <cylinderGeometry args={[0.028, 0.024, 0.62, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.036, 0.036, 0.045, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.18} />
          </mesh>
        </group>
      )}

      {prop.kind === 'memo_paper' && (
        <mesh castShadow>
          <boxGeometry args={[0.24, 0.012, 0.32]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.8} />
        </mesh>
      )}

      {/* v8.0 Unmistakable Glossy Spinning 3D Wax-Sealed Love Letter & Gossip Envelope! */}
      {(prop.kind === 'love_letter' || prop.kind === 'gossip_letter') && (
        <group scale={[1.45, 1.45, 1.45]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.022, 0.22]} />
            <meshStandardMaterial
              color={prop.kind === 'love_letter' ? '#fbcfe8' : '#fde68a'}
              emissive={prop.kind === 'love_letter' ? '#f43f5e' : '#f59e0b'}
              emissiveIntensity={0.48}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.31, 0.21]} />
            <meshStandardMaterial
              map={
                getEnvelopeTexture(
                  prop.kind === 'love_letter' ? 'love' : 'gossip',
                ) ?? undefined
              }
              color="#ffffff"
              emissive={prop.kind === 'love_letter' ? '#f472b6' : '#facc15'}
              emissiveIntensity={0.28}
              roughness={0.4}
            />
          </mesh>
          {/* Glowing Crimson Wax Heart Seal on top of envelope */}
          <mesh position={[0, 0.024, 0.01]}>
            <octahedronGeometry args={[0.045, 0]} />
            <meshStandardMaterial
              color={prop.kind === 'love_letter' ? '#e11d48' : '#ea580c'}
              emissive={prop.kind === 'love_letter' ? '#fb7185' : '#f97316'}
              emissiveIntensity={0.95}
              roughness={0.18}
            />
          </mesh>
        </group>
      )}

      {prop.kind === 'press_camera' && (
        <DetailedPressCamera
          bodyColor="#18181b"
          topPlateColor="#cbd5e1"
          accentRingColor="#10b981"
          lensGlassColor="#38bdf8"
          scale={1.25}
        />
      )}

      {prop.kind === 'banquet_goblet' && (
        <group>
          <mesh position={[0, -0.07, 0]}>
            <cylinderGeometry args={[0.065, 0.075, 0.02, 12]} />
            <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.016, 0.018, 0.09, 8]} />
            <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.038, 0.11, 14]} />
            <meshStandardMaterial
              color="#fde047"
              metalness={0.8}
              roughness={0.18}
            />
          </mesh>
        </group>
      )}
    </group>
  );
});

export const FlyingPropsLayer = React.memo(function FlyingPropsLayer({
  propsList,
  registerRef,
}: {
  propsList: FlyingPropRuntime[];
  registerRef: (id: number, g: THREE.Group | null) => void;
}) {
  if (!propsList.length) return null;
  return (
    <group>
      {propsList.map((p) => (
        <SingleFlyingProp key={p.id} prop={p} registerRef={registerRef} />
      ))}
    </group>
  );
});
