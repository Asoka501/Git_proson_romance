/**
 * Milestone 1 / Sprint 1.2f — Organic Sculpted 3D Stage Companion Animals.
 * Zero boxy primitives: sculpted curved bodies, glossy eyes with catchlights,
 * articulated flapping wings, floppy/perky ears, paws & smooth idle animations.
 */
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useSkinnedQuadruped} from './components/AnimalCharacter';
import {
  getSculptedAnimalEarGeometry,
  getSculptedAnimalHeadGeometry,
  QBONE_TORSO,
} from './engine/animalSkinnedBuilder';
import {getAnimalCoatTexture} from './engine/propAssets';
import type {Lang, StageAnimalSpec} from './types';

function SkinnedCapybaraBody({
  coatTex,
  isPaused,
}: {
  coatTex: THREE.CanvasTexture | null;
  isPaused: boolean;
}) {
  const skinned = useSkinnedQuadruped({
    species: 'capybara',
    coatTex,
    coatColor: '#92400e',
    sockColor: '#6b3410',
    pawColor: '#451a03',
    roughness: 0.82,
    castShadow: true,
  });
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    skinned.bones[QBONE_TORSO].position.y =
      skinned.metrics.torsoY + Math.sin(t * 2.4) * 0.012;
  });
  return <primitive object={skinned.mesh} />;
}

const SingleAnimalCompanion = React.memo(function SingleAnimalCompanion({
  spec,
  lang,
  isPaused,
  showLabels,
  usingTouch,
  isUsed,
}: {
  spec: StageAnimalSpec;
  lang: Lang;
  isPaused: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  isUsed: boolean;
}) {
  const grpRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const earLRef = useRef<THREE.Mesh>(null);
  const earRRef = useRef<THREE.Mesh>(null);
  const label = lang === 'en' ? spec.nameEn : spec.nameJa;
  const capyTex = useMemo(
    () => (spec.kind === 'capybara_yuzu' ? getAnimalCoatTexture('capybara', '#92400e') : null),
    [spec.kind],
  );
  const capyHeadGeo = useMemo(
    () => (spec.kind === 'capybara_yuzu' ? getSculptedAnimalHeadGeometry('capybara') : null),
    [spec.kind],
  );
  const capyEarGeo = useMemo(
    () => (spec.kind === 'capybara_yuzu' ? getSculptedAnimalEarGeometry('capybara') : null),
    [spec.kind],
  );
  const bunnyTex = useMemo(
    () => (spec.kind === 'hop_bunny' ? getAnimalCoatTexture('bunny', '#fff1f2') : null),
    [spec.kind],
  );
  const bunnyEarGeo = useMemo(
    () => (spec.kind === 'hop_bunny' ? getSculptedAnimalEarGeometry('bunny') : null),
    [spec.kind],
  );
  const capyHeadRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (isPaused || !grpRef.current) return;
    const t = clock.getElapsedTime();
    if (spec.kind === 'pigeon_poppo') {
      grpRef.current.position.y = 1.65 + Math.sin(t * 5.2) * 0.22;
      grpRef.current.rotation.y = t * 1.3;
      if (leftWingRef.current && rightWingRef.current) {
        const flap = Math.sin(t * 18) * 0.65;
        leftWingRef.current.rotation.z = 0.25 + flap;
        rightWingRef.current.rotation.z = -0.25 - flap;
      }
    } else if (spec.kind === 'nap_panda') {
      const breathe = 1 + Math.sin(t * 2.2) * 0.035;
      grpRef.current.scale.set(1 + Math.sin(t * 2.2) * 0.015, breathe, 1);
    } else if (spec.kind === 'slide_penguin') {
      grpRef.current.position.x = Math.sin(t * 1.9) * 1.6;
      grpRef.current.rotation.y =
        Math.cos(t * 1.9) > 0 ? -Math.PI / 2 : Math.PI / 2;
      grpRef.current.rotation.z = Math.sin(t * 8) * 0.08;
    } else if (spec.kind === 'capybara_yuzu') {
      // Cycle 94: NEVER lift grounded paws off Y=0! Only breathe head & twitch ears in sync with SkinnedMesh!
      if (capyHeadRef.current) {
        capyHeadRef.current.position.y = 0.56 + Math.sin(t * 2.4) * 0.012;
      }
      if (earLRef.current && earRRef.current) {
        const twitch = Math.sin(t * 3.5) > 0.9 ? 0.25 : 0;
        earLRef.current.rotation.z = 0.25 + twitch;
        earRRef.current.rotation.z = -0.25 - twitch;
      }
    } else if (spec.kind === 'hop_bunny') {
      const hop = Math.abs(Math.sin(t * 4.5));
      grpRef.current.position.y = hop * 0.42;
      grpRef.current.rotation.y = Math.sin(t * 1.1) * 0.8;
      if (earLRef.current && earRRef.current) {
        earLRef.current.rotation.x = -0.15 - hop * 0.35;
        earRRef.current.rotation.x = -0.15 - hop * 0.35;
      }
    }
  });

  return (
    <group position={[spec.x, 0, spec.z]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.48, 20]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.98, 24]} />
        <meshBasicMaterial
          color={isUsed ? '#64748b' : '#f472b6'}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <group ref={grpRef}>
        {spec.kind === 'pigeon_poppo' && (
          <group>
            {/* Sculpted Plump Carrier Pigeon with Iridescent Neck, Tapered Tail & Curved Flapping Wings */}
            <mesh scale={[0.88, 0.9, 1.32]} castShadow>
              <sphereGeometry args={[0.25, 16, 14]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.48} />
            </mesh>
            <mesh position={[0, 0.12, -0.16]} scale={[0.9, 0.85, 0.9]}>
              <sphereGeometry args={[0.15, 14, 12]} />
              <meshPhysicalMaterial color="#10b981" roughness={0.28} sheen={0.8} sheenColor="#a855f7" />
            </mesh>
            <mesh position={[0, 0.22, -0.22]} castShadow>
              <sphereGeometry args={[0.135, 14, 12]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.2, -0.36]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.042, 0.13, 10]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.38} />
            </mesh>
            {[-0.085, 0.085].map((ex, i) => (
              <group key={i} position={[ex, 0.24, -0.29]}>
                <mesh>
                  <sphereGeometry args={[0.024, 8, 8]} />
                  <meshBasicMaterial color="#09090b" />
                </mesh>
                <mesh position={[-0.007, 0.008, -0.017]}>
                  <sphereGeometry args={[0.008, 6, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            ))}
            {/* Leather Press Messenger Pouch Strapped Across Pigeon Chest! */}
            <mesh position={[0, -0.1, -0.12]} rotation={[0.35, 0, 0]} castShadow>
              <boxGeometry args={[0.18, 0.13, 0.12]} />
              <meshStandardMaterial color="#92400e" roughness={0.62} />
            </mesh>
            <mesh position={[0, -0.07, -0.18]}>
              <boxGeometry args={[0.05, 0.04, 0.02]} />
              <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
            </mesh>
            {/* Sculpted Tail Fan (+Z) */}
            <mesh position={[0, -0.02, 0.34]} rotation={[0.22, 0, 0]} scale={[1.35, 0.22, 1.3]}>
              <coneGeometry args={[0.14, 0.28, 8]} />
              <meshStandardMaterial color="#64748b" roughness={0.6} />
            </mesh>
            {/* Articulated Sculpted Wings with Dark Wingtip Primary Stripes */}
            <group ref={leftWingRef} position={[-0.18, 0.06, 0]}>
              <mesh position={[-0.18, 0, 0.02]} scale={[1.6, 0.22, 0.95]} castShadow>
                <sphereGeometry args={[0.14, 14, 10]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
              </mesh>
              <mesh position={[-0.31, -0.01, 0.06]} scale={[0.9, 0.18, 0.68]}>
                <sphereGeometry args={[0.11, 10, 8]} />
                <meshStandardMaterial color="#475569" roughness={0.6} />
              </mesh>
            </group>
            <group ref={rightWingRef} position={[0.18, 0.06, 0]}>
              <mesh position={[0.18, 0, 0.02]} scale={[1.6, 0.22, 0.95]} castShadow>
                <sphereGeometry args={[0.14, 14, 10]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
              </mesh>
              <mesh position={[0.31, -0.01, 0.06]} scale={[0.9, 0.18, 0.68]}>
                <sphereGeometry args={[0.11, 10, 8]} />
                <meshStandardMaterial color="#475569" roughness={0.6} />
              </mesh>
            </group>
          </group>
        )}

        {spec.kind === 'nap_panda' && (
          <group>
            {/* Plush Sculpted Sitting Panda with Snout, Glossy Eyes, Cute Chubby Paws & Bamboo Leaf */}
            <mesh position={[0, 0.44, 0]} scale={[1.05, 0.92, 0.96]} castShadow>
              <sphereGeometry args={[0.48, 20, 16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.64, -0.02]} scale={[1.06, 0.62, 0.95]} castShadow>
              <sphereGeometry args={[0.42, 18, 14]} />
              <meshStandardMaterial color="#18181b" roughness={0.72} />
            </mesh>
            {/* Seated Paws (bottom strictly at Y = 0) */}
            {[-0.28, 0.28].map((px, i) => (
              <group key={i} position={[px, 0.14, -0.32]}>
                <mesh scale={[0.9, 0.72, 1.15]} castShadow>
                  <sphereGeometry args={[0.18, 12, 10]} />
                  <meshStandardMaterial color="#18181b" roughness={0.72} />
                </mesh>
                <mesh position={[0, -0.01, -0.18]} scale={[0.75, 0.65, 0.35]}>
                  <sphereGeometry args={[0.11, 10, 8]} />
                  <meshStandardMaterial color="#fda4af" roughness={0.5} />
                </mesh>
              </group>
            ))}
            {/* Arms cradling a fresh bamboo shoot snack! */}
            {[-0.36, 0.36].map((ax, i) => (
              <mesh key={i} position={[ax, 0.56, -0.22]} rotation={[0.45, 0, ax > 0 ? 0.42 : -0.42]} scale={[0.75, 1.35, 0.75]} castShadow>
                <sphereGeometry args={[0.15, 12, 10]} />
                <meshStandardMaterial color="#18181b" roughness={0.72} />
              </mesh>
            ))}
            <group position={[0.12, 0.58, -0.42]} rotation={[0.25, 0.3, -0.62]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.036, 0.04, 0.56, 10]} />
                <meshStandardMaterial color="#22c55e" roughness={0.5} />
              </mesh>
              {[-0.14, 0.04, 0.2].map((ny, ni) => (
                <mesh key={ni} position={[0, ny, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.038, 0.008, 6, 12]} />
                  <meshStandardMaterial color="#15803d" roughness={0.6} />
                </mesh>
              ))}
              <mesh position={[0.08, 0.26, 0]} rotation={[0, 0, -0.6]} scale={[1.5, 0.3, 0.7]}>
                <sphereGeometry args={[0.055, 8, 6]} />
                <meshStandardMaterial color="#4ade80" roughness={0.48} />
              </mesh>
            </group>
            {/* Sculpted Panda Head */}
            <group position={[0, 1.0, -0.12]}>
              <mesh scale={[1.08, 0.96, 1.0]} castShadow>
                <sphereGeometry args={[0.33, 20, 16]} />
                <meshStandardMaterial color="#ffffff" roughness={0.74} />
              </mesh>
              {/* Soft Snout + Glossy Black Nose */}
              <mesh position={[0, -0.06, -0.28]} scale={[1.15, 0.82, 0.78]}>
                <sphereGeometry args={[0.12, 12, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.02, -0.37]} scale={[1.2, 0.75, 0.7]}>
                <sphereGeometry args={[0.048, 10, 8]} />
                <meshStandardMaterial color="#09090b" roughness={0.2} />
              </mesh>
              {/* Round Ears */}
              {[-0.24, 0.24].map((ex, i) => (
                <mesh key={i} position={[ex, 0.26, 0.02]} castShadow>
                  <sphereGeometry args={[0.115, 12, 10]} />
                  <meshStandardMaterial color="#18181b" roughness={0.72} />
                </mesh>
              ))}
              {/* Signature Panda Eye Patches + Sparkle Eyes */}
              {[-1, 1].map((side) => (
                <group key={side} position={[side * 0.12, 0.04, -0.29]}>
                  <mesh rotation={[0, 0, side * 0.25]} scale={[0.88, 1.15, 0.45]}>
                    <sphereGeometry args={[0.095, 12, 10]} />
                    <meshStandardMaterial color="#18181b" roughness={0.72} />
                  </mesh>
                  <mesh position={[0, 0.01, -0.04]}>
                    <sphereGeometry args={[0.028, 8, 8]} />
                    <meshBasicMaterial color="#09090b" />
                  </mesh>
                  <mesh position={[-0.008, 0.02, -0.062]}>
                    <sphereGeometry args={[0.012, 6, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        )}

        {spec.kind === 'slide_penguin' && (
          <group>
            {/* Glossy Emperor Penguin Chick with Flippers, Scarf, Beak & Orange Webbed Feet */}
            <mesh position={[0, 0.46, 0]} scale={[0.96, 1.25, 0.92]} castShadow>
              <sphereGeometry args={[0.3, 18, 16]} />
              <meshPhysicalMaterial color="#0f172a" roughness={0.28} clearcoat={0.55} />
            </mesh>
            <mesh position={[0, 0.42, -0.14]} scale={[0.78, 1.05, 0.72]}>
              <sphereGeometry args={[0.25, 16, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.55} />
            </mesh>
            {/* Knitted Red & Gold Winter Scarf with Dangling Tail & Fluffy Crown Tuft */}
            <mesh position={[0, 0.68, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.195, 0.052, 10, 22]} />
              <meshStandardMaterial color="#e11d48" roughness={0.68} />
            </mesh>
            <mesh position={[0.14, 0.52, -0.18]} rotation={[0.25, 0.2, 0.18]} castShadow>
              <boxGeometry args={[0.09, 0.28, 0.035]} />
              <meshStandardMaterial color="#e11d48" roughness={0.68} />
            </mesh>
            <mesh position={[0.15, 0.39, -0.21]} rotation={[0.25, 0.2, 0.18]}>
              <boxGeometry args={[0.095, 0.045, 0.04]} />
              <meshStandardMaterial color="#facc15" roughness={0.65} />
            </mesh>
            {/* Flippers */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.29, 0.46, 0]}
                rotation={[0, 0, side * 0.42]}
                scale={[0.32, 1.25, 0.65]}
                castShadow>
                <sphereGeometry args={[0.14, 12, 10]} />
                <meshPhysicalMaterial color="#0f172a" roughness={0.28} clearcoat={0.5} />
              </mesh>
            ))}
            {/* Eyes & Beak (-Z) */}
            <mesh position={[0, 0.76, -0.27]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.068, 0.16, 10]} />
              <meshStandardMaterial color="#f97316" roughness={0.35} />
            </mesh>
            {[-0.1, 0.1].map((ex, i) => (
              <group key={i} position={[ex, 0.81, -0.22]}>
                <mesh>
                  <sphereGeometry args={[0.032, 10, 8]} />
                  <meshBasicMaterial color="#09090b" />
                </mesh>
                <mesh position={[-0.01, 0.01, -0.024]}>
                  <sphereGeometry args={[0.011, 6, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
              </group>
            ))}
            {/* Grounded Orange Webbed Feet (Y = 0) */}
            {[-0.12, 0.12].map((fx, i) => (
              <mesh key={i} position={[fx, 0.04, -0.08]} scale={[0.85, 0.35, 1.35]} castShadow>
                <sphereGeometry args={[0.1, 10, 8]} />
                <meshStandardMaterial color="#f97316" roughness={0.45} />
              </mesh>
            ))}
          </group>
        )}

        {spec.kind === 'capybara_yuzu' && (
          <group>
            {/* Cycle 90: Seamless 10-Bone SkinnedMesh Capybara Body + Haunches + 4 Grounded Legs (ZERO cylinder pipes!) */}
            <SkinnedCapybaraBody coatTex={capyTex} isPaused={isPaused} />
            {/* Folded White Spa Towel resting neatly on Capybara's back */}
            <mesh position={[0, 0.66, 0.04]} castShadow>
              <boxGeometry args={[0.3, 0.055, 0.26]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.9} />
            </mesh>
            {/* Cycle 94: Continuous Sculpted Capybara Head + Curved Cupped Ears + Glossy Yuzu (-Z) */}
            <group ref={capyHeadRef} position={[0, 0.56, -0.44]}>
              <mesh geometry={capyHeadGeo ?? undefined} castShadow>
                <meshStandardMaterial color="#78350f" roughness={0.82} />
              </mesh>
              <mesh ref={earLRef} geometry={capyEarGeo ?? undefined} position={[-0.13, 0.13, 0.05]} rotation={[0, 0.35, 0.25]}>
                <meshStandardMaterial color="#451a03" roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
              <mesh ref={earRRef} geometry={capyEarGeo ?? undefined} position={[0.13, 0.13, 0.05]} rotation={[0, -0.35, -0.25]}>
                <meshStandardMaterial color="#451a03" roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
              {[-0.145, 0.145].map((ex, i) => (
                <mesh key={i} position={[ex, 0.048, -0.1]} rotation={[0, ex > 0 ? 0.5 : -0.5, 0]}>
                  <boxGeometry args={[0.065, 0.016, 0.02]} />
                  <meshBasicMaterial color="#09090b" />
                </mesh>
              ))}
              <mesh position={[0, 0.27, -0.02]} castShadow>
                <sphereGeometry args={[0.125, 16, 14]} />
                <meshPhysicalMaterial
                  color="#facc15"
                  roughness={0.28}
                  clearcoat={0.65}
                  emissive="#ca8a04"
                  emissiveIntensity={0.16}
                />
              </mesh>
              <mesh position={[0.05, 0.39, -0.02]} rotation={[0.2, 0.3, -0.45]} scale={[1.3, 0.35, 0.7]}>
                <sphereGeometry args={[0.045, 8, 6]} />
                <meshStandardMaterial color="#16a34a" roughness={0.5} />
              </mesh>
            </group>
          </group>
        )}

        {spec.kind === 'hop_bunny' && (
          <group>
            {/* Textured Fluffy Bunny with Floral Ribbon Collar, Front Chest Paws & Whiskers! */}
            <mesh position={[0, 0.26, 0.02]} scale={[0.92, 0.88, 1.18]} castShadow>
              <sphereGeometry args={[0.25, 20, 16]} />
              <meshStandardMaterial
                map={bunnyTex ?? undefined}
                color={bunnyTex ? '#ffffff' : '#fff1f2'}
                roughness={0.78}
              />
            </mesh>
            {/* Cute Ribbon Collar & Tucked Front Paws */}
            <mesh position={[0, 0.38, -0.15]} rotation={[0.5, 0, 0]}>
              <torusGeometry args={[0.135, 0.022, 8, 18]} />
              <meshStandardMaterial color="#f472b6" roughness={0.5} />
            </mesh>
            {[-0.085, 0.085].map((fx, i) => (
              <mesh key={i} position={[fx, 0.24, -0.22]} scale={[0.7, 0.8, 1.0]} castShadow>
                <sphereGeometry args={[0.055, 10, 8]} />
                <meshStandardMaterial color="#ffffff" roughness={0.75} />
              </mesh>
            ))}
            {/* Multi-Puff Fluffy Cotton Tail (+Z) */}
            <mesh position={[0, 0.24, 0.32]} castShadow>
              <sphereGeometry args={[0.105, 12, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.85} />
            </mesh>
            {/* Cycle 90: Seamless Rounded Hind Haunches + Grounded Bunny Paws (Y = 0) */}
            {[-0.14, 0.14].map((px, i) => (
              <group key={i}>
                <mesh position={[px, 0.17, 0.08]} scale={[0.75, 0.95, 1.15]} castShadow>
                  <sphereGeometry args={[0.13, 12, 10]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.78} />
                </mesh>
                <mesh position={[px, 0.045, -0.02]} scale={[0.75, 0.45, 1.45]} castShadow>
                  <sphereGeometry args={[0.095, 10, 8]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.75} />
                </mesh>
              </group>
            ))}
            {/* Head + Pink Nose + Sparkling Eyes + Articulated Long Ears */}
            <group position={[0, 0.48, -0.18]}>
              <mesh scale={[1.02, 0.95, 1.05]} castShadow>
                <sphereGeometry args={[0.175, 16, 14]} />
                <meshStandardMaterial color="#ffffff" roughness={0.75} />
              </mesh>
              <mesh position={[0, -0.02, -0.18]}>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshStandardMaterial color="#fb7185" roughness={0.35} />
              </mesh>
              {[-0.075, 0.075].map((ex, i) => (
                <group key={i} position={[ex, 0.03, -0.15]}>
                  <mesh>
                    <sphereGeometry args={[0.028, 10, 8]} />
                    <meshBasicMaterial color="#be123c" />
                  </mesh>
                  <mesh position={[-0.008, 0.01, -0.022]}>
                    <sphereGeometry args={[0.009, 6, 6]} />
                    <meshBasicMaterial color="#ffffff" />
                  </mesh>
                </group>
              ))}
              {/* Cycle 94: Curved Cupped Organic Rabbit Ears with Pink Inner Concha! */}
              <mesh
                ref={earLRef}
                geometry={bunnyEarGeo ?? undefined}
                position={[-0.072, 0.13, 0.02]}
                rotation={[-0.15, 0.16, 0.16]}
                castShadow>
                <meshStandardMaterial color="#ffffff" roughness={0.72} side={THREE.DoubleSide} />
              </mesh>
              <mesh
                ref={earRRef}
                geometry={bunnyEarGeo ?? undefined}
                position={[0.072, 0.13, 0.02]}
                rotation={[-0.15, -0.16, -0.16]}
                castShadow>
                <meshStandardMaterial color="#ffffff" roughness={0.72} side={THREE.DoubleSide} />
              </mesh>
              {([-1, 1] as const).map((side) => (
                <mesh
                  key={`binner_${side}`}
                  geometry={bunnyEarGeo ?? undefined}
                  position={[side * 0.072, 0.15, 0.012]}
                  rotation={[-0.15, -side * 0.16, -side * 0.16]}
                  scale={[0.66, 0.78, 0.8]}>
                  <meshStandardMaterial color="#fbcfe8" roughness={0.62} side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
          </group>
        )}
      </group>

      {showLabels && (
        <Html position={[0, 2.05, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-rose-950/90 border border-pink-300 text-[10px] font-black text-pink-100 whitespace-nowrap pointer-events-none select-none shadow">
            {label} {isUsed ? '✓' : usingTouch ? '🐾' : '(E/K!)'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const StageAnimalsLayer = React.memo(function StageAnimalsLayer({
  animals,
  lang,
  isPaused,
  showLabels,
  usingTouch = false,
  nearAnimalId,
  usedIds,
}: {
  animals: StageAnimalSpec[];
  lang: Lang;
  isPaused: boolean;
  showLabels: boolean;
  usingTouch?: boolean;
  nearAnimalId?: string | null;
  usedIds: string[];
}) {
  if (!animals.length) return null;
  return (
    <group>
      {animals.map((a) => (
        <SingleAnimalCompanion
          key={a.id}
          spec={a}
          lang={lang}
          isPaused={isPaused}
          showLabels={showLabels && nearAnimalId === a.id}
          usingTouch={usingTouch}
          isUsed={usedIds.includes(a.id)}
        />
      ))}
    </group>
  );
});
