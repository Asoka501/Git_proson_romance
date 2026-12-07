import React, {useEffect, useRef} from 'react';
import {RARITY_STYLE, getScoopCardMeta} from './scoopAlbum';
import type {Lang, ScoopCardId} from './types';

export interface NewspaperScoopPhotoProps {
  cardId: ScoopCardId;
  lang: Lang;
  large?: boolean;
  locked?: boolean;
  foil?: boolean;
  customStamp?: string;
}

interface PaletteTheme {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  rimA: string;
  rimB: string;
  accent: string;
  cityTint: string;
  searchlight: string;
}

const CARD_PALETTES: Record<ScoopCardId, PaletteTheme> = {
  forbidden_rendezvous: {
    skyTop: '#160b2e',
    skyMid: '#701a5c',
    skyLow: '#fb7185',
    rimA: '#f472b6',
    rimB: '#38bdf8',
    accent: '#fda4af',
    cityTint: '#1e1033',
    searchlight: 'rgba(244, 114, 182, 0.28)',
  },
  phantom_heist: {
    skyTop: '#081226',
    skyMid: '#1e3a5f',
    skyLow: '#f59e0b',
    rimA: '#38bdf8',
    rimB: '#facc15',
    accent: '#fde047',
    cityTint: '#0c182c',
    searchlight: 'rgba(56, 189, 248, 0.25)',
  },
  k9_sweetheart: {
    skyTop: '#1f1024',
    skyMid: '#9d174d',
    skyLow: '#fbbf24',
    rimA: '#fde047',
    rimB: '#f472b6',
    accent: '#fbcfe8',
    cityTint: '#261329',
    searchlight: 'rgba(251, 191, 36, 0.26)',
  },
  cellblock_brawl: {
    skyTop: '#1c0c14',
    skyMid: '#991b1b',
    skyLow: '#f97316',
    rimA: '#facc15',
    rimB: '#fb7185',
    accent: '#fef08a',
    cityTint: '#240f15',
    searchlight: 'rgba(249, 115, 22, 0.3)',
  },
  blackout_kiss: {
    skyTop: '#090318',
    skyMid: '#4c1d95',
    skyLow: '#ec4899',
    rimA: '#e879f9',
    rimB: '#22d3ee',
    accent: '#f5d0fe',
    cityTint: '#120726',
    searchlight: 'rgba(232, 121, 249, 0.34)',
  },
  justice_hero: {
    skyTop: '#0a1f44',
    skyMid: '#0369a1',
    skyLow: '#fbbf24',
    rimA: '#fef08a',
    rimB: '#38bdf8',
    accent: '#bae6fd',
    cityTint: '#0e2545',
    searchlight: 'rgba(254, 240, 138, 0.32)',
  },
  love_triangle: {
    skyTop: '#2a061b',
    skyMid: '#be123c',
    skyLow: '#fb923c',
    rimA: '#ff4d8d',
    rimB: '#fde047',
    accent: '#fecdd3',
    cityTint: '#2d081c',
    searchlight: 'rgba(255, 77, 141, 0.34)',
  },
  broadcast_prank: {
    skyTop: '#081b2e',
    skyMid: '#0e7490',
    skyLow: '#f472b6',
    rimA: '#22d3ee',
    rimB: '#fde047',
    accent: '#f9a8d4',
    cityTint: '#0b1e33',
    searchlight: 'rgba(34, 211, 238, 0.32)',
  },
  rival_paparazzi_ko: {
    skyTop: '#061f18',
    skyMid: '#047857',
    skyLow: '#fbbf24',
    rimA: '#34d399',
    rimB: '#facc15',
    accent: '#a7f3d0',
    cityTint: '#07241c',
    searchlight: 'rgba(52, 211, 153, 0.3)',
  },
  director_impersonator: {
    skyTop: '#1c0826',
    skyMid: '#9f1239',
    skyLow: '#fde047',
    rimA: '#fef08a',
    rimB: '#38bdf8',
    accent: '#fde68a',
    cityTint: '#200a2b',
    searchlight: 'rgba(254, 240, 138, 0.35)',
  },
  director_scandal: {
    skyTop: '#14051e',
    skyMid: '#7e1244',
    skyLow: '#facc15',
    rimA: '#fef08a',
    rimB: '#f43f5e',
    accent: '#ffffff',
    cityTint: '#1c0824',
    searchlight: 'rgba(250, 204, 21, 0.34)',
  },
  prison_musical: {
    skyTop: '#1a0633',
    skyMid: '#c026d3',
    skyLow: '#facc15',
    rimA: '#fde047',
    rimB: '#38bdf8',
    accent: '#fbcfe8',
    cityTint: '#21093d',
    searchlight: 'rgba(244, 114, 182, 0.4)',
  },
};

function drawHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  fill: string,
  stroke?: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size, -size * 0.15, -size * 0.9, -size * 0.95, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.9, -size * 0.95, size, -size * 0.15, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

function drawRosePetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a high-contrast neo-noir graphic-novel portrait bust with crisp inked linework,
 * multi-tone cel shading, dramatic sunset/neon rim lighting, expressive stylish eyes,
 * sculpted hair/caps, tailored uniforms, and glossy specular highlights.
 */
function drawStylizedCharacter(
  ctx: CanvasRenderingContext2D,
  opts: {
    cx: number;
    cy: number;
    scale: number;
    flip?: boolean;
    role: 'guard' | 'prisoner' | 'director' | 'boss';
    rimColor: string;
    blush?: boolean;
    sunglasses?: boolean;
    wink?: boolean;
  },
) {
  const {cx, cy, scale, flip = false, role, rimColor, blush = true, sunglasses = false, wink = false} = opts;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip ? -scale : scale, scale);

  const jacketMain =
    role === 'director'
      ? '#f8fafc'
      : role === 'guard'
        ? '#1e3a8a'
        : role === 'boss'
          ? '#991b1b'
          : '#ea580c';
  const jacketShadow =
    role === 'director'
      ? '#94a3b8'
      : role === 'guard'
        ? '#0f172a'
        : role === 'boss'
          ? '#450a0a'
          : '#7c2d12';
  const hairColor =
    role === 'director'
      ? '#4c0519'
      : role === 'guard'
        ? '#0f172a'
        : role === 'boss'
          ? '#27272a'
          : '#1e1b4b';
  const skinLight = role === 'boss' ? '#e5b288' : '#fde2c8';
  const skinShadow = role === 'boss' ? '#b87c52' : '#d99e78';

  // --- Back Hair / Coat Collar Silhouette ---
  ctx.beginPath();
  ctx.moveTo(-98, 175);
  ctx.quadraticCurveTo(-108, 60, -56, 36);
  ctx.lineTo(56, 36);
  ctx.quadraticCurveTo(108, 60, 98, 175);
  ctx.closePath();
  const coatGrad = ctx.createLinearGradient(-85, 36, 85, 175);
  coatGrad.addColorStop(0, jacketMain);
  coatGrad.addColorStop(0.55, jacketMain);
  coatGrad.addColorStop(1, jacketShadow);
  ctx.fillStyle = coatGrad;
  ctx.fill();

  // Sharp Comic Rim Highlight on shoulder
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-94, 165);
  ctx.quadraticCurveTo(-104, 62, -52, 38);
  ctx.stroke();

  // Bold graphic-novel outer ink
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-98, 175);
  ctx.quadraticCurveTo(-108, 60, -56, 36);
  ctx.lineTo(56, 36);
  ctx.quadraticCurveTo(108, 60, 98, 175);
  ctx.stroke();

  // Tailored Lapels, Shirt, Tie / Jumpsuit Zipper & Gold Epaulettes
  if (role === 'director' || role === 'guard') {
    // Crisp shirt V-neck
    ctx.beginPath();
    ctx.moveTo(-26, 36);
    ctx.lineTo(26, 36);
    ctx.lineTo(0, 128);
    ctx.closePath();
    ctx.fillStyle = role === 'director' ? '#1e1b4b' : '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Crimson silk tie / ascot
    ctx.beginPath();
    ctx.moveTo(-9, 52);
    ctx.lineTo(9, 52);
    ctx.lineTo(13, 125);
    ctx.lineTo(0, 142);
    ctx.lineTo(-13, 125);
    ctx.closePath();
    ctx.fillStyle = role === 'director' ? '#f43f5e' : '#b91c1c';
    ctx.fill();
    ctx.stroke();

    // Wide stylized collar lapels
    ctx.fillStyle = role === 'director' ? '#be123c' : '#172554';
    ctx.beginPath();
    ctx.moveTo(-48, 36);
    ctx.lineTo(-16, 48);
    ctx.lineTo(-26, 118);
    ctx.lineTo(-64, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(48, 36);
    ctx.lineTo(16, 48);
    ctx.lineTo(26, 118);
    ctx.lineTo(64, 88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold shoulder epaulettes & chest star badge
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-82, 42, 34, 12);
    ctx.strokeRect(-82, 42, 34, 12);
    ctx.fillRect(48, 42, 34, 12);
    ctx.strokeRect(48, 42, 34, 12);

    ctx.beginPath();
    ctx.arc(44, 96, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.stroke();
  } else {
    // Stylized open-collar prison jumpsuit with graphic stripes & chain tag
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(-24, 36);
    ctx.lineTo(24, 36);
    ctx.lineTo(0, 112);
    ctx.closePath();
    ctx.fill();

    // Bold collar flaps
    ctx.fillStyle = jacketShadow;
    ctx.beginPath();
    ctx.moveTo(-54, 36);
    ctx.lineTo(-16, 54);
    ctx.lineTo(-32, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, 36);
    ctx.lineTo(16, 54);
    ctx.lineTo(32, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Diagonal bold prison band
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-78, 112);
    ctx.lineTo(78, 112);
    ctx.moveTo(-84, 142);
    ctx.lineTo(84, 142);
    ctx.stroke();

    // Number tag patch
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(28, 76, 40, 20);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 76, 40, 20);
    ctx.fillStyle = '#09090b';
    ctx.font = '900 11px monospace';
    ctx.fillText('777', 38, 90);
  }

  // --- Sculpted Neck & Jaw Shadow ---
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.moveTo(-18, 8);
  ctx.lineTo(18, 8);
  ctx.lineTo(22, 56);
  ctx.quadraticCurveTo(0, 66, -22, 56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // --- Flowing Back Hair (for Director / Prisoner style) ---
  if (role === 'director') {
    ctx.beginPath();
    ctx.moveTo(-58, -42);
    ctx.quadraticCurveTo(-78, 28, -56, 78);
    ctx.lineTo(56, 78);
    ctx.quadraticCurveTo(78, 28, 58, -42);
    ctx.closePath();
    ctx.fillStyle = hairColor;
    ctx.fill();
    ctx.stroke();
  }

  // --- Expressive Chiseled Anime/Neo-Noir Face ---
  ctx.beginPath();
  ctx.moveTo(-44, -44);
  ctx.quadraticCurveTo(-48, -4, -34, 18);
  ctx.quadraticCurveTo(-12, 40, 0, 42);
  ctx.quadraticCurveTo(16, 40, 36, 16);
  ctx.quadraticCurveTo(46, -6, 42, -44);
  ctx.quadraticCurveTo(0, -68, -44, -44);
  ctx.closePath();
  const faceGrad = ctx.createLinearGradient(-44, -40, 44, 34);
  faceGrad.addColorStop(0, skinLight);
  faceGrad.addColorStop(0.68, skinLight);
  faceGrad.addColorStop(1, skinShadow);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Cheek rim glow
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, -30);
  ctx.quadraticCurveTo(-45, -2, -32, 16);
  ctx.stroke();

  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-44, -44);
  ctx.quadraticCurveTo(-48, -4, -34, 18);
  ctx.quadraticCurveTo(-12, 40, 0, 42);
  ctx.quadraticCurveTo(16, 40, 36, 16);
  ctx.quadraticCurveTo(46, -6, 42, -44);
  ctx.stroke();

  // Warm romantic blush airbrush
  if (blush) {
    const blGradL = ctx.createRadialGradient(-20, 4, 2, -20, 4, 15);
    blGradL.addColorStop(0, 'rgba(244, 63, 94, 0.58)');
    blGradL.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = blGradL;
    ctx.beginPath();
    ctx.arc(-20, 4, 15, 0, Math.PI * 2);
    ctx.fill();

    const blGradR = ctx.createRadialGradient(22, 4, 2, 22, 4, 15);
    blGradR.addColorStop(0, 'rgba(244, 63, 94, 0.58)');
    blGradR.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = blGradR;
    ctx.beginPath();
    ctx.arc(22, 4, 15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sharp eyes OR glossy aviator sunglasses
  if (sunglasses) {
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-36, -24, 32, 20, 6);
    ctx.roundRect(6, -24, 32, 20, 6);
    ctx.fill();
    ctx.stroke();
    // Diagonal lens gloss
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, -10);
    ctx.lineTo(-14, -22);
    ctx.moveTo(12, -10);
    ctx.lineTo(28, -22);
    ctx.stroke();
  } else {
    // Left Eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-18, -12, 11, 7, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = role === 'director' ? '#be123c' : '#1d4ed8';
    ctx.beginPath();
    ctx.arc(-16, -12, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(-16, -12, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-18, -14, 2, 0, Math.PI * 2);
    ctx.fill();
    // Upper lash & brow
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-30, -15);
    ctx.quadraticCurveTo(-18, -23, -6, -14);
    ctx.stroke();

    // Right Eye (wink or sharp gaze)
    if (wink) {
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(8, -12);
      ctx.quadraticCurveTo(19, -20, 30, -11);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(19, -12, 11, 7, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = role === 'director' ? '#be123c' : '#1d4ed8';
      ctx.beginPath();
      ctx.arc(17, -12, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(17, -12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(15, -14, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(7, -14);
      ctx.quadraticCurveTo(19, -23, 31, -15);
      ctx.stroke();
    }
  }

  // Stylized Nose Shadow & Confident Smirk / Smile
  ctx.strokeStyle = '#9a6544';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 10);
  ctx.stroke();

  ctx.strokeStyle = role === 'director' ? '#be123c' : '#7f1d1d';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 21);
  ctx.quadraticCurveTo(2, 29, 14, 19);
  ctx.stroke();

  // --- Sculpted Hair Bangs ---
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.moveTo(-48, -32);
  ctx.quadraticCurveTo(-50, -72, 0, -76);
  ctx.quadraticCurveTo(50, -72, 48, -32);
  ctx.lineTo(36, -18);
  ctx.lineTo(24, -44);
  ctx.lineTo(6, -20);
  ctx.lineTo(-8, -46);
  ctx.lineTo(-26, -20);
  ctx.lineTo(-36, -42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Hair glossy highlight band
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -54);
  ctx.quadraticCurveTo(0, -64, 24, -52);
  ctx.stroke();

  // --- Peaked Officer Cap / Director Crown Cap / Red Headband ---
  if (role === 'guard' || role === 'director') {
    ctx.beginPath();
    ctx.moveTo(-54, -44);
    ctx.lineTo(-64, -76);
    ctx.quadraticCurveTo(0, -98, 64, -76);
    ctx.lineTo(54, -44);
    ctx.closePath();
    ctx.fillStyle = role === 'director' ? '#881337' : '#0f172a';
    ctx.fill();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Gold braided band
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-52, -52, 104, 9);
    ctx.strokeRect(-52, -52, 104, 9);

    // Glossy visor brim
    ctx.beginPath();
    ctx.moveTo(-50, -44);
    ctx.quadraticCurveTo(0, -30, 56, -44);
    ctx.lineTo(48, -50);
    ctx.quadraticCurveTo(0, -42, -48, -50);
    ctx.closePath();
    ctx.fillStyle = '#18181b';
    ctx.fill();
    ctx.stroke();

    // Golden crest emblem
    ctx.beginPath();
    ctx.arc(0, -68, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.stroke();
  } else if (role === 'boss') {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-46, -50, 92, 11);
    ctx.strokeRect(-46, -50, 92, 11);
  }

  ctx.restore();
}

function drawCuteK9Center(ctx: CanvasRenderingContext2D, cx: number, cy: number, rimColor: string) {
  ctx.save();
  ctx.translate(cx, cy);

  // Body & Fluffy Neck
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 68, 62, 74, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream chest fur
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(0, 74, 34, 46, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red collar + gold tag
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.roundRect(-48, 22, 96, 18, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 42, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.stroke();

  // Floppy ears
  ctx.fillStyle = '#5c2808';
  ctx.beginPath();
  ctx.ellipse(-56, -12, 22, 42, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(56, -12, 22, 42, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head with warm rim light
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, -18, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -18, 50, Math.PI * 0.9, Math.PI * 1.65);
  ctx.stroke();
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, -18, 52, 0, Math.PI * 2);
  ctx.stroke();

  // Snout
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Heart Eyes!
  drawHeart(ctx, -20, -24, 15, -0.1, '#ff2e63', '#ffffff');
  drawHeart(ctx, 20, -24, 15, 0.1, '#ff2e63', '#ffffff');

  // Happy tongue
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.roundRect(-9, 10, 18, 22, 9);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function renderScoopCanvas(
  canvas: HTMLCanvasElement,
  cardId: ScoopCardId,
  lang: Lang,
  locked: boolean,
  foil: boolean,
  customStamp?: string,
) {
  const W = 960;
  const H = 440;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const meta = getScoopCardMeta(cardId);
  const pal = CARD_PALETTES[cardId];

  // 1. Lush Neo-Noir Sunset / Midnight Gradient Sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, pal.skyTop);
  skyGrad.addColorStop(0.55, pal.skyMid);
  skyGrad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Stylized Comic Sun / Full Moon Disc with Atmospheric Glow
  const moonX = cardId === 'justice_hero' ? 480 : 480;
  const moonY = 175;
  const glowR = ctx.createRadialGradient(moonX, moonY, 35, moonX, moonY, 270);
  glowR.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  glowR.addColorStop(0.35, pal.searchlight);
  glowR.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowR;
  ctx.fillRect(0, 0, W, H);

  ctx.beginPath();
  ctx.arc(moonX, moonY, 108, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 245, 235, 0.28)';
  ctx.fill();

  // 3. Dramatic Prison Watchtower & Neon Skyline Silhouette
  ctx.fillStyle = pal.cityTint;
  const buildings = [
    [0, 260, 120, 180],
    [105, 210, 95, 230],
    [190, 285, 110, 155],
    [665, 275, 115, 165],
    [765, 200, 105, 240],
    [860, 255, 110, 185],
  ];
  for (const [bx, by, bw, bh] of buildings) {
    ctx.fillRect(bx, by, bw, bh);
    // Warm lit cell windows
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    for (let wy = by + 20; wy < H - 30; wy += 28) {
      for (let wx = bx + 14; wx < bx + bw - 18; wx += 26) {
        if ((wx + wy) % 3 !== 0) ctx.fillRect(wx, wy, 12, 10);
      }
    }
    ctx.fillStyle = pal.cityTint;
  }

  // Sweeping Searchlight Beams
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const drawBeam = (ox: number, oy: number, tx1: number, tx2: number) => {
    const bGrad = ctx.createLinearGradient(ox, oy, (tx1 + tx2) * 0.5, 0);
    bGrad.addColorStop(0, pal.searchlight);
    bGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx1, 0);
    ctx.lineTo(tx2, 0);
    ctx.closePath();
    ctx.fill();
  };
  drawBeam(145, 215, 320, 480);
  drawBeam(815, 205, 490, 660);
  ctx.restore();

  // Subtle Comic Split-Panel Diagonal Framing Bars (bold noir illustration layout)
  ctx.save();
  ctx.strokeStyle = 'rgba(9, 9, 11, 0.72)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(315, 0);
  ctx.lineTo(270, H);
  ctx.moveTo(645, 0);
  ctx.lineTo(690, H);
  ctx.stroke();
  ctx.restore();

  // 4. Cast Composition Unique to Each Scoop Card!
  if (cardId === 'prison_musical') {
    // Grand 4-character Rooftop Musical Spectacle!
    drawStylizedCharacter(ctx, {
      cx: 135,
      cy: 310,
      scale: 0.96,
      role: 'guard',
      rimColor: '#38bdf8',
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 825,
      cy: 310,
      scale: 0.96,
      flip: true,
      role: 'boss',
      rimColor: '#fb7185',
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 350,
      cy: 280,
      scale: 1.18,
      role: 'director',
      rimColor: '#fef08a',
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 615,
      cy: 280,
      scale: 1.2,
      flip: true,
      role: 'prisoner',
      rimColor: '#f472b6',
      wink: true,
    });
  } else if (cardId === 'director_impersonator') {
    // Trickster posing in Regal Director coat while two guards salute!
    drawStylizedCharacter(ctx, {
      cx: 185,
      cy: 305,
      scale: 1.0,
      role: 'guard',
      rimColor: '#38bdf8',
      sunglasses: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 775,
      cy: 305,
      scale: 1.0,
      flip: true,
      role: 'guard',
      rimColor: '#38bdf8',
      sunglasses: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 480,
      cy: 270,
      scale: 1.32,
      role: 'director',
      rimColor: '#fef08a',
      wink: true,
      sunglasses: true,
    });
  } else if (cardId === 'broadcast_prank') {
    // Trickster hijacking retro PA mic with soundwaves while guard panics!
    drawStylizedCharacter(ctx, {
      cx: 305,
      cy: 285,
      scale: 1.24,
      role: 'prisoner',
      rimColor: '#22d3ee',
      wink: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 695,
      cy: 300,
      scale: 1.12,
      flip: true,
      role: 'guard',
      rimColor: '#fde047',
      blush: true,
    });
    // Retro silver broadcast microphone icon at center
    ctx.save();
    ctx.translate(480, 240);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 4;
    for (const r of [46, 72, 98]) {
      ctx.globalAlpha = 0.65 - r * 0.004;
      ctx.beginPath();
      ctx.arc(0, -24, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-22, -62, 44, 72, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-5, 10, 10, 70);
    ctx.restore();
  } else if (cardId === 'rival_paparazzi_ko') {
    // Trickster out-snapping Rival with lens flash!
    drawStylizedCharacter(ctx, {
      cx: 325,
      cy: 282,
      scale: 1.26,
      role: 'prisoner',
      rimColor: '#34d399',
      sunglasses: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 670,
      cy: 300,
      scale: 1.1,
      flip: true,
      role: 'boss',
      rimColor: '#facc15',
      blush: true,
    });
  } else if (cardId === 'director_scandal') {
    // Center Regal Director flanked by dramatic guard & trickster!
    drawStylizedCharacter(ctx, {
      cx: 185,
      cy: 300,
      scale: 1.05,
      role: 'guard',
      rimColor: pal.rimB,
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 775,
      cy: 300,
      scale: 1.05,
      flip: true,
      role: 'prisoner',
      rimColor: pal.rimA,
      wink: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 480,
      cy: 270,
      scale: 1.32,
      role: 'director',
      rimColor: '#fef08a',
      blush: true,
    });
  } else if (cardId === 'love_triangle') {
    // 3 overlapping passionate portraits in a fiery love triangle!
    drawStylizedCharacter(ctx, {
      cx: 215,
      cy: 295,
      scale: 1.15,
      role: 'guard',
      rimColor: '#ff4d8d',
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 745,
      cy: 295,
      scale: 1.15,
      flip: true,
      role: 'boss',
      rimColor: '#fde047',
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 480,
      cy: 280,
      scale: 1.24,
      role: 'prisoner',
      rimColor: '#fda4af',
      wink: true,
    });
  } else if (cardId === 'k9_sweetheart') {
    drawStylizedCharacter(ctx, {
      cx: 215,
      cy: 305,
      scale: 1.05,
      role: 'prisoner',
      rimColor: pal.rimA,
      wink: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 755,
      cy: 305,
      scale: 1.05,
      flip: true,
      role: 'guard',
      rimColor: pal.rimB,
      blush: true,
    });
    drawCuteK9Center(ctx, 480, 248, pal.rimA);
  } else if (cardId === 'cellblock_brawl') {
    drawStylizedCharacter(ctx, {
      cx: 290,
      cy: 285,
      scale: 1.22,
      role: 'guard',
      rimColor: '#facc15',
      sunglasses: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 670,
      cy: 285,
      scale: 1.22,
      flip: true,
      role: 'boss',
      rimColor: '#fb7185',
      sunglasses: true,
    });
  } else if (cardId === 'justice_hero') {
    drawStylizedCharacter(ctx, {
      cx: 215,
      cy: 315,
      scale: 0.98,
      role: 'boss',
      rimColor: '#f87171',
      blush: false,
    });
    drawStylizedCharacter(ctx, {
      cx: 500,
      cy: 270,
      scale: 1.32,
      role: 'prisoner',
      rimColor: '#fef08a',
      wink: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 770,
      cy: 305,
      scale: 1.05,
      flip: true,
      role: 'guard',
      rimColor: '#38bdf8',
      blush: true,
    });
  } else if (cardId === 'phantom_heist') {
    drawStylizedCharacter(ctx, {
      cx: 320,
      cy: 285,
      scale: 1.22,
      role: 'prisoner',
      rimColor: '#38bdf8',
      sunglasses: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 685,
      cy: 300,
      scale: 1.12,
      flip: true,
      role: 'guard',
      rimColor: '#facc15',
      blush: true,
    });
  } else {
    // forbidden_rendezvous & blackout_kiss: close romantic noir duo!
    drawStylizedCharacter(ctx, {
      cx: 335,
      cy: 282,
      scale: 1.26,
      role: 'guard',
      rimColor: pal.rimA,
      blush: true,
    });
    drawStylizedCharacter(ctx, {
      cx: 625,
      cy: 282,
      scale: 1.26,
      flip: true,
      role: 'prisoner',
      rimColor: pal.rimB,
      wink: true,
    });
  }

  // 5. Lush Foreground Effects: Floating Bokeh, Rose Petals, Glowing Hearts & Love Letters
  const bokehSpots = [
    [95, 78, 34, pal.rimA],
    [860, 88, 42, pal.rimB],
    [480, 62, 26, '#ffffff'],
    [165, 360, 28, pal.accent],
    [795, 355, 32, pal.rimA],
  ] as const;
  for (const [bx, by, br, col] of bokehSpots) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(1, br), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Romantic petals & glossy hearts
  const heartPositions = [
    [480, 128, 36, -0.08],
    [358, 92, 20, -0.22],
    [604, 96, 22, 0.22],
    [125, 195, 18, -0.18],
    [835, 188, 20, 0.16],
  ];
  for (const [hx, hy, hs, hr] of heartPositions) {
    drawHeart(ctx, hx, hy, hs, hr, '#ff2e63', '#ffffff');
  }
  for (let i = 0; i < 14; i++) {
    const px = ((i * 79 + 40) % (W - 80)) + 40;
    const py = ((i * 53 + 25) % (H - 60)) + 30;
    drawRosePetal(
      ctx,
      px,
      py,
      10 + (i % 4) * 3,
      5 + (i % 3) * 2,
      i * 0.7,
      i % 2 === 0 ? 'rgba(251, 113, 133, 0.85)' : 'rgba(254, 240, 138, 0.8)',
    );
  }

  // Wax-sealed flying Love Letter
  ctx.save();
  ctx.translate(120, 345);
  ctx.rotate(-0.24);
  ctx.fillStyle = '#fff1f2';
  ctx.strokeStyle = '#09090b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-42, -26, 84, 52, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-40, -24);
  ctx.lineTo(0, 6);
  ctx.lineTo(40, -24);
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 6, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#be123c';
  ctx.fill();
  ctx.restore();

  // 6. Paparazzi Camera Flash Starburst & Cinematic Vignette
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.35, W * 0.5, H * 0.5, W * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(9, 6, 16, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Diagonal lens flash streak
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const flashGrad = ctx.createLinearGradient(0, 0, 260, 180);
  flashGrad.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
  flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = flashGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(310, 0);
  ctx.lineTo(155, 195);
  ctx.lineTo(0, 125);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Subtle Magazine Viewfinder Brackets & EXIF Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 3.5;
  const pad = 18;
  const len = 34;
  ctx.beginPath();
  ctx.moveTo(pad, pad + len);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + len, pad);
  ctx.moveTo(W - pad - len, pad);
  ctx.lineTo(W - pad, pad);
  ctx.lineTo(W - pad, pad + len);
  ctx.moveTo(pad, H - pad - len);
  ctx.lineTo(pad, H - pad);
  ctx.lineTo(pad + len, H - pad);
  ctx.moveTo(W - pad - len, H - pad);
  ctx.lineTo(W - pad, H - pad);
  ctx.lineTo(W - pad, H - pad - len);
  ctx.stroke();

  // EXIF bar
  ctx.fillStyle = 'rgba(9, 9, 11, 0.68)';
  ctx.fillRect(26, H - 44, 285, 24);
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 13px monospace';
  ctx.fillText(meta.exif, 36, H - 27);

  // Tilted High-Contrast Rarity & Exclusive Stamp
  ctx.save();
  ctx.translate(W - 145, 58);
  ctx.rotate(0.12);
  ctx.fillStyle =
    meta.rarity === 'UR'
      ? '#e11d48'
      : meta.rarity === 'SSR'
        ? '#d97706'
        : meta.rarity === 'SR'
          ? '#a21caf'
          : '#0284c7';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-115, -24, 230, 48, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 21px sans-serif';
  ctx.textAlign = 'center';
  const stampLabel =
    customStamp && customStamp.trim().length > 0
      ? customStamp
      : lang === 'en'
        ? `${meta.rarity} • EXCLUSIVE`
        : `${meta.rarity} ★ 独占激写`;
  ctx.fillText(stampLabel, 0, 7);
  ctx.restore();

  // Golden Foil Holographic Frame & Shimmer Seal for Live Best Shots!
  if (foil && !locked) {
    const foilGrad = ctx.createLinearGradient(0, 0, W, H);
    foilGrad.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    foilGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.05)');
    foilGrad.addColorStop(0.55, 'rgba(250, 204, 21, 0.28)');
    foilGrad.addColorStop(0.8, 'rgba(244, 114, 182, 0.16)');
    foilGrad.addColorStop(1, 'rgba(254, 240, 138, 0.28)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = foilGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Ornate double gold foil inner border
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2;
    ctx.strokeRect(13, 13, W - 26, H - 26);

    // Gold Best-Shot Ribbon Seal (bottom right)
    ctx.save();
    ctx.translate(W - 115, H - 36);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-92, -16, 184, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'en' ? '✨ GOLD FOIL SHOT' : '✨ 箔押しベストショット', 0, 5);
    ctx.restore();
  }

  // Locked silhouette veil if viewing an undiscovered album slot
  if (locked) {
    ctx.fillStyle = 'rgba(10, 12, 24, 0.88)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.font = '900 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', W / 2, H / 2 + 28);
  }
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
  const meta = getScoopCardMeta(cardId);
  const style = RARITY_STYLE[meta.rarity];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderScoopCanvas(canvas, cardId, lang, locked, foil, customStamp);
  }, [cardId, lang, locked, foil, customStamp]);

  const title = locked
    ? lang === 'en'
      ? '??? UNDISCOVERED SCOOP'
      : '？？？ 未発見スクープ'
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

  return (
    <div
      className={`w-full border-2 ${
        foil && !locked ? 'border-yellow-300 ring-2 ring-amber-400/70' : style.border
      } bg-stone-950 rounded-lg overflow-hidden shadow-lg ${style.glow} ${
        large ? '' : '[@media(max-height:450px)]:hidden'
      }`}>
      <div
        className={`relative w-full aspect-[960/440] ${
          large ? 'max-h-[210px]' : 'max-h-[146px]'
        } overflow-hidden`}>
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover block"
          aria-label={title}
        />
        <div
          className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded border text-[10px] font-black shadow ${style.badgeBg}`}>
          {meta.rarity} {'★'.repeat(Math.min(5, meta.stars))}
          {foil && !locked ? ' ✨' : ''}
        </div>
      </div>
      <div className="px-2 py-1 bg-stone-900 border-t border-stone-700 flex flex-col">
        <div className="text-[11px] font-black text-amber-200 truncate">
          {title}
        </div>
        <div className="text-[10px] font-medium text-stone-300 truncate">
          {caption}
        </div>
      </div>
    </div>
  );
}

/**
 * Exports a high-resolution collector front-page newspaper cover PNG combining
 * vintage newsprint framing, headline, illustrated scoop photo, foil stamp & EXIF.
 */
export function downloadScoopPosterPng(opts: {
  cardId: ScoopCardId;
  lang: Lang;
  foil?: boolean;
  customStamp?: string;
  headline?: string;
}): void {
  try {
    const {cardId, lang, foil = false, customStamp, headline} = opts;
    const meta = getScoopCardMeta(cardId);
    const out = document.createElement('canvas');
    const W = 1080;
    const H = 760;
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // Vintage newsprint cream paper backdrop
    ctx.fillStyle = '#f6eedc';
    ctx.fillRect(0, 0, W, H);

    // Outer & inner ink frames
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(30, 30, W - 60, H - 60);

    // Masthead top bar
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 22px serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      lang === 'en'
        ? 'THE PRISON TIMES • COLLECTOR FRONT PAGE'
        : 'プリズン日報・特大一面ポスター永久保存版',
      48,
      72,
    );

    // Rarity pill on top right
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

    // Divider line
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(46, 90);
    ctx.lineTo(W - 46, 90);
    ctx.stroke();

    // Big Headline
    const titleText =
      headline && headline.trim().length > 0
        ? headline
        : lang === 'en'
          ? meta.titleEn
          : meta.titleJa;
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 34px serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleText.slice(0, 34), W / 2, 142);

    // Render 960x440 high-art illustration onto offscreen canvas and composite
    const photoCanvas = document.createElement('canvas');
    renderScoopCanvas(photoCanvas, cardId, lang, false, foil, customStamp);
    ctx.drawImage(photoCanvas, 60, 168, 960, 440);
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.strokeRect(60, 168, 960, 440);

    // Caption & Archive Footer
    const captionText = lang === 'en' ? meta.captionEn : meta.captionJa;
    ctx.fillStyle = '#292524';
    ctx.font = '700 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(captionText.slice(0, 52), W / 2, 650);

    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(60, 676);
    ctx.lineTo(W - 60, 676);
    ctx.stroke();

    ctx.fillStyle = '#57534e';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(meta.exif, 60, 706);
    ctx.textAlign = 'right';
    ctx.fillText(
      lang === 'en' ? 'PRISON ROMANCE ARCHIVE' : 'プリズンロマンス 朝刊アーカイブ',
      W - 60,
      706,
    );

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
