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
import {
  BlackMarketShopPanel,
  CastMugshotPortrait,
  LuxuryTrophyPanel,
  ScoopCardArtThumb,
} from './components/ArchiveVisuals';
import {BossAlertOverlay} from './components/BossAlertOverlay';
import {PressClimaxOverlay} from './components/PressClimaxOverlay';
import {ResultScoreTally} from './components/ResultScoreTally';
import {
  InstantPolaroidFlyIn,
  KimeKomaSlashOverlay,
  LiveWipePipToast,
  MangaSpeedlineFlash,
  OpeningCctvHud,
  type KimeKomaEvent,
  type LiveWipeEvent,
} from './components/ViralBuzzOverlay';
import {
  LivePauseRadarInfo,
  LivePlayingOverlays,
  LiveTopHudAndAudioBridge,
} from './components/LivePlayingHud';
import {
  DamageVisionOverlay,
  TabloidScoopPopup,
} from './components/TabloidHud';
import {
  DEFAULT_PRISON_STATS,
  computeGadgetSummary,
  getHudStatsSnapshot,
  publishHudStats,
} from './engine/hudStore';
import {
  clearPersistedPhotos,
  deletePersistedPhoto,
  loadPersistedPhotos,
  savePersistedPhoto,
} from './engine/photoDb';
import {
  computeChiefEditorReview,
  downloadFullBroadsheetPng,
  generateNetizenBuzzReplies,
  generateTabloidHashtags,
  type BroadsheetLayoutId,
  type CameraLensFilter,
  type CapturedTabloidPhoto,
  type PaperStickerId,
  type PhotoToneId,
  type SelfiePoseId,
  type ViewfinderEvalResult,
} from './engine/photoScoring';
import {AnimatedTutorialPanel} from './components/AnimatedTutorialPanel';
import {
  CUSTOM_MUTATORS,
  computeMutatorMultiplier,
  evaluateNightPlaystyle,
  formatMutatorBadge,
  getTodayDailyChallenge,
  type MutatorId,
} from './engine/customMutators';
import {
  formatOwnedPerkIcons,
  pickThreeRoguePerks,
  type RoguePerkDef,
  type RoguePerkId,
} from './engine/roguePerks';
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
const Wardrobe3DPreview = lazy(() =>
  import('./components/Wardrobe3DPreview').then((m) => ({
    default: m.Wardrobe3DPreview,
  })),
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
  togglePinTabloidIssue,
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
  TouchLayoutPreset,
  UpgradeId,
  UpgradeLevels,
  WeatherPreset,
} from './types';
import {formatTime} from './utils';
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

const ModalLoadingPill = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
    <div className="px-4 py-2 rounded-full bg-slate-950/90 border border-amber-400/80 text-amber-200 text-xs font-black shadow-2xl animate-pulse">
      🗞️ Loading...
    </div>
  </div>
);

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
  const burstShutterRequestRef = useRef(0);
  const [burstProgress, setBurstProgress] = useState<number>(0);
  const [viewfinderEval, setViewfinderEval] =
    useState<ViewfinderEvalResult | null>(null);
  const [viewfinderFlash, setViewfinderFlash] = useState<boolean>(false);
  const [romancePhotoFlash, setRomancePhotoFlash] = useState<boolean>(false);
  const romanceFlashTimerRef = useRef<number>(0);
  const dojoResetRequestRef = useRef(0);
  const triggerRomancePhotoFlash = useCallback(() => {
    setRomancePhotoFlash(true);
    if (romanceFlashTimerRef.current) window.clearTimeout(romanceFlashTimerRef.current);
    romanceFlashTimerRef.current = window.setTimeout(
      () => setRomancePhotoFlash(false),
      440,
    );
  }, []);
  const handleResetDojoTargets = useCallback(() => {
    dojoResetRequestRef.current += 1;
  }, []);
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
  // Idea #6: Control Room Post-Override Hijacked CCTV Surveillance Feed (-1 = off) & Remote Fake Alarm
  const [cctvCamIndex, setCctvCamIndex] = useState<number>(-1);
  const fakeAlarmRequestRef = useRef(0);
  const [pressClimaxActive, setPressClimaxActive] = useState<boolean>(false);
  const latestPhotoTimerRef = useRef<number>(0);
  const [testBgmRate, setTestBgmRate] = useState<number>(1.0);
  const [digestPlaying, setDigestPlaying] = useState(false);
  const [lastRecordDeltaSec, setLastRecordDeltaSec] = useState<number | null>(
    null,
  );
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  // Auto-pilot atmospheric weather per night (zero manual toggle clutter!)
  const [weather, setWeather] = useState<WeatherPreset>('midnight');
  const [nightIntroCard, setNightIntroCard] = useState<{
    nightLabel: string;
    title: string;
    moodLabel: string;
  } | null>(null);
  const nightIntroTimerRef = useRef<number>(0);
  const [showFirstGuide, setShowFirstGuide] = useState(true);

  const pickAutoNightWeather = useCallback(
    (levelNum: number, floorType: string): WeatherPreset => {
      if (floorType === 'casino_vault' || floorType === 'cyber_tower' || floorType === 'neon_disco') {
        return Math.random() < 0.7 ? 'neon' : 'midnight';
      }
      if (floorType === 'ferry' || floorType === 'airship') {
        const opts: WeatherPreset[] = ['sunset', 'storm', 'midnight'];
        return opts[(levelNum + Math.floor(Math.random() * opts.length)) % opts.length];
      }
      const all: WeatherPreset[] = ['midnight', 'midnight', 'sunset', 'storm', 'neon'];
      return all[(levelNum + Math.floor(Math.random() * all.length)) % all.length];
    },
    [],
  );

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
  const [touchLayoutPreset, setTouchLayoutPreset] = useState<TouchLayoutPreset>(
    () => loadUserPrefs().touchLayoutPreset,
  );
  const [gamepadName, setGamepadName] = useState<string>('');
  const [bossEntranceAlert, setBossEntranceAlert] = useState<{
    name: string;
    roleTitle: string;
  } | null>(null);
  const bossEntranceTimerRef = useRef<number>(0);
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
  // Wave 3 #9: Custom Night Mutators & Deterministic Daily Scoop Challenge!
  const [activeMutators, setActiveMutators] = useState<MutatorId[]>([]);
  // v8.0 Stackable Rule-Breaking Forbidden Perks (Roguelite Build!) + Opening CCTV + Kime-Koma Slash!
  const [roguePerks, setRoguePerks] = useState<RoguePerkId[]>([]);
  const [perkChoices, setPerkChoices] = useState<RoguePerkDef[]>([]);
  const [perkPickedThisClear, setPerkPickedThisClear] = useState(false);
  const [showcaseCamIdx, setShowcaseCamIdx] = useState(0);
  const [showcaseGlitch, setShowcaseGlitch] = useState(false);
  const [kimeKoma, setKimeKoma] = useState<KimeKomaEvent | null>(null);
  const [handItemMode, setHandItemMode] = useState<'camera' | 'letter'>('camera');
  const [polaroidToast, setPolaroidToast] = useState<CapturedTabloidPhoto | null>(null);
  const [speedlineFlash, setSpeedlineFlash] = useState<{
    id: number;
    tone: 'romance' | 'ambush' | 'viral';
  } | null>(null);
  const [liveWipe, setLiveWipe] = useState<LiveWipeEvent | null>(null);
  const [bulletTimePct, setBulletTimePct] = useState<number>(100);
  const [cameraLensFilter, setCameraLensFilter] =
    useState<CameraLensFilter>('standard');
  const [introTargetLabel, setIntroTargetLabel] = useState<string>('');
  const [clearStep, setClearStep] = useState<'newspaper' | 'next_prep'>('newspaper');
  const [paperLayout, setPaperLayout] = useState<BroadsheetLayoutId>('tabloid');
  const [photoTone, setPhotoTone] = useState<PhotoToneId>('original');
  const [photoSticker, setPhotoSticker] = useState<PaperStickerId>('none');
  const [collageMode, setCollageMode] = useState<'single' | 'dual'>('single');
  const [displayCopies, setDisplayCopies] = useState<number>(12000);
  const sayCheeseRequestRef = useRef(0);
  const [cornerPeekActive, setCornerPeekActive] = useState<boolean>(false);
  const [peepholeActive, setPeepholeActive] = useState<boolean>(false);
  const [breathSteady, setBreathSteady] = useState<boolean>(false);
  const [selfieMode, setSelfieMode] = useState<boolean>(false);
  const [selfiePose, setSelfiePose] = useState<SelfiePoseId>('peace');
  const [selfTimerSec, setSelfTimerSec] = useState<number>(0);
  const [goldenLensSec, setGoldenLensSec] = useState<number>(0);
  const [photoStreak, setPhotoStreak] = useState<number>(0);
  const [sRankStreak, setSRankStreak] = useState<number>(0);
  const [bestSRankStreak, setBestSRankStreak] = useState<number>(0);
  const lastZoomClickRef = useRef<number>(1.35);
  const [nightUnlocks, setNightUnlocks] = useState<Array<{icon: string; label: string}>>([]);
  const [castPhotoProgress, setCastPhotoProgress] = useState<{
    done: number;
    total: number;
  }>({done: 0, total: 0});
  const handleCastPhotoProgress = useCallback((done: number, total: number) => {
    setCastPhotoProgress({done, total});
  }, []);
  const triggerSayCheese = useCallback(() => {
    sayCheeseRequestRef.current += 1;
  }, []);
  const [selectedLeadPhoto, setSelectedLeadPhoto] =
    useState<CapturedTabloidPhoto | null>(null);
  const [currentIssueId, setCurrentIssueId] = useState<number | null>(null);
  const [lastClearReward, setLastClearReward] = useState<{
    rank: string;
    bankEarned: number;
    starsEarned: number;
    newBestScore: boolean;
    zeroAlerts: boolean;
  }>({
    rank: 'S',
    bankEarned: 0,
    starsEarned: 25,
    newBestScore: false,
    zeroAlerts: false,
  });
  const [countUpDisplay, setCountUpDisplay] = useState<{bank: number; stars: number}>({
    bank: 0,
    stars: 0,
  });
  const [perkRerolledThisClear, setPerkRerolledThisClear] = useState(false);
  const [isNewBestShot, setIsNewBestShot] = useState<boolean>(false);
  const newBestTimerRef = useRef<number>(0);
  const cycleLensFilter = useCallback(() => {
    gameAudio.playCrispClick();
    setCameraLensFilter((cur) =>
      cur === 'standard' ? 'noir' : cur === 'noir' ? 'shojo' : 'standard',
    );
  }, []);
  const nextKimeIdRef = useRef(1);
  const kimeTimerRef = useRef<number>(0);
  const polaroidTimerRef = useRef<number>(0);
  const speedlineTimerRef = useRef<number>(0);
  const liveWipeTimerRef = useRef<number>(0);
  const dailyChallenge = useMemo(() => getTodayDailyChallenge(), []);

  const handleLiveWipe = useCallback((params: Omit<LiveWipeEvent, 'id'>) => {
    const id = nextKimeIdRef.current++;
    setLiveWipe({...params, id});
    if (liveWipeTimerRef.current) window.clearTimeout(liveWipeTimerRef.current);
    liveWipeTimerRef.current = window.setTimeout(() => setLiveWipe(null), 2600);
  }, []);

  const handleSpeedlineFlash = useCallback(
    (tone: 'romance' | 'ambush' | 'viral') => {
      const id = nextKimeIdRef.current++;
      setSpeedlineFlash({id, tone});
      if (speedlineTimerRef.current) window.clearTimeout(speedlineTimerRef.current);
      speedlineTimerRef.current = window.setTimeout(
        () => setSpeedlineFlash(null),
        290,
      );
    },
    [],
  );

  const handleShowcaseCamChange = useCallback((idx: number) => {
    setShowcaseCamIdx(idx);
    setShowcaseGlitch(true);
    gameAudio.playCctvZap();
    window.setTimeout(() => setShowcaseGlitch(false), 165);
  }, []);

  const handleKimeKoma = useCallback(
    (params: Omit<KimeKomaEvent, 'id'>) => {
      const id = nextKimeIdRef.current++;
      setKimeKoma({...params, id});
      if (kimeTimerRef.current) window.clearTimeout(kimeTimerRef.current);
      kimeTimerRef.current = window.setTimeout(() => setKimeKoma(null), 920);
    },
    [],
  );
  const mutatorMult = useMemo(
    () => computeMutatorMultiplier(activeMutators),
    [activeMutators],
  );
  const mutatorBadgeText = useMemo(
    () => formatMutatorBadge(activeMutators, lang),
    [activeMutators, lang],
  );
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
  const [styleSubTab, setStyleSubTab] = useState<
    'outfits' | 'body' | 'acc' | 'colors'
  >('outfits');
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
          const lbl = lang === 'en' ? meta.titleEn : meta.titleJa;
          setNightUnlocks((nu) =>
            nu.some((x) => x.label === lbl)
              ? nu
              : [...nu.slice(-5), {icon: meta.icon, label: lbl}],
          );
          gameAudio.playLevelUpStinger();
          showToast(`${meta.icon} ${lbl}`, 3200);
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

  const statsRef = useRef<PrisonStats>(DEFAULT_PRISON_STATS);
  const handleStatsSync = useCallback((next: PrisonStats) => {
    statsRef.current = next;
    publishHudStats(next);
  }, []);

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
    !activeMutators.includes('one_film') &&
    (playMode === 'action_gym' ||
      playMode === 'dojo' ||
      playMode === 'free_chaos' ||
      playMode === 'paparazzi_safari');

  const triggerViewfinderShutter = useCallback(() => {
    if (!filmUnlimited && filmRemainingRef.current <= 0) {
      gameAudio.playErrorBuzz();
      return;
    }
    shutterRequestRef.current += 1;
    setViewfinderFlash(true);
    window.setTimeout(() => setViewfinderFlash(false), 110);
  }, [filmUnlimited]);

  const toggleSelfieMode = useCallback(() => {
    gameAudio.playCrispClick();
    setSelfieMode((v) => !v);
  }, []);

  const cycleSelfiePose = useCallback(() => {
    gameAudio.playCrispClick();
    setSelfiePose((cur) =>
      cur === 'peace' ? 'salute' : cur === 'salute' ? 'point' : 'peace',
    );
  }, []);

  // v9.5 Idea #8: Mechanical Lens Zoom-Ring Detent Sound on zoom steps >= 0.14x
  const handleViewfinderZoomChange = useCallback((nextZ: number) => {
    setViewfinderZoom(nextZ);
    viewfinderZoomRef.current = nextZ;
    if (Math.abs(nextZ - lastZoomClickRef.current) >= 0.14) {
      lastZoomClickRef.current = nextZ;
      gameAudio.playZoomClick(nextZ);
    }
  }, []);

  const startViewfinderSelfTimer = useCallback(() => {
    if (!filmUnlimited && filmRemainingRef.current <= 0) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playScoreTick(0.85);
    setSelfTimerSec(3);
  }, [filmUnlimited]);

  useEffect(() => {
    if (!viewfinderActive && selfTimerSec > 0) {
      setSelfTimerSec(0);
      return;
    }
    if (selfTimerSec <= 0) return;
    const id = window.setTimeout(() => {
      if (selfTimerSec <= 1) {
        setSelfTimerSec(0);
        triggerViewfinderShutter();
      } else {
        // v9.5 Idea #8: Rising-Pitch 3 -> 2 -> 1 Self-Timer Tones!
        gameAudio.playScoreTick(selfTimerSec === 3 ? 1.1 : 1.42);
        setSelfTimerSec((s) => Math.max(0, s - 1));
      }
    }, 900);
    return () => window.clearTimeout(id);
  }, [selfTimerSec, triggerViewfinderShutter, viewfinderActive]);

  const triggerBurstShutter = useCallback(() => {
    if (!filmUnlimited && filmRemainingRef.current <= 0) {
      gameAudio.playErrorBuzz();
      return;
    }
    burstShutterRequestRef.current += 1;
    setViewfinderFlash(true);
    window.setTimeout(() => setViewfinderFlash(false), 110);
    window.setTimeout(() => {
      setViewfinderFlash(true);
      window.setTimeout(() => setViewfinderFlash(false), 95);
    }, 260);
    window.setTimeout(() => {
      setViewfinderFlash(true);
      window.setTimeout(() => setViewfinderFlash(false), 110);
    }, 520);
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

  // Idea #3: Hydrate persistent [P] 3D tabloid photos from IndexedDB on initial load!
  useEffect(() => {
    let alive = true;
    void loadPersistedPhotos().then((loaded) => {
      if (alive && loaded.length > 0) {
        setCapturedPhotos((prev) => {
          const seen = new Set(prev.map((p) => p.id));
          return [...prev, ...loaded.filter((p) => !seen.has(p.id))].slice(0, 36);
        });
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  const stagePhotosRef = useRef<CapturedTabloidPhoto[]>(stagePhotos);
  stagePhotosRef.current = stagePhotos;

  const handlePhotoCaptured = useCallback(
    (photo: CapturedTabloidPhoto) => {
      // v9.1 Idea #1: Live Best-Shot Retake Delta Comparison on Polaroid Fly-In!
      const prevBest = stagePhotosRef.current.reduce(
        (m, p) => Math.max(m, p.score),
        0,
      );
      let bestCompareText = '';
      if (prevBest > 0) {
        const diff = photo.score - prevBest;
        if (diff > 0) {
          bestCompareText =
            lang === 'en'
              ? `🏆 NEW BEST +${diff}pt UP!!`
              : `🏆 最高記録 +${diff}pt 更新!!`;
        } else {
          bestCompareText =
            lang === 'en'
              ? `📈 ${Math.abs(diff) + 1}pt shy of Best!`
              : `📈 あと +${Math.abs(diff) + 1}pt で最高更新!`;
        }
      } else if (photo.score >= 120) {
        bestCompareText =
          lang === 'en' ? '🏆 TONIGHT’S FIRST BEST!' : '🏆 今夜の暫定ベスト1位!';
      }
      const enriched: CapturedTabloidPhoto = bestCompareText
        ? {...photo, bestCompareText}
        : photo;
      if (photo.score > prevBest && photo.score >= 120) {
        setIsNewBestShot(true);
        if (newBestTimerRef.current) window.clearTimeout(newBestTimerRef.current);
        newBestTimerRef.current = window.setTimeout(() => setIsNewBestShot(false), 2600);
      }
      setCapturedPhotos((prev) => [enriched, ...prev.slice(0, 35)]);
      setStagePhotos((prev) => [enriched, ...prev]);
      void savePersistedPhoto(enriched);
      setLatestCapturedPhoto(enriched);
      setPolaroidToast(enriched);
      if (latestPhotoTimerRef.current) {
        window.clearTimeout(latestPhotoTimerRef.current);
      }
      latestPhotoTimerRef.current = window.setTimeout(() => {
        setLatestCapturedPhoto(null);
      }, 3400);
      if (polaroidTimerRef.current) {
        window.clearTimeout(polaroidTimerRef.current);
      }
      polaroidTimerRef.current = window.setTimeout(() => {
        setPolaroidToast(null);
      }, 2850);
    },
    [lang],
  );

  const handleToggleFavoritePhoto = useCallback((id: string) => {
    setCapturedPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = {...p, favorite: !p.favorite};
        void savePersistedPhoto(updated);
        return updated;
      }),
    );
    setStagePhotos((prev) =>
      prev.map((p) => (p.id === id ? {...p, favorite: !p.favorite} : p)),
    );
  }, []);

  // v9.3 Idea #9: Pin any captured scoop photo onto the Title Screen Showcase Polaroid Frame!
  const handlePinTitlePhoto = useCallback(
    (id: string) => {
      setCapturedPhotos((prev) => {
        const targetWasPinned = prev.find((p) => p.id === id)?.pinnedTitle;
        return prev.map((p) => {
          const nextPinned = p.id === id ? !targetWasPinned : false;
          if (Boolean(p.pinnedTitle) === nextPinned) return p;
          const updated = {...p, pinnedTitle: nextPinned};
          void savePersistedPhoto(updated);
          return updated;
        });
      });
      showToast(
        lang === 'en'
          ? '📌 Updated Title Screen Polaroid Frame!'
          : '📌 タイトル画面の編集部イチオシ額縁を更新しました！',
        2400,
      );
    },
    [lang, showToast],
  );

  const handleDeletePhoto = useCallback((id: string) => {
    gameAudio.playCrispClick();
    setCapturedPhotos((prev) => prev.filter((p) => p.id !== id));
    setStagePhotos((prev) => prev.filter((p) => p.id !== id));
    void deletePersistedPhoto(id);
  }, []);

  const handleClearAllPhotos = useCallback(() => {
    gameAudio.playCrispClick();
    setCapturedPhotos([]);
    setStagePhotos([]);
    void clearPersistedPhotos();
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
    void clearPersistedPhotos();
    setCapturedPhotos([]);
    setStagePhotos([]);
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
      let isNewBestScore = false;
      if (isStoryTracked) {
        const prevRec = stageRecords[level];
        isNewBestScore = !prevRec || stageScoop > prevRec.bestScore;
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
      const bankGain = Math.max(0, Math.round(stageScoop));
      const rankStarBonus =
        rank === 'SSS' ? 50 : rank === 'SS' ? 35 : rank === 'S' ? 25 : 15;
      const starGain = rankStarBonus * (isWeekend ? 2 : 1);
      setLastClearReward({
        rank,
        bankEarned: bankGain,
        starsEarned: starGain,
        newBestScore: isNewBestScore,
        zeroAlerts,
      });
      setScoopBank((prev) => {
        const next = prev + bankGain;
        saveScoopBank(next);
        return next;
      });
      setPressStars((prev) => {
        const next = prev + starGain;
        savePressStars(next);
        return next;
      });
      if (zeroAlerts) unlockAchievement('ghost_clear');
      if (rank === 'S' || rank === 'SS' || rank === 'SSS') {
        unlockAchievement('s_rank_star');
        setSRankStreak((st) => {
          const nxt = st + 1;
          setBestSRankStreak((b) => Math.max(b, nxt));
          return nxt;
        });
      } else {
        setSRankStreak(0);
      }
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
        const meta = getScoopCardMeta(cardId);
        const cardTitle = lang === 'en' ? meta.titleEn : meta.titleJa;
        setNightUnlocks((nu) =>
          nu.some((x) => x.label === cardTitle)
            ? nu
            : [...nu.slice(-5), {icon: '📸', label: `[${meta.rarity}] ${cardTitle}`}],
        );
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
    [lang],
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
      // Focused 2-weight CJK subset -> cuts Google Fonts .woff2 network requests by ~60%!
      link.href =
        'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@800&family=Zen+Maru+Gothic:wght@700&display=swap';
      document.head.appendChild(link);
    }
    // Inline SVG data-URL favicon prevents 404 /favicon.ico console error
    if (!document.querySelector('link[rel="icon"]')) {
      const fav = document.createElement('link');
      fav.rel = 'icon';
      fav.type = 'image/svg+xml';
      fav.href =
        'data:image/svg+xml,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#121324"/><text x="32" y="45" font-size="38" text-anchor="middle">🗞️</text></svg>',
        );
      document.head.appendChild(fav);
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

  // Commercial Polish #6: Native PC Gamepad Hot-Plug Listener (Xbox / DualSense / Switch Pro)
  useEffect(() => {
    const syncPads = () => {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
        return;
      }
      const pads = navigator.getGamepads();
      let found = '';
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i]!.connected) {
          found = pads[i]!.id.slice(0, 28);
          break;
        }
      }
      setGamepadName(found);
    };
    syncPads();
    window.addEventListener('gamepadconnected', syncPads);
    window.addEventListener('gamepaddisconnected', syncPads);
    return () => {
      window.removeEventListener('gamepadconnected', syncPads);
      window.removeEventListener('gamepaddisconnected', syncPads);
    };
  }, []);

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
      setSRankStreak(0);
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

  const selectHotbarSlot = useCallback((slot: 1 | 2 | 3 | 4) => {
    gameAudio.playCrispClick();
    if (slot === 1) {
      if (activeGadgetRef.current === 'auto' && activeLetterRef.current === 'love') {
        setHandItemMode((m) => (m === 'camera' ? 'letter' : 'camera'));
      } else {
        setActiveGadget('auto');
        activeGadgetRef.current = 'auto';
        setActiveLetter('love');
        activeLetterRef.current = 'love';
      }
    } else if (slot === 2) {
      setActiveGadget('banana');
      activeGadgetRef.current = 'banana';
    } else if (slot === 3) {
      setActiveGadget('smoke');
      activeGadgetRef.current = 'smoke';
    } else {
      setActiveGadget('snack');
      activeGadgetRef.current = 'snack';
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target?.closest?.('input, textarea, select'));
      if (
        !inInput &&
        !viewfinderActive &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4')
      ) {
        selectHotbarSlot(Number(e.key) as 1 | 2 | 3 | 4);
        return;
      }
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
        if (viewfinderActive) {
          e.preventDefault();
          triggerBurstShutter();
        } else {
          whistleRequestRef.current += 1;
        }
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'g' || e.key === 'G' || e.code === 'KeyG')
      ) {
        if (viewfinderActive && selfieMode) {
          e.preventDefault();
          cycleSelfiePose();
        } else {
          poseRequestRef.current += 1;
        }
        return;
      }
      if (
        !inInput &&
        viewfinderActive &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'q' || e.key === 'Q' || e.code === 'KeyQ')
      ) {
        e.preventDefault();
        triggerSayCheese();
        return;
      }
      if (
        !inInput &&
        viewfinderActive &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'r' || e.key === 'R' || e.code === 'KeyR')
      ) {
        e.preventDefault();
        toggleSelfieMode();
        return;
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 't' || e.key === 'T' || e.code === 'KeyT')
      ) {
        if (viewfinderActive) {
          cycleLensFilter();
          return;
        }
        if (statsRef.current.controlRoomOverridden) {
          gameAudio.playCrispClick();
          setViewfinderActive(false);
          setCctvCamIndex((cur) => (cur >= 0 ? -1 : 0));
          return;
        }
      }
      if (
        !inInput &&
        gameStateRef.current.status === 'PLAYING' &&
        (e.key === 'y' || e.key === 'Y' || e.code === 'KeyY') &&
        statsRef.current.controlRoomOverridden
      ) {
        fakeAlarmRequestRef.current += 1;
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
      if (titleDrawerOpen) { e.preventDefault(); setTitleDrawerOpen(false); return; }
      if (isPhotoGalleryOpen) { e.preventDefault(); setIsPhotoGalleryOpen(false); return; }
      if (cctvCamIndex >= 0) { e.preventDefault(); setCctvCamIndex(-1); return; }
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
    cctvCamIndex,
    isTheaterOpen,
    keyScheme,
    selectHotbarSlot,
    cycleLensFilter,
    cycleSelfiePose,
    selfieMode,
    titleDrawerOpen,
    toggleDungeonMap,
    toggleSelfieMode,
    triggerBurstShutter,
    triggerSayCheese,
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
      setSelfieMode(false);
      setSelfTimerSec(0);
      setGoldenLensSec(0);
      setPhotoStreak(0);
      setNightUnlocks([]);
      setCctvCamIndex(-1);
      setIsPhotoGalleryOpen(false);
      // v9.5 Idea #9: Consecutive S-Rank Streak Bonus (+1 Starting Film!)
      const initFilm = activeMutators.includes('one_film')
        ? 1
        : FILM_MAX_PER_NIGHT + (sRankStreak >= 2 ? 1 : 0);
      setFilmRemaining(initFilm);
      filmRemainingRef.current = initFilm;
      // Auto-select atmospheric weather per night & display non-blocking 1.5s Cinematic Night Intro Title Card!
      const autoWeather = pickAutoNightWeather(clampedLevel, stageCfg.floorType);
      setWeather(autoWeather);
      const moodLabel =
        autoWeather === 'sunset'
          ? lang === 'en'
            ? '🌇 Twilight Glow'
            : '🌇 黄昏トワイライト'
          : autoWeather === 'storm'
            ? lang === 'en'
              ? '⛈️ Midnight Storm'
              : '⛈️ 嵐の深夜潜入'
            : autoWeather === 'neon'
              ? lang === 'en'
                ? '🌆 Neon Noir'
                : '🌆 ネオンノワール'
              : lang === 'en'
                ? '🌙 Moonlit Midnight'
                : '🌙 月夜の真夜中';
      setNightIntroCard({
        nightLabel:
          effMode === 'action_gym'
            ? 'ACTION GYM'
            : effMode === 'dojo'
              ? '15s DOJO'
              : effMode === 'infinite_dungeon'
                ? `FLOOR B${clampedLevel}F`
                : `NIGHT ${String(clampedLevel).padStart(2, '0')}`,
        title: lang === 'en' ? stageCfg.nameEn : stageCfg.name,
        moodLabel,
      });
      if (effMode !== 'action_gym' && effMode !== 'dojo') {
        gameAudio.playStageThemeJingle(stageCfg.floorType);
      }
      if (nightIntroTimerRef.current) window.clearTimeout(nightIntroTimerRef.current);
      nightIntroTimerRef.current = window.setTimeout(() => {
        setNightIntroCard(null);
      }, 1650);

      // Steam Polish: Dramatic Boss Appearance Alert Animation on Boss Stages (Director / Inspector / Boss Modes!)
      const stageBoss = stageCfg.npcs.find(
        (n) => n.role === 'director' || n.role === 'inspector_boss',
      );
      const isBossMode =
        effMode === 'boss_rush' || effMode === 'boss_gauntlet';
      if (bossEntranceTimerRef.current) {
        window.clearTimeout(bossEntranceTimerRef.current);
      }
      if ((stageBoss || isBossMode) && effMode !== 'action_gym' && effMode !== 'dojo') {
        const bName = stageBoss
          ? lang === 'en'
            ? stageBoss.nameEn
            : stageBoss.name
          : lang === 'en'
            ? 'ALL PRISON BOSSES'
            : '監獄オールスター・ボス軍団';
        const bRole =
          stageBoss?.role === 'inspector_boss'
            ? lang === 'en'
              ? 'UR ELITE CHIEF INSPECTOR — OUTSMART FOR +420pt!'
              : 'UR極秘査察官 — 不意打ち＆恋文で特大+420pt!!'
            : isBossMode
              ? lang === 'en'
                ? 'GRAND BOSS ARENA — SURVIVE & DOMINATE THE FRONT PAGE!'
                : 'ボス総力戦アリーナ — 全ボスを翻弄し一面を独占せよ!!'
              : lang === 'en'
                ? 'PRISON DIRECTOR ON PATROL — STEAL BADGE OR CHARM!'
                : '最高権力者・所長巡回中 — 黄金バッジ強奪＆恋文チャンス!!';
        setBossEntranceAlert({name: bName, roleTitle: bRole});
        bossEntranceTimerRef.current = window.setTimeout(() => {
          setBossEntranceAlert(null);
        }, 2550);
      } else {
        setBossEntranceAlert(null);
      }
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
      // v8.1 Zero Modal Traffic-Jam: jump straight into live 3D action with zero blocking popups!
      setSpotlightVisible(false);
      setTitleDrawerOpen(false);
      if (!carryTotals) {
        setBingoDone([]);
        prevBingoLinesRef.current = 0;
        setRoguePerks([]);
        if (clampedLevel === 1) setRtaTotalSec(0);
      }
      setPerkPickedThisClear(false);
      setKimeKoma(null);
      setIsDirectivePickerOpen(false);
      void skipDirectivePicker;
      if (!carryTotals) {
        setScoopLog([]);
        setRelationLinks([]);
      }
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
      const nextInitStats: PrisonStats = {
        ...DEFAULT_PRISON_STATS,
        targetScoop: pz ? pz.targetScoop : stageCfg.targetScoop,
        missionLabel:
          lang === 'en' ? stageCfg.mission.titleEn : stageCfg.mission.titleJa,
        alignment: carryTotals?.alignment ?? 0,
        fameBonusActive: Math.abs(carryTotals?.alignment ?? 0) >= 40,
        lastHeadline: lang === 'en' ? stageCfg.subtitleEn : stageCfg.subtitle,
      };
      statsRef.current = nextInitStats;
      publishHudStats(nextInitStats);
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: clampedLevel,
        score,
        timer: initTimer,
        lives: activeMutators.includes('iron_stealth')
          ? 1
          : getConfig('startingLives'),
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
    [activeMutators, activePuzzleId, challenges, lang, pickAutoNightWeather, playMode, sRankStreak, sdk],
  );

  const startDailyChallengeRun = useCallback(() => {
    gameAudio.playLevelUpStinger();
    setPlayMode('story');
    setActiveMutators(dailyChallenge.mutators);
    setChosenStartStage(dailyChallenge.level);
    const stageCfg =
      STAGES[Math.max(0, Math.min(TOTAL_LEVELS - 1, dailyChallenge.level - 1))];
    const autoWeather = pickAutoNightWeather(dailyChallenge.level, stageCfg.floorType);
    setWeather(autoWeather);
    setNightIntroCard({
      nightLabel: `DAILY • NIGHT ${String(dailyChallenge.level).padStart(2, '0')}`,
      title: lang === 'en' ? dailyChallenge.codeNameEn : dailyChallenge.codeNameJa,
      moodLabel: `×${dailyChallenge.multiplier.toFixed(2)}`,
    });
    if (nightIntroTimerRef.current) window.clearTimeout(nightIntroTimerRef.current);
    nightIntroTimerRef.current = window.setTimeout(() => setNightIntroCard(null), 1650);
    const initTimer = getConfig('timeLimit') + (stageCfg.level - 1) * 10;
    const initFilm = dailyChallenge.mutators.includes('one_film')
      ? 1
      : FILM_MAX_PER_NIGHT;
    levelStartScoreRef.current = 0;
    prevLevelRef.current = dailyChallenge.level;
    runWonRef.current = false;
    setIsGameMenuOpen(false);
    setIsMapOpen(false);
    setViewfinderActive(false);
    setCctvCamIndex(-1);
    setFilmRemaining(initFilm);
    filmRemainingRef.current = initFilm;
    setStagePhotos([]);
    setSpotlightVisible(false);
    setIsDirectivePickerOpen(false);
    setScoopLog([]);
    setRelationLinks([]);
    Object.assign(sharedInputRef.current, createInitialInputSnapshot());
    const nextInitStats: PrisonStats = {
      ...DEFAULT_PRISON_STATS,
      targetScoop: stageCfg.targetScoop,
      missionLabel:
        lang === 'en' ? stageCfg.mission.titleEn : stageCfg.mission.titleJa,
      lastHeadline:
        lang === 'en'
          ? `📅 DAILY SCOOP (${dailyChallenge.dateKey}): ${dailyChallenge.codeNameEn} [×${dailyChallenge.multiplier.toFixed(2)}]`
          : `📅 デイリー特ダネ(${dailyChallenge.dateKey}): ${dailyChallenge.codeNameJa} [倍率×${dailyChallenge.multiplier.toFixed(2)}]`,
    };
    statsRef.current = nextInitStats;
    publishHudStats(nextInitStats);
    setGameState((prev) => ({
      ...prev,
      status: 'PLAYING',
      level: dailyChallenge.level,
      score: 0,
      timer: initTimer,
      lives: dailyChallenge.mutators.includes('iron_stealth')
        ? 1
        : getConfig('startingLives'),
      failReason: undefined,
      alignment: 0,
      romanceTotal: 0,
      ambushTotal: 0,
      bribeTotal: 0,
      coupleTotal: 0,
      triangleTotal: 0,
      scuffleTotal: 0,
      directorHitTotal: false,
      musicalTotal: false,
    }));
    setGameKey((prev) => prev + 1);
    if (sdk) sdk.startGame();
  }, [dailyChallenge, lang, pickAutoNightWeather, sdk]);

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
    setShowTelemetryHud(false);
    setShowVisionRays(false);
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
    setCctvCamIndex(-1);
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

  const anySubModalOpen =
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
  const isTitleShowcase =
    gameState.status === 'START' && !anySubModalOpen && !autoStartPending;
  const isPaused = gameState.status !== 'PLAYING' || anySubModalOpen;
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

  // Snapshot read for non-playing screens (Result/Modals) — App never subscribes to high-freq ticks!
  const hudSnap = getHudStatsSnapshot();

  const headlineData = computeMorningHeadlineLocalized(
    lang,
    gameState.alignment ?? hudSnap.alignment,
    gameState.romanceTotal ?? hudSnap.romanceCount,
    gameState.ambushTotal ?? hudSnap.ambushCount,
    gameState.bribeTotal ?? hudSnap.bribeCount,
    gameState.coupleTotal ?? hudSnap.coupleCount,
    gameState.triangleTotal ?? hudSnap.triangleCount,
    gameState.scuffleTotal ?? hudSnap.scuffleCount,
    Boolean(gameState.directorHitTotal || hudSnap.directorHit),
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
        setClearStep('newspaper');
        setSelectedLeadPhoto(null);
        setPhotoTone('original');
        setPhotoSticker('none');
        setCollageMode('single');
        setPerkRerolledThisClear(false);
        if (gameState.status === 'LEVEL_COMPLETE') {
          setPerkChoices(pickThreeRoguePerks(roguePerks));
          setPerkPickedThisClear(false);
        }
        const updatedShelf = saveTabloidIssue({
          headline:
            gameState.status === 'VICTORY' ? headlineData.title : t.extraTitle,
          cardId: headlineData.featuredCardId,
          foil: foilCards.includes(headlineData.featuredCardId),
          score: gameState.score,
          stageName: stageDisplayName,
        });
        setTabloidShelf(updatedShelf);
        const newest = [...updatedShelf].sort((a, b) => b.issueNumber - a.issueNumber)[0];
        setCurrentIssueId(newest?.id ?? null);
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

  // v8.8 Idea #10 + v9.0 Idea #9: Broadsheet Unfold SFX + Rotating Press Circulation Counter!
  useEffect(() => {
    if (
      (gameState.status === 'LEVEL_COMPLETE' || gameState.status === 'VICTORY') &&
      !pressClimaxActive &&
      clearStep === 'newspaper'
    ) {
      gameAudio.playPaperUnfold();
      const stampId = window.setTimeout(() => gameAudio.playStampSlam(), 260);
      // v9.4 Idea #8: Record-Breaking Circulation Press Applause + Rapid Camera Flashes!
      const applauseId = lastClearReward.newBestScore
        ? window.setTimeout(() => gameAudio.playPressApplauseFlash(), 460)
        : 0;
      const targetCopies = Math.max(12000, Math.round(gameState.score * 420));
      let step = 0;
      const total = 18;
      setDisplayCopies(0);
      const rollId = window.setInterval(() => {
        step += 1;
        const ease = 1 - Math.pow(1 - Math.min(1, step / total), 3);
        setDisplayCopies(Math.round(targetCopies * ease));
        if (step % 4 === 0) gameAudio.playScoreTick(0.5);
        if (step >= total) window.clearInterval(rollId);
      }, 36);
      return () => {
        window.clearTimeout(stampId);
        if (applauseId) window.clearTimeout(applauseId);
        window.clearInterval(rollId);
      };
    }
  }, [clearStep, gameState.score, gameState.status, lastClearReward.newBestScore, pressClimaxActive]);

  // v8.8 Idea #2: Animated Star★ & Scoop Bank💰 Count-Up when entering Step 2 Briefing!
  useEffect(() => {
    if (
      (gameState.status !== 'LEVEL_COMPLETE' && gameState.status !== 'VICTORY') ||
      pressClimaxActive ||
      clearStep !== 'next_prep'
    ) {
      return;
    }
    const targetBank = lastClearReward.bankEarned;
    const targetStars = lastClearReward.starsEarned;
    let step = 0;
    const totalSteps = 18;
    setCountUpDisplay({bank: 0, stars: 0});
    const id = window.setInterval(() => {
      step += 1;
      const frac = Math.min(1, step / totalSteps);
      const ease = 1 - Math.pow(1 - frac, 3);
      setCountUpDisplay({
        bank: Math.round(targetBank * ease),
        stars: Math.round(targetStars * ease),
      });
      if (step % 3 === 0) gameAudio.playScoreTick(0.6);
      if (step >= totalSteps) {
        window.clearInterval(id);
        gameAudio.playCoinPickup();
      }
    }, 34);
    return () => window.clearInterval(id);
  }, [clearStep, gameState.status, lastClearReward, pressClimaxActive]);

  // Idea #10: 100% Self-Contained Offline WebAudio BGM Styles (Zero external GCS MP3 dependencies!)
  const bgmLabelText = musicMuted
    ? 'Off'
    : bgmMode === -1
      ? lang === 'en'
        ? '🎷 Dynamic 5-Stem'
        : '🎷 状態連動5層ジャズ'
      : bgmMode === 0
        ? lang === 'en'
          ? '🎷 Noir Jazz'
          : '🎷 ノワールジャズ'
        : bgmMode === 1
          ? lang === 'en'
            ? '🕵️ Cool Stealth'
            : '🕵️ クール潜入'
          : lang === 'en'
            ? '🕺 Funk Heist'
            : '🕺 ファンク怪盗';

  useEffect(() => {
    return () => {
      dynamicNoirBgm.stop();
    };
  }, []);

  const alignVal = gameState.alignment ?? hudSnap.alignment;
  const alignLabel =
    alignVal >= 15
      ? t.alignJustice(alignVal)
      : alignVal <= -15
        ? t.alignInfamy(Math.abs(alignVal))
        : t.alignNobody;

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
    const text = `🗞️ ${titleStr} v8.7\n📰 ${headStr}\n🏆 ${gameState.score.toLocaleString()}pt • ${stageDisplayName} • 📸 ${albumCount}/${albumTotal} • 🌍 ${completionPct}% #PrisonRomance`;
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && typeof nav.share === 'function') {
      void nav.share({title: titleStr, text}).catch(() => {
        try {
          void nav.clipboard?.writeText(text);
        } catch {}
      });
    } else {
      try {
        void nav?.clipboard?.writeText(text);
      } catch {}
    }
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
        gameState.romanceTotal ?? hudSnap.romanceCount,
        gameState.ambushTotal ?? hudSnap.ambushCount,
      ),
    [
      lang,
      gameState.score,
      gameState.romanceTotal,
      gameState.ambushTotal,
      hudSnap.romanceCount,
      hudSnap.ambushCount,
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

  const handleQuickRetry = useCallback(() => {
    gameAudio.playCrispClick();
    startRun(
      gameStateRef.current.level,
      levelStartScoreRef.current,
      undefined,
      true,
    );
  }, [startRun]);
  const handleOpenGadgetPalette = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGadgetPaletteOpen(true);
  }, []);
  const handleToggleViewfinder = useCallback(() => {
    gameAudio.playCrispClick();
    setViewfinderActive((v) => !v);
  }, []);
  const handleOpenCameraViewfinder = useCallback(() => {
    gameAudio.playCrispClick();
    setIsMapOpen(false);
    setViewfinderZoom(1.35);
    viewfinderZoomRef.current = 1.35;
    setViewfinderActive(true);
  }, []);
  // v9.7 Idea #10: Mobile [X] Long-Press Shortcut -> Open 3D Camera & Immediately Fire 3-Shot Comic Burst!
  const handleOpenCameraBurst = useCallback(() => {
    gameAudio.playLevelUpStinger();
    setIsMapOpen(false);
    setViewfinderZoom(1.35);
    viewfinderZoomRef.current = 1.35;
    setViewfinderActive(true);
    window.setTimeout(() => {
      triggerBurstShutter();
    }, 120);
  }, [triggerBurstShutter]);
  const handleOpenPhotoGallery = useCallback(() => {
    gameAudio.playCrispClick();
    setIsPhotoGalleryOpen(true);
  }, []);
  const handleOpenMenu = useCallback(() => {
    gameAudio.playCrispClick();
    setPauseTab('main');
    setIsGameMenuOpen(true);
  }, []);
  const handleSaluteOrPose = useCallback(() => {
    poseRequestRef.current += 1;
  }, []);
  const handleDuelTap = useCallback(() => {
    duelWinRequestRef.current += 1;
  }, []);
  const handleOpenCctv = useCallback(() => {
    gameAudio.playCrispClick();
    setCctvCamIndex(0);
  }, []);
  const handleStepCctv = useCallback(
    (delta: number) => {
      gameAudio.playCrispClick();
      const count = Math.max(1, currentStage.cameras.length);
      setCctvCamIndex((i) => (i + delta + count) % count);
    },
    [currentStage.cameras.length],
  );
  const handleCloseCctv = useCallback(() => {
    gameAudio.playCrispClick();
    setCctvCamIndex(-1);
  }, []);
  const handleTriggerFakeAlarm = useCallback(() => {
    fakeAlarmRequestRef.current += 1;
  }, []);
  const handleTriggerFlash = useCallback(() => {
    flashRequestRef.current += 1;
  }, []);
  const handleTriggerRoll = useCallback(() => {
    rollRequestRef.current += 1;
  }, []);
  const handleTriggerWhistle = useCallback(() => {
    whistleRequestRef.current += 1;
  }, []);
  const handleSwapShoulder = useCallback(() => {
    gameAudio.playCrispClick();
    setShoulderSide((s) => (s === 1 ? -1 : 1));
  }, []);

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

  // Commercial Polish #5: Stage Clear Playstyle Archetype Evaluation
  const nightStyleBadge = evaluateNightPlaystyle({
    lang,
    alertCount: hudSnap.alertCount,
    romanceCount: gameState.romanceTotal ?? hudSnap.romanceCount,
    ambushCount: gameState.ambushTotal ?? hudSnap.ambushCount,
    bodiesHiddenCount: hudSnap.bodiesHiddenCount,
    urgentOrdersDone: hudSnap.urgentOrdersDone,
    has3PanelComic: stagePhotos.some((p) => p.is3PanelComic),
    photoCount: stagePhotos.length,
  });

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
      {/* Idea #2 & #10 — Isolated Top HUD + 100% Offline 3-Style WebAudio BGM & Postbox Audio Bridge */}
      <LiveTopHudAndAudioBridge
        status={gameState.status}
        hideHud={hideHud}
        lang={lang}
        playMode={playMode}
        level={gameState.level}
        infiniteFloor={infiniteFloor}
        timer={gameState.timer ?? 0}
        lives={gameState.lives ?? 0}
        showFps={showFps}
        fpsValue={fpsValue}
        largeHudText={largeHudText}
        slimHudFade={slimHudFade}
        simpleHud={simpleHud}
        showTouchControls={showTouchControls}
        rtaMode={rtaMode}
        activeGadget={activeGadget}
        activeLetter={activeLetter}
        viewfinderActive={viewfinderActive}
        isMapOpen={isMapOpen}
        capturedPhotoCount={capturedPhotos.length}
        filmRemaining={filmRemaining}
        filmMax={FILM_MAX_PER_NIGHT}
        filmUnlimited={filmUnlimited}
        isMusicPlaying={isMusicPlaying}
        musicMuted={musicMuted}
        bgmMode={bgmMode}
        bgmVolume={bgmVolume}
        autoDuckOn={autoDuckOn}
        duckingActive={
          Boolean(radioLine) ||
          spotlightVisible ||
          isGameMenuOpen ||
          pressClimaxActive
        }
        isSoundTestOpen={isSoundTestOpen}
        testBgmRate={testBgmRate}
        onQuickRetry={handleQuickRetry}
        onOpenGadgetPalette={handleOpenGadgetPalette}
        onCycleLetter={cycleLetter}
        onToggleViewfinder={handleToggleViewfinder}
        onOpenPhotoGallery={handleOpenPhotoGallery}
        onToggleMap={toggleDungeonMap}
        onOpenMenu={handleOpenMenu}
      />

      {/* 3D Canvas Container */}
      <div className="flex-1 w-full min-h-0 relative overflow-hidden">
        <Game
          runKey={gameKey}
          gameLevel={gameState.level}
          setGameState={setGameState}
          exitChat={exitChat}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          touchRef={touchRef}
          isPaused={isPaused}
          isTitleShowcase={isTitleShowcase}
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
          activeMutators={activeMutators}
          roguePerks={roguePerks}
          onShowcaseCamChange={handleShowcaseCamChange}
          onKimeKoma={handleKimeKoma}
          onSpeedlineFlash={handleSpeedlineFlash}
          onLiveWipe={handleLiveWipe}
          onBulletTimePctChange={setBulletTimePct}
          onIntroTargetChange={setIntroTargetLabel}
          sayCheeseRequestRef={sayCheeseRequestRef}
          onCastPhotoProgressChange={handleCastPhotoProgress}
          onCornerPeekChange={setCornerPeekActive}
          onPeepholeChange={setPeepholeActive}
          onBreathSteadyChange={setBreathSteady}
          cameraLensFilter={cameraLensFilter}
          handItemMode={handItemMode}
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
          selfieMode={selfieMode}
          selfiePose={selfiePose}
          onGoldenLensSecChange={setGoldenLensSec}
          onPhotoStreakChange={setPhotoStreak}
          onRomancePhotoFlash={triggerRomancePhotoFlash}
          dojoResetRequestRef={dojoResetRequestRef}
          cctvCamIndex={cctvCamIndex}
          fakeAlarmRequestRef={fakeAlarmRequestRef}
          onViewfinderZoomChange={handleViewfinderZoomChange}
          shutterRequestRef={shutterRequestRef}
          burstShutterRequestRef={burstShutterRequestRef}
          filmRemainingRef={filmRemainingRef}
          filmUnlimited={filmUnlimited}
          capturedPhotos={capturedPhotos}
          onConsumeFilm={handleConsumeFilm}
          onRefillFilm={handleRefillFilm}
          onViewfinderEval={setViewfinderEval}
          onPhotoCaptured={handlePhotoCaptured}
          onBurstProgressChange={setBurstProgress}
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
          onToggleViewfinder={handleToggleViewfinder}
          onToggleMap={toggleDungeonMap}
          onOpenMenu={handleOpenMenu}
          onStatsSync={handleStatsSync}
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

        {/* Idea #2 — Isolated High-Frequency Playing HUD Overlays (Salute, CCTV, Duel, Stamp, Radar, TouchControls) */}
        <LivePlayingOverlays
          status={gameState.status}
          isPaused={isPaused}
          isGameMenuOpen={isGameMenuOpen}
          isHowToPlayOpen={isHowToPlayOpen}
          isAlbumOpen={isAlbumOpen}
          hideHud={hideHud}
          simpleHud={simpleHud}
          showFirstGuide={showFirstGuide}
          showRadar={showRadar}
          edgeArrowOn={edgeArrowOn}
          damageFlash={damageFlash}
          showTouchControls={showTouchControls}
          viewfinderActive={viewfinderActive}
          cctvCamIndex={cctvCamIndex}
          stageCameraCount={currentStage.cameras.length}
          level={gameState.level}
          playMode={playMode}
          lang={lang}
          radioLine={radioLine}
          trophyToast={trophyToast}
          activeGadget={activeGadget}
          activeLetter={activeLetter}
          handItemMode={handItemMode}
          cameraPreset={cameraPreset}
          shoulderSide={shoulderSide}
          capturedPhotoCount={capturedPhotos.length}
          filmRemaining={filmRemaining}
          filmMax={FILM_MAX_PER_NIGHT}
          filmUnlimited={filmUnlimited}
          touchRef={touchRef}
          touchBtnSize={touchBtnSize}
          touchLayoutPreset={touchLayoutPreset}
          leftHanded={leftHanded}
          fixedStickMode={fixedStickMode}
          touchOpacity={touchOpacity}
          onSaluteTap={handleSaluteOrPose}
          onDuelTap={handleDuelTap}
          onOpenCctv={handleOpenCctv}
          onStepCctv={handleStepCctv}
          onCloseCctv={handleCloseCctv}
          onTriggerFakeAlarm={handleTriggerFakeAlarm}
          onSelectHotbar={selectHotbarSlot}
          onFlash={handleTriggerFlash}
          onRoll={handleTriggerRoll}
          onWhistle={handleTriggerWhistle}
          onPose={handleSaluteOrPose}
          onCycleCamera={cycleCamera}
          onSwapShoulder={handleSwapShoulder}
          onOpenGadgetPalette={handleOpenGadgetPalette}
          onCycleLetter={cycleLetter}
          onOpenPhotoGallery={handleOpenPhotoGallery}
          onToggleMap={toggleDungeonMap}
          onOpenCameraViewfinder={handleOpenCameraViewfinder}
          onOpenCameraBurst={handleOpenCameraBurst}
        />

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

        {/* v8.8 Unified Animated Interactive Tutorial & Sandbox Dojo Panel! (+ v9.1 Idea #7 S+ Challenge) */}
        {playMode === 'dojo' &&
          gameState.status === 'PLAYING' &&
          !isPaused &&
          !viewfinderActive &&
          !hideHud && (
            <AnimatedTutorialPanel
              lang={lang}
              photoCount={stagePhotos.length}
              bestPhotoScore={stagePhotos.reduce((m, p) => Math.max(m, p.score), 0)}
              showSandboxTools={showTelemetryHud}
              onToggleSandboxTools={() => {
                gameAudio.playCrispClick();
                setShowTelemetryHud((v) => {
                  const next = !v;
                  setShowVisionRays(next);
                  return next;
                });
              }}
              onResetTargets={handleResetDojoTargets}
              onOpenCamera={handleOpenCameraViewfinder}
              onExitDojo={quitToMenu}
            />
          )}

        {/* Sprint 0.2 Real-Time Frame Telemetry & Unified Sandbox Lab HUD */}
        {(showTelemetryHud || playMode === 'action_gym') &&
          gameState.status === 'PLAYING' &&
          !isPaused &&
          !hideHud && (
            <Suspense fallback={null}>
              <TelemetryHud
                lang={lang}
                isGymMode={playMode === 'action_gym' || playMode === 'dojo'}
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

        {/* v8.4 0.28s Crisp Radial Manga Speedline Impact Flash! */}
        {gameState.status === 'PLAYING' &&
          speedlineFlash &&
          !softFlashMode &&
          !isPaused &&
          !isGameMenuOpen && (
            <MangaSpeedlineFlash
              id={speedlineFlash.id}
              tone={speedlineFlash.tone}
            />
          )}

        {/* v8.5 Idea #2: Off-Screen Chaos Live CCTV "Field Wipe" PiP Toast */}
        {gameState.status === 'PLAYING' &&
          liveWipe &&
          !viewfinderActive &&
          !isPaused &&
          !isGameMenuOpen && <LiveWipePipToast event={liveWipe} />}

        {/* v8.4 Instant Glossy Polaroid / Cheki Fly-In right after snapping a [P] photo! */}
        {gameState.status === 'PLAYING' &&
          polaroidToast &&
          !viewfinderActive &&
          !isPaused &&
          !isGameMenuOpen && (
            <InstantPolaroidFlyIn photo={polaroidToast} lang={lang} />
          )}

        {/* v8.0 0.85s Persona/Manga Slanted "KIME-KOMA" Impact Cut-In Slash! */}
        {gameState.status === 'PLAYING' &&
          kimeKoma &&
          !isPaused &&
          !isGameMenuOpen && <KimeKomaSlashOverlay event={kimeKoma} />}

        {/* Steam Polish: Full-Width Dramatic Boss Appearance Alert Animation! */}
        {gameState.status === 'PLAYING' &&
          bossEntranceAlert &&
          !isPaused &&
          !isGameMenuOpen && (
            <BossAlertOverlay
              bossName={bossEntranceAlert.name}
              bossRoleTitle={bossEntranceAlert.roleTitle}
              variant="approach"
              lang={lang}
            />
          )}

        {/* Commercial Polish #3: Non-Blocking 1.5s Cinematic Night Intro Title Card (Jazz Entry!) */}
        {gameState.status === 'PLAYING' &&
          nightIntroCard &&
          !bossEntranceAlert &&
          !isPaused &&
          !isGameMenuOpen && (
            <div className="absolute top-16 inset-x-4 flex justify-center pointer-events-none z-30 select-none">
              <div
                style={{animation: 'prStampPop 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards'}}
                className="px-5 py-2 rounded-2xl bg-[#0d1021]/90 backdrop-blur-md border-2 border-amber-400/90 shadow-[0_14px_40px_rgba(0,0,0,0.75)] flex flex-col items-center text-center gap-0.5">
                <div className="flex items-center gap-2 text-[10px] font-mono font-black tracking-[0.18em] text-amber-300">
                  <span>{nightIntroCard.nightLabel}</span>
                  <span className="px-1.5 py-0.2 rounded bg-rose-600/90 text-white tracking-normal">
                    {nightIntroCard.moodLabel}
                  </span>
                </div>
                <div
                  className="text-base sm:text-lg font-black text-[#f6eedc] tracking-tight"
                  style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
                  {nightIntroCard.title}
                </div>
              </div>
            </div>
          )}

        {/* Launch Beat Ribbon (positioned off-center so player character is never blocked!) */}
        {gameState.status === 'PLAYING' && launchBeat && !nightIntroCard && !isGameMenuOpen && (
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

        {/* v8.6 Idea #10: Stage-Start 0.95s Telephoto Target Intro Pill (auto-dismisses or skips on any move!) */}
        {gameState.status === 'PLAYING' &&
          introTargetLabel &&
          !isPaused &&
          !viewfinderActive && (
            <div className="fixed inset-0 z-25 pointer-events-none select-none flex flex-col items-center justify-between py-14 px-4">
              <div className="px-4 py-1.5 rounded-full bg-slate-950/90 border-2 border-amber-300 text-amber-200 text-xs sm:text-sm font-black shadow-2xl tracking-wide animate-pulse">
                🎬 {introTargetLabel}
              </div>
              <div className="w-28 h-28 rounded-full border-2 border-amber-300/70 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-slate-200 text-[10px] font-bold">
                {lang === 'en' ? 'Move to skip intro' : '移動キーで即スキップ'}
              </span>
            </div>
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
              romanceFlash={romancePhotoFlash}
              photoCount={capturedPhotos.length}
              filmRemaining={filmRemaining}
              filmMax={FILM_MAX_PER_NIGHT}
              filmUnlimited={filmUnlimited}
              latestPhoto={latestCapturedPhoto}
              stagePhotos={stagePhotos}
              burstProgress={burstProgress}
              bulletTimePct={bulletTimePct}
              lensFilter={cameraLensFilter}
              onCycleLensFilter={cycleLensFilter}
              onSayCheese={triggerSayCheese}
              selfieMode={selfieMode}
              onToggleSelfie={toggleSelfieMode}
              selfiePose={selfiePose}
              onCycleSelfiePose={cycleSelfiePose}
              selfTimerSec={selfTimerSec}
              onStartSelfTimer={startViewfinderSelfTimer}
              goldenLensSec={goldenLensSec}
              photoStreak={photoStreak}
              cornerPeekActive={cornerPeekActive}
              peepholeActive={peepholeActive}
              breathSteady={breathSteady}
              castPhotographedCount={castPhotoProgress.done}
              castTotalCount={castPhotoProgress.total}
              bestStagePhotoScore={stagePhotos.reduce((m, p) => Math.max(m, p.score), 0)}
              isNewBestShot={isNewBestShot}
              usingTouch={showTouchControls}
              touchRef={touchRef}
              leftHanded={leftHanded}
              fixedStick={fixedStickMode}
              touchOpacity={touchOpacity}
              onChangeZoom={handleViewfinderZoomChange}
              onShutter={triggerViewfinderShutter}
              onBurstShutter={triggerBurstShutter}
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

      {/* v8.0 OPENING SCREEN — AUTHENTIC 4-CHANNEL WALL-CORNER CCTV ZAPPING + LEFT EDITORIAL NOIR MENU! */}
      {gameState.status === 'START' && !autoStartPending && (
        <>
          <OpeningCctvHud
            camIndex={showcaseCamIdx}
            glitching={showcaseGlitch}
            stageDisplayName={stageDisplayName}
            chosenStartStage={chosenStartStage}
            lang={lang}
          />
        <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center md:justify-start md:pl-7 lg:pl-12 p-3 bg-gradient-to-r from-[#080a16]/90 via-[#080a16]/45 to-transparent">
          <div
            data-playground-modal="true"
            className={`pointer-events-auto w-full max-w-md md:max-w-[405px] max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center md:items-stretch bg-[#0d1021]/88 backdrop-blur-md border-2 border-amber-400/75 rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5`}>
            {/* Top Editorial Masthead Strip */}
            <div className="w-full flex items-center justify-between gap-2 border-b border-amber-400/35 pb-1.5">
              <span className="px-2 py-0.5 rounded bg-gradient-to-r from-rose-600 to-amber-500 text-stone-950 text-[10px] font-black tracking-widest shadow">
                {lang === 'en' ? 'MILLENNIUM EDITION' : '令和バズ完全版'} • v10.0
              </span>
              <div className="flex items-center gap-1.5 text-[10px] font-black">
                <span className="text-amber-300">
                  💰{scoopBank.toLocaleString()}
                </span>
                <span className="text-pink-300">★{pressStars}</span>
                <button
                  type="button"
                  onMouseEnter={() => gameAudio.playHoverMicroTone()}
                  onClick={toggleLanguage}
                  className="px-2 py-0.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-amber-400/60 text-[#f6eedc] text-[10px] font-black transition-transform active:scale-95">
                  🌐 {lang === 'ja' ? 'EN' : '日本語'}
                </button>
              </div>
            </div>

            {/* Dramatic Newspaper Masthead Title */}
            <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
              <div className="text-[10px] font-black tracking-[0.2em] text-amber-300/90 uppercase [@media(max-height:450px)]:hidden">
                {lang === 'en'
                  ? '★ THE MIDNIGHT STEALTH TABLOID ★'
                  : '★ 深夜の潜入・恋文・特ダネ劇画アクション ★'}
              </div>
              <h1
                className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black text-[#f6eedc] tracking-tight drop-shadow-[0_4px_16px_rgba(245,158,11,0.45)] leading-tight"
                style={{fontFamily: TABLOID_TOKENS.fonts.headline}}>
                {t.gameTitle}
              </h1>
              <p className="text-amber-100/85 text-xs font-bold leading-snug line-clamp-2 [@media(max-height:450px)]:hidden">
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
                  {mutatorBadgeText && (
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-rose-400 text-stone-950">
                      {mutatorBadgeText}
                    </span>
                  )}
                </div>
              )}
              {playMode === 'story' &&
                difficulty === 'normal' &&
                !mirrorMode &&
                !nightmareMode &&
                challenges.length === 0 &&
                mutatorBadgeText && (
                  <div className="flex items-center justify-center gap-1 pt-0.5 text-[10px] font-black">
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-rose-400 text-stone-950">
                      {mutatorBadgeText}
                    </span>
                  </div>
                )}
            </div>

            {/* v8.6 Idea #8: 1-Click Quick Deploy (Auto-Remembers Progress & Shows Latest Unlocked Night!) */}
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onMouseEnter={() => gameAudio.playHoverMicroTone()}
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className={`w-full min-h-[54px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] ${TABLOID_TOKENS.buttons.primaryCta}`}>
                <Play size={20} />
                <span>
                  {playMode === 'story' && chosenStartStage > 1
                    ? lang === 'en'
                      ? `CONTINUE NIGHT ${chosenStartStage}`
                      : `第${chosenStartStage}夜へ即潜入!!`
                    : t.startBtn}
                </span>
                {playMode === 'story' && (
                  <span className="px-1.5 py-0.5 rounded bg-stone-950/20 text-xs font-mono">
                    N{chosenStartStage}
                  </span>
                )}
              </button>
              <button
                type="button"
                onMouseEnter={() => gameAudio.playHoverMicroTone()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setTitleDrawerOpen((v) => !v);
                }}
                className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.98] ${TABLOID_TOKENS.buttons.secondaryCta}`}>
                <span>🎛️</span>
                <span>
                  {lang === 'en'
                    ? `Stages, Daily & Custom Rules ${titleDrawerOpen ? '▲' : '▼'}`
                    : `ステージ・デイリー・カスタム夜 ${titleDrawerOpen ? '▲' : '▼'}`}
                </span>
              </button>
            </div>

            {/* Wave 3 #9: Compact 1-Tap Daily Scoop Challenge Strip (Hidden in tiny <=450px landscape!) */}
            <button
              type="button"
              onClick={startDailyChallengeRun}
              className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-950/90 via-rose-950/85 to-amber-950/90 hover:brightness-110 border border-amber-400/75 text-left flex items-center justify-between gap-2 shadow-lg [@media(max-height:450px)]:hidden">
              <div className="min-w-0">
                <div className="text-[10px] font-black text-amber-300 truncate">
                  📅{' '}
                  {lang === 'en'
                    ? `DAILY SCOOP (${dailyChallenge.dateKey}) • N${dailyChallenge.level}`
                    : `本日のデイリー特ダネ (${dailyChallenge.dateKey}) • 第${dailyChallenge.level}夜`}
                </div>
                <div className="text-[11px] font-black text-white truncate">
                  {lang === 'en'
                    ? dailyChallenge.codeNameEn
                    : dailyChallenge.codeNameJa}
                </div>
              </div>
              <span className="shrink-0 px-2 py-1 rounded-lg bg-amber-400 text-stone-950 text-[10px] font-black">
                ×{dailyChallenge.multiplier.toFixed(2)} ▶
              </span>
            </button>

            {/* Decluttered Steam-Style 3-Button Hub (Archive & Style / Guide / Collapsible Extras) */}
            <div className="w-full grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onMouseEnter={() => gameAudio.playHoverMicroTone()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setArchiveTab('album');
                  setIsAlbumOpen(true);
                }}
                className={`relative min-h-[44px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-sm leading-none">📚</span>
                <span className="text-[10px] truncate">
                  {lang === 'en' ? 'Archive & Style' : '図鑑・着せ替え'}
                </span>
                {hasClaimableSeason && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-300 animate-ping" />
                )}
              </button>
              <button
                type="button"
                onMouseEnter={() => gameAudio.playHoverMicroTone()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className={`min-h-[44px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-sm leading-none">❓</span>
                <span className="text-[10px] truncate">
                  {lang === 'en' ? 'How to Play' : '遊び方ガイド'}
                </span>
              </button>
              <button
                type="button"
                onMouseEnter={() => gameAudio.playHoverMicroTone()}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setTitleExtrasOpen((v) => !v);
                }}
                className={`relative min-h-[44px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 ${TABLOID_TOKENS.buttons.hubCard}`}>
                <span className="text-sm leading-none">✨</span>
                <span className="text-[10px] truncate">
                  {lang === 'en'
                    ? `Extras ${titleExtrasOpen ? '▲' : '▼'}`
                    : `おまけ ${titleExtrasOpen ? '▲' : '▼'}`}
                </span>
                {canClaimDaily && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-400 animate-ping" />
                )}
              </button>
            </div>

            {/* Expandable Extras Bar — v8.8 Unified 3-Button Row (Dojo + Gym Consolidated!) */}
            {titleExtrasOpen && (
              <div className="w-full grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsStudioOpen(true);
                  }}
                  className="min-h-[36px] px-1.5 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-sky-500/60 text-sky-200 text-[10px] font-black truncate">
                  📷 {lang === 'en' ? '3D Studio' : '3Dスタジオ'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsDailyOpen(true);
                  }}
                  className={`min-h-[36px] px-1.5 py-1 rounded-lg border text-[10px] font-black truncate ${
                    canClaimDaily
                      ? 'bg-amber-400 text-stone-950 border-white animate-pulse'
                      : 'bg-slate-900/90 text-amber-200 border-slate-700'
                  }`}>
                  📅 {lang === 'en' ? 'Stamps' : 'スタンプ'}
                </button>
                <button
                  type="button"
                  onClick={startDojo}
                  className="min-h-[36px] px-1.5 py-1 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-400/70 text-emerald-200 text-[10px] font-black truncate">
                  🎓 {lang === 'en' ? 'Tutorial Lab' : '道場＆検証'}
                </button>
              </div>
            )}

            {/* v9.6 Idea #9 + v9.7 Idea #7: Newspaper Empire Grade & Next-Rank Progress Bar! */}
            {(() => {
              const lifetimeCopies = Math.round(careerStats.totalScoopPts * 420);
              const tiers = [
                {min: 0, next: 400000, icon: '🗞️', ja: '町の瓦版', en: 'Street Pamphlet'},
                {min: 400000, next: 2000000, icon: '📰', ja: '深夜タブロイド', en: 'Midnight Tabloid'},
                {min: 2000000, next: 8000000, icon: '🏆', ja: '全国紙一面', en: 'National Daily'},
                {min: 8000000, next: 8000000, icon: '👑', ja: '世界報道王', en: 'Global Media King'},
              ];
              const tier =
                [...tiers].reverse().find((tr) => lifetimeCopies >= tr.min) ??
                tiers[0];
              const pct =
                tier.next > tier.min
                  ? Math.min(
                      100,
                      Math.round(
                        ((lifetimeCopies - tier.min) / (tier.next - tier.min)) * 100,
                      ),
                    )
                  : 100;
              return (
                <div className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950/82 border border-amber-400/50 space-y-1 text-[10px] font-black [@media(max-height:480px)]:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300 truncate">
                      {tier.icon} {lang === 'en' ? tier.en : tier.ja}
                    </span>
                    <div className="flex items-center gap-1.5 font-mono shrink-0">
                      <span className="text-amber-100">
                        {lifetimeCopies.toLocaleString()}
                        {lang === 'en' ? '' : '部'}
                      </span>
                      {bestSRankStreak > 0 && (
                        <span className="px-1.5 py-0.2 rounded bg-rose-600/90 text-amber-200">
                          🔥S×{bestSRankStreak}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-pink-400 to-rose-500 transition-[width] duration-300"
                      style={{width: `${Math.max(4, pct)}%`}}
                    />
                  </div>
                  {/* v10.0 Idea #8: Milestone Lifetime Trophy 1-Row Strip */}
                  <div className="flex items-center justify-between gap-1.5 pt-0.5 border-t border-slate-800/90 text-[9px] font-mono text-slate-300">
                    <span>
                      📸 {lang === 'en' ? 'SHOTS' : '総激写'}{' '}
                      {Math.max(careerStats.totalBestShots, capturedPhotos.length)}
                    </span>
                    <span className="text-amber-300">
                      👑 MIRACLE {capturedPhotos.filter((p) => p.isMiracle).length}
                    </span>
                    <span className="text-emerald-300">
                      🌍 {nightsClearedCount}/{TOTAL_LEVELS}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* v9.3 Idea #9: Pinned Best Scoop Polaroid Showcase Frame on Title Sidebar! */}
            {(() => {
              const pinned =
                capturedPhotos.find((p) => p.pinnedTitle) ??
                capturedPhotos.find((p) => p.favorite) ??
                null;
              if (!pinned) return null;
              return (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsPhotoGalleryOpen(true);
                  }}
                  className="w-full p-1.5 rounded-xl bg-[#fdfaf3] text-stone-950 border-2 border-amber-400/90 shadow-lg flex items-center gap-2.5 text-left hover:scale-[1.01] transition-transform [@media(max-height:520px)]:hidden">
                  <img
                    src={pinned.dataUrl}
                    alt={pinned.headline}
                    className="w-16 h-12 rounded object-cover border border-stone-800 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] font-black text-rose-700 flex items-center justify-between gap-1">
                      <span>
                        📌 {lang === 'en' ? 'EDITOR’S PICK' : '編集部イチオシ額縁'}
                      </span>
                      <span className="px-1 rounded bg-stone-900 text-amber-300 font-mono">
                        {pinned.rank} +{pinned.score}pt
                      </span>
                    </div>
                    <div className="text-[10px] font-extrabold text-stone-800 truncate">
                      {pinned.headline}
                    </div>
                  </div>
                </button>
              );
            })()}

          </div>
        </div>

        {/* v8.1 Zero-Scroll Wide 2-Column Stage & Custom Rules Modal (replaces tall narrow web-form drawer!) */}
        {titleDrawerOpen && (
          <MenuOverlay
            tone="neutral"
            zIndex={45}
            maxWidthClass="max-w-4xl"
            onBackdropClick={() => setTitleDrawerOpen(false)}>
            <div className="w-full max-h-[calc(100dvh-16px)] overflow-y-auto bg-[#0f1326] border-2 border-amber-400/90 rounded-2xl p-4 gap-3 flex flex-col shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-amber-400/30 pb-1.5">
                <h2 className="text-sm sm:text-base font-black text-amber-300">
                  🎛️{' '}
                  {lang === 'en'
                    ? 'Stage, Mode & Custom Night Setup'
                    : 'ステージ・モード・カスタム夜設定'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setTitleDrawerOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-200">
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* LEFT COLUMN: 20-Night Stage Grid + Game Modes */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-black text-amber-200">
                    <span>{t.stageSelectLabel}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setStagePage(0);
                        }}
                        className={`px-2 py-0.5 rounded border text-[9px] font-black ${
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
                        className={`px-2 py-0.5 rounded border text-[9px] font-black ${
                          stagePage === 1
                            ? 'bg-amber-400 text-stone-950 border-white'
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                        }`}>
                        EX11–20
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {STAGES.slice(stagePage * 10, stagePage * 10 + 10).map((st) => {
                      const unlocked =
                        playMode !== 'story' || st.level <= maxUnlockedStage;
                      const active = chosenStartStage === st.level;
                      const rec = stageRecords[st.level];
                      return (
                        <button
                          key={st.level}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setChosenStartStage(st.level);
                            setGameState((prev) =>
                              prev.status === 'START' ? {...prev, level: st.level} : prev,
                            );
                          }}
                          className={`min-h-[38px] py-1 px-0.5 rounded-lg border text-[10px] font-black flex flex-col items-center justify-center leading-tight ${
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
                        </button>
                      );
                    })}
                  </div>

                  {/* Clean 2x4 Mode Selector Grid */}
                  <div className="text-[10px] font-black text-sky-300 pt-1">
                    {lang === 'en' ? '🎮 Play Mode' : '🎮 プレイモード'}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['story', t.modeStory, 'bg-pink-500 text-slate-950 border-pink-200'],
                        ['free_chaos', t.modeFree, 'bg-cyan-400 text-slate-950 border-white'],
                        ['boss_rush', t.modeBossRush, 'bg-gradient-to-r from-rose-500 to-orange-400 text-stone-950 border-white'],
                        ['infinite_dungeon', t.modeInfinite, 'bg-gradient-to-r from-fuchsia-500 to-cyan-400 text-stone-950 border-white'],
                        ['sprint_60', t.modeSprint60, 'bg-sky-400 text-stone-950 border-white'],
                        ['tag_60', t.modeTag60, 'bg-red-500 text-white border-amber-300'],
                        ['paparazzi_safari', t.modeSafari, 'bg-teal-300 text-stone-950 border-white'],
                        ['puzzle_stealth', `${t.modePuzzle} (${clearedPuzzles.length}/5)`, 'bg-emerald-400 text-stone-950 border-white'],
                      ] as const
                    ).map(([mId, mLbl, actCls]) => (
                      <button
                        key={mId}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setPlayMode(mId);
                        }}
                        className={`min-h-[32px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                          playMode === mId
                            ? actCls
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                        }`}>
                        {mLbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* RIGHT COLUMN: Difficulty + 4 Custom Night Mutators + Compact Extras */}
                <div className="space-y-2">
                  <div className="text-[10px] font-black text-amber-200">
                    {lang === 'en' ? '🔥 Difficulty' : '🔥 難易度'}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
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
                        className={`min-h-[34px] py-1 px-1 rounded-lg border text-[10px] font-black ${
                          difficulty === dId
                            ? activeCls
                            : 'bg-slate-800 text-slate-300 border-slate-600'
                        }`}>
                        {dLbl}
                      </button>
                    ))}
                  </div>

                  {/* Custom Night Mutators (Live Multiplier!) */}
                  <div className="flex items-center justify-between text-[10px] font-black text-rose-200 pt-0.5">
                    <span>
                      🎛️ {lang === 'en' ? 'Custom Night Rules' : 'カスタム夜ルール'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-stone-950 font-mono text-[9px]">
                      ×{mutatorMult.toFixed(2)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {CUSTOM_MUTATORS.map((mut) => {
                      const on = activeMutators.includes(mut.id);
                      return (
                        <button
                          key={mut.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setActiveMutators((prev) =>
                              prev.includes(mut.id)
                                ? prev.filter((x) => x !== mut.id)
                                : [...prev, mut.id],
                            );
                          }}
                          className={`p-1.5 rounded-lg border text-left transition-all ${
                            on
                              ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-stone-950 border-white shadow'
                              : 'bg-slate-800/90 text-slate-200 border-slate-600 hover:bg-slate-700'
                          }`}>
                          <div className="text-[10px] font-black truncate">
                            {mut.icon} {lang === 'en' ? mut.labelEn : mut.labelJa}
                          </div>
                          <div className="text-[9px] opacity-85 truncate">
                            {lang === 'en' ? mut.descEn : mut.descJa}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact Utility Row: Mirror / Dark / Fortune + Sound & Passport */}
                  <div className="grid grid-cols-3 gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setMirrorMode((v) => !v);
                      }}
                      className={`min-h-[32px] px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        mirrorMode
                          ? 'bg-fuchsia-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-fuchsia-200 border-slate-600'
                      }`}>
                      🪞 {lang === 'en' ? 'Mirror' : 'ミラー'} {mirrorMode ? 'ON' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setNightmareMode((v) => !v);
                      }}
                      className={`min-h-[32px] px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        nightmareMode
                          ? 'bg-amber-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-amber-200 border-slate-600'
                      }`}>
                      🔦 {lang === 'en' ? 'Dark' : '超暗闇'} {nightmareMode ? 'ON' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsSoundTestOpen(true);
                      }}
                      className="min-h-[32px] px-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/60 text-cyan-200 text-[10px] font-black truncate">
                      🎵 {lang === 'en' ? 'Sound' : '音箱SE'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <input
                      id="reporter-pen-name"
                      name="penName"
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
                      id="newspaper-title"
                      name="paperName"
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
              </div>

              {/* Pinned Bottom Action Row */}
              <div className="flex items-center gap-2 pt-1 border-t border-amber-400/25">
                <button
                  type="button"
                  onClick={() => {
                    setTitleDrawerOpen(false);
                    initGame();
                  }}
                  className={`flex-1 min-h-[44px] rounded-xl font-black text-sm flex items-center justify-center gap-2 ${TABLOID_TOKENS.buttons.primaryCta}`}>
                  <Play size={16} />
                  <span>
                    {t.startBtn} {playMode === 'story' ? `(N${chosenStartStage})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsPassportOpen(true);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-sky-500/60 text-sky-200 text-xs font-black">
                  🌍 {nightsClearedCount}/20
                </button>
              </div>
            </div>
          </MenuOverlay>
        )}
        </>
      )}

      {/* CLEAN 3-TAB GAME MENU / PAUSE OVERLAY (Resume always on top, full settings accessible in SP Landscape!) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          maxWidthClass={pauseTab === 'settings' ? 'max-w-3xl' : 'max-w-md'}
          onBackdropClick={() => setIsGameMenuOpen(false)}>
          <div
            className="w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#181a2f] border-2 border-amber-400/80 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2 shadow-2xl">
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
              </div>
            )}

            {/* v8.1 Zero-Scroll 2-Column Clean Settings Tab (Audio + Display | Touch + Gamepad + Tools) */}
            {pauseTab === 'settings' && (
              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-2.5 bg-slate-900/85 border border-slate-700 rounded-xl p-2.5">
                {/* LEFT COLUMN: Audio Mixer + Core Display */}
                <div className="space-y-2">
                  <div className="text-[10px] font-black text-amber-300 border-b border-slate-700 pb-0.5">
                    {lang === 'en' ? '🔊 AUDIO MIXER' : '🔊 音響・ボリューム'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-slate-200">
                    <label className="flex flex-col gap-0.5">
                      <span className="truncate">🎵 {bgmVolume}%</span>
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
                      <span className="truncate">🔊 {sfxVolume}%</span>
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
                      <span className="truncate">🌧️ {ambientVolume}%</span>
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

                  <div className="text-[10px] font-black text-sky-300 border-b border-slate-700 pb-0.5 pt-0.5">
                    {lang === 'en' ? '👁️ DISPLAY & COMFORT' : '👁️ 表示・快適設定'}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setShowRadar((v) => !v);
                      }}
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        showRadar
                          ? 'bg-emerald-900/80 border-emerald-400 text-emerald-100'
                          : 'bg-slate-800 border-slate-600 text-slate-400'
                      }`}>
                      🗺️ {t.optRadar} {showRadar ? 'ON' : 'OFF'}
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
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        lowGraphicsMode
                          ? 'bg-cyan-500 text-stone-950 border-white'
                          : 'bg-slate-800 border-slate-600 text-slate-300'
                      }`}>
                      ⚡ {t.optLowGfx} {lowGraphicsMode ? 'ON' : 'OFF'}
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
                      className="min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate bg-slate-800 text-amber-200 border-slate-600">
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
                        setColorblindMode((v) => {
                          const next = !v;
                          saveColorblindMode(next);
                          return next;
                        });
                      }}
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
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
                        setSoftFlashMode((v) => {
                          const next = !v;
                          saveSoftFlashMode(next);
                          return next;
                        });
                      }}
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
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
                        setShowFps((v) => !v);
                      }}
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        showFps
                          ? 'bg-cyan-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      {t.optShowFps} {showFps ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                {/* RIGHT COLUMN: Touch Layout, Gamepad Status & Quick Tools */}
                <div className="space-y-2">
                  <div className="text-[10px] font-black text-pink-300 border-b border-slate-700 pb-0.5 flex items-center justify-between gap-2">
                    <span>{lang === 'en' ? '📱 TOUCH & GAMEPAD' : '📱 タッチ＆パッド'}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[9px] font-mono ${
                        gamepadName
                          ? 'bg-emerald-500/30 border border-emerald-400 text-emerald-200'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                      🎮 {gamepadName ? (lang === 'en' ? 'CONNECTED' : '接続中') : 'Auto'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 text-[10px] font-black text-slate-200">
                    <span className="shrink-0">📐 {lang === 'en' ? 'Layout' : '配置'}</span>
                    <div className="grid grid-cols-3 gap-1 flex-1">
                      {(
                        [
                          ['standard', lang === 'en' ? 'Std' : '標準'],
                          ['onehand', lang === 'en' ? '1-Hand' : '片手'],
                          ['tablet', lang === 'en' ? 'Tablet' : '大画面'],
                        ] as const
                      ).map(([lp, lbl]) => (
                        <button
                          key={lp}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setTouchLayoutPreset(lp);
                            saveUserPrefs({touchLayoutPreset: lp});
                          }}
                          className={`min-h-[32px] py-1 rounded-lg border text-[10px] font-black ${
                            touchLayoutPreset === lp
                              ? 'bg-amber-400 text-stone-950 border-white'
                              : 'bg-slate-800 text-slate-300 border-slate-600'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                    </div>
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
                          className={`min-h-[32px] py-1 rounded-lg border text-[10px] font-black ${
                            touchBtnSize === sz
                              ? 'bg-pink-500 text-stone-950 border-white'
                              : 'bg-slate-800 text-slate-300 border-slate-600'
                          }`}>
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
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
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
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
                      className={`min-h-[34px] py-1 px-1.5 rounded-lg border text-[10px] font-black truncate ${
                        fixedStickMode
                          ? 'bg-amber-400 text-stone-950 border-white'
                          : 'bg-slate-800 text-slate-300 border-slate-600'
                      }`}>
                      🕹️ {t.optFixedStick} {fixedStickMode ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsCheatSheetOpen(true);
                      }}
                      className="min-h-[34px] py-1 px-1 rounded-lg bg-indigo-900/90 hover:bg-indigo-800 border border-indigo-400 text-indigo-100 text-[10px] font-black truncate">
                      {t.cheatSheetBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsSoundTestOpen(true);
                      }}
                      className="min-h-[34px] py-1 px-1 rounded-lg bg-cyan-900/90 hover:bg-cyan-800 border border-cyan-400 text-cyan-100 text-[10px] font-black truncate">
                      {t.soundTestBtn}
                    </button>
                    <button
                      type="button"
                      onClick={startDojo}
                      className="min-h-[34px] py-1 px-1 rounded-lg bg-emerald-900/90 hover:bg-emerald-800 border border-emerald-400 text-emerald-100 text-[10px] font-black truncate">
                      🎓 {lang === 'en' ? 'Tutorial Lab' : '道場＆検証'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Floor Radar + Missing Hints + Live 3x3 Scoop Bingo */}
            {pauseTab === 'info' && (
              <div className="w-full space-y-2">
                <LivePauseRadarInfo
                  lang={lang}
                  stageDisplayName={stageDisplayName}
                />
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

      {/* v8.5 REDESIGNED WIDE 2-COLUMN HOW-TO-PLAY GUIDE (Puts [P] 3D Photo Shooting #1 Front & Center!) */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          maxWidthClass="max-w-3xl"
          onBackdropClick={() => setIsHowToPlayOpen(false)}>
          <div className="w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#101326] border-2 border-amber-400/90 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-amber-400/30 pb-2">
              <h2 className="text-lg sm:text-xl font-black text-amber-300">
                🗞️ {lang === 'en' ? 'HOW TO DOMINATE THE FRONT PAGE' : '朝刊一面を独占する 4大アクション遊び方'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black text-slate-200">
                ✕
              </button>
            </div>

            {/* ★ HERO #1 FEATURE: [P] 3D OPTICAL CAMERA SHOOTING (BULLET-TIME SLOW-MO + 3-SHOT COMIC!) */}
            <div className="p-3 rounded-xl bg-gradient-to-r from-rose-950/95 via-fuchsia-950/90 to-amber-950/90 border-2 border-amber-300 shadow-lg space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm sm:text-base font-black text-amber-200">
                  📸{' '}
                  {lang === 'en'
                    ? '★ MOST IMPORTANT: [P] / [X] 3D OPTICAL CAMERA SHOOTING!!'
                    : '★ 最重要アクション：[P]（スマホ[X]）3Dカメラ生激写!!'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-stone-950 text-[10px] font-black">
                  ⏳ {lang === 'en' ? 'BULLET-TIME SLOW-MO!' : '構えるとスローモ発動!'}
                </span>
              </div>
              <p className="text-xs text-amber-50/95 font-bold leading-relaxed">
                {lang === 'en'
                  ? 'Press [P] (or Pad [RT] / Touch [X]) for 0.28x Slow-Mo! Lock onto FRONT FACES (👁️+160pt), UR/SSR VIPs, NEW subjects (+120pt), Turn-Look Combos (+150pt after Love/Whistle!), or Under-Table Low Angles (+90pt). Press [Space] to snap or [B] for a 3-Shot Comic Strip!'
                  : '[P]（パッド[RT]／スマホ[X]）で0.28倍スロー照準！正面顔ロック（👁️+160pt）・UR/SSRレア度・初激写NEW(+120pt)・恋文/口笛直後の振り向き目線(+150pt)・机下ローアングル(+90pt)を狙って[Space]で生激写、[B]で3連写劇画を撮ろう！'}
              </p>
            </div>

            {/* 3 Core Companion Pillars in a Clean 3-Column Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-slate-100">
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-pink-400/70 space-y-1">
                <div className="font-black text-pink-300 text-sm">
                  💌 {lang === 'en' ? '[E] Love Snipe → Domino' : '[E] 遠距離恋文スナイプ'}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {lang === 'en'
                    ? 'Pink aim arc locks on up to 7.4m — or bounce a Love Letter off walls (+120pt Trick Shot!) to charm guards in blind spots & spark 2x SNS Viral Fever!'
                    : '7.4m先まで放物線ガイドで狙い撃ち＆壁反射バウンド恋文(+120pt!)で死角の看守も攻略！愛の突撃→密会＆修羅場連鎖→SNS2倍フィーバー爆発！'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-amber-400/70 space-y-1">
                <div className="font-black text-amber-300 text-sm">
                  🎳 {lang === 'en' ? '[Space] Ambush & Tricks' : '[Space] 不意打ち＆2F罠'}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {lang === 'en'
                    ? 'Back-ambush guards to send them spinning into peers (Guard Bowling!), stash KO bodies in Lockers, or drop 2F Hanging Signs & ride Ziplines!'
                    : '背後KOで看守をスピン吹っ飛ばし（看守ボウリング!）、気絶看守はロッカーへ隠蔽。2Fキャットウォークから吊り看板落とし＆ジップライン滑走も可能！'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900/95 border border-sky-400/70 space-y-1">
                <div className="font-black text-sky-300 text-sm">
                  🥷 {lang === 'en' ? '[Shift][V][1–4] Stealth' : '[Shift][V][1〜4] 潜行＆蹴破り'}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">
                  {lang === 'en'
                    ? 'Walk into tables/ducts to auto-crawl, sprint+[Shift] to power-slide under, or [V] to Vault OVER & bash doors! [F] zaps puddles & pops CO2 extinguishers!'
                    : '机へ歩くと自動潜行、ダッシュ中[Shift]で低空スライディング潜り込み、[V]で上を飛び越え＆扉蹴破り！[F]閃光は水たまり感電＆消火器CO2煙幕と連鎖！'}
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 hover:brightness-110 text-stone-950 font-black text-base shadow-lg">
              📸 {lang === 'en' ? 'GOT IT — LET’S SHOOT SOME SCOOPS!' : '理解した！朝刊スクープを撮りに行く！'}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* v8.3 WIDE DESIGNER-GRADE ARCHIVE, 3D FITTING ROOM, ILLUSTRATED ENCYCLOPEDIA, BLACK MARKET & LUXURY TROPHIES! */}
      {isAlbumOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          maxWidthClass="max-w-5xl"
          onBackdropClick={() => {
            setConfirmResetStep(false);
            setIsAlbumOpen(false);
          }}>
          <div className="w-full h-[min(92dvh,800px)] max-h-[calc(100dvh-16px)] overflow-hidden flex flex-col items-stretch bg-[#101223] border-2 border-amber-400/90 rounded-2xl p-3.5 sm:p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-2xl">
            {/* Compact Header + Close Button right at top */}
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-amber-400/25 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base sm:text-xl font-black text-amber-300 truncate">
                  {t.albumTitle}
                </h2>
                <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-pink-500/25 border border-pink-400 text-pink-200 text-[11px] font-black">
                  📸 {albumCount}/{albumTotal} (✨{foilCards.length})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline px-2 py-0.5 rounded-lg bg-slate-900 border border-amber-400/50 text-amber-300 text-[11px] font-mono font-black">
                  💰{scoopBank.toLocaleString()} • ★{pressStars}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setConfirmResetStep(false);
                    setIsAlbumOpen(false);
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs shadow">
                  ✕ {t.closeBtn}
                </button>
              </div>
            </div>

            {/* Clean Single-Row Desktop / 4x2 Mobile Archive Navigation Tabs */}
            <div className="shrink-0 grid grid-cols-4 md:grid-cols-8 gap-1">
              {(
                [
                  ['album', t.tabAlbum, 'bg-pink-500 text-stone-950 border-pink-200'],
                  ['style', lang === 'en' ? '👗 3D Style' : '👗 3D着せ替え', 'bg-violet-400 text-stone-950 border-violet-100'],
                  ['cast', t.tabCast, 'bg-rose-400 text-stone-950 border-rose-100'],
                  ['shelf', t.tabShelf, 'bg-sky-400 text-stone-950 border-sky-100'],
                  ['shop', lang === 'en' ? '🕶️ Black Mkt' : '🕶️ 裏闇市', 'bg-amber-400 text-stone-950 border-yellow-100'],
                  ['trophies', t.tabTrophies, 'bg-gradient-to-r from-amber-300 to-yellow-500 text-stone-950 border-white'],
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
                  className={`min-h-[34px] [@media(max-height:450px)]:min-h-[28px] py-1 px-1 rounded-lg border text-[10px] sm:text-[11px] font-black transition-all truncate ${
                    archiveTab === tabKey
                      ? activeCls
                      : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border-slate-600'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {/* TAB 1: WIDE 2-COLUMN ILLUSTRATED SCOOP ENCYCLOPEDIA */}
            {archiveTab === 'album' && (
              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden">
                {/* LEFT 5 COLS: Pinned High-Res Artwork Preview + Search & Filters */}
                <div className="md:col-span-5 flex flex-col gap-2 overflow-y-auto pr-0.5">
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
                          className={`px-2.5 py-1 rounded-full border text-[10px] font-black shadow-lg ${
                            albumArtPreview
                              ? 'bg-pink-400 text-stone-950 border-white'
                              : 'bg-stone-950/90 hover:bg-pink-400 hover:text-stone-950 border-pink-300 text-pink-200'
                          }`}>
                          {albumArtPreview
                            ? lang === 'en'
                              ? '🔒 Hide'
                              : '🔒 戻す'
                            : lang === 'en'
                              ? '👁️ Preview'
                              : '👁️ 試覧'}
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
                          className="px-2.5 py-1 rounded-full bg-stone-950/90 hover:bg-amber-400 hover:text-stone-950 border border-amber-300 text-amber-200 text-[10px] font-black shadow-lg">
                          {t.posterBtn}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[9px] font-black">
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
                    <input
                      id="album-search-query"
                      name="albumSearch"
                      type="text"
                      value={albumSearch}
                      onChange={(e) => setAlbumSearch(e.target.value)}
                      placeholder={t.albumSearchPlaceholder}
                      className="flex-1 min-w-[110px] px-2 py-1 rounded-lg bg-slate-950 border border-slate-600 text-white text-[10px] font-bold select-text"
                    />
                  </div>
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

                {/* RIGHT 7 COLS: Visual Illustrated 60-Card Collector Gallery! */}
                <div className="md:col-span-7 min-h-0 overflow-y-auto overscroll-contain pr-1">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pb-1">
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
                          className={`p-1.5 rounded-xl border-2 text-left transition-all flex flex-col gap-1 bg-slate-900/95 hover:brightness-110 ${
                            isSelected
                              ? `${rStyle.border} ring-2 ring-amber-300 shadow-lg`
                              : isFoil
                                ? 'border-yellow-400/85'
                                : isUnlocked || albumArtPreview
                                  ? 'border-slate-600'
                                  : 'border-slate-800 bg-slate-950/90'
                          }`}>
                          <ScoopCardArtThumb
                            cardId={card.id}
                            rarity={card.rarity}
                            bgA={cov.bgA}
                            bgB={cov.bgB}
                            accent={cov.accent}
                            unlocked={isUnlocked || albumArtPreview}
                            foil={isFoil}
                          />
                          <div className="flex items-center justify-between gap-1 px-0.5">
                            <span
                              className={`px-1.5 py-0 rounded text-[9px] font-black border ${rStyle.badgeBg}`}>
                              {card.rarity}
                            </span>
                            <span className="text-[10px]">
                              {isFoil ? '✨' : isUnlocked ? '📸' : '🔒'}
                            </span>
                          </div>
                          <div className="text-[10px] font-black text-slate-100 truncate px-0.5">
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

            {/* TAB 2: WIDE 2-COLUMN LIVE 3D FITTING ROOM & DRESS-UP BOUTIQUE! */}
            {archiveTab === 'style' && (
              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3 overflow-hidden">
                {/* LEFT 5 COLS: Live Rotatable 3D Character Fitting-Room Preview! */}
                <div className="md:col-span-5 flex flex-col min-h-0">
                  <Suspense
                    fallback={
                      <div className="w-full h-64 md:flex-1 rounded-2xl bg-slate-950 border-2 border-pink-400/60 flex items-center justify-center text-pink-200 text-xs font-black animate-pulse">
                        👗 Loading 3D Fitting Room...
                      </div>
                    }>
                    <Wardrobe3DPreview
                      outfit={selectedOutfit}
                      palette={selectedPalette}
                      loadout={accessoryLoadout}
                      bodyType={playerBodyType}
                      cosplay={playerCosplay}
                      starterDisguise={starterDisguise}
                      lang={lang}
                    />
                  </Suspense>
                </div>

                {/* RIGHT 7 COLS: Clean 4-Subtab Wardrobe Customizer (Zero Endless Scroll!) */}
                <div className="md:col-span-7 flex flex-col gap-2 min-h-0 overflow-hidden">
                  <div className="shrink-0 grid grid-cols-4 gap-1">
                    {(
                      [
                        ['outfits', lang === 'en' ? '🧥 Outfits' : '🧥 衣装＆変装'],
                        ['body', lang === 'en' ? '✨ Body/Cos' : '✨ 体型・コス'],
                        ['acc', lang === 'en' ? '👑 3D Gear' : '👑 3Dアクセ'],
                        ['colors', lang === 'en' ? '🎨 Colors' : '🎨 カラー'],
                      ] as const
                    ).map(([sk, sl]) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setStyleSubTab(sk);
                        }}
                        className={`min-h-[34px] px-1.5 py-1 rounded-xl border text-[11px] font-black truncate ${
                          styleSubTab === sk
                            ? 'bg-pink-400 text-stone-950 border-white shadow'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                        }`}>
                        {sl}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 space-y-2.5">
                    {styleSubTab === 'outfits' && (
                      <>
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
                                className={`min-h-[60px] p-2 rounded-xl border-2 text-left transition-all flex flex-col gap-0.5 ${
                                  equipped
                                    ? 'border-amber-300 bg-amber-500/20 shadow-lg'
                                    : unlocked
                                      ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                                      : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                                }`}>
                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="w-4 h-4 rounded-full border border-white/70 shrink-0"
                                    style={{backgroundColor: out.clothesColor}}
                                  />
                                  <span className="text-[10px] font-black text-amber-300">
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
                        <div className="border-t border-slate-700 pt-2 space-y-1.5">
                          <div className="text-xs font-black text-emerald-300">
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
                                  className={`min-h-[46px] p-1.5 rounded-xl border text-left text-[10px] font-black ${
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
                      </>
                    )}

                    {styleSubTab === 'body' && (
                      <div className="space-y-3">
                        <div className="space-y-1.5">
                          <div className="text-xs font-black text-amber-200">
                            {lang === 'en' ? '🧍 Character Body Silhouette' : '🧍 キャラクター体型モデル'}
                          </div>
                          <div className="grid grid-cols-3 gap-2">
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
                                className={`min-h-[44px] px-2 py-2 rounded-xl border-2 text-xs font-black ${
                                  playerBodyType === bt
                                    ? 'bg-pink-400 text-stone-950 border-white shadow-lg'
                                    : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                                }`}>
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <div className="text-xs font-black text-pink-200">
                            {lang === 'en'
                              ? '✨ Rare Stage & Gala Cosplay'
                              : '✨ レアコスプレ衣装（3D即時反映！）'}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {(
                              [
                                ['none', lang === 'en' ? '👔 Normal Outfit' : '👔 通常衣装'],
                                ['starlight_leotard', lang === 'en' ? '🌟 Ballet Leotard' : '🌟 ステージレオタード'],
                                ['idol_stage', lang === 'en' ? '🎤 Idol Stage Dress' : '🎤 アイドル衣装'],
                                ['phantom_gala', lang === 'en' ? '🌹 Gala Velvet Dress' : '🌹 夜会ベルベット'],
                              ] as const
                            ).map(([cid, clbl]) => (
                              <button
                                key={cid}
                                type="button"
                                onClick={() => {
                                  gameAudio.playLevelUpStinger();
                                  setPlayerCosplay(cid);
                                }}
                                className={`min-h-[44px] px-3 py-2 rounded-xl border-2 text-xs font-black truncate ${
                                  playerCosplay === cid
                                    ? 'bg-gradient-to-r from-pink-400 to-amber-300 text-stone-950 border-white shadow-lg'
                                    : 'bg-slate-900 text-pink-100 border-pink-500/50 hover:bg-slate-800'
                                }`}>
                                {clbl}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {styleSubTab === 'acc' && (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-black text-pink-200">
                          <span>{lang === 'en' ? '4-Slot 3D Accessories' : '4枠同時装備 3Dアクセ'}</span>
                          <div className="flex gap-1 text-[10px]">
                            {(['head', 'face', 'back', 'buddy'] as const).map((sl) => {
                              const eq = ACCESSORIES.find((a) => a.id === accessoryLoadout[sl]);
                              const slLbl =
                                sl === 'head'
                                  ? lang === 'en' ? 'Head' : '頭'
                                  : sl === 'face'
                                    ? lang === 'en' ? 'Face' : '顔'
                                    : sl === 'back'
                                      ? lang === 'en' ? 'Back' : '背'
                                      : lang === 'en' ? 'Pet' : '相棒';
                              return (
                                <span
                                  key={sl}
                                  className="px-2 py-0.5 rounded bg-slate-900 border border-pink-400/60 text-amber-200">
                                  {slLbl}:{eq && eq.id !== 'none' ? eq.icon : '—'}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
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
                                className={`min-h-[50px] p-2 rounded-xl border-2 text-left transition-all flex flex-col gap-0.5 ${
                                  equipped
                                    ? 'border-pink-300 bg-pink-500/25 shadow'
                                    : owned
                                      ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                                      : canBuy
                                        ? 'border-amber-400 bg-amber-950/50 hover:bg-amber-900/60'
                                        : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                                }`}>
                                <div className="flex items-center justify-between text-xs font-black">
                                  <span>{acc.icon}</span>
                                  <span className="text-[10px] text-amber-300">
                                    {equipped ? t.equippedTag : owned ? t.equipBtn : `${acc.starCost}★`}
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
                    )}

                    {styleSubTab === 'colors' && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                              className={`min-h-[56px] p-2 rounded-xl border-2 text-left transition-all flex flex-col gap-1 ${
                                equipped
                                  ? 'border-sky-300 bg-sky-500/20 shadow'
                                  : owned
                                    ? 'border-slate-700 bg-slate-900 hover:bg-slate-800'
                                    : canBuy
                                      ? 'border-amber-400 bg-amber-950/50 hover:bg-amber-900/60'
                                      : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                              }`}>
                              <div className="flex items-center justify-between text-[10px] font-black">
                                <span
                                  className="w-8 h-4 rounded-full border border-white/80 shadow"
                                  style={{
                                    background: `linear-gradient(135deg, ${pal.clothesColor} 50%, ${pal.pantsColor} 50%)`,
                                  }}
                                />
                                <span className="text-amber-300">
                                  {equipped ? t.equippedTag : owned ? t.equipBtn : `${pal.starCost}★`}
                                </span>
                              </div>
                              <div className="text-[11px] font-extrabold text-white truncate">
                                {lang === 'en' ? pal.nameEn : pal.nameJa}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Scrollable Body for Cast / Shelf / Shop / Trophies / Endings / Stats */}
            {archiveTab !== 'album' && archiveTab !== 'style' && (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">

            {/* TAB 3: ILLUSTRATED PRISON MUGSHOT CAST ENCYCLOPEDIA (2-Column Grid!) */}
            {archiveTab === 'cast' && (
              <div className="space-y-2.5">
                <div className="p-2.5 rounded-xl bg-gradient-to-r from-pink-950/90 to-amber-950/90 border border-pink-400/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-pink-200 truncate">
                    {t.partnerBuffHint}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playVictoryFanfare();
                        unlockCard('grand_cast_parade', true);
                        setIsCastParadeOpen(true);
                      }}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-gradient-to-r from-amber-400 to-pink-400 text-stone-950 font-black text-[10px] shadow">
                      {lang === 'en' ? '🎊 Parade' : '🎊 全員パレード'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playVictoryFanfare();
                        unlockCard('midnight_credits_roll', true);
                        setIsCreditsOpen(true);
                      }}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-gradient-to-r from-indigo-400 to-cyan-300 text-stone-950 font-black text-[10px] shadow">
                      {lang === 'en' ? '🎬 Credits' : '🎬 エンドロール'}
                    </button>
                  </div>
                </div>
                {activeCastQuote && (
                  <div className="p-2 rounded-xl bg-amber-950/85 border border-amber-300 text-amber-100 text-xs font-black text-center">
                    {activeCastQuote}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {CAST_PROFILES.map((ch) => {
                    const hearts = affinityMap[ch.key] ?? 0;
                    const isPartner = selectedPartner === ch.key;
                    const met = castMetrics[ch.key];
                    const quoteText =
                      lang === 'en'
                        ? ch.quoteEn || `"See you on tomorrow’s front page, partner!"`
                        : ch.quoteJa || '「明日の朝刊一面、絶対飾ってみせようぜ！」';
                    return (
                      <div
                        key={ch.key}
                        className={`p-2.5 rounded-xl border-2 flex items-start gap-2.5 ${
                          isPartner
                            ? 'bg-pink-950/45 border-pink-400 shadow-lg'
                            : 'bg-slate-900/95 border-slate-700'
                        }`}>
                        <CastMugshotPortrait profile={ch} />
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
                          <div className="text-[10px] font-bold text-slate-300 line-clamp-2">
                            {lang === 'en' ? ch.traitEn : ch.traitJa}
                          </div>
                          <div className="text-[10px] text-pink-200 font-bold truncate">
                            💡 {lang === 'en' ? ch.weaknessEn : ch.weaknessJa}
                          </div>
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
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 text-[9px] font-black">
                                {t.castQuoteBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  gameAudio.playLevelUpStinger();
                                  setSelectedPartner(ch.key);
                                  saveSelectedPartner(ch.key);
                                }}
                                className={`px-2 py-0.5 rounded border text-[9px] font-black ${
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
                    className="py-2 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-rose-400 text-stone-950 font-black text-xs shadow">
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
                    className="py-2 px-2 rounded-xl bg-gradient-to-r from-indigo-400 to-fuchsia-400 text-stone-950 font-black text-xs shadow">
                    {t.theaterBtn}
                  </button>
                </div>
                {tabloidShelf.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 bg-slate-900/70 rounded-xl border border-slate-700">
                    {t.shelfEmpty}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {tabloidShelf.map((iss) => (
                      <div
                        key={iss.id}
                        className={`rounded-xl p-2 flex flex-col gap-1.5 shadow ${
                          iss.pinned
                            ? 'bg-gradient-to-b from-amber-100 via-[#fdf6e3] to-rose-50 text-stone-950 border-2 border-amber-400 ring-2 ring-amber-300/80'
                            : 'bg-[#f6eedc] text-stone-900 border-2 border-stone-900'
                        }`}>
                        <div className="flex items-center justify-between gap-1 text-[10px] font-black border-b border-stone-800/40 pb-0.5">
                          <span className="truncate">
                            {iss.pinned ? '⭐ ' : ''}
                            {t.issuePrefix(iss.issueNumber)} • {iss.stageName}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-rose-700">{iss.score}pt</span>
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playConfirmSelect();
                                setTabloidShelf(togglePinTabloidIssue(iss.id));
                              }}
                              title={
                                lang === 'en'
                                  ? 'Pin as Hall-of-Fame Issue'
                                  : '永久保存版ピン切替'
                              }
                              className={`px-1 py-0.2 rounded text-[9px] font-black border ${
                                iss.pinned
                                  ? 'bg-amber-400 text-stone-950 border-stone-900'
                                  : 'bg-white/70 text-stone-700 border-stone-400'
                              }`}>
                              {iss.pinned ? '★' : '☆'}
                            </button>
                          </div>
                        </div>
                        <div
                          className="text-xs font-black truncate"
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

            {/* TAB 5: ATMOSPHERIC UNDERGROUND BLACK MARKET SHOP */}
            {archiveTab === 'shop' && (
              <BlackMarketShopPanel
                lang={lang}
                scoopBank={scoopBank}
                pressStars={pressStars}
                upgrades={upgrades}
                gadgetMastery={gadgetMastery}
                onBuyUpgrade={buyUpgrade}
                onExchangeStarToPt={() => {
                  if (pressStars < 50) return;
                  gameAudio.playCoinPickup();
                  const ns = pressStars - 50;
                  const nb = scoopBank + 300;
                  setPressStars(ns);
                  savePressStars(ns);
                  setScoopBank(nb);
                  saveScoopBank(nb);
                }}
                onExchangePtToStar={() => {
                  if (scoopBank < 300) return;
                  gameAudio.playCoinPickup();
                  const nb = scoopBank - 300;
                  const ns = pressStars + 40;
                  setScoopBank(nb);
                  saveScoopBank(nb);
                  setPressStars(ns);
                  savePressStars(ns);
                }}
                onOpenSponsor={openSponsorBreak}
                onCraftPack={(packId, cost) => {
                  if (scoopBank < cost) return;
                  const nb = scoopBank - cost;
                  setScoopBank(nb);
                  saveScoopBank(nb);
                  if (packId === 'love_party') {
                    craftedBonusRef.current.bubble += 1;
                    craftedBonusRef.current.confetti += 1;
                  } else if (packId === 'disco_prank') {
                    craftedBonusRef.current.disco += 1;
                    craftedBonusRef.current.whoopee += 1;
                  } else {
                    craftedBonusRef.current.grapple += 1;
                    craftedBonusRef.current.shield += 1;
                  }
                  saveCraftedBonus({...craftedBonusRef.current});
                  unlockCard('master_gadget_crafter', true);
                  unlockAchievement('gadget_crafter_pro');
                  gameAudio.playLevelUpStinger();
                  showToast(
                    lang === 'en'
                      ? '🛠️ Contraband Pack Ready for Next Night!'
                      : '🛠️ 裏クラフト完了！次回の潜入バッグへ装備！',
                    2600,
                  );
                }}
                onOpenStyleTab={() => {
                  gameAudio.playCrispClick();
                  setArchiveTab('style');
                }}
              />
            )}

            {/* TAB 6: LUXURY OBSIDIAN & CHAMPAGNE-GOLD ACHIEVEMENTS SHOWCASE */}
            {archiveTab === 'trophies' && (
              <LuxuryTrophyPanel
                lang={lang}
                achievements={achievements}
                totalScoopPts={careerStats.totalScoopPts}
                seasonClaimed={seasonClaimed}
                onClaimSeasonTier={claimSeasonTier}
              />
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
                    id="save-backup-code"
                    name="backupCode"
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

          </div>
        </MenuOverlay>
      )}

      {/* FULLSCREEN COLLECTOR FRONT-PAGE NEWSPAPER POSTER MODAL (WITH PNG EXPORT!) */}
      {isPosterOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={60}
          maxWidthClass="max-w-3xl"
          onBackdropClick={() => setIsPosterOpen(false)}>
          <div className="w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#f6eedc] text-stone-900 border-4 border-stone-900 rounded-xl p-4 sm:p-5 gap-2.5 shadow-2xl">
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

      {/* v8.7 TWO-STEP CLEAR FLOW — STEP 1: DEDICATED STANDALONE MORNING NEWSPAPER BROADSHEET! */}
      {(gameState.status === 'LEVEL_COMPLETE' ||
        gameState.status === 'VICTORY') &&
        !pressClimaxActive &&
        clearStep === 'newspaper' && (() => {
          const isVic = gameState.status === 'VICTORY';
          const activePhotos = isVic
            ? stagePhotos.length > 0
              ? stagePhotos
              : capturedPhotos.slice(0, 6)
            : stagePhotos;
          const sortedPhotos = [...activePhotos].sort((a, b) => b.score - a.score);
          const leadPhoto = selectedLeadPhoto ?? sortedPhotos[0];
          const secondPhoto =
            sortedPhotos.find((p) => p.id !== leadPhoto?.id) ?? sortedPhotos[1];
          const paperHeadline =
            gachaHeadline ||
            (selectedLeadPhoto
              ? selectedLeadPhoto.headline
              : isVic
                ? playMode === 'tag_60'
                  ? t.tagCompleteTitle
                  : playMode === 'sprint_60'
                    ? t.sprintCompleteTitle
                    : playMode === 'puzzle_stealth'
                      ? t.puzzleCompleteTitle
                      : playMode === 'paparazzi_safari'
                        ? t.safariCompleteTitle
                        : playMode === 'boss_gauntlet'
                          ? t.bossGauntletCompleteTitle
                          : headlineData.title
                : t.extraTitle);
          const buzzReplies = generateNetizenBuzzReplies(
            selectedLeadPhoto ? [selectedLeadPhoto] : activePhotos,
            lang,
          );
          const trendHashtags = generateTabloidHashtags({
            photos: selectedLeadPhoto ? [selectedLeadPhoto] : activePhotos,
            zeroAlerts: lastClearReward.zeroAlerts,
            coupleCount: isVic ? (gameState.coupleTotal ?? 0) : hudSnap.coupleCount,
            ambushCount: isVic ? (gameState.ambushTotal ?? 0) : hudSnap.ambushCount,
            lang,
          });
          const editorReview = computeChiefEditorReview({
            score: gameState.score,
            targetScoop: currentStage.targetScoop,
            bestPhotoRank: leadPhoto?.rank,
            zeroAlerts: lastClearReward.zeroAlerts,
            photoCount: activePhotos.length,
            lang,
          });
          // v9.5 Idea #5: Real Sequential Issue Volume Number & Formatted Date Stamp!
          const issueVol = Math.max(1, tabloidShelf.length);
          const nowDt = new Date();
          const issueDate = `${nowDt.getFullYear()}.${String(nowDt.getMonth() + 1).padStart(2, '0')}.${String(nowDt.getDate()).padStart(2, '0')}`;

          return (
            <MenuOverlay tone="victory" zIndex={40} maxWidthClass="max-w-4xl">
              <div
                style={{
                  animation:
                    'prNewspaperUnfold 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                }}
                className={`relative w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col border-4 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-2.5 gap-3 shadow-[0_28px_80px_rgba(0,0,0,0.85)] ${
                  paperLayout === 'gossip'
                    ? 'bg-gradient-to-b from-rose-50 via-pink-50 to-amber-50 text-rose-950 border-rose-600'
                    : paperLayout === 'cinema'
                      ? 'bg-[#0b0e1c] text-amber-100 border-amber-400'
                      : paperCardClass
                }`}>
                {/* Dedicated Editorial Red-Ink Stamp Slam */}
                <div
                  style={{
                    animation:
                      'prInkStampSlam 0.45s cubic-bezier(0.22, 1, 0.36, 1) 0.25s both',
                  }}
                  className="hidden sm:flex pointer-events-none absolute top-14 right-6 z-10 px-3 py-1 rounded-lg border-4 border-rose-700/90 text-rose-700 font-black text-xs tracking-widest bg-[#f6eedc]/90 shadow-lg">
                  {isVic
                    ? lang === 'en'
                      ? '★ FRONT PAGE MONOPOLY!! ★'
                      : '★ 朝刊一面・完全独占!! ★'
                    : lang === 'en'
                      ? '★ EXTRA EDITION PRINTED! ★'
                      : '★ 号外スクープ刷上!! ★'}
                </div>

                {/* Authentic Broadsheet Masthead & Paper Style Switcher */}
                <div className="w-full border-y-4 border-double border-current py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2.5 py-0.5 rounded bg-rose-700 text-white text-[10px] font-black tracking-widest shrink-0">
                      {isVic
                        ? headlineData.badge
                        : lang === 'en'
                          ? 'EXTRA EDITION'
                          : '朝刊号外'}
                    </span>
                    <span
                      className="text-base sm:text-xl font-black tracking-tight truncate"
                      style={{fontFamily: THEME.headlineFont}}>
                      {paperName.trim() ||
                        (isVic ? t.morningHeader : t.extraHeader)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-black shrink-0">
                    {lastClearReward.newBestScore && (
                      <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400 text-stone-950 border border-stone-900 text-[9px] sm:text-[10px] font-black shadow animate-pulse">
                        👑 {lang === 'en' ? 'NEW RECORD!' : '歴代発行部数更新!!'}
                      </span>
                    )}
                    <span className="opacity-95 hidden sm:inline font-mono tabular-nums px-2 py-0.5 rounded bg-black/15 border border-current/25">
                      🗞️ {t.paperCirculation(displayCopies || paperCopies)}
                    </span>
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
                </div>

                {/* Sub-dateline Bar + v8.8 Idea #1: 1-Tap 3-Layout Newspaper Edition Switcher! */}
                <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono font-black border-b border-current/25 pb-1.5">
                  <span className="opacity-90">
                    <span className="px-1.5 py-0.2 mr-1.5 rounded bg-stone-900 text-amber-300">
                      {lang === 'en'
                        ? `VOL.${String(issueVol).padStart(2, '0')}`
                        : `第${issueVol}号`}
                    </span>
                    <span className="opacity-75 mr-1.5">{issueDate}</span>
                    📍 {stageDisplayName}
                    {penName.trim() ? ` • ✍️ ${penName.trim()}` : ''}
                    {rtaMode ? ` • 🏁 ${formatTime(rtaTotalSec)}` : ''}
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        ['tabloid', lang === 'en' ? '🗞️ Tabloid' : '🗞️ 王道朝刊'],
                        ['gossip', lang === 'en' ? '💖 Gossip' : '💖 週刊ゴシップ'],
                        ['cinema', lang === 'en' ? '🎬 Cinema' : '🎬 緊急特報'],
                      ] as const
                    ).map(([lid, lbl]) => (
                      <button
                        key={lid}
                        type="button"
                        onClick={() => {
                          gameAudio.playPageFlip();
                          setPaperLayout(lid);
                        }}
                        className={`px-2 py-0.5 rounded-md border text-[9px] font-black transition-all ${
                          paperLayout === lid
                            ? 'bg-rose-600 text-white border-amber-300 shadow'
                            : 'bg-black/15 border-current/30 opacity-80 hover:opacity-100'
                        }`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Giant Unmistakable Front-Page Headline + v9.6 Idea #4 1-Tap Comedy Headline Gacha! */}
                <div className="w-full flex items-center justify-center gap-2">
                  <h1
                    className="text-xl sm:text-3xl [@media(max-height:450px)]:text-lg font-black leading-tight tracking-tight text-center"
                    style={{fontFamily: THEME.headlineFont}}>
                    {paperHeadline}
                  </h1>
                  <button
                    type="button"
                    title={lang === 'en' ? 'Spin Random Comedy Headline!' : '爆笑見出しをランダム変更!'}
                    onClick={() => {
                      gameAudio.playPageFlip();
                      const pool =
                        lang === 'en'
                          ? [
                              `SHOCKING!! Midnight Romance & Chaos Rock ${stageDisplayName}!!`,
                              `EXPOSED IN 4K!! Guards Swear "We Were Only Testing The Cameras"!!`,
                              `FRONT PAGE EXTRA!! Phantom Photographer Outsmarts Entire Shift!!`,
                              `BREAKING LOVE ALERT!! Secret Cellblock Rendezvous Breaks The Internet!!`,
                              `PULITZER LOCK?! Unbelievable Scoop Snapped Right Under The Boss's Nose!!`,
                            ]
                          : [
                              `【衝撃スクープ】真夜中の${stageDisplayName}で禁断の恋と大乱闘が同時勃発!!`,
                              `【4K完全激写】看守ら「カメラテストだと思っていた」と涙目の弁明!!`,
                              `【緊急号外!!】怪盗パパラッチ、厳戒態勢の監獄を華麗に翻弄し一面独占!!`,
                              `【令和最大バズ】秘密の密会＆三角修羅場がSNSトレンド世界1位を席巻!!`,
                              `【特ダネ伝説】所長の鼻先で激写成功!! 朝刊200万部即完売の異常事態!!`,
                            ];
                      const nextIdx = (pool.indexOf(gachaHeadline) + 1) % pool.length;
                      setGachaHeadline(pool[nextIdx]);
                    }}
                    className="shrink-0 px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 border border-stone-900 text-[10px] font-black shadow active:scale-95">
                    🎲 {lang === 'en' ? 'Spin' : '見出し'}
                  </button>
                </div>
                {lastRecordDeltaSec !== null && (
                  <div className="self-center px-3 py-0.5 rounded-full bg-emerald-700 text-amber-200 text-xs font-black animate-bounce">
                    {t.newRecordBadge(lastRecordDeltaSec)}
                  </div>
                )}

                {/* Pure Hero Front-Page Photograph + Digest Reel + Netizen Buzz */}
                <StagePhotoContactSheet
                  photos={activePhotos}
                  lang={lang}
                  isDarkPaper={isDarkPaper || paperLayout === 'cinema'}
                  photoTone={photoTone}
                  onChangePhotoTone={setPhotoTone}
                  photoSticker={photoSticker}
                  onChangePhotoSticker={setPhotoSticker}
                  collageMode={collageMode}
                  onChangeCollageMode={setCollageMode}
                  onSelectLeadPhoto={(p) => setSelectedLeadPhoto(p)}
                  onOpenFullGallery={() => {
                    gameAudio.playCrispClick();
                    setIsPhotoGalleryOpen(true);
                  }}
                />
                {activePhotos.length === 0 && (
                  <Suspense fallback={null}>
                    <NewspaperScoopPhoto
                      cardId={displayedPaperCard}
                      lang={lang}
                      large
                      foil={foilCards.includes(displayedPaperCard)}
                      customStamp={displayedPaperStamp}
                    />
                  </Suspense>
                )}

                {/* v9.4 Idea #5 + v9.7 Idea #4: Chief Editor 5-Star Verdict + Rival Newspaper Market Share Victory Strip! */}
                <div
                  className={`w-full rounded-xl border px-3 py-1.5 space-y-1 text-xs font-black ${paperSubBoxCls}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-amber-500 tracking-widest text-sm shrink-0">
                      {editorReview.starText}
                    </span>
                    <span className="flex-1 min-w-[180px] text-[11px] font-extrabold leading-snug">
                      {editorReview.comment}
                    </span>
                  </div>
                  {(() => {
                    const ratio = gameState.score / Math.max(100, currentStage.targetScoop);
                    const sharePct = Math.min(96, Math.max(61, Math.round(58 + ratio * 22)));
                    const marginK = Math.max(4, Math.round((paperCopies * (sharePct - 50)) / 50000));
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-current/15 text-[10px]">
                        <span className="text-rose-600 font-black">
                          ⚔️{' '}
                          {lang === 'en'
                            ? `CRUSHED RIVAL PRESS BY +${marginK}0K COPIES!!`
                            : `ライバル紙を +${marginK}万部差で圧倒勝利!!`}
                        </span>
                        <span className="px-2 py-0.2 rounded-full bg-rose-600 text-white font-mono text-[9px] shrink-0">
                          📊 {lang === 'en' ? `MARKET SHARE ${sharePct}%` : `今夜の市場シェア ${sharePct}% 独占!!`}
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* v9.9 Idea #5: Dynamic Reiwa Trending Hashtag 3-Chip Strip! */}
                <div className="w-full flex flex-wrap items-center justify-center gap-1.5">
                  {trendHashtags.map((ht, hi) => (
                    <span
                      key={hi}
                      className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/60 text-sky-600 dark:text-sky-300 text-[10px] font-mono font-black">
                      {ht}
                    </span>
                  ))}
                </div>

                {/* v9.8 Idea #2: Warm Newsroom Crew Chat Reaction Bubbles (Junior Haru + Informant + Mascot Cat Mike!) */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-start gap-2 ${paperSubBoxCls}`}>
                    <span className="text-base leading-none shrink-0 mt-0.5">📸</span>
                    <div className="min-w-0">
                      <div className="font-black text-rose-600 text-[9px]">
                        {lang === 'en' ? 'Junior Reporter Haru' : '後輩記者ハル'}
                      </div>
                      <div className="font-bold leading-snug">
                        {leadPhoto && (leadPhoto.rank === 'S+' || leadPhoto.rank === 'S')
                          ? lang === 'en'
                            ? '"Senpai!! This front-page shot is INSANE!! Printing extra copies right now!! ✨"'
                            : '「先輩すごいです!! 今日の写真ヤバすぎます!! 輪転機フル稼働しますね📸✨」'
                          : activePhotos.length > 0
                            ? lang === 'en'
                              ? '"Awesome live photos, Senpai! Next night let’s nail an S+ front-face shot!"'
                              : '「ナイス生激写です先輩！次の夜は正面顔ロックでS+狙っちゃいましょう！」'
                            : lang === 'en'
                              ? '"What a wild night, Senpai! Try snapping [P] next time for my favorite column!"'
                              : '「すごい特ダネですね先輩！次は[P]カメラ生激写もぜひ撮ってきてください！」'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-start gap-2 ${paperSubBoxCls}`}>
                    <span className="text-base leading-none shrink-0 mt-0.5">
                      {lastClearReward.zeroAlerts ? '🕶️' : '🐱'}
                    </span>
                    <div className="min-w-0">
                      <div className="font-black text-amber-600 text-[9px]">
                        {lastClearReward.zeroAlerts
                          ? lang === 'en'
                            ? 'Cellblock Informant'
                            : '情報屋の兄貴'
                          : lang === 'en'
                            ? 'Mascot Cat Mike'
                            : '看板猫ミケ'}
                      </div>
                      <div className="font-bold leading-snug">
                        {lastClearReward.zeroAlerts
                          ? lang === 'en'
                            ? '"Not a single guard spotted you?! Pure ghost legend, pal! 👻"'
                            : '「一度も見つからずに一面独占とは…あんた本物の怪盗だぜ🕶️✨」'
                          : lang === 'en'
                            ? '"Meow~ ♪ The whole cellblock is buzzing about your front page! 🐾"'
                            : '「ニャ〜ン♪ 独房のみんなが今日の朝刊で大盛り上がりだニャ🐾🗞️」'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1-Click Share & Full Front-Page PNG Export Bar + Step-2 Transition CTA! */}
                <div className="w-full flex flex-wrap items-center gap-2 pt-1 border-t-2 border-current/25">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playConfirmSelect();
                      downloadFullBroadsheetPng({
                        paperTitle:
                          paperName.trim() ||
                          (isVic ? t.morningHeader : t.extraHeader),
                        headline: paperHeadline,
                        subhead: `${stageDisplayName} • ${alignLabel}`,
                        stageName: stageDisplayName,
                        score: gameState.score,
                        copies: paperCopies,
                        styleTitle: `${nightStyleBadge.icon} ${nightStyleBadge.title}`,
                        leadPhotoUrl: leadPhoto?.dataUrl,
                        secondPhotoUrl: secondPhoto?.dataUrl,
                        collageMode,
                        replies: buzzReplies,
                        penName: penName.trim() || undefined,
                        isDarkPaper: isDarkPaper || paperLayout === 'cinema',
                        layout: paperLayout,
                        photoTone,
                        sticker: photoSticker,
                        editorReview: `${editorReview.starText}  ${editorReview.comment}`,
                        hashtags: trendHashtags,
                        issueVol,
                        issueDate,
                        lang,
                      });
                      showToast(
                        lang === 'en'
                          ? '🗞️ Saved Full Front-Page Newspaper PNG!'
                          : '🗞️ 朝刊一面まるごとPNGを保存しました！',
                        2600,
                      );
                    }}
                    className="min-h-[46px] px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg">
                    <span>🗞️</span>
                    <span>
                      {lang === 'en' ? 'Save Full Page PNG' : '朝刊1面まるごと保存'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={copyRunSummaryText}
                    className="min-h-[46px] px-3.5 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg">
                    <span>📤</span>
                    <span>{lang === 'en' ? 'Share Scoop' : '結果をシェア'}</span>
                  </button>
                  {/* v10.0 Idea #2: 1-Tap Permanent Hall-of-Fame Scrapbook Pin! */}
                  {currentIssueId !== null && (() => {
                    const isPinnedIssue = Boolean(
                      tabloidShelf.find((e) => e.id === currentIssueId)?.pinned,
                    );
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          const nextShelf = togglePinTabloidIssue(currentIssueId);
                          setTabloidShelf(nextShelf);
                          showToast(
                            !isPinnedIssue
                              ? lang === 'en'
                                ? '⭐ Pinned to Hall-of-Fame Scrapbook!'
                                : '⭐ この号外を永久保存版スクラップに殿堂入りさせました！'
                              : lang === 'en'
                                ? 'Removed Scrapbook Pin'
                                : '永久保存ピンを解除しました',
                            2400,
                          );
                        }}
                        className={`min-h-[46px] px-3 py-2 rounded-xl border-2 font-black text-xs sm:text-sm flex items-center justify-center gap-1 shadow-lg transition-all ${
                          isPinnedIssue
                            ? 'bg-amber-400 text-stone-950 border-stone-950'
                            : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-400/70'
                        }`}>
                        <span>{isPinnedIssue ? '⭐' : '☆'}</span>
                        <span>
                          {isPinnedIssue
                            ? lang === 'en'
                              ? 'Saved Edition'
                              : '永久保存済'
                            : lang === 'en'
                              ? 'Keep Issue'
                              : '永久保存版'}
                        </span>
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    autoFocus
                    data-testid="start-button"
                    onClick={() => {
                      gameAudio.playPageFlip();
                      setClearStep('next_prep');
                    }}
                    className="flex-1 min-w-[200px] min-h-[48px] px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 hover:brightness-110 active:scale-[0.98] text-stone-950 border-2 border-stone-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-xl">
                    <Play size={18} />
                    <span>
                      {isVic
                        ? lang === 'en'
                          ? 'NEXT: FINAL REWARDS & MENU →'
                          : '次へ進む（最終リザルト＆メニュー）→'
                        : lang === 'en'
                          ? 'NEXT: PICK BONUS & DEPLOY →'
                          : '次へ進む（ボーナス選択＆次の夜へ）→'}
                    </span>
                  </button>
                </div>

                {/* Collapsible Newspaper Editorial Desk (Custom Headline / Stamp / 4-Panel Comic) */}
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowPaperExtras((v) => !v);
                  }}
                  className={`w-full min-h-[34px] py-1 px-2 rounded-lg border text-[11px] font-black ${paperSubBoxCls}`}>
                  {showPaperExtras
                    ? lang === 'en'
                      ? '▲ Hide Editorial Desk (Headline, Stamp & 4-Panel Comic)'
                      : '▲ 編集部デスク（見出し変更・スタンプ・4コマ）を閉じる'
                    : lang === 'en'
                      ? '✏️ Edit Headline, Stamp, 4-Panel Comic & Reader Mail ▼'
                      : '✏️ 見出し変更・スタンプ・4コマ漫画・読者のお便りをひらく ▼'}
                </button>
                {showPaperExtras && (
                  <Suspense fallback={null}>
                    <NewspaperExtrasPanel
                      lang={lang}
                      isVictory={isVic}
                      isDarkPaper={isDarkPaper}
                      paperSubBoxCls={paperSubBoxCls}
                      paperMutedTextCls={paperMutedTextCls}
                      displayedPaperCard={displayedPaperCard}
                      displayedPaperStamp={displayedPaperStamp}
                      customPhotoIdx={customPhotoIdx}
                      customPhotoPoolLen={customPhotoPool.length}
                      digestPlaying={digestPlaying}
                      gachaHeadline={gachaHeadline}
                      fallbackHeadline={isVic ? headlineData.title : t.extraTitle}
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
                      onOpenParade={
                        isVic
                          ? () => {
                              gameAudio.playVictoryFanfare();
                              unlockCard('grand_cast_parade', true);
                              setIsCastParadeOpen(true);
                            }
                          : undefined
                      }
                      onOpenCredits={
                        isVic
                          ? () => {
                              gameAudio.playVictoryFanfare();
                              unlockCard('midnight_credits_roll', true);
                              setIsCreditsOpen(true);
                            }
                          : undefined
                      }
                      onOpenTheater={
                        isVic
                          ? () => {
                              gameAudio.playVictoryFanfare();
                              unlockCard('grand_press_archive_60', true);
                              setTheaterIdx(0);
                              setTheaterAuto(true);
                              setIsTheaterOpen(true);
                            }
                          : undefined
                      }
                      onCopySummary={copyRunSummaryText}
                    />
                  </Suspense>
                )}
              </div>
            </MenuOverlay>
          );
        })()}

      {/* v8.7 TWO-STEP CLEAR FLOW — STEP 2: DEDICATED BONUS SELECTION, NEXT NIGHT & MENU BRIEFING! */}
      {(gameState.status === 'LEVEL_COMPLETE' ||
        gameState.status === 'VICTORY') &&
        !pressClimaxActive &&
        clearStep === 'next_prep' && (() => {
          const isVic = gameState.status === 'VICTORY';
          return (
            <MenuOverlay tone="victory" zIndex={40} maxWidthClass="max-w-4xl">
              <div
                style={{
                  animation:
                    'prStepSlideIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                }}
                className="w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col bg-[#101326] text-white border-2 border-amber-400/90 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
                {/* Step-2 Header with 1-Click Return to Newspaper */}
                <div className="w-full flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/30 pb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playPageFlip();
                        setClearStep('newspaper');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-200 text-xs font-black shrink-0">
                      ← 📰 {lang === 'en' ? 'Back to Paper' : '朝刊を見直す'}
                    </button>
                    <h2 className="text-base sm:text-xl font-black text-amber-300 truncate">
                      {isVic
                        ? lang === 'en'
                          ? '🏆 GRAND FRONT-PAGE VICTORY!'
                          : '🏆 朝刊一面独占・完全クリア!!'
                        : lang === 'en'
                          ? '🎁 PICK BONUS & DEPLOY TO NEXT NIGHT!'
                          : '🎁 次の夜ボーナス選択＆出撃ブリーフィング'}
                    </h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-600/90 text-white text-[11px] font-black shrink-0">
                    {stageDisplayName} {t.stageCleared}
                  </span>
                </div>

                {/* v9.5 Idea #9: Consecutive S-Rank Hot Streak Banner (+1 Next Night Starting Film!) */}
                {sRankStreak >= 2 && (
                  <div className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-orange-600 via-rose-600 to-amber-500 text-white border-2 border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs font-black shadow-lg">
                    <span>
                      🔥{' '}
                      {lang === 'en'
                        ? `${sRankStreak}-NIGHT S-RANK STREAK!!`
                        : `${sRankStreak}夜連続 Sランク達成フィーバー!!`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-stone-950/85 text-amber-300 text-[10px] font-mono">
                      🎞️ {lang === 'en' ? 'NEXT NIGHT FILM +1!!' : '次夜フィルム +1枚特典!!'}
                    </span>
                  </div>
                )}

                {/* v8.8 Idea #2: Animated Night Reward Count-Up (Rank Stamp + Scoop Bank + Press Stars!) */}
                <div className="w-full rounded-xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-amber-950/80 border border-amber-400/70 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-300 via-yellow-300 to-rose-400 text-stone-950 font-black text-base sm:text-lg shadow-lg -rotate-3">
                      RANK {lastClearReward.rank}
                    </span>
                    <div className="text-xs font-black text-amber-200">
                      {lang === 'en' ? 'TONIGHT’S PRESS REWARDS' : '今夜の報道リザルト報酬'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 font-mono font-black text-xs sm:text-sm">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-amber-400/60 text-amber-300 tabular-nums">
                      💰 +{countUpDisplay.bank.toLocaleString()}pt
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-pink-400/60 text-pink-300 tabular-nums">
                      ★ +{countUpDisplay.stars}
                    </span>
                  </div>
                </div>

                {/* v8.9 Idea #5: Tonight's Achievement & Personal-Best Highlight Medals Ribbon! */}
                {(() => {
                  const medals: Array<{icon: string; text: string; cls: string}> = [];
                  if (lastClearReward.newBestScore) {
                    medals.push({
                      icon: '🔥',
                      text: lang === 'en' ? 'NEW STAGE BEST!' : '自己ベスト更新!!',
                      cls: 'bg-amber-400 text-stone-950 border-white',
                    });
                  }
                  if (stagePhotos.some((p) => p.rank === 'S+')) {
                    medals.push({
                      icon: '📸',
                      text: lang === 'en' ? 'S+ MASTER SHOT!' : 'S+神ショット激写!',
                      cls: 'bg-rose-600 text-white border-amber-300',
                    });
                  }
                  if (stagePhotos.some((p) => p.rarity === 'UR')) {
                    medals.push({
                      icon: '👑',
                      text: lang === 'en' ? 'UR VIP CAPTURED!' : 'UR特級VIP激写!',
                      cls: 'bg-gradient-to-r from-amber-300 to-rose-400 text-stone-950 border-white',
                    });
                  }
                  if (lastClearReward.zeroAlerts) {
                    medals.push({
                      icon: '👻',
                      text: lang === 'en' ? 'ZERO-ALERT GHOST!' : '完全無発見ゴースト!',
                      cls: 'bg-cyan-400 text-stone-950 border-white',
                    });
                  }
                  if ((isVic ? (gameState.coupleTotal ?? 0) : hudSnap.coupleCount) >= 1) {
                    medals.push({
                      icon: '💘',
                      text: lang === 'en' ? 'LOVE CUPID!' : '密会プロデューサー!',
                      cls: 'bg-pink-500 text-white border-pink-200',
                    });
                  }
                  if ((isVic ? (gameState.ambushTotal ?? 0) : hudSnap.ambushCount) >= 3) {
                    medals.push({
                      icon: '🎳',
                      text: lang === 'en' ? 'KNOCKOUT ACE!' : '格闘KOマスター!',
                      cls: 'bg-orange-500 text-stone-950 border-amber-200',
                    });
                  }
                  const bestShot = [...stagePhotos].sort((a, b) => b.score - a.score)[0];
                  const castTot =
                    castPhotoProgress.total ||
                    currentStage.npcs.filter((n) => n.role !== 'clean_bot').length;
                  return (
                    <div className="w-full space-y-1.5">
                      {/* v9.1 Idea #10 + v9.8 Idea #7: Paparazzi Highlight Summary + Film Efficiency Rating! */}
                      {(() => {
                        const avgPhoto =
                          stagePhotos.length > 0
                            ? Math.round(
                                stagePhotos.reduce((acc, p) => acc + p.score, 0) /
                                  stagePhotos.length,
                              )
                            : 0;
                        const effTitle =
                          avgPhoto >= 750
                            ? lang === 'en'
                              ? 'Film Wizard!'
                              : 'フィルムの魔術師!'
                            : avgPhoto >= 500
                              ? lang === 'en'
                                ? 'Ace Lens!'
                                : '敏腕カメラマン!'
                              : lang === 'en'
                                ? 'Sharp Eye'
                                : '特派員センス◎';
                        return (
                          <div className="w-full px-3 py-1.5 rounded-xl bg-slate-900/90 border border-pink-400/50 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black">
                            <span className="text-pink-200">
                              📸 {lang === 'en' ? 'TONIGHT’S PAPARAZZI REPORT:' : '今夜の撮影ハイライト:'}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 font-mono">
                              <span className="text-amber-300">
                                {lang === 'en' ? 'TOP' : '最高'}:{' '}
                                {bestShot ? `${bestShot.rank} (${bestShot.score}pt)` : '—'}
                              </span>
                              {avgPhoto > 0 && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px]">
                                  🎞️ {lang === 'en' ? `AVG ${avgPhoto}/shot` : `平均${avgPhoto}pt/枚`} • {effTitle}
                                </span>
                              )}
                              <span className="text-sky-300">
                                👥 {castPhotoProgress.done}/{castTot}
                              </span>
                              <span className="text-emerald-300">
                                🏅 {medals.length}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                      {/* v9.9 Idea #8 + v10.0 Idea #6: MVP Spotlight + Best-Shot Mini-Cheki & 1-Click 3D Studio Launch! */}
                      {(() => {
                        const mvpName =
                          bestShot?.primarySubjectName ||
                          (mvpSummary
                            ? lang === 'en'
                              ? mvpSummary.nameEn
                              : mvpSummary.nameJa
                            : '');
                        if (!mvpName && !bestShot) return null;
                        return (
                          <div className="w-full px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-indigo-500/20 border border-amber-300/60 flex flex-wrap items-center justify-between gap-2 text-[10px] font-black">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {bestShot && (
                                <img
                                  src={bestShot.dataUrl}
                                  alt={bestShot.headline}
                                  className="w-12 h-9 rounded object-cover border border-amber-300 shrink-0 shadow"
                                />
                              )}
                              <div className="min-w-0">
                                {mvpName && (
                                  <div className="text-amber-200 truncate">
                                    🌟{' '}
                                    {lang === 'en'
                                      ? `MVP SUBJECT: ${mvpName}`
                                      : `今夜のMVP：${mvpName}`}
                                  </div>
                                )}
                                {bestShot && (
                                  <div className="text-[9px] text-slate-200 truncate">
                                    {bestShot.isMiracle
                                      ? '👑 MIRACLE S+ '
                                      : `[${bestShot.rank}] `}
                                    {bestShot.headline}
                                  </div>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                gameAudio.playCrispClick();
                                setIsStudioOpen(true);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-stone-950 border border-white text-[10px] font-black shadow">
                              📷{' '}
                              {lang === 'en'
                                ? 'Recreate in 3D Studio'
                                : '3Dスタジオで記念再現'}
                            </button>
                          </div>
                        );
                      })()}
                      {medals.length > 0 && (
                        <div className="w-full flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black text-amber-300 mr-0.5">
                            🏅 {lang === 'en' ? 'MEDALS:' : '達成メダル:'}
                          </span>
                          {medals.slice(0, 5).map((m, mi) => (
                            <span
                              key={mi}
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-black shadow ${m.cls}`}>
                              {m.icon} {m.text}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* v9.4 Idea #10: Tonight's Newly Unlocked Scoop Cards & Achievements Showcase Chips! */}
                {nightUnlocks.length > 0 && (
                  <div className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-950/90 via-rose-950/85 to-indigo-950/90 border border-amber-400/75 flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-amber-400 text-stone-950 text-[9px] font-black tracking-wider shrink-0">
                      ✨ {lang === 'en' ? 'NEW UNLOCK!' : '今夜の新解禁!'}
                    </span>
                    {nightUnlocks.map((nu, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-full bg-slate-900/90 border border-amber-300/60 text-amber-100 text-[10px] font-black truncate max-w-[220px]">
                        {nu.icon} {nu.label}
                      </span>
                    ))}
                  </div>
                )}

                {/* v9.3 Idea #10: Tonight's 4-Color Action Breakdown Proportion Bar (Photo / Romance / KO / Bribe-Traps) */}
                {(() => {
                  const photoW = Math.max(
                    0,
                    stagePhotos.length * 2 + hudSnap.bestShotCount,
                  );
                  const romW = Math.max(
                    0,
                    (isVic ? (gameState.romanceTotal ?? 0) : hudSnap.romanceCount) +
                      (isVic ? (gameState.coupleTotal ?? 0) : hudSnap.coupleCount),
                  );
                  const koW = Math.max(
                    0,
                    isVic ? (gameState.ambushTotal ?? 0) : hudSnap.ambushCount,
                  );
                  const trapW = Math.max(
                    0,
                    (isVic ? (gameState.bribeTotal ?? 0) : hudSnap.bribeCount) +
                      hudSnap.bodiesHiddenCount,
                  );
                  const tot = photoW + romW + koW + trapW;
                  if (tot <= 0) return null;
                  const pPct = Math.round((photoW / tot) * 100);
                  const rPct = Math.round((romW / tot) * 100);
                  const kPct = Math.round((koW / tot) * 100);
                  const tPct = Math.max(0, 100 - pPct - rPct - kPct);
                  return (
                    <div className="w-full space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-black">
                        <span className="text-slate-300">
                          🎯 {lang === 'en' ? 'TONIGHT’S ACTION MIX:' : '今夜のプレイスタイル内訳:'}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 font-mono">
                          <span className="text-amber-300">📸{pPct}%</span>
                          <span className="text-pink-300">💘{rPct}%</span>
                          <span className="text-orange-300">🎳{kPct}%</span>
                          <span className="text-sky-300">🎭{tPct}%</span>
                        </div>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex">
                        {pPct > 0 && (
                          <div
                            className="h-full bg-amber-400"
                            style={{width: `${pPct}%`}}
                          />
                        )}
                        {rPct > 0 && (
                          <div
                            className="h-full bg-pink-500"
                            style={{width: `${rPct}%`}}
                          />
                        )}
                        {kPct > 0 && (
                          <div
                            className="h-full bg-orange-500"
                            style={{width: `${kPct}%`}}
                          />
                        )}
                        {tPct > 0 && (
                          <div
                            className="h-full bg-sky-400"
                            style={{width: `${tPct}%`}}
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Playstyle Award + Crisp Score Tally */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-stretch">
                  <div
                    className={`md:col-span-5 rounded-xl border-2 px-3 py-2 flex items-center gap-2.5 ${nightStyleBadge.badgeCls}`}>
                    <span className="text-3xl leading-none shrink-0">
                      {nightStyleBadge.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate">
                        {nightStyleBadge.title}
                      </div>
                      <div className="text-[10px] opacity-90 line-clamp-2">
                        {nightStyleBadge.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="md:col-span-7">
                    <ResultScoreTally
                      score={gameState.score}
                      targetScoop={currentStage.targetScoop}
                      alignLabel={alignLabel}
                      coupleCount={
                        isVic
                          ? (gameState.coupleTotal ?? 0)
                          : hudSnap.coupleCount
                      }
                      triangleCount={
                        isVic
                          ? (gameState.triangleTotal ?? 0)
                          : hudSnap.triangleCount
                      }
                      rightStatText={`📸${albumCount}/${albumTotal}`}
                      lang={lang}
                    />
                  </div>
                </div>

                {/* v9.2 Idea #5: Next-Stage Tactical Preview Strip (Venue + Star VIP + Floor Theme!) */}
                {!isVic && (() => {
                  const nextLvl =
                    playMode === 'infinite_dungeon'
                      ? infiniteFloor + 1
                      : Math.min(TOTAL_LEVELS, (gameState.level || 1) + 1);
                  const nextStage =
                    playMode === 'infinite_dungeon'
                      ? generateInfiniteDungeonStage(nextLvl)
                      : STAGES[Math.max(0, Math.min(TOTAL_LEVELS - 1, nextLvl - 1))];
                  const nextVip =
                    nextStage.npcs.find(
                      (n) => n.role === 'director' || n.role === 'inspector_boss',
                    ) ??
                    nextStage.npcs.find((n) => n.role === 'warden') ??
                    nextStage.npcs[0];
                  return (
                    <div className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-950/90 via-indigo-950/90 to-fuchsia-950/85 border border-cyan-400/60 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black">
                      <span className="text-cyan-200 truncate">
                        🎬{' '}
                        {lang === 'en'
                          ? `UP NEXT: NIGHT ${nextLvl} — ${nextStage.nameEn}`
                          : `次の夜予告：第${nextLvl}夜 ${nextStage.name}`}
                      </span>
                      <div className="flex items-center gap-2 shrink-0 text-[10px]">
                        {nextVip && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/70 text-amber-200">
                            👑 {lang === 'en' ? nextVip.nameEn : nextVip.name}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-sky-400/60 text-sky-200 font-mono">
                          🎯 {nextStage.targetScoop}pt
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* LEVEL COMPLETE: Spacious 3-Column Roguelite Forbidden Perk Cards! */}
                {!isVic && perkChoices.length > 0 && (
                  <div className="w-full rounded-2xl bg-slate-950/85 border-2 border-pink-400/85 p-3 space-y-2.5 shadow-inner">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-amber-300">
                      <span>
                        🃏{' '}
                        {lang === 'en'
                          ? 'PICK 1 FORBIDDEN PERK TO DEPLOY IMMEDIATELY!'
                          : '禁断パークを1枚選ぶと装備して即・次の夜へ出撃!!'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {roguePerks.length > 0 && (
                          <span className="px-2 py-0.5 rounded bg-pink-600 text-white text-[10px]">
                            {lang === 'en' ? 'Active:' : '発動中:'}{' '}
                            {formatOwnedPerkIcons(roguePerks)}
                          </span>
                        )}
                        {/* v8.8 Idea #8: Forbidden Perk Reroll (Spend 200pt from Scoop Bank once per clear!) */}
                        <button
                          type="button"
                          disabled={perkRerolledThisClear || scoopBank < 200}
                          onClick={() => {
                            if (perkRerolledThisClear || scoopBank < 200) {
                              gameAudio.playErrorBuzz();
                              return;
                            }
                            gameAudio.playPageFlip();
                            const nb = scoopBank - 200;
                            setScoopBank(nb);
                            saveScoopBank(nb);
                            setPerkChoices(
                              pickThreeRoguePerks([
                                ...roguePerks,
                                ...perkChoices.map((p) => p.id),
                              ]),
                            );
                            setPerkRerolledThisClear(true);
                          }}
                          className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-black transition-all ${
                            perkRerolledThisClear || scoopBank < 200
                              ? 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                              : 'bg-amber-400 hover:bg-amber-300 text-stone-950 border-white shadow'
                          }`}>
                          🎲{' '}
                          {perkRerolledThisClear
                            ? lang === 'en'
                              ? 'Rerolled'
                              : '再抽選済'
                            : lang === 'en'
                              ? 'Reroll (-200pt)'
                              : '引き直す (-200pt)'}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {perkChoices.map((pk) => (
                        <button
                          key={pk.id}
                          type="button"
                          onMouseEnter={() => gameAudio.playHoverMicroTone()}
                          onClick={() => {
                            gameAudio.playLevelUpStinger();
                            setRoguePerks((prev) =>
                              prev.includes(pk.id) ? prev : [...prev, pk.id],
                            );
                            setPerkPickedThisClear(true);
                            startNextLevel();
                          }}
                          className={`p-3.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-2 hover:scale-[1.02] active:scale-[0.98] shadow-lg ${pk.cardCls}`}>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-3xl leading-none">
                                {pk.icon}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-amber-300 text-stone-950 text-[10px] font-black">
                                {lang === 'en' ? 'EQUIP & GO ▶' : '装備して出撃 ▶'}
                              </span>
                            </div>
                            <div className="text-sm font-black leading-tight">
                              {lang === 'en' ? pk.titleEn : pk.titleJa}
                            </div>
                            <div className="text-[11px] opacity-95 leading-snug">
                              {lang === 'en' ? pk.descEn : pk.descJa}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* VICTORY: Special Celebration Extras + Missing Card Hint */}
                {isVic && (
                  <div className="w-full space-y-2">
                    <p className="text-xs sm:text-sm text-amber-100/90 text-center font-bold">
                      {headlineData.sub}
                    </p>
                    {missingHints.length > 0 && (
                      <div className="w-full px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-xs font-bold flex items-center gap-2">
                        <span className="shrink-0 px-2 py-0.5 rounded bg-amber-400 text-stone-950 text-[10px] font-black">
                          {lang === 'en' ? 'NEXT SCOOP' : '未回収ヒント'}
                        </span>
                        <span className="truncate text-amber-100">
                          {lang === 'en'
                            ? missingHints[0].hintEn
                            : missingHints[0].hintJa}
                        </span>
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playLevelUpStinger();
                          unlockCard('comic_4panel_extra', true);
                          setIsComicOpen(true);
                        }}
                        className="min-h-[42px] px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-200 text-xs font-black">
                        🎞️ {lang === 'en' ? '4-Panel Comic' : '4コマ漫画'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playVictoryFanfare();
                          unlockCard('grand_cast_parade', true);
                          setIsCastParadeOpen(true);
                        }}
                        className="min-h-[42px] px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-pink-400/60 text-pink-200 text-xs font-black">
                        🎊 {lang === 'en' ? 'Cast Parade' : '全員パレード'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playVictoryFanfare();
                          unlockCard('midnight_credits_roll', true);
                          setIsCreditsOpen(true);
                        }}
                        className="min-h-[42px] px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-400/60 text-cyan-200 text-xs font-black">
                        🎬 {lang === 'en' ? 'Credits Roll' : 'エンドロール'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSelectedAlbumCard(headlineData.featuredCardId);
                          setIsAlbumOpen(true);
                        }}
                        className="min-h-[42px] px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-emerald-400/60 text-emerald-200 text-xs font-black">
                        📸 {lang === 'en' ? 'Album' : '図鑑'} ({albumCount}/{albumTotal})
                      </button>
                    </div>
                  </div>
                )}

                {/* Bottom Navigation CTAs: Next Stage / Play Again & Return to Title */}
                <div className="w-full flex flex-wrap gap-2 pt-1 border-t border-slate-700">
                  {isVic ? (
                    <button
                      type="button"
                      autoFocus
                      data-testid="start-button"
                      onClick={resetGame}
                      className="flex-1 min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-500 to-amber-400 hover:brightness-110 text-white font-black text-base flex items-center justify-center gap-2 shadow-xl">
                      <RotateCw size={18} />
                      <span>{t.playAgainBtn}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      autoFocus
                      data-testid="start-button"
                      onClick={startNextLevel}
                      className="flex-1 min-h-[50px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 hover:brightness-110 text-stone-950 font-black text-base flex items-center justify-center gap-2 shadow-xl">
                      <Play size={18} />
                      <span>{t.nextFloorBtn}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={quitToMenu}
                    className="min-h-[50px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-100 font-black text-sm flex items-center justify-center gap-2 shadow-lg">
                    <Home size={17} />
                    <span>{t.toTitleBtn}</span>
                  </button>
                </div>
              </div>
            </MenuOverlay>
          );
        })()}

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
        <Suspense fallback={<ModalLoadingPill />}>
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
          onToggleFavorite={handleToggleFavoritePhoto}
          onPinTitlePhoto={handlePinTitlePhoto}
          onDeletePhoto={handleDeletePhoto}
          onClearAll={handleClearAllPhotos}
          onClose={() => {
            gameAudio.playCrispClick();
            setIsPhotoGalleryOpen(false);
          }}
        />
      )}

      {isGadgetPaletteOpen && gameState.status === 'PLAYING' && (
        <Suspense fallback={<ModalLoadingPill />}>
          <GadgetPaletteModal
            lang={lang}
            stats={hudSnap}
            gadgetTotalCount={computeGadgetSummary(hudSnap, activeGadget).totalCount}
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
        <Suspense fallback={<ModalLoadingPill />}>
          <PhotoStudioModal
            lang={lang}
            initialOutfit={selectedOutfit}
            initialPalette={selectedPalette}
            unlockedPalettes={unlockedPalettes}
            initialLoadout={accessoryLoadout}
            unlockedAccessories={unlockedAccessories}
            unlockedCount={albumCount}
            defaultLocation={currentStage.floorType}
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
