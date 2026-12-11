/**
 * Milestone 1 / Sprint 1.4 — Live 3D Frustum Photo Projection Evaluator &
 * Front-Page Tabloid Newspaper Real-Capture Compositor.
 *
 * - Projects live 3D NPCs (head & feet) + mid-air Flying Props through the active Three.js
 *   PerspectiveCamera with real Wall Line-of-Sight occlusion!
 * - Computes live AF tracking brackets, Centering, Framing Size, Camera-Eye-Contact,
 *   Multi-Subject Group, and Decisive Moment Bonuses (Rendezvous, Triangle, Flying Hat,
 *   Banana Wipeout, Rare Cosplay, Surprise Jump, Breeze Flutter, Gala Dance).
 * - Composites the ACTUAL live WebGL screenshot onto a crisp 960x720 Front-Page Tabloid
 *   Newspaper PNG ready for in-game Gallery storage & 1-click download!
 */
import * as THREE from 'three';
import type {Lang, StageDefinition} from '../types';
import type {FlyingPropRuntime} from './flyingProps';
import type {RuntimeNpc} from './simTypes';
import {hasLineOfSight, npcDisplayName} from './spatialMath';

export type PhotoGrade = 'S+' | 'S' | 'A' | 'B' | 'C';
export type CameraLensFilter = 'standard' | 'noir' | 'shojo';
export type PhotoRarityTier = 'UR' | 'SSR' | 'SR' | 'R' | 'N';
export type FaceAngleKind = 'front' | 'side' | 'back';
export type BroadsheetLayoutId = 'tabloid' | 'gossip' | 'cinema';
export type PhotoToneId = 'original' | 'bw' | 'sepia' | 'vivid';
export type PaperStickerId = 'none' | 'secret' | 'scoop' | 'heart';
export type SelfiePoseId = 'peace' | 'salute' | 'point';

export interface ViewfinderSubjectBox {
  id: string;
  name: string;
  xNorm: number; // 0..1 screen left->right
  yNorm: number; // 0..1 screen top->bottom
  headXNorm: number; // v8.9 Idea #1: Exact projected face X (0..1)
  headYNorm: number; // v8.9 Idea #1: Exact projected face Y (0..1)
  wNorm: number;
  hNorm: number;
  momentTagJa: string;
  momentTagEn: string;
  momentBonus: number;
  rarity: PhotoRarityTier;
  rarityBonus: number;
  faceAngle: FaceAngleKind;
  faceBonus: number;
  closeupFaceBonus: number;
  isNewSubject: boolean; // v8.9 Idea #2: First-time photographed tonight (+120pt!)
  newSubjectBonus: number;
  turnLookCombo: boolean; // v8.9 Idea #3: Post-Love/Whistle Turn-Around Eye-Contact (+150pt!)
  turnLookBonus: number;
  inCenter: boolean;
  facingCamera: boolean;
  isHot: boolean;
  onCooldown: boolean;
}

export interface ViewfinderEvalResult {
  subjects: ViewfinderSubjectBox[];
  primarySubjectId: string | null;
  primarySubjectName: string;
  headlineJa: string;
  headlineEn: string;
  totalScore: number;
  rank: PhotoGrade;
  centerBonus: number;
  framingBonus: number;
  momentBonus: number;
  groupBonus: number;
  facingBonus: number;
  rarityBonus: number;
  newSubjectBonus: number;
  turnLookBonus: number;
  lowAngleBonus: number;
  smokeShotBonus: number;
  doubleFaceBonus: number;
  doubleFaceLock: boolean;
  airborneShotBonus: number;
  peepholeBonus: number;
  breathFocusBonus: number;
  selfieBonus: number;
  postboxEdgeBonus: number;
  /** v9.5 Idea #2: Unphotographed Cast Direction Edge Radar ('left' | 'right' | 'both' | 'none') */
  newSubjectHintDir: 'left' | 'right' | 'both' | 'none';
  /** v9.9 Idea #1: 👑 MIRACLE S+ Promotion when >=3 elite conditions stack on one frame! */
  isMiracle: boolean;
  /** v10.0 Idea #1: Remaining Unphotographed High-Rarity Targets on This Floor */
  remainingUrCount: number;
  remainingSsrCount: number;
  bestRarity: PhotoRarityTier;
  bestFaceAngle: FaceAngleKind;
  breakdownTagsJa: string[];
  breakdownTagsEn: string[];
}

export interface CapturedTabloidPhoto {
  id: string;
  dataUrl: string;
  headline: string;
  rank: PhotoGrade;
  score: number;
  stageName: string;
  timestamp: string;
  tags: string[];
  /** v8.8 Idea #3: Instant 3-Line Score Breakdown shown right on Polaroid fly-in! */
  scoreBreakdown?: string[];
  /** v9.1 Idea #1: Live Best-Shot Delta Comparison Text */
  bestCompareText?: string;
  /** v9.2 Idea #7: Gallery Favorite Star Pin */
  favorite?: boolean;
  /** v9.3 Idea #9: Pinned as Title Screen Polaroid Showcase Frame */
  pinnedTitle?: boolean;
  /** v9.9 Idea #1: 👑 MIRACLE S+ Gold Showcase Flag */
  isMiracle?: boolean;
  /** v9.9 Idea #8: Primary Star Subject Name for Step 2 MVP Highlight */
  primarySubjectName?: string;
  rarity?: PhotoRarityTier;
  faceAngle?: FaceAngleKind;
  vantage2F?: boolean;
  subjectCount?: number;
  hasDirector?: boolean;
  is3PanelComic?: boolean;
}

export type TabloidEditionStyleId =
  | 'director_scandal_special'
  | 'romance_gossip_special'
  | 'highground_paparazzi_extra'
  | 'brawl_ko_flash_extra'
  | 'group_chaos_edition'
  | 'noir_front_page';

export interface DynamicTabloidLayout {
  styleId: TabloidEditionStyleId;
  ribbonText: string;
  ribbonCls: string;
  headline: string;
  subhead: string;
  leadBody: string;
  comboTag: string;
}

/**
 * Idea #7 — Subject-Combo Dynamic Front-Page Newspaper Layout Auto-Generator (`v7.29`).
 * Inspects the real [P] 3D shots snapped during the night to craft a tailored edition banner,
 * headline, subhead & 2-column journalistic article!
 */
export function generateDynamicTabloidEdition(
  photos: CapturedTabloidPhoto[],
  lang: Lang,
): DynamicTabloidLayout {
  const isEn = lang === 'en';
  const sorted = [...photos].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  const allText = photos
    .map((p) => `${p.headline} ${(p.tags ?? []).join(' ')}`)
    .join(' ');
  const totalScore = photos.reduce((sum, p) => sum + p.score, 0);
  const hasDirector =
    photos.some((p) => p.hasDirector) ||
    /所長|VIP|DIRECTOR|INSPECTOR|監査官/i.test(allText);
  const hasRomance =
    /密会|三角関係|メロメロ|そよ風|RENDEZVOUS|TRIANGLE|CHARMED|FLUTTER|SCANDAL/i.test(
      allText,
    );
  const hasHighGround =
    photos.some((p) => p.vantage2F) || /2F|高所|キャットウォーク|CATWALK/i.test(allText);
  const hasBrawlOrKo =
    /乱闘|KO|バナナ|帽子|BRAWL|KNOCKED|BANANA|FLYING|HAT-SNATCH/i.test(allText);
  const hasGroup =
    photos.some((p) => (p.subjectCount ?? 0) >= 2) ||
    /同時フレーム|IN FRAME/i.test(allText);
  const stageLabel = best?.stageName || (isEn ? 'Cellblock' : '深夜の監獄');

  if (hasDirector && hasRomance) {
    return {
      styleId: 'director_scandal_special',
      ribbonText: isEn
        ? '👑 ULTRA-SPECIAL • DIRECTOR ROMANCE FRONT PAGE'
        : '👑 超特大号外・所長スキャンダル一面ジャック!!',
      ribbonCls: 'bg-gradient-to-r from-rose-700 via-fuchsia-700 to-amber-600 text-amber-100',
      headline: isEn
        ? `SHOCKING! TOP BRASS CAUGHT IN MIDNIGHT SCANDAL AT ${stageLabel.toUpperCase()}!`
        : `【世紀の特ダネ】最高幹部の禁断スキャンダルを${stageLabel}で完全激写!!`,
      subhead: isEn
        ? `${photos.length} verified 3D press prints • Total Photo Value +${totalScore}pt`
        : `実写スクープ全${photos.length}枚収録・写真評価計 +${totalScore}pt`,
      leadBody: isEn
        ? 'An anonymous prison photojournalist slipped past every patrol to capture undeniable close-up proof of top-level romance behind bars. Copies sold out before dawn!'
        : '厳重警備をくぐり抜けた凄腕パパラッチが、監獄トップ幹部の決定的瞬間を望遠レンズで鮮明に捉えた。朝刊は発売10分で全戸完売の社会現象に！',
      comboTag: isEn ? '👑 VIP × 💘 ROMANCE COMBO' : '👑 VIP幹部 × 💘 禁断ロマンス特集',
    };
  }

  if (hasRomance) {
    return {
      styleId: 'romance_gossip_special',
      ribbonText: isEn
        ? '💘 ROMANCE GOSSIP EXTRA EDITION'
        : '💘 禁断の獄中ロマンス緊急特集号',
      ribbonCls: 'bg-gradient-to-r from-pink-600 to-rose-600 text-white',
      headline: isEn
        ? `LOVE BEHIND BARS! SECRET RENDEZVOUS EXPOSED LIVE ON FILM!`
        : `【独占恋愛スクープ】深夜の${stageLabel}で禁断の密会＆急接近を激写♡`,
      subhead: isEn
        ? `Best Grade [${best?.rank ?? 'A'}] • Readers swooning across the city!`
        : `最高ランク[${best?.rank ?? 'A'}]・読者アンケート「尊すぎる」98%!!`,
      leadBody: isEn
        ? 'Whispers echoed through the cellblock, and our front-page lens caught every blush and heartbeat. Guards insist they were only "inspecting patrol routes together."'
        : '看守と囚人たちの秘められた恋模様をカメラが逃さずキャッチ。当事者らは「巡回の打ち合わせだった」と顔を真っ赤にして弁明している。',
      comboTag: isEn ? '💘 SECRET LOVE EDITION' : '💘 恋愛ゴシップ2段見出し版',
    };
  }

  if (hasHighGround) {
    return {
      styleId: 'highground_paparazzi_extra',
      ribbonText: isEn
        ? '🦅 2F CATWALK AERIAL SCOOP SPECIAL'
        : '🦅 2階キャットウォーク極秘俯瞰スクープ号外',
      ribbonCls: 'bg-gradient-to-r from-sky-700 to-indigo-700 text-amber-200',
      headline: isEn
        ? `SHOT FROM ABOVE! PHANTOM LENS STRIKES FROM THE 2ND-FLOOR CATWALK!`
        : `【高所パパラッチ特報】2階キャットウォークからの神アングル激写!!`,
      subhead: isEn
        ? `High-Ground +25% Vantage Bonus • ${photos.length} crisp aerial prints`
        : `高所アングル+25%ボーナス達成・全${photos.length}枚の鳥瞰スクープ`,
      leadBody: isEn
        ? 'Patrolling officers never once looked up as our reporter scaled the steel catwalk, snagged the master keycard, and snapped razor-sharp telephoto evidence from overhead.'
        : '地上を巡回する看守たちの死角――頭上2.65mの鉄骨キャットウォークから放たれた望遠ショットが、監獄セキュリティの盲点を鮮やかに暴き出した。',
      comboTag: isEn ? '🦅 2F VANTAGE EXCLUSIVE' : '🦅 2F高所アングル独占版',
    };
  }

  if (hasBrawlOrKo) {
    return {
      styleId: 'brawl_ko_flash_extra',
      ribbonText: isEn
        ? '💥 CELLBLOCK ACTION & KNOCKOUT EXTRA'
        : '💥 監獄大乱闘＆衝撃KO瞬間・緊急号外',
      ribbonCls: 'bg-gradient-to-r from-amber-600 to-red-700 text-yellow-100',
      headline: isEn
        ? `FLYING HATS & BANANA WIPEOUTS! TOTAL COMEDY CHAOS IN ${stageLabel.toUpperCase()}!`
        : `【衝撃の決定的瞬間】帽子が舞う大乱闘＆豪快KO劇を${stageLabel}で激写!!`,
      subhead: isEn
        ? `Peak Action Shot [${best?.rank ?? 'A'}] • +${totalScore}pt Front-Page Impact`
        : `決定的シャッター[${best?.rank ?? 'A'}]・迫力スコア計 +${totalScore}pt`,
      leadBody: isEn
        ? 'Caps soared, boots skidded, and guards tumbled like dominoes while our shutter clicked at 1/1000s—delivering the wildest action spread in Prison Times history!'
        : '1/1000秒の高速シャッターが捉えたのは、宙を舞う制帽とドタバタ大転倒の瞬間！プリズン日報史上もっとも躍動感あふれる一面となった。',
      comboTag: isEn ? '💥 ACTION & KO EDITION' : '💥 衝撃スクープ号外版',
    };
  }

  if (hasGroup) {
    return {
      styleId: 'group_chaos_edition',
      ribbonText: isEn
        ? '👥 ALL-STAR PANORAMA FRONT PAGE'
        : '👥 監獄オールスター同時激写・パノラマ一面',
      ribbonCls: 'bg-gradient-to-r from-emerald-700 to-teal-700 text-amber-100',
      headline: isEn
        ? `ALL-STAR LINEUP CAUGHT IN ONE UNFORGETTABLE PRISON PANORAMA!`
        : `【奇跡の共演】${stageLabel}の人気キャスト陣を一枚に収めた黄金ショット!!`,
      subhead: isEn
        ? `Multi-Subject Framing • ${photos.length} Live 3D Prints Collected`
        : `複数人同時フレーム達成・今夜の厳選カット全${photos.length}枚`,
      leadBody: isEn
        ? 'Timing, stealth, and a wide optical eye converged to frame multiple cellblock personalities together on tomorrow’s collector’s edition cover.'
        : '緻密な潜入と抜群のシャッタータイミングで、個性豊かな監獄の面々を絶妙な構図に収めることに成功。永久保存版の一面が完成した。',
      comboTag: isEn ? '👥 GROUP PANORAMA EDITION' : '👥 群像パノラマ特別版',
    };
  }

  return {
    styleId: 'noir_front_page',
    ribbonText: isEn
      ? '🗞️ MIDNIGHT NOIR EXCLUSIVE EDITION'
      : '🗞️ 深夜のプリズン特ダネ一面',
    ribbonCls: 'bg-stone-900 text-amber-300',
    headline: best?.headline || (isEn ? 'MIDNIGHT SCOOP DELIVERED!' : '深夜の監獄特ダネを独占激写!!'),
    subhead: isEn
      ? `${photos.length} Live 3D Shots • Top Rank [${best?.rank ?? 'B'}]`
      : `今夜の3D生激写 全${photos.length}枚・最高ランク[${best?.rank ?? 'B'}]`,
    leadBody: isEn
      ? 'Slipping silently through shadow and spotlight, our midnight reporter filed a fresh batch of genuine 3D photographs straight to the morning rotary press.'
      : 'サーチライトと看守の目をかいくぐり、現場で撮り下ろした本物の3Dスクープ写真が輪転機へと送り込まれた。明日の朝刊が待ちきれない！',
    comboTag: isEn ? '📸 LIVE 3D EDITION' : '📸 実写スクープ通常版',
  };
}

/**
 * v8.6 Idea #2 — Dynamic Reiwa Netizen Buzz Replies tailored to tonight's actual captured shots!
 */
export function generateNetizenBuzzReplies(
  photos: CapturedTabloidPhoto[],
  lang: Lang,
): Array<{handle: string; text: string; likes: string}> {
  const isEn = lang === 'en';
  const joined = photos.map((p) => `${p.headline} ${(p.tags ?? []).join(' ')}`).join(' ');
  const hasDir = /所長|VIP|DIRECTOR|INSPECTOR/i.test(joined);
  const hasRom = /密会|三角|恋|メロメロ|RENDEZVOUS|TRIANGLE|CHARMED/i.test(joined);
  const hasAct = /KO|乱闘|バナナ|帽子|3コマ|BRAWL|WIPEOUT|FLYING|COMIC/i.test(joined);
  const out: Array<{handle: string; text: string; likes: string}> = [];
  if (hasDir) {
    out.push({
      handle: '@prison_watcher',
      text: isEn
        ? 'NO WAY they caught the Director in 4K 😭🔥 front page of the century!!'
        : '所長ガチ激写されてて草😭😭 今世紀最大のスキャンダルきたwww',
      likes: '24.8K',
    });
  }
  if (hasRom) {
    out.push({
      handle: '@tabloid_shipper',
      text: isEn
        ? 'Wait this cellblock romance arc is BETTER than prime-time drama 😭💘'
        : '獄中ロマンス尊すぎて朝刊3部買った…尊死💘📰',
      likes: '18.2K',
    });
  }
  if (hasAct) {
    out.push({
      handle: '@paparazzi_pro',
      text: isEn
        ? 'That shutter timing on the flying hat & wipeout is Pulitzer-worthy 📸💥'
        : '飛ぶ帽子と転倒のシャッタータイミング神すぎん!? ピューリッツァー賞確定📸💥',
      likes: '15.6K',
    });
  }
  while (out.length < 2) {
    out.push(
      out.length === 0
        ? {
            handle: '@morning_reader',
            text: isEn
              ? 'How did the photographer sneak past EVERY guard?! Legend 🥷📸'
              : '看守の目かいくぐってこの画角はプロすぎる…伝説のパパラッチ🥷📸',
            likes: '9.4K',
          }
        : {
            handle: '@pudding_guard',
            text: isEn
              ? 'Hey wait is that my pudding cup in the background?! 😂🍮'
              : 'ちょっと待って後ろに映ってるの俺の食堂プリンじゃね!?😂🍮',
            likes: '6.1K',
          },
    );
  }
  return out.slice(0, 3);
}

/**
 * v9.4 Idea #5 — Chief Editor 5-Star Review & Snappy 1-Line Editorial Verdict!
 */
export function computeChiefEditorReview(params: {
  score: number;
  targetScoop: number;
  bestPhotoRank?: PhotoGrade;
  zeroAlerts: boolean;
  photoCount: number;
  lang: Lang;
}): {stars: number; starText: string; comment: string} {
  const {score, targetScoop, bestPhotoRank, zeroAlerts, photoCount, lang} = params;
  const isEn = lang === 'en';
  let stars = 3;
  if (score >= targetScoop * 1.3) stars += 1;
  if (bestPhotoRank === 'S+' || bestPhotoRank === 'S' || zeroAlerts) stars += 1;
  if (photoCount === 0 && score < targetScoop * 1.1) stars = Math.max(2, stars - 1);
  stars = Math.max(2, Math.min(5, stars));
  const starText = '★'.repeat(stars) + '☆'.repeat(5 - stars);

  let comment: string;
  if (stars === 5 && bestPhotoRank === 'S+') {
    comment = isEn
      ? 'Chief Editor: "PULITZER MATERIAL!! Print 2 million extra copies right now!!"'
      : '編集長「ピューリッツァー賞確定だ!! いますぐ輪転機フル稼働で200万部刷れ!!」';
  } else if (stars === 5 && zeroAlerts) {
    comment = isEn
      ? 'Chief Editor: "Zero alerts AND front-page gold?! You’re a living phantom!"'
      : '編集長「完全無発見でこの一面スクープとは…お前、伝説の怪盗記者か!!」';
  } else if (stars >= 4) {
    comment = isEn
      ? 'Chief Editor: "Spicy headline, crisp framing! Readers are gonna eat this up!"'
      : '編集長「キレのある見出しに極上のアングル！明日の朝刊は売り切れ必至だぜ！」';
  } else if (photoCount === 0) {
    comment = isEn
      ? 'Chief Editor: "Good scoop—next night snap a live [P] photo for 5-Star front-page glory!"'
      : '編集長「悪くないが…次の夜は[P]カメラで生激写を決めて5つ星一面を狙えよ！」';
  } else {
    comment = isEn
      ? 'Chief Editor: "Solid front page! Aim for UR front-face shots next night for 5 Stars!"'
      : '編集長「上出来だ！次はURキャラの正面顔ロックで満点5つ星を獲りに行こうぜ！」';
  }
  return {stars, starText, comment};
}

/**
 * v9.9 Idea #5 — Dynamic Reiwa Trending Hashtag Generator (3 tailored tags for Broadsheet & PNG!)
 */
export function generateTabloidHashtags(params: {
  photos: CapturedTabloidPhoto[];
  zeroAlerts: boolean;
  coupleCount: number;
  ambushCount: number;
  lang: Lang;
}): string[] {
  const {photos, zeroAlerts, coupleCount, ambushCount, lang} = params;
  const isEn = lang === 'en';
  const joined = photos.map((p) => `${p.headline} ${(p.tags ?? []).join(' ')}`).join(' ');
  const tags: string[] = [];
  if (photos.some((p) => p.isMiracle)) {
    tags.push(isEn ? '#MiracleShot' : '#奇跡の1枚');
  }
  if (/所長|VIP|DIRECTOR|INSPECTOR/i.test(joined)) {
    tags.push(isEn ? '#DirectorIn4K' : '#所長4K激写');
  }
  if (coupleCount > 0 || /密会|三角|恋|RENDEZVOUS|TRIANGLE/i.test(joined)) {
    tags.push(isEn ? '#CellblockRomance' : '#禁断の密会');
  }
  if (/自撮り|セルフィー|SELFIE/i.test(joined)) {
    tags.push(isEn ? '#PrisonSelfie' : '#監獄セルフィー');
  }
  if (zeroAlerts) {
    tags.push(isEn ? '#PhantomGhost' : '#完全無発見ゴースト');
  }
  if (ambushCount >= 2 || /KO|乱闘|足払い|WIPEOUT/i.test(joined)) {
    tags.push(isEn ? '#GuardBowling' : '#看守ボウリング');
  }
  const fallbacks = isEn
    ? ['#PrisonRomance', '#FrontPageExtra', '#MidnightScoop']
    : ['#プリズンロマンス', '#朝刊一面独占', '#真夜中の特ダネ'];
  for (const fb of fallbacks) {
    if (tags.length >= 3) break;
    if (!tags.includes(fb)) tags.push(fb);
  }
  return tags.slice(0, 3);
}

// Pre-allocated zero-GC projection scratch vectors
const projHead = new THREE.Vector3();
const projFeet = new THREE.Vector3();
const projProp = new THREE.Vector3();
const camWorldPos = new THREE.Vector3();
const camWorldDir = new THREE.Vector3();
const camRightVec = new THREE.Vector3();

function classifyCharacterRarity(role: RuntimeNpc['spec']['role']): {
  rarity: PhotoRarityTier;
  bonus: number;
  tagJa: string;
  tagEn: string;
} {
  if (role === 'director' || role === 'inspector_boss') {
    return {rarity: 'UR', bonus: 260, tagJa: '👑UR特級VIP +260', tagEn: '👑UR VIP +260'};
  }
  if (
    role === 'warden' ||
    role === 'boss_inmate' ||
    role === 'vip_rich' ||
    role === 'rival_paparazzi' ||
    role === 'gossip_chef'
  ) {
    return {rarity: 'SSR', bonus: 165, tagJa: '💎SSR激レア +165', tagEn: '💎SSR RARE +165'};
  }
  if (
    role === 'tv_anchor' ||
    role === 'fortune_teller' ||
    role === 'magician' ||
    role === 'radio_dj' ||
    role === 'hacker_inmate' ||
    role === 'detective_inmate' ||
    role === 'poet_inmate' ||
    role === 'informant' ||
    role === 'junior_reporter' ||
    role === 'acrobat_inmate' ||
    role === 'camera_mechanic' ||
    role === 'weather_caster'
  ) {
    return {rarity: 'SR', bonus: 105, tagJa: '🌟SRレア +105', tagEn: '🌟SR +105'};
  }
  return {rarity: 'R', bonus: 45, tagJa: '⭐R被写体 +45', tagEn: '⭐R +45'};
}

function classifyMoment(npc: RuntimeNpc): {
  tagJa: string;
  tagEn: string;
  bonus: number;
  hot: boolean;
} {
  if (npc.mood === 'triangle') {
    return {
      tagJa: '💔 禁断の三角関係修羅場!!',
      tagEn: '💔 FORBIDDEN LOVE TRIANGLE!!',
      bonus: 520,
      hot: true,
    };
  }
  if (npc.mood === 'rendezvous') {
    return {
      tagJa: '💘 秘密の密会現場を激写!!',
      tagEn: '💘 SECRET RENDEZVOUS CAUGHT!!',
      bonus: 420,
      hot: true,
    };
  }
  if (npc.reactionKind === 'banana_wipeout' && npc.reactionTimer > 0) {
    return {
      tagJa: '🍌 バナナ大転倒の決定的瞬間!!',
      tagEn: '🍌 BANANA WIPEOUT IN MID-AIR!!',
      bonus: 340,
      hot: true,
    };
  }
  if (npc.reactionKind === 'hat_shock' && npc.reactionTimer > 0) {
    return {
      tagJa: '🎩 帽子強奪ショック!!',
      tagEn: '🎩 HAT-SNATCH PANIC SHOCK!!',
      bonus: 320,
      hot: true,
    };
  }
  if (npc.reactionKind === 'surprise_jump' && npc.reactionTimer > 0) {
    return {
      tagJa: '😱 発見驚愕大ジャンプ!!',
      tagEn: '😱 SHOCKED MID-AIR JUMP!!',
      bonus: 270,
      hot: true,
    };
  }
  if (npc.skirtFlutterTimer > 0) {
    return {
      tagJa: '💨 そよ風ハプニング♡',
      tagEn: '💨 BREEZE FLUTTER HAPPENING ♡',
      bonus: 290,
      hot: true,
    };
  }
  if (npc.mood === 'dancing') {
    return {
      tagJa: '🥂 真夜中の大宴会ダンス♪',
      tagEn: '🥂 MIDNIGHT GALA DANCE ♪',
      bonus: 280,
      hot: true,
    };
  }
  if (npc.mood === 'scuffle') {
    return {
      tagJa: '💥 監獄大乱闘スクープ!!',
      tagEn: '💥 CELLBLOCK BRAWL LIVE!!',
      bonus: 270,
      hot: true,
    };
  }
  if (npc.mood === 'charmed') {
    return {
      tagJa: '🌟 メロメロ＆レア衣装激写♡',
      tagEn: '🌟 CHARMED RARE OUTFIT ♡',
      bonus: 260,
      hot: true,
    };
  }
  if (npc.mood === 'stunned') {
    return {
      tagJa: '💫 完全KOダウン現場!!',
      tagEn: '💫 KNOCKED OUT COLD!!',
      bonus: 210,
      hot: true,
    };
  }
  if (npc.mood === 'salute') {
    return {
      tagJa: '🫡 偽所長へ全力敬礼!!',
      tagEn: '🫡 SALUTING THE FAKE DIRECTOR!!',
      bonus: 250,
      hot: true,
    };
  }
  if (npc.spec.role === 'director' || npc.spec.role === 'inspector_boss') {
    return {
      tagJa: '👑 VIP幹部の素顔を激写!',
      tagEn: '👑 VIP CLOSE-UP PORTRAIT!',
      bonus: 160,
      hot: true,
    };
  }
  return {
    tagJa: '📸 監獄スナップ',
    tagEn: '📸 PRISON CANDID',
    bonus: 70,
    hot: false,
  };
}

/**
 * Evaluates the live 3D camera frustum in real-time to compute tracking boxes & scoop score!
 */
export function evaluateViewfinderFrame(params: {
  camera: THREE.Camera;
  npcs: RuntimeNpc[];
  flyingProps: FlyingPropRuntime[];
  stage: StageDefinition;
  lang: Lang;
  secretSpotPairIds?: [string, string] | null;
  photographedIds?: string[];
  playerInCrawlCover?: boolean;
  playerInSmoke?: boolean;
  playerAirborne?: boolean;
  playerInPeephole?: boolean;
  playerSteadyBreath?: boolean;
  selfieMode?: boolean;
  nearUnlockedPostbox?: boolean;
}): ViewfinderEvalResult {
  const {
    camera,
    npcs,
    flyingProps,
    stage,
    lang,
    secretSpotPairIds = null,
    photographedIds = [],
    playerInCrawlCover = false,
    playerInSmoke = false,
    playerAirborne = false,
    playerInPeephole = false,
    playerSteadyBreath = false,
    selfieMode = false,
    nearUnlockedPostbox = false,
  } = params;
  camera.getWorldPosition(camWorldPos);
  camera.getWorldDirection(camWorldDir);
  camRightVec.set(-camWorldDir.z, 0, camWorldDir.x).normalize();

  const subjects: ViewfinderSubjectBox[] = [];
  let newCastLeft = false;
  let newCastRight = false;
  let remainingUrCount = 0;
  let remainingSsrCount = 0;
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.hiddenInLocker || n.spec.role === 'clean_bot') continue;
    if (photographedIds.includes(n.spec.id)) continue;
    const rr = classifyCharacterRarity(n.spec.role).rarity;
    if (rr === 'UR') remainingUrCount++;
    else if (rr === 'SSR') remainingSsrCount++;
  }
  let bestSubject: ViewfinderSubjectBox | null = null;
  let bestScoreRank = -1;
  let totalMomentBonus = 0;
  let bestCenterBonus = 0;
  let bestFramingBonus = 0;
  let bestFacingBonus = 0;
  let bestRarityBonus = 0;
  let bestNewSubjectBonus = 0;
  let bestTurnLookBonus = 0;
  let bestRarity: PhotoRarityTier = 'N';
  let bestFaceAngle: FaceAngleKind = 'back';
  let bestCloseupFaceBonus = 0;
  let airbornePropBonus = 0;

  // 1. Evaluate all NPCs in Frustum with Real Wall Occlusion Check
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const dist = Math.hypot(npc.x - camWorldPos.x, npc.z - camWorldPos.z);
    if (dist < 0.55 || dist > 22) continue;

    // Occlusion check against solid walls (you must have real line of sight!)
    if (
      !hasLineOfSight(
        camWorldPos.x,
        camWorldPos.z,
        npc.x,
        npc.z,
        stage.walls,
        false,
      )
    ) {
      continue;
    }

    const headY = (npc.mood === 'stunned' ? 0.95 : 1.82) * npc.spec.heightScale;
    const feetY = 0.08;
    projHead.set(npc.x, headY, npc.z).project(camera);
    projFeet.set(npc.x, feetY, npc.z).project(camera);

    const isUnphotographedCast =
      npc.spec.role !== 'clean_bot' &&
      !npc.hiddenInLocker &&
      !photographedIds.includes(npc.spec.id);
    const inFront = projHead.z >= -1 && projHead.z <= 1;
    const hx = (projHead.x + 1) * 0.5;
    const hy = (1 - projHead.y) * 0.5;
    const fy = (1 - projFeet.y) * 0.5;

    if (!inFront || hx < 0.04 || hx > 0.96 || hy < 0.02 || hy > 0.96) {
      // v9.5 Idea #2: Track horizontal edge direction of unphotographed cast members!
      if (isUnphotographedCast) {
        const toDx = npc.x - camWorldPos.x;
        const toDz = npc.z - camWorldPos.z;
        const sideDot = toDx * camRightVec.x + toDz * camRightVec.z;
        if (sideDot < 0) newCastLeft = true;
        else newCastRight = true;
      }
      continue;
    }

    const hNorm = THREE.MathUtils.clamp(Math.abs(fy - hy) * 1.18, 0.1, 0.85);
    const wNorm = THREE.MathUtils.clamp(hNorm * 0.58, 0.07, 0.55);
    const centerY = THREE.MathUtils.clamp((hy + fy) * 0.5, 0.08, 0.92);
    const centerDist = Math.hypot(hx - 0.5, centerY - 0.48);
    const inCenter = centerDist < 0.22;

    // v8.8 True Facial Recognition & Camera Eye-Contact Evaluation!
    // Checks BOTH NPC facing angle toward lens AND whether the head is cleanly inside frame!
    const fwdX = -Math.sin(npc.rotY);
    const fwdZ = -Math.cos(npc.rotY);
    const toCamX = (camWorldPos.x - npc.x) / Math.max(0.01, dist);
    const toCamZ = (camWorldPos.z - npc.z) / Math.max(0.01, dist);
    const faceDot = fwdX * toCamX + fwdZ * toCamZ;
    const headInFrame = hy >= 0.05 && hy <= 0.86;
    const faceAngle: FaceAngleKind =
      headInFrame && faceDot > 0.52
        ? 'front'
        : headInFrame && faceDot > 0.12
          ? 'side'
          : 'back';
    const facingCamera = faceAngle === 'front';

    const rarityInfo = classifyCharacterRarity(npc.spec.role);
    const isSecretSpotStar =
      secretSpotPairIds !== null &&
      (secretSpotPairIds[0] === npc.spec.id || secretSpotPairIds[1] === npc.spec.id) &&
      npc.mood === 'rendezvous';
    const mom = isSecretSpotStar
      ? {
          tagJa: '💋 物陰の禁断密会スキャンダル独占!!',
          tagEn: '💋 EXCLUSIVE HIDDEN-CORNER SCANDAL!!',
          bonus: 660,
          hot: true,
        }
      : classifyMoment(npc);
    const sizeQuality =
      hNorm >= 0.22 && hNorm <= 0.78
        ? 1.0
        : hNorm < 0.22
          ? hNorm / 0.22
          : Math.max(0.45, 1 - (hNorm - 0.78) * 1.4);

    const cBonus = inCenter
      ? Math.round(110 * (1 - centerDist / 0.22))
      : Math.max(0, Math.round(45 * (1 - centerDist / 0.48)));
    const fBonus = Math.round(110 * sizeQuality);
    // Reward circling around to photograph the face & close-up expression!
    const faceB =
      faceAngle === 'front' ? 160 : faceAngle === 'side' ? 65 : 15;
    const closeupFaceB =
      faceAngle === 'front' && hNorm >= 0.32 ? 95 : faceAngle === 'side' && hNorm >= 0.35 ? 35 : 0;
    // v8.9 Idea #2: First-time photographed tonight bonus (+120pt!)
    const isNewSubject = !photographedIds.includes(npc.spec.id);
    const newSubB = isNewSubject ? 120 : 0;
    // v8.9 Idea #3: Post-Love/Whistle Turn-Around Eye-Contact Combo (+150pt!)
    const turnLookCombo = npc.turnLookTimer > 0 && faceAngle === 'front';
    const turnLookB = turnLookCombo ? 150 : 0;
    const rankScore =
      mom.bonus +
      rarityInfo.bonus +
      cBonus +
      fBonus +
      faceB +
      closeupFaceB +
      newSubB +
      turnLookB;

    const box: ViewfinderSubjectBox = {
      id: npc.spec.id,
      name: npcDisplayName(npc.spec, lang),
      xNorm: hx,
      yNorm: centerY,
      headXNorm: hx,
      headYNorm: THREE.MathUtils.clamp(hy + hNorm * 0.08, 0.04, 0.92),
      wNorm,
      hNorm,
      momentTagJa: mom.tagJa,
      momentTagEn: mom.tagEn,
      momentBonus: mom.bonus,
      rarity: rarityInfo.rarity,
      rarityBonus: rarityInfo.bonus,
      faceAngle,
      faceBonus: faceB,
      closeupFaceBonus: closeupFaceB,
      isNewSubject,
      newSubjectBonus: newSubB,
      turnLookCombo,
      turnLookBonus: turnLookB,
      inCenter,
      facingCamera,
      isHot:
        mom.hot ||
        turnLookCombo ||
        rarityInfo.rarity === 'UR' ||
        rarityInfo.rarity === 'SSR',
      onCooldown: npc.photoCooldown > 0,
    };
    subjects.push(box);

    if (rankScore > bestScoreRank) {
      bestScoreRank = rankScore;
      bestSubject = box;
      bestCenterBonus = cBonus;
      bestFramingBonus = fBonus;
      bestFacingBonus = faceB + closeupFaceB;
      bestRarityBonus = rarityInfo.bonus;
      bestNewSubjectBonus = newSubB;
      bestTurnLookBonus = turnLookB;
      bestRarity = rarityInfo.rarity;
      bestFaceAngle = faceAngle;
      bestCloseupFaceBonus = closeupFaceB;
    }
    totalMomentBonus = Math.max(totalMomentBonus, mom.bonus);
  }

  // 2. Bonus for Mid-Air Flying Hats / Batons / Goblets caught on camera!!
  for (let i = 0; i < flyingProps.length; i++) {
    const fp = flyingProps[i];
    if (fp.resting) continue;
    projProp.set(fp.x, fp.y, fp.z).project(camera);
    if (
      projProp.z >= -1 &&
      projProp.z <= 1 &&
      Math.abs(projProp.x) < 0.85 &&
      Math.abs(projProp.y) < 0.85
    ) {
      airbornePropBonus = Math.max(airbornePropBonus, 240);
      subjects.push({
        id: `prop_${fp.id}`,
        name: lang === 'en' ? '🎩 FLYING GEAR!' : '🎩 空中飛翔アイテム!',
        xNorm: (projProp.x + 1) * 0.5,
        yNorm: (1 - projProp.y) * 0.5,
        headXNorm: (projProp.x + 1) * 0.5,
        headYNorm: (1 - projProp.y) * 0.5,
        wNorm: 0.11,
        hNorm: 0.11,
        momentTagJa: '🎩 決定的！空中吹っ飛び瞬間!!',
        momentTagEn: '🎩 MID-AIR FLYING PROP!!',
        momentBonus: 240,
        rarity: 'SR',
        rarityBonus: 90,
        faceAngle: 'front',
        faceBonus: 0,
        closeupFaceBonus: 0,
        isNewSubject: false,
        newSubjectBonus: 0,
        turnLookCombo: false,
        turnLookBonus: 0,
        inCenter: Math.hypot(projProp.x, projProp.y) < 0.45,
        facingCamera: true,
        isHot: true,
        onCooldown: false,
      });
    }
  }

  const npcSubjects = subjects.filter((s) => !s.id.startsWith('prop_'));
  const npcCount = npcSubjects.length;
  const groupBonus = npcCount > 1 ? Math.min(360, (npcCount - 1) * 110) : 0;
  // v8.9 Idea #6: Under-Table Low-Angle Guerrilla Stealth Shot Bonus (+90pt!)
  const lowAngleBonus = playerInCrawlCover && npcCount > 0 ? 90 : 0;
  // v9.1 Idea #2: Smoke / Blackout Silhouette Backlit Snipe Bonus (+110pt!)
  const smokeShotBonus = playerInSmoke && npcCount > 0 ? 110 : 0;
  // v9.1 Idea #3: Couple / Dual Front-Face Double Lock Bonus (+250pt!!)
  const frontFaceSubjects = npcSubjects.filter((s) => s.faceAngle === 'front');
  const doubleFaceLock = frontFaceSubjects.length >= 2;
  const doubleFaceBonus = doubleFaceLock ? 250 : 0;
  // v9.1 Idea #4: Mid-Air Dive / Vault Leap Action Shutter Bonus (+200pt!!)
  const airborneShotBonus = playerAirborne && npcCount > 0 ? 200 : 0;
  // v9.1 Idea #8: Locker / Cardboard Box Peephole Secret Spy Shot Bonus (+100pt!)
  const peepholeBonus = playerInPeephole && npcCount > 0 ? 100 : 0;
  // v9.2 Idea #1: Hold-Breath Sharp Focus Bonus (+80pt!)
  const breathFocusBonus = playerSteadyBreath && npcCount > 0 ? 80 : 0;
  // v9.4 Idea #1 + v10.0 Idea #3: Prison Selfie (+180pt) OR Chaos/Triangle Center Selfie (+260pt!!)
  const isChaosCenterSelfie =
    selfieMode &&
    npcCount > 0 &&
    (totalMomentBonus >= 300 ||
      npcSubjects.some(
        (sub) =>
          /密会|三角|修羅場|大乱闘|TRIANGLE|RENDEZVOUS|BRAWL/.test(
            `${sub.momentTagJa} ${sub.momentTagEn}`,
          ),
      ));
  const selfieBonus = !selfieMode || npcCount === 0 ? 0 : isChaosCenterSelfie ? 260 : 180;
  // v9.4 Idea #2: Last-Second Postbox Edge Scoop Bonus (+150pt!)
  const postboxEdgeBonus = nearUnlockedPostbox && npcCount > 0 ? 150 : 0;
  const momentBonus = totalMomentBonus + airbornePropBonus;
  const rawTotal =
    subjects.length === 0
      ? 0
      : Math.round(
          momentBonus +
            bestRarityBonus +
            bestCenterBonus +
            bestFramingBonus +
            bestFacingBonus +
            bestNewSubjectBonus +
            bestTurnLookBonus +
            lowAngleBonus +
            smokeShotBonus +
            doubleFaceBonus +
            airborneShotBonus +
            peepholeBonus +
            breathFocusBonus +
            selfieBonus +
            postboxEdgeBonus +
            groupBonus,
        );

  // v9.9 Idea #1: 👑 MIRACLE S+ Promotion when >=3 elite photography conditions stack!
  const eliteCondCount =
    (bestFaceAngle === 'front' ? 1 : 0) +
    (bestRarity === 'UR' || bestRarity === 'SSR' ? 1 : 0) +
    (momentBonus >= 260 ? 1 : 0) +
    (selfieBonus > 0 ||
    airborneShotBonus > 0 ||
    smokeShotBonus > 0 ||
    peepholeBonus > 0 ||
    lowAngleBonus > 0 ||
    postboxEdgeBonus > 0 ||
    doubleFaceLock
      ? 1
      : 0);
  const isMiracle = subjects.length > 0 && eliteCondCount >= 3 && rawTotal >= 720;

  const rank: PhotoGrade =
    isMiracle || rawTotal >= 860
      ? 'S+'
      : rawTotal >= 640
        ? 'S'
        : rawTotal >= 420
          ? 'A'
          : rawTotal >= 220
            ? 'B'
            : 'C';

  const breakdownTagsJa: string[] = [];
  const breakdownTagsEn: string[] = [];
  if (isMiracle) {
    breakdownTagsJa.push('👑 MIRACLE S+ 奇跡の1枚!!');
    breakdownTagsEn.push('👑 MIRACLE S+ SHOT!!');
  }
  if (bestSubject) {
    if (bestRarity === 'UR') {
      breakdownTagsJa.push(`👑 UR特級VIP +${bestRarityBonus}`);
      breakdownTagsEn.push(`👑 UR VIP +${bestRarityBonus}`);
    } else if (bestRarity === 'SSR') {
      breakdownTagsJa.push(`💎 SSR激レア +${bestRarityBonus}`);
      breakdownTagsEn.push(`💎 SSR RARE +${bestRarityBonus}`);
    } else if (bestRarity === 'SR') {
      breakdownTagsJa.push(`🌟 SRレア +${bestRarityBonus}`);
      breakdownTagsEn.push(`🌟 SR +${bestRarityBonus}`);
    }
    if (bestFaceAngle === 'front') {
      breakdownTagsJa.push(
        bestCloseupFaceBonus > 0
          ? `👁️ 正面顔アップ +${bestFacingBonus}`
          : `👁️ 正面カメラ目線 +${bestFacingBonus}`,
      );
      breakdownTagsEn.push(
        bestCloseupFaceBonus > 0
          ? `👁️ FACE CLOSE-UP +${bestFacingBonus}`
          : `👁️ FRONT FACE +${bestFacingBonus}`,
      );
    } else if (bestFaceAngle === 'side') {
      breakdownTagsJa.push(`👤 横顔ショット +${bestFacingBonus}`);
      breakdownTagsEn.push(`👤 PROFILE +${bestFacingBonus}`);
    } else {
      breakdownTagsJa.push('🔙 後ろ姿(顔狙いで+160!)');
      breakdownTagsEn.push('🔙 BACK VIEW (Face=+160!)');
    }
    if (bestTurnLookBonus > 0) {
      breakdownTagsJa.push(`💘 振り向き目線コンボ +${bestTurnLookBonus}`);
      breakdownTagsEn.push(`💘 TURN-LOOK COMBO +${bestTurnLookBonus}`);
    }
    if (bestNewSubjectBonus > 0) {
      breakdownTagsJa.push(`✨ 初激写NEW +${bestNewSubjectBonus}`);
      breakdownTagsEn.push(`✨ FIRST SNAP NEW +${bestNewSubjectBonus}`);
    }
    if (doubleFaceLock) {
      breakdownTagsJa.push(`💞 2人正面ダブルロック +${doubleFaceBonus}`);
      breakdownTagsEn.push(`💞 DOUBLE FACE LOCK +${doubleFaceBonus}`);
    }
    if (airborneShotBonus > 0) {
      breakdownTagsJa.push(`🦅 空中ダイブ激写 +${airborneShotBonus}`);
      breakdownTagsEn.push(`🦅 MID-AIR DIVE SNAP +${airborneShotBonus}`);
    }
    if (smokeShotBonus > 0) {
      breakdownTagsJa.push(`🌫️ 煙幕スナイプ激写 +${smokeShotBonus}`);
      breakdownTagsEn.push(`🌫️ SMOKE SNIPE +${smokeShotBonus}`);
    }
    if (selfieBonus > 0) {
      breakdownTagsJa.push(
        isChaosCenterSelfie
          ? `🤳💘 修羅場センター自撮り +${selfieBonus}`
          : `🤳 監獄セルフィー激写 +${selfieBonus}`,
      );
      breakdownTagsEn.push(
        isChaosCenterSelfie
          ? `🤳💘 CHAOS CENTER SELFIE +${selfieBonus}`
          : `🤳 PRISON SELFIE +${selfieBonus}`,
      );
    }
    if (postboxEdgeBonus > 0) {
      breakdownTagsJa.push(`📮 脱出直前ラストスクープ +${postboxEdgeBonus}`);
      breakdownTagsEn.push(`📮 POSTBOX BUZZER SNAP +${postboxEdgeBonus}`);
    }
    if (breathFocusBonus > 0) {
      breakdownTagsJa.push(`🎯 ジャスピン息止め +${breathFocusBonus}`);
      breakdownTagsEn.push(`🎯 SHARP FOCUS +${breathFocusBonus}`);
    }
    if (peepholeBonus > 0) {
      breakdownTagsJa.push(`📦 潜伏のぞき穴激写 +${peepholeBonus}`);
      breakdownTagsEn.push(`📦 PEEPHOLE SNAP +${peepholeBonus}`);
    }
    if (lowAngleBonus > 0) {
      breakdownTagsJa.push(`🕵️ 机下ゲリラアングル +${lowAngleBonus}`);
      breakdownTagsEn.push(`🕵️ LOW-ANGLE GUERRILLA +${lowAngleBonus}`);
    }
    breakdownTagsJa.push(bestSubject.momentTagJa);
    breakdownTagsEn.push(bestSubject.momentTagEn);
  }
  if (bestCenterBonus >= 60) {
    breakdownTagsJa.push(`🎯 黄金中央 +${bestCenterBonus}`);
    breakdownTagsEn.push(`🎯 CENTER +${bestCenterBonus}`);
  }
  if (airbornePropBonus > 0) {
    breakdownTagsJa.push('🎩 空中アイテム +240');
    breakdownTagsEn.push('🎩 AIRBORNE +240');
  }
  if (groupBonus > 0) {
    breakdownTagsJa.push(`👥 ${npcCount}人同時 +${groupBonus}`);
    breakdownTagsEn.push(`👥 ${npcCount} GROUP +${groupBonus}`);
  }

  const primaryName = bestSubject?.name ?? (lang === 'en' ? 'Cellblock' : '監獄風景');
  const headlineJa = bestSubject
    ? `【${bestRarity}特報 ${rank}】${bestSubject.name}「${bestSubject.momentTagJa.replace(/^[^\s]+\s*/, '')}」完全激写!!`
    : '【監獄風景スナップ】静かな深夜の監獄ブロックを記録';
  const headlineEn = bestSubject
    ? `[${bestRarity} ${rank}] ${bestSubject.name}: ${bestSubject.momentTagEn} CAUGHT LIVE!!`
    : '[PRISON SNAPSHOT] Midnight atmosphere captured on film';

  return {
    subjects,
    primarySubjectId: bestSubject?.id ?? null,
    primarySubjectName: primaryName,
    headlineJa,
    headlineEn,
    totalScore: rawTotal,
    rank,
    centerBonus: bestCenterBonus,
    framingBonus: bestFramingBonus,
    momentBonus,
    groupBonus,
    facingBonus: bestFacingBonus,
    rarityBonus: bestRarityBonus,
    newSubjectBonus: bestNewSubjectBonus,
    turnLookBonus: bestTurnLookBonus,
    lowAngleBonus,
    smokeShotBonus,
    doubleFaceBonus,
    doubleFaceLock,
    airborneShotBonus,
    peepholeBonus,
    breathFocusBonus,
    selfieBonus,
    postboxEdgeBonus,
    newSubjectHintDir:
      newCastLeft && newCastRight
        ? 'both'
        : newCastLeft
          ? 'left'
          : newCastRight
            ? 'right'
            : 'none',
    isMiracle,
    remainingUrCount,
    remainingSsrCount,
    bestRarity,
    bestFaceAngle,
    breakdownTagsJa,
    breakdownTagsEn,
  };
}

/**
 * Composites the ACTUAL live 3D WebGL screenshot into a crisp 960x720 Front-Page
 * Tabloid Newspaper Photo Card PNG!
 */
export function composeTabloidNewspaperPhoto(params: {
  sourceCanvas: HTMLCanvasElement;
  evalRes: ViewfinderEvalResult;
  stageName: string;
  editionNum: number;
  lang: Lang;
  lensFilter?: CameraLensFilter;
}): string {
  const {
    sourceCanvas,
    evalRes,
    stageName,
    editionNum,
    lang,
    lensFilter = 'standard',
  } = params;
  const isEn = lang === 'en';
  const W = 960;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // 1. Vintage Warm Newsprint Cream Base
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(0, 0, W, H);
  // Subtle newsprint fiber dots
  ctx.fillStyle = 'rgba(40, 30, 20, 0.035)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 1);
  }

  // Outer Editorial Double Border
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // 2. Crimson Masthead Header Bar
  ctx.fillStyle = '#9f1239';
  ctx.fillRect(30, 30, W - 60, 62);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isEn
      ? 'PRISON ROMANCE DAILY — EXCLUSIVE SCOOP!!'
      : 'プリズンロマンス朝刊 — 独占生激写特報!!',
    W * 0.5,
    72,
  );

  // Sub-banner metadata line
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `EDITION #${String(editionNum).padStart(3, '0')}  |  LOCATION: ${stageName}`,
    36,
    112,
  );
  ctx.textAlign = 'right';
  ctx.fillText(`SCOOP SCORE: +${evalRes.totalScore}pt`, W - 36, 112);

  // Divider line
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(32, 120, W - 64, 3);

  // 3. LIVE 3D PHOTOGRAPH FRAME (Aspect-preserving cover crop — ZERO stretching!)
  const frameX = 36;
  const frameY = 134;
  const frameW = W - 72;
  const frameH = 448;
  ctx.fillStyle = '#09090b';
  ctx.fillRect(frameX - 4, frameY - 4, frameW + 8, frameH + 8);

  if (sourceCanvas.width > 0 && sourceCanvas.height > 0) {
    const srcRatio = sourceCanvas.width / sourceCanvas.height;
    const dstRatio = frameW / frameH;
    let sx = 0;
    let sy = 0;
    let sw = sourceCanvas.width;
    let sh = sourceCanvas.height;
    if (srcRatio > dstRatio) {
      sw = sourceCanvas.height * dstRatio;
      sx = (sourceCanvas.width - sw) * 0.5;
    } else {
      sh = sourceCanvas.width / dstRatio;
      sy = (sourceCanvas.height - sh) * 0.5;
    }
    ctx.save();
    if (lensFilter === 'noir') {
      ctx.filter = 'grayscale(1) contrast(1.38) brightness(0.96)';
    } else if (lensFilter === 'shojo') {
      ctx.filter = 'saturate(1.42) brightness(1.08) contrast(0.96)';
    }
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
    ctx.restore();
    if (lensFilter === 'shojo') {
      const pinkGlow = ctx.createRadialGradient(
        frameX + frameW * 0.5,
        frameY + frameH * 0.5,
        frameH * 0.25,
        frameX + frameW * 0.5,
        frameY + frameH * 0.5,
        frameW * 0.62,
      );
      pinkGlow.addColorStop(0, 'rgba(244,114,182,0)');
      pinkGlow.addColorStop(1, 'rgba(244,114,182,0.34)');
      ctx.fillStyle = pinkGlow;
      ctx.fillRect(frameX, frameY, frameW, frameH);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('✨♡✨', frameX + 18, frameY + 38);
      ctx.textAlign = 'right';
      ctx.fillText('♡✨♡', frameX + frameW - 18, frameY + frameH - 18);
    }
  }

  // Subtle photographic vignette corners inside frame
  const vig = ctx.createRadialGradient(
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameH * 0.35,
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameW * 0.65,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(frameX, frameY, frameW, frameH);

  // 4. Bold Headline Strip Below Photo
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(32, 594, W - 64, 48);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  const headline = isEn ? evalRes.headlineEn : evalRes.headlineJa;
  ctx.fillText(headline.slice(0, 56), W * 0.5, 626);

  // Breakdown Tags Footer
  const tags = isEn ? evalRes.breakdownTagsEn : evalRes.breakdownTagsJa;
  ctx.fillStyle = '#44403c';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(tags.slice(0, 4).join('   •   '), 36, 672);

  // 5. Giant Angled Editorial Grade Stamp (S+ / S / A / B / C)
  ctx.save();
  ctx.translate(W - 115, 200);
  ctx.rotate(-0.18);
  const stampBg =
    evalRes.rank === 'S+'
      ? '#be123c'
      : evalRes.rank === 'S'
        ? '#d97706'
        : evalRes.rank === 'A'
          ? '#0284c7'
          : '#475569';
  ctx.fillStyle = stampBg;
  ctx.beginPath();
  ctx.roundRect(-64, -44, 128, 88, 12);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(evalRes.rank, 0, 16);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('LIVE 3D SHOT', 0, 34);
  ctx.restore();

  return c.toDataURL('image/png');
}

/**
 * Wave 2 #7 — 3-Shot Burst "Morning 3-Panel Dramatic Manga Scoop" Auto-Compositor (`v7.32`).
 * Stitches 3 consecutive live 3D frames into a classic 3-panel tabloid comic strip (Setup -> Climax -> Chaos!)
 * with manga speedlines, bold panel callouts, and an editorial front-page masthead!
 */
export function compose3PanelMangaScoop(params: {
  frames: HTMLCanvasElement[];
  bestEval: ViewfinderEvalResult;
  stageName: string;
  editionNum: number;
  lang: Lang;
  lensFilter?: CameraLensFilter;
}): string {
  const {
    frames,
    bestEval,
    stageName,
    editionNum,
    lang,
    lensFilter = 'standard',
  } = params;
  const isEn = lang === 'en';
  const W = 960;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // 1. Newsprint Manga Cream Background + Halftone Dots
  ctx.fillStyle = '#faf3e0';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(28, 25, 23, 0.045)';
  for (let y = 0; y < H; y += 8) {
    for (let x = 0; x < W; x += 8) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Thick Manga Frame Border
  ctx.strokeStyle = '#0c0a09';
  ctx.lineWidth = 7;
  ctx.strokeRect(12, 12, W - 24, H - 24);

  // 2. Dramatic Crimson + Gold "3-PANEL SCOOP" Masthead
  ctx.fillStyle = '#be123c';
  ctx.fillRect(24, 24, W - 48, 62);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isEn
      ? '⚡ 3-SHOT BURST • MORNING 3-PANEL COMIC SCOOP!! ⚡'
      : '⚡ 3連写特報・朝刊3コマ劇画スクープ劇場!! ⚡',
    W * 0.5,
    65,
  );

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `BURST EDITION #${String(editionNum).padStart(3, '0')}  |  ${stageName}`,
    30,
    105,
  );
  ctx.textAlign = 'right';
  ctx.fillText(`3-PANEL SCORE: +${bestEval.totalScore + 150}pt`, W - 30, 105);

  // 3. Draw 3 Manga Panels Side-by-Side (with dynamic slanted gutter styling!)
  const panelGap = 16;
  const marginX = 28;
  const panelY = 118;
  const panelH = 446;
  const panelW = Math.floor((W - marginX * 2 - panelGap * 2) / 3);
  const panelTitles = isEn
    ? ['① SETUP!', '② CLIMAX!!', '③ TOTAL CHAOS!!!']
    : ['① 起・潜入キャッチ！', '② 承・決定的瞬間!!', '③ 結・大スクープ爆発!!!'];
  const panelColors = ['#0284c7', '#d97706', '#e11d48'];

  for (let i = 0; i < 3; i++) {
    const px = marginX + i * (panelW + panelGap);
    const src = frames[i] ?? frames[frames.length - 1];

    // Black ink panel border
    ctx.fillStyle = '#09090b';
    ctx.fillRect(px - 3, panelY - 3, panelW + 6, panelH + 6);

    if (src && src.width > 0 && src.height > 0) {
      const srcRatio = src.width / src.height;
      const dstRatio = panelW / panelH;
      let sx = 0;
      let sy = 0;
      let sw = src.width;
      let sh = src.height;
      if (srcRatio > dstRatio) {
        sw = src.height * dstRatio;
        sx = (src.width - sw) * 0.5;
      } else {
        sh = src.width / dstRatio;
        sy = (src.height - sh) * 0.5;
      }
      ctx.save();
      if (lensFilter === 'noir') {
        ctx.filter = 'grayscale(1) contrast(1.38)';
      } else if (lensFilter === 'shojo') {
        ctx.filter = 'saturate(1.42) brightness(1.08)';
      }
      ctx.drawImage(src, sx, sy, sw, sh, px, panelY, panelW, panelH);
      ctx.restore();
    }

    // Manga Action Speedlines overlay on Panel 2 & Panel 3!
    if (i >= 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, panelY, panelW, panelH);
      ctx.clip();
      const cx = px + panelW * 0.5;
      const cy = panelY + panelH * 0.5;
      ctx.strokeStyle =
        i === 2 ? 'rgba(254, 240, 138, 0.36)' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = i === 2 ? 2.5 : 1.6;
      for (let a = 0; a < 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 115, cy + Math.sin(ang) * 145);
        ctx.lineTo(cx + Math.cos(ang) * 280, cy + Math.sin(ang) * 320);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Bold Comic Caption Strip at Top of Each Panel
    ctx.fillStyle = panelColors[i];
    ctx.fillRect(px + 6, panelY + 8, panelW - 12, 30);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, panelY + 8, panelW - 12, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(panelTitles[i], px + panelW * 0.5, panelY + 29);

    // Arrow connector between panels
    if (i < 2) {
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 3;
      const ax = px + panelW + panelGap * 0.5;
      const ay = panelY + panelH * 0.5;
      ctx.beginPath();
      ctx.moveTo(ax - 9, ay - 14);
      ctx.lineTo(ax + 11, ay);
      ctx.lineTo(ax - 9, ay + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 4. Bottom Tabloid Punchline Banner
  ctx.fillStyle = '#0c0a09';
  ctx.fillRect(28, 578, W - 56, 52);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  const headline = isEn ? bestEval.headlineEn : bestEval.headlineJa;
  ctx.fillText(headline.slice(0, 54), W * 0.5, 612);

  const tags = isEn ? bestEval.breakdownTagsEn : bestEval.breakdownTagsJa;
  ctx.fillStyle = '#44403c';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    [isEn ? '🎞️ 3-SHOT COMIC STRIP' : '🎞️ 3連写劇画スクープ', ...tags.slice(0, 3)].join(
      '   •   ',
    ),
    32,
    662,
  );

  // 5. Giant Stamp in Bottom-Right
  ctx.save();
  ctx.translate(W - 102, 650);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#be123c';
  ctx.beginPath();
  ctx.roundRect(-66, -34, 132, 66, 10);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${bestEval.rank} 3連写`, 0, 10);
  ctx.restore();

  return c.toDataURL('image/png');
}

/**
 * v8.7 Idea #7 — 1-Click Full Tabloid Front-Page Broadsheet PNG Exporter (1200x720)!
 * Composites the real captured 3D lead photo, masthead, circulation, big headline,
 * playstyle badge, score & live netizen buzz replies into a crisp shareable newspaper PNG!
 */
export function downloadFullBroadsheetPng(params: {
  paperTitle: string;
  headline: string;
  subhead: string;
  stageName: string;
  score: number;
  copies: number;
  styleTitle: string;
  leadPhotoUrl?: string;
  secondPhotoUrl?: string;
  collageMode?: 'single' | 'dual';
  replies: Array<{handle: string; text: string; likes: string}>;
  penName?: string;
  isDarkPaper?: boolean;
  layout?: BroadsheetLayoutId;
  photoTone?: PhotoToneId;
  sticker?: PaperStickerId;
  editorReview?: string;
  hashtags?: string[];
  issueVol?: number;
  issueDate?: string;
  lang: Lang;
}): void {
  const {
    paperTitle,
    headline,
    subhead,
    stageName,
    score,
    copies,
    styleTitle,
    leadPhotoUrl,
    secondPhotoUrl,
    collageMode = 'single',
    replies,
    penName,
    isDarkPaper = false,
    layout = 'tabloid',
    photoTone = 'original',
    sticker = 'none',
    editorReview,
    hashtags,
    issueVol,
    issueDate,
    lang,
  } = params;
  const isEn = lang === 'en';
  const useDark = isDarkPaper || layout === 'cinema';
  const isGossip = layout === 'gossip';
  const W = 1200;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return;

  const drawCropped = (
    im: HTMLImageElement,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
  ) => {
    const sr = im.naturalWidth / im.naturalHeight;
    const dr = dw / dh;
    let sx = 0;
    let sy = 0;
    let sw = im.naturalWidth;
    let sh = im.naturalHeight;
    if (sr > dr) {
      sw = im.naturalHeight * dr;
      sx = (im.naturalWidth - sw) * 0.5;
    } else {
      sh = im.naturalWidth / dr;
      sy = (im.naturalHeight - sh) * 0.5;
    }
    ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
  };

  const drawSheet = (
    img: HTMLImageElement | null,
    img2: HTMLImageElement | null,
  ) => {
    // 1. Layout-Matched Broadsheet Background (Tabloid / Pink Weekly Gossip / Black-Gold Cinema!)
    ctx.fillStyle = isGossip ? '#fff1f5' : useDark ? '#0b0e1c' : '#f6eedc';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = useDark
      ? 'rgba(255,255,255,0.03)'
      : isGossip
        ? 'rgba(244,63,94,0.045)'
        : 'rgba(28,25,23,0.035)';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 1);

    // Double Broadsheet Editorial Border
    ctx.strokeStyle = isGossip ? '#e11d48' : useDark ? '#facc15' : '#1c1917';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // 2. Masthead Ribbon
    ctx.fillStyle = isGossip ? '#db2777' : layout === 'cinema' ? '#ca8a04' : '#9f1239';
    ctx.fillRect(34, 34, W - 68, 66);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      (paperTitle || (isEn ? 'PRISON ROMANCE DAILY' : 'プリズンロマンス朝刊')).slice(
        0,
        36,
      ),
      W * 0.5,
      78,
    );

    // Dateline Bar (+ v9.5 Idea #5 Real Issue Volume & Date Stamp!)
    ctx.fillStyle = useDark ? '#e2e8f0' : '#1c1917';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'left';
    const volTag =
      issueVol !== undefined
        ? `${isEn ? `VOL.${String(issueVol).padStart(2, '0')}` : `第${issueVol}号`}${issueDate ? ` (${issueDate})` : ''}  |  `
        : '';
    ctx.fillText(
      `🗞️ ${volTag}${stageName}  |  ${isEn ? 'CIRCULATION' : '発行部数'}: ${copies.toLocaleString()}${penName ? `  |  ✍️ ${penName}` : ''}`,
      38,
      122,
    );
    ctx.textAlign = 'right';
    ctx.fillText(`🏆 ${score.toLocaleString()} pt`, W - 38, 122);

    ctx.fillStyle = isGossip ? '#ec4899' : useDark ? '#facc15' : '#1c1917';
    ctx.fillRect(34, 132, W - 68, 3);

    // 3. Giant Front-Page Headline
    ctx.fillStyle = isGossip ? '#9f1239' : useDark ? '#fef08a' : '#1c1917';
    ctx.font = '900 30px serif';
    ctx.textAlign = 'left';
    ctx.fillText(headline.slice(0, 38), 38, 174);
    ctx.fillStyle = useDark ? '#cbd5e1' : '#57534e';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(subhead.slice(0, 74), 38, 202);

    // 4. Left 700px: Hero 3D Scoop Photograph Frame
    const fx = 38;
    const fy = 218;
    const fw = 710;
    const fh = 452;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(fx - 4, fy - 4, fw + 8, fh + 8);
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (photoTone === 'bw') {
        ctx.filter = 'grayscale(1) contrast(1.32)';
      } else if (photoTone === 'sepia') {
        ctx.filter = 'sepia(0.85) contrast(1.08)';
      } else if (photoTone === 'vivid') {
        ctx.filter = 'saturate(1.5) contrast(1.1) brightness(1.04)';
      }
      if (
        collageMode === 'dual' &&
        img2 &&
        img2.complete &&
        img2.naturalWidth > 0
      ) {
        const halfW = Math.floor((fw - 8) * 0.5);
        drawCropped(img, fx, fy, halfW, fh);
        drawCropped(img2, fx + halfW + 8, fy, fw - halfW - 8, fh);
      } else {
        drawCropped(img, fx, fy, fw, fh);
      }
      ctx.restore();
    } else {
      const grd = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      grd.addColorStop(0, '#1e1b4b');
      grd.addColorStop(1, '#881337');
      ctx.fillStyle = grd;
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#fde68a';
      ctx.font = '900 36px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('📸 PRISON ROMANCE EXTRA!!', fx + fw * 0.5, fy + fh * 0.5);
    }

    // 5. Right 390px Column: Playstyle Seal + Netizen Buzz Replies!
    const rx = 772;
    const rw = W - rx - 38;
    ctx.fillStyle = useDark ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = isGossip ? '#ec4899' : useDark ? '#f472b6' : '#1c1917';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(rx, fy, rw, 108, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isEn ? '★ NIGHT PLAYSTYLE AWARD' : '★ 今夜の潜入スタイル称号', rx + 16, fy + 30);
    ctx.fillStyle = useDark ? '#fef08a' : '#1c1917';
    ctx.font = '900 22px sans-serif';
    ctx.fillText(styleTitle.slice(0, 22), rx + 16, fy + 64);
    ctx.fillStyle = useDark ? '#94a3b8' : '#57534e';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`TOTAL SCOOP: ${score.toLocaleString()} pt`, rx + 16, fy + 92);

    // Reader Buzz Replies
    ctx.fillStyle = '#e11d48';
    ctx.font = '900 16px sans-serif';
    ctx.fillText(
      isEn ? '💬 TRENDING #1 READER BUZZ' : '💬 トレンド1位・読者＆SNSバズ反響',
      rx,
      fy + 140,
    );
    replies.slice(0, 3).forEach((rp, idx) => {
      const cy = fy + 154 + idx * 102;
      ctx.fillStyle = useDark ? '#1e293b' : '#ffffff';
      ctx.strokeStyle = isGossip ? '#f472b6' : useDark ? '#475569' : '#d6d3d1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(rx, cy, rw, 90, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = useDark ? '#f9a8d4' : '#be123c';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`${rp.handle}   ♥ ${rp.likes}`, rx + 12, cy + 24);
      ctx.fillStyle = useDark ? '#f8fafc' : '#1c1917';
      ctx.font = 'bold 15px sans-serif';
      const line1 = rp.text.slice(0, 23);
      const line2 = rp.text.slice(23, 46);
      ctx.fillText(line1, rx + 12, cy + 52);
      if (line2) ctx.fillText(line2, rx + 12, cy + 74);
    });

    // v9.4 Idea #5 + v9.9 Idea #5: Chief Editor 5-Star Verdict + Trending Hashtags at bottom of PNG Broadsheet!
    if (editorReview) {
      ctx.fillStyle = useDark ? '#fde047' : '#9f1239';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(editorReview.slice(0, 62), 38, H - 30);
    }
    if (hashtags && hashtags.length > 0) {
      ctx.fillStyle = useDark ? '#38bdf8' : '#0284c7';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(hashtags.slice(0, 3).join('  '), W - 38, H - 30);
    }

    // Editorial Red Ink Stamp (+ v9.1 Idea #5 Custom Photo Sticker!)
    ctx.save();
    ctx.translate(fx + fw - 76, fy + 64);
    ctx.rotate(-0.16);
    const stText =
      sticker === 'secret'
        ? isEn
          ? 'TOP SECRET'
          : '【極秘】'
        : sticker === 'scoop'
          ? isEn
            ? 'SCOOP!!'
            : '特報スクープ!!'
          : sticker === 'heart'
            ? isEn
              ? '♡ LOVE ♡'
              : '♡ 禁断の恋 ♡'
            : isEn
              ? 'EXTRA!!'
              : '朝刊号外!!';
    ctx.fillStyle =
      sticker === 'heart' ? '#ec4899' : sticker === 'secret' ? '#7f1d1d' : '#be123c';
    ctx.beginPath();
    ctx.roundRect(-74, -30, 148, 60, 10);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stText, 0, 8);
    ctx.restore();

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `prison-romance-frontpage-${score}pt.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (leadPhotoUrl) {
    const img = new Image();
    const finishLoad = (im1: HTMLImageElement | null) => {
      if (collageMode === 'dual' && secondPhotoUrl) {
        const img2 = new Image();
        img2.onload = () => drawSheet(im1, img2);
        img2.onerror = () => drawSheet(im1, null);
        img2.src = secondPhotoUrl;
      } else {
        drawSheet(im1, null);
      }
    };
    img.onload = () => finishLoad(img);
    img.onerror = () => finishLoad(null);
    img.src = leadPhotoUrl;
  } else {
    drawSheet(null, null);
  }
}
