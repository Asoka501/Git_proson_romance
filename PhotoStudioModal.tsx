import {Canvas, useFrame, useThree} from '@react-three/fiber';
import React, {Suspense, useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {AnimalCharacter} from './components/AnimalCharacter';
import {
  HumanoidCharacter,
  type CharacterExpression,
  type CharacterStyle,
} from './components/HumanoidCharacter';
import {PlayerAccessories3D} from './PlayerAccessories3D';
import {
  ACCESSORIES,
  CUSTOM_PALETTES,
  DEFAULT_LOADOUT,
  PLAYER_OUTFITS,
  getAccessorySlot,
  getOutfitMeta,
  getPaletteMeta,
} from './scoopAlbum';
import type {
  AccessoryId,
  AccessoryLoadout,
  CustomPaletteId,
  Lang,
  PlayerOutfitId,
} from './types';
import {MenuOverlay, gameAudio} from './utils/helper';

type CoStarId = 'director' | 'guard' | 'boss_inmate' | 'informant' | 'k9';
type StudioLightTheme = 'noir' | 'romance' | 'gold';
type StudioPose =
  | 'idle'
  | 'walk'
  | 'run'
  | 'action'
  | 'jump'
  | 'dance'
  | 'salute';

const STUDIO_BG_SWATCHES = [
  {id: 'auto', color: '', label: 'Auto'},
  {id: 'rose', color: '#3b0724', label: 'Rose'},
  {id: 'midnight', color: '#091124', label: 'Night'},
  {id: 'emerald', color: '#062c24', label: 'Jade'},
  {id: 'violet', color: '#240b42', label: 'Neon'},
  {id: 'gold', color: '#2b1b06', label: 'Gold'},
  {id: 'sky', color: '#0c2d48', label: 'Ice'},
  {id: 'crimson', color: '#380910', label: 'Ruby'},
] as const;
type StudioFrame = 'none' | 'newspaper' | 'cheki' | 'wanted';
type StudioFilter = 'none' | 'sepia' | 'noir_bw' | 'neon_pop' | 'pastel';
type StudioLocation =
  | 'cellblock'
  | 'courtyard'
  | 'helipad'
  | 'airship'
  | 'museum'
  | 'ice_castle'
  | 'undersea_dome'
  | 'circus_tent'
  | 'ninja_mansion'
  | 'sky_jungle'
  | 'clock_tower'
  | 'gold_pyramid'
  | 'sweets_factory'
  | 'grand_library'
  | 'lunar_base';
type StudioEmotionStamp = 'none' | 'heart' | 'shock' | 'sparkles';
type StudioParticleMode = 'none' | 'hearts' | 'snow' | 'sakura' | 'stars';
type StudioZoomPreset = 'close' | 'normal' | 'wide';
type StudioNewsStamp = 'none' | 'extra' | 'secret' | 'romance' | 'god';
type StudioPropId =
  | 'none'
  | 'piano'
  | 'cake'
  | 'sofa'
  | 'red_carpet'
  | 'spotlight_arch';
type StudioPitch = 'low' | 'eye' | 'high';
type StudioAspect = '16:9' | '1:1' | '9:16';

const STUDIO_PRESET_KEY = 'prison_romance_studio_presets_v1';

const NEWS_STAMP_MAP: Record<
  Exclude<StudioNewsStamp, 'none'>,
  {ja: string; en: string; bg: string}
> = {
  extra: {ja: '【号外!!】', en: 'EXTRA!!', bg: '#e11d48'},
  secret: {ja: '【極秘特写】', en: 'TOP SECRET', bg: '#1e293b'},
  romance: {ja: '【熱愛発覚♡】', en: 'IN LOVE ♡', bg: '#db2777'},
  god: {ja: '【伝説の神回】', en: 'GOD TIER', bg: '#d97706'},
};

const FILTER_CSS: Record<StudioFilter, string> = {
  none: 'none',
  sepia: 'sepia(0.85) contrast(1.12) brightness(0.98)',
  noir_bw: 'grayscale(1) contrast(1.42) brightness(0.95)',
  neon_pop: 'saturate(1.9) contrast(1.2) hue-rotate(-10deg)',
  pastel: 'saturate(1.25) brightness(1.14) contrast(0.92)',
};

const heartDummy = new THREE.Object3D();

function StudioFloatingParticles({mode}: {mode: StudioParticleMode}) {
  const COUNT = 32;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        x: (((i * 67) % 100) / 100 - 0.5) * 5.6,
        y: ((i * 43) % 100) / 26,
        z: (((i * 29) % 100) / 100 - 0.5) * 3.4,
        speed: 0.55 + (i % 4) * 0.22,
        phase: i * 0.85,
      })),
    [],
  );

  useFrame(({clock}) => {
    const m = meshRef.current;
    if (!m) return;
    if (mode === 'none') {
      m.visible = false;
      return;
    }
    m.visible = true;
    const t = clock.getElapsedTime();
    const fallsDown = mode === 'snow' || mode === 'sakura';
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const y = fallsDown
        ? 3.7 - ((s.y + t * s.speed) % 3.6)
        : mode === 'stars'
          ? 0.4 + s.y + Math.sin(t * 1.5 + s.phase) * 0.2
          : ((s.y + t * s.speed) % 3.4) + 0.3;
      heartDummy.position.set(
        s.x + Math.sin(t * 2 + s.phase) * (mode === 'sakura' ? 0.42 : 0.22),
        y,
        s.z + Math.cos(t * 1.7 + s.phase) * 0.2,
      );
      heartDummy.rotation.set(t * 1.5, t * 2.2 + s.phase, 0);
      const sc =
        mode === 'snow'
          ? 0.08
          : mode === 'stars'
            ? 0.1 + Math.sin(t * 4.5 + s.phase) * 0.045
            : 0.11 + Math.sin(t * 3 + s.phase) * 0.03;
      heartDummy.scale.setScalar(Math.max(0.03, sc));
      heartDummy.updateMatrix();
      m.setMatrixAt(i, heartDummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  const col =
    mode === 'snow'
      ? '#e0f2fe'
      : mode === 'sakura'
        ? '#fbcfe8'
        : mode === 'stars'
          ? '#fef08a'
          : '#ff4d8d';
  const emi =
    mode === 'snow'
      ? '#7dd3fc'
      : mode === 'sakura'
        ? '#f472b6'
        : mode === 'stars'
          ? '#facc15'
          : '#f43f5e';

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={col} emissive={emi} emissiveIntensity={0.9} />
    </instancedMesh>
  );
}

function StudioEmotion3D({stamp}: {stamp: StudioEmotionStamp}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 3.0;
    ref.current.position.y = 2.48 + Math.sin(t * 5) * 0.08;
  });
  if (stamp === 'none') return null;
  return (
    <group ref={ref} position={[0, 2.48, 0]}>
      {stamp === 'heart' && (
        <group>
          <mesh position={[-0.1, 0.08, 0]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color="#f43f5e" emissive="#ec4899" emissiveIntensity={1.0} />
          </mesh>
          <mesh position={[0.1, 0.08, 0]}>
            <sphereGeometry args={[0.13, 10, 10]} />
            <meshStandardMaterial color="#f43f5e" emissive="#ec4899" emissiveIntensity={1.0} />
          </mesh>
          <mesh position={[0, -0.06, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.2, 0.28, 8]} />
            <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={1.0} />
          </mesh>
        </group>
      )}
      {stamp === 'shock' && (
        <group>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[0.12, 0.36, 0.12]} />
            <meshStandardMaterial color="#facc15" emissive="#ef4444" emissiveIntensity={1.1} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshStandardMaterial color="#facc15" emissive="#ef4444" emissiveIntensity={1.1} />
          </mesh>
        </group>
      )}
      {stamp === 'sparkles' && (
        <group>
          {[0, 1, 2, 3].map((i) => {
            const ang = (i / 4) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(ang) * 0.34, 0, Math.sin(ang) * 0.34]}>
                <octahedronGeometry args={[0.11, 0]} />
                <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.25} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

function StudioProp3D({prop}: {prop: StudioPropId}) {
  if (prop === 'none') return null;
  if (prop === 'piano') {
    return (
      <group position={[0, 0, -1.25]}>
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[1.65, 0.5, 0.95]} />
          <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.55, 0.52]}>
          <boxGeometry args={[1.38, 0.1, 0.24]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 1.05, -0.15]} rotation={[0.45, 0, 0]}>
          <boxGeometry args={[1.6, 0.06, 0.85]} />
          <meshStandardMaterial color="#09090b" metalness={0.6} />
        </mesh>
      </group>
    );
  }
  if (prop === 'cake') {
    return (
      <group position={[0, 0, -0.3]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.62, 0.65, 0.5, 18]} />
          <meshStandardMaterial color="#fff1f2" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.48, 0.36, 18]} />
          <meshStandardMaterial color="#fbcfe8" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.98, 0]}>
          <cylinderGeometry args={[0.28, 0.3, 0.3, 16]} />
          <meshStandardMaterial color="#f472b6" />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={1.2} />
        </mesh>
      </group>
    );
  }
  if (prop === 'sofa') {
    return (
      <group position={[0, 0, -0.95]}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <boxGeometry args={[2.2, 0.52, 0.88]} />
          <meshStandardMaterial color="#be123c" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.78, -0.34]} castShadow>
          <boxGeometry args={[2.2, 0.65, 0.22]} />
          <meshStandardMaterial color="#9f1239" roughness={0.75} />
        </mesh>
      </group>
    );
  }
  if (prop === 'red_carpet') {
    return (
      <group>
        <mesh position={[0, 0.03, 0.2]}>
          <boxGeometry args={[1.8, 0.04, 3.8]} />
          <meshStandardMaterial color="#e11d48" emissive="#881337" emissiveIntensity={0.35} />
        </mesh>
        {[-1.15, 1.15].map((px, i) => (
          <mesh key={i} position={[px, 0.45, 0.8]}>
            <cylinderGeometry args={[0.06, 0.12, 0.9, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>
    );
  }
  return (
    <group position={[0, 1.65, -1.2]}>
      <mesh>
        <torusGeometry args={[1.65, 0.09, 10, 28]} />
        <meshStandardMaterial
          color="#f472b6"
          emissive="#ec4899"
          emissiveIntensity={1.3}
        />
      </mesh>
    </group>
  );
}

function StudioStageScene({
  outfit,
  palette,
  loadout,
  coStar,
  thirdStar,
  includeCatMike,
  includeChicken,
  includeHorse,
  includePanda,
  studioProp,
  pose,
  exprOverride,
  lightTheme,
  locationBg,
  customBgColor,
  emotionStamp,
  particleMode,
  zoomPreset,
  camPitch,
  camRoll,
  turnAngle,
}: {
  outfit: PlayerOutfitId;
  palette: CustomPaletteId;
  loadout: AccessoryLoadout;
  coStar: CoStarId;
  thirdStar: CoStarId | 'none';
  includeCatMike: boolean;
  includeChicken: boolean;
  includeHorse: boolean;
  includePanda: boolean;
  studioProp: StudioPropId;
  pose: StudioPose;
  exprOverride: 'auto' | 'happy' | 'charmed' | 'alert';
  lightTheme: StudioLightTheme;
  locationBg: StudioLocation;
  customBgColor: string;
  emotionStamp: StudioEmotionStamp;
  particleMode: StudioParticleMode;
  zoomPreset: StudioZoomPreset;
  camPitch: StudioPitch;
  camRoll: number;
  turnAngle: number;
}) {
  const stageRef = useRef<THREE.Group>(null);
  const playerRigRef = useRef<THREE.Group>(null);
  const coRigRef = useRef<THREE.Group>(null);
  const baseHumanoidPose: 'idle' | 'walk' | 'run' | 'action' =
    pose === 'jump'
      ? 'run'
      : pose === 'dance'
        ? 'walk'
        : pose === 'salute'
          ? 'action'
          : pose;
  const outfitMeta = useMemo(() => getOutfitMeta(outfit), [outfit]);
  const palMeta = useMemo(() => getPaletteMeta(palette), [palette]);
  const playerClothes =
    palette === 'outfit_default' ? outfitMeta.clothesColor : palMeta.clothesColor;
  const playerPants =
    palette === 'outfit_default' ? outfitMeta.pantsColor : palMeta.pantsColor;

  useFrame(({camera, clock}, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    const t = clock.getElapsedTime();
    if (stageRef.current) {
      stageRef.current.rotation.y = THREE.MathUtils.lerp(
        stageRef.current.rotation.y,
        turnAngle,
        Math.min(1, dt * 8),
      );
    }
    const animateRig = (g: THREE.Group | null, phase: number, baseRotY: number) => {
      if (!g) return;
      if (pose === 'jump') {
        g.position.y = Math.abs(Math.sin(t * 5.2 + phase)) * 0.58;
        g.rotation.set(0, baseRotY, 0);
      } else if (pose === 'dance') {
        g.position.y = Math.abs(Math.sin(t * 7.5 + phase)) * 0.16;
        g.rotation.set(0, baseRotY + Math.sin(t * 4.5 + phase) * 0.45, Math.sin(t * 7.5 + phase) * 0.12);
      } else if (pose === 'salute') {
        g.position.y = 0;
        g.rotation.set(-0.06, baseRotY, 0);
      } else {
        g.position.y = 0;
        g.rotation.set(0, baseRotY, 0);
      }
    };
    animateRig(playerRigRef.current, 0, Math.PI - 0.28);
    animateRig(coRigRef.current, 1.1, Math.PI + 0.3);
    const targetZ =
      zoomPreset === 'close' ? 3.7 : zoomPreset === 'wide' ? 6.6 : 5.2;
    const pitchOffset =
      camPitch === 'low' ? -0.58 : camPitch === 'high' ? 1.55 : 0;
    const targetY =
      (zoomPreset === 'close' ? 0.92 : zoomPreset === 'wide' ? 0.82 : 0.65) +
      pitchOffset;
    camera.position.z = THREE.MathUtils.lerp(
      camera.position.z,
      targetZ,
      Math.min(1, dt * 7),
    );
    camera.position.y = THREE.MathUtils.lerp(
      camera.position.y,
      targetY,
      Math.min(1, dt * 7),
    );
    camera.lookAt(0, 0.25, 0);
    camera.rotation.z = camRoll;
  });

  const locBgMap: Record<StudioLocation, string> = {
    cellblock: '#10182b',
    courtyard: '#0e223d',
    helipad: '#1c1836',
    airship: '#2c144a',
    museum: '#250c33',
    ice_castle: '#0b223d',
    undersea_dome: '#04223b',
    circus_tent: '#360a18',
    ninja_mansion: '#261129',
    sky_jungle: '#092e1d',
    clock_tower: '#261b0f',
    gold_pyramid: '#33220a',
    sweets_factory: '#38102b',
    grand_library: '#261810',
    lunar_base: '#080e24',
  };
  const bg =
    customBgColor ||
    (lightTheme === 'romance'
      ? locationBg === 'ice_castle'
        ? '#142a4c'
        : '#2b0924'
      : lightTheme === 'gold'
        ? '#24180b'
        : locBgMap[locationBg]);
  const keyColor =
    lightTheme === 'romance'
      ? '#f9a8d4'
      : lightTheme === 'gold'
        ? '#fde68a'
        : '#bae6fd';
  const rimColor =
    lightTheme === 'romance'
      ? '#f43f5e'
      : lightTheme === 'gold'
        ? '#f59e0b'
        : '#38bdf8';

  const studioExpression: CharacterExpression =
    exprOverride !== 'auto'
      ? exprOverride
      : emotionStamp === 'heart'
        ? 'charmed'
        : emotionStamp === 'shock'
          ? 'alert'
          : emotionStamp === 'sparkles' || pose === 'dance' || pose === 'salute'
            ? 'happy'
            : 'normal';

  const coColors =
    coStar === 'director'
      ? {skin: '#fde5ce', clothes: '#f8fafc', pants: '#881337', scale: 1.08, style: 'director' as CharacterStyle, body: 'feminine' as const, hair: '#9a3412'}
      : coStar === 'guard'
        ? {skin: '#f5cfa0', clothes: '#1e3a8a', pants: '#0f172a', scale: 1.04, style: 'guard' as CharacterStyle, body: 'athletic' as const, hair: '#1f2937'}
        : coStar === 'boss_inmate'
          ? {skin: '#d9a173', clothes: '#ea580c', pants: '#7c2d12', scale: 1.12, style: 'boss' as CharacterStyle, body: 'broad' as const, hair: '#18181b'}
          : {skin: '#fde2c4', clothes: '#a855f7', pants: '#3b0764', scale: 0.98, style: 'ally' as CharacterStyle, body: 'feminine' as const, hair: '#6b21a8'};

  return (
    <group>
      <color attach="background" args={[bg]} />
      <ambientLight color="#94a3b8" intensity={1.7} />
      <directionalLight position={[4, 7, 6]} color={keyColor} intensity={3.2} />
      <hemisphereLight
        color={keyColor}
        groundColor="#332233"
        intensity={1.2}
      />
      <pointLight
        position={[-3, 3.5, -2]}
        color={rimColor}
        intensity={24}
        distance={12}
      />
      <pointLight
        position={[3, 2.5, 3]}
        color="#ffe4c4"
        intensity={18}
        distance={10}
      />

      {/* Turntable Spotlight Pedestal */}
      <group ref={stageRef} position={[0, -0.9, 0]}>
        <mesh position={[0, -0.15, 0]} receiveShadow>
          <cylinderGeometry args={[2.45, 2.65, 0.3, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.38, 36]} />
          <meshBasicMaterial color={rimColor} />
        </mesh>

        {/* Custom Location Stage Backdrop Props (6 Locations!) */}
        {locationBg === 'cellblock' &&
          [-1.8, -0.9, 0, 0.9, 1.8].map((bx, i) => (
            <mesh key={i} position={[bx, 1.7, -1.65]}>
              <cylinderGeometry args={[0.045, 0.045, 3.4, 8]} />
              <meshStandardMaterial
                color="#475569"
                metalness={0.8}
                roughness={0.3}
              />
            </mesh>
          ))}
        {locationBg === 'courtyard' && (
          <group position={[0, 2.2, -2.4]}>
            <mesh>
              <sphereGeometry args={[0.72, 16, 16]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          </group>
        )}
        {locationBg === 'helipad' && (
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[1.4, 1.65, 32]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        )}
        {locationBg === 'airship' && (
          <group position={[0, 0.8, -2.2]}>
            {[-1.6, 0, 1.6].map((cx, i) => (
              <mesh key={i} position={[cx, -0.2 + (i % 2) * 0.35, 0]}>
                <sphereGeometry args={[0.95, 12, 10]} />
                <meshStandardMaterial color="#f5d0fe" roughness={0.95} />
              </mesh>
            ))}
          </group>
        )}
        {locationBg === 'museum' && (
          <group position={[0, 2.6, -1.2]}>
            <mesh>
              <torusGeometry args={[1.15, 0.08, 10, 24]} />
              <meshStandardMaterial
                color="#facc15"
                emissive="#eab308"
                emissiveIntensity={0.95}
                metalness={0.9}
              />
            </mesh>
          </group>
        )}
        {locationBg === 'ice_castle' && (
          <group>
            {[-1.7, 1.7].map((ix, i) => (
              <mesh key={i} position={[ix, 1.5, -1.7]}>
                <coneGeometry args={[0.45, 2.8, 6]} />
                <meshStandardMaterial
                  color="#bae6fd"
                  emissive="#38bdf8"
                  emissiveIntensity={0.55}
                  roughness={0.1}
                  metalness={0.6}
                />
              </mesh>
            ))}
          </group>
        )}
        {locationBg === 'undersea_dome' && (
          <group position={[0, 1.5, -2.0]}>
            <mesh>
              <torusGeometry args={[1.9, 0.09, 10, 32]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} metalness={0.7} />
            </mesh>
            {[-1.1, 0.8, 1.4].map((fx, i) => (
              <mesh key={i} position={[fx, 0.4 + (i % 2) * 0.5, -0.3]} scale={[0.18, 0.12, 0.36]}>
                <octahedronGeometry args={[1, 0]} />
                <meshBasicMaterial color="#67e8f9" />
              </mesh>
            ))}
          </group>
        )}
        {locationBg === 'circus_tent' && (
          <group position={[0, 2.3, -1.9]}>
            {[-1.6, -0.8, 0, 0.8, 1.6].map((cx, i) => (
              <mesh key={i} position={[cx, 0, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.32, 0.55, 3]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#ef4444' : '#facc15'} emissive={i % 2 === 0 ? '#b91c1c' : '#ca8a04'} emissiveIntensity={0.45} />
              </mesh>
            ))}
          </group>
        )}
        {locationBg === 'ninja_mansion' && (
          <group position={[0, 0, -1.85]}>
            <mesh position={[-1.55, 1.6, 0]}>
              <cylinderGeometry args={[0.11, 0.13, 3.2, 10]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
            <mesh position={[1.55, 1.6, 0]}>
              <cylinderGeometry args={[0.11, 0.13, 3.2, 10]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
            <mesh position={[0, 3.05, 0]}>
              <boxGeometry args={[3.9, 0.24, 0.32]} />
              <meshStandardMaterial color="#dc2626" />
            </mesh>
            <mesh position={[0, 2.55, 0]}>
              <boxGeometry args={[3.3, 0.16, 0.22]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          </group>
        )}
        {locationBg === 'sky_jungle' && (
          <group>
            {[-1.75, 1.75].map((tx, i) => (
              <group key={i} position={[tx, 0, -1.8]}>
                <mesh position={[0, 1.2, 0]}>
                  <cylinderGeometry args={[0.16, 0.24, 2.4, 8]} />
                  <meshStandardMaterial color="#78350f" />
                </mesh>
                <mesh position={[0, 2.5, 0]}>
                  <dodecahedronGeometry args={[0.92, 0]} />
                  <meshStandardMaterial color="#15803d" />
                </mesh>
              </group>
            ))}
          </group>
        )}
        {locationBg === 'clock_tower' && (
          <group position={[0, 1.8, -1.9]}>
            <mesh>
              <torusGeometry args={[1.45, 0.12, 8, 24]} />
              <meshStandardMaterial color="#f59e0b" emissive="#b45309" emissiveIntensity={0.6} metalness={0.85} />
            </mesh>
            <mesh position={[0, 0.35, 0.08]}>
              <boxGeometry args={[0.1, 0.9, 0.08]} />
              <meshStandardMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0.35, 0, 0.08]} rotation={[0, 0, Math.PI / 2]}>
              <boxGeometry args={[0.08, 0.7, 0.08]} />
              <meshStandardMaterial color="#fef08a" />
            </mesh>
          </group>
        )}
        {locationBg === 'gold_pyramid' && (
          <group position={[0, 1.25, -2.1]}>
            <mesh>
              <coneGeometry args={[1.9, 2.5, 4]} />
              <meshStandardMaterial color="#d97706" emissive="#b45309" emissiveIntensity={0.35} metalness={0.55} />
            </mesh>
          </group>
        )}
        {locationBg === 'sweets_factory' && (
          <group>
            {[-1.65, 1.65].map((lx, i) => (
              <group key={i} position={[lx, 0, -1.75]}>
                <mesh position={[0, 1.0, 0]}>
                  <cylinderGeometry args={[0.07, 0.07, 2.0, 8]} />
                  <meshStandardMaterial color="#f8fafc" />
                </mesh>
                <mesh position={[0, 2.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.56, 0.56, 0.16, 16]} />
                  <meshStandardMaterial color={i === 0 ? '#f472b6' : '#38bdf8'} emissive={i === 0 ? '#ec4899' : '#0284c7'} emissiveIntensity={0.55} />
                </mesh>
              </group>
            ))}
          </group>
        )}
        {locationBg === 'grand_library' && (
          <group position={[0, 1.5, -1.9]}>
            <mesh>
              <boxGeometry args={[3.6, 3.0, 0.25]} />
              <meshStandardMaterial color="#451a03" roughness={0.85} />
            </mesh>
            {[0.8, 0, -0.8].map((sy, i) => (
              <mesh key={i} position={[0, sy, 0.16]}>
                <boxGeometry args={[3.2, 0.18, 0.12]} />
                <meshStandardMaterial color={i === 1 ? '#facc15' : '#b45309'} />
              </mesh>
            ))}
          </group>
        )}
        {locationBg === 'lunar_base' && (
          <group position={[0, 2.1, -2.4]}>
            <mesh>
              <sphereGeometry args={[0.92, 16, 16]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.65} />
            </mesh>
            <mesh rotation={[Math.PI / 2.5, 0.25, 0]}>
              <torusGeometry args={[1.45, 0.08, 8, 28]} />
              <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.85} />
            </mesh>
          </group>
        )}

        {/* Player Character facing camera (+Z, rotated Math.PI because base template faces -Z) */}
        <group
          ref={playerRigRef}
          position={[-0.75, 0, 0.25]}
          rotation={[0, Math.PI - 0.28, 0]}>
          <HumanoidCharacter
            state={baseHumanoidPose}
            toolType={
              outfit === 'legend_paparazzi' || outfit === 'rainbow_emperor'
                ? 'sword'
                : 'none'
            }
            characterStyle="player"
            expression={studioExpression}
            hairColor="#1e1b2e"
            skinColor="#fde0c3"
            clothesColor={playerClothes}
            pantsColor={playerPants}
          />
          <PlayerAccessories3D loadout={loadout} />
          <StudioEmotion3D stamp={emotionStamp} />
          {outfit === 'legend_paparazzi' && (
            <group position={[0, 1.25, -0.27]}>
              <mesh>
                <boxGeometry args={[0.28, 0.18, 0.14]} />
                <meshStandardMaterial color="#18181b" metalness={0.8} />
              </mesh>
              <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.1, 10]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#facc15"
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* 3rd Ensemble Star Character (back center) */}
        {thirdStar !== 'none' && (
          <group position={[0, 0, -0.72]} rotation={[0, Math.PI, 0]}>
            {thirdStar === 'k9' ? (
              <AnimalCharacter
                type="dog"
                color="#3b2b20"
                state={pose === 'idle' ? 'idle' : 'walk'}
                size={1.15}
              />
            ) : (
              <HumanoidCharacter
                state={baseHumanoidPose}
                toolType="none"
                characterStyle={
                  thirdStar === 'director'
                    ? 'director'
                    : thirdStar === 'boss_inmate'
                      ? 'boss'
                      : thirdStar === 'informant'
                        ? 'ally'
                        : 'guard'
                }
                expression={studioExpression}
                skinColor="#fde0c3"
                clothesColor={
                  thirdStar === 'director'
                    ? '#f8fafc'
                    : thirdStar === 'boss_inmate'
                      ? '#f97316'
                      : thirdStar === 'informant'
                        ? '#a855f7'
                        : '#1d4ed8'
                }
                pantsColor="#111827"
              />
            )}
          </group>
        )}

        {/* 4th Character Slot: Mascot Cat Mike (front center!) */}
        {includeCatMike && (
          <group position={[-0.36, 0, 0.82]} rotation={[0, Math.PI, 0]}>
            <AnimalCharacter
              type="cat"
              color="#fb923c"
              state={pose === 'idle' ? 'idle' : 'walk'}
              size={0.95}
            />
          </group>
        )}

        {/* 5th Character Slot: Stray Chicken Kokekko */}
        {includeChicken && (
          <group position={[0.42, 0, 0.88]} rotation={[0, Math.PI, 0]}>
            <AnimalCharacter
              type="chicken"
              color="#fef3c7"
              state={pose === 'idle' ? 'idle' : 'run'}
              size={0.95}
            />
          </group>
        )}

        {/* 6th Slot: Royal Horse Prince */}
        {includeHorse && (
          <group position={[-1.62, 0, -0.45]} rotation={[0, Math.PI - 0.55, 0]}>
            <AnimalCharacter
              type="horse"
              color="#f8fafc"
              state={pose === 'idle' ? 'idle' : 'walk'}
              size={0.9}
            />
          </group>
        )}

        {/* 7th Slot: Nap Panda Mofu */}
        {includePanda && (
          <group position={[1.55, 0, 0.45]} rotation={[0, Math.PI + 0.4, 0]}>
            <mesh position={[0, 0.36, 0]} castShadow>
              <sphereGeometry args={[0.36, 12, 10]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            <mesh position={[0, 0.72, -0.06]} castShadow>
              <sphereGeometry args={[0.26, 10, 10]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
            <mesh position={[-0.17, 0.94, -0.06]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
            <mesh position={[0.17, 0.94, -0.06]}>
              <sphereGeometry args={[0.08, 8, 8]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          </group>
        )}

        {/* 3D Studio Stage Prop (#506–#512) */}
        <StudioProp3D prop={studioProp} />

        {/* Co-Star Character */}
        <group
          ref={coRigRef}
          position={[0.78, 0, 0.15]}
          rotation={[0, Math.PI + 0.3, 0]}>
          <StudioEmotion3D stamp={emotionStamp} />
          {coStar === 'k9' ? (
            <AnimalCharacter
              type="dog"
              color="#8b5a2b"
              state={
                baseHumanoidPose === 'action' || baseHumanoidPose === 'run'
                  ? 'run'
                  : baseHumanoidPose === 'idle'
                    ? 'idle'
                    : 'walk'
              }
              size={1.2}
            />
          ) : (
            <group scale={[coColors.scale, coColors.scale, coColors.scale]}>
              <HumanoidCharacter
                state={baseHumanoidPose}
                toolType={coStar === 'director' || coStar === 'guard' ? 'sword' : 'none'}
                characterStyle={coColors.style}
                bodyType={coColors.body}
                headgear={
                  coStar === 'director'
                    ? 'director_cap'
                    : coStar === 'guard'
                      ? 'guard_cap'
                      : coStar === 'boss_inmate'
                        ? 'boss_headband'
                        : 'beret'
                }
                expression={studioExpression}
                hairColor={coColors.hair}
                skinColor={coColors.skin}
                clothesColor={coColors.clothes}
                pantsColor={coColors.pants}
              />
              {(coStar === 'director' || coStar === 'guard') && (
                <group position={[0, 2.02, 0]}>
                  <mesh>
                    <cylinderGeometry args={[0.25, 0.22, 0.14, 12]} />
                    <meshStandardMaterial
                      color={coStar === 'director' ? '#881337' : '#0f172a'}
                    />
                  </mesh>
                  <mesh position={[0, -0.05, -0.22]}>
                    <boxGeometry args={[0.3, 0.04, 0.2]} />
                    <meshStandardMaterial color="#111827" />
                  </mesh>
                  <mesh position={[0, 0.02, -0.24]}>
                    <boxGeometry args={[0.1, 0.1, 0.04]} />
                    <meshStandardMaterial
                      color="#facc15"
                      emissive="#facc15"
                      emissiveIntensity={0.9}
                    />
                  </mesh>
                </group>
              )}
            </group>
          )}
        </group>
      </group>

      <StudioFloatingParticles mode={particleMode} />
    </group>
  );
}

const STUDIO_CAM = {
  fov: 42,
  position: [0, 0.65, 5.2] as [number, number, number],
};

function StudioRenderBridge({
  renderNowRef,
}: {
  renderNowRef: React.MutableRefObject<(() => void) | null>;
}) {
  const {gl, scene, camera} = useThree();
  useEffect(() => {
    renderNowRef.current = () => {
      gl.render(scene, camera);
    };
    return () => {
      renderNowRef.current = null;
    };
  }, [camera, gl, renderNowRef, scene]);
  return null;
}

const STUDIO_LOCATION_SET = new Set<StudioLocation>([
  'cellblock',
  'courtyard',
  'helipad',
  'airship',
  'museum',
  'ice_castle',
  'undersea_dome',
  'circus_tent',
  'ninja_mansion',
  'sky_jungle',
  'clock_tower',
  'gold_pyramid',
  'sweets_factory',
  'grand_library',
  'lunar_base',
]);

export function PhotoStudioModal({
  lang,
  initialOutfit,
  initialPalette,
  unlockedPalettes,
  initialLoadout,
  unlockedAccessories,
  unlockedCount,
  defaultLocation,
  onClose,
}: {
  lang: Lang;
  initialOutfit: PlayerOutfitId;
  initialPalette: CustomPaletteId;
  unlockedPalettes: CustomPaletteId[];
  initialLoadout: AccessoryLoadout;
  unlockedAccessories: AccessoryId[];
  unlockedCount: number;
  defaultLocation?: string;
  onClose: () => void;
}) {
  const [outfit, setOutfit] = useState<PlayerOutfitId>(initialOutfit);
  const [palette, setPalette] = useState<CustomPaletteId>(initialPalette);
  const [loadout, setLoadout] = useState<AccessoryLoadout>(initialLoadout);
  const [coStar, setCoStar] = useState<CoStarId>('director');
  const [thirdStar, setThirdStar] = useState<CoStarId | 'none'>('k9');
  const [includeCatMike, setIncludeCatMike] = useState(true);
  const [includeChicken, setIncludeChicken] = useState(true);
  const [includeHorse, setIncludeHorse] = useState(false);
  const [includePanda, setIncludePanda] = useState(true);
  const [studioProp, setStudioProp] = useState<StudioPropId>('red_carpet');
  const [newsStamp, setNewsStamp] = useState<StudioNewsStamp>('extra');
  const [bubbleText, setBubbleText] = useState(
    lang === 'en' ? 'CAUGHT IN 4K ♡' : 'ここだけの秘密だよ♡',
  );
  const [coBubbleText, setCoBubbleText] = useState(
    lang === 'en' ? 'NO PHOTOS!! 😳' : '撮影禁止よっ!!😳',
  );
  const [coverHeadline, setCoverHeadline] = useState(
    lang === 'en'
      ? 'EXCLUSIVE: MIDNIGHT PRISON SCANDAL!'
      : '【緊急特報】真夜中の監獄ロマンス完全激写!!',
  );
  const [pose, setPose] = useState<StudioPose>('action');
  const [exprOverride, setExprOverride] = useState<'auto' | 'happy' | 'charmed' | 'alert'>('auto');
  const [lightTheme, setLightTheme] = useState<StudioLightTheme>('romance');
  const [locationBg, setLocationBg] = useState<StudioLocation>(() =>
    defaultLocation && STUDIO_LOCATION_SET.has(defaultLocation as StudioLocation)
      ? (defaultLocation as StudioLocation)
      : 'cellblock',
  );
  const [customBgColor, setCustomBgColor] = useState<string>('');
  const [emotionStamp, setEmotionStamp] =
    useState<StudioEmotionStamp>('heart');
  const [frame, setFrame] = useState<StudioFrame>('newspaper');
  const [filterMode, setFilterMode] = useState<StudioFilter>('none');
  const [particleMode, setParticleMode] =
    useState<StudioParticleMode>('hearts');
  const [zoomPreset, setZoomPreset] = useState<StudioZoomPreset>('normal');
  const [camPitch, setCamPitch] = useState<StudioPitch>('eye');
  const [camRoll, setCamRoll] = useState<number>(0);
  const [exportAspect, setExportAspect] = useState<StudioAspect>('16:9');
  const [turnAngle, setTurnAngle] = useState(0);
  const [timerCount, setTimerCount] = useState<number>(0);
  const [presetMsg, setPresetMsg] = useState<string>('');
  const [studioTab, setStudioTab] = useState<'cast' | 'scene' | 'style'>('cast');
  const [flash, setFlash] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const renderNowRef = useRef<(() => void) | null>(null);
  const timerIdsRef = useRef<number[]>([]);
  const presetMsgTimerRef = useRef<number>(0);

  const clearSelfTimers = () => {
    for (const id of timerIdsRef.current) window.clearTimeout(id);
    timerIdsRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearSelfTimers();
      if (presetMsgTimerRef.current) window.clearTimeout(presetMsgTimerRef.current);
    };
  }, []);

  const flashPresetMsg = (msg: string) => {
    setPresetMsg(msg);
    if (presetMsgTimerRef.current) window.clearTimeout(presetMsgTimerRef.current);
    presetMsgTimerRef.current = window.setTimeout(() => setPresetMsg(''), 1800);
  };

  const saveStudioSlot = (slotIdx: number) => {
    try {
      const raw = window.localStorage.getItem(STUDIO_PRESET_KEY);
      const map = raw ? JSON.parse(raw) : {};
      map[slotIdx] = {
        outfit,
        palette,
        loadout,
        coStar,
        thirdStar,
        includeCatMike,
        includeChicken,
        includeHorse,
        includePanda,
        studioProp,
        newsStamp,
        emotionStamp,
        pose,
        lightTheme,
        locationBg,
        customBgColor,
        particleMode,
        frame,
        filterMode,
        zoomPreset,
        camPitch,
        camRoll,
        turnAngle,
        exportAspect,
        bubbleText,
        coBubbleText,
      };
      window.localStorage.setItem(STUDIO_PRESET_KEY, JSON.stringify(map));
      gameAudio.playConfirmSelect();
      flashPresetMsg(lang === 'en' ? `Saved Slot #${slotIdx}!` : `プリセット${slotIdx}保存!`);
    } catch {}
  };

  const loadStudioSlot = (slotIdx: number) => {
    try {
      const raw = window.localStorage.getItem(STUDIO_PRESET_KEY);
      if (!raw) return;
      const map = JSON.parse(raw);
      const p = map?.[slotIdx];
      if (!p) return;
      if (p.outfit) setOutfit(p.outfit);
      if (p.palette && unlockedPalettes.includes(p.palette)) setPalette(p.palette);
      if (p.loadout && typeof p.loadout === 'object') setLoadout(p.loadout);
      if (p.coStar) setCoStar(p.coStar);
      if (p.thirdStar) setThirdStar(p.thirdStar);
      if (typeof p.includeCatMike === 'boolean') setIncludeCatMike(p.includeCatMike);
      if (typeof p.includeChicken === 'boolean') setIncludeChicken(p.includeChicken);
      if (typeof p.includeHorse === 'boolean') setIncludeHorse(p.includeHorse);
      if (typeof p.includePanda === 'boolean') setIncludePanda(p.includePanda);
      if (p.studioProp) setStudioProp(p.studioProp);
      if (p.newsStamp) setNewsStamp(p.newsStamp);
      if (p.emotionStamp) setEmotionStamp(p.emotionStamp);
      if (p.pose) setPose(p.pose);
      if (p.lightTheme) setLightTheme(p.lightTheme);
      if (p.locationBg) setLocationBg(p.locationBg);
      if (typeof p.customBgColor === 'string') setCustomBgColor(p.customBgColor);
      if (p.particleMode) setParticleMode(p.particleMode);
      if (p.frame) setFrame(p.frame);
      if (p.filterMode) setFilterMode(p.filterMode);
      if (p.zoomPreset) setZoomPreset(p.zoomPreset);
      if (p.camPitch) setCamPitch(p.camPitch);
      if (typeof p.camRoll === 'number') setCamRoll(p.camRoll);
      if (typeof p.turnAngle === 'number') setTurnAngle(p.turnAngle);
      if (p.exportAspect) setExportAspect(p.exportAspect);
      if (typeof p.bubbleText === 'string') setBubbleText(p.bubbleText);
      if (typeof p.coBubbleText === 'string') setCoBubbleText(p.coBubbleText);
      gameAudio.playPowerupChime();
      flashPresetMsg(lang === 'en' ? `Loaded Slot #${slotIdx}!` : `プリセット${slotIdx}読込!`);
    } catch {}
  };

  // v9.8 Idea #9: 1-Tap Curated Pro Gravure Scene Gacha ("🎲 おまかせ撮影セット")
  const randomizeGodFrame = () => {
    gameAudio.playGoldenShotFanfare();
    const curatedSets: Array<{
      coStar: CoStarId;
      thirdStar: CoStarId | 'none';
      pose: StudioPose;
      expr: 'auto' | 'happy' | 'charmed' | 'alert';
      prop: StudioPropId;
      loc: StudioLocation;
      light: StudioLightTheme;
      frame: StudioFrame;
      filter: StudioFilter;
      particles: StudioParticleMode;
      stamp: StudioNewsStamp;
      emotion: StudioEmotionStamp;
      zoom: StudioZoomPreset;
      pitch: StudioPitch;
      bLeftJa: string;
      bRightJa: string;
      headJa: string;
      bLeftEn: string;
      bRightEn: string;
      headEn: string;
    }> = [
      {
        coStar: 'director',
        thirdStar: 'k9',
        pose: 'salute',
        expr: 'charmed',
        prop: 'red_carpet',
        loc: 'museum',
        light: 'romance',
        frame: 'newspaper',
        filter: 'none',
        particles: 'hearts',
        stamp: 'romance',
        emotion: 'heart',
        zoom: 'close',
        pitch: 'low',
        bLeftJa: '所長と秘密のレッドカーペット♡',
        bRightJa: 'ちょっ…フラッシュ眩しいわっ😳',
        headJa: '【独占熱愛】美人所長と怪盗の禁断2ショット!!',
        bLeftEn: 'Secret Red Carpet Date ♡',
        bRightEn: 'Hey—turn off that flash!! 😳',
        headEn: 'EXCLUSIVE: DIRECTOR CAUGHT ON RED CARPET!!',
      },
      {
        coStar: 'boss_inmate',
        thirdStar: 'guard',
        pose: 'dance',
        expr: 'happy',
        prop: 'cake',
        loc: 'sweets_factory',
        light: 'gold',
        frame: 'cheki',
        filter: 'neon_pop',
        particles: 'stars',
        stamp: 'god',
        emotion: 'sparkles',
        zoom: 'normal',
        pitch: 'eye',
        bLeftJa: '今夜の特大プリンは俺らのモン🍮',
        bRightJa: 'ガハハ!! 最高の記念チェキだな🔥',
        headJa: '【伝説の神回】番長と深夜のスイーツ大宴会!!',
        bLeftEn: 'Midnight Sweets Party!! 🍮',
        bRightEn: 'HAHA!! Best Cheki Ever!! 🔥',
        headEn: 'GOD TIER: MIDNIGHT SWEETS BANQUET!!',
      },
      {
        coStar: 'guard',
        thirdStar: 'informant',
        pose: 'jump',
        expr: 'alert',
        prop: 'spotlight_arch',
        loc: 'ninja_mansion',
        light: 'noir',
        frame: 'wanted',
        filter: 'sepia',
        particles: 'sakura',
        stamp: 'secret',
        emotion: 'shock',
        zoom: 'normal',
        pitch: 'low',
        bLeftJa: '桜吹雪の華麗なる大脱出🥷🌸',
        bRightJa: '待てコラァ!! 撮ってないで止まれ💦',
        headJa: '【極秘特写】忍者屋敷で看守を翻弄する影!!',
        bLeftEn: 'Sakura Ninja Escape!! 🥷🌸',
        bRightEn: 'STOP POSING AND FREEZE!! 💦',
        headEn: 'TOP SECRET: NINJA MANSION ESCAPE!!',
      },
      {
        coStar: 'informant',
        thirdStar: 'director',
        pose: 'action',
        expr: 'happy',
        prop: 'piano',
        loc: 'lunar_base',
        light: 'gold',
        frame: 'newspaper',
        filter: 'pastel',
        particles: 'stars',
        stamp: 'extra',
        emotion: 'sparkles',
        zoom: 'wide',
        pitch: 'high',
        bLeftJa: '月面基地から世紀の大スクープ🌕📸',
        bRightJa: '宇宙一の特ダネいただきました🕶️✨',
        headJa: '【宇宙号外!!】月面プリズン一面完全独占!!',
        bLeftEn: 'Lunar Base Front-Page Scoop 🌕📸',
        bRightEn: 'Greatest scoop in the galaxy 🕶️✨',
        headEn: 'COSMIC EXTRA: LUNAR PRISON FRONT PAGE!!',
      },
    ];
    const pick = curatedSets[Math.floor(Math.random() * curatedSets.length)];
    setCoStar(pick.coStar);
    setThirdStar(pick.thirdStar);
    setPose(pick.pose);
    setExprOverride(pick.expr);
    setStudioProp(pick.prop);
    setLocationBg(pick.loc);
    setLightTheme(pick.light);
    setFrame(pick.frame);
    setFilterMode(pick.filter);
    setParticleMode(pick.particles);
    setNewsStamp(pick.stamp);
    setEmotionStamp(pick.emotion);
    setZoomPreset(pick.zoom);
    setCamPitch(pick.pitch);
    setCustomBgColor('');
    setBubbleText(lang === 'en' ? pick.bLeftEn : pick.bLeftJa);
    setCoBubbleText(lang === 'en' ? pick.bRightEn : pick.bRightJa);
    setCoverHeadline(lang === 'en' ? pick.headEn : pick.headJa);
    setTurnAngle((Math.floor(Math.random() * 3) - 1) * (Math.PI / 10));
    flashPresetMsg(
      lang === 'en' ? '✨ Pro Gravure Set Applied!' : '✨ おまかせグラビア演出セット完了!',
    );
  };

  const triggerSelfTimerSnap = () => {
    if (timerCount > 0) {
      clearSelfTimers();
      setTimerCount(0);
      gameAudio.playCrispClick();
      return;
    }
    clearSelfTimers();
    gameAudio.playCrispClick();
    setTimerCount(3);
    timerIdsRef.current.push(
      window.setTimeout(() => {
        gameAudio.playCrispClick();
        setTimerCount(2);
      }, 800),
      window.setTimeout(() => {
        gameAudio.playCrispClick();
        setTimerCount(1);
      }, 1600),
      window.setTimeout(() => {
        setTimerCount(0);
        snapStudioPng();
      }, 2400),
    );
  };

  const snapStudioPng = () => {
    gameAudio.playCameraShutter();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 260);
    try {
      // Synchronous on-demand render right before reading pixels (allows preserveDrawingBuffer: false!)
      renderNowRef.current?.();
      const src = wrapRef.current?.querySelector('canvas');
      if (!src) return;
      const out = document.createElement('canvas');
      const W = exportAspect === '1:1' ? 800 : exportAspect === '9:16' ? 720 : 960;
      const H = exportAspect === '1:1' ? 800 : exportAspect === '9:16' ? 1280 : 640;
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      // True center-crop drawImage preserving aspect ratio across 16:9 / 1:1 / 9:16!
      const drawFilteredShot = (x: number, y: number, w: number, h: number) => {
        const sw = src.width || 1;
        const sh = src.height || 1;
        const srcAspect = sw / sh;
        const dstAspect = w / Math.max(1, h);
        let sx = 0;
        let sy = 0;
        let cw = sw;
        let ch = sh;
        if (srcAspect > dstAspect) {
          cw = sh * dstAspect;
          sx = (sw - cw) * 0.5;
        } else if (srcAspect < dstAspect) {
          ch = sw / dstAspect;
          sy = (sh - ch) * 0.5;
        }
        ctx.save();
        ctx.filter = FILTER_CSS[filterMode];
        ctx.drawImage(src, sx, sy, cw, ch, x, y, w, h);
        ctx.restore();
      };

      if (frame === 'cheki') {
        ctx.fillStyle = '#fff1f2';
        ctx.fillRect(0, 0, W, H);
        drawFilteredShot(42, 40, W - 84, H - 140);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 6;
        ctx.strokeRect(42, 40, W - 84, H - 140);
        ctx.fillStyle = '#be123c';
        ctx.font = '900 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          lang === 'en' ? 'PRISON ROMANCE ♡ CHEKI' : 'プリズンロマンス ♡ 記念チェキ',
          W / 2,
          H - 42,
        );
      } else if (frame === 'wanted') {
        ctx.fillStyle = '#f5e6c8';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 14;
        ctx.strokeRect(18, 18, W - 36, H - 36);
        ctx.fillStyle = '#7c2d12';
        ctx.font = '900 54px serif';
        ctx.textAlign = 'center';
        ctx.fillText('WANTED • DEAD OR IN LOVE', W / 2, 82);
        drawFilteredShot(64, 102, W - 128, H - 205);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 5;
        ctx.strokeRect(64, 102, W - 128, H - 205);
        ctx.font = '900 30px serif';
        ctx.fillText(
          lang === 'en' ? 'REWARD: FRONT-PAGE FAME' : '懸賞：明日の朝刊 一面トップ独占',
          W / 2,
          H - 46,
        );
      } else if (frame === 'newspaper') {
        ctx.fillStyle = '#f6eedc';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 10;
        ctx.strokeRect(16, 16, W - 32, H - 32);
        ctx.fillStyle = '#1c1917';
        ctx.font = '900 36px serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          lang === 'en' ? 'THE PRISON TIMES • SPECIAL PHOTO' : 'プリズン日報・独占3Dグラビア',
          W / 2,
          68,
        );
        drawFilteredShot(44, 88, W - 88, H - 155);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 4;
        ctx.strokeRect(44, 88, W - 88, H - 155);
        ctx.fillStyle = '#be123c';
        ctx.font = '900 22px sans-serif';
        ctx.fillText(
          (coverHeadline.trim() || 'EXCLUSIVE 3D STUDIO SHOT ♡').slice(0, 38),
          W / 2,
          H - 28,
        );
      } else {
        drawFilteredShot(0, 0, W, H);
      }

      if (bubbleText.trim().length > 0) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(40, 108, Math.min(390, W * 0.44), 52, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1c1917';
        ctx.font = '900 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          bubbleText.trim().slice(0, 22),
          40 + Math.min(390, W * 0.44) / 2,
          141,
        );
        ctx.restore();
      }
      if (coBubbleText.trim().length > 0) {
        ctx.save();
        const bw = Math.min(390, W * 0.44);
        const bx = W - 40 - bw;
        ctx.fillStyle = '#fef9c3';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(bx, 170, bw, 52, 26);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1c1917';
        ctx.font = '900 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(coBubbleText.trim().slice(0, 22), bx + bw / 2, 203);
        ctx.restore();
      }

      if (newsStamp !== 'none') {
        const st = NEWS_STAMP_MAP[newsStamp];
        ctx.save();
        ctx.translate(W - 150, 128);
        ctx.rotate(0.14);
        ctx.fillStyle = st.bg;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-98, -24, 196, 48, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lang === 'en' ? st.en : st.ja, 0, 8);
        ctx.restore();
      }

      const url = out.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `prison-romance-3d-studio-${coStar}-${frame}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {}
  };

  const thirdStarLabel =
    thirdStar === 'none'
      ? lang === 'en'
        ? 'None'
        : 'なし'
      : thirdStar === 'director'
        ? lang === 'en'
          ? 'Director'
          : '所長'
        : thirdStar === 'guard'
          ? lang === 'en'
            ? 'Guard'
            : '看守'
          : thirdStar === 'boss_inmate'
            ? lang === 'en'
              ? 'Boss'
              : '番長'
            : thirdStar === 'informant'
              ? lang === 'en'
                ? 'Ally'
                : '情報屋'
              : lang === 'en'
                ? 'K9'
                : '番犬';

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={55}
      maxWidthClass="max-w-5xl"
      onBackdropClick={onClose}>
      <div className="w-full h-[min(90dvh,760px)] max-h-[calc(100dvh-16px)] flex flex-col items-stretch bg-[#0f1224] border-2 border-pink-400/90 rounded-2xl p-3.5 sm:p-4 [@media(max-height:450px)]:p-2 gap-2.5 shadow-2xl overflow-hidden">
        {/* Clean Top Studio Masthead */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-pink-400/25 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-base sm:text-xl font-black text-pink-300 truncate">
              {lang === 'en' ? '🎬 3D PHOTO STUDIO' : '🎬 3D記念フォトスタジオ'}
            </h2>
            {presetMsg && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-200 text-[10px] font-black">
                ✓ {presetMsg}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={randomizeGodFrame}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-500 to-amber-400 hover:brightness-110 border border-amber-200 text-stone-950 text-xs font-black shadow">
              🎲 {lang === 'en' ? 'Surprise Set' : 'おまかせ撮影セット'}
            </button>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow">
              ✕ {lang === 'en' ? 'Close' : '閉じる'}
            </button>
          </div>
        </div>

        {/* v8.5 Wide 2-Column Designer Studio Layout (Left 7 = Live 3D Stage & Shutter, Right 5 = Clean Tabbed Inspector!) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden">
          {/* LEFT 7 COLS: Large Hero 3D Viewport + Clean Camera Controls & Shutter Bar */}
          <div className="md:col-span-7 flex flex-col gap-2 min-h-0">
            <div
              ref={wrapRef}
              className="relative w-full h-52 sm:h-64 md:flex-1 md:min-h-[320px] rounded-2xl overflow-hidden border-2 border-amber-400/75 bg-slate-950 shadow-2xl">
              <div
                className="w-full h-full"
                style={{filter: FILTER_CSS[filterMode]}}>
                <Canvas
                  shadows={false}
                  dpr={[1, 1.3]}
                  camera={STUDIO_CAM}
                  gl={{preserveDrawingBuffer: false, antialias: true}}>
                  <Suspense fallback={null}>
                    <StudioRenderBridge renderNowRef={renderNowRef} />
                    <StudioStageScene
                      outfit={outfit}
                      palette={palette}
                      loadout={loadout}
                      coStar={coStar}
                      thirdStar={thirdStar}
                      includeCatMike={includeCatMike}
                      includeChicken={includeChicken}
                      includeHorse={includeHorse}
                      includePanda={includePanda}
                      studioProp={studioProp}
                      pose={pose}
                      exprOverride={exprOverride}
                      lightTheme={lightTheme}
                      locationBg={locationBg}
                      customBgColor={customBgColor}
                      emotionStamp={emotionStamp}
                      particleMode={particleMode}
                      zoomPreset={zoomPreset}
                      camPitch={camPitch}
                      camRoll={camRoll}
                      turnAngle={turnAngle}
                    />
                  </Suspense>
                </Canvas>
              </div>

              {/* Live Photo Frame Overlay Preview */}
              {frame === 'newspaper' && (
                <div className="absolute inset-0 pointer-events-none border-4 border-[#f6eedc] flex flex-col justify-between">
                  <div className="bg-[#f6eedc]/95 text-stone-950 text-[10px] font-black text-center py-0.5 tracking-widest border-b border-stone-900">
                    {lang === 'en'
                      ? 'THE PRISON TIMES • SPECIAL EDITION'
                      : 'プリズン日報 • 独占3Dグラビア'}
                  </div>
                  <div className="bg-rose-700/90 text-white text-[10px] font-black text-center py-0.5 px-2 truncate">
                    {coverHeadline.trim() || 'EXCLUSIVE STUDIO SHOT ♡'}
                  </div>
                </div>
              )}
              {frame === 'cheki' && (
                <div className="absolute inset-0 pointer-events-none border-[6px] border-pink-100 flex flex-col justify-end">
                  <div className="bg-pink-100 text-rose-700 text-[11px] font-black text-center py-1 tracking-wider">
                    {lang === 'en'
                      ? '♡ PRISON ROMANCE CHEKI ♡'
                      : '♡ プリズンロマンス 記念チェキ ♡'}
                  </div>
                </div>
              )}
              {frame === 'wanted' && (
                <div className="absolute inset-0 pointer-events-none border-[6px] border-amber-200/90 flex flex-col justify-between">
                  <div className="bg-[#f5e6c8]/95 text-amber-950 text-xs font-black text-center py-0.5 tracking-widest border-b-2 border-amber-900">
                    WANTED • DEAD OR IN LOVE
                  </div>
                  <div className="bg-[#f5e6c8]/95 text-amber-950 text-[10px] font-black text-center py-0.5 border-t-2 border-amber-900">
                    {lang === 'en'
                      ? 'REWARD: FRONT PAGE FAME'
                      : '懸賞：明日の朝刊 一面トップ'}
                  </div>
                </div>
              )}

              {/* Speech Bubbles & Editorial Stamp */}
              <div className="absolute top-7 inset-x-3 flex items-start justify-between gap-2 pointer-events-none">
                {bubbleText.trim() ? (
                  <div className="px-2.5 py-0.5 rounded-full bg-white text-stone-950 border-2 border-pink-400 text-[10px] font-black shadow-lg truncate max-w-[46%]">
                    💬 {bubbleText}
                  </div>
                ) : (
                  <span />
                )}
                {coBubbleText.trim() && (
                  <div className="px-2.5 py-0.5 rounded-full bg-amber-100 text-stone-950 border-2 border-amber-400 text-[10px] font-black shadow-lg truncate max-w-[46%] mt-4">
                    💭 {coBubbleText}
                  </div>
                )}
              </div>
              {newsStamp !== 'none' && (
                <div
                  className="absolute bottom-8 right-3 px-2.5 py-0.5 rounded-md border-2 border-yellow-200 text-white text-[11px] font-black shadow-lg -rotate-6 pointer-events-none"
                  style={{backgroundColor: NEWS_STAMP_MAP[newsStamp].bg}}>
                  {lang === 'en'
                    ? NEWS_STAMP_MAP[newsStamp].en
                    : NEWS_STAMP_MAP[newsStamp].ja}
                </div>
              )}
              {timerCount > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
                  <span className="text-7xl font-black text-amber-300 drop-shadow-lg animate-ping">
                    {timerCount}
                  </span>
                </div>
              )}
              {flash && (
                <div className="absolute inset-0 bg-white/85 pointer-events-none" />
              )}

              {/* Floating Quick Turntable & Zoom Controls inside Stage Bottom-Left */}
              <div className="absolute bottom-2 left-2 flex items-center gap-1 z-10">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setTurnAngle((a) => a - Math.PI / 6);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-600 text-amber-200 text-[10px] font-black">
                  ↺
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setTurnAngle((a) => a + Math.PI / 6);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-600 text-amber-200 text-[10px] font-black">
                  ↻
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setZoomPreset((z) =>
                      z === 'normal' ? 'close' : z === 'close' ? 'wide' : 'normal',
                    );
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-600 text-sky-200 text-[10px] font-black">
                  🔍 {zoomPreset === 'close' ? '寄り' : zoomPreset === 'wide' ? '引き' : '標準'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setCamPitch((p) =>
                      p === 'eye' ? 'low' : p === 'low' ? 'high' : 'eye',
                    );
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-600 text-cyan-200 text-[10px] font-black">
                  📐 {camPitch === 'low' ? '煽り' : camPitch === 'high' ? '俯瞰' : '正面'}
                </button>
              </div>
            </div>

            {/* Pinned Studio Shutter, 1-Click Cover Mode & Aspect Bar */}
            <div className="shrink-0 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={snapStudioPng}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 hover:brightness-110 active:scale-[0.98] text-stone-950 font-black text-sm shadow-lg">
                📸 {lang === 'en' ? 'SNAP & SAVE PNG' : 'シャッター撮影・PNG保存'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  setFrame((f) => (f === 'newspaper' ? 'none' : 'newspaper'));
                  if (frame !== 'newspaper') setNewsStamp('extra');
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border font-black text-xs shadow-lg ${
                  frame === 'newspaper'
                    ? 'bg-[#f6eedc] text-stone-950 border-amber-400'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-slate-600'
                }`}>
                📰 {lang === 'en' ? 'Cover' : '朝刊表紙'}
              </button>
              <button
                type="button"
                onClick={triggerSelfTimerSnap}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl font-black text-xs shadow-lg ${
                  timerCount > 0
                    ? 'bg-rose-600 text-white'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-stone-950'
                }`}>
                ⏱️{' '}
                {timerCount > 0
                  ? `${timerCount}s`
                  : lang === 'en'
                    ? '3s Timer'
                    : '3秒タイマー'}
              </button>
              <div className="flex rounded-xl overflow-hidden border border-slate-600">
                {(['16:9', '1:1', '9:16'] as const).map((asp) => (
                  <button
                    key={asp}
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setExportAspect(asp);
                    }}
                    className={`min-h-[44px] px-2.5 text-[10px] font-mono font-black ${
                      exportAspect === asp
                        ? 'bg-emerald-400 text-stone-950'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                    }`}>
                    {asp}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT 5 COLS: Cleanly Grouped 3-Tab Studio Inspector */}
          <div className="md:col-span-5 flex flex-col gap-2 min-h-0 overflow-hidden bg-slate-950/75 border border-slate-700/80 rounded-2xl p-2.5">
            <div className="shrink-0 grid grid-cols-3 gap-1 text-[11px] font-black">
              {(
                [
                  ['cast', lang === 'en' ? '🎭 Cast & Pose' : '🎭 キャスト＆ポーズ'],
                  ['scene', lang === 'en' ? '🎨 Stage & FX' : '🎨 背景・演出・枠'],
                  ['style', lang === 'en' ? '👗 Style & Slots' : '👗 衣装・保存枠'],
                ] as const
              ).map(([tk, tl]) => (
                <button
                  key={tk}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setStudioTab(tk);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-xl border truncate transition-all ${
                    studioTab === tk
                      ? 'bg-pink-400 text-stone-950 border-white shadow'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                  {tl}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 space-y-3 text-[11px]">
              {studioTab === 'cast' && (
                <>
                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-pink-300">
                      {lang === 'en' ? 'Co-Star' : '共演キャスト'}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['director', lang === 'en' ? '👑Boss' : '👑所長'],
                          ['guard', lang === 'en' ? '👮Guard' : '👮看守'],
                          ['boss_inmate', lang === 'en' ? '🔥Rival' : '🔥番長'],
                          ['informant', lang === 'en' ? '🕶️Ally' : '🕶️情報屋'],
                          ['k9', lang === 'en' ? '🐕K9' : '🐕番犬'],
                        ] as const
                      ).map(([id, lbl]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setCoStar(id);
                          }}
                          className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                            coStar === id
                              ? 'bg-pink-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-amber-300">
                      {lang === 'en' ? 'Pose & Ensemble Animals' : 'ポーズ＆動物ゲスト'}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['idle', lang === 'en' ? 'Stand' : '立ち'],
                          ['walk', lang === 'en' ? 'Walk' : '歩き'],
                          ['action', lang === 'en' ? 'Pose!' : 'キメ!'],
                          ['dance', lang === 'en' ? 'Dance' : 'ダンス'],
                          ['jump', lang === 'en' ? 'Jump' : '跳躍'],
                          ['salute', lang === 'en' ? 'Salute' : '敬礼'],
                          ['run', lang === 'en' ? 'Dash' : '全力'],
                        ] as const
                      ).map(([p, lbl]) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setPose(p);
                          }}
                          className={`min-h-[30px] rounded-lg border text-[10px] font-black ${
                            pose === p
                              ? 'bg-amber-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          const order: Array<CoStarId | 'none'> = [
                            'none',
                            'k9',
                            'guard',
                            'boss_inmate',
                            'director',
                            'informant',
                          ];
                          setThirdStar(
                            order[(order.indexOf(thirdStar) + 1) % order.length],
                          );
                        }}
                        className="min-h-[30px] rounded-lg bg-slate-800 border border-amber-400/60 text-amber-200 text-[10px] font-black truncate px-1">
                        +3:{thirdStarLabel}
                      </button>
                    </div>
                    {/* v9.6 Idea #5: Direct Facial Expression Selector (Auto / Smile / Wink-Blush / Shock!) */}
                    <div className="grid grid-cols-4 gap-1 pt-0.5">
                      {(
                        [
                          ['auto', lang === 'en' ? '😐 Auto' : '😐 自動表情'],
                          ['happy', lang === 'en' ? '😎 Smile' : '😎 キメ顔'],
                          ['charmed', lang === 'en' ? '😉 Blush' : '😉 照れ♡'],
                          ['alert', lang === 'en' ? '😱 Shock' : '😱 驚愕顔'],
                        ] as const
                      ).map(([exId, exLbl]) => (
                        <button
                          key={exId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setExprOverride(exId);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[9px] font-black truncate ${
                            exprOverride === exId
                              ? 'bg-pink-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}>
                          {exLbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-4 gap-1 pt-0.5">
                      {(
                        [
                          ['🐱 ミケ', includeCatMike, () => setIncludeCatMike((v) => !v)],
                          ['🐔 鶏', includeChicken, () => setIncludeChicken((v) => !v)],
                          ['🐴 白馬', includeHorse, () => setIncludeHorse((v) => !v)],
                          ['🐼 パンダ', includePanda, () => setIncludePanda((v) => !v)],
                        ] as const
                      ).map(([lbl, on, toggle], idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            toggle();
                          }}
                          className={`min-h-[30px] rounded-lg border text-[10px] font-black ${
                            on
                              ? 'bg-emerald-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-sky-300">
                      {lang === 'en' ? '3D Props & Speech Bubbles' : 'ステージ小物＆吹き出し'}
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {(
                        [
                          ['none', '無'],
                          ['piano', '🎹'],
                          ['cake', '🎂'],
                          ['sofa', '🛋️'],
                          ['red_carpet', '🟥'],
                          ['spotlight_arch', '💘'],
                        ] as const
                      ).map(([pid, plbl]) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setStudioProp(pid);
                          }}
                          className={`min-h-[32px] rounded-lg border text-xs font-black ${
                            studioProp === pid
                              ? 'bg-amber-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {plbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <input
                        id="studio-player-bubble"
                        name="studioPlayerBubble"
                        type="text"
                        value={bubbleText}
                        maxLength={22}
                        onChange={(e) => setBubbleText(e.target.value)}
                        placeholder={lang === 'en' ? 'Left bubble...' : '左(自分)セリフ...'}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-pink-400/60 text-white text-[10px] font-bold select-text"
                      />
                      <input
                        id="studio-costar-bubble"
                        name="studioCostarBubble"
                        type="text"
                        value={coBubbleText}
                        maxLength={22}
                        onChange={(e) => setCoBubbleText(e.target.value)}
                        placeholder={lang === 'en' ? 'Right bubble...' : '右(相手)セリフ...'}
                        className="px-2 py-1.5 rounded-lg bg-slate-900 border border-amber-400/60 text-amber-100 text-[10px] font-bold select-text"
                      />
                    </div>
                  </div>
                </>
              )}

              {studioTab === 'scene' && (
                <>
                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-cyan-300">
                      {lang === 'en' ? 'Location Stage (15 Sets)' : 'ロケーション背景（全15セット）'}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['cellblock', '⛓️独房'],
                          ['courtyard', '🌕中庭'],
                          ['helipad', '🚁屋上'],
                          ['airship', '🎈飛行'],
                          ['museum', '💎美術'],
                          ['ice_castle', '❄️氷城'],
                          ['undersea_dome', '🐠海底'],
                          ['circus_tent', '🎪ｻｰｶｽ'],
                          ['ninja_mansion', '🏯忍者'],
                          ['sky_jungle', '🌿植物'],
                          ['clock_tower', '⚙️時計'],
                          ['gold_pyramid', '🏺遺跡'],
                          ['sweets_factory', '🍰菓子'],
                          ['grand_library', '📚図書'],
                          ['lunar_base', '🌕月面'],
                        ] as const
                      ).map(([locId, locLbl]) => (
                        <button
                          key={locId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setLocationBg(locId);
                          }}
                          className={`min-h-[30px] px-0.5 rounded-lg border text-[9px] font-black truncate ${
                            locationBg === locId
                              ? 'bg-cyan-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {locLbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-amber-300">
                      {lang === 'en' ? 'Lighting, Filter & Frame' : '照明・フィルター・フレーム枠'}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['newspaper', '🗞️朝刊枠'],
                          ['cheki', '💗チェキ'],
                          ['wanted', '🤠手配書'],
                          ['none', '枠なし'],
                        ] as const
                      ).map(([fId, fLbl]) => (
                        <button
                          key={fId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setFrame(fId);
                          }}
                          className={`min-h-[30px] rounded-lg border text-[10px] font-black ${
                            frame === fId
                              ? 'bg-emerald-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {fLbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['none', '標準'],
                          ['sepia', 'セピア'],
                          ['noir_bw', '白黒'],
                          ['neon_pop', 'ネオン'],
                          ['pastel', '淡色'],
                        ] as const
                      ).map(([flId, flLbl]) => (
                        <button
                          key={flId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setFilterMode(flId);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                            filterMode === flId
                              ? 'bg-fuchsia-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {flLbl}
                        </button>
                      ))}
                    </div>
                    <input
                      id="studio-cover-headline"
                      name="studioCoverHeadline"
                      type="text"
                      value={coverHeadline}
                      maxLength={36}
                      onChange={(e) => setCoverHeadline(e.target.value)}
                      placeholder={lang === 'en' ? 'Front-page headline...' : '朝刊表紙の大見出し...'}
                      className="w-full px-2 py-1 rounded-lg bg-slate-900 border border-amber-400/60 text-amber-100 text-[10px] font-bold select-text"
                    />
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['romance', '🌸桜スタジオ'],
                          ['noir', '🌙深夜ノワール'],
                          ['gold', '💡特ダネSPOT'],
                        ] as const
                      ).map(([lt, lbl]) => (
                        <button
                          key={lt}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setLightTheme(lt);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                            lightTheme === lt
                              ? 'bg-sky-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setCamRoll((r) => (r === 0 ? 0.2 : r > 0 ? -0.2 : 0));
                        }}
                        className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                          camRoll !== 0
                            ? 'bg-fuchsia-400 text-stone-950 border-white'
                            : 'bg-slate-900 text-slate-200 border-slate-700'
                        }`}>
                        🎞️傾き
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-pink-300">
                      {lang === 'en' ? '3D Particles, Emotion & Stamp' : '3D粒子・感情・見出しスタンプ'}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['hearts', '♡ﾊｰﾄ'],
                          ['snow', '❄️雪'],
                          ['sakura', '🌸桜'],
                          ['stars', '✨星'],
                          ['none', 'OFF'],
                        ] as const
                      ).map(([pm, pmLbl]) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setParticleMode(pm);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                            particleMode === pm
                              ? 'bg-pink-500 text-white border-pink-100'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}>
                          {pmLbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {(
                        [
                          ['none', '印なし'],
                          ['extra', '号外!!'],
                          ['secret', '極秘'],
                          ['romance', '熱愛♡'],
                          ['god', '神回'],
                        ] as const
                      ).map(([stId, stLbl]) => (
                        <button
                          key={stId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setNewsStamp(stId);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                            newsStamp === stId
                              ? 'bg-rose-500 text-white border-yellow-200'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}>
                          {stLbl}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          ['none', '感情OFF'],
                          ['heart', '♡ハート'],
                          ['shock', '❗衝撃'],
                          ['sparkles', '✨輝き'],
                        ] as const
                      ).map(([emId, emLbl]) => (
                        <button
                          key={emId}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setEmotionStamp(emId);
                          }}
                          className={`min-h-[28px] rounded-lg border text-[10px] font-black ${
                            emotionStamp === emId
                              ? 'bg-rose-400 text-stone-950 border-white'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}>
                          {emLbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {studioTab === 'style' && (
                <>
                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-amber-300">
                      {lang === 'en' ? 'Outfits' : '衣装'}
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {PLAYER_OUTFITS.map((o) => {
                        const ok = unlockedCount >= o.unlockCount;
                        return (
                          <button
                            key={o.id}
                            type="button"
                            disabled={!ok}
                            onClick={() => {
                              gameAudio.playCrispClick();
                              setOutfit(o.id);
                            }}
                            className={`min-h-[32px] px-2 py-1 rounded-lg border text-[10px] font-black truncate text-left ${
                              outfit === o.id
                                ? 'bg-amber-500/35 border-amber-300 text-amber-200'
                                : ok
                                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                            }`}>
                            {ok ? (lang === 'en' ? o.nameEn : o.nameJa) : `🔒${o.unlockCount}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-pink-300">
                      {lang === 'en' ? '3D Accessories & Colors' : '3Dアクセ＆カラー'}
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {ACCESSORIES.map((acc) => {
                        const ok = unlockedAccessories.includes(acc.id);
                        const equipped =
                          acc.id === 'none'
                            ? loadout.head === 'none' &&
                              loadout.face === 'none' &&
                              loadout.back === 'none' &&
                              loadout.buddy === 'none'
                            : loadout[acc.slot] === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            disabled={!ok}
                            title={lang === 'en' ? acc.nameEn : acc.nameJa}
                            onClick={() => {
                              gameAudio.playCrispClick();
                              if (acc.id === 'none') {
                                setLoadout({...DEFAULT_LOADOUT});
                              } else {
                                const sl = getAccessorySlot(acc.id);
                                setLoadout((prev) => ({
                                  ...prev,
                                  [sl]: prev[sl] === acc.id ? 'none' : acc.id,
                                }));
                              }
                            }}
                            className={`min-h-[30px] rounded-lg border text-xs font-black ${
                              equipped
                                ? 'bg-pink-500/45 border-pink-200 text-white'
                                : ok
                                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                                  : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                            }`}>
                            {ok ? acc.icon : '🔒'}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-5 gap-1 pt-1">
                      {CUSTOM_PALETTES.map((p) => {
                        const ok = unlockedPalettes.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={!ok}
                            onClick={() => {
                              gameAudio.playCrispClick();
                              setPalette(p.id);
                            }}
                            title={lang === 'en' ? p.nameEn : p.nameJa}
                            className={`h-7 rounded-lg border flex items-center justify-center ${
                              palette === p.id
                                ? 'border-white ring-2 ring-amber-300'
                                : ok
                                  ? 'border-slate-500'
                                  : 'border-slate-800 opacity-35 cursor-not-allowed'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${p.clothesColor} 50%, ${p.pantsColor} 50%)`,
                            }}>
                            {!ok && <span className="text-[9px]">🔒</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-sky-300">
                      {lang === 'en' ? 'Backdrop Swatch & Preset Slots' : '背景色＆プリセット保存枠'}
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {STUDIO_BG_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setCustomBgColor(sw.color);
                          }}
                          className={`h-6 rounded border text-[9px] font-black ${
                            customBgColor === sw.color
                              ? 'border-white ring-1 ring-amber-300 text-white'
                              : 'border-slate-600 text-slate-300'
                          }`}
                          style={{backgroundColor: sw.color || '#1e293b'}}>
                          {sw.color ? '' : 'Auto'}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {[1, 2, 3].map((sl) => (
                        <div key={sl} className="flex">
                          <button
                            type="button"
                            onClick={() => saveStudioSlot(sl)}
                            className="flex-1 min-h-[32px] rounded-l-lg bg-amber-700 hover:bg-amber-600 text-white border border-amber-400 text-[10px] font-black">
                            💾 保存{sl}
                          </button>
                          <button
                            type="button"
                            onClick={() => loadStudioSlot(sl)}
                            className="px-2 min-h-[32px] rounded-r-lg bg-slate-800 hover:bg-slate-700 text-amber-200 border border-l-0 border-amber-400 text-[10px] font-black">
                            📂
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
