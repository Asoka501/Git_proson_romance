/**
 * Milestone 0 / Sprint 0.1 — Items #20 & #21
 * Thin R3F Scene Orchestrator with Explicit 9-Stage 60Hz Frame Pipeline:
 * 1. Input Sampling & Buffer
 * 2. Time Control, Launch Beat & Deadline
 * 3. Player Physics, Conveyors, Passive Zones & Meal Cart
 * 4. Unified Proximity Targeting & Action Execution
 * 5. Stealth AI (Cameras, NPCs, Dogs, Roaming Animals)
 * 6. Gadgets, Lasers, World Events, Pickups & Goal Check
 * 7. Zero-Allocation Instanced FX Particles
 * 8. Camera Controller & 3D Guide Beams
 * 9. Throttled HUD Sync & Frame Telemetry
 */
import {Html} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {
  CapsuleCollider,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import type {MutableRefObject} from 'react';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {AnimalCharacter} from './components/AnimalCharacter';
import type {DungeonMapSnapshot} from './components/DungeonMapOverlay';
import {
  HumanoidCharacter,
  type HeldPropId,
} from './components/HumanoidCharacter';
import {getConfig} from './constants';
import {
  DetailedPressCamera,
  getCardboardBoxTexture,
} from './engine/propAssets';
import type {BodyType} from './engine/characterGeometries';
import type {RareCosplayId} from './engine/characterTextures';
import {
  executeAmbushOrWorldInteract,
  executeQuickSkills,
  executeRomanceOrGadgetAction,
  hasValidAmbushOrInteractTarget,
  hasValidTargetedRomanceAction,
} from './engine/actionExecutor';
import {
  computeMutatorMultiplier,
  type MutatorId,
} from './engine/customMutators';
import {buildReiwaSnsComment, type RoguePerkId} from './engine/roguePerks';
import {
  buildStageDungeonArch,
  createDungeonArchRuntime,
  mirrorStageDungeonArch,
} from './engine/dungeonArch';
import {FEEL_TUNING} from './engine/feelTuning';
import {
  spawnFlyingPropInList,
  stepFlyingProps,
  type FlyingPropRuntime,
} from './engine/flyingProps';
import {
  createCameraRigState,
  stepAaaGameplayCamera,
} from './engine/cameraController';
import {
  buildPrisonStatsSnapshot,
  createParticlePool,
  spawnBurstInPool,
  stepCelebrationCamera,
  stepInstancedParticles,
  stepLaunchCamera,
  stepVisualGuideBeams,
} from './engine/fxCameraPipeline';
import {
  compose3PanelMangaScoop,
  composeTabloidNewspaperPhoto,
  evaluateViewfinderFrame,
  type CameraLensFilter,
  type CapturedTabloidPhoto,
  type SelfiePoseId,
  type ViewfinderEvalResult,
} from './engine/photoScoring';
import {stepGadgetEntitiesAndLasers} from './engine/gadgetRuntime';
import {
  checkMailboxGoalReached,
  stepBuffAndCooldownTimers,
  stepWorldEventsAndDrops,
} from './engine/gimmickEvents';
import {
  createInputBufferState,
  createNormalizedFrameInput,
  sampleFrameInput,
} from './engine/inputFrame';
import {stepPlayerPhysics} from './engine/playerPhysics';
import {
  checkStageMissionSatisfied,
  computeScoopPoints,
  getStageEscapeHeadline,
  isSurvivalScoreMode,
  isTimedPlayMode,
  pickLiveViewerComment,
} from './engine/scoreRules';
import {
  buildDestinedPair,
  createInitialPickups,
  createInitialRuntimeCameras,
  createInitialRuntimeDogs,
  createInitialRuntimeNpcs,
  createInitialSimRuntime,
  resolveActiveStage,
} from './engine/simInit';
import {
  createFrameTelemetry,
  createVisualDirtyFlags,
  resetVisualDirtyFlags,
  type AwardScoopOptions,
  type FrameTelemetry,
  type GadgetEntityPools,
  type RuntimeBananaTrap,
  type RuntimeBubbleZone,
  type RuntimeDecoy,
  type RuntimeDiscoBall,
  type RuntimeDroneDrop,
  type RuntimeFirecracker,
  type RuntimeHolo,
  type RuntimeLure,
  type RuntimePaperPlane,
  type RuntimePickup,
  type RuntimeSmokeCloud,
  type RuntimeWaxPool,
  type RuntimeWhoopeeTrap,
  type SimEventSink,
} from './engine/simTypes';
import {getStageNavGrid, stepAgentAlongNavPath} from './engine/navGrid';
import {
  isBlockedByWalls,
  isFriendlyNpcRole,
  raycastCameraSpringArm,
  resolveSolidWorldCollisionXZ,
} from './engine/spatialMath';
import {
  emitSoundWave,
  stepGuardDogs,
  stepHumanoidNpcs,
  stepRoamingAnimals,
  stepSecurityCameras,
} from './engine/stealthAi';
import {
  resolveProximityContext,
  syncPrimaryLockOn,
} from './engine/targeting';
import {getText} from './i18n';
import {InputSnapshot, useInput} from './input';
import {PlayerAccessories3D} from './PlayerAccessories3D';
import {PrisonEnvironment} from './PrisonEnvironment';
import {ActionGymDebugLayer} from './scene/ActionGymDebugLayer';
import {DungeonArchitecture3D} from './scene/DungeonArchitecture3D';
import {FlyingPropsLayer} from './scene/FlyingPropsVisual';
import {ScoopBulletinBoard} from './scene/ScoopBulletinBoard';
import {StealthFieldIndicators} from './scene/StealthFieldIndicators';
import {
  BananaTrapMesh,
  BubbleZoneMesh,
  DecoyMannequinMesh,
  DiscoBallMesh,
  FirecrackerMesh,
  FloorCardboardBox,
  GuardDogVisual,
  HoloProjectorMesh,
  LaserGateVisual,
  LureMesh,
  MealCartVisual,
  NpcVisual,
  PaperPlaneMesh,
  PickupMesh,
  PressDroneSupplyMesh,
  SecretSwitchPad,
  SecurityCameraVisual,
  SmokeCloudMesh,
  SunLight,
  WaxPoolMesh,
  WhoopeeTrapMesh,
} from './scene/EntityVisuals';
import {getOutfitMeta, getPaletteMeta} from './scoopAlbum';
import {StageAnimalsLayer} from './StageAnimals';
import {StageGimmicksLayer} from './StageGimmicks';
import type {TouchState} from './TouchControls';
import type {
  AccessoryId,
  AccessoryLoadout,
  BingoCellId,
  CameraPreset,
  CareerStats,
  ChallengeModifierId,
  ComedyDisguiseId,
  CustomPaletteId,
  DailyMissionKind,
  DifficultyMode,
  DirectiveCardId,
  DogMood,
  FloatingPopupItem,
  GadgetMode,
  Lang,
  LetterType,
  LightingTintId,
  MvpSummary,
  NpcMood,
  NpcSpec,
  OmikujiLuckId,
  PlayMode,
  PlayerOutfitId,
  PrisonStats,
  RelationLink,
  ScoopCardId,
  ScoopTone,
  SeasonTheme,
  ShakeLevel,
  UpgradeLevels,
  WeatherPreset,
} from './types';
import {isBodyAlive, tempVec3, toVec3} from './utils';
import {GameState, gameAudio} from './utils/helper';

export interface SceneProps {
  gameLevel: number;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  inputRef: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  gameStateRef: MutableRefObject<GameState>;
  isPaused: boolean;
  isTitleShowcase?: boolean;
  showWorldLabels: boolean;
  usingTouch: boolean;
  balancedLoadout: boolean;
  onConsumeCraftedBonus: () => void;
  assistOnRef: MutableRefObject<boolean>;
  lang: Lang;
  outfit: PlayerOutfitId;
  palette: CustomPaletteId;
  accessory: AccessoryId;
  accessoryLoadout: AccessoryLoadout;
  weather: WeatherPreset;
  season: SeasonTheme;
  sponsorBoostActive: boolean;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  challenges: ChallengeModifierId[];
  activeMutators?: MutatorId[];
  roguePerks?: RoguePerkId[];
  onShowcaseCamChange?: (camIndex: number) => void;
  onKimeKoma?: (params: {
    title: string;
    subtitle: string;
    badge: string;
    tone: 'romance' | 'bowling' | 'viral' | 'boss';
  }) => void;
  onSpeedlineFlash?: (tone: 'romance' | 'ambush' | 'viral') => void;
  onLiveWipe?: SimEventSink['onLiveWipe'];
  onBulletTimePctChange?: (pct: number) => void;
  onIntroTargetChange?: (label: string) => void;
  sayCheeseRequestRef?: MutableRefObject<number>;
  onCastPhotoProgressChange?: (done: number, total: number) => void;
  onCornerPeekChange?: (active: boolean) => void;
  onPeepholeChange?: (active: boolean) => void;
  onBreathSteadyChange?: (active: boolean) => void;
  cameraLensFilter?: CameraLensFilter;
  handItemMode?: 'camera' | 'letter';
  colorblindMode: boolean;
  targetGuideEnabled: boolean;
  mirrorMode: boolean;
  nightmareMode: boolean;
  omikujiLuck: OmikujiLuckId | null;
  blindSpotGuideOn: boolean;
  lightingTint: LightingTintId;
  infiniteFloor: number;
  activePuzzleId: number;
  graffitiCollectedInitially: boolean;
  onGraffitiFound: (stageLevel: number) => void;
  selectedPartner: string;
  affinityMap: Record<string, number>;
  onCastMetric: (key: string, field: 'encounters' | 'romances' | 'slips') => void;
  starterDisguise: ComedyDisguiseId;
  gadgetMastery: Record<string, number>;
  onGadgetUsed: (gadgetKey: string) => void;
  craftedBonusRef: MutableRefObject<{
    bubble: number;
    confetti: number;
    disco: number;
    whoopee: number;
    grapple: number;
    shield: number;
  }>;
  shakeLevel: ShakeLevel;
  visualSfxOn: boolean;
  activeDirective: DirectiveCardId | null;
  activeGadget: GadgetMode;
  activeLetter: LetterType;
  cameraPreset: CameraPreset;
  activeGadgetRef: MutableRefObject<GadgetMode>;
  activeLetterRef: MutableRefObject<LetterType>;
  cameraPresetRef: MutableRefObject<CameraPreset>;
  cameraZoomRef: MutableRefObject<number>;
  cameraOrbitYawRef: MutableRefObject<number>;
  cameraOrbitPitchRef: MutableRefObject<number>;
  cameraOrbitVelRef?: MutableRefObject<{yaw: number; pitch: number}>;
  shoulderSide?: 1 | -1;
  cameraRecenterRequestRef?: MutableRefObject<number>;
  viewfinderActive?: boolean;
  viewfinderZoomRef?: MutableRefObject<number>;
  selfieMode?: boolean;
  selfiePose?: SelfiePoseId;
  onGoldenLensSecChange?: (sec: number) => void;
  onPhotoStreakChange?: (streak: number) => void;
  onRomancePhotoFlash?: () => void;
  dojoResetRequestRef?: MutableRefObject<number>;
  cctvCamIndex?: number;
  fakeAlarmRequestRef?: MutableRefObject<number>;
  onViewfinderZoomChange?: (nextZoom: number) => void;
  shutterRequestRef?: MutableRefObject<number>;
  burstShutterRequestRef?: MutableRefObject<number>;
  filmRemainingRef?: MutableRefObject<number>;
  filmUnlimited?: boolean;
  capturedPhotos?: CapturedTabloidPhoto[];
  onConsumeFilm?: () => void;
  onRefillFilm?: (count: number) => void;
  onViewfinderEval?: (res: ViewfinderEvalResult) => void;
  onPhotoCaptured?: (photo: CapturedTabloidPhoto) => void;
  onBurstProgressChange?: (step: number) => void;
  playerBodyType?: BodyType;
  playerCosplay?: RareCosplayId;
  upgradesRef: MutableRefObject<UpgradeLevels>;
  flashRequestRef: MutableRefObject<number>;
  duelWinRequestRef: MutableRefObject<number>;
  rollRequestRef: MutableRefObject<number>;
  whistleRequestRef: MutableRefObject<number>;
  poseRequestRef: MutableRefObject<number>;
  telemetryRef?: MutableRefObject<FrameTelemetry>;
  mapSnapshotRef?: MutableRefObject<DungeonMapSnapshot | null>;
  mapOpenRef?: MutableRefObject<boolean>;
  refreshMapSnapshotRef?: MutableRefObject<(() => void) | null>;
  showVisionRays?: boolean;
  gymCrowdSize?: number;
  gymRefillRequestRef?: MutableRefObject<number>;
  gymBatonRequestRef?: MutableRefObject<number>;
  gymFiestaRequestRef?: MutableRefObject<number>;
  gymWindRequestRef?: MutableRefObject<number>;
  gymKoRequestRef?: MutableRefObject<number>;
  gymDefeatPreviewRequestRef?: MutableRefObject<number>;
  gymHurtRequestRef?: MutableRefObject<number>;
  onCycleGadget: () => void;
  onCycleLetter: () => void;
  onCycleCamera: () => void;
  onToggleViewfinder?: () => void;
  onToggleMap?: () => void;
  onOpenMenu?: () => void;
  onStatsSync: (stats: PrisonStats) => void;
  onLaunchBeatChange: (label: string) => void;
  onDamageFlash: () => void;
  onScoopFlash: (
    headline: string,
    points: number,
    tone: ScoopTone,
    cardId?: ScoopCardId,
    isFoil?: boolean,
    elapsedSec?: number,
  ) => void;
  onRelationEvent: (from: string, to: string, kind: RelationLink['kind']) => void;
  onLiveComment: (text: string, tone: ScoopTone) => void;
  onRadioBroadcast: (text: string) => void;
  onBingoMark: (cell: BingoCellId) => void;
  onAchievementEvent: (
    kind:
      | 'banana_slip'
      | 'director_charmed'
      | 'paper_sniper'
      | 'dj_fever_king'
      | 'chicken_commander'
      | 'cat_bestie'
      | 'drone_hunter'
      | 'megaphone_maestro'
      | 'buzzer_miracle',
  ) => void;
  onAffinityGain: (castKey: string) => void;
  onCareerDelta: (delta: Partial<CareerStats>) => void;
  onDojoComplete: () => void;
  onSprintComplete: (score: number, mode: PlayMode) => void;
  onMvpReady: (mvp: MvpSummary | null) => void;
  onDailyMissionEvent: (kind: DailyMissionKind) => void;
  onHapticPulse: (pattern: number | number[]) => void;
  onStageClearedStats: (
    level: number,
    stageScoop: number,
    targetScoop: number,
    elapsedSec: number,
    zeroAlerts: boolean,
  ) => void;
  lowGraphicsMode?: boolean;
  ecoMode?: boolean;
  onBlackoutVisualChange: (active: boolean) => void;
  onFeverVisualChange: (active: boolean) => void;
}

const EMPTY_GIMMICKS: NonNullable<import('./types').StageDefinition['gimmicks']> = [];
const EMPTY_ANIMALS: NonNullable<import('./types').StageDefinition['animals']> = [];
const EMPTY_LASERS: NonNullable<import('./types').StageDefinition['lasers']> = [];
const EMPTY_CAPTURED_PHOTOS: CapturedTabloidPhoto[] = [];
const EMPTY_MUTATORS: MutatorId[] = [];
const EMPTY_PERKS: RoguePerkId[] = [];

const TINT_BG_MAP: Record<LightingTintId, string> = {
  default: '',
  noir_blue: '#0a1630',
  sakura_pink: '#330e2b',
  golden_hour: '#361f0b',
  cyber_neon: '#1e0836',
  emerald_matrix: '#062619',
};

const Scene = React.memo(function Scene(props: SceneProps) {
  const {
    gameLevel,
    setGameState,
    inputRef,
    touchRef,
    gameStateRef,
    isPaused,
    isTitleShowcase = false,
    showWorldLabels,
    usingTouch,
    balancedLoadout,
    onConsumeCraftedBonus,
    assistOnRef,
    lang,
    outfit,
    palette,
    accessory,
    accessoryLoadout,
    weather,
    season,
    sponsorBoostActive,
    playMode,
    difficulty,
    challenges,
    activeMutators = EMPTY_MUTATORS,
    roguePerks = EMPTY_PERKS,
    onShowcaseCamChange,
    onKimeKoma,
    onSpeedlineFlash,
    onLiveWipe,
    onBulletTimePctChange,
    onIntroTargetChange,
    sayCheeseRequestRef,
    onCastPhotoProgressChange,
    onCornerPeekChange,
    onPeepholeChange,
    onBreathSteadyChange,
    cameraLensFilter = 'standard',
    handItemMode = 'camera',
    colorblindMode,
    targetGuideEnabled,
    mirrorMode,
    nightmareMode,
    omikujiLuck,
    blindSpotGuideOn,
    lightingTint,
    infiniteFloor,
    activePuzzleId,
    graffitiCollectedInitially,
    onGraffitiFound,
    selectedPartner,
    affinityMap,
    onCastMetric,
    starterDisguise,
    gadgetMastery,
    onGadgetUsed,
    craftedBonusRef,
    shakeLevel,
    visualSfxOn,
    activeDirective,
    activeGadget,
    activeLetter,
    cameraPreset,
    activeGadgetRef,
    activeLetterRef,
    cameraPresetRef,
    cameraZoomRef,
    cameraOrbitYawRef,
    cameraOrbitPitchRef,
    cameraOrbitVelRef,
    shoulderSide = 1,
    cameraRecenterRequestRef,
    viewfinderActive = false,
    viewfinderZoomRef,
    selfieMode = false,
    selfiePose = 'peace',
    onGoldenLensSecChange,
    onPhotoStreakChange,
    onRomancePhotoFlash,
    dojoResetRequestRef,
    cctvCamIndex = -1,
    fakeAlarmRequestRef,
    shutterRequestRef,
    burstShutterRequestRef,
    filmRemainingRef,
    filmUnlimited = false,
    capturedPhotos = EMPTY_CAPTURED_PHOTOS,
    onConsumeFilm,
    onRefillFilm,
    onViewfinderEval,
    onPhotoCaptured,
    onBurstProgressChange,
    playerBodyType = 'athletic',
    playerCosplay = 'none',
    upgradesRef,
    flashRequestRef,
    duelWinRequestRef,
    rollRequestRef,
    whistleRequestRef,
    poseRequestRef,
    telemetryRef,
    mapSnapshotRef,
    mapOpenRef,
    refreshMapSnapshotRef,
    showVisionRays = false,
    gymCrowdSize = 4,
    gymRefillRequestRef,
    gymBatonRequestRef,
    gymFiestaRequestRef,
    gymWindRequestRef,
    gymKoRequestRef,
    gymDefeatPreviewRequestRef,
    gymHurtRequestRef,
    onCycleGadget,
    onCycleLetter,
    onCycleCamera,
    onToggleViewfinder,
    onToggleMap,
    onOpenMenu,
    onStatsSync,
    onLaunchBeatChange,
    onDamageFlash,
    onScoopFlash,
    onRelationEvent,
    onLiveComment,
    onRadioBroadcast,
    onBingoMark,
    onAchievementEvent,
    onAffinityGain,
    onCareerDelta,
    onDojoComplete,
    onSprintComplete,
    onMvpReady,
    onDailyMissionEvent,
    onHapticPulse,
    lowGraphicsMode = false,
    ecoMode = false,
    onStageClearedStats,
    onBlackoutVisualChange,
    onFeverVisualChange,
  } = props;
  const lightweight3d = lowGraphicsMode || ecoMode;

  const {camera, gl, scene, size} = useThree();
  const cameraRigRef = useRef(createCameraRigState());
  const showcaseWalkRef = useRef({
    px: 0,
    pz: 0,
    pHeading: 0,
    pTurnTimer: 1.5,
    catHeading: 0.7,
    chickenHeading: -1.2,
    initializedLevel: -1,
    lastCamIdx: -1,
    loveDemoTimer: 2.2,
  });
  const viewfinderEvalAccumRef = useRef(0);
  const photoEditionCountRef = useRef(1);
  const lastBulletPctRef = useRef(100);
  const lastIntroLabelRef = useRef('');
  const [extinguishersVisual, setExtinguishersVisual] = useState<
    Array<{id: string; x: number; z: number; popped: boolean}>
  >([]);
  const lastExtPoppedRef = useRef(0);
  const [alarmBellsVisual, setAlarmBellsVisual] = useState<
    Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}>
  >([]);
  const lastBellSigRef = useRef('');
  const [goldenFilmVisual, setGoldenFilmVisual] = useState<{
    x: number;
    z: number;
    collected: boolean;
  } | null>(null);
  const lastCornerPeekRef = useRef(false);
  const lastPeepholeRef = useRef(false);
  const lastBreathSteadyRef = useRef(false);
  const lastCastDoneRef = useRef(-1);
  const lastGoldenLensSecRef = useRef(0);
  const lastBlackoutFlickerRef = useRef(false);
  // v8.8 Idea #9: Dynamic Time-of-Day Deadline Shift (Midnight -> Pre-Dawn Crimson -> Golden Magic Hour!)
  const [dawnPhase, setDawnPhase] = useState<'midnight' | 'predawn' | 'magichour'>('midnight');
  const initialStageTimerRef = useRef<number>(90);
  // Wave 2 #7: 3-Shot Burst 3-Panel Manga Scoop Capture State
  const burstStateRef = useRef<{
    active: boolean;
    frames: HTMLCanvasElement[];
    bestEval: ViewfinderEvalResult | null;
    nextTimer: number;
  }>({active: false, frames: [], bestEval: null, nextTimer: 0});
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;
  const outfitRef = useRef<PlayerOutfitId>(outfit);
  outfitRef.current = outfit;
  const activeDirectiveRef = useRef<DirectiveCardId | null>(activeDirective);
  activeDirectiveRef.current = activeDirective;

  const outfitMeta = useMemo(() => getOutfitMeta(outfit), [outfit]);
  const paletteMeta = useMemo(() => getPaletteMeta(palette), [palette]);
  const cardboardTex = useMemo(() => getCardboardBoxTexture(), []);
  const playerBaseClothes =
    palette === 'outfit_default'
      ? outfitMeta.clothesColor
      : paletteMeta.clothesColor;
  const playerBasePants =
    palette === 'outfit_default' ? outfitMeta.pantsColor : paletteMeta.pantsColor;

  const {stage, activePuzzle} = useMemo(
    () =>
      resolveActiveStage({
        playMode,
        level: gameLevel || 1,
        infiniteFloor,
        activePuzzleId,
        mirrorMode,
        gymCrowdSize,
      }),
    [
      activePuzzleId,
      gameLevel,
      gymCrowdSize,
      infiniteFloor,
      mirrorMode,
      playMode,
    ],
  );

  const effChallenges = useMemo(
    () =>
      activePuzzle
        ? Array.from(new Set([...challenges, ...activePuzzle.forcedModifiers]))
        : challenges,
    [activePuzzle, challenges],
  );

  const dungeonArch = useMemo(() => {
    const baseArch = buildStageDungeonArch(stage);
    return mirrorMode ? mirrorStageDungeonArch(baseArch) : baseArch;
  }, [mirrorMode, stage]);
  const dungeonRtRef = useRef(createDungeonArchRuntime(dungeonArch));
  const [archVisualState, setArchVisualState] = useState(() => ({
    openDoorIds: [] as string[],
    unlockedDoorIds: [] as string[],
    collectedKeyIds: [] as string[],
    closedShutterIds: Array.from(dungeonRtRef.current.closedShutterIds),
    controlRoomOverridden: false,
  }));
  const [nearDoorIdVisual, setNearDoorIdVisual] = useState<string | null>(null);
  const [nearShutterIdVisual, setNearShutterIdVisual] = useState<string | null>(null);
  const [nearTerminalVisual, setNearTerminalVisual] = useState(false);
  const [hangingSignDroppedVisual, setHangingSignDroppedVisual] = useState(false);
  const [nearSignLatchVisual, setNearSignLatchVisual] = useState(false);
  const [nearZiplineEndVisual, setNearZiplineEndVisual] = useState<'a' | 'b' | null>(null);
  const syncArchVisual = useCallback(() => {
    const rt = dungeonRtRef.current;
    setArchVisualState({
      openDoorIds: Array.from(rt.openDoorIds),
      unlockedDoorIds: Array.from(rt.unlockedDoorIds),
      collectedKeyIds: Array.from(rt.collectedKeyIds),
      closedShutterIds: Array.from(rt.closedShutterIds),
      controlRoomOverridden: rt.controlRoomOverridden,
    });
  }, []);
  useEffect(() => {
    dungeonRtRef.current = createDungeonArchRuntime(dungeonArch);
    syncArchVisual();
  }, [dungeonArch, syncArchVisual]);

  const hideableWalls = useMemo(
    () => stage.walls.filter((w) => w.kind === 'locker' || w.kind === 'crate'),
    [stage.walls],
  );
  const destinedPair = useMemo(() => buildDestinedPair(stage), [stage]);
  const initialPickups = useMemo(
    () => createInitialPickups(stage, playMode),
    [playMode, stage],
  );

  // Scene & Entity Refs
  const playerBodyRef = useRef<RapierRigidBody>(null);
  const playerVisualRef = useRef<THREE.Group>(null);
  const playerAccessoryRigRef = useRef<THREE.Group>(null);
  const playerGazePosRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.55, 0));
  const stealthRingRef = useRef<THREE.Mesh>(null);
  const soundRippleRef = useRef<THREE.Mesh>(null);
  const soundRippleMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const postArrowRef = useRef<THREE.Group>(null);
  const guideLineRef = useRef<THREE.Mesh>(null);
  const guideLineMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const magnetBeamRef = useRef<THREE.Mesh>(null);
  const megaphoneConeRef = useRef<THREE.Mesh>(null);
  const mascotCatRef = useRef<THREE.Group>(null);
  const chickenRef = useRef<THREE.Group>(null);
  const horseRef = useRef<THREE.Group>(null);
  const cartGroupRef = useRef<THREE.Group>(null);
  const droneGroupRef = useRef<THREE.Group>(null);
  const crateGroupRef = useRef<THREE.Group>(null);
  const particleMeshRef = useRef<THREE.InstancedMesh>(null);
  const planeRefsMap = useRef<Map<number, THREE.Group>>(new Map());
  const registerPlaneRef = useCallback((id: number, g: THREE.Group | null) => {
    if (g) planeRefsMap.current.set(id, g);
    else planeRefsMap.current.delete(id);
  }, []);
  const flyingPropsRef = useRef<FlyingPropRuntime[]>([]);
  const flyingPropRefsMap = useRef<Map<number, THREE.Group>>(new Map());
  const [flyingPropsVisual, setFlyingPropsVisual] = useState<FlyingPropRuntime[]>([]);
  const registerFlyingPropRef = useCallback((id: number, g: THREE.Group | null) => {
    if (g) flyingPropRefsMap.current.set(id, g);
    else flyingPropRefsMap.current.delete(id);
  }, []);

  // Visual React States (only updated on discrete spawn/despawn/mood/proximity transitions!)
  const [playerAnim, setPlayerAnim] = useState<'idle' | 'walk' | 'run' | 'action'>('idle');
  const [isSneakingVisual, setIsSneakingVisual] = useState(false);
  const [crawlCoverKindVisual, setCrawlCoverKindVisual] = useState<
    'none' | 'table' | 'desk' | 'crawl_duct'
  >('none');
  const [disguiseRankVisual, setDisguiseRankVisual] = useState<0 | 1 | 2>(
    outfit === 'legend_paparazzi' && !effChallenges.includes('no_disguise') ? 1 : 0,
  );
  const [hasBatonVisual, setHasBatonVisual] = useState(false);
  const [mailboxUnlocked, setMailboxUnlocked] = useState(false);
  const [npcMoods, setNpcMoods] = useState<Record<string, NpcMood>>({});
  const [dogMoods, setDogMoods] = useState<Record<string, DogMood>>({});
  const [targetNpcId, setTargetNpcId] = useState<string | null>(null);
  const [nearHideWallId, setNearHideWallId] = useState<string | null>(null);
  const [activeHideWallId, setActiveHideWallId] = useState<string | null>(null);
  const [activeHidePos, setActiveHidePos] = useState<[number, number, number] | null>(null);
  const [isBlackoutVisual, setIsBlackoutVisual] = useState(false);
  const [breakerReadyVisual, setBreakerReadyVisual] = useState(true);
  const [nearBreakerVisual, setNearBreakerVisual] = useState(false);
  const [micReadyVisual, setMicReadyVisual] = useState(true);
  const [isBroadcastingVisual, setIsBroadcastingVisual] = useState(false);
  const [nearMicVisual, setNearMicVisual] = useState(false);
  const [safeCluesVisual, setSafeCluesVisual] = useState(0);
  const [safeOpenedVisual, setSafeOpenedVisual] = useState(false);
  const [nearSafeVisual, setNearSafeVisual] = useState(false);
  const [ductReadyVisual, setDuctReadyVisual] = useState(true);
  const [nearDuctIdxVisual, setNearDuctIdxVisual] = useState(-1);
  const [pickupsState, setPickupsState] = useState<RuntimePickup[]>(() => initialPickups);
  const [luresVisual, setLuresVisual] = useState<RuntimeLure[]>([]);
  const [bananaTrapsVisual, setBananaTrapsVisual] = useState<RuntimeBananaTrap[]>([]);
  const [decoysVisual, setDecoysVisual] = useState<RuntimeDecoy[]>([]);
  const [waxPoolsVisual, setWaxPoolsVisual] = useState<RuntimeWaxPool[]>([]);
  const [smokeCloudsVisual, setSmokeCloudsVisual] = useState<RuntimeSmokeCloud[]>([]);
  const [firecrackersVisual, setFirecrackersVisual] = useState<RuntimeFirecracker[]>([]);
  const [paperPlanesVisual, setPaperPlanesVisual] = useState<RuntimePaperPlane[]>([]);
  const [holosVisual, setHolosVisual] = useState<RuntimeHolo[]>([]);
  const [bubbleZonesVisual, setBubbleZonesVisual] = useState<RuntimeBubbleZone[]>([]);
  const [whoopeesVisual, setWhoopeesVisual] = useState<RuntimeWhoopeeTrap[]>([]);
  const [discoBallsVisual, setDiscoBallsVisual] = useState<RuntimeDiscoBall[]>([]);
  const [mirrorShieldVisual, setMirrorShieldVisual] = useState(false);
  const [hackActiveVisual, setHackActiveVisual] = useState(false);
  const [usedGimmicksVisual, setUsedGimmicksVisual] = useState<string[]>([]);
  const [usedAnimalsVisual, setUsedAnimalsVisual] = useState<string[]>([]);
  const [nearGimmickIdVisual, setNearGimmickIdVisual] = useState<string | null>(null);
  const [nearAnimalIdVisual, setNearAnimalIdVisual] = useState<string | null>(null);
  const [nearGraffitiVisual, setNearGraffitiVisual] = useState(false);
  const [nearNpcLabelId, setNearNpcLabelId] = useState<string | null>(null);
  const [nearDogLabelId, setNearDogLabelId] = useState<string | null>(null);
  const [nearSecretSwitchVisual, setNearSecretSwitchVisual] = useState(false);
  const [nearBoardVisual, setNearBoardVisual] = useState(false);
  const [boardHudVisual, setBoardHudVisual] = useState({wanted: 0, scoop: 0, align: 0});
  const [conveyorsReversedVisual, setConveyorsReversedVisual] = useState(false);
  const [shutterActiveVisual, setShutterActiveVisual] = useState(false);
  const [steamActiveVisual, setSteamActiveVisual] = useState(false);
  const [graffitiVisual, setGraffitiVisual] = useState(graffitiCollectedInitially);
  const [droneDropVisual, setDroneDropVisual] = useState<RuntimeDroneDrop>({
    active: false,
    phase: 'flying',
    droneX: -18,
    droneZ: 0,
    crateX: 0,
    crateY: 6,
    crateZ: 0,
  });
  const [secretGateOpenVisual, setSecretGateOpenVisual] = useState(false);
  const [nearCatVisual, setNearCatVisual] = useState(false);
  const [chickenPanicVisual, setChickenPanicVisual] = useState(false);
  const [goldenTimeVisual, setGoldenTimeVisual] = useState(false);
  const [cloakActiveVisual, setCloakActiveVisual] = useState(false);
  const [nearPianoVisual, setNearPianoVisual] = useState(false);
  const [nearHorseVisual, setNearHorseVisual] = useState(false);
  const [comedyDisguiseVisual, setComedyDisguiseVisual] = useState<ComedyDisguiseId>(
    effChallenges.includes('no_disguise') ? 'none' : starterDisguise,
  );
  const [inBoxVisual, setInBoxVisual] = useState(false);
  const [nearBoxVisual, setNearBoxVisual] = useState(false);
  const [boxPosVisual, setBoxPosVisual] = useState<[number, number]>(stage.boxPos);
  const [tunnelDigsVisual, setTunnelDigsVisual] = useState(0);
  const [nearTunnelVisual, setNearTunnelVisual] = useState(false);
  const [coffeeBreakVisual, setCoffeeBreakVisual] = useState(false);
  const [nearEavesdropVisual, setNearEavesdropVisual] = useState(false);
  const [celebratingVisual, setCelebratingVisual] = useState(false);
  const [defeatKindVisual, setDefeatKindVisual] = useState<
    'none' | 'arrest' | 'angel' | 'despair'
  >('none');
  const gymDefeatCycleRef = useRef(0);
  const [damageTierVisual, setDamageTierVisual] = useState<0 | 1 | 2>(0);
  const [isHurtVisual, setIsHurtVisual] = useState(false);
  const [feverVisual, setFeverVisual] = useState(false);
  const [windGustVisual, setWindGustVisual] = useState(false);
  const [loveHandFlashVisual, setLoveHandFlashVisual] = useState(false);
  const [snipeArcVisual, setSnipeArcVisual] = useState(false);
  const gymWindTimerRef = useRef(0);
  const [popups, setPopups] = useState<FloatingPopupItem[]>([]);
  const [speechBubbles, setSpeechBubbles] = useState<FloatingPopupItem[]>([]);

  // Simulation Runtime Refs (6 domains + entity pools + recycled zero-alloc buffers)
  const simRef = useRef(
    createInitialSimRuntime({
      stage,
      activePuzzle,
      playMode,
      difficulty,
      effChallenges,
      outfit,
      starterDisguise,
      activeDirective,
      omikujiLuck,
      selectedPartner,
      upgrades: upgradesRef.current,
      craftedBonus: craftedBonusRef.current,
      balancedLoadout,
      graffitiCollectedInitially,
      initialAlignment:
        typeof gameStateRef.current.alignment === 'number'
          ? gameStateRef.current.alignment
          : 0,
      lang,
    }),
  );
  const npcsRef = useRef(createInitialRuntimeNpcs(stage));
  const dogsRef = useRef(createInitialRuntimeDogs(stage));
  const camerasRef = useRef(createInitialRuntimeCameras(stage));
  const poolsRef = useRef<GadgetEntityPools>({
    pickups: initialPickups,
    lures: [],
    bananaTraps: [],
    decoys: [],
    waxPools: [],
    smokeClouds: [],
    firecrackers: [],
    paperPlanes: [],
    holos: [],
    bubbleZones: [],
    whoopees: [],
    discoBalls: [],
  });
  const particlesRef = useRef(createParticlePool(FEEL_TUNING.particlePoolSize));
  const dirtyRef = useRef(createVisualDirtyFlags());
  const frameInputRef = useRef(createNormalizedFrameInput());
  const inputBufferRef = useRef(createInputBufferState());
  const playerLocomotionRef = useRef(simRef.current.locomotion);
  playerLocomotionRef.current = simRef.current.locomotion;
  const localTelemetryRef = useRef<FrameTelemetry>(createFrameTelemetry());
  const activeTelemetryRef = telemetryRef ?? localTelemetryRef;
  const activeTelemetry = activeTelemetryRef.current;

  const mvpCountsRef = useRef<
    Record<string, {nameJa: string; nameEn: string; role: NpcSpec['role'] | 'k9'; count: number}>
  >({});
  const nextPopupIdRef = useRef(1);
  const nextSpeechIdRef = useRef(1);

  const spawnBurst = useCallback(
    (x: number, y: number, z: number, color: string, count = 14) => {
      spawnBurstInPool(particlesRef.current, x, y, z, color, count);
    },
    [],
  );

  const spawnFlyingProp = useCallback(
    (params: Parameters<SimEventSink['spawnFlyingProp']>[0]) => {
      spawnFlyingPropInList(flyingPropsRef.current, params);
      setFlyingPropsVisual([...flyingPropsRef.current]);
    },
    [],
  );

  const spawnPopup = useCallback(
    (x: number, y: number, z: number, text: string, colorClass: string) => {
      const id = nextPopupIdRef.current++;
      setPopups((prev) => [...prev.slice(-5), {id, x, y, z, text, colorClass}]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1150);
    },
    [],
  );

  const spawnDialogue = useCallback(
    (
      x: number,
      y: number,
      z: number,
      ja: string,
      en: string,
      colorClass = 'bg-white text-stone-950 border-pink-400',
    ) => {
      const id = nextSpeechIdRef.current++;
      const text = langRef.current === 'en' ? en : ja;
      setSpeechBubbles((prev) => [...prev.slice(-3), {id, x, y, z, text, colorClass}]);
      window.setTimeout(() => {
        setSpeechBubbles((prev) => prev.filter((b) => b.id !== id));
      }, 2400);
    },
    [],
  );

  const bumpMvp = useCallback(
    (id: string, nameJa: string, nameEn: string, role: NpcSpec['role'] | 'k9') => {
      const cur = mvpCountsRef.current[id];
      if (cur) cur.count += 1;
      else mvpCountsRef.current[id] = {nameJa, nameEn, role, count: 1};
    },
    [],
  );

  const registerNpcRefs = useCallback(
    (
      id: string,
      group: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
      highlight: THREE.Mesh | null,
    ) => {
      const target = npcsRef.current.find((n) => n.spec.id === id);
      if (target) {
        target.groupRef = group;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
        target.highlightRef = highlight;
      }
    },
    [],
  );

  const registerDogRefs = useCallback(
    (
      id: string,
      group: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
    ) => {
      const target = dogsRef.current.find((d) => d.spec.id === id);
      if (target) {
        target.groupRef = group;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
      }
    },
    [],
  );

  const registerCameraRefs = useCallback(
    (
      id: string,
      pivot: THREE.Group | null,
      coneMat: THREE.MeshBasicMaterial | null,
      coneMesh: THREE.Mesh | null,
      beamMat: THREE.MeshBasicMaterial | null,
      beamMesh: THREE.Mesh | null,
    ) => {
      const target = camerasRef.current.find((c) => c.spec.id === id);
      if (target) {
        target.pivotRef = pivot;
        target.coneMatRef = coneMat;
        target.coneMeshRef = coneMesh;
        target.beamMatRef = beamMat;
        target.beamMeshRef = beamMesh;
      }
    },
    [],
  );

  const buildMapSnapshot = useCallback(() => {
    if (!mapSnapshotRef) return;
    const s = simRef.current;
    const langNow = langRef.current;
    mapSnapshotRef.current = {
      stage,
      dungeonArch,
      openDoorIds: Array.from(dungeonRtRef.current.openDoorIds),
      closedShutterIds: Array.from(dungeonRtRef.current.closedShutterIds),
      collectedKeyIds: Array.from(dungeonRtRef.current.collectedKeyIds),
      controlRoomOverridden: dungeonRtRef.current.controlRoomOverridden,
      px: s.px,
      py: s.py,
      pz: s.pz,
      rotY: s.rotY,
      safeOpened: s.safeOpened,
      mailboxUnlocked: s.mailboxUnlocked,
      extinguishers: s.extinguishers.map((ex) => ({...ex})),
      alarmBells: s.alarmBells.map((bl) => ({...bl})),
      goldenFilmRoll: s.goldenFilmRoll ? {...s.goldenFilmRoll} : null,
      npcs: npcsRef.current.map((n) => ({
        id: n.spec.id,
        name: langNow === 'en' ? n.spec.nameEn : n.spec.name,
        role: n.spec.role,
        x: n.x,
        y: n.y,
        z: n.z,
        rotY: n.rotY,
        mood: n.mood,
        visionRange: n.spec.visionRange,
        visionHalfAngle: n.spec.visionHalfAngle,
        isFriendly: isFriendlyNpcRole(n.spec.role),
      })),
    };
  }, [dungeonArch, mapSnapshotRef, stage]);

  useEffect(() => {
    if (!refreshMapSnapshotRef) return;
    refreshMapSnapshotRef.current = buildMapSnapshot;
    return () => {
      if (refreshMapSnapshotRef.current === buildMapSnapshot) {
        refreshMapSnapshotRef.current = null;
      }
    };
  }, [buildMapSnapshot, refreshMapSnapshotRef]);

  // Initial mount sync, WebGL clear-state guard & camera placement
  useEffect(() => {
    gl.autoClear = true;
    gl.autoClearColor = true;
    gl.autoClearDepth = true;
    const s = simRef.current;
    initialStageTimerRef.current = Math.max(30, s.timer || 90);
    // Wave 3 #9: Apply Custom Night Mutators at Stage Start!
    if (activeMutators.includes('iron_stealth')) {
      s.lives = 1;
    }
    if (activeMutators.includes('romance_chaos')) {
      s.roses += 2;
      s.snacks += 2;
    }
    onLaunchBeatChange(
      s.launchTimer > 0 ? getText(langRef.current).launchReady : '',
    );
    onBlackoutVisualChange(false);
    onFeverVisualChange(false);
    const initialProx = resolveProximityContext({
      s,
      stage,
      hideableWalls,
      npcs: npcsRef.current,
      dogs: dogsRef.current,
      pools: poolsRef.current,
      outfit: outfitRef.current,
      activeDirective: activeDirectiveRef.current,
      upgrades: upgradesRef.current,
      extraAssist: assistOnRef.current,
      usingTouch,
      lang: langRef.current,
    });
    onStatsSync(
      buildPrisonStatsSnapshot({
        s,
        stage,
        prox: initialProx,
        npcs: npcsRef.current,
        dogs: dogsRef.current,
        destinedPair,
        playMode,
        infiniteFloor,
        selectedPartner,
        activeGadget: activeGadgetRef.current,
        activeLetter: activeLetterRef.current,
        isOnIce: false,
        lang: langRef.current,
      }),
    );
    setGameState((prev) => ({...prev, timer: s.timer, lives: s.lives}));
    if (cameraPresetRef.current === 'shoulder') {
      camera.position.set(
        stage.spawnPos[0] + 0.56,
        2.52,
        stage.spawnPos[1] + 3.72,
      );
      camera.lookAt(stage.spawnPos[0] + 0.56, 1.32, stage.spawnPos[1] - 4.8);
    } else {
      camera.position.set(
        stage.spawnPos[0] + getConfig('cameraX'),
        getConfig('cameraY'),
        stage.spawnPos[1] + getConfig('cameraZ'),
      );
      camera.lookAt(
        stage.spawnPos[0],
        FEEL_TUNING.playerEyeHeight,
        stage.spawnPos[1],
      );
    }
    onConsumeCraftedBonus();
  }, [
    activeGadgetRef,
    activeLetterRef,
    assistOnRef,
    camera,
    destinedPair,
    hideableWalls,
    infiniteFloor,
    onBlackoutVisualChange,
    onConsumeCraftedBonus,
    onFeverVisualChange,
    onLaunchBeatChange,
    gl,
    onStatsSync,
    playMode,
    selectedPartner,
    setGameState,
    stage,
    upgradesRef,
    usingTouch,
  ]);

  // Apply Editor Directive card gifts immediately when selected after mount
  const directiveAppliedRef = useRef<DirectiveCardId | null>(activeDirective);
  useEffect(() => {
    if (!activeDirective || directiveAppliedRef.current === activeDirective) return;
    directiveAppliedRef.current = activeDirective;
    const s = simRef.current;
    const noGad = effChallenges.includes('no_gadgets');
    if (activeDirective === 'romance_surge' && !noGad) s.roses += 1;
    else if (activeDirective === 'banana_jackpot' && !noGad) s.bananas += 2;
    else if (activeDirective === 'speed_blitz' && !noGad) s.bananas += 1;
    else if (activeDirective === 'cat_paradise') s.luckyCatTimer = Math.max(s.luckyCatTimer, 30);
    else if (activeDirective === 'chicken_festival' && !noGad) s.rubberChickens += 2;
    else if (activeDirective === 'magnetic_storm' && !noGad) s.magnets += 2;
    else if (activeDirective === 'love_amp' && !noGad) {
      s.megaphones += 2;
      s.bubbleMachines += 1;
    } else if (activeDirective === 'golden_lens') {
      s.goldenTimeTimer = Math.max(s.goldenTimeTimer, 30);
    } else if (activeDirective === 'clairvoyance_eye') {
      s.hackTimer = Math.max(s.hackTimer, 15.0);
    } else if (activeDirective === 'triple_fever') {
      s.snsBuzz = 100;
      s.chaosCarnivalTimer = Math.max(s.chaosCarnivalTimer, 12.0);
    }
  }, [activeDirective, effChallenges]);

  // Responsive Portrait FOV baseline (fine dynamic FOV breathing is driven in cameraController.ts!)
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const aspect = size.width / Math.max(1, size.height);
      const baseFov = getConfig('fov');
      const nextFov =
        aspect < 1
          ? Math.min(78, baseFov / Math.pow(Math.max(aspect, 0.45), 0.38))
          : baseFov;
      cameraRigRef.current.currentFov = nextFov;
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  // Core Score Awarder
  const awardScoop = useCallback(
    (
      basePoints: number,
      headlineJa: string,
      headlineEn: string,
      tone: ScoopTone,
      options?: AwardScoopOptions,
    ) => {
      const s = simRef.current;
      const isEn = langRef.current === 'en';
      if (options?.alignmentDelta) {
        s.alignment = THREE.MathUtils.clamp(
          s.alignment + options.alignmentDelta,
          -100,
          100,
        );
      }
      if (options?.countsCombo !== false) {
        s.comboCount = s.comboTimer > 0 ? s.comboCount + 1 : 1;
        s.comboTimer = FEEL_TUNING.comboWindowSec;
        if (s.comboCount >= 2) gameAudio.playComboChime(s.comboCount);
        if (s.comboCount >= 3 && s.goldenTimeTimer <= 0 && s.goldenTimeCooldown <= 0) {
          s.goldenTimeTimer = FEEL_TUNING.goldenTimeDurationSec;
          s.goldenTimeCooldown = FEEL_TUNING.goldenTimeCooldownSec;
          gameAudio.playPowerupChime();
          onHapticPulse([35, 30, 50]);
          onLiveComment(
            isEn
              ? '✨ EMERGENCY GOLDEN TIME (15s)!! 2x LIVE SNAP POINTS!!'
              : '✨ 緊急ゴールデンタイム開幕(15秒)!! 生激写スコア2倍!!',
            'goal',
          );
        }
      }

      const {points: rawPoints, comboMult, fameActive} = computeScoopPoints({
        basePoints,
        tone,
        s,
        difficulty,
        activeDirective: activeDirectiveRef.current,
        sponsorBoostActive,
        nightmareMode,
        omikujiLuck,
        playMode,
        outfit: outfitRef.current,
        selectedPartner,
      });
      const mutatorMult = computeMutatorMultiplier(activeMutators);
      const viralFeverMult = s.viralFeverTimer > 0 ? 2.0 : 1.0;
      const viralPerkBoost = roguePerks.includes('viral_overclock')
        ? 1 + Math.min(0.9, (s.coupleCount + s.triangleCount) * 0.15)
        : 1.0;
      const points = Math.round(
        rawPoints * mutatorMult * viralFeverMult * viralPerkBoost,
      );

      if (s.chaosCarnivalTimer <= 0) {
        const chaosGain =
          (tone === 'romance' ? 14 : 10) *
          (activeMutators.includes('romance_chaos') ? 2 : 1);
        s.chaosHeat = Math.min(100, s.chaosHeat + chaosGain);
        if (s.chaosHeat >= 100) {
          s.chaosHeat = 0;
          s.chaosCarnivalTimer = FEEL_TUNING.chaosCarnivalDurationSec;
          gameAudio.playVictoryFanfare();
          spawnBurst(s.px, 2.5, s.pz, '#f472b6', 24);
          spawnBurst(s.px, 2.7, s.pz, '#facc15', 22);
          onLiveComment(
            isEn
              ? '🌈 SUPER CHAOS CARNIVAL (15s)!! ALL SCOOPS 1.8x!!'
              : '🌈 超カオスカーニバル発動(15秒)!! 全スクープ1.8倍!!',
            'blackout',
          );
        }
      }
      if (s.comboCount >= 5 && !s.comboApplauseDone) {
        s.comboApplauseDone = true;
        spawnPopup(
          s.px,
          2.9,
          s.pz,
          isEn ? '👏 SUPERSTAR APPLAUSE!!' : '👏 5連コンボ大喝采!!',
          'text-amber-100 bg-fuchsia-900 border-yellow-300',
        );
      }
      onCareerDelta({totalScoopPts: points});

      if (options?.majorFlash) {
        gameAudio.playRadioJingle();
        onRadioBroadcast(isEn ? headlineEn : headlineJa);
      }
      if (options?.majorFlash || options?.isFoil) {
        s.hitstopTimer = Math.max(s.hitstopTimer, FEEL_TUNING.majorHitstopSec);
      }
      if (s.comboCount >= 2 || options?.majorFlash || s.wantedLevel >= 2) {
        onLiveComment(pickLiveViewerComment(tone, isEn), tone);
      }

      let finalHeadline = isEn ? headlineEn : headlineJa;
      let finalTone = tone;
      let triggerFlash = Boolean(options?.majorFlash);
      let unlockedCard = options?.cardId;

      if (fameActive && !s.fameMilestoneAwarded) {
        s.fameMilestoneAwarded = true;
        triggerFlash = true;
        if (s.alignment >= 40) unlockedCard = unlockedCard ?? 'justice_hero';
        finalHeadline =
          s.alignment >= 40
            ? isEn
              ? '[HERO AWAKENED] Prison Superstar! All Scoops 1.25x!'
              : '【正義覚醒】模範ヒーロー認定！全スクープ1.25倍ボーナス発動！'
            : isEn
              ? '[INFAMY AWAKENED] Notorious Phantom! All Scoops 1.25x!'
              : '【悪名覚醒】監獄カリスマ悪党認定！全スクープ1.25倍ボーナス発動！';
        finalTone = s.alignment >= 40 ? 'justice' : 'ambush';
        gameAudio.playPowerupChime();
      }

      const viralGainMult = roguePerks.includes('viral_overclock') ? 2.0 : 1.0;
      if (tone === 'romance') {
        s.readerLove = Math.min(100, s.readerLove + 26);
        s.snsBuzz = Math.min(100, s.snsBuzz + Math.round(22 * viralGainMult));
      } else if (tone === 'ambush' || tone === 'bribe') {
        s.directorRage = Math.min(100, s.directorRage + 28);
        s.snsBuzz = Math.min(100, s.snsBuzz + Math.round(20 * viralGainMult));
      } else {
        s.readerLove = Math.min(100, s.readerLove + 16);
        s.directorRage = Math.min(100, s.directorRage + 14);
        s.snsBuzz = Math.min(100, s.snsBuzz + Math.round(22 * viralGainMult));
      }

      // v8.0 Reiwa Live SNS Viral Likes, Trending Hashtag & 2x BUZZ FEVER Explosion!
      const snsKind =
        tone === 'romance'
          ? 'love_letter'
          : tone === 'ambush'
            ? 'ambush'
            : 'photo';
      const snsEvt = buildReiwaSnsComment(snsKind, langRef.current);
      s.viralLikes += Math.round(
        snsEvt.likesDelta * (s.viralFeverTimer > 0 ? 2.2 : 1.0),
      );
      s.viralTrendTag = snsEvt.tag;
      if (points >= 110 || options?.majorFlash) {
        onLiveComment(snsEvt.text, tone);
      }
      if (s.snsBuzz >= 100 && s.viralFeverTimer <= 0) {
        s.snsBuzz = 12;
        s.viralFeverTimer = 14.0;
        const feverEvt = buildReiwaSnsComment('viral_fever', langRef.current);
        s.viralLikes += feverEvt.likesDelta;
        s.viralTrendTag = feverEvt.tag;
        gameAudio.playVictoryFanfare();
        spawnBurst(s.px, 2.4, s.pz, '#f43f5e', 26);
        spawnBurst(s.px, 2.7, s.pz, '#facc15', 22);
        onLiveComment(feverEvt.text, 'romance');
        onKimeKoma?.({
          title: isEn
            ? 'VIRAL BUZZ FEVER ×2.0!!'
            : '大炎上SNSバズフィーバー 2倍!!',
          subtitle: isEn
            ? '#1 Worldwide Trending! ALL Scoops & Likes DOUBLED for 14s!!'
            : '世界トレンド1位突破!! 14秒間スコア＆いいね獲得2倍!!',
          badge: '🔥 #1 TREND',
          tone: 'viral',
        });
      }

      let extraBaroBonus = 0;
      const baroAvg = Math.round((s.readerLove + s.directorRage + s.snsBuzz) / 3);
      if (baroAvg >= FEEL_TUNING.barometerTriggerAvg) {
        s.readerLove = 15;
        s.directorRage = 15;
        s.snsBuzz = 15;
        extraBaroBonus = FEEL_TUNING.barometerBonusPts;
        gameAudio.playVictoryFanfare();
        spawnBurst(s.px, 2.3, s.pz, '#facc15', 24);
        spawnPopup(
          s.px,
          3.1,
          s.pz,
          isEn ? '📈 100% VIRAL EXTRA +450pt!!' : '📈 世論100%号外 +450pt!!',
          'text-stone-950 bg-amber-300 border-white',
        );
        onLiveComment(
          isEn
            ? '📈 PUBLIC OPINION 100%!! MEGA EXTRA EDITION +450pt!!'
            : '📈 世論支持率100%突破!! 号外メガボーナス+450pt!!',
          'goal',
        );
      }

      s.stageScoop += points + extraBaroBonus;
      s.lastHeadline = finalHeadline;
      s.lastHeadlineTone = finalTone;

      const [px, py, pz] = options?.popupPos ?? [s.px, 2.5, s.pz];
      // Dopamine Polish #1: Expanding floor shockwave + Manga 3D Onomatopoeia on juicy hits!
      if (points >= 90 || options?.majorFlash) {
        const waveCol =
          tone === 'romance'
            ? '#f472b6'
            : tone === 'ambush'
              ? '#fb923c'
              : tone === 'justice'
                ? '#38bdf8'
                : '#facc15';
        emitSoundWave(s, px, pz, options?.majorFlash ? 7.2 : 4.2, waveCol, 0.52);
        if (options?.majorFlash || points >= 200) {
          onSpeedlineFlash?.(
            tone === 'romance' ? 'romance' : tone === 'ambush' ? 'ambush' : 'viral',
          );
        }
      }
      const mangaSfx =
        visualSfxOn && !options?.popupSuffix
          ? tone === 'romance'
            ? isEn
              ? '💘SWOON!'
              : '💘ズキューン♡'
            : tone === 'ambush'
              ? isEn
                ? '💥WHAM!!'
                : '💥バキッ!!'
              : tone === 'bribe'
                ? isEn
                  ? '💰KA-CHING!'
                  : '💰ジャリン!'
                : ''
          : '';
      const suffixStr = options?.popupSuffix || mangaSfx;
      const popColor =
        tone === 'romance'
          ? 'text-pink-200 bg-pink-950/90 border-pink-400'
          : tone === 'justice'
            ? 'text-sky-200 bg-sky-950/90 border-sky-400'
            : tone === 'blackout'
              ? 'text-fuchsia-200 bg-fuchsia-950/90 border-fuchsia-400'
              : 'text-amber-200 bg-stone-950/90 border-amber-400';
      spawnPopup(
        px,
        py,
        pz,
        `+${points}pt${suffixStr ? ` ${suffixStr}` : ''}${comboMult > 1 ? ` x${comboMult}` : ''}`,
        popColor,
      );

      if (
        !unlockedCard &&
        triggerFlash &&
        (stage.floorType === 'ferry' || stage.floorType === 'airship')
      ) {
        unlockedCard = 'ocean_panic';
      }
      if (unlockedCard === 'drone_supply_heist' || unlockedCard === 'library_secret_vault') {
        onRefillFilm?.(2);
      }
      if (triggerFlash || unlockedCard) {
        onScoopFlash(
          finalHeadline,
          points,
          finalTone,
          unlockedCard,
          Boolean(options?.isFoil),
          Math.floor(s.elapsedSec),
        );
      }
      if (!s.mailboxUnlocked && s.stageScoop >= stage.targetScoop) {
        s.mailboxUnlocked = true;
        setMailboxUnlocked(true);
        gameAudio.playPowerupChime();
        spawnBurst(stage.mailboxPos[0], 2.0, stage.mailboxPos[1], '#34d399', 18);
        s.lastHeadline = getStageEscapeHeadline(stage.floorType, langRef.current);
        s.lastHeadlineTone = 'goal';
      }
      setGameState((prev) => ({
        ...prev,
        score: prev.score + points + extraBaroBonus,
        alignment: s.alignment,
      }));
    },
    [
      difficulty,
      nightmareMode,
      omikujiLuck,
      onCareerDelta,
      onHapticPulse,
      onLiveComment,
      onRadioBroadcast,
      onRefillFilm,
      onScoopFlash,
      playMode,
      selectedPartner,
      setGameState,
      spawnBurst,
      spawnPopup,
      sponsorBoostActive,
      stage.floorType,
      stage.mailboxPos,
      stage.targetScoop,
    ],
  );

  const checkStageMissionComplete = useCallback(() => {
    const s = simRef.current;
    if (!checkStageMissionSatisfied(stage, s)) return;
    s.missionCompleted = true;
    gameAudio.playLevelUpStinger();
    awardScoop(
      stage.mission.bonusPoints,
      `【号外指令達成!!】${stage.mission.titleJa}`,
      `[MISSION CLEAR!!] ${stage.mission.titleEn}`,
      'goal',
      {majorFlash: true, countsCombo: false, popupSuffix: '🎯'},
    );
  }, [awardScoop, stage]);

  // Authoritative Simulation Event Sink (Item #3)
  const sinkRef = useRef<SimEventSink>(null as unknown as SimEventSink);
  sinkRef.current = {
    awardScoop,
    checkStageMissionComplete,
    bumpMvp,
    spawnBurst,
    spawnFlyingProp,
    spawnPopup,
    spawnDialogue,
    onDamageFlash,
    onScoopFlash,
    onRelationEvent,
    onLiveComment,
    onKimeKoma,
    onSpeedlineFlash,
    onLiveWipe,
    onRadioBroadcast,
    onBingoMark,
    onAchievementEvent,
    onAffinityGain,
    onCareerDelta,
    onCastMetric,
    onGadgetUsed,
    onDailyMissionEvent,
    onHapticPulse,
    onGraffitiFound,
    onDojoComplete,
    onSprintComplete,
    onMvpReady,
    onStageClearedStats,
    onBlackoutVisualChange,
    onFeverVisualChange,
    onLaunchBeatChange,
    onStatsSync,
    setLivesUi: (lives) => setGameState((prev) => ({...prev, lives})),
    setGameOver: (failReason) =>
      setGameState((prev) => ({...prev, lives: 0, status: 'GAME_OVER', failReason})),
    setTimeSync: (wholeSec) => setGameState((prev) => ({...prev, timer: wholeSec})),
    setVictoryDirect: (bonusScore, alignment) =>
      setGameState((prev) => ({
        ...prev,
        score: prev.score + bonusScore,
        timer: 0,
        status: 'VICTORY',
        alignment,
      })),
    setDisguiseRankVisual,
    setHasBatonVisual,
    setComedyDisguiseVisual,
    setActiveHideVisual: (wallId, pos) => {
      setActiveHideWallId(wallId);
      setActiveHidePos(pos);
    },
    forceFlushHideOut: () => {
      const sNow = simRef.current;
      sNow.isHiding = false;
      sNow.hideTimer = 0;
      sNow.hideWallId = null;
      sNow.px = sNow.hideReturnX;
      sNow.py = 0;
      sNow.vy = 0;
      sNow.pz = sNow.hideReturnZ;
      setActiveHideWallId(null);
      setActiveHidePos(null);
      const b = playerBodyRef.current;
      if (b && isBodyAlive(b)) {
        b.setTranslation(
          toVec3({x: sNow.hideReturnX, y: 0.05, z: sNow.hideReturnZ}),
          true,
        );
      }
      if (playerVisualRef.current) {
        playerVisualRef.current.visible = true;
      }
    },
    setIsBlackoutVisual,
    setBreakerReadyVisual,
    setIsBroadcastingVisual,
    setMicReadyVisual,
    setDuctReadyVisual,
    setSafeOpenedVisual: (open) => {
      setSafeOpenedVisual(open);
      if (open) onRefillFilm?.(2);
    },
    setTunnelDigsVisual,
    setCoffeeBreakVisual,
    setSecretGateOpenVisual,
    setInBoxVisual,
    setBoxPosVisual,
    setFeverVisual,
    setCelebratingVisual,
    setPlayerAnim,
    setNpcMoodsMap: setNpcMoods,
  };

  // =========================================================================
  // MAIN 60Hz 9-STAGE PIPELINE LOOP (Item #21)
  // =========================================================================
  useFrame(({clock}, rawDelta) => {
    // Opening Screen Redesign: 100% Wall-Safe, Physics-Respecting Live 3D Prison Diorama!
    if (isTitleShowcase && gameStateRef.current.status === 'START') {
      const demoDt = Math.min(rawDelta, 0.05);
      const t = clock.getElapsedTime();
      const s = simRef.current;
      const archWalls = dungeonRtRef.current.allArchWalls;
      const navGrid = getStageNavGrid(stage, dungeonArch.roomWalls);
      const borderLimit = Math.max(4, stage.arenaHalfSize - 1.35);

      // v8.0 Authentic Wall-Corner 4-Channel CCTV Zapping Camera (switches every 4.2s with static zap!)
      const sw = showcaseWalkRef.current;
      const camIdx = Math.floor(t / 4.2) % 4;
      if (camIdx !== sw.lastCamIdx) {
        sw.lastCamIdx = camIdx;
        onShowcaseCamChange?.(camIdx);
      }
      const wallM = Math.max(6.2, stage.arenaHalfSize - 1.35);
      const cctvMounts: Array<{
        pos: [number, number, number];
        look: [number, number, number];
      }> = [
        {pos: [wallM, 5.15, -wallM], look: [-1.8, 1.25, 1.2]},
        {pos: [-wallM, 5.15, -wallM], look: [1.6, 1.25, 1.4]},
        {pos: [wallM, 5.05, wallM], look: [-1.5, 1.25, -1.6]},
        {pos: [-wallM, 5.05, wallM], look: [1.4, 1.25, -1.4]},
      ];
      const mount = cctvMounts[camIdx];
      const panSweep = Math.sin(t * 0.65 + camIdx * 1.4) * 2.4;
      camera.position.set(mount.pos[0], mount.pos[1], mount.pos[2]);
      camera.lookAt(
        mount.look[0] + panSweep,
        mount.look[1],
        mount.look[2] + panSweep * 0.45,
      );

      // Collision-checked protagonist patrol around open clear floor (ZERO wall penetration!)
      if (sw.initializedLevel !== stage.level) {
        sw.initializedLevel = stage.level;
        sw.px = stage.spawnPos[0];
        sw.pz = stage.spawnPos[1];
        sw.pHeading = 0;
        sw.pTurnTimer = 2.0;
      }
      if (playerVisualRef.current) {
        sw.pTurnTimer -= demoDt;
        const pSpd = 2.15;
        const vx = -Math.sin(sw.pHeading);
        const vz = -Math.cos(sw.pHeading);
        const candX = sw.px + vx * pSpd * demoDt;
        const candZ = sw.pz + vz * pSpd * demoDt;
        const hitsBounds =
          Math.abs(candX) > borderLimit ||
          Math.abs(candZ) > borderLimit ||
          Math.hypot(candX - stage.spawnPos[0], candZ - stage.spawnPos[1]) > 4.2;
        const hitsWall = isBlockedByWalls(
          candX,
          candZ,
          stage.walls,
          0.56,
          archWalls,
        );
        const hitsCart =
          Math.abs(candX - s.cartX) < 1.25 && Math.abs(candZ - s.cartZ) < 0.95;
        if (!hitsBounds && !hitsWall && !hitsCart) {
          sw.px = candX;
          sw.pz = candZ;
          if (sw.pTurnTimer <= 0) {
            sw.pTurnTimer = 1.8 + Math.random() * 1.4;
            sw.pHeading += (Math.random() > 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.7);
          }
        } else {
          // Smoothly steer away from wall/obstacle until a clear corridor opens!
          sw.pHeading += 1.45;
          sw.pTurnTimer = 1.4;
        }
        // playerVisualRef is child of RigidBody positioned at stage.spawnPos -> apply local delta!
        playerVisualRef.current.position.set(
          sw.px - stage.spawnPos[0],
          0,
          sw.pz - stage.spawnPos[1],
        );
        playerVisualRef.current.rotation.y = sw.pHeading;
        const loc = s.locomotion;
        loc.pose = 'walk';
        loc.speedNorm = 0.78;
        loc.stridePhase += demoDt * 8.4;
        loc.sneakBlend = 0;
        loc.crawlBlend = 0;
        loc.hipDropY = 0;
      }

      // Real A* NavMesh + Wall-Collision patrol for ALL Guards & Inmates (ZERO wall clipping!)
      for (let i = 0; i < npcsRef.current.length; i++) {
        const n = npcsRef.current[i];
        const wps = n.spec.waypoints;
        if (wps.length >= 2) {
          const wp = wps[n.waypointIdx % wps.length];
          if (Math.hypot(wp[0] - n.x, wp[1] - n.z) < 0.65) {
            n.stuckTimer = 0;
            n.waypointIdx = (n.waypointIdx + n.patrolDir + wps.length) % wps.length;
            n.navTimer = 0;
          } else {
            stepAgentAlongNavPath({
              agent: n,
              targetX: wp[0],
              targetZ: wp[1],
              speed: n.spec.speed * 0.78,
              turnRate: 6.5,
              dt: demoDt,
              grid: navGrid,
              stage,
              extraWalls: archWalls,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.48,
            });
            if (n.stuckTimer >= 0.7) {
              n.stuckTimer = 0;
              n.patrolDir = n.patrolDir === 1 ? -1 : 1;
              n.waypointIdx = (n.waypointIdx + n.patrolDir + wps.length) % wps.length;
              n.navPath = [];
              n.navTimer = 0;
              n.rotY += Math.PI * 0.85;
            }
          }
        }
        const nFix = resolveSolidWorldCollisionXZ({
          x: n.x,
          z: n.z,
          radius: 0.44,
          stage,
          extraWalls: archWalls,
          allowCrawlUnder: false,
        });
        n.x = nFix.x;
        n.z = nFix.z;
        if (n.groupRef) {
          n.groupRef.position.set(n.x, 0, n.z);
          n.groupRef.rotation.y = n.rotY;
        }
      }

      // Real A* NavMesh + Wall-Collision patrol for Guard Dogs!
      for (let i = 0; i < dogsRef.current.length; i++) {
        const dg = dogsRef.current[i];
        const wps = dg.spec.waypoints;
        if (wps.length >= 2) {
          const wp = wps[dg.waypointIdx % wps.length];
          if (Math.hypot(wp[0] - dg.x, wp[1] - dg.z) < 0.65) {
            dg.stuckTimer = 0;
            dg.waypointIdx = (dg.waypointIdx + dg.patrolDir + wps.length) % wps.length;
            dg.navTimer = 0;
          } else {
            stepAgentAlongNavPath({
              agent: dg,
              targetX: wp[0],
              targetZ: wp[1],
              speed: dg.spec.speed * 0.78,
              turnRate: 7.0,
              dt: demoDt,
              grid: navGrid,
              stage,
              extraWalls: archWalls,
              cartX: s.cartX,
              cartZ: s.cartZ,
              pad: 0.44,
            });
            if (dg.stuckTimer >= 0.7) {
              dg.stuckTimer = 0;
              dg.patrolDir = dg.patrolDir === 1 ? -1 : 1;
              dg.waypointIdx = (dg.waypointIdx + dg.patrolDir + wps.length) % wps.length;
              dg.navPath = [];
              dg.navTimer = 0;
              dg.rotY += Math.PI * 0.85;
            }
          }
        }
        const dFix = resolveSolidWorldCollisionXZ({
          x: dg.x,
          z: dg.z,
          radius: 0.42,
          stage,
          extraWalls: archWalls,
          allowCrawlUnder: false,
        });
        dg.x = dFix.x;
        dg.z = dFix.z;
        if (dg.groupRef) {
          dg.groupRef.position.set(dg.x, 0, dg.z);
          dg.groupRef.rotation.y = dg.rotY;
        }
      }

      // Collision-checked Mascot Cat & Chicken wandering (bounce cleanly off walls & furniture!)
      const stepShowcasePet = (
        curX: number,
        curZ: number,
        heading: number,
        spd: number,
        pad: number,
      ): {x: number; z: number; h: number} => {
        const nx = curX - Math.sin(heading) * spd * demoDt;
        const nz = curZ - Math.cos(heading) * spd * demoDt;
        if (
          Math.abs(nx) < borderLimit &&
          Math.abs(nz) < borderLimit &&
          !isBlockedByWalls(nx, nz, stage.walls, pad, archWalls)
        ) {
          return {x: nx, z: nz, h: heading + Math.sin(t * 0.8) * 0.28 * demoDt};
        }
        return {x: curX, z: curZ, h: heading + 1.55};
      };
      const catStep = stepShowcasePet(s.catX, s.catZ, sw.catHeading, 1.85, 0.46);
      s.catX = catStep.x;
      s.catZ = catStep.z;
      sw.catHeading = catStep.h;
      if (mascotCatRef.current) {
        mascotCatRef.current.position.set(s.catX, 0, s.catZ);
        mascotCatRef.current.rotation.y = sw.catHeading;
      }
      const chStep = stepShowcasePet(
        s.chickenX,
        s.chickenZ,
        sw.chickenHeading,
        1.65,
        0.42,
      );
      s.chickenX = chStep.x;
      s.chickenZ = chStep.z;
      sw.chickenHeading = chStep.h;
      if (chickenRef.current) {
        chickenRef.current.position.set(s.chickenX, 0, s.chickenZ);
        chickenRef.current.rotation.y = sw.chickenHeading;
      }

      // Toss a visible spinning 3D Love Letter + pink heart burst in the live CCTV background every 2.8s!
      sw.loveDemoTimer -= demoDt;
      if (sw.loveDemoTimer <= 0 && npcsRef.current.length > 0) {
        sw.loveDemoTimer = 2.8;
        const targetN =
          npcsRef.current[Math.floor(Math.random() * npcsRef.current.length)];
        spawnFlyingProp({
          kind: 'love_letter',
          x: sw.px,
          y: 1.45,
          z: sw.pz,
          dirX: targetN.x - sw.px,
          dirZ: targetN.z - sw.pz,
          power: 0.9,
        });
        spawnBurst(targetN.x, 1.9, targetN.z, '#f472b6', 14);
      }
      if (
        stepFlyingProps(
          flyingPropsRef.current,
          flyingPropRefsMap.current,
          stage.arenaHalfSize,
          demoDt,
          stage.walls,
          archWalls,
          dungeonArch,
        )
      ) {
        setFlyingPropsVisual([...flyingPropsRef.current]);
      }
      stepInstancedParticles(particleMeshRef.current, particlesRef.current, demoDt, 3.5, 5);
      return;
    }
    if (playerVisualRef.current && (playerVisualRef.current.position.x !== 0 || playerVisualRef.current.position.z !== 0)) {
      playerVisualRef.current.position.set(0, 0, 0);
    }

    if (isPaused || gameStateRef.current.status !== 'PLAYING') return;
    const body = playerBodyRef.current;
    const pVisual = playerVisualRef.current;
    if (!body || !pVisual || !isBodyAlive(body)) return;

    const frameStart = performance.now();
    const realDt = Math.min(rawDelta, FEEL_TUNING.maxDeltaSec);
    const s = simRef.current;
    if (s.finished) return;
    const sink = sinkRef.current;
    const elapsedTime = clock.getElapsedTime();

    // --- Dramatic Live 3D Defeat Cutscene (3 Patterns: 🚓 Arrest / 😇 Angel Ascension / 😱 Despair) ---
    // ALWAYS turns the character's FRONT FACE (-Z) directly toward a wall-safe camera!
    if (s.defeatTimer > 0) {
      const curKind = s.defeatKind !== 'none' ? s.defeatKind : 'arrest';
      if (defeatKindVisual !== curKind) {
        setDefeatKindVisual(curKind);
        setDamageTierVisual(2);
      }
      s.defeatTimer = Math.max(0, s.defeatTimer - realDt);
      body.setLinvel({x: 0, y: 0, z: 0}, true);
      body.setTranslation(toVec3({x: s.px, y: Math.max(0.02, s.py), z: s.pz}), true);
      pVisual.visible = true;
      const elapsedDefeat = Math.max(0, 2.25 - s.defeatTimer);
      // pVisual is a child of RigidBody — keep local origin at (0,0,0) so position is NEVER doubled!
      pVisual.position.set(0, 0, 0);

      // Position camera smoothly on the current open viewing side (wall-safe!) & turn character face straight at lens!
      const baseCamAng =
        cameraOrbitYawRef.current + Math.sin(elapsedDefeat * 0.9) * 0.24;
      const desiredDist =
        curKind === 'angel' ? 3.25 : curKind === 'despair' ? 2.75 : 2.95;
      const rawCamX = s.px + Math.sin(baseCamAng) * desiredDist;
      const rawCamZ = s.pz + Math.cos(baseCamAng) * desiredDist;
      const safeFrac = raycastCameraSpringArm(
        s.px,
        s.pz,
        rawCamX,
        rawCamZ,
        stage.walls,
        stage.arenaHalfSize,
        0.38,
      );
      const camX = s.px + (rawCamX - s.px) * safeFrac;
      const camZ = s.pz + (rawCamZ - s.pz) * safeFrac;

      // Guarantee front face (-Z) looks straight toward the camera across all 3 defeat patterns!
      const faceCamRotY = Math.atan2(camX - s.px, camZ - s.pz) + Math.PI;
      s.rotY = faceCamRotY;
      pVisual.rotation.y = faceCamRotY;

      const defY = s.py || 0;
      if (curKind === 'angel') {
        if (Math.random() < 0.45) {
          spawnBurst(
            s.px + (Math.random() - 0.5) * 1.4,
            defY + 1.4 + Math.random() * 1.2,
            s.pz + (Math.random() - 0.5) * 1.4,
            '#fef08a',
            2,
          );
        }
        camera.position.lerp(
          tempVec3.set(camX, defY + 1.55 + elapsedDefeat * 0.24, camZ),
          Math.min(1, 8.0 * realDt),
        );
        camera.lookAt(s.px, defY + 1.58 + elapsedDefeat * 0.14, s.pz);
      } else if (curKind === 'despair') {
        camera.position.lerp(
          tempVec3.set(camX, defY + 1.18, camZ),
          Math.min(1, 8.0 * realDt),
        );
        camera.lookAt(s.px, defY + 0.72, s.pz);
      } else {
        camera.position.lerp(
          tempVec3.set(camX, defY + 1.42, camZ),
          Math.min(1, 8.0 * realDt),
        );
        camera.lookAt(s.px, defY + 0.9, s.pz);
      }

      stepInstancedParticles(particleMeshRef.current, particlesRef.current, realDt);
      if (s.defeatTimer <= 0) {
        if (s.defeatPreviewOnly) {
          s.defeatPreviewOnly = false;
          s.defeatKind = 'none';
          setDefeatKindVisual('none');
          setDamageTierVisual(0);
        } else {
          s.finished = true;
          sink.setGameOver(
            s.defeatReason ||
              (langRef.current === 'en' ? '🚓 Arrested red-handed!' : '🚓 現行犯逮捕！'),
          );
        }
      }
      return;
    }

    // --- Celebration Orbit Sequence (after touching Postbox/Escape Vehicle) ---
    // v8.8 Idea #6: First 0.45s Dramatic Climax Slow-Mo + Confetti Burst + Rapid Double Shutter!
    if (s.celebrating) {
      const totalCeleb = s.pendingNextStatus === 'VICTORY' ? 2.4 : 1.55;
      const inClimaxSlowMo = totalCeleb - s.celebrationTimer < 0.45;
      const fxDt = inClimaxSlowMo ? realDt * 0.34 : realDt;
      s.celebrationTimer -= realDt;
      s.shutterPulseTimer -= realDt;
      if (s.shutterPulseTimer <= 0) {
        s.shutterPulseTimer = inClimaxSlowMo ? 0.19 : 0.42;
        gameAudio.playCameraShutter();
        spawnBurst(s.px, 2.2, s.pz, '#ffffff', 14);
      }
      if (Math.random() < (inClimaxSlowMo ? 0.85 : 0.5)) {
        const confettiCols = ['#f472b6', '#facc15', '#38bdf8', '#34d399', '#fb7185'];
        spawnBurst(
          s.px + (Math.random() - 0.5) * 6.5,
          3.8 + Math.random() * 2.2,
          s.pz + (Math.random() - 0.5) * 6.5,
          confettiCols[Math.floor(Math.random() * confettiCols.length)],
          5,
        );
      }
      stepCelebrationCamera(camera, s, stage, elapsedTime, fxDt);
      if (s.pendingNextStatus !== 'VICTORY') pVisual.rotation.y += fxDt * 3.8;
      stepInstancedParticles(particleMeshRef.current, particlesRef.current, fxDt, 4.2, 7);
      if (s.celebrationTimer <= 0) {
        s.finished = true;
        setGameState((prev) => ({
          ...prev,
          score: s.pendingVictoryScore,
          status: s.pendingNextStatus,
          alignment: s.alignment,
          romanceTotal: (prev.romanceTotal ?? 0) + s.romanceCount,
          ambushTotal: (prev.ambushTotal ?? 0) + s.ambushCount,
          bribeTotal: (prev.bribeTotal ?? 0) + s.bribeCount,
          coupleTotal: (prev.coupleTotal ?? 0) + s.coupleCount,
          triangleTotal: (prev.triangleTotal ?? 0) + s.triangleCount,
          scuffleTotal: (prev.scuffleTotal ?? 0) + s.scuffleCount,
          directorHitTotal: Boolean(prev.directorHitTotal || s.directorHit),
          musicalTotal: Boolean(prev.musicalTotal || s.musicalAwarded),
        }));
      }
      return;
    }

    // --- STAGE 1: Input Sampling & Buffer ---
    const tIn0 = performance.now();
    let dt = realDt;
    if (s.hitstopTimer > 0) {
      s.hitstopTimer = Math.max(0, s.hitstopTimer - realDt);
      dt = realDt * FEEL_TUNING.hitstopTimeScale;
    }
    // v8.5 Idea #1: Bullet-Time 0.28x Slow-Mo Camera Aim while [P] Viewfinder is open!
    if (viewfinderActive) {
      if (s.bulletTimeEnergy > 0.02) {
        s.bulletTimeEnergy = Math.max(0, s.bulletTimeEnergy - realDt / 3.2);
        dt *= 0.28;
      }
    } else if (s.bulletTimeEnergy < 1.0) {
      s.bulletTimeEnergy = Math.min(1.0, s.bulletTimeEnergy + realDt * 0.24);
    }
    const btPct = Math.round(s.bulletTimeEnergy * 100);
    if (
      Math.abs(btPct - lastBulletPctRef.current) >= 4 ||
      (btPct === 100 && lastBulletPctRef.current !== 100) ||
      (btPct === 0 && lastBulletPctRef.current !== 0)
    ) {
      lastBulletPctRef.current = btPct;
      onBulletTimePctChange?.(btPct);
    }
    const langNow = langRef.current;
    const isEn = langNow === 'en';
    const extraAssist = assistOnRef.current;
    const dirty = dirtyRef.current;
    resetVisualDirtyFlags(dirty);
    activeTelemetry.visionChecks = 0;
    activeTelemetry.visionRayCount = 0;
    if (realDt > 0.0001) {
      activeTelemetry.fps = activeTelemetry.fps * 0.88 + (1 / realDt) * 0.12;
    }

    // v9.9 Idea #9: Tutorial Dojo 1-Tap Reset Practice Targets (guards, extinguishers, bells!)
    if (dojoResetRequestRef && dojoResetRequestRef.current > 0) {
      dojoResetRequestRef.current = 0;
      for (let i = 0; i < npcsRef.current.length; i++) {
        const n = npcsRef.current[i];
        n.mood = 'patrol';
        n.moodTimer = 0;
        n.detectGauge = 0;
        n.koHp = n.maxKoHp;
        n.partnerId = null;
        n.hatDetached = false;
        n.hiddenInLocker = false;
        n.photoCooldown = 0;
        n.turnLookTimer = 0;
        n.x = n.spec.waypoints[0][0];
        n.z = n.spec.waypoints[0][1];
        n.y = 0;
        n.waypointIdx = 0;
        if (n.groupRef) {
          n.groupRef.visible = true;
          n.groupRef.position.set(n.x, 0, n.z);
        }
        spawnBurst(n.x, 1.4, n.z, '#38bdf8', 12);
      }
      for (let i = 0; i < s.extinguishers.length; i++) {
        s.extinguishers[i].popped = false;
      }
      for (let i = 0; i < s.alarmBells.length; i++) {
        s.alarmBells[i].cooldown = 0;
        s.alarmBells[i].ringTimer = 0;
      }
      s.photographedNpcIds.length = 0;
      dirty.moodsDirty = true;
      setExtinguishersVisual(s.extinguishers.map((ex) => ({...ex})));
      setAlarmBellsVisual(s.alarmBells.map((bl) => ({...bl})));
      gameAudio.playPowerupChime();
      spawnPopup(
        s.px,
        s.py + 2.3,
        s.pz,
        isEn ? '🔄 DOJO TARGETS RESET!' : '🔄 練習ターゲット全員復帰！',
        'text-sky-100 bg-sky-950 border-sky-300',
      );
    }

    // Action Gym one-tap gadget refill hook
    if (gymRefillRequestRef && gymRefillRequestRef.current > 0) {
      gymRefillRequestRef.current = 0;
      s.snacks += 5;
      s.roses += 5;
      s.bananas += 5;
      s.waxes += 5;
      s.smokes += 5;
      s.firecrackers += 5;
      s.paperPlanes += 5;
      s.holos += 5;
      s.magnets += 5;
      s.megaphones += 5;
      s.springBoots += 5;
      s.cloaks += 5;
      s.peppers += 5;
      s.rubberChickens += 5;
      s.bubbleMachines += 5;
      s.whoopees += 5;
      s.confettis += 5;
      s.discoBalls += 5;
      s.grapples += 5;
      s.mirrorShields += 5;
      s.decoys += 5;
      gameAudio.playLevelUpStinger();
      spawnBurst(s.px, 1.4, s.pz, '#34d399', 18);
      spawnPopup(
        s.px,
        2.3,
        s.pz,
        langNow === 'en' ? '🎒 ALL GADGETS +5!' : '🎒 全ガジェット+5補充!',
        'text-emerald-100 bg-emerald-950 border-emerald-400',
      );
    }

    // Action Gym one-tap Stolen Baton Weapon Test hook
    if (gymBatonRequestRef && gymBatonRequestRef.current > 0) {
      gymBatonRequestRef.current = 0;
      s.batonTimer = 35;
      setHasBatonVisual(true);
      gameAudio.playPowerupChime();
      spawnBurst(s.px, 1.4, s.pz, '#facc15', 18);
      spawnPopup(
        s.px,
        2.3,
        s.pz,
        langNow === 'en' ? '🏏 BATON EQUIPPED (Space/J)!' : '🏏 奪取警棒装備(Spaceでなぎ払い)!',
        'text-amber-100 bg-slate-900 border-amber-400',
      );
    }

    // Action Gym one-tap Grand Gala Banquet Fiesta Test hook
    if (gymFiestaRequestRef && gymFiestaRequestRef.current > 0) {
      gymFiestaRequestRef.current = 0;
      s.galaFiestaTimer = FEEL_TUNING.galaFiestaDurationSec;
      s.actionStyle = 'banquet_toast';
      s.actionAnimDuration = FEEL_TUNING.banquetToastDurationSec;
      s.actionAnimTimer = FEEL_TUNING.banquetToastDurationSec;
      gameAudio.playVictoryFanfare();
      for (let g = 0; g < 3; g++) {
        const ang = (g / 3) * Math.PI * 2;
        spawnFlyingProp({
          kind: 'banquet_goblet',
          x: s.px,
          y: 1.75,
          z: s.pz,
          dirX: Math.cos(ang),
          dirZ: Math.sin(ang),
          power: 0.72,
        });
      }
      const nextMoods: Record<string, NpcMood> = {};
      for (const n of npcsRef.current) {
        n.mood = 'dancing';
        n.moodTimer = 14;
        n.detectGauge = 0;
        nextMoods[n.spec.id] = 'dancing';
        spawnBurst(n.x, 1.9, n.z, '#f472b6', 16);
      }
      setNpcMoods(nextMoods);
      spawnPopup(
        s.px,
        2.4,
        s.pz,
        langNow === 'en' ? '🥂 GRAND GALA FIESTA!!' : '🥂 真夜中の大宴会カーニバル!!',
        'text-pink-100 bg-fuchsia-950 border-amber-300',
      );
    }

    // Action Gym one-tap Wind Gust Cloth Physics Test hook (4.5s billowing breeze!)
    if (gymWindRequestRef && gymWindRequestRef.current > 0) {
      gymWindRequestRef.current = 0;
      gymWindTimerRef.current = 4.5;
      setWindGustVisual(true);
      gameAudio.playDodgeWhoosh();
      spawnBurst(s.px, 1.4, s.pz, '#bae6fd', 24);
      for (const n of npcsRef.current) {
        n.skirtFlutterTimer = Math.max(n.skirtFlutterTimer, 4.5);
        spawnBurst(n.x, 1.2, n.z, '#e0f2fe', 10);
      }
      spawnPopup(
        s.px,
        2.4,
        s.pz,
        langNow === 'en' ? '🌬️ WIND GUST CLOTH TEST!' : '🌬️ 突風・布ひらひらテスト!!',
        'text-sky-100 bg-sky-950 border-cyan-300',
      );
    }
    if (gymWindTimerRef.current > 0) {
      gymWindTimerRef.current = Math.max(0, gymWindTimerRef.current - dt);
      if (gymWindTimerRef.current <= 0 && windGustVisual) {
        setWindGustVisual(false);
      }
    }

    // Action Gym one-tap 3-Pattern Game Over Cutscene Preview (🚓 Arrest -> 😇 Angel -> 😱 Despair)
    if (gymDefeatPreviewRequestRef && gymDefeatPreviewRequestRef.current > 0) {
      gymDefeatPreviewRequestRef.current = 0;
      const kinds: Array<'arrest' | 'angel' | 'despair'> = [
        'arrest',
        'angel',
        'despair',
      ];
      const nextKind = kinds[gymDefeatCycleRef.current % kinds.length];
      gymDefeatCycleRef.current += 1;
      s.defeatKind = nextKind;
      s.defeatTimer = 2.8;
      s.defeatPreviewOnly = true;
      gameAudio.playDefeatMotif();
      spawnPopup(
        s.px,
        2.6,
        s.pz,
        nextKind === 'angel'
          ? langNow === 'en'
            ? '😇 DEFEAT PREVIEW: ANGEL ASCENSION!'
            : '😇 敗北演出①：天使昇天パターン!'
          : nextKind === 'despair'
            ? langNow === 'en'
              ? '😱 DEFEAT PREVIEW: DRAMATIC DESPAIR (ORZ)!'
              : '😱 敗北演出②：絶望がっくり(orz)パターン!'
            : langNow === 'en'
              ? '🚓 DEFEAT PREVIEW: RED-HANDED ARREST!'
              : '🚓 敗北演出③：現行犯逮捕パターン!',
        nextKind === 'angel'
          ? 'text-stone-950 bg-amber-300 border-white'
          : nextKind === 'despair'
            ? 'text-sky-100 bg-slate-900 border-sky-400'
            : 'text-red-100 bg-red-950 border-red-400',
      );
      return;
    }

    // Idea #6: Control Room Post-Override Remote Fake Alarm Lure (lures all patrolling guards to far opposite wing!)
    if (fakeAlarmRequestRef && fakeAlarmRequestRef.current > 0) {
      fakeAlarmRequestRef.current = 0;
      if (s.controlRoomOverridden && s.fakeAlarmCooldown <= 0) {
        s.fakeAlarmCooldown = 22.0;
        const half = stage.arenaHalfSize;
        const alarmX = (s.px >= 0 ? -1 : 1) * (half - 3.4);
        const alarmZ = (s.pz >= 0 ? -1 : 1) * (half - 3.4);
        gameAudio.playBroadcastChime();
        emitSoundWave(s, alarmX, alarmZ, 18.0, '#ef4444', 1.1);
        spawnBurst(alarmX, 1.8, alarmZ, '#ef4444', 24);
        let luredCount = 0;
        for (let i = 0; i < npcsRef.current.length; i++) {
          const n = npcsRef.current[i];
          if (
            n.mood === 'stunned' ||
            n.mood === 'rendezvous' ||
            n.mood === 'triangle' ||
            n.mood === 'scuffle' ||
            isFriendlyNpcRole(n.spec.role)
          ) {
            continue;
          }
          n.mood = 'lured';
          n.lureTargetX = alarmX + (Math.random() - 0.5) * 2.4;
          n.lureTargetZ = alarmZ + (Math.random() - 0.5) * 2.4;
          n.detectGauge = 0;
          luredCount += 1;
        }
        dirty.moodsDirty = true;
        spawnPopup(
          s.px,
          s.py + 2.45,
          s.pz,
          isEn
            ? `🚨 FAKE ALARM! LURED ${luredCount} GUARDS!`
            : `🚨 偽警報発令!! ${luredCount}人の看守を遠方へ誘導!!`,
          'text-amber-100 bg-red-950 border-amber-400',
        );
        sink.awardScoop(
          120,
          `【🚨監視室リモート偽警報!!】反対ウイングへ${luredCount}人の看守を一斉陽動!! +120pt!!`,
          `[🚨CONTROL ROOM FAKE ALARM!!] Lured ${luredCount} guards to the opposite wing!! +120pt!!`,
          'justice',
          {countsCombo: false},
        );
      } else {
        gameAudio.playErrorBuzz();
      }
    }

    // Action Gym one-tap Player Hit-React / Damage Recoil Test hook
    if (gymHurtRequestRef && gymHurtRequestRef.current > 0) {
      gymHurtRequestRef.current = 0;
      s.hitReactDuration = 0.68;
      s.hitReactTimer = 0.68;
      s.hitKnockbackVx = Math.sin(s.rotY) * 7.2;
      s.hitKnockbackVz = Math.cos(s.rotY) * 7.2;
      s.invulnTimer = 1.4;
      s.shakeTimer = 0.28;
      s.cameraTrauma = Math.max(s.cameraTrauma, 0.72);
      s.cameraPunch = Math.max(s.cameraPunch, 0.36);
      s.rollTimer = 0;
      s.actionAnimTimer = 0;
      gameAudio.playGeneralDamage();
      onDamageFlash();
      spawnBurst(s.px, 1.3, s.pz, '#ef4444', 20);
      spawnPopup(
        s.px,
        2.35,
        s.pz,
        langNow === 'en' ? '💥 HIT-REACT TEST!' : '💥 被弾リアクション!!',
        'text-red-100 bg-red-950 border-red-400',
      );
    }

    // Action Gym one-tap KO Knockdown Pose Preview toggle (lets player inspect feminine & masculine floor collapses 360°)
    if (gymKoRequestRef && gymKoRequestRef.current > 0) {
      gymKoRequestRef.current = 0;
      const anyStanding = npcsRef.current.some((n) => n.mood !== 'stunned');
      for (const n of npcsRef.current) {
        if (anyStanding) {
          n.mood = 'stunned';
          n.moodTimer = 14.0;
          n.koHp = 0;
          spawnBurst(n.x, 1.3, n.z, '#facc15', 8);
        } else {
          n.mood = 'patrol';
          n.moodTimer = 0;
          n.koHp = n.maxKoHp;
        }
      }
      if (anyStanding) gameAudio.playMeleePunch();
      else gameAudio.playCrispClick();
      dirty.moodsDirty = true;
      spawnPopup(
        s.px,
        2.4,
        s.pz,
        anyStanding
          ? langNow === 'en'
            ? '💫 KO KNOCKDOWN POSES (14s)!'
            : '💫 男女別KOダウン演出 (14秒)!'
          : langNow === 'en'
            ? '🔄 ALL NPCs BACK UP!'
            : '🔄 全員復帰しました!',
        'text-amber-100 bg-amber-950 border-amber-300',
      );
    }

    const frameInput = sampleFrameInput({
      out: frameInputRef.current,
      buffer: inputBufferRef.current,
      dt,
      s,
      input: inputRef.current,
      touch: touchRef.current,
      cameraYaw: cameraOrbitYawRef.current,
      flashRequestRef,
      duelWinRequestRef,
      rollRequestRef,
      whistleRequestRef,
      poseRequestRef,
      telemetry: activeTelemetry,
    });
    if (frameInput.cycleGadgetTriggered) onCycleGadget();
    if (frameInput.cycleLetterTriggered) onCycleLetter();
    if (frameInput.cycleCameraTriggered) onCycleCamera();
    // Commercial Polish #6: Native PC Gamepad Right-Stick 360° Orbit + Viewfinder / Map / Pause!
    if (Math.abs(frameInput.gamepadCameraYawDelta) > 0.0001) {
      cameraOrbitYawRef.current += frameInput.gamepadCameraYawDelta;
    }
    if (Math.abs(frameInput.gamepadCameraPitchDelta) > 0.0001) {
      cameraOrbitPitchRef.current = THREE.MathUtils.clamp(
        cameraOrbitPitchRef.current + frameInput.gamepadCameraPitchDelta,
        -0.55,
        0.78,
      );
    }
    if (frameInput.gamepadViewfinderTriggered) {
      if (viewfinderActive && shutterRequestRef) {
        shutterRequestRef.current += 1;
      } else {
        onToggleViewfinder?.();
      }
    }
    if (frameInput.gamepadMapTriggered) onToggleMap?.();
    if (frameInput.gamepadPauseTriggered) onOpenMenu?.();
    activeTelemetry.inputMs = performance.now() - tIn0;

    // --- STAGE 2: Launch Beat, Deadline Timer & Fever Trigger ---
    if (s.launchTimer > 0) {
      s.launchTimer -= dt;
      if (s.launchTimer < FEEL_TUNING.launchBeatCancelThresholdSec && frameInput.rawMag > 0.2) {
        s.launchTimer = 0;
      }
      const tTxt = getText(langNow);
      const nextLabel =
        s.launchTimer <= 0
          ? ''
          : s.launchTimer < FEEL_TUNING.launchBeatFreezeThresholdSec
            ? tTxt.launchGo
            : tTxt.launchReady;
      if (nextLabel !== s.lastLaunchLabel) {
        s.lastLaunchLabel = nextLabel;
        onLaunchBeatChange(nextLabel);
      }
      if (s.launchTimer > FEEL_TUNING.launchBeatFreezeThresholdSec) {
        body.setLinvel({x: 0, y: body.linvel().y, z: 0}, true);
        const t = body.translation();
        s.px = t.x;
        s.pz = t.z;
        stepLaunchCamera(camera, s.px, s.pz, size.width, size.height, dt);
        return;
      }
    } else if (s.lastLaunchLabel !== '') {
      s.lastLaunchLabel = '';
      onLaunchBeatChange('');
    }

    s.elapsedSec += dt;
    if (s.envTrapSetupTimer > 0) {
      s.envTrapSetupTimer = Math.max(0, s.envTrapSetupTimer - dt);
    }
    // v9.5 Idea #7: Tick 10-Second Golden Lens Fever (×1.35 Photo Score!)
    if (s.goldenLensTimer > 0) {
      s.goldenLensTimer = Math.max(0, s.goldenLensTimer - realDt);
    }
    const glSecNow = Math.ceil(s.goldenLensTimer);
    if (glSecNow !== lastGoldenLensSecRef.current) {
      lastGoldenLensSecRef.current = glSecNow;
      onGoldenLensSecChange?.(glSecNow);
    }
    // v9.0 Idea #5 + v9.5 Idea #7: Collect 3D Golden Film Roll (+2 Film & 10s Golden Lens ×1.35 Fever!)
    if (s.goldenFilmRoll && !s.goldenFilmRoll.collected) {
      if (Math.hypot(s.px - s.goldenFilmRoll.x, s.pz - s.goldenFilmRoll.z) < 1.38) {
        s.goldenFilmRoll.collected = true;
        s.goldenLensTimer = 10.0;
        lastGoldenLensSecRef.current = 10;
        onGoldenLensSecChange?.(10);
        setGoldenFilmVisual({...s.goldenFilmRoll});
        onRefillFilm?.(2);
        gameAudio.playGoldenShotFanfare();
        onHapticPulse([20, 14, 28]);
        spawnBurst(s.goldenFilmRoll.x, 0.85, s.goldenFilmRoll.z, '#facc15', 26);
        spawnPopup(
          s.goldenFilmRoll.x,
          2.2,
          s.goldenFilmRoll.z,
          isEn
            ? '🌟 GOLDEN FILM +2 & ×1.35 LENS (10s)!!'
            : '🌟 黄金フィルム+2 & 黄金レンズ10秒(×1.35)!!',
          'text-stone-950 bg-amber-300 border-white',
        );
        sink.awardScoop(
          140,
          '【🌟黄金フィルム缶回収!!】フィルム+2枚補充＆10秒間ゴールデンレンズ(写真1.35倍)発動!!',
          '[🌟GOLDEN FILM ROLL!!] +2 Film & 10s Golden Lens Fever (×1.35 Photo Score)!!',
          'goal',
          {countsCombo: false},
        );
      }
    }
    // v9.0 Idea #3 + v9.3 Idea #6: Viewfinder "Say Cheese! 😗" (and Director Disguise Rank 2 Official Photo Pose!)
    if (viewfinderActive && sayCheeseRequestRef && sayCheeseRequestRef.current > 0) {
      sayCheeseRequestRef.current = 0;
      const isDirectorShoot = s.disguiseRank === 2;
      if (isDirectorShoot) gameAudio.playSaluteBugle();
      else gameAudio.playSoftWhistle();
      emitSoundWave(s, s.px, s.pz, 12.5, isDirectorShoot ? '#facc15' : '#38bdf8', 0.72);
      let turned = 0;
      let saluted = 0;
      for (let i = 0; i < npcsRef.current.length; i++) {
        const n = npcsRef.current[i];
        if (n.hiddenInLocker || n.mood === 'stunned') continue;
        if (Math.hypot(n.x - s.px, n.z - s.pz) < 12.5) {
          n.rotY = Math.atan2(s.px - n.x, s.pz - n.z) + Math.PI;
          if (
            isDirectorShoot &&
            (n.spec.role === 'guard' || n.spec.role === 'warden')
          ) {
            n.mood = 'salute';
            n.moodTimer = Math.max(n.moodTimer, 5.5);
            n.turnLookTimer = 5.5;
            n.detectGauge = 0;
            dirty.moodsDirty = true;
            spawnBurst(n.x, n.y + 1.9, n.z, '#facc15', 12);
            if (saluted < 2) {
              spawnDialogue(
                n.x,
                n.y + 2.95,
                n.z,
                '「所長の記念撮影っすか!? ビシッ🫡✨」',
                '"Official photo with the Director?! *SALUTE* 🫡✨"',
                'bg-amber-100 text-stone-950 border-amber-400',
              );
            }
            saluted++;
          } else {
            n.turnLookTimer = 3.2;
            n.reactionKind = 'surprise_jump';
            n.reactionDuration = 0.65;
            n.reactionTimer = 0.65;
            spawnBurst(n.x, n.y + 1.85, n.z, '#38bdf8', 6);
          }
          turned++;
        }
      }
      spawnPopup(
        s.px,
        s.py + 2.25,
        s.pz,
        saluted > 0
          ? isEn
            ? `🫡 DIRECTOR PHOTO ORDER! (${saluted} SALUTED!)`
            : `🫡 所長命令ポーズ! (${saluted}人が敬礼カメラ目線!!)`
          : turned > 0
            ? isEn
              ? `😗 SAY CHEESE! (${turned} TURNED!)`
              : `😗 ハイチーズ! (${turned}人がカメラ目線!!)`
            : isEn
              ? '😗 SAY CHEESE...'
              : '😗 ハイチーズ♪（周囲に被写体なし）',
        saluted > 0
          ? 'text-stone-950 bg-amber-300 border-white'
          : 'text-cyan-100 bg-sky-950 border-cyan-300',
      );
    }
    if (isTimedPlayMode(playMode)) {
      const timerRate = isSurvivalScoreMode(playMode)
        ? 1.0
        : extraAssist
          ? 0.82
          : 1.0;
      s.timer = Math.max(0, s.timer - dt * timerRate);
      s.timerSecondAccum += dt;
      if (s.timerSecondAccum >= FEEL_TUNING.timerSyncIntervalSec) {
        s.timerSecondAccum = 0;
        const wholeSec = Math.ceil(s.timer);
        if (gameStateRef.current.timer !== wholeSec) {
          sink.setTimeSync(wholeSec);
          // v9.3 Idea #7: Final 10-Second Climax Countdown Tick!
          if (wholeSec > 0 && wholeSec <= 10) {
            gameAudio.playScoreTick(wholeSec <= 5 ? 1.15 : 0.72);
          }
        }
        // v8.8 Idea #9: Dynamic Time-of-Day Deadline Shift (Midnight -> Pre-Dawn Crimson -> Golden Magic Hour!)
        const ratio = s.timer / Math.max(30, initialStageTimerRef.current);
        const nextDawn: 'midnight' | 'predawn' | 'magichour' =
          ratio <= 0.25 ? 'magichour' : ratio <= 0.52 ? 'predawn' : 'midnight';
        if (nextDawn !== dawnPhase) setDawnPhase(nextDawn);
      }
      if (s.timer <= 0) {
        if (isSurvivalScoreMode(playMode)) {
          s.finished = true;
          gameAudio.playVictoryFanfare();
          const bonusScore =
            playMode === 'tag_60' ? 800 : playMode === 'paparazzi_safari' ? 500 : 0;
          onSprintComplete(gameStateRef.current.score + bonusScore, playMode);
          sink.setVictoryDirect(bonusScore, s.alignment);
        } else {
          // Trigger Live 3D Dramatic Despair "orz" Cutscene on Deadline Timeout!
          s.defeatKind = 'despair';
          s.defeatTimer = 2.25;
          s.defeatPreviewOnly = false;
          s.defeatReason = `😱 ${getText(langNow).timeoutFail}`;
          gameAudio.playDefeatMotif();
          spawnDialogue(
            s.px,
            2.4,
            s.pz,
            '「うわぁぁん…朝刊の締め切りに間に合わなかったぁ!! 😱」',
            '"NOOOO… WE MISSED THE MORNING PRESS DEADLINE!! 😱"',
            'bg-sky-100 text-slate-950 border-sky-500',
          );
        }
        return;
      }
    }

    const shouldFever =
      (playMode === 'story' && s.timer <= 30) ||
      s.wantedLevel >= 5 ||
      s.comboCount >= 4 ||
      s.djHypeTimer > 0;
    if (shouldFever !== s.feverActive) {
      s.feverActive = shouldFever;
      setFeverVisual(shouldFever);
      onFeverVisualChange(shouldFever);
      if (shouldFever) {
        gameAudio.playVictoryFanfare();
        s.lastHeadline = isEn
          ? '[🪩 PRISON FEVER TIME!!] Neon Party! ALL SCOOPS 2.0x!!'
          : '【🪩 刑務所お祭りフィーバー!!】ネオン全開！全スクープ得点2.0倍!!';
        s.lastHeadlineTone = 'blackout';
        onLiveComment(
          isEn ? '🪩 FEVER MODE ACTIVATED!! 2x POINTS!!' : '🪩 フィーバータイムきたあああ!! 2倍!!',
          'blackout',
        );
      }
    }

    stepBuffAndCooldownTimers({
      dt,
      s,
      stage,
      npcs: npcsRef.current,
      playMode,
      lang: langNow,
      isBlackoutVisual,
      breakerReadyVisual,
      isBroadcastingVisual,
      micReadyVisual,
      ductReadyVisual,
      secretGateOpenVisual,
      sink,
    });

    // v9.9 Idea #6: Blackout Breaker Last-2.5s Electrical Recovery Light Flicker Warning!
    if (s.blackoutTimer > 0 && s.blackoutTimer <= 2.5) {
      const flickerLit = Math.sin(elapsedTime * 26) > 0.25;
      if (flickerLit !== lastBlackoutFlickerRef.current) {
        lastBlackoutFlickerRef.current = flickerLit;
        onBlackoutVisualChange(!flickerLit);
        if (flickerLit) gameAudio.playScoreTick(0.45);
      }
    } else if (lastBlackoutFlickerRef.current) {
      lastBlackoutFlickerRef.current = false;
      onBlackoutVisualChange(s.blackoutTimer > 0);
    }

    // --- STAGE 3: Player Physics, Passive Gimmicks & Roaming Animals ---
    const tPhys0 = performance.now();
    const steamNow = Math.floor(elapsedTime / 4.5) % 2 === 0;
    const moveRes = stepPlayerPhysics({
      dt,
      s,
      input: frameInput,
      stage,
      dungeonArch,
      dungeonRt: dungeonRtRef.current,
      npcs: npcsRef.current,
      smokeClouds: poolsRef.current.smokeClouds,
      dirty,
      onArchDirty: syncArchVisual,
      body,
      pVisual,
      cartGroup: cartGroupRef.current,
      steamNow,
      outfit: outfitRef.current,
      activeDirective: activeDirectiveRef.current,
      omikujiLuck,
      upgrades: upgradesRef.current,
      difficulty,
      effChallenges,
      lang: langNow,
      currentPlayerAnim: playerAnim,
      cameraOrbitYaw: cameraOrbitYawRef.current,
      sink,
    });
    playerGazePosRef.current.set(
      s.px,
      s.py + (moveRes.inCrawlCover ? 0.68 : moveRes.effectiveSneaking ? 1.24 : 1.56),
      s.pz,
    );
    if (moveRes.effectiveSneaking !== isSneakingVisual) {
      setIsSneakingVisual(moveRes.effectiveSneaking);
    }
    if (s.crawlCoverKind !== crawlCoverKindVisual) {
      setCrawlCoverKindVisual(s.crawlCoverKind);
    }
    const nextDmgTier: 0 | 1 | 2 =
      playMode === 'action_gym' || playMode === 'free_chaos'
        ? 0
        : s.lives <= 1
          ? 2
          : s.lives === 2
            ? 1
            : 0;
    if (nextDmgTier !== damageTierVisual) {
      setDamageTierVisual(nextDmgTier);
    }
    const hurtNow = s.hitReactTimer > 0;
    if (hurtNow !== isHurtVisual) {
      setIsHurtVisual(hurtNow);
    }
    // Emit live 3D Acoustic Sound Propagation Ring on loud sprinting footsteps!
    if (moveRes.isMakingFootstepNoise) {
      s.soundStepAccum += dt;
      if (s.soundStepAccum >= 0.42) {
        s.soundStepAccum = 0;
        emitSoundWave(
          s,
          s.px,
          s.pz,
          FEEL_TUNING.footstepHearingRadius,
          '#fbbf24',
          0.62,
        );
      }
    } else {
      s.soundStepAccum = 0.25;
    }
    stepRoamingAnimals({
      dt,
      elapsedTime,
      s,
      stage,
      npcs: npcsRef.current,
      mascotCat: mascotCatRef.current,
      chicken: chickenRef.current,
      horse: horseRef.current,
      visualSfxOn,
      dirty,
      sink,
    });
    activeTelemetry.physicsMs = performance.now() - tPhys0;

    // --- STAGE 4: Unified Proximity Targeting & Action Execution ---
    const tAct0 = performance.now();
    const prox = resolveProximityContext({
      s,
      stage,
      dungeonArch,
      hideableWalls,
      npcs: npcsRef.current,
      dogs: dogsRef.current,
      pools: poolsRef.current,
      outfit: outfitRef.current,
      activeDirective: activeDirectiveRef.current,
      upgrades: upgradesRef.current,
      extraAssist,
      usingTouch: frameInput.usingTouch,
      lang: langNow,
    });
    if (s.loveHandFlashTimer > 0) {
      s.loveHandFlashTimer = Math.max(0, s.loveHandFlashTimer - dt);
    }
    const loveFlashNow = s.loveHandFlashTimer > 0;
    if (loveFlashNow !== loveHandFlashVisual) {
      setLoveHandFlashVisual(loveFlashNow);
    }
    if (viewfinderActive) {
      s.lockOnActive = false;
      s.snipeArcActive = false;
    } else {
      syncPrimaryLockOn(s, prox, stage, dungeonArch);
    }
    if (s.snipeArcActive !== snipeArcVisual) {
      setSnipeArcVisual(s.snipeArcActive);
    }
    if (prox.isNearBreaker !== nearBreakerVisual) setNearBreakerVisual(prox.isNearBreaker);
    if (prox.isNearMic !== nearMicVisual) setNearMicVisual(prox.isNearMic);
    if (prox.isNearSafe !== nearSafeVisual) setNearSafeVisual(prox.isNearSafe);
    if (prox.isNearBox !== nearBoxVisual) setNearBoxVisual(prox.isNearBox);
    if (prox.isNearTunnel !== nearTunnelVisual) setNearTunnelVisual(prox.isNearTunnel);
    if (prox.isNearEavesdrop !== nearEavesdropVisual) setNearEavesdropVisual(prox.isNearEavesdrop);
    if (prox.nearDuctIdx !== nearDuctIdxVisual) setNearDuctIdxVisual(prox.nearDuctIdx);
    if (prox.isNearCat !== nearCatVisual) setNearCatVisual(prox.isNearCat);
    const nextTargetId = prox.nearestNpc ? prox.nearestNpc.spec.id : null;
    if (nextTargetId !== targetNpcId) setTargetNpcId(nextTargetId);
    const nextNearHideId = prox.nearestHideWall ? prox.nearestHideWall.id : null;
    if (nextNearHideId !== nearHideWallId) setNearHideWallId(nextNearHideId);
    const nextNearDoorId = prox.nearDoor ? prox.nearDoor.id : null;
    if (nextNearDoorId !== nearDoorIdVisual) setNearDoorIdVisual(nextNearDoorId);
    const nextNearShId = prox.nearShutter ? prox.nearShutter.id : null;
    if (nextNearShId !== nearShutterIdVisual) setNearShutterIdVisual(nextNearShId);
    const nextNearTerm = Boolean(prox.nearControlTerminal);
    if (nextNearTerm !== nearTerminalVisual) setNearTerminalVisual(nextNearTerm);
    if (s.hangingSignDropped !== hangingSignDroppedVisual) {
      setHangingSignDroppedVisual(s.hangingSignDropped);
    }
    if (prox.nearSignLatch !== nearSignLatchVisual) {
      setNearSignLatchVisual(prox.nearSignLatch);
    }
    if (prox.nearZiplineEnd !== nearZiplineEndVisual) {
      setNearZiplineEndVisual(prox.nearZiplineEnd);
    }

    const quickRes = executeQuickSkills({
      s,
      stage,
      prox,
      pools: poolsRef.current,
      input: frameInput,
      npcs: npcsRef.current,
      dogs: dogsRef.current,
      dirty,
      lang: langNow,
      sink,
    });
    if (quickRes.rollExecuted) {
      if (frameInput.rollBuffered) {
        s.bufferedFireCount += 1;
        activeTelemetry.lastBufferedAction = 'roll✓';
      }
      inputBufferRef.current.rollTimer = 0;
    }

    if (moveRes.consumedAmbushForHide || viewfinderActive) {
      inputBufferRef.current.ambushTimer = 0;
      if (viewfinderActive && frameInput.ambushTriggered && shutterRequestRef) {
        shutterRequestRef.current += 1;
      }
    } else if (!s.isHiding && (frameInput.ambushTriggered || frameInput.ambushBuffered)) {
      if (hasValidAmbushOrInteractTarget(s, prox, stage)) {
        executeAmbushOrWorldInteract({
          s,
          stage,
          dungeonArch,
          dungeonRt: dungeonRtRef.current,
          onArchDirty: syncArchVisual,
          prox,
          npcs: npcsRef.current,
          pools: poolsRef.current,
          dirty,
          body,
          pVisual,
          usingTouch: frameInput.usingTouch,
          extraAssist,
          visualSfxOn,
          playMode,
          effChallenges,
          roguePerks,
          activeDirective: activeDirectiveRef.current,
          lang: langNow,
          sink,
        });
        if (frameInput.ambushBuffered) {
          s.bufferedFireCount += 1;
          activeTelemetry.lastBufferedAction = 'ambush✓';
        }
        inputBufferRef.current.ambushTimer = 0;
      }
    }

    if (!s.isHiding && !viewfinderActive && (frameInput.romanceTriggered || frameInput.romanceBuffered)) {
      const hasTargetedRom = hasValidTargetedRomanceAction(
        s,
        prox,
        stage,
        activeGadgetRef.current,
      );
      const allowOpenSpaceFallback =
        frameInput.romanceTriggered && (s.bananas > 0 || s.snacks > 0);
      if (hasTargetedRom || allowOpenSpaceFallback) {
        executeRomanceOrGadgetAction({
          s,
          stage,
          dungeonArch,
          dungeonRt: dungeonRtRef.current,
          prox,
          npcs: npcsRef.current,
          dogs: dogsRef.current,
          pools: poolsRef.current,
          dirty,
          body,
          destinedPair,
          activeGadget: activeGadgetRef.current,
          activeLetter: activeLetterRef.current,
          gadgetMastery,
          upgrades: upgradesRef.current,
          usingTouch: frameInput.usingTouch,
          extraAssist,
          visualSfxOn,
          playMode,
          effChallenges,
          roguePerks,
          activeDirective: activeDirectiveRef.current,
          lang: langNow,
          sink,
        });
        if (frameInput.romanceBuffered) {
          s.bufferedFireCount += 1;
          activeTelemetry.lastBufferedAction = 'romance✓';
        }
        inputBufferRef.current.romanceTimer = 0;
      }
    }
    activeTelemetry.actionsMs = performance.now() - tAct0;
    activeTelemetry.playerSpeed = Math.hypot(s.vx, s.vz);
    activeTelemetry.inputMag = frameInput.rawMag;
    activeTelemetry.isSneaking = moveRes.effectiveSneaking;
    activeTelemetry.isOnIce = moveRes.isOnIce;
    activeTelemetry.isNoisy = moveRes.isMakingFootstepNoise;
    activeTelemetry.leanDeg = (s.leanPitch * 180) / Math.PI;
    activeTelemetry.bankDeg = (s.bankRoll * 180) / Math.PI;
    activeTelemetry.skidActive = s.skidTimer > 0;
    activeTelemetry.wallSlideActive = s.wallSlideActive;
    activeTelemetry.wallHugActive = s.locomotion.wallHugBlend > 0.35;
    activeTelemetry.poseState = s.locomotion.pose;
    activeTelemetry.strideDeg =
      ((s.locomotion.stridePhase * 180) / Math.PI) % 360;
    activeTelemetry.bufferedFires = s.bufferedFireCount;
    if (playerAccessoryRigRef.current) {
      playerAccessoryRigRef.current.position.y = -s.locomotion.hipDropY;
      playerAccessoryRigRef.current.rotation.x =
        -s.locomotion.sneakBlend * FEEL_TUNING.sneakTorsoPitchRad * 0.45;
    }
    activeTelemetry.ambushBufMs = inputBufferRef.current.ambushTimer * 1000;
    activeTelemetry.romanceBufMs = inputBufferRef.current.romanceTimer * 1000;
    activeTelemetry.nearestNpcDist = prox.nearestNpc ? prox.nearestNpcDist : 99;

    // --- STAGE 5: Active Gadgets, Lasers, World Events & Pickups ---
    const closedArchWalls = dungeonRtRef.current.allArchWalls;
    stepWorldEventsAndDrops({
      dt,
      realDt,
      s,
      stage,
      extraWalls: closedArchWalls,
      onRefillFilm,
      input: frameInput,
      npcs: npcsRef.current,
      dogs: dogsRef.current,
      pools: poolsRef.current,
      dirty,
      droneGroup: droneGroupRef.current,
      crateGroup: crateGroupRef.current,
      coffeeBreakVisual,
      playMode,
      extraAssist,
      lang: langNow,
      sink,
    });
    stepGadgetEntitiesAndLasers({
      dt,
      elapsedTime,
      s,
      stage,
      extraWalls: closedArchWalls,
      npcs: npcsRef.current,
      pools: poolsRef.current,
      dirty,
      planeRefsMap: planeRefsMap.current,
      playerInSmoke: prox.playerInSmoke,
      activeDirective: activeDirectiveRef.current,
      upgrades: upgradesRef.current,
      lang: langNow,
      sink,
    });

    // --- STAGE 6: Stealth AI (Cameras, Humanoid NPCs, Guard Dogs) ---
    const tAi0 = performance.now();
    const playerStationaryInBox =
      (s.inCardboardBox && Math.hypot(s.vx, s.vz) < 0.35) ||
      moveRes.inCrawlCover ||
      prox.playerInSmoke ||
      s.cloakTimer > 0 ||
      s.inStatuePose ||
      s.shutterTimer > 0 ||
      moveRes.inSteamHide;

    const camAlerts = stepSecurityCameras({
      dt,
      s,
      stage,
      extraWalls: closedArchWalls,
      cameras: camerasRef.current,
      npcs: npcsRef.current,
      pools: poolsRef.current,
      dirty,
      playerStationaryInBox,
      isSneaking: moveRes.effectiveSneaking,
      extraAssist,
      difficulty,
      colorblindMode,
      lang: langNow,
      telemetry: activeTelemetry,
    });

    const npcRes = stepHumanoidNpcs({
      dt,
      elapsedTime,
      s,
      stage,
      dungeonArch,
      dungeonRt: dungeonRtRef.current,
      extraWalls: closedArchWalls,
      npcs: npcsRef.current,
      flyingProps: flyingPropsRef.current,
      pools: poolsRef.current,
      dirty,
      playerStationaryInBox,
      isSneaking: moveRes.effectiveSneaking,
      isMakingFootstepNoise: moveRes.isMakingFootstepNoise,
      extraAssist,
      playMode,
      difficulty,
      effChallenges,
      guardSpeedMult: activeMutators.includes('turbo_guards') ? 1.38 : 1.0,
      cameraOrbitYaw: cameraOrbitYawRef.current,
      roguePerks,
      destinedPair,
      activeDirective: activeDirectiveRef.current,
      weather,
      nightmareMode,
      colorblindMode,
      affinityMap,
      lang: langNow,
      sink,
      telemetry: activeTelemetry,
    });
    if (npcRes.gameOver) return;

    const dogRes = stepGuardDogs({
      dt,
      elapsedTime,
      s,
      stage,
      dungeonArch,
      extraWalls: closedArchWalls,
      dogs: dogsRef.current,
      pools: poolsRef.current,
      dirty,
      isSneaking: moveRes.effectiveSneaking,
      extraAssist,
      playMode,
      difficulty,
      effChallenges,
      activeDirective: activeDirectiveRef.current,
      colorblindMode,
      lang: langNow,
      sink,
      telemetry: activeTelemetry,
    });
    if (dogRes.gameOver) return;

    s.alertCount = camAlerts + npcRes.activeAlerts + dogRes.activeAlerts;
    activeTelemetry.activeAlerts = s.alertCount;
    activeTelemetry.aiMs = performance.now() - tAi0;

    // Flush discrete dirty entity arrays (only on spawn/despawn/mood transition!)
    if (dirty.moodsDirty) {
      const nextMoods: Record<string, NpcMood> = {};
      for (const n of npcsRef.current) nextMoods[n.spec.id] = n.mood;
      setNpcMoods(nextMoods);
    }
    if (dirty.dogsDirty) {
      const nextDogs: Record<string, DogMood> = {};
      for (const d of dogsRef.current) nextDogs[d.spec.id] = d.mood;
      setDogMoods(nextDogs);
    }
    if (dirty.pickupsDirty) setPickupsState(poolsRef.current.pickups.map((p) => ({...p})));
    if (dirty.luresDirty) setLuresVisual([...poolsRef.current.lures]);
    if (dirty.bananasDirty) setBananaTrapsVisual([...poolsRef.current.bananaTraps]);
    if (dirty.decoysDirty) setDecoysVisual([...poolsRef.current.decoys]);
    if (dirty.holosDirty) setHolosVisual([...poolsRef.current.holos]);
    if (dirty.waxDirty) setWaxPoolsVisual([...poolsRef.current.waxPools]);
    if (dirty.firecrackersDirty) setFirecrackersVisual([...poolsRef.current.firecrackers]);
    if (dirty.paperPlanesDirty) setPaperPlanesVisual([...poolsRef.current.paperPlanes]);
    if (dirty.smokesDirty) setSmokeCloudsVisual([...poolsRef.current.smokeClouds]);
    if (dirty.whoopeesDirty) setWhoopeesVisual([...poolsRef.current.whoopees]);
    if (dirty.discoBallsDirty) setDiscoBallsVisual([...poolsRef.current.discoBalls]);
    if (dirty.bubblesDirty) setBubbleZonesVisual([...poolsRef.current.bubbleZones]);
    if (dirty.droneDirty) setDroneDropVisual({...s.droneDrop});

    // Goal Reach Check
    if (
      checkMailboxGoalReached({
        s,
        stage,
        npcs: npcsRef.current,
        pVisual,
        playMode,
        infiniteFloor,
        currentScore: gameStateRef.current.score,
        mvpCounts: mvpCountsRef.current,
        lang: langNow,
        sink,
      })
    ) {
      return;
    }

    // --- STAGE 7 & 8: Instanced FX Particles, Flying Physics Props & AAA Spring-Arm Camera ---
    const tFx0 = performance.now();
    // Hide own rig while looking through Optical 3D Viewfinder so body never clips the lens;
    // in First-Person mode keep arms/held-items visible & locked to look yaw!
    if (viewfinderActive) {
      // v9.4 Idea #1 + v9.5 Idea #1: Protagonist Selfie Mode with 3 Selectable Poses (Peace / Salute / Point)!
      pVisual.visible = selfieMode && !s.isHiding;
      s.rotY = cameraOrbitYawRef.current;
      pVisual.rotation.y =
        selfieMode
          ? s.rotY + (selfiePose === 'point' ? 0.24 : selfiePose === 'salute' ? -0.14 : 0.08)
          : s.rotY;
      if (selfieMode && !s.isHiding) {
        s.actionStyle =
          selfiePose === 'salute'
            ? 'banquet_toast'
            : selfiePose === 'point'
              ? 'extort_threat'
              : 'charm_kneel';
        s.actionAnimDuration = 0.5;
        s.actionAnimTimer = 0.22;
      }
    } else if (!s.isHiding) {
      // Hide player torso cleanly only if wall-pin pushes shoulder camera inside < 0.92m of body!
      // Keep character solidly visible during hitReactTimer > 0 so the hurt recoil animation plays clearly!
      const camToPlayerXZ = Math.hypot(
        camera.position.x - s.px,
        camera.position.z - s.pz,
      );
      const invulnVisible =
        s.hitReactTimer > 0 ||
        s.invulnTimer <= 0 ||
        Math.floor(s.invulnTimer * 12) % 2 === 0;
      pVisual.visible =
        invulnVisible &&
        (cameraPresetRef.current !== 'shoulder' || camToPlayerXZ > 1.38);
      if (cameraPresetRef.current === 'first_person') {
        pVisual.visible = true;
        s.rotY = cameraOrbitYawRef.current;
        pVisual.rotation.y = s.rotY;
      }
    }
    stepInstancedParticles(particleMeshRef.current, particlesRef.current, dt);
    if (
      stepFlyingProps(
        flyingPropsRef.current,
        flyingPropRefsMap.current,
        stage.arenaHalfSize,
        dt,
        stage.walls,
        closedArchWalls,
        dungeonArch,
      )
    ) {
      setFlyingPropsVisual([...flyingPropsRef.current]);
    }
    // v8.6 Idea #10: Stage-Start 0.95s Telephoto Target Intro Cut (instantly skippable on any move/action!)
    if (
      s.introZoomTimer > 0 &&
      (frameInput.rawMag > 0.2 ||
        frameInput.ambushTriggered ||
        frameInput.romanceTriggered ||
        viewfinderActive)
    ) {
      s.introZoomTimer = 0;
    }
    if (s.introZoomTimer > 0 && s.introTargetPos) {
      s.introZoomTimer = Math.max(0, s.introZoomTimer - realDt);
      const [tx, ty, tz] = s.introTargetPos;
      const introLbl = isEn
        ? `🎯 TONIGHT'S STAR TARGET: ${s.introTargetNameEn}`
        : `🎯 今夜の目玉スクープ被写体：${s.introTargetNameJa}`;
      if (lastIntroLabelRef.current !== introLbl) {
        lastIntroLabelRef.current = introLbl;
        onIntroTargetChange?.(introLbl);
      }
      camera.position.lerp(
        tempVec3.set(tx + 1.8, ty + 1.35, tz + 3.4),
        Math.min(1, 9.5 * realDt),
      );
      camera.lookAt(tx, ty, tz);
    } else {
      if (lastIntroLabelRef.current !== '') {
        lastIntroLabelRef.current = '';
        onIntroTargetChange?.('');
      }
      stepAaaGameplayCamera({
        rig: cameraRigRef.current,
        camera,
        s,
        stage,
        extraWalls: closedArchWalls,
        npcs: npcsRef.current,
        width: size.width,
        height: size.height,
        preset: cameraPresetRef.current,
        zoomFactor: cameraZoomRef.current,
        orbitYawRef: cameraOrbitYawRef,
        orbitPitchRef: cameraOrbitPitchRef,
        orbitPitch: cameraOrbitPitchRef.current,
        orbitVelRef: cameraOrbitVelRef,
        shoulderSide,
        viewfinderActive,
        viewfinderZoom: viewfinderZoomRef?.current ?? 1.4,
        selfieMode,
        cctvCamIndex,
        recenterRequestRef: cameraRecenterRequestRef,
        isSneaking: moveRes.effectiveSneaking,
        shakeLevel,
        elapsedTime,
        dt,
      });
    }

    // Live 3D Viewfinder Frustum AF Projection, Rival Race Beat (#6) & 3-Shot Burst Manga Strip (#7)!
    if (!viewfinderActive) {
      s.cornerPeekActive = false;
      if (lastCornerPeekRef.current) {
        lastCornerPeekRef.current = false;
        onCornerPeekChange?.(false);
      }
      if (lastPeepholeRef.current) {
        lastPeepholeRef.current = false;
        onPeepholeChange?.(false);
      }
      if (lastBreathSteadyRef.current) {
        lastBreathSteadyRef.current = false;
        onBreathSteadyChange?.(false);
      }
      if (burstStateRef.current.active) {
        burstStateRef.current.active = false;
        burstStateRef.current.frames = [];
        burstStateRef.current.bestEval = null;
        onBurstProgressChange?.(0);
      }
    }
    if (viewfinderActive) {
      if (s.cornerPeekActive !== lastCornerPeekRef.current) {
        lastCornerPeekRef.current = s.cornerPeekActive;
        onCornerPeekChange?.(s.cornerPeekActive);
      }
      const peepNow = s.isHiding || s.inCardboardBox;
      if (peepNow !== lastPeepholeRef.current) {
        lastPeepholeRef.current = peepNow;
        onPeepholeChange?.(peepNow);
      }
      const breathSteadyNow = moveRes.effectiveSneaking;
      if (breathSteadyNow !== lastBreathSteadyRef.current) {
        lastBreathSteadyRef.current = breathSteadyNow;
        onBreathSteadyChange?.(breathSteadyNow);
      }
      const inSmokeNow = prox.playerInSmoke || s.blackoutTimer > 0;
      const airborneNow =
        s.springHopTimer > 0 || Math.abs(s.vy) > 1.2 || s.ziplineActive;
      const nearPostboxNow =
        s.mailboxUnlocked &&
        Math.hypot(s.px - stage.mailboxPos[0], s.pz - stage.mailboxPos[1]) < 4.5;
      const totalCastCount = npcsRef.current.filter(
        (n) => n.spec.role !== 'clean_bot',
      ).length;
      if (lastCastDoneRef.current !== s.photographedNpcIds.length) {
        lastCastDoneRef.current = s.photographedNpcIds.length;
        onCastPhotoProgressChange?.(s.photographedNpcIds.length, totalCastCount);
      }
      viewfinderEvalAccumRef.current += realDt;
      const shouldSnap = Boolean(
        shutterRequestRef && shutterRequestRef.current > 0,
      );
      const shouldStartBurst = Boolean(
        burstShutterRequestRef &&
          burstShutterRequestRef.current > 0 &&
          !burstStateRef.current.active,
      );
      if (shouldStartBurst && burstShutterRequestRef) {
        burstShutterRequestRef.current = 0;
        const preEval = evaluateViewfinderFrame({
          camera,
          npcs: npcsRef.current,
          flyingProps: flyingPropsRef.current,
          stage,
          lang: langNow,
          secretSpotPairIds: s.secretSpotPairIds,
          photographedIds: s.photographedNpcIds,
          playerInCrawlCover: moveRes.inCrawlCover,
          playerInSmoke: inSmokeNow,
          playerAirborne: airborneNow,
          playerInPeephole: peepNow,
          playerSteadyBreath: breathSteadyNow,
          selfieMode,
          nearUnlockedPostbox: nearPostboxNow,
        });
        if (preEval.subjects.length === 0) {
          // v9.0 Idea #1: Empty-Frame Film Protection!
          gameAudio.playErrorBuzz();
          spawnPopup(
            s.px,
            s.py + 2.25,
            s.pz,
            isEn ? '⚠️ No subject in frame! (Film saved)' : '⚠️ 被写体が枠外！（フィルム温存）',
            'text-amber-100 bg-slate-900 border-amber-400',
          );
        } else if (!filmUnlimited && filmRemainingRef && filmRemainingRef.current <= 0) {
          gameAudio.playErrorBuzz();
          spawnPopup(
            s.px,
            2.3,
            s.pz,
            isEn
              ? '🎞️ FILM EMPTY! Grab Golden Film / Safe / Drone (+2)!'
              : '🎞️ フィルム切れ！黄金フィルム缶・金庫・ドローンで+2補充！',
            'text-red-100 bg-red-950 border-red-400',
          );
        } else {
          if (!filmUnlimited) onConsumeFilm?.();
          burstStateRef.current = {
            active: true,
            frames: [],
            bestEval: null,
            nextTimer: 0,
          };
        }
      }

      const burstTickDue =
        burstStateRef.current.active &&
        (burstStateRef.current.nextTimer -= realDt) <= 0;

      if (shouldSnap || burstTickDue || viewfinderEvalAccumRef.current >= 0.07) {
        viewfinderEvalAccumRef.current = 0;
        camera.updateMatrixWorld();
        const evalRes = evaluateViewfinderFrame({
          camera,
          npcs: npcsRef.current,
          flyingProps: flyingPropsRef.current,
          stage,
          lang: langNow,
          secretSpotPairIds: s.secretSpotPairIds,
          photographedIds: s.photographedNpcIds,
          playerInCrawlCover: moveRes.inCrawlCover,
          playerInSmoke: inSmokeNow,
          playerAirborne: airborneNow,
          playerInPeephole: peepNow,
          playerSteadyBreath: breathSteadyNow,
          selfieMode,
          nearUnlockedPostbox: nearPostboxNow,
        });
        onViewfinderEval?.(evalRes);

        // v8.5 Idea #7: Gentle Auto-Framing Assist toward primary framed subject!
        if (evalRes.subjects.length > 0) {
          const offX = evalRes.subjects[0].xNorm - 0.5;
          if (Math.abs(offX) > 0.06 && Math.abs(offX) < 0.36) {
            cameraOrbitYawRef.current -= offX * 0.42 * realDt;
          }
        }

        // v8.0 Hypno Press Lens Perk: NPCs framed in [P] Viewfinder strike fabulous dancing poses!
        if (roguePerks.includes('hypno_lens') && evalRes.subjects.length > 0) {
          for (const sub of evalRes.subjects) {
            const targetN = npcsRef.current.find((n) => n.spec.id === sub.id);
            if (
              targetN &&
              targetN.mood !== 'stunned' &&
              targetN.mood !== 'dancing' &&
              !isFriendlyNpcRole(targetN.spec.role)
            ) {
              targetN.mood = 'dancing';
              targetN.moodTimer = Math.max(targetN.moodTimer, 5.5);
              targetN.detectGauge = 0;
              dirty.moodsDirty = true;
              spawnBurst(targetN.x, 1.9, targetN.z, '#c084fc', 8);
            }
          }
        }

        // Helper: Wave 2 #6 — Check if player beat a racing Rival Paparazzi to the hot scoop!
        const checkRivalRaceBeat = (ev: ViewfinderEvalResult) => {
          if (!s.rivalRaceTargetId) return;
          const hitRivalTarget = ev.subjects.some(
            (sub) => sub.id === s.rivalRaceTargetId,
          );
          if (!hitRivalTarget) return;
          const racingRival = npcsRef.current.find(
            (n) => n.spec.role === 'rival_paparazzi' && n.mood === 'poach',
          );
          if (racingRival) {
            racingRival.mood = 'stunned';
            racingRival.moodTimer = 7.5;
            racingRival.poachTimer = 0;
            dirty.moodsDirty = true;
            gameAudio.playVictoryFanfare();
            spawnBurst(racingRival.x, 1.9, racingRival.z, '#facc15', 22);
            spawnDialogue(
              racingRival.x,
              racingRival.y + 2.95,
              racingRival.z,
              '「くそっ!! 一歩遅れて特ダネを先取りされたァ!! 📸💢」',
              '"CURSES!! Beat me to the front-page shot by a split second!! 📸💢"',
              'bg-amber-100 text-stone-950 border-amber-500',
            );
            sink.awardScoop(
              240,
              `【🏆特ダネ先取りレース勝利!!】ライバル${racingRival.spec.name}より先に現場を激写!! +240pt!!`,
              `[🏆SCOOP RACE WON!!] Out-snapped rival ${racingRival.spec.nameEn} to the breaking scene!! +240pt!!`,
              'justice',
              {
                majorFlash: true,
                popupPos: [racingRival.x, racingRival.y + 2.4, racingRival.z],
                popupSuffix: '🏆先取り+240!',
              },
            );
          }
        };

        // Wave 2 #7: Capture 3-Shot Burst Panel Step (3 frames @ 0.26s intervals -> 3-Panel Manga Strip!)
        if (burstTickDue && burstStateRef.current.active) {
          gameAudio.playCameraShutter();
          s.cameraPunch = Math.max(s.cameraPunch, 0.22);
          onHapticPulse(16);
          gl.render(scene, camera);
          const snapCanvas = document.createElement('canvas');
          snapCanvas.width = 480;
          snapCanvas.height = 360;
          const sctx = snapCanvas.getContext('2d');
          if (sctx && gl.domElement.width > 0 && gl.domElement.height > 0) {
            sctx.drawImage(gl.domElement, 0, 0, 480, 360);
          }
          burstStateRef.current.frames.push(snapCanvas);
          if (
            !burstStateRef.current.bestEval ||
            evalRes.totalScore >= burstStateRef.current.bestEval.totalScore
          ) {
            burstStateRef.current.bestEval = evalRes;
          }
          const taken = burstStateRef.current.frames.length;
          onBurstProgressChange?.(taken);
          if (taken < 3) {
            burstStateRef.current.nextTimer = 0.26;
          } else {
            const frames = burstStateRef.current.frames;
            const bestEv = burstStateRef.current.bestEval ?? evalRes;
            burstStateRef.current = {
              active: false,
              frames: [],
              bestEval: null,
              nextTimer: 0,
            };
            onBurstProgressChange?.(0);
            const edNum = photoEditionCountRef.current++;
            const stageTitle = isEn ? stage.nameEn : stage.name;
            // v9.6 Idea #1: Full Multiplier Parity for 3-Shot Comic Burst (Golden Lens ×1.35 + Filter + Hypno + Selfie!)
            const isGoldenBurst = s.goldenLensTimer > 0;
            const burstShotText = `${bestEv.headlineJa} ${bestEv.breakdownTagsJa.join(' ')}`;
            const isBurstRom = /密会|三角|メロメロ|そよ風|宴会/.test(burstShotText);
            const isBurstChaos = /KO|乱闘|バナナ|帽子|驚愕|同時/.test(burstShotText);
            const hasDirector = bestEv.subjects.some((sub) => {
              const targetN = npcsRef.current.find((n) => n.spec.id === sub.id);
              return (
                targetN &&
                (targetN.spec.role === 'director' ||
                  targetN.spec.role === 'inspector_boss')
              );
            });
            const burstFilterMult =
              cameraLensFilter === 'shojo' && isBurstRom
                ? 1.22
                : cameraLensFilter === 'noir' && (isBurstChaos || hasDirector)
                  ? 1.18
                  : 1.0;
            // v9.8 Idea #1: Paparazzi Zone Consecutive A/S/S+ Photo Streak (×1.25 at >=2!)
            const burstGoodRank =
              bestEv.rank === 'A' || bestEv.rank === 'S' || bestEv.rank === 'S+';
            s.photoStreakCount = burstGoodRank ? s.photoStreakCount + 1 : 0;
            onPhotoStreakChange?.(s.photoStreakCount);
            const burstZoneMult = s.photoStreakCount >= 2 ? 1.25 : 1.0;
            const burstGoldenMult = isGoldenBurst ? 1.35 : 1.0;
            const burstScore = Math.round(
              (bestEv.totalScore + 150) *
                burstGoldenMult *
                burstFilterMult *
                burstZoneMult,
            );
            const finalBestEv: ViewfinderEvalResult =
              burstGoldenMult * burstFilterMult * burstZoneMult > 1.01
                ? {...bestEv, totalScore: burstScore}
                : bestEv;
            const dataUrl = compose3PanelMangaScoop({
              frames,
              bestEval: finalBestEv,
              stageName: stageTitle,
              editionNum: edNum,
              lang: langNow,
              lensFilter: cameraLensFilter,
            });
            const vantage2F = s.py > 1.35;
            const subjectCount = bestEv.subjects.filter(
              (sub) => !sub.id.startsWith('prop_'),
            ).length;
            const stripTags = [
              isEn ? '📖 3-PANEL COMIC STRIP' : '📖 朝刊3コマ劇画',
              ...(s.photoStreakCount >= 2
                ? [
                    isEn
                      ? `📸 ZONE ×${s.photoStreakCount} (×1.25)`
                      : `📸 パパラッチゾーン×${s.photoStreakCount} (×1.25)`,
                  ]
                : []),
              ...(isGoldenBurst
                ? [isEn ? '🌟 GOLDEN LENS ×1.35' : '🌟 黄金レンズ ×1.35']
                : []),
              ...(selfieMode
                ? [isEn ? '🤳 SELFIE COMIC' : '🤳 自撮り3コマ']
                : []),
              ...(isEn ? bestEv.breakdownTagsEn : bestEv.breakdownTagsJa),
            ];
            const photo: CapturedTabloidPhoto = {
              id: `${Date.now()}_3p_${edNum}`,
              dataUrl,
              headline: isEn
                ? `[3-PANEL COMIC] ${bestEv.headlineEn}`
                : `【3コマ劇画】${bestEv.headlineJa}`,
              rank: bestEv.rank,
              score: burstScore,
              stageName: stageTitle,
              timestamp: new Date().toLocaleTimeString(),
              tags: stripTags,
              rarity: bestEv.bestRarity,
              faceAngle: bestEv.bestFaceAngle,
              isMiracle: bestEv.isMiracle,
              primarySubjectName: bestEv.primarySubjectName,
              scoreBreakdown: stripTags.slice(0, 3),
              vantage2F,
              subjectCount,
              hasDirector,
              is3PanelComic: true,
            };
            onPhotoCaptured?.(photo);
            if (isBurstRom) onRomancePhotoFlash?.();
            if (s.photoStreakCount >= 2) {
              gameAudio.playPhotoStreakChime(s.photoStreakCount);
            }
            s.boardPhotoCount += 1;
            s.boardFreshTimer = 28.0;
            checkRivalRaceBeat(bestEv);
            const vantageMult =
              (s.py > 1.35 ? 1.25 : 1.0) *
              (roguePerks.includes('hypno_lens') ? 1.65 : 1.0);
            const awardPts = Math.round(burstScore * 0.62 * vantageMult);
            gameAudio.playFilmWind();
            if (bestEv.isMiracle) {
              // v10.0 Idea #7: Dedicated Grand Drum Fanfare + Press Crowd Flash for 👑 MIRACLE S+!
              gameAudio.playMiracleFanfare();
            } else if (
              bestEv.rank === 'S+' ||
              isGoldenBurst ||
              bestEv.doubleFaceLock ||
              (bestEv.bestRarity === 'UR' && bestEv.bestFaceAngle === 'front')
            ) {
              gameAudio.playGoldenShotFanfare();
            }
            // v9.6 Idea #1: Boss Weakpoint Front-Face Flash Stagger works on 3-Shot Burst too!
            for (const sub of bestEv.subjects) {
              if (sub.faceAngle !== 'front') continue;
              const bossN = npcsRef.current.find((n) => n.spec.id === sub.id);
              if (
                bossN &&
                bossN.mood !== 'stunned' &&
                !bossN.hiddenInLocker &&
                (bossN.spec.role === 'director' || bossN.spec.role === 'inspector_boss')
              ) {
                bossN.mood = 'stunned';
                bossN.moodTimer = Math.max(bossN.moodTimer, 3.0);
                bossN.detectGauge = 0;
                bossN.reactionKind = 'hat_shock';
                bossN.reactionDuration = 1.45;
                bossN.reactionTimer = 1.45;
                dirty.moodsDirty = true;
                spawnBurst(bossN.x, bossN.y + 1.9, bossN.z, '#facc15', 22);
                sink.awardScoop(
                  300,
                  `【👑ボス弱点3連写特写 +300pt!!】${bossN.spec.name}を連続フラッシュで強制ひるみ!!`,
                  `[👑BOSS 3-SHOT FLASH +300pt!!] Staggered ${bossN.spec.nameEn} with a comic burst!!`,
                  'goal',
                  {majorFlash: true, popupSuffix: '👑3連弱点+300!'},
                );
                break;
              }
            }
            for (const sub of bestEv.subjects) {
              if (!sub.id.startsWith('prop_') && !s.photographedNpcIds.includes(sub.id)) {
                s.photographedNpcIds.push(sub.id);
              }
              const targetN = npcsRef.current.find((n) => n.spec.id === sub.id);
              if (targetN) {
                targetN.photoCooldown = 7.5;
                if (targetN.mood !== 'stunned') {
                  targetN.reactionKind =
                    targetN.mood === 'charmed' ||
                    targetN.mood === 'rendezvous' ||
                    targetN.mood === 'triangle'
                      ? 'charmed_stagger'
                      : 'surprise_jump';
                  targetN.reactionDuration = 0.85;
                  targetN.reactionTimer = 0.85;
                  dirty.moodsDirty = true;
                  spawnBurst(targetN.x, targetN.y + 1.75, targetN.z, '#fef08a', 6);
                }
              }
            }
            const castTotalB = npcsRef.current.filter(
              (n) => n.spec.role !== 'clean_bot',
            ).length;
            onCastPhotoProgressChange?.(s.photographedNpcIds.length, castTotalB);
            // Also evaluate Photo Bingo Missions on 3-Shot Comic Burst!
            const markBurstMission = (
              id: 'romance' | 'stealth_vantage' | 'chaos_action',
              cond: boolean,
            ) => {
              if (!cond) return;
              const mm = s.photoMissions.find((x) => x.id === id);
              if (mm && !mm.done) {
                mm.done = true;
                s.stageScoop += 150;
                setGameState((prev) => ({...prev, score: prev.score + 150}));
              }
            };
            markBurstMission('romance', isBurstRom);
            markBurstMission(
              'stealth_vantage',
              bestEv.subjects.length > 0 &&
                (moveRes.effectiveSneaking || moveRes.inCrawlCover || s.py > 1.35),
            );
            markBurstMission('chaos_action', isBurstChaos || subjectCount >= 2);
            if (!s.photoBingoBonusAwarded && s.photoMissions.every((x) => x.done)) {
              s.photoBingoBonusAwarded = true;
              gameAudio.playVictoryFanfare();
              sink.awardScoop(
                400,
                '【📸完全制覇!! 今夜の激写ビンゴ全3問クリア +400pt!!】',
                '[📸PHOTO BINGO SWEEP!! All 3 Tonight’s Photo Missions Cleared +400pt!!]',
                'goal',
                {majorFlash: true, popupSuffix: '📸BINGO+400!'},
              );
            }
            s.bestShotCount += 1;
            sink.onCareerDelta({totalBestShots: 1});
            sink.onDailyMissionEvent('live_snap');
            gameAudio.playLevelUpStinger();
            sink.awardScoop(
              awardPts,
              `【📖3連写・朝刊3コマ劇画!!】${bestEv.headlineJa} (+3コマボーナス!)`,
              `[📖3-SHOT MANGA SCOOP!!] ${bestEv.headlineEn} (+Comic Strip Bonus!)`,
              'romance',
              {
                majorFlash: true,
                isFoil: bestEv.rank === 'S+' || bestEv.rank === 'S',
                popupSuffix: `📖3コマ${bestEv.rank}!`,
              },
            );
          }
        } else if (shouldSnap && shutterRequestRef) {
          shutterRequestRef.current = 0;
          if (evalRes.subjects.length === 0) {
            // v9.0 Idea #1: Empty-Frame Film Protection (Zero Wasted Film!)
            gameAudio.playErrorBuzz();
            spawnPopup(
              s.px,
              s.py + 2.25,
              s.pz,
              isEn
                ? '⚠️ No subject in frame! (Film saved)'
                : '⚠️ 被写体が枠外！（フィルム温存）',
              'text-amber-100 bg-slate-900 border-amber-400',
            );
          } else if (!filmUnlimited && filmRemainingRef && filmRemainingRef.current <= 0) {
            gameAudio.playErrorBuzz();
            spawnPopup(
              s.px,
              2.3,
              s.pz,
              isEn
                ? '🎞️ FILM EMPTY! Grab Golden Film / Safe / Drone (+2)!'
                : '🎞️ フィルム切れ！黄金フィルム缶・金庫・ドローンで+2補充！',
              'text-red-100 bg-red-950 border-red-400',
            );
          } else {
            // v9.1 Idea #9 Last-Film ×1.15 + v9.5 Idea #7 Golden Lens ×1.35 + v9.8 Idea #1 Photo Zone ×1.25!
            const isGoodRank =
              evalRes.rank === 'A' || evalRes.rank === 'S' || evalRes.rank === 'S+';
            s.photoStreakCount = isGoodRank ? s.photoStreakCount + 1 : 0;
            onPhotoStreakChange?.(s.photoStreakCount);
            const isPhotoZone = s.photoStreakCount >= 2;
            const isLastFilmShot =
              !filmUnlimited && Boolean(filmRemainingRef && filmRemainingRef.current === 1);
            const isGoldenLens = s.goldenLensTimer > 0;
            const totalShotMult =
              (isLastFilmShot ? 1.15 : 1.0) *
              (isGoldenLens ? 1.35 : 1.0) *
              (isPhotoZone ? 1.25 : 1.0);
            if (!filmUnlimited) onConsumeFilm?.();
            gameAudio.playCameraShutter();
            gameAudio.playFilmWind();
            if (evalRes.isMiracle) {
              // v10.0 Idea #7: Dedicated Grand Drum Fanfare + Press Crowd Flash for 👑 MIRACLE S+!
              gameAudio.playMiracleFanfare();
            } else if (
              evalRes.rank === 'S+' ||
              evalRes.doubleFaceLock ||
              isGoldenLens ||
              (evalRes.bestRarity === 'UR' && evalRes.bestFaceAngle === 'front')
            ) {
              gameAudio.playGoldenShotFanfare();
            }
            s.cameraPunch = Math.max(s.cameraPunch, 0.28);
            onHapticPulse([18, 16, 28]);

            const edNum = photoEditionCountRef.current++;
            const stageTitle = isEn ? stage.nameEn : stage.name;
            const boostedScore = Math.round(evalRes.totalScore * totalShotMult);
            const finalEval: ViewfinderEvalResult =
              totalShotMult > 1.01
                ? {...evalRes, totalScore: boostedScore}
                : evalRes;
            // Render fresh frame on-demand right before reading pixels (enables preserveDrawingBuffer: false for faster 60fps!)
            gl.render(scene, camera);
            const dataUrl = composeTabloidNewspaperPhoto({
              sourceCanvas: gl.domElement,
              evalRes: finalEval,
              stageName: stageTitle,
              editionNum: edNum,
              lang: langNow,
              lensFilter: cameraLensFilter,
            });

            const vantage2F = s.py > 1.35;
            const subjectCount = evalRes.subjects.filter(
              (sub) => !sub.id.startsWith('prop_'),
            ).length;
            const hasDirector = evalRes.subjects.some((sub) => {
              const targetN = npcsRef.current.find((n) => n.spec.id === sub.id);
              return (
                targetN &&
                (targetN.spec.role === 'director' ||
                  targetN.spec.role === 'inspector_boss')
              );
            });
            const baseTags = isEn
              ? [...evalRes.breakdownTagsEn]
              : [...evalRes.breakdownTagsJa];
            if (isPhotoZone) {
              baseTags.unshift(
                isEn
                  ? `📸 PHOTO ZONE ×${s.photoStreakCount} (×1.25)`
                  : `📸 パパラッチゾーン×${s.photoStreakCount} (×1.25)`,
              );
            }
            if (isGoldenLens) {
              baseTags.unshift(isEn ? '🌟 GOLDEN LENS ×1.35' : '🌟 黄金レンズ ×1.35');
            }
            if (isLastFilmShot) {
              baseTags.unshift(isEn ? '🎞️ LAST SHOT ×1.15' : '🎞️ ラスト1枚 ×1.15');
            }
            if (selfieMode) {
              const pTag =
                selfiePose === 'salute'
                  ? isEn
                    ? '🫡 SALUTE SELFIE'
                    : '🫡 敬礼セルフィー'
                  : selfiePose === 'point'
                    ? isEn
                      ? '👉 STAR-POINT SELFIE'
                      : '👉 指差しセルフィー'
                    : isEn
                      ? '✌️ PEACE SELFIE'
                      : '✌️ ピースセルフィー';
              baseTags.unshift(pTag);
            }
            if (vantage2F) {
              baseTags.unshift(isEn ? '🦅 2F CATWALK VANTAGE' : '🦅 2F高所アングル');
            }
            const filterTag =
              cameraLensFilter === 'shojo'
                ? isEn
                  ? '🌸 Shojo Filter ×1.22'
                  : '🌸 少女漫画フィルタ×1.22'
                : cameraLensFilter === 'noir'
                  ? isEn
                    ? '🎞️ Noir Filter ×1.18'
                    : '🎞️ 白黒特報フィルタ×1.18'
                  : '';
            const breakdownLines = [
              ...baseTags.slice(0, 3),
              ...(filterTag ? [filterTag] : []),
            ].slice(0, 3);
            const photo: CapturedTabloidPhoto = {
              id: `${Date.now()}_${edNum}`,
              dataUrl,
              headline: isEn ? evalRes.headlineEn : evalRes.headlineJa,
              rank: evalRes.rank,
              score: boostedScore,
              stageName: stageTitle,
              timestamp: new Date().toLocaleTimeString(),
              tags: baseTags,
              rarity: evalRes.bestRarity,
              faceAngle: evalRes.bestFaceAngle,
              isMiracle: evalRes.isMiracle,
              primarySubjectName: evalRes.primarySubjectName,
              scoreBreakdown: breakdownLines,
              vantage2F,
              subjectCount,
              hasDirector,
            };
            onPhotoCaptured?.(photo);
            if (
              /密会|三角|メロメロ|そよ風|宴会|RENDEZVOUS|TRIANGLE|CHARMED/.test(
                `${evalRes.headlineJa} ${evalRes.breakdownTagsJa.join(' ')}`,
              )
            ) {
              onRomancePhotoFlash?.();
            }
            if (s.photoStreakCount >= 2) {
              gameAudio.playPhotoStreakChime(s.photoStreakCount);
            }
            // P1 World Loop: Immediately pin the new shot on the in-world 3D Bulletin Board & draw curious NPCs!
            s.boardPhotoCount += 1;
            s.boardFreshTimer = 28.0;
            checkRivalRaceBeat(evalRes);

            // v9.5 Idea #6: Boss-Fight Weakpoint Front-Face Flash Stagger (+300pt!!)!
            for (const sub of evalRes.subjects) {
              if (sub.faceAngle !== 'front') continue;
              const bossN = npcsRef.current.find((n) => n.spec.id === sub.id);
              if (
                bossN &&
                bossN.mood !== 'stunned' &&
                !bossN.hiddenInLocker &&
                (bossN.spec.role === 'director' || bossN.spec.role === 'inspector_boss')
              ) {
                bossN.mood = 'stunned';
                bossN.moodTimer = Math.max(bossN.moodTimer, 3.0);
                bossN.detectGauge = 0;
                bossN.reactionKind = 'hat_shock';
                bossN.reactionDuration = 1.45;
                bossN.reactionTimer = 1.45;
                dirty.moodsDirty = true;
                gameAudio.playGoldenShotFanfare();
                sink.onSpeedlineFlash?.('viral');
                spawnBurst(bossN.x, bossN.y + 1.9, bossN.z, '#facc15', 22);
                spawnDialogue(
                  bossN.x,
                  bossN.y + 2.95,
                  bossN.z,
                  '「ちょっ今撮るなっ!! フラッシュで目がくらむぅ👑📸」',
                  '"WAIT—DON’T SNAP ME RIGHT NOW!! TOO BRIGHT 👑📸"',
                  'bg-amber-200 text-stone-950 border-rose-600',
                );
                sink.awardScoop(
                  300,
                  `【👑ボス弱点スクープ特写 +300pt!!】${bossN.spec.name}の正面顔を直撃フラッシュで強制ひるみ!!`,
                  `[👑BOSS WEAKPOINT FLASH +300pt!!] Staggered ${bossN.spec.nameEn} with a direct front-face scoop!!`,
                  'goal',
                  {
                    majorFlash: true,
                    popupPos: [bossN.x, bossN.y + 2.5, bossN.z],
                    popupSuffix: '👑弱点特写+300!',
                  },
                );
                break;
              }
            }

            // v9.2 Idea #3: Close-Range Strobe Flash Stun Defense!
            // Snapping an alerted/suspicious guard right in front (<3.6m) blinds them for 2.5s + 180pt Clutch Scoop!
            {
              const fwdX = -Math.sin(s.rotY);
              const fwdZ = -Math.cos(s.rotY);
              let clutchBlinded = 0;
              for (let fi = 0; fi < npcsRef.current.length; fi++) {
                const gn = npcsRef.current[fi];
                if (
                  gn.hiddenInLocker ||
                  gn.mood === 'stunned' ||
                  isFriendlyNpcRole(gn.spec.role) ||
                  Math.abs(gn.y - s.py) > 1.5
                ) {
                  continue;
                }
                const gdx = gn.x - s.px;
                const gdz = gn.z - s.pz;
                const gd = Math.hypot(gdx, gdz);
                if (
                  gd < 3.6 &&
                  (gn.mood === 'alert' || gn.mood === 'suspicious' || gn.detectGauge > 0.35)
                ) {
                  const gDot = (gdx * fwdX + gdz * fwdZ) / Math.max(0.01, gd);
                  if (gDot > 0.2) {
                    gn.mood = 'stunned';
                    gn.moodTimer = Math.max(gn.moodTimer, 2.5);
                    gn.detectGauge = 0;
                    gn.reactionKind = 'surprise_jump';
                    gn.reactionDuration = 1.25;
                    gn.reactionTimer = 1.25;
                    dirty.moodsDirty = true;
                    clutchBlinded++;
                    spawnBurst(gn.x, gn.y + 1.8, gn.z, '#ffffff', 16);
                    spawnDialogue(
                      gn.x,
                      gn.y + 2.9,
                      gn.z,
                      '「うわっ至近距離フラッシュ眩しっ!! 目がぁぁ⚡📸」',
                      '"GAH!! POINT-BLANK STROBE FLASH!! MY EYES ⚡📸"',
                      'bg-amber-100 text-stone-950 border-amber-400',
                    );
                  }
                }
              }
              if (clutchBlinded > 0) {
                gameAudio.playFlashbangPop();
                sink.onSpeedlineFlash?.('viral');
                sink.awardScoop(
                  180 * clutchBlinded,
                  `【⚡決死の至近距離スクープ +${180 * clutchBlinded}pt!!】ストロボ閃光で迫る看守${clutchBlinded}人を目くらまし防衛!!`,
                  `[⚡POINT-BLANK STROBE DEFENSE +${180 * clutchBlinded}pt!!] Blinded ${clutchBlinded} rushing guard(s) mid-shot!!`,
                  'justice',
                  {majorFlash: true, popupSuffix: '⚡至近防衛+180!'},
                );
              }
            }

            // Award live scoop score if we framed at least one fresh subject (+25% High-Ground 2F Catwalk Vantage Bonus!)
            if (evalRes.totalScore > 0) {
              const freshSubjects = evalRes.subjects.filter(
                (sub) => !sub.onCooldown,
              );
              const shotText = `${evalRes.headlineJa} ${evalRes.breakdownTagsJa.join(' ')}`;
              const isRomanceShot = /密会|三角|メロメロ|そよ風|宴会/.test(shotText);
              const isChaosShot = /KO|乱闘|バナナ|帽子|驚愕|同時/.test(shotText);
              // v8.6 Idea #6: Real-Time Camera Lens Filter Thematic Score Bonus!
              const filterMult =
                cameraLensFilter === 'shojo' && isRomanceShot
                  ? 1.22
                  : cameraLensFilter === 'noir' && (isChaosShot || hasDirector)
                    ? 1.18
                    : 1.0;
              const vantageMult =
                (s.py > 1.35 ? 1.25 : 1.0) *
                (roguePerks.includes('hypno_lens') ? 1.65 : 1.0) *
                filterMult;
              const awardPts =
                freshSubjects.length > 0
                  ? Math.round(boostedScore * 0.55 * vantageMult)
                  : Math.round(boostedScore * 0.12 * vantageMult);

              // v8.6 Idea #3: Tonight's 3-Line Photo Scoop Bingo Evaluator!
              let missionPts = 0;
              const checkM = (id: 'romance' | 'stealth_vantage' | 'chaos_action', cond: boolean) => {
                if (!cond) return;
                const mm = s.photoMissions.find((x) => x.id === id);
                if (mm && !mm.done) {
                  mm.done = true;
                  missionPts += 150;
                  gameAudio.playPowerupChime();
                  spawnPopup(
                    s.px,
                    s.py + 2.7,
                    s.pz,
                    isEn ? `✅ PHOTO MISSION +150pt!` : `✅ 激写ミッション達成 +150pt!`,
                    'text-emerald-100 bg-emerald-950 border-emerald-300',
                  );
                }
              };
              checkM('romance', isRomanceShot);
              checkM(
                'stealth_vantage',
                evalRes.subjects.length > 0 &&
                  (moveRes.effectiveSneaking || moveRes.inCrawlCover || s.py > 1.35),
              );
              checkM('chaos_action', isChaosShot || subjectCount >= 2);
              if (
                !s.photoBingoBonusAwarded &&
                s.photoMissions.every((x) => x.done)
              ) {
                s.photoBingoBonusAwarded = true;
                missionPts += 400;
                gameAudio.playVictoryFanfare();
                sink.awardScoop(
                  400,
                  '【📸完全制覇!! 今夜の激写ビンゴ全3問クリア +400pt!!】',
                  '[📸PHOTO BINGO SWEEP!! All 3 Tonight’s Photo Missions Cleared +400pt!!]',
                  'goal',
                  {majorFlash: true, popupSuffix: '📸BINGO+400!'},
                );
              } else if (missionPts > 0) {
                s.stageScoop += missionPts;
                setGameState((prev) => ({...prev, score: prev.score + missionPts}));
              }
              for (const sub of evalRes.subjects) {
                if (!sub.id.startsWith('prop_') && !s.photographedNpcIds.includes(sub.id)) {
                  s.photographedNpcIds.push(sub.id);
                }
                const targetN = npcsRef.current.find((n) => n.spec.id === sub.id);
                if (targetN) {
                  targetN.photoCooldown = 7.5;
                  // v9.0 Idea #6: Personality-Based Post-Shutter NPC Reactions!
                  if (targetN.mood !== 'stunned') {
                    const isGlamRole =
                      targetN.spec.role === 'director' ||
                      targetN.spec.role === 'tv_anchor' ||
                      targetN.spec.role === 'magician' ||
                      targetN.spec.role === 'radio_dj' ||
                      targetN.spec.role === 'vip_rich' ||
                      targetN.spec.role === 'rival_paparazzi' ||
                      targetN.spec.role === 'weather_caster';
                    if (isGlamRole) {
                      targetN.rotY = Math.atan2(s.px - targetN.x, s.pz - targetN.z) + Math.PI;
                      targetN.reactionKind = 'charmed_stagger';
                      targetN.reactionDuration = 1.05;
                      targetN.reactionTimer = 1.05;
                      spawnBurst(targetN.x, targetN.y + 1.85, targetN.z, '#f472b6', 10);
                      spawnDialogue(
                        targetN.x,
                        targetN.y + 2.85,
                        targetN.z,
                        '「フッ、最高の角度で頼むわよ✨📸」',
                        '"Heh, make sure you get my good side ✨📸"',
                        'bg-pink-100 text-rose-950 border-amber-400',
                      );
                    } else {
                      targetN.reactionKind =
                        targetN.mood === 'charmed' ||
                        targetN.mood === 'rendezvous' ||
                        targetN.mood === 'triangle'
                          ? 'charmed_stagger'
                          : 'surprise_jump';
                      targetN.reactionDuration = 0.85;
                      targetN.reactionTimer = 0.85;
                      spawnBurst(targetN.x, targetN.y + 1.75, targetN.z, '#fef08a', 6);
                      if (
                        targetN.spec.role === 'guard' ||
                        targetN.spec.role === 'warden' ||
                        targetN.spec.role === 'inspector_boss'
                      ) {
                        spawnDialogue(
                          targetN.x,
                          targetN.y + 2.85,
                          targetN.z,
                          '「うわっ撮るなっ！顔が真っ赤だろ😳📸」',
                          '"Hey—don’t snap me! I’m blushing 😳📸"',
                          'bg-amber-50 text-stone-950 border-rose-400',
                        );
                      }
                    }
                    dirty.moodsDirty = true;
                  }
                }
              }
              // v9.0 Idea #8: Full Stage Cast Photography Sweep Bonus (+500pt!!)
              const castTotal = npcsRef.current.filter(
                (n) => n.spec.role !== 'clean_bot',
              ).length;
              onCastPhotoProgressChange?.(s.photographedNpcIds.length, castTotal);
              if (
                !s.fullCastSweepAwarded &&
                castTotal >= 2 &&
                s.photographedNpcIds.length >= castTotal
              ) {
                s.fullCastSweepAwarded = true;
                gameAudio.playVictoryFanfare();
                sink.awardScoop(
                  500,
                  `【🏆全キャスト激写コンプリート!!】今夜の全${castTotal}名を完全撮影 +500pt!!`,
                  `[🏆FULL CAST PHOTO SWEEP!!] Photographed all ${castTotal} stars tonight +500pt!!`,
                  'goal',
                  {majorFlash: true, popupSuffix: '🏆全員激写+500!'},
                );
              }
              // v9.0 Idea #2: 3-Stage Environmental Scoop Director Combo (Bell/CO2/Electro -> Multi-Subject Photo = +350pt!!)
              if (s.envTrapSetupTimer > 0 && subjectCount >= 2) {
                s.envTrapSetupTimer = 0;
                gameAudio.playGoldenShotFanfare();
                sink.awardScoop(
                  350,
                  '【🎬完璧なスクープ演出家 +350pt!!】環境ギミック誘導からの複数人同時激写コンボ炸裂!!',
                  '[🎬MASTER SCOOP DIRECTOR +350pt!!] Environmental trap setup into multi-subject photo!!',
                  'goal',
                  {majorFlash: true, popupSuffix: '🎬演出家+350!'},
                );
              }
              if (awardPts >= 25) {
                s.bestShotCount += 1;
                sink.onCareerDelta({totalBestShots: 1});
                sink.onDailyMissionEvent('live_snap');
                sink.awardScoop(
                  awardPts,
                  evalRes.headlineJa,
                  evalRes.headlineEn,
                  'romance',
                  {
                    majorFlash: evalRes.rank === 'S+' || evalRes.rank === 'S',
                    isFoil: evalRes.rank === 'S+',
                    popupSuffix: `📸${evalRes.rank}!`,
                  },
                );
              }
            }
          }
        }
      }
    }

    stepVisualGuideBeams({
      s,
      stage,
      prox,
      targetGuideEnabled,
      isMakingFootstepNoise: moveRes.isMakingFootstepNoise,
      elapsedTime,
      dt,
      stealthRing: stealthRingRef.current,
      soundRipple: soundRippleRef.current,
      soundRippleMat: soundRippleMatRef.current,
      postArrow: postArrowRef.current,
      guideLine: guideLineRef.current,
      guideLineMat: guideLineMatRef.current,
      magnetBeam: magnetBeamRef.current,
      megaphoneCone: megaphoneConeRef.current,
    });
    activeTelemetry.fxCameraMs = performance.now() - tFx0;

    // --- STAGE 9: Throttled HUD Sync & Proximity Label Culling ---
    s.statsSyncAccum += dt;
    if (s.statsSyncAccum >= FEEL_TUNING.hudSyncIntervalSec) {
      s.statsSyncAccum = 0;
      const poppedCnt = s.extinguishers.filter((ex) => ex.popped).length;
      if (
        extinguishersVisual.length !== s.extinguishers.length ||
        poppedCnt !== lastExtPoppedRef.current
      ) {
        lastExtPoppedRef.current = poppedCnt;
        setExtinguishersVisual(s.extinguishers.map((ex) => ({...ex})));
      }
      const bellSig = s.alarmBells
        .map((bl) => `${bl.id}:${bl.ringTimer > 0 ? 1 : 0}:${bl.cooldown <= 0 ? 1 : 0}`)
        .join('|');
      if (bellSig !== lastBellSigRef.current) {
        lastBellSigRef.current = bellSig;
        setAlarmBellsVisual(s.alarmBells.map((bl) => ({...bl})));
      }
      if (
        Boolean(s.goldenFilmRoll) !== Boolean(goldenFilmVisual) ||
        s.goldenFilmRoll?.collected !== goldenFilmVisual?.collected
      ) {
        setGoldenFilmVisual(s.goldenFilmRoll ? {...s.goldenFilmRoll} : null);
      }
      // v8.9 Idea #8: Dojo Interactive Step-by-Step 3D Golden Target Beacon Position!
      if (playMode === 'dojo') {
        const frontTbl = stage.walls.find((w) => w.kind === 'table');
        const firstGuard = npcsRef.current[0];
        const unpopExt = s.extinguishers.find((ex) => !ex.popped);
        if (s.stageScoop <= 0 && !s.inCrawlCover && frontTbl) {
          s.dojoGuidePos = [frontTbl.x, frontTbl.z];
        } else if (s.romanceCount === 0 && firstGuard) {
          s.dojoGuidePos = [firstGuard.x, firstGuard.z];
        } else if (s.bestShotCount === 0 && firstGuard) {
          s.dojoGuidePos = [firstGuard.x, firstGuard.z];
        } else if (s.ambushCount === 0 && unpopExt) {
          s.dojoGuidePos = [unpopExt.x, unpopExt.z];
        } else {
          s.dojoGuidePos = [stage.mailboxPos[0], stage.mailboxPos[1]];
        }
      } else {
        s.dojoGuidePos = null;
      }
      if (s.safeClues !== safeCluesVisual) setSafeCluesVisual(s.safeClues);
      if ((s.chickenPanicTimer > 0) !== chickenPanicVisual) setChickenPanicVisual(s.chickenPanicTimer > 0);
      if ((s.goldenTimeTimer > 0) !== goldenTimeVisual) setGoldenTimeVisual(s.goldenTimeTimer > 0);
      if ((s.cloakTimer > 0) !== cloakActiveVisual) setCloakActiveVisual(s.cloakTimer > 0);
      if ((s.mirrorShieldTimer > 0) !== mirrorShieldVisual) setMirrorShieldVisual(s.mirrorShieldTimer > 0);
      if ((s.hackTimer > 0) !== hackActiveVisual) setHackActiveVisual(s.hackTimer > 0);
      if (prox.isNearPiano !== nearPianoVisual) setNearPianoVisual(prox.isNearPiano);
      if (prox.isNearHorse !== nearHorseVisual) setNearHorseVisual(prox.isNearHorse);
      if (s.conveyorsReversed !== conveyorsReversedVisual) setConveyorsReversedVisual(s.conveyorsReversed);
      if ((s.shutterTimer > 0) !== shutterActiveVisual) setShutterActiveVisual(s.shutterTimer > 0);
      if (steamNow !== steamActiveVisual) setSteamActiveVisual(steamNow);
      if (s.graffitiCollected !== graffitiVisual) setGraffitiVisual(s.graffitiCollected);
      if (s.usedGimmickIds.length !== usedGimmicksVisual.length) {
        setUsedGimmicksVisual([...s.usedGimmickIds]);
      }
      if (s.usedAnimalIds.length !== usedAnimalsVisual.length) {
        setUsedAnimalsVisual([...s.usedAnimalIds]);
      }

      let labelGimmickId: string | null = null;
      let bestGmD = 6.8;
      for (const gm of stage.gimmicks ?? []) {
        if (s.usedGimmickIds.includes(gm.id)) continue;
        const d = Math.hypot(gm.x - s.px, gm.z - s.pz);
        if (d < bestGmD) {
          bestGmD = d;
          labelGimmickId = gm.id;
        }
      }
      if (labelGimmickId !== nearGimmickIdVisual) setNearGimmickIdVisual(labelGimmickId);

      let labelAnimalId: string | null = null;
      let bestAnD = 6.8;
      for (const an of stage.animals ?? []) {
        if (s.usedAnimalIds.includes(an.id)) continue;
        const d = Math.hypot(an.x - s.px, an.z - s.pz);
        if (d < bestAnD) {
          bestAnD = d;
          labelAnimalId = an.id;
        }
      }
      if (labelAnimalId !== nearAnimalIdVisual) setNearAnimalIdVisual(labelAnimalId);

      const nearGrafLbl =
        !s.graffitiCollected &&
        Boolean(stage.graffitiPos) &&
        Math.hypot(
          (stage.graffitiPos?.[0] ?? 999) - s.px,
          (stage.graffitiPos?.[1] ?? 999) - s.pz,
        ) < 7.2;
      if (nearGrafLbl !== nearGraffitiVisual) setNearGraffitiVisual(nearGrafLbl);

      let closestNpcLbl: string | null = null;
      let bestNpcLblD = 6.2;
      for (const n of npcsRef.current) {
        const d = Math.hypot(n.x - s.px, n.z - s.pz);
        if (d < bestNpcLblD) {
          bestNpcLblD = d;
          closestNpcLbl = n.spec.id;
        }
      }
      if (closestNpcLbl !== nearNpcLabelId) setNearNpcLabelId(closestNpcLbl);

      let closestDogLbl: string | null = null;
      let bestDogLblD = 6.2;
      for (const dg of dogsRef.current) {
        const d = Math.hypot(dg.x - s.px, dg.z - s.pz);
        if (d < bestDogLblD) {
          bestDogLblD = d;
          closestDogLbl = dg.spec.id;
        }
      }
      if (closestDogLbl !== nearDogLabelId) setNearDogLabelId(closestDogLbl);

      const nearSw =
        Math.hypot(s.secretSwitchPos[0] - s.px, s.secretSwitchPos[1] - s.pz) < 5.5;
      if (nearSw !== nearSecretSwitchVisual) setNearSecretSwitchVisual(nearSw);

      const nearBrd =
        Math.hypot(s.boardPos[0] - s.px, s.boardPos[1] + 1.2 - s.pz) < 6.8;
      if (nearBrd !== nearBoardVisual) setNearBoardVisual(nearBrd);
      const scoopBucket = Math.floor(s.stageScoop / 100) * 100;
      const alignBucket = s.alignment >= 30 ? 30 : s.alignment <= -30 ? -30 : 0;
      if (
        s.wantedLevel !== boardHudVisual.wanted ||
        scoopBucket !== boardHudVisual.scoop ||
        alignBucket !== boardHudVisual.align
      ) {
        setBoardHudVisual({
          wanted: s.wantedLevel,
          scoop: scoopBucket,
          align: alignBucket,
        });
      }

      // Skip 8Hz map snapshot array allocation unless map is open (on-demand refresh fires on [M] open!)
      if (mapSnapshotRef && (!mapSnapshotRef.current || (mapOpenRef && mapOpenRef.current))) {
        refreshMapSnapshotRef?.current?.();
      }

      onStatsSync(
        buildPrisonStatsSnapshot({
          s,
          stage,
          prox,
          npcs: npcsRef.current,
          dogs: dogsRef.current,
          destinedPair,
          playMode,
          infiniteFloor,
          selectedPartner,
          activeGadget: activeGadgetRef.current,
          activeLetter: activeLetterRef.current,
          isOnIce: moveRes.isOnIce,
          lang: langNow,
        }),
      );
    }

    activeTelemetry.frameMs = performance.now() - frameStart;
  });

  const spawnPosition = useMemo<[number, number, number]>(
    () => [stage.spawnPos[0], 0.01, stage.spawnPos[1]],
    [stage.spawnPos],
  );
  const effectiveAccessoryLoadout = useMemo(
    () =>
      disguiseRankVisual > 0
        ? {...accessoryLoadout, head: 'none' as const}
        : accessoryLoadout,
    [accessoryLoadout, disguiseRankVisual],
  );

  // Keep 3D character, animal & environment animations alive during the Opening Live Prison Showcase!
  const animPaused = isPaused && !isTitleShowcase;

  const activeBg = nightmareMode
    ? '#05060f'
    : lightingTint !== 'default'
      ? TINT_BG_MAP[lightingTint]
      : isBlackoutVisual
        ? '#190b24'
        : goldenTimeVisual
          ? '#2e2007'
          : season === 'sakura'
            ? '#2d122a'
            : season === 'halloween'
              ? '#241108'
              : season === 'christmas'
                ? '#0c2330'
                : season === 'summer'
                  ? '#0b1636'
                  : feverVisual || weather === 'neon'
                    ? '#2b0933'
                    : weather === 'sunset'
                      ? '#3b1c2c'
                      : weather === 'storm'
                        ? '#0f172a'
                        : dawnPhase === 'magichour'
                          ? '#4a2511'
                          : dawnPhase === 'predawn'
                            ? '#2e1635'
                            : stage.themeBg;

  return (
    <group>
      <color attach="background" args={[activeBg]} />
      <fog
        attach="fog"
        args={nightmareMode ? ['#05060f', 7, 17] : [activeBg, 24, 62]}
      />

      <PrisonEnvironment
        stage={stage}
        themeBg={activeBg}
        mailboxUnlocked={mailboxUnlocked}
        isPaused={animPaused}
        showWorldLabels={showWorldLabels}
        usingTouch={usingTouch}
        conveyorsReversed={conveyorsReversedVisual}
        lang={lang}
        nearHideWallId={nearHideWallId}
        activeHideWallId={activeHideWallId}
        isBlackout={isBlackoutVisual}
        breakerReady={breakerReadyVisual}
        nearBreaker={nearBreakerVisual}
        micReady={micReadyVisual}
        isBroadcasting={isBroadcastingVisual}
        nearMic={nearMicVisual}
        safeClues={safeCluesVisual}
        safeCluesNeeded={simRef.current.safeCluesNeeded}
        safeOpened={safeOpenedVisual}
        nearSafe={nearSafeVisual}
        ductReady={ductReadyVisual}
        nearDuctIdx={nearDuctIdxVisual}
        tunnelDigs={tunnelDigsVisual}
        nearTunnel={nearTunnelVisual}
        coffeeBreakActive={coffeeBreakVisual}
        nearEavesdrop={nearEavesdropVisual}
        nearPiano={nearPianoVisual}
        celebrating={celebratingVisual}
        season={season}
        extinguishers={extinguishersVisual}
        alarmBells={alarmBellsVisual}
        goldenFilmRoll={goldenFilmVisual}
      />

      <StageGimmicksLayer
        gimmicks={stage.gimmicks ?? EMPTY_GIMMICKS}
        graffitiPos={stage.graffitiPos}
        graffitiCollected={graffitiVisual}
        cameras={stage.cameras}
        blindSpotGuideOn={blindSpotGuideOn}
        mailboxUnlocked={mailboxUnlocked}
        mailboxPos={stage.mailboxPos}
        arenaHalfSize={stage.arenaHalfSize}
        floorType={stage.floorType}
        lang={lang}
        isPaused={animPaused}
        showLabels={showWorldLabels}
        usingTouch={usingTouch}
        nearGimmickId={nearGimmickIdVisual}
        nearGraffiti={nearGraffitiVisual}
        usedIds={usedGimmicksVisual}
        conveyorsReversed={conveyorsReversedVisual}
        shutterActive={shutterActiveVisual}
        steamActive={steamActiveVisual}
      />

      <StageAnimalsLayer
        animals={stage.animals ?? EMPTY_ANIMALS}
        lang={lang}
        isPaused={animPaused}
        showLabels={showWorldLabels}
        usingTouch={usingTouch}
        nearAnimalId={nearAnimalIdVisual}
        usedIds={usedAnimalsVisual}
      />

      {/* P1 Multi-Room & Multi-Story 3D Dungeon Architecture: Enclosed Security Control Room, Corridor Wings, 2F Catwalks, Stairs, Doors, Keycards & Shutters! */}
      <DungeonArchitecture3D
        arch={dungeonArch}
        openDoorIds={archVisualState.openDoorIds}
        unlockedDoorIds={archVisualState.unlockedDoorIds}
        collectedKeyIds={archVisualState.collectedKeyIds}
        closedShutterIds={archVisualState.closedShutterIds}
        controlRoomOverridden={archVisualState.controlRoomOverridden}
        hasDirectorBadge={disguiseRankVisual === 2}
        nearDoorId={nearDoorIdVisual}
        nearShutterId={nearShutterIdVisual}
        nearControlTerminal={nearTerminalVisual}
        hangingSignDropped={hangingSignDroppedVisual}
        nearSignLatch={nearSignLatchVisual}
        nearZiplineEnd={nearZiplineEndVisual}
        showLabels={showWorldLabels && !viewfinderActive}
        usingTouch={usingTouch}
        lang={lang}
        isPaused={animPaused}
      />

      {/* P1 Live In-World 3D Scoop Bulletin Board & Dynamic Wanted Poster (reflects real [P] shots!) */}
      <ScoopBulletinBoard
        position={simRef.current.boardPos}
        photos={capturedPhotos}
        wantedLevel={boardHudVisual.wanted}
        stageScoop={boardHudVisual.scoop}
        alignment={boardHudVisual.align}
        lang={lang}
        showLabel={showWorldLabels && nearBoardVisual}
        isPaused={animPaused}
      />

      {showWorldLabels && activeHidePos && (
        <Html position={activeHidePos} center zIndexRange={[10, 0]}>
          <div className="px-2.5 py-0.5 rounded-full bg-cyan-950/95 border border-cyan-300 text-cyan-100 text-[11px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none">
            {getText(lang).hidingWorldBadge}
          </div>
        </Html>
      )}

      {showWorldLabels &&
        popups.map((p) => (
          <Html key={p.id} position={[p.x, p.y, p.z]} center zIndexRange={[10, 0]}>
            <div
              className={`px-2 py-0.5 rounded-full border text-xs font-black whitespace-nowrap shadow-lg pointer-events-none select-none animate-bounce ${p.colorClass}`}>
              {p.text}
            </div>
          </Html>
        ))}

      {showWorldLabels &&
        speechBubbles.map((sb) => (
          <Html key={sb.id} position={[sb.x, sb.y, sb.z]} center zIndexRange={[10, 0]}>
            <div
              className={`px-2.5 py-1 rounded-2xl border-2 text-[11px] font-black whitespace-nowrap shadow-xl pointer-events-none select-none ${sb.colorClass}`}>
              {sb.text}
            </div>
          </Html>
        ))}

      <mesh ref={soundRippleRef} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.85, 1.0, 28]} />
        <meshBasicMaterial ref={soundRippleMatRef} color="#fbbf24" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh ref={guideLineRef} visible={false}>
        <boxGeometry args={[0.042, 0.016, 1]} />
        <meshBasicMaterial ref={guideLineMatRef} color="#f472b6" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <mesh ref={magnetBeamRef} visible={false}>
        <boxGeometry args={[0.18, 0.14, 1]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
      </mesh>
      <mesh ref={megaphoneConeRef} visible={false} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[3.4, 7.2, 16, 1, true]} />
        <meshBasicMaterial color="#f472b6" transparent opacity={0.42} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>

      <group ref={mascotCatRef} position={[simRef.current.catX, 0, simRef.current.catZ]}>
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.42, 16]} />
          <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <AnimalCharacter type="cat" color="#fb923c" state="walk" size={0.92} isPaused={animPaused} />
        {showWorldLabels && nearCatVisual && (
          <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
            <div className="px-1.5 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-pink-400 text-stone-950 border-white animate-bounce">
              {lang === 'en'
                ? usingTouch
                  ? '🐱 PET MIKE (+25%!)'
                  : '[E] 🐱 PET MIKE (+25%!)'
                : usingTouch
                  ? '🐱 ミケをなでる(+25%!)'
                  : '[E] 🐱 ミケをなでる(+25%!)'}
            </div>
          </Html>
        )}
      </group>

      <group ref={chickenRef} position={[simRef.current.chickenX, 0, simRef.current.chickenZ]}>
        <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.38, 16]} />
          <meshBasicMaterial color="#020617" transparent opacity={0.34} depthWrite={false} />
        </mesh>
        <AnimalCharacter type="chicken" color="#fef3c7" state={chickenPanicVisual ? 'run' : 'walk'} size={0.95} isPaused={animPaused} />
        {showWorldLabels && chickenPanicVisual && (
          <Html position={[0, 1.35, 0]} center zIndexRange={[10, 0]}>
            <div className="px-1.5 py-0.5 rounded-full border text-[9px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-red-500 text-white border-yellow-200 animate-bounce">
              {lang === 'en' ? '🐔 PANIC STAMPEDE!!' : '🐔 コケッコ大爆走!!'}
            </div>
          </Html>
        )}
      </group>

      {stage.hasRoyalHorse && (
        <group ref={horseRef} position={[simRef.current.horseX, 0, simRef.current.horseZ]}>
          <mesh position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.85, 20]} />
            <meshBasicMaterial color="#020617" transparent opacity={0.36} depthWrite={false} />
          </mesh>
          <AnimalCharacter type="horse" color="#f8fafc" state="walk" size={1.08} isPaused={animPaused} />
          {showWorldLabels && nearHorseVisual && (
            <Html position={[0, 2.05, 0]} center zIndexRange={[10, 0]}>
              <div className="px-1.5 py-0.5 rounded-full border text-[10px] font-black whitespace-nowrap shadow pointer-events-none select-none bg-amber-400 text-stone-950 border-white animate-bounce">
                {lang === 'en'
                  ? usingTouch
                    ? '🐴 PET PRINCE (+SPEED!)'
                    : '[E] 🐴 PET PRINCE (+SPEED!)'
                  : usingTouch
                    ? '🐴 名馬プリンス(超加速!)'
                    : '[E] 🐴 名馬プリンス(超加速!)'}
              </div>
            </Html>
          )}
        </group>
      )}

      <SecretSwitchPad
        position={simRef.current.secretSwitchPos}
        open={secretGateOpenVisual}
        showWorldLabels={showWorldLabels && (nearSecretSwitchVisual || secretGateOpenVisual)}
        isPaused={animPaused}
        lang={lang}
      />

      <PressDroneSupplyMesh
        drop={droneDropVisual}
        droneGroupRef={droneGroupRef}
        crateGroupRef={crateGroupRef}
        showWorldLabels={showWorldLabels}
        isPaused={animPaused}
        lang={lang}
      />

      <group ref={postArrowRef} visible={false}>
        <mesh position={[0, 0, -1.55]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.32, 0.72, 4]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0, 0, -1.02]}>
          <boxGeometry args={[0.16, 0.08, 0.42]} />
          <meshStandardMaterial color="#6ee7b7" emissive="#10b981" emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* Player Physics Rig — Dynamic Standing vs. Low-Crawl Collider (gravityScale=0 so our unified 3D gravity/stairs/2F elevation solver has ZERO Rapier vertical jitter!) */}
      <RigidBody
        ref={playerBodyRef}
        colliders={false}
        mass={1}
        gravityScale={0}
        type="dynamic"
        position={spawnPosition}
        linearDamping={0}
        lockRotations>
        {isSneakingVisual ? (
          <CapsuleCollider
            key="crouch_col"
            args={[0.14, 0.34]}
            position={[0, 0.48, 0]}
            friction={0}
          />
        ) : (
          <CapsuleCollider
            key="stand_col"
            args={[0.45, 0.34]}
            position={[0, 0.79, 0]}
            friction={0}
          />
        )}
        <group ref={playerVisualRef}>
          {showWorldLabels && crawlCoverKindVisual !== 'none' && (
            <Html position={[0, 1.38, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2 py-0.5 rounded-full bg-cyan-950/95 border border-cyan-300 text-cyan-100 text-[10px] font-black whitespace-nowrap shadow-lg pointer-events-none select-none">
                {crawlCoverKindVisual === 'crawl_duct'
                  ? lang === 'en'
                    ? '🕳️ VENT CRAWL (HIDDEN)'
                    : '🕳️ ダクト潜行中（完全隠密）'
                  : lang === 'en'
                    ? '🪑 UNDER COVER (HIDDEN)'
                    : '🪑 机の下に潜伏中（完全隠密）'}
              </div>
            </Html>
          )}
          {inBoxVisual ? (
            <group>
              <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.3, 1.3]} />
                <meshBasicMaterial color="#020617" transparent opacity={0.38} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.08, 1.14, 1.08]} />
                <meshStandardMaterial
                  map={cardboardTex ?? undefined}
                  color={cardboardTex ? '#ffffff' : '#b47b44'}
                  roughness={0.88}
                />
              </mesh>
              {/* Folded Top Cardboard Flaps & Packing Tape Strip */}
              <mesh position={[-0.27, 1.28, 0]} rotation={[0, 0, 0.05]}>
                <boxGeometry args={[0.53, 0.025, 1.08]} />
                <meshStandardMaterial color="#a6723e" roughness={0.9} />
              </mesh>
              <mesh position={[0.27, 1.28, 0]} rotation={[0, 0, -0.05]}>
                <boxGeometry args={[0.53, 0.025, 1.08]} />
                <meshStandardMaterial color="#b9834c" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.298, 0]}>
                <boxGeometry args={[0.16, 0.015, 1.1]} />
                <meshStandardMaterial color="#fde68a" roughness={0.55} />
              </mesh>
              {/* Peeking Eye Slit (-Z) */}
              <mesh position={[0, 0.92, -0.545]}>
                <boxGeometry args={[0.44, 0.11, 0.02]} />
                <meshStandardMaterial color="#09090b" />
              </mesh>
            </group>
          ) : (
            <HumanoidCharacter
              lodDetail={lightweight3d ? 'npc' : 'full'}
              castShadow={!lightweight3d}
              isPaused={animPaused}
              state={isTitleShowcase ? 'walk' : playerAnim}
              toolType={hasBatonVisual ? 'sword' : 'none'}
              heldProp={
                (hasBatonVisual
                  ? 'baton'
                  : activeGadget === 'rose'
                    ? 'rose'
                    : activeGadget === 'banana'
                      ? 'banana'
                      : activeGadget === 'megaphone'
                        ? 'megaphone'
                        : activeGadget === 'smoke'
                          ? 'smoke'
                          : activeGadget === 'firecracker'
                            ? 'firecracker'
                            : activeGadget === 'snack'
                              ? 'snack'
                              : loveHandFlashVisual ||
                                  snipeArcVisual ||
                                  handItemMode === 'letter' ||
                                  activeLetter !== 'love'
                                ? activeLetter
                                : 'camera') as HeldPropId
              }
              firstPersonMode={
                cameraPreset === 'first_person' && defeatKindVisual === 'none'
              }
              damageTier={damageTierVisual}
              defeatKind={defeatKindVisual}
              locomotionRef={playerLocomotionRef}
              windGust={windGustVisual ? 1.15 : weather === 'storm' ? 0.45 : 0}
              bodyType={
                disguiseRankVisual === 2 ? 'feminine' : playerBodyType
              }
              cosplay={playerCosplay}
              characterStyle={
                disguiseRankVisual === 2
                  ? 'director'
                  : disguiseRankVisual === 1
                    ? 'guard'
                    : playerBodyType !== 'feminine' &&
                        (playerCosplay === 'phantom_gala' ||
                          comedyDisguiseVisual === 'noble' ||
                          outfit === 'legend_paparazzi')
                      ? 'suit'
                      : 'player'
              }
              eyewear={
                disguiseRankVisual === 0 &&
                playerBodyType !== 'feminine' &&
                (playerCosplay === 'phantom_gala' ||
                  comedyDisguiseVisual === 'noble' ||
                  outfit === 'legend_paparazzi')
                  ? 'sunglasses'
                  : 'none'
              }
              headgear={
                disguiseRankVisual === 2
                  ? 'director_cap'
                  : disguiseRankVisual === 1
                    ? 'guard_cap'
                    : comedyDisguiseVisual === 'chef'
                      ? 'chef_toque'
                      : comedyDisguiseVisual === 'noble'
                        ? playerBodyType === 'feminine'
                          ? 'tiara'
                          : 'top_hat'
                        : playerCosplay === 'idol_stage'
                          ? 'tiara'
                          : playerCosplay === 'starlight_leotard'
                            ? 'floral_crown'
                            : 'none'
              }
              expression={
                defeatKindVisual === 'angel'
                  ? 'happy'
                  : defeatKindVisual !== 'none' || isHurtVisual
                    ? 'stunned'
                    : celebratingVisual || (viewfinderActive && selfieMode)
                      ? 'happy'
                    : playerAnim === 'action'
                      ? 'happy'
                      : isSneakingVisual
                        ? 'sneak'
                        : 'normal'
              }
              hairStyle={
                disguiseRankVisual === 2
                  ? 'glam_updo'
                  : playerBodyType === 'feminine'
                    ? playerCosplay === 'idol_stage'
                      ? 'twin_tails'
                      : playerCosplay === 'starlight_leotard'
                        ? 'braid_crown'
                        : playerCosplay === 'phantom_gala'
                          ? 'hime_cut'
                          : 'wavy_half_up'
                    : undefined
              }
              hairColor={
                disguiseRankVisual === 2
                  ? '#be123c'
                  : playerBodyType === 'feminine'
                    ? playerCosplay === 'idol_stage'
                      ? '#f472b6'
                      : playerCosplay === 'starlight_leotard'
                        ? '#f59e0b'
                        : '#e11d48'
                    : '#1e1b2e'
              }
              skinColor={
                playerBodyType === 'feminine' || disguiseRankVisual === 2
                  ? '#ffe8d8'
                  : '#fde0c3'
              }
              clothesColor={
                disguiseRankVisual === 2
                  ? '#f8fafc'
                  : disguiseRankVisual === 1
                    ? '#2563eb'
                    : playerBaseClothes
              }
              pantsColor={
                disguiseRankVisual === 2
                  ? '#881337'
                  : disguiseRankVisual === 1
                    ? '#0f172a'
                    : playerBasePants
              }
            />
          )}
          <group ref={playerAccessoryRigRef} visible={cameraPreset !== 'first_person'}>
          {!inBoxVisual && (
            <PlayerAccessories3D
              loadout={effectiveAccessoryLoadout}
              fallbackSingle={accessory}
            />
          )}
          {cloakActiveVisual && (
            <mesh position={[0, 1.05, 0]}>
              <capsuleGeometry args={[0.45, 0.95, 6, 12]} />
              <meshBasicMaterial color="#818cf8" transparent opacity={0.34} depthWrite={false} />
            </mesh>
          )}
          {mirrorShieldVisual && (
            <mesh position={[0, 1.1, 0]}>
              <sphereGeometry args={[0.92, 16, 14]} />
              <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.85} transparent opacity={0.28} depthWrite={false} />
            </mesh>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'ninja' && (
            <mesh position={[0, 1.85, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.14, 12]} />
              <meshStandardMaterial color="#18181b" />
            </mesh>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'noble' && (
            <mesh position={[0, 2.1, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.34, 14]} />
              <meshStandardMaterial color="#581c87" />
            </mesh>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'astronaut' && (
            <mesh position={[0, 1.86, 0]}>
              <sphereGeometry args={[0.34, 14, 12]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#38bdf8" emissiveIntensity={0.4} transparent opacity={0.55} />
            </mesh>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'mascot' && (
            <group position={[0, 2.08, 0]}>
              <mesh position={[-0.18, 0.1, 0]}>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshStandardMaterial color="#d97706" />
              </mesh>
              <mesh position={[0.18, 0.1, 0]}>
                <sphereGeometry args={[0.12, 8, 8]} />
                <meshStandardMaterial color="#d97706" />
              </mesh>
            </group>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'chef' && (
            <group position={[0, 2.15, 0]}>
              <mesh>
                <cylinderGeometry args={[0.24, 0.2, 0.28, 12]} />
                <meshStandardMaterial color="#ffffff" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.18, 0]}>
                <sphereGeometry args={[0.26, 10, 10]} />
                <meshStandardMaterial color="#ffffff" roughness={0.6} />
              </mesh>
            </group>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'doctor' && (
            <group position={[0, 1.98, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.24, 0.025, 8, 20]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0, 0.05, -0.25]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.03, 12]} />
                <meshStandardMaterial color="#e2e8f0" emissive="#38bdf8" emissiveIntensity={0.65} metalness={0.9} />
              </mesh>
            </group>
          )}
          {!inBoxVisual && comedyDisguiseVisual === 'janitor' && (
            <group position={[0, 2.02, 0]}>
              <mesh>
                <cylinderGeometry args={[0.24, 0.23, 0.13, 12]} />
                <meshStandardMaterial color="#0d9488" roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.04, -0.22]}>
                <boxGeometry args={[0.3, 0.04, 0.18]} />
                <meshStandardMaterial color="#134e4a" />
              </mesh>
            </group>
          )}
          {outfit === 'legend_paparazzi' && (
            <group position={[0, 1.26, -0.27]}>
              <DetailedPressCamera
                bodyColor="#18181b"
                topPlateColor="#eab308"
                accentRingColor="#facc15"
                lensGlassColor="#38bdf8"
                scale={1.15}
              />
            </group>
          )}
          </group>
          {/* Permanently mounted player flashlight PointLight (intensity 0 when off -> ZERO shader recompile freeze when flipping Breaker!) */}
          <pointLight
            color={nightmareMode ? '#fef08a' : '#f9a8d4'}
            intensity={nightmareMode ? 8.0 : isBlackoutVisual ? 4.2 : 0}
            distance={9}
            decay={1.8}
            position={[0.85, 2.75, -2.1]}
            castShadow={false}
          />
          {/* Subtle stealth-status foot ring (hidden during normal standing play so no hitbox ring shows!) */}
          <mesh
            ref={stealthRingRef}
            visible={isSneakingVisual || disguiseRankVisual > 0}
            position={[0, 0.04, 0]}
            rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.54, 0.61, 28]} />
            <meshBasicMaterial
              color={
                isSneakingVisual
                  ? '#38bdf8'
                  : disguiseRankVisual === 2
                    ? '#fef08a'
                    : '#facc15'
              }
              transparent
              opacity={0.55}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      </RigidBody>

      {stage.npcs.map((spec, idx) => {
        const runtimeN = npcsRef.current[idx];
        const curMood = npcMoods[spec.id] ?? 'patrol';
        const isFluttering = (runtimeN?.skirtFlutterTimer ?? 0) > 0;
        const isHatOff = Boolean(runtimeN?.hatDetached);
        const isStaggered = (runtimeN?.hitStaggerTimer ?? 0) > 0;
        const activeReaction =
          runtimeN && runtimeN.reactionTimer > 0 && runtimeN.reactionKind !== 'none'
            ? runtimeN.reactionKind
            : curMood === 'charmed'
              ? 'charmed_stagger'
              : 'none';
        const curKoHp = runtimeN?.koHp ?? 2;
        const maxKoHp = runtimeN?.maxKoHp ?? 2;
        const showNpcLbl =
          !runtimeN?.hiddenInLocker &&
          showWorldLabels &&
          !viewfinderActive &&
          (activeReaction === 'peek_search' ||
            isFluttering ||
            isStaggered ||
            curKoHp < maxKoHp ||
            targetNpcId === spec.id ||
            curMood !== 'patrol' ||
            nearNpcLabelId === spec.id);
        return (
          <NpcVisual
            key={spec.id}
            spec={spec}
            trait={runtimeN?.trait ?? null}
            mood={curMood}
            skirtFlutter={isFluttering}
            windGust={windGustVisual ? 1.15 : weather === 'storm' ? 0.45 : 0}
            hatDetached={isHatOff}
            galaDance={simRef.current.galaFiestaTimer > 0}
            hitStagger={isStaggered}
            reactionKind={activeReaction}
            koHp={curKoHp}
            maxKoHp={maxKoHp}
            lang={lang}
            showWorldLabels={showNpcLbl}
            usingTouch={usingTouch}
            isTargetable={targetNpcId === spec.id}
            isBlackout={isBlackoutVisual || nightmareMode}
            isPaused={animPaused}
            gazeTargetRef={playerGazePosRef}
            registerRefs={registerNpcRefs}
          />
        );
      })}

      {stage.cameras.map((spec) => (
        <SecurityCameraVisual
          key={spec.id}
          spec={spec}
          isBlackout={
            isBlackoutVisual ||
            hackActiveVisual ||
            archVisualState.controlRoomOverridden
          }
          registerRefs={registerCameraRefs}
        />
      ))}

      {stage.dogs.map((spec) => {
        const dMood = dogMoods[spec.id] ?? 'patrol';
        return (
          <GuardDogVisual
            key={spec.id}
            spec={spec}
            mood={dMood}
            lang={lang}
            showWorldLabels={
              showWorldLabels && (dMood !== 'patrol' || nearDogLabelId === spec.id)
            }
            isPaused={animPaused}
            registerRefs={registerDogRefs}
          />
        );
      })}

      {pickupsState.map((pk) => (
        <PickupMesh key={pk.id} pickup={pk} isPaused={animPaused} />
      ))}
      {luresVisual.map((lr) => (
        <LureMesh key={lr.id} lure={lr} isPaused={isPaused} />
      ))}
      {bananaTrapsVisual.map((bt) => (
        <BananaTrapMesh key={bt.id} trap={bt} isPaused={isPaused} />
      ))}
      <MealCartVisual cartGroupRef={cartGroupRef} initialPos={stage.cartPos} showWorldLabels={false} lang={lang} />
      <FloorCardboardBox
        position={boxPosVisual}
        near={nearBoxVisual}
        visible={!inBoxVisual}
        showWorldLabels={showWorldLabels && nearBoxVisual}
        usingTouch={usingTouch}
        lang={lang}
      />
      {holosVisual.map((hl) => (
        <HoloProjectorMesh key={hl.id} holo={hl} showWorldLabels={showWorldLabels} isPaused={isPaused} lang={lang} />
      ))}
      {decoysVisual.map((dc) => (
        <DecoyMannequinMesh key={dc.id} decoy={dc} showWorldLabels={showWorldLabels} lang={lang} />
      ))}
      {waxPoolsVisual.map((wx) => (
        <WaxPoolMesh key={wx.id} wax={wx} isPaused={isPaused} />
      ))}
      {smokeCloudsVisual.map((sc) => (
        <SmokeCloudMesh key={sc.id} cloud={sc} isPaused={isPaused} />
      ))}
      {bubbleZonesVisual.map((bz) => (
        <BubbleZoneMesh key={bz.id} zone={bz} isPaused={isPaused} />
      ))}
      {whoopeesVisual.map((wh) => (
        <WhoopeeTrapMesh key={wh.id} trap={wh} />
      ))}
      {discoBallsVisual.map((db) => (
        <DiscoBallMesh key={db.id} ball={db} isPaused={isPaused} />
      ))}
      {firecrackersVisual.map((fc) => (
        <FirecrackerMesh key={fc.id} cracker={fc} isPaused={isPaused} />
      ))}
      {paperPlanesVisual.map((pl) => (
        <PaperPlaneMesh key={pl.id} plane={pl} registerPlaneRef={registerPlaneRef} />
      ))}
      {(stage.lasers ?? EMPTY_LASERS).map((las) => (
        <LaserGateVisual
          key={las.id}
          spec={las}
          isBlackout={
            isBlackoutVisual ||
            secretGateOpenVisual ||
            hackActiveVisual ||
            archVisualState.controlRoomOverridden
          }
          isPaused={animPaused}
        />
      ))}

      <instancedMesh ref={particleMeshRef} args={[undefined, undefined, FEEL_TUNING.particlePoolSize]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>

      <FlyingPropsLayer
        propsList={flyingPropsVisual}
        registerRef={registerFlyingPropRef}
      />

      {/* Milestone 4 + Commercial Polish #4: Atmospheric Motes, Acoustic Rings, 3D Lock-On & Cutscene Spotlights */}
      <StealthFieldIndicators
        simRef={simRef}
        isPaused={animPaused}
        floorType={stage.floorType}
        weather={weather}
        arenaHalfSize={stage.arenaHalfSize}
        mailboxPos={stage.mailboxPos}
        lowGraphics={lightweight3d}
      />

      {/* Debug wireframes & hitbox circles ONLY appear when user explicitly toggles Debug Rays ON! */}
      <ActionGymDebugLayer
        visible={showVisionRays}
        isGymMode={playMode === 'action_gym'}
        showLabels={showWorldLabels}
        lang={lang}
        simRef={simRef}
        telemetryRef={activeTelemetryRef}
      />
    </group>
  );
});

let cachedWebGlAvailable: boolean | null = null;
function canCreateWebGLContext(): boolean {
  if (cachedWebGlAvailable !== null) return cachedWebGlAvailable;
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) {
      cachedWebGlAvailable = false;
      return false;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    cachedWebGlAvailable = true;
    return true;
  } catch {
    cachedWebGlAvailable = false;
    return false;
  }
}

/** Triggers a single on-demand repaint while paused/in-title whenever visual props or viewport change! */
function DemandInvalidator({signal}: {signal: string}) {
  const {invalidate, size} = useThree();
  useEffect(() => {
    invalidate();
  }, [invalidate, signal, size.width, size.height]);
  return null;
}

function WebGlUnavailableFallback() {
  return (
    <div
      role="alert"
      className="w-full h-full flex items-center justify-center bg-zinc-950 text-zinc-300 p-6 text-center text-sm">
      3D Graphics Unavailable / 3Dグラフィックスが利用できません。
    </div>
  );
}

const WEBGL_CONTEXT_ERROR_RE = /webgl2? context/i;

class CanvasErrorBoundary extends Component<
  {readonly children: React.ReactNode},
  {readonly error: Error | null}
> {
  state: {readonly error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error): void {
    if (WEBGL_CONTEXT_ERROR_RE.test(error?.message ?? '')) {
      console.error(error);
    }
  }

  render() {
    const {error} = this.state;
    if (error) {
      if (!WEBGL_CONTEXT_ERROR_RE.test(error.message ?? '')) throw error;
      return <WebGlUnavailableFallback />;
    }
    return this.props.children;
  }
}

const INITIAL_CAMERA = {
  fov: getConfig('fov'),
  near: 0.1,
  far: 200,
  position: [
    getConfig('cameraX'),
    getConfig('cameraY'),
    getConfig('cameraZ'),
  ] as [number, number, number],
};

export const Game = React.memo(function Game(
  props: Omit<
    SceneProps,
    'inputRef' | 'onBlackoutVisualChange' | 'onFeverVisualChange' | 'usingTouch' | 'balancedLoadout'
  > & {
    runKey?: number;
    exitChat?: (payload: Record<string, unknown>) => Promise<void>;
    externalInputRef?: MutableRefObject<InputSnapshot>;
    lowGraphicsMode: boolean;
    ecoMode: boolean;
    usingTouch?: boolean;
    balancedLoadout?: boolean;
  },
) {
  const {
    runKey = 0,
    externalInputRef,
    lowGraphicsMode,
    ecoMode,
    isPaused,
    isTitleShowcase = false,
    weather,
    nightmareMode,
    usingTouch = false,
    balancedLoadout = false,
    ...sceneRest
  } = props;
  const demandSignal = `${runKey}|${isPaused ? 1 : 0}|${sceneRest.gameLevel}|${sceneRest.playMode}|${sceneRest.outfit}|${sceneRest.palette}|${sceneRest.playerBodyType ?? ''}|${sceneRest.playerCosplay ?? ''}|${sceneRest.accessory}|${weather}|${sceneRest.season}|${sceneRest.lightingTint}|${nightmareMode ? 1 : 0}|${lowGraphicsMode ? 1 : 0}|${ecoMode ? 1 : 0}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useInput(containerRef, {enabled: true, externalInputRef});
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);
  const [isBlackout, setIsBlackout] = useState(false);
  const [isFever, setIsFever] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    lastTime: number;
  }>({active: false, pointerId: -1, lastX: 0, lastY: 0, lastTime: 0});
  const orbitVelRef = useRef<{yaw: number; pitch: number}>({yaw: 0, pitch: 0});
  const activeTouchesRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const pinchDistRef = useRef<number>(0);

  const createGlRenderer = useCallback((defaultProps: Record<string, unknown>) => {
    try {
      const useAa = !ecoMode && !lowGraphicsMode && !usingTouch;
      const context =
        !defaultProps.context && defaultProps.canvas instanceof HTMLCanvasElement
          ? (defaultProps.canvas.getContext('webgl2', {
              alpha: false,
              antialias: useAa,
              powerPreference: 'high-performance',
              preserveDrawingBuffer: false,
            }) ?? undefined)
          : undefined;
      const renderer = new THREE.WebGLRenderer({
        ...defaultProps,
        ...(context ? {context} : {}),
        alpha: false,
        antialias: useAa,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
      renderer.autoClear = true;
      renderer.autoClearColor = true;
      renderer.autoClearDepth = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;
      return renderer;
    } catch (err) {
      console.error(err);
      setWebGlAvailable(false);
      return new Promise<never>(() => {}) as unknown as THREE.WebGLRenderer;
    }
  }, [ecoMode, lowGraphicsMode, usingTouch]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full canvas-wrapper"
      onWheel={(e) => {
        if (isPaused) return;
        if (sceneRest.viewfinderActive && sceneRest.viewfinderZoomRef) {
          const zDelta = e.deltaY > 0 ? -0.2 : 0.2;
          const nextZ = THREE.MathUtils.clamp(
            Number((sceneRest.viewfinderZoomRef.current + zDelta).toFixed(2)),
            1.0,
            3.2,
          );
          sceneRest.viewfinderZoomRef.current = nextZ;
          sceneRest.onViewfinderZoomChange?.(nextZ);
          return;
        }
        const delta = e.deltaY > 0 ? 0.1 : -0.1;
        sceneRest.cameraZoomRef.current = THREE.MathUtils.clamp(
          sceneRest.cameraZoomRef.current + delta,
          0.32,
          1.85,
        );
      }}
      onContextMenu={(e) => {
        // Enable native PC right-click drag free-look without browser context menu popup!
        e.preventDefault();
      }}
      onDoubleClick={() => {
        if (isPaused || !sceneRest.cameraRecenterRequestRef) return;
        // Camera Cycle 2: Quick double-click recenter behind player!
        orbitVelRef.current.yaw = 0;
        orbitVelRef.current.pitch = 0;
        sceneRest.cameraRecenterRequestRef.current += 1;
      }}
      onPointerDown={(e) => {
        if (isPaused) return;
        // Blur any focused HUD button so Space/WASD always go straight to gameplay!
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement.tagName === 'BUTTON'
        ) {
          document.activeElement.blur();
        }
        if (e.pointerType === 'touch') {
          activeTouchesRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
          if (activeTouchesRef.current.size === 2) {
            const pts = Array.from(activeTouchesRef.current.values());
            pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            dragStateRef.current.active = false;
            return;
          }
        }
        // Allow Left-drag, Right-drag, Middle-drag, or single-finger touch drag to orbit 360° smoothly!
        if (e.button === 0 || e.button === 1 || e.button === 2 || e.pointerType === 'touch') {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic pointer events
          }
          orbitVelRef.current.yaw = 0;
          orbitVelRef.current.pitch = 0;
          dragStateRef.current = {
            active: true,
            pointerId: e.pointerId,
            lastX: e.clientX,
            lastY: e.clientY,
            lastTime: performance.now(),
          };
        }
      }}
      onPointerMove={(e) => {
        if (isPaused) return;
        // Camera Cycle 2: Two-Finger Pinch-to-Zoom (works on both normal cam & [P] optical telephoto lens!)
        if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
          activeTouchesRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
          if (activeTouchesRef.current.size === 2) {
            const pts = Array.from(activeTouchesRef.current.values());
            const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
            const prevDist = pinchDistRef.current;
            pinchDistRef.current = curDist;
            if (prevDist > 12) {
              const delta = curDist - prevDist;
              if (sceneRest.viewfinderActive && sceneRest.viewfinderZoomRef) {
                const nextZ = THREE.MathUtils.clamp(
                  Number((sceneRest.viewfinderZoomRef.current + delta * 0.0085).toFixed(2)),
                  1.0,
                  3.2,
                );
                sceneRest.viewfinderZoomRef.current = nextZ;
                sceneRest.onViewfinderZoomChange?.(nextZ);
              } else {
                sceneRest.cameraZoomRef.current = THREE.MathUtils.clamp(
                  sceneRest.cameraZoomRef.current - delta * 0.0042,
                  0.32,
                  1.85,
                );
              }
            }
            return;
          }
        }
        const dr = dragStateRef.current;
        if (!dr.active || dr.pointerId !== e.pointerId) return;
        const now = performance.now();
        const dtMs = Math.max(8, Math.min(60, now - dr.lastTime));
        const dx = e.clientX - dr.lastX;
        const dy = e.clientY - dr.lastY;
        dr.lastX = e.clientX;
        dr.lastY = e.clientY;
        dr.lastTime = now;
        const vfScale =
          sceneRest.viewfinderActive && sceneRest.viewfinderZoomRef
            ? 1 / Math.max(1, sceneRest.viewfinderZoomRef.current * 0.85)
            : 1.0;
        const dYaw = -dx * 0.0078 * vfScale;
        const dPitch = dy * 0.0056 * vfScale;
        sceneRest.cameraOrbitYawRef.current += dYaw;
        sceneRest.cameraOrbitPitchRef.current = THREE.MathUtils.clamp(
          sceneRest.cameraOrbitPitchRef.current + dPitch,
          -0.55,
          0.78,
        );
        // Track smoothed flick velocity for buttery inertia on pointer release!
        const dtSec = dtMs / 1000;
        orbitVelRef.current.yaw = THREE.MathUtils.clamp(
          orbitVelRef.current.yaw * 0.45 + (dYaw / dtSec) * 0.55,
          -8.5,
          8.5,
        );
        orbitVelRef.current.pitch = THREE.MathUtils.clamp(
          orbitVelRef.current.pitch * 0.45 + (dPitch / dtSec) * 0.55,
          -4.5,
          4.5,
        );
      }}
      onPointerUp={(e) => {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        activeTouchesRef.current.delete(e.pointerId);
        if (activeTouchesRef.current.size < 2) pinchDistRef.current = 0;
        if (dragStateRef.current.pointerId === e.pointerId) {
          if (performance.now() - dragStateRef.current.lastTime > 90) {
            orbitVelRef.current.yaw = 0;
            orbitVelRef.current.pitch = 0;
          }
          dragStateRef.current.active = false;
        }
      }}
      onPointerCancel={(e) => {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        activeTouchesRef.current.delete(e.pointerId);
        pinchDistRef.current = 0;
        dragStateRef.current.active = false;
        orbitVelRef.current.yaw = 0;
        orbitVelRef.current.pitch = 0;
      }}>
      {webGlAvailable ? (
        <CanvasErrorBoundary>
          <Canvas
            frameloop={isPaused && !isTitleShowcase ? 'demand' : 'always'}
            shadows={lowGraphicsMode || ecoMode ? false : 'percentage'}
            dpr={ecoMode ? 0.72 : lowGraphicsMode ? 0.85 : 1}
            camera={INITIAL_CAMERA}
            gl={createGlRenderer}
            className="w-full h-full block">
            <DemandInvalidator signal={demandSignal} />
            <Suspense fallback={null}>
              <ambientLight
                color={
                  isBlackout
                    ? '#701a75'
                    : isFever || weather === 'neon'
                      ? '#a21caf'
                      : weather === 'sunset'
                        ? '#ea580c'
                        : weather === 'storm'
                          ? '#334155'
                          : getConfig('ambientColor')
                }
                intensity={
                  nightmareMode
                    ? getConfig('ambientIntensity') * 0.45
                    : getConfig('ambientIntensity')
                }
              />
              <SunLight
                isBlackout={
                  nightmareMode || isBlackout || isFever || weather === 'neon'
                }
                castShadow={!lowGraphicsMode && !ecoMode}
                highResShadow={!lowGraphicsMode && !ecoMode && !usingTouch}
              />
              <hemisphereLight
                color={
                  isBlackout
                    ? '#c084fc'
                    : isFever || weather === 'neon'
                      ? '#f472b6'
                      : weather === 'sunset'
                        ? '#fb923c'
                        : weather === 'storm'
                          ? '#64748b'
                          : getConfig('hemiSkyColor')
                }
                groundColor={
                  isBlackout
                    ? '#3b0764'
                    : isFever || weather === 'neon'
                      ? '#854d0e'
                      : weather === 'sunset'
                        ? '#581c87'
                        : getConfig('hemiGroundColor')
                }
                intensity={getConfig('hemiIntensity')}
              />

              <Physics
                key={runKey}
                gravity={[0, getConfig('gravity'), 0]}
                timeStep={1 / 60}
                interpolate={false}
                paused={isPaused}>
                <Scene
                  key={runKey}
                  {...sceneRest}
                  cameraOrbitVelRef={orbitVelRef}
                  inputRef={inputRef}
                  isPaused={isPaused}
                  isTitleShowcase={isTitleShowcase}
                  weather={weather}
                  nightmareMode={nightmareMode}
                  usingTouch={usingTouch}
                  balancedLoadout={balancedLoadout}
                  lowGraphicsMode={lowGraphicsMode}
                  ecoMode={ecoMode}
                  onBlackoutVisualChange={setIsBlackout}
                  onFeverVisualChange={setIsFever}
                />
              </Physics>

            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback />
      )}
    </div>
  );
});
