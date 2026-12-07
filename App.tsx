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
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AVAILABLE_MUSIC_TRACKS,
  STAGES,
  THEME,
  TOTAL_LEVELS,
  getConfig,
} from './constants';
import {Game} from './Game';
import {computeMorningHeadlineLocalized, getText} from './i18n';
import {createInitialInputSnapshot, type InputSnapshot} from './input';
import {
  NewspaperScoopPhoto,
  downloadScoopPosterPng,
} from './NewspaperPhoto';
import {PhotoStudioModal} from './PhotoStudioModal';
import {
  ACHIEVEMENTS,
  CAST_PROFILES,
  PLAYER_OUTFITS,
  RARITY_STYLE,
  SCOOP_CARDS,
  SHOP_UPGRADES,
  addCareerStats,
  bumpAffinity,
  computeStageRank,
  getDirectiveMeta,
  getOutfitMeta,
  getScoopCardMeta,
  incrementBananaSlipTotal,
  loadAchievements,
  loadAffinityMap,
  loadCareerStats,
  loadFoilAlbum,
  loadMaxUnlockedStage,
  loadScoopBank,
  loadSelectedOutfit,
  loadStageRecords,
  loadTabloidShelf,
  loadUnlockedAlbum,
  loadUpgrades,
  pickThreeDirectives,
  resetAllLocalProgress,
  saveAchievements,
  saveFoilAlbum,
  saveMaxUnlockedStage,
  saveScoopBank,
  saveSelectedOutfit,
  saveStageRecord,
  saveTabloidIssue,
  saveUnlockedAlbum,
  saveUpgrades,
  type DirectiveCardMeta,
} from './scoopAlbum';
import {
  TouchControlsOverlay,
  createTouchState,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import type {
  AchievementId,
  CameraPreset,
  CareerStats,
  DifficultyMode,
  DirectiveCardId,
  GadgetMode,
  Lang,
  LetterType,
  LiveCommentItem,
  PlayMode,
  PlayerOutfitId,
  PrisonStats,
  RadarBlip,
  RelationLink,
  ScoopCardId,
  ScoopFeedItem,
  ScoopRarity,
  ScoopTone,
  StageRecord,
  TabloidIssue,
  UpgradeId,
  UpgradeLevels,
} from './types';
import {formatTime} from './utils';
import BackgroundMusic from './utils/bgm';
import {GameState, MenuOverlay, gameAudio} from './utils/helper';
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
  decoys: 0,
  inCardboardBox: false,
  nearCardboardBox: false,
  tunnelDigs: 0,
  nearTunnel: false,
  nearEavesdrop: false,
  coffeeBreakActive: false,
  celebrationActive: false,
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

function FloorRadar({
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
}

function ScandalWebChart({
  links,
  lang,
  title,
}: {
  links: RelationLink[];
  lang: Lang;
  title: string;
}) {
  if (links.length === 0) return null;
  const shown = links.slice(0, 3);
  return (
    <div className="w-full border border-stone-800/50 bg-rose-50/80 rounded-lg p-1.5 space-y-1 [@media(max-height:450px)]:hidden">
      <div className="text-[10px] font-black text-rose-900 tracking-wider">
        {title}
      </div>
      <div className="flex flex-col gap-1">
        {shown.map((lk) => {
          const arrow =
            lk.kind === 'love'
              ? lang === 'en'
                ? '♡ LOVE ♡'
                : '♡ 密会 ♡'
              : lk.kind === 'triangle'
                ? lang === 'en'
                  ? '💔 TRIANGLE!'
                  : '💔 修羅場!'
                : lk.kind === 'brawl'
                  ? lang === 'en'
                    ? '💥 BRAWL!'
                    : '💥 乱闘!'
                  : lk.kind === 'salute'
                    ? lang === 'en'
                      ? '🫡 SALUTE'
                      : '🫡 敬礼'
                    : lang === 'en'
                      ? '📷 OUT-SNAPPED'
                      : '📷 返り討ち';
          const pillCls =
            lk.kind === 'love' || lk.kind === 'triangle'
              ? 'bg-pink-600 text-white'
              : lk.kind === 'brawl'
                ? 'bg-amber-600 text-white'
                : 'bg-sky-700 text-white';
          return (
            <div
              key={lk.id}
              className="flex items-center justify-between gap-1 text-[10px] font-black text-stone-900">
              <span className="px-1.5 py-0.5 rounded bg-white border border-stone-400 truncate max-w-[36%]">
                {lk.from}
              </span>
              <span className={`px-1.5 py-0.5 rounded-full text-[9px] shrink-0 ${pillCls}`}>
                {arrow}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white border border-stone-400 truncate max-w-[36%]">
                {lk.to}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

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
  const [simpleHud, setSimpleHud] = useState(false);
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [showFirstGuide, setShowFirstGuide] = useState(true);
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

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('normal');
  const cameraPresetRef = useRef<CameraPreset>(cameraPreset);
  cameraPresetRef.current = cameraPreset;

  const [archiveTab, setArchiveTab] = useState<
    'album' | 'cast' | 'shelf' | 'shop' | 'trophies' | 'stats'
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
          setTrophyToast(
            `${meta.icon} ${lang === 'en' ? meta.titleEn : meta.titleJa}`,
          );
          window.setTimeout(() => setTrophyToast(''), 3200);
        }
        return next;
      });
    },
    [lang],
  );

  const cycleGadget = useCallback(() => {
    gameAudio.playCrispClick();
    setActiveGadget((prev) => {
      const order: GadgetMode[] = ['auto', 'rose', 'banana', 'decoy', 'snack'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      activeGadgetRef.current = next;
      return next;
    });
  }, []);

  const cycleLetter = useCallback(() => {
    gameAudio.playCrispClick();
    setActiveLetter((prev) => {
      const order: LetterType[] = ['love', 'gossip', 'promo'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      activeLetterRef.current = next;
      return next;
    });
  }, []);

  const cycleCamera = useCallback(() => {
    gameAudio.playCrispClick();
    setCameraPreset((prev) => {
      const order: CameraPreset[] = ['normal', 'wide', 'close'];
      const next = order[(order.indexOf(prev) + 1) % order.length];
      cameraPresetRef.current = next;
      return next;
    });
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
    (kind: 'banana_slip' | 'director_charmed') => {
      if (kind === 'director_charmed') {
        unlockAchievement('director_romance');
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

  const handleCareerDelta = useCallback((delta: Partial<CareerStats>) => {
    setCareerStats(addCareerStats(delta));
  }, []);

  const handleFullReset = useCallback(() => {
    if (!confirmResetStep) {
      gameAudio.playErrorBuzz();
      setConfirmResetStep(true);
      window.setTimeout(() => setConfirmResetStep(false), 5000);
      return;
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
    };
    setUpgrades(zeroUp);
    upgradesRef.current = zeroUp;
    setAchievements([]);
    setAffinityMap({});
    setTabloidShelf([]);
    setCareerStats(loadCareerStats());
    gameAudio.playConfirmSelect();
    setTrophyToast(t.resetDoneToast);
    window.setTimeout(() => setTrophyToast(''), 2800);
  }, [confirmResetStep, t.resetDoneToast]);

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
      const rank = computeStageRank(stageScoop, targetScoop, elapsedSec);
      const updated = saveStageRecord(level, stageScoop, elapsedSec, rank);
      setStageRecords(updated);
      setScoopBank((prev) => {
        const next = prev + Math.max(0, Math.round(stageScoop));
        saveScoopBank(next);
        return next;
      });
      if (zeroAlerts) unlockAchievement('ghost_clear');
      if (rank === 'S') unlockAchievement('s_rank_star');
      setCustomPhotoIdx(0);
      setCustomStampIdx(0);
    },
    [unlockAchievement],
  );

  const [assistOn, setAssistOn] = useState(false);
  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  const [stats, setStats] = useState<PrisonStats>(DEFAULT_STATS);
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

  const unlockCard = useCallback(
    (cardId: ScoopCardId, isFoil = false): boolean => {
      let added = false;
      setUnlockedCards((prev) => {
        if (prev.includes(cardId)) return prev;
        added = true;
        const next = [...prev, cardId];
        saveUnlockedAlbum(next);
        return next;
      });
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

  // Sync collection achievements (3+ Gold Foils & All 12 Album Cards)
  useEffect(() => {
    if (foilCards.length >= 3) unlockAchievement('foil_collector');
    if (unlockedCards.length >= SCOOP_CARDS.length) unlockAchievement('album_god');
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
      st.textContent = `@keyframes prDanmaku { 0% { transform: translateX(100vw); opacity: 0.98; } 85% { opacity: 0.95; } 100% { transform: translateX(-110%); opacity: 0; } }`;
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
    gameAudio.setVolume(getConfig('defaultSfxVolume'));
  }, []);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'LEVEL_COMPLETE') {
      const nextUnlock = Math.min(TOTAL_LEVELS, (gameState.level || 1) + 1);
      saveMaxUnlockedStage(nextUnlock);
      setMaxUnlockedStage((prev) => Math.max(prev, nextUnlock));
    }
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
      saveMaxUnlockedStage(TOTAL_LEVELS);
      setMaxUnlockedStage(TOTAL_LEVELS);
    }
    if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    }
  }, [gameState.status, gameState.level]);

  useEffect(() => {
    const canHandleBackKey =
      ['PLAYING', 'PAUSED'].includes(gameState.status) ||
      isGameMenuOpen ||
      isHowToPlayOpen ||
      isAlbumOpen ||
      isStudioOpen;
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
  }, [gameState.status, isGameMenuOpen, isHowToPlayOpen, isAlbumOpen, isStudioOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' && e.code !== 'Escape') return;
      if (isStudioOpen) {
        e.preventDefault();
        setIsStudioOpen(false);
        return;
      }
      if (isPosterOpen) {
        e.preventDefault();
        setIsPosterOpen(false);
        return;
      }
      if (isAlbumOpen) {
        e.preventDefault();
        setIsAlbumOpen(false);
        return;
      }
      if (isHowToPlayOpen) {
        e.preventDefault();
        setIsHowToPlayOpen(false);
        return;
      }
      if (gameStateRef.current.status === 'PLAYING') {
        e.preventDefault();
        setIsGameMenuOpen((prev) => !prev);
      } else if (gameStateRef.current.status === 'START') {
        exitChat({}).catch(() => {});
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitChat, isHowToPlayOpen, isAlbumOpen, isPosterOpen, isStudioOpen]);

  const startRun = useCallback(
    (
      level: number,
      score: number,
      carryTotals?: Partial<GameState>,
      skipDirectivePicker = false,
    ) => {
      const clampedLevel = Math.max(1, Math.min(TOTAL_LEVELS, level));
      const stageCfg = STAGES[clampedLevel - 1];
      levelStartScoreRef.current = score;
      prevLevelRef.current = clampedLevel;
      runWonRef.current = false;
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsAlbumOpen(false);
      setShutterFlash(null);
      setActiveDirective(null);
      if (!skipDirectivePicker) {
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
        targetScoop: stageCfg.targetScoop,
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
        timer: Math.round(getConfig('timeLimit') + (clampedLevel - 1) * 10),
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
    [sdk, lang],
  );

  const initGame = useCallback(() => {
    gameAudio.playCrispClick();
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(chosenStartStage, 0);
    }
  }, [startRun, persistenceEnabled, chosenStartStage]);

  const resetGame = useCallback(() => {
    gameAudio.playCrispClick();
    startRun(1, 0);
  }, [startRun]);

  const startNextLevel = useCallback(() => {
    gameAudio.playCrispClick();
    const cur = gameStateRef.current;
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
  }, [startRun]);

  const quitToMenu = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsAlbumOpen(false);
    setGameState((prev) => ({...prev, status: 'START'}));
  }, []);

  const triggerDamageFlash = useCallback(() => {
    setDamageFlash(true);
    window.setTimeout(() => setDamageFlash(false), 320);
  }, []);

  const triggerScoopFlash = useCallback(
    (
      headline: string,
      points: number,
      tone: ScoopTone,
      cardId?: ScoopCardId,
      isFoil = false,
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
        },
        ...prev.slice(0, 19),
      ]);
      window.setTimeout(() => {
        setShutterFlash((cur) => (cur?.headline === headline ? null : cur));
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
    isAlbumOpen ||
    isPosterOpen ||
    isStudioOpen ||
    isDirectivePickerOpen;
  const showWorldLabels =
    gameState.status === 'PLAYING' &&
    !isGameMenuOpen &&
    !isHowToPlayOpen &&
    !isAlbumOpen &&
    !isPosterOpen &&
    !isStudioOpen &&
    !isDirectivePickerOpen;
  const isMusicPlaying =
    gameState.status === 'PLAYING' || gameState.status === 'LEVEL_COMPLETE';

  const currentStage =
    STAGES[Math.max(0, Math.min(TOTAL_LEVELS - 1, (gameState.level || 1) - 1))];
  const stageDisplayName =
    lang === 'en' ? currentStage.nameEn : currentStage.name;

  const maxAffinityKey = useMemo(() => {
    for (const [k, v] of Object.entries(affinityMap)) {
      if (v >= 5) return k;
    }
    return null;
  }, [affinityMap]);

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
        const updatedShelf = saveTabloidIssue({
          headline:
            gameState.status === 'VICTORY' ? headlineData.title : t.extraTitle,
          cardId: headlineData.featuredCardId,
          foil: foilCards.includes(headlineData.featuredCardId),
          score: gameState.score,
          stageName: stageDisplayName,
        });
        setTabloidShelf(updatedShelf);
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
      ? t.bgmAutoFever
      : bgmMode === 0
        ? 'Noir Jazz'
        : bgmMode === 1
          ? 'Cool Stealth'
          : 'Funk Heist';

  const tickerBg =
    stats.lastHeadlineTone === 'romance'
      ? 'bg-pink-950/90 border-pink-400 text-pink-100'
      : stats.lastHeadlineTone === 'ambush'
        ? 'bg-amber-950/90 border-amber-400 text-amber-100'
        : stats.lastHeadlineTone === 'bribe'
          ? 'bg-yellow-950/90 border-yellow-400 text-yellow-100'
          : stats.lastHeadlineTone === 'justice'
            ? 'bg-sky-950/90 border-sky-400 text-sky-100'
            : stats.lastHeadlineTone === 'blackout'
              ? 'bg-fuchsia-950/95 border-fuchsia-400 text-fuchsia-100'
              : stats.lastHeadlineTone === 'alert'
                ? 'bg-red-950/95 border-red-400 text-red-100'
                : 'bg-emerald-950/90 border-emerald-400 text-emerald-100';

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
  const displayedPaperStamp =
    stampOptions[customStampIdx % stampOptions.length] || undefined;

  const gadgetPillLabel =
    activeGadget === 'auto'
      ? `AUTO 🍪${stats.snacks}${stats.roses > 0 ? ` 🌹${stats.roses}` : ''}${stats.bananas > 0 ? ` 🍌${stats.bananas}` : ''}${stats.decoys > 0 ? ` 🧍${stats.decoys}` : ''}`
      : activeGadget === 'rose'
        ? `🌹×${stats.roses}`
        : activeGadget === 'banana'
          ? `🍌×${stats.bananas}`
          : activeGadget === 'decoy'
            ? `🧍×${stats.decoys}`
            : `🍪×${stats.snacks}`;

  return (
    <div
      className="fixed inset-0 overflow-hidden touch-none flex flex-col bg-[#121324] text-white select-none"
      style={{fontFamily: THEME.fontFamily}}>
      <BackgroundMusic
        url={activeBgmUrl}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
        volume={getConfig('defaultMusicVolume')}
      />

      {/* Top HUD Bar */}
      {gameState.status === 'PLAYING' && (
        <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 sm:px-3 py-1.5 bg-slate-950/95 border-b border-amber-500/40 z-20 shrink-0">
          <div className="flex flex-wrap min-w-0 items-center gap-1 sm:gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px] sm:text-xs font-bold whitespace-nowrap">
              {t.nightLabel(gameState.level, TOTAL_LEVELS)}
            </span>
            <span
              className={`px-1.5 py-0.5 rounded border text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${
                stats.mailboxUnlocked
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-pink-500/20 border-pink-400/50 text-pink-200'
              }`}>
              {t.scoopLabel} {stats.stageScoop}/{stats.targetScoop}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-100 text-[10px] sm:text-xs font-bold whitespace-nowrap">
              {playMode === 'free_chaos'
                ? t.freeChaosBadge
                : formatTime(gameState.timer ?? 0)}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/60 text-rose-200 text-[10px] sm:text-xs font-bold whitespace-nowrap">
              ♥{playMode === 'free_chaos' ? '∞' : (gameState.lives ?? 0)}
            </span>
            {!simpleHud && (
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] sm:text-xs font-extrabold whitespace-nowrap ${alignBadgeClass}`}>
                {alignLabel}
                {stats.fameBonusActive ? '★' : ''}
              </span>
            )}
            {stats.comboMult > 1 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-600/85 border border-amber-300 text-white text-[10px] sm:text-xs font-black whitespace-nowrap flex flex-col gap-0.5">
                <span className="leading-none">
                  {stats.comboMult >= 2.0 ? t.comboViral : t.comboTrending} x
                  {stats.comboMult}
                </span>
                <span className="w-full h-1 rounded-full bg-rose-950 overflow-hidden block">
                  <span
                    className="h-full bg-amber-300 block transition-all duration-100"
                    style={{
                      width: `${Math.round(stats.comboRemainRatio * 100)}%`,
                    }}
                  />
                </span>
              </span>
            )}
            {stats.feverActive && (
              <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-fuchsia-600 to-amber-500 border border-yellow-200 text-white text-[10px] sm:text-xs font-black whitespace-nowrap animate-pulse">
                {t.feverBadge}
              </span>
            )}
            {!simpleHud && stats.allyName && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 border border-emerald-400 text-emerald-100 text-[10px] sm:text-xs font-black whitespace-nowrap max-[540px]:hidden">
                {t.allyBadge(stats.allyName)}
              </span>
            )}
            {!simpleHud && activeDirective && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-900/90 border border-indigo-300 text-indigo-100 text-[10px] sm:text-xs font-black whitespace-nowrap max-[560px]:hidden">
                {getDirectiveMeta(activeDirective)?.icon}{' '}
                {lang === 'en'
                  ? getDirectiveMeta(activeDirective)?.titleEn
                  : getDirectiveMeta(activeDirective)?.titleJa}
              </span>
            )}
            {!simpleHud && stats.bodyguardName && (
              <span className="px-1.5 py-0.5 rounded bg-orange-900/90 border border-orange-400 text-orange-100 text-[10px] sm:text-xs font-black whitespace-nowrap max-[540px]:hidden">
                {t.bodyguardBadge(stats.bodyguardName)}
              </span>
            )}
            {stats.blackoutTimer > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-fuchsia-700/90 border border-pink-300 text-pink-100 text-[10px] sm:text-xs font-black whitespace-nowrap">
                {t.blackoutBadge} {stats.blackoutTimer}s
              </span>
            )}
            {stats.broadcastTimer > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-cyan-800/90 border border-cyan-300 text-cyan-100 text-[10px] sm:text-xs font-black whitespace-nowrap">
                {t.broadcastBadge} {stats.broadcastTimer}s
              </span>
            )}
            {!simpleHud && stats.wantedLevel > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-red-700/90 border border-amber-300 text-amber-200 text-[10px] sm:text-xs font-black whitespace-nowrap animate-pulse">
                {'★'.repeat(stats.wantedLevel)}
              </span>
            )}
            {!simpleHud && (
              <>
                <button
                  type="button"
                  onClick={cycleGadget}
                  title="Q: Switch active gadget"
                  className="px-1.5 py-0.5 rounded bg-yellow-950/90 hover:bg-yellow-900 border border-yellow-400/70 text-yellow-200 text-[10px] sm:text-xs font-extrabold whitespace-nowrap pointer-events-auto">
                  [Q] {gadgetPillLabel}
                </button>
                <button
                  type="button"
                  onClick={cycleLetter}
                  title="R: Switch letter type"
                  className="px-1.5 py-0.5 rounded bg-pink-950/90 hover:bg-pink-900 border border-pink-400/70 text-pink-200 text-[10px] sm:text-xs font-extrabold whitespace-nowrap pointer-events-auto">
                  [R]{' '}
                  {activeLetter === 'love'
                    ? t.letterLove
                    : activeLetter === 'gossip'
                      ? t.letterGossip
                      : t.letterPromo}
                </button>
                <button
                  type="button"
                  onClick={cycleCamera}
                  title="C: Switch camera view"
                  className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-sky-400/60 text-sky-200 text-[10px] sm:text-xs font-extrabold whitespace-nowrap pointer-events-auto max-[460px]:hidden">
                  [C] 📷
                  {cameraPreset === 'wide'
                    ? t.camWide
                    : cameraPreset === 'close'
                      ? t.camClose
                      : t.camNormal}
                </button>
                {!stats.safeOpened && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-pink-400/50 text-pink-200 text-[10px] sm:text-xs font-bold whitespace-nowrap max-[520px]:hidden">
                    {t.safeClueShort(stats.safeClues, stats.safeCluesNeeded)}
                  </span>
                )}
              </>
            )}
            {stats.hasGuardCap && (
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] sm:text-xs font-bold whitespace-nowrap max-[420px]:hidden ${
                  stats.disguiseRank === 2
                    ? 'bg-rose-900/90 border-yellow-300 text-yellow-200'
                    : 'bg-sky-900/90 border-sky-400 text-sky-200'
                }`}>
                {stats.disguiseRank === 2
                  ? t.directorDisguiseShort
                  : t.disguiseShort}{' '}
                {stats.disguiseTimer}s
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setIsGameMenuOpen(true);
            }}
            aria-label="Open menu"
            className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/60 text-amber-200 text-xs font-bold flex items-center gap-1 pointer-events-auto">
            <Settings size={14} />
            Menu
          </button>
        </header>
      )}

      {/* 3D Canvas Container */}
      <div className="flex-1 w-full min-h-0 relative overflow-hidden">
        <Game
          key={gameKey}
          gameState={gameState}
          setGameState={setGameState}
          exitChat={exitChat}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          touchRef={touchRef}
          isPaused={isPaused}
          showWorldLabels={showWorldLabels}
          assistOnRef={assistOnRef}
          lang={lang}
          outfit={selectedOutfit}
          playMode={playMode}
          difficulty={difficulty}
          activeDirective={activeDirective}
          activeGadgetRef={activeGadgetRef}
          activeLetterRef={activeLetterRef}
          cameraPresetRef={cameraPresetRef}
          upgradesRef={upgradesRef}
          onCycleGadget={cycleGadget}
          onCycleLetter={cycleLetter}
          onCycleCamera={cycleCamera}
          onStatsSync={setStats}
          onLaunchBeatChange={setLaunchBeat}
          onDamageFlash={triggerDamageFlash}
          onScoopFlash={triggerScoopFlash}
          onRelationEvent={handleRelationEvent}
          onLiveComment={handleLiveComment}
          onAchievementEvent={handleAchievementEvent}
          onAffinityGain={handleAffinityGain}
          onCareerDelta={handleCareerDelta}
          onStageClearedStats={handleStageClearedStats}
        />

        {/* Stage 4 Helicopter Liftoff & Confetti Parade Celebration Banner */}
        {stats.celebrationActive && gameState.status === 'PLAYING' && (
          <div className="absolute inset-x-4 top-12 flex justify-center pointer-events-none z-30">
            <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-rose-600 via-amber-400 to-emerald-500 text-stone-950 border-2 border-white text-sm sm:text-lg font-black shadow-2xl animate-bounce text-center">
              {t.paradeBanner}
            </div>
          </div>
        )}

        {/* Newly Unlocked Achievement Trophy Toast */}
        {trophyToast && (
          <div className="absolute top-14 inset-x-2 flex justify-center pointer-events-none z-30">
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

        {/* Breaking News Scoop Ticker + Emergency Mission Pill + First-Run 3-Step Guide */}
        {gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen && (
            <div className="absolute top-2 inset-x-2 flex flex-col items-center gap-1 pointer-events-none z-10">
              {showFirstGuide && gameState.level === 1 && !simpleHud && (
                <div className="px-3 py-0.5 rounded-full bg-indigo-950/90 border border-sky-300 text-sky-100 text-[10px] sm:text-[11px] font-black shadow-lg">
                  {stats.mailboxUnlocked
                    ? t.tutStep3
                    : stats.stageScoop > 0
                      ? t.tutStep2
                      : t.tutStep1}
                </div>
              )}
              {stats.activeHappening && (
                <div className="px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-fuchsia-600 border border-yellow-200 text-white text-[11px] font-black shadow-lg animate-pulse">
                  {stats.activeHappening}
                </div>
              )}
              {stats.lastHeadline && (
                <div
                  className={`max-w-lg px-2.5 py-1 rounded-full border text-[11px] sm:text-xs font-bold shadow-md truncate ${tickerBg}`}>
                  {stats.lastHeadline}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-1">
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-black shadow ${
                    stats.missionCompleted
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950/85 border-amber-400/70 text-amber-200'
                  }`}>
                  {stats.missionCompleted
                    ? t.missionDone
                    : `${t.missionPrefix} ${stats.missionLabel}`}
                </span>
                {stats.destinedPairLabel && !stats.destinedPairDone && (
                  <span className="px-2 py-0.5 rounded-full bg-pink-950/90 border border-pink-400/70 text-pink-200 text-[10px] font-black shadow max-[540px]:hidden">
                    {t.destinedPrefix} {stats.destinedPairLabel}
                  </span>
                )}
                {stats.nearbyPrompt && (
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shadow ${
                      stats.liveSnapReady
                        ? 'bg-gradient-to-r from-rose-600 to-amber-500 border-yellow-200 text-white animate-pulse'
                        : 'bg-slate-950/85 border-pink-400/60 text-pink-200'
                    }`}>
                    {stats.nearbyPrompt}
                  </span>
                )}
              </div>
            </div>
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

        {/* Safe-Zone Floor Radar: bottom-right on desktop, top-left (outside touch zones!) on mobile */}
        {gameState.status === 'PLAYING' &&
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

        {/* Camera Shutter Scoop Flash with Rarity + Foil Tag */}
        {shutterFlash &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isAlbumOpen && (
            <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center">
              <div className="absolute inset-0 bg-white/35 animate-pulse" />
              <div className="relative px-4 py-2 rounded-xl bg-stone-950/95 border-2 border-amber-300 text-amber-200 shadow-2xl flex items-center gap-2 -translate-y-10">
                <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black tracking-wider">
                  {t.shutterTag}
                </span>
                {shutterFlash.rarity && (
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-black ${RARITY_STYLE[shutterFlash.rarity].badgeBg}`}>
                    {shutterFlash.rarity}
                  </span>
                )}
                <span className="text-xs sm:text-sm font-black">
                  +{shutterFlash.points}pt
                </span>
                {shutterFlash.isFoil && (
                  <span className="px-1.5 py-0.5 rounded bg-yellow-300 text-stone-950 text-[10px] font-black">
                    ✨FOIL
                  </span>
                )}
                {shutterFlash.isNewCard && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-stone-950 text-[10px] font-black">
                    NEW!
                  </span>
                )}
              </div>
            </div>
          )}

        {/* Launch Beat Badge */}
        {gameState.status === 'PLAYING' && launchBeat && !isGameMenuOpen && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="px-6 py-2.5 rounded-2xl bg-slate-950/90 border-2 border-amber-400 text-amber-300 text-2xl sm:text-3xl font-black tracking-wider shadow-2xl">
              {launchBeat}
            </div>
          </div>
        )}

        {/* Alert / Blackout Vignette */}
        {(damageFlash || stats.alertCount > 0 || stats.blackoutTimer > 0) &&
          gameState.status === 'PLAYING' && (
            <div
              className={`absolute inset-0 pointer-events-none z-10 transition-opacity duration-200 ${
                damageFlash
                  ? 'border-8 border-red-500/80 bg-red-600/25'
                  : stats.alertCount > 0
                    ? 'border-4 border-red-500/45'
                    : 'border-4 border-fuchsia-400/40'
              }`}
            />
          )}

        {/* Two-Thumb Mobile Touch Controls + Mid-Left Ergonomic Quick-Cycle Pills (zero bottom overlap) */}
        {showTouchControls &&
          gameState.status === 'PLAYING' &&
          !isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isAlbumOpen && (
            <>
              <div className="absolute left-2 top-[43%] -translate-y-1/2 z-30 flex flex-col gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  onClick={cycleLetter}
                  className="min-w-[44px] min-h-[44px] px-2 py-1 rounded-xl bg-pink-950/80 border border-pink-400/80 text-pink-100 text-[10px] font-black shadow-md">
                  {activeLetter === 'love'
                    ? t.letterLove
                    : activeLetter === 'gossip'
                      ? t.letterGossip
                      : t.letterPromo}
                </button>
                <button
                  type="button"
                  onClick={cycleGadget}
                  className="min-w-[44px] min-h-[44px] px-2 py-1 rounded-xl bg-amber-950/80 border border-amber-400/80 text-amber-100 text-[10px] font-black shadow-md">
                  {activeGadget === 'auto'
                    ? 'AUTO'
                    : activeGadget === 'rose'
                      ? `🌹${stats.roses}`
                      : activeGadget === 'banana'
                        ? `🍌${stats.bananas}`
                        : activeGadget === 'decoy'
                          ? `🧍${stats.decoys}`
                          : `🍪${stats.snacks}`}
                </button>
              </div>
              <TouchControlsOverlay
                touchRef={touchRef}
                snacks={stats.snacks}
                roses={stats.roses}
                bananas={stats.bananas}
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
                liveSnapReady={stats.liveSnapReady}
                isHiding={stats.isHiding}
                lang={lang}
              />
            </>
          )}

        {/* Desktop Key Hint */}
        {gameState.status === 'PLAYING' &&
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

      {/* START OVERLAY */}
      {gameState.status === 'START' && !autoStartPending && (
        <MenuOverlay tone="neutral" zIndex={40}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#181a2f] border-2 border-amber-400/80 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsAlbumOpen(true);
                  }}
                  className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-full bg-pink-950/80 hover:bg-pink-900 border border-pink-400/70 text-pink-200 text-xs font-black">
                  📸 {t.albumBtn} {albumCount}/{albumTotal}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsStudioOpen(true);
                  }}
                  className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-full bg-indigo-950/80 hover:bg-indigo-900 border border-sky-400/70 text-sky-200 text-xs font-black">
                  {t.studioBtn}
                </button>
              </div>
              <button
                type="button"
                onClick={toggleLanguage}
                className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 border border-amber-400/70 text-amber-200 text-xs font-black">
                {lang === 'ja' ? 'EN' : '日本語'}
              </button>
            </div>
            <h1
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black text-amber-300 text-center leading-tight"
              style={{fontFamily: THEME.headlineFont}}>
              {t.gameTitle}
            </h1>
            <p className="text-slate-200 text-xs sm:text-sm text-center leading-relaxed line-clamp-2">
              {t.startDesc}
            </p>
            <div className="text-[11px] text-amber-200/90 font-bold [@media(max-height:450px)]:hidden">
              👔 {lang === 'en' ? activeOutfitMeta.nameEn : activeOutfitMeta.nameJa} (
              {lang === 'en' ? activeOutfitMeta.perkEn : activeOutfitMeta.perkJa})
            </div>
            {/* Play Mode Toggle (Story vs Endless Free Chaos Sandbox) */}
            <div className="w-full grid grid-cols-2 gap-1.5 [@media(max-height:450px)]:hidden">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setPlayMode('story');
                }}
                className={`py-1.5 px-2 rounded-lg border text-xs font-black transition-all ${
                  playMode === 'story'
                    ? 'bg-pink-500 text-slate-950 border-pink-200 shadow'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
                }`}>
                {t.modeStory}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setPlayMode('free_chaos');
                }}
                className={`py-1.5 px-2 rounded-lg border text-xs font-black transition-all ${
                  playMode === 'free_chaos'
                    ? 'bg-cyan-400 text-slate-950 border-white shadow'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
                }`}>
                {t.modeFree}
              </button>
            </div>
            {/* Difficulty Selector (Casual / Normal / Hell 2x) */}
            <div className="w-full grid grid-cols-3 gap-1.5 [@media(max-height:450px)]:hidden">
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
                  className={`py-1 px-1 rounded-lg border text-[10px] font-black transition-all ${
                    difficulty === dId
                      ? activeCls
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
                  }`}>
                  {dLbl}
                </button>
              ))}
            </div>
            {/* Stage Select & Per-Stage Best Rank/Score Board */}
            <div className="w-full flex flex-col items-center gap-1 [@media(max-height:450px)]:hidden">
              <div className="text-[10px] font-black text-slate-400 tracking-wider">
                {t.stageSelectLabel}
              </div>
              <div className="w-full grid grid-cols-4 gap-1.5">
                {STAGES.map((st) => {
                  const unlocked =
                    playMode === 'free_chaos' || st.level <= maxUnlockedStage;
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
                      }}
                      className={`py-1 px-1 rounded-lg border text-[10px] font-black transition-all flex flex-col items-center leading-tight ${
                        active
                          ? 'bg-amber-400 text-stone-950 border-white shadow'
                          : unlocked
                            ? 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-slate-600'
                            : 'bg-slate-950/70 text-slate-600 border-slate-800 cursor-not-allowed'
                      }`}>
                      <span>
                        {unlocked ? `N${st.level}` : `🔒N${st.level}`}
                        {rec ? ` [${rec.rank}]` : ''}
                      </span>
                      {rec && (
                        <span className="text-[8px] opacity-85">
                          {rec.bestScore}pt/{rec.bestTimeSec}s
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={initGame}
                autoFocus
                data-testid="start-button"
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 hover:from-pink-400 hover:to-amber-400 text-slate-950 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm transition-colors flex items-center justify-center gap-2 shadow-lg">
                <Play size={20} />
                {t.startBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-500 text-amber-100 font-bold text-sm sm:text-base [@media(max-height:450px)]:text-sm transition-colors flex items-center justify-center gap-2">
                <Info size={18} />
                {t.howToPlayBtn}
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* GAME MENU / PAUSE OVERLAY (with Floor Radar Overview!) */}
      {isGameMenuOpen && gameState.status === 'PLAYING' && (
        <MenuOverlay tone="neutral" zIndex={40}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#181a2f] border-2 border-amber-400/80 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-2.5 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-2xl [@media(max-height:450px)]:text-base font-black text-amber-300 leading-tight truncate">
                {t.menuTitle}
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSimpleHud((v) => !v);
                  }}
                  className={`min-h-[36px] px-2 py-1 rounded-lg border text-xs font-black ${
                    simpleHud
                      ? 'bg-emerald-900 border-emerald-400 text-emerald-100'
                      : 'bg-slate-800 hover:bg-slate-700 border-slate-500 text-slate-200'
                  }`}>
                  {t.simpleHudLabel}
                  {simpleHud ? t.simpleHudOn : t.simpleHudOff}
                </button>
                <button
                  type="button"
                  onClick={cycleCamera}
                  className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-400/70 text-sky-200 text-xs font-black">
                  📷
                  {cameraPreset === 'wide'
                    ? t.camWide
                    : cameraPreset === 'close'
                      ? t.camClose
                      : t.camNormal}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsAlbumOpen(true);
                  }}
                  className="min-h-[36px] px-2 py-1 rounded-lg bg-pink-950/90 hover:bg-pink-900 border border-pink-400/70 text-pink-200 text-xs font-black">
                  📸 {albumCount}/{albumTotal}
                </button>
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-400/70 text-amber-200 text-xs font-black">
                  {lang === 'ja' ? 'EN' : '日本語'}
                </button>
              </div>
            </div>

            {/* Floor Radar Tactical Overview in Pause Menu */}
            <div className="w-full flex items-center gap-3 bg-slate-900/80 border border-slate-700 rounded-xl p-2 [@media(max-height:450px)]:hidden">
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

            {/* ONLY Resume is full-width */}
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 shadow-md">
              <Play size={18} />
              {t.resumeBtn}
            </button>
            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  startRun(
                    gameStateRef.current.level,
                    levelStartScoreRef.current,
                  );
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                <RotateCw size={16} />
                {t.retryNightBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                <Info size={16} />
                {t.howToShort}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = gameAudio.toggleMute();
                  setSfxMuted(next);
                  if (!next) gameAudio.playCrispClick();
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                {sfxMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                SFX: {sfxMuted ? 'Off' : 'On'}
              </button>
              <button
                type="button"
                onClick={cycleBgmTrack}
                className="min-h-[48px] px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 truncate">
                {musicMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span className="truncate">
                  {t.bgmLabel} {bgmLabelText}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                  assistOn
                    ? 'bg-emerald-900/80 border-emerald-400 text-emerald-100'
                    : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200'
                }`}>
                <Zap size={16} />
                Assist: {assistOn ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={quitToMenu}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/70 text-rose-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5">
                <Home size={16} />
                {t.toTitleBtn}
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* HOW TO PLAY OVERLAY */}
      {isHowToPlayOpen && (
        <MenuOverlay tone="neutral" zIndex={50}>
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

      {/* COLLECTIBLE ARCHIVE MODAL: TABBED ALBUM + WARDROBE + SECRET SHOP + TROPHIES */}
      {isAlbumOpen && (
        <MenuOverlay tone="neutral" zIndex={50}>
          <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121324] border-2 border-amber-400/90 rounded-2xl p-4 [@media(max-height:450px)]:p-2.5 gap-2.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-xl font-black text-amber-300 truncate">
                {t.albumTitle}
              </h2>
              <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-pink-500/25 border border-pink-400 text-pink-200 text-xs font-black">
                {albumCount}/{albumTotal} (✨{foilCards.length})
              </span>
            </div>

            {/* 6-Tab Switcher: Album / Cast / Shelf / Shop / Trophies / Career Stats */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
              {(
                [
                  ['album', t.tabAlbum, 'bg-pink-500 text-stone-950 border-pink-200'],
                  ['cast', t.tabCast, 'bg-rose-400 text-stone-950 border-rose-100'],
                  ['shelf', t.tabShelf, 'bg-sky-400 text-stone-950 border-sky-100'],
                  ['shop', t.tabShop, 'bg-amber-400 text-stone-950 border-yellow-100'],
                  ['trophies', t.tabTrophies, 'bg-emerald-400 text-stone-950 border-emerald-100'],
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
                  className={`py-1.5 px-1 rounded-lg border text-[10px] sm:text-xs font-black transition-all truncate ${
                    archiveTab === tabKey
                      ? activeCls
                      : 'bg-slate-800 text-slate-300 border-slate-600'
                  }`}>
                  {label}
                </button>
              ))}
            </div>

            {archiveTab === 'album' && (
              <>
                {albumCount === albumTotal && (
                  <div className="px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-rose-500 text-stone-950 text-xs font-black text-center">
                    🏆 {t.albumCompleteBadge}
                  </div>
                )}

                <div className="relative">
                  <NewspaperScoopPhoto
                    cardId={selectedAlbumCard}
                    lang={lang}
                    large
                    locked={!unlockedCards.includes(selectedAlbumCard)}
                    foil={foilCards.includes(selectedAlbumCard)}
                  />
                  {unlockedCards.includes(selectedAlbumCard) && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsPosterOpen(true);
                      }}
                      className="absolute bottom-9 right-2 px-2.5 py-1 rounded-full bg-stone-950/90 hover:bg-amber-400 hover:text-stone-950 border border-amber-300 text-amber-200 text-[10px] font-black shadow-lg transition-colors">
                      {t.posterBtn}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SCOOP_CARDS.map((card) => {
                    const isUnlocked = unlockedCards.includes(card.id);
                    const isFoil = foilCards.includes(card.id);
                    const isSelected = selectedAlbumCard === card.id;
                    const rStyle = RARITY_STYLE[card.rarity];
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSelectedAlbumCard(card.id);
                        }}
                        className={`p-1.5 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                          isSelected
                            ? `${rStyle.border} bg-slate-800 ring-2 ring-amber-300`
                            : isFoil
                              ? 'border-yellow-400/80 bg-amber-950/35 hover:bg-slate-800'
                              : isUnlocked
                                ? 'border-slate-600 bg-slate-900/90 hover:bg-slate-800'
                                : 'border-slate-800 bg-slate-950/90 opacity-75'
                        }`}>
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`px-1.5 py-0 rounded text-[9px] font-black border ${rStyle.badgeBg}`}>
                            {card.rarity}
                          </span>
                          <span className="text-[10px]">
                            {isFoil ? '✨' : isUnlocked ? '📸' : '🔒'}
                          </span>
                        </div>
                        <div className="text-[10px] font-bold text-slate-100 truncate">
                          {isUnlocked
                            ? lang === 'en'
                              ? card.titleEn
                              : card.titleJa
                            : t.albumLocked}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-slate-700 pt-2 space-y-1.5">
                  <div className="text-xs font-black text-amber-200">
                    {t.wardrobeTitle}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PLAYER_OUTFITS.map((out) => {
                      const unlocked = albumCount >= out.unlockCount;
                      const equipped = selectedOutfit === out.id;
                      return (
                        <button
                          key={out.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => equipOutfit(out.id)}
                          className={`p-1.5 rounded-lg border text-left transition-all flex flex-col gap-0.5 ${
                            equipped
                              ? 'border-amber-300 bg-amber-500/20 ring-1 ring-amber-300'
                              : unlocked
                                ? 'border-slate-600 bg-slate-900 hover:bg-slate-800'
                                : 'border-slate-800 bg-slate-950/80 opacity-55 cursor-not-allowed'
                          }`}>
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                              style={{backgroundColor: out.clothesColor}}
                            />
                            <span className="text-[9px] font-black text-amber-200">
                              {equipped
                                ? t.equippedTag
                                : unlocked
                                  ? t.equipBtn
                                  : `🔒${out.unlockCount}`}
                            </span>
                          </div>
                          <div className="text-[10px] font-extrabold text-white truncate">
                            {lang === 'en' ? out.nameEn : out.nameJa}
                          </div>
                          <div className="text-[9px] text-slate-300 truncate">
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
              </>
            )}

            {/* CAST PROFILE DOSSIER & AFFINITY HEARTS */}
            {archiveTab === 'cast' && (
              <div className="space-y-1.5">
                {CAST_PROFILES.map((ch) => {
                  const hearts = affinityMap[ch.key] ?? 0;
                  return (
                    <div
                      key={ch.key}
                      className="p-2 rounded-xl bg-slate-900 border border-slate-700 flex items-start gap-2">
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
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* WEEKLY TABLOID BACK-ISSUE COVER SHELF (UP TO 6 PAST FRONT PAGES!) */}
            {archiveTab === 'shelf' && (
              <div className="space-y-2">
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
                        <NewspaperScoopPhoto
                          cardId={iss.cardId}
                          lang={lang}
                          foil={iss.foil}
                          customStamp={iss.customStamp}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            gameAudio.playConfirmSelect();
                            downloadScoopPosterPng({
                              cardId: iss.cardId,
                              lang,
                              foil: iss.foil,
                              customStamp: iss.customStamp,
                              headline: iss.headline,
                            });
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

            {/* SECRET BACK-ALLEY UPGRADE SHOP (earned scoop points only!) */}
            {archiveTab === 'shop' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-950/60 border border-amber-400/70">
                  <span className="text-xs font-black text-amber-200">
                    {t.bankLabel}
                  </span>
                  <span className="text-base font-black text-yellow-300">
                    {scoopBank} pt
                  </span>
                </div>
                <div className="space-y-2">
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

            {/* CHALLENGE TROPHIES / ACHIEVEMENTS TAB */}
            {archiveTab === 'trophies' && (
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
            )}

            {/* CAREER STATS DASHBOARD & SAFE 2-STEP RESET */}
            {archiveTab === 'stats' && (
              <div className="space-y-2.5">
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
                      [
                        t.statsSRankRate,
                        `${Math.round(
                          (Object.values(stageRecords).filter(
                            (r) => r.rank === 'S',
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

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setConfirmResetStep(false);
                setIsAlbumOpen(false);
              }}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm sm:text-base transition-colors">
              {t.closeBtn}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* FULLSCREEN COLLECTOR FRONT-PAGE NEWSPAPER POSTER MODAL (WITH PNG EXPORT!) */}
      {isPosterOpen && (
        <MenuOverlay tone="neutral" zIndex={60}>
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
            <NewspaperScoopPhoto
              cardId={selectedAlbumCard}
              lang={lang}
              large
              foil={foilCards.includes(selectedAlbumCard)}
            />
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
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  downloadScoopPosterPng({
                    cardId: selectedAlbumCard,
                    lang,
                    foil: foilCards.includes(selectedAlbumCard),
                  });
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-sm sm:text-base shadow">
                {t.savePngBtn}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsPosterOpen(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-sm sm:text-base">
                {t.posterClose}
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* LEVEL COMPLETE */}
      {gameState.status === 'LEVEL_COMPLETE' && (
        <MenuOverlay tone="victory" zIndex={40}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#f6eedc] text-stone-900 border-4 border-stone-900 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full border-b-2 border-stone-900 pb-1 flex justify-between items-center text-[11px] font-black tracking-wider">
              <span>{t.extraHeader}</span>
              <span>
                {stageDisplayName} {t.stageCleared}
              </span>
            </div>
            <h2
              className="text-lg sm:text-xl [@media(max-height:450px)]:text-base font-black text-center leading-tight"
              style={{fontFamily: THEME.headlineFont}}>
              {t.extraTitle}
            </h2>
            <NewspaperScoopPhoto
              cardId={displayedPaperCard}
              lang={lang}
              foil={foilCards.includes(displayedPaperCard)}
              customStamp={displayedPaperStamp}
            />
            {/* Custom Front-Page Newspaper Editor Bar */}
            <div className="w-full flex items-center justify-between gap-1.5 bg-stone-900/10 border border-stone-800/30 rounded-lg px-2 py-1 [@media(max-height:450px)]:hidden">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setCustomPhotoIdx((i) => i + 1);
                }}
                className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-amber-200 text-[10px] font-black">
                {t.editorPhotoBtn} ({(customPhotoIdx % Math.max(1, customPhotoPool.length)) + 1}/
                {customPhotoPool.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setCustomStampIdx((i) => i + 1);
                }}
                className="px-2 py-0.5 rounded bg-rose-700 hover:bg-rose-600 text-white text-[10px] font-black">
                {t.editorStampBtn} {displayedPaperStamp ?? 'AUTO'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  downloadScoopPosterPng({
                    cardId: displayedPaperCard,
                    lang,
                    foil: foilCards.includes(displayedPaperCard),
                    customStamp: displayedPaperStamp,
                    headline: t.extraTitle,
                  });
                }}
                className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-black">
                {t.savePngBtn}
              </button>
            </div>
            <ScandalWebChart
              links={relationLinks}
              lang={lang}
              title={t.scandalWebTitle}
            />
            {topScoops.length > 0 && (
              <div className="w-full border border-stone-800/40 bg-stone-900/5 rounded-lg p-1.5 space-y-1 [@media(max-height:450px)]:hidden">
                <div className="text-[10px] font-black text-stone-600 uppercase tracking-wider">
                  {t.topHeadlinesLabel}
                </div>
                {topScoops.slice(0, 2).map((sc, idx) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold border-t border-stone-800/15 pt-0.5">
                    <span className="truncate">
                      {idx + 1}. {sc.headline}
                    </span>
                    <span className="shrink-0 text-rose-700 font-black">
                      +{sc.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="w-full flex items-center justify-around bg-stone-900 text-amber-300 rounded-lg py-1.5 px-2 text-xs font-black">
              <span>{gameState.score}pt</span>
              <span>{alignLabel}</span>
              <span>♥{stats.coupleCount}</span>
              <span>💔{stats.triangleCount}</span>
              <span>📸{albumCount}/{albumTotal}</span>
            </div>
            <button
              type="button"
              autoFocus
              data-testid="start-button"
              onClick={startNextLevel}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-base sm:text-lg flex items-center justify-center gap-2 shadow-lg">
              <Play size={20} />
              {t.nextFloorBtn}
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* VICTORY */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay tone="victory" zIndex={40}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#f6eedc] text-stone-900 border-4 border-stone-900 rounded-xl p-4 [@media(max-height:450px)]:p-3 gap-2 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="w-full border-y-2 border-stone-900 py-1 flex justify-between items-center text-[10px] sm:text-[11px] font-black gap-1">
              <span className="truncate">{t.morningHeader}</span>
              <span className="shrink-0 px-2 py-0.5 bg-rose-700 text-white rounded">
                {headlineData.badge}
              </span>
            </div>
            <h1
              className="text-lg sm:text-xl [@media(max-height:450px)]:text-base font-black text-center leading-snug"
              style={{fontFamily: THEME.headlineFont}}>
              {headlineData.title}
            </h1>

            <NewspaperScoopPhoto
              cardId={displayedPaperCard}
              lang={lang}
              foil={foilCards.includes(displayedPaperCard)}
              customStamp={displayedPaperStamp}
            />

            {/* Custom Front-Page Newspaper Editor Bar */}
            <div className="w-full flex items-center justify-between gap-1.5 bg-stone-900/10 border border-stone-800/30 rounded-lg px-2 py-1 [@media(max-height:450px)]:hidden">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setCustomPhotoIdx((i) => i + 1);
                }}
                className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-amber-200 text-[10px] font-black">
                {t.editorPhotoBtn} ({(customPhotoIdx % Math.max(1, customPhotoPool.length)) + 1}/
                {customPhotoPool.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setCustomStampIdx((i) => i + 1);
                }}
                className="px-2 py-0.5 rounded bg-rose-700 hover:bg-rose-600 text-white text-[10px] font-black">
                {t.editorStampBtn} {displayedPaperStamp ?? 'AUTO'}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  downloadScoopPosterPng({
                    cardId: displayedPaperCard,
                    lang,
                    foil: foilCards.includes(displayedPaperCard),
                    customStamp: displayedPaperStamp,
                    headline: headlineData.title,
                  });
                }}
                className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-black">
                {t.savePngBtn}
              </button>
            </div>

            <p className="text-[11px] sm:text-xs text-stone-700 text-center font-medium [@media(max-height:450px)]:hidden">
              {headlineData.sub}
            </p>
            <ScandalWebChart
              links={relationLinks}
              lang={lang}
              title={t.scandalWebTitle}
            />
            {topScoops.length > 0 && (
              <div className="w-full border-2 border-stone-900/70 bg-amber-50/70 rounded-lg p-1.5 space-y-0.5 [@media(max-height:450px)]:hidden">
                <div className="text-[10px] font-black text-rose-800 tracking-wider border-b border-stone-900/30 pb-0.5">
                  {t.topEventsLabel(topScoops.length)}
                </div>
                {topScoops.map((sc, idx) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="truncate">
                      {t.reportPrefix(idx + 1)}
                      {sc.headline}
                    </span>
                    <span className="shrink-0 text-rose-700 font-black">
                      +{sc.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="w-full flex items-center justify-around bg-stone-900 text-amber-300 rounded-lg py-1.5 px-2 text-xs font-black">
              <span className="flex items-center gap-1">
                <Trophy size={15} />
                {gameState.score}pt
              </span>
              <span>{alignLabel}</span>
              <span>♥{gameState.coupleTotal ?? 0}</span>
              <span>💔{gameState.triangleTotal ?? 0}</span>
            </div>
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                data-testid="start-button"
                onClick={resetGame}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg">
                <RotateCw size={16} />
                {t.playAgainBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setSelectedAlbumCard(headlineData.featuredCardId);
                  setIsAlbumOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg">
                📸 {t.albumBtn} {albumCount}/{albumTotal}
              </button>
            </div>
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

      {/* 3D PHOTO STUDIO MODAL */}
      {isStudioOpen && (
        <PhotoStudioModal
          lang={lang}
          initialOutfit={selectedOutfit}
          unlockedCount={albumCount}
          onClose={() => setIsStudioOpen(false)}
        />
      )}

      {/* GAME OVER OVERLAY */}
      {gameState.status === 'GAME_OVER' && (
        <MenuOverlay tone="danger" zIndex={40}>
          <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#1f121b] border-2 border-rose-500 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <h1
              className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black text-rose-400 text-center leading-tight"
              style={{fontFamily: THEME.headlineFont}}>
              {t.gameOverTitle}
            </h1>
            <p className="text-sm text-rose-100 text-center font-medium">
              {gameState.failReason ?? t.defaultFail}
            </p>
            <div className="text-amber-300 font-black text-base">
              {t.earnedScore}：{gameState.score} pt ({alignLabel})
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
      )}
    </div>
  );
}
