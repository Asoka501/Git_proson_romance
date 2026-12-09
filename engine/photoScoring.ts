/**
 * Milestone 1 / Sprint 1.4 — Live 3D Frustum Photo Projection Evaluator &
 * Front-Page Tabloid Newspaper Real-Capture Compositor.
 *
 * - Projects live 3D NPCs (head & feet) + mid-air Flying Props through the active Three.js
 *   PerspectiveCamera with real Wall Line-of-Sight occlusion!
 * - Computes live AF tracking brackets, Centering, Framing Size, Camera-Eye-Contact,
 *   Multi-Subject Group, and Decisive Moment Bonuses (Rendezvous, Triangle, Flying Hat,
 *   Banana Wipeout, Rare Cosplay, Surprise Jump, Breeze Flutter, Gala Dance).
 * - Composites the ACTUAL live WebGL screenshot onto a crisp 960x720 Front-Page Tabloid
 *   Newspaper PNG ready for in-game Gallery storage & 1-click download!
 */
import * as THREE from 'three';
import type {Lang, StageDefinition} from '../types';
import type {FlyingPropRuntime} from './flyingProps';
import type {RuntimeNpc} from './simTypes';
import {hasLineOfSight, npcDisplayName} from './spatialMath';

export type PhotoGrade = 'S+' | 'S' | 'A' | 'B' | 'C';

export interface ViewfinderSubjectBox {
  id: string;
  name: string;
  xNorm: number; // 0..1 screen left->right
  yNorm: number; // 0..1 screen top->bottom
  wNorm: number;
  hNorm: number;
  momentTagJa: string;
  momentTagEn: string;
  momentBonus: number;
  inCenter: boolean;
  facingCamera: boolean;
  isHot: boolean;
  onCooldown: boolean;
}

export interface ViewfinderEvalResult {
  subjects: ViewfinderSubjectBox[];
  primarySubjectId: string | null;
  primarySubjectName: string;
  headlineJa: string;
  headlineEn: string;
  totalScore: number;
  rank: PhotoGrade;
  centerBonus: number;
  framingBonus: number;
  momentBonus: number;
  groupBonus: number;
  facingBonus: number;
  breakdownTagsJa: string[];
  breakdownTagsEn: string[];
}

export interface CapturedTabloidPhoto {
  id: string;
  dataUrl: string;
  headline: string;
  rank: PhotoGrade;
  score: number;
  stageName: string;
  timestamp: string;
  tags: string[];
}

// Pre-allocated zero-GC projection scratch vectors
const projHead = new THREE.Vector3();
const projFeet = new THREE.Vector3();
const projProp = new THREE.Vector3();
const camWorldPos = new THREE.Vector3();

function classifyMoment(npc: RuntimeNpc): {
  tagJa: string;
  tagEn: string;
  bonus: number;
  hot: boolean;
} {
  if (npc.mood === 'triangle') {
    return {
      tagJa: '💔 禁断の三角関係修羅場!!',
      tagEn: '💔 FORBIDDEN LOVE TRIANGLE!!',
      bonus: 520,
      hot: true,
    };
  }
  if (npc.mood === 'rendezvous') {
    return {
      tagJa: '💘 秘密の密会現場を激写!!',
      tagEn: '💘 SECRET RENDEZVOUS CAUGHT!!',
      bonus: 420,
      hot: true,
    };
  }
  if (npc.reactionKind === 'banana_wipeout' && npc.reactionTimer > 0) {
    return {
      tagJa: '🍌 バナナ大転倒の決定的瞬間!!',
      tagEn: '🍌 BANANA WIPEOUT IN MID-AIR!!',
      bonus: 340,
      hot: true,
    };
  }
  if (npc.reactionKind === 'hat_shock' && npc.reactionTimer > 0) {
    return {
      tagJa: '🎩 帽子強奪ショック!!',
      tagEn: '🎩 HAT-SNATCH PANIC SHOCK!!',
      bonus: 320,
      hot: true,
    };
  }
  if (npc.reactionKind === 'surprise_jump' && npc.reactionTimer > 0) {
    return {
      tagJa: '😱 発見驚愕大ジャンプ!!',
      tagEn: '😱 SHOCKED MID-AIR JUMP!!',
      bonus: 270,
      hot: true,
    };
  }
  if (npc.skirtFlutterTimer > 0) {
    return {
      tagJa: '💨 そよ風ハプニング♡',
      tagEn: '💨 BREEZE FLUTTER HAPPENING ♡',
      bonus: 290,
      hot: true,
    };
  }
  if (npc.mood === 'dancing') {
    return {
      tagJa: '🥂 真夜中の大宴会ダンス♪',
      tagEn: '🥂 MIDNIGHT GALA DANCE ♪',
      bonus: 280,
      hot: true,
    };
  }
  if (npc.mood === 'scuffle') {
    return {
      tagJa: '💥 監獄大乱闘スクープ!!',
      tagEn: '💥 CELLBLOCK BRAWL LIVE!!',
      bonus: 270,
      hot: true,
    };
  }
  if (npc.mood === 'charmed') {
    return {
      tagJa: '🌟 メロメロ＆レア衣装激写♡',
      tagEn: '🌟 CHARMED RARE OUTFIT ♡',
      bonus: 260,
      hot: true,
    };
  }
  if (npc.mood === 'stunned') {
    return {
      tagJa: '💫 完全KOダウン現場!!',
      tagEn: '💫 KNOCKED OUT COLD!!',
      bonus: 210,
      hot: true,
    };
  }
  if (npc.mood === 'salute') {
    return {
      tagJa: '🫡 偽所長へ全力敬礼!!',
      tagEn: '🫡 SALUTING THE FAKE DIRECTOR!!',
      bonus: 250,
      hot: true,
    };
  }
  if (npc.spec.role === 'director' || npc.spec.role === 'inspector_boss') {
    return {
      tagJa: '👑 VIP幹部の素顔を激写!',
      tagEn: '👑 VIP CLOSE-UP PORTRAIT!',
      bonus: 160,
      hot: true,
    };
  }
  return {
    tagJa: '📸 監獄スナップ',
    tagEn: '📸 PRISON CANDID',
    bonus: 70,
    hot: false,
  };
}

/**
 * Evaluates the live 3D camera frustum in real-time to compute tracking boxes & scoop score!
 */
export function evaluateViewfinderFrame(params: {
  camera: THREE.Camera;
  npcs: RuntimeNpc[];
  flyingProps: FlyingPropRuntime[];
  stage: StageDefinition;
  lang: Lang;
  secretSpotPairIds?: [string, string] | null;
}): ViewfinderEvalResult {
  const {camera, npcs, flyingProps, stage, lang, secretSpotPairIds = null} = params;
  camera.getWorldPosition(camWorldPos);

  const subjects: ViewfinderSubjectBox[] = [];
  let bestSubject: ViewfinderSubjectBox | null = null;
  let bestScoreRank = -1;
  let totalMomentBonus = 0;
  let bestCenterBonus = 0;
  let bestFramingBonus = 0;
  let bestFacingBonus = 0;
  let airbornePropBonus = 0;

  // 1. Evaluate all NPCs in Frustum with Real Wall Occlusion Check
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const dist = Math.hypot(npc.x - camWorldPos.x, npc.z - camWorldPos.z);
    if (dist < 0.55 || dist > 22) continue;

    // Occlusion check against solid walls (you must have real line of sight!)
    if (
      !hasLineOfSight(
        camWorldPos.x,
        camWorldPos.z,
        npc.x,
        npc.z,
        stage.walls,
        false,
      )
    ) {
      continue;
    }

    const headY = (npc.mood === 'stunned' ? 0.95 : 1.82) * npc.spec.heightScale;
    const feetY = 0.08;
    projHead.set(npc.x, headY, npc.z).project(camera);
    projFeet.set(npc.x, feetY, npc.z).project(camera);

    // Must be in front of the lens (NDC z in [-1, 1])
    if (projHead.z < -1 || projHead.z > 1) continue;
    const hx = (projHead.x + 1) * 0.5;
    const hy = (1 - projHead.y) * 0.5;
    const fy = (1 - projFeet.y) * 0.5;

    if (hx < 0.04 || hx > 0.96 || hy < 0.02 || hy > 0.96) continue;

    const hNorm = THREE.MathUtils.clamp(Math.abs(fy - hy) * 1.18, 0.1, 0.85);
    const wNorm = THREE.MathUtils.clamp(hNorm * 0.58, 0.07, 0.55);
    const centerY = THREE.MathUtils.clamp((hy + fy) * 0.5, 0.08, 0.92);
    const centerDist = Math.hypot(hx - 0.5, centerY - 0.48);
    const inCenter = centerDist < 0.22;

    // Facing Camera Check (dot of NPC -Z forward vs direction to camera!)
    const fwdX = -Math.sin(npc.rotY);
    const fwdZ = -Math.cos(npc.rotY);
    const toCamX = (camWorldPos.x - npc.x) / Math.max(0.01, dist);
    const toCamZ = (camWorldPos.z - npc.z) / Math.max(0.01, dist);
    const faceDot = fwdX * toCamX + fwdZ * toCamZ;
    const facingCamera = faceDot > 0.35;

    const isSecretSpotStar =
      secretSpotPairIds !== null &&
      (secretSpotPairIds[0] === npc.spec.id || secretSpotPairIds[1] === npc.spec.id) &&
      npc.mood === 'rendezvous';
    const mom = isSecretSpotStar
      ? {
          tagJa: '💋 物陰の禁断密会スキャンダル独占!!',
          tagEn: '💋 EXCLUSIVE HIDDEN-CORNER SCANDAL!!',
          bonus: 660,
          hot: true,
        }
      : classifyMoment(npc);
    const sizeQuality =
      hNorm >= 0.22 && hNorm <= 0.78
        ? 1.0
        : hNorm < 0.22
          ? hNorm / 0.22
          : Math.max(0.45, 1 - (hNorm - 0.78) * 1.4);

    const cBonus = inCenter
      ? Math.round(110 * (1 - centerDist / 0.22))
      : Math.max(0, Math.round(45 * (1 - centerDist / 0.48)));
    const fBonus = Math.round(120 * sizeQuality);
    const faceB = facingCamera ? 90 : 0;
    const rankScore = mom.bonus + cBonus + fBonus + faceB;

    const box: ViewfinderSubjectBox = {
      id: npc.spec.id,
      name: npcDisplayName(npc.spec, lang),
      xNorm: hx,
      yNorm: centerY,
      wNorm,
      hNorm,
      momentTagJa: mom.tagJa,
      momentTagEn: mom.tagEn,
      momentBonus: mom.bonus,
      inCenter,
      facingCamera,
      isHot: mom.hot,
      onCooldown: npc.photoCooldown > 0,
    };
    subjects.push(box);

    if (rankScore > bestScoreRank) {
      bestScoreRank = rankScore;
      bestSubject = box;
      bestCenterBonus = cBonus;
      bestFramingBonus = fBonus;
      bestFacingBonus = faceB;
    }
    totalMomentBonus = Math.max(totalMomentBonus, mom.bonus);
  }

  // 2. Bonus for Mid-Air Flying Hats / Batons / Goblets caught on camera!!
  for (let i = 0; i < flyingProps.length; i++) {
    const fp = flyingProps[i];
    if (fp.resting) continue;
    projProp.set(fp.x, fp.y, fp.z).project(camera);
    if (
      projProp.z >= -1 &&
      projProp.z <= 1 &&
      Math.abs(projProp.x) < 0.85 &&
      Math.abs(projProp.y) < 0.85
    ) {
      airbornePropBonus = Math.max(airbornePropBonus, 240);
      subjects.push({
        id: `prop_${fp.id}`,
        name: lang === 'en' ? '🎩 FLYING GEAR!' : '🎩 空中飛翔アイテム!',
        xNorm: (projProp.x + 1) * 0.5,
        yNorm: (1 - projProp.y) * 0.5,
        wNorm: 0.11,
        hNorm: 0.11,
        momentTagJa: '🎩 決定的！空中吹っ飛び瞬間!!',
        momentTagEn: '🎩 MID-AIR FLYING PROP!!',
        momentBonus: 240,
        inCenter: Math.hypot(projProp.x, projProp.y) < 0.45,
        facingCamera: true,
        isHot: true,
        onCooldown: false,
      });
    }
  }

  const npcCount = subjects.filter((s) => !s.id.startsWith('prop_')).length;
  const groupBonus = npcCount > 1 ? Math.min(360, (npcCount - 1) * 110) : 0;
  const momentBonus = totalMomentBonus + airbornePropBonus;
  const rawTotal =
    subjects.length === 0
      ? 0
      : Math.round(
          momentBonus +
            bestCenterBonus +
            bestFramingBonus +
            bestFacingBonus +
            groupBonus,
        );

  const rank: PhotoGrade =
    rawTotal >= 720
      ? 'S+'
      : rawTotal >= 520
        ? 'S'
        : rawTotal >= 340
          ? 'A'
          : rawTotal >= 180
            ? 'B'
            : 'C';

  const breakdownTagsJa: string[] = [];
  const breakdownTagsEn: string[] = [];
  if (bestSubject) {
    breakdownTagsJa.push(bestSubject.momentTagJa);
    breakdownTagsEn.push(bestSubject.momentTagEn);
  }
  if (bestCenterBonus >= 60) {
    breakdownTagsJa.push('🎯 黄金中央構図');
    breakdownTagsEn.push('🎯 GOLDEN CENTER');
  }
  if (bestFramingBonus >= 95) {
    breakdownTagsJa.push('🔍 完璧アップサイズ');
    breakdownTagsEn.push('🔍 IDEAL CLOSE-UP');
  }
  if (bestFacingBonus > 0) {
    breakdownTagsJa.push('✨ カメラ目線');
    breakdownTagsEn.push('✨ EYE CONTACT');
  }
  if (airbornePropBonus > 0) {
    breakdownTagsJa.push('🎩 空中アイテム捕捉');
    breakdownTagsEn.push('🎩 AIRBORNE GEAR');
  }
  if (groupBonus > 0) {
    breakdownTagsJa.push(`👥 ${npcCount}人同時フレーム`);
    breakdownTagsEn.push(`👥 ${npcCount} IN FRAME`);
  }

  const primaryName = bestSubject?.name ?? (lang === 'en' ? 'Cellblock' : '監獄風景');
  const headlineJa = bestSubject
    ? `【朝刊特報 ${rank}】${bestSubject.name}「${bestSubject.momentTagJa.replace(/^[^\s]+\s*/, '')}」完全激写!!`
    : '【監獄風景スナップ】静かな深夜の監獄ブロックを記録';
  const headlineEn = bestSubject
    ? `[FRONT PAGE ${rank}] ${bestSubject.name}: ${bestSubject.momentTagEn} CAUGHT LIVE!!`
    : '[PRISON SNAPSHOT] Midnight atmosphere captured on film';

  return {
    subjects,
    primarySubjectId: bestSubject?.id ?? null,
    primarySubjectName: primaryName,
    headlineJa,
    headlineEn,
    totalScore: rawTotal,
    rank,
    centerBonus: bestCenterBonus,
    framingBonus: bestFramingBonus,
    momentBonus,
    groupBonus,
    facingBonus: bestFacingBonus,
    breakdownTagsJa,
    breakdownTagsEn,
  };
}

/**
 * Composites the ACTUAL live 3D WebGL screenshot into a crisp 960x720 Front-Page
 * Tabloid Newspaper Photo Card PNG!
 */
export function composeTabloidNewspaperPhoto(params: {
  sourceCanvas: HTMLCanvasElement;
  evalRes: ViewfinderEvalResult;
  stageName: string;
  editionNum: number;
  lang: Lang;
}): string {
  const {sourceCanvas, evalRes, stageName, editionNum, lang} = params;
  const isEn = lang === 'en';
  const W = 960;
  const H = 720;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  // 1. Vintage Warm Newsprint Cream Base
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(0, 0, W, H);
  // Subtle newsprint fiber dots
  ctx.fillStyle = 'rgba(40, 30, 20, 0.035)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 1);
  }

  // Outer Editorial Double Border
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, W - 44, H - 44);

  // 2. Crimson Masthead Header Bar
  ctx.fillStyle = '#9f1239';
  ctx.fillRect(30, 30, W - 60, 62);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isEn
      ? 'PRISON ROMANCE DAILY — EXCLUSIVE SCOOP!!'
      : 'プリズンロマンス朝刊 — 独占生激写特報!!',
    W * 0.5,
    72,
  );

  // Sub-banner metadata line
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `EDITION #${String(editionNum).padStart(3, '0')}  |  LOCATION: ${stageName}`,
    36,
    112,
  );
  ctx.textAlign = 'right';
  ctx.fillText(`SCOOP SCORE: +${evalRes.totalScore}pt`, W - 36, 112);

  // Divider line
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(32, 120, W - 64, 3);

  // 3. LIVE 3D PHOTOGRAPH FRAME (Aspect-preserving cover crop — ZERO stretching!)
  const frameX = 36;
  const frameY = 134;
  const frameW = W - 72;
  const frameH = 448;
  ctx.fillStyle = '#09090b';
  ctx.fillRect(frameX - 4, frameY - 4, frameW + 8, frameH + 8);

  if (sourceCanvas.width > 0 && sourceCanvas.height > 0) {
    const srcRatio = sourceCanvas.width / sourceCanvas.height;
    const dstRatio = frameW / frameH;
    let sx = 0;
    let sy = 0;
    let sw = sourceCanvas.width;
    let sh = sourceCanvas.height;
    if (srcRatio > dstRatio) {
      sw = sourceCanvas.height * dstRatio;
      sx = (sourceCanvas.width - sw) * 0.5;
    } else {
      sh = sourceCanvas.width / dstRatio;
      sy = (sourceCanvas.height - sh) * 0.5;
    }
    ctx.drawImage(sourceCanvas, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
  }

  // Subtle photographic vignette corners inside frame
  const vig = ctx.createRadialGradient(
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameH * 0.35,
    frameX + frameW * 0.5,
    frameY + frameH * 0.5,
    frameW * 0.65,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(frameX, frameY, frameW, frameH);

  // 4. Bold Headline Strip Below Photo
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(32, 594, W - 64, 48);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 22px sans-serif';
  ctx.textAlign = 'center';
  const headline = isEn ? evalRes.headlineEn : evalRes.headlineJa;
  ctx.fillText(headline.slice(0, 56), W * 0.5, 626);

  // Breakdown Tags Footer
  const tags = isEn ? evalRes.breakdownTagsEn : evalRes.breakdownTagsJa;
  ctx.fillStyle = '#44403c';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(tags.slice(0, 4).join('   •   '), 36, 672);

  // 5. Giant Angled Editorial Grade Stamp (S+ / S / A / B / C)
  ctx.save();
  ctx.translate(W - 115, 200);
  ctx.rotate(-0.18);
  const stampBg =
    evalRes.rank === 'S+'
      ? '#be123c'
      : evalRes.rank === 'S'
        ? '#d97706'
        : evalRes.rank === 'A'
          ? '#0284c7'
          : '#475569';
  ctx.fillStyle = stampBg;
  ctx.beginPath();
  ctx.roundRect(-64, -44, 128, 88, 12);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(evalRes.rank, 0, 16);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText('LIVE 3D SHOT', 0, 34);
  ctx.restore();

  return c.toDataURL('image/png');
}
