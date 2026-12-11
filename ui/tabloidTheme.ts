/**
 * Milestone 3 / Sprint 3.1 — "Prison Tabloid" Unified Design System Tokens.
 *
 * Enforces the 5-color signature identity across Title, HUD, Stamps, Modals & Overlays:
 *   1. Midnight Navy   (#0d1021 / #15182e) — stealth noir base
 *   2. Newsprint Cream (#f6eedc)           — authentic morning tabloid paper
 *   3. Scoop Crimson   (#e11d48)           — headline stamps & alert urgency
 *   4. Neon Amber      (#f59e0b / #fbbf24) — sodium lamps & primary CTAs
 *   5. Romance Rose    (#f472b6)           — forbidden romance & charm cues
 */

export const TABLOID_TOKENS = {
  colors: {
    navyBg: '#0d1021',
    navyCard: '#15182e',
    cream: '#f6eedc',
    crimson: '#e11d48',
    amber: '#f59e0b',
    rose: '#f472b6',
  },
  fonts: {
    headline: "'Shippori Mincho', serif",
    ui: "'Zen Maru Gothic', sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  surfaces: {
    hudBar:
      'bg-[#0d1021]/92 backdrop-blur-md border-b border-amber-400/35 shadow-[0_4px_20px_rgba(0,0,0,0.45)]',
    modalCard:
      'bg-[#15182e]/95 backdrop-blur-md border-2 border-amber-400/75 rounded-2xl shadow-2xl',
    paperStamp:
      'bg-[#f6eedc] text-stone-950 border-2 border-stone-900 shadow-[0_6px_22px_rgba(0,0,0,0.5)]',
    pillBase:
      'rounded-lg border font-black whitespace-nowrap transition-all duration-150',
  },
  buttons: {
    primaryCta:
      'bg-gradient-to-r from-amber-400 via-amber-300 to-rose-400 hover:brightness-110 active:scale-[0.98] text-stone-950 border-2 border-[#f6eedc] font-black shadow-[0_6px_24px_rgba(245,158,11,0.42)]',
    secondaryCta:
      'bg-[#15182e]/90 hover:bg-[#1e2342] active:scale-[0.98] text-[#f6eedc] border border-amber-400/55 font-bold',
    hubCard:
      'bg-[#15182e]/90 hover:bg-[#1f2447] active:scale-[0.97] text-[#f6eedc] border border-amber-400/45 rounded-xl font-black transition-all',
  },
} as const;

export const TABLOID_ANIMATION_CSS = `
@keyframes prDanmaku {
  0% { transform: translateX(100vw); opacity: 0.98; }
  85% { opacity: 0.95; }
  100% { transform: translateX(-110%); opacity: 0; }
}
@keyframes prStampPop {
  0% { transform: translateX(-24px) scale(1.18) rotate(-3deg); opacity: 0; }
  55% { transform: translateX(0px) scale(0.96) rotate(-1deg); opacity: 1; }
  100% { transform: translateX(0px) scale(1) rotate(-1deg); opacity: 1; }
}
@keyframes prGuidePulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.45); }
  50% { box-shadow: 0 0 0 6px rgba(251, 191, 36, 0); }
}
@keyframes prPressSpinIn {
  0% { transform: scale(0.14) rotate(-540deg); opacity: 0; }
  65% { transform: scale(1.06) rotate(8deg); opacity: 1; }
  100% { transform: scale(1) rotate(-2deg); opacity: 1; }
}
@keyframes prStampSlam {
  0% { transform: scale(2.8) rotate(-24deg); opacity: 0; }
  70% { transform: scale(0.92) rotate(-10deg); opacity: 1; }
  100% { transform: scale(1) rotate(-12deg); opacity: 1; }
}
@keyframes prPaperShake {
  0%, 100% { transform: translate(0, 0) rotate(-2deg); }
  20% { transform: translate(-7px, 5px) rotate(-3deg); }
  45% { transform: translate(6px, -4px) rotate(-1deg); }
  70% { transform: translate(-4px, 3px) rotate(-2.5deg); }
}
@keyframes prNewspaperUnfold {
  0% { transform: perspective(1200px) rotateX(-16deg) scale(0.86) translateY(28px); opacity: 0; }
  62% { transform: perspective(1200px) rotateX(2deg) scale(1.015) translateY(-3px); opacity: 1; }
  100% { transform: perspective(1200px) rotateX(0deg) scale(1) translateY(0); opacity: 1; }
}
@keyframes prInkStampSlam {
  0% { transform: scale(2.4) rotate(-22deg); opacity: 0; }
  68% { transform: scale(0.92) rotate(-6deg); opacity: 1; }
  100% { transform: scale(1) rotate(-8deg); opacity: 1; }
}
@keyframes prStepSlideIn {
  0% { transform: translateX(26px) scale(0.97); opacity: 0; }
  100% { transform: translateX(0) scale(1); opacity: 1; }
}
`;
