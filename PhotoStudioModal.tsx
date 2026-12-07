import {Canvas, useFrame} from '@react-three/fiber';
import React, {Suspense, useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {AnimalCharacter} from './components/AnimalCharacter';
import {HumanoidCharacter} from './components/HumanoidCharacter';
import {PLAYER_OUTFITS, getOutfitMeta} from './scoopAlbum';
import type {Lang, PlayerOutfitId} from './types';
import {MenuOverlay, gameAudio} from './utils/helper';

type CoStarId = 'director' | 'guard' | 'boss_inmate' | 'informant' | 'k9';
type StudioLightTheme = 'noir' | 'romance' | 'gold';
type StudioPose = 'idle' | 'walk' | 'run' | 'action';
type StudioFrame = 'none' | 'newspaper' | 'cheki' | 'wanted';

const heartDummy = new THREE.Object3D();

function StudioFloatingHearts({enabled}: {enabled: boolean}) {
  const COUNT = 24;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(
    () =>
      Array.from({length: COUNT}, (_, i) => ({
        x: (((i * 67) % 100) / 100 - 0.5) * 5.2,
        y: ((i * 43) % 100) / 28,
        z: (((i * 29) % 100) / 100 - 0.5) * 3.0,
        speed: 0.6 + (i % 4) * 0.2,
        phase: i * 0.9,
      })),
    [],
  );

  useFrame(({clock}) => {
    const m = meshRef.current;
    if (!m) return;
    if (!enabled) {
      m.visible = false;
      return;
    }
    m.visible = true;
    const t = clock.getElapsedTime();
    for (let i = 0; i < COUNT; i++) {
      const s = seeds[i];
      const y = ((s.y + t * s.speed) % 3.4) + 0.3;
      heartDummy.position.set(
        s.x + Math.sin(t * 2 + s.phase) * 0.25,
        y,
        s.z + Math.cos(t * 1.7 + s.phase) * 0.2,
      );
      heartDummy.rotation.set(t * 1.5, t * 2.2 + s.phase, 0);
      heartDummy.scale.setScalar(0.11 + Math.sin(t * 3 + s.phase) * 0.03);
      heartDummy.updateMatrix();
      m.setMatrixAt(i, heartDummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#ff4d8d"
        emissive="#f43f5e"
        emissiveIntensity={0.85}
      />
    </instancedMesh>
  );
}

function StudioStageScene({
  outfit,
  coStar,
  pose,
  lightTheme,
  heartsOn,
  turnAngle,
}: {
  outfit: PlayerOutfitId;
  coStar: CoStarId;
  pose: StudioPose;
  lightTheme: StudioLightTheme;
  heartsOn: boolean;
  turnAngle: number;
}) {
  const stageRef = useRef<THREE.Group>(null);
  const outfitMeta = useMemo(() => getOutfitMeta(outfit), [outfit]);

  useFrame((_, rawDelta) => {
    if (!stageRef.current) return;
    const dt = Math.min(rawDelta, 0.08);
    stageRef.current.rotation.y = THREE.MathUtils.lerp(
      stageRef.current.rotation.y,
      turnAngle,
      Math.min(1, dt * 8),
    );
  });

  const bg =
    lightTheme === 'romance'
      ? '#2b0924'
      : lightTheme === 'gold'
        ? '#24180b'
        : '#10182b';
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

  const coColors =
    coStar === 'director'
      ? {skin: '#fde5ce', clothes: '#f8fafc', pants: '#881337', scale: 1.15}
      : coStar === 'guard'
        ? {skin: '#f5cfa0', clothes: '#1e3a8a', pants: '#0f172a', scale: 1.04}
        : coStar === 'boss_inmate'
          ? {skin: '#d9a173', clothes: '#ea580c', pants: '#7c2d12', scale: 1.14}
          : {skin: '#fde2c4', clothes: '#a855f7', pants: '#3b0764', scale: 0.96};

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

        {/* Backdrop Prison Bars Silhouette */}
        {[-1.8, -0.9, 0, 0.9, 1.8].map((bx, i) => (
          <mesh key={i} position={[bx, 1.7, -1.65]}>
            <cylinderGeometry args={[0.045, 0.045, 3.4, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}

        {/* Player Character facing camera (+Z, rotated Math.PI because base template faces -Z) */}
        <group position={[-0.75, 0, 0.25]} rotation={[0, Math.PI - 0.28, 0]}>
          <HumanoidCharacter
            state={pose}
            toolType={outfit === 'legend_paparazzi' ? 'sword' : 'none'}
            skinColor="#fde0c3"
            clothesColor={outfitMeta.clothesColor}
            pantsColor={outfitMeta.pantsColor}
          />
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

        {/* Co-Star Character */}
        <group position={[0.78, 0, 0.15]} rotation={[0, Math.PI + 0.3, 0]}>
          {coStar === 'k9' ? (
            <AnimalCharacter
              type="dog"
              color="#8b5a2b"
              state={pose === 'action' ? 'run' : pose === 'idle' ? 'idle' : 'walk'}
              size={1.2}
            />
          ) : (
            <group scale={[coColors.scale, coColors.scale, coColors.scale]}>
              <HumanoidCharacter
                state={pose}
                toolType={coStar === 'director' || coStar === 'guard' ? 'sword' : 'none'}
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

      <StudioFloatingHearts enabled={heartsOn} />
    </group>
  );
}

const STUDIO_CAM = {
  fov: 42,
  position: [0, 0.65, 5.2] as [number, number, number],
};

export function PhotoStudioModal({
  lang,
  initialOutfit,
  unlockedCount,
  onClose,
}: {
  lang: Lang;
  initialOutfit: PlayerOutfitId;
  unlockedCount: number;
  onClose: () => void;
}) {
  const [outfit, setOutfit] = useState<PlayerOutfitId>(initialOutfit);
  const [coStar, setCoStar] = useState<CoStarId>('director');
  const [pose, setPose] = useState<StudioPose>('action');
  const [lightTheme, setLightTheme] = useState<StudioLightTheme>('romance');
  const [frame, setFrame] = useState<StudioFrame>('newspaper');
  const [heartsOn, setHeartsOn] = useState(true);
  const [turnAngle, setTurnAngle] = useState(0);
  const [flash, setFlash] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const snapStudioPng = () => {
    gameAudio.playCameraShutter();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 260);
    try {
      const src = wrapRef.current?.querySelector('canvas');
      if (!src) return;
      const out = document.createElement('canvas');
      const W = 960;
      const H = 640;
      out.width = W;
      out.height = H;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      if (frame === 'cheki') {
        ctx.fillStyle = '#fff1f2';
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(src, 42, 40, W - 84, H - 140);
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
        ctx.drawImage(src, 64, 102, W - 128, H - 205);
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
        ctx.drawImage(src, 44, 88, W - 88, H - 155);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 4;
        ctx.strokeRect(44, 88, W - 88, H - 155);
        ctx.fillStyle = '#be123c';
        ctx.font = '900 22px sans-serif';
        ctx.fillText('EXCLUSIVE 3D STUDIO SHOT ♡', W / 2, H - 28);
      } else {
        ctx.drawImage(src, 0, 0, W, H);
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

  return (
    <MenuOverlay tone="neutral" zIndex={55}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121324] border-2 border-pink-400/90 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-black text-pink-300 truncate">
            {lang === 'en' ? '🎬 3D PHOTO STUDIO' : '🎬 3D記念フォトスタジオ'}
          </h2>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setTurnAngle((a) => a + Math.PI / 4);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-500 text-amber-200 text-xs font-black">
            ↻ {lang === 'en' ? 'Rotate' : '回転'}
          </button>
        </div>

        {/* Live 3D Stage Viewport */}
        <div
          ref={wrapRef}
          className="relative w-full h-52 sm:h-60 rounded-xl overflow-hidden border-2 border-amber-400/70 bg-slate-950">
          <Canvas
            dpr={[1, 1.5]}
            camera={STUDIO_CAM}
            gl={{preserveDrawingBuffer: true, antialias: true}}>
            <Suspense fallback={null}>
              <StudioStageScene
                outfit={outfit}
                coStar={coStar}
                pose={pose}
                lightTheme={lightTheme}
                heartsOn={heartsOn}
                turnAngle={turnAngle}
              />
            </Suspense>
          </Canvas>
          {/* Live Photo Frame Overlay Preview */}
          {frame === 'newspaper' && (
            <div className="absolute inset-0 pointer-events-none border-4 border-[#f6eedc] flex flex-col justify-between">
              <div className="bg-[#f6eedc]/95 text-stone-950 text-[10px] font-black text-center py-0.5 tracking-widest border-b border-stone-900">
                {lang === 'en' ? 'THE PRISON TIMES • SPECIAL EDITION' : 'プリズン日報 • 独占3Dグラビア'}
              </div>
              <div className="bg-rose-700/90 text-white text-[9px] font-black text-center py-0.5">
                EXCLUSIVE STUDIO SHOT ♡
              </div>
            </div>
          )}
          {frame === 'cheki' && (
            <div className="absolute inset-0 pointer-events-none border-[6px] border-pink-100 flex flex-col justify-end">
              <div className="bg-pink-100 text-rose-700 text-[11px] font-black text-center py-1 tracking-wider">
                {lang === 'en' ? '♡ PRISON ROMANCE CHEKI ♡' : '♡ プリズンロマンス 記念チェキ ♡'}
              </div>
            </div>
          )}
          {frame === 'wanted' && (
            <div className="absolute inset-0 pointer-events-none border-[6px] border-amber-200/90 flex flex-col justify-between">
              <div className="bg-[#f5e6c8]/95 text-amber-950 text-xs font-black text-center py-0.5 tracking-widest border-b-2 border-amber-900">
                WANTED • DEAD OR IN LOVE
              </div>
              <div className="bg-[#f5e6c8]/95 text-amber-950 text-[10px] font-black text-center py-0.5 border-t-2 border-amber-900">
                {lang === 'en' ? 'REWARD: FRONT PAGE FAME' : '懸賞：明日の朝刊 一面トップ'}
              </div>
            </div>
          )}
          {flash && (
            <div className="absolute inset-0 bg-white/80 pointer-events-none" />
          )}
        </div>

        {/* Studio Controls: Co-Star, Pose, Lighting, Outfit */}
        <div className="space-y-1.5 text-[11px]">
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
                className={`py-1 px-1 rounded-lg border font-black truncate ${
                  coStar === id
                    ? 'bg-pink-500 text-stone-950 border-pink-100'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}>
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['idle', lang === 'en' ? 'Stand' : '立ち'],
                ['walk', lang === 'en' ? 'Walk' : '歩き'],
                ['run', lang === 'en' ? 'Dash' : '全力'],
                ['action', lang === 'en' ? 'Action!' : 'キメ!'],
              ] as const
            ).map(([p, lbl]) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setPose(p);
                }}
                className={`py-1 rounded-lg border font-black ${
                  pose === p
                    ? 'bg-amber-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}>
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['romance', lang === 'en' ? '💗Neon' : '💗ロマンス'],
                ['noir', lang === 'en' ? '🌙Noir' : '🌙ノワール'],
                ['gold', lang === 'en' ? '✨Gold' : '✨ゴールド'],
              ] as const
            ).map(([lt, lbl]) => (
              <button
                key={lt}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setLightTheme(lt);
                }}
                className={`py-1 rounded-lg border font-black ${
                  lightTheme === lt
                    ? 'bg-sky-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}>
                {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setHeartsOn((v) => !v);
              }}
              className={`py-1 rounded-lg border font-black ${
                heartsOn
                  ? 'bg-rose-600 text-white border-pink-200'
                  : 'bg-slate-800 text-slate-400 border-slate-600'
              }`}>
              ♡ {heartsOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Studio Overlay Frame Selector */}
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                ['newspaper', lang === 'en' ? '🗞️Paper' : '🗞️朝刊枠'],
                ['cheki', lang === 'en' ? '💗Cheki' : '💗チェキ'],
                ['wanted', lang === 'en' ? '🤠Wanted' : '🤠手配書'],
                ['none', lang === 'en' ? 'None' : '枠なし'],
              ] as const
            ).map(([fId, fLbl]) => (
              <button
                key={fId}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setFrame(fId);
                }}
                className={`py-1 rounded-lg border font-black ${
                  frame === fId
                    ? 'bg-emerald-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-slate-200 border-slate-600'
                }`}>
                {fLbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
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
                  className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    outfit === o.id
                      ? 'bg-amber-500/30 border-amber-300 text-amber-200'
                      : ok
                        ? 'bg-slate-900 border-slate-600 text-slate-200'
                        : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                  }`}>
                  {ok ? (lang === 'en' ? o.nameEn : o.nameJa) : `🔒${o.unlockCount}`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={snapStudioPng}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-amber-400 hover:from-pink-400 hover:to-amber-300 text-stone-950 font-black text-sm shadow-lg">
            📸 {lang === 'en' ? 'SNAP & SAVE PNG' : '記念撮影 (PNG保存)'}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-500 text-white font-black text-sm">
            {lang === 'en' ? 'CLOSE' : '閉じる'}
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
