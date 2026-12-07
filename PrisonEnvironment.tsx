import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {Lang, StageDefinition, WallBox} from './types';

function createProceduralTexture(
  generator: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  size = 512,
  repeat = 6,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    generator(ctx, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function useFloorTexture(floorType: StageDefinition['floorType']) {
  const texture = useMemo(() => {
    return createProceduralTexture(
      (ctx, w, h) => {
        if (floorType === 'cellblock') {
          ctx.fillStyle = '#3b4252';
          ctx.fillRect(0, 0, w, h);
          const tiles = 8;
          const step = w / tiles;
          for (let r = 0; r < tiles; r++) {
            for (let c = 0; c < tiles; c++) {
              const shade = ((r + c) % 2 === 0 ? 4 : -4) + ((r * 7 + c * 13) % 7) - 3;
              ctx.fillStyle = `rgb(${58 + shade}, ${66 + shade}, ${82 + shade})`;
              ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
            }
          }
          ctx.strokeStyle = '#242936';
          ctx.lineWidth = 4;
          for (let i = 0; i <= tiles; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * step);
            ctx.lineTo(w, i * step);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(i * step, 0);
            ctx.lineTo(i * step, h);
            ctx.stroke();
          }
          // Subtle speckle grit
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          for (let i = 0; i < 400; i++) {
            const sx = (i * 97) % w;
            const sy = (i * 53) % h;
            ctx.fillRect(sx, sy, 3, 3);
          }
        } else if (floorType === 'courtyard') {
          ctx.fillStyle = '#2d3a4b';
          ctx.fillRect(0, 0, w, h);
          const rows = 8;
          const cols = 6;
          const rh = h / rows;
          const rw = w / cols;
          for (let r = 0; r < rows; r++) {
            const offset = (r % 2) * (rw * 0.5);
            for (let c = -1; c <= cols; c++) {
              const shade = ((r * 11 + c * 17) % 14) - 7;
              ctx.fillStyle = `rgb(${48 + shade}, ${62 + shade}, ${78 + shade})`;
              ctx.fillRect(c * rw + offset + 3, r * rh + 3, rw - 6, rh - 6);
            }
          }
          ctx.fillStyle = 'rgba(134, 239, 172, 0.08)';
          for (let i = 0; i < 120; i++) {
            ctx.fillRect((i * 83) % w, (i * 131) % h, 5, 5);
          }
        } else if (floorType === 'helipad') {
          // Rooftop helipad asphalt tarmac with crisp grid joints
          ctx.fillStyle = '#252b3b';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          for (let i = 0; i < 600; i++) {
            ctx.fillRect((i * 89) % w, (i * 67) % h, 3, 3);
          }
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 3;
          const step = w / 4;
          for (let i = 0; i <= 4; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * step);
            ctx.lineTo(w, i * step);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(i * step, 0);
            ctx.lineTo(i * step, h);
            ctx.stroke();
          }
        } else {
          // Warden wing polished checkered tile
          ctx.fillStyle = '#33293a';
          ctx.fillRect(0, 0, w, h);
          const tiles = 6;
          const step = w / tiles;
          for (let r = 0; r < tiles; r++) {
            for (let c = 0; c < tiles; c++) {
              const light = (r + c) % 2 === 0;
              ctx.fillStyle = light ? '#4b3f57' : '#31273b';
              ctx.fillRect(c * step + 1, r * step + 1, step - 2, step - 2);
            }
          }
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
          ctx.lineWidth = 3;
          for (let i = 0; i <= tiles; i++) {
            ctx.beginPath();
            ctx.moveTo(0, i * step);
            ctx.lineTo(w, i * step);
            ctx.stroke();
          }
        }
      },
      512,
      7,
    );
  }, [floorType]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

function useWallTexture() {
  const texture = useMemo(() => {
    return createProceduralTexture(
      (ctx, w, h) => {
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, w, h);
        const rows = 8;
        const cols = 4;
        const rh = h / rows;
        const rw = w / cols;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * (rw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const v = ((r * 13 + c * 29) % 12) - 6;
            ctx.fillStyle = `rgb(${74 + v}, ${86 + v}, ${104 + v})`;
            ctx.fillRect(c * rw + offset + 3, r * rh + 3, rw - 6, rh - 6);
          }
        }
      },
      256,
      3,
    );
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

const WallProp = React.memo(function WallProp({
  wall,
  wallTexture,
  isHighlightedHide,
  isActiveHide,
}: {
  wall: WallBox;
  wallTexture: THREE.CanvasTexture;
  isHighlightedHide: boolean;
  isActiveHide: boolean;
}) {
  const {x, z, w, h, d, kind} = wall;

  return (
    <RigidBody type="fixed" position={[x, 0, z]} colliders={false}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />

      {kind === 'bars' && (
        <group>
          {/* Low concrete curb */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.44, d]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>
          {/* Top steel beam */}
          <mesh position={[0, h - 0.16, 0]} castShadow>
            <boxGeometry args={[w, 0.32, d * 0.7]} />
            <meshStandardMaterial
              color="#334155"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          {/* Iron prison bars */}
          {Array.from({length: Math.max(4, Math.floor(w * 1.3))}).map(
            (_, idx, arr) => {
              const frac =
                arr.length > 1 ? idx / (arr.length - 1) - 0.5 : 0;
              return (
                <mesh
                  key={idx}
                  position={[frac * (w - 0.45), h / 2, 0]}
                  castShadow>
                  <cylinderGeometry args={[0.06, 0.06, h - 0.3, 8]} />
                  <meshStandardMaterial
                    color="#94a3b8"
                    metalness={0.8}
                    roughness={0.28}
                  />
                </mesh>
              );
            },
          )}
        </group>
      )}

      {kind === 'table' && (
        <group>
          {/* Tabletop */}
          <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.18, d * 0.72]} />
            <meshStandardMaterial color="#926341" roughness={0.7} />
          </mesh>
          {/* Side benches */}
          <mesh position={[0, 0.52, d * 0.42]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.92, 0.12, 0.32]} />
            <meshStandardMaterial color="#785032" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.52, -d * 0.42]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.92, 0.12, 0.32]} />
            <meshStandardMaterial color="#785032" roughness={0.8} />
          </mesh>
          {/* Legs */}
          <mesh position={[-w * 0.36, 0.5, 0]} castShadow>
            <boxGeometry args={[0.16, 1.0, d * 0.9]} />
            <meshStandardMaterial
              color="#475569"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[w * 0.36, 0.5, 0]} castShadow>
            <boxGeometry args={[0.16, 1.0, d * 0.9]} />
            <meshStandardMaterial
              color="#475569"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
        </group>
      )}

      {kind === 'locker' && (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              color={isActiveHide ? '#0e7490' : '#475569'}
              emissive={isActiveHide ? '#38bdf8' : isHighlightedHide ? '#0284c7' : '#000000'}
              emissiveIntensity={isActiveHide ? 0.55 : isHighlightedHide ? 0.3 : 0}
              metalness={0.45}
              roughness={0.5}
            />
          </mesh>
          {/* Orange/Cyan accent band indicating hideable locker */}
          <mesh position={[0, h * 0.78, 0]}>
            <boxGeometry args={[w + 0.05, 0.18, d + 0.05]} />
            <meshStandardMaterial
              color={isActiveHide || isHighlightedHide ? '#38bdf8' : '#f59e0b'}
              emissive={isActiveHide || isHighlightedHide ? '#38bdf8' : '#000000'}
              emissiveIntensity={isActiveHide ? 0.8 : 0.2}
              roughness={0.4}
            />
          </mesh>
          {/* Subtle floor cyan hide-zone marker */}
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[Math.max(w, d) * 0.62, Math.max(w, d) * 0.72, 24]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={isActiveHide ? 0.85 : isHighlightedHide ? 0.6 : 0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {kind === 'pillar' && (
        <group>
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[w * 1.08, 0.7, d * 1.08]} />
            <meshStandardMaterial color="#64748b" roughness={0.85} />
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w * 0.92, h, d * 0.92]} />
            <meshStandardMaterial map={wallTexture} roughness={0.85} />
          </mesh>
          <mesh position={[0, h - 0.25, 0]} castShadow>
            <boxGeometry args={[w * 1.12, 0.5, d * 1.12]} />
            <meshStandardMaterial
              color="#eab308"
              metalness={0.5}
              roughness={0.35}
            />
          </mesh>
        </group>
      )}

      {kind === 'desk' && (
        <group>
          <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 1.3, d]} />
            <meshStandardMaterial color="#6b3426" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.36, 0]} castShadow>
            <boxGeometry args={[w + 0.16, 0.14, d + 0.16]} />
            <meshStandardMaterial color="#8c4734" roughness={0.45} />
          </mesh>
          {/* Stack of secret dossiers */}
          <mesh position={[-0.9, 1.54, 0.1]} rotation={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.7, 0.22, 0.52]} />
            <meshStandardMaterial color="#f5ebd6" roughness={0.9} />
          </mesh>
          {/* Desk lamp */}
          <mesh position={[1.1, 1.68, -0.2]} castShadow>
            <cylinderGeometry args={[0.25, 0.32, 0.28, 10]} />
            <meshStandardMaterial
              color="#10b981"
              emissive="#10b981"
              emissiveIntensity={0.6}
            />
          </mesh>
        </group>
      )}

      {kind === 'crate' && (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              color={isActiveHide ? '#0e7490' : '#a16207'}
              emissive={isActiveHide ? '#38bdf8' : isHighlightedHide ? '#0284c7' : '#000000'}
              emissiveIntensity={isActiveHide ? 0.5 : isHighlightedHide ? 0.28 : 0}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.06, 0.2, d + 0.06]} />
            <meshStandardMaterial
              color={isActiveHide || isHighlightedHide ? '#38bdf8' : '#334155'}
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[Math.max(w, d) * 0.62, Math.max(w, d) * 0.72, 24]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={isActiveHide ? 0.85 : isHighlightedHide ? 0.6 : 0.22}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {kind === 'wall' && (
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial map={wallTexture} roughness={0.9} />
        </mesh>
      )}
    </RigidBody>
  );
});

function SodiumLamp({
  position,
  isPaused,
  isBlackout,
}: {
  position: [number, number, number];
  isPaused: boolean;
  isBlackout: boolean;
}) {
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame(({clock}) => {
    if (isPaused || !lightRef.current) return;
    const t = clock.getElapsedTime();
    lightRef.current.intensity = isBlackout
      ? 6 + Math.sin(t * 10 + position[0]) * 2.0
      : 20 + Math.sin(t * 7 + position[0]) * 1.8 + Math.sin(t * 19) * 0.6;
  });

  return (
    <group position={position}>
      <mesh castShadow>
        <boxGeometry args={[0.5, 0.22, 0.5]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.18, 0]}>
        <sphereGeometry args={[0.22, 10, 10]} />
        <meshBasicMaterial color={isBlackout ? '#f472b6' : '#fbbf24'} />
      </mesh>
      <pointLight
        ref={lightRef}
        color={isBlackout ? '#f472b6' : '#ffbe6b'}
        intensity={isBlackout ? 6 : 20}
        distance={14}
        decay={1.4}
        position={[0, -0.35, 0]}
        castShadow={false}
      />
    </group>
  );
}

function PowerBreakerBox({
  position,
  ready,
  isBlackout,
  nearBreaker,
  showWorldLabels,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  isBlackout: boolean;
  nearBreaker: boolean;
  showWorldLabels: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const leverRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const s = nearBreaker
        ? 1.18 + Math.sin(t * 7) * 0.14
        : ready
          ? 1.0 + Math.sin(t * 3.5) * 0.08
          : 0.9;
      ringRef.current.scale.set(s, s, 1);
    }
    if (leverRef.current) {
      leverRef.current.rotation.x = isBlackout ? 0.65 : -0.65;
    }
  });

  const statusColor = isBlackout ? '#f472b6' : ready ? '#facc15' : '#64748b';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Stand */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[0.35, 1.4, 0.35]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Breaker cabinet */}
      <mesh position={[0, 1.65, 0]} castShadow>
        <boxGeometry args={[0.92, 1.05, 0.56]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={statusColor}
          emissiveIntensity={nearBreaker ? 0.55 : ready ? 0.25 : 0.1}
          metalness={0.55}
          roughness={0.35}
        />
      </mesh>
      {/* Warning stripe */}
      <mesh position={[0, 2.08, 0.3]}>
        <boxGeometry args={[0.72, 0.16, 0.05]} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={ready || isBlackout ? 1.1 : 0.1}
        />
      </mesh>
      {/* Breaker lever handle */}
      <mesh ref={leverRef} position={[0, 1.62, 0.35]} castShadow>
        <boxGeometry args={[0.14, 0.45, 0.12]} />
        <meshStandardMaterial color="#ef4444" roughness={0.35} />
      </mesh>
      {/* Floor interactive ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.38, 24]} />
        <meshBasicMaterial
          color={statusColor}
          transparent
          opacity={nearBreaker ? 0.9 : ready ? 0.55 : 0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={statusColor}
        intensity={ready || isBlackout ? 18 : 4}
        distance={9}
        decay={1.5}
        position={[0, 2.0, 0.4]}
        castShadow={false}
      />
      {showWorldLabels && (ready || isBlackout) && (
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
              : nearBreaker
                ? lang === 'en'
                  ? '[Space] ⚡FLIP!'
                  : '[Space] ⚡停電!'
                : lang === 'en'
                  ? '⚡ POWER'
                  : '⚡ ブレーカー'}
          </div>
        </Html>
      )}
    </group>
  );
}

function VentDuctPad({
  position,
  ready,
  nearDuct,
  showWorldLabels,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  nearDuct: boolean;
  showWorldLabels: boolean;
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
      {/* Glowing floor ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.48, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={nearDuct ? 0.92 : ready ? 0.52 : 0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight
        color={col}
        intensity={ready ? 14 : 3}
        distance={8}
        decay={1.6}
        position={[0, 0.8, 0]}
        castShadow={false}
      />
      {showWorldLabels && ready && (
        <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              nearDuct
                ? 'bg-teal-400 text-stone-950 border-white animate-bounce'
                : 'bg-slate-950/80 text-teal-200 border-teal-400/70'
            }`}>
            {nearDuct
              ? lang === 'en'
                ? '[Space] 🌀WARP!'
                : '[Space] 🌀ワープ!'
              : lang === 'en'
                ? '🌀 VENT'
                : '🌀 ダクト'}
          </div>
        </Html>
      )}
    </group>
  );
}

function SecretSafeBox({
  position,
  clues,
  cluesNeeded,
  opened,
  nearSafe,
  showWorldLabels,
  lang,
  isPaused,
}: {
  position: [number, number];
  clues: number;
  cluesNeeded: number;
  opened: boolean;
  nearSafe: boolean;
  showWorldLabels: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const canOpen = !opened && clues >= cluesNeeded;

  useFrame(({clock}) => {
    if (isPaused || !ringRef.current) return;
    const t = clock.getElapsedTime();
    const s = canOpen ? 1.12 + Math.sin(t * 6) * 0.14 : 1.0;
    ringRef.current.scale.set(s, s, 1);
  });

  const col = opened ? '#64748b' : canOpen ? '#facc15' : '#f472b6';

  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, 1.36, 1.02]} />
        <meshStandardMaterial
          color={opened ? '#334155' : '#1e293b'}
          emissive={col}
          emissiveIntensity={opened ? 0.05 : canOpen ? 0.45 : 0.15}
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>
      {/* Dial Wheel on front (+Z) */}
      <mesh position={[0, 0.72, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.08, 14]} />
        <meshStandardMaterial
          color={col}
          emissive={col}
          emissiveIntensity={canOpen ? 0.9 : 0.25}
          metalness={0.85}
          roughness={0.2}
        />
      </mesh>
      {/* Glowing floor ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.05, 1.36, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={opened ? 0.15 : canOpen ? 0.85 : 0.4}
          side={THREE.DoubleSide}
        />
      </mesh>
      {!opened && (
        <pointLight
          color={col}
          intensity={canOpen ? 22 : 10}
          distance={9}
          decay={1.4}
          position={[0, 1.7, 0.4]}
          castShadow={false}
        />
      )}
      {showWorldLabels && !opened && (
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
                  ? '[Space] 🔐CRACK SAFE!'
                  : '[Space] 🔐金庫開錠!'
                : lang === 'en'
                  ? '🔓 SAFE READY!'
                  : '🔓 金庫解錠OK!'
              : lang === 'en'
                ? `🔐 SAFE (${clues}/${cluesNeeded} notes)`
                : `🔐 秘密金庫(メモ${clues}/${cluesNeeded})`}
          </div>
        </Html>
      )}
    </group>
  );
}

function BroadcastMicStation({
  position,
  ready,
  active,
  nearMic,
  showWorldLabels,
  lang,
  isPaused,
}: {
  position: [number, number];
  ready: boolean;
  active: boolean;
  nearMic: boolean;
  showWorldLabels: boolean;
  lang: Lang;
  isPaused: boolean;
}) {
  const waveRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}) => {
    if (isPaused || !waveRef.current) return;
    const t = clock.getElapsedTime();
    const s = active
      ? 1.0 + ((t * 2.2) % 1.0) * 2.6
      : nearMic
        ? 1.15 + Math.sin(t * 7) * 0.12
        : 1.0;
    waveRef.current.scale.set(s, s, 1);
  });

  const col = active ? '#f472b6' : ready ? '#22d3ee' : '#64748b';

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Broadcast console desk */}
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.1, 0.65]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={col}
          emissiveIntensity={active ? 0.55 : nearMic ? 0.35 : 0.12}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>
      {/* Mic stand & retro capsule */}
      <mesh position={[0, 1.45, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.75, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial
          color={col}
          emissive={col}
          emissiveIntensity={active ? 1.5 : ready ? 0.75 : 0.1}
        />
      </mesh>
      {/* Floor broadcast ring */}
      <mesh
        ref={waveRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.32, 24]} />
        <meshBasicMaterial
          color={col}
          transparent
          opacity={active ? 0.78 : nearMic ? 0.9 : ready ? 0.5 : 0.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <pointLight
        color={col}
        intensity={active ? 26 : ready ? 14 : 3}
        distance={10}
        decay={1.4}
        position={[0, 2.0, 0]}
        castShadow={false}
      />
      {showWorldLabels && (ready || active) && (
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
              : nearMic
                ? lang === 'en'
                  ? '[Space] 🎙️FAKE PA!'
                  : '[Space] 🎙️偽放送!'
                : lang === 'en'
                  ? '🎙️ PA MIC'
                  : '🎙️ 放送マイク'}
          </div>
        </Html>
      )}
    </group>
  );
}

function EscapeTunnelSpot({
  position,
  exitPos,
  digs,
  near,
  showWorldLabels,
  lang,
}: {
  position: [number, number];
  exitPos: [number, number];
  digs: number;
  near: boolean;
  showWorldLabels: boolean;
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
        <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.18, 22]} />
          <meshBasicMaterial
            color={open ? '#34d399' : near ? '#fde047' : '#d97706'}
            transparent
            opacity={near || open ? 0.85 : 0.42}
            side={THREE.DoubleSide}
          />
        </mesh>
        {showWorldLabels && (
          <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
            <div
              className={`px-1.5 py-0.5 rounded border text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
                open
                  ? 'bg-emerald-500 text-stone-950 border-white'
                  : near
                    ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                    : 'bg-stone-950/85 text-amber-200 border-amber-500/70'
              }`}>
              {open
                ? lang === 'en'
                  ? '[Space] 🕳️ ESCAPE TUNNEL!'
                  : '[Space] 🕳️ 脱獄トンネル抜け道!'
                : near
                  ? lang === 'en'
                    ? `[Space] 🥄 DIG (${digs}/3)`
                    : `[Space] 🥄 スプーン掘り (${digs}/3)`
                  : lang === 'en'
                    ? `🥄 LOOSE TILE (${digs}/3)`
                    : `🥄 怪しい床 (${digs}/3)`}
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
}

function CoffeeBreakSpot({
  position,
  active,
  nearEavesdrop,
  showWorldLabels,
  lang,
}: {
  position: [number, number];
  active: boolean;
  nearEavesdrop: boolean;
  showWorldLabels: boolean;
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
      {showWorldLabels && (
        <Html position={[0, 2.25, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-2 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              nearEavesdrop
                ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                : 'bg-pink-950/90 text-pink-200 border-pink-400'
            }`}>
            {nearEavesdrop
              ? lang === 'en'
                ? '[E] 👂 EAVESDROP GOSSIP!'
                : '[E] 👂 秘密の愚痴を盗み聞き!'
              : lang === 'en'
                ? '☕ COFFEE BREAK GOSSIP'
                : '☕ 休憩室・極秘恋バナ中'}
          </div>
        </Html>
      )}
    </group>
  );
}

function PressHelicopterGoal({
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
}

function ScoopMailbox({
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

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const s = unlocked ? 1.15 + Math.sin(t * 5) * 0.16 : 0.95 + Math.sin(t * 2) * 0.05;
      ringRef.current.scale.set(s, s, 1);
      ringRef.current.rotation.z = t * (unlocked ? 1.5 : 0.4);
    }
    if (beaconRef.current) {
      beaconRef.current.visible = unlocked;
      if (unlocked) {
        beaconRef.current.scale.set(
          1 + Math.sin(t * 6) * 0.15,
          1,
          1 + Math.sin(t * 6) * 0.15,
        );
      }
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Pedestal */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[1.25, 1.4, 0.3, 18]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
      {/* Classic Scoop Postbox Pillar */}
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.28, 1.3, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Postbox head */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <boxGeometry args={[0.88, 0.95, 0.72]} />
        <meshStandardMaterial
          color={unlocked ? '#10b981' : '#dc2626'}
          emissive={unlocked ? '#34d399' : '#7f1d1d'}
          emissiveIntensity={unlocked ? 1.2 : 0.3}
          roughness={0.35}
        />
      </mesh>
      {/* Mail slot */}
      <mesh position={[0, 2.02, 0.38]}>
        <boxGeometry args={[0.56, 0.12, 0.06]} />
        <meshStandardMaterial color="#facc15" metalness={0.7} roughness={0.2} />
      </mesh>
      {/* Pulsing ground ring */}
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.45, 1.9, 28]} />
        <meshBasicMaterial
          color={unlocked ? '#34d399' : '#f59e0b'}
          transparent
          opacity={unlocked ? 0.85 : 0.45}
          side={THREE.DoubleSide}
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
      <pointLight
        color={unlocked ? '#34d399' : '#f59e0b'}
        intensity={unlocked ? 28 : 10}
        distance={11}
        decay={1.4}
        position={[0, 2.5, 0]}
        castShadow={false}
      />
    </group>
  );
}

const moteDummy = new THREE.Object3D();

function AmbientMotes({
  arenaHalfSize,
  isPaused,
}: {
  arenaHalfSize: number;
  isPaused: boolean;
}) {
  const COUNT = 42;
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
}

export const PrisonEnvironment = React.memo(function PrisonEnvironment({
  stage,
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
  celebrating,
}: {
  stage: StageDefinition;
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
  celebrating: boolean;
}) {
  const floorTex = useFloorTexture(stage.floorType);
  const wallTex = useWallTexture();
  const half = stage.arenaHalfSize;
  const full = half * 2;
  const wallHeight = 4.2;
  const wallThick = 1.4;

  return (
    <group>
      {/* Thick physical floor slab so dynamic bodies never tunnel */}
      <RigidBody type="fixed" friction={1} name="prison_floor">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[full + 8, 1, full + 8]} />
          <meshStandardMaterial map={floorTex} roughness={0.86} />
        </mesh>
      </RigidBody>

      {/* Stage 3 Crimson Velvet Carpet Runner */}
      {stage.floorType === 'warden' && (
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[4.8, 0.04, full - 2]} />
          <meshStandardMaterial color="#881337" roughness={0.92} />
        </mesh>
      )}

      {/* Stage 1 Cellblock center guidance strip */}
      {stage.floorType === 'cellblock' && (
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[0.35, 0.03, full - 3]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.8} />
        </mesh>
      )}

      {/* Perimeter physical concrete prison walls sealing all 4 edges */}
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
          <meshStandardMaterial map={wallTex} roughness={0.9} />
        </mesh>

        {/* South wall (+Z) - lower so camera view stays clear */}
        <CuboidCollider
          args={[full / 2 + wallThick, wallHeight / 2, wallThick / 2]}
          position={[0, wallHeight / 2, half + wallThick / 2]}
        />
        <mesh position={[0, 0.65, half + wallThick / 2]} receiveShadow>
          <boxGeometry args={[full + wallThick * 2, 1.3, wallThick]} />
          <meshStandardMaterial map={wallTex} roughness={0.9} />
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
          <meshStandardMaterial map={wallTex} roughness={0.9} />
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
          <meshStandardMaterial map={wallTex} roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Corner security towers / bollards for rich silhouette */}
      {[
        [-half, -half],
        [half, -half],
        [-half, half],
        [half, half],
      ].map(([cx, cz], idx) => (
        <group key={idx} position={[cx, 0, cz]}>
          <mesh position={[0, 2.7, 0]} castShadow>
            <boxGeometry args={[2.1, 5.4, 2.1]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
          <mesh position={[0, 5.55, 0]}>
            <boxGeometry args={[2.35, 0.28, 2.35]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={0.4}
            />
          </mesh>
        </group>
      ))}

      {/* Interior obstacles */}
      {stage.walls.map((w) => (
        <WallProp
          key={w.id}
          wall={w}
          wallTexture={wallTex}
          isHighlightedHide={nearHideWallId === w.id}
          isActiveHide={activeHideWallId === w.id}
        />
      ))}

      {/* Sodium wall lamps */}
      {stage.lampPositions.map((pos, idx) => (
        <SodiumLamp
          key={idx}
          position={pos}
          isPaused={isPaused}
          isBlackout={isBlackout}
        />
      ))}

      {/* Interactive Power Breaker Box */}
      <PowerBreakerBox
        position={stage.breakerPos}
        ready={breakerReady}
        isBlackout={isBlackout}
        nearBreaker={nearBreaker}
        showWorldLabels={showWorldLabels}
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
        lang={lang}
      />

      {/* Coffee Break Eavesdropping Zone */}
      <CoffeeBreakSpot
        position={stage.breakSpotPos}
        active={coffeeBreakActive}
        nearEavesdrop={nearEavesdrop}
        showWorldLabels={showWorldLabels}
        lang={lang}
      />

      {/* Scoop Goal: Hovering News Press Helicopter on Stage 4, or Scoop Mailbox on Stages 1-3 */}
      {stage.floorType === 'helipad' ? (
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

      {/* Floating dust motes */}
      <AmbientMotes arenaHalfSize={half} isPaused={isPaused} />
    </group>
  );
});
