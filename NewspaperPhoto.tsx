import React, {useEffect, useRef, useState} from 'react';
import {renderEditorialScoopCanvas} from './engine/scoopArtRenderer';
import {RARITY_STYLE, getScoopCardMeta} from './scoopAlbum';
import type {Lang, PaperStyle, ScoopCardId} from './types';

export interface NewspaperScoopPhotoProps {
  cardId: ScoopCardId;
  lang: Lang;
  large?: boolean;
  locked?: boolean;
  foil?: boolean;
  customStamp?: string;
}

export function NewspaperScoopPhoto({
  cardId,
  lang,
  large = false,
  locked = false,
  foil = false,
  customStamp,
}: NewspaperScoopPhotoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tilt, setTilt] = useState<{rx: number; ry: number; gx: number; gy: number}>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
  });
  const meta = getScoopCardMeta(cardId);
  const style = RARITY_STYLE[meta.rarity];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderEditorialScoopCanvas(canvas, cardId, lang, locked, foil, customStamp);
  }, [cardId, lang, locked, foil, customStamp]);

  const title = locked
    ? lang === 'en'
      ? '??? CLASSIFIED SCOOP'
      : '？？？ 極秘未回収スクープ'
    : lang === 'en'
      ? meta.titleEn
      : meta.titleJa;
  const caption = locked
    ? lang === 'en'
      ? meta.hintEn
      : meta.hintJa
    : lang === 'en'
      ? meta.captionEn
      : meta.captionJa;

  const enableTilt = foil && !locked;

  return (
    <div
      onPointerMove={(e) => {
        if (!enableTilt) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        setTilt({
          rx: (0.5 - ny) * 14,
          ry: (nx - 0.5) * 16,
          gx: Math.round(nx * 100),
          gy: Math.round(ny * 100),
        });
      }}
      onPointerLeave={() => {
        if (enableTilt) setTilt({rx: 0, ry: 0, gx: 50, gy: 50});
      }}
      style={
        enableTilt
          ? {
              transform: `perspective(760px) rotateX(${tilt.rx.toFixed(1)}deg) rotateY(${tilt.ry.toFixed(1)}deg)`,
              transition: 'transform 120ms ease-out',
            }
          : undefined
      }
      className={`w-full border-2 ${
        enableTilt ? 'border-yellow-300 ring-2 ring-amber-400/70' : style.border
      } bg-stone-950 rounded-lg overflow-hidden shadow-lg ${style.glow}`}>
      <div
        className={`relative w-full aspect-[1280/680] ${
          large
            ? 'max-h-[300px]'
            : 'max-h-[168px] [@media(max-height:450px)]:max-h-[92px]'
        } overflow-hidden`}>
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover block"
          aria-label={title}
        />
        {enableTilt && (
          <div
            className="absolute inset-0 pointer-events-none mix-blend-screen opacity-55"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.75), rgba(250,204,21,0.32) 32%, rgba(244,114,182,0.18) 58%, transparent 78%)`,
            }}
          />
        )}
        <div
          className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded border text-[10px] font-black shadow ${style.badgeBg}`}>
          {meta.rarity} {'★'.repeat(Math.min(5, meta.stars))}
          {enableTilt ? ' ✨3D' : ''}
        </div>
      </div>
      <div className="px-2.5 py-1.5 bg-[#0f1224] border-t border-amber-400/35 flex flex-col">
        <div className="text-[11px] font-black text-amber-200 truncate">
          {title}
        </div>
        <div className="text-[10px] font-medium text-slate-300 truncate">
          {caption}
        </div>
      </div>
    </div>
  );
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  src: HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
) {
  const sw = src.width || 1;
  const sh = src.height || 1;
  const srcRatio = sw / sh;
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let cw = sw;
  let ch = sh;
  if (srcRatio > dstRatio) {
    cw = sh * dstRatio;
    sx = (sw - cw) * 0.5;
  } else if (srcRatio < dstRatio) {
    ch = sw / dstRatio;
    sy = (sh - ch) * 0.5;
  }
  ctx.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
}

/**
 * Exports a high-resolution collector front-page newspaper cover PNG combining
 * vintage newsprint framing, headline, 5-cycle illustrated scoop photo, foil stamp & EXIF.
 */
export function downloadScoopPosterPng(opts: {
  cardId: ScoopCardId;
  lang: Lang;
  foil?: boolean;
  customStamp?: string;
  headline?: string;
  penName?: string;
  paperName?: string;
  paperStyle?: PaperStyle;
}): void {
  try {
    const {
      cardId,
      lang,
      foil = false,
      customStamp,
      headline,
      penName,
      paperName,
      paperStyle = 'vintage',
    } = opts;
    const meta = getScoopCardMeta(cardId);
    const out = document.createElement('canvas');
    const W = 1080;
    const H = 760;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const isDark = paperStyle === 'vip_gold' || paperStyle === 'cyber_tabloid';
    const bgCol =
      paperStyle === 'white'
        ? '#ffffff'
        : paperStyle === 'pink'
          ? '#fff1f2'
          : paperStyle === 'sakura_special'
            ? '#fdf2f8'
            : paperStyle === 'cyber_tabloid'
              ? '#0b1024'
              : paperStyle === 'vip_gold'
                ? '#18181b'
                : '#f6eedc';
    const inkCol =
      paperStyle === 'cyber_tabloid'
        ? '#67e8f9'
        : paperStyle === 'vip_gold'
          ? '#fef08a'
          : paperStyle === 'sakura_special'
            ? '#9d174d'
            : '#1c1917';
    const subCol = isDark ? '#e2e8f0' : '#292524';

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(30, 30, W - 60, H - 60);

    const masthead =
      paperName && paperName.trim().length > 0
        ? paperName.trim()
        : lang === 'en'
          ? 'THE PRISON TIMES • COLLECTOR FRONT PAGE'
          : 'プリズン日報・特大一面ポスター永久保存版';
    ctx.fillStyle = inkCol;
    ctx.font = '900 22px serif';
    ctx.textAlign = 'left';
    ctx.fillText(masthead, 48, 72);

    ctx.fillStyle = meta.rarity === 'UR' ? '#be123c' : '#b45309';
    ctx.fillRect(W - 230, 44, 182, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${meta.rarity}${foil ? ' ✨ FOIL' : ' ★ EXCLUSIVE'}`,
      W - 139,
      68,
    );

    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(46, 90);
    ctx.lineTo(W - 46, 90);
    ctx.stroke();

    const titleText =
      headline && headline.trim().length > 0
        ? headline
        : lang === 'en'
          ? meta.titleEn
          : meta.titleJa;
    ctx.fillStyle = inkCol;
    ctx.font = '900 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleText.slice(0, 34), W / 2, 142);

    const photoCanvas = document.createElement('canvas');
    renderEditorialScoopCanvas(photoCanvas, cardId, lang, false, foil, customStamp);
    drawCoverImage(ctx, photoCanvas, 60, 168, 960, 446);
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 168, 960, 446);

    const captionText = lang === 'en' ? meta.captionEn : meta.captionJa;
    ctx.fillStyle = subCol;
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(captionText.slice(0, 52), W / 2, 654);

    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(60, 678);
    ctx.lineTo(W - 60, 678);
    ctx.stroke();

    ctx.fillStyle = isDark ? '#cbd5e1' : '#57534e';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(meta.exif, 60, 708);
    ctx.textAlign = 'right';
    const byline =
      penName && penName.trim().length > 0
        ? lang === 'en'
          ? `BYLINE: ${penName.trim()}`
          : `特派員署名：${penName.trim()}`
        : lang === 'en'
          ? 'PRISON ROMANCE ARCHIVE v7.1'
          : 'プリズンロマンス 朝刊アーカイブ v7.1';
    ctx.fillText(byline, W - 60, 708);

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `prison-romance-${cardId}${foil ? '-foil' : ''}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // Ignore restricted download contexts
  }
}

export function downloadPressIdCardPng(opts: {
  lang: Lang;
  penName: string;
  paperName: string;
  rankTitle: string;
  aptitudeTitle: string;
  albumCount: number;
  albumTotal: number;
  trophiesCount: number;
  trophiesTotal: number;
  totalScore: number;
}): void {
  try {
    const out = document.createElement('canvas');
    const W = 820;
    const H = 480;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#311042');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, W - 28, H - 28);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(28, 28, W - 56, 76);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 32px serif';
    ctx.textAlign = 'center';
    const org =
      opts.paperName.trim() ||
      (opts.lang === 'en'
        ? 'THE PRISON TIMES • OFFICIAL PRESS PASS'
        : 'プリズン日報・公式特派員プレス証');
    ctx.fillText(org.slice(0, 34), W / 2, 78);

    ctx.fillStyle = '#f472b6';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(opts.rankTitle, 52, 152);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px sans-serif';
    ctx.fillText(
      opts.penName.trim() || (opts.lang === 'en' ? 'ACE REPORTER' : '伝説の特派員'),
      52,
      210,
    );

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 22px sans-serif';
    ctx.fillText(opts.aptitudeTitle, 52, 256);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 22px monospace';
    ctx.fillText(
      `ALBUM: ${opts.albumCount}/${opts.albumTotal}   TROPHIES: ${opts.trophiesCount}/${opts.trophiesTotal}`,
      52,
      324,
    );
    ctx.fillText(
      `LIFETIME SCOOP: ${opts.totalScore.toLocaleString()} PT`,
      52,
      368,
    );

    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 18px sans-serif';
    ctx.fillText('PRISON ROMANCE v7.1 • EDITORIAL EDITION VERIFIED ★', 52, 428);

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prison-romance-press-id.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {}
}

export function downloadPhoneWallpaperPng(opts: {
  cardId: ScoopCardId;
  lang: Lang;
  foil?: boolean;
  customStamp?: string;
  headline?: string;
  penName?: string;
  paperName?: string;
  paperStyle?: PaperStyle;
}): void {
  try {
    const {
      cardId,
      lang,
      foil = false,
      customStamp,
      headline,
      penName,
      paperName,
      paperStyle = 'vintage',
    } = opts;
    const meta = getScoopCardMeta(cardId);
    const out = document.createElement('canvas');
    const W = 1080;
    const H = 1920;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const isDark = paperStyle === 'vip_gold' || paperStyle === 'cyber_tabloid';
    const sheetBg =
      paperStyle === 'white'
        ? '#ffffff'
        : paperStyle === 'pink'
          ? '#fff1f2'
          : paperStyle === 'sakura_special'
            ? '#fdf2f8'
            : paperStyle === 'cyber_tabloid'
              ? '#0b1024'
              : paperStyle === 'vip_gold'
                ? '#18181b'
                : '#f6eedc';
    const inkCol =
      paperStyle === 'cyber_tabloid'
        ? '#67e8f9'
        : paperStyle === 'vip_gold'
          ? '#fef08a'
          : '#1c1917';

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.45, '#2b0924');
    grad.addColorStop(1, '#1c1917');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.fillStyle = sheetBg;
    ctx.fillRect(58, 120, W - 116, H - 240);
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 8;
    ctx.strokeRect(58, 120, W - 116, H - 240);

    ctx.fillStyle = inkCol;
    ctx.font = '900 44px serif';
    ctx.textAlign = 'center';
    const mast =
      paperName?.trim() ||
      (lang === 'en' ? 'THE PRISON TIMES' : 'プリズン日報・特大号外');
    ctx.fillText(mast.slice(0, 24), W / 2, 220);

    ctx.fillStyle = '#be123c';
    ctx.fillRect(100, 255, W - 200, 8);

    const titleText =
      headline?.trim() || (lang === 'en' ? meta.titleEn : meta.titleJa);
    ctx.fillStyle = inkCol;
    ctx.font = '900 42px serif';
    ctx.fillText(titleText.slice(0, 22), W / 2, 345);
    if (titleText.length > 22) {
      ctx.fillText(titleText.slice(22, 44), W / 2, 405);
    }

    const photoCanvas = document.createElement('canvas');
    renderEditorialScoopCanvas(photoCanvas, cardId, lang, false, foil, customStamp);
    drawCoverImage(ctx, photoCanvas, 90, 470, W - 180, 760);
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = 6;
    ctx.strokeRect(90, 470, W - 180, 760);

    const cap = lang === 'en' ? meta.captionEn : meta.captionJa;
    ctx.fillStyle = isDark ? '#e2e8f0' : '#292524';
    ctx.font = '700 30px sans-serif';
    ctx.fillText(cap.slice(0, 30), W / 2, 1340);
    if (cap.length > 30) {
      ctx.fillText(cap.slice(30, 60), W / 2, 1390);
    }

    ctx.fillStyle = isDark ? '#f472b6' : '#be123c';
    ctx.font = '900 32px monospace';
    ctx.fillText(meta.exif, W / 2, 1520);

    ctx.fillStyle = isDark ? '#cbd5e1' : '#57534e';
    ctx.font = '900 28px sans-serif';
    ctx.fillText(
      penName?.trim()
        ? `${lang === 'en' ? 'BYLINE:' : '特派員:'} ${penName.trim()} • v7.1`
        : 'PRISON ROMANCE v7.1 • MOBILE WALLPAPER EDITION',
      W / 2,
      1660,
    );

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `prison-romance-wallpaper-${cardId}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {}
}

/** Exports Tonight's Auto-Generated 4-Panel Comedy Strip as a crisp PNG! */
export function download4PanelComicPng(opts: {
  lang: Lang;
  paperName: string;
  penName: string;
  panels: Array<{
    tag: string;
    caption: string;
    cardId: ScoopCardId;
  }>;
}): void {
  try {
    const out = document.createElement('canvas');
    const W = 980;
    const H = 1360;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#faf3e0';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 10;
    ctx.strokeRect(16, 16, W - 32, H - 32);

    ctx.fillStyle = '#1c1917';
    ctx.font = '900 36px serif';
    ctx.textAlign = 'center';
    const header =
      opts.lang === 'en'
        ? `${opts.paperName.trim() || 'THE PRISON TIMES'} — 4-PANEL COMEDY STRIP`
        : `${opts.paperName.trim() || 'プリズン日報'}・爆笑4コマあらすじ漫画`;
    ctx.fillText(header.slice(0, 34), W / 2, 74);

    const panelW = 420;
    const panelH = 540;
    const coords = [
      [52, 115],
      [508, 115],
      [52, 705],
      [508, 705],
    ];

    opts.panels.slice(0, 4).forEach((p, idx) => {
      const [px, py] = coords[idx];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px, py, panelW, panelH);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 5;
      ctx.strokeRect(px, py, panelW, panelH);

      const artCanvas = document.createElement('canvas');
      renderEditorialScoopCanvas(artCanvas, p.cardId, opts.lang, false, idx === 3);
      drawCoverImage(ctx, artCanvas, px + 14, py + 54, panelW - 28, 320);
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 3;
      ctx.strokeRect(px + 14, py + 54, panelW - 28, 320);

      ctx.fillStyle = idx === 3 ? '#e11d48' : '#1e293b';
      ctx.fillRect(px + 14, py + 12, 145, 34);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 18px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(p.tag, px + 24, py + 35);

      ctx.fillStyle = '#1c1917';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      const line1 = p.caption.slice(0, 19);
      const line2 = p.caption.slice(19, 38);
      ctx.fillText(line1, px + panelW / 2, py + 432);
      if (line2) ctx.fillText(line2, px + panelW / 2, py + 468);
    });

    ctx.fillStyle = '#57534e';
    ctx.font = '700 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `PRISON ROMANCE v7.1 • BY ${opts.penName.trim() || 'ACE REPORTER'}`,
      W / 2,
      H - 36,
    );

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prison-romance-4panel-comic.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {}
}

/** Grand Finale Golden Press Hall-of-Fame Diploma PNG (1280x860) */
export function downloadGrandDiplomaPng(opts: {
  lang: Lang;
  penName: string;
  paperName: string;
  completionPct: number;
  nightsCleared: number;
  albumCount: number;
  albumTotal: number;
  trophiesCount: number;
  trophiesTotal: number;
  endingsCount: number;
  endingsTotal: number;
  lifetimeScore: number;
}): void {
  try {
    const out = document.createElement('canvas');
    const W = 1280;
    const H = 860;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(0.5, '#2b0924');
    bg.addColorStop(1, '#1c1208');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.strokeRect(46, 46, W - 92, H - 92);

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      opts.lang === 'en'
        ? 'OFFICIAL PRESS SYNDICATE • GRAND FINALE DIPLOMA'
        : 'プリズン報道協会公式・朝刊殿堂ゴールデン認定証',
      W / 2,
      115,
    );

    ctx.fillStyle = '#f472b6';
    ctx.font = '900 54px serif';
    ctx.fillText(
      opts.paperName.trim() ||
        (opts.lang === 'en' ? 'PRISON ROMANCE v7.1' : 'プリズンロマンス v7.1'),
      W / 2,
      195,
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px sans-serif';
    ctx.fillText(
      opts.penName.trim() ||
        (opts.lang === 'en' ? 'LEGENDARY PAPARAZZI' : '伝説の朝刊スター特派員'),
      W / 2,
      288,
    );

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 24px sans-serif';
    ctx.fillText(
      opts.lang === 'en'
        ? `OVERALL WORLD TOUR COMPLETION: ${opts.completionPct}% • EDITORIAL ARCHIVE!!`
        : `ワールドツアー総合コンプリート率 ${opts.completionPct}% ・ 朝刊特装殿堂!!`,
      W / 2,
      348,
    );

    const stats = [
      [opts.lang === 'en' ? 'NIGHTS CLEARED' : '制覇ステージ', `${opts.nightsCleared} / 20`],
      [opts.lang === 'en' ? 'SCOOP ALBUM' : '激写図鑑', `${opts.albumCount} / ${opts.albumTotal}`],
      [opts.lang === 'en' ? 'TROPHIES' : '実績トロフィー', `${opts.trophiesCount} / ${opts.trophiesTotal}`],
      [opts.lang === 'en' ? 'ENDINGS' : 'ED図鑑', `${opts.endingsCount} / ${opts.endingsTotal}`],
    ];
    stats.forEach(([k, v], i) => {
      const bx = 110 + i * 272;
      const by = 410;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx, by, 245, 130);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, 245, 130);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 18px sans-serif';
      ctx.fillText(k, bx + 122, by + 48);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 34px monospace';
      ctx.fillText(v, bx + 122, by + 98);
    });

    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 28px monospace';
    ctx.fillText(
      `LIFETIME SCOOP SCORE: ${opts.lifetimeScore.toLocaleString()} PT`,
      W / 2,
      625,
    );

    ctx.beginPath();
    ctx.arc(W / 2, 725, 62, 0, Math.PI * 2);
    ctx.fillStyle = '#eab308';
    ctx.fill();
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('v7.1 PRO', W / 2, 722);
    ctx.font = '900 16px sans-serif';
    ctx.fillText('VERIFIED ★', W / 2, 748);

    const url = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prison-romance-grand-diploma.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {}
}
