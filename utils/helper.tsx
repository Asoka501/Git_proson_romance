// tslint:disable
/* eslint-disable */
import React, {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from 'react';

export type OverlayTone = 'neutral' | 'danger' | 'victory';

export interface OverlayProps {
  title: string;
  description?: string;
  actionLabel: string;
  onAction: () => void;
  icon?: React.ReactNode;
  tone?: OverlayTone;
  autoFocus?: boolean;
  children?: React.ReactNode;
}

const TONE_CLASS: Record<OverlayTone, string> = {
  neutral: 'bg-black/75',
  danger: 'bg-red-950/85',
  victory: 'bg-emerald-950/85',
};

const BUTTON_CLASS: Record<OverlayTone, string> = {
  neutral: 'hover:bg-yellow-400',
  danger: 'hover:bg-red-400',
  victory: 'hover:bg-emerald-400',
};

export function useAutoFocus<T extends HTMLElement>(enabled = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (enabled && ref.current) {
      ref.current.focus();
    }
  }, [enabled]);
  return ref;
}

function isVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return (
    style.visibility !== 'hidden' &&
    style.display !== 'none' &&
    !el.closest('[inert]')
  );
}

function getActiveTvScope(): HTMLElement | null {
  const scopes = Array.from(
    document.querySelectorAll<HTMLElement>('[data-tv-scope]'),
  ).filter(isVisible);
  return scopes.length ? scopes[scopes.length - 1] : null;
}

export function useOverlayFocusNavigation(
  containerRef: RefObject<HTMLElement | null>,
  autoFocus = true,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (autoFocus && container) {
      const activeScope = getActiveTvScope();
      const isBlockedByExternalScope =
        activeScope != null &&
        !container.contains(activeScope) &&
        !activeScope.contains(container);
      const active = document.activeElement;
      const alreadyFocusedInside =
        active instanceof HTMLElement &&
        active !== document.body &&
        container.contains(active);
      if (!isBlockedByExternalScope && !alreadyFocusedInside) {
        const focusables = Array.from(
          container.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [data-tv-focusable]',
          ),
        );
        const target =
          container.querySelector<HTMLElement>(
            '[data-testid="start-button"]',
          ) ??
          focusables.find(isVisible) ??
          focusables[0];
        target?.focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const currentContainer = containerRef.current;
      if (!currentContainer) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        e.isComposing ||
        targetEl?.isContentEditable ||
        targetEl?.closest?.('input, textarea, select')
      ) {
        return;
      }
      const isDown = e.key === 'ArrowDown' || e.code === 'ArrowDown';
      const isUp = e.key === 'ArrowUp' || e.code === 'ArrowUp';
      const isRight = e.key === 'ArrowRight' || e.code === 'ArrowRight';
      const isLeft = e.key === 'ArrowLeft' || e.code === 'ArrowLeft';
      if (!isDown && !isUp && !isRight && !isLeft) return;

      const activeScope = getActiveTvScope();
      if (
        activeScope != null &&
        !currentContainer.contains(activeScope) &&
        !activeScope.contains(currentContainer)
      ) {
        return;
      }
      const active = document.activeElement;
      if (
        active &&
        active !== document.body &&
        !(active instanceof HTMLCanvasElement) &&
        !currentContainer.contains(active)
      ) {
        return;
      }

      const scopeRoot =
        activeScope != null && currentContainer.contains(activeScope)
          ? activeScope
          : currentContainer;
      const items = Array.from(
        scopeRoot.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [data-tv-focusable]',
        ),
      ).filter(isVisible);
      if (!items.length) return;

      const isRtl =
        typeof window.getComputedStyle === 'function'
          ? window.getComputedStyle(scopeRoot).direction === 'rtl'
          : (document.documentElement?.dir || '').toLowerCase() === 'rtl';
      const isNext = isDown || (isRtl ? isLeft : isRight);
      const index = active instanceof HTMLElement ? items.indexOf(active) : -1;
      const step = isNext ? 1 : -1;
      const next =
        index < 0
          ? items[0]
          : items[(index + step + items.length) % items.length];
      e.preventDefault();
      next.focus();
      next.scrollIntoView({block: 'nearest'});
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, autoFocus]);
}

export function useModalDialog(dialogRef: RefObject<HTMLDialogElement | null>): void {
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let mounted = true;
    dialog.setAttribute('closedby', 'none');
    const openModal = () => {
      if (!mounted || !dialog.isConnected) return;
      if (typeof dialog.showModal === 'function') {
        const isNativeModal =
          typeof dialog.matches === 'function' && dialog.matches(':modal');
        if (dialog.open && !isNativeModal) {
          dialog.removeAttribute('open');
        }
        if (!dialog.open) {
          try {
            dialog.showModal();
          } catch {
            dialog.setAttribute('open', '');
          }
        }
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    };
    const handleCancel = (e: Event) => {
      e.preventDefault();
    };
    const handleClose = () => {
      if (mounted && dialog.isConnected && !dialog.open) {
        openModal();
      }
    };
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    openModal();
    return () => {
      mounted = false;
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    };
  }, [dialogRef]);
}

export function Overlay({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  tone = 'neutral',
  autoFocus = true,
  children,
}: OverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useModalDialog(dialogRef);
  useOverlayFocusNavigation(dialogRef, autoFocus);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-overlay-container=""
      data-playground-modal="true"
      className={`fixed inset-0 z-50 m-0 p-0 max-w-none max-h-none w-full h-full border-0 text-inherit backdrop:bg-transparent ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}>
      <div className="min-h-full flex flex-col items-center p-4">
        <div className="m-auto flex flex-col items-center w-full max-w-md">
          <h1
            id={titleId}
            className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-black mb-3 text-yellow-400 text-center">
            {title}
          </h1>
          {description && (
            <p className="text-base sm:text-xl mb-5 text-center">
              {description}
            </p>
          )}
          <button
            autoFocus={autoFocus}
            onClick={onAction}
            data-testid="start-button"
            className={`bg-white text-black px-6 py-2.5 min-h-[48px] rounded-full font-bold text-base sm:text-lg transition-colors flex items-center gap-2 ${BUTTON_CLASS[tone]}`}>
            {icon}
            {actionLabel}
          </button>
          {children}
        </div>
      </div>
    </dialog>
  );
}

export interface MenuOverlayProps {
  children: React.ReactNode;
  tone?: OverlayTone;
  zIndex?: number;
  autoFocus?: boolean;
  maxWidthClass?: string;
  onBackdropClick?: () => void;
}

export function MenuOverlay({
  children,
  tone = 'neutral',
  zIndex = 40,
  autoFocus = true,
  maxWidthClass = 'max-w-md',
  onBackdropClick,
}: MenuOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fallbackTitleId = useId();
  const [titleId, setTitleId] = useState<string | undefined>(undefined);
  useOverlayFocusNavigation(containerRef, autoFocus);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const heading = container.querySelector<HTMLElement>(
      'h1, h2, h3, [role="heading"]',
    );
    if (heading && heading.textContent?.trim()) {
      if (!heading.id) {
        heading.id = fallbackTitleId;
      }
      setTitleId(heading.id);
    } else {
      setTitleId(undefined);
    }
  }, [children, fallbackTitleId]);

  useLayoutEffect(() => {
    const previousActive =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;
    return () => {
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-label={titleId ? undefined : 'Game menu'}
      data-overlay-container=""
      data-playground-modal="true"
      onClick={(e) => {
        if (onBackdropClick && e.target === e.currentTarget) {
          onBackdropClick();
        }
      }}
      className={`absolute inset-0 ${TONE_CLASS[tone]} overflow-y-auto touch-auto`}
      style={{zIndex}}>
      <div
        className="min-h-full flex flex-col items-center p-4"
        onClick={(e) => {
          if (onBackdropClick && e.target === e.currentTarget) {
            onBackdropClick();
          }
        }}>
        <div className={`m-auto w-full ${maxWidthClass} flex flex-col items-center`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export type InputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'confirm'
  | 'cancel'
  | 'tap';

export interface PointerState {
  x: number;
  y: number;
  down: boolean;
}

export interface InputSnapshot {
  actions: Record<InputAction, boolean>;
  pointer: PointerState;
}

interface LogicalSize {
  width: number;
  height: number;
}

interface AndroidTvWindow extends Window {
  canHandleBackKey?: boolean;
}

const ACTION_KEYS: Record<string, InputAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  A: 'left',
  KeyA: 'left',
  d: 'right',
  D: 'right',
  KeyD: 'right',
  w: 'up',
  W: 'up',
  KeyW: 'up',
  s: 'down',
  S: 'down',
  KeyS: 'down',
  Enter: 'confirm',
  ' ': 'confirm',
  Space: 'confirm',
  Escape: 'cancel',
};

const createEmptyActions = (): Record<InputAction, boolean> => ({
  left: false,
  right: false,
  up: false,
  down: false,
  confirm: false,
  cancel: false,
  tap: false,
});

const getPointerPosition = (
  event: PointerEvent,
  canvas: HTMLCanvasElement,
  logicalSize?: LogicalSize,
): {x: number; y: number} => {
  const rect = canvas.getBoundingClientRect();
  const width = logicalSize?.width ?? rect.width;
  const height = logicalSize?.height ?? rect.height;
  const x = (event.clientX - rect.left) * (width / rect.width);
  const y = (event.clientY - rect.top) * (height / rect.height);
  return {x, y};
};

export const useInput = (
  canvasRef: RefObject<HTMLCanvasElement>,
  enabled = true,
  logicalSize?: LogicalSize,
): MutableRefObject<InputSnapshot> => {
  const inputRef = useRef<InputSnapshot>({
    actions: createEmptyActions(),
    pointer: {x: 0, y: 0, down: false},
  });

  useEffect(() => {
    if (!enabled) {
      inputRef.current.actions = createEmptyActions();
      inputRef.current.pointer = {x: 0, y: 0, down: false};
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      const isArrowOrSpace =
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(
          event.key,
        ) ||
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          event.code,
        );
      const isEscapeWithHandshake =
        (event.key === 'Escape' || event.code === 'Escape') &&
        Boolean((window as AndroidTvWindow).canHandleBackKey);
      if (isEscapeWithHandshake) {
        event.preventDefault();
      } else if (isArrowOrSpace) {
        const active = document.activeElement;
        const isUiControlFocused =
          active instanceof HTMLElement &&
          active.matches(
            'button:not([disabled]), [data-tv-focusable], input, select, textarea',
          );
        const hasVisibleOverlayOrModal = Array.from(
          document.querySelectorAll<HTMLElement>(
            '[data-overlay-container], [data-tv-scope]',
          ),
        ).some(isVisible);
        if (!isUiControlFocused && !hasVisibleOverlayOrModal) {
          event.preventDefault();
        }
      }
      inputRef.current.actions[action] = true;
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const action = ACTION_KEYS[event.key] ?? ACTION_KEYS[event.code];
      if (!action) return;
      inputRef.current.actions[action] = false;
    };

    const canvas = canvasRef.current;
    const handlePointerDown = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          canvas.isConnected &&
          typeof canvas.setPointerCapture === 'function'
        ) {
          canvas.setPointerCapture(event.pointerId);
        }
      } catch {}
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: true,
      };
      inputRef.current.actions.tap = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!canvas) return;
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: inputRef.current.pointer.down,
      };
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!canvas) return;
      try {
        if (
          typeof canvas.releasePointerCapture === 'function' &&
          canvas.hasPointerCapture(event.pointerId)
        ) {
          canvas.releasePointerCapture(event.pointerId);
        }
      } catch {}
      inputRef.current.pointer = {
        ...getPointerPosition(event, canvas, logicalSize),
        down: false,
      };
      inputRef.current.actions.tap = false;
    };

    const handleBlur = () => {
      inputRef.current.actions = createEmptyActions();
      if (inputRef.current.pointer) {
        inputRef.current.pointer.down = false;
      }
      inputRef.current.actions.tap = false;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleBlur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (canvas) {
      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerUp);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      if (canvas) {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerUp);
      }
    };
  }, [canvasRef, enabled]);

  return inputRef;
};

interface Beat {
  ctx: AudioContext;
  out: GainNode;
  now: number;
}

export type AmbientSoundscapeId =
  | 'off'
  | 'rain_night'
  | 'ocean_breeze'
  | 'space_hum'
  | 'jazz_crowd';

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxMaster: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientSrc: AudioBufferSourceNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientKind: AmbientSoundscapeId = 'off';
  private ambientVol = 0.3;
  private stereoPanEnabled = true;
  private muted = false;
  private volume = 0.6;

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('playground-mute', (e: Event) => {
        const customEvent = e as CustomEvent<{muted?: boolean}>;
        if (typeof customEvent.detail?.muted === 'boolean') {
          this.setMuted(customEvent.detail.muted);
        }
      });
    }
  }

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;

    const Ctor =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext})
        .webkitAudioContext;
    if (!Ctor) {
      console.warn('[audio] Web Audio API not supported');
      return null;
    }

    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.sfxMaster = this.ctx.createGain();
    this.master.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    this.sfxMaster.gain.setValueAtTime(
      this.muted ? 0 : 1,
      this.ctx.currentTime,
    );
    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(
      this.muted ? 0 : this.ambientVol * 0.16,
      this.ctx.currentTime,
    );
    this.sfxMaster.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.ambientGain.connect(this.ctx.destination);
    this.attachUnlock();
    return this.ctx;
  }

  setStereoPanEnabled(enabled: boolean) {
    this.stereoPanEnabled = enabled;
  }

  setAmbientVolume(v: number) {
    if (!Number.isFinite(v)) return;
    this.ambientVol = Math.max(0, Math.min(1, v));
    if (
      this.ambientGain &&
      this.ctx &&
      Number.isFinite(this.ctx.currentTime)
    ) {
      this.ambientGain.gain.setTargetAtTime(
        this.muted ? 0 : this.ambientVol * 0.16,
        Math.max(0, this.ctx.currentTime),
        0.08,
      );
    }
  }

  stopAmbient() {
    if (this.ambientSrc) {
      try {
        this.ambientSrc.stop();
        this.ambientSrc.disconnect();
      } catch {}
      this.ambientSrc = null;
    }
    if (this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      } catch {}
      this.ambientOsc = null;
    }
    this.ambientKind = 'off';
  }

  setAmbient(kind: AmbientSoundscapeId) {
    if (kind === this.ambientKind) return;
    this.stopAmbient();
    if (kind === 'off') return;
    const ctx = this.ensure();
    if (!ctx || !this.ambientGain) return;
    this.ambientKind = kind;
    try {
      const dur = 2.0;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04;
        ch[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = kind === 'rain_night' ? 'bandpass' : 'lowpass';
      filt.frequency.setValueAtTime(
        kind === 'rain_night'
          ? 1200
          : kind === 'ocean_breeze'
            ? 380
            : kind === 'space_hum'
              ? 180
              : 620,
        Math.max(0, ctx.currentTime),
      );
      src.connect(filt);
      filt.connect(this.ambientGain);
      src.start();
      this.ambientSrc = src;

      if (kind === 'space_hum' || kind === 'jazz_crowd') {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(
          kind === 'space_hum' ? 68 : 110,
          Math.max(0, ctx.currentTime),
        );
        og.gain.setValueAtTime(0.18, Math.max(0, ctx.currentTime));
        osc.connect(og);
        og.connect(this.ambientGain);
        osc.start();
        this.ambientOsc = osc;
      }
    } catch {}
  }

  private attachUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      void this.ctx?.resume().catch(() => {});
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  }

  resume() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
  }

  private begin(): Beat | null {
    const ctx = this.ensure();
    const out = this.sfxMaster;
    if (!ctx || !out || this.muted) return null;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return {ctx, out, now: ctx.currentTime};
  }

  setVolume(v: number) {
    if (!Number.isFinite(v)) return;
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.master.gain.setValueAtTime(
        this.volume,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.sfxMaster && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.sfxMaster.gain.setValueAtTime(
        muted ? 0 : 1,
        Math.max(0, this.ctx.currentTime),
      );
    }
    if (this.ambientGain && this.ctx && Number.isFinite(this.ctx.currentTime)) {
      this.ambientGain.gain.setValueAtTime(
        muted ? 0 : this.ambientVol * 0.16,
        Math.max(0, this.ctx.currentTime),
      );
    }
  }

  getMuteState(): boolean {
    return this.muted;
  }

  private blip(
    b: Beat,
    at: number,
    o: {
      freq: number;
      freqTo?: number;
      dur: number;
      type?: OscillatorType;
      gain?: number;
      glide?: 'exp' | 'lin';
      pan?: number;
    },
  ) {
    if (
      !Number.isFinite(at) ||
      !Number.isFinite(o.freq) ||
      !Number.isFinite(o.dur) ||
      o.dur <= 0
    ) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = o.dur;
    const isLinear = (o.glide ?? 'exp') === 'lin';
    const startFreq = isLinear ? o.freq : Math.max(1, o.freq);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();

    osc.type = o.type ?? 'square';
    osc.frequency.setValueAtTime(startFreq, startAt);
    if (o.freqTo !== undefined && Number.isFinite(o.freqTo)) {
      if (isLinear) {
        osc.frequency.linearRampToValueAtTime(o.freqTo, startAt + dur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(1, o.freqTo),
          startAt + dur,
        );
      }
    }

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.15;
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    osc.connect(g);
    if (
      this.stereoPanEnabled &&
      o.pan !== undefined &&
      Number.isFinite(o.pan) &&
      typeof ctx.createStereoPanner === 'function'
    ) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(
        Math.max(-1, Math.min(1, o.pan)),
        startAt,
      );
      g.connect(panner);
      panner.connect(out);
    } else {
      g.connect(out);
    }
    osc.start(startAt);
    osc.stop(startAt + dur + 0.02);
  }

  private noiseBurst(
    b: Beat,
    at: number,
    o: {dur: number; gain?: number; from?: number; to?: number},
  ) {
    if (!Number.isFinite(at) || !Number.isFinite(o.dur) || o.dur <= 0) {
      return;
    }
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const dur = o.dur;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const fromFreq =
      o.from !== undefined && Number.isFinite(o.from)
        ? Math.max(1, o.from)
        : 1000;
    const toFreq =
      o.to !== undefined && Number.isFinite(o.to) ? Math.max(1, o.to) : 80;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(fromFreq, startAt);
    filter.frequency.exponentialRampToValueAtTime(toFreq, startAt + dur);

    const peak =
      o.gain !== undefined && Number.isFinite(o.gain)
        ? Math.max(0.0001, o.gain)
        : 0.18;
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(startAt);
    src.stop(startAt + dur);
  }

  private vary(amount = 0.05): number {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  playTone(o: {
    type?: OscillatorType;
    freq: number;
    freqTo?: number;
    dur?: number;
    gain?: number;
  }) {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: o.type,
      freq: o.freq,
      freqTo: o.freqTo,
      dur: o.dur ?? 0.15,
      gain: o.gain,
    });
  }

  // INSERT_SFX_HERE
  playJumpLandingThud() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sine',
      freq: 140 * v,
      freqTo: 35 * v,
      dur: 0.16,
      gain: 0.15,
    });
    this.noiseBurst(b, b.now, {dur: 0.12, gain: 0.08, from: 300, to: 60});
  }

  playFootstepStone() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.noiseBurst(b, b.now, {dur: 0.045, gain: 0.045, from: 1000 * v, to: 520 * v});
    this.blip(b, b.now, {type: 'triangle', freq: 280 * v, dur: 0.025, gain: 0.025});
  }

  playFootstepWood() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {type: 'triangle', freq: 180 * v, freqTo: 65 * v, dur: 0.075, gain: 0.05});
    this.noiseBurst(b, b.now, {dur: 0.035, gain: 0.03, from: 760, to: 280});
  }

  /** v9.2 Idea #9: Crisp Metallic Catwalk Footstep Clang (2F Steel Grating!) */
  playFootstepMetal() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    this.blip(b, b.now, {type: 'triangle', freq: 720 * v, freqTo: 340 * v, dur: 0.055, gain: 0.042});
    this.blip(b, b.now + 0.008, {type: 'sine', freq: 1480 * v, freqTo: 920 * v, dur: 0.045, gain: 0.024});
    this.noiseBurst(b, b.now, {dur: 0.03, gain: 0.03, from: 2800, to: 900});
  }

  playSkidBrake() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.06);
    this.noiseBurst(b, b.now, {dur: 0.11, gain: 0.085, from: 1900 * v, to: 540 * v});
    this.blip(b, b.now, {type: 'triangle', freq: 420 * v, freqTo: 180 * v, dur: 0.09, gain: 0.04});
  }

  playCrispClick() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {type: 'sine', freq: 1200 * v, dur: 0.015, gain: 0.1});
  }

  /** Commercial Polish #6: Ultra-subtle tactile button hover micro-ping */
  playHoverMicroTone() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    this.blip(b, b.now, {
      type: 'sine',
      freq: 1680 * v,
      freqTo: 1920 * v,
      dur: 0.018,
      gain: 0.028,
    });
  }

  /** Commercial Polish #3: Crisp mechanical score counter tick for Result tally */
  playScoreTick(progress = 0.5) {
    const b = this.begin();
    if (!b) return;
    const pitch = 720 + Math.min(1, Math.max(0, progress)) * 680;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: pitch,
      dur: 0.022,
      gain: 0.055,
    });
  }

  /** Commercial Polish #3: Heavy Editorial Rank Stamp Slam Thud + Brass Ring */
  playStampThud() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 165,
      freqTo: 42,
      dur: 0.22,
      gain: 0.28,
    });
    this.noiseBurst(b, b.now, {dur: 0.09, gain: 0.16, from: 1100, to: 180});
    this.blip(b, b.now + 0.03, {
      type: 'triangle',
      freq: 523.25,
      freqTo: 1046.5,
      dur: 0.18,
      gain: 0.11,
    });
  }

  /** Steam Polish: Iconic 3-Pulse Boss Appearance Klaxon Alert Horn */
  playBossWarningKlaxon(overdrive = false) {
    const b = this.begin();
    if (!b) return;
    const baseLo = overdrive ? 290 : 240;
    const baseHi = overdrive ? 590 : 480;
    for (let i = 0; i < 3; i++) {
      const t0 = b.now + i * 0.34;
      this.blip(b, t0, {
        type: 'sawtooth',
        freq: baseLo,
        freqTo: baseHi,
        dur: 0.22,
        gain: 0.13,
      });
      this.blip(b, t0, {
        type: 'triangle',
        freq: baseLo * 0.5,
        freqTo: baseHi * 0.5,
        dur: 0.24,
        gain: 0.15,
      });
    }
  }

  /** v8.0: Slapstick Guard Bowling STRIKE Pin Crash! */
  playBowlingStrike() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.14, gain: 0.18, from: 2600, to: 420});
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.blip(b, b.now + i * 0.045, {
        type: 'triangle',
        freq: f,
        dur: 0.16,
        gain: 0.12,
      });
    });
  }

  /** v8.0: Sparkly Love Letter Envelope Whoosh + Heart Chime */
  playLoveLetterToss() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.08, gain: 0.07, from: 2200, to: 800});
    this.blip(b, b.now + 0.02, {
      type: 'sine',
      freq: 784,
      freqTo: 1318.5,
      dur: 0.14,
      gain: 0.09,
    });
  }

  /** v8.0: Brief Analog CCTV Channel Zap Static Click */
  playCctvZap() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.055, gain: 0.04, from: 3200, to: 1100});
  }

  /** v8.5 Idea #9: Deep Stealth / Bullet-Time Lub-Dub Heartbeat Pulse */
  playHeartbeatPulse(intensity = 0.7) {
    const b = this.begin();
    if (!b) return;
    const g = Math.max(0.05, Math.min(0.24, intensity * 0.2));
    this.blip(b, b.now, {type: 'sine', freq: 68, freqTo: 36, dur: 0.11, gain: g});
    this.blip(b, b.now + 0.14, {
      type: 'sine',
      freq: 56,
      freqTo: 32,
      dur: 0.13,
      gain: g * 0.78,
    });
  }

  /** v8.5 Idea #4: Explosive Door-Bash Tackle Slam */
  playDoorBash() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {type: 'sine', freq: 145, freqTo: 38, dur: 0.24, gain: 0.3});
    this.noiseBurst(b, b.now, {dur: 0.15, gain: 0.22, from: 1600, to: 220});
  }

  /** v8.5 Idea #5: Electric Puddle Chain Zap */
  playElectricZap() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.18, gain: 0.16, from: 4200, to: 900});
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 980,
      freqTo: 240,
      dur: 0.18,
      gain: 0.12,
    });
  }

  /** v8.6 Idea #5: Pressurized Red Fire Extinguisher CO2 Smoke Burst SE */
  playExtinguisherBurst() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 210,
      freqTo: 58,
      dur: 0.14,
      gain: 0.24,
    });
    this.noiseBurst(b, b.now + 0.02, {
      dur: 0.52,
      gain: 0.2,
      from: 2400,
      to: 700,
    });
  }

  /** v8.6 Idea #1: Golden Frame Shutter-Chance Sparkle Chime */
  playGoldenFrameChime() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 1046,
      freqTo: 1318,
      dur: 0.09,
      gain: 0.085,
    });
    this.blip(b, b.now + 0.07, {
      type: 'sine',
      freq: 1568,
      dur: 0.14,
      gain: 0.075,
    });
  }

  /** v8.6 Idea #7: Stereo-Panned Spatial Ambient Cue (footstep / whisper / unlocked postbox beacon) */
  playSpatialCue(
    kind: 'footstep' | 'whisper' | 'beacon',
    pan: number,
    gainScale: number,
  ) {
    const b = this.begin();
    if (!b || gainScale <= 0.02) return;
    const clampedPan = Math.max(-1, Math.min(1, pan));
    const g = Math.min(0.16, Math.max(0.012, gainScale));
    if (kind === 'footstep') {
      this.blip(b, b.now, {
        type: 'triangle',
        freq: 118,
        freqTo: 48,
        dur: 0.075,
        gain: g * 0.85,
        pan: clampedPan,
      });
    } else if (kind === 'whisper') {
      this.blip(b, b.now, {
        type: 'sine',
        freq: 760,
        freqTo: 1120,
        dur: 0.16,
        gain: g * 0.55,
        pan: clampedPan,
      });
    } else {
      this.blip(b, b.now, {
        type: 'sine',
        freq: 660,
        freqTo: 880,
        dur: 0.14,
        gain: g * 0.6,
        pan: clampedPan,
      });
    }
  }

  /** v8.7 Idea #6: Sprint-to-Slide Low Baseball Screech SE */
  playSlideScreech() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.28, gain: 0.14, from: 2600, to: 650});
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 340,
      freqTo: 135,
      dur: 0.22,
      gain: 0.11,
    });
  }

  /** v8.7 Idea #9: Stage-Theme Regional Intro Jingle (0.9s-1.2s lightweight WebAudio motif!) */
  playStageThemeJingle(floorType: string) {
    const b = this.begin();
    if (!b) return;
    if (floorType === 'ninja_mansion' || floorType === 'sakura_spa') {
      // Japanese Yo/In-sen pentatonic shamisen pluck motif
      const notes = [440, 493.88, 659.25, 587.33, 880];
      notes.forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.12, {
          type: 'triangle',
          freq: f,
          freqTo: f * 0.99,
          dur: 0.16,
          gain: 0.13,
        });
      });
    } else if (floorType === 'space_station' || floorType === 'lunar_base') {
      // Sci-fi cosmic synth sweep arpeggio
      const notes = [392, 523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.11, {
          type: 'sine',
          freq: f,
          freqTo: f * 1.04,
          dur: 0.22,
          gain: 0.1,
        });
      });
    } else if (floorType === 'undersea_dome' || floorType === 'ferry') {
      // Shimmering ocean harp glissando
      const notes = [329.63, 440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.1, {
          type: 'sine',
          freq: f,
          dur: 0.24,
          gain: 0.1,
        });
      });
    } else if (floorType === 'circus_tent' || floorType === 'sweets_factory') {
      // Playful upbeat calliope circus fanfare
      const notes = [523.25, 659.25, 587.33, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.1, {
          type: 'square',
          freq: f,
          dur: 0.11,
          gain: 0.065,
        });
      });
    } else {
      // Classic Midnight Noir Heist Jazz Riff (D-minor blues sting!)
      const notes = [293.66, 349.23, 392.0, 415.3, 440.0];
      notes.forEach((f, idx) => {
        this.blip(b, b.now + idx * 0.12, {
          type: 'sawtooth',
          freq: f,
          dur: idx === 4 ? 0.28 : 0.12,
          gain: 0.07,
        });
      });
    }
  }

  /** v8.8 Idea #10: Crisp Broadsheet Newspaper Unfold ("バサッ!") SE */
  playPaperUnfold() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.16, gain: 0.16, from: 2200, to: 800});
    this.noiseBurst(b, b.now + 0.09, {dur: 0.14, gain: 0.14, from: 1500, to: 520});
  }

  /** v8.8 Idea #10: Heavy Editorial Red-Ink Stamp Slam ("ドォン!") SE */
  playStampSlam() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 145,
      freqTo: 42,
      dur: 0.19,
      gain: 0.28,
    });
    this.noiseBurst(b, b.now, {dur: 0.08, gain: 0.14, from: 1100, to: 320});
  }

  /** v8.8 Idea #10: Crisp Page Flip Transition ("シュッ!") SE */
  playPageFlip() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.11, gain: 0.12, from: 3200, to: 1200});
    this.blip(b, b.now, {
      type: 'sine',
      freq: 520,
      freqTo: 780,
      dur: 0.09,
      gain: 0.07,
    });
  }

  /** v8.9 Idea #1: Crisp High-Pitch Facial Recognition Double-Lock Beep ("ピピッ!") */
  playFaceLockBeep() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {type: 'sine', freq: 1960, dur: 0.045, gain: 0.075});
    this.blip(b, b.now + 0.06, {type: 'sine', freq: 2480, dur: 0.065, gain: 0.085});
  }

  /** v8.9 Idea #9: Mechanical SLR Film Advance / Motor-Winder Whir ("ジジッ!") */
  playFilmWind() {
    const b = this.begin();
    if (!b) return;
    for (let i = 0; i < 3; i++) {
      this.blip(b, b.now + 0.07 + i * 0.036, {
        type: 'triangle',
        freq: 320 + i * 95,
        freqTo: 240 + i * 80,
        dur: 0.03,
        gain: 0.065,
      });
    }
    this.noiseBurst(b, b.now + 0.06, {dur: 0.13, gain: 0.06, from: 1600, to: 2800});
  }

  /** v8.9 Idea #9: S+ / UR Front-Face Golden Scoop Reward Shimmer Jingle ("キラキラァン✨") */
  playGoldenShotFanfare() {
    const b = this.begin();
    if (!b) return;
    const notes = [880, 1108.73, 1318.51, 1760];
    notes.forEach((f, idx) => {
      this.blip(b, b.now + 0.04 + idx * 0.055, {
        type: 'sine',
        freq: f,
        freqTo: f * 1.015,
        dur: idx === 3 ? 0.28 : 0.12,
        gain: 0.11,
      });
    });
  }

  /** v8.9 Idea #7: Classic Wall-Mounted Brass Emergency Alarm Bell ("ジリリリッ!!") */
  playAlarmBellRing() {
    const b = this.begin();
    if (!b) return;
    for (let i = 0; i < 6; i++) {
      this.blip(b, b.now + i * 0.055, {
        type: 'triangle',
        freq: i % 2 === 0 ? 1568 : 1396,
        dur: 0.048,
        gain: 0.14,
      });
      this.blip(b, b.now + i * 0.055, {
        type: 'sine',
        freq: i % 2 === 0 ? 3136 : 2793,
        dur: 0.04,
        gain: 0.07,
      });
    }
  }

  /** v9.4 Idea #8: Record-Breaking Circulation Press Applause + Rapid Camera Flash Celebration SE! */
  playPressApplauseFlash() {
    const b = this.begin();
    if (!b) return;
    // Warm filtered crowd applause burst
    this.noiseBurst(b, b.now, {dur: 0.85, gain: 0.13, from: 1900, to: 1100});
    // 3 rapid press-conference flash bulb pops + triumphant triad
    const flashOffsets = [0.06, 0.24, 0.44];
    const triad = [784, 987.77, 1174.66];
    flashOffsets.forEach((off, i) => {
      this.noiseBurst(b, b.now + off, {dur: 0.05, gain: 0.12, from: 4400, to: 1800});
      this.blip(b, b.now + off, {
        type: 'sine',
        freq: triad[i],
        dur: 0.22,
        gain: 0.095,
      });
    });
  }

  /** v9.5 Idea #8: Mechanical Telephoto Lens Zoom-Ring Detent Click ("カチッ!") */
  playZoomClick(zoomLevel = 1.5) {
    const b = this.begin();
    if (!b) return;
    const f = 540 + Math.min(3.5, Math.max(1.0, zoomLevel)) * 220;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: f,
      freqTo: f * 0.72,
      dur: 0.032,
      gain: 0.075,
    });
    this.noiseBurst(b, b.now, {dur: 0.02, gain: 0.035, from: 2600, to: 1200});
  }

  /** v9.6 Idea #8: Subtle Stage-Theme Regional Ambient Accent (Bamboo Clack / Space Pulse / Library Page) */
  playRegionalAmbientAccent(floorType: string) {
    const b = this.begin();
    if (!b) return;
    const pan = (Math.random() - 0.5) * 1.4;
    if (floorType === 'ninja_mansion' || floorType === 'sakura_spa') {
      // Hollow wooden shishi-odoshi bamboo clack ("カコーン")
      this.blip(b, b.now, {
        type: 'triangle',
        freq: 460,
        freqTo: 310,
        dur: 0.09,
        gain: 0.065,
        pan,
      });
      this.blip(b, b.now + 0.02, {
        type: 'sine',
        freq: 920,
        freqTo: 640,
        dur: 0.06,
        gain: 0.035,
        pan,
      });
    } else if (floorType === 'space_station' || floorType === 'lunar_base') {
      // Soft atmospheric starship sonar shimmer
      this.blip(b, b.now, {
        type: 'sine',
        freq: 620,
        freqTo: 840,
        dur: 0.28,
        gain: 0.045,
        pan,
      });
    } else if (floorType === 'grand_library') {
      // Soft whispered book page turn rustle
      this.noiseBurst(b, b.now, {dur: 0.14, gain: 0.045, from: 3200, to: 1400});
    } else if (floorType === 'clock_tower') {
      // Distant pendulum gear chime
      this.blip(b, b.now, {
        type: 'sine',
        freq: 523.25,
        dur: 0.34,
        gain: 0.04,
        pan,
      });
    }
  }

  /** v9.7 Idea #8: Final-5m Postbox Approach Snare Drumroll + Crowd Cheer Anticipation SE! */
  playEscapeDrumroll() {
    const b = this.begin();
    if (!b) return;
    // Accelerating snare taps building excitement toward the green postbox!
    const hits = [0, 0.09, 0.17, 0.24, 0.3, 0.35, 0.4, 0.44];
    hits.forEach((off, idx) => {
      this.noiseBurst(b, b.now + off, {
        dur: 0.045,
        gain: 0.06 + idx * 0.012,
        from: 2200 + idx * 180,
        to: 900,
      });
    });
    // Rising brass/crowd swell chord
    this.blip(b, b.now + 0.38, {
      type: 'triangle',
      freq: 523.25,
      freqTo: 783.99,
      dur: 0.32,
      gain: 0.085,
    });
  }

  /** v9.8 Idea #8: Metallic Steel Locker Door Latch Open/Close ("ガチャッ!") SE */
  playLockerLatch(closing = true) {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: closing ? 260 : 390,
      freqTo: closing ? 110 : 540,
      dur: 0.08,
      gain: 0.14,
    });
    this.noiseBurst(b, b.now + 0.02, {
      dur: 0.06,
      gain: 0.1,
      from: closing ? 1800 : 2600,
      to: 700,
    });
  }

  /** v9.8 Idea #8: Hollow Metallic Ventilation Duct Crawling Echo SE */
  playDuctEcho() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.08);
    this.blip(b, b.now, {
      type: 'sine',
      freq: 195 * v,
      freqTo: 130 * v,
      dur: 0.14,
      gain: 0.045,
    });
    this.noiseBurst(b, b.now, {dur: 0.09, gain: 0.028, from: 950, to: 380});
  }

  /** v9.8 Idea #4: Dropped Floor Prop Metallic Kick Clatter ("カランッ!") SE */
  playPropClatter() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.1);
    this.blip(b, b.now, {type: 'triangle', freq: 1120 * v, freqTo: 680 * v, dur: 0.055, gain: 0.095});
    this.blip(b, b.now + 0.055, {type: 'sine', freq: 1480 * v, freqTo: 920 * v, dur: 0.05, gain: 0.065});
    this.noiseBurst(b, b.now, {dur: 0.05, gain: 0.06, from: 3200, to: 1100});
  }

  /** v9.9 Idea #7: Paparazzi Zone Photo Streak Rising-Pitch Shimmer Harmony SE! */
  playPhotoStreakChime(streak: number) {
    const b = this.begin();
    if (!b) return;
    const semitones = Math.min(8, Math.max(0, streak - 2) * 2);
    const ratio = Math.pow(2, semitones / 12);
    const notes = [659.25 * ratio, 830.61 * ratio, 987.77 * ratio, 1318.51 * ratio];
    notes.forEach((f, idx) => {
      this.blip(b, b.now + 0.05 + idx * 0.042, {
        type: 'sine',
        freq: f,
        freqTo: f * 1.015,
        dur: idx === 3 ? 0.24 : 0.1,
        gain: 0.095,
      });
    });
  }

  /** v10.0 Idea #7: Dedicated Grand Drum Fanfare + Press Crowd Flash Celebration SE for 👑 MIRACLE S+! */
  playMiracleFanfare() {
    const b = this.begin();
    if (!b) return;
    // Rapid celebratory snare roll
    [0, 0.055, 0.11, 0.165].forEach((off, idx) => {
      this.noiseBurst(b, b.now + off, {
        dur: 0.04,
        gain: 0.08 + idx * 0.015,
        from: 2400,
        to: 900,
      });
    });
    // Glorious C-Major-9 triumphant brass/bell arpeggio + flash sparkles
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, idx) => {
      this.blip(b, b.now + 0.19 + idx * 0.06, {
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        freq: f,
        freqTo: f * 1.01,
        dur: idx === notes.length - 1 ? 0.42 : 0.16,
        gain: 0.12,
      });
    });
    this.noiseBurst(b, b.now + 0.26, {dur: 0.55, gain: 0.1, from: 2100, to: 1200});
  }

  /** Commercial Polish #2: Dramatic "CLOSE CALL!" Slow-Mo Bass Drop + Shimmer */
  playCloseCallSlowMo() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 220,
      freqTo: 52,
      dur: 0.28,
      gain: 0.22,
    });
    this.blip(b, b.now + 0.04, {
      type: 'triangle',
      freq: 880,
      freqTo: 1760,
      dur: 0.24,
      gain: 0.09,
    });
    this.noiseBurst(b, b.now, {dur: 0.16, gain: 0.11, from: 3200, to: 420});
  }

  playConfirmSelect() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {type: 'sine', freq: 523.25 * v, dur: 0.1, gain: 0.08});
    this.blip(b, b.now + 0.08, {
      type: 'sine',
      freq: 783.99 * v,
      dur: 0.15,
      gain: 0.1,
    });
  }

  playMeleePunch() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    // Layer 1: Deep sub-bass chest thump
    this.blip(b, b.now, {
      type: 'sine',
      freq: 155 * v,
      freqTo: 34 * v,
      dur: 0.16,
      gain: 0.24,
    });
    // Layer 2: Crisp mid-range impact crack
    this.blip(b, b.now + 0.005, {
      type: 'triangle',
      freq: 420 * v,
      freqTo: 95 * v,
      dur: 0.075,
      gain: 0.12,
    });
    // Layer 3: Transient air snap noise
    this.noiseBurst(b, b.now, {dur: 0.085, gain: 0.14, from: 2200, to: 140});
  }

  playCoinPickup() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'square',
      freq: 987.77 * v,
      dur: 0.1,
      gain: 0.08,
    });
    this.blip(b, b.now + 0.08, {
      type: 'square',
      freq: 1318.51 * v,
      dur: 0.2,
      gain: 0.08,
    });
  }

  playPowerupChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.06, {
        type: 'sine',
        freq: freq * v,
        dur: 0.15,
        gain: 0.06,
      });
    });
  }

  playErrorBuzz() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 150 * v,
      dur: 0.2,
      gain: 0.08,
    });
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 159 * v,
      dur: 0.2,
      gain: 0.08,
    });
  }

  playGeneralDamage() {
    const b = this.begin();
    if (!b) return;
    // Idea #10: Heavy Layered Sub-Bass Body Impact + Cloth Rustle + Player Vocal "Oof!"
    this.blip(b, b.now, {
      type: 'sine',
      freq: 148,
      freqTo: 36,
      dur: 0.19,
      gain: 0.28,
    });
    this.blip(b, b.now + 0.01, {
      type: 'sawtooth',
      freq: 195,
      freqTo: 78,
      dur: 0.14,
      gain: 0.16,
    });
    this.noiseBurst(b, b.now, {dur: 0.11, gain: 0.16, from: 1800, to: 140});
    this.playVoiceBark('player_oof');
  }

  playLevelUpStinger() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.07, {
        type: 'sine',
        freq: freq * v,
        dur: 0.25,
        gain: 0.06,
      });
    });
    const tailTime = notes.length * 0.07;
    this.noiseBurst(b, b.now + tailTime, {
      dur: 0.8,
      gain: 0.05,
      from: 3000,
      to: 6000,
    });
    for (let i = 0; i < 5; i++) {
      this.blip(b, b.now + tailTime + i * 0.1, {
        type: 'sine',
        freq: (2000 + i * 500) * this.vary(0.1),
        dur: 0.2,
        gain: 0.03,
      });
    }
  }

  playVictoryFanfare() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.1, {
        type: 'sawtooth',
        freq: freq * v,
        dur: 0.4,
        gain: 0.06,
      });
      this.blip(b, b.now + i * 0.1, {
        type: 'sine',
        freq: freq * v,
        dur: 0.4,
        gain: 0.04,
      });
    });
    const chordTime = notes.length * 0.1;
    notes.forEach((freq) => {
      this.blip(b, b.now + chordTime, {
        type: 'triangle',
        freq: freq * v,
        dur: 0.8,
        gain: 0.06,
      });
    });
  }

  playDefeatMotif() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary();
    const notes = [311.13, 261.63, 246.94, 196.0];
    notes.forEach((freq, i) => {
      this.blip(b, b.now + i * 0.15, {
        type: 'sawtooth',
        freq: freq * v,
        dur: 0.3,
        gain: 0.08,
      });
      this.blip(b, b.now + i * 0.15, {
        type: 'sine',
        freq: freq * 0.5 * v,
        dur: 0.35,
        gain: 0.06,
      });
    });
  }

  playAfLockBeep() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 2150,
      dur: 0.042,
      gain: 0.065,
    });
    this.blip(b, b.now + 0.055, {
      type: 'sine',
      freq: 2680,
      dur: 0.052,
      gain: 0.075,
    });
  }

  playCameraShutter() {
    const b = this.begin();
    if (!b) return;
    // Layer 1: DSLR mirror slap click
    this.noiseBurst(b, b.now, {dur: 0.032, gain: 0.18, from: 5400, to: 1600});
    this.blip(b, b.now + 0.015, {
      type: 'square',
      freq: 2400,
      freqTo: 920,
      dur: 0.028,
      gain: 0.065,
    });
    // Layer 2: Mechanical second curtain close
    this.noiseBurst(b, b.now + 0.072, {
      dur: 0.038,
      gain: 0.15,
      from: 4400,
      to: 1100,
    });
    // Layer 3: Brief vintage motorized film advance whir
    this.blip(b, b.now + 0.11, {
      type: 'sawtooth',
      freq: 360,
      freqTo: 520,
      dur: 0.1,
      gain: 0.032,
    });
  }

  /** Milestone 5: Layered Warm Romance Harp Glissando & Bell Shimmer */
  playRomanceChime() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.02);
    const harp = [523.25, 659.25, 783.99, 987.77, 1318.51];
    harp.forEach((f, i) => {
      this.blip(b, b.now + i * 0.045, {
        type: 'sine',
        freq: f * v,
        dur: 0.32,
        gain: 0.085,
      });
      this.blip(b, b.now + i * 0.045 + 0.015, {
        type: 'triangle',
        freq: f * 2 * v,
        dur: 0.18,
        gain: 0.03,
      });
    });
  }

  /** Milestone 5: Unmistakable Postbox Goal-Unlocked Brass & Bell Stinger */
  playPostboxUnlockFanfare() {
    const b = this.begin();
    if (!b) return;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((f, i) => {
      const at = b.now + i * 0.075;
      this.blip(b, at, {
        type: 'sawtooth',
        freq: f,
        dur: i === 3 ? 0.42 : 0.12,
        gain: 0.068,
      });
      this.blip(b, at, {
        type: 'triangle',
        freq: f * 2,
        dur: i === 3 ? 0.36 : 0.1,
        gain: 0.04,
      });
    });
  }

  /** Milestone 5: Rhythmic Steel Rotary Printing Press Spin-Up & Paper Swoosh */
  playRotaryPressRoll() {
    const b = this.begin();
    if (!b) return;
    for (let i = 0; i < 6; i++) {
      const at = b.now + i * 0.095;
      this.noiseBurst(b, at, {
        dur: 0.07,
        gain: 0.11 + i * 0.012,
        from: 1400 + i * 320,
        to: 340,
      });
      this.blip(b, at, {
        type: 'triangle',
        freq: 120 + i * 28,
        freqTo: 78 + i * 16,
        dur: 0.07,
        gain: 0.08,
      });
    }
  }

  /** Milestone 5: Heavy Impact Front-Page Editorial Stamp Slam + Victory Sparkle */
  playHeadlineStampSlam() {
    const b = this.begin();
    if (!b) return;
    // Heavy sub-bass stamp slam
    this.blip(b, b.now, {
      type: 'sine',
      freq: 160,
      freqTo: 32,
      dur: 0.24,
      gain: 0.28,
    });
    // Metallic press-plate clack
    this.noiseBurst(b, b.now, {dur: 0.12, gain: 0.2, from: 3200, to: 180});
    // Bright celebratory tabloid brass chord shimmer
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.blip(b, b.now + 0.06 + i * 0.03, {
        type: 'triangle',
        freq: f,
        dur: 0.46,
        gain: 0.075,
      });
    });
  }

  playWhistleBlast() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.03);
    this.blip(b, b.now, {
      type: 'sine',
      freq: 2750 * v,
      freqTo: 3050 * v,
      dur: 0.14,
      gain: 0.12,
    });
    this.blip(b, b.now + 0.16, {
      type: 'sine',
      freq: 2980 * v,
      freqTo: 2620 * v,
      dur: 0.24,
      gain: 0.13,
    });
  }

  playBananaSlip() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 380,
      freqTo: 1280,
      dur: 0.14,
      gain: 0.14,
      glide: 'exp',
    });
    this.blip(b, b.now + 0.14, {
      type: 'triangle',
      freq: 1180,
      freqTo: 160,
      dur: 0.22,
      gain: 0.18,
      glide: 'exp',
    });
    this.noiseBurst(b, b.now + 0.3, {dur: 0.09, gain: 0.14, from: 500, to: 70});
  }

  playBroadcastChime() {
    const b = this.begin();
    if (!b) return;
    const notes = [587.33, 783.99, 987.77, 1174.66];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.11, {
        type: 'triangle',
        freq: f,
        dur: 0.28,
        gain: 0.11,
      });
    });
  }

  playSaluteBugle() {
    const b = this.begin();
    if (!b) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.08, {
        type: 'sawtooth',
        freq: f,
        dur: i === 3 ? 0.34 : 0.1,
        gain: 0.07,
      });
    });
  }

  playSpoonDig() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.08);
    this.noiseBurst(b, b.now, {dur: 0.09, gain: 0.15, from: 1100, to: 220});
    this.blip(b, b.now + 0.02, {
      type: 'triangle',
      freq: 240 * v,
      freqTo: 110 * v,
      dur: 0.08,
      gain: 0.12,
    });
  }

  playFlashbangPop() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.18, gain: 0.24, from: 6000, to: 900});
    this.blip(b, b.now, {
      type: 'sine',
      freq: 1900,
      freqTo: 3400,
      dur: 0.24,
      gain: 0.12,
    });
  }

  playRadioJingle() {
    const b = this.begin();
    if (!b) return;
    const notes = [659.25, 880, 1174.66];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.06, {
        type: 'triangle',
        freq: f,
        dur: 0.12,
        gain: 0.08,
      });
    });
  }

  playWaxSplash() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.14, gain: 0.14, from: 2600, to: 600});
    this.blip(b, b.now + 0.02, {
      type: 'sine',
      freq: 420,
      freqTo: 920,
      dur: 0.12,
      gain: 0.09,
    });
  }

  playFirecrackerPop() {
    const b = this.begin();
    if (!b) return;
    for (let i = 0; i < 4; i++) {
      const at = b.now + i * 0.055;
      this.noiseBurst(b, at, {
        dur: 0.06,
        gain: 0.22 - i * 0.02,
        from: 4200,
        to: 450,
      });
      this.blip(b, at, {
        type: 'square',
        freq: 850 + i * 240,
        freqTo: 180,
        dur: 0.05,
        gain: 0.09,
      });
    }
  }

  playPaperPlaneWhoosh() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.16, gain: 0.1, from: 2200, to: 4200});
    this.blip(b, b.now, {
      type: 'sine',
      freq: 520,
      freqTo: 1120,
      dur: 0.16,
      gain: 0.08,
    });
  }

  playDjScratch() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 280,
      freqTo: 920,
      dur: 0.08,
      gain: 0.1,
    });
    this.blip(b, b.now + 0.08, {
      type: 'sawtooth',
      freq: 920,
      freqTo: 320,
      dur: 0.09,
      gain: 0.1,
    });
    this.blip(b, b.now + 0.18, {
      type: 'triangle',
      freq: 523.25,
      freqTo: 1046.5,
      dur: 0.16,
      gain: 0.11,
    });
  }

  playHoloDeploy() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 360,
      freqTo: 1240,
      dur: 0.2,
      gain: 0.1,
    });
    this.blip(b, b.now + 0.12, {
      type: 'triangle',
      freq: 1480,
      freqTo: 880,
      dur: 0.16,
      gain: 0.08,
    });
  }

  playBouncePad() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 220,
      freqTo: 880,
      dur: 0.22,
      gain: 0.13,
      glide: 'exp',
    });
  }

  playRobotShort() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.16, gain: 0.18, from: 5000, to: 400});
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 980,
      freqTo: 120,
      dur: 0.22,
      gain: 0.12,
    });
    this.blip(b, b.now + 0.12, {
      type: 'square',
      freq: 640,
      freqTo: 90,
      dur: 0.18,
      gain: 0.1,
    });
  }

  playMagnetPull() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 300,
      freqTo: 1380,
      dur: 0.22,
      gain: 0.12,
      glide: 'exp',
    });
    this.blip(b, b.now + 0.16, {
      type: 'triangle',
      freq: 1046.5,
      freqTo: 1567.98,
      dur: 0.12,
      gain: 0.1,
    });
  }

  playGossipChatter() {
    const b = this.begin();
    if (!b) return;
    const notes = [660, 880, 740, 988, 1175];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.055, {
        type: 'triangle',
        freq: f,
        dur: 0.09,
        gain: 0.09,
      });
    });
  }

  playMeowChime() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 780,
      freqTo: 1220,
      dur: 0.14,
      gain: 0.1,
    });
    this.blip(b, b.now + 0.12, {
      type: 'sine',
      freq: 1220,
      freqTo: 860,
      dur: 0.16,
      gain: 0.09,
    });
  }

  playMegaphoneLove() {
    const b = this.begin();
    if (!b) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.05, {
        type: 'sawtooth',
        freq: f,
        freqTo: f * 1.06,
        dur: 0.18,
        gain: 0.09,
      });
    });
  }

  playDroneDrop() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 980,
      freqTo: 420,
      dur: 0.24,
      gain: 0.09,
    });
    this.blip(b, b.now + 0.22, {
      type: 'triangle',
      freq: 660,
      freqTo: 1320,
      dur: 0.16,
      gain: 0.1,
    });
  }

  playSecretSwitch() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'square',
      freq: 440,
      freqTo: 880,
      dur: 0.1,
      gain: 0.09,
    });
    this.blip(b, b.now + 0.1, {
      type: 'triangle',
      freq: 659.25,
      freqTo: 1318.5,
      dur: 0.18,
      gain: 0.1,
    });
  }

  playChickenCluck() {
    const b = this.begin();
    if (!b) return;
    for (let i = 0; i < 3; i++) {
      const at = b.now + i * 0.08;
      this.blip(b, at, {
        type: 'sawtooth',
        freq: 680 + i * 160,
        freqTo: 1240 + i * 140,
        dur: 0.06,
        gain: 0.1,
      });
    }
  }

  playSpringHop() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 210,
      freqTo: 980,
      dur: 0.24,
      gain: 0.14,
      glide: 'exp',
    });
    this.blip(b, b.now + 0.08, {
      type: 'triangle',
      freq: 440,
      freqTo: 1320,
      dur: 0.16,
      gain: 0.09,
    });
  }

  playCloakShimmer() {
    const b = this.begin();
    if (!b) return;
    const notes = [880, 1174.66, 1567.98, 2093];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.045, {
        type: 'sine',
        freq: f,
        dur: 0.18,
        gain: 0.07,
      });
    });
  }

  playPepperSneeze() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.22, gain: 0.22, from: 4800, to: 700});
    this.blip(b, b.now + 0.05, {
      type: 'sawtooth',
      freq: 760,
      freqTo: 240,
      dur: 0.16,
      gain: 0.1,
    });
  }

  playPianoChord() {
    const b = this.begin();
    if (!b) return;
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.04, {
        type: 'triangle',
        freq: f,
        dur: 0.45,
        gain: 0.08,
      });
    });
  }

  playHorseNeigh() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 620,
      freqTo: 980,
      dur: 0.14,
      gain: 0.09,
    });
    this.blip(b, b.now + 0.14, {
      type: 'sawtooth',
      freq: 920,
      freqTo: 340,
      dur: 0.24,
      gain: 0.09,
    });
  }

  playRubberChickenSqueak() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 520,
      freqTo: 1580,
      dur: 0.14,
      gain: 0.12,
    });
    this.blip(b, b.now + 0.13, {
      type: 'sawtooth',
      freq: 1480,
      freqTo: 380,
      dur: 0.28,
      gain: 0.13,
    });
  }

  playBubblePop() {
    const b = this.begin();
    if (!b) return;
    const freqs = [480, 720, 960, 1280];
    freqs.forEach((f, i) => {
      this.blip(b, b.now + i * 0.05, {
        type: 'sine',
        freq: f,
        freqTo: f * 1.4,
        dur: 0.08,
        gain: 0.08,
      });
    });
  }

  playSoftWhistle() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 1450,
      freqTo: 1920,
      dur: 0.16,
      gain: 0.09,
    });
    this.blip(b, b.now + 0.17, {
      type: 'sine',
      freq: 1850,
      freqTo: 1320,
      dur: 0.18,
      gain: 0.08,
    });
  }

  playDodgeWhoosh() {
    const b = this.begin();
    if (!b) return;
    this.noiseBurst(b, b.now, {dur: 0.18, gain: 0.14, from: 2600, to: 320});
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 360,
      freqTo: 180,
      dur: 0.14,
      gain: 0.09,
    });
  }

  playHackerBeep() {
    const b = this.begin();
    if (!b) return;
    const notes = [880, 1320, 660, 1760, 2200];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.04, {
        type: 'square',
        freq: f,
        dur: 0.05,
        gain: 0.07,
      });
    });
  }

  playAnimalChirp() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 920,
      freqTo: 1580,
      dur: 0.1,
      gain: 0.09,
    });
    this.blip(b, b.now + 0.1, {
      type: 'sine',
      freq: 1420,
      freqTo: 1860,
      dur: 0.12,
      gain: 0.09,
    });
  }

  playTvJingle() {
    const b = this.begin();
    if (!b) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.055, {
        type: 'triangle',
        freq: f,
        dur: 0.16,
        gain: 0.1,
      });
    });
  }

  playWhoopeeFart() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 145,
      freqTo: 62,
      dur: 0.32,
      gain: 0.15,
    });
    this.blip(b, b.now + 0.14, {
      type: 'square',
      freq: 110,
      freqTo: 54,
      dur: 0.22,
      gain: 0.1,
    });
  }

  playConfettiPop() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'triangle',
      freq: 380,
      freqTo: 1650,
      dur: 0.14,
      gain: 0.14,
    });
    [880, 1175, 1568].forEach((f, i) => {
      this.blip(b, b.now + 0.05 + i * 0.04, {
        type: 'sine',
        freq: f,
        dur: 0.12,
        gain: 0.08,
      });
    });
  }

  playGrappleZip() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 420,
      freqTo: 1840,
      dur: 0.22,
      gain: 0.1,
    });
  }

  playShieldPing() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 1200,
      freqTo: 1960,
      dur: 0.2,
      gain: 0.11,
    });
    this.blip(b, b.now + 0.08, {
      type: 'triangle',
      freq: 1600,
      freqTo: 2400,
      dur: 0.18,
      gain: 0.08,
    });
  }

  /** #725 + Dopamine Polish #1: Escalating Pentatonic Harmonic Combo Chime */
  playComboChime(comboCount: number) {
    const b = this.begin();
    if (!b) return;
    const scale = [
      523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98,
    ];
    const idx = Math.min(scale.length - 1, Math.max(0, comboCount - 1));
    const root = scale[idx];
    this.blip(b, b.now, {
      type: 'triangle',
      freq: root,
      freqTo: root * 1.06,
      dur: 0.16,
      gain: 0.11,
    });
    // Add bright harmonic 5th shimmer from 3+ combo upward for unmistakable dopamine climb!
    if (comboCount >= 3) {
      this.blip(b, b.now + 0.045, {
        type: 'sine',
        freq: root * 1.5,
        dur: 0.18,
        gain: 0.075,
      });
    }
    if (comboCount >= 5) {
      this.blip(b, b.now + 0.085, {
        type: 'sine',
        freq: root * 2.0,
        dur: 0.22,
        gain: 0.07,
      });
    }
  }

  /** #745 3D Stereo-Panned Guard Alert Ping */
  playSpatialAlert(pan: number) {
    const b = this.begin();
    if (!b) return;
    const clampedPan = Math.max(-0.95, Math.min(0.95, pan));
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 620,
      freqTo: 980,
      dur: 0.12,
      gain: 0.1,
      pan: clampedPan,
    });
    this.blip(b, b.now + 0.11, {
      type: 'square',
      freq: 980,
      freqTo: 720,
      dur: 0.1,
      gain: 0.08,
      pan: clampedPan,
    });
  }

  /**
   * Idea #10 — Dual-Formant Vocal Synthesizer (`F1` + `F2` vowel resonators)
   * Generates comedic, expressive character voice barks with zero external MP3s!
   */
  private formantSyllable(
    b: Beat,
    at: number,
    o: {
      pitchStart: number;
      pitchEnd: number;
      dur: number;
      f1: number;
      f2: number;
      gain?: number;
      pan?: number;
    },
  ) {
    const {ctx, out} = b;
    const startAt = Math.max(0, at);
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(Math.max(55, o.pitchStart), startAt);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(55, o.pitchEnd),
      startAt + o.dur,
    );

    const filt1 = ctx.createBiquadFilter();
    filt1.type = 'bandpass';
    filt1.frequency.setValueAtTime(o.f1, startAt);
    filt1.Q.setValueAtTime(5.2, startAt);

    const filt2 = ctx.createBiquadFilter();
    filt2.type = 'bandpass';
    filt2.frequency.setValueAtTime(o.f2, startAt);
    filt2.Q.setValueAtTime(6.8, startAt);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const env = ctx.createGain();
    const pk = o.gain ?? 0.22;
    g1.gain.setValueAtTime(0.75, startAt);
    g2.gain.setValueAtTime(0.45, startAt);
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.linearRampToValueAtTime(pk, startAt + Math.min(0.02, o.dur * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + o.dur);

    osc.connect(filt1);
    osc.connect(filt2);
    filt1.connect(g1);
    filt2.connect(g2);
    g1.connect(env);
    g2.connect(env);

    if (
      this.stereoPanEnabled &&
      o.pan !== undefined &&
      Number.isFinite(o.pan) &&
      typeof ctx.createStereoPanner === 'function'
    ) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, o.pan)), startAt);
      env.connect(panner);
      panner.connect(out);
    } else {
      env.connect(out);
    }
    osc.start(startAt);
    osc.stop(startAt + o.dur + 0.02);
  }

  /** Idea #10: Comedic Character Formant Voice Barks (Guard "Hey!", "Huh?", Director "Ohoho!", Romance "Kyaa♡", Player "Oof!", Salute "Sir!") */
  playVoiceBark(
    kind:
      | 'guard_hey'
      | 'guard_huh'
      | 'director_ohoho'
      | 'romance_kya'
      | 'player_oof'
      | 'salute_sir'
      | 'boss_grr',
    pan?: number,
  ) {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.04);
    if (kind === 'guard_hey') {
      // Punchy baritone "Oi! / Hey!" (vowel /o/ -> /i/)
      this.formantSyllable(b, b.now, {
        pitchStart: 165 * v,
        pitchEnd: 215 * v,
        dur: 0.095,
        f1: 520,
        f2: 1100,
        gain: 0.28,
        pan,
      });
      this.formantSyllable(b, b.now + 0.085, {
        pitchStart: 215 * v,
        pitchEnd: 155 * v,
        dur: 0.12,
        f1: 420,
        f2: 2050,
        gain: 0.25,
        pan,
      });
    } else if (kind === 'guard_huh') {
      // Curious rising "Nani? / Huh?"
      this.formantSyllable(b, b.now, {
        pitchStart: 145 * v,
        pitchEnd: 235 * v,
        dur: 0.16,
        f1: 680,
        f2: 1320,
        gain: 0.22,
        pan,
      });
    } else if (kind === 'director_ohoho') {
      // Noble soprano "O-ho-ho!" 3-laugh cascade!
      [0, 0.11, 0.22].forEach((off, idx) => {
        this.formantSyllable(b, b.now + off, {
          pitchStart: (380 - idx * 24) * v,
          pitchEnd: (320 - idx * 20) * v,
          dur: 0.095,
          f1: 540,
          f2: 1050,
          gain: 0.24,
          pan,
        });
      });
    } else if (kind === 'romance_kya') {
      // Bright anime gasp "Kyaa♡"
      this.formantSyllable(b, b.now, {
        pitchStart: 390 * v,
        pitchEnd: 560 * v,
        dur: 0.18,
        f1: 760,
        f2: 2250,
        gain: 0.22,
        pan,
      });
    } else if (kind === 'player_oof') {
      // Crisp hit-react grunt "Ugh! / Oof!"
      this.formantSyllable(b, b.now, {
        pitchStart: 210 * v,
        pitchEnd: 118 * v,
        dur: 0.14,
        f1: 460,
        f2: 980,
        gain: 0.26,
        pan,
      });
    } else if (kind === 'salute_sir') {
      // Crisp military snap "Ha! / Sir!"
      this.formantSyllable(b, b.now, {
        pitchStart: 195 * v,
        pitchEnd: 165 * v,
        dur: 0.11,
        f1: 720,
        f2: 1280,
        gain: 0.26,
        pan,
      });
    } else {
      // Deep boss growl "Grr!"
      this.formantSyllable(b, b.now, {
        pitchStart: 115 * v,
        pitchEnd: 92 * v,
        dur: 0.2,
        f1: 420,
        f2: 920,
        gain: 0.28,
        pan,
      });
    }
  }

  /** Idea #10: Heavy Layered Prison Alert Siren Pulse */
  playHeavySirenPulse() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sawtooth',
      freq: 460,
      freqTo: 780,
      dur: 0.28,
      gain: 0.11,
    });
    this.blip(b, b.now + 0.26, {
      type: 'sawtooth',
      freq: 780,
      freqTo: 420,
      dur: 0.3,
      gain: 0.11,
    });
  }

  /** Wave 1 #3: Prison Midnight Shift-Change Corridor Bell Chime */
  playShiftChime() {
    const b = this.begin();
    if (!b) return;
    const notes = [659.25, 523.25, 587.33, 392.0];
    notes.forEach((f, i) => {
      this.blip(b, b.now + i * 0.16, {
        type: 'triangle',
        freq: f,
        dur: i === 3 ? 0.45 : 0.2,
        gain: 0.11,
      });
      this.blip(b, b.now + i * 0.16, {
        type: 'sine',
        freq: f * 2,
        dur: 0.12,
        gain: 0.04,
      });
    });
  }

  /** Wave 1 #4: Wet Water Puddle Splash */
  playWaterSplash() {
    const b = this.begin();
    if (!b) return;
    const v = this.vary(0.08);
    this.noiseBurst(b, b.now, {
      dur: 0.11,
      gain: 0.09,
      from: 2400 * v,
      to: 480 * v,
    });
    this.blip(b, b.now + 0.015, {
      type: 'sine',
      freq: 360 * v,
      freqTo: 720 * v,
      dur: 0.08,
      gain: 0.06,
    });
  }

  /** #760 Expressive Formant-Enhanced Character Voice Callout */
  playVoiceCallout(mood: 'cheer' | 'shock' | 'love' | 'taunt') {
    if (mood === 'love') {
      this.playVoiceBark('romance_kya');
    } else if (mood === 'shock') {
      this.playVoiceBark('guard_hey');
    } else if (mood === 'taunt') {
      this.playVoiceBark('director_ohoho');
    } else {
      this.playVoiceBark('salute_sir');
    }
  }
}

export const gameAudio = new GameAudio();

export const clamp = (value: number, min: number, max: number): number => {
  return Math.max(min, Math.min(max, value));
};

export const shuffle = <T,>(items: T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const formatTime = (seconds: number): string => {
  const clamped = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(clamped / 60);
  const remaining = clamped % 60;
  return `${minutes}:${remaining.toString().padStart(2, '0')}`;
};

export const prepareCanvas = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void => {
  const scale = window.devicePixelRatio || 1;
  const displayWidth = Math.floor(width * scale);
  const displayHeight = Math.floor(height * scale);

  if (
    ctx.canvas.width !== displayWidth ||
    ctx.canvas.height !== displayHeight
  ) {
    ctx.canvas.width = displayWidth;
    ctx.canvas.height = displayHeight;
  }

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
};

export const createFixedStepper = (stepMs: number, maxSubSteps = 5) => {
  let lastTime = 0;
  let accumulator = 0;

  return (time: number, onStep: (deltaSeconds: number) => void): void => {
    if (lastTime === 0) {
      lastTime = time;
      return;
    }

    const frameMs = Math.min(time - lastTime, stepMs * maxSubSteps);
    lastTime = time;
    accumulator += frameMs;

    let steps = 0;
    while (accumulator >= stepMs && steps < maxSubSteps) {
      onStep(stepMs / 1000);
      accumulator -= stepMs;
      steps += 1;
    }
  };
};

export interface Position {
  x: number;
  y: number;
}

export interface Entity extends Position {
  id: string;
  type: string;
  width: number;
  height: number;
  vx: number;
  vy: number;
  [key: string]: any;
}

export type GamePhase =
  | 'START'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'VICTORY'
  | 'LEVEL_COMPLETE';

export interface GameState {
  status: GamePhase;
  score: number;
  level: number;
  timer?: number;
  moves?: number;
  lives?: number;
  [key: string]: any;
}

export interface MusicTrack {
  name: string;
  url: string;
  description: string;
}

declare global {
  interface Window {
    PlaygroundSDK: any;
  }
}

export interface SpriteConfig {
  url: string;
  frameWidth?: number;
  frameHeight?: number;
  frameCount?: number;
}

export function useAssets(manifest: Record<string, string>) {
  const [assets, setAssets] = useState<Record<string, HTMLImageElement | null>>(
    {},
  );
  const [isReady, setIsReady] = useState(false);
  const manifestStr = JSON.stringify(manifest);

  useEffect(() => {
    const currentManifest = JSON.parse(manifestStr) as Record<string, string>;
    const urls = Object.entries(currentManifest);
    if (urls.length === 0) {
      setIsReady(true);
      return;
    }

    let loadedCount = 0;
    const loadedAssets: Record<string, HTMLImageElement | null> = {};

    urls.forEach(([id, url]) => {
      const img = new Image();
      let retriedWithoutCors = false;
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedAssets[id] = img;
        loadedCount++;
        if (loadedCount === urls.length) {
          setAssets(loadedAssets);
          setIsReady(true);
        }
      };
      img.onerror = () => {
        if (!retriedWithoutCors) {
          retriedWithoutCors = true;
          img.removeAttribute('crossorigin');
          img.src = url;
          return;
        }
        loadedAssets[id] = null;
        loadedCount++;
        if (loadedCount === urls.length) {
          setAssets(loadedAssets);
          setIsReady(true);
        }
      };
      img.src = url;
    });
  }, [manifestStr]);

  return {assets, isReady};
}

export function drawAsset(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackDraw: (ctx: CanvasRenderingContext2D) => void,
) {
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    fallbackDraw(ctx);
  }
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement | null | undefined,
  canvasWidth: number,
  canvasHeight: number,
  fallbackColor = '#222222',
  camX = 0,
  camY = 0,
) {
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    const parallaxFactor = 0.5;
    const bgX = (camX * parallaxFactor) % canvasWidth;
    const bgY = (camY * parallaxFactor) % canvasHeight;
    ctx.drawImage(bgImg, -bgX, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX + canvasWidth, -bgY, canvasWidth, canvasHeight);
    ctx.drawImage(bgImg, -bgX, -bgY + canvasHeight, canvasWidth, canvasHeight);
    ctx.drawImage(
      bgImg,
      -bgX + canvasWidth,
      -bgY + canvasHeight,
      canvasWidth,
      canvasHeight,
    );
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

const MOBILE_MAX_WIDTH_PX = 768;
const MOBILE_LANDSCAPE_MAX_WIDTH_PX = 960;
const MOBILE_LANDSCAPE_MAX_HEIGHT_PX = 540;

function computeIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  const ua =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    );
  const isIpadOs =
    /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const hasTouch =
    (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const touchPhoneLandscape =
    hasTouch &&
    window.innerWidth <= MOBILE_LANDSCAPE_MAX_WIDTH_PX &&
    window.innerHeight <= MOBILE_LANDSCAPE_MAX_HEIGHT_PX;
  const small = window.innerWidth < MOBILE_MAX_WIDTH_PX;
  return ua || isIpadOs || coarsePointer || touchPhoneLandscape || small;
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(computeIsMobile);

  useEffect(() => {
    const update = () => {
      setIsMobile(computeIsMobile());
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;
    mql?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mql?.removeEventListener?.('change', update);
    };
  }, []);

  return isMobile;
}
