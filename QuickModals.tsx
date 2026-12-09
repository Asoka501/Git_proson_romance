import React from 'react';
import type {GadgetMode, Lang, PrisonStats} from './types';
import {
  type AmbientSoundscapeId,
  MenuOverlay,
  gameAudio,
} from './utils/helper';

interface GadgetItem {
  id: GadgetMode;
  icon: string;
  label: string;
  count: number;
}

export function GadgetPaletteModal({
  lang,
  stats,
  gadgetTotalCount,
  activeGadget,
  closeLabel,
  onSelect,
  onClose,
}: {
  lang: Lang;
  stats: PrisonStats;
  gadgetTotalCount: number;
  activeGadget: GadgetMode;
  closeLabel: string;
  onSelect: (gid: GadgetMode) => void;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const items: GadgetItem[] = [
    {id: 'auto', icon: '✨', label: isEn ? 'AUTO' : 'おまかせ', count: gadgetTotalCount},
    {id: 'rose', icon: '🌹', label: isEn ? 'Rose' : 'バラ', count: stats.roses},
    {id: 'banana', icon: '🍌', label: isEn ? 'Banana' : 'バナナ', count: stats.bananas},
    {id: 'snack', icon: '🍪', label: isEn ? 'Snack' : 'お菓子', count: stats.snacks},
    {id: 'whoopee_cushion', icon: '💨', label: isEn ? 'Whoopee' : 'ブーブー', count: stats.whoopees},
    {id: 'confetti_cannon', icon: '🎉', label: isEn ? 'Confetti' : '紙吹雪砲', count: stats.confettis},
    {id: 'disco_ball', icon: '🪩', label: isEn ? 'Disco' : 'ディスコ', count: stats.discoBalls},
    {id: 'grapple_hook', icon: '🪝', label: isEn ? 'Grapple' : 'フック', count: stats.grapples},
    {id: 'mirror_shield', icon: '🛡️', label: isEn ? 'Shield' : '反射鏡', count: stats.mirrorShields},
    {id: 'rubber_chicken', icon: '🐥', label: isEn ? 'Chicken' : 'ゴム鶏', count: stats.rubberChickens},
    {id: 'bubble_machine', icon: '🫧', label: isEn ? 'Bubbles' : '泡マシン', count: stats.bubbleMachines},
    {id: 'cloak', icon: '👻', label: isEn ? 'Cloak' : '透明マント', count: stats.cloaks},
    {id: 'pepper_bomb', icon: '🌶️', label: isEn ? 'Pepper' : 'コショウ', count: stats.peppers},
    {id: 'spring_boots', icon: '👢', label: isEn ? 'Boots' : 'バネ靴', count: stats.springBoots},
    {id: 'megaphone', icon: '📣', label: isEn ? 'Mega' : 'メガホン', count: stats.megaphones},
    {id: 'magnet', icon: '🧲', label: isEn ? 'Magnet' : '磁石', count: stats.magnets},
    {id: 'paper_plane', icon: '✈️', label: isEn ? 'Plane' : '紙飛行機', count: stats.paperPlanes},
    {id: 'holo', icon: '🪞', label: isEn ? 'Holo' : 'ホロ分身', count: stats.holos},
    {id: 'smoke', icon: '🌸', label: isEn ? 'Smoke' : '煙幕', count: stats.smokes},
    {id: 'firecracker', icon: '🧨', label: isEn ? 'Cracker' : '爆竹', count: stats.firecrackers},
    {id: 'wax', icon: '🧹', label: isEn ? 'Wax' : 'ワックス', count: stats.comedyDisguise === 'janitor' ? 99 : stats.waxes},
    {id: 'decoy', icon: '🧍', label: isEn ? 'Decoy' : 'おとり', count: stats.decoys},
  ];

  return (
    <MenuOverlay tone="neutral" zIndex={62} onBackdropClick={onClose}>
      <div className="w-full max-w-md max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#14162b] border-2 border-amber-400 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-amber-300">
            🎒 {isEn ? '1-Tap Gadget Quick Palette' : 'ガジェット即切替パレット'}
          </h2>
          <span className="text-[11px] font-bold text-slate-300">
            {isEn ? 'Tap to equip' : '1タップで装備'}
          </span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {items.map((item) => {
            const isSel = activeGadget === item.id;
            const empty = item.id !== 'auto' && item.count <= 0;
            return (
              <button
                key={item.id}
                type="button"
                disabled={empty}
                onClick={() => onSelect(item.id)}
                className={`min-h-[48px] p-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 text-[11px] font-black transition-all ${
                  isSel
                    ? 'bg-amber-400 text-stone-950 border-white ring-2 ring-pink-400'
                    : empty
                      ? 'bg-slate-950/70 text-slate-600 border-slate-800 cursor-not-allowed'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-100 border-slate-600'
                }`}>
                <span className="text-base leading-none">{item.icon}</span>
                <span className="truncate w-full text-center">{item.label}</span>
                <span className="text-[10px] opacity-85">
                  {item.id === 'auto'
                    ? isEn
                      ? `All ${item.count}`
                      : `計${item.count}`
                    : item.count >= 99
                      ? '∞'
                      : `×${item.count}`}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-sm">
          {closeLabel}
        </button>
      </div>
    </MenuOverlay>
  );
}

interface SfxPad {
  ja: string;
  en: string;
  play: () => void;
}

const SFX_PADS: SfxPad[] = [
  {ja: '📸 シャッター', en: '📸 Shutter', play: () => gameAudio.playCameraShutter()},
  {ja: '🍌 バナナ滑', en: '🍌 Banana', play: () => gameAudio.playBananaSlip()},
  {ja: '💨 ブーブー', en: '💨 Whoopee', play: () => gameAudio.playWhoopeeFart()},
  {ja: '🐥 ゴム鶏', en: '🐥 Chicken', play: () => gameAudio.playRubberChickenSqueak()},
  {ja: '🎉 紙吹雪砲', en: '🎉 Confetti', play: () => gameAudio.playConfettiPop()},
  {ja: '🫧 シャボン', en: '🫧 Bubbles', play: () => gameAudio.playBubblePop()},
  {ja: '🪝 フック', en: '🪝 Grapple', play: () => gameAudio.playGrappleZip()},
  {ja: '🛡️ 反射盾', en: '🛡️ Shield', play: () => gameAudio.playShieldPing()},
  {ja: '🎹 ピアノ', en: '🎹 Piano', play: () => gameAudio.playPianoChord()},
  {ja: '🐴 名馬嘶き', en: '🐴 Horse', play: () => gameAudio.playHorseNeigh()},
  {ja: '🐱 猫ミケ', en: '🐱 Cat Mike', play: () => gameAudio.playMeowChime()},
  {ja: '🐔 コケッコ', en: '🐔 Cluck', play: () => gameAudio.playChickenCluck()},
  {ja: '🐦 動物鳴き', en: '🐦 Chirp', play: () => gameAudio.playAnimalChirp()},
  {ja: '📺 TV生中継', en: '📺 Live TV', play: () => gameAudio.playTvJingle()},
  {ja: '💻 ハック音', en: '💻 Hack', play: () => gameAudio.playHackerBeep()},
  {ja: '😗 静か口笛', en: '😗 Whistle', play: () => gameAudio.playSoftWhistle()},
  {ja: '🌀 緊急回避', en: '🌀 Dodge', play: () => gameAudio.playDodgeWhoosh()},
  {ja: '⚡ 閃光弾', en: '⚡ Flash', play: () => gameAudio.playFlashbangPop()},
  {ja: '📣 愛メガホン', en: '📣 Megaphone', play: () => gameAudio.playMegaphoneLove()},
  {ja: '🎧 左警報L', en: '🎧 Alert L', play: () => gameAudio.playSpatialAlert(-0.85)},
  {ja: '🎧 右警報R', en: '🎧 Alert R', play: () => gameAudio.playSpatialAlert(0.85)},
  {ja: '💓 心音鼓動', en: '💓 Heartbeat', play: () => gameAudio.playHeartbeatPulse()},
  {ja: '💖 恋ボイス', en: '💖 Love Cue', play: () => gameAudio.playVoiceCallout('love')},
  {ja: '💘 恋ハープ', en: '💘 Love Harp', play: () => gameAudio.playRomanceChime()},
  {ja: '📮 ポスト解放', en: '📮 Post Open', play: () => gameAudio.playPostboxUnlockFanfare()},
  {ja: '🗞️ 輪転機音', en: '🗞️ Press Roll', play: () => gameAudio.playRotaryPressRoll()},
  {ja: '💥 大見出し印', en: '💥 Stamp Slam', play: () => gameAudio.playHeadlineStampSlam()},
  {ja: '🏆 ファンファ', en: '🏆 Fanfare', play: () => gameAudio.playVictoryFanfare()},
];

const AMBIENT_OPTIONS: Array<{
  id: 'auto' | AmbientSoundscapeId;
  ja: string;
  en: string;
}> = [
  {id: 'auto', ja: '✨自動', en: '✨Auto'},
  {id: 'rain_night', ja: '🌧️雨夜', en: '🌧️Rain'},
  {id: 'ocean_breeze', ja: '🌊海風', en: '🌊Ocean'},
  {id: 'space_hum', ja: '🌌宇宙', en: '🌌Space'},
  {id: 'jazz_crowd', ja: '🎷ジャズ', en: '🎷Jazz'},
  {id: 'off', ja: '🔇オフ', en: '🔇Off'},
];

export function SoundTestModal({
  lang,
  title,
  bgmLabelText,
  volBgmLabel,
  volSfxLabel,
  volAmbientLabel,
  optStereoPan,
  optAutoDuck,
  hapticsLevelLabel,
  closeLabel,
  bgmVolume,
  sfxVolume,
  ambientVolume,
  ambientMode,
  stereoPanOn,
  autoDuckOn,
  hapticsStrength,
  testBgmRate,
  onBgmVolumeChange,
  onSfxVolumeChange,
  onAmbientVolumeChange,
  onAmbientModeChange,
  onToggleStereo,
  onToggleAutoDuck,
  onCycleHaptics,
  onCycleRate,
  onCycleBgmTrack,
  onHapticPulse,
  onClose,
}: {
  lang: Lang;
  title: string;
  bgmLabelText: string;
  volBgmLabel: string;
  volSfxLabel: string;
  volAmbientLabel: string;
  optStereoPan: string;
  optAutoDuck: string;
  hapticsLevelLabel: string;
  closeLabel: string;
  bgmVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  ambientMode: 'auto' | AmbientSoundscapeId;
  stereoPanOn: boolean;
  autoDuckOn: boolean;
  hapticsStrength: 'strong' | 'soft' | 'off';
  testBgmRate: number;
  onBgmVolumeChange: (v: number) => void;
  onSfxVolumeChange: (v: number) => void;
  onAmbientVolumeChange: (v: number) => void;
  onAmbientModeChange: (m: 'auto' | AmbientSoundscapeId) => void;
  onToggleStereo: () => void;
  onToggleAutoDuck: () => void;
  onCycleHaptics: () => void;
  onCycleRate: () => void;
  onCycleBgmTrack: () => void;
  onHapticPulse: (ms: number) => void;
  onClose: () => void;
}) {
  const isEn = lang === 'en';
  const hapticLabel =
    hapticsStrength === 'strong'
      ? isEn
        ? 'High'
        : '強'
      : hapticsStrength === 'soft'
        ? isEn
          ? 'Soft'
          : '弱'
        : isEn
          ? 'Off'
          : '切';

  return (
    <MenuOverlay tone="neutral" zIndex={69} onBackdropClick={onClose}>
      <div className="w-full max-w-lg max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-stretch bg-[#101326] border-2 border-cyan-400 rounded-2xl p-4 gap-2.5 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-black text-cyan-300 truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCycleBgmTrack}
            className="shrink-0 min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-400 text-stone-950 text-[11px] font-black">
            🎵 {bgmLabelText}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-slate-900/90 border border-slate-700 rounded-xl p-2.5 text-[11px] font-bold text-slate-200">
          <label className="flex flex-col gap-1">
            <span>
              🎵 {volBgmLabel}: {bgmVolume}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={bgmVolume}
              onChange={(e) => onBgmVolumeChange(Number(e.target.value))}
              className="w-full accent-amber-400 h-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>
              🔊 {volSfxLabel}: {sfxVolume}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={sfxVolume}
              onChange={(e) => onSfxVolumeChange(Number(e.target.value))}
              className="w-full accent-pink-400 h-2"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span>
              🌧️ {volAmbientLabel}: {ambientVolume}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={ambientVolume}
              onChange={(e) => onAmbientVolumeChange(Number(e.target.value))}
              className="w-full accent-cyan-400 h-2"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 text-[10px] font-black">
          {AMBIENT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onAmbientModeChange(opt.id);
              }}
              className={`min-h-[36px] py-1 px-1 rounded-lg border ${
                ambientMode === opt.id
                  ? 'bg-cyan-400 text-stone-950 border-white'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}>
              {isEn ? opt.en : opt.ja}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px] font-black">
          <button
            type="button"
            onClick={onToggleStereo}
            className={`min-h-[36px] py-1 px-1.5 rounded-lg border ${
              stereoPanOn
                ? 'bg-emerald-400 text-stone-950 border-white'
                : 'bg-slate-800 text-slate-300 border-slate-600'
            }`}>
            🎧 {optStereoPan} {stereoPanOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleAutoDuck}
            className={`min-h-[36px] py-1 px-1.5 rounded-lg border ${
              autoDuckOn
                ? 'bg-amber-400 text-stone-950 border-white'
                : 'bg-slate-800 text-slate-300 border-slate-600'
            }`}>
            🎚️ {optAutoDuck} {autoDuckOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={onCycleHaptics}
            className="min-h-[36px] py-1 px-1.5 rounded-lg border bg-slate-800 text-pink-200 border-pink-500/60">
            📳 {hapticsLevelLabel} {hapticLabel}
          </button>
          <button
            type="button"
            onClick={onCycleRate}
            className="min-h-[36px] py-1 px-1.5 rounded-lg border bg-slate-800 text-sky-200 border-sky-500/60">
            ⏩ {isEn ? 'Tempo' : '速度'} {testBgmRate}x
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {SFX_PADS.map((pad, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                pad.play();
                onHapticPulse(18);
              }}
              className="min-h-[38px] py-1.5 px-1.5 rounded-lg bg-slate-900 hover:bg-cyan-900/70 active:scale-95 border border-slate-600 hover:border-cyan-300 text-[11px] font-black text-amber-100 truncate">
              {isEn ? pad.en : pad.ja}
            </button>
          ))}
        </div>

        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-stone-950 font-black text-sm">
          {closeLabel}
        </button>
      </div>
    </MenuOverlay>
  );
}
