/**
 * Idea #2 — Isolated High-Frequency HUD Subscriber Components (`v7.30`)
 * Subscribes directly to `useHudStats()` so ~5–8Hz live telemetry updates ONLY re-render
 * these slim HUD leaves instead of re-evaluating the entire `App.tsx` component tree!
 */
import React, {useEffect, useRef} from 'react';
import {TOTAL_LEVELS} from '../constants';
import {dynamicNoirBgm, type BgmStyleId} from '../engine/dynamicBgm';
import {computeGadgetSummary, useHudStats} from '../engine/hudStore';
import {getText} from '../i18n';
import {
  TouchControlsOverlay,
  type TouchState,
} from '../TouchControls';
import type {
  CameraPreset,
  GadgetMode,
  Lang,
  LetterType,
  PlayMode,
  RadarBlip,
  TouchButtonSize,
  TouchLayoutPreset,
} from '../types';
import {gameAudio} from '../utils/helper';
import {BossAlertOverlay} from './BossAlertOverlay';
import {ViralBuzzPanel} from './ViralBuzzOverlay';
import {
  DesktopTacticalDock,
  FirstNightMicroGuide,
  TabloidBreakingStamp,
  TabloidTopHudBar,
} from './TabloidHud';

function formatPromptForGamepad(raw: string): string {
  return raw
    .replace(/Space\/J/gi, '[A]')
    .replace(/\(Space\)/gi, '([A])')
    .replace(/\[Space\]/gi, '[A]')
    .replace(/E\/K/gi, '[B]')
    .replace(/\[E\]/gi, '[B]')
    .replace(/\[G\]/gi, '[Y]')
    .replace(/\[P\]/gi, '[RT]')
    .replace(/\[M\]/gi, '[Select]');
}

export const FloorRadar = React.memo(function FloorRadar({
  blips,
  mailboxUnlocked,
  onClick,
  showMapHint = false,
  className = '',
}: {
  blips: RadarBlip[];
  mailboxUnlocked: boolean;
  onClick?: () => void;
  showMapHint?: boolean;
  className?: string;
}) {
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onPointerDown={onClick ? (e) => e.stopPropagation() : undefined}
      onClick={onClick}
      className={`relative rounded-xl bg-slate-950/42 backdrop-blur-sm border border-amber-400/45 shadow-lg overflow-hidden select-none transition-opacity ${
        onClick
          ? 'pointer-events-auto cursor-pointer opacity-80 hover:opacity-100 active:scale-95'
          : 'pointer-events-none'
      } ${className}`}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-slate-400/25" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-slate-400/25" />
      {showMapHint && (
        <span className="absolute bottom-0.5 right-1 text-[8px] font-mono font-black text-cyan-200/90 bg-slate-950/70 px-1 rounded pointer-events-none z-20">
          🗺️
        </span>
      )}
      {blips.map((b, idx) => {
        const leftPct = 50 + b.x * 44;
        const topPct = 50 + b.z * 44;
        if (b.kind === 'player') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border border-sky-400 shadow z-20"
            />
          );
        }
        if (b.kind === 'director') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10">
              👑
            </span>
          );
        }
        if (b.kind === 'drama') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10 animate-pulse">
              ♥
            </span>
          );
        }
        if (b.kind === 'breaker') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-yellow-300">
              ⚡
            </span>
          );
        }
        if (b.kind === 'mic') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-cyan-300">
              🎙️
            </span>
          );
        }
        if (b.kind === 'safe') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-amber-300">
              🔐
            </span>
          );
        }
        if (b.kind === 'rival') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-emerald-300">
              📷
            </span>
          );
        }
        if (b.kind === 'ally') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-400 border border-white"
            />
          );
        }
        if (b.kind === 'duct') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-teal-300">
              🌀
            </span>
          );
        }
        if (b.kind === 'drone') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10 animate-bounce">
              🎁
            </span>
          );
        }
        if (b.kind === 'switch') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-yellow-300">
              ⭐
            </span>
          );
        }
        if (b.kind === 'bell') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-amber-300">
              🔔
            </span>
          );
        }
        if (b.kind === 'extinguisher') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-red-400">
              🧯
            </span>
          );
        }
        if (b.kind === 'golden_film') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-yellow-200 animate-pulse">
              🎞️
            </span>
          );
        }
        if (b.kind === 'postbox') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-sm border ${
                mailboxUnlocked
                  ? 'bg-emerald-400 border-white animate-pulse'
                  : 'bg-rose-500/70 border-rose-200'
              }`}
            />
          );
        }
        if (b.kind === 'dog') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-orange-400 border border-amber-100"
            />
          );
        }
        return (
          <span
            key={idx}
            style={{left: `${leftPct}%`, top: `${topPct}%`}}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/90"
          />
        );
      })}
    </div>
  );
});

/**
 * Isolated Top HUD + 100% Self-Contained Multi-Style BGM Driver + Postbox Audio Telegraph.
 * Keeps `App.tsx` completely free of high-frequency `stats` subscriptions!
 */
export const LiveTopHudAndAudioBridge = React.memo(
  function LiveTopHudAndAudioBridge(props: {
    status: string;
    hideHud: boolean;
    lang: Lang;
    playMode: PlayMode;
    level: number;
    infiniteFloor: number;
    timer: number;
    lives: number;
    showFps: boolean;
    fpsValue: number;
    largeHudText: boolean;
    slimHudFade: boolean;
    simpleHud: boolean;
    showTouchControls: boolean;
    rtaMode: boolean;
    activeGadget: GadgetMode;
    activeLetter: LetterType;
    viewfinderActive: boolean;
    isMapOpen: boolean;
    capturedPhotoCount: number;
    filmRemaining: number;
    filmMax: number;
    filmUnlimited: boolean;
    // BGM state (100% offline procedural WebAudio!)
    isMusicPlaying: boolean;
    musicMuted: boolean;
    bgmMode: number;
    bgmVolume: number;
    autoDuckOn: boolean;
    duckingActive: boolean;
    isSoundTestOpen: boolean;
    testBgmRate: number;
    onQuickRetry: () => void;
    onOpenGadgetPalette: () => void;
    onCycleLetter: () => void;
    onToggleViewfinder: () => void;
    onOpenPhotoGallery: () => void;
    onToggleMap: () => void;
    onOpenMenu: () => void;
  }) {
    const stats = useHudStats();
    const prevMailboxUnlockedRef = useRef(false);

    // 100% Offline Multi-Style WebAudio BGM Mixer (Zero external GCS dependencies!)
    useEffect(() => {
      const style: BgmStyleId =
        props.bgmMode === 1
          ? 'cool_stealth'
          : props.bgmMode === 2 || (props.bgmMode === -1 && stats.feverActive)
            ? 'funk_heist'
            : 'noir_5stem';
      const activePlay = props.isMusicPlaying && !props.musicMuted;
      const isRomanceNow =
        stats.lastHeadlineTone === 'romance' ||
        stats.coupleCount > 0 ||
        stats.liveSnapReady;
      const isTensionNow =
        stats.nearNpc ||
        stats.wantedLevel > 0 ||
        stats.alertCount > 0 ||
        stats.blackoutTimer > 0;
      const isAlertNow = stats.alertCount > 0;
      const isClimaxNow =
        stats.mailboxUnlocked ||
        stats.feverActive ||
        stats.viralFeverTimer > 0 ||
        stats.chaosCarnivalTimer > 0;

      // v8.5 Idea #9: Dynamic WebAudio Lowpass Muffle when hiding in locker/box or aiming Bullet-Time [P] camera!
      const isMuffledNow =
        stats.isHiding || stats.inCardboardBox || props.viewfinderActive;

      dynamicNoirBgm.update({
        playing: activePlay,
        muted: props.musicMuted,
        ducked: props.autoDuckOn && props.duckingActive,
        muffled: isMuffledNow,
        volume: props.bgmVolume / 100,
        style,
        tempoScale: props.isSoundTestOpen
          ? props.testBgmRate
          : props.viewfinderActive || stats.slowMoTimer > 0
            ? 0.82
            : props.status === 'PLAYING' && props.timer > 0 && props.timer <= 15
              ? 1.12
              : 1.0,
        tension: isTensionNow ? 0.92 : 0.12,
        alert: isAlertNow ? 1.0 : 0.0,
        romance: isRomanceNow && !isAlertNow ? 0.95 : isRomanceNow ? 0.45 : 0.0,
        climax: isClimaxNow ? 1.0 : 0.0,
      });
    }, [
      props.autoDuckOn,
      props.bgmMode,
      props.bgmVolume,
      props.duckingActive,
      props.isMusicPlaying,
      props.isSoundTestOpen,
      props.musicMuted,
      props.status,
      props.testBgmRate,
      props.timer,
      props.viewfinderActive,
      stats.alertCount,
      stats.blackoutTimer,
      stats.chaosCarnivalTimer,
      stats.coupleCount,
      stats.feverActive,
      stats.inCardboardBox,
      stats.isHiding,
      stats.lastHeadlineTone,
      stats.liveSnapReady,
      stats.mailboxUnlocked,
      stats.nearNpc,
      stats.slowMoTimer,
      stats.viralFeverTimer,
      stats.wantedLevel,
    ]);

    useEffect(() => {
      if (
        props.status === 'PLAYING' &&
        stats.mailboxUnlocked &&
        !prevMailboxUnlockedRef.current
      ) {
        gameAudio.playPostboxUnlockFanfare();
      }
      prevMailboxUnlockedRef.current =
        props.status === 'PLAYING' && stats.mailboxUnlocked;
    }, [props.status, stats.mailboxUnlocked]);

    if (props.status !== 'PLAYING' || props.hideHud) return null;
    const {pillLabel} = computeGadgetSummary(stats, props.activeGadget);

    return (
      <TabloidTopHudBar
        lang={props.lang}
        playMode={props.playMode}
        level={props.level}
        totalLevels={TOTAL_LEVELS}
        infiniteFloor={props.infiniteFloor}
        timer={props.timer}
        lives={props.lives}
        stats={stats}
        showFps={props.showFps}
        fpsValue={props.fpsValue}
        largeHudText={props.largeHudText}
        slimHudFade={props.slimHudFade}
        simpleHud={props.simpleHud}
        showTouchControls={props.showTouchControls}
        rtaMode={props.rtaMode}
        gadgetPillLabel={pillLabel}
        activeLetter={props.activeLetter}
        viewfinderActive={props.viewfinderActive}
        isMapOpen={props.isMapOpen}
        capturedPhotoCount={props.capturedPhotoCount}
        filmRemaining={props.filmRemaining}
        filmMax={props.filmMax}
        filmUnlimited={props.filmUnlimited}
        onQuickRetry={props.onQuickRetry}
        onOpenGadgetPalette={props.onOpenGadgetPalette}
        onCycleLetter={props.onCycleLetter}
        onToggleViewfinder={props.onToggleViewfinder}
        onOpenPhotoGallery={props.onOpenPhotoGallery}
        onToggleMap={props.onToggleMap}
        onOpenMenu={props.onOpenMenu}
      />
    );
  },
);

/**
 * Isolated Playing-State In-Canvas HUD Overlays (Salute Checkpoint, CCTV Hijack & Fake Alarm,
 * Duel, Tabloid Stamp, Prompts, Desktop Dock, Floor Radar, Edge Arrow, Vignettes & ABXY Touch Controls).
 */
export const LivePlayingOverlays = React.memo(function LivePlayingOverlays(props: {
  status: string;
  isPaused: boolean;
  isGameMenuOpen: boolean;
  isHowToPlayOpen: boolean;
  isAlbumOpen: boolean;
  hideHud: boolean;
  simpleHud: boolean;
  showFirstGuide: boolean;
  showRadar: boolean;
  edgeArrowOn: boolean;
  damageFlash: boolean;
  showTouchControls: boolean;
  viewfinderActive: boolean;
  cctvCamIndex: number;
  stageCameraCount: number;
  level: number;
  playMode: PlayMode;
  lang: Lang;
  radioLine: string;
  trophyToast: string;
  activeGadget: GadgetMode;
  activeLetter: LetterType;
  handItemMode?: 'camera' | 'letter';
  cameraPreset: CameraPreset;
  shoulderSide: 1 | -1;
  capturedPhotoCount: number;
  filmRemaining: number;
  filmMax?: number;
  filmUnlimited: boolean;
  touchRef: React.MutableRefObject<TouchState>;
  touchBtnSize: TouchButtonSize;
  touchLayoutPreset?: TouchLayoutPreset;
  leftHanded: boolean;
  fixedStickMode: boolean;
  touchOpacity: 'low' | 'med' | 'high';
  onSaluteTap: () => void;
  onDuelTap: () => void;
  onOpenCctv: () => void;
  onStepCctv: (delta: number) => void;
  onCloseCctv: () => void;
  onTriggerFakeAlarm: () => void;
  onSelectHotbar: (slot: 1 | 2 | 3 | 4) => void;
  onFlash: () => void;
  onRoll: () => void;
  onWhistle: () => void;
  onPose: () => void;
  onCycleCamera: () => void;
  onSwapShoulder: () => void;
  onOpenGadgetPalette: () => void;
  onCycleLetter: () => void;
  onOpenPhotoGallery: () => void;
  onToggleMap: () => void;
  onOpenCameraViewfinder: () => void;
  onOpenCameraBurst?: () => void;
}) {
  const stats = useHudStats();
  const prevGoldenRef = useRef(false);
  useEffect(() => {
    if (
      props.status === 'PLAYING' &&
      !props.isPaused &&
      stats.goldenFrameActive &&
      !prevGoldenRef.current
    ) {
      gameAudio.playGoldenFrameChime();
    }
    prevGoldenRef.current = props.status === 'PLAYING' && stats.goldenFrameActive;
  }, [props.isPaused, props.status, stats.goldenFrameActive]);

  if (props.status !== 'PLAYING') return null;

  const t = getText(props.lang);
  const {pillLabel} = computeGadgetSummary(stats, props.activeGadget);

  return (
    <>
      {/* Commercial Polish #1 — Upper HUD Priority Queue ("情報の引き算"):
          Strictly displays ONLY ONE primary urgent banner at a time, folding any concurrent
          secondary statuses into ultra-compact icon chips so forward sightlines stay razor-clean! */}
      {!props.isPaused &&
        !props.viewfinderActive &&
        !props.isGameMenuOpen &&
        !props.hideHud &&
        (() => {
          type BannerKind =
            | 'boss_phase'
            | 'salute'
            | 'duel'
            | 'close_call'
            | 'bluff'
            | 'rival_race'
            | 'urgent_order'
            | 'shift'
            | 'drag'
            | 'wet'
            | null;
          const primary: BannerKind = stats.bossPhaseBanner
            ? 'boss_phase'
            : stats.saluteCheckActive
              ? 'salute'
              : stats.duelActive
                ? 'duel'
                : stats.closeCallActive
                  ? 'close_call'
                  : stats.canBluffNpcName
                    ? 'bluff'
                    : stats.rivalRaceText
                      ? 'rival_race'
                      : stats.urgentOrderText
                        ? 'urgent_order'
                        : stats.shiftChangeActive
                          ? 'shift'
                          : stats.draggingNpcName
                            ? 'drag'
                            : stats.wetShoesActive
                              ? 'wet'
                              : null;
          if (!primary && !stats.bossPhaseActive) return null;

          const miniChips: Array<{key: string; text: string; cls: string}> = [];
          if (primary !== 'boss_phase' && stats.bossPhaseActive) {
            miniChips.push({
              key: 'boss_p2',
              text: props.lang === 'en' ? '👑BOSS P2 (+350)' : '👑ボス第2形態 (+350)',
              cls: 'bg-rose-950/95 border-amber-400 text-amber-200 animate-pulse',
            });
          }
          if (primary !== 'rival_race' && stats.rivalRaceText) {
            miniChips.push({
              key: 'rival',
              text: `📷${Math.round(stats.rivalRaceProgress * 100)}%`,
              cls: 'bg-emerald-950/95 border-emerald-400 text-emerald-200',
            });
          }
          if (primary !== 'urgent_order' && stats.urgentOrderText) {
            miniChips.push({
              key: 'order',
              text: `📻${stats.urgentOrderTimer}s`,
              cls: 'bg-rose-950/95 border-amber-300 text-amber-200',
            });
          }
          if (primary !== 'shift' && stats.shiftChangeActive) {
            miniChips.push({
              key: 'shift',
              text: props.lang === 'en' ? '🔔SHIFT' : '🔔交代中',
              cls: 'bg-sky-950/95 border-sky-400 text-sky-200',
            });
          }
          if (primary !== 'drag' && stats.draggingNpcName) {
            miniChips.push({
              key: 'drag',
              text: props.lang === 'en' ? '🤚DRAG' : '🤚運搬中',
              cls: 'bg-emerald-950/95 border-emerald-400 text-emerald-200',
            });
          }
          if (primary !== 'wet' && stats.wetShoesActive) {
            miniChips.push({
              key: 'wet',
              text: props.lang === 'en' ? '💧WET' : '💧濡靴',
              cls: 'bg-cyan-950/95 border-cyan-300 text-cyan-200',
            });
          }

          return (
            <div className="absolute top-12 inset-x-4 flex flex-col items-center gap-1 z-35 pointer-events-none">
              {primary === 'boss_phase' && (
                <BossAlertOverlay
                  bossName={stats.bossPhaseName}
                  bossRoleTitle={
                    props.lang === 'en'
                      ? 'Guards rallied & Boss speed UP! Takedown or Charm = +350pt CLIMAX BONUS!'
                      : '増援招集＆ボス超強化！撃破・恋文陥落で +350pt クライマックス特大ボーナス!!'
                  }
                  variant="overdrive"
                  lang={props.lang}
                />
              )}

              {primary === 'salute' && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={props.onSaluteTap}
                  className="pointer-events-auto px-5 py-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 text-stone-950 border-4 border-white shadow-2xl animate-pulse flex flex-col items-center gap-0.5">
                  <span className="text-sm sm:text-base font-black">
                    🫡{' '}
                    {props.lang === 'en'
                      ? `SALUTE CHECKPOINT! (${stats.saluteCheckTimer.toFixed(1)}s)`
                      : `検問チェック!! 敬礼を返せ! (${stats.saluteCheckTimer.toFixed(1)}秒)`}
                  </span>
                  <span className="text-[11px] font-extrabold">
                    {props.lang === 'en'
                      ? `Press ${stats.usingGamepad ? '[Y]' : '[G]'} or TAP HERE to fool ${stats.saluteCheckNpcName}! (+160pt)`
                      : `${stats.usingGamepad ? '[Y]ボタン' : '[G]キー'} または ここをタップで ${stats.saluteCheckNpcName} を欺く！ (+160pt)`}
                  </span>
                </button>
              )}

              {primary === 'duel' && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={props.onDuelTap}
                  className="pointer-events-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 text-stone-950 border-4 border-white shadow-2xl animate-pulse flex flex-col items-center gap-0.5">
                  <span className="text-sm sm:text-base font-black">
                    {t.duelTitle} ({stats.duelTimer}s)
                  </span>
                  <span className="text-xs font-extrabold">{t.duelCta}</span>
                </button>
              )}

              {primary === 'close_call' && (
                <div className="px-5 py-1.5 rounded-full bg-gradient-to-r from-sky-500 via-cyan-300 to-amber-300 text-stone-950 border-2 border-white shadow-[0_0_24px_rgba(56,189,248,0.85)] animate-bounce text-xs sm:text-sm font-black tracking-wide">
                  ⚡{' '}
                  {props.lang === 'en'
                    ? 'CLOSE CALL ESCAPE!! +150pt!'
                    : '紙一重スレスレ回避!! +150pt!'}
                </div>
              )}

              {primary === 'bluff' && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={props.onPose}
                  className="pointer-events-auto min-h-[38px] px-4 py-1.5 rounded-full bg-sky-600/95 hover:bg-sky-500 text-white border-2 border-amber-300 shadow-xl flex items-center gap-1.5 text-xs font-black">
                  <span>🗣️</span>
                  <span>
                    {props.lang === 'en'
                      ? `${stats.usingGamepad ? '[Y]' : '[G]'} Fake Order → Send ${stats.canBluffNpcName} Away (+110pt)`
                      : `${stats.usingGamepad ? '[Y]' : '[G]'} ウソ指示で ${stats.canBluffNpcName} を持ち場離脱させる (+110pt)`}
                  </span>
                </button>
              )}

              {primary === 'rival_race' && (
                <div className="max-w-md px-3 py-1 rounded-full bg-emerald-950/95 border-2 border-emerald-400 text-emerald-100 text-[11px] font-black shadow-xl flex items-center gap-2">
                  <span className="truncate">{stats.rivalRaceText}</span>
                  <span className="w-14 h-2 rounded-full bg-slate-900 border border-emerald-400/70 overflow-hidden shrink-0">
                    <span
                      className="block h-full bg-gradient-to-r from-emerald-400 to-rose-500 transition-all duration-150"
                      style={{width: `${Math.round(stats.rivalRaceProgress * 100)}%`}}
                    />
                  </span>
                </div>
              )}

              {primary === 'urgent_order' && (
                <div className="max-w-md px-3 py-1 rounded-full bg-gradient-to-r from-amber-950/95 via-rose-950/95 to-amber-950/95 border-2 border-amber-300 text-amber-100 text-[11px] font-black shadow-xl flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] shrink-0 animate-pulse">
                    📻 {stats.urgentOrderTimer}s
                  </span>
                  <span className="truncate">{stats.urgentOrderText}</span>
                </div>
              )}

              {primary === 'shift' && (
                <span className="px-3 py-1 rounded-full bg-sky-950/92 border border-sky-400 text-sky-100 text-[11px] font-black shadow-lg animate-pulse">
                  🔔{' '}
                  {props.lang === 'en'
                    ? 'SHIFT CHANGE! Routes reversed & guards chatting!'
                    : '深夜シフト交代中!! 巡回逆転・雑談で背後ガラ空き!!'}
                </span>
              )}

              {primary === 'drag' && (
                <span className="px-3 py-1 rounded-full bg-emerald-950/92 border border-emerald-400 text-emerald-100 text-[11px] font-black shadow-lg">
                  🤚{' '}
                  {props.lang === 'en'
                    ? `Dragging ${stats.draggingNpcName} → Stash in Locker!`
                    : `${stats.draggingNpcName}を引きずり中 → ロッカーへ隠せ!`}
                </span>
              )}

              {primary === 'wet' && (
                <span className="px-3 py-1 rounded-full bg-cyan-950/92 border border-cyan-300 text-cyan-100 text-[11px] font-black shadow-lg">
                  💧{' '}
                  {props.lang === 'en'
                    ? 'Wet Shoes! Leaving trackable footprints'
                    : '濡れた靴！足跡が床に残る（忍び足で回避）'}
                </span>
              )}

              {/* Compact Secondary Status Chips (Zero clutter, zero lost telemetry!) */}
              {miniChips.length > 0 && (
                <div className="flex items-center gap-1">
                  {miniChips.map((chip) => (
                    <span
                      key={chip.key}
                      className={`px-2 py-0.5 rounded-full border text-[9px] font-black shadow ${chip.cls}`}>
                      {chip.text}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

      {/* Idea #6: Control Room Post-Override Remote Tactics Strip */}
      {stats.controlRoomOverridden &&
        !props.isPaused &&
        !props.viewfinderActive &&
        !props.hideHud &&
        props.cctvCamIndex < 0 && (
          <div className="absolute top-12 right-2.5 z-25 flex items-center gap-1.5 pointer-events-auto">
            {props.stageCameraCount > 0 && (
              <button
                type="button"
                onClick={props.onOpenCctv}
                className="min-h-[36px] px-2.5 py-1 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border-2 border-emerald-400 text-emerald-100 text-[10px] sm:text-xs font-black shadow-lg flex items-center gap-1">
                <span>📹</span>
                <span>{props.lang === 'en' ? 'CCTV [T]' : '監視カメラ[T]'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={stats.fakeAlarmCooldown > 0}
              onClick={props.onTriggerFakeAlarm}
              className={`min-h-[36px] px-2.5 py-1 rounded-xl border-2 text-[10px] sm:text-xs font-black shadow-lg flex items-center gap-1 ${
                stats.fakeAlarmCooldown > 0
                  ? 'bg-slate-900/85 border-slate-600 text-slate-400 cursor-not-allowed'
                  : 'bg-rose-950/90 hover:bg-rose-900 border-amber-400 text-amber-200 animate-pulse'
              }`}>
              <span>🚨</span>
              <span>
                {stats.fakeAlarmCooldown > 0
                  ? `${stats.fakeAlarmCooldown}s`
                  : props.lang === 'en'
                    ? 'Fake Alarm [Y]'
                    : '偽警報誘導[Y]'}
              </span>
            </button>
          </div>
        )}

      {/* Idea #6: Live Hijacked Security CCTV Monitor HUD Overlay */}
      {props.cctvCamIndex >= 0 && !props.isPaused && props.stageCameraCount > 0 && (
        <div className="fixed inset-0 z-30 pointer-events-none select-none">
          <div
            className="absolute inset-0 border-4 border-emerald-400/60"
            style={{
              background:
                'repeating-linear-gradient(0deg, rgba(16,185,129,0.06) 0px, rgba(16,185,129,0.06) 2px, transparent 2px, transparent 6px)',
            }}
          />
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-12 inset-x-4 flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-emerald-400 text-emerald-300 font-mono text-xs font-black flex items-center gap-2 shadow-xl">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span>
                📹 HIJACKED CCTV CAM-0
                {(props.cctvCamIndex % props.stageCameraCount) + 1} / 0
                {props.stageCameraCount}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {props.stageCameraCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => props.onStepCctv(-1)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900/90 border border-emerald-400 text-emerald-200 text-xs font-black">
                    ◀ {props.lang === 'en' ? 'Prev' : '前'}
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onStepCctv(1)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900/90 border border-emerald-400 text-emerald-200 text-xs font-black">
                    {props.lang === 'en' ? 'Next' : '次'} ▶
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={stats.fakeAlarmCooldown > 0}
                onClick={props.onTriggerFakeAlarm}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-black ${
                  stats.fakeAlarmCooldown > 0
                    ? 'bg-slate-900/80 border-slate-600 text-slate-400'
                    : 'bg-rose-700 hover:bg-rose-600 border-amber-300 text-white'
                }`}>
                🚨{' '}
                {stats.fakeAlarmCooldown > 0
                  ? `${stats.fakeAlarmCooldown}s`
                  : props.lang === 'en'
                    ? 'Trigger Alarm'
                    : '偽警報で誘導'}
              </button>
              <button
                type="button"
                onClick={props.onCloseCctv}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-black border border-white">
                ✕ {props.lang === 'en' ? 'Exit CCTV [T]' : '監視終了 [T]'}
              </button>
            </div>
          </div>
          <div className="absolute bottom-5 inset-x-4 flex justify-center">
            <span className="px-3 py-1 rounded-full bg-slate-950/85 border border-emerald-400/70 text-emerald-200 text-[11px] font-bold">
              {props.lang === 'en'
                ? 'Drag screen to pan surveillance feed • Trigger Fake Alarm to clear guards from your route!'
                : 'ドラッグで監視カメラを操作 • 偽警報で看守全員を反対側へ誘い出せる！'}
            </span>
          </div>
        </div>
      )}

      {/* Stage 4 Helicopter Liftoff & Confetti Parade Celebration Banner */}
      {stats.celebrationActive && (
        <div className="absolute inset-x-4 top-12 flex justify-center pointer-events-none z-30">
          <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-400 to-emerald-500 text-stone-950 border-2 border-white text-sm sm:text-lg font-black shadow-2xl animate-bounce text-center">
            {t.paradeBanner}
          </div>
        </div>
      )}

      {/* Non-Blocking Top-Left Tabloid Stamp + Onboarding + Contextual Prompt + Desktop Dock */}
      {!props.hideHud &&
        !props.viewfinderActive &&
        !props.isGameMenuOpen &&
        !props.isHowToPlayOpen &&
        !props.isAlbumOpen && (
          <>
            <TabloidBreakingStamp
              lang={props.lang}
              headline={stats.lastHeadline}
              happening={stats.activeHappening}
              radioLine={props.simpleHud ? '' : props.radioLine}
              trophyToast={props.trophyToast}
              showTouchControls={props.showTouchControls}
            />

            {props.showFirstGuide &&
              props.level >= 1 &&
              props.level <= 3 &&
              props.playMode === 'story' &&
              !props.simpleHud && (
                <FirstNightMicroGuide
                  lang={props.lang}
                  level={props.level}
                  stageScoop={stats.stageScoop}
                  capturedPhotoCount={props.capturedPhotoCount}
                  mailboxUnlocked={stats.mailboxUnlocked}
                  usingTouch={props.showTouchControls}
                />
              )}

            {(stats.nearGimmickLabel || stats.nearbyPrompt) && (
              <div
                className={`absolute ${
                  props.showTouchControls ? 'bottom-52 sm:bottom-6' : 'bottom-14'
                } inset-x-4 flex justify-center pointer-events-none z-15`}>
                <span
                  className={`max-w-[90%] truncate px-3 py-1 rounded-full border text-[11px] font-black shadow-lg backdrop-blur-sm ${
                    stats.liveSnapReady
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500 border-yellow-200 text-white animate-pulse'
                      : stats.nearGimmickLabel
                        ? 'bg-[#0d1021]/92 border-cyan-300 text-cyan-100'
                        : 'bg-[#0d1021]/90 border-amber-400/75 text-[#f6eedc]'
                  }`}>
                  {props.showTouchControls
                    ? (stats.nearGimmickLabel || stats.nearbyPrompt)
                        .replace(/\s*\(Space\)/gi, '')
                        .replace(/Space\/J[:：]?\s*/gi, '')
                        .replace(/E\/K[:：]?\s*/gi, '')
                    : stats.usingGamepad
                      ? formatPromptForGamepad(
                          stats.nearGimmickLabel || stats.nearbyPrompt,
                        )
                      : stats.nearGimmickLabel || stats.nearbyPrompt}
                </span>
              </div>
            )}

            {!props.showTouchControls && !props.simpleHud && (
              <DesktopTacticalDock
                lang={props.lang}
                stats={stats}
                activeGadget={props.activeGadget}
                activeLetter={props.activeLetter}
                handItemMode={props.handItemMode}
                filmRemaining={props.filmRemaining}
                filmMax={props.filmMax}
                filmUnlimited={props.filmUnlimited}
                cameraPreset={props.cameraPreset}
                shoulderSide={props.shoulderSide}
                onSelectHotbar={props.onSelectHotbar}
                onToggleViewfinder={props.onOpenCameraViewfinder}
                onOpenGadgetPalette={props.onOpenGadgetPalette}
                onCycleLetter={props.onCycleLetter}
                onFlash={props.onFlash}
                onRoll={props.onRoll}
                onWhistle={props.onWhistle}
                onPose={props.onPose}
                onCycleCamera={props.onCycleCamera}
                onSwapShoulder={props.onSwapShoulder}
              />
            )}

            {/* v9.2 Idea #4: Consecutive Love Letter Cupid Chain Pop-Badge */}
            {stats.cupidChainCount >= 2 && !props.isPaused && (
              <div
                className={`absolute ${
                  props.showTouchControls ? 'bottom-60 sm:bottom-14' : 'bottom-24'
                } left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none`}>
                <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-pink-600 via-rose-500 to-amber-400 text-white border-2 border-amber-200 text-[11px] font-black shadow-[0_0_18px_rgba(244,114,182,0.85)] animate-bounce inline-flex items-center gap-1 whitespace-nowrap">
                  <span>💘</span>
                  <span>
                    {props.lang === 'en'
                      ? `CUPID CHAIN ×${stats.cupidChainCount}!!`
                      : `キューピッド連鎖 ×${stats.cupidChainCount}!!`}
                  </span>
                </span>
              </div>
            )}
          </>
        )}

      {/* Live Paparazzi Camera Viewfinder Frame when Best-Shot Drama is in Lens */}
      {stats.liveSnapReady &&
        !props.isGameMenuOpen &&
        !props.isHowToPlayOpen &&
        !props.isAlbumOpen && (
          <div className="absolute inset-6 sm:inset-12 pointer-events-none z-10">
            <div className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-yellow-300" />
            <div className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-yellow-300" />
            <div className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-yellow-300" />
            <div className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-yellow-300" />
            <div className="absolute top-1.5 right-2 px-2 py-0.5 rounded bg-rose-600/90 text-white text-[10px] font-black tracking-wider">
              ● REC {Math.round(stats.liveSnapQuality * 100)}%
            </div>
          </div>
        )}

      {/* v8.6 Idea #3 + v9.6 Idea #2: Tonight's 3-Line Camera Scoop Bingo Mini-Checklist with Remaining-1 Pulse! */}
      {!props.hideHud &&
        !props.simpleHud &&
        !props.viewfinderActive &&
        !props.isPaused &&
        !props.isGameMenuOpen &&
        !props.showTouchControls &&
        props.playMode !== 'dojo' &&
        stats.photoMissions.length > 0 && (() => {
          const doneCnt = stats.photoMissions.filter((m) => m.done).length;
          const almostBingo = doneCnt === 2;
          const allBingo = doneCnt >= 3;
          return (
            <div className="absolute top-3 right-3 z-15 pointer-events-none select-none [@media(max-height:500px)]:hidden">
              <div
                className={`px-2.5 py-1.5 rounded-xl backdrop-blur-sm border shadow-lg space-y-0.5 max-w-[222px] transition-all ${
                  allBingo
                    ? 'bg-emerald-950/88 border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.55)]'
                    : almostBingo
                      ? 'bg-rose-950/88 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.6)]'
                      : 'bg-[#0d1021]/78 border-amber-400/50'
                }`}>
                <div className="flex items-center justify-between gap-2 text-[9px] font-black tracking-wider">
                  <span className={allBingo ? 'text-emerald-300' : 'text-amber-300'}>
                    {allBingo
                      ? props.lang === 'en'
                        ? '🏆 PHOTO BINGO SWEPT!!'
                        : '🏆 激写ビンゴ完全制覇!!'
                      : almostBingo
                        ? props.lang === 'en'
                          ? '🔥 1 LEFT FOR +400pt!!'
                          : '🔥 あと1問で+400pt!!'
                        : props.lang === 'en'
                          ? '📸 TONIGHT’S PHOTO BINGO'
                          : '📸 今夜の激写ミッション'}
                  </span>
                  <span className={allBingo ? 'text-emerald-200' : 'text-amber-200'}>
                    {doneCnt}/3
                  </span>
                </div>
                {stats.photoMissions.map((m) => (
                  <div
                    key={m.id}
                    className={`text-[9px] font-bold truncate flex items-center gap-1 ${
                      m.done
                        ? 'text-emerald-300 line-through opacity-80'
                        : almostBingo
                          ? 'text-amber-200 font-black animate-pulse'
                          : 'text-slate-100'
                    }`}>
                    <span>{m.done ? '✅' : almostBingo ? '👉' : '☐'}</span>
                    <span className="truncate">
                      {props.lang === 'en' ? m.labelEn : m.labelJa}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

      {/* Semi-Transparent Top-Left Mini-Map (Tap/Click to open full [M] Dungeon Blueprint Map!) */}
      {props.showRadar &&
        !props.hideHud &&
        !props.viewfinderActive &&
        !props.isGameMenuOpen &&
        !props.isHowToPlayOpen &&
        !props.isAlbumOpen &&
        stats.radarBlips.length > 0 && (
          <FloorRadar
            blips={stats.radarBlips}
            mailboxUnlocked={stats.mailboxUnlocked}
            onClick={props.onToggleMap}
            showMapHint
            className={
              props.showTouchControls
                ? 'absolute top-12 left-2 w-[66px] h-[66px] z-20 [@media(max-height:430px)]:hidden'
                : 'absolute top-3 left-3 w-28 h-28 z-20'
            }
          />
        )}

      {/* Dopamine Polish #1: Burning Combo Chain & Draining Multiplier Gauge */}
      {!props.hideHud &&
        !props.viewfinderActive &&
        !props.isPaused &&
        stats.comboCount >= 2 && (
          <div className="absolute top-12 right-3 z-25 pointer-events-none select-none flex flex-col items-end gap-0.5">
            <div className="px-2.5 py-1 rounded-xl bg-gradient-to-r from-rose-950/95 via-amber-950/95 to-orange-950/95 border-2 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.55)] flex items-center gap-1.5">
              <span className="text-sm leading-none animate-bounce">🔥</span>
              <span className="text-xs sm:text-sm font-black text-amber-200 tracking-tight">
                {stats.comboCount} {props.lang === 'en' ? 'COMBO' : '連コンボ'}
              </span>
              <span className="px-1.5 py-0.2 rounded bg-amber-400 text-stone-950 text-[10px] font-mono font-black">
                ×{stats.comboMult.toFixed(2)}
              </span>
            </div>
            <div className="w-28 h-1.5 rounded-full bg-slate-950/90 border border-amber-400/60 overflow-hidden shadow">
              <div
                className={`h-full transition-all duration-100 ${
                  stats.comboRemainRatio < 0.35
                    ? 'bg-gradient-to-r from-red-500 to-rose-400 animate-pulse'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400'
                }`}
                style={{width: `${Math.round(stats.comboRemainRatio * 100)}%`}}
              />
            </div>
          </div>
        )}

      {/* Dopamine Polish #2: 360° Radial Stealth Detection Danger Arc (Splinter-Cell / Hitman directional threat!) */}
      {!props.isPaused &&
        !props.viewfinderActive &&
        stats.dangerArcAngle !== null &&
        stats.dangerArcIntensity >= 0.18 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 select-none">
            <div
              className="relative w-36 h-36 sm:w-44 sm:h-44"
              style={{
                transform: `rotate(${(stats.dangerArcAngle * 180) / Math.PI}deg)`,
              }}>
              <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                <path
                  d="M 32 14 A 52 52 0 0 1 88 14"
                  fill="none"
                  stroke={
                    stats.dangerArcIntensity >= 0.72
                      ? '#ef4444'
                      : stats.dangerArcIntensity >= 0.45
                        ? '#f97316'
                        : '#facc15'
                  }
                  strokeWidth={4 + stats.dangerArcIntensity * 5}
                  strokeLinecap="round"
                  opacity={0.35 + stats.dangerArcIntensity * 0.65}
                />
                <polygon
                  points="60,2 54,12 66,12"
                  fill={stats.dangerArcIntensity >= 0.72 ? '#fef08a' : '#ffffff'}
                  opacity={0.55 + stats.dangerArcIntensity * 0.45}
                />
              </svg>
            </div>
          </div>
        )}

      {/* v8.0 Reiwa Live SNS Trending #1 Counter, Likes Ticker & Viral Buzz Fever Gauge */}
      {!props.hideHud &&
        !props.viewfinderActive &&
        !props.isPaused &&
        !props.isGameMenuOpen && (
          <ViralBuzzPanel
            likes={stats.viralLikes}
            trendTag={stats.viralTrendTag}
            buzzMeter={stats.snsBuzz}
            feverTimer={stats.viralFeverTimer}
            shurabaChain={stats.shurabaChainCount}
            lang={props.lang}
            showTouchControls={props.showTouchControls}
          />
        )}

      {/* Off-Screen Target Direction Edge Arrow */}
      {props.edgeArrowOn && !props.isPaused && stats.offscreenArrowAngle !== null && (
        <div
          className="absolute pointer-events-none z-15 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/90 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-lg"
          style={{
            left: `${50 + Math.cos(stats.offscreenArrowAngle) * 38}%`,
            top: `${50 + Math.sin(stats.offscreenArrowAngle) * 34}%`,
          }}>
          <span
            className="inline-block text-xs leading-none"
            style={{
              transform: `rotate(${(stats.offscreenArrowAngle * 180) / Math.PI}deg)`,
            }}>
            ➤
          </span>
          <span>{stats.offscreenArrowLabel}</span>
        </div>
      )}

      {/* Alert / Blackout / Escape Climax / Rose Smoke / Viral 2.0x Golden Speedlines Vignette */}
      {(props.damageFlash ||
        stats.alertCount > 0 ||
        stats.mailboxUnlocked ||
        stats.blackoutTimer > 0 ||
        stats.inSmokeCloud ||
        stats.comboMult >= 2.0) && (
        <div
          className={`absolute inset-0 pointer-events-none z-10 transition-opacity duration-200 ${
            props.damageFlash
              ? 'border-8 border-red-500/80 bg-red-600/25'
              : stats.alertCount > 0
                ? 'border-4 border-red-500/45'
                : stats.mailboxUnlocked
                  ? 'border-4 border-emerald-400/70 shadow-[inset_0_0_52px_rgba(16,185,129,0.28)] animate-pulse'
                  : stats.inSmokeCloud
                    ? 'border-4 border-pink-400/60 bg-pink-500/15'
                    : stats.comboMult >= 2.0
                      ? 'border-4 border-amber-300/75 shadow-[inset_0_0_48px_rgba(250,204,21,0.35)]'
                      : 'border-4 border-fuchsia-400/40'
          }`}
        />
      )}

      {/* v8.2 Escape Climax Pulsing Goal Strip once Postbox unlocks! */}
      {stats.mailboxUnlocked &&
        !props.isPaused &&
        !props.viewfinderActive &&
        !props.hideHud && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-25 pointer-events-none select-none [@media(max-height:430px)]:hidden">
            <div className="px-3.5 py-1 rounded-full bg-gradient-to-r from-emerald-600/95 via-teal-500/95 to-amber-400/95 text-stone-950 border-2 border-white shadow-[0_0_24px_rgba(16,185,129,0.85)] text-[11px] font-black tracking-wide animate-pulse whitespace-nowrap">
              🚨{' '}
              {props.lang === 'en'
                ? 'ESCAPE CLIMAX!! DASH TO THE GREEN POSTBOX 📮!!'
                : '脱出クライマックス!! 緑の光柱ポスト📮へ駆け抜けろ!!'}
            </div>
          </div>
        )}

      {/* Two-Thumb SP/iPad ABXY Touch Controls + Safe Top Utility Bar */}
      {props.showTouchControls &&
        !props.viewfinderActive &&
        props.cctvCamIndex < 0 &&
        !props.isGameMenuOpen &&
        !props.isHowToPlayOpen &&
        !props.isAlbumOpen && (
          <>
            {!props.hideHud && (
              <div className="absolute top-1.5 inset-x-2 z-30 flex items-center justify-between gap-1 pointer-events-none">
                <div className="flex items-center gap-1 pointer-events-auto">
                  <button
                    type="button"
                    onClick={props.onOpenGadgetPalette}
                    className="min-h-[36px] px-2.5 py-1 rounded-full bg-[#0d1021]/88 border border-amber-400/80 text-amber-200 text-[10px] font-black shadow-md">
                    {pillLabel} ▾
                  </button>
                  <button
                    type="button"
                    onClick={props.onCycleLetter}
                    className="min-h-[36px] px-2.5 py-1 rounded-full bg-[#0d1021]/88 border border-pink-400/80 text-pink-200 text-[10px] font-black shadow-md">
                    {props.activeLetter === 'love'
                      ? t.letterLove
                      : props.activeLetter === 'extort'
                        ? t.letterExtort
                        : props.activeLetter === 'bribe_deal'
                          ? t.letterBribe
                          : props.activeLetter === 'gossip'
                            ? t.letterGossip
                            : props.activeLetter === 'fan_mail'
                              ? t.letterFanMail
                              : props.activeLetter === 'breakup'
                                ? t.letterBreakup
                                : t.letterPromo}
                  </button>
                </div>
                <div className="flex items-center gap-1 pointer-events-auto">
                  {props.capturedPhotoCount > 0 && (
                    <button
                      type="button"
                      onClick={props.onOpenPhotoGallery}
                      aria-label={
                        props.lang === 'en'
                          ? 'Captured Photo Gallery'
                          : '撮影アルバム'
                      }
                      className="min-w-[36px] min-h-[36px] px-2 rounded-full border border-indigo-300 bg-indigo-950/90 text-indigo-100 text-[10px] font-black shadow-md">
                      🖼️{props.capturedPhotoCount}
                    </button>
                  )}
                </div>
              </div>
            )}
            <TouchControlsOverlay
              touchRef={props.touchRef}
              snacks={stats.snacks}
              roses={stats.roses}
              bananas={stats.bananas}
              waxes={stats.waxes}
              smokes={stats.smokes}
              firecrackers={stats.firecrackers}
              paperPlanes={stats.paperPlanes}
              holos={stats.holos}
              magnets={stats.magnets}
              megaphones={stats.megaphones}
              springBoots={stats.springBoots}
              cloaks={stats.cloaks}
              peppers={stats.peppers}
              rubberChickens={stats.rubberChickens}
              bubbleMachines={stats.bubbleMachines}
              whoopees={stats.whoopees}
              confettis={stats.confettis}
              discoBalls={stats.discoBalls}
              grapples={stats.grapples}
              mirrorShields={stats.mirrorShields}
              decoys={stats.decoys}
              activeGadget={props.activeGadget}
              nearNpc={stats.nearNpc}
              nearHideSpot={stats.nearHideSpot}
              nearBreaker={stats.nearBreaker}
              nearMic={stats.nearMic}
              nearSafe={stats.nearSafe}
              nearDuct={stats.nearDuct}
              nearCardboardBox={stats.nearCardboardBox}
              inCardboardBox={stats.inCardboardBox}
              nearTunnel={stats.nearTunnel}
              nearEavesdrop={stats.nearEavesdrop}
              nearPiano={stats.nearPiano}
              nearGimmick={stats.nearGimmick}
              nearAnimal={stats.nearAnimal}
              nearChicken={stats.nearChicken}
              nearGraffiti={stats.nearGraffiti}
              liveSnapReady={stats.liveSnapReady || stats.goldenFrameActive}
              isHiding={stats.isHiding}
              flashReady={stats.flashReady}
              flashCooldown={stats.flashCooldown}
              rollCooldown={stats.rollCooldown}
              whistleCooldown={stats.whistleCooldown}
              poseCooldown={stats.poseCooldown}
              filmRemaining={props.filmRemaining}
              filmUnlimited={props.filmUnlimited}
              cameraPreset={props.cameraPreset}
              shoulderSide={props.shoulderSide}
              onOpenCamera={props.onOpenCameraViewfinder}
              onOpenCameraBurst={props.onOpenCameraBurst}
              onTriggerFlash={props.onFlash}
              onTriggerRoll={props.onRoll}
              onTriggerWhistle={props.onWhistle}
              onTriggerPose={props.onPose}
              onCycleCamera={props.onCycleCamera}
              onSwapShoulder={props.onSwapShoulder}
              buttonSize={props.touchBtnSize}
              layoutPreset={props.touchLayoutPreset}
              leftHanded={props.leftHanded}
              fixedStick={props.fixedStickMode}
              touchOpacity={props.touchOpacity}
              lang={props.lang}
            />
          </>
        )}
    </>
  );
});

/** Isolated Pause-Menu Radar Summary card (only subscribes when Pause Tab 3 is mounted!) */
export const LivePauseRadarInfo = React.memo(function LivePauseRadarInfo({
  lang,
  stageDisplayName,
}: {
  lang: Lang;
  stageDisplayName: string;
}) {
  const stats = useHudStats();
  const t = getText(lang);
  const alignLabel =
    stats.alignment >= 15
      ? t.alignJustice(stats.alignment)
      : stats.alignment <= -15
        ? t.alignInfamy(Math.abs(stats.alignment))
        : t.alignNobody;

  return (
    <div className="w-full flex items-center gap-3 bg-slate-900/80 border border-slate-700 rounded-xl p-2">
      <FloorRadar
        blips={stats.radarBlips}
        mailboxUnlocked={stats.mailboxUnlocked}
        className="w-20 h-20 shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-1 text-[11px]">
        <div className="font-black text-amber-300 truncate">
          {stageDisplayName} ({t.radarTitle})
        </div>
        <div className="text-slate-300 font-bold">
          {t.scoopLabel} {stats.stageScoop}/{stats.targetScoop} ・ {alignLabel}
        </div>
        <div className="text-[10px] text-slate-400 leading-snug">
          {t.radarLegend}
        </div>
      </div>
    </div>
  );
});
