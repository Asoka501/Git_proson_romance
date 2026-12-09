/**
 * Milestone 1 / Sprint 1.4 — Live 3D Optical Camera Viewfinder Overlay &
 * Captured Front-Page Tabloid Newspaper Gallery Modal.
 */
import React from 'react';
import type {
  CapturedTabloidPhoto,
  ViewfinderEvalResult,
} from '../engine/photoScoring';
import {
  FloatingStick,
  HoldButton,
  type TouchState,
} from '../TouchControls';
import type {Lang} from '../types';

export const PhotoViewfinderOverlay = React.memo(function PhotoViewfinderOverlay({
  evalRes,
  zoom,
  lang,
  shutterFlash,
  photoCount,
  filmRemaining,
  filmMax,
  filmUnlimited,
  latestPhoto,
  usingTouch = false,
  touchRef,
  leftHanded = false,
  fixedStick = false,
  touchOpacity = 'med',
  onChangeZoom,
  onShutter,
  onOpenGallery,
  onClose,
}: {
  evalRes: ViewfinderEvalResult | null;
  zoom: number;
  lang: Lang;
  shutterFlash: boolean;
  photoCount: number;
  filmRemaining: number;
  filmMax: number;
  filmUnlimited: boolean;
  latestPhoto: CapturedTabloidPhoto | null;
  usingTouch?: boolean;
  touchRef?: React.MutableRefObject<TouchState>;
  leftHanded?: boolean;
  fixedStick?: boolean;
  touchOpacity?: 'low' | 'med' | 'high';
  onChangeZoom: (next: number) => void;
  onShutter: () => void;
  onOpenGallery: () => void;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const outOfFilm = !filmUnlimited && filmRemaining <= 0;
  const subjects = evalRes?.subjects ?? [];
  const tags = evalRes
    ? isEn
      ? evalRes.breakdownTagsEn
      : evalRes.breakdownTagsJa
    : [];
  const grade = evalRes?.rank ?? 'C';
  const score = evalRes?.totalScore ?? 0;

  const gradeCls =
    grade === 'S+'
      ? 'bg-gradient-to-r from-rose-600 via-fuchsia-600 to-amber-500 text-white border-amber-200 animate-pulse'
      : grade === 'S'
        ? 'bg-amber-400 text-stone-950 border-white'
        : grade === 'A'
          ? 'bg-sky-400 text-stone-950 border-white'
          : 'bg-slate-800/90 text-slate-200 border-slate-500';

  const focalMm = Math.round(35 * zoom);
  const shutterDenom = zoom > 2.2 ? 1000 : zoom > 1.5 ? 500 : 250;
  const opacityCls =
    touchOpacity === 'low'
      ? 'opacity-55'
      : touchOpacity === 'high'
        ? 'opacity-95'
        : 'opacity-80';
  const isGreatShot = grade === 'S+' || grade === 'S';

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden">
      {/* Authentic Full-Frame Optical Lens Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 54%, rgba(2,6,23,0.42) 84%, rgba(2,6,23,0.82) 100%)',
        }}
      />

      {/* Crisp 90ms Camera Shutter Flash */}
      {shutterFlash && (
        <div className="absolute inset-0 bg-white/85 transition-opacity duration-100" />
      )}

      {/* Optical SLR Ground-Glass Rule-of-Thirds Frame & Rangefinder Split-Prism */}
      <div className="absolute inset-5 sm:inset-9 border border-white/25 rounded-lg">
        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/15" />
        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/15" />

        {/* Corner Viewfinder Brackets */}
        <div className="absolute -top-0.5 -left-0.5 w-7 h-7 border-t-4 border-l-4 border-amber-300" />
        <div className="absolute -top-0.5 -right-0.5 w-7 h-7 border-t-4 border-r-4 border-amber-300" />
        <div className="absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-4 border-l-4 border-amber-300" />
        <div className="absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-4 border-r-4 border-amber-300" />

        {/* Optical Split-Prism Rangefinder Center Focus Ring + Horizon Level */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-white/50 flex items-center justify-center">
          <div className="absolute -left-5 w-4 h-px bg-amber-300/75" />
          <div className="absolute -right-5 w-4 h-px bg-amber-300/75" />
          <div className="w-7 h-7 rounded-full border border-amber-300/60 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow" />
          </div>
        </div>

        {/* Bottom-Left Optical Exposure & Focal-Length Readout */}
        <div className="hidden sm:flex items-center gap-2.5 absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded bg-slate-950/70 border border-white/15 font-mono text-[10px] font-bold text-emerald-300">
          <span>1/{shutterDenom}s</span>
          <span>f/1.8</span>
          <span>{focalMm}mm</span>
          <span className="text-amber-300">EV +0.3</span>
          <span className="text-sky-300">
            {isEn ? '[Shift] Steady Breath' : '[Shift] 息止め手ブレ補正'}
          </span>
        </div>
      </div>

      {/* Live 3D Projected Subject AF Focus Brackets! */}
      {subjects.map((sub) => (
        <div
          key={sub.id}
          style={{
            left: `${sub.xNorm * 100}%`,
            top: `${sub.yNorm * 100}%`,
            width: `${sub.wNorm * 100}%`,
            height: `${sub.hNorm * 100}%`,
          }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 border-2 rounded-md transition-all duration-75 ${
            sub.isHot
              ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
              : 'border-emerald-400/90'
          }`}>
          <div
            className={`absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[10px] font-black whitespace-nowrap shadow ${
              sub.isHot
                ? 'bg-amber-400 text-stone-950'
                : 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/70'
            }`}>
            {sub.name} {sub.facingCamera ? '👁️' : ''}{' '}
            {sub.isHot
              ? isEn
                ? sub.momentTagEn
                : sub.momentTagJa
              : ''}
          </div>
        </div>
      ))}

      {/* Top Viewfinder Telemetry & Controls Bar */}
      <div className="absolute top-12 left-4 right-4 sm:left-10 sm:right-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 bg-slate-950/85 border border-amber-400/70 rounded-xl px-2.5 py-1.5 backdrop-blur-sm shadow-xl">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-black text-rose-400">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            LIVE AF
          </span>
          <span
            className={`px-2 py-0.5 rounded-md border text-xs font-black ${gradeCls}`}>
            {grade}
          </span>
          <span className="text-xs font-mono font-black text-amber-300">
            {score > 0 ? `+${score}pt` : isEn ? 'AIM AT SUBJECT' : '被写体を捉えろ'}
          </span>
          {/* Strategic Press Film Roll Indicator */}
          <span
            className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-black ${
              outOfFilm
                ? 'bg-red-950 border-red-400 text-red-200 animate-pulse'
                : 'bg-slate-900 border-amber-400/70 text-amber-200'
            }`}>
            🎞️ {filmUnlimited ? '∞' : `${filmRemaining}/${filmMax}`}
          </span>
          <span className="hidden sm:inline text-[10px] font-mono text-slate-400">
            ISO 800 • f/1.8 • {zoom.toFixed(1)}x
          </span>
        </div>

        <div
          className="flex items-center gap-1.5 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}>
          {!usingTouch && (
            <>
              <button
                type="button"
                onClick={() => onChangeZoom(Math.max(1.0, Number((zoom - 0.35).toFixed(2))))}
                className="px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-cyan-400/70 text-cyan-200 text-xs font-black shadow">
                🔍-
              </button>
              <span className="px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-600 text-amber-200 text-xs font-mono font-black">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => onChangeZoom(Math.min(3.2, Number((zoom + 0.35).toFixed(2))))}
                className="px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-cyan-400/70 text-cyan-200 text-xs font-black shadow">
                🔍+
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onOpenGallery}
            className="px-2.5 py-1 rounded-lg bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400 text-indigo-100 text-xs font-black shadow">
            🖼️ {isEn ? 'Album' : '新聞'} ({photoCount})
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 border border-white text-white text-xs font-black shadow">
            ✕ {usingTouch ? (isEn ? 'Back' : '戻る') : '[P]'}
          </button>
        </div>
      </div>

      {/* Latest Captured Newspaper Polaroid Toast (positioned safely above touch shutter on mobile!) */}
      {latestPhoto && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onOpenGallery}
          className={`pointer-events-auto cursor-pointer absolute ${
            usingTouch
              ? 'left-4 top-24 w-36'
              : 'right-5 bottom-24 sm:right-10 sm:bottom-24 w-44 sm:w-56'
          } rounded-xl bg-[#f5efe0] border-2 border-stone-900 shadow-2xl p-1.5 rotate-2 hover:rotate-0 transition-transform`}>
          <img
            src={latestPhoto.dataUrl}
            alt={latestPhoto.headline}
            className="w-full h-auto rounded border border-stone-700"
          />
          <div className="mt-1 flex items-center justify-between text-[10px] font-black text-stone-900 px-0.5">
            <span className="truncate">{latestPhoto.rank} +{latestPhoto.score}pt</span>
            <span className="text-rose-700 shrink-0">
              {isEn ? 'SAVE ↗' : '保存 ↗'}
            </span>
          </div>
        </div>
      )}

      {/* === SP / iPad ERGONOMIC TOUCH CAMERA CONTROLS (Left Micro-Stick + Right Pro Shutter / 1x-2x-3x Zoom / Steady Hold!) === */}
      {usingTouch && touchRef ? (
        <>
          <FloatingStick
            touch={touchRef}
            radius={52}
            axis="xy"
            fixedStick={fixedStick}
            opacityClass={opacityCls}
            ariaLabel={isEn ? 'Reposition Stick' : '構図微調整スティック'}
            className={`${
              leftHanded ? 'right-8' : 'left-8'
            } w-[calc(44%-32px)] max-w-[180px] h-[36%] max-h-[155px] min-h-[110px]`}
            style={{bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))'}}
          />

          {/* Composition Tags floating cleanly at bottom-center without hitting thumbs */}
          {tags.length > 0 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[44%] flex flex-wrap justify-center gap-1 pointer-events-none">
              {tags.slice(0, 3).map((tg, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full bg-slate-950/85 border border-amber-300/70 text-amber-200 text-[9px] font-black shadow whitespace-nowrap">
                  {tg}
                </span>
              ))}
            </div>
          )}

          {/* Right-Thumb Pro Mobile Camera Control Rig (iPhone / iPad Pro Camera ergonomics!) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute ${
              leftHanded ? 'left-8 items-start' : 'right-8 items-end'
            } flex flex-col gap-2 pointer-events-auto`}
            style={{bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))'}}>
            {/* 1-Tap Optical Focal Zoom Presets (1x / 2x / 3x) right above thumb! */}
            <div className="flex items-center gap-1 bg-slate-950/85 border border-white/25 rounded-full p-1 shadow-xl">
              {([1.0, 2.0, 3.0] as const).map((zPreset) => {
                const active = Math.abs(zoom - zPreset) < 0.45;
                return (
                  <button
                    key={zPreset}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onChangeZoom(zPreset);
                    }}
                    className={`w-9 h-9 rounded-full text-[10px] font-mono font-black transition-all ${
                      active
                        ? 'bg-amber-400 text-stone-950 shadow scale-105'
                        : 'bg-slate-800/90 text-slate-200'
                    }`}>
                    {zPreset.toFixed(0)}x
                  </button>
                );
              })}
            </div>

            {/* Bottom Thumb Row: Hold-Breath Steady [Y] + Giant Pro Circular Shutter [📸] + Close [✕] */}
            <div className="flex items-center gap-2.5">
              <HoldButton
                touch={touchRef}
                name="sneak"
                opacityClass={opacityCls}
                className="w-14 h-14 min-w-[48px] min-h-[48px] rounded-full border-2 border-sky-200 bg-sky-700/85 text-white font-black text-[10px] leading-tight shadow-xl flex flex-col items-center justify-center">
                <span>🎯</span>
                <span>{isEn ? 'Steady' : '息止め'}</span>
              </HoldButton>

              {/* Iconic Circular Camera Shutter Button */}
              <button
                type="button"
                disabled={outOfFilm}
                aria-label={isEn ? 'Snap Photo' : 'シャッター撮影'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (!outOfFilm) onShutter();
                }}
                className={`relative w-[78px] h-[78px] rounded-full p-1.5 border-4 transition-transform active:scale-90 flex items-center justify-center ${
                  outOfFilm
                    ? 'border-slate-500 bg-slate-900/90 opacity-65'
                    : isGreatShot
                      ? 'border-amber-300 bg-slate-950/75 shadow-[0_0_28px_rgba(251,191,36,0.9)] animate-pulse'
                      : 'border-white bg-slate-950/75 shadow-2xl'
                }`}>
                <span
                  className={`w-full h-full rounded-full flex flex-col items-center justify-center font-black ${
                    outOfFilm
                      ? 'bg-slate-700 text-slate-300'
                      : isGreatShot
                        ? 'bg-gradient-to-br from-amber-300 via-yellow-400 to-rose-500 text-stone-950'
                        : 'bg-gradient-to-br from-white to-amber-100 text-stone-950'
                  }`}>
                  <span className="text-xl leading-none">
                    {outOfFilm ? '🎞️' : '📸'}
                  </span>
                  <span className="text-[9px] font-mono leading-none mt-0.5">
                    {filmUnlimited ? '∞' : `${filmRemaining}/${filmMax}`}
                  </span>
                </span>
              </button>

              <button
                type="button"
                aria-label={isEn ? 'Exit Camera' : 'カメラ終了'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full border-2 border-rose-200 bg-rose-700/90 text-white font-black text-xs shadow-xl flex flex-col items-center justify-center active:scale-90">
                <span>✕</span>
                <span className="text-[8px] leading-none">
                  {isEn ? 'Exit' : '閉じる'}
                </span>
              </button>
            </div>
          </div>
        </>
      ) : (
        /* === DESKTOP BOTTOM SHUTTER & COMPOSITION TAGS BAR === */
        <div className="absolute bottom-5 left-4 right-4 flex flex-col items-center gap-2">
          {tags.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1">
              {tags.slice(0, 5).map((tg, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-full bg-slate-950/85 border border-amber-300/70 text-amber-200 text-[10px] font-black shadow">
                  {tg}
                </span>
              ))}
            </div>
          )}

          <div
            className="flex items-center gap-3 pointer-events-auto"
            onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              disabled={outOfFilm}
              onClick={onShutter}
              className={`px-6 py-2.5 rounded-full font-black text-sm sm:text-base border-2 flex items-center gap-2 transition-all ${
                outOfFilm
                  ? 'bg-slate-800/90 border-slate-500 text-slate-300 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-300 via-yellow-400 to-rose-400 hover:brightness-110 active:scale-95 text-stone-950 border-white shadow-[0_0_24px_rgba(251,191,36,0.75)]'
              }`}>
              <span>{outOfFilm ? '🎞️' : '📸'}</span>
              <span>
                {outOfFilm
                  ? isEn
                    ? 'FILM EMPTY (Safe/Drone +2)'
                    : 'フィルム切れ (金庫・ドローンで+2補充)'
                  : isEn
                    ? `SNAP SHUTTER [Space] (${filmUnlimited ? '∞' : filmRemaining})`
                    : `生激写シャッター [Space] (残${filmUnlimited ? '∞' : filmRemaining}枚)`}
              </span>
            </button>
          </div>
          <div className="text-[10px] font-bold text-white/80 bg-black/50 px-2.5 py-0.5 rounded-full">
            {isEn
              ? 'Drag screen to aim • Wheel to Optical Zoom • Space/Tap to Snap Front-Page Photo'
              : '画面ドラッグで照準 • ホイールで光学ズーム • Space／ボタンで一面スクープ撮影'}
          </div>
        </div>
      )}
    </div>
  );
});

export const CapturedPhotoGalleryModal = React.memo(function CapturedPhotoGalleryModal({
  photos,
  lang,
  onClose,
}: {
  photos: CapturedTabloidPhoto[];
  lang: Lang;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const downloadPhoto = (p: CapturedTabloidPhoto) => {
    const a = document.createElement('a');
    a.href = p.dataUrl;
    a.download = `prison-romance-scoop-${p.rank}-${p.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3"
      onClick={onClose}>
      <div
        className="w-full max-w-[780px] max-h-[calc(100dvh-20px)] overflow-y-auto rounded-2xl bg-slate-900 border-2 border-amber-400/80 shadow-2xl p-4 text-slate-100"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-amber-400/30">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              {isEn ? 'LIVE 3D FRONT-PAGE ARCHIVE' : '3D生激写・朝刊一面ギャラリー'}
            </div>
            <h2 className="text-lg font-black text-white">
              📸 {isEn ? 'Captured Scoop Photos' : '撮影した朝刊スクープ写真'} ({photos.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow">
            {isEn ? 'CLOSE' : '閉じる'}
          </button>
        </div>

        {photos.length === 0 ? (
          <div className="py-12 text-center text-slate-300 text-sm font-bold">
            {isEn
              ? 'Press [P] during gameplay to open the 3D Optical Viewfinder & snap real front-page scoops!'
              : 'プレイ中に [P] キー（または 📸ファインダー）で3Dカメラを構えて決定的瞬間を激写すると、ここに朝刊一面として保存されます！'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {photos.map((p) => (
              <div
                key={p.id}
                className="rounded-xl bg-slate-950/90 border border-slate-700 overflow-hidden shadow-lg flex flex-col">
                <img
                  src={p.dataUrl}
                  alt={p.headline}
                  className="w-full h-auto block border-b border-slate-800"
                />
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-300 truncate">
                      [{p.rank}] +{p.score}pt • {p.stageName}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {p.headline}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadPhoto(p)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-stone-950 text-xs font-black shadow">
                    ⬇ PNG
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

/**
 * Stage Clear / Victory Embedded Live 3D Captured Photo Contact Sheet!
 * Displays every real 3D photo snapped with [P] during the cleared night, highlighting
 * the highest-scoring shot as the Front-Page Cover with 1-click PNG download!
 */
export const StagePhotoContactSheet = React.memo(function StagePhotoContactSheet({
  photos,
  lang,
  isDarkPaper = false,
  onOpenFullGallery,
}: {
  photos: CapturedTabloidPhoto[];
  lang: Lang;
  isDarkPaper?: boolean;
  onOpenFullGallery: () => void;
}) {
  const isEn = lang === 'en';
  if (photos.length === 0) {
    return (
      <div
        className={`w-full rounded-lg border px-2.5 py-1.5 text-[10px] font-bold text-center ${
          isDarkPaper
            ? 'bg-slate-900/80 border-slate-700 text-slate-300'
            : 'bg-amber-50/90 border-stone-800/35 text-stone-700'
        }`}>
        {isEn
          ? '📸 Tip: Press [P] next night to capture real 3D scoop photos for your front-page review!'
          : '📸 ヒント：次の夜は [P] カメラで3Dスクープを激写すると、クリア画面に撮影写真一覧が掲載されます！'}
      </div>
    );
  }

  const sorted = [...photos].sort((a, b) => b.score - a.score);
  const bestShot = sorted[0];

  const downloadPhoto = (p: CapturedTabloidPhoto) => {
    const a = document.createElement('a');
    a.href = p.dataUrl;
    a.download = `prison-romance-scoop-${p.rank}-${p.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className={`w-full rounded-xl border-2 p-2 space-y-1.5 ${
        isDarkPaper
          ? 'bg-slate-950/90 border-amber-400/75 text-slate-100'
          : 'bg-white/95 border-stone-900 text-stone-900'
      }`}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-black">
        <span className="truncate">
          🎞️{' '}
          {isEn
            ? `TONIGHT’S LIVE 3D SCOOP SHOTS (${photos.length})`
            : `今夜の3D生激写ショット一覧（全${photos.length}枚）`}
        </span>
        <button
          type="button"
          onClick={onOpenFullGallery}
          className="shrink-0 px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black">
          {isEn ? 'VIEW ALL ↗' : '全拡大 ↗'}
        </button>
      </div>

      {/* Best Cover Photo Preview */}
      <div className="relative rounded-lg overflow-hidden border border-stone-700">
        <img
          src={bestShot.dataUrl}
          alt={bestShot.headline}
          className="w-full h-auto block"
        />
        <button
          type="button"
          onClick={() => downloadPhoto(bestShot)}
          className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-emerald-400 hover:bg-emerald-300 text-stone-950 text-[10px] font-black shadow">
          ⬇ PNG
        </button>
      </div>

      {/* Contact Sheet Strip of All Shots Snapped This Night */}
      {photos.length > 1 && (
        <div className="grid grid-cols-3 gap-1.5">
          {sorted.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => downloadPhoto(p)}
              title={isEn ? 'Click to download PNG' : 'クリックでPNG保存'}
              className="group relative rounded overflow-hidden border border-stone-600 hover:border-amber-400 transition-all">
              <img
                src={p.dataUrl}
                alt={p.headline}
                className="w-full h-auto block"
              />
              <span className="absolute top-0.5 left-0.5 px-1 rounded bg-stone-950/85 text-amber-300 text-[9px] font-black">
                #{idx + 1} {p.rank}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
