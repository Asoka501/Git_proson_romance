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
  onBackdropClick?: () => void;
}

export function MenuOverlay({
  children,
  tone = 'neutral',
  zIndex = 40,
  autoFocus = true,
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
        <div className="m-auto w-full max-w-md flex flex-col items-center">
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
    this.blip(b, b.now, {type: 'sawtooth', freq: 180, dur: 0.1, gain: 0.22});
    this.blip(b, b.now + 0.1, {
      type: 'sawtooth',
      freq: 90,
      dur: 0.15,
      gain: 0.22,
    });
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

  /** #725 Ascending Musical Scale Combo Chime */
  playComboChime(comboCount: number) {
    const b = this.begin();
    if (!b) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(scale.length - 1, Math.max(0, comboCount - 1));
    this.blip(b, b.now, {
      type: 'triangle',
      freq: scale[idx],
      freqTo: scale[idx] * 1.12,
      dur: 0.14,
      gain: 0.08,
    });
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

  /** #730 Low-Health Subtle Heartbeat Thump */
  playHeartbeatPulse() {
    const b = this.begin();
    if (!b) return;
    this.blip(b, b.now, {
      type: 'sine',
      freq: 78,
      freqTo: 42,
      dur: 0.12,
      gain: 0.14,
    });
    this.blip(b, b.now + 0.18, {
      type: 'sine',
      freq: 68,
      freqTo: 38,
      dur: 0.11,
      gain: 0.11,
    });
  }

  /** #760 Expressive Synth Character Voice Callout Blips */
  playVoiceCallout(mood: 'cheer' | 'shock' | 'love' | 'taunt') {
    const b = this.begin();
    if (!b) return;
    if (mood === 'love') {
      this.blip(b, b.now, {type: 'sine', freq: 640, freqTo: 980, dur: 0.12, gain: 0.1});
      this.blip(b, b.now + 0.12, {type: 'sine', freq: 880, freqTo: 1320, dur: 0.16, gain: 0.1});
    } else if (mood === 'shock') {
      this.blip(b, b.now, {type: 'sawtooth', freq: 920, freqTo: 320, dur: 0.16, gain: 0.11});
    } else if (mood === 'taunt') {
      this.blip(b, b.now, {type: 'triangle', freq: 520, freqTo: 760, dur: 0.09, gain: 0.1});
      this.blip(b, b.now + 0.1, {type: 'triangle', freq: 760, freqTo: 640, dur: 0.11, gain: 0.1});
    } else {
      [587.33, 783.99, 1046.5].forEach((f, i) => {
        this.blip(b, b.now + i * 0.06, {type: 'triangle', freq: f, dur: 0.12, gain: 0.09});
      });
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
