import type {
  AccessoryId,
  AccessoryLoadout,
  AccessorySlot,
  AchievementId,
  BingoCellId,
  CareerStats,
  ChallengeModifierId,
  CustomPaletteId,
  DailyMissionKind,
  DailyMissionState,
  DirectiveCardId,
  EndingId,
  GadgetMode,
  HallOfFameEntry,
  LightingTintId,
  MvpSummary,
  NpcRole,
  OmikujiLuckId,
  OmikujiState,
  PaperStyle,
  PlayerOutfitId,
  ScoopCardId,
  ScoopRarity,
  SeasonTheme,
  ShakeLevel,
  StageRank,
  StageRecord,
  TabloidIssue,
  TouchButtonSize,
  TouchLayoutPreset,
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
    id: 'detective_coat',
    unlockCount: 2,
    nameJa: '名探偵トレンチコート',
    nameEn: 'Detective Trench Coat',
    perkJa: 'アクション範囲 +15%',
    perkEn: 'Action Range +15%',
    clothesColor: '#b45309',
    pantsColor: '#451a03',
    accentColor: '#fde68a',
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
    id: 'sakura_kimono',
    unlockCount: 6,
    nameJa: '夜桜ロマンス振袖',
    nameEn: 'Sakura Night Kimono',
    perkJa: '恋愛スクープ +15%♡',
    perkEn: 'Romance Scoops +15% ♡',
    clothesColor: '#f472b6',
    pantsColor: '#831843',
    accentColor: '#fbcfe8',
  },
  {
    id: 'cyber_neon_jacket',
    unlockCount: 8,
    nameJa: 'サイバーネオン衣装',
    nameEn: 'Cyber Neon Jacket',
    perkJa: '移動速度 +12%＆範囲 +10%',
    perkEn: 'Speed +12% & Range +10%',
    clothesColor: '#06b6d4',
    pantsColor: '#0f172a',
    accentColor: '#67e8f9',
  },
  {
    id: 'legend_paparazzi',
    unlockCount: 10,
    nameJa: '伝説のパパラッチ礼服',
    nameEn: 'Legend Paparazzi Tux',
    perkJa: '開幕変装15s＆範囲+25%',
    perkEn: 'Start Disguise 15s & Range +25%',
    clothesColor: '#be123c',
    pantsColor: '#09090b',
    accentColor: '#facc15',
  },
  {
    id: 'royal_tuxedo',
    unlockCount: 13,
    nameJa: '舞踏会タキシード',
    nameEn: 'Royal Gala Tuxedo',
    perkJa: '全スクープ得点 +12%',
    perkEn: 'All Scoop Pts +12%',
    clothesColor: '#f8fafc',
    pantsColor: '#1e1b4b',
    accentColor: '#facc15',
  },
  {
    id: 'phantom_ninja',
    unlockCount: 16,
    nameJa: '影の怪盗シノビ装束',
    nameEn: 'Shadow Shinobi Suit',
    perkJa: '速度+18%＆足音ほぼ無音',
    perkEn: 'Speed +18% & Silent Steps',
    clothesColor: '#1e293b',
    pantsColor: '#09090b',
    accentColor: '#38bdf8',
  },
  {
    id: 'disco_star',
    unlockCount: 20,
    nameJa: 'ミッドナイトディスコ',
    nameEn: 'Midnight Disco Star',
    perkJa: '恋愛＆全得点 +15%',
    perkEn: 'All Scoops +15% ♪',
    clothesColor: '#a855f7',
    pantsColor: '#3b0764',
    accentColor: '#fde047',
  },
  {
    id: 'rainbow_emperor',
    unlockCount: 25,
    nameJa: '真・朝刊神インペリアル',
    nameEn: 'Imperial Press God',
    perkJa: '速度+20%＆範囲+25%＆+18%',
    perkEn: 'Speed+20% Range+25% Pts+18%',
    clothesColor: '#ec4899',
    pantsColor: '#1e1b4b',
    accentColor: '#fef08a',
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
    hintJa: '第2〜6夜のライバル記者囚人を不意打ちまたは恋文で攻略する',
    hintEn: 'Ambush or charm the Rival Paparazzi in Nights 2–6.',
    exif: 'CAM-07 • 70mm f/2.0 • ISO 1600',
  },
  {
    id: 'ocean_panic',
    rarity: 'SR',
    stars: 4,
    titleJa: '海上＆天空プリズン大パニック!!',
    titleEn: 'Ocean & Sky Prison Panic!!',
    captionJa: '豪華護送フェリーや監視飛行船の甲板で大騒動！波も雲も揺れる特大スクープ！',
    captionEn: 'Deck-shaking chaos aboard the Prison Cruise Ferry & Sky Airship!',
    hintJa: 'EX第5夜（フェリー）またはEX第6夜（飛行船）で特大スクープを発生させる',
    hintEn: 'Trigger a major scoop on Night 5 (Ferry) or Night 6 (Airship).',
    exif: 'SEA-AIR • 28mm f/1.8 • ISO 2000',
  },
  {
    id: 'flashbang_escape',
    rarity: 'SR',
    stars: 4,
    titleJa: '閃光フラッシュ・電撃大逆転!!',
    titleEn: 'Strobe Flashbang Escape!!',
    captionJa: '包囲網をパパラッチの強烈フラッシュ一発で無力化！眩しすぎる神回避！',
    captionEn: 'Blinded the entire guard squad with one legendary paparazzi strobe!',
    hintJa: 'Fキー（モバイル⚡閃光）のフラッシュ目潰しで看守をスタンさせる',
    hintEn: 'Stun pursuing guards using the Camera Flashbang (F / ⚡).',
    exif: 'STROBE • 1/4000s • ISO 400',
  },
  {
    id: 'wax_wipeout',
    rarity: 'SR',
    stars: 4,
    titleJa: 'ピカピカ床ワックス連続大滑走!!',
    titleEn: 'Floor Wax Chain Wipeout!!',
    captionJa: '磨き上げられた床ワックスの上で看守たちが華麗に連続スリップ！爆笑の一枚！',
    captionEn: 'Guards ice-skating into a slapstick pileup on freshly waxed floors!',
    hintJa: '清掃員ワックス（🧹）の滑走ゾーンで看守を転倒させる',
    hintEn: 'Trip a guard with the Janitor Wax Slick (🧹).',
    exif: 'SLIP-01 • 35mm f/2.0 • ISO 1600',
  },
  {
    id: 'sky_parachute_escape',
    rarity: 'SR',
    stars: 4,
    titleJa: '天空飛行船パラシュート大脱出!!',
    titleEn: 'Sky Airship Parachute Escape!!',
    captionJa: '雲海の上からパラシュートで舞い降りる伝説のスクープ特派員を激写!!',
    captionEn: 'Leaping off the Sky Airship with front-page scoops in hand!!',
    hintJa: 'EX第6夜・天空の監視飛行船をクリアする',
    hintEn: 'Clear EX Night 6 (Sky Airship Prison).',
    exif: 'SKY-06 • 24mm f/2.0 • ALT 3000m',
  },
  {
    id: 'rose_smoke_phantom',
    rarity: 'SR',
    stars: 4,
    titleJa: 'バラ色煙幕のファントム怪盗♡',
    titleEn: 'Rose Smoke Phantom ♡',
    captionJa: '甘い香りのローズ煙幕の中から現れ、華麗に恋文を届けて消える幻の怪盗！',
    captionEn: 'Vanished into a fragrant rose smoke cloud while charming the room ♡',
    hintJa: '煙幕パフューム（🌸）を展開して視界を遮断する',
    hintEn: 'Deploy a Rose Perfume Smoke Bomb (🌸) to cloak yourself.',
    exif: 'MIST-08 • 50mm f/1.4 • ISO 3200',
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
    id: 'shutter_duel_win',
    rarity: 'SSR',
    stars: 5,
    titleJa: '宿敵との0.1秒シャッター決闘!!',
    titleEn: '0.1s Quick-Draw Shutter Duel!!',
    captionJa: '宿敵パパラッチ・ジロウとの一騎打ちを神速シャッターで制した伝説の瞬間！',
    captionEn: 'Beat Arch-Rival Jiro to the draw in a lightning-fast shutter duel!',
    hintJa: '宿敵ジロウとの「シャッター早押し決闘」に勝利する',
    hintEn: 'Win a Quick-Draw Shutter Duel against Rival Jiro.',
    exif: 'DUEL-EX • 1/8000s • RAW',
  },
  {
    id: 'hypno_disco_chorus',
    rarity: 'SSR',
    stars: 5,
    titleJa: '催眠ディスコ大合唱ナイト♪',
    titleEn: 'Hypno Disco Chorus Night ♪',
    captionJa: 'ミステリオの催眠術で看守も番長も全員ノリノリ大合唱の珍事!!',
    captionEn: 'Mysterio’s hypnosis turned the entire guard shift into a disco chorus ♪',
    hintJa: '催眠マジシャン・ミステリオに話しかけて全員ダンスを発動する',
    hintEn: 'Trigger Hypnotist Mysterio’s Dance Wave.',
    exif: 'MAGIC-7 • 35mm f/1.4 • NEON',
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
  {
    id: 'crowd_panic_mob',
    rarity: 'UR',
    stars: 6,
    titleJa: '【満員御礼】ヤジ馬大パニック特大号!!',
    titleEn: '[SOLD OUT] Mob Spectator Panic!!',
    captionJa: '修羅場とダンスに野次馬看守まで殺到し現場は拍手喝采の大パニック!!',
    captionEn: 'Bystander guards swarmed the drama cheering & clapping in total chaos!!',
    hintJa: '修羅場や催眠ダンスで野次馬観客AIを2人以上呼び寄せる',
    hintEn: 'Draw 2+ Spectator NPCs to watch a Love Triangle or Hypno Dance.',
    exif: 'MOB-UR • 24mm f/1.0 • LIVE',
  },
  {
    id: 'ice_castle_escape',
    rarity: 'SR',
    stars: 4,
    titleJa: '極寒アルプス・雪上報道車大脱出!!',
    titleEn: 'Alpine Ice Castle Snowcat Escape!!',
    captionJa: '吹雪舞う氷の城を滑走突破！暖炉の影から雪上車で特ダネを運び出した!!',
    captionEn: 'Drifted across frozen prison halls and escaped in the Press Snowcat!!',
    hintJa: 'EX第8夜・真夜中の氷の城をクリアする',
    hintEn: 'Clear EX Night 8 (Midnight Ice Castle).',
    exif: 'ICE-08 • 28mm f/1.8 • -15°C',
  },
  {
    id: 'firecracker_chaos',
    rarity: 'SR',
    stars: 4,
    titleJa: 'リモコン爆竹・紙吹雪ドッキリ大混乱!!',
    titleEn: 'Remote Firecracker Confetti Chaos!!',
    captionJa: '突如響き渡る大爆音と紙吹雪に、看守たちが一斉に大慌てで駆け寄る決定的瞬間！',
    captionEn: 'A delayed confetti blast sent the entire guard patrol running the wrong way!',
    hintJa: 'リモコン爆竹（🧨）で看守を2人以上同時に陽動する',
    hintEn: 'Distract 2+ guards at once with a Remote Firecracker (🧨).',
    exif: 'POP-99 • 35mm f/2.0 • BOOM',
  },
  {
    id: 'junior_haru_assist',
    rarity: 'SSR',
    stars: 5,
    titleJa: '後輩記者ハル・奇跡のダブルアングル激写!!',
    titleEn: 'Junior Haru’s Miracle Dual-Angle Snap!!',
    captionJa: 'おっちょこちょいな後輩記者が奇跡のサブカメラ構図でスクープを援護射撃📸!!',
    captionEn: 'Clumsy Junior Reporter Haru nailed the perfect secondary camera angle 📸!!',
    hintJa: '新人記者・ハル（EX第4/8/9夜・ボスラッシュ）の追撃激写アシストを発動させる',
    hintEn: 'Trigger Junior Reporter Haru’s auto-snap assist near active drama.',
    exif: 'DUO-CAM • 50mm f/1.2 • SYNC',
  },
  {
    id: 'boss_rush_champion',
    rarity: 'UR',
    stars: 6,
    titleJa: '【伝説制覇】ボスラッシュ完全攻略グランドチャンピオン!!',
    titleEn: '[GRAND CHAMP] Boss Rush Arena Conquered!!',
    captionJa: '所長・看守長・番長・宿敵・番犬が全員集結した地獄のアリーナを華麗に完全制覇!!',
    captionEn: 'Outsmarted every Prison Boss, Rival & K9 simultaneously in the Grand Arena!!',
    hintJa: 'エンドレス・ボスラッシュモード（🔥）をクリアする',
    hintEn: 'Clear Endless Boss Rush Mode (🔥).',
    exif: 'CHAMP • 85mm f/1.0 • GOLD',
  },
  {
    id: 'space_shuttle_escape',
    rarity: 'UR',
    stars: 6,
    titleJa: '【銀河一面】軌道監獄シャトル大発射!!',
    titleEn: '[GALACTIC FRONT PAGE] Orbital Shuttle Liftoff!!',
    captionJa: '無重力バウンスと高速コンベアを制覇し、宇宙報道シャトルで銀河中へ特ダネ生中継!!',
    captionEn: 'Mastered zero-G bounce pads & blasted off aboard the Press Shuttle!!',
    hintJa: 'EX第10夜・スターライト軌道監獄をクリアする',
    hintEn: 'Clear EX Night 10 (Starlight Orbital Prison).',
    exif: 'ORB-10 • 24mm f/1.0 • ZERO-G',
  },
  {
    id: 'sweeper_bot_short',
    rarity: 'SR',
    stars: 4,
    titleJa: 'お掃除ロボ看守・バナナ感電大スピン!!',
    titleEn: 'Sweeper Bot Banana Short-Circuit!!',
    captionJa: '鉄壁の自律ロボット看守がバナナの皮1枚でバチバチ大回転ショートする衝撃の一枚！',
    captionEn: 'Unstoppable Sweeper Guard Bot spun out in sparks on a single banana peel!',
    hintJa: 'お掃除ロボ看守（EX第7/10夜・ボスラッシュ）にバナナの皮を踏ませる',
    hintEn: 'Trip Sweeper Guard Bot #9 on a Banana Peel (🍌).',
    exif: 'BOT-09 • 50mm f/1.8 • SPARK',
  },
  {
    id: 'holo_decoy_prank',
    rarity: 'SR',
    stars: 4,
    titleJa: '変装ホログラム分身・全カメラ完全ジャック!!',
    titleEn: 'Hologram Clone Hijacks Every Camera!!',
    captionJa: '踊る3D分身ホログラムに看守も監視カメラも総動員でロックオンされた爆笑の瞬間！',
    captionEn: 'Guards and security cameras locked onto a dancing 3D hologram clone!',
    hintJa: '変装ホログラム装置（🪞）で分身を投影する',
    hintEn: 'Deploy a Holo-Decoy Projector (🪞) to distract guards & cameras.',
    exif: 'HOLO-3D • 35mm f/1.4 • CYAN',
  },
  {
    id: 'sakura_balloon_romance',
    rarity: 'SSR',
    stars: 5,
    titleJa: '夜桜と湯けむり・報道熱気球ロマンス脱出♡',
    titleEn: 'Sakura Steam Hot-Air Balloon Escape ♡',
    captionJa: '舞い散る桜吹雪と足湯の湯けむりの中、熱気球から一面スクープを撒き散らす名場面！',
    captionEn: 'Drifting above sakura petals & footbath mist in the Press Hot-Air Balloon ♡',
    hintJa: 'EX第9夜・サクラ足湯の湯けむり中庭をクリアする',
    hintEn: 'Clear EX Night 9 (Sakura Footbath Courtyard).',
    exif: 'SAKURA • 50mm f/1.2 • SPRING',
  },
  {
    id: 'drone_supply_heist',
    rarity: 'SR',
    stars: 4,
    titleJa: '怪盗ドローン補給便・空中キャッチ激写!!',
    titleEn: 'Aerial Drone Supply Mid-Air Catch!!',
    captionJa: '真夜中の監獄へパラシュート投下された秘密ガジェット箱を華麗に回収した瞬間！',
    captionEn: 'Snagged a parachuted gadget supply crate right in front of patrolling guards!',
    hintJa: '怪盗ドローン補給箱（🎁）を回収する',
    hintEn: 'Collect an Aerial Press Drone Supply Crate (🎁).',
    exif: 'DRONE • 28mm f/1.8 • DROP',
  },
  {
    id: 'mascot_cat_miracle',
    rarity: 'SR',
    stars: 4,
    titleJa: '看板猫ミケのラッキー奇跡＆番犬ほっこり♡',
    titleEn: 'Mascot Cat Mike’s Lucky Miracle ♡',
    captionJa: '看板猫ミケをなでた瞬間、強面の番犬たちまで笑顔で和んでしまった癒やしの一枚♡',
    captionEn: 'One pet for Mascot Cat Mike charmed the entire K9 squad into purring bliss ♡',
    hintJa: 'フロアを散歩する看板猫・ミケ（🐱）をE/Kでなでる',
    hintEn: 'Pet stray Mascot Cat Mike (🐱) with E/K.',
    exif: 'NEKO-7 • 85mm f/1.4 • LUCKY',
  },
  {
    id: 'megaphone_love_chorus',
    rarity: 'SSR',
    stars: 5,
    titleJa: 'ラブレター・メガホン大合唱ロマンス砲!!',
    titleEn: 'Love Letter Megaphone Chorus Blast!!',
    captionJa: 'フロア中に響き渡る愛のポエム一斉放送で、看守たちが次々恋に落ちる名シーン！',
    captionEn: 'Amplified love poems swept the entire cellblock into instant romance!',
    hintJa: 'ラブレター・メガホン（📣）で複数NPCを同時に魅了する',
    hintEn: 'Charm 2+ NPCs at once with the Love Letter Megaphone (📣).',
    exif: 'MEGA-♡ • 35mm f/1.2 • STEREO',
  },
  {
    id: 'buzzer_beater_scoop',
    rarity: 'UR',
    stars: 6,
    titleJa: '【残り10秒】ギリギリ入稿ブザービート伝説!!',
    titleEn: '[FINAL 10s] Buzzer-Beater Deadline Miracle!!',
    captionJa: '朝刊印刷締め切り残り数秒で滑り込んだ奇跡のスクープ！編集部が総立ち拍手喝采!!',
    captionEn: 'Delivered tomorrow’s front page with seconds left on the printing press clock!!',
    hintJa: '制限時間残り10秒以内でゴールへ飛び込む',
    hintEn: 'Reach the extraction goal with 10 seconds or less left!',
    exif: 'BUZZER • 1/8000s • CLUTCH',
  },
  {
    id: 'undersea_sub_escape',
    rarity: 'UR',
    stars: 6,
    titleJa: '【深海特ダネ】海底ガラスドーム潜水艇大脱出!!',
    titleEn: '[ABYSSAL SCOOP] Undersea Dome Sub Escape!!',
    captionJa: '輝く深海魚が舞う海底ガラス監獄を突破！報道潜水艇で特大スクープを浮上送信!!',
    captionEn: 'Escaped the glowing ocean glass prison aboard the Press Submarine!!',
    hintJa: 'EX第11夜・海底ガラスドーム監獄をクリアする',
    hintEn: 'Clear EX Night 11 (Abyssal Glass Dome Prison).',
    exif: 'SUB-11 • 24mm f/1.0 • -3000m',
  },
  {
    id: 'orient_express_heist',
    rarity: 'SSR',
    stars: 5,
    titleJa: '豪華オリエント監獄特急・疾走スクープ劇!!',
    titleEn: 'Orient Prison Express Midnight Heist!!',
    captionJa: '星降る夜を疾走する豪華列車の食堂車で恋と強奪が交差する世紀のミステリー!!',
    captionEn: 'Romance & gear heists colliding aboard the speeding Orient Prison Express!!',
    hintJa: 'EX第12夜・豪華オリエント監獄特急をクリアする',
    hintEn: 'Clear EX Night 12 (Orient Prison Express).',
    exif: 'EXP-12 • 35mm f/1.4 • 180km/h',
  },
  {
    id: 'circus_bigtop_chaos',
    rarity: 'SSR',
    stars: 5,
    titleJa: '真夜中のサーカス大テント・爆笑曲芸スクープ!!',
    titleEn: 'Midnight Circus Big-Top Acrobat Chaos!!',
    captionJa: 'トランポリン跳躍と名馬プリンス＆大砲脱出で監獄サーカスが喝采の渦に!!',
    captionEn: 'Trampoline leaps, Royal Horse Prince & grand circus big-top madness!!',
    hintJa: 'EX第13夜・真夜中のサーカス大テント監獄をクリアする',
    hintEn: 'Clear EX Night 13 (Midnight Circus Big-Top).',
    exif: 'BIGTOP • 28mm f/1.2 • SHOWTIME',
  },
  {
    id: 'invis_cloak_phantom',
    rarity: 'SR',
    stars: 4,
    titleJa: '透明マント完全潜入・誰も見えない怪盗記者!!',
    titleEn: 'Invisibility Cloak Phantom Infiltration!!',
    captionJa: '看守の目の前も監視カメラもレーザー網も完全透明ですり抜ける幻の怪盗スタイル！',
    captionEn: 'Glided straight past guards, cameras & lasers in a shimmering invisibility cloak!',
    hintJa: '透明マント（👻）を発動する',
    hintEn: 'Activate the Invisibility Cloak gadget (👻).',
    exif: 'GHOST • 50mm f/1.4 • STEALTH',
  },
  {
    id: 'ninja_kite_escape',
    rarity: 'SSR',
    stars: 5,
    titleJa: 'からくり忍者屋敷・大凧グライダー脱出!!',
    titleEn: 'Ninja Mansion Giant Kite Glider Escape!!',
    captionJa: '畳廊下とからくり扉を忍び足で突破！大凧に乗って満月の夜空へ華麗に飛翔!!',
    captionEn: 'Out-stealthed the Ninja Mansion & soared into the moonlight on a Giant Kite!!',
    hintJa: 'EX第14夜・からくり忍者屋敷プリズンをクリアする',
    hintEn: 'Clear EX Night 14 (Karakuri Ninja Mansion Prison).',
    exif: 'NINJA-14 • 28mm f/1.4 • MOON',
  },
  {
    id: 'sky_jungle_heist',
    rarity: 'SSR',
    stars: 5,
    titleJa: '空中植物園ジャングル・ツタ脱出スクープ!!',
    titleEn: 'Sky Botanical Jungle Vine Escape Scoop!!',
    captionJa: '巨大シダと黄金ランが咲き誇る天空ジャングルで特大スクープを鮮やかに収穫!!',
    captionEn: 'Swung past towering vines & neon orchids in the Sky Botanical Prison!!',
    hintJa: 'EX第15夜・空中植物園ジャングル監獄をクリアする',
    hintEn: 'Clear EX Night 15 (Sky Botanical Jungle Prison).',
    exif: 'JUNGLE-15 • 35mm f/1.2 • FLORA',
  },
  {
    id: 'heart_bubble_fever',
    rarity: 'SR',
    stars: 4,
    titleJa: 'ハート型シャボン玉マシン・連続メロメロ泡!!',
    titleEn: 'Heart Bubble Machine Endless Charm!!',
    captionJa: 'ふわふわ舞うピンクのハート泡に触れた看守たちが次々うっとり恋に落ちる夢空間♡',
    captionEn: 'Floating pink heart bubbles charmed every guard who wandered through ♡',
    hintJa: 'ハート型シャボン玉マシン（🫧）で看守を魅了する',
    hintEn: 'Charm a guard with the Heart Bubble Machine (🫧).',
    exif: 'BUBBLE • 50mm f/1.2 • PINK',
  },
  {
    id: 'love_square_chaos',
    rarity: 'UR',
    stars: 6,
    titleJa: '【伝説の四角関係】4人入り乱れ超修羅場スクープ!!',
    titleEn: '[LEGENDARY LOVE SQUARE] 4-Way Mega-Chaos!!',
    captionJa: '三角関係を超えた前代未聞の4人同時大修羅場!! プリズン日報は即日500万部増刷!!',
    captionEn: 'Four hearts collided at once in the wildest midnight love square ever printed!!',
    hintJa: '同時に4人以上をメロメロ・密会・修羅場状態にする',
    hintEn: 'Have 4+ NPCs simultaneously Charmed, Rendezvous, or in a Love Triangle!',
    exif: 'QUAD-UR • 24mm f/1.0 • +750PT',
  },
  {
    id: 'clock_gear_escape',
    rarity: 'SSR',
    stars: 5,
    titleJa: '大時計塔・歯車スローモ大脱出!!',
    titleEn: 'Grand Clocktower Gear Slow-Mo Escape!!',
    captionJa: '大鐘が鳴り響き全看守が停止した一瞬を突き、回転歯車の上から熱気球へ飛翔!!',
    captionEn: 'Struck the midnight chime, froze the shift & escaped atop spinning gears!!',
    hintJa: 'EX第16夜・大時計塔の歯車監獄をクリアする',
    hintEn: 'Clear EX Night 16 (Grand Clocktower Gears).',
    exif: 'CLOCK-16 • 35mm f/1.4 • CHIME',
  },
  {
    id: 'pyramid_pharaoh_scoop',
    rarity: 'SSR',
    stars: 5,
    titleJa: '黄金ピラミッド・ファラオ秘宝特ダネ!!',
    titleEn: 'Golden Pyramid Pharaoh Vault Scoop!!',
    captionJa: '石像ポーズで看守の目を欺き、古代ピラミッドの黄金スクープを奪還!!',
    captionEn: 'Froze as a Pharaoh statue & stole tomorrow’s golden front page!!',
    hintJa: 'EX第17夜・黄金ピラミッド遺跡監獄をクリアする',
    hintEn: 'Clear EX Night 17 (Golden Pyramid Ruins).',
    exif: 'GOLD-17 • 28mm f/1.8 • SAND',
  },
  {
    id: 'sweets_choco_heist',
    rarity: 'SSR',
    stars: 5,
    titleJa: 'スイーツ工場・プリンコンベア大騒動!!',
    titleEn: 'Sweets Factory Pudding Belt Heist!!',
    captionJa: '逆転コンベアと巨大ケーキの香りで全看守を骨抜きにした甘すぎる怪盗劇♡',
    captionEn: 'Flipped pudding belts & sweet cake aromas turned the factory upside down ♡',
    hintJa: 'EX第18夜・スイーツ工場プリズンをクリアする',
    hintEn: 'Clear EX Night 18 (Sweets Factory Prison).',
    exif: 'SWEET-18 • 50mm f/1.4 • CHOCO',
  },
  {
    id: 'library_secret_vault',
    rarity: 'SSR',
    stars: 5,
    titleJa: '図書館ラビリンス・回転暖炉の極秘文書!!',
    titleEn: 'Grand Library Secret Fireplace Archive!!',
    captionJa: '隠し本棚と回転暖炉の奥に眠っていた世紀の極秘スクープを新聞印刷機で号外発行!!',
    captionEn: 'Printed tomorrow’s forbidden archive scoop straight from the library press!!',
    hintJa: 'EX第19夜・図書館ラビリンス監獄をクリアする',
    hintEn: 'Clear EX Night 19 (Grand Library Labyrinth).',
    exif: 'BOOK-19 • 35mm f/1.2 • ARCHIVE',
  },
  {
    id: 'lunar_rover_escape',
    rarity: 'UR',
    stars: 6,
    titleJa: '【第20夜完走】月面ルナベース・ローバー大脱出!!',
    titleEn: '[NIGHT 20 FINALE] Lunar Base Moon Rover Escape!!',
    captionJa: '低重力ジャンプと月面テレポーターを制覇し、地球へ全宇宙一の特ダネを生送信!!',
    captionEn: 'Mastered low-G jumps & lunar gates—broadcasting from the Moon to Earth!!',
    hintJa: 'EX第20夜・月面プリズン・ルナベースをクリアする',
    hintEn: 'Clear EX Night 20 (Lunar Base Moon Prison).',
    exif: 'MOON-20 • 24mm f/1.0 • 1/6G',
  },
  {
    id: 'infinite_dungeon_king',
    rarity: 'UR',
    stars: 6,
    titleJa: '【無限ダンジョン制覇】終わりなき監獄の伝説王!!',
    titleEn: '[INFINITE DUNGEON] Endless Roguelite King!!',
    captionJa: '自動生成され続ける無限監獄フロアを華麗に突破し続ける不滅のスクープ皇帝!!',
    captionEn: 'Conquered procedural roguelite prison floors with unstoppable flair!!',
    hintJa: '無限ダンジョン監獄モード（♾️）でフロアを突破する',
    hintEn: 'Clear a floor in Procedural Infinite Dungeon Mode (♾️).',
    exif: 'INF-100 • 24mm f/1.0 • ENDLESS',
  },
  {
    id: 'inspector_grande_scoop',
    rarity: 'UR',
    stars: 6,
    titleJa: '【極秘特ダネ】鬼査察官グランデを完全籠絡!!',
    titleEn: '[TOP SECRET UR] Inspector Grande Outsmarted!!',
    captionJa: '国家レベルの極秘査察官グランデすら恋文と不意打ちの餌食に!! 全国号外確定!!',
    captionEn: 'Even the legendary Chief Inspector Grande fell for your front-page heist!!',
    hintJa: '極秘査察官・グランデを恋文または不意打ちで攻略する',
    hintEn: 'Charm or ambush Chief Inspector Grande.',
    exif: 'VIP-174 • 85mm f/1.0 • SECRET',
  },
  {
    id: 'panda_peace_hug',
    rarity: 'SR',
    stars: 4,
    titleJa: 'お昼寝パンダ・モフの究極もふもふ停戦♡',
    titleEn: 'Nap Panda Mofu’s Ultimate Fluffy Truce ♡',
    captionJa: 'モフモフのパンダを抱きしめた瞬間、フロア中の警戒警報がすべて和みムードに♡',
    captionEn: 'One hug with sleepy Panda Mofu reset every prison alert to peaceful bliss ♡',
    hintJa: 'お昼寝パンダ・モフ（🐼）にE/Kで抱きつく',
    hintEn: 'Hug sleepy Nap Panda Mofu (🐼) with E/K.',
    exif: 'PANDA • 50mm f/1.4 • FLUFFY',
  },
  {
    id: 'live_tv_broadcast',
    rarity: 'SSR',
    stars: 5,
    titleJa: 'TV局美人アナ・リナ緊急生中継コラボ!!',
    titleEn: 'Live TV Breaking Broadcast with Anchor Rina!!',
    captionJa: '全国ネットの緊急生中継カメラがあなたの神スクープを1.5倍ボーナスで実況放送!!',
    captionEn: 'Nationwide breaking TV coverage boosted every scoop by 1.5x live on air!!',
    hintJa: 'テレビ局アナウンサー・リナ（📺）にE/Kで生中継を依頼する',
    hintEn: 'Start a Live TV Broadcast with Anchor Rina (📺) using E/K.',
    exif: 'ON-AIR • 35mm f/1.2 • 4K LIVE',
  },
  {
    id: 'grand_cast_parade',
    rarity: 'UR',
    stars: 6,
    titleJa: '【200案記念】全キャスト大集合グランドパレード!!',
    titleEn: '[ALL-STAR UR] Grand Finale Cast Parade!!',
    captionJa: '所長も番長もハッカーも動物たちも全員集合！朝刊一面を祝う伝説のカーニバル!!',
    captionEn: 'Every guard, inmate, rival & animal gathered in a joyous front-page parade!!',
    hintJa: '名鑑または勝利画面の「全員集合グランドパレード」を再生する',
    hintEn: 'Play the Grand Finale Cast Parade from Cast Encyclopedia or Victory!',
    exif: 'PARADE • 24mm f/1.0 • ALL-STAR',
  },
  {
    id: 'whoopee_embarrassment',
    rarity: 'SR',
    stars: 4,
    titleJa: 'ブーブークッション大赤面スクープ!!',
    titleEn: 'Whoopee Cushion Blushing Scandal!!',
    captionJa: '威厳ある看守がブーブークッションを踏んで大赤面フリーズ！爆笑の決定的瞬間！',
    captionEn: 'Stern officer stepped on a Whoopee Cushion & froze in blushing panic!',
    hintJa: 'ブーブークッション（💨）を看守や所長に踏ませる',
    hintEn: 'Make any guard or Director step on a Whoopee Cushion (💨).',
    exif: 'PRANK • 50mm f/1.4 • PFFFT!',
  },
  {
    id: 'disco_prison_fever',
    rarity: 'SSR',
    stars: 5,
    titleJa: 'ミッドナイト・ディスコボール大フィーバー♪',
    titleEn: 'Midnight Disco Ball Dance Fever ♪',
    captionJa: '輝くミラーボールの下、フロアの看守たちが一斉に踊り出した奇跡の夜!!',
    captionEn: 'Spinning neon disco ball turned the whole guard shift into dancers ♪',
    hintJa: 'ミニディスコボール（🪩）で看守を踊らせる',
    hintEn: 'Make guards dance with the Mini Disco Ball gadget (🪩).',
    exif: 'DISCO • 35mm f/1.2 • NEON',
  },
  {
    id: 'phantom_grapple_heist',
    rarity: 'SSR',
    stars: 5,
    titleJa: '怪盗グラップルフック・空中神回避!!',
    titleEn: 'Phantom Grapple Hook Aerial Escape!!',
    captionJa: 'レーザーもバリケードも一閃のフックワイヤーで華麗に飛び越える怪盗アクション！',
    captionEn: 'Zipped cleanly over lasers & barricades with a phantom grapple line!',
    hintJa: '怪盗グラップルフック（🪝）を発動して高速移動する',
    hintEn: 'Zip forward using the Phantom Grapple Hook (🪝).',
    exif: 'HOOK • 24mm f/1.4 • AIRBORNE',
  },
  {
    id: 'master_gadget_crafter',
    rarity: 'UR',
    stars: 6,
    titleJa: '【ガジェット神】合成工房＆変装マスター!!',
    titleEn: '[GADGET GOD] Master Crafter & Disguise Legend!!',
    captionJa: '21種の秘密ガジェットと合成クラフトを極め、七変化の変装で監獄を完全制覇!!',
    captionEn: 'Mastered gadget fusion crafting & 7 comedy disguises across every night!!',
    hintJa: 'ガジェット合成工房（🛠️）で特製ガジェットをクラフトする',
    hintEn: 'Craft a fused gadget kit at the Gadget Crafting Bench (🛠️).',
    exif: 'CRAFT-300 • 50mm f/1.0 • MASTER',
  },
  {
    id: 'guard_fan_club',
    rarity: 'SSR',
    stars: 5,
    titleJa: '看守公認ファンクラブ結成!! サイン行列スクープ♡',
    titleEn: 'Official Prison Guard Fan Club Formed!! ♡',
    captionJa: '1夜に4回以上の恋文ロマンスを決め、看守陣が公認ファンクラブを結成する前代未聞の事態♡',
    captionEn: 'Charmed 4+ hearts in one night—guards formed your Official Fan Club ♡',
    hintJa: '1ステージ中に恋文・バラ等で4回以上ロマンスを決める',
    hintEn: 'Land 4+ romance charms in a single night.',
    exif: 'FANCLUB • 50mm f/1.2 • +25%♡',
  },
  {
    id: 'love_pentagon_bigbang',
    rarity: 'UR',
    stars: 6,
    titleJa: '【愛のビッグバン】監獄五角関係・宇宙級大修羅場!!',
    titleEn: '[LOVE BIG BANG] 5-Way Prison Love Pentagon!!',
    captionJa: '5人以上が同時に恋とダンスの渦へ飲み込まれた奇跡の夜!! 一撃+1000pt伝説!!',
    captionEn: '5+ hearts erupted in romance & dance simultaneously—+1000pt legend!!',
    hintJa: '同時に5人以上をメロメロ・密会・修羅場・ダンス状態にする',
    hintEn: 'Have 5+ NPCs in romance/rendezvous/triangle/dancing at once!',
    exif: 'PENTA-UR • 24mm f/1.0 • +1000PT',
  },
  {
    id: 'rumor_domino_chain',
    rarity: 'SR',
    stars: 4,
    titleJa: '噂のドミノ大連鎖!! ゴシップ・チェーン爆発!!',
    titleEn: 'Rumor Domino Chain!! Mega Gossip Wave!!',
    captionJa: '恋文・ファンレター・偽破局スクープが連鎖し、フロア全体が噂話で持ちきりに!!',
    captionEn: 'Back-to-back letters & gossip ignited an unstoppable rumor domino chain!!',
    hintJa: '短時間に連続で手紙・ロマンスを繋げて噂3連鎖以上を達成する',
    hintEn: 'Reach a 3x+ Rumor Domino Chain with consecutive letters/romances.',
    exif: 'RUMOR • 35mm f/1.4 • CHAIN x3',
  },
  {
    id: 'midnight_credits_roll',
    rarity: 'UR',
    stars: 6,
    titleJa: '【400案記念】真夜中の全キャスト・エンドロール劇場!!',
    titleEn: '[400-IDEA UR] Midnight Cast Credits Roll Finale!!',
    captionJa: '今夜の全登場人物と名場面が銀幕エンドロールで蘇る、朝刊スター最高のカーテンコール!!',
    captionEn: 'Every star, rival, pet & headline honored in a grand cinematic credits roll!!',
    hintJa: '勝利画面または図鑑から「今夜のキャスト・エンドロール」を上映する',
    hintEn: 'Watch Tonight’s Cast Credits Roll from Victory or Archive!',
    exif: 'FINALE-400 • 24mm f/1.0 • CINEMA',
  },
  {
    id: 'comic_4panel_extra',
    rarity: 'SSR',
    stars: 5,
    titleJa: '朝刊連載4コマ『プリズン珍道中』爆笑掲載!!',
    titleEn: 'Front-Page 4-Panel Comedy Strip Published!!',
    captionJa: '今夜の起承転結が特製4コマ漫画になって全国連載開始！読者の腹筋が大崩壊!!',
    captionEn: 'Tonight’s chaos serialized as a hit 4-panel comedy strip across the city!!',
    hintJa: 'クリア画面または本棚から「📖 4コマあらすじ漫画」を開く',
    hintEn: 'Open the 4-Panel Comedy Strip from Clear/Victory or Shelf.',
    exif: 'COMIC-4P • 50mm f/1.4 • STRIP',
  },
  {
    id: 'grand_press_archive_60',
    rarity: 'UR',
    stars: 6,
    titleJa: '【全60種記念】朝刊アーカイブ・シネマシアター殿堂!!',
    titleEn: '[60-CARD UR] Grand Press Archive Cinema Hall!!',
    captionJa: '歴代の特大号外と箔押しスクープ全60種を上映する永遠の朝刊殿堂シアター!!',
    captionEn: 'The eternal press cinema showcasing your legendary front-page legacy!!',
    hintJa: '本棚または勝利画面から「🎞️ 朝刊シアター」を再生する',
    hintEn: 'Launch the Front-Page Archive Cinema Theater (🎞️).',
    exif: 'ARCHIVE-60 • 24mm f/1.0 • HALL',
  },
];

export interface ChallengeModifierMeta {
  id: ChallengeModifierId;
  icon: string;
  starBonus: number;
  nameJa: string;
  nameEn: string;
  stampJa: string;
  stampEn: string;
}

export const CHALLENGE_MODIFIERS: readonly ChallengeModifierMeta[] = [
  {
    id: 'no_damage',
    icon: '💀',
    starBonus: 50,
    nameJa: 'ノーダメ縛り',
    nameEn: 'No-Hit',
    stampJa: '👑ノーダメ神',
    stampEn: '👑NO-HIT GOD',
  },
  {
    id: 'romance_only',
    icon: '💌',
    starBonus: 40,
    nameJa: '恋文のみ縛り',
    nameEn: 'Love Only',
    stampJa: '💘純愛マエストロ',
    stampEn: '💘PURE ROMANCE',
  },
  {
    id: 'no_disguise',
    icon: '🎭',
    starBonus: 40,
    nameJa: '変装禁止縛り',
    nameEn: 'No Disguise',
    stampJa: '������素顔レジェンド',
    stampEn: '🥷NO-MASK PRO',
  },
  {
    id: 'no_gadgets',
    icon: '🚫',
    starBonus: 45,
    nameJa: '素手ステルス縛り',
    nameEn: 'No Gadgets',
    stampJa: '🥋素手マスター',
    stampEn: '🥋PURE STEALTH',
  },
  {
    id: 'speed_guards',
    icon: '⚡',
    starBonus: 45,
    nameJa: '高速看守シフト',
    nameEn: 'Turbo Guards',
    stampJa: '⚡超速回避王',
    stampEn: '⚡TURBO DODGER',
  },
  {
    id: 'double_wanted',
    icon: '🚨',
    starBonus: 55,
    nameJa: '開幕手配★5縛り',
    nameEn: 'Start Wanted ★5',
    stampJa: '🚨伝説の逃亡犯',
    stampEn: '🚨MOST WANTED',
  },
  {
    id: 'tiny_time',
    icon: '⏳',
    starBonus: 50,
    nameJa: '超短期締切-35%',
    nameEn: 'Short Clock -35%',
    stampJa: '⏳神速入稿プロ',
    stampEn: '⏳DEADLINE ACE',
  },
  {
    id: 'ghost_strict',
    icon: '👻',
    starBonus: 65,
    nameJa: '完全無発見ゴースト',
    nameEn: 'Zero-Spot Ghost',
    stampJa: '👻完全無影神',
    stampEn: '👻ZERO-SPOT GOD',
  },
];

export interface StealthPuzzleSpec {
  id: number;
  stageLevel: number;
  timeLimit: number;
  targetScoop: number;
  icon: string;
  titleJa: string;
  titleEn: string;
  ruleJa: string;
  ruleEn: string;
  forcedModifiers: ChallengeModifierId[];
}

export const STEALTH_PUZZLES: readonly StealthPuzzleSpec[] = [
  {
    id: 1,
    stageLevel: 1,
    timeLimit: 70,
    targetScoop: 750,
    icon: '💌',
    titleJa: '第1問：純愛の鉄格子パズル',
    titleEn: 'Puzzle #1: Pure Love Cellblock',
    ruleJa: '不意打ち禁止！恋文＆密会だけで750pt突破せよ！',
    ruleEn: 'No ambushes! Beat 750pt using pure romance only!',
    forcedModifiers: ['romance_only'],
  },
  {
    id: 2,
    stageLevel: 2,
    timeLimit: 65,
    targetScoop: 950,
    icon: '👻',
    titleJa: '第2問：完全無影の庭園潜入',
    titleEn: 'Puzzle #2: Zero-Spot Courtyard',
    ruleJa: '1度でも見つかったら即失敗の完全ゴースト潜入！',
    ruleEn: 'Strict Zero-Spot Ghost stealth through the Courtyard!',
    forcedModifiers: ['ghost_strict', 'no_disguise'],
  },
  {
    id: 3,
    stageLevel: 3,
    timeLimit: 55,
    targetScoop: 1200,
    icon: '⏳',
    titleJa: '第3問：55秒・所長室電撃スクープ',
    titleEn: 'Puzzle #3: 55s Director Blitz',
    ruleJa: '超短期55秒以内に所長室で1200ptを叩き出せ！',
    ruleEn: 'Hit 1200pt inside the Director Wing in just 55s!',
    forcedModifiers: ['tiny_time'],
  },
  {
    id: 4,
    stageLevel: 8,
    timeLimit: 75,
    targetScoop: 1600,
    icon: '🥋',
    titleJa: '第4問：氷城・素手ステルス極意',
    titleEn: 'Puzzle #4: Ice Castle Bare-Handed',
    ruleJa: 'ガジェット使用禁止！地形ギミック＆基本技で攻略せよ！',
    ruleEn: 'No gadgets allowed! Master Ice Castle terrain & stealth!',
    forcedModifiers: ['no_gadgets', 'no_damage'],
  },
  {
    id: 5,
    stageLevel: 20,
    timeLimit: 90,
    targetScoop: 2600,
    icon: '🌕',
    titleJa: '最終問：月面ルナベース神速王手!!',
    titleEn: 'Final Puzzle #5: Lunar Checkmate!!',
    ruleJa: '開幕手配★5＆高速看守の月面基地を90秒で攻略せよ！',
    ruleEn: 'Beat Wanted ★5 Turbo Guards on the Moon in 90s!',
    forcedModifiers: ['double_wanted', 'speed_guards'],
  },
];

export interface EndingMeta {
  id: EndingId;
  icon: string;
  titleJa: string;
  titleEn: string;
  epilogueJa: string;
  epilogueEn: string;
  hintJa: string;
  hintEn: string;
}

export const ENDINGS_CATALOG: readonly EndingMeta[] = [
  {
    id: 'true_press_god',
    icon: '👑',
    titleJa: 'ED1：真・朝刊神グランドエンド',
    titleEn: 'ED1: True Press God Grand Ending',
    epilogueJa: '全宇宙の新聞社があなたの伝説を永久保存版として発行！歴史に名を残す不滅の一面王となった！',
    epilogueEn: 'Every press syndicate on Earth & orbit immortalized your legendary scoops forever!',
    hintJa: '激写図鑑を25種以上解放またはSSSランクで勝利する',
    hintEn: 'Win with 25+ Scoop Cards or an SSS Rank.',
  },
  {
    id: 'forbidden_romance',
    icon: '💘',
    titleJa: 'ED2：禁断のプリズン・ラブコメED',
    titleEn: 'ED2: Forbidden Prison Rom-Com Ending',
    epilogueJa: '看守も所長も番犬もみんな恋の虜♡ 鉄格子の監獄はいつしか世界一幸せな愛のテーマパークに！',
    epilogueEn: 'Guards, Wardens & Director melted into sweet romance—turning prison into a rom-com ♡',
    hintJa: '恋文ロマンス中心のプレイで勝利する',
    hintEn: 'Win a run focusing on Love Letters & Romance.',
  },
  {
    id: 'justice_hero',
    icon: '⚖️',
    titleJa: 'ED3：正義の内部告発ヒーローED',
    titleEn: 'ED3: Righteous Whistleblower Hero',
    epilogueJa: '悪徳看守と番長を鮮やかに成敗し、市民から熱狂的な喝采を浴びた正義のスクープ英雄！',
    epilogueEn: 'Exposed every shady boss & became the city’s beloved front-page hero!',
    hintJa: '正義ゲージ+35以上で勝利する',
    hintEn: 'Win with Hero Alignment +35 or higher.',
  },
  {
    id: 'notorious_phantom',
    icon: '😈',
    titleJa: 'ED4：悪名高き怪盗カリスマED',
    titleEn: 'ED4: Notorious Phantom Charisma',
    epilogueJa: '所長バッジも制帽もすべて奪い去り、夜風のように消えた伝説のトリックスター怪盗！',
    epilogueEn: 'Stole every cap & badge under the moonlight and vanished into tabloid legend!',
    hintJa: '悪名ゲージ-35以下または不意打ち中心で勝利する',
    hintEn: 'Win with Infamy Alignment -35 or Ambush focus.',
  },
  {
    id: 'chaos_carnival',
    icon: '🎪',
    titleJa: 'ED5：監獄ミュージカル大爆笑ED',
    titleEn: 'ED5: Prison Musical Chaos Carnival',
    epilogueJa: '偽放送・ディスコ・バナナ罠が連鎖爆発！読者の腹筋を崩壊させた空前絶後のコメディ特大号！',
    epilogueEn: 'Fake PA, disco balls & banana peels sparked the funniest front page in history!',
    hintJa: '監獄ミュージカル・修羅場・乱闘を発生させて勝利する',
    hintEn: 'Win after sparking Prison Musical, Triangles, or Brawls.',
  },
  {
    id: 'moon_legend',
    icon: '🌕',
    titleJa: 'ED6：月面ルナベース宇宙特報ED',
    titleEn: 'ED6: Lunar Base Cosmic Broadcast',
    epilogueJa: 'EX第20夜・月面プリズンを完全攻略！月面車から地球全土へ特大スクープを生中継!!',
    epilogueEn: 'Conquered EX Night 20 Lunar Base & broadcast tomorrow’s headlines from the Moon!',
    hintJa: 'EX第20夜・月面プリズン・ルナベースをクリアする',
    hintEn: 'Clear EX Night 20 (Lunar Base Moon Prison).',
  },
  {
    id: 'speedrun_flash',
    icon: '⚡',
    titleJa: 'ED7：光速RTAパパラッチ伝説ED',
    titleEn: 'ED7: Lightspeed RTA Paparazzi',
    epilogueJa: '誰よりも速く締め切りを制覇！秒単位で特ダネを量産する神速の朝刊スプリンター！',
    epilogueEn: 'Outran every printing press deadline as the fastest reporter alive!',
    hintJa: '60秒スプリント・激写サファリ・または詰将棋パズルを制覇する',
    hintEn: 'Clear 60s Sprint, Photo Safari, or a Stealth Puzzle.',
  },
  {
    id: 'survival_king',
    icon: '🏃',
    titleJa: 'ED8：不屈の逃走王＆無限皇帝ED',
    titleEn: 'ED8: Untouchable Escape & Infinite King',
    epilogueJa: '全看守の猛追もボス軍団も華麗にかわし切った、鉄壁の回避スキルを持つ逃走レジェンド！',
    epilogueEn: 'Evaded relentless guard swarms & elite bosses without breaking a sweat!',
    hintJa: '60秒鬼ごっこ・ボスラッシュ・ボスタワー・無限ダンジョンを制覇する',
    hintEn: 'Win 60s Tag Survival, Boss Rush, Boss Gauntlet, or Infinite Dungeon.',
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
const PRESS_STARS_KEY = 'prison_romance_press_stars_v1';
const ACCESSORIES_UNLOCKED_KEY = 'prison_romance_acc_unlocked_v1';
const ACCESSORY_SELECTED_KEY = 'prison_romance_acc_selected_v1';
const PALETTES_UNLOCKED_KEY = 'prison_romance_palettes_unlocked_v1';
const PALETTE_SELECTED_KEY = 'prison_romance_palette_selected_v1';
const DAILY_LOGIN_KEY = 'prison_romance_daily_login_v1';
const SEASON_CLAIMED_KEY = 'prison_romance_season_claimed_v1';
const PEN_NAME_KEY = 'prison_romance_pen_name_v1';
const TOUCH_SIZE_KEY = 'prison_romance_touch_btn_size_v1';
const LOW_GFX_KEY = 'prison_romance_low_graphics_v1';
const LEFT_HAND_KEY = 'prison_romance_left_handed_v1';
const COLORBLIND_KEY = 'prison_romance_colorblind_v1';
const SPRINT_BEST_KEY = 'prison_romance_sprint60_best_v1';
const RTA_BEST_KEY = 'prison_romance_rta_best_sec_v1';
const TARGET_GUIDE_KEY = 'prison_romance_target_guide_v1';
const PINNED_GADGETS_KEY = 'prison_romance_pinned_gadgets_v1';
const SEASON_THEME_KEY = 'prison_romance_season_theme_v1';
const DAILY_MISSIONS_KEY = 'prison_romance_daily_missions_v1';
const HALL_OF_FAME_KEY = 'prison_romance_hall_of_fame_v1';
const HAPTICS_KEY = 'prison_romance_haptics_v1';
const SLIM_HUD_KEY = 'prison_romance_slim_hud_v1';
const PAPER_NAME_KEY = 'prison_romance_paper_name_v1';
const PAPER_STYLE_KEY = 'prison_romance_paper_style_v1';
const SHAKE_LEVEL_KEY = 'prison_romance_shake_level_v1';
const VISUAL_SFX_KEY = 'prison_romance_visual_sfx_v1';
const OMIKUJI_KEY = 'prison_romance_omikuji_v1';
const SOFT_FLASH_KEY = 'prison_romance_soft_flash_v1';
const EDGE_ARROW_KEY = 'prison_romance_edge_arrow_v1';
const GRAFFITI_KEY = 'prison_romance_graffiti_v1';
const BLINDSPOT_KEY = 'prison_romance_blindspot_v1';
const LIGHT_TINT_KEY = 'prison_romance_light_tint_v1';
const INF_BEST_KEY = 'prison_romance_inf_best_floor_v1';
const PARTNER_KEY = 'prison_romance_partner_v1';
const CAST_METRICS_KEY = 'prison_romance_cast_metrics_v1';
const GADGET_MASTERY_KEY = 'prison_romance_gadget_mastery_v1';
const STARTER_DISGUISE_KEY = 'prison_romance_starter_disguise_v1';
const ACCESSORY_LOADOUT_KEY = 'prison_romance_acc_loadout_v1';
const PUZZLES_CLEARED_KEY = 'prison_romance_puzzles_cleared_v1';
const ENDINGS_UNLOCKED_KEY = 'prison_romance_endings_unlocked_v1';
const FIXED_STICK_KEY = 'prison_romance_fixed_stick_v1';
const ECO_MODE_KEY = 'prison_romance_eco_mode_v1';
const AUTO_PAUSE_KEY = 'prison_romance_auto_pause_v1';
const FINALE_GIFT_KEY = 'prison_romance_finale_1000_gift_v1';
const USER_PREFS_KEY = 'prison_romance_user_prefs_v2';
const CRAFTED_BONUS_KEY = 'prison_romance_crafted_bonus_v1';
const SPONSOR_DAILY_KEY = 'prison_romance_sponsor_daily_v1';

export interface PersistedUserPrefs {
  bgmVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  ambientMode: 'auto' | 'off' | 'rain_night' | 'ocean_breeze' | 'space_hum' | 'jazz_crowd';
  stereoPanOn: boolean;
  autoDuckOn: boolean;
  hapticsStrength: 'strong' | 'soft' | 'off';
  showRadar: boolean;
  largeHudText: boolean;
  showBannerSlot: boolean;
  simpleHud: boolean;
  touchOpacity: 'low' | 'med' | 'high';
  touchLayoutPreset: TouchLayoutPreset;
  keyScheme: 'std' | 'alt';
  balancedLoadout: boolean;
}

export const DEFAULT_USER_PREFS: PersistedUserPrefs = {
  bgmVolume: 18,
  sfxVolume: 65,
  ambientVolume: 35,
  ambientMode: 'auto',
  stereoPanOn: true,
  autoDuckOn: true,
  hapticsStrength: 'strong',
  showRadar: true,
  largeHudText: false,
  showBannerSlot: false,
  simpleHud: false,
  touchOpacity: 'med',
  touchLayoutPreset: 'standard',
  keyScheme: 'std',
  balancedLoadout: false,
};

export function loadUserPrefs(): PersistedUserPrefs {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...DEFAULT_USER_PREFS};
    }
    const raw = window.localStorage.getItem(USER_PREFS_KEY);
    if (!raw) return {...DEFAULT_USER_PREFS};
    const p = JSON.parse(raw);
    return {
      bgmVolume:
        typeof p?.bgmVolume === 'number' && Number.isFinite(p.bgmVolume)
          ? Math.max(0, Math.min(100, p.bgmVolume))
          : DEFAULT_USER_PREFS.bgmVolume,
      sfxVolume:
        typeof p?.sfxVolume === 'number' && Number.isFinite(p.sfxVolume)
          ? Math.max(0, Math.min(100, p.sfxVolume))
          : DEFAULT_USER_PREFS.sfxVolume,
      ambientVolume:
        typeof p?.ambientVolume === 'number' && Number.isFinite(p.ambientVolume)
          ? Math.max(0, Math.min(100, p.ambientVolume))
          : DEFAULT_USER_PREFS.ambientVolume,
      ambientMode:
        p?.ambientMode === 'auto' ||
        p?.ambientMode === 'off' ||
        p?.ambientMode === 'rain_night' ||
        p?.ambientMode === 'ocean_breeze' ||
        p?.ambientMode === 'space_hum' ||
        p?.ambientMode === 'jazz_crowd'
          ? p.ambientMode
          : 'auto',
      stereoPanOn: typeof p?.stereoPanOn === 'boolean' ? p.stereoPanOn : true,
      autoDuckOn: typeof p?.autoDuckOn === 'boolean' ? p.autoDuckOn : true,
      hapticsStrength:
        p?.hapticsStrength === 'strong' ||
        p?.hapticsStrength === 'soft' ||
        p?.hapticsStrength === 'off'
          ? p.hapticsStrength
          : 'strong',
      showRadar: typeof p?.showRadar === 'boolean' ? p.showRadar : true,
      largeHudText: Boolean(p?.largeHudText),
      showBannerSlot: Boolean(p?.showBannerSlot),
      simpleHud: Boolean(p?.simpleHud),
      touchOpacity:
        p?.touchOpacity === 'low' ||
        p?.touchOpacity === 'med' ||
        p?.touchOpacity === 'high'
          ? p.touchOpacity
          : 'med',
      touchLayoutPreset:
        p?.touchLayoutPreset === 'onehand' ||
        p?.touchLayoutPreset === 'tablet'
          ? p.touchLayoutPreset
          : 'standard',
      keyScheme: p?.keyScheme === 'alt' ? 'alt' : 'std',
      balancedLoadout: Boolean(p?.balancedLoadout),
    };
  } catch {
    return {...DEFAULT_USER_PREFS};
  }
}

export function saveUserPrefs(partial: Partial<PersistedUserPrefs>): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const merged = {...loadUserPrefs(), ...partial};
    window.localStorage.setItem(USER_PREFS_KEY, JSON.stringify(merged));
  } catch {}
}

export interface CraftedBonusStock {
  bubble: number;
  confetti: number;
  disco: number;
  whoopee: number;
  grapple: number;
  shield: number;
}

export const EMPTY_CRAFTED_BONUS: CraftedBonusStock = {
  bubble: 0,
  confetti: 0,
  disco: 0,
  whoopee: 0,
  grapple: 0,
  shield: 0,
};

export function loadCraftedBonus(): CraftedBonusStock {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...EMPTY_CRAFTED_BONUS};
    }
    const raw = window.localStorage.getItem(CRAFTED_BONUS_KEY);
    if (!raw) return {...EMPTY_CRAFTED_BONUS};
    const p = JSON.parse(raw);
    return {
      bubble: Math.max(0, Number(p?.bubble) || 0),
      confetti: Math.max(0, Number(p?.confetti) || 0),
      disco: Math.max(0, Number(p?.disco) || 0),
      whoopee: Math.max(0, Number(p?.whoopee) || 0),
      grapple: Math.max(0, Number(p?.grapple) || 0),
      shield: Math.max(0, Number(p?.shield) || 0),
    };
  } catch {
    return {...EMPTY_CRAFTED_BONUS};
  }
}

export function saveCraftedBonus(stock: CraftedBonusStock): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(CRAFTED_BONUS_KEY, JSON.stringify(stock));
  } catch {}
}

export const MAX_SPONSOR_CLAIMS_PER_DAY = 3;

export function loadSponsorClaimsToday(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(SPONSOR_DAILY_KEY);
    if (!raw) return 0;
    const p = JSON.parse(raw);
    if (p?.dateKey !== getTodayDateKey()) return 0;
    return Math.max(0, Math.min(MAX_SPONSOR_CLAIMS_PER_DAY, Number(p?.count) || 0));
  } catch {
    return 0;
  }
}

export function incrementSponsorClaimsToday(): number {
  const next = Math.min(MAX_SPONSOR_CLAIMS_PER_DAY, loadSponsorClaimsToday() + 1);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        SPONSOR_DAILY_KEY,
        JSON.stringify({dateKey: getTodayDateKey(), count: next}),
      );
    }
  } catch {}
  return next;
}

export function getTimeOfDayGreeting(lang: 'ja' | 'en'): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 11) {
    return lang === 'en'
      ? '🌅 Good Morning, Reporter! Beat the morning print deadline!'
      : '🌅 おはよう特派員！朝刊の印刷締切ダッシュ日和だ！';
  }
  if (h >= 11 && h < 17) {
    return lang === 'en'
      ? '☀️ Good Afternoon! Perfect daylight for sneaky scoops!'
      : '☀️ 昼下がりの特派員！今夜の潜入作戦を練ろう！';
  }
  if (h >= 17 && h < 22) {
    return lang === 'en'
      ? '🌆 Twilight Paparazzi Hour! The spotlight is yours!'
      : '🌆 黄昏のパパラッチタイム！今夜も一面を奪い取れ！';
  }
  return lang === 'en'
    ? '🌙 Midnight Scoop Hour! Legendary scandals bloom after dark!'
    : '🌙 深夜0時・伝説のスクープタイム！禁断の恋が動き出す♡';
}

export function isWeekendBonusDay(): boolean {
  const day = new Date().getDay();
  return day === 0 || day === 6;
}

export function loadFinaleGiftClaimed(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(FINALE_GIFT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveFinaleGiftClaimed(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FINALE_GIFT_KEY, '1');
  } catch {}
}

export function loadFixedStickMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(FIXED_STICK_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveFixedStickMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FIXED_STICK_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadEcoMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(ECO_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveEcoMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ECO_MODE_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadAutoPauseBlur(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(AUTO_PAUSE_KEY) !== '0';
  } catch {
    return true;
  }
}

export function saveAutoPauseBlur(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(AUTO_PAUSE_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadClearedPuzzles(): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(PUZZLES_CLEARED_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveClearedPuzzles(ids: number[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PUZZLES_CLEARED_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadUnlockedEndings(): EndingId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(ENDINGS_UNLOCKED_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    if (!Array.isArray(p)) return [];
    const valid = new Set<string>(ENDINGS_CATALOG.map((e) => e.id));
    return p.filter((x): x is EndingId => typeof x === 'string' && valid.has(x));
  } catch {
    return [];
  }
}

export function saveUnlockedEndings(ids: EndingId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ENDINGS_UNLOCKED_KEY, JSON.stringify(ids));
  } catch {}
}

export type ComedyDisguiseMeta = {
  id: import('./types').ComedyDisguiseId;
  icon: string;
  nameJa: string;
  nameEn: string;
  perkJa: string;
  perkEn: string;
};

export const COMEDY_DISGUISES: readonly ComedyDisguiseMeta[] = [
  {id: 'none', icon: '🚫', nameJa: '変装なし', nameEn: 'None', perkJa: '標準スタイル', perkEn: 'Standard'},
  {id: 'chef', icon: '👨‍🍳', nameJa: 'コック服', nameEn: 'Chef', perkJa: '移動+12%', perkEn: 'Speed +12%'},
  {id: 'doctor', icon: '🩺', nameJa: '白衣の医師', nameEn: 'Doctor', perkJa: '警戒上昇-35%', perkEn: 'Alert -35%'},
  {id: 'janitor', icon: '🧹', nameJa: '清掃員', nameEn: 'Janitor', perkJa: 'ワックス耐性', perkEn: 'Slip-Proof'},
  {id: 'ninja', icon: '🥷', nameJa: '忍者装束', nameEn: 'Ninja', perkJa: '移動+20%＆無音', perkEn: 'Speed +20% Silent'},
  {id: 'noble', icon: '🎩', nameJa: '貴族マント', nameEn: 'Noble', perkJa: '恋愛得点+25%', perkEn: 'Romance +25%'},
  {id: 'astronaut', icon: '🧑‍🚀', nameJa: '宇宙飛行士', nameEn: 'Astronaut', perkJa: 'レーザー＆氷耐性', perkEn: 'Laser/Ice Immune'},
  {id: 'mascot', icon: '🐻', nameJa: 'ゆるキャラ着ぐるみ', nameEn: 'Mascot', perkJa: '看守視界-40%', perkEn: 'Guard Vision -40%'},
];

export function loadStarterDisguise(): import('./types').ComedyDisguiseId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'none';
    const v = window.localStorage.getItem(STARTER_DISGUISE_KEY);
    if (COMEDY_DISGUISES.some((d) => d.id === v)) {
      return v as import('./types').ComedyDisguiseId;
    }
    return 'none';
  } catch {
    return 'none';
  }
}

export function saveStarterDisguise(
  id: import('./types').ComedyDisguiseId,
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STARTER_DISGUISE_KEY, id);
  } catch {}
}

export function loadGadgetMastery(): Record<string, number> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(GADGET_MASTERY_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw);
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

export function bumpGadgetMastery(gadgetKey: string): Record<string, number> {
  const map = loadGadgetMastery();
  map[gadgetKey] = (Number(map[gadgetKey]) || 0) + 1;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GADGET_MASTERY_KEY, JSON.stringify(map));
    }
  } catch {}
  return map;
}

export function getMasteryTier(uses: number): 'none' | 'bronze' | 'silver' | 'gold' {
  if (uses >= 15) return 'gold';
  if (uses >= 8) return 'silver';
  if (uses >= 3) return 'bronze';
  return 'none';
}

export interface CastMetricEntry {
  encounters: number;
  romances: number;
  slips: number;
}

export function loadSelectedPartner(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'director';
    return window.localStorage.getItem(PARTNER_KEY) || 'director';
  } catch {
    return 'director';
  }
}

export function saveSelectedPartner(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PARTNER_KEY, key);
  } catch {}
}

export function loadCastMetrics(): Record<string, CastMetricEntry> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(CAST_METRICS_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw);
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

export function bumpCastMetric(
  key: string,
  field: keyof CastMetricEntry,
): Record<string, CastMetricEntry> {
  const map = loadCastMetrics();
  const cur = map[key] ?? {encounters: 0, romances: 0, slips: 0};
  map[key] = {...cur, [field]: cur[field] + 1};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CAST_METRICS_KEY, JSON.stringify(map));
    }
  } catch {}
  return map;
}

export function loadGraffitiFound(): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(GRAFFITI_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveGraffitiFound(levels: number[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GRAFFITI_KEY, JSON.stringify(levels));
  } catch {}
}

export function loadBlindSpotGuide(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(BLINDSPOT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBlindSpotGuide(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(BLINDSPOT_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadLightingTint(): LightingTintId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'default';
    const v = window.localStorage.getItem(LIGHT_TINT_KEY);
    if (
      v === 'default' ||
      v === 'noir_blue' ||
      v === 'sakura_pink' ||
      v === 'golden_hour' ||
      v === 'cyber_neon' ||
      v === 'emerald_matrix'
    ) {
      return v;
    }
    return 'default';
  } catch {
    return 'default';
  }
}

export function saveLightingTint(tint: LightingTintId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LIGHT_TINT_KEY, tint);
  } catch {}
}

export function loadInfiniteBestFloor(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const n = Number(window.localStorage.getItem(INF_BEST_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveInfiniteBestFloor(floor: number): number {
  const best = Math.max(loadInfiniteBestFloor(), Math.floor(floor));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(INF_BEST_KEY, String(best));
    }
  } catch {}
  return best;
}

export function loadOmikujiState(): OmikujiState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(OMIKUJI_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p?.dateKey !== getTodayDateKey()) return null;
    if (
      p.luck === 'daikichi' ||
      p.luck === 'chukichi' ||
      p.luck === 'shokichi'
    ) {
      return {dateKey: p.dateKey, luck: p.luck};
    }
    return null;
  } catch {
    return null;
  }
}

export function drawDailyOmikuji(): OmikujiState {
  const existing = loadOmikujiState();
  if (existing) return existing;
  const r = Math.random();
  const luck: OmikujiLuckId =
    r < 0.4 ? 'daikichi' : r < 0.75 ? 'chukichi' : 'shokichi';
  const st: OmikujiState = {dateKey: getTodayDateKey(), luck};
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(OMIKUJI_KEY, JSON.stringify(st));
    }
  } catch {}
  return st;
}

export function loadSoftFlashMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(SOFT_FLASH_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSoftFlashMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SOFT_FLASH_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadEdgeArrowMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem(EDGE_ARROW_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveEdgeArrowMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(EDGE_ARROW_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadPaperName(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return (window.localStorage.getItem(PAPER_NAME_KEY) || '').slice(0, 20);
  } catch {
    return '';
  }
}

export function savePaperName(name: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PAPER_NAME_KEY, name.trim().slice(0, 20));
  } catch {}
}

export function loadPaperStyle(): PaperStyle {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'vintage';
    const v = window.localStorage.getItem(PAPER_STYLE_KEY);
    if (
      v === 'vintage' ||
      v === 'white' ||
      v === 'pink' ||
      v === 'vip_gold' ||
      v === 'cyber_tabloid' ||
      v === 'sakura_special'
    ) {
      return v;
    }
    return 'vintage';
  } catch {
    return 'vintage';
  }
}

export function generateMixedHeadline(lang: 'ja' | 'en'): string {
  const jaA = ['難攻不落の所長', '鬼看守長', '宿敵ジロウ', '看板猫ミケ', '全看守シフト', '伝説の怪盗'];
  const jaB = ['秘密の恋文でメロメロ', 'バナナ罠で大回転', 'ディスコで全員熱唱', '偽放送で大集合', '4コマ漫画で全国バズ', '月面から愛の叫び'];
  const jaC = ['!! 朝刊100万部即完売!!', '♡ 世間が大騒ぎ!!', '!! 世紀の珍事件確定!!', '✨ 歴史的スクープ爆誕!!'];
  const enA = ['DIRECTOR VICTORIA', 'THE ENTIRE SHIFT', 'ARCH-RIVAL JIRO', 'MASCOT CAT MIKE', 'CHIEF INSPECTOR', 'PHANTOM REPORTER'];
  const enB = ['CAUGHT IN LOVE STORM', 'SLIPS ON GOLDEN BANANA', 'DANCES UNDER DISCO BALL', 'FALLS FOR FAKE PA', 'TRENDS #1 WORLDWIDE', 'STARS IN 4-PANEL COMIC'];
  const enC = ['!! SOLD OUT NATIONWIDE!!', ' ♡ FRONT-PAGE LEGEND!!', '!! MILLIONS IN SHOCK!!', ' ✨ SCOOP OF THE CENTURY!!'];
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  return lang === 'en'
    ? `${pick(enA)} ${pick(enB)}${pick(enC)}`
    : `${pick(jaA)}が${pick(jaB)}${pick(jaC)}`;
}

export function savePaperStyle(style: PaperStyle): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PAPER_STYLE_KEY, style);
  } catch {}
}

export function loadShakeLevel(): ShakeLevel {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'normal';
    const v = window.localStorage.getItem(SHAKE_LEVEL_KEY);
    if (v === 'off' || v === 'low' || v === 'normal') return v;
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function saveShakeLevel(level: ShakeLevel): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SHAKE_LEVEL_KEY, level);
  } catch {}
}

export function loadVisualSfxMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(VISUAL_SFX_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveVisualSfxMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VISUAL_SFX_KEY, enabled ? '1' : '0');
  } catch {}
}

export interface DailyMissionMeta {
  kind: DailyMissionKind;
  icon: string;
  stars: number;
  titleJa: string;
  titleEn: string;
}

export const ALL_DAILY_MISSIONS: readonly DailyMissionMeta[] = [
  {
    kind: 'romance_3',
    icon: '💌',
    stars: 40,
    titleJa: '恋文・バラでロマンスを決める',
    titleEn: 'Land a Love Letter or Rose Romance',
  },
  {
    kind: 'ambush_2',
    icon: '🥷',
    stars: 40,
    titleJa: '背後からの不意打ちを成功させる',
    titleEn: 'Pull off a Stealth Back-Ambush',
  },
  {
    kind: 'pet_cat',
    icon: '🐱',
    stars: 40,
    titleJa: '看板猫・ミケをなでて幸運発動',
    titleEn: 'Pet Mascot Cat Mike for Luck',
  },
  {
    kind: 'use_gadget',
    icon: '🎒',
    stars: 40,
    titleJa: 'ガジェット（メガホン/磁石/ブーツ等）を使う',
    titleEn: 'Use a Special Gadget in action',
  },
  {
    kind: 'live_snap',
    icon: '📸',
    stars: 40,
    titleJa: '現場の生激写ベストショットを撮る',
    titleEn: 'Capture a Live Best-Shot Snap',
  },
  {
    kind: 'clear_night',
    icon: '🗞️',
    stars: 40,
    titleJa: 'いずれかの夜をクリアして一面発行',
    titleEn: 'Clear any Night & publish Front Page',
  },
];

export function getTodaysThreeMissions(): DailyMissionMeta[] {
  const key = getTodayDateKey();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const pool = [...ALL_DAILY_MISSIONS];
  const out: DailyMissionMeta[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (hash + i * 2) % pool.length;
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function loadDailyMissionState(): DailyMissionState {
  const today = getTodayDateKey();
  const empty: DailyMissionState = {dateKey: today, completed: [], claimed: []};
  try {
    if (typeof window === 'undefined' || !window.localStorage) return empty;
    const raw = window.localStorage.getItem(DAILY_MISSIONS_KEY);
    if (!raw) return empty;
    const p = JSON.parse(raw);
    if (p?.dateKey !== today) return empty;
    return {
      dateKey: today,
      completed: Array.isArray(p.completed) ? p.completed : [],
      claimed: Array.isArray(p.claimed) ? p.claimed : [],
    };
  } catch {
    return empty;
  }
}

export function saveDailyMissionState(st: DailyMissionState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DAILY_MISSIONS_KEY, JSON.stringify(st));
  } catch {}
}

export function loadSeasonTheme(): SeasonTheme {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'none';
    const v = window.localStorage.getItem(SEASON_THEME_KEY);
    if (
      v === 'none' ||
      v === 'sakura' ||
      v === 'halloween' ||
      v === 'christmas' ||
      v === 'summer'
    ) {
      return v;
    }
    return 'none';
  } catch {
    return 'none';
  }
}

export function saveSeasonTheme(theme: SeasonTheme): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SEASON_THEME_KEY, theme);
  } catch {}
}

export function loadHallOfFame(): HallOfFameEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(HALL_OF_FAME_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p) ? (p as HallOfFameEntry[]).slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function recordHallOfFame(
  entry: Omit<HallOfFameEntry, 'id' | 'date'>,
): HallOfFameEntry[] {
  const cur = loadHallOfFame();
  const item: HallOfFameEntry = {
    ...entry,
    id: Date.now() + Math.floor(Math.random() * 999),
    date: getTodayDateKey(),
  };
  const next = [...cur, item]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(next));
    }
  } catch {}
  return next;
}

export function loadHapticsEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem(HAPTICS_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveHapticsEnabled(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(HAPTICS_KEY, enabled ? '1' : '0');
  } catch {}
}

export function triggerHaptic(enabled: boolean, pattern: number | number[]): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {}
}

export function loadSlimHudFade(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(SLIM_HUD_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSlimHudFade(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SLIM_HUD_KEY, enabled ? '1' : '0');
  } catch {}
}

export function generateReaderMailReviews(
  lang: 'ja' | 'en',
  score: number,
  romance: number,
  ambush: number,
): Array<{author: string; text: string}> {
  if (lang === 'en') {
    return [
      {
        author: '20s College Reader',
        text:
          romance >= ambush
            ? '“I laughed so hard at the prison romance column! Best issue all year ♡”'
            : '“Those midnight gear-steal photos are pure cinema! 5 stars!!”',
      },
      {
        author: 'Retired Guard Veteran',
        text:
          score >= 1500
            ? '“Back in my day we never got outsmarted by cardboard boxes and chickens!”'
            : '“Remind the rookie shift to watch out for banana peels and pudding snacks!”',
      },
      {
        author: 'Director’s Pet Cat',
        text: '“Meow! (Give Mascot Mike a front-page column next week too!)”',
      },
    ];
  }
  return [
    {
      author: '20代・朝刊定期購読学生',
      text:
        romance >= ambush
          ? '「刑務所の禁断ロマンス記事、電車で吹き出しました！次号も絶対買います♡」'
          : '「真夜中の華麗な装備強奪スクープ、映画みたいで最高にシビれました!!」',
    },
    {
      author: 'ベテラン看守OB（62歳）',
      text:
        score >= 1500
          ? '「ワシの現役時代にはダンボールやニワトリに騙される奴はおらんかったぞ（笑）」'
          : '「後輩看守諸君！バナナの皮と極上プリンにはくれぐれも気をつけろ！」',
    },
    {
      author: '所長の飼い猫・タマ',
      text: '「ニャー！（看板猫ミケ特集のグラビア増ページを強く要望するニャ♡）」',
    },
  ];
}

export const PINNABLE_GADGETS: ReadonlyArray<{
  id: Exclude<GadgetMode, 'auto'>;
  icon: string;
  labelJa: string;
  labelEn: string;
}> = [
  {id: 'rose', icon: '🌹', labelJa: 'バラ', labelEn: 'Rose'},
  {id: 'whoopee_cushion', icon: '💨', labelJa: 'ブーブー', labelEn: 'Whoopee'},
  {id: 'confetti_cannon', icon: '🎉', labelJa: '紙吹雪砲', labelEn: 'Confetti'},
  {id: 'disco_ball', icon: '🪩', labelJa: 'ディスコ', labelEn: 'Disco'},
  {id: 'grapple_hook', icon: '🪝', labelJa: 'フック', labelEn: 'Grapple'},
  {id: 'mirror_shield', icon: '🛡️', labelJa: '反射鏡', labelEn: 'Shield'},
  {id: 'rubber_chicken', icon: '🐥', labelJa: 'ゴム鶏', labelEn: 'Chicken'},
  {id: 'bubble_machine', icon: '🫧', labelJa: '泡マシン', labelEn: 'Bubbles'},
  {id: 'cloak', icon: '👻', labelJa: '透明マント', labelEn: 'Cloak'},
  {id: 'pepper_bomb', icon: '🌶️', labelJa: '胡椒爆弾', labelEn: 'Pepper'},
  {id: 'spring_boots', icon: '👢', labelJa: '跳躍ブーツ', labelEn: 'Boots'},
  {id: 'megaphone', icon: '📣', labelJa: '愛メガホン', labelEn: 'Megaphone'},
  {id: 'magnet', icon: '🧲', labelJa: '磁石', labelEn: 'Magnet'},
  {id: 'paper_plane', icon: '✈️', labelJa: '紙飛行機', labelEn: 'Plane'},
  {id: 'holo', icon: '🪞', labelJa: 'ホロ分身', labelEn: 'Holo'},
  {id: 'smoke', icon: '🌸', labelJa: '煙幕', labelEn: 'Smoke'},
  {id: 'firecracker', icon: '🧨', labelJa: '爆竹', labelEn: 'Popper'},
  {id: 'banana', icon: '🍌', labelJa: 'バナナ', labelEn: 'Banana'},
  {id: 'wax', icon: '🧹', labelJa: 'ワックス', labelEn: 'Wax'},
  {id: 'decoy', icon: '🧍', labelJa: 'マネキン', labelEn: 'Decoy'},
  {id: 'snack', icon: '🍪', labelJa: 'お菓子', labelEn: 'Snack'},
];

export function loadPinnedGadgets(): Array<Exclude<GadgetMode, 'auto'>> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(PINNED_GADGETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set<string>(PINNABLE_GADGETS.map((g) => g.id));
    return parsed
      .filter(
        (x): x is Exclude<GadgetMode, 'auto'> =>
          typeof x === 'string' && valid.has(x),
      )
      .slice(0, 3);
  } catch {
    return [];
  }
}

export function savePinnedGadgets(
  ids: Array<Exclude<GadgetMode, 'auto'>>,
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      PINNED_GADGETS_KEY,
      JSON.stringify(ids.slice(0, 3)),
    );
  } catch {}
}

export function buildMvpInterview(
  nameJa: string,
  nameEn: string,
  role: NpcRole | 'k9',
  count: number,
): MvpSummary {
  const quotes: Record<string, {ja: string; en: string}> = {
    director: {
      ja: '「職務中なのに…明日の朝刊、絶対3部買うわよ♡」',
      en: '"Strictly off duty... I am buying 3 copies of tomorrow’s paper ♡"',
    },
    warden: {
      ja: '「あんな甘い恋文とワックス罠、聞いてないわよっ!!」',
      en: '"Nobody trained me for love letters AND waxed floors!!"',
    },
    boss_inmate: {
      ja: '「ハハッ！お前との今夜の修羅場、最高にシビれたぜ！」',
      en: '"Haha! Tonight’s chaos was legendary—put my good side on page 1!"',
    },
    rival_paparazzi: {
      ja: '「くそっ…またシャッター対決で一歩遅れたぜ!!」',
      en: '"Darn it... you beat my shutter speed again!!"',
    },
    clean_bot: {
      ja: '「ピピッ🤖 バナナデータ学習完了。次回ハ滑リマセン！」',
      en: '"BEEP 🤖 BANANA DATA LOGGED. NEXT SHIFT: ZERO SLIPS!"',
    },
    k9: {
      ja: '「ワンッ♡（極上プリンのおかわりを要求している！）」',
      en: '"WOOF ♡ (Politely requesting another deluxe pudding snack!)"',
    },
  };
  const q = quotes[role] ?? {
    ja: '「いや〜まさか一面トップに載るなんて照れるなぁ♡」',
    en: '"Whoa—I can’t believe I made the front page! Look Mom ♡"',
  };
  return {
    nameJa,
    nameEn,
    role,
    count,
    quoteJa: q.ja,
    quoteEn: q.en,
  };
}

export interface ReporterRankMeta {
  level: number;
  icon: string;
  titleJa: string;
  titleEn: string;
  badgeClass: string;
}

export function computeReporterRank(
  unlockedCardsCount: number,
  achievementsCount: number,
): ReporterRankMeta {
  const pts = unlockedCardsCount + achievementsCount * 2;
  if (pts >= 80) {
    return {
      level: 6,
      icon: '🌈',
      titleJa: '真・朝刊神インペリアル',
      titleEn: 'IMPERIAL PRESS GOD',
      badgeClass:
        'bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-300 text-stone-950 border-white',
    };
  }
  if (pts >= 52) {
    return {
      level: 5,
      icon: '👑',
      titleJa: '伝説の朝刊神',
      titleEn: 'LEGEND PRESS GOD',
      badgeClass:
        'bg-gradient-to-r from-amber-300 via-pink-400 to-cyan-300 text-stone-950 border-white',
    };
  }
  if (pts >= 30) {
    return {
      level: 4,
      icon: '🗞️',
      titleJa: '敏腕編集長',
      titleEn: 'CHIEF EDITOR',
      badgeClass: 'bg-amber-400 text-stone-950 border-yellow-100',
    };
  }
  if (pts >= 16) {
    return {
      level: 3,
      icon: '📸',
      titleJa: 'エースパパラッチ',
      titleEn: 'ACE PAPARAZZI',
      badgeClass: 'bg-pink-500 text-white border-pink-200',
    };
  }
  if (pts >= 6) {
    return {
      level: 2,
      icon: '✍️',
      titleJa: '花形特派員',
      titleEn: 'STAR REPORTER',
      badgeClass: 'bg-sky-600 text-white border-sky-200',
    };
  }
  return {
    level: 1,
    icon: '🌱',
    titleJa: '見習い記者',
    titleEn: 'ROOKIE CUB',
    badgeClass: 'bg-slate-700 text-slate-100 border-slate-400',
  };
}

export function loadRtaBestSec(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const v = Number(window.localStorage.getItem(RTA_BEST_KEY));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

export function saveRtaBestSec(sec: number): number {
  const cur = loadRtaBestSec();
  const clean = Math.max(1, Math.floor(sec));
  const best = cur > 0 ? Math.min(cur, clean) : clean;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RTA_BEST_KEY, String(best));
    }
  } catch {}
  return best;
}

export function loadTargetGuideMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(TARGET_GUIDE_KEY);
    return raw === '1';
  } catch {
    return false;
  }
}

export function saveTargetGuideMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(TARGET_GUIDE_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadLeftHandedMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(LEFT_HAND_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveLeftHandedMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LEFT_HAND_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadColorblindMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(COLORBLIND_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveColorblindMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(COLORBLIND_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadSprintBestScore(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const v = Number(window.localStorage.getItem(SPRINT_BEST_KEY));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

export function saveSprintBestScore(score: number): number {
  const best = Math.max(loadSprintBestScore(), Math.floor(score));
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SPRINT_BEST_KEY, String(best));
    }
  } catch {}
  return best;
}

export function generateRandomTabloidHeadline(lang: 'ja' | 'en'): string {
  if (lang === 'en') {
    const adj = [
      'SHOCKING!!',
      'MIDNIGHT EXCLUSIVE!!',
      'SOLD OUT!!',
      'SCANDAL OF THE CENTURY!!',
      'CAUGHT IN 4K!!',
      'ZERO-GRAVITY SCOOP!!',
    ];
    const subj = [
      'DIRECTOR VICTORIA',
      'LEGEND BOSS RYU',
      'SWEEPER GUARD BOT',
      'ARCH-RIVAL JIRO',
      'PRISON K9 POCHI',
      'THE WHOLE GUARD SQUAD',
    ];
    const punch = [
      'MELTED BY ONE FLYING PAPER LOVE LETTER ♡',
      'SLIPPED ON BANANA INTO DISCO DANCE CHAOS!!',
      'SALUTED A CARDBOARD BOX IN TOTAL AWE!!',
      'TRADED TOP SECRETS FOR TWO PUDDING SNACKS!!',
      'STARRED IN TONIGHT’S PRISON MUSICAL LIVE!!',
      'OUTSMARTED BY A GLOWING HOLOGRAM DECOY!!',
    ];
    return `${adj[Math.floor(Math.random() * adj.length)]} ${subj[Math.floor(Math.random() * subj.length)]} ${punch[Math.floor(Math.random() * punch.length)]}`;
  }
  const adj = [
    '【衝撃号外!!】',
    '【世紀の特ダネ!!】',
    '【朝刊即完売!!】',
    '【深夜4K激写!!】',
    '【宇宙級スクープ!!】',
    '【全国大爆笑!!】',
  ];
  const subj = [
    '鉄の女・所長ヴィクトリア、',
    '伝説の番長リュウ＆番犬ポチ、',
    '最新鋭お掃除ロボ看守、',
    '宿敵パパラッチ・ジロウ、',
    '誇り高き巡回看守一同、',
    'ラジオDJケン＆新人ハル、',
  ];
  const punch = [
    '紙飛行機の恋文1発で完全にメロメロ陥落♡!!',
    'バナナの皮で大回転し監獄ミュージカル開幕!!',
    'ダンボール箱とホログラム分身に一斉敬礼の珍事!!',
    '極上プリン2個で秘密金庫の暗証番号をうっかり自白!!',
    'ベルトコンベアに乗って食堂までそのまま運ばれる!!',
    '今夜の朝刊一面を完全独占し世界トレンド1位!!',
  ];
  return `${adj[Math.floor(Math.random() * adj.length)]}${subj[Math.floor(Math.random() * subj.length)]}${punch[Math.floor(Math.random() * punch.length)]}`;
}

export function loadLowGraphicsMode(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(LOW_GFX_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveLowGraphicsMode(enabled: boolean): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(LOW_GFX_KEY, enabled ? '1' : '0');
  } catch {}
}

export function loadTouchButtonSize(): TouchButtonSize {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'md';
    const v = window.localStorage.getItem(TOUCH_SIZE_KEY);
    if (v === 'sm' || v === 'md' || v === 'lg') return v;
    return 'md';
  } catch {
    return 'md';
  }
}

export function saveTouchButtonSize(size: TouchButtonSize): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(TOUCH_SIZE_KEY, size);
  } catch {}
}

export function getMissingCardHints(
  unlockedCards: ScoopCardId[],
  stageLevel: number,
  hasDogs: boolean,
): ScoopCardMeta[] {
  const locked = SCOOP_CARDS.filter((c) => !unlockedCards.includes(c.id));
  if (locked.length === 0) return [];
  const scoreCard = (c: ScoopCardMeta): number => {
    if (c.id === 'lunar_rover_escape' && stageLevel === 20) return 100;
    if (c.id === 'library_secret_vault' && stageLevel === 19) return 100;
    if (c.id === 'sweets_choco_heist' && stageLevel === 18) return 100;
    if (c.id === 'pyramid_pharaoh_scoop' && stageLevel === 17) return 100;
    if (c.id === 'clock_gear_escape' && stageLevel === 16) return 100;
    if (c.id === 'ninja_kite_escape' && stageLevel === 14) return 100;
    if (c.id === 'sky_jungle_heist' && stageLevel === 15) return 100;
    if (c.id === 'inspector_grande_scoop' && (stageLevel === 4 || stageLevel === 20)) return 97;
    if (c.id === 'live_tv_broadcast' && (stageLevel === 3 || stageLevel === 20)) return 96;
    if (c.id === 'whoopee_embarrassment' || c.id === 'disco_prison_fever' || c.id === 'phantom_grapple_heist') return 93;
    if (c.id === 'guard_fan_club' || c.id === 'rumor_domino_chain') return 92;
    if (c.id === 'heart_bubble_fever') return 95;
    if (c.id === 'love_square_chaos') return 94;
    if (c.id === 'undersea_sub_escape' && stageLevel === 11) return 100;
    if (c.id === 'orient_express_heist' && stageLevel === 12) return 100;
    if (c.id === 'circus_bigtop_chaos' && stageLevel === 13) return 100;
    if (c.id === 'invis_cloak_phantom') return 93;
    if (c.id === 'space_shuttle_escape' && stageLevel === 10) return 100;
    if (c.id === 'sakura_balloon_romance' && stageLevel === 9) return 100;
    if (c.id === 'sweeper_bot_short' && (stageLevel === 7 || stageLevel === 10))
      return 98;
    if (c.id === 'holo_decoy_prank') return 94;
    if (c.id === 'ice_castle_escape' && stageLevel === 8) return 100;
    if (c.id === 'sky_parachute_escape' && stageLevel === 6) return 100;
    if (c.id === 'junior_haru_assist' && (stageLevel === 4 || stageLevel >= 8))
      return 96;
    if (c.id === 'firecracker_chaos') return 92;
    if (c.id === 'ocean_panic' && (stageLevel === 5 || stageLevel === 6))
      return 95;
    if (c.id === 'director_scandal' && stageLevel >= 3) return 90;
    if (c.id === 'director_impersonator' && stageLevel >= 3) return 85;
    if (c.id === 'k9_sweetheart' && hasDogs) return 80;
    if (c.id === 'hypno_disco_chorus' && stageLevel >= 3) return 75;
    if (c.id === 'crowd_panic_mob' && stageLevel >= 3) return 70;
    if (c.id === 'rival_paparazzi_ko' && stageLevel >= 2) return 65;
    if (c.id === 'shutter_duel_win' && stageLevel >= 2) return 60;
    return 40;
  };
  return [...locked].sort((a, b) => scoreCard(b) - scoreCard(a)).slice(0, 2);
}

export interface AptitudeProfile {
  axes: Array<{labelJa: string; labelEn: string; value: number}>;
  titleJa: string;
  titleEn: string;
  descJa: string;
  descEn: string;
}

export function computePaparazziAptitude(
  career: CareerStats,
  foilCount: number,
  achievements: AchievementId[],
): AptitudeProfile {
  const romance = Math.min(100, Math.round(18 + career.totalRomances * 6.5));
  const ambush = Math.min(100, Math.round(18 + career.totalAmbushes * 6.5));
  const traps = Math.min(
    100,
    Math.round(15 + (career.totalBananaSlips + career.totalTunnelsDug) * 14),
  );
  const stealth = Math.min(
    100,
    Math.round(
      20 +
        career.totalEavesdrops * 14 +
        career.totalClears * 10 +
        (achievements.includes('ghost_clear') ? 25 : 0),
    ),
  );
  const photo = Math.min(
    100,
    Math.round(18 + career.totalBestShots * 11 + foilCount * 9),
  );

  const axes = [
    {labelJa: '恋愛力', labelEn: 'Romance', value: romance},
    {labelJa: '強奪力', labelEn: 'Ambush', value: ambush},
    {labelJa: '罠職人', labelEn: 'Traps', value: traps},
    {labelJa: '隠密力', labelEn: 'Stealth', value: stealth},
    {labelJa: '激写力', labelEn: 'Photo', value: photo},
  ];
  const maxVal = Math.max(romance, ambush, traps, stealth, photo);
  if (maxVal < 30) {
    return {
      axes,
      titleJa: '🌱 見習いルーキー特派員',
      titleEn: '🌱 Rookie Scoop Cub',
      descJa: 'これから伝説が始まる！まずは恋文と不意打ちを試そう！',
      descEn: 'Your legend is just beginning! Try love letters & ambushes!',
    };
  }
  if (photo === maxVal) {
    return {
      axes,
      titleJa: '📸 神構図の伝説パパラッチ',
      titleEn: '📸 God-Frame Paparazzi Legend',
      descJa: '決定的な瞬間を逃さない生激写のプロ！朝刊一面の常連！',
      descEn: 'Unmatched timing and golden framing—born for the front page!',
    };
  }
  if (romance === maxVal) {
    return {
      axes,
      titleJa: '💘 禁断ロマンスの魔術師',
      titleEn: '💘 Forbidden Romance Cupid',
      descJa: '看守も所長も一瞬で骨抜きにする恋の仕掛人タイプ♡',
      descEn: 'Turns any stern prison shift into a chaotic rom-com ♡',
    };
  }
  if (ambush === maxVal) {
    return {
      axes,
      titleJa: '🥷 影の強奪ファントム',
      titleEn: '🥷 Shadow Gear Phantom',
      descJa: '背後から装備を奪い尽くす華麗な怪盗スタイル！',
      descEn: 'Strikes from the shadows and wears the Director’s own badge!',
    };
  }
  if (traps === maxVal) {
    return {
      axes,
      titleJa: '🍌 爆笑トラップ職人',
      titleEn: '🍌 Slapstick Trap Maestro',
      descJa: 'バナナ・ワックス・トンネルで監獄を大爆笑の渦に包む天才！',
      descEn: 'Turns security patrols into slapstick comedy gold!',
    };
  }
  return {
    axes,
    titleJa: '👻 完璧ステルス・ゴースト記者',
    titleEn: '👻 Untouchable Ghost Reporter',
    descJa: '誰にも気づかれず秘密を盗み聞きする超一流の潜入プロ！',
    descEn: 'Slips past cameras and eavesdrops without leaving a trace!',
  };
}

export function loadPenName(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '';
    return (window.localStorage.getItem(PEN_NAME_KEY) || '').slice(0, 18);
  } catch {
    return '';
  }
}

export function savePenName(name: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PEN_NAME_KEY, name.trim().slice(0, 18));
  } catch {}
}

export function getWeeklySeedChallenge(totalLevels: number): {
  weekLabel: string;
  stageLevel: number;
  directiveId: DirectiveCardId;
} {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const weekNum = Math.ceil(
    ((now.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7,
  );
  const seed = now.getFullYear() * 53 + weekNum;
  const stageLevel = (seed % totalLevels) + 1;
  const directiveId = DIRECTIVE_CARDS[seed % DIRECTIVE_CARDS.length].id;
  return {
    weekLabel: `${now.getFullYear()}-W${String(weekNum).padStart(2, '0')}`,
    stageLevel,
    directiveId,
  };
}

export interface CustomPaletteMeta {
  id: CustomPaletteId;
  starCost: number;
  nameJa: string;
  nameEn: string;
  clothesColor: string;
  pantsColor: string;
  ringColor: string;
}

export const CUSTOM_PALETTES: readonly CustomPaletteMeta[] = [
  {
    id: 'outfit_default',
    starCost: 0,
    nameJa: '衣装デフォルト',
    nameEn: 'Outfit Default',
    clothesColor: '#f97316',
    pantsColor: '#9a3412',
    ringColor: '#fb923c',
  },
  {
    id: 'sakura_pink',
    starCost: 70,
    nameJa: 'サクラ・ロマンス',
    nameEn: 'Sakura Romance',
    clothesColor: '#ec4899',
    pantsColor: '#831843',
    ringColor: '#f9a8d4',
  },
  {
    id: 'cyber_cyan',
    starCost: 85,
    nameJa: 'サイバー・ネオン',
    nameEn: 'Cyber Neon',
    clothesColor: '#06b6d4',
    pantsColor: '#164e63',
    ringColor: '#67e8f9',
  },
  {
    id: 'midnight_gold',
    starCost: 110,
    nameJa: 'ミッドナイト・ゴールド',
    nameEn: 'Midnight Gold',
    clothesColor: '#18181b',
    pantsColor: '#facc15',
    ringColor: '#fde047',
  },
  {
    id: 'emerald_phantom',
    starCost: 100,
    nameJa: 'エメラルド怪盗',
    nameEn: 'Emerald Phantom',
    clothesColor: '#10b981',
    pantsColor: '#064e3b',
    ringColor: '#6ee7b7',
  },
  {
    id: 'crimson_royal',
    starCost: 130,
    nameJa: 'クリムゾン・ロイヤル',
    nameEn: 'Crimson Royal',
    clothesColor: '#e11d48',
    pantsColor: '#1e1b4b',
    ringColor: '#fda4af',
  },
  {
    id: 'aurora_prism',
    starCost: 140,
    nameJa: 'オーロラ・プリズム',
    nameEn: 'Aurora Prism',
    clothesColor: '#8b5cf6',
    pantsColor: '#0e7490',
    ringColor: '#67e8f9',
  },
  {
    id: 'velvet_wine',
    starCost: 120,
    nameJa: 'ベルベット・ワイン',
    nameEn: 'Velvet Wine',
    clothesColor: '#7f1d1d',
    pantsColor: '#18181b',
    ringColor: '#fb7185',
  },
  {
    id: 'moonlight_silver',
    starCost: 130,
    nameJa: 'ムーンライト・シルバー',
    nameEn: 'Moonlight Silver',
    clothesColor: '#e2e8f0',
    pantsColor: '#334155',
    ringColor: '#bae6fd',
  },
  {
    id: 'pastel_macaron',
    starCost: 110,
    nameJa: 'パステル・マカロン',
    nameEn: 'Pastel Macaron',
    clothesColor: '#f9a8d4',
    pantsColor: '#67e8f9',
    ringColor: '#fef08a',
  },
];

export function getPaletteMeta(id: CustomPaletteId): CustomPaletteMeta {
  return CUSTOM_PALETTES.find((p) => p.id === id) ?? CUSTOM_PALETTES[0];
}

export function loadUnlockedPalettes(): CustomPaletteId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return ['outfit_default'];
    }
    const raw = window.localStorage.getItem(PALETTES_UNLOCKED_KEY);
    if (!raw) return ['outfit_default'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['outfit_default'];
    const valid = new Set<string>(CUSTOM_PALETTES.map((p) => p.id));
    const list = parsed.filter(
      (x): x is CustomPaletteId => typeof x === 'string' && valid.has(x),
    );
    return list.includes('outfit_default') ? list : ['outfit_default', ...list];
  } catch {
    return ['outfit_default'];
  }
}

export function saveUnlockedPalettes(ids: CustomPaletteId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PALETTES_UNLOCKED_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadSelectedPalette(): CustomPaletteId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return 'outfit_default';
    }
    const raw = window.localStorage.getItem(PALETTE_SELECTED_KEY);
    if (CUSTOM_PALETTES.some((p) => p.id === raw)) {
      return raw as CustomPaletteId;
    }
    return 'outfit_default';
  } catch {
    return 'outfit_default';
  }
}

export function saveSelectedPalette(id: CustomPaletteId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(PALETTE_SELECTED_KEY, id);
  } catch {}
}

export interface DailyLoginState {
  dayCount: number; // 0..7
  lastClaimDate: string; // YYYY-MM-DD
}

export const DAILY_REWARDS = [
  {day: 1, stars: 30, labelJa: '30★', labelEn: '30★'},
  {day: 2, stars: 40, labelJa: '40★', labelEn: '40★'},
  {day: 3, stars: 50, labelJa: '50★+🌹', labelEn: '50★+🌹'},
  {day: 4, stars: 60, labelJa: '60★', labelEn: '60★'},
  {day: 5, stars: 75, labelJa: '75★', labelEn: '75★'},
  {day: 6, stars: 90, labelJa: '90★', labelEn: '90★'},
  {day: 7, stars: 150, labelJa: '150★👑', labelEn: '150★👑'},
] as const;

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadDailyLoginState(): DailyLoginState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {dayCount: 0, lastClaimDate: ''};
    }
    const raw = window.localStorage.getItem(DAILY_LOGIN_KEY);
    if (!raw) return {dayCount: 0, lastClaimDate: ''};
    const p = JSON.parse(raw);
    return {
      dayCount: Math.max(0, Math.min(7, Number(p?.dayCount) || 0)),
      lastClaimDate: typeof p?.lastClaimDate === 'string' ? p.lastClaimDate : '',
    };
  } catch {
    return {dayCount: 0, lastClaimDate: ''};
  }
}

export function saveDailyLoginState(state: DailyLoginState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(DAILY_LOGIN_KEY, JSON.stringify(state));
  } catch {}
}

export interface SeasonRewardTier {
  level: number;
  reqPts: number;
  starsReward: number;
  titleJa: string;
  titleEn: string;
}

export const SEASON_TRACK: readonly SeasonRewardTier[] = [
  {level: 1, reqPts: 400, starsReward: 25, titleJa: '見習いカメラマン', titleEn: 'Rookie Snapper'},
  {level: 2, reqPts: 1200, starsReward: 35, titleJa: '独房の噂屋', titleEn: 'Cellblock Whisperer'},
  {level: 3, reqPts: 2500, starsReward: 45, titleJa: '深夜のスクープ記者', titleEn: 'Midnight Reporter'},
  {level: 4, reqPts: 4200, starsReward: 55, titleJa: '恋の仕掛人', titleEn: 'Romance Schemer'},
  {level: 5, reqPts: 6500, starsReward: 70, titleJa: '号外メーカー', titleEn: 'Extra Edition Maker'},
  {level: 6, reqPts: 9500, starsReward: 85, titleJa: '監獄パパラッチ王', titleEn: 'Prison Paparazzi King'},
  {level: 7, reqPts: 13000, starsReward: 100, titleJa: '修羅場ディレクター', titleEn: 'Drama Director'},
  {level: 8, reqPts: 17500, starsReward: 120, titleJa: '一面独占レジェンド', titleEn: 'Front-Page Legend'},
  {level: 9, reqPts: 23000, starsReward: 150, titleJa: '世界トレンドの覇者', titleEn: 'Global Trend Icon'},
  {level: 10, reqPts: 30000, starsReward: 220, titleJa: '👑 真・朝刊神', titleEn: '👑 True Press God'},
];

export function loadSeasonClaimedLevels(): number[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SEASON_CLAIMED_KEY);
    if (!raw) return [];
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
}

export function saveSeasonClaimedLevels(levels: number[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SEASON_CLAIMED_KEY, JSON.stringify(levels));
  } catch {}
}

export interface AccessoryMeta {
  id: AccessoryId;
  slot: AccessorySlot;
  icon: string;
  starCost: number;
  nameJa: string;
  nameEn: string;
  perkJa: string;
  perkEn: string;
}

export const ACCESSORIES: readonly AccessoryMeta[] = [
  {id: 'none', slot: 'head', icon: '🚫', starCost: 0, nameJa: 'アクセなし', nameEn: 'None', perkJa: '標準スタイル', perkEn: 'Standard look'},
  {id: 'shades', slot: 'face', icon: '😎', starCost: 60, nameJa: 'ノワールサングラス', nameEn: 'Noir Shades', perkJa: '顔枠・クール度UP', perkEn: 'Face • Sleek stealth'},
  {id: 'rose_mouth', slot: 'face', icon: '🌹', starCost: 90, nameJa: '口にくわえたバラ', nameEn: 'Rose in Mouth', perkJa: '顔枠・情熱ロマンス♡', perkEn: 'Face • Romance flair ♡'},
  {id: 'crown', slot: 'head', icon: '👑', starCost: 140, nameJa: '一面王の黄金王冠', nameEn: 'Front-Page Crown', perkJa: '頭枠・朝刊スターの証', perkEn: 'Head • Press Legend'},
  {id: 'halo', slot: 'head', icon: '😇', starCost: 160, nameJa: '天使のリング', nameEn: 'Angel Halo', perkJa: '頭枠・神々しい光輪', perkEn: 'Head • Radiant halo'},
  {id: 'angel_wings', slot: 'back', icon: '🪽', starCost: 180, nameJa: 'キューピッド天使の羽', nameEn: 'Cupid Angel Wings', perkJa: '背中枠・純白の羽♡', perkEn: 'Back • Pure wings ♡'},
  {id: 'detective_glass', slot: 'buddy', icon: '🔍', starCost: 110, nameJa: '名探偵の黄金虫眼鏡', nameEn: 'Detective Magnifier', perkJa: '相棒枠・隠しネタ発見', perkEn: 'Buddy • Golden lens'},
  {id: 'star_shades', slot: 'face', icon: '🤩', starCost: 120, nameJa: 'スター型ネオングラサン', nameEn: 'Star Neon Shades', perkJa: '顔枠・ド派手星型', perkEn: 'Face • Star shades'},
  {id: 'press_hat', slot: 'head', icon: '🎩', starCost: 130, nameJa: '伝説のPRESS記者帽', nameEn: 'Vintage PRESS Fedora', perkJa: '頭枠・王道スクープ帽', perkEn: 'Head • PRESS fedora'},
  {id: 'devil_wings', slot: 'back', icon: '😈', starCost: 170, nameJa: '小悪魔怪盗ウィング', nameEn: 'Devil Wings', perkJa: '背中枠・真紅の小羽', perkEn: 'Back • Crimson wings'},
  {id: 'bowtie', slot: 'face', icon: '🎀', starCost: 80, nameJa: '真紅＆金の蝶ネクタイ', nameEn: 'Crimson Bowtie', perkJa: '顔枠・おしゃれ正装', perkEn: 'Face • Gala bowtie'},
  {id: 'shoulder_cat', slot: 'buddy', icon: '🐈', starCost: 150, nameJa: '肩乗りミニ看板猫', nameEn: 'Shoulder Mini Cat', perkJa: '相棒枠・左肩ニャンコ♡', perkEn: 'Buddy • Lucky kitten ♡'},
  {id: 'shoulder_pigeon', slot: 'buddy', icon: '🕊️', starCost: 140, nameJa: '肩乗りミニ伝書バト', nameEn: 'Shoulder Pigeon', perkJa: '相棒枠・右肩伝書バト', perkEn: 'Buddy • Carrier pigeon'},
  {id: 'monocle', slot: 'face', icon: '🧐', starCost: 100, nameJa: '怪盗の黄金モノクル', nameEn: 'Gold Monocle', perkJa: '顔枠・紳士怪盗スタイル', perkEn: 'Face • Suave monocle'},
  {id: 'heart_earrings', slot: 'face', icon: '💖', starCost: 95, nameJa: 'ハートネオンピアス', nameEn: 'Heart Neon Earrings', perkJa: '顔枠・輝くピンクピアス♡', perkEn: 'Face • Neon hearts ♡'},
  {id: 'flower_crown', slot: 'head', icon: '💐', starCost: 115, nameJa: '恋の花冠', nameEn: 'Romance Flower Crown', perkJa: '頭枠・花びら冠♡', perkEn: 'Head • Blooming crown ♡'},
  {id: 'cyber_visor', slot: 'face', icon: '🥽', starCost: 125, nameJa: 'サイバーホロバイザー', nameEn: 'Cyber Holo Visor', perkJa: '顔枠・近未来発光ゴーグル', perkEn: 'Face • Glowing visor'},
  {id: 'golden_cape', slot: 'back', icon: '🦸', starCost: 165, nameJa: '怪盗の黄金マント', nameEn: 'Phantom Golden Cape', perkJa: '背中枠・なびく黄金マント', perkEn: 'Back • Heroic gold cape'},
  {id: 'panda_hood', slot: 'head', icon: '🐼', starCost: 135, nameJa: 'もふもふパンダ耳', nameEn: 'Fluffy Panda Ears', perkJa: '頭枠・モフモフ癒やし耳', perkEn: 'Head • Cozy panda ears'},
  {id: 'mini_ufo', slot: 'buddy', icon: '🛸', starCost: 190, nameJa: '頭上ミニUFO相棒', nameEn: 'Mini UFO Buddy', perkJa: '相棒枠・追従ミニ円盤', perkEn: 'Buddy • Hovering UFO'},
];

export const DEFAULT_LOADOUT: AccessoryLoadout = {
  head: 'none',
  face: 'none',
  back: 'none',
  buddy: 'none',
};

export function getAccessorySlot(id: AccessoryId): AccessorySlot {
  return ACCESSORIES.find((a) => a.id === id)?.slot ?? 'head';
}

export function loadAccessoryLoadout(): AccessoryLoadout {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return {...DEFAULT_LOADOUT};
    }
    const raw = window.localStorage.getItem(ACCESSORY_LOADOUT_KEY);
    if (!raw) {
      const legacy = loadSelectedAccessory();
      if (legacy !== 'none') {
        const sl = getAccessorySlot(legacy);
        return {...DEFAULT_LOADOUT, [sl]: legacy};
      }
      return {...DEFAULT_LOADOUT};
    }
    const p = JSON.parse(raw);
    const valid = new Set<string>(ACCESSORIES.map((a) => a.id));
    return {
      head: valid.has(p?.head) ? (p.head as AccessoryId) : 'none',
      face: valid.has(p?.face) ? (p.face as AccessoryId) : 'none',
      back: valid.has(p?.back) ? (p.back as AccessoryId) : 'none',
      buddy: valid.has(p?.buddy) ? (p.buddy as AccessoryId) : 'none',
    };
  } catch {
    return {...DEFAULT_LOADOUT};
  }
}

export function saveAccessoryLoadout(loadout: AccessoryLoadout): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ACCESSORY_LOADOUT_KEY, JSON.stringify(loadout));
  } catch {}
}

export interface BingoCellMeta {
  id: BingoCellId;
  icon: string;
  labelJa: string;
  labelEn: string;
}

export const BINGO_CELLS: readonly BingoCellMeta[] = [
  {id: 'rendezvous', icon: '♡', labelJa: '密会成立', labelEn: 'Rendezvous'},
  {id: 'ambush', icon: '★', labelJa: '不意打ち', labelEn: 'Ambush'},
  {id: 'slip_trap', icon: '🍌', labelJa: '転倒罠', labelEn: 'Slip Trap'},
  {id: 'eavesdrop', icon: '☕', labelJa: '盗み聞き', labelEn: 'Eavesdrop'},
  {id: 'live_snap', icon: '📸', labelJa: '箔押し激写', labelEn: 'Foil Snap'},
  {id: 'blackout', icon: '⚡', labelJa: '停電発動', labelEn: 'Blackout'},
  {id: 'broadcast', icon: '🎙️', labelJa: '偽放送', labelEn: 'Fake PA'},
  {id: 'flashbang', icon: '💥', labelJa: 'フラッシュ', labelEn: 'Flashbang'},
  {id: 'k9_or_safe', icon: '🔐', labelJa: '金庫/番犬', labelEn: 'Safe / K9'},
];

export const BINGO_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function countCompletedBingoLines(done: BingoCellId[]): number {
  const set = new Set<BingoCellId>(done);
  let lines = 0;
  for (const [a, b, c] of BINGO_LINES) {
    if (
      set.has(BINGO_CELLS[a].id) &&
      set.has(BINGO_CELLS[b].id) &&
      set.has(BINGO_CELLS[c].id)
    ) {
      lines++;
    }
  }
  return lines;
}

export function loadPressStars(): number {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 40;
    const raw = window.localStorage.getItem(PRESS_STARS_KEY);
    if (raw === null) return 40;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 40;
  } catch {
    return 40;
  }
}

export function savePressStars(amount: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      PRESS_STARS_KEY,
      String(Math.max(0, Math.floor(amount))),
    );
  } catch {}
}

export function loadUnlockedAccessories(): AccessoryId[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return ['none'];
    const raw = window.localStorage.getItem(ACCESSORIES_UNLOCKED_KEY);
    if (!raw) return ['none'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['none'];
    const valid = new Set<string>(ACCESSORIES.map((a) => a.id));
    const list = parsed.filter(
      (x): x is AccessoryId => typeof x === 'string' && valid.has(x),
    );
    return list.includes('none') ? list : ['none', ...list];
  } catch {
    return ['none'];
  }
}

export function saveUnlockedAccessories(ids: AccessoryId[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ACCESSORIES_UNLOCKED_KEY, JSON.stringify(ids));
  } catch {}
}

export function loadSelectedAccessory(): AccessoryId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'none';
    const raw = window.localStorage.getItem(ACCESSORY_SELECTED_KEY);
    if (ACCESSORIES.some((a) => a.id === raw)) {
      return raw as AccessoryId;
    }
    return 'none';
  } catch {
    return 'none';
  }
}

export function saveSelectedAccessory(id: AccessoryId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(ACCESSORY_SELECTED_KEY, id);
  } catch {}
}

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
  {
    id: 'cat_paradise',
    icon: '🐱',
    titleJa: '猫まみれラッキーナイト',
    titleEn: 'Lucky Cat Paradise',
    descJa: '開幕から30秒間ラッキーニャンコ(+25%得点)自動発動♡',
    descEn: 'Start with 30s Lucky Cat (+25% scoop pts) active ♡',
    colorClass: 'border-orange-300 bg-orange-950/80 text-orange-100',
  },
  {
    id: 'chicken_festival',
    icon: '🐔',
    titleJa: 'コケッコ暴走パニック祭',
    titleEn: 'Chicken Stampede Fest',
    descJa: '開幕ゴム鶏+2＆ニワトリ爆走時間2倍の爆笑カオス！',
    descEn: '+2 Rubber Chickens & 2x Chicken Stampede duration!',
    colorClass: 'border-amber-300 bg-amber-950/80 text-amber-100',
  },
  {
    id: 'magnetic_storm',
    icon: '🧲',
    titleJa: '磁気ストーム怪盗団',
    titleEn: 'Magnetic Storm Heist',
    descJa: '開幕マグネット+2＆遠距離強奪射程が15mへ超拡大！',
    descEn: '+2 Magnets & extended 15m remote badge snatch range!',
    colorClass: 'border-cyan-300 bg-cyan-950/80 text-cyan-100',
  },
  {
    id: 'love_amp',
    icon: '📣',
    titleJa: '爆音ラブソング放送局',
    titleEn: 'Love Megaphone Amp',
    descJa: '開幕メガホン+2＆ハート泡マシン+1で一斉メロメロ♡',
    descEn: '+2 Love Megaphones & +1 Heart Bubble Machine ♡',
    colorClass: 'border-fuchsia-300 bg-fuchsia-950/80 text-fuchsia-100',
  },
  {
    id: 'golden_lens',
    icon: '✨',
    titleJa: '伝説の黄金カメラレンズ',
    titleEn: 'Golden Paparazzi Lens',
    descJa: '開幕から30秒間ゴールデンタイム(生激写2倍)が発動！',
    descEn: 'Start with 30s Golden Time (2x Live Snap points)!',
    colorClass: 'border-yellow-300 bg-yellow-950/80 text-yellow-100',
  },
  {
    id: 'clairvoyance_eye',
    icon: '👁️',
    titleJa: '千里眼パパラッチ・スコープ',
    titleEn: 'Clairvoyance Spy Scope',
    descJa: 'アクション＆激写射程+30%＆開幕ハック15秒でカメラ停止！',
    descEn: '+30% Action/Snap range & 15s Security Hack at start!',
    colorClass: 'border-emerald-300 bg-emerald-950/80 text-emerald-100',
  },
  {
    id: 'triple_fever',
    icon: '🔥',
    titleJa: '開幕SNSバズ100%大炎上',
    titleEn: 'Instant 100% SNS Fever',
    descJa: '開幕SNSバズ100%＆カオスカーニバル12秒(1.8倍)発動!!',
    descEn: 'Start with 100% SNS Buzz & 12s Chaos Carnival (1.8x)!!',
    colorClass: 'border-rose-300 bg-rose-950/80 text-rose-100',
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

const ALL_BACKUP_KEYS = [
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
  PRESS_STARS_KEY,
  ACCESSORIES_UNLOCKED_KEY,
  ACCESSORY_SELECTED_KEY,
  PALETTES_UNLOCKED_KEY,
  PALETTE_SELECTED_KEY,
  DAILY_LOGIN_KEY,
  SEASON_CLAIMED_KEY,
  PEN_NAME_KEY,
  TOUCH_SIZE_KEY,
  LOW_GFX_KEY,
  LEFT_HAND_KEY,
  COLORBLIND_KEY,
  SPRINT_BEST_KEY,
  RTA_BEST_KEY,
  TARGET_GUIDE_KEY,
  PINNED_GADGETS_KEY,
  SEASON_THEME_KEY,
  DAILY_MISSIONS_KEY,
  HALL_OF_FAME_KEY,
  HAPTICS_KEY,
  SLIM_HUD_KEY,
  PAPER_NAME_KEY,
  PAPER_STYLE_KEY,
  SHAKE_LEVEL_KEY,
  VISUAL_SFX_KEY,
  OMIKUJI_KEY,
  SOFT_FLASH_KEY,
  EDGE_ARROW_KEY,
  GRAFFITI_KEY,
  BLINDSPOT_KEY,
  LIGHT_TINT_KEY,
  INF_BEST_KEY,
  PARTNER_KEY,
  CAST_METRICS_KEY,
  GADGET_MASTERY_KEY,
  STARTER_DISGUISE_KEY,
  ACCESSORY_LOADOUT_KEY,
  PUZZLES_CLEARED_KEY,
  ENDINGS_UNLOCKED_KEY,
  FIXED_STICK_KEY,
  ECO_MODE_KEY,
  AUTO_PAUSE_KEY,
  FINALE_GIFT_KEY,
  USER_PREFS_KEY,
  CRAFTED_BONUS_KEY,
  SPONSOR_DAILY_KEY,
];

export function exportSaveBackupCode(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return '{}';
    const dump: Record<string, string> = {};
    for (const k of ALL_BACKUP_KEYS) {
      const v = window.localStorage.getItem(k);
      if (v !== null) dump[k] = v;
    }
    return JSON.stringify({v: 2, data: dump});
  } catch {
    return '{}';
  }
}

export function importSaveBackupCode(raw: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const parsed = JSON.parse(raw.trim());
    const data = parsed?.data;
    if (!data || typeof data !== 'object') return false;
    const allowed = new Set<string>(ALL_BACKUP_KEYS);
    for (const [k, v] of Object.entries(data)) {
      if (allowed.has(k) && typeof v === 'string') {
        window.localStorage.setItem(k, v);
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function resetAllLocalProgress(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    for (const k of ALL_BACKUP_KEYS) window.localStorage.removeItem(k);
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
  quoteJa?: string;
  quoteEn?: string;
  relationJa?: string;
  relationEn?: string;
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
    quoteJa: '「職務中の恋愛は厳禁よ！…あら、私宛てのバラの花束なの？♡」',
    quoteEn: '"Romance on duty is forbidden! ...Wait, are those roses for ME? ♡"',
    relationJa: '愛馬プリンスを溺愛・査察官グランデとは犬猿の仲',
    relationEn: 'Adores Horse Prince • Bitter rivals with Inspector Grande',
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
    quoteJa: '「所長のお顔がいつもと違う気が…いえ、敬礼っ!!🫡」',
    quoteEn: '"Director, you look slightly shorter today... err, SALUTE!! 🫡"',
    relationJa: '所長ヴィクトリアの忠実な右腕・番長とは宿命のライバル',
    relationEn: 'Loyal to Victoria • Clashes daily with Boss Inmates',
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
    quoteJa: '「食堂で限定プリン配布中!? 今すぐ走らなきゃ!!🍮」',
    quoteEn: '"Limited pudding in the cafeteria?! Abandon post!! 🍮"',
    relationJa: 'プリズン日報の隠れ定期購読者・トメさんの大ファン',
    relationEn: 'Secret tabloid subscribers • Big fans of Chef Tome',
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
    quoteJa: '「粋なバラじゃねぇか！今日からお前の用心棒になってやるぜ💪」',
    quoteEn: '"Classy roses! Starting tonight I’ve got your back, pal 💪"',
    relationJa: '鬼看守長と廊下で睨み合い・実は甘いお菓子に目がない',
    relationEn: 'Hallway rival to Wardens • Secretly loves sweet snacks',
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
    quoteJa: '「所長の金庫メモ、こっそり写しておいたよ。一面頼むね🕶️」',
    quoteEn: '"Copied the safe digits for you—make page one count 🕶️"',
    relationJa: '名探偵シャーロと裏情報網を共有中',
    relationEn: 'Shares underground intel with Detective Sharlo',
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
    quoteJa: '「くっ、またシャッター速度で0.1秒負けたァ!! 次こそ一面は俺のものだ📷」',
    quoteEn: '"Gah, beat my shutter by 0.1s again!! Next front page is MINE 📷"',
    relationJa: '修理工ゲンさんの元弟子・あなたの永遠のライバル',
    relationEn: 'Mechanic Gen’s former student • Your eternal camera rival',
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
    quoteJa: '「ワンッ!!（その変装はバレバレだぞ！…おっ極上クッキー？ワオ〜ン♡）」',
    quoteEn: '"WOOF!! (Nice try with the hat—wait, is that a deluxe cookie?! *wag* ♡)"',
    relationJa: '看板猫ミケには頭が上がらない・おやつに即陥落',
    relationEn: 'Soft spot for Cat Mike • Melts instantly for treats',
  },
  {
    key: 'magician',
    icon: '🎩',
    nameJa: '催眠マジシャン・ミステリオ',
    nameEn: 'Hypnotist Mysterio',
    roleJa: '全員ダンス催眠のトリックスター仲間',
    roleEn: 'Hypnotic Dance Trickster Ally',
    traitJa: '声をかけると魔法の催眠ショーを開幕し、周囲11mの全看守を踊らせる！',
    traitEn: 'Casts a hypnotic disco wave making all nearby guards dance for 9s!',
    weaknessJa: 'E/Kで即協力！ミュージカル＆大カオス狙いに最強',
    weaknessEn: 'Tap E/K for instant Dance Wave—ideal for Prison Musical!',
    quoteJa: '「さあショータイムだ🎩 指を鳴らせば監獄全体がディスコフロア♪」',
    quoteEn: '"Showtime 🎩 One snap and the whole cellblock hits the dance floor ♪"',
    relationJa: '占い師ルナと神秘のエンタメコンビ',
    relationEn: 'Stage illusion duo with Fortune Teller Luna',
  },
  {
    key: 'junior_reporter',
    icon: '📸',
    nameJa: 'おっちょこちょい新人記者・ハル',
    nameEn: 'Junior Reporter Haru',
    roleJa: '自動追撃撮影アシスト後輩',
    roleEn: 'Auto-Snap Assist Junior',
    traitJa: 'あなたが仕掛けた修羅場・転倒・催眠ダンスを自動で追撃激写（+100pt）してくれる！',
    traitEn: 'Automatically snaps your nearby drama, slips & dances for +100pt assist bonuses!',
    weaknessJa: '近くでカオスを起こすほど大喜びで連写＆好感度UP！',
    weaknessEn: 'Spark chaos nearby to rack up assist scoops & affinity!',
    quoteJa: '「先輩すごいです!! サブカメラの奇跡アングル押さえましたっ📸✨」',
    quoteEn: '"Amazing move, Senpai!! Got the secondary angle in crisp focus 📸✨"',
    relationJa: 'あなたを師匠と仰ぐ後輩・TVリナ＆DJケンと報道トリオ',
    relationEn: 'Your eager rookie • Press trio with Anchor Rina & DJ Ken',
  },
  {
    key: 'radio_dj',
    icon: '📻',
    nameJa: 'おしゃべりラジオDJ・ケン',
    nameEn: 'Chatty Radio DJ Ken',
    roleJa: 'フィーバー＆コンボ延長アシスト囚人',
    roleEn: 'Fever & Combo Extension Ally',
    traitJa: '話しかけると実況ブースからフロアを盛り上げ、バズコンボ減衰を半減＆フィーバー時間を大幅延長！',
    traitEn: 'Hypes up the whole prison via radio—halving combo decay & extending Fever +12s!',
    weaknessJa: 'E/Kで即ラジオ実況コラボ！高スコア狙いの最強相棒！',
    weaknessEn: 'Tap E/K for instant Radio Hype collab & huge score chains!',
    quoteJa: '「CHECK IT OUT📻 深夜のプリズンFM、ただいまバズ指数ぶっちぎり1位!!」',
    quoteEn: '"CHECK IT OUT 📻 Midnight Prison FM—your buzz combo is #1 on the charts!!"',
    relationJa: 'TVアナ・リナと深夜メディア同盟を結成中',
    relationEn: 'Midnight media alliance with TV Anchor Rina',
  },
  {
    key: 'clean_bot',
    icon: '🤖',
    nameJa: 'お掃除ロボット看守・スイーパー9号',
    nameEn: 'Sweeper Guard Bot #9',
    roleJa: '自律巡回＆ワックス自動拭き取りロボ',
    roleEn: 'Autonomous Sweeper Patrol Bot',
    traitJa: '床ワックスを自動で掃除しお菓子買収も一切効かない堅物ロボット！',
    traitEn: 'Wipes away floor wax automatically & ignores snacks completely!',
    weaknessJa: 'バナナの皮🍌を踏ませるとショート大回転で特大スクープ!!',
    weaknessEn: 'Trip on a Banana Peel 🍌 to short-circuit it for a mega scoop!!',
    quoteJa: '「ピピッ🤖 ワックス除去完了。…警告！バナナ皮検知！バチバチ⚡!!」',
    quoteEn: '"BEEP 🤖 Wax cleared. ...ALERT! BANANA PEEL DETECTED! BZZZT ⚡!!"',
    relationJa: 'ハッカー・ビットに度々ファームウェアをいじられる',
    relationEn: 'Frequently prank-hacked by Master Hacker Bit',
  },
  {
    key: 'gossip_chef',
    icon: '🍲',
    nameJa: 'お節介ゴシップ調理員・トメさん',
    nameEn: 'Gossip Auntie Chef Tome',
    roleJa: '超高速・3人同時ゴシップ拡散アシスト',
    roleEn: 'Triple-Spread Gossip Ally',
    traitJa: '話しかけると「あら大変!!」と大声で噂を拡散し、周囲13mのNPC最大3人を一気にメロメロ＆陽動！',
    traitEn: 'Shouts juicy prison rumors across 13m—instantly charming & distracting up to 3 guards at once!',
    weaknessJa: 'E/Kで即「井戸端ゴシップ砲」発動！カオス連鎖の起爆剤！',
    weaknessEn: 'Tap E/K for instant Triple Gossip Wave—huge chaos catalyst!',
    quoteJa: '「あらやだ大変!! みんな聞いて、今夜の食堂は恋と特ダネの大盛りよ🍲!!」',
    quoteEn: '"Oh my goodness!! Gather round everyone—hot soup AND hotter gossip 🍲!!"',
    relationJa: '刑務所じゅうの噂話の発信源・特製プリンの生みの親',
    relationEn: 'Queen of cellblock gossip • Creator of the legendary pudding',
  },
  {
    key: 'mascot_cat',
    icon: '🐱',
    nameJa: '迷子の看板猫・ミケ',
    nameEn: 'Stray Mascot Cat Mike',
    roleJa: '幸運バフ＆番犬和ませアイドル猫',
    roleEn: 'Lucky Buff & K9-Soothing Cat',
    traitJa: 'フロアを気ままに散歩する愛され看板猫。なでると15秒間スクープ得点+25%＆周囲の番犬が和み状態に♡',
    traitEn: 'Wanders freely! Pet with E/K for +25% Scoop Luck (15s) & instant K9 calming ♡',
    weaknessJa: '近づいてE/Kでなでるだけ！見つけたら即タッチしよう！',
    weaknessEn: 'Walk up and tap E/K to pet for instant Lucky Cat boost!',
    quoteJa: '「ニャ〜ン♡（ゴロゴロ…今夜の特ダネ運、25%アップしてあげるニャ🐾）」',
    quoteEn: '"Meow~ ♡ (*purrs* Blessing your front-page luck by +25% tonight 🐾)"',
    relationJa: '伝書バト・ポッポの親友＆番犬たちを統べる裏ボス',
    relationEn: 'Besties with Pigeon Poppo • Secret boss of the K9 squad',
  },
  {
    key: 'wild_chicken',
    icon: '🐔',
    nameJa: '迷子のニワトリ・コケッコ',
    nameEn: 'Stray Chicken Kokekko',
    roleJa: '驚かせると羽を散らし爆走するパニック鳥',
    roleEn: 'Panic-Sprinting Feathered Chaos Bird',
    traitJa: '不意打ちや爆竹で驚かせると「コケコッコー!!」とフロア中を爆走し、進路上の看守たちを次々よそ見＆転倒させる！',
    traitEn: 'Startle with Ambush or Firecracker to unleash a 7s panic sprint knocking guards off-balance!',
    weaknessJa: '看守の近くで驚かせると一気にパニック大連鎖!!',
    weaknessEn: 'Startle near patrolling guards for instant slapstick chaos!!',
    quoteJa: '「コケコッコー!!🐔💨（看守シフトごと羽毛の嵐に巻き込んでやるぞ!!）」',
    quoteEn: '"BOK-BOK-BOK!! 🐔💨 (Feathered chaos incoming—clear the hallway!!)"',
    relationJa: 'ゴム製ニワトリ人形をライバル視している',
    relationEn: 'Jealous rival of the Squeaky Rubber Chicken gadget',
  },
  {
    key: 'sleepy_guard',
    icon: '💤',
    nameJa: '居眠り看守・ネムリ',
    nameEn: 'Sleepy Guard Nemuri',
    roleJa: 'うたた寝巡回オフィサー',
    roleEn: 'Dozing Shift Officer',
    traitJa: '忍び足なら真横を通っても一切気づかないマイペース看守。全力ダッシュや爆竹の大きな音で目を覚ます！',
    traitEn: 'Snoozes peacefully past quiet sneaking—only loud sprints or blasts wake them!',
    weaknessJa: 'Shift忍び足で背後を取れば楽々ボーナス強奪＆恋文チャンス！',
    weaknessEn: 'Hold Shift to sneak right behind for effortless scoops!',
    quoteJa: '「むにゃ…異常なし…ぐぅ💤（忍び足なら朝までぐっすり…）」',
    quoteEn: '"Mmm... all quiet on shift... Zzz 💤 (Ti-ptoe past and I won’t wake...)"',
    relationJa: 'お昼寝パンダ・モフと秘密のお昼寝同好会メンバー',
    relationEn: 'Secret Nap Club member alongside Panda Mofu',
  },
  {
    key: 'royal_horse',
    icon: '🐴',
    nameJa: '所長の愛馬・プリンス',
    nameEn: 'Royal Horse Prince',
    roleJa: '中庭＆サーカスを駆ける気高き名馬',
    roleEn: 'Noble Courtyard & Circus Steed',
    traitJa: '近づいてE/Kでなでると豪華ロイヤルスクープ(+150pt)＆10秒間ギャロップ超加速バフをくれる！',
    traitEn: 'Pet with E/K for a +150pt Royal Scoop & 10s Gallop Speed Burst!',
    weaknessJa: '第二夜・中庭やEX第13夜・サーカスで出会えたら即ご挨拶！',
    weaknessEn: 'Greet Prince in Night 2 Courtyard or EX Night 13 Circus!',
    quoteJa: '「ヒヒーン🐴✨（気高き疾走ギャロップで締め切りをぶっちぎれ！）」',
    quoteEn: '"NEIGH!! 🐴✨ (Take this royal gallop burst and outrun the deadline!)"',
    relationJa: '所長ヴィクトリアの誇り・サーカス団員アクロの相棒',
    relationEn: 'Director Victoria’s prized steed • Circus partner of Acro',
  },
  {
    key: 'hacker_inmate',
    icon: '💻',
    nameJa: '凄腕ハッカー囚人・ビット',
    nameEn: 'Master Hacker Bit',
    roleJa: '監視カメラ＆レーザー網20秒完全停止',
    roleEn: '20s Camera & Laser Shutdown Ally',
    traitJa: '話しかけると携帯端末でセキュリティをハッキングし、全監視カメラ＆点滅レーザーを20秒間完全停止！',
    traitEn: 'Hacks prison security on E/K—shutting down ALL cameras & lasers for 20s!',
    weaknessJa: 'EX第14夜・忍者屋敷や高難度フロアの最強サポート！',
    weaknessEn: 'Tap E/K for instant 20s security blackout!',
    quoteJa: '「ファイアウォール突破完了💻 カメラもレーザーも20秒オフラインだぜ！」',
    quoteEn: '"Firewall breached 💻 All cameras & lasers offline for 20 seconds!"',
    relationJa: '名探偵シャーロの推理相棒・スイーパー9号の天敵',
    relationEn: 'Partner to Detective Sharlo • Nemesis of Sweeper Bot #9',
  },
  {
    key: 'detective_inmate',
    icon: '🔎',
    nameJa: '名探偵囚人・シャーロ',
    nameEn: 'Master Detective Sharlo',
    roleJa: '秘密金庫の暗号を1発で完全解読',
    roleEn: 'Instant Secret Safe Code Cracker',
    traitJa: '話しかけると鋭い推理で秘密金庫の暗証番号をすべて解き明かし、即開錠可能＆+160pt進呈！',
    traitEn: 'Deduces the entire Secret Safe combination instantly on E/K (+160pt)!',
    weaknessJa: 'EX第15夜・空中植物園などで会えたらすぐ協力依頼しよう！',
    weaknessEn: 'Tap E/K to unlock the Secret Safe immediately!',
    quoteJa: '「真実はいつもひとつ！金庫の暗号はもう解いたよ！」',
    quoteEn: '\"Elementary! I already cracked the Secret Safe code!\"',
    relationJa: 'ハッカー・ビットと推理相棒',
    relationEn: 'Deduction duo with Hacker Bit',
  },
  {
    key: 'poet_inmate',
    icon: '🪶',
    nameJa: 'ロマンチスト詩人・ポエマー',
    nameEn: 'Romantic Poet Poemer',
    roleJa: '20秒間ロマンス範囲＆得点+35%強化',
    roleEn: '20s Romance Range & +35% Score Buff',
    traitJa: '甘美な愛の詩を朗読し、周囲の恋文・バラ・メガホン効果を20秒間劇的パワーアップ！',
    traitEn: 'Recites sweet poetry boosting love range & romance score +35% for 20s!',
    weaknessJa: 'E/Kで即「愛の朗読バフ」発動！恋愛特化ルートの最強参謀！',
    weaknessEn: 'Tap E/K for instant Poetry Romance Boost!',
    quoteJa: '「鉄格子さえ溶かす愛の詩を、今夜あなたに贈ろう♡」',
    quoteEn: '\"Let these verses melt even iron bars tonight ♡\"',
    relationJa: '所長ヴィクトリアに密かな憧れ',
    relationEn: 'Secretly admires Director Victoria',
  },
  {
    key: 'tv_anchor',
    icon: '📺',
    nameJa: 'TV局美人アナウンサー・リナ',
    nameEn: 'Live TV Anchor Rina',
    roleJa: '18秒間全国ネット生中継（全得点1.5倍）',
    roleEn: '18s Nationwide Live TV (1.5x Score)',
    traitJa: '声をかけるとテレビクルーが生中継を開始し、18秒間あらゆるスクープ得点が1.5倍に！',
    traitEn: 'Starts a 18s live TV broadcast multiplying ALL scoop scores by 1.5x!',
    weaknessJa: 'E/Kで即オンエア開始！特大コンボ前に話しかけよう！',
    weaknessEn: 'Tap E/K right before huge combos to go live!',
    quoteJa: '「現場のリナです！ただいま奇跡のスクープが生中継中!!📺」',
    quoteEn: '\"Live from the cellblock—this scoop is breaking records!! 📺\"',
    relationJa: 'ラジオDJケン＆新人ハルと報道同盟',
    relationEn: 'Broadcast alliance with DJ Ken & Haru',
  },
  {
    key: 'fortune_teller',
    icon: '🔮',
    nameJa: '占い師囚人・ルナ',
    nameEn: 'Fortune Teller Luna',
    roleJa: 'ラッキー予言（+250pt＆バラ+1進呈）',
    roleEn: 'Lucky Prophecy (+250pt & +1 Rose)',
    traitJa: '水晶玉で今夜の運命を占い、幸運ボーナス+250ptと極上のバラの花束1本を授けてくれる！',
    traitEn: 'Reads your lucky stars—granting +250pt bonus & +1 Rose Bouquet!',
    weaknessJa: 'E/Kで毎夜1回の幸運予言を受け取ろう！',
    weaknessEn: 'Tap E/K for an instant Lucky Star blessing!',
    quoteJa: '「星が告げているわ…今夜の朝刊一面はあなたのもの🔮」',
    quoteEn: '\"The stars decree tonight’s front page belongs to you 🔮\"',
    relationJa: '催眠ミステリオと神秘コンビ',
    relationEn: 'Mystic duo with Mysterio',
  },
  {
    key: 'acrobat_inmate',
    icon: '🤸',
    nameJa: 'サーカス団員囚人・アクロ',
    nameEn: 'Circus Acrobat Acro',
    roleJa: 'バネブーツ+2補充＆跳躍アシスト',
    roleEn: 'Refills +2 Spring Dash Boots',
    traitJa: '話しかけると特製バネブーツを2足補充＆曲芸ボーナス+150ptをプレゼント！',
    traitEn: 'Hands you +2 Spring Dash Boots & +150pt acrobatic scoop!',
    weaknessJa: 'E/Kでバネブーツを即補給して柵やレーザーを飛び越えろ！',
    weaknessEn: 'Tap E/K to stock up on Spring Boots!',
    quoteJa: '「さあ跳べ！監獄のレーザーなんて華麗に宙返りだ🤸」',
    quoteEn: '\"Leap over every laser like a midnight trapeze star! 🤸\"',
    relationJa: '名馬プリンスのサーカス相棒',
    relationEn: 'Circus partner of Royal Horse Prince',
  },
  {
    key: 'vip_rich',
    icon: '💎',
    nameJa: '大富豪VIP囚人・リッチ',
    nameEn: 'Billionaire VIP Rich',
    roleJa: '超豪華スクープ対象（+320pt）',
    roleEn: 'Luxury Jackpot Target (+320pt)',
    traitJa: '優雅にフロアを散歩するセレブVIP。不意打ちor恋文で落とせば一撃+320ptの大金星！',
    traitEn: 'Wealthy celebrity VIP—charm or ambush for a massive +320pt payout!',
    weaknessJa: '恋文にも不意打ちにも弱い高配当ターゲット！',
    weaknessEn: 'High-value target vulnerable to love & ambushes!',
    quoteJa: '「ほっほっほ、朝刊に載るなら一番ゴージャスな写真にしてくれ💎」',
    quoteEn: '\"Make sure you capture my golden side for page one! 💎\"',
    relationJa: '所長ヴィクトリアのVIPスポンサー',
    relationEn: 'VIP patron of Director Victoria',
  },
  {
    key: 'inspector_boss',
    icon: '🕵️',
    nameJa: '極秘査察官・グランデ',
    nameEn: 'Chief Inspector Grande',
    roleJa: 'UR乱入エリートボス（+420pt）',
    roleEn: 'UR Elite Inspector Boss (+420pt)',
    traitJa: '高難度フロアを巡回する国家レベルの鬼査察官！攻略すればURカード＆+420ptの栄冠！',
    traitEn: 'Elite national inspector patrolling high stages—beat for UR Card & +420pt!',
    weaknessJa: '背後不意打ち・バラの花束・バナナ罠で華麗に攻略せよ！',
    weaknessEn: 'Outsmart with Back-Ambush, Roses, or Banana Traps!',
    quoteJa: '「この監獄の規律は私が守る！…なっ、恋文だと!?🕵️」',
    quoteEn: '\"Order shall prevail—wait, is that a love letter?! 🕵️\"',
    relationJa: '所長ヴィクトリアの宿敵上司',
    relationEn: 'Strict rival superior to Victoria',
  },
  {
    key: 'camera_mechanic',
    icon: '🔧',
    nameJa: 'カメラ修理工・ゲンさん',
    nameEn: 'Camera Mechanic Gen',
    roleJa: 'フラッシュ即時リチャージ＆強化',
    roleEn: 'Instant Flashbang Recharge & Upgrade',
    traitJa: 'E/Kでパパラッチ閃光フラッシュを瞬時にフル充電し、+140ptの特製レンズ整備ボーナス！',
    traitEn: 'Instantly recharges Camera Flashbang & awards +140pt tune-up!',
    weaknessJa: 'フラッシュ連発で無双したいときの頼れる職人！',
    weaknessEn: 'Tap E/K to reset Flashbang cooldown immediately!',
    quoteJa: '「よし完璧だ！こいつで看守の目をピカッと眩ませてきな🔧」',
    quoteEn: '\"Tuned to perfection—go dazzle the whole guard shift! 🔧\"',
    relationJa: '宿敵ジロウの元師匠',
    relationEn: 'Former lens mentor to Rival Jiro',
  },
  {
    key: 'weather_caster',
    icon: '🌦️',
    nameJa: 'お天気キャスター囚人・ソラ',
    nameEn: 'Weather Caster Sora',
    roleJa: '追い風加速12秒＆お天気特報（+160pt）',
    roleEn: '12s Tailwind Speed Boost (+160pt)',
    traitJa: 'E/Kで監獄の気流を味方に付け、12秒間の超高速追い風バフ＆+160ptを届ける！',
    traitEn: 'Summons a 12s tailwind speed boost & +160pt weather scoop on E/K!',
    weaknessJa: 'RTAや広大フロアの高速突破に大活躍！',
    weaknessEn: 'Ideal for speedruns & wide arena traversal!',
    quoteJa: '「今夜の監獄は快晴のちスクープ日和！追い風100%です🌦️」',
    quoteEn: '\"Tonight’s forecast: 100% chance of front-page scoops! 🌦️\"',
    relationJa: 'TVアナ・リナの天気コーナー相棒',
    relationEn: 'TV weather co-host with Anchor Rina',
  },
  {
    key: 'pigeon_poppo',
    icon: '🕊️',
    nameJa: '伝書バト・ポッポ',
    nameEn: 'Carrier Pigeon Poppo',
    roleJa: '遠隔スクープ先行投函（+180pt）',
    roleEn: 'Remote Aerial Scoop Delivery (+180pt)',
    traitJa: 'フロア上空を旋回する賢い伝書バト。E/Kで編集部へスクープを即空輸（+180pt）！',
    traitEn: 'Flies your scoop straight to the newsroom on E/K (+180pt)!',
    weaknessJa: '見かけたら即E/Kで速報空輸を頼もう！',
    weaknessEn: 'Tap E/K whenever Poppo flies nearby!',
    quoteJa: '「クルッポー🕊️（編集長へ速報原稿を空輸完了!!）」',
    quoteEn: '\"Coo-coo 🕊️ (Breaking scoop airmailed to the editor!!)\"',
    relationJa: '看板猫ミケの空飛ぶ友達',
    relationEn: 'Flying buddy of Mascot Cat Mike',
  },
  {
    key: 'nap_panda',
    icon: '🐼',
    nameJa: 'お昼寝パンダ・モフ',
    nameEn: 'Nap Panda Mofu',
    roleJa: '抱きつくと全警戒＆手配度リセット♡',
    roleEn: 'Hug to Reset All Alerts & Wanted ♡',
    traitJa: 'もふもふ癒やしパワーで、E/Kで抱きつくと全看守の警戒＆手配度を即ゼロにリセット！',
    traitEn: 'Hug with E/K to calm every guard & reset Wanted level to 0 ♡',
    weaknessJa: '大ピンチのときに抱きつけば奇跡の平和空間に！',
    weaknessEn: 'Emergency peace reset whenever guards swarm you!',
    quoteJa: '「むにゃ…もふもふしていきなよ〜🐼♡」',
    quoteEn: '"Zzz... come grab a calming fluffy hug 🐼♡"',
    relationJa: '温泉カピバラ・ユズのお昼寝仲間',
    relationEn: 'Naptime bestie of Capybara Yuzu',
  },
  {
    key: 'nurse_yuki',
    icon: '🩺',
    nameJa: '医務室ナース・ユキ',
    nameEn: 'Infirmary Nurse Yuki',
    roleJa: 'Lv1解放・癒やし＆裏ネタ提供ナース',
    roleEn: 'Lv.1 Unlock • Infirmary Intel Ally',
    traitJa: '独房棟の医務室を巡回する優しいナース。話しかけると共犯者になりお菓子＆極秘メモをくれる！',
    traitEn: 'Gentle cellblock nurse—joins as an accomplice with snacks & Safe Code clues!',
    weaknessJa: 'E/Kですぐ協力！第一夜から会える頼れる味方♡',
    weaknessEn: 'Tap E/K on Night 1+ for instant ally support ♡',
    quoteJa: '「ケガはない？秘密の差し入れと暗証番号メモ、置いておくわね🩺♡」',
    quoteEn: '"Any bruises? Leaving you snacks & a safe note right here 🩺♡"',
    relationJa: '情報屋ミミと夜勤シフトのお茶仲間',
    relationEn: 'Night-shift tea buddy with Snitch Mimi',
  },
  {
    key: 'officer_erina',
    icon: '📋',
    nameJa: '書記官看守・エリナ＆サクラ',
    nameEn: 'Officers Erina & Sakura',
    roleJa: 'Lv1解放・エリート女性巡回看守ペア',
    roleEn: 'Lv.1 Unlock • Female Patrol Officers',
    traitJa: '第一夜から登場するスタイリッシュな女性看守。恐喝ネタにも恋文にも大きくリアクション！',
    traitEn: 'Stylish female patrol officers appearing from Night 1—prime targets for romance & blackmail!',
    weaknessJa: '回避のそよ風ハプニング💨・恋文・背後拳KO！',
    weaknessEn: 'Dodge-roll breeze 💨, Love Letters & stealth back-KO!',
    quoteJa: '「シフト記録に落書きしたのは誰っ!? …キャッ、風で裾がっ💨」',
    quoteEn: '"Who doodled on my patrol log?! ...Eek, watch the breeze 💨"',
    relationJa: '鬼看守長レイカに憧れる期待の若手コンビ',
    relationEn: 'Rising rookie duo admiring Warden Reika',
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
  // Keep pinned Hall-of-Fame issues safely preserved while trimming oldest unpinned entries!
  const combined = [entry, ...existing];
  const pinned = combined.filter((e) => e.pinned);
  const unpinned = combined.filter((e) => !e.pinned);
  const maxTotal = Math.max(8, pinned.length + 4);
  const updated = [...pinned, ...unpinned]
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.issueNumber - a.issueNumber)
    .slice(0, maxTotal);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TABLOID_SHELF_KEY, JSON.stringify(updated));
    }
  } catch {}
  return updated;
}

export function togglePinTabloidIssue(issueId: number): TabloidIssue[] {
  const existing = loadTabloidShelf();
  const updated = existing.map((e) =>
    e.id === issueId ? {...e, pinned: !e.pinned} : e,
  );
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
  {
    id: 'wax_bucket',
    maxLevel: 2,
    baseCost: 700,
    icon: '🧹',
    nameJa: '清掃員ワックスバケツ',
    nameEn: 'Janitor Wax Bucket',
    descJa: '広範囲ツルツル滑走ワックス +1回/Lv',
    descEn: 'Wide-area Floor Wax Slick +1/Lv',
  },
  {
    id: 'smoke_perfume',
    maxLevel: 2,
    baseCost: 750,
    icon: '🌸',
    nameJa: '煙幕パフューム弾',
    nameEn: 'Rose Smoke Perfume',
    descJa: '視界遮断＆恋愛範囲UPのバラ煙幕 +1個/Lv',
    descEn: 'Stealth Rose Smoke Cloud (+love range) +1/Lv',
  },
  {
    id: 'firecracker_pack',
    maxLevel: 2,
    baseCost: 700,
    icon: '🧨',
    nameJa: 'リモコン爆竹セット',
    nameEn: 'Remote Firecracker Pack',
    descJa: '2.5秒後に爆音紙吹雪で全看守を陽動 +1個/Lv',
    descEn: 'Delayed confetti blast distracting nearby guards +1/Lv',
  },
  {
    id: 'paper_plane_pack',
    maxLevel: 2,
    baseCost: 720,
    icon: '✈️',
    nameJa: '恋文ペーパープレーン',
    nameEn: 'Love Paper Plane Pack',
    descJa: '鉄格子越しに遠くの看守を遠隔メロメロにする紙飛行機 +1機/Lv',
    descEn: 'Long-range flying love letter that pierces iron bars +1/Lv',
  },
  {
    id: 'holo_projector',
    maxLevel: 2,
    baseCost: 780,
    icon: '🪞',
    nameJa: '変装ホログラム装置',
    nameEn: 'Holo-Decoy Projector',
    descJa: '看守と監視カメラの視線を9秒間引きつける3D分身 +1個/Lv',
    descEn: 'Projects a dancing 3D hologram drawing guards & cameras +1/Lv',
  },
  {
    id: 'magnet_arm',
    maxLevel: 2,
    baseCost: 820,
    icon: '🧲',
    nameJa: 'マグネット・バッジキャッチャー',
    nameEn: 'Magnet Badge Catcher',
    descJa: '離れた看守や所長から遠距離で帽子・バッジを強奪 +1回/Lv',
    descEn: 'Snatch hats & Director badges from up to 9.5m away +1/Lv',
  },
  {
    id: 'love_megaphone',
    maxLevel: 2,
    baseCost: 840,
    icon: '📣',
    nameJa: 'ラブレター・メガホン',
    nameEn: 'Love Letter Megaphone',
    descJa: '前方扇状7.5mの複数NPCへ愛のポエムを一斉放送 +1回/Lv',
    descEn: 'Broadcasts love poems across a 7.5m cone charming groups +1/Lv',
  },
  {
    id: 'spring_boots_pack',
    maxLevel: 2,
    baseCost: 760,
    icon: '👢',
    nameJa: 'バネ仕掛けダッシュブーツ',
    nameEn: 'Spring Dash Boots',
    descJa: 'テーブルや低い柵・レーザーを華麗に飛び越える3Dホップ +1回/Lv',
    descEn: 'Vault cleanly over desks, tables & lasers in a 3D arc +1/Lv',
  },
  {
    id: 'invis_cloak',
    maxLevel: 2,
    baseCost: 880,
    icon: '👻',
    nameJa: '完全ステルス透明マント',
    nameEn: 'Invisibility Cloak',
    descJa: '6秒間看守・番犬・カメラ・レーザーから完全透明化 +1回/Lv',
    descEn: '6s ghost cloak invisible to guards, K9s, cameras & lasers +1/Lv',
  },
  {
    id: 'pepper_pack',
    maxLevel: 2,
    baseCost: 780,
    icon: '🌶️',
    nameJa: 'くしゃみコショウ爆弾',
    nameEn: 'Pepper Sneeze Bomb',
    descJa: '周囲7mの看守全員を連続くしゃみ9秒無力化 +1個/Lv',
    descEn: 'Spice cloud makes all guards within 7m sneeze for 9s +1/Lv',
  },
  {
    id: 'rubber_chicken_pack',
    maxLevel: 2,
    baseCost: 740,
    icon: '🐥',
    nameJa: '爆音ゴム製ニワトリ人形',
    nameEn: 'Squeaky Rubber Chicken',
    descJa: '絶叫グァーッ音で16m内の全看守を一斉陽動 +1個/Lv',
    descEn: 'Hilarious mega-squeak lures all guards within 16m +1/Lv',
  },
  {
    id: 'bubble_machine_pack',
    maxLevel: 2,
    baseCost: 840,
    icon: '🫧',
    nameJa: 'ハート型シャボン玉マシン',
    nameEn: 'Heart Bubble Machine',
    descJa: '9秒間ピンクの泡を噴射し通る看守を次々メロメロに +1台/Lv',
    descEn: 'Deploys a 9s bubble emitter charming every passing guard +1/Lv',
  },
  {
    id: 'whoopee_pack',
    maxLevel: 2,
    baseCost: 720,
    icon: '💨',
    nameJa: 'ブーブークッション罠',
    nameEn: 'Whoopee Cushion Trap',
    descJa: '踏んだ看守が爆音＆大赤面で10秒硬直する爆笑罠 +1個/Lv',
    descEn: 'Hilarious fart trap stunning blushing guards for 10s +1/Lv',
  },
  {
    id: 'confetti_pack',
    maxLevel: 2,
    baseCost: 760,
    icon: '🎉',
    nameJa: '紙吹雪クラッカー砲',
    nameEn: 'Confetti Party Cannon',
    descJa: '前方9mへ虹色紙吹雪を発射し看守たちを8秒間ダンス混乱 +1発/Lv',
    descEn: '9m rainbow confetti cone turning guards into dancers for 8s +1/Lv',
  },
  {
    id: 'disco_ball_pack',
    maxLevel: 2,
    baseCost: 840,
    icon: '🪩',
    nameJa: 'ミニディスコボール',
    nameEn: 'Mini Disco Ball',
    descJa: '10秒間ミラーボールを展開し周囲6.5mの看守を全員ダンス状態に +1個/Lv',
    descEn: '10s spinning mirror ball making all guards in 6.5m dance +1/Lv',
  },
  {
    id: 'grapple_pack',
    maxLevel: 2,
    baseCost: 880,
    icon: '🪝',
    nameJa: '怪盗グラップルフック',
    nameEn: 'Phantom Grapple Hook',
    descJa: '前方8.5mへ無敵ワイヤー高速移動！障害物やレーザーを一閃突破 +1回/Lv',
    descEn: 'Zip 8.5m forward over lasers & hazards with invuln wire +1/Lv',
  },
  {
    id: 'mirror_shield_pack',
    maxLevel: 2,
    baseCost: 900,
    icon: '🛡️',
    nameJa: 'レーザー反射鏡シールド',
    nameEn: 'Laser Mirror Shield',
    descJa: '10秒間カメラ・レーザーを完全無効化し発見看守を反射スタン +1個/Lv',
    descEn: '10s golden shield deflecting cameras, lasers & guard alerts +1/Lv',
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
    descJa: '激写図鑑を12種以上解放',
    descEn: 'Unlock 12+ Scoop Album cards.',
  },
  {
    id: 'paper_sniper',
    icon: '✈️',
    titleJa: '紙飛行機スナイパー',
    titleEn: 'Paper Plane Sniper',
    descJa: '恋文ペーパープレーンで遠隔メロメロを命中させる',
    descEn: 'Charm a guard from afar using a Love Paper Plane.',
  },
  {
    id: 'dj_fever_king',
    icon: '📻',
    titleJa: 'ラジオDJフィーバー王',
    titleEn: 'Radio DJ Fever King',
    descJa: 'おしゃべりラジオDJ・ケンと実況コラボを発動する',
    descEn: 'Trigger a live Radio Hype collab with DJ Ken.',
  },
  {
    id: 'challenge_master',
    icon: '🏅',
    titleJa: '縛りプレイ制覇者',
    titleEn: 'Challenge Modifier Master',
    descJa: 'いずれかの縛りルールONでステージクリアする',
    descEn: 'Clear any night with a Challenge Modifier enabled.',
  },
  {
    id: 'sakura_escape',
    icon: '🌸',
    titleJa: 'サクラ気球の風流怪盗',
    titleEn: 'Sakura Balloon Phantom',
    descJa: 'EX第9夜・サクラ足湯の湯けむり中庭をクリア',
    descEn: 'Clear EX Night 9 (Sakura Footbath Courtyard).',
  },
  {
    id: 'space_shuttle_clear',
    icon: '🚀',
    titleJa: '銀河一面スペース・レジェンド',
    titleEn: 'Orbital Shuttle Legend',
    descJa: 'EX第10夜・スターライト軌道監獄を完全制覇',
    descEn: 'Clear EX Night 10 (Starlight Orbital Prison).',
  },
  {
    id: 'rainbow_god_24',
    icon: '🌈',
    titleJa: '全種レインボー朝刊神',
    titleEn: 'Full Rainbow Press God',
    descJa: 'ネオノワール激写図鑑の全60種カードをコンプリート',
    descEn: 'Unlock all 60 Scoop Album cards.',
  },
  {
    id: 'chicken_commander',
    icon: '🐔',
    titleJa: 'ニワトリ・パニック指揮官',
    titleEn: 'Chicken Stampede Commander',
    descJa: '迷子のニワトリ・コケッコを爆走させて看守を転倒させる',
    descEn: 'Bowl over a guard with a startled Chicken Stampede.',
  },
  {
    id: 'cat_bestie',
    icon: '🐱',
    titleJa: '看板猫ミケの大親友',
    titleEn: 'Mascot Cat Mike Bestie',
    descJa: '迷子の看板猫・ミケをなでてラッキーバフを発動する',
    descEn: 'Pet stray Mascot Cat Mike for Lucky Cat +25%.',
  },
  {
    id: 'drone_hunter',
    icon: '🎁',
    titleJa: '空の補給ハンター',
    titleEn: 'Aerial Supply Hunter',
    descJa: '怪盗ドローンが投下した空中補給箱を回収する',
    descEn: 'Collect a parachuted Aerial Drone Supply Crate.',
  },
  {
    id: 'megaphone_maestro',
    icon: '📣',
    titleJa: '愛のメガホン伝道師',
    titleEn: 'Love Megaphone Maestro',
    descJa: 'ラブレター・メガホンで複数NPCを一斉メロメロにする',
    descEn: 'Charm 2+ NPCs at once with the Love Letter Megaphone.',
  },
  {
    id: 'buzzer_miracle',
    icon: '⏱️',
    titleJa: '奇跡のブザービーター',
    titleEn: 'Deadline Buzzer-Beater',
    descJa: '締め切り残り10秒以内でゴールへ飛び込む',
    descEn: 'Reach the extraction goal with 10s or less remaining.',
  },
  {
    id: 'grand_tour_13',
    icon: '🎪',
    titleJa: '海底＆特急＆サーカス完全制覇',
    titleEn: 'Grand Tour EX11–13 Legend',
    descJa: 'EX第11〜13夜（海底ドーム・特急・サーカス）のいずれかをクリア',
    descEn: 'Clear EX Night 11, 12, or 13!',
  },
  {
    id: 'night_20_moon',
    icon: '🌕',
    titleJa: '第20夜・月面ルナベース制覇',
    titleEn: 'Night 20 Lunar Base Conqueror',
    descJa: '最終夜EX第20夜・月面プリズンをクリアする',
    descEn: 'Clear EX Night 20 (Lunar Base Moon Prison).',
  },
  {
    id: 'puzzle_master_5',
    icon: '🧩',
    titleJa: '詰将棋ステルス・パズル名人',
    titleEn: 'Stealth Puzzle Grandmaster',
    descJa: '詰将棋ステルス・パズルを1問以上クリアする',
    descEn: 'Clear a Stealth Puzzle Challenge.',
  },
  {
    id: 'gadget_crafter_pro',
    icon: '🛠️',
    titleJa: '裏ショップ合成クラフト職人',
    titleEn: 'Master Gadget Crafter',
    descJa: 'ガジェット合成工房で特製パックをクラフトする',
    descEn: 'Craft any fused gadget kit at the Crafting Bench.',
  },
  {
    id: 'safari_photo_pro',
    icon: '📸',
    titleJa: '激写サファリ・特写カメラマン',
    titleEn: 'Photo Safari Ace',
    descJa: 'ノーバトル激写サファリモードを完走する',
    descEn: 'Finish a 75s Photo Safari session.',
  },
  {
    id: 'infinite_b5',
    icon: '♾️',
    titleJa: '無限ダンジョン深淵の挑戦者',
    titleEn: 'Infinite Dungeon Explorer',
    descJa: '無限ダンジョン監獄モードでB2F以上へ到達する',
    descEn: 'Reach Floor B2F or deeper in Infinite Dungeon.',
  },
  {
    id: 'ending_collector_8',
    icon: '🎬',
    titleJa: 'マルチエンディング図鑑コレクター',
    titleEn: 'Multi-Ending Collector',
    descJa: 'エンディング図鑑を3種以上回収する',
    descEn: 'Unlock 3+ unique Endings in the Ending Gallery.',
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
    wax_bucket: 0,
    smoke_perfume: 0,
    firecracker_pack: 0,
    paper_plane_pack: 0,
    holo_projector: 0,
    magnet_arm: 0,
    love_megaphone: 0,
    spring_boots_pack: 0,
    invis_cloak: 0,
    pepper_pack: 0,
    rubber_chicken_pack: 0,
    bubble_machine_pack: 0,
    whoopee_pack: 0,
    confetti_pack: 0,
    disco_ball_pack: 0,
    grapple_pack: 0,
    mirror_shield_pack: 0,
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
      decoy_mannequin: Math.min(2, Math.max(0, Number(parsed?.decoy_mannequin) || 0)),
      wax_bucket: Math.min(2, Math.max(0, Number(parsed?.wax_bucket) || 0)),
      smoke_perfume: Math.min(2, Math.max(0, Number(parsed?.smoke_perfume) || 0)),
      firecracker_pack: Math.min(2, Math.max(0, Number(parsed?.firecracker_pack) || 0)),
      paper_plane_pack: Math.min(2, Math.max(0, Number(parsed?.paper_plane_pack) || 0)),
      holo_projector: Math.min(2, Math.max(0, Number(parsed?.holo_projector) || 0)),
      magnet_arm: Math.min(2, Math.max(0, Number(parsed?.magnet_arm) || 0)),
      love_megaphone: Math.min(2, Math.max(0, Number(parsed?.love_megaphone) || 0)),
      spring_boots_pack: Math.min(2, Math.max(0, Number(parsed?.spring_boots_pack) || 0)),
      invis_cloak: Math.min(2, Math.max(0, Number(parsed?.invis_cloak) || 0)),
      pepper_pack: Math.min(2, Math.max(0, Number(parsed?.pepper_pack) || 0)),
      rubber_chicken_pack: Math.min(2, Math.max(0, Number(parsed?.rubber_chicken_pack) || 0)),
      bubble_machine_pack: Math.min(2, Math.max(0, Number(parsed?.bubble_machine_pack) || 0)),
      whoopee_pack: Math.min(2, Math.max(0, Number(parsed?.whoopee_pack) || 0)),
      confetti_pack: Math.min(2, Math.max(0, Number(parsed?.confetti_pack) || 0)),
      disco_ball_pack: Math.min(2, Math.max(0, Number(parsed?.disco_ball_pack) || 0)),
      grapple_pack: Math.min(2, Math.max(0, Number(parsed?.grapple_pack) || 0)),
      mirror_shield_pack: Math.min(2, Math.max(0, Number(parsed?.mirror_shield_pack) || 0)),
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
  if (stageScoop >= targetScoop * 2.2) {
    return 'SSS';
  }
  if (stageScoop >= targetScoop * 1.8) {
    return 'SS';
  }
  if (
    stageScoop >= targetScoop * 1.45 ||
    (stageScoop >= targetScoop * 1.15 && elapsedSec <= 55)
  ) {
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
  const rankOrder: Record<StageRank, number> = {B: 1, A: 2, S: 3, SS: 4, SSS: 5};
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
    if (PLAYER_OUTFITS.some((o) => o.id === raw)) {
      return raw as PlayerOutfitId;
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
