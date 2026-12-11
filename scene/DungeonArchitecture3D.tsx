/**
 * P1 Multi-Story 3D Dungeon Architecture Visuals (`v7.17`)
 * Ultra-lightweight (ZERO extra pointLights, cached procedural steel grating texture, minimal draw calls!):
 * - 2nd-Floor Steel Catwalk Decks w/ support columns, safety kickplates & drop-gap guardrails
 * - 3D Stepped Steel Staircases w/ anti-slip treads, stringer beams & twin handrails
 * - Animated Swinging Security Doors w/ steel jambs, window grilles & green/red/gold card readers
 * - Animated Roll-Up Corrugated Security Shutters + glowing Wall Control Switch Consoles
 * - Floating Spinning 3D Master Keycards!
 */
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {
  CatwalkDeckSpec,
  ControlRoomTerminalSpec,
  DungeonDoorSpec,
  DungeonKeySpec,
  EnclosedRoomSpec,
  HangingSignTrapSpec,
  KeyColorId,
  SecurityShutterSpec,
  StairRampSpec,
  StageDungeonArch,
  ZiplineSpec,
} from '../engine/dungeonArch';
import {getPropPbrSet} from '../engine/pbrMaterialFactory';
import type {Lang, WallBox} from '../types';

let _catwalkGrateTex: THREE.CanvasTexture | null = null;
function getCatwalkGrateTexture(): THREE.CanvasTexture | null {
  if (_catwalkGrateTex) return _catwalkGrateTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 128, 128);
  // Crisp industrial diamond-plate steel grate ribs
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 124, 124);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _catwalkGrateTex = tex;
  return tex;
}

let _secRoomSignTex: THREE.CanvasTexture | null = null;
function getSecurityRoomSignTexture(): THREE.CanvasTexture | null {
  if (_secRoomSignTex) return _secRoomSignTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#facc15';
  ctx.font = '900 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SECURITY CONTROL • 監視室', 256, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _secRoomSignTex = tex;
  return tex;
}

const KEY_HEX: Record<KeyColorId, string> = {
  gold: '#facc15',
  cyan: '#38bdf8',
  crimson: '#f43f5e',
};

const SecurityControlRoomMesh = React.memo(function SecurityControlRoomMesh({
  room,
  terminal,
  overridden,
  nearTerminal,
  showLabels,
  usingTouch,
  lang,
}: {
  room: EnclosedRoomSpec;
  terminal: ControlRoomTerminalSpec | null;
  overridden: boolean;
  nearTerminal: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  const signTex = useMemo(() => getSecurityRoomSignTexture(), []);
  const {x, z, w, d, wallHeight, doorWidth} = room;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const flankW = Math.max(0.45, (w - doorWidth) * 0.5);
  const accentHex = overridden ? '#34d399' : '#ef4444';

  return (
    <group>
      <group position={[x, 0, z]}>
        {/* Dark Tiled Surveillance Room Interior Floor Pad */}
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[w - 0.16, d - 0.16]} />
          <meshStandardMaterial color="#0f172a" roughness={0.55} metalness={0.35} />
        </mesh>
        {/* Interior Glowing Security Perimeter Trim Strip */}
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.min(hw, hd) * 0.72, Math.min(hw, hd) * 0.78, 4]} />
          <meshBasicMaterial color={accentHex} transparent opacity={0.45} depthWrite={false} />
        </mesh>

        {/* Back Solid Concrete & Steel Wall (-Z north) */}
        <mesh position={[0, wallHeight * 0.5, -hd]} castShadow receiveShadow>
          <boxGeometry args={[w + 0.32, wallHeight, 0.32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.46} />
        </mesh>

        {/* West & East Partition Walls with Bulletproof Observation Glass Windows! */}
        {([-hw, hw] as const).map((wx, wi) => (
          <group key={wi} position={[wx, 0, 0]}>
            {/* Lower Concrete Knee Wall */}
            <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.32, 1.24, d]} />
              <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.46} />
            </mesh>
            {/* Upper Header Wall */}
            <mesh position={[0, wallHeight - 0.36, 0]} castShadow>
              <boxGeometry args={[0.32, 0.72, d]} />
              <meshStandardMaterial color="#334155" metalness={0.62} roughness={0.4} />
            </mesh>
            {/* Front & Rear Corner Columns */}
            {[-hd + 0.16, hd - 0.16].map((cz, ci) => (
              <mesh key={ci} position={[0, wallHeight * 0.5, cz]}>
                <boxGeometry args={[0.36, wallHeight, 0.34]} />
                <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.3} />
              </mesh>
            ))}
            {/* Tinted Bulletproof Observation Glass Window (lightweight StandardMaterial!) */}
            <mesh position={[0, 1.82, 0]}>
              <boxGeometry args={[0.06, 1.16, d - 0.65]} />
              <meshStandardMaterial
                color={overridden ? '#10b981' : '#38bdf8'}
                transparent
                opacity={0.3}
                roughness={0.12}
                metalness={0.35}
              />
            </mesh>
          </group>
        ))}

        {/* Front South Wall Flanks Left & Right of the Security Doorway */}
        <mesh
          position={[-doorWidth * 0.5 - flankW * 0.5, wallHeight * 0.5, hd]}
          castShadow
          receiveShadow>
          <boxGeometry args={[flankW, wallHeight, 0.32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.58} roughness={0.44} />
        </mesh>
        <mesh
          position={[doorWidth * 0.5 + flankW * 0.5, wallHeight * 0.5, hd]}
          castShadow
          receiveShadow>
          <boxGeometry args={[flankW, wallHeight, 0.32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.58} roughness={0.44} />
        </mesh>

        {/* Open-Grid Steel Ceiling Joist Beams (keeps top-down visibility crystal clear while framing a real room!) */}
        {[-hd * 0.5, 0, hd * 0.5].map((bz, bi) => (
          <mesh key={bi} position={[0, wallHeight + 0.06, bz]}>
            <boxGeometry args={[w + 0.36, 0.14, 0.16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.28} />
          </mesh>
        ))}
        {/* Crisp Exterior Painted "SECURITY CONTROL • 監視室" Overhead Sign Plaque */}
        <mesh position={[0, wallHeight + 0.36, hd + 0.16]}>
          <boxGeometry args={[2.75, 0.52, 0.08]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, wallHeight + 0.36, hd + 0.21]}>
          <planeGeometry args={[2.68, 0.48]} />
          <meshBasicMaterial map={signTex ?? undefined} />
        </mesh>
      </group>

      {/* Multi-Monitor Surveillance Console & Master Override Terminal INSIDE the Security Control Room! */}
      {terminal && (
        <group position={[terminal.x, 0, terminal.z]}>
          {/* Steel Surveillance Console Desk */}
          <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.3, 1.04, 0.78]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Glowing Keyboard & Control Panel Deck */}
          <mesh position={[0, 1.06, 0.14]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[1.65, 0.06, 0.36]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={accentHex}
              emissiveIntensity={0.45}
            />
          </mesh>
          {/* Triple Surveillance CRT Monitor Bank */}
          {([-0.72, 0, 0.72] as const).map((mx, mi) => (
            <group key={mi} position={[mx, 1.48, -0.18]} rotation={[0, -mx * 0.22, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.64, 0.52, 0.22]} />
                <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0, 0.12]}>
                <planeGeometry args={[0.54, 0.4]} />
                <meshBasicMaterial
                  color={overridden ? '#34d399' : mi === 1 ? '#ef4444' : '#38bdf8'}
                />
              </mesh>
            </group>
          ))}
          {/* Prominent Pulsing Override Ring & Prompt */}
          {!overridden && (
            <mesh position={[0, 0.045, 0.58]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.62, 0.78, 22]} />
              <meshBasicMaterial
                color={nearTerminal ? '#34d399' : '#facc15'}
                transparent
                opacity={nearTerminal ? 0.88 : 0.52}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}
          {showLabels && nearTerminal && !overridden && (
            <Html position={[0, 2.25, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-1 rounded border-2 text-[10px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none bg-emerald-400 text-stone-950 border-white animate-bounce">
                {lang === 'en'
                  ? usingTouch
                    ? '🖥️ OVERRIDE CAMERAS & LASERS!'
                    : '[Space] 🖥️ HACK CONTROL ROOM!'
                  : usingTouch
                    ? '🖥️ 監視室制圧（全カメラ停止）!'
                    : '[Space] 🖥️ 監視室マスター制圧!'}
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
});

const CorridorWingWallsMesh = React.memo(function CorridorWingWallsMesh({
  walls,
}: {
  walls: WallBox[];
}) {
  // Only render freestanding corridor wing walls (room perimeter walls are already rendered by SecurityControlRoomMesh!)
  const wingWalls = useMemo(
    () =>
      walls.filter(
        (w) =>
          w.id.includes('_wing_'),
      ),
    [walls],
  );
  if (wingWalls.length === 0) return null;
  return (
    <group>
      {wingWalls.map((w) => (
        <group key={w.id} position={[w.x, 0, w.z]}>
          <mesh position={[0, w.h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[w.w, w.h, w.d]} />
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.46} />
          </mesh>
          {/* Steel Coping Top Cap & Hazard Base Trim */}
          <mesh position={[0, w.h + 0.05, 0]}>
            <boxGeometry args={[w.w + 0.08, 0.1, w.d + 0.08]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[w.w + 0.03, 0.14, w.d + 0.03]} />
            <meshStandardMaterial color="#eab308" metalness={0.35} roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

const CatwalkDeckMesh = React.memo(function CatwalkDeckMesh({
  deck,
}: {
  deck: CatwalkDeckSpec;
}) {
  const grateTex = useMemo(() => getCatwalkGrateTexture(), []);
  const {x, z, w, d, y, dropSide} = deck;
  const colPositions: Array<[number, number]> = [
    [-w * 0.46, -d * 0.42],
    [w * 0.46, -d * 0.42],
    [-w * 0.46, d * 0.42],
    [w * 0.46, d * 0.42],
  ];

  return (
    <group position={[x, 0, z]}>
      {/* Grounded Support Columns anchored cleanly at Y=0 */}
      {colPositions.map(([cx, cz], i) => (
        <mesh key={i} position={[cx, y * 0.5, cz]}>
          <cylinderGeometry args={[0.1, 0.13, y, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.76} roughness={0.34} />
        </mesh>
      ))}
      {/* Main Elevated Industrial Grated Steel Deck Slab (top surface sits strictly at Y = deck.y!) */}
      <mesh position={[0, y - 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.18, d]} />
        <meshStandardMaterial
          map={grateTex ?? undefined}
          color="#cbd5e1"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>
      {/* Yellow Industrial Safety Kickplate Edge Rim */}
      <mesh position={[0, y - 0.01, -d * 0.5 + 0.05]}>
        <boxGeometry args={[w, 0.12, 0.08]} />
        <meshStandardMaterial color="#eab308" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, y - 0.01, d * 0.5 - 0.05]}>
        <boxGeometry args={[w, 0.12, 0.08]} />
        <meshStandardMaterial color="#eab308" roughness={0.45} metalness={0.3} />
      </mesh>
      {/* Back Guardrail (-Z north edge) */}
      <mesh position={[0, y + 0.88, -d * 0.48]}>
        <boxGeometry args={[w, 0.06, 0.06]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[0, y + 0.45, -d * 0.48]}>
        <boxGeometry args={[w, 0.04, 0.04]} />
        <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* Front Guardrail (+Z south edge) with Open Center Drop-Down Gap for Tactical Drop Ambush! */}
      {dropSide === 'south' ? (
        <>
          {[-w * 0.34, w * 0.34].map((rx, ri) => (
            <group key={ri} position={[rx, y, d * 0.48]}>
              <mesh position={[0, 0.88, 0]}>
                <boxGeometry args={[w * 0.3, 0.06, 0.06]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0.44, 0]}>
                <boxGeometry args={[0.06, 0.88, 0.06]} />
                <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* Subtle Cyan Drop-Zone Edge Strip in center cutout */}
          <mesh position={[0, y + 0.02, d * 0.46]}>
            <boxGeometry args={[2.1, 0.03, 0.14]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        </>
      ) : (
        <mesh position={[0, y + 0.88, d * 0.48]}>
          <boxGeometry args={[w, 0.06, 0.06]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.28} />
        </mesh>
      )}
      {/* Railing Corner Stanchion Posts */}
      {[-w * 0.48, 0, w * 0.48].map((px, i) => (
        <mesh key={`post_${i}`} position={[px, y + 0.45, -d * 0.48]}>
          <boxGeometry args={[0.06, 0.9, 0.06]} />
          <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
});

const StairRampMesh = React.memo(function StairRampMesh({
  stair,
}: {
  stair: StairRampSpec;
}) {
  const {x, z, w, d, lowY, highY, ascendDir} = stair;
  const steps = 8;
  const rise = highY - lowY;
  const run = ascendDir === 'north' || ascendDir === 'south' ? d : w;
  const treadW = ascendDir === 'north' || ascendDir === 'south' ? w : d;
  const rotY =
    ascendDir === 'north'
      ? 0
      : ascendDir === 'south'
        ? Math.PI
        : ascendDir === 'east'
          ? -Math.PI / 2
          : Math.PI / 2;
  const slopeLen = Math.hypot(run, rise);
  const slopePitch = Math.atan2(rise, run);

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      {/* Stepped Anti-Slip Steel Stair Treads ascending toward -Z (local north) */}
      {Array.from({length: steps}).map((_, i) => {
        const frac = (i + 0.5) / steps;
        const sy = lowY + frac * rise;
        const sz = run * 0.5 - frac * run;
        const stepDepth = run / steps + 0.06;
        return (
          <mesh key={i} position={[0, sy - 0.04, sz]} receiveShadow>
            <boxGeometry args={[treadW - 0.14, 0.09, stepDepth]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#475569' : '#334155'}
              metalness={0.62}
              roughness={0.44}
            />
          </mesh>
        );
      })}
      {/* Twin Angled Structural Steel Stringer Beams + Safety Handrails */}
      {([-treadW * 0.48, treadW * 0.48] as const).map((sx, si) => (
        <group key={si} position={[sx, 0, 0]}>
          {/* Stringer Beam */}
          <mesh
            position={[0, lowY + rise * 0.5 - 0.14, 0]}
            rotation={[slopePitch, 0, 0]}>
            <boxGeometry args={[0.1, 0.24, slopeLen]} />
            <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.32} />
          </mesh>
          {/* Yellow Safety Top Handrail */}
          <mesh
            position={[0, lowY + rise * 0.5 + 0.78, 0]}
            rotation={[slopePitch, 0, 0]}>
            <boxGeometry args={[0.06, 0.06, slopeLen]} />
            <meshStandardMaterial color="#eab308" metalness={0.55} roughness={0.35} />
          </mesh>
          {/* Lower & Upper Rail Posts */}
          <mesh position={[0, lowY + 0.42, run * 0.46]}>
            <boxGeometry args={[0.06, 0.84, 0.06]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.3} />
          </mesh>
          <mesh position={[0, highY + 0.42, -run * 0.46]}>
            <boxGeometry args={[0.06, 0.84, 0.06]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* Ground Entry Glow Strip so Stair Foot is unmistakably inviting! */}
      <mesh position={[0, 0.025, run * 0.5 + 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[treadW * 0.72, 0.22]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.68} depthWrite={false} />
      </mesh>
    </group>
  );
});

function DungeonDoorVisual({
  door,
  isOpen,
  isUnlocked,
  hasRequiredKey,
  isNear,
  showLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  door: DungeonDoorSpec;
  isOpen: boolean;
  isUnlocked: boolean;
  hasRequiredKey: boolean;
  isNear: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const leafPivotRef = useRef<THREE.Group>(null);
  const effectiveLocked = door.locked && !isUnlocked;
  const keyHex = KEY_HEX[door.keyColor];
  const statusHex = effectiveLocked ? '#ef4444' : isOpen ? '#34d399' : '#38bdf8';

  useFrame((_, rawDelta) => {
    if (isPaused || !leafPivotRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const targetRot = isOpen ? -Math.PI * 0.54 : 0;
    leafPivotRef.current.rotation.y +=
      (targetRot - leafPivotRef.current.rotation.y) * Math.min(1, 10 * dt);
  });

  const rotY = door.orientation === 'x' ? 0 : Math.PI / 2;
  const leafW = door.width - 0.24;

  return (
    <group position={[door.x, 0, door.z]} rotation={[0, rotY, 0]}>
      {/* Heavy Bolted Steel Door Frame Jambs & Overhead Transom */}
      <mesh position={[-door.width * 0.5, 1.48, 0]} castShadow>
        <boxGeometry args={[0.24, 2.96, 0.44]} />
        <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[door.width * 0.5, 1.48, 0]} castShadow>
        <boxGeometry args={[0.24, 2.96, 0.44]} />
        <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.86, 0]} castShadow>
        <boxGeometry args={[door.width + 0.28, 0.28, 0.48]} />
        <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.34} />
      </mesh>
      {/* Overhead Status Indicator Bar (Red = Locked, Cyan = Closed, Emerald = Open) */}
      <mesh position={[0, 2.86, 0.26]}>
        <boxGeometry args={[0.85, 0.1, 0.04]} />
        <meshBasicMaterial color={statusHex} />
      </mesh>
      {/* Side Card Reader Keypad Box */}
      <mesh position={[door.width * 0.5 + 0.16, 1.38, 0.14]}>
        <boxGeometry args={[0.14, 0.26, 0.16]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.28} />
      </mesh>
      <mesh position={[door.width * 0.5 + 0.16, 1.44, 0.23]}>
        <sphereGeometry args={[0.042, 8, 8]} />
        <meshBasicMaterial color={effectiveLocked ? keyHex : '#34d399'} />
      </mesh>

      {/* Hinged Swinging Steel Door Leaf */}
      <group ref={leafPivotRef} position={[-leafW * 0.5, 0, 0]}>
        <mesh position={[leafW * 0.5, 1.36, 0]} castShadow receiveShadow>
          <boxGeometry args={[leafW, 2.68, 0.14]} />
          <meshStandardMaterial
            color={effectiveLocked ? '#451a03' : '#475569'}
            metalness={0.62}
            roughness={0.38}
          />
        </mesh>
        {/* Accent Lock Stripe & Barred Observation Window */}
        <mesh position={[leafW * 0.5, 1.36, 0]}>
          <boxGeometry args={[leafW - 0.12, 0.16, 0.17]} />
          <meshStandardMaterial
            color={effectiveLocked ? keyHex : '#38bdf8'}
            metalness={0.5}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[leafW * 0.5, 1.98, 0]}>
          <boxGeometry args={[0.68, 0.44, 0.17]} />
          <meshStandardMaterial color="#0f172a" roughness={0.18} metalness={0.8} />
        </mesh>
        {/* Brass Lever Handle */}
        <mesh position={[leafW - 0.24, 1.18, 0.11]}>
          <boxGeometry args={[0.24, 0.06, 0.08]} />
          <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
        </mesh>
      </group>

      {isNear && (
        <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.18, 1.32, 22]} />
          <meshBasicMaterial
            color={effectiveLocked && !hasRequiredKey ? '#ef4444' : '#38bdf8'}
            transparent
            opacity={0.78}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {showLabels && isNear && (
        <Html position={[0, 2.45, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-2 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              effectiveLocked
                ? hasRequiredKey
                  ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                  : 'bg-red-950/95 text-red-100 border-red-400'
                : 'bg-sky-400 text-slate-950 border-white animate-bounce'
            }`}>
            {effectiveLocked
              ? hasRequiredKey
                ? lang === 'en'
                  ? usingTouch
                    ? '🔓 UNLOCK DOOR!'
                    : '[Space] 🔓 UNLOCK!'
                  : usingTouch
                    ? '🔓 鍵で解錠!'
                    : '[Space] 🔓 鍵で解錠!'
                : lang === 'en'
                  ? '🔒 NEED 2F KEYCARD (or Director Badge)'
                  : '🔒 要2F鍵カード（or所長変装）'
              : isOpen
                ? lang === 'en'
                  ? usingTouch
                    ? '🚪 CLOSE DOOR'
                    : '[Space] 🚪 CLOSE'
                  : usingTouch
                    ? '🚪 扉を閉める'
                    : '[Space] 🚪 閉める'
                : lang === 'en'
                  ? usingTouch
                    ? '🚪 OPEN DOOR'
                    : '[Space] 🚪 OPEN'
                  : usingTouch
                    ? '🚪 扉を開ける'
                    : '[Space] 🚪 開ける'}
          </div>
        </Html>
      )}
    </group>
  );
}

function SecurityShutterVisual({
  shutter,
  isClosed,
  isNearSwitch,
  showLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  shutter: SecurityShutterSpec;
  isClosed: boolean;
  isNearSwitch: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const curtainRef = useRef<THREE.Group>(null);
  const cautionPbr = useMemo(() => getPropPbrSet('caution_header'), []);

  useFrame((_, rawDelta) => {
    if (isPaused || !curtainRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const targetScaleY = isClosed ? 1.0 : 0.1;
    curtainRef.current.scale.y +=
      (targetScaleY - curtainRef.current.scale.y) * Math.min(1, 9.5 * dt);
  });

  const rotY = shutter.orientation === 'x' ? 0 : Math.PI / 2;

  return (
    <group>
      {/* Heavy Roll-Up Corrugated Steel Security Shutter Frame */}
      <group position={[shutter.x, 0, shutter.z]} rotation={[0, rotY, 0]}>
        {/* Side Guide Channels */}
        {([-shutter.width * 0.5, shutter.width * 0.5] as const).map((gx, i) => (
          <mesh key={i} position={[gx, 1.6, 0]} castShadow>
            <boxGeometry args={[0.24, 3.2, 0.42]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        {/* Overhead Shutter Roller Drum Housing */}
        <mesh position={[0, 3.12, 0]} castShadow>
          <boxGeometry args={[shutter.width + 0.36, 0.48, 0.56]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.32} />
        </mesh>
        <mesh position={[0, 3.12, 0.29]}>
          <boxGeometry args={[shutter.width * 0.6, 0.1, 0.04]} />
          <meshBasicMaterial color={isClosed ? '#ef4444' : '#34d399'} />
        </mesh>

        {/* Animated Roll-Up Corrugated Shutter Curtain (pivots from Y = 2.94m top housing!) */}
        <group ref={curtainRef} position={[0, 2.94, 0]}>
          <mesh position={[0, -1.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[shutter.width - 0.16, 2.9, 0.22]} />
            <meshStandardMaterial color="#475569" metalness={0.72} roughness={0.36} />
          </mesh>
          {/* Hazard Chevron Bottom Safety Bar */}
          <mesh position={[0, -2.74, 0]}>
            <boxGeometry args={[shutter.width - 0.12, 0.32, 0.26]} />
            <meshStandardMaterial
              map={cautionPbr.map}
              roughness={0.45}
              metalness={0.4}
            />
          </mesh>
        </group>
      </group>

      {/* Adjacent Wall-Mounted / Pedestal Shutter Control Switch Console */}
      <group position={[shutter.switchX, 0, shutter.switchZ]}>
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.09, 0.12, 1.3, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.36, 0]}>
          <boxGeometry args={[0.42, 0.44, 0.26]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* Glowing Push-Button Dome */}
        <mesh position={[0, 1.38, 0.14]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshBasicMaterial color={isClosed ? '#ef4444' : '#34d399'} />
        </mesh>
        {isNearSwitch && (
          <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 0.86, 20]} />
            <meshBasicMaterial
              color={isClosed ? '#facc15' : '#34d399'}
              transparent
              opacity={0.82}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
        {showLabels && isNearSwitch && (
          <Html position={[0, 2.05, 0]} center zIndexRange={[10, 0]}>
            <div className="px-2 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-amber-400 text-stone-950 border-white animate-bounce">
              {isClosed
                ? lang === 'en'
                  ? usingTouch
                    ? '🚧 RAISE SHUTTER!'
                    : '[Space] 🚧 RAISE SHUTTER!'
                  : usingTouch
                    ? '🚧 シャッター開放!'
                    : '[Space] 🚧 シャッター開放!'
                : lang === 'en'
                  ? usingTouch
                    ? '🚧 DROP SHUTTER!'
                    : '[Space] 🚧 DROP SHUTTER!'
                  : usingTouch
                    ? '🚧 シャッター閉鎖!'
                    : '[Space] 🚧 シャッター閉鎖!'}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

function DungeonKeyPickupMesh({
  keySpec,
  collected,
  isPaused,
}: {
  keySpec: DungeonKeySpec;
  collected: boolean;
  isPaused: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const col = KEY_HEX[keySpec.keyColor];

  useFrame(({clock}) => {
    if (isPaused || collected || !ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 2.6;
    ref.current.position.y = keySpec.y + 0.72 + Math.sin(t * 3.8) * 0.14;
  });

  if (collected) return null;

  return (
    <group>
      <mesh
        position={[keySpec.x, keySpec.y + 0.04, keySpec.z]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.62, 20]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={0.75}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <group ref={ref} position={[keySpec.x, keySpec.y + 0.72, keySpec.z]}>
        {/* Sculpted Glowing Master Security Keycard + Metallic Brass Key Ring */}
        <mesh>
          <boxGeometry args={[0.52, 0.34, 0.05]} />
          <meshStandardMaterial
            color={col}
            emissive={col}
            emissiveIntensity={0.95}
            metalness={0.78}
            roughness={0.18}
          />
        </mesh>
        <mesh position={[-0.14, 0.04, 0.032]}>
          <boxGeometry args={[0.14, 0.12, 0.015]} />
          <meshStandardMaterial color="#fef9c3" metalness={0.9} roughness={0.15} />
        </mesh>
        <mesh position={[0.1, -0.04, 0.032]}>
          <boxGeometry args={[0.2, 0.06, 0.015]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <torusGeometry args={[0.1, 0.022, 8, 16]} />
          <meshStandardMaterial color="#fde047" metalness={0.92} roughness={0.18} />
        </mesh>
      </group>
    </group>
  );
}

/** Wave 3 #8: 2F High-Ground Hanging Neon Sign Drop Trap! */
function HangingSignTrapVisual({
  sign,
  dropped,
  nearLatch,
  showLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  sign: HangingSignTrapSpec;
  dropped: boolean;
  nearLatch: boolean;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const signRef = useRef<THREE.Group>(null);
  const armDx = sign.x - sign.latchX;
  const armDz = sign.z - sign.latchZ;
  const armLen = Math.hypot(armDx, armDz);
  const armMidX = (sign.x + sign.latchX) * 0.5;
  const armMidZ = (sign.z + sign.latchZ) * 0.5;
  const armYaw = Math.atan2(armDx, armDz);

  useFrame(({clock}, rawDelta) => {
    if (isPaused || !signRef.current) return;
    const dt = Math.min(rawDelta, 0.05);
    const targetY = dropped ? 0.42 : sign.latchY + 0.95;
    signRef.current.position.y +=
      (targetY - signRef.current.position.y) * Math.min(1, (dropped ? 16 : 6) * dt);
    signRef.current.rotation.z = dropped
      ? 0.24
      : Math.sin(clock.getElapsedTime() * 2.2) * 0.055;
  });

  return (
    <group>
      {/* 2F Release Lever Pedestal */}
      <group position={[sign.latchX, sign.latchY, sign.latchZ]}>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.32, 0.96, 0.24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.32} />
        </mesh>
        <mesh
          position={[0, 0.92, 0.14]}
          rotation={[dropped ? 0.65 : -0.55, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
          <meshStandardMaterial
            color={dropped ? '#64748b' : '#facc15'}
            emissive={dropped ? '#000000' : '#ca8a04'}
            emissiveIntensity={0.45}
            metalness={0.8}
          />
        </mesh>
        {!dropped && nearLatch && (
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.58, 0.72, 20]} />
            <meshBasicMaterial
              color="#facc15"
              transparent
              opacity={0.85}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
        {showLabels && nearLatch && !dropped && (
          <Html position={[0, 1.65, 0]} center zIndexRange={[10, 0]}>
            <div className="px-2.5 py-0.5 rounded border-2 text-[10px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none bg-amber-400 text-stone-950 border-white animate-bounce">
              {lang === 'en'
                ? usingTouch
                  ? '🏗️ DROP HANGING SIGN (+290pt)!'
                  : '[Space] 🏗️ DROP SIGN TRAP!'
                : usingTouch
                  ? '🏗️ 吊り看板を落として一網打尽!'
                  : '[Space] 🏗️ 吊り看板を落とす!'}
            </div>
          </Html>
        )}
      </group>

      {/* Overhead Steel Cantilever Gantry Boom */}
      <mesh
        position={[armMidX, sign.latchY + 2.05, armMidZ]}
        rotation={[0, armYaw, 0]}>
        <boxGeometry args={[0.18, 0.18, Math.max(0.5, armLen + 0.5)]} />
        <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[sign.latchX, sign.latchY + 1.05, sign.latchZ]}>
        <cylinderGeometry args={[0.07, 0.09, 2.1, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* 1F Ground Impact Hazard Target Ring */}
      {!dropped && (
        <mesh position={[sign.x, 0.032, sign.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.35, 1.52, 24]} />
          <meshBasicMaterial
            color="#f59e0b"
            transparent
            opacity={0.48}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Heavy Illuminated Neon Prison Sign Box */}
      <group ref={signRef} position={[sign.x, sign.latchY + 0.95, sign.z]}>
        {!dropped && (
          <mesh position={[0, 0.66, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.92, 6]} />
            <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
          </mesh>
        )}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.72, 0.34]} />
          <meshStandardMaterial
            color="#9f1239"
            emissive="#be123c"
            emissiveIntensity={dropped ? 0.12 : 0.62}
            metalness={0.45}
            roughness={0.32}
          />
        </mesh>
        <mesh position={[0, 0, 0.18]}>
          <boxGeometry args={[1.92, 0.52, 0.04]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#facc15"
            emissiveIntensity={dropped ? 0.1 : 0.78}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0, 0, -0.18]}>
          <boxGeometry args={[1.92, 0.52, 0.04]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#facc15"
            emissiveIntensity={dropped ? 0.1 : 0.78}
            roughness={0.24}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Wave 3 #8: 2F High-Ground Zipline Cable & Twin Anchor Pylons! */
const ZiplineVisual = React.memo(function ZiplineVisual({
  zipline,
  nearEnd,
  showLabels,
  usingTouch,
  lang,
}: {
  zipline: ZiplineSpec;
  nearEnd: 'a' | 'b' | null;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  const dx = zipline.bx - zipline.ax;
  const dy = zipline.by - zipline.ay;
  const dz = zipline.bz - zipline.az;
  const cableLen = Math.hypot(dx, dy, dz);
  const midX = (zipline.ax + zipline.bx) * 0.5;
  const midY = (zipline.ay + zipline.by) * 0.5 + 1.92;
  const midZ = (zipline.az + zipline.bz) * 0.5;
  const yaw = Math.atan2(dx, dz);

  return (
    <group>
      {/* Twin 2F Steel Zipline Anchor Pylons */}
      {[
        {key: 'a' as const, x: zipline.ax, y: zipline.ay, z: zipline.az},
        {key: 'b' as const, x: zipline.bx, y: zipline.by, z: zipline.bz},
      ].map((pt) => {
        const isNear = nearEnd === pt.key;
        return (
          <group key={pt.key} position={[pt.x, pt.y, pt.z]}>
            <mesh position={[0, 1.0, 0]}>
              <cylinderGeometry args={[0.065, 0.085, 2.0, 8]} />
              <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.24} />
            </mesh>
            <mesh position={[0, 1.95, 0]}>
              <sphereGeometry args={[0.13, 10, 8]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#0284c7"
                emissiveIntensity={0.85}
                metalness={0.5}
              />
            </mesh>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.52, 0.66, 18]} />
              <meshBasicMaterial
                color={isNear ? '#38bdf8' : '#0ea5e9'}
                transparent
                opacity={isNear ? 0.9 : 0.42}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            {showLabels && isNear && (
              <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 rounded border-2 text-[10px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none bg-cyan-400 text-slate-950 border-white animate-bounce">
                  {lang === 'en'
                    ? usingTouch
                      ? '🚡 ZIPLINE GLIDE (+120pt)!'
                      : '[Space] 🚡 ZIPLINE GLIDE!'
                    : usingTouch
                      ? '🚡 ジップライン滑走!'
                      : '[Space] 🚡 ジップライン滑走!'}
                </div>
              </Html>
            )}
          </group>
        );
      })}
      {/* Taut Glowing High-Tensile Steel Zipline Cable */}
      <mesh
        position={[midX, midY, midZ]}
        rotation={[Math.PI / 2, yaw, 0]}>
        <cylinderGeometry args={[0.024, 0.024, Math.max(0.5, cableLen), 6]} />
        <meshStandardMaterial
          color="#7dd3fc"
          emissive="#38bdf8"
          emissiveIntensity={0.7}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
});

export const DungeonArchitecture3D = React.memo(function DungeonArchitecture3D({
  arch,
  openDoorIds,
  unlockedDoorIds,
  collectedKeyIds,
  closedShutterIds,
  controlRoomOverridden,
  hasDirectorBadge,
  nearDoorId,
  nearShutterId,
  nearControlTerminal,
  hangingSignDropped = false,
  nearSignLatch = false,
  nearZiplineEnd = null,
  showLabels,
  usingTouch,
  lang,
  isPaused,
}: {
  arch: StageDungeonArch;
  openDoorIds: string[];
  unlockedDoorIds: string[];
  collectedKeyIds: string[];
  closedShutterIds: string[];
  controlRoomOverridden: boolean;
  hasDirectorBadge: boolean;
  nearDoorId: string | null;
  nearShutterId: string | null;
  nearControlTerminal: boolean;
  hangingSignDropped?: boolean;
  nearSignLatch?: boolean;
  nearZiplineEnd?: 'a' | 'b' | null;
  showLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  return (
    <group>
      {arch.rooms.map((rm) => (
        <SecurityControlRoomMesh
          key={rm.id}
          room={rm}
          terminal={
            arch.controlTerminal && arch.controlTerminal.roomId === rm.id
              ? arch.controlTerminal
              : null
          }
          overridden={controlRoomOverridden}
          nearTerminal={nearControlTerminal}
          showLabels={showLabels}
          usingTouch={usingTouch}
          lang={lang}
        />
      ))}
      <CorridorWingWallsMesh walls={arch.roomWalls} />
      {arch.catwalks.map((cw) => (
        <CatwalkDeckMesh key={cw.id} deck={cw} />
      ))}
      {arch.stairs.map((st) => (
        <StairRampMesh key={st.id} stair={st} />
      ))}
      {arch.doors.map((door) => {
        const hasKey =
          !door.locked ||
          hasDirectorBadge ||
          unlockedDoorIds.includes(door.id) ||
          (door.keyId ? collectedKeyIds.includes(door.keyId) : false) ||
          collectedKeyIds.length > 0;
        return (
          <DungeonDoorVisual
            key={door.id}
            door={door}
            isOpen={openDoorIds.includes(door.id)}
            isUnlocked={unlockedDoorIds.includes(door.id)}
            hasRequiredKey={hasKey}
            isNear={nearDoorId === door.id}
            showLabels={showLabels}
            usingTouch={usingTouch}
            lang={lang}
            isPaused={isPaused}
          />
        );
      })}
      {arch.shutters.map((sh) => (
        <SecurityShutterVisual
          key={sh.id}
          shutter={sh}
          isClosed={closedShutterIds.includes(sh.id)}
          isNearSwitch={nearShutterId === sh.id}
          showLabels={showLabels}
          usingTouch={usingTouch}
          lang={lang}
          isPaused={isPaused}
        />
      ))}
      {arch.keys.map((ks) => (
        <DungeonKeyPickupMesh
          key={ks.id}
          keySpec={ks}
          collected={collectedKeyIds.includes(ks.id)}
          isPaused={isPaused}
        />
      ))}
      {arch.hangingSign && (
        <HangingSignTrapVisual
          sign={arch.hangingSign}
          dropped={hangingSignDropped}
          nearLatch={nearSignLatch}
          showLabels={showLabels}
          usingTouch={usingTouch}
          lang={lang}
          isPaused={isPaused}
        />
      )}
      {arch.zipline && (
        <ZiplineVisual
          zipline={arch.zipline}
          nearEnd={nearZiplineEnd}
          showLabels={showLabels}
          usingTouch={usingTouch}
          lang={lang}
        />
      )}
    </group>
  );
});
