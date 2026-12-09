/**
 * Milestone 0 / Sprint 0.1 — Items #1, #3, #4
 * - Structured 6-domain simulation runtime types
 * - Authoritative Simulation → UI/Audio/Progression Event Sink contract
 * - Zero-allocation Frame Telemetry interface for Sprint 0.2 Action Gym HUD
 */
import type * as THREE from 'three';
import type {
  BingoCellId,
  CareerStats,
  ComedyDisguiseId,
  DailyMissionKind,
  DogMood,
  DogSpec,
  GuardTrait,
  Lang,
  MvpSummary,
  NpcMood,
  NpcSpec,
  PlayMode,
  PrisonStats,
  RelationLink,
  ScoopCardId,
  ScoopTone,
  SecurityCameraSpec,
} from '../types';

export type NpcReactionKind =
  | 'none'
  | 'surprise_jump'
  | 'banana_wipeout'
  | 'charmed_stagger'
  | 'hat_shock'
  | 'peek_search';

export interface RuntimeNpc {
  spec: NpcSpec;
  trait: GuardTrait | null;
  x: number;
  y: number;
  vy: number;
  z: number;
  rotY: number;
  waypointIdx: number;
  waitTimer: number;
  mood: NpcMood;
  detectGauge: number;
  moodTimer: number;
  alertCooldown: number;
  hitCooldown: number;
  saluteCooldown: number;
  poachTimer: number;
  specialCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirZ: number;
  coupleAwarded: boolean;
  lootTaken: boolean;
  liveSnapped: boolean;
  rumorSpreadDone: boolean;
  partnerId: string | null;
  triangleAnchorX: number;
  triangleAnchorZ: number;
  lureTargetX: number;
  lureTargetZ: number;
  fxTimer: number;
  skirtFlutterTimer: number;
  skirtCooldown: number;
  hatDetached: boolean;
  koHp: number;
  maxKoHp: number;
  hitStaggerTimer: number;
  knockbackVx: number;
  knockbackVz: number;
  reactionKind: NpcReactionKind;
  reactionTimer: number;
  reactionDuration: number;
  photoCooldown: number;
  investigateCooldown: number;
  scufflePhase: number;
  /** P0 A* NavGrid pathfinding & active cover-peeking search state */
  navPath: Array<[number, number]>;
  navIdx: number;
  navTimer: number;
  navGoalX: number;
  navGoalZ: number;
  searchCoverId: string | null;
  searchPeekTimer: number;
  searchCooldown: number;
  boardReactCooldown: number;
  climbStairCooldown: number;
  activeStairId: string | null;
  groupRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
  highlightRef: THREE.Mesh | null;
}

export interface RuntimeDog {
  spec: DogSpec;
  x: number;
  z: number;
  rotY: number;
  waypointIdx: number;
  waitTimer: number;
  mood: DogMood;
  detectGauge: number;
  moodTimer: number;
  hitCooldown: number;
  fxTimer: number;
  liveSnapped: boolean;
  navPath: Array<[number, number]>;
  navIdx: number;
  navTimer: number;
  navGoalX: number;
  navGoalZ: number;
  groupRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
}

export interface RuntimeCamera {
  spec: SecurityCameraSpec;
  angle: number;
  detectGauge: number;
  alertCooldown: number;
  pivotRef: THREE.Group | null;
  coneMatRef: THREE.MeshBasicMaterial | null;
  coneMeshRef: THREE.Mesh | null;
  beamMatRef: THREE.MeshBasicMaterial | null;
  beamMeshRef: THREE.Mesh | null;
}

export interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RuntimePickup {
  id: string;
  kind:
    | 'snack'
    | 'letter'
    | 'rose'
    | 'banana'
    | 'golden_spoon'
    | 'platinum_letter';
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

export interface RuntimeFirecracker {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimePaperPlane {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  life: number;
}

export interface RuntimeLure {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeBananaTrap {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeDecoy {
  id: number;
  x: number;
  z: number;
  rotY: number;
  timer: number;
}

export interface RuntimeWaxPool {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeSmokeCloud {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeHolo {
  id: number;
  x: number;
  z: number;
  rotY: number;
  timer: number;
}

export interface RuntimeBubbleZone {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeWhoopeeTrap {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeDiscoBall {
  id: number;
  x: number;
  z: number;
  timer: number;
}

export interface RuntimeDroneDrop {
  active: boolean;
  phase: 'flying' | 'falling' | 'landed';
  droneX: number;
  droneZ: number;
  crateX: number;
  crateY: number;
  crateZ: number;
}

export interface GadgetEntityPools {
  pickups: RuntimePickup[];
  lures: RuntimeLure[];
  bananaTraps: RuntimeBananaTrap[];
  decoys: RuntimeDecoy[];
  waxPools: RuntimeWaxPool[];
  smokeClouds: RuntimeSmokeCloud[];
  firecrackers: RuntimeFirecracker[];
  paperPlanes: RuntimePaperPlane[];
  holos: RuntimeHolo[];
  bubbleZones: RuntimeBubbleZone[];
  whoopees: RuntimeWhoopeeTrap[];
  discoBalls: RuntimeDiscoBall[];
}

export interface VisualDirtyFlags {
  moodsDirty: boolean;
  dogsDirty: boolean;
  pickupsDirty: boolean;
  luresDirty: boolean;
  bananasDirty: boolean;
  decoysDirty: boolean;
  holosDirty: boolean;
  waxDirty: boolean;
  firecrackersDirty: boolean;
  paperPlanesDirty: boolean;
  smokesDirty: boolean;
  whoopeesDirty: boolean;
  discoBallsDirty: boolean;
  bubblesDirty: boolean;
  droneDirty: boolean;
}

export function createVisualDirtyFlags(): VisualDirtyFlags {
  return {
    moodsDirty: false,
    dogsDirty: false,
    pickupsDirty: false,
    luresDirty: false,
    bananasDirty: false,
    decoysDirty: false,
    holosDirty: false,
    waxDirty: false,
    firecrackersDirty: false,
    paperPlanesDirty: false,
    smokesDirty: false,
    whoopeesDirty: false,
    discoBallsDirty: false,
    bubblesDirty: false,
    droneDirty: false,
  };
}

export function resetVisualDirtyFlags(f: VisualDirtyFlags): void {
  f.moodsDirty = false;
  f.dogsDirty = false;
  f.pickupsDirty = false;
  f.luresDirty = false;
  f.bananasDirty = false;
  f.decoysDirty = false;
  f.holosDirty = false;
  f.waxDirty = false;
  f.firecrackersDirty = false;
  f.paperPlanesDirty = false;
  f.smokesDirty = false;
  f.whoopeesDirty = false;
  f.discoBallsDirty = false;
  f.bubblesDirty = false;
  f.droneDirty = false;
}

/**
 * 6-Domain Simulation Runtime State
 * Logical domains are cleanly grouped by comments & helper lenses while keeping
 * flat zero-indirection property access inside 60Hz hot loops.
 */
export interface SimRuntime {
  // --- Domain 1: Player Physics, Stealth & Equipment ---
  px: number;
  py: number;
  pz: number;
  rotY: number;
  vx: number;
  vy: number;
  vz: number;
  dungeonKeysCount: number;
  controlRoomOverridden: boolean;
  leanPitch: number;
  bankRoll: number;
  skidTimer: number;
  skidCooldown: number;
  strideAccum: number;
  wallSlideActive: boolean;
  inCrawlCover: boolean;
  crawlCoverKind: 'none' | 'table' | 'desk' | 'crawl_duct';
  bufferedFireCount: number;
  locomotion: PlayerLocomotionRig;
  actionAnimTimer: number;
  actionAnimDuration: number;
  actionStyle: PlayerActionStyle;
  meleeComboStep: 0 | 1 | 2;
  meleeComboResetTimer: number;
  galaFiestaTimer: number;
  invulnTimer: number;
  hitReactTimer: number;
  hitReactDuration: number;
  hitKnockbackVx: number;
  hitKnockbackVz: number;
  isHiding: boolean;
  hideTimer: number;
  hideWallId: string | null;
  hideReturnX: number;
  hideReturnZ: number;
  inCardboardBox: boolean;
  disguiseRank: 0 | 1 | 2;
  disguiseTimer: number;
  comedyDisguise: ComedyDisguiseId;
  comedyDisguiseTimer: number;
  batonTimer: number;
  speedBoostTimer: number;
  cloakTimer: number;
  mirrorShieldTimer: number;
  rollTimer: number;
  rollCooldown: number;
  rollVx: number;
  rollVz: number;
  springHopTimer: number;
  springHopVx: number;
  springHopVz: number;
  bounceArcTimer: number;
  inStatuePose: boolean;
  inSpotlightBonus: boolean;
  onVipCarpet: boolean;
  hasGoldenSpoon: boolean;
  platinumLetterBuff: boolean;
  forgiveUsed: boolean;
  lives: number;

  // --- Domain 2: Inventory & Skill Cooldowns ---
  snacks: number;
  roses: number;
  bananas: number;
  waxes: number;
  smokes: number;
  firecrackers: number;
  paperPlanes: number;
  holos: number;
  magnets: number;
  megaphones: number;
  springBoots: number;
  cloaks: number;
  peppers: number;
  rubberChickens: number;
  bubbleMachines: number;
  whoopees: number;
  confettis: number;
  discoBalls: number;
  grapples: number;
  mirrorShields: number;
  decoys: number;
  flashCooldown: number;
  whistleCooldown: number;
  poseCooldown: number;

  // --- Domain 3: World Props, Gimmicks, Animals & Events ---
  cartX: number;
  cartZ: number;
  boxX: number;
  boxZ: number;
  tunnelDigs: number;
  tunnelCooldown: number;
  safeClues: number;
  safeCluesNeeded: number;
  safeOpened: boolean;
  blackoutTimer: number;
  breakerCooldown: number;
  broadcastTimer: number;
  micCooldown: number;
  ductCooldown: number;
  hackTimer: number;
  slowMoTimer: number;
  conveyorsReversed: boolean;
  shutterTimer: number;
  bellClockAccum: number;
  weatherShiftDone: boolean;
  usedGimmickIds: string[];
  gimmickCooldown: number;
  graffitiCollected: boolean;
  /** P1 Live 3D Scoop Bulletin Board & Wanted Poster world state */
  boardPos: [number, number];
  boardPhotoCount: number;
  boardFreshTimer: number;
  spaHealAccum: number;
  binoWideTimer: number;
  tvLiveTimer: number;
  poetBuffTimer: number;
  usedAnimalIds: string[];
  standoffCooldown: number;
  boxCoffeeCooldown: number;
  pianoCooldown: number;
  secretSwitchPos: [number, number];
  secretGateTimer: number;
  secretSwitchScored: boolean;
  droneCooldown: number;
  droneDrop: RuntimeDroneDrop;
  catX: number;
  catZ: number;
  catRotY: number;
  catPetCooldown: number;
  chickenX: number;
  chickenZ: number;
  chickenRotY: number;
  chickenPanicTimer: number;
  chickenDirX: number;
  chickenDirZ: number;
  horseX: number;
  horseZ: number;
  horseRotY: number;
  horsePetCooldown: number;
  coffeeCooldown: number;
  coffeeTimer: number;
  coffeeEavesdropped: boolean;
  happeningCooldown: number;
  happeningTimer: number;
  activeHappening: string;
  vipBonusActive: boolean;
  eventRomanceBonus: boolean;
  eventSnapBonus: boolean;
  laserHitCooldown: number;

  // --- Domain 4: FX, Camera Juice & Audio Timers ---
  shakeTimer: number;
  cameraTrauma: number;
  cameraPunch: number;
  hitstopTimer: number;
  ripplePhase: number;
  /** Dramatic 3D Defeat Cutscene timer before Game Over modal */
  defeatTimer: number;
  defeatKind: 'none' | 'arrest' | 'angel' | 'despair';
  defeatReason: string;
  arrestingNpcId: string | null;
  /** Non-fatal Action Gym preview flag so Gym players can watch all 3 defeat cutscenes */
  defeatPreviewOnly: boolean;
  /** Last Known Position 3D Ghost Silhouette when guards lose sight */
  lkpActive: boolean;
  lkpX: number;
  lkpY: number;
  lkpZ: number;
  lkpRotY: number;
  lkpTimer: number;
  /** Live visualized 3D acoustic sound-propagation waves (Milestone 4 Sprint 4.3) */
  soundWaves: Array<{
    id: number;
    x: number;
    z: number;
    maxR: number;
    age: number;
    duration: number;
    color: string;
  }>;
  nextSoundWaveId: number;
  soundStepAccum: number;
  radioBackupCooldown: number;
  /** Behind-cover secret rendezvous scandal spot event (prime [P] camera target!) */
  secretSpotActive: boolean;
  secretSpotX: number;
  secretSpotZ: number;
  secretSpotTimer: number;
  secretSpotCooldown: number;
  secretSpotPairIds: [string, string] | null;
  magnetBeamTimer: number;
  magnetTargetX: number;
  magnetTargetZ: number;
  megaphoneWaveTimer: number;
  heartbeatAccum: number;
  shutterPulseTimer: number;

  // --- Domain 5: Score, Combos, Barometer & Progression ---
  stageScoop: number;
  alignment: number;
  fameMilestoneAwarded: boolean;
  comboCount: number;
  comboTimer: number;
  comboApplauseDone: boolean;
  feverActive: boolean;
  djHypeTimer: number;
  luckyCatTimer: number;
  goldenTimeTimer: number;
  goldenTimeCooldown: number;
  fanClubActive: boolean;
  lovePentagonAwarded: boolean;
  loveSquareAwarded: boolean;
  musicalAwarded: boolean;
  crowdMobAwarded: boolean;
  impersonatorCardAwarded: boolean;
  rumorChainCount: number;
  rumorChainTimer: number;
  rumorCardAwarded: boolean;
  chaosHeat: number;
  chaosCarnivalTimer: number;
  readerLove: number;
  directorRage: number;
  snsBuzz: number;
  wantedLevel: number;
  wantedDecayTimer: number;
  destinedPairDone: boolean;
  romanceCount: number;
  ambushCount: number;
  bribeCount: number;
  coupleCount: number;
  triangleCount: number;
  scuffleCount: number;
  lureCount: number;
  dogTameCount: number;
  bestShotCount: number;
  directorHit: boolean;
  broadcastUsed: boolean;
  missionCompleted: boolean;
  allyName: string;
  bodyguardName: string;
  lastHeadline: string;
  lastHeadlineTone: ScoopTone;

  // --- Domain 6: Mode, Flow, Input Edge & Sync ---
  launchTimer: number;
  lastLaunchLabel: string;
  prevAmbushKey: boolean;
  prevRomanceKey: boolean;
  prevCycleKey: boolean;
  prevLetterKey: boolean;
  prevCamKey: boolean;
  prevFlashKey: boolean;
  duelActive: boolean;
  duelTimer: number;
  duelRivalId: string | null;
  duelRivalName: string;
  dojoStep: number;
  everAlerted: boolean;
  elapsedSec: number;
  timer: number;
  mailboxUnlocked: boolean;
  alertCount: number;
  celebrating: boolean;
  celebrationTimer: number;
  pendingVictoryScore: number;
  pendingNextStatus: 'LEVEL_COMPLETE' | 'VICTORY';
  statsSyncAccum: number;
  timerSecondAccum: number;
  nextLureId: number;
  finished: boolean;
}

export type AchievementTriggerKind =
  | 'banana_slip'
  | 'director_charmed'
  | 'paper_sniper'
  | 'dj_fever_king'
  | 'chicken_commander'
  | 'cat_bestie'
  | 'drone_hunter'
  | 'megaphone_maestro'
  | 'buzzer_miracle';

export interface AwardScoopOptions {
  alignmentDelta?: number;
  majorFlash?: boolean;
  countsCombo?: boolean;
  cardId?: ScoopCardId;
  isFoil?: boolean;
  popupPos?: [number, number, number];
  popupSuffix?: string;
}

export interface SimEventSink {
  awardScoop: (
    basePoints: number,
    headlineJa: string,
    headlineEn: string,
    tone: ScoopTone,
    options?: AwardScoopOptions,
  ) => void;
  checkStageMissionComplete: () => void;
  bumpMvp: (
    id: string,
    nameJa: string,
    nameEn: string,
    role: NpcSpec['role'] | 'k9',
  ) => void;
  spawnBurst: (x: number, y: number, z: number, color: string, count?: number) => void;
  spawnFlyingProp: (params: {
    kind:
      | 'guard_cap'
      | 'warden_cap'
      | 'director_cap'
      | 'top_hat'
      | 'beret'
      | 'sunglasses'
      | 'baton'
      | 'memo_paper'
      | 'banquet_goblet';
    color?: string;
    x: number;
    y: number;
    z: number;
    dirX?: number;
    dirZ?: number;
    power?: number;
  }) => void;
  spawnPopup: (x: number, y: number, z: number, text: string, colorClass: string) => void;
  spawnDialogue: (
    x: number,
    y: number,
    z: number,
    ja: string,
    en: string,
    colorClass?: string,
  ) => void;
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
  onAchievementEvent: (kind: AchievementTriggerKind) => void;
  onAffinityGain: (castKey: string) => void;
  onCareerDelta: (delta: Partial<CareerStats>) => void;
  onCastMetric: (key: string, field: 'encounters' | 'romances' | 'slips') => void;
  onGadgetUsed: (gadgetKey: string) => void;
  onDailyMissionEvent: (kind: DailyMissionKind) => void;
  onHapticPulse: (pattern: number | number[]) => void;
  onGraffitiFound: (stageLevel: number) => void;
  onDojoComplete: () => void;
  onSprintComplete: (score: number, mode: PlayMode) => void;
  onMvpReady: (mvp: MvpSummary | null) => void;
  onStageClearedStats: (
    level: number,
    stageScoop: number,
    targetScoop: number,
    elapsedSec: number,
    zeroAlerts: boolean,
  ) => void;
  onBlackoutVisualChange: (active: boolean) => void;
  onFeverVisualChange: (active: boolean) => void;
  onLaunchBeatChange: (label: string) => void;
  onStatsSync: (stats: PrisonStats) => void;
  setLivesUi: (lives: number) => void;
  setGameOver: (failReason: string) => void;
  setTimeSync: (wholeSec: number) => void;
  setVictoryDirect: (bonusScore: number, alignment: number) => void;
  setDisguiseRankVisual: (rank: 0 | 1 | 2) => void;
  setHasBatonVisual: (has: boolean) => void;
  setComedyDisguiseVisual: (disguise: ComedyDisguiseId) => void;
  setActiveHideVisual: (wallId: string | null, pos: [number, number, number] | null) => void;
  forceFlushHideOut: () => void;
  setIsBlackoutVisual: (v: boolean) => void;
  setBreakerReadyVisual: (v: boolean) => void;
  setIsBroadcastingVisual: (v: boolean) => void;
  setMicReadyVisual: (v: boolean) => void;
  setDuctReadyVisual: (v: boolean) => void;
  setSafeOpenedVisual: (v: boolean) => void;
  setTunnelDigsVisual: (v: number) => void;
  setCoffeeBreakVisual: (v: boolean) => void;
  setSecretGateOpenVisual: (v: boolean) => void;
  setInBoxVisual: (v: boolean) => void;
  setBoxPosVisual: (pos: [number, number]) => void;
  setFeverVisual: (v: boolean) => void;
  setCelebratingVisual: (v: boolean) => void;
  setPlayerAnim: (anim: 'idle' | 'walk' | 'run' | 'action') => void;
  setNpcMoodsMap: (map: Record<string, NpcMood>) => void;
}

export type PlayerPoseState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sneak'
  | 'wall_hug'
  | 'skid'
  | 'roll'
  | 'action'
  | 'hurt';

export type PlayerActionStyle =
  | 'none'
  | 'ambush'
  | 'punch_left'
  | 'punch_right'
  | 'roundhouse_kick'
  | 'baton_swing'
  | 'charm_kneel'
  | 'extort_threat'
  | 'banquet_toast';

export interface PlayerLocomotionRig {
  pose: PlayerPoseState;
  actionStyle: PlayerActionStyle;
  stridePhase: number;
  speedNorm: number;
  sneakBlend: number;
  crawlBlend: number;
  wallHugBlend: number;
  wallNormalX: number;
  wallNormalZ: number;
  skidBlend: number;
  rollProgress: number;
  actionProgress: number;
  hitReactProgress: number;
  hipDropY: number;
  lastFootSide: -1 | 0 | 1;
}

export function createPlayerLocomotionRig(): PlayerLocomotionRig {
  return {
    pose: 'idle',
    actionStyle: 'none',
    stridePhase: 0,
    speedNorm: 0,
    sneakBlend: 0,
    crawlBlend: 0,
    wallHugBlend: 0,
    wallNormalX: 0,
    wallNormalZ: 1,
    skidBlend: 0,
    rollProgress: 0,
    actionProgress: 0,
    hitReactProgress: 0,
    hipDropY: 0,
    lastFootSide: 0,
  };
}

export interface VisionRaySample {
  npcId: string;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  status: 'seen' | 'blocked_wall' | 'blocked_cart' | 'out_of_cone';
}

/**
 * Zero-allocation per-frame telemetry buffer (Sprint 0.1 #4 + Sprint 0.2 Action Gym HUD).
 */
export interface FrameTelemetry {
  fps: number;
  frameMs: number;
  inputMs: number;
  physicsMs: number;
  actionsMs: number;
  aiMs: number;
  fxCameraMs: number;
  playerSpeed: number;
  inputMag: number;
  isSneaking: boolean;
  isOnIce: boolean;
  isNoisy: boolean;
  leanDeg: number;
  bankDeg: number;
  skidActive: boolean;
  wallSlideActive: boolean;
  wallHugActive: boolean;
  poseState: PlayerPoseState;
  strideDeg: number;
  bufferedFires: number;
  ambushBufMs: number;
  romanceBufMs: number;
  nearestNpcDist: number;
  visionChecks: number;
  activeAlerts: number;
  lastAiTransition: string;
  lastBufferedAction: string;
  visionRayCount: number;
  visionRays: VisionRaySample[];
}

export function createFrameTelemetry(): FrameTelemetry {
  return {
    fps: 60,
    frameMs: 0,
    inputMs: 0,
    physicsMs: 0,
    actionsMs: 0,
    aiMs: 0,
    fxCameraMs: 0,
    playerSpeed: 0,
    inputMag: 0,
    isSneaking: false,
    isOnIce: false,
    isNoisy: false,
    leanDeg: 0,
    bankDeg: 0,
    skidActive: false,
    wallSlideActive: false,
    wallHugActive: false,
    poseState: 'idle',
    strideDeg: 0,
    bufferedFires: 0,
    ambushBufMs: 0,
    romanceBufMs: 0,
    nearestNpcDist: 99,
    visionChecks: 0,
    activeAlerts: 0,
    lastAiTransition: '—',
    lastBufferedAction: '—',
    visionRayCount: 0,
    visionRays: Array.from({length: 12}, () => ({
      npcId: '',
      fromX: 0,
      fromZ: 0,
      toX: 0,
      toZ: 0,
      status: 'out_of_cone' as const,
    })),
  };
}

export interface DestinedPairInfo {
  idA: string;
  idB: string;
  labelJa: string;
  labelEn: string;
}

export type LangGetter = () => Lang;
