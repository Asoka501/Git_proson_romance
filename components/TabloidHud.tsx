/**
 * Milestone 3 / Sprint 3.2 — Ultra-Minimal "Prison Tabloid" In-Game HUD (<= 12% Screen Footprint).
 *
 * Strictly distills persistent gameplay chrome down to 5 crystal-clear elements:
 *   1. Target Scoop Progress Gauge (Night + animated meter -> POST OPEN!)
 *   2. Countdown Timer (tabular mono, crimson warning under 20s)
 *   3. Vitality Hearts
 *   4. Active Loadout Slot (1 compact dual-chip for Gadget + Negotiation)
 *   5. Menu Button
 *
 * Breaking news headlines appear as a crisp Newsprint Cream & Scoop Crimson "EXTRA"
 * stamp tucked cleanly at top-left (never obstructing center forward vision!).
 */
import {Settings} from 'lucide-react';
import React from 'react';
import {getText} from '../i18n';
import type {
  CameraPreset,
  Lang,
  LetterType,
  PlayMode,
  PrisonStats,
  ScoopRarity,
} from '../types';
import {TABLOID_TOKENS} from '../ui/tabloidTheme';
import {formatTime} from '../utils';

export const TabloidTopHudBar = React.memo(function TabloidTopHudBar({
  lang,
  playMode,
  level,
  totalLevels,
  infiniteFloor,
  timer,
  lives,
  stats,
  showFps,
  fpsValue,
  largeHudText,
  slimHudFade,
  simpleHud,
  showTouchControls,
  rtaMode,
  gadgetPillLabel,
  activeLetter,
  viewfinderActive,
  isMapOpen,
  capturedPhotoCount,
  filmRemaining,
  filmMax,
  filmUnlimited,
  onQuickRetry,
  onOpenGadgetPalette,
  onCycleLetter,
  onToggleViewfinder,
  onOpenPhotoGallery,
  onToggleMap,
  onOpenMenu,
}: {
  lang: Lang;
  playMode: PlayMode;
  level: number;
  totalLevels: number;
  infiniteFloor: number;
  timer: number;
  lives: number;
  stats: PrisonStats;
  showFps: boolean;
  fpsValue: number;
  largeHudText: boolean;
  slimHudFade: boolean;
  simpleHud: boolean;
  showTouchControls: boolean;
  rtaMode: boolean;
  gadgetPillLabel: string;
  activeLetter: LetterType;
  viewfinderActive: boolean;
  isMapOpen: boolean;
  capturedPhotoCount: number;
  filmRemaining: number;
  filmMax: number;
  filmUnlimited: boolean;
  onQuickRetry: () => void;
  onOpenGadgetPalette: () => void;
  onCycleLetter: () => void;
  onToggleViewfinder: () => void;
  onOpenPhotoGallery: () => void;
  onToggleMap: () => void;
  onOpenMenu: () => void;
}) {
  const t = getText(lang);
  const isEn = lang === 'en';
  const textCls = largeHudText
    ? 'text-xs sm:text-sm'
    : 'text-[10px] sm:text-xs';

  const progressPct =
    playMode === 'action_gym'
      ? 100
      : Math.min(
          100,
          Math.round(
            (stats.stageScoop / Math.max(1, stats.targetScoop)) * 100,
          ),
        );

  const isLowTime =
    playMode !== 'free_chaos' && playMode !== 'action_gym' && timer <= 20;

  const letterShort =
    activeLetter === 'love'
      ? t.letterLove
      : activeLetter === 'extort'
        ? t.letterExtort
        : activeLetter === 'bribe_deal'
          ? t.letterBribe
          : activeLetter === 'gossip'
            ? t.letterGossip
            : activeLetter === 'fan_mail'
              ? t.letterFanMail
              : activeLetter === 'breakup'
                ? t.letterBreakup
                : t.letterPromo;

  // Compact active status indicator (capped strictly to 1 highest-priority badge!)
  const topStatus =
    stats.chaosCarnivalTimer > 0
      ? {
          text: `${t.chaosCarnivalBadge} ${stats.chaosCarnivalTimer}s`,
          cls: 'bg-gradient-to-r from-rose-500 to-amber-300 text-stone-950 border-white',
        }
      : stats.feverActive
        ? {
            text: t.feverBadge,
            cls: 'bg-rose-600 text-white border-amber-300',
          }
        : stats.hasGuardCap
          ? {
              text: `${stats.disguiseRank === 2 ? t.directorDisguiseShort : t.disguiseShort} ${stats.disguiseTimer}s`,
              cls: 'bg-sky-900/95 text-sky-100 border-sky-400',
            }
          : stats.blackoutTimer > 0
            ? {
                text: `${t.blackoutBadge} ${stats.blackoutTimer}s`,
                cls: 'bg-fuchsia-800 text-pink-100 border-pink-300',
              }
            : null;

  return (
    <header
      className={`w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1 ${TABLOID_TOKENS.surfaces.hudBar} z-20 shrink-0 transition-opacity duration-200 ${
        slimHudFade && stats.isMoving ? 'opacity-45' : 'opacity-100'
      }`}>
      {/* LEFT GROUP: Elements 1 (Scoop Progress), 2 (Timer), 3 (Hearts) */}
      <div className="flex flex-wrap min-w-0 items-center gap-1 sm:gap-1.5">
        {/* 1. Night Chip + Live Target Scoop Progress Gauge */}
        <div
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg border ${
            stats.mailboxUnlocked
              ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
              : 'bg-[#15182e] border-amber-400/50 text-[#f6eedc]'
          }`}>
          <span
            className={`${textCls} font-black text-amber-300 whitespace-nowrap`}>
            {playMode === 'action_gym'
              ? isEn
                ? '🧪 GYM'
                : '🧪 ジム'
              : playMode === 'infinite_dungeon'
                ? `♾️B${infiniteFloor}F`
                : `N${level}`}
          </span>
          <div className="flex flex-col min-w-[68px] sm:min-w-[92px]">
            <div className="flex items-center justify-between gap-1 leading-none">
              <span
                className="text-[10px] sm:text-[11px] font-black tabular-nums whitespace-nowrap"
                style={{fontFamily: TABLOID_TOKENS.fonts.mono}}>
                {playMode === 'action_gym'
                  ? `${stats.stageScoop}pt`
                  : stats.mailboxUnlocked
                    ? isEn
                      ? '📮 POST OPEN!'
                      : '📮 投函OK!'
                    : `${stats.stageScoop}/${stats.targetScoop}`}
              </span>
              {stats.comboMult > 1 && (
                <span className="px-1 rounded bg-rose-600 text-white text-[9px] font-black leading-tight">
                  x{stats.comboMult}
                </span>
              )}
            </div>
            <div className="w-full h-1.5 mt-0.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                style={{width: `${progressPct}%`}}
                className={`h-full transition-all duration-300 ${
                  stats.mailboxUnlocked
                    ? 'bg-emerald-400'
                    : 'bg-gradient-to-r from-amber-400 to-rose-400'
                }`}
              />
            </div>
          </div>
        </div>

        {/* 2. Countdown Timer */}
        <span
          className={`px-2 py-0.5 rounded-lg border tabular-nums ${textCls} font-black whitespace-nowrap ${
            isLowTime
              ? 'bg-rose-700 border-amber-300 text-white animate-pulse'
              : 'bg-[#15182e] border-slate-600/80 text-[#f6eedc]'
          }`}
          style={{fontFamily: TABLOID_TOKENS.fonts.mono}}>
          {playMode === 'free_chaos' || playMode === 'action_gym'
            ? '∞'
            : formatTime(timer)}
        </span>

        {/* 3. Vitality Hearts + Clear Progressive Damage State Chip */}
        <span
          className={`px-1.5 py-0.5 rounded-lg border ${textCls} font-black whitespace-nowrap ${
            playMode !== 'free_chaos' && playMode !== 'action_gym' && lives <= 1
              ? 'bg-red-700 border-amber-300 text-white animate-pulse'
              : playMode !== 'free_chaos' && playMode !== 'action_gym' && lives === 2
                ? 'bg-rose-900 border-amber-400/80 text-amber-200'
                : 'bg-rose-950/90 border-rose-500/65 text-rose-200'
          }`}>
          ♥
          {playMode === 'free_chaos' || playMode === 'action_gym' ? '∞' : lives}
          {playMode !== 'free_chaos' && playMode !== 'action_gym' && lives === 2 && (
            <span className="ml-1 text-[9px] text-amber-200">
              {isEn ? '🩹SCUFFED' : '🩹傷み'}
            </span>
          )}
          {playMode !== 'free_chaos' && playMode !== 'action_gym' && lives <= 1 && (
            <span className="ml-1 text-[9px] text-amber-200">
              {isEn ? '🩸CRITICAL' : '🩸瀕死'}
            </span>
          )}
        </span>

        {stats.wantedLevel > 0 && (
          <span className="px-1.5 py-0.5 rounded-lg bg-rose-700/95 border border-amber-300 text-amber-200 text-[10px] font-black whitespace-nowrap">
            {'★'.repeat(stats.wantedLevel)}
          </span>
        )}

        {topStatus && (
          <span
            className={`px-1.5 py-0.5 rounded-lg border text-[10px] font-black whitespace-nowrap ${topStatus.cls}`}>
            {topStatus.text}
          </span>
        )}

        {showFps && (
          <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400 text-emerald-300 text-[10px] font-mono font-black whitespace-nowrap">
            {fpsValue}FPS
          </span>
        )}

        {(rtaMode ||
          playMode === 'puzzle_stealth' ||
          playMode === 'sprint_60' ||
          playMode === 'tag_60') && (
          <button
            type="button"
            onClick={onQuickRetry}
            className="px-1.5 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white border border-rose-200 text-[10px] font-black whitespace-nowrap pointer-events-auto">
            {t.quickRetryBtn}
          </button>
        )}
      </div>

      {/* RIGHT GROUP: Element 4 (Compact Active Loadout + Snap/Map) & Element 5 (Menu) */}
      <div className="flex flex-wrap min-w-0 items-center gap-1 sm:gap-1.5">
        {!simpleHud && !showTouchControls && (
          <>
            {/* 4. Unified Active Equipment & Negotiation Loadout Slot */}
            <div className="flex items-center rounded-lg border border-amber-400/55 bg-[#15182e] overflow-hidden pointer-events-auto">
              <button
                type="button"
                onClick={onOpenGadgetPalette}
                title={isEn ? 'Q: Gadget Palette' : 'Q: ガジェット切替'}
                className={`px-2 py-0.5 hover:bg-amber-500/20 text-amber-200 ${textCls} font-black whitespace-nowrap border-r border-amber-400/35`}>
                [Q] {gadgetPillLabel} ▾
              </button>
              <button
                type="button"
                onClick={onCycleLetter}
                title={isEn ? 'R: Switch Negotiation / Letter' : 'R: 交渉・手紙切替'}
                className={`px-2 py-0.5 hover:bg-pink-500/20 text-pink-200 ${textCls} font-black whitespace-nowrap`}>
                [R] {letterShort}
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleViewfinder}
              title={isEn ? 'P: 3D Optical Viewfinder (Strategic Film Roll)' : 'P: 3Dファインダー生激写（フィルム残数制）'}
              className={`px-2 py-0.5 rounded-lg border ${textCls} font-black whitespace-nowrap pointer-events-auto ${
                viewfinderActive
                  ? 'bg-amber-400 text-stone-950 border-white'
                  : !filmUnlimited && filmRemaining <= 0
                    ? 'bg-slate-900 border-slate-600 text-slate-400'
                    : 'bg-rose-950/90 hover:bg-rose-900 border-amber-400/70 text-amber-200'
              }`}>
              [P] 📸 {filmUnlimited ? '∞' : `🎞️${filmRemaining}/${filmMax}`}
            </button>
            {capturedPhotoCount > 0 && (
              <button
                type="button"
                onClick={onOpenPhotoGallery}
                title={isEn ? 'Captured Tabloid Gallery' : '撮影した一面アルバム'}
                className={`px-1.5 py-0.5 rounded-lg bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/70 text-indigo-200 ${textCls} font-black whitespace-nowrap pointer-events-auto`}>
                🖼️{capturedPhotoCount}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMap}
              title={isEn ? 'M: Dungeon Blueprint Map' : 'M: ダンジョン見取り図'}
              className={`px-2 py-0.5 rounded-lg border ${textCls} font-black whitespace-nowrap pointer-events-auto ${
                isMapOpen
                  ? 'bg-cyan-400 text-stone-950 border-white'
                  : 'bg-[#15182e] hover:bg-slate-800 border-cyan-400/60 text-cyan-200'
              }`}>
              [M] 🗺️
            </button>
          </>
        )}

        {/* 5. Menu Button (Always shrink-0 and reachable!) */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={isEn ? 'Open menu' : 'メニューを開く'}
          className="shrink-0 min-h-[32px] px-2.5 py-0.5 rounded-lg bg-[#f6eedc] hover:bg-amber-200 border border-amber-500 text-stone-950 text-xs font-black flex items-center gap-1 shadow pointer-events-auto">
          <Settings size={13} />
          {isEn ? 'Menu' : 'メニュー'}
        </button>
      </div>
    </header>
  );
});

/**
 * Corner Newsprint "EXTRA / 号外" Breaking Scoop Stamp (top-left corner — ZERO center sightline blockage!)
 */
export const TabloidBreakingStamp = React.memo(function TabloidBreakingStamp({
  lang,
  headline,
  happening,
  radioLine,
  trophyToast,
  showTouchControls,
}: {
  lang: Lang;
  headline: string;
  happening: string;
  radioLine: string;
  trophyToast: string;
  showTouchControls: boolean;
}) {
  const t = getText(lang);
  const isEn = lang === 'en';
  const text = trophyToast
    ? `${t.trophyUnlockedToast} ${trophyToast}`
    : happening || radioLine || headline;
  if (!text) return null;

  const badge = trophyToast
    ? isEn
      ? 'TROPHY'
      : '実績'
    : happening
      ? isEn
        ? 'ALERT'
        : '突発'
      : radioLine
        ? isEn
          ? 'RADIO'
          : '放送'
        : isEn
          ? 'EXTRA'
          : '号外';

  return (
    <div
      key={text}
      style={{animation: 'prStampPop 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards'}}
      className={`absolute ${
        showTouchControls
          ? 'top-12 left-2 max-w-[66vw] [@media(max-height:430px)]:hidden'
          : 'top-3 left-3 max-w-[330px]'
      } pointer-events-none z-15`}>
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md ${TABLOID_TOKENS.surfaces.paperStamp}`}>
        <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-rose-600 text-[#f6eedc] text-[9px] font-black tracking-wider">
          {badge}
        </span>
        <span
          className="text-[11px] sm:text-xs font-black leading-tight line-clamp-2"
          style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
          {text}
        </span>
      </div>
    </div>
  );
});

/**
 * Zero-Modal Contextual Micro-Onboarding Strip for Night 1 (guides player from stealth -> first scoop -> postbox
 * in < 30 seconds without ever popping an interrupting tutorial wall!).
 */
export const FirstNightMicroGuide = React.memo(function FirstNightMicroGuide({
  lang,
  stageScoop,
  mailboxUnlocked,
  usingTouch,
}: {
  lang: Lang;
  stageScoop: number;
  mailboxUnlocked: boolean;
  usingTouch: boolean;
}) {
  const isEn = lang === 'en';
  const step = mailboxUnlocked ? 3 : stageScoop > 0 ? 2 : 1;

  const stepLabel =
    step === 1
      ? usingTouch
        ? isEn
          ? 'STEP 1/3 • Hold SNEAK to crawl under tables/ducts, then tap AMBUSH or ROMANCE!'
          : '① スニーク長押しで机下・ダクト潜行 → 背後から不意打ち or 恋文！'
        : isEn
          ? 'STEP 1/3 • Hold [Shift] to sneak under tables/ducts → [Space] Ambush or [E] Romance'
          : '① [Shift]で机下・ダクト潜行 → 背後から [Space]不意打ち or [E]恋文'
      : step === 2
        ? isEn
          ? 'STEP 2/3 • Great scoop! Fill the top gauge to unlock the Drop-off Postbox 📮'
          : '② 初スクープ獲得！上の目標ゲージを満たして投函ポスト📮を解放しよう'
        : isEn
          ? 'STEP 3/3 • POST OPEN! Follow the green beam to the Postbox 📮 to print!'
          : '③ 投函ポスト解放！緑の光柱を追って📮ポストへ飛び込め！';

  return (
    <div
      style={{animation: 'prGuidePulse 2.2s ease-in-out infinite'}}
      className={`absolute ${
        usingTouch ? 'bottom-28' : 'bottom-12'
      } inset-x-3 flex justify-center pointer-events-none z-15 [@media(max-height:430px)]:hidden`}>
      <div
        className={`px-3 py-1 rounded-full border text-[11px] font-black shadow-xl backdrop-blur-sm max-w-[92%] truncate ${
          step === 3
            ? 'bg-emerald-950/90 border-emerald-300 text-emerald-100'
            : 'bg-[#0d1021]/88 border-amber-400/80 text-[#f6eedc]'
        }`}>
        {stepLabel}
      </div>
    </div>
  );
});

/**
 * Slim Translucent Desktop Tactical Action Dock (bottom-left corner — zero center clutter,
 * keeps Flash / Dodge / Knock-Whistle / Camera / Shoulder-Swap 1-click reachable on desktop!).
 */
export const DesktopTacticalDock = React.memo(function DesktopTacticalDock({
  lang,
  stats,
  cameraPreset,
  shoulderSide,
  onFlash,
  onRoll,
  onWhistle,
  onPose,
  onCycleCamera,
  onSwapShoulder,
}: {
  lang: Lang;
  stats: PrisonStats;
  cameraPreset: CameraPreset;
  shoulderSide: 1 | -1;
  onFlash: () => void;
  onRoll: () => void;
  onWhistle: () => void;
  onPose: () => void;
  onCycleCamera: () => void;
  onSwapShoulder: () => void;
}) {
  const isEn = lang === 'en';
  const btnBase =
    'px-2 py-1 rounded-lg border text-[10px] font-black backdrop-blur-sm transition-all pointer-events-auto';
  return (
    <div className="absolute bottom-3 left-3 z-15 flex items-center gap-1 opacity-85 hover:opacity-100 transition-opacity pointer-events-none">
      <button
        type="button"
        disabled={!stats.flashReady}
        onClick={onFlash}
        title={isEn ? 'F: Flashbang Stun' : 'F: フラッシュ閃光'}
        className={`${btnBase} ${
          stats.flashReady
            ? 'bg-[#0d1021]/85 hover:bg-amber-400 hover:text-stone-950 border-amber-400/65 text-amber-200'
            : 'bg-slate-900/60 border-slate-700 text-slate-500'
        }`}>
        [F] {stats.flashReady ? '⚡' : `${stats.flashCooldown}s`}
      </button>
      <button
        type="button"
        disabled={stats.rollCooldown > 0}
        onClick={onRoll}
        title={isEn ? 'V: Dodge Roll' : 'V: 緊急回避ロール'}
        className={`${btnBase} ${
          stats.rollCooldown <= 0
            ? 'bg-[#0d1021]/85 hover:bg-sky-400 hover:text-stone-950 border-sky-400/60 text-sky-200'
            : 'bg-slate-900/60 border-slate-700 text-slate-500'
        }`}>
        [V] {stats.rollCooldown <= 0 ? '🌀' : `${stats.rollCooldown}s`}
      </button>
      <button
        type="button"
        disabled={stats.whistleCooldown > 0}
        onClick={onWhistle}
        title={isEn ? 'B: Wall Knock / Whistle Lure' : 'B: 壁ノック／口笛陽動'}
        className={`${btnBase} ${
          stats.whistleCooldown <= 0
            ? 'bg-[#0d1021]/85 hover:bg-cyan-300 hover:text-stone-950 border-cyan-400/60 text-cyan-200'
            : 'bg-slate-900/60 border-slate-700 text-slate-500'
        }`}>
        [B] {stats.whistleCooldown <= 0 ? '✊' : `${stats.whistleCooldown}s`}
      </button>
      <button
        type="button"
        disabled={stats.poseCooldown > 0}
        onClick={onPose}
        title={isEn ? 'G: Taunt Pose' : 'G: 決めポーズ'}
        className={`${btnBase} ${
          stats.poseCooldown <= 0
            ? 'bg-[#0d1021]/85 hover:bg-pink-400 hover:text-stone-950 border-pink-400/60 text-pink-200'
            : 'bg-slate-900/60 border-slate-700 text-slate-500'
        }`}>
        [G] {stats.poseCooldown <= 0 ? '😎' : `${stats.poseCooldown}s`}
      </button>
      <button
        type="button"
        onClick={onCycleCamera}
        title={isEn ? 'C: Switch Camera Angle' : 'C: カメラ視点切替'}
        className={`${btnBase} bg-[#0d1021]/85 hover:bg-slate-700 border-slate-500/70 text-[#f6eedc]`}>
        [C] 📷
      </button>
      {cameraPreset === 'shoulder' && (
        <button
          type="button"
          onClick={onSwapShoulder}
          title={isEn ? 'X: Swap Left/Right Shoulder' : 'X: 左右の肩越し切替'}
          className={`${btnBase} bg-[#0d1021]/85 hover:bg-slate-700 border-slate-500/70 text-sky-200`}>
          [X] {shoulderSide === 1 ? '▶' : '◀'}
        </button>
      )}
    </div>
  );
});

/**
 * Minimalist Tabloid Shutter Scoop Stamp (non-blocking corner celebration when scoring a scoop card!)
 */
/**
 * Progressive Visual Damage & Narrowing Tunnel-Vision Overlay!
 * Makes remaining health state unmistakably tangible directly on the 3D viewport:
 *   - lives === 2 (Scuffed / 衣装傷み): Warm crimson-dark outer edge vignette (~18% peripheral squeeze)
 *   - lives <= 1  (Critical / 瀕死・視野狭窄): Deep pulsing crimson-obsidian tunnel-vision closing in
 *     from all 4 edges + dramatic edge desaturation + heartbeat warning strip!
 */
export const DamageVisionOverlay = React.memo(function DamageVisionOverlay({
  lives,
  playMode,
  lang,
}: {
  lives: number;
  playMode: PlayMode;
  lang: Lang;
}) {
  if (playMode === 'free_chaos' || playMode === 'action_gym' || playMode === 'dojo') {
    return null;
  }
  if (lives >= 3) return null;

  const isCritical = lives <= 1;
  const isEn = lang === 'en';

  return (
    <div className="absolute inset-0 pointer-events-none z-12 overflow-hidden">
      {/* Narrowing Peripheral Tunnel-Vision Radial Vignette */}
      <div
        className={`absolute inset-0 transition-all duration-500 ${
          isCritical ? 'animate-pulse' : ''
        }`}
        style={{
          background: isCritical
            ? 'radial-gradient(ellipse at center, rgba(0,0,0,0) 34%, rgba(69,10,10,0.48) 68%, rgba(28,4,8,0.88) 100%)'
            : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(88,12,24,0.26) 84%, rgba(45,6,14,0.56) 100%)',
        }}
      />
      {/* Critical 1-Heart Subtle Outer Rim Blur/Darken Frame */}
      {isCritical && (
        <div
          className="absolute inset-0 border-[10px] sm:border-[14px] border-red-900/55"
          style={{
            boxShadow: 'inset 0 0 80px rgba(185, 28, 28, 0.55)',
          }}
        />
      )}
      {/* Compact Non-Blocking Bottom-Right Tunnel-Vision Status Indicator */}
      <div className="absolute top-12 right-3 [@media(max-height:430px)]:hidden">
        <span
          className={`px-2 py-0.5 rounded-full border text-[10px] font-black shadow-lg ${
            isCritical
              ? 'bg-red-950/90 border-red-400 text-red-200 animate-pulse'
              : 'bg-rose-950/85 border-amber-400/70 text-amber-200'
          }`}>
          {isCritical
            ? isEn
              ? '🩸 CRITICAL • TUNNEL VISION (♥1)'
              : '🩸 瀕死・視野狭窄中 (残り♥1)'
            : isEn
              ? '🩹 OUTFIT SCUFFED (♥2)'
              : '🩹 衣装ダメージ・傷み (残り♥2)'}
        </span>
      </div>
    </div>
  );
});

export const TabloidScoopPopup = React.memo(function TabloidScoopPopup({
  shutterFlash,
  softFlashMode,
  shutterTag,
  rarityClass,
}: {
  shutterFlash: {
    headline: string;
    points: number;
    rarity?: ScoopRarity;
    isNewCard?: boolean;
    isFoil?: boolean;
  };
  softFlashMode: boolean;
  shutterTag: string;
  rarityClass?: string;
}) {
  return (
    <div className="absolute inset-0 pointer-events-none z-20 flex items-start justify-end p-3 sm:p-5">
      <div
        className={`absolute inset-0 ${
          softFlashMode ? 'bg-white/6' : 'bg-white/22 animate-pulse'
        }`}
      />
      <div
        style={{animation: 'prStampPop 0.22s ease-out forwards'}}
        className={`relative mt-1 px-3 py-1.5 rounded-lg ${TABLOID_TOKENS.surfaces.paperStamp} flex items-center gap-1.5`}>
        <span className="px-1.5 py-0.5 rounded-sm bg-rose-600 text-white text-[10px] font-black tracking-wider">
          {shutterTag}
        </span>
        {shutterFlash.rarity && rarityClass && (
          <span
            className={`px-1.5 py-0 rounded border text-[10px] font-black ${rarityClass}`}>
            {shutterFlash.rarity}
          </span>
        )}
        <span
          className="text-xs sm:text-sm font-black text-stone-950"
          style={{fontFamily: TABLOID_TOKENS.fonts.mono}}>
          +{shutterFlash.points}pt
        </span>
        {shutterFlash.isFoil && (
          <span className="px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[10px] font-black">
            ✨FOIL
          </span>
        )}
        {shutterFlash.isNewCard && (
          <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-black">
            NEW!
          </span>
        )}
      </div>
    </div>
  );
});
