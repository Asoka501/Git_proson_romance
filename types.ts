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
  | 'sleepy_guard'
  | 'warden'
  | 'director'
  | 'boss_inmate'
  | 'informant'
  | 'rival_paparazzi'
  | 'magician'
  | 'junior_reporter'
  | 'radio_dj'
  | 'clean_bot'
  | 'gossip_chef'
  | 'hacker_inmate'
  | 'detective_inmate'
  | 'poet_inmate'
  | 'tv_anchor'
  | 'fortune_teller'
  | 'acrobat_inmate'
  | 'vip_rich'
  | 'inspector_boss'
  | 'camera_mechanic'
  | 'weather_caster';

export type StageAnimalKind =
  | 'pigeon_poppo'
  | 'nap_panda'
  | 'slide_penguin'
  | 'capybara_yuzu'
  | 'hop_bunny';

export interface StageAnimalSpec {
  id: string;
  kind: StageAnimalKind;
  x: number;
  z: number;
  nameJa: string;
  nameEn: string;
}

export type ChallengeModifierId =
  | 'no_damage'
  | 'romance_only'
  | 'no_disguise'
  | 'no_gadgets'
  | 'speed_guards'
  | 'double_wanted'
  | 'tiny_time'
  | 'ghost_strict';

export type EndingId =
  | 'true_press_god'
  | 'forbidden_romance'
  | 'justice_hero'
  | 'notorious_phantom'
  | 'chaos_carnival'
  | 'moon_legend'
  | 'speedrun_flash'
  | 'survival_king';

export type ComedyDisguiseId =
  | 'none'
  | 'chef'
  | 'doctor'
  | 'janitor'
  | 'ninja'
  | 'noble'
  | 'astronaut'
  | 'mascot';

export type NpcMood =
  | 'patrol'
  | 'suspicious'
  | 'alert'
  | 'salute'
  | 'ally'
  | 'bodyguard'
  | 'dancing'
  | 'spectator'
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
  /** v10.0 Idea #2: 1-Tap Permanent Hall-of-Fame Scrapbook Pin */
  pinned?: boolean;
}

export type GuardTrait =
  | 'clumsy'
  | 'hotblooded'
  | 'romantic'
  | 'foodie'
  | 'music_lover'
  | 'cat_lover'
  | 'eagle_eye'
  | 'sleepyhead'
  | 'showoff'
  | 'sprinter'
  | 'scaredy'
  | 'coffee_fan'
  | 'gem_lover'
  | 'strict_salute'
  | 'neat_freak'
  | 'lost_wanderer';

export type PaperStyle =
  | 'vintage'
  | 'white'
  | 'pink'
  | 'vip_gold'
  | 'cyber_tabloid'
  | 'sakura_special';

export type ShakeLevel = 'off' | 'low' | 'normal';

export interface MvpSummary {
  nameJa: string;
  nameEn: string;
  role: NpcRole | 'k9';
  count: number;
  quoteJa: string;
  quoteEn: string;
}

export type SeasonTheme =
  | 'none'
  | 'sakura'
  | 'halloween'
  | 'christmas'
  | 'summer';

export interface HallOfFameEntry {
  id: number;
  date: string;
  score: number;
  stageName: string;
  outfitId: PlayerOutfitId;
  rankTitle: string;
  headline: string;
}

export type DailyMissionKind =
  | 'romance_3'
  | 'ambush_2'
  | 'pet_cat'
  | 'use_gadget'
  | 'live_snap'
  | 'clear_night';

export interface DailyMissionState {
  dateKey: string;
  completed: DailyMissionKind[];
  claimed: DailyMissionKind[];
}

export type OmikujiLuckId = 'daikichi' | 'chukichi' | 'shokichi';

export interface OmikujiState {
  dateKey: string;
  luck: OmikujiLuckId;
}

export type GadgetMode =
  | 'auto'
  | 'rose'
  | 'whoopee_cushion'
  | 'confetti_cannon'
  | 'disco_ball'
  | 'grapple_hook'
  | 'mirror_shield'
  | 'rubber_chicken'
  | 'bubble_machine'
  | 'cloak'
  | 'pepper_bomb'
  | 'spring_boots'
  | 'megaphone'
  | 'magnet'
  | 'paper_plane'
  | 'holo'
  | 'smoke'
  | 'firecracker'
  | 'banana'
  | 'wax'
  | 'decoy'
  | 'snack';

export type TouchButtonSize = 'sm' | 'md' | 'lg';
export type TouchLayoutPreset = 'standard' | 'onehand' | 'tablet';

export type LetterType =
  | 'love'
  | 'gossip'
  | 'promo'
  | 'fan_mail'
  | 'breakup'
  | 'extort'
  | 'bribe_deal';

export type CameraPreset =
  | 'normal'
  | 'wide'
  | 'close'
  | 'shoulder'
  | 'first_person'
  | 'inspect';

export type WeatherPreset = 'midnight' | 'sunset' | 'storm' | 'neon';

export type AccessorySlot = 'head' | 'face' | 'back' | 'buddy';

export type AccessoryId =
  | 'none'
  | 'shades'
  | 'rose_mouth'
  | 'crown'
  | 'halo'
  | 'angel_wings'
  | 'detective_glass'
  | 'star_shades'
  | 'press_hat'
  | 'devil_wings'
  | 'bowtie'
  | 'shoulder_cat'
  | 'shoulder_pigeon'
  | 'monocle'
  | 'heart_earrings'
  | 'flower_crown'
  | 'cyber_visor'
  | 'golden_cape'
  | 'panda_hood'
  | 'mini_ufo';

export interface AccessoryLoadout {
  head: AccessoryId;
  face: AccessoryId;
  back: AccessoryId;
  buddy: AccessoryId;
}

export type BingoCellId =
  | 'rendezvous'
  | 'ambush'
  | 'slip_trap'
  | 'eavesdrop'
  | 'blackout'
  | 'broadcast'
  | 'live_snap'
  | 'flashbang'
  | 'k9_or_safe';

export type DifficultyMode = 'casual' | 'normal' | 'hell';

export type PlayMode =
  | 'story'
  | 'free_chaos'
  | 'dojo'
  | 'action_gym'
  | 'weekly_seed'
  | 'boss_rush'
  | 'sprint_60'
  | 'tag_60'
  | 'infinite_dungeon'
  | 'puzzle_stealth'
  | 'paparazzi_safari'
  | 'boss_gauntlet';

export type LightingTintId =
  | 'default'
  | 'noir_blue'
  | 'sakura_pink'
  | 'golden_hour'
  | 'cyber_neon'
  | 'emerald_matrix';

export type StageGimmickKind =
  | 'revolving_door'
  | 'hydraulic_lift'
  | 'conveyor_lever'
  | 'rail_trolley'
  | 'teleporter'
  | 'ice_slide'
  | 'aerial_zip'
  | 'rotating_stage'
  | 'mail_belt'
  | 'cushion_wall'
  | 'hide_prop'
  | 'puddle_creak'
  | 'steam_vent'
  | 'magic_door'
  | 'wet_slip_valve'
  | 'mirror_wall'
  | 'shutter_button'
  | 'breakable_crate'
  | 'trapdoor'
  | 'statue_pose'
  | 'icicle_drop'
  | 'secret_vault'
  | 'sensor_light'
  | 'call_bell'
  | 'binocular_point'
  | 'wind_fan'
  | 'spotlight_zone'
  | 'vip_carpet'
  | 'dance_tile'
  | 'aroma_lure'
  | 'hourglass_switch'
  | 'hack_terminal'
  | 'wishing_fountain'
  | 'pedal_gen'
  | 'antenna_tower'
  | 'spa_heal'
  | 'mirror_flash'
  | 'bell_clock'
  | 'printing_press'
  | 'sakura_whirlwind';

export interface StageGimmickSpec {
  id: string;
  kind: StageGimmickKind;
  x: number;
  z: number;
  targetX?: number;
  targetZ?: number;
  labelJa: string;
  labelEn: string;
  color?: string;
}

export type DirectiveCardId =
  | 'speed_blitz'
  | 'triple_rumor'
  | 'banana_jackpot'
  | 'romance_surge'
  | 'shadow_ninja'
  | 'cat_paradise'
  | 'chicken_festival'
  | 'magnetic_storm'
  | 'love_amp'
  | 'golden_lens'
  | 'clairvoyance_eye'
  | 'triple_fever';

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

export type StageRank = 'SSS' | 'SS' | 'S' | 'A' | 'B';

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
  | 'decoy_mannequin'
  | 'wax_bucket'
  | 'smoke_perfume'
  | 'firecracker_pack'
  | 'paper_plane_pack'
  | 'holo_projector'
  | 'magnet_arm'
  | 'love_megaphone'
  | 'spring_boots_pack'
  | 'invis_cloak'
  | 'pepper_pack'
  | 'rubber_chicken_pack'
  | 'bubble_machine_pack'
  | 'whoopee_pack'
  | 'confetti_pack'
  | 'disco_ball_pack'
  | 'grapple_pack'
  | 'mirror_shield_pack';

export type UpgradeLevels = Record<UpgradeId, number>;

export type AchievementId =
  | 'ghost_clear'
  | 'banana_master'
  | 'director_romance'
  | 's_rank_star'
  | 'foil_collector'
  | 'album_god'
  | 'paper_sniper'
  | 'dj_fever_king'
  | 'challenge_master'
  | 'sakura_escape'
  | 'space_shuttle_clear'
  | 'rainbow_god_24'
  | 'chicken_commander'
  | 'cat_bestie'
  | 'drone_hunter'
  | 'megaphone_maestro'
  | 'buzzer_miracle'
  | 'grand_tour_13'
  | 'night_20_moon'
  | 'puzzle_master_5'
  | 'gadget_crafter_pro'
  | 'safari_photo_pro'
  | 'infinite_b5'
  | 'ending_collector_8';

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
  | 'ocean_panic'
  | 'flashbang_escape'
  | 'wax_wipeout'
  | 'sky_parachute_escape'
  | 'rose_smoke_phantom'
  | 'justice_hero'
  | 'love_triangle'
  | 'director_impersonator'
  | 'shutter_duel_win'
  | 'hypno_disco_chorus'
  | 'director_scandal'
  | 'prison_musical'
  | 'crowd_panic_mob'
  | 'ice_castle_escape'
  | 'firecracker_chaos'
  | 'junior_haru_assist'
  | 'boss_rush_champion'
  | 'space_shuttle_escape'
  | 'sweeper_bot_short'
  | 'holo_decoy_prank'
  | 'sakura_balloon_romance'
  | 'drone_supply_heist'
  | 'mascot_cat_miracle'
  | 'megaphone_love_chorus'
  | 'buzzer_beater_scoop'
  | 'undersea_sub_escape'
  | 'orient_express_heist'
  | 'circus_bigtop_chaos'
  | 'invis_cloak_phantom'
  | 'ninja_kite_escape'
  | 'sky_jungle_heist'
  | 'heart_bubble_fever'
  | 'love_square_chaos'
  | 'clock_gear_escape'
  | 'pyramid_pharaoh_scoop'
  | 'sweets_choco_heist'
  | 'library_secret_vault'
  | 'lunar_rover_escape'
  | 'infinite_dungeon_king'
  | 'inspector_grande_scoop'
  | 'panda_peace_hug'
  | 'live_tv_broadcast'
  | 'grand_cast_parade'
  | 'whoopee_embarrassment'
  | 'disco_prison_fever'
  | 'phantom_grapple_heist'
  | 'master_gadget_crafter'
  | 'guard_fan_club'
  | 'love_pentagon_bigbang'
  | 'rumor_domino_chain'
  | 'midnight_credits_roll'
  | 'comic_4panel_extra'
  | 'grand_press_archive_60';

export type PlayerOutfitId =
  | 'default'
  | 'detective_coat'
  | 'gold_suit'
  | 'sakura_kimono'
  | 'cyber_neon_jacket'
  | 'legend_paparazzi'
  | 'royal_tuxedo'
  | 'phantom_ninja'
  | 'disco_star'
  | 'rainbow_emperor';

export type CustomPaletteId =
  | 'outfit_default'
  | 'sakura_pink'
  | 'cyber_cyan'
  | 'midnight_gold'
  | 'emerald_phantom'
  | 'crimson_royal'
  | 'aurora_prism'
  | 'velvet_wine'
  | 'moonlight_silver'
  | 'pastel_macaron';

export interface RadarBlip {
  x: number; // normalized -1..1
  z: number; // normalized -1..1
  kind:
    | 'player'
    | 'guard'
    | 'director'
    | 'rival'
    | 'ally'
    | 'drama'
    | 'dog'
    | 'breaker'
    | 'mic'
    | 'safe'
    | 'duct'
    | 'drone'
    | 'switch'
    | 'bell'
    | 'extinguisher'
    | 'golden_film'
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
  kind:
    | 'wall'
    | 'bars'
    | 'table'
    | 'locker'
    | 'pillar'
    | 'desk'
    | 'crate'
    | 'crawl_duct';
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

export interface LaserGateSpec {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  period: number;
  phase: number;
}

export interface PickupSpec {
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
}

export interface IceZoneSpec {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface ConveyorBeltSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  vx: number;
  vz: number;
}

export interface BouncePadSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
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
  floorType:
    | 'cellblock'
    | 'courtyard'
    | 'warden'
    | 'helipad'
    | 'ferry'
    | 'airship'
    | 'museum'
    | 'ice_castle'
    | 'sakura_spa'
    | 'space_station'
    | 'undersea_dome'
    | 'orient_train'
    | 'circus_tent'
    | 'ninja_mansion'
    | 'sky_jungle'
    | 'clock_tower'
    | 'gold_pyramid'
    | 'sweets_factory'
    | 'grand_library'
    | 'lunar_base';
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
  lasers?: LaserGateSpec[];
  iceZones?: IceZoneSpec[];
  spaZones?: IceZoneSpec[];
  conveyors?: ConveyorBeltSpec[];
  bouncePads?: BouncePadSpec[];
  pianoPos?: [number, number];
  hasRoyalHorse?: boolean;
  gimmicks?: StageGimmickSpec[];
  animals?: StageAnimalSpec[];
  graffitiPos?: [number, number];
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
  elapsedSec?: number;
}

export interface PrisonStats {
  stageScoop: number;
  targetScoop: number;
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
  cloakTimer: number;
  mirrorShieldTimer: number;
  hackTimer: number;
  rollCooldown: number;
  whistleCooldown: number;
  poseCooldown: number;
  offscreenArrowAngle: number | null;
  offscreenArrowLabel: string;
  nearPiano: boolean;
  nearGimmick: boolean;
  nearAnimal: boolean;
  nearChicken: boolean;
  nearGraffiti: boolean;
  slowMoTimer: number;
  nearGimmickLabel: string;
  graffitiCollectedThisStage: boolean;
  infiniteFloor: number;
  tvLiveTimer: number;
  poetBuffTimer: number;
  partnerCheerUsed: boolean;
  fanClubActive: boolean;
  rumorChainCount: number;
  chaosHeat: number; // 0..100
  chaosCarnivalTimer: number;
  decoys: number;
  luckyCatTimer: number;
  goldenTimeTimer: number;
  isMoving: boolean;
  secretGateOpen: boolean;
  readerLove: number; // 0..100
  directorRage: number; // 0..100
  snsBuzz: number; // 0..100
  comedyDisguise: ComedyDisguiseId;
  comedyDisguiseTimer: number;
  djHypeTimer: number;
  hasGoldenSpoon: boolean;
  platinumLetterBuff: boolean;
  onIceZone: boolean;
  inSmokeCloud: boolean;
  flashReady: boolean;
  flashCooldown: number;
  duelActive: boolean;
  duelTimer: number;
  duelRivalName: string;
  inCardboardBox: boolean;
  nearCardboardBox: boolean;
  tunnelDigs: number;
  nearTunnel: boolean;
  nearEavesdrop: boolean;
  coffeeBreakActive: boolean;
  celebrationActive: boolean;
  dojoStep: number;
  elapsedSec: number;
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
  saluteCheckActive: boolean;
  saluteCheckTimer: number;
  saluteCheckNpcName: string;
  controlRoomOverridden: boolean;
  fakeAlarmCooldown: number;
  draggingNpcName: string;
  canBluffNpcName: string;
  shiftChangeActive: boolean;
  wetShoesActive: boolean;
  urgentOrderText: string;
  urgentOrderTimer: number;
  rivalRaceText: string;
  rivalRaceProgress: number;
  bossPhaseActive: boolean;
  bossPhaseBanner: boolean;
  bossPhaseName: string;
  bodiesHiddenCount: number;
  urgentOrdersDone: number;
  dangerArcAngle: number | null;
  dangerArcIntensity: number;
  closeCallActive: boolean;
  closeCallCount: number;
  usingGamepad: boolean;
  viralLikes: number;
  viralTrendTag: string;
  viralFeverTimer: number;
  shurabaChainCount: number;
  /** v9.2 Idea #4: Consecutive Love Letter Cupid Chain counter */
  cupidChainCount: number;
  /** v8.6 Idea #1: Golden Frame Shutter-Chance Alert */
  goldenFrameActive: boolean;
  goldenFrameLabel: string;
  /** v8.6 Idea #3: Tonight's 3-Line Photo Scoop Bingo */
  photoMissions: Array<{id: string; labelJa: string; labelEn: string; done: boolean}>;
  lastHeadline: string;
  lastHeadlineTone: ScoopTone;
  alertCount: number;
  nearbyPrompt: string;
  radarBlips: RadarBlip[];
}
