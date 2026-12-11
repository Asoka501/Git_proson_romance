import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  getFloorPbrSet,
  getHorizonHazeTexture,
  getLightShaftGradientTexture,
  getPropPbrSet,
  getRadialLightPoolTexture,
  getWallPbrSet,
  type PbrTextureSet,
} from './engine/pbrMaterialFactory';
import type {Lang, SeasonTheme, StageDefinition, WallBox} from './types';

const WallProp = React.memo(function WallProp({
  wall,
  wallPbr,
  woodPbr,
  lockerPbr,
  cratePbr,
  cautionPbr,
  ductMetalPbr,
  isHighlightedHide,
  isActiveHide,
}: {
  wall: WallBox;
  wallPbr: PbrTextureSet;
  woodPbr: PbrTextureSet;
  lockerPbr: PbrTextureSet;
  cratePbr: PbrTextureSet;
  cautionPbr: PbrTextureSet;
  ductMetalPbr: PbrTextureSet;
  isHighlightedHide: boolean;
  isActiveHide: boolean;
}) {
  const {x, z, w, h, d, kind} = wall;

  // Crawl-through duct geometry dimensions (generous 1.85m x 1.14m vent tunnel -> clean headroom over hands-and-knees crawl!)
  const ductAlongZ = w >= d;
  const ductSpan = ductAlongZ ? w : d;
  const ductOpenW = Math.min(1.9, Math.max(1.42, ductSpan * 0.45));
  const ductPierLen = Math.max(0.35, (ductSpan - ductOpenW) * 0.5);
  const ductClearH = 1.14;
  const ductTopH = Math.max(0.6, h - ductClearH);

  // Executive Desk side-drawer width (leaves a generous central kneehole crawl-under passage!)
  const deskPedW = Math.min(0.82, w * 0.23);

  return (
    <RigidBody type="fixed" position={[x, 0, z]} colliders={false}>
      {/* === AUTHENTIC STEALTH COLLIDERS ===
          - table: raised tabletop (Y = 1.10..1.28) so 4-point crawling player glides cleanly underneath!
          - desk: raised desktop (Y = 1.12..1.52) + narrow end drawer pedestals leaving open center crawlway!
          - crawl_duct: raised wall lintel (Y = 1.14..h) + flanking side wall piers leaving a real 1.14m vent tunnel!
          - all other solid obstacles: full-height collider */}
      {kind === 'table' ? (
        <CuboidCollider
          args={[w / 2, 0.09, d / 2]}
          position={[0, 1.19, 0]}
        />
      ) : kind === 'desk' ? (
        <>
          <CuboidCollider
            args={[w / 2, 0.2, d / 2]}
            position={[0, 1.32, 0]}
          />
          <CuboidCollider
            args={[deskPedW / 2, 0.56, d / 2]}
            position={[-(w * 0.5 - deskPedW * 0.5), 0.56, 0]}
          />
          <CuboidCollider
            args={[deskPedW / 2, 0.56, d / 2]}
            position={[w * 0.5 - deskPedW * 0.5, 0.56, 0]}
          />
        </>
      ) : kind === 'crawl_duct' ? (
        <>
          {/* Overhead lintel blocks standing players (Y=1.14..h) while crawling players glide cleanly under! */}
          <CuboidCollider
            args={[w / 2, ductTopH / 2, d / 2]}
            position={[0, ductClearH + ductTopH / 2, 0]}
          />
          {ductAlongZ ? (
            <>
              <CuboidCollider
                args={[ductPierLen / 2, ductClearH / 2, d / 2]}
                position={[-(w * 0.5 - ductPierLen * 0.5), ductClearH / 2, 0]}
              />
              <CuboidCollider
                args={[ductPierLen / 2, ductClearH / 2, d / 2]}
                position={[w * 0.5 - ductPierLen * 0.5, ductClearH / 2, 0]}
              />
            </>
          ) : (
            <>
              <CuboidCollider
                args={[w / 2, ductClearH / 2, ductPierLen / 2]}
                position={[0, ductClearH / 2, -(d * 0.5 - ductPierLen * 0.5)]}
              />
              <CuboidCollider
                args={[w / 2, ductClearH / 2, ductPierLen / 2]}
                position={[0, ductClearH / 2, d * 0.5 - ductPierLen * 0.5]}
              />
            </>
          )}
        </>
      ) : (
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />
      )}

      {/* Grounded contact shadow skirt under props for instant spatial depth */}
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w + 0.34, d + 0.34]} />
        <meshBasicMaterial
          color="#020617"
          transparent
          opacity={kind === 'bars' ? 0.24 : 0.36}
          depthWrite={false}
        />
      </mesh>

      {kind === 'crawl_duct' && (
        <group>
          {/* Upper Solid PBR Masonry Wall above tunnel header */}
          <mesh
            position={[0, ductClearH + ductTopH / 2, 0]}
            castShadow
            receiveShadow>
            <boxGeometry args={[w, ductTopH, d]} />
            <meshStandardMaterial
              map={wallPbr.map}
              normalMap={wallPbr.normalMap}
              normalScale={wallPbr.normalScale}
              roughnessMap={wallPbr.roughnessMap}
              roughness={wallPbr.roughness}
              metalness={wallPbr.metalness}
            />
          </mesh>
          {/* Top Concrete Coping Cap */}
          <mesh position={[0, h + 0.07, 0]} castShadow>
            <boxGeometry args={[w + 0.14, 0.14, d + 0.14]} />
            <meshStandardMaterial color="#334155" roughness={0.68} metalness={0.25} />
          </mesh>
          {/* Flanking PBR Masonry Wall Piers framing the crawl tunnel */}
          {ductAlongZ ? (
            <>
              {[-1, 1].map((side) => (
                <group
                  key={side}
                  position={[
                    side * (w * 0.5 - ductPierLen * 0.5),
                    ductClearH / 2,
                    0,
                  ]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[ductPierLen, ductClearH, d]} />
                    <meshStandardMaterial
                      map={wallPbr.map}
                      normalMap={wallPbr.normalMap}
                      normalScale={wallPbr.normalScale}
                      roughness={wallPbr.roughness}
                    />
                  </mesh>
                  <mesh position={[0, -ductClearH / 2 + 0.1, 0]}>
                    <boxGeometry args={[ductPierLen + 0.06, 0.2, d + 0.08]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.78} />
                  </mesh>
                </group>
              ))}
              {/* Galvanized Brushed Sheet-Metal Inner Duct Tunnel Ceiling & Side Linings (PBR Normal + Metal!) */}
              <mesh position={[0, ductClearH - 0.04, 0]}>
                <boxGeometry args={[ductOpenW + 0.1, 0.08, d + 0.24]} />
                <meshStandardMaterial
                  map={ductMetalPbr.map}
                  normalMap={ductMetalPbr.normalMap}
                  normalScale={ductMetalPbr.normalScale}
                  roughness={ductMetalPbr.roughness}
                  metalness={ductMetalPbr.metalness}
                />
              </mesh>
              {[-1, 1].map((sd) => (
                <mesh
                  key={`lin_${sd}`}
                  position={[sd * (ductOpenW * 0.5 - 0.02), ductClearH * 0.5, 0]}>
                  <boxGeometry args={[0.06, ductClearH, d + 0.12]} />
                  <meshStandardMaterial
                    map={ductMetalPbr.map}
                    normalMap={ductMetalPbr.normalMap}
                    normalScale={ductMetalPbr.normalScale}
                    roughness={ductMetalPbr.roughness}
                    metalness={ductMetalPbr.metalness}
                  />
                </mesh>
              ))}
              {/* Textured Caution-Chevron Industrial Header + Propped-Open Hinged Vent Grate Flap! */}
              {[-1, 1].map((face) => (
                <group key={face} position={[0, 0, face * (d * 0.5 + 0.09)]}>
                  {/* Weathered Black-and-Amber Caution Chevron Header Beam (ZERO flat orange box!) */}
                  <mesh position={[0, ductClearH + 0.1, 0]} castShadow>
                    <boxGeometry args={[ductOpenW + 0.28, 0.2, 0.14]} />
                    <meshStandardMaterial
                      map={cautionPbr.map}
                      normalMap={cautionPbr.normalMap}
                      normalScale={cautionPbr.normalScale}
                      roughness={cautionPbr.roughness}
                      metalness={cautionPbr.metalness}
                    />
                  </mesh>
                  {/* Propped-Open Hinged Steel Vent Louver Flap (tilted upward invitingly!) */}
                  <group
                    position={[0, ductClearH - 0.02, face * 0.05]}
                    rotation={[-face * 1.18, 0, 0]}>
                    <mesh position={[0, -0.14, 0]}>
                      <boxGeometry args={[ductOpenW - 0.12, 0.28, 0.03]} />
                      <meshStandardMaterial
                        map={ductMetalPbr.map}
                        metalness={0.8}
                        roughness={0.34}
                      />
                    </mesh>
                  </group>
                  {/* Vertical bolted steel duct frame jambs with corner rivets */}
                  {[-1, 1].map((s) => (
                    <mesh
                      key={s}
                      position={[s * (ductOpenW * 0.5 + 0.06), ductClearH * 0.5, 0]}>
                      <boxGeometry args={[0.12, ductClearH + 0.16, 0.12]} />
                      <meshStandardMaterial
                        map={ductMetalPbr.map}
                        color="#475569"
                        metalness={0.78}
                        roughness={0.32}
                      />
                    </mesh>
                  ))}
                  {/* Recessed Warm-Cyan Interior Duct Strip Light */}
                  <mesh position={[0, ductClearH - 0.09, -face * 0.1]}>
                    <boxGeometry args={[ductOpenW - 0.22, 0.036, 0.04]} />
                    <meshBasicMaterial color="#2dd4bf" />
                  </mesh>
                </group>
              ))}
            </>
          ) : (
            <>
              {[-1, 1].map((side) => (
                <group
                  key={side}
                  position={[
                    0,
                    ductClearH / 2,
                    side * (d * 0.5 - ductPierLen * 0.5),
                  ]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[w, ductClearH, ductPierLen]} />
                    <meshStandardMaterial
                      map={wallPbr.map}
                      normalMap={wallPbr.normalMap}
                      normalScale={wallPbr.normalScale}
                      roughness={wallPbr.roughness}
                    />
                  </mesh>
                  <mesh position={[0, -ductClearH / 2 + 0.1, 0]}>
                    <boxGeometry args={[w + 0.08, 0.2, ductPierLen + 0.06]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.78} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, ductClearH - 0.04, 0]}>
                <boxGeometry args={[w + 0.24, 0.09, ductOpenW + 0.08]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.32} />
              </mesh>
              {[-1, 1].map((face) => (
                <group key={face} position={[face * (w * 0.5 + 0.09), 0, 0]}>
                  <mesh position={[0, ductClearH + 0.1, 0]} castShadow>
                    <boxGeometry args={[0.14, 0.2, ductOpenW + 0.28]} />
                    <meshStandardMaterial
                      map={cautionPbr.map}
                      normalMap={cautionPbr.normalMap}
                      normalScale={cautionPbr.normalScale}
                      roughness={cautionPbr.roughness}
                      metalness={cautionPbr.metalness}
                    />
                  </mesh>
                  {[-1, 1].map((s) => (
                    <mesh
                      key={s}
                      position={[0, ductClearH * 0.5, s * (ductOpenW * 0.5 + 0.05)]}>
                      <boxGeometry args={[0.1, ductClearH + 0.12, 0.1]} />
                      <meshStandardMaterial
                        color="#334155"
                        metalness={0.75}
                        roughness={0.35}
                      />
                    </mesh>
                  ))}
                  <mesh position={[-face * 0.08, ductClearH - 0.08, 0]}>
                    <boxGeometry args={[0.05, 0.045, ductOpenW - 0.18]} />
                    <meshBasicMaterial color="#2dd4bf" />
                  </mesh>
                </group>
              ))}
            </>
          )}
        </group>
      )}

      {kind === 'bars' && (
        <group>
          {/* Beveled concrete plinth curb */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.44, d]} />
            <meshStandardMaterial
              map={wallPbr.map}
              normalMap={wallPbr.normalMap}
              normalScale={wallPbr.normalScale}
              roughness={0.86}
            />
          </mesh>
          {/* Dark concrete baseboard trim */}
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[w + 0.08, 0.12, d + 0.08]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          {/* Mid horizontal bolted crossbar */}
          <mesh position={[0, h * 0.52, 0]} castShadow>
            <boxGeometry args={[w, 0.12, d * 0.45]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
          {/* Security Cell Lockbox & Status LED */}
          <mesh position={[w * 0.26, h * 0.52, 0]} castShadow>
            <boxGeometry args={[0.28, 0.34, d * 0.64]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[w * 0.26, h * 0.56, d * 0.34]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
          {/* Top riveted steel header beam + cell plaque */}
          <mesh position={[0, h - 0.16, 0]} castShadow>
            <boxGeometry args={[w + 0.06, 0.34, d * 0.78]} />
            <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.34} />
          </mesh>
          <mesh position={[0, h - 0.16, d * 0.42]}>
            <boxGeometry args={[0.72, 0.22, 0.04]} />
            <meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Heavy Iron Prison Bars are batched across the entire stage via InstancedPrisonBars (1 draw call!) */}
        </group>
      )}

      {kind === 'table' && (
        <group>
          {/* Raised Grained Wood Tabletop (Y = 1.08 -> wide-open 1.04m crawl-under tunnel!) */}
          <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.14, d * 0.88]} />
            <meshStandardMaterial
              map={woodPbr.map}
              normalMap={woodPbr.normalMap}
              normalScale={woodPbr.normalScale}
              roughnessMap={woodPbr.roughnessMap}
              roughness={0.58}
            />
          </mesh>
          {/* Steel underside apron trim */}
          <mesh position={[0, 1.03, 0]}>
            <boxGeometry args={[w - 0.1, 0.06, d * 0.78]} />
            <meshStandardMaterial color="#334155" metalness={0.74} roughness={0.36} />
          </mesh>
          {/* Table steel portal legs & foot skids are batched across the entire stage via InstancedTableLegs (2 draw calls total!) */}
          {/* Crafted Cafeteria Tabletop Props (shadow-free micro props -> lighter shadow pass!) */}
          <group position={[-w * 0.24, 1.21, -0.08]}>
            <mesh>
              <boxGeometry args={[0.62, 0.035, 0.44]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
            </mesh>
            <mesh position={[-0.14, 0.03, 0.05]}>
              <cylinderGeometry args={[0.09, 0.07, 0.05, 8]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.45} />
            </mesh>
            <mesh position={[0.16, 0.07, -0.06]}>
              <cylinderGeometry args={[0.055, 0.05, 0.12, 8]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
          </group>
          <mesh position={[w * 0.22, 1.21, 0.1]} rotation={[0, 0.28, 0]}>
            <boxGeometry args={[0.52, 0.03, 0.36]} />
            <meshStandardMaterial color="#f5efe0" roughness={0.88} />
          </mesh>
          <mesh position={[0.04, 1.25, -0.18]}>
            <cylinderGeometry args={[0.035, 0.04, 0.12, 6]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.7} roughness={0.25} />
          </mesh>
        </group>
      )}

      {kind === 'locker' && (
        <group>
          {/* Stamped PBR Steel Locker Cabinet with Louver Vents */}
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              map={lockerPbr.map}
              normalMap={lockerPbr.normalMap}
              normalScale={lockerPbr.normalScale}
              roughnessMap={lockerPbr.roughnessMap}
              color={isActiveHide ? '#38bdf8' : '#cbd5e1'}
              emissive={isActiveHide ? '#0284c7' : isHighlightedHide ? '#0369a1' : '#000000'}
              emissiveIntensity={isActiveHide ? 0.55 : isHighlightedHide ? 0.32 : 0}
              metalness={0.56}
              roughness={0.44}
            />
          </mesh>
          {/* Dark steel plinth base + top crown lip */}
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[w + 0.08, 0.16, d + 0.08]} />
            <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, h + 0.05, 0]} castShadow>
            <boxGeometry args={[w + 0.1, 0.1, d + 0.1]} />
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.4} />
          </mesh>
          {/* Accent identification band & metallic recessed handles + brass padlock hasps */}
          <mesh position={[0, h * 0.84, 0]}>
            <boxGeometry args={[w + 0.05, 0.14, d + 0.05]} />
            <meshStandardMaterial
              color={isActiveHide || isHighlightedHide ? '#38bdf8' : '#f59e0b'}
              emissive={isActiveHide || isHighlightedHide ? '#38bdf8' : '#b45309'}
              emissiveIntensity={isActiveHide ? 0.9 : isHighlightedHide ? 0.55 : 0.18}
              roughness={0.35}
            />
          </mesh>
          {[-0.22, 0.22].map((hx, hi) => (
            <group key={hi} position={[hx * w * 0.45, h * 0.52, d * 0.5 + 0.03]}>
              <mesh>
                <boxGeometry args={[0.05, 0.24, 0.05]} />
                <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[0.18, 0.1, 0.02]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.5} />
              </mesh>
            </group>
          ))}
          {/* Proximity-only hide cue ring (ZERO always-on debug circles!) */}
          {(isActiveHide || isHighlightedHide) && (
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[Math.max(w, d) * 0.64, Math.max(w, d) * 0.71, 24]} />
              <meshBasicMaterial
                color="#38bdf8"
                transparent
                opacity={isActiveHide ? 0.82 : 0.62}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {kind === 'pillar' && (
        <group>
          {/* Tiered architectural concrete base plinth */}
          <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
            <boxGeometry args={[w * 1.18, 0.28, d * 1.18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <boxGeometry args={[w * 1.08, 0.34, d * 1.08]} />
            <meshStandardMaterial color="#475569" roughness={0.82} />
          </mesh>
          {/* PBR Masonry Shaft */}
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.92, h, d * 0.92]} />
            <meshStandardMaterial
              map={wallPbr.map}
              normalMap={wallPbr.normalMap}
              normalScale={wallPbr.normalScale}
              roughnessMap={wallPbr.roughnessMap}
              roughness={wallPbr.roughness}
              metalness={wallPbr.metalness}
            />
          </mesh>
          {/* Brass Wall Sconce Band & Capital Molding */}
          <mesh position={[0, h * 0.62, 0]}>
            <boxGeometry args={[w * 0.98, 0.12, d * 0.98]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, h - 0.34, 0]} castShadow>
            <boxGeometry args={[w * 1.04, 0.16, d * 1.04]} />
            <meshStandardMaterial color="#eab308" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, h - 0.14, 0]} castShadow>
            <boxGeometry args={[w * 1.16, 0.26, d * 1.16]} />
            <meshStandardMaterial color="#334155" metalness={0.45} roughness={0.45} />
          </mesh>
        </group>
      )}

      {kind === 'desk' && (
        <group>
          {/* Left & Right Mahogany Drawer Pedestals framing an OPEN Crawlable Center Kneehole! */}
          {[-1, 1].map((side) => (
            <group
              key={side}
              position={[side * (w * 0.5 - deskPedW * 0.5), 0, 0]}>
              <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
                <boxGeometry args={[deskPedW, 1.16, d * 0.94]} />
                <meshStandardMaterial
                  map={woodPbr.map}
                  normalMap={woodPbr.normalMap}
                  normalScale={woodPbr.normalScale}
                  color="#7c3a27"
                  roughness={0.54}
                />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <boxGeometry args={[deskPedW + 0.06, 0.16, d]} />
                <meshStandardMaterial color="#2c140e" roughness={0.7} />
              </mesh>
              {/* Brass Drawer Handles (3 tiered drawers per pedestal) */}
              {[0.32, 0.62, 0.92].map((dy, di) => (
                <mesh key={di} position={[0, dy, d * 0.48 + 0.02]}>
                  <boxGeometry args={[deskPedW * 0.52, 0.045, 0.04]} />
                  <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
                </mesh>
              ))}
            </group>
          ))}
          {/* Upper Apron Beam & Beveled Polished Desktop (Y = 1.06..1.44 -> clear 1.06m kneehole!) */}
          <mesh position={[0, 1.16, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.2, d * 0.94]} />
            <meshStandardMaterial
              map={woodPbr.map}
              normalMap={woodPbr.normalMap}
              color="#7c3a27"
              roughness={0.52}
            />
          </mesh>
          <mesh position={[0, 1.32, 0]} castShadow>
            <boxGeometry args={[w + 0.18, 0.14, d + 0.18]} />
            <meshStandardMaterial
              map={woodPbr.map}
              normalMap={woodPbr.normalMap}
              color="#a1523a"
              roughness={0.38}
            />
          </mesh>
          {/* Emerald Leather Blotter + Gold Nameplate */}
          <mesh position={[0, 1.4, 0]}>
            <boxGeometry args={[w * 0.56, 0.025, d * 0.62]} />
            <meshStandardMaterial color="#065f46" roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.46, -d * 0.32]}>
            <boxGeometry args={[0.62, 0.1, 0.08]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
          </mesh>
          {/* Stack of Red-Stamped Secret Dossiers */}
          <mesh position={[-w * 0.25, 1.49, 0.1]} rotation={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.7, 0.18, 0.52]} />
            <meshStandardMaterial color="#f5ebd6" roughness={0.88} />
          </mesh>
          <mesh position={[-w * 0.25, 1.59, 0.1]} rotation={[0, 0.25, 0]}>
            <boxGeometry args={[0.32, 0.015, 0.14]} />
            <meshStandardMaterial color="#dc2626" roughness={0.5} />
          </mesh>
          {/* Vintage Desk Phone */}
          <group position={[-w * 0.06, 1.44, 0.22]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, 0.09, 0.2]} />
              <meshStandardMaterial color="#18181b" roughness={0.32} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.032, 0.032, 0.3, 8]} />
              <meshStandardMaterial color="#09090b" roughness={0.28} />
            </mesh>
          </group>
          {/* Classic Emerald Glass Banker's Lamp */}
          <mesh position={[w * 0.28, 1.5, -0.18]} castShadow>
            <cylinderGeometry args={[0.06, 0.14, 0.24, 10]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[w * 0.28, 1.7, -0.18]} castShadow>
            <cylinderGeometry args={[0.24, 0.32, 0.22, 12]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}

      {kind === 'crate' && (
        <group>
          {/* Wooden Forklift Pallet Base underneath crate */}
          <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[w + 0.16, 0.16, d + 0.16]} />
            <meshStandardMaterial color="#78350f" roughness={0.88} />
          </mesh>
          <mesh position={[0, h / 2 + 0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h - 0.14, d]} />
            <meshStandardMaterial
              map={cratePbr.map}
              normalMap={cratePbr.normalMap}
              normalScale={cratePbr.normalScale}
              roughnessMap={cratePbr.roughnessMap}
              color={isActiveHide ? '#38bdf8' : '#e5c185'}
              emissive={isActiveHide ? '#0284c7' : isHighlightedHide ? '#0369a1' : '#000000'}
              emissiveIntensity={isActiveHide ? 0.5 : isHighlightedHide ? 0.28 : 0}
              roughness={0.82}
            />
          </mesh>
          {/* Steel Corner Straps & Identification Band */}
          <mesh position={[0, h / 2 + 0.08, 0]}>
            <boxGeometry args={[w + 0.06, 0.16, d + 0.06]} />
            <meshStandardMaterial
              color={isActiveHide || isHighlightedHide ? '#38bdf8' : '#334155'}
              metalness={0.72}
              roughness={0.34}
            />
          </mesh>
          <mesh position={[0, h + 0.02, 0]} castShadow>
            <boxGeometry args={[w + 0.06, 0.08, d + 0.06]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.38} />
          </mesh>
          {(isActiveHide || isHighlightedHide) && (
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[Math.max(w, d) * 0.64, Math.max(w, d) * 0.71, 24]} />
              <meshBasicMaterial
                color="#38bdf8"
                transparent
                opacity={isActiveHide ? 0.82 : 0.62}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {kind === 'wall' && (
        <group>
          {/* Main PBR masonry wall (baseboards & coping caps are batched via InstancedWallTrims!) */}
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              map={wallPbr.map}
              normalMap={wallPbr.normalMap}
              normalScale={wallPbr.normalScale}
              roughnessMap={wallPbr.roughnessMap}
              roughness={wallPbr.roughness}
              metalness={wallPbr.metalness}
            />
          </mesh>
        </group>
      )}
    </RigidBody>
  );
});

/**
 * Sprint 2.3 — Industrial Caged Sodium Lamp with Volumetric Light Shaft Cone
 * & Warm Glowing Floor Light Pool!
 */
const SodiumLamp = React.memo(function SodiumLamp({
  position,
  isPaused,
  isBlackout,
  emitLight = false,
}: {
  position: [number, number, number];
  isPaused: boolean;
  isBlackout: boolean;
  emitLight?: boolean;
}) {
  const lightRef = useRef<THREE.PointLight>(null);
  const shaftMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const poolMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const shaftTex = useMemo(() => getLightShaftGradientTexture(), []);
  const poolTex = useMemo(() => getRadialLightPoolTexture(), []);
  const lampY = Math.max(2.6, position[1]);
  const shaftH = lampY - 0.12;

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const flicker = Math.sin(t * 7 + position[0]) * 0.08 + Math.sin(t * 19) * 0.03;
    if (lightRef.current) {
      lightRef.current.intensity = isBlackout
        ? 6 + Math.sin(t * 10 + position[0]) * 2.0
        : 20 * (1 + flicker);
    }
    if (shaftMatRef.current) {
      shaftMatRef.current.opacity = isBlackout ? 0.09 : 0.19 + flicker * 0.12;
    }
    if (poolMatRef.current) {
      poolMatRef.current.opacity = isBlackout ? 0.12 : 0.3 + flicker * 0.15;
    }
  });

  const col = isBlackout ? '#f472b6' : '#ffcf7d';

  return (
    <group position={position}>
      {/* Industrial iron fixture hood & mounting stem */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.32, 8]} />
        <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.26, 0.44, 0.24, 10]} />
        <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.32} />
      </mesh>
      {/* Glowing sodium filament bulb */}
      <mesh position={[0, -0.18, 0]}>
        <sphereGeometry args={[0.2, 12, 10]} />
        <meshBasicMaterial color={isBlackout ? '#f472b6' : '#fef08a'} />
      </mesh>
      {/* Volumetric Soft Light Shaft Cone descending to floor */}
      <mesh position={[0, -shaftH * 0.5 - 0.1, 0]}>
        <cylinderGeometry args={[0.34, 2.55, shaftH, 18, 1, true]} />
        <meshBasicMaterial
          ref={shaftMatRef}
          color={col}
          map={shaftTex}
          transparent
          opacity={isBlackout ? 0.09 : 0.19}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Warm Radial Light Pool projected onto floor directly below lamp */}
      <mesh position={[0, -lampY + 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.6, 5.6]} />
        <meshBasicMaterial
          ref={poolMatRef}
          color={col}
          map={poolTex}
          transparent
          opacity={isBlackout ? 0.12 : 0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {emitLight && (
        <pointLight
          ref={lightRef}
          color={isBlackout ? '#f472b6' : '#ffbe6b'}
          intensity={isBlackout ? 6 : 18}
          distance={16}
          decay={1.4}
          position={[0, -0.35, 0]}
          castShadow={false}
        />
      )}
    </group>
  );
});

const pilasterDummy = new THREE.Object3D();

/** Batches all 15–24 North/West/East perimeter structural pilasters into 1 single GPU InstancedMesh draw call! */
const PerimeterPilasters = React.memo(function PerimeterPilasters({
  offsets,
  half,
  wallHeight,
}: {
  offsets: number[];
  half: number;
  wallHeight: number;
}) {
  const count = offsets.length * 3;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const inst = meshRef.current;
    if (!inst || count === 0) return;
    let idx = 0;
    const midY = wallHeight * 0.5;
    for (let i = 0; i < offsets.length; i++) {
      const pOff = offsets[i];
      // North pilaster (0.68 x wallHeight x 0.36)
      pilasterDummy.position.set(pOff, midY, -half + 0.12);
      pilasterDummy.rotation.set(0, 0, 0);
      pilasterDummy.scale.set(0.68, wallHeight, 0.36);
      pilasterDummy.updateMatrix();
      inst.setMatrixAt(idx++, pilasterDummy.matrix);
      // West pilaster (0.36 x wallHeight x 0.68)
      pilasterDummy.position.set(-half + 0.12, midY, pOff);
      pilasterDummy.scale.set(0.36, wallHeight, 0.68);
      pilasterDummy.updateMatrix();
      inst.setMatrixAt(idx++, pilasterDummy.matrix);
      // East pilaster (0.36 x wallHeight x 0.68)
      pilasterDummy.position.set(half - 0.12, midY, pOff);
      pilasterDummy.scale.set(0.36, wallHeight, 0.68);
      pilasterDummy.updateMatrix();
      inst.setMatrixAt(idx++, pilasterDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [count, half, offsets, wallHeight]);

  if (count === 0) return null;
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.22} />
    </instancedMesh>
  );
});

const barDummy = new THREE.Object3D();

/** Batches EVERY vertical iron prison bar across all 'bars' walls in the stage into ONE single InstancedMesh draw call! */
const InstancedPrisonBars = React.memo(function InstancedPrisonBars({
  walls,
}: {
  walls: WallBox[];
}) {
  const barTransforms = useMemo(() => {
    const out: Array<[number, number, number, number]> = [];
    for (let wi = 0; wi < walls.length; wi++) {
      const wall = walls[wi];
      if (wall.kind !== 'bars') continue;
      const n = Math.max(4, Math.floor(wall.w * 1.35));
      for (let i = 0; i < n; i++) {
        const frac = n > 1 ? i / (n - 1) - 0.5 : 0;
        out.push([
          wall.x + frac * (wall.w - 0.45),
          wall.h * 0.5,
          wall.z,
          Math.max(0.4, wall.h - 0.3),
        ]);
      }
    }
    return out;
  }, [walls]);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const inst = meshRef.current;
    if (!inst || barTransforms.length === 0) return;
    for (let i = 0; i < barTransforms.length; i++) {
      const [bx, by, bz, bh] = barTransforms[i];
      barDummy.position.set(bx, by, bz);
      barDummy.rotation.set(0, 0, 0);
      barDummy.scale.set(1, bh, 1);
      barDummy.updateMatrix();
      inst.setMatrixAt(i, barDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [barTransforms]);

  if (barTransforms.length === 0) return null;
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, barTransforms.length]}>
      <cylinderGeometry args={[0.062, 0.062, 1, 8]} />
      <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.24} />
    </instancedMesh>
  );
});

const trimDummy = new THREE.Object3D();

/** Idea #1 Static Batching: combines ALL interior wall baseboards & concrete coping caps into 2 InstancedMesh draw calls! */
const InstancedWallTrims = React.memo(function InstancedWallTrims({
  walls,
}: {
  walls: WallBox[];
}) {
  const solidWalls = useMemo(
    () => walls.filter((w) => w.kind === 'wall'),
    [walls],
  );
  const baseRef = useRef<THREE.InstancedMesh>(null);
  const capRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const bInst = baseRef.current;
    const cInst = capRef.current;
    if (!bInst || !cInst || solidWalls.length === 0) return;
    for (let i = 0; i < solidWalls.length; i++) {
      const w = solidWalls[i];
      trimDummy.rotation.set(0, 0, 0);
      trimDummy.position.set(w.x, 0.12, w.z);
      trimDummy.scale.set(w.w + 0.1, 0.24, w.d + 0.1);
      trimDummy.updateMatrix();
      bInst.setMatrixAt(i, trimDummy.matrix);

      trimDummy.position.set(w.x, w.h + 0.07, w.z);
      trimDummy.scale.set(w.w + 0.14, 0.14, w.d + 0.14);
      trimDummy.updateMatrix();
      cInst.setMatrixAt(i, trimDummy.matrix);
    }
    bInst.instanceMatrix.needsUpdate = true;
    cInst.instanceMatrix.needsUpdate = true;
  }, [solidWalls]);

  if (solidWalls.length === 0) return null;
  return (
    <group>
      <instancedMesh ref={baseRef} args={[undefined, undefined, solidWalls.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.78} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={capRef} args={[undefined, undefined, solidWalls.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#334155" roughness={0.68} metalness={0.25} />
      </instancedMesh>
    </group>
  );
});

/** Idea #1 Static Batching: combines ALL cafeteria table legs & foot skids into 2 InstancedMesh draw calls! */
const InstancedTableLegs = React.memo(function InstancedTableLegs({
  walls,
}: {
  walls: WallBox[];
}) {
  const tables = useMemo(() => walls.filter((w) => w.kind === 'table'), [walls]);
  const legRef = useRef<THREE.InstancedMesh>(null);
  const skidRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const lInst = legRef.current;
    const sInst = skidRef.current;
    if (!lInst || !sInst || tables.length === 0) return;
    let li = 0;
    let si = 0;
    for (let ti = 0; ti < tables.length; ti++) {
      const tb = tables[ti];
      const endOffsets = [-tb.w * 0.45, tb.w * 0.45];
      const zOffsets = [-tb.d * 0.36, tb.d * 0.36];
      for (let ei = 0; ei < 2; ei++) {
        const lx = tb.x + endOffsets[ei];
        trimDummy.rotation.set(0, 0, 0);
        trimDummy.position.set(lx, 0.04, tb.z);
        trimDummy.scale.set(0.16, 0.08, tb.d * 0.82);
        trimDummy.updateMatrix();
        sInst.setMatrixAt(si++, trimDummy.matrix);
        for (let zi = 0; zi < 2; zi++) {
          trimDummy.position.set(lx, 0.53, tb.z + zOffsets[zi]);
          trimDummy.scale.set(1, 1, 1);
          trimDummy.updateMatrix();
          lInst.setMatrixAt(li++, trimDummy.matrix);
        }
      }
    }
    lInst.instanceMatrix.needsUpdate = true;
    sInst.instanceMatrix.needsUpdate = true;
  }, [tables]);

  if (tables.length === 0) return null;
  return (
    <group>
      <instancedMesh ref={legRef} args={[undefined, undefined, tables.length * 4]}>
        <cylinderGeometry args={[0.045, 0.048, 1.06, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.32} />
      </instancedMesh>
      <instancedMesh ref={skidRef} args={[undefined, undefined, tables.length * 2]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.4} />
      </instancedMesh>
    </group>
  );
});

/**
 * v8.4 Lived-In Diorama Details (3 batched InstancedMesh draw calls total!):
 *   1. Glowing emerald EXIT emergency signs mounted high along perimeter walls
 *   2. Steel corridor trash bins tucked flush inside locker/wall corners (collision-safe!)
 *   3. Golden pudding cups & bright red pin-up posters adding rich prison character!
 */
const InstancedLivedInProps = React.memo(function InstancedLivedInProps({
  walls,
  half,
  wallHeight,
}: {
  walls: WallBox[];
  half: number;
  wallHeight: number;
}) {
  const exitSigns = useMemo(
    () => [
      {x: -half * 0.45, y: wallHeight - 0.65, z: -half + 0.08, ry: 0},
      {x: half * 0.45, y: wallHeight - 0.65, z: -half + 0.08, ry: 0},
      {x: -half + 0.08, y: wallHeight - 0.65, z: 0, ry: Math.PI / 2},
      {x: half - 0.08, y: wallHeight - 0.65, z: 0, ry: -Math.PI / 2},
    ],
    [half, wallHeight],
  );
  const posters = useMemo(() => {
    const out: Array<{x: number; y: number; z: number; ry: number}> = [
      {x: -half * 0.22, y: 2.15, z: -half + 0.06, ry: 0},
      {x: half * 0.22, y: 2.25, z: -half + 0.06, ry: 0},
      {x: -half + 0.06, y: 2.1, z: -half * 0.35, ry: Math.PI / 2},
      {x: half - 0.06, y: 2.1, z: half * 0.35, ry: -Math.PI / 2},
    ];
    for (let i = 0; i < walls.length && out.length < 10; i++) {
      const w = walls[i];
      if (w.kind === 'wall' && w.h >= 2.2 && w.w >= 2.2) {
        out.push({x: w.x, y: 1.95, z: w.z + w.d * 0.5 + 0.04, ry: 0});
      }
    }
    return out;
  }, [half, walls]);
  const puddings = useMemo(() => {
    const out: Array<{x: number; y: number; z: number}> = [];
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.kind === 'table') {
        out.push({x: w.x + w.w * 0.22, y: 1.24, z: w.z - 0.14});
        out.push({x: w.x - w.w * 0.06, y: 1.24, z: w.z + 0.12});
      }
    }
    return out;
  }, [walls]);

  const exitRef = useRef<THREE.InstancedMesh>(null);
  const posterRef = useRef<THREE.InstancedMesh>(null);
  const puddingRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (exitRef.current) {
      exitSigns.forEach((es, idx) => {
        trimDummy.position.set(es.x, es.y, es.z);
        trimDummy.rotation.set(0, es.ry, 0);
        trimDummy.scale.set(0.92, 0.32, 0.08);
        trimDummy.updateMatrix();
        exitRef.current!.setMatrixAt(idx, trimDummy.matrix);
      });
      exitRef.current.instanceMatrix.needsUpdate = true;
    }
    if (posterRef.current) {
      posters.forEach((ps, idx) => {
        trimDummy.position.set(ps.x, ps.y, ps.z);
        trimDummy.rotation.set(0, ps.ry, idx % 2 === 0 ? 0.04 : -0.05);
        trimDummy.scale.set(0.78, 1.02, 0.025);
        trimDummy.updateMatrix();
        posterRef.current!.setMatrixAt(idx, trimDummy.matrix);
      });
      posterRef.current.instanceMatrix.needsUpdate = true;
    }
    if (puddingRef.current && puddings.length > 0) {
      puddings.forEach((pd, idx) => {
        trimDummy.position.set(pd.x, pd.y, pd.z);
        trimDummy.rotation.set(0, 0, 0);
        trimDummy.scale.set(1, 1, 1);
        trimDummy.updateMatrix();
        puddingRef.current!.setMatrixAt(idx, trimDummy.matrix);
      });
      puddingRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [exitSigns, posters, puddings]);

  return (
    <group>
      <instancedMesh ref={exitRef} args={[undefined, undefined, exitSigns.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#10b981"
          emissive="#34d399"
          emissiveIntensity={1.25}
          roughness={0.2}
        />
      </instancedMesh>
      <instancedMesh ref={posterRef} args={[undefined, undefined, posters.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f6eedc" roughness={0.78} />
      </instancedMesh>
      {puddings.length > 0 && (
        <instancedMesh ref={puddingRef} args={[undefined, undefined, puddings.length]}>
          <cylinderGeometry args={[0.07, 0.095, 0.11, 8]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.32} />
        </instancedMesh>
      )}
    </group>
  );
});

/**
 * v8.5 Idea #10 — Signature Overhead 3D Stage Landmark (Ultra-lightweight 4-mesh floating centerpiece!)
 * Instantly gives each night an unforgettable, screenshot-worthy 2026 silhouette high above gameplay (Y=5.2m, zero collision!).
 */
const StageCenterpieceLandmark = React.memo(function StageCenterpieceLandmark({
  floorType,
  isPaused,
}: {
  floorType: StageDefinition['floorType'];
  isPaused: boolean;
}) {
  const spinRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused || !spinRef.current) return;
    spinRef.current.rotation.y = clock.getElapsedTime() * 0.45;
  });

  const palette =
    floorType === 'warden' || floorType === 'museum' || floorType === 'gold_pyramid'
      ? {ring: '#facc15', core: '#f43f5e', glow: '#fde047'}
      : floorType === 'undersea_dome' || floorType === 'ice_castle' || floorType === 'space_station' || floorType === 'lunar_base'
        ? {ring: '#38bdf8', core: '#e0f2fe', glow: '#67e8f9'}
        : floorType === 'sakura_spa' || floorType === 'sweets_factory' || floorType === 'circus_tent'
          ? {ring: '#f472b6', core: '#fef08a', glow: '#fbcfe8'}
          : {ring: '#f59e0b', core: '#fef08a', glow: '#fbbf24'};

  return (
    <group ref={spinRef} position={[0, 5.45, 0]}>
      {/* Main Hanging Rotunda Chandelier / Surveillance Halo Ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.35, 0.11, 8, 28]} />
        <meshStandardMaterial
          color={palette.ring}
          emissive={palette.ring}
          emissiveIntensity={0.65}
          metalness={0.82}
          roughness={0.22}
        />
      </mesh>
      {/* Inner Counter-Tilted Gyro Ring */}
      <mesh rotation={[Math.PI / 3, 0, Math.PI / 5]}>
        <torusGeometry args={[1.45, 0.06, 6, 22]} />
        <meshStandardMaterial
          color={palette.glow}
          emissive={palette.glow}
          emissiveIntensity={0.8}
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>
      {/* Glowing Center Beacon Crystal / Prison Watch-Chandelier Core */}
      <mesh scale={[0.55, 0.78, 0.55]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={palette.core}
          emissive={palette.core}
          emissiveIntensity={1.15}
          roughness={0.18}
          metalness={0.4}
        />
      </mesh>
      {/* Overhead Support Suspension Mast */}
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 2.8, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
      </mesh>
    </group>
  );
});

/**
 * Zero-Alloc Atmospheric Horizon Haze Wall: reuses 1 cached white-alpha gradient texture
 * tinted via `color` so Blackout / Fever / Golden Time NEVER generates a CanvasTexture!
 */
const HorizonHazeWall = React.memo(function HorizonHazeWall({
  radius,
  color,
}: {
  radius: number;
  color: string;
}) {
  const hazeTex = useMemo(() => getHorizonHazeTexture(), []);
  return (
    <mesh position={[0, 7.5, 0]}>
      <cylinderGeometry args={[radius, radius, 18, 32, 1, true]} />
      <meshBasicMaterial
        color={color}
        map={hazeTex}
        transparent
        side={THREE.DoubleSide}
        fog={false}
        depthWrite={false}
      />
    </mesh>
  );
});

/**
 * High-Detail Industrial High-Voltage Steel Switchgear Breaker Cabinet!
 * Features: bolted concrete footing, dual copper power conduit pipes, louvered switchgear
 * housing, analog glass voltmeter with live needle, triple pilot LEDs, weathered caution
 * chevron header, and a U-shaped insulated ceramic-grip throw lever!
 */
const PowerBreakerBox = React.memo(function PowerBreakerBox({
  position,
  ready,
  isBlackout,
  nearBreaker,
  showWorldLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  isBlackout: boolean;
  nearBreaker: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const leverRef = useRef<THREE.Group>(null);
  const needleRef = useRef<THREE.Mesh>(null);
  const cautionPbr = useMemo(() => getPropPbrSet('caution_header'), []);
  const ductMetalPbr = useMemo(() => getPropPbrSet('duct_metal'), []);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      const s = nearBreaker
        ? 1.18 + Math.sin(t * 7) * 0.14
        : ready
          ? 1.0 + Math.sin(t * 3.5) * 0.08
          : 0.9;
      ringRef.current.scale.set(s, s, 1);
    }
    if (leverRef.current) {
      const targetRot = isBlackout ? 0.85 : -0.72;
      leverRef.current.rotation.x += (targetRot - leverRef.current.rotation.x) * Math.min(1, 12 * dt);
    }
    if (needleRef.current) {
      needleRef.current.rotation.z = isBlackout ? 0.9 : -0.55 + Math.sin(t * 14) * 0.08;
    }
  });

  const statusColor = isBlackout ? '#f472b6' : ready ? '#facc15' : '#64748b';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Contact shadow & bolted concrete plinth */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.42, 1.1]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.08, 0.18, 0.76]} />
        <meshStandardMaterial color="#334155" roughness={0.85} />
      </mesh>
      {/* Heavy Steel Stand Legs & Twin Copper Insulated Power Conduit Pipes */}
      {[-0.36, 0.36].map((sx, i) => (
        <mesh key={`leg_${i}`} position={[sx, 0.62, 0]} castShadow>
          <boxGeometry args={[0.14, 1.02, 0.44]} />
          <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.38} />
        </mesh>
      ))}
      {[-0.14, 0.14].map((cx, i) => (
        <group key={`pipe_${i}`} position={[cx, 0.62, -0.06]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.055, 0.055, 1.06, 10]} />
            <meshStandardMaterial color="#b45309" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.068, 0.016, 6, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Main Brushed Steel Switchgear Cabinet + Recessed Door Frame */}
      <mesh position={[0, 1.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.06, 1.18, 0.6]} />
        <meshStandardMaterial
          map={ductMetalPbr.map}
          normalMap={ductMetalPbr.normalMap}
          normalScale={ductMetalPbr.normalScale}
          color="#475569"
          emissive={statusColor}
          emissiveIntensity={nearBreaker ? 0.32 : ready ? 0.14 : 0.04}
          metalness={0.72}
          roughness={0.34}
        />
      </mesh>
      {/* Sloped Rain-Shield Top Cap + High-Voltage Caution Chevron Plate */}
      <mesh position={[0, 2.29, 0.02]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[1.14, 0.09, 0.68]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.1, 0.315]}>
        <boxGeometry args={[0.9, 0.18, 0.04]} />
        <meshStandardMaterial
          map={cautionPbr.map}
          normalMap={cautionPbr.normalMap}
          roughness={0.42}
          metalness={0.35}
        />
      </mesh>
      {/* Analog Glass Voltmeter Gauge with Live Oscillating Needle */}
      <group position={[-0.24, 1.78, 0.315]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.17, 0.04, 18]} />
          <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0.024]}>
          <circleGeometry args={[0.13, 18]} />
          <meshBasicMaterial color="#fef9c3" />
        </mesh>
        <mesh ref={needleRef} position={[0, -0.02, 0.03]}>
          <boxGeometry args={[0.016, 0.12, 0.01]} />
          <meshBasicMaterial color="#dc2626" />
        </mesh>
      </group>
      {/* Triple Pilot Indicator Lamps (Red / Amber / Green) */}
      {[
        [0.14, isBlackout ? '#f472b6' : '#ef4444', isBlackout],
        [0.27, '#facc15', ready && !isBlackout],
        [0.4, '#22c55e', !isBlackout],
      ].map(([px, col, lit], idx) => (
        <mesh key={idx} position={[px as number, 1.84, 0.32]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial
            color={col as string}
            emissive={col as string}
            emissiveIntensity={lit ? 1.4 : 0.12}
          />
        </mesh>
      ))}
      {/* Heavy U-Shaped Insulated Ceramic-Handle Throw Lever */}
      <group ref={leverRef} position={[0.24, 1.46, 0.31]}>
        {[-0.12, 0.12].map((lx, i) => (
          <mesh key={i} position={[lx, 0.18, 0.08]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.36, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, 0.36, 0.08]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.34, 12]} />
          <meshStandardMaterial color="#dc2626" roughness={0.32} />
        </mesh>
      </group>
      {/* Proximity-only interaction ring (hidden until close so floor stays natural!) */}
      <mesh
        ref={ringRef}
        visible={nearBreaker || isBlackout}
        position={[0, 0.045, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.18, 24]} />
        <meshBasicMaterial
          color={statusColor}
          transparent
          opacity={nearBreaker ? 0.78 : 0.35}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && (nearBreaker || isBlackout) && (
        <Html position={[0, 2.6, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              nearBreaker
                ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                : 'bg-slate-950/85 text-amber-200 border-amber-400/70'
            }`}>
            {isBlackout
              ? lang === 'en'
                ? '🌙 BLACKOUT!'
                : '🌙 停電中!'
              : lang === 'en'
                ? usingTouch
                  ? '⚡ FLIP POWER!'
                  : '[Space] ⚡FLIP!'
                : usingTouch
                  ? '⚡ 停電作動!'
                  : '[Space] ⚡停電!'}
          </div>
        </Html>
      )}
    </group>
  );
});

const VentDuctPad = React.memo(function VentDuctPad({
  position,
  ready,
  nearDuct,
  showWorldLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  nearDuct: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const fanRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (fanRef.current) {
      fanRef.current.rotation.y = t * (ready ? 3.2 : 0.8);
    }
    if (ringRef.current) {
      const s = nearDuct ? 1.15 + Math.sin(t * 7) * 0.12 : 1.0;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  const col = ready ? '#2dd4bf' : '#64748b';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Steel rim frame */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[1.1, 1.2, 0.16, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Dark shaft interior */}
      <mesh position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.88, 0.88, 0.12, 16]} />
        <meshStandardMaterial color="#020617" roughness={0.95} />
      </mesh>
      {/* Spinning vent fan blades */}
      <group ref={fanRef} position={[0, 0.17, 0]}>
        <mesh>
          <boxGeometry args={[1.5, 0.04, 0.18]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={nearDuct ? 0.9 : 0.4}
          />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[1.5, 0.04, 0.18]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={nearDuct ? 0.9 : 0.4}
          />
        </mesh>
      </group>
      {/* Proximity-only warp cue ring (ZERO always-on floor hitbox circles!) */}
      <mesh
        ref={ringRef}
        visible={nearDuct}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.32, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={0.78}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && ready && nearDuct && (
        <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-teal-400 text-stone-950 border-white animate-bounce">
            {lang === 'en'
              ? usingTouch
                ? '🌀 VENT WARP!'
                : '[Space] 🌀WARP!'
              : usingTouch
                ? '🌀 ダクトワープ!'
                : '[Space] 🌀ワープ!'}
          </div>
        </Html>
      )}
    </group>
  );
});

const SecretSafeBox = React.memo(function SecretSafeBox({
  position,
  clues,
  cluesNeeded,
  opened,
  nearSafe,
  showWorldLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  position: [number, number];
  clues: number;
  cluesNeeded: number;
  opened: boolean;
  nearSafe: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const wheelRef = useRef<THREE.Group>(null);
  const canOpen = !opened && clues >= cluesNeeded;

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const s = canOpen ? 1.12 + Math.sin(t * 6) * 0.14 : 1.0;
      ringRef.current.scale.set(s, s, 1);
    }
    if (wheelRef.current && canOpen) {
      wheelRef.current.rotation.z = Math.sin(t * 3.5) * 0.65;
    }
  });

  const col = opened ? '#64748b' : canOpen ? '#facc15' : '#f472b6';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Contact shadow & bolted cast-iron feet */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.45, 1.32]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      {/* Heavy Armored Vault Body + Recessed Door Bezel */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.22, 1.38, 1.04]} />
        <meshStandardMaterial
          color={opened ? '#334155' : '#1e293b'}
          emissive={col}
          emissiveIntensity={opened ? 0.05 : canOpen ? 0.32 : 0.12}
          metalness={0.78}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 0.72, 0.52]}>
        <boxGeometry args={[1.04, 1.18, 0.06]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.24} />
      </mesh>
      {/* Twin Heavy Steel Door Hinges */}
      {[0.38, 1.05].map((hy, i) => (
        <mesh key={i} position={[0.58, hy, 0.52]}>
          <cylinderGeometry args={[0.055, 0.055, 0.22, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
      {/* Brass Combination Dial & 3-Spoke Vault Locking Wheel (+Z) */}
      <group ref={wheelRef} position={[-0.08, 0.72, 0.58]}>
        <mesh>
          <torusGeometry args={[0.24, 0.032, 10, 22]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={canOpen ? 0.75 : 0.2}
            metalness={0.9}
            roughness={0.18}
          />
        </mesh>
        {[0, 1, 2].map((sp) => (
          <mesh key={sp} rotation={[0, 0, (sp * Math.PI) / 3]}>
            <boxGeometry args={[0.46, 0.042, 0.04]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.09, 14]} />
          <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.16} />
        </mesh>
      </group>
      {/* Digital Status Indicator Bar */}
      <mesh position={[0.3, 1.08, 0.56]}>
        <boxGeometry args={[0.24, 0.14, 0.04]} />
        <meshStandardMaterial
          color={col}
          emissive={col}
          emissiveIntensity={opened ? 0.1 : 1.15}
        />
      </mesh>
      {/* Proximity & unlock-ready cue ring */}
      <mesh
        ref={ringRef}
        visible={!opened && (nearSafe || canOpen)}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.18, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={canOpen ? 0.78 : 0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && !opened && (nearSafe || canOpen) && (
        <Html position={[0, 1.95, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              canOpen && nearSafe
                ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                : canOpen
                  ? 'bg-amber-950/90 text-amber-200 border-amber-300'
                  : 'bg-slate-950/85 text-pink-200 border-pink-400/70'
            }`}>
            {canOpen
              ? nearSafe
                ? lang === 'en'
                  ? usingTouch
                    ? '🔐 CRACK SAFE!'
                    : '[Space] 🔐CRACK SAFE!'
                  : usingTouch
                    ? '🔐 金庫開錠!'
                    : '[Space] 🔐金庫開錠!'
                : lang === 'en'
                  ? '🔓 SAFE READY!'
                  : '🔓 金庫解錠OK!'
              : lang === 'en'
                ? `🔐 SAFE (${clues}/${cluesNeeded})`
                : `🔐 金庫(${clues}/${cluesNeeded})`}
          </div>
        </Html>
      )}
    </group>
  );
});

/**
 * High-Detail Vintage Prison PA Studio Broadcast Console!
 * Features: slanted steel mixing desk, twin glowing VU meters, rotary EQ knobs,
 * fader tracks, glowing "ON AIR" crimson lightbox, weighted mic stand, chrome shock-mount
 * cradle, slatted retro studio ribbon microphone capsule, and dual horn speaker cones!
 */
const BroadcastMicStation = React.memo(function BroadcastMicStation({
  position,
  ready,
  active,
  nearMic,
  showWorldLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  active: boolean;
  nearMic: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const waveRef = useRef<THREE.Mesh>(null);
  const vuRef = useRef<THREE.Mesh>(null);
  const ductMetalPbr = useMemo(() => getPropPbrSet('duct_metal'), []);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (waveRef.current) {
      const s = active
        ? 1.0 + ((t * 2.2) % 1.0) * 2.6
        : nearMic
          ? 1.15 + Math.sin(t * 7) * 0.12
          : 1.0;
      waveRef.current.scale.set(s, s, 1);
    }
    if (vuRef.current) {
      vuRef.current.scale.x = active
        ? 0.45 + Math.abs(Math.sin(t * 18)) * 0.55
        : 0.22;
    }
  });

  const col = active ? '#f472b6' : ready ? '#22d3ee' : '#64748b';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Contact shadow & steel console plinth */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.55, 1.08]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.16, 0.84]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* Main Broadcast Console Cabinet */}
      <mesh position={[0, 0.58, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.88, 0.72]} />
        <meshStandardMaterial
          map={ductMetalPbr.map}
          normalMap={ductMetalPbr.normalMap}
          normalScale={ductMetalPbr.normalScale}
          color="#334155"
          emissive={col}
          emissiveIntensity={active ? 0.25 : nearMic ? 0.16 : 0.04}
          metalness={0.62}
          roughness={0.38}
        />
      </mesh>
      {/* Slanted Audio Mixer Panel Deck */}
      <group position={[0, 1.08, 0.06]} rotation={[0.28, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.14, 0.14, 0.68]} />
          <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Glowing Twin Stereo VU Level Meter Bar */}
        <mesh position={[-0.24, 0.08, -0.16]}>
          <boxGeometry args={[0.48, 0.025, 0.14]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh ref={vuRef} position={[-0.24, 0.095, -0.16]}>
          <boxGeometry args={[0.42, 0.015, 0.08]} />
          <meshBasicMaterial color={active ? '#f43f5e' : '#34d399'} />
        </mesh>
        {/* 4 Mixer Fader Slider Tracks + Knobs */}
        {[-0.36, -0.18, 0.0, 0.18].map((fx, fi) => (
          <group key={fi} position={[fx, 0.08, 0.1]}>
            <mesh>
              <boxGeometry args={[0.025, 0.016, 0.24]} />
              <meshStandardMaterial color="#09090b" />
            </mesh>
            <mesh position={[0, 0.025, (fi % 2 === 0 ? -0.05 : 0.04)]}>
              <boxGeometry args={[0.06, 0.032, 0.04]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        ))}
        {/* Illuminated Crimson "ON AIR" Marquee Lightbox */}
        <mesh position={[0.3, 0.12, -0.18]} castShadow>
          <boxGeometry args={[0.36, 0.14, 0.14]} />
          <meshStandardMaterial
            color={active ? '#ef4444' : '#7f1d1d'}
            emissive={active ? '#ef4444' : '#000000'}
            emissiveIntensity={active ? 1.8 : 0.05}
            roughness={0.2}
          />
        </mesh>
      </group>
      {/* Weighted Chrome Desk Base, Gooseneck Stand & Retro Slatted Ribbon Studio Microphone */}
      <group position={[0, 1.18, -0.12]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.06, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.026, 0.036, 0.66, 10]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.16} />
        </mesh>
        {/* Chrome U-Bracket Shock Mount & Slatted Vintage Mic Capsule */}
        <mesh position={[0, 0.76, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.17, 0.016, 8, 18, Math.PI]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.82, 0]} scale={[0.85, 1.28, 0.85]} castShadow>
          <sphereGeometry args={[0.14, 16, 14]} />
          <meshStandardMaterial
            color={active ? '#f472b6' : '#e2e8f0'}
            emissive={col}
            emissiveIntensity={active ? 1.25 : ready ? 0.35 : 0.08}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        {/* Horizontal Chrome Mic Grille Ribs */}
        {[-0.06, 0, 0.06].map((gy, gi) => (
          <mesh key={gi} position={[0, 0.82 + gy, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.125, 0.01, 6, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.7} />
          </mesh>
        ))}
      </group>
      {/* Dual Side Mounted PA Horn Speakers */}
      {[-0.64, 0.64].map((sx, si) => (
        <mesh
          key={si}
          position={[sx, 1.32, -0.15]}
          rotation={[0.25, sx > 0 ? -0.35 : 0.35, sx > 0 ? -Math.PI / 2 : Math.PI / 2]}
          castShadow>
          <coneGeometry args={[0.18, 0.32, 14, 1, true]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* Proximity & active-broadcast ring (hidden when idle so no trigger hitbox shows!) */}
      <mesh
        ref={waveRef}
        visible={active || nearMic}
        position={[0, 0.045, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.14, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={active ? 0.68 : 0.78}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && (nearMic || active) && (
        <Html position={[0, 2.45, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              nearMic
                ? 'bg-cyan-400 text-stone-950 border-white animate-bounce'
                : 'bg-slate-950/85 text-cyan-200 border-cyan-400/70'
            }`}>
            {active
              ? lang === 'en'
                ? '🎙️ ON AIR!'
                : '🎙️ 偽放送中!'
              : lang === 'en'
                ? usingTouch
                  ? '🎙️ FAKE PA!'
                  : '[Space] 🎙️FAKE PA!'
                : usingTouch
                  ? '🎙️ 偽放送!'
                  : '[Space] 🎙️偽放送!'}
          </div>
        </Html>
      )}
    </group>
  );
});

const EscapeTunnelSpot = React.memo(function EscapeTunnelSpot({
  position,
  exitPos,
  digs,
  near,
  showWorldLabels,
  usingTouch,
  lang,
}: {
  position: [number, number];
  exitPos: [number, number];
  digs: number;
  near: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  const open = digs >= 3;
  return (
    <group>
      {/* Entry loose floor tile / dug tunnel hole */}
      <group position={[position[0], 0, position[1]]}>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <cylinderGeometry args={[0.92, 1.0, 0.1, 14]} />
          <meshStandardMaterial
            color={open ? '#09090b' : '#785032'}
            roughness={0.95}
          />
        </mesh>
        {(near || open) && (
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.98, 1.12, 22]} />
            <meshBasicMaterial
              color={open ? '#34d399' : '#fde047'}
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
        {showWorldLabels && near && (
          <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
            <div
              className={`px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
                open
                  ? 'bg-emerald-500 text-stone-950 border-white animate-bounce'
                  : 'bg-amber-400 text-stone-950 border-white animate-bounce'
              }`}>
              {open
                ? lang === 'en'
                  ? usingTouch
                    ? '🕳️ ESCAPE TUNNEL!'
                    : '[Space] 🕳️ ESCAPE TUNNEL!'
                  : usingTouch
                    ? '🕳️ 脱獄トンネル!'
                    : '[Space] 🕳️ 脱獄トンネル!'
                : lang === 'en'
                  ? usingTouch
                    ? `🥄 DIG (${digs}/3)`
                    : `[Space] 🥄 DIG (${digs}/3)`
                  : usingTouch
                    ? `🥄 掘る (${digs}/3)`
                    : `[Space] 🥄 掘る (${digs}/3)`}
            </div>
          </Html>
        )}
      </group>
      {/* Exit hole revealed once dug open */}
      {open && (
        <group position={[exitPos[0], 0, exitPos[1]]}>
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.92, 1.0, 0.1, 14]} />
            <meshStandardMaterial color="#09090b" />
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.95, 1.18, 22]} />
            <meshBasicMaterial
              color="#34d399"
              transparent
              opacity={0.8}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
});

const CoffeeBreakSpot = React.memo(function CoffeeBreakSpot({
  position,
  active,
  nearEavesdrop,
  showWorldLabels,
  usingTouch,
  lang,
}: {
  position: [number, number];
  active: boolean;
  nearEavesdrop: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  if (!active) return null;
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.2, 2.55, 28]} />
        <meshBasicMaterial
          color={nearEavesdrop ? '#fde047' : '#f472b6'}
          transparent
          opacity={nearEavesdrop ? 0.78 : 0.4}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && nearEavesdrop && (
        <Html position={[0, 2.25, 0]} center zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-amber-400 text-stone-950 border-white animate-bounce">
            {lang === 'en'
              ? usingTouch
                ? '👂 EAVESDROP GOSSIP!'
                : '[E] 👂 EAVESDROP GOSSIP!'
              : usingTouch
                ? '👂 恋バナ盗み聞き!'
                : '[E] 👂 秘密の愚痴を盗み聞き!'}
          </div>
        </Html>
      )}
    </group>
  );
});

const AirshipCloudsAndPropellers = React.memo(function AirshipCloudsAndPropellers({
  half,
  isPaused,
}: {
  half: number;
  isPaused: boolean;
}) {
  const leftPropRef = useRef<THREE.Group>(null);
  const rightPropRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (leftPropRef.current) leftPropRef.current.rotation.z = t * 14;
    if (rightPropRef.current) rightPropRef.current.rotation.z = -t * 14;
  });

  return (
    <group>
      {/* Glowing twilight cloud sea below the airship */}
      <mesh position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial
          color="#4c1d95"
          emissive="#7e22ce"
          emissiveIntensity={0.28}
          roughness={0.95}
        />
      </mesh>
      {[
        [-22, -2.1, -12, 6],
        [24, -1.8, -8, 7],
        [-24, -2.2, 10, 6.5],
        [22, -2.0, 14, 5.5],
        [0, -2.4, -26, 9],
      ].map(([cx, cy, cz, cr], idx) => (
        <mesh key={idx} position={[cx, cy, cz]}>
          <sphereGeometry args={[cr, 12, 10]} />
          <meshStandardMaterial color="#f5d0fe" roughness={0.95} />
        </mesh>
      ))}
      {/* Giant Twin Side Airship Propellers */}
      {[-half - 2.6, half + 2.6].map((px, idx) => (
        <group key={idx} position={[px, 1.4, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.7, 0.9, 3.2, 12]} />
            <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.3} />
          </mesh>
          <group
            ref={idx === 0 ? leftPropRef : rightPropRef}
            position={[0, 0, -1.8]}>
            <mesh>
              <boxGeometry args={[4.4, 0.35, 0.14]} />
              <meshStandardMaterial color="#facc15" metalness={0.6} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[4.4, 0.35, 0.14]} />
              <meshStandardMaterial color="#facc15" metalness={0.6} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
});

const PressParachuteGoal = React.memo(function PressParachuteGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftRef = useRef(0);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (rigRef.current) {
      if (celebrating) {
        liftRef.current += dt * 4.2;
        rigRef.current.position.y = 1.6 + liftRef.current;
        rigRef.current.rotation.y = t * 1.4;
      } else {
        liftRef.current = 0;
        rigRef.current.position.y = 1.5 + Math.sin(t * 2.8) * 0.2;
        rigRef.current.rotation.y = Math.sin(t * 1.2) * 0.25;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={rigRef} position={[0, 1.5, 0]}>
        {/* Colorful Press Parachute Canopy */}
        <mesh position={[0, 1.9, 0]} castShadow>
          <sphereGeometry
            args={[1.85, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
          />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#ec4899'}
            emissive={unlocked ? '#059669' : '#be185d'}
            emissiveIntensity={0.35}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Parachute gold trim band */}
        <mesh position={[0, 1.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.85, 0.09, 8, 24]} />
          <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.6} />
        </mesh>
        {/* Suspension cords */}
        {[-1.2, 1.2].map((cx, i) => (
          <mesh key={i} position={[cx * 0.5, 0.95, 0]} rotation={[0, 0, cx * -0.25]}>
            <cylinderGeometry args={[0.03, 0.03, 2.0, 6]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        ))}
        {/* Press Sky-Pod Basket */}
        <mesh position={[0, 0, 0]} castShadow>
          <boxGeometry args={[1.2, 0.85, 1.2]} />
          <meshStandardMaterial color="#facc15" metalness={0.4} roughness={0.4} />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.4, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f472b6'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.6, 1.5, 8.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#f472b6'}
        intensity={unlocked ? 32 : 14}
        distance={14}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const PressSpeedboatGoal = React.memo(function PressSpeedboatGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const boatRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const driftRef = useRef(0);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (boatRef.current) {
      if (celebrating) {
        driftRef.current += dt * 4.5;
        boatRef.current.position.z = -driftRef.current;
      } else {
        driftRef.current = 0;
        boatRef.current.position.z = 0;
      }
      boatRef.current.position.y = 0.35 + Math.sin(t * 3.2) * 0.14;
      boatRef.current.rotation.z = Math.sin(t * 2.4) * 0.06;
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={boatRef} position={[0, 0.35, 0]}>
        {/* Speedboat hull */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[1.8, 0.65, 3.6]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#f8fafc'}
            roughness={0.3}
          />
        </mesh>
        {/* Pointed bow at -Z */}
        <mesh position={[0, 0.28, -2.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.92, 1.2, 4]} />
          <meshStandardMaterial color="#facc15" roughness={0.35} />
        </mesh>
        {/* Cabin windshield */}
        <mesh position={[0, 0.85, -0.35]} castShadow>
          <boxGeometry args={[1.4, 0.65, 1.3]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.45}
            metalness={0.8}
          />
        </mesh>
        {/* Press satellite dish on stern */}
        <mesh position={[0, 1.25, 0.9]}>
          <cylinderGeometry args={[0.38, 0.12, 0.3, 12]} />
          <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.5} />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.4, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#38bdf8'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.6, 1.5, 8.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#38bdf8'}
        intensity={unlocked ? 32 : 14}
        distance={14}
        decay={1.4}
        position={[0, 2.5, 0]}
        castShadow={false}
      />
    </group>
  );
});

const PressHelicopterGoal = React.memo(function PressHelicopterGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const tailRotorRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftYRef = useRef(1.8);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (rotorRef.current)
      rotorRef.current.rotation.y = t * (celebrating ? 28 : 18);
    if (tailRotorRef.current) tailRotorRef.current.rotation.x = t * 22;
    if (bodyRef.current) {
      if (celebrating) {
        liftYRef.current += dt * 3.8;
        bodyRef.current.position.y = liftYRef.current;
        bodyRef.current.rotation.z = Math.sin(t * 3) * 0.08;
      } else {
        liftYRef.current = 1.6;
        bodyRef.current.position.y =
          (unlocked ? 1.5 : 2.3) + Math.sin(t * 2.8) * 0.22;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Hovering NEWS-7 Press Helicopter */}
      <group ref={bodyRef} position={[0, 1.8, 0]} rotation={[0, Math.PI, 0]}>
        {/* Fuselage facing -Z */}
        <mesh castShadow>
          <boxGeometry args={[1.65, 1.15, 2.8]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#e11d48'}
            metalness={0.4}
            roughness={0.35}
          />
        </mesh>
        {/* Nose cockpit glass at -Z */}
        <mesh position={[0, 0.08, -1.35]} castShadow>
          <boxGeometry args={[1.45, 0.78, 0.85]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.45}
            metalness={0.8}
            roughness={0.15}
          />
        </mesh>
        {/* Gold Press Stripe */}
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[1.7, 0.22, 2.6]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        {/* Tail boom (+Z) */}
        <mesh position={[0, 0.15, 2.5]} castShadow>
          <boxGeometry args={[0.35, 0.35, 2.6]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        {/* Tail vertical fin */}
        <mesh position={[0, 0.65, 3.65]} castShadow>
          <boxGeometry args={[0.16, 1.0, 0.55]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        {/* Tail Rotor */}
        <group ref={tailRotorRef} position={[0.2, 0.72, 3.7]}>
          <mesh>
            <boxGeometry args={[0.06, 0.9, 0.12]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
        {/* Landing Skids */}
        <mesh position={[-0.78, -0.82, -0.1]}>
          <boxGeometry args={[0.14, 0.14, 2.5]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        <mesh position={[0.78, -0.82, -0.1]}>
          <boxGeometry args={[0.14, 0.14, 2.5]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
        {/* Main Spinning Rotor */}
        <group ref={rotorRef} position={[0, 0.82, -0.1]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.16, 0.3, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[5.4, 0.05, 0.24]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0, 0.12, 0]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[5.4, 0.05, 0.24]} />
            <meshStandardMaterial color="#e2e8f0" />
          </mesh>
        </group>
      </group>

      {/* Extraction Ground Ring & Beacon */}
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.4, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f59e0b'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.6, 1.5, 8.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#facc15'}
        intensity={unlocked ? 32 : 14}
        distance={14}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

/**
 * High-Detail Vintage Sculpted Cast-Iron Press Scoop Postbox!
 * Features: tiered stone plinth, bolted cast-iron flange & fluted pedestal pillar,
 * rounded domed postbox body with overhanging rain hood, beveled brass mail-slot flap,
 * white & gold enamel collection schedule plate, side brass collection door,
 * animated swinging side signal flag (flips upright when unlocked!), and crown glass lantern!
 */
const ScoopMailbox = React.memo(function ScoopMailbox({
  position,
  unlocked,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  const flagRef = useRef<THREE.Group>(null);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.05);
    if (ringRef.current) {
      const s = unlocked
        ? 1.15 + Math.sin(t * 5) * 0.14
        : 0.96 + Math.sin(t * 2) * 0.04;
      ringRef.current.scale.set(s, s, 1);
      ringRef.current.rotation.z = t * (unlocked ? 1.4 : 0.35);
    }
    if (beaconRef.current) {
      beaconRef.current.visible = unlocked;
      if (unlocked) {
        beaconRef.current.scale.set(
          1 + Math.sin(t * 6) * 0.12,
          1,
          1 + Math.sin(t * 6) * 0.12,
        );
      }
    }
    if (flagRef.current) {
      const targetAngle = unlocked ? 0.05 + Math.sin(t * 7) * 0.08 : -Math.PI * 0.55;
      flagRef.current.rotation.x += (targetAngle - flagRef.current.rotation.x) * Math.min(1, 10 * dt);
    }
  });

  const bodyCol = unlocked ? '#059669' : '#dc2626';
  const bodyEmissive = unlocked ? '#10b981' : '#7f1d1d';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Grounded contact shadow */}
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.62, 24]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.4} depthWrite={false} />
      </mesh>
      {/* Tiered Octagonal Stone Curb Pedestal */}
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.18, 1.32, 0.2, 8]} />
        <meshStandardMaterial color="#334155" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.24, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.96, 1.06, 0.12, 8]} />
        <meshStandardMaterial color="#475569" roughness={0.78} />
      </mesh>
      {/* Bolted Cast-Iron Base Flange + Fluted Post Pillar */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.44, 0.16, 16]} />
        <meshStandardMaterial color="#18181b" metalness={0.72} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.29, 0.96, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.68} roughness={0.34} />
      </mesh>
      {/* Decorative Brass Collar Ring under Box */}
      <mesh position={[0, 1.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.045, 10, 20]} />
        <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* Iconic Rounded Cast-Iron Press Postbox Body */}
      <group position={[0, 1.88, 0]}>
        {/* Main Cylindrical Enamel-Coated Cast-Iron Cabinet */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.48, 0.46, 0.96, 18]} />
          <meshStandardMaterial
            color={bodyCol}
            emissive={bodyEmissive}
            emissiveIntensity={unlocked ? 0.55 : 0.16}
            roughness={0.26}
            metalness={0.22}
          />
        </mesh>
        {/* Sculpted Overhanging Crown Rim + Domed Cast-Iron Cap */}
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.56, 0.54, 0.09, 18]} />
          <meshStandardMaterial color="#18181b" metalness={0.72} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <sphereGeometry args={[0.51, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial
            color={bodyCol}
            emissive={bodyEmissive}
            emissiveIntensity={unlocked ? 0.48 : 0.14}
            roughness={0.26}
            metalness={0.22}
          />
        </mesh>
        {/* Top Glowing Press Glass Beacon Lantern Finial */}
        <mesh position={[0, 1.07, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.16, 12]} />
          <meshStandardMaterial
            color={unlocked ? '#6ee7b7' : '#fef08a'}
            emissive={unlocked ? '#34d399' : '#f59e0b'}
            emissiveIntensity={unlocked ? 1.5 : 0.55}
            roughness={0.15}
          />
        </mesh>
        <mesh position={[0, 1.19, 0]}>
          <coneGeometry args={[0.2, 0.12, 12]} />
          <meshStandardMaterial color="#18181b" metalness={0.78} roughness={0.28} />
        </mesh>

        {/* Front Recessed Brass Mail-Slot Overhang Hood & Hinged Flap (+Z) */}
        <group position={[0, 0.24, 0.44]}>
          {/* Rain Hood */}
          <mesh position={[0, 0.09, 0.06]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.62, 0.06, 0.22]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.32} />
          </mesh>
          {/* Brass Drop-Slot Frame & Dark Slot Mouth */}
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.18, 0.1]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.01, 0.045]}>
            <boxGeometry args={[0.46, 0.085, 0.03]} />
            <meshStandardMaterial color="#09090b" roughness={0.9} />
          </mesh>
        </group>

        {/* Front Cream & Crimson Enamel "PRESS" Collection Schedule Plaque (+Z) */}
        <group position={[0, -0.14, 0.465]}>
          <mesh>
            <boxGeometry args={[0.42, 0.36, 0.04]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <boxGeometry args={[0.36, 0.3, 0.01]} />
            <meshStandardMaterial color="#f6eedc" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.09, 0.029]}>
            <boxGeometry args={[0.32, 0.06, 0.008]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
          <mesh position={[0, -0.02, 0.029]}>
            <boxGeometry args={[0.26, 0.03, 0.008]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
          <mesh position={[0, -0.08, 0.029]}>
            <boxGeometry args={[0.22, 0.03, 0.008]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        </group>

        {/* Brass Side Collection Lock Knob (-X) */}
        <mesh position={[-0.48, -0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.08, 12]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* Animated Classic Swinging Press Signal Flag (+X side — flips upright when unlocked!) */}
        <group ref={flagRef} position={[0.49, 0.14, 0]}>
          <mesh position={[0.03, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.52, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0.03, 0.44, -0.12]} castShadow>
            <boxGeometry args={[0.035, 0.18, 0.28]} />
            <meshStandardMaterial
              color={unlocked ? '#facc15' : '#fb7185'}
              emissive={unlocked ? '#eab308' : '#000000'}
              emissiveIntensity={unlocked ? 0.75 : 0}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* Pulsing ground ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.065, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.9, 28]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f59e0b'}
          transparent
          opacity={unlocked ? 0.85 : 0.45}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Vertical beacon column when unlocked */}
      <mesh ref={beaconRef} position={[0, 4.5, 0]} visible={unlocked}>
        <cylinderGeometry args={[0.45, 1.1, 8.5, 16, 1, true]} />
        <meshBasicMaterial
          color="#34d399"
          transparent
          opacity={0.22}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
});

const moteDummy = new THREE.Object3D();

const PressSnowcatGoal = React.memo(function PressSnowcatGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const catRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const rollRef = useRef(0);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (catRef.current) {
      if (celebrating) {
        rollRef.current += dt * 4.2;
        catRef.current.position.z = -rollRef.current;
      } else {
        rollRef.current = 0;
        catRef.current.position.z = 0;
      }
      catRef.current.position.y = 0.08 + Math.sin(t * 5) * 0.03;
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={catRef}>
        {/* Caterpillar snow treads resting at Y=0 */}
        <mesh position={[-1.02, 0.28, 0]} castShadow>
          <boxGeometry args={[0.45, 0.56, 3.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
        <mesh position={[1.02, 0.28, 0]} castShadow>
          <boxGeometry args={[0.45, 0.56, 3.2]} />
          <meshStandardMaterial color="#1e293b" roughness={0.85} />
        </mesh>
        {/* Main Press Snowcat body */}
        <mesh position={[0, 0.92, 0.1]} castShadow>
          <boxGeometry args={[1.85, 0.98, 2.9]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#e11d48'}
            roughness={0.35}
          />
        </mesh>
        {/* Front windshield facing -Z */}
        <mesh position={[0, 1.05, -1.25]}>
          <boxGeometry args={[1.55, 0.56, 0.35]} />
          <meshStandardMaterial
            color="#7dd3fc"
            emissive="#0284c7"
            emissiveIntensity={0.6}
            metalness={0.75}
          />
        </mesh>
        {/* Twin golden headlights at -Z */}
        <mesh position={[-0.6, 0.62, -1.42]}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
        <mesh position={[0.6, 0.62, -1.42]}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
        {/* Roof Press Beacon */}
        <mesh position={[0, 1.56, 0]}>
          <cylinderGeometry args={[0.24, 0.28, 0.28, 12]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#facc15"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.4, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#7dd3fc'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.6, 1.5, 8.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#7dd3fc'}
        intensity={unlocked ? 32 : 14}
        distance={14}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const snowDummy = new THREE.Object3D();

const SnowfallParticles = React.memo(function SnowfallParticles({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 34;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        x: (((i * 83) % 100) / 100 - 0.5) * arenaHalfSize * 2.1,
        y: ((i * 31) % 100) / 10,
        z: (((i * 59) % 100) / 100 - 0.5) * arenaHalfSize * 2.1,
        speed: 1.4 + (i % 5) * 0.35,
        phase: i * 0.6,
      })),
    [arenaHalfSize],
  );

  useFrame(({clock}) => {
    if (isPaused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const y = 10 - ((s.y + t * s.speed) % 10);
      snowDummy.position.set(
        s.x + Math.sin(t * 1.3 + s.phase) * 0.7,
        y,
        s.z + Math.cos(t * 1.1 + s.phase) * 0.7,
      );
      snowDummy.scale.setScalar(0.08 + (i % 3) * 0.03);
      snowDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, snowDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#e0f2fe" transparent opacity={0.85} />
    </instancedMesh>
  );
});

const PressBalloonGoal = React.memo(function PressBalloonGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const balRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftRef = useRef(0);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (balRef.current) {
      if (celebrating) {
        liftRef.current += dt * 3.8;
        balRef.current.position.y = 0.2 + liftRef.current;
        balRef.current.rotation.y = t * 0.9;
      } else {
        liftRef.current = 0;
        balRef.current.position.y = 0.2 + Math.sin(t * 2.2) * 0.16;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={balRef} position={[0, 0.2, 0]}>
        {/* Wicker press basket resting cleanly above floor */}
        <mesh position={[0, 0.52, 0]} castShadow>
          <boxGeometry args={[1.35, 1.04, 1.35]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} />
        </mesh>
        {/* Support ropes */}
        {[
          [-0.55, -0.55],
          [0.55, -0.55],
          [-0.55, 0.55],
          [0.55, 0.55],
        ].map(([rx, rz], i) => (
          <mesh key={i} position={[rx, 1.55, rz]}>
            <cylinderGeometry args={[0.03, 0.03, 1.3, 6]} />
            <meshStandardMaterial color="#fef3c7" />
          </mesh>
        ))}
        {/* Burner glow */}
        <mesh position={[0, 1.85, 0]}>
          <sphereGeometry args={[0.24, 10, 10]} />
          <meshBasicMaterial color="#fb923c" />
        </mesh>
        {/* Giant Sakura-Pink & Gold Hot-Air Balloon Envelope */}
        <mesh position={[0, 3.65, 0]} castShadow>
          <sphereGeometry args={[1.95, 16, 14]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#f472b6'}
            emissive={unlocked ? '#059669' : '#ec4899'}
            emissiveIntensity={0.35}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, 3.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.96, 0.12, 8, 24]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#eab308"
            emissiveIntensity={0.75}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.9, 2.4, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f472b6'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.5, 0]}>
          <cylinderGeometry args={[0.6, 1.5, 8.8, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#f9a8d4'}
        intensity={unlocked ? 32 : 16}
        distance={14}
        decay={1.4}
        position={[0, 3.0, 0]}
        castShadow={false}
      />
    </group>
  );
});

const sakuraDummy = new THREE.Object3D();

const SakuraSteamParticles = React.memo(function SakuraSteamParticles({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 30;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        x: (((i * 79) % 100) / 100 - 0.5) * arenaHalfSize * 2.0,
        y: ((i * 29) % 100) / 12,
        z: (((i * 61) % 100) / 100 - 0.5) * arenaHalfSize * 2.0,
        speed: 0.9 + (i % 4) * 0.25,
        phase: i * 0.7,
        isSteam: i % 2 === 0,
      })),
    [arenaHalfSize],
  );

  useFrame(({clock}) => {
    if (isPaused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const y = s.isSteam
        ? ((s.y + t * s.speed * 0.85) % 6.5) + 0.3
        : 9.5 - ((s.y + t * s.speed * 1.1) % 9.5);
      sakuraDummy.position.set(
        s.x + Math.sin(t * 1.2 + s.phase) * 0.8,
        y,
        s.z + Math.cos(t * 1.0 + s.phase) * 0.8,
      );
      sakuraDummy.rotation.set(t * 1.6 + s.phase, t * 2.1, 0);
      sakuraDummy.scale.setScalar(s.isSteam ? 0.22 : 0.11);
      sakuraDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, sakuraDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#fbcfe8" transparent opacity={0.62} />
    </instancedMesh>
  );
});

const PressShuttleGoal = React.memo(function PressShuttleGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const shipRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftRef = useRef(0);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (shipRef.current) {
      if (celebrating) {
        liftRef.current += dt * 5.2;
        shipRef.current.position.y = 0.2 + liftRef.current;
        shipRef.current.rotation.y = t * 1.1;
      } else {
        liftRef.current = 0;
        shipRef.current.position.y = 0.15 + Math.sin(t * 2.5) * 0.08;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.16 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={shipRef} position={[0, 0.15, 0]}>
        {/* Vertical Press Space Shuttle resting cleanly above pad */}
        <mesh position={[0, 1.95, 0]} castShadow>
          <cylinderGeometry args={[0.72, 0.88, 3.2, 16]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#f8fafc'}
            metalness={0.45}
            roughness={0.28}
          />
        </mesh>
        {/* Nose cone */}
        <mesh position={[0, 4.1, 0]} castShadow>
          <coneGeometry args={[0.72, 1.15, 16]} />
          <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.25} />
        </mesh>
        {/* Cockpit visor facing -Z */}
        <mesh position={[0, 2.75, -0.68]}>
          <boxGeometry args={[0.75, 0.45, 0.25]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.85}
            metalness={0.85}
          />
        </mesh>
        {/* Side delta wings */}
        <mesh position={[-1.08, 1.15, 0]} rotation={[0, 0, 0.22]} castShadow>
          <boxGeometry args={[0.9, 1.45, 0.18]} />
          <meshStandardMaterial color="#ec4899" roughness={0.35} />
        </mesh>
        <mesh position={[1.08, 1.15, 0]} rotation={[0, 0, -0.22]} castShadow>
          <boxGeometry args={[0.9, 1.45, 0.18]} />
          <meshStandardMaterial color="#ec4899" roughness={0.35} />
        </mesh>
        {/* Glowing Plasma Thruster Bell */}
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.52, 0.72, 0.5, 12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive={unlocked || celebrating ? '#38bdf8' : '#f97316'}
            emissiveIntensity={unlocked || celebrating ? 1.5 : 0.7}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.48, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#38bdf8'}
          transparent
          opacity={unlocked ? 0.92 : 0.5}
          side={THREE.DoubleSide}
        />
      </mesh>
      {unlocked && (
        <mesh position={[0, 4.8, 0]}>
          <cylinderGeometry args={[0.65, 1.55, 9.2, 16, 1, true]} />
          <meshBasicMaterial
            color="#34d399"
            transparent
            opacity={0.24}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      <pointLight
        color={unlocked ? '#34d399' : '#38bdf8'}
        intensity={unlocked ? 34 : 18}
        distance={16}
        decay={1.4}
        position={[0, 3.2, 0]}
        castShadow={false}
      />
    </group>
  );
});

const starDummy = new THREE.Object3D();

const StarfieldSpaceDome = React.memo(function StarfieldSpaceDome({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 44;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => {
        const ang = (i / COUNT) * Math.PI * 2 + (i % 7) * 0.4;
        const rad = arenaHalfSize + 5 + (i % 14) * 1.4;
        return {
          x: Math.cos(ang) * rad,
          y: -1.5 + (i % 18) * 0.85,
          z: Math.sin(ang) * rad,
          phase: i * 0.5,
        };
      }),
    [arenaHalfSize],
  );

  useFrame(({clock}) => {
    if (isPaused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      starDummy.position.set(s.x, s.y + Math.sin(t * 0.7 + s.phase) * 0.25, s.z);
      starDummy.scale.setScalar(0.14 + Math.sin(t * 2.4 + s.phase) * 0.06);
      starDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, starDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      {/* Orbiting Neon Planet Backdrop */}
      <mesh position={[0, 5.5, -arenaHalfSize - 16]}>
        <sphereGeometry args={[5.5, 18, 16]} />
        <meshStandardMaterial
          color="#6366f1"
          emissive="#4f46e5"
          emissiveIntensity={0.45}
          roughness={0.6}
        />
      </mesh>
      <mesh
        position={[0, 5.5, -arenaHalfSize - 16]}
        rotation={[Math.PI / 2.6, 0.2, 0]}>
        <torusGeometry args={[8.2, 0.35, 8, 36]} />
        <meshStandardMaterial
          color="#f472b6"
          emissive="#ec4899"
          emissiveIntensity={0.75}
        />
      </mesh>
      <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#e0f2fe" />
      </instancedMesh>
    </group>
  );
});

/**
 * High-Detail Industrial Motorized Conveyor Belt!
 * Features: steel side-frame rails with caution-chevron bumper trim, spinning steel end
 * drum rollers, moving ribbed rubber belt slats, bolted corner bumpers, and glowing LED direction arrows!
 */
const ConveyorBeltVisual = React.memo(function ConveyorBeltVisual({
  x,
  z,
  w,
  d,
  vx,
  vz,
  reversed,
  isPaused,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  vx: number;
  vz: number;
  reversed: boolean;
  isPaused: boolean;
}) {
  const slatRef = useRef<THREE.Group>(null);
  const rollerARef = useRef<THREE.Mesh>(null);
  const rollerBRef = useRef<THREE.Mesh>(null);
  const cautionPbr = useMemo(() => getPropPbrSet('caution_header'), []);
  const isVertical = Math.abs(vz) > Math.abs(vx);
  const spanLen = isVertical ? d : w;
  const beltW = isVertical ? w : d;
  const effVel = (isVertical ? vz : vx) * (reversed ? -1 : 1);
  const dirSign = effVel >= 0 ? 1 : -1;

  const slatOffsets = useMemo(() => {
    const arr: number[] = [];
    const halfSpan = Math.max(1.2, spanLen * 0.5 - 0.55);
    for (let pos = -halfSpan; pos <= halfSpan; pos += 0.72) {
      arr.push(pos);
    }
    return arr;
  }, [spanLen]);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const speed = Math.abs(effVel || 3);
    const shift = ((t * speed * 0.55) % 0.72) * dirSign;
    if (slatRef.current) {
      if (isVertical) {
        slatRef.current.position.set(0, 0.115, shift);
      } else {
        slatRef.current.position.set(shift, 0.115, 0);
      }
    }
    const rAng = t * speed * 2.2 * dirSign;
    if (rollerARef.current) {
      if (isVertical) rollerARef.current.rotation.x = rAng;
      else rollerARef.current.rotation.z = -rAng;
    }
    if (rollerBRef.current) {
      if (isVertical) rollerBRef.current.rotation.x = rAng;
      else rollerBRef.current.rotation.z = -rAng;
    }
  });

  return (
    <group position={[x, 0, z]}>
      {/* Contact shadow under conveyor chassis */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w + 0.35, d + 0.35]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      {/* Main Vulcanized Dark Rubber Belt Bed */}
      <mesh position={[0, 0.075, 0]} receiveShadow>
        <boxGeometry args={[w - 0.18, 0.07, d - 0.18]} />
        <meshStandardMaterial color="#18181b" roughness={0.86} metalness={0.14} />
      </mesh>
      {/* Heavy Steel Side Rails with Weathered Caution-Chevron Guard Trim */}
      {isVertical ? (
        <>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * (w * 0.48), 0.1, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.16, 0.16, d]} />
                <meshStandardMaterial
                  map={cautionPbr.map}
                  normalMap={cautionPbr.normalMap}
                  roughness={0.45}
                  metalness={0.45}
                />
              </mesh>
              <mesh position={[0, 0.095, 0]}>
                <boxGeometry args={[0.18, 0.03, d + 0.04]} />
                <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* Spinning Steel End Drum Rollers */}
          <mesh
            ref={rollerARef}
            position={[0, 0.085, -d * 0.49]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow>
            <cylinderGeometry args={[0.085, 0.085, w - 0.12, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh
            ref={rollerBRef}
            position={[0, 0.085, d * 0.49]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow>
            <cylinderGeometry args={[0.085, 0.085, w - 0.12, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
          </mesh>
        </>
      ) : (
        <>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[0, 0.1, sd * (d * 0.48)]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[w, 0.16, 0.16]} />
                <meshStandardMaterial
                  map={cautionPbr.map}
                  normalMap={cautionPbr.normalMap}
                  roughness={0.45}
                  metalness={0.45}
                />
              </mesh>
              <mesh position={[0, 0.095, 0]}>
                <boxGeometry args={[w + 0.04, 0.03, 0.18]} />
                <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.3} />
              </mesh>
            </group>
          ))}
          <mesh
            ref={rollerARef}
            position={[-w * 0.49, 0.085, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow>
            <cylinderGeometry args={[0.085, 0.085, d - 0.12, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh
            ref={rollerBRef}
            position={[w * 0.49, 0.085, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow>
            <cylinderGeometry args={[0.085, 0.085, d - 0.12, 14]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.24} />
          </mesh>
        </>
      )}
      {/* Animated Moving Ribbed Rubber Slats + Glowing Direction Chevrons */}
      <group ref={slatRef} position={[0, 0.115, 0]}>
        {slatOffsets.map((offset, i) => (
          <group
            key={i}
            position={isVertical ? [0, 0, offset] : [offset, 0, 0]}>
            <mesh>
              <boxGeometry
                args={
                  isVertical
                    ? [beltW - 0.36, 0.022, 0.1]
                    : [0.1, 0.022, beltW - 0.36]
                }
              />
              <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.28} />
            </mesh>
            {i % 2 === 0 && (
              <mesh
                position={[0, 0.018, 0]}
                rotation={
                  isVertical
                    ? [dirSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]
                    : [-Math.PI / 2, 0, dirSign > 0 ? -Math.PI / 2 : Math.PI / 2]
                }>
                <coneGeometry args={[0.24, 0.34, 3]} />
                <meshBasicMaterial
                  color={reversed ? '#f472b6' : '#38bdf8'}
                  transparent
                  opacity={0.9}
                />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
});

const BouncePadVisual = React.memo(function BouncePadVisual({
  x,
  z,
  radius,
  isPaused,
}: {
  x: number;
  z: number;
  radius: number;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused || !ringRef.current) return;
    const t = clock.getElapsedTime();
    const s = 0.85 + Math.sin(t * 6.5) * 0.16;
    ringRef.current.scale.set(s, s, 1);
  });

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[radius * 0.9, radius, 0.16, 20]} />
        <meshStandardMaterial
          color="#0284c7"
          emissive="#38bdf8"
          emissiveIntensity={0.85}
          metalness={0.6}
        />
      </mesh>
      <mesh
        ref={ringRef}
        position={[0, 0.19, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.5, radius * 0.82, 24]} />
        <meshBasicMaterial color="#fef08a" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
});

const SeasonalFestivalOverlay = React.memo(function SeasonalFestivalOverlay({
  season,
  arenaHalfSize,
  isPaused,
}: {
  season: SeasonTheme;
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 54;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        x: (((i * 71) % 100) / 100 - 0.5) * arenaHalfSize * 2.1,
        y: ((i * 37) % 100) / 10,
        z: (((i * 53) % 100) / 100 - 0.5) * arenaHalfSize * 2.1,
        speed: 1.1 + (i % 4) * 0.35,
        phase: i * 0.75,
      })),
    [arenaHalfSize],
  );

  useFrame(({clock}) => {
    if (isPaused || !meshRef.current || season === 'none') return;
    const t = clock.getElapsedTime();
    const rises = season === 'summer' || season === 'halloween';
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const y = rises
        ? ((s.y + t * s.speed * 1.1) % 8.5) + 0.4
        : 9.5 - ((s.y + t * s.speed) % 9.5);
      snowDummy.position.set(
        s.x + Math.sin(t * 1.6 + s.phase) * 0.75,
        y,
        s.z + Math.cos(t * 1.4 + s.phase) * 0.75,
      );
      snowDummy.rotation.set(t * 2 + s.phase, t * 1.5, 0);
      snowDummy.scale.setScalar(
        season === 'summer'
          ? 0.12 + Math.sin(t * 6 + s.phase) * 0.05
          : 0.11,
      );
      snowDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, snowDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (season === 'none') return null;
  const col =
    season === 'sakura'
      ? '#fbcfe8'
      : season === 'halloween'
        ? '#fb923c'
        : season === 'christmas'
          ? '#e0f2fe'
          : '#facc15';

  return (
    <group>
      <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={col} transparent opacity={0.82} />
      </instancedMesh>
      {/* Festive corner lanterns / pumpkins / ornaments */}
      {[
        [-arenaHalfSize + 1.4, -arenaHalfSize + 1.4],
        [arenaHalfSize - 1.4, -arenaHalfSize + 1.4],
        [-arenaHalfSize + 1.4, arenaHalfSize - 1.4],
        [arenaHalfSize - 1.4, arenaHalfSize - 1.4],
      ].map(([fx, fz], idx) => (
        <mesh key={idx} position={[fx, 0.55, fz]}>
          {season === 'christmas' ? (
            <coneGeometry args={[0.55, 1.35, 8]} />
          ) : (
            <sphereGeometry args={[0.42, 10, 10]} />
          )}
          <meshStandardMaterial
            color={
              season === 'christmas'
                ? '#10b981'
                : season === 'halloween'
                  ? '#f97316'
                  : season === 'sakura'
                    ? '#f472b6'
                    : '#facc15'
            }
            emissive={
              season === 'christmas'
                ? '#34d399'
                : season === 'halloween'
                  ? '#ea580c'
                  : season === 'sakura'
                    ? '#ec4899'
                    : '#f59e0b'
            }
            emissiveIntensity={0.75}
          />
        </mesh>
      ))}
    </group>
  );
});

const GrandPianoProp = React.memo(function GrandPianoProp({
  position,
  nearPiano,
  showWorldLabels,
  usingTouch,
  lang,
}: {
  position: [number, number];
  nearPiano: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  return (
    <RigidBody type="fixed" position={[position[0], 0, position[1]]} colliders={false}>
      <CuboidCollider args={[1.1, 0.65, 0.85]} position={[0, 0.65, 0]} />
      {/* Polished Ebony Grand Piano Body */}
      <mesh position={[0, 0.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.48, 1.55]} />
        <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.2} />
      </mesh>
      {/* Ivory Keyboard */}
      <mesh position={[0, 0.85, 0.8]}>
        <boxGeometry args={[1.68, 0.14, 0.34]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} />
      </mesh>
      {/* Three Legs resting cleanly at Y=0 */}
      {[
        [-0.85, 0.55],
        [0.85, 0.55],
        [0, -0.6],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.4, lz]} castShadow>
          <cylinderGeometry args={[0.08, 0.06, 0.8, 8]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
      ))}
      {nearPiano && (
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.55, 1.72, 24]} />
          <meshBasicMaterial
            color="#f472b6"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {showWorldLabels && nearPiano && (
        <Html position={[0, 1.85, 0]} center zIndexRange={[10, 0]}>
          <div className="px-2 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-fuchsia-400 text-stone-950 border-white animate-bounce">
            {lang === 'en'
              ? usingTouch
                ? '🎹 PLAY PIANO (CHARM!)'
                : '[Space] 🎹 PLAY PIANO!'
              : usingTouch
                ? '🎹 ピアノ演奏!'
                : '[Space] 🎹 ピアノ演奏!'}
          </div>
        </Html>
      )}
    </RigidBody>
  );
});

const PressSubmarineGoal = React.memo(function PressSubmarineGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const subRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftRef = useRef(0);
  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (subRef.current) {
      if (celebrating) {
        liftRef.current += dt * 4.0;
        subRef.current.position.y = 0.7 + liftRef.current;
      } else {
        liftRef.current = 0;
        subRef.current.position.y = 0.75 + Math.sin(t * 2.4) * 0.16;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={subRef} position={[0, 0.75, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <capsuleGeometry args={[0.88, 1.85, 8, 16]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#facc15'}
            metalness={0.45}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0.95, -0.2]} castShadow>
          <cylinderGeometry args={[0.38, 0.45, 0.85, 12]} />
          <meshStandardMaterial color="#0284c7" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.1, -1.55]}>
          <sphereGeometry args={[0.5, 12, 12]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.45, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#38bdf8'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={unlocked ? '#34d399' : '#38bdf8'}
        intensity={unlocked ? 32 : 16}
        distance={15}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const PressCannonGoal = React.memo(function PressCannonGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const barrelRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (barrelRef.current) {
      barrelRef.current.rotation.y = celebrating ? t * 4 : Math.sin(t * 1.4) * 0.35;
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={barrelRef}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.6, 0.9, 1.6]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.55, -0.3]} rotation={[-0.65, 0, 0]} castShadow>
          <cylinderGeometry args={[0.58, 0.72, 2.8, 16]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#facc15'}
            metalness={0.7}
            roughness={0.25}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.45, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#facc15'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={unlocked ? '#34d399' : '#facc15'}
        intensity={unlocked ? 32 : 16}
        distance={15}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const UnderwaterFishSwarm = React.memo(function UnderwaterFishSwarm({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 40;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        ang: (i / COUNT) * Math.PI * 2,
        rad: arenaHalfSize + 3.5 + (i % 6) * 1.4,
        y: 0.6 + (i % 8) * 0.75,
        speed: 0.25 + (i % 4) * 0.12,
      })),
    [arenaHalfSize],
  );
  useFrame(({clock}) => {
    if (isPaused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const a = s.ang + t * s.speed;
      starDummy.position.set(
        Math.cos(a) * s.rad,
        s.y + Math.sin(t * 2 + i) * 0.3,
        Math.sin(a) * s.rad,
      );
      starDummy.rotation.set(0, -a, 0);
      starDummy.scale.set(0.18, 0.12, 0.42);
      starDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, starDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#67e8f9" transparent opacity={0.8} />
    </instancedMesh>
  );
});

const PressNinjaKiteGoal = React.memo(function PressNinjaKiteGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const kiteRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liftRef = useRef(0);
  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (kiteRef.current) {
      if (celebrating) {
        liftRef.current += dt * 4.5;
        kiteRef.current.position.y = 1.6 + liftRef.current;
        kiteRef.current.position.z = -liftRef.current * 0.7;
      } else {
        liftRef.current = 0;
        kiteRef.current.position.y = 1.7 + Math.sin(t * 2.6) * 0.18;
        kiteRef.current.position.z = 0;
      }
      kiteRef.current.rotation.z = Math.sin(t * 2.2) * 0.1;
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={kiteRef} position={[0, 1.7, 0]}>
        <mesh rotation={[-0.35, 0, 0]} castShadow>
          <boxGeometry args={[3.4, 0.12, 2.2]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#dc2626'}
            emissive={unlocked ? '#059669' : '#991b1b'}
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[3.5, 0.08, 0.18]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.18, 0.08, 2.3]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.45, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f59e0b'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={unlocked ? '#34d399' : '#f59e0b'}
        intensity={unlocked ? 32 : 16}
        distance={15}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const PressJungleLiftGoal = React.memo(function PressJungleLiftGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const liftGrpRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const riseRef = useRef(0);
  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (liftGrpRef.current) {
      if (celebrating) {
        riseRef.current += dt * 4.4;
        liftGrpRef.current.position.y = 0.25 + riseRef.current;
      } else {
        riseRef.current = 0;
        liftGrpRef.current.position.y = 0.2 + Math.sin(t * 2.4) * 0.1;
      }
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={liftGrpRef} position={[0, 0.2, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[1.65, 1.75, 0.32, 16]} />
          <meshStandardMaterial color="#92400e" roughness={0.75} />
        </mesh>
        {[-1.2, 1.2].map((vx, i) => (
          <mesh key={i} position={[vx, 3.2, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 6.2, 8]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#16a34a"
              emissiveIntensity={0.35}
            />
          </mesh>
        ))}
        <mesh position={[0, 2.2, 0]}>
          <torusGeometry args={[1.55, 0.16, 8, 24]} />
          <meshStandardMaterial
            color={unlocked ? '#34d399' : '#f472b6'}
            emissive={unlocked ? '#10b981' : '#ec4899'}
            emissiveIntensity={0.65}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.45, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#86efac'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={unlocked ? '#34d399' : '#86efac'}
        intensity={unlocked ? 32 : 16}
        distance={15}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const PressLunarRoverGoal = React.memo(function PressLunarRoverGoal({
  position,
  unlocked,
  celebrating,
  isPaused,
}: {
  position: [number, number];
  unlocked: boolean;
  celebrating: boolean;
  isPaused: boolean;
}) {
  const rovRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const driveRef = useRef(0);
  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.08);
    if (rovRef.current) {
      if (celebrating) {
        driveRef.current += dt * 4.5;
        rovRef.current.position.z = -driveRef.current;
      } else {
        driveRef.current = 0;
        rovRef.current.position.z = 0;
      }
      rovRef.current.position.y = 0.06 + Math.sin(t * 4) * 0.03;
    }
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.14 : 0.95;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <group ref={rovRef}>
        {/* 4 Moon Rover Wheels resting at Y=0 */}
        {[
          [-1.05, 0.34, -0.95],
          [1.05, 0.34, -0.95],
          [-1.05, 0.34, 0.95],
          [1.05, 0.34, 0.95],
        ].map(([wx, wy, wz], i) => (
          <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.28, 12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
        {/* Gold foil chassis */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[1.7, 0.56, 2.5]} />
          <meshStandardMaterial
            color={unlocked ? '#10b981' : '#facc15'}
            metalness={0.75}
            roughness={0.25}
          />
        </mesh>
        {/* Radar Dish */}
        <mesh position={[0, 1.45, 0.4]} rotation={[0.45, 0, 0]}>
          <cylinderGeometry args={[0.65, 0.12, 0.25, 14]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.85}
          />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.95, 2.45, 32]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#38bdf8'}
          transparent
          opacity={unlocked ? 0.9 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={unlocked ? '#34d399' : '#38bdf8'}
        intensity={unlocked ? 32 : 16}
        distance={15}
        decay={1.4}
        position={[0, 2.8, 0]}
        castShadow={false}
      />
    </group>
  );
});

const AmbientMotes = React.memo(function AmbientMotes({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 18;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() => {
    return Array.from({length: COUNT}, (_, i) => ({
      x: (((i * 73) % 100) / 100 - 0.5) * arenaHalfSize * 1.9,
      y: 0.8 + ((i * 37) % 100) / 28,
      z: (((i * 41) % 100) / 100 - 0.5) * arenaHalfSize * 1.9,
      phase: i * 0.7,
      speed: 0.4 + (i % 5) * 0.12,
    }));
  }, [arenaHalfSize]);

  useFrame(({clock}) => {
    if (isPaused || !meshRef.current) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      moteDummy.position.set(
        s.x + Math.sin(t * s.speed + s.phase) * 0.6,
        s.y + Math.cos(t * s.speed * 0.8 + s.phase) * 0.35,
        s.z + Math.cos(t * s.speed + s.phase) * 0.6,
      );
      const scale = 0.7 + Math.sin(t * 2 + s.phase) * 0.25;
      moteDummy.scale.setScalar(scale);
      moteDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, moteDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <sphereGeometry args={[0.06, 6, 6]} />
      <meshBasicMaterial color="#fde68a" transparent opacity={0.55} />
    </instancedMesh>
  );
});

export const PrisonEnvironment = React.memo(function PrisonEnvironment({
  stage,
  themeBg,
  mailboxUnlocked,
  isPaused,
  showWorldLabels,
  lang,
  nearHideWallId,
  activeHideWallId,
  isBlackout,
  breakerReady,
  nearBreaker,
  micReady,
  isBroadcasting,
  nearMic,
  safeClues,
  safeCluesNeeded,
  safeOpened,
  nearSafe,
  ductReady,
  nearDuctIdx,
  tunnelDigs,
  nearTunnel,
  coffeeBreakActive,
  nearEavesdrop,
  nearPiano = false,
  conveyorsReversed = false,
  usingTouch = false,
  celebrating,
  season = 'none',
  extinguishers = [],
  alarmBells = [],
  goldenFilmRoll = null,
}: {
  stage: StageDefinition;
  themeBg?: string;
  mailboxUnlocked: boolean;
  isPaused: boolean;
  showWorldLabels: boolean;
  lang: Lang;
  nearHideWallId?: string | null;
  activeHideWallId?: string | null;
  isBlackout: boolean;
  breakerReady: boolean;
  nearBreaker: boolean;
  micReady: boolean;
  isBroadcasting: boolean;
  nearMic: boolean;
  safeClues: number;
  safeCluesNeeded: number;
  safeOpened: boolean;
  nearSafe: boolean;
  ductReady: boolean;
  nearDuctIdx: number;
  tunnelDigs: number;
  nearTunnel: boolean;
  coffeeBreakActive: boolean;
  nearEavesdrop: boolean;
  nearPiano?: boolean;
  conveyorsReversed?: boolean;
  usingTouch?: boolean;
  celebrating: boolean;
  season?: SeasonTheme;
  extinguishers?: Array<{id: string; x: number; z: number; popped: boolean}>;
  alarmBells?: Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}>;
  goldenFilmRoll?: {x: number; z: number; collected: boolean} | null;
}) {
  const floorPbr = useMemo(() => getFloorPbrSet(stage.floorType), [stage.floorType]);
  const wallPbr = useMemo(() => getWallPbrSet(stage.floorType), [stage.floorType]);
  const woodPbr = useMemo(() => getPropPbrSet('wood'), []);
  const lockerPbr = useMemo(() => getPropPbrSet('locker_steel'), []);
  const cratePbr = useMemo(() => getPropPbrSet('crate'), []);
  const carpetPbr = useMemo(() => getPropPbrSet('carpet'), []);
  const cautionPbr = useMemo(() => getPropPbrSet('caution_header'), []);
  const ductMetalPbr = useMemo(() => getPropPbrSet('duct_metal'), []);
  const half = stage.arenaHalfSize;
  const full = half * 2;
  const wallHeight = 4.2;
  const wallThick = 1.4;
  const pilasterOffsets = useMemo(() => {
    const arr: number[] = [];
    const step = 6.5;
    for (let v = -half + step; v < half - 2.5; v += step) {
      arr.push(v);
    }
    return arr;
  }, [half]);

  return (
    <group>
      {/* Atmospheric Horizon Haze Wall melting world edge smoothly into midnight sky */}
      <HorizonHazeWall radius={half + 26} color={themeBg ?? stage.themeBg} />

      {/* Thick physical PBR floor slab so dynamic bodies never tunnel */}
      <RigidBody type="fixed" friction={1} name="prison_floor">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[full + 8, 1, full + 8]} />
          <meshStandardMaterial
            map={floorPbr.map}
            normalMap={floorPbr.normalMap}
            normalScale={floorPbr.normalScale}
            roughnessMap={floorPbr.roughnessMap}
            roughness={floorPbr.roughness}
            metalness={floorPbr.metalness}
          />
        </mesh>
      </RigidBody>

      {/* Stage 3 Crimson Velvet Carpet Runner with Woven PBR & Gold Border */}
      {stage.floorType === 'warden' && (
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[4.8, 0.04, full - 2]} />
          <meshStandardMaterial
            map={carpetPbr.map}
            normalMap={carpetPbr.normalMap}
            normalScale={carpetPbr.normalScale}
            roughness={0.9}
          />
        </mesh>
      )}

      {/* Stage 1 Cellblock center guidance strip + brass floor edging */}
      {stage.floorType === 'cellblock' && (
        <group>
          <mesh position={[0, 0.015, 0]} receiveShadow>
            <boxGeometry args={[0.42, 0.03, full - 3]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.012, 0]} receiveShadow>
            <boxGeometry args={[0.62, 0.02, full - 2.8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.8} />
          </mesh>
        </group>
      )}

      {/* Perimeter physical PBR walls + Architectural Baseboards, Crown Coping & Structural Pilasters */}
      <RigidBody type="fixed" colliders={false}>
        {/* North wall (-Z) */}
        <CuboidCollider
          args={[full / 2 + wallThick, wallHeight / 2, wallThick / 2]}
          position={[0, wallHeight / 2, -half - wallThick / 2]}
        />
        <mesh
          position={[0, wallHeight / 2, -half - wallThick / 2]}
          castShadow
          receiveShadow>
          <boxGeometry args={[full + wallThick * 2, wallHeight, wallThick]} />
          <meshStandardMaterial
            map={wallPbr.map}
            normalMap={wallPbr.normalMap}
            normalScale={wallPbr.normalScale}
            roughnessMap={wallPbr.roughnessMap}
            roughness={wallPbr.roughness}
            metalness={wallPbr.metalness}
          />
        </mesh>
        {/* North Baseboard & Crown Coping */}
        <mesh position={[0, 0.15, -half + 0.04]} receiveShadow>
          <boxGeometry args={[full, 0.3, 0.16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.76} metalness={0.22} />
        </mesh>
        <mesh position={[0, wallHeight + 0.09, -half - wallThick / 2]} castShadow>
          <boxGeometry args={[full + wallThick * 2 + 0.2, 0.18, wallThick + 0.24]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.3} />
        </mesh>

        {/* South wall (+Z) - lower parapet with coping so camera view stays clear */}
        <CuboidCollider
          args={[full / 2 + wallThick, wallHeight / 2, wallThick / 2]}
          position={[0, wallHeight / 2, half + wallThick / 2]}
        />
        <mesh position={[0, 0.65, half + wallThick / 2]} receiveShadow>
          <boxGeometry args={[full + wallThick * 2, 1.3, wallThick]} />
          <meshStandardMaterial
            map={wallPbr.map}
            normalMap={wallPbr.normalMap}
            normalScale={wallPbr.normalScale}
            roughness={wallPbr.roughness}
          />
        </mesh>
        <mesh position={[0, 1.36, half + wallThick / 2]}>
          <boxGeometry args={[full + wallThick * 2 + 0.2, 0.14, wallThick + 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.3} />
        </mesh>

        {/* West wall (-X) */}
        <CuboidCollider
          args={[wallThick / 2, wallHeight / 2, full / 2 + wallThick]}
          position={[-half - wallThick / 2, wallHeight / 2, 0]}
        />
        <mesh
          position={[-half - wallThick / 2, wallHeight / 2, 0]}
          castShadow
          receiveShadow>
          <boxGeometry args={[wallThick, wallHeight, full + wallThick * 2]} />
          <meshStandardMaterial
            map={wallPbr.map}
            normalMap={wallPbr.normalMap}
            normalScale={wallPbr.normalScale}
            roughnessMap={wallPbr.roughnessMap}
            roughness={wallPbr.roughness}
            metalness={wallPbr.metalness}
          />
        </mesh>
        <mesh position={[-half + 0.04, 0.15, 0]} receiveShadow>
          <boxGeometry args={[0.16, 0.3, full]} />
          <meshStandardMaterial color="#1e293b" roughness={0.76} metalness={0.22} />
        </mesh>
        <mesh position={[-half - wallThick / 2, wallHeight + 0.09, 0]} castShadow>
          <boxGeometry args={[wallThick + 0.24, 0.18, full + wallThick * 2 + 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.3} />
        </mesh>

        {/* East wall (+X) */}
        <CuboidCollider
          args={[wallThick / 2, wallHeight / 2, full / 2 + wallThick]}
          position={[half + wallThick / 2, wallHeight / 2, 0]}
        />
        <mesh
          position={[half + wallThick / 2, wallHeight / 2, 0]}
          castShadow
          receiveShadow>
          <boxGeometry args={[wallThick, wallHeight, full + wallThick * 2]} />
          <meshStandardMaterial
            map={wallPbr.map}
            normalMap={wallPbr.normalMap}
            normalScale={wallPbr.normalScale}
            roughnessMap={wallPbr.roughnessMap}
            roughness={wallPbr.roughness}
            metalness={wallPbr.metalness}
          />
        </mesh>
        <mesh position={[half - 0.04, 0.15, 0]} receiveShadow>
          <boxGeometry args={[0.16, 0.3, full]} />
          <meshStandardMaterial color="#1e293b" roughness={0.76} metalness={0.22} />
        </mesh>
        <mesh position={[half + wallThick / 2, wallHeight + 0.09, 0]} castShadow>
          <boxGeometry args={[wallThick + 0.24, 0.18, full + wallThick * 2 + 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.62} metalness={0.3} />
        </mesh>
      </RigidBody>

      {/* Architectural Structural Pilasters along North, West & East perimeter walls (1 InstancedMesh draw call!) */}
      <PerimeterPilasters
        offsets={pilasterOffsets}
        half={half}
        wallHeight={wallHeight}
      />

      {/* Corner security watch-towers with solid Rapier colliders + PBR masonry & beacon crown */}
      {[
        [-half, -half],
        [half, -half],
        [-half, half],
        [half, half],
      ].map(([cx, cz], idx) => (
        <RigidBody key={idx} type="fixed" position={[cx, 0, cz]} colliders={false}>
          <CuboidCollider args={[1.15, 2.7, 1.15]} position={[0, 2.7, 0]} />
          <mesh position={[0, 0.22, 0]} receiveShadow>
            <boxGeometry args={[2.45, 0.44, 2.45]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 5.4, 2.1]} />
            <meshStandardMaterial
              map={wallPbr.map}
              normalMap={wallPbr.normalMap}
              normalScale={wallPbr.normalScale}
              color="#64748b"
              roughness={0.82}
            />
          </mesh>
          <mesh position={[0, 5.42, 0]}>
            <boxGeometry args={[2.4, 0.22, 2.4]} />
            <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh position={[0, 5.62, 0]}>
            <boxGeometry args={[2.22, 0.16, 2.22]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={0.65}
            />
          </mesh>
        </RigidBody>
      ))}

      {/* Idea #1 Batched Static Architecture (Prison Bars + Wall Trims + Table Legs + Lived-In Details + Center Landmark!) */}
      <InstancedPrisonBars walls={stage.walls} />
      <InstancedWallTrims walls={stage.walls} />
      <InstancedTableLegs walls={stage.walls} />
      <InstancedLivedInProps walls={stage.walls} half={half} wallHeight={wallHeight} />
      <StageCenterpieceLandmark floorType={stage.floorType} isPaused={isPaused} />

      {/* Interior PBR architectural obstacles */}
      {stage.walls.map((w) => (
        <WallProp
          key={w.id}
          wall={w}
          wallPbr={wallPbr}
          woodPbr={woodPbr}
          lockerPbr={lockerPbr}
          cratePbr={cratePbr}
          cautionPbr={cautionPbr}
          ductMetalPbr={ductMetalPbr}
          isHighlightedHide={nearHideWallId === w.id}
          isActiveHide={activeHideWallId === w.id}
        />
      ))}

      {/* Sodium wall lamps (all render volumetric cones & light pools; only 1 key lamp emits a dynamic pointLight for ultra-fast GPU shading!) */}
      {stage.lampPositions.map((pos, idx) => (
        <SodiumLamp
          key={idx}
          position={pos}
          isPaused={isPaused}
          isBlackout={isBlackout}
          emitLight={idx === 0}
        />
      ))}

      {/* Interactive Power Breaker Box */}
      <PowerBreakerBox
        position={stage.breakerPos}
        ready={breakerReady}
        isBlackout={isBlackout}
        nearBreaker={nearBreaker}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        lang={lang}
        isPaused={isPaused}
      />

      {/* Warden's Secret Safe */}
      <SecretSafeBox
        position={stage.safePos}
        clues={safeClues}
        cluesNeeded={safeCluesNeeded}
        opened={safeOpened}
        nearSafe={nearSafe}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        lang={lang}
        isPaused={isPaused}
      />

      {/* Linked Air Vent Duct Warp Pads */}
      {stage.ducts.map((dPos, idx) => (
        <VentDuctPad
          key={idx}
          position={dPos}
          ready={ductReady}
          nearDuct={nearDuctIdx === idx}
          showWorldLabels={showWorldLabels}
          usingTouch={usingTouch}
          lang={lang}
          isPaused={isPaused}
        />
      ))}

      {/* Stage 4 Rooftop Helipad Yellow 'H' Decal */}
      {stage.floorType === 'helipad' && (
        <group position={[0, 0.03, -2]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[5.8, 6.4, 40]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.65} />
          </mesh>
          <mesh position={[-1.8, 0.01, 0]}>
            <boxGeometry args={[0.7, 0.02, 5.2]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
          <mesh position={[1.8, 0.01, 0]}>
            <boxGeometry args={[0.7, 0.02, 5.2]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[3.6, 0.02, 0.7]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        </group>
      )}

      {/* Interactive PA Broadcast Microphone Console */}
      <BroadcastMicStation
        position={stage.micPos}
        ready={micReady}
        active={isBroadcasting}
        nearMic={nearMic}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        lang={lang}
        isPaused={isPaused}
      />

      {/* Spoon-Digging Secret Escape Tunnel */}
      <EscapeTunnelSpot
        position={stage.tunnelPos}
        exitPos={stage.tunnelExitPos}
        digs={tunnelDigs}
        near={nearTunnel}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        lang={lang}
      />

      {/* Coffee Break Eavesdropping Zone */}
      <CoffeeBreakSpot
        position={stage.breakSpotPos}
        active={coffeeBreakActive}
        nearEavesdrop={nearEavesdrop}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        lang={lang}
      />

      {/* EX Night 5 Ocean Water Plane & Deck Lifeboats */}
      {stage.floorType === 'ferry' && (
        <group>
          <mesh position={[0, -1.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[120, 120]} />
            <meshStandardMaterial
              color="#0c4a6e"
              emissive="#075985"
              emissiveIntensity={0.35}
              roughness={0.25}
              metalness={0.5}
            />
          </mesh>
          {/* Bright orange side lifeboats */}
          {[-half - 2.2, half + 2.2].map((lx, idx) => (
            <group key={idx} position={[lx, 0.6, 2.5]}>
              <mesh castShadow>
                <boxGeometry args={[1.6, 0.9, 5.2]} />
                <meshStandardMaterial color="#f97316" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[1.2, 0.35, 3.8]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* EX Night 7 Underground Neon Museum Chandeliers & Marble Statues */}
      {stage.floorType === 'museum' && (
        <group>
          {/* Floating Golden Chandelier above center */}
          <group position={[0, 6.2, 0]}>
            <mesh>
              <torusGeometry args={[2.6, 0.14, 10, 28]} />
              <meshStandardMaterial
                color="#facc15"
                emissive="#eab308"
                emissiveIntensity={0.85}
                metalness={0.9}
              />
            </mesh>
            <mesh position={[0, 1.2, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 2.4, 8]} />
              <meshStandardMaterial color="#facc15" metalness={0.9} />
            </mesh>
            <pointLight
              color="#fde68a"
              intensity={30}
              distance={20}
              decay={1.4}
              castShadow={false}
            />
          </group>
          {/* Marble Showcase Statues on perimeter pedestals */}
          {[
            [-14.5, 0],
            [14.5, 0],
          ].map(([sx, sz], idx) => (
            <group key={idx} position={[sx, 0, sz]}>
              <mesh position={[0, 0.65, 0]} castShadow>
                <boxGeometry args={[1.3, 1.3, 1.3]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.35} />
              </mesh>
              <mesh position={[0, 1.85, 0]} castShadow>
                <octahedronGeometry args={[0.55, 0]} />
                <meshStandardMaterial
                  color="#f472b6"
                  emissive="#ec4899"
                  emissiveIntensity={0.7}
                  metalness={0.6}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* EX Night 6 Sky Airship Clouds & Giant Propellers */}
      {stage.floorType === 'airship' && (
        <AirshipCloudsAndPropellers half={half} isPaused={isPaused} />
      )}

      {/* EX Night 8 Midnight Ice Castle: Slippery Ice Patches, Warm Alpine Fireplaces & Snowfall */}
      {stage.floorType === 'ice_castle' && (
        <group>
          {(stage.iceZones ?? []).map((iz, idx) => (
            <mesh
              key={idx}
              position={[iz.x, 0.035, iz.z]}
              rotation={[-Math.PI / 2, 0, 0]}
              receiveShadow>
              <planeGeometry args={[iz.rx * 2, iz.rz * 2]} />
              <meshStandardMaterial
                color="#bae6fd"
                emissive="#38bdf8"
                emissiveIntensity={0.35}
                roughness={0.05}
                metalness={0.65}
                transparent
                opacity={0.72}
              />
            </mesh>
          ))}
          {/* Warm glowing Alpine Castle Fireplaces on West & East walls */}
          {[
            [-half + 0.4, 3.0],
            [half - 0.4, -3.0],
          ].map(([fx, fz], idx) => (
            <group key={idx} position={[fx, 0, fz]}>
              <mesh position={[0, 1.25, 0]} castShadow>
                <boxGeometry args={[1.1, 2.5, 2.4]} />
                <meshStandardMaterial color="#475569" roughness={0.85} />
              </mesh>
              <mesh position={[idx === 0 ? 0.56 : -0.56, 0.65, 0]}>
                <boxGeometry args={[0.16, 0.9, 1.2]} />
                <meshBasicMaterial color="#fb923c" />
              </mesh>
              <pointLight
                color="#fb923c"
                intensity={24}
                distance={12}
                decay={1.4}
                position={[idx === 0 ? 1.0 : -1.0, 1.0, 0]}
                castShadow={false}
              />
            </group>
          ))}
          <SnowfallParticles arenaHalfSize={half} isPaused={isPaused} />
        </group>
      )}

      {/* EX Night 9 Midnight Sakura Footbath Courtyard: Warm Footbath Pools, Wooden Tubs, Lanterns & Steam/Sakura */}
      {stage.floorType === 'sakura_spa' && (
        <group>
          {(stage.spaZones ?? []).map((sz, idx) => (
            <group key={idx} position={[sz.x, 0, sz.z]}>
              {/* Hinoki wood rim */}
              <mesh position={[0, 0.08, 0]} receiveShadow>
                <boxGeometry args={[sz.rx * 2 + 0.4, 0.16, sz.rz * 2 + 0.4]} />
                <meshStandardMaterial color="#a16207" roughness={0.75} />
              </mesh>
              {/* Warm turquoise-pink mineral footbath water */}
              <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[sz.rx * 2, sz.rz * 2]} />
                <meshStandardMaterial
                  color="#7dd3fc"
                  emissive="#38bdf8"
                  emissiveIntensity={0.45}
                  roughness={0.1}
                  metalness={0.4}
                  transparent
                  opacity={0.82}
                />
              </mesh>
            </group>
          ))}
          {/* Warm Japanese Garden Stone Lanterns & Wooden Buckets along perimeter */}
          {[
            [-half + 1.2, 4.0],
            [half - 1.2, 4.0],
            [-half + 1.2, -5.0],
            [half - 1.2, -5.0],
          ].map(([lx, lz], idx) => (
            <group key={idx} position={[lx, 0, lz]}>
              <mesh position={[0, 0.65, 0]} castShadow>
                <cylinderGeometry args={[0.25, 0.35, 1.3, 8]} />
                <meshStandardMaterial color="#64748b" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.48, 0]}>
                <boxGeometry args={[0.52, 0.46, 0.52]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
              <mesh position={[0, 1.85, 0]} castShadow>
                <coneGeometry args={[0.55, 0.35, 4]} />
                <meshStandardMaterial color="#475569" roughness={0.85} />
              </mesh>
            </group>
          ))}
          <SakuraSteamParticles arenaHalfSize={half} isPaused={isPaused} />
        </group>
      )}

      {/* 3D Animated Conveyor Belts (Night 1 Cafeteria, Night 10 Space, Night 12 Express, Night 18 Sweets) */}
      {(stage.conveyors ?? []).map((cb) => (
        <ConveyorBeltVisual
          key={cb.id}
          x={cb.x}
          z={cb.z}
          w={cb.w}
          d={cb.d}
          vx={cb.vx}
          vz={cb.vz}
          reversed={conveyorsReversed}
          isPaused={isPaused}
        />
      ))}

      {/* Zero-G Bounce Pads (EX Night 10 Space Station) */}
      {(stage.bouncePads ?? []).map((bp) => (
        <BouncePadVisual
          key={bp.id}
          x={bp.x}
          z={bp.z}
          radius={bp.radius}
          isPaused={isPaused}
        />
      ))}

      {/* Interactive Grand Piano Prop (Night 3, EX11, EX12, EX13) */}
      {stage.pianoPos && (
        <GrandPianoProp
          position={stage.pianoPos}
          nearPiano={nearPiano}
          showWorldLabels={showWorldLabels}
          usingTouch={usingTouch}
          lang={lang}
        />
      )}

      {/* EX Night 11 Abyssal Glass Dome: Glowing Fish Swarm */}
      {stage.floorType === 'undersea_dome' && (
        <UnderwaterFishSwarm arenaHalfSize={half} isPaused={isPaused} />
      )}

      {/* EX Night 13 Circus Big-Top Central Golden Ring */}
      {stage.floorType === 'circus_tent' && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.8, 6.4, 36]} />
          <meshBasicMaterial color="#facc15" transparent opacity={0.75} />
        </mesh>
      )}

      {/* EX Night 14 Ninja Mansion Red Torii Arch & Paper Lanterns */}
      {stage.floorType === 'ninja_mansion' && (
        <group>
          <group position={[0, 0, -9.8]}>
            <mesh position={[-2.4, 2.4, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 4.8, 10]} />
              <meshStandardMaterial color="#dc2626" roughness={0.5} />
            </mesh>
            <mesh position={[2.4, 2.4, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 4.8, 10]} />
              <meshStandardMaterial color="#dc2626" roughness={0.5} />
            </mesh>
            <mesh position={[0, 4.65, 0]} castShadow>
              <boxGeometry args={[6.4, 0.42, 0.56]} />
              <meshStandardMaterial color="#dc2626" roughness={0.45} />
            </mesh>
            <mesh position={[0, 3.85, 0]}>
              <boxGeometry args={[5.4, 0.26, 0.36]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          </group>
        </group>
      )}

      {/* EX Night 15 Sky Botanical Jungle Giant Tropical Trees & Glowing Orchids */}
      {stage.floorType === 'sky_jungle' && (
        <group>
          {[
            [-half + 1.8, -6.0],
            [half - 1.8, -6.0],
            [-half + 1.8, 6.0],
            [half - 1.8, 6.0],
          ].map(([tx, tz], i) => (
            <group key={i} position={[tx, 0, tz]}>
              <mesh position={[0, 1.8, 0]} castShadow>
                <cylinderGeometry args={[0.32, 0.48, 3.6, 8]} />
                <meshStandardMaterial color="#78350f" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.8, 0]} castShadow>
                <dodecahedronGeometry args={[1.65, 0]} />
                <meshStandardMaterial color="#15803d" roughness={0.8} />
              </mesh>
              <mesh position={[0, 4.4, 0]}>
                <sphereGeometry args={[0.35, 8, 8]} />
                <meshStandardMaterial
                  color="#f472b6"
                  emissive="#ec4899"
                  emissiveIntensity={0.9}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* EX Night 10 & 20 Starfield Space Dome */}
      {(stage.floorType === 'space_station' ||
        stage.floorType === 'lunar_base') && (
        <StarfieldSpaceDome arenaHalfSize={half} isPaused={isPaused} />
      )}

      {/* EX16 Clock Tower Giant Decorative Floor Gear Ring */}
      {stage.floorType === 'clock_tower' && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.8, 5.8, 24]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#b45309"
            emissiveIntensity={0.5}
            metalness={0.8}
          />
        </mesh>
      )}

      {/* EX17 Golden Pyramid Corner Obelisks */}
      {stage.floorType === 'gold_pyramid' && (
        <group>
          {[
            [-half + 2, -6],
            [half - 2, -6],
            [-half + 2, 6],
            [half - 2, 6],
          ].map(([ox, oz], i) => (
            <mesh key={i} position={[ox, 2.4, oz]} castShadow>
              <coneGeometry args={[0.85, 4.8, 4]} />
              <meshStandardMaterial
                color="#eab308"
                emissive="#ca8a04"
                emissiveIntensity={0.35}
                metalness={0.7}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* EX18 Sweets Factory Giant Lollipops */}
      {stage.floorType === 'sweets_factory' && (
        <group>
          {[
            [-half + 2, -5],
            [half - 2, -5],
            [-half + 2, 5],
            [half - 2, 5],
          ].map(([lx, lz], i) => (
            <group key={i} position={[lx, 0, lz]}>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.12, 0.12, 3.0, 8]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <cylinderGeometry args={[0.9, 0.9, 0.25, 16]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#f472b6' : '#38bdf8'}
                  emissive={i % 2 === 0 ? '#ec4899' : '#0284c7'}
                  emissiveIntensity={0.55}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* EX19 Grand Library Illuminated Floating Books */}
      {stage.floorType === 'grand_library' && (
        <group>
          {[-6, 0, 6].map((bx, i) => (
            <mesh key={i} position={[bx, 3.4, -7.5]} rotation={[0.2, i * 0.5, 0]}>
              <boxGeometry args={[1.1, 0.25, 0.8]} />
              <meshStandardMaterial
                color="#f59e0b"
                emissive="#eab308"
                emissiveIntensity={0.75}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Scoop Goal: Lunar Rover (N20), Ninja Kite (N14), Jungle Lift (N15), Submarine (N11), Cannon (N13/N18), Shuttle (N10), Balloon (N9/N16/N19), Snowcat (N8), Parachute (N6/N17), Speedboat (N5), Heli (N4/N12/Boss), or Mailbox */}
      {stage.floorType === 'lunar_base' ? (
        <PressLunarRoverGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'ninja_mansion' ? (
        <PressNinjaKiteGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'sky_jungle' ? (
        <PressJungleLiftGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'undersea_dome' ? (
        <PressSubmarineGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'circus_tent' || stage.floorType === 'sweets_factory' ? (
        <PressCannonGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'space_station' ? (
        <PressShuttleGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'sakura_spa' ||
        stage.floorType === 'clock_tower' ||
        stage.floorType === 'grand_library' ? (
        <PressBalloonGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'ice_castle' ? (
        <PressSnowcatGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'airship' || stage.floorType === 'gold_pyramid' ? (
        <PressParachuteGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'ferry' ? (
        <PressSpeedboatGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : stage.floorType === 'helipad' ? (
        <PressHelicopterGoal
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          celebrating={celebrating}
          isPaused={isPaused}
        />
      ) : (
        <ScoopMailbox
          position={stage.mailboxPos}
          unlocked={mailboxUnlocked}
          isPaused={isPaused}
        />
      )}

      {/* Seasonal Festival Particles & Props */}
      <SeasonalFestivalOverlay
        season={season}
        arenaHalfSize={half}
        isPaused={isPaused}
      />

      {/* v8.6 Idea #5: Interactive Red 3D CO2 Fire Extinguishers (hit/flash/bowl to pop huge white smoke screen!) */}
      {(extinguishers ?? []).map((ext) => (
        <group
          key={ext.id}
          position={[ext.x, 0, ext.z]}
          rotation={[ext.popped ? 1.32 : 0, 0.4, ext.popped ? 0.35 : 0]}>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.76, 12]} />
            <meshStandardMaterial
              color={ext.popped ? '#94a3b8' : '#dc2626'}
              emissive={ext.popped ? '#000000' : '#991b1b'}
              emissiveIntensity={ext.popped ? 0 : 0.35}
              metalness={0.45}
              roughness={0.32}
            />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.06, 0.12, 0.16, 10]} />
            <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0.14, 0.72, 0]} rotation={[0, 0, -0.55]}>
            <coneGeometry args={[0.09, 0.24, 8]} />
            <meshStandardMaterial color="#09090b" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.46, 0.17]}>
            <boxGeometry args={[0.16, 0.22, 0.02]} />
            <meshStandardMaterial color="#fef08a" roughness={0.6} />
          </mesh>
          {!ext.popped && (
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.26, 0.36, 16]} />
              <meshBasicMaterial
                color="#ef4444"
                transparent
                opacity={0.55}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      ))}

      {/* v8.9 Idea #7: Wall-Mounted Brass Emergency Alarm Bells (hit or [E] Snipe to gather guards!) */}
      {(alarmBells ?? []).map((bl) => {
        const ringing = bl.ringTimer > 0;
        const ready = bl.cooldown <= 0;
        return (
          <group key={bl.id} position={[bl.x, 0, bl.z]}>
            {/* Steel Mounting Post resting cleanly at Y=0 */}
            <mesh position={[0, 0.95, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 1.9, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
            </mesh>
            {/* Crimson Backing Box */}
            <mesh position={[0, 1.78, 0]}>
              <boxGeometry args={[0.42, 0.42, 0.14]} />
              <meshStandardMaterial color="#991b1b" roughness={0.45} />
            </mesh>
            {/* Brass Alarm Dome Bell */}
            <mesh position={[0, 1.8, 0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.21, 0.12, 14]} />
              <meshStandardMaterial
                color={ringing ? '#fef08a' : ready ? '#facc15' : '#94a3b8'}
                emissive={ringing ? '#f59e0b' : ready ? '#ca8a04' : '#000000'}
                emissiveIntensity={ringing ? 1.5 : ready ? 0.45 : 0}
                metalness={0.85}
                roughness={0.22}
              />
            </mesh>
            {/* Ground ring showing ready / active sound lure */}
            {(ready || ringing) && (
              <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[ringing ? 0.5 : 0.28, ringing ? 0.72 : 0.38, 18]} />
                <meshBasicMaterial
                  color={ringing ? '#fef08a' : '#f59e0b'}
                  transparent
                  opacity={ringing ? 0.9 : 0.48}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* v9.0 Idea #5: Gleaming 3D Golden 35mm Film Roll Pickup (+2 Press Film!) */}
      {goldenFilmRoll && !goldenFilmRoll.collected && (
        <group position={[goldenFilmRoll.x, 0, goldenFilmRoll.z]}>
          <mesh position={[0, 0.56, 0]} rotation={[0.25, 0.6, 0.18]} castShadow>
            <cylinderGeometry args={[0.24, 0.24, 0.44, 14]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#eab308"
              emissiveIntensity={0.65}
              metalness={0.82}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.82, 0]} rotation={[0.25, 0.6, 0.18]}>
            <cylinderGeometry args={[0.11, 0.11, 0.12, 12]} />
            <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.3} />
          </mesh>
          <mesh position={[0.24, 0.54, 0]} rotation={[0, 0, 0.12]}>
            <boxGeometry args={[0.26, 0.28, 0.03]} />
            <meshStandardMaterial color="#78350f" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.62, 20]} />
            <meshBasicMaterial
              color="#fde047"
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Floating dust motes */}
      <AmbientMotes arenaHalfSize={half} isPaused={isPaused} />
    </group>
  );
});
