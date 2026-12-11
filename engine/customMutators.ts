/**
 * Wave 3 #9 — Custom Night Rules (Mutators) & Deterministic Daily Scoop Challenge (`v7.33`).
 */
import type {Lang} from '../types';

export type MutatorId =
  | 'one_film'
  | 'turbo_guards'
  | 'romance_chaos'
  | 'iron_stealth';

export interface MutatorDef {
  id: MutatorId;
  icon: string;
  bonusMult: number;
  labelJa: string;
  labelEn: string;
  descJa: string;
  descEn: string;
}

export const CUSTOM_MUTATORS: MutatorDef[] = [
  {
    id: 'one_film',
    icon: '🎞️',
    bonusMult: 0.4,
    labelJa: 'フィルム1枚勝負',
    labelEn: '1-Film Gamble',
    descJa: '初期フィルム1枚限定 (+40%)',
    descEn: 'Start with 1 film only (+40%)',
  },
  {
    id: 'turbo_guards',
    icon: '⚡',
    bonusMult: 0.35,
    labelJa: '看守倍速巡回',
    labelEn: 'Turbo Patrols',
    descJa: '全看守の移動・追跡1.38倍 (+35%)',
    descEn: 'Guards move 1.38x faster (+35%)',
  },
  {
    id: 'romance_chaos',
    icon: '💘',
    bonusMult: 0.25,
    labelJa: '恋文カオス2倍',
    labelEn: 'Romance Chaos x2',
    descJa: 'バラ＆菓子増量＋カオス熱2倍 (+25%)',
    descEn: 'Extra roses/snacks + 2x chaos (+25%)',
  },
  {
    id: 'iron_stealth',
    icon: '👻',
    bonusMult: 0.5,
    labelJa: '一発逮捕モード',
    labelEn: '1-Hit Iron Stealth',
    descJa: '耐久ハート1固定・緊張感MAX (+50%)',
    descEn: '1 Heart max — pure stealth (+50%)',
  },
];

export function computeMutatorMultiplier(active: MutatorId[]): number {
  let mult = 1.0;
  for (let i = 0; i < CUSTOM_MUTATORS.length; i++) {
    if (active.includes(CUSTOM_MUTATORS[i].id)) {
      mult += CUSTOM_MUTATORS[i].bonusMult;
    }
  }
  return Number(mult.toFixed(2));
}

export interface DailyScoopChallenge {
  dateKey: string;
  level: number;
  mutators: MutatorId[];
  multiplier: number;
  codeNameJa: string;
  codeNameEn: string;
}

const DAILY_CODENAMES_JA = [
  '真夜中の薔薇作戦',
  '鉄格子スクープ特急',
  '幻の朝刊一面奪還',
  '黄金カメラ潜入指令',
  '所長スキャンダル包囲網',
  '一発必写の怪盗ナイト',
];
const DAILY_CODENAMES_EN = [
  'Operation Midnight Rose',
  'Iron Bars Scoop Express',
  'Front-Page Phantom Heist',
  'Golden Lens Infiltration',
  'Director Scandal Siege',
  'One-Shot Tabloid Night',
];

/**
 * Deterministic daily seed based on local calendar date (YYYY-MM-DD).
 * Everyone playing on the same day gets the exact same Featured Night & 2-Mutator Challenge!
 */
export function getTodayDailyChallenge(now = new Date()): DailyScoopChallenge {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const seed = Math.abs(h >>> 0);
  const level = (seed % 20) + 1;
  const idxA = seed % CUSTOM_MUTATORS.length;
  const idxB = (idxA + 1 + ((seed >> 4) % (CUSTOM_MUTATORS.length - 1))) % CUSTOM_MUTATORS.length;
  const mutators: MutatorId[] = [
    CUSTOM_MUTATORS[idxA].id,
    CUSTOM_MUTATORS[idxB].id,
  ];
  const cnIdx = (seed >> 8) % DAILY_CODENAMES_JA.length;
  return {
    dateKey,
    level,
    mutators,
    multiplier: computeMutatorMultiplier(mutators),
    codeNameJa: DAILY_CODENAMES_JA[cnIdx],
    codeNameEn: DAILY_CODENAMES_EN[cnIdx],
  };
}

export function formatMutatorBadge(active: MutatorId[], lang: Lang): string {
  if (active.length === 0) return '';
  const mult = computeMutatorMultiplier(active);
  const icons = CUSTOM_MUTATORS.filter((m) => active.includes(m.id))
    .map((m) => m.icon)
    .join('');
  return lang === 'en'
    ? `${icons} ×${mult.toFixed(2)}`
    : `${icons} 倍率×${mult.toFixed(2)}`;
}

export interface NightStyleBadge {
  icon: string;
  title: string;
  subtitle: string;
  badgeCls: string;
}

/**
 * Commercial Polish #5 — Stage Clear Stealth Playstyle Evaluator (`v7.35`).
 * Awards a memorable editorial reporter archetype badge based on how the player conquered the night!
 */
export function evaluateNightPlaystyle(params: {
  lang: Lang;
  alertCount: number;
  romanceCount: number;
  ambushCount: number;
  bodiesHiddenCount: number;
  urgentOrdersDone: number;
  has3PanelComic: boolean;
  photoCount: number;
}): NightStyleBadge {
  const isEn = params.lang === 'en';
  if (params.alertCount === 0 && params.bodiesHiddenCount >= 1) {
    return {
      icon: '👻',
      title: isEn ? 'PERFECT PHANTOM CLEANER' : '完全犯罪の幽霊怪盗',
      subtitle: isEn
        ? 'Zero alerts + stashed KO guard in a locker!'
        : 'ノーアラート＆気絶看守の完璧なロッカー隠蔽を達成！',
      badgeCls: 'bg-emerald-950/90 border-emerald-400 text-emerald-100',
    };
  }
  if (params.alertCount === 0) {
    return {
      icon: '🥷',
      title: isEn ? 'GHOST PHANTOM' : '完全ステルス怪盗',
      subtitle: isEn
        ? 'Cleared the entire night with ZERO alerts!'
        : '一度も警報を鳴らさずに華麗な潜入完遂！',
      badgeCls: 'bg-sky-950/90 border-sky-400 text-sky-100',
    };
  }
  if (params.has3PanelComic) {
    return {
      icon: '📖',
      title: isEn ? '3-PANEL MANGA MAESTRO' : '朝刊3コマ劇画王',
      subtitle: isEn
        ? 'Captured a dramatic 3-shot comic scoop strip!'
        : '3連写バーストで起承転結の劇画スクープを激写！',
      badgeCls: 'bg-fuchsia-950/90 border-fuchsia-400 text-fuchsia-100',
    };
  }
  if (params.urgentOrdersDone >= 2) {
    return {
      icon: '📻',
      title: isEn ? 'CHIEF EDITOR’S ACE' : '編集長ご指名の特命エース',
      subtitle: isEn
        ? `Nailed ${params.urgentOrdersDone} live urgent radio orders!`
        : `編集長の緊急特命を${params.urgentOrdersDone}件連続達成！`,
      badgeCls: 'bg-amber-950/90 border-amber-400 text-amber-100',
    };
  }
  if (params.romanceCount >= params.ambushCount + 2) {
    return {
      icon: '💘',
      title: isEn ? 'FORBIDDEN ROMANCER' : '禁断のロマンス無双',
      subtitle: isEn
        ? 'Melted the entire prison shift with love letters & roses!'
        : '恋文と薔薇で看守たちをメロメロに骨抜き！',
      badgeCls: 'bg-pink-950/90 border-pink-400 text-pink-100',
    };
  }
  if (params.ambushCount >= 3) {
    return {
      icon: '💥',
      title: isEn ? 'KNOCKOUT BLITZ ACE' : '電撃KO制圧マスター',
      subtitle: isEn
        ? 'Dominated the floor with fearless takedowns!'
        : '怒涛の不意打ち＆コンボでフロアを制圧！',
      badgeCls: 'bg-rose-950/90 border-rose-400 text-rose-100',
    };
  }
  if (params.photoCount >= 3) {
    return {
      icon: '📸',
      title: isEn ? 'PULITZER PAPARAZZI' : '生激写の鬼パパラッチ',
      subtitle: isEn
        ? `Snapped ${params.photoCount} live 3D front-page shots!`
        : `3Dファインダーで${params.photoCount}枚の特ダネ写真を撮影！`,
      badgeCls: 'bg-indigo-950/90 border-indigo-400 text-indigo-100',
    };
  }
  return {
    icon: '🗞️',
    title: isEn ? 'FRONT-PAGE TRICKSTER' : '朝刊スクープの奇術師',
    subtitle: isEn
      ? 'Balanced stealth, romance & scoops with flair!'
      : '隠密・恋文・不意打ちを自在に操る名記者！',
    badgeCls: 'bg-slate-900/90 border-amber-400 text-amber-100',
  };
}
