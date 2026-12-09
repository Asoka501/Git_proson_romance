/**
 * Milestone 5 / Sprint 5.2 — Theatrical Rotary Printing Press Clear Climax Sequence!
 *
 * Fires right as the player clears a Night / Victory:
 *   Beat 1 (0–200ms):  Crisp Camera Shutter Flash!
 *   Beat 2 (200–920ms): Spinning Morning Tabloid Edition rockets out of the rotary press
 *                      with rolling press SFX & flying paper confetti!
 *   Beat 3 (920–1450ms): Giant Crimson Editorial Stamp ("EXTRA!!" / "FRONT PAGE!!")
 *                      slams onto the paper with physical impact screen-shake before
 *                      revealing the interactive Morning Newspaper Result!
 * Tap / Click anywhere to skip instantly.
 */
import React, {useEffect, useState} from 'react';
import type {Lang} from '../types';
import {TABLOID_TOKENS} from '../ui/tabloidTheme';
import {gameAudio} from '../utils/helper';

export const PressClimaxOverlay = React.memo(function PressClimaxOverlay({
  active,
  isVictory,
  headline,
  stageName,
  score,
  lang,
  previewPhotoUrl,
  onComplete,
}: {
  active: boolean;
  isVictory: boolean;
  headline: string;
  stageName: string;
  score: number;
  lang: Lang;
  previewPhotoUrl?: string;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<'flash' | 'spin' | 'stamp'>('flash');
  const isEn = lang === 'en';

  useEffect(() => {
    if (!active) return;
    setPhase('flash');
    gameAudio.playCameraShutter();

    const t1 = window.setTimeout(() => {
      setPhase('spin');
      gameAudio.playRotaryPressRoll();
    }, 180);

    const t2 = window.setTimeout(() => {
      setPhase('stamp');
      gameAudio.playHeadlineStampSlam();
    }, 900);

    const t3 = window.setTimeout(() => {
      onComplete();
    }, 1680);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div
      onClick={onComplete}
      className="fixed inset-0 z-50 bg-[#0d1021]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-hidden cursor-pointer select-none">
      {/* Beat 1: Crisp Shutter Flash */}
      {phase === 'flash' && (
        <div className="absolute inset-0 bg-white/95 animate-pulse" />
      )}

      {/* Radial Golden Speedlines Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          background:
            'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.28) 0deg 10deg, transparent 10deg 20deg)',
        }}
      />

      {/* Spinning Tabloid Edition Sheet Flying Out of the Rotary Press! */}
      <div
        style={{
          animation:
            phase === 'stamp'
              ? 'prPaperShake 0.34s ease-out'
              : 'prPressSpinIn 0.72s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
        className="relative w-full max-w-sm bg-[#f6eedc] text-stone-950 border-4 border-stone-950 rounded-xl p-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)] flex flex-col items-center gap-2">
        <div className="w-full border-y-2 border-stone-900 py-1 flex items-center justify-between text-[10px] font-black tracking-widest">
          <span>
            {isEn ? 'PRISON ROMANCE DAILY' : 'プリズンロマンス朝刊'}
          </span>
          <span className="text-rose-700">{stageName}</span>
        </div>

        <h2
          className="text-lg sm:text-xl font-black text-center leading-tight line-clamp-2"
          style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
          {headline}
        </h2>

        {previewPhotoUrl ? (
          <img
            src={previewPhotoUrl}
            alt="Scoop Preview"
            className="w-full h-36 object-cover rounded border-2 border-stone-900"
          />
        ) : (
          <div className="w-full h-32 rounded border-2 border-stone-900 bg-gradient-to-br from-rose-950 via-slate-900 to-amber-950 flex flex-col items-center justify-center gap-1">
            <span className="text-4xl">🗞️✨</span>
            <span className="text-xs font-black text-amber-300">
              {score.toLocaleString()} pt
            </span>
          </div>
        )}

        <div className="w-full flex items-center justify-between text-[11px] font-mono font-black border-t border-stone-800/40 pt-1">
          <span>{isEn ? 'HOT OFF THE PRESS!!' : '輪転機フル稼働印刷完了!!'}</span>
          <span className="text-rose-700">{score.toLocaleString()}pt</span>
        </div>

        {/* Beat 3: Heavy Impact Crimson Editorial Stamp Slam! */}
        {phase === 'stamp' && (
          <div
            style={{
              animation: 'prStampSlam 0.24s cubic-bezier(0.22, 1, 0.36, 1) forwards',
            }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-5 py-2.5 rounded-xl bg-rose-600/95 text-[#f6eedc] border-4 border-amber-300 shadow-[0_12px_32px_rgba(225,29,72,0.75)] -rotate-12 text-center">
              <div className="text-2xl sm:text-3xl font-black tracking-widest leading-none">
                {isVictory
                  ? isEn
                    ? 'FRONT PAGE!!'
                    : '一面独占!!'
                  : isEn
                    ? 'EXTRA!!'
                    : '号外発刊!!'}
              </div>
              <div className="text-[10px] font-mono font-black text-amber-200 mt-0.5">
                PRESS APPROVED ★
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="absolute bottom-5 text-[11px] font-bold text-amber-200/80">
        {isEn ? 'Tap anywhere to skip' : 'タップでスキップ'}
      </div>
    </div>
  );
});
