import {Html} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Bloom, EffectComposer} from '@react-three/postprocessing';
import {
  CapsuleCollider,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import type {MutableRefObject} from 'react';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {AnimalCharacter} from './components/AnimalCharacter';
import {HumanoidCharacter} from './components/HumanoidCharacter';
import {STAGES, TOTAL_LEVELS, getConfig} from './constants';
import {getText} from './i18n';
import {InputSnapshot, useInput} from './input';
import {PrisonEnvironment} from './PrisonEnvironment';
import {getOutfitMeta} from './scoopAlbum';
import {approach, shapeStick, type TouchState} from './TouchControls';
import type {
  CameraPreset,
  CareerStats,
  DifficultyMode,
  DirectiveCardId,
  DogMood,
  DogSpec,
  FloatingPopupItem,
  GadgetMode,
  Lang,
  LetterType,
  NpcMood,
  NpcSpec,
  PlayMode,
  PlayerOutfitId,
  PrisonStats,
  RadarBlip,
  RelationLink,
  ScoopCardId,
  ScoopTone,
  SecurityCameraSpec,
  StageDefinition,
  UpgradeLevels,
  WallBox,
} from './types';
import {GameState, gameAudio} from './utils/helper';
import {isBodyAlive, toVec3} from './utils';

// Pre-allocated GC-safe temporaries
const camDesired = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const sunFocus = new THREE.Vector3();
const sunForward = new THREE.Vector3();
const particleDummy = new THREE.Object3D();
const particleColor = new THREE.Color();

const PLAYER_TURN_RATE = 10;
const PLAYER_EYE_HEIGHT = 1.2;
const CAMERA_LERP_RATE = 6;
const SUN_FOCUS_DISTANCE = 10;
const SUN_OFFSET: readonly [number, number, number] = [10, 22, 14];
const SUN_SHADOW_EXTENT = 24;

interface RuntimeNpc {
  spec: NpcSpec;
  x: number;
  z: number;
  rotY: number;
  waypointIdx: number;
  waitTimer: number;
  mood: NpcMood;
  detectGauge: number;
  moodTimer: number;
  alertCooldown: number;
  hitCooldown: number;
  saluteCooldown: number;
  poachTimer: number;
  specialCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  coupleAwarded: boolean;
  lootTaken: boolean;
  liveSnapped: boolean;
  rumorSpreadDone: boolean;
  partnerId: string | null;
  triangleAnchorX: number;
  triangleAnchorZ: number;
  lureTargetX: number;
  lureTargetZ: number;
  fxTimer: number;
  scufflePhase: number;
  groupRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
  highlightRef: THREE.Mesh | null;
}

interface RuntimeDog {
  spec: DogSpec;
  x: number;
  z: number;
  rotY: number;
  waypointIdx: number;
  waitTimer: number;
  mood: DogMood;
  detectGauge: number;
  moodTimer: number;
  hitCooldown: number;
  fxTimer: number;
  liveSnapped: boolean;
  groupRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
}

interface RuntimeCamera {
  spec: SecurityCameraSpec;
  angle: number;
  detectGauge: number;
  alertCooldown: number;
  pivotRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface RuntimePickup {
  id: string;
  kind: 'snack' | 'letter' | 'rose' | 'banana';
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

interface RuntimeLure {
  id: number;
  x: number;
  z: number;
  timer: number;
}

interface RuntimeBananaTrap {
  id: number;
  x: number;
  z: number;
  timer: number;
}

interface RuntimeDecoy {
  id: number;
  x: number;
  z: number;
  rotY: number;
  timer: number;
}

interface SceneProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  inputRef: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  gameStateRef: MutableRefObject<GameState>;
  isPaused: boolean;
  showWorldLabels: boolean;
  assistOnRef: MutableRefObject<boolean>;
  lang: Lang;
  outfit: PlayerOutfitId;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  activeDirective: DirectiveCardId | null;
  activeGadgetRef: MutableRefObject<GadgetMode>;
  activeLetterRef: MutableRefObject<LetterType>;
  cameraPresetRef: MutableRefObject<CameraPreset>;
  upgradesRef: MutableRefObject<UpgradeLevels>;
  onCycleGadget: () => void;
  onCycleLetter: () => void;
  onCycleCamera: () => void;
  onStatsSync: (stats: PrisonStats) => void;
  onLaunchBeatChange: (label: string) => void;
  onDamageFlash: () => void;
  onScoopFlash: (
    headline: string,
    points: number,
    tone: ScoopTone,
    cardId?: ScoopCardId,
    isFoil?: boolean,
  ) => void;
  onRelationEvent: (
    from: string,
    to: string,
    kind: RelationLink['kind'],
  ) => void;
  onLiveComment: (text: string, tone: ScoopTone) => void;
  onAchievementEvent: (kind: 'banana_slip' | 'director_charmed') => void;
  onAffinityGain: (castKey: string) => void;
  onCareerDelta: (delta: Partial<CareerStats>) => void;
  onStageClearedStats: (
    level: number,
    stageScoop: number,
    targetScoop: number,
    elapsedSec: number,
    zeroAlerts: boolean,
  ) => void;
  onBlackoutVisualChange: (active: boolean) => void;
  onFeverVisualChange: (active: boolean) => void;
}

function segmentIntersectsBox(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;
  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  if (!clip(-dx, ax - minX)) return false;
  if (!clip(dx, maxX - ax)) return false;
  if (!clip(-dz, az - minZ)) return false;
  if (!clip(dz, maxZ - az)) return false;
  return t0 <= t1;
}

function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  walls: WallBox[],
  isSneaking: boolean,
): boolean {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.kind === 'bars') continue;
    if ((w.kind === 'table' || w.kind === 'desk') && !isSneaking) continue;
    const halfW = w.w * 0.5;
    const halfD = w.d * 0.5;
    if (
      segmentIntersectsBox(
        ax,
        az,
        bx,
        bz,
        w.x - halfW,
        w.x + halfW,
        w.z - halfD,
        w.z + halfD,
      )
    ) {
      return false;
    }
  }
  return true;
}

function isBlockedByWalls(
  x: number,
  z: number,
  walls: WallBox[],
  pad = 0.55,
): boolean {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (
      Math.abs(x - w.x) < w.w * 0.5 + pad &&
      Math.abs(z - w.z) < w.d * 0.5 + pad
    ) {
      return true;
    }
  }
  return false;
}

function distToWallSurface(px: number, pz: number, w: WallBox): number {
  const dx = Math.max(0, Math.abs(px - w.x) - w.w * 0.5);
  const dz = Math.max(0, Math.abs(pz - w.z) - w.d * 0.5);
  return Math.hypot(dx, dz);
}

function createVisionConeGeometry(
  range: number,
  halfAngle: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const a = -halfAngle + (i / segs) * (halfAngle * 2);
    const px = Math.sin(a) * range;
    const py = Math.cos(a) * range;
    shape.lineTo(px, py);
  }
  shape.closePath();
  const geom = new THREE.ShapeGeometry(shape);
  geom.rotateX(-Math.PI / 2);
  return geom;
}

function npcName(spec: NpcSpec, lang: Lang): string {
  return lang === 'en' ? spec.nameEn : spec.name;
}

function dogName(spec: DogSpec, lang: Lang): string {
  return lang === 'en' ? spec.nameEn : spec.name;
}

function NpcVisual({
  spec,
  mood,
  lang,
  showWorldLabels,
  isTargetable,
  registerRefs,
}: {
  spec: NpcSpec;
  mood: NpcMood;
  lang: Lang;
  showWorldLabels: boolean;
  isTargetable: boolean;
  registerRefs: (
    id: string,
    group: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
    highlight: THREE.Mesh | null,
  ) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const highlightRef = useRef<THREE.Mesh>(null);

  const coneGeometry = useMemo(
    () => createVisionConeGeometry(spec.visionRange, spec.visionHalfAngle),
    [spec.visionRange, spec.visionHalfAngle],
  );

  useEffect(() => {
    registerRefs(
      spec.id,
      groupRef.current,
      coneMatRef.current,
      coneMeshRef.current,
      highlightRef.current,
    );
    return () => {
      registerRefs(spec.id, null, null, null, null);
    };
  }, [spec.id, registerRefs]);

  useEffect(() => {
    return () => {
      coneGeometry.dispose();
    };
  }, [coneGeometry]);

  const animState: 'idle' | 'walk' | 'run' | 'action' =
    mood === 'stunned' || mood === 'salute'
      ? 'idle'
      : mood === 'scuffle' || mood === 'triangle'
        ? 'action'
        : mood === 'alert' || mood === 'poach'
          ? 'run'
          : 'walk';

  const isEn = lang === 'en';
  const badgeText =
    mood === 'alert'
      ? isEn
        ? '! BUSTED!'
        : '！ 現行犯！'
      : mood === 'bodyguard'
        ? isEn
          ? '💪 BODYGUARD ALLY'
          : '💪 最強用心棒パートナー'
        : mood === 'ally'
          ? isEn
            ? '🤝 ACCOMPLICE'
            : '🤝 共犯者パートナー'
          : mood === 'salute'
          ? isEn
            ? '🫡 SALUTE!'
            : '🫡 敬礼っ!!'
          : mood === 'poach'
          ? isEn
            ? '📸 POACHING SCOOP!'
            : '📸 横取り急行中!!'
          : mood === 'suspicious'
            ? isEn
              ? '? WHO’S THERE?'
              : '？ 足音／誰だ！'
            : mood === 'triangle'
              ? isEn
                ? '💔 LOVE TRIANGLE!!'
                : '💔 恋の修羅場!!'
              : mood === 'rendezvous'
                ? isEn
                  ? '♥ RENDEZVOUS ♡'
                  : '♥ 秘密の密会中♡'
                : mood === 'charmed'
                  ? isEn
                    ? '♡ CHARMED'
                    : '♡ メロメロ'
                  : mood === 'scuffle'
                    ? isEn
                      ? '💥 BRAWL!'
                      : '💥 乱闘騒ぎ！'
                    : mood === 'bribed'
                      ? isEn
                        ? '★ BRIBED'
                        : '★ 買収・陽動中'
                      : mood === 'lured'
                        ? isEn
                          ? '🍮 LURED!'
                          : '🍮 誘導中！'
                        : mood === 'stunned'
                          ? isEn
                            ? '★ KO’D'
                            : '★ 気絶中'
                          : spec.role === 'director'
                            ? isEn
                              ? '👑 DIRECTOR [UR]'
                              : '👑 所長 [UR激写]'
                            : spec.role === 'rival_paparazzi'
                              ? isEn
                                ? '📷 RIVAL REPORTER'
                                : '📷 ライバル記者'
                              : isTargetable
                                ? spec.role === 'informant'
                                  ? isEn
                                    ? '♡ GET INTEL'
                                    : '♡ ネタを聞く'
                                  : isEn
                                    ? '★BONK / ♡LOVE'
                                    : '★不意打 / ♡恋文'
                                : '';

  const badgeColor =
    mood === 'alert'
      ? 'bg-red-600 text-white border-red-300'
      : mood === 'bodyguard'
        ? 'bg-orange-500 text-stone-950 border-yellow-200'
        : mood === 'ally'
          ? 'bg-emerald-500 text-slate-950 border-white'
          : mood === 'salute'
          ? 'bg-sky-500 text-white border-yellow-200'
          : mood === 'poach'
          ? 'bg-emerald-500 text-slate-950 border-white animate-pulse'
          : mood === 'suspicious'
            ? 'bg-orange-500 text-white border-orange-200'
            : mood === 'triangle'
              ? 'bg-fuchsia-600 text-white border-yellow-200'
              : mood === 'rendezvous'
                ? 'bg-rose-500 text-white border-pink-100'
                : mood === 'charmed'
                  ? 'bg-pink-500 text-white border-pink-200'
                  : mood === 'scuffle'
                    ? 'bg-amber-500 text-slate-950 border-red-400'
                    : mood === 'bribed' || mood === 'lured'
                      ? 'bg-amber-400 text-slate-950 border-yellow-100'
                      : mood === 'stunned'
                        ? 'bg-slate-600 text-amber-200 border-slate-300'
                        : spec.role === 'director'
                          ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white border-yellow-200'
                          : spec.role === 'rival_paparazzi'
                            ? 'bg-emerald-900/95 text-emerald-200 border-emerald-400'
                            : 'bg-slate-900/90 text-pink-200 border-pink-400';

  return (
    <group
      ref={groupRef}
      position={[spec.waypoints[0][0], 0, spec.waypoints[0][1]]}>
      <group scale={[spec.heightScale, spec.heightScale, spec.heightScale]}>
        <HumanoidCharacter
          state={animState}
          toolType={
            spec.role === 'warden' ||
            spec.role === 'guard' ||
            spec.role === 'director'
              ? 'sword'
              : 'none'
          }
          skinColor={spec.skinColor}
          clothesColor={spec.clothesColor}
          pantsColor={spec.pantsColor}
        />

        {(spec.role === 'guard' ||
          spec.role === 'warden' ||
          spec.role === 'director') && (
          <group position={[0, 2.02, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.25, 0.22, 0.14, 12]} />
              <meshStandardMaterial
                color={
                  spec.role === 'director'
                    ? '#881337'
                    : spec.role === 'warden'
                      ? '#7f1d1d'
                      : '#0f172a'
                }
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, -0.05, -0.22]} castShadow>
              <boxGeometry args={[0.3, 0.04, 0.2]} />
              <meshStandardMaterial color="#111827" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.02, -0.24]}>
              <boxGeometry args={[0.1, 0.1, 0.04]} />
              <meshStandardMaterial
                color="#facc15"
                emissive="#facc15"
                emissiveIntensity={spec.role === 'director' ? 1.1 : 0.4}
                metalness={0.85}
                roughness={0.2}
              />
            </mesh>
            {/* Regal Golden Crown Band & Shoulder Epaulettes for the Final Boss Director */}
            {spec.role === 'director' && (
              <>
                <mesh position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.27, 0.26, 0.07, 12]} />
                  <meshStandardMaterial
                    color="#facc15"
                    emissive="#eab308"
                    emissiveIntensity={0.8}
                    metalness={0.9}
                    roughness={0.15}
                  />
                </mesh>
                <mesh position={[-0.36, -0.58, 0]}>
                  <boxGeometry args={[0.22, 0.08, 0.24]} />
                  <meshStandardMaterial
                    color="#facc15"
                    emissive="#ca8a04"
                    emissiveIntensity={0.6}
                  />
                </mesh>
                <mesh position={[0.36, -0.58, 0]}>
                  <boxGeometry args={[0.22, 0.08, 0.24]} />
                  <meshStandardMaterial
                    color="#facc15"
                    emissive="#ca8a04"
                    emissiveIntensity={0.6}
                  />
                </mesh>
              </>
            )}
          </group>
        )}

        {spec.role === 'boss_inmate' && (
          <group position={[0, 1.84, 0]}>
            <mesh>
              <cylinderGeometry args={[0.235, 0.235, 0.07, 12]} />
              <meshStandardMaterial color="#ef4444" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.0, -0.21]}>
              <boxGeometry args={[0.28, 0.08, 0.06]} />
              <meshStandardMaterial
                color="#09090b"
                metalness={0.8}
                roughness={0.2}
              />
            </mesh>
          </group>
        )}

        {spec.role === 'informant' && (
          <group position={[0, 2.04, 0]}>
            <mesh rotation={[0.15, 0, 0.2]}>
              <cylinderGeometry args={[0.26, 0.18, 0.1, 12]} />
              <meshStandardMaterial color="#f472b6" roughness={0.6} />
            </mesh>
          </group>
        )}

        {spec.role === 'rival_paparazzi' && (
          <>
            <group position={[0, 2.02, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.24, 0.23, 0.12, 12]} />
                <meshStandardMaterial color="#065f46" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.04, -0.21]}>
                <boxGeometry args={[0.28, 0.04, 0.18]} />
                <meshStandardMaterial color="#022c22" />
              </mesh>
            </group>
            <group position={[0, 1.25, -0.28]}>
              <mesh castShadow>
                <boxGeometry args={[0.3, 0.2, 0.16]} />
                <meshStandardMaterial
                  color="#18181b"
                  metalness={0.75}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, 0, -0.11]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.08, 0.08, 0.14, 10]} />
                <meshStandardMaterial
                  color="#34d399"
                  emissive="#10b981"
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
          </>
        )}
      </group>

      {spec.role !== 'informant' && spec.role !== 'rival_paparazzi' && (
        <mesh
          ref={coneMeshRef}
          geometry={coneGeometry}
          position={[0, 0.06, 0]}
          visible={
            mood !== 'stunned' &&
            mood !== 'scuffle' &&
            mood !== 'rendezvous' &&
            mood !== 'triangle' &&
            mood !== 'salute'
          }>
          <meshBasicMaterial
            ref={coneMatRef}
            color={spec.role === 'director' ? '#f43f5e' : '#f59e0b'}
            transparent
            opacity={spec.role === 'director' ? 0.3 : 0.26}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <mesh
        ref={highlightRef}
        position={[0, 0.08, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={isTargetable}>
        <ringGeometry args={[0.7, 0.96, 24]} />
        <meshBasicMaterial
          color={spec.role === 'director' ? '#facc15' : '#f472b6'}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {showWorldLabels && badgeText && (
        <Html
          position={[0, 2.65 * spec.heightScale, 0]}
          center
          zIndexRange={[10, 0]}>
          <div
            className={`px-2 py-0.5 rounded-full border text-[11px] font-black whitespace-nowrap shadow-md pointer-events-none select-none ${badgeColor}`}>
            {badgeText}
          </div>
        </Html>
      )}
    </group>
  );
}

function SecurityCameraVisual({
  spec,
  isBlackout,
  registerRefs,
}: {
  spec: SecurityCameraSpec;
  isBlackout: boolean;
  registerRefs: (
    id: string,
    pivot: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
  ) => void;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);

  const coneGeometry = useMemo(
    () => createVisionConeGeometry(spec.range, spec.halfAngle),
    [spec.range, spec.halfAngle],
  );

  useEffect(() => {
    registerRefs(
      spec.id,
      pivotRef.current,
      coneMatRef.current,
      coneMeshRef.current,
    );
    return () => {
      registerRefs(spec.id, null, null, null);
    };
  }, [spec.id, registerRefs]);

  useEffect(() => {
    return () => {
      coneGeometry.dispose();
    };
  }, [coneGeometry]);

  return (
    <group position={[spec.x, 0, spec.z]}>
      <group ref={pivotRef}>
        {/* Rotating Camera Dome perched high above pillar/tower */}
        <group position={[0, 4.45, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.34, 0.72]} />
            <meshStandardMaterial
              color="#1e293b"
              metalness={0.75}
              roughness={0.25}
            />
          </mesh>
          {/* Glowing red camera lens facing -Z */}
          <mesh position={[0, -0.02, -0.4]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color={isBlackout ? '#475569' : '#ef4444'}
              emissive={isBlackout ? '#000000' : '#ef4444'}
              emissiveIntensity={isBlackout ? 0 : 1.5}
            />
          </mesh>
        </group>

        {/* Sweeping Searchlight Floor Cone */}
        <mesh
          ref={coneMeshRef}
          geometry={coneGeometry}
          position={[0, 0.08, 0]}
          visible={!isBlackout}>
          <meshBasicMaterial
            ref={coneMatRef}
            color="#fde047"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

function GuardDogVisual({
  spec,
  mood,
  lang,
  showWorldLabels,
  registerRefs,
}: {
  spec: DogSpec;
  mood: DogMood;
  lang: Lang;
  showWorldLabels: boolean;
  registerRefs: (
    id: string,
    group: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
  ) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const t = getText(lang);

  const coneGeometry = useMemo(
    () => createVisionConeGeometry(spec.visionRange, spec.visionHalfAngle),
    [spec.visionRange, spec.visionHalfAngle],
  );

  useEffect(() => {
    registerRefs(
      spec.id,
      groupRef.current,
      coneMatRef.current,
      coneMeshRef.current,
    );
    return () => {
      registerRefs(spec.id, null, null, null);
    };
  }, [spec.id, registerRefs]);

  useEffect(() => {
    return () => {
      coneGeometry.dispose();
    };
  }, [coneGeometry]);

  const animState: 'idle' | 'walk' | 'run' =
    mood === 'tamed' ? 'idle' : mood === 'alert' ? 'run' : 'walk';

  const label =
    mood === 'alert' ? t.dogAlert : mood === 'tamed' ? t.dogTamed : t.dogPatrol;

  const badgeClass =
    mood === 'alert'
      ? 'bg-red-600 text-white border-red-200'
      : mood === 'tamed'
        ? 'bg-pink-500 text-white border-pink-200'
        : 'bg-amber-950/90 text-amber-200 border-amber-400';

  return (
    <group
      ref={groupRef}
      position={[spec.waypoints[0][0], 0, spec.waypoints[0][1]]}>
      <AnimalCharacter
        type="dog"
        color={spec.color}
        state={animState}
        size={1.08}
      />
      <mesh position={[0, 0.72, -0.35]}>
        <boxGeometry args={[0.36, 0.1, 0.14]} />
        <meshStandardMaterial
          color={mood === 'tamed' ? '#f472b6' : '#dc2626'}
          emissive={mood === 'tamed' ? '#f472b6' : '#dc2626'}
          emissiveIntensity={0.45}
        />
      </mesh>
      <mesh
        ref={coneMeshRef}
        geometry={coneGeometry}
        position={[0, 0.06, 0]}
        visible={mood !== 'tamed'}>
        <meshBasicMaterial
          ref={coneMatRef}
          color="#fb923c"
          transparent
          opacity={0.28}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 1.55, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-2 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${badgeClass}`}>
            {label}
          </div>
        </Html>
      )}
    </group>
  );
}

function PickupMesh({
  pickup,
  isPaused,
}: {
  pickup: RuntimePickup;
  isPaused: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused || !ref.current || pickup.collected) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 2.2;
    ref.current.position.y = 0.55 + Math.sin(t * 3.5 + pickup.x) * 0.14;
  });

  if (pickup.collected) return null;

  return (
    <group ref={ref} position={[pickup.x, 0.55, pickup.z]}>
      {pickup.kind === 'snack' ? (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.52, 0.36, 0.42]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#ca8a04"
              emissiveIntensity={0.45}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.56, 0.1, 0.12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
        </group>
      ) : pickup.kind === 'rose' ? (
        <group>
          {/* Rose bouquet stem wrap + three vibrant crimson roses */}
          <mesh position={[0, -0.14, 0]} castShadow>
            <coneGeometry args={[0.2, 0.46, 8]} />
            <meshStandardMaterial color="#16a34a" roughness={0.6} />
          </mesh>
          <mesh position={[-0.12, 0.14, 0]} castShadow>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#f43f5e"
              emissiveIntensity={0.85}
            />
          </mesh>
          <mesh position={[0.12, 0.14, 0.04]} castShadow>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshStandardMaterial
              color="#fb7185"
              emissive="#f43f5e"
              emissiveIntensity={0.85}
            />
          </mesh>
          <mesh position={[0, 0.24, -0.06]} castShadow>
            <sphereGeometry args={[0.15, 10, 10]} />
            <meshStandardMaterial
              color="#be123c"
              emissive="#fb7185"
              emissiveIntensity={0.95}
            />
          </mesh>
        </group>
      ) : pickup.kind === 'banana' ? (
        <group>
          {/* Slapstick bright yellow banana peel */}
          <mesh rotation={[0, 0, 0.4]} castShadow>
            <torusGeometry args={[0.22, 0.08, 8, 12, Math.PI * 1.15]} />
            <meshStandardMaterial
              color="#fde047"
              emissive="#eab308"
              emissiveIntensity={0.65}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0.18, 0.12, 0]}>
            <boxGeometry args={[0.08, 0.12, 0.08]} />
            <meshStandardMaterial color="#713f12" />
          </mesh>
        </group>
      ) : (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.38, 0.1]} />
            <meshStandardMaterial
              color="#fbcfe8"
              emissive="#ec4899"
              emissiveIntensity={0.5}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial
              color="#ec4899"
              emissive="#f43f5e"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

function BananaTrapMesh({
  trap,
  isPaused,
}: {
  trap: RuntimeBananaTrap;
  isPaused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused || !ringRef.current) return;
    const s = 1.0 + Math.sin(clock.getElapsedTime() * 6 + trap.id) * 0.1;
    ringRef.current.scale.set(s, s, 1);
  });
  return (
    <group position={[trap.x, 0.06, trap.z]}>
      {[0, 2.1, 4.2].map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * 0.18, 0.08, Math.sin(ang) * 0.18]}
          rotation={[0.45, ang, 0]}>
          <boxGeometry args={[0.12, 0.05, 0.34]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#ca8a04"
            emissiveIntensity={0.55}
          />
        </mesh>
      ))}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.72, 18]} />
        <meshBasicMaterial
          color="#facc15"
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function LureMesh({lure, isPaused}: {lure: RuntimeLure; isPaused: boolean}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const boxRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const pulse = 0.7 + ((t * 1.4) % 1.0) * 1.8;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (boxRef.current) {
      boxRef.current.rotation.y = t * 3.5;
      boxRef.current.position.y = 0.25 + Math.abs(Math.sin(t * 5)) * 0.18;
    }
  });

  return (
    <group position={[lure.x, 0, lure.z]}>
      <group ref={boxRef} position={[0, 0.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.45, 0.3, 0.36]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#eab308"
            emissiveIntensity={0.8}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[0.49, 0.09, 0.11]} />
          <meshStandardMaterial color="#f43f5e" />
        </mesh>
      </group>
      <mesh
        ref={ringRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1.05, 24]} />
        <meshBasicMaterial
          color="#facc15"
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function DecoyMannequinMesh({
  decoy,
  showWorldLabels,
  lang,
}: {
  decoy: RuntimeDecoy;
  showWorldLabels: boolean;
  lang: Lang;
}) {
  return (
    <group position={[decoy.x, 0, decoy.z]} rotation={[0, decoy.rotY, 0]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.12, 12]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.25, 8]} />
        <meshStandardMaterial color="#a16207" />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.46, 4, 8]} />
        <meshStandardMaterial color="#fb923c" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow>
        <sphereGeometry args={[0.21, 12, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.75, 20]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
        />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-sky-300 text-sky-100 text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none">
            {lang === 'en' ? '🧍 DECOY BAIT' : '🧍 偽マネキンおとり'}
          </div>
        </Html>
      )}
    </group>
  );
}

function FloorCardboardBox({
  position,
  near,
  visible,
  showWorldLabels,
  lang,
}: {
  position: [number, number];
  near: boolean;
  visible: boolean;
  showWorldLabels: boolean;
  lang: Lang;
}) {
  if (!visible) return null;
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.04, 1.05]} />
        <meshStandardMaterial color="#b47b44" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[1.06, 0.03, 0.18]} />
        <meshStandardMaterial color="#fde68a" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.78, 0.98, 22]} />
        <meshBasicMaterial
          color={near ? '#fde047' : '#d97706'}
          transparent
          opacity={near ? 0.88 : 0.42}
          side={THREE.DoubleSide}
        />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 1.48, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              near
                ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                : 'bg-stone-950/85 text-amber-200 border-amber-500/70'
            }`}>
            {near
              ? lang === 'en'
                ? '[Space] 📦 WEAR BOX!'
                : '[Space] 📦 ダンボールを被る!'
              : lang === 'en'
                ? '📦 STEALTH BOX'
                : '📦 ダンボール箱'}
          </div>
        </Html>
      )}
    </group>
  );
}

function MealCartVisual({
  cartGroupRef,
  initialPos,
  showWorldLabels,
  lang,
}: {
  cartGroupRef: React.RefObject<THREE.Group | null>;
  initialPos: [number, number];
  showWorldLabels: boolean;
  lang: Lang;
}) {
  return (
    <group ref={cartGroupRef} position={[initialPos[0], 0, initialPos[1]]}>
      {/* Four caster wheels resting cleanly at Y=0 */}
      {[
        [-0.78, 0.14, -0.45],
        [0.78, 0.14, -0.45],
        [-0.78, 0.14, 0.45],
        [0.78, 0.14, 0.45],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          position={[wx, wy, wz]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 10]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>
      ))}
      {/* Lower & upper stainless steel shelves */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.1, 1.15]} />
        <meshStandardMaterial
          color="#cbd5e1"
          metalness={0.75}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.12, 1.2]} />
        <meshStandardMaterial
          color="#e2e8f0"
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>
      {/* Corner frame struts */}
      {[
        [-0.86, 0.78, -0.5],
        [0.86, 0.78, -0.5],
        [-0.86, 0.78, 0.5],
        [0.86, 0.78, 0.5],
      ].map(([sx, sy, sz], idx) => (
        <mesh key={idx} position={[sx, sy, sz]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.0, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}
      {/* Silver Serving Cloche Dome + Pudding Tray on top */}
      <mesh position={[-0.35, 1.32, 0]} castShadow>
        <sphereGeometry args={[0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.88} roughness={0.18} />
      </mesh>
      <mesh position={[0.45, 1.28, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.28, 0.22, 12]} />
        <meshStandardMaterial color="#facc15" roughness={0.35} />
      </mesh>
      {/* Push handle */}
      <mesh position={[1.02, 1.26, 0]} castShadow>
        <boxGeometry args={[0.08, 0.08, 1.1]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.35} />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 1.9, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-400/70 text-slate-200 text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none">
            {lang === 'en' ? '🛒 PUSH CART (COVER)' : '🛒 配膳ワゴン(押して隠密)'}
          </div>
        </Html>
      )}
    </group>
  );
}

function Scene({
  gameState,
  setGameState,
  inputRef,
  touchRef,
  gameStateRef,
  isPaused,
  showWorldLabels,
  assistOnRef,
  lang,
  outfit,
  playMode,
  difficulty,
  activeDirective,
  activeGadgetRef,
  activeLetterRef,
  cameraPresetRef,
  upgradesRef,
  onCycleGadget,
  onCycleLetter,
  onCycleCamera,
  onStatsSync,
  onLaunchBeatChange,
  onDamageFlash,
  onScoopFlash,
  onRelationEvent,
  onLiveComment,
  onAchievementEvent,
  onAffinityGain,
  onCareerDelta,
  onStageClearedStats,
  onBlackoutVisualChange,
  onFeverVisualChange,
}: SceneProps) {
  const {camera, size} = useThree();
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const outfitMeta = useMemo(() => getOutfitMeta(outfit), [outfit]);
  const outfitRef = useRef<PlayerOutfitId>(outfit);
  outfitRef.current = outfit;

  const stage: StageDefinition = useMemo(() => {
    const idx = Math.max(
      0,
      Math.min(STAGES.length - 1, (gameState.level || 1) - 1),
    );
    return STAGES[idx];
  }, [gameState.level]);

  const hideableWalls = useMemo(
    () => stage.walls.filter((w) => w.kind === 'locker' || w.kind === 'crate'),
    [stage.walls],
  );

  const playerBodyRef = useRef<RapierRigidBody>(null);
  const playerVisualRef = useRef<THREE.Group>(null);
  const stealthRingRef = useRef<THREE.Mesh>(null);
  const soundRippleRef = useRef<THREE.Mesh>(null);
  const soundRippleMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const postArrowRef = useRef<THREE.Group>(null);
  const cartGroupRef = useRef<THREE.Group>(null);
  const particleMeshRef = useRef<THREE.InstancedMesh>(null);

  const [playerAnim, setPlayerAnim] = useState<
    'idle' | 'walk' | 'run' | 'action'
  >('idle');
  const [isSneakingVisual, setIsSneakingVisual] = useState(false);
  const [disguiseRankVisual, setDisguiseRankVisual] = useState<0 | 1 | 2>(
    outfit === 'legend_paparazzi' ? 1 : 0,
  );
  const [hasBatonVisual, setHasBatonVisual] = useState(false);
  const [mailboxUnlocked, setMailboxUnlocked] = useState(false);
  const [npcMoods, setNpcMoods] = useState<Record<string, NpcMood>>({});
  const [dogMoods, setDogMoods] = useState<Record<string, DogMood>>({});
  const [targetNpcId, setTargetNpcId] = useState<string | null>(null);
  const [nearHideWallId, setNearHideWallId] = useState<string | null>(null);
  const [activeHideWallId, setActiveHideWallId] = useState<string | null>(null);
  const [activeHidePos, setActiveHidePos] = useState<
    [number, number, number] | null
  >(null);
  const [isBlackoutVisual, setIsBlackoutVisual] = useState(false);
  const [breakerReadyVisual, setBreakerReadyVisual] = useState(true);
  const [nearBreakerVisual, setNearBreakerVisual] = useState(false);
  const [micReadyVisual, setMicReadyVisual] = useState(true);
  const [isBroadcastingVisual, setIsBroadcastingVisual] = useState(false);
  const [nearMicVisual, setNearMicVisual] = useState(false);
  const [safeCluesVisual, setSafeCluesVisual] = useState(0);
  const [safeOpenedVisual, setSafeOpenedVisual] = useState(false);
  const [nearSafeVisual, setNearSafeVisual] = useState(false);
  const [ductReadyVisual, setDuctReadyVisual] = useState(true);
  const [nearDuctIdxVisual, setNearDuctIdxVisual] = useState(-1);
  const [luresVisual, setLuresVisual] = useState<RuntimeLure[]>([]);
  const [bananaTrapsVisual, setBananaTrapsVisual] = useState<
    RuntimeBananaTrap[]
  >([]);
  const [decoysVisual, setDecoysVisual] = useState<RuntimeDecoy[]>([]);
  const [inBoxVisual, setInBoxVisual] = useState(false);
  const [nearBoxVisual, setNearBoxVisual] = useState(false);
  const [boxPosVisual, setBoxPosVisual] = useState<[number, number]>(
    stage.boxPos,
  );
  const [tunnelDigsVisual, setTunnelDigsVisual] = useState(0);
  const [nearTunnelVisual, setNearTunnelVisual] = useState(false);
  const [coffeeBreakVisual, setCoffeeBreakVisual] = useState(false);
  const [nearEavesdropVisual, setNearEavesdropVisual] = useState(false);
  const [celebratingVisual, setCelebratingVisual] = useState(false);
  const [popups, setPopups] = useState<FloatingPopupItem[]>([]);
  const [speechBubbles, setSpeechBubbles] = useState<FloatingPopupItem[]>([]);
  const nextSpeechIdRef = useRef(1);
  const spawnDialogue = useCallback(
    (x: number, y: number, z: number, ja: string, en: string, colorClass = 'bg-white text-stone-950 border-pink-400') => {
      const id = nextSpeechIdRef.current++;
      const text = langRef.current === 'en' ? en : ja;
      setSpeechBubbles((prev) => [...prev.slice(-3), {id, x, y, z, text, colorClass}]);
      window.setTimeout(() => {
        setSpeechBubbles((prev) => prev.filter((b) => b.id !== id));
      }, 2400);
    },
    [],
  );

  // Today's Destined Pair Trend (pick two charismatic non-informant NPCs for this stage!)
  const destinedPair = useMemo(() => {
    const eligible = stage.npcs.filter(
      (n) => n.role !== 'informant' && n.role !== 'rival_paparazzi',
    );
    const a = eligible[0] ?? stage.npcs[0];
    const b =
      eligible.find((n) => n.id !== a.id && n.role !== a.role) ??
      eligible[1] ??
      stage.npcs[1];
    return {
      idA: a.id,
      idB: b.id,
      labelJa: `${a.name} × ${b.name}`,
      labelEn: `${a.nameEn} x ${b.nameEn}`,
    };
  }, [stage.npcs]);
  const [pickupsState, setPickupsState] = useState<RuntimePickup[]>(() =>
    stage.pickups.map((p) => ({...p, collected: false, respawnTimer: 0})),
  );
  const [feverVisual, setFeverVisual] = useState(false);

  const nextPopupIdRef = useRef(1);
  const spawnPopup = useCallback(
    (x: number, y: number, z: number, text: string, colorClass: string) => {
      const id = nextPopupIdRef.current++;
      setPopups((prev) => [...prev.slice(-5), {id, x, y, z, text, colorClass}]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1150);
    },
    [],
  );

  const initialAlignment =
    typeof gameState.alignment === 'number' ? gameState.alignment : 0;

  const simRef = useRef({
    px: stage.spawnPos[0],
    pz: stage.spawnPos[1],
    rotY: 0,
    vx: 0,
    vz: 0,
    actionAnimTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    hitstopTimer: 0,
    happeningCooldown: 26.0,
    happeningTimer: 0,
    activeHappening: '',
    vipBonusActive: false,
    bodyguardName: '',
    launchTimer: 1.4,
    lastLaunchLabel: 'READY',
    prevAmbushKey: false,
    prevRomanceKey: false,
    prevCycleKey: false,
    prevLetterKey: false,
    prevCamKey: false,
    everAlerted: false,
    elapsedSec: 0,
    feverActive: false,
    allyName: '',
    cartX: stage.cartPos[0],
    cartZ: stage.cartPos[1],
    boxX: stage.boxPos[0],
    boxZ: stage.boxPos[1],
    inCardboardBox: false,
    tunnelDigs: 0,
    tunnelCooldown: 0,
    coffeeCooldown: 14.0,
    coffeeTimer: 0,
    coffeeEavesdropped: false,
    celebrating: false,
    celebrationTimer: 0,
    pendingVictoryScore: 0,
    stageScoop: 0,
    snacks: 2,
    roses:
      upgradesRef.current.rose_starter +
      (activeDirective === 'romance_surge' ? 1 : 0),
    bananas:
      1 +
      (activeDirective === 'banana_jackpot'
        ? 2
        : activeDirective === 'speed_blitz'
          ? 1
          : 0),
    decoys: upgradesRef.current.decoy_mannequin,
    safeClues: 0,
    safeCluesNeeded: 2,
    safeOpened: false,
    wantedLevel: 0,
    wantedDecayTimer: 0,
    destinedPairDone: false,
    romanceCount: 0,
    ambushCount: 0,
    bribeCount: 0,
    coupleCount: 0,
    triangleCount: 0,
    scuffleCount: 0,
    lureCount: 0,
    dogTameCount: 0,
    bestShotCount: 0,
    directorHit: false,
    broadcastUsed: false,
    musicalAwarded: false,
    impersonatorCardAwarded: false,
    missionCompleted: false,
    alignment: initialAlignment,
    fameMilestoneAwarded: Math.abs(initialAlignment) >= 40,
    comboCount: 0,
    comboTimer: 0,
    blackoutTimer: 0,
    breakerCooldown: 0,
    broadcastTimer: 0,
    micCooldown: 0,
    ductCooldown: 0,
    ripplePhase: 0,
    isHiding: false,
    hideTimer: 0,
    hideWallId: null as string | null,
    hideReturnX: stage.spawnPos[0],
    hideReturnZ: stage.spawnPos[1],
    disguiseRank: (outfit === 'legend_paparazzi' ? 1 : 0) as 0 | 1 | 2,
    disguiseTimer: outfit === 'legend_paparazzi' ? 15 : 0,
    batonTimer: 0,
    speedBoostTimer: 0,
    mailboxUnlocked: false,
    timer: Math.round(getConfig('timeLimit') + (stage.level - 1) * 10),
    lives:
      difficulty === 'casual'
        ? getConfig('startingLives') + 1
        : getConfig('startingLives'),
    lastHeadline: lang === 'en' ? stage.subtitleEn : stage.subtitle,
    lastHeadlineTone: 'goal' as ScoopTone,
    alertCount: 0,
    statsSyncAccum: 0,
    timerSecondAccum: 0,
    nextLureId: 1,
    finished: false,
  });

  const npcsRef = useRef<RuntimeNpc[]>(
    stage.npcs.map((spec) => ({
      spec,
      x: spec.waypoints[0][0],
      z: spec.waypoints[0][1],
      rotY: 0,
      waypointIdx: 1 % spec.waypoints.length,
      waitTimer: 0,
      mood: 'patrol' as NpcMood,
      detectGauge: 0,
      moodTimer: 0,
      alertCooldown: 0,
      hitCooldown: 0,
      saluteCooldown: 0,
      poachTimer: 0,
      specialCooldown: 5.5 + Math.random() * 3,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 0,
      coupleAwarded: false,
      lootTaken: false,
      liveSnapped: false,
      rumorSpreadDone: false,
      partnerId: null,
      triangleAnchorX: 0,
      triangleAnchorZ: 0,
      lureTargetX: 0,
      lureTargetZ: 0,
      fxTimer: 0,
      scufflePhase: Math.random() * Math.PI * 2,
      groupRef: null,
      coneMatRef: null,
      coneMeshRef: null,
      highlightRef: null,
    })),
  );

  const dogsRef = useRef<RuntimeDog[]>(
    stage.dogs.map((spec) => ({
      spec,
      x: spec.waypoints[0][0],
      z: spec.waypoints[0][1],
      rotY: 0,
      waypointIdx: 1 % spec.waypoints.length,
      waitTimer: 0,
      mood: 'patrol' as DogMood,
      detectGauge: 0,
      moodTimer: 0,
      hitCooldown: 0,
      fxTimer: 0,
      liveSnapped: false,
      groupRef: null,
      coneMatRef: null,
      coneMeshRef: null,
    })),
  );

  const camerasRef = useRef<RuntimeCamera[]>(
    stage.cameras.map((spec) => ({
      spec,
      angle: spec.startAngle,
      detectGauge: 0,
      alertCooldown: 0,
      pivotRef: null,
      coneMatRef: null,
      coneMeshRef: null,
    })),
  );

  const pickupsRef = useRef<RuntimePickup[]>(
    stage.pickups.map((p) => ({...p, collected: false, respawnTimer: 0})),
  );
  const luresRef = useRef<RuntimeLure[]>([]);
  const bananaTrapsRef = useRef<RuntimeBananaTrap[]>([]);
  const decoysRef = useRef<RuntimeDecoy[]>([]);

  const PARTICLE_COUNT = 96;
  const particlesRef = useRef<BurstParticle[]>(
    Array.from({length: PARTICLE_COUNT}, () => ({
      active: false,
      x: 0,
      y: -20,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      color: '#f472b6',
      size: 0.14,
    })),
  );

  const spawnBurst = useCallback(
    (x: number, y: number, z: number, color: string, count = 14) => {
      const pool = particlesRef.current;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < count; i++) {
        if (!pool[i].active) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.6 + Math.random() * 3.2;
          pool[i].active = true;
          pool[i].x = x;
          pool[i].y = y;
          pool[i].z = z;
          pool[i].vx = Math.cos(angle) * speed;
          pool[i].vy = 2.6 + Math.random() * 3.0;
          pool[i].vz = Math.sin(angle) * speed;
          pool[i].life = 0;
          pool[i].maxLife = 0.55 + Math.random() * 0.45;
          pool[i].color = color;
          pool[i].size = 0.11 + Math.random() * 0.1;
          spawned++;
        }
      }
    },
    [],
  );

  const registerNpcRefs = useCallback(
    (
      id: string,
      group: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
      highlight: THREE.Mesh | null,
    ) => {
      const target = npcsRef.current.find((n) => n.spec.id === id);
      if (target) {
        target.groupRef = group;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
        target.highlightRef = highlight;
      }
    },
    [],
  );

  const registerDogRefs = useCallback(
    (
      id: string,
      group: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
    ) => {
      const target = dogsRef.current.find((d) => d.spec.id === id);
      if (target) {
        target.groupRef = group;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
      }
    },
    [],
  );

  const registerCameraRefs = useCallback(
    (
      id: string,
      pivot: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
    ) => {
      const target = camerasRef.current.find((c) => c.spec.id === id);
      if (target) {
        target.pivotRef = pivot;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
      }
    },
    [],
  );

  useEffect(() => {
    const s = simRef.current;
    const isEn = langRef.current === 'en';
    onLaunchBeatChange(getText(langRef.current).launchReady);
    onBlackoutVisualChange(false);
    onFeverVisualChange(false);
    onStatsSync({
      stageScoop: 0,
      targetScoop: stage.targetScoop,
      snacks: s.snacks,
      roses: s.roses,
      bananas: s.bananas,
      decoys: s.decoys,
      inCardboardBox: false,
      nearCardboardBox: false,
      tunnelDigs: 0,
      nearTunnel: false,
      nearEavesdrop: false,
      coffeeBreakActive: false,
      celebrationActive: false,
      safeClues: 0,
      safeCluesNeeded: s.safeCluesNeeded,
      safeOpened: false,
      nearSafe: false,
      wantedLevel: 0,
      destinedPairLabel: isEn ? destinedPair.labelEn : destinedPair.labelJa,
      destinedPairDone: false,
      romanceCount: 0,
      ambushCount: 0,
      bribeCount: 0,
      coupleCount: 0,
      triangleCount: 0,
      scuffleCount: 0,
      lureCount: 0,
      dogTameCount: 0,
      bestShotCount: 0,
      directorHit: false,
      missionCompleted: false,
      missionLabel: isEn ? stage.mission.titleEn : stage.mission.titleJa,
      alignment: s.alignment,
      fameBonusActive: Math.abs(s.alignment) >= 40,
      comboCount: 0,
      comboMult: 1,
      comboRemainRatio: 0,
      feverActive: false,
      allyName: '',
      bodyguardName: '',
      activeHappening: '',
      activeGadget: activeGadgetRef.current,
      activeLetter: activeLetterRef.current,
      blackoutTimer: 0,
      breakerReady: true,
      nearBreaker: false,
      nearMic: false,
      micReady: true,
      broadcastTimer: 0,
      nearDuct: false,
      ductReady: true,
      isHiding: false,
      nearHideSpot: false,
      nearNpc: false,
      liveSnapReady: false,
      liveSnapQuality: 0,
      liveSnapTargetLabel: '',
      disguiseRank: s.disguiseRank,
      hasGuardCap: s.disguiseTimer > 0,
      hasBaton: false,
      mailboxUnlocked: false,
      disguiseTimer: Math.ceil(s.disguiseTimer),
      lastHeadline: isEn ? stage.subtitleEn : stage.subtitle,
      lastHeadlineTone: 'goal',
      alertCount: 0,
      nearbyPrompt: '',
      radarBlips: [],
    });
    setGameState((prev) => ({
      ...prev,
      timer: s.timer,
      lives: s.lives,
    }));
    camera.position.set(
      stage.spawnPos[0] + getConfig('cameraX'),
      getConfig('cameraY'),
      stage.spawnPos[1] + getConfig('cameraZ'),
    );
    camera.lookAt(stage.spawnPos[0], PLAYER_EYE_HEIGHT, stage.spawnPos[1]);
  }, [
    activeGadgetRef,
    camera,
    destinedPair.labelEn,
    destinedPair.labelJa,
    onBlackoutVisualChange,
    onFeverVisualChange,
    onLaunchBeatChange,
    onStatsSync,
    setGameState,
    stage,
  ]);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const aspect = size.width / Math.max(1, size.height);
      const baseFov = getConfig('fov');
      camera.fov =
        aspect < 1
          ? Math.min(78, baseFov / Math.pow(Math.max(aspect, 0.45), 0.38))
          : baseFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  const awardScoop = useCallback(
    (
      basePoints: number,
      headlineJa: string,
      headlineEn: string,
      tone: ScoopTone,
      options?: {
        alignmentDelta?: number;
        majorFlash?: boolean;
        countsCombo?: boolean;
        cardId?: ScoopCardId;
        isFoil?: boolean;
        popupPos?: [number, number, number];
        popupSuffix?: string;
      },
    ) => {
      const s = simRef.current;
      const isEn = langRef.current === 'en';
      if (options?.alignmentDelta) {
        s.alignment = THREE.MathUtils.clamp(
          s.alignment + options.alignmentDelta,
          -100,
          100,
        );
      }

      if (options?.countsCombo !== false) {
        s.comboCount = s.comboTimer > 0 ? s.comboCount + 1 : 1;
        s.comboTimer = 12.0;
      }
      const comboMult =
        s.comboCount >= 4
          ? 2.0
          : s.comboCount === 3
            ? 1.5
            : s.comboCount === 2
              ? 1.25
              : 1.0;

      const fameActive = Math.abs(s.alignment) >= 40;
      const fameMult = fameActive ? 1.25 : 1.0;
      const blackoutMult = s.blackoutTimer > 0 ? 1.35 : 1.0;
      const wantedMult = 1.0 + s.wantedLevel * 0.12;
      const feverMult = s.feverActive ? 2.0 : 1.0;
      const vipMult = s.vipBonusActive ? 1.25 : 1.0;
      const diffMult =
        difficulty === 'hell' ? 2.0 : difficulty === 'casual' ? 0.85 : 1.0;
      const directiveMult =
        activeDirective === 'romance_surge' && tone === 'romance'
          ? 1.45
          : activeDirective === 'shadow_ninja' &&
              (tone === 'ambush' || tone === 'justice')
            ? 1.35
            : 1.0;
      const points = Math.round(
        basePoints *
          comboMult *
          fameMult *
          blackoutMult *
          wantedMult *
          feverMult *
          vipMult *
          diffMult *
          directiveMult,
      );
      onCareerDelta({totalScoopPts: points});

      if (options?.majorFlash || options?.isFoil) {
        s.hitstopTimer = Math.max(s.hitstopTimer, 0.36);
      }

      // Trigger Live TV Viewer Danmaku Comment on Buzz Combo / High Wanted / Major Scoop!
      if (s.comboCount >= 2 || options?.majorFlash || s.wantedLevel >= 2) {
        const poolJa =
          tone === 'romance'
            ? [
                '看守同士はヤバいw♡♡',
                'てぇてぇ…これが獄中ロマンスか',
                '明日の朝刊10冊買います！！',
                '修羅場キターーーー！！w',
              ]
            : tone === 'ambush' || tone === 'bribe'
              ? [
                  '草wwww 華麗すぎる強奪',
                  '警備ガバガバでわろたw',
                  '所長逃げてーー！！',
                  'もうこれ映画化決定だろw',
                ]
              : [
                  '神回すぎ！！トレンド1位確定',
                  '正義のヒーローかっけぇ！',
                  'パパラッチの才能ありすぎw',
                ];
        const poolEn =
          tone === 'romance'
            ? [
                'OMG GUARD ROMANCE!! ♡♡',
                'NO WAY THEY CAUGHT THIS IN 4K!',
                'BUYING 10 PAPERS TOMORROW!!',
                'LOVE TRIANGLE DRAMA LMAO!',
              ]
            : tone === 'ambush' || tone === 'bribe'
              ? [
                  'LMAO SMOOTHEST HEIST EVER!!',
                  'SECURITY IN SHAMBLES LOL',
                  'RUN DIRECTOR RUN!!',
                  'DROP THE MOVIE TRAILER NOW!',
                ]
              : [
                  '#1 TRENDING WORLDWIDE!!',
                  'WHAT A LEGENDARY SCOOP!',
                  'BEST PAPARAZZI ALIVE!!',
                ];
        const pool = isEn ? poolEn : poolJa;
        onLiveComment(pool[Math.floor(Math.random() * pool.length)], tone);
      }

      let finalHeadline = isEn ? headlineEn : headlineJa;
      let finalTone = tone;
      let triggerFlash = Boolean(options?.majorFlash);
      let unlockedCard = options?.cardId;

      if (fameActive && !s.fameMilestoneAwarded) {
        s.fameMilestoneAwarded = true;
        triggerFlash = true;
        if (s.alignment >= 40) {
          unlockedCard = unlockedCard ?? 'justice_hero';
        }
        finalHeadline =
          s.alignment >= 40
            ? isEn
              ? '[HERO AWAKENED] Prison Superstar! All Scoops 1.25x!'
              : '【正義覚醒】模範ヒーロー認定！全スクープ1.25倍ボーナス発動！'
            : isEn
              ? '[INFAMY AWAKENED] Notorious Phantom! All Scoops 1.25x!'
              : '【悪名覚醒】監獄カリスマ悪党認定！全スクープ1.25倍ボーナス発動！';
        finalTone = s.alignment >= 40 ? 'justice' : 'ambush';
        gameAudio.playPowerupChime();
      }

      s.stageScoop += points;
      s.lastHeadline = finalHeadline;
      s.lastHeadlineTone = finalTone;

      const [px, py, pz] = options?.popupPos ?? [s.px, 2.5, s.pz];
      const popColor =
        tone === 'romance'
          ? 'text-pink-200 bg-pink-950/90 border-pink-400'
          : tone === 'justice'
            ? 'text-sky-200 bg-sky-950/90 border-sky-400'
            : tone === 'blackout'
              ? 'text-fuchsia-200 bg-fuchsia-950/90 border-fuchsia-400'
              : 'text-amber-200 bg-stone-950/90 border-amber-400';
      spawnPopup(
        px,
        py,
        pz,
        `+${points}pt${options?.popupSuffix ? ` ${options.popupSuffix}` : ''}${comboMult > 1 ? ` x${comboMult}` : ''}`,
        popColor,
      );

      if (triggerFlash || unlockedCard) {
        onScoopFlash(
          finalHeadline,
          points,
          finalTone,
          unlockedCard,
          Boolean(options?.isFoil),
        );
      }

      if (!s.mailboxUnlocked && s.stageScoop >= stage.targetScoop) {
        s.mailboxUnlocked = true;
        setMailboxUnlocked(true);
        gameAudio.playPowerupChime();
        spawnBurst(stage.mailboxPos[0], 2.0, stage.mailboxPos[1], '#34d399', 18);
        s.lastHeadline =
          stage.floorType === 'helipad'
            ? isEn
              ? '[HELI READY] Target met! Rush to the News Press Helicopter!'
              : '【報道ヘリ待機中】目標達成！緑の矢印を辿って屋上ヘリへ飛び込め！'
            : isEn
              ? '[SCOOP READY] Target met! Follow the green arrow to the Postbox!'
              : '【速報】目標スクープ達成！緑の矢印を辿って投函ポストへ急げ！';
        s.lastHeadlineTone = 'goal';
      }
      setGameState((prev) => ({
        ...prev,
        score: prev.score + points,
        alignment: s.alignment,
      }));
    },
    [
      onScoopFlash,
      setGameState,
      spawnBurst,
      spawnPopup,
      stage.floorType,
      stage.mailboxPos,
      stage.targetScoop,
    ],
  );

  const checkStageMissionComplete = useCallback(() => {
    const s = simRef.current;
    if (s.missionCompleted) return;
    const kind = stage.mission.kind;
    const satisfied =
      (kind === 'rendezvous' && s.coupleCount >= 1) ||
      (kind === 'tame_dog' && s.dogTameCount >= 1) ||
      (kind === 'director_hit' && s.directorHit) ||
      (kind === 'helipad_chaos' && (s.broadcastUsed || s.directorHit));
    if (!satisfied) return;
    s.missionCompleted = true;
    gameAudio.playLevelUpStinger();
    awardScoop(
      stage.mission.bonusPoints,
      `【号外指令達成!!】${stage.mission.titleJa}`,
      `[MISSION CLEAR!!] ${stage.mission.titleEn}`,
      'goal',
      {majorFlash: true, countsCombo: false, popupSuffix: '🎯'},
    );
  }, [awardScoop, stage.mission]);

  // Main 60Hz loop
  useFrame(({clock}, rawDelta) => {
    if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
    const body = playerBodyRef.current;
    const pVisual = playerVisualRef.current;
    if (!body || !pVisual || !isBodyAlive(body)) return;

    const realDt = Math.min(rawDelta, 0.08);
    const s = simRef.current;
    if (s.finished) return;

    // Celebratory 3D Rooftop Helicopter Departure & Confetti Parade Cutscene!
    if (s.celebrating) {
      s.celebrationTimer -= realDt;
      if (Math.random() < 0.45) {
        const confettiCols = ['#f472b6', '#facc15', '#38bdf8', '#34d399', '#fb7185'];
        spawnBurst(
          stage.mailboxPos[0] + (Math.random() - 0.5) * 9,
          4.5 + Math.random() * 2.5,
          stage.mailboxPos[1] + (Math.random() - 0.5) * 9,
          confettiCols[Math.floor(Math.random() * confettiCols.length)],
          4,
        );
      }
      camDesired.set(
        stage.mailboxPos[0] + Math.sin(clock.getElapsedTime() * 0.9) * 11,
        10.5,
        stage.mailboxPos[1] + 12.5,
      );
      camera.position.lerp(camDesired, Math.min(1, realDt * 3.5));
      camLookAt.set(stage.mailboxPos[0], 3.2, stage.mailboxPos[1]);
      camera.lookAt(camLookAt);
      // Animate particles during parade
      if (particleMeshRef.current) {
        const pool = particlesRef.current;
        for (let i = 0; i < pool.length; i++) {
          const p = pool[i];
          if (!p.active) continue;
          p.life += realDt;
          if (p.life >= p.maxLife) {
            p.active = false;
            particleDummy.position.set(0, -30, 0);
            particleDummy.scale.setScalar(0.001);
          } else {
            p.vy -= 4.2 * realDt;
            p.x += p.vx * realDt;
            p.y = Math.max(0.1, p.y + p.vy * realDt);
            p.z += p.vz * realDt;
            particleDummy.position.set(p.x, p.y, p.z);
            particleDummy.rotation.set(p.life * 7, p.life * 5, 0);
            particleDummy.scale.setScalar(p.size * (1 - p.life / p.maxLife));
          }
          particleDummy.updateMatrix();
          particleMeshRef.current.setMatrixAt(i, particleDummy.matrix);
          particleColor.set(p.color);
          particleMeshRef.current.setColorAt(i, particleColor);
        }
        particleMeshRef.current.instanceMatrix.needsUpdate = true;
        if (particleMeshRef.current.instanceColor) {
          particleMeshRef.current.instanceColor.needsUpdate = true;
        }
      }
      if (s.celebrationTimer <= 0) {
        s.finished = true;
        setGameState((prev) => ({
          ...prev,
          score: s.pendingVictoryScore,
          status: 'VICTORY',
          alignment: s.alignment,
          romanceTotal: (prev.romanceTotal ?? 0) + s.romanceCount,
          ambushTotal: (prev.ambushTotal ?? 0) + s.ambushCount,
          bribeTotal: (prev.bribeTotal ?? 0) + s.bribeCount,
          coupleTotal: (prev.coupleTotal ?? 0) + s.coupleCount,
          triangleTotal: (prev.triangleTotal ?? 0) + s.triangleCount,
          scuffleTotal: (prev.scuffleTotal ?? 0) + s.scuffleCount,
          directorHitTotal: Boolean(prev.directorHitTotal || s.directorHit),
          musicalTotal: Boolean(prev.musicalTotal || s.musicalAwarded),
        }));
      }
      return;
    }

    let dt = realDt;
    if (s.hitstopTimer > 0) {
      s.hitstopTimer = Math.max(0, s.hitstopTimer - realDt);
      dt = realDt * 0.24;
    }

    const isEn = langRef.current === 'en';
    const actions = inputRef.current.actions;
    const touch = touchRef.current;
    const extraAssist = assistOnRef.current;
    const usingTouch = touch.usingTouch;

    // 1. Movement input
    let rawX = 0;
    let rawZ = 0;
    if (actions.left) rawX -= 1;
    if (actions.right) rawX += 1;
    if (actions.up) rawZ -= 1;
    if (actions.down) rawZ += 1;

    if (touch.stickActive) {
      const shaped = shapeStick(
        touch.stickX,
        touch.stickY,
        getConfig('touchDeadZone'),
        getConfig('touchSteerExpo'),
      );
      rawX += shaped.x;
      rawZ += shaped.y;
    }

    const rawMag = Math.hypot(rawX, rawZ);
    if (rawMag > 1) {
      rawX /= rawMag;
      rawZ /= rawMag;
    }

    // 2. Launch Beat
    if (s.launchTimer > 0) {
      s.launchTimer -= dt;
      if (s.launchTimer < 0.95 && rawMag > 0.2) s.launchTimer = 0;
      const tTxt = getText(langRef.current);
      const nextLabel =
        s.launchTimer <= 0
          ? ''
          : s.launchTimer < 0.45
            ? tTxt.launchGo
            : tTxt.launchReady;
      if (nextLabel !== s.lastLaunchLabel) {
        s.lastLaunchLabel = nextLabel;
        onLaunchBeatChange(nextLabel);
      }
      if (s.launchTimer > 0.45) {
        body.setLinvel({x: 0, y: body.linvel().y, z: 0}, true);
        const t = body.translation();
        s.px = t.x;
        s.pz = t.z;
        const aspect = size.width / Math.max(1, size.height);
        const pull =
          aspect < 1
            ? Math.min(1.45, 1 / Math.sqrt(Math.max(aspect, 0.45)))
            : 1;
        camDesired.set(
          s.px + getConfig('cameraX'),
          getConfig('cameraY') * pull,
          s.pz + getConfig('cameraZ') * pull,
        );
        camera.position.lerp(camDesired, Math.min(1, CAMERA_LERP_RATE * dt));
        camLookAt.set(s.px, PLAYER_EYE_HEIGHT, s.pz);
        camera.lookAt(camLookAt);
        return;
      }
    } else if (s.lastLaunchLabel !== '') {
      s.lastLaunchLabel = '';
      onLaunchBeatChange('');
    }

    // 3. Deadline Timer & Fever Mode Trigger
    s.elapsedSec += dt;
    if (playMode === 'story') {
      const timerRate = extraAssist ? 0.82 : 1.0;
      s.timer = Math.max(0, s.timer - dt * timerRate);
      s.timerSecondAccum += dt;
      if (s.timerSecondAccum >= 0.35) {
        s.timerSecondAccum = 0;
        const wholeSec = Math.ceil(s.timer);
        if (gameStateRef.current.timer !== wholeSec) {
          setGameState((prev) => ({...prev, timer: wholeSec}));
        }
      }
      if (s.timer <= 0) {
        s.finished = true;
        setGameState((prev) => ({
          ...prev,
          timer: 0,
          status: 'GAME_OVER',
          failReason: getText(langRef.current).timeoutFail,
        }));
        return;
      }
    }

    const shouldFever =
      (playMode === 'story' && s.timer <= 30) ||
      s.wantedLevel >= 5 ||
      s.comboCount >= 4;
    if (shouldFever !== s.feverActive) {
      s.feverActive = shouldFever;
      setFeverVisual(shouldFever);
      onFeverVisualChange(shouldFever);
      if (shouldFever) {
        gameAudio.playVictoryFanfare();
        s.lastHeadline = isEn
          ? '[🪩 PRISON FEVER TIME!!] Neon Party! ALL SCOOPS 2.0x!!'
          : '【🪩 刑務所お祭りフィーバー!!】ネオン全開！全スクープ得点2.0倍!!';
        s.lastHeadlineTone = 'blackout';
        onLiveComment(
          isEn
            ? '🪩 FEVER MODE ACTIVATED!! 2x POINTS!!'
            : '🪩 フィーバータイムきたあああ!! 2倍!!',
          'blackout',
        );
      }
    }

    // 4. Buff, Combo, Blackout & Duct Timers
    if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
    if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
    if (s.actionAnimTimer > 0)
      s.actionAnimTimer = Math.max(0, s.actionAnimTimer - dt);
    if (s.comboTimer > 0) {
      s.comboTimer = Math.max(0, s.comboTimer - dt);
      if (s.comboTimer <= 0) s.comboCount = 0;
    }
    if (s.blackoutTimer > 0) {
      s.blackoutTimer = Math.max(0, s.blackoutTimer - dt);
      if (s.blackoutTimer <= 0 && isBlackoutVisual) {
        setIsBlackoutVisual(false);
        onBlackoutVisualChange(false);
      }
    }
    if (s.breakerCooldown > 0) {
      s.breakerCooldown = Math.max(0, s.breakerCooldown - dt);
      if (s.breakerCooldown <= 0 && !breakerReadyVisual) {
        setBreakerReadyVisual(true);
      }
    }
    if (s.broadcastTimer > 0) {
      s.broadcastTimer = Math.max(0, s.broadcastTimer - dt);
      if (s.broadcastTimer <= 0 && isBroadcastingVisual) {
        setIsBroadcastingVisual(false);
      }
    }
    if (s.micCooldown > 0) {
      s.micCooldown = Math.max(0, s.micCooldown - dt);
      if (s.micCooldown <= 0 && !micReadyVisual) {
        setMicReadyVisual(true);
      }
    }
    if (s.ductCooldown > 0) {
      s.ductCooldown = Math.max(0, s.ductCooldown - dt);
      if (s.ductCooldown <= 0 && !ductReadyVisual) {
        setDuctReadyVisual(true);
      }
    }
    if (s.tunnelCooldown > 0) {
      s.tunnelCooldown = Math.max(0, s.tunnelCooldown - dt);
    }

    // Coffee Break Gossip Cycle (guards gather near breakSpotPos to spill juicy secrets!)
    if (s.coffeeTimer > 0) {
      s.coffeeTimer = Math.max(0, s.coffeeTimer - dt);
      if (s.coffeeTimer <= 0 && coffeeBreakVisual) {
        setCoffeeBreakVisual(false);
      }
    } else if (s.launchTimer <= 0) {
      s.coffeeCooldown -= dt;
      if (s.coffeeCooldown <= 0) {
        s.coffeeCooldown = 26.0;
        s.coffeeTimer = 13.0;
        s.coffeeEavesdropped = false;
        setCoffeeBreakVisual(true);
        const breakNpc = npcsRef.current.find(
          (n) =>
            (n.spec.role === 'guard' ||
              n.spec.role === 'warden' ||
              n.spec.role === 'director') &&
            n.mood === 'patrol',
        );
        if (breakNpc) {
          breakNpc.mood = 'lured';
          breakNpc.lureTargetX = stage.breakSpotPos[0];
          breakNpc.lureTargetZ = stage.breakSpotPos[1];
          spawnDialogue(
            stage.breakSpotPos[0],
            2.9,
            stage.breakSpotPos[1],
            '「ふぅ☕ 所長には内緒だけど、実は…」',
            '"*sip* ☕ Don’t tell the Director, but..."',
            'bg-amber-100 text-stone-950 border-pink-400',
          );
        }
      }
    }
    if (s.wantedLevel > 0) {
      s.wantedDecayTimer += dt;
      if (s.wantedDecayTimer >= 22) {
        s.wantedDecayTimer = 0;
        s.wantedLevel = Math.max(0, s.wantedLevel - 1);
      }
    }

    if (s.happeningTimer > 0) {
      s.happeningTimer = Math.max(0, s.happeningTimer - dt);
      if (s.happeningTimer <= 0) {
        s.activeHappening = '';
        s.vipBonusActive = false;
      }
    } else if (s.launchTimer <= 0) {
      s.happeningCooldown -= dt;
      if (s.happeningCooldown <= 0) {
        s.happeningCooldown = 34.0;
        const pick = Math.floor(Math.random() * 3);
        if (pick === 0) {
          s.happeningTimer = 11.0;
          s.activeHappening = isEn
            ? '📣 SURPRISE ROLL CALL!'
            : '📣 突発・抜き打ち点呼！';
          let slot = 0;
          for (const n of npcsRef.current) {
            if (
              n.mood === 'patrol' ||
              n.mood === 'suspicious' ||
              n.mood === 'lured'
            ) {
              n.mood = 'lured';
              n.lureTargetX = -4.5 + (slot % 5) * 2.25;
              n.lureTargetZ = stage.micRallyPos[1];
              slot++;
            }
          }
          gameAudio.playPowerupChime();
          s.lastHeadline = isEn
            ? '[HAPPENING 📣] Surprise Roll Call! Everyone is lining up in the middle!'
            : '【突発ハプニング📣】抜き打ち点呼発生！全員が一列に整列中、絶好のチャンス！';
          s.lastHeadlineTone = 'bribe';
        } else if (pick === 1) {
          s.happeningTimer = 9.5;
          s.blackoutTimer = Math.max(s.blackoutTimer, 9.5);
          setIsBlackoutVisual(true);
          onBlackoutVisualChange(true);
          s.activeHappening = isEn
            ? '⛈️ THUNDER BLACKOUT!'
            : '⛈️ 雷雨の突発停電！';
          s.shakeTimer = 0.25;
          gameAudio.playLevelUpStinger();
          s.lastHeadline = isEn
            ? '[HAPPENING ⛈️] Thunderstorm cut the power! 9.5s Blackout Romance Bonus!'
            : '【突発ハプニング⛈️】雷雨で自動停電発生！監視カメラ停止＆ロマンス得点+35%！';
          s.lastHeadlineTone = 'blackout';
        } else {
          s.happeningTimer = 12.0;
          s.vipBonusActive = true;
          s.activeHappening = isEn
            ? '✨ VIP PRESS RUSH (+25%)'
            : '✨ VIP視察ラッシュ(+25%)';
          let refreshed = false;
          for (const pk of pickupsRef.current) {
            if (pk.collected) {
              pk.collected = false;
              refreshed = true;
            }
          }
          if (refreshed) {
            setPickupsState(pickupsRef.current.map((p) => ({...p})));
          }
          gameAudio.playVictoryFanfare();
          s.lastHeadline = isEn
            ? '[HAPPENING ✨] VIP Press arrived! All pickups restocked & +25% Scoop Bonus!'
            : '【突発ハプニング✨】VIP視察団が来訪！アイテム全復活＆全スクープ+25%！';
          s.lastHeadlineTone = 'goal';
        }
      }
    }
    if (s.disguiseTimer > 0) {
      s.disguiseTimer = Math.max(0, s.disguiseTimer - dt);
      if (s.disguiseTimer <= 0 && s.disguiseRank !== 0) {
        s.disguiseRank = 0;
        setDisguiseRankVisual(0);
      }
    }
    if (s.batonTimer > 0) {
      s.batonTimer = Math.max(0, s.batonTimer - dt);
      if (s.batonTimer <= 0 && hasBatonVisual) setHasBatonVisual(false);
    }
    if (s.speedBoostTimer > 0)
      s.speedBoostTimer = Math.max(0, s.speedBoostTimer - dt);

    // Edge-triggered actions
    const ambushTapCount = touch.taps.ambush ?? 0;
    const romanceTapCount = touch.taps.romance ?? 0;
    const ambushTriggered =
      (actions.ambush && !s.prevAmbushKey) || ambushTapCount > 0;
    const romanceTriggered =
      (actions.romance && !s.prevRomanceKey) || romanceTapCount > 0;
    const cycleTriggered = Boolean(actions.cycleGadget && !s.prevCycleKey);
    const letterCycleTriggered = Boolean(
      actions.cycleLetter && !s.prevLetterKey,
    );
    const camCycleTriggered = Boolean(actions.cycleCamera && !s.prevCamKey);
    s.prevAmbushKey = actions.ambush;
    s.prevRomanceKey = actions.romance;
    s.prevCycleKey = Boolean(actions.cycleGadget);
    s.prevLetterKey = Boolean(actions.cycleLetter);
    s.prevCamKey = Boolean(actions.cycleCamera);
    if (ambushTapCount > 0) touch.taps.ambush = 0;
    if (romanceTapCount > 0) touch.taps.romance = 0;
    if (cycleTriggered) onCycleGadget();
    if (letterCycleTriggered) onCycleLetter();
    if (camCycleTriggered) onCycleCamera();

    // 5. Locker Hiding & Movement
    const isSneaking = Boolean(actions.sneak || touch.held.sneak);
    if (isSneaking !== isSneakingVisual) setIsSneakingVisual(isSneaking);

    let consumedAmbushForHide = false;
    if (s.isHiding) {
      s.hideTimer += dt;
      s.vx = 0;
      s.vz = 0;
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      pVisual.visible = false;
      if (ambushTriggered || (s.hideTimer > 0.35 && rawMag > 0.65)) {
        s.isHiding = false;
        s.hideTimer = 0;
        s.hideWallId = null;
        consumedAmbushForHide = true;
        setActiveHideWallId(null);
        setActiveHidePos(null);
        body.setTranslation(
          toVec3({x: s.hideReturnX, y: 0.1, z: s.hideReturnZ}),
          true,
        );
        pVisual.visible = true;
        gameAudio.playCrispClick();
        spawnBurst(s.hideReturnX, 1.0, s.hideReturnZ, '#38bdf8', 8);
      }
    }

    let isMakingFootstepNoise = false;
    if (!s.isHiding) {
      const outfitSpeedBonus = outfitRef.current === 'gold_suit' ? 1.16 : 1.0;
      const dirSpeedBonus = activeDirective === 'speed_blitz' ? 1.32 : 1.0;
      const baseSpeed =
        getConfig('playerSpeed') *
        outfitSpeedBonus *
        dirSpeedBonus *
        (s.speedBoostTimer > 0 ? 1.24 : 1.0);
      const sneakBonus = 1 + upgradesRef.current.sneak_shoes * 0.12;
      const speed = s.inCardboardBox
        ? baseSpeed * 0.56
        : isSneaking
          ? baseSpeed * getConfig('sneakSpeedRatio') * sneakBonus
          : baseSpeed;
      const smoothRate =
        rawMag > 0.05 ? getConfig('moveSmoothRate') : getConfig('moveReturnRate');
      s.vx = approach(s.vx, rawX * speed, smoothRate, dt);
      s.vz = approach(s.vz, rawZ * speed, smoothRate, dt);

      const curSpeed = Math.hypot(s.vx, s.vz);
      isMakingFootstepNoise = !isSneaking && !s.inCardboardBox && curSpeed > 4.6;
      if (curSpeed > 0.25) {
        const targetRotY = Math.atan2(s.vx, s.vz) + Math.PI;
        const turn =
          THREE.MathUtils.euclideanModulo(
            targetRotY - s.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        const maxTurn = PLAYER_TURN_RATE * dt;
        s.rotY += THREE.MathUtils.clamp(turn, -maxTurn, maxTurn);
      }

      const curVel = body.linvel();
      body.setLinvel(toVec3({x: s.vx, y: curVel.y, z: s.vz}), true);
      const tPos = body.translation();
      s.px = tPos.x;
      s.pz = tPos.z;

      // Pushable 3D Meal Cart Barricade Physics!
      const cdx = s.cartX - s.px;
      const cdz = s.cartZ - s.pz;
      const cDist = Math.hypot(cdx, cdz);
      if (cDist < 1.55 && cDist > 0.01 && curSpeed > 0.3) {
        const pushNx = cdx / cDist;
        const pushNz = cdz / cDist;
        const nextCartX = THREE.MathUtils.clamp(
          s.cartX + pushNx * curSpeed * 0.85 * dt,
          -stage.arenaHalfSize + 1.5,
          stage.arenaHalfSize - 1.5,
        );
        const nextCartZ = THREE.MathUtils.clamp(
          s.cartZ + pushNz * curSpeed * 0.85 * dt,
          -stage.arenaHalfSize + 1.5,
          stage.arenaHalfSize - 1.5,
        );
        if (!isBlockedByWalls(nextCartX, nextCartZ, stage.walls, 0.95)) {
          s.cartX = nextCartX;
          s.cartZ = nextCartZ;
        }
      }
      if (cartGroupRef.current) {
        cartGroupRef.current.position.set(s.cartX, 0, s.cartZ);
      }

      pVisual.rotation.y = s.rotY;
      const targetScaleY = isSneaking ? 0.78 : 1.0;
      pVisual.scale.y = THREE.MathUtils.lerp(
        pVisual.scale.y,
        targetScaleY,
        Math.min(1, dt * 12),
      );
      pVisual.visible =
        s.invulnTimer <= 0 || Math.floor(s.invulnTimer * 14) % 2 === 0;

      const desiredAnim: 'idle' | 'walk' | 'run' | 'action' =
        s.actionAnimTimer > 0
          ? 'action'
          : curSpeed > baseSpeed * 0.72 && !isSneaking
            ? 'run'
            : curSpeed > 0.35
              ? 'walk'
              : 'idle';
      if (desiredAnim !== playerAnim) setPlayerAnim(desiredAnim);
    }

    if (stealthRingRef.current) {
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 4) * 0.06;
      stealthRingRef.current.scale.set(pulse, pulse, 1);
    }

    if (soundRippleRef.current && soundRippleMatRef.current) {
      if (isMakingFootstepNoise) {
        s.ripplePhase = (s.ripplePhase + dt * 2.1) % 1.0;
        const rScale = 0.75 + s.ripplePhase * 3.8;
        soundRippleRef.current.visible = true;
        soundRippleRef.current.position.set(s.px, 0.05, s.pz);
        soundRippleRef.current.scale.set(rScale, rScale, 1);
        soundRippleMatRef.current.opacity = (1 - s.ripplePhase) * 0.55;
      } else {
        soundRippleRef.current.visible = false;
      }
    }

    // 3D Postbox Guide Arrow
    if (postArrowRef.current) {
      postArrowRef.current.visible = s.mailboxUnlocked && !s.isHiding;
      if (s.mailboxUnlocked && !s.isHiding) {
        const mdx = stage.mailboxPos[0] - s.px;
        const mdz = stage.mailboxPos[1] - s.pz;
        const arrowAngle = Math.atan2(mdx, mdz) + Math.PI;
        const bob = Math.sin(clock.getElapsedTime() * 6) * 0.08;
        postArrowRef.current.position.set(s.px, 0.28 + bob, s.pz);
        postArrowRef.current.rotation.y = arrowAngle;
      }
    }

    // 6. Pickups (auto-respawn in Free Chaos Mode!)
    let pickupChanged = false;
    if (playMode === 'free_chaos') {
      for (let i = 0; i < pickupsRef.current.length; i++) {
        const pk = pickupsRef.current[i];
        if (!pk.collected) continue;
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.collected = false;
          pickupChanged = true;
        }
      }
    }
    if (!s.isHiding) {
      const pickupRadius = extraAssist ? 1.7 : 1.35;
      for (let i = 0; i < pickupsRef.current.length; i++) {
        const pk = pickupsRef.current[i];
        if (pk.collected) continue;
        if (Math.hypot(pk.x - s.px, pk.z - s.pz) < pickupRadius) {
          pk.collected = true;
          pk.respawnTimer = 14.0;
          pickupChanged = true;
          gameAudio.playCoinPickup();
          if (pk.kind === 'snack') {
            s.snacks += 1;
            spawnBurst(pk.x, 0.8, pk.z, '#facc15', 10);
            awardScoop(
              60,
              '【差し入れ】極上お菓子ゲット！買収・おびき寄せ・番犬懐柔に使えるぞ',
              '[SNACK] Got luxury treats! Bribe guards, lure crowds, or tame K9s!',
              'bribe',
              {countsCombo: false, popupPos: [pk.x, 1.5, pk.z], popupSuffix: '🍪'},
            );
          } else if (pk.kind === 'rose') {
            s.roses += 1;
            spawnBurst(pk.x, 0.9, pk.z, '#f43f5e', 14);
            awardScoop(
              80,
              '【バラの花束🌹】周囲の2人を一発で同時メロメロ＆即密会にできるぞ♡',
              '[ROSE BOUQUET 🌹] Instant AoE double-charm for immediate Rendezvous ♡',
              'romance',
              {countsCombo: false, popupPos: [pk.x, 1.6, pk.z], popupSuffix: '🌹'},
            );
          } else if (pk.kind === 'banana') {
            s.bananas += 1;
            spawnBurst(pk.x, 0.8, pk.z, '#fde047', 12);
            awardScoop(
              70,
              '【バナナの皮🍌】空き地でE/Kを押して設置！追っ手やライバルを大転倒させろ！',
              '[BANANA PEEL 🍌] Drop in open space with E/K to trip chasing guards & rivals!',
              'bribe',
              {countsCombo: false, popupPos: [pk.x, 1.6, pk.z], popupSuffix: '🍌'},
            );
          } else {
            s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
            spawnBurst(pk.x, 0.8, pk.z, '#f472b6', 12);
            const clueReady = s.safeClues >= s.safeCluesNeeded && !s.safeOpened;
            awardScoop(
              90,
              clueReady
                ? '【暗証番号コンプ🔓】所長の秘密金庫が開錠可能になったぞ！金庫へ急げ！'
                : `【極秘メモ＆暗証番号】金庫のヒント入手 (${s.safeClues}/${s.safeCluesNeeded})♡`,
              clueReady
                ? '[SAFE CODE READY 🔓] Crack the Warden’s Secret Safe for a massive scoop!'
                : `[SECRET NOTE] Found Safe Code Clue (${s.safeClues}/${s.safeCluesNeeded}) ♡`,
              'romance',
              {countsCombo: false, popupPos: [pk.x, 1.5, pk.z], popupSuffix: '🔐'},
            );
          }
        }
      }
    }
    if (pickupChanged) {
      setPickupsState(pickupsRef.current.map((p) => ({...p})));
    }

    // 7. Proximity Checks: NPC, Dog, Power Breaker, Air Vent Duct, Hide Locker & Live Paparazzi Snap!
    const outfitRangeBonus =
      outfitRef.current === 'legend_paparazzi' ? 1.25 : 1.0;
    const effectiveRange =
      getConfig('actionRange') *
      outfitRangeBonus *
      (extraAssist ? 1.25 : 1.0) *
      (usingTouch ? 1.12 : 1.0);
    let nearestNpc: RuntimeNpc | null = null;
    let nearestDist = effectiveRange;

    if (!s.isHiding) {
      for (let i = 0; i < npcsRef.current.length; i++) {
        const npc = npcsRef.current[i];
        if (npc.mood === 'stunned') continue;
        const dist = Math.hypot(npc.x - s.px, npc.z - s.pz);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestNpc = npc;
        }
      }
    }

    let nearestDog: RuntimeDog | null = null;
    let nearestDogDist = effectiveRange + 0.4;
    if (!s.isHiding) {
      for (let i = 0; i < dogsRef.current.length; i++) {
        const dog = dogsRef.current[i];
        if (dog.mood === 'tamed') continue;
        const d = Math.hypot(dog.x - s.px, dog.z - s.pz);
        if (d < nearestDogDist) {
          nearestDogDist = d;
          nearestDog = dog;
        }
      }
    }

    const breakerDist = Math.hypot(
      stage.breakerPos[0] - s.px,
      stage.breakerPos[1] - s.pz,
    );
    const isNearBreaker =
      !s.isHiding && s.breakerCooldown <= 0 && breakerDist < 2.35;
    if (isNearBreaker !== nearBreakerVisual) setNearBreakerVisual(isNearBreaker);

    const micDist = Math.hypot(
      stage.micPos[0] - s.px,
      stage.micPos[1] - s.pz,
    );
    const isNearMic = !s.isHiding && s.micCooldown <= 0 && micDist < 2.35;
    if (isNearMic !== nearMicVisual) setNearMicVisual(isNearMic);

    const safeDist = Math.hypot(
      stage.safePos[0] - s.px,
      stage.safePos[1] - s.pz,
    );
    const isNearSafe =
      !s.isHiding &&
      !s.safeOpened &&
      s.safeClues >= s.safeCluesNeeded &&
      safeDist < 2.35;
    if (isNearSafe !== nearSafeVisual) setNearSafeVisual(isNearSafe);

    const boxDist = Math.hypot(s.boxX - s.px, s.boxZ - s.pz);
    const isNearBox = !s.isHiding && !s.inCardboardBox && boxDist < 1.9;
    if (isNearBox !== nearBoxVisual) setNearBoxVisual(isNearBox);

    const tunnelDist = Math.hypot(
      stage.tunnelPos[0] - s.px,
      stage.tunnelPos[1] - s.pz,
    );
    const isNearTunnel =
      !s.isHiding && s.tunnelCooldown <= 0 && tunnelDist < 2.15;
    if (isNearTunnel !== nearTunnelVisual) setNearTunnelVisual(isNearTunnel);

    const breakDist = Math.hypot(
      stage.breakSpotPos[0] - s.px,
      stage.breakSpotPos[1] - s.pz,
    );
    const isNearEavesdrop =
      s.coffeeTimer > 0 && !s.coffeeEavesdropped && breakDist < 5.0;
    if (isNearEavesdrop !== nearEavesdropVisual) {
      setNearEavesdropVisual(isNearEavesdrop);
    }

    let nearDuctIdx = -1;
    if (!s.isHiding && s.ductCooldown <= 0) {
      for (let di = 0; di < stage.ducts.length; di++) {
        const dp = stage.ducts[di];
        if (Math.hypot(dp[0] - s.px, dp[1] - s.pz) < 2.05) {
          nearDuctIdx = di;
          break;
        }
      }
    }
    if (nearDuctIdx !== nearDuctIdxVisual) setNearDuctIdxVisual(nearDuctIdx);

    // Check for Live Paparazzi Best-Shot Drama Target within camera lens range!
    const camLv = upgradesRef.current.pro_camera;
    const snapRange = (8.6 + camLv * 1.4) * outfitRangeBonus;
    let liveSnapTargetNpc: RuntimeNpc | null = null;
    let liveSnapTargetDog: RuntimeDog | null = null;
    let liveSnapCardId: ScoopCardId | null = null;
    let liveSnapQuality = 0;
    let liveSnapLabel = '';

    if (!s.isHiding) {
      const pFwdX = -Math.sin(s.rotY);
      const pFwdZ = -Math.cos(s.rotY);
      let bestSnapScore = -1;

      for (let i = 0; i < npcsRef.current.length; i++) {
        const n = npcsRef.current[i];
        if (n.liveSnapped) continue;
        let candCard: ScoopCardId | null = null;
        if (n.mood === 'triangle') candCard = 'love_triangle';
        else if (n.mood === 'rendezvous') candCard = 'forbidden_rendezvous';
        else if (n.mood === 'scuffle') candCard = 'cellblock_brawl';
        else if (n.mood === 'salute') candCard = 'director_impersonator';
        else if (
          n.spec.role === 'director' &&
          (n.mood === 'charmed' || n.mood === 'bribed' || n.mood === 'stunned')
        ) {
          candCard = 'director_scandal';
        }
        if (!candCard) continue;
        const dx = n.x - s.px;
        const dz = n.z - s.pz;
        const dist = Math.hypot(dx, dz);
        if (dist < snapRange && dist > 0.3) {
          const aimDot = (dx * pFwdX + dz * pFwdZ) / dist;
          const quality = THREE.MathUtils.clamp(
            0.55 + Math.max(0, aimDot) * 0.45,
            0.55,
            1.0,
          );
          if (quality > bestSnapScore) {
            bestSnapScore = quality;
            liveSnapTargetNpc = n;
            liveSnapTargetDog = null;
            liveSnapCardId = candCard;
            liveSnapQuality = quality;
            liveSnapLabel = npcName(n.spec, langRef.current);
          }
        }
      }

      for (let i = 0; i < dogsRef.current.length; i++) {
        const d = dogsRef.current[i];
        if (d.liveSnapped || d.mood !== 'tamed') continue;
        const dx = d.x - s.px;
        const dz = d.z - s.pz;
        const dist = Math.hypot(dx, dz);
        if (dist < snapRange && dist > 0.3) {
          const aimDot = (dx * pFwdX + dz * pFwdZ) / dist;
          const quality = THREE.MathUtils.clamp(
            0.55 + Math.max(0, aimDot) * 0.45,
            0.55,
            1.0,
          );
          if (quality > bestSnapScore) {
            bestSnapScore = quality;
            liveSnapTargetNpc = null;
            liveSnapTargetDog = d;
            liveSnapCardId = 'k9_sweetheart';
            liveSnapQuality = quality;
            liveSnapLabel = dogName(d.spec, langRef.current);
          }
        }
      }
    }

    let nearestHideWall: WallBox | null = null;
    let nearestHideDist = 1.85;
    if (!s.isHiding) {
      for (let i = 0; i < hideableWalls.length; i++) {
        const hw = hideableWalls[i];
        const d = distToWallSurface(s.px, s.pz, hw);
        if (d < nearestHideDist) {
          nearestHideDist = d;
          nearestHideWall = hw;
        }
      }
    }

    const nextTargetId = nearestNpc ? nearestNpc.spec.id : null;
    if (nextTargetId !== targetNpcId) setTargetNpcId(nextTargetId);

    const nextNearHideId = nearestHideWall ? nearestHideWall.id : null;
    if (nextNearHideId !== nearHideWallId) setNearHideWallId(nextNearHideId);

    // 8. Handle Ambush / Power Breaker / Vent Duct Warp / Locker Hide
    let moodsDirty = false;
    let dogsDirty = false;

    if (ambushTriggered && !consumedAmbushForHide && !s.isHiding) {
      if (nearestNpc) {
        const npc = nearestNpc;
        const nName = npcName(npc.spec, langRef.current);
        if (usingTouch) {
          s.rotY = Math.atan2(npc.x - s.px, npc.z - s.pz) + Math.PI;
        }
        const npcFwdX = -Math.sin(npc.rotY);
        const npcFwdZ = -Math.cos(npc.rotY);
        const dirToPlayerX = (s.px - npc.x) / Math.max(0.001, nearestDist);
        const dirToPlayerZ = (s.pz - npc.z) / Math.max(0.001, nearestDist);
        const frontDot = npcFwdX * dirToPlayerX + npcFwdZ * dirToPlayerZ;
        const canAmbush =
          frontDot < 0.48 ||
          npc.mood !== 'alert' ||
          s.batonTimer > 0 ||
          npc.spec.role === 'informant' ||
          npc.spec.role === 'rival_paparazzi';

        if (canAmbush) {
          s.actionAnimTimer = 0.35;
          s.shakeTimer = 0.25;
          npc.mood = 'stunned';
          npc.partnerId = null;
          npc.moodTimer = extraAssist ? 14 : 11;
          npc.detectGauge = 0;
          moodsDirty = true;
          s.ambushCount += 1;
          onCareerDelta({totalAmbushes: 1});

          gameAudio.playMeleePunch();
          spawnBurst(npc.x, 1.5, npc.z, '#facc15', 18);

          let pts = getConfig('ambushPoints');
          let alignDelta = -18;
          let tone: ScoopTone = 'ambush';
          let unlockedCard: ScoopCardId | undefined = undefined;

          if (npc.spec.role === 'director') {
            pts += 260;
            alignDelta = -32;
            s.directorHit = true;
            unlockedCard = 'director_scandal';
          } else if (npc.spec.role === 'rival_paparazzi') {
            pts += 150;
            alignDelta = +14;
            tone = 'justice';
            unlockedCard = 'rival_paparazzi_ko';
            onRelationEvent(isEn ? 'You' : 'あなた', nName, 'rival');
          } else if (npc.spec.role === 'warden') {
            pts += 120;
            alignDelta = -26;
          } else if (npc.spec.role === 'boss_inmate') {
            pts += 90;
            alignDelta = +26;
            tone = 'justice';
            unlockedCard = 'justice_hero';
          }
          if (s.batonTimer > 0) pts += 40;

          let hJa =
            npc.spec.role === 'boss_inmate'
              ? `【正義の鉄槌】${npc.spec.name}を華麗に成敗！模範囚ヒーロー！`
              : npc.spec.role === 'rival_paparazzi'
                ? `【SR返り討ち】ライバル記者${npc.spec.name}を撃退＆プロ機材強奪！`
                : `【悪名スクープ】${npc.spec.name}を背後から不意打ち！`;
          let hEn =
            npc.spec.role === 'boss_inmate'
              ? `[HERO STRIKE] Knocked out ${npc.spec.nameEn}! Model Prisoner!`
              : npc.spec.role === 'rival_paparazzi'
                ? `[SR RIVAL KO] Out-snapped ${npc.spec.nameEn} & swiped pro gear!`
                : `[AMBUSH] Sneak-bonked ${npc.spec.nameEn} from behind!`;
          let majorFlash =
            npc.spec.role === 'director' ||
            npc.spec.role === 'warden' ||
            npc.spec.role === 'boss_inmate' ||
            npc.spec.role === 'rival_paparazzi';

          if (!npc.lootTaken) {
            npc.lootTaken = true;
            majorFlash = true;
            gameAudio.playPowerupChime();
            if (npc.spec.lootItem === 'director_badge') {
              s.disguiseRank = 2;
              s.disguiseTimer = 26;
              s.speedBoostTimer = 18;
              setDisguiseRankVisual(2);
              unlockedCard = 'director_scandal';
              hJa = `【👑所長なりすまし進化!!】${npc.spec.name}の黄金バッジを強奪！一般看守が敬礼するぞ!!`;
              hEn = `[👑DIRECTOR DISGUISE!!] Stole ${npc.spec.nameEn}’s Badge! Guards will SALUTE you!!`;
            } else if (npc.spec.lootItem === 'pro_lens') {
              s.speedBoostTimer = 16;
              pts += 80;
              hJa = `【SRライバル撃退!!】${npc.spec.name}の高級レンズを奪取！俊足＆大スクープ！`;
              hEn = `[SR PRO LENS] Swiped ${npc.spec.nameEn}’s camera gear! Speed UP!`;
            } else if (npc.spec.lootItem === 'cap') {
              if (s.disguiseRank < 2) {
                s.disguiseRank = 1;
                setDisguiseRankVisual(1);
              }
              s.disguiseTimer = Math.max(s.disguiseTimer, 18);
              unlockedCard = unlockedCard ?? 'phantom_heist';
              hJa = `【装備強奪】${npc.spec.name}から看守帽を奪って変装！`;
              hEn = `[GEAR HEIST] Snatched ${npc.spec.nameEn}’s Guard Cap for disguise!`;
            } else if (npc.spec.lootItem === 'baton') {
              s.batonTimer = 18;
              setHasBatonVisual(true);
              unlockedCard = unlockedCard ?? 'phantom_heist';
              hJa = `【装備強奪】${npc.spec.name}の警棒を奪取！正面突破可能！`;
              hEn = `[GEAR HEIST] Stole ${npc.spec.nameEn}’s Baton! Frontal bonks unlocked!`;
            } else if (npc.spec.lootItem === 'key') {
              s.speedBoostTimer = 15;
              pts += 60;
              hJa = `【正義の凱旋】${npc.spec.name}から秘密マスターキー回収！俊足UP！`;
              hEn = `[JUSTICE] Recovered Master Key from ${npc.spec.nameEn}! Speed UP!`;
            } else {
              s.snacks += 2;
              hJa = `【強奪】${npc.spec.name}から極上お菓子2個をゲット！`;
              hEn = `[STOLEN] Swiped 2 luxury snacks from ${npc.spec.nameEn}!`;
            }
          }
          awardScoop(pts, hJa, hEn, tone, {
            alignmentDelta: alignDelta,
            majorFlash,
            cardId: unlockedCard,
          });
          checkStageMissionComplete();
        } else {
          gameAudio.playErrorBuzz();
          s.lastHeadline = isEn
            ? `${nName} is facing you! Flank, vent-warp, hide, or toss a snack!`
            : `${nName}は正面警戒中！ロッカー潜伏・ダクトワープ・背後回りで隙を作れ！`;
          s.lastHeadlineTone = 'alert';
        }
      } else if (s.inCardboardBox) {
        s.inCardboardBox = false;
        s.boxX = s.px;
        s.boxZ = s.pz;
        setInBoxVisual(false);
        setBoxPosVisual([s.px, s.pz]);
        gameAudio.playCrispClick();
        spawnBurst(s.px, 0.7, s.pz, '#d97706', 8);
      } else if (isNearBox) {
        s.inCardboardBox = true;
        setInBoxVisual(true);
        gameAudio.playCrispClick();
        spawnBurst(s.px, 1.0, s.pz, '#fde68a', 12);
        s.lastHeadline = isEn
          ? '[STEALTH BOX 📦] Stand still to become 100% invisible! Move slowly to sneak!'
          : '【ダンボール潜入📦】静止中は完全無敵！動きながら隠密できるぞ！';
        s.lastHeadlineTone = 'justice';
      } else if (isNearTunnel) {
        if (s.tunnelDigs < 3) {
          s.tunnelDigs += 1;
          s.actionAnimTimer = 0.28;
          setTunnelDigsVisual(s.tunnelDigs);
          gameAudio.playSpoonDig();
          spawnBurst(stage.tunnelPos[0], 0.5, stage.tunnelPos[1], '#b47b44', 12);
          spawnPopup(
            stage.tunnelPos[0],
            1.9,
            stage.tunnelPos[1],
            s.tunnelDigs >= 3
              ? isEn
                ? '🕳️ TUNNEL OPEN!!'
                : '🕳️ 脱獄トンネル開通!!'
              : `🥄 ${s.tunnelDigs}/3`,
            'text-amber-100 bg-stone-900 border-amber-400',
          );
          if (s.tunnelDigs >= 3) {
            onCareerDelta({totalTunnelsDug: 1});
            awardScoop(
              160,
              '【🥄脱獄トンネル開通!!】スプーンで掘り抜いた極秘ショートカット完成！',
              '[🥄ESCAPE TUNNEL OPEN!!] Spoon-dug secret shortcut past the cameras!',
              'justice',
              {
                majorFlash: true,
                popupPos: [stage.tunnelPos[0], 2.3, stage.tunnelPos[1]],
                popupSuffix: '🕳️',
              },
            );
          }
        } else {
          // Dive through tunnel straight to northern exit!
          s.tunnelCooldown = 2.8;
          gameAudio.playSpoonDig();
          spawnBurst(s.px, 0.7, s.pz, '#34d399', 14);
          body.setTranslation(
            toVec3({
              x: stage.tunnelExitPos[0],
              y: 0.15,
              z: stage.tunnelExitPos[1],
            }),
            true,
          );
          body.setLinvel({x: 0, y: 0, z: 0}, true);
          s.px = stage.tunnelExitPos[0];
          s.pz = stage.tunnelExitPos[1];
          s.vx = 0;
          s.vz = 0;
          spawnBurst(s.px, 0.9, s.pz, '#34d399', 18);
          s.lastHeadline = isEn
            ? '[TUNNEL SHORTCUT 🕳️] Popped out behind the security perimeter!'
            : '【脱獄トンネル抜出🕳️】監視網をくぐり抜けて北側エリアへショートカット！';
          s.lastHeadlineTone = 'justice';
        }
      } else if (isNearSafe) {
        s.safeOpened = true;
        s.actionAnimTimer = 0.35;
        s.shakeTimer = 0.28;
        setSafeOpenedVisual(true);
        gameAudio.playVictoryFanfare();
        spawnBurst(stage.safePos[0], 1.7, stage.safePos[1], '#facc15', 28);
        spawnBurst(stage.safePos[0], 2.0, stage.safePos[1], '#f472b6', 18);
        const safeBonus = Math.round(stage.targetScoop * 0.48);
        awardScoop(
          safeBonus,
          '【秘密金庫開錠🔓】『所長の禁断スキャンダル極秘ファイル』を奪取!! 特大スクープ!!',
          '[SECRET SAFE CRACKED 🔓] Looted the Forbidden Scandal Dossier! Massive Scoop!!',
          'ambush',
          {
            alignmentDelta: -22,
            majorFlash: true,
            cardId: 'phantom_heist',
            popupPos: [stage.safePos[0], 2.5, stage.safePos[1]],
            popupSuffix: '🔓MEGA!',
          },
        );
      } else if (isNearBreaker) {
        s.blackoutTimer = 10.0;
        s.breakerCooldown = 26.0;
        s.actionAnimTimer = 0.3;
        s.shakeTimer = 0.25;
        setIsBlackoutVisual(true);
        setBreakerReadyVisual(false);
        onBlackoutVisualChange(true);
        gameAudio.playPowerupChime();
        spawnBurst(stage.breakerPos[0], 1.7, stage.breakerPos[1], '#f472b6', 24);
        awardScoop(
          140,
          '【停電発生】暗闇ロマンスタイム突入！監視カメラ停止＆視界半減＆+35%♡',
          '[BLACKOUT ROMANCE] Power cut! Cameras offline, half-vision & +35% scoops ♡',
          'blackout',
          {alignmentDelta: -10, majorFlash: true, cardId: 'blackout_kiss'},
        );
      } else if (isNearMic) {
        s.broadcastTimer = 11.0;
        s.micCooldown = 28.0;
        s.broadcastUsed = true;
        s.actionAnimTimer = 0.3;
        setIsBroadcastingVisual(true);
        setMicReadyVisual(false);
        gameAudio.playBroadcastChime();
        spawnBurst(stage.micPos[0], 1.8, stage.micPos[1], '#22d3ee', 26);

        for (let i = 0; i < npcsRef.current.length; i++) {
          const n = npcsRef.current[i];
          if (
            n.mood === 'stunned' ||
            n.mood === 'rendezvous' ||
            n.mood === 'triangle' ||
            n.mood === 'scuffle'
          ) {
            continue;
          }
          n.mood = 'lured';
          n.lureTargetX = stage.micRallyPos[0] + (Math.random() - 0.5) * 3.0;
          n.lureTargetZ = stage.micRallyPos[1] + (Math.random() - 0.5) * 3.0;
          n.detectGauge = 0;
          moodsDirty = true;
        }

        awardScoop(
          180,
          '【SR偽放送ジャック!!】「中央で限定プリン配布中！」全看守が一斉に大集合するぞ！',
          '[SR PA PRANK!!] "Free Pudding at Center!" Every guard is stampeding over!',
          'bribe',
          {
            alignmentDelta: -14,
            majorFlash: true,
            cardId: 'broadcast_prank',
            popupPos: [stage.micPos[0], 2.5, stage.micPos[1]],
            popupSuffix: '🎙️',
          },
        );
        checkStageMissionComplete();
      } else if (nearDuctIdx >= 0) {
        // Vent Duct Warp to opposite paired vent!
        const dest = stage.ducts[nearDuctIdx === 0 ? 1 : 0];
        s.ductCooldown = 3.2;
        setDuctReadyVisual(false);
        spawnBurst(s.px, 0.8, s.pz, '#2dd4bf', 14);
        body.setTranslation(toVec3({x: dest[0], y: 0.15, z: dest[1]}), true);
        body.setLinvel({x: 0, y: 0, z: 0}, true);
        s.px = dest[0];
        s.pz = dest[1];
        s.vx = 0;
        s.vz = 0;
        gameAudio.playConfirmSelect();
        spawnBurst(dest[0], 1.0, dest[1], '#2dd4bf', 18);
        s.lastHeadline = isEn
          ? '[VENT WARP] Teleported across the cellblock via air duct!'
          : '【通気口ワープ】ダクトを潜り抜けてフロア対角へ瞬間移動！';
        s.lastHeadlineTone = 'justice';
      } else if (nearestHideWall) {
        s.isHiding = true;
        s.hideTimer = 0;
        s.hideWallId = nearestHideWall.id;
        s.hideReturnX = s.px;
        s.hideReturnZ = s.pz;
        setActiveHideWallId(nearestHideWall.id);
        setActiveHidePos([
          nearestHideWall.x,
          nearestHideWall.h + 0.5,
          nearestHideWall.z,
        ]);
        body.setLinvel({x: 0, y: 0, z: 0}, true);
        pVisual.visible = false;
        gameAudio.playCrispClick();
        spawnBurst(s.px, 1.0, s.pz, '#38bdf8', 10);
        s.lastHeadline = isEn
          ? '[HIDING] Inside locker! Guards are losing your trail…'
          : '【隠密潜伏】ロッカーに隠れた！看守の警戒が急速に解除中…';
        s.lastHeadlineTone = 'justice';
      }
    }

    // Handle Live Paparazzi Snap / Active Gadget Priority / Romance / Bribe / Dog Tame
    if (romanceTriggered && !s.isHiding) {
      const gMode = activeGadgetRef.current;
      const forceDecoy = gMode === 'decoy' && s.decoys > 0;
      const forceBanana = gMode === 'banana' && s.bananas > 0;
      const forceSnackThrow = gMode === 'snack' && s.snacks > 0 && !nearestDog;
      const allowRose = s.roses > 0 && (gMode === 'rose' || gMode === 'auto');

      if (liveSnapCardId && (liveSnapTargetNpc || liveSnapTargetDog)) {
        s.actionAnimTimer = 0.25;
        s.shakeTimer = 0.16;
        s.bestShotCount += 1;
        if (liveSnapTargetNpc) {
          liveSnapTargetNpc.liveSnapped = true;
          for (const other of npcsRef.current) {
            if (
              other.mood === liveSnapTargetNpc.mood &&
              Math.hypot(
                other.x - liveSnapTargetNpc.x,
                other.z - liveSnapTargetNpc.z,
              ) < 5.5
            ) {
              other.liveSnapped = true;
            }
          }
          spawnBurst(liveSnapTargetNpc.x, 2.0, liveSnapTargetNpc.z, '#fef08a', 22);
        } else if (liveSnapTargetDog) {
          liveSnapTargetDog.liveSnapped = true;
          spawnBurst(liveSnapTargetDog.x, 1.3, liveSnapTargetDog.z, '#fef08a', 20);
        }
        const snapMult = liveSnapQuality >= 0.85 ? 1.5 : 1.25;
        const camPtsBonus = 1 + upgradesRef.current.pro_camera * 0.1;
        const baseSnapPts = Math.round(180 * snapMult * camPtsBonus);
        gameAudio.playCameraShutter();
        onCareerDelta({totalBestShots: 1});
        awardScoop(
          baseSnapPts,
          `【✨箔押し激写 ${snapMult}x!!】${liveSnapLabel}の決定的瞬間を完璧な構図で生撮影!!`,
          `[✨GOLD FOIL SHOT ${snapMult}x!!] Framed ${liveSnapLabel}’s scandal live on camera!!`,
          'romance',
          {
            majorFlash: true,
            cardId: liveSnapCardId,
            isFoil: true,
          },
        );
      } else if (isNearEavesdrop) {
        // SECRET COFFEE BREAK EAVESDROPPING SCOOP!
        s.coffeeEavesdropped = true;
        s.coffeeTimer = 0;
        setCoffeeBreakVisual(false);
        s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
        gameAudio.playCameraShutter();
        onCareerDelta({totalEavesdrops: 1});
        spawnBurst(
          stage.breakSpotPos[0],
          1.8,
          stage.breakSpotPos[1],
          '#f472b6',
          18,
        );
        spawnDialogue(
          stage.breakSpotPos[0],
          3.0,
          stage.breakSpotPos[1],
          '「えっ今の愚痴と恋バナ全部聞かれた!?」',
          '"WAIT—DID SOMEONE JUST RECORD OUR GOSSIP?!"',
          'bg-pink-100 text-rose-950 border-pink-500',
        );
        awardScoop(
          240,
          '【👂極秘盗み聞きスクープ】休憩中の看守の毒舌＆恋バナ＋金庫の暗証番号を入手!!',
          '[👂COFFEE EAVESDROP] Recorded secret guard gossip + Safe Code clue!!',
          'romance',
          {
            majorFlash: true,
            popupPos: [stage.breakSpotPos[0], 2.5, stage.breakSpotPos[1]],
            popupSuffix: '☕👂',
          },
        );
      } else if (forceDecoy) {
        s.decoys -= 1;
        s.actionAnimTimer = 0.28;
        const dX = THREE.MathUtils.clamp(
          s.px - Math.sin(s.rotY) * 1.3,
          -stage.arenaHalfSize + 1.2,
          stage.arenaHalfSize - 1.2,
        );
        const dZ = THREE.MathUtils.clamp(
          s.pz - Math.cos(s.rotY) * 1.3,
          -stage.arenaHalfSize + 1.2,
          stage.arenaHalfSize - 1.2,
        );
        decoysRef.current.push({
          id: s.nextLureId++,
          x: dX,
          z: dZ,
          rotY: s.rotY,
          timer: 14.0,
        });
        setDecoysVisual([...decoysRef.current]);
        gameAudio.playConfirmSelect();
        spawnBurst(dX, 1.2, dZ, '#38bdf8', 14);
        spawnPopup(
          dX,
          2.2,
          dZ,
          isEn ? '🧍 DECOY SET!' : '🧍 おとり設置！',
          'text-sky-100 bg-indigo-950/90 border-sky-300',
        );
        s.lastHeadline = isEn
          ? '[DECOY MANNEQUIN 🧍] Guards will rush over & chat with your fake dummy!'
          : '【偽マネキン設置🧍】看守が本物と勘違いして話しかけに来るぞ！';
        s.lastHeadlineTone = 'justice';
      } else if (forceBanana) {
        s.bananas -= 1;
        s.actionAnimTimer = 0.25;
        bananaTrapsRef.current.push({
          id: s.nextLureId++,
          x: s.px,
          z: s.pz,
          timer: 25.0,
        });
        setBananaTrapsVisual([...bananaTrapsRef.current]);
        gameAudio.playCrispClick();
        spawnBurst(s.px, 0.4, s.pz, '#fde047', 10);
        spawnPopup(
          s.px,
          2.0,
          s.pz,
          isEn ? '🍌 TRAP SET!' : '🍌 バナナ設置！',
          'text-yellow-100 bg-amber-900/90 border-yellow-300',
        );
        s.lastHeadline = isEn
          ? '[BANANA TRAP 🍌] Dropped a slippery peel right here!'
          : '【バナナの皮設置🍌】追ってくる看守やライバルをコミカルに大転倒させろ！';
        s.lastHeadlineTone = 'bribe';
      } else if (forceSnackThrow) {
        s.snacks -= 1;
        s.lureCount += 1;
        s.actionAnimTimer = 0.28;
        const fwdX = -Math.sin(s.rotY);
        const fwdZ = -Math.cos(s.rotY);
        let targetX = THREE.MathUtils.clamp(
          s.px + fwdX * 4.2,
          -stage.arenaHalfSize + 1.4,
          stage.arenaHalfSize - 1.4,
        );
        let targetZ = THREE.MathUtils.clamp(
          s.pz + fwdZ * 4.2,
          -stage.arenaHalfSize + 1.4,
          stage.arenaHalfSize - 1.4,
        );
        if (isBlockedByWalls(targetX, targetZ, stage.walls, 0.45)) {
          targetX = s.px + fwdX * 1.8;
          targetZ = s.pz + fwdZ * 1.8;
        }
        luresRef.current.push({
          id: s.nextLureId++,
          x: targetX,
          z: targetZ,
          timer: 8.5,
        });
        setLuresVisual([...luresRef.current]);
        gameAudio.playCoinPickup();
        spawnBurst(targetX, 0.6, targetZ, '#fde047', 12);
        s.lastHeadline = isEn
          ? '[SNACK LURE] Tossed a treat! Nearby guards & K9s are rushing over!'
          : '【おびき寄せ】お菓子を投げた！近くの看守や番犬が集まってくるぞ！';
        s.lastHeadlineTone = 'bribe';
      } else if (nearestDog && s.snacks > 0) {
        s.snacks -= 1;
        s.dogTameCount += 1;
        s.actionAnimTimer = 0.3;
        nearestDog.mood = 'tamed';
        nearestDog.moodTimer = 20;
        nearestDog.detectGauge = 0;
        dogsDirty = true;
        gameAudio.playConfirmSelect();
        spawnBurst(nearestDog.x, 1.1, nearestDog.z, '#f472b6', 18);
        onAffinityGain('k9');
        awardScoop(
          160,
          `【SRほっこりスクープ】${nearestDog.spec.name}がお菓子でデレデレに懐いた♡`,
          `[SR PUPPY SCOOP] ${nearestDog.spec.nameEn} fell in love with your snack ♡`,
          'romance',
          {alignmentDelta: +12, majorFlash: true, cardId: 'k9_sweetheart'},
        );
        checkStageMissionComplete();
      } else if (
        nearestNpc &&
        allowRose &&
        nearestNpc.spec.role !== 'informant'
      ) {
        s.roses -= 1;
        s.actionAnimTimer = 0.35;
        const roseTargets: RuntimeNpc[] = [nearestNpc];
        for (const cand of npcsRef.current) {
          if (
            cand.spec.id === nearestNpc.spec.id ||
            cand.mood === 'stunned' ||
            cand.spec.role === 'informant'
          ) {
            continue;
          }
          if (Math.hypot(cand.x - s.px, cand.z - s.pz) < 7.8) {
            roseTargets.push(cand);
            if (roseTargets.length >= 2) break;
          }
        }
        gameAudio.playLevelUpStinger();
        for (const rt of roseTargets) {
          rt.detectGauge = 0;
          rt.liveSnapped = false;
          spawnBurst(rt.x, 1.8, rt.z, '#f43f5e', 18);
        }
        moodsDirty = true;
        s.romanceCount += roseTargets.length;
        if (nearestNpc.spec.role === 'boss_inmate') {
          nearestNpc.mood = 'bodyguard';
          nearestNpc.moodTimer = 36;
          nearestNpc.detectGauge = 0;
          s.bodyguardName = npcName(nearestNpc.spec, langRef.current);
          onAffinityGain('boss_inmate');
          spawnDialogue(
            nearestNpc.x,
            3.0,
            nearestNpc.z,
            '「バラとは粋だぜ！俺が看守をブッ飛ばしてやる💪」',
            '"Roses?! Count me in—I’ll tackle any guard for ya 💪"',
            'bg-orange-100 text-stone-950 border-orange-500',
          );
          awardScoop(
            260,
            `【💪最強用心棒スカウト!!】${nearestNpc.spec.name}がバラに感動し用心棒共犯者に！追っ手を体当たり撃退！`,
            `[💪BODYGUARD JOINED!!] ${nearestNpc.spec.nameEn} melted for your roses & now tackles chasing guards!`,
            'justice',
            {
              alignmentDelta: +18,
              majorFlash: true,
              popupPos: [nearestNpc.x, 2.5, nearestNpc.z],
              popupSuffix: '💪GUARD!',
            },
          );
        } else if (roseTargets.length >= 2) {
          const [a, b] = roseTargets;
          a.mood = 'rendezvous';
          b.mood = 'rendezvous';
          a.partnerId = b.spec.id;
          b.partnerId = a.spec.id;
          a.coupleAwarded = true;
          b.coupleAwarded = true;
          a.moodTimer = 20;
          b.moodTimer = 20;
          s.coupleCount += 1;
          const isDestined =
            (a.spec.id === destinedPair.idA && b.spec.id === destinedPair.idB) ||
            (a.spec.id === destinedPair.idB && b.spec.id === destinedPair.idA);
          if (isDestined) s.destinedPairDone = true;
          onRelationEvent(
            npcName(a.spec, langRef.current),
            npcName(b.spec, langRef.current),
            'love',
          );
          awardScoop(
            isDestined ? 640 : 340,
            isDestined
              ? `【🌹💘運命ペア2倍!!】バラの花束で${a.spec.name}×${b.spec.name}が一瞬で禁断密会♡!!`
              : `【🌹バラの花束マジック】${a.spec.name}×${b.spec.name}を2人同時メロメロ＆即密会♡!!`,
            isDestined
              ? `[🌹💘DESTINED PAIR 2x!!] Roses sparked ${a.spec.nameEn} x ${b.spec.nameEn} instant Rendezvous ♡!!`
              : `[🌹ROSE MAGIC] Double-charmed ${a.spec.nameEn} x ${b.spec.nameEn} into instant Rendezvous ♡!!`,
            'romance',
            {
              alignmentDelta: +20,
              majorFlash: true,
              cardId: 'forbidden_rendezvous',
              popupPos: [(a.x + b.x) * 0.5, 2.6, (a.z + b.z) * 0.5],
              popupSuffix: isDestined ? '🌹💘2x!' : '🌹♡',
            },
          );
          checkStageMissionComplete();
        } else {
          nearestNpc.mood = 'charmed';
          nearestNpc.moodTimer = 22;
          awardScoop(
            220,
            `【🌹バラの花束】${nearestNpc.spec.name}が一瞬で骨抜きメロメロに♡`,
            `[🌹ROSES] ${nearestNpc.spec.nameEn} completely melted over your bouquet ♡`,
            'romance',
            {
              alignmentDelta: +12,
              majorFlash: true,
              popupPos: [nearestNpc.x, 2.4, nearestNpc.z],
              popupSuffix: '🌹♡',
            },
          );
        }
      } else if (nearestNpc) {
        const npc = nearestNpc;
        s.actionAnimTimer = 0.32;
        if (usingTouch) {
          s.rotY = Math.atan2(npc.x - s.px, npc.z - s.pz) + Math.PI;
        }

        if (npc.spec.role === 'informant') {
          s.snacks += 2;
          s.safeClues = Math.min(s.safeCluesNeeded, s.safeClues + 1);
          s.romanceCount += 1;
          npc.mood = 'ally';
          npc.moodTimer = 38;
          s.allyName = npcName(npc.spec, langRef.current);
          moodsDirty = true;
          gameAudio.playLevelUpStinger();
          spawnBurst(npc.x, 1.6, npc.z, '#34d399', 18);
          onAffinityGain('informant');
          awardScoop(
            150,
            `【🤝共犯者スカウト!!】${npc.spec.name}が仲間に！お菓子2個＆金庫ヒント＋看守を自動陽動してくれるぞ！`,
            `[🤝ACCOMPLICE JOINED!!] ${npc.spec.nameEn} follows you & auto-distracts guards +2 Snacks & Safe Clue!`,
            'justice',
            {
              alignmentDelta: +14,
              popupPos: [npc.x, 2.4, npc.z],
              popupSuffix: '🤝ALLY!',
            },
          );
        } else if (
          (npc.spec.role === 'guard' ||
            npc.spec.role === 'warden' ||
            npc.spec.role === 'director') &&
          s.snacks > 0 &&
          (npc.mood === 'alert' ||
            npc.mood === 'suspicious' ||
            npc.mood === 'lured')
        ) {
          s.snacks -= 1;
          s.bribeCount += 1;
          npc.mood = 'bribed';
          npc.partnerId = null;
          npc.moodTimer = extraAssist ? 24 : 20;
          npc.detectGauge = 0;
          moodsDirty = true;
          gameAudio.playCoinPickup();
          spawnBurst(npc.x, 1.5, npc.z, '#facc15', 16);
          if (npc.spec.role === 'director') s.directorHit = true;
          awardScoop(
            210,
            `【買収発覚】${npc.spec.name}をお菓子で買収！ライバルへ陽動乱闘に向かうぞ★`,
            `[BRIBED] Paid off ${npc.spec.nameEn} with snacks! Diversion brawl incoming!`,
            'bribe',
            {
              alignmentDelta: -20,
              majorFlash: true,
              cardId:
                npc.spec.role === 'director' ? 'director_scandal' : undefined,
            },
          );
          checkStageMissionComplete();
        } else if (
          activeLetterRef.current === 'gossip' &&
          npc.spec.role !== 'rival_paparazzi'
        ) {
          // 📰 PROVOCATIVE GOSSIP TABLOID: sparks an instant brawl with the nearest rival NPC!
          npc.mood = 'bribed';
          npc.partnerId = null;
          npc.moodTimer = 18;
          npc.detectGauge = 0;
          moodsDirty = true;
          gameAudio.playConfirmSelect();
          spawnBurst(npc.x, 1.7, npc.z, '#f97316', 16);
          spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「あいつが陰口を!? 許さん!!」',
            '"THEY SAID WHAT?! FIGHT ME!!"',
            'bg-amber-100 text-stone-950 border-orange-500',
          );
          if (npc.spec.role === 'director') s.directorHit = true;
          awardScoop(
            180,
            `【📰挑発ゴシップ紙】${npc.spec.name}がゴシップに激昂！ライバルへ喧嘩を売りに行ったぞ！`,
            `[📰GOSSIP TABLOID] ${npc.spec.nameEn} fell for the rumor and marched to start a brawl!`,
            'bribe',
            {
              alignmentDelta: -12,
              majorFlash: true,
              popupPos: [npc.x, 2.4, npc.z],
              popupSuffix: '📰💥',
            },
          );
          checkStageMissionComplete();
        } else if (
          activeLetterRef.current === 'promo' &&
          (npc.spec.role === 'guard' ||
            npc.spec.role === 'warden' ||
            npc.spec.role === 'director')
        ) {
          // 📜 FAKE PROMOTION NOTICE: guard celebrates & runs away to rally point, abandoning their post!
          npc.mood = 'lured';
          npc.lureTargetX = stage.micRallyPos[0] + (Math.random() - 0.5) * 2.5;
          npc.lureTargetZ = stage.micRallyPos[1] + (Math.random() - 0.5) * 2.5;
          npc.moodTimer = 16;
          npc.detectGauge = 0;
          moodsDirty = true;
          gameAudio.playPowerupChime();
          spawnBurst(npc.x, 1.8, npc.z, '#38bdf8', 16);
          spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「やったー昇進だぁ!! 持ち場さよなら〜♪」',
            '"I GOT PROMOTED!! BYE POST!!"',
            'bg-sky-100 text-stone-950 border-sky-500',
          );
          if (npc.spec.role === 'director') s.directorHit = true;
          awardScoop(
            170,
            `【📜偽の昇進通知】${npc.spec.name}が大喜びで持ち場を放棄！今が突破チャンス！`,
            `[📜FAKE PROMOTION] ${npc.spec.nameEn} danced away from their post in joy!`,
            'justice',
            {
              alignmentDelta: +6,
              popupPos: [npc.x, 2.4, npc.z],
              popupSuffix: '📜✨',
            },
          );
          checkStageMissionComplete();
        } else {
          // 💌 SWEET LOVE LETTER (enhanced by Sweet Charm Mist upgrade!)
          const aromaExtra = upgradesRef.current.sweet_aroma * 3;
          onAffinityGain(npc.spec.role);
          if (npc.spec.role === 'boss_inmate' && s.snacks >= 2) {
            s.snacks -= 2;
            s.romanceCount += 1;
            npc.mood = 'bodyguard';
            npc.moodTimer = 36;
            npc.detectGauge = 0;
            s.bodyguardName = npcName(npc.spec, langRef.current);
            moodsDirty = true;
            gameAudio.playLevelUpStinger();
            spawnBurst(npc.x, 1.7, npc.z, '#fb923c', 20);
            spawnDialogue(
              npc.x,
              3.0,
              npc.z,
              '「恋文に極上お菓子2個!? 兄貴、一生ついて行きます💪」',
              '"Love letter AND 2 snacks?! I got your back, Boss 💪"',
              'bg-orange-100 text-stone-950 border-orange-500',
            );
            awardScoop(
              240,
              `【💪番長が用心棒に!!】${npc.spec.name}が共犯者加入！警戒看守を体当たりで吹き飛ばすぞ！`,
              `[💪BOSS BODYGUARD!!] ${npc.spec.nameEn} joined your crew to tackle alert guards!`,
              'justice',
              {
                alignmentDelta: +18,
                majorFlash: true,
                popupPos: [npc.x, 2.5, npc.z],
                popupSuffix: '💪GUARD!',
              },
            );
            checkStageMissionComplete();
            return;
          }

          s.romanceCount += 1;
          onCareerDelta({totalRomances: 1});
          npc.mood = 'charmed';
          npc.moodTimer = (extraAssist ? 22 : 18) + aromaExtra;
          npc.detectGauge = 0;
          moodsDirty = true;
          gameAudio.playConfirmSelect();
          spawnBurst(npc.x, 1.6, npc.z, '#f472b6', 16);
          spawnDialogue(
            npc.x,
            2.95,
            npc.z,
            '「ま、まさか私に恋文…!? ドキドキ♡」',
            '"A love letter... for ME?! ♡"',
          );

          let pts = getConfig('romancePoints');
          let unlockedCard: ScoopCardId | undefined = undefined;
          let majorFlash =
            npc.spec.role === 'warden' ||
            npc.spec.role === 'director' ||
            npc.spec.role === 'rival_paparazzi';
          let alignDelta = +8;

          if (npc.spec.role === 'director') {
            pts += 260;
            s.directorHit = true;
            unlockedCard = 'director_scandal';
            onAchievementEvent('director_charmed');
          } else if (npc.spec.role === 'rival_paparazzi') {
            pts += 120;
            unlockedCard = 'rival_paparazzi_ko';
            onRelationEvent(
              isEn ? 'You' : 'あなた',
              npcName(npc.spec, langRef.current),
              'love',
            );
          } else if (npc.spec.role === 'warden') {
            pts += 100;
          }

          let hJa =
            npc.spec.role === 'director'
              ? `【UR独占激写!!】最高権力者・${npc.spec.name}が秘密の恋文で完全に陥落♡!!`
              : npc.spec.role === 'rival_paparazzi'
                ? `【SRライバル籠絡♡】宿敵${npc.spec.name}が恋に落ちてスクープ横取り中止！`
                : npc.spec.role === 'guard' || npc.spec.role === 'warden'
                  ? `【禁断の恋】${npc.spec.name}が秘密の恋文でメロメロに♡`
                  : `【獄中ロマンス】${npc.spec.name}と秘密の恋文を交換♡`;
          let hEn =
            npc.spec.role === 'director'
              ? `[UR EXCLUSIVE!!] ${npc.spec.nameEn} melted over your secret love letter ♡!!`
              : npc.spec.role === 'rival_paparazzi'
                ? `[SR RIVAL CHARMED ♡] ${npc.spec.nameEn} fell in love & dropped their camera!`
                : npc.spec.role === 'guard' || npc.spec.role === 'warden'
                  ? `[FORBIDDEN LOVE] ${npc.spec.nameEn} swooned over your love letter ♡`
                  : `[CELL ROMANCE] Secret love letter delivered to ${npc.spec.nameEn} ♡`;

          // 1) Love Triangle check
          let triangleTriggered = false;
          for (let j = 0; j < npcsRef.current.length; j++) {
            const c1 = npcsRef.current[j];
            if (c1.spec.id === npc.spec.id || c1.mood !== 'rendezvous') continue;
            const d1 = Math.hypot(c1.x - npc.x, c1.z - npc.z);
            if (d1 < 13.5) {
              const c2 = npcsRef.current.find((o) => o.spec.id === c1.partnerId);
              if (c2) {
                const cx = (npc.x + c1.x + c2.x) / 3;
                const cz = (npc.z + c1.z + c2.z) / 3;
                for (const tri of [npc, c1, c2]) {
                  tri.mood = 'triangle';
                  tri.moodTimer = 18 + aromaExtra;
                  tri.coupleAwarded = true;
                  tri.liveSnapped = false;
                  tri.triangleAnchorX = cx;
                  tri.triangleAnchorZ = cz;
                }
                spawnDialogue(
                  cx,
                  3.05,
                  cz,
                  '「えっ、私だけじゃなかったの!? 修羅場!!」',
                  '"Wait—I wasn’t your only one?! DRAMA!!"',
                  'bg-rose-100 text-rose-950 border-rose-500',
                );
                s.triangleCount += 1;
                pts += 480;
                alignDelta = +18;
                majorFlash = true;
                triangleTriggered = true;
                unlockedCard = unlockedCard ?? 'love_triangle';
                s.shakeTimer = 0.35;
                gameAudio.playLevelUpStinger();
                spawnBurst(cx, 1.9, cz, '#f43f5e', 28);
                spawnBurst(cx, 2.2, cz, '#facc15', 16);
                onRelationEvent(
                  npcName(npc.spec, langRef.current),
                  npcName(c1.spec, langRef.current),
                  'triangle',
                );
                hJa = `【SSR超特大修羅場】${npc.spec.name}が密会に乱入！禁断の三角関係勃発♡!!`;
                hEn = `[SSR LOVE TRIANGLE!!] ${npc.spec.nameEn} crashed the rendezvous! Chaos +480!`;
                break;
              }
            }
          }

          // 2) Couple Rendezvous check
          if (!triangleTriggered) {
            for (let j = 0; j < npcsRef.current.length; j++) {
              const other = npcsRef.current[j];
              if (other.spec.id === npc.spec.id) continue;
              if (
                other.mood === 'charmed' &&
                !npc.coupleAwarded &&
                !other.partnerId
              ) {
                const pairDist = Math.hypot(other.x - npc.x, other.z - npc.z);
                if (pairDist < 13.0) {
                  npc.coupleAwarded = true;
                  other.coupleAwarded = true;
                  npc.mood = 'rendezvous';
                  other.mood = 'rendezvous';
                  npc.partnerId = other.spec.id;
                  other.partnerId = npc.spec.id;
                  npc.moodTimer = 18 + aromaExtra;
                  other.moodTimer = 18 + aromaExtra;
                  spawnDialogue(
                    (npc.x + other.x) * 0.5,
                    3.0,
                    (npc.z + other.z) * 0.5,
                    '「ここだけの秘密だよ…♡」',
                    '"Keep this between us... ♡"',
                  );
                  s.coupleCount += 1;
                  const isDestined =
                    (npc.spec.id === destinedPair.idA &&
                      other.spec.id === destinedPair.idB) ||
                    (npc.spec.id === destinedPair.idB &&
                      other.spec.id === destinedPair.idA);
                  if (isDestined) {
                    s.destinedPairDone = true;
                    pts = (pts + 280) * 2;
                  } else {
                    pts += 280;
                  }
                  alignDelta = +16;
                  majorFlash = true;
                  unlockedCard = unlockedCard ?? 'forbidden_rendezvous';
                  gameAudio.playPowerupChime();
                  spawnBurst(
                    (npc.x + other.x) * 0.5,
                    1.8,
                    (npc.z + other.z) * 0.5,
                    '#fb7185',
                    24,
                  );
                  onRelationEvent(
                    npcName(npc.spec, langRef.current),
                    npcName(other.spec, langRef.current),
                    'love',
                  );
                  const bothGuards =
                    (npc.spec.role === 'guard' ||
                      npc.spec.role === 'warden' ||
                      npc.spec.role === 'director') &&
                    (other.spec.role === 'guard' ||
                      other.spec.role === 'warden' ||
                      other.spec.role === 'director');
                  const bothInmates =
                    npc.spec.role === 'boss_inmate' &&
                    (other.spec.role === 'boss_inmate' ||
                      other.spec.role === 'informant');
                  hJa = bothGuards
                    ? `【一面激写】看守同士(${npc.spec.name}×${other.spec.name})が秘密の密会♡`
                    : bothInmates
                      ? `【一面激写】囚人同士(${npc.spec.name}×${other.spec.name})の禁断カップル誕生♡`
                      : `【特大スクープ】${npc.spec.name}×${other.spec.name}の禁断密会を激写♡`;
                  hEn = bothGuards
                    ? `[FRONT PAGE] Secret Guard Romance (${npc.spec.nameEn} x ${other.spec.nameEn}) ♡`
                    : bothInmates
                      ? `[FRONT PAGE] Cellblock Couple (${npc.spec.nameEn} x ${other.spec.nameEn}) ♡`
                      : `[MEGA SCOOP] ${npc.spec.nameEn} x ${other.spec.nameEn} Forbidden Rendezvous ♡`;
                  break;
                }
              }
            }
          }

          awardScoop(pts, hJa, hEn, 'romance', {
            alignmentDelta: alignDelta,
            majorFlash,
            cardId: unlockedCard,
          });
          checkStageMissionComplete();
        }
      } else if (s.bananas > 0) {
        s.bananas -= 1;
        s.actionAnimTimer = 0.25;
        bananaTrapsRef.current.push({
          id: s.nextLureId++,
          x: s.px,
          z: s.pz,
          timer: 25.0,
        });
        setBananaTrapsVisual([...bananaTrapsRef.current]);
        gameAudio.playCrispClick();
        spawnBurst(s.px, 0.4, s.pz, '#fde047', 10);
        spawnPopup(
          s.px,
          2.0,
          s.pz,
          isEn ? '🍌 TRAP SET!' : '🍌 バナナ設置！',
          'text-yellow-100 bg-amber-900/90 border-yellow-300',
        );
        s.lastHeadline = isEn
          ? '[BANANA TRAP 🍌] Dropped a slippery peel! Lure a guard or rival onto it!'
          : '【バナナの皮設置🍌】追ってくる看守やライバルをコミカルに大転倒させろ！';
        s.lastHeadlineTone = 'bribe';
      } else if (s.snacks > 0) {
        s.snacks -= 1;
        s.lureCount += 1;
        s.actionAnimTimer = 0.28;
        const fwdX = -Math.sin(s.rotY);
        const fwdZ = -Math.cos(s.rotY);
        let targetX = THREE.MathUtils.clamp(
          s.px + fwdX * 4.2,
          -stage.arenaHalfSize + 1.4,
          stage.arenaHalfSize - 1.4,
        );
        let targetZ = THREE.MathUtils.clamp(
          s.pz + fwdZ * 4.2,
          -stage.arenaHalfSize + 1.4,
          stage.arenaHalfSize - 1.4,
        );
        if (isBlockedByWalls(targetX, targetZ, stage.walls, 0.45)) {
          targetX = s.px + fwdX * 1.8;
          targetZ = s.pz + fwdZ * 1.8;
        }
        luresRef.current.push({
          id: s.nextLureId++,
          x: targetX,
          z: targetZ,
          timer: 8.5,
        });
        setLuresVisual([...luresRef.current]);
        gameAudio.playCoinPickup();
        spawnBurst(targetX, 0.6, targetZ, '#fde047', 12);
        s.lastHeadline = isEn
          ? '[SNACK LURE] Tossed a treat! Nearby guards & K9s are rushing over!'
          : '【おびき寄せ】お菓子を投げた！近くの看守や番犬が集まってくるぞ！';
        s.lastHeadlineTone = 'bribe';
      }
    }

    // 8b. Update Snack Lures & Banana Peel Traps
    if (luresRef.current.length > 0) {
      let luresDirty = false;
      for (let i = luresRef.current.length - 1; i >= 0; i--) {
        luresRef.current[i].timer -= dt;
        if (luresRef.current[i].timer <= 0) {
          luresRef.current.splice(i, 1);
          luresDirty = true;
        }
      }
      if (luresDirty) setLuresVisual([...luresRef.current]);
    }

    if (bananaTrapsRef.current.length > 0) {
      let trapsDirty = false;
      for (let ti = bananaTrapsRef.current.length - 1; ti >= 0; ti--) {
        const trap = bananaTrapsRef.current[ti];
        trap.timer -= dt;
        let tripped = false;
        for (const npc of npcsRef.current) {
          if (npc.mood === 'stunned' || npc.spec.role === 'informant') continue;
          if (Math.hypot(npc.x - trap.x, npc.z - trap.z) < 1.15) {
            tripped = true;
            npc.mood = 'stunned';
            npc.moodTimer = 11;
            npc.detectGauge = 0;
            npc.partnerId = null;
            moodsDirty = true;
            gameAudio.playBananaSlip();
            spawnBurst(npc.x, 1.3, npc.z, '#fde047', 18);
            spawnDialogue(
              npc.x,
              2.8,
              npc.z,
              '「うわっバナナァァ!! ズルッ!!」',
              '"WHOA—BANANA PEEL!! WHOOPS!!"',
              'bg-yellow-100 text-stone-950 border-yellow-500',
            );
            onAchievementEvent('banana_slip');
            onCareerDelta({totalBananaSlips: 1});
            awardScoop(
              activeDirective === 'banana_jackpot' ? 500 : 190,
              `【🍌ズッコケ激写】${npc.spec.name}がバナナの皮で見事に大転倒!!`,
              `[🍌SLAPSTICK SLIP] ${npc.spec.nameEn} slipped hard on your banana peel!!`,
              'bribe',
              {
                majorFlash: true,
                popupPos: [npc.x, 2.4, npc.z],
                popupSuffix: '🍌💥',
              },
            );
            break;
          }
        }
        if (tripped || trap.timer <= 0) {
          bananaTrapsRef.current.splice(ti, 1);
          trapsDirty = true;
        }
      }
      if (trapsDirty) setBananaTrapsVisual([...bananaTrapsRef.current]);
    }

    if (decoysRef.current.length > 0) {
      let decoysDirty = false;
      for (let di = decoysRef.current.length - 1; di >= 0; di--) {
        decoysRef.current[di].timer -= dt;
        if (decoysRef.current[di].timer <= 0) {
          decoysRef.current.splice(di, 1);
          decoysDirty = true;
        }
      }
      if (decoysDirty) setDecoysVisual([...decoysRef.current]);
    }

    const playerStationaryInBox =
      s.inCardboardBox && Math.hypot(s.vx, s.vz) < 0.35;

    // 9. Update 360° Rotating Security Searchlight Cameras (shut down during Power Blackout!)
    const diffCamSpeed =
      difficulty === 'hell' ? 1.35 : difficulty === 'casual' ? 0.78 : 1.0;
    let activeAlerts = 0;
    for (let ci = 0; ci < camerasRef.current.length; ci++) {
      const cam = camerasRef.current[ci];
      if (cam.alertCooldown > 0)
        cam.alertCooldown = Math.max(0, cam.alertCooldown - dt);

      if (s.blackoutTimer <= 0) {
        cam.angle += cam.spec.rotSpeed * diffCamSpeed * dt;
      }
      if (cam.pivotRef) {
        cam.pivotRef.rotation.y = cam.angle;
      }
      if (cam.coneMeshRef) {
        cam.coneMeshRef.visible = s.blackoutTimer <= 0;
      }

      let camSees = false;
      if (
        s.blackoutTimer <= 0 &&
        !s.isHiding &&
        !playerStationaryInBox &&
        s.invulnTimer <= 0 &&
        s.disguiseRank < 2
      ) {
        const dx = s.px - cam.spec.x;
        const dz = s.pz - cam.spec.z;
        const dist = Math.hypot(dx, dz);
        if (dist < cam.spec.range) {
          const fwdX = -Math.sin(cam.angle);
          const fwdZ = -Math.cos(cam.angle);
          const cosA = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
          if (cosA > Math.cos(cam.spec.halfAngle)) {
            camSees = true;
          }
        }
      }

      if (camSees) {
        const fill =
          (isSneaking ? 0.9 : 1.6) *
          (s.disguiseTimer > 0 ? 0.45 : 1.0) *
          (extraAssist ? 0.75 : 1.0);
        cam.detectGauge = Math.min(1, cam.detectGauge + dt * fill);
        if (cam.detectGauge >= 1 && cam.alertCooldown <= 0) {
          cam.alertCooldown = 4.5;
          cam.detectGauge = 0.4;
          gameAudio.playErrorBuzz();
          // Alert nearest patrolling guard/warden!
          let closestGuard: RuntimeNpc | null = null;
          let minD = 999;
          for (const n of npcsRef.current) {
            if (
              n.spec.role === 'informant' ||
              n.mood === 'stunned' ||
              n.mood === 'charmed' ||
              n.mood === 'rendezvous' ||
              n.mood === 'triangle'
            )
              continue;
            const d = Math.hypot(n.x - s.px, n.z - s.pz);
            if (d < minD) {
              minD = d;
              closestGuard = n;
            }
          }
          if (closestGuard) {
            closestGuard.mood = 'alert';
            closestGuard.moodTimer = 5.5;
            closestGuard.detectGauge = 1;
            moodsDirty = true;
          }
          s.lastHeadline = isEn
            ? '[CAMERA ALARM] Caught in searchlight! Flip the breaker to kill cameras!'
            : '【監視カメラ警報】サーチライトに映った！停電ブレーカーでカメラを止めろ！';
          s.lastHeadlineTone = 'alert';
        }
      } else {
        cam.detectGauge = Math.max(0, cam.detectGauge - dt * 0.8);
      }

      if (cam.coneMatRef) {
        cam.coneMatRef.color.set(camSees ? '#ef4444' : '#fde047');
        cam.coneMatRef.opacity = camSees ? 0.42 : 0.2;
      }
      if (camSees) activeAlerts += 1;
    }

    // 9b. Update Humanoid NPCs (scales with Difficulty & Wanted Heat ★!)
    const diffSpeed =
      difficulty === 'hell' ? 1.22 : difficulty === 'casual' ? 0.85 : 1.0;
    const diffVision =
      difficulty === 'hell' ? 1.28 : difficulty === 'casual' ? 0.78 : 1.0;
    const speedScale =
      getConfig('guardSpeedScale') *
      diffSpeed *
      (extraAssist ? 0.85 : 1.0) *
      (1.0 + s.wantedLevel * 0.04);
    const dirVisionMult = activeDirective === 'shadow_ninja' ? 0.72 : 1.0;
    const blackoutVisionMult =
      (s.blackoutTimer > 0 ? 0.52 : 1.0) * diffVision * dirVisionMult;
    let chaosNpcCount = 0;

    for (let i = 0; i < npcsRef.current.length; i++) {
      const npc = npcsRef.current[i];
      if (npc.alertCooldown > 0)
        npc.alertCooldown = Math.max(0, npc.alertCooldown - dt);
      if (npc.hitCooldown > 0)
        npc.hitCooldown = Math.max(0, npc.hitCooldown - dt);
      if (npc.saluteCooldown > 0)
        npc.saluteCooldown = Math.max(0, npc.saluteCooldown - dt);
      if (npc.specialCooldown > 0)
        npc.specialCooldown = Math.max(0, npc.specialCooldown - dt);
      if (npc.dashTimer > 0) npc.dashTimer = Math.max(0, npc.dashTimer - dt);
      if (npc.fxTimer > 0) npc.fxTimer = Math.max(0, npc.fxTimer - dt);

      // BOSS SPECIAL 1: Director Victoria's Emergency Whistle (snaps up to 2 charmed NPCs back to duty!)
      if (
        npc.spec.role === 'director' &&
        (npc.mood === 'patrol' || npc.mood === 'alert') &&
        npc.specialCooldown <= 0
      ) {
        let snappedBack = 0;
        for (const other of npcsRef.current) {
          if (other.spec.id === npc.spec.id) continue;
          if (
            (other.mood === 'charmed' || other.mood === 'rendezvous') &&
            Math.hypot(other.x - npc.x, other.z - npc.z) < 12.5
          ) {
            other.mood = 'patrol';
            other.partnerId = null;
            other.coupleAwarded = false;
            snappedBack++;
            if (snappedBack >= 2) break;
          }
        }
        if (snappedBack > 0) {
          npc.specialCooldown = 11.5;
          moodsDirty = true;
          gameAudio.playWhistleBlast();
          spawnBurst(npc.x, 2.1, npc.z, '#facc15', 18);
          spawnDialogue(
            npc.x,
            3.1,
            npc.z,
            '「ピピーッ📣 全員メロメロ解除!! 持ち場に戻れ!!」',
            '"*WHISTLE* 📣 SNAP OUT OF IT!! BACK TO POSTS!!"',
            'bg-amber-200 text-stone-950 border-red-500',
          );
          s.lastHeadline = isEn
            ? `[BOSS SKILL 📣] ${npc.spec.nameEn} blew the Emergency Whistle! Charmed guards snapped back!`
            : `【所長必殺📣】${npc.spec.name}が緊急号令ホイッスル！メロメロ中の看守が目を覚ました！`;
          s.lastHeadlineTone = 'alert';
        }
      }

      const prevMood = npc.mood;
      if (
        npc.mood === 'charmed' ||
        npc.mood === 'rendezvous' ||
        npc.mood === 'triangle' ||
        npc.mood === 'scuffle' ||
        npc.mood === 'lured'
      ) {
        chaosNpcCount += 1;
      }

      if (npc.mood === 'stunned') {
        npc.moodTimer -= dt;
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.liveSnapped = false;
          npc.detectGauge = 0;
        }
      } else if (npc.mood === 'bodyguard') {
        npc.moodTimer -= dt;
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          if (s.bodyguardName === npcName(npc.spec, langRef.current)) {
            s.bodyguardName = '';
          }
        } else {
          let guardThreat: RuntimeNpc | null = null;
          let minTD = 8.5;
          for (const g of npcsRef.current) {
            if (g.spec.id === npc.spec.id) continue;
            if (
              (g.spec.role === 'guard' ||
                g.spec.role === 'warden' ||
                g.spec.role === 'rival_paparazzi') &&
              (g.mood === 'alert' || g.mood === 'suspicious' || g.mood === 'poach')
            ) {
              const d = Math.hypot(g.x - npc.x, g.z - npc.z);
              if (d < minTD) {
                minTD = d;
                guardThreat = g;
              }
            }
          }
          if (guardThreat) {
            if (minTD < 1.65) {
              guardThreat.mood = 'stunned';
              guardThreat.moodTimer = 10;
              guardThreat.detectGauge = 0;
              moodsDirty = true;
              gameAudio.playMeleePunch();
              spawnBurst(guardThreat.x, 1.6, guardThreat.z, '#fb923c', 18);
              spawnDialogue(
                npc.x,
                2.95,
                npc.z,
                '「相棒に手を出すなァッ!! 💪」',
                '"HANDS OFF MY PARTNER!! 💪"',
                'bg-orange-100 text-stone-950 border-orange-500',
              );
              awardScoop(
                140,
                `【💪用心棒タックル!!】${npc.spec.name}が追ってきた${guardThreat.spec.name}を吹き飛ばした！`,
                `[💪BODYGUARD TACKLE!!] ${npc.spec.nameEn} knocked out chasing ${guardThreat.spec.nameEn}!`,
                'ambush',
                {
                  countsCombo: false,
                  popupPos: [guardThreat.x, 2.4, guardThreat.z],
                  popupSuffix: '💪KO!',
                },
              );
            } else {
              const nx = (guardThreat.x - npc.x) / minTD;
              const nz = (guardThreat.z - npc.z) / minTD;
              const nextX = npc.x + nx * 5.0 * dt;
              const nextZ = npc.z + nz * 5.0 * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
                npc.x = nextX;
                npc.z = nextZ;
              }
              npc.rotY = Math.atan2(nx, nz) + Math.PI;
            }
          } else {
            const fx = s.px - Math.sin(s.rotY + Math.PI) * 2.1;
            const fz = s.pz - Math.cos(s.rotY + Math.PI) * 2.1;
            const fdx = fx - npc.x;
            const fdz = fz - npc.z;
            const fDist = Math.hypot(fdx, fdz);
            if (fDist > 1.4) {
              const nx = fdx / fDist;
              const nz = fdz / fDist;
              const nextX = npc.x + nx * 4.8 * dt;
              const nextZ = npc.z + nz * 4.8 * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.42)) {
                npc.x = nextX;
                npc.z = nextZ;
              }
              npc.rotY = Math.atan2(nx, nz) + Math.PI;
            }
          }
        }
      } else if (npc.mood === 'ally') {
        npc.moodTimer -= dt;
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          if (s.allyName === npcName(npc.spec, langRef.current)) s.allyName = '';
        } else {
          let distractTarget: RuntimeNpc | null = null;
          let minGD = 7.2;
          for (const g of npcsRef.current) {
            if (g.spec.id === npc.spec.id) continue;
            if (
              (g.spec.role === 'guard' || g.spec.role === 'warden') &&
              (g.mood === 'patrol' || g.mood === 'suspicious')
            ) {
              const d = Math.hypot(g.x - npc.x, g.z - npc.z);
              if (d < minGD) {
                minGD = d;
                distractTarget = g;
              }
            }
          }
          if (distractTarget) {
            if (minGD < 1.6) {
              distractTarget.mood = 'charmed';
              distractTarget.moodTimer = 8.5;
              distractTarget.detectGauge = 0;
              moodsDirty = true;
              gameAudio.playConfirmSelect();
              spawnBurst(distractTarget.x, 1.7, distractTarget.z, '#34d399', 14);
              awardScoop(
                90,
                `【🤝共犯アシスト】${npc.spec.name}が${distractTarget.spec.name}を話しかけて陽動中！`,
                `[🤝ALLY ASSIST] ${npc.spec.nameEn} is distracting ${distractTarget.spec.nameEn}!`,
                'justice',
                {
                  countsCombo: false,
                  popupPos: [distractTarget.x, 2.3, distractTarget.z],
                  popupSuffix: '🤝',
                },
              );
            } else {
              const nx = (distractTarget.x - npc.x) / minGD;
              const nz = (distractTarget.z - npc.z) / minGD;
              const nextX = npc.x + nx * 4.2 * dt;
              const nextZ = npc.z + nz * 4.2 * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
                npc.x = nextX;
                npc.z = nextZ;
              }
              npc.rotY = Math.atan2(nx, nz) + Math.PI;
            }
          } else {
            const fx = s.px - Math.sin(s.rotY + Math.PI) * 1.9;
            const fz = s.pz - Math.cos(s.rotY + Math.PI) * 1.9;
            const fdx = fx - npc.x;
            const fdz = fz - npc.z;
            const fDist = Math.hypot(fdx, fdz);
            if (fDist > 1.35) {
              const nx = fdx / fDist;
              const nz = fdz / fDist;
              const nextX = npc.x + nx * 4.6 * dt;
              const nextZ = npc.z + nz * 4.6 * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.42)) {
                npc.x = nextX;
                npc.z = nextZ;
              }
              npc.rotY = Math.atan2(nx, nz) + Math.PI;
            }
          }
        }
      } else if (npc.mood === 'salute') {
        npc.moodTimer -= dt;
        npc.rotY = Math.atan2(s.px - npc.x, s.pz - npc.z) + Math.PI;
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.liveSnapped = false;
        }
      } else if (npc.mood === 'triangle') {
        npc.moodTimer -= dt;
        npc.scufflePhase += dt * 6.5;
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.partnerId = null;
          npc.coupleAwarded = false;
          npc.liveSnapped = false;
          npc.detectGauge = 0;
        } else {
          const adx = npc.triangleAnchorX - npc.x;
          const adz = npc.triangleAnchorZ - npc.z;
          const aDist = Math.hypot(adx, adz);
          if (aDist > 1.3) {
            const nx = adx / aDist;
            const nz = adz / aDist;
            const nextX = npc.x + nx * 2.8 * dt;
            const nextZ = npc.z + nz * 2.8 * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
              npc.x = nextX;
              npc.z = nextZ;
            }
          }
          npc.rotY =
            Math.atan2(adx, adz) + Math.PI + Math.sin(npc.scufflePhase) * 0.65;
          if (npc.fxTimer <= 0) {
            npc.fxTimer = 0.55;
            spawnBurst(
              npc.x,
              1.85,
              npc.z,
              Math.random() > 0.5 ? '#f43f5e' : '#facc15',
              6,
            );
          }
        }
      } else if (npc.mood === 'rendezvous') {
        npc.moodTimer -= dt;
        const partner = npcsRef.current.find((o) => o.spec.id === npc.partnerId);
        if (!partner || partner.mood !== 'rendezvous' || npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.partnerId = null;
          npc.coupleAwarded = false;
          npc.liveSnapped = false;
          npc.detectGauge = 0;
        } else {
          const pdx = partner.x - npc.x;
          const pdz = partner.z - npc.z;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist > 1.35) {
            const nx = pdx / pDist;
            const nz = pdz / pDist;
            const nextX = npc.x + nx * 2.4 * dt;
            const nextZ = npc.z + nz * 2.4 * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
              npc.x = nextX;
              npc.z = nextZ;
            }
          } else if (npc.fxTimer <= 0) {
            npc.fxTimer = 0.85;
            spawnBurst(
              (npc.x + partner.x) * 0.5,
              1.9,
              (npc.z + partner.z) * 0.5,
              '#fb7185',
              6,
            );
          }
          const targetY = Math.atan2(pdx, pdz) + Math.PI;
          const turn =
            THREE.MathUtils.euclideanModulo(
              targetY - npc.rotY + Math.PI,
              Math.PI * 2,
            ) - Math.PI;
          npc.rotY += THREE.MathUtils.clamp(turn, -6 * dt, 6 * dt);
        }
      } else if (npc.mood === 'scuffle') {
        npc.moodTimer -= dt;
        npc.scufflePhase += dt * 7.5;
        const rival = npcsRef.current.find((o) => o.spec.id === npc.partnerId);
        if (!rival || rival.mood !== 'scuffle' || npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.partnerId = null;
          npc.liveSnapped = false;
          npc.detectGauge = 0;
        } else {
          const rdx = rival.x - npc.x;
          const rdz = rival.z - npc.z;
          const rDist = Math.hypot(rdx, rdz);
          if (rDist > 1.45) {
            const nx = rdx / rDist;
            const nz = rdz / rDist;
            const nextX = npc.x + nx * 3.0 * dt;
            const nextZ = npc.z + nz * 3.0 * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
              npc.x = nextX;
              npc.z = nextZ;
            }
          } else {
            npc.rotY =
              Math.atan2(rdx, rdz) + Math.PI + Math.sin(npc.scufflePhase) * 0.5;
            if (npc.fxTimer <= 0) {
              npc.fxTimer = 0.65;
              spawnBurst(
                (npc.x + rival.x) * 0.5,
                1.55,
                (npc.z + rival.z) * 0.5,
                '#facc15',
                7,
              );
            }
          }
        }
      } else if (npc.mood === 'bribed') {
        npc.moodTimer -= dt;
        if (!npc.rumorSpreadDone) {
          for (const nb of npcsRef.current) {
            if (
              nb.spec.id === npc.spec.id ||
              nb.spec.role === 'informant' ||
              nb.spec.role === 'rival_paparazzi'
            )
              continue;
            if (
              (nb.mood === 'patrol' || nb.mood === 'suspicious') &&
              Math.hypot(nb.x - npc.x, nb.z - npc.z) <
                (activeDirective === 'triple_rumor' ? 7.6 : 4.4)
            ) {
              npc.rumorSpreadDone = true;
              nb.rumorSpreadDone = activeDirective !== 'triple_rumor';
              nb.mood = 'bribed';
              nb.moodTimer = 14;
              nb.detectGauge = 0;
              moodsDirty = true;
              spawnBurst(nb.x, 1.8, nb.z, '#f97316', 12);
              spawnDialogue(
                nb.x,
                2.95,
                nb.z,
                '「えっ噂聞いた!? 許せん俺も行く!!」',
                '"Did you hear the rumor?! I’m joining the brawl!"',
                'bg-amber-100 text-stone-950 border-orange-500',
              );
              awardScoop(
                110,
                `【🗣️噂の連鎖拡散】${npc.spec.name}が${nb.spec.name}へゴシップを伝言！連鎖カオス拡大！`,
                `[🗣️RUMOR CHAIN] ${npc.spec.nameEn} whispered gossip to ${nb.spec.nameEn}! Chaos spreads!`,
                'bribe',
                {
                  countsCombo: false,
                  popupPos: [nb.x, 2.4, nb.z],
                  popupSuffix: '🗣️',
                },
              );
              break;
            }
          }
        }
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.rumorSpreadDone = false;
          npc.detectGauge = 0;
        } else {
          let rival: RuntimeNpc | null = null;
          let bestDist = 18;
          for (let j = 0; j < npcsRef.current.length; j++) {
            const cand = npcsRef.current[j];
            if (cand.spec.id === npc.spec.id) continue;
            if (
              cand.mood === 'stunned' ||
              cand.mood === 'scuffle' ||
              cand.spec.role === 'informant'
            )
              continue;
            const priorityPenalty = cand.spec.role === 'boss_inmate' ? 0 : 7;
            const d =
              Math.hypot(cand.x - npc.x, cand.z - npc.z) + priorityPenalty;
            if (d < bestDist) {
              bestDist = d;
              rival = cand;
            }
          }
          if (rival) {
            const rdx = rival.x - npc.x;
            const rdz = rival.z - npc.z;
            const dist = Math.hypot(rdx, rdz);
            if (dist < 1.65) {
              npc.mood = 'scuffle';
              rival.mood = 'scuffle';
              npc.partnerId = rival.spec.id;
              rival.partnerId = npc.spec.id;
              npc.moodTimer = 11;
              rival.moodTimer = 11;
              s.scuffleCount += 1;
              moodsDirty = true;
              gameAudio.playMeleePunch();
              spawnBurst(
                (npc.x + rival.x) * 0.5,
                1.6,
                (npc.z + rival.z) * 0.5,
                '#fb923c',
                20,
              );
              onRelationEvent(
                npcName(npc.spec, langRef.current),
                npcName(rival.spec, langRef.current),
                'brawl',
              );
              awardScoop(
                240,
                `【SR大乱闘スクープ】買収した${npc.spec.name}が${rival.spec.name}とドタバタ乱闘開始！`,
                `[SR CELLBLOCK BRAWL] Bribed ${npc.spec.nameEn} sparked a wild scuffle with ${rival.spec.nameEn}!`,
                'bribe',
                {
                  alignmentDelta: -14,
                  majorFlash: true,
                  cardId: 'cellblock_brawl',
                },
              );
            } else {
              const nx = rdx / dist;
              const nz = rdz / dist;
              const nextX = npc.x + nx * (npc.spec.speed * 1.15) * dt;
              const nextZ = npc.z + nz * (npc.spec.speed * 1.15) * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
                npc.x = nextX;
                npc.z = nextZ;
              }
              const targetY = Math.atan2(nx, nz) + Math.PI;
              const turn =
                THREE.MathUtils.euclideanModulo(
                  targetY - npc.rotY + Math.PI,
                  Math.PI * 2,
                ) - Math.PI;
              npc.rotY += THREE.MathUtils.clamp(turn, -6 * dt, 6 * dt);
            }
          }
        }
      } else if (npc.mood === 'charmed') {
        npc.moodTimer -= dt;
        npc.rotY += dt * 1.4;
        if (!npc.rumorSpreadDone) {
          for (const nb of npcsRef.current) {
            if (
              nb.spec.id === npc.spec.id ||
              nb.spec.role === 'informant' ||
              nb.spec.role === 'rival_paparazzi'
            )
              continue;
            if (
              (nb.mood === 'patrol' || nb.mood === 'suspicious') &&
              Math.hypot(nb.x - npc.x, nb.z - npc.z) <
                (activeDirective === 'triple_rumor' ? 7.8 : 4.5)
            ) {
              npc.rumorSpreadDone = true;
              nb.rumorSpreadDone = activeDirective !== 'triple_rumor';
              nb.mood = 'charmed';
              nb.moodTimer = 15;
              nb.detectGauge = 0;
              moodsDirty = true;
              spawnBurst(nb.x, 1.8, nb.z, '#f472b6', 12);
              spawnDialogue(
                nb.x,
                2.95,
                nb.z,
                '「恋の噂を聞いたら私もドキドキ♡」',
                '"Hearing your love story made me swoon too ♡"',
              );
              awardScoop(
                110,
                `【💌恋の伝言ゲーム】${npc.spec.name}の恋話が${nb.spec.name}にも伝染♡`,
                `[💌LOVE RUMOR CHAIN] ${npc.spec.nameEn}’s romance spread to ${nb.spec.nameEn} ♡`,
                'romance',
                {
                  countsCombo: false,
                  popupPos: [nb.x, 2.4, nb.z],
                  popupSuffix: '💌🗣️',
                },
              );
              break;
            }
          }
        }
        if (npc.fxTimer <= 0) {
          npc.fxTimer = 1.1;
          spawnBurst(npc.x, 1.9, npc.z, '#f472b6', 4);
        }
        if (npc.moodTimer <= 0) {
          npc.mood = 'patrol';
          npc.coupleAwarded = false;
          npc.rumorSpreadDone = false;
          npc.detectGauge = 0;
        }
      } else if (npc.spec.role === 'rival_paparazzi') {
        let targetDrama: RuntimeNpc | null = null;
        let minDramaD = 26;
        for (let j = 0; j < npcsRef.current.length; j++) {
          const cand = npcsRef.current[j];
          if (cand.spec.id === npc.spec.id || cand.liveSnapped) continue;
          if (
            cand.mood === 'rendezvous' ||
            cand.mood === 'triangle' ||
            cand.mood === 'scuffle'
          ) {
            const d = Math.hypot(cand.x - npc.x, cand.z - npc.z);
            if (d < minDramaD) {
              minDramaD = d;
              targetDrama = cand;
            }
          }
        }
        if (targetDrama) {
          npc.mood = 'poach';
          if (minDramaD > 2.3) {
            npc.poachTimer = 0;
            const nx = (targetDrama.x - npc.x) / minDramaD;
            const nz = (targetDrama.z - npc.z) / minDramaD;
            const nextX = npc.x + nx * (npc.spec.speed * 1.12) * dt;
            const nextZ = npc.z + nz * (npc.spec.speed * 1.12) * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.48)) {
              npc.x = nextX;
              npc.z = nextZ;
            }
            npc.rotY = Math.atan2(nx, nz) + Math.PI;
          } else {
            npc.rotY =
              Math.atan2(targetDrama.x - npc.x, targetDrama.z - npc.z) +
              Math.PI;
            npc.poachTimer += dt;
            if (npc.poachTimer >= 1.8) {
              npc.poachTimer = 0;
              targetDrama.liveSnapped = true;
              const stolenPts = Math.min(s.stageScoop, 110);
              s.stageScoop = Math.max(0, s.stageScoop - stolenPts);
              gameAudio.playErrorBuzz();
              spawnBurst(npc.x, 1.9, npc.z, '#34d399', 16);
              spawnPopup(
                npc.x,
                2.5,
                npc.z,
                isEn ? '-110pt POACHED!' : '横取り -110pt!',
                'text-red-200 bg-red-950/90 border-red-400',
              );
              s.lastHeadline = isEn
                ? `[POACHED!] ${npc.spec.nameEn} snapped your scoop first! Bonk or charm them!`
                : `【スクープ横取り】${npc.spec.name}に先に激写された！不意打ちか恋文で止めろ！`;
              s.lastHeadlineTone = 'alert';
            }
          }
        } else {
          npc.mood = 'patrol';
          npc.poachTimer = 0;
          const wp = npc.spec.waypoints[npc.waypointIdx];
          const wdx = wp[0] - npc.x;
          const wdz = wp[1] - npc.z;
          const wDist = Math.hypot(wdx, wdz);
          if (wDist < 0.4) {
            npc.waitTimer += dt;
            if (npc.waitTimer > 0.7) {
              npc.waitTimer = 0;
              npc.waypointIdx =
                (npc.waypointIdx + 1) % npc.spec.waypoints.length;
            }
          } else {
            const nx = wdx / wDist;
            const nz = wdz / wDist;
            npc.x += nx * npc.spec.speed * dt;
            npc.z += nz * npc.spec.speed * dt;
            npc.rotY = Math.atan2(nx, nz) + Math.PI;
          }
        }
      } else if (npc.spec.role !== 'informant') {
        // JEALOUSY & RIVAL INTRUSION AI: Patrolling NPCs spotting a secret 'rendezvous' spontaneously crash the drama!
        let jealousTriggered = false;
        if (
          npc.mood === 'patrol' ||
          npc.mood === 'suspicious' ||
          npc.mood === 'lured'
        ) {
          for (let j = 0; j < npcsRef.current.length; j++) {
            const c1 = npcsRef.current[j];
            if (c1.spec.id === npc.spec.id || c1.mood !== 'rendezvous') continue;
            const jDist = Math.hypot(c1.x - npc.x, c1.z - npc.z);
            if (jDist < 7.6) {
              const c2 = npcsRef.current.find((o) => o.spec.id === c1.partnerId);
              if (c2) {
                const cx = (npc.x + c1.x + c2.x) / 3;
                const cz = (npc.z + c1.z + c2.z) / 3;
                if (npc.spec.role === 'boss_inmate') {
                  npc.mood = 'scuffle';
                  c1.mood = 'scuffle';
                  npc.partnerId = c1.spec.id;
                  c1.partnerId = npc.spec.id;
                  npc.moodTimer = 12;
                  c1.moodTimer = 12;
                  npc.liveSnapped = false;
                  c1.liveSnapped = false;
                  c2.mood = 'patrol';
                  c2.partnerId = null;
                  s.scuffleCount += 1;
                  moodsDirty = true;
                  jealousTriggered = true;
                  gameAudio.playMeleePunch();
                  spawnBurst(cx, 1.7, cz, '#fb923c', 22);
                  awardScoop(
                    260,
                    `【嫉妬乱闘!!】${npc.spec.name}が密会を目撃し激昂！ドタバタ乱闘が自然発生！`,
                    `[JEALOUS BRAWL!!] ${npc.spec.nameEn} witnessed the rendezvous and started a brawl!`,
                    'bribe',
                    {majorFlash: true, cardId: 'cellblock_brawl'},
                  );
                } else {
                  for (const tri of [npc, c1, c2]) {
                    tri.mood = 'triangle';
                    tri.moodTimer = 18;
                    tri.coupleAwarded = true;
                    tri.liveSnapped = false;
                    tri.triangleAnchorX = cx;
                    tri.triangleAnchorZ = cz;
                  }
                  s.triangleCount += 1;
                  if (npc.spec.role === 'director') s.directorHit = true;
                  moodsDirty = true;
                  jealousTriggered = true;
                  s.shakeTimer = 0.28;
                  gameAudio.playLevelUpStinger();
                  spawnBurst(cx, 1.9, cz, '#f43f5e', 26);
                  awardScoop(
                    380,
                    `【SSR嫉妬乱入!!】${npc.spec.name}が密会現場を目撃！自発的に禁断の三角関係が勃発♡!!`,
                    `[SSR JEALOUSY!!] ${npc.spec.nameEn} caught them red-handed and crashed into a Love Triangle ♡!!`,
                    'romance',
                    {
                      majorFlash: true,
                      cardId:
                        npc.spec.role === 'director'
                          ? 'director_scandal'
                          : 'love_triangle',
                    },
                  );
                  checkStageMissionComplete();
                }
                break;
              }
            }
          }
        }
        if (jealousTriggered) continue;

        if (npc.mood !== 'alert' && s.broadcastTimer <= 0) {
          let decoyHit: RuntimeDecoy | null = null;
          let bestDecoyD = 11.5;
          for (let di = 0; di < decoysRef.current.length; di++) {
            const dc = decoysRef.current[di];
            const d = Math.hypot(dc.x - npc.x, dc.z - npc.z);
            if (d < bestDecoyD) {
              bestDecoyD = d;
              decoyHit = dc;
            }
          }
          if (decoyHit) {
            npc.mood = 'lured';
            npc.lureTargetX = decoyHit.x;
            npc.lureTargetZ = decoyHit.z;
            if (bestDecoyD < 1.8 && npc.fxTimer <= 0) {
              npc.fxTimer = 3.5;
              spawnDialogue(
                npc.x,
                2.9,
                npc.z,
                '「こら動くな！…ってマネキンかよ!?」',
                '"Freeze! ...Wait, is this a mannequin?!"',
                'bg-sky-100 text-stone-950 border-indigo-400',
              );
            }
          } else if (luresRef.current.length > 0) {
            let bestLure: RuntimeLure | null = null;
            let bestLDist = 11.5;
            for (let li = 0; li < luresRef.current.length; li++) {
              const lr = luresRef.current[li];
              const d = Math.hypot(lr.x - npc.x, lr.z - npc.z);
              if (d < bestLDist) {
                bestLDist = d;
                bestLure = lr;
              }
            }
            if (bestLure) {
              npc.mood = 'lured';
              npc.lureTargetX = bestLure.x;
              npc.lureTargetZ = bestLure.z;
            } else if (npc.mood === 'lured') {
              npc.mood = 'patrol';
            }
          } else if (npc.mood === 'lured') {
            npc.mood = 'patrol';
          }
        }

        const dx = s.px - npc.x;
        const dz = s.pz - npc.z;
        const dist = Math.hypot(dx, dz);

        // Footstep Hearing Check
        if (
          isMakingFootstepNoise &&
          dist < 4.5 &&
          npc.mood === 'patrol' &&
          s.disguiseRank < 2
        ) {
          npc.mood = 'suspicious';
          npc.detectGauge = Math.max(npc.detectGauge, 0.42);
          npc.rotY = Math.atan2(dx, dz) + Math.PI;
          moodsDirty = true;
        }

        const effVisionRange =
          npc.spec.visionRange *
          blackoutVisionMult *
          (s.inCardboardBox ? 0.52 : isSneaking ? 0.62 : 1.0) *
          (s.disguiseRank === 1 ? 0.72 : 1.0) *
          (npc.mood === 'lured' ? 0.65 : 1.0);

        let seesPlayer = false;
        if (
          !s.isHiding &&
          !playerStationaryInBox &&
          dist < effVisionRange &&
          s.invulnTimer <= 0
        ) {
          const fwdX = -Math.sin(npc.rotY);
          const fwdZ = -Math.cos(npc.rotY);
          const cosAngle = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
          if (cosAngle > Math.cos(npc.spec.visionHalfAngle)) {
            const blockedByCart = segmentIntersectsBox(
              npc.x,
              npc.z,
              s.px,
              s.pz,
              s.cartX - 1.05,
              s.cartX + 1.05,
              s.cartZ - 0.72,
              s.cartZ + 0.72,
            );
            if (
              !blockedByCart &&
              hasLineOfSight(npc.x, npc.z, s.px, s.pz, stage.walls, isSneaking)
            ) {
              seesPlayer = true;
            }
          }
        }

        // DIRECTOR IMPERSONATION DISGUISE RANK 2 CHECK
        if (seesPlayer && s.disguiseRank === 2) {
          if (npc.spec.role === 'director') {
            npc.mood = 'alert';
            npc.moodTimer = 6.5;
            npc.detectGauge = 1;
            moodsDirty = true;
            if (npc.alertCooldown <= 0) {
              npc.alertCooldown = 3.5;
              gameAudio.playErrorBuzz();
              spawnPopup(
                npc.x,
                2.7,
                npc.z,
                isEn ? 'IMPOSTOR!!' : '偽物め!!',
                'text-red-100 bg-red-600 border-yellow-200',
              );
              s.lastHeadline = isEn
                ? `[COMEDY BUST!] Real ${npc.spec.nameEn} spotted your Director disguise!!`
                : `【コント展開】本物の${npc.spec.name}に所長なりすましが即バレした!!`;
              s.lastHeadlineTone = 'alert';
            }
          } else if (
            (npc.spec.role === 'guard' || npc.spec.role === 'warden') &&
            npc.saluteCooldown <= 0
          ) {
            npc.mood = 'salute';
            npc.moodTimer = 4.2;
            npc.saluteCooldown = 9.0;
            npc.detectGauge = 0;
            npc.liveSnapped = false;
            moodsDirty = true;
            gameAudio.playSaluteBugle();
            spawnBurst(npc.x, 1.9, npc.z, '#facc15', 14);
            spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              '「所長、お顔が違いますが…敬礼っ!!」',
              '"Looking different today, Boss... SALUTE!!"',
              'bg-sky-100 text-stone-950 border-amber-400',
            );
            onRelationEvent(
              npcName(npc.spec, langRef.current),
              isEn ? 'Fake Director' : '偽所長(あなた)',
              'salute',
            );
            const firstSalute = !s.impersonatorCardAwarded;
            s.impersonatorCardAwarded = true;
            awardScoop(
              firstSalute ? 220 : 80,
              `【SSR所長なりすまし】${npc.spec.name}があなたを本物の所長と信じて敬礼っ!!`,
              `[SSR IMPOSTOR] ${npc.spec.nameEn} saluted your Director disguise!!`,
              'ambush',
              {
                majorFlash: firstSalute,
                cardId: firstSalute ? 'director_impersonator' : undefined,
                popupPos: [npc.x, 2.5, npc.z],
                popupSuffix: '🫡',
              },
            );
            continue;
          }
          seesPlayer = npc.spec.role === 'director';
        }

        if (seesPlayer) {
          const fillRate =
            (isSneaking ? 0.75 : 1.45) *
            (s.disguiseTimer > 0 ? 0.5 : 1.0) *
            (extraAssist ? 0.78 : 1.0);
          npc.detectGauge = Math.min(1, npc.detectGauge + dt * fillRate);
          if (npc.detectGauge >= 1) {
            if (npc.mood !== 'alert') {
              npc.mood = 'alert';
              npc.moodTimer = 5.5;
              if (npc.alertCooldown <= 0) {
                gameAudio.playErrorBuzz();
                npc.alertCooldown = 3.0;
                s.everAlerted = true;
                s.wantedLevel = Math.min(5, s.wantedLevel + 1);
                s.wantedDecayTimer = 0;
                s.lastHeadline = isEn
                  ? `[WANTED ★${s.wantedLevel}] Spotted by ${npc.spec.nameEn}! High-risk scoops pay more!`
                  : `【手配度★${s.wantedLevel}】${npc.spec.name}に見つかった！命がけスクープ倍率UP中！`;
                s.lastHeadlineTone = 'alert';
              }
            } else {
              npc.moodTimer = 4.5;
            }
          } else if (
            (npc.mood === 'patrol' || npc.mood === 'lured') &&
            npc.detectGauge > 0.25
          ) {
            npc.mood = 'suspicious';
          }
        } else {
          const decayMult = s.isHiding ? 2.6 : 1.0;
          npc.detectGauge = Math.max(
            0,
            npc.detectGauge - dt * 0.55 * decayMult,
          );
          if (npc.mood === 'alert') {
            npc.moodTimer -= dt * decayMult;
            if (npc.moodTimer <= 0) {
              npc.mood = 'patrol';
              npc.detectGauge = 0;
            }
          } else if (npc.mood === 'suspicious' && npc.detectGauge <= 0.05) {
            npc.mood = 'patrol';
          }
        }

        if (npc.mood === 'alert') {
          activeAlerts += 1;
          const distToP = Math.hypot(s.px - npc.x, s.pz - npc.z);

          // BOSS SPECIAL 2: Boss Inmate Fighting-Spirit Charge Dash!
          if (
            npc.spec.role === 'boss_inmate' &&
            !s.isHiding &&
            npc.specialCooldown <= 0 &&
            npc.dashTimer <= 0 &&
            distToP > 2.6 &&
            distToP < 8.5
          ) {
            npc.specialCooldown = 6.0;
            npc.dashTimer = 1.25;
            npc.dashDirX = (s.px - npc.x) / distToP;
            npc.dashDirZ = (s.pz - npc.z) / distToP;
            gameAudio.playMeleePunch();
            spawnBurst(npc.x, 1.2, npc.z, '#f97316', 14);
            spawnDialogue(
              npc.x,
              2.95,
              npc.z,
              '「オラァッ💨 気合いダッシュ突進だぁ!!」',
              '"RAAAGH!! 💨 POWER CHARGE DASH!!"',
              'bg-orange-200 text-stone-950 border-red-600',
            );
          }

          const isDashing = npc.dashTimer > 0;
          const chaseSpeed =
            npc.spec.speed * (isDashing ? 2.15 : 1.28) * speedScale;
          if (!s.isHiding && distToP > 0.5) {
            const nx = isDashing ? npc.dashDirX : (s.px - npc.x) / distToP;
            const nz = isDashing ? npc.dashDirZ : (s.pz - npc.z) / distToP;
            const nextX = npc.x + nx * chaseSpeed * dt;
            const nextZ = npc.z + nz * chaseSpeed * dt;
            const hitsCart =
              Math.abs(nextX - s.cartX) < 1.25 &&
              Math.abs(nextZ - s.cartZ) < 0.92;
            if (!hitsCart && !isBlockedByWalls(nextX, nextZ, stage.walls, 0.55)) {
              npc.x = THREE.MathUtils.clamp(
                nextX,
                -stage.arenaHalfSize + 1,
                stage.arenaHalfSize - 1,
              );
              npc.z = THREE.MathUtils.clamp(
                nextZ,
                -stage.arenaHalfSize + 1,
                stage.arenaHalfSize - 1,
              );
            }
            const targetY = Math.atan2(nx, nz) + Math.PI;
            const turn =
              THREE.MathUtils.euclideanModulo(
                targetY - npc.rotY + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            npc.rotY += THREE.MathUtils.clamp(turn, -7 * dt, 7 * dt);
          } else if (s.isHiding) {
            npc.rotY += dt * 2.2;
          }

          if (
            !s.isHiding &&
            distToP < 1.25 &&
            s.invulnTimer <= 0 &&
            npc.hitCooldown <= 0
          ) {
            s.lives -= 1;
            s.invulnTimer = 2.4;
            s.shakeTimer = 0.35;
            s.comboCount = 0;
            s.comboTimer = 0;
            npc.hitCooldown = 2.5;
            npc.mood = 'patrol';
            npc.detectGauge = 0;
            gameAudio.playGeneralDamage();
            onDamageFlash();
            spawnBurst(s.px, 1.3, s.pz, '#ef4444', 18);
            s.lastHeadline = isEn
              ? `[BUSTED] Tackled by ${npc.spec.nameEn}! Lost a heart!`
              : `【現行犯】${npc.spec.name}に取り押さえられた！耐久ハート減少！`;
            s.lastHeadlineTone = 'alert';

            if (playMode === 'free_chaos') {
              s.lives = getConfig('startingLives');
              setGameState((prev) => ({...prev, lives: s.lives}));
            } else {
              setGameState((prev) => ({...prev, lives: s.lives}));
              if (s.lives <= 0) {
                s.finished = true;
                setGameState((prev) => ({
                  ...prev,
                  lives: 0,
                  status: 'GAME_OVER',
                  failReason: isEn
                    ? `Arrested red-handed by ${npc.spec.nameEn}!`
                    : `${npc.spec.name}に現行犯逮捕されてしまった！`,
                }));
                return;
              }
            }
          }
        } else if (npc.mood === 'lured') {
          const ldx = npc.lureTargetX - npc.x;
          const ldz = npc.lureTargetZ - npc.z;
          const lDist = Math.hypot(ldx, ldz);
          if (lDist > 1.1) {
            const nx = ldx / lDist;
            const nz = ldz / lDist;
            const nextX =
              npc.x + nx * (npc.spec.speed * 0.92 * speedScale) * dt;
            const nextZ =
              npc.z + nz * (npc.spec.speed * 0.92 * speedScale) * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.5)) {
              npc.x = nextX;
              npc.z = nextZ;
            }
            const targetY = Math.atan2(nx, nz) + Math.PI;
            const turn =
              THREE.MathUtils.euclideanModulo(
                targetY - npc.rotY + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            npc.rotY += THREE.MathUtils.clamp(turn, -5.5 * dt, 5.5 * dt);
          } else {
            npc.rotY += Math.sin(clock.getElapsedTime() * 2 + i) * dt * 0.8;
          }
        } else {
          const wp = npc.spec.waypoints[npc.waypointIdx];
          const wdx = wp[0] - npc.x;
          const wdz = wp[1] - npc.z;
          const wDist = Math.hypot(wdx, wdz);
          if (wDist < 0.35) {
            npc.waitTimer += dt;
            if (npc.waitTimer > 0.65) {
              npc.waitTimer = 0;
              npc.waypointIdx =
                (npc.waypointIdx + 1) % npc.spec.waypoints.length;
            }
          } else {
            const pSpeed =
              npc.spec.speed *
              speedScale *
              (npc.mood === 'suspicious' ? 0.55 : 1.0);
            const nx = wdx / wDist;
            const nz = wdz / wDist;
            npc.x += nx * pSpeed * dt;
            npc.z += nz * pSpeed * dt;
            const targetY = Math.atan2(nx, nz) + Math.PI;
            const turn =
              THREE.MathUtils.euclideanModulo(
                targetY - npc.rotY + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            npc.rotY += THREE.MathUtils.clamp(turn, -5 * dt, 5 * dt);
          }
        }
      } else {
        const wp = npc.spec.waypoints[npc.waypointIdx];
        const wdx = wp[0] - npc.x;
        const wdz = wp[1] - npc.z;
        const wDist = Math.hypot(wdx, wdz);
        if (wDist < 0.35) {
          npc.waitTimer += dt;
          if (npc.waitTimer > 1.2) {
            npc.waitTimer = 0;
            npc.waypointIdx = (npc.waypointIdx + 1) % npc.spec.waypoints.length;
          }
        } else {
          const nx = wdx / wDist;
          const nz = wdz / wDist;
          npc.x += nx * npc.spec.speed * dt;
          npc.z += nz * npc.spec.speed * dt;
          const targetY = Math.atan2(nx, nz) + Math.PI;
          const turn =
            THREE.MathUtils.euclideanModulo(
              targetY - npc.rotY + Math.PI,
              Math.PI * 2,
            ) - Math.PI;
          npc.rotY += THREE.MathUtils.clamp(turn, -4 * dt, 4 * dt);
        }
      }

      if (npc.mood !== prevMood) moodsDirty = true;

      if (npc.groupRef) {
        const bounceY =
          npc.mood === 'scuffle' || npc.mood === 'triangle'
            ? Math.abs(Math.sin(npc.scufflePhase)) * 0.38
            : npc.mood === 'rendezvous'
              ? Math.abs(Math.sin(clock.getElapsedTime() * 4)) * 0.12
              : 0;
        npc.groupRef.position.set(npc.x, bounceY, npc.z);
        npc.groupRef.rotation.y = npc.rotY;
      }
      if (npc.coneMeshRef) {
        npc.coneMeshRef.visible =
          npc.mood !== 'stunned' &&
          npc.mood !== 'scuffle' &&
          npc.mood !== 'rendezvous' &&
          npc.mood !== 'triangle' &&
          npc.mood !== 'salute';
        npc.coneMeshRef.scale.set(blackoutVisionMult, 1, blackoutVisionMult);
      }
      if (npc.coneMatRef) {
        if (npc.mood === 'alert') {
          npc.coneMatRef.color.set('#ef4444');
          npc.coneMatRef.opacity = 0.44;
        } else if (npc.mood === 'suspicious') {
          npc.coneMatRef.color.set('#f97316');
          npc.coneMatRef.opacity = 0.36;
        } else if (npc.mood === 'charmed' || npc.mood === 'rendezvous') {
          npc.coneMatRef.color.set('#f472b6');
          npc.coneMatRef.opacity = 0.32;
        } else if (npc.mood === 'bribed' || npc.mood === 'lured') {
          npc.coneMatRef.color.set('#facc15');
          npc.coneMatRef.opacity = 0.28;
        } else {
          npc.coneMatRef.color.set(
            s.blackoutTimer > 0
              ? '#a855f7'
              : npc.spec.role === 'director'
                ? '#f43f5e'
                : '#f59e0b',
          );
          npc.coneMatRef.opacity = npc.spec.role === 'director' ? 0.3 : 0.24;
        }
      }
    }

    // Check UR PRISON MUSICAL (4+ NPCs simultaneously caught in romance/brawl/PA chaos!)
    if (chaosNpcCount >= 4 && !s.musicalAwarded) {
      s.musicalAwarded = true;
      s.shakeTimer = 0.4;
      gameAudio.playVictoryFanfare();
      spawnBurst(s.px, 2.2, s.pz, '#f472b6', 26);
      spawnBurst(s.px, 2.5, s.pz, '#facc15', 20);
      awardScoop(
        580,
        '【UR神回!!】全看守大集合・監獄ミュージカル開幕!! 空前絶後の4人同時大カオス!!',
        '[UR MYTHIC!!] MIDNIGHT PRISON MUSICAL!! 4+ Guards & Inmates in Total Chaos!!',
        'romance',
        {
          majorFlash: true,
          cardId: 'prison_musical',
          popupPos: [s.px, 2.8, s.pz],
          popupSuffix: '🎶UR!!',
        },
      );
    }

    // 9c. Update Guard Dogs
    for (let i = 0; i < dogsRef.current.length; i++) {
      const dog = dogsRef.current[i];
      if (dog.hitCooldown > 0) dog.hitCooldown = Math.max(0, dog.hitCooldown - dt);
      if (dog.fxTimer > 0) dog.fxTimer = Math.max(0, dog.fxTimer - dt);
      const prevDogMood = dog.mood;

      if (dog.mood === 'tamed') {
        dog.moodTimer -= dt;
        dog.rotY += dt * 2.4;
        if (dog.fxTimer <= 0) {
          dog.fxTimer = 0.9;
          spawnBurst(dog.x, 1.0, dog.z, '#f472b6', 5);
        }
        if (dog.moodTimer <= 0) {
          dog.mood = 'patrol';
          dog.liveSnapped = false;
          dog.detectGauge = 0;
        }
      } else {
        let snackLure: RuntimeLure | null = null;
        let snackDist = 13.5;
        for (let li = 0; li < luresRef.current.length; li++) {
          const lr = luresRef.current[li];
          const d = Math.hypot(lr.x - dog.x, lr.z - dog.z);
          if (d < snackDist) {
            snackDist = d;
            snackLure = lr;
          }
        }
        if (snackLure) {
          if (snackDist < 1.35) {
            dog.mood = 'tamed';
            dog.moodTimer = 18;
            dog.detectGauge = 0;
            s.dogTameCount += 1;
            gameAudio.playConfirmSelect();
            spawnBurst(dog.x, 1.1, dog.z, '#f472b6', 18);
            onAffinityGain('k9');
            awardScoop(
              150,
              `【SR番犬懐柔】${dog.spec.name}が投げたお菓子でメロメロ懐きモード♡`,
              `[SR GOOD BOY] ${dog.spec.nameEn} fell head over paws for your tossed snack ♡`,
              'romance',
              {alignmentDelta: +12, majorFlash: true, cardId: 'k9_sweetheart'},
            );
            checkStageMissionComplete();
          } else {
            const nx = (snackLure.x - dog.x) / snackDist;
            const nz = (snackLure.z - dog.z) / snackDist;
            const nextX = dog.x + nx * (dog.spec.speed * 1.15) * dt;
            const nextZ = dog.z + nz * (dog.spec.speed * 1.15) * dt;
            if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
              dog.x = nextX;
              dog.z = nextZ;
            }
            dog.rotY = Math.atan2(nx, nz) + Math.PI;
          }
        } else {
          const dx = s.px - dog.x;
          const dz = s.pz - dog.z;
          const dist = Math.hypot(dx, dz);
          const effRange =
            dog.spec.visionRange *
            blackoutVisionMult *
            (isSneaking ? 0.72 : 1.0);
          let sniffsPlayer = false;
          if (!s.isHiding && dist < effRange && s.invulnTimer <= 0) {
            const fwdX = -Math.sin(dog.rotY);
            const fwdZ = -Math.cos(dog.rotY);
            const cosAngle = (dx * fwdX + dz * fwdZ) / Math.max(0.001, dist);
            if (
              dist < 3.2 ||
              (cosAngle > Math.cos(dog.spec.visionHalfAngle) &&
                hasLineOfSight(
                  dog.x,
                  dog.z,
                  s.px,
                  s.pz,
                  stage.walls,
                  isSneaking,
                ))
            ) {
              sniffsPlayer = true;
            }
          }

          if (sniffsPlayer) {
            dog.detectGauge = Math.min(1, dog.detectGauge + dt * 1.65);
            if (dog.detectGauge >= 1) {
              if (dog.mood !== 'alert') {
                dog.mood = 'alert';
                dog.moodTimer = 5.0;
                gameAudio.playErrorBuzz();
                s.lastHeadline = isEn
                  ? `[K9 ALERT] ${dog.spec.nameEn} sniffed through your disguise! Toss a snack!`
                  : `【番犬察知】${dog.spec.name}に変装を見破られた！お菓子を投げて懐柔せよ！`;
                s.lastHeadlineTone = 'alert';
              } else {
                dog.moodTimer = 4.0;
              }
            }
          } else {
            const decayMult = s.isHiding ? 2.5 : 1.0;
            dog.detectGauge = Math.max(0, dog.detectGauge - dt * 0.6 * decayMult);
            if (dog.mood === 'alert') {
              dog.moodTimer -= dt * decayMult;
              if (dog.moodTimer <= 0) {
                dog.mood = 'patrol';
                dog.detectGauge = 0;
              }
            }
          }

          if (dog.mood === 'alert') {
            activeAlerts += 1;
            const distToP = Math.hypot(s.px - dog.x, s.pz - dog.z);
            if (!s.isHiding && distToP > 0.5) {
              const nx = (s.px - dog.x) / distToP;
              const nz = (s.pz - dog.z) / distToP;
              const nextX =
                dog.x + nx * (dog.spec.speed * 1.25 * speedScale) * dt;
              const nextZ =
                dog.z + nz * (dog.spec.speed * 1.25 * speedScale) * dt;
              if (!isBlockedByWalls(nextX, nextZ, stage.walls, 0.45)) {
                dog.x = THREE.MathUtils.clamp(
                  nextX,
                  -stage.arenaHalfSize + 1,
                  stage.arenaHalfSize - 1,
                );
                dog.z = THREE.MathUtils.clamp(
                  nextZ,
                  -stage.arenaHalfSize + 1,
                  stage.arenaHalfSize - 1,
                );
              }
              dog.rotY = Math.atan2(nx, nz) + Math.PI;
            }
            if (
              !s.isHiding &&
              distToP < 1.25 &&
              s.invulnTimer <= 0 &&
              dog.hitCooldown <= 0
            ) {
              s.lives -= 1;
              s.invulnTimer = 2.4;
              s.shakeTimer = 0.35;
              s.comboCount = 0;
              s.comboTimer = 0;
              dog.hitCooldown = 2.5;
              dog.mood = 'patrol';
              dog.detectGauge = 0;
              gameAudio.playGeneralDamage();
              onDamageFlash();
              spawnBurst(s.px, 1.1, s.pz, '#ef4444', 18);
              s.lastHeadline = isEn
                ? `[K9 BUST] Caught by ${dog.spec.nameEn}! Lost a heart!`
                : `【番犬タックル】${dog.spec.name}に取り押さえられた！耐久ハート減少！`;
              s.lastHeadlineTone = 'alert';
              if (playMode === 'free_chaos') {
                s.lives = getConfig('startingLives');
                setGameState((prev) => ({...prev, lives: s.lives}));
              } else {
                setGameState((prev) => ({...prev, lives: s.lives}));
                if (s.lives <= 0) {
                  s.finished = true;
                  setGameState((prev) => ({
                    ...prev,
                    lives: 0,
                    status: 'GAME_OVER',
                    failReason: isEn
                      ? `Cornered by ${dog.spec.nameEn}!`
                      : `${dog.spec.name}に追い詰められて逮捕された！`,
                  }));
                  return;
                }
              }
            }
          } else {
            const wp = dog.spec.waypoints[dog.waypointIdx];
            const wdx = wp[0] - dog.x;
            const wdz = wp[1] - dog.z;
            const wDist = Math.hypot(wdx, wdz);
            if (wDist < 0.35) {
              dog.waitTimer += dt;
              if (dog.waitTimer > 0.5) {
                dog.waitTimer = 0;
                dog.waypointIdx =
                  (dog.waypointIdx + 1) % dog.spec.waypoints.length;
              }
            } else {
              const nx = wdx / wDist;
              const nz = wdz / wDist;
              dog.x += nx * dog.spec.speed * speedScale * dt;
              dog.z += nz * dog.spec.speed * speedScale * dt;
              const targetY = Math.atan2(nx, nz) + Math.PI;
              const turn =
                THREE.MathUtils.euclideanModulo(
                  targetY - dog.rotY + Math.PI,
                  Math.PI * 2,
                ) - Math.PI;
              dog.rotY += THREE.MathUtils.clamp(turn, -6 * dt, 6 * dt);
            }
          }
        }
      }

      if (dog.mood !== prevDogMood) dogsDirty = true;
      if (dog.groupRef) {
        const hop =
          dog.mood === 'tamed'
            ? Math.abs(Math.sin(clock.getElapsedTime() * 8)) * 0.22
            : 0;
        dog.groupRef.position.set(dog.x, hop, dog.z);
        dog.groupRef.rotation.y = dog.rotY;
      }
      if (dog.coneMeshRef) {
        dog.coneMeshRef.visible = dog.mood !== 'tamed';
        dog.coneMeshRef.scale.set(blackoutVisionMult, 1, blackoutVisionMult);
      }
      if (dog.coneMatRef) {
        dog.coneMatRef.color.set(dog.mood === 'alert' ? '#ef4444' : '#fb923c');
        dog.coneMatRef.opacity = dog.mood === 'alert' ? 0.45 : 0.25;
      }
    }

    s.alertCount = activeAlerts;

    if (moodsDirty) {
      const nextMoods: Record<string, NpcMood> = {};
      for (const n of npcsRef.current) nextMoods[n.spec.id] = n.mood;
      setNpcMoods(nextMoods);
    }
    if (dogsDirty) {
      const nextDogs: Record<string, DogMood> = {};
      for (const d of dogsRef.current) nextDogs[d.spec.id] = d.mood;
      setDogMoods(nextDogs);
    }

    // 10. Mailbox Goal Check
    if (s.mailboxUnlocked && !s.isHiding) {
      const mbDist = Math.hypot(
        stage.mailboxPos[0] - s.px,
        stage.mailboxPos[1] - s.pz,
      );
      if (mbDist < (stage.floorType === 'helipad' ? 2.6 : 2.15)) {
        const timeBonus = playMode === 'story' ? Math.ceil(s.timer) * 5 : 0;
        const finalStageScore = gameStateRef.current.score + timeBonus;
        onStageClearedStats(
          stage.level,
          s.stageScoop + timeBonus,
          stage.targetScoop,
          s.elapsedSec,
          !s.everAlerted,
        );
        onCareerDelta({totalClears: 1});
        spawnBurst(stage.mailboxPos[0], 2.0, stage.mailboxPos[1], '#34d399', 26);

        if (stage.level >= TOTAL_LEVELS) {
          // Stage 4 Rooftop Helicopter Liftoff & Confetti Parade Celebration Cutscene!
          gameAudio.playVictoryFanfare();
          s.celebrating = true;
          s.celebrationTimer = 2.4;
          s.pendingVictoryScore = finalStageScore;
          setCelebratingVisual(true);
          pVisual.visible = false;
          for (const n of npcsRef.current) {
            n.mood = 'charmed';
            n.moodTimer = 99;
          }
          setNpcMoods(
            Object.fromEntries(npcsRef.current.map((n) => [n.spec.id, 'charmed'])),
          );
          return;
        } else {
          s.finished = true;
          gameAudio.playLevelUpStinger();
          setGameState((prev) => ({
            ...prev,
            score: finalStageScore,
            status: 'LEVEL_COMPLETE',
            alignment: s.alignment,
            romanceTotal: (prev.romanceTotal ?? 0) + s.romanceCount,
            ambushTotal: (prev.ambushTotal ?? 0) + s.ambushCount,
            bribeTotal: (prev.bribeTotal ?? 0) + s.bribeCount,
            coupleTotal: (prev.coupleTotal ?? 0) + s.coupleCount,
            triangleTotal: (prev.triangleTotal ?? 0) + s.triangleCount,
            scuffleTotal: (prev.scuffleTotal ?? 0) + s.scuffleCount,
            directorHitTotal: Boolean(prev.directorHitTotal || s.directorHit),
            musicalTotal: Boolean(prev.musicalTotal || s.musicalAwarded),
          }));
        }
        return;
      }
    }

    // 11. Particles
    if (particleMeshRef.current) {
      const pool = particlesRef.current;
      let anyUpdated = false;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.active) {
          particleDummy.position.set(0, -30, 0);
          particleDummy.scale.setScalar(0.001);
          particleDummy.updateMatrix();
          particleMeshRef.current.setMatrixAt(i, particleDummy.matrix);
          continue;
        }
        anyUpdated = true;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          particleDummy.position.set(0, -30, 0);
          particleDummy.scale.setScalar(0.001);
          particleDummy.updateMatrix();
          particleMeshRef.current.setMatrixAt(i, particleDummy.matrix);
          continue;
        }
        p.vy -= 7.5 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.1, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const shrink = 1 - p.life / p.maxLife;
        particleDummy.position.set(p.x, p.y, p.z);
        particleDummy.rotation.set(p.life * 6, p.life * 4, 0);
        particleDummy.scale.setScalar(p.size * shrink);
        particleDummy.updateMatrix();
        particleMeshRef.current.setMatrixAt(i, particleDummy.matrix);
        particleColor.set(p.color);
        particleMeshRef.current.setColorAt(i, particleColor);
      }
      if (anyUpdated) {
        particleMeshRef.current.instanceMatrix.needsUpdate = true;
        if (particleMeshRef.current.instanceColor) {
          particleMeshRef.current.instanceColor.needsUpdate = true;
        }
      }
    }

    // 12. Camera (supports Normal / Wide Tactical / Close Cinematic Presets!)
    const aspect = size.width / Math.max(1, size.height);
    const pull =
      aspect < 1 ? Math.min(1.48, 1 / Math.sqrt(Math.max(aspect, 0.45))) : 1;
    const preset = cameraPresetRef.current;
    const presetY = preset === 'wide' ? 1.42 : preset === 'close' ? 0.72 : 1.0;
    const presetZ = preset === 'wide' ? 1.26 : preset === 'close' ? 0.76 : 1.0;
    const sneakZoom = isSneaking || s.isHiding ? 0.92 : 1.0;
    const hitstopZoom = s.hitstopTimer > 0 ? 0.84 : 1.0;
    const shakeX = s.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;
    const shakeZ = s.shakeTimer > 0 ? (Math.random() - 0.5) * 0.45 : 0;

    camDesired.set(
      s.px + getConfig('cameraX') + shakeX,
      getConfig('cameraY') * pull * sneakZoom * presetY * hitstopZoom,
      s.pz + getConfig('cameraZ') * pull * sneakZoom * presetZ * hitstopZoom + shakeZ,
    );
    camera.position.lerp(camDesired, Math.min(1, CAMERA_LERP_RATE * dt));
    camLookAt.set(s.px, PLAYER_EYE_HEIGHT, s.pz);
    camera.lookAt(camLookAt);

    // 13. Throttled HUD Sync
    s.statsSyncAccum += dt;
    if (s.statsSyncAccum >= 0.12) {
      s.statsSyncAccum = 0;
      if (s.safeClues !== safeCluesVisual) {
        setSafeCluesVisual(s.safeClues);
      }
      const comboMult =
        s.comboCount >= 4
          ? 2.0
          : s.comboCount === 3
            ? 1.5
            : s.comboCount === 2
              ? 1.25
              : 1.0;
      const invHalf = 1 / Math.max(1, stage.arenaHalfSize);
      const radarBlips: RadarBlip[] = [
        {
          x: THREE.MathUtils.clamp(s.px * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(s.pz * invHalf, -1, 1),
          kind: 'player',
        },
        {
          x: THREE.MathUtils.clamp(stage.breakerPos[0] * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(stage.breakerPos[1] * invHalf, -1, 1),
          kind: 'breaker',
        },
        {
          x: THREE.MathUtils.clamp(stage.micPos[0] * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(stage.micPos[1] * invHalf, -1, 1),
          kind: 'mic',
        },
        ...(s.safeOpened
          ? []
          : [
              {
                x: THREE.MathUtils.clamp(stage.safePos[0] * invHalf, -1, 1),
                z: THREE.MathUtils.clamp(stage.safePos[1] * invHalf, -1, 1),
                kind: 'safe' as const,
              },
            ]),
        {
          x: THREE.MathUtils.clamp(stage.mailboxPos[0] * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(stage.mailboxPos[1] * invHalf, -1, 1),
          kind: 'postbox',
        },
        ...stage.ducts.map((dp) => ({
          x: THREE.MathUtils.clamp(dp[0] * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(dp[1] * invHalf, -1, 1),
          kind: 'duct' as const,
        })),
        ...npcsRef.current.map((n) => ({
          x: THREE.MathUtils.clamp(n.x * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(n.z * invHalf, -1, 1),
          kind: (n.mood === 'rendezvous' ||
          n.mood === 'triangle' ||
          n.mood === 'scuffle'
            ? 'drama'
            : n.spec.role === 'director'
              ? 'director'
              : n.spec.role === 'rival_paparazzi'
                ? 'rival'
                : 'guard') as RadarBlip['kind'],
        })),
        ...dogsRef.current.map((d) => ({
          x: THREE.MathUtils.clamp(d.x * invHalf, -1, 1),
          z: THREE.MathUtils.clamp(d.z * invHalf, -1, 1),
          kind: 'dog' as const,
        })),
      ];

      const nearbyPrompt = s.isHiding
        ? isEn
          ? '📦 Hiding in Locker! (Space / Move to exit)'
          : '📦 ロッカー潜伏中！（Space/移動で出る）'
        : liveSnapCardId
          ? getText(langRef.current).liveSnapHud
          : nearestDog && s.snacks > 0
          ? isEn
            ? `🐕 ${dogName(nearestDog.spec, langRef.current)}: E/K to Tame with Snack!`
            : `🐕 ${dogName(nearestDog.spec, langRef.current)}: E/Kでお菓子懐柔♡`
          : nearestNpc
            ? nearestNpc.spec.role === 'informant'
              ? isEn
                ? `${npcName(nearestNpc.spec, langRef.current)}: ♡ E/K for Intel & Snacks`
                : `${npcName(nearestNpc.spec, langRef.current)}: ♡恋文でネタ＆お菓子獲得`
              : isEn
                ? `${npcName(nearestNpc.spec, langRef.current)}: ★Bonk / ♡Love${s.snacks > 0 ? '・Bribe' : ''}`
                : `${npcName(nearestNpc.spec, langRef.current)}: ★不意打ち / ♡恋文${s.snacks > 0 ? '・買収' : ''}`
            : s.inCardboardBox
              ? isEn
                ? '📦 In Stealth Box! Stand still = 100% invisible (Space/J to drop)'
                : '📦 ダンボール潜伏中！止まれば完全無敵（Space/Jで脱ぐ）'
              : isNearEavesdrop
                ? isEn
                  ? '☕ E/K: Eavesdrop on Guard Coffee Gossip!'
                  : '☕ E/Kで休憩中の看守の恋バナを盗み聞き！'
                : isNearTunnel
                  ? isEn
                    ? s.tunnelDigs >= 3
                      ? '🕳️ Space/J: Take Secret Escape Tunnel!'
                      : `🥄 Space/J: Dig Escape Tunnel (${s.tunnelDigs}/3)`
                    : s.tunnelDigs >= 3
                      ? '🕳️ Space/Jで脱獄トンネルショートカット！'
                      : `🥄 Space/Jで脱獄トンネルを掘る (${s.tunnelDigs}/3)`
                  : isNearBox
                    ? isEn
                      ? '📦 Space/J: Put on Cardboard Stealth Box!'
                      : '📦 Space/Jでダンボール箱を被って移動隠密！'
                    : isNearSafe
                  ? isEn
                    ? '🔐 Space/J: Crack Warden’s Secret Safe (MEGA SCOOP!)'
                    : '🔐 Space/Jで所長の秘密金庫を開錠（特大スクープ!!）'
              : isNearBreaker
                ? isEn
                  ? '⚡ Space/J: Flip Power Breaker (Kills Cameras +35%)'
                  : '⚡ Space/Jで停電ブレーカー作動（カメラ停止＆+35%！）'
              : isNearMic
                ? isEn
                  ? '🎙️ Space/J: Fake PA Announcement (Rally All Guards!)'
                  : '🎙️ Space/Jで偽放送アナウンス（全看守を中央へ誘導！）'
                : nearDuctIdx >= 0
                  ? isEn
                    ? '🌀 Space/J: Dive into Air Vent Warp!'
                    : '🌀 Space/Jで通気口ダクトへ瞬間ワープ！'
                : nearestHideWall
                  ? isEn
                    ? '📦 Space/J: Hide in Locker!'
                    : '📦 Space/Jでロッカー潜伏！'
                  : s.mailboxUnlocked
                    ? isEn
                      ? '📮 Follow the green arrow to the Postbox!'
                      : '📮 緑の矢印を辿って光る投函ポストへ！'
                    : s.snacks > 0
                      ? isEn
                        ? '🍪 E/K: Toss a Snack to lure guards & K9s'
                        : '🍪 E/Kでお菓子を投げて看守＆番犬をおびき寄せ'
                      : '';

      onStatsSync({
        stageScoop: s.stageScoop,
        targetScoop: stage.targetScoop,
        snacks: s.snacks,
        roses: s.roses,
        bananas: s.bananas,
        decoys: s.decoys,
        inCardboardBox: s.inCardboardBox,
        nearCardboardBox: isNearBox,
        tunnelDigs: s.tunnelDigs,
        nearTunnel: isNearTunnel,
        nearEavesdrop: isNearEavesdrop,
        coffeeBreakActive: s.coffeeTimer > 0,
        celebrationActive: s.celebrating,
        safeClues: s.safeClues,
        safeCluesNeeded: s.safeCluesNeeded,
        safeOpened: s.safeOpened,
        nearSafe: isNearSafe,
        wantedLevel: s.wantedLevel,
        destinedPairLabel: isEn ? destinedPair.labelEn : destinedPair.labelJa,
        destinedPairDone: s.destinedPairDone,
        romanceCount: s.romanceCount,
        ambushCount: s.ambushCount,
        bribeCount: s.bribeCount,
        coupleCount: s.coupleCount,
        triangleCount: s.triangleCount,
        scuffleCount: s.scuffleCount,
        lureCount: s.lureCount,
        dogTameCount: s.dogTameCount,
        bestShotCount: s.bestShotCount,
        directorHit: s.directorHit,
        missionCompleted: s.missionCompleted,
        missionLabel: isEn ? stage.mission.titleEn : stage.mission.titleJa,
        alignment: s.alignment,
        fameBonusActive: Math.abs(s.alignment) >= 40,
        comboCount: s.comboCount,
        comboMult,
        comboRemainRatio:
          s.comboCount > 0 ? THREE.MathUtils.clamp(s.comboTimer / 12.0, 0, 1) : 0,
        feverActive: s.feverActive,
        allyName: s.allyName,
        bodyguardName: s.bodyguardName,
        activeHappening: s.activeHappening,
        activeGadget: activeGadgetRef.current,
        activeLetter: activeLetterRef.current,
        blackoutTimer: Math.ceil(s.blackoutTimer),
        breakerReady: s.breakerCooldown <= 0,
        nearBreaker: isNearBreaker,
        nearMic: isNearMic,
        micReady: s.micCooldown <= 0,
        broadcastTimer: Math.ceil(s.broadcastTimer),
        nearDuct: nearDuctIdx >= 0,
        ductReady: s.ductCooldown <= 0,
        isHiding: s.isHiding,
        nearHideSpot: Boolean(nearestHideWall),
        nearNpc: Boolean(nearestNpc) || Boolean(nearestDog && s.snacks > 0),
        liveSnapReady: Boolean(liveSnapCardId),
        liveSnapQuality,
        liveSnapTargetLabel: liveSnapLabel,
        disguiseRank: s.disguiseRank,
        hasGuardCap: s.disguiseTimer > 0,
        hasBaton: s.batonTimer > 0,
        mailboxUnlocked: s.mailboxUnlocked,
        disguiseTimer: Math.ceil(s.disguiseTimer),
        lastHeadline: s.lastHeadline,
        lastHeadlineTone: s.lastHeadlineTone,
        alertCount: s.alertCount,
        nearbyPrompt,
        radarBlips,
      });
    }
  });

  const spawnPosition = useMemo<[number, number, number]>(
    () => [stage.spawnPos[0], 0.1, stage.spawnPos[1]],
    [stage.spawnPos],
  );

  const activeBg = isBlackoutVisual
    ? '#190b24'
    : feverVisual
      ? '#2b0933'
      : stage.themeBg;

  return (
    <group>
      <color attach="background" args={[activeBg]} />
      <fog attach="fog" args={[activeBg, 24, 62]} />

      <PrisonEnvironment
        stage={stage}
        mailboxUnlocked={mailboxUnlocked}
        isPaused={isPaused}
        showWorldLabels={showWorldLabels}
        lang={lang}
        nearHideWallId={nearHideWallId}
        activeHideWallId={activeHideWallId}
        isBlackout={isBlackoutVisual}
        breakerReady={breakerReadyVisual}
        nearBreaker={nearBreakerVisual}
        micReady={micReadyVisual}
        isBroadcasting={isBroadcastingVisual}
        nearMic={nearMicVisual}
        safeClues={safeCluesVisual}
        safeCluesNeeded={simRef.current.safeCluesNeeded}
        safeOpened={safeOpenedVisual}
        nearSafe={nearSafeVisual}
        ductReady={ductReadyVisual}
        nearDuctIdx={nearDuctIdxVisual}
        tunnelDigs={tunnelDigsVisual}
        nearTunnel={nearTunnelVisual}
        coffeeBreakActive={coffeeBreakVisual}
        nearEavesdrop={nearEavesdropVisual}
        celebrating={celebratingVisual}
      />

      {showWorldLabels && activeHidePos && (
        <Html position={activeHidePos} center zIndexRange={[10, 0]}>
          <div className="px-2.5 py-0.5 rounded-full bg-cyan-950/95 border border-cyan-300 text-cyan-100 text-[11px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none">
            {getText(lang).hidingWorldBadge}
          </div>
        </Html>
      )}

      {showWorldLabels &&
        popups.map((p) => (
          <Html
            key={p.id}
            position={[p.x, p.y, p.z]}
            center
            zIndexRange={[10, 0]}>
            <div
              className={`px-2 py-0.5 rounded-full border text-xs font-black whitespace-nowrap shadow-lg pointer-events-none select-none animate-bounce ${p.colorClass}`}>
              {p.text}
            </div>
          </Html>
        ))}

      {/* 3D Mini-Drama Comedic Speech Bubbles */}
      {showWorldLabels &&
        speechBubbles.map((sb) => (
          <Html
            key={sb.id}
            position={[sb.x, sb.y, sb.z]}
            center
            zIndexRange={[10, 0]}>
            <div
              className={`px-2.5 py-1 rounded-2xl border-2 text-[11px] font-black whitespace-nowrap shadow-xl pointer-events-none select-none ${sb.colorClass}`}>
              {sb.text}
            </div>
          </Html>
        ))}

      <mesh
        ref={soundRippleRef}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}>
        <ringGeometry args={[0.85, 1.0, 28]} />
        <meshBasicMaterial
          ref={soundRippleMatRef}
          color="#fbbf24"
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* 3D Postbox Guide Arrow */}
      <group ref={postArrowRef} visible={false}>
        <mesh position={[0, 0, -1.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.32, 0.72, 4]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#10b981"
            emissiveIntensity={1.2}
          />
        </mesh>
        <mesh position={[0, 0, -1.02]}>
          <boxGeometry args={[0.16, 0.08, 0.42]} />
          <meshStandardMaterial
            color="#6ee7b7"
            emissive="#10b981"
            emissiveIntensity={0.9}
          />
        </mesh>
      </group>

      {/* Player Physics Rig */}
      <RigidBody
        ref={playerBodyRef}
        colliders={false}
        mass={1}
        type="dynamic"
        position={spawnPosition}
        linearDamping={0}
        lockRotations>
        <CapsuleCollider
          args={[0.45, 0.38]}
          position={[0, 0.83, 0]}
          friction={0}
        />
        <group ref={playerVisualRef}>
          {inBoxVisual ? (
            <group>
              <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.08, 1.15, 1.08]} />
                <meshStandardMaterial color="#b47b44" roughness={0.88} />
              </mesh>
              <mesh position={[0, 1.31, 0]}>
                <boxGeometry args={[1.09, 0.03, 0.18]} />
                <meshStandardMaterial color="#fde68a" />
              </mesh>
              <mesh position={[0, 0.92, -0.55]}>
                <boxGeometry args={[0.42, 0.12, 0.03]} />
                <meshStandardMaterial color="#09090b" />
              </mesh>
            </group>
          ) : (
            <HumanoidCharacter
              state={playerAnim}
              toolType={hasBatonVisual ? 'sword' : 'none'}
              skinColor="#fde0c3"
              clothesColor={
                disguiseRankVisual === 2
                  ? '#f8fafc'
                  : disguiseRankVisual === 1
                    ? '#2563eb'
                    : outfitMeta.clothesColor
              }
              pantsColor={
                disguiseRankVisual === 2
                  ? '#881337'
                  : disguiseRankVisual === 1
                    ? '#0f172a'
                    : outfitMeta.pantsColor
              }
            />
          )}
          {outfit === 'legend_paparazzi' && (
            <group position={[0, 1.25, -0.27]}>
              <mesh castShadow>
                <boxGeometry args={[0.28, 0.18, 0.14]} />
                <meshStandardMaterial
                  color="#18181b"
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[0, 0, -0.09]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 0.1, 10]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#facc15"
                  emissiveIntensity={0.7}
                  metalness={0.9}
                />
              </mesh>
            </group>
          )}
          {disguiseRankVisual > 0 && (
            <group position={[0, 2.02, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.25, 0.22, 0.14, 12]} />
                <meshStandardMaterial
                  color={disguiseRankVisual === 2 ? '#881337' : '#0f172a'}
                  roughness={0.45}
                />
              </mesh>
              <mesh position={[0, -0.05, -0.22]}>
                <boxGeometry args={[0.3, 0.04, 0.2]} />
                <meshStandardMaterial color="#111827" roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.02, -0.24]}>
                <boxGeometry args={[0.09, 0.09, 0.04]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#facc15"
                  emissiveIntensity={disguiseRankVisual === 2 ? 1.2 : 0.6}
                />
              </mesh>
              {disguiseRankVisual === 2 && (
                <mesh position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.27, 0.26, 0.07, 12]} />
                  <meshStandardMaterial
                    color="#facc15"
                    emissive="#eab308"
                    emissiveIntensity={0.9}
                    metalness={0.9}
                  />
                </mesh>
              )}
            </group>
          )}
          <pointLight
            color={isBlackoutVisual ? '#f9a8d4' : '#ffe0b5'}
            intensity={isBlackoutVisual ? 34 : 28}
            distance={14}
            decay={1.2}
            position={[0, 2.2, 0]}
            castShadow={false}
          />
          {/* Subtle X-Ray Silhouette Halo so Player stays readable behind tall north walls & pillars */}
          <mesh position={[0, 1.15, 0]} renderOrder={50}>
            <capsuleGeometry args={[0.32, 0.85, 4, 8]} />
            <meshBasicMaterial
              color={isSneakingVisual ? '#38bdf8' : '#fde047'}
              transparent
              opacity={0.14}
              depthTest={false}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={stealthRingRef}
            position={[0, 0.06, 0]}
            rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.72, 24]} />
            <meshBasicMaterial
              color={
                isSneakingVisual
                  ? '#38bdf8'
                  : disguiseRankVisual === 2
                    ? '#fef08a'
                    : isBlackoutVisual
                      ? '#f472b6'
                      : disguiseRankVisual === 1
                        ? '#facc15'
                        : '#fb923c'
              }
              transparent
              opacity={
                isSneakingVisual || isBlackoutVisual || disguiseRankVisual === 2
                  ? 0.85
                  : 0.45
              }
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </RigidBody>

      {/* Humanoid NPCs (including Final Boss Director in Stage 3) */}
      {stage.npcs.map((spec) => (
        <NpcVisual
          key={spec.id}
          spec={spec}
          mood={npcMoods[spec.id] ?? 'patrol'}
          lang={lang}
          showWorldLabels={showWorldLabels}
          isTargetable={targetNpcId === spec.id}
          registerRefs={registerNpcRefs}
        />
      ))}

      {/* 360° Rotating Security Searchlight Cameras */}
      {stage.cameras.map((spec) => (
        <SecurityCameraVisual
          key={spec.id}
          spec={spec}
          isBlackout={isBlackoutVisual}
          registerRefs={registerCameraRefs}
        />
      ))}

      {/* Guard Dogs */}
      {stage.dogs.map((spec) => (
        <GuardDogVisual
          key={spec.id}
          spec={spec}
          mood={dogMoods[spec.id] ?? 'patrol'}
          lang={lang}
          showWorldLabels={showWorldLabels}
          registerRefs={registerDogRefs}
        />
      ))}

      {/* Pickups */}
      {pickupsState.map((pk) => (
        <PickupMesh key={pk.id} pickup={pk} isPaused={isPaused} />
      ))}

      {/* Thrown Snack Lures */}
      {luresVisual.map((lr) => (
        <LureMesh key={lr.id} lure={lr} isPaused={isPaused} />
      ))}

      {/* Slippery Banana Peel Traps */}
      {bananaTrapsVisual.map((bt) => (
        <BananaTrapMesh key={bt.id} trap={bt} isPaused={isPaused} />
      ))}

      {/* Pushable 3D Meal Cart Barricade */}
      <MealCartVisual
        cartGroupRef={cartGroupRef}
        initialPos={stage.cartPos}
        showWorldLabels={showWorldLabels}
        lang={lang}
      />

      {/* Wearable Cardboard Stealth Box on Floor */}
      <FloorCardboardBox
        position={boxPosVisual}
        near={nearBoxVisual}
        visible={!inBoxVisual}
        showWorldLabels={showWorldLabels}
        lang={lang}
      />

      {/* Deployed Decoy Mannequins */}
      {decoysVisual.map((dc) => (
        <DecoyMannequinMesh
          key={dc.id}
          decoy={dc}
          showWorldLabels={showWorldLabels}
          lang={lang}
        />
      ))}

      {/* Instanced Burst Particles */}
      <instancedMesh
        ref={particleMeshRef}
        args={[undefined, undefined, PARTICLE_COUNT]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
    </group>
  );
}

function SunLight({isBlackout}: {isBlackout: boolean}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const {camera} = useThree();

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    camera.getWorldDirection(sunForward);
    sunFocus
      .copy(camera.position)
      .addScaledVector(sunForward, SUN_FOCUS_DISTANCE);
    sunFocus.y = 0;

    light.position.set(
      sunFocus.x + SUN_OFFSET[0],
      sunFocus.y + SUN_OFFSET[1],
      sunFocus.z + SUN_OFFSET[2],
    );
    light.target.position.copy(sunFocus);
    light.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={getConfig('sunIntensity')}
      color={isBlackout ? '#d8b4fe' : getConfig('sunColor')}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-near={0.5}
      shadow-camera-far={80}
      shadow-camera-left={-SUN_SHADOW_EXTENT}
      shadow-camera-right={SUN_SHADOW_EXTENT}
      shadow-camera-top={SUN_SHADOW_EXTENT}
      shadow-camera-bottom={-SUN_SHADOW_EXTENT}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
    />
  );
}

function canCreateWebGLContext(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

function WebGlUnavailableFallback() {
  return (
    <div
      role="alert"
      className="w-full h-full flex items-center justify-center bg-zinc-950 text-zinc-300 p-6 text-center text-sm">
      3D Graphics Unavailable / 3Dグラフィックスが利用できません。
    </div>
  );
}

const WEBGL_CONTEXT_ERROR_RE = /webgl2? context/i;

class CanvasErrorBoundary extends Component<
  {readonly children: React.ReactNode},
  {readonly error: Error | null}
> {
  state: {readonly error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error): void {
    if (WEBGL_CONTEXT_ERROR_RE.test(error?.message ?? '')) {
      console.error(error);
    }
  }

  render() {
    const {error} = this.state;
    if (error) {
      if (!WEBGL_CONTEXT_ERROR_RE.test(error.message ?? '')) {
        throw error;
      }
      return <WebGlUnavailableFallback />;
    }
    return this.props.children;
  }
}

const INITIAL_CAMERA = {
  fov: getConfig('fov'),
  near: 0.1,
  far: 200,
  position: [
    getConfig('cameraX'),
    getConfig('cameraY'),
    getConfig('cameraZ'),
  ] as [number, number, number],
};

export function Game({
  gameState,
  setGameState,
  gameStateRef,
  externalInputRef,
  touchRef,
  isPaused,
  showWorldLabels,
  assistOnRef,
  lang,
  outfit,
  playMode,
  difficulty,
  activeDirective,
  activeGadgetRef,
  activeLetterRef,
  cameraPresetRef,
  upgradesRef,
  onCycleGadget,
  onCycleLetter,
  onCycleCamera,
  onStatsSync,
  onLaunchBeatChange,
  onDamageFlash,
  onScoopFlash,
  onRelationEvent,
  onLiveComment,
  onAchievementEvent,
  onAffinityGain,
  onCareerDelta,
  onStageClearedStats,
}: {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  exitChat?: (payload: Record<string, unknown>) => Promise<void>;
  gameStateRef: MutableRefObject<GameState>;
  externalInputRef?: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  isPaused: boolean;
  showWorldLabels: boolean;
  assistOnRef: MutableRefObject<boolean>;
  lang: Lang;
  outfit: PlayerOutfitId;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  activeDirective: DirectiveCardId | null;
  activeGadgetRef: MutableRefObject<GadgetMode>;
  activeLetterRef: MutableRefObject<LetterType>;
  cameraPresetRef: MutableRefObject<CameraPreset>;
  upgradesRef: MutableRefObject<UpgradeLevels>;
  onCycleGadget: () => void;
  onCycleLetter: () => void;
  onCycleCamera: () => void;
  onStatsSync: (stats: PrisonStats) => void;
  onLaunchBeatChange: (label: string) => void;
  onDamageFlash: () => void;
  onScoopFlash: (
    headline: string,
    points: number,
    tone: ScoopTone,
    cardId?: ScoopCardId,
    isFoil?: boolean,
  ) => void;
  onRelationEvent: (
    from: string,
    to: string,
    kind: RelationLink['kind'],
  ) => void;
  onLiveComment: (text: string, tone: ScoopTone) => void;
  onAchievementEvent: (kind: 'banana_slip' | 'director_charmed') => void;
  onAffinityGain: (castKey: string) => void;
  onCareerDelta: (delta: Partial<CareerStats>) => void;
  onStageClearedStats: (
    level: number,
    stageScoop: number,
    targetScoop: number,
    elapsedSec: number,
    zeroAlerts: boolean,
  ) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useInput(containerRef, {enabled: true, externalInputRef});
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);
  const [isBlackout, setIsBlackout] = useState(false);
  const [isFever, setIsFever] = useState(false);

  const createGlRenderer = useCallback(
    (defaultProps: Record<string, unknown>) => {
      try {
        const context =
          !defaultProps.context &&
          defaultProps.canvas instanceof HTMLCanvasElement
            ? (defaultProps.canvas.getContext('webgl2', {
                alpha: false,
                antialias: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }) ?? undefined)
            : undefined;
        const renderer = new THREE.WebGLRenderer({
          ...defaultProps,
          ...(context ? {context} : {}),
          alpha: false,
          antialias: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        return renderer;
      } catch (err) {
        console.error(err);
        setWebGlAvailable(false);
        return new Promise<never>(() => {}) as unknown as THREE.WebGLRenderer;
      }
    },
    [],
  );

  return (
    <div ref={containerRef} className="w-full h-full canvas-wrapper">
      {webGlAvailable ? (
        <CanvasErrorBoundary>
          <Canvas
            shadows
            dpr={[1, 1.25]}
            camera={INITIAL_CAMERA}
            gl={createGlRenderer}
            className="w-full h-full block">
            <Suspense fallback={null}>
              <ambientLight
                color={
                  isBlackout
                    ? '#701a75'
                    : isFever
                      ? '#a21caf'
                      : getConfig('ambientColor')
                }
                intensity={getConfig('ambientIntensity')}
              />
              <SunLight isBlackout={isBlackout || isFever} />
              <hemisphereLight
                color={
                  isBlackout
                    ? '#c084fc'
                    : isFever
                      ? '#f472b6'
                      : getConfig('hemiSkyColor')
                }
                groundColor={
                  isBlackout
                    ? '#3b0764'
                    : isFever
                      ? '#854d0e'
                      : getConfig('hemiGroundColor')
                }
                intensity={getConfig('hemiIntensity')}
              />

              <Physics
                gravity={[0, getConfig('gravity'), 0]}
                timeStep={1 / 60}
                interpolate={false}
                paused={isPaused}>
                <Scene
                  gameState={gameState}
                  setGameState={setGameState}
                  inputRef={inputRef}
                  touchRef={touchRef}
                  gameStateRef={gameStateRef}
                  isPaused={isPaused}
                  showWorldLabels={showWorldLabels}
                  assistOnRef={assistOnRef}
                  lang={lang}
                  outfit={outfit}
                  playMode={playMode}
                  difficulty={difficulty}
                  activeDirective={activeDirective}
                  activeGadgetRef={activeGadgetRef}
                  activeLetterRef={activeLetterRef}
                  cameraPresetRef={cameraPresetRef}
                  upgradesRef={upgradesRef}
                  onCycleGadget={onCycleGadget}
                  onCycleLetter={onCycleLetter}
                  onCycleCamera={onCycleCamera}
                  onStatsSync={onStatsSync}
                  onLaunchBeatChange={onLaunchBeatChange}
                  onDamageFlash={onDamageFlash}
                  onScoopFlash={onScoopFlash}
                  onRelationEvent={onRelationEvent}
                  onLiveComment={onLiveComment}
                  onAchievementEvent={onAchievementEvent}
                  onAffinityGain={onAffinityGain}
                  onCareerDelta={onCareerDelta}
                  onStageClearedStats={onStageClearedStats}
                  onBlackoutVisualChange={setIsBlackout}
                  onFeverVisualChange={setIsFever}
                />
              </Physics>

              <EffectComposer multisampling={4}>
                <Bloom
                  luminanceThreshold={1}
                  luminanceSmoothing={0.85}
                  intensity={isFever ? 0.72 : isBlackout ? 0.65 : 0.42}
                  mipmapBlur
                />
              </EffectComposer>
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback />
      )}
    </div>
  );
}
