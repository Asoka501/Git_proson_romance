// tslint:disable
/* eslint-disable */
import {
  Home,
  Info,
  Play,
  RotateCw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ACTION_GYM_STAGE,
  AVAILABLE_MUSIC_TRACKS,
  BOSS_RUSH_STAGE,
  DOJO_STAGE,
  STAGES,
  THEME,
  TOTAL_LEVELS,
  generateInfiniteDungeonStage,
  getConfig,
} from './constants';
import type {BodyType} from './engine/characterGeometries';
import type {RareCosplayId} from './engine/characterTextures';
import {
  createFrameTelemetry,
  type FrameTelemetry,
} from './engine/simTypes';
import type {DungeonMapSnapshot} from './components/DungeonMapOverlay';
import {
  CapturedPhotoGalleryModal,
  PhotoViewfinderOverlay,
  StagePhotoContactSheet,
} from './components/PhotoViewfinderOverlay';
import {PressClimaxOverlay} from './components/PressClimaxOverlay';
import {
  DamageVisionOverlay,
  DesktopTacticalDock,
  FirstNightMicroGuide,
  TabloidBreakingStamp,
  TabloidScoopPopup,
  TabloidTopHudBar,
} from './components/TabloidHud';
import type {
  CapturedTabloidPhoto,
  ViewfinderEvalResult,
} from './engine/photoScoring';
import {dynamicNoirBgm} from './engine/dynamicBgm';
import {getCardCoverAccent} from './engine/scoopCardPalette';
import {TABLOID_ANIMATION_CSS, TABLOID_TOKENS} from './ui/tabloidTheme';
import {Game} from './Game';
import {computeMorningHeadlineLocalized, getText} from './i18n';
import {createInitialInputSnapshot, type InputSnapshot} from './input';

// On-Demand Lazy Chunks (excluded from initial JS bundle; each mounted in its own <Suspense fallback={null}>!)
const DungeonMapOverlay = lazy(() =>
  import('./components/DungeonMapOverlay').then((m) => ({default: m.DungeonMapOverlay})),
);
const TelemetryHud = lazy(() =>
  import('./TelemetryHud').then((m) => ({default: m.TelemetryHud})),
);
const PhotoStudioModal = lazy(() =>
  import('./PhotoStudioModal').then((m) => ({default: m.PhotoStudioModal})),
);
const NewspaperScoopPhoto = lazy(() =>
  import('./NewspaperPhoto').then((m) => ({default: m.NewspaperScoopPhoto})),
);
const GadgetPaletteModal = lazy(() =>
  import('./QuickModals').then((m) => ({default: m.GadgetPaletteModal})),
);
const SoundTestModal = lazy(() =>
  import('./QuickModals').then((m) => ({default: m.SoundTestModal})),
);
const ArchiveTheaterModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.ArchiveTheaterModal})),
);
const CastParadeModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.CastParadeModal})),
);
const CheatSheetModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.CheatSheetModal})),
);
const Comic4PanelModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.Comic4PanelModal})),
);
const CreditsRollModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.CreditsRollModal})),
);
const DailyStampModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.DailyStampModal})),
);
const NewspaperExtrasPanel = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.NewspaperExtrasPanel})),
);
const PaperStyleSwatches = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.PaperStyleSwatches})),
);
const PassportModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.PassportModal})),
);
const RoadmapModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.RoadmapModal})),
);
const SponsorBreakModal = lazy(() =>
  import('./CelebrationModals').then((m) => ({default: m.SponsorBreakModal})),
);
import {
  ACCESSORIES,
  ACHIEVEMENTS,
  BINGO_CELLS,
  CAST_PROFILES,
  CHALLENGE_MODIFIERS,
  COMEDY_DISGUISES,
  CUSTOM_PALETTES,
  DAILY_REWARDS,
  DEFAULT_LOADOUT,
  DEFAULT_USER_PREFS,
  EMPTY_CRAFTED_BONUS,
  ENDINGS_CATALOG,
  MAX_SPONSOR_CLAIMS_PER_DAY,
  PINNABLE_GADGETS,
  PLAYER_OUTFITS,
  RARITY_STYLE,
  SCOOP_CARDS,
  SEASON_TRACK,
  SHOP_UPGRADES,
  STEALTH_PUZZLES,
  addCareerStats,
  bumpAffinity,
  bumpCastMetric,
  bumpGadgetMastery,
  computePaparazziAptitude,
  computeReporterRank,
  computeStageRank,
  countCompletedBingoLines,
  drawDailyOmikuji,
  exportSaveBackupCode,
  generateReaderMailReviews,
  getAccessorySlot,
  getMasteryTier,
  getMissingCardHints,
  getOutfitMeta,
  getScoopCardMeta,
  getTimeOfDayGreeting,
  getTodayDateKey,
  getTodaysThreeMissions,
  getWeeklySeedChallenge,
  importSaveBackupCode,
  incrementBananaSlipTotal,
  incrementSponsorClaimsToday,
  isWeekendBonusDay,
  loadAccessoryLoadout,
  loadAchievements,
  loadAffinityMap,
  loadAutoPauseBlur,
  loadBlindSpotGuide,
  loadCareerStats,
  loadCastMetrics,
  loadClearedPuzzles,
  loadColorblindMode,
  loadCraftedBonus,
  loadDailyLoginState,
  loadDailyMissionState,
  loadEcoMode,
  loadEdgeArrowMode,
  loadFinaleGiftClaimed,
  loadFixedStickMode,
  loadFoilAlbum,
  loadGadgetMastery,
  loadGraffitiFound,
  loadHallOfFame,
  loadHapticsEnabled,
  loadInfiniteBestFloor,
  loadLeftHandedMode,
  loadLightingTint,
  loadLowGraphicsMode,
  loadMaxUnlockedStage,
  loadOmikujiState,
  loadPaperName,
  loadPaperStyle,
  loadPenName,
  loadPinnedGadgets,
  loadPressStars,
  loadRtaBestSec,
  loadScoopBank,
  loadSeasonClaimedLevels,
  loadSeasonTheme,
  loadSelectedAccessory,
  loadSelectedOutfit,
  loadSelectedPalette,
  loadSelectedPartner,
  loadShakeLevel,
  loadSlimHudFade,
  loadSoftFlashMode,
  loadSponsorClaimsToday,
  loadSprintBestScore,
  loadStageRecords,
  loadStarterDisguise,
  loadTabloidShelf,
  loadTargetGuideMode,
  loadTouchButtonSize,
  loadUnlockedAccessories,
  loadUnlockedAlbum,
  loadUnlockedEndings,
  loadUnlockedPalettes,
  loadUpgrades,
  loadUserPrefs,
  loadVisualSfxMode,
  pickThreeDirectives,
  recordHallOfFame,
  resetAllLocalProgress,
  saveAccessoryLoadout,
  saveAchievements,
  saveAutoPauseBlur,
  saveBlindSpotGuide,
  saveClearedPuzzles,
  saveColorblindMode,
  saveCraftedBonus,
  saveDailyLoginState,
  saveDailyMissionState,
  saveEcoMode,
  saveEdgeArrowMode,
  saveFinaleGiftClaimed,
  saveFixedStickMode,
  saveFoilAlbum,
  saveGraffitiFound,
  saveHapticsEnabled,
  saveInfiniteBestFloor,
  saveLeftHandedMode,
  saveLightingTint,
  saveLowGraphicsMode,
  saveMaxUnlockedStage,
  savePaperName,
  savePaperStyle,
  savePenName,
  savePinnedGadgets,
  savePressStars,
  saveRtaBestSec,
  saveScoopBank,
  saveSeasonClaimedLevels,
  saveSeasonTheme,
  saveSelectedAccessory,
  saveSelectedOutfit,
  saveSelectedPalette,
  saveSelectedPartner,
  saveShakeLevel,
  saveSlimHudFade,
  saveSoftFlashMode,
  saveSprintBestScore,
  saveStageRecord,
  saveStarterDisguise,
  saveTabloidIssue,
  saveTargetGuideMode,
  saveTouchButtonSize,
  saveUnlockedAccessories,
  saveUnlockedAlbum,
  saveUnlockedEndings,
  saveUnlockedPalettes,
  saveUpgrades,
  saveUserPrefs,
  saveVisualSfxMode,
  triggerHaptic,
  type CastMetricEntry,
  type DailyLoginState,
  type DirectiveCardMeta,
} from './scoopAlbum';
import {
  TouchControlsOverlay,
  createTouchState,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import type {
  AccessoryId,
  AccessoryLoadout,
  AchievementId,
  BingoCellId,
  CameraPreset,
  CareerStats,
  ChallengeModifierId,
  ComedyDisguiseId,
  CustomPaletteId,
  DailyMissionKind,
  DailyMissionState,
  DifficultyMode,
  DirectiveCardId,
  EndingId,
  GadgetMode,
  HallOfFameEntry,
  Lang,
  LetterType,
  LightingTintId,
  LiveCommentItem,
  MvpSummary,
  OmikujiState,
  PaperStyle,
  PlayMode,
  PlayerOutfitId,
  PrisonStats,
  RadarBlip,
  RelationLink,
  ScoopCardId,
  ScoopFeedItem,
  ScoopRarity,
  ScoopTone,
  SeasonTheme,
  ShakeLevel,
  StageRecord,
  TabloidIssue,
  TouchButtonSize,
  UpgradeId,
  UpgradeLevels,
  WeatherPreset,
} from './types';
import {formatTime} from './utils';
import BackgroundMusic from './utils/bgm';
import {
  type AmbientSoundscapeId,
  GameState,
  MenuOverlay,
  gameAudio,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/sdk';

const DEFAULT_STATS: PrisonStats = {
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
  lastHeadline: '',
  lastHeadlineTone: 'goal',
  alertCount: 0,
  nearbyPrompt: '',
  radarBlips: [],
};

const FloorRadar = React.memo(function FloorRadar({
  blips,
  mailboxUnlocked,
  className = '',
}: {
  blips: RadarBlip[];
  mailboxUnlocked: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative rounded-xl bg-slate-950/80 border border-amber-400/50 shadow-lg overflow-hidden pointer-events-none select-none ${className}`}>
      {/* Subtle grid crosshair */}
      <div className="absolute inset-x-0 top-1/2 h-px bg-slate-700/50" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-slate-700/50" />
      {blips.map((b, idx) => {
        const leftPct = 50 + b.x * 44;
        const topPct = 50 + b.z * 44;
        if (b.kind === 'player') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border border-sky-400 shadow z-20"
            />
          );
        }
        if (b.kind === 'director') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10">
              👑
            </span>
          );
        }
        if (b.kind === 'drama') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10 animate-pulse">
              ♥
            </span>
          );
        }
        if (b.kind === 'breaker') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-yellow-300">
              ⚡
            </span>
          );
        }
        if (b.kind === 'mic') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-cyan-300">
              🎙️
            </span>
          );
        }
        if (b.kind === 'safe') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-amber-300">
              🔐
            </span>
          );
        }
        if (b.kind === 'rival') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-emerald-300">
              📷
            </span>
          );
        }
        if (b.kind === 'ally') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-400 border border-white"
            />
          );
        }
        if (b.kind === 'duct') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-teal-300">
              🌀
            </span>
          );
        }
        if (b.kind === 'drone') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[9px] leading-none z-10 animate-bounce">
              🎁
            </span>
          );
        }
        if (b.kind === 'switch') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[8px] leading-none text-yellow-300">
              ⭐
            </span>
          );
        }
        if (b.kind === 'postbox') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-sm border ${
                mailboxUnlocked
                  ? 'bg-emerald-400 border-white animate-pulse'
                  : 'bg-rose-500/70 border-rose-200'
              }`}
            />
          );
        }
        if (b.kind === 'dog') {
          return (
            <span
              key={idx}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-orange-400 border border-amber-100"
            />
          );
        }
        return (
          <span
            key={idx}
            style={{left: `${leftPct}%`, top: `${topPct}%`}}
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/90"
          />
        );
      })}
    </div>
  );
});

// ScandalWebChart moved to CelebrationModals.tsx with full dark-paper support

export default function App() {
  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const sharedInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.min(initialLevel, TOTAL_LEVELS);
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [lang, setLang] = useState<Lang>('ja');
  const t = getText(lang);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    timer: getConfig('timeLimit'),
    lives: getConfig('startingLives'),
    alignment: 0,
    romanceTotal: 0,
    ambushTotal: 0,
    bribeTotal: 0,
    coupleTotal: 0,
    triangleTotal: 0,
    scuffleTotal: 0,
    directorHitTotal: false,
    musicalTotal: false,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [gameKey, setGameKey] = useState(0);
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isAlbumOpen, setIsAlbumOpen] = useState(false);
  const [isPosterOpen, setIsPosterOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [isDailyOpen, setIsDailyOpen] = useState(false);
  const initialPrefs = useMemo(() => loadUserPrefs(), []);
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState(false);
  const [sponsorCountdown, setSponsorCountdown] = useState(3);
  const [sponsorBoostActive, setSponsorBoostActive] = useState(false);
  const [sponsorClaimsToday, setSponsorClaimsToday] = useState<number>(
    loadSponsorClaimsToday,
  );
  const [simpleHud, setSimpleHud] = useState(initialPrefs.simpleHud);
  const [showRadar, setShowRadar] = useState(initialPrefs.showRadar);
  const [largeHudText, setLargeHudText] = useState(initialPrefs.largeHudText);
  const [showBannerSlot, setShowBannerSlot] = useState(initialPrefs.showBannerSlot);
  const [balancedLoadout, setBalancedLoadout] = useState(initialPrefs.balancedLoadout);
  const [bgmVolume, setBgmVolume] = useState<number>(initialPrefs.bgmVolume);
  const [sfxVolume, setSfxVolume] = useState<number>(initialPrefs.sfxVolume);
  const [ambientVolume, setAmbientVolume] = useState<number>(initialPrefs.ambientVolume);
  const [ambientMode, setAmbientMode] = useState<'auto' | AmbientSoundscapeId>(
    initialPrefs.ambientMode,
  );
  const [stereoPanOn, setStereoPanOn] = useState<boolean>(initialPrefs.stereoPanOn);
  const [autoDuckOn, setAutoDuckOn] = useState<boolean>(initialPrefs.autoDuckOn);
  const [hapticsStrength, setHapticsStrength] = useState<'strong' | 'soft' | 'off'>(
    initialPrefs.hapticsStrength,
  );
  const [isSoundTestOpen, setIsSoundTestOpen] = useState<boolean>(false);
  const [isMapOpen, setIsMapOpen] = useState<boolean>(false);
  const mapOpenRef = useRef<boolean>(false);
  mapOpenRef.current = isMapOpen;
  const mapSnapshotRef = useRef<DungeonMapSnapshot | null>(null);
  const refreshMapSnapshotRef = useRef<(() => void) | null>(null);
  const toggleDungeonMap = useCallback(() => {
    gameAudio.playCrispClick();
    setIsMapOpen((v) => {
      const next = !v;
      if (next) refreshMapSnapshotRef.current?.();
      return next;
    });
  }, []);
  const [shoulderSide, setShoulderSide] = useState<1 | -1>(1);
  const cameraRecenterRequestRef = useRef(0);
  const [viewfinderActive, setViewfinderActive] = useState<boolean>(false);
  const [viewfinderZoom, setViewfinderZoom] = useState<number>(1.35);
  const viewfinderZoomRef = useRef<number>(1.35);
  viewfinderZoomRef.current = viewfinderZoom;
  const shutterRequestRef = useRef(0);
  const [viewfinderEval, setViewfinderEval] =
    useState<ViewfinderEvalResult | null>(null);
  const [viewfinderFlash, setViewfinderFlash] = useState<boolean>(false);
  const FILM_MAX_PER_NIGHT = 5;
  const [filmRemaining, setFilmRemaining] = useState<number>(FILM_MAX_PER_NIGHT);
  const filmRemainingRef = useRef<number>(FILM_MAX_PER_NIGHT);
  filmRemainingRef.current = filmRemaining;
  const [capturedPhotos, setCapturedPhotos] = useState<CapturedTabloidPhoto[]>(
    [],
  );
  const [stagePhotos, setStagePhotos] = useState<CapturedTabloidPhoto[]>([]);
  const [latestCapturedPhoto, setLatestCapturedPhoto] =
    useState<CapturedTabloidPhoto | null>(null);
  const [isPhotoGalleryOpen, setIsPhotoGalleryOpen] = useState<boolean>(false);
  const [pressClimaxActive, setPressClimaxActive] = useState<boolean>(false);
  const prevMailboxUnlockedRef = useRef<boolean>(false);
  const latestPhotoTimerRef = useRef<number>(0);
  const [testBgmRate, setTestBgmRate] = useState<number>(1.0);
  const [digestPlaying, setDigestPlaying] = useState(false);
  const [lastRecordDeltaSec, setLastRecordDeltaSec] = useState<number | null>(
    null,
  );
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [weather, setWeather] = useState<WeatherPreset>('midnight');
  const [showFirstGuide, setShowFirstGuide] = useState(true);

  const [pressStars, setPressStars] = useState<number>(loadPressStars);
  const [unlockedAccessories, setUnlockedAccessories] = useState<AccessoryId[]>(
    loadUnlockedAccessories,
  );
  const [selectedAccessory, setSelectedAccessory] = useState<AccessoryId>(
    loadSelectedAccessory,
  );
  const [accessoryLoadout, setAccessoryLoadout] = useState<AccessoryLoadout>(
    loadAccessoryLoadout,
  );
  const [unlockedPalettes, setUnlockedPalettes] = useState<CustomPaletteId[]>(
    loadUnlockedPalettes,
  );
  const [selectedPalette, setSelectedPalette] = useState<CustomPaletteId>(
    loadSelectedPalette,
  );
  const [dailyLogin, setDailyLogin] =
    useState<DailyLoginState>(loadDailyLoginState);
  const [seasonClaimed, setSeasonClaimed] = useState<number[]>(
    loadSeasonClaimedLevels,
  );
  const [penName, setPenName] = useState<string>(loadPenName);
  const [paperName, setPaperName] = useState<string>(loadPaperName);
  const [paperStyle, setPaperStyle] = useState<PaperStyle>(loadPaperStyle);
  const [mirrorMode, setMirrorMode] = useState<boolean>(false);
  const [nightmareMode, setNightmareMode] = useState<boolean>(false);
  const [omikuji, setOmikuji] = useState<OmikujiState | null>(loadOmikujiState);
  const [softFlashMode, setSoftFlashMode] =
    useState<boolean>(loadSoftFlashMode);
  const [edgeArrowOn, setEdgeArrowOn] = useState<boolean>(loadEdgeArrowMode);
  const [blindSpotGuideOn, setBlindSpotGuideOn] =
    useState<boolean>(loadBlindSpotGuide);
  const [lightingTint, setLightingTint] =
    useState<LightingTintId>(loadLightingTint);
  const [graffitiFound, setGraffitiFound] =
    useState<number[]>(loadGraffitiFound);
  const [infiniteFloor, setInfiniteFloor] = useState<number>(1);
  const [infiniteBestFloor, setInfiniteBestFloor] =
    useState<number>(loadInfiniteBestFloor);
  const [activePuzzleId, setActivePuzzleId] = useState<number>(1);
  const [clearedPuzzles, setClearedPuzzles] =
    useState<number[]>(loadClearedPuzzles);
  const [unlockedEndings, setUnlockedEndings] =
    useState<EndingId[]>(loadUnlockedEndings);
  const [isRoadmapOpen, setIsRoadmapOpen] = useState<boolean>(false);
  const [isPassportOpen, setIsPassportOpen] = useState<boolean>(false);
  const [finaleGiftClaimed, setFinaleGiftClaimed] = useState<boolean>(
    loadFinaleGiftClaimed,
  );
  const isWeekend = useMemo(() => isWeekendBonusDay(), []);
  const [selectedPartner, setSelectedPartner] =
    useState<string>(loadSelectedPartner);
  const [castMetrics, setCastMetrics] =
    useState<Record<string, CastMetricEntry>>(loadCastMetrics);
  const [activeCastQuote, setActiveCastQuote] = useState<string>('');
  const [isCastParadeOpen, setIsCastParadeOpen] = useState<boolean>(false);
  const [isCreditsOpen, setIsCreditsOpen] = useState<boolean>(false);
  const [albumSearch, setAlbumSearch] = useState<string>('');
  const [albumArtPreview, setAlbumArtPreview] = useState<boolean>(false);
  const [isComicOpen, setIsComicOpen] = useState<boolean>(false);
  const [isTheaterOpen, setIsTheaterOpen] = useState<boolean>(false);
  const [theaterIdx, setTheaterIdx] = useState<number>(0);
  const [theaterAuto, setTheaterAuto] = useState<boolean>(true);
  const [starterDisguise, setStarterDisguise] =
    useState<ComedyDisguiseId>(loadStarterDisguise);
  const [gadgetMastery, setGadgetMastery] =
    useState<Record<string, number>>(loadGadgetMastery);
  const craftedBonusRef = useRef(loadCraftedBonus());
  const consumeCraftedBonus = useCallback(() => {
    const c = craftedBonusRef.current;
    if (c.bubble || c.confetti || c.disco || c.whoopee || c.grapple || c.shield) {
      craftedBonusRef.current = {...EMPTY_CRAFTED_BONUS};
      saveCraftedBonus({...EMPTY_CRAFTED_BONUS});
    }
  }, []);
  const [shakeLevel, setShakeLevel] = useState<ShakeLevel>(loadShakeLevel);
  const [visualSfxOn, setVisualSfxOn] = useState<boolean>(loadVisualSfxMode);
  const [touchBtnSize, setTouchBtnSize] =
    useState<TouchButtonSize>(loadTouchButtonSize);
  const [lowGraphicsMode, setLowGraphicsMode] =
    useState<boolean>(loadLowGraphicsMode);
  const [fixedStickMode, setFixedStickMode] =
    useState<boolean>(loadFixedStickMode);
  const [ecoMode, setEcoMode] = useState<boolean>(loadEcoMode);
  const [autoPauseBlur, setAutoPauseBlur] =
    useState<boolean>(loadAutoPauseBlur);
  const [showFps, setShowFps] = useState<boolean>(false);
  const [fpsValue, setFpsValue] = useState<number>(60);
  const [showTelemetryHud, setShowTelemetryHud] = useState<boolean>(false);
  const [showVisionRays, setShowVisionRays] = useState<boolean>(false);
  const telemetryRef = useRef<FrameTelemetry>(createFrameTelemetry());
  const gymRefillRequestRef = useRef(0);
  const gymBatonRequestRef = useRef(0);
  const gymFiestaRequestRef = useRef(0);
  const gymWindRequestRef = useRef(0);
  const gymKoRequestRef = useRef(0);
  const gymDefeatPreviewRequestRef = useRef(0);
  const gymHurtRequestRef = useRef(0);
  const [gymCrowdSize, setGymCrowdSize] = useState<number>(8);
  const [hideHud, setHideHud] = useState<boolean>(false);
  const [touchOpacity, setTouchOpacity] = useState<'low' | 'med' | 'high'>(
    initialPrefs.touchOpacity,
  );
  const [keyScheme, setKeyScheme] = useState<'std' | 'alt'>(initialPrefs.keyScheme);
  const [leftHanded, setLeftHanded] = useState<boolean>(loadLeftHandedMode);
  const [colorblindMode, setColorblindMode] =
    useState<boolean>(loadColorblindMode);
  const [sprintBest, setSprintBest] = useState<number>(loadSprintBestScore);
  const [rtaMode, setRtaMode] = useState<boolean>(false);
  const [rtaTotalSec, setRtaTotalSec] = useState<number>(0);
  const [rtaBestSec, setRtaBestSec] = useState<number>(loadRtaBestSec);
  const [targetGuideEnabled, setTargetGuideEnabled] =
    useState<boolean>(loadTargetGuideMode);
  const [isCheatSheetOpen, setIsCheatSheetOpen] = useState<boolean>(false);
  const [pinnedGadgets, setPinnedGadgets] = useState<
    Array<Exclude<GadgetMode, 'auto'>>
  >(loadPinnedGadgets);
  const [albumFilter, setAlbumFilter] = useState<'all' | 'locked' | 'foil' | 'ur'>('all');
  const [seasonTheme, setSeasonTheme] = useState<SeasonTheme>(loadSeasonTheme);
  const [hapticsOn, setHapticsOn] = useState<boolean>(loadHapticsEnabled);
  const [slimHudFade, setSlimHudFade] = useState<boolean>(loadSlimHudFade);
  const [hallOfFame, setHallOfFame] = useState<HallOfFameEntry[]>(loadHallOfFame);
  const [dailyMissions, setDailyMissions] = useState<DailyMissionState>(
    loadDailyMissionState,
  );
  const todaysMissions = useMemo(() => getTodaysThreeMissions(), []);
  const [mvpSummary, setMvpSummary] = useState<MvpSummary | null>(null);
  const [spotlightVisible, setSpotlightVisible] = useState(false);
  const [gachaHeadline, setGachaHeadline] = useState<string>('');
  const [challenges, setChallenges] = useState<ChallengeModifierId[]>([]);
  const [titleTab, setTitleTab] = useState<'play' | 'setup'>('play');
  const [titleDrawerOpen, setTitleDrawerOpen] = useState<boolean>(false);
  const [titleExtrasOpen, setTitleExtrasOpen] = useState<boolean>(false);
  const [stagePage, setStagePage] = useState<0 | 1>(0);
  const [pauseTab, setPauseTab] = useState<'main' | 'settings' | 'info'>('main');
  const [isGadgetPaletteOpen, setIsGadgetPaletteOpen] = useState<boolean>(false);
  const [showPaperExtras, setShowPaperExtras] = useState<boolean>(false);
  const weeklySeed = useMemo(
    () => getWeeklySeedChallenge(TOTAL_LEVELS),
    [],
  );
  const [bingoDone, setBingoDone] = useState<BingoCellId[]>([]);
  const prevBingoLinesRef = useRef(0);
  const [radioLine, setRadioLine] = useState('');
  const [backupCodeText, setBackupCodeText] = useState('');
  const [backupNotice, setBackupNotice] = useState('');

  const flashRequestRef = useRef(0);
  const duelWinRequestRef = useRef(0);
  const rollRequestRef = useRef(0);
  const whistleRequestRef = useRef(0);
  const poseRequestRef = useRef(0);
  const [selectedAlbumCard, setSelectedAlbumCard] = useState<ScoopCardId>(
    'forbidden_rendezvous',
  );
  const [unlockedCards, setUnlockedCards] =
    useState<ScoopCardId[]>(loadUnlockedAlbum);
  const [foilCards, setFoilCards] = useState<ScoopCardId[]>(loadFoilAlbum);
  const [selectedOutfit, setSelectedOutfit] =
    useState<PlayerOutfitId>(loadSelectedOutfit);
  const [maxUnlockedStage, setMaxUnlockedStage] = useState<number>(() =>
    Math.max(startLevel, loadMaxUnlockedStage(TOTAL_LEVELS)),
  );
  const [stageRecords, setStageRecords] =
    useState<Record<number, StageRecord>>(loadStageRecords);
  const [playMode, setPlayMode] = useState<PlayMode>('story');
  const [chosenStartStage, setChosenStartStage] = useState<number>(startLevel);
  const [activeGadget, setActiveGadget] = useState<GadgetMode>('auto');
  const activeGadgetRef = useRef<GadgetMode>(activeGadget);
  activeGadgetRef.current = activeGadget;

  const [activeLetter, setActiveLetter] = useState<LetterType>('love');
  const activeLetterRef = useRef<LetterType>(activeLetter);
  activeLetterRef.current = activeLetter;

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('shoulder');
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  cameraPresetRef.current = cameraPreset;
  const cameraZoomRef = useRef<number>(1.0);
  const cameraOrbitYawRef = useRef<number>(0);
  const cameraOrbitPitchRef = useRef<number>(0);
  const [playerBodyType, setPlayerBodyType] = useState<BodyType>('athletic');
  const [playerCosplay, setPlayerCosplay] = useState<RareCosplayId>('none');

  const [archiveTab, setArchiveTab] = useState<
    'album' | 'style' | 'cast' | 'shelf' | 'shop' | 'trophies' | 'endings' | 'stats'
  >('album');
  const [scoopBank, setScoopBank] = useState<number>(loadScoopBank);
  const [upgrades, setUpgrades] = useState<UpgradeLevels>(loadUpgrades);
  const upgradesRef = useRef<UpgradeLevels>(upgrades);
  upgradesRef.current = upgrades;
  const [achievements, setAchievements] =
    useState<AchievementId[]>(loadAchievements);
  const [affinityMap, setAffinityMap] =
    useState<Record<string, number>>(loadAffinityMap);
  const [tabloidShelf, setTabloidShelf] =
    useState<TabloidIssue[]>(loadTabloidShelf);
  const [careerStats, setCareerStats] = useState<CareerStats>(loadCareerStats);
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [activeDirective, setActiveDirective] =
    useState<DirectiveCardId | null>(null);
  const [directiveChoices, setDirectiveChoices] = useState<DirectiveCardMeta[]>(
    [],
  );
  const [isDirectivePickerOpen, setIsDirectivePickerOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [bgmMode, setBgmMode] = useState<number>(-1); // -1 = Auto-Fever, 0..2 = specific track
  const [trophyToast, setTrophyToast] = useState<string>('');
  const trophyTimerRef = useRef<number>(0);
  const radioTimerRef = useRef<number>(0);
  const shutterTimerRef = useRef<number>(0);
  const damageTimerRef = useRef<number>(0);
  const resetConfirmTimerRef = useRef<number>(0);
  const showToast = useCallback((msg: string, durationMs = 3000) => {
    setTrophyToast(msg);
    if (trophyTimerRef.current) window.clearTimeout(trophyTimerRef.current);
    trophyTimerRef.current = window.setTimeout(() => setTrophyToast(''), durationMs);
  }, []);
  const savedIssueKeyRef = useRef<string>('');

  const [customPhotoIdx, setCustomPhotoIdx] = useState(0);
  const [customStampIdx, setCustomStampIdx] = useState(0);
  const [liveComments, setLiveComments] = useState<LiveCommentItem[]>([]);
  const nextCommentIdRef = useRef(1);

  const unlockAchievement = useCallback(
    (id: AchievementId) => {
      setAchievements((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        saveAchievements(next);
        const meta = ACHIEVEMENTS.find((a) => a.id === id);
        if (meta) {
          gameAudio.playLevelUpStinger();
          showToast(`${meta.icon} ${lang === 'en' ? meta.titleEn : meta.titleJa}`, 3200);
        }
        return next;
      });
    },
    [lang, showToast],
  );

  const unlockEnding = useCallback(
    (id: EndingId) => {
      setUnlockedEndings((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        saveUnlockedEndings(next);
        if (next.length >= 3) unlockAchievement('ending_collector_8');
        return next;
      });
    },
    [unlockAchievement],
  );

  const statsRef = useRef<PrisonStats>(DEFAULT_STATS);

  const cycleGadget = useCallback(() => {
    gameAudio.playCrispClick();
    const curStats = statsRef.current;
    const countFor = (g: GadgetMode): number => {
      switch (g) {
        case 'auto': return 1;
        case 'rose': return curStats.roses;
        case 'whoopee_cushion': return curStats.whoopees;
        case 'confetti_cannon': return curStats.confettis;
        case 'disco_ball': return curStats.discoBalls;
        case 'grapple_hook': return curStats.grapples;
        case 'mirror_shield': return curStats.mirrorShields;
        case 'rubber_chicken': return curStats.rubberChickens;
        case 'bubble_machine': return curStats.bubbleMachines;
        case 'cloak': return curStats.cloaks;
        case 'pepper_bomb': return curStats.peppers;
        case 'spring_boots': return curStats.springBoots;
        case 'megaphone': return curStats.megaphones;
        case 'magnet': return curStats.magnets;
        case 'paper_plane': return curStats.paperPlanes;
        case 'holo': return curStats.holos;
        case 'smoke': return curStats.smokes;
        case 'firecracker': return curStats.firecrackers;
        case 'banana': return curStats.bananas;
        case 'wax': return curStats.comedyDisguise === 'janitor' ? 99 : curStats.waxes;
        case 'decoy': return curStats.decoys;
        case 'snack': return curStats.snacks;
      }
    };
    setActiveGadget((prev) => {
      const fullOrder: GadgetMode[] =
        pinnedGadgets.length > 0
          ? ['auto', ...pinnedGadgets]
          : [
              'auto',
              'rose',
              'banana',
              'snack',
              'whoopee_cushion',
              'confetti_cannon',
              'disco_ball',
              'grapple_hook',
              'mirror_shield',
              'rubber_chicken',
              'bubble_machine',
              'cloak',
              'pepper_bomb',
              'spring_boots',
              'megaphone',
              'magnet',
              'paper_plane',
              'holo',
              'smoke',
              'firecracker',
              'wax',
              'decoy',
            ];
      const available = fullOrder.filter((g) => g === 'auto' || countFor(g) > 0);
      const list = available.length > 0 ? available : (['auto'] as GadgetMode[]);
      const curIdx = list.indexOf(prev);
      const next = list[(curIdx + 1) % list.length];
      activeGadgetRef.current = next;
      return next;
    });
  }, [pinnedGadgets]);

  const cycleWeather = useCallback(() => {
    gameAudio.playCrispClick();
    setWeather((prev) => {
      const order: WeatherPreset[] = ['midnight', 'sunset', 'storm', 'neon'];
      return order[(order.indexOf(prev) + 1) % order.length];
    });
  }, []);

  const openSponsorBreak = useCallback(() => {
    gameAudio.playCrispClick();
    setSponsorCountdown(3);
    setIsSponsorModalOpen(true);
  }, []);

  useEffect(() => {
    if (!isSponsorModalOpen || sponsorCountdown <= 0) return;
    const id = window.setTimeout(
      () => setSponsorCountdown((c) => Math.max(0, c - 1)),
      1000,
    );
    return () => window.clearTimeout(id);
  }, [isSponsorModalOpen, sponsorCountdown]);

  const claimSponsorReward = useCallback(() => {
    if (sponsorClaimsToday >= MAX_SPONSOR_CLAIMS_PER_DAY) return;
    const nextClaims = incrementSponsorClaimsToday();
    setSponsorClaimsToday(nextClaims);
    gameAudio.playVictoryFanfare();
    setPressStars((prev) => {
      const next = prev + 80;
      savePressStars(next);
      return next;
    });
    setSponsorBoostActive(true);
    setIsSponsorModalOpen(false);
    showToast(
      lang === 'en'
        ? `+80★ & 1-Run 1.3x Boost Active! (${nextClaims}/${MAX_SPONSOR_CLAIMS_PER_DAY})`
        : `+80★ ＆ 次の1プレイ1.3倍発動！（本日${nextClaims}/${MAX_SPONSOR_CLAIMS_PER_DAY}）`,
      3000,
    );
  }, [lang, showToast, sponsorClaimsToday]);

  const handleAccessoryClick = useCallback(
    (id: AccessoryId, starCost: number) => {
      const equipIntoSlot = (accId: AccessoryId) => {
        if (accId === 'none') {
          setAccessoryLoadout({...DEFAULT_LOADOUT});
          saveAccessoryLoadout({...DEFAULT_LOADOUT});
          setSelectedAccessory('none');
          saveSelectedAccessory('none');
          return;
        }
        const sl = getAccessorySlot(accId);
        setAccessoryLoadout((prev) => {
          const next: AccessoryLoadout = {
            ...prev,
            [sl]: prev[sl] === accId ? 'none' : accId,
          };
          saveAccessoryLoadout(next);
          return next;
        });
        setSelectedAccessory(accId);
        saveSelectedAccessory(accId);
      };
      if (unlockedAccessories.includes(id)) {
        gameAudio.playConfirmSelect();
        equipIntoSlot(id);
        return;
      }
      if (pressStars < starCost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playLevelUpStinger();
      const nextStars = pressStars - starCost;
      const nextAcc = [...unlockedAccessories, id];
      setPressStars(nextStars);
      savePressStars(nextStars);
      setUnlockedAccessories(nextAcc);
      saveUnlockedAccessories(nextAcc);
      equipIntoSlot(id);
    },
    [pressStars, unlockedAccessories],
  );

  const handlePaletteClick = useCallback(
    (id: CustomPaletteId, starCost: number) => {
      if (unlockedPalettes.includes(id)) {
        gameAudio.playConfirmSelect();
        setSelectedPalette(id);
        saveSelectedPalette(id);
        return;
      }
      if (pressStars < starCost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playLevelUpStinger();
      const nextStars = pressStars - starCost;
      const nextPals = [...unlockedPalettes, id];
      setPressStars(nextStars);
      savePressStars(nextStars);
      setUnlockedPalettes(nextPals);
      saveUnlockedPalettes(nextPals);
      setSelectedPalette(id);
      saveSelectedPalette(id);
    },
    [pressStars, unlockedPalettes],
  );

  const todayKey = getTodayDateKey();
  const canClaimDaily = dailyLogin.lastClaimDate !== todayKey;

  const claimDailyStamp = useCallback(() => {
    if (!canClaimDaily) return;
    const nextDay = dailyLogin.dayCount >= 7 ? 1 : dailyLogin.dayCount + 1;
    const reward = DAILY_REWARDS[nextDay - 1] ?? DAILY_REWARDS[0];
    const nextState: DailyLoginState = {
      dayCount: nextDay,
      lastClaimDate: todayKey,
    };
    setDailyLogin(nextState);
    saveDailyLoginState(nextState);
    const earnedStars = reward.stars * (isWeekend ? 2 : 1);
    setPressStars((prev) => {
      const next = prev + earnedStars;
      savePressStars(next);
      return next;
    });
    gameAudio.playVictoryFanfare();
    showToast(
      lang === 'en'
        ? `📅 Day ${nextDay} Claimed! +${earnedStars}★${isWeekend ? ' (2x WEEKEND!)' : ''}`
        : `📅 ${nextDay}日目スタンプ完了！+${earnedStars}★獲得${isWeekend ? '（週末2倍!）' : ''}！`,
      3000,
    );
  }, [canClaimDaily, dailyLogin.dayCount, isWeekend, lang, showToast, todayKey]);

  const claimSeasonTier = useCallback(
    (level: number, starsReward: number) => {
      if (seasonClaimed.includes(level)) return;
      const next = [...seasonClaimed, level];
      setSeasonClaimed(next);
      saveSeasonClaimedLevels(next);
      setPressStars((prev) => {
        const ns = prev + starsReward;
        savePressStars(ns);
        return ns;
      });
      gameAudio.playLevelUpStinger();
      showToast(
        lang === 'en'
          ? `🎖️ Track Lv.${level} Claimed! +${starsReward}★`
          : `🎖️ 報酬トラック Lv.${level} 受取！+${starsReward}★`,
        2800,
      );
    },
    [lang, seasonClaimed, showToast],
  );

  const handleRadioBroadcast = useCallback((text: string) => {
    setRadioLine(text);
    if (radioTimerRef.current) window.clearTimeout(radioTimerRef.current);
    radioTimerRef.current = window.setTimeout(() => {
      setRadioLine('');
    }, 3600);
  }, []);

  const handleBingoMark = useCallback(
    (cell: BingoCellId) => {
      setBingoDone((prev) => {
        if (prev.includes(cell)) return prev;
        const next = [...prev, cell];
        const lines = countCompletedBingoLines(next);
        if (lines > prevBingoLinesRef.current) {
          prevBingoLinesRef.current = lines;
          gameAudio.playVictoryFanfare();
          setPressStars((st) => {
            const ns = st + 50;
            savePressStars(ns);
            return ns;
          });
          setGameState((gs) => ({...gs, score: gs.score + 350}));
          showToast(t.bingoLineBonus, 3200);
        }
        return next;
      });
    },
    [showToast, t.bingoLineBonus],
  );

  const cycleLetter = useCallback(() => {
    gameAudio.playCrispClick();
    setActiveLetter((prev) => {
      const order: LetterType[] = [
        'love',
        'extort',
        'bribe_deal',
        'gossip',
        'promo',
        'fan_mail',
        'breakup',
      ];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      activeLetterRef.current = next;
      return next;
    });
  }, []);

  const selectCameraPreset = useCallback((next: CameraPreset) => {
    gameAudio.playCrispClick();
    setCameraPreset(next);
    cameraPresetRef.current = next;
    cameraZoomRef.current = 1.0;
    cameraOrbitYawRef.current = next === 'inspect' ? Math.PI : 0;
    cameraOrbitPitchRef.current = 0;
  }, []);

  const cycleCamera = useCallback(() => {
    gameAudio.playCrispClick();
    setCameraPreset((prev) => {
      const order: CameraPreset[] = [
        'shoulder',
        'first_person',
        'normal',
        'close',
        'inspect',
        'wide',
      ];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      cameraPresetRef.current = next;
      cameraZoomRef.current = 1.0;
      cameraOrbitYawRef.current = next === 'inspect' ? Math.PI : 0;
      cameraOrbitPitchRef.current = 0;
      return next;
    });
  }, []);

  const stepCameraZoom = useCallback((delta: number) => {
    cameraZoomRef.current = Math.max(
      0.32,
      Math.min(1.85, cameraZoomRef.current + delta),
    );
  }, []);

  const stepCameraOrbit = useCallback((deltaYaw: number) => {
    cameraOrbitYawRef.current += deltaYaw;
  }, []);

  const resetCameraView = useCallback(() => {
    gameAudio.playCrispClick();
    setCameraPreset('shoulder');
    cameraPresetRef.current = 'shoulder';
    cameraZoomRef.current = 1.0;
    cameraOrbitPitchRef.current = 0;
    cameraRecenterRequestRef.current += 1;
  }, []);

  const filmUnlimited =
    playMode === 'action_gym' ||
    playMode === 'free_chaos' ||
    playMode === 'paparazzi_safari';

  const triggerViewfinderShutter = useCallback(() => {
    if (!filmUnlimited && filmRemainingRef.current <= 0) {
      gameAudio.playErrorBuzz();
      return;
    }
    shutterRequestRef.current += 1;
    setViewfinderFlash(true);
    window.setTimeout(() => setViewfinderFlash(false), 110);
  }, [filmUnlimited]);

  const handleConsumeFilm = useCallback(() => {
    setFilmRemaining((prev) => {
      const next = Math.max(0, prev - 1);
      filmRemainingRef.current = next;
      return next;
    });
  }, []);

  const handleRefillFilm = useCallback((count: number) => {
    setFilmRemaining((prev) => {
      const next = Math.min(FILM_MAX_PER_NIGHT + 3, prev + count);
      filmRemainingRef.current = next;
      return next;
    });
  }, []);

  const handlePhotoCaptured = useCallback((photo: CapturedTabloidPhoto) => {
    setCapturedPhotos((prev) => [photo, ...prev.slice(0, 23)]);
    setStagePhotos((prev) => [photo, ...prev]);
    setLatestCapturedPhoto(photo);
    if (latestPhotoTimerRef.current) {
      window.clearTimeout(latestPhotoTimerRef.current);
    }
    latestPhotoTimerRef.current = window.setTimeout(() => {
      setLatestCapturedPhoto(null);
    }, 3400);
  }, []);

  const buyUpgrade = useCallback(
    (id: UpgradeId) => {
      const meta = SHOP_UPGRADES.find((u) => u.id === id);
      if (!meta) return;
      const curLv = upgrades[id];
      if (curLv >= meta.maxLevel) return;
      const cost = meta.baseCost * (curLv + 1);
      if (scoopBank < cost) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playConfirmSelect();
      const nextBank = scoopBank - cost;
      const nextUp: UpgradeLevels = {...upgrades, [id]: curLv + 1};
      setScoopBank(nextBank);
      setUpgrades(nextUp);
      upgradesRef.current = nextUp;
      saveScoopBank(nextBank);
      saveUpgrades(nextUp);
    },
    [scoopBank, upgrades],
  );

  const handleAchievementEvent = useCallback(
    (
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
    ) => {
      if (kind === 'director_charmed') {
        unlockAchievement('director_romance');
      } else if (kind === 'paper_sniper') {
        unlockAchievement('paper_sniper');
      } else if (kind === 'dj_fever_king') {
        unlockAchievement('dj_fever_king');
      } else if (kind === 'chicken_commander') {
        unlockAchievement('chicken_commander');
      } else if (kind === 'cat_bestie') {
        unlockAchievement('cat_bestie');
      } else if (kind === 'drone_hunter') {
        unlockAchievement('drone_hunter');
      } else if (kind === 'megaphone_maestro') {
        unlockAchievement('megaphone_maestro');
      } else if (kind === 'buzzer_miracle') {
        unlockAchievement('buzzer_miracle');
      } else if (kind === 'banana_slip') {
        const total = incrementBananaSlipTotal();
        if (total >= 3) unlockAchievement('banana_master');
      }
    },
    [unlockAchievement],
  );

  const handleAffinityGain = useCallback((castKey: string) => {
    setAffinityMap(bumpAffinity(castKey, 1));
  }, []);

  const handleCastMetric = useCallback(
    (key: string, field: 'encounters' | 'romances' | 'slips') => {
      setCastMetrics(bumpCastMetric(key, field));
    },
    [],
  );

  const handleGadgetUsed = useCallback((gadgetKey: string) => {
    setGadgetMastery(bumpGadgetMastery(gadgetKey));
  }, []);

  const handleCareerDelta = useCallback((delta: Partial<CareerStats>) => {
    setCareerStats(addCareerStats(delta));
  }, []);

  const handleHapticPulse = useCallback(
    (pattern: number | number[]) => {
      if (!hapticsOn || hapticsStrength === 'off') return;
      const scale = hapticsStrength === 'soft' ? 0.5 : 1.0;
      const scaled = Array.isArray(pattern)
        ? pattern.map((ms) => Math.max(8, Math.round(ms * scale)))
        : Math.max(8, Math.round(pattern * scale));
      triggerHaptic(true, scaled);
    },
    [hapticsOn, hapticsStrength],
  );

  const handleDailyMissionEvent = useCallback(
    (kind: DailyMissionKind) => {
      const target = todaysMissions.find((m) => m.kind === kind);
      if (!target) return;
      setDailyMissions((prev) => {
        if (prev.completed.includes(kind)) return prev;
        const next: DailyMissionState = {
          ...prev,
          completed: [...prev.completed, kind],
          claimed: [...prev.claimed, kind],
        };
        saveDailyMissionState(next);
        const earned = target.stars * (isWeekend ? 2 : 1);
        setPressStars((st) => {
          const ns = st + earned;
          savePressStars(ns);
          return ns;
        });
        showToast(
          lang === 'en'
            ? `🎯 Daily Mission Done! +${earned}★${isWeekend ? ' (2x!)' : ''}`
            : `🎯 日替わり特命達成！+${earned}★獲得${isWeekend ? '（週末2倍!）' : ''}！`,
          3200,
        );
        return next;
      });
    },
    [isWeekend, lang, showToast, todaysMissions],
  );

  const handleFullReset = useCallback(() => {
    if (!confirmResetStep) {
      gameAudio.playErrorBuzz();
      setConfirmResetStep(true);
      if (resetConfirmTimerRef.current) {
        window.clearTimeout(resetConfirmTimerRef.current);
      }
      resetConfirmTimerRef.current = window.setTimeout(
        () => setConfirmResetStep(false),
        5000,
      );
      return;
    }
    if (resetConfirmTimerRef.current) {
      window.clearTimeout(resetConfirmTimerRef.current);
    }
    resetAllLocalProgress();
    setConfirmResetStep(false);
    setUnlockedCards([]);
    setFoilCards([]);
    setSelectedOutfit('default');
    setMaxUnlockedStage(1);
    setStageRecords({});
    setScoopBank(0);
    const zeroUp: UpgradeLevels = {
      sneak_shoes: 0,
      pro_camera: 0,
      sweet_aroma: 0,
      rose_starter: 0,
      decoy_mannequin: 0,
      wax_bucket: 0,
      smoke_perfume: 0,
      firecracker_pack: 0,
      paper_plane_pack: 0,
      holo_projector: 0,
      magnet_arm: 0,
      love_megaphone: 0,
      spring_boots_pack: 0,
      invis_cloak: 0,
      pepper_pack: 0,
      rubber_chicken_pack: 0,
      bubble_machine_pack: 0,
      whoopee_pack: 0,
      confetti_pack: 0,
      disco_ball_pack: 0,
      grapple_pack: 0,
      mirror_shield_pack: 0,
    };
    setOmikuji(null);
    setGraffitiFound([]);
    setInfiniteBestFloor(0);
    setClearedPuzzles([]);
    setUnlockedEndings([]);
    setFinaleGiftClaimed(false);
    setSelectedPartner('director');
    setCastMetrics({});
    setStarterDisguise('none');
    setGadgetMastery({});
    craftedBonusRef.current = {...EMPTY_CRAFTED_BONUS};
    setPenName('');
    setPaperName('');
    setPaperStyle('vintage');
    setSeasonTheme('none');
    setPinnedGadgets([]);
    setSprintBest(0);
    setRtaBestSec(0);
    setDailyMissions(loadDailyMissionState());
    setSponsorClaimsToday(0);
    setSponsorBoostActive(false);
    setChosenStartStage(1);
    setActiveGadget('auto');
    activeGadgetRef.current = 'auto';
    setPlayMode('story');
    setChallenges([]);
    setPressStars(40);
    setUnlockedAccessories(['none']);
    setSelectedAccessory('none');
    setAccessoryLoadout({...DEFAULT_LOADOUT});
    setUnlockedPalettes(['outfit_default']);
    setSelectedPalette('outfit_default');
    setDailyLogin({dayCount: 0, lastClaimDate: ''});
    setSeasonClaimed([]);
    setBingoDone([]);
    prevBingoLinesRef.current = 0;
    setUpgrades(zeroUp);
    upgradesRef.current = zeroUp;
    setAchievements([]);
    setAffinityMap({});
    setTabloidShelf([]);
    setHallOfFame([]);
    setCareerStats(loadCareerStats());
    setBgmVolume(DEFAULT_USER_PREFS.bgmVolume);
    setSfxVolume(DEFAULT_USER_PREFS.sfxVolume);
    setAmbientVolume(DEFAULT_USER_PREFS.ambientVolume);
    setAmbientMode(DEFAULT_USER_PREFS.ambientMode);
    setShowRadar(DEFAULT_USER_PREFS.showRadar);
    setLargeHudText(DEFAULT_USER_PREFS.largeHudText);
    setShowBannerSlot(DEFAULT_USER_PREFS.showBannerSlot);
    setSimpleHud(DEFAULT_USER_PREFS.simpleHud);
    setTouchOpacity(DEFAULT_USER_PREFS.touchOpacity);
    setKeyScheme(DEFAULT_USER_PREFS.keyScheme);
    setBalancedLoadout(DEFAULT_USER_PREFS.balancedLoadout);
    gameAudio.playConfirmSelect();
    showToast(t.resetDoneToast, 2800);
  }, [confirmResetStep, showToast, t.resetDoneToast]);

  const cycleBgmTrack = useCallback(() => {
    gameAudio.playCrispClick();
    setMusicMuted((muted) => {
      if (muted) {
        setBgmMode(-1);
        return false;
      }
      if (bgmMode >= AVAILABLE_MUSIC_TRACKS.length - 1) {
        return true;
      }
      setBgmMode((prev) => prev + 1);
      return false;
    });
  }, [bgmMode]);

  const handleStageClearedStats = useCallback(
    (
      level: number,
      stageScoop: number,
      targetScoop: number,
      elapsedSec: number,
      zeroAlerts: boolean,
    ) => {
      const isStoryTracked =
        playMode === 'story' || playMode === 'weekly_seed';
      const rank = computeStageRank(stageScoop, targetScoop, elapsedSec);
      if (isStoryTracked) {
        const prevRec = stageRecords[level];
        if (prevRec && elapsedSec < prevRec.bestTimeSec) {
          setLastRecordDeltaSec(
            Math.max(1, Math.round(prevRec.bestTimeSec - elapsedSec)),
          );
        } else {
          setLastRecordDeltaSec(null);
        }
        const updated = saveStageRecord(level, stageScoop, elapsedSec, rank);
        setStageRecords(updated);
      } else {
        setLastRecordDeltaSec(null);
      }
      setScoopBank((prev) => {
        const next = prev + Math.max(0, Math.round(stageScoop));
        saveScoopBank(next);
        return next;
      });
      if (zeroAlerts) unlockAchievement('ghost_clear');
      if (rank === 'S' || rank === 'SS' || rank === 'SSS')
        unlockAchievement('s_rank_star');
      if (rank === 'SSS') unlockEnding('true_press_god');
      if (sponsorBoostActive) setSponsorBoostActive(false);
      if (isStoryTracked) {
        if (level === 9) unlockAchievement('sakura_escape');
        if (level === 10) unlockAchievement('space_shuttle_clear');
        if (level >= 11) unlockAchievement('grand_tour_13');
        if (level >= 20) unlockAchievement('night_20_moon');
      }
      if (playMode === 'puzzle_stealth') {
        unlockAchievement('puzzle_master_5');
        setClearedPuzzles((prev) => {
          if (prev.includes(activePuzzleId)) return prev;
          const next = [...prev, activePuzzleId];
          saveClearedPuzzles(next);
          return next;
        });
      }
      if (rtaMode) {
        const nextTotal = rtaTotalSec + Math.max(1, Math.round(elapsedSec));
        setRtaTotalSec(nextTotal);
        if (level >= TOTAL_LEVELS) {
          const best = saveRtaBestSec(nextTotal);
          setRtaBestSec(best);
          showToast(
            lang === 'en'
              ? `🏁 20-Night RTA Finished: ${formatTime(nextTotal)}!`
              : `🏁 全20夜RTA完走: ${formatTime(nextTotal)}!!`,
            4000,
          );
        }
      }
      if (challenges.length > 0) {
        unlockAchievement('challenge_master');
        const bonusStars =
          challenges.reduce((sum, cid) => {
            const m = CHALLENGE_MODIFIERS.find((x) => x.id === cid);
            return sum + (m?.starBonus ?? 40);
          }, 0) * (isWeekend ? 2 : 1);
        setPressStars((prev) => {
          const ns = prev + bonusStars;
          savePressStars(ns);
          return ns;
        });
        showToast(
          lang === 'en'
            ? `🏅 Challenge Cleared! +${bonusStars}★`
            : `🏅 縛りクリア達成！+${bonusStars}★獲得！`,
          3400,
        );
      }
      setCustomPhotoIdx(0);
      setCustomStampIdx(0);
      setGachaHeadline('');
      setDigestPlaying(false);
    },
    [
      activePuzzleId,
      challenges,
      isWeekend,
      lang,
      playMode,
      rtaMode,
      rtaTotalSec,
      showToast,
      sponsorBoostActive,
      stageRecords,
      unlockAchievement,
      unlockEnding,
    ],
  );

  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  const [stats, setStats] = useState<PrisonStats>(DEFAULT_STATS);
  statsRef.current = stats;
  const [launchBeat, setLaunchBeat] = useState('');
  const [damageFlash, setDamageFlash] = useState(false);
  const [shutterFlash, setShutterFlash] = useState<{
    headline: string;
    points: number;
    rarity?: ScoopRarity;
    isNewCard?: boolean;
    isFoil?: boolean;
  } | null>(null);
  const [scoopLog, setScoopLog] = useState<ScoopFeedItem[]>([]);
  const [relationLinks, setRelationLinks] = useState<RelationLink[]>([]);
  const nextScoopIdRef = useRef(1);
  const nextRelIdRef = useRef(1);
  const [showKeyHint, setShowKeyHint] = useState(true);

  const unlockedCardsRef = useRef<ScoopCardId[]>(unlockedCards);
  unlockedCardsRef.current = unlockedCards;

  const unlockCard = useCallback(
    (cardId: ScoopCardId, isFoil = false): boolean => {
      const added = !unlockedCardsRef.current.includes(cardId);
      if (added) {
        setUnlockedCards((prev) => {
          if (prev.includes(cardId)) return prev;
          const next = [...prev, cardId];
          unlockedCardsRef.current = next;
          saveUnlockedAlbum(next);
          return next;
        });
      }
      if (isFoil) {
        setFoilCards((prev) => {
          if (prev.includes(cardId)) return prev;
          const next = [...prev, cardId];
          saveFoilAlbum(next);
          return next;
        });
      }
      return added;
    },
    [],
  );

  // Sync collection achievements (3+ Gold Foils, 12+ Album & All 24 Rainbow God!)
  useEffect(() => {
    if (foilCards.length >= 3) unlockAchievement('foil_collector');
    if (unlockedCards.length >= 12) unlockAchievement('album_god');
    if (unlockedCards.length >= SCOOP_CARDS.length) {
      unlockAchievement('rainbow_god_24');
    }
  }, [foilCards.length, unlockedCards.length, unlockAchievement]);

  const equipOutfit = useCallback((id: PlayerOutfitId) => {
    gameAudio.playConfirmSelect();
    setSelectedOutfit(id);
    saveSelectedOutfit(id);
  }, []);

  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  useEffect(() => {
    const id = 'prison-romance-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@700;800&family=Zen+Maru+Gothic:wght@500;700;900&display=swap';
      document.head.appendChild(link);
    }
    const styleId = 'prison-romance-danmaku-css';
    if (!document.getElementById(styleId)) {
      const st = document.createElement('style');
      st.id = styleId;
      st.textContent = TABLOID_ANIMATION_CSS;
      document.head.appendChild(st);
    }
  }, []);

  useEffect(() => {
    if (gameState.status !== 'PLAYING') return;
    setShowKeyHint(true);
    const id = window.setTimeout(() => setShowKeyHint(false), 6000);
    const tutId = window.setTimeout(() => setShowFirstGuide(false), 16000);
    return () => {
      window.clearTimeout(id);
      window.clearTimeout(tutId);
    };
  }, [gameState.status, gameKey]);

  useEffect(() => {
    gameAudio.setVolume(sfxVolume / 100);
  }, [sfxVolume]);

  useEffect(() => {
    gameAudio.setStereoPanEnabled(stereoPanOn);
  }, [stereoPanOn]);

  useEffect(() => {
    gameAudio.setAmbientVolume(ambientVolume / 100);
  }, [ambientVolume]);

  // Persist all audio, HUD & control preferences across reloads!
  useEffect(() => {
    saveUserPrefs({
      bgmVolume,
      sfxVolume,
      ambientVolume,
      ambientMode,
      stereoPanOn,
      autoDuckOn,
      hapticsStrength,
      showRadar,
      largeHudText,
      showBannerSlot,
      simpleHud,
      touchOpacity,
      keyScheme,
      balancedLoadout,
    });
  }, [
    ambientMode,
    ambientVolume,
    autoDuckOn,
    balancedLoadout,
    bgmVolume,
    hapticsStrength,
    keyScheme,
    largeHudText,
    sfxVolume,
    showBannerSlot,
    showRadar,
    simpleHud,
    stereoPanOn,
    touchOpacity,
  ]);

  // #875 Lightweight Live FPS Performance Monitor (only runs when enabled)
  useEffect(() => {
    if (!showFps) return;
    let frames = 0;
    let lastT = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      frames++;
      if (now - lastT >= 500) {
        setFpsValue(Math.round((frames * 1000) / Math.max(1, now - lastT)));
        frames = 0;
        lastT = now;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [showFps]);

  // #850 Safe Auto-Pause on Browser Tab Switch / Phone Call
  useEffect(() => {
    if (!autoPauseBlur) return;
    const onVis = () => {
      if (document.hidden && gameStateRef.current.status === 'PLAYING') {
        setIsGameMenuOpen(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [autoPauseBlur]);

  // News Digest Auto-Slideshow Interval on Result Screens
  useEffect(() => {
    if (
      !digestPlaying ||
      (gameState.status !== 'LEVEL_COMPLETE' && gameState.status !== 'VICTORY')
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setCustomPhotoIdx((i) => i + 1);
    }, 1650);
    return () => window.clearInterval(id);
  }, [digestPlaying, gameState.status]);

  // #485–#500 Archive Cinema Theater Auto-Play Interval
  useEffect(() => {
    if (!isTheaterOpen || !theaterAuto) return;
    const id = window.setInterval(() => {
      setTheaterIdx((i) => i + 1);
    }, 2400);
    return () => window.clearInterval(id);
  }, [isTheaterOpen, theaterAuto]);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (
      gameState.status === 'LEVEL_COMPLETE' &&
      (playMode === 'story' || playMode === 'weekly_seed')
    ) {
      const nextUnlock = Math.min(TOTAL_LEVELS, (gameState.level || 1) + 1);
      saveMaxUnlockedStage(nextUnlock);
      setMaxUnlockedStage((prev) => Math.max(prev, nextUnlock));
    }
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      if (playMode === 'story' && gameState.level >= TOTAL_LEVELS) {
        saveMaxUnlockedStage(TOTAL_LEVELS);
        setMaxUnlockedStage(TOTAL_LEVELS);
      }
      if (gameState.level >= 20) unlockEnding('moon_legend');
      if (
        playMode === 'sprint_60' ||
        playMode === 'paparazzi_safari' ||
        playMode === 'puzzle_stealth'
      ) {
        unlockEnding('speedrun_flash');
        if (playMode === 'paparazzi_safari') {
          unlockAchievement('safari_photo_pro');
        }
      }
      if (
        playMode === 'tag_60' ||
        playMode === 'boss_rush' ||
        playMode === 'boss_gauntlet' ||
        playMode === 'infinite_dungeon'
      ) {
        unlockEnding('survival_king');
      }
      if (unlockedCards.length >= 25) unlockEnding('true_press_god');
      const align = gameState.alignment ?? 0;
      if (align >= 35) unlockEnding('justice_hero');
      else if (align <= -35) unlockEnding('notorious_phantom');
      else if ((gameState.romanceTotal ?? 0) >= (gameState.ambushTotal ?? 0)) {
        unlockEnding('forbidden_romance');
      }
      if (
        gameState.musicalTotal ||
        (gameState.triangleTotal ?? 0) >= 1 ||
        (gameState.scuffleTotal ?? 0) >= 1
      ) {
        unlockEnding('chaos_carnival');
      }
    }
    if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
      setSponsorBoostActive(false);
    }
  }, [
    gameState.alignment,
    gameState.ambushTotal,
    gameState.level,
    gameState.musicalTotal,
    gameState.romanceTotal,
    gameState.scuffleTotal,
    gameState.status,
    gameState.triangleTotal,
    playMode,
    unlockAchievement,
    unlockEnding,
    unlockedCards.length,
  ]);

  useEffect(() => {
    const canHandleBackKey =
      ['PLAYING', 'PAUSED'].includes(gameState.status) ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isAlbumOpen ||
      isPosterOpen ||
      isStudioOpen ||
      isDailyOpen ||
      isSponsorModalOpen ||
      isCheatSheetOpen ||
      isRoadmapOpen ||
      isPassportOpen ||
      isCastParadeOpen ||
      isCreditsOpen ||
      isComicOpen ||
      isTheaterOpen ||
      isSoundTestOpen ||
      isMapOpen ||
      isPhotoGalleryOpen ||
      viewfinderActive ||
      isGadgetPaletteOpen ||
      isDirectivePickerOpen;
    (window as unknown as Record<string, unknown>).canHandleBackKey =
      canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [
    gameState.status,
    isAlbumOpen,
    isCastParadeOpen,
    isCheatSheetOpen,
    isComicOpen,
    isCreditsOpen,
    isDailyOpen,
    isDirectivePickerOpen,
    isGadgetPaletteOpen,
    isGameMenuOpen,
    isHowToPlayOpen,
    isPassportOpen,
    isPosterOpen,
    isMapOpen,
    isPhotoGalleryOpen,
    isRoadmapOpen,
    isSoundTestOpen,
    isSponsorModalOpen,
    isStudioOpen,
    isTheaterOpen,
    viewfinderActive,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target?.closest?.('input, textarea, select'));
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'p' || e.key === 'P' || e.code === 'KeyP')
      ) {
        gameAudio.playCrispClick();
        setViewfinderActive((v) => {
          const next = !v;
          if (next) {
            setIsMapOpen(false);
            setViewfinderZoom(1.35);
            viewfinderZoomRef.current = 1.35;
          }
          return next;
        });
        return;
      }
      if (
        !inInput &&
        viewfinderActive &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'Enter' || e.code === 'Enter')
      ) {
        e.preventDefault();
        triggerViewfinderShutter();
        return;
      }
      if (
        !inInput &&
        keyScheme === 'std' &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'x' || e.key === 'X' || e.code === 'KeyX')
      ) {
        gameAudio.playCrispClick();
        setShoulderSide((s) => (s === 1 ? -1 : 1));
        return;
      }
      if (
        !inInput &&
        keyScheme === 'std' &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ')
      ) {
        gameAudio.playCrispClick();
        cameraRecenterRequestRef.current += 1;
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'm' || e.key === 'M' || e.code === 'KeyM')
      ) {
        toggleDungeonMap();
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'v' || e.key === 'V' || e.code === 'KeyV')
      ) {
        rollRequestRef.current += 1;
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'b' || e.key === 'B' || e.code === 'KeyB')
      ) {
        whistleRequestRef.current += 1;
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'g' || e.key === 'G' || e.code === 'KeyG')
      ) {
        poseRequestRef.current += 1;
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'h' || e.key === 'H' || e.code === 'KeyH')
      ) {
        setHideHud((v) => !v);
        return;
      }
      if (
        !inInput &&
        keyScheme === 'alt' &&
        gameStateRef.current.status === 'PLAYING'
      ) {
        if (e.code === 'KeyZ') {
          flashRequestRef.current += 1;
          return;
        }
        if (e.code === 'KeyX') {
          rollRequestRef.current += 1;
          return;
        }
        if (e.code === 'KeyN') {
          whistleRequestRef.current += 1;
          return;
        }
      }
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      if (isPhotoGalleryOpen) { e.preventDefault(); setIsPhotoGalleryOpen(false); return; }
      if (viewfinderActive) { e.preventDefault(); setViewfinderActive(false); return; }
      if (isMapOpen) { e.preventDefault(); setIsMapOpen(false); return; }
      if (isGadgetPaletteOpen) { e.preventDefault(); setIsGadgetPaletteOpen(false); return; }
      if (isSoundTestOpen) { e.preventDefault(); setIsSoundTestOpen(false); return; }
      if (isTheaterOpen) { e.preventDefault(); setIsTheaterOpen(false); return; }
      if (isComicOpen) { e.preventDefault(); setIsComicOpen(false); return; }
      if (isCreditsOpen) { e.preventDefault(); setIsCreditsOpen(false); return; }
      if (isCastParadeOpen) { e.preventDefault(); setIsCastParadeOpen(false); return; }
      if (isPassportOpen) { e.preventDefault(); setIsPassportOpen(false); return; }
      if (isRoadmapOpen) { e.preventDefault(); setIsRoadmapOpen(false); return; }
      if (isDailyOpen) { e.preventDefault(); setIsDailyOpen(false); return; }
      if (isSponsorModalOpen) { e.preventDefault(); setIsSponsorModalOpen(false); return; }
      if (isCheatSheetOpen) { e.preventDefault(); setIsCheatSheetOpen(false); return; }
      if (isDirectivePickerOpen) { e.preventDefault(); setIsDirectivePickerOpen(false); return; }
      if (isStudioOpen) { e.preventDefault(); setIsStudioOpen(false); return; }
      if (isPosterOpen) { e.preventDefault(); setIsPosterOpen(false); return; }
      if (isAlbumOpen) { e.preventDefault(); setIsAlbumOpen(false); return; }
      if (isHowToPlayOpen) { e.preventDefault(); setIsHowToPlayOpen(false); return; }
      if (gameStateRef.current.status === 'PLAYING') {
        e.preventDefault();
        setIsGameMenuOpen((prev) => !prev);
      } else if (gameStateRef.current.status === 'START') {
        exitChat({}).catch(() => {});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    exitChat,
    isAlbumOpen,
    isCastParadeOpen,
    isCheatSheetOpen,
    isComicOpen,
    isCreditsOpen,
    isDailyOpen,
    isDirectivePickerOpen,
    isGadgetPaletteOpen,
    isHowToPlayOpen,
    isMapOpen,
    isPassportOpen,
    isPhotoGalleryOpen,
    isPosterOpen,
    isRoadmapOpen,
    isSoundTestOpen,
    isSponsorModalOpen,
    isStudioOpen,
    isTheaterOpen,
    keyScheme,
    toggleDungeonMap,
    triggerViewfinderShutter,
    viewfinderActive,
  ]);

  const startRun = useCallback(
    (
      level: number,
      score: number,
      carryTotals?: Partial<GameState>,
      skipDirectivePicker = false,
      modeOverride?: PlayMode,
    ) => {
      const effMode = modeOverride ?? playMode;
      const clampedLevel =
        effMode === 'infinite_dungeon'
          ? Math.max(1, level)
          : Math.max(1, Math.min(TOTAL_LEVELS, level));
      const pz =
        effMode === 'puzzle_stealth'
          ? (STEALTH_PUZZLES.find((p) => p.id === activePuzzleId) ??
            STEALTH_PUZZLES[0])
          : null;
      const stageCfg =
        effMode === 'action_gym'
          ? ACTION_GYM_STAGE
          : effMode === 'dojo'
            ? DOJO_STAGE
            : effMode === 'boss_rush' || effMode === 'boss_gauntlet'
              ? BOSS_RUSH_STAGE
              : effMode === 'infinite_dungeon'
                ? generateInfiniteDungeonStage(clampedLevel)
                : STAGES[Math.max(0, Math.min(TOTAL_LEVELS - 1, clampedLevel - 1))];
      const initTimer =
        effMode === 'paparazzi_safari'
          ? 75
          : pz
            ? pz.timeLimit
            : effMode === 'sprint_60' || effMode === 'tag_60'
              ? 60
              : Math.round(
                  (getConfig('timeLimit') + (stageCfg.level - 1) * 10) *
                    (challenges.includes('tiny_time') ? 0.65 : 1.0),
                );
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      setIsGameMenuOpen(false);
      setIsMapOpen(false);
      setViewfinderActive(false);
      setIsPhotoGalleryOpen(false);
      setFilmRemaining(FILM_MAX_PER_NIGHT);
      filmRemainingRef.current = FILM_MAX_PER_NIGHT;
      setStagePhotos([]);
      setIsGadgetPaletteOpen(false);
      setShowPaperExtras(false);
      setIsHowToPlayOpen(false);
      setIsCheatSheetOpen(false);
      setIsAlbumOpen(false);
      setIsSponsorModalOpen(false);
      setLaunchBeat('');
      setShutterFlash(null);
      setGachaHeadline('');
      setMvpSummary(null);
      setActiveDirective(null);
      // Zero-Modal Night 1 Onboarding (Sprint 3.3): skip interrupting modals/cut-ins on Night 1 Story
      // so new players enter live 3D stealth immediately with ZERO modal walls!
      const isZeroModalNight1 = effMode === 'story' && clampedLevel === 1;
      setSpotlightVisible(
        !isZeroModalNight1 &&
          effMode !== 'dojo' &&
          effMode !== 'action_gym' &&
          effMode !== 'sprint_60' &&
          effMode !== 'tag_60',
      );
      if (!carryTotals) {
        setBingoDone([]);
        prevBingoLinesRef.current = 0;
        if (clampedLevel === 1) setRtaTotalSec(0);
      }
      if (!skipDirectivePicker && !isZeroModalNight1) {
        setDirectiveChoices(pickThreeDirectives());
        setIsDirectivePickerOpen(true);
      } else {
        setIsDirectivePickerOpen(false);
      }
      if (!carryTotals) {
        setScoopLog([]);
        setRelationLinks([]);
      }
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
      setStats({
        ...DEFAULT_STATS,
        targetScoop: pz ? pz.targetScoop : stageCfg.targetScoop,
        missionLabel:
          lang === 'en' ? stageCfg.mission.titleEn : stageCfg.mission.titleJa,
        alignment: carryTotals?.alignment ?? 0,
        fameBonusActive: Math.abs(carryTotals?.alignment ?? 0) >= 40,
        lastHeadline: lang === 'en' ? stageCfg.subtitleEn : stageCfg.subtitle,
      });
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
        timer: initTimer,
        lives: getConfig('startingLives'),
        failReason: undefined,
        alignment: carryTotals?.alignment ?? 0,
        romanceTotal: carryTotals?.romanceTotal ?? 0,
        ambushTotal: carryTotals?.ambushTotal ?? 0,
        bribeTotal: carryTotals?.bribeTotal ?? 0,
        coupleTotal: carryTotals?.coupleTotal ?? 0,
        triangleTotal: carryTotals?.triangleTotal ?? 0,
        scuffleTotal: carryTotals?.scuffleTotal ?? 0,
        directorHitTotal: Boolean(carryTotals?.directorHitTotal),
        musicalTotal: Boolean(carryTotals?.musicalTotal),
      }));
      setGameKey((prev) => prev + 1);
      if (sdk) {
        sdk.startGame();
      }
    },
    [activePuzzleId, challenges, lang, playMode, sdk],
  );

  const initGame = useCallback(() => {
    gameAudio.playCrispClick();
    if (playMode === 'dojo' || playMode === 'action_gym') {
      setPlayMode('story');
      setShowTelemetryHud(false);
      setShowVisionRays(false);
    }
    if (playMode === 'weekly_seed') {
      startRun(weeklySeed.stageLevel, 0, undefined, true);
      setActiveDirective(weeklySeed.directiveId);
      return;
    }
    if (playMode === 'boss_rush' || playMode === 'boss_gauntlet') {
      startRun(TOTAL_LEVELS, 0);
      return;
    }
    if (playMode === 'puzzle_stealth') {
      const pz =
        STEALTH_PUZZLES.find((p) => p.id === activePuzzleId) ??
        STEALTH_PUZZLES[0];
      startRun(pz.stageLevel, 0, undefined, true);
      return;
    }
    if (playMode === 'infinite_dungeon') {
      setInfiniteFloor(1);
      startRun(1, 0, undefined, true);
      return;
    }
    if (
      playMode === 'sprint_60' ||
      playMode === 'tag_60' ||
      playMode === 'paparazzi_safari'
    ) {
      startRun(chosenStartStage, 0, undefined, true);
      return;
    }
    if (rtaMode) {
      setRtaTotalSec(0);
      startRun(1, 0, undefined, true);
      return;
    }
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(chosenStartStage, 0);
    }
  }, [
    activePuzzleId,
    chosenStartStage,
    persistenceEnabled,
    playMode,
    rtaMode,
    startRun,
    weeklySeed,
  ]);

  const startDojo = useCallback(() => {
    gameAudio.playCrispClick();
    setPlayMode('dojo');
    startRun(1, 0, undefined, true, 'dojo');
  }, [startRun]);

  const startActionGym = useCallback(() => {
    gameAudio.playCrispClick();
    setPlayMode('action_gym');
    setShowTelemetryHud(true);
    setShowVisionRays(true);
    startRun(1, 0, undefined, true, 'action_gym');
  }, [startRun]);

  const handleSprintComplete = useCallback(
    (finalScore: number, mode: PlayMode) => {
      setPressStars((prev) => {
        const ns = prev + 45;
        savePressStars(ns);
        return ns;
      });
      if (sponsorBoostActive) setSponsorBoostActive(false);
      if (mode === 'sprint_60') {
        const nextBest = saveSprintBestScore(finalScore);
        setSprintBest(nextBest);
        showToast(
          lang === 'en'
            ? `⏱️ 60s Sprint: ${finalScore}pt (Best: ${nextBest}pt)! +45★`
            : `⏱️ 60秒スプリント完走 ${finalScore}pt（自己ベスト ${nextBest}pt）+45★!`,
          3600,
        );
      } else if (mode === 'tag_60') {
        showToast(
          lang === 'en'
            ? `🏃 60s Tag Survived! ${finalScore}pt & +45★!`
            : `🏃 60秒鬼ごっこ完全逃走!! ${finalScore}pt & +45★!`,
          3600,
        );
      } else {
        showToast(
          lang === 'en'
            ? `📸 Photo Safari Finished! ${finalScore}pt & +45★!`
            : `📸 75秒激写サファリ完走!! ${finalScore}pt & +45★!`,
          3600,
        );
      }
    },
    [lang, showToast, sponsorBoostActive],
  );

  useEffect(() => {
    if (!spotlightVisible || gameState.status !== 'PLAYING' || isDirectivePickerOpen) {
      return;
    }
    const id = window.setTimeout(() => setSpotlightVisible(false), 1800);
    return () => window.clearTimeout(id);
  }, [spotlightVisible, gameState.status, isDirectivePickerOpen, gameKey]);

  const handleDojoComplete = useCallback(() => {
    setPressStars((prev) => {
      const next = prev + 30;
      savePressStars(next);
      return next;
    });
    setPlayMode('story');
    setGameState((prev) => ({...prev, status: 'START'}));
    showToast(
      lang === 'en'
        ? '🎓 Dojo Cleared! Earned +30 Press Stars ★'
        : '🎓 15秒道場クリア！プレススター +30★ 獲得！',
      3400,
    );
  }, [lang, showToast]);

  const resetGame = useCallback(() => {
    gameAudio.playCrispClick();
    if (playMode === 'story') {
      startRun(1, 0);
    } else {
      initGame();
    }
  }, [initGame, playMode, startRun]);

  const handleGraffitiFound = useCallback(
    (stageLevel: number) => {
      setGraffitiFound((prev) => {
        if (prev.includes(stageLevel)) return prev;
        const next = [...prev, stageLevel];
        saveGraffitiFound(next);
        return next;
      });
      setPressStars((p) => {
        const ns = p + 10;
        savePressStars(ns);
        return ns;
      });
    },
    [],
  );

  const startNextLevel = useCallback(() => {
    gameAudio.playCrispClick();
    const cur = gameStateRef.current;
    if (playMode === 'infinite_dungeon') {
      const nextFloor = infiniteFloor + 1;
      setInfiniteFloor(nextFloor);
      setInfiniteBestFloor(saveInfiniteBestFloor(nextFloor));
      if (nextFloor >= 2) unlockAchievement('infinite_b5');
      startRun(
        nextFloor,
        cur.score,
        {
          alignment: cur.alignment ?? 0,
          romanceTotal: cur.romanceTotal ?? 0,
          ambushTotal: cur.ambushTotal ?? 0,
          bribeTotal: cur.bribeTotal ?? 0,
          coupleTotal: cur.coupleTotal ?? 0,
          triangleTotal: cur.triangleTotal ?? 0,
          scuffleTotal: cur.scuffleTotal ?? 0,
          directorHitTotal: Boolean(cur.directorHitTotal),
          musicalTotal: Boolean(cur.musicalTotal),
        },
        true,
      );
      return;
    }
    const nextLvl = Math.min(TOTAL_LEVELS, cur.level + 1);
    startRun(nextLvl, cur.score, {
      alignment: cur.alignment ?? 0,
      romanceTotal: cur.romanceTotal ?? 0,
      ambushTotal: cur.ambushTotal ?? 0,
      bribeTotal: cur.bribeTotal ?? 0,
      coupleTotal: cur.coupleTotal ?? 0,
      triangleTotal: cur.triangleTotal ?? 0,
      scuffleTotal: cur.scuffleTotal ?? 0,
      directorHitTotal: Boolean(cur.directorHitTotal),
      musicalTotal: Boolean(cur.musicalTotal),
    });
  }, [infiniteFloor, playMode, startRun, unlockAchievement]);

  const quitToMenu = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsAlbumOpen(false);
    setIsPosterOpen(false);
    setIsGadgetPaletteOpen(false);
    setIsSoundTestOpen(false);
    setIsCheatSheetOpen(false);
    setIsDirectivePickerOpen(false);
    setSpotlightVisible(false);
    setShowPaperExtras(false);
    setGameState((prev) => ({...prev, status: 'START'}));
  }, []);

  const triggerDamageFlash = useCallback(() => {
    triggerHaptic(hapticsOn, [40, 25, 40]);
    setDamageFlash(true);
    if (damageTimerRef.current) window.clearTimeout(damageTimerRef.current);
    damageTimerRef.current = window.setTimeout(() => setDamageFlash(false), 320);
  }, [hapticsOn]);

  const triggerScoopFlash = useCallback(
    (
      headline: string,
      points: number,
      tone: ScoopTone,
      cardId?: ScoopCardId,
      isFoil = false,
      elapsedSec = 0,
    ) => {
      gameAudio.playCrispClick();
      let rarity: ScoopRarity | undefined = undefined;
      let isNewCard = false;
      if (cardId) {
        rarity = getScoopCardMeta(cardId).rarity;
        isNewCard = unlockCard(cardId, isFoil);
      }
      setShutterFlash({headline, points, rarity, isNewCard, isFoil});
      setScoopLog((prev) => [
        {
          id: nextScoopIdRef.current++,
          headline,
          points,
          tone,
          cardId,
          rarity,
          foil: isFoil,
          elapsedSec,
        },
        ...prev.slice(0, 19),
      ]);
      if (shutterTimerRef.current) window.clearTimeout(shutterTimerRef.current);
      shutterTimerRef.current = window.setTimeout(() => {
        setShutterFlash(null);
      }, 950);
    },
    [unlockCard],
  );

  const handleRelationEvent = useCallback(
    (from: string, to: string, kind: RelationLink['kind']) => {
      setRelationLinks((prev) => {
        if (prev.some((r) => r.from === from && r.to === to && r.kind === kind)) {
          return prev;
        }
        return [
          {id: nextRelIdRef.current++, from, to, kind},
          ...prev.slice(0, 7),
        ];
      });
    },
    [],
  );

  const handleLiveComment = useCallback((text: string, tone: ScoopTone) => {
    const id = nextCommentIdRef.current++;
    const topPct = 14 + ((id * 13) % 24);
    const colorClass =
      tone === 'romance'
        ? 'text-pink-200 drop-shadow-[0_1px_4px_rgba(236,72,153,0.9)]'
        : tone === 'justice'
          ? 'text-sky-200 drop-shadow-[0_1px_4px_rgba(14,165,233,0.9)]'
          : 'text-amber-200 drop-shadow-[0_1px_4px_rgba(245,158,11,0.9)]';
    setLiveComments((prev) => [...prev.slice(-4), {id, text, topPct, colorClass}]);
    window.setTimeout(() => {
      setLiveComments((prev) => prev.filter((c) => c.id !== id));
    }, 5200);
  }, []);

  const toggleLanguage = useCallback(() => {
    gameAudio.playCrispClick();
    setLang((prev) => (prev === 'ja' ? 'en' : 'ja'));
  }, []);

  const topScoops = useMemo(() => {
    const seen = new Set<string>();
    const unique: ScoopFeedItem[] = [];
    const sorted = [...scoopLog].sort((a, b) => b.points - a.points);
    for (const item of sorted) {
      if (seen.has(item.headline)) continue;
      seen.add(item.headline);
      unique.push(item);
      if (unique.length >= 3) break;
    }
    return unique;
  }, [scoopLog]);

  usePlaygroundGameLifecycle(gameState, sdk);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      startRun(1, 0, undefined, true);
    }
  }, [startRun]);

  const isPaused =
    gameState.status !== 'PLAYING' ||
    isGameMenuOpen ||
    isHowToPlayOpen ||
    isCheatSheetOpen ||
    isAlbumOpen ||
    isPosterOpen ||
    isStudioOpen ||
    isDailyOpen ||
    isSponsorModalOpen ||
    isRoadmapOpen ||
    isPassportOpen ||
    isCastParadeOpen ||
    isCreditsOpen ||
    isComicOpen ||
    isTheaterOpen ||
    isSoundTestOpen ||
    isMapOpen ||
    isPhotoGalleryOpen ||
    isGadgetPaletteOpen ||
    isDirectivePickerOpen;
  const showWorldLabels =
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen &&
    !isHowToPlayOpen &&
    !isCheatSheetOpen &&
    !isAlbumOpen &&
    !isPosterOpen &&
    !isStudioOpen &&
    !isDailyOpen &&
    !isSponsorModalOpen &&
    !isRoadmapOpen &&
    !isPassportOpen &&
    !isCastParadeOpen &&
    !isCreditsOpen &&
    !isComicOpen &&
    !isTheaterOpen &&
    !isSoundTestOpen &&
    !isMapOpen &&
    !isPhotoGalleryOpen &&
    !viewfinderActive &&
    !isGadgetPaletteOpen &&
    !isDirectivePickerOpen;
  const isMusicPlaying =
    gameState.status === 'PLAYING' ||
    gameState.status === 'LEVEL_COMPLETE' ||
    isSoundTestOpen;

  const currentStage = useMemo(() => {
    if (playMode === 'action_gym') return ACTION_GYM_STAGE;
    if (playMode === 'dojo') return DOJO_STAGE;
    if (playMode === 'boss_rush' || playMode === 'boss_gauntlet') {
      return BOSS_RUSH_STAGE;
    }
    if (playMode === 'infinite_dungeon') {
      return generateInfiniteDungeonStage(infiniteFloor);
    }
    if (playMode === 'puzzle_stealth') {
      const pz =
        STEALTH_PUZZLES.find((p) => p.id === activePuzzleId) ??
        STEALTH_PUZZLES[0];
      const base =
        STAGES[Math.max(0, Math.min(TOTAL_LEVELS - 1, pz.stageLevel - 1))];
      return {
        ...base,
        name: pz.titleJa,
        nameEn: pz.titleEn,
        subtitle: pz.ruleJa,
        subtitleEn: pz.ruleEn,
        targetScoop: pz.targetScoop,
      };
    }
    return STAGES[
      Math.max(0, Math.min(TOTAL_LEVELS - 1, (gameState.level || 1) - 1))
    ];
  }, [activePuzzleId, gameState.level, infiniteFloor, playMode]);

  useEffect(() => {
    if (gameState.status !== 'PLAYING' && !isSoundTestOpen) {
      gameAudio.setAmbient('off');
      return;
    }
    if (isGameMenuOpen && !isSoundTestOpen) {
      gameAudio.setAmbient('off');
      return;
    }
    if (ambientMode !== 'auto') {
      gameAudio.setAmbient(ambientMode);
      return;
    }
    const ft = currentStage.floorType;
    const autoKind: AmbientSoundscapeId =
      weather === 'storm'
        ? 'rain_night'
        : ft === 'ferry' || ft === 'undersea_dome'
          ? 'ocean_breeze'
          : ft === 'space_station' || ft === 'lunar_base'
            ? 'space_hum'
            : 'jazz_crowd';
    gameAudio.setAmbient(autoKind);
  }, [
    ambientMode,
    currentStage.floorType,
    gameState.status,
    isGameMenuOpen,
    isSoundTestOpen,
    weather,
  ]);
  const stageDisplayName =
    lang === 'en' ? currentStage.nameEn : currentStage.name;

  const maxAffinityKey = useMemo(() => {
    for (const [k, v] of Object.entries(affinityMap)) {
      if (v >= 5) return k;
    }
    return null;
  }, [affinityMap]);

  const reporterRank = useMemo(
    () => computeReporterRank(unlockedCards.length, achievements.length),
    [unlockedCards.length, achievements.length],
  );

  const headlineData = computeMorningHeadlineLocalized(
    lang,
    gameState.alignment ?? stats.alignment,
    gameState.romanceTotal ?? stats.romanceCount,
    gameState.ambushTotal ?? stats.ambushCount,
    gameState.bribeTotal ?? stats.bribeCount,
    gameState.coupleTotal ?? stats.coupleCount,
    gameState.triangleTotal ?? stats.triangleCount,
    gameState.scuffleTotal ?? stats.scuffleCount,
    Boolean(gameState.directorHitTotal || stats.directorHit),
    Boolean(gameState.musicalTotal),
    unlockedCards.length >= SCOOP_CARDS.length,
    gameState.status === 'VICTORY' ? maxAffinityKey : null,
    difficulty,
  );

  useEffect(() => {
    if (
      gameState.status === 'LEVEL_COMPLETE' ||
      gameState.status === 'VICTORY'
    ) {
      unlockCard(headlineData.featuredCardId);
      const issueKey = `${gameKey}-${gameState.status}-${gameState.level}`;
      if (savedIssueKeyRef.current !== issueKey) {
        savedIssueKeyRef.current = issueKey;
        setPressClimaxActive(true);
        const updatedShelf = saveTabloidIssue({
          headline:
            gameState.status === 'VICTORY' ? headlineData.title : t.extraTitle,
          cardId: headlineData.featuredCardId,
          foil: foilCards.includes(headlineData.featuredCardId),
          score: gameState.score,
          stageName: stageDisplayName,
        });
        setTabloidShelf(updatedShelf);
        if (gameState.score > 0) {
          const updatedHof = recordHallOfFame({
            score: gameState.score,
            stageName: stageDisplayName,
            outfitId: selectedOutfit,
            rankTitle:
              lang === 'en' ? reporterRank.titleEn : reporterRank.titleJa,
            headline:
              gameState.status === 'VICTORY' ? headlineData.title : t.extraTitle,
          });
          setHallOfFame(updatedHof);
        }
      }
    }
  }, [
    foilCards,
    gameKey,
    gameState.level,
    gameState.score,
    gameState.status,
    headlineData.featuredCardId,
    headlineData.title,
    lang,
    reporterRank.titleEn,
    reporterRank.titleJa,
    selectedOutfit,
    stageDisplayName,
    t.extraTitle,
    unlockCard,
  ]);

  const activeBgmUrl = useMemo(() => {
    if (bgmMode >= 0 && bgmMode < AVAILABLE_MUSIC_TRACKS.length) {
      return AVAILABLE_MUSIC_TRACKS[bgmMode].url;
    }
    // Auto-Fever Jukebox: switches dynamically to energetic Funk during Fever!
    if (stats.feverActive) {
      return AVAILABLE_MUSIC_TRACKS[2].url;
    }
    return AVAILABLE_MUSIC_TRACKS[0].url;
  }, [bgmMode, stats.feverActive]);

  const bgmLabelText = musicMuted
    ? 'Off'
    : bgmMode === -1
      ? lang === 'en'
        ? '🎷 Dynamic 5-Stem'
        : '🎷 状態連動5層ジャズ'
      : bgmMode === 0
        ? 'Noir Jazz'
        : bgmMode === 1
          ? 'Cool Stealth'
          : 'Funk Heist';

  // Milestone 5 / Sprint 5.1 — Drive 5-Stem Interactive Noir Jazz BGM in Real Time!
  const useDynamic5Stem = bgmMode === -1;
  useEffect(() => {
    const activePlay = isMusicPlaying && useDynamic5Stem && !musicMuted;
    const isRomanceNow =
      stats.lastHeadlineTone === 'romance' ||
      stats.coupleCount > 0 ||
      stats.liveSnapReady;
    const isTensionNow =
      stats.nearNpc ||
      stats.wantedLevel > 0 ||
      stats.alertCount > 0 ||
      stats.blackoutTimer > 0;
    const isAlertNow = stats.alertCount > 0;
    const isClimaxNow =
      stats.mailboxUnlocked ||
      stats.feverActive ||
      stats.chaosCarnivalTimer > 0;

    dynamicNoirBgm.update({
      playing: activePlay,
      muted: musicMuted,
      ducked:
        autoDuckOn &&
        (Boolean(radioLine) ||
          spotlightVisible ||
          isGameMenuOpen ||
          pressClimaxActive),
      volume: bgmVolume / 100,
      tempoScale: isSoundTestOpen
        ? testBgmRate
        : stats.slowMoTimer > 0
          ? 0.86
          : 1.0,
      tension: isTensionNow ? 0.92 : 0.12,
      alert: isAlertNow ? 1.0 : 0.0,
      romance: isRomanceNow && !isAlertNow ? 0.95 : isRomanceNow ? 0.45 : 0.0,
      climax: isClimaxNow ? 1.0 : 0.0,
    });
  }, [
    autoDuckOn,
    bgmVolume,
    isGameMenuOpen,
    isMusicPlaying,
    isSoundTestOpen,
    musicMuted,
    pressClimaxActive,
    radioLine,
    spotlightVisible,
    stats.alertCount,
    stats.blackoutTimer,
    stats.chaosCarnivalTimer,
    stats.coupleCount,
    stats.feverActive,
    stats.lastHeadlineTone,
    stats.liveSnapReady,
    stats.mailboxUnlocked,
    stats.nearNpc,
    stats.slowMoTimer,
    stats.wantedLevel,
    testBgmRate,
    useDynamic5Stem,
  ]);

  useEffect(() => {
    return () => {
      dynamicNoirBgm.stop();
    };
  }, []);

  // Eyes-closed Audio Telegraph: Play distinct Brass & Bell fanfare the instant Postbox unlocks!
  useEffect(() => {
    if (
      gameState.status === 'PLAYING' &&
      stats.mailboxUnlocked &&
      !prevMailboxUnlockedRef.current
    ) {
      gameAudio.playPostboxUnlockFanfare();
    }
    prevMailboxUnlockedRef.current =
      gameState.status === 'PLAYING' && stats.mailboxUnlocked;
  }, [gameState.status, stats.mailboxUnlocked]);

  const alignLabel =
    stats.alignment >= 15
      ? t.alignJustice(stats.alignment)
      : stats.alignment <= -15
        ? t.alignInfamy(Math.abs(stats.alignment))
        : t.alignNobody;
  const alignBadgeClass =
    stats.alignment >= 40
      ? 'bg-sky-500/30 border-sky-300 text-sky-100'
      : stats.alignment <= -40
        ? 'bg-fuchsia-600/35 border-fuchsia-300 text-fuchsia-100'
        : stats.alignment >= 15
          ? 'bg-sky-950/80 border-sky-500/60 text-sky-200'
          : stats.alignment <= -15
            ? 'bg-purple-950/80 border-purple-500/60 text-purple-200'
            : 'bg-slate-800/90 border-slate-600 text-slate-300';

  const albumCount = unlockedCards.length;
  const albumTotal = SCOOP_CARDS.length;
  const activeOutfitMeta = getOutfitMeta(selectedOutfit);
  const nightsClearedCount = Object.keys(stageRecords).length;
  const completionPct = Math.min(
    100,
    Math.round(
      ((nightsClearedCount +
        albumCount +
        achievements.length +
        unlockedEndings.length +
        graffitiFound.length +
        clearedPuzzles.length) /
        (TOTAL_LEVELS +
          albumTotal +
          ACHIEVEMENTS.length +
          ENDINGS_CATALOG.length +
          20 +
          STEALTH_PUZZLES.length)) *
        100,
    ),
  );
  const timeGreeting = useMemo(() => getTimeOfDayGreeting(lang), [lang]);

  const claimFinaleGift = useCallback(() => {
    if (finaleGiftClaimed) return;
    saveFinaleGiftClaimed();
    setFinaleGiftClaimed(true);
    setScoopBank((b) => {
      const nb = b + 500;
      saveScoopBank(nb);
      return nb;
    });
    setPressStars((s) => {
      const ns = s + 100;
      savePressStars(ns);
      return ns;
    });
    gameAudio.playVictoryFanfare();
    showToast(
      lang === 'en'
        ? '🎊 1,000-Idea Grand Gift Claimed! +500pt & +100★!'
        : '🎊 1,000案達成記念ギフト獲得!! +500pt & +100★!!',
      3400,
    );
  }, [finaleGiftClaimed, lang, showToast]);

  const copyRunSummaryText = useCallback(() => {
    const titleStr = paperName.trim() || t.gameTitle;
    const headStr = gachaHeadline || headlineData.title;
    const text = `🗞️ ${titleStr} v5.3\n📰 ${headStr}\n🏆 ${gameState.score}pt • ${stageDisplayName} • 📸 ${albumCount}/${albumTotal} • 🌍 ${completionPct}%`;
    try {
      void navigator.clipboard?.writeText(text);
    } catch {}
    gameAudio.playConfirmSelect();
    showToast(t.shareCopiedToast, 2600);
  }, [
    albumCount,
    albumTotal,
    completionPct,
    gachaHeadline,
    gameState.score,
    headlineData.title,
    paperName,
    showToast,
    stageDisplayName,
    t.gameTitle,
    t.shareCopiedToast,
  ]);

  const copyDiagnosticsInfo = useCallback(() => {
    const info = [
      'PRISON ROMANCE v5.3 (ULTRA POLISH EDITION)',
      `Viewport: ${window.innerWidth}x${window.innerHeight} DPR:${window.devicePixelRatio}`,
      `Eco:${ecoMode} LowFX:${lowGraphicsMode} Touch:${showTouchControls}`,
      `Progress: ${completionPct}% (Nights ${nightsClearedCount}/20, Album ${albumCount}/${albumTotal}, Trophies ${achievements.length}/${ACHIEVEMENTS.length}, Endings ${unlockedEndings.length}/${ENDINGS_CATALOG.length})`,
    ].join('\n');
    try {
      void navigator.clipboard?.writeText(info);
    } catch {}
    gameAudio.playConfirmSelect();
    showToast(t.diagCopiedToast, 2600);
  }, [
    achievements.length,
    albumCount,
    albumTotal,
    completionPct,
    ecoMode,
    lowGraphicsMode,
    nightsClearedCount,
    showToast,
    showTouchControls,
    t.diagCopiedToast,
    unlockedEndings.length,
  ]);

  const customPhotoPool = useMemo<ScoopCardId[]>(() => {
    const pool: ScoopCardId[] = [headlineData.featuredCardId];
    for (const sc of scoopLog) {
      if (sc.cardId && !pool.includes(sc.cardId)) pool.push(sc.cardId);
    }
    for (const id of unlockedCards) {
      if (!pool.includes(id)) pool.push(id);
    }
    return pool;
  }, [headlineData.featuredCardId, scoopLog, unlockedCards]);

  const stampOptions = useMemo(
    () =>
      lang === 'en'
        ? ['', 'SHOCKING!!', 'FORBIDDEN ♡', 'TOP SECRET', 'MEGA SCOOP!!']
        : ['', '衝撃!!', '禁断♡', '極秘LEAK', '特大スクープ!!'],
    [lang],
  );
  const displayedPaperCard =
    customPhotoPool[customPhotoIdx % Math.max(1, customPhotoPool.length)] ??
    headlineData.featuredCardId;
  const activeChallengeStamp = useMemo(() => {
    if (challenges.length === 0) return undefined;
    const first = CHALLENGE_MODIFIERS.find((c) => c.id === challenges[0]);
    if (!first) return undefined;
    return lang === 'en' ? first.stampEn : first.stampJa;
  }, [challenges, lang]);

  const displayedPaperStamp =
    stampOptions[customStampIdx % stampOptions.length] || activeChallengeStamp;

  const timelineEvents = useMemo(() => {
    return [...scoopLog].reverse().slice(-5);
  }, [scoopLog]);

  const readerMails = useMemo(
    () =>
      generateReaderMailReviews(
        lang,
        gameState.score,
        gameState.romanceTotal ?? stats.romanceCount,
        gameState.ambushTotal ?? stats.ambushCount,
      ),
    [
      lang,
      gameState.score,
      gameState.romanceTotal,
      gameState.ambushTotal,
      stats.romanceCount,
      stats.ambushCount,
    ],
  );

  const isDarkPaper =
    paperStyle === 'vip_gold' || paperStyle === 'cyber_tabloid';
  const paperSubBoxCls = isDarkPaper
    ? 'border-slate-600 bg-slate-900/85 text-slate-100'
    : 'border-stone-800/40 bg-white/80 text-stone-900';
  const paperMutedTextCls = isDarkPaper ? 'text-slate-300' : 'text-stone-700';

  const paperCardClass =
    paperStyle === 'white'
      ? 'bg-white text-stone-900 border-stone-900'
      : paperStyle === 'pink'
        ? 'bg-rose-50 text-rose-950 border-rose-800'
        : paperStyle === 'sakura_special'
          ? 'bg-gradient-to-b from-pink-50 to-rose-100 text-rose-950 border-pink-500'
          : paperStyle === 'cyber_tabloid'
            ? 'bg-[#0b1024] text-cyan-200 border-cyan-400'
            : paperStyle === 'vip_gold'
              ? 'bg-zinc-900 text-amber-200 border-amber-400'
              : 'bg-[#f6eedc] text-stone-900 border-stone-900';

  const comicPanels = useMemo(() => {
    const rev = [...scoopLog].reverse();
    const s1 = rev[0];
    const s2 = rev[Math.floor(rev.length / 2)];
    const s3 = rev[rev.length - 1];
    return [
      {
        tag: lang === 'en' ? '1. SETUP' : '【起】潜入開始',
        caption:
          s1?.headline ||
          (lang === 'en'
            ? `Snuck into ${stageDisplayName} with secret gadgets!`
            : `${stageDisplayName}へ秘密ガジェット片手に華麗に潜入！`),
        cardId: s1?.cardId ?? 'phantom_heist',
      },
      {
        tag: lang === 'en' ? '2. TWIST' : '【承】急展開',
        caption:
          s2?.headline ||
          (lang === 'en'
            ? 'Love letters & banana traps turned the shift upside down!'
            : '恋文とバナナ罠が炸裂しフロアの看守たちが大騒ぎ！'),
        cardId: s2?.cardId ?? 'forbidden_rendezvous',
      },
      {
        tag: lang === 'en' ? '3. CHAOS' : '【転】大修羅場',
        caption:
          s3?.headline ||
          (lang === 'en'
            ? 'Cameras flashed as drama & dancing exploded everywhere!'
            : 'シャッター音とダンスが交錯する空前絶後のカオス劇場!!'),
        cardId: s3?.cardId ?? 'love_triangle',
      },
      {
        tag: lang === 'en' ? '4. FINALE' : '【結】朝刊一面!!',
        caption: gachaHeadline || headlineData.title,
        cardId: displayedPaperCard,
      },
    ];
  }, [
    displayedPaperCard,
    gachaHeadline,
    headlineData.title,
    lang,
    scoopLog,
    stageDisplayName,
  ]);

  const paperCopies = Math.max(12000, Math.round(gameState.score * 420));

  const gadgetTotalCount =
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

  const gadgetLabelMap: Record<GadgetMode, string> = {
    auto: `AUTO 🎒${gadgetTotalCount}`,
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
  const gadgetPillLabel = gadgetLabelMap[activeGadget];

  const hasClaimableSeason = useMemo(
    () =>
      SEASON_TRACK.some(
        (tr) =>
          careerStats.totalScoopPts >= tr.reqPts &&
          !seasonClaimed.includes(tr.level),
      ),
    [careerStats.totalScoopPts, seasonClaimed],
  );
  const hudPillTextCls = largeHudText
    ? 'text-xs sm:text-sm'
    : 'text-[10px] sm:text-xs';

  const missingHints = useMemo(
    () =>
      getMissingCardHints(
        unlockedCards,
        gameState.level || 1,
        currentStage.dogs.length > 0,
      ),
    [unlockedCards, gameState.level, currentStage.dogs.length],
  );

  const aptitude = useMemo(
    () =>
      computePaparazziAptitude(careerStats, foilCards.length, achievements),
    [careerStats, foilCards.length, achievements],
  );

  const weatherBadgeLabel =
    weather === 'sunset'
      ? t.weatherSunset
      : weather === 'storm'
        ? t.weatherStorm
        : weather === 'neon'
          ? t.weatherNeon
          : t.weatherMidnight;

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex flex-col bg-[#121324] text-white select-none"
      style={{fontFamily: THEME.fontFamily}}>
      <BackgroundMusic
        url={activeBgmUrl}
        isPlaying={isMusicPlaying && !useDynamic5Stem}
        isMuted={musicMuted || useDynamic5Stem}
        volume={bgmVolume / 100}
        playbackRate={
          isSoundTestOpen
            ? testBgmRate
            : stats.slowMoTimer > 0
              ? 0.86
              : stats.alertCount > 0
                ? 1.12
                : stats.feverActive || stats.chaosCarnivalTimer > 0
                  ? 1.08
                  : 1.0
        }
        ducked={
          autoDuckOn &&
          (Boolean(radioLine) || spotlightVisible || isGameMenuOpen)
        }
      />

      {/* Milestone 3 / Sprint 3.2 — Ultra-Minimal 5-Element "Prison Tabloid" Top HUD Bar (<= 12% Screen!) */}
      {gameState.status === 'PLAYING' && !hideHud && (
        <TabloidTopHudBar
          lang={lang}
          playMode={playMode}
          level={gameState.level}
          totalLevels={TOTAL_LEVELS}
          infiniteFloor={infiniteFloor}
          timer={gameState.timer ?? 0}
          lives={gameState.lives ?? 0}
          stats={stats}
          showFps={showFps}
          fpsValue={fpsValue}
          largeHudText={largeHudText}
          slimHudFade={slimHudFade}
          simpleHud={simpleHud}
          showTouchControls={showTouchControls}
          rtaMode={rtaMode}
          gadgetPillLabel={gadgetPillLabel}
          activeLetter={activeLetter}
          viewfinderActive={viewfinderActive}
          isMapOpen={isMapOpen}
          capturedPhotoCount={capturedPhotos.length}
          filmRemaining={filmRemaining}
          filmMax={FILM_MAX_PER_NIGHT}
          filmUnlimited={filmUnlimited}
          onQuickRetry={() => {
            gameAudio.playCrispClick();
            startRun(
              gameStateRef.current.level,
              levelStartScoreRef.current,
              undefined,
              true,
            );
          }}
          onOpenGadgetPalette={() => {
            gameAudio.playCrispClick();
            setIsGadgetPaletteOpen(true);
          }}
          onCycleLetter={cycleLetter}
          onToggleViewfinder={() => {
            gameAudio.playCrispClick();
            setViewfinderActive((v) => !v);
          }}
          onOpenPhotoGallery={() => {
            gameAudio.playCrispClick();
            setIsPhotoGalleryOpen(true);
          }}
          onToggleMap={toggleDungeonMap}
          onOpenMenu={() => {
            gameAudio.playCrispClick();
            setPauseTab('main');
            setIsGameMenuOpen(true);
          }}
        />
      )}

      {/* 3D Canvas Container */}
      <div className="flex-1 w-full min-h-0 relative overflow-hidden">
        <Game
          key={gameKey}
          gameLevel={gameState.level}
          setGameState={setGameState}
          exitChat={exitChat}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          touchRef={touchRef}
          isPaused={isPaused}
          showWorldLabels={showWorldLabels}
          usingTouch={showTouchControls}
          balancedLoadout={balancedLoadout}
          onConsumeCraftedBonus={consumeCraftedBonus}
          assistOnRef={assistOnRef}
          lang={lang}
          outfit={selectedOutfit}
          palette={selectedPalette}
          accessory={selectedAccessory}
          accessoryLoadout={accessoryLoadout}
          weather={weather}
          season={seasonTheme}
          sponsorBoostActive={sponsorBoostActive}
          playMode={playMode}
          difficulty={difficulty}
          challenges={challenges}
          lowGraphicsMode={lowGraphicsMode}
          ecoMode={ecoMode}
          colorblindMode={colorblindMode}
          targetGuideEnabled={targetGuideEnabled}
          mirrorMode={mirrorMode}
          nightmareMode={nightmareMode}
          omikujiLuck={omikuji?.luck ?? null}
          blindSpotGuideOn={blindSpotGuideOn}
          lightingTint={lightingTint}
          infiniteFloor={infiniteFloor}
          activePuzzleId={activePuzzleId}
          graffitiCollectedInitially={graffitiFound.includes(gameState.level)}
          onGraffitiFound={handleGraffitiFound}
          selectedPartner={selectedPartner}
          affinityMap={affinityMap}
          onCastMetric={handleCastMetric}
          starterDisguise={starterDisguise}
          gadgetMastery={gadgetMastery}
          onGadgetUsed={handleGadgetUsed}
          craftedBonusRef={craftedBonusRef}
          shakeLevel={shakeLevel}
          visualSfxOn={visualSfxOn}
          activeDirective={activeDirective}
          activeGadget={activeGadget}
          activeLetter={activeLetter}
          cameraPreset={cameraPreset}
          activeGadgetRef={activeGadgetRef}
          activeLetterRef={activeLetterRef}
          cameraPresetRef={cameraPresetRef}
          cameraZoomRef={cameraZoomRef}
          cameraOrbitYawRef={cameraOrbitYawRef}
          cameraOrbitPitchRef={cameraOrbitPitchRef}
          shoulderSide={shoulderSide}
          cameraRecenterRequestRef={cameraRecenterRequestRef}
          viewfinderActive={viewfinderActive}
          viewfinderZoomRef={viewfinderZoomRef}
          onViewfinderZoomChange={setViewfinderZoom}
          shutterRequestRef={shutterRequestRef}
          filmRemainingRef={filmRemainingRef}
          filmUnlimited={filmUnlimited}
          capturedPhotos={capturedPhotos}
          onConsumeFilm={handleConsumeFilm}
          onRefillFilm={handleRefillFilm}
          onViewfinderEval={setViewfinderEval}
          onPhotoCaptured={handlePhotoCaptured}
          playerBodyType={playerBodyType}
          playerCosplay={playerCosplay}
          upgradesRef={upgradesRef}
          flashRequestRef={flashRequestRef}
          duelWinRequestRef={duelWinRequestRef}
          rollRequestRef={rollRequestRef}
          whistleRequestRef={whistleRequestRef}
          poseRequestRef={poseRequestRef}
          telemetryRef={telemetryRef}
          mapSnapshotRef={mapSnapshotRef}
          mapOpenRef={mapOpenRef}
          refreshMapSnapshotRef={refreshMapSnapshotRef}
          showVisionRays={showVisionRays}
          gymRefillRequestRef={gymRefillRequestRef}
          gymBatonRequestRef={gymBatonRequestRef}
          gymFiestaRequestRef={gymFiestaRequestRef}
          gymWindRequestRef={gymWindRequestRef}
          gymKoRequestRef={gymKoRequestRef}
          gymDefeatPreviewRequestRef={gymDefeatPreviewRequestRef}
          gymHurtRequestRef={gymHurtRequestRef}
          gymCrowdSize={gymCrowdSize}
          onCycleGadget={cycleGadget}
          onCycleLetter={cycleLetter}
          onCycleCamera={cycleCamera}
          onStatsSync={setStats}
          onLaunchBeatChange={setLaunchBeat}
          onDamageFlash={triggerDamageFlash}
          onScoopFlash={triggerScoopFlash}
          onRelationEvent={handleRelationEvent}
          onLiveComment={handleLiveComment}
          onRadioBroadcast={handleRadioBroadcast}
          onBingoMark={handleBingoMark}
          onAchievementEvent={handleAchievementEvent}
          onAffinityGain={handleAffinityGain}
          onCareerDelta={handleCareerDelta}
          onDojoComplete={handleDojoComplete}
          onSprintComplete={handleSprintComplete}
          onMvpReady={setMvpSummary}
          onDailyMissionEvent={handleDailyMissionEvent}
          onHapticPulse={handleHapticPulse}
          onStageClearedStats={handleStageClearedStats}
        />

        {/* 3-Second Stage Intro Featured Target Spotlight Cut-In (Tap to Skip!) */}
        {spotlightVisible &&
          gameState.status === 'PLAYING' &&
          !isPaused &&
          currentStage.npcs.length > 0 && (() => {
            const vip =
              currentStage.npcs.find((n) => n.role === 'director') ??
              currentStage.npcs.find((n) => n.role === 'clean_bot') ??
              currentStage.npcs.find((n) => n.role === 'warden') ??
              currentStage.npcs[0];
            return (
              <button
                type="button"
                onClick={() => setSpotlightVisible(false)}
                className="absolute top-20 inset-x-4 mx-auto max-w-sm z-30 bg-[#f6eedc] text-stone-900 border-4 border-stone-900 rounded-xl p-2.5 shadow-2xl flex items-center justify-between gap-2 text-left pointer-events-auto animate-pulse">
                <div className="min-w-0">
                  <div className="text-[9px] font-black text-rose-700 tracking-wider">
                    {t.spotlightTag}
                  </div>
                  <div
                    className="text-sm font-black truncate"
                    style={{fontFamily: THEME.headlineFont}}>
                    🎯 {lang === 'en' ? vip.nameEn : vip.name}
                  </div>
                  <div className="text-[10px] font-bold text-stone-700 truncate">
                    {lang === 'en' ? currentStage.nameEn : currentStage.name}
                  </div>
                </div>
                <span className="shrink-0 px-2 py-1 rounded bg-stone-900 text-amber-300 text-[9px] font-black">
                  {t.spotlightTapSkip}
                </span>
              </button>
            );
          })()}

        {/* Rival Paparazzi Quick-Draw Shutter Duel Interactive Banner */}
        {stats.duelActive &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen && (
            <div className="absolute inset-x-4 top-20 flex justify-center z-30">
              <button
                type="button"
                onClick={() => {
                  duelWinRequestRef.current += 1;
                }}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 text-stone-950 border-4 border-white shadow-2xl animate-pulse flex flex-col items-center gap-0.5 pointer-events-auto">
                <span className="text-sm sm:text-base font-black">
                  {t.duelTitle} ({stats.duelTimer}s)
                </span>
                <span className="text-xs font-extrabold">{t.duelCta}</span>
              </button>
            </div>
          )}

        {/* Stage 4 Helicopter Liftoff & Confetti Parade Celebration Banner */}
        {stats.celebrationActive && gameState.status === 'PLAYING' && (
          <div className="absolute inset-x-4 top-12 flex justify-center pointer-events-none z-30">
            <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-400 to-emerald-500 text-stone-950 border-2 border-white text-sm sm:text-lg font-black shadow-2xl animate-bounce text-center">
              {t.paradeBanner}
            </div>
          </div>
        )}

        {/* Newly Unlocked Achievement Trophy Toast (only standalone outside Playing; stacked inside Playing!) */}
        {trophyToast && gameState.status !== 'PLAYING' && (
          <div className="absolute top-3 inset-x-2 flex justify-center pointer-events-none z-50">
            <div className="px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 text-stone-950 border-2 border-white text-xs sm:text-sm font-black shadow-2xl animate-bounce">
              {t.trophyUnlockedToast} {trophyToast}
            </div>
          </div>
        )}

        {/* TV Live Broadcast Scrolling Viewer Comment Stream (Danmaku) */}
        {gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isAlbumOpen &&
          liveComments.length > 0 && (
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
              {liveComments.map((cm) => (
                <div
                  key={cm.id}
                  style={{
                    top: `${cm.topPct}%`,
                    animation: 'prDanmaku 5.1s linear forwards',
                  }}
                  className={`absolute left-0 whitespace-nowrap text-xs sm:text-sm font-black tracking-wide ${cm.colorClass}`}>
                  📺 {cm.text}
                </div>
              ))}
            </div>
          )}

        {/* Cinema Hide-HUD Quick Restore Chip */}
        {gameState.status === 'PLAYING' && hideHud && !isGameMenuOpen && (
          <button
            type="button"
            onClick={() => setHideHud(false)}
            className="absolute top-2 right-2 z-30 px-2.5 py-1 rounded-full bg-slate-950/75 hover:bg-slate-900 border border-amber-300/70 text-amber-200 text-[10px] font-black shadow pointer-events-auto">
            {t.hudHiddenChip}
          </button>
        )}

        {/* Milestone 3: Non-Blocking Top-Left "EXTRA / 号外" Tabloid Stamp (ZERO forward-sightline obstruction!) */}
        {gameState.status === 'PLAYING' &&
          !hideHud &&
          !viewfinderActive &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen && (
            <>
              <TabloidBreakingStamp
                lang={lang}
                headline={stats.lastHeadline}
                happening={stats.activeHappening}
                radioLine={simpleHud ? '' : radioLine}
                trophyToast={trophyToast}
                showTouchControls={showTouchControls}
              />

              {/* Zero-Modal Night 1 Micro-Onboarding Strip (auto-advances across 3 live beats!) */}
              {showFirstGuide &&
                gameState.level === 1 &&
                playMode === 'story' &&
                !simpleHud && (
                  <FirstNightMicroGuide
                    lang={lang}
                    stageScoop={stats.stageScoop}
                    mailboxUnlocked={stats.mailboxUnlocked}
                    usingTouch={showTouchControls}
                  />
                )}

              {/* Contextual Action Prompt — shown ONLY when an interactive target is directly in range */}
              {(stats.nearGimmickLabel || stats.nearbyPrompt) && (
                <div
                  className={`absolute ${
                    showTouchControls ? 'bottom-52 sm:bottom-6' : 'bottom-4'
                  } inset-x-4 flex justify-center pointer-events-none z-15`}>
                  <span
                    className={`max-w-[90%] truncate px-3 py-1 rounded-full border text-[11px] font-black shadow-lg backdrop-blur-sm ${
                      stats.liveSnapReady
                        ? 'bg-gradient-to-r from-rose-600 to-amber-500 border-yellow-200 text-white animate-pulse'
                        : stats.nearGimmickLabel
                          ? 'bg-[#0d1021]/92 border-cyan-300 text-cyan-100'
                          : 'bg-[#0d1021]/90 border-amber-400/75 text-[#f6eedc]'
                    }`}>
                    {showTouchControls
                      ? (stats.nearGimmickLabel || stats.nearbyPrompt)
                          .replace(/\s*\(Space\)/gi, '')
                          .replace(/Space\/J[:：]?\s*/gi, '')
                          .replace(/E\/K[:：]?\s*/gi, '')
                      : stats.nearGimmickLabel || stats.nearbyPrompt}
                  </span>
                </div>
              )}

              {/* Slim Bottom-Left Desktop Tactical Action Dock (hidden on Touch & Simple HUD) */}
              {!showTouchControls && !simpleHud && (
                <DesktopTacticalDock
                  lang={lang}
                  stats={stats}
                  cameraPreset={cameraPreset}
                  shoulderSide={shoulderSide}
                  onFlash={() => {
                    flashRequestRef.current += 1;
                  }}
                  onRoll={() => {
                    rollRequestRef.current += 1;
                  }}
                  onWhistle={() => {
                    whistleRequestRef.current += 1;
                  }}
                  onPose={() => {
                    poseRequestRef.current += 1;
                  }}
                  onCycleCamera={cycleCamera}
                  onSwapShoulder={() => {
                    gameAudio.playCrispClick();
                    setShoulderSide((s) => (s === 1 ? -1 : 1));
                  }}
                />
              )}
            </>
          )}

        {/* Live Paparazzi Camera Viewfinder Frame when Best-Shot Drama is in Lens! */}
        {gameState.status === 'PLAYING' &&
          stats.liveSnapReady &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen && (
            <div className="absolute inset-6 sm:inset-12 pointer-events-none z-10">
              <div className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-yellow-300" />
              <div className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-yellow-300" />
              <div className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-yellow-300" />
              <div className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-yellow-300" />
              <div className="absolute top-1.5 right-2 px-2 py-0.5 rounded bg-rose-600/90 text-white text-[10px] font-black tracking-wider">
                ● REC {Math.round(stats.liveSnapQuality * 100)}%
              </div>
            </div>
          )}

        {/* Sprint 0.2 Real-Time Frame Telemetry & Action Gym Control HUD */}
        {(showTelemetryHud || playMode === 'action_gym') &&
          gameState.status === 'PLAYING' &&
          !isPaused &&
          !hideHud && (
            <Suspense fallback={null}>
              <TelemetryHud
                lang={lang}
                isGymMode={playMode === 'action_gym'}
                showVisionRays={showVisionRays}
                cameraPreset={cameraPreset}
                telemetryRef={telemetryRef}
                onToggleRays={() => {
                  gameAudio.playCrispClick();
                  setShowVisionRays((v) => !v);
                }}
                onSelectCamera={selectCameraPreset}
                onZoomStep={stepCameraZoom}
                onOrbitStep={stepCameraOrbit}
                onResetCamera={resetCameraView}
                onResetGym={() => {
                  gameAudio.playCrispClick();
                  startRun(1, 0, undefined, true, 'action_gym');
                }}
                onRefillGym={() => {
                  gymRefillRequestRef.current += 1;
                }}
                onGrantBatonGym={() => {
                  gymBatonRequestRef.current += 1;
                }}
                onTriggerFiestaGym={() => {
                  gymFiestaRequestRef.current += 1;
                }}
                onTriggerWindGym={() => {
                  gymWindRequestRef.current += 1;
                }}
                onTriggerKoGym={() => {
                  gymKoRequestRef.current += 1;
                }}
                onTriggerHurtGym={() => {
                  gymHurtRequestRef.current += 1;
                }}
                onTriggerDefeatPreviewGym={() => {
                  gymDefeatPreviewRequestRef.current += 1;
                }}
                gymCrowdSize={gymCrowdSize}
                onCycleGymCrowd={() => {
                  gameAudio.playCrispClick();
                  setGymCrowdSize((cur) => (cur < 12 ? 14 : cur < 24 ? 24 : 4));
                  setGameKey((k) => k + 1);
                }}
                onClose={() => {
                  gameAudio.playCrispClick();
                  setShowTelemetryHud(false);
                }}
              />
            </Suspense>
          )}

        {/* Safe-Zone Floor Radar (respects user Radar ON/OFF toggle) */}
        {showRadar &&
          !hideHud &&
          !viewfinderActive &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen &&
          stats.radarBlips.length > 0 && (
            <FloorRadar
              blips={stats.radarBlips}
              mailboxUnlocked={stats.mailboxUnlocked}
              className={
                showTouchControls
                  ? 'absolute top-14 left-2 w-20 h-20 z-10 [@media(max-height:430px)]:hidden'
                  : 'absolute bottom-4 right-4 w-28 h-28 z-10'
              }
            />
          )}

        {/* Off-Screen Target Direction Edge Arrow */}
        {edgeArrowOn &&
          gameState.status === 'PLAYING' &&
          !isPaused &&
          stats.offscreenArrowAngle !== null && (
            <div
              className="absolute pointer-events-none z-15 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-950/90 border-2 border-amber-300 text-amber-200 text-[10px] font-black shadow-lg"
              style={{
                left: `${50 + Math.cos(stats.offscreenArrowAngle) * 38}%`,
                top: `${50 + Math.sin(stats.offscreenArrowAngle) * 34}%`,
              }}>
              <span
                className="inline-block text-xs leading-none"
                style={{
                  transform: `rotate(${(stats.offscreenArrowAngle * 180) / Math.PI}deg)`,
                }}>
                ➤
              </span>
              <span>{stats.offscreenArrowLabel}</span>
            </div>
          )}

        {/* Non-Blocking Corner Tabloid Shutter Stamp (Sprint 3.2) */}
        {shutterFlash &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isAlbumOpen && (
            <TabloidScoopPopup
              shutterFlash={shutterFlash}
              softFlashMode={softFlashMode}
              shutterTag={t.shutterTag}
              rarityClass={
                shutterFlash.rarity
                  ? RARITY_STYLE[shutterFlash.rarity].badgeBg
                  : undefined
              }
            />
          )}

        {/* Launch Beat Ribbon (positioned off-center so player character is never blocked!) */}
        {gameState.status === 'PLAYING' && launchBeat && !isGameMenuOpen && (
          <div className="absolute top-16 inset-x-4 flex justify-center pointer-events-none z-20">
            <div className="px-5 py-1.5 rounded-full bg-slate-950/90 border-2 border-amber-400 text-amber-300 text-lg sm:text-xl font-black tracking-wider shadow-2xl">
              {launchBeat}
            </div>
          </div>
        )}

        {/* Progressive Damage Tunnel-Vision Vignette (clearly narrows sight at ♥2 & ♥1!) */}
        {gameState.status === 'PLAYING' && (
          <DamageVisionOverlay
            lives={gameState.lives ?? 3}
            playMode={playMode}
            lang={lang}
          />
        )}

        {/* Alert / Blackout / Rose Smoke / Viral 2.0x Golden Speedlines Vignette */}
        {(damageFlash ||
          stats.alertCount > 0 ||
          stats.blackoutTimer > 0 ||
          stats.inSmokeCloud ||
          stats.comboMult >= 2.0) &&
          gameState.status === 'PLAYING' && (
            <div
              className={`absolute inset-0 pointer-events-none z-10 transition-opacity duration-200 ${
                damageFlash
                  ? 'border-8 border-red-500/80 bg-red-600/25'
                  : stats.alertCount > 0
                    ? 'border-4 border-red-500/45'
                    : stats.inSmokeCloud
                      ? 'border-4 border-pink-400/60 bg-pink-500/15'
                      : stats.comboMult >= 2.0
                        ? 'border-4 border-amber-300/75 shadow-[inset_0_0_48px_rgba(250,204,21,0.35)]'
                        : 'border-4 border-fuchsia-400/40'
              }`}
            />
          )}

        {/* Two-Thumb Mobile Touch Controls + Safe Top-Edge Quick Utility Bar (ZERO stick collision in portrait & landscape!) */}
        {showTouchControls &&
          !viewfinderActive &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen && (
            <>
              {/* Minimalist 4-Pill Mobile Top Quick Utility Strip (down from 9 buttons -> crystal clear SP view!) */}
              {!hideHud && (
                <div className="absolute top-1.5 inset-x-2 z-30 flex items-center justify-between gap-1 pointer-events-none">
                  <div className="flex items-center gap-1 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsGadgetPaletteOpen(true);
                      }}
                      className="min-h-[32px] px-2.5 py-0.5 rounded-full bg-[#0d1021]/88 border border-amber-400/80 text-amber-200 text-[10px] font-black shadow-md">
                      {gadgetPillLabel} ▾
                    </button>
                    <button
                      type="button"
                      onClick={cycleLetter}
                      className="min-h-[32px] px-2.5 py-0.5 rounded-full bg-[#0d1021]/88 border border-pink-400/80 text-pink-200 text-[10px] font-black shadow-md">
                      {activeLetter === 'love'
                        ? t.letterLove
                        : activeLetter === 'extort'
                          ? t.letterExtort
                          : activeLetter === 'bribe_deal'
                            ? t.letterBribe
                            : activeLetter === 'gossip'
                              ? t.letterGossip
                              : activeLetter === 'fan_mail'
                                ? t.letterFanMail
                                : activeLetter === 'breakup'
                                  ? t.letterBreakup
                                  : t.letterPromo}
                    </button>
                  </div>
                  <div className="flex items-center gap-1 pointer-events-auto">
                    {capturedPhotos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setIsPhotoGalleryOpen(true);
                        }}
                        aria-label={lang === 'en' ? 'Captured Photo Gallery' : '撮影アルバム'}
                        className="min-w-[32px] min-h-[32px] px-2 rounded-full border border-indigo-300 bg-indigo-950/90 text-indigo-100 text-[10px] font-black shadow-md">
                        🖼️{capturedPhotos.length}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={toggleDungeonMap}
                      aria-label={lang === 'en' ? 'Dungeon Map' : 'ダンジョン全体図'}
                      className="min-w-[32px] min-h-[32px] px-2 rounded-full border border-cyan-300 bg-[#0d1021]/88 text-cyan-200 text-[10px] font-black shadow-md">
                      🗺️
                    </button>
                  </div>
                </div>
              )}
              <TouchControlsOverlay
                touchRef={touchRef}
                snacks={stats.snacks}
                roses={stats.roses}
                bananas={stats.bananas}
                waxes={stats.waxes}
                smokes={stats.smokes}
                firecrackers={stats.firecrackers}
                paperPlanes={stats.paperPlanes}
                holos={stats.holos}
                magnets={stats.magnets}
                megaphones={stats.megaphones}
                springBoots={stats.springBoots}
                cloaks={stats.cloaks}
                peppers={stats.peppers}
                rubberChickens={stats.rubberChickens}
                bubbleMachines={stats.bubbleMachines}
                whoopees={stats.whoopees}
                confettis={stats.confettis}
                discoBalls={stats.discoBalls}
                grapples={stats.grapples}
                mirrorShields={stats.mirrorShields}
                decoys={stats.decoys}
                activeGadget={activeGadget}
                nearNpc={stats.nearNpc}
                nearHideSpot={stats.nearHideSpot}
                nearBreaker={stats.nearBreaker}
                nearMic={stats.nearMic}
                nearSafe={stats.nearSafe}
                nearDuct={stats.nearDuct}
                nearCardboardBox={stats.nearCardboardBox}
                inCardboardBox={stats.inCardboardBox}
                nearTunnel={stats.nearTunnel}
                nearEavesdrop={stats.nearEavesdrop}
                nearPiano={stats.nearPiano}
                nearGimmick={stats.nearGimmick}
                nearAnimal={stats.nearAnimal}
                nearChicken={stats.nearChicken}
                nearGraffiti={stats.nearGraffiti}
                liveSnapReady={stats.liveSnapReady}
                isHiding={stats.isHiding}
                flashReady={stats.flashReady}
                flashCooldown={stats.flashCooldown}
                rollCooldown={stats.rollCooldown}
                whistleCooldown={stats.whistleCooldown}
                poseCooldown={stats.poseCooldown}
                filmRemaining={filmRemaining}
                filmUnlimited={filmUnlimited}
                cameraPreset={cameraPreset}
                shoulderSide={shoulderSide}
                onOpenCamera={() => {
                  gameAudio.playCrispClick();
                  setIsMapOpen(false);
                  setViewfinderZoom(1.35);
                  viewfinderZoomRef.current = 1.35;
                  setViewfinderActive(true);
                }}
                onTriggerFlash={() => {
                  flashRequestRef.current += 1;
                }}
                onTriggerRoll={() => {
                  rollRequestRef.current += 1;
                }}
                onTriggerWhistle={() => {
                  whistleRequestRef.current += 1;
                }}
                onTriggerPose={() => {
                  poseRequestRef.current += 1;
                }}
                onCycleCamera={cycleCamera}
                onSwapShoulder={() => {
                  gameAudio.playCrispClick();
                  setShoulderSide((s) => (s === 1 ? -1 : 1));
                }}
                buttonSize={touchBtnSize}
                leftHanded={leftHanded}
                fixedStick={fixedStickMode}
                touchOpacity={touchOpacity}
                lang={lang}
              />
            </>
          )}

        {/* Sprint 1.4 Real 3D Optical Camera Viewfinder Overlay */}
        {viewfinderActive &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isPhotoGalleryOpen && (
            <PhotoViewfinderOverlay
              evalRes={viewfinderEval}
              zoom={viewfinderZoom}
              lang={lang}
              shutterFlash={viewfinderFlash}
              photoCount={capturedPhotos.length}
              filmRemaining={filmRemaining}
              filmMax={FILM_MAX_PER_NIGHT}
              filmUnlimited={filmUnlimited}
              latestPhoto={latestCapturedPhoto}
              usingTouch={showTouchControls}
              touchRef={touchRef}
              leftHanded={leftHanded}
              fixedStick={fixedStickMode}
              touchOpacity={touchOpacity}
              onChangeZoom={(nextZ) => {
                setViewfinderZoom(nextZ);
                viewfinderZoomRef.current = nextZ;
              }}
              onShutter={triggerViewfinderShutter}
              onOpenGallery={() => {
                gameAudio.playCrispClick();
                setIsPhotoGalleryOpen(true);
              }}
              onClose={() => {
                gameAudio.playCrispClick();
                setViewfinderActive(false);
              }}
            />
          )}

        {/* Desktop Key Hint */}
        {gameState.status === 'PLAYING' &&
          !viewfinderActive &&
          !showTouchControls &&
          showKeyHint &&
          !isGameMenuOpen &&
          !isAlbumOpen && (
            <div className="absolute bottom-3 inset-x-2 flex justify-center pointer-events-none z-10">
              <div className="px-3 py-1 rounded-full bg-slate-950/80 border border-slate-700 text-slate-200 text-[11px] font-medium">
                {t.keyHint}
              </div>
            </div>
          )}
      </div>

      {/* MILESTONE 3 / SPRINT 3.3 — CLEAN "PRISON TABLOID" LIVE-3D TITLE OVERLAY */}
      {gameState.status === 'START' && !autoStartPending && (
        <div className="fixed inset-0 z-40 bg-gradient-to-b from-[#0d1021]/65 via-[#0d1021]/30 to-[#0d1021]/85 flex items-center justify-center p-3">
          <div
            data-playground-modal="true"
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center ${TABLOID_TOKENS.surfaces.modalCard} p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5`}>
            {/* Top Editorial Masthead Strip */}
            <div className="w-full flex items-center justify-between gap-2 border-b border-amber-400/30 pb-1.5">
              <span className="px-2 py-0.5 rounded bg-rose-600 text-[#f6eedc] text-[10px] font-black tracking-widest">
                {lang === 'en' ? 'MORNING EDITION' : '朝刊特報'} • v7.26
              </span>
              <div className="flex items-center gap-1.5 text-[10px] font-black">
                <span className="text-amber-300">
                  💰{scoopBank.toLocaleString()}
                </span>
                <span className="text-pink-300">★{pressStars}</span>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="px-2 py-0.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-amber-400/60 text-[#f6eedc] text-[10px] font-black">
                  🌐 {lang === 'ja' ? 'EN' : '日本語'}
                </button>
              </div>
            </div>

            {/* Dramatic Newspaper Masthead Title */}
            <div className="flex flex-col items-center gap-1 text-center">
              <h1
                className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black text-[#f6eedc] tracking-tight drop-shadow-[0_3px_12px_rgba(245,158,11,0.35)] leading-tight"
                style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
                {t.gameTitle}
              </h1>
              <p className="text-amber-200/90 text-xs font-bold leading-snug line-clamp-1 [@media(max-height:450px)]:hidden">
                {t.startDesc}
              </p>
              {/* Active Mode / Rule Chips (ONLY rendered when non-default so normal start is ultra-clean!) */}
              {(playMode !== 'story' ||
                difficulty !== 'normal' ||
                mirrorMode ||
                nightmareMode ||
                challenges.length > 0) && (
                <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5 text-[10px] font-black">
                  {playMode !== 'story' && (
                    <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-stone-950">
                      {playMode === 'free_chaos'
                        ? t.modeFree
                        : playMode === 'weekly_seed'
                          ? t.modeWeekly
                          : playMode === 'boss_rush'
                            ? t.modeBossRush
                            : playMode === 'sprint_60'
                              ? t.modeSprint60
                              : playMode === 'tag_60'
                                ? t.modeTag60
                                : playMode === 'infinite_dungeon'
                                  ? t.modeInfinite
                                  : playMode === 'puzzle_stealth'
                                    ? t.modePuzzle
                                    : playMode === 'paparazzi_safari'
                                      ? t.modeSafari
                                      : t.modeBossGauntlet}
                    </span>
                  )}
                  {difficulty !== 'normal' && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white">
                      {difficulty === 'hell' ? t.diffHell : t.diffCasual}
                    </span>
                  )}
                  {mirrorMode && (
                    <span className="px-2 py-0.5 rounded-full bg-fuchsia-400 text-stone-950">
                      🪞{lang === 'en' ? 'Mirror' : 'ミラー'}
                    </span>
                  )}
                  {nightmareMode && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-stone-950">
                      🔦{lang === 'en' ? 'Dark' : '超暗闇'}
                    </span>
                  )}
                  {challenges.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-stone-950">
                      🏅{challenges.length}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 2 Primary Action CTAs: Giant START HEIST + Stages & Modes Drawer */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className={`w-full min-h-[52px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 ${TABLOID_TOKENS.buttons.primaryCta}`}>
                <Play size={20} />
                <span>{t.startBtn}</span>
                {playMode === 'story' && (
                  <span className="px-1.5 py-0.5 rounded bg-stone-950/20 text-xs font-mono">
                    N{chosenStartStage}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setTitleDrawerOpen((v) => !v);
                }}
                className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 ${TABLOID_TOKENS.buttons.secondaryCta}`}>
                <span>🎛️</span>
                <span>
                  {lang === 'en'
                    ? `Stages & Modes (N1–20) ${titleDrawerOpen ? '▲' : '▼'}`
                    : `ステージ・モード選択 (全20夜) ${titleDrawerOpen ? '▲' : '▼'}`}
                </span>
              </button>
            </div>

            {/* Symmetrical Bottom 3-Hub Bar (Archive / Dress-Up / 3D Studio) */}
            <div className="w-full grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setArchiveTab('album');
                  setIsAlbumOpen(true);
                }}
                className={`relative min-h-[48px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-base leading-none">📚</span>
                <span className="text-[10px] sm:text-[11px] truncate">
                  {lang === 'en' ? 'Archive' : 'アーカイブ'}
                </span>
                <span className="text-[9px] text-amber-300/90 font-mono">
                  {albumCount}/{albumTotal}
                </span>
                {hasClaimableSeason && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-300 animate-ping" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setArchiveTab('style');
                  setIsAlbumOpen(true);
                }}
                className={`min-h-[48px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-base leading-none">👗</span>
                <span className="text-[10px] sm:text-[11px] truncate">
                  {lang === 'en' ? 'Dress-Up' : '着せ替え'}
                </span>
                <span className="text-[9px] text-pink-300/90 truncate max-w-full">
                  {lang === 'en' ? activeOutfitMeta.nameEn : activeOutfitMeta.nameJa}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsStudioOpen(true);
                }}
                className={`min-h-[48px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-base leading-none">📷</span>
                <span className="text-[10px] sm:text-[11px] truncate">
                  {lang === 'en' ? '3D Studio' : '3Dスタジオ'}
                </span>
                <span className="text-[9px] text-sky-300/90">
                  {lang === 'en' ? '7 Cast' : '最大7体'}
                </span>
              </button>
            </div>

            {/* Compact Single-Row Secondary Utility Bar (Daily / Dojo / Action Gym / Guide) */}
            <div className="w-full grid grid-cols-4 gap-1.5 [@media(max-height:450px)]:hidden">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsDailyOpen(true);
                }}
                className={`min-h-[34px] px-1 py-1 rounded-lg border text-[10px] font-black truncate ${
                  canClaimDaily
                    ? 'bg-amber-400 text-stone-950 border-white animate-pulse'
                    : 'bg-slate-900/80 text-amber-200 border-slate-700'
                }`}>
                📅 {lang === 'en' ? 'Daily' : 'デイリー'}
              </button>
              <button
                type="button"
                onClick={startDojo}
                className="min-h-[34px] px-1 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-emerald-200 text-[10px] font-black truncate">
                🎓 {lang === 'en' ? 'Dojo' : '15秒道場'}
              </button>
              <button
                type="button"
                onClick={startActionGym}
                className="min-h-[34px] px-1 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-teal-200 text-[10px] font-black truncate">
                🧪 {lang === 'en' ? 'Gym' : '検証ジム'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[34px] px-1 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-[#f6eedc] text-[10px] font-black truncate">
                ❓ {lang === 'en' ? 'Guide' : '遊び方'}
              </button>
            </div>

            {/* Expandable Stages, Modes, Modifiers & Extras Drawer (keeps default Title screen clean!) */}
            {titleDrawerOpen && (
              <div className="w-full pt-2 border-t border-amber-400/30 space-y-2">
                <div className="w-full grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setTitleTab('play');
                    }}
                    className={`min-h-[34px] py-1 rounded-lg border text-xs font-black ${
                      titleTab === 'play'
                        ? 'bg-amber-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {t.titleTabPlay}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setTitleTab('setup');
                    }}
                    className={`min-h-[34px] py-1 rounded-lg border text-xs font-black ${
                      titleTab === 'setup'
                        ? 'bg-sky-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {t.titleTabMode}
                  </button>
                </div>

                {titleTab === 'play' ? (
              <div className="w-full flex flex-col items-center gap-1.5">
                {playMode === 'puzzle_stealth' ? (
                  <div className="w-full space-y-1">
                    <div className="text-[10px] font-black text-emerald-300 text-center">
                      {t.puzzleSelectLabel} ({clearedPuzzles.length}/{STEALTH_PUZZLES.length})
                    </div>
                    <div className="space-y-1">
                      {STEALTH_PUZZLES.map((pz) => {
                        const sel = activePuzzleId === pz.id;
                        const done = clearedPuzzles.includes(pz.id);
                        return (
                          <button
                            key={pz.id}
                            type="button"
                            onClick={() => {
                              gameAudio.playCrispClick();
                              setActivePuzzleId(pz.id);
                            }}
                            className={`w-full p-1.5 rounded-lg border text-left text-[10px] font-black flex items-center justify-between gap-2 ${
                              sel
                                ? 'bg-emerald-400 text-stone-950 border-white shadow'
                                : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                            }`}>
                            <div className="min-w-0">
                              <div className="truncate">
                                {pz.icon} {lang === 'en' ? pz.titleEn : pz.titleJa}
                              </div>
                              <div className="text-[9px] opacity-85 truncate">
                                {lang === 'en' ? pz.ruleEn : pz.ruleJa}
                              </div>
                            </div>
                            <span className="shrink-0">
                              {done ? '✅' : `${pz.timeLimit}s`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <>
                {/* Paginated 2-Row Stage Grid (N1–N10 / N11–N20) so START button fits SP portrait! */}
                <div className="w-full flex items-center justify-between gap-1 text-[10px] font-black text-slate-300">
                  <span className="truncate">
                    {playMode === 'weekly_seed'
                      ? `📅 ${weeklySeed.weekLabel} • N${weeklySeed.stageLevel}`
                      : t.stageSelectLabel}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setStagePage(0);
                      }}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-black ${
                        stagePage === 0
                          ? 'bg-amber-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      N1–10
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setStagePage(1);
                      }}
                      className={`px-1.5 py-0.5 rounded border text-[9px] font-black ${
                        stagePage === 1
                          ? 'bg-amber-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      EX11–20
                    </button>
                  </div>
                </div>
                <div className="w-full grid grid-cols-5 gap-1">
                  {STAGES.slice(stagePage * 10, stagePage * 10 + 10).map((st) => {
                    const unlocked =
                      playMode === 'free_chaos' ||
                      playMode === 'boss_rush' ||
                      playMode === 'boss_gauntlet' ||
                      playMode === 'sprint_60' ||
                      playMode === 'tag_60' ||
                      playMode === 'paparazzi_safari' ||
                      playMode === 'infinite_dungeon' ||
                      st.level <= maxUnlockedStage;
                    const active =
                      playMode === 'weekly_seed'
                        ? st.level === weeklySeed.stageLevel
                        : playMode === 'boss_rush' || playMode === 'boss_gauntlet'
                          ? false
                          : chosenStartStage === st.level;
                    const rec = stageRecords[st.level];
                    return (
                      <button
                        key={st.level}
                        type="button"
                        disabled={!unlocked || playMode === 'weekly_seed'}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setChosenStartStage(st.level);
                          setGameState((prev) =>
                            prev.status === 'START' ? {...prev, level: st.level} : prev,
                          );
                        }}
                        className={`min-h-[38px] py-1 px-0.5 rounded-lg border text-[10px] font-black transition-all flex flex-col items-center justify-center leading-tight ${
                          active
                            ? 'bg-amber-400 text-stone-950 border-white shadow'
                            : unlocked
                              ? 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-slate-600'
                              : 'bg-slate-950/70 text-slate-600 border-slate-800 cursor-not-allowed'
                        }`}>
                        <span>
                          {unlocked ? `N${st.level}` : `🔒${st.level}`}
                          {rec ? `[${rec.rank}]` : ''}
                        </span>
                        {rec && (
                          <span className="text-[9px] opacity-85">
                            {rec.bestTimeSec}s
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                  </>
                )}
              </div>
            ) : (
              <div className="w-full space-y-1.5">
                {/* 4 Play Modes: Story / Free Chaos / Weekly Seed / Endless Boss Rush */}
                <div className="w-full grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('story');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black ${
                      playMode === 'story'
                        ? 'bg-pink-500 text-slate-950 border-pink-200'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {t.modeStory}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('free_chaos');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black ${
                      playMode === 'free_chaos'
                        ? 'bg-cyan-400 text-slate-950 border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {t.modeFree}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('weekly_seed');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black ${
                      playMode === 'weekly_seed'
                        ? 'bg-amber-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-slate-300 border-slate-600'
                    }`}>
                    {t.modeWeekly}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('boss_rush');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black ${
                      playMode === 'boss_rush'
                        ? 'bg-gradient-to-r from-rose-500 to-orange-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-rose-200 border-rose-500/60'
                    }`}>
                    {t.modeBossRush}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('sprint_60');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'sprint_60'
                        ? 'bg-gradient-to-r from-sky-400 to-emerald-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-sky-200 border-sky-500/60'
                    }`}>
                    {t.modeSprint60}
                    {sprintBest > 0 ? ` (${sprintBest})` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('tag_60');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'tag_60'
                        ? 'bg-gradient-to-r from-red-500 to-amber-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-rose-200 border-rose-500/60'
                    }`}>
                    {t.modeTag60}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('infinite_dungeon');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'infinite_dungeon'
                        ? 'bg-gradient-to-r from-fuchsia-500 via-purple-400 to-cyan-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-fuchsia-200 border-fuchsia-500/70'
                    }`}>
                    {t.modeInfinite}
                    {infiniteBestFloor > 0 ? ` B${infiniteBestFloor}F` : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('puzzle_stealth');
                      setTitleTab('play');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'puzzle_stealth'
                        ? 'bg-emerald-400 text-stone-950 border-white'
                        : 'bg-slate-800 text-emerald-200 border-emerald-500/70'
                    }`}>
                    {t.modePuzzle} ({clearedPuzzles.length}/5)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('paparazzi_safari');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'paparazzi_safari'
                        ? 'bg-teal-300 text-stone-950 border-white'
                        : 'bg-slate-800 text-teal-200 border-teal-500/70'
                    }`}>
                    {t.modeSafari}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setPlayMode('boss_gauntlet');
                    }}
                    className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                      playMode === 'boss_gauntlet'
                        ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-stone-950 border-white'
                        : 'bg-slate-800 text-amber-200 border-amber-500/70'
                    }`}>
                    {t.modeBossGauntlet}
                  </button>
                </div>
                {/* Difficulty Selector */}
                <div className="w-full grid grid-cols-3 gap-1">
                  {(
                    [
                      ['casual', t.diffCasual, 'bg-emerald-500 text-slate-950 border-emerald-200'],
                      ['normal', t.diffNormal, 'bg-amber-400 text-slate-950 border-yellow-100'],
                      ['hell', t.diffHell, 'bg-rose-600 text-white border-amber-300'],
                    ] as const
                  ).map(([dId, dLbl, activeCls]) => (
                    <button
                      key={dId}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setDifficulty(dId);
                      }}
                      className={`py-1 px-1 rounded-lg border text-[10px] font-black ${
                        difficulty === dId
                          ? activeCls
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      {dLbl}
                    </button>
                  ))}
                </div>
                {/* Optional Challenge Modifiers (+Press Stars & Gold Stamp!) */}
                <div className="space-y-0.5">
                  <div className="text-[9px] font-black text-amber-200/90">
                    {t.challengeTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                    {CHALLENGE_MODIFIERS.map((cm) => {
                      const on = challenges.includes(cm.id);
                      return (
                        <button
                          key={cm.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setChallenges((prev) =>
                              prev.includes(cm.id)
                                ? prev.filter((x) => x !== cm.id)
                                : [...prev, cm.id],
                            );
                          }}
                          className={`py-1 px-1 rounded-lg border text-[9px] font-black truncate ${
                            on
                              ? 'bg-amber-400 text-stone-950 border-white shadow'
                              : 'bg-slate-800 text-slate-300 border-slate-600'
                          }`}>
                          {cm.icon} {lang === 'en' ? cm.nameEn : cm.nameJa}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {/* Full 10-Night RTA Speedrun Stopwatch Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setRtaMode((v) => !v);
                  }}
                  className={`w-full py-1 px-2 rounded-lg border text-[10px] font-black flex items-center justify-between ${
                    rtaMode
                      ? 'bg-emerald-400 text-stone-950 border-white shadow'
                      : 'bg-slate-800 text-emerald-200 border-emerald-500/60'
                  }`}>
                  <span>{t.rtaToggle}</span>
                  <span>
                    {rtaMode ? 'ON' : 'OFF'}
                    {rtaBestSec > 0 ? ` • BEST ${formatTime(rtaBestSec)}` : ''}
                  </span>
                </button>
                {/* Seasonal Festival Theme Switcher (Sakura / Halloween / Xmas / Summer Fireworks) */}
                <div className="space-y-0.5">
                  <div className="text-[9px] font-black text-pink-200/90">
                    🎉 {t.seasonLabel}
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        ['none', t.seasonNone],
                        ['sakura', t.seasonSakura],
                        ['halloween', t.seasonHalloween],
                        ['christmas', t.seasonChristmas],
                        ['summer', t.seasonSummer],
                      ] as const
                    ).map(([sId, sLbl]) => (
                      <button
                        key={sId}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSeasonTheme(sId);
                          saveSeasonTheme(sId);
                        }}
                        className={`py-1 px-0.5 rounded-lg border text-[9px] font-black truncate ${
                          seasonTheme === sId
                            ? 'bg-pink-400 text-stone-950 border-white shadow'
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                        }`}>
                        {sLbl}
                      </button>
                    ))}
                  </div>
                </div>
                {/* Mirror-Flip, Pitch-Dark Nightmare, Loadout Mode & Daily Fortune Omikuji */}
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setBalancedLoadout((v) => !v);
                    }}
                    className={`w-full min-h-[36px] py-1 px-2 rounded-lg border text-[10px] font-black flex items-center justify-between ${
                      balancedLoadout
                        ? 'bg-emerald-400 text-stone-950 border-white shadow'
                        : 'bg-slate-800 text-emerald-200 border-emerald-500/60'
                    }`}>
                    <span className="truncate">
                      {lang === 'en'
                        ? '🎒 Starter Kit: Core Stealth (Unlock via Shop)'
                        : '🎒 道具モード：シンプル開始（裏店で段階解放）'}
                    </span>
                    <span className="shrink-0">
                      {balancedLoadout
                        ? lang === 'en'
                          ? 'CORE'
                          : 'シンプル'
                        : lang === 'en'
                          ? 'FULL 21'
                          : '全21種'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setMirrorMode((v) => !v);
                    }}
                    className={`w-full min-h-[36px] py-1 px-2 rounded-lg border text-[10px] font-black flex items-center justify-between ${
                      mirrorMode
                        ? 'bg-fuchsia-400 text-stone-950 border-white shadow'
                        : 'bg-slate-800 text-fuchsia-200 border-fuchsia-500/60'
                    }`}>
                    <span className="truncate">{t.mirrorToggle}</span>
                    <span className="shrink-0">{mirrorMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setNightmareMode((v) => !v);
                    }}
                    className={`w-full py-1 px-2 rounded-lg border text-[10px] font-black flex items-center justify-between ${
                      nightmareMode
                        ? 'bg-amber-400 text-stone-950 border-white shadow'
                        : 'bg-slate-800 text-amber-200 border-amber-500/60'
                    }`}>
                    <span className="truncate">{t.nightmareToggle}</span>
                    <span className="shrink-0">{nightmareMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (omikuji) return;
                      const drawn = drawDailyOmikuji();
                      setOmikuji(drawn);
                      gameAudio.playLevelUpStinger();
                      if (drawn.luck === 'shokichi') {
                        setPressStars((p) => {
                          const ns = p + 15;
                          savePressStars(ns);
                          return ns;
                        });
                      }
                    }}
                    className={`w-full py-1 px-2 rounded-lg border text-[10px] font-black truncate ${
                      omikuji
                        ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                        : 'bg-gradient-to-r from-rose-500 to-amber-400 text-stone-950 border-white shadow'
                    }`}>
                    {omikuji
                      ? omikuji.luck === 'daikichi'
                        ? t.omikujiDaikichi
                        : omikuji.luck === 'chukichi'
                          ? t.omikujiChukichi
                          : t.omikujiShokichi
                      : t.omikujiBtn}
                  </button>
                </div>
                {/* Custom Reporter Pen Name & Newspaper Title Inputs */}
                <div className="grid grid-cols-2 gap-1">
                  <input
                    type="text"
                    value={penName}
                    maxLength={18}
                    onChange={(e) => {
                      setPenName(e.target.value);
                      savePenName(e.target.value);
                    }}
                    placeholder={t.penNamePlaceholder}
                    className="min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-slate-600 text-white text-[10px] font-bold select-text"
                  />
                  <input
                    type="text"
                    value={paperName}
                    maxLength={20}
                    onChange={(e) => {
                      setPaperName(e.target.value);
                      savePaperName(e.target.value);
                    }}
                    placeholder={t.paperNamePlaceholder}
                    className="min-w-0 px-2 py-1 rounded-lg bg-slate-950 border border-amber-500/60 text-amber-100 text-[10px] font-bold select-text"
                  />
                </div>
              </div>
            )}
                {/* Weather, Sound Box, Passport, Roadmap & Daily Sponsor tucked cleanly inside drawer */}
                <div className="w-full grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={cycleWeather}
                    className="min-h-[34px] px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-200 text-[10px] font-black truncate">
                    {weatherBadgeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSoundTestOpen(true);
                    }}
                    className="min-h-[34px] px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/60 text-cyan-200 text-[10px] font-black truncate">
                    🎵 {lang === 'en' ? 'Sound' : '音箱SE'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsPassportOpen(true);
                    }}
                    className="min-h-[34px] px-1.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-500/60 text-sky-200 text-[10px] font-black truncate">
                    🌍 {nightsClearedCount}/20
                  </button>
                </div>
                <div className="w-full flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={openSponsorBreak}
                    className="flex-1 min-h-[34px] px-2 py-1 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 border border-amber-400/60 text-amber-200 text-[10px] font-black truncate">
                    {t.sponsorRewardBtn} ({sponsorClaimsToday}/{MAX_SPONSOR_CLAIMS_PER_DAY})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsRoadmapOpen(true);
                    }}
                    className="shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-rose-400 text-stone-950 text-[10px] font-black">
                    🏆 {completionPct}%
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CLEAN 3-TAB GAME MENU / PAUSE OVERLAY (Resume always on top, full settings accessible in SP Landscape!) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          onBackdropClick={() => setIsGameMenuOpen(false)}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#181a2f] border-2 border-amber-400/80 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-xl font-black text-amber-300 leading-tight truncate">
                {t.menuTitle}
              </h2>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsAlbumOpen(true);
                  }}
                  className="min-h-[32px] px-2 py-0.5 rounded-lg bg-pink-950/90 border border-pink-400/70 text-pink-200 text-[11px] font-black">
                  📸 {albumCount}/{albumTotal}
                </button>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="min-h-[32px] px-2 py-0.5 rounded-lg bg-slate-800 border border-amber-400/70 text-amber-200 text-[11px] font-black">
                  {lang === 'ja' ? 'EN' : '日本語'}
                </button>
              </div>
            </div>

            {/* ONLY Resume is full-width & ALWAYS immediately reachable at top! */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base flex items-center justify-center gap-2 shadow-md">
              <Play size={18} />
              {t.resumeBtn}
            </button>

            {/* 3-Tab Pause Switcher: Main / Settings / Run Info */}
            <div className="w-full grid grid-cols-3 gap-1 text-[11px] font-black">
              {(
                [
                  ['main', lang === 'en' ? '▶️ Main' : '▶️ 基本'],
                  ['settings', lang === 'en' ? '⚙️ Controls' : '⚙️ 操作・快適'],
                  ['info', lang === 'en' ? '📋 Radar' : '📋 進行・地図'],
                ] as const
              ).map(([pt, pl]) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setPauseTab(pt);
                  }}
                  className={`py-1.5 px-1 rounded-lg border truncate ${
                    pauseTab === pt
                      ? 'bg-sky-400 text-stone-950 border-white shadow'
                      : 'bg-slate-800 text-slate-200 border-slate-600'
                  }`}>
                  {pl}
                </button>
              ))}
            </div>

            {pauseTab === 'main' && (
              <div className="w-full space-y-2">
                <div className="w-full grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsGameMenuOpen(false);
                      const skipDir =
                        playMode === 'puzzle_stealth' ||
                        playMode === 'sprint_60' ||
                        playMode === 'tag_60' ||
                        playMode === 'paparazzi_safari' ||
                        playMode === 'infinite_dungeon' ||
                        playMode === 'dojo' ||
                        playMode === 'action_gym' ||
                        rtaMode;
                      startRun(
                        gameStateRef.current.level,
                        levelStartScoreRef.current,
                        undefined,
                        skipDir,
                      );
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs flex items-center justify-center gap-1.5">
                    <RotateCw size={15} />
                    {t.retryNightBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setAssistOn((prev) => !prev);
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 ${
                      assistOn
                        ? 'bg-emerald-900/80 border-emerald-400 text-emerald-100'
                        : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
                    }`}>
                    <Zap size={15} />
                    {lang === 'en' ? 'Assist' : 'アシスト'}: {assistOn ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = gameAudio.toggleMute();
                      setSfxMuted(next);
                      if (!next) gameAudio.playCrispClick();
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5">
                    {sfxMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                    {lang === 'en' ? 'SFX' : '効果音'}: {sfxMuted ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={cycleBgmTrack}
                    className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1 truncate">
                    {musicMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span className="truncate">
                      {t.bgmLabel} {bgmLabelText}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 font-bold text-xs flex items-center justify-center gap-1.5">
                    <Info size={15} />
                    {t.howToShort}
                  </button>
                  <button
                    type="button"
                    onClick={quitToMenu}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/70 text-rose-100 font-bold text-xs flex items-center justify-center gap-1.5">
                    <Home size={15} />
                    {t.toTitleBtn}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={cycleWeather}
                    className="py-1.5 px-1.5 rounded-lg bg-slate-800 border border-purple-400/60 text-purple-200 text-[10px] font-black truncate">
                    {weatherBadgeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={cycleCamera}
                    className="py-1.5 px-1.5 rounded-lg bg-slate-800 border border-sky-400/60 text-sky-200 text-[10px] font-black truncate">
                    📷
                    {cameraPreset === 'wide'
                      ? t.camWide
                      : cameraPreset === 'close'
                        ? t.camClose
                        : cameraPreset === 'shoulder'
                          ? t.camShoulder
                          : cameraPreset === 'first_person'
                            ? t.camFps
                            : cameraPreset === 'inspect'
                              ? t.camInspect
                              : t.camNormal}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setSimpleHud((v) => !v);
                    }}
                    className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                      simpleHud
                        ? 'bg-emerald-900 border-emerald-400 text-emerald-100'
                        : 'bg-slate-800 border-slate-500 text-slate-200'
                    }`}>
                    {t.simpleHudLabel}{simpleHud ? t.simpleHudOn : t.simpleHudOff}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: Categorized Controls, Audio & Comfort Settings (works in BOTH portrait & mobile landscape!) */}
            {pauseTab === 'settings' && (
            <div className="w-full bg-slate-900/85 border border-slate-700 rounded-xl p-2.5 space-y-2">
              <div className="text-[10px] font-black text-amber-300 border-b border-slate-700 pb-0.5">
                {lang === 'en' ? '🔊 AUDIO MIXER' : '🔊 音響・ボリューム'}
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-bold text-slate-200">
                <label className="flex flex-col gap-0.5">
                  <span className="truncate">
                    🎵 {t.volBgm}: {bgmVolume}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={bgmVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setBgmVolume(v);
                      if (v > 0 && musicMuted) setMusicMuted(false);
                    }}
                    className="w-full accent-amber-400 h-2"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="truncate">
                    🔊 {t.volSfx}: {sfxVolume}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sfxVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSfxVolume(v);
                      if (v > 0 && sfxMuted) {
                        gameAudio.setMuted(false);
                        setSfxMuted(false);
                      }
                    }}
                    className="w-full accent-pink-400 h-2"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <span className="truncate">
                    🌧️ {t.volAmbient}: {ambientVolume}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={ambientVolume}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setAmbientVolume(v);
                      if (v > 0 && sfxMuted) {
                        gameAudio.setMuted(false);
                        setSfxMuted(false);
                      }
                    }}
                    className="w-full accent-cyan-400 h-2"
                  />
                </label>
              </div>
              <div className="text-[10px] font-black text-sky-300 border-b border-slate-700 pb-0.5 pt-1">
                {lang === 'en' ? '👁️ DISPLAY & ACCESSIBILITY' : '👁️ 表示・見やすさ'}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowRadar((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black ${
                    showRadar
                      ? 'bg-emerald-900/80 border-emerald-400 text-emerald-100'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}>
                  {t.optRadar} {showRadar ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setLargeHudText((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black ${
                    largeHudText
                      ? 'bg-sky-900/80 border-sky-400 text-sky-100'
                      : 'bg-slate-800 border-slate-600 text-slate-400'
                  }`}>
                  {t.optLargeText} {largeHudText ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setBalancedLoadout((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    balancedLoadout
                      ? 'bg-emerald-400 text-stone-950 border-white'
                      : 'bg-slate-800 border-slate-600 text-amber-200'
                  }`}>
                  🎒{' '}
                  {balancedLoadout
                    ? lang === 'en'
                      ? 'Core Kit'
                      : 'シンプル道具'
                    : lang === 'en'
                      ? 'Full 21'
                      : '全21種道具'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setLowGraphicsMode((v) => {
                      const next = !v;
                      saveLowGraphicsMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black ${
                    lowGraphicsMode
                      ? 'bg-cyan-500 text-stone-950 border-white'
                      : 'bg-slate-800 border-slate-600 text-slate-300'
                  }`}>
                  ⚡{t.optLowGfx} {lowGraphicsMode ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setColorblindMode((v) => {
                      const next = !v;
                      saveColorblindMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    colorblindMode
                      ? 'bg-sky-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  👁️ {t.optColorblind} {colorblindMode ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setTargetGuideEnabled((v) => {
                      const next = !v;
                      saveTargetGuideMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    targetGuideEnabled
                      ? 'bg-pink-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  🎯 {t.optGuideLine} {targetGuideEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSoftFlashMode((v) => {
                      const next = !v;
                      saveSoftFlashMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    softFlashMode
                      ? 'bg-emerald-300 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  🌙 {t.optSoftFlash} {softFlashMode ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setEdgeArrowOn((v) => {
                      const next = !v;
                      saveEdgeArrowMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    edgeArrowOn
                      ? 'bg-amber-300 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  ➤ {t.optEdgeArrow} {edgeArrowOn ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setBlindSpotGuideOn((v) => {
                      const next = !v;
                      saveBlindSpotGuide(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    blindSpotGuideOn
                      ? 'bg-cyan-300 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  📐 {t.optBlindSpot} {blindSpotGuideOn ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    const order: LightingTintId[] = [
                      'default',
                      'noir_blue',
                      'sakura_pink',
                      'golden_hour',
                      'cyber_neon',
                      'emerald_matrix',
                    ];
                    setLightingTint((prev) => {
                      const next = order[(order.indexOf(prev) + 1) % order.length];
                      saveLightingTint(next);
                      return next;
                    });
                  }}
                  className="min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate bg-slate-800 text-fuchsia-200 border-fuchsia-500/70">
                  🎨 {t.optLightTint}{' '}
                  {lightingTint === 'default'
                    ? lang === 'en'
                      ? 'Auto'
                      : '自動'
                    : lightingTint === 'noir_blue'
                      ? lang === 'en'
                        ? 'Noir'
                        : '藍夜'
                      : lightingTint === 'sakura_pink'
                        ? lang === 'en'
                          ? 'Sakura'
                          : '夜桜'
                        : lightingTint === 'golden_hour'
                          ? lang === 'en'
                            ? 'Gold'
                            : '夕陽'
                          : lightingTint === 'cyber_neon'
                            ? lang === 'en'
                              ? 'Cyber'
                              : '電脳'
                            : lang === 'en'
                              ? 'Jade'
                              : '翡翠'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShakeLevel((prev) => {
                      const order: ShakeLevel[] = ['normal', 'low', 'off'];
                      const next = order[(order.indexOf(prev) + 1) % order.length];
                      saveShakeLevel(next);
                      return next;
                    });
                  }}
                  className="min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate bg-slate-800 text-amber-200 border-slate-600">
                  💥 {t.optShake}{' '}
                  {shakeLevel === 'normal'
                    ? lang === 'en'
                      ? 'Full'
                      : '標準'
                    : shakeLevel === 'low'
                      ? lang === 'en'
                        ? 'Soft'
                        : '弱'
                      : lang === 'en'
                        ? 'Off'
                        : '切'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setVisualSfxOn((v) => {
                      const next = !v;
                      saveVisualSfxMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    visualSfxOn
                      ? 'bg-yellow-300 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  💬 {t.optVisualSfx} {visualSfxOn ? 'ON' : 'OFF'}
                </button>
              </div>
              <div className="text-[10px] font-black text-pink-300 border-b border-slate-700 pb-0.5 pt-1">
                {lang === 'en' ? '📱 TOUCH, CONTROLS & PERFORMANCE' : '📱 タッチ操作・快適設定'}
              </div>
              <div className="flex items-center justify-between gap-1.5 text-[10px] font-black text-slate-200">
                <span className="shrink-0">📱 {t.optBtnSize}</span>
                <div className="grid grid-cols-3 gap-1 flex-1">
                  {(
                    [
                      ['sm', t.btnSizeSm],
                      ['md', t.btnSizeMd],
                      ['lg', t.btnSizeLg],
                    ] as const
                  ).map(([sz, lbl]) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setTouchBtnSize(sz);
                        saveTouchButtonSize(sz);
                      }}
                      className={`min-h-[34px] py-1 rounded-lg border text-[10px] font-black ${
                        touchBtnSize === sz
                          ? 'bg-pink-500 text-stone-950 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setLeftHanded((v) => {
                      const next = !v;
                      saveLeftHandedMode(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    leftHanded
                      ? 'bg-amber-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  🤚 {t.optLeftHand} {leftHanded ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setFixedStickMode((v) => {
                      const n = !v;
                      saveFixedStickMode(n);
                      return n;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    fixedStickMode
                      ? 'bg-amber-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  🕹️ {t.optFixedStick} {fixedStickMode ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setTouchOpacity((p) =>
                      p === 'med' ? 'high' : p === 'high' ? 'low' : 'med',
                    );
                  }}
                  className="min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate bg-slate-800 text-pink-200 border-slate-600">
                  🫧 {t.optTouchOpacity}{' '}
                  {touchOpacity === 'low'
                    ? lang === 'en'
                      ? 'Low'
                      : '薄'
                    : touchOpacity === 'high'
                      ? lang === 'en'
                        ? 'High'
                        : '濃'
                      : lang === 'en'
                        ? 'Med'
                        : '中'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setHapticsOn((v) => {
                      const next = !v;
                      saveHapticsEnabled(next);
                      if (next) triggerHaptic(true, 25);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    hapticsOn
                      ? 'bg-emerald-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  📳 {t.optHaptics} {hapticsOn ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSlimHudFade((v) => {
                      const next = !v;
                      saveSlimHudFade(next);
                      return next;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    slimHudFade
                      ? 'bg-cyan-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  🏃 {t.optSlimHud} {slimHudFade ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setEcoMode((v) => {
                      const n = !v;
                      saveEcoMode(n);
                      return n;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    ecoMode
                      ? 'bg-emerald-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  {t.optEcoMode} {ecoMode ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowFps((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    showFps
                      ? 'bg-cyan-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  {t.optShowFps} {showFps ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowTelemetryHud((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    showTelemetryHud
                      ? 'bg-teal-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-teal-200 border-slate-600'
                  }`}>
                  📊 {lang === 'en' ? 'Telemetry' : '計測HUD'} {showTelemetryHud ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowVisionRays((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    showVisionRays
                      ? 'bg-cyan-300 text-stone-950 border-white'
                      : 'bg-slate-800 text-cyan-200 border-slate-600'
                  }`}>
                  👁️ {lang === 'en' ? 'LOS Rays' : '視界レイ'} {showVisionRays ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setAutoPauseBlur((v) => {
                      const n = !v;
                      saveAutoPauseBlur(n);
                      return n;
                    });
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    autoPauseBlur
                      ? 'bg-sky-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  ⏸️ {t.optAutoPause} {autoPauseBlur ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setHideHud((v) => !v);
                  }}
                  className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                    hideHud
                      ? 'bg-fuchsia-400 text-stone-950 border-white'
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  {t.optHideHud} {hideHud ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setKeyScheme((k) => (k === 'std' ? 'alt' : 'std'));
                  }}
                  className="min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate bg-slate-800 text-amber-200 border-slate-600">
                  ⌨️ {t.optKeyScheme}{' '}
                  {keyScheme === 'std' ? (lang === 'en' ? 'Std' : '標準') : 'ZXN'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setTouchBtnSize('lg');
                    saveTouchButtonSize('lg');
                    setSoftFlashMode(true);
                    saveSoftFlashMode(true);
                    setEdgeArrowOn(true);
                    saveEdgeArrowMode(true);
                    setEcoMode(true);
                    saveEcoMode(true);
                  }}
                  className="col-span-2 min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black truncate bg-gradient-to-r from-emerald-500 to-sky-400 text-stone-950 border-white">
                  {t.presetComfortBtn}
                </button>
              </div>
              {/* Favorite 3-Gadget Pinning Customizer for Fast Mobile/Q Cycling */}
              <div className="pt-1 border-t border-slate-700/80 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-black text-amber-200">
                  <span className="truncate">{t.pinnedGadgetsTitle}</span>
                  {pinnedGadgets.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setPinnedGadgets([]);
                        savePinnedGadgets([]);
                      }}
                      className="shrink-0 px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600">
                      {t.pinnedClearBtn}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {PINNABLE_GADGETS.map((pg) => {
                    const pinned = pinnedGadgets.includes(pg.id);
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        title={lang === 'en' ? pg.labelEn : pg.labelJa}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setPinnedGadgets((prev) => {
                            const next = prev.includes(pg.id)
                              ? prev.filter((x) => x !== pg.id)
                              : [...prev, pg.id].slice(-3);
                            savePinnedGadgets(next);
                            return next;
                          });
                        }}
                        className={`min-h-[34px] py-1 rounded-lg border text-xs font-black ${
                          pinned
                            ? 'bg-amber-400 text-stone-950 border-white shadow'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                        {pg.icon}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsCheatSheetOpen(true);
                  }}
                  className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-indigo-900/90 hover:bg-indigo-800 border border-indigo-400 text-indigo-100 text-[11px] font-black truncate">
                  {t.cheatSheetBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsSoundTestOpen(true);
                  }}
                  className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-cyan-900/90 hover:bg-cyan-800 border border-cyan-400 text-cyan-100 text-[11px] font-black truncate">
                  {t.soundTestBtn}
                </button>
                <button
                  type="button"
                  onClick={startActionGym}
                  className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-teal-900/90 hover:bg-teal-800 border border-teal-400 text-teal-100 text-[11px] font-black truncate">
                  🧪 {lang === 'en' ? 'Gym' : '検証ジム'}
                </button>
              </div>
              </div>

            )}

            {/* TAB 3: Floor Radar + Missing Hints + Live 3x3 Scoop Bingo */}
            {pauseTab === 'info' && (
              <div className="w-full space-y-2">
                <div className="w-full flex items-center gap-3 bg-slate-900/80 border border-slate-700 rounded-xl p-2">
                  <FloorRadar
                    blips={stats.radarBlips}
                    mailboxUnlocked={stats.mailboxUnlocked}
                    className="w-20 h-20 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1 text-[11px]">
                    <div className="font-black text-amber-300 truncate">
                      {stageDisplayName} ({t.radarTitle})
                    </div>
                    <div className="text-slate-300 font-bold">
                      {t.scoopLabel} {stats.stageScoop}/{stats.targetScoop} ・{' '}
                      {alignLabel}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">
                      {t.radarLegend}
                    </div>
                  </div>
                </div>
                {missingHints.length > 0 && (
                  <div className="w-full bg-amber-950/50 border border-amber-400/50 rounded-xl p-2 space-y-1">
                    <div className="text-[10px] font-black text-amber-200">
                      {t.missingHintTitle} ({albumCount}/{albumTotal})
                    </div>
                    {missingHints.map((mc) => (
                      <div
                        key={mc.id}
                        className="text-[10px] text-slate-200 leading-snug flex items-start gap-1">
                        <span className="px-1 rounded bg-amber-400 text-stone-950 font-black text-[9px] shrink-0">
                          {mc.rarity}
                        </span>
                        <span>{lang === 'en' ? mc.hintEn : mc.hintJa}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="w-full bg-slate-900/80 border border-pink-400/40 rounded-xl p-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-black text-pink-200">
                    <span>{t.bingoTitle}</span>
                    <span>
                      {bingoDone.length}/9 • {countCompletedBingoLines(bingoDone)} LINE
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {BINGO_CELLS.map((cell) => {
                      const done = bingoDone.includes(cell.id);
                      return (
                        <div
                          key={cell.id}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-black text-center truncate border ${
                            done
                              ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100'
                              : 'bg-slate-950/70 border-slate-700 text-slate-400'
                          }`}>
                          {done ? '✅' : cell.icon}{' '}
                          {lang === 'en' ? cell.labelEn : cell.labelJa}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          onBackdropClick={() => setIsHowToPlayOpen(false)}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121426] border-2 border-pink-400/80 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-2 shadow-2xl">
            <h2 className="text-xl sm:text-2xl font-black text-pink-300 text-center">
              {t.htpTitle}
            </h2>
            <div className="space-y-1.5 text-xs sm:text-sm text-slate-100 leading-relaxed">
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-700">
                <span className="font-black text-amber-300">
                  {t.htpRow1Title}
                </span>
                {t.htpRow1Body}
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-700">
                <span className="font-black text-pink-300">
                  {t.htpRow2Title}
                </span>
                {t.htpRow2Body}
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-sky-500/50">
                <span className="font-black text-sky-300">
                  {t.htpRow3Title}
                </span>
                {t.htpRow3Body}
              </div>
            </div>
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-slate-950 font-black text-base transition-colors">
              {t.closeBtn}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* COLLECTIBLE ARCHIVE MODAL: STICKY PREVIEW CARD + INDEPENDENT SCROLLABLE SELECTOR */}
      {isAlbumOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          onBackdropClick={() => {
            setConfirmResetStep(false);
            setIsAlbumOpen(false);
          }}>
          <div className="w-full max-w-lg h-[min(92dvh,820px)] max-h-[calc(100dvh-16px)] overflow-hidden flex flex-col items-stretch bg-[#121324] border-2 border-amber-400/90 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2 shadow-2xl">
            <div className="shrink-0 flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-xl font-black text-amber-300 truncate">
                {t.albumTitle}
              </h2>
              <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-pink-500/25 border border-pink-400 text-pink-200 text-xs font-black">
                {albumCount}/{albumTotal} (✨{foilCards.length})
              </span>
            </div>

            {/* Clean 8-Tab Symmetrical 4x2 Archive Switcher (Pinned Top!) */}
            <div className="shrink-0 grid grid-cols-4 gap-1">
              {(
                [
                  ['album', t.tabAlbum, 'bg-pink-500 text-stone-950 border-pink-200'],
                  ['style', lang === 'en' ? '👗 Style' : '👗 着せ替え', 'bg-violet-400 text-stone-950 border-violet-100'],
                  ['cast', t.tabCast, 'bg-rose-400 text-stone-950 border-rose-100'],
                  ['shelf', t.tabShelf, 'bg-sky-400 text-stone-950 border-sky-100'],
                  ['shop', t.tabShop, 'bg-amber-400 text-stone-950 border-yellow-100'],
                  ['trophies', t.tabTrophies, 'bg-emerald-400 text-stone-950 border-emerald-100'],
                  ['endings', t.tabEndings, 'bg-fuchsia-400 text-stone-950 border-fuchsia-100'],
                  ['stats', t.tabStats, 'bg-indigo-400 text-stone-950 border-indigo-100'],
                ] as const
              ).map(([tabKey, label, activeCls]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setArchiveTab(tabKey);
                  }}
                  className={`min-h-[34px] [@media(max-height:450px)]:min-h-[28px] py-1 px-1 rounded-lg border text-[10px] sm:text-xs font-black transition-all truncate ${
                    archiveTab === tabKey
                      ? activeCls
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {archiveTab === 'album' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                {/* Pinned / Fixed Selected Scoop Card Preview + Filters */}
                <div className="shrink-0 flex flex-col gap-1.5">
                  {albumCount === albumTotal && (
                    <div className="px-3 py-1 rounded-lg bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-stone-950 text-xs font-black text-center shadow">
                      {t.rainbowLegendBadge}
                    </div>
                  )}

                  <div className="relative">
                    <Suspense fallback={null}>
                      <NewspaperScoopPhoto
                        cardId={selectedAlbumCard}
                        lang={lang}
                        large
                        locked={
                          !albumArtPreview &&
                          !unlockedCards.includes(selectedAlbumCard)
                        }
                        foil={
                          foilCards.includes(selectedAlbumCard) || albumArtPreview
                        }
                      />
                    </Suspense>
                    <div className="absolute bottom-10 right-2 flex items-center gap-1.5">
                      {!unlockedCards.includes(selectedAlbumCard) && (
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setAlbumArtPreview((v) => !v);
                          }}
                          className={`px-2.5 py-1 rounded-full border text-[10px] font-black shadow-lg transition-colors ${
                            albumArtPreview
                              ? 'bg-pink-400 text-stone-950 border-white'
                              : 'bg-stone-950/90 hover:bg-pink-400 hover:text-stone-950 border-pink-300 text-pink-200'
                          }`}>
                          {albumArtPreview
                            ? lang === 'en'
                              ? '🔒 Hide Preview'
                              : '🔒 極秘表示へ戻す'
                            : lang === 'en'
                              ? '👁️ Preview Art'
                              : '👁️ イラスト試覧'}
                        </button>
                      )}
                      {(unlockedCards.includes(selectedAlbumCard) ||
                        albumArtPreview) && (
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setIsPosterOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-full bg-stone-950/90 hover:bg-amber-400 hover:text-stone-950 border border-amber-300 text-amber-200 text-[10px] font-black shadow-lg transition-colors">
                          {t.posterBtn}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* #425 Rarity Breakdown Counter + Keyword Search Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] font-black [@media(max-height:450px)]:hidden">
                    <div className="flex items-center gap-1">
                      {(['R', 'SR', 'SSR', 'UR'] as const).map((rr) => {
                        const tot = SCOOP_CARDS.filter((c) => c.rarity === rr).length;
                        const got = SCOOP_CARDS.filter(
                          (c) => c.rarity === rr && unlockedCards.includes(c.id),
                        ).length;
                        return (
                          <span
                            key={rr}
                            className={`px-1.5 py-0.5 rounded border ${RARITY_STYLE[rr].badgeBg}`}>
                            {rr} {got}/{tot}
                          </span>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      value={albumSearch}
                      onChange={(e) => setAlbumSearch(e.target.value)}
                      placeholder={t.albumSearchPlaceholder}
                      className="flex-1 min-w-[115px] px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-600 text-white text-[10px] font-bold select-text"
                    />
                  </div>

                  {/* One-Tap Album Filter Bar (All / Missing / Gold Foil / UR Only) */}
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        ['all', `${t.albumFilterAll} (${albumTotal})`],
                        ['locked', `${t.albumFilterLocked} (${albumTotal - albumCount})`],
                        ['foil', `${t.albumFilterFoil} (${foilCards.length})`],
                        ['ur', t.albumFilterUr],
                      ] as const
                    ).map(([fk, fl]) => (
                      <button
                        key={fk}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setAlbumFilter(fk);
                        }}
                        className={`py-1 px-1 rounded-lg border text-[10px] font-black truncate ${
                          albumFilter === fk
                            ? 'bg-amber-400 text-stone-950 border-white'
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                        }`}>
                        {fl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Independently Scrollable 60-Card Selector List (Scroll down while card preview stays fixed!) */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 pt-0.5 border-t border-amber-400/25">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pb-1">
                    {SCOOP_CARDS.filter((card) => {
                      if (albumFilter === 'locked' && unlockedCards.includes(card.id))
                        return false;
                      if (albumFilter === 'foil' && !foilCards.includes(card.id))
                        return false;
                      if (albumFilter === 'ur' && card.rarity !== 'UR')
                        return false;
                      if (albumSearch.trim()) {
                        const q = albumSearch.trim().toLowerCase();
                        const hay = `${card.titleJa} ${card.titleEn} ${card.hintJa} ${card.hintEn} ${card.rarity}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                      }
                      return true;
                    }).map((card) => {
                      const isUnlocked = unlockedCards.includes(card.id);
                      const isFoil = foilCards.includes(card.id);
                      const isSelected = selectedAlbumCard === card.id;
                      const rStyle = RARITY_STYLE[card.rarity];
                      const cov = getCardCoverAccent(card.id);
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setSelectedAlbumCard(card.id);
                          }}
                          style={{
                            background: isUnlocked || albumArtPreview
                              ? `linear-gradient(145deg, ${cov.bgA} 0%, ${cov.bgB} 100%)`
                              : undefined,
                          }}
                          className={`p-1.5 rounded-lg border text-left transition-all flex flex-col gap-1 overflow-hidden relative ${
                            isSelected
                              ? `${rStyle.border} ring-2 ring-amber-300 shadow-lg`
                              : isFoil
                                ? 'border-yellow-400/85 hover:brightness-110'
                                : isUnlocked || albumArtPreview
                                  ? 'border-slate-500/80 hover:brightness-110'
                                  : 'border-slate-800 bg-slate-950/90 opacity-80 hover:opacity-100'
                          }`}>
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`px-1.5 py-0 rounded text-[9px] font-black border ${rStyle.badgeBg}`}>
                              {card.rarity}
                            </span>
                            <span className="text-[10px]">
                              {isFoil ? '✨' : isUnlocked ? '📸' : albumArtPreview ? '👁️' : '🔒'}
                            </span>
                          </div>
                          <div
                            className="h-1 w-full rounded-full opacity-80"
                            style={{
                              background: `linear-gradient(90deg, ${cov.accent}, transparent)`,
                            }}
                          />
                          <div className="text-[10px] font-black text-slate-100 truncate drop-shadow">
                            {isUnlocked || albumArtPreview
                              ? lang === 'en'
                                ? card.titleEn
                                : card.titleJa
                              : t.albumLocked}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable Body for Non-Album Archive Tabs */}
            {archiveTab !== 'album' && (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">
            {/* UNIFIED DRESS-UP & STYLE HUB: Outfits + Starter Disguises + 4-Slot 3D Accessories + Suit Palettes */}
            {archiveTab === 'style' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-pink-950/60 border border-pink-400/70 text-xs font-black">
                  <span className="text-pink-200">
                    {lang === 'en' ? '👗 Unified Wardrobe & 3D Gear' : '👗 衣装・変装・3Dアクセ一括着せ替え'}
                  </span>
                  <span className="text-amber-300">★ {pressStars}</span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['athletic', lang === 'en' ? '🏃 Athletic' : '🏃 スリム男性'],
                      ['feminine', lang === 'en' ? '💃 Feminine' : '💃 女性体型'],
                      ['broad', lang === 'en' ? '💪 Broad' : '💪 ガッチリ'],
                    ] as const
                  ).map(([bt, lbl]) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => {
                        gameAudio.playConfirmSelect();
                        setPlayerBodyType(bt);
                      }}
                      className={`min-h-[38px] px-2 py-1 rounded-lg border text-xs font-black ${
                        playerBodyType === bt
                          ? 'bg-pink-400 text-stone-950 border-white shadow'
                          : 'bg-slate-900 text-slate-200 border-slate-600'
                      }`}>
                      {lbl}
                    </button>
                  ))}
                </div>

                {/* Rare Smitten Cosplay Dress-Up Preview Selector */}
                <div className="space-y-1">
                  <div className="text-[11px] font-black text-pink-200">
                    {lang === 'en'
                      ? '✨ Rare Stage & Gala Cosplay (Auto-activates on Charmed NPCs!)'
                      : '✨ レアコスプレ衣装（恋文ゾッコン中のNPCも自動変身！）'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                    {(
                      [
                        ['none', lang === 'en' ? 'Normal' : '通常衣装'],
                        ['starlight_leotard', lang === 'en' ? '🌟 Ballet Leotard' : '🌟 ステージレオタード'],
                        ['idol_stage', lang === 'en' ? '🎤 Idol Dress' : '🎤 アイドル衣装'],
                        ['phantom_gala', lang === 'en' ? '🌹 Gala Velvet' : '🌹 夜会ドレス'],
                      ] as const
                    ).map(([cid, clbl]) => (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => {
                          gameAudio.playLevelUpStinger();
                          setPlayerCosplay(cid);
                        }}
                        className={`min-h-[36px] px-1.5 py-1 rounded-lg border text-[10px] font-black truncate ${
                          playerCosplay === cid
                            ? 'bg-gradient-to-r from-pink-400 to-amber-300 text-stone-950 border-white shadow'
                            : 'bg-slate-900 text-pink-100 border-pink-500/50 hover:bg-slate-800'
                        }`}>
                        {clbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-black text-amber-200">
                    {t.wardrobeTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {PLAYER_OUTFITS.map((out) => {
                      const unlocked = albumCount >= out.unlockCount;
                      const equipped = selectedOutfit === out.id;
                      return (
                        <button
                          key={out.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => equipOutfit(out.id)}
                          className={`min-h-[54px] p-2 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                            equipped
                              ? 'border-amber-300 bg-amber-500/20 ring-1 ring-amber-300'
                              : unlocked
                                ? 'border-slate-600 bg-slate-900 hover:bg-slate-800'
                                : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                          }`}>
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0"
                              style={{backgroundColor: out.clothesColor}}
                            />
                            <span className="text-[10px] font-black text-amber-200">
                              {equipped
                                ? t.equippedTag
                                : unlocked
                                  ? t.equipBtn
                                  : `🔒${out.unlockCount}`}
                            </span>
                          </div>
                          <div className="text-[11px] font-extrabold text-white truncate">
                            {lang === 'en' ? out.nameEn : out.nameJa}
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">
                            {unlocked
                              ? lang === 'en'
                                ? out.perkEn
                                : out.perkJa
                              : t.unlockAt(out.unlockCount)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="text-xs font-black text-emerald-200">
                    {t.disguiseRackTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {COMEDY_DISGUISES.map((dg) => {
                      const active = starterDisguise === dg.id;
                      return (
                        <button
                          key={dg.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playConfirmSelect();
                            setStarterDisguise(dg.id);
                            saveStarterDisguise(dg.id);
                          }}
                          className={`min-h-[44px] p-1.5 rounded-lg border text-left text-[10px] font-black ${
                            active
                              ? 'bg-emerald-400 text-stone-950 border-white shadow'
                              : 'bg-slate-900 text-slate-200 border-slate-700 hover:bg-slate-800'
                          }`}>
                          <div className="truncate">
                            {dg.icon} {lang === 'en' ? dg.nameEn : dg.nameJa}
                          </div>
                          <div className="text-[9px] opacity-85 truncate">
                            {lang === 'en' ? dg.perkEn : dg.perkJa}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-black text-pink-200">
                    <span>
                      {t.accessoriesTitle}{' '}
                      {lang === 'en' ? '(4 Slots!)' : '(4枠同時装備OK!)'}
                    </span>
                    <div className="flex gap-1 text-[10px]">
                      {(['head', 'face', 'back', 'buddy'] as const).map((sl) => {
                        const eq = ACCESSORIES.find((a) => a.id === accessoryLoadout[sl]);
                        const slLbl =
                          sl === 'head'
                            ? lang === 'en'
                              ? 'Head'
                              : '頭'
                            : sl === 'face'
                              ? lang === 'en'
                                ? 'Face'
                                : '顔'
                              : sl === 'back'
                                ? lang === 'en'
                                  ? 'Back'
                                  : '背'
                                : lang === 'en'
                                  ? 'Pet'
                                  : '相棒';
                        return (
                          <span
                            key={sl}
                            className="px-1.5 py-0.5 rounded bg-slate-900 border border-pink-400/60 text-amber-200">
                            {slLbl}:{eq && eq.id !== 'none' ? eq.icon : '—'}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {ACCESSORIES.map((acc) => {
                      const owned = unlockedAccessories.includes(acc.id);
                      const equipped =
                        acc.id === 'none'
                          ? accessoryLoadout.head === 'none' &&
                            accessoryLoadout.face === 'none' &&
                            accessoryLoadout.back === 'none' &&
                            accessoryLoadout.buddy === 'none'
                          : accessoryLoadout[acc.slot] === acc.id;
                      const canBuy = !owned && pressStars >= acc.starCost;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          disabled={!owned && !canBuy}
                          onClick={() => handleAccessoryClick(acc.id, acc.starCost)}
                          className={`min-h-[46px] p-1.5 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                            equipped
                              ? 'border-pink-300 bg-pink-500/25 ring-1 ring-pink-300'
                              : owned
                                ? 'border-slate-600 bg-slate-900 hover:bg-slate-800'
                                : canBuy
                                  ? 'border-amber-400 bg-amber-950/50 hover:bg-amber-900/60'
                                  : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                          }`}>
                          <div className="flex items-center justify-between text-[10px] font-black">
                            <span>{acc.icon}</span>
                            <span className="text-amber-300">
                              {equipped
                                ? t.equippedTag
                                : owned
                                  ? t.equipBtn
                                  : `${acc.starCost}★`}
                            </span>
                          </div>
                          <div className="text-[10px] font-extrabold text-white truncate">
                            {lang === 'en' ? acc.nameEn : acc.nameJa}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="text-xs font-black text-sky-200">
                    {t.paletteTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {CUSTOM_PALETTES.map((pal) => {
                      const owned = unlockedPalettes.includes(pal.id);
                      const equipped = selectedPalette === pal.id;
                      const canBuy = !owned && pressStars >= pal.starCost;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          disabled={!owned && !canBuy}
                          onClick={() => handlePaletteClick(pal.id, pal.starCost)}
                          className={`min-h-[46px] p-1.5 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                            equipped
                              ? 'border-sky-300 bg-sky-500/20 ring-1 ring-sky-300'
                              : owned
                                ? 'border-slate-600 bg-slate-900 hover:bg-slate-800'
                                : canBuy
                                  ? 'border-amber-400 bg-amber-950/50 hover:bg-amber-900/60'
                                  : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                          }`}>
                          <div className="flex items-center justify-between text-[10px] font-black">
                            <span
                              className="w-5 h-3 rounded-full border border-white/70"
                              style={{
                                background: `linear-gradient(135deg, ${pal.clothesColor} 50%, ${pal.pantsColor} 50%)`,
                              }}
                            />
                            <span className="text-amber-300">
                              {equipped
                                ? t.equippedTag
                                : owned
                                  ? t.equipBtn
                                  : `${pal.starCost}★`}
                            </span>
                          </div>
                          <div className="text-[10px] font-extrabold text-white truncate">
                            {lang === 'en' ? pal.nameEn : pal.nameJa}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* CAST PROFILE DOSSIER, PARTNER PICKER, QUOTES, RELATIONS & GRAND PARADE (#171–#200) */}
            {archiveTab === 'cast' && (
              <div className="space-y-2">
                <div className="p-2 rounded-xl bg-gradient-to-r from-pink-950/90 to-amber-950/90 border border-pink-400/70 flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-black text-pink-200 truncate">
                    {t.partnerBuffHint}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playVictoryFanfare();
                        unlockCard('grand_cast_parade', true);
                        setIsCastParadeOpen(true);
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-pink-400 text-stone-950 font-black text-[10px] shadow">
                      {lang === 'en' ? '🎊 Parade' : '🎊 パレード'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playVictoryFanfare();
                        unlockCard('midnight_credits_roll', true);
                        setIsCreditsOpen(true);
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-gradient-to-r from-indigo-400 to-cyan-300 text-stone-950 font-black text-[10px] shadow">
                      {lang === 'en' ? '🎬 Credits' : '🎬 エンドロール'}
                    </button>
                  </div>
                </div>
                {activeCastQuote && (
                  <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-300 text-amber-100 text-[11px] font-black text-center">
                    {activeCastQuote}
                  </div>
                )}
                {CAST_PROFILES.map((ch) => {
                  const hearts = affinityMap[ch.key] ?? 0;
                  const isPartner = selectedPartner === ch.key;
                  const met = castMetrics[ch.key];
                  const quoteText =
                    lang === 'en'
                      ? ch.quoteEn || `\"See you on tomorrow’s front page, partner!\"`
                      : ch.quoteJa || '「明日の朝刊一面、絶対飾ってみせようぜ！」';
                  return (
                    <div
                      key={ch.key}
                      className={`p-2 rounded-xl border flex items-start gap-2 ${
                        isPartner
                          ? 'bg-pink-950/45 border-pink-400'
                          : 'bg-slate-900 border-slate-700'
                      }`}>
                      <span className="text-xl leading-none shrink-0 mt-0.5">
                        {ch.icon}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-amber-200 truncate">
                            {lang === 'en' ? ch.nameEn : ch.nameJa}
                          </span>
                          <span className="shrink-0 text-[10px] font-black text-pink-400">
                            {'♥'.repeat(hearts)}
                            {'♡'.repeat(5 - hearts)}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-300">
                          {lang === 'en' ? ch.traitEn : ch.traitJa}
                        </div>
                        <div className="text-[10px] text-pink-200 font-bold">
                          💡 {lang === 'en' ? ch.weaknessEn : ch.weaknessJa}
                        </div>
                        {(ch.relationJa || ch.relationEn) && (
                          <div className="text-[9px] text-cyan-200 font-bold">
                            {t.castRelationLabel}{' '}
                            {lang === 'en' ? ch.relationEn : ch.relationJa}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-1 pt-1">
                          <span className="text-[9px] text-slate-400 font-mono">
                            👁️{met?.encounters ?? 0} 💌{met?.romances ?? 0} 🍌{met?.slips ?? 0}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playConfirmSelect();
                                setActiveCastQuote(`${ch.icon} ${quoteText}`);
                              }}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 text-[9px] font-black">
                              {t.castQuoteBtn}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playLevelUpStinger();
                                setSelectedPartner(ch.key);
                                saveSelectedPartner(ch.key);
                              }}
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-black ${
                                isPartner
                                  ? 'bg-pink-400 text-stone-950 border-white'
                                  : 'bg-slate-800 hover:bg-slate-700 text-pink-200 border-pink-500/60'
                              }`}>
                              {isPartner ? t.partnerActiveTag : t.partnerPickBtn}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* WEEKLY TABLOID BACK-ISSUE COVER SHELF + 4-PANEL COMIC + ARCHIVE THEATER */}
            {archiveTab === 'shelf' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playLevelUpStinger();
                      unlockCard('comic_4panel_extra', true);
                      setIsComicOpen(true);
                    }}
                    className="py-1.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-stone-950 font-black text-[11px] shadow">
                    {t.comic4Btn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playVictoryFanfare();
                      unlockCard('grand_press_archive_60', true);
                      setTheaterIdx(0);
                      setTheaterAuto(true);
                      setIsTheaterOpen(true);
                    }}
                    className="py-1.5 px-2 rounded-xl bg-gradient-to-r from-indigo-400 to-fuchsia-400 text-stone-950 font-black text-[11px] shadow">
                    {t.theaterBtn}
                  </button>
                </div>
                {tabloidShelf.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/70 rounded-xl border border-slate-700">
                    {t.shelfEmpty}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {tabloidShelf.map((iss) => (
                      <div
                        key={iss.id}
                        className="bg-[#f6eedc] text-stone-900 border-2 border-stone-900 rounded-lg p-2 flex flex-col gap-1 shadow">
                        <div className="flex items-center justify-between text-[10px] font-black border-b border-stone-800/40 pb-0.5">
                          <span>
                            {t.issuePrefix(iss.issueNumber)} • {iss.stageName}
                          </span>
                          <span className="text-rose-700">{iss.score}pt</span>
                        </div>
                        <div
                          className="text-[11px] font-black truncate"
                          style={{fontFamily: THEME.headlineFont}}>
                          {iss.headline}
                        </div>
                        <Suspense fallback={null}>
                          <NewspaperScoopPhoto
                            cardId={iss.cardId}
                            lang={lang}
                            foil={iss.foil}
                            customStamp={iss.customStamp}
                          />
                        </Suspense>
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playConfirmSelect();
                            void import('./NewspaperPhoto').then((m) =>
                              m.downloadScoopPosterPng({
                                cardId: iss.cardId,
                                lang,
                                foil: iss.foil,
                                customStamp: iss.customStamp,
                                headline: iss.headline,
                                penName,
                                paperName,
                                paperStyle,
                              }),
                            );
                          }}
                          className="w-full py-1 rounded bg-stone-900 hover:bg-stone-800 text-amber-300 text-[10px] font-black">
                          {t.savePngBtn}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SECRET BACK-ALLEY UPGRADE SHOP & 3D ACCESSORIES BOUTIQUE */}
            {archiveTab === 'shop' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-amber-950/60 border border-amber-400/70">
                    <span className="text-[11px] font-black text-amber-200">
                      {t.bankLabel}
                    </span>
                    <span className="text-sm font-black text-yellow-300">
                      {scoopBank} pt
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-pink-950/60 border border-pink-400/70">
                    <span className="text-[11px] font-black text-pink-200">
                      {t.starsLabel}
                    </span>
                    <span className="text-sm font-black text-amber-300">
                      {pressStars} ★
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={pressStars < 50}
                    onClick={() => {
                      if (pressStars < 50) return;
                      gameAudio.playCoinPickup();
                      const ns = pressStars - 50;
                      const nb = scoopBank + 300;
                      setPressStars(ns);
                      savePressStars(ns);
                      setScoopBank(nb);
                      saveScoopBank(nb);
                    }}
                    className={`py-1 px-2 rounded-lg border text-[10px] font-black ${
                      pressStars >= 50
                        ? 'bg-amber-900/80 hover:bg-amber-800 border-amber-400 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}>
                    🔄 {t.exchangeStarToPt}
                  </button>
                  <button
                    type="button"
                    disabled={scoopBank < 300}
                    onClick={() => {
                      if (scoopBank < 300) return;
                      gameAudio.playCoinPickup();
                      const nb = scoopBank - 300;
                      const ns = pressStars + 40;
                      setScoopBank(nb);
                      saveScoopBank(nb);
                      setPressStars(ns);
                      savePressStars(ns);
                    }}
                    className={`py-1 px-2 rounded-lg border text-[10px] font-black ${
                      scoopBank >= 300
                        ? 'bg-pink-900/80 hover:bg-pink-800 border-pink-400 text-pink-100'
                        : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}>
                    🔄 {t.exchangePtToStar}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={openSponsorBreak}
                  className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-500/30 to-pink-500/30 hover:from-amber-500/45 hover:to-pink-500/45 border border-amber-300 text-amber-100 text-xs font-black">
                  {t.sponsorRewardBtn}
                </button>
                {/* #291–#295 Gadget Fusion Crafting Bench + #231–#245 Starter Comedy Disguise Rack */}
                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="text-xs font-black text-amber-200">
                    {t.craftLabTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'love_party',
                          cost: 220,
                          labelJa: '💘 泡+紙吹雪パック',
                          labelEn: '💘 Bubble+Confetti',
                          apply: () => {
                            craftedBonusRef.current.bubble += 1;
                            craftedBonusRef.current.confetti += 1;
                          },
                        },
                        {
                          id: 'disco_prank',
                          cost: 240,
                          labelJa: '🪩 ディスコ+ブーブー',
                          labelEn: '🪩 Disco+Whoopee',
                          apply: () => {
                            craftedBonusRef.current.disco += 1;
                            craftedBonusRef.current.whoopee += 1;
                          },
                        },
                        {
                          id: 'phantom_pro',
                          cost: 260,
                          labelJa: '🪝 フック+反射シールド',
                          labelEn: '🪝 Grapple+Shield',
                          apply: () => {
                            craftedBonusRef.current.grapple += 1;
                            craftedBonusRef.current.shield += 1;
                          },
                        },
                      ] as const
                    ).map((rec) => {
                      const canCraft = scoopBank >= rec.cost;
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          disabled={!canCraft}
                          onClick={() => {
                            if (scoopBank < rec.cost) return;
                            const nb = scoopBank - rec.cost;
                            setScoopBank(nb);
                            saveScoopBank(nb);
                            rec.apply();
                            saveCraftedBonus({...craftedBonusRef.current});
                            unlockCard('master_gadget_crafter', true);
                            unlockAchievement('gadget_crafter_pro');
                            gameAudio.playLevelUpStinger();
                            showToast(
                              lang === 'en'
                                ? `🛠️ Crafted ${rec.labelEn} (Next Run)!`
                                : `🛠️ 合成完了: ${rec.labelJa} (+次回出撃1回装備)!`,
                              2600,
                            );
                          }}
                          className={`p-1.5 rounded-lg border text-[10px] font-black flex flex-col items-center gap-0.5 ${
                            canCraft
                              ? 'bg-gradient-to-br from-amber-900/90 to-fuchsia-950/90 border-amber-300 text-amber-100 hover:brightness-110'
                              : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                          }`}>
                          <span>{lang === 'en' ? rec.labelEn : rec.labelJa}</span>
                          <span className="text-[9px] text-yellow-300">{rec.cost} pt</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[10px] font-black text-cyan-200 pt-1">
                    {t.masteryBadgeTitle}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[
                      ['whoopee_cushion', '💨'],
                      ['confetti_cannon', '🎉'],
                      ['disco_ball', '🪩'],
                      ['grapple_hook', '🪝'],
                      ['mirror_shield', '🛡️'],
                      ['rubber_chicken', '🐥'],
                      ['bubble_machine', '🫧'],
                    ].map(([gk, ic]) => {
                      const cnt = gadgetMastery[gk] ?? 0;
                      const tier = getMasteryTier(cnt);
                      return (
                        <span
                          key={gk}
                          className={`px-2 py-0.5 rounded border text-[10px] font-black ${
                            tier === 'gold'
                              ? 'bg-amber-400 text-stone-950 border-white'
                              : tier === 'silver'
                                ? 'bg-slate-300 text-stone-950 border-white'
                                : tier === 'bronze'
                                  ? 'bg-amber-800 text-amber-100 border-amber-400'
                                  : 'bg-slate-900 text-slate-400 border-slate-700'
                          }`}>
                          {ic} {cnt}
                          {tier === 'gold' ? '🥇' : tier === 'silver' ? '🥈' : tier === 'bronze' ? '🥉' : ''}
                        </span>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setArchiveTab('style');
                    }}
                    className="w-full min-h-[38px] mt-1 py-1.5 px-3 rounded-xl bg-violet-950/90 hover:bg-violet-900 border border-violet-400 text-violet-100 text-xs font-black">
                    {lang === 'en'
                      ? '👗 Open Unified Style Boutique (Outfits, Accessories & Colors) →'
                      : '👗 衣装・変装・3Dアクセ・カラー変更は「着せ替え」タブへ →'}
                  </button>
                </div>

                <div className="space-y-2 border-t border-slate-700 pt-2">
                  {SHOP_UPGRADES.map((up) => {
                    const lv = upgrades[up.id];
                    const isMax = lv >= up.maxLevel;
                    const cost = up.baseCost * (lv + 1);
                    const canAfford = !isMax && scoopBank >= cost;
                    return (
                      <div
                        key={up.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-700">
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                            <span>{up.icon}</span>
                            <span>
                              {lang === 'en' ? up.nameEn : up.nameJa}
                            </span>
                            <span className="px-1.5 py-0 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                              Lv {lv}/{up.maxLevel}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            {lang === 'en' ? up.descEn : up.descJa}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => buyUpgrade(up.id)}
                          className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-lg font-black text-xs transition-all ${
                            isMax
                              ? 'bg-emerald-900/70 text-emerald-200 border border-emerald-500/60 cursor-default'
                              : canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-stone-950 shadow'
                                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          }`}>
                          {isMax ? t.maxLvLabel : `${cost} pt`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CHALLENGE TROPHIES & FREE SEASON REWARD TRACK TAB */}
            {archiveTab === 'trophies' && (
              <div className="space-y-2.5">
                <div className="bg-slate-900/90 border border-amber-400/50 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-black text-amber-200">
                    <span>{t.seasonTitle}</span>
                    <span>{careerStats.totalScoopPts} pt</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1">
                    {SEASON_TRACK.map((tier) => {
                      const reached = careerStats.totalScoopPts >= tier.reqPts;
                      const claimed = seasonClaimed.includes(tier.level);
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          disabled={!reached || claimed}
                          onClick={() =>
                            claimSeasonTier(tier.level, tier.starsReward)
                          }
                          className={`p-1 rounded-lg border text-[9px] font-black flex flex-col items-center leading-tight ${
                            claimed
                              ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                              : reached
                                ? 'bg-amber-400 text-stone-950 border-white animate-pulse'
                                : 'bg-slate-950/80 border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}>
                          <span>Lv.{tier.level}</span>
                          <span>+{tier.starsReward}★</span>
                          <span className="text-[8px] opacity-85">
                            {claimed
                              ? t.seasonClaimed
                              : reached
                                ? t.seasonClaimBtn
                                : `${tier.reqPts}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACHIEVEMENTS.map((ach) => {
                  const done = achievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`p-2.5 rounded-xl border flex items-start gap-2 ${
                        done
                          ? 'bg-emerald-950/60 border-emerald-400/80'
                          : 'bg-slate-900/80 border-slate-700 opacity-75'
                      }`}>
                      <span className="text-xl leading-none shrink-0">
                        {done ? ach.icon : '🔒'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">
                          {lang === 'en' ? ach.titleEn : ach.titleJa}
                        </div>
                        <div className="text-[10px] text-slate-300 leading-snug">
                          {lang === 'en' ? ach.descEn : ach.descJa}
                        </div>
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            )}

            {/* #685–#700 COLLECTIBLE 8-ENDING GALLERY TAB */}
            {archiveTab === 'endings' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-black text-fuchsia-300">
                  <span>{t.endingGalleryTitle}</span>
                  <span>
                    {unlockedEndings.length} / {ENDINGS_CATALOG.length}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {ENDINGS_CATALOG.map((ed) => {
                    const ok = unlockedEndings.includes(ed.id);
                    return (
                      <div
                        key={ed.id}
                        className={`p-2.5 rounded-xl border space-y-0.5 ${
                          ok
                            ? 'bg-fuchsia-950/55 border-fuchsia-400'
                            : 'bg-slate-900/80 border-slate-700 opacity-75'
                        }`}>
                        <div className="text-xs font-black text-amber-200">
                          {ok ? ed.icon : '🔒'}{' '}
                          {ok
                            ? lang === 'en'
                              ? ed.titleEn
                              : ed.titleJa
                            : lang === 'en'
                              ? '??? LOCKED ENDING'
                              : '？？？ 未解放エンディング'}
                        </div>
                        <div className="text-[10px] text-slate-200 leading-snug">
                          {ok
                            ? lang === 'en'
                              ? ed.epilogueEn
                              : ed.epilogueJa
                            : `💡 ${lang === 'en' ? ed.hintEn : ed.hintJa}`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CAREER STATS DASHBOARD, PAPARAZZI APTITUDE RADAR & SAFE 2-STEP RESET */}
            {archiveTab === 'stats' && (
              <div className="space-y-2.5">
                {/* Paparazzi Aptitude Diagnosis Card & SVG Pentagon Radar Chart */}
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-950/90 via-slate-900 to-pink-950/80 border border-pink-400/60 flex items-center gap-3">
                  <svg
                    viewBox="0 0 160 150"
                    className="w-28 h-26 shrink-0 overflow-visible">
                    {(() => {
                      const cx = 80;
                      const cy = 76;
                      const rMax = 48;
                      const pt = (idx: number, ratio: number) => {
                        const ang = -Math.PI / 2 + (idx * Math.PI * 2) / 5;
                        return [
                          cx + Math.cos(ang) * rMax * ratio,
                          cy + Math.sin(ang) * rMax * ratio,
                        ];
                      };
                      const rings = [0.35, 0.7, 1.0].map((rv) =>
                        aptitude.axes
                          .map((_, i) => pt(i, rv).join(','))
                          .join(' '),
                      );
                      const poly = aptitude.axes
                        .map((a, i) => pt(i, Math.max(0.15, a.value / 100)).join(','))
                        .join(' ');
                      return (
                        <g>
                          {rings.map((pts, idx) => (
                            <polygon
                              key={idx}
                              points={pts}
                              fill="none"
                              stroke="rgba(148,163,184,0.35)"
                              strokeWidth="1"
                            />
                          ))}
                          <polygon
                            points={poly}
                            fill="rgba(244,114,182,0.42)"
                            stroke="#facc15"
                            strokeWidth="2"
                          />
                          {aptitude.axes.map((a, i) => {
                            const [lx, ly] = pt(i, 1.32);
                            return (
                              <text
                                key={i}
                                x={lx}
                                y={ly}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                fill="#fde68a"
                                fontSize="9"
                                fontWeight="800">
                                {lang === 'en' ? a.labelEn : a.labelJa}
                              </text>
                            );
                          })}
                        </g>
                      );
                    })()}
                  </svg>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[10px] font-black text-pink-300">
                      {t.aptitudeTitle}
                    </div>
                    <div className="text-xs sm:text-sm font-black text-amber-200 leading-tight">
                      {lang === 'en' ? aptitude.titleEn : aptitude.titleJa}
                    </div>
                    <div className="text-[10px] text-slate-200 leading-snug">
                      {lang === 'en' ? aptitude.descEn : aptitude.descJa}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {(
                    [
                      [t.statsTotalScoop, `${careerStats.totalScoopPts} pt`],
                      [t.statsRomances, `${careerStats.totalRomances}`],
                      [t.statsAmbushes, `${careerStats.totalAmbushes}`],
                      [t.statsBananas, `${careerStats.totalBananaSlips}`],
                      [t.statsBestShots, `${careerStats.totalBestShots}`],
                      [t.statsEavesdrops, `${careerStats.totalEavesdrops}`],
                      [t.statsTunnels, `${careerStats.totalTunnelsDug}`],
                      [t.graffitiLabel, `${graffitiFound.length}/20`],
                      [
                        t.statsSRankRate,
                        `${Math.round(
                          (Object.values(stageRecords).filter(
                            (r) =>
                              r.rank === 'S' ||
                              r.rank === 'SS' ||
                              r.rank === 'SSS',
                          ).length /
                            TOTAL_LEVELS) *
                            100,
                        )}%`,
                      ],
                    ] as const
                  ).map(([lbl, val], idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-300 font-bold truncate">
                        {lbl}
                      </span>
                      <span className="text-xs font-black text-amber-300 shrink-0">
                        {val}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-2 rounded-lg bg-pink-950/50 border border-pink-500/50 flex items-center justify-between text-xs">
                  <span className="font-bold text-pink-200">
                    {t.statsTopFav}
                  </span>
                  <span className="font-black text-white">
                    {(() => {
                      const topEntry = Object.entries(affinityMap).sort(
                        (a, b) => b[1] - a[1],
                      )[0];
                      if (!topEntry) return '—';
                      const meta = CAST_PROFILES.find(
                        (c) => c.key === topEntry[0],
                      );
                      return meta
                        ? `${meta.icon} ${lang === 'en' ? meta.nameEn : meta.nameJa} (♥${topEntry[1]})`
                        : '—';
                    })()}
                  </span>
                </div>
                {/* Official Press ID Badge + Grand Finale Golden Diploma + Diagnostics Copy */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      void import('./NewspaperPhoto').then((m) =>
                        m.downloadPressIdCardPng({
                          lang,
                          penName,
                          paperName,
                          rankTitle: `${reporterRank.icon} Lv.${reporterRank.level} ${lang === 'en' ? reporterRank.titleEn : reporterRank.titleJa}`,
                          aptitudeTitle:
                            lang === 'en' ? aptitude.titleEn : aptitude.titleJa,
                          albumCount,
                          albumTotal,
                          trophiesCount: achievements.length,
                          trophiesTotal: ACHIEVEMENTS.length,
                          totalScore: careerStats.totalScoopPts,
                        }),
                      );
                    }}
                    className="py-2 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 text-stone-950 font-black text-[10px] shadow truncate">
                    {t.pressIdBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playVictoryFanfare();
                      void import('./NewspaperPhoto').then((m) =>
                        m.downloadGrandDiplomaPng({
                          lang,
                          penName,
                          paperName,
                          completionPct,
                          nightsCleared: nightsClearedCount,
                          albumCount,
                          albumTotal,
                          trophiesCount: achievements.length,
                          trophiesTotal: ACHIEVEMENTS.length,
                          endingsCount: unlockedEndings.length,
                          endingsTotal: ENDINGS_CATALOG.length,
                          lifetimeScore: careerStats.totalScoopPts,
                        }),
                      );
                    }}
                    className="py-2 px-2 rounded-xl bg-gradient-to-r from-yellow-300 via-amber-400 to-emerald-400 text-stone-950 font-black text-[10px] shadow truncate">
                    {t.diplomaPngBtn}
                  </button>
                  <button
                    type="button"
                    onClick={copyDiagnosticsInfo}
                    className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-400 text-sky-200 font-black text-[10px] truncate">
                    {t.diagCopyBtn}
                  </button>
                </div>

                {/* Hall of Fame Top-5 Front Pages */}
                {hallOfFame.length > 0 && (
                  <div className="border-t border-slate-700 pt-2 space-y-1">
                    <div className="text-xs font-black text-amber-300">
                      {t.hallOfFameTitle}
                    </div>
                    {hallOfFame.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="p-1.5 rounded-lg bg-slate-900 border border-amber-500/40 flex items-center justify-between gap-2 text-[10px]">
                        <div className="min-w-0">
                          <div className="font-black text-amber-200 truncate">
                            #{idx + 1} {entry.score}pt • {entry.stageName}
                          </div>
                          <div className="text-slate-300 truncate">
                            {entry.rankTitle} • {entry.date}
                          </div>
                        </div>
                        <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 font-black">
                          🏆
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Save Backup Code Export & Restore */}
                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="text-xs font-black text-sky-200">
                    {t.backupTitle}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const code = exportSaveBackupCode();
                        setBackupCodeText(code);
                        setBackupNotice(t.backupCopied);
                        try {
                          void navigator.clipboard?.writeText(code);
                        } catch {}
                        gameAudio.playConfirmSelect();
                      }}
                      className="py-1.5 px-2 rounded-lg bg-sky-900/80 hover:bg-sky-800 border border-sky-400 text-sky-100 text-[11px] font-black">
                      {t.backupExportBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = importSaveBackupCode(backupCodeText);
                        if (ok) {
                          setUnlockedCards(loadUnlockedAlbum());
                          setFoilCards(loadFoilAlbum());
                          setSelectedOutfit(loadSelectedOutfit());
                          setMaxUnlockedStage(loadMaxUnlockedStage(TOTAL_LEVELS));
                          setStageRecords(loadStageRecords());
                          setScoopBank(loadScoopBank());
                          const up = loadUpgrades();
                          setUpgrades(up);
                          upgradesRef.current = up;
                          setAchievements(loadAchievements());
                          setAffinityMap(loadAffinityMap());
                          setTabloidShelf(loadTabloidShelf());
                          setCareerStats(loadCareerStats());
                          setPressStars(loadPressStars());
                          setUnlockedAccessories(loadUnlockedAccessories());
                          setSelectedAccessory(loadSelectedAccessory());
                          setAccessoryLoadout(loadAccessoryLoadout());
                          setUnlockedPalettes(loadUnlockedPalettes());
                          setSelectedPalette(loadSelectedPalette());
                          setPenName(loadPenName());
                          setPaperName(loadPaperName());
                          setPaperStyle(loadPaperStyle());
                          setGraffitiFound(loadGraffitiFound());
                          setClearedPuzzles(loadClearedPuzzles());
                          setUnlockedEndings(loadUnlockedEndings());
                          setSelectedPartner(loadSelectedPartner());
                          setCastMetrics(loadCastMetrics());
                          setStarterDisguise(loadStarterDisguise());
                          setGadgetMastery(loadGadgetMastery());
                          setOmikuji(loadOmikujiState());
                          setInfiniteBestFloor(loadInfiniteBestFloor());
                          setFinaleGiftClaimed(loadFinaleGiftClaimed());
                          setFixedStickMode(loadFixedStickMode());
                          setEcoMode(loadEcoMode());
                          setAutoPauseBlur(loadAutoPauseBlur());
                          setSoftFlashMode(loadSoftFlashMode());
                          setEdgeArrowOn(loadEdgeArrowMode());
                          setBlindSpotGuideOn(loadBlindSpotGuide());
                          setLightingTint(loadLightingTint());
                          setDailyLogin(loadDailyLoginState());
                          setDailyMissions(loadDailyMissionState());
                          setSeasonClaimed(loadSeasonClaimedLevels());
                          setHallOfFame(loadHallOfFame());
                          setPinnedGadgets(loadPinnedGadgets());
                          setSprintBest(loadSprintBestScore());
                          setRtaBestSec(loadRtaBestSec());
                          setSeasonTheme(loadSeasonTheme());
                          setSponsorClaimsToday(loadSponsorClaimsToday());
                          craftedBonusRef.current = loadCraftedBonus();
                          const loadedPrefs = loadUserPrefs();
                          setBgmVolume(loadedPrefs.bgmVolume);
                          setSfxVolume(loadedPrefs.sfxVolume);
                          setAmbientVolume(loadedPrefs.ambientVolume);
                          setAmbientMode(loadedPrefs.ambientMode);
                          setStereoPanOn(loadedPrefs.stereoPanOn);
                          setAutoDuckOn(loadedPrefs.autoDuckOn);
                          setHapticsStrength(loadedPrefs.hapticsStrength);
                          setShowRadar(loadedPrefs.showRadar);
                          setLargeHudText(loadedPrefs.largeHudText);
                          setShowBannerSlot(loadedPrefs.showBannerSlot);
                          setSimpleHud(loadedPrefs.simpleHud);
                          setTouchOpacity(loadedPrefs.touchOpacity);
                          setKeyScheme(loadedPrefs.keyScheme);
                          setBalancedLoadout(loadedPrefs.balancedLoadout);
                          setBackupNotice(t.backupImported);
                          gameAudio.playVictoryFanfare();
                        } else {
                          setBackupNotice(t.backupInvalid);
                          gameAudio.playErrorBuzz();
                        }
                      }}
                      className="py-1.5 px-2 rounded-lg bg-emerald-900/80 hover:bg-emerald-800 border border-emerald-400 text-emerald-100 text-[11px] font-black">
                      {t.backupImportBtn}
                    </button>
                  </div>
                  <textarea
                    value={backupCodeText}
                    onChange={(e) => setBackupCodeText(e.target.value)}
                    rows={2}
                    placeholder="JSON backup code..."
                    className="w-full rounded-lg bg-slate-950 border border-slate-700 p-1.5 text-[10px] font-mono text-slate-200 select-text"
                  />
                  {backupNotice && (
                    <div className="text-[10px] font-bold text-amber-200">
                      {backupNotice}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleFullReset}
                  className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-xs font-black transition-all ${
                    confirmResetStep
                      ? 'bg-red-600 text-white border-yellow-200 animate-pulse'
                      : 'bg-rose-950/80 hover:bg-rose-900 text-rose-200 border-rose-500/70'
                  }`}>
                  {confirmResetStep ? t.resetConfirmBtn : t.resetBtn}
                </button>
              </div>
            )}
              </div>
            )}

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setConfirmResetStep(false);
                setIsAlbumOpen(false);
              }}
              className="shrink-0 w-full min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm sm:text-base transition-colors">
              {t.closeBtn}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* FULLSCREEN COLLECTOR FRONT-PAGE NEWSPAPER POSTER MODAL (WITH PNG EXPORT!) */}
      {isPosterOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={60}
          onBackdropClick={() => setIsPosterOpen(false)}>
          <div className="w-full max-w-2xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#f6eedc] text-stone-900 border-4 border-stone-900 rounded-xl p-4 sm:p-5 gap-2.5 shadow-2xl">
            <div className="w-full border-y-2 border-stone-900 py-1 flex items-center justify-between text-[11px] font-black tracking-wider">
              <span>{t.posterHeader}</span>
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-black ${
                  RARITY_STYLE[getScoopCardMeta(selectedAlbumCard).rarity]
                    .badgeBg
                }`}>
                {getScoopCardMeta(selectedAlbumCard).rarity}
                {foilCards.includes(selectedAlbumCard) ? ' ✨FOIL' : ''}
              </span>
            </div>
            <h2
              className="text-xl sm:text-2xl font-black text-center leading-tight"
              style={{fontFamily: THEME.headlineFont}}>
              {lang === 'en'
                ? getScoopCardMeta(selectedAlbumCard).titleEn
                : getScoopCardMeta(selectedAlbumCard).titleJa}
            </h2>
            <Suspense fallback={null}>
              <NewspaperScoopPhoto
                cardId={selectedAlbumCard}
                lang={lang}
                large
                foil={foilCards.includes(selectedAlbumCard)}
              />
            </Suspense>
            <p className="text-xs sm:text-sm text-stone-800 text-center font-bold">
              {lang === 'en'
                ? getScoopCardMeta(selectedAlbumCard).captionEn
                : getScoopCardMeta(selectedAlbumCard).captionJa}
            </p>
            <div className="w-full border-t border-stone-800/40 pt-1.5 flex items-center justify-between text-[10px] font-mono font-bold text-stone-600">
              <span>{getScoopCardMeta(selectedAlbumCard).exif}</span>
              <span>
                {lang === 'en' ? 'THE PRISON TIMES ARCHIVE' : 'プリズン日報 永久保存版'}
              </span>
            </div>
            <div className="w-full grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  void import('./NewspaperPhoto').then((m) =>
                    m.downloadScoopPosterPng({
                      cardId: selectedAlbumCard,
                      lang,
                      foil: foilCards.includes(selectedAlbumCard),
                      penName,
                      paperName,
                      paperStyle,
                    }),
                  );
                }}
                className="min-h-[44px] px-2 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-xs sm:text-sm shadow">
                {t.savePngBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  void import('./NewspaperPhoto').then((m) =>
                    m.downloadPhoneWallpaperPng({
                      cardId: selectedAlbumCard,
                      lang,
                      foil: foilCards.includes(selectedAlbumCard),
                      penName,
                      paperName,
                      paperStyle,
                    }),
                  );
                }}
                className="min-h-[44px] px-2 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-black text-xs sm:text-sm shadow">
                {t.wallpaperPngBtn}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsPosterOpen(false);
                }}
                className="min-h-[44px] px-2 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs sm:text-sm">
                {t.posterClose}
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* MILESTONE 5 / SPRINT 5.2 — ROTARY PRINTING PRESS CLEAR CLIMAX SEQUENCE! */}
      <PressClimaxOverlay
        active={
          pressClimaxActive &&
          (gameState.status === 'LEVEL_COMPLETE' ||
            gameState.status === 'VICTORY')
        }
        isVictory={gameState.status === 'VICTORY'}
        headline={
          gameState.status === 'VICTORY' ? headlineData.title : t.extraTitle
        }
        stageName={stageDisplayName}
        score={gameState.score}
        lang={lang}
        previewPhotoUrl={stagePhotos[0]?.dataUrl}
        onComplete={() => setPressClimaxActive(false)}
      />

      {/* LEVEL COMPLETE */}
      {gameState.status === 'LEVEL_COMPLETE' && !pressClimaxActive && (
        <MenuOverlay tone="victory" zIndex={40}>
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-4 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${paperCardClass}`}>
            <div className="w-full border-b-2 border-current pb-1 flex justify-between items-center text-[11px] font-black tracking-wider">
              <span className="truncate">
                {paperName.trim() || t.extraHeader}
              </span>
              <span className="shrink-0">
                {stageDisplayName} {t.stageCleared}
              </span>
            </div>
            <div className="w-full flex items-center justify-between gap-2 text-[10px] font-black opacity-90">
              <span className="truncate">🗞️ {t.paperCirculation(paperCopies)}</span>
              <Suspense fallback={null}>
                <PaperStyleSwatches
                  paperStyle={paperStyle}
                  lang={lang}
                  onChange={(ps) => {
                    setPaperStyle(ps);
                    savePaperStyle(ps);
                  }}
                />
              </Suspense>
            </div>
            <h2
              className="text-lg sm:text-xl [@media(max-height:450px)]:text-base font-black text-center leading-tight"
              style={{fontFamily: THEME.headlineFont}}>
              {gachaHeadline || t.extraTitle}
            </h2>
            {lastRecordDeltaSec !== null && (
              <div className="px-3 py-0.5 rounded-full bg-emerald-700 text-amber-200 text-xs font-black animate-bounce">
                {t.newRecordBadge(lastRecordDeltaSec)}
              </div>
            )}
            <StagePhotoContactSheet
              photos={stagePhotos}
              lang={lang}
              isDarkPaper={isDarkPaper}
              onOpenFullGallery={() => {
                gameAudio.playCrispClick();
                setIsPhotoGalleryOpen(true);
              }}
            />
            {stagePhotos.length === 0 && (
              <Suspense fallback={null}>
                <NewspaperScoopPhoto
                  cardId={displayedPaperCard}
                  lang={lang}
                  foil={foilCards.includes(displayedPaperCard)}
                  customStamp={displayedPaperStamp}
                />
              </Suspense>
            )}
            <div className="w-full flex items-center justify-around bg-stone-900 text-amber-300 rounded-lg py-1.5 px-2 text-xs font-black">
              <span>{gameState.score}pt</span>
              <span>{alignLabel}</span>
              <span>♥{stats.coupleCount}</span>
              <span>💔{stats.triangleCount}</span>
              <span>📸{albumCount}/{albumTotal}</span>
            </div>
            <div className="w-full flex gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={startNextLevel}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 hover:from-amber-300 hover:to-pink-300 text-stone-950 font-black text-sm sm:text-base flex items-center justify-center gap-1.5 shadow-lg">
                <Play size={18} />
                {t.nextFloorBtn}
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                aria-label={t.toTitleBtn}
                className="shrink-0 min-h-[48px] px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-200 font-black text-xs flex items-center justify-center gap-1 shadow-lg">
                <Home size={16} />
                <span className="max-[380px]:hidden">{t.toTitleBtn}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setShowPaperExtras((v) => !v);
              }}
              className={`w-full min-h-[38px] py-1.5 px-2 rounded-lg border text-xs font-black ${paperSubBoxCls}`}>
              {showPaperExtras
                ? lang === 'en'
                  ? '▲ Hide Editor, PNG & Reader Mail'
                  : '▲ 朝刊編集・PNG保存・読者反響をたたむ'
                : lang === 'en'
                  ? '🛠️ Open Editor, PNG, 4-Panel Comic & Reader Mail ▼'
                  : '🛠️ 朝刊編集・PNG保存・4コマ・読者反響をひらく ▼'}
            </button>
            {showPaperExtras && (
              <Suspense fallback={null}>
                <NewspaperExtrasPanel
                  lang={lang}
                  isVictory={false}
                isDarkPaper={isDarkPaper}
                paperSubBoxCls={paperSubBoxCls}
                paperMutedTextCls={paperMutedTextCls}
                displayedPaperCard={displayedPaperCard}
                displayedPaperStamp={displayedPaperStamp}
                customPhotoIdx={customPhotoIdx}
                customPhotoPoolLen={customPhotoPool.length}
                digestPlaying={digestPlaying}
                gachaHeadline={gachaHeadline}
                fallbackHeadline={t.extraTitle}
                foil={foilCards.includes(displayedPaperCard)}
                penName={penName}
                paperName={paperName}
                paperStyle={paperStyle}
                relationLinks={relationLinks}
                mvpSummary={mvpSummary}
                timelineEvents={timelineEvents}
                readerMails={readerMails}
                topScoops={topScoops}
                onSwapPhoto={() => {
                  gameAudio.playCrispClick();
                  setDigestPlaying(false);
                  setCustomPhotoIdx((i) => i + 1);
                }}
                onToggleDigest={() => {
                  gameAudio.playCrispClick();
                  setDigestPlaying((p) => !p);
                }}
                onCycleStamp={() => {
                  gameAudio.playCrispClick();
                  setCustomStampIdx((i) => i + 1);
                }}
                onHeadlineChange={setGachaHeadline}
                onOpenComic={() => {
                  gameAudio.playLevelUpStinger();
                  unlockCard('comic_4panel_extra', true);
                  setIsComicOpen(true);
                }}
                onCopySummary={copyRunSummaryText}
              />
              </Suspense>
            )}
          </div>
        </MenuOverlay>
      )}

      {/* VICTORY */}
      {gameState.status === 'VICTORY' && !pressClimaxActive && (
        <MenuOverlay tone="victory" zIndex={40}>
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-4 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${paperCardClass}`}>
            <div className="w-full border-y-2 border-current py-1 flex justify-between items-center text-[10px] sm:text-[11px] font-black gap-1">
              <span className="truncate">
                {reporterRank.icon} {paperName.trim() || t.morningHeader}
                {penName.trim() ? ` • ✍️${penName.trim()}` : ''}
                {rtaMode ? ` • 🏁${formatTime(rtaTotalSec)}` : ''}
              </span>
              <span className="shrink-0 px-2 py-0.5 bg-rose-700 text-white rounded">
                {headlineData.badge}
              </span>
            </div>
            <div className="w-full flex items-center justify-between gap-2 text-[10px] font-black opacity-90">
              <span className="truncate">🗞️ {t.paperCirculation(paperCopies)}</span>
              <Suspense fallback={null}>
                <PaperStyleSwatches
                  paperStyle={paperStyle}
                  lang={lang}
                  onChange={(ps) => {
                    setPaperStyle(ps);
                    savePaperStyle(ps);
                  }}
                />
              </Suspense>
            </div>
            <h1
              className="text-lg sm:text-xl [@media(max-height:450px)]:text-base font-black text-center leading-snug"
              style={{fontFamily: THEME.headlineFont}}>
              {gachaHeadline ||
                (playMode === 'tag_60'
                  ? t.tagCompleteTitle
                  : playMode === 'sprint_60'
                    ? t.sprintCompleteTitle
                    : playMode === 'puzzle_stealth'
                      ? t.puzzleCompleteTitle
                      : playMode === 'paparazzi_safari'
                        ? t.safariCompleteTitle
                        : playMode === 'boss_gauntlet'
                          ? t.bossGauntletCompleteTitle
                          : headlineData.title)}
            </h1>
            {lastRecordDeltaSec !== null && (
              <div className="px-3 py-0.5 rounded-full bg-emerald-700 text-amber-200 text-xs font-black animate-bounce">
                {t.newRecordBadge(lastRecordDeltaSec)}
              </div>
            )}

            <StagePhotoContactSheet
              photos={stagePhotos.length > 0 ? stagePhotos : capturedPhotos.slice(0, 6)}
              lang={lang}
              isDarkPaper={isDarkPaper}
              onOpenFullGallery={() => {
                gameAudio.playCrispClick();
                setIsPhotoGalleryOpen(true);
              }}
            />
            {stagePhotos.length === 0 && capturedPhotos.length === 0 && (
              <Suspense fallback={null}>
                <NewspaperScoopPhoto
                  cardId={displayedPaperCard}
                  lang={lang}
                  foil={foilCards.includes(displayedPaperCard)}
                  customStamp={displayedPaperStamp}
                />
              </Suspense>
            )}
            <p className={`text-[11px] sm:text-xs text-center font-medium [@media(max-height:450px)]:hidden ${paperMutedTextCls}`}>
              {headlineData.sub}
            </p>
            <div className="w-full flex items-center justify-around bg-stone-900 text-amber-300 rounded-lg py-1.5 px-2 text-xs font-black">
              <span className="flex items-center gap-1">
                <Trophy size={15} />
                {gameState.score}pt
              </span>
              <span>{alignLabel}</span>
              <span>♥{gameState.coupleTotal ?? 0}</span>
              <span>💔{gameState.triangleTotal ?? 0}</span>
            </div>
            <div className="w-full grid grid-cols-3 gap-1.5">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={resetGame}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-xs flex items-center justify-center gap-1 shadow-lg truncate">
                <RotateCw size={15} />
                {t.playAgainBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setSelectedAlbumCard(headlineData.featuredCardId);
                  setIsAlbumOpen(true);
                }}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs flex items-center justify-center gap-1 shadow-lg truncate">
                📸 {albumCount}/{albumTotal}
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-amber-100 font-black text-xs flex items-center justify-center gap-1 shadow-lg truncate">
                <Home size={15} />
                {t.toTitleBtn}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setShowPaperExtras((v) => !v);
              }}
              className={`w-full min-h-[38px] py-1.5 px-2 rounded-lg border text-xs font-black ${paperSubBoxCls}`}>
              {showPaperExtras
                ? lang === 'en'
                  ? '▲ Hide Editor, Parade, Credits & Reader Mail'
                  : '▲ 朝刊編集・パレード・エンドロールをたたむ'
                : lang === 'en'
                  ? '🛠️ Open Editor, PNG, Parade, Credits & Mail ▼'
                  : '🛠️ 朝刊編集・PNG・パレード・エンドロールをひらく ▼'}
            </button>

            {showPaperExtras && (
              <Suspense fallback={null}>
                <NewspaperExtrasPanel
                  lang={lang}
                  isVictory
                isDarkPaper={isDarkPaper}
                paperSubBoxCls={paperSubBoxCls}
                paperMutedTextCls={paperMutedTextCls}
                displayedPaperCard={displayedPaperCard}
                displayedPaperStamp={displayedPaperStamp}
                customPhotoIdx={customPhotoIdx}
                customPhotoPoolLen={customPhotoPool.length}
                digestPlaying={digestPlaying}
                gachaHeadline={gachaHeadline}
                fallbackHeadline={headlineData.title}
                foil={foilCards.includes(displayedPaperCard)}
                penName={penName}
                paperName={paperName}
                paperStyle={paperStyle}
                relationLinks={relationLinks}
                mvpSummary={mvpSummary}
                timelineEvents={timelineEvents}
                readerMails={readerMails}
                topScoops={topScoops}
                onSwapPhoto={() => {
                  gameAudio.playCrispClick();
                  setDigestPlaying(false);
                  setCustomPhotoIdx((i) => i + 1);
                }}
                onToggleDigest={() => {
                  gameAudio.playCrispClick();
                  setDigestPlaying((p) => !p);
                }}
                onCycleStamp={() => {
                  gameAudio.playCrispClick();
                  setCustomStampIdx((i) => i + 1);
                }}
                onHeadlineChange={setGachaHeadline}
                onOpenComic={() => {
                  gameAudio.playLevelUpStinger();
                  unlockCard('comic_4panel_extra', true);
                  setIsComicOpen(true);
                }}
                onOpenParade={() => {
                  gameAudio.playVictoryFanfare();
                  unlockCard('grand_cast_parade', true);
                  setIsCastParadeOpen(true);
                }}
                onOpenCredits={() => {
                  gameAudio.playVictoryFanfare();
                  unlockCard('midnight_credits_roll', true);
                  setIsCreditsOpen(true);
                }}
                onOpenTheater={() => {
                  gameAudio.playVictoryFanfare();
                  unlockCard('grand_press_archive_60', true);
                  setTheaterIdx(0);
                  setTheaterAuto(true);
                  setIsTheaterOpen(true);
                }}
                onCopySummary={copyRunSummaryText}
              />
              </Suspense>
            )}
          </div>
        </MenuOverlay>
      )}

      {/* STAGE-START ROGUELIKE EDITOR DIRECTIVE 3-CARD PICKER */}
      {isDirectivePickerOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay tone="neutral" zIndex={45}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#14162b] border-2 border-amber-400 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-2xl">
            <div className="text-center space-y-0.5">
              <h2 className="text-lg sm:text-xl font-black text-amber-300">
                {t.directiveTitle}
              </h2>
              <p className="text-[11px] text-slate-300 [@media(max-height:450px)]:hidden">
                {t.directiveSub}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {directiveChoices.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    setActiveDirective(card.id);
                    setIsDirectivePickerOpen(false);
                  }}
                  className={`p-3 rounded-xl border-2 text-left transition-transform hover:scale-[1.01] flex items-center gap-3 shadow-lg ${card.colorClass}`}>
                  <span className="text-2xl shrink-0">{card.icon}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-black">
                      {lang === 'en' ? card.titleEn : card.titleJa}
                    </div>
                    <div className="text-[11px] opacity-90">
                      {lang === 'en' ? card.descEn : card.descJa}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setActiveDirective(null);
                setIsDirectivePickerOpen(false);
              }}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold">
              {t.directiveSkip}
            </button>
          </div>
        </MenuOverlay>
      )}

      {isSponsorModalOpen && (
        <Suspense fallback={null}>
          <SponsorBreakModal
            lang={lang}
            countdown={sponsorCountdown}
            claimsToday={sponsorClaimsToday}
            onClaim={claimSponsorReward}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsSponsorModalOpen(false);
            }}
          />
        </Suspense>
      )}

      {isDailyOpen && (
        <Suspense fallback={null}>
          <DailyStampModal
            lang={lang}
            dailyLogin={dailyLogin}
            canClaimDaily={canClaimDaily}
            todaysMissions={todaysMissions}
            dailyMissions={dailyMissions}
            isWeekend={isWeekend}
            onClaimDaily={claimDailyStamp}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsDailyOpen(false);
            }}
          />
        </Suspense>
      )}

      {isCheatSheetOpen && (
        <Suspense fallback={null}>
          <CheatSheetModal
            lang={lang}
            usingTouch={showTouchControls}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsCheatSheetOpen(false);
            }}
          />
        </Suspense>
      )}

      {isRoadmapOpen && (
        <Suspense fallback={null}>
          <RoadmapModal
            lang={lang}
            completionPct={completionPct}
            finaleGiftClaimed={finaleGiftClaimed}
            penName={penName}
            paperName={paperName}
            nightsClearedCount={nightsClearedCount}
            albumCount={albumCount}
            albumTotal={albumTotal}
            achievementsCount={achievements.length}
            unlockedEndingsCount={unlockedEndings.length}
            careerStats={careerStats}
            onClaimGift={claimFinaleGift}
            onOpenPassport={() => {
              gameAudio.playCrispClick();
              setIsRoadmapOpen(false);
              setIsPassportOpen(true);
            }}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsRoadmapOpen(false);
            }}
          />
        </Suspense>
      )}

      {isPassportOpen && (
        <Suspense fallback={null}>
          <PassportModal
            lang={lang}
            completionPct={completionPct}
            stageRecords={stageRecords}
            graffitiFound={graffitiFound}
            penName={penName}
            paperName={paperName}
            nightsClearedCount={nightsClearedCount}
            albumCount={albumCount}
            albumTotal={albumTotal}
            achievementsCount={achievements.length}
            unlockedEndingsCount={unlockedEndings.length}
            careerStats={careerStats}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsPassportOpen(false);
            }}
          />
        </Suspense>
      )}

      {isCastParadeOpen && (
        <Suspense fallback={null}>
          <CastParadeModal
            lang={lang}
            affinityMap={affinityMap}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsCastParadeOpen(false);
            }}
          />
        </Suspense>
      )}

      {isCreditsOpen && (
        <Suspense fallback={null}>
          <CreditsRollModal
            lang={lang}
            paperName={paperName}
            penName={penName}
            careerStats={careerStats}
            albumCount={albumCount}
            albumTotal={albumTotal}
            achievements={achievements}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsCreditsOpen(false);
            }}
          />
        </Suspense>
      )}

      {isComicOpen && (
        <Suspense fallback={null}>
          <Comic4PanelModal
            lang={lang}
            paperName={paperName}
            penName={penName}
            panels={comicPanels}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsComicOpen(false);
            }}
          />
        </Suspense>
      )}

      {isTheaterOpen && (
        <Suspense fallback={null}>
          <ArchiveTheaterModal
            lang={lang}
            tabloidShelf={tabloidShelf}
            unlockedCards={unlockedCards}
            foilCards={foilCards}
            theaterIdx={theaterIdx}
            theaterAuto={theaterAuto}
            onPrev={(len) => {
              gameAudio.playCrispClick();
              setTheaterIdx((i) => (i - 1 + len) % len);
            }}
            onToggleAuto={() => {
              gameAudio.playCrispClick();
              setTheaterAuto((a) => !a);
            }}
            onNext={(len) => {
              gameAudio.playCrispClick();
              setTheaterIdx((i) => (i + 1) % len);
            }}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsTheaterOpen(false);
            }}
          />
        </Suspense>
      )}

      {isSoundTestOpen && (
        <Suspense fallback={null}>
          <SoundTestModal
            lang={lang}
            title={t.soundTestTitle}
            bgmLabelText={bgmLabelText}
            volBgmLabel={t.volBgm}
            volSfxLabel={t.volSfx}
            volAmbientLabel={t.volAmbient}
            optStereoPan={t.optStereoPan}
            optAutoDuck={t.optAutoDuck}
            hapticsLevelLabel={t.hapticsLevelLabel}
            closeLabel={t.closeBtn}
            bgmVolume={bgmVolume}
            sfxVolume={sfxVolume}
            ambientVolume={ambientVolume}
            ambientMode={ambientMode}
            stereoPanOn={stereoPanOn}
            autoDuckOn={autoDuckOn}
            hapticsStrength={hapticsStrength}
            testBgmRate={testBgmRate}
            onBgmVolumeChange={setBgmVolume}
            onSfxVolumeChange={setSfxVolume}
            onAmbientVolumeChange={setAmbientVolume}
            onAmbientModeChange={setAmbientMode}
            onToggleStereo={() => {
              gameAudio.playCrispClick();
              setStereoPanOn((v) => !v);
            }}
            onToggleAutoDuck={() => {
              gameAudio.playCrispClick();
              setAutoDuckOn((v) => !v);
            }}
            onCycleHaptics={() => {
              const next =
                hapticsStrength === 'strong'
                  ? 'soft'
                  : hapticsStrength === 'soft'
                    ? 'off'
                    : 'strong';
              setHapticsStrength(next);
              setHapticsOn(next !== 'off');
              saveHapticsEnabled(next !== 'off');
              if (next !== 'off') triggerHaptic(true, next === 'strong' ? 35 : 15);
            }}
            onCycleRate={() => {
              gameAudio.playCrispClick();
              setTestBgmRate((r) => (r === 1.0 ? 1.15 : r > 1.0 ? 0.85 : 1.0));
            }}
            onCycleBgmTrack={cycleBgmTrack}
            onHapticPulse={(ms) => handleHapticPulse(ms)}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsSoundTestOpen(false);
            }}
          />
        </Suspense>
      )}

      {isMapOpen && gameState.status === 'PLAYING' && mapSnapshotRef.current && (
        <Suspense fallback={null}>
          <DungeonMapOverlay
            snapshot={mapSnapshotRef.current}
            lang={lang}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsMapOpen(false);
            }}
          />
        </Suspense>
      )}

      {isPhotoGalleryOpen && (
        <CapturedPhotoGalleryModal
          photos={capturedPhotos}
          lang={lang}
          onClose={() => {
            gameAudio.playCrispClick();
            setIsPhotoGalleryOpen(false);
          }}
        />
      )}

      {isGadgetPaletteOpen && gameState.status === 'PLAYING' && (
        <Suspense fallback={null}>
          <GadgetPaletteModal
            lang={lang}
            stats={stats}
            gadgetTotalCount={gadgetTotalCount}
            activeGadget={activeGadget}
            closeLabel={t.closeBtn}
            onSelect={(gid) => {
              gameAudio.playConfirmSelect();
              setActiveGadget(gid);
              activeGadgetRef.current = gid;
              setIsGadgetPaletteOpen(false);
            }}
            onClose={() => {
              gameAudio.playCrispClick();
              setIsGadgetPaletteOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* 3D PHOTO STUDIO MODAL */}
      {isStudioOpen && (
        <Suspense fallback={null}>
          <PhotoStudioModal
            lang={lang}
            initialOutfit={selectedOutfit}
            initialPalette={selectedPalette}
            unlockedPalettes={unlockedPalettes}
            initialLoadout={accessoryLoadout}
            unlockedAccessories={unlockedAccessories}
            unlockedCount={albumCount}
            onClose={() => setIsStudioOpen(false)}
          />
        </Suspense>
      )}

      {/* GAME OVER OVERLAY (3 Themed Endings: 🚓 Arrest / 😇 Angel Ascension / 😱 Despair + Tonight's Photos!) */}
      {gameState.status === 'GAME_OVER' && (() => {
        const failTxt = gameState.failReason ?? t.defaultFail;
        const isAngelEnd = failTxt.includes('😇');
        const isDespairEnd = failTxt.includes('😱') || failTxt.includes('締') || failTxt.includes('deadline');
        const badgeLabel = isAngelEnd
          ? lang === 'en'
            ? '😇 SOUL ASCENSION ENDING'
            : '😇 魂の天使昇天エンド'
          : isDespairEnd
            ? lang === 'en'
              ? '😱 DEADLINE DESPAIR ENDING'
              : '😱 締め切り絶望(orz)エンド'
            : lang === 'en'
              ? '🚓 RED-HANDED ARREST ENDING'
              : '🚓 現行犯逮捕エンド';
        const borderCls = isAngelEnd
          ? 'border-amber-300 bg-[#1c1a2e]'
          : isDespairEnd
            ? 'border-sky-400 bg-[#101628]'
            : 'border-rose-500 bg-[#1f121b]';
        const titleCls = isAngelEnd
          ? 'text-amber-300'
          : isDespairEnd
            ? 'text-sky-300'
            : 'text-rose-400';

        return (
        <MenuOverlay tone="danger" zIndex={40}>
          <div
            className={`w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center border-2 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl ${borderCls}`}>
            <span
              className={`px-3 py-0.5 rounded-full text-[11px] font-black tracking-wider border ${
                isAngelEnd
                  ? 'bg-amber-300 text-stone-950 border-white'
                  : isDespairEnd
                    ? 'bg-sky-900 text-sky-100 border-sky-300'
                    : 'bg-rose-700 text-white border-amber-300'
              }`}>
              {badgeLabel}
            </span>
            <h1
              className={`text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-black text-center leading-tight ${titleCls}`}
              style={{fontFamily: THEME.headlineFont}}>
              {isAngelEnd
                ? lang === 'en'
                  ? 'ASCENDED TO HEAVEN…'
                  : '天に召されてしまった…'
                : isDespairEnd
                  ? lang === 'en'
                    ? 'UTTER DESPAIR…'
                    : '絶望の締め切りアウト…'
                  : t.gameOverTitle}
            </h1>
            <p className="text-xs sm:text-sm text-rose-100 text-center font-medium">
              {failTxt}
            </p>
            {stagePhotos.length > 0 && (
              <StagePhotoContactSheet
                photos={stagePhotos}
                lang={lang}
                isDarkPaper
                onOpenFullGallery={() => {
                  gameAudio.playCrispClick();
                  setIsPhotoGalleryOpen(true);
                }}
              />
            )}
            <div className="text-amber-300 font-black text-base">
              {t.earnedScore}
              {lang === 'en' ? ': ' : '：'}
              {gameState.score} pt ({alignLabel})
            </div>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={initGame}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg">
                <RotateCw size={20} />
                {t.retryBtn}
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2">
                <Home size={18} />
                {t.toTitleBtn}
              </button>
            </div>
          </div>
        </MenuOverlay>
        );
      })()}
    </div>
  );
}
