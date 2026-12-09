import React from 'react';
import {STAGES, THEME} from './constants';
import {getText} from './i18n';
import {
  NewspaperScoopPhoto,
  download4PanelComicPng,
  downloadGrandDiplomaPng,
  downloadPhoneWallpaperPng,
  downloadScoopPosterPng,
} from './NewspaperPhoto';
import {ROADMAP_BATCHES, getTotalRoadmapImplemented} from './roadmapTracker';
import {
  ACHIEVEMENTS,
  CAST_PROFILES,
  DAILY_REWARDS,
  ENDINGS_CATALOG,
  MAX_SPONSOR_CLAIMS_PER_DAY,
  generateMixedHeadline,
  generateRandomTabloidHeadline,
  getScoopCardMeta,
  type DailyLoginState,
  type DailyMissionMeta,
} from './scoopAlbum';
import type {
  AchievementId,
  CareerStats,
  DailyMissionState,
  EndingId,
  Lang,
  MvpSummary,
  PaperStyle,
  RelationLink,
  ScoopCardId,
  ScoopFeedItem,
  StageRecord,
  TabloidIssue,
} from './types';
import {formatTime} from './utils';
import {MenuOverlay, gameAudio} from './utils/helper';

export function PaperStyleSwatches({
  paperStyle,
  lang,
  onChange,
}: {
  paperStyle: PaperStyle;
  lang: Lang;
  onChange: (ps: PaperStyle) => void;
}) {
  const styles: Array<{id: PaperStyle; bg: string; labelJa: string; labelEn: string}> = [
    {id: 'vintage', bg: '#f6eedc', labelJa: 'レトロ新聞', labelEn: 'Vintage'},
    {id: 'white', bg: '#ffffff', labelJa: '純白紙', labelEn: 'White'},
    {id: 'pink', bg: '#fecdd3', labelJa: '恋色ピンク', labelEn: 'Pink'},
    {id: 'sakura_special', bg: '#f472b6', labelJa: '夜桜特別紙', labelEn: 'Sakura'},
    {id: 'cyber_tabloid', bg: '#0891b2', labelJa: 'サイバー黒紙', labelEn: 'Cyber'},
    {id: 'vip_gold', bg: '#18181b', labelJa: 'VIPゴールド', labelEn: 'VIP Gold'},
  ];
  return (
    <div className="flex items-center gap-1.5">
      {styles.map((ps) => (
        <button
          key={ps.id}
          type="button"
          title={lang === 'en' ? ps.labelEn : ps.labelJa}
          aria-label={lang === 'en' ? ps.labelEn : ps.labelJa}
          onClick={() => {
            gameAudio.playCrispClick();
            onChange(ps.id);
          }}
          className={`w-7 h-7 rounded-full border-2 transition-transform active:scale-90 ${
            paperStyle === ps.id
              ? 'ring-2 ring-amber-400 border-white scale-110'
              : 'border-stone-500'
          }`}
          style={{backgroundColor: ps.bg}}
        />
      ))}
    </div>
  );
}

export function ScandalWebChart({
  links,
  lang,
  title,
  isDarkPaper = false,
}: {
  links: RelationLink[];
  lang: Lang;
  title: string;
  isDarkPaper?: boolean;
}) {
  if (links.length === 0) return null;
  const shown = links.slice(0, 3);
  return (
    <div
      className={`w-full border rounded-lg p-2 space-y-1 ${
        isDarkPaper
          ? 'border-pink-400/50 bg-slate-900/90 text-slate-100'
          : 'border-stone-800/50 bg-rose-50/90 text-stone-900'
      }`}>
      <div
        className={`text-[11px] font-black tracking-wider ${
          isDarkPaper ? 'text-pink-300' : 'text-rose-900'
        }`}>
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
          const nodeCls = isDarkPaper
            ? 'bg-slate-800 border-slate-600 text-slate-100'
            : 'bg-white border-stone-400 text-stone-900';
          return (
            <div
              key={lk.id}
              className="flex items-center justify-between gap-1 text-[10px] font-black">
              <span className={`px-1.5 py-0.5 rounded border truncate max-w-[36%] ${nodeCls}`}>
                {lk.from}
              </span>
              <span className={`px-1.5 py-0.5 rounded-full text-[9px] shrink-0 ${pillCls}`}>
                {arrow}
              </span>
              <span className={`px-1.5 py-0.5 rounded border truncate max-w-[36%] ${nodeCls}`}>
                {lk.to}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function NewspaperExtrasPanel({
  lang,
  isVictory,
  isDarkPaper,
  paperSubBoxCls,
  paperMutedTextCls,
  displayedPaperCard,
  displayedPaperStamp,
  customPhotoIdx,
  customPhotoPoolLen,
  digestPlaying,
  gachaHeadline,
  fallbackHeadline,
  foil,
  penName,
  paperName,
  paperStyle,
  relationLinks,
  mvpSummary,
  timelineEvents,
  readerMails,
  topScoops,
  onSwapPhoto,
  onToggleDigest,
  onCycleStamp,
  onHeadlineChange,
  onOpenComic,
  onOpenParade,
  onOpenCredits,
  onOpenTheater,
  onCopySummary,
}: {
  lang: Lang;
  isVictory: boolean;
  isDarkPaper: boolean;
  paperSubBoxCls: string;
  paperMutedTextCls: string;
  displayedPaperCard: ScoopCardId;
  displayedPaperStamp?: string;
  customPhotoIdx: number;
  customPhotoPoolLen: number;
  digestPlaying: boolean;
  gachaHeadline: string;
  fallbackHeadline: string;
  foil: boolean;
  penName: string;
  paperName: string;
  paperStyle: PaperStyle;
  relationLinks: RelationLink[];
  mvpSummary: MvpSummary | null;
  timelineEvents: ScoopFeedItem[];
  readerMails: Array<{author: string; text: string}>;
  topScoops: ScoopFeedItem[];
  onSwapPhoto: () => void;
  onToggleDigest: () => void;
  onCycleStamp: () => void;
  onHeadlineChange: (v: string) => void;
  onOpenComic: () => void;
  onOpenParade?: () => void;
  onOpenCredits?: () => void;
  onOpenTheater?: () => void;
  onCopySummary: () => void;
}) {
  const t = getText(lang);
  return (
    <div className="w-full space-y-2">
      <div className={`w-full flex flex-wrap items-center justify-between gap-1.5 border rounded-lg p-2 ${paperSubBoxCls}`}>
        <button
          type="button"
          onClick={onSwapPhoto}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-200 text-[11px] font-black">
          {t.editorPhotoBtn} ({(customPhotoIdx % Math.max(1, customPhotoPoolLen)) + 1}/{customPhotoPoolLen})
        </button>
        <button
          type="button"
          onClick={onToggleDigest}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-indigo-800 hover:bg-indigo-700 text-sky-100 text-[11px] font-black">
          {digestPlaying ? t.digestStopBtn : t.digestBtn}
        </button>
        <button
          type="button"
          onClick={onCycleStamp}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-[11px] font-black">
          {t.editorStampBtn} {displayedPaperStamp ?? (lang === 'en' ? 'AUTO' : '自動')}
        </button>
        <button
          type="button"
          onClick={() => {
            gameAudio.playCrispClick();
            onHeadlineChange(generateRandomTabloidHeadline(lang));
          }}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black">
          {t.headlineGachaBtn}
        </button>
        <button
          type="button"
          onClick={() => {
            gameAudio.playCrispClick();
            onHeadlineChange(generateMixedHeadline(lang));
          }}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-fuchsia-700 hover:bg-fuchsia-600 text-white text-[11px] font-black">
          {t.headlineMixerBtn}
        </button>
        <button
          type="button"
          onClick={onOpenComic}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-[11px] font-black">
          {t.comic4Btn}
        </button>
        <button
          type="button"
          onClick={() => {
            gameAudio.playConfirmSelect();
            downloadScoopPosterPng({
              cardId: displayedPaperCard,
              lang,
              foil,
              customStamp: displayedPaperStamp,
              headline: gachaHeadline || fallbackHeadline,
              penName,
              paperName,
              paperStyle,
            });
          }}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-[11px] font-black">
          {t.savePngBtn}
        </button>
        <button
          type="button"
          onClick={() => {
            gameAudio.playConfirmSelect();
            downloadPhoneWallpaperPng({
              cardId: displayedPaperCard,
              lang,
              foil,
              customStamp: displayedPaperStamp,
              headline: gachaHeadline || fallbackHeadline,
              penName,
              paperName,
              paperStyle,
            });
          }}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-[11px] font-black">
          {t.wallpaperPngBtn}
        </button>
        <button
          type="button"
          onClick={onCopySummary}
          className="min-h-[34px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 text-[11px] font-black">
          {t.shareReportBtn}
        </button>
        <input
          type="text"
          value={gachaHeadline}
          maxLength={36}
          onChange={(e) => onHeadlineChange(e.target.value)}
          placeholder={t.headlineCustomPlaceholder}
          className={`w-full mt-1 min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-bold select-text ${
            isDarkPaper
              ? 'bg-slate-950 text-amber-100 border-slate-600 placeholder:text-slate-400'
              : 'bg-white text-stone-900 border-stone-500'
          }`}
        />
      </div>

      {isVictory && onOpenParade && onOpenCredits && onOpenTheater && (
        <div className="w-full grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onOpenParade}
            className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 via-amber-400 to-emerald-500 text-stone-950 font-black text-[11px] shadow truncate">
            {lang === 'en' ? '🎊 Parade' : '🎊 パレード'}
          </button>
          <button
            type="button"
            onClick={onOpenCredits}
            className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-gradient-to-r from-indigo-500 via-sky-400 to-amber-300 text-stone-950 font-black text-[11px] shadow truncate">
            {lang === 'en' ? '🎬 Credits' : '🎬 エンドロール'}
          </button>
          <button
            type="button"
            onClick={onOpenTheater}
            className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-rose-400 text-stone-950 font-black text-[11px] shadow truncate">
            {t.theaterBtn}
          </button>
        </div>
      )}

      <ScandalWebChart
        links={relationLinks}
        lang={lang}
        title={t.scandalWebTitle}
        isDarkPaper={isDarkPaper}
      />

      {mvpSummary && (
        <div
          className={`w-full border-2 rounded-lg p-2 space-y-0.5 ${
            isDarkPaper
              ? 'border-amber-400/70 bg-slate-900/90 text-amber-100'
              : 'border-amber-700/70 bg-amber-50/95 text-stone-900'
          }`}>
          <div
            className={`flex items-center justify-between text-[11px] font-black ${
              isDarkPaper ? 'text-amber-300' : 'text-amber-900'
            }`}>
            <span>{t.mvpCardTitle}</span>
            <span className={isDarkPaper ? 'text-pink-300' : 'text-rose-700'}>
              {lang === 'en' ? mvpSummary.nameEn : mvpSummary.nameJa}
            </span>
          </div>
          <div className={`text-[11px] font-bold italic ${isDarkPaper ? 'text-slate-200' : 'text-stone-800'}`}>
            {lang === 'en' ? mvpSummary.quoteEn : mvpSummary.quoteJa}
          </div>
        </div>
      )}

      {timelineEvents.length > 0 && (
        <div
          className={`w-full border rounded-lg p-2 space-y-1 ${
            isDarkPaper
              ? 'border-slate-600 bg-slate-900/85 text-slate-100'
              : 'border-stone-800/40 bg-amber-100/80 text-stone-800'
          }`}>
          <div className={`text-[10px] font-black ${paperMutedTextCls}`}>
            {t.timelineTitle}
          </div>
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-black">
            {timelineEvents.map((ev, i) => (
              <span
                key={ev.id}
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border max-w-[140px] truncate ${
                  isDarkPaper
                    ? 'bg-slate-800 border-slate-600 text-slate-100'
                    : 'bg-white border-stone-400 text-stone-900'
                }`}>
                <span className={`font-mono ${isDarkPaper ? 'text-pink-300' : 'text-rose-700'}`}>
                  {formatTime(ev.elapsedSec ?? 0)}
                </span>
                <span className="truncate">{ev.headline.slice(0, 12)}</span>
                {i < timelineEvents.length - 1 && (
                  <span className="opacity-50 ml-0.5">{'→'}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className={`w-full border rounded-lg p-2 space-y-0.5 ${paperSubBoxCls}`}>
        <div className={`text-[11px] font-black ${paperMutedTextCls}`}>
          {t.readerMailTitle}
        </div>
        {readerMails.map((rm, idx) => (
          <div key={idx} className="text-[10px] leading-snug">
            <span className="font-black text-rose-500">{rm.author}: </span>
            <span>{rm.text}</span>
          </div>
        ))}
      </div>

      {topScoops.length > 0 && (
        <div className={`w-full border rounded-lg p-2 space-y-1 ${paperSubBoxCls}`}>
          <div className={`text-[11px] font-black tracking-wider ${isVictory ? 'text-rose-500' : paperMutedTextCls}`}>
            {isVictory ? t.topEventsLabel(topScoops.length) : t.topHeadlinesLabel}
          </div>
          {(isVictory ? topScoops : topScoops.slice(0, 2)).map((sc, idx) => (
            <div
              key={sc.id}
              className="flex items-center justify-between gap-2 text-[11px] font-bold border-t border-current/15 pt-0.5">
              <span className="truncate">
                {isVictory ? t.reportPrefix(idx + 1) : `${idx + 1}. `}
                {sc.headline}
              </span>
              <span className="shrink-0 text-rose-500 font-black">
                +{sc.points}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SponsorBreakModal({
  lang,
  countdown,
  claimsToday,
  onClaim,
  onClose,
}: {
  lang: Lang;
  countdown: number;
  claimsToday: number;
  onClaim: () => void;
  onClose: () => void;
}) {
  const t = getText(lang);
  const reachedCap = claimsToday >= MAX_SPONSOR_CLAIMS_PER_DAY;
  return (
    <MenuOverlay tone="neutral" zIndex={60} onBackdropClick={onClose}>
      <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#15182e] border-2 border-amber-400 rounded-2xl p-5 gap-3 shadow-2xl">
        <h2 className="text-lg sm:text-xl font-black text-amber-300 text-center">
          {t.sponsorModalTitle}
        </h2>
        <p className="text-xs text-slate-300 text-center">
          {t.sponsorModalSub} ({claimsToday}/{MAX_SPONSOR_CLAIMS_PER_DAY})
        </p>
        <div
          data-ad-slot="rewarded-video-container"
          className="w-full h-28 rounded-xl border-2 border-dashed border-amber-400/70 bg-gradient-to-br from-slate-900 via-indigo-950 to-pink-950 flex flex-col items-center justify-center p-3 text-center gap-1">
          <span className="text-2xl">📺✨</span>
          <span className="text-xs font-black text-amber-200">
            {reachedCap
              ? lang === 'en'
                ? 'Daily bonus limit reached (3/3) — come back tomorrow!'
                : '本日のボーナス上限（3/3回）に達しました！また明日受け取れます！'
              : countdown > 0
                ? lang === 'en'
                  ? `Sponsor preview ready in ${countdown}s...`
                  : `スポンサー特典解放まであと ${countdown} 秒...`
                : lang === 'en'
                  ? 'Reward Ready to Claim! (1-Run 1.3x Boost)'
                  : '特典の受け取り準備完了！（次の1プレイ1.3倍）'}
          </span>
        </div>
        <button
          type="button"
          disabled={countdown > 0 || reachedCap}
          onClick={onClaim}
          className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base transition-all ${
            countdown > 0 || reachedCap
              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
              : 'bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-stone-950 shadow-lg'
          }`}>
          {reachedCap
            ? lang === 'en'
              ? '✅ Claimed All Today (3/3)'
              : '✅ 本日分受取済み (3/3)'
            : t.sponsorClaimBtn}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function DailyStampModal({
  lang,
  dailyLogin,
  canClaimDaily,
  todaysMissions,
  dailyMissions,
  isWeekend,
  onClaimDaily,
  onClose,
}: {
  lang: Lang;
  dailyLogin: DailyLoginState;
  canClaimDaily: boolean;
  todaysMissions: DailyMissionMeta[];
  dailyMissions: DailyMissionState;
  isWeekend: boolean;
  onClaimDaily: () => void;
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="neutral" zIndex={60} onBackdropClick={onClose}>
      <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#15182e] border-2 border-amber-400 rounded-2xl p-5 gap-3 shadow-2xl">
        <h2 className="text-lg sm:text-xl font-black text-amber-300 text-center">
          {t.dailyTitle}
        </h2>
        <div className="w-full grid grid-cols-4 gap-1.5">
          {DAILY_REWARDS.map((dr) => {
            const stamped = dr.day <= dailyLogin.dayCount;
            const isNext =
              canClaimDaily &&
              dr.day === (dailyLogin.dayCount >= 7 ? 1 : dailyLogin.dayCount + 1);
            return (
              <div
                key={dr.day}
                className={`p-2 rounded-xl border text-center flex flex-col items-center gap-0.5 ${
                  stamped
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-100'
                    : isNext
                      ? 'bg-amber-500/25 border-amber-300 text-amber-100 ring-2 ring-amber-300'
                      : 'bg-slate-900 border-slate-700 text-slate-400'
                } ${dr.day === 7 ? 'col-span-2' : ''}`}>
                <span className="text-[10px] font-black">Day {dr.day}</span>
                <span className="text-xs font-black">
                  {stamped ? '✅' : lang === 'en' ? dr.labelEn : dr.labelJa}
                </span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          disabled={!canClaimDaily}
          onClick={onClaimDaily}
          className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-black text-sm sm:text-base transition-all ${
            canClaimDaily
              ? 'bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-stone-950 shadow-lg'
              : 'bg-slate-800 text-emerald-300 border border-emerald-500/60 cursor-default'
          }`}>
          {canClaimDaily ? t.dailyClaimBtn : t.dailyClaimedToday}
        </button>
        <div className="w-full border-t border-slate-700 pt-2 space-y-1.5">
          <div className="text-xs font-black text-pink-200">
            {t.dailyMissionsTitle}
            {isWeekend ? (lang === 'en' ? ' (2x WEEKEND!)' : '（週末2倍!!）') : ''}
          </div>
          {todaysMissions.map((dm) => {
            const done = dailyMissions.completed.includes(dm.kind);
            const rewardStars = dm.stars * (isWeekend ? 2 : 1);
            return (
              <div
                key={dm.kind}
                className={`p-2 rounded-lg border flex items-center justify-between gap-2 text-xs font-bold ${
                  done
                    ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                    : 'bg-slate-900 border-slate-700 text-slate-200'
                }`}>
                <span className="truncate">
                  {done ? '✅' : dm.icon} {lang === 'en' ? dm.titleEn : dm.titleJa}
                </span>
                <span className="shrink-0 text-amber-300 font-black">
                  +{rewardStars}★
                </span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-bold">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function CheatSheetModal({
  lang,
  usingTouch,
  onClose,
}: {
  lang: Lang;
  usingTouch: boolean;
  onClose: () => void;
}) {
  const t = getText(lang);
  const rows = usingTouch
    ? lang === 'en'
      ? [
          ['Left Thumb Stick', 'Move in 360° / Push Meal Cart'],
          ['Hold Right (Sneak)', 'Silent tiptoe (cuts guard vision)'],
          ['Tap ★Bonk / ⚙️Use', 'Ambush, Locker, Safe, PA, Gimmick, Scare 🐔'],
          ['Tap ♡Love / Gadget', 'Love Letter, Live Snap, Pet 🐾, Use Gadget'],
          ['Top Bar: AUTO ▾', 'Open 1-Tap 21-Gadget Palette'],
          ['Top Bar: 💌 / 📷', 'Switch 5 Letters / Switch Camera Zoom'],
          ['Top Bar: ⚡🌀😗😎', 'Flash Stun / Dodge Roll / Whistle / Pose'],
          ['Menu Button', 'Pause, Settings, Radar & 3x3 Bingo'],
        ]
      : [
          ['左親指スティック', '全方向移動・配膳ワゴン押し'],
          ['右・忍び足（長押し）', '足音OFF＆看守の視界縮小'],
          ['右・不意打 / 作動', '背後強奪・ロッカー・箱・金庫・ギミック・🐔驚かす'],
          ['右・恋文 / 道具', '恋文・生激写・動物なでる🐾・ガジェット発動'],
          ['上部 AUTO ▾', '全21種ガジェット1タップ装備パレットを開く'],
          ['上部 💌 / 📷', '手紙5種切替 / カメラ視点切替（標準・俯瞰・近接）'],
          ['上部 ⚡🌀😗😎', 'フラッシュ / 緊急回避 / 静か口笛 / 決めポーズ'],
          ['Menuボタン', '一時停止・設定・フロアレーダー・ビンゴ確認'],
        ]
    : lang === 'en'
      ? [
          ['WASD / Arrows', 'Move / Push Meal Cart'],
          ['Shift (Hold)', 'Sneak (Silent Steps)'],
          ['Space / J', 'Ambush / Locker / Safe / PA / Vent / Gimmick'],
          ['E / K', 'Love Letter / Live Snap / Pet Animal / Gadget'],
          ['Q Key / Click AUTO', 'Cycle Gadget or Open 21-Gadget Palette (incl. 💨🎉🪩🪝🛡️)'],
          ['R Key', '5 Letters (💌Love / 📰Gossip / 📜Promo / ⭐Fan / 💔Breakup)'],
          ['F / V / B / G', '⚡Flash / 🌀Dodge / 😗Whistle / 😎Stylish Pose'],
          ['C / H / M / Esc', 'Camera / Hide HUD / Mute All / Pause'],
        ]
      : [
          ['WASD / 矢印キー', '全方向移動・配膳ワゴン押し'],
          ['Shift（長押し）', '忍び足（足音OFF・見つかりにくい）'],
          ['Space / J', '不意打ち・ロッカー・箱・穴・金庫・放送・ギミック'],
          ['E / K', '恋文・生激写・盗聴・動物・ガジェット使用'],
          ['Qキー / AUTO押下', '道具切替／全21種パレット(🌹💨🎉🪩🪝🛡️🐥🫧👻🌶️等)'],
          ['Rキー', '手紙5種(💌恋文 / 📰挑発 / 📜昇進 / ⭐ファン / 💔破局)'],
          ['F / V / B / G', '⚡閃光 / 🌀回避 / 😗口笛 / 😎決めポーズ'],
          ['C / H / M / Esc', 'カメラ視点 / HUD非表示 / 全ミュート / メニュー'],
        ];

  return (
    <MenuOverlay tone="neutral" zIndex={60} onBackdropClick={onClose}>
      <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121426] border-2 border-sky-400 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <h2 className="text-base sm:text-lg font-black text-sky-300 text-center">
          {t.cheatSheetTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
          {rows.map(([k, desc], idx) => (
            <div
              key={idx}
              className="p-2 rounded-lg bg-slate-900 border border-slate-700 flex flex-col gap-0.5">
              <span className="font-black text-amber-300 text-[11px]">{k}</span>
              <span className="text-slate-200 text-[11px] leading-snug">{desc}</span>
            </div>
          ))}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-black text-sm">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function RoadmapModal({
  lang,
  completionPct,
  finaleGiftClaimed,
  penName,
  paperName,
  nightsClearedCount,
  albumCount,
  albumTotal,
  achievementsCount,
  unlockedEndingsCount,
  careerStats,
  onClaimGift,
  onOpenPassport,
  onClose,
}: {
  lang: Lang;
  completionPct: number;
  finaleGiftClaimed: boolean;
  penName: string;
  paperName: string;
  nightsClearedCount: number;
  albumCount: number;
  albumTotal: number;
  achievementsCount: number;
  unlockedEndingsCount: number;
  careerStats: CareerStats;
  onClaimGift: () => void;
  onOpenPassport: () => void;
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="victory" zIndex={60} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121324] border-2 border-amber-300 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-amber-300 truncate">
            {t.roadmapTitle}
          </h2>
          <span className="shrink-0 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-pink-400 text-stone-950 text-xs font-black">
            🏆 {getTotalRoadmapImplemented()} / 1,000
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-900 border border-amber-400/60 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-300 to-pink-400 w-full" />
        </div>
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/90 via-fuchsia-950/90 to-indigo-950/90 border border-amber-300/80 space-y-2">
          <div className="text-xs font-black text-amber-200 text-center">
            {t.finaleHallTitle} ({t.completionLabel}: {completionPct}%)
          </div>
          <button
            type="button"
            disabled={finaleGiftClaimed}
            onClick={onClaimGift}
            className={`w-full min-h-[42px] py-1.5 px-3 rounded-xl font-black text-xs shadow ${
              finaleGiftClaimed
                ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/70'
                : 'bg-gradient-to-r from-amber-400 via-pink-400 to-emerald-400 text-stone-950 animate-pulse'
            }`}>
            {finaleGiftClaimed ? t.finaleGiftClaimed : t.finaleGiftBtn}
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                gameAudio.playVictoryFanfare();
                downloadGrandDiplomaPng({
                  lang,
                  penName,
                  paperName,
                  completionPct,
                  nightsCleared: nightsClearedCount,
                  albumCount,
                  albumTotal,
                  trophiesCount: achievementsCount,
                  trophiesTotal: ACHIEVEMENTS.length,
                  endingsCount: unlockedEndingsCount,
                  endingsTotal: ENDINGS_CATALOG.length,
                  lifetimeScore: careerStats.totalScoopPts,
                });
              }}
              className="min-h-[40px] py-1.5 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs">
              {t.diplomaPngBtn}
            </button>
            <button
              type="button"
              onClick={onOpenPassport}
              className="min-h-[40px] py-1.5 px-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-stone-950 font-black text-xs">
              {t.passportBtn}
            </button>
          </div>
        </div>
        <div className="space-y-2">
          {ROADMAP_BATCHES.map((b) => (
            <div
              key={b.batch}
              className={`p-2.5 rounded-xl border space-y-1 ${
                b.status === 'complete'
                  ? 'bg-emerald-950/60 border-emerald-400'
                  : 'bg-slate-900/90 border-slate-700'
              }`}>
              <div className="flex items-center justify-between gap-2 text-xs font-black">
                <span className="text-amber-200 truncate">
                  {b.status === 'complete' ? '✅' : '🔜'} Pack {b.batch} ({b.range}):{' '}
                  {lang === 'en' ? b.titleEn : b.titleJa}
                </span>
                <span
                  className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] ${
                    b.status === 'complete'
                      ? 'bg-emerald-400 text-stone-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                  {b.doneCount}/{b.totalCount}
                </span>
              </div>
              {(lang === 'en' ? b.highlightsEn : b.highlightsJa).map((hl, idx) => (
                <div key={idx} className="text-[11px] text-slate-200 leading-snug">
                  • {hl}
                </div>
              ))}
            </div>
          ))}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-fuchsia-400 hover:bg-fuchsia-300 text-stone-950 font-black text-sm">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function PassportModal({
  lang,
  completionPct,
  stageRecords,
  graffitiFound,
  penName,
  paperName,
  nightsClearedCount,
  albumCount,
  albumTotal,
  achievementsCount,
  unlockedEndingsCount,
  careerStats,
  onClose,
}: {
  lang: Lang;
  completionPct: number;
  stageRecords: Record<number, StageRecord>;
  graffitiFound: number[];
  penName: string;
  paperName: string;
  nightsClearedCount: number;
  albumCount: number;
  albumTotal: number;
  achievementsCount: number;
  unlockedEndingsCount: number;
  careerStats: CareerStats;
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="neutral" zIndex={61} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#121428] border-2 border-sky-400 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-sky-300 truncate">
            {t.passportTitle}
          </h2>
          <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-400 text-stone-950 text-xs font-black">
            {t.completionLabel}: {completionPct}%
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {STAGES.map((st) => {
            const rec = stageRecords[st.level];
            const hasArt = graffitiFound.includes(st.level);
            return (
              <div
                key={st.level}
                className={`p-2 rounded-xl border flex flex-col gap-0.5 text-[10px] ${
                  rec
                    ? 'bg-emerald-950/60 border-emerald-400'
                    : 'bg-slate-900/90 border-slate-700 opacity-75'
                }`}>
                <div className="flex items-center justify-between font-black">
                  <span className="text-amber-200">N{st.level}</span>
                  <span>
                    {rec ? `✅ ${rec.rank}` : '🔒'}
                    {hasArt ? '🎨' : ''}
                  </span>
                </div>
                <div className="font-bold text-slate-200 truncate">
                  {lang === 'en'
                    ? st.nameEn.replace(/^.*?•\s*/, '')
                    : st.name.replace(/^.*?・/, '')}
                </div>
                <div className="text-[9px] text-slate-400 font-mono">
                  {rec ? `${rec.bestScore}pt • ${rec.bestTimeSec}s` : '---'}
                </div>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              gameAudio.playVictoryFanfare();
              downloadGrandDiplomaPng({
                lang,
                penName,
                paperName,
                completionPct,
                nightsCleared: nightsClearedCount,
                albumCount,
                albumTotal,
                trophiesCount: achievementsCount,
                trophiesTotal: ACHIEVEMENTS.length,
                endingsCount: unlockedEndingsCount,
                endingsTotal: ENDINGS_CATALOG.length,
                lifetimeScore: careerStats.totalScoopPts,
              });
            }}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs">
            {t.diplomaPngBtn}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-stone-950 font-black text-xs">
            {t.closeBtn}
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}

export function CastParadeModal({
  lang,
  affinityMap,
  onClose,
}: {
  lang: Lang;
  affinityMap: Record<string, number>;
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="victory" zIndex={65} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-gradient-to-b from-[#1e0b2e] via-[#121324] to-[#0b1f2e] border-2 border-amber-300 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="px-3 py-1 rounded-full bg-gradient-to-r from-rose-500 via-amber-300 to-cyan-400 text-stone-950 text-xs font-black text-center animate-bounce">
          {t.castParadeBanner}
        </div>
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {CAST_PROFILES.map((ch) => (
            <div
              key={ch.key}
              className="p-2 rounded-xl bg-slate-900/90 border border-pink-400/50 flex flex-col items-center text-center gap-0.5">
              <span className="text-xl leading-none">{ch.icon}</span>
              <span className="text-[10px] font-black text-amber-200 truncate w-full">
                {lang === 'en' ? ch.nameEn : ch.nameJa}
              </span>
              <span className="text-[9px] text-pink-300">
                {'♥'.repeat(Math.max(1, affinityMap[ch.key] ?? 1))}
              </span>
            </div>
          ))}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function CreditsRollModal({
  lang,
  paperName,
  penName,
  careerStats,
  albumCount,
  albumTotal,
  achievements,
  onClose,
}: {
  lang: Lang;
  paperName: string;
  penName: string;
  careerStats: CareerStats;
  albumCount: number;
  albumTotal: number;
  achievements: AchievementId[];
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="victory" zIndex={66} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#090a18] border-2 border-amber-300 rounded-2xl p-5 gap-3 shadow-2xl text-center">
        <div className="text-xs font-mono font-black tracking-widest text-amber-300">
          {t.creditsRollTitle}
        </div>
        <div
          className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-amber-300 to-cyan-300"
          style={{fontFamily: THEME.headlineFont}}>
          {paperName.trim() || t.gameTitle}
        </div>
        <div className="text-xs font-bold text-slate-300">
          {lang === 'en' ? 'STARRING REPORTER:' : '主演・特派員:'}{' '}
          <span className="text-amber-200 font-black">
            {penName.trim() ||
              (lang === 'en' ? 'PHANTOM PAPARAZZI' : '伝説のスクープ記者')}
          </span>
        </div>
        <div className="w-full grid grid-cols-2 gap-1.5 text-xs border-y border-slate-700 py-2.5">
          <div className="p-2 rounded bg-slate-900 text-pink-200 font-black">
            💌 {t.statsRomances}: {careerStats.totalRomances}
          </div>
          <div className="p-2 rounded bg-slate-900 text-amber-200 font-black">
            ★ {t.statsAmbushes}: {careerStats.totalAmbushes}
          </div>
          <div className="p-2 rounded bg-slate-900 text-sky-200 font-black">
            📸 {t.albumBtn}: {albumCount}/{albumTotal}
          </div>
          <div className="p-2 rounded bg-slate-900 text-emerald-200 font-black">
            🏆 {t.tabTrophies}: {achievements.length}/{ACHIEVEMENTS.length}
          </div>
        </div>
        <div className="w-full space-y-1.5 text-[11px]">
          <div className="text-amber-300 font-black tracking-wider">
            {lang === 'en'
              ? '— SPECIAL THANKS TO OUR ALL-STAR PRISON CAST —'
              : '— 豪華オールスター出演キャスト —'}
          </div>
          <div className="flex flex-wrap justify-center gap-1">
            {CAST_PROFILES.map((c) => (
              <span
                key={c.key}
                className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-200 font-bold">
                {c.icon} {lang === 'en' ? c.nameEn : c.nameJa}
              </span>
            ))}
          </div>
        </div>
        <div className="text-[11px] font-mono text-pink-300 font-black">
          {lang === 'en'
            ? 'FIN • SEE YOU ON TOMORROW’S FRONT PAGE!! 🗞️✨'
            : 'FIN • また明日の朝刊一面でお会いしましょう!! 🗞️✨'}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm">
          {t.closeBtn}
        </button>
      </div>
    </MenuOverlay>
  );
}

export function Comic4PanelModal({
  lang,
  paperName,
  penName,
  panels,
  onClose,
}: {
  lang: Lang;
  paperName: string;
  penName: string;
  panels: Array<{tag: string; caption: string; cardId: ScoopCardId}>;
  onClose: () => void;
}) {
  const t = getText(lang);
  return (
    <MenuOverlay tone="neutral" zIndex={67} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#faf3e0] text-stone-900 border-4 border-stone-900 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <h2
          className="text-base sm:text-lg font-black text-center text-stone-900"
          style={{fontFamily: THEME.headlineFont}}>
          {t.comic4Title}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {panels.map((p, idx) => (
            <div
              key={idx}
              className="bg-white border-2 border-stone-900 rounded-lg p-1.5 flex flex-col gap-1 shadow">
              <span
                className={`self-start px-2 py-0.5 rounded text-[10px] font-black ${
                  idx === 3 ? 'bg-rose-600 text-white' : 'bg-stone-900 text-amber-300'
                }`}>
                {p.tag}
              </span>
              <NewspaperScoopPhoto cardId={p.cardId} lang={lang} foil={idx === 3} />
              <div className="text-[11px] font-black text-stone-900 leading-snug">
                {p.caption}
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              gameAudio.playConfirmSelect();
              download4PanelComicPng({lang, paperName, penName, panels});
            }}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm shadow">
            {t.comic4SavePng}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-amber-300 font-black text-sm">
            {t.closeBtn}
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}

export function ArchiveTheaterModal({
  lang,
  tabloidShelf,
  unlockedCards,
  foilCards,
  theaterIdx,
  theaterAuto,
  onPrev,
  onToggleAuto,
  onNext,
  onClose,
}: {
  lang: Lang;
  tabloidShelf: TabloidIssue[];
  unlockedCards: ScoopCardId[];
  foilCards: ScoopCardId[];
  theaterIdx: number;
  theaterAuto: boolean;
  onPrev: (len: number) => void;
  onToggleAuto: () => void;
  onNext: (len: number) => void;
  onClose: () => void;
}) {
  const t = getText(lang);
  const slides =
    tabloidShelf.length > 0
      ? tabloidShelf.map((iss) => ({
          headline: iss.headline,
          sub: `${t.issuePrefix(iss.issueNumber)} • ${iss.stageName} • ${iss.score}pt`,
          cardId: iss.cardId,
          foil: iss.foil,
          stamp: iss.customStamp,
        }))
      : (unlockedCards.length > 0
          ? unlockedCards
          : (['forbidden_rendezvous', 'director_scandal'] as ScoopCardId[])
        ).map((cid) => {
          const m = getScoopCardMeta(cid);
          return {
            headline: lang === 'en' ? m.titleEn : m.titleJa,
            sub: `${m.rarity} • ${m.exif}`,
            cardId: cid,
            foil: foilCards.includes(cid),
            stamp: undefined,
          };
        });
  const cur = slides[theaterIdx % slides.length] ?? slides[0];
  return (
    <MenuOverlay tone="neutral" zIndex={68} onBackdropClick={onClose}>
      <div className="w-full max-w-xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center bg-[#090a18] border-2 border-amber-300 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="w-full flex items-center justify-between text-xs font-black text-amber-300">
          <span>{t.theaterTitle}</span>
          <span>
            {(theaterIdx % slides.length) + 1} / {slides.length}
          </span>
        </div>
        <div
          className="text-base sm:text-xl font-black text-white text-center leading-tight"
          style={{fontFamily: THEME.headlineFont}}>
          {cur.headline}
        </div>
        <div className="text-xs font-bold text-pink-300">{cur.sub}</div>
        <NewspaperScoopPhoto
          cardId={cur.cardId}
          lang={lang}
          large
          foil={cur.foil}
          customStamp={cur.stamp}
        />
        <div className="w-full grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => onPrev(slides.length)}
            className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 font-black text-xs">
            {lang === 'en' ? '◀ PREV' : '◀ 前へ'}
          </button>
          <button
            type="button"
            onClick={onToggleAuto}
            className="min-h-[44px] rounded-xl bg-indigo-700 hover:bg-indigo-600 text-white font-black text-xs">
            {theaterAuto
              ? lang === 'en'
                ? '⏸ PAUSE'
                : '⏸ 停止'
              : lang === 'en'
                ? '▶ PLAY'
                : '▶ 再生'}
          </button>
          <button
            type="button"
            onClick={() => onNext(slides.length)}
            className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-200 font-black text-xs">
            {lang === 'en' ? 'NEXT ▶' : '次へ ▶'}
          </button>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs">
            {t.closeBtn}
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
