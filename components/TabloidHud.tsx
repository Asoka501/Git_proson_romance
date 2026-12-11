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

      {/* RIGHT GROUP: Zero-Duplication Ultra-Clean Top Bar (All Active Items & [P] Camera live in Bottom Action Dock!) */}
      <div className="flex flex-wrap min-w-0 items-center gap-1 sm:gap-1.5">
        {!simpleHud && !showTouchControls && capturedPhotoCount > 0 && (
          <button
            type="button"
            onClick={onOpenPhotoGallery}
            title={isEn ? 'Captured Tabloid Gallery' : '撮影した一面アルバム'}
            className={`px-2 py-0.5 rounded-lg bg-indigo-950/90 hover:bg-indigo-900 border border-indigo-400/70 text-indigo-200 ${textCls} font-black whitespace-nowrap pointer-events-auto`}>
            🖼️ {capturedPhotoCount}
          </button>
        )}

        {/* 5. Menu Button (Always shrink-0 and comfortable tap target >= 36px on touch!) */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label={isEn ? 'Open menu' : 'メニューを開く'}
          className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-lg bg-[#f6eedc] hover:bg-amber-200 border border-amber-500 text-stone-950 text-xs font-black flex items-center gap-1 shadow pointer-events-auto">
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
          ? 'top-12 left-[78px] max-w-[58vw] [@media(max-height:430px)]:hidden'
          : 'top-3 left-[132px] max-w-[310px]'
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
 * Commercial Polish #3 — Staged Progressive Onboarding Strip for Nights 1–3!
 *   - Night 1: 3-beat core stealth -> first scoop -> postbox flow
 *   - Night 2: Introduces 2F Catwalks, Disguises & Body Drag/Stash (auto-hides after 1st scoop!)
 *   - Night 3: Introduces Security Control Room Hack & Chief Editor Urgent Orders (auto-hides after 1st scoop!)
 */
export const FirstNightMicroGuide = React.memo(function FirstNightMicroGuide({
  lang,
  level = 1,
  stageScoop,
  capturedPhotoCount = 0,
  mailboxUnlocked,
  usingTouch,
}: {
  lang: Lang;
  level?: number;
  stageScoop: number;
  capturedPhotoCount?: number;
  mailboxUnlocked: boolean;
  usingTouch: boolean;
}) {
  const isEn = lang === 'en';
  if (level >= 2 && stageScoop > 0) return null;

  // v8.5 First-Player Guided 4-Beat Golden Loop (actively teaches [E] Love Snipe -> [P] 3D Photo -> Postbox!)
  const step = mailboxUnlocked
    ? 4
    : capturedPhotoCount > 0
      ? 3
      : stageScoop > 0
        ? 2
        : 1;

  const stepLabel =
    level === 2
      ? usingTouch
        ? isEn
          ? 'NIGHT 2 TIP • Climb stairs to 2F Catwalks (Drop Sign / Zipline) & stash KO guards in Lockers!'
          : '第2夜ヒント • 階段で2Fへ（吊り看板＆ジップライン）＋気絶看守はロッカーに隠そう！'
        : isEn
          ? 'NIGHT 2 TIP • Climb to 2F Catwalks (Sign Trap / Zipline), wear Disguises ([G] Bluff) & stash KO guards!'
          : '第2夜ヒント • 2Fキャットウォーク＆変装([G]ウソ指示)＋気絶看守のロッカー隠しが解禁！'
      : level === 3
        ? isEn
          ? 'NIGHT 3 TIP • Full Systems Online! Hack Security Control Room 🖥️ & answer Editor Radio Orders 📻!'
          : '第3夜ヒント • 全システム解放！監視室端末🖥️ハック＆編集長の緊急特命📻に挑戦しよう！'
        : step === 1
          ? usingTouch
            ? isEn
              ? 'STEP 1/4 • Tap [B] ROMANCE to snipe the guard ahead with a 3D Love Letter 💌!'
              : '① まず右パッド [B] で正面の看守へ遠距離恋文スナイプ💌を決めよう！'
            : isEn
              ? 'STEP 1/4 • Press [E] to snipe the guard ahead with a 3D Love Letter 💌 and spark a scandal!'
              : '① まず [E] で正面の看守へ遠距離恋文スナイプ💌！密会・修羅場を起こそう！'
          : step === 2
            ? usingTouch
              ? isEn
                ? 'STEP 2/4 • NOW! Tap [X] 📸 3D CAMERA (Slow-Mo!) to snap the scandal for the Front Page!'
                : '② いまが激写チャンス!! [X] 📸 3Dカメラ(スローモ!)で現場を生激写しよう!!'
              : isEn
                ? 'STEP 2/4 • NOW! Press [P] 📸 3D CAMERA (Bullet-Time Slow-Mo!) to snap a Front-Page Scoop!!'
                : '② いまが激写チャンス!! [P] 📸 3Dカメラ(スローモ!)で現場を一面生激写しよう!!'
            : step === 3
              ? isEn
                ? 'STEP 3/4 • AWESOME SHOT! Chain [E] Love / [Space] Ambush until the green Postbox 📮 opens!'
                : '③ 神ショット!! [E]恋文や[Space]不意打ちで目標ゲージを満タンにしてポスト📮を解放しよう！'
              : isEn
                ? 'STEP 4/4 • ESCAPE CLIMAX! Dash into the green Postbox 📮 to print tomorrow’s Front Page!'
                : '④ 脱出クライマックス!! 緑の光柱ポスト📮へ駆け込んで朝刊一面を刷り上げろ!!';

  return (
    <div
      style={{animation: 'prGuidePulse 2.2s ease-in-out infinite'}}
      className={`absolute ${
        usingTouch ? 'bottom-28' : 'bottom-16'
      } inset-x-3 flex justify-center pointer-events-none z-15 [@media(max-height:430px)]:hidden`}>
      <div
        className={`px-3.5 py-1 rounded-full border-2 text-[11px] font-black shadow-xl backdrop-blur-sm max-w-[92%] truncate ${
          step === 2 && level === 1
            ? 'bg-gradient-to-r from-rose-700/95 to-amber-500/95 border-white text-white'
            : step === 4 && level === 1
              ? 'bg-emerald-950/92 border-emerald-300 text-emerald-100'
              : 'bg-[#0d1021]/90 border-amber-400/80 text-[#f6eedc]'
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
  activeGadget,
  activeLetter,
  handItemMode = 'camera',
  filmRemaining = 5,
  filmMax = 5,
  filmUnlimited = false,
  cameraPreset,
  shoulderSide,
  onSelectHotbar,
  onToggleViewfinder,
  onOpenGadgetPalette,
  onCycleLetter,
  onFlash,
  onRoll,
  onWhistle,
  onPose,
  onCycleCamera,
  onSwapShoulder,
}: {
  lang: Lang;
  stats: PrisonStats;
  activeGadget: import('../types').GadgetMode;
  activeLetter: LetterType;
  handItemMode?: 'camera' | 'letter';
  filmRemaining?: number;
  filmMax?: number;
  filmUnlimited?: boolean;
  cameraPreset: CameraPreset;
  shoulderSide: 1 | -1;
  onSelectHotbar: (slot: 1 | 2 | 3 | 4) => void;
  onToggleViewfinder: () => void;
  onOpenGadgetPalette: () => void;
  onCycleLetter: () => void;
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
  const hotbarSlots = [
    {
      slot: 1 as const,
      icon: handItemMode === 'camera' ? '📸' : '💌',
      label:
        handItemMode === 'camera'
          ? isEn
            ? 'Cam⇄💌'
            : 'カメラ⇄恋文'
          : isEn
            ? 'Love⇄📸'
            : '恋文⇄カメラ',
      count: '∞',
      active: activeGadget === 'auto' && activeLetter === 'love',
    },
    {
      slot: 2 as const,
      icon: '🍌',
      label: isEn ? 'Banana' : 'バナナ',
      count: String(stats.bananas),
      active: activeGadget === 'banana',
    },
    {
      slot: 3 as const,
      icon: '🌸',
      label: isEn ? 'Smoke' : '煙幕',
      count: String(stats.smokes),
      active: activeGadget === 'smoke',
    },
    {
      slot: 4 as const,
      icon: '🍪',
      label: isEn ? 'Snack' : 'お菓子',
      count: String(stats.snacks),
      active: activeGadget === 'snack',
    },
  ];
  return (
    <>
      {/* v8.5 SINGLE UNIFIED BOTTOM ACTION BAR: Hero [P] 3D Camera + [1–4] Hotbar + [Q] All Gadgets + [R] Letters (ZERO Top-Bar Duplication!) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-15 flex items-center gap-1 px-2 py-1 rounded-2xl bg-[#0b0e1f]/88 backdrop-blur-md border border-amber-400/55 shadow-2xl pointer-events-auto">
        {/* HERO FLAGSHIP FEATURE: [P] 3D Optical Viewfinder (Bullet-Time Slow-Mo + v8.6 Golden Frame Alert!) */}
        <div className="relative">
          {stats.goldenFrameActive && (filmUnlimited || filmRemaining > 0) && (
            <span className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400 text-stone-950 border border-white text-[9px] font-black whitespace-nowrap shadow-[0_0_14px_rgba(250,204,21,0.95)] animate-bounce pointer-events-none">
              {stats.goldenFrameLabel || (isEn ? '✨ GOLDEN FRAME!!' : '✨ 今が神シャッター!!')}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleViewfinder}
            title={isEn ? 'P / RT: 3D Camera Viewfinder (Slow-Mo!)' : 'P / RT: 3Dカメラ生激写（スローモ対応！）'}
            className={`px-2.5 py-1 rounded-xl border-2 text-[11px] font-black flex items-center gap-1 transition-all active:scale-95 shadow-lg ${
              !filmUnlimited && filmRemaining <= 0
                ? 'bg-slate-900 border-slate-600 text-slate-400'
                : stats.goldenFrameActive
                  ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400 text-stone-950 border-white shadow-[0_0_22px_rgba(251,191,36,0.9)] animate-pulse'
                  : 'bg-gradient-to-r from-rose-600 via-pink-500 to-amber-400 hover:brightness-110 text-white border-amber-200'
            }`}>
            <span className="font-mono text-[9px] bg-black/35 text-white px-1 rounded">
              {stats.usingGamepad ? 'RT' : 'P'}
            </span>
            <span>📸</span>
            <span className="hidden md:inline">
              {isEn ? 'SNAP' : '生激写'}
            </span>
            <span className="font-mono text-[9px]">
              {filmUnlimited ? '∞' : `${filmRemaining}/${filmMax}`}
            </span>
          </button>
        </div>

        <span className="w-px h-5 bg-slate-700 mx-0.5" />

        {hotbarSlots.map((hb) => (
          <button
            key={hb.slot}
            type="button"
            onClick={() => onSelectHotbar(hb.slot)}
            className={`px-2 py-1 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 transition-all active:scale-95 ${
              hb.active
                ? 'bg-gradient-to-r from-amber-400 to-pink-400 text-stone-950 border-white shadow-lg scale-105'
                : 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}>
            <span className="opacity-75 font-mono text-[9px]">{hb.slot}</span>
            <span>{hb.icon}</span>
            <span className="hidden lg:inline">{hb.label}</span>
            <span className="font-mono text-[9px] opacity-90">{hb.count}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenGadgetPalette}
          title={isEn ? 'Q / LB: All 21 Gadgets' : 'Q / LB: 全21種ガジェット'}
          className="px-2 py-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-400/55 text-amber-200 text-[10px] font-black whitespace-nowrap">
          {stats.usingGamepad ? 'LB' : 'Q'} 🎒▾
        </button>
        <button
          type="button"
          onClick={onCycleLetter}
          title={isEn ? 'R / RB: Switch 7 Letter/Tactic Types' : 'R / RB: 手紙＆交渉7種切替'}
          className="px-2 py-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-pink-400/55 text-pink-200 text-[10px] font-black whitespace-nowrap">
          {stats.usingGamepad ? 'RB' : 'R'} ✉️
        </button>
      </div>

      {/* Slim Bottom-Left Desktop Tactical Skills */}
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
          title={isEn ? 'V / X: Dodge Roll' : 'V / X: 緊急回避ロール'}
          className={`${btnBase} ${
            stats.rollCooldown <= 0
              ? 'bg-[#0d1021]/85 hover:bg-sky-400 hover:text-stone-950 border-sky-400/60 text-sky-200'
              : 'bg-slate-900/60 border-slate-700 text-slate-500'
          }`}>
          {stats.usingGamepad ? '[X]' : '[V]'} {stats.rollCooldown <= 0 ? '🌀' : `${stats.rollCooldown}s`}
        </button>
        <button
          type="button"
          disabled={stats.whistleCooldown > 0}
          onClick={onWhistle}
          title={isEn ? 'B / L3: Wall Knock / Whistle Lure' : 'B / L3: 壁ノック／口笛陽動'}
          className={`${btnBase} ${
            stats.whistleCooldown <= 0
              ? 'bg-[#0d1021]/85 hover:bg-cyan-300 hover:text-stone-950 border-cyan-400/60 text-cyan-200'
              : 'bg-slate-900/60 border-slate-700 text-slate-500'
          }`}>
          {stats.usingGamepad ? '[L3]' : '[B]'} {stats.whistleCooldown <= 0 ? '✊' : `${stats.whistleCooldown}s`}
        </button>
        <button
          type="button"
          disabled={stats.poseCooldown > 0}
          onClick={onPose}
          title={isEn ? 'G / Y: Pose / Salute / Bluff' : 'G / Y: 敬礼・ウソ指示・ポーズ'}
          className={`${btnBase} ${
            stats.poseCooldown <= 0
              ? 'bg-[#0d1021]/85 hover:bg-pink-400 hover:text-stone-950 border-pink-400/60 text-pink-200'
              : 'bg-slate-900/60 border-slate-700 text-slate-500'
          }`}>
          {stats.usingGamepad ? '[Y]' : '[G]'} {stats.poseCooldown <= 0 ? '😎' : `${stats.poseCooldown}s`}
        </button>
        <button
          type="button"
          onClick={onCycleCamera}
          title={isEn ? 'C / R3: Switch Camera Angle' : 'C / R3: カメラ視点切替'}
          className={`${btnBase} bg-[#0d1021]/85 hover:bg-slate-700 border-slate-500/70 text-[#f6eedc]`}>
          {stats.usingGamepad ? '[R3]' : '[C]'} 📷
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
    </>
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
