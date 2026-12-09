/**
 * Milestone 0 / Sprint 0.2 — 3D Vision Ray, Range Ring & Velocity Vector Visualizer.
 * Zero per-frame allocations: mutates pre-allocated Three.js mesh refs directly in useFrame.
 */
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import type {MutableRefObject} from 'react';
import React, {useRef} from 'react';
import * as THREE from 'three';
import {getConfig} from '../constants';
import {FEEL_TUNING} from '../engine/feelTuning';
import type {FrameTelemetry, SimRuntime} from '../engine/simTypes';
import type {Lang} from '../types';

const MAX_DEBUG_RAYS = 12;
const DEBUG_RAY_INDICES = Array.from({length: MAX_DEBUG_RAYS}, (_, i) => i);

interface ActionGymDebugProps {
  visible: boolean;
  isGymMode: boolean;
  showLabels: boolean;
  lang: Lang;
  simRef: MutableRefObject<SimRuntime>;
  telemetryRef: MutableRefObject<FrameTelemetry>;
}

/** Unmounts inner component when hidden so useFrame is NEVER even registered during normal play! */
export const ActionGymDebugLayer = React.memo(function ActionGymDebugLayer(
  props: ActionGymDebugProps,
) {
  if (!props.visible) return null;
  return <ActionGymDebugLayerInner {...props} />;
});

function ActionGymDebugLayerInner({
  isGymMode,
  showLabels,
  lang,
  simRef,
  telemetryRef,
}: ActionGymDebugProps) {
  const rayMeshesRef = useRef<Array<THREE.Mesh | null>>([]);
  const rayMatsRef = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const actionRingRef = useRef<THREE.Mesh>(null);
  const noiseRingRef = useRef<THREE.Mesh>(null);
  const noiseMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const velArrowRef = useRef<THREE.Mesh>(null);
  const cartBoxRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const s = simRef.current;
    const tel = telemetryRef.current;

    // 1. Update pre-allocated LOS ray beams (Red=SEEN, Cyan=WALL BLOCKED, Amber=CART BLOCKED, Slate=OUT)
    for (let i = 0; i < MAX_DEBUG_RAYS; i++) {
      const mesh = rayMeshesRef.current[i];
      const mat = rayMatsRef.current[i];
      if (!mesh || !mat) continue;
      if (i >= tel.visionRayCount) {
        mesh.visible = false;
        continue;
      }
      const ray = tel.visionRays[i];
      const dx = ray.toX - ray.fromX;
      const dz = ray.toZ - ray.fromZ;
      const len = Math.hypot(dx, dz);
      if (len < 0.1 || len > 18) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set((ray.fromX + ray.toX) * 0.5, 1.35, (ray.fromZ + ray.toZ) * 0.5);
      mesh.rotation.set(0, Math.atan2(dx, dz), 0);
      mesh.scale.set(
        ray.status === 'seen' ? 1.8 : 1.0,
        ray.status === 'seen' ? 1.8 : 1.0,
        len,
      );
      if (ray.status === 'seen') {
        mat.color.set('#ef4444');
        mat.opacity = 0.92;
      } else if (ray.status === 'blocked_wall') {
        mat.color.set('#22d3ee');
        mat.opacity = 0.72;
      } else if (ray.status === 'blocked_cart') {
        mat.color.set('#facc15');
        mat.opacity = 0.8;
      } else {
        mat.color.set('#64748b');
        mat.opacity = 0.28;
      }
    }

    // 2. Player Action Range & Footstep Hearing Radius Rings
    if (actionRingRef.current) {
      actionRingRef.current.position.set(s.px, 0.09, s.pz);
    }
    if (noiseRingRef.current && noiseMatRef.current) {
      noiseRingRef.current.position.set(s.px, 0.07, s.pz);
      noiseMatRef.current.color.set(tel.isNoisy ? '#f97316' : '#38bdf8');
      noiseMatRef.current.opacity = tel.isNoisy ? 0.65 : 0.22;
    }

    // 3. Player Velocity Vector Beam
    if (velArrowRef.current) {
      const spd = Math.hypot(s.vx, s.vz);
      if (spd > 0.15) {
        const len = Math.min(3.5, spd * 0.35);
        velArrowRef.current.visible = true;
        velArrowRef.current.position.set(
          s.px + (s.vx / spd) * (len * 0.5),
          0.32,
          s.pz + (s.vz / spd) * (len * 0.5),
        );
        velArrowRef.current.rotation.set(0, Math.atan2(s.vx, s.vz), 0);
        velArrowRef.current.scale.set(1, 1, len);
      } else {
        velArrowRef.current.visible = false;
      }
    }

    // 4. Meal Cart Occlusion Footprint Wireframe
    if (cartBoxRef.current) {
      cartBoxRef.current.position.set(s.cartX, 0.72, s.cartZ);
    }
  });

  const actR = getConfig('actionRange');
  const hearR = FEEL_TUNING.footstepHearingRadius;
  const isEn = lang === 'en';

  return (
    <group>
      {/* Pre-allocated Vision Ray Pool */}
      {DEBUG_RAY_INDICES.map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            rayMeshesRef.current[i] = el;
          }}
          visible={false}>
          <boxGeometry args={[0.06, 0.06, 1]} />
          <meshBasicMaterial
            ref={(el) => {
              rayMatsRef.current[i] = el;
            }}
            color="#64748b"
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Player Action Range Ring */}
      <mesh ref={actionRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[actR - 0.06, actR, 36]} />
        <meshBasicMaterial
          color="#f472b6"
          transparent
          opacity={0.62}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Player Footstep Noise Radius Ring */}
      <mesh ref={noiseRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[hearR - 0.07, hearR, 44]} />
        <meshBasicMaterial
          ref={noiseMatRef}
          color="#38bdf8"
          transparent
          opacity={0.25}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Player Velocity Vector */}
      <mesh ref={velArrowRef} visible={false}>
        <boxGeometry args={[0.12, 0.06, 1]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.9} />
      </mesh>

      {/* Meal Cart LOS Blocker Bounds */}
      <mesh ref={cartBoxRef}>
        <boxGeometry args={[2.1, 1.44, 1.44]} />
        <meshBasicMaterial color="#facc15" wireframe transparent opacity={0.55} />
      </mesh>

      {/* Whitebox Zone Floor Grid & Station Markers (Action Gym only) */}
      {isGymMode && (
        <>
          <gridHelper args={[28, 28, '#38bdf8', '#334155']} position={[0, 0.03, 0]} />
          {showLabels && (
            <>
              <Html position={[-4.2, 3.4, -0.6]} center zIndexRange={[10, 0]}>
                <div className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-cyan-400 text-[9px] font-mono font-bold text-cyan-200 whitespace-nowrap pointer-events-none">
                  {isEn ? 'SOLID WALL (BLOCKS LOS)' : '厚壁（視界完全遮蔽）'}
                </div>
              </Html>
              <Html position={[-9.5, 3.4, -0.6]} center zIndexRange={[10, 0]}>
                <div className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-rose-400 text-[9px] font-mono font-bold text-rose-200 whitespace-nowrap pointer-events-none">
                  {isEn ? 'BARS (LOS PASSES)' : '鉄格子（視界貫通）'}
                </div>
              </Html>
              <Html position={[0, 1.9, 1.8]} center zIndexRange={[10, 0]}>
                <div className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-amber-300 text-[9px] font-mono font-bold text-amber-200 whitespace-nowrap pointer-events-none">
                  {isEn ? 'TABLE (SNEAK COVER)' : '低机（忍び足で遮蔽）'}
                </div>
              </Html>
              <Html position={[-7.6, 0.9, 5.4]} center zIndexRange={[10, 0]}>
                <div className="px-1.5 py-0.5 rounded bg-sky-950/90 border border-sky-300 text-[9px] font-mono font-bold text-sky-200 whitespace-nowrap pointer-events-none">
                  {isEn ? 'ICE ZONE' : '氷床テスト'}
                </div>
              </Html>
              <Html position={[7.4, 0.9, 5.4]} center zIndexRange={[10, 0]}>
                <div className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-indigo-300 text-[9px] font-mono font-bold text-indigo-200 whitespace-nowrap pointer-events-none">
                  {isEn ? 'CONVEYOR + BOUNCE' : 'コンベア＆バウンス'}
                </div>
              </Html>
            </>
          )}
        </>
      )}
    </group>
  );
}
