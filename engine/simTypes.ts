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
  /** Wave 1 (#1, #2, #3): Locker body stash, Bluff order cooldown & Shift Change direction/chat */
  hiddenInLocker: boolean;
  patrolDir: 1 | -1;
  shiftChatTimer: number;
  bluffCooldown: number;
  /** v8.0 Slapstick Ragdoll Spin & Guard Bowling Domino velocity! */
  bowlingSpinVel: number;
  bowlingHitCooldown: number;
  /** v8.4 Dead-end & blocked-corridor stall timer for automatic 180° turn-back */
  stuckTimer: number;
  /** v8.5 Idea #6: Lived-in off-duty patrol break (coffee / bulletin board / doze) */
  breakTimer: number;
  breakCooldown: number;
  /** v8.9 Idea #3: Post-Love/Whistle Turn-Around Camera-Look Combo Window (3.2s -> +150pt!) */
  turnLookTimer: number;
  /** v9.2 Idea #8: Comedic post-KO lost-hat searching stagger timer */
  hatSearchTimer: number;
  /** v9.3 Idea #8: Locker / under-table close-pass heartbeat stealth bonus cooldown */
  nearMissPassCooldown: number;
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
  patrolDir: 1 | -1;
  stuckTimer: number;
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
  fakeAlarmCooldown: number;
  saluteCheckActive: boolean;
  saluteCheckTimer: number;
  saluteCheckNpcId: string | null;
  saluteCheckNpcName: string;
  saluteCheckCooldown: number;
  /** Wave 1 (#1, #3, #4): Body drag/stash, Guard Shift Change, Water Puddles & Wet Footprints */
  draggingNpcId: string | null;
  bodiesHiddenCount: number;
  shiftChangeTimer: number;
  shiftBannerTimer: number;
  wetShoesTimer: number;
  wetFootprintDist: number;
  puddles: Array<{x: number; z: number; r: number}>;
  wetFootprints: Array<{
    x: number;
    z: number;
    rotY: number;
    age: number;
    maxAge: number;
    side: -1 | 1;
  }>;
  /** Wave 2 (#5, #6): Chief Editor Urgent Orders & Rival Paparazzi Scoop Race */
  urgentOrderKind: 'romance' | 'ambush' | 'photo' | 'lure' | 'hide_body' | null;
  urgentOrderLabelJa: string;
  urgentOrderLabelEn: string;
  urgentOrderTimer: number;
  urgentOrderCooldown: number;
  urgentOrderBaseline: number;
  urgentOrdersDone: number;
  rivalRaceText: string;
  rivalRaceProgress: number;
  rivalRaceTargetId: string | null;
  /** Wave 3 #8: 2F High-Ground Hanging Sign Drop Trap & Zipline Glide */
  hangingSignDropped: boolean;
  hangingSignResetTimer: number;
  ziplineActive: boolean;
  ziplineProgress: number;
  ziplineStart: [number, number, number];
  ziplineEnd: [number, number, number];
  /** Commercial Polish #2: 3D Space Primary Action Lock-On Reticle (zero-GC mutable state) */
  lockOnActive: boolean;
  lockOnX: number;
  lockOnY: number;
  lockOnZ: number;
  lockOnColor: string;
  /** v8.4 Mid-Range 3D Parabolic Love-Letter Snipe Aim Arc */
  snipeArcActive: boolean;
  snipeTargetX: number;
  snipeTargetY: number;
  snipeTargetZ: number;
  /** v8.4 Brief timer showing Love Letter in hand during a toss even when Camera is default! */
  loveHandFlashTimer: number;
  /** v8.5 Idea #1: Bullet-Time 0.28x Slow-Mo Camera Aim Energy (0..1) */
  bulletTimeEnergy: number;
  /** v8.5 Idea #9: Heartbeat audio cadence timer */
  heartbeatTimer: number;
  /** v8.5 Idea #3 + v9.4 Idea #3: Live 3D Red-Thread, Jealousy Lightning & Fated-Pair Gold Match Hint Beams */
  dramaBeams: Array<{
    ax: number;
    ay: number;
    az: number;
    bx: number;
    by: number;
    bz: number;
    kind: 'love' | 'triangle' | 'fated';
  }>;
  /** v8.6 Idea #5: Interactive Red CO2 Fire Extinguishers */
  extinguishers: Array<{id: string; x: number; z: number; popped: boolean}>;
  /** v8.6 Idea #3: Tonight's 3 Mini Photo Scoop Bingo Missions */
  photoMissions: Array<{
    id: 'romance' | 'stealth_vantage' | 'chaos_action';
    labelJa: string;
    labelEn: string;
    done: boolean;
  }>;
  photoBingoBonusAwarded: boolean;
  /** v8.6 Idea #10: Stage-Start 0.95s Telephoto Target Intro Cut */
  introZoomTimer: number;
  introTargetPos: [number, number, number] | null;
  introTargetNameJa: string;
  introTargetNameEn: string;
  /** v8.6 Idea #7: Spatial ambient audio cadence timer */
  spatialCueTimer: number;
  /** v8.7 Idea #1: Wall-Bounce Trick-Shot Love Letter Snipe Preview */
  snipeBounceActive: boolean;
  snipeBounceX: number;
  snipeBounceZ: number;
  /** v8.7 Idea #4: Ambient NPC Banter Mini-Dialogue Cooldown */
  banterCooldown: number;
  /** v8.7 Idea #5: Live Guard Flashlight Beam Transforms (active during blackout / darkness!) */
  guardFlashBeams: Array<{x: number; y: number; z: number; rotY: number}>;
  /** v8.7 Idea #6: Sprint-to-Slide Low Baseball Slide Physics */
  slideTimer: number;
  slideCooldown: number;
  slideVx: number;
  slideVz: number;
  prevSneakPressed: boolean;
  /** v8.9 Idea #2: Tonight's First-Time Photographed NPC IDs (NEW SUBJECT +120pt!) */
  photographedNpcIds: string[];
  /** v8.9 Idea #7: Interactive Wall-Mounted Brass Emergency Alarm Bells (crowd-gather lure!) */
  alarmBells: Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}>;
  /** v8.9 Idea #8: Dojo Interactive Step-by-Step 3D Golden Target Beacon Position */
  dojoGuidePos: [number, number] | null;
  /** v9.0 Idea #2: Environmental Trap-to-Photo Director Combo Window (12s after Bell/CO2/Electro!) */
  envTrapSetupTimer: number;
  /** v9.0 Idea #5: High-Risk 3D Golden Film Roll Pickup (+2 Press Film!) */
  goldenFilmRoll: {x: number; z: number; collected: boolean} | null;
  /** v9.0 Idea #7: Viewfinder Wall-Corner Lateral Peek active flag */
  cornerPeekActive: boolean;
  /** v9.0 Idea #8: Full Stage Cast Photography Sweep (+500pt) awarded flag */
  fullCastSweepAwarded: boolean;
  /** v9.2 Idea #4: Consecutive Love Letter Cupid Chain combo */
  cupidChainCount: number;
  cupidChainTimer: number;
  /** v9.3 Idea #3: Cupid Chain ×3+ Heart-Shower Pheromone Aura (+30% Romance Scoop for 8s!) */
  pheromoneAuraTimer: number;
  /** v9.4 Idea #4: Guard-Overhead Parkour Vault Leap Bonus guard flag */
  vaultLeapAwarded: boolean;
  /** v9.5 Idea #7: 10s Golden Lens Fever after collecting 3D Golden Film Roll (×1.35 Photo Score!) */
  goldenLensTimer: number;
  /** v9.6 Idea #3: Under-Table Knock Lure -> Ankle Trip Combo Window */
  tableKnockLureTimer: number;
  /** v9.6 Idea #7: Door-Bash -> Surprise Doorway Confession Combo Window */
  doorBashTimer: number;
  /** v9.6 Idea #8: Regional stage ambient soundscape accent cadence */
  regionalAmbientTimer: number;
  /** v9.7 Idea #3: Wall-Hug / Wall-Knock Corner Ambush KO Combo Window (3.5s -> +140pt!) */
  wallCornerAmbushTimer: number;
  /** v9.7 Idea #6: CO2 / Rose Smoke Cloud Slide-Through Speed Boost (+25% for 3.0s!) */
  smokeDashTimer: number;
  /** v9.7 Idea #8: Postbox Final-5m Approach Drumroll Cooldown */
  escapeDrumrollCooldown: number;
  /** v9.8 Idea #1: Paparazzi Zone Consecutive A/S/S+ Photo Streak (×1.25 at >=2!) */
  photoStreakCount: number;
  /** v9.8 Idea #3: Guard Bowling Multi-Strike Domino Combo Counter */
  bowlingChainCount: number;
  bowlingChainTimer: number;
  /** v9.8 Idea #8: Duct metallic echo cadence timer */
  ductEchoTimer: number;
  /** v9.8 Idea #4: Dropped prop foot-kick distraction cooldown */
  propKickCooldown: number;
  /** v9.9 Idea #4: Under-Table Ninja Slide flag for upgraded +220pt Sweep Combo! */
  fromCrawlSlide: boolean;
  /** v10.0 Idea #4: Parkour Vault -> Landing Instant Slide 2-Chain Boost Window (0.85s) */
  vaultLandWindowTimer: number;
  /** v10.0 Idea #5: Stage Alarm Bell Ring Count (2+ rings triggers annoyed prankster guard reaction!) */
  bellRingTotal: number;
  /** v10.0 Idea #9: Postbox Unlocked Golden Confetti Gate emitter timer */
  postboxConfettiTimer: number;
  /** Commercial Polish #4: Milestone Stage Boss Phase 2 (Overdrive) */
  bossPhase: 1 | 2;
  bossPhaseBannerTimer: number;
  bossPhaseName: string;
  /** Dopamine Polish #2: 360° Stealth Detection Danger Arc & Close-Call Escape Reward */
  dangerArcAngle: number | null;
  dangerArcIntensity: number;
  peakDangerGauge: number;
  peakDangerHoldTimer: number;
  closeCallCooldown: number;
  closeCallBannerTimer: number;
  closeCallCount: number;
  usingGamepad: boolean;
  /** v8.0 Reiwa SNS Viral Buzz Fever & Shuraba Domino Chain */
  viralLikes: number;
  viralTrendTag: string;
  viralFeverTimer: number;
  shurabaChainCount: number;
  shurabaChainTimer: number;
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
      | 'love_letter'
      | 'gossip_letter'
      | 'banquet_goblet'
      | 'press_camera';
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
  onKimeKoma?: (params: {
    title: string;
    subtitle: string;
    badge: string;
    tone: 'romance' | 'bowling' | 'viral' | 'boss';
  }) => void;
  onSpeedlineFlash?: (tone: 'romance' | 'ambush' | 'viral') => void;
  onLiveWipe?: (params: {
    camLabel: string;
    caption: string;
    tone: 'romance' | 'bowling' | 'electric' | 'gold';
  }) => void;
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
  /** Idea #8: -1 = descending stairs, 0 = flat, +1 = ascending stairs (drives foot-lift IK!) */
  stairIncline: number;
  /** Idea #8: Upper-body Aim Offset yaw twist (-0.45..+0.45 rad) toward active target/camera */
  aimYawOffset: number;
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
    stairIncline: 0,
    aimYawOffset: 0,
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
