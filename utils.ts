import * as THREE from 'three';

export {
  BackgroundMusic,
  createSeamlessLoopBuffer,
  scanAudioBoundaries,
  type AudioBoundaries,
  type BackgroundMusicProps,
  type SeamlessLoopResult,
} from './utils/bgm';
export {
  MenuOverlay,
  Overlay,
  clamp,
  createFixedStepper,
  drawAsset,
  drawBackground,
  formatTime,
  gameAudio,
  prepareCanvas,
  shuffle,
  useAssets,
  useAutoFocus,
  useInput,
  useIsMobile,
  useModalDialog,
  useOverlayFocusNavigation,
  type Entity,
  type GamePhase,
  type GameState,
  type InputAction,
  type InputSnapshot,
  type MenuOverlayProps,
  type MusicTrack,
  type OverlayProps,
  type OverlayTone,
  type PointerState,
  type Position,
  type SpriteConfig,
} from './utils/helper';
export {
  getPlaygroundBootState,
  getPlaygroundLocale,
  syncDocumentLocaleDirection,
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
  type BaseGameState,
  type BooleanConfigEntry,
  type ColorConfigEntry,
  type ConfigEntry,
  type ConfigValues,
  type GameConfig,
  type HostPlaygroundBootState,
  type NumberConfigEntry,
  type PlaygroundBootState,
  type PlaygroundResumeState,
  type SelectConfigEntry,
  type UsePlaygroundResumeOptions,
  type Vector2ConfigEntry,
} from './utils/sdk';

export function degToRad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function radToDeg(rad: number): number {
  return rad * (180 / Math.PI);
}

export function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randomInt(min: number, max: number): number {
  return Math.floor(randomRange(min, max + 1));
}

export function createSeededRandom(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

function finite(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

export function toVec3(v: Vec3): Vec3 {
  return {
    x: finite(v.x),
    y: finite(v.y),
    z: finite(v.z),
  };
}

export function toQuat(q: Quat): Quat {
  const {x, y, z, w} = q;
  const lenSq = x * x + y * y + z * z + w * w;
  if (!Number.isFinite(lenSq) || lenSq <= 1e-12) {
    return {x: 0, y: 0, z: 0, w: 1};
  }
  const len = Math.sqrt(lenSq);
  return {
    x: x / len,
    y: y / len,
    z: z / len,
    w: w / len,
  };
}

export function isBodyAlive(
  body: {isValid(): boolean} | null | undefined,
): boolean {
  try {
    return Boolean(body?.isValid());
  } catch {
    return false;
  }
}

export const tempVec3 = new THREE.Vector3();
export const tempVec3B = new THREE.Vector3();
export const tempQuat = new THREE.Quaternion();
export const tempMatrix = new THREE.Matrix4();
export const tempEuler = new THREE.Euler();
