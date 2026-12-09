/**
 * Milestone 0 / Sprint 0.1 — Item #18
 * Extracted Pure 3D Visual Entity Components (NPC, Camera, Dog, Pickups,
 * Traps, Props, Drone, Meal Cart, Stealth Box & SunLight).
 */
import {Html} from '@react-three/drei';
import {useFrame, useThree} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {AnimalCharacter} from '../components/AnimalCharacter';
import {
  HumanoidCharacter,
  type CharacterExpression,
  type CharacterStyle,
  type EyewearId,
  type HairStyleId,
  type HeadgearId,
} from '../components/HumanoidCharacter';
import {
  getCharacterGeometryBank,
  type BodyType,
} from '../engine/characterGeometries';
import type {RareCosplayId} from '../engine/characterTextures';
import {getConfig} from '../constants';
import {FEEL_TUNING} from '../engine/feelTuning';
import type {
  NpcReactionKind,
  RuntimeBananaTrap,
  RuntimeBubbleZone,
  RuntimeDecoy,
  RuntimeDiscoBall,
  RuntimeDroneDrop,
  RuntimeFirecracker,
  RuntimeHolo,
  RuntimeLure,
  RuntimePaperPlane,
  RuntimePickup,
  RuntimeSmokeCloud,
  RuntimeWaxPool,
  RuntimeWhoopeeTrap,
} from '../engine/simTypes';
import {
  DetailedPressCamera,
  getCardboardBoxTexture,
  getCurledBananaPeelPetalGeometry,
  getSculptedBananaGeometry,
} from '../engine/propAssets';
import {isFriendlyNpcRole} from '../engine/spatialMath';
import {
  createDynamicVisionConeGeometry,
  getVisionConeGradientTexture,
} from '../engine/visionConeRaycast';
import {getText} from '../i18n';
import type {
  DogMood,
  DogSpec,
  GuardTrait,
  Lang,
  LaserGateSpec,
  NpcMood,
  NpcSpec,
  SecurityCameraSpec,
} from '../types';

const sunFocus = new THREE.Vector3();
const sunForward = new THREE.Vector3();
const emoWorldPos = new THREE.Vector3();

const TRAIT_LABELS: Record<GuardTrait, {ja: string; en: string}> = {
  romantic: {ja: '💘ロマンチスト', en: '💘Romantic'},
  foodie: {ja: '🍪食いしん坊', en: '🍪Foodie'},
  clumsy: {ja: '🤪うっかり', en: '🤪Clumsy'},
  hotblooded: {ja: '🔥熱血', en: '🔥Hotblood'},
  music_lover: {ja: '🎵音楽好き', en: '🎵MusicFan'},
  cat_lover: {ja: '🐱猫好き', en: '🐱CatLover'},
  eagle_eye: {ja: '👀視力2.0', en: '👀EagleEye'},
  sleepyhead: {ja: '😴眠たがり', en: '😴Sleepy'},
  showoff: {ja: '📸目立ちたがり', en: '📸Showoff'},
  sprinter: {ja: '🏃俊足', en: '🏃Sprinter'},
  scaredy: {ja: '😱怖がり', en: '😱Scaredy'},
  coffee_fan: {ja: '☕コーヒー党', en: '☕CoffeeFan'},
  gem_lover: {ja: '💎宝石好き', en: '💎GemLover'},
  strict_salute: {ja: '🫡律儀', en: '🫡Strict'},
  neat_freak: {ja: '🧼潔癖症', en: '🧼NeatFreak'},
  lost_wanderer: {ja: '🧭方向音痴', en: '🧭Lost'},
};

export const NpcEmotionRig = React.memo(function NpcEmotionRig({
  mood,
  heightScale,
  isPaused = false,
}: {
  mood: NpcMood;
  heightScale: number;
  isPaused?: boolean;
}) {
  const bank = useMemo(() => getCharacterGeometryBank(), []);
  const ringRef = useRef<THREE.Group>(null);
  const heartRef = useRef<THREE.Group>(null);

  useFrame(({clock, camera}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      ringRef.current.rotation.y = t * 5.2;
      ringRef.current.position.y = 1.48 * heightScale + Math.sin(t * 6) * 0.06;
      ringRef.current.getWorldPosition(emoWorldPos);
      ringRef.current.visible = camera.position.distanceTo(emoWorldPos) > 1.5;
    }
    if (heartRef.current) {
      heartRef.current.getWorldPosition(emoWorldPos);
      const camDist = camera.position.distanceTo(emoWorldPos);
      heartRef.current.visible = camDist > 1.75;
      if (heartRef.current.visible) {
        const s = 0.88 + Math.sin(t * 7.5) * 0.18;
        heartRef.current.scale.setScalar(s);
        heartRef.current.rotation.y = t * 2.8;
        heartRef.current.position.y = 2.42 * heightScale + Math.sin(t * 4.5) * 0.09;
      }
    }
  });

  if (mood === 'stunned') {
    return (
      <group ref={ringRef} position={[0, 1.48 * heightScale, 0]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const ang = (i / 5) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 0.42, 0, Math.sin(ang) * 0.42]}>
              <octahedronGeometry args={[0.1, 0]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#facc15"
                emissiveIntensity={1.2}
              />
            </mesh>
          );
        })}
      </group>
    );
  }
  if (mood === 'charmed' || mood === 'rendezvous' || mood === 'triangle') {
    // Cycle 30: Sculpted Crystal Heart Gem + Orbiting Pearl-Star Sparkles!
    return (
      <group ref={heartRef} position={[0, 2.45 * heightScale, 0]}>
        <mesh geometry={bank.heartBrooch} scale={[5.2, 5.2, 5.2]}>
          <meshStandardMaterial
            color="#fb7185"
            emissive="#f43f5e"
            emissiveIntensity={0.95}
            roughness={0.18}
          />
        </mesh>
        {[0, 1, 2].map((si) => {
          const ang = (si / 3) * Math.PI * 2;
          return (
            <mesh
              key={si}
              position={[Math.cos(ang) * 0.28, 0.06 + (si - 1) * 0.08, Math.sin(ang) * 0.28]}>
              <octahedronGeometry args={[0.048, 0]} />
              <meshBasicMaterial color={si % 2 === 0 ? '#fef08a' : '#fbcfe8'} />
            </mesh>
          );
        })}
      </group>
    );
  }
  if (mood === 'salute') {
    return (
      <mesh position={[0, 2.45 * heightScale, 0]} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.16, 0]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={1.1}
        />
      </mesh>
    );
  }
  return null;
});

export const NpcVisual = React.memo(function NpcVisual({
  spec,
  trait,
  mood,
  skirtFlutter = false,
  windGust = 0,
  hatDetached = false,
  galaDance = false,
  hitStagger = false,
  reactionKind = 'none',
  koHp = 2,
  maxKoHp = 2,
  lang,
  showWorldLabels,
  usingTouch,
  isTargetable,
  isBlackout,
  isPaused = false,
  gazeTargetRef,
  registerRefs,
}: {
  spec: NpcSpec;
  trait: GuardTrait | null;
  mood: NpcMood;
  skirtFlutter?: boolean;
  windGust?: number;
  hatDetached?: boolean;
  galaDance?: boolean;
  hitStagger?: boolean;
  reactionKind?: NpcReactionKind;
  koHp?: number;
  maxKoHp?: number;
  lang: Lang;
  showWorldLabels: boolean;
  usingTouch: boolean;
  isTargetable: boolean;
  isBlackout: boolean;
  isPaused?: boolean;
  gazeTargetRef?: React.MutableRefObject<THREE.Vector3>;
  registerRefs: (
    id: string,
    group: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
    highlight: THREE.Mesh | null,
  ) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const highlightRef = useRef<THREE.Mesh>(null);

  const coneGeometry = useMemo(
    () => createDynamicVisionConeGeometry(spec.visionRange, spec.visionHalfAngle),
    [spec.visionRange, spec.visionHalfAngle],
  );
  const coneAlphaTex = useMemo(() => getVisionConeGradientTexture(), []);

  useEffect(() => {
    registerRefs(
      spec.id,
      groupRef.current,
      coneMatRef.current,
      coneMeshRef.current,
      highlightRef.current,
    );
    return () => {
      registerRefs(spec.id, null, null, null, null);
    };
  }, [spec.id, registerRefs]);

  useEffect(() => () => coneGeometry.dispose(), [coneGeometry]);

  const animState: 'idle' | 'walk' | 'run' | 'action' =
    mood === 'stunned' || mood === 'salute'
      ? 'idle'
      : mood === 'scuffle' || mood === 'triangle' || mood === 'dancing'
        ? 'action'
        : mood === 'alert' || mood === 'poach'
          ? 'run'
          : 'walk';

  const fullNameStr = `${spec.name} ${spec.nameEn}`;
  const isFemaleName =
    /ミミ|アヤ|リナ|ルナ|トメ|レイカ|カレン|ヴィクトリア|サクラ|エリナ|ユキ|ソラ|Mimi|Aya|Rina|Luna|Tome|Reika|Karen|Victoria|Sakura|Erina|Yuki|Sora/i.test(
      fullNameStr,
    );
  const npcBodyType: BodyType =
    spec.role === 'director' ||
    spec.role === 'warden' ||
    spec.role === 'tv_anchor' ||
    spec.role === 'fortune_teller' ||
    spec.role === 'gossip_chef' ||
    spec.role === 'weather_caster' ||
    isFemaleName
      ? 'feminine'
      : spec.role === 'boss_inmate' || spec.role === 'inspector_boss'
        ? 'broad'
        : 'athletic';

  // Cycle 87: Dashing Suit-and-Sunglasses Secret-Agent / SP Male Archetype!
  const idHash = spec.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const isDashingSuitGuard =
    npcBodyType !== 'feminine' &&
    spec.role === 'guard' &&
    idHash % 2 === 1;

  const charStyle: CharacterStyle =
    spec.role === 'director'
      ? 'director'
      : spec.role === 'warden'
        ? 'warden'
        : isDashingSuitGuard || spec.role === 'inspector_boss' || spec.role === 'detective_inmate'
          ? 'suit'
          : spec.role === 'guard' || spec.role === 'sleepy_guard'
            ? 'guard'
            : spec.role === 'boss_inmate'
              ? 'boss'
              : spec.role === 'vip_rich'
                ? 'vip'
                : 'ally';

  const npcEyewear: EyewearId =
    npcBodyType === 'feminine'
      ? 'none'
      : spec.role === 'inspector_boss'
        ? 'aviator'
        : isDashingSuitGuard ||
            spec.role === 'vip_rich' ||
            spec.role === 'rival_paparazzi' ||
            spec.role === 'boss_inmate'
          ? 'sunglasses'
          : spec.role === 'detective_inmate' || spec.role === 'hacker_inmate'
            ? 'glasses'
            : 'none';

  const faceExpression: CharacterExpression =
    mood === 'stunned'
      ? 'stunned'
      : skirtFlutter ||
          mood === 'charmed' ||
          mood === 'rendezvous' ||
          mood === 'triangle'
        ? 'charmed'
        : mood === 'alert' || mood === 'suspicious' || mood === 'scuffle'
          ? 'alert'
          : mood === 'dancing' ||
              mood === 'salute' ||
              mood === 'ally' ||
              mood === 'bodyguard' ||
              mood === 'spectator'
            ? 'happy'
            : 'normal';

  // Cycle 21, 34, 59 & 86: Bespoke Salon Bijin Hairstyles + Dashing Slick-Back Undercut for Suit Men!
  const npcHairStyle: HairStyleId =
    spec.role === 'director'
      ? 'glam_updo'
      : /サクラ|カレン|Sakura|Karen/i.test(fullNameStr)
        ? 'hime_cut'
        : /ミミ|ソラ|Mimi|Sora/i.test(fullNameStr)
          ? 'twin_tails'
          : /エリナ|Erina/i.test(fullNameStr)
            ? 'side_braid'
            : /リナ|アヤ|Rina|Aya/i.test(fullNameStr) || spec.role === 'tv_anchor'
              ? 'layered_wolf'
              : /ユキ|ルナ|Yuki|Luna/i.test(fullNameStr)
                ? 'braid_crown'
                : /レイカ|Reika/i.test(fullNameStr) || spec.role === 'warden'
                  ? 'wavy_half_up'
                  : spec.role === 'boss_inmate'
                    ? 'pompadour'
                    : isDashingSuitGuard || spec.role === 'inspector_boss' || spec.role === 'vip_rich'
                      ? 'slick_back'
                      : spec.role === 'gossip_chef'
                        ? 'bob_cut'
                        : npcBodyType === 'feminine'
                          ? 'long_wave'
                          : spec.role === 'rival_paparazzi' || spec.role === 'hacker_inmate'
                            ? 'spiky'
                            : 'short_neat';

  // Cycle 21: Radiant Anime Jewel Hair Palette for Every Named Heroine!
  const npcHairColor = /サクラ|Sakura/i.test(fullNameStr)
    ? '#f472b6' // sakura blossom pink
    : /ミミ|Mimi/i.test(fullNameStr)
      ? '#fb7185' // strawberry coral pink
      : /ユキ|Yuki/i.test(fullNameStr)
        ? '#dbeafe' // snow-pearl silver blue
        : /ソラ|Sora/i.test(fullNameStr)
          ? '#38bdf8' // sky-milky aqua
          : /エリナ|Erina/i.test(fullNameStr)
            ? '#eab308' // honey champagne blonde
            : /ルナ|Luna/i.test(fullNameStr)
              ? '#a855f7' // dreamy lilac lavender
              : /リナ|Rina/i.test(fullNameStr) || spec.role === 'tv_anchor'
                ? '#f59e0b' // radiant amber gold
                : /カレン|Karen/i.test(fullNameStr)
                  ? '#e11d48' // crimson rose
                  : spec.role === 'director'
                    ? '#be123c' // royal ruby wine
                    : spec.role === 'warden'
                      ? '#7e22ce' // royal amethyst
                      : spec.role === 'boss_inmate'
                        ? '#18181b'
                        : spec.role === 'informant' || spec.role === 'fortune_teller'
                          ? '#9333ea'
                          : spec.role === 'rival_paparazzi'
                            ? '#065f46'
                            : spec.role === 'vip_rich' || spec.role === 'inspector_boss'
                              ? '#64748b'
                              : spec.role === 'gossip_chef'
                                ? '#92400e'
                                : '#1f2937';

  const isEn = lang === 'en';
  const traitTag = trait
    ? isEn
      ? TRAIT_LABELS[trait].en
      : TRAIT_LABELS[trait].ja
    : '';

  const moodBadges: Partial<Record<NpcMood, {ja: string; en: string; cls: string}>> = {
    alert: {ja: '！ 現行犯！', en: '! BUSTED!', cls: 'bg-red-600 text-white border-red-300'},
    spectator: {ja: '👏 ヤジ馬観戦中!!', en: '👏 WATCHING DRAMA!', cls: 'bg-pink-400 text-stone-950 border-white'},
    dancing: {ja: '🕺 催眠ダンス中♪', en: '🕺 HYPNO DANCE!!', cls: 'bg-fuchsia-500 text-white border-yellow-200 animate-bounce'},
    bodyguard: {ja: '💪 最強用心棒パートナー', en: '💪 BODYGUARD ALLY', cls: 'bg-orange-500 text-stone-950 border-yellow-200'},
    ally: {ja: '🤝 共犯者パートナー', en: '🤝 ACCOMPLICE', cls: 'bg-emerald-500 text-slate-950 border-white'},
    salute: {ja: '🫡 敬礼っ!!', en: '🫡 SALUTE!', cls: 'bg-sky-500 text-white border-yellow-200'},
    poach: {ja: '📸 横取り急行中!!', en: '📸 POACHING SCOOP!', cls: 'bg-emerald-500 text-slate-950 border-white animate-pulse'},
    suspicious: {ja: '？ 足音／誰だ！', en: '? WHO’S THERE?', cls: 'bg-orange-500 text-white border-orange-200'},
    triangle: {ja: '💔 恋の修羅場!!', en: '💔 LOVE TRIANGLE!!', cls: 'bg-fuchsia-600 text-white border-yellow-200'},
    rendezvous: {ja: '♥ 秘密の密会中♡', en: '♥ RENDEZVOUS ♡', cls: 'bg-rose-500 text-white border-pink-100'},
    charmed: {ja: '♡ メロメロ', en: '♡ CHARMED', cls: 'bg-pink-500 text-white border-pink-200'},
    scuffle: {ja: '💥 乱闘騒ぎ！', en: '💥 BRAWL!', cls: 'bg-amber-500 text-slate-950 border-red-400'},
    bribed: {ja: '★ 買収・陽動中', en: '★ BRIBED', cls: 'bg-amber-400 text-slate-950 border-yellow-100'},
    lured: {ja: '🍮 誘導中！', en: '🍮 LURED!', cls: 'bg-amber-400 text-slate-950 border-yellow-100'},
    stunned: {ja: '★ 気絶中', en: '★ KO’D', cls: 'bg-slate-600 text-amber-200 border-slate-300'},
  };

  const roleBadges: Partial<Record<NpcSpec['role'], {ja: string; en: string}>> = {
    director: {ja: '👑 所長 [UR激写]', en: '👑 DIRECTOR [UR]'},
    magician: {ja: '🎩 催眠マジシャン(E/K!)', en: '🎩 HYPNOTIST (E/K!)'},
    junior_reporter: {ja: '📸 新人ハル(自動追撃)', en: '📸 JUNIOR HARU (ASSIST)'},
    radio_dj: {ja: '📻 ラジオDJケン(E/K!)', en: '📻 RADIO DJ KEN (E/K!)'},
    clean_bot: {ja: '🤖 お掃除ロボ(🍌弱点!)', en: '🤖 SWEEPER BOT (🍌WEAK)'},
    gossip_chef: {ja: '🍲 トメさん(噂3連鎖E/K!)', en: '🍲 CHEF TOME (GOSSIP E/K!)'},
    sleepy_guard: {ja: '💤 居眠り看守(忍び足OK)', en: '💤 SLEEPY GUARD (SNEAK!)'},
    hacker_inmate: {ja: '💻 ハッカー・ビット(E/K!)', en: '💻 HACKER BIT (E/K!)'},
    detective_inmate: {ja: '🔎 名探偵シャーロ(E/K!)', en: '🔎 DETECTIVE SHARLO (E/K!)'},
    poet_inmate: {ja: '🪶 詩人ポエマー(恋強化E/K!)', en: '🪶 POET POEMER (E/K!)'},
    tv_anchor: {ja: '📺 TVリナ(生中継1.5x E/K!)', en: '📺 TV ANCHOR RINA (1.5x E/K!)'},
    fortune_teller: {ja: '🔮 占い師ルナ(予言E/K!)', en: '🔮 FORTUNE LUNA (E/K!)'},
    acrobat_inmate: {ja: '🤸 曲芸師アクロ(ブーツ補充E/K!)', en: '🤸 ACROBAT ACRO (+BOOTS E/K!)'},
    camera_mechanic: {ja: '🔧 修理工ゲン(閃光回復E/K!)', en: '🔧 MECHANIC GEN (FLASH E/K!)'},
    weather_caster: {ja: '🌦️ お天気ソラ(加速E/K!)', en: '🌦️ CASTER SORA (BOOST E/K!)'},
    vip_rich: {ja: '💎 大富豪リッチ(+320pt!)', en: '💎 VIP RICH (+320pt!)'},
    inspector_boss: {ja: '🕵️ 極秘査察官グランデ [UR]', en: '🕵️ INSPECTOR GRANDE [UR]'},
    rival_paparazzi: {ja: '📷 ライバル記者', en: '📷 RIVAL REPORTER'},
  };

  const mEntry = moodBadges[mood];
  const rEntry = roleBadges[spec.role];
  // Dynamic Guard/NPC State-Driven Outfit Transitions:
  // - Charmed / Rendezvous / Triangle / Bribed / Gala Dance / Breeze -> glamorous off-duty & stage attire!
  // - Damaged / Hat-Snatched -> scuffed uniform + rolled sleeves + cheek band-aid (damageTier 1)
  // - KO'd / Stunned -> heavily disheveled uniform, tie/coat off, sleeveless undershirt & bandages (damageTier 2)
  const isSmitten =
    mood === 'charmed' ||
    mood === 'rendezvous' ||
    mood === 'triangle' ||
    mood === 'bribed' ||
    skirtFlutter ||
    (mood === 'dancing' && galaDance);
  const smittenCosplay: RareCosplayId = !isSmitten
    ? 'none'
    : spec.role === 'director'
      ? 'starlight_leotard'
      : spec.role === 'warden' || npcBodyType === 'feminine'
        ? 'idol_stage'
        : 'phantom_gala';
  const npcDamageTier: 0 | 1 | 2 =
    mood === 'stunned'
      ? 2
      : koHp < maxKoHp || hatDetached
        ? 1
        : 0;
  const npcBareArms =
    isSmitten ||
    npcDamageTier >= 2 ||
    (npcDamageTier === 1 && npcBodyType === 'feminine');

  const isPeekSearching = reactionKind === 'peek_search';
  const badgeText = isPeekSearching
    ? isEn
      ? '🔦 PEEKING UNDER COVER!!'
      : '🔦 潜伏先を覗き込み捜索中!!'
    : skirtFlutter
      ? isEn
        ? '💨 WHOA! BREEZY HEM!'
        : '💨 キャッ！風で裾がっ！'
      : mEntry
        ? isEn
          ? mEntry.en
          : mEntry.ja
        : rEntry
          ? isEn
            ? rEntry.en
            : rEntry.ja
          : isTargetable
            ? spec.role === 'informant'
              ? isEn
                ? '♡ GET INTEL'
                : '♡ ネタを聞く'
              : isEn
                ? `★BONK / ♡LOVE${traitTag ? ` ${traitTag}` : ''}`
                : `★不意打 / ♡恋文${traitTag ? ` ${traitTag}` : ''}`
            : traitTag;

  const badgeColor = isPeekSearching
    ? 'bg-amber-400 text-stone-950 border-red-600 animate-pulse'
    : mEntry
      ? mEntry.cls
      : spec.role === 'director'
        ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white border-yellow-200'
        : spec.role === 'rival_paparazzi'
          ? 'bg-emerald-900/95 text-emerald-200 border-emerald-400'
          : 'bg-slate-900/90 text-pink-200 border-pink-400';

  return (
    <group
      ref={groupRef}
      position={[spec.waypoints[0][0], 0, spec.waypoints[0][1]]}>
      <group scale={[spec.heightScale, spec.heightScale, spec.heightScale]}>
        {spec.role === 'clean_bot' ? (
          <group>
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.55, 0.62, 0.48, 16]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.68, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.5, 0.48, 16]} />
              <meshStandardMaterial color="#0284c7" metalness={0.45} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.72, -0.44]}>
              <boxGeometry args={[0.52, 0.18, 0.1]} />
              <meshStandardMaterial
                color={mood === 'alert' ? '#ef4444' : '#22d3ee'}
                emissive={mood === 'alert' ? '#ef4444' : '#06b6d4'}
                emissiveIntensity={1.25}
              />
            </mesh>
            <mesh position={[-0.58, 0.08, -0.25]}>
              <cylinderGeometry args={[0.2, 0.2, 0.14, 10]} />
              <meshStandardMaterial color="#facc15" roughness={0.6} />
            </mesh>
            <mesh position={[0.58, 0.08, -0.25]}>
              <cylinderGeometry args={[0.2, 0.2, 0.14, 10]} />
              <meshStandardMaterial color="#facc15" roughness={0.6} />
            </mesh>
            <mesh position={[0, 1.08, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.34, 8]} />
              <meshStandardMaterial color="#64748b" metalness={0.8} />
            </mesh>
            <mesh position={[0, 1.3, 0]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial
                color={mood === 'stunned' ? '#facc15' : '#f43f5e'}
                emissive={mood === 'stunned' ? '#eab308' : '#ef4444'}
                emissiveIntensity={1.3}
              />
            </mesh>
          </group>
        ) : (
          <HumanoidCharacter
            lodDetail="npc"
            isPaused={isPaused}
            castShadow={
              spec.role === 'director' ||
              spec.role === 'warden' ||
              spec.role === 'inspector_boss' ||
              spec.role === 'boss_inmate'
            }
            state={animState}
            toolType={
              spec.role === 'warden' ||
              spec.role === 'guard' ||
              spec.role === 'director'
                ? 'sword'
                : 'none'
            }
            characterStyle={charStyle}
            bodyType={npcBodyType}
            hairStyle={npcHairStyle}
            eyewear={npcEyewear}
            skirtFlutter={skirtFlutter}
            windGust={windGust}
            hatDetached={hatDetached}
            galaDance={galaDance || mood === 'dancing' || mood === 'rendezvous' || mood === 'triangle'}
            hitStagger={hitStagger}
            reactionKind={reactionKind}
            damageTier={npcDamageTier}
            bareArms={npcBareArms}
            knockedDown={mood === 'stunned'}
            knockdownVariant={
              spec.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 2
            }
            cosplay={smittenCosplay}
            headgear={
              (isSmitten && npcBodyType === 'feminine'
                ? spec.role === 'director'
                  ? 'tiara'
                  : 'floral_crown'
                : spec.role === 'director'
                  ? 'director_cap'
                  : spec.role === 'warden'
                    ? 'warden_cap'
                    : isDashingSuitGuard
                      ? 'none'
                      : spec.role === 'guard' || spec.role === 'sleepy_guard'
                        ? 'guard_cap'
                      : spec.role === 'boss_inmate'
                        ? 'boss_headband'
                        : spec.role === 'fortune_teller'
                          ? 'floral_crown'
                          : spec.role === 'informant' ||
                              spec.role === 'poet_inmate' ||
                              spec.role === 'acrobat_inmate' ||
                              spec.role === 'camera_mechanic' ||
                              spec.role === 'weather_caster'
                            ? /ユキ|サクラ|Yuki|Sakura/i.test(fullNameStr)
                              ? 'floral_crown'
                              : 'beret'
                            : spec.role === 'magician'
                              ? 'top_hat'
                              : spec.role === 'gossip_chef'
                                ? 'chef_toque'
                                : spec.role === 'hacker_inmate'
                                  ? 'visor'
                                  : spec.role === 'detective_inmate'
                                    ? 'detective_cap'
                                    : spec.role === 'inspector_boss'
                                      ? 'inspector_cap'
                                      : spec.role === 'vip_rich'
                                        ? npcBodyType === 'feminine'
                                          ? 'tiara'
                                          : 'vip_top_hat'
                                        : spec.role === 'radio_dj' ||
                                            spec.role === 'tv_anchor'
                                          ? 'headphones'
                                          : spec.role === 'junior_reporter'
                                            ? 'reporter_fedora'
                                            : spec.role === 'rival_paparazzi'
                                              ? 'paparazzi_cap'
                                              : 'none') as HeadgearId
            }
            headgearColor={
              spec.role === 'poet_inmate'
                ? '#f472b6'
                : spec.role === 'acrobat_inmate'
                  ? '#facc15'
                  : spec.role === 'camera_mechanic'
                    ? '#0284c7'
                    : spec.role === 'weather_caster'
                      ? '#38bdf8'
                      : '#f472b6'
            }
            expression={faceExpression}
            hairColor={npcHairColor}
            skinColor={spec.skinColor}
            clothesColor={isDashingSuitGuard ? '#0f172a' : spec.clothesColor}
            pantsColor={isDashingSuitGuard ? '#09090b' : spec.pantsColor}
            gazeTargetRef={gazeTargetRef}
          />
        )}

        {/* Handheld / Chest Role Props (Cameras, Mic, Crystal Ball, Flashlight) */}
        {spec.role === 'tv_anchor' && (
          <group position={[0.28, 1.32, -0.22]}>
            <mesh>
              <cylinderGeometry args={[0.024, 0.024, 0.3, 8]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[0, 0.17, 0]}>
              <sphereGeometry args={[0.072, 10, 10]} />
              <meshStandardMaterial color="#ec4899" emissive="#be123c" emissiveIntensity={0.35} />
            </mesh>
          </group>
        )}
        {spec.role === 'fortune_teller' && (
          <mesh position={[0, 1.35, -0.32]}>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshStandardMaterial color="#c084fc" emissive="#7e22ce" emissiveIntensity={0.55} roughness={0.12} />
          </mesh>
        )}
        {(isBlackout || isPeekSearching) &&
          (spec.role === 'guard' ||
            spec.role === 'warden' ||
            spec.role === 'director' ||
            spec.role === 'inspector_boss') && (
            <group
              position={[0.3, isPeekSearching ? 0.84 : 1.18, isPeekSearching ? -0.52 : -0.3]}
              rotation={[Math.PI / 2 + (isPeekSearching ? 0.24 : 0), 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.04, 0.048, 0.26, 8]} />
                <meshStandardMaterial color="#1e293b" metalness={0.8} />
              </mesh>
              <mesh position={[0, -0.15, 0]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshBasicMaterial color="#fef08a" />
              </mesh>
              {isPeekSearching && (
                <mesh position={[0, -0.78, 0]} rotation={[Math.PI, 0, 0]}>
                  <coneGeometry args={[0.42, 1.25, 12, 1, true]} />
                  <meshBasicMaterial
                    color="#fde047"
                    transparent
                    opacity={0.28}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          )}
        {spec.role === 'junior_reporter' && (
          <group position={[0, 1.24, -0.24]}>
            <DetailedPressCamera
              bodyColor="#334155"
              topPlateColor="#f8fafc"
              accentRingColor="#eab308"
              lensGlassColor="#38bdf8"
              scale={1.08}
            />
          </group>
        )}
        {spec.role === 'rival_paparazzi' && (
          <group position={[0, 1.25, -0.25]}>
            <DetailedPressCamera
              bodyColor="#18181b"
              topPlateColor="#475569"
              accentRingColor="#10b981"
              lensGlassColor="#10b981"
              scale={1.18}
            />
          </group>
        )}
      </group>

      <NpcEmotionRig mood={mood} heightScale={spec.heightScale} isPaused={isPaused} />

      {!isFriendlyNpcRole(spec.role) && spec.role !== 'rival_paparazzi' && (
        <mesh
          ref={coneMeshRef}
          geometry={coneGeometry}
          position={[0, 0.06, 0]}
          visible={
            mood !== 'stunned' &&
            mood !== 'scuffle' &&
            mood !== 'rendezvous' &&
            mood !== 'triangle' &&
            mood !== 'salute' &&
            mood !== 'dancing' &&
            mood !== 'spectator'
          }>
          <meshBasicMaterial
            ref={coneMatRef}
            color={spec.role === 'director' ? '#f43f5e' : '#f59e0b'}
            alphaMap={coneAlphaTex}
            transparent
            opacity={spec.role === 'director' ? 0.42 : 0.36}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      <mesh
        ref={highlightRef}
        position={[0, 0.08, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={isTargetable}>
        <ringGeometry args={[0.7, 0.96, 24]} />
        <meshBasicMaterial
          color={spec.role === 'director' ? '#facc15' : '#f472b6'}
          transparent
          opacity={0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {showWorldLabels && (badgeText || (!isFriendlyNpcRole(spec.role) && (isTargetable || koHp < maxKoHp))) && (
        <Html
          position={[0, (mood === 'stunned' ? 1.85 : 2.68) * spec.heightScale, 0]}
          center
          zIndexRange={[10, 0]}>
          <div className="flex flex-col items-center gap-0.5 pointer-events-none select-none">
            {!isFriendlyNpcRole(spec.role) &&
              mood !== 'stunned' &&
              (isTargetable || koHp < maxKoHp) && (
                <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/80 shadow">
                  <span className="text-[8px] font-black text-amber-300 mr-0.5">
                    KO
                  </span>
                  {Array.from({length: maxKoHp}).map((_, pi) => (
                    <span
                      key={pi}
                      className={`w-2 h-1.5 rounded-sm ${
                        pi < koHp
                          ? koHp <= 1
                            ? 'bg-rose-500 animate-pulse'
                            : 'bg-amber-400'
                          : 'bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            {badgeText && (
              <div
                className={`px-2 py-0.5 rounded-full border text-[11px] font-black whitespace-nowrap shadow-md ${badgeColor}`}>
                {usingTouch
                  ? badgeText.replace(/\s*\(E\/K!?\)/gi, '').replace(/E\/K!?/gi, '')
                  : badgeText}
              </div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
});

export const SecurityCameraVisual = React.memo(function SecurityCameraVisual({
  spec,
  isBlackout,
  registerRefs,
}: {
  spec: SecurityCameraSpec;
  isBlackout: boolean;
  registerRefs: (
    id: string,
    pivot: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
    beamMat: THREE.MeshBasicMaterial | null,
    beamMesh: THREE.Mesh | null,
  ) => void;
}) {
  const pivotRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const beamMeshRef = useRef<THREE.Mesh>(null);
  const coneGeometry = useMemo(
    () => createDynamicVisionConeGeometry(spec.range, spec.halfAngle),
    [spec.range, spec.halfAngle],
  );
  const coneAlphaTex = useMemo(() => getVisionConeGradientTexture(), []);

  // Grounded mast height (lens sits at Y ≈ 3.42m, cleanly below 4.2m perimeter walls & well framed!)
  // Negative X rotation pitches the -Z-facing camera lens genuinely DOWNWARD toward the patrol floor zone.
  const lensHeight = 3.42;
  const targetGroundDist = Math.max(4.0, spec.range * 0.58);
  const camPitch = -THREE.MathUtils.clamp(
    Math.atan2(lensHeight - 0.08, targetGroundDist),
    0.36,
    0.58,
  );
  const beamLen = Math.min(
    spec.range * 0.92,
    (lensHeight - 0.08) / Math.max(0.28, Math.sin(-camPitch)),
  );
  const beamEndRadius = Math.min(
    2.15,
    Math.max(0.85, beamLen * Math.tan(spec.halfAngle * 0.52)),
  );

  useEffect(() => {
    registerRefs(
      spec.id,
      pivotRef.current,
      coneMatRef.current,
      coneMeshRef.current,
      beamMatRef.current,
      beamMeshRef.current,
    );
    return () => registerRefs(spec.id, null, null, null, null, null);
  }, [spec.id, registerRefs]);
  useEffect(() => () => coneGeometry.dispose(), [coneGeometry]);

  return (
    <group position={[spec.x, 0, spec.z]}>
      {/* Grounded Steel Security Mast Pole (anchored solidly at Y=0, height 3.26m flush with wall coping) */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 16]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.3, 0.18, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.38} />
      </mesh>
      <mesh position={[0, 1.66, 0]} castShadow>
        <cylinderGeometry args={[0.072, 0.102, 3.14, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Mast Electrical Junction Box & Top Mounting Collar */}
      <mesh position={[0, 2.45, 0.1]} castShadow>
        <boxGeometry args={[0.24, 0.3, 0.16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.36} />
      </mesh>
      <mesh position={[0, 3.22, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.14, 14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.82} roughness={0.28} />
      </mesh>

      <group ref={pivotRef}>
        {/* High-Detail Motorized PTZ Industrial Security Camera Head */}
        <group position={[0, 3.26, 0]}>
          {/* Pan-Tilt Motorized U-Yoke Bracket */}
          <mesh position={[0, 0.04, 0]} castShadow>
            <boxGeometry args={[0.46, 0.08, 0.18]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {[-0.22, 0.22].map((yx, yi) => (
            <mesh key={yi} position={[yx, 0.13, 0]}>
              <boxGeometry args={[0.05, 0.22, 0.14]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.28} />
            </mesh>
          ))}
          {/* Sleek Sculpted Cylindrical Weatherproof Camera Housing pitched DOWNWARD toward floor! */}
          <group position={[0, 0.17, -0.06]} rotation={[camPitch, 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.165, 0.185, 0.68, 18]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.32} />
            </mesh>
            {/* Ribbed Dark Heat-Sink Fins at Rear */}
            {[-0.1, 0.0, 0.1].map((rz, ri) => (
              <mesh key={ri} position={[0, 0, 0.14 + rz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.195, 0.195, 0.035, 18]} />
                <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.3} />
              </mesh>
            ))}
            {/* Sculpted Overhanging Rain & Sun Shield Hood */}
            <mesh position={[0, 0.14, -0.1]} castShadow>
              <boxGeometry args={[0.38, 0.045, 0.78]} />
              <meshStandardMaterial color="#0f172a" metalness={0.76} roughness={0.28} />
            </mesh>
            {/* Telemetry Whip Antenna */}
            <mesh position={[0.12, 0.25, 0.26]}>
              <cylinderGeometry args={[0.01, 0.016, 0.32, 8]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
            </mesh>
            {/* Multi-Element Recessed Optical Lens + 8-LED Infrared Night-Vision Ring! */}
            <group position={[0, -0.01, -0.35]} rotation={[Math.PI / 2, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.15, 0.165, 0.08, 18]} />
                <meshStandardMaterial color="#0f172a" metalness={0.84} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.045, 0]} scale={[1, 0.36, 1]}>
                <sphereGeometry args={[0.085, 16, 12]} />
                <meshStandardMaterial
                  color={isBlackout ? '#334155' : '#fef08a'}
                  emissive={isBlackout ? '#000000' : '#facc15'}
                  emissiveIntensity={isBlackout ? 0 : 0.85}
                  roughness={0.14}
                />
              </mesh>
              {/* 8 Glowing Crimson IR Night-Vision Emitter Dots surrounding lens! */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((li) => {
                const a = (li / 8) * Math.PI * 2;
                return (
                  <mesh
                    key={li}
                    position={[Math.cos(a) * 0.115, -0.045, Math.sin(a) * 0.115]}>
                    <sphereGeometry args={[0.014, 6, 6]} />
                    <meshBasicMaterial color={isBlackout ? '#334155' : '#ef4444'} />
                  </mesh>
                );
              })}
            </group>
            {/* Volumetric Spotlight Beam connecting lens aperture directly down to the floor vision cone! */}
            <mesh
              ref={beamMeshRef}
              position={[0, -0.01, -0.36 - beamLen * 0.5]}
              rotation={[Math.PI / 2, 0, 0]}
              visible={!isBlackout}>
              <cylinderGeometry args={[0.1, beamEndRadius, beamLen, 18, 1, true]} />
              <meshBasicMaterial
                ref={beamMatRef}
                color="#fde047"
                transparent
                opacity={0.11}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
        <mesh
          ref={coneMeshRef}
          geometry={coneGeometry}
          position={[0, 0.08, 0]}
          visible={!isBlackout}>
          <meshBasicMaterial
            ref={coneMatRef}
            color="#fde047"
            alphaMap={coneAlphaTex}
            transparent
            opacity={0.34}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
});

export const GuardDogVisual = React.memo(function GuardDogVisual({
  spec,
  mood,
  lang,
  showWorldLabels,
  isPaused = false,
  registerRefs,
}: {
  spec: DogSpec;
  mood: DogMood;
  lang: Lang;
  showWorldLabels: boolean;
  isPaused?: boolean;
  registerRefs: (
    id: string,
    group: THREE.Group | null,
    coneMat: THREE.MeshBasicMaterial | null,
    coneMesh: THREE.Mesh | null,
  ) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coneMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coneMeshRef = useRef<THREE.Mesh>(null);
  const t = getText(lang);
  const coneGeometry = useMemo(
    () => createDynamicVisionConeGeometry(spec.visionRange, spec.visionHalfAngle),
    [spec.visionRange, spec.visionHalfAngle],
  );
  const coneAlphaTex = useMemo(() => getVisionConeGradientTexture(), []);
  useEffect(() => {
    registerRefs(spec.id, groupRef.current, coneMatRef.current, coneMeshRef.current);
    return () => registerRefs(spec.id, null, null, null);
  }, [spec.id, registerRefs]);
  useEffect(() => () => coneGeometry.dispose(), [coneGeometry]);

  const animState: 'idle' | 'walk' | 'run' =
    mood === 'tamed' ? 'idle' : mood === 'alert' ? 'run' : 'walk';
  const label =
    mood === 'alert' ? t.dogAlert : mood === 'tamed' ? t.dogTamed : t.dogPatrol;
  const badgeClass =
    mood === 'alert'
      ? 'bg-red-600 text-white border-red-200'
      : mood === 'tamed'
        ? 'bg-pink-500 text-white border-pink-200'
        : 'bg-amber-950/90 text-amber-200 border-amber-400';

  return (
    <group
      ref={groupRef}
      position={[spec.waypoints[0][0], 0, spec.waypoints[0][1]]}>
      <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.56, 18]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
      </mesh>
      <AnimalCharacter type="dog" color={spec.color} state={animState} size={1.08} isPaused={isPaused} />
      {/* Sculpted Curved K9 Leather Collar & Brass Tag */}
      <group position={[0, 0.61, -0.39]} rotation={[0.62, 0, 0]}>
        <mesh>
          <torusGeometry args={[0.135, 0.026, 8, 18]} />
          <meshStandardMaterial
            color={mood === 'tamed' ? '#ec4899' : '#b91c1c'}
            roughness={0.42}
          />
        </mesh>
        <mesh position={[0, -0.145, -0.02]}>
          <cylinderGeometry args={[0.032, 0.032, 0.015, 10]} />
          <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
      <mesh
        ref={coneMeshRef}
        geometry={coneGeometry}
        position={[0, 0.06, 0]}
        visible={mood !== 'tamed'}>
        <meshBasicMaterial
          ref={coneMatRef}
          color="#fb923c"
          alphaMap={coneAlphaTex}
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 1.55, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-2 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none ${badgeClass}`}>
            {label}
          </div>
        </Html>
      )}
    </group>
  );
});

export const PickupMesh = React.memo(function PickupMesh({
  pickup,
  isPaused,
}: {
  pickup: RuntimePickup;
  isPaused: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const bananaGeo = useMemo(() => getSculptedBananaGeometry(), []);
  useFrame(({clock}) => {
    if (isPaused || !ref.current || pickup.collected) return;
    const t = clock.getElapsedTime();
    ref.current.rotation.y = t * 2.2;
    ref.current.position.y = 0.56 + Math.sin(t * 3.5 + pickup.x) * 0.13;
  });
  if (pickup.collected) return null;

  return (
    <group ref={ref} position={[pickup.x, 0.55, pickup.z]}>
      {pickup.kind === 'snack' ? (
        <group>
          {/* Stylized Bakery Gift Tin with Lid Lip, Crisscross Silk Ribbon & Double Bow */}
          <mesh position={[0, -0.03, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.24, 0.24, 16]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 0.07, 16]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.55, 0.29, 0.06]} />
            <meshStandardMaterial color="#e11d48" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.06, 0.29, 0.55]} />
            <meshStandardMaterial color="#e11d48" roughness={0.4} />
          </mesh>
          <mesh position={[-0.07, 0.17, 0]} rotation={[0, 0, 0.35]}>
            <torusGeometry args={[0.06, 0.022, 8, 12]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.35} />
          </mesh>
          <mesh position={[0.07, 0.17, 0]} rotation={[0, 0, -0.35]}>
            <torusGeometry args={[0.06, 0.022, 8, 12]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.35} />
          </mesh>
        </group>
      ) : pickup.kind === 'rose' ? (
        <group>
          {/* Tailored Paper-Wrapped Rose Bouquet with Ribbon, Foliage & Sculpted Buds */}
          <mesh position={[0, -0.14, 0]} rotation={[Math.PI, 0, 0]} castShadow>
            <coneGeometry args={[0.21, 0.44, 14]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.11, 0.024, 8, 16]} />
            <meshStandardMaterial color="#be123c" roughness={0.4} />
          </mesh>
          {/* Green Rose Leaves */}
          {[0, 2.09, 4.18].map((a, i) => (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.16, 0.09, Math.sin(a) * 0.16]}
              rotation={[0.45, a, 0]}
              scale={[1.0, 0.3, 1.5]}>
              <sphereGeometry args={[0.075, 8, 6]} />
              <meshStandardMaterial color="#15803d" roughness={0.55} />
            </mesh>
          ))}
          {/* Multi-Petal Rose Blossoms */}
          {[
            [-0.09, 0.16, 0.04, '#e11d48'],
            [0.09, 0.16, 0.04, '#f43f5e'],
            [0, 0.22, -0.05, '#be123c'],
          ].map(([rx, ry, rz, rc], i) => (
            <group key={i} position={[rx as number, ry as number, rz as number]}>
              <mesh castShadow>
                <dodecahedronGeometry args={[0.095, 1]} />
                <meshStandardMaterial color={rc as string} roughness={0.42} />
              </mesh>
              <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.055, 0.024, 8, 12]} />
                <meshStandardMaterial color="#fda4af" roughness={0.38} />
              </mesh>
            </group>
          ))}
        </group>
      ) : pickup.kind === 'golden_spoon' ? (
        <group>
          {/* Ornate Sculpted Golden Escape Spoon with Collar Ring, Jewel Pommel & Concave Bowl */}
          <mesh position={[0, -0.08, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.048, 0.58, 12]} />
            <meshStandardMaterial color="#fef08a" emissive="#eab308" emissiveIntensity={0.85} metalness={0.95} roughness={0.14} />
          </mesh>
          <mesh position={[0, -0.37, 0]}>
            <octahedronGeometry args={[0.072, 0]} />
            <meshStandardMaterial color="#f43f5e" emissive="#be123c" emissiveIntensity={0.7} metalness={0.5} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.055, 0.014, 8, 14]} />
            <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0.34, 0.02]} scale={[1.15, 1.55, 0.55]} castShadow>
            <sphereGeometry args={[0.15, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            <meshStandardMaterial
              color="#facc15"
              emissive="#fde047"
              emissiveIntensity={0.9}
              metalness={0.95}
              roughness={0.1}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ) : pickup.kind === 'platinum_letter' ? (
        <group rotation={[0.25, 0, 0]}>
          {/* Platinum Luxury Foil Envelope with Triangular V-Flap, Gold Trim & Ruby Gem Wax Seal */}
          <mesh castShadow>
            <boxGeometry args={[0.64, 0.42, 0.075]} />
            <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={0.75} metalness={0.82} roughness={0.16} />
          </mesh>
          <mesh position={[0, 0.08, 0.044]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.31, 0.24, 3]} />
            <meshStandardMaterial color="#bae6fd" metalness={0.85} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.058]}>
            <octahedronGeometry args={[0.115, 0]} />
            <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={1.25} metalness={0.4} roughness={0.15} />
          </mesh>
          <mesh position={[0, 0, 0.052]}>
            <torusGeometry args={[0.125, 0.018, 8, 18]} />
            <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ) : pickup.kind === 'banana' ? (
        <group scale={[1.95, 1.95, 1.95]} rotation={[0.18, 0.25, 0.18]}>
          {/* True Tapered Curved Sculpted Banana with Brown Crown Stem & Tip */}
          <mesh geometry={bananaGeo} castShadow>
            <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.42} roughness={0.34} />
          </mesh>
          <mesh position={[-0.14, 0.09, 0]} rotation={[0, 0, 0.45]}>
            <cylinderGeometry args={[0.011, 0.015, 0.04, 8]} />
            <meshStandardMaterial color="#713f12" roughness={0.85} />
          </mesh>
          <mesh position={[0.17, 0.095, 0]}>
            <sphereGeometry args={[0.013, 6, 6]} />
            <meshStandardMaterial color="#451a03" roughness={0.9} />
          </mesh>
        </group>
      ) : (
        <group rotation={[0.22, 0, 0]}>
          {/* Classic Wax-Sealed Love Letter Envelope with V-Flap & Heart Seal */}
          <mesh castShadow>
            <boxGeometry args={[0.56, 0.36, 0.068]} />
            <meshStandardMaterial color="#fdf2f8" emissive="#ec4899" emissiveIntensity={0.35} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.06, 0.04]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.27, 0.2, 3]} />
            <meshStandardMaterial color="#fbcfe8" roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.01, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.085, 0.025, 14]} />
            <meshStandardMaterial color="#e11d48" emissive="#f43f5e" emissiveIntensity={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.01, 0.062]}>
            <torusGeometry args={[0.072, 0.012, 6, 14]} />
            <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  );
});

export const BananaTrapMesh = React.memo(function BananaTrapMesh({trap, isPaused}: {trap: RuntimeBananaTrap; isPaused: boolean}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const petalGeo = useMemo(() => getCurledBananaPeelPetalGeometry(), []);
  useFrame(({clock}) => {
    if (isPaused || !ringRef.current) return;
    const s = 1.0 + Math.sin(clock.getElapsedTime() * 6 + trap.id) * 0.1;
    ringRef.current.scale.set(s, s, 1);
  });
  return (
    <group position={[trap.x, 0.04, trap.z]}>
      {/* Grounded shadow */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 16]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      {/* 4 Curled Parabolic Peeled Banana Petals radiating from woody crown stem! */}
      {[0, 1.57, 3.14, 4.71].map((ang, i) => (
        <group key={i} rotation={[0, ang + 0.3, 0]}>
          <mesh geometry={petalGeo} castShadow>
            <meshStandardMaterial
              color="#fde047"
              emissive="#ca8a04"
              emissiveIntensity={0.32}
              roughness={0.38}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Pale cream inner peel lining */}
          <mesh geometry={petalGeo} position={[0, -0.01, 0]} scale={[0.92, 0.96, 0.96]}>
            <meshStandardMaterial color="#fef9c3" roughness={0.55} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
      {/* Woody Brown Banana Stem Crown */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.048, 0.11, 8]} />
        <meshStandardMaterial color="#713f12" roughness={0.85} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.52, 0.68, 20]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.55} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
});

export const LureMesh = React.memo(function LureMesh({lure, isPaused}: {lure: RuntimeLure; isPaused: boolean}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const dishRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const pulse = 0.7 + ((t * 1.4) % 1.0) * 1.8;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (dishRef.current) {
      dishRef.current.rotation.y = t * 2.4;
      dishRef.current.position.y = 0.14 + Math.abs(Math.sin(t * 4.5)) * 0.14;
    }
  });
  return (
    <group position={[lure.x, 0, lure.z]}>
      {/* Luxury Porcelain Plate + Glossy Caramel Custard Pudding + Whipped Cream & Ruby Cherry! */}
      <group ref={dishRef} position={[0, 0.14, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.28, 0.06, 18]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.014, 6, 20]} />
          <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Custard Pudding Body */}
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.19, 0.26, 0.24, 16]} />
          <meshStandardMaterial color="#fde047" emissive="#ca8a04" emissiveIntensity={0.25} roughness={0.25} />
        </mesh>
        {/* Glossy Dark Caramel Glaze Cap */}
        <mesh position={[0, 0.265, 0]}>
          <cylinderGeometry args={[0.195, 0.205, 0.07, 16]} />
          <meshStandardMaterial color="#78350f" roughness={0.18} />
        </mesh>
        {/* Whipped Cream Swirl & Bright Cherry on Top */}
        <mesh position={[0, 0.33, 0]}>
          <coneGeometry args={[0.085, 0.1, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.39, 0]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#e11d48" emissive="#be123c" emissiveIntensity={0.45} roughness={0.2} />
        </mesh>
      </group>
      <mesh ref={ringRef} position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1.05, 24]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.6} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
});

export const PaperPlaneMesh = React.memo(function PaperPlaneMesh({
  plane,
  registerPlaneRef,
}: {
  plane: RuntimePaperPlane;
  registerPlaneRef: (id: number, g: THREE.Group | null) => void;
}) {
  const grpRef = useRef<THREE.Group>(null);
  useEffect(() => {
    registerPlaneRef(plane.id, grpRef.current);
    return () => registerPlaneRef(plane.id, null);
  }, [plane.id, registerPlaneRef]);
  return (
    <group ref={grpRef} position={[plane.x, 1.38, plane.z]} rotation={[0, plane.rotY, 0]}>
      {/* True Sculpted Folded Origami Delta-Wing Paper Love Jet! */}
      {/* Left Angled Wing */}
      <mesh position={[-0.14, 0.02, 0.04]} rotation={[0, 0.34, 0.22]} castShadow>
        <boxGeometry args={[0.28, 0.012, 0.72]} />
        <meshStandardMaterial color="#fdf2f8" emissive="#f472b6" emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      {/* Right Angled Wing */}
      <mesh position={[0.14, 0.02, 0.04]} rotation={[0, -0.34, -0.22]} castShadow>
        <boxGeometry args={[0.28, 0.012, 0.72]} />
        <meshStandardMaterial color="#fdf2f8" emissive="#f472b6" emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      {/* Central Folded Keel Spine */}
      <mesh position={[0, -0.06, 0.04]} castShadow>
        <boxGeometry args={[0.02, 0.14, 0.74]} />
        <meshStandardMaterial color="#fbcfe8" roughness={0.4} />
      </mesh>
      {/* Pointed Nose Tip & Crimson Heart Seal */}
      <mesh position={[0, 0.01, -0.34]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.06, 0.18, 4]} />
        <meshStandardMaterial color="#ffffff" emissive="#f472b6" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0, 0.055, 0.06]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshBasicMaterial color="#f43f5e" />
      </mesh>
    </group>
  );
});

export const FirecrackerMesh = React.memo(function FirecrackerMesh({cracker, isPaused}: {cracker: RuntimeFirecracker; isPaused: boolean}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const sparkRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (ringRef.current) {
      const s = 0.8 + ((t * 3.0) % 1.0) * 1.8;
      ringRef.current.scale.set(s, s, 1);
    }
    if (sparkRef.current) {
      sparkRef.current.scale.setScalar(0.8 + Math.sin(t * 32) * 0.48);
      sparkRef.current.rotation.y = t * 14;
    }
  });
  return (
    <group position={[cracker.x, 0.22, cracker.z]}>
      {/* Bundled Triple Red Firecracker Sticks Tied with Gold Bands + Curved Fuse! */}
      <group rotation={[0, 0, 0.28]}>
        {[
          [-0.07, 0, 0.04],
          [0.07, 0, 0.04],
          [0, 0, -0.06],
        ].map(([fx, fy, fz], i) => (
          <mesh key={i} position={[fx, fy, fz]} castShadow>
            <cylinderGeometry args={[0.062, 0.062, 0.44, 12]} />
            <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.45} roughness={0.4} />
          </mesh>
        ))}
        {/* Gold Binding Cord Bands */}
        {[-0.1, 0.1].map((by, i) => (
          <mesh key={i} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.135, 0.018, 6, 16]} />
            <meshStandardMaterial color="#facc15" metalness={0.8} roughness={0.25} />
          </mesh>
        ))}
        {/* Fuse Wick & Sizzling Spark */}
        <mesh position={[0, 0.28, 0]} rotation={[0.3, 0, -0.35]}>
          <cylinderGeometry args={[0.012, 0.014, 0.16, 6]} />
          <meshStandardMaterial color="#fde68a" roughness={0.9} />
        </mesh>
        <mesh ref={sparkRef} position={[0.06, 0.36, 0.04]}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      </group>
      <mesh ref={ringRef} position={[0, -0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.92, 22]} />
        <meshBasicMaterial color="#facc15" transparent opacity={0.75} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
});

export const WhoopeeTrapMesh = React.memo(function WhoopeeTrapMesh({trap}: {trap: RuntimeWhoopeeTrap}) {
  return (
    <group position={[trap.x, 0.05, trap.z]}>
      <mesh>
        <cylinderGeometry args={[0.42, 0.48, 0.1, 16]} />
        <meshStandardMaterial color="#f43f5e" emissive="#e11d48" emissiveIntensity={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.04, 0.44]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 0.24, 8]} />
        <meshStandardMaterial color="#fb7185" />
      </mesh>
    </group>
  );
});

export const DiscoBallMesh = React.memo(function DiscoBallMesh({ball, isPaused}: {ball: RuntimeDiscoBall; isPaused: boolean}) {
  const spinRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused || !spinRef.current) return;
    spinRef.current.rotation.y = clock.getElapsedTime() * 3.8;
  });
  return (
    <group position={[ball.x, 0, ball.z]}>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.4, 32]} />
        <meshBasicMaterial color="#c084fc" transparent opacity={0.42} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={spinRef} position={[0, 2.3, 0]}>
        <mesh castShadow>
          <icosahedronGeometry args={[0.45, 1]} />
          <meshStandardMaterial color="#f8fafc" emissive="#c084fc" emissiveIntensity={1.2} metalness={0.95} roughness={0.08} />
        </mesh>
        {[0, 1.57, 3.14, 4.71].map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 1.1, -0.5, Math.sin(a) * 1.1]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#fde047' : '#38bdf8'} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

export const BubbleZoneMesh = React.memo(function BubbleZoneMesh({zone, isPaused}: {zone: RuntimeBubbleZone; isPaused: boolean}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused || !groupRef.current) return;
    groupRef.current.rotation.y = clock.getElapsedTime() * 1.4;
  });
  return (
    <group position={[zone.x, 0, zone.z]}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.38, 0.48, 12]} />
        <meshStandardMaterial color="#ec4899" emissive="#f472b6" emissiveIntensity={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.75, 3.15, 28]} />
        <meshBasicMaterial color="#f472b6" transparent opacity={0.48} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <group ref={groupRef}>
        {[
          [0.9, 1.1, 0.4, 0.28],
          [-1.0, 1.5, -0.5, 0.34],
          [0.4, 1.85, -1.1, 0.24],
          [-0.6, 0.9, 1.1, 0.3],
          [1.2, 1.4, -0.8, 0.22],
        ].map(([bx, by, bz, br], i) => (
          <mesh key={i} position={[bx, by, bz]}>
            <sphereGeometry args={[br, 10, 10]} />
            <meshStandardMaterial color="#fbcfe8" emissive="#f472b6" emissiveIntensity={0.85} transparent opacity={0.68} roughness={0.1} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

export const SmokeCloudMesh = React.memo(function SmokeCloudMesh({cloud, isPaused}: {cloud: RuntimeSmokeCloud; isPaused: boolean}) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (isPaused || !groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.rotation.y = t * 0.6;
    const s = 1 + Math.sin(t * 3 + cloud.id) * 0.08;
    groupRef.current.scale.set(s, 1, s);
  });
  return (
    <group ref={groupRef} position={[cloud.x, 0.9, cloud.z]}>
      {[
        [0, 0.2, 0, 1.5],
        [-1.1, -0.1, 0.7, 1.15],
        [1.1, -0.1, -0.6, 1.15],
        [0.4, 0.1, 1.0, 1.05],
      ].map(([cx, cy, cz, r], i) => (
        <mesh key={i} position={[cx, cy, cz]}>
          <sphereGeometry args={[r, 12, 10]} />
          <meshStandardMaterial color="#f472b6" emissive="#ec4899" emissiveIntensity={0.35} transparent opacity={0.42} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
});

export const LaserGateVisual = React.memo(function LaserGateVisual({
  spec,
  isBlackout,
  isPaused,
}: {
  spec: LaserGateSpec;
  isBlackout: boolean;
  isPaused: boolean;
}) {
  const beamRef = useRef<THREE.Group>(null);
  const dx = spec.x2 - spec.x1;
  const dz = spec.z2 - spec.z1;
  const length = Math.hypot(dx, dz);
  const midX = (spec.x1 + spec.x2) * 0.5;
  const midZ = (spec.z1 + spec.z2) * 0.5;
  const angle = Math.atan2(dx, dz);

  useFrame(({clock}) => {
    if (isPaused || !beamRef.current) return;
    const cyclePos = ((clock.getElapsedTime() + spec.phase) % spec.period) / spec.period;
    beamRef.current.visible = !isBlackout && cyclePos < 0.58;
  });

  return (
    <group>
      <mesh position={[spec.x1, 1.1, spec.z1]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 2.2, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[spec.x2, 1.1, spec.z2]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 2.2, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
      </mesh>
      <group ref={beamRef} position={[midX, 0, midZ]} rotation={[0, angle, 0]}>
        {[0.55, 1.1, 1.65].map((by, i) => (
          <mesh key={i} position={[0, by, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.045, length, 8]} />
            <meshBasicMaterial color="#ff1e56" transparent opacity={0.88} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

export const WaxPoolMesh = React.memo(function WaxPoolMesh({wax, isPaused}: {wax: RuntimeWaxPool; isPaused: boolean}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused || !ref.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 4 + wax.id) * 0.04;
    ref.current.scale.set(s, s, 1);
  });
  return (
    <mesh ref={ref} position={[wax.x, 0.045, wax.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[2.75, 28]} />
      <meshStandardMaterial
        color="#67e8f9"
        emissive="#06b6d4"
        emissiveIntensity={0.45}
        roughness={0.08}
        metalness={0.7}
        transparent
        opacity={0.58}
        depthWrite={false}
      />
    </mesh>
  );
});

/**
 * High-Detail Quadcopter Cinema Press Drone + Reinforced Parachute Air-Drop Supply Crate!
 */
export const PressDroneSupplyMesh = React.memo(function PressDroneSupplyMesh({
  drop,
  droneGroupRef,
  crateGroupRef,
  showWorldLabels,
  isPaused,
  lang,
}: {
  drop: RuntimeDroneDrop;
  droneGroupRef: React.RefObject<THREE.Group | null>;
  crateGroupRef: React.RefObject<THREE.Group | null>;
  showWorldLabels: boolean;
  isPaused: boolean;
  lang: Lang;
}) {
  const propRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < 4; i++) {
      const p = propRefs.current[i];
      if (!p) continue;
      p.rotation.y = t * (i % 2 === 0 ? 32 : -32);
    }
  });
  if (!drop.active) return null;

  const armCoords: Array<[number, number, number]> = [
    [-0.78, -0.78, -Math.PI / 4],
    [0.78, -0.78, Math.PI / 4],
    [-0.78, 0.78, Math.PI / 4],
    [0.78, 0.78, -Math.PI / 4],
  ];

  return (
    <group>
      {drop.phase !== 'landed' && (
        <group ref={droneGroupRef} position={[drop.droneX, 6.2, drop.droneZ]}>
          {/* Sculpted Carbon-Fiber & Press-Gold Central Drone Chassis */}
          <mesh scale={[1.15, 0.45, 1.35]} castShadow>
            <sphereGeometry args={[0.42, 16, 12]} />
            <meshStandardMaterial color="#18181b" metalness={0.62} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.14, 0]} scale={[1.05, 0.32, 1.18]} castShadow>
            <sphereGeometry args={[0.36, 14, 10]} />
            <meshStandardMaterial color="#facc15" metalness={0.48} roughness={0.28} />
          </mesh>
          {/* Ventral 2-Axis Press Gimbal Camera Pod */}
          <group position={[0, -0.26, -0.18]}>
            <mesh>
              <cylinderGeometry args={[0.08, 0.08, 0.12, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.1, -0.02]} castShadow>
              <sphereGeometry args={[0.14, 12, 10]} />
              <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.1, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.06, 12]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.9} metalness={0.85} />
            </mesh>
          </group>
          {/* Twin Curved Carbon-Fiber Landing Skids */}
          {[-0.36, 0.36].map((sx, i) => (
            <group key={i} position={[sx, -0.34, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.05, 0.05, 0.92]} />
                <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
              </mesh>
              {[-0.24, 0.24].map((sz, j) => (
                <mesh key={j} position={[0, 0.14, sz]} rotation={[0, 0, sx > 0 ? -0.22 : 0.22]}>
                  <cylinderGeometry args={[0.022, 0.022, 0.3, 6]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} />
                </mesh>
              ))}
            </group>
          ))}
          {/* 4 Diagonal Carbon Rotor Arms, Protective Shrouds, Nav LEDs & Spinning Propellers! */}
          {armCoords.map(([ax, az, rot], i) => (
            <group key={i}>
              <mesh position={[ax * 0.52, 0.04, az * 0.52]} rotation={[0, rot, 0]} castShadow>
                <boxGeometry args={[0.1, 0.07, 1.05]} />
                <meshStandardMaterial color="#334155" metalness={0.68} roughness={0.35} />
              </mesh>
              <group position={[ax, 0.08, az]}>
                {/* Brushless Motor Housing */}
                <mesh castShadow>
                  <cylinderGeometry args={[0.095, 0.11, 0.14, 12]} />
                  <meshStandardMaterial color="#eab308" metalness={0.82} roughness={0.24} />
                </mesh>
                {/* Protective Circular Rotor Shroud Ring */}
                <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.42, 0.026, 8, 22]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
                </mesh>
                {/* Port Red / Starboard Green Aviation Navigation LED */}
                <mesh position={[0, -0.08, 0]}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshBasicMaterial color={ax < 0 ? '#ef4444' : '#22c55e'} />
                </mesh>
                {/* Independently Spinning Twin-Blade Propeller + Motion Blur Disc */}
                <group
                  ref={(el) => {
                    propRefs.current[i] = el;
                  }}
                  position={[0, 0.09, 0]}>
                  <mesh>
                    <boxGeometry args={[0.74, 0.018, 0.075]} />
                    <meshStandardMaterial color="#e2e8f0" metalness={0.5} />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.37, 18]} />
                    <meshBasicMaterial color="#38bdf8" transparent opacity={0.22} side={THREE.DoubleSide} depthWrite={false} />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>
      )}
      {drop.phase !== 'flying' && (
        <group ref={crateGroupRef} position={[drop.crateX, drop.crateY, drop.crateZ]}>
          {/* Grounded crate contact shadow */}
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.15, 1.15]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
          </mesh>
          {/* Ribbed Air-Drop Luxury Press Supply Container */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.84, 0.84, 0.84]} />
            <meshStandardMaterial color="#be185d" emissive="#9d174d" emissiveIntensity={0.38} roughness={0.34} metalness={0.22} />
          </mesh>
          {/* Armored Dark Corner Frame Bumpers */}
          {[-0.4, 0.4].map((cx, ci) =>
            [-0.4, 0.4].map((cz, cj) => (
              <mesh key={`${ci}_${cj}`} position={[cx, 0.44, cz]}>
                <boxGeometry args={[0.12, 0.88, 0.12]} />
                <meshStandardMaterial color="#18181b" metalness={0.75} roughness={0.3} />
              </mesh>
            )),
          )}
          {/* Gold Reinforced Cross Straps & Top Brass Latches */}
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.9, 0.14, 0.9]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.42} metalness={0.75} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.88, 0]} castShadow>
            <boxGeometry args={[0.88, 0.08, 0.88]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.32} />
          </mesh>
          {/* Multi-Cord Parachute Canopy while descending! */}
          {drop.phase === 'falling' && (
            <group position={[0, 0.9, 0]}>
              {[
                [-0.35, -0.35],
                [0.35, -0.35],
                [-0.35, 0.35],
                [0.35, 0.35],
              ].map(([rx, rz], ci) => (
                <mesh
                  key={ci}
                  position={[rx * 1.15, 0.52, rz * 1.15]}
                  rotation={[rz * 0.55, 0, -rx * 0.55]}>
                  <cylinderGeometry args={[0.014, 0.014, 1.05, 6]} />
                  <meshStandardMaterial color="#f8fafc" />
                </mesh>
              ))}
              <mesh position={[0, 0.92, 0]} castShadow>
                <sphereGeometry args={[1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#fef08a" roughness={0.55} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.05, 0.045, 8, 22]} />
                <meshStandardMaterial color="#e11d48" />
              </mesh>
            </group>
          )}
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.8, 1.05, 24]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.8} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {showWorldLabels && drop.phase === 'landed' && (
            <Html position={[0, 1.45, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 border border-white text-[9px] font-black whitespace-nowrap shadow animate-bounce pointer-events-none select-none">
                {lang === 'en' ? '🎁 DRONE SUPPLY!' : '🎁 怪盗ドローン補給箱!'}
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
});

export const SecretSwitchPad = React.memo(function SecretSwitchPad({
  position,
  open,
  showWorldLabels,
  isPaused,
  lang,
}: {
  position: [number, number];
  open: boolean;
  showWorldLabels: boolean;
  isPaused: boolean;
  lang: Lang;
}) {
  const starRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused || !starRef.current) return;
    starRef.current.rotation.y = clock.getElapsedTime() * 2.4;
  });
  return (
    <group position={[position[0], 0, position[1]]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.18, 0.12, 20]} />
        <meshStandardMaterial
          color={open ? '#10b981' : '#f43f5e'}
          emissive={open ? '#34d399' : '#e11d48'}
          emissiveIntensity={0.85}
        />
      </mesh>
      <mesh ref={starRef} position={[0, 0.22, 0]}>
        <octahedronGeometry args={[0.28, 0]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={1.1} />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 1.15, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              open
                ? 'bg-emerald-500 text-stone-950 border-white'
                : 'bg-rose-950/90 text-amber-200 border-amber-400'
            }`}>
            {open
              ? lang === 'en'
                ? '⭐ SECRET SHORTCUT OPEN!'
                : '⭐ 隠し扉＆レーザー解除中!'
              : lang === 'en'
                ? '⭐ STEP: SECRET SWITCH'
                : '⭐ 踏む:秘密スイッチ'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const HoloProjectorMesh = React.memo(function HoloProjectorMesh({
  holo,
  showWorldLabels,
  isPaused,
  lang,
}: {
  holo: RuntimeHolo;
  showWorldLabels: boolean;
  isPaused: boolean;
  lang: Lang;
}) {
  const cloneRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({clock}) => {
    if (isPaused) return;
    const t = clock.getElapsedTime();
    if (cloneRef.current) {
      cloneRef.current.rotation.y = holo.rotY + Math.sin(t * 4.5) * 0.65;
      cloneRef.current.position.y = 0.08 + Math.abs(Math.sin(t * 7)) * 0.16;
    }
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 6) * 0.12;
      ringRef.current.scale.set(s, s, 1);
    }
  });
  return (
    <group position={[holo.x, 0, holo.z]}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.45, 0.52, 0.12, 16]} />
        <meshStandardMaterial color="#0284c7" emissive="#38bdf8" emissiveIntensity={1.0} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.68, 0.88, 24]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      <group ref={cloneRef} position={[0, 0.08, 0]}>
        <mesh position={[0, 1.05, 0]}>
          <capsuleGeometry args={[0.26, 0.62, 4, 8]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0, 1.78, 0]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshBasicMaterial color="#67e8f9" transparent opacity={0.65} />
        </mesh>
        <mesh position={[-0.38, 1.48, 0]} rotation={[0, 0, 0.6]}>
          <boxGeometry args={[0.12, 0.5, 0.12]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.38, 1.48, 0]} rotation={[0, 0, -0.6]}>
          <boxGeometry args={[0.12, 0.5, 0.12]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.55} />
        </mesh>
      </group>
      {showWorldLabels && (
        <Html position={[0, 2.38, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-300 text-cyan-100 text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none">
            {lang === 'en' ? '🪞 HOLO DECOY (CAM+GUARD)' : '🪞 ホロ分身(カメラ＆看守陽動)'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const DecoyMannequinMesh = React.memo(function DecoyMannequinMesh({
  decoy,
  showWorldLabels,
  lang,
}: {
  decoy: RuntimeDecoy;
  showWorldLabels: boolean;
  lang: Lang;
}) {
  return (
    <group position={[decoy.x, 0, decoy.z]} rotation={[0, decoy.rotY, 0]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.12, 12]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 1.25, 8]} />
        <meshStandardMaterial color="#a16207" />
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.46, 4, 8]} />
        <meshStandardMaterial color="#fb923c" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow>
        <sphereGeometry args={[0.21, 12, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.75, 20]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
      {showWorldLabels && (
        <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-indigo-950/90 border border-sky-300 text-sky-100 text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none">
            {lang === 'en' ? '🧍 DECOY BAIT' : '🧍 偽マネキンおとり'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const FloorCardboardBox = React.memo(function FloorCardboardBox({
  position,
  near,
  visible,
  showWorldLabels,
  usingTouch,
  lang,
}: {
  position: [number, number];
  near: boolean;
  visible: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  lang: Lang;
}) {
  const boxTex = useMemo(() => getCardboardBoxTexture(), []);
  if (!visible) return null;
  return (
    <group position={[position[0], 0, position[1]]}>
      {/* Grounded contact shadow */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.32, 1.32]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      {/* Corrugated Cardboard Box with Shipping Barcode, Arrows & Handle Slots */}
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.06, 1.04, 1.06]} />
        <meshStandardMaterial
          map={boxTex ?? undefined}
          color={boxTex ? '#ffffff' : '#b47b44'}
          roughness={0.9}
        />
      </mesh>
      {/* Slightly ajar folded top flaps + Kraft packing tape */}
      <mesh position={[-0.26, 1.055, 0]} rotation={[0, 0, 0.06]} castShadow>
        <boxGeometry args={[0.52, 0.026, 1.06]} />
        <meshStandardMaterial color="#a6723e" roughness={0.9} />
      </mesh>
      <mesh position={[0.26, 1.055, 0]} rotation={[0, 0, -0.06]} castShadow>
        <boxGeometry args={[0.52, 0.026, 1.06]} />
        <meshStandardMaterial color="#b9834c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.072, 0]}>
        <boxGeometry args={[0.17, 0.015, 1.08]} />
        <meshStandardMaterial color="#fde68a" roughness={0.55} />
      </mesh>
      {near && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.84, 0.94, 24]} />
          <meshBasicMaterial
            color="#fde047"
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {showWorldLabels && near && (
        <Html position={[0, 1.48, 0]} center zIndexRange={[10, 0]}>
          <div
            className={`px-1.5 py-0.5 rounded border text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none ${
              near
                ? 'bg-amber-400 text-stone-950 border-white animate-bounce'
                : 'bg-stone-950/85 text-amber-200 border-amber-500/70'
            }`}>
            {near
              ? lang === 'en'
                ? usingTouch
                  ? '📦 WEAR BOX!'
                  : '[Space] 📦 WEAR BOX!'
                : usingTouch
                  ? '📦 ダンボールを被る!'
                  : '[Space] 📦 ダンボールを被る!'
              : lang === 'en'
                ? '📦 STEALTH BOX'
                : '📦 ダンボール箱'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const MealCartVisual = React.memo(function MealCartVisual({
  cartGroupRef,
  initialPos,
  showWorldLabels,
  lang,
}: {
  cartGroupRef: React.RefObject<THREE.Group | null>;
  initialPos: [number, number];
  showWorldLabels: boolean;
  lang: Lang;
}) {
  return (
    <group ref={cartGroupRef} position={[initialPos[0], 0, initialPos[1]]}>
      {/* Grounded cart contact shadow */}
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.18, 1.38]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
      </mesh>
      {[
        [-0.78, 0.14, -0.45],
        [0.78, 0.14, -0.45],
        [-0.78, 0.14, 0.45],
        [0.78, 0.14, 0.45],
      ].map(([wx, wy, wz], idx) => (
        <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.08, 10]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.1, 1.15]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.12, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.32} roughness={0.52} />
      </mesh>
      {[
        [-0.86, 0.78, -0.5],
        [0.86, 0.78, -0.5],
        [-0.86, 0.78, 0.5],
        [0.86, 0.78, 0.5],
      ].map(([sx, sy, sz], idx) => (
        <mesh key={idx} position={[sx, sy, sz]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 1.0, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}
      {/* Brushed Stainless Perimeter Guard Rails on Upper Deck */}
      {[-0.58, 0.58].map((gz, i) => (
        <mesh key={i} position={[0, 1.24, gz]}>
          <boxGeometry args={[1.92, 0.045, 0.045]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}
      {/* Polished Silver Serving Cloche Dome with Rim Platter & Brass Finial Knob */}
      <group position={[-0.36, 1.2, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.38, 0.34, 0.04, 18]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.02, 0]} castShadow>
          <sphereGeometry args={[0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.85} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.36, 0]}>
          <sphereGeometry args={[0.055, 10, 8]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
        </mesh>
      </group>
      {/* Golden Soup Kettle + Handle + Porcelain Mug Stack */}
      <group position={[0.42, 1.2, -0.14]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.28, 16]} />
          <meshStandardMaterial color="#eab308" metalness={0.78} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 16]} />
          <meshStandardMaterial color="#ca8a04" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#18181b" roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0.42, 1.27, 0.32]} castShadow>
        <cylinderGeometry args={[0.085, 0.075, 0.16, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} />
      </mesh>
      {/* Tubular Push-Bar Handle with Glowing Brass Grip */}
      <mesh position={[1.02, 1.26, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.042, 0.042, 1.12, 10]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[1.04, 1.33, 0]}>
        <boxGeometry args={[0.04, 0.04, 0.92]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.65} />
      </mesh>
      {showWorldLabels && false && (
        <Html position={[0, 1.9, 0]} center zIndexRange={[10, 0]}>
          <div className="px-1.5 py-0.5 rounded bg-slate-950/80 border border-slate-400/70 text-slate-200 text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none">
            {lang === 'en' ? '🛒 PUSH CART (COVER)' : '🛒 配膳ワゴン(押して隠密)'}
          </div>
        </Html>
      )}
    </group>
  );
});

export const SunLight = React.memo(function SunLight({
  isBlackout,
  castShadow = true,
}: {
  isBlackout: boolean;
  castShadow?: boolean;
}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const lastFocusRef = useRef<{x: number; z: number}>({x: 9999, z: 9999});
  const {camera} = useThree();

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    camera.getWorldDirection(sunForward);
    sunFocus
      .copy(camera.position)
      .addScaledVector(sunForward, FEEL_TUNING.sunFocusDistance);
    sunFocus.y = 0;
    // Only update shadow camera frustum when focus moves > 0.45m (cuts matrix churn & shadow shimmer!)
    const dx = sunFocus.x - lastFocusRef.current.x;
    const dz = sunFocus.z - lastFocusRef.current.z;
    if (dx * dx + dz * dz < 0.2) return;
    lastFocusRef.current.x = sunFocus.x;
    lastFocusRef.current.z = sunFocus.z;
    light.position.set(
      sunFocus.x + FEEL_TUNING.sunOffset[0],
      sunFocus.y + FEEL_TUNING.sunOffset[1],
      sunFocus.z + FEEL_TUNING.sunOffset[2],
    );
    light.target.position.copy(sunFocus);
    light.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={getConfig('sunIntensity')}
      color={isBlackout ? '#d8b4fe' : getConfig('sunColor')}
      castShadow={castShadow}
      shadow-mapSize={[512, 512]}
      shadow-camera-near={0.5}
      shadow-camera-far={72}
      shadow-camera-left={-FEEL_TUNING.sunShadowExtent}
      shadow-camera-right={FEEL_TUNING.sunShadowExtent}
      shadow-camera-top={FEEL_TUNING.sunShadowExtent}
      shadow-camera-bottom={-FEEL_TUNING.sunShadowExtent}
      shadow-bias={-0.0008}
      shadow-normalBias={0.03}
    />
  );
});
