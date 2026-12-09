/**
 * Milestone 4 (Sprints 4.1 & 4.3) — Live 3D Stealth Spatial Indicators & Arrest Cutscene Spotlight:
 * 1. Expanding 3D Floor Acoustic Sound Propagation Rings (footsteps, wall-knocks, punches, alarms)
 * 2. Last Known Position (LKP) 3D Holographic Ghost Silhouette where chasing guards last spotted you
 * 3. Sweeping Red/Blue Police Arrest Spotlight during the live 3D Game Over Arrest Cutscene
 */
import {useFrame} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {SimRuntime} from '../engine/simTypes';

const MAX_SOUND_RINGS = 10;
const SOUND_RING_INDICES = Array.from({length: MAX_SOUND_RINGS}, (_, i) => i);

export const StealthFieldIndicators = React.memo(function StealthFieldIndicators({
  simRef,
  isPaused,
}: {
  simRef: React.MutableRefObject<SimRuntime>;
  isPaused: boolean;
}) {
  const sharedSoundRingGeo = useMemo(() => new THREE.RingGeometry(0.88, 1.0, 28), []);
  useEffect(() => {
    return () => {
      sharedSoundRingGeo.dispose();
    };
  }, [sharedSoundRingGeo]);

  const ringRefs = useRef<Array<THREE.Mesh | null>>(
    Array.from({length: MAX_SOUND_RINGS}, () => null),
  );
  const ringMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>(
    Array.from({length: MAX_SOUND_RINGS}, () => null),
  );
  const lkpGroupRef = useRef<THREE.Group>(null);
  const secretSpotRef = useRef<THREE.Group>(null);
  const arrestSpotRef = useRef<THREE.Group>(null);
  const angelBeamRef = useRef<THREE.Group>(null);
  const despairRainRef = useRef<THREE.Group>(null);
  const redLightRef = useRef<THREE.PointLight>(null);
  const blueLightRef = useRef<THREE.PointLight>(null);

  useFrame(({clock}, rawDelta) => {
    const s = simRef.current;
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    // 1. Update & render up to 10 live acoustic sound-propagation waves (Zero-GC!)
    if (!isPaused) {
      for (let i = s.soundWaves.length - 1; i >= 0; i--) {
        s.soundWaves[i].age += dt;
        if (s.soundWaves[i].age >= s.soundWaves[i].duration) {
          s.soundWaves.splice(i, 1);
        }
      }
    }
    for (let i = 0; i < MAX_SOUND_RINGS; i++) {
      const m = ringRefs.current[i];
      const mat = ringMatRefs.current[i];
      if (!m || !mat) continue;
      const w = s.soundWaves[i];
      if (!w) {
        m.visible = false;
        continue;
      }
      const prog = THREE.MathUtils.clamp(w.age / Math.max(0.01, w.duration), 0, 1);
      const rad = 0.45 + prog * w.maxR;
      m.visible = true;
      m.position.set(w.x, 0.045, w.z);
      m.scale.set(rad, rad, 1);
      mat.color.set(w.color);
      mat.opacity = (1 - prog) * 0.62;
    }

    // 2. Last Known Position (LKP) Stealth Floor Pin (ONLY visible once you break away > 2.4m — ZERO wireframe hitboxes!)
    if (lkpGroupRef.current) {
      if (!isPaused && s.lkpTimer > 0) {
        s.lkpTimer = Math.max(0, s.lkpTimer - dt);
        if (s.lkpTimer <= 0) s.lkpActive = false;
      }
      const distFromLkp = Math.hypot(s.px - s.lkpX, s.pz - s.lkpZ);
      lkpGroupRef.current.visible =
        s.lkpActive && s.lkpTimer > 0 && distFromLkp > 2.4;
      if (lkpGroupRef.current.visible) {
        lkpGroupRef.current.position.set(s.lkpX, 0.04, s.lkpZ);
        lkpGroupRef.current.rotation.y = t * 1.8;
      }
    }

    // 2b. Behind-Cover Secret Rendezvous Scandal Spot Halo (beckons player to sneak & snap with [P]!)
    if (secretSpotRef.current) {
      const spotOn = s.secretSpotActive && s.secretSpotTimer > 0;
      secretSpotRef.current.visible = spotOn;
      if (spotOn) {
        secretSpotRef.current.position.set(s.secretSpotX, 0.04, s.secretSpotZ);
        const pulse = 1.0 + Math.sin(t * 5.2) * 0.14;
        secretSpotRef.current.scale.set(pulse, 1, pulse);
        secretSpotRef.current.rotation.y = t * 1.1;
      }
    }

    // 3. Three Distinct Live 3D Game Over Stage Effects: Arrest / Angel Ascension / Despair Gloom!
    if (arrestSpotRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'arrest';
      arrestSpotRef.current.visible = active;
      if (active) {
        arrestSpotRef.current.position.set(s.px, 0, s.pz);
        arrestSpotRef.current.rotation.y = t * 5.2;
        if (redLightRef.current) {
          redLightRef.current.intensity = Math.sin(t * 16) > 0 ? 34 : 6;
        }
        if (blueLightRef.current) {
          blueLightRef.current.intensity = Math.sin(t * 16) <= 0 ? 34 : 6;
        }
      }
    }
    if (angelBeamRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'angel';
      angelBeamRef.current.visible = active;
      if (active) {
        angelBeamRef.current.position.set(s.px, 0, s.pz);
        angelBeamRef.current.rotation.y = t * 1.4;
      }
    }
    if (despairRainRef.current) {
      const active = s.defeatTimer > 0 && s.defeatKind === 'despair';
      despairRainRef.current.visible = active;
      if (active) {
        despairRainRef.current.position.set(s.px, 0, s.pz);
      }
    }
  });

  return (
    <group>
      {/* Pooled Expanding Floor Sound-Wave Rings (shared geometry across all 10 rings) */}
      {SOUND_RING_INDICES.map((idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ringRefs.current[idx] = el;
          }}
          geometry={sharedSoundRingGeo}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial
            ref={(el) => {
              ringMatRefs.current[idx] = el;
            }}
            color="#fbbf24"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Last Known Position (LKP) Sleek Stealth Floor Pin (ZERO wireframe collider capsules!) */}
      <group ref={lkpGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.38, 0.48, 24]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={1.1}
            transparent
            opacity={0.82}
          />
        </mesh>
      </group>

      {/* Behind-Cover Secret Scandal Spot Soft Rose Spotlight Halo */}
      <group ref={secretSpotRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.75, 28]} />
          <meshBasicMaterial
            color="#f472b6"
            transparent
            opacity={0.72}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.35, 1.55, 2.7, 18, 1, true]} />
          <meshBasicMaterial
            color="#f472b6"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Dramatic Arrest Cutscene Sweeping Red/Blue Police Spotlight */}
      <group ref={arrestSpotRef} visible={false}>
        <mesh position={[0, 2.8, 0]}>
          <cylinderGeometry args={[0.35, 2.2, 5.6, 20, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <pointLight
          ref={redLightRef}
          position={[-1.8, 2.6, 0]}
          color="#ef4444"
          intensity={30}
          distance={10}
          decay={1.4}
        />
        <pointLight
          ref={blueLightRef}
          position={[1.8, 2.6, 0]}
          color="#3b82f6"
          intensity={30}
          distance={10}
          decay={1.4}
        />
      </group>

      {/* Pattern 2: Radiant Golden Celestial Beam for Angel Ascension Cutscene (😇) */}
      <group ref={angelBeamRef} visible={false}>
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.95, 2.1, 7.2, 24, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.28}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.1, 2.0, 28]} />
          <meshBasicMaterial
            color="#fde047"
            transparent
            opacity={0.62}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        <pointLight
          position={[0, 3.4, 0]}
          color="#fef08a"
          intensity={36}
          distance={12}
          decay={1.3}
        />
      </group>

      {/* Pattern 3: Moody Indigo Spotlight + Cartoon Raincloud for Despair "orz" Cutscene (😱) */}
      <group ref={despairRainRef} visible={false}>
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.5, 1.9, 5.2, 20, 1, true]} />
          <meshBasicMaterial
            color="#60a5fa"
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
        {/* Hovering Dark Cartoon Gloom Cloud */}
        <group position={[0, 2.55, 0]}>
          {[
            [0, 0.1, 0, 0.52],
            [-0.42, -0.02, 0.08, 0.38],
            [0.42, -0.02, -0.06, 0.38],
            [0.12, 0.04, 0.34, 0.34],
            [-0.14, 0.04, -0.34, 0.34],
          ].map(([cx, cy, cz, cr], ci) => (
            <mesh key={ci} position={[cx, cy, cz]}>
              <sphereGeometry args={[cr, 12, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.95} />
            </mesh>
          ))}
          {/* Stylized Slanting Gloom Rain Streaks */}
          {[
            [-0.45, -0.95, 0.15],
            [-0.18, -1.25, -0.25],
            [0.14, -0.85, 0.3],
            [0.42, -1.15, -0.1],
            [0.0, -1.45, 0.05],
          ].map(([rx, ry, rz], ri) => (
            <mesh key={ri} position={[rx, ry, rz]}>
              <cylinderGeometry args={[0.014, 0.014, 0.65, 6]} />
              <meshBasicMaterial color="#93c5fd" transparent opacity={0.65} />
            </mesh>
          ))}
        </group>
        <pointLight
          position={[0, 2.2, 0]}
          color="#60a5fa"
          intensity={22}
          distance={9}
          decay={1.4}
        />
      </group>
    </group>
  );
});
