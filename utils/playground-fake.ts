// tslint:disable
/* eslint-disable */

function getRequestedPlayersCount(): number {
  const requested = Number(
    new URLSearchParams(window.location.search).get('players') ?? '1',
  );
  return Number.isInteger(requested) && requested > 0 ? requested : 1;
}

export class FakePlaygroundSDK {
  private isInitialized = false;
  private onGameEvent: ((event: any) => void) | null = null;
  private onPlayerPresence: ((presence: any) => void) | null = null;
  private onLobbyStatus: ((status: any) => void) | null = null;
  private onError: ((error: any) => void) | null = null;

  private lobbyId = 'fake-lobby-123';
  private gameId = 'fake-game-456';
  private myPlayerId = 'player-1';
  private isHost = true;
  private players: any[] = [];
  private channel!: BroadcastChannel;
  private joinIntervalId: any = null;
  private playersCount = 1;

  constructor() {
    const injectedPlayerId = (window as any).__PLAYER_ID__;
    if (injectedPlayerId) {
      this.myPlayerId = injectedPlayerId;
      this.isHost = injectedPlayerId === 'player-1';
      this.channel = new BroadcastChannel(`playground-lobby-${this.lobbyId}`);
      this.channel.onmessage = (event) =>
        this._handleChannelMessage(event.data);
    }
  }

  async init(
    onGameEvent: (event: any) => void,
    onPlayerPresence: (presence: any) => void,
    onLobbyStatus?: (status: any) => void,
    onError?: (error: any) => void,
  ): Promise<void> {
    if (this.isInitialized) {
      throw new Error('SDK is already initialized.');
    }
    const injectedPlayerId = (window as any).__PLAYER_ID__;
    if (!injectedPlayerId && this._isSplitScreenEnabled()) {
      return new Promise(() => {});
    }

    this.onGameEvent = onGameEvent;
    this.onPlayerPresence = onPlayerPresence;
    if (onLobbyStatus) this.onLobbyStatus = onLobbyStatus;
    if (onError) this.onError = onError;
    this.isInitialized = true;
    this.playersCount = (window as any).__PLAYERS_COUNT__ || 1;
    window.parent.postMessage({type: 'PREVIEW_READY'}, '*');

    if (this.isHost) {
      this.players = [
        this._createPlayer('player-1', 'Player 1 (Host)', true, true),
      ];
      for (const p of this.players) {
        this._triggerPresence('JOIN', p);
      }
    }
  }

  createLobby(callback: (lobbyInfo: any) => void): void {
    const lobbyInfo = this._getLobbyInfo('WAITING_FOR_PLAYERS');
    setTimeout(() => callback(lobbyInfo), 100);
  }

  getLobby(arg1: any, arg2?: any): void {
    const callback = typeof arg1 === 'function' ? arg1 : arg2;
    const lobbyInfo = this._getLobbyInfo(
      this.players.length >= 2 ? 'GAME_IN_PROGRESS' : 'WAITING_FOR_PLAYERS',
    );
    if (typeof callback === 'function') {
      setTimeout(() => callback(lobbyInfo), 100);
    }
  }

  updatePlayerPresence(arg1: any, arg2?: any, arg3?: any): void {
    let callback: ((success: boolean) => void) | undefined;
    if (typeof arg1 === 'string') {
      if (typeof arg2 === 'function') callback = arg2;
      else if (typeof arg3 === 'function') callback = arg3;
    } else if (typeof arg1 === 'function') {
      callback = arg1;
    }
    if (typeof callback === 'function') {
      setTimeout(() => callback!(true), 100);
    }
  }

  startGame(): void {
    this._broadcast({type: 'START_GAME', lobbyId: this.lobbyId});
    this._triggerLobbyStatus('GAME_IN_PROGRESS');
  }

  sendGameEvent(eventData: any): void {
    this._broadcast({
      type: 'GAME_EVENT',
      event: eventData,
      from: this.myPlayerId,
    });
  }

  scoreUpdated(scoreData: any): void {
    const me = this.players.find((p) => p.playerId === this.myPlayerId);
    if (me) me.score = scoreData.value || 0;
    this._broadcast({
      type: 'SCORE_UPDATED',
      playerId: this.myPlayerId,
      scoreData,
    });
  }

  levelComplete(level: number | string, options?: {isFinal?: boolean}): void {
    this._broadcast({type: 'LEVEL_COMPLETE', level, options});
  }

  gameOver(lobbyId?: string): void {
    this._broadcast({type: 'GAME_OVER', lobbyId});
    this._triggerLobbyStatus('GAME_ENDED');
  }

  pauseStateChanged(isPaused: boolean): void {
    this._broadcast({type: 'PAUSE_STATE_CHANGED', isPaused});
  }

  showLeaderboard(): void {}

  private _isSplitScreenEnabled(): boolean {
    if ((window as any).__PLAYGROUND_MULTIPLAYER__ === true) return true;
    return getRequestedPlayersCount() > 1;
  }

  private _createPlayer(
    id: string,
    name: string,
    isCurrent: boolean,
    isHost: boolean,
    score = 0,
  ) {
    return {
      playerId: id,
      displayName: name,
      avatarUrl: '',
      isCurrentPlayer: isCurrent,
      isHost,
      score,
    };
  }

  private _getLobbyInfo(state: string) {
    const mappedPlayers = this.players.map((p) => ({
      ...p,
      isCurrentPlayer: p.playerId === this.myPlayerId,
    }));
    return {
      lobbyId: this.lobbyId,
      gameId: this.gameId,
      minPlayers: this.playersCount,
      maxPlayers: this.playersCount,
      state,
      status: state,
      players: mappedPlayers,
    };
  }

  private _broadcast(data: any) {
    if (this.channel) this.channel.postMessage(data);
  }

  private _handleChannelMessage(data: any) {
    if (!data || !data.type) return;
    if (data.type === 'GAME_EVENT' && data.from !== this.myPlayerId) {
      this.onGameEvent?.(data.event);
    }
  }

  private _triggerPresence(action: 'JOIN' | 'LEAVE', player: any) {
    this.onPlayerPresence?.({
      action,
      status: 'SUCCESS',
      player: {...player, isCurrentPlayer: player.playerId === this.myPlayerId},
    });
  }

  private _triggerLobbyStatus(status: string) {
    this.onLobbyStatus?.({status, lobbyId: this.lobbyId});
  }
}
