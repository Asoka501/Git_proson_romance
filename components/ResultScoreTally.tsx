/**
 * Commercial Polish #3 — Dopamine Result Screen Animated Score Count-Up,
 * Slamming Red Editorial Rank Stamp & "Next Rank Gap" Motivation Bar (`v7.37`).
 * Isolated component so the 0.75s count-up animation never re-renders `App.tsx`!
 */
import {Trophy} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import type {Lang} from '../types';
import {gameAudio} from '../utils/helper';

function computeResultGrade(
  score: number,
  target: number,
  lang: Lang,
): {
  grade: 'SSS' | 'S' | 'A' | 'B';
  nextLabel: string;
  gapPts: number;
  stampBg: string;
} {
  const sssThresh = Math.max(1200, Math.round(target * 2.1));
  const sThresh = Math.max(850, Math.round(target * 1.45));
  const aThresh = Math.max(550, Math.round(target * 1.05));
  if (score >= sssThresh) {
    return {
      grade: 'SSS',
      nextLabel: lang === 'en' ? 'MAX LEGEND GRADE!!' : '最高評価・伝説の一面独占!!',
      gapPts: 0,
      stampBg: 'bg-gradient-to-br from-amber-300 via-yellow-400 to-rose-500 text-stone-950 border-white',
    };
  }
  if (score >= sThresh) {
    return {
      grade: 'S',
      nextLabel: 'SSS',
      gapPts: sssThresh - score,
      stampBg: 'bg-rose-600 text-amber-100 border-amber-300',
    };
  }
  if (score >= aThresh) {
    return {
      grade: 'A',
      nextLabel: 'S',
      gapPts: sThresh - score,
      stampBg: 'bg-amber-500 text-stone-950 border-white',
    };
  }
  return {
    grade: 'B',
    nextLabel: 'A',
    gapPts: aThresh - score,
    stampBg: 'bg-sky-600 text-white border-sky-200',
  };
}

export const ResultScoreTally = React.memo(function ResultScoreTally({
  score,
  targetScoop,
  alignLabel,
  coupleCount,
  triangleCount,
  rightStatText,
  lang,
}: {
  score: number;
  targetScoop: number;
  alignLabel: string;
  coupleCount: number;
  triangleCount: number;
  rightStatText?: string;
  lang: Lang;
}) {
  const [displayScore, setDisplayScore] = useState(0);
  const [stamped, setStamped] = useState(false);

  useEffect(() => {
    setDisplayScore(0);
    setStamped(false);
    const durationMs = 740;
    const start = performance.now();
    let lastTick = 0;
    let rafId = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayScore(Math.round(score * eased));
      if (p < 1 && now - lastTick >= 68) {
        lastTick = now;
        gameAudio.playScoreTick(p);
      }
      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayScore(score);
        setStamped(true);
        gameAudio.playStampThud();
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [score]);

  const gradeInfo = computeResultGrade(score, targetScoop, lang);
  const isEn = lang === 'en';

  return (
    <div className="w-full space-y-1">
      <div className="w-full flex items-center justify-between gap-2 bg-stone-900 text-amber-300 rounded-xl py-2 px-3 shadow-inner relative overflow-hidden">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy size={18} className="text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-black tabular-nums leading-none text-amber-200">
              {displayScore.toLocaleString()} pt
            </div>
            <div className="text-[10px] font-bold text-slate-300 flex items-center gap-2 mt-0.5">
              <span>{alignLabel}</span>
              <span>♥{coupleCount}</span>
              <span>💔{triangleCount}</span>
              {rightStatText && <span>{rightStatText}</span>}
            </div>
          </div>
        </div>
        {/* Giant Slamming Editorial Rank Stamp */}
        <div
          className={`shrink-0 px-2.5 py-1 rounded-lg border-2 font-black text-base sm:text-lg tracking-wider shadow-lg transition-all duration-200 ${gradeInfo.stampBg} ${
            stamped
              ? 'opacity-100 scale-100 -rotate-6'
              : 'opacity-0 scale-150 rotate-12'
          }`}>
          {gradeInfo.grade}
        </div>
      </div>

      {/* "So Close! Next Rank Gap" Replayability Hook */}
      {stamped && (
        <div className="w-full text-center text-[10px] font-black">
          {gradeInfo.gapPts > 0 ? (
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-600/15 border border-rose-500/40 text-rose-700">
              {isEn
                ? `🔥 Only +${gradeInfo.gapPts}pt away from [${gradeInfo.nextLabel}] Rank!`
                : `🔥 次の [${gradeInfo.nextLabel}] ランクまで あと +${gradeInfo.gapPts}pt!!`}
            </span>
          ) : (
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-500/60 text-amber-800">
              👑 {gradeInfo.nextLabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
});
