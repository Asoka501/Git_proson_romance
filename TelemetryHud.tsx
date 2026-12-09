/**
 * Milestone 0 / Sprint 0.2 — Real-Time Action Gym & Frame Telemetry HUD.
 * Polls the zero-allocation FrameTelemetry ref at 10Hz so measuring never hurts 60fps.
 */
import type {MutableRefObject} from 'react';
import React, {useEffect, useState} from 'react';
import type {FrameTelemetry} from './engine/simTypes';
import type {CameraPreset, Lang} from './types';

interface TelemetryView {
  fps: number;
  frameMs: number;
  inputMs: number;
  physicsMs: number;
  actionsMs: number;
  aiMs: number;
  fxCameraMs: number;
  playerSpeed: number;
  inputMag: number;
  isSneaking: boolean;
  isOnIce: boolean;
  isNoisy: boolean;
  leanDeg: number;
  bankDeg: number;
  skidActive: boolean;
  wallSlideActive: boolean;
  wallHugActive: boolean;
  poseState: string;
  strideDeg: number;
  bufferedFires: number;
  ambushBufMs: number;
  romanceBufMs: number;
  nearestNpcDist: number;
  visionChecks: number;
  activeAlerts: number;
  lastAiTransition: string;
  lastBufferedAction: string;
  seenRays: number;
  blockedRays: number;
}

export function TelemetryHud({
  lang,
  isGymMode,
  showVisionRays,
  cameraPreset,
  telemetryRef,
  onToggleRays,
  onSelectCamera,
  onZoomStep,
  onOrbitStep,
  onResetCamera,
  onResetGym,
  onRefillGym,
  gymCrowdSize = 4,
  onCycleGymCrowd,
  onGrantBatonGym,
  onTriggerFiestaGym,
  onTriggerWindGym,
  onTriggerKoGym,
  onTriggerDefeatPreviewGym,
  onTriggerHurtGym,
  onClose,
}: {
  lang: Lang;
  isGymMode: boolean;
  showVisionRays: boolean;
  cameraPreset: CameraPreset;
  telemetryRef: MutableRefObject<FrameTelemetry>;
  onToggleRays: () => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onZoomStep: (delta: number) => void;
  onOrbitStep: (deltaYaw: number) => void;
  onResetCamera: () => void;
  onResetGym?: () => void;
  onRefillGym?: () => void;
  gymCrowdSize?: number;
  onCycleGymCrowd?: () => void;
  onGrantBatonGym?: () => void;
  onTriggerFiestaGym?: () => void;
  onTriggerWindGym?: () => void;
  onTriggerKoGym?: () => void;
  onTriggerDefeatPreviewGym?: () => void;
  onTriggerHurtGym?: () => void;
  onClose: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [snap, setSnap] = useState<TelemetryView>({
    fps: 60,
    frameMs: 0,
    inputMs: 0,
    physicsMs: 0,
    actionsMs: 0,
    aiMs: 0,
    fxCameraMs: 0,
    playerSpeed: 0,
    inputMag: 0,
    isSneaking: false,
    isOnIce: false,
    isNoisy: false,
    leanDeg: 0,
    bankDeg: 0,
    skidActive: false,
    wallSlideActive: false,
    wallHugActive: false,
    poseState: 'idle',
    strideDeg: 0,
    bufferedFires: 0,
    ambushBufMs: 0,
    romanceBufMs: 0,
    nearestNpcDist: 99,
    visionChecks: 0,
    activeAlerts: 0,
    lastAiTransition: '—',
    lastBufferedAction: '—',
    seenRays: 0,
    blockedRays: 0,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = telemetryRef.current;
      let seenRays = 0;
      let blockedRays = 0;
      for (let i = 0; i < t.visionRayCount; i++) {
        const st = t.visionRays[i].status;
        if (st === 'seen') seenRays++;
        else if (st === 'blocked_wall' || st === 'blocked_cart') blockedRays++;
      }
      setSnap({
        fps: Math.round(t.fps),
        frameMs: Number(t.frameMs.toFixed(2)),
        inputMs: Number(t.inputMs.toFixed(2)),
        physicsMs: Number(t.physicsMs.toFixed(2)),
        actionsMs: Number(t.actionsMs.toFixed(2)),
        aiMs: Number(t.aiMs.toFixed(2)),
        fxCameraMs: Number(t.fxCameraMs.toFixed(2)),
        playerSpeed: Number(t.playerSpeed.toFixed(2)),
        inputMag: Number(t.inputMag.toFixed(2)),
        isSneaking: t.isSneaking,
        isOnIce: t.isOnIce,
        isNoisy: t.isNoisy,
        leanDeg: Math.round(t.leanDeg),
        bankDeg: Math.round(t.bankDeg),
        skidActive: t.skidActive,
        wallSlideActive: t.wallSlideActive,
        wallHugActive: t.wallHugActive,
        poseState: t.poseState,
        strideDeg: Math.round(t.strideDeg),
        bufferedFires: t.bufferedFires,
        ambushBufMs: Math.round(t.ambushBufMs),
        romanceBufMs: Math.round(t.romanceBufMs),
        nearestNpcDist: Number(t.nearestNpcDist.toFixed(2)),
        visionChecks: t.visionChecks,
        activeAlerts: t.activeAlerts,
        lastAiTransition: t.lastAiTransition || '—',
        lastBufferedAction: t.lastBufferedAction || '—',
        seenRays,
        blockedRays,
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [telemetryRef]);

  const isEn = lang === 'en';
  const budgetPct = Math.min(100, Math.round((snap.frameMs / 16.67) * 100));
  const barCls =
    budgetPct > 85
      ? 'bg-rose-500'
      : budgetPct > 55
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  return (
    <div className="absolute top-12 right-2 z-25 w-[210px] sm:w-[235px] bg-slate-950/90 border border-cyan-400/75 rounded-xl p-2 text-[10px] font-mono text-slate-100 shadow-2xl pointer-events-auto select-none">
      <div className="flex items-center justify-between gap-1 border-b border-slate-700 pb-1">
        <span className="font-black text-cyan-300 truncate">
          {isGymMode
            ? isEn
              ? '🧪 GYM TELEMETRY'
              : '🧪 検証ジム計測'
            : isEn
              ? '📊 PERF & LOS HUD'
              : '📊 計測＆視界HUD'}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 font-black">
            {collapsed ? '▼' : '▲'}
          </button>
          {!isGymMode && (
            <button
              type="button"
              onClick={onClose}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-rose-800 text-slate-300 font-black">
              ✕
            </button>
          )}
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-1.5 pt-1">
          {/* FPS & Frame Budget */}
          <div className="space-y-0.5">
            <div className="flex justify-between font-black">
              <span className={snap.fps >= 55 ? 'text-emerald-300' : 'text-amber-300'}>
                {snap.fps} FPS
              </span>
              <span>
                {snap.frameMs.toFixed(2)}ms ({budgetPct}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded overflow-hidden">
              <div className={`h-full ${barCls}`} style={{width: `${budgetPct}%`}} />
            </div>
            <div className="grid grid-cols-5 gap-0.5 text-[9px] text-slate-300 text-center">
              <span>IN:{snap.inputMs.toFixed(1)}</span>
              <span>PH:{snap.physicsMs.toFixed(1)}</span>
              <span>AC:{snap.actionsMs.toFixed(1)}</span>
              <span>AI:{snap.aiMs.toFixed(1)}</span>
              <span>FX:{snap.fxCameraMs.toFixed(1)}</span>
            </div>
          </div>

          {/* Movement & Stealth Physics */}
          <div className="border-t border-slate-800 pt-1 space-y-0.5 text-[9px]">
            <div className="flex justify-between">
              <span className="text-sky-300">
                SPD {snap.playerSpeed.toFixed(2)}m/s
              </span>
              <span className="text-amber-200">
                INP {snap.inputMag.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              <span
                className={`px-1 rounded ${
                  snap.isSneaking
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-400'
                }`}>
                {snap.isSneaking ? 'SNEAK' : 'STAND'}
              </span>
              <span
                className={`px-1 rounded ${
                  snap.isNoisy
                    ? 'bg-orange-500 text-stone-950 font-black'
                    : 'bg-emerald-950 text-emerald-300'
                }`}>
                {snap.isNoisy ? 'NOISE 4.5m' : 'SILENT'}
              </span>
              {snap.isOnIce && (
                <span className="px-1 rounded bg-cyan-500 text-stone-950 font-black">
                  ICE
                </span>
              )}
              {snap.skidActive && (
                <span className="px-1 rounded bg-amber-400 text-stone-950 font-black">
                  SKID!
                </span>
              )}
              {snap.wallSlideActive && (
                <span className="px-1 rounded bg-emerald-400 text-stone-950 font-black">
                  SLIDE
                </span>
              )}
              {snap.wallHugActive && (
                <span className="px-1 rounded bg-fuchsia-400 text-stone-950 font-black">
                  WALL_HUG
                </span>
              )}
            </div>
            <div className="flex justify-between text-slate-300">
              <span className="text-pink-200 font-black uppercase">
                {snap.poseState}
              </span>
              <span>STR {snap.strideDeg}°</span>
              <span className="text-emerald-300">BUF✓:{snap.bufferedFires}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>LEAN {snap.leanDeg}°</span>
              <span>BANK {snap.bankDeg}°</span>
            </div>
          </div>

          {/* Input Buffer & Vision Ray Diagnostics */}
          <div className="border-t border-slate-800 pt-1 space-y-0.5 text-[9px]">
            <div className="flex justify-between">
              <span className="text-pink-300">
                BUF A:{snap.ambushBufMs}ms R:{snap.romanceBufMs}ms
              </span>
              <span className="text-slate-300">LAST:{snap.lastBufferedAction}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-rose-300">
                LOS SEEN:{snap.seenRays} BLK:{snap.blockedRays}
              </span>
              <span className="text-amber-300">
                NPC:{snap.nearestNpcDist < 90 ? `${snap.nearestNpcDist}m` : '—'}
              </span>
            </div>
            <div className="truncate text-cyan-200">
              AI: {snap.lastAiTransition}
            </div>
          </div>

          {/* 1-Tap Camera View & Model Zoom Inspector */}
          <div className="border-t border-slate-800 pt-1 space-y-1 text-[9px] font-black">
            <div className="grid grid-cols-3 gap-0.5">
              {(
                [
                  ['first_person', isEn ? '👁️FPS' : '👁️一人称'],
                  ['shoulder', isEn ? '🎯TPS' : '🎯肩越し'],
                  ['inspect', isEn ? '🔍360°' : '🔍拡大360'],
                ] as const
              ).map(([cp, lbl]) => (
                <button
                  key={cp}
                  type="button"
                  onClick={() => onSelectCamera(cp)}
                  className={`py-1 px-0.5 rounded border truncate ${
                    cameraPreset === cp
                      ? 'bg-pink-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-pink-200 border-slate-600'
                  }`}>
                  {lbl}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-0.5">
              <button
                type="button"
                onClick={() => onZoomStep(-0.18)}
                className="py-1 rounded bg-slate-800 hover:bg-slate-700 border border-sky-400/70 text-sky-200">
                🔍+
              </button>
              <button
                type="button"
                onClick={() => onZoomStep(0.18)}
                className="py-1 rounded bg-slate-800 hover:bg-slate-700 border border-sky-400/70 text-sky-200">
                🔍-
              </button>
              <button
                type="button"
                onClick={() => onOrbitStep(-0.45)}
                className="py-1 rounded bg-slate-800 hover:bg-slate-700 border border-amber-400/70 text-amber-200">
                ⟲
              </button>
              <button
                type="button"
                onClick={() => onOrbitStep(0.45)}
                className="py-1 rounded bg-slate-800 hover:bg-slate-700 border border-amber-400/70 text-amber-200">
                ⟳
              </button>
              <button
                type="button"
                onClick={onResetCamera}
                className="py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-500 text-slate-200">
                ↺
              </button>
            </div>
          </div>

          {/* Quick Controls */}
          <div className="border-t border-slate-800 pt-1 grid grid-cols-2 gap-1 text-[9px] font-black">
            <button
              type="button"
              onClick={onToggleRays}
              className={`py-1 px-1 rounded border ${
                showVisionRays
                  ? 'bg-cyan-400 text-stone-950 border-white'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}>
              👁️ {isEn ? 'Rays' : '視界レイ'} {showVisionRays ? 'ON' : 'OFF'}
            </button>
            {isGymMode && onResetGym ? (
              <button
                type="button"
                onClick={onResetGym}
                className="py-1 px-1 rounded border bg-amber-400 text-stone-950 border-white">
                🔄 {isEn ? 'Reset Gym' : 'ジム初期化'}
              </button>
            ) : (
              <span className="py-1 px-1 rounded bg-slate-900 border border-slate-700 text-center text-slate-300">
                CHK:{snap.visionChecks}
              </span>
            )}
            {isGymMode && onGrantBatonGym && (
              <button
                type="button"
                onClick={onGrantBatonGym}
                className="py-1 px-1 rounded border bg-amber-300 text-stone-950 border-white truncate">
                🏏 {isEn ? 'Baton' : '奪取警棒'}
              </button>
            )}
            {isGymMode && onTriggerFiestaGym && (
              <button
                type="button"
                onClick={onTriggerFiestaGym}
                className="py-1 px-1 rounded border bg-pink-400 text-stone-950 border-white truncate">
                🥂 {isEn ? 'Gala' : '大宴会'}
              </button>
            )}
            {isGymMode && onTriggerWindGym && (
              <button
                type="button"
                onClick={onTriggerWindGym}
                className="py-1 px-1 rounded border bg-sky-300 text-stone-950 border-white truncate">
                🌬️ {isEn ? 'Wind Test' : '突風・布'}
              </button>
            )}
            {isGymMode && onTriggerKoGym && (
              <button
                type="button"
                onClick={onTriggerKoGym}
                className="py-1 px-1 rounded border bg-amber-300 text-stone-950 border-white truncate">
                💫 {isEn ? 'KO Poses' : 'KOダウン'}
              </button>
            )}
            {isGymMode && onTriggerHurtGym && (
              <button
                type="button"
                onClick={onTriggerHurtGym}
                className="col-span-2 py-1 px-1 rounded border bg-red-500 text-white border-amber-200">
                💥 {isEn ? 'Test Player Hit-React Anim' : '主人公・被弾アニメーションテスト'}
              </button>
            )}
            {isGymMode && onTriggerDefeatPreviewGym && (
              <button
                type="button"
                onClick={onTriggerDefeatPreviewGym}
                className="col-span-2 py-1 px-1 rounded border bg-rose-400 text-stone-950 border-white">
                🎭 {isEn ? 'Preview 3 Defeats (🚓/😇/😱)' : '敗北カット3種プレビュー (🚓/😇/😱)'}
              </button>
            )}
            {isGymMode && onCycleGymCrowd && (
              <button
                type="button"
                onClick={onCycleGymCrowd}
                className="col-span-2 py-1 px-1 rounded border bg-fuchsia-400 text-stone-950 border-white">
                👥 {isEn ? `Cast Crowd: ${gymCrowdSize} NPCs` : `検証キャラ人数: ${gymCrowdSize}人 (切替)`}
              </button>
            )}
            {isGymMode && onRefillGym && (
              <button
                type="button"
                onClick={onRefillGym}
                className="col-span-2 py-1 px-1 rounded border bg-emerald-400 text-stone-950 border-white">
                🎒 {isEn ? 'Refill All Gadgets (+5)' : '検証用ガジェット全補充 (+5)'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
