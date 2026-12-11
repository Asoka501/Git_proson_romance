/**
 * v8.0 — Reiwa Roguelite "Rule-Breaking Forbidden Perks" (Stackable Between Nights!)
 * Turns each multi-night run into an escalating comedy power fantasy where
 * love pandemics, guard bowling dominoes, and viral SNS explosions break the prison!
 */
import type {Lang} from '../types';

export type RoguePerkId =
  | 'love_pandemic'
  | 'guard_bowling'
  | 'hypno_lens'
  | 'viral_overclock'
  | 'rapid_love_volley'
  | 'slapstick_mayhem';

export interface RoguePerkDef {
  id: RoguePerkId;
  icon: string;
  titleJa: string;
  titleEn: string;
  descJa: string;
  descEn: string;
  cardCls: string;
}

export const ROGUE_PERKS: RoguePerkDef[] = [
  {
    id: 'love_pandemic',
    icon: '💘',
    titleJa: '恋のパンデミック',
    titleEn: 'Love Pandemic',
    descJa: 'メロメロ看守が周囲6.8mへ恋を無限伝染＆猛ダッシュで修羅場ドミノ量産！',
    descEn: 'Charmed guards sprint & infect everyone within 6.8m into endless Love Triangles!',
    cardCls: 'bg-gradient-to-br from-pink-950/95 to-rose-900/90 border-pink-400 text-pink-50',
  },
  {
    id: 'guard_bowling',
    icon: '🎳',
    titleJa: '看守ボウリング物理',
    titleEn: 'Guard Bowling Physics',
    descJa: '吹っ飛んだ看守が高速回転で他の看守をピンみたいに薙ぎ倒す（STRIKE +220pt）！',
    descEn: 'Launched guards spin like bowling balls, knocking down peers in domino STRIKES (+220pt)!',
    cardCls: 'bg-gradient-to-br from-amber-950/95 to-orange-900/90 border-amber-400 text-amber-50',
  },
  {
    id: 'hypno_lens',
    icon: '📸',
    titleJa: '神レンズ催眠',
    titleEn: 'Hypno Press Lens',
    descJa: '[P]カメラで狙われたNPCが勝手に決めポーズで硬直＆激写スコア+65%！',
    descEn: 'NPCs framed in [P] Viewfinder freeze to strike fabulous poses & +65% photo score!',
    cardCls: 'bg-gradient-to-br from-indigo-950/95 to-sky-900/90 border-cyan-400 text-cyan-50',
  },
  {
    id: 'viral_overclock',
    icon: '🔥',
    titleJa: '炎上バズ加速',
    titleEn: 'Viral Overclock',
    descJa: 'SNSバズ上昇量2倍＆フロアの修羅場1件ごとに移動速度+12%・得点倍率爆上げ！',
    descEn: '2x SNS Viral Buzz gain + every active drama boosts your speed (+12%) & score!',
    cardCls: 'bg-gradient-to-br from-rose-950/95 to-fuchsia-900/90 border-amber-300 text-rose-50',
  },
  {
    id: 'rapid_love_volley',
    icon: '💌',
    titleJa: '二股ラブレター砲',
    titleEn: 'Double Love Volley',
    descJa: '恋文を渡すと周囲のもう1人にも自動で追尾ラブレターが飛んで即カップル成立！',
    descEn: 'Every Love Letter launches a bonus homing envelope at a 2nd nearby NPC for instant couples!',
    cardCls: 'bg-gradient-to-br from-fuchsia-950/95 to-pink-900/90 border-fuchsia-300 text-fuchsia-50',
  },
  {
    id: 'slapstick_mayhem',
    icon: '🍌',
    titleJa: 'スラップスティック地獄',
    titleEn: 'Slapstick Mayhem',
    descJa: 'KOや修羅場のたびに足元へバナナの皮を自動生成＆吹っ飛び威力が1.6倍に！',
    descEn: 'Every KO & drama spawns a free Banana Peel + 1.6x cartoon ragdoll launch force!',
    cardCls: 'bg-gradient-to-br from-yellow-950/95 to-amber-900/90 border-yellow-300 text-yellow-50',
  },
];

export function pickThreeRoguePerks(owned: RoguePerkId[]): RoguePerkDef[] {
  const unowned = ROGUE_PERKS.filter((p) => !owned.includes(p.id));
  const pool = unowned.length >= 3 ? [...unowned] : [...ROGUE_PERKS];
  const out: RoguePerkDef[] = [];
  while (out.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

export function getPerkDef(id: RoguePerkId): RoguePerkDef | undefined {
  return ROGUE_PERKS.find((p) => p.id === id);
}

export function formatOwnedPerkIcons(owned: RoguePerkId[]): string {
  return owned
    .map((id) => ROGUE_PERKS.find((p) => p.id === id)?.icon ?? '')
    .join('');
}

/** Generate punchy Reiwa-style SNS live comments matching each chaotic trigger! */
export function buildReiwaSnsComment(
  kind:
    | 'love_letter'
    | 'rendezvous'
    | 'triangle'
    | 'bowling'
    | 'viral_fever'
    | 'photo'
    | 'ambush'
    | 'boss',
  lang: Lang,
): {text: string; tag: string; likesDelta: number} {
  const isEn = lang === 'en';
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  if (kind === 'triangle') {
    return {
      text: pick(
        isEn
          ? [
              'OMG PRISON LOVE TRIANGLE LIVE RN 💀💘',
              'THIS IS BETTER THAN NETFLIX DRAMA LMAO',
              'JEALOUSY SLAP CHAIN GOING NUCLEAR 🔥',
              'GUARD CAPTAIN CAUGHT IN 4K HD 📸',
            ]
          : [
              '監獄で昼ドラ三角関係始まってて草www',
              '修羅場エグすぎて声出たんだが💔🔥',
              '所内の治安終わってて最高すぎるw',
              '神カメラマンもっと撮れえええ📸💘',
            ],
      ),
      tag: isEn ? '#PrisonLoveTriangle' : '#監獄三角関係',
      likesDelta: 18500 + Math.floor(Math.random() * 14000),
    };
  }
  if (kind === 'bowling') {
    return {
      text: pick(
        isEn
          ? [
              'GUARD BOWLING STRIKE!! 🎳😂',
              'DOMINO KNOCKOUT CLIP OF THE YEAR!!',
              'BRO TURNED THE CELLBLOCK INTO A BOWLING ALLEY 💀',
            ]
          : [
              '看守ボウリング・ストライクで腹痛い🎳www',
              'ドミノ倒しみたいで草すぎる💥',
              '物理演算ぶっ壊れてて神回!!',
            ],
      ),
      tag: isEn ? '#GuardBowlingStrike' : '#看守ボウリング',
      likesDelta: 14200 + Math.floor(Math.random() * 9800),
    };
  }
  if (kind === 'viral_fever') {
    return {
      text: pick(
        isEn
          ? [
              '🔥 #1 WORLDWIDE TRENDING!! PRISON CHAOS!!',
              '1 MILLION VIEWERS TUNED IN RIGHT NOW!! 🚀',
              'THE ENTIRE PRISON IS ON FIRE WITH ROMANCE!!',
            ]
          : [
              '🔥世界トレンド1位きたあああ!! 監獄大炎上!!',
              '同接100万人突破してて草🚀💘',
              '明日の朝刊売り切れ確定!! 2倍バズフィーバー!!',
            ],
      ),
      tag: isEn ? '#1TRENDING_PRISON' : '#監獄ロマンス世界1位',
      likesDelta: 45000 + Math.floor(Math.random() * 25000),
    };
  }
  if (kind === 'rendezvous') {
    return {
      text: pick(
        isEn
          ? [
              'SECRET GUARD COUPLE EXPOSED?! 💘📸',
              'SHIP IT!! BEST COUPLE IN CELLBLOCK!!',
              'WAIT THEY WERE DATING ON SHIFT?! 😳',
            ]
          : [
              '勤務中に禁断の密会バレてて草♡',
              '推せるカップル誕生してワロタ💘',
              '恋文1通で落ちるのチョロすぎて可愛いw',
            ],
      ),
      tag: isEn ? '#ForbiddenCellRomance' : '#禁断の看守密会',
      likesDelta: 9600 + Math.floor(Math.random() * 6400),
    };
  }
  if (kind === 'photo') {
    return {
      text: pick(
        isEn
          ? [
              'PULITZER PRIZE SHOT RIGHT THERE 📸✨',
              'FRAME IT!! FRONT PAGE LEGEND!!',
              'HOW DID THEY GET THAT ANGLE?! 😱',
            ]
          : [
              '決定的瞬間の画角が神すぎる📸✨',
              '朝刊一面確定の神ショットきた!!',
              'スクープ職人すぎて鳥肌立ったw',
            ],
      ),
      tag: isEn ? '#FrontPageScoop' : '#朝刊一面スクープ',
      likesDelta: 11200 + Math.floor(Math.random() * 7500),
    };
  }
  if (kind === 'boss') {
    return {
      text: pick(
        isEn
          ? [
              'THE DIRECTOR JUST GOT ROASTED LIVE 👑🔥',
              'NO WAY THEY CHARMED THE BOSS!! 😱',
            ]
          : [
              '所長が現行犯でやられてて大草原👑🔥',
              'ボスの威厳ゼロでワロタwww',
            ],
      ),
      tag: isEn ? '#DirectorScandal' : '#所長スキャンダル',
      likesDelta: 22000 + Math.floor(Math.random() * 12000),
    };
  }
  if (kind === 'love_letter') {
    return {
      text: pick(
        isEn
          ? [
              'DIRECT LOVE LETTER HIT 💌💘',
              'INSTANT SWOON LMAO 😍',
              'THAT GUARD MELTED IN 0.1 SECONDS!',
            ]
          : [
              '恋文直撃で即メロメロで草💌💘',
              'チョロすぎ看守かわよ😍',
              'ここから修羅場連鎖いけええ!!',
            ],
      ),
      tag: isEn ? '#PrisonLoveLetter' : '#獄中ラブレター',
      likesDelta: 4800 + Math.floor(Math.random() * 3500),
    };
  }
  return {
    text: pick(
      isEn
        ? [
            'CLEAN TAKEDOWN!! 💥',
            'HAT FLEW INTO ORBIT LMAO 🎩🚀',
          ]
        : [
            '帽子ぶっ飛んでて草🎩🚀',
            '鮮やかすぎる不意打ちKO!!💥',
          ],
    ),
    tag: isEn ? '#PrisonHeistLive' : '#監獄潜入ライブ',
    likesDelta: 4200 + Math.floor(Math.random() * 3000),
  };
}
