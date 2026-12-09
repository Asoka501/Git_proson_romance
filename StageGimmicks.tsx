/**
 * P1 World Craftsmanship Unification — High-Detail PBR 3D Stage Gimmicks (Nights 1–20)
 * + Themed Background Perimeter Press Vehicles + Street-Art Graffiti Mural!
 *
 * Every single gimmick across all 20 Nights now uses grounded contact shadows,
 * procedural PBR surfaces (wood, brushed duct_metal, caution_header, slatted crate),
 * multi-part brass/chrome/glass hardware & lively thematic animations!
 */
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {getPropPbrSet} from './engine/pbrMaterialFactory';
import {
  getGraffitiMuralTexture,
  getNewsprintWebTexture,
  getVendingMachineDisplayTexture,
} from './engine/propAssets';
import type {Lang, SecurityCameraSpec, StageGimmickSpec} from './types';

const SingleGimmickMesh = React.memo(function SingleGimmickMesh({
  spec,
  lang,
  isPaused,
  showLabels,
  usingTouch,
  isUsed,
  conveyorsReversed,
  shutterActive,
  steamActive,
}: {
  spec: StageGimmickSpec;
  lang: Lang;
  isPaused: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  isUsed: boolean;
  conveyorsReversed: boolean;
  shutterActive: boolean;
  steamActive: boolean;
}) {
  const animRef = useRef<THREE.Group>(null);
  const anim2Ref = useRef<THREE.Group>(null);
  const roller1Ref = useRef<THREE.Mesh>(null);
  const roller2Ref = useRef<THREE.Mesh>(null);
  const cautionPbr = useMemo(() => getPropPbrSet('caution_header'), []);
  const woodPbr = useMemo(() => getPropPbrSet('wood'), []);
  const ductMetalPbr = useMemo(() => getPropPbrSet('duct_metal'), []);
  const cratePbr = useMemo(() => getPropPbrSet('crate'), []);
  const vendingTex = useMemo(
    () => (spec.kind === 'aroma_lure' ? getVendingMachineDisplayTexture() : null),
    [spec.kind],
  );
  const newsprintTex = useMemo(
    () => (spec.kind === 'printing_press' ? getNewsprintWebTexture() : null),
    [spec.kind],
  );
  const rawLabel = lang === 'en' ? spec.labelEn : spec.labelJa;
  const label = usingTouch
    ? rawLabel.replace(/\s*\(Space\)/gi, '').replace(/\s*\(E\/K!?\)/gi, '')
    : rawLabel;
  const col = spec.color || '#38bdf8';

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (animRef.current) {
      if (
        spec.kind === 'revolving_door' ||
        spec.kind === 'rotating_stage' ||
        spec.kind === 'wind_fan' ||
        spec.kind === 'sakura_whirlwind'
      ) {
        animRef.current.rotation.y =
          t *
          (spec.kind === 'rotating_stage'
            ? 0.55
            : spec.kind === 'wind_fan'
              ? 5.4
              : spec.kind === 'sakura_whirlwind'
                ? 2.2
                : 1.15);
      } else if (spec.kind === 'hydraulic_lift') {
        animRef.current.position.y = 0.24 + (Math.sin(t * 1.4) + 1) * 0.42;
      } else if (spec.kind === 'aerial_zip') {
        animRef.current.rotation.z = Math.sin(t * 2.2) * 0.1;
      } else if (spec.kind === 'bell_clock') {
        animRef.current.rotation.z = Math.sin(t * 1.8) * 0.18;
      } else if (spec.kind === 'spotlight_zone') {
        animRef.current.position.x = Math.sin(t * 0.9) * 2.4;
      } else if (spec.kind === 'teleporter' || spec.kind === 'magic_door') {
        animRef.current.rotation.y = t * 1.85;
      } else if (spec.kind === 'wishing_fountain' || spec.kind === 'spa_heal') {
        animRef.current.position.y = 0.62 + Math.sin(t * 3.4) * 0.08;
        animRef.current.rotation.y = t * 1.5;
      } else if (spec.kind === 'pedal_gen') {
        animRef.current.rotation.z = -t * 5.2;
      } else if (spec.kind === 'hourglass_switch') {
        animRef.current.rotation.y = t * 0.85;
      } else if (spec.kind === 'mirror_flash') {
        animRef.current.rotation.y = Math.sin(t * 1.2) * 0.48;
      } else if (spec.kind === 'antenna_tower') {
        animRef.current.rotation.y = t * 1.1;
      }
    }
    if (anim2Ref.current) {
      if (spec.kind === 'teleporter') {
        anim2Ref.current.rotation.y = -t * 2.6;
        anim2Ref.current.rotation.x = Math.sin(t * 1.7) * 0.28;
      } else if (spec.kind === 'steam_vent') {
        anim2Ref.current.position.y = 0.7 + ((t * 1.1) % 1.2);
        const s = 0.85 + ((t * 1.1) % 1.2) * 0.45;
        anim2Ref.current.scale.set(s, s, s);
      }
    }
    if (spec.kind === 'printing_press') {
      if (roller1Ref.current) roller1Ref.current.rotation.z = -t * 3.4;
      if (roller2Ref.current) roller2Ref.current.rotation.z = t * 4.8;
    }
  });

  if (spec.kind === 'breakable_crate' && isUsed) {
    return (
      <group position={[spec.x, 0.05, spec.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0.3]}>
          <planeGeometry args={[1.4, 0.28]} />
          <meshStandardMaterial color="#78350f" />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, -0.5]}>
          <planeGeometry args={[1.2, 0.24]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[spec.x, 0, spec.z]}>
      {/* Proximity-only subtle interaction cue (ZERO always-on debug trigger rings!) */}
      {showLabels && !isUsed && (
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.08, 1.18, 28]} />
          <meshBasicMaterial
            color={col}
            transparent
            opacity={0.48}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* === 1. GRAND HOTEL BRASS & TEMPERED-GLASS REVOLVING DOOR === */}
      {spec.kind === 'revolving_door' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.5, 24]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
          </mesh>
          {/* Brass Floor Track Ring & Upper Drum Canopy */}
          <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.32, 0.06, 8, 28]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 2.34, 0]} castShadow>
            <cylinderGeometry args={[1.42, 1.38, 0.24, 24]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.3} />
          </mesh>
          <mesh position={[0, 2.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.36, 0.05, 8, 28]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* 4-Wing Rotating Brass-Framed Tempered Glass Blades + Push Bars */}
          <group ref={animRef} position={[0, 1.14, 0]}>
            {[0, Math.PI / 2].map((rot, idx) => (
              <group key={idx} rotation={[0, rot, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[2.46, 2.08, 0.06]} />
                  <meshPhysicalMaterial
                    color="#bae6fd"
                    transparent
                    opacity={0.46}
                    roughness={0.08}
                    metalness={0.15}
                    clearcoat={1.0}
                  />
                </mesh>
                {/* Brass Perimeter Frame Rails & Horizontal Push Bars */}
                <mesh position={[0, 1.02, 0]}>
                  <boxGeometry args={[2.52, 0.09, 0.1]} />
                  <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh position={[0, -1.02, 0]}>
                  <boxGeometry args={[2.52, 0.12, 0.1]} />
                  <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.06, 0.07]}>
                  <boxGeometry args={[2.3, 0.06, 0.04]} />
                  <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.16} />
                </mesh>
                <mesh position={[0, -0.06, -0.07]}>
                  <boxGeometry args={[2.3, 0.06, 0.04]} />
                  <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.16} />
                </mesh>
              </group>
            ))}
            <mesh>
              <cylinderGeometry args={[0.16, 0.18, 2.24, 16]} />
              <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 2. INDUSTRIAL SCISSOR-JACK HYDRAULIC LIFT PLATFORM === */}
      {spec.kind === 'hydraulic_lift' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.5, 2.5]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          {/* Steel Floor Anchor Frame */}
          <mesh position={[0, 0.06, 0]} receiveShadow>
            <boxGeometry args={[2.38, 0.12, 2.38]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.38} />
          </mesh>
          <group ref={animRef} position={[0, 0.24, 0]}>
            {/* Diamond-Plate Deck + Caution-Chevron Safety Apron */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[2.28, 0.22, 2.28]} />
              <meshStandardMaterial
                map={cautionPbr.map}
                normalMap={cautionPbr.normalMap}
                roughness={0.44}
                metalness={0.45}
              />
            </mesh>
            <mesh position={[0, 0.12, 0]} receiveShadow>
              <boxGeometry args={[2.12, 0.04, 2.12]} />
              <meshStandardMaterial
                map={ductMetalPbr.map}
                normalMap={ductMetalPbr.normalMap}
                color="#64748b"
                metalness={0.78}
                roughness={0.32}
              />
            </mesh>
            {/* 4 Corner Steel Guard Bollards */}
            {[
              [-0.98, -0.98],
              [0.98, -0.98],
              [-0.98, 0.98],
              [0.98, 0.98],
            ].map(([bx, bz], bi) => (
              <group key={bi} position={[bx, 0.34, bz]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.055, 0.06, 0.44, 10]} />
                  <meshStandardMaterial color="#eab308" metalness={0.65} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.65} />
                </mesh>
              </group>
            ))}
            {/* Twin Telescoping Chrome Hydraulic Pistons + Cross-Braces */}
            {[-0.58, 0.58].map((px, pi) => (
              <mesh key={pi} position={[px, -0.58, 0]}>
                <cylinderGeometry args={[0.16, 0.22, 1.1, 12]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
              </mesh>
            ))}
            <mesh position={[0, -0.54, 0]} rotation={[0, 0, 0.55]}>
              <boxGeometry args={[1.6, 0.1, 0.14]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.54, 0]} rotation={[0, 0, -0.55]}>
              <boxGeometry args={[1.6, 0.1, 0.14]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 3. HIGH-DETAIL INDUSTRIAL CONVEYOR REVERSAL LEVER CONSOLE === */}
      {spec.kind === 'conveyor_lever' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.05, 0.95]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.88, 0.16, 0.76]} />
            <meshStandardMaterial color="#0f172a" metalness={0.72} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.76, 0.72, 0.62]} />
            <meshStandardMaterial
              map={ductMetalPbr.map}
              normalMap={ductMetalPbr.normalMap}
              color="#475569"
              metalness={0.68}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, 0.68, 0.32]}>
            <boxGeometry args={[0.62, 0.16, 0.04]} />
            <meshStandardMaterial map={cautionPbr.map} roughness={0.45} />
          </mesh>
          <mesh position={[-0.18, 0.45, 0.32]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={conveyorsReversed ? 0.1 : 1.4}
            />
          </mesh>
          <mesh position={[0.18, 0.45, 0.32]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial
              color="#f43f5e"
              emissive="#f43f5e"
              emissiveIntensity={conveyorsReversed ? 1.4 : 0.1}
            />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[0.56, 0.1, 0.14]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.28} />
          </mesh>
          <group
            position={[0, 0.92, 0]}
            rotation={[0, 0, conveyorsReversed ? -0.52 : 0.52]}>
            <mesh position={[0, 0.34, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.052, 0.68, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.068, 0.068, 0.36, 12]} />
              <meshStandardMaterial
                color={conveyorsReversed ? '#f43f5e' : '#22c55e'}
                emissive={conveyorsReversed ? '#e11d48' : '#16a34a'}
                emissiveIntensity={0.65}
                roughness={0.3}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* === 4. SCI-FI QUANTUM WARP TELEPORTER PAD === */}
      {spec.kind === 'teleporter' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.38, 22]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.15, 1.28, 0.2, 8]} />
            <meshStandardMaterial
              map={ductMetalPbr.map}
              color="#1e1b4b"
              metalness={0.78}
              roughness={0.28}
            />
          </mesh>
          {/* Glowing Quantum Pad Core */}
          <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.88, 24]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.65} />
          </mesh>
          {/* 4 Perimeter Emitter Pylons */}
          {[0, 1, 2, 3].map((pi) => {
            const ang = (pi / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <group key={pi} position={[Math.cos(ang) * 1.05, 0.56, Math.sin(ang) * 1.05]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.08, 0.11, 0.88, 8]} />
                  <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.26} />
                </mesh>
                <mesh position={[0, 0.48, 0]}>
                  <octahedronGeometry args={[0.1, 0]} />
                  <meshStandardMaterial color="#67e8f9" emissive="#06b6d4" emissiveIntensity={1.5} />
                </mesh>
              </group>
            );
          })}
          {/* Counter-Rotating Gyroscopic Energy Rings */}
          <group ref={animRef} position={[0, 1.05, 0]}>
            <mesh>
              <torusGeometry args={[0.84, 0.065, 10, 26]} />
              <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.4} />
            </mesh>
          </group>
          <group ref={anim2Ref} position={[0, 1.05, 0]}>
            <mesh rotation={[Math.PI / 3, 0, 0]}>
              <torusGeometry args={[0.62, 0.045, 8, 24]} />
              <meshStandardMaterial color="#e879f9" emissive="#c026d3" emissiveIntensity={1.2} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 5. EXPRESS BRASS LUGGAGE & PRESS MAIL TROLLEY === */}
      {(spec.kind === 'rail_trolley' || spec.kind === 'mail_belt') && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.85, 1.25]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          {/* 4 Cast-Iron Caster Wheels */}
          {[
            [-0.58, -0.38],
            [0.58, -0.38],
            [-0.58, 0.38],
            [0.58, 0.38],
          ].map(([wx, wz], wi) => (
            <mesh key={wi} position={[wx, 0.14, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 0.1, 14]} />
              <meshStandardMaterial color="#0f172a" roughness={0.75} />
            </mesh>
          ))}
          {/* Velvet-Lined Platform Deck with Brass Bumper Guard */}
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 0.14, 1.04]} />
            <meshStandardMaterial color="#9f1239" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <boxGeometry args={[1.7, 0.06, 1.1]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Arched Tubular Brass Bellman Cage Frame */}
          {[-0.74, 0.74].map((rx, ri) => (
            <group key={ri} position={[rx, 0.92, 0]}>
              <mesh position={[0, 0, -0.44]} castShadow>
                <cylinderGeometry args={[0.032, 0.032, 1.15, 8]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.44]} castShadow>
                <cylinderGeometry args={[0.032, 0.032, 1.15, 8]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.032, 0.032, 0.92, 8]} />
                <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
              </mesh>
            </group>
          ))}
          {/* Stacked Vintage Leather Suitcases & Crimson Press Mailbag! */}
          <mesh position={[-0.24, 0.62, 0]} castShadow>
            <boxGeometry args={[0.82, 0.44, 0.66]} />
            <meshStandardMaterial
              map={woodPbr.map}
              color="#78350f"
              roughness={0.55}
            />
          </mesh>
          <mesh position={[-0.22, 0.96, 0.04]} rotation={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.62, 0.24, 0.48]} />
            <meshStandardMaterial color={col} roughness={0.42} />
          </mesh>
          <mesh position={[0.42, 0.68, 0]} scale={[0.75, 1.05, 0.85]} castShadow>
            <sphereGeometry args={[0.32, 14, 12]} />
            <meshStandardMaterial color="#f5ebd6" roughness={0.86} />
          </mesh>
        </group>
      )}

      {/* === 6. SCULPTED CRYSTALLINE GLACIER ICE-SLIDE RAMP === */}
      {spec.kind === 'ice_slide' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.2, 3.6]} />
            <meshBasicMaterial color="#0c4a6e" transparent opacity={0.32} depthWrite={false} />
          </mesh>
          {/* Translucent Sculpted Ice Ramp Deck */}
          <mesh position={[0, 0.22, 0]} rotation={[0.14, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.82, 0.22, 3.3]} />
            <meshPhysicalMaterial
              color="#bae6fd"
              emissive="#38bdf8"
              emissiveIntensity={0.32}
              roughness={0.08}
              clearcoat={1.0}
              clearcoatRoughness={0.05}
              transparent
              opacity={0.88}
            />
          </mesh>
          {/* Twin Carved Frosted Side Curbs + Glowing Glacier Crystals */}
          {[-0.96, 0.96].map((sx, si) => (
            <group key={si} position={[sx, 0.28, 0]} rotation={[0.14, 0, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.18, 0.34, 3.35]} />
                <meshStandardMaterial color="#e0f2fe" roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.34, -1.1]} rotation={[0.1, 0, si === 0 ? 0.2 : -0.2]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshPhysicalMaterial
                  color="#7dd3fc"
                  emissive="#0ea5e9"
                  emissiveIntensity={0.55}
                  roughness={0.12}
                  clearcoat={1.0}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === 7. OVERHEAD PRESS ZIP-LINE PULLEY RIG === */}
      {spec.kind === 'aerial_zip' && (
        <group>
          {/* Overhead Tensioned Steel Cable Span */}
          <mesh position={[0, 3.02, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 5.2, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.22} />
          </mesh>
          <group position={[0, 2.9, 0]} ref={animRef}>
            {/* Twin Brass Pulley Sheaves riding cable */}
            {[-0.24, 0.24].map((px, pi) => (
              <mesh key={pi} position={[px, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.14, 0.14, 0.08, 14]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
              </mesh>
            ))}
            <mesh castShadow>
              <boxGeometry args={[0.78, 0.24, 0.28]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.72} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.68, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 1.32, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.82} />
            </mesh>
            {/* Ergonomic T-Bar Zip Handle with Red Grips */}
            <mesh position={[0, -1.36, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.74, 12]} />
              <meshStandardMaterial color="#dc2626" roughness={0.35} />
            </mesh>
            <mesh position={[0, -1.24, 0]}>
              <torusGeometry args={[0.16, 0.045, 8, 16]} />
              <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.8} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 8. GRAND BALLROOM VELVET TURNTABLE STAGE === */}
      {spec.kind === 'rotating_stage' && (
        <group>
          {/* Outer Stepped Gold Apron Curb & 8 Stage Footlights */}
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[2.76, 2.86, 0.1, 32]} />
            <meshStandardMaterial color="#1e1b4b" roughness={0.5} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((li) => {
            const ang = (li / 8) * Math.PI * 2;
            return (
              <mesh key={li} position={[Math.cos(ang) * 2.7, 0.14, Math.sin(ang) * 2.7]}>
                <sphereGeometry args={[0.08, 8, 8]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#facc15"
                  emissiveIntensity={1.2}
                />
              </mesh>
            );
          })}
          <group ref={animRef} position={[0, 0.12, 0]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[2.52, 2.58, 0.16, 32]} />
              <meshStandardMaterial
                map={woodPbr.map}
                color="#9f1239"
                roughness={0.42}
              />
            </mesh>
            <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[2.46, 0.06, 8, 32]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Star-Compass Golden Medallion Inlay */}
            {[0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].map((ang, ai) => (
              <mesh key={ai} position={[0, 0.095, 0]} rotation={[0, ang, 0]}>
                <boxGeometry args={[4.6, 0.025, 0.18]} />
                <meshStandardMaterial
                  color="#fde047"
                  emissive="#eab308"
                  emissiveIntensity={0.45}
                  metalness={0.85}
                />
              </mesh>
            ))}
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.56, 0.58, 0.04, 20]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 9. HIGH-DETAIL PRISON RIOT / CAUTION BARRICADE === */}
      {spec.kind === 'cushion_wall' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.95, 1.35]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          {[-1.08, 1.08].map((lx, i) => (
            <group key={i} position={[lx, 0, 0]}>
              <mesh position={[0, 0.72, -0.22]} rotation={[0.24, 0, 0]} castShadow>
                <boxGeometry args={[0.14, 1.5, 0.14]} />
                <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.72, 0.22]} rotation={[-0.24, 0, 0]} castShadow>
                <boxGeometry args={[0.14, 1.5, 0.14]} />
                <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[0.12, 0.1, 0.68]} />
                <meshStandardMaterial color="#1e293b" metalness={0.7} />
              </mesh>
            </group>
          ))}
          {[0.68, 1.24].map((py, pi) => (
            <mesh key={pi} position={[0, py, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.68, 0.34, 0.14]} />
              <meshStandardMaterial
                map={cautionPbr.map}
                normalMap={cautionPbr.normalMap}
                normalScale={cautionPbr.normalScale}
                roughness={0.48}
                metalness={0.35}
              />
            </mesh>
          ))}
          {[
            [-0.78, 0.16, 0.26, 0.12],
            [0.0, 0.16, 0.28, -0.08],
            [0.78, 0.16, 0.24, 0.14],
            [-0.38, 0.38, 0.24, -0.1],
            [0.4, 0.38, 0.22, 0.08],
          ].map(([sx, sy, sz, rot], si) => (
            <mesh
              key={si}
              position={[sx, sy, sz]}
              rotation={[0, rot, 0]}
              scale={[1.45, 0.56, 0.9]}
              castShadow
              receiveShadow>
              <sphereGeometry args={[0.28, 12, 10]} />
              <meshStandardMaterial color="#a89070" roughness={0.92} />
            </mesh>
          ))}
          {[-0.95, 0.95].map((bx, bi) => (
            <group key={bi} position={[bx, 1.54, 0]}>
              <mesh>
                <cylinderGeometry args={[0.09, 0.11, 0.12, 10]} />
                <meshStandardMaterial color="#18181b" metalness={0.75} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.14, 12]} />
                <meshStandardMaterial
                  color="#fbbf24"
                  emissive="#f59e0b"
                  emissiveIntensity={1.35}
                  roughness={0.18}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === 10. STACKED FLUFFY FUTON & QUILT HIDEOUT === */}
      {spec.kind === 'hide_prop' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.38, 22]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.2, 0]} scale={[1.18, 0.38, 1.05]} castShadow receiveShadow>
            <sphereGeometry args={[1.02, 18, 14]} />
            <meshPhysicalMaterial color="#f8fafc" roughness={0.86} sheen={0.35} />
          </mesh>
          <mesh
            position={[0.06, 0.54, -0.04]}
            rotation={[0.04, 0.35, -0.04]}
            scale={[1.05, 0.38, 0.95]}
            castShadow
            receiveShadow>
            <sphereGeometry args={[0.96, 18, 14]} />
            <meshPhysicalMaterial color={col} roughness={0.84} sheen={0.5} sheenColor="#ffffff" />
          </mesh>
          <mesh
            position={[-0.08, 0.86, 0.05]}
            rotation={[-0.05, -0.28, 0.06]}
            scale={[0.94, 0.36, 0.86]}
            castShadow
            receiveShadow>
            <sphereGeometry args={[0.86, 18, 14]} />
            <meshPhysicalMaterial color="#fbcfe8" roughness={0.86} sheen={0.5} sheenColor="#ffffff" />
          </mesh>
          <mesh position={[0.78, 0.34, 0.42]} rotation={[Math.PI / 2, 0.32, 0.65]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.95, 16]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.85} />
          </mesh>
          <mesh position={[-0.24, 1.18, -0.08]} rotation={[0.18, 0.42, -0.15]} scale={[1.25, 0.52, 0.88]} castShadow>
            <sphereGeometry args={[0.34, 14, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.85} />
          </mesh>
          <mesh position={[0.24, 1.14, 0.12]} rotation={[-0.14, -0.35, 0.2]} scale={[1.2, 0.5, 0.85]} castShadow>
            <sphereGeometry args={[0.32, 14, 12]} />
            <meshStandardMaterial color="#fef08a" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* === 11. SHIMMERING WATER PUDDLE + YELLOW "WET FLOOR" A-FRAME SIGN === */}
      {spec.kind === 'puddle_creak' && (
        <group>
          <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.38, 22]} />
            <meshPhysicalMaterial
              color="#38bdf8"
              transparent
              opacity={0.58}
              roughness={0.05}
              metalness={0.35}
              clearcoat={1.0}
            />
          </mesh>
          <mesh position={[0.2, 0.032, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 0.78, 20]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.45} depthWrite={false} />
          </mesh>
          {/* Classic Yellow Folding "WET FLOOR" Caution Cone Sign on Puddle Edge */}
          <group position={[0.92, 0, -0.68]} rotation={[0, -0.5, 0]}>
            <mesh position={[0, 0.34, -0.12]} rotation={[0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.34, 0.68, 0.04]} />
              <meshStandardMaterial color="#facc15" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.34, 0.12]} rotation={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[0.34, 0.68, 0.04]} />
              <meshStandardMaterial color="#facc15" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.36, 0.15]} rotation={[-0.22, 0, 0]}>
              <boxGeometry args={[0.18, 0.18, 0.01]} />
              <meshBasicMaterial color="#dc2626" />
            </mesh>
          </group>
        </group>
      )}

      {/* === 12. CAST-IRON BRASS PRESSURE STEAM GRATE & RISING VAPOR === */}
      {spec.kind === 'steam_vent' && (
        <group>
          <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.72, 0.82, 0.18, 16]} />
            <meshStandardMaterial
              map={ductMetalPbr.map}
              color="#475569"
              metalness={0.82}
              roughness={0.32}
            />
          </mesh>
          {[-0.36, -0.12, 0.12, 0.36].map((gz, gi) => (
            <mesh key={gi} position={[0, 0.19, gz]}>
              <boxGeometry args={[1.1, 0.04, 0.07]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
            </mesh>
          ))}
          <mesh position={[0.78, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.1, 0.1, 0.38, 10]} />
            <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.26} />
          </mesh>
          {steamActive && (
            <group ref={anim2Ref} position={[0, 1.1, 0]}>
              <mesh>
                <sphereGeometry args={[1.15, 14, 12]} />
                <meshStandardMaterial color="#f1f5f9" transparent opacity={0.44} depthWrite={false} />
              </mesh>
              <mesh position={[0.45, 0.45, 0.25]}>
                <sphereGeometry args={[0.78, 12, 10]} />
                <meshStandardMaterial color="#e2e8f0" transparent opacity={0.36} depthWrite={false} />
              </mesh>
              <mesh position={[-0.42, 0.32, -0.3]}>
                <sphereGeometry args={[0.82, 12, 10]} />
                <meshStandardMaterial color="#e2e8f0" transparent opacity={0.36} depthWrite={false} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* === 13. ORNATE CARVED ARCANE PORTAL ARCHWAY === */}
      {spec.kind === 'magic_door' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.1, 1.0]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          {/* Twin Carved Obsidian & Gold Side Pillars + Arch Header */}
          {[-0.78, 0.78].map((px, pi) => (
            <group key={pi} position={[px, 1.25, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.3, 2.5, 0.34]} />
                <meshStandardMaterial color="#3b0764" metalness={0.5} roughness={0.35} />
              </mesh>
              <mesh position={[0, 1.26, 0]}>
                <boxGeometry args={[0.38, 0.14, 0.42]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 2.58, 0]} castShadow>
            <boxGeometry args={[2.06, 0.3, 0.42]} />
            <meshStandardMaterial color="#4c1d95" metalness={0.55} roughness={0.3} />
          </mesh>
          {/* Shimmering Arcane Portal Veil */}
          <mesh position={[0, 1.26, 0]}>
            <planeGeometry args={[1.28, 2.38]} />
            <meshStandardMaterial
              color="#c026d3"
              emissive="#a855f7"
              emissiveIntensity={0.85}
              transparent
              opacity={0.62}
              side={THREE.DoubleSide}
            />
          </mesh>
          <group ref={animRef} position={[0, 1.32, 0]}>
            <mesh>
              <octahedronGeometry args={[0.42, 0]} />
              <meshPhysicalMaterial
                color="#f0abfc"
                emissive="#d946ef"
                emissiveIntensity={1.2}
                roughness={0.12}
                clearcoat={1.0}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* === 14. INDUSTRIAL PIPE RISER & SPOKED CRIMSON HANDWHEEL VALVE === */}
      {spec.kind === 'wet_slip_valve' && (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.42, 0.16, 14]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 0.82, 14]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.14, 0.14, 0.64, 12]} />
            <meshStandardMaterial color="#b45309" metalness={0.82} roughness={0.24} />
          </mesh>
          {/* Crimson 4-Spoke Industrial Wheel */}
          <group position={[0, 1.04, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.34, 0.055, 10, 20]} />
              <meshStandardMaterial color="#dc2626" roughness={0.32} metalness={0.4} />
            </mesh>
            {[0, Math.PI / 2].map((ang, ai) => (
              <mesh key={ai} rotation={[0, ang, 0]}>
                <boxGeometry args={[0.64, 0.05, 0.055]} />
                <meshStandardMaterial color="#dc2626" roughness={0.32} />
              </mesh>
            ))}
            <mesh>
              <cylinderGeometry args={[0.09, 0.09, 0.12, 12]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 15. GILDED BAROQUE ORNATE FULL-LENGTH VANITY MIRROR === */}
      {spec.kind === 'mirror_wall' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.8, 0.7]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[2.76, 0.2, 0.42]} />
            <meshStandardMaterial color="#451a03" roughness={0.55} />
          </mesh>
          {/* Ornate Gold Frame */}
          <mesh position={[0, 1.32, 0]} castShadow>
            <boxGeometry args={[2.68, 2.36, 0.18]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Mirror-Polished Silver Glass */}
          <mesh position={[0, 1.32, 0.095]}>
            <planeGeometry args={[2.32, 2.02]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              metalness={0.96}
              roughness={0.04}
              clearcoat={1.0}
              emissive="#38bdf8"
              emissiveIntensity={0.2}
            />
          </mesh>
          <mesh position={[0, 1.32, -0.095]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[2.32, 2.02]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              metalness={0.96}
              roughness={0.04}
              clearcoat={1.0}
              emissive="#38bdf8"
              emissiveIntensity={0.2}
            />
          </mesh>
          {/* Crown Ornament Crest */}
          <mesh position={[0, 2.58, 0]}>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.16} />
          </mesh>
        </group>
      )}

      {/* === 16. ARMORED SECURITY BLAST-SHUTTER CONTROL PEDESTAL === */}
      {spec.kind === 'shutter_button' && (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.84, 0.16, 0.84]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[0.64, 0.96, 0.64]} />
            <meshStandardMaterial
              map={ductMetalPbr.map}
              normalMap={ductMetalPbr.normalMap}
              color="#334155"
              metalness={0.72}
              roughness={0.34}
            />
          </mesh>
          <mesh position={[0, 0.96, 0.33]}>
            <boxGeometry args={[0.56, 0.16, 0.03]} />
            <meshStandardMaterial map={cautionPbr.map} roughness={0.44} />
          </mesh>
          {/* Illuminated Mushroom Emergency Dome Button */}
          <mesh position={[0, 1.14, 0]}>
            <cylinderGeometry args={[0.26, 0.28, 0.08, 16]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial
              color={shutterActive ? '#22c55e' : '#ef4444'}
              emissive={shutterActive ? '#16a34a' : '#dc2626'}
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
          {/* Deployed Heavy Corrugated Blast Shutter Gate */}
          {shutterActive && (
            <group position={[0, 1.35, -1.6]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[4.5, 2.7, 0.24]} />
                <meshStandardMaterial
                  map={ductMetalPbr.map}
                  normalMap={ductMetalPbr.normalMap}
                  color="#991b1b"
                  metalness={0.72}
                  roughness={0.34}
                />
              </mesh>
              <mesh position={[0, -1.08, 0.13]}>
                <boxGeometry args={[4.52, 0.34, 0.04]} />
                <meshStandardMaterial map={cautionPbr.map} roughness={0.45} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* === 17. SLATTED BREAKABLE CARGO CRATE === */}
      {spec.kind === 'breakable_crate' && !isUsed && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.95, 1.95]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 0.16, 1.7]} />
            <meshStandardMaterial color="#78350f" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.52, 1.38, 1.52]} />
            <meshStandardMaterial
              map={cratePbr.map}
              normalMap={cratePbr.normalMap}
              normalScale={cratePbr.normalScale}
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <boxGeometry args={[1.58, 0.16, 1.58]} />
            <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.36} />
          </mesh>
          <mesh position={[0, 1.56, 0]} castShadow>
            <boxGeometry args={[1.58, 0.08, 1.58]} />
            <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* === 18. IRON-BOUND OAK HINGED FLOOR TRAPDOOR === */}
      {spec.kind === 'trapdoor' && (
        <group>
          <mesh position={[0, 0.04, 0]} receiveShadow>
            <boxGeometry args={[2.18, 0.08, 2.18]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <boxGeometry args={[1.94, 0.06, 1.94]} />
            <meshStandardMaterial
              map={woodPbr.map}
              normalMap={woodPbr.normalMap}
              color="#78350f"
              roughness={0.72}
            />
          </mesh>
          {/* Twin Wrought-Iron Strap Hinges + Heavy Brass Pull Ring */}
          {[-0.58, 0.58].map((hx, hi) => (
            <mesh key={hi} position={[hx, 0.12, -0.58]}>
              <boxGeometry args={[0.16, 0.03, 0.72]} />
              <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0, 0.13, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.14, 0.03, 8, 16]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* === 19. CLASSICAL MARBLE MUSEUM STATUE PEDESTAL + VELVET STANCHIONS === */}
      {spec.kind === 'statue_pose' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.9, 1.9]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.56, 0.24, 1.56]} />
            <meshStandardMaterial color="#e7e5e4" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.28, 0.4, 1.28]} />
            <meshStandardMaterial color="#f5f5f4" roughness={0.34} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <boxGeometry args={[1.38, 0.08, 1.38]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
          </mesh>
          {/* Classical Brass Plaque */}
          <mesh position={[0, 0.44, 0.65]}>
            <boxGeometry args={[0.56, 0.18, 0.03]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* Twin Brass Velvet-Rope Stanchions */}
          {[-0.95, 0.95].map((sx, si) => (
            <group key={si} position={[sx, 0, 0.85]}>
              <mesh position={[0, 0.42, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.04, 0.84, 10]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.86, 0]}>
                <sphereGeometry args={[0.065, 10, 8]} />
                <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.16} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === 20. CLUSTERED JAGGED GLACIAL STALACTITE ICICLES === */}
      {spec.kind === 'icicle_drop' && (
        <group>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.68, 0.92, 22]} />
            <meshBasicMaterial color="#7dd3fc" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <group position={[0, 2.7, 0]}>
            {[
              [0, 0, 0, 0.42, 1.55],
              [-0.32, 0.18, 0.18, 0.24, 1.05],
              [0.3, 0.22, -0.15, 0.22, 0.95],
              [0.12, 0.26, 0.3, 0.18, 0.8],
            ].map(([ix, iy, iz, ir, ih], ii) => (
              <mesh key={ii} position={[ix, iy, iz]} rotation={[Math.PI, ii * 0.7, 0]} castShadow>
                <coneGeometry args={[ir, ih, 6]} />
                <meshPhysicalMaterial
                  color="#e0f2fe"
                  emissive="#38bdf8"
                  emissiveIntensity={0.55}
                  roughness={0.08}
                  clearcoat={1.0}
                  transparent
                  opacity={0.86}
                />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* === 21. ORNATE GILDED TREASURE VAULT === */}
      {spec.kind === 'secret_vault' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.85, 1.5]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.64, 1.44, 1.24]} />
            <meshStandardMaterial
              color={isUsed ? '#475569' : '#b45309'}
              metalness={0.82}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[0, 0.72, 0.63]}>
            <boxGeometry args={[1.38, 1.18, 0.05]} />
            <meshStandardMaterial color={isUsed ? '#1e293b' : '#f59e0b'} metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.72, 0.68]}>
            <torusGeometry args={[0.26, 0.04, 8, 18]} />
            <meshStandardMaterial color="#fef08a" metalness={0.92} roughness={0.16} />
          </mesh>
          {!isUsed && (
            <mesh position={[0, 1.72, 0]}>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.35} />
            </mesh>
          )}
        </group>
      )}

      {/* === 22. RECESSED LASER / MOTION FLOOR SENSOR PAD === */}
      {spec.kind === 'sensor_light' && (
        <group>
          <mesh position={[0, 0.035, 0]} receiveShadow>
            <boxGeometry args={[1.95, 0.07, 1.95]} />
            <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.62, 1.62]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#facc15"
              emissiveIntensity={0.62}
              roughness={0.2}
            />
          </mesh>
          {[
            [-0.86, -0.86],
            [0.86, -0.86],
            [-0.86, 0.86],
            [0.86, 0.86],
          ].map(([cx, cz], ci) => (
            <mesh key={ci} position={[cx, 0.1, cz]}>
              <sphereGeometry args={[0.07, 8, 8]} />
              <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={1.2} />
            </mesh>
          ))}
        </group>
      )}

      {/* === 23. LUXURY RECEPTION CALL-BELL STAND === */}
      {spec.kind === 'call_bell' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.74, 20]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.56, 0.64, 0.2, 16]} />
            <meshStandardMaterial color="#451a03" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.5, 0.72, 16]} />
            <meshStandardMaterial map={woodPbr.map} normalMap={woodPbr.normalMap} color="#7c3a27" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.92, 0]} castShadow>
            <cylinderGeometry args={[0.48, 0.46, 0.07, 18]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.97, 0]}>
            <cylinderGeometry args={[0.42, 0.44, 0.05, 18]} />
            <meshStandardMaterial color="#9f1239" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.02, 0]}>
            <cylinderGeometry args={[0.31, 0.34, 0.06, 20]} />
            <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 1.04, 0]} castShadow>
            <sphereGeometry args={[0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshPhysicalMaterial color="#facc15" metalness={0.94} roughness={0.12} clearcoat={0.75} />
          </mesh>
          <mesh position={[0, 1.33, 0]}>
            <cylinderGeometry args={[0.045, 0.055, 0.06, 12]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.92} roughness={0.14} />
          </mesh>
          <mesh position={[0, 1.37, 0]}>
            <cylinderGeometry args={[0.08, 0.075, 0.03, 14]} />
            <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.45} metalness={0.9} roughness={0.15} />
          </mesh>
        </group>
      )}

      {/* === 24. OBSERVATION TOWER COIN-OPERATED DUAL BINOCULARS === */}
      {spec.kind === 'binocular_point' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.58, 18]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.46, 0.16, 16]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.12, 1.18, 14]} />
            <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0.16, 0.92, 0]} castShadow>
            <boxGeometry args={[0.18, 0.26, 0.16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
          </mesh>
          <group position={[0, 1.38, -0.06]}>
            <mesh position={[0, -0.05, 0]}>
              <boxGeometry args={[0.36, 0.08, 0.14]} />
              <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
            </mesh>
            {[-0.12, 0.12].map((bx, bi) => (
              <group key={bi} position={[bx, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.085, 0.105, 0.52, 16]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.26} />
                </mesh>
                <mesh position={[0, -0.27, 0]}>
                  <cylinderGeometry args={[0.095, 0.095, 0.04, 16]} />
                  <meshPhysicalMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.4} roughness={0.08} clearcoat={1} />
                </mesh>
                <mesh position={[0, 0.27, 0]}>
                  <cylinderGeometry args={[0.062, 0.068, 0.06, 12]} />
                  <meshStandardMaterial color="#09090b" roughness={0.85} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0.08, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.036, 0.036, 0.14, 12]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 25. CAGED INDUSTRIAL TURBINE BLOWER / SAKURA SHRINE WHIRLWIND === */}
      {(spec.kind === 'wind_fan' || spec.kind === 'sakura_whirlwind') && (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.18, 1.28, 0.2, 22]} />
            <meshStandardMaterial
              color={spec.kind === 'sakura_whirlwind' ? '#7c2d12' : '#1e293b'}
              metalness={spec.kind === 'sakura_whirlwind' ? 0.2 : 0.78}
              roughness={0.36}
            />
          </mesh>
          <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.14, 0.09, 10, 26]} />
            <meshStandardMaterial
              color={spec.kind === 'sakura_whirlwind' ? '#f472b6' : '#38bdf8'}
              emissive={spec.kind === 'sakura_whirlwind' ? '#ec4899' : '#0284c7'}
              emissiveIntensity={0.85}
            />
          </mesh>
          <group ref={animRef} position={[0, 0.28, 0]}>
            {[0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].map((ang, ai) => (
              <mesh key={ai} rotation={[0.22, ang, 0]}>
                <boxGeometry args={[2.0, 0.05, 0.24]} />
                <meshStandardMaterial
                  color={spec.kind === 'sakura_whirlwind' ? '#fbcfe8' : '#cbd5e1'}
                  metalness={spec.kind === 'sakura_whirlwind' ? 0.15 : 0.78}
                  roughness={0.3}
                />
              </mesh>
            ))}
            <mesh>
              <cylinderGeometry args={[0.24, 0.24, 0.16, 14]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 26. THEATRICAL OVERHEAD FOLLOW-SPOTLIGHT BEAM === */}
      {spec.kind === 'spotlight_zone' && (
        <group ref={animRef} position={[0, 0.04, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.88, 28]} />
            <meshBasicMaterial color="#fef08a" transparent opacity={0.38} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.76, 1.92, 28]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.72} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 2.8, 0]}>
            <cylinderGeometry args={[0.38, 1.85, 5.6, 20, 1, true]} />
            <meshBasicMaterial color="#fef08a" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* === 27. PLUSH RED CARPET RUNNER + 4 BRASS VELVET-ROPE STANCHIONS === */}
      {spec.kind === 'vip_carpet' && (
        <group>
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <boxGeometry args={[2.46, 0.05, 5.28]} />
            <meshStandardMaterial color="#eab308" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.045, 0]} receiveShadow>
            <boxGeometry args={[2.16, 0.05, 5.16]} />
            <meshStandardMaterial color="#be123c" emissive="#881337" emissiveIntensity={0.24} roughness={0.82} />
          </mesh>
          {[
            [-1.32, -2.1],
            [1.32, -2.1],
            [-1.32, 2.1],
            [1.32, 2.1],
          ].map(([sx, sz], si) => (
            <group key={si} position={[sx, 0, sz]}>
              <mesh position={[0, 0.44, 0]} castShadow>
                <cylinderGeometry args={[0.04, 0.045, 0.88, 10]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <sphereGeometry args={[0.075, 10, 8]} />
                <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.16} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === 28. RETRO ILLUMINATED 3x3 DISCO DANCE FLOOR MATRIX === */}
      {spec.kind === 'dance_tile' && (
        <group>
          <mesh position={[0, 0.035, 0]} receiveShadow>
            <boxGeometry args={[2.38, 0.07, 2.38]} />
            <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.28} />
          </mesh>
          {[-0.72, 0, 0.72].map((tx, xi) =>
            [-0.72, 0, 0.72].map((tz, zi) => {
              const palette = ['#ec4899', '#38bdf8', '#facc15', '#a855f7', '#34d399'];
              const tc = palette[(xi * 3 + zi) % palette.length];
              return (
                <mesh key={`${xi}_${zi}`} position={[tx, 0.078, tz]}>
                  <boxGeometry args={[0.64, 0.03, 0.64]} />
                  <meshStandardMaterial color={tc} emissive={tc} emissiveIntensity={0.85} roughness={0.15} />
                </mesh>
              );
            }),
          )}
        </group>
      )}

      {/* === 29. ILLUMINATED RETRO BEVERAGE VENDING MACHINE === */}
      {spec.kind === 'aroma_lure' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.55, 1.2]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.4} depthWrite={false} />
          </mesh>
          {[
            [-0.5, -0.34],
            [0.5, -0.34],
            [-0.5, 0.34],
            [0.5, 0.34],
          ].map(([fx, fz], fi) => (
            <mesh key={fi} position={[fx, 0.05, fz]}>
              <cylinderGeometry args={[0.06, 0.07, 0.1, 10]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, 1.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.24, 1.98, 0.88]} />
            <meshPhysicalMaterial color={col} roughness={0.28} metalness={0.18} clearcoat={0.55} clearcoatRoughness={0.22} />
          </mesh>
          <mesh position={[0, 1.08, 0.435]}>
            <boxGeometry args={[1.14, 1.86, 0.04]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[0, 1.86, 0.458]}>
            <boxGeometry args={[1.04, 0.22, 0.03]} />
            <meshStandardMaterial color="#fef9c3" emissive="#facc15" emissiveIntensity={0.85} roughness={0.15} />
          </mesh>
          <mesh position={[-0.1, 1.24, 0.46]}>
            <planeGeometry args={[0.82, 0.94]} />
            <meshStandardMaterial
              map={vendingTex ?? undefined}
              emissive="#ffffff"
              emissiveMap={vendingTex ?? undefined}
              emissiveIntensity={0.42}
              roughness={0.12}
            />
          </mesh>
          <group position={[0.42, 1.18, 0.465]}>
            <mesh>
              <boxGeometry args={[0.18, 0.62, 0.03]} />
              <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.18, 0.02]}>
              <boxGeometry args={[0.12, 0.08, 0.01]} />
              <meshBasicMaterial color="#4ade80" />
            </mesh>
            <mesh position={[0, 0.02, 0.02]}>
              <cylinderGeometry args={[0.032, 0.032, 0.02, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.14, 0.02]}>
              <boxGeometry args={[0.11, 0.05, 0.02]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
            </mesh>
          </group>
          <mesh position={[0, 0.44, 0.445]}>
            <boxGeometry args={[0.92, 0.34, 0.08]} />
            <meshStandardMaterial color="#09090b" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.52, 0.475]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.86, 0.16, 0.025]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[0.24, 0.08, 0.68]} rotation={[Math.PI / 2, 0, 0.45]} castShadow>
            <cylinderGeometry args={[0.062, 0.062, 0.18, 12]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.75} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* === 30. ORNATE BRASS & CRYSTAL GIANT TIME-CONTROL HOURGLASS === */}
      {spec.kind === 'hourglass_switch' && (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.64, 0.72, 0.16, 18]} />
            <meshStandardMaterial map={woodPbr.map} color="#5c2d16" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.56, 0]} castShadow>
            <cylinderGeometry args={[0.66, 0.64, 0.14, 18]} />
            <meshStandardMaterial map={woodPbr.map} color="#5c2d16" roughness={0.5} />
          </mesh>
          {[0, 1, 2].map((pi) => {
            const ang = (pi / 3) * Math.PI * 2;
            return (
              <mesh key={pi} position={[Math.cos(ang) * 0.54, 0.82, Math.sin(ang) * 0.54]} castShadow>
                <cylinderGeometry args={[0.045, 0.045, 1.38, 10]} />
                <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
              </mesh>
            );
          })}
          <group ref={animRef} position={[0, 0.82, 0]}>
            <mesh position={[0, -0.34, 0]}>
              <coneGeometry args={[0.42, 0.66, 16]} />
              <meshPhysicalMaterial
                color="#facc15"
                emissive="#eab308"
                emissiveIntensity={0.65}
                roughness={0.14}
                clearcoat={0.9}
              />
            </mesh>
            <mesh position={[0, 0.34, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.42, 0.66, 16]} />
              <meshPhysicalMaterial
                color="#7dd3fc"
                emissive="#0284c7"
                emissiveIntensity={0.75}
                roughness={0.1}
                clearcoat={1.0}
                transparent
                opacity={0.85}
              />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.04, 0.04, 0.3, 8]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          </group>
        </group>
      )}

      {/* === 31. RETRO-FUTURISTIC CYBER SECURITY HACK TERMINAL === */}
      {spec.kind === 'hack_terminal' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.38, 1.05]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.14, 0.96, 0.78]} />
            <meshStandardMaterial
              map={ductMetalPbr.map}
              color="#1e293b"
              metalness={0.75}
              roughness={0.32}
            />
          </mesh>
          {/* Slanted Backlit Mechanical Keyboard Deck */}
          <mesh position={[0, 0.98, 0.16]} rotation={[0.28, 0, 0]} castShadow>
            <boxGeometry args={[0.96, 0.08, 0.38]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Dual Angled Glowing Matrix CRT Security Monitor */}
          <mesh position={[0, 1.38, -0.1]} castShadow>
            <boxGeometry args={[1.04, 0.72, 0.56]} />
            <meshStandardMaterial color="#0f172a" metalness={0.72} roughness={0.32} />
          </mesh>
          <mesh position={[0, 1.38, 0.19]}>
            <planeGeometry args={[0.84, 0.52]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.85} roughness={0.18} />
          </mesh>
          <mesh position={[0, 1.38, -0.39]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.84, 0.52]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.85} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* === 32. TIERED CARVED STONE FOUNTAIN / HINOKI CYPRESS SPA TUB === */}
      {(spec.kind === 'wishing_fountain' || spec.kind === 'spa_heal') && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.68, 24]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.42, 1.54, 0.56, 22]} />
            <meshStandardMaterial
              map={spec.kind === 'spa_heal' ? woodPbr.map : undefined}
              color={spec.kind === 'spa_heal' ? '#b45309' : '#cbd5e1'}
              roughness={spec.kind === 'spa_heal' ? 0.62 : 0.48}
            />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.42, 0.09, 10, 26]} />
            <meshStandardMaterial
              color={spec.kind === 'spa_heal' ? '#78350f' : '#f1f5f9'}
              roughness={0.44}
            />
          </mesh>
          {/* Shimmering Mineral / Fountain Water Surface */}
          <mesh position={[0, 0.53, 0]}>
            <cylinderGeometry args={[1.3, 1.3, 0.08, 22]} />
            <meshPhysicalMaterial
              color={spec.kind === 'spa_heal' ? '#34d399' : '#38bdf8'}
              emissive={spec.kind === 'spa_heal' ? '#10b981' : '#0284c7'}
              emissiveIntensity={0.55}
              roughness={0.08}
              clearcoat={1.0}
              transparent
              opacity={0.84}
            />
          </mesh>
          {/* Central Carved Fountain Spire + Animated Crystal Jet */}
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.36, 0.6, 14]} />
            <meshStandardMaterial color={spec.kind === 'spa_heal' ? '#16a34a' : '#e2e8f0'} roughness={0.45} />
          </mesh>
          <group ref={animRef} position={[0, 0.95, 0]}>
            <mesh>
              <cylinderGeometry args={[0.14, 0.34, 0.78, 12]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.72} roughness={0.08} />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <sphereGeometry args={[0.22, 12, 10]} />
              <meshBasicMaterial color="#e0f2fe" transparent opacity={0.7} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 33. HAND-CRANKED COPPER DYNAMO GENERATOR === */}
      {spec.kind === 'pedal_gen' && (
        <group>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[1.3, 0.16, 0.96]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Copper Induction Coil Drum */}
          <mesh position={[-0.18, 0.56, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.72, 18]} />
            <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.24} />
          </mesh>
          {/* Spinning Brass Dynamo Flywheel */}
          <group ref={animRef} position={[0.34, 0.56, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.38, 0.05, 8, 20]} />
              <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
            </mesh>
            {[0, Math.PI / 2].map((ang, ai) => (
              <mesh key={ai} rotation={[ang, 0, 0]}>
                <boxGeometry args={[0.05, 0.72, 0.06]} />
                <meshStandardMaterial color="#facc15" metalness={0.88} />
              </mesh>
            ))}
          </group>
          <mesh position={[0, 1.12, 0]}>
            <octahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.2} />
          </mesh>
        </group>
      )}

      {/* === 34. LATTICE STEEL BROADCAST RADIO TOWER === */}
      {spec.kind === 'antenna_tower' && (
        <group>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[1.15, 0.2, 1.15]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
          {/* 4 Tapered Lattice Steel Truss Legs */}
          {[
            [-0.36, -0.36, -0.1, 0.1],
            [0.36, -0.36, -0.1, -0.1],
            [-0.36, 0.36, 0.1, 0.1],
            [0.36, 0.36, 0.1, -0.1],
          ].map(([lx, lz, rx, rz], li) => (
            <mesh key={li} position={[lx * 0.7, 1.45, lz * 0.7]} rotation={[rx, 0, rz]} castShadow>
              <cylinderGeometry args={[0.04, 0.06, 2.75, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.26} />
            </mesh>
          ))}
          {[0.8, 1.6, 2.3].map((ry, ri) => (
            <mesh key={ri} position={[0, ry, 0]}>
              <boxGeometry args={[0.92 - ri * 0.2, 0.07, 0.92 - ri * 0.2]} />
              <meshStandardMaterial color="#475569" metalness={0.78} />
            </mesh>
          ))}
          {/* Rotating Parabolic Broadcast Dish & Strobe */}
          <group ref={animRef} position={[0, 2.55, 0]}>
            <mesh position={[0, 0, -0.25]} rotation={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.52, 0.1, 0.22, 16]} />
              <meshStandardMaterial color="#f8fafc" metalness={0.6} roughness={0.28} />
            </mesh>
          </group>
          <mesh position={[0, 3.02, 0]}>
            <sphereGeometry args={[0.18, 12, 10]} />
            <meshStandardMaterial color="#f43f5e" emissive="#e11d48" emissiveIntensity={1.45} />
          </mesh>
        </group>
      )}

      {/* === 35. BRASS TRIPOD HELIOGRAPH PARABOLIC MIRROR RIG === */}
      {spec.kind === 'mirror_flash' && (
        <group>
          {[0, 1, 2].map((ti) => {
            const ang = (ti / 3) * Math.PI * 2;
            return (
              <mesh
                key={ti}
                position={[Math.cos(ang) * 0.24, 0.45, Math.sin(ang) * 0.24]}
                rotation={[Math.sin(ang) * 0.28, 0, -Math.cos(ang) * 0.28]}
                castShadow>
                <cylinderGeometry args={[0.032, 0.038, 0.96, 8]} />
                <meshStandardMaterial color="#451a03" roughness={0.55} />
              </mesh>
            );
          })}
          <group ref={animRef} position={[0, 1.05, 0]}>
            <mesh rotation={[0.25, 0, 0]} castShadow>
              <cylinderGeometry args={[0.68, 0.68, 0.1, 20]} />
              <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.06, 0]} rotation={[0.25, 0, 0]}>
              <cylinderGeometry args={[0.6, 0.6, 0.04, 20]} />
              <meshPhysicalMaterial
                color="#f8fafc"
                emissive="#fef08a"
                emissiveIntensity={0.68}
                metalness={0.95}
                roughness={0.04}
                clearcoat={1.0}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* === 36. GRAND CATHEDRAL BELFRY BRONZE CLOCK-BELL FRAME === */}
      {spec.kind === 'bell_clock' && (
        <group>
          {/* Twin Carved Timber Belfry Posts & Crossbeam */}
          {[-0.95, 0.95].map((px, pi) => (
            <mesh key={pi} position={[px, 1.35, 0]} castShadow>
              <boxGeometry args={[0.22, 2.7, 0.28]} />
              <meshStandardMaterial map={woodPbr.map} color="#5c2d16" roughness={0.62} />
            </mesh>
          ))}
          <mesh position={[0, 2.68, 0]} castShadow>
            <boxGeometry args={[2.32, 0.24, 0.36]} />
            <meshStandardMaterial map={woodPbr.map} color="#451a03" roughness={0.6} />
          </mesh>
          <group position={[0, 2.52, 0]} ref={animRef}>
            <mesh position={[0, -0.68, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.88, 1.15, 20]} />
              <meshPhysicalMaterial color="#eab308" metalness={0.9} roughness={0.18} clearcoat={0.5} />
            </mesh>
            <mesh position={[0, -1.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.88, 0.07, 8, 24]} />
              <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh position={[0, -1.36, 0]}>
              <sphereGeometry args={[0.2, 12, 10]} />
              <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.6} metalness={0.9} />
            </mesh>
          </group>
        </group>
      )}

      {/* === 37. HIGH-DETAIL VINTAGE ROTARY NEWSPAPER PRINTING PRESS === */}
      {spec.kind === 'printing_press' && (
        <group>
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.35, 1.75]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.4} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 0.24, 1.44]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.38} />
          </mesh>
          {[-0.58, 0.58].map((fz, i) => (
            <group key={i} position={[0, 0.92, fz]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.88, 1.38, 0.14]} />
                <meshStandardMaterial
                  map={ductMetalPbr.map}
                  normalMap={ductMetalPbr.normalMap}
                  color="#334155"
                  metalness={0.74}
                  roughness={0.34}
                />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <boxGeometry args={[1.94, 0.1, 0.18]} />
                <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
              </mesh>
            </group>
          ))}
          <mesh ref={roller1Ref} position={[-0.62, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 1.02, 20]} />
            <meshStandardMaterial color="#f6eedc" roughness={0.82} />
          </mesh>
          <mesh position={[-0.62, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 1.46, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh ref={roller2Ref} position={[0.08, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 1.04, 18]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0.08, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 1.04, 18]} />
            <meshStandardMaterial color="#0f172a" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0.42, 1.24, 0]} rotation={[-Math.PI / 2, 0.28, 0]} castShadow>
            <planeGeometry args={[0.88, 0.92]} />
            <meshStandardMaterial map={newsprintTex ?? undefined} color="#ffffff" roughness={0.76} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0.96, 0.88, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.68, 0.08, 1.06]} />
            <meshStandardMaterial map={woodPbr.map} normalMap={woodPbr.normalMap} roughness={0.65} />
          </mesh>
          <mesh position={[0.96, 1.04, 0]} castShadow>
            <boxGeometry args={[0.56, 0.24, 0.78]} />
            <meshStandardMaterial map={newsprintTex ?? undefined} color="#ffffff" roughness={0.82} />
          </mesh>
          <group position={[0.08, 0.86, 0.7]}>
            <mesh>
              <torusGeometry args={[0.34, 0.04, 8, 20]} />
              <meshStandardMaterial color="#dc2626" metalness={0.65} roughness={0.32} />
            </mesh>
            {[0, 1, 2].map((sp) => (
              <mesh key={sp} rotation={[0, 0, (sp * Math.PI) / 3]}>
                <boxGeometry args={[0.66, 0.045, 0.04]} />
                <meshStandardMaterial color="#991b1b" metalness={0.7} />
              </mesh>
            ))}
          </group>
          <mesh position={[-0.78, 1.72, 0.58]}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.25} />
          </mesh>
        </group>
      )}

      {showLabels && (
        <Html position={[0, 2.25, 0]} center zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded-full bg-[#0d1021]/92 border border-amber-400/80 text-[10px] font-black text-[#f6eedc] whitespace-nowrap pointer-events-none select-none shadow-md">
            {label}
          </div>
        </Html>
      )}
    </group>
  );
});

let _pressChopperTexCache: THREE.CanvasTexture | null = null;
function getPressChopperLiveryTexture(): THREE.CanvasTexture | null {
  if (_pressChopperTexCache) return _pressChopperTexCache;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  // Crisp navy-crimson press news stripes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 82, 512, 46);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 68, 512, 14);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 62, 512, 6);
  // Bold broadcast typography
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRESS NEWS 7', 256, 33);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 22px sans-serif';
  ctx.fillText('● LIVE 朝刊スクープ報道ヘリ', 256, 105);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _pressChopperTexCache = tex;
  return tex;
}

/**
 * High-Detail Perimeter Sky Craft (authored strictly facing -Z, banking inward along its orbit!):
 * - Default/Prison/Urban/Night: NEWS-7 Press Patrol Helicopter (livery fuselage, bubble cockpit,
 *   twin landing skids, tapered tail boom + spinning tail rotor, 4-blade carbon main rotor + blur disc,
 *   ventral 2-axis news gimbal camera, sweeping spotlight cone & red/green/white nav strobes!)
 * - Space/Lunar: Sleek Orbital Press Recon Shuttle with delta wings & glowing cyan ion thrusters
 * - Gold Pyramid / Airship / Clocktower: Gilded Steampunk Press Airship with striped envelope & twin gondolas
 */
const PerimeterBackgroundVehicle = React.memo(function PerimeterBackgroundVehicle({
  halfSize,
  floorType,
  isPaused,
}: {
  halfSize: number;
  floorType: string;
  isPaused: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const mainRotorRef = useRef<THREE.Group>(null);
  const tailRotorRef = useRef<THREE.Group>(null);
  const strobeRef = useRef<THREE.MeshBasicMaterial>(null);
  const liveryTex = useMemo(() => getPressChopperLiveryTexture(), []);
  const orbitR = halfSize + 10.8;
  const isSpace = floorType === 'space_station' || floorType === 'lunar_base';
  const isAirship =
    floorType === 'gold_pyramid' ||
    floorType === 'airship' ||
    floorType === 'clock_tower';

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const a = t * 0.2;
    const baseY = isSpace ? 8.2 : isAirship ? 7.8 : 7.3;
    if (ref.current) {
      ref.current.position.set(
        Math.cos(a) * orbitR,
        baseY + Math.sin(t * 1.35) * 0.24,
        Math.sin(a) * orbitR,
      );
      // Tangent velocity of (cos a, sin a) is (-sin a, +cos a); for a -Z-facing model, rotY = PI - a faces forward!
      ref.current.rotation.order = 'YXZ';
      ref.current.rotation.y = Math.PI - a;
      // Gentle forward cruise pitch & inward turn banking roll toward arena center
      ref.current.rotation.x = isAirship ? Math.sin(t * 0.9) * 0.03 : -0.09;
      ref.current.rotation.z = isAirship ? -0.05 : -0.15;
    }
    if (mainRotorRef.current) {
      mainRotorRef.current.rotation.y = t * 19;
    }
    if (tailRotorRef.current) {
      tailRotorRef.current.rotation.x = t * 28;
    }
    if (strobeRef.current) {
      const pulse = Math.sin(t * 9.5) > 0.55;
      strobeRef.current.color.set(pulse ? '#ffffff' : '#ef4444');
    }
  });

  if (isSpace) {
    return (
      <group ref={ref} scale={[1.1, 1.1, 1.1]}>
        {/* Sleek Orbital Press Recon Shuttle (-Z forward) */}
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 1.35, 0.72]}>
          <capsuleGeometry args={[0.58, 1.8, 10, 18]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.62} roughness={0.26} />
        </mesh>
        {/* Nose Cone & Tinted Cockpit Canopy */}
        <mesh position={[0, -0.02, -1.72]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.42, 0.95, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.24, -0.82]} scale={[0.92, 0.55, 1.45]}>
          <sphereGeometry args={[0.44, 16, 12]} />
          <meshPhysicalMaterial color="#0284c7" metalness={0.35} roughness={0.08} clearcoat={1} />
        </mesh>
        {/* Swept Delta Wings & Twin Vertical Stabilizers */}
        {([-1, 1] as const).map((side) => (
          <group key={side}>
            <mesh position={[side * 1.28, -0.06, 0.35]} rotation={[0, side * 0.38, -side * 0.08]}>
              <boxGeometry args={[1.95, 0.09, 1.35]} />
              <meshStandardMaterial color="#38bdf8" metalness={0.55} roughness={0.3} />
            </mesh>
            <mesh position={[side * 0.65, 0.56, 1.15]} rotation={[0.22, 0, side * 0.16]}>
              <boxGeometry args={[0.08, 0.85, 0.82]} />
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.28} />
            </mesh>
            {/* Glowing Cyan Ion Thruster Bells (+Z rear) */}
            <mesh position={[side * 0.32, 0.0, 1.56]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.26, 0.42, 14]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[side * 0.32, 0.0, 1.82]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.18, 0.52, 12]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
            </mesh>
            {/* Wingtip Nav Strobes */}
            <mesh position={[side * 2.22, -0.1, 0.65]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshBasicMaterial color={side < 0 ? '#ef4444' : '#22c55e'} />
            </mesh>
          </group>
        ))}
        {/* Ventral Press Broadcast Beam */}
        <mesh position={[0, -2.15, -0.45]} rotation={[0.22, 0, 0]}>
          <cylinderGeometry args={[0.12, 1.55, 4.2, 16, 1, true]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.09} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  if (isAirship) {
    return (
      <group ref={ref} scale={[1.15, 1.15, 1.15]}>
        {/* Sculpted Gilded Steampunk Press Dirigible Envelope (-Z forward) */}
        <mesh scale={[0.92, 0.88, 2.25]}>
          <sphereGeometry args={[1.05, 22, 16]} />
          <meshStandardMaterial color="#f5ebd6" roughness={0.52} metalness={0.18} />
        </mesh>
        {/* Brass Equatorial Frame Rings */}
        {[-1.1, 0, 1.1].map((rz, ri) => (
          <mesh key={ri} position={[0, 0, rz]}>
            <torusGeometry args={[ri === 1 ? 0.96 : 0.78, 0.045, 8, 24]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
        ))}
        {/* Crimson-Gold Tail Fins */}
        <mesh position={[0, 0.32, 2.05]}>
          <boxGeometry args={[0.08, 1.25, 0.95]} />
          <meshStandardMaterial color="#be123c" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, 2.05]}>
          <boxGeometry args={[1.85, 0.08, 0.85]} />
          <meshStandardMaterial color="#be123c" roughness={0.45} />
        </mesh>
        {/* Suspended Brass Press Gondola + Illuminated Cabin Windows */}
        <mesh position={[0, -1.18, -0.15]}>
          <boxGeometry args={[0.72, 0.5, 1.65]} />
          <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0, -1.16, -0.98]}>
          <boxGeometry args={[0.56, 0.24, 0.05]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
        {/* Twin Side Gondola Propellers */}
        <group ref={mainRotorRef} position={[0, -1.12, 0.82]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.85, 0.05, 0.14]} />
            <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>
    );
  }

  return (
    <group ref={ref} scale={[1.05, 1.05, 1.05]}>
      {/* === HIGH-DETAIL NEWS-7 PRESS PATROL HELICOPTER (Authored strictly facing -Z!) === */}
      {/* Sculpted Main Cabin Fuselage (Pearl-White & Midnight-Navy Press Livery) */}
      <mesh position={[0, 0.05, -0.1]} scale={[0.74, 0.68, 1.38]}>
        <sphereGeometry args={[0.92, 20, 14]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.22} roughness={0.3} />
      </mesh>
      {/* Lower Navy Belly Belly-Pan */}
      <mesh position={[0, -0.26, -0.05]} scale={[0.72, 0.34, 1.28]}>
        <sphereGeometry args={[0.88, 18, 12]} />
        <meshStandardMaterial color="#0f172a" metalness={0.42} roughness={0.35} />
      </mesh>
      {/* Crisp Painted "PRESS NEWS 7" Side Livery Panels (Port & Starboard) */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`liv_${side}`}
          position={[side * 0.675, -0.02, 0.08]}
          rotation={[0, side * (Math.PI / 2), 0]}>
          <planeGeometry args={[1.38, 0.42]} />
          <meshStandardMaterial
            map={liveryTex ?? undefined}
            roughness={0.34}
            metalness={0.14}
          />
        </mesh>
      ))}
      {/* Wraparound Glossy Tinted Bubble Cockpit Canopy (-Z nose) */}
      <mesh position={[0, 0.12, -0.82]} scale={[0.66, 0.56, 0.82]}>
        <sphereGeometry args={[0.84, 18, 14]} />
        <meshPhysicalMaterial
          color="#0ea5e9"
          emissive="#0369a1"
          emissiveIntensity={0.28}
          metalness={0.35}
          roughness={0.08}
          clearcoat={1.0}
          clearcoatRoughness={0.06}
        />
      </mesh>
      {/* Cockpit Center Mullion Pillar */}
      <mesh position={[0, 0.24, -1.32]} rotation={[0.58, 0, 0]}>
        <boxGeometry args={[0.06, 0.54, 0.06]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Side Cabin Smoked Passenger Windows */}
      {([-1, 1] as const).map((side) => (
        <mesh
          key={`win_${side}`}
          position={[side * 0.665, 0.24, -0.15]}
          rotation={[0, side * (Math.PI / 2), 0]}>
          <planeGeometry args={[0.78, 0.28]} />
          <meshPhysicalMaterial color="#1e293b" roughness={0.08} metalness={0.5} clearcoat={1} />
        </mesh>
      ))}
      {/* Dorsal Twin-Turbine Engine Cowling & Exhaust Pipes */}
      <mesh position={[0, 0.66, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.26, 0.92, 8, 14]} />
        <meshStandardMaterial color="#dc2626" metalness={0.38} roughness={0.3} />
      </mesh>
      {[-0.18, 0.18].map((ex, ei) => (
        <mesh key={ei} position={[ex, 0.66, 0.78]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.11, 0.26, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}

      {/* Tapered Tubular Tail Boom extending cleanly to +Z */}
      <mesh position={[0, 0.16, 1.85]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.1, 2.35, 14]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.3} roughness={0.32} />
      </mesh>
      {/* Crimson Accent Tail Stripe Ring */}
      <mesh position={[0, 0.16, 2.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.125, 0.42, 14]} />
        <meshStandardMaterial color="#dc2626" metalness={0.32} roughness={0.3} />
      </mesh>
      {/* Swept Vertical Tail Fin, Horizontal Stabilizers & Tail Bumper */}
      <mesh position={[0, 0.56, 2.95]} rotation={[0.26, 0, 0]}>
        <boxGeometry args={[0.08, 1.02, 0.54]} />
        <meshStandardMaterial color="#dc2626" metalness={0.32} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.16, 2.65]}>
        <boxGeometry args={[1.18, 0.06, 0.34]} />
        <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.05, 2.92]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.55, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
      </mesh>

      {/* Independently Spinning 2-Blade Tail Rotor on Port Fin Side! */}
      <group position={[-0.14, 0.56, 2.98]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.065, 0.065, 0.14, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.26} />
        </mesh>
        <group ref={tailRotorRef} position={[-0.07, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.025, 0.92, 0.085]} />
            <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.46, 16]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </group>
      </group>

      {/* Main Rotor Mast, Swashplate Hub, 4 Tapered Carbon Blades w/ Yellow Tips + Motion-Blur Disc! */}
      <mesh position={[0, 0.94, 0.05]}>
        <cylinderGeometry args={[0.075, 0.1, 0.42, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.22} />
      </mesh>
      <mesh position={[0, 1.16, 0.05]}>
        <cylinderGeometry args={[0.16, 0.14, 0.12, 14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
      </mesh>
      <group ref={mainRotorRef} position={[0, 1.18, 0.05]}>
        {[0, Math.PI / 2].map((ang, bi) => (
          <group key={bi} rotation={[0, ang, 0]}>
            <mesh>
              <boxGeometry args={[4.5, 0.032, 0.17]} />
              <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.3} />
            </mesh>
            {[-2.12, 2.12].map((tx, ti) => (
              <mesh key={ti} position={[tx, 0.002, 0]}>
                <boxGeometry args={[0.28, 0.036, 0.175]} />
                <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.45} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Subtle translucent spinning rotor disc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[2.25, 28]} />
          <meshBasicMaterial color="#e2e8f0" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>

      {/* Twin Tubular Chrome Landing Skids & Angled Struts */}
      {([-0.68, 0.68] as const).map((sx, si) => (
        <group key={`skid_${si}`} position={[sx, -0.78, -0.05]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.042, 2.45, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
          </mesh>
          {/* Upturned Front Skid Tip */}
          <mesh position={[0, 0.1, -1.32]} rotation={[Math.PI / 2 + 0.52, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.042, 0.38, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
          </mesh>
          {[-0.62, 0.58].map((sz, sj) => (
            <mesh
              key={sj}
              position={[sx > 0 ? -0.14 : 0.14, 0.28, sz]}
              rotation={[0, 0, sx > 0 ? 0.36 : -0.36]}>
              <cylinderGeometry args={[0.032, 0.032, 0.62, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.82} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Ventral 2-Axis Press Broadcast Gimbal Camera & Sweeping Searchlight Beam! */}
      <group position={[0, -0.52, -1.16]}>
        <mesh>
          <sphereGeometry args={[0.17, 14, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.22} />
        </mesh>
        <mesh position={[0, -0.04, -0.15]} rotation={[Math.PI / 2 + 0.32, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.09, 0.08, 12]} />
          <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.2} />
        </mesh>
        {/* Subtle Translucent Aerial Searchlight Cone angled down-forward */}
        <mesh position={[0, -2.04, -0.77]} rotation={[0.36, 0, 0]}>
          <cylinderGeometry args={[0.11, 1.48, 4.35, 16, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.085}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Aviation Navigation Lights: Port Red (-X), Starboard Green (+X), Anti-Collision Tail Strobe */}
      <mesh position={[-0.68, -0.1, -0.35]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0.68, -0.1, -0.35]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>
      <mesh position={[0, 1.08, 2.98]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshBasicMaterial ref={strobeRef} color="#ef4444" />
      </mesh>
    </group>
  );
});

export const StageGimmicksLayer = React.memo(function StageGimmicksLayer({
  gimmicks,
  graffitiPos,
  graffitiCollected,
  cameras,
  blindSpotGuideOn,
  mailboxUnlocked,
  mailboxPos,
  arenaHalfSize,
  floorType,
  lang,
  isPaused,
  showLabels,
  usingTouch = false,
  nearGimmickId,
  nearGraffiti,
  usedIds,
  conveyorsReversed,
  shutterActive,
  steamActive,
}: {
  gimmicks: StageGimmickSpec[];
  graffitiPos?: [number, number];
  graffitiCollected: boolean;
  cameras: SecurityCameraSpec[];
  blindSpotGuideOn: boolean;
  mailboxUnlocked: boolean;
  mailboxPos: [number, number];
  arenaHalfSize: number;
  floorType: string;
  lang: Lang;
  isPaused: boolean;
  showLabels: boolean;
  usingTouch?: boolean;
  nearGimmickId?: string | null;
  nearGraffiti?: boolean;
  usedIds: string[];
  conveyorsReversed: boolean;
  shutterActive: boolean;
  steamActive: boolean;
}) {
  return (
    <group>
      {gimmicks.map((g) => (
        <SingleGimmickMesh
          key={g.id}
          spec={g}
          lang={lang}
          isPaused={isPaused}
          showLabels={showLabels && nearGimmickId === g.id}
          usingTouch={usingTouch}
          isUsed={usedIds.includes(g.id)}
          conveyorsReversed={conveyorsReversed}
          shutterActive={shutterActive}
          steamActive={steamActive}
        />
      ))}

      {blindSpotGuideOn &&
        cameras.map((c) => (
          <group key={`bs_${c.id}`} position={[c.x, 0.04, c.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.35, 2.1, 24]} />
              <meshBasicMaterial
                color="#22d3ee"
                transparent
                opacity={0.45}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

      {mailboxUnlocked && (
        <mesh position={[mailboxPos[0], 5.5, mailboxPos[1]]}>
          <cylinderGeometry args={[0.45, 1.8, 11, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <PerimeterBackgroundVehicle
        halfSize={arenaHalfSize}
        floorType={floorType}
        isPaused={isPaused}
      />

      {graffitiPos && !graffitiCollected && (
        <GraffitiArtMuralProp
          position={graffitiPos}
          showLabel={showLabels && Boolean(nearGraffiti)}
          usingTouch={usingTouch}
          lang={lang}
        />
      )}
    </group>
  );
});

const GraffitiArtMuralProp = React.memo(function GraffitiArtMuralProp({
  position,
  showLabel,
  usingTouch,
  lang,
}: {
  position: [number, number];
  showLabel: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  const muralTex = useMemo(() => getGraffitiMuralTexture(), []);
  const faceAngle = position[0] < 0 ? Math.PI / 2 : -Math.PI / 2;

  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, faceAngle, 0]}>
      <mesh position={[0, 0.015, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.1, 0.9]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
      </mesh>
      <group position={[0, 1.48, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.06, 1.58, 0.12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.65} />
        </mesh>
        <mesh position={[0, 0, 0.068]}>
          <planeGeometry args={[1.92, 1.44]} />
          <meshStandardMaterial
            map={muralTex ?? undefined}
            emissive="#ffffff"
            emissiveMap={muralTex ?? undefined}
            emissiveIntensity={0.28}
            roughness={0.55}
          />
        </mesh>
        <mesh position={[0, 0.88, 0.26]} rotation={[0.45, 0, 0]}>
          <coneGeometry args={[0.14, 0.24, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.78, 0.2]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      </group>
      {[
        [-0.58, 0.14, 0.34, '#ec4899'],
        [-0.38, 0.14, 0.42, '#38bdf8'],
        [0.48, 0.14, 0.36, '#facc15'],
      ].map(([cx, cy, cz, col], ci) => (
        <group key={ci} position={[cx as number, cy as number, cz as number]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.26, 12]} />
            <meshStandardMaterial color={col as string} metalness={0.45} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.032, 0.054, 0.05, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.19, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.035, 8]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      {showLabel && (
        <Html position={[0, 2.55, 0.1]} center zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded-full bg-fuchsia-950/92 border border-pink-300 text-[10px] font-black text-pink-100 whitespace-nowrap pointer-events-none select-none shadow-md">
            {lang === 'en'
              ? usingTouch
                ? '🎨 GRAFFITI ART'
                : '🎨 GRAFFITI ART (E/K!)'
              : usingTouch
                ? '🎨 隠し落書きアート'
                : '🎨 隠し落書きアート(E/K!)'}
          </div>
        </Html>
      )}
    </group>
  );
});
