/**
 * v8.8 Unified Animated Interactive Tutorial & Sandbox Dojo Panel!
 * Merges the former 15s Dojo & Action Gym into ONE living, animated onboarding + sandbox hub:
 * - Animated visual technique mini-stage (CSS keyframe icons illustrating Crawl/Vault/Slide,
 *   Love Snipe/Wall Bounce, [P] Face & Rarity Camera Shooting, Ambush/CO2 Extinguisher, and Postbox!)
 * - Live auto-completing 5-step checklist with instant chime & +30★ reward
 * - Built-in 1-tap toggle for the Sandbox Inspector (Telemetry / Vision Rays / Gadget Refill / Wind / KO!)
 */
import React, {useEffect, useRef, useState} from 'react';
import {useHudStats} from '../engine/hudStore';
import type {Lang} from '../types';
import {gameAudio} from '../utils/helper';

export interface AnimatedTutorialPanelProps {
  lang: Lang;
  photoCount: number;
  bestPhotoScore?: number;
  showSandboxTools: boolean;
  onToggleSandboxTools: () => void;
  onResetTargets?: () => void;
  onOpenCamera: () => void;
  onExitDojo: () => void;
}

export const AnimatedTutorialPanel = React.memo(function AnimatedTutorialPanel({
  lang,
  photoCount,
  bestPhotoScore = 0,
  showSandboxTools,
  onToggleSandboxTools,
  onResetTargets,
  onOpenCamera,
  onExitDojo,
}: AnimatedTutorialPanelProps) {
  const isEn = lang === 'en';
  const stats = useHudStats();
  const [collapsed, setCollapsed] = useState(false);
  const [showComboCatalog, setShowComboCatalog] = useState(false);

  // Track cumulative completion of each hands-on drill during this Dojo session!
  const [doneSteps, setDoneSteps] = useState({
    move: false,
    romance: false,
    photo: false,
    ambush: false,
  });
  const prevDoneCountRef = useRef(0);

  useEffect(() => {
    setDoneSteps((prev) => {
      const nextMove =
        prev.move ||
        stats.isHiding ||
        stats.nearNpc ||
        stats.nearHideSpot ||
        stats.stageScoop > 0;
      const nextRom = prev.romance || stats.romanceCount > 0;
      const nextPhoto = prev.photo || photoCount > 0 || stats.bestShotCount > 0;
      const nextAmb = prev.ambush || stats.ambushCount > 0;
      if (
        nextMove === prev.move &&
        nextRom === prev.romance &&
        nextPhoto === prev.photo &&
        nextAmb === prev.ambush
      ) {
        return prev;
      }
      return {
        move: nextMove,
        romance: nextRom,
        photo: nextPhoto,
        ambush: nextAmb,
      };
    });
  }, [
    photoCount,
    stats.ambushCount,
    stats.bestShotCount,
    stats.isHiding,
    stats.nearHideSpot,
    stats.nearNpc,
    stats.romanceCount,
    stats.stageScoop,
  ]);

  const completedCount =
    (doneSteps.move ? 1 : 0) +
    (doneSteps.romance ? 1 : 0) +
    (doneSteps.photo ? 1 : 0) +
    (doneSteps.ambush ? 1 : 0) +
    (stats.mailboxUnlocked ? 1 : 0);

  useEffect(() => {
    if (completedCount > prevDoneCountRef.current) {
      gameAudio.playPowerupChime();
    }
    prevDoneCountRef.current = completedCount;
  }, [completedCount]);

  // Determine the current active highlighted animated demo beat!
  const activeBeat = !doneSteps.move
    ? 0
    : !doneSteps.romance
      ? 1
      : !doneSteps.photo
        ? 2
        : !doneSteps.ambush
          ? 3
          : 4;

  const beats = [
    {
      badge: 'STEP 1/5',
      title: isEn
        ? 'Auto-Crawl, Slide & Vault!'
        : '自動机くぐり・スライディング・飛び越え！',
      desc: isEn
        ? 'Walk into a table to auto-crawl under, sprint+[Shift] to Slide, or press [V] to Parkour Vault OVER it!'
        : '机へそのまま歩くと自動でしゃがんで潜行！ダッシュ中[Shift]で低空スライディング、机前で[V]を押すと上を飛び越えます！',
      animIcons: ['🏃', '🪑', '💨'],
      animCls: 'animate-bounce',
    },
    {
      badge: 'STEP 2/5',
      title: isEn
        ? '[E] Love Snipe & Wall Bounce!'
        : '[E] 遠距離恋文スナイプ＆壁反射！',
      desc: isEn
        ? 'Press [E] toward a guard to toss a 3D Love Letter! Aim past pillars to trigger a +120pt Wall-Bounce Trick Shot!'
        : '看守に向けて [E] で3D恋文を投擲！柱越しに狙うと壁反射バウンド恋文(+120pt)や消火器遠隔起爆も決まります！',
      animIcons: ['💌', '➜', '💘'],
      animCls: 'animate-pulse',
    },
    {
      badge: 'STEP 3/5 ★ S+挑',
      title: isEn
        ? '[P] Camera: [Q] Say Cheese → S+ Face Lock!'
        : '★ [P] カメラ実戦：[Q]振り向き→正面顔S+挑戦！',
      desc: isEn
        ? 'Open [P], press [Q] Say Cheese so they turn toward you (+150pt Turn-Look +160pt Face Lock), then snap [Space] (Aim for 860pt S+!)'
        : '[P]を構えて[Q]ハイチーズで振り向かせ、正面顔ロック(+160pt＋振り向き+150pt)で[Space]激写！目標860pt S+を狙おう！',
      animIcons: ['📸', '😗', '👁️'],
      animCls: 'animate-bounce',
    },
    {
      badge: 'STEP 4/5',
      title: isEn
        ? '[Space] Back-KO & Red Extinguisher!'
        : '[Space] 背後KO＆赤消火器CO2煙幕！',
      desc: isEn
        ? 'Sneak behind a guard or strike a Red Extinguisher with [Space] (or Sprint-Slide into their legs)!'
        : '背後から[Space]で一撃KO＆ボウリング！赤い消火器に当てると巨大な白いCO2煙幕が爆散します！',
      animIcons: ['💥', '🧯', '☁️'],
      animCls: 'animate-pulse',
    },
    {
      badge: 'STEP 5/5 🎓',
      title: isEn
        ? 'Dash to Green Postbox or Free Test!'
        : '緑ポスト📮へ投函（+30★）or 自由検証！',
      desc: isEn
        ? 'Step into the glowing Green Postbox to graduate (+30★), or toggle Sandbox Tools below to test physics & gadgets freely!'
        : '緑の光柱ポスト📮に入れば道場卒業（+30★）！下の「🧪 検証ツール」をONにすれば無制限サンドボックス検証も可能です！',
      animIcons: ['📮', '✨', '🗞️'],
      animCls: 'animate-bounce',
    },
  ];

  const cur = beats[activeBeat];

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute top-12 right-2.5 z-30 w-72 sm:w-80 pointer-events-auto select-none [@media(max-height:430px)]:hidden">
      <style>{`
        @keyframes prTutFloat {
          0%, 100% { transform: translateX(-6px) scale(0.96); }
          50% { transform: translateX(8px) scale(1.08); }
        }
      `}</style>
      <div className="rounded-2xl bg-[#0d1124]/92 backdrop-blur-md border-2 border-amber-400/90 shadow-2xl overflow-hidden text-white">
        {/* Header Bar */}
        <div className="px-3 py-1.5 bg-gradient-to-r from-indigo-950 via-rose-950 to-amber-950 border-b border-amber-400/40 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-sm leading-none">🎓</span>
            <span className="text-[11px] font-black text-amber-200 truncate">
              {isEn ? 'TUTORIAL DOJO & LAB' : '実践チュートリアル道場＆検証'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 text-[9px] font-mono font-black">
              {completedCount}/5
            </span>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setCollapsed((v) => !v);
              }}
              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-black">
              {collapsed ? '▼' : '▲'}
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="p-2.5 space-y-2">
            {/* v9.7 Idea #5: 1-Tap Signature Combo Technique Catalog View */}
            {showComboCatalog ? (
              <div className="rounded-xl bg-slate-950/95 border border-pink-400/70 p-2 space-y-1 text-[10px]">
                <div className="flex items-center justify-between font-black text-pink-300">
                  <span>
                    📖 {isEn ? 'SIGNATURE COMBO CATALOG' : '全コンボ技カタログ'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setShowComboCatalog(false);
                    }}
                    className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[9px]">
                    ✕
                  </button>
                </div>
                {(isEn
                  ? [
                      '🕵️ Under-Table [B] Knock → [Space] Ankle Trip (+310pt)',
                      '🚪 [V] Door Bash → [E] Doorway Confession (+130pt)',
                      '🥷 Wall Hug / [B] Knock → Back KO Corner Ambush (+140pt)',
                      '🔔 Bell Lure → 🧯 CO2 / 💌 Matchmaking (+250pt)',
                      '📸 [P] → [Q] Say Cheese → 👁️ Face Lock S+ (+310pt)',
                      '💨 Sprint/Slide through Smoke → +25% Speed Boost!',
                    ]
                  : [
                      '🕵️ 机下[B]コンコン → [Space]足払い罠 (+310pt)',
                      '🚪 [V]扉蹴破り → [E]ドア越し電撃告白 (+130pt)',
                      '🥷 壁張り付き/コンコン → コーナー奇襲KO (+140pt)',
                      '🔔 非常ベル → 🧯CO2煙幕 / 💌お見合い連鎖 (+250pt)',
                      '📸 [P]カメラ → [Q]ハイチーズ → 👁️正面顔S+ (+310pt)',
                      '💨 煙幕をスライディング抜け → 白煙加速+25%！',
                    ]
                ).map((line, i) => (
                  <div
                    key={i}
                    className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-800 text-amber-100 font-bold leading-snug">
                    {line}
                  </div>
                ))}
              </div>
            ) : (
            <div className="rounded-xl bg-slate-950/90 border border-amber-300/60 p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-black tracking-wider">
                  {cur.badge}
                </span>
                <div
                  style={{animation: 'prTutFloat 1.5s ease-in-out infinite'}}
                  className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900 border border-cyan-400/60 text-sm">
                  {cur.animIcons.map((ic, idx) => (
                    <span key={idx} className={idx === 1 ? cur.animCls : ''}>
                      {ic}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-xs font-black text-amber-200 leading-tight">
                {cur.title}
              </div>
              <p className="text-[10px] text-slate-200 leading-snug font-bold">
                {cur.desc}
              </p>
            </div>
            )}

            {/* Compact 5-Drill Live Checklist */}
            <div className="grid grid-cols-2 gap-1 text-[9px] font-black">
              <div
                className={`px-1.5 py-1 rounded-lg border truncate ${
                  doneSteps.move
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}>
                {doneSteps.move ? '✅' : '①'}{' '}
                {isEn ? 'Crawl / Slide / Vault' : '潜行・滑り・跳躍'}
              </div>
              <div
                className={`px-1.5 py-1 rounded-lg border truncate ${
                  doneSteps.romance
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}>
                {doneSteps.romance ? '✅' : '②'}{' '}
                {isEn ? '[E] Love Snipe' : '[E] 恋文スナイプ'}
              </div>
              <div
                className={`px-1.5 py-1 rounded-lg border truncate ${
                  doneSteps.photo
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                    : 'bg-rose-950/70 border-amber-400 text-amber-200'
                }`}>
                {doneSteps.photo ? '✅' : '③'}{' '}
                {bestPhotoScore >= 860
                  ? isEn
                    ? `🏆 S+ ${bestPhotoScore}pt!`
                    : `🏆 S+ ${bestPhotoScore}pt!`
                  : bestPhotoScore > 0
                    ? `📸 ${bestPhotoScore}/860pt`
                    : isEn
                      ? '[P] S+ Face Shot!'
                      : '[P] S+正面顔挑戦!'}
              </div>
              <div
                className={`px-1.5 py-1 rounded-lg border truncate ${
                  doneSteps.ambush
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}>
                {doneSteps.ambush ? '✅' : '④'}{' '}
                {isEn ? '[Space] KO / CO2' : '[Space] KO＆消火器'}
              </div>
            </div>

            {/* Action Row: Open [P] Camera + 1-Tap Reset Targets + Combo Catalog + Lab + Exit */}
            <div className="flex flex-wrap items-center gap-1 pt-0.5">
              <button
                type="button"
                onClick={onOpenCamera}
                className="flex-1 min-w-[92px] min-h-[32px] px-2 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-amber-400 text-stone-950 text-[10px] font-black shadow">
                📸 {isEn ? 'Try [P]' : '[P]撮影'}
              </button>
              {onResetTargets && (
                <button
                  type="button"
                  title={isEn ? 'Reset all guards & props to practice again' : '看守・消火器を即復帰して再練習'}
                  onClick={onResetTargets}
                  className="min-h-[32px] px-2 py-1 rounded-lg bg-sky-900/90 hover:bg-sky-800 border border-sky-400/70 text-sky-100 text-[10px] font-black">
                  🔄 {isEn ? 'Reset' : '復帰'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowComboCatalog((v) => !v);
                }}
                className={`min-h-[32px] px-2 py-1 rounded-lg border text-[10px] font-black ${
                  showComboCatalog
                    ? 'bg-pink-400 text-stone-950 border-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-pink-200 border-pink-500/60'
                }`}>
                📖 {isEn ? 'Combos' : '技一覧'}
              </button>
              <button
                type="button"
                onClick={onToggleSandboxTools}
                className={`min-h-[32px] px-2 py-1 rounded-lg border text-[10px] font-black ${
                  showSandboxTools
                    ? 'bg-teal-400 text-stone-950 border-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-teal-200 border-teal-500/60'
                }`}>
                🧪 {showSandboxTools ? 'ON' : isEn ? 'Lab' : '検証'}
              </button>
              <button
                type="button"
                onClick={onExitDojo}
                className="min-h-[32px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[10px] font-black">
                {isEn ? 'Exit' : '終了'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});
