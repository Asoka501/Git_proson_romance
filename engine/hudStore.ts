/**
 * Idea #2 — Isolated High-Frequency HUD External Store (`v7.30`)
 * Decouples ~5–8Hz live gameplay HUD telemetry (`PrisonStats`) from the monolithic `App.tsx`
 * root component using React 18 `useSyncExternalStore`, preventing full-App re-render storms!
 */
import {useSyncExternalStore} from 'react';
import {STAGES} from '../constants';
import type {GadgetMode, PrisonStats} from '../types';

export const DEFAULT_PRISON_STATS: PrisonStats = {
  stageScoop: 0,
  targetScoop: STAGES[0].targetScoop,
  snacks: 2,
  roses: 0,
  bananas: 1,
  waxes: 1,
  smokes: 1,
  firecrackers: 1,
  paperPlanes: 1,
  holos: 1,
  magnets: 1,
  megaphones: 1,
  springBoots: 1,
  cloaks: 1,
  peppers: 1,
  rubberChickens: 1,
  bubbleMachines: 1,
  whoopees: 1,
  confettis: 1,
  discoBalls: 1,
  grapples: 1,
  mirrorShields: 1,
  cloakTimer: 0,
  mirrorShieldTimer: 0,
  hackTimer: 0,
  rollCooldown: 0,
  whistleCooldown: 0,
  poseCooldown: 0,
  offscreenArrowAngle: null,
  offscreenArrowLabel: '',
  nearPiano: false,
  nearGimmick: false,
  nearAnimal: false,
  nearChicken: false,
  nearGraffiti: false,
  slowMoTimer: 0,
  nearGimmickLabel: '',
  graffitiCollectedThisStage: false,
  infiniteFloor: 1,
  tvLiveTimer: 0,
  poetBuffTimer: 0,
  partnerCheerUsed: true,
  fanClubActive: false,
  rumorChainCount: 0,
  chaosHeat: 0,
  chaosCarnivalTimer: 0,
  decoys: 0,
  luckyCatTimer: 0,
  goldenTimeTimer: 0,
  isMoving: false,
  secretGateOpen: false,
  readerLove: 12,
  directorRage: 8,
  snsBuzz: 10,
  comedyDisguise: 'none',
  comedyDisguiseTimer: 0,
  djHypeTimer: 0,
  hasGoldenSpoon: false,
  platinumLetterBuff: false,
  onIceZone: false,
  inSmokeCloud: false,
  flashReady: true,
  flashCooldown: 0,
  duelActive: false,
  duelTimer: 0,
  duelRivalName: '',
  inCardboardBox: false,
  nearCardboardBox: false,
  tunnelDigs: 0,
  nearTunnel: false,
  nearEavesdrop: false,
  coffeeBreakActive: false,
  celebrationActive: false,
  dojoStep: 1,
  elapsedSec: 0,
  safeClues: 0,
  safeCluesNeeded: 2,
  safeOpened: false,
  nearSafe: false,
  wantedLevel: 0,
  destinedPairLabel: '',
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
  missionCompleted: false,
  missionLabel: STAGES[0].mission.titleJa,
  alignment: 0,
  fameBonusActive: false,
  comboCount: 0,
  comboMult: 1,
  comboRemainRatio: 0,
  feverActive: false,
  allyName: '',
  bodyguardName: '',
  activeHappening: '',
  activeGadget: 'auto',
  activeLetter: 'love',
  blackoutTimer: 0,
  breakerReady: true,
  nearBreaker: false,
  nearMic: false,
  micReady: true,
  broadcastTimer: 0,
  nearDuct: false,
  ductReady: true,
  isHiding: false,
  nearHideSpot: false,
  nearNpc: false,
  liveSnapReady: false,
  liveSnapQuality: 0,
  liveSnapTargetLabel: '',
  disguiseRank: 0,
  hasGuardCap: false,
  hasBaton: false,
  mailboxUnlocked: false,
  disguiseTimer: 0,
  saluteCheckActive: false,
  saluteCheckTimer: 0,
  saluteCheckNpcName: '',
  controlRoomOverridden: false,
  fakeAlarmCooldown: 0,
  draggingNpcName: '',
  canBluffNpcName: '',
  shiftChangeActive: false,
  wetShoesActive: false,
  urgentOrderText: '',
  urgentOrderTimer: 0,
  rivalRaceText: '',
  rivalRaceProgress: 0,
  bossPhaseActive: false,
  bossPhaseBanner: false,
  bossPhaseName: '',
  bodiesHiddenCount: 0,
  urgentOrdersDone: 0,
  dangerArcAngle: null,
  dangerArcIntensity: 0,
  closeCallActive: false,
  closeCallCount: 0,
  usingGamepad: false,
  viralLikes: 0,
  viralTrendTag: '',
  viralFeverTimer: 0,
  shurabaChainCount: 0,
  cupidChainCount: 0,
  goldenFrameActive: false,
  goldenFrameLabel: '',
  photoMissions: [],
  lastHeadline: '',
  lastHeadlineTone: 'goal',
  alertCount: 0,
  nearbyPrompt: '',
  radarBlips: [],
};

let currentHudStats: PrisonStats = DEFAULT_PRISON_STATS;
const hudListeners = new Set<() => void>();

export function getHudStatsSnapshot(): PrisonStats {
  return currentHudStats;
}

export function publishHudStats(next: PrisonStats): void {
  currentHudStats = next;
  hudListeners.forEach((cb) => cb());
}

export function subscribeHudStats(cb: () => void): () => void {
  hudListeners.add(cb);
  return () => {
    hudListeners.delete(cb);
  };
}

export function useHudStats(): PrisonStats {
  return useSyncExternalStore(subscribeHudStats, getHudStatsSnapshot);
}

export function computeGadgetSummary(
  stats: PrisonStats,
  activeGadget: GadgetMode,
): {totalCount: number; pillLabel: string} {
  const totalCount =
    stats.snacks +
    stats.roses +
    stats.bananas +
    stats.whoopees +
    stats.confettis +
    stats.discoBalls +
    stats.grapples +
    stats.mirrorShields +
    stats.rubberChickens +
    stats.bubbleMachines +
    stats.cloaks +
    stats.peppers +
    stats.springBoots +
    stats.megaphones +
    stats.magnets +
    stats.paperPlanes +
    stats.holos +
    stats.smokes +
    stats.firecrackers +
    stats.waxes +
    stats.decoys;

  const map: Record<GadgetMode, string> = {
    auto: `AUTO 🎒${totalCount}`,
    rose: `🌹×${stats.roses}`,
    whoopee_cushion: `💨×${stats.whoopees}`,
    confetti_cannon: `🎉×${stats.confettis}`,
    disco_ball: `🪩×${stats.discoBalls}`,
    grapple_hook: `🪝×${stats.grapples}`,
    mirror_shield: `🛡️×${stats.mirrorShields}`,
    rubber_chicken: `🐥×${stats.rubberChickens}`,
    bubble_machine: `🫧×${stats.bubbleMachines}`,
    cloak: `👻×${stats.cloaks}`,
    pepper_bomb: `🌶️×${stats.peppers}`,
    spring_boots: `👢×${stats.springBoots}`,
    megaphone: `📣×${stats.megaphones}`,
    magnet: `🧲×${stats.magnets}`,
    paper_plane: `✈️×${stats.paperPlanes}`,
    holo: `🪞×${stats.holos}`,
    smoke: `🌸×${stats.smokes}`,
    firecracker: `🧨×${stats.firecrackers}`,
    banana: `🍌×${stats.bananas}`,
    wax: `🧹×${stats.comedyDisguise === 'janitor' ? '∞' : stats.waxes}`,
    decoy: `🧍×${stats.decoys}`,
    snack: `🍪×${stats.snacks}`,
  };
  return {totalCount, pillLabel: map[activeGadget]};
}
