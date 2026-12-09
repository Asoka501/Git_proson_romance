/**
 * Milestone 1 / Sprint 1.3c — High-Detail Vertex-Sculpted Anatomy & Real-Time Cloth Physics Character.
 *
 * - Asymmetric vertex-sculpted head (eye hollows, brow, cheekbones, jawline), curved nose,
 *   sculpted torso (clavicles, bust/pectorals, shoulder blades, spine), sculpted limbs (bicep,
 *   flat wrist, quadriceps, patella kneecap, gastrocnemius calf), sculpted palm+finger hands,
 *   and sculpted arch-cut footwear resting strictly at Y = 0.
 * - Real-time zero-allocation spring-damper cloth rig:
 *     * 10-panel articulated pleated skirt (thigh push-out, centrifugal flare, traveling wind waves)
 *     * 4-panel split flowing coat-tails with contrast inner lining
 *     * 2-segment chained silk necktie / scarf / waist ribbon
 *     * 5-strand curved TubeGeometry hair locks with independent inertia
 * - Natural matte woven cloth vs. warm matte skin vs. polished leather/brass material calibration
 *   (ZERO plastic clearcoat on fabric!).
 *
 * Orientation: Strictly authored facing -Z (face, eyes, buttons, toes at -Z).
 */
import {useFrame} from '@react-three/fiber';
import type {MutableRefObject} from 'react';
import {forwardRef, useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  getCharacterGeometryBank,
  type BodyType,
} from '../engine/characterGeometries';
import {
  CACHE_KEY_CLOTH_FLOW,
  CACHE_KEY_HAIR_SILK,
  CACHE_KEY_SKIN_RIM,
  makeBeautySkinRimOnBeforeCompile,
  makeFlowingClothOnBeforeCompile,
  makeSilkyHairOnBeforeCompile,
  updateCharacterShaderUniforms,
} from '../engine/characterShaders';
import {
  getFabricRoughnessMap,
  getFaceTexture,
  getHairStrandTexture,
  getLimbNormalMap,
  getSkirtNormalMap,
  getSkirtPanelTexture,
  getStockingLegTexture,
  getTorsoNormalMap,
  getTorsoTexture,
  type RareCosplayId,
} from '../engine/characterTextures';
import {
  COAT_PANEL_COUNT,
  createCharacterClothState,
  SKIRT_PANEL_COUNT,
  stepCharacterCloth,
} from '../engine/clothSim';
import {
  getBrowAnchorPos,
  getEyebrowTexture,
  getEyeIrisTexture,
  getEyelidCurtainTexture,
  getEyeScleraTexture,
  getEyeSparkleOverlayTexture,
  getFacialGeometryBank,
  getMouthAnchorPos,
  getMouthExpressionTexture,
  type LipArchetype,
  MORPH_BROW_ANGRY,
  MORPH_BROW_SAD,
  MORPH_CHEEK_PUFF,
  MORPH_OPEN_MOUTH,
  MORPH_SMILE,
} from '../engine/facialRig';
import {FEEL_TUNING} from '../engine/feelTuning';
import {
  CraftedRoseProp,
  DetailedPressCamera,
  getSculptedBananaGeometry,
} from '../engine/propAssets';
import type {NpcReactionKind, PlayerLocomotionRig} from '../engine/simTypes';
import {
  BONE_ARM_L,
  BONE_ARM_R,
  BONE_FORE_L,
  BONE_FORE_R,
  BONE_HEAD,
  BONE_LEG_L,
  BONE_LEG_R,
  BONE_NECK,
  BONE_PELVIS,
  BONE_SHIN_L,
  BONE_SHIN_R,
  BONE_TORSO,
  createHumanoidSkeleton,
  getUnifiedSkinnedBodyGeometry,
  MAT_CALF,
  MAT_PELVIS,
  MAT_SKIN,
  MAT_SLEEVE,
  MAT_THIGH,
  MAT_TORSO,
} from '../engine/skinnedBodyBuilder';

const DEFAULT_POSITION: [number, number, number] = [0, 0, 0];
const DEFAULT_ROTATION: [number, number, number] = [0, 0, 0];
const TORSO_NORMAL_SCALE = new THREE.Vector2(0.38, 0.38);
const SKIRT_NORMAL_SCALE = new THREE.Vector2(0.62, 0.62);
const LIMB_NORMAL_SCALE = new THREE.Vector2(0.32, 0.32);

// Module-scoped zero-GC scratch math for 3D eye-gaze tracking
const _gazeInvMat = new THREE.Matrix4();
const _gazeLocalPos = new THREE.Vector3();
const EYE_BASE_THETA = 0.382;
const BROW_ANCHOR_L = getBrowAnchorPos(-1);
const BROW_ANCHOR_R = getBrowAnchorPos(1);
const MOUTH_ANCHOR = getMouthAnchorPos();

const SKIRT_PANEL_ANGLES: number[] = Array.from(
  {length: SKIRT_PANEL_COUNT},
  (_, i) => (i / SKIRT_PANEL_COUNT) * Math.PI * 2,
);

// 4-panel split flowing coat-tail anchors around waist (+Z = back, +/-X = sides)
const COAT_PANEL_LAYOUT: Array<{
  phi: number;
  x: number;
  z: number;
  widthScale: number;
  lenScale: number;
}> = [
  {phi: -0.34, x: -0.095, z: 0.145, widthScale: 1.05, lenScale: 1.02},
  {phi: 0.34, x: 0.095, z: 0.145, widthScale: 1.05, lenScale: 1.02},
  {phi: -1.16, x: -0.175, z: 0.055, widthScale: 0.88, lenScale: 0.92},
  {phi: 1.16, x: 0.175, z: 0.055, widthScale: 0.88, lenScale: 0.92},
];

export type CharacterStyle =
  | 'player'
  | 'guard'
  | 'warden'
  | 'director'
  | 'boss'
  | 'ally'
  | 'vip'
  | 'suit';

export type EyewearId = 'none' | 'sunglasses' | 'aviator' | 'glasses';

export type CharacterExpression =
  | 'normal'
  | 'sneak'
  | 'charmed'
  | 'alert'
  | 'stunned'
  | 'happy';

export type HairStyleId =
  | 'spiky'
  | 'short_neat'
  | 'slick_back'
  | 'long_wave'
  | 'ponytail'
  | 'twin_tails'
  | 'braid_crown'
  | 'hime_cut'
  | 'side_braid'
  | 'wavy_half_up'
  | 'layered_wolf'
  | 'glam_updo'
  | 'bob_cut'
  | 'pompadour';

export type HeadgearId =
  | 'none'
  | 'guard_cap'
  | 'warden_cap'
  | 'director_cap'
  | 'boss_headband'
  | 'beret'
  | 'tiara'
  | 'floral_crown'
  | 'top_hat'
  | 'chef_toque'
  | 'detective_cap'
  | 'inspector_cap'
  | 'vip_top_hat'
  | 'reporter_fedora'
  | 'paparazzi_cap'
  | 'headphones'
  | 'visor';

export type HeldPropId =
  | 'none'
  | 'baton'
  | 'love'
  | 'extort'
  | 'bribe_deal'
  | 'gossip'
  | 'promo'
  | 'fan_mail'
  | 'breakup'
  | 'rose'
  | 'banana'
  | 'camera'
  | 'snack'
  | 'smoke'
  | 'firecracker'
  | 'megaphone';

function damp(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export interface HumanoidCharacterProps {
  position?: [number, number, number];
  rotation?: [number, number, number];
  state?: 'idle' | 'walk' | 'run' | 'action';
  toolType?: 'none' | 'pickaxe' | 'sword';
  heldProp?: HeldPropId;
  firstPersonMode?: boolean;
  skinColor?: string;
  clothesColor?: string;
  pantsColor?: string;
  hairColor?: string;
  characterStyle?: CharacterStyle;
  bodyType?: BodyType;
  hairStyle?: HairStyleId;
  headgear?: HeadgearId;
  headgearColor?: string;
  eyewear?: EyewearId;
  hatDetached?: boolean;
  skirtFlutter?: boolean;
  windGust?: number;
  galaDance?: boolean;
  hitStagger?: boolean;
  knockedDown?: boolean;
  knockdownVariant?: number;
  reactionKind?: NpcReactionKind;
  /** Progressive battle-wear visual damage (0 = clean, 1 = scuffed/band-aid, 2 = tattered/patched) */
  damageTier?: 0 | 1 | 2;
  /** Sleeveless / rolled-sleeve / off-duty styling (used by charmed/disheveled guards & stage outfits!) */
  bareArms?: boolean;
  /** Dramatic 3D Game Over Defeat Pattern: Arrest / Angel Ascension / Despair "orz" */
  defeatKind?: 'none' | 'arrest' | 'angel' | 'despair';
  arrested?: boolean;
  cosplay?: RareCosplayId;
  wearSkirt?: boolean;
  expression?: CharacterExpression;
  showContactShadow?: boolean;
  castShadow?: boolean;
  /** Optional 60Hz zero-allocation locomotion rig (used by the Player for exact phase-locked animations). */
  locomotionRef?: MutableRefObject<PlayerLocomotionRig>;
  /** Optional 3D world-space target for live eye-gaze tracking (e.g., player face for NPCs; defaults to camera). */
  gazeTargetRef?: MutableRefObject<THREE.Vector3>;
}

const DEFAULT_HAIR_BY_STYLE: Record<CharacterStyle, string> = {
  player: '#1e1b2e',
  guard: '#27272a',
  warden: '#3b0764',
  director: '#7c2d12',
  boss: '#18181b',
  ally: '#451a03',
  vip: '#64748b',
  suit: '#0f172a',
};

const DEFAULT_BODY_BY_STYLE: Record<CharacterStyle, BodyType> = {
  player: 'athletic',
  guard: 'athletic',
  warden: 'feminine',
  director: 'feminine',
  boss: 'broad',
  ally: 'athletic',
  vip: 'athletic',
  suit: 'athletic',
};

const DEFAULT_HAIRSTYLE_BY_STYLE: Record<CharacterStyle, HairStyleId> = {
  player: 'spiky',
  guard: 'short_neat',
  warden: 'ponytail',
  director: 'glam_updo',
  boss: 'pompadour',
  ally: 'bob_cut',
  vip: 'slick_back',
  suit: 'slick_back',
};

export const HumanoidCharacter = forwardRef<
  THREE.Group,
  HumanoidCharacterProps
>(function HumanoidCharacter(
  {
    position = DEFAULT_POSITION,
    rotation = DEFAULT_ROTATION,
    state = 'idle',
    toolType = 'none',
    heldProp = 'none',
    firstPersonMode = false,
    skinColor = '#fcd5b5',
    clothesColor = '#3b82f6',
    pantsColor = '#1e3a8a',
    hairColor,
    characterStyle = 'player',
    bodyType,
    hairStyle,
    headgear = 'none',
    headgearColor,
    eyewear = 'none',
    hatDetached = false,
    skirtFlutter = false,
    windGust = 0,
    galaDance = false,
    hitStagger = false,
    knockedDown = false,
    knockdownVariant = 0,
    reactionKind = 'none',
    damageTier = 0,
    bareArms = false,
    defeatKind = 'none',
    arrested = false,
    cosplay = 'none',
    wearSkirt,
    expression = 'normal',
    showContactShadow = true,
    castShadow = true,
    locomotionRef,
    gazeTargetRef,
  }: HumanoidCharacterProps,
  ref,
) {
  const bank = useMemo(() => getCharacterGeometryBank(), []);
  const facialBank = useMemo(() => getFacialGeometryBank(), []);
  const roughMap = useMemo(() => getFabricRoughnessMap(), []);
  const resolvedBody: BodyType =
    bodyType ?? DEFAULT_BODY_BY_STYLE[characterStyle];
  const isFeminine = resolvedBody === 'feminine';
  const isBroad = resolvedBody === 'broad';
  // Cycle 81 & 83: Exact matching curved facial patch set (feminine vs. masculine!)
  const faceSet = isFeminine ? facialBank.feminine : facialBank.masculine;
  const resolvedHair = hairColor ?? DEFAULT_HAIR_BY_STYLE[characterStyle];
  const resolvedHairStyle: HairStyleId =
    hairStyle ??
    (isFeminine && characterStyle !== 'director' && characterStyle !== 'warden'
      ? 'long_wave'
      : DEFAULT_HAIRSTYLE_BY_STYLE[characterStyle]);
  const isRareCosplay = cosplay !== 'none';
  const hasSkirt =
    cosplay === 'starlight_leotard' || cosplay === 'idol_stage'
      ? true
      : cosplay === 'phantom_gala'
        ? isFeminine
        : wearSkirt !== undefined
          ? wearSkirt
          : isFeminine &&
            (characterStyle === 'director' ||
              characterStyle === 'warden' ||
              characterStyle === 'ally');
  const activeDefeat: 'none' | 'arrest' | 'angel' | 'despair' =
    defeatKind !== 'none' ? defeatKind : arrested ? 'arrest' : 'none';
  const isAngel = activeDefeat === 'angel';
  const hasCoatTails =
    damageTier < 2 &&
    (characterStyle === 'director' ||
      characterStyle === 'ally' ||
      characterStyle === 'vip' ||
      characterStyle === 'suit' ||
      characterStyle === 'boss');

  const bodyGeo = bank.bodies[resolvedBody];
  const shoulderX = isFeminine ? 0.186 : isBroad ? 0.305 : 0.252;
  const hipX = isFeminine ? 0.11 : isBroad ? 0.155 : 0.13;

  // Articulated Skeleton Refs
  const pelvisRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const hatMountRef = useRef<THREE.Group>(null);
  // P0 Real-Time Facial Morph & 3D Eye-Gaze Tracking Refs
  const headMeshRef = useRef<THREE.Mesh>(null);
  const headMorphInfluences = useMemo(() => [0, 0, 0, 0, 0], []);
  const irisLRef = useRef<THREE.Group>(null);
  const irisRRef = useRef<THREE.Group>(null);
  const irisSpecLRef = useRef<THREE.Group>(null);
  const irisSpecRRef = useRef<THREE.Group>(null);
  const eyelidLRef = useRef<THREE.Group>(null);
  const eyelidRRef = useRef<THREE.Group>(null);
  const browLRef = useRef<THREE.Group>(null);
  const browRRef = useRef<THREE.Group>(null);
  const mouthRef = useRef<THREE.Group>(null);
  const gazeStateRef = useRef({
    yaw: 0,
    pitch: 0,
    headYaw: 0,
    headPitch: 0,
    lidClose: 0.08,
  });
  const organzaTrainRef = useRef<THREE.Group>(null);
  const charmAuraRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);

  // Real-Time Multi-Panel Cloth & Hair Refs (Zero per-frame allocation!)
  const clothStateRef = useRef(createCharacterClothState());
  const skirtPanelRefs = useRef<Array<THREE.Group | null>>(
    Array.from({length: SKIRT_PANEL_COUNT}, () => null),
  );
  const coatPanelRefs = useRef<Array<THREE.Group | null>>(
    Array.from({length: COAT_PANEL_COUNT}, () => null),
  );
  const tieUpperRef = useRef<THREE.Group>(null);
  const tieLowerRef = useRef<THREE.Group>(null);
  const hairBackRefs = useRef<Array<THREE.Group | null>>([null, null, null]);
  const hairSideRefs = useRef<Array<THREE.Group | null>>([null, null]);
  const earringRefs = useRef<Array<THREE.Group | null>>([null, null]);
  const ahogeRef = useRef<THREE.Group>(null);
  const bowTailRefs = useRef<Array<THREE.Group | null>>([null, null]);
  const angelWingLRef = useRef<THREE.Group>(null);
  const angelWingRRef = useRef<THREE.Group>(null);
  const angelHaloRef = useRef<THREE.Mesh>(null);

  const torsoTex = useMemo(
    () =>
      getTorsoTexture(
        characterStyle,
        clothesColor,
        isFeminine,
        cosplay,
        damageTier,
      ),
    [characterStyle, clothesColor, isFeminine, cosplay, damageTier],
  );
  const npcPhaseRef = useRef(Math.random() * Math.PI * 2);
  const blinkSeedRef = useRef(Math.random() * 4.5);

  const colors = useMemo(() => {
    const baseCol = new THREE.Color(clothesColor);
    const darkTrim = baseCol.clone().multiplyScalar(0.58).getStyle();
    const lightTrim = baseCol
      .clone()
      .lerp(new THREE.Color('#ffffff'), 0.45)
      .getStyle();
    const pantsDark = new THREE.Color(pantsColor)
      .multiplyScalar(0.58)
      .getStyle();
    const hairHighlight = new THREE.Color(resolvedHair)
      .lerp(new THREE.Color('#ffffff'), 0.24)
      .getStyle();
    // Cycle 28: Radiant Jewel Iris, Couture Pearl-White Gloves & Refined Shoe Palette for Feminine Cast!
    const hairHsl = {h: 0, s: 0, l: 0};
    new THREE.Color(resolvedHair).getHSL(hairHsl);
    const harmonizedFemIris =
      characterStyle === 'director'
        ? '#e11d48' // crimson ruby
        : characterStyle === 'warden'
          ? '#9333ea' // royal amethyst
          : hairHsl.h > 0.72 || hairHsl.h < 0.08
            ? '#2563eb' // sakura/rose hair -> sparkling sapphire eyes!
            : hairHsl.h > 0.48 && hairHsl.h < 0.72
              ? '#f43f5e' // aqua/violet hair -> rose-quartz eyes!
              : hairHsl.h > 0.08 && hairHsl.h < 0.2
                ? '#0ea5e9' // champagne/honey blonde -> sky-aquamarine eyes!
                : '#10b981'; // dark/emerald hair -> luminous emerald eyes!
    const irisColor = isFeminine
      ? harmonizedFemIris
      : characterStyle === 'player'
        ? '#0ea5e9'
        : characterStyle === 'suit' || characterStyle === 'vip'
          ? '#d97706'
          : characterStyle === 'boss'
            ? '#dc2626'
            : characterStyle === 'ally'
              ? '#10b981'
              : '#2563eb';
    const lipColor =
      characterStyle === 'director'
        ? '#e11d48'
        : isFeminine
          ? '#f43f5e'
          : '#9a5a44';
    const gloveCol =
      isFeminine &&
      (characterStyle === 'director' ||
        characterStyle === 'warden' ||
        characterStyle === 'guard')
        ? '#fff5f8' // couture ivory-pearl uniform gloves for female officers!
        : characterStyle === 'director'
          ? '#f8fafc'
          : characterStyle === 'guard' || characterStyle === 'warden'
            ? '#1e293b'
            : skinColor;
    const shoeCol =
      characterStyle === 'player'
        ? '#e11d48'
        : characterStyle === 'director'
          ? '#881337'
          : isFeminine
            ? characterStyle === 'warden'
              ? '#4c1d95'
              : characterStyle === 'guard'
                ? '#1e3a8a'
                : '#9f1239'
            : characterStyle === 'boss'
              ? '#292524'
              : '#111827';
    const effectiveSleeveColor =
      bareArms || damageTier >= 2 || cosplay === 'starlight_leotard' || cosplay === 'idol_stage'
        ? skinColor
        : cosplay === 'phantom_gala'
          ? '#3b0764'
          : clothesColor;
    const effectiveSkirtColor =
      cosplay === 'starlight_leotard'
        ? '#f43f5e'
        : cosplay === 'idol_stage'
          ? '#ec4899'
          : cosplay === 'phantom_gala'
            ? '#4c1d95'
            : pantsColor;
    const effectiveGloveColor =
      cosplay === 'starlight_leotard' || cosplay === 'idol_stage'
        ? '#fdf2f8'
        : cosplay === 'phantom_gala'
          ? '#f8fafc'
          : gloveCol;
    const legSkinOrTights =
      cosplay === 'starlight_leotard'
        ? '#fce7f3'
        : cosplay === 'idol_stage'
          ? '#fff1f2'
          : hasSkirt
            ? characterStyle === 'director' || characterStyle === 'warden'
              ? '#2a2230'
              : skinColor
            : pantsColor;
    // Tailored opaque modesty athletic shorts/spats underneath fluttering pleated skirts
    const underShortsCol =
      cosplay === 'starlight_leotard'
        ? '#9d174d'
        : cosplay === 'idol_stage'
          ? '#db2777'
          : cosplay === 'phantom_gala'
            ? '#312e81'
            : '#1e1b2e';
    const neckRibbonCol =
      characterStyle === 'director'
        ? '#be123c'
        : characterStyle === 'warden'
          ? '#9f1239'
          : characterStyle === 'suit'
            ? '#b91c1c'
            : characterStyle === 'guard'
              ? '#0f172a'
              : characterStyle === 'player'
                ? '#f43f5e'
                : characterStyle === 'boss'
                  ? '#dc2626'
                  : characterStyle === 'vip'
                    ? '#ca8a04'
                    : lightTrim;
    const coatOuterCol =
      characterStyle === 'director'
        ? '#f8fafc'
        : characterStyle === 'boss'
          ? '#18181b'
          : darkTrim;
    const coatInnerCol =
      characterStyle === 'director'
        ? '#9f1239'
        : characterStyle === 'boss'
          ? '#b91c1c'
          : lightTrim;

    return {
      darkTrim,
      lightTrim,
      pantsDark,
      hairHighlight,
      irisColor,
      lipColor,
      gloveCol: effectiveGloveColor,
      sleeveCol: effectiveSleeveColor,
      skirtCol: effectiveSkirtColor,
      shoeCol: cosplay === 'starlight_leotard' ? '#be185d' : shoeCol,
      legSkinOrTights,
      underShortsCol,
      neckRibbonCol,
      coatOuterCol,
      coatInnerCol,
    };
  }, [
    bareArms,
    characterStyle,
    clothesColor,
    cosplay,
    damageTier,
    hasSkirt,
    isFeminine,
    pantsColor,
    resolvedHair,
    skinColor,
  ]);

  const skirtTex = useMemo(
    () =>
      hasSkirt
        ? getSkirtPanelTexture(
            colors.skirtCol,
            characterStyle === 'director' ? '#eab308' : colors.lightTrim,
            isRareCosplay,
          )
        : null,
    [hasSkirt, colors.skirtCol, colors.lightTrim, characterStyle, isRareCosplay],
  );
  // Cycle 17: High-Fashion Sheer Satin Over-the-Knee Thigh-High Stockings + Scalloped Lace Cuff!
  const stockingTex = useMemo(
    () =>
      isFeminine && hasSkirt
        ? getStockingLegTexture(
            colors.legSkinOrTights,
            skinColor,
            isRareCosplay ? '#fef08a' : '#fff1f2',
          )
        : null,
    [isFeminine, hasSkirt, colors.legSkinOrTights, skinColor, isRareCosplay],
  );
  const resolvedExpression: CharacterExpression =
    activeDefeat === 'angel'
      ? 'happy'
      : activeDefeat !== 'none'
        ? 'stunned'
        : expression;

  const faceTex = useMemo(
    () =>
      getFaceTexture(
        skinColor,
        resolvedHair,
        colors.irisColor,
        colors.lipColor,
        resolvedExpression,
        isFeminine,
        characterStyle,
        damageTier,
        true,
      ),
    [
      skinColor,
      resolvedHair,
      colors.irisColor,
      colors.lipColor,
      resolvedExpression,
      isFeminine,
      characterStyle,
      damageTier,
    ],
  );
  const scleraLTex = useMemo(
    () => getEyeScleraTexture(isFeminine, -1),
    [isFeminine],
  );
  const scleraRTex = useMemo(
    () => getEyeScleraTexture(isFeminine, 1),
    [isFeminine],
  );
  const irisMode: 'normal' | 'charmed' | 'alert' | 'stunned' =
    resolvedExpression === 'stunned'
      ? 'stunned'
      : resolvedExpression === 'charmed'
        ? 'charmed'
        : resolvedExpression === 'alert'
          ? 'alert'
          : 'normal';
  const irisTex = useMemo(
    () => getEyeIrisTexture(colors.irisColor, irisMode, isFeminine),
    [colors.irisColor, irisMode, isFeminine],
  );
  const irisSpecTex = useMemo(() => getEyeSparkleOverlayTexture(), []);
  const eyelidTex = useMemo(
    () =>
      getEyelidCurtainTexture(
        skinColor,
        isFeminine,
        resolvedExpression === 'happy',
      ),
    [skinColor, isFeminine, resolvedExpression],
  );
  const browTex = useMemo(
    () => getEyebrowTexture(resolvedHair, isFeminine),
    [resolvedHair, isFeminine],
  );
  // Cycle 72: Personality-bespoke lip archetypes (Glam / Sweet / Serene)!
  const lipArchetype: LipArchetype =
    characterStyle === 'director' || characterStyle === 'warden'
      ? 'glam'
      : resolvedHairStyle === 'twin_tails' ||
          resolvedHairStyle === 'ponytail' ||
          resolvedHairStyle === 'hime_cut' ||
          cosplay === 'idol_stage'
        ? 'sweet'
        : 'serene';
  const mouthTex = useMemo(
    () =>
      getMouthExpressionTexture(
        colors.lipColor,
        resolvedExpression,
        isFeminine,
        characterStyle,
        lipArchetype,
      ),
    [colors.lipColor, resolvedExpression, isFeminine, characterStyle, lipArchetype],
  );
  const torsoNormalMap = useMemo(
    () => getTorsoNormalMap(characterStyle, isFeminine),
    [characterStyle, isFeminine],
  );
  const skirtNormalMap = useMemo(() => getSkirtNormalMap(), []);
  const limbNormalMap = useMemo(() => getLimbNormalMap(), []);
  const hairTex = useMemo(
    () => getHairStrandTexture(resolvedHair),
    [resolvedHair],
  );

  // Memoized GPU Shader Callbacks (Zero-allocation, shared WebGL programs across all 30+ NPCs!)
  const skirtShaderCompile = useMemo(
    () =>
      makeFlowingClothOnBeforeCompile(
        0.028,
        5.6,
        isRareCosplay ? '#fef08a' : '#ffd6e7',
        0.26,
        0,
      ),
    [isRareCosplay],
  );
  const petticoatShaderCompile = useMemo(
    () => makeFlowingClothOnBeforeCompile(0.032, 6.4, '#ffffff', 0.3, 1.3),
    [],
  );
  const coatShaderCompile = useMemo(
    () => makeFlowingClothOnBeforeCompile(0.034, 4.8, colors.lightTrim, 0.24, 0.7),
    [colors.lightTrim],
  );
  const ribbonShaderCompile = useMemo(
    () => makeFlowingClothOnBeforeCompile(0.036, 6.8, '#ffe4e6', 0.3, 2.1),
    [],
  );
  const hairSilkShaderCompile = useMemo(
    () =>
      makeSilkyHairOnBeforeCompile(
        isFeminine ? 0.024 : 0.012,
        colors.hairHighlight,
        isFeminine ? 0.42 : 0.18,
        isFeminine ? 0.34 : 0.18,
      ),
    [isFeminine, colors.hairHighlight],
  );
  // Zero-displacement crown variant of Angel-Ring Silk Hair Shader so hair crown dome shimmers seamlessly!
  const hairCrownSilkCompile = useMemo(
    () =>
      makeSilkyHairOnBeforeCompile(
        0.0,
        colors.hairHighlight,
        isFeminine ? 0.46 : 0.18,
        isFeminine ? 0.32 : 0.16,
      ),
    [isFeminine, colors.hairHighlight],
  );
  const skinRimShaderCompile = useMemo(
    () =>
      makeBeautySkinRimOnBeforeCompile(
        isFeminine ? '#ffe4ec' : '#ffedd5',
        isFeminine ? 0.34 : 0.18,
      ),
    [isFeminine],
  );

  // === P0 UNIFIED SINGLE-PIECE 12-BONE SKINNED MESH BODY (Cycle 11: Porcelain Sakura SSS on Skin!) ===
  const skinnedBody = useMemo(() => {
    const geom = getUnifiedSkinnedBodyGeometry(resolvedBody);
    const rig = createHumanoidSkeleton(resolvedBody);
    const skinMat = new THREE.MeshStandardMaterial({roughness: 0.6, metalness: 0.0});
    skinMat.onBeforeCompile = makeBeautySkinRimOnBeforeCompile(
      resolvedBody === 'feminine' ? '#ffe8f0' : '#ffedd5',
      resolvedBody === 'feminine' ? 0.36 : 0.18,
    );
    skinMat.customProgramCacheKey = CACHE_KEY_SKIN_RIM;
    const thighMat = new THREE.MeshStandardMaterial({roughness: 0.72, metalness: 0.02});
    if (resolvedBody === 'feminine') {
      thighMat.onBeforeCompile = makeBeautySkinRimOnBeforeCompile('#ffe8f0', 0.28);
      thighMat.customProgramCacheKey = CACHE_KEY_SKIN_RIM;
    }
    const mats: THREE.MeshStandardMaterial[] = [
      new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0.02}), // MAT_TORSO
      new THREE.MeshStandardMaterial({roughness: 0.82, metalness: 0.02}), // MAT_PELVIS
      new THREE.MeshStandardMaterial({roughness: 0.78, metalness: 0.02}), // MAT_SLEEVE
      thighMat, // MAT_THIGH (porcelain skin + sheer lace-top stocking!)
      new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0.02}), // MAT_CALF
      skinMat, // MAT_SKIN (seamless porcelain sakura neck!)
    ];
    const mesh = new THREE.SkinnedMesh(geom, mats);
    mesh.add(rig.rootBone);
    rig.rootBone.updateMatrixWorld(true);
    mesh.bind(rig.skeleton);
    mesh.frustumCulled = false;
    return {mesh, mats, ...rig};
  }, [resolvedBody]);

  // Dispose per-instance skinned materials cleanly on unmount or bodyType switch
  useEffect(() => {
    return () => {
      for (let i = 0; i < skinnedBody.mats.length; i++) {
        skinnedBody.mats[i].dispose();
      }
    };
  }, [skinnedBody]);

  // Keep the 6 unified skinned body material slots in sync with outfit/damage/cosplay props!
  useEffect(() => {
    const {mesh, mats} = skinnedBody;
    mesh.castShadow = castShadow;

    const mTorso = mats[MAT_TORSO];
    mTorso.map = torsoTex ?? null;
    mTorso.color.set(torsoTex ? '#ffffff' : clothesColor);
    mTorso.normalMap = torsoNormalMap ?? null;
    mTorso.normalScale.copy(TORSO_NORMAL_SCALE);
    mTorso.roughnessMap = roughMap ?? null;
    mTorso.roughness = isRareCosplay ? 0.58 : 0.8;
    mTorso.needsUpdate = true;

    const mPelvis = mats[MAT_PELVIS];
    mPelvis.color.set(hasSkirt ? colors.underShortsCol : pantsColor);
    mPelvis.roughnessMap = roughMap ?? null;
    mPelvis.bumpMap = bank.clothBump ?? null;
    mPelvis.bumpScale = 0.011;
    mPelvis.roughness = 0.82;
    mPelvis.needsUpdate = true;

    const isSkinArm = colors.sleeveCol === skinColor;
    const mSleeve = mats[MAT_SLEEVE];
    mSleeve.color.set(colors.sleeveCol);
    mSleeve.emissive.set(isSkinArm ? skinColor : '#000000');
    mSleeve.emissiveIntensity = isSkinArm ? 0.07 : 0;
    mSleeve.normalMap = isSkinArm ? null : (limbNormalMap ?? null);
    mSleeve.normalScale.copy(LIMB_NORMAL_SCALE);
    mSleeve.roughnessMap = isSkinArm ? null : (roughMap ?? null);
    mSleeve.roughness = isSkinArm ? 0.64 : 0.82;
    mSleeve.needsUpdate = true;

    const mThigh = mats[MAT_THIGH];
    mThigh.map = stockingTex ?? null;
    mThigh.color.set(stockingTex ? '#ffffff' : colors.legSkinOrTights);
    mThigh.emissive.set(
      hasSkirt && (stockingTex || colors.legSkinOrTights === skinColor)
        ? skinColor
        : '#000000',
    );
    mThigh.emissiveIntensity =
      hasSkirt && (stockingTex || colors.legSkinOrTights === skinColor)
        ? 0.08
        : 0;
    mThigh.normalMap = hasSkirt ? null : (limbNormalMap ?? null);
    mThigh.normalScale.copy(LIMB_NORMAL_SCALE);
    mThigh.roughnessMap = hasSkirt ? null : (roughMap ?? null);
    mThigh.roughness = hasSkirt ? 0.56 : 0.84;
    mThigh.needsUpdate = true;

    const calfCol =
      isFeminine && hasSkirt ? colors.shoeCol : colors.legSkinOrTights;
    const mCalf = mats[MAT_CALF];
    mCalf.color.set(calfCol);
    mCalf.normalMap = isFeminine && hasSkirt ? null : (limbNormalMap ?? null);
    mCalf.normalScale.copy(LIMB_NORMAL_SCALE);
    mCalf.roughnessMap = isFeminine && hasSkirt ? null : (roughMap ?? null);
    mCalf.roughness = isFeminine && hasSkirt ? 0.3 : 0.84;
    mCalf.metalness = isFeminine && hasSkirt ? 0.16 : 0.02;
    mCalf.needsUpdate = true;

    const mSkin = mats[MAT_SKIN];
    mSkin.color.set(skinColor);
    mSkin.emissive.set(skinColor);
    mSkin.emissiveIntensity = 0.09;
    mSkin.roughness = 0.6;
    mSkin.needsUpdate = true;
  }, [
    bank.clothBump,
    castShadow,
    clothesColor,
    colors,
    hasSkirt,
    isFeminine,
    isRareCosplay,
    limbNormalMap,
    pantsColor,
    roughMap,
    skinColor,
    skinnedBody,
    stockingTex,
    torsoNormalMap,
    torsoTex,
  ]);

  useFrame(({clock, camera}, rawDelta) => {
    const pelvis = pelvisRef.current;
    const torso = torsoRef.current;
    const head = headRef.current;
    const leftArm = leftArmRef.current;
    const rightArm = rightArmRef.current;
    const leftFore = leftForearmRef.current;
    const rightFore = rightForearmRef.current;
    const leftLeg = leftLegRef.current;
    const rightLeg = rightLegRef.current;
    const leftShin = leftShinRef.current;
    const rightShin = rightShinRef.current;
    if (
      !pelvis ||
      !torso ||
      !head ||
      !leftArm ||
      !rightArm ||
      !leftFore ||
      !rightFore ||
      !leftLeg ||
      !rightLeg ||
      !leftShin ||
      !rightShin
    ) {
      return;
    }

    const dt = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();
    // Tick shared GPU shader clock (safe & idempotent across characters; boosts automatically on gusts!)
    updateCharacterShaderUniforms(t, Math.max(windGust, skirtFlutter ? 0.95 : 0));
    const blendRate = FEEL_TUNING.poseBlendRate;
    const breath = Math.sin(t * FEEL_TUNING.breathFreq);

    // Cloth solver telemetry values collected from either Player or NPC branch
    let clothSpeedNorm = 0;
    let clothStrideSin = 0;
    let clothSpinEnergy = 0;
    let clothGust = Math.max(windGust, skirtFlutter ? 1.0 : 0);

    if (activeDefeat === 'angel') {
      // === GAME OVER PATTERN 2: 😇 ANGEL ASCENSION (floating upward with halo & flapping wings!) ===
      const hover = Math.sin(t * 4.5);
      const wingFlap = Math.sin(t * 11.5);
      clothSpeedNorm = 0.25;
      clothSpinEnergy = 0.35;
      clothGust = Math.max(clothGust, 0.65);

      pelvis.position.x = damp(pelvis.position.x, Math.sin(t * 2.1) * 0.08, 10, dt);
      pelvis.position.y = damp(pelvis.position.y, 0.68 + hover * 0.14, 6, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, 0.16, 10, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, Math.sin(t * 1.8) * 0.18, 8, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, Math.cos(t * 2.2) * 0.07, 8, dt);

      torso.rotation.x = damp(torso.rotation.x, 0.14 + hover * 0.04, 10, dt);
      torso.rotation.y = damp(torso.rotation.y, 0, 10, dt);
      torso.rotation.z = damp(torso.rotation.z, 0, 10, dt);
      torso.scale.set(1, 1 + breath * 0.03, 1);

      head.rotation.x = damp(head.rotation.x, 0.32 + hover * 0.06, 10, dt);
      head.rotation.y = damp(head.rotation.y, 0, 10, dt);
      head.rotation.z = damp(head.rotation.z, 0.12 * hover, 10, dt);

      // Gentle dangling airborne legs
      leftLeg.rotation.x = damp(leftLeg.rotation.x, -0.18 + hover * 0.08, 10, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, -0.28 - hover * 0.08, 10, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.06, 10, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.06, 10, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -0.35, 10, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -0.52, 10, dt), -2.2, 0);

      // Hands peacefully clasped together in front of chest!
      leftArm.rotation.x = damp(leftArm.rotation.x, 0.65, 12, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 0.65, 12, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, 0.36, 12, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, -0.36, 12, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 1.55, 12, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 1.55, 12, dt), 0.06, 2.25);

      if (angelWingLRef.current) {
        angelWingLRef.current.rotation.y = 0.35 + wingFlap * 0.55;
        angelWingLRef.current.rotation.z = 0.25 + wingFlap * 0.22;
      }
      if (angelWingRRef.current) {
        angelWingRRef.current.rotation.y = -0.35 - wingFlap * 0.55;
        angelWingRRef.current.rotation.z = -0.25 - wingFlap * 0.22;
      }
      if (angelHaloRef.current) {
        angelHaloRef.current.rotation.z = t * 2.4;
        angelHaloRef.current.position.y = 0.44 + hover * 0.04;
      }
    } else if (activeDefeat === 'despair') {
      // === GAME OVER PATTERN 3: 😱 DRAMATIC DESPAIR "ORZ" (collapsed on hands & knees pounding floor!) ===
      const sob = Math.sin(t * 7.5);
      clothSpeedNorm = 0.06;
      clothSpinEnergy = 0.1;
      pelvis.position.x = damp(pelvis.position.x, 0, 12, dt);
      pelvis.position.y = damp(pelvis.position.y, -0.46, 12, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, 0.05, 10, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, 0, 10, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, 0, 10, dt);

      // Slumped deep forward ("orz" anime despair!) with shoulders trembling
      torso.rotation.x = damp(torso.rotation.x, -1.24 + sob * 0.05, 12, dt);
      torso.rotation.y = damp(torso.rotation.y, 0, 10, dt);
      torso.rotation.z = damp(torso.rotation.z, sob * 0.04, 12, dt);
      torso.scale.set(1, 1 + breath * 0.03, 1);

      head.rotation.x = damp(head.rotation.x, -0.35 + sob * 0.08, 12, dt);
      head.rotation.y = damp(head.rotation.y, sob * 0.12, 10, dt);
      head.rotation.z = damp(head.rotation.z, 0, 10, dt);

      leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.44, 12, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.44, 12, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.1, 12, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.1, 12, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -1.96, 12, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -1.96, 12, dt), -2.2, 0);

      // Hands braced/pounding on the floor in front!
      const pound = Math.max(0, Math.sin(t * 7.5)) * 0.16;
      leftArm.rotation.x = damp(leftArm.rotation.x, 1.28 + pound, 16, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 1.28 + pound, 16, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, -0.16, 14, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.16, 14, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 0.24, 14, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 0.24, 14, dt), 0.06, 2.25);
    } else if (activeDefeat === 'arrest') {
      // === GAME OVER PATTERN 1: 🚓 RED-HANDED ARREST (kneeling surrender, hands up!) ===
      const sway = Math.sin(t * 4.2);
      clothSpeedNorm = 0.05;
      clothSpinEnergy = 0.15;
      pelvis.position.x = damp(pelvis.position.x, 0, 12, dt);
      pelvis.position.y = damp(pelvis.position.y, -0.46, 12, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, 0.08, 10, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, sway * 0.12, 10, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, sway * 0.06, 10, dt);

      torso.rotation.x = damp(torso.rotation.x, -0.18 + Math.sin(t * 2.5) * 0.04, 10, dt);
      torso.rotation.y = damp(torso.rotation.y, 0, 10, dt);
      torso.rotation.z = damp(torso.rotation.z, sway * 0.07, 10, dt);
      torso.scale.set(1, 1 + breath * 0.03, 1);

      head.rotation.x = damp(head.rotation.x, -0.28 + Math.cos(t * 3.8) * 0.08, 10, dt);
      head.rotation.y = damp(head.rotation.y, sway * 0.32, 10, dt);
      head.rotation.z = damp(head.rotation.z, 0.18 + sway * 0.12, 10, dt);

      leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.26, 12, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.26, 12, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.14, 12, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.14, 12, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -2.05, 12, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -2.05, 12, dt), -2.2, 0);

      leftArm.rotation.x = damp(leftArm.rotation.x, 2.35, 14, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 2.35, 14, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, -0.42, 14, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.42, 14, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 0.72, 14, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 0.72, 14, dt), 0.06, 2.25);
    } else if (locomotionRef && locomotionRef.current.pose === 'hurt') {
      // === EXPRESSIVE PLAYER HIT-REACT / DAMAGE RECOIL ANIMATION! ===
      // 3-Beat Kinesthetics: (1) Sharp Impact Snap -> (2) Stumble & Clutch Chest -> (3) Quick Brace Recovery!
      const p = THREE.MathUtils.clamp(locomotionRef.current.hitReactProgress, 0, 1);
      const snapPeak = p < 0.26 ? Math.sin((p / 0.26) * Math.PI * 0.5) : 1;
      const recoverFade = p > 0.62 ? 1 - (p - 0.62) / 0.38 : 1;
      const hurtEnv = THREE.MathUtils.clamp(snapPeak * recoverFade, 0, 1);
      const impactHop = p < 0.32 ? Math.sin((p / 0.32) * Math.PI) * 0.16 : 0;
      const shudder = Math.sin(t * 38) * 0.045 * hurtEnv;

      clothSpeedNorm = 0.95;
      clothSpinEnergy = 1.25 * hurtEnv;
      clothGust = Math.max(clothGust, 0.85 * hurtEnv);

      pelvis.position.x = damp(pelvis.position.x, shudder * 0.5, 22, dt);
      pelvis.position.y = damp(
        pelvis.position.y,
        -0.14 * hurtEnv + impactHop,
        24,
        dt,
      );
      pelvis.rotation.x = damp(pelvis.rotation.x, -0.18 * hurtEnv, 24, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, -0.28 * hurtEnv, 22, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, 0.1 * hurtEnv + shudder, 22, dt);

      // Torso snaps sharply backward & twists away from the blow!
      torso.rotation.x = damp(torso.rotation.x, 0.54 * hurtEnv, 26, dt);
      torso.rotation.y = damp(torso.rotation.y, -0.34 * hurtEnv, 24, dt);
      torso.rotation.z = damp(torso.rotation.z, -0.14 * hurtEnv + shudder, 24, dt);
      torso.scale.set(1, 1 + breath * 0.02, 1);

      // Head whips back on impact peak, then winces sideways in pain!
      const headWhip = p < 0.36 ? 0.44 * hurtEnv : -0.14 * hurtEnv;
      head.rotation.x = damp(head.rotation.x, headWhip, 26, dt);
      head.rotation.y = damp(head.rotation.y, 0.32 * hurtEnv, 22, dt);
      head.rotation.z = damp(head.rotation.z, -0.26 * hurtEnv + shudder, 22, dt);

      // Staggered stumble-brace legs (front foot lifts/braces, back knee bends deeply!)
      leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.62 * hurtEnv, 24, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, -0.36 * hurtEnv, 24, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.16 * hurtEnv, 20, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.18 * hurtEnv, 20, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(
        damp(leftShin.rotation.x, -0.88 * hurtEnv, 24, dt),
        -2.2,
        0,
      );
      rightShin.rotation.x = THREE.MathUtils.clamp(
        damp(rightShin.rotation.x, -0.66 * hurtEnv, 24, dt),
        -2.2,
        0,
      );

      // Left arm clutches bruised chest/stomach; right arm flings wide out for balance!
      leftArm.rotation.x = damp(leftArm.rotation.x, 0.96 * hurtEnv, 26, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, 0.42 * hurtEnv, 24, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(
        damp(leftFore.rotation.x, 1.72 * hurtEnv, 26, dt),
        0.06,
        2.25,
      );
      rightArm.rotation.x = damp(rightArm.rotation.x, -0.58 * hurtEnv, 26, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.92 * hurtEnv, 24, dt);
      rightFore.rotation.x = THREE.MathUtils.clamp(
        damp(rightFore.rotation.x, 0.56 * hurtEnv, 24, dt),
        0.06,
        2.25,
      );

      if (hatMountRef.current) {
        hatMountRef.current.rotation.x = damp(
          hatMountRef.current.rotation.x,
          0.32 * hurtEnv,
          24,
          dt,
        );
        hatMountRef.current.rotation.z = damp(
          hatMountRef.current.rotation.z,
          -0.24 * hurtEnv,
          24,
          dt,
        );
      }
    } else if (locomotionRef) {
      // === PLAYER ARTICULATED 2-SEGMENT RIG (including Grounded 4-Point Hands-and-Knees Crawl!) ===
      const loc = locomotionRef.current;
      const ph = loc.stridePhase;
      const sinP = Math.sin(ph);
      const cosP = Math.cos(ph);
      const absSinP = Math.abs(sinP);
      const speedNorm = loc.speedNorm;
      const sneak = loc.sneakBlend;
      const crawl = loc.crawlBlend;
      const wall = loc.wallHugBlend;
      const skid = loc.skidBlend;

      clothSpeedNorm = speedNorm;
      clothStrideSin = sinP;
      clothSpinEnergy =
        skid * 0.9 +
        (loc.pose === 'roll' ? 1.1 : 0) +
        (loc.pose === 'action' &&
        (loc.actionStyle === 'roundhouse_kick' ||
          loc.actionStyle === 'baton_swing' ||
          loc.actionStyle === 'banquet_toast')
          ? 0.95
          : 0);
      if (loc.pose === 'roll' || skid > 0.35) {
        clothGust = Math.max(clothGust, 0.55);
      }

      // Grounded 4-point hands-and-knees crawl geometry (pelvis Y=-0.46, knees on floor Y=0.03,
      // horizontal torso -1.26 rad, hands planted on floor Y=0.02, head crown Y=0.90 — ZERO ceiling clip!)
      const crawlFactor = THREE.MathUtils.clamp(crawl, 0, 1);
      const standPelvisY =
        -loc.hipDropY +
        (speedNorm > 0.08
          ? absSinP *
            (sneak > 0.5
              ? FEEL_TUNING.sneakBobAmp
              : speedNorm > 0.72
                ? FEEL_TUNING.runBobAmp
                : FEEL_TUNING.walkBobAmp) *
            Math.min(1, speedNorm)
          : breath * FEEL_TUNING.breathAmp * 0.55);
      const crawlPelvisY = -0.46 + absSinP * 0.025 * Math.min(1, speedNorm);

      let targetPelvisY = THREE.MathUtils.lerp(
        standPelvisY,
        crawlPelvisY,
        crawlFactor,
      );
      let targetPelvisPitch = 0;
      let targetPelvisYaw =
        speedNorm > 0.1
          ? sinP *
            (crawlFactor > 0.3
              ? 0.14
              : isFeminine
                ? 0.13
                : 0.08 + 0.08 * speedNorm) *
            (1 - wall)
          : 0;
      const targetPelvisRoll =
        crawlFactor > 0.3
          ? sinP * 0.08 * Math.min(1, speedNorm)
          : isFeminine && speedNorm > 0.1
            ? sinP * 0.065 * (1 - wall)
            : 0;

      if (loc.pose === 'roll') {
        targetPelvisY = -0.22 + Math.sin(loc.rollProgress * Math.PI) * 0.28;
        targetPelvisPitch = -loc.rollProgress * Math.PI * 2;
        targetPelvisYaw = 0;
      }

      pelvis.position.y = damp(
        pelvis.position.y,
        targetPelvisY,
        blendRate * 1.45,
        dt,
      );
      pelvis.rotation.x =
        loc.pose === 'roll'
          ? targetPelvisPitch
          : damp(pelvis.rotation.x, 0, blendRate * 1.5, dt);
      pelvis.rotation.y = damp(
        pelvis.rotation.y,
        targetPelvisYaw,
        blendRate,
        dt,
      );
      pelvis.rotation.z = damp(
        pelvis.rotation.z,
        targetPelvisRoll,
        blendRate,
        dt,
      );

      const standTorsoPitch =
        skid > 0.15
          ? -0.26 * skid
          : -sneak * FEEL_TUNING.sneakTorsoPitchRad * (1 - wall) -
            Math.min(1, speedNorm) * 0.12 * (1 - sneak) * (1 - wall);
      const targetTorsoPitch = THREE.MathUtils.lerp(
        standTorsoPitch,
        -1.26,
        crawlFactor,
      );
      const targetTorsoYaw =
        speedNorm > 0.1
          ? -sinP * (crawlFactor > 0.3 ? 0.16 : 0.1 + 0.12 * speedNorm) * (1 - wall)
          : 0;
      const chestScale = 1 + breath * 0.022 * (1 - Math.min(0.6, speedNorm));

      torso.rotation.x = damp(torso.rotation.x, targetTorsoPitch, blendRate * 1.2, dt);
      torso.rotation.y = damp(torso.rotation.y, targetTorsoYaw, blendRate, dt);
      torso.scale.set(
        1 + breath * 0.012 * (1 - Math.min(0.5, speedNorm)),
        chestScale,
        1 + breath * 0.014 * (1 - Math.min(0.5, speedNorm)),
      );

      const wallPeekYaw = wall > 0.15 ? Math.sin(t * 2.1) * 0.58 * wall : 0;
      const idleLookYaw =
        speedNorm < 0.08 && wall < 0.15 ? Math.sin(t * 0.95) * 0.16 : 0;
      // Counter-pitch head cleanly so in 4-point crawl the character looks forward down the duct!
      const standHeadPitch =
        0.16 -
        standTorsoPitch * 0.85 +
        breath * 0.03 * (1 - Math.min(0.7, speedNorm));
      const targetHeadPitch = THREE.MathUtils.lerp(
        standHeadPitch,
        1.14 + breath * 0.03,
        crawlFactor,
      );
      head.rotation.x = damp(head.rotation.x, targetHeadPitch, blendRate * 1.2, dt);
      head.rotation.y = damp(
        head.rotation.y,
        wallPeekYaw + idleLookYaw,
        blendRate * 0.8,
        dt,
      );

      // Ergonomic joint constraints: Elbows [+0.06..+2.25], Knees [-2.2..0]
      const strideAmp =
        speedNorm > 0.06
          ? (sneak > 0.45 ? 0.52 : 0.36 + 0.52 * Math.min(1.15, speedNorm)) *
            (1 - wall * 0.45)
          : 0;
      const crouchHipFlex = sneak * 0.58 * (1 - wall);
      const crouchKneeFlex = sneak * 1.05 * (1 - wall);

      const standLLegX = sinP * strideAmp + crouchHipFlex;
      const standRLegX = -sinP * strideAmp + crouchHipFlex;
      const crawlStride = sinP * 0.42 * Math.min(1, speedNorm);
      // Kneeling thighs pointing down-forward (+0.48), shins folded back (-1.86) resting along floor!
      let targetLLegX = THREE.MathUtils.lerp(
        standLLegX,
        0.48 + crawlStride,
        crawlFactor,
      );
      let targetRLegX = THREE.MathUtils.lerp(
        standRLegX,
        0.48 - crawlStride,
        crawlFactor,
      );
      let targetLLegZ = THREE.MathUtils.lerp(
        -0.02 - sneak * 0.1 - wall * 0.06,
        -0.08,
        crawlFactor,
      );
      let targetRLegZ = THREE.MathUtils.lerp(
        0.02 + sneak * 0.1 + wall * 0.06,
        0.08,
        crawlFactor,
      );
      const standLShinX =
        -crouchKneeFlex -
        Math.max(0, -sinP) *
          (0.28 + 0.62 * Math.min(1, speedNorm)) *
          (1 - wall) -
        Math.max(0, sinP) * 0.16 * Math.min(1, speedNorm);
      const standRShinX =
        -crouchKneeFlex -
        Math.max(0, sinP) *
          (0.28 + 0.62 * Math.min(1, speedNorm)) *
          (1 - wall) -
        Math.max(0, -sinP) * 0.16 * Math.min(1, speedNorm);
      let targetLShinX = THREE.MathUtils.lerp(
        standLShinX,
        -1.88 - Math.max(0, crawlStride) * 0.25,
        crawlFactor,
      );
      let targetRShinX = THREE.MathUtils.lerp(
        standRShinX,
        -1.88 - Math.max(0, -crawlStride) * 0.25,
        crawlFactor,
      );

      if (skid > 0.2) {
        targetLLegX = 0.58 * skid;
        targetRLegX = -0.24 * skid;
        targetLShinX = -0.44 * skid;
        targetRShinX = -0.58 * skid;
        targetLLegZ = -0.14 * skid;
        targetRLegZ = 0.14 * skid;
      } else if (loc.pose === 'roll') {
        targetLLegX = 1.15;
        targetRLegX = 1.15;
        targetLShinX = -1.65;
        targetRShinX = -1.65;
      }

      targetLShinX = THREE.MathUtils.clamp(targetLShinX, -2.2, 0);
      targetRShinX = THREE.MathUtils.clamp(targetRShinX, -2.2, 0);

      leftLeg.rotation.x = damp(
        leftLeg.rotation.x,
        targetLLegX,
        blendRate * 1.4,
        dt,
      );
      rightLeg.rotation.x = damp(
        rightLeg.rotation.x,
        targetRLegX,
        blendRate * 1.4,
        dt,
      );
      leftLeg.rotation.z = damp(leftLeg.rotation.z, targetLLegZ, blendRate, dt);
      rightLeg.rotation.z = damp(
        rightLeg.rotation.z,
        targetRLegZ,
        blendRate,
        dt,
      );
      leftShin.rotation.x = THREE.MathUtils.clamp(
        damp(leftShin.rotation.x, targetLShinX, blendRate * 1.5, dt),
        -2.2,
        0,
      );
      rightShin.rotation.x = THREE.MathUtils.clamp(
        damp(rightShin.rotation.x, targetRShinX, blendRate * 1.5, dt),
        -2.2,
        0,
      );

      // In 4-point crawl, arms plant firmly down onto the floor alternating opposite to legs!
      const holdingItem = heldProp !== 'none' || toolType !== 'none';
      const baseLArmX = firstPersonMode
        ? 0.72 - sinP * strideAmp * 0.32
        : -sinP * strideAmp * 0.85;
      const baseRArmX = firstPersonMode
        ? 0.92 + sinP * strideAmp * 0.32
        : holdingItem
          ? 0.56 + sinP * strideAmp * 0.45
          : sinP * strideAmp * 0.85;
      let targetLArmX = THREE.MathUtils.lerp(
        baseLArmX,
        1.26 - crawlStride * 0.95,
        crawlFactor,
      );
      let targetRArmX = THREE.MathUtils.lerp(
        baseRArmX,
        1.26 + crawlStride * 0.95,
        crawlFactor,
      );
      let targetLArmZ = THREE.MathUtils.lerp(
        firstPersonMode ? -0.16 : -0.09 - breath * 0.025,
        -0.14,
        crawlFactor,
      );
      let targetRArmZ = THREE.MathUtils.lerp(
        firstPersonMode ? 0.16 : 0.09 + breath * 0.025,
        0.14,
        crawlFactor,
      );
      let targetLForeX = THREE.MathUtils.lerp(
        firstPersonMode
          ? 1.15 + Math.abs(sinP) * 0.15
          : 0.16 + Math.min(1, speedNorm) * 0.68 + Math.max(0, -sinP) * 0.34,
        0.18 + Math.max(0, -crawlStride) * 0.45,
        crawlFactor,
      );
      let targetRForeX = THREE.MathUtils.lerp(
        firstPersonMode
          ? 1.05 + Math.abs(sinP) * 0.15
          : holdingItem
            ? 0.92 + Math.min(1, speedNorm) * 0.25
            : 0.16 + Math.min(1, speedNorm) * 0.68 + Math.max(0, sinP) * 0.34,
        0.18 + Math.max(0, crawlStride) * 0.45,
        crawlFactor,
      );

      if (loc.pose === 'action') {
        const p = THREE.MathUtils.clamp(loc.actionProgress, 0, 1);
        const aStyle = loc.actionStyle;
        if (aStyle === 'baton_swing') {
          const antic = p < 0.24 ? p / 0.24 : 0;
          const strike = p >= 0.24 ? Math.min(1, (p - 0.24) / 0.32) : 0;
          const recover = p > 0.65 ? (p - 0.65) / 0.35 : 0;
          const yawTwist =
            p < 0.24 ? -0.68 * antic : (0.92 * strike - 0.68) * (1 - recover);
          torso.rotation.y = damp(torso.rotation.y, yawTwist, 24, dt);
          pelvis.rotation.y = damp(pelvis.rotation.y, yawTwist * 0.45, 22, dt);
          targetRArmX =
            p < 0.24 ? -0.45 * antic : (1.55 * strike + 0.2) * (1 - recover * 0.5);
          targetRArmZ =
            p < 0.24 ? 0.85 * antic : (0.95 - strike * 1.45) * (1 - recover * 0.4);
          targetRForeX = p < 0.24 ? 1.35 : 0.42 + recover * 0.4;
          targetLArmX = -0.35 * strike;
          targetLArmZ = -0.55;
          targetLForeX = 0.95;
        } else if (aStyle === 'charm_kneel') {
          const kneelEnv = Math.sin(p * Math.PI);
          pelvis.position.y = damp(pelvis.position.y, -0.32 * kneelEnv, 18, dt);
          torso.rotation.x = damp(torso.rotation.x, -0.18 * kneelEnv, 18, dt);
          head.rotation.z = damp(head.rotation.z, 0.14 * kneelEnv, 16, dt);
          leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.95 * kneelEnv, 18, dt);
          leftShin.rotation.x = THREE.MathUtils.clamp(
            damp(leftShin.rotation.x, -1.25 * kneelEnv, 18, dt),
            -2.2,
            0,
          );
          rightLeg.rotation.x = damp(
            rightLeg.rotation.x,
            -0.35 * kneelEnv,
            18,
            dt,
          );
          rightShin.rotation.x = THREE.MathUtils.clamp(
            damp(rightShin.rotation.x, -1.45 * kneelEnv, 18, dt),
            -2.2,
            0,
          );
          targetRArmX = 1.25 * kneelEnv;
          targetRForeX = 0.22;
          targetRArmZ = 0.12;
          targetLArmX = -0.18 * kneelEnv;
          targetLArmZ = -0.48 * kneelEnv;
          targetLForeX = 1.15 * kneelEnv;
        } else if (aStyle === 'banquet_toast') {
          const toastEnv = Math.sin(p * Math.PI);
          pelvis.position.y = damp(pelvis.position.y, 0.12 * toastEnv, 16, dt);
          torso.rotation.x = damp(torso.rotation.x, 0.14 * toastEnv, 16, dt);
          targetRArmX = 2.15 * toastEnv;
          targetRArmZ = 0.35 * toastEnv;
          targetRForeX = 0.35;
          targetLArmX = 0.55 * toastEnv;
          targetLArmZ = -0.52 * toastEnv;
          targetLForeX = 1.05;
        } else if (aStyle === 'punch_left') {
          const jab =
            p < 0.2 ? -(p / 0.2) * 0.35 : Math.sin(((p - 0.2) / 0.8) * Math.PI);
          torso.rotation.y = damp(torso.rotation.y, -jab * 0.72, 28, dt);
          targetLArmX = 0.55 + jab * 1.15;
          targetLForeX = jab < 0 ? 1.55 : 0.14 + (1 - jab) * 0.8;
          targetLArmZ = 0.12 * Math.max(0, jab);
          targetRArmX = 0.45 - jab * 0.35;
          targetRForeX = 1.45;
          targetRArmZ = 0.18;
        } else if (aStyle === 'punch_right') {
          const hook =
            p < 0.24
              ? -(p / 0.24) * 0.5
              : Math.sin(((p - 0.24) / 0.76) * Math.PI);
          torso.rotation.y = damp(torso.rotation.y, hook * 0.88, 28, dt);
          pelvis.rotation.y = damp(pelvis.rotation.y, hook * 0.38, 24, dt);
          targetRArmX = 0.5 + hook * 1.25;
          targetRForeX = hook < 0 ? 1.6 : 0.28 + (1 - hook) * 0.75;
          targetRArmZ = 0.35 - hook * 0.55;
          targetLArmX = 0.35 - hook * 0.5;
          targetLForeX = 1.4;
          targetLArmZ = -0.25;
        } else if (aStyle === 'roundhouse_kick') {
          const kickEnv =
            p < 0.2 ? p / 0.2 : Math.sin(((p - 0.18) / 0.82) * Math.PI);
          pelvis.position.y = damp(pelvis.position.y, 0.08 * kickEnv, 20, dt);
          pelvis.rotation.y = damp(pelvis.rotation.y, kickEnv * 1.05, 24, dt);
          torso.rotation.x = damp(torso.rotation.x, 0.36 * kickEnv, 22, dt);
          torso.rotation.z = damp(torso.rotation.z, -0.32 * kickEnv, 22, dt);
          rightLeg.rotation.x = damp(
            rightLeg.rotation.x,
            1.48 * kickEnv,
            26,
            dt,
          );
          rightLeg.rotation.z = damp(
            rightLeg.rotation.z,
            0.32 * kickEnv,
            24,
            dt,
          );
          rightShin.rotation.x = THREE.MathUtils.clamp(
            damp(
              rightShin.rotation.x,
              p < 0.25 ? -1.45 : -0.15 * (1 - kickEnv),
              26,
              dt,
            ),
            -2.2,
            0,
          );
          leftLeg.rotation.x = damp(
            leftLeg.rotation.x,
            -0.12 * kickEnv,
            20,
            dt,
          );
          leftShin.rotation.x = THREE.MathUtils.clamp(
            damp(leftShin.rotation.x, -0.22 * kickEnv, 20, dt),
            -2.2,
            0,
          );
          targetLArmX = 0.55 * kickEnv;
          targetLArmZ = -0.78 * kickEnv;
          targetLForeX = 0.9;
          targetRArmX = -0.45 * kickEnv;
          targetRArmZ = 0.72 * kickEnv;
          targetRForeX = 1.05;
        } else if (aStyle === 'extort_threat') {
          const env = Math.sin(p * Math.PI);
          torso.rotation.x = damp(torso.rotation.x, -0.18 * env, 18, dt);
          torso.rotation.y = damp(torso.rotation.y, 0.42 * env, 18, dt);
          targetRArmX = 1.55 * env;
          targetRForeX = 0.16;
          targetRArmZ = 0.06;
          targetLArmX = 0.25 * env;
          targetLArmZ = -0.35 * env;
          targetLForeX = 1.25 * env;
        } else {
          const swing =
            p < 0.22
              ? -(p / 0.22) * 0.45
              : Math.sin(((p - 0.22) / 0.78) * Math.PI);
          torso.rotation.y = damp(torso.rotation.y, swing * 0.65, 24, dt);
          targetRArmX = 0.45 + swing * 1.48;
          targetRForeX = swing < 0 ? 1.45 : 0.32 + (1 - swing) * 0.75;
          targetLArmX = -0.42 * Math.max(0, swing);
          targetLForeX = 0.85;
          targetRArmZ = 0.24 * Math.max(0, swing);
          targetLArmZ = -0.35 * Math.max(0, swing);
        }
      } else if (loc.pose === 'roll') {
        targetLArmX = 1.05;
        targetRArmX = 1.05;
        targetLForeX = 1.35;
        targetRForeX = 1.35;
      } else if (skid > 0.2) {
        targetLArmX = -0.25 * skid;
        targetRArmX = 0.25 * skid;
        targetLArmZ = -0.68 * skid;
        targetRArmZ = 0.68 * skid;
        targetLForeX = 0.42 * skid;
        targetRForeX = 0.42 * skid;
      } else if (wall > 0.2) {
        targetLArmX = -0.06 * wall;
        targetRArmX = -0.06 * wall;
        targetLArmZ = -0.45 * wall;
        targetRArmZ = 0.45 * wall;
        targetLForeX = 0.52 * wall;
        targetRForeX = 0.52 * wall;
      } else if (sneak > 0.2 && crawlFactor < 0.35) {
        const sW = sneak * (1 - crawlFactor);
        targetLArmX =
          (0.32 + cosP * 0.14 * Math.min(1, speedNorm)) * sW +
          targetLArmX * (1 - sW);
        targetRArmX =
          (0.32 - cosP * 0.14 * Math.min(1, speedNorm)) * sW +
          targetRArmX * (1 - sW);
        targetLForeX = 0.92 * sW + targetLForeX * (1 - sW);
        targetRForeX = 0.92 * sW + targetRForeX * (1 - sW);
        targetLArmZ = -0.22 * sW;
        targetRArmZ = 0.22 * sW;
      }

      targetLForeX = THREE.MathUtils.clamp(targetLForeX, 0.06, 2.25);
      targetRForeX = THREE.MathUtils.clamp(targetRForeX, 0.06, 2.25);

      leftArm.rotation.x = damp(
        leftArm.rotation.x,
        targetLArmX,
        blendRate * 1.3,
        dt,
      );
      rightArm.rotation.x = damp(
        rightArm.rotation.x,
        targetRArmX,
        blendRate * 1.3,
        dt,
      );
      leftArm.rotation.z = damp(leftArm.rotation.z, targetLArmZ, blendRate, dt);
      rightArm.rotation.z = damp(
        rightArm.rotation.z,
        targetRArmZ,
        blendRate,
        dt,
      );
      leftFore.rotation.x = THREE.MathUtils.clamp(
        damp(leftFore.rotation.x, targetLForeX, blendRate * 1.4, dt),
        0.06,
        2.25,
      );
      rightFore.rotation.x = THREE.MathUtils.clamp(
        damp(rightFore.rotation.x, targetRForeX, blendRate * 1.4, dt),
        0.06,
        2.25,
      );

      if (hatMountRef.current) {
        const targetHatPitch = -0.05 + speedNorm * 0.08 - skid * 0.14;
        const targetHatRoll = sinP * 0.045 * speedNorm;
        hatMountRef.current.rotation.x = damp(
          hatMountRef.current.rotation.x,
          targetHatPitch,
          14,
          dt,
        );
        hatMountRef.current.rotation.z = damp(
          hatMountRef.current.rotation.z,
          targetHatRoll,
          14,
          dt,
        );
      }
    } else if (reactionKind === 'surprise_jump') {
      // === DEDICATED NPC REACTION #1: CARTOON SURPRISE SHOCK JUMP! ===
      const jumpArc = Math.abs(Math.sin(t * 7.8));
      clothSpeedNorm = 0.85;
      clothSpinEnergy = 0.9;
      clothGust = Math.max(clothGust, 0.72);
      pelvis.position.x = damp(pelvis.position.x, 0, 14, dt);
      pelvis.position.y = damp(pelvis.position.y, 0.14 + jumpArc * 0.36, 20, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, -0.14, 16, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, Math.sin(t * 18) * 0.14, 16, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, Math.sin(t * 14) * 0.08, 16, dt);
      torso.rotation.x = damp(torso.rotation.x, 0.22, 18, dt);
      torso.rotation.y = damp(torso.rotation.y, 0, 16, dt);
      torso.rotation.z = damp(torso.rotation.z, 0, 16, dt);
      head.rotation.x = damp(head.rotation.x, 0.34, 18, dt);
      head.rotation.y = damp(head.rotation.y, Math.sin(t * 22) * 0.16, 18, dt);
      // Arms flung sky-high wide open in shock!
      leftArm.rotation.x = damp(leftArm.rotation.x, 2.35, 22, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 2.35, 22, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, -0.58, 20, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.58, 20, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 0.35, 20, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 0.35, 20, dt), 0.06, 2.25);
      // Mid-air kicked-apart legs!
      leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.42, 20, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.42, 20, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.32, 20, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.32, 20, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -0.95, 20, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -0.95, 20, dt), -2.2, 0);
    } else if (reactionKind === 'banana_wipeout') {
      // === DEDICATED NPC REACTION #2: SLAPSTICK BANANA/WAX AIRBORNE FLIP -> BUTT CRASH! ===
      const flail = Math.sin(t * 20);
      clothSpeedNorm = 1.0;
      clothSpinEnergy = 1.15;
      clothGust = Math.max(clothGust, 0.95);
      pelvis.position.x = damp(pelvis.position.x, flail * 0.06, 14, dt);
      pelvis.position.y = damp(pelvis.position.y, -0.58 + Math.abs(Math.sin(t * 9)) * 0.14, 15, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, -1.28, 16, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, flail * 0.18, 14, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, flail * 0.14, 14, dt);
      torso.rotation.x = damp(torso.rotation.x, 0.42, 16, dt);
      head.rotation.x = damp(head.rotation.x, 0.45, 16, dt);
      head.rotation.y = damp(head.rotation.y, flail * 0.42, 16, dt);
      // Legs kicked high skyward in slapstick slip!
      leftLeg.rotation.x = damp(leftLeg.rotation.x, 1.45 + flail * 0.25, 20, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, 1.45 - flail * 0.25, 20, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.28, 18, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.28, 18, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -0.22, 18, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -0.22, 18, dt), -2.2, 0);
      // Frantic flailing arms
      leftArm.rotation.x = damp(leftArm.rotation.x, 1.2 + flail * 0.65, 22, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 1.2 - flail * 0.65, 22, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, -0.85, 20, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.85, 20, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 0.45, 18, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 0.45, 18, dt), 0.06, 2.25);
    } else if (reactionKind === 'hat_shock') {
      // === DEDICATED NPC REACTION #4: HAT-SNATCH PANIC SHOCK (HANDS CLAPPED TO BARE HEAD!) ===
      const panic = Math.sin(t * 22);
      clothSpeedNorm = 0.35;
      clothSpinEnergy = 0.65;
      pelvis.position.y = damp(pelvis.position.y, knockedDown ? -0.52 : -0.05 + Math.abs(panic) * 0.05, 16, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, knockedDown ? -0.18 : 0, 14, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, panic * 0.07, 16, dt);
      torso.rotation.x = damp(torso.rotation.x, 0.16, 16, dt);
      torso.rotation.y = damp(torso.rotation.y, panic * 0.2, 18, dt);
      head.rotation.x = damp(head.rotation.x, 0.24, 18, dt);
      head.rotation.y = damp(head.rotation.y, panic * 0.44, 22, dt);
      // Both hands clapped frantically onto bare crown!
      leftArm.rotation.x = damp(leftArm.rotation.x, 2.25, 22, dt);
      rightArm.rotation.x = damp(rightArm.rotation.x, 2.25, 22, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, 0.38, 22, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, -0.38, 22, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 1.95, 22, dt), 0.06, 2.25);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 1.95, 22, dt), 0.06, 2.25);
      if (knockedDown) {
        leftLeg.rotation.x = damp(leftLeg.rotation.x, 1.25, 14, dt);
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 1.15, 14, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -1.85, 14, dt), -2.2, 0);
        rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -1.85, 14, dt), -2.2, 0);
      } else {
        leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.25, 16, dt);
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.25, 16, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -0.5, 16, dt), -2.2, 0);
        rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -0.5, 16, dt), -2.2, 0);
      }
    } else if (reactionKind === 'peek_search') {
      // === P0 ACTIVE COVER-PEEKING SEARCH POSE (crouching & leaning forward to peek under desks/ducts/lockers!) ===
      const scan = Math.sin(t * 4.8);
      const bobPeek = Math.sin(t * 2.6) * 0.025;
      clothSpeedNorm = 0.14;
      clothSpinEnergy = 0.16;
      pelvis.position.x = damp(pelvis.position.x, scan * 0.04, 12, dt);
      pelvis.position.y = damp(pelvis.position.y, -0.29 + bobPeek, 14, dt);
      pelvis.rotation.x = damp(pelvis.rotation.x, 0.06, 12, dt);
      pelvis.rotation.y = damp(pelvis.rotation.y, scan * 0.18, 12, dt);
      pelvis.rotation.z = damp(pelvis.rotation.z, scan * 0.04, 12, dt);

      // Deep inquisitive forward lean
      torso.rotation.x = damp(torso.rotation.x, -0.68, 14, dt);
      torso.rotation.y = damp(torso.rotation.y, scan * 0.22, 12, dt);
      torso.rotation.z = damp(torso.rotation.z, 0, 12, dt);
      torso.scale.set(1, 1 + breath * 0.02, 1);

      // Head tilted up to peer underneath furniture & sweeping left-right
      head.rotation.x = damp(head.rotation.x, 0.56, 14, dt);
      head.rotation.y = damp(head.rotation.y, scan * 0.5, 14, dt);
      head.rotation.z = damp(head.rotation.z, -scan * 0.1, 12, dt);

      // Staggered half-squat stance (knees deeply bent)
      leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.76, 14, dt);
      rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.56, 14, dt);
      leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.1, 12, dt);
      rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.1, 12, dt);
      leftShin.rotation.x = THREE.MathUtils.clamp(damp(leftShin.rotation.x, -1.36, 14, dt), -2.2, 0);
      rightShin.rotation.x = THREE.MathUtils.clamp(damp(rightShin.rotation.x, -1.16, 14, dt), -2.2, 0);

      // Right arm reaching forward/low with flashlight beam; left hand braced on knee
      rightArm.rotation.x = damp(rightArm.rotation.x, 1.06, 16, dt);
      rightArm.rotation.z = damp(rightArm.rotation.z, 0.12 + scan * 0.22, 14, dt);
      rightFore.rotation.x = THREE.MathUtils.clamp(damp(rightFore.rotation.x, 0.24, 16, dt), 0.06, 2.25);
      leftArm.rotation.x = damp(leftArm.rotation.x, 0.52, 14, dt);
      leftArm.rotation.z = damp(leftArm.rotation.z, -0.22, 14, dt);
      leftFore.rotation.x = THREE.MathUtils.clamp(damp(leftFore.rotation.x, 0.88, 14, dt), 0.06, 2.25);
    } else if (knockedDown) {
      // === PHYSICAL CHARACTER-STYLED KO KNOCKDOWN FLOOR COLLAPSE ===
      // Distinct graceful feminine floor collapses vs. broad comedic masculine knockouts!
      const v = Math.abs(knockdownVariant) % 2;
      const dizzySway = Math.sin(t * 3.4);
      const dizzyNod = Math.cos(t * 2.6);
      clothSpeedNorm = 0.05;
      clothSpinEnergy = 0.14;
      clothGust = Math.max(clothGust, 0.18);

      if (isFeminine && v === 0) {
        // Feminine Variant A: Graceful Side-Sit Collapse (横座り・ぺたんダウン)
        pelvis.position.x = damp(pelvis.position.x, 0.04, 10, dt);
        pelvis.position.y = damp(pelvis.position.y, -0.65, 11, dt);
        pelvis.rotation.x = damp(pelvis.rotation.x, -0.14, 10, dt);
        pelvis.rotation.y = damp(pelvis.rotation.y, 0.26, 10, dt);
        pelvis.rotation.z = damp(pelvis.rotation.z, 0.18, 10, dt);

        torso.rotation.x = damp(torso.rotation.x, 0.2 + dizzyNod * 0.04, 10, dt);
        torso.rotation.y = damp(torso.rotation.y, -0.18, 10, dt);
        torso.rotation.z = damp(torso.rotation.z, -0.16 + dizzySway * 0.04, 10, dt);
        torso.scale.set(1, 1 + breath * 0.025, 1);

        head.rotation.x = damp(head.rotation.x, -0.16 + dizzyNod * 0.08, 10, dt);
        head.rotation.y = damp(head.rotation.y, dizzySway * 0.28, 9, dt);
        head.rotation.z = damp(head.rotation.z, 0.24 + dizzySway * 0.1, 10, dt);

        // Legs folded gracefully to one side with bent knees
        leftLeg.rotation.x = damp(leftLeg.rotation.x, 1.38, 12, dt);
        leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.22, 12, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(
          damp(leftShin.rotation.x, -1.85, 12, dt),
          -2.2,
          0,
        );
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 1.24, 12, dt);
        rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.42, 12, dt);
        rightShin.rotation.x = THREE.MathUtils.clamp(
          damp(rightShin.rotation.x, -1.96, 12, dt),
          -2.2,
          0,
        );

        // Left arm braced softly on floor; right hand gently touches dizzy temple
        leftArm.rotation.x = damp(leftArm.rotation.x, -0.32, 12, dt);
        leftArm.rotation.z = damp(leftArm.rotation.z, -0.58, 12, dt);
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.22, 12, dt),
          0.06,
          2.25,
        );
        rightArm.rotation.x = damp(rightArm.rotation.x, 1.52 + dizzySway * 0.08, 12, dt);
        rightArm.rotation.z = damp(rightArm.rotation.z, -0.18, 12, dt);
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 1.88, 12, dt),
          0.06,
          2.25,
        );
      } else if (isFeminine) {
        // Feminine Variant B: Dramatic Kneeling Swoon (膝つきがっくりダウン)
        pelvis.position.x = damp(pelvis.position.x, 0, 10, dt);
        pelvis.position.y = damp(pelvis.position.y, -0.44, 11, dt);
        pelvis.rotation.x = damp(pelvis.rotation.x, 0.12, 10, dt);
        pelvis.rotation.y = damp(pelvis.rotation.y, 0, 10, dt);
        pelvis.rotation.z = damp(pelvis.rotation.z, dizzySway * 0.04, 10, dt);

        torso.rotation.x = damp(torso.rotation.x, -0.48 + dizzyNod * 0.05, 10, dt);
        torso.rotation.y = damp(torso.rotation.y, dizzySway * 0.06, 10, dt);
        torso.rotation.z = damp(torso.rotation.z, dizzySway * 0.06, 10, dt);
        torso.scale.set(1, 1 + breath * 0.025, 1);

        head.rotation.x = damp(head.rotation.x, -0.32 + dizzyNod * 0.09, 10, dt);
        head.rotation.y = damp(head.rotation.y, dizzySway * 0.26, 9, dt);
        head.rotation.z = damp(head.rotation.z, 0.16, 10, dt);

        // Both knees folded cleanly onto floor, heels tucked back
        leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.24, 12, dt);
        leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.05, 12, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(
          damp(leftShin.rotation.x, -2.08, 12, dt),
          -2.2,
          0,
        );
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.24, 12, dt);
        rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.05, 12, dt);
        rightShin.rotation.x = THREE.MathUtils.clamp(
          damp(rightShin.rotation.x, -2.08, 12, dt),
          -2.2,
          0,
        );

        // Both hands braced gracefully downward toward floor
        leftArm.rotation.x = damp(leftArm.rotation.x, 0.85, 12, dt);
        leftArm.rotation.z = damp(leftArm.rotation.z, -0.24, 12, dt);
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.35, 12, dt),
          0.06,
          2.25,
        );
        rightArm.rotation.x = damp(rightArm.rotation.x, 0.85, 12, dt);
        rightArm.rotation.z = damp(rightArm.rotation.z, 0.24, 12, dt);
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 0.35, 12, dt),
          0.06,
          2.25,
        );
      } else if (v === 0) {
        // Masculine Variant A: Comedic Starfish Back-Sprawl (大の字ノックアウト)
        pelvis.position.x = damp(pelvis.position.x, 0, 10, dt);
        pelvis.position.y = damp(pelvis.position.y, -0.68, 11, dt);
        pelvis.rotation.x = damp(pelvis.rotation.x, -1.46, 11, dt);
        pelvis.rotation.y = damp(pelvis.rotation.y, 0, 10, dt);
        pelvis.rotation.z = damp(pelvis.rotation.z, 0.06, 10, dt);

        torso.rotation.x = damp(torso.rotation.x, 0.05, 10, dt);
        torso.rotation.y = damp(torso.rotation.y, 0, 10, dt);
        torso.rotation.z = damp(torso.rotation.z, 0, 10, dt);
        torso.scale.set(1, 1 + breath * 0.03, 1);

        head.rotation.x = damp(head.rotation.x, 0.14, 10, dt);
        head.rotation.y = damp(head.rotation.y, dizzySway * 0.42, 8, dt);
        head.rotation.z = damp(head.rotation.z, dizzySway * 0.18, 8, dt);

        leftLeg.rotation.x = damp(leftLeg.rotation.x, 0.72, 12, dt);
        leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.22, 12, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(
          damp(leftShin.rotation.x, -1.38, 12, dt),
          -2.2,
          0,
        );
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 0.06, 12, dt);
        rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.28, 12, dt);
        rightShin.rotation.x = THREE.MathUtils.clamp(
          damp(rightShin.rotation.x, -0.18, 12, dt),
          -2.2,
          0,
        );

        leftArm.rotation.x = damp(leftArm.rotation.x, 0.12, 12, dt);
        leftArm.rotation.z = damp(leftArm.rotation.z, -1.18, 12, dt);
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.25, 12, dt),
          0.06,
          2.25,
        );
        rightArm.rotation.x = damp(rightArm.rotation.x, 0.18, 12, dt);
        rightArm.rotation.z = damp(rightArm.rotation.z, 1.12, 12, dt);
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 0.34, 12, dt),
          0.06,
          2.25,
        );
      } else {
        // Masculine Variant B: Slumped Sit-Back Daze (尻もちノックアウト)
        pelvis.position.x = damp(pelvis.position.x, 0, 10, dt);
        pelvis.position.y = damp(pelvis.position.y, -0.66, 11, dt);
        pelvis.rotation.x = damp(pelvis.rotation.x, -0.22, 10, dt);
        pelvis.rotation.y = damp(pelvis.rotation.y, 0, 10, dt);
        pelvis.rotation.z = damp(pelvis.rotation.z, 0, 10, dt);

        torso.rotation.x = damp(torso.rotation.x, 0.34 + dizzyNod * 0.05, 10, dt);
        torso.rotation.y = damp(torso.rotation.y, dizzySway * 0.08, 10, dt);
        torso.rotation.z = damp(torso.rotation.z, dizzySway * 0.08, 10, dt);
        torso.scale.set(1, 1 + breath * 0.025, 1);

        head.rotation.x = damp(head.rotation.x, 0.32 + dizzyNod * 0.1, 10, dt);
        head.rotation.y = damp(head.rotation.y, dizzySway * 0.36, 8, dt);
        head.rotation.z = damp(head.rotation.z, dizzySway * 0.22, 8, dt);

        leftLeg.rotation.x = damp(leftLeg.rotation.x, 1.38, 12, dt);
        leftLeg.rotation.z = damp(leftLeg.rotation.z, -0.34, 12, dt);
        leftShin.rotation.x = THREE.MathUtils.clamp(
          damp(leftShin.rotation.x, -0.26, 12, dt),
          -2.2,
          0,
        );
        rightLeg.rotation.x = damp(rightLeg.rotation.x, 1.38, 12, dt);
        rightLeg.rotation.z = damp(rightLeg.rotation.z, 0.34, 12, dt);
        rightShin.rotation.x = THREE.MathUtils.clamp(
          damp(rightShin.rotation.x, -0.26, 12, dt),
          -2.2,
          0,
        );

        leftArm.rotation.x = damp(leftArm.rotation.x, -0.52, 12, dt);
        leftArm.rotation.z = damp(leftArm.rotation.z, -0.45, 12, dt);
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.18, 12, dt),
          0.06,
          2.25,
        );
        rightArm.rotation.x = damp(rightArm.rotation.x, -0.52, 12, dt);
        rightArm.rotation.z = damp(rightArm.rotation.z, 0.45, 12, dt);
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 0.18, 12, dt),
          0.06,
          2.25,
        );
      }

      if (hatMountRef.current) {
        hatMountRef.current.rotation.x = damp(
          hatMountRef.current.rotation.x,
          0.26,
          12,
          dt,
        );
        hatMountRef.current.rotation.z = damp(
          hatMountRef.current.rotation.z,
          0.32,
          12,
          dt,
        );
      }
    } else {
      // === ARTICULATED NPC & STUDIO RIG (Distinct Feminine vs. Masculine Poise!) ===
      const freq = state === 'run' ? 14 : state === 'walk' ? 7.5 : 0;
      npcPhaseRef.current += dt * freq;
      const ph = npcPhaseRef.current;
      const sinP = Math.sin(ph);
      const isAction = state === 'action';
      const intensity = state === 'run' ? 0.76 : state === 'walk' ? 0.44 : 0;
      const bob =
        intensity > 0
          ? Math.abs(sinP) * (state === 'run' ? 0.065 : isFeminine ? 0.024 : 0.036)
          : breath * 0.014;

      // Dedicated NPC Reaction #3: Dreamy Tipsy Charmed Stagger (メロメロ千鳥足)
      const isCharmedStagger = reactionKind === 'charmed_stagger';
      const isFiestaSway =
        !skirtFlutter &&
        (galaDance || isCharmedStagger || expression === 'charmed' || expression === 'happy');
      const swaySpeed = galaDance ? 6.2 : isCharmedStagger ? 3.1 : 4.2;
      const swayS = Math.sin(t * swaySpeed);
      const swayC = Math.cos(t * swaySpeed);
      const hipSwayAmp = isCharmedStagger ? 1.22 : isFeminine ? 1.0 : 0.55;
      const femContrapposto =
        isFeminine && intensity === 0 && !skirtFlutter && !isFiestaSway ? 1 : 0;

      clothSpeedNorm = intensity;
      clothStrideSin = sinP;
      clothSpinEnergy =
        (isFiestaSway ? 0.72 : 0) + (isAction ? 0.55 : 0) + (hitStagger ? 0.7 : 0);

      pelvis.position.x = damp(
        pelvis.position.x,
        isFiestaSway
          ? swayS * 0.095 * hipSwayAmp
          : isFeminine && intensity > 0
            ? sinP * 0.048
            : femContrapposto * 0.034,
        12,
        dt,
      );
      pelvis.position.y = damp(
        pelvis.position.y,
        skirtFlutter
          ? -0.07 + Math.abs(Math.sin(t * 12)) * 0.024
          : isFiestaSway
            ? -0.04 + Math.abs(swayC) * 0.065
            : bob,
        12,
        dt,
      );
      pelvis.rotation.x = damp(
        pelvis.rotation.x,
        skirtFlutter ? -0.05 : isFiestaSway ? swayC * 0.09 * hipSwayAmp : 0,
        12,
        dt,
      );
      pelvis.rotation.y = damp(
        pelvis.rotation.y,
        skirtFlutter
          ? Math.sin(t * 10) * 0.14
          : isFiestaSway
            ? swayS * 0.34 * hipSwayAmp
            : intensity > 0
              ? sinP * (isFeminine ? 0.26 : isBroad ? 0.06 : 0.1)
              : femContrapposto * 0.14,
        11,
        dt,
      );
      pelvis.rotation.z = damp(
        pelvis.rotation.z,
        isFiestaSway
          ? swayC * 0.18 * hipSwayAmp
          : isFeminine && intensity > 0
            ? sinP * 0.125
            : !isFeminine && intensity > 0
              ? -sinP * (isBroad ? 0.065 : 0.035)
              : femContrapposto * 0.085,
        11,
        dt,
      );

      torso.rotation.x = damp(
        torso.rotation.x,
        hitStagger
          ? 0.48
          : skirtFlutter
            ? -0.2
            : isFiestaSway
              ? -0.06 - swayC * 0.08 * hipSwayAmp
              : state === 'run'
                ? -0.15
                : expression === 'stunned'
                  ? 0.26
                  : femContrapposto * 0.04,
        hitStagger ? 24 : 10,
        dt,
      );
      torso.rotation.y = damp(
        torso.rotation.y,
        isFiestaSway
          ? -swayS * 0.28 * hipSwayAmp
          : intensity > 0
            ? -sinP * (isFeminine ? 0.22 : isBroad ? 0.16 : 0.09)
            : -femContrapposto * 0.15,
        10,
        dt,
      );
      torso.rotation.z = damp(
        torso.rotation.z,
        isFiestaSway
          ? -swayC * 0.19 * hipSwayAmp
          : !isFeminine && intensity > 0
            ? sinP * (isBroad ? 0.09 : 0.045)
            : -femContrapposto * 0.095,
        10,
        dt,
      );
      torso.scale.set(1, 1 + breath * 0.02, 1);

      // Subtle upward face tilt (+0.18..+0.22 rad) so 3rd-person camera clearly sees big cute eyes & smile!
      head.rotation.x = damp(
        head.rotation.x,
        skirtFlutter
          ? 0.24
          : expression === 'charmed'
            ? 0.22 + Math.sin(t * 3.2) * 0.07
            : expression === 'stunned'
              ? 0.16
              : (isFeminine ? 0.19 : 0.14) + breath * 0.024,
        8,
        dt,
      );
      head.rotation.y = damp(
        head.rotation.y,
        skirtFlutter
          ? Math.sin(t * 9) * 0.28
          : expression === 'charmed'
            ? Math.sin(t * 2.8) * 0.24
            : state === 'idle'
              ? Math.sin(t * 1.1) * 0.16
              : 0,
        6,
        dt,
      );
      head.rotation.z = damp(
        head.rotation.z,
        isFeminine && !skirtFlutter ? 0.095 + Math.sin(t * 1.35) * 0.05 : 0,
        8,
        dt,
      );

      leftLeg.rotation.x = damp(
        leftLeg.rotation.x,
        skirtFlutter ? 0.22 : sinP * intensity,
        14,
        dt,
      );
      rightLeg.rotation.x = damp(
        rightLeg.rotation.x,
        skirtFlutter ? 0.22 : -sinP * intensity,
        14,
        dt,
      );
      leftShin.rotation.x = THREE.MathUtils.clamp(
        damp(
          leftShin.rotation.x,
          skirtFlutter
            ? -0.42
            : -Math.max(0, -sinP) * intensity * 0.88 -
                Math.max(0, sinP) * intensity * 0.18,
          14,
          dt,
        ),
        -2.2,
        0,
      );
      rightShin.rotation.x = THREE.MathUtils.clamp(
        damp(
          rightShin.rotation.x,
          skirtFlutter
            ? -0.42
            : -Math.max(0, sinP) * intensity * 0.88 -
                Math.max(0, -sinP) * intensity * 0.18,
          14,
          dt,
        ),
        -2.2,
        0,
      );
      // Cycle 40: Graceful dainty inward ballet/runway line for feminine cast vs. grounded stance for masculine!
      leftLeg.rotation.z = damp(
        leftLeg.rotation.z,
        skirtFlutter ? 0.08 : isFeminine ? 0.056 : isBroad ? -0.075 : -0.035,
        12,
        dt,
      );
      rightLeg.rotation.z = damp(
        rightLeg.rotation.z,
        skirtFlutter ? -0.08 : isFeminine ? -0.056 : isBroad ? 0.075 : 0.035,
        12,
        dt,
      );

      if (skirtFlutter) {
        leftArm.rotation.x = damp(leftArm.rotation.x, 0.34, 14, dt);
        rightArm.rotation.x = damp(rightArm.rotation.x, 0.34, 14, dt);
        leftArm.rotation.z = damp(leftArm.rotation.z, 0.22, 14, dt);
        rightArm.rotation.z = damp(rightArm.rotation.z, -0.22, 14, dt);
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.28, 14, dt),
          0.06,
          2.25,
        );
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 0.28, 14, dt),
          0.06,
          2.25,
        );
      } else if (!isAction) {
        // Cycle 29: Graceful Maiden Charmed Pose (hands delicately clasped/cupping rosy cheeks!)
        // & Elegant Feminine Idol S-Curve Poise!
        leftArm.rotation.x = damp(
          leftArm.rotation.x,
          expression === 'charmed'
            ? isFeminine
              ? 0.92 + Math.sin(t * 3.6) * 0.06
              : 0.42
            : femContrapposto
              ? 0.18 + breath * 0.03
              : -sinP * intensity * (isFeminine ? 0.58 : 0.92),
          14,
          dt,
        );
        rightArm.rotation.x = damp(
          rightArm.rotation.x,
          expression === 'charmed'
            ? isFeminine
              ? 0.92 - Math.sin(t * 3.6) * 0.06
              : 0.42
            : femContrapposto
              ? 0.12 - breath * 0.025
              : sinP * intensity * (isFeminine ? 0.58 : 0.92),
          14,
          dt,
        );
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(
            leftFore.rotation.x,
            expression === 'charmed'
              ? isFeminine
                ? 1.72
                : 1.28
              : femContrapposto
                ? 0.88 + breath * 0.04
                : (isFeminine ? 0.46 : 0.22) + intensity * 0.52,
            12,
            dt,
          ),
          0.06,
          2.25,
        );
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(
            rightFore.rotation.x,
            expression === 'charmed'
              ? isFeminine
                ? 1.72
                : 1.28
              : femContrapposto
                ? 0.44 + breath * 0.03
                : (isFeminine ? 0.46 : 0.22) + intensity * 0.52,
            12,
            dt,
          ),
          0.06,
          2.25,
        );
        leftArm.rotation.z = damp(
          leftArm.rotation.z,
          expression === 'charmed'
            ? isFeminine
              ? 0.34
              : 0.22
            : femContrapposto
              ? -0.24 - breath * 0.02
              : (isFeminine ? -0.16 : isBroad ? -0.18 : -0.09) - breath * 0.02,
          10,
          dt,
        );
        rightArm.rotation.z = damp(
          rightArm.rotation.z,
          expression === 'charmed'
            ? isFeminine
              ? -0.34
              : -0.22
            : femContrapposto
              ? 0.14 + breath * 0.02
              : (isFeminine ? 0.16 : isBroad ? 0.18 : 0.09) + breath * 0.02,
          10,
          dt,
        );
      } else {
        rightArm.rotation.x = damp(
          rightArm.rotation.x,
          0.45 + Math.abs(Math.sin(t * 11)) * 1.15,
          16,
          dt,
        );
        rightFore.rotation.x = THREE.MathUtils.clamp(
          damp(rightFore.rotation.x, 0.65, 14, dt),
          0.06,
          2.25,
        );
        leftArm.rotation.x = damp(
          leftArm.rotation.x,
          Math.sin(t * 11) * 0.45,
          14,
          dt,
        );
        leftFore.rotation.x = THREE.MathUtils.clamp(
          damp(leftFore.rotation.x, 0.75, 14, dt),
          0.06,
          2.25,
        );
      }

      if (hatMountRef.current) {
        const targetHatPitch =
          expression === 'alert'
            ? 0.06
            : expression === 'stunned'
              ? 0.24
              : 0.1 + intensity * 0.05;
        const targetHatRoll =
          expression === 'stunned' ? 0.28 : sinP * 0.045 * intensity;
        const targetHatY =
          expression === 'alert'
            ? 0.345 + Math.abs(Math.sin(t * 14)) * 0.022
            : 0.322;
        hatMountRef.current.position.y = damp(
          hatMountRef.current.position.y,
          targetHatY,
          14,
          dt,
        );
        hatMountRef.current.rotation.x = damp(
          hatMountRef.current.rotation.x,
          targetHatPitch,
          14,
          dt,
        );
        hatMountRef.current.rotation.z = damp(
          hatMountRef.current.rotation.z,
          targetHatRoll,
          14,
          dt,
        );
      }
    }

    // === REAL-TIME MULTI-PANEL CLOTH & HAIR PHYSICS STEP ===
    const cs = clothStateRef.current;
    stepCharacterCloth(cs, {
      dt,
      time: t,
      speedNorm: clothSpeedNorm,
      strideSin: clothStrideSin,
      leftLegX: leftLeg.rotation.x,
      rightLegX: rightLeg.rotation.x,
      rightLegZ: rightLeg.rotation.z,
      spinEnergy: clothSpinEnergy,
      windGust: clothGust,
      flareScale: cosplay === 'starlight_leotard' ? 1.25 : 1.0,
    });

    // Apply 10-panel pleated skirt rotations (negative X flares radially OUTWARD along local +Z!)
    if (hasSkirt) {
      for (let i = 0; i < SKIRT_PANEL_COUNT; i++) {
        const grp = skirtPanelRefs.current[i];
        if (!grp) continue;
        const p = cs.skirt[i];
        grp.rotation.x = -p.lift;
        grp.rotation.z = p.sway;
      }
    }

    // Apply 4-panel split coat-tail rotations
    if (hasCoatTails) {
      for (let i = 0; i < COAT_PANEL_COUNT; i++) {
        const grp = coatPanelRefs.current[i];
        if (!grp) continue;
        const c = cs.coat[i];
        grp.rotation.x = -c.lift;
        grp.rotation.z = c.sway;
      }
    }

    // Apply 2-segment chained silk necktie / scarf / sash rotations
    if (tieUpperRef.current) {
      // Front tie/scarf hangs on -Z chest, so POSITIVE X lifts forward away from chest (never clips in!)
      tieUpperRef.current.rotation.x = cs.tieUpper;
      tieUpperRef.current.rotation.z = cs.tieSide * 0.7;
    }
    if (tieLowerRef.current) {
      tieLowerRef.current.rotation.x = cs.tieLower;
      tieLowerRef.current.rotation.z = cs.tieSide * 0.95;
    }

    // Apply 5-strand curved flowing hair rotations
    for (let i = 0; i < 3; i++) {
      const hg = hairBackRefs.current[i];
      if (!hg) continue;
      hg.rotation.x = cs.hairBack[i];
      hg.rotation.z = (i - 1) * 0.08 + cs.tieSide * 0.25;
    }
    for (let i = 0; i < 2; i++) {
      const sg = hairSideRefs.current[i];
      if (!sg) continue;
      sg.rotation.z = cs.hairSide[i];
      sg.rotation.x = -Math.abs(cs.hairSide[i]) * 0.25;
    }

    // Apply dangling pearl/gold earring pendulum physics
    for (let i = 0; i < 2; i++) {
      const eg = earringRefs.current[i];
      if (!eg) continue;
      eg.rotation.z = cs.earringSway * (i === 0 ? 1 : -1) * 0.85;
      eg.rotation.x = Math.abs(cs.earringSway) * 0.35 + clothSpeedNorm * 0.28;
    }

    // Apply cute bouncy crown ahoge hair strand
    if (ahogeRef.current) {
      ahogeRef.current.rotation.z = cs.ahogeBounce * 0.72;
      ahogeRef.current.rotation.x = -cs.ahogeBounce * 0.45 - clothSpeedNorm * 0.22;
    }

    // Apply twin flowing satin waist-bow streamer tails (+Z trailing!)
    for (let i = 0; i < 2; i++) {
      const bg = bowTailRefs.current[i];
      if (!bg) continue;
      const sideSign = i === 0 ? -1 : 1;
      bg.rotation.x = -cs.bowTailLift;
      bg.rotation.z = sideSign * 0.16 + cs.bowTailSway * (0.85 + i * 0.22);
    }
    // Cycle 36: Sheer Organza Rear Waist Train trailing gracefully in over-the-shoulder view!
    if (organzaTrainRef.current) {
      organzaTrainRef.current.rotation.x = -cs.bowTailLift * 0.82 - clothSpeedNorm * 0.28;
      organzaTrainRef.current.rotation.z = cs.bowTailSway * 0.65;
    }
    // Cycle 40: Orbiting Sakura-Pearl Sparkle Aura when feminine character is charmed / happy / stage idol!
    if (charmAuraRef.current) {
      charmAuraRef.current.rotation.y = t * 1.45;
      charmAuraRef.current.position.y = Math.sin(t * 2.4) * 0.08;
    }

    // === P0 SYNC 12-BONE UNIFIED SKINNED BODY SKELETON (ZERO ALLOCATIONS!) ===
    const bones = skinnedBody.bones;
    bones[BONE_PELVIS].position.copy(pelvis.position);
    bones[BONE_PELVIS].rotation.copy(pelvis.rotation);

    bones[BONE_TORSO].rotation.copy(torso.rotation);
    bones[BONE_TORSO].scale.copy(torso.scale);

    // Split head rotation 42% Neck / 58% Head for organic smooth cervical twist!
    bones[BONE_NECK].rotation.set(
      head.rotation.x * 0.42,
      head.rotation.y * 0.42,
      head.rotation.z * 0.42,
    );
    bones[BONE_NECK].scale.setScalar(firstPersonMode ? 0.001 : 1);
    bones[BONE_HEAD].rotation.set(
      head.rotation.x * 0.58,
      head.rotation.y * 0.58,
      head.rotation.z * 0.58,
    );

    bones[BONE_ARM_L].rotation.copy(leftArm.rotation);
    bones[BONE_FORE_L].rotation.copy(leftFore.rotation);
    bones[BONE_ARM_R].rotation.copy(rightArm.rotation);
    bones[BONE_FORE_R].rotation.copy(rightFore.rotation);

    bones[BONE_LEG_L].rotation.copy(leftLeg.rotation);
    bones[BONE_SHIN_L].rotation.copy(leftShin.rotation);
    bones[BONE_LEG_R].rotation.copy(rightLeg.rotation);
    bones[BONE_SHIN_R].rotation.copy(rightShin.rotation);

    // === P0 & CYCLE 60: REAL-TIME 3D EYE GAZE + LIVING HEAD MICRO-TRACKING ===
    const gs = gazeStateRef.current;
    let targetYaw = 0;
    let targetPitch = 0;
    let targetHeadYaw = 0;
    let targetHeadPitch = 0;

    if (reactionKind === 'peek_search') {
      // Rapid suspicious left-right flashlight scan beneath cover!
      targetYaw = Math.sin(t * 6.4) * 0.105;
      targetPitch = -0.025 + Math.cos(t * 3.2) * 0.018;
    } else if (resolvedExpression === 'stunned') {
      // Dizzy circling eyes!
      targetYaw = Math.cos(t * 6.5) * 0.05;
      targetPitch = Math.sin(t * 6.5) * 0.035;
    } else if (!firstPersonMode) {
      // Track live 3D gaze target (Player face for NPCs, or active 3D Camera for close-ups/Player!)
      const worldTarget = gazeTargetRef?.current ?? camera.position;
      _gazeInvMat.copy(head.matrixWorld).invert();
      _gazeLocalPos.copy(worldTarget).applyMatrix4(_gazeInvMat);
      const lx = _gazeLocalPos.x;
      const ly = _gazeLocalPos.y - faceSet.eyeY;
      const lz = _gazeLocalPos.z;
      const distSq = lx * lx + ly * ly + lz * lz;
      // Only lock eyes if target is in front of face (-Z) and within 13m
      if (lz < -0.18 && distSq < 169) {
        const horizAng = Math.atan2(lx, -lz);
        const vertAng = Math.atan2(ly, -lz);
        if (Math.abs(horizAng) < 1.25) {
          targetYaw = THREE.MathUtils.clamp(horizAng * 0.15, -0.09, 0.09);
          targetPitch = THREE.MathUtils.clamp(vertAng * 0.11, -0.05, 0.05);
          // Cycle 60: Subtle graceful head micro-follow toward gaze target so characters never look stiff-necked!
          if (!knockedDown && activeDefeat === 'none' && reactionKind === 'none') {
            targetHeadYaw = THREE.MathUtils.clamp(-horizAng * 0.16, -0.22, 0.22);
            targetHeadPitch = THREE.MathUtils.clamp(vertAng * 0.1, -0.1, 0.12);
          }
        }
      }
      // Subtle living micro-saccade drift so eyes feel genuinely alive
      targetYaw += Math.sin(t * 1.65 + blinkSeedRef.current) * 0.012;
      targetPitch += Math.cos(t * 1.25 + blinkSeedRef.current * 1.7) * 0.007;
    }

    gs.yaw = damp(gs.yaw, targetYaw, 13, dt);
    gs.pitch = damp(gs.pitch, targetPitch, 13, dt);
    gs.headYaw = damp(gs.headYaw, targetHeadYaw, 5.5, dt);
    gs.headPitch = damp(gs.headPitch, targetHeadPitch, 5.5, dt);

    if (!firstPersonMode && !knockedDown && activeDefeat === 'none' && reactionKind === 'none') {
      head.rotation.y += gs.headYaw * 0.28;
      head.rotation.x += gs.headPitch * 0.28;
      bones[BONE_NECK].rotation.y = head.rotation.y * 0.42;
      bones[BONE_HEAD].rotation.y = head.rotation.y * 0.58;
      bones[BONE_NECK].rotation.x = head.rotation.x * 0.42;
      bones[BONE_HEAD].rotation.x = head.rotation.x * 0.58;
    }

    // Cycle 14 & 19: Sparkling jewel-iris living pulse + gaze tracking!
    const irisPulse =
      resolvedExpression === 'charmed'
        ? 1.03 + Math.sin(t * 5.6) * 0.035
        : 1.0 + Math.sin(t * 2.8 + blinkSeedRef.current) * 0.012;
    if (irisLRef.current) {
      irisLRef.current.rotation.order = 'YXZ';
      irisLRef.current.rotation.y = faceSet.eyeTheta - gs.yaw;
      irisLRef.current.rotation.x = gs.pitch;
      irisLRef.current.scale.setScalar(irisPulse);
    }
    if (irisRRef.current) {
      irisRRef.current.rotation.order = 'YXZ';
      irisRRef.current.rotation.y = -faceSet.eyeTheta - gs.yaw;
      irisRRef.current.rotation.x = gs.pitch;
      irisRRef.current.scale.setScalar(irisPulse);
    }
    const specShimmer =
      0.94 + Math.sin(t * 5.2 + blinkSeedRef.current) * 0.09 + (resolvedExpression === 'charmed' ? 0.08 : 0);
    const specDriftY = Math.sin(t * 3.1 + blinkSeedRef.current) * 0.012;
    const specDriftX = Math.cos(t * 2.4 + blinkSeedRef.current) * 0.008;
    if (irisSpecLRef.current) {
      irisSpecLRef.current.rotation.order = 'YXZ';
      irisSpecLRef.current.rotation.y = faceSet.eyeTheta - gs.yaw * 0.72 + specDriftY;
      irisSpecLRef.current.rotation.x = gs.pitch * 0.72 + specDriftX;
      irisSpecLRef.current.scale.setScalar(specShimmer);
    }
    if (irisSpecRRef.current) {
      irisSpecRRef.current.rotation.order = 'YXZ';
      irisSpecRRef.current.rotation.y = -faceSet.eyeTheta - gs.yaw * 0.72 + specDriftY;
      irisSpecRRef.current.rotation.x = gs.pitch * 0.72 + specDriftX;
      irisSpecRRef.current.scale.setScalar(specShimmer);
    }

    // Smooth Elastic Blinking + Cycle 19 Adorable Occasional Feminine Playful Wink!
    const blinkCycle = (t + blinkSeedRef.current) % 4.1;
    const blinkWave =
      !knockedDown &&
      resolvedExpression !== 'alert' &&
      resolvedExpression !== 'happy' &&
      blinkCycle > 3.92
        ? Math.sin(((blinkCycle - 3.92) / 0.18) * Math.PI)
        : 0;
    const winkCycle = (t + blinkSeedRef.current * 1.9) % 7.2;
    const playfulWink =
      isFeminine &&
      !knockedDown &&
      (resolvedExpression === 'charmed' || resolvedExpression === 'normal') &&
      winkCycle > 6.65
        ? Math.sin(((winkCycle - 6.65) / 0.55) * Math.PI) * 0.92
        : 0;
    const baseLid =
      resolvedExpression === 'happy'
        ? 0.94
        : resolvedExpression === 'alert' || reactionKind === 'surprise_jump'
          ? 0.04
          : resolvedExpression === 'sneak' || reactionKind === 'peek_search'
            ? 0.34
            : resolvedExpression === 'charmed'
              ? 0.22 + Math.sin(t * 3.4) * 0.08
              : 0.08;
    const targetLid = Math.min(1.0, Math.max(baseLid, blinkWave));
    gs.lidClose = damp(gs.lidClose, targetLid, blinkWave > 0.1 ? 36 : 14, dt);

    // Cycle 71: Cleanly hide eyelid curtain when eyes are wide open (ZERO double-lash bar artifact!)
    const lidLVal = Math.max(0.03, gs.lidClose);
    const lidRVal = Math.max(0.03, Math.max(gs.lidClose, playfulWink));
    if (eyelidLRef.current) {
      eyelidLRef.current.visible = lidLVal > 0.13;
      eyelidLRef.current.scale.y = lidLVal;
    }
    if (eyelidRRef.current) {
      eyelidRRef.current.visible = lidRVal > 0.13;
      eyelidRRef.current.scale.y = lidRVal;
    }

    // Smooth Articulated 3D Eyebrows (height + angle morph per mood!)
    const isAngryBrow =
      resolvedExpression === 'alert' ||
      reactionKind === 'peek_search' ||
      resolvedExpression === 'sneak';
    const isWorriedBrow =
      resolvedExpression === 'stunned' ||
      activeDefeat === 'despair' ||
      activeDefeat === 'arrest' ||
      reactionKind === 'hat_shock';
    const isWarmBrow =
      resolvedExpression === 'charmed' || resolvedExpression === 'happy';

    const browOffsetY = isAngryBrow
      ? -0.011
      : isWarmBrow
        ? 0.01
        : isWorriedBrow
          ? 0.008
          : 0;
    const browTilt =
      resolvedExpression === 'alert' || reactionKind === 'peek_search'
        ? -0.26
        : resolvedExpression === 'sneak'
          ? -0.15
          : isWorriedBrow
            ? 0.24
            : isWarmBrow
              ? 0.12
              : isFeminine
                ? 0.06
                : -0.04;
    if (browLRef.current) {
      browLRef.current.position.y = damp(
        browLRef.current.position.y,
        faceSet.browAnchorL[1] + browOffsetY,
        14,
        dt,
      );
      browLRef.current.rotation.z = damp(
        browLRef.current.rotation.z,
        browTilt,
        14,
        dt,
      );
    }
    if (browRRef.current) {
      browRRef.current.position.y = damp(
        browRRef.current.position.y,
        faceSet.browAnchorR[1] + browOffsetY,
        14,
        dt,
      );
      browRRef.current.rotation.z = damp(
        browRRef.current.rotation.z,
        -browTilt,
        14,
        dt,
      );
    }

    // Cycle 64 & 70: Expressive Natural Wide-Mouth Breathing, Speech & Smile Morph Sync!
    const speakPulse =
      resolvedExpression === 'alert' ||
      reactionKind === 'peek_search' ||
      reactionKind === 'surprise_jump'
        ? 0.16 * Math.abs(Math.sin(t * 9.5))
        : resolvedExpression === 'charmed' || resolvedExpression === 'happy'
          ? 0.07 * Math.sin(t * 4.2)
          : 0;
    const idleSmileBreath =
      resolvedExpression === 'normal' && isFeminine
        ? Math.sin(t * 1.8 + blinkSeedRef.current) * 0.035
        : 0;
    if (mouthRef.current) {
      const mScaleX =
        resolvedExpression === 'happy'
          ? 1.08 + speakPulse * 0.35
          : resolvedExpression === 'charmed'
            ? 1.05 + speakPulse * 0.3
            : resolvedExpression === 'alert'
              ? 0.98
              : 1.02 + idleSmileBreath;
      const mScaleY =
        resolvedExpression === 'alert'
          ? 1.12 + speakPulse * 1.35
          : resolvedExpression === 'happy' || resolvedExpression === 'charmed'
            ? 1.04 + speakPulse
            : 0.98 + breath * 0.035;
      mouthRef.current.scale.x = damp(mouthRef.current.scale.x, mScaleX, 16, dt);
      mouthRef.current.scale.y = damp(mouthRef.current.scale.y, mScaleY, 16, dt);
    }

    const headMesh = headMeshRef.current;
    if (headMesh && headMesh.morphTargetInfluences) {
      const inf = headMesh.morphTargetInfluences;
      inf[MORPH_SMILE] = damp(
        inf[MORPH_SMILE],
        resolvedExpression === 'happy' || resolvedExpression === 'charmed'
          ? 0.96
          : resolvedExpression === 'normal'
            ? isFeminine
              ? 0.54 + idleSmileBreath * 1.6
              : 0.3
            : 0,
        10,
        dt,
      );
      inf[MORPH_OPEN_MOUTH] = damp(
        inf[MORPH_OPEN_MOUTH],
        resolvedExpression === 'alert' || reactionKind === 'surprise_jump'
          ? 0.85 + speakPulse
          : resolvedExpression === 'happy' || resolvedExpression === 'charmed'
            ? 0.36
            : 0,
        12,
        dt,
      );
      inf[MORPH_BROW_ANGRY] = damp(
        inf[MORPH_BROW_ANGRY],
        resolvedExpression === 'alert' || reactionKind === 'peek_search'
          ? 0.9
          : resolvedExpression === 'sneak'
            ? 0.45
            : 0,
        10,
        dt,
      );
      inf[MORPH_BROW_SAD] = damp(
        inf[MORPH_BROW_SAD],
        isWorriedBrow ? 0.85 : 0,
        10,
        dt,
      );
      inf[MORPH_CHEEK_PUFF] = damp(
        inf[MORPH_CHEEK_PUFF],
        resolvedExpression === 'charmed' || skirtFlutter ? 0.72 : 0,
        10,
        dt,
      );
    }
  });

  const skirtWaistY = cosplay === 'starlight_leotard' ? 0.95 : 0.945;
  const skirtRadiusX = isFeminine ? 0.148 : isBroad ? 0.205 : 0.172;
  const skirtRadiusZ = isFeminine ? 0.132 : isBroad ? 0.185 : 0.155;
  const skirtLenScale =
    cosplay === 'starlight_leotard'
      ? 0.66
      : cosplay === 'idol_stage'
        ? 0.86
        : 1.0;

  return (
    <group ref={ref} position={position} rotation={rotation}>
      {/* Grounded Soft Contact Shadow Disc */}
      {showContactShadow && (
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry
            args={[isBroad ? 0.48 : isFeminine ? 0.36 : 0.42, 20]}
          />
          <meshBasicMaterial
            color="#020617"
            transparent
            opacity={0.36}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* === P0 UNIFIED SINGLE-PIECE 12-BONE SKINNED MESH BODY (ZERO JOINT BALLS / ZERO SEAMS!) === */}
      <primitive object={skinnedBody.mesh} />

      {/* Bone-Synced Accessory & Cloth Attachment Rig (pelvis -> torso -> head / hands / shoes) */}
      <group ref={pelvisRef}>

        {/* === 10-PANEL REAL-TIME S-WAVE FLUTTERING PLEATED SKIRT + CYCLE 25 2-TIER COUTURE FRILLS === */}
        {hasSkirt && (
          <group position={[0, skirtWaistY, 0]}>
            {/* Cycle 25: Upper Tiered Scalloped Peplum Over-Skirt Ruffle crowning the waistline! */}
            {isFeminine && (
              <mesh
                geometry={bank.skirtOverFrill}
                position={[0, 0.015, 0]}
                scale={[1.02, Math.max(0.82, skirtLenScale), 1.02]}
                castShadow={castShadow}>
                <meshPhysicalMaterial
                  color={isRareCosplay ? '#fde047' : colors.lightTrim}
                  roughness={0.62}
                  sheen={0.74}
                  sheenColor="#ffffff"
                  side={THREE.DoubleSide}
                  onBeforeCompile={petticoatShaderCompile}
                  customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                />
              </mesh>
            )}
            {/* Delicate 64-Seg Scalloped Lace Petticoat Ruffle Layer beneath outer pleated panels */}
            <mesh
              geometry={bank.petticoatRuffle}
              position={[0, -0.02, 0]}
              scale={[1.0, skirtLenScale * 1.04, 1.0]}>
              <meshPhysicalMaterial
                color={isRareCosplay ? '#fffbeb' : '#fff5f8'}
                roughness={0.72}
                sheen={0.68}
                sheenColor="#ffffff"
                side={THREE.DoubleSide}
                onBeforeCompile={petticoatShaderCompile}
                customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
              />
            </mesh>
            {SKIRT_PANEL_ANGLES.map((phi, idx) => {
              const px = Math.sin(phi) * skirtRadiusX;
              const pz = Math.cos(phi) * skirtRadiusZ;
              return (
                <group
                  key={idx}
                  position={[px, 0, pz]}
                  rotation={[0, phi, 0]}>
                  <group
                    ref={(el) => {
                      skirtPanelRefs.current[idx] = el;
                    }}>
                    <mesh
                      geometry={bodyGeo.skirtPanel}
                      scale={[1.06, skirtLenScale, 1.0]}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={skirtTex ?? undefined}
                        color={skirtTex ? '#ffffff' : colors.skirtCol}
                        normalMap={skirtNormalMap ?? undefined}
                        normalScale={SKIRT_NORMAL_SCALE}
                        roughnessMap={roughMap ?? undefined}
                        roughness={isRareCosplay ? 0.62 : 0.8}
                        metalness={0.02}
                        sheen={isRareCosplay ? 0.72 : 0.52}
                        sheenRoughness={0.6}
                        sheenColor={
                          isRareCosplay ? '#fef08a' : colors.lightTrim
                        }
                        side={THREE.DoubleSide}
                        onBeforeCompile={skirtShaderCompile}
                        customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                      />
                    </mesh>
                  </group>
                </group>
              );
            })}
          </group>
        )}

        {/* Cycle 8: Couture Sculpted Satin Waist Bow (Curved Teardrop Loops + Pearl Brooch + Fluttering Streamers!) */}
        {(hasSkirt || cosplay === 'starlight_leotard' || cosplay === 'idol_stage') && (
          <group position={[0, 0.945, isFeminine ? 0.135 : 0.17]}>
            {/* Sculpted Curved Satin Bow Ears (Left & Right — ZERO rigid cone triangles!) */}
            <mesh
              geometry={bank.satinBowLoop}
              position={[-0.012, 0.006, 0.018]}
              rotation={[0.08, 0.24, 0.14]}
              scale={[-1.15, 1.15, 1.15]}
              castShadow={castShadow}>
              <meshPhysicalMaterial
                color={isRareCosplay ? '#facc15' : colors.neckRibbonCol}
                roughness={0.42}
                sheen={0.82}
                sheenColor="#ffffff"
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh
              geometry={bank.satinBowLoop}
              position={[0.012, 0.006, 0.018]}
              rotation={[0.08, -0.24, -0.14]}
              scale={[1.15, 1.15, 1.15]}
              castShadow={castShadow}>
              <meshPhysicalMaterial
                color={isRareCosplay ? '#facc15' : colors.neckRibbonCol}
                roughness={0.42}
                sheen={0.82}
                sheenColor="#ffffff"
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Satin center knot + Luminous Pearl & Gold Brooch */}
            <mesh position={[0, 0.005, 0.028]} scale={[0.9, 1.05, 0.72]}>
              <sphereGeometry args={[0.03, 12, 10]} />
              <meshPhysicalMaterial
                color={isRareCosplay ? '#facc15' : colors.neckRibbonCol}
                roughness={0.42}
                sheen={0.8}
              />
            </mesh>
            <mesh position={[0, 0.005, 0.048]}>
              <sphereGeometry args={[0.015, 10, 8]} />
              <meshPhysicalMaterial
                color="#fff1f2"
                emissive="#fda4af"
                emissiveIntensity={0.28}
                roughness={0.14}
                clearcoat={0.9}
              />
            </mesh>
            {/* Twin Long Fluttering Satin Streamer Tails with GPU S-Wave Shader! */}
            {([-1, 1] as const).map((side, idx) => (
              <group
                key={side}
                ref={(el) => {
                  bowTailRefs.current[idx] = el;
                }}
                position={[side * 0.035, -0.01, 0.03]}
                rotation={[0, side * 0.18, 0]}>
                <mesh
                  geometry={bank.waistBowTail}
                  scale={[1, isRareCosplay ? 1.15 : 0.96, 1]}
                  castShadow={castShadow}>
                  <meshPhysicalMaterial
                    color={isRareCosplay ? '#facc15' : colors.neckRibbonCol}
                    roughness={0.48}
                    sheen={0.78}
                    sheenColor="#ffffff"
                    side={THREE.DoubleSide}
                    onBeforeCompile={ribbonShaderCompile}
                    customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                  />
                </mesh>
              </group>
            ))}
            {/* Cycle 36: Ethereal Sheer Organza Rear Waist Train trailing gracefully in shoulder-cam! */}
            {isFeminine && damageTier < 2 && (
              <group ref={organzaTrainRef} position={[0, -0.015, 0.02]}>
                <mesh geometry={bank.organzaTrain}>
                  <meshPhysicalMaterial
                    color={isRareCosplay ? '#fef9c3' : '#fff1f5'}
                    emissive={isRareCosplay ? '#fde047' : '#fbcfe8'}
                    emissiveIntensity={0.14}
                    transparent
                    opacity={0.46}
                    roughness={0.35}
                    sheen={0.9}
                    sheenColor="#ffffff"
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    onBeforeCompile={petticoatShaderCompile}
                    customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                  />
                </mesh>
              </group>
            )}
          </group>
        )}

        {/* Cycle 40: Orbiting Sakura-Pearl Sparkle Aura on Charmed / Happy / Stage Idol Heroines! */}
        {isFeminine &&
          !knockedDown &&
          (resolvedExpression === 'charmed' ||
            resolvedExpression === 'happy' ||
            isRareCosplay) && (
            <group ref={charmAuraRef} position={[0, 1.15, 0]}>
              {[0, 1, 2, 3, 4].map((ai) => {
                const ang = (ai / 5) * Math.PI * 2;
                const rad = 0.42 + (ai % 2) * 0.08;
                const hy = (ai - 2) * 0.16;
                return (
                  <mesh
                    key={`aura_${ai}`}
                    position={[Math.cos(ang) * rad, hy, Math.sin(ang) * rad]}
                    rotation={[ai * 0.5, ang, 0.35]}>
                    {ai % 2 === 0 ? (
                      <octahedronGeometry args={[0.024, 0]} />
                    ) : (
                      <sphereGeometry args={[0.016, 6, 6]} />
                    )}
                    <meshBasicMaterial
                      color={
                        ai % 3 === 0
                          ? '#fbcfe8'
                          : ai % 3 === 1
                            ? '#fef08a'
                            : '#ffffff'
                      }
                      transparent
                      opacity={0.78}
                    />
                  </mesh>
                );
              })}
            </group>
          )}

        {/* Cycle 12: Slim Couture Corset Belt + Sculpted Heart-Gem Brooch Clasp for Feminine (vs. Tactical Belt for Masculine!) */}
        <mesh
          position={[0, 0.965, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          castShadow={castShadow}>
          <torusGeometry
            args={[
              isFeminine ? 0.118 : isBroad ? 0.215 : 0.175,
              isFeminine ? 0.017 : 0.026,
              10,
              28,
            ]}
          />
          <meshStandardMaterial
            color={isFeminine ? (isRareCosplay ? '#facc15' : '#2e1065') : '#18181b'}
            roughness={isFeminine ? 0.28 : 0.36}
            metalness={isFeminine ? 0.34 : 0.22}
          />
        </mesh>
        {isFeminine ? (
          <group position={[0, 0.965, -0.128]}>
            <mesh geometry={bank.heartBrooch} scale={[1.05, 1.05, 1.0]}>
              <meshStandardMaterial
                color="#facc15"
                emissive="#a16207"
                emissiveIntensity={0.28}
                metalness={0.9}
                roughness={0.16}
              />
            </mesh>
            <mesh geometry={bank.heartBrooch} position={[0, 0, -0.008]} scale={[0.66, 0.66, 0.8]}>
              <meshPhysicalMaterial
                color={colors.neckRibbonCol}
                emissive={colors.neckRibbonCol}
                emissiveIntensity={0.42}
                roughness={0.12}
                clearcoat={0.95}
              />
            </mesh>
          </group>
        ) : (
          <mesh position={[0, 0.965, isBroad ? -0.22 : -0.18]}>
            <boxGeometry args={[0.082, 0.062, 0.024]} />
            <meshStandardMaterial
              color={characterStyle === 'player' ? '#e2e8f0' : '#facc15'}
              metalness={0.88}
              roughness={0.18}
            />
          </mesh>
        )}

        {/* Officer Utility Belt Pouches (omitted on feminine skirts so graceful hourglass silhouette stays sleek!) */}
        {!isFeminine &&
          (characterStyle === 'guard' ||
            characterStyle === 'warden' ||
            characterStyle === 'director') && (
            <>
              <mesh position={[-0.21, 0.93, 0.02]}>
                <boxGeometry args={[0.064, 0.095, 0.088]} />
                <meshStandardMaterial color="#0f172a" roughness={0.42} />
              </mesh>
              <mesh position={[0.21, 0.93, 0.02]}>
                <boxGeometry args={[0.064, 0.095, 0.088]} />
                <meshStandardMaterial color="#0f172a" roughness={0.42} />
              </mesh>
            </>
          )}

        {/* === 4-PANEL REAL-TIME SPLIT FLOWING COAT-TAILS (ZERO solid box planks!) === */}
        {hasCoatTails && (
          <group position={[0, 0.945, 0]}>
            {COAT_PANEL_LAYOUT.map((cp, idx) => (
              <group
                key={idx}
                position={[
                  cp.x * (isBroad ? 1.18 : isFeminine ? 0.94 : 1.02),
                  0,
                  cp.z * (isBroad ? 1.14 : 1.0),
                ]}
                rotation={[0, cp.phi, 0]}>
                <group
                  ref={(el) => {
                    coatPanelRefs.current[idx] = el;
                  }}>
                  {/* Outer Tailored Coat Cloth (with GPU S-Wave Flowing Hem!) */}
                  <mesh
                    geometry={bank.coatTailPanel}
                    scale={[cp.widthScale, cp.lenScale, 1]}
                    castShadow={castShadow}>
                    <meshPhysicalMaterial
                      color={colors.coatOuterCol}
                      normalMap={skirtNormalMap ?? undefined}
                      normalScale={SKIRT_NORMAL_SCALE}
                      roughnessMap={roughMap ?? undefined}
                      roughness={0.82}
                      metalness={0.02}
                      sheen={0.42}
                      sheenRoughness={0.72}
                      sheenColor={colors.lightTrim}
                      side={THREE.DoubleSide}
                      onBeforeCompile={coatShaderCompile}
                      customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                    />
                  </mesh>
                  {/* Contrast Silk Inner Lining Layer */}
                  <mesh
                    geometry={bank.coatTailPanel}
                    position={[0, 0, -0.008]}
                    scale={[cp.widthScale * 0.95, cp.lenScale * 0.97, 1]}>
                    <meshPhysicalMaterial
                      color={colors.coatInnerCol}
                      roughness={0.62}
                      sheen={0.6}
                      sheenRoughness={0.55}
                      side={THREE.BackSide}
                      onBeforeCompile={coatShaderCompile}
                      customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                    />
                  </mesh>
                </group>
              </group>
            ))}
          </group>
        )}

        {/* === BONE-SYNCED UPPER BODY ATTACHMENTS (pivots from waist Y = 0.96) === */}
        <group ref={torsoRef} position={[0, 0.96, 0]}>

          {/* 3D Sculpted Tailored Jacket Collar & V-Neck Lapels (hidden when rare cosplay or heavily battle-disheveled!) */}
          {!isRareCosplay &&
            damageTier < 2 &&
            (characterStyle === 'guard' ||
              characterStyle === 'warden' ||
              characterStyle === 'director' ||
              characterStyle === 'vip' ||
              characterStyle === 'suit' ||
              characterStyle === 'ally') && (
              <mesh
                geometry={bank.jacketLapelCollar}
                scale={[isFeminine ? 0.96 : isBroad ? 1.18 : 1.05, 1.0, 1.0]}
                castShadow={castShadow}>
                <meshPhysicalMaterial
                  color={
                    characterStyle === 'director'
                      ? '#9f1239'
                      : colors.darkTrim
                  }
                  roughnessMap={roughMap ?? undefined}
                  roughness={0.76}
                  sheen={0.48}
                  sheenColor={colors.lightTrim}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

          {/* 😇 Angel Ascension Feathered Wings (only visible during Angel Game Over Cutscene!) */}
          {isAngel && (
            <group position={[0, 0.4, 0.18]}>
              {([-1, 1] as const).map((side) => (
                <group
                  key={side}
                  ref={side < 0 ? angelWingLRef : angelWingRRef}
                  position={[side * 0.1, 0, 0]}>
                  {[
                    [0.24, 0.14, 0.24, 0.11, 0.22],
                    [0.44, 0.06, 0.34, 0.1, 0.18],
                    [0.34, -0.1, 0.28, 0.09, 0.12],
                    [0.2, -0.22, 0.22, 0.08, 0.04],
                  ].map(([wx, wy, wLen, wThick, rot], fi) => (
                    <mesh
                      key={fi}
                      position={[side * wx, wy, 0.04]}
                      rotation={[0, 0, side * rot]}
                      scale={[wLen / 0.12, wThick / 0.12, 0.28]}>
                      <sphereGeometry args={[0.12, 12, 8]} />
                      <meshStandardMaterial
                        color="#ffffff"
                        emissive="#fef9c3"
                        emissiveIntensity={0.45}
                        roughness={0.45}
                      />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          )}

          {/* === Cycle 16: COUTURE LACE JABOT & SATIN CHEST BOW (Feminine) vs. CHAINED NECKTIE (Masculine) === */}
          {damageTier < 2 && !isRareCosplay && (
            <group
              ref={tieUpperRef}
              position={[
                0,
                isFeminine
                  ? 0.505
                  : characterStyle === 'director' ||
                      characterStyle === 'ally' ||
                      characterStyle === 'vip'
                    ? 0.525
                    : 0.505,
                isFeminine ? -0.165 : isBroad ? -0.235 : -0.195,
              ]}>
              {isFeminine ? (
                <>
                  {/* 3-Tier Scalloped Victorian-Anime Ivory Lace Jabot Ruffle! */}
                  <mesh geometry={bank.jabotRuffle} position={[0, 0.012, 0.004]}>
                    <meshPhysicalMaterial
                      color="#fff5f8"
                      roughness={0.62}
                      sheen={0.78}
                      sheenColor="#ffffff"
                      side={THREE.DoubleSide}
                      onBeforeCompile={ribbonShaderCompile}
                      customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                    />
                  </mesh>
                  {/* Sculpted Satin Ribbon Chest Bow + Sparkling Heart Gem Brooch! */}
                  <group position={[0, -0.006, -0.018]} scale={[0.92, 0.92, 0.92]}>
                    <mesh
                      geometry={bank.satinBowLoop}
                      scale={[-1, 1, 1]}
                      rotation={[0, 0.14, 0.1]}>
                      <meshPhysicalMaterial
                        color={colors.neckRibbonCol}
                        roughness={0.38}
                        sheen={0.88}
                        sheenColor="#ffffff"
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                    <mesh
                      geometry={bank.satinBowLoop}
                      rotation={[0, -0.14, -0.1]}>
                      <meshPhysicalMaterial
                        color={colors.neckRibbonCol}
                        roughness={0.38}
                        sheen={0.88}
                        sheenColor="#ffffff"
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                    <mesh
                      geometry={bank.heartBrooch}
                      position={[0, 0, -0.018]}
                      scale={[0.78, 0.78, 0.85]}>
                      <meshStandardMaterial
                        color="#fde047"
                        emissive="#ca8a04"
                        emissiveIntensity={0.4}
                        metalness={0.92}
                        roughness={0.14}
                      />
                    </mesh>
                  </group>
                  {/* Chained Twin Fluttering Chest Ribbon Tails */}
                  <group ref={tieLowerRef} position={[0, -0.02, -0.014]}>
                    {([-1, 1] as const).map((side) => (
                      <mesh
                        key={side}
                        geometry={bank.clothRibbonLower}
                        position={[side * 0.022, 0, 0]}
                        rotation={[0, 0, side * 0.22]}
                        scale={[0.56, 0.68, 1]}>
                        <meshPhysicalMaterial
                          color={colors.neckRibbonCol}
                          roughness={0.44}
                          sheen={0.82}
                          sheenColor="#ffffff"
                          side={THREE.DoubleSide}
                          onBeforeCompile={ribbonShaderCompile}
                          customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                        />
                      </mesh>
                    ))}
                  </group>
                </>
              ) : (
                <>
                  {/* Cycle 96: Sculpted 3D Windsor Tie Knot & Brushed Silver Tie Clip on Tailored Suits & Officers! */}
                  {(characterStyle === 'suit' ||
                    characterStyle === 'vip' ||
                    characterStyle === 'guard') && (
                    <>
                      <mesh position={[0, 0.008, -0.004]} scale={[1.1, 0.95, 0.85]}>
                        <coneGeometry args={[0.032, 0.048, 4]} />
                        <meshPhysicalMaterial
                          color={colors.neckRibbonCol}
                          roughness={0.44}
                          sheen={0.75}
                        />
                      </mesh>
                      <mesh position={[0, -0.115, -0.014]}>
                        <boxGeometry args={[0.068, 0.01, 0.008]} />
                        <meshStandardMaterial
                          color={characterStyle === 'vip' ? '#facc15' : '#e2e8f0'}
                          metalness={0.94}
                          roughness={0.14}
                        />
                      </mesh>
                    </>
                  )}
                  <mesh
                    geometry={bank.clothRibbonUpper}
                    scale={[
                      characterStyle === 'director' || characterStyle === 'ally'
                        ? 1.35
                        : 0.92,
                      1.0,
                      1.0,
                    ]}
                    castShadow={castShadow}>
                    <meshPhysicalMaterial
                      color={colors.neckRibbonCol}
                      bumpMap={bank.clothBump ?? undefined}
                      bumpScale={0.008}
                      roughness={0.54}
                      sheen={0.72}
                      sheenRoughness={0.45}
                      sheenColor="#ffffff"
                      side={THREE.DoubleSide}
                      onBeforeCompile={ribbonShaderCompile}
                      customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                    />
                  </mesh>
                  {/* Chained Lower Tip Segment (whips with delayed cloth inertia + GPU S-Wave!) */}
                  <group ref={tieLowerRef} position={[0, -0.165, -0.004]}>
                    <mesh
                      geometry={bank.clothRibbonLower}
                      scale={[
                        characterStyle === 'director' || characterStyle === 'ally'
                          ? 1.35
                          : 0.92,
                        1.0,
                        1.0,
                      ]}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        color={colors.neckRibbonCol}
                        bumpMap={bank.clothBump ?? undefined}
                        bumpScale={0.008}
                        roughness={0.54}
                        sheen={0.72}
                        sheenRoughness={0.45}
                        sheenColor="#ffffff"
                        side={THREE.DoubleSide}
                        onBeforeCompile={ribbonShaderCompile}
                        customProgramCacheKey={CACHE_KEY_CLOTH_FLOW}
                      />
                    </mesh>
                  </group>
                </>
              )}
            </group>
          )}

          {/* Cycle 12: Gracefully Curved Shoulder-Draping Couture Epaulettes with Gold Tassels! */}
          {(characterStyle === 'guard' ||
            characterStyle === 'warden' ||
            characterStyle === 'director') && (
            <>
              {([-1, 1] as const).map((side) => (
                <group
                  key={`ep_${side}`}
                  position={[side * (shoulderX - 0.045), 0.514, 0]}
                  rotation={[0, 0, -side * 0.14]}>
                  <mesh
                    geometry={bank.curvedEpaulette}
                    scale={[side, 1, 1]}
                    castShadow={castShadow}>
                    <meshStandardMaterial
                      color="#eab308"
                      metalness={0.84}
                      roughness={0.22}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  {/* Gold shoulder button & delicate hanging fringe tassels on feminine officers! */}
                  <mesh position={[-side * 0.025, 0.012, 0]}>
                    <sphereGeometry args={[0.012, 8, 8]} />
                    <meshStandardMaterial
                      color="#fef08a"
                      metalness={0.92}
                      roughness={0.14}
                    />
                  </mesh>
                  {isFeminine && (
                    <mesh position={[side * 0.048, -0.024, 0]}>
                      <cylinderGeometry args={[0.012, 0.022, 0.036, 10]} />
                      <meshStandardMaterial
                        color="#facc15"
                        metalness={0.86}
                        roughness={0.2}
                      />
                    </mesh>
                  )}
                </group>
              ))}
            </>
          )}

          {characterStyle === 'director' && (
            <>
              <mesh position={[0, 0.57, 0.02]}>
                <cylinderGeometry
                  args={[0.152, 0.142, 0.115, 16, 1, true, -0.75, Math.PI * 1.48]}
                />
                <meshPhysicalMaterial
                  color="#881337"
                  side={THREE.DoubleSide}
                  roughness={0.74}
                  sheen={0.5}
                />
              </mesh>
              <mesh position={[0, 0.48, -0.168]}>
                <octahedronGeometry args={[0.034, 0]} />
                <meshStandardMaterial
                  color="#eab308"
                  emissive="#854d0e"
                  emissiveIntensity={0.2}
                  metalness={0.88}
                  roughness={0.18}
                />
              </mesh>
            </>
          )}

          {(characterStyle === 'ally' || characterStyle === 'vip') && (
            <mesh position={[0, 0.555, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.115, 0.028, 10, 18]} />
              <meshPhysicalMaterial
                color={colors.neckRibbonCol}
                roughness={0.76}
                sheen={0.45}
              />
            </mesh>
          )}

          {/* Cycle 35: Ethereal Sheer Scalloped Chiffon Shoulder Capelet & 7-Pearl Décolleté Necklace! */}
          {isFeminine && damageTier < 2 && (
            <>
              {(hasSkirt || isRareCosplay || characterStyle === 'director') && (
                <mesh geometry={bank.laceCapelet}>
                  <meshPhysicalMaterial
                    color={isRareCosplay ? '#fffbeb' : '#fff5f8'}
                    emissive="#fbcfe8"
                    emissiveIntensity={0.12}
                    transparent
                    opacity={0.62}
                    roughness={0.42}
                    sheen={0.85}
                    sheenColor="#ffffff"
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
              {/* 7-Pearl Luminous Necklace Draped Gracefully Across Collarbone! */}
              <group position={[0, 0.538, 0]}>
                {[-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66].map((ang, pi) => {
                  const r = 0.095;
                  const dip = Math.cos(ang * 1.4) * 0.022;
                  return (
                    <mesh
                      key={`prl_${pi}`}
                      position={[Math.sin(ang) * r, -dip, -Math.cos(ang) * r * 0.95]}>
                      <sphereGeometry args={[pi === 3 ? 0.012 : 0.0085, 8, 8]} />
                      <meshPhysicalMaterial
                        color="#fff5f8"
                        emissive="#fbcfe8"
                        emissiveIntensity={0.36}
                        roughness={0.12}
                        clearcoat={0.95}
                      />
                    </mesh>
                  );
                })}
              </group>
            </>
          )}

          {/* Cycle 8: Dainty Velvet Ribbon Choker & Luminous Pearl/Ruby Pendant on Feminine Cast! */}
          {(isRareCosplay || isFeminine) && (
            <group position={[0, 0.585, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[isFeminine ? 0.056 : 0.064, 0.0095, 8, 20]} />
                <meshPhysicalMaterial
                  color={isRareCosplay ? '#be123c' : colors.neckRibbonCol}
                  roughness={0.48}
                  sheen={0.75}
                  sheenColor="#ffe4e6"
                />
              </mesh>
              <mesh position={[0, -0.01, -(isFeminine ? 0.064 : 0.074)]}>
                <octahedronGeometry args={[0.017, 0]} />
                <meshStandardMaterial
                  color={isRareCosplay ? '#fde047' : '#fff1f2'}
                  emissive={isRareCosplay ? '#eab308' : '#fb7185'}
                  emissiveIntensity={0.45}
                  metalness={0.82}
                  roughness={0.14}
                />
              </mesh>
            </group>
          )}

          {/* === P0 & CYCLE 41-50: GOLDEN-RATIO BIJIN MORPHABLE HEAD + LIVE 3D EYE GAZE RIG (-Z) === */}
          <group ref={headRef} position={[0, 0.612, 0]} visible={!firstPersonMode}>
            <group
              scale={[
                isFeminine ? 0.985 : isBroad ? 1.12 : 1.04,
                isFeminine ? 1.015 : 1.02,
                isFeminine ? 0.99 : 1.0,
              ]}>
              {/* Cycle 51 & 84: Dedicated Morphable Head (Balanced studio emissive -> ZERO blown-out glow!) */}
              <mesh
                ref={headMeshRef}
                geometry={isFeminine ? facialBank.morphHeadFeminine : facialBank.morphHead}
                morphTargetInfluences={headMorphInfluences}
                castShadow={castShadow}>
                <meshPhysicalMaterial
                  map={faceTex ?? undefined}
                  color={faceTex ? '#ffffff' : skinColor}
                  emissive={skinColor}
                  emissiveIntensity={isFeminine ? 0.055 : 0.035}
                  roughness={0.62}
                  sheen={isFeminine ? 0.16 : 0.06}
                  sheenRoughness={0.78}
                  sheenColor="#ffe4ec"
                  onBeforeCompile={skinRimShaderCompile}
                  customProgramCacheKey={CACHE_KEY_SKIN_RIM}
                />
              </mesh>
              {/* Ultra-Fine Pin-Line Anime Face Contour matching exact head silhouette */}
              <mesh
                geometry={isFeminine ? bank.headFeminine : bank.head}
                scale={[1.0085, 1.007, 1.0085]}>
                <meshBasicMaterial
                  color={isFeminine ? '#6b2c44' : '#261b1e'}
                  side={THREE.BackSide}
                />
              </mesh>

              {/* Cycle 83 & 84: Exact Gender-Matched Sclera Sockets (ZERO clipping on men, ZERO bloom blowout!) */}
              {resolvedExpression !== 'stunned' && (
                <>
                  <mesh geometry={faceSet.scleraL} renderOrder={1}>
                    <meshStandardMaterial
                      map={scleraLTex ?? undefined}
                      emissive="#ffffff"
                      emissiveMap={scleraLTex ?? undefined}
                      emissiveIntensity={0.22}
                      roughness={0.32}
                      transparent
                      depthWrite={false}
                      polygonOffset
                      polygonOffsetFactor={-1}
                    />
                  </mesh>
                  <mesh geometry={faceSet.scleraR} renderOrder={1}>
                    <meshStandardMaterial
                      map={scleraRTex ?? undefined}
                      emissive="#ffffff"
                      emissiveMap={scleraRTex ?? undefined}
                      emissiveIntensity={0.22}
                      roughness={0.32}
                      transparent
                      depthWrite={false}
                      polygonOffset
                      polygonOffsetFactor={-1}
                    />
                  </mesh>
                </>
              )}

              {/* Live 3D Orbit-Tracking Glossy Irises (exact gender-matched eyeY & eyeTheta!) */}
              <group
                ref={irisLRef}
                position={[0, faceSet.eyeY, 0]}
                rotation={[0, faceSet.eyeTheta, 0]}
                visible={resolvedExpression !== 'happy'}>
                <mesh geometry={faceSet.irisPatch} renderOrder={2}>
                  <meshPhysicalMaterial
                    map={irisTex ?? undefined}
                    emissive="#ffffff"
                    emissiveMap={irisTex ?? undefined}
                    emissiveIntensity={0.28}
                    roughness={0.16}
                    clearcoat={0.78}
                    clearcoatRoughness={0.12}
                    transparent
                    depthWrite={false}
                    polygonOffset
                    polygonOffsetFactor={-2}
                  />
                </mesh>
              </group>
              <group
                ref={irisRRef}
                position={[0, faceSet.eyeY, 0]}
                rotation={[0, -faceSet.eyeTheta, 0]}
                visible={resolvedExpression !== 'happy'}>
                <mesh geometry={faceSet.irisPatch} renderOrder={2}>
                  <meshPhysicalMaterial
                    map={irisTex ?? undefined}
                    emissive="#ffffff"
                    emissiveMap={irisTex ?? undefined}
                    emissiveIntensity={0.28}
                    roughness={0.16}
                    clearcoat={0.78}
                    clearcoatRoughness={0.12}
                    transparent
                    depthWrite={false}
                    polygonOffset
                    polygonOffsetFactor={-2}
                  />
                </mesh>
              </group>

              {/* Independent Parallax Breathing Star-Twinkle Catchlight Overlay */}
              {isFeminine &&
                resolvedExpression !== 'happy' &&
                resolvedExpression !== 'stunned' && (
                  <>
                    <group
                      ref={irisSpecLRef}
                      position={[0, faceSet.eyeY, 0]}
                      rotation={[0, faceSet.eyeTheta, 0]}>
                      <mesh geometry={faceSet.irisSpecPatch} renderOrder={2}>
                        <meshBasicMaterial
                          map={irisSpecTex ?? undefined}
                          transparent
                          opacity={0.76}
                          depthWrite={false}
                          polygonOffset
                          polygonOffsetFactor={-3}
                        />
                      </mesh>
                    </group>
                    <group
                      ref={irisSpecRRef}
                      position={[0, faceSet.eyeY, 0]}
                      rotation={[0, -faceSet.eyeTheta, 0]}>
                      <mesh geometry={faceSet.irisSpecPatch} renderOrder={2}>
                        <meshBasicMaterial
                          map={irisSpecTex ?? undefined}
                          transparent
                          opacity={0.76}
                          depthWrite={false}
                          polygonOffset
                          polygonOffsetFactor={-3}
                        />
                      </mesh>
                    </group>
                  </>
                )}

              {/* Seamless Lit Eyelid Curtains (exact gender-matched lidTopY!) */}
              {resolvedExpression !== 'stunned' && (
                <>
                  <group ref={eyelidLRef} position={[0, faceSet.lidTopY, 0]} visible={false}>
                    <mesh geometry={faceSet.eyelidL} renderOrder={3}>
                      <meshPhysicalMaterial
                        map={eyelidTex ?? undefined}
                        emissive={skinColor}
                        emissiveIntensity={0.05}
                        roughness={0.62}
                        transparent
                        depthWrite={false}
                        polygonOffset
                        polygonOffsetFactor={-3}
                        onBeforeCompile={skinRimShaderCompile}
                        customProgramCacheKey={CACHE_KEY_SKIN_RIM}
                      />
                    </mesh>
                  </group>
                  <group ref={eyelidRRef} position={[0, faceSet.lidTopY, 0]} visible={false}>
                    <mesh geometry={faceSet.eyelidR} renderOrder={3}>
                      <meshPhysicalMaterial
                        map={eyelidTex ?? undefined}
                        emissive={skinColor}
                        emissiveIntensity={0.05}
                        roughness={0.62}
                        transparent
                        depthWrite={false}
                        polygonOffset
                        polygonOffsetFactor={-3}
                        onBeforeCompile={skinRimShaderCompile}
                        customProgramCacheKey={CACHE_KEY_SKIN_RIM}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {/* Articulated Eyebrows (exact gender-matched anchor + subtle through-bangs pass!) */}
              <group ref={browLRef} position={faceSet.browAnchorL}>
                <mesh geometry={faceSet.browL} renderOrder={4}>
                  <meshBasicMaterial
                    map={browTex ?? undefined}
                    transparent
                    depthWrite={false}
                    polygonOffset
                    polygonOffsetFactor={-4}
                  />
                </mesh>
                <mesh geometry={faceSet.browL} renderOrder={8}>
                  <meshBasicMaterial
                    map={browTex ?? undefined}
                    transparent
                    opacity={isFeminine ? 0.34 : 0.42}
                    depthTest={false}
                    depthWrite={false}
                  />
                </mesh>
              </group>
              <group ref={browRRef} position={faceSet.browAnchorR}>
                <mesh geometry={faceSet.browR} renderOrder={4}>
                  <meshBasicMaterial
                    map={browTex ?? undefined}
                    transparent
                    depthWrite={false}
                    polygonOffset
                    polygonOffsetFactor={-4}
                  />
                </mesh>
                <mesh geometry={faceSet.browR} renderOrder={8}>
                  <meshBasicMaterial
                    map={browTex ?? undefined}
                    transparent
                    opacity={isFeminine ? 0.34 : 0.42}
                    depthTest={false}
                    depthWrite={false}
                  />
                </mesh>
              </group>

              {/* Delicate 3D Sculpted Almond Upper Eyelash Arch on Feminine Cast */}
              {isFeminine && resolvedExpression !== 'stunned' && (
                <>
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={`lash3d_${side}`}
                      geometry={bank.eyelash3D}
                      position={[side * 0.058, 0.168, -0.148]}
                      rotation={[0.04, -side * 0.34, side * 0.1]}
                      scale={[side * 0.96, 0.96, 0.96]}>
                      <meshStandardMaterial color="#221124" roughness={0.48} />
                    </mesh>
                  ))}
                </>
              )}

              {/* Cycle 83 & 84: Exact Gender-Matched Lit Clearcoat Mouth (ZERO blown-out white glow!) */}
              <group ref={mouthRef} position={faceSet.mouthAnchor}>
                <mesh geometry={faceSet.mouthPatch} renderOrder={2}>
                  <meshPhysicalMaterial
                    map={mouthTex ?? undefined}
                    emissive="#ffffff"
                    emissiveMap={mouthTex ?? undefined}
                    emissiveIntensity={isFeminine ? 0.18 : 0.1}
                    roughness={isFeminine ? 0.24 : 0.54}
                    clearcoat={isFeminine ? 0.65 : 0.05}
                    clearcoatRoughness={0.2}
                    transparent
                    depthWrite={false}
                    polygonOffset
                    polygonOffsetFactor={-2}
                  />
                </mesh>
              </group>

              {/* Cycle 85 & 97: Sculpted Curved Teardrop Aviators & Angled Wayfarer 3D Sunglasses! */}
              {eyewear !== 'none' && (
                <group position={[0, faceSet.eyeY + 0.004, -0.168]}>
                  <mesh position={[0, 0.01, -0.012]}>
                    <boxGeometry args={[0.038, 0.008, 0.007]} />
                    <meshStandardMaterial
                      color={eyewear === 'aviator' ? '#facc15' : '#0f172a'}
                      metalness={0.9}
                      roughness={0.16}
                    />
                  </mesh>
                  {eyewear === 'aviator' && (
                    <mesh position={[0, 0.025, -0.013]}>
                      <boxGeometry args={[0.142, 0.0055, 0.0055]} />
                      <meshStandardMaterial color="#facc15" metalness={0.94} roughness={0.14} />
                    </mesh>
                  )}
                  {([-1, 1] as const).map((side) => {
                    const lensGeo =
                      eyewear === 'aviator'
                        ? bank.sunglassesLensAviator
                        : bank.sunglassesLensWayfarer;
                    return (
                      <group key={`ew_${side}`}>
                        {/* Outer Rim Bevel */}
                        <mesh
                          geometry={lensGeo}
                          position={[side * 0.068, 0, -0.006]}
                          rotation={[0, -side * 0.24, 0]}
                          scale={[
                            side * 1.07,
                            eyewear === 'glasses' ? 0.84 : 1.08,
                            1.0,
                          ]}>
                          <meshStandardMaterial
                            color={eyewear === 'aviator' ? '#eab308' : '#09090b'}
                            metalness={eyewear === 'aviator' ? 0.92 : 0.42}
                            roughness={0.2}
                          />
                        </mesh>
                        {/* Glossy Curved Clearcoat Lens */}
                        <mesh
                          geometry={lensGeo}
                          position={[side * 0.068, 0, -0.01]}
                          rotation={[0, -side * 0.24, 0]}
                          scale={[
                            side * 0.95,
                            eyewear === 'glasses' ? 0.72 : 0.96,
                            0.85,
                          ]}>
                          <meshPhysicalMaterial
                            color={
                              eyewear === 'glasses'
                                ? '#e0f2fe'
                                : eyewear === 'aviator'
                                  ? '#1c1917'
                                  : '#09090b'
                            }
                            roughness={0.05}
                            metalness={eyewear === 'glasses' ? 0.1 : 0.5}
                            clearcoat={1.0}
                            clearcoatRoughness={0.04}
                            transparent={eyewear === 'glasses'}
                            opacity={eyewear === 'glasses' ? 0.36 : 0.96}
                          />
                        </mesh>
                        {/* Metallic Hinge Rivet + Ear-Wrapping Temple Arm */}
                        <mesh position={[side * 0.118, 0.012, -0.002]}>
                          <boxGeometry args={[0.016, 0.01, 0.01]} />
                          <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.14} />
                        </mesh>
                        <mesh
                          position={[side * 0.146, 0.008, 0.085]}
                          rotation={[0, -side * 0.08, 0]}>
                          <boxGeometry args={[0.009, 0.01, 0.19]} />
                          <meshStandardMaterial
                            color={eyewear === 'aviator' ? '#eab308' : '#09090b'}
                            metalness={0.82}
                            roughness={0.2}
                          />
                        </mesh>
                      </group>
                    );
                  })}
                </group>
              )}
            </group>

            {/* Separate nose ridge accent only for masculine/broad faces (feminine bijin nose is seamlessly sculpted into the head!) */}
            {!isFeminine && (
              <mesh
                position={[0, 0.123, -0.162]}
                scale={[0.82, 0.85, 0.8]}>
                <primitive object={bank.nose} attach="geometry" />
                <meshPhysicalMaterial
                  color={skinColor}
                  emissive={skinColor}
                  emissiveIntensity={0.1}
                  roughness={0.62}
                />
              </mesh>
            )}

            {/* Sculpted Delicate Anime Ears aligned cleanly to slim Bijin Oval Head + Crystal Drop Earrings! */}
            {([-1, 1] as const).map((side, ei) => (
              <group
                key={side}
                position={[side * (isFeminine ? 0.156 : 0.175), 0.154, 0.014]}>
                <mesh geometry={bank.earSculpted} scale={[side, 1, 1]}>
                  <meshPhysicalMaterial
                    color={skinColor}
                    emissive={isFeminine ? '#fda4af' : skinColor}
                    emissiveIntensity={isFeminine ? 0.16 : 0.08}
                    roughness={0.6}
                  />
                </mesh>
                {isFeminine && (
                  <group
                    ref={(el) => {
                      earringRefs.current[ei] = el;
                    }}
                    position={[side * 0.007, -0.038, -0.006]}>
                    {/* Gold floral stud */}
                    <mesh>
                      <octahedronGeometry args={[0.011, 0]} />
                      <meshStandardMaterial
                        color="#fde047"
                        emissive="#eab308"
                        emissiveIntensity={0.35}
                        metalness={0.92}
                        roughness={0.14}
                      />
                    </mesh>
                    {/* Delicate hanging gold chain */}
                    <mesh position={[0, -0.02, 0]}>
                      <cylinderGeometry args={[0.0032, 0.0032, 0.034, 6]} />
                      <meshStandardMaterial
                        color="#facc15"
                        metalness={0.95}
                        roughness={0.15}
                      />
                    </mesh>
                    {/* Luminous swinging pearl / sakura crystal teardrop */}
                    <mesh position={[0, -0.044, 0]} scale={[0.88, 1.28, 0.88]}>
                      <sphereGeometry args={[0.016, 12, 10]} />
                      <meshPhysicalMaterial
                        color={
                          characterStyle === 'director' ? '#f43f5e' : '#fff1f2'
                        }
                        emissive={
                          characterStyle === 'director' ? '#be123c' : '#fbcfe8'
                        }
                        emissiveIntensity={0.42}
                        metalness={0.25}
                        roughness={0.12}
                        clearcoat={0.92}
                      />
                    </mesh>
                  </group>
                )}
              </group>
            ))}

            {/* === CYCLE 6, 7 & 24: SCULPTED PARTED HAIR CROWN + GPU DUAL ANGEL-RING SHADER === */}
            <group position={[0, 0.185, 0]}>
              {/* Cycle 24: Sculpted Parted Hair Crown with 14 Radial Silky Wave Ridges (ZERO helmet sphere!) */}
              <mesh
                geometry={bank.hairCrown}
                position={[0, 0.048, 0.024]}
                scale={[1.055, 1.035, 1.055]}
                castShadow={castShadow}>
                <meshPhysicalMaterial
                  map={hairTex ?? undefined}
                  color={hairTex ? '#ffffff' : resolvedHair}
                  roughness={0.4}
                  metalness={0.04}
                  clearcoat={isFeminine ? 0.36 : 0.12}
                  clearcoatRoughness={0.28}
                  onBeforeCompile={hairCrownSilkCompile}
                  customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                />
              </mesh>
              {/* Cycle 58: Sculpted Tapered Salon Nape Hair Shell (replaces crude rear sphere!) */}
              <mesh
                geometry={bank.hairNapeShell}
                position={[0, 0.015, 0.008]}
                castShadow={castShadow}>
                <meshPhysicalMaterial
                  map={hairTex ?? undefined}
                  color={hairTex ? '#ffffff' : resolvedHair}
                  roughness={0.42}
                  clearcoat={isFeminine ? 0.32 : 0.1}
                  side={THREE.DoubleSide}
                  onBeforeCompile={hairCrownSilkCompile}
                  customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                />
              </mesh>

              {/* Cute Bouncy Heart-Curl Ahoge + Cycle 76 Airy Salon Crown Flyaway Wisps! */}
              {isFeminine && (hatDetached || headgear === 'none') && (
                <>
                  <group ref={ahogeRef} position={[0, 0.214, 0.006]}>
                    <mesh geometry={bank.ahogeStrand} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.4}
                        clearcoat={0.32}
                      />
                    </mesh>
                  </group>
                  <mesh geometry={bank.hairCrownWisps}>
                    <meshPhysicalMaterial
                      map={hairTex ?? undefined}
                      color={hairTex ? '#ffffff' : resolvedHair}
                      roughness={0.38}
                      clearcoat={0.34}
                      side={THREE.DoubleSide}
                      onBeforeCompile={hairCrownSilkCompile}
                      customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                    />
                  </mesh>
                </>
              )}

              {/* Cycle 8: Cute Side Satin Ribbon Hair Clip & Pearl Charm on Feminine Styles! */}
              {isFeminine && (hatDetached || headgear === 'none') && (
                <group
                  position={[0.148, 0.118, -0.072]}
                  rotation={[0.18, -0.68, -0.34]}
                  scale={[0.58, 0.58, 0.58]}>
                  <mesh
                    geometry={bank.satinBowLoop}
                    scale={[-1, 1, 1]}>
                    <meshPhysicalMaterial
                      color={isRareCosplay ? '#fde047' : colors.neckRibbonCol}
                      roughness={0.4}
                      sheen={0.85}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh geometry={bank.satinBowLoop}>
                    <meshPhysicalMaterial
                      color={isRareCosplay ? '#fde047' : colors.neckRibbonCol}
                      roughness={0.4}
                      sheen={0.85}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.016]}>
                    <sphereGeometry args={[0.018, 8, 8]} />
                    <meshPhysicalMaterial
                      color="#fff1f2"
                      emissive="#fda4af"
                      emissiveIntensity={0.35}
                      clearcoat={0.9}
                    />
                  </mesh>
                </group>
              )}

              {/* Cycle 47: 11-Strand Volumetric Sculpted Multi-Clump Bangs + 7 Inner Airy Forehead Wisps! */}
              {resolvedHairStyle !== 'pompadour' && resolvedHairStyle !== 'slick_back' && (
                <>
                  <mesh
                    geometry={bank.hairBangs}
                    position={[0, 0.028, 0.004]}
                    scale={[isFeminine ? 0.99 : 1.04, 1.0, 1.0]}
                    castShadow={castShadow}>
                    <meshPhysicalMaterial
                      map={hairTex ?? undefined}
                      color={hairTex ? '#ffffff' : resolvedHair}
                      roughness={0.4}
                      clearcoat={isFeminine ? 0.36 : 0.12}
                      clearcoatRoughness={0.28}
                      side={THREE.DoubleSide}
                      onBeforeCompile={hairSilkShaderCompile}
                      customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                    />
                  </mesh>
                  {isFeminine && (
                    <mesh
                      geometry={bank.hairBangsInner}
                      position={[0, 0.024, 0.0]}
                      scale={[0.98, 1.0, 1.0]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.44}
                        clearcoat={0.3}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  )}
                </>
              )}

              {/* Cycle 48 & 54: Small-Face Cheek Tendrils + Temple-Behind-Ear Tuck Locks + Nape Tendrils! */}
              {isFeminine && (
                <>
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={`wisp_${side}`}
                      geometry={bank.hairWispyTendril}
                      position={[side * 0.152, 0.044, -0.044]}
                      scale={[side, 1.0, 1.0]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        clearcoat={0.32}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  ))}
                  {/* Cycle 54: Temple-to-Ear Sweeping Hair Tuck Locks closing any bald temple gap! */}
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={`tuck_${side}`}
                      geometry={bank.hairTempleTuck}
                      position={[side * 0.148, 0.036, -0.01]}
                      scale={[side, 1.0, 1.0]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.4}
                        clearcoat={0.32}
                        onBeforeCompile={hairCrownSilkCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  ))}
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={`nape_${side}`}
                      geometry={bank.hairNapeTendril}
                      position={[side * 0.068, -0.105, 0.125]}
                      scale={[side, 1.0, 1.0]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        clearcoat={0.28}
                      />
                    </mesh>
                  ))}
                </>
              )}

              {resolvedHairStyle === 'spiky' && (
                <mesh
                  geometry={bank.hairMasculineSpiky}
                  position={[0, 0.02, 0]}
                  castShadow={castShadow}>
                  <meshPhysicalMaterial
                    map={hairTex ?? undefined}
                    color={hairTex ? '#ffffff' : resolvedHair}
                    roughness={0.42}
                    clearcoat={0.24}
                    side={THREE.DoubleSide}
                    onBeforeCompile={hairCrownSilkCompile}
                    customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                  />
                </mesh>
              )}

              {resolvedHairStyle === 'glam_updo' && (
                <>
                  {/* 2 Sleek Face-Framing Side Locks positioned OUTSIDE cheeks */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={side}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.168, 0.048, -0.018]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 1.02, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.46}
                          clearcoat={0.22}
                          clearcoatRoughness={0.35}
                        />
                      </mesh>
                    </group>
                  ))}
                  {/* Cycle 79: Sculpted Spiral-Braided Rear Chignon Bun + Gold Kanzashi Hairpin + Flowing Silk Ribbon! */}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.035, 0.194]}>
                    <mesh geometry={bank.hairGlamBun} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.38}
                        clearcoat={0.36}
                        onBeforeCompile={hairCrownSilkCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh rotation={[0, 0, 0.65]}>
                      <cylinderGeometry args={[0.011, 0.011, 0.3, 8]} />
                      <meshStandardMaterial
                        color="#facc15"
                        metalness={0.92}
                        roughness={0.18}
                      />
                    </mesh>
                    {/* Cycle 15: Blooming Sakura-Pearl Kanzashi Blossom Ornaments! */}
                    {([-1, 1] as const).map((ks) => (
                      <group key={`kz_${ks}`} position={[ks * 0.115, ks * 0.078, 0.01]}>
                        {[0, 1, 2, 3, 4].map((pi) => {
                          const pa = (pi / 5) * Math.PI * 2;
                          return (
                            <mesh
                              key={pi}
                              position={[Math.cos(pa) * 0.02, Math.sin(pa) * 0.02, 0]}
                              scale={[1.1, 0.85, 0.45]}>
                              <sphereGeometry args={[0.014, 8, 6]} />
                              <meshPhysicalMaterial
                                color="#fbcfe8"
                                emissive="#f472b6"
                                emissiveIntensity={0.28}
                                roughness={0.35}
                              />
                            </mesh>
                          );
                        })}
                        <mesh position={[0, 0, 0.008]}>
                          <sphereGeometry args={[0.01, 8, 8]} />
                          <meshStandardMaterial color="#fde047" metalness={0.88} roughness={0.18} />
                        </mesh>
                      </group>
                    ))}
                    <mesh
                      geometry={bank.clothRibbonLower}
                      position={[0, -0.03, 0.085]}
                      scale={[0.85, 1.2, 1]}>
                      <meshPhysicalMaterial
                        color="#be123c"
                        roughness={0.58}
                        sheen={0.7}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'ponytail' && (
                <>
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={side}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.168, 0.048, -0.018]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 0.94, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.44}
                          clearcoat={0.26}
                        />
                      </mesh>
                    </group>
                  ))}
                  {/* Lush Continuous Multi-Wave Ponytail Ribbon Fan + Cycle 15 Couture Satin Hair-Tie Bow! */}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.065, 0.172]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[0.046, 0.014, 8, 16]} />
                      <meshStandardMaterial color={colors.neckRibbonCol} roughness={0.42} />
                    </mesh>
                    {/* Couture Satin Hair-Tie Bow perched atop the ponytail! */}
                    <group position={[0, 0.025, 0.026]} scale={[0.92, 0.92, 0.92]}>
                      <mesh geometry={bank.satinBowLoop} scale={[-1, 1, 1]}>
                        <meshPhysicalMaterial
                          color={colors.neckRibbonCol}
                          roughness={0.38}
                          sheen={0.88}
                          side={THREE.DoubleSide}
                        />
                      </mesh>
                      <mesh geometry={bank.satinBowLoop}>
                        <meshPhysicalMaterial
                          color={colors.neckRibbonCol}
                          roughness={0.38}
                          sheen={0.88}
                          side={THREE.DoubleSide}
                        />
                      </mesh>
                      <mesh position={[0, 0, 0.018]}>
                        <sphereGeometry args={[0.016, 8, 8]} />
                        <meshPhysicalMaterial
                          color="#fff1f2"
                          emissive="#fda4af"
                          emissiveIntensity={0.35}
                          clearcoat={0.92}
                        />
                      </mesh>
                    </group>
                    <mesh
                      geometry={bank.ponytail}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        clearcoat={0.28}
                        clearcoatRoughness={0.32}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'long_wave' && (
                <>
                  {/* Cycle 15: Sleek Cheek-Framing Side Locks + Princess Spiral Corkscrew Ringlets! */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={side}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.17, 0.048, -0.016]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side * 1.0, 1.2, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.42}
                          clearcoat={0.3}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                      {isFeminine && (
                        <mesh
                          geometry={bank.hairSpiralCurl}
                          position={[side * 0.018, -0.03, 0.025]}
                          scale={[side, 1.0, 1.0]}>
                          <meshPhysicalMaterial
                            map={hairTex ?? undefined}
                            color={hairTex ? '#ffffff' : resolvedHair}
                            roughness={0.4}
                            clearcoat={0.32}
                            onBeforeCompile={hairSilkShaderCompile}
                            customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                          />
                        </mesh>
                      )}
                    </group>
                  ))}
                  {/* Cycle 15: 2-Tier Voluminous Silky Long Hair Curtain (Outer + Inner Layered Fullness!) */}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh
                      geometry={bank.hairCurtainLong}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.4}
                        clearcoat={0.32}
                        clearcoatRoughness={0.3}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh
                      geometry={bank.hairCurtainLongInner}
                      position={[0, -0.02, -0.012]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.46}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    {/* Cycle 75: Zero-Gap Dark Inner Shadow Hair Under-Shell for authentic 2-tone anime hair depth! */}
                    <mesh geometry={bank.hairBackUnderShell}>
                      <meshStandardMaterial
                        map={hairTex ?? undefined}
                        color="#948299"
                        roughness={0.58}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'twin_tails' && (
                <>
                  {/* Cycle 22: Adorable Princess Twin-Tails with Independent Left/Right Bounce Physics + Twin Satin Ribbons! */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`tt_side_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.168, 0.048, -0.018]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 0.95, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.42}
                          clearcoat={0.3}
                        />
                      </mesh>
                    </group>
                  ))}
                  {([-1, 1] as const).map((side) => (
                    <group
                      key={`tt_tail_${side}`}
                      ref={(el) => {
                        hairBackRefs.current[side < 0 ? 0 : 2] = el;
                      }}
                      position={[side * 0.168, 0.088, 0.082]}>
                      {/* Couture Satin Twin-Tail Bow + Pearl Center! */}
                      <group
                        position={[side * 0.018, 0.014, 0.01]}
                        rotation={[0.12, side * 0.55, -side * 0.25]}
                        scale={[0.84, 0.84, 0.84]}>
                        <mesh geometry={bank.satinBowLoop} scale={[-1, 1, 1]}>
                          <meshPhysicalMaterial
                            color={colors.neckRibbonCol}
                            roughness={0.38}
                            sheen={0.88}
                            side={THREE.DoubleSide}
                          />
                        </mesh>
                        <mesh geometry={bank.satinBowLoop}>
                          <meshPhysicalMaterial
                            color={colors.neckRibbonCol}
                            roughness={0.38}
                            sheen={0.88}
                            side={THREE.DoubleSide}
                          />
                        </mesh>
                        <mesh position={[0, 0, 0.018]}>
                          <sphereGeometry args={[0.017, 8, 8]} />
                          <meshPhysicalMaterial
                            color="#fff1f2"
                            emissive="#fda4af"
                            emissiveIntensity={0.4}
                            clearcoat={0.92}
                          />
                        </mesh>
                      </group>
                      {/* Flowing S-Wave Twin-Tail Lock + Inner Spiral Curl Accent! */}
                      <mesh
                        geometry={bank.hairTwinTail}
                        scale={[side, 1.0, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.4}
                          clearcoat={0.34}
                          clearcoatRoughness={0.28}
                          side={THREE.DoubleSide}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                      <mesh
                        geometry={bank.hairSpiralCurl}
                        position={[side * 0.08, -0.04, 0.05]}
                        scale={[side * 0.95, 1.05, 0.95]}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.4}
                          clearcoat={0.32}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                    </group>
                  ))}
                </>
              )}

              {resolvedHairStyle === 'braid_crown' && (
                <>
                  {/* Cycle 22: Noble Half-Up Braided Crown + Pearl Hairpins + Flowing Princess Long Curtain! */}
                  <mesh
                    geometry={bank.hairBraidCrown}
                    position={[0, 0.048, 0.01]}
                    castShadow={castShadow}>
                    <meshPhysicalMaterial
                      map={hairTex ?? undefined}
                      color={hairTex ? '#ffffff' : resolvedHair}
                      roughness={0.42}
                      clearcoat={0.32}
                      onBeforeCompile={hairCrownSilkCompile}
                      customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                    />
                  </mesh>
                  {/* 5 Luminous Pearl Hairpins woven along the braided crown! */}
                  {[-0.68, -0.34, 0, 0.34, 0.68].map((pa, pi) => (
                    <mesh
                      key={`bp_${pi}`}
                      position={[
                        Math.sin(pa) * 0.205,
                        Math.cos(pa) * 0.205 + 0.044,
                        -0.015,
                      ]}>
                      <sphereGeometry args={[0.012, 8, 8]} />
                      <meshPhysicalMaterial
                        color="#fff5f8"
                        emissive="#fbcfe8"
                        emissiveIntensity={0.45}
                        clearcoat={0.95}
                      />
                    </mesh>
                  ))}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`bc_s_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.17, 0.048, -0.016]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 1.15, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.42}
                          clearcoat={0.3}
                        />
                      </mesh>
                    </group>
                  ))}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh
                      geometry={bank.hairCurtainLong}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.4}
                        clearcoat={0.34}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh
                      geometry={bank.hairCurtainLongInner}
                      position={[0, -0.02, -0.012]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.44}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh geometry={bank.hairBackUnderShell}>
                      <meshStandardMaterial
                        map={hairTex ?? undefined}
                        color="#948299"
                        roughness={0.58}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'hime_cut' && (
                <>
                  {/* Cycle 34: Royal Glossy Straight "Hime-Cut" Cheek Panels + Gold Mizuhiki Ribbon & 2-Layer Long Curtain! */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`hc_s_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.162, 0.044, -0.024]}>
                      <mesh
                        geometry={bank.hairHimeLock}
                        scale={[side, 1.0, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.36}
                          clearcoat={0.38}
                          side={THREE.DoubleSide}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                    </group>
                  ))}
                  {/* Twin Royal Gold-Trimmed Crimson Hair Ribbons framing the temples! */}
                  {([-1, 1] as const).map((side) => (
                    <group
                      key={`hc_b_${side}`}
                      position={[side * 0.165, 0.088, 0.02]}
                      rotation={[0.08, side * 0.9, -side * 0.18]}
                      scale={[0.68, 0.68, 0.68]}>
                      <mesh geometry={bank.satinBowLoop} scale={[-1, 1, 1]}>
                        <meshPhysicalMaterial color="#e11d48" roughness={0.36} sheen={0.9} side={THREE.DoubleSide} />
                      </mesh>
                      <mesh geometry={bank.satinBowLoop}>
                        <meshPhysicalMaterial color="#e11d48" roughness={0.36} sheen={0.9} side={THREE.DoubleSide} />
                      </mesh>
                      <mesh position={[0, 0, 0.016]}>
                        <sphereGeometry args={[0.018, 8, 8]} />
                        <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.14} />
                      </mesh>
                    </group>
                  ))}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh geometry={bank.hairCurtainLong} scale={[1.04, 1.08, 1.0]} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.36}
                        clearcoat={0.38}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh geometry={bank.hairCurtainLongInner} position={[0, -0.02, -0.012]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh geometry={bank.hairBackUnderShell} scale={[1.02, 1.04, 1.0]}>
                      <meshStandardMaterial
                        map={hairTex ?? undefined}
                        color="#948299"
                        roughness={0.58}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'side_braid' && (
                <>
                  {/* Cycle 34: Elegant Princess Side-Swept Woven Braid draping over the shoulder + Blossom Tie! */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`sb_s_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.168, 0.048, -0.016]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 0.98, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.4}
                          clearcoat={0.32}
                        />
                      </mesh>
                    </group>
                  ))}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh geometry={bank.hairSideBraid} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.38}
                        clearcoat={0.34}
                        onBeforeCompile={hairCrownSilkCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    {/* Cute Satin Ribbon Bow tying the braid tip over the shoulder! */}
                    <group
                      position={[0.112, -0.37, -0.115]}
                      rotation={[0.2, 0.25, -0.18]}
                      scale={[0.72, 0.72, 0.72]}>
                      <mesh geometry={bank.satinBowLoop} scale={[-1, 1, 1]}>
                        <meshPhysicalMaterial color={colors.neckRibbonCol} roughness={0.38} sheen={0.88} side={THREE.DoubleSide} />
                      </mesh>
                      <mesh geometry={bank.satinBowLoop}>
                        <meshPhysicalMaterial color={colors.neckRibbonCol} roughness={0.38} sheen={0.88} side={THREE.DoubleSide} />
                      </mesh>
                      <mesh position={[0, 0, -0.014]}>
                        <sphereGeometry args={[0.017, 8, 8]} />
                        <meshPhysicalMaterial color="#fff1f2" emissive="#fda4af" emissiveIntensity={0.4} clearcoat={0.95} />
                      </mesh>
                    </group>
                    {/* Soft layered nape bob fullness behind the side braid */}
                    <mesh geometry={bank.hairCurtainBob} scale={[0.96, 0.86, 0.96]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        clearcoat={0.3}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'wavy_half_up' && (
                <>
                  {/* Cycle 59: Noble Ojou-Sama Half-Up Loose Waves (Twisted Crown Locks + Pearl Satin Ribbon + 17-Clump Waves!) */}
                  {([-1, 1] as const).map((side) => (
                    <mesh
                      key={`hu_tw_${side}`}
                      geometry={bank.hairHalfUpTwist}
                      scale={[side, 1.0, 1.0]}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.38}
                        clearcoat={0.36}
                        onBeforeCompile={hairCrownSilkCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  ))}
                  {/* Half-Up Rear Satin Bow & Sparkling Pearl Center */}
                  <group position={[0, 0.056, 0.194]} scale={[0.98, 0.98, 0.98]}>
                    <mesh geometry={bank.satinBowLoop} scale={[-1, 1, 1]}>
                      <meshPhysicalMaterial
                        color={colors.neckRibbonCol}
                        roughness={0.36}
                        sheen={0.9}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                    <mesh geometry={bank.satinBowLoop}>
                      <meshPhysicalMaterial
                        color={colors.neckRibbonCol}
                        roughness={0.36}
                        sheen={0.9}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                    <mesh position={[0, 0, 0.018]}>
                      <sphereGeometry args={[0.017, 8, 8]} />
                      <meshPhysicalMaterial
                        color="#fff1f2"
                        emissive="#fda4af"
                        emissiveIntensity={0.42}
                        clearcoat={0.95}
                      />
                    </mesh>
                  </group>
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`hu_s_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.166, 0.048, -0.016]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 1.12, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.4}
                          clearcoat={0.34}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                      <mesh
                        geometry={bank.hairSpiralCurl}
                        position={[side * 0.016, -0.02, 0.022]}
                        scale={[side, 1.04, 1.0]}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.38}
                          clearcoat={0.36}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                    </group>
                  ))}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh geometry={bank.hairCurtainLong} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.38}
                        clearcoat={0.36}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh geometry={bank.hairCurtainLongInner} position={[0, -0.02, -0.012]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.44}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    <mesh geometry={bank.hairBackUnderShell}>
                      <meshStandardMaterial
                        map={hairTex ?? undefined}
                        color="#948299"
                        roughness={0.58}
                        side={THREE.DoubleSide}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'layered_wolf' && (
                <>
                  {/* Cycle 59: Modern Small-Face Layered Wolf-Bob (Cheek-Hugging Feathered Layers + Flicked Collarbone Tips!) */}
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={`lw_s_${side}`}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.164, 0.048, -0.02]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side, 0.94, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.4}
                          clearcoat={0.34}
                          onBeforeCompile={hairSilkShaderCompile}
                          customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                        />
                      </mesh>
                    </group>
                  ))}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh geometry={bank.hairWolfFlick} castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.4}
                        clearcoat={0.34}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                    {/* Upper shorter rounded salon crown layer for authentic 2-tier wolf-cut silhouette! */}
                    <mesh geometry={bank.hairCurtainBob} scale={[1.03, 0.82, 1.02]}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.42}
                        clearcoat={0.32}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'bob_cut' && (
                <>
                  {([-1, 1] as const).map((side, si) => (
                    <group
                      key={side}
                      ref={(el) => {
                        hairSideRefs.current[si] = el;
                      }}
                      position={[side * 0.168, 0.048, -0.016]}>
                      <mesh
                        geometry={bank.hairSideLock}
                        scale={[side * 1.0, 0.86, 1.0]}
                        castShadow={castShadow}>
                        <meshPhysicalMaterial
                          map={hairTex ?? undefined}
                          color={hairTex ? '#ffffff' : resolvedHair}
                          roughness={0.48}
                        />
                      </mesh>
                    </group>
                  ))}
                  {/* Continuous Curved Sleek Bob Cut Shell with GPU Silky Sheen & Rim! */}
                  <group
                    ref={(el) => {
                      hairBackRefs.current[1] = el;
                    }}
                    position={[0, 0.02, 0]}>
                    <mesh
                      geometry={bank.hairCurtainBob}
                      castShadow={castShadow}>
                      <meshPhysicalMaterial
                        map={hairTex ?? undefined}
                        color={hairTex ? '#ffffff' : resolvedHair}
                        roughness={0.44}
                        clearcoat={0.24}
                        side={THREE.DoubleSide}
                        onBeforeCompile={hairSilkShaderCompile}
                        customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                      />
                    </mesh>
                  </group>
                </>
              )}

              {resolvedHairStyle === 'slick_back' && (
                <mesh
                  geometry={bank.hairSlickBackSculpted}
                  position={[0, 0.018, 0]}
                  castShadow={castShadow}>
                  <meshPhysicalMaterial
                    map={hairTex ?? undefined}
                    color={hairTex ? '#ffffff' : resolvedHair}
                    roughness={0.3}
                    clearcoat={0.42}
                    side={THREE.DoubleSide}
                    onBeforeCompile={hairCrownSilkCompile}
                    customProgramCacheKey={CACHE_KEY_HAIR_SILK}
                  />
                </mesh>
              )}

              {resolvedHairStyle === 'pompadour' && (
                <mesh
                  geometry={bank.hairQuiff}
                  position={[0, 0.095, -0.04]}
                  castShadow={castShadow}>
                  <meshPhysicalMaterial
                    color={resolvedHair}
                    roughness={0.38}
                    clearcoat={0.28}
                  />
                </mesh>
              )}
            </group>

            {/* 😇 Spinning Radiant Golden Halo (only visible during Angel Ascension Cutscene!) */}
            {isAngel && (
              <mesh
                ref={angelHaloRef}
                position={[0, 0.44, 0]}
                rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.17, 0.022, 10, 26]} />
                <meshStandardMaterial
                  color="#fef08a"
                  emissive="#facc15"
                  emissiveIntensity={1.6}
                  metalness={0.85}
                  roughness={0.12}
                />
              </mesh>
            )}

            {/* === BONE-MOUNTED HEADGEAR SLOT (slightly elevated & back-tilted so faces shine!) === */}
            {!hatDetached && headgear !== 'none' && (
              <group ref={hatMountRef} position={[0, 0.322, 0]}>
                <SculptedHeadgear
                  headgear={headgear}
                  customColor={headgearColor}
                  isFeminine={isFeminine}
                  bowLoopGeo={bank.satinBowLoop}
                  heartBroochGeo={bank.heartBrooch}
                  castShadow={castShadow}
                />
              </group>
            )}
          </group>

          {/* === BONE-SYNCED PUFF SHOULDERS, WRIST CUFFS, HANDS & HELD ITEMS (Arms are seamlessly skinned!) === */}
          <group ref={leftArmRef} position={[-shoulderX, 0.48, 0]}>
            <SculptedArm
              side={-1}
              handGeo={isFeminine ? bank.handFeminine : bank.hand}
              puffSleeveGeo={isFeminine && damageTier < 2 ? bank.puffShoulderFrill : undefined}
              puffColor={isRareCosplay ? '#fff1f2' : colors.lightTrim}
              cuffColor={isFeminine ? '#fdf2f8' : colors.darkTrim}
              handColor={colors.gloveCol}
              isFeminine={isFeminine}
              hasWristwatch={!isFeminine && (characterStyle === 'suit' || characterStyle === 'vip')}
              forearmRef={leftForearmRef}
              castShadow={castShadow}
            />
          </group>
          <group ref={rightArmRef} position={[shoulderX, 0.48, 0]}>
            <SculptedArm
              side={1}
              handGeo={isFeminine ? bank.handFeminine : bank.hand}
              puffSleeveGeo={isFeminine && damageTier < 2 ? bank.puffShoulderFrill : undefined}
              puffColor={isRareCosplay ? '#fff1f2' : colors.lightTrim}
              cuffColor={isFeminine ? '#fdf2f8' : colors.darkTrim}
              handColor={colors.gloveCol}
              isFeminine={isFeminine}
              forearmRef={rightForearmRef}
              toolType={toolType}
              heldProp={heldProp}
              castShadow={castShadow}
            />
          </group>
        </group>

        {/* === BONE-SYNCED ANKLE CUFFS & FOOTWEAR (Legs are seamlessly skinned! Sole @ Y = 0.00!) === */}
        <group ref={leftLegRef} position={[-hipX, 0.82, 0]}>
          <SculptedLeg
            shoeGeo={isFeminine ? bank.dressShoe : bank.sneakerShoe}
            bowLoopGeo={bank.satinBowLoop}
            cuffColor={colors.pantsDark}
            shoeColor={colors.shoeCol}
            accentColor={colors.neckRibbonCol}
            isFeminine={isFeminine}
            hasSkirt={hasSkirt}
            shinRef={leftShinRef}
            castShadow={castShadow}
          />
        </group>
        <group ref={rightLegRef} position={[hipX, 0.82, 0]}>
          <SculptedLeg
            shoeGeo={isFeminine ? bank.dressShoe : bank.sneakerShoe}
            bowLoopGeo={bank.satinBowLoop}
            cuffColor={colors.pantsDark}
            shoeColor={colors.shoeCol}
            accentColor={colors.neckRibbonCol}
            isFeminine={isFeminine}
            hasSkirt={hasSkirt}
            shinRef={rightShinRef}
            castShadow={castShadow}
          />
        </group>
      </group>
    </group>
  );
});

function SculptedHeadgear({
  headgear,
  customColor,
  isFeminine,
  bowLoopGeo,
  heartBroochGeo,
  castShadow,
}: {
  headgear: Exclude<HeadgearId, 'none'>;
  customColor?: string;
  isFeminine: boolean;
  bowLoopGeo: THREE.BufferGeometry;
  heartBroochGeo: THREE.BufferGeometry;
  castShadow: boolean;
}) {
  const s = isFeminine ? 0.92 : 1.0;

  if (
    headgear === 'guard_cap' ||
    headgear === 'warden_cap' ||
    headgear === 'director_cap' ||
    headgear === 'inspector_cap' ||
    headgear === 'paparazzi_cap'
  ) {
    const capCol =
      headgear === 'director_cap'
        ? '#881337'
        : headgear === 'warden_cap'
          ? '#7f1d1d'
          : headgear === 'inspector_cap'
            ? '#18181b'
            : headgear === 'paparazzi_cap'
              ? '#065f46'
              : '#0f172a';
    const bandCol =
      headgear === 'director_cap'
        ? '#d4af37'
        : headgear === 'inspector_cap'
          ? '#dc2626'
          : '#1e293b';
    return (
      <group scale={[s, s, s]}>
        <mesh position={[0, 0.015, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.175, 0.168, 0.065, 20]} />
          <meshStandardMaterial
            color={bandCol}
            roughness={headgear === 'director_cap' ? 0.3 : 0.72}
            metalness={headgear === 'director_cap' ? 0.72 : 0.05}
          />
        </mesh>
        <mesh position={[0, 0.075, 0.01]} castShadow={castShadow}>
          <cylinderGeometry args={[0.215, 0.172, 0.085, 20]} />
          <meshStandardMaterial color={capCol} roughness={0.78} />
        </mesh>
        <mesh
          position={[0, -0.01, -0.175]}
          rotation={[0.2, 0, 0]}
          scale={[1.05, 0.25, 0.78]}
          castShadow={castShadow}>
          <sphereGeometry
            args={[0.16, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]}
          />
          <meshStandardMaterial
            color="#09090b"
            roughness={0.28}
            metalness={0.28}
          />
        </mesh>
        {/* Cycle 13: Couture Gold Braided Chin-Cord & Crown Piping on Officer Caps! */}
        <mesh position={[0, 0.01, -0.112]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.145, 0.0085, 8, 22, Math.PI]} />
          <meshStandardMaterial color="#facc15" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.114, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.205, 0.006, 6, 24]} />
          <meshStandardMaterial
            color={headgear === 'director_cap' ? '#fde047' : '#cbd5e1'}
            metalness={0.84}
            roughness={0.22}
          />
        </mesh>
        {/* Ornate Emblem Crest + Ruby/Gold Center Gem */}
        <mesh
          geometry={isFeminine ? heartBroochGeo : undefined}
          position={[0, 0.062, -0.188]}
          scale={isFeminine ? [1.25, 1.25, 1.1] : [1, 1, 1]}>
          {!isFeminine && <octahedronGeometry args={[0.042, 0]} />}
          <meshStandardMaterial
            color={headgear === 'inspector_cap' ? '#ef4444' : '#eab308'}
            emissive={headgear === 'inspector_cap' ? '#7f1d1d' : '#713f12'}
            emissiveIntensity={0.28}
            metalness={0.9}
            roughness={0.16}
          />
        </mesh>
      </group>
    );
  }

  if (headgear === 'boss_headband') {
    return (
      <group position={[0, -0.07, 0]} scale={[s, s, s]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.178, 0.026, 8, 22]} />
          <meshStandardMaterial color="#dc2626" roughness={0.78} />
        </mesh>
      </group>
    );
  }

  if (headgear === 'tiara') {
    // Cycle 38: Sparkling Princess Diamond & Pearl Crystal Tiara Crown!
    return (
      <group position={[0, 0.012, -0.025]} rotation={[-0.14, 0, 0]} scale={[s, s, s]}>
        {/* Sculpted arched filigree gold headband */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.156, 0.01, 8, 28, Math.PI]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#a16207"
            emissiveIntensity={0.32}
            metalness={0.95}
            roughness={0.12}
          />
        </mesh>
        {/* 5 Rising Crystal-Tipped Tiara Spires with Central Ruby/Rose Heart Gem! */}
        {[
          [-0.58, 0.048, 0.011],
          [-0.28, 0.078, 0.014],
          [0, 0.106, 0.02],
          [0.28, 0.078, 0.014],
          [0.58, 0.048, 0.011],
        ].map(([ang, h, gemR], ti) => {
          const sx = Math.sin(ang) * 0.156;
          const sz = -Math.cos(ang) * 0.156;
          return (
            <group key={`ti_${ti}`} position={[sx, 0, sz]} rotation={[0, -ang, 0]}>
              <mesh position={[0, h * 0.45, 0]}>
                <coneGeometry args={[0.014, h, 4]} />
                <meshStandardMaterial color="#facc15" metalness={0.94} roughness={0.14} />
              </mesh>
              <mesh position={[0, h * 0.96, -0.005]}>
                <octahedronGeometry args={[gemR, 0]} />
                <meshPhysicalMaterial
                  color={ti === 2 ? '#fb7185' : '#fff1f2'}
                  emissive={ti === 2 ? '#f43f5e' : '#fbcfe8'}
                  emissiveIntensity={0.75}
                  roughness={0.08}
                  clearcoat={1.0}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  if (headgear === 'floral_crown') {
    // Cycle 38: Dreamy Sakura & Rose Blossom Princess Floral Wreath Crown!
    return (
      <group position={[0, 0.002, 0.005]} rotation={[-0.08, 0, 0]} scale={[s, s, s]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.178, 0.012, 8, 28]} />
          <meshStandardMaterial color="#15803d" roughness={0.68} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((fi) => {
          const ang = (fi / 8) * Math.PI * 2;
          const fx = Math.sin(ang) * 0.184;
          const fz = -Math.cos(ang) * 0.184;
          const col = fi % 3 === 0 ? '#fbcfe8' : fi % 3 === 1 ? '#fb7185' : '#fff1f2';
          return (
            <group key={`fl_${fi}`} position={[fx, 0.012, fz]} rotation={[0, -ang, 0]}>
              {[0, 1, 2, 3, 4].map((pi) => {
                const pa = (pi / 5) * Math.PI * 2;
                return (
                  <mesh
                    key={pi}
                    position={[Math.cos(pa) * 0.02, Math.sin(pa) * 0.02, -0.008]}
                    scale={[1.05, 0.85, 0.48]}>
                    <sphereGeometry args={[0.015, 8, 6]} />
                    <meshPhysicalMaterial
                      color={col}
                      emissive={col}
                      emissiveIntensity={0.22}
                      roughness={0.38}
                    />
                  </mesh>
                );
              })}
              <mesh position={[0, 0, -0.014]}>
                <sphereGeometry args={[0.01, 8, 8]} />
                <meshStandardMaterial color="#fde047" metalness={0.78} roughness={0.22} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  if (headgear === 'beret') {
    // Cycle 13: Adorable Tilted Parisian Beret + Top Stem + Woven Headband + Satin Ribbon Bow & Pearl Brooch!
    const beretCol = customColor ?? '#f472b6';
    return (
      <group
        position={[0.015, 0.042, 0.012]}
        rotation={[0.1, 0, 0.22]}
        scale={[s, s, s]}>
        {/* Woven beret headband trim */}
        <mesh position={[0, -0.028, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.158, 0.014, 8, 24]} />
          <meshStandardMaterial color="#831843" roughness={0.72} />
        </mesh>
        {/* Puffed Parisian beret crown */}
        <mesh scale={[1.16, 0.44, 1.12]} castShadow={castShadow}>
          <sphereGeometry args={[0.19, 22, 14]} />
          <meshPhysicalMaterial color={beretCol} roughness={0.78} sheen={0.62} />
        </mesh>
        {/* Cute top beret stem */}
        <mesh position={[0, 0.088, 0]} rotation={[0.15, 0, 0.2]}>
          <cylinderGeometry args={[0.008, 0.012, 0.036, 8]} />
          <meshStandardMaterial color={beretCol} roughness={0.8} />
        </mesh>
        {/* Side Satin Ribbon Bow & Pearl Charm! */}
        <group position={[-0.145, -0.005, -0.105]} rotation={[0.1, 0.75, 0.18]} scale={[0.72, 0.72, 0.72]}>
          <mesh geometry={bowLoopGeo} scale={[-1, 1, 1]}>
            <meshPhysicalMaterial color="#fff1f2" roughness={0.38} sheen={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={bowLoopGeo}>
            <meshPhysicalMaterial color="#fff1f2" roughness={0.38} sheen={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -0.012]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#fde047" metalness={0.9} roughness={0.16} />
          </mesh>
        </group>
      </group>
    );
  }

  if (headgear === 'top_hat' || headgear === 'vip_top_hat') {
    const isGold = headgear === 'vip_top_hat';
    return (
      <group position={[0, 0.02, 0]} scale={[s, s, s]}>
        <mesh castShadow={castShadow}>
          <cylinderGeometry args={[0.26, 0.26, 0.028, 22]} />
          <meshStandardMaterial
            color={isGold ? '#a16207' : '#1e1b4b'}
            metalness={isGold ? 0.72 : 0.08}
            roughness={isGold ? 0.34 : 0.72}
          />
        </mesh>
        <mesh position={[0, 0.15, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.165, 0.15, 0.28, 22]} />
          <meshStandardMaterial
            color={isGold ? '#eab308' : '#4c1d95'}
            metalness={isGold ? 0.78 : 0.06}
            roughness={isGold ? 0.3 : 0.72}
          />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.158, 0.158, 0.042, 22]} />
          <meshStandardMaterial
            color="#facc15"
            metalness={0.8}
            roughness={0.24}
          />
        </mesh>
        {/* Cycle 13: Couture Rose Brooch & Sweeping Ostrich Plume Feather! */}
        <group position={[0.145, 0.075, -0.065]} rotation={[0.15, -0.5, -0.24]}>
          <mesh geometry={heartBroochGeo} scale={[0.9, 0.9, 0.9]}>
            <meshPhysicalMaterial color="#f43f5e" emissive="#be123c" emissiveIntensity={0.35} clearcoat={0.9} />
          </mesh>
          <mesh position={[0.015, 0.12, 0.01]} rotation={[0.12, 0, -0.35]} scale={[0.45, 1.9, 0.22]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshPhysicalMaterial color="#fff1f2" emissive="#fbcfe8" emissiveIntensity={0.22} roughness={0.5} />
          </mesh>
        </group>
      </group>
    );
  }

  if (headgear === 'chef_toque') {
    return (
      <group position={[0, 0.02, 0]} scale={[s, s, s]}>
        <mesh position={[0, 0.06, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.18, 0.165, 0.16, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
        <mesh
          position={[0, 0.19, 0]}
          scale={[1.1, 0.85, 1.1]}
          castShadow={castShadow}>
          <sphereGeometry args={[0.19, 14, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (headgear === 'detective_cap' || headgear === 'reporter_fedora') {
    // Cycle 96: Tailored Noir Fedora with Ribbon Band, Gold Pin & Press Card!
    const col = headgear === 'detective_cap' ? '#44403c' : '#92400e';
    return (
      <group position={[0, 0.02, 0]} rotation={[0.08, 0, -0.06]} scale={[s, s, s]}>
        <mesh castShadow={castShadow} scale={[1.0, 1.0, 1.12]}>
          <cylinderGeometry args={[0.255, 0.265, 0.022, 22]} />
          <meshStandardMaterial color="#1c1917" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.075, 0]} castShadow={castShadow} scale={[0.96, 1.0, 1.08]}>
          <cylinderGeometry args={[0.148, 0.174, 0.135, 22]} />
          <meshStandardMaterial color={col} roughness={0.74} />
        </mesh>
        <mesh position={[0, 0.032, 0]} scale={[1.0, 1.0, 1.08]}>
          <cylinderGeometry args={[0.172, 0.176, 0.036, 22]} />
          <meshStandardMaterial color="#18181b" roughness={0.45} />
        </mesh>
        {headgear === 'reporter_fedora' && (
          <mesh position={[0.14, 0.055, -0.09]} rotation={[0.1, -0.6, -0.22]}>
            <boxGeometry args={[0.075, 0.052, 0.008]} />
            <meshStandardMaterial color="#fef9c3" roughness={0.6} />
          </mesh>
        )}
      </group>
    );
  }

  if (headgear === 'headphones') {
    // Cycle 13: Cute Glowing Sakura Cat-Ear Headphones for Feminine Cast + Plush Cushions!
    return (
      <group position={[0, -0.05, 0]} scale={[s, s, s]}>
        <mesh position={[0, 0.08, 0]}>
          <torusGeometry args={[0.19, 0.02, 8, 22, Math.PI]} />
          <meshStandardMaterial
            color={isFeminine ? '#f472b6' : '#06b6d4'}
            roughness={0.32}
            metalness={0.45}
          />
        </mesh>
        {isFeminine &&
          ([-1, 1] as const).map((side) => (
            <group
              key={`cat_${side}`}
              position={[side * 0.115, 0.24, 0]}
              rotation={[0, 0, -side * 0.34]}>
              <mesh>
                <coneGeometry args={[0.044, 0.095, 4]} />
                <meshStandardMaterial color="#f472b6" roughness={0.32} />
              </mesh>
              <mesh position={[0, -0.008, -0.018]} scale={[0.58, 0.65, 0.5]}>
                <coneGeometry args={[0.036, 0.075, 4]} />
                <meshStandardMaterial
                  color="#fbcfe8"
                  emissive="#f472b6"
                  emissiveIntensity={0.85}
                />
              </mesh>
            </group>
          ))}
        {[-0.19, 0.19].map((hx, i) => (
          <group key={i} position={[hx, -0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.065, 0.065, 0.052, 16]} />
              <meshStandardMaterial
                color={isFeminine ? '#fff1f2' : '#eab308'}
                metalness={0.55}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0, hx < 0 ? -0.028 : 0.028, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.012, 14]} />
              <meshStandardMaterial
                color={isFeminine ? '#f472b6' : '#06b6d4'}
                emissive={isFeminine ? '#ec4899' : '#0891b2'}
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  return (
    <group position={[0, -0.125, -0.175]} scale={[s, s, s]}>
      <mesh>
        <boxGeometry args={[0.24, 0.068, 0.055]} />
        <meshStandardMaterial
          color="#22c55e"
          emissive="#16a34a"
          emissiveIntensity={0.45}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>
    </group>
  );
}

function SculptedArm({
  side,
  handGeo,
  puffSleeveGeo,
  puffColor = '#fff5f8',
  cuffColor,
  handColor,
  isFeminine = false,
  hasWristwatch = false,
  forearmRef,
  toolType = 'none',
  heldProp = 'none',
  castShadow,
}: {
  side: -1 | 1;
  handGeo: THREE.BufferGeometry;
  puffSleeveGeo?: THREE.BufferGeometry;
  puffColor?: string;
  cuffColor: string;
  handColor: string;
  isFeminine?: boolean;
  hasWristwatch?: boolean;
  forearmRef: React.RefObject<THREE.Group | null>;
  toolType?: 'none' | 'pickaxe' | 'sword';
  heldProp?: HeldPropId;
  castShadow: boolean;
}) {
  const showBaton = toolType === 'sword' || heldProp === 'baton';
  return (
    <group>
      {/* Cycle 26: Delicate Princess Puff-Shoulder Lace Cap on Feminine Cast! */}
      {puffSleeveGeo && (
        <mesh geometry={puffSleeveGeo} castShadow={castShadow}>
          <meshPhysicalMaterial
            color={puffColor}
            roughness={0.6}
            sheen={0.76}
            sheenColor="#ffffff"
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
      {/* Upper arm, elbow & forearm are seamlessly skinned in the unified SkinnedMesh body! */}
      <group ref={forearmRef} position={[0, -0.3, 0]}>
        {/* Cycle 8 & 27: Delicate lace-frill cuff + Dainty Gold & Pearl Chain Bracelet on feminine wrists! */}
        <mesh position={[0, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[isFeminine ? 0.039 : 0.046, isFeminine ? 0.01 : 0.013, 8, 16]} />
          <meshStandardMaterial color={cuffColor} roughness={0.72} />
        </mesh>
        {/* Cycle 96: Metallic Luxury Chronograph Wristwatch for Tailored Suit Men! */}
        {hasWristwatch && (
          <group position={[0, -0.272, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.044, 0.008, 6, 16]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.14} />
            </mesh>
            <mesh position={[0, 0, -0.046]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.01, 12]} />
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.18} />
            </mesh>
          </group>
        )}
        {isFeminine && (
          <>
            <mesh position={[0, -0.264, 0]}>
              <cylinderGeometry args={[0.038, 0.052, 0.028, 14, 1, true]} />
              <meshPhysicalMaterial
                color="#fff5f8"
                roughness={0.66}
                sheen={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Dainty Gold Wrist Bangle & Glowing Pearl Bead */}
            <mesh position={[0, -0.278, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.037, 0.0045, 6, 16]} />
              <meshStandardMaterial color="#facc15" metalness={0.92} roughness={0.14} />
            </mesh>
            <mesh position={[0, -0.278, -0.04]}>
              <sphereGeometry args={[0.009, 8, 8]} />
              <meshPhysicalMaterial
                color="#fff1f2"
                emissive="#fda4af"
                emissiveIntensity={0.42}
                clearcoat={0.95}
              />
            </mesh>
          </>
        )}
        {/* Sculpted Palm & Curled Finger Hand + Opposable Thumb */}
        <mesh
          geometry={handGeo}
          position={[0, -0.32, -0.008]}
          castShadow={castShadow}>
          <meshPhysicalMaterial color={handColor} roughness={0.6} />
        </mesh>
        <mesh
          position={[-side * (isFeminine ? 0.035 : 0.044), -0.314, -0.028]}
          rotation={[0.35, 0, side * 0.45]}>
          <capsuleGeometry args={[isFeminine ? 0.0105 : 0.014, isFeminine ? 0.024 : 0.028, 4, 8]} />
          <meshPhysicalMaterial color={handColor} roughness={0.6} />
        </mesh>

        {showBaton && (
          <group position={[0, -0.34, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
            {/* Brushed Titanium Tactical Baton Shaft */}
            <mesh castShadow={castShadow}>
              <cylinderGeometry args={[0.026, 0.022, 0.64, 14]} />
              <meshStandardMaterial
                color="#1e293b"
                metalness={0.68}
                roughness={0.26}
              />
            </mesh>
            {/* Knurled Rubber Grip Sleeve */}
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.03, 0.029, 0.19, 14]} />
              <meshStandardMaterial color="#09090b" roughness={0.9} />
            </mesh>
            {/* Brass Guard Collar & Tonfa Side Grip */}
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.038, 0.038, 0.036, 14]} />
              <meshStandardMaterial
                color="#facc15"
                metalness={0.9}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0, 0.1, 0.085]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.016, 0.018, 0.14, 10]} />
              <meshStandardMaterial color="#18181b" roughness={0.7} />
            </mesh>
            {/* Steel Strike Tip & Pommel Lanyard Ring */}
            <mesh position={[0, -0.31, 0]}>
              <sphereGeometry args={[0.027, 10, 8]} />
              <meshStandardMaterial
                color="#cbd5e1"
                metalness={0.92}
                roughness={0.16}
              />
            </mesh>
            <mesh position={[0, 0.33, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.022, 0.005, 6, 12]} />
              <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        )}
        {/* Visible 3D Equipped Item in Right Hand (Letters / Blackmail / Bribe / Gadgets!) */}
        {!showBaton && heldProp !== 'none' && (
          <HeldItemMesh prop={heldProp} castShadow={castShadow} />
        )}
        {toolType === 'pickaxe' && (
          <group position={[0, -0.34, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh castShadow={castShadow}>
              <cylinderGeometry args={[0.022, 0.022, 0.68, 10]} />
              <meshStandardMaterial color="#8B5A2B" roughness={0.78} />
            </mesh>
            <mesh
              position={[0, 0.26, 0]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow={castShadow}>
              <boxGeometry args={[0.045, 0.44, 0.045]} />
              <meshStandardMaterial
                color="#94a3b8"
                metalness={0.82}
                roughness={0.22}
              />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

function SculptedLeg({
  shoeGeo,
  bowLoopGeo,
  cuffColor,
  shoeColor,
  accentColor,
  isFeminine,
  hasSkirt,
  shinRef,
  castShadow,
}: {
  shoeGeo: THREE.BufferGeometry;
  bowLoopGeo: THREE.BufferGeometry;
  cuffColor: string;
  shoeColor: string;
  accentColor: string;
  isFeminine: boolean;
  hasSkirt: boolean;
  shinRef: React.RefObject<THREE.Group | null>;
  castShadow: boolean;
}) {
  return (
    <group>
      {/* Thigh, knee & calf are seamlessly skinned in the unified SkinnedMesh body! */}
      <group ref={shinRef} position={[0, -0.37, 0]}>
        {/* Cycle 37: Delicate Lace Ankle-Sock Frill + Crossed Satin Ankle Strap + Gold Buckle! */}
        <mesh position={[0, -0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[isFeminine ? 0.042 : 0.06, isFeminine ? 0.01 : 0.014, 8, 16]} />
          <meshStandardMaterial
            color={isFeminine && hasSkirt ? '#fff5f8' : cuffColor}
            roughness={isFeminine && hasSkirt ? 0.56 : 0.82}
          />
        </mesh>
        {isFeminine && (
          <>
            {/* Scalloped White-Ivory Frill Ankle Cuff */}
            <mesh position={[0, -0.312, 0]}>
              <cylinderGeometry args={[0.056, 0.042, 0.032, 16, 1, true]} />
              <meshPhysicalMaterial
                color="#fff5f8"
                roughness={0.62}
                sheen={0.76}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Crossed Satin Ankle Straps with Gold Clasp! */}
            <mesh position={[0, -0.348, -0.008]} rotation={[Math.PI / 2 + 0.24, 0, 0.26]}>
              <torusGeometry args={[0.044, 0.005, 6, 16]} />
              <meshStandardMaterial color={accentColor} roughness={0.34} />
            </mesh>
            <mesh position={[0, -0.348, -0.008]} rotation={[Math.PI / 2 + 0.24, 0, -0.26]}>
              <torusGeometry args={[0.044, 0.005, 6, 16]} />
              <meshStandardMaterial color={accentColor} roughness={0.34} />
            </mesh>
          </>
        )}
        {/* Vertex-Sculpted Footwear (Bottom sole strictly at local Y = -0.45 -> world Y = 0.00!) */}
        <group position={[0, -0.4, -0.052]}>
          <mesh geometry={shoeGeo} castShadow={castShadow}>
            <meshStandardMaterial
              color={shoeColor}
              roughness={isFeminine ? 0.24 : 0.36}
              metalness={isFeminine ? 0.26 : 0.14}
            />
          </mesh>
          {/* Cycle 37: Haute-Couture Crimson Rouge Sole Accent + Mary-Jane Ribbon Bow! */}
          {isFeminine && (
            <>
              <mesh position={[0, -0.044, -0.006]}>
                <boxGeometry args={[0.074, 0.011, 0.228]} />
                <meshStandardMaterial color="#e11d48" roughness={0.28} metalness={0.18} />
              </mesh>
              <group position={[0, 0.018, -0.032]} scale={[0.44, 0.44, 0.44]}>
                <mesh geometry={bowLoopGeo} scale={[-1, 1, 1]}>
                  <meshPhysicalMaterial
                    color={accentColor}
                    roughness={0.38}
                    sheen={0.84}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh geometry={bowLoopGeo}>
                  <meshPhysicalMaterial
                    color={accentColor}
                    roughness={0.38}
                    sheen={0.84}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                <mesh position={[0, 0, -0.01]}>
                  <sphereGeometry args={[0.02, 8, 8]} />
                  <meshStandardMaterial
                    color="#fde047"
                    metalness={0.92}
                    roughness={0.16}
                  />
                </mesh>
              </group>
            </>
          )}
          {!isFeminine && (
            <mesh position={[0, -0.038, -0.008]}>
              <boxGeometry args={[0.142, 0.022, 0.285]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.76} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

/**
 * High-Detail Visible 3D Equipped Item held in the player's right hand during
 * Over-the-Shoulder & 1st-Person gameplay!
 */
function HeldItemMesh({
  prop,
  castShadow,
}: {
  prop: Exclude<HeldPropId, 'none' | 'baton'>;
  castShadow: boolean;
}) {
  const bananaGeo = useMemo(() => getSculptedBananaGeometry(), []);

  if (prop === 'extort') {
    // Top-Secret Manila Blackmail Dossier with Tab, Peeking Polaroid Photo, Brass Clip & Crimson Band!
    return (
      <group position={[0, -0.34, -0.15]} rotation={[0.45, 0.15, 0]}>
        <mesh castShadow={castShadow}>
          <boxGeometry args={[0.21, 0.024, 0.27]} />
          <meshStandardMaterial color="#d97706" roughness={0.78} />
        </mesh>
        {/* Folder index tab */}
        <mesh position={[-0.06, 0, -0.145]}>
          <boxGeometry args={[0.08, 0.02, 0.03]} />
          <meshStandardMaterial color="#b45309" roughness={0.8} />
        </mesh>
        {/* White inner document sheet stack */}
        <mesh position={[0.008, 0.005, 0.005]}>
          <boxGeometry args={[0.195, 0.018, 0.245]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.85} />
        </mesh>
        {/* Peeking Glossy Scandal Polaroid Photo + Brass Paperclip */}
        <group position={[0.03, 0.018, -0.05]} rotation={[0, 0.24, 0]}>
          <mesh>
            <boxGeometry args={[0.095, 0.006, 0.11]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.004, -0.008]}>
            <boxGeometry args={[0.078, 0.004, 0.074]} />
            <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.2} />
          </mesh>
        </group>
        {/* Crimson "TOP SECRET" Stamp Band */}
        <mesh position={[0, 0.016, 0.045]}>
          <boxGeometry args={[0.214, 0.007, 0.056]} />
          <meshStandardMaterial
            color="#dc2626"
            emissive="#7f1d1d"
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>
    );
  }

  if (prop === 'bribe_deal') {
    // Sleek Underworld Leather Attaché Briefcase with Curved Handle, Brass Corner Guards & Twin Locks!
    return (
      <group position={[0, -0.39, -0.06]} rotation={[0.15, 0, 0]}>
        <mesh castShadow={castShadow}>
          <boxGeometry args={[0.095, 0.23, 0.32]} />
          <meshStandardMaterial color="#18181b" roughness={0.38} metalness={0.22} />
        </mesh>
        {/* Arched Carry Handle */}
        <mesh position={[0, 0.125, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.048, 0.01, 8, 14, Math.PI]} />
          <meshStandardMaterial color="#27272a" roughness={0.45} />
        </mesh>
        {/* Dual Gold Combination Locks */}
        {[-0.085, 0.085].map((lz, i) => (
          <mesh key={i} position={[0, 0.115, lz]}>
            <boxGeometry args={[0.104, 0.028, 0.036]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
          </mesh>
        ))}
        {/* 4 Brass Corner Guards */}
        {[
          [-0.1, -0.145],
          [-0.1, 0.145],
          [0.1, -0.145],
          [0.1, 0.145],
        ].map(([cy, cz], i) => (
          <mesh key={i} position={[0, cy, cz]}>
            <boxGeometry args={[0.102, 0.038, 0.038]} />
            <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.2} />
          </mesh>
        ))}
        {/* Subtle Peeking Mint Banknote Corner */}
        <mesh position={[0, 0.06, -0.16]} rotation={[0, 0, 0.22]}>
          <boxGeometry args={[0.012, 0.055, 0.04]} />
          <meshStandardMaterial color="#4ade80" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (prop === 'rose') {
    return (
      <group position={[0, -0.34, -0.18]} rotation={[Math.PI / 2.2, 0, 0]}>
        <CraftedRoseProp scale={1.0} castShadow={castShadow} />
      </group>
    );
  }

  if (prop === 'banana') {
    return (
      <group position={[0, -0.34, -0.15]} rotation={[0.45, 0.35, 0.35]}>
        <mesh geometry={bananaGeo} castShadow={castShadow}>
          <meshStandardMaterial
            color="#facc15"
            roughness={0.36}
            emissive="#ca8a04"
            emissiveIntensity={0.12}
          />
        </mesh>
        {/* Woody stem crown & tip */}
        <mesh position={[-0.14, 0.09, 0]} rotation={[0, 0, 0.45]}>
          <cylinderGeometry args={[0.01, 0.014, 0.038, 8]} />
          <meshStandardMaterial color="#713f12" roughness={0.85} />
        </mesh>
        <mesh position={[0.17, 0.095, 0]}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshStandardMaterial color="#451a03" roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (prop === 'camera') {
    return (
      <group position={[0, -0.33, -0.15]}>
        <DetailedPressCamera scale={1.06} castShadow={castShadow} />
      </group>
    );
  }

  if (prop === 'megaphone') {
    return (
      <group position={[0, -0.34, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Flared Bullhorn Cone + Protective Rubber Rim */}
        <mesh castShadow={castShadow}>
          <coneGeometry args={[0.125, 0.28, 18, 1, true]} />
          <meshStandardMaterial
            color="#f43f5e"
            roughness={0.34}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.135, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.126, 0.012, 8, 20]} />
          <meshStandardMaterial color="#18181b" roughness={0.65} />
        </mesh>
        {/* Inner Acoustic Cone Cap */}
        <mesh position={[0, -0.02, 0]}>
          <sphereGeometry args={[0.042, 10, 8]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        {/* Rear Battery Housing & Pistol Handle Grip */}
        <mesh position={[0, 0.14, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.048, 0.042, 0.09, 14]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.12, 0.085]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.032, 0.05, 0.12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.75} />
        </mesh>
      </group>
    );
  }

  if (prop === 'smoke' || prop === 'firecracker') {
    return (
      <group position={[0, -0.34, -0.13]} rotation={[0.3, 0, 0.2]}>
        <mesh castShadow={castShadow}>
          <cylinderGeometry args={[0.046, 0.046, 0.18, 14]} />
          <meshStandardMaterial
            color={prop === 'firecracker' ? '#dc2626' : '#ec4899'}
            roughness={0.36}
            metalness={0.18}
          />
        </mesh>
        {/* Metallic End Caps & Center Stripe */}
        <mesh position={[0, 0.092, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.018, 14]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.032, 14]} />
          <meshStandardMaterial color="#facc15" roughness={0.4} />
        </mesh>
        {/* Brass Pull-Ring / Sizzling Fuse Spark */}
        <mesh position={[0.03, 0.115, 0]} rotation={[0, 0, 0.4]}>
          <torusGeometry args={[0.022, 0.005, 6, 12]} />
          <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.125, 0]}>
          <octahedronGeometry args={[0.022, 0]} />
          <meshBasicMaterial color="#fef08a" />
        </mesh>
      </group>
    );
  }

  if (prop === 'snack') {
    return (
      <group position={[0, -0.34, -0.13]}>
        <mesh castShadow={castShadow}>
          <cylinderGeometry args={[0.105, 0.1, 0.095, 16]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.048, 0]} castShadow={castShadow}>
          <cylinderGeometry args={[0.112, 0.112, 0.026, 16]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.23, 0.105, 0.026]} />
          <meshStandardMaterial color="#e11d48" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.026, 0.105, 0.23]} />
          <meshStandardMaterial color="#e11d48" roughness={0.4} />
        </mesh>
        {[-0.028, 0.028].map((bx, i) => (
          <mesh key={i} position={[bx, 0.072, 0]} rotation={[0, 0, bx < 0 ? 0.4 : -0.4]}>
            <torusGeometry args={[0.025, 0.009, 6, 12]} />
            <meshStandardMaterial color="#f43f5e" roughness={0.35} />
          </mesh>
        ))}
      </group>
    );
  }

  // Default: Crafted V-Flap Sealed Love / Gossip / Promo / Fan Mail / Breakup Envelope!
  const envColor =
    prop === 'love'
      ? '#fdf2f8'
      : prop === 'gossip'
        ? '#fef9c3'
        : prop === 'promo'
          ? '#e0f2fe'
          : prop === 'fan_mail'
            ? '#f3e8ff'
            : '#fecdd3';
  const flapColor =
    prop === 'love'
      ? '#fce7f3'
      : prop === 'gossip'
        ? '#fef08a'
        : prop === 'promo'
          ? '#bae6fd'
          : prop === 'fan_mail'
            ? '#e9d5ff'
            : '#fda4af';
  const sealColor =
    prop === 'love'
      ? '#e11d48'
      : prop === 'gossip'
        ? '#d97706'
        : prop === 'promo'
          ? '#0284c7'
          : prop === 'fan_mail'
            ? '#9333ea'
            : '#be123c';

  return (
    <group position={[0, -0.33, -0.14]} rotation={[0.42, 0.12, 0]}>
      <mesh castShadow={castShadow}>
        <boxGeometry args={[0.2, 0.016, 0.14]} />
        <meshStandardMaterial color={envColor} roughness={0.62} />
      </mesh>
      {/* Triangular Folded V-Flap on Top Face */}
      <mesh position={[0, 0.01, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.095, 0.095, 3]} />
        <meshStandardMaterial color={flapColor} roughness={0.58} />
      </mesh>
      {/* Raised Gold-Edged Wax Seal Stamp */}
      <mesh position={[0, 0.015, 0.01]}>
        <cylinderGeometry args={[0.028, 0.032, 0.01, 14]} />
        <meshStandardMaterial
          color={sealColor}
          emissive={sealColor}
          emissiveIntensity={0.42}
          roughness={0.24}
        />
      </mesh>
      <mesh position={[0, 0.02, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.024, 0.004, 6, 14]} />
        <meshStandardMaterial color="#facc15" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}
