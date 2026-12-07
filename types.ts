// tslint:disable
/* eslint-disable */
export type Lang = 'ja' | 'en';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Position3D = [number, number, number];

export interface Entity3D {
  id: string | number;
  type?: string;
  position: Vec3 | Position3D;
  rotation?: Vec3 | Position3D;
  scale?: Vec3 | Position3D;
  velocity?: Vec3;
  active?: boolean;
  [key: string]: any;
}

export interface Particle {
  id: string | number;
  position: Vec3 | Position3D;
  velocity?: Vec3 | Position3D;
  life: number;
  maxLife: number;
  color?: string;
  size?: number;
  [key: string]: any;
}

export type NpcRole =
  | 'guard'
  | 'warden'
  | 'director'
  | 'boss_inmate'
  | 'informant'
  | 'rival_paparazzi';

export type NpcMood =
  | 'patrol'
  | 'suspicious'
  | 'alert'
  | 'salute'
  | 'ally'
  | 'bodyguard'
  | 'charmed'
  | 'rendezvous'
  | 'triangle'
  | 'bribed'
  | 'scuffle'
  | 'lured'
  | 'poach'
  | 'stunned';

export type HappeningKind = 'roll_call' | 'thunder_blackout' | 'vip_rush';

export interface TabloidIssue {
  id: number;
  headline: string;
  cardId: ScoopCardId;
  foil: boolean;
  customStamp?: string;
  score: number;
  stageName: string;
  issueNumber: number;
}

export type GadgetMode = 'auto' | 'rose' | 'banana' | 'decoy' | 'snack';

export type LetterType = 'love' | 'gossip' | 'promo';

export type CameraPreset = 'normal' | 'wide' | 'close';

export type DifficultyMode = 'casual' | 'normal' | 'hell';

export type PlayMode = 'story' | 'free_chaos';

export type DirectiveCardId =
  | 'speed_blitz'
  | 'triple_rumor'
  | 'banana_jackpot'
  | 'romance_surge'
  | 'shadow_ninja';

export interface CareerStats {
  totalScoopPts: number;
  totalRomances: number;
  totalAmbushes: number;
  totalBananaSlips: number;
  totalBestShots: number;
  totalEavesdrops: number;
  totalTunnelsDug: number;
  totalClears: number;
}

export type StageRank = 'S' | 'A' | 'B';

export interface StageRecord {
  bestScore: number;
  bestTimeSec: number; // elapsed seconds (lower is faster)
  rank: StageRank;
}

export type UpgradeId =
  | 'sneak_shoes'
  | 'pro_camera'
  | 'sweet_aroma'
  | 'rose_starter'
  | 'decoy_mannequin';

export type UpgradeLevels = Record<UpgradeId, number>;

export type AchievementId =
  | 'ghost_clear'
  | 'banana_master'
  | 'director_romance'
  | 's_rank_star'
  | 'foil_collector'
  | 'album_god';

export type DogMood = 'patrol' | 'alert' | 'tamed';

export type ScoopRarity = 'R' | 'SR' | 'SSR' | 'UR';

export type ScoopCardId =
  | 'forbidden_rendezvous'
  | 'phantom_heist'
  | 'k9_sweetheart'
  | 'cellblock_brawl'
  | 'blackout_kiss'
  | 'broadcast_prank'
  | 'rival_paparazzi_ko'
  | 'justice_hero'
  | 'love_triangle'
  | 'director_impersonator'
  | 'director_scandal'
  | 'prison_musical';

export type PlayerOutfitId = 'default' | 'gold_suit' | 'legend_paparazzi';

export interface RadarBlip {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  kind:
    | 'player'
    | 'guard'
    | 'director'
    | 'rival'
    | 'drama'
    | 'dog'
    | 'breaker'
    | 'mic'
    | 'safe'
    | 'duct'
    | 'postbox';
}

export interface LiveCommentItem {
  id: number;
  text: string;
  topPct: number;
  colorClass: string;
}

export interface RelationLink {
  id: number;
  from: string;
  to: string;
  kind: 'love' | 'triangle' | 'brawl' | 'rival' | 'salute';
}

export interface FloatingPopupItem {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  colorClass: string;
}

export interface WallBox {
  id: string;
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'wall' | 'bars' | 'table' | 'locker' | 'pillar' | 'desk' | 'crate';
}

export interface NpcSpec {
  id: string;
  name: string;
  nameEn: string;
  role: NpcRole;
  skinColor: string;
  clothesColor: string;
  pantsColor: string;
  heightScale: number;
  waypoints: Array<[number, number]>;
  speed: number;
  visionRange: number;
  visionHalfAngle: number; // radians
  lootItem: 'cap' | 'baton' | 'key' | 'snack' | 'director_badge' | 'pro_lens';
}

export interface DogSpec {
  id: string;
  name: string;
  nameEn: string;
  color: string;
  waypoints: Array<[number, number]>;
  speed: number;
  visionRange: number;
  visionHalfAngle: number;
}

export interface SecurityCameraSpec {
  id: string;
  x: number;
  z: number;
  range: number;
  halfAngle: number;
  rotSpeed: number;
  startAngle: number;
}

export interface PickupSpec {
  id: string;
  kind: 'snack' | 'letter' | 'rose' | 'banana';
  x: number;
  z: number;
}

export type StageMissionKind =
  | 'rendezvous'
  | 'tame_dog'
  | 'director_hit'
  | 'helipad_chaos';

export interface StageMissionSpec {
  kind: StageMissionKind;
  titleJa: string;
  titleEn: string;
  bonusPoints: number;
}

export interface StageDefinition {
  level: number;
  name: string;
  nameEn: string;
  subtitle: string;
  subtitleEn: string;
  themeBg: string;
  floorType: 'cellblock' | 'courtyard' | 'warden' | 'helipad';
  targetScoop: number;
  timeLimit: number;
  arenaHalfSize: number;
  spawnPos: [number, number];
  mailboxPos: [number, number];
  breakerPos: [number, number];
  micPos: [number, number];
  micRallyPos: [number, number];
  safePos: [number, number];
  cartPos: [number, number];
  boxPos: [number, number];
  tunnelPos: [number, number];
  tunnelExitPos: [number, number];
  breakSpotPos: [number, number];
  ducts: [[number, number], [number, number]];
  mission: StageMissionSpec;
  walls: WallBox[];
  npcs: NpcSpec[];
  dogs: DogSpec[];
  cameras: SecurityCameraSpec[];
  pickups: PickupSpec[];
  lampPositions: Array<[number, number, number]>;
}

export type ScoopTone =
  | 'romance'
  | 'ambush'
  | 'bribe'
  | 'alert'
  | 'goal'
  | 'justice'
  | 'blackout';

export interface ScoopFeedItem {
  id: number;
  headline: string;
  points: number;
  tone: ScoopTone;
  cardId?: ScoopCardId;
  rarity?: ScoopRarity;
  foil?: boolean;
}

export interface PrisonStats {
  stageScoop: number;
  targetScoop: number;
  snacks: number;
  roses: number;
  bananas: number;
  decoys: number;
  inCardboardBox: boolean;
  nearCardboardBox: boolean;
  tunnelDigs: number;
  nearTunnel: boolean;
  nearEavesdrop: boolean;
  coffeeBreakActive: boolean;
  celebrationActive: boolean;
  safeClues: number;
  safeCluesNeeded: number;
  safeOpened: boolean;
  nearSafe: boolean;
  wantedLevel: number; // 0..5
  destinedPairLabel: string;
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
  missionCompleted: boolean;
  missionLabel: string;
  alignment: number; // -100 (Infamy) .. +100 (Justice)
  fameBonusActive: boolean;
  comboCount: number;
  comboMult: number;
  comboRemainRatio: number; // 0..1 bar fill
  feverActive: boolean;
  allyName: string;
  bodyguardName: string;
  activeHappening: string;
  activeGadget: GadgetMode;
  activeLetter: LetterType;
  blackoutTimer: number;
  breakerReady: boolean;
  nearBreaker: boolean;
  nearMic: boolean;
  micReady: boolean;
  broadcastTimer: number;
  nearDuct: boolean;
  ductReady: boolean;
  isHiding: boolean;
  nearHideSpot: boolean;
  nearNpc: boolean;
  liveSnapReady: boolean;
  liveSnapQuality: number;
  liveSnapTargetLabel: string;
  disguiseRank: 0 | 1 | 2; // 0=none, 1=guard, 2=director
  hasGuardCap: boolean;
  hasBaton: boolean;
  mailboxUnlocked: boolean;
  disguiseTimer: number;
  lastHeadline: string;
  lastHeadlineTone: ScoopTone;
  alertCount: number;
  nearbyPrompt: string;
  radarBlips: RadarBlip[];
}
