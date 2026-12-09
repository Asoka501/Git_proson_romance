/**
 * P1 World Loop — Live In-World 3D Scoop Bulletin Board & Dynamic Wanted Poster!
 *
 * Mounts on the North perimeter wall of every stage & Action Gym:
 * - Features a heavy mahogany & brass corkboard frame, overhead twin gallery lamps,
 *   crimson editorial header sign, detective red yarn strings & 4 pinned displays:
 *     * 3 Live 3D Photo Slots dynamically updated with the player's REAL `[P]` captured
 *       Tabloid PNGs (`CapturedTabloidPhoto.dataUrl`)!
 *     * 1 Dynamic "MOST WANTED" Poster updating live with Wanted Level (★0–★5),
 *       current Scoop Bounty, and Reporter Alignment Title!
 * - Flashes warmly when a new scoop photo is pinned live during the night!
 */
import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import type {CapturedTabloidPhoto} from '../engine/photoScoring';
import {getPropPbrSet} from '../engine/pbrMaterialFactory';
import type {Lang} from '../types';

const cachedPlaceholderMap = new Map<string, THREE.CanvasTexture>();

function getCorkBoardTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = 'bulletin_cork_v1';
  const hit = cachedPlaceholderMap.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 192;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#a06c3c';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 53) % W;
      const y = (i * 97) % H;
      const sz = 1 + (i % 3);
      ctx.fillStyle =
        i % 2 === 0 ? 'rgba(65, 36, 14, 0.22)' : 'rgba(245, 206, 152, 0.18)';
      ctx.fillRect(x, y, sz, sz);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    cachedPlaceholderMap.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

function getHeaderSignTexture(lang: Lang): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `bulletin_header_${lang}`;
  const hit = cachedPlaceholderMap.get(key);
  if (hit) return hit;

  try {
    const W = 512;
    const H = 96;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#9f1239';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, W - 12, H - 12);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      lang === 'en'
        ? '📰 PRISON DAILY — LIVE SCOOPS & WANTED'
        : '📰 監獄朝刊 — 生激写スクープ＆指名手配板',
      W * 0.5,
      H * 0.52,
    );

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    cachedPlaceholderMap.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

function getEmptySlotTexture(slotIdx: number, lang: Lang): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const key = `bulletin_empty_${slotIdx}_${lang}`;
  const hit = cachedPlaceholderMap.get(key);
  if (hit) return hit;

  try {
    const W = 256;
    const H = 192;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.setLineDash([]);

    ctx.fillStyle = '#be123c';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'en' ? `SCOOP SLOT #${slotIdx + 1}` : `特ダネ枠 #${slotIdx + 1}`,
      W * 0.5,
      62,
    );

    ctx.fillStyle = '#292524';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(
      lang === 'en' ? 'PRESS [P] TO SNAP' : '[P] 3Dカメラで生激写!',
      W * 0.5,
      106,
    );
    ctx.fillStyle = '#78716c';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(
      lang === 'en' ? 'Live photos post here!' : '撮った写真がここに貼られる!!',
      W * 0.5,
      142,
    );

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    cachedPlaceholderMap.set(key, tex);
    return tex;
  } catch {
    return null;
  }
}

function buildWantedPosterCanvas(
  wantedLevel: number,
  stageScoop: number,
  alignment: number,
  photoCount: number,
  lang: Lang,
): HTMLCanvasElement {
  const W = 256;
  const H = 320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  // Vintage parchment wanted poster base
  ctx.fillStyle = '#f6e7c1';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Header WANTED banner
  ctx.fillStyle = wantedLevel >= 3 ? '#b91c1c' : '#1c1917';
  ctx.fillRect(24, 24, W - 48, 42);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(lang === 'en' ? 'WANTED!!' : '指名手配!!', W * 0.5, 54);

  // Stylized mystery paparazzi silhouette portrait frame
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(42, 76, W - 84, 118);
  ctx.fillStyle = wantedLevel >= 3 ? '#f43f5e' : '#f59e0b';
  ctx.beginPath();
  ctx.arc(W * 0.5, 122, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W * 0.5, 192, 46, Math.PI, Math.PI * 2);
  ctx.fill();
  // Camera flash glint in portrait
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(W * 0.5 + 24, 128, 11, 0, Math.PI * 2);
  ctx.fill();

  // Wanted Stars Row
  const stars = '★'.repeat(Math.min(5, Math.max(0, wantedLevel))) +
    '☆'.repeat(Math.max(0, 5 - wantedLevel));
  ctx.fillStyle = wantedLevel >= 3 ? '#dc2626' : '#b45309';
  ctx.font = '900 24px sans-serif';
  ctx.fillText(stars, W * 0.5, 224);

  // Dynamic Alignment Alias
  const alias =
    alignment >= 30
      ? lang === 'en'
        ? 'JUSTICE SCOOP HERO'
        : '正義のスクープ記者'
      : alignment <= -30
        ? lang === 'en'
          ? 'PHANTOM SCANDAL THIEF'
          : '悪名高き怪盗パパラッチ'
        : lang === 'en'
          ? 'MIDNIGHT PAPARAZZI'
          : '深夜の特ダネ怪人';
  ctx.fillStyle = '#1c1917';
  ctx.font = '900 15px sans-serif';
  ctx.fillText(alias, W * 0.5, 250);

  // Live Scoop Bounty & Posted Photo Count
  const bounty = Math.max(500, stageScoop * 10 + wantedLevel * 1000);
  ctx.fillStyle = '#9f1239';
  ctx.font = '900 20px monospace';
  ctx.fillText(`BOUNTY ${bounty.toLocaleString()}pt`, W * 0.5, 282);
  ctx.fillStyle = '#44403c';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(
    lang === 'en' ? `LIVE PHOTOS: ${photoCount}` : `掲示スクープ写真: ${photoCount}枚`,
    W * 0.5,
    302,
  );
  return c;
}

/**
 * Loads a captured PNG DataURL cleanly into a Three.js Texture (with disposal & broken-image guard).
 */
function useDataUrlTexture(dataUrl?: string): THREE.Texture | null {
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!dataUrl || typeof Image === 'undefined') {
      setTex(null);
      return;
    }
    let cancelled = false;
    let createdTex: THREE.Texture | null = null;
    const img = new Image();
    img.onload = () => {
      if (cancelled || !img.complete || img.naturalWidth <= 0) return;
      const t = new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      createdTex = t;
      setTex(t);
    };
    img.onerror = () => {
      if (!cancelled) setTex(null);
    };
    img.src = dataUrl;
    return () => {
      cancelled = true;
      if (createdTex) createdTex.dispose();
    };
  }, [dataUrl]);

  return tex;
}

function PinnedPhotoSlot({
  photo,
  slotIdx,
  position,
  rotZ,
  pinColor,
  lang,
}: {
  photo?: CapturedTabloidPhoto;
  slotIdx: number;
  position: [number, number, number];
  rotZ: number;
  pinColor: string;
  lang: Lang;
}) {
  const liveTex = useDataUrlTexture(photo?.dataUrl);
  const emptyTex = useMemo(() => getEmptySlotTexture(slotIdx, lang), [slotIdx, lang]);
  const activeTex = liveTex ?? emptyTex;

  return (
    <group position={position} rotation={[0, 0, rotZ]}>
      {/* Paper drop-shadow backing */}
      <mesh position={[0.02, -0.02, 0.01]}>
        <planeGeometry args={[1.18, 0.9]} />
        <meshBasicMaterial color="#1c1917" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {/* Printed Photo Card */}
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[1.16, 0.88]} />
        <meshStandardMaterial
          map={activeTex ?? undefined}
          emissive="#ffffff"
          emissiveMap={activeTex ?? undefined}
          emissiveIntensity={liveTex ? 0.34 : 0.14}
          roughness={0.55}
        />
      </mesh>
      {/* Colorful 3D Thumbtack Pushpin */}
      <mesh position={[0, 0.39, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.04, 10]} />
        <meshStandardMaterial
          color={pinColor}
          emissive={liveTex ? pinColor : '#000000'}
          emissiveIntensity={liveTex ? 0.45 : 0}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
}

export const ScoopBulletinBoard = React.memo(function ScoopBulletinBoard({
  position,
  photos,
  wantedLevel,
  stageScoop,
  alignment,
  lang,
  showLabel,
  isPaused,
}: {
  position: [number, number];
  photos: CapturedTabloidPhoto[];
  wantedLevel: number;
  stageScoop: number;
  alignment: number;
  lang: Lang;
  showLabel: boolean;
  isPaused: boolean;
}) {
  const woodPbr = useMemo(() => getPropPbrSet('wood'), []);
  const corkTex = useMemo(() => getCorkBoardTexture(), []);
  const headerTex = useMemo(() => getHeaderSignTexture(lang), [lang]);
  const beaconRef = useRef<THREE.Mesh>(null);
  const flashTimerRef = useRef(0);
  const prevPhotoLenRef = useRef(photos.length);

  // Trigger warm celebratory glow pulse whenever a brand-new [P] photo posts to the board!
  useEffect(() => {
    if (photos.length > prevPhotoLenRef.current) {
      flashTimerRef.current = 3.2;
    }
    prevPhotoLenRef.current = photos.length;
  }, [photos.length]);

  const wantedTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const roundedScoop = Math.floor(stageScoop / 100) * 100;
    const alignBucket = alignment >= 30 ? 30 : alignment <= -30 ? -30 : 0;
    const canvas = buildWantedPosterCanvas(
      wantedLevel,
      roundedScoop,
      alignBucket,
      photos.length,
      lang,
    );
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [wantedLevel, Math.floor(stageScoop / 100), alignment >= 30 ? 1 : alignment <= -30 ? -1 : 0, photos.length, lang]);

  useEffect(() => {
    return () => {
      wantedTex?.dispose();
    };
  }, [wantedTex]);

  useFrame(({clock}, rawDelta) => {
    if (isPaused) return;
    const dt = Math.min(rawDelta, 0.05);
    if (flashTimerRef.current > 0) {
      flashTimerRef.current = Math.max(0, flashTimerRef.current - dt);
    }
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshStandardMaterial;
      const t = clock.getElapsedTime();
      mat.emissiveIntensity =
        flashTimerRef.current > 0
          ? 1.1 + Math.sin(t * 14) * 0.7
          : photos.length > 0
            ? 0.65 + Math.sin(t * 3) * 0.15
            : 0.25;
    }
  });

  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Grounded contact shadow on floor below board */}
      <mesh position={[0, 0.015, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 0.9]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
      </mesh>

      {/* Main Wall-Mounted Mahogany & Brass Cork Bulletin Board (facing +Z into room!) */}
      <group position={[0, 2.08, 0]}>
        {/* Outer Carved Mahogany Frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4.28, 2.38, 0.14]} />
          <meshStandardMaterial
            map={woodPbr.map}
            normalMap={woodPbr.normalMap}
            color="#5c2d16"
            roughness={0.58}
          />
        </mesh>
        {/* Brass Corner Brackets */}
        {[
          [-2.06, 1.12],
          [2.06, 1.12],
          [-2.06, -1.12],
          [2.06, -1.12],
        ].map(([bx, by], bi) => (
          <mesh key={bi} position={[bx, by, 0.06]}>
            <boxGeometry args={[0.2, 0.2, 0.06]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.22} />
          </mesh>
        ))}

        {/* Textured Cork Backing Surface */}
        <mesh position={[0, -0.1, 0.074]} receiveShadow>
          <planeGeometry args={[3.96, 1.88]} />
          <meshStandardMaterial map={corkTex ?? undefined} roughness={0.92} />
        </mesh>

        {/* Crimson Editorial Header Marquee Bar */}
        <mesh position={[0, 0.92, 0.085]}>
          <planeGeometry args={[3.94, 0.38]} />
          <meshStandardMaterial
            map={headerTex ?? undefined}
            emissive="#ffffff"
            emissiveMap={headerTex ?? undefined}
            emissiveIntensity={0.24}
            roughness={0.42}
          />
        </mesh>

        {/* Detective Red Yarn Strings connecting the Wanted Poster & Pinned Photos! */}
        {[
          [-0.6, 0.12, -0.18, 1.15],
          [0.32, -0.05, 0.26, 1.25],
          [-0.1, -0.42, 0.08, 1.85],
        ].map(([yx, yy, rot, len], yi) => (
          <mesh key={yi} position={[yx, yy, 0.088]} rotation={[0, 0, rot]}>
            <boxGeometry args={[len, 0.016, 0.008]} />
            <meshBasicMaterial color="#e11d48" />
          </mesh>
        ))}

        {/* Left Side: Live Dynamic "MOST WANTED" Poster */}
        <group position={[-1.36, -0.14, 0.085]} rotation={[0, 0, 0.03]}>
          <mesh position={[0.02, -0.02, 0.006]}>
            <planeGeometry args={[1.08, 1.38]} />
            <meshBasicMaterial color="#1c1917" transparent opacity={0.35} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.06, 1.35]} />
            <meshStandardMaterial
              map={wantedTex ?? undefined}
              emissive="#ffffff"
              emissiveMap={wantedTex ?? undefined}
              emissiveIntensity={0.25}
              roughness={0.62}
            />
          </mesh>
          <mesh position={[0, 0.62, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>

        {/* Right Side: 3 Live [P] Captured Tabloid Photo Slots! */}
        <PinnedPhotoSlot
          photo={photos[0]}
          slotIdx={0}
          position={[-0.08, 0.24, 0.085]}
          rotZ={-0.05}
          pinColor="#ef4444"
          lang={lang}
        />
        <PinnedPhotoSlot
          photo={photos[1]}
          slotIdx={1}
          position={[1.24, 0.2, 0.085]}
          rotZ={0.06}
          pinColor="#38bdf8"
          lang={lang}
        />
        <PinnedPhotoSlot
          photo={photos[2]}
          slotIdx={2}
          position={[0.58, -0.58, 0.085]}
          rotZ={-0.03}
          pinColor="#ec4899"
          lang={lang}
        />

        {/* Twin Overhead Brass Gallery Picture Lamps illuminating the board */}
        {[-1.25, 1.25].map((lx, li) => (
          <group key={li} position={[lx, 1.28, 0.28]}>
            <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
              <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh rotation={[0.45, 0, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.16, 0.22, 12]} />
              <meshStandardMaterial color="#18181b" metalness={0.78} roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.08, -0.02]}>
              <sphereGeometry args={[0.055, 8, 8]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
          </group>
        ))}

        {/* Top Live "SCOOP POSTED" Beacon Indicator */}
        <mesh ref={beaconRef} position={[0, 1.32, 0.08]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial
            color="#f43f5e"
            emissive="#f43f5e"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Bottom Wooden Chalk & Pushpin Tray */}
        <mesh position={[0, -1.16, 0.16]} castShadow>
          <boxGeometry args={[4.12, 0.09, 0.24]} />
          <meshStandardMaterial color="#451a03" roughness={0.62} />
        </mesh>
      </group>

      {showLabel && (
        <Html position={[0, 3.62, 0.15]} center zIndexRange={[10, 0]}>
          <div className="px-2.5 py-0.5 rounded-full bg-rose-950/95 border border-amber-300 text-amber-100 text-[10px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none">
            {photos.length > 0
              ? lang === 'en'
                ? `📌 LIVE SCOOP BOARD (${photos.length} POSTED!)`
                : `📌 生激写スクープ掲示板（${photos.length}枚掲示中!!）`
              : lang === 'en'
                ? '📌 SCOOP BOARD — SNAP WITH [P] TO POST!'
                : '📌 スクープ掲示板 — [P]激写で写真が即掲示!'}
          </div>
        </Html>
      )}
    </group>
  );
});
