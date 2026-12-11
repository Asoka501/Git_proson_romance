import React, {useEffect, useRef, useState} from 'react';
import {getConfig} from './constants';
import {getText} from './i18n';
import type {
  CameraPreset,
  GadgetMode,
  Lang,
  TouchButtonSize,
  TouchLayoutPreset,
} from './types';

export interface TouchState {
  stickX: number;
  stickY: number;
  stickActive: boolean;
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}

const isCoarsePointer = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ?? false);

export const createTouchState = (
  usingTouch = isCoarsePointer(),
): TouchState => ({
  stickX: 0,
  stickY: 0,
  stickActive: false,
  held: {},
  taps: {},
  usingTouch,
});

export function shapeStick(
  x: number,
  y: number,
  deadZone = 0.14,
  expo = 1.5,
): {x: number; y: number} {
  const r = Math.hypot(x, y);
  if (r <= deadZone) return {x: 0, y: 0};
  const k = Math.pow(Math.min(1, (r - deadZone) / (1 - deadZone)), expo) / r;
  return {x: x * k, y: y * k};
}

export function approach(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export function useTouchMode(
  touch: React.MutableRefObject<TouchState>,
): boolean {
  const [showTouchControls, setShowTouchControls] = useState(isCoarsePointer);

  useEffect(() => {
    touch.current.usingTouch = isCoarsePointer();
    let deferredTouch: boolean | null = null;
    let flushTimer = 0;

    const clearDeferred = () => {
      deferredTouch = null;
      if (flushTimer) {
        window.clearTimeout(flushTimer);
        flushTimer = 0;
      }
    };

    const clearActiveTouches = () => {
      Object.assign(touch.current, {
        stickX: 0,
        stickY: 0,
        stickActive: false,
        held: {},
        taps: {},
      });
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
      touch.current.usingTouch = isTouch;
      if (!isTouch) clearActiveTouches();
      const inModal = (e.target as Element | null)?.closest?.(
        '[data-playground-modal="true"], [data-overlay-container], dialog, [role="dialog"]',
      );
      if (inModal) {
        if (flushTimer) {
          window.clearTimeout(flushTimer);
          flushTimer = 0;
        }
        deferredTouch = isTouch;
        return;
      }
      clearDeferred();
      setShowTouchControls(isTouch);
    };

    const flushNow = () => {
      if (deferredTouch === null) return;
      const next = deferredTouch;
      clearDeferred();
      if (!next) clearActiveTouches();
      setShowTouchControls(next);
    };

    const scheduleFallbackFlush = () => {
      if (deferredTouch === null) return;
      if (flushTimer) window.clearTimeout(flushTimer);
      flushTimer = window.setTimeout(flushNow, 120);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        e.keyCode === 229 ||
        el?.isContentEditable ||
        el?.closest?.('input, textarea, select')
      ) {
        return;
      }
      if (
        e.key === 'Unidentified' ||
        e.key.startsWith('AudioVolume') ||
        e.key.startsWith('Media')
      ) {
        return;
      }
      clearDeferred();
      touch.current.usingTouch = false;
      clearActiveTouches();
      setShowTouchControls(false);
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('click', flushNow, false);
    window.addEventListener('pointerup', scheduleFallbackFlush, true);
    window.addEventListener('pointercancel', scheduleFallbackFlush, true);
    window.addEventListener('blur', flushNow);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      clearDeferred();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('click', flushNow, false);
      window.removeEventListener('pointerup', scheduleFallbackFlush, true);
      window.removeEventListener('pointercancel', scheduleFallbackFlush, true);
      window.removeEventListener('blur', flushNow);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [touch]);

  return showTouchControls;
}

export function useTouchReset(
  touch: React.MutableRefObject<TouchState>,
  resetKey?: unknown,
  showTouchControls?: boolean,
  isGameMenuOpen?: boolean,
) {
  useEffect(() => {
    touch.current = createTouchState(touch.current.usingTouch);
  }, [touch, resetKey, isGameMenuOpen]);

  useEffect(() => {
    if (showTouchControls === false) {
      touch.current = createTouchState(touch.current.usingTouch);
    }
  }, [touch, showTouchControls]);

  useEffect(() => {
    const reset = () => {
      touch.current = createTouchState(touch.current.usingTouch);
    };
    const onVisibility = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [touch]);
}

// Preserves user's chosen touchOpacity while giving crisp tactile visual feedback
const showPressed = (el: HTMLElement, pressed: boolean) => {
  el.style.transform = pressed ? 'scale(0.92)' : '';
  el.style.filter = pressed ? 'brightness(1.25)' : '';
};

export function FloatingStick({
  touch,
  radius = 58,
  axis = 'xy',
  fixedStick = false,
  opacityClass = 'opacity-65',
  ariaLabel = '移動スティック',
  className = '',
  style,
}: {
  touch: React.MutableRefObject<TouchState>;
  radius?: number;
  axis?: 'xy' | 'x';
  fixedStick?: boolean;
  opacityClass?: string;
  ariaLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const pointerId = useRef<number | null>(null);
  const origin = useRef({x: 0, y: 0});
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);

  const centerStick = () => {
    Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
      knobRef.current.style.filter = '';
    }
  };

  useEffect(
    () => () => {
      Object.assign(touch.current, {stickX: 0, stickY: 0, stickActive: false});
    },
    [touch],
  );

  const release = (e: React.PointerEvent) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    centerStick();
    if (baseRef.current) {
      Object.assign(baseRef.current.style, {left: '50%', top: '50%'});
    }
  };

  return (
    <div
      aria-label={ariaLabel}
      data-testid="mobile-joystick"
      className={`absolute touch-none select-none pointer-events-auto ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        const rect = e.currentTarget.getBoundingClientRect();
        if (knobRef.current) knobRef.current.style.filter = 'brightness(1.22)';
        if (fixedStick) {
          const centerX = rect.left + rect.width * 0.5;
          const centerY = rect.top + rect.height * 0.5;
          origin.current = {x: centerX, y: centerY};
          const dx = e.clientX - centerX;
          const dy = axis === 'x' ? 0 : e.clientY - centerY;
          const len = Math.hypot(dx, dy);
          const k = len > radius ? radius / len : 1;
          touch.current.stickX = (dx * k) / radius;
          touch.current.stickY = (dy * k) / radius;
          touch.current.stickActive = true;
          if (knobRef.current) {
            knobRef.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
          }
          return;
        }
        origin.current = {x: e.clientX, y: e.clientY};
        const half = 56;
        if (baseRef.current) {
          const cx = Math.max(
            half,
            Math.min(Math.max(half, rect.width - half), e.clientX - rect.left),
          );
          const cy = Math.max(
            half,
            Math.min(Math.max(half, rect.height - half), e.clientY - rect.top),
          );
          baseRef.current.style.left = `${cx}px`;
          baseRef.current.style.top = `${cy}px`;
        }
        centerStick();
        touch.current.stickActive = true;
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== pointerId.current) return;
        const dx = e.clientX - origin.current.x;
        const dy = axis === 'x' ? 0 : e.clientY - origin.current.y;
        const len = Math.hypot(dx, dy);
        const k = len > radius ? radius / len : 1;
        touch.current.stickX = (dx * k) / radius;
        touch.current.stickY = (dy * k) / radius;
        if (knobRef.current) {
          knobRef.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        }
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      <div
        ref={baseRef}
        className={`absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-amber-200/70 bg-slate-900/50 ${opacityClass} shadow-lg`}
        style={{left: '50%', top: '50%'}}>
        <div
          ref={knobRef}
          className="absolute left-1/2 top-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full bg-amber-300/90 border-2 border-white shadow-md transition-[filter]"
        />
      </div>
    </div>
  );
}

export function HoldButton({
  touch,
  name,
  opacityClass = 'opacity-65',
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  opacityClass?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const pointerId = useRef<number | null>(null);
  useEffect(
    () => () => {
      touch.current.held[name] = false;
    },
    [touch, name],
  );
  const release = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    touch.current.held[name] = false;
    showPressed(e.currentTarget, false);
  };
  return (
    <button
      type="button"
      className={`touch-none select-none pointer-events-auto transition-transform ${opacityClass} ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        pointerId.current = e.pointerId;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        touch.current.held[name] = true;
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}>
      {children}
    </button>
  );
}

export function TapButton({
  touch,
  name,
  opacityClass = 'opacity-65',
  className = '',
  style,
  children,
}: {
  touch: React.MutableRefObject<TouchState>;
  name: string;
  opacityClass?: string;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  const unpress = (e: React.PointerEvent<HTMLButtonElement>) =>
    showPressed(e.currentTarget, false);
  return (
    <button
      type="button"
      className={`touch-none select-none pointer-events-auto transition-transform ${opacityClass} ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        touch.current.taps[name] = (touch.current.taps[name] ?? 0) + 1;
        showPressed(e.currentTarget, true);
      }}
      onPointerUp={unpress}
      onPointerCancel={unpress}
      onLostPointerCapture={unpress}>
      {children}
    </button>
  );
}

/** Tactile direct-callback pad button (supports optional onLongPress for [X] Camera -> Instant 3-Shot Burst!) */
function DirectPadButton({
  onTrigger,
  onLongPress,
  disabled = false,
  opacityClass = 'opacity-65',
  className = '',
  style,
  ariaLabel,
  children,
}: {
  onTrigger: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  opacityClass?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  children?: React.ReactNode;
}) {
  const lpTimerRef = useRef<number>(0);
  const lpFiredRef = useRef<boolean>(false);
  const clearLp = () => {
    if (lpTimerRef.current) {
      window.clearTimeout(lpTimerRef.current);
      lpTimerRef.current = 0;
    }
  };
  useEffect(() => () => clearLp(), []);

  const release = (e: React.PointerEvent<HTMLButtonElement>, cancelled = false) => {
    showPressed(e.currentTarget, false);
    if (!onLongPress) return;
    const hadPending = lpTimerRef.current !== 0;
    clearLp();
    if (!cancelled && hadPending && !lpFiredRef.current && !disabled) {
      onTrigger();
    }
  };
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      className={`touch-none select-none pointer-events-auto transition-transform ${opacityClass} ${className}`}
      style={{WebkitTouchCallout: 'none', ...style}}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (disabled) return;
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }
        showPressed(e.currentTarget, true);
        if (onLongPress) {
          lpFiredRef.current = false;
          clearLp();
          lpTimerRef.current = window.setTimeout(() => {
            lpTimerRef.current = 0;
            lpFiredRef.current = true;
            onLongPress();
          }, 420);
        } else {
          onTrigger();
        }
      }}
      onPointerUp={(e) => release(e, false)}
      onPointerCancel={(e) => release(e, true)}
      onLostPointerCapture={(e) => release(e, true)}>
      {children}
    </button>
  );
}

interface ActionBtnStyle {
  cls: string;
  label: string;
  sub: string;
  subCls: string;
}

function resolveRomanceAction(
  props: {
    lang: Lang;
    isHiding: boolean;
    nearGraffiti: boolean;
    nearAnimal: boolean;
    liveSnapReady: boolean;
    nearEavesdrop: boolean;
    nearNpc: boolean;
    activeGadget: GadgetMode;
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
    decoys: number;
  },
): ActionBtnStyle {
  const t = getText(props.lang);
  const isEn = props.lang === 'en';
  if (!props.isHiding) {
    if (props.nearGraffiti) {
      return {
        cls: 'border-pink-200 bg-gradient-to-br from-fuchsia-500 to-pink-600 animate-pulse',
        label: isEn ? '🎨ART!' : '🎨激写!',
        sub: '+10★',
        subCls: 'text-pink-100',
      };
    }
    if (props.nearAnimal) {
      return {
        cls: 'border-amber-200 bg-gradient-to-br from-pink-500 to-rose-500 animate-pulse',
        label: isEn ? '🐾PET!' : '🐾なでる!',
        sub: isEn ? 'ASSIST' : '相棒',
        subCls: 'text-amber-100',
      };
    }
    if (props.liveSnapReady) {
      return {
        cls: 'border-yellow-200 bg-gradient-to-br from-rose-500 to-amber-500 animate-pulse',
        label: t.touchSnap,
        sub: t.touchSnapSub,
        subCls: 'text-yellow-100',
      };
    }
    if (props.nearEavesdrop) {
      return {
        cls: 'border-amber-200 bg-fuchsia-600/90 animate-pulse',
        label: t.touchListen,
        sub: t.touchListenSub,
        subCls: 'text-amber-100',
      };
    }

    const gadgetMap: Record<Exclude<GadgetMode, 'auto'>, {count: number; style: ActionBtnStyle}> = {
      whoopee_cushion: {count: props.whoopees, style: {cls: 'border-pink-100 bg-gradient-to-br from-rose-400 to-pink-600', label: t.touchWhoopee, sub: t.touchWhoopeeSub, subCls: 'text-pink-100'}},
      confetti_cannon: {count: props.confettis, style: {cls: 'border-yellow-100 bg-gradient-to-br from-amber-400 via-pink-500 to-cyan-400 text-stone-950', label: t.touchConfetti, sub: t.touchConfettiSub, subCls: 'text-stone-900'}},
      disco_ball: {count: props.discoBalls, style: {cls: 'border-fuchsia-100 bg-gradient-to-br from-purple-500 to-pink-500', label: t.touchDisco, sub: t.touchDiscoSub, subCls: 'text-fuchsia-100'}},
      grapple_hook: {count: props.grapples, style: {cls: 'border-cyan-100 bg-gradient-to-br from-sky-500 to-indigo-600', label: t.touchGrapple, sub: t.touchGrappleSub, subCls: 'text-cyan-100'}},
      mirror_shield: {count: props.mirrorShields, style: {cls: 'border-yellow-100 bg-gradient-to-br from-yellow-300 to-amber-500 text-stone-950', label: t.touchMirror, sub: t.touchMirrorSub, subCls: 'text-stone-900'}},
      rubber_chicken: {count: props.rubberChickens, style: {cls: 'border-yellow-100 bg-gradient-to-br from-amber-400 to-orange-500 text-stone-950', label: t.touchRubberChicken, sub: t.touchRubberChickenSub, subCls: 'text-stone-900'}},
      bubble_machine: {count: props.bubbleMachines, style: {cls: 'border-pink-100 bg-gradient-to-br from-fuchsia-400 to-pink-500', label: t.touchBubble, sub: t.touchBubbleSub, subCls: 'text-pink-100'}},
      cloak: {count: props.cloaks, style: {cls: 'border-indigo-100 bg-gradient-to-br from-indigo-500 to-purple-700', label: t.touchCloak, sub: t.touchCloakSub, subCls: 'text-indigo-100'}},
      pepper_bomb: {count: props.peppers, style: {cls: 'border-yellow-100 bg-gradient-to-br from-orange-500 to-red-600', label: t.touchPepper, sub: t.touchPepperSub, subCls: 'text-yellow-100'}},
      spring_boots: {count: props.springBoots, style: {cls: 'border-emerald-100 bg-gradient-to-br from-emerald-500 to-teal-600', label: t.touchSpring, sub: t.touchSpringSub, subCls: 'text-emerald-100'}},
      megaphone: {count: props.megaphones, style: {cls: 'border-pink-100 bg-gradient-to-br from-pink-500 to-rose-600', label: t.touchMegaphone, sub: t.touchMegaphoneSub, subCls: 'text-pink-100'}},
      magnet: {count: props.magnets, style: {cls: 'border-red-100 bg-gradient-to-br from-sky-600 to-rose-600', label: t.touchMagnet, sub: t.touchMagnetSub, subCls: 'text-amber-100'}},
      holo: {count: props.holos, style: {cls: 'border-cyan-100 bg-teal-500/90', label: t.touchHolo, sub: t.touchHoloSub, subCls: 'text-cyan-100'}},
      paper_plane: {count: props.paperPlanes, style: {cls: 'border-pink-100 bg-sky-500/90', label: t.touchPlane, sub: t.touchPlaneSub, subCls: 'text-sky-100'}},
      firecracker: {count: props.firecrackers, style: {cls: 'border-yellow-200 bg-red-600/90', label: t.touchCracker, sub: t.touchCrackerSub, subCls: 'text-yellow-100'}},
      smoke: {count: props.smokes, style: {cls: 'border-pink-200 bg-rose-500/90', label: t.touchSmoke, sub: t.touchSmokeSub, subCls: 'text-pink-100'}},
      wax: {count: props.waxes, style: {cls: 'border-cyan-100 bg-cyan-600/90', label: t.touchWax, sub: t.touchWaxSub, subCls: 'text-cyan-100'}},
      decoy: {count: props.decoys, style: {cls: 'border-sky-200 bg-indigo-600/90', label: t.touchDecoy, sub: t.touchDecoySub, subCls: 'text-sky-100'}},
      rose: {count: props.roses, style: {cls: 'border-rose-200 bg-rose-600/90', label: t.touchRose, sub: t.touchRoseSub, subCls: 'text-rose-100'}},
      banana: {count: props.bananas, style: {cls: 'border-yellow-100 bg-yellow-500/90 text-stone-950', label: t.touchBanana, sub: t.touchBananaSub, subCls: 'text-stone-900'}},
      snack: {count: props.snacks, style: {cls: 'border-yellow-200 bg-yellow-600/85', label: t.touchThrow, sub: t.touchSnack(props.snacks), subCls: 'text-amber-100'}},
    };

    if (props.activeGadget !== 'auto') {
      const entry = gadgetMap[props.activeGadget];
      if (entry && entry.count > 0) return entry.style;
    } else {
      if (props.nearNpc && props.roses > 0) return gadgetMap.rose.style;
      if (!props.nearNpc && props.bananas > 0) return gadgetMap.banana.style;
      if (!props.nearNpc && props.snacks > 0) return gadgetMap.snack.style;
    }
  }

  return {
    cls: 'border-pink-200 bg-pink-600/85',
    label: t.touchRomance,
    sub: props.snacks > 0 ? t.touchSnack(props.snacks) : '',
    subCls: 'text-amber-100',
  };
}

function resolveAmbushAction(props: {
  lang: Lang;
  isHiding: boolean;
  nearChicken: boolean;
  nearNpc: boolean;
  nearGimmick: boolean;
  nearPiano: boolean;
  inCardboardBox: boolean;
  nearCardboardBox: boolean;
  nearTunnel: boolean;
  nearSafe: boolean;
  nearBreaker: boolean;
  nearMic: boolean;
  nearDuct: boolean;
  nearHideSpot: boolean;
}): ActionBtnStyle {
  const t = getText(props.lang);
  const isEn = props.lang === 'en';
  if (props.isHiding) {
    return {cls: 'border-cyan-200 bg-cyan-600/85', label: t.touchExitHide, sub: t.touchExitSub, subCls: 'opacity-90'};
  }
  if (props.nearChicken) {
    return {
      cls: 'border-yellow-100 bg-orange-500/95 animate-pulse',
      label: isEn ? '🐔SCARE!' : '🐔驚かす!',
      sub: isEn ? 'STAMPEDE' : '爆走!',
      subCls: 'text-yellow-100',
    };
  }
  if (props.nearNpc) {
    return {cls: 'border-amber-200 bg-amber-600/85', label: t.touchAmbush, sub: t.touchStealSub, subCls: 'opacity-90'};
  }
  if (props.nearGimmick) {
    return {
      cls: 'border-cyan-100 bg-cyan-600/90 animate-pulse',
      label: isEn ? '⚙️USE' : '⚙️作動',
      sub: isEn ? 'GIMMICK' : 'ギミック',
      subCls: 'opacity-90',
    };
  }
  if (props.nearPiano) {
    return {cls: 'border-pink-200 bg-fuchsia-600/90 animate-pulse', label: t.touchPiano, sub: t.touchPianoSub, subCls: 'opacity-90'};
  }
  if (props.inCardboardBox || props.nearCardboardBox) {
    return {
      cls: 'border-amber-200 bg-amber-800/90',
      label: props.inCardboardBox ? t.touchBoxDrop : t.touchBoxWear,
      sub: t.touchBoxSub,
      subCls: 'opacity-90',
    };
  }
  if (props.nearTunnel) {
    return {cls: 'border-emerald-200 bg-amber-700/90', label: t.touchDig, sub: t.touchDigSub, subCls: 'opacity-90'};
  }
  if (props.nearSafe) {
    return {cls: 'border-yellow-100 bg-amber-500/90 text-stone-950 animate-pulse', label: t.touchSafe, sub: t.touchSafeSub, subCls: 'opacity-90'};
  }
  if (props.nearBreaker) {
    return {cls: 'border-yellow-200 bg-purple-600/85', label: t.touchBreaker, sub: t.touchBreakerSub, subCls: 'opacity-90'};
  }
  if (props.nearMic) {
    return {cls: 'border-cyan-200 bg-pink-600/85', label: t.touchMic, sub: t.touchMicSub, subCls: 'opacity-90'};
  }
  if (props.nearDuct) {
    return {cls: 'border-teal-200 bg-teal-600/85', label: t.touchDuct, sub: t.touchDuctSub, subCls: 'opacity-90'};
  }
  if (props.nearHideSpot) {
    return {cls: 'border-cyan-200 bg-cyan-600/85', label: t.touchHide, sub: t.touchHideSub, subCls: 'opacity-90'};
  }
  return {cls: 'border-amber-200 bg-amber-600/85', label: t.touchAmbush, sub: t.touchStealSub, subCls: 'opacity-90'};
}

type TouchSkillId = 'roll' | 'flash' | 'whistle' | 'pose';

/**
 * SP / iPad Console-Emulator ABXY Diamond + Tap-Selectable Skill Deck (`v7.26`)
 * - Left Thumb: Floating (or Fixed) XY Analog Move Stick
 * - Right Thumb: Ergonomic ABXY Diamond Pad
 *     [A] Bottom  — Primary Contextual Action (Ambush / Doors / Terminal / Hide / Gimmicks)
 *     [B] Right   — Secondary Action (Romance / Bribe / Gadgets / Pet)
 *     [X] Top     — Instant 📸 3D Camera Viewfinder (with live film badge & snap pulse!)
 *     [Y] Left    — Sneak / Crawl HoldButton (sole HoldButton)
 * - Above Diamond: Compact Tap-Selectable Skill Slot (1-tap trigger + expandable 4-skill & camera angle selector!)
 */
export const TouchControlsOverlay = React.memo(function TouchControlsOverlay(props: {
  touchRef: React.MutableRefObject<TouchState>;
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
  decoys: number;
  activeGadget: GadgetMode;
  nearNpc: boolean;
  nearHideSpot: boolean;
  nearBreaker: boolean;
  nearMic: boolean;
  nearSafe: boolean;
  nearDuct: boolean;
  nearCardboardBox: boolean;
  inCardboardBox: boolean;
  nearTunnel: boolean;
  nearEavesdrop: boolean;
  nearPiano: boolean;
  nearGimmick?: boolean;
  nearAnimal?: boolean;
  nearChicken?: boolean;
  nearGraffiti?: boolean;
  liveSnapReady: boolean;
  isHiding: boolean;
  flashReady?: boolean;
  flashCooldown?: number;
  rollCooldown?: number;
  whistleCooldown?: number;
  poseCooldown?: number;
  filmRemaining?: number;
  filmUnlimited?: boolean;
  cameraPreset?: CameraPreset;
  shoulderSide?: 1 | -1;
  onOpenCamera?: () => void;
  onOpenCameraBurst?: () => void;
  onTriggerFlash?: () => void;
  onTriggerRoll?: () => void;
  onTriggerWhistle?: () => void;
  onTriggerPose?: () => void;
  onCycleCamera?: () => void;
  onSwapShoulder?: () => void;
  buttonSize?: TouchButtonSize;
  layoutPreset?: TouchLayoutPreset;
  leftHanded?: boolean;
  fixedStick?: boolean;
  touchOpacity?: 'low' | 'med' | 'high';
  lang: Lang;
}) {
  const {
    touchRef,
    buttonSize = 'md',
    layoutPreset = 'standard',
    leftHanded = false,
    fixedStick = false,
    touchOpacity = 'med',
    lang,
    flashReady = true,
    flashCooldown = 0,
    rollCooldown = 0,
    whistleCooldown = 0,
    poseCooldown = 0,
    filmRemaining = 5,
    filmUnlimited = false,
    cameraPreset = 'shoulder',
    shoulderSide = 1,
    onOpenCamera,
    onOpenCameraBurst,
    onTriggerFlash,
    onTriggerRoll,
    onTriggerWhistle,
    onTriggerPose,
    onCycleCamera,
    onSwapShoulder,
  } = props;

  const [activeSkill, setActiveSkill] = useState<TouchSkillId>('roll');
  const [skillMenuOpen, setSkillMenuOpen] = useState(false);

  const isEn = lang === 'en';
  const opacityCls =
    touchOpacity === 'low'
      ? 'opacity-50'
      : touchOpacity === 'high'
        ? 'opacity-95'
        : 'opacity-78';
  const t = getText(lang);
  const baseRadius = getConfig('stickRadiusPx');
  const radius =
    buttonSize === 'sm'
      ? Math.round(baseRadius * 0.84)
      : buttonSize === 'lg'
        ? Math.round(baseRadius * 1.16)
        : baseRadius;

  // Commercial Polish #6: Mobile Layout Presets ('standard' | 'onehand' | 'tablet')
  const presetScale =
    layoutPreset === 'onehand' ? 0.9 : layoutPreset === 'tablet' ? 1.12 : 1.0;
  const padPx = Math.round(
    (buttonSize === 'sm' ? 148 : buttonSize === 'lg' ? 186 : 166) * presetScale,
  );
  const btnPx = Math.max(
    48,
    Math.round(
      (buttonSize === 'sm' ? 52 : buttonSize === 'lg' ? 66 : 58) * presetScale,
    ),
  );
  const edgeOffsetCls =
    layoutPreset === 'tablet'
      ? leftHanded
        ? 'right-12'
        : 'left-12'
      : leftHanded
        ? 'right-8'
        : 'left-8';
  const padEdgeCls =
    layoutPreset === 'tablet'
      ? leftHanded
        ? 'left-12 items-start'
        : 'right-12 items-end'
      : leftHanded
        ? 'left-8 items-start'
        : 'right-8 items-end';
  const bottomLiftPx =
    layoutPreset === 'onehand' ? 40 : layoutPreset === 'tablet' ? 32 : 24;
  const btnTextCls =
    buttonSize === 'sm'
      ? 'text-[9px]'
      : buttonSize === 'lg'
        ? 'text-[11px]'
        : 'text-[10px]';

  const romBtn = resolveRomanceAction({
    ...props,
    nearGraffiti: Boolean(props.nearGraffiti),
    nearAnimal: Boolean(props.nearAnimal),
  });
  const ambBtn = resolveAmbushAction({
    ...props,
    nearChicken: Boolean(props.nearChicken),
    nearGimmick: Boolean(props.nearGimmick),
  });

  const skills: Array<{
    id: TouchSkillId;
    icon: string;
    label: string;
    cd: number;
    cls: string;
    fire: () => void;
  }> = [
    {
      id: 'roll',
      icon: '🌀',
      label: isEn ? 'Roll' : '回避',
      cd: rollCooldown,
      cls: 'border-sky-300 bg-sky-900/90 text-sky-100',
      fire: () => onTriggerRoll?.(),
    },
    {
      id: 'flash',
      icon: '⚡',
      label: isEn ? 'Flash' : '閃光',
      cd: flashReady ? 0 : Math.max(1, flashCooldown),
      cls: 'border-amber-300 bg-amber-900/90 text-amber-100',
      fire: () => onTriggerFlash?.(),
    },
    {
      id: 'whistle',
      icon: '✊',
      label: isEn ? 'Lure' : '陽動',
      cd: whistleCooldown,
      cls: 'border-cyan-300 bg-cyan-950/90 text-cyan-100',
      fire: () => onTriggerWhistle?.(),
    },
    {
      id: 'pose',
      icon: '😎',
      label: isEn ? 'Pose' : 'ポーズ',
      cd: poseCooldown,
      cls: 'border-pink-300 bg-pink-950/90 text-pink-100',
      fire: () => onTriggerPose?.(),
    },
  ];
  const curSkill = skills.find((sk) => sk.id === activeSkill) ?? skills[0];
  const outOfFilm = !filmUnlimited && filmRemaining <= 0;

  return (
    <div className="absolute inset-0 z-30 pointer-events-none select-none">
      {/* LEFT THUMB: Analog Floating (or Fixed) Movement Stick */}
      <FloatingStick
        touch={touchRef}
        radius={radius}
        axis="xy"
        fixedStick={fixedStick}
        opacityClass={opacityCls}
        ariaLabel={isEn ? 'Move Stick' : '移動スティック'}
        className={`${edgeOffsetCls} w-[calc(50%-40px)] ${
          layoutPreset === 'tablet' ? 'max-w-[250px]' : 'max-w-[215px]'
        } h-[44%] max-h-[185px] min-h-[120px]`}
        style={{
          bottom: `calc(${bottomLiftPx + 2}px + env(safe-area-inset-bottom, 0px))`,
        }}
      />

      {/* RIGHT THUMB: Tap-Selectable Skill Dock + Console Emulator ABXY Diamond */}
      <div
        className={`absolute ${padEdgeCls} flex flex-col gap-1.5`}
        style={{
          bottom: `calc(${bottomLiftPx}px + env(safe-area-inset-bottom, 0px))`,
        }}>
        {/* Expandable 1-Tap Skill & Camera View Selector Tray (iPad / Action RPG style!) */}
        {skillMenuOpen && (
          <div className="pointer-events-auto rounded-2xl bg-slate-950/92 border border-amber-400/75 p-1.5 shadow-2xl backdrop-blur-md flex flex-col gap-1">
            <div className="grid grid-cols-2 gap-1">
              {skills.map((sk) => {
                const selected = sk.id === activeSkill;
                const onCd = sk.cd > 0;
                return (
                  <DirectPadButton
                    key={sk.id}
                    opacityClass="opacity-100"
                    onTrigger={() => {
                      setActiveSkill(sk.id);
                      if (!onCd) sk.fire();
                      setSkillMenuOpen(false);
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-xl border text-[10px] font-black flex items-center justify-center gap-1 whitespace-nowrap ${
                      selected
                        ? 'ring-2 ring-amber-300 ' + sk.cls
                        : sk.cls
                    } ${onCd ? 'opacity-55' : ''}`}>
                    <span>{sk.icon}</span>
                    <span>{onCd ? `${sk.cd}s` : sk.label}</span>
                  </DirectPadButton>
                );
              })}
            </div>
            <div className="flex items-center gap-1 pt-0.5 border-t border-slate-700/80">
              {onCycleCamera && (
                <DirectPadButton
                  opacityClass="opacity-100"
                  onTrigger={() => {
                    onCycleCamera();
                    setSkillMenuOpen(false);
                  }}
                  className="flex-1 min-h-[32px] px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-500 text-slate-100 text-[10px] font-black whitespace-nowrap">
                  📷 {isEn ? 'Angle' : '視点切替'}
                </DirectPadButton>
              )}
              {cameraPreset === 'shoulder' && onSwapShoulder && (
                <DirectPadButton
                  opacityClass="opacity-100"
                  onTrigger={() => {
                    onSwapShoulder();
                    setSkillMenuOpen(false);
                  }}
                  className="min-h-[32px] px-2 py-0.5 rounded-lg bg-slate-800 border border-sky-400/70 text-sky-200 text-[10px] font-black whitespace-nowrap">
                  {shoulderSide === 1 ? '▶肩' : '◀肩'}
                </DirectPadButton>
              )}
            </div>
          </div>
        )}

        {/* Compact Equipped-Skill Quick Trigger + Tap-Select Toggle Pill */}
        <div className="flex items-center gap-1">
          <DirectPadButton
            opacityClass={opacityCls}
            disabled={curSkill.cd > 0}
            onTrigger={curSkill.fire}
            ariaLabel={curSkill.label}
            className={`min-h-[36px] px-3 py-1 rounded-full border-2 shadow-lg text-[10px] font-black flex items-center gap-1 whitespace-nowrap ${curSkill.cls} ${
              curSkill.cd > 0 ? 'opacity-50' : ''
            }`}>
            <span>{curSkill.icon}</span>
            <span>{curSkill.cd > 0 ? `${curSkill.cd}s` : curSkill.label}</span>
          </DirectPadButton>
          <DirectPadButton
            opacityClass={opacityCls}
            onTrigger={() => setSkillMenuOpen((v) => !v)}
            ariaLabel={isEn ? 'Select Skill' : 'スキル選択'}
            className={`min-h-[36px] px-2.5 py-1 rounded-full border-2 shadow-lg text-[10px] font-black whitespace-nowrap ${
              skillMenuOpen
                ? 'bg-amber-400 text-stone-950 border-white'
                : 'bg-slate-900/90 text-amber-200 border-amber-400/75'
            }`}>
            {isEn ? 'Skills' : 'スキル'} {skillMenuOpen ? '▼' : '▲'}
          </DirectPadButton>
        </div>

        {/* Classic Console Emulator / iPad ABXY Diamond Cluster */}
        <div
          className="relative shrink-0"
          style={{width: `${padPx}px`, height: `${padPx}px`}}>
          {/* Subtle Translucent Pad Backing Ring for Authentic Handheld/iPad Feel */}
          <div
            className={`absolute inset-2 rounded-full border border-white/15 bg-slate-950/25 ${opacityCls}`}
          />

          {/* [X] TOP — Tap: 📸 3D Camera Viewfinder • Long-Press (0.42s): Instant 📖 3-Shot Comic Burst! */}
          <DirectPadButton
            opacityClass={opacityCls}
            onTrigger={() => onOpenCamera?.()}
            onLongPress={onOpenCameraBurst}
            ariaLabel={isEn ? 'X: 3D Camera (Hold: 3-Shot Burst)' : 'X: 3Dカメラ（長押し3連写）'}
            style={{
              width: `${btnPx}px`,
              height: `${btnPx}px`,
              left: '50%',
              top: '0px',
              marginLeft: `${-btnPx * 0.5}px`,
            }}
            className={`absolute min-w-[48px] min-h-[48px] rounded-full border-2 text-white font-extrabold leading-tight shadow-xl flex flex-col items-center justify-center ${btnTextCls} ${
              props.liveSnapReady
                ? 'border-yellow-200 bg-gradient-to-br from-rose-500 via-amber-500 to-yellow-400 text-stone-950 animate-pulse shadow-[0_0_20px_rgba(251,191,36,0.85)]'
                : outOfFilm
                  ? 'border-slate-500 bg-slate-800/85 text-slate-300'
                  : 'border-amber-200 bg-gradient-to-br from-rose-600 to-amber-600'
            }`}>
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-950/90 border border-amber-300 text-amber-300 text-[9px] font-black flex items-center justify-center">
              X
            </span>
            <span className="text-sm leading-none">📸</span>
            <span className="text-[9px] font-black leading-none mt-0.5">
              {filmUnlimited ? (isEn ? 'CAM' : '撮影') : `🎞️${filmRemaining}`}
            </span>
          </DirectPadButton>

          {/* [Y] LEFT — Hold Sneak / Crawl (Sole HoldButton!) */}
          <HoldButton
            touch={touchRef}
            name="sneak"
            opacityClass={opacityCls}
            style={{
              width: `${btnPx}px`,
              height: `${btnPx}px`,
              left: '0px',
              top: '50%',
              marginTop: `${-btnPx * 0.5}px`,
            }}
            className={`absolute min-w-[48px] min-h-[48px] rounded-full border-2 border-sky-200 bg-gradient-to-br from-sky-600 to-indigo-700 text-white font-extrabold leading-tight shadow-xl flex flex-col items-center justify-center ${btnTextCls}`}>
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-950/90 border border-sky-300 text-sky-300 text-[9px] font-black flex items-center justify-center">
              Y
            </span>
            <span>{t.touchSneak}</span>
            <span className="text-[8px] text-sky-100 leading-none">{t.touchHold}</span>
          </HoldButton>

          {/* [B] RIGHT — Romance / Bribe / Gadget / Pet TapButton */}
          <TapButton
            touch={touchRef}
            name="romance"
            opacityClass={opacityCls}
            style={{
              width: `${btnPx}px`,
              height: `${btnPx}px`,
              right: '0px',
              top: '50%',
              marginTop: `${-btnPx * 0.5}px`,
            }}
            className={`absolute min-w-[48px] min-h-[48px] rounded-full border-2 text-white font-extrabold leading-tight shadow-xl flex flex-col items-center justify-center ${btnTextCls} ${romBtn.cls}`}>
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-950/90 border border-pink-300 text-pink-300 text-[9px] font-black flex items-center justify-center">
              B
            </span>
            <span className="px-0.5 truncate max-w-full">{romBtn.label}</span>
            {romBtn.sub && (
              <span className={`text-[8px] leading-none ${romBtn.subCls}`}>
                {romBtn.sub}
              </span>
            )}
          </TapButton>

          {/* [A] BOTTOM — Primary Anchor Action (Ambush / Doors / Terminal / Hide) */}
          <TapButton
            touch={touchRef}
            name="ambush"
            opacityClass={opacityCls}
            style={{
              width: `${btnPx + 6}px`,
              height: `${btnPx + 6}px`,
              left: '50%',
              bottom: '0px',
              marginLeft: `${-(btnPx + 6) * 0.5}px`,
            }}
            className={`absolute min-w-[48px] min-h-[48px] rounded-full border-2 text-white font-extrabold leading-tight shadow-2xl flex flex-col items-center justify-center ${btnTextCls} ${ambBtn.cls}`}>
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-950/90 border border-emerald-300 text-emerald-300 text-[9px] font-black flex items-center justify-center">
              A
            </span>
            <span className="px-0.5 truncate max-w-full">{ambBtn.label}</span>
            <span className={`text-[8px] leading-none ${ambBtn.subCls}`}>
              {ambBtn.sub}
            </span>
          </TapButton>
        </div>
      </div>
    </div>
  );
});
