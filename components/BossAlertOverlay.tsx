/**
 * Steam Polish — Dramatic "WARNING!! BOSS APPROACHING!!" & "OVERDRIVE WARNING!!"
 * Full-Width Hazard-Stripe Arcade Alert Animation (`v7.38`).
 * 100% non-blocking (`pointer-events-none`), auto-fades cleanly, respects compact heights.
 */
import React, {useEffect} from 'react';
import type {Lang} from '../types';
import {TABLOID_TOKENS} from '../ui/tabloidTheme';
import {gameAudio} from '../utils/helper';

export const BossAlertOverlay = React.memo(function BossAlertOverlay({
  bossName,
  bossRoleTitle,
  variant = 'approach',
  lang,
}: {
  bossName: string;
  bossRoleTitle: string;
  variant?: 'approach' | 'overdrive';
  lang: Lang;
}) {
  const isEn = lang === 'en';
  const isOverdrive = variant === 'overdrive';

  useEffect(() => {
    gameAudio.playBossWarningKlaxon(isOverdrive);
  }, [bossName, isOverdrive]);

  return (
    <div className="fixed inset-0 z-35 pointer-events-none select-none flex items-center justify-center overflow-hidden">
      {/* Inline keyframes scoped cleanly for hazard stripe scroll & dramatic slam */}
      <style>{`
        @keyframes prHazardSlide {
          0% { background-position: 0 0; }
          100% { background-position: 56px 0; }
        }
        @keyframes prBossBannerIn {
          0% { opacity: 0; transform: scaleY(0.15) scaleX(1.18); }
          18% { opacity: 1; transform: scaleY(1.06) scaleX(1); }
          28% { opacity: 1; transform: scaleY(1) scaleX(1); }
          84% { opacity: 1; transform: scaleY(1) scaleX(1); }
          100% { opacity: 0; transform: scaleY(0.25) scaleX(1.06); }
        }
        @keyframes prBossCrimsonPulse {
          0%, 100% { opacity: 0.16; }
          50% { opacity: 0.42; }
        }
      `}</style>

      {/* Pulsing Crimson-Gold Screen Alert Vignette */}
      <div
        className="absolute inset-0"
        style={{
          animation: 'prBossCrimsonPulse 0.55s ease-in-out infinite',
          background: isOverdrive
            ? 'radial-gradient(ellipse at center, rgba(245,158,11,0.08) 38%, rgba(190,18,60,0.62) 100%)'
            : 'radial-gradient(ellipse at center, rgba(220,38,38,0.05) 42%, rgba(153,27,27,0.58) 100%)',
        }}
      />

      {/* Full-Width Dramatic Arcade Hazard Strip Banner */}
      <div
        className="w-full flex flex-col shadow-[0_0_50px_rgba(220,38,38,0.85)]"
        style={{
          animation: 'prBossBannerIn 2.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        }}>
        {/* Top Scrolling Yellow/Black Caution Tape */}
        <div
          className="w-full h-3 sm:h-4 border-y border-black"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, #facc15 0px, #facc15 14px, #09090b 14px, #09090b 28px)',
            backgroundSize: '56px 56px',
            animation: 'prHazardSlide 0.45s linear infinite',
          }}
        />

        {/* Core Boss Warning Plate */}
        <div
          className={`w-full py-3 sm:py-4 px-4 flex flex-col items-center justify-center text-center border-y-2 border-amber-300/90 ${
            isOverdrive
              ? 'bg-gradient-to-r from-[#2e0514]/94 via-[#9f1239]/96 to-[#2e0514]/94'
              : 'bg-gradient-to-r from-[#18050b]/94 via-[#7f1d1d]/96 to-[#18050b]/94'
          }`}>
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono font-black tracking-[0.28em] text-amber-300 animate-pulse">
            <span>⚠️</span>
            <span>
              {isOverdrive
                ? isEn
                  ? 'CRITICAL OVERDRIVE — PHASE 2'
                  : '緊急警戒レベルMAX — ボス第二形態'
                : isEn
                  ? 'WARNING !! BOSS APPROACHING !!'
                  : 'WARNING !! ボス出現アラート !!'}
            </span>
            <span>⚠️</span>
          </div>

          <div
            className="mt-1 text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)]"
            style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
            👑 {bossName}
          </div>

          <div className="mt-0.5 px-3 py-0.5 rounded-full bg-black/55 border border-amber-300/70 text-[10px] sm:text-xs font-extrabold text-amber-200">
            {bossRoleTitle}
          </div>
        </div>

        {/* Bottom Reverse-Scrolling Caution Tape */}
        <div
          className="w-full h-3 sm:h-4 border-y border-black"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, #facc15 0px, #facc15 14px, #09090b 14px, #09090b 28px)',
            backgroundSize: '56px 56px',
            animation: 'prHazardSlide 0.45s linear infinite reverse',
          }}
        />
      </div>
    </div>
  );
});
