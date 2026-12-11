/**
 * Milestone 0 / Sprint 0.1 — Item #1
 * Pure Simulation State & Entity Runtime Factory.
 */
import {
  ACTION_GYM_STAGE,
  BOSS_RUSH_STAGE,
  DOJO_STAGE,
  STAGES,
  generateInfiniteDungeonStage,
  getConfig,
} from '../constants';
import {STEALTH_PUZZLES} from '../scoopAlbum';
import {expandStageWithAllStarCrowd} from './castRoster';
import type {
  ChallengeModifierId,
  ComedyDisguiseId,
  DifficultyMode,
  DirectiveCardId,
  DogMood,
  GuardTrait,
  Lang,
  NpcMood,
  OmikujiLuckId,
  PlayMode,
  PlayerOutfitId,
  StageDefinition,
  UpgradeLevels,
} from '../types';
import {FEEL_TUNING} from './feelTuning';
import {
  createPlayerLocomotionRig,
  type DestinedPairInfo,
  type RuntimeCamera,
  type RuntimeDog,
  type RuntimeNpc,
  type RuntimePickup,
  type SimRuntime,
} from './simTypes';
import {isBlockedByWalls, mirrorStageDefinition} from './spatialMath';

function buildStagePuddles(
  stage: StageDefinition,
): Array<{x: number; z: number; r: number}> {
  const half = Math.max(6, stage.arenaHalfSize - 2.6);
  const candidates: Array<[number, number, number]> = [
    [-half * 0.48, -half * 0.18, 1.35],
    [half * 0.45, -half * 0.24, 1.4],
    [-half * 0.36, half * 0.42, 1.3],
    [half * 0.38, half * 0.35, 1.35],
    [0, -half * 0.42, 1.25],
    [0, half * 0.15, 1.25],
  ];
  const out: Array<{x: number; z: number; r: number}> = [];
  for (let i = 0; i < candidates.length && out.length < 3; i++) {
    const idx = (i + stage.level) % candidates.length;
    const [cx, cz, r] = candidates[idx];
    if (
      Math.hypot(cx - stage.spawnPos[0], cz - stage.spawnPos[1]) < 3.6 ||
      isBlockedByWalls(cx, cz, stage.walls, r + 0.25)
    ) {
      continue;
    }
    out.push({x: cx, z: cz, r});
  }
  return out;
}

function buildStageExtinguishers(
  stage: StageDefinition,
): Array<{id: string; x: number; z: number; popped: boolean}> {
  const half = Math.max(6, stage.arenaHalfSize - 2.0);
  const candidates: Array<[number, number]> = [
    [-half * 0.62, -half * 0.35],
    [half * 0.62, -half * 0.32],
    [0, -half * 0.55],
    [-half * 0.55, half * 0.25],
    [half * 0.55, half * 0.25],
  ];
  const out: Array<{id: string; x: number; z: number; popped: boolean}> = [];
  for (let i = 0; i < candidates.length && out.length < 3; i++) {
    const idx = (i + stage.level) % candidates.length;
    const [ex, ez] = candidates[idx];
    if (
      Math.hypot(ex - stage.spawnPos[0], ez - stage.spawnPos[1]) < 3.4 ||
      isBlockedByWalls(ex, ez, stage.walls, 0.95)
    ) {
      continue;
    }
    out.push({id: `ext_${stage.level}_${i}`, x: ex, z: ez, popped: false});
  }
  return out;
}

function buildStageAlarmBells(
  stage: StageDefinition,
): Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}> {
  const half = Math.max(6, stage.arenaHalfSize - 0.85);
  const candidates: Array<[number, number]> = [
    [-half + 0.35, -half * 0.25],
    [half - 0.35, -half * 0.2],
    [-half * 0.45, -half + 0.35],
    [half * 0.45, -half + 0.35],
  ];
  const out: Array<{id: string; x: number; z: number; cooldown: number; ringTimer: number}> = [];
  for (let i = 0; i < candidates.length && out.length < 2; i++) {
    const idx = (i + stage.level) % candidates.length;
    const [bx, bz] = candidates[idx];
    if (isBlockedByWalls(bx, bz, stage.walls, 0.7)) continue;
    out.push({id: `bell_${stage.level}_${i}`, x: bx, z: bz, cooldown: 0, ringTimer: 0});
  }
  return out;
}

function buildGoldenFilmRoll(
  stage: StageDefinition,
): {x: number; z: number; collected: boolean} | null {
  const half = Math.max(6, stage.arenaHalfSize - 2.4);
  const candidates: Array<[number, number]> = [
    [half * 0.68, -half * 0.62],
    [-half * 0.68, -half * 0.62],
    [half * 0.58, -half * 0.15],
    [-half * 0.58, -half * 0.15],
  ];
  for (let i = 0; i < candidates.length; i++) {
    const idx = (i + stage.level) % candidates.length;
    const [gx, gz] = candidates[idx];
    if (
      Math.hypot(gx - stage.spawnPos[0], gz - stage.spawnPos[1]) > 5.0 &&
      !isBlockedByWalls(gx, gz, stage.walls, 0.9)
    ) {
      return {x: gx, z: gz, collected: false};
    }
  }
  return null;
}

const GUARD_TRAIT_POOL: readonly GuardTrait[] = [
  'clumsy',
  'hotblooded',
  'romantic',
  'foodie',
  'music_lover',
  'cat_lover',
  'eagle_eye',
  'sleepyhead',
  'showoff',
  'sprinter',
  'scaredy',
  'coffee_fan',
  'gem_lover',
  'strict_salute',
  'neat_freak',
  'lost_wanderer',
];

export function resolveActiveStage(params: {
  playMode: PlayMode;
  level: number;
  infiniteFloor: number;
  activePuzzleId: number;
  mirrorMode: boolean;
  gymCrowdSize?: number;
}): {
  stage: StageDefinition;
  activePuzzle: (typeof STEALTH_PUZZLES)[number] | null;
} {
  const {
    playMode,
    level,
    infiniteFloor,
    activePuzzleId,
    mirrorMode,
    gymCrowdSize = 4,
  } = params;
  const activePuzzle =
    playMode === 'puzzle_stealth'
      ? (STEALTH_PUZZLES.find((p) => p.id === activePuzzleId) ??
        STEALTH_PUZZLES[0])
      : null;

  let raw: StageDefinition =
    playMode === 'action_gym'
      ? ACTION_GYM_STAGE
      : playMode === 'dojo'
        ? DOJO_STAGE
        : playMode === 'boss_rush' || playMode === 'boss_gauntlet'
          ? BOSS_RUSH_STAGE
          : playMode === 'infinite_dungeon'
            ? generateInfiniteDungeonStage(infiniteFloor)
            : activePuzzle
              ? {
                  ...STAGES[
                    Math.max(0, Math.min(STAGES.length - 1, activePuzzle.stageLevel - 1))
                  ],
                  name: activePuzzle.titleJa,
                  nameEn: activePuzzle.titleEn,
                  subtitle: activePuzzle.ruleJa,
                  subtitleEn: activePuzzle.ruleEn,
                  targetScoop: activePuzzle.targetScoop,
                  timeLimit: activePuzzle.timeLimit,
                }
              : STAGES[Math.max(0, Math.min(STAGES.length - 1, (level || 1) - 1))];

  // Level-Scaled All-Star 30-Character Cast Expansion!
  if (playMode === 'action_gym') {
    if (gymCrowdSize > raw.npcs.length) {
      raw = expandStageWithAllStarCrowd(raw, gymCrowdSize, 20);
    }
  } else if (playMode !== 'dojo' && playMode !== 'puzzle_stealth') {
    const effLv =
      playMode === 'infinite_dungeon'
        ? Math.min(20, infiniteFloor + 4)
        : playMode === 'boss_rush' || playMode === 'boss_gauntlet'
          ? 20
          : raw.level;
    // Lightweight balanced crowd scaling: Night 1 = 7 NPCs, scaling smoothly up to 11 NPCs by Night 20 for silky 60fps!
    const desiredCount = Math.min(11, 6 + Math.ceil(effLv * 0.25));
    raw = expandStageWithAllStarCrowd(raw, desiredCount, Math.max(3, effLv));
  }

  return {
    stage: mirrorMode ? mirrorStageDefinition(raw) : raw,
    activePuzzle,
  };
}

export function buildDestinedPair(stage: StageDefinition): DestinedPairInfo {
  const eligible = stage.npcs.filter(
    (n) => n.role !== 'informant' && n.role !== 'rival_paparazzi',
  );
  const a = eligible[0] ?? stage.npcs[0];
  const b =
    eligible.find((n) => n.id !== a.id && n.role !== a.role) ??
    eligible[1] ??
    stage.npcs[1];
  return {
    idA: a.id,
    idB: b.id,
    labelJa: `${a.name} × ${b.name}`,
    labelEn: `${a.nameEn} x ${b.nameEn}`,
  };
}

export function createInitialPickups(
  stage: StageDefinition,
  playMode: PlayMode,
): RuntimePickup[] {
  const base: RuntimePickup[] = stage.pickups.map((p) => ({
    ...p,
    collected: false,
    respawnTimer: 0,
  }));
  const hasRare = base.some(
    (p) => p.kind === 'golden_spoon' || p.kind === 'platinum_letter',
  );
  if (!hasRare && playMode !== 'dojo' && playMode !== 'action_gym') {
    base.push({
      id: `rare_treasure_lv${stage.level}`,
      kind: stage.level % 2 === 1 ? 'golden_spoon' : 'platinum_letter',
      x: stage.level % 2 === 1 ? 11.2 : -11.2,
      z: 6.2,
      collected: false,
      respawnTimer: 0,
    });
  }
  return base;
}

export function getNpcMaxKoHp(role: StageDefinition['npcs'][number]['role']): number {
  if (role === 'director' || role === 'inspector_boss') return 4;
  if (role === 'warden' || role === 'boss_inmate' || role === 'clean_bot') return 3;
  return 2;
}

export function createInitialRuntimeNpcs(stage: StageDefinition): RuntimeNpc[] {
  return stage.npcs.map((spec, idx) => {
    const maxKoHp = getNpcMaxKoHp(spec.role);
    return {
      spec,
      trait:
        spec.role === 'guard' ||
        spec.role === 'warden' ||
        spec.role === 'sleepy_guard'
          ? GUARD_TRAIT_POOL[
              (idx + Math.floor(Math.random() * GUARD_TRAIT_POOL.length)) %
                GUARD_TRAIT_POOL.length
            ]
          : null,
      x: spec.waypoints[0][0],
      y: 0,
      vy: 0,
      z: spec.waypoints[0][1],
      rotY: 0,
      waypointIdx: 1 % spec.waypoints.length,
      waitTimer: 0,
      mood: 'patrol' as NpcMood,
      detectGauge: 0,
      moodTimer: 0,
      alertCooldown: 0,
      hitCooldown: 0,
      saluteCooldown: 0,
      poachTimer: 0,
      specialCooldown: 5.5 + Math.random() * 3,
      dashTimer: 0,
      dashDirX: 0,
      dashDirZ: 0,
      coupleAwarded: false,
      lootTaken: false,
      liveSnapped: false,
      rumorSpreadDone: false,
      partnerId: null,
      triangleAnchorX: 0,
      triangleAnchorZ: 0,
      lureTargetX: 0,
      lureTargetZ: 0,
      fxTimer: 0,
      skirtFlutterTimer: 0,
      skirtCooldown: 0,
      hatDetached: false,
      koHp: maxKoHp,
      maxKoHp,
      hitStaggerTimer: 0,
      knockbackVx: 0,
      knockbackVz: 0,
      reactionKind: 'none',
      reactionTimer: 0,
      reactionDuration: 1,
      photoCooldown: 0,
      investigateCooldown: 0,
      scufflePhase: Math.random() * Math.PI * 2,
      navPath: [],
      navIdx: 0,
      navTimer: 0,
      navGoalX: spec.waypoints[0][0],
      navGoalZ: spec.waypoints[0][1],
      searchCoverId: null,
      searchPeekTimer: 0,
      searchCooldown: 0,
      boardReactCooldown: 0,
      climbStairCooldown: 0,
      activeStairId: null,
      hiddenInLocker: false,
      patrolDir: 1,
      shiftChatTimer: 0,
      bluffCooldown: 0,
      bowlingSpinVel: 0,
      bowlingHitCooldown: 0,
      stuckTimer: 0,
      breakTimer: 0,
      breakCooldown: 9 + (idx % 4) * 5.5,
      turnLookTimer: 0,
      hatSearchTimer: 0,
      nearMissPassCooldown: 0,
      groupRef: null,
      coneMatRef: null,
      coneMeshRef: null,
      highlightRef: null,
    };
  });
}

export function createInitialRuntimeDogs(stage: StageDefinition): RuntimeDog[] {
  return stage.dogs.map((spec) => ({
    spec,
    x: spec.waypoints[0][0],
    z: spec.waypoints[0][1],
    rotY: 0,
    waypointIdx: 1 % spec.waypoints.length,
    waitTimer: 0,
    mood: 'patrol' as DogMood,
    detectGauge: 0,
    moodTimer: 0,
    hitCooldown: 0,
    fxTimer: 0,
    liveSnapped: false,
    navPath: [],
    navIdx: 0,
    navTimer: 0,
      navGoalX: spec.waypoints[0][0],
      navGoalZ: spec.waypoints[0][1],
      patrolDir: 1,
      stuckTimer: 0,
      groupRef: null,
    coneMatRef: null,
    coneMeshRef: null,
  }));
}

export function createInitialRuntimeCameras(
  stage: StageDefinition,
): RuntimeCamera[] {
  return stage.cameras.map((spec) => ({
    spec,
    angle: spec.startAngle,
    detectGauge: 0,
    alertCooldown: 0,
    pivotRef: null,
    coneMatRef: null,
    coneMeshRef: null,
    beamMatRef: null,
    beamMeshRef: null,
  }));
}

export function createInitialSimRuntime(params: {
  stage: StageDefinition;
  activePuzzle: (typeof STEALTH_PUZZLES)[number] | null;
  playMode: PlayMode;
  difficulty: DifficultyMode;
  effChallenges: ChallengeModifierId[];
  outfit: PlayerOutfitId;
  starterDisguise: ComedyDisguiseId;
  activeDirective: DirectiveCardId | null;
  omikujiLuck: OmikujiLuckId | null;
  selectedPartner: string;
  upgrades: UpgradeLevels;
  craftedBonus: {
    bubble: number;
    confetti: number;
    disco: number;
    whoopee: number;
    grapple: number;
    shield: number;
  };
  balancedLoadout: boolean;
  graffitiCollectedInitially: boolean;
  initialAlignment: number;
  lang: Lang;
}): SimRuntime {
  const {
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
    upgrades,
    craftedBonus,
    balancedLoadout,
    graffitiCollectedInitially,
    initialAlignment,
    lang,
  } = params;
  const noGad = effChallenges.includes('no_gadgets');
  const starterBase = balancedLoadout ? 0 : 1;

  return {
    px: stage.spawnPos[0],
    py: 0,
    pz: stage.spawnPos[1],
    rotY: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    dungeonKeysCount: 0,
    controlRoomOverridden: false,
    fakeAlarmCooldown: 0,
    saluteCheckActive: false,
    saluteCheckTimer: 0,
    saluteCheckNpcId: null,
    saluteCheckNpcName: '',
    saluteCheckCooldown: 0,
    draggingNpcId: null,
    bodiesHiddenCount: 0,
    // Commercial Polish #3: Staged Progressive Onboarding (Night 1 = pure core stealth, Night 2+ = Shift Change)
    shiftChangeTimer:
      playMode === 'dojo' ||
      playMode === 'action_gym' ||
      (playMode === 'story' && stage.level === 1)
        ? 9999
        : playMode === 'story' && stage.level === 2
          ? 32.0
          : 28.0,
    shiftBannerTimer: 0,
    wetShoesTimer: 0,
    wetFootprintDist: 0,
    puddles: playMode === 'dojo' ? [] : buildStagePuddles(stage),
    wetFootprints: [],
    urgentOrderKind: null,
    urgentOrderLabelJa: '',
    urgentOrderLabelEn: '',
    urgentOrderTimer: 0,
    // Commercial Polish #3: Staged Onboarding (Nights 1–2 learn core & 2F; Night 3+ unlocks Editor Urgent Orders)
    urgentOrderCooldown:
      playMode === 'dojo' ||
      playMode === 'action_gym' ||
      (playMode === 'story' && stage.level <= 2)
        ? 9999
        : 13.0,
    urgentOrderBaseline: 0,
    urgentOrdersDone: 0,
    rivalRaceText: '',
    rivalRaceProgress: 0,
    rivalRaceTargetId: null,
    hangingSignDropped: false,
    hangingSignResetTimer: 0,
    ziplineActive: false,
    ziplineProgress: 0,
    ziplineStart: [0, 0, 0],
    ziplineEnd: [0, 0, 0],
    lockOnActive: false,
    lockOnX: 0,
    lockOnY: 0,
    lockOnZ: 0,
    lockOnColor: '#facc15',
    snipeArcActive: false,
    snipeTargetX: 0,
    snipeTargetY: 0,
    snipeTargetZ: 0,
    loveHandFlashTimer: 0,
    bulletTimeEnergy: 1.0,
    heartbeatTimer: 0,
    dramaBeams: [],
    extinguishers: buildStageExtinguishers(stage),
    photoMissions: [
      {
        id: 'romance',
        labelJa: '💘 恋・密会・三角関係を[P]激写',
        labelEn: '💘 Snap Romance / Rendezvous [P]',
        done: false,
      },
      {
        id: 'stealth_vantage',
        labelJa: '🥷 忍び足/机下/2Fから[P]激写',
        labelEn: '🥷 Snap from Crouch / 2F Vantage [P]',
        done: false,
      },
      {
        id: 'chaos_action',
        labelJa: '💥 KO/転倒/騒動/複数人を[P]激写',
        labelEn: '💥 Snap KO / Slip / Group Chaos [P]',
        done: false,
      },
    ],
    photoBingoBonusAwarded: false,
    introZoomTimer:
      playMode === 'action_gym' || playMode === 'dojo' ? 0 : 0.95,
    introTargetPos: (() => {
      const star =
        stage.npcs.find((n) => n.role === 'director' || n.role === 'inspector_boss') ??
        stage.npcs.find((n) => n.role === 'warden') ??
        stage.npcs[0];
      return star ? [star.waypoints[0][0], 1.55, star.waypoints[0][1]] : null;
    })(),
    introTargetNameJa: (() => {
      const star =
        stage.npcs.find((n) => n.role === 'director' || n.role === 'inspector_boss') ??
        stage.npcs.find((n) => n.role === 'warden') ??
        stage.npcs[0];
      return star ? star.name : '';
    })(),
    introTargetNameEn: (() => {
      const star =
        stage.npcs.find((n) => n.role === 'director' || n.role === 'inspector_boss') ??
        stage.npcs.find((n) => n.role === 'warden') ??
        stage.npcs[0];
      return star ? star.nameEn : '';
    })(),
    spatialCueTimer: 0.8,
    snipeBounceActive: false,
    snipeBounceX: 0,
    snipeBounceZ: 0,
    banterCooldown: 6.5,
    guardFlashBeams: [],
    slideTimer: 0,
    slideCooldown: 0,
    slideVx: 0,
    slideVz: 0,
    prevSneakPressed: false,
    photographedNpcIds: [],
    alarmBells: buildStageAlarmBells(stage),
    dojoGuidePos: null,
    envTrapSetupTimer: 0,
    goldenFilmRoll:
      playMode === 'dojo' || playMode === 'action_gym'
        ? null
        : buildGoldenFilmRoll(stage),
    cornerPeekActive: false,
    fullCastSweepAwarded: false,
    cupidChainCount: 0,
    cupidChainTimer: 0,
    pheromoneAuraTimer: 0,
    vaultLeapAwarded: false,
    goldenLensTimer: 0,
    tableKnockLureTimer: 0,
    doorBashTimer: 0,
    regionalAmbientTimer: 6.5,
    wallCornerAmbushTimer: 0,
    smokeDashTimer: 0,
    escapeDrumrollCooldown: 0,
    photoStreakCount: 0,
    bowlingChainCount: 0,
    bowlingChainTimer: 0,
    ductEchoTimer: 0,
    propKickCooldown: 0,
    fromCrawlSlide: false,
    vaultLandWindowTimer: 0,
    bellRingTotal: 0,
    postboxConfettiTimer: 0,
    bossPhase: 1,
    bossPhaseBannerTimer: 0,
    bossPhaseName: '',
    dangerArcAngle: null,
    dangerArcIntensity: 0,
    peakDangerGauge: 0,
    peakDangerHoldTimer: 0,
    closeCallCooldown: 0,
    closeCallBannerTimer: 0,
    closeCallCount: 0,
    usingGamepad: false,
    viralLikes: 0,
    viralTrendTag: '',
    viralFeverTimer: 0,
    shurabaChainCount: 0,
    shurabaChainTimer: 0,
    leanPitch: 0,
    bankRoll: 0,
    skidTimer: 0,
    skidCooldown: 0,
    strideAccum: 0,
    wallSlideActive: false,
    inCrawlCover: false,
    crawlCoverKind: 'none',
    bufferedFireCount: 0,
    locomotion: createPlayerLocomotionRig(),
    actionAnimTimer: 0,
    actionAnimDuration: 0.35,
    actionStyle: 'none',
    meleeComboStep: 0,
    meleeComboResetTimer: 0,
    galaFiestaTimer: 0,
    invulnTimer: 0,
    hitReactTimer: 0,
    hitReactDuration: 0.62,
    hitKnockbackVx: 0,
    hitKnockbackVz: 0,
    shakeTimer: 0,
    cameraTrauma: 0,
    cameraPunch: 0,
    hitstopTimer: 0,
    defeatTimer: 0,
    defeatKind: 'none',
    defeatReason: '',
    arrestingNpcId: null,
    defeatPreviewOnly: false,
    lkpActive: false,
    lkpX: 0,
    lkpY: 0,
    lkpZ: 0,
    lkpRotY: 0,
    lkpTimer: 0,
    soundWaves: [],
    nextSoundWaveId: 1,
    soundStepAccum: 0,
    radioBackupCooldown: 0,
    secretSpotActive: false,
    secretSpotX: 0,
    secretSpotZ: 0,
    secretSpotTimer: 0,
    secretSpotCooldown: 13.0,
    secretSpotPairIds: null,
    happeningCooldown: 26.0,
    happeningTimer: 0,
    activeHappening: '',
    vipBonusActive: false,
    eventRomanceBonus: false,
    eventSnapBonus: false,
    fanClubActive: false,
    lovePentagonAwarded: false,
    loveSquareAwarded: false,
    rumorChainCount: 0,
    rumorChainTimer: 0,
    rumorCardAwarded: false,
    chaosHeat: 0,
    chaosCarnivalTimer: activeDirective === 'triple_fever' ? 12.0 : 0,
    bodyguardName: '',
    launchTimer:
      playMode === 'action_gym' ? 0 : FEEL_TUNING.launchBeatDurationSec,
    lastLaunchLabel: playMode === 'action_gym' ? '' : 'READY',
    prevAmbushKey: false,
    prevRomanceKey: false,
    prevCycleKey: false,
    prevLetterKey: false,
    prevCamKey: false,
    prevFlashKey: false,
    flashCooldown: 0,
    duelActive: false,
    duelTimer: 0,
    duelRivalId: null,
    duelRivalName: '',
    dojoStep: 1,
    everAlerted: false,
    elapsedSec: 0,
    feverActive: false,
    allyName: '',
    cartX: stage.cartPos[0],
    cartZ: stage.cartPos[1],
    boxX: stage.boxPos[0],
    boxZ: stage.boxPos[1],
    inCardboardBox: false,
    tunnelDigs: 0,
    tunnelCooldown: 0,
    coffeeCooldown: 14.0,
    coffeeTimer: 0,
    coffeeEavesdropped: false,
    celebrating: false,
    celebrationTimer: 0,
    shutterPulseTimer: 0,
    pendingVictoryScore: 0,
    pendingNextStatus: 'LEVEL_COMPLETE',
    stageScoop: 0,
    snacks:
      playMode === 'action_gym'
        ? 9
        : 2 + (omikujiLuck === 'chukichi' ? 2 : 0) + (selectedPartner ? 1 : 0),
    roses:
      playMode === 'action_gym'
        ? 5
        : noGad
          ? 0
          : upgrades.rose_starter +
            (activeDirective === 'romance_surge' ? 1 : 0) +
            (omikujiLuck === 'daikichi' ? 1 : 0),
    bananas:
      playMode === 'action_gym'
        ? 5
        : noGad
          ? 0
          : 1 +
            (activeDirective === 'banana_jackpot'
              ? 2
              : activeDirective === 'speed_blitz'
                ? 1
                : 0) +
            (omikujiLuck === 'shokichi' ? 2 : 0),
    waxes: noGad ? 0 : starterBase + upgrades.wax_bucket,
    smokes: noGad ? 0 : 1 + upgrades.smoke_perfume,
    firecrackers: noGad ? 0 : starterBase + (upgrades.firecracker_pack ?? 0),
    paperPlanes: noGad ? 0 : starterBase + (upgrades.paper_plane_pack ?? 0),
    holos: noGad ? 0 : starterBase + (upgrades.holo_projector ?? 0),
    magnets: noGad
      ? 0
      : starterBase +
        (upgrades.magnet_arm ?? 0) +
        (activeDirective === 'magnetic_storm' ? 2 : 0),
    megaphones: noGad
      ? 0
      : starterBase +
        (upgrades.love_megaphone ?? 0) +
        (activeDirective === 'love_amp' ? 2 : 0),
    springBoots: noGad ? 0 : starterBase + (upgrades.spring_boots_pack ?? 0),
    cloaks: noGad ? 0 : starterBase + (upgrades.invis_cloak ?? 0),
    peppers: noGad ? 0 : starterBase + (upgrades.pepper_pack ?? 0),
    rubberChickens: noGad
      ? 0
      : starterBase +
        (upgrades.rubber_chicken_pack ?? 0) +
        (activeDirective === 'chicken_festival' ? 2 : 0),
    bubbleMachines: noGad
      ? 0
      : starterBase +
        (upgrades.bubble_machine_pack ?? 0) +
        (activeDirective === 'love_amp' ? 1 : 0) +
        craftedBonus.bubble,
    whoopees: noGad
      ? 0
      : starterBase + (upgrades.whoopee_pack ?? 0) + craftedBonus.whoopee,
    confettis: noGad
      ? 0
      : starterBase + (upgrades.confetti_pack ?? 0) + craftedBonus.confetti,
    discoBalls: noGad
      ? 0
      : starterBase + (upgrades.disco_ball_pack ?? 0) + craftedBonus.disco,
    grapples: noGad
      ? 0
      : starterBase + (upgrades.grapple_pack ?? 0) + craftedBonus.grapple,
    mirrorShields: noGad
      ? 0
      : starterBase + (upgrades.mirror_shield_pack ?? 0) + craftedBonus.shield,
    cloakTimer: 0,
    mirrorShieldTimer: 0,
    hackTimer: activeDirective === 'clairvoyance_eye' ? 15.0 : 0,
    rollTimer: 0,
    rollCooldown: 0,
    rollVx: 0,
    rollVz: 0,
    whistleCooldown: 0,
    poseCooldown: 0,
    slowMoTimer: 0,
    conveyorsReversed: false,
    shutterTimer: 0,
    bellClockAccum: 0,
    weatherShiftDone: false,
    usedGimmickIds: [],
    gimmickCooldown: 0,
    graffitiCollected: graffitiCollectedInitially,
    boardPos: [
      Math.max(-stage.arenaHalfSize + 4.0, Math.min(-3.4, -stage.arenaHalfSize * 0.34)),
      -stage.arenaHalfSize + 0.16,
    ],
    boardPhotoCount: 0,
    boardFreshTimer: 0,
    spaHealAccum: 0,
    inStatuePose: false,
    inSpotlightBonus: false,
    onVipCarpet: false,
    binoWideTimer: 0,
    tvLiveTimer: 0,
    poetBuffTimer: 0,
    usedAnimalIds: [],
    standoffCooldown: 8.0,
    boxCoffeeCooldown: 4.0,
    comboApplauseDone: false,
    forgiveUsed: false,
    heartbeatAccum: 0,
    pianoCooldown: 0,
    decoys: upgrades.decoy_mannequin,
    magnetBeamTimer: 0,
    magnetTargetX: 0,
    magnetTargetZ: 0,
    megaphoneWaveTimer: 0,
    springHopTimer: 0,
    springHopVx: 0,
    springHopVz: 0,
    luckyCatTimer: activeDirective === 'cat_paradise' ? 30 : 0,
    goldenTimeTimer: activeDirective === 'golden_lens' ? 30 : 0,
    goldenTimeCooldown: 0,
    catX: -stage.arenaHalfSize * 0.32,
    catZ: stage.arenaHalfSize * 0.36,
    catRotY: 0,
    catPetCooldown: 0,
    chickenX: stage.arenaHalfSize * 0.34,
    chickenZ: stage.arenaHalfSize * 0.32,
    chickenRotY: 0,
    chickenPanicTimer: 0,
    chickenDirX: 1,
    chickenDirZ: 0,
    horseX: stage.arenaHalfSize * 0.25,
    horseZ: -stage.arenaHalfSize * 0.25,
    horseRotY: 0,
    horsePetCooldown: 0,
    secretSwitchPos: [-stage.arenaHalfSize * 0.44, 0.2],
    secretGateTimer: 0,
    secretSwitchScored: false,
    droneCooldown: 24.0,
    droneDrop: {
      active: false,
      phase: 'flying',
      droneX: -18,
      droneZ: 0,
      crateX: 0,
      crateY: 6,
      crateZ: 0,
    },
    readerLove: 12,
    directorRage: 8,
    snsBuzz: activeDirective === 'triple_fever' ? 100 : 10,
    bounceArcTimer: 0,
    comedyDisguise: effChallenges.includes('no_disguise')
      ? 'none'
      : starterDisguise,
    comedyDisguiseTimer:
      !effChallenges.includes('no_disguise') && starterDisguise !== 'none'
        ? 45
        : 0,
    djHypeTimer: 0,
    hasGoldenSpoon: false,
    platinumLetterBuff: false,
    laserHitCooldown: 0,
    crowdMobAwarded: false,
    safeClues: 0,
    safeCluesNeeded: 2,
    safeOpened: false,
    wantedLevel: effChallenges.includes('double_wanted') ? 5 : 0,
    wantedDecayTimer: 0,
    destinedPairDone: false,
    romanceCount: 0,
    ambushCount: 0,
    bribeCount: 0,
    coupleCount: 0,
    triangleCount: 0,
    scuffleCount: 0,
    lureCount: 0,
    dogTameCount: 0,
    bestShotCount: 0,
    directorHit: false,
    broadcastUsed: false,
    musicalAwarded: false,
    impersonatorCardAwarded: false,
    missionCompleted: false,
    alignment: initialAlignment,
    fameMilestoneAwarded: Math.abs(initialAlignment) >= 40,
    comboCount: 0,
    comboTimer: 0,
    blackoutTimer: 0,
    breakerCooldown: 0,
    broadcastTimer: 0,
    micCooldown: 0,
    ductCooldown: 0,
    ripplePhase: 0,
    isHiding: false,
    hideTimer: 0,
    hideWallId: null,
    hideReturnX: stage.spawnPos[0],
    hideReturnZ: stage.spawnPos[1],
    disguiseRank:
      outfit === 'legend_paparazzi' && !effChallenges.includes('no_disguise')
        ? 1
        : 0,
    disguiseTimer:
      outfit === 'legend_paparazzi' && !effChallenges.includes('no_disguise')
        ? 15
        : 0,
    batonTimer: 0,
    speedBoostTimer: 0,
    mailboxUnlocked: false,
    timer:
      playMode === 'paparazzi_safari'
        ? 75
        : activePuzzle
          ? activePuzzle.timeLimit
          : playMode === 'sprint_60' || playMode === 'tag_60'
            ? 60
            : Math.round(
                (getConfig('timeLimit') + (stage.level - 1) * 10) *
                  (effChallenges.includes('tiny_time') ? 0.65 : 1.0),
              ),
    lives: effChallenges.includes('no_damage')
      ? 1
      : difficulty === 'casual'
        ? getConfig('startingLives') + 1
        : getConfig('startingLives'),
    lastHeadline: lang === 'en' ? stage.subtitleEn : stage.subtitle,
    lastHeadlineTone: 'goal',
    alertCount: 0,
    statsSyncAccum: 0,
    timerSecondAccum: 0,
    nextLureId: 1,
    finished: false,
  };
}
