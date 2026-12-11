/**
 * v8.3 — Designer-Grade Illustrated Archive Visual Components (`ArchiveVisuals.tsx`):
 *   1. `ScoopCardArtThumb` — Visual comic-panel mini artwork for every 60-card Album tile!
 *   2. `CastMugshotPortrait` — Stylized illustrated prison mugshot SVG portrait for every Cast Member!
 *   3. `BlackMarketShopPanel` — Atmospheric Underground Smuggler Shop with category tabs, level pips & before/after deltas!
 *   4. `LuxuryTrophyPanel` — Obsidian & Champagne-Gold Luxury Achievements Showcase with mastery ring & filter pills!
 * Zero WebGL overhead — pure crisp SVG + Tailwind so performance stays 60fps lightweight!
 */
import React, {useMemo, useState} from 'react';
import {
  ACHIEVEMENTS,
  SEASON_TRACK,
  SHOP_UPGRADES,
  getMasteryTier,
  type CastProfileMeta,
  type ShopUpgradeMeta,
} from '../scoopAlbum';
import type {
  AchievementId,
  Lang,
  ScoopCardId,
  ScoopRarity,
  UpgradeId,
  UpgradeLevels,
} from '../types';
import {gameAudio} from '../utils/helper';

// =========================================================================
// 1. ILLUSTRATED SCOOP CARD MINI-THUMBNAIL (Replaces Plain Text Album Tiles)
// =========================================================================
export const ScoopCardArtThumb = React.memo(function ScoopCardArtThumb({
  cardId,
  rarity,
  bgA,
  bgB,
  accent,
  unlocked,
  foil,
}: {
  cardId: ScoopCardId;
  rarity: ScoopRarity;
  bgA: string;
  bgB: string;
  accent: string;
  unlocked: boolean;
  foil: boolean;
}) {
  // Classify visual motif directly from cardId for rich instant recognition
  const motif: 'love' | 'boss' | 'banana' | 'camera' | 'escape' | 'animal' =
    cardId.includes('love') ||
    cardId.includes('rendezvous') ||
    cardId.includes('romance') ||
    cardId.includes('kiss') ||
    cardId.includes('bubble') ||
    cardId.includes('fan_club') ||
    cardId.includes('megaphone')
      ? 'love'
      : cardId.includes('director') ||
          cardId.includes('boss') ||
          cardId.includes('inspector') ||
          cardId.includes('justice')
        ? 'boss'
        : cardId.includes('banana') ||
            cardId.includes('wax') ||
            cardId.includes('whoopee') ||
            cardId.includes('disco') ||
            cardId.includes('musical') ||
            cardId.includes('brawl') ||
            cardId.includes('firecracker')
          ? 'banana'
          : cardId.includes('cat') ||
              cardId.includes('k9') ||
              cardId.includes('panda') ||
              cardId.includes('chicken')
            ? 'animal'
            : cardId.includes('escape') ||
                cardId.includes('shuttle') ||
                cardId.includes('lunar') ||
                cardId.includes('sub') ||
                cardId.includes('express') ||
                cardId.includes('grapple') ||
                cardId.includes('cloak')
              ? 'escape'
              : 'camera';

  if (!unlocked) {
    return (
      <div className="w-full h-14 rounded-md bg-slate-950 border border-slate-800 relative overflow-hidden flex items-center justify-center">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(-45deg, #334155 0px, #334155 4px, transparent 4px, transparent 10px)',
          }}
        />
        <span className="relative text-lg opacity-55">🔒</span>
      </div>
    );
  }

  return (
    <div
      className="w-full h-14 rounded-md relative overflow-hidden border border-white/25"
      style={{background: `linear-gradient(135deg, ${bgA} 0%, ${bgB} 100%)`}}>
      {/* Halftone / Comic Speedline Backdrop SVG */}
      <svg viewBox="0 0 120 56" className="w-full h-full block">
        {/* Dramatic comic rays */}
        <g opacity="0.22" stroke={accent} strokeWidth="2">
          <line x1="60" y1="28" x2="0" y2="0" />
          <line x1="60" y1="28" x2="36" y2="0" />
          <line x1="60" y1="28" x2="84" y2="0" />
          <line x1="60" y1="28" x2="120" y2="0" />
          <line x1="60" y1="28" x2="0" y2="56" />
          <line x1="60" y1="28" x2="120" y2="56" />
        </g>
        {/* Subtle prison silhouette bars */}
        <g opacity="0.18" fill="#020617">
          <rect x="14" y="0" width="3" height="56" />
          <rect x="103" y="0" width="3" height="56" />
        </g>

        {motif === 'love' && (
          <g>
            <circle cx="42" cy="30" r="11" fill="#0f172a" opacity="0.78" />
            <circle cx="78" cy="30" r="11" fill="#0f172a" opacity="0.78" />
            <path
              d="M60 39 C48 30 44 21 51 16 C55 13 59 17 60 20 C61 17 65 13 69 16 C76 21 72 30 60 39 Z"
              fill="#fb7185"
              stroke="#fff1f2"
              strokeWidth="2"
            />
            <circle cx="28" cy="14" r="3" fill="#fef08a" />
            <circle cx="94" cy="16" r="2.5" fill="#fbcfe8" />
          </g>
        )}
        {motif === 'boss' && (
          <g>
            <polygon
              points="36,38 42,16 52,26 60,11 68,26 78,16 84,38"
              fill="#facc15"
              stroke="#451a03"
              strokeWidth="2"
            />
            <rect x="36" y="38" width="48" height="7" rx="2" fill="#be123c" />
            <circle cx="60" cy="24" r="3" fill="#fff1f2" />
          </g>
        )}
        {motif === 'banana' && (
          <g>
            <path
              d="M36 38 Q60 12 88 30 Q68 38 36 38 Z"
              fill="#facc15"
              stroke="#713f12"
              strokeWidth="2"
            />
            <polygon points="82,12 86,20 94,16 88,24 95,28 85,28 82,34 79,26 72,22 80,19" fill="#fb7185" />
          </g>
        )}
        {motif === 'animal' && (
          <g>
            <polygon points="42,22 46,10 54,19" fill="#fed7aa" />
            <polygon points="78,22 74,10 66,19" fill="#fed7aa" />
            <circle cx="60" cy="30" r="15" fill="#fff7ed" stroke="#9a3412" strokeWidth="2" />
            <circle cx="54" cy="28" r="2.2" fill="#0f172a" />
            <circle cx="66" cy="28" r="2.2" fill="#0f172a" />
            <path d="M56 35 Q60 39 64 35" fill="none" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {motif === 'escape' && (
          <g>
            <circle cx="60" cy="28" r="17" fill="#fef08a" opacity="0.25" />
            <polygon points="34,36 86,18 68,42 58,31" fill="#38bdf8" stroke="#f8fafc" strokeWidth="2" />
            <circle cx="90" cy="14" r="4" fill="#fde047" />
          </g>
        )}
        {motif === 'camera' && (
          <g>
            <rect x="34" y="17" width="52" height="28" rx="6" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2" />
            <rect x="48" y="11" width="24" height="7" rx="2" fill="#facc15" />
            <circle cx="60" cy="31" r="9" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
            <circle cx="57" cy="28" r="2.5" fill="#ffffff" />
          </g>
        )}
      </svg>

      {/* Gold Foil Diagonal Shimmer */}
      {(foil || rarity === 'UR') && (
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background:
              'linear-gradient(125deg, transparent 22%, rgba(254,240,138,0.85) 48%, transparent 72%)',
          }}
        />
      )}
    </div>
  );
});

// =========================================================================
// 2. ILLUSTRATED PRISON MUGSHOT PORTRAIT FOR CAST ENCYCLOPEDIA
// =========================================================================
const CAST_VISUAL_PALETTE: Record<
  string,
  {bg: string; hair: string; suit: string; skin: string; hat: 'crown' | 'cap' | 'band' | 'hood' | 'glasses' | 'animal' | 'none'}
> = {
  director: {bg: '#4c0519', hair: '#9a3412', suit: '#f8fafc', skin: '#fde5ce', hat: 'crown'},
  warden: {bg: '#172554', hair: '#1e1b4b', suit: '#1e3a8a', skin: '#f5cfa0', hat: 'cap'},
  guard: {bg: '#0f172a', hair: '#334155', suit: '#1d4ed8', skin: '#f5cfa0', hat: 'cap'},
  boss_inmate: {bg: '#431407', hair: '#18181b', suit: '#ea580c', skin: '#d9a173', hat: 'band'},
  informant: {bg: '#2e1065', hair: '#6b21a8', suit: '#7c3aed', skin: '#fde2c4', hat: 'glasses'},
  rival_paparazzi: {bg: '#064e3b', hair: '#0f172a', suit: '#10b981', skin: '#f5cfa0', hat: 'glasses'},
  k9: {bg: '#451a03', hair: '#78350f', suit: '#b45309', skin: '#d97706', hat: 'animal'},
  mascot_cat: {bg: '#431407', hair: '#fb923c', suit: '#fdba74', skin: '#ffedd5', hat: 'animal'},
  wild_chicken: {bg: '#422006', hair: '#fef08a', suit: '#fef3c7', skin: '#fde047', hat: 'animal'},
  royal_horse: {bg: '#1e293b', hair: '#f8fafc', suit: '#cbd5e1', skin: '#f1f5f9', hat: 'animal'},
  nap_panda: {bg: '#064e3b', hair: '#09090b', suit: '#f8fafc', skin: '#ffffff', hat: 'animal'},
  pigeon_poppo: {bg: '#0c4a6e', hair: '#94a3b8', suit: '#e2e8f0', skin: '#f8fafc', hat: 'animal'},
  inspector_boss: {bg: '#3b0764', hair: '#312e81', suit: '#0f172a', skin: '#fde5ce', hat: 'crown'},
  clean_bot: {bg: '#083344', hair: '#06b6d4', suit: '#334155', skin: '#67e8f9', hat: 'glasses'},
  nurse_yuki: {bg: '#500724', hair: '#f472b6', suit: '#fff1f2', skin: '#fde2c4', hat: 'cap'},
  officer_erina: {bg: '#1e1b4b', hair: '#a855f7', suit: '#2563eb', skin: '#fde2c4', hat: 'cap'},
};

export const CastMugshotPortrait = React.memo(function CastMugshotPortrait({
  profile,
}: {
  profile: CastProfileMeta;
}) {
  const pal = CAST_VISUAL_PALETTE[profile.key] ?? {
    bg: '#1e1b4b',
    hair: '#312e81',
    suit: '#4f46e5',
    skin: '#fde0c3',
    hat: 'none' as const,
  };
  return (
    <div
      className="w-16 h-20 rounded-xl border-2 border-amber-400/70 overflow-hidden shrink-0 relative shadow-md"
      style={{backgroundColor: pal.bg}}>
      <svg viewBox="0 0 64 80" className="w-full h-full block">
        {/* Authentic Prison Mugshot Height Chart Lines */}
        <g stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1">
          <line x1="0" y1="16" x2="64" y2="16" />
          <line x1="0" y1="30" x2="64" y2="30" />
          <line x1="0" y1="44" x2="64" y2="44" />
          <line x1="0" y1="58" x2="64" y2="58" />
        </g>
        {/* Shoulders / Uniform */}
        <path
          d="M10 80 C10 58 20 52 32 52 C44 52 54 58 54 80 Z"
          fill={pal.suit}
          stroke="#09090b"
          strokeWidth="2"
        />
        {/* Tie / Lapel Accent */}
        <polygon points="32,54 27,66 32,76 37,66" fill="#facc15" opacity="0.85" />

        {pal.hat === 'animal' ? (
          <g>
            <polygon points="18,30 16,14 29,23" fill={pal.hair} stroke="#09090b" strokeWidth="1.5" />
            <polygon points="46,30 48,14 35,23" fill={pal.hair} stroke="#09090b" strokeWidth="1.5" />
            <circle cx="32" cy="36" r="16" fill={pal.skin} stroke="#09090b" strokeWidth="2" />
            <circle cx="26" cy="34" r="2.5" fill="#09090b" />
            <circle cx="38" cy="34" r="2.5" fill="#09090b" />
            <ellipse cx="32" cy="41" rx="4" ry="2.6" fill="#f43f5e" />
          </g>
        ) : (
          <g>
            {/* Hair Back Silhouette */}
            <circle cx="32" cy="32" r="16.5" fill={pal.hair} />
            {/* Face */}
            <circle cx="32" cy="35" r="13.5" fill={pal.skin} stroke="#09090b" strokeWidth="1.8" />
            {/* Hair Bangs */}
            <path d="M18 32 Q24 19 32 21 Q40 19 46 32 Q38 25 32 27 Q26 25 18 32 Z" fill={pal.hair} />
            {/* Expressive Eyes + Blush */}
            <circle cx="27" cy="35" r="2" fill="#09090b" />
            <circle cx="37" cy="35" r="2" fill="#09090b" />
            <circle cx="23.5" cy="39" r="2.4" fill="#fb7185" opacity="0.55" />
            <circle cx="40.5" cy="39" r="2.4" fill="#fb7185" opacity="0.55" />
            <path d="M29 42 Q32 45 35 42" fill="none" stroke="#9f1239" strokeWidth="1.6" strokeLinecap="round" />

            {pal.hat === 'crown' && (
              <polygon
                points="19,21 23,9 32,16 41,9 45,21"
                fill="#facc15"
                stroke="#713f12"
                strokeWidth="1.6"
              />
            )}
            {pal.hat === 'cap' && (
              <g>
                <rect x="18" y="13" width="28" height="9" rx="3" fill="#0f172a" stroke="#facc15" strokeWidth="1.4" />
                <rect x="14" y="20" width="36" height="3.5" rx="1.5" fill="#09090b" />
                <circle cx="32" cy="17" r="2.2" fill="#facc15" />
              </g>
            )}
            {pal.hat === 'band' && (
              <rect x="18" y="21" width="28" height="4.5" rx="1.5" fill="#dc2626" />
            )}
            {pal.hat === 'glasses' && (
              <g>
                <rect x="21" y="31" width="10" height="6.5" rx="2" fill="#09090b" stroke="#38bdf8" strokeWidth="1.2" />
                <rect x="33" y="31" width="10" height="6.5" rx="2" fill="#09090b" stroke="#38bdf8" strokeWidth="1.2" />
                <line x1="31" y1="34" x2="33" y2="34" stroke="#38bdf8" strokeWidth="1.2" />
              </g>
            )}
          </g>
        )}

        {/* Bottom Mugshot Slate Placard */}
        <rect x="8" y="65" width="48" height="12" rx="2" fill="#09090b" stroke="#facc15" strokeWidth="1" />
        <text x="32" y="74" textAnchor="middle" fill="#fde047" fontSize="8" fontWeight="900" fontFamily="monospace">
          #{profile.key.slice(0, 6).toUpperCase()}
        </text>
      </svg>
      <span className="absolute top-1 right-1 text-xs leading-none drop-shadow">
        {profile.icon}
      </span>
    </div>
  );
});

// =========================================================================
// 3. ATMOSPHERIC UNDERGROUND BLACK MARKET SHOP PANEL (Tabbed, Zero-Bloat!)
// =========================================================================
const CORE_UPGRADE_IDS: UpgradeId[] = [
  'sneak_shoes',
  'pro_camera',
  'sweet_aroma',
  'rose_starter',
  'decoy_mannequin',
  'wax_bucket',
  'smoke_perfume',
];

function getUpgradeDeltaPreview(up: ShopUpgradeMeta, lv: number, isEn: boolean): string {
  if (up.id === 'sneak_shoes') {
    return isEn
      ? `Sneak Speed +${lv * 12}% → +${(lv + 1) * 12}%`
      : `忍び足速度 +${lv * 12}% → +${(lv + 1) * 12}%`;
  }
  if (up.id === 'pro_camera') {
    return isEn
      ? `Snap Bonus +${lv * 10}% → +${(lv + 1) * 10}%`
      : `激写得点 +${lv * 10}% → +${(lv + 1) * 10}%`;
  }
  if (up.id === 'sweet_aroma') {
    return isEn
      ? `Romance +${lv * 3}s → +${(lv + 1) * 3}s`
      : `恋文持続 +${lv * 3}秒 → +${(lv + 1) * 3}秒`;
  }
  return isEn
    ? `Start Stock ${lv} → ${lv + 1}`
    : `初期所持数 ${lv} → ${lv + 1}`;
}

export const BlackMarketShopPanel = React.memo(function BlackMarketShopPanel({
  lang,
  scoopBank,
  pressStars,
  upgrades,
  gadgetMastery,
  onBuyUpgrade,
  onExchangeStarToPt,
  onExchangePtToStar,
  onOpenSponsor,
  onCraftPack,
  onOpenStyleTab,
}: {
  lang: Lang;
  scoopBank: number;
  pressStars: number;
  upgrades: UpgradeLevels;
  gadgetMastery: Record<string, number>;
  onBuyUpgrade: (id: UpgradeId) => void;
  onExchangeStarToPt: () => void;
  onExchangePtToStar: () => void;
  onOpenSponsor: () => void;
  onCraftPack: (packId: 'love_party' | 'disco_prank' | 'phantom_pro', cost: number) => void;
  onOpenStyleTab: () => void;
}) {
  const isEn = lang === 'en';
  const [shopTab, setShopTab] = useState<'core' | 'gadgets' | 'craft'>('core');
  const [keeperLine, setKeeperLine] = useState<string>(
    isEn
      ? '“Psst… keep it quiet from the Director. Pick your contraband gear!”'
      : '「へっへっ…所長には内緒だぜ？ 極上の裏ギア、揃えてあるよ…」',
  );

  const coreList = useMemo(
    () => SHOP_UPGRADES.filter((u) => CORE_UPGRADE_IDS.includes(u.id)),
    [],
  );
  const gadgetList = useMemo(
    () => SHOP_UPGRADES.filter((u) => !CORE_UPGRADE_IDS.includes(u.id)),
    [],
  );

  const triggerBuy = (up: ShopUpgradeMeta) => {
    const lv = upgrades[up.id];
    const cost = up.baseCost * (lv + 1);
    if (lv >= up.maxLevel) return;
    if (scoopBank < cost) {
      gameAudio.playErrorBuzz();
      setKeeperLine(
        isEn
          ? `“Short on Scoop Pt! Need ${cost - scoopBank}pt more—go spark a scandal!”`
          : `「おっと資金不足だぜ！あと ${cost - scoopBank}pt 稼いで出直しな！」`,
      );
      return;
    }
    onBuyUpgrade(up.id);
    setKeeperLine(
      isEn
        ? `“Pleasure doing business! ${up.nameEn} upgraded to Lv.${lv + 1}!”`
        : `「まいどあり!!『${up.nameJa}』を Lv.${lv + 1} に改造しといたぜ!!」`,
    );
  };

  const renderUpgradeCards = (list: ShopUpgradeMeta[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {list.map((up) => {
        const lv = upgrades[up.id];
        const isMax = lv >= up.maxLevel;
        const cost = up.baseCost * (lv + 1);
        const canAfford = !isMax && scoopBank >= cost;
        return (
          <div
            key={up.id}
            className={`p-2.5 rounded-xl border-2 flex items-center justify-between gap-2.5 transition-all ${
              isMax
                ? 'bg-emerald-950/45 border-emerald-500/60'
                : canAfford
                  ? 'bg-[#171529] border-amber-400/75 shadow-[0_0_16px_rgba(251,191,36,0.14)]'
                  : 'bg-slate-950/85 border-slate-700/80'
            }`}>
            <div className="min-w-0 flex items-start gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-900 border border-amber-400/45 flex items-center justify-center text-xl shrink-0 shadow-inner">
                {up.icon}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-black text-white truncate">
                  {isEn ? up.nameEn : up.nameJa}
                </div>
                <div className="text-[10px] text-slate-300 leading-tight line-clamp-1">
                  {isEn ? up.descEn : up.descJa}
                </div>
                {/* Visual Level Pips + Before -> After Stat Preview */}
                <div className="flex items-center gap-1.5 pt-0.5">
                  <div className="flex items-center gap-0.5">
                    {Array.from({length: up.maxLevel}, (_, idx) => (
                      <span
                        key={idx}
                        className={`w-3.5 h-1.5 rounded-sm ${
                          idx < lv
                            ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.75)]'
                            : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[9px] font-mono font-black text-amber-300 truncate">
                    {isMax
                      ? 'MAX ★'
                      : getUpgradeDeltaPreview(up, lv, isEn)}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isMax}
              onClick={() => triggerBuy(up)}
              className={`shrink-0 min-w-[72px] min-h-[40px] px-2.5 py-1.5 rounded-xl font-black text-xs transition-all active:scale-95 ${
                isMax
                  ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-400/60 cursor-default'
                  : canAfford
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 hover:brightness-110 text-stone-950 border border-white shadow-lg'
                    : 'bg-slate-900 text-slate-400 border border-slate-700 hover:border-rose-500/60'
              }`}>
              {isMax ? 'MAX' : `${cost}pt`}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-2.5">
      {/* Atmospheric Underground Smuggler Shopkeeper Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1a0f1f] via-[#231520] to-[#121629] border-2 border-amber-500/70 p-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Shadowy Smuggler Merchant SVG Portrait under Alley Lamp */}
          <div className="w-12 h-12 rounded-xl bg-amber-950/90 border-2 border-amber-400 overflow-hidden shrink-0">
            <svg viewBox="0 0 48 48" className="w-full h-full">
              <circle cx="24" cy="10" r="14" fill="#f59e0b" opacity="0.22" />
              <path d="M6 48 C6 33 14 29 24 29 C34 29 42 33 42 48 Z" fill="#1c1917" stroke="#f59e0b" strokeWidth="1.5" />
              <circle cx="24" cy="21" r="8" fill="#44403c" />
              <ellipse cx="24" cy="16" rx="14" ry="3.2" fill="#09090b" />
              <rect x="16" y="8" width="16" height="8" rx="2" fill="#18181b" />
              <circle cx="20.5" cy="22" r="2" fill="#facc15" />
              <circle cx="27.5" cy="22" r="2" fill="#facc15" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-black tracking-widest text-amber-400 uppercase">
              🕶️ {isEn ? 'CELLBLOCK UNDERGROUND BLACK MARKET' : '監獄・裏ルート闇市'}
            </div>
            <div className="text-xs font-black text-amber-100 leading-snug">
              {keeperLine}
            </div>
          </div>
        </div>

        {/* Crisp Wallet Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3 py-1 rounded-xl bg-stone-950/90 border border-amber-400/80 text-right">
            <div className="text-[9px] font-bold text-amber-300/80">SCOOP PT</div>
            <div className="text-sm font-mono font-black text-yellow-300 leading-none">
              💰 {scoopBank.toLocaleString()}
            </div>
          </div>
          <div className="px-3 py-1 rounded-xl bg-stone-950/90 border border-pink-400/80 text-right">
            <div className="text-[9px] font-bold text-pink-300/80">STARS</div>
            <div className="text-sm font-mono font-black text-pink-200 leading-none">
              ★ {pressStars}
            </div>
          </div>
        </div>
      </div>

      {/* Clean 3-Category Shop Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['core', isEn ? '🕵️ Core Stealth' : '🕵️ 潜入＆基礎ギア'],
            ['gadgets', isEn ? `💣 Gadgets (${gadgetList.length})` : `💣 禁断ガジェット (${gadgetList.length})`],
            ['craft', isEn ? '🛠️ Craft & Exchange' : '🛠️ 裏クラフト＆換金所'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setShopTab(k);
            }}
            className={`min-h-[36px] px-2 py-1 rounded-xl border text-[11px] font-black transition-all truncate ${
              shopTab === k
                ? 'bg-amber-400 text-stone-950 border-white shadow-lg'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
            }`}>
            {lbl}
          </button>
        ))}
      </div>

      {shopTab === 'core' && renderUpgradeCards(coreList)}
      {shopTab === 'gadgets' && renderUpgradeCards(gadgetList)}

      {shopTab === 'craft' && (
        <div className="space-y-2.5">
          {/* 3 Special Contraband Combo Packs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {(
              [
                {
                  id: 'love_party' as const,
                  cost: 220,
                  icon: '💘',
                  ja: '泡+紙吹雪パーティーセット',
                  en: 'Bubble + Confetti Pack',
                  descJa: '次回出撃にシャボン玉＆紙吹雪砲+1',
                  descEn: '+1 Bubble & Confetti next run',
                },
                {
                  id: 'disco_prank' as const,
                  cost: 240,
                  icon: '🪩',
                  ja: 'ディスコ+ブーブー爆笑セット',
                  en: 'Disco + Whoopee Pack',
                  descJa: '次回出撃にディスコ＆ブーブー+1',
                  descEn: '+1 Disco Ball & Whoopee next run',
                },
                {
                  id: 'phantom_pro' as const,
                  cost: 260,
                  icon: '🪝',
                  ja: 'フック+反射シールド怪盗セット',
                  en: 'Grapple + Shield Pack',
                  descJa: '次回出撃にフック＆反射鏡+1',
                  descEn: '+1 Grapple & Mirror Shield next run',
                },
              ] as const
            ).map((rec) => {
              const canCraft = scoopBank >= rec.cost;
              return (
                <button
                  key={rec.id}
                  type="button"
                  disabled={!canCraft}
                  onClick={() => {
                    onCraftPack(rec.id, rec.cost);
                    setKeeperLine(
                      isEn
                        ? `“Packed ${rec.en} straight into your next night’s trench coat!”`
                        : `「特製『${rec.ja}』を次の潜入バッグに仕込んどいたぜ！」`,
                    );
                  }}
                  className={`p-3 rounded-xl border-2 text-left flex flex-col gap-1 transition-all ${
                    canCraft
                      ? 'bg-gradient-to-br from-amber-950/90 to-fuchsia-950/90 border-amber-300 text-amber-50 hover:brightness-110 active:scale-95'
                      : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{rec.icon}</span>
                    <span className="px-2 py-0.5 rounded bg-amber-400 text-stone-950 text-[10px] font-black">
                      {rec.cost} pt
                    </span>
                  </div>
                  <div className="text-xs font-black">
                    {isEn ? rec.en : rec.ja}
                  </div>
                  <div className="text-[10px] opacity-85">
                    {isEn ? rec.descEn : rec.descJa}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Exchange Desk + Mastery Badges + Boutique Link */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              disabled={pressStars < 50}
              onClick={onExchangeStarToPt}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black ${
                pressStars >= 50
                  ? 'bg-amber-900/80 hover:bg-amber-800 border-amber-400 text-amber-100'
                  : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
              }`}>
              🔄 50★ → 300pt
            </button>
            <button
              type="button"
              disabled={scoopBank < 300}
              onClick={onExchangePtToStar}
              className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black ${
                scoopBank >= 300
                  ? 'bg-pink-900/80 hover:bg-pink-800 border-pink-400 text-pink-100'
                  : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
              }`}>
              🔄 300pt → 40★
            </button>
            <button
              type="button"
              onClick={onOpenSponsor}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/35 to-pink-500/35 hover:brightness-110 border border-amber-300 text-amber-100 text-xs font-black">
              📺 {isEn ? 'Sponsor +80★' : 'スポンサー特番 +80★'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl bg-slate-900/85 border border-slate-700">
            <div className="flex flex-wrap items-center gap-1">
              {[
                ['whoopee_cushion', '💨'],
                ['confetti_cannon', '🎉'],
                ['disco_ball', '🪩'],
                ['grapple_hook', '🪝'],
                ['mirror_shield', '🛡️'],
                ['rubber_chicken', '🐥'],
                ['bubble_machine', '🫧'],
              ].map(([gk, ic]) => {
                const cnt = gadgetMastery[gk] ?? 0;
                const tier = getMasteryTier(cnt);
                return (
                  <span
                    key={gk}
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-black ${
                      tier === 'gold'
                        ? 'bg-amber-400 text-stone-950 border-white'
                        : tier === 'silver'
                          ? 'bg-slate-300 text-stone-950 border-white'
                          : tier === 'bronze'
                            ? 'bg-amber-800 text-amber-100 border-amber-400'
                            : 'bg-slate-950 text-slate-400 border-slate-700'
                    }`}>
                    {ic} {cnt}
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onOpenStyleTab}
              className="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-black">
              👗 {isEn ? 'Fitting Room →' : '3D着せ替えへ →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

// =========================================================================
// 4. LUXURY OBSIDIAN & CHAMPAGNE-GOLD ACHIEVEMENTS SHOWCASE
// =========================================================================
export const LuxuryTrophyPanel = React.memo(function LuxuryTrophyPanel({
  lang,
  achievements,
  totalScoopPts,
  seasonClaimed,
  onClaimSeasonTier,
}: {
  lang: Lang;
  achievements: AchievementId[];
  totalScoopPts: number;
  seasonClaimed: number[];
  onClaimSeasonTier: (level: number, starsReward: number) => void;
}) {
  const isEn = lang === 'en';
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const unlockedCount = achievements.length;
  const totalCount = ACHIEVEMENTS.length;
  const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);
  const circumference = 2 * Math.PI * 24;
  const dashOffset = circumference * (1 - pct / 100);

  const visibleList = useMemo(() => {
    const base = ACHIEVEMENTS.filter((a) => {
      const done = achievements.includes(a.id);
      if (filter === 'unlocked') return done;
      if (filter === 'locked') return !done;
      return true;
    });
    // Sort unlocked trophies cleanly to top for instant pride & scanability!
    return [...base].sort((a, b) => {
      const da = achievements.includes(a.id) ? 1 : 0;
      const db = achievements.includes(b.id) ? 1 : 0;
      return db - da;
    });
  }, [achievements, filter]);

  return (
    <div className="space-y-3">
      {/* Obsidian & Brushed Gold Luxury Mastery Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0e0c12] via-[#1c1510] to-[#0e0c12] border-2 border-amber-400/80 p-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_8px_32px_rgba(251,191,36,0.16)]">
        <div className="flex items-center gap-3">
          {/* Glowing Circular Gold Progress Ring */}
          <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
              <circle
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke="#27272a"
                strokeWidth="5"
              />
              <circle
                cx="30"
                cy="30"
                r="24"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span className="absolute text-xs font-mono font-black text-amber-200">
              {pct}%
            </span>
          </div>
          <div>
            <div className="text-[10px] font-mono font-black tracking-[0.22em] text-amber-400 uppercase">
              🏆 {isEn ? 'HALL OF PRESS HONORS' : 'プリズン日報・栄誉の殿堂'}
            </div>
            <div className="text-base sm:text-lg font-black text-white leading-tight">
              {unlockedCount} / {totalCount}{' '}
              <span className="text-xs font-bold text-amber-200">
                {isEn ? 'TROPHIES UNLOCKED' : '実績アンロック済み'}
              </span>
            </div>
          </div>
        </div>

        {/* High-Contrast Filter Pills */}
        <div className="flex items-center gap-1">
          {(
            [
              ['all', isEn ? `All (${totalCount})` : `すべて (${totalCount})`],
              ['unlocked', isEn ? `Earned (${unlockedCount})` : `獲得済 (${unlockedCount})`],
              ['locked', isEn ? `Locked (${totalCount - unlockedCount})` : `未獲得 (${totalCount - unlockedCount})`],
            ] as const
          ).map(([fk, fl]) => (
            <button
              key={fk}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setFilter(fk);
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-full border text-[10px] font-black transition-all ${
                filter === fk
                  ? 'bg-gradient-to-r from-amber-300 to-yellow-500 text-stone-950 border-white shadow'
                  : 'bg-zinc-900 text-zinc-300 border-zinc-700 hover:border-amber-400/60'
              }`}>
              {fl}
            </button>
          ))}
        </div>
      </div>

      {/* Sleek Horizontal Champagne-Gold Season Reward Track */}
      <div className="rounded-xl bg-[#111018] border border-amber-500/45 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-black text-amber-200">
          <span>
            🎖️ {isEn ? 'PRESS HONOR SEASON TRACK' : '朝刊キャリア報酬トラック'}
          </span>
          <span className="font-mono text-amber-300">
            {totalScoopPts.toLocaleString()} pt
          </span>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
          {SEASON_TRACK.map((tier) => {
            const reached = totalScoopPts >= tier.reqPts;
            const claimed = seasonClaimed.includes(tier.level);
            return (
              <button
                key={tier.level}
                type="button"
                disabled={!reached || claimed}
                onClick={() => onClaimSeasonTier(tier.level, tier.starsReward)}
                className={`py-1.5 px-1 rounded-lg border text-[9px] font-black flex flex-col items-center leading-tight transition-all ${
                  claimed
                    ? 'bg-emerald-950/75 border-emerald-400/70 text-emerald-200'
                    : reached
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-stone-950 border-white shadow-lg animate-pulse'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 cursor-not-allowed'
                }`}>
                <span>Lv.{tier.level}</span>
                <span className="text-[10px]">+{tier.starsReward}★</span>
                <span className="text-[8px] opacity-90">
                  {claimed ? '✓' : reached ? (isEn ? 'CLAIM' : '受取!') : `${Math.round(tier.reqPts / 1000 * 10) / 10}k`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column High-Contrast Metallic Medallion Trophy Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {visibleList.map((ach) => {
          const done = achievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className={`relative p-3 rounded-xl border-2 flex items-center gap-3 overflow-hidden transition-all ${
                done
                  ? 'bg-gradient-to-r from-[#241b0a] via-[#1c1610] to-[#14131c] border-amber-400 shadow-[0_4px_20px_rgba(251,191,36,0.22)]'
                  : 'bg-[#121524] border-slate-700/90'
              }`}>
              {/* Metallic Circular Medallion Emblem */}
              <div
                className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-2xl shrink-0 shadow-lg ${
                  done
                    ? 'bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border-white shadow-[0_0_18px_rgba(251,191,36,0.65)]'
                    : 'bg-slate-900 border-slate-600 grayscale opacity-75'
                }`}>
                {ach.icon}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`text-xs sm:text-sm font-black truncate ${
                      done ? 'text-amber-200' : 'text-slate-100'
                    }`}>
                    {isEn ? ach.titleEn : ach.titleJa}
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider border ${
                      done
                        ? 'bg-amber-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {done
                      ? isEn
                        ? '★ EARNED'
                        : '★ 達成済'
                      : isEn
                        ? '🔒 LOCKED'
                        : '🔒 未達成'}
                  </span>
                </div>
                <div
                  className={`text-[11px] leading-snug font-bold ${
                    done ? 'text-amber-50/90' : 'text-slate-300'
                  }`}>
                  {isEn ? ach.descEn : ach.descJa}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
