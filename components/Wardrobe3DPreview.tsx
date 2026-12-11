/**
 * v8.3 — Lightweight Live 3D Fitting-Room Preview for the Dress-Up Tab!
 * Lazy-loaded via React.lazy (0 KB initial bundle cost), shadows={false}, dpr<=1.4,
 * auto-turntable + drag-to-spin 360° + pose toggle.
 */
import {Canvas, useFrame} from '@react-three/fiber';
import React, {Suspense, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import type {BodyType} from '../engine/characterGeometries';
import type {RareCosplayId} from '../engine/characterTextures';
import {PlayerAccessories3D} from '../PlayerAccessories3D';
import {
  COMEDY_DISGUISES,
  getOutfitMeta,
  getPaletteMeta,
} from '../scoopAlbum';
import type {
  AccessoryLoadout,
  ComedyDisguiseId,
  CustomPaletteId,
  Lang,
  PlayerOutfitId,
} from '../types';
import {gameAudio} from '../utils/helper';
import {HumanoidCharacter} from './HumanoidCharacter';

const PREVIEW_CAM = {
  fov: 34,
  position: [0, 1.32, 3.65] as [number, number, number],
};

function FittingRoomTurntable({
  outfit,
  palette,
  loadout,
  bodyType,
  cosplay,
  pose,
  heldProp,
  autoSpin,
  dragYawRef,
}: {
  outfit: PlayerOutfitId;
  palette: CustomPaletteId;
  loadout: AccessoryLoadout;
  bodyType: BodyType;
  cosplay: RareCosplayId;
  pose: 'idle' | 'walk' | 'action';
  heldProp: 'camera' | 'love';
  autoSpin: boolean;
  dragYawRef: React.MutableRefObject<number>;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const outfitMeta = useMemo(() => getOutfitMeta(outfit), [outfit]);
  const palMeta = useMemo(() => getPaletteMeta(palette), [palette]);
  const clothesCol =
    palette === 'outfit_default' ? outfitMeta.clothesColor : palMeta.clothesColor;
  const pantsCol =
    palette === 'outfit_default' ? outfitMeta.pantsColor : palMeta.pantsColor;
  const ringCol =
    palette === 'outfit_default' ? outfitMeta.accentColor : palMeta.ringColor;

  useFrame(({camera}, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    camera.lookAt(0, 1.02, 0);
    if (autoSpin) {
      dragYawRef.current += dt * 0.65;
    }
    if (rigRef.current) {
      // Base character faces -Z, so add Math.PI to face the fitting-room camera (+Z)
      rigRef.current.rotation.y = Math.PI + dragYawRef.current;
    }
  });

  return (
    <group>
      <color attach="background" args={['#0c0f22']} />
      <ambientLight color="#e2e8f0" intensity={1.7} />
      <directionalLight position={[2.8, 5.2, 4.4]} color="#fff5e6" intensity={3.2} />
      <hemisphereLight color="#f9a8d4" groundColor="#1e1b4b" intensity={1.35} />
      <pointLight position={[-2.2, 2.4, 2.0]} color="#f472b6" intensity={12} distance={8} />

      {/* Sleek Boutique Spotlight Turntable */}
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[1.05, 1.16, 0.18, 28]} />
        <meshStandardMaterial color="#181b30" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.88, 0.99, 32]} />
        <meshBasicMaterial color={ringCol} />
      </mesh>

      <group ref={rigRef} position={[0, 0, 0]} rotation={[0, Math.PI, 0]}>
        <HumanoidCharacter
          state={pose}
          toolType="none"
          heldProp={heldProp}
          characterStyle="player"
          bodyType={bodyType}
          cosplay={cosplay}
          expression="happy"
          hairColor="#1e1b2e"
          skinColor="#fde0c3"
          clothesColor={clothesCol}
          pantsColor={pantsCol}
          castShadow={false}
        />
        <PlayerAccessories3D loadout={loadout} />
      </group>
    </group>
  );
}

export const Wardrobe3DPreview = React.memo(function Wardrobe3DPreview({
  outfit,
  palette,
  loadout,
  bodyType,
  cosplay,
  starterDisguise,
  lang,
}: {
  outfit: PlayerOutfitId;
  palette: CustomPaletteId;
  loadout: AccessoryLoadout;
  bodyType: BodyType;
  cosplay: RareCosplayId;
  starterDisguise: ComedyDisguiseId;
  lang: Lang;
}) {
  const isEn = lang === 'en';
  const [pose, setPose] = useState<'idle' | 'walk' | 'action'>('idle');
  const [heldProp, setHeldProp] = useState<'camera' | 'love'>('camera');
  const [autoSpin, setAutoSpin] = useState(true);
  const dragYawRef = useRef(0.25);
  const dragStateRef = useRef<{down: boolean; lastX: number}>({
    down: false,
    lastX: 0,
  });

  const outfitMeta = getOutfitMeta(outfit);
  const disguiseMeta = COMEDY_DISGUISES.find((d) => d.id === starterDisguise);

  return (
    <div className="w-full h-full flex flex-col gap-2">
      {/* Live 3D Fitting-Room Viewport */}
      <div
        onPointerDown={(e) => {
          dragStateRef.current = {down: true, lastX: e.clientX};
          setAutoSpin(false);
        }}
        onPointerMove={(e) => {
          if (!dragStateRef.current.down) return;
          const dx = e.clientX - dragStateRef.current.lastX;
          dragStateRef.current.lastX = e.clientX;
          dragYawRef.current += dx * 0.014;
        }}
        onPointerUp={() => {
          dragStateRef.current.down = false;
        }}
        onPointerLeave={() => {
          dragStateRef.current.down = false;
        }}
        className="relative w-full h-56 sm:h-64 md:flex-1 md:min-h-[280px] rounded-2xl overflow-hidden border-2 border-pink-400/75 bg-[#0c0f22] shadow-[inset_0_0_40px_rgba(244,114,182,0.18)] cursor-grab active:cursor-grabbing touch-none">
        <Canvas
          shadows={false}
          dpr={[1, 1.35]}
          camera={PREVIEW_CAM}
          gl={{preserveDrawingBuffer: false, antialias: true}}>
          <Suspense fallback={null}>
            <FittingRoomTurntable
              outfit={outfit}
              palette={palette}
              loadout={loadout}
              bodyType={bodyType}
              cosplay={cosplay}
              pose={pose}
              heldProp={heldProp}
              autoSpin={autoSpin}
              dragYawRef={dragYawRef}
            />
          </Suspense>
        </Canvas>

        {/* Top-Left Live Preview Tag */}
        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-950/85 border border-pink-400/70 text-pink-200 text-[10px] font-black pointer-events-none">
          ✨ {isEn ? 'LIVE 3D PREVIEW' : '3D試着プレビュー'}
        </div>

        {/* Bottom-Center Drag Hint */}
        <div className="absolute bottom-2 inset-x-2 flex items-center justify-between gap-1 pointer-events-none">
          <span className="px-2 py-0.5 rounded bg-slate-950/80 text-slate-300 text-[9px] font-bold">
            ↔ {isEn ? 'Drag to Rotate' : 'ドラッグで360°回転'}
          </span>
          {disguiseMeta && disguiseMeta.id !== 'none' && (
            <span className="px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 text-[9px] font-black">
              {disguiseMeta.icon} {isEn ? disguiseMeta.nameEn : disguiseMeta.nameJa}
            </span>
          )}
        </div>
      </div>

      {/* Equipped Outfit Summary Card + Pose Controls */}
      <div className="rounded-xl bg-slate-900/90 border border-amber-400/45 p-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black text-amber-200 truncate">
              {isEn ? outfitMeta.nameEn : outfitMeta.nameJa}
            </div>
            <div className="text-[10px] font-bold text-pink-200 truncate">
              ✦ {isEn ? outfitMeta.perkEn : outfitMeta.perkJa}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setAutoSpin((v) => !v);
            }}
            className={`shrink-0 px-2 py-1 rounded-lg border text-[10px] font-black ${
              autoSpin
                ? 'bg-amber-400 text-stone-950 border-white'
                : 'bg-slate-800 text-slate-200 border-slate-600'
            }`}>
            ↻ {autoSpin ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              ['idle', isEn ? 'Stand' : '立ち'],
              ['walk', isEn ? 'Walk' : '歩き'],
              ['action', isEn ? 'Pose!' : 'キメ!'],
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
                  ? 'bg-pink-400 text-stone-950 border-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
              }`}>
              {lbl}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setHeldProp((h) => (h === 'camera' ? 'love' : 'camera'));
            }}
            className="min-h-[30px] rounded-lg border border-amber-400/75 bg-amber-950/80 hover:bg-amber-900 text-amber-200 text-[10px] font-black">
            {heldProp === 'camera' ? '📸⇄💌' : '💌⇄📸'}
          </button>
        </div>
      </div>
    </div>
  );
});
