/**
 * v8.0 — Reiwa Dopamine Presentation Layer (`ViralBuzzOverlay.tsx`)
 * 1. Real-Time SNS Viral Trend #1 Counter + Live Likes Ticker + Buzz Fever Gauge
 * 2. 0.45s Persona/Manga-Style "KIME-KOMA" Impact Cut-In Slash (Zero blocking!)
 * 3. Opening Screen Authentic 4-Camera Wall-Corner CCTV Scanline + Static Glitch Zapping HUD!
 */
import React from 'react';
import type {Lang} from '../types';
import {TABLOID_TOKENS} from '../ui/tabloidTheme';

export interface KimeKomaEvent {
  id: number;
  title: string;
  subtitle: string;
  badge: string;
  tone: 'romance' | 'bowling' | 'viral' | 'boss';
}

export const ViralBuzzPanel = React.memo(function ViralBuzzPanel({
  likes,
  trendTag,
  buzzMeter,
  feverTimer,
  shurabaChain,
  lang,
  showTouchControls,
}: {
  likes: number;
  trendTag: string;
  buzzMeter: number;
  feverTimer: number;
  shurabaChain: number;
  lang: Lang;
  showTouchControls: boolean;
}) {
  if (likes <= 0 && buzzMeter <= 0 && feverTimer <= 0) return null;
  const isEn = lang === 'en';
  const isFever = feverTimer > 0;
  const likesStr =
    likes >= 10000
      ? isEn
        ? `${(likes / 1000).toFixed(1)}K`
        : `${(likes / 10000).toFixed(1)}万`
      : likes.toLocaleString();

  return (
    <div
      className={`absolute ${
        showTouchControls
          ? 'top-12 right-2 max-w-[155px] [@media(max-height:430px)]:hidden'
          : 'bottom-4 right-4 w-[212px]'
      } z-20 pointer-events-none select-none flex flex-col gap-1`}>
      <div
        className={`rounded-xl border-2 px-2.5 py-1.5 backdrop-blur-md shadow-xl transition-all ${
          isFever
            ? 'bg-gradient-to-br from-rose-700/95 via-fuchsia-700/95 to-amber-500/95 border-yellow-200 shadow-[0_0_28px_rgba(244,63,94,0.85)] animate-pulse'
            : 'bg-[#0b0e1f]/82 border-pink-400/70'
        }`}>
        <div className="flex items-center justify-between gap-1 text-[9px] font-black tracking-wider">
          <span className={isFever ? 'text-yellow-100' : 'text-rose-400'}>
            {isFever
              ? isEn
                ? `🔥 BUZZ FEVER 2x (${Math.ceil(feverTimer)}s)`
                : `🔥 大炎上2倍 (${Math.ceil(feverTimer)}秒)`
              : isEn
                ? '🔥 TRENDING #1'
                : '🔥 SNSトレンド1位'}
          </span>
          {shurabaChain >= 2 && (
            <span className="px-1 py-0.2 rounded bg-amber-300 text-stone-950 font-mono text-[8px]">
              💔×{shurabaChain}
            </span>
          )}
        </div>
        <div className="text-[11px] sm:text-xs font-black text-white truncate leading-tight mt-0.5">
          {trendTag || (isEn ? '#PrisonRomance' : '#プリズンロマンス')}
        </div>
        <div className="flex items-center justify-between gap-1.5 mt-1">
          <span className="text-[10px] font-mono font-black text-pink-200 tabular-nums">
            ❤️ {likesStr}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-slate-950/85 border border-white/20 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                isFever
                  ? 'bg-gradient-to-r from-yellow-200 via-white to-pink-200'
                  : 'bg-gradient-to-r from-pink-500 via-rose-400 to-amber-300'
              }`}
              style={{width: `${Math.min(100, Math.round(isFever ? 100 : buzzMeter))}%`}}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * 0.55s Slanted Manga "KIME-KOMA" Cut-In Slash!
 * Fires on Love Triangles, Guard Bowling Strikes, Viral Fever & Boss Takedowns.
 */
export const KimeKomaSlashOverlay = React.memo(function KimeKomaSlashOverlay({
  event,
}: {
  event: KimeKomaEvent;
}) {
  const gradCls =
    event.tone === 'romance'
      ? 'from-pink-600/95 via-rose-500/95 to-fuchsia-600/95 border-pink-200'
      : event.tone === 'bowling'
        ? 'from-amber-500/95 via-orange-500/95 to-rose-600/95 border-yellow-200'
        : event.tone === 'viral'
          ? 'from-fuchsia-600/95 via-rose-600/95 to-amber-400/95 border-white'
          : 'from-red-700/95 via-rose-600/95 to-amber-500/95 border-amber-200';

  return (
    <div
      key={event.id}
      className="fixed inset-x-0 top-[20%] z-35 pointer-events-none select-none flex justify-center overflow-hidden">
      <style>{`
        @keyframes prKimeSlash {
          0% { opacity: 0; transform: translateX(-28%) skewX(-12deg) scale(0.92); }
          18% { opacity: 1; transform: translateX(0%) skewX(-12deg) scale(1.04); }
          78% { opacity: 1; transform: translateX(2%) skewX(-12deg) scale(1); }
          100% { opacity: 0; transform: translateX(22%) skewX(-12deg) scale(0.96); }
        }
      `}</style>
      <div
        style={{animation: 'prKimeSlash 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards'}}
        className={`px-6 sm:px-10 py-2 sm:py-2.5 border-y-4 shadow-[0_0_45px_rgba(244,63,94,0.85)] bg-gradient-to-r ${gradCls} flex items-center gap-3 max-w-[92vw]`}>
        <span className="px-2 py-0.5 rounded bg-stone-950 text-amber-300 text-xs sm:text-sm font-mono font-black shrink-0 shadow">
          {event.badge}
        </span>
        <div className="min-w-0">
          <div
            className="text-lg sm:text-2xl font-black text-white tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] truncate"
            style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
            {event.title}
          </div>
          <div className="text-[10px] sm:text-xs font-extrabold text-amber-100 truncate">
            {event.subtitle}
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * Opening Screen Authentic Wall-Corner 4-Channel CCTV Feed Overlay + Static Glitch Transition!
 */
export const OpeningCctvHud = React.memo(function OpeningCctvHud({
  camIndex,
  glitching,
  stageDisplayName,
  chosenStartStage,
  lang,
}: {
  camIndex: number;
  glitching: boolean;
  stageDisplayName: string;
  chosenStartStage: number;
  lang: Lang;
}) {
  const isEn = lang === 'en';
  const camLabels = isEn
    ? [
        'CAM-01 • CELLBLOCK CORNER',
        'CAM-02 • CAFETERIA OVERLOOK',
        'CAM-03 • EAST PATROL HALL',
        'CAM-04 • COURTYARD SECTOR',
      ]
    : [
        'CAM-01 • 独房棟・壁隅カメラ',
        'CAM-02 • 食堂フロア監視',
        'CAM-03 • 東側巡回コリドー',
        'CAM-04 • 中庭＆密会エリア',
      ];
  const label = camLabels[camIndex % camLabels.length];

  return (
    <div className="fixed inset-0 z-35 pointer-events-none select-none overflow-hidden">
      {/* Subtle CRT CCTV Scanlines across the live 3D surveillance feed */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(16,185,129,0.09) 0px, rgba(16,185,129,0.09) 1px, transparent 1px, transparent 4px)',
        }}
      />

      {/* Crisp Corner Surveillance Reticle Brackets on Right Showcase Side (Desktop/Tablet) */}
      <div className="hidden md:block absolute top-4 right-5 w-8 h-8 border-t-2 border-r-2 border-emerald-400/75" />
      <div className="hidden md:block absolute bottom-4 right-5 w-8 h-8 border-b-2 border-r-2 border-emerald-400/75" />

      {/* v9.0 Idea #10: Live DSLR / CCTV Autofocus Framing Reticle communicating the 3D Scoop-Camera Fantasy in 1s! */}
      <div className="hidden md:flex fixed right-[14%] top-[44%] -translate-y-1/2 w-44 h-36 border border-amber-300/45 rounded-lg items-center justify-center">
        <div className="absolute -top-0.5 -left-0.5 w-4 h-4 border-t-2 border-l-2 border-amber-300" />
        <div className="absolute -top-0.5 -right-0.5 w-4 h-4 border-t-2 border-r-2 border-amber-300" />
        <div className="absolute -bottom-0.5 -left-0.5 w-4 h-4 border-b-2 border-l-2 border-amber-300" />
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 border-b-2 border-r-2 border-amber-300" />
        <div className="w-8 h-8 rounded-full border border-emerald-300/55 flex items-center justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping" />
        </div>
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-slate-950/80 border border-amber-400/60 text-amber-200 text-[9px] font-mono font-black whitespace-nowrap shadow">
          📸 {isEn ? 'AF-C • [P] SCOOP READY' : 'AF-C • [P] 現場生激写スタンバイ'}
        </div>
      </div>

      {/* Top-Right Live Wall-Corner CCTV Channel & Telemetry Plate */}
      <div className="hidden md:flex flex-col items-end gap-1.5 fixed top-6 right-7 z-40">
        <div className="px-3 py-1 rounded-md bg-slate-950/85 backdrop-blur-md border border-emerald-400/80 text-emerald-300 text-[11px] font-mono font-black flex items-center gap-2 shadow-xl">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
          <span>REC ● {label}</span>
        </div>
        <div className="px-3 py-1 rounded-md bg-slate-950/78 backdrop-blur-md border border-amber-400/55 text-right shadow-xl">
          <div className="text-[10px] font-black text-amber-300">
            {isEn ? `NIGHT ${chosenStartStage}` : `第${chosenStartStage}夜`} •{' '}
            {stageDisplayName}
          </div>
          <div className="text-[9px] font-mono text-emerald-200/85">
            {isEn
              ? 'AUTO-ZAP 4x WALL CCTV • LIVE PRISON DRAMA'
              : '壁隅CCTV 4ch自動ザッピング中継中 • 恋と修羅場の現場'}
          </div>
        </div>
      </div>

      {/* Brief 160ms TV Static Glitch Burst on Camera Channel Zap! */}
      {glitching && (
        <div
          className="absolute inset-0 bg-emerald-200/20 backdrop-blur-[1px]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.42) 0px, rgba(0,0,0,0.45) 2px, rgba(16,185,129,0.28) 4px, transparent 6px)',
          }}
        />
      )}
    </div>
  );
});

/**
 * v8.4 Idea A — Instant Glossy Polaroid / Cheki Fly-In right after snapping a [P] photo!
 * Flies into the corner for 2.7s with real captured 3D image, crimson rank stamp & viral likes!
 */
export const InstantPolaroidFlyIn = React.memo(function InstantPolaroidFlyIn({
  photo,
  lang,
}: {
  photo: {
    id: string;
    dataUrl: string;
    headline: string;
    rank: string;
    score: number;
    rarity?: string;
    isMiracle?: boolean;
    scoreBreakdown?: string[];
    bestCompareText?: string;
  };
  lang: Lang;
}) {
  const isEn = lang === 'en';
  const estLikes = Math.max(2400, Math.round(photo.score * 38));
  return (
    <div
      key={photo.id}
      className="fixed bottom-16 right-4 sm:right-6 z-40 pointer-events-none select-none [@media(max-height:430px)]:hidden">
      <style>{`
        @keyframes prPolaroidFly {
          0% { opacity: 0; transform: translate(35%, 40%) scale(1.32) rotate(16deg); }
          18% { opacity: 1; transform: translate(0, 0) scale(1.02) rotate(-5deg); }
          84% { opacity: 1; transform: translate(0, -4px) scale(1) rotate(-4deg); }
          100% { opacity: 0; transform: translate(24%, -18%) scale(0.84) rotate(8deg); }
        }
      `}</style>
      <div
        style={{animation: 'prPolaroidFly 2.9s cubic-bezier(0.22, 1, 0.36, 1) forwards'}}
        className={`w-44 sm:w-52 p-2 pb-2.5 rounded-sm border-2 shadow-[0_18px_48px_rgba(0,0,0,0.72)] ${
          photo.isMiracle
            ? 'bg-gradient-to-b from-amber-100 via-yellow-50 to-rose-50 text-stone-950 border-amber-400 ring-2 ring-amber-300 shadow-[0_0_32px_rgba(250,204,21,0.85)]'
            : 'bg-[#fdfaf3] text-stone-950 border-stone-900'
        }`}>
        <div className="relative w-full aspect-[4/3] bg-stone-950 overflow-hidden border border-stone-800">
          <img
            src={photo.dataUrl}
            alt={photo.headline}
            className="w-full h-full object-cover block"
          />
          {photo.rarity && photo.rarity !== 'N' && (
            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-stone-950/90 text-amber-300 border border-amber-300 text-[9px] font-black shadow">
              {photo.rarity}
            </span>
          )}
          <span
            className={`absolute top-1 right-1 px-1.5 py-0.5 rounded border border-white text-[10px] font-black shadow -rotate-6 ${
              photo.isMiracle
                ? 'bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-500 text-stone-950'
                : 'bg-rose-600 text-amber-200'
            }`}>
            {photo.isMiracle ? '👑MIRACLE S+' : photo.rank}
          </span>
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px] font-black">
          <span className="text-rose-600 truncate">
            ❤️ +{estLikes.toLocaleString()}
          </span>
          <span className="px-1 py-0.2 rounded bg-stone-900 text-amber-300 font-mono text-[9px] shrink-0">
            +{photo.score}pt
          </span>
        </div>
        {/* v9.1 Idea #1: Best-Shot Delta Comparison Strip */}
        {photo.bestCompareText && (
          <div className="mt-1 px-1.5 py-0.5 rounded bg-amber-300/90 text-stone-950 text-[9px] font-black truncate text-center">
            {photo.bestCompareText}
          </div>
        )}
        {/* v8.8 Idea #3: Instant 3-Line Score Breakdown (Face / Rarity / Filter / Vantage!) */}
        {photo.scoreBreakdown && photo.scoreBreakdown.length > 0 ? (
          <div className="mt-1 space-y-0.5 border-t border-stone-300 pt-1">
            {photo.scoreBreakdown.slice(0, 3).map((line, i) => (
              <div
                key={i}
                className="text-[9px] font-extrabold text-stone-800 truncate leading-tight">
                • {line}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[9px] font-extrabold text-stone-700 truncate mt-0.5">
            {isEn ? '📸 INSTANT FRONT PAGE!' : '📸 撮って出し号外チェキ!!'}
          </div>
        )}
      </div>
    </div>
  );
});

/**
 * v8.4 Idea C — 0.26s Crisp Radial Comic Speedlines Flash on Big Hits / Love Snipes / KOs!
 * Zero pointer blocking, ultra-lightweight pure SVG perimeter burst.
 */
export const MangaSpeedlineFlash = React.memo(function MangaSpeedlineFlash({
  id,
  tone,
}: {
  id: number;
  tone: 'romance' | 'ambush' | 'viral';
}) {
  const strokeCol =
    tone === 'romance'
      ? '#fbcfe8'
      : tone === 'viral'
        ? '#fde047'
        : '#ffffff';
  return (
    <div
      key={id}
      className="fixed inset-0 z-30 pointer-events-none select-none overflow-hidden">
      <style>{`
        @keyframes prSpeedFlash {
          0% { opacity: 0.92; transform: scale(1.08); }
          100% { opacity: 0; transform: scale(1.0); }
        }
      `}</style>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full"
        style={{animation: 'prSpeedFlash 0.28s ease-out forwards'}}>
        {Array.from({length: 28}, (_, i) => {
          const ang = (i / 28) * Math.PI * 2;
          const x1 = 50 + Math.cos(ang) * 34;
          const y1 = 50 + Math.sin(ang) * 34;
          const x2 = 50 + Math.cos(ang) * 74;
          const y2 = 50 + Math.sin(ang) * 74;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={strokeCol}
              strokeWidth={i % 3 === 0 ? 0.75 : 0.38}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    </div>
  );
});

/**
 * v8.5 Idea #2 — Off-Screen Chaos Live CCTV "Field Wipe" PiP Toast!
 * Pops cleanly at top-right whenever a player-triggered drama, bowling strike, or electric puddle hits afar!
 */
export interface LiveWipeEvent {
  id: number;
  camLabel: string;
  caption: string;
  tone: 'romance' | 'bowling' | 'electric' | 'gold';
}

export const LiveWipePipToast = React.memo(function LiveWipePipToast({
  event,
}: {
  event: LiveWipeEvent;
}) {
  const borderCls =
    event.tone === 'gold'
      ? 'border-amber-300 bg-gradient-to-br from-amber-950/95 via-rose-950/95 to-stone-950/95 shadow-[0_0_28px_rgba(250,204,21,0.7)]'
      : event.tone === 'romance'
        ? 'border-pink-400 bg-[#1a0b1d]/92'
        : event.tone === 'electric'
          ? 'border-cyan-300 bg-[#071826]/92'
          : 'border-amber-400 bg-[#1e1307]/92';
  return (
    <div
      key={event.id}
      style={{animation: 'prStampPop 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards'}}
      className={`fixed top-14 right-3 z-30 w-56 sm:w-64 rounded-xl border-2 p-2 shadow-2xl pointer-events-none select-none backdrop-blur-md [@media(max-height:430px)]:hidden ${borderCls}`}>
      <div className="flex items-center justify-between gap-1 text-[9px] font-mono font-black text-emerald-300">
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          <span>{event.camLabel}</span>
        </span>
        <span className="text-amber-300">PiP</span>
      </div>
      <div className="mt-1 text-[11px] font-black text-white leading-snug">
        {event.caption}
      </div>
    </div>
  );
});
