// tslint:disable
/* eslint-disable */
import {useCallback, useEffect, useRef, useState} from 'react';

const PLAYGROUND_SDK_METHODS = [
  'createLobby',
  'getLobby',
  'updatePlayerPresence',
  'startGame',
  'sendGameEvent',
  'scoreUpdated',
  'levelComplete',
  'gameOver',
  'showLeaderboard',
  'pauseStateChanged',
] as const;

const MAX_BUFFERED_SDK_CALLS = 200;

declare interface BufferedSdk {
  readonly facade: any;
  attach(realSdk: any): void;
  markUnavailable(): void;
}

function createBufferedSdk(): BufferedSdk {
  let status: 'pending' | 'ready' | 'unavailable' = 'pending';
  let real: any = null;
  const queue: Array<{method: string; args: unknown[]}> = [];
  const invoke = (method: string, args: unknown[]) => {
    try {
      const fn = real?.[method];
      return typeof fn === 'function' ? fn.apply(real, args) : undefined;
    } catch {
      return undefined;
    }
  };
  const facade: any = {init: () => Promise.resolve()};
  for (const method of PLAYGROUND_SDK_METHODS) {
    facade[method] = (...args: unknown[]) => {
      if (status === 'ready') return invoke(method, args);
      if (status !== 'pending') return undefined;
      if (queue.length >= MAX_BUFFERED_SDK_CALLS) {
        const oldestScore = queue.findIndex((c) => c.method === 'scoreUpdated');
        if (oldestScore === -1) return undefined;
        queue.splice(oldestScore, 1);
      }
      queue.push({method, args});
      return undefined;
    };
  }
  return {
    facade,
    attach(realSdk: any) {
      if (status !== 'pending') return;
      real = realSdk;
      status = 'ready';
      for (const call of queue.splice(0)) invoke(call.method, call.args);
    },
    markUnavailable() {
      if (status !== 'pending') return;
      status = 'unavailable';
      queue.length = 0;
    },
  };
}

export function getPlaygroundLocale(): string {
  return typeof navigator !== 'undefined' ? navigator.language || 'ja' : 'ja';
}

export function syncDocumentLocaleDirection(): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  if (!document.documentElement.dir) document.documentElement.dir = 'ltr';
}

export function usePlayground(options?: {enabled?: boolean}) {
  const enabled = options?.enabled ?? true;
  const [isReady, setIsReady] = useState(false);
  const [bufferedSdk] = useState(createBufferedSdk);
  const initStartedRef = useRef(false);
  const onGameEventRef = useRef<((event: any) => void) | null>(null);
  const onPresenceEventRef = useRef<((presence: any) => void) | null>(null);
  const onLobbyStatusRef = useRef<((status: any) => void) | null>(null);

  useEffect(() => {
    syncDocumentLocaleDirection();
  }, []);

  useEffect(() => {
    if (!enabled || initStartedRef.current) return;
    initStartedRef.current = true;

    const loadScript = () =>
      new Promise<void>((resolve, reject) => {
        if ((window as any).PlaygroundSDK) {
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src =
          'https://www.gstatic.com/play/games/playground/sdk/v1/playground.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('SDK script load failed'));
        document.head.appendChild(script);
      });

    const initSDK = async () => {
      try {
        const isSandboxPreview =
          window.location.hostname === 'test.com' ||
          (window as any).__PLAYGROUND_PREVIEW__ === true;
        if (isSandboxPreview) {
          const module = await import('./playground-fake');
          (window as any).PlaygroundSDK = module.FakePlaygroundSDK;
        } else {
          await loadScript();
        }
        if ((window as any).PlaygroundSDK) {
          const realSdk = new (window as any).PlaygroundSDK();
          await realSdk.init(
            (event: any) => onGameEventRef.current?.(event),
            (presence: any) => onPresenceEventRef.current?.(presence),
            (status: any) => onLobbyStatusRef.current?.(status),
          );
          bufferedSdk.attach(realSdk);
          setIsReady(true);
        } else {
          bufferedSdk.markUnavailable();
        }
      } catch {
        bufferedSdk.markUnavailable();
      }
    };
    initSDK();
  }, [enabled, bufferedSdk]);

  return {
    sdk: bufferedSdk.facade,
    isReady,
    locale: getPlaygroundLocale(),
    onGameEventRef,
    onPresenceEventRef,
    onLobbyStatusRef,
  };
}

export declare interface HostPlaygroundBootState {
  readonly unlockedLevel?: unknown;
  readonly score?: unknown;
  readonly autoStart?: unknown;
}

declare interface PlaygroundBootWindow extends Window {
  readonly __PLAYGROUND_BOOT_STATE__?: HostPlaygroundBootState;
}

export interface PlaygroundBootState {
  readonly level: number;
  readonly score: number;
  readonly autoStart: boolean;
  readonly persistenceEnabled: boolean;
}

export function getPlaygroundBootState(): PlaygroundBootState {
  const rawState =
    typeof window !== 'undefined'
      ? (window as PlaygroundBootWindow).__PLAYGROUND_BOOT_STATE__
      : undefined;
  if (rawState && typeof rawState === 'object') {
    const rawLevel = rawState.unlockedLevel;
    const rawScore = rawState.score;
    const level =
      typeof rawLevel === 'number' && Number.isFinite(rawLevel)
        ? Math.max(1, Math.floor(rawLevel))
        : 1;
    const score =
      typeof rawScore === 'number' && Number.isFinite(rawScore)
        ? Math.max(0, Math.floor(rawScore))
        : 0;
    return {
      level,
      score,
      autoStart: rawState.autoStart === true,
      persistenceEnabled: true,
    };
  }
  return {level: 1, score: 0, autoStart: false, persistenceEnabled: false};
}

export interface UsePlaygroundResumeOptions {
  isReady?: boolean;
  assetsReady?: boolean;
  onAutoStart?: () => void;
  autoStartTimeoutMs?: number;
}

export interface PlaygroundResumeState {
  readonly initialLevel: number;
  readonly initialScore: number;
  readonly persistenceEnabled: boolean;
  readonly autoStartPending: boolean;
}

export function usePlaygroundResume(
  options?: UsePlaygroundResumeOptions,
): PlaygroundResumeState {
  const [bootState] = useState(getPlaygroundBootState);
  const [autoStartPending, setAutoStartPending] = useState(bootState.autoStart);
  const hasTriggeredAutoStartRef = useRef(false);

  const isReady = options?.isReady ?? false;
  const assetsReady = options?.assetsReady ?? true;
  const onAutoStartRef = useRef(options?.onAutoStart);
  onAutoStartRef.current = options?.onAutoStart;
  const timeoutMs = options?.autoStartTimeoutMs ?? 5000;

  useEffect(() => {
    if (!autoStartPending || !assetsReady) return;
    if (isReady && !hasTriggeredAutoStartRef.current) {
      hasTriggeredAutoStartRef.current = true;
      setAutoStartPending(false);
      onAutoStartRef.current?.();
      return;
    }
    const timeoutId = window.setTimeout(() => setAutoStartPending(false), timeoutMs);
    return () => window.clearTimeout(timeoutId);
  }, [autoStartPending, assetsReady, isReady, timeoutMs]);

  return {
    initialLevel: bootState.level,
    initialScore: bootState.score,
    persistenceEnabled: bootState.persistenceEnabled,
    autoStartPending,
  };
}

export interface BaseGameState {
  status: string;
  score: number;
  level?: number | string;
}

export function usePlaygroundGameLifecycle(gameState: BaseGameState, sdk?: any) {
  const defaultHook = usePlayground({enabled: sdk === undefined});
  const activeSdk = sdk ?? defaultHook.sdk;
  const hasCalledGameOver = useRef(false);
  const hasCalledLevelComplete = useRef(false);
  const lastScoreRef = useRef(gameState.score);
  const lastPlayingLevelRef = useRef<number | string | undefined>(undefined);
  const lastIsPausedRef = useRef(false);

  lastScoreRef.current = gameState.score;

  useEffect(() => {
    if ((gameState.status || '').toUpperCase() === 'PLAYING') {
      lastPlayingLevelRef.current = gameState.level ?? 1;
    }
  }, [gameState.status, gameState.level]);

  useEffect(() => {
    if (!activeSdk) return;
    const status = (gameState.status || '').toUpperCase();
    const isGameOver = status === 'GAME_OVER' || status === 'DEFEAT' || status === 'LOST';
    const isLevelComplete = status === 'VICTORY' || status === 'WIN' || status === 'LEVEL_COMPLETE';
    const currentLevel = gameState.level ?? 1;
    const terminalLevel = lastPlayingLevelRef.current ?? currentLevel;

    const isPaused = status === 'PAUSED' || status === 'PAUSE';
    if (lastIsPausedRef.current !== isPaused) {
      activeSdk.pauseStateChanged?.(isPaused);
      lastIsPausedRef.current = isPaused;
    }

    if (status === 'PLAYING') {
      activeSdk.scoreUpdated({value: gameState.score, level: String(currentLevel)});
      hasCalledGameOver.current = false;
      hasCalledLevelComplete.current = false;
    } else if (isGameOver && !hasCalledGameOver.current) {
      activeSdk.scoreUpdated({value: gameState.score, level: String(terminalLevel)});
      activeSdk.gameOver();
      hasCalledGameOver.current = true;
    } else if (isLevelComplete && !hasCalledLevelComplete.current) {
      activeSdk.scoreUpdated({value: gameState.score, level: String(terminalLevel)});
      const isFinal = status === 'VICTORY' || status === 'WIN';
      if (isFinal) activeSdk.levelComplete(terminalLevel, {isFinal: true});
      else activeSdk.levelComplete(terminalLevel);
      hasCalledLevelComplete.current = true;
    }
  }, [gameState.score, gameState.status, gameState.level, activeSdk]);
}

let nextMessageId = 0;

export function useRpc<RequestType, ResponseType>(
  rpcName: string,
): [(payload: RequestType) => Promise<ResponseType>, boolean] {
  const [isLoading, setIsLoading] = useState(false);
  const pendingCalls = useRef<
    Map<string, {resolve: (value: any) => void; reject: (err: Error) => void}>
  >(new Map()).current;

  useEffect(() => {
    const handleResponse = (event: MessageEvent<any>) => {
      const response = event.data;
      if (!response || typeof response.messageId !== 'string') return;
      const callbacks = pendingCalls.get(response.messageId);
      if (!callbacks) return;
      pendingCalls.delete(response.messageId);
      if (response.success) callbacks.resolve(response.payload);
      else callbacks.reject(new Error(response.error ?? 'Unknown RPC error'));
    };
    window.addEventListener('message', handleResponse);
    return () => window.removeEventListener('message', handleResponse);
  }, [pendingCalls]);

  const callRpc = useCallback(
    (payload: RequestType): Promise<ResponseType> => {
      setIsLoading(true);
      const promise = new Promise<ResponseType>((resolve, reject) => {
        const messageId = `rpc-message-${nextMessageId++}`;
        pendingCalls.set(messageId, {resolve, reject});
        try {
          window.parent.postMessage({type: rpcName, payload, messageId}, '*');
        } catch (err) {
          pendingCalls.delete(messageId);
          throw err;
        }
      });
      return promise.finally(() => setIsLoading(pendingCalls.size > 0));
    },
    [rpcName, pendingCalls],
  );

  return [callRpc, isLoading];
}

export type NumberConfigEntry = {
  value: number;
  type: 'number';
  label: string;
  group: string;
  min?: number;
  max?: number;
  step?: number;
};
export type BooleanConfigEntry = {value: boolean; type: 'boolean'; label: string; group: string};
export type ColorConfigEntry = {value: string; type: 'color'; label: string; group: string};
export type SelectConfigEntry = {
  value: string;
  type: 'select';
  label: string;
  group: string;
  options: string[];
};
export type Vector2ConfigEntry = {
  value: {x: number; y: number};
  type: 'vector2';
  label: string;
  group: string;
};
export type ConfigEntry =
  | NumberConfigEntry
  | BooleanConfigEntry
  | ColorConfigEntry
  | SelectConfigEntry
  | Vector2ConfigEntry;
export type GameConfig = Record<string, ConfigEntry>;
export type ConfigValues<T extends GameConfig> = {[K in keyof T]: T[K]['value']};
