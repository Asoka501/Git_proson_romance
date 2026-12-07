import type {
  AchievementId,
  CareerStats,
  DirectiveCardId,
  PlayerOutfitId,
  ScoopCardId,
  ScoopRarity,
  StageRank,
  StageRecord,
  TabloidIssue,
  UpgradeId,
  UpgradeLevels,
} from './types';

export interface ScoopCardMeta {
  id: ScoopCardId;
  rarity: ScoopRarity;
  stars: number;
  titleJa: string;
  titleEn: string;
  captionJa: string;
  captionEn: string;
  hintJa: string;
  hintEn: string;
  exif: string;
}

export interface OutfitMeta {
  id: PlayerOutfitId;
  unlockCount: number;
  nameJa: string;
  nameEn: string;
  perkJa: string;
  perkEn: string;
  clothesColor: string;
  pantsColor: string;
  accentColor: string;
}

export const PLAYER_OUTFITS: readonly OutfitMeta[] = [
  {
    id: 'default',
    unlockCount: 0,
    nameJa: '新入り囚人服',
    nameEn: 'Rookie Jumpsuit',
    perkJa: '標準バランス',
    perkEn: 'Balanced stats',
    clothesColor: '#f97316',
    pantsColor: '#9a3412',
    accentColor: '#fb923c',
  },
  {
    id: 'gold_suit',
    unlockCount: 4,
    nameJa: '黄金の怪盗スーツ',
    nameEn: 'Golden Phantom Suit',
    perkJa: '移動速度 +16%',
    perkEn: 'Move Speed +16%',
    clothesColor: '#eab308',
    pantsColor: '#422006',
    accentColor: '#fef08a',
  },
  {
    id: 'legend_paparazzi',
    unlockCount: 8,
    nameJa: '伝説のパパラッチ礼服',
    nameEn: 'Legend Paparazzi Tux',
    perkJa: '開幕変装15s＆範囲+25%',
    perkEn: 'Start Disguise 15s & Range +25%',
    clothesColor: '#be123c',
    pantsColor: '#09090b',
    accentColor: '#facc15',
  },
];

export function getOutfitMeta(id: PlayerOutfitId): OutfitMeta {
  return PLAYER_OUTFITS.find((o) => o.id === id) ?? PLAYER_OUTFITS[0];
}

export const RARITY_STYLE: Record<
  ScoopRarity,
  {badgeBg: string; border: string; glow: string; label: string}
> = {
  R: {
    badgeBg: 'bg-sky-600 text-white border-sky-200',
    border: 'border-sky-400',
    glow: 'shadow-sky-500/30',
    label: 'R',
  },
  SR: {
    badgeBg:
      'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white border-pink-200',
    border: 'border-pink-400',
    glow: 'shadow-pink-500/40',
    label: 'SR',
  },
  SSR: {
    badgeBg:
      'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-stone-950 border-yellow-100',
    border: 'border-amber-300',
    glow: 'shadow-amber-400/50',
    label: 'SSR',
  },
  UR: {
    badgeBg:
      'bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-stone-950 border-white',
    border: 'border-rose-300',
    glow: 'shadow-rose-400/60',
    label: 'UR',
  },
};

export const SCOOP_CARDS: readonly ScoopCardMeta[] = [
  {
    id: 'forbidden_rendezvous',
    rarity: 'R',
    stars: 3,
    titleJa: '禁断の深夜密会',
    titleEn: 'Midnight Rendezvous',
    captionJa: '鉄格子の向こう側、月光に照らされた禁断の視線交差を激写♡',
    captionEn: 'Moonlit sparks fly behind iron bars—caught red-handed in love ♡',
    hintJa: '近くで2人に恋文を渡して密会を成立させる',
    hintEn: 'Charm 2 nearby NPCs to trigger a Secret Rendezvous.',
    exif: 'CAM-01 • 50mm f/1.4 • ISO 1600',
  },
  {
    id: 'phantom_heist',
    rarity: 'R',
    stars: 3,
    titleJa: '怪盗・華麗なる装備強奪',
    titleEn: 'Velvet Midnight Heist',
    captionJa: '看守の制帽と警棒を一瞬で奪い去る、ネオン夜の鮮烈な犯行現場！',
    captionEn: 'Guard cap and baton snatched in a single neon-lit blur!',
    hintJa: 'NPCの背後から不意打ちして装備を奪取する',
    hintEn: 'Ambush an NPC from behind to steal their gear.',
    exif: 'CAM-02 • 35mm f/1.8 • ISO 3200',
  },
  {
    id: 'k9_sweetheart',
    rarity: 'SR',
    stars: 4,
    titleJa: '番犬デレデレ懐柔スクープ',
    titleEn: 'K9 Sweetheart Scoop',
    captionJa: '誇り高き鉄壁の番犬が、極上お菓子一つでハート目デレデレに♡',
    captionEn: 'The fiercest prison K9 melts into a snack-loving sweetheart ♡',
    hintJa: '中庭・所長室・屋上の番犬をお菓子で懐柔する',
    hintEn: 'Tame a patrolling Guard Dog using a snack.',
    exif: 'CAM-03 • 85mm f/1.2 • ISO 1250',
  },
  {
    id: 'cellblock_brawl',
    rarity: 'SR',
    stars: 4,
    titleJa: '買収看守のドタバタ大乱闘',
    titleEn: 'Bribed Cellblock Brawl',
    captionJa: 'お菓子マネーが舞い散る中、看守と番長が派手に激突する衝撃カット！',
    captionEn: 'Bribed guards clash with rival bosses in a wild twilight melee!',
    hintJa: '警戒中の看守をお菓子で買収し乱闘を起こさせる',
    hintEn: 'Bribe an alert guard with a snack to spark a brawl.',
    exif: 'CAM-04 • 28mm f/2.0 • ISO 6400',
  },
  {
    id: 'blackout_kiss',
    rarity: 'SR',
    stars: 4,
    titleJa: '停電・ネオン暗闇ロマンス',
    titleEn: 'Blackout Neon Romance',
    captionJa: '非常灯だけが灯る紫の暗闇で、極秘スキャンダルが鮮やかに浮かび上がる♡',
    captionEn: 'Under emergency magenta lights, secret romance burns brightest ♡',
    hintJa: '停電ブレーカーを落として暗闇ロマンスタイムを発動する',
    hintEn: 'Flip a Power Breaker to trigger Blackout Romance Time.',
    exif: 'CAM-05 • 50mm f/1.2 • ISO 12800',
  },
  {
    id: 'broadcast_prank',
    rarity: 'SR',
    stars: 4,
    titleJa: '放送室ハック・偽プリン大騒動',
    titleEn: 'PA Broadcast Pudding Panic',
    captionJa: '偽アナウンスに釣られて全看守が食堂へ大爆走！前代未聞の放送ジャック！',
    captionEn: 'Fake PA broadcast sends the entire prison stampeding for pudding!',
    hintJa: '各フロアの🎙️放送マイクで偽アナウンスを流す',
    hintEn: 'Trigger a fake announcement at any 🎙️PA Broadcast Mic.',
    exif: 'CAM-06 • 24mm f/1.8 • ISO 2500',
  },
  {
    id: 'rival_paparazzi_ko',
    rarity: 'SR',
    stars: 4,
    titleJa: 'ライバル記者を返り討ち激写！',
    titleEn: 'Out-Snapped the Rival Paparazzi!',
    captionJa: 'スクープ横取りを狙うライバル囚人記者を逆に激写＆機材ごと撃退！',
    captionEn: 'Turned the lens on the Rival Paparazzi and stole their pro gear!',
    hintJa: '第2〜4夜のライバル記者囚人を不意打ちまたは恋文で攻略する',
    hintEn: 'Ambush or charm the Rival Paparazzi in Nights 2–4.',
    exif: 'CAM-07 • 70mm f/2.0 • ISO 1600',
  },
  {
    id: 'justice_hero',
    rarity: 'SSR',
    stars: 5,
    titleJa: '正義の獄中スーパースター',
    titleEn: 'Prison Justice Superstar',
    captionJa: '黄金の朝日に照らされ番長を制圧！喝采と花びらが舞う英雄の一枚！',
    captionEn: 'Golden dawn illuminates the prison hero—cheers and petals fly!',
    hintJa: '番長囚人を成敗するか正義ゲージ+40を達成する',
    hintEn: 'Take down a Boss Inmate or reach Hero Alignment +40.',
    exif: 'CAM-08 • 35mm f/1.4 • ISO 800',
  },
  {
    id: 'love_triangle',
    rarity: 'SSR',
    stars: 5,
    titleJa: '禁断の三角関係・修羅場爆発♡',
    titleEn: 'Explosive Love Triangle ♡',
    captionJa: '3人の視線と火花が交錯する真夜中の修羅場！朝刊即完売の伝説ショット！',
    captionEn: 'Three hearts collide in a dramatic midnight storm—sold out by dawn!',
    hintJa: '密会中のカップルの近くで3人目をメロメロにするか嫉妬乱入させる',
    hintEn: 'Spark a Love Triangle via 3rd love letter or Jealousy Intrusion.',
    exif: 'CAM-09 • 50mm f/1.2 • ISO 3200',
  },
  {
    id: 'director_impersonator',
    rarity: 'SSR',
    stars: 5,
    titleJa: '禁断の所長なりすまし敬礼!!',
    titleEn: 'The Great Director Impersonation!',
    captionJa: '奪った黄金バッジで堂々巡回！だまされた看守たちが一斉敬礼する爆笑カット！',
    captionEn: 'Strutting in the Director’s uniform while guards salute in awe!',
    hintJa: '所長から黄金バッジを奪い、なりすまし変装で看守に敬礼させる',
    hintEn: 'Steal the Director’s Badge and make a guard salute your disguise.',
    exif: 'CAM-10 • 50mm f/1.4 • ISO 1000',
  },
  {
    id: 'director_scandal',
    rarity: 'UR',
    stars: 6,
    titleJa: '【伝説】所長スキャンダル独占激写',
    titleEn: '[LEGEND] The Director’s Scandal',
    captionJa: '難攻不落の最高権力者・所長を完全攻略！世界が震えた世紀の一面特写!!',
    captionEn: 'The untouchable Prison Director caught in the scoop of the century!!',
    hintJa: '所長室・屋上の「所長・ヴィクトリア」に恋文または不意打ちを決める',
    hintEn: 'Charm or Ambush Director Victoria in Night 3 or 4!',
    exif: 'VIP-LEAK • 85mm f/1.0 • RAW 8K',
  },
  {
    id: 'prison_musical',
    rarity: 'UR',
    stars: 6,
    titleJa: '【神回】全看守大集合・監獄ミュージカル!!',
    titleEn: '[MYTHIC] Midnight Prison Musical!!',
    captionJa: '偽放送と恋文と乱闘が同時爆発！4人以上が入り乱れる歴史的大カオス現場!!',
    captionEn: '4+ guards & inmates tangled in a chaotic moonlight love-and-brawl musical!!',
    hintJa: '同時に4人以上のNPCを密会・修羅場・乱闘・誘導などのカオス状態にする',
    hintEn: 'Have 4+ NPCs simultaneously caught in romance, brawl, or PA chaos!',
    exif: 'GOD-SHOT • 24mm f/1.0 • IMAX',
  },
];

export function getScoopCardMeta(id: ScoopCardId): ScoopCardMeta {
  return SCOOP_CARDS.find((c) => c.id === id) ?? SCOOP_CARDS[0];
}

const ALBUM_STORAGE_KEY = 'prison_romance_scoop_album_v1';
const FOIL_STORAGE_KEY = 'prison_romance_foil_album_v1';
const OUTFIT_STORAGE_KEY = 'prison_romance_outfit_v1';
const MAX_STAGE_STORAGE_KEY = 'prison_romance_max_stage_v1';
const STAGE_RECORDS_STORAGE_KEY = 'prison_romance_stage_records_v1';
const SHOP_WALLET_KEY = 'prison_romance_scoop_bank_v1';
const SHOP_UPGRADES_KEY = 'prison_romance_upgrades_v1';
const ACHIEVEMENTS_KEY = 'prison_romance_achievements_v1';
const BANANA_COUNT_KEY = 'prison_romance_banana_slips_v1';
const AFFINITY_KEY = 'prison_romance_affinity_v1';
const TABLOID_SHELF_KEY = 'prison_romance_tabloid_shelf_v1';
const CAREER_STATS_KEY = 'prison_romance_career_stats_v1';

export interface DirectiveCardMeta {
  id: DirectiveCardId;
  icon: string;
  titleJa: string;
  titleEn: string;
  descJa: string;
  descEn: string;
  colorClass: string;
}

export const DIRECTIVE_CARDS: readonly DirectiveCardMeta[] = [
  {
    id: 'speed_blitz',
    icon: '⚡',
    titleJa: '超速スクープ便',
    titleEn: 'Blitz Reporter',
    descJa: 'プレイヤー移動速度 1.32倍＆開幕バナナ+1！',
    descEn: 'Move speed 1.32x & +1 Banana Peel at start!',
    colorClass: 'border-sky-400 bg-sky-950/80 text-sky-100',
  },
  {
    id: 'triple_rumor',
    icon: '🗣️',
    titleJa: '噂の3連鎖ドミノ',
    titleEn: 'Triple Rumor Wave',
    descJa: '恋文・ゴシップの拡散範囲1.7倍＆連鎖上限UP！',
    descEn: 'Rumor chain spreads 1.7x wider across the floor!',
    colorClass: 'border-pink-400 bg-pink-950/80 text-pink-100',
  },
  {
    id: 'banana_jackpot',
    icon: '🍌',
    titleJa: 'バナナ大爆笑特番',
    titleEn: 'Banana Jackpot Special',
    descJa: '開幕バナナ+2＆バナナ転倒スクープが+500pt!!',
    descEn: '+2 Bananas & every Banana Slip awards +500pt!!',
    colorClass: 'border-yellow-400 bg-amber-950/80 text-yellow-100',
  },
  {
    id: 'romance_surge',
    icon: '🌹',
    titleJa: '禁断ロマンス大特集',
    titleEn: 'Romance Special Issue',
    descJa: '開幕バラの花束+1＆恋文・密会スコア1.45倍♡',
    descEn: '+1 Rose Bouquet & all Romance scoops pay 1.45x ♡',
    colorClass: 'border-rose-400 bg-rose-950/80 text-rose-100',
  },
  {
    id: 'shadow_ninja',
    icon: '🥷',
    titleJa: '影の怪盗パパラッチ',
    titleEn: 'Shadow Phantom',
    descJa: '看守の視界-28%＆不意打ち・金庫スコア1.35倍！',
    descEn: 'Guard vision -28% & Ambush/Safe scoops 1.35x!',
    colorClass: 'border-purple-400 bg-purple-950/80 text-purple-100',
  },
];

export function pickThreeDirectives(): DirectiveCardMeta[] {
  const arr = [...DIRECTIVE_CARDS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, 3);
}

export function getDirectiveMeta(
  id: DirectiveCardId | null,
): DirectiveCardMeta | null {
  if (!id) return null;
  return DIRECTIVE_CARDS.find((d) => d.id === id) ?? null;
}

const DEFAULT_CAREER: CareerStats = {
  totalScoopPts: 0,
  totalRomances: 0,
  totalAmbushes: 0,
  totalBananaSlips: 0,
  totalBestShots: 0,
  totalEavesdrops: 0,
  totalTunnelsDug: 0,
  totalClears: 0,
};

export function loadCareerStats(): CareerStats {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...DEFAULT_CAREER};
    }
    const raw = window.localStorage.getItem(CAREER_STATS_KEY);
    if (!raw) return {...DEFAULT_CAREER};
    const p = JSON.parse(raw);
    return {
      totalScoopPts: Number(p?.totalScoopPts) || 0,
      totalRomances: Number(p?.totalRomances) || 0,
      totalAmbushes: Number(p?.totalAmbushes) || 0,
      totalBananaSlips: Number(p?.totalBananaSlips) || 0,
      totalBestShots: Number(p?.totalBestShots) || 0,
      totalEavesdrops: Number(p?.totalEavesdrops) || 0,
      totalTunnelsDug: Number(p?.totalTunnelsDug) || 0,
      totalClears: Number(p?.totalClears) || 0,
    };
  } catch {
    return {...DEFAULT_CAREER};
  }
}

export function addCareerStats(delta: Partial<CareerStats>): CareerStats {
  const cur = loadCareerStats();
  const next: CareerStats = {
    totalScoopPts: cur.totalScoopPts + (delta.totalScoopPts ?? 0),
    totalRomances: cur.totalRomances + (delta.totalRomances ?? 0),
    totalAmbushes: cur.totalAmbushes + (delta.totalAmbushes ?? 0),
    totalBananaSlips: cur.totalBananaSlips + (delta.totalBananaSlips ?? 0),
    totalBestShots: cur.totalBestShots + (delta.totalBestShots ?? 0),
    totalEavesdrops: cur.totalEavesdrops + (delta.totalEavesdrops ?? 0),
    totalTunnelsDug: cur.totalTunnelsDug + (delta.totalTunnelsDug ?? 0),
    totalClears: cur.totalClears + (delta.totalClears ?? 0),
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CAREER_STATS_KEY, JSON.stringify(next));
    }
  } catch {}
  return next;
}

export function resetAllLocalProgress(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const keys = [
      ALBUM_STORAGE_KEY,
      FOIL_STORAGE_KEY,
      OUTFIT_STORAGE_KEY,
      MAX_STAGE_STORAGE_KEY,
      STAGE_RECORDS_STORAGE_KEY,
      SHOP_WALLET_KEY,
      SHOP_UPGRADES_KEY,
      ACHIEVEMENTS_KEY,
      BANANA_COUNT_KEY,
      AFFINITY_KEY,
      TABLOID_SHELF_KEY,
      CAREER_STATS_KEY,
    ];
    for (const k of keys) window.localStorage.removeItem(k);
  } catch {}
}

export interface CastProfileMeta {
  key: string;
  icon: string;
  nameJa: string;
  nameEn: string;
  roleJa: string;
  roleEn: string;
  traitJa: string;
  traitEn: string;
  weaknessJa: string;
  weaknessEn: string;
}

export const CAST_PROFILES: readonly CastProfileMeta[] = [
  {
    key: 'director',
    icon: '👑',
    nameJa: '所長・ヴィクトリア',
    nameEn: 'Director Victoria',
    roleJa: '最高権力者（UR対象）',
    roleEn: 'Prison Director (UR)',
    traitJa: '緊急号令ホイッスルで周囲のメロメロを解除する鉄の女',
    traitEn: 'Blows Emergency Whistle to snap charmed guards back to duty.',
    weaknessJa: '秘密の恋文💌・背後からの黄金バッジ強奪',
    weaknessEn: 'Secret Love Letters 💌 & back-ambush for Golden Badge.',
  },
  {
    key: 'warden',
    icon: '🚨',
    nameJa: '鬼看守長（レイカ / カレン）',
    nameEn: 'Wardens (Reika / Karen)',
    roleJa: 'エリート幹部看守',
    roleEn: 'Elite Senior Wardens',
    traitJa: '広い視界と高速巡回。偽所長にはうっかり敬礼する',
    traitEn: 'Wide vision & fast patrol—yet salutes fake Directors!',
    weaknessJa: 'お菓子買収・バラの花束🌹・停電ロマンス',
    weaknessEn: 'Snack bribes, Rose Bouquets 🌹 & Blackout Romance.',
  },
  {
    key: 'guard',
    icon: '👮',
    nameJa: '巡回看守たち（タロウ / ケンジ他）',
    nameEn: 'Patrol Guards (Taro / Kenji etc.)',
    roleJa: 'フロア巡回＆看守帽持ち',
    roleEn: 'Floor Patrol Officers',
    traitJa: '噂話とプリンに弱く、すぐ恋に落ちる愛すべき警備陣',
    traitEn: 'Weak for pudding rumors, fake promotions & sweet romance.',
    weaknessJa: '偽昇進通知📜・恋文💌・偽放送🎙️',
    weaknessEn: 'Fake Promotion 📜, Love Letters 💌 & PA Pranks 🎙️.',
  },
  {
    key: 'boss_inmate',
    icon: '🔥',
    nameJa: '番長囚人（ゴロウ / テツ / リュウ）',
    nameEn: 'Boss Inmates (Goro / Tetsu / Ryu)',
    roleJa: 'ライバル兼・最強用心棒候補',
    roleEn: 'Rival / Bodyguard Recruit',
    traitJa: '発見時に気合いダッシュ突進！成敗すると正義ゲージUP',
    traitEn: 'Unleashes Power Charge Dash! Takedowns boost Hero Alignment.',
    weaknessJa: 'バラ🌹or恋文＋菓子2個で「最強の用心棒共犯者」に！',
    weaknessEn: 'Roses 🌹 or Love Letter + 2 Snacks recruits as Bodyguard!',
  },
  {
    key: 'informant',
    icon: '🕶️',
    nameJa: '情報屋（ミミ / ノア / アヤ）',
    nameEn: 'Informants (Mimi / Noa / Aya)',
    roleJa: '共犯者パートナー＆裏ネタ屋',
    roleEn: 'Accomplice & Intel Broker',
    traitJa: '話しかけると共犯者になり、自動で看守を陽動してくれる',
    traitEn: 'Joins as an Accomplice and auto-distracts patrolling guards.',
    weaknessJa: '恋文💌で即仲良し＋お菓子2個＆金庫メモ進呈',
    weaknessEn: 'Instant ally on E/K +2 Snacks & Safe Code Clue.',
  },
  {
    key: 'rival_paparazzi',
    icon: '📷',
    nameJa: '宿敵パパラッチ・ジロウ',
    nameEn: 'Rival Paparazzi Jiro',
    roleJa: 'スクープ横取りライバル',
    roleEn: 'Scoop-Poaching Rival',
    traitJa: '密会や乱闘を見つけると猛ダッシュで横取り激写しに来る',
    traitEn: 'Sprints to poach live drama scoops before you snap them.',
    weaknessJa: 'バナナの皮🍌・不意打ちで高級レンズ奪取・恋文で籠絡',
    weaknessEn: 'Banana peels 🍌, ambush for speed boost, or charm!',
  },
  {
    key: 'k9',
    icon: '🐕',
    nameJa: '刑務所番犬（ポチ / クロ）',
    nameEn: 'Prison K9s (Pochi / Kuro)',
    roleJa: '変装を見破る嗅覚エリート',
    roleEn: 'Disguise-Sniffing Guard Dog',
    traitJa: '看守帽も所長なりすましも嗅覚で完全に見破る',
    traitEn: 'Sniffs straight through Guard & Director disguises.',
    weaknessJa: 'お菓子🍪を投げれば一発でデレデレ懐きモード♡',
    weaknessEn: 'Melts instantly for any tossed or handed Snack 🍪♡.',
  },
];

export function loadAffinityMap(): Record<string, number> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(AFFINITY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function bumpAffinity(key: string, amount = 1): Record<string, number> {
  const map = loadAffinityMap();
  map[key] = Math.min(5, (Number(map[key]) || 0) + amount);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(AFFINITY_KEY, JSON.stringify(map));
    }
  } catch {}
  return map;
}

export function loadTabloidShelf(): TabloidIssue[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(TABLOID_SHELF_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TabloidIssue[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function saveTabloidIssue(
  issue: Omit<TabloidIssue, 'id' | 'issueNumber'>,
): TabloidIssue[] {
  const existing = loadTabloidShelf();
  const nextNum =
    existing.length > 0
      ? Math.max(...existing.map((e) => e.issueNumber || 0)) + 1
      : 1;
  const entry: TabloidIssue = {
    ...issue,
    id: Date.now() + Math.floor(Math.random() * 1000),
    issueNumber: nextNum,
  };
  const updated = [entry, ...existing].slice(0, 6);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TABLOID_SHELF_KEY, JSON.stringify(updated));
    }
  } catch {}
  return updated;
}

export interface ShopUpgradeMeta {
  id: UpgradeId;
  maxLevel: number;
  baseCost: number;
  icon: string;
  nameJa: string;
  nameEn: string;
  descJa: string;
  descEn: string;
}

export const SHOP_UPGRADES: readonly ShopUpgradeMeta[] = [
  {
    id: 'sneak_shoes',
    maxLevel: 3,
    baseCost: 500,
    icon: '👟',
    nameJa: '忍び足シューズ',
    nameEn: 'Silent Sneakers',
    descJa: '忍び足移動速度 +12%/Lv',
    descEn: 'Sneak move speed +12%/Lv',
  },
  {
    id: 'pro_camera',
    maxLevel: 3,
    baseCost: 650,
    icon: '📷',
    nameJa: '特注望遠カメラ',
    nameEn: 'Telephoto Pro Lens',
    descJa: '生激写距離 +1.4m & 得点 +10%/Lv',
    descEn: 'Live Snap range +1.4m & +10% pts/Lv',
  },
  {
    id: 'sweet_aroma',
    maxLevel: 3,
    baseCost: 600,
    icon: '💐',
    nameJa: '魅惑のフェロモン',
    nameEn: 'Sweet Charm Mist',
    descJa: 'メロメロ・密会持続 +3秒/Lv',
    descEn: 'Romance & Rendezvous +3s/Lv',
  },
  {
    id: 'rose_starter',
    maxLevel: 2,
    baseCost: 750,
    icon: '🌹',
    nameJa: '開幕バラの花束',
    nameEn: 'Starter Rose Bouquet',
    descJa: '毎夜開始時にバラの花束 +1本/Lv',
    descEn: 'Start each night with +1 Rose Bouquet/Lv',
  },
  {
    id: 'decoy_mannequin',
    maxLevel: 2,
    baseCost: 850,
    icon: '🧍',
    nameJa: '偽マネキンおとり',
    nameEn: 'Decoy Mannequin',
    descJa: '看守を騙すおとりマネキン +1体/Lv',
    descEn: 'Deployable guard-baiting Decoy +1/Lv',
  },
];

export interface AchievementMeta {
  id: AchievementId;
  icon: string;
  titleJa: string;
  titleEn: string;
  descJa: string;
  descEn: string;
}

export const ACHIEVEMENTS: readonly AchievementMeta[] = [
  {
    id: 'ghost_clear',
    icon: '👻',
    titleJa: '完全隠密ゴースト',
    titleEn: 'Untouchable Ghost',
    descJa: '一度も現行犯で見つからずステージクリア',
    descEn: 'Clear any night with zero alerts.',
  },
  {
    id: 'banana_master',
    icon: '🍌',
    titleJa: 'バナナの魔術師',
    titleEn: 'Slipstick Maestro',
    descJa: 'バナナの皮で累計3回以上転倒させる',
    descEn: 'Trip guards or rivals 3 times with banana peels.',
  },
  {
    id: 'director_romance',
    icon: '👑',
    titleJa: '所長を落とした罪な奴',
    titleEn: 'Heartbreaker of the Top',
    descJa: '最高権力者・所長を恋文でメロメロにする',
    descEn: 'Charm Director Victoria with a love letter.',
  },
  {
    id: 's_rank_star',
    icon: '⭐',
    titleJa: '一面Sランクの申し子',
    titleEn: 'S-Rank Superstar',
    descJa: 'いずれかの夜でSランク評価を達成',
    descEn: 'Earn an S Rank on any stage.',
  },
  {
    id: 'foil_collector',
    icon: '✨',
    titleJa: '箔押しパパラッチ',
    titleEn: 'Gold Foil Collector',
    descJa: '生激写で箔押しカードを3種以上獲得',
    descEn: 'Collect 3+ Gold Foil cards via Live Snap.',
  },
  {
    id: 'album_god',
    icon: '🏆',
    titleJa: '真・朝刊神コンプリート',
    titleEn: 'True Press God',
    descJa: '激写図鑑の全12種カードを完全解放',
    descEn: 'Unlock all 12 Scoop Album cards.',
  },
];

export function loadScoopBank(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = Number(window.localStorage.getItem(SHOP_WALLET_KEY));
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

export function saveScoopBank(amount: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      SHOP_WALLET_KEY,
      String(Math.max(0, Math.floor(amount))),
    );
  } catch {}
}

export function loadUpgrades(): UpgradeLevels {
  const defaults: UpgradeLevels = {
    sneak_shoes: 0,
    pro_camera: 0,
    sweet_aroma: 0,
    rose_starter: 0,
    decoy_mannequin: 0,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(SHOP_UPGRADES_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      sneak_shoes: Math.min(3, Math.max(0, Number(parsed?.sneak_shoes) || 0)),
      pro_camera: Math.min(3, Math.max(0, Number(parsed?.pro_camera) || 0)),
      sweet_aroma: Math.min(3, Math.max(0, Number(parsed?.sweet_aroma) || 0)),
      rose_starter: Math.min(2, Math.max(0, Number(parsed?.rose_starter) || 0)),
      decoy_mannequin: Math.min(
        2,
        Math.max(0, Number(parsed?.decoy_mannequin) || 0),
      ),
    };
  } catch {
    return defaults;
  }
}

export function saveUpgrades(up: UpgradeLevels): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SHOP_UPGRADES_KEY, JSON.stringify(up));
  } catch {}
}

export function loadAchievements(): AchievementId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set<string>(ACHIEVEMENTS.map((a) => a.id));
    return parsed.filter(
      (x): x is AchievementId => typeof x === 'string' && valid.has(x),
    );
  } catch {
    return [];
  }
}

export function saveAchievements(ids: AchievementId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(ids));
  } catch {}
}

export function incrementBananaSlipTotal(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 1;
    const cur = Number(window.localStorage.getItem(BANANA_COUNT_KEY)) || 0;
    const next = cur + 1;
    window.localStorage.setItem(BANANA_COUNT_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export function computeStageRank(
  stageScoop: number,
  targetScoop: number,
  elapsedSec: number,
): StageRank {
  if (stageScoop >= targetScoop * 1.45 || (stageScoop >= targetScoop * 1.15 && elapsedSec <= 55)) {
    return 'S';
  }
  if (stageScoop >= targetScoop * 1.1 || elapsedSec <= 75) {
    return 'A';
  }
  return 'B';
}

export function loadStageRecords(): Record<number, StageRecord> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(STAGE_RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<number, StageRecord>;
  } catch {
    return {};
  }
}

export function saveStageRecord(
  level: number,
  score: number,
  elapsedSec: number,
  rank: StageRank,
): Record<number, StageRecord> {
  const rankOrder: Record<StageRank, number> = {B: 1, A: 2, S: 3};
  const all = loadStageRecords();
  const prev = all[level];
  const next: StageRecord = prev
    ? {
        bestScore: Math.max(prev.bestScore, score),
        bestTimeSec: Math.min(prev.bestTimeSec, Math.max(1, Math.round(elapsedSec))),
        rank: rankOrder[rank] >= rankOrder[prev.rank] ? rank : prev.rank,
      }
    : {
        bestScore: score,
        bestTimeSec: Math.max(1, Math.round(elapsedSec)),
        rank,
      };
  all[level] = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STAGE_RECORDS_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {}
  return all;
}

export function loadMaxUnlockedStage(totalLevels: number): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 1;
    const raw = Number(window.localStorage.getItem(MAX_STAGE_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 1) {
      return Math.min(totalLevels, Math.floor(raw));
    }
    return 1;
  } catch {
    return 1;
  }
}

export function saveMaxUnlockedStage(stage: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cur = Number(window.localStorage.getItem(MAX_STAGE_STORAGE_KEY)) || 1;
    if (stage > cur) {
      window.localStorage.setItem(MAX_STAGE_STORAGE_KEY, String(stage));
    }
  } catch {}
}

function loadCardIdList(key: string): ScoopCardId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validIds = new Set<string>(SCOOP_CARDS.map((c) => c.id));
    return parsed.filter(
      (x): x is ScoopCardId => typeof x === 'string' && validIds.has(x),
    );
  } catch {
    return [];
  }
}

export function loadUnlockedAlbum(): ScoopCardId[] {
  return loadCardIdList(ALBUM_STORAGE_KEY);
}

export function saveUnlockedAlbum(ids: ScoopCardId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ALBUM_STORAGE_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadFoilAlbum(): ScoopCardId[] {
  return loadCardIdList(FOIL_STORAGE_KEY);
}

export function saveFoilAlbum(ids: ScoopCardId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FOIL_STORAGE_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadSelectedOutfit(): PlayerOutfitId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'default';
    const raw = window.localStorage.getItem(OUTFIT_STORAGE_KEY);
    if (
      raw === 'default' ||
      raw === 'gold_suit' ||
      raw === 'legend_paparazzi'
    ) {
      return raw;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

export function saveSelectedOutfit(id: PlayerOutfitId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(OUTFIT_STORAGE_KEY, id);
  } catch {}
}
