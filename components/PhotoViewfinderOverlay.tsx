/**
 * Milestone 1 / Sprint 1.4 — Live 3D Optical Camera Viewfinder Overlay &
 * Captured Front-Page Tabloid Newspaper Gallery Modal.
 */
import React, {useEffect, useRef, useState} from 'react';
import {
  downloadFullBroadsheetPng,
  generateDynamicTabloidEdition,
  generateNetizenBuzzReplies,
  type CameraLensFilter,
  type CapturedTabloidPhoto,
  type PaperStickerId,
  type PhotoToneId,
  type SelfiePoseId,
  type ViewfinderEvalResult,
} from '../engine/photoScoring';
import {
  FloatingStick,
  HoldButton,
  type TouchState,
} from '../TouchControls';
import type {Lang} from '../types';
import {gameAudio} from '../utils/helper';

let mobileViewfinderGestureTipShown = false;

export const PhotoViewfinderOverlay = React.memo(function PhotoViewfinderOverlay({
  evalRes,
  zoom,
  lang,
  shutterFlash,
  romanceFlash = false,
  photoCount,
  filmRemaining,
  filmMax,
  filmUnlimited,
  latestPhoto,
  stagePhotos = [],
  burstProgress = 0,
  bulletTimePct = 100,
  lensFilter = 'standard',
  onCycleLensFilter,
  onSayCheese,
  selfieMode = false,
  onToggleSelfie,
  selfiePose = 'peace',
  onCycleSelfiePose,
  selfTimerSec = 0,
  onStartSelfTimer,
  goldenLensSec = 0,
  photoStreak = 0,
  cornerPeekActive = false,
  peepholeActive = false,
  breathSteady = false,
  castPhotographedCount = 0,
  castTotalCount = 0,
  bestStagePhotoScore = 0,
  isNewBestShot = false,
  usingTouch = false,
  touchRef,
  leftHanded = false,
  fixedStick = false,
  touchOpacity = 'med',
  onChangeZoom,
  onShutter,
  onBurstShutter,
  onOpenGallery,
  onClose,
}: {
  evalRes: ViewfinderEvalResult | null;
  zoom: number;
  lang: Lang;
  shutterFlash: boolean;
  romanceFlash?: boolean;
  photoCount: number;
  filmRemaining: number;
  filmMax: number;
  filmUnlimited: boolean;
  latestPhoto: CapturedTabloidPhoto | null;
  stagePhotos?: CapturedTabloidPhoto[];
  burstProgress?: number;
  bulletTimePct?: number;
  lensFilter?: CameraLensFilter;
  onCycleLensFilter?: () => void;
  onSayCheese?: () => void;
  selfieMode?: boolean;
  onToggleSelfie?: () => void;
  selfiePose?: SelfiePoseId;
  onCycleSelfiePose?: () => void;
  selfTimerSec?: number;
  onStartSelfTimer?: () => void;
  goldenLensSec?: number;
  photoStreak?: number;
  cornerPeekActive?: boolean;
  peepholeActive?: boolean;
  breathSteady?: boolean;
  castPhotographedCount?: number;
  castTotalCount?: number;
  bestStagePhotoScore?: number;
  isNewBestShot?: boolean;
  usingTouch?: boolean;
  touchRef?: React.MutableRefObject<TouchState>;
  leftHanded?: boolean;
  fixedStick?: boolean;
  touchOpacity?: 'low' | 'med' | 'high';
  onChangeZoom: (next: number) => void;
  onShutter: () => void;
  onBurstShutter?: () => void;
  onOpenGallery: () => void;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const outOfFilm = !filmUnlimited && filmRemaining <= 0;
  const isLastFilm = !filmUnlimited && filmRemaining === 1;
  const subjects = evalRes?.subjects ?? [];
  const doubleFaceLock = Boolean(evalRes?.doubleFaceLock);
  const tags = evalRes
    ? isEn
      ? evalRes.breakdownTagsEn
      : evalRes.breakdownTagsJa
    : [];
  const grade = evalRes?.rank ?? 'C';
  const isMiracleLive = Boolean(evalRes?.isMiracle);
  const score = evalRes?.totalScore ?? 0;

  const gradeCls = isMiracleLive
    ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400 text-stone-950 border-white animate-pulse shadow-[0_0_18px_rgba(250,204,21,0.95)]'
    : grade === 'S+'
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
  // v8.9 Ideas #1 & #10: Real-Time Front-Face Recognition Lock Detection + Audio & Mobile Haptic Feedback!
  const faceLockedSub = subjects.find((s) => s.faceAngle === 'front' && !s.id.startsWith('prop_'));
  const hasFaceLock = Boolean(faceLockedSub);

  // Idea #9: Crisp DSLR AF Focus-Lock Beep when locking onto a new S/S+ subject!
  const lastLockedKeyRef = useRef<string>('');
  useEffect(() => {
    const topSub = subjects[0];
    const nextKey = isGreatShot && topSub ? `${topSub.id}_${grade}` : '';
    if (nextKey && nextKey !== lastLockedKeyRef.current) {
      lastLockedKeyRef.current = nextKey;
      gameAudio.playAfLockBeep();
    } else if (!nextKey) {
      lastLockedKeyRef.current = '';
    }
  }, [grade, isGreatShot, subjects]);

  const lastFaceLockIdRef = useRef<string>('');
  useEffect(() => {
    const fId = faceLockedSub ? faceLockedSub.id : '';
    if (fId && fId !== lastFaceLockIdRef.current) {
      lastFaceLockIdRef.current = fId;
      gameAudio.playFaceLockBeep();
      if (usingTouch && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(14);
        } catch {}
      }
    } else if (!fId) {
      lastFaceLockIdRef.current = '';
    }
  }, [faceLockedSub, usingTouch]);

  // Idea #9: Authentic 75ms mechanical SLR black shutter-curtain blink before strobe flash!
  const [curtainBlink, setCurtainBlink] = useState(false);
  useEffect(() => {
    if (!shutterFlash) return;
    setCurtainBlink(true);
    const id = window.setTimeout(() => setCurtainBlink(false), 75);
    return () => window.clearTimeout(id);
  }, [shutterFlash]);

  // v9.6 Idea #10: First-Time-Only Mobile Viewfinder Gesture Micro-Hint (3.4s non-blocking!)
  const [showMobileGestureTip, setShowMobileGestureTip] = useState<boolean>(() => {
    if (usingTouch && !mobileViewfinderGestureTipShown) {
      mobileViewfinderGestureTipShown = true;
      return true;
    }
    return false;
  });
  useEffect(() => {
    if (!showMobileGestureTip) return;
    const id = window.setTimeout(() => setShowMobileGestureTip(false), 3400);
    return () => window.clearTimeout(id);
  }, [showMobileGestureTip]);

  // v8.7 Idea #10: Touch 1-Finger Vertical Swipe Optical Zoom + v9.5 Idea #10 Quick Double-Tap Shutter!
  const swipeZoomStartYRef = useRef<number | null>(null);
  const swipeZoomBaseRef = useRef<number>(zoom);
  const swipeMovedRef = useRef<boolean>(false);
  const lastCenterTapMsRef = useRef<number>(0);
  // v9.9 Idea #10: Mobile Circular Shutter Long-Press (0.42s) -> Instant 3-Second Self-Timer!
  const shutterLpTimerRef = useRef<number>(0);
  const shutterLpFiredRef = useRef<boolean>(false);
  useEffect(
    () => () => {
      if (shutterLpTimerRef.current) window.clearTimeout(shutterLpTimerRef.current);
    },
    [],
  );

  // v9.8 Idea #10: Auto-fading Vertical Optical Zoom Scale Bar on Mobile!
  const [showZoomGauge, setShowZoomGauge] = useState(false);
  const zoomGaugeTimerRef = useRef<number>(0);
  const prevZoomRef = useRef<number>(zoom);
  useEffect(() => {
    if (!usingTouch) return;
    if (Math.abs(zoom - prevZoomRef.current) > 0.02) {
      prevZoomRef.current = zoom;
      setShowZoomGauge(true);
      if (zoomGaugeTimerRef.current) window.clearTimeout(zoomGaugeTimerRef.current);
      zoomGaugeTimerRef.current = window.setTimeout(() => setShowZoomGauge(false), 1300);
    }
    return () => {
      if (zoomGaugeTimerRef.current) window.clearTimeout(zoomGaugeTimerRef.current);
    };
  }, [usingTouch, zoom]);
  const newHintDir = evalRes?.newSubjectHintDir ?? 'none';
  const selfiePoseLabel =
    selfiePose === 'salute'
      ? isEn
        ? '🫡 Salute'
        : '🫡 敬礼'
      : selfiePose === 'point'
        ? isEn
          ? '👉 Star Point'
          : '👉 キメ指差し'
        : isEn
          ? '✌️ Peace'
          : '✌️ ピース';

  // Idea #9: Zero-postprocess Telephoto Optical Edge Bokeh (scales smoothly from 0.8px @1x -> 5.5px @3.2x!)
  const bokehPx = Number(
    Math.min(6, Math.max(0.8, (zoom - 1.0) * 2.1 + (isGreatShot ? 1.1 : 0.4))).toFixed(1),
  );

  const lensFilterLabel =
    lensFilter === 'noir'
      ? isEn
        ? '🎞️ NOIR (+18% KO)'
        : '🎞️ 白黒特報(+18%)'
      : lensFilter === 'shojo'
        ? isEn
          ? '🌸 SHOJO (+22% ♡)'
          : '🌸 少女漫画(+22%♡)'
        : isEn
          ? '🎨 STD LENS'
          : '🎨 標準レンズ';

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden">
      {/* v8.6 Idea #6: Real-Time Camera Lens Filter Tinting Preview (Noir B&W / Shojo Pink Sparkle!) */}
      {lensFilter === 'noir' && (
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: 'grayscale(1) contrast(1.22)',
            WebkitBackdropFilter: 'grayscale(1) contrast(1.22)',
          }}
        />
      )}
      {lensFilter === 'shojo' && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(244,114,182,0.03) 40%, rgba(244,114,182,0.28) 100%)',
          }}
        />
      )}
      {/* Idea #9: Zero-WebGL-Cost Radial Telephoto Depth-of-Field Soft Edge Bokeh! */}
      <div
        className="absolute inset-0 transition-[backdrop-filter] duration-150"
        style={{
          backdropFilter: `blur(${bokehPx}px)`,
          WebkitBackdropFilter: `blur(${bokehPx}px)`,
          maskImage:
            'radial-gradient(circle at center, transparent 42%, rgba(0,0,0,0.45) 70%, black 96%)',
          WebkitMaskImage:
            'radial-gradient(circle at center, transparent 42%, rgba(0,0,0,0.45) 70%, black 96%)',
        }}
      />

      {/* Authentic Full-Frame Optical Lens Vignette (+ v9.1 Idea #8 Locker/Box Peephole Slit Mask!) */}
      <div
        className="absolute inset-0"
        style={{
          background: peepholeActive
            ? 'radial-gradient(ellipse 68% 42% at center, transparent 42%, rgba(2,6,23,0.72) 72%, rgba(2,6,23,0.96) 100%)'
            : 'radial-gradient(circle at center, transparent 54%, rgba(2,6,23,0.42) 84%, rgba(2,6,23,0.82) 100%)',
        }}
      />

      {/* Mechanical SLR Shutter-Curtain Blink -> Crisp Strobe Flash */}
      {curtainBlink ? (
        <div className="absolute inset-0 bg-black/95" />
      ) : (
        shutterFlash && (
          <div className="absolute inset-0 bg-white/85 transition-opacity duration-100" />
        )
      )}

      {/* v9.9 Idea #3: Romance Scoop Pink Heart-Frame Shutter Celebration Flash! */}
      {romanceFlash && (
        <div
          className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at center, rgba(244,114,182,0) 42%, rgba(244,114,182,0.48) 100%)',
          }}>
          <div className="absolute inset-6 sm:inset-10 rounded-3xl border-4 border-pink-300/90 shadow-[0_0_40px_rgba(244,114,182,0.9)] animate-ping" />
          <div className="text-4xl sm:text-5xl animate-bounce drop-shadow-[0_0_20px_rgba(244,114,182,0.95)]">
            💘✨📸✨💘
          </div>
        </div>
      )}

      {/* Optical SLR Ground-Glass Rule-of-Thirds Frame (+ v9.5 Idea #7 Golden Lens Fever Rim!) */}
      <div
        className={`absolute inset-5 sm:inset-9 rounded-lg transition-all ${
          goldenLensSec > 0
            ? 'border-2 border-amber-300 shadow-[inset_0_0_36px_rgba(250,204,21,0.45)]'
            : 'border border-white/25'
        }`}>
        <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/15" />
        <div className="absolute top-1/3 left-0 right-0 h-px bg-white/15" />
        <div className="absolute top-2/3 left-0 right-0 h-px bg-white/15" />

        {/* Corner Viewfinder Brackets */}
        <div className="absolute -top-0.5 -left-0.5 w-7 h-7 border-t-4 border-l-4 border-amber-300" />
        <div className="absolute -top-0.5 -right-0.5 w-7 h-7 border-t-4 border-r-4 border-amber-300" />
        <div className="absolute -bottom-0.5 -left-0.5 w-7 h-7 border-b-4 border-l-4 border-amber-300" />
        <div className="absolute -bottom-0.5 -right-0.5 w-7 h-7 border-b-4 border-r-4 border-amber-300" />

        {/* Optical Split-Prism Rangefinder Center Focus Ring (+ v9.2 Idea #1 Hold-Breath Sharp Focus Lock!) */}
        <div
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center transition-all duration-150 ${
            breathSteady
              ? 'w-11 h-11 border-2 border-emerald-300 shadow-[0_0_20px_rgba(52,211,153,0.9)]'
              : 'w-16 h-16 border border-white/50'
          }`}>
          <div className="absolute -left-5 w-4 h-px bg-amber-300/75" />
          <div className="absolute -right-5 w-4 h-px bg-amber-300/75" />
          <div
            className={`rounded-full flex items-center justify-center transition-all duration-150 ${
              breathSteady
                ? 'w-5 h-5 border-2 border-emerald-400'
                : 'w-7 h-7 border border-amber-300/60'
            }`}>
            <div
              className={`w-1.5 h-1.5 rounded-full shadow ${
                breathSteady ? 'bg-emerald-300' : 'bg-amber-300'
              }`}
            />
          </div>
          {breathSteady && (
            <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-mono font-black whitespace-nowrap shadow">
              🎯 {isEn ? 'SHARP FOCUS +80' : 'ジャスピン +80'}
            </span>
          )}
        </div>

        {/* v9.7 Idea #1: Tonight's Captured Contact-Strip Mini History (up to 5 shots, bottom-left!) */}
        {!usingTouch && stagePhotos.length > 0 && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onOpenGallery}
            title={isEn ? 'Click to view full archive' : 'クリックで撮影ギャラリーを開く'}
            className="hidden sm:flex items-center gap-1 absolute bottom-10 left-3 px-1.5 py-1 rounded-lg bg-slate-950/82 border border-amber-400/60 shadow-xl pointer-events-auto cursor-pointer hover:border-amber-300">
            <span className="text-[9px] font-mono font-black text-amber-300 px-0.5">
              🎞️{stagePhotos.length}
            </span>
            {stagePhotos.slice(0, 5).map((sp) => (
              <div
                key={sp.id}
                className="relative w-10 h-7 rounded overflow-hidden border border-stone-500">
                <img
                  src={sp.dataUrl}
                  alt={sp.headline}
                  className="w-full h-full object-cover block"
                />
                <span className="absolute bottom-0 right-0 px-0.5 bg-stone-950/85 text-amber-300 text-[7px] font-black leading-tight">
                  {sp.rank}
                </span>
              </div>
            ))}
          </div>
        )}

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

      {/* Live 3D Projected Subject AF Focus Brackets + v8.9 Dedicated Inner Golden Face-Lock Reticle! */}
      {subjects.map((sub) => {
        const rarCls =
          sub.rarity === 'UR'
            ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400 text-stone-950'
            : sub.rarity === 'SSR'
              ? 'bg-fuchsia-500 text-white'
              : sub.rarity === 'SR'
                ? 'bg-sky-400 text-stone-950'
                : 'bg-slate-700 text-slate-100';
        const faceBadge =
          sub.faceAngle === 'front'
            ? isEn
              ? `👁️ FACE +${sub.faceBonus + sub.closeupFaceBonus}`
              : `👁️ 正面顔 +${sub.faceBonus + sub.closeupFaceBonus}`
            : sub.faceAngle === 'side'
              ? isEn
                ? `👤 SIDE +${sub.faceBonus}`
                : `👤 横顔 +${sub.faceBonus}`
              : isEn
                ? '🔙 BACK'
                : '🔙 後ろ姿';
        return (
          <React.Fragment key={sub.id}>
            <div
              style={{
                left: `${sub.xNorm * 100}%`,
                top: `${sub.yNorm * 100}%`,
                width: `${sub.wNorm * 100}%`,
                height: `${sub.hNorm * 100}%`,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 border-2 rounded-md transition-all duration-75 ${
                sub.faceAngle === 'front' && (sub.rarity === 'UR' || sub.rarity === 'SSR' || sub.isHot)
                  ? 'border-amber-300 shadow-[0_0_22px_rgba(251,191,36,0.85)]'
                  : sub.isHot
                    ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                    : 'border-emerald-400/90'
              }`}>
              <div
                className={`absolute -top-7 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[10px] font-black whitespace-nowrap shadow flex items-center gap-1 ${
                  sub.isHot
                    ? 'bg-stone-950/95 text-amber-200 border border-amber-300'
                    : 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/70'
                }`}>
                <span className={`px-1 rounded text-[9px] font-black ${rarCls}`}>
                  {sub.rarity}
                </span>
                {sub.isNewSubject && (
                  <span className="px-1 rounded text-[9px] font-black bg-cyan-400 text-stone-950 animate-pulse">
                    ✨NEW!
                  </span>
                )}
                <span>{sub.name}</span>
                <span
                  className={`px-1 rounded text-[9px] font-black ${
                    sub.faceAngle === 'front'
                      ? 'bg-emerald-400 text-stone-950'
                      : sub.faceAngle === 'side'
                        ? 'bg-amber-300 text-stone-950'
                        : 'bg-slate-800 text-slate-300'
                  }`}>
                  {faceBadge}
                </span>
              </div>
              {(sub.turnLookCombo || sub.isHot) && (
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded bg-rose-600/95 text-white text-[9px] font-black whitespace-nowrap shadow">
                  {sub.turnLookCombo
                    ? isEn
                      ? '💘 TURN-LOOK COMBO +150!'
                      : '💘 振り向き目線コンボ +150!'
                    : isEn
                      ? sub.momentTagEn
                      : sub.momentTagJa}
                </div>
              )}
            </div>
            {/* v8.9 Idea #1: Dedicated Inner Golden Double-Reticle Face-Lock Box right over NPC's Face! */}
            {sub.faceAngle === 'front' && !sub.id.startsWith('prop_') && (
              <div
                style={{
                  left: `${sub.headXNorm * 100}%`,
                  top: `${sub.headYNorm * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 sm:w-14 sm:h-14 pointer-events-none">
                <div className="w-full h-full rounded border-2 border-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.9)] animate-pulse flex items-center justify-center">
                  <div className="w-4 h-4 rounded-sm border border-emerald-300/90" />
                </div>
                <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1 rounded bg-amber-300 text-stone-950 text-[8px] font-mono font-black whitespace-nowrap shadow">
                  👁️ FACE LOCK
                </span>
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Top Viewfinder Telemetry & Controls Bar */}
      <div className="absolute top-12 left-4 right-4 sm:left-10 sm:right-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 bg-slate-950/85 border border-amber-400/70 rounded-xl px-2.5 py-1.5 backdrop-blur-sm shadow-xl">
          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-black text-rose-400">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            LIVE AF
          </span>
          <span
            className={`px-2 py-0.5 rounded-md border text-xs font-black ${gradeCls}`}>
            {isMiracleLive ? '👑 MIRACLE S+' : grade}
          </span>
          <span className="text-xs font-mono font-black text-amber-300">
            {score > 0 ? `+${score}pt` : isEn ? 'AIM AT SUBJECT' : '被写体を捉えろ'}
          </span>
          {/* v9.3 Idea #1: Live VS-BEST Score Meter inside the 3D Optical Viewfinder! */}
          {bestStagePhotoScore > 0 && score > 0 && (
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-black ${
                score > bestStagePhotoScore
                  ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400 text-stone-950 border-white animate-pulse shadow-[0_0_14px_rgba(250,204,21,0.9)]'
                  : 'bg-slate-900 border-slate-600 text-slate-300'
              }`}>
              {score > bestStagePhotoScore
                ? isEn
                  ? `🔥 BEAT BEST! +${score - bestStagePhotoScore}pt`
                  : `🔥 最高更新圏! +${score - bestStagePhotoScore}pt`
                : `VS BEST ${bestStagePhotoScore}pt`}
            </span>
          )}
          {/* Strategic Press Film Roll Indicator (+ v9.1 Idea #9 LAST SHOT ×1.15 Drama!) */}
          <span
            className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-black ${
              outOfFilm
                ? 'bg-red-950 border-red-400 text-red-200 animate-pulse'
                : isLastFilm
                  ? 'bg-gradient-to-r from-amber-300 to-rose-400 border-white text-stone-950 animate-pulse shadow-[0_0_16px_rgba(251,191,36,0.9)]'
                  : 'bg-slate-900 border-amber-400/70 text-amber-200'
            }`}>
            {isLastFilm
              ? isEn
                ? '🎞️ LAST SHOT! ×1.15'
                : '🎞️ ラスト1枚! ×1.15'
              : `🎞️ ${filmUnlimited ? '∞' : `${filmRemaining}/${filmMax}`}`}
          </span>
          <span className="hidden sm:inline text-[10px] font-mono text-slate-400">
            ISO 800 • f/1.8 • {zoom.toFixed(1)}x
          </span>
          {/* v9.0 Idea #8: Tonight's Cast Photography Collection Progress Pill */}
          {castTotalCount > 0 && (
            <span
              className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-black ${
                castPhotographedCount >= castTotalCount
                  ? 'bg-emerald-400 text-stone-950 border-white'
                  : 'bg-slate-900 border-pink-400/70 text-pink-200'
              }`}>
              👥 {castPhotographedCount}/{castTotalCount}
            </span>
          )}
          {/* v10.0 Idea #1: Remaining Unphotographed High-Rarity UR / SSR VIP Hunter Pill */}
          {evalRes && (evalRes.remainingUrCount > 0 || evalRes.remainingSsrCount > 0) && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300/80 bg-amber-950/90 text-amber-200 text-[10px] font-mono font-black">
              {evalRes.remainingUrCount > 0 && (
                <span>
                  👑UR{isEn ? ':' : '残'}
                  {evalRes.remainingUrCount}
                </span>
              )}
              {evalRes.remainingSsrCount > 0 && (
                <span>
                  💎SSR{isEn ? ':' : '残'}
                  {evalRes.remainingSsrCount}
                </span>
              )}
            </span>
          )}
          {/* v9.0 Idea #7: Quick Wall-Corner Peek Active Badge */}
          {cornerPeekActive && (
            <span className="px-2 py-0.5 rounded-md border border-sky-300 bg-sky-950/90 text-sky-200 text-[10px] font-black animate-pulse">
              👁️ {isEn ? 'CORNER PEEK' : '壁角覗き撮り'}
            </span>
          )}
          {/* v9.1 Idea #8: Locker / Cardboard Box Peephole Spy Shot Badge */}
          {peepholeActive && (
            <span className="px-2 py-0.5 rounded-md border border-emerald-300 bg-emerald-950/90 text-emerald-200 text-[10px] font-black animate-pulse">
              📦 {isEn ? 'PEEPHOLE +100pt' : 'のぞき穴潜伏撮影 +100pt'}
            </span>
          )}
          {/* v9.4 Idea #1: Prison Selfie Mode Active Pill */}
          {selfieMode && (
            <span className="px-2 py-0.5 rounded-md border border-pink-200 bg-gradient-to-r from-pink-600 to-amber-500 text-white text-[10px] font-black animate-pulse shadow">
              🤳 {isEn ? 'SELFIE +180pt' : '自撮り +180pt'} ({selfiePoseLabel})
            </span>
          )}
          {/* v9.5 Idea #7: Golden Film Roll 10s Golden Lens Fever Pill (×1.35 Photo Score!) */}
          {goldenLensSec > 0 && (
            <span className="px-2 py-0.5 rounded-md border border-white bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 text-stone-950 text-[10px] font-mono font-black animate-pulse shadow-[0_0_16px_rgba(250,204,21,0.95)]">
              🌟 {isEn ? `GOLDEN ×1.35 (${goldenLensSec}s)` : `黄金レンズ ×1.35 (${goldenLensSec}秒)`}
            </span>
          )}
          {/* v9.8 Idea #1: Paparazzi Zone Photo Streak Pill (A/S/S+ ×2+ => ×1.25 Score!) */}
          {photoStreak >= 2 && (
            <span className="px-2 py-0.5 rounded-md border border-amber-200 bg-gradient-to-r from-rose-600 via-pink-500 to-amber-400 text-white text-[10px] font-mono font-black animate-pulse shadow">
              📸 {isEn ? `ZONE ×${photoStreak} (×1.25)` : `パパラッチゾーン×${photoStreak} (×1.25)`}
            </span>
          )}
          {/* v8.5 Idea #1: Bullet-Time 0.28x Slow-Mo Camera Aim Energy Pill */}
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-mono font-black ${
              bulletTimePct > 10
                ? 'bg-cyan-950/90 border-cyan-400/80 text-cyan-200'
                : 'bg-slate-900 border-slate-600 text-slate-400'
            }`}>
            <span>
              {bulletTimePct > 10
                ? isEn
                  ? '⏳ SLOW-MO'
                  : '⏳ スロー照準'
                : isEn
                  ? '⏳ RECHARGE'
                  : '⏳ 回復中'}
            </span>
            <span className="w-10 h-1.5 rounded-full bg-slate-800 overflow-hidden inline-block">
              <span
                className="block h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-[width] duration-75"
                style={{width: `${Math.max(0, Math.min(100, bulletTimePct))}%`}}
              />
            </span>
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
          {onCycleLensFilter && (
            <button
              type="button"
              onClick={onCycleLensFilter}
              title={isEn ? 'T: Cycle Real-Time Lens Filter' : 'T: 撮影レンズフィルター切替'}
              className={`px-2 py-1 rounded-lg border text-xs font-black shadow transition-colors ${
                lensFilter === 'shojo'
                  ? 'bg-pink-500 text-white border-pink-200'
                  : lensFilter === 'noir'
                    ? 'bg-zinc-200 text-stone-950 border-white'
                    : 'bg-slate-900/90 hover:bg-slate-800 border-amber-400/70 text-amber-200'
              }`}>
              {lensFilterLabel}
            </button>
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

      {/* v9.8 Idea #10: Sleek Right-Edge Mobile Vertical Optical Zoom Gauge (1.0x ━━●━━ 3.2x) */}
      {usingTouch && showZoomGauge && (() => {
        const zPct = Math.max(0, Math.min(100, ((zoom - 1.0) / 2.2) * 100));
        return (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 z-35 pointer-events-none flex flex-col items-center gap-1 px-1.5 py-2 rounded-full bg-slate-950/82 border border-amber-400/70 shadow-xl">
            <span className="text-[8px] font-mono font-black text-amber-300">3.2x</span>
            <div className="relative w-1.5 h-24 rounded-full bg-slate-700 overflow-visible">
              <div
                className="absolute bottom-0 inset-x-0 rounded-full bg-gradient-to-t from-cyan-400 to-amber-300"
                style={{height: `${zPct}%`}}
              />
              <div
                className="absolute left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-amber-400 shadow"
                style={{bottom: `calc(${zPct}% - 6px)`}}
              />
            </div>
            <span className="text-[8px] font-mono font-black text-cyan-200">
              {zoom.toFixed(1)}x
            </span>
          </div>
        );
      })()}

      {/* v9.5 Idea #2: Unphotographed Cast Direction Edge Radar (✨NEW ◀ / ▶ ✨NEW)! */}
      {(newHintDir === 'left' || newHintDir === 'both') && (
        <div className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
          <span className="px-2 py-1 rounded-full bg-cyan-400/95 text-stone-950 border border-white text-[10px] font-black shadow-lg animate-pulse">
            ◀ ✨NEW
          </span>
        </div>
      )}
      {(newHintDir === 'right' || newHintDir === 'both') && (
        <div className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 pointer-events-none">
          <span className="px-2 py-1 rounded-full bg-cyan-400/95 text-stone-950 border border-white text-[10px] font-black shadow-lg animate-pulse">
            ✨NEW ▶
          </span>
        </div>
      )}

      {/* v8.7 Idea #10 Vertical Swipe Zoom + v9.5 Idea #10 Center Double-Tap Instant Shutter! */}
      {usingTouch && (
        <div
          className="absolute inset-x-16 top-24 bottom-52 pointer-events-auto touch-none"
          onPointerDown={(e) => {
            swipeZoomStartYRef.current = e.clientY;
            swipeZoomBaseRef.current = zoom;
            swipeMovedRef.current = false;
          }}
          onPointerMove={(e) => {
            if (swipeZoomStartYRef.current === null) return;
            const dy = swipeZoomStartYRef.current - e.clientY;
            if (Math.abs(dy) > 10) {
              swipeMovedRef.current = true;
              const nextZ = Math.max(
                1.0,
                Math.min(3.2, Number((swipeZoomBaseRef.current + dy * 0.012).toFixed(2))),
              );
              onChangeZoom(nextZ);
            }
          }}
          onPointerUp={() => {
            if (!swipeMovedRef.current && !outOfFilm) {
              const now = performance.now();
              if (now - lastCenterTapMsRef.current < 290) {
                lastCenterTapMsRef.current = 0;
                onShutter();
              } else {
                lastCenterTapMsRef.current = now;
              }
            }
            swipeZoomStartYRef.current = null;
          }}
          onPointerCancel={() => {
            swipeZoomStartYRef.current = null;
          }}
        />
      )}

      {/* v9.6 Idea #10: First-Time Mobile Viewfinder Gesture Micro-Hint (auto-fades in 3.4s!) */}
      {showMobileGestureTip && usingTouch && (
        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="px-3.5 py-1 rounded-full bg-slate-950/90 border border-cyan-300 text-cyan-100 text-[10px] font-black shadow-xl whitespace-nowrap">
            👆{' '}
            {isEn
              ? 'Swipe up/down to Zoom • Double-Tap center to Snap!'
              : '縦スワイプ望遠ズーム • 中央ダブルタップ即撮影！'}
          </div>
        </div>
      )}

      {/* v9.1 Idea #3: Golden Heart Couple Double Front-Face Lock Banner! */}
      {doubleFaceLock && !isNewBestShot && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="px-4 py-1 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 text-white border-2 border-amber-200 text-xs font-black shadow-[0_0_24px_rgba(244,114,182,0.95)] animate-pulse">
            💞 {isEn ? 'DOUBLE FRONT-FACE LOCK!! +250pt!' : '2人同時・正面顔ダブルロック!! +250pt!!'}
          </div>
        </div>
      )}

      {/* v9.4 Idea #9: Big Optical Self-Timer Countdown Overlay (3... 2... 1... 📸!) */}
      {selfTimerSec > 0 && (
        <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="px-7 py-4 rounded-3xl bg-slate-950/85 border-4 border-amber-300 text-amber-300 font-mono font-black text-6xl shadow-[0_0_40px_rgba(250,204,21,0.9)] animate-bounce">
            {selfTimerSec}
          </div>
        </div>
      )}

      {/* v8.7 Idea #2: 🏆 NEW BEST SHOT!! Auto-Pin Celebration Badge */}
      {isNewBestShot && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400 text-stone-950 border-2 border-white text-xs sm:text-sm font-black shadow-[0_0_24px_rgba(250,204,21,0.95)] animate-bounce">
            🏆 {isEn ? 'NEW BEST SHOT TONIGHT!!' : '今夜のベストショット記録更新!!'}
          </div>
        </div>
      )}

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

          {/* Right-Thumb Pro Mobile Camera Control Rig (v9.2 Idea #10: Crisp 2-Row Zero-Mis-Tap Ergonomics!) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`absolute ${
              leftHanded ? 'left-8 items-start' : 'right-8 items-end'
            } flex flex-col gap-1.5 pointer-events-auto`}
            style={{bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))'}}>
            {/* Row 1: Compact Special Actions (3-Shot Comic / Lens Filter / Say Cheese!) */}
            <div className="flex items-center gap-1 bg-slate-950/85 border border-white/25 rounded-full p-1 shadow-xl">
              {onBurstShutter && (
                <button
                  type="button"
                  disabled={outOfFilm || burstProgress > 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (!outOfFilm && burstProgress === 0) onBurstShutter();
                  }}
                  className={`h-8 px-2.5 rounded-full text-[10px] font-black transition-all ${
                    burstProgress > 0
                      ? 'bg-rose-600 text-white animate-pulse'
                      : outOfFilm
                        ? 'bg-slate-800 text-slate-500'
                        : 'bg-gradient-to-r from-rose-500 to-amber-400 text-stone-950'
                  }`}>
                  {burstProgress > 0
                    ? `🎞️${burstProgress}/3`
                    : isEn
                      ? '📖3x+150'
                      : '📖3連写+150'}
                </button>
              )}
              {onCycleLensFilter && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onCycleLensFilter();
                  }}
                  className={`w-8 h-8 rounded-full text-xs font-black transition-all ${
                    lensFilter === 'shojo'
                      ? 'bg-pink-500 text-white'
                      : lensFilter === 'noir'
                        ? 'bg-zinc-200 text-stone-950'
                        : 'bg-slate-800/90 text-amber-200'
                  }`}>
                  {lensFilter === 'shojo' ? '🌸' : lensFilter === 'noir' ? '🎞️' : '🎨'}
                </button>
              )}
              {onSayCheese && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSayCheese();
                  }}
                  className="w-8 h-8 rounded-full bg-cyan-500 text-stone-950 text-xs font-black shadow">
                  😗
                </button>
              )}
              {onToggleSelfie && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onToggleSelfie();
                  }}
                  className={`w-8 h-8 rounded-full text-xs font-black shadow transition-colors ${
                    selfieMode
                      ? 'bg-pink-500 text-white border border-amber-200'
                      : 'bg-slate-800/90 text-pink-200'
                  }`}>
                  🤳
                </button>
              )}
              {selfieMode && onCycleSelfiePose && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onCycleSelfiePose();
                  }}
                  className="h-8 px-2 rounded-full bg-fuchsia-600 text-white border border-amber-200 text-[10px] font-black shadow">
                  {selfiePose === 'salute' ? '🫡' : selfiePose === 'point' ? '👉' : '✌️'}
                </button>
              )}
              {onStartSelfTimer && (
                <button
                  type="button"
                  disabled={outOfFilm || selfTimerSec > 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (!outOfFilm && selfTimerSec <= 0) onStartSelfTimer();
                  }}
                  className={`h-8 px-2 rounded-full text-[10px] font-black shadow ${
                    selfTimerSec > 0
                      ? 'bg-amber-400 text-stone-950 animate-pulse'
                      : 'bg-slate-800/90 text-amber-200'
                  }`}>
                  {selfTimerSec > 0 ? `⏱️${selfTimerSec}` : '⏱️3s'}
                </button>
              )}
            </div>
            {/* Row 2: 1-Tap Optical Focal Zoom Presets (1x / 2x / 3x) right above thumb! */}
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
                    className={`w-9 h-8 rounded-full text-[10px] font-mono font-black transition-all ${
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

              {/* Iconic Circular Camera Shutter Button (Tap: Snap • v9.9 Long-Press 0.42s: 3s Self-Timer!) */}
              <button
                type="button"
                disabled={outOfFilm}
                aria-label={
                  isEn
                    ? 'Snap Photo (Hold for 3s Timer)'
                    : 'シャッター撮影（長押しで3秒タイマー）'
                }
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (outOfFilm) return;
                  if (e.currentTarget.isConnected) {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {}
                  }
                  shutterLpFiredRef.current = false;
                  if (shutterLpTimerRef.current) {
                    window.clearTimeout(shutterLpTimerRef.current);
                  }
                  if (onStartSelfTimer && selfTimerSec <= 0) {
                    shutterLpTimerRef.current = window.setTimeout(() => {
                      shutterLpTimerRef.current = 0;
                      shutterLpFiredRef.current = true;
                      onStartSelfTimer();
                    }, 420);
                  } else {
                    onShutter();
                  }
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  const hadPending = shutterLpTimerRef.current !== 0;
                  if (shutterLpTimerRef.current) {
                    window.clearTimeout(shutterLpTimerRef.current);
                    shutterLpTimerRef.current = 0;
                  }
                  if (hadPending && !shutterLpFiredRef.current && !outOfFilm) {
                    onShutter();
                  }
                }}
                onPointerCancel={() => {
                  if (shutterLpTimerRef.current) {
                    window.clearTimeout(shutterLpTimerRef.current);
                    shutterLpTimerRef.current = 0;
                  }
                }}
                onLostPointerCapture={() => {
                  if (shutterLpTimerRef.current) {
                    window.clearTimeout(shutterLpTimerRef.current);
                    shutterLpTimerRef.current = 0;
                  }
                }}
                className={`relative w-[78px] h-[78px] rounded-full p-1.5 border-4 transition-transform active:scale-90 flex items-center justify-center ${
                  outOfFilm
                    ? 'border-slate-500 bg-slate-900/90 opacity-65'
                    : isGreatShot || hasFaceLock
                      ? 'border-amber-300 bg-slate-950/75 shadow-[0_0_30px_rgba(251,191,36,0.95)] animate-pulse'
                      : 'border-white bg-slate-950/75 shadow-2xl'
                }`}>
                {hasFaceLock && !outOfFilm && (
                  <span className="absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded-full bg-amber-300 text-stone-950 border border-white text-[8px] font-black whitespace-nowrap shadow">
                    👁️ LOCK!
                  </span>
                )}
                <span
                  className={`w-full h-full rounded-full flex flex-col items-center justify-center font-black ${
                    outOfFilm
                      ? 'bg-slate-700 text-slate-300'
                      : isGreatShot || hasFaceLock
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
                {/* v10.0 Idea #10: Subtle Mobile Long-Press Timer Micro-Hint */}
                {!outOfFilm && onStartSelfTimer && (
                  <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-1.5 rounded bg-slate-950/85 text-amber-200 text-[8px] font-black whitespace-nowrap pointer-events-none">
                    {isEn ? 'HOLD ⏱️3s' : '長押し⏱️3s'}
                  </span>
                )}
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
            className="flex flex-wrap items-center justify-center gap-2.5 pointer-events-auto"
            onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              disabled={outOfFilm || burstProgress > 0}
              onClick={onShutter}
              className={`px-5 py-2.5 rounded-full font-black text-sm sm:text-base border-2 flex items-center gap-2 transition-all ${
                outOfFilm || burstProgress > 0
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
            {onBurstShutter && (
              <button
                type="button"
                disabled={outOfFilm || burstProgress > 0}
                onClick={onBurstShutter}
                className={`px-4 py-2.5 rounded-full font-black text-xs sm:text-sm border-2 flex items-center gap-1.5 transition-all ${
                  burstProgress > 0
                    ? 'bg-rose-600 border-amber-300 text-white animate-pulse'
                    : outOfFilm
                      ? 'bg-slate-800/90 border-slate-600 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-fuchsia-600 via-rose-600 to-amber-500 hover:brightness-110 active:scale-95 text-white border-amber-200 shadow-xl'
                }`}>
                <span>📖</span>
                <span>
                  {burstProgress > 0
                    ? isEn
                      ? `BURST ${burstProgress}/3…`
                      : `3連写撮影中 ${burstProgress}/3…`
                    : isEn
                      ? '3-SHOT COMIC [B] (+150pt)'
                      : '3連写3コマ劇画 [B] (+150pt)'}
                </span>
              </button>
            )}
            {onSayCheese && (
              <button
                type="button"
                onClick={onSayCheese}
                className="px-3.5 py-2.5 rounded-full font-black text-xs sm:text-sm border-2 bg-cyan-500/95 hover:bg-cyan-400 active:scale-95 text-stone-950 border-white shadow-xl flex items-center gap-1">
                <span>😗</span>
                <span>{isEn ? 'Say Cheese! [Q]' : 'ハイチーズ [Q]'}</span>
              </button>
            )}
            {onToggleSelfie && (
              <button
                type="button"
                onClick={onToggleSelfie}
                className={`px-3.5 py-2.5 rounded-full font-black text-xs sm:text-sm border-2 active:scale-95 shadow-xl flex items-center gap-1 transition-all ${
                  selfieMode
                    ? 'bg-gradient-to-r from-pink-500 to-amber-400 text-stone-950 border-white'
                    : 'bg-slate-900/90 hover:bg-slate-800 text-pink-200 border-pink-400/80'
                }`}>
                <span>🤳</span>
                <span>{isEn ? 'Selfie [R]' : '自撮り [R]'}</span>
              </button>
            )}
            {selfieMode && onCycleSelfiePose && (
              <button
                type="button"
                onClick={onCycleSelfiePose}
                className="px-3.5 py-2.5 rounded-full font-black text-xs sm:text-sm border-2 bg-fuchsia-600 hover:bg-fuchsia-500 active:scale-95 text-white border-amber-200 shadow-xl flex items-center gap-1">
                <span>{selfiePoseLabel}</span>
                <span className="font-mono text-[10px] opacity-85">[G]</span>
              </button>
            )}
            {onStartSelfTimer && (
              <button
                type="button"
                disabled={outOfFilm || selfTimerSec > 0}
                onClick={onStartSelfTimer}
                className={`px-3 py-2.5 rounded-full font-black text-xs sm:text-sm border-2 active:scale-95 shadow-xl flex items-center gap-1 ${
                  selfTimerSec > 0
                    ? 'bg-amber-400 text-stone-950 border-white animate-pulse'
                    : outOfFilm
                      ? 'bg-slate-800 text-slate-500 border-slate-600 cursor-not-allowed'
                      : 'bg-slate-900/90 hover:bg-slate-800 text-amber-200 border-amber-400/80'
                }`}>
                <span>⏱️</span>
                <span>
                  {selfTimerSec > 0 ? `${selfTimerSec}s…` : isEn ? '3s Timer' : '3秒タイマー'}
                </span>
              </button>
            )}
          </div>
          <div className="text-[10px] font-bold text-white/80 bg-black/50 px-2.5 py-0.5 rounded-full">
            {isEn
              ? 'Drag aim • Wheel Zoom • [Q] Say Cheese • [R] Selfie (+180pt) • [Space] Snap • [B] 3-Shot!'
              : 'ドラッグ照準 • ホイール望遠 • [Q] ハイチーズ • [R] 自撮り(+180pt) • [Space] 生激写 • [B] 3連写!'}
          </div>
        </div>
      )}
    </div>
  );
});

export const CapturedPhotoGalleryModal = React.memo(function CapturedPhotoGalleryModal({
  photos,
  lang,
  onToggleFavorite,
  onPinTitlePhoto,
  onDeletePhoto,
  onClearAll,
  onClose,
}: {
  photos: CapturedTabloidPhoto[];
  lang: Lang;
  onToggleFavorite?: (id: string) => void;
  onPinTitlePhoto?: (id: string) => void;
  onDeletePhoto?: (id: string) => void;
  onClearAll?: () => void;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  // v9.2 Idea #7: Gallery Favorites Filter & Rank/Newest Sort!
  const [filterMode, setFilterMode] = useState<'all' | 'fav'>('all');
  const [sortMode, setSortMode] = useState<'newest' | 'score'>('newest');

  const favCount = photos.filter((p) => p.favorite).length;
  const visiblePhotos = (() => {
    const filtered =
      filterMode === 'fav' ? photos.filter((p) => p.favorite) : [...photos];
    if (sortMode === 'score') {
      filtered.sort((a, b) => b.score - a.score);
    }
    return filtered;
  })();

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
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-amber-400/30">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
              {isEn ? 'LIVE 3D FRONT-PAGE ARCHIVE' : '3D生激写・朝刊一面ギャラリー'}
            </div>
            <h2 className="text-lg font-black text-white flex items-center gap-2 flex-wrap">
              <span>
                📸 {isEn ? 'Captured Scoop Photos' : '撮影した朝刊スクープ写真'} ({photos.length})
              </span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/70 text-emerald-200 text-[9px] font-mono">
                💾 {isEn ? 'IndexedDB Saved' : 'IndexedDB永続保存'}
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {photos.length > 0 && onClearAll && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-2.5 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-500/70 text-rose-200 font-black text-[11px]">
                🗑️ {isEn ? 'Clear' : '全削除'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow">
              {isEn ? 'CLOSE' : '閉じる'}
            </button>
          </div>
        </div>

        {/* v9.2 Idea #7: Filter (All / ★ Favorites) + Sort (Newest / Top Score) Bar */}
        {photos.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px] font-black">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setFilterMode('all');
                }}
                className={`px-2.5 py-1 rounded-lg border transition-colors ${
                  filterMode === 'all'
                    ? 'bg-amber-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}>
                {isEn ? `All (${photos.length})` : `すべて (${photos.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setFilterMode('fav');
                }}
                className={`px-2.5 py-1 rounded-lg border transition-colors ${
                  filterMode === 'fav'
                    ? 'bg-pink-500 text-white border-amber-300'
                    : 'bg-slate-800 text-amber-200 border-slate-700 hover:bg-slate-700'
                }`}>
                ★ {isEn ? `Favorites (${favCount})` : `お気に入り (${favCount})`}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setSortMode('newest');
                }}
                className={`px-2.5 py-1 rounded-lg border transition-colors ${
                  sortMode === 'newest'
                    ? 'bg-sky-400 text-stone-950 border-white'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                🕒 {isEn ? 'Newest' : '新着順'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setSortMode('score');
                }}
                className={`px-2.5 py-1 rounded-lg border transition-colors ${
                  sortMode === 'score'
                    ? 'bg-rose-500 text-white border-amber-300'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                🏆 {isEn ? 'Top Rank' : '高ランク順'}
              </button>
              {/* v9.7 Idea #9: 1-Click Top-2 Dual-Spread Special Broadsheet PNG Export! */}
              {visiblePhotos.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    const p1 = visiblePhotos[0];
                    const p2 = visiblePhotos[1];
                    const combinedScore = p1.score + p2.score;
                    downloadFullBroadsheetPng({
                      paperTitle: isEn
                        ? 'PRISON ROMANCE SPECIAL COLLAB'
                        : 'プリズンロマンス 2枚見開き特大号',
                      headline: p1.headline,
                      subhead: `${p1.stageName} × ${p2.stageName}`,
                      stageName: p1.stageName,
                      score: combinedScore,
                      copies: Math.max(24000, combinedScore * 520),
                      styleTitle: isEn
                        ? '📸 DUAL COVER SHOWDOWN'
                        : '📸 伝説の2枚見開き表紙対決',
                      leadPhotoUrl: p1.dataUrl,
                      secondPhotoUrl: p2.dataUrl,
                      collageMode: 'dual',
                      replies: generateNetizenBuzzReplies([p1, p2], lang),
                      layout: 'tabloid',
                      lang,
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg border border-amber-300 bg-gradient-to-r from-amber-400 to-pink-400 text-stone-950 shadow hover:brightness-110">
                  📰 {isEn ? '2-Spread PNG' : '2枚見開きPNG'}
                </button>
              )}
            </div>
          </div>
        )}

        {visiblePhotos.length === 0 ? (
          <div className="py-12 text-center text-slate-300 text-sm font-bold">
            {filterMode === 'fav'
              ? isEn
                ? 'No starred favorites yet! Tap ☆ on any scoop photo to pin your best shots.'
                : 'お気に入り写真はまだありません！写真の ☆ ボタンで神ショットをピン留めできます。'
              : isEn
                ? 'Press [P] during gameplay to open the 3D Optical Viewfinder & snap real front-page scoops!'
                : 'プレイ中に [P] キー（または 📸ファインダー）で3Dカメラを構えて決定的瞬間を激写すると、ここに朝刊一面として保存されます！'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {visiblePhotos.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl bg-slate-950/90 border overflow-hidden shadow-lg flex flex-col ${
                  p.isMiracle
                    ? 'border-amber-300 ring-2 ring-amber-300/80 shadow-[0_0_20px_rgba(250,204,21,0.45)]'
                    : p.favorite
                      ? 'border-amber-400 ring-1 ring-amber-300/60'
                      : 'border-slate-700'
                }`}>
                <img
                  src={p.dataUrl}
                  alt={p.headline}
                  className="w-full h-auto block border-b border-slate-800"
                />
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-black text-amber-300 truncate flex items-center gap-1">
                      {p.is3PanelComic && (
                        <span className="px-1 py-0.2 rounded bg-rose-600 text-white text-[9px] shrink-0">
                          📖3コマ
                        </span>
                      )}
                      {p.rarity && p.rarity !== 'N' && (
                        <span className="px-1 py-0.2 rounded bg-amber-400 text-stone-950 text-[9px] shrink-0">
                          {p.rarity}
                        </span>
                      )}
                      {p.isMiracle && (
                        <span className="px-1 py-0.2 rounded bg-gradient-to-r from-amber-300 to-rose-400 text-stone-950 text-[9px] shrink-0">
                          👑MIRACLE
                        </span>
                      )}
                      <span className="truncate">
                        [{p.rank}] +{p.score}pt • {p.stageName}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {p.headline}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onPinTitlePhoto && (
                      <button
                        type="button"
                        title={
                          isEn
                            ? 'Pin to Title Screen Showcase Frame'
                            : 'タイトル画面の額縁に飾る'
                        }
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          onPinTitlePhoto(p.id);
                        }}
                        className={`px-2 py-1.5 rounded-lg border text-xs font-black transition-colors ${
                          p.pinnedTitle
                            ? 'bg-pink-500 text-white border-amber-300 shadow'
                            : 'bg-slate-800 hover:bg-slate-700 text-pink-200 border-slate-600'
                        }`}>
                        📌
                      </button>
                    )}
                    {onToggleFavorite && (
                      <button
                        type="button"
                        aria-label={isEn ? 'Toggle Favorite' : 'お気に入り切替'}
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          onToggleFavorite(p.id);
                        }}
                        className={`px-2 py-1.5 rounded-lg border text-xs font-black transition-colors ${
                          p.favorite
                            ? 'bg-amber-400 text-stone-950 border-white'
                            : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-slate-600'
                        }`}>
                        {p.favorite ? '★' : '☆'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadPhoto(p)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-stone-950 text-xs font-black shadow">
                      ⬇ PNG
                    </button>
                    {onDeletePhoto && (
                      <button
                        type="button"
                        aria-label={isEn ? 'Delete photo' : '写真を削除'}
                        onClick={() => onDeletePhoto(p.id)}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-800 border border-slate-600 text-rose-200 text-xs font-black">
                        🗑️
                      </button>
                    )}
                  </div>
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
  photoTone = 'original',
  onChangePhotoTone,
  photoSticker = 'none',
  onChangePhotoSticker,
  collageMode = 'single',
  onChangeCollageMode,
  onOpenFullGallery,
  onSelectLeadPhoto,
}: {
  photos: CapturedTabloidPhoto[];
  lang: Lang;
  isDarkPaper?: boolean;
  photoTone?: PhotoToneId;
  onChangePhotoTone?: (tone: PhotoToneId) => void;
  photoSticker?: PaperStickerId;
  onChangePhotoSticker?: (st: PaperStickerId) => void;
  collageMode?: 'single' | 'dual';
  onChangeCollageMode?: (mode: 'single' | 'dual') => void;
  onOpenFullGallery: () => void;
  onSelectLeadPhoto?: (photo: CapturedTabloidPhoto) => void;
}) {
  const isEn = lang === 'en';
  const [digestAuto, setDigestAuto] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // v8.5 Idea #8: Instant Highlights Digest Reel auto-slideshow on the broadsheet!
  useEffect(() => {
    if (!digestAuto || photos.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % photos.length);
      gameAudio.playScoreTick(0.8);
    }, 1500);
    return () => window.clearInterval(id);
  }, [digestAuto, photos.length]);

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
  const shownIdx = activeIdx % sorted.length;
  const shownShot = sorted[shownIdx] ?? sorted[0];
  // v8.9 Idea #4: Regenerate Headline & Reader Buzz dynamically around the player's selected photo!
  const edition = generateDynamicTabloidEdition(
    shownIdx === 0 ? sorted : [shownShot],
    lang,
  );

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
      className={`w-full rounded-xl border-2 p-2.5 space-y-2 shadow-inner ${
        isDarkPaper
          ? 'bg-slate-950/90 border-amber-400/75 text-slate-100'
          : 'bg-[#fdfaf2] border-stone-900 text-stone-900'
      }`}>
      {/* Dynamic Edition Masthead Ribbon */}
      <div
        className={`w-full rounded-md px-2.5 py-1 flex items-center justify-between gap-2 text-[11px] font-black tracking-wide ${edition.ribbonCls}`}>
        <span className="truncate">{edition.ribbonText}</span>
        <div className="flex items-center gap-1 shrink-0">
          {photos.length > 1 && onChangeCollageMode && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playPageFlip();
                onChangeCollageMode(collageMode === 'dual' ? 'single' : 'dual');
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-black border transition-colors ${
                collageMode === 'dual'
                  ? 'bg-emerald-400 text-stone-950 border-white'
                  : 'bg-black/35 hover:bg-black/55 text-white border-white/30'
              }`}>
              {collageMode === 'dual'
                ? isEn
                  ? '🖼️ 1-Photo'
                  : '🖼️ 1枚ド迫力'
                : isEn
                  ? '📰 2-Spread'
                  : '📰 2枚見開き'}
            </button>
          )}
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setDigestAuto((v) => !v)}
              className={`px-2 py-0.5 rounded text-[10px] font-black border transition-colors ${
                digestAuto
                  ? 'bg-amber-400 text-stone-950 border-white animate-pulse'
                  : 'bg-black/35 hover:bg-black/55 text-white border-white/30'
              }`}>
              {digestAuto
                ? isEn
                  ? '⏸ REEL'
                  : '⏸ 停止'
                : isEn
                  ? '🎬 REEL'
                  : '🎬 ダイジェスト'}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenFullGallery}
            className="px-2 py-0.5 rounded bg-black/35 hover:bg-black/55 text-white text-[10px] font-black border border-white/30">
            {isEn ? `ALL (${photos.length}) ↗` : `全${photos.length}枚 ↗`}
          </button>
        </div>
      </div>

      {/* Crisp Full-Width Editorial Headline + Deck (Zero narrow-column text wrap!) */}
      <div className="space-y-1 border-b border-current/20 pb-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-black opacity-90">
          <span className="px-2 py-0.5 rounded bg-amber-400 text-stone-950 shrink-0">
            {edition.comboTag}
          </span>
          <span className="truncate">{edition.subhead}</span>
        </div>
        <div className="text-sm sm:text-base font-black leading-snug">
          {edition.headline}
        </div>
      </div>

      {/* LARGE Hero Front-Page Lead Photo (Single Hero OR v9.3 Idea #2 Dual 2-Photo Spread! + v9.9 Miracle Gold Rim!) */}
      <div
        className={`relative w-full rounded-lg overflow-hidden border-2 bg-stone-950 ${
          shownShot.isMiracle
            ? 'border-amber-300 ring-2 ring-amber-300/80 shadow-[0_0_24px_rgba(250,204,21,0.65)]'
            : 'border-stone-800'
        }`}>
        {collageMode === 'dual' && sorted.length >= 2 ? (
          <div className="grid grid-cols-2 gap-1 bg-stone-950">
            {[shownShot, sorted[(shownIdx + 1) % sorted.length]].map((dp, dIdx) => (
              <div key={`${dp.id}_${dIdx}`} className="relative">
                <img
                  src={dp.dataUrl}
                  alt={dp.headline}
                  style={{
                    filter:
                      photoTone === 'bw'
                        ? 'grayscale(1) contrast(1.3)'
                        : photoTone === 'sepia'
                          ? 'sepia(0.85) contrast(1.08)'
                          : photoTone === 'vivid'
                            ? 'saturate(1.5) contrast(1.1) brightness(1.04)'
                            : 'none',
                  }}
                  className="w-full h-[210px] object-cover block transition-[filter] duration-150"
                />
                {dIdx === 1 && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-stone-950/85 text-amber-300 text-[9px] font-black border border-amber-300/60">
                    #2 • {dp.rank} • +{dp.score}pt
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <img
            src={shownShot.dataUrl}
            alt={shownShot.headline}
            style={{
              filter:
                photoTone === 'bw'
                  ? 'grayscale(1) contrast(1.3)'
                  : photoTone === 'sepia'
                    ? 'sepia(0.85) contrast(1.08)'
                    : photoTone === 'vivid'
                      ? 'saturate(1.5) contrast(1.1) brightness(1.04)'
                      : 'none',
            }}
            className="w-full max-h-[240px] object-cover block transition-[filter] duration-150"
          />
        )}
        <div
          className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-black border shadow ${
            shownShot.isMiracle
              ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400 text-stone-950 border-white'
              : 'bg-rose-600/95 text-white border-amber-300'
          }`}>
          {shownShot.isMiracle
            ? `👑 MIRACLE S+ • +${shownShot.score}pt`
            : `#${shownIdx + 1} • ${shownShot.rank} • +${shownShot.score}pt`}
        </div>
        {/* v9.1 Idea #5: Live Editorial Photo Sticker Overlay! */}
        {photoSticker !== 'none' && (
          <div
            className={`absolute top-2 right-2 px-3 py-1 rounded-lg border-2 border-amber-200 text-white font-black text-xs sm:text-sm -rotate-6 shadow-xl pointer-events-none ${
              photoSticker === 'heart'
                ? 'bg-pink-600/95'
                : photoSticker === 'secret'
                  ? 'bg-red-900/95'
                  : 'bg-rose-600/95'
            }`}>
            {photoSticker === 'secret'
              ? isEn
                ? '🔒 TOP SECRET'
                : '【極秘】'
              : photoSticker === 'scoop'
                ? isEn
                  ? '⚡ SCOOP!!'
                  : '⚡ 特報スクープ!!'
                : isEn
                  ? '♡ FORBIDDEN LOVE ♡'
                  : '♡ 禁断の恋 ♡'}
          </div>
        )}
        {onChangePhotoTone && (
          <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 bg-slate-950/85 border border-white/25 rounded-lg p-0.5 shadow-lg">
            {(
              [
                ['original', isEn ? '🎨 Orig' : '🎨原色'],
                ['bw', isEn ? '🎞️ B&W' : '🎞️白黒'],
                ['sepia', isEn ? '📜 Sepia' : '📜セピア'],
                ['vivid', isEn ? '✨ Vivid' : '✨鮮やか'],
              ] as const
            ).map(([tid, tlbl]) => (
              <button
                key={tid}
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onChangePhotoTone(tid);
                }}
                className={`px-1.5 py-0.5 rounded text-[9px] font-black transition-all ${
                  photoTone === tid
                    ? 'bg-amber-400 text-stone-950'
                    : 'text-slate-200 hover:bg-white/15'
                }`}>
                {tlbl}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => downloadPhoto(shownShot)}
          className="absolute bottom-1.5 right-1.5 px-2.5 py-1 rounded-md bg-emerald-400 hover:bg-emerald-300 text-stone-950 text-[10px] font-black shadow-lg">
          ⬇ PNG
        </button>
      </div>

      {/* v9.1 Idea #5: 1-Tap Front-Page Photo Sticker Bar (burned into full broadsheet PNG too!) */}
      {onChangePhotoSticker && (
        <div className="flex flex-wrap items-center gap-1 text-[10px] font-black">
          <span className="opacity-75 mr-0.5">
            🏷️ {isEn ? 'Sticker:' : '紙面スタンプ:'}
          </span>
          {(
            [
              ['none', isEn ? 'Standard' : '標準号外'],
              ['secret', isEn ? '🔒 TOP SECRET' : '🔒 極秘'],
              ['scoop', isEn ? '⚡ SCOOP!!' : '⚡ スクープ!!'],
              ['heart', isEn ? '♡ LOVE' : '♡ 禁断の恋'],
            ] as const
          ).map(([sid, slbl]) => (
            <button
              key={sid}
              type="button"
              onClick={() => {
                gameAudio.playStampSlam();
                onChangePhotoSticker(sid);
              }}
              className={`px-2 py-0.5 rounded-md border transition-all ${
                photoSticker === sid
                  ? 'bg-rose-600 text-white border-amber-300 shadow'
                  : 'bg-black/10 border-current/25 opacity-80 hover:opacity-100'
              }`}>
              {slbl}
            </button>
          ))}
        </div>
      )}

      {/* Concise 2-Line Correspondent Caption + Clean Tags */}
      <div className="flex flex-col gap-1 text-left">
        <p className="text-[11px] leading-snug font-bold opacity-90 line-clamp-2">
          <span className="text-rose-600 font-black mr-1.5">
            {isEn ? '[REPORT]' : '【特派員】'}
          </span>
          {shownIdx === 0 ? edition.leadBody : shownShot.headline}
        </p>
        <div className="flex flex-wrap gap-1">
          {shownShot.tags.slice(0, 3).map((tg, i) => (
            <span
              key={i}
              className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${
                isDarkPaper
                  ? 'bg-slate-900 border-amber-400/50 text-amber-200'
                  : 'bg-amber-50 border-stone-800/30 text-stone-800'
              }`}>
              {tg}
            </span>
          ))}
        </div>
      </div>

      {/* v8.6 Idea #2 + v8.9 Idea #4: Netizen Buzz Replies tailored to currently selected lead photo! */}
      {(() => {
        const replies = generateNetizenBuzzReplies(
          shownIdx === 0 ? sorted : [shownShot],
          lang,
        );
        return (
          <div className="relative pt-1 border-t border-current/20 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-black">
              <span className="text-rose-600">
                💬 {isEn ? 'LIVE READER BUZZ' : '読者＆SNSバズ反響'}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-rose-600 text-white text-[9px] -rotate-2 shadow">
                🔥 {isEn ? 'TRENDING #1!!' : 'トレンド1位・大バズ中!!'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {replies.slice(0, 2).map((rp, rIdx) => (
                <div
                  key={rIdx}
                  className={`px-2 py-1 rounded-lg border text-[10px] leading-snug ${
                    isDarkPaper
                      ? 'bg-slate-900/90 border-slate-700 text-slate-200'
                      : 'bg-white/90 border-stone-800/25 text-stone-800'
                  }`}>
                  <div className="flex items-center justify-between gap-1 text-[9px] font-black opacity-75">
                    <span className="truncate">{rp.handle}</span>
                    <span className="text-rose-500 shrink-0">♥ {rp.likes}</span>
                  </div>
                  <div className="font-bold line-clamp-2">{rp.text}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Contact Sheet Strip of Extra Shots Snapped This Night */}
      {photos.length > 1 && (
        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
          {sorted.slice(0, 4).map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                gameAudio.playPageFlip();
                setDigestAuto(false);
                setActiveIdx(idx);
                onSelectLeadPhoto?.(p);
              }}
              title={isEn ? 'Select photo to preview' : 'クリックで一面プレビュー切替'}
              className={`group relative rounded overflow-hidden border-2 transition-all ${
                shownIdx === idx
                  ? 'border-amber-400 ring-2 ring-amber-300/60 scale-[1.02]'
                  : 'border-stone-600 hover:border-amber-300 opacity-85 hover:opacity-100'
              }`}>
              <img
                src={p.dataUrl}
                alt={p.headline}
                className="w-full h-12 object-cover block"
              />
              <span className="absolute top-0.5 left-0.5 px-1 rounded bg-stone-950/85 text-amber-300 text-[8px] font-black">
                #{idx + 1} {p.rank}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
