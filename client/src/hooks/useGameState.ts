// ============================================================
//  useGameState.ts — Game State Subscription Hook
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react';
import type { GameState, GameAction, RoomInfo } from '@shared/types/game.types';
import { useSocket } from './useSocket';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface UseGameStateReturn {
  gameState: GameState | null;
  roomInfo: RoomInfo | null;
  myPlayerId: string | null;
  connectionStatus: ConnectionStatus;
  error: string | null;
  gameOverData: { winners: string[]; xpData?: Record<string, any> } | null;
  countdown: number | null;
  // Actions
  createRoom: (playerName: string, callback: (room: RoomInfo) => void, mapId?: string, avatarUrl?: string, targetScore?: number, accountId?: string) => void;
  createSolo: (playerName: string, botCount: number, botNames?: string[], callback?: (room: RoomInfo) => void, mapId?: string, avatarUrl?: string, targetScore?: number, accountId?: string) => void;
  setTargetScore: (targetScore: number, callback?: (success: boolean, error?: string) => void) => void;
  joinRoom: (roomId: string, playerName: string, callback: (success: boolean, error?: string, room?: RoomInfo) => void, avatarUrl?: string, accountId?: string) => void;
  leaveRoom: (payload?: { roomId?: string; playerId?: string }) => void;
  afkTimeout: (roomId: string, playerId: string) => void;
  startGame: () => void;
  startCountdown: () => void;
  cancelCountdown: () => void;
  toggleReady: () => void;
  addBot: (botName?: string, personality?: string, callback?: (success: boolean) => void, avatarUrl?: string) => void;
  removeBot: (botId: string, callback?: (success: boolean) => void) => void;
  sendAction: (action: GameAction) => void;
  listRooms: (callback: (rooms: RoomInfo[]) => void) => void;
  clearError: () => void;
}

export function useGameState(myPlayerId: string | null): UseGameStateReturn {
  const socket = useSocket();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null);
  const [gameOverData, setGameOverData] = useState<{ winners: string[]; xpData?: Record<string, any> } | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Track active room session so Socket reconnects / "Not in a room" auto-rejoin cleanly
  const activeSessionRef = useRef<{
    roomId: string;
    playerName: string;
    avatarUrl?: string;
    accountId?: string;
  } | null>(null);
  const isRejoiningRef = useRef<boolean>(false);

  const resetToLobby = useCallback((): void => {
    activeSessionRef.current = null;
    setGameState(null);
    setRoomInfo(null);
    setGameOverData(null);
    setCountdown(null);
    setError(null);
  }, []);

  const attemptRejoin = useCallback(
    (resetOnFail: boolean): void => {
      const session = activeSessionRef.current;
      if (!session) {
        if (resetOnFail) resetToLobby();
        return;
      }
      if (isRejoiningRef.current) return;
      isRejoiningRef.current = true;

      socket.emit(
        'room:join',
        {
          roomId: session.roomId,
          playerName: session.playerName,
          avatarUrl: session.avatarUrl,
          accountId: session.accountId,
        } as any,
        (result) => {
          isRejoiningRef.current = false;
          if (result.success && result.room) {
            setRoomInfo(result.room);
            setError((prev) => (prev === 'Not in a room' || prev === 'Room not found' ? null : prev));
          } else if (resetOnFail) {
            resetToLobby();
          }
        },
      );
    },
    [socket, resetToLobby],
  );

  useEffect(() => {
    const onConnect = (): void => {
      setConnectionStatus('connected');
      // Silently re-bind new socket.id into active room after mobile tab switch / network blip
      if (activeSessionRef.current) {
        attemptRejoin(false);
      }
    };
    const onDisconnect = (): void => setConnectionStatus('disconnected');
    const onConnectError = (): void => setConnectionStatus('error');

    const onCountdown = ({ seconds }: { seconds: number }): void => setCountdown(seconds);
    const onCountdownCancel = (): void => setCountdown(null);
    const onStateUpdate = (state: GameState): void => {
      setGameState(state);
      setCountdown(null);
      setError((prev) => (prev === 'Not in a room' || prev === 'Room not found' ? null : prev));
    };
    const onRoomUpdated = (room: RoomInfo): void => setRoomInfo(room);
    const onGameError = ({ message }: { message: string }): void => {
      if (message === 'Not in a room' || message === 'Room not found') {
        // Attempt silent recovery; if room truly vanished (e.g. expired), return cleanly to Lobby
        attemptRejoin(true);
        return;
      }
      setError(message);
    };
    const onGameOver = (payload: { winners: string[]; xpData?: Record<string, any> }): void => {
      activeSessionRef.current = null;
      setGameOverData(payload);
    };
    const onPlayerKickedAfk = (): void => {
      resetToLobby();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('room:countdown', onCountdown);
    socket.on('room:countdownCancel', onCountdownCancel);
    socket.on('game:stateUpdate', onStateUpdate);
    socket.on('room:updated', onRoomUpdated);
    socket.on('game:error', onGameError);
    socket.on('game:over', onGameOver);
    socket.on('player:kickedAfk', onPlayerKickedAfk);

    if (socket.connected) setConnectionStatus('connected');

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('room:countdown', onCountdown);
      socket.off('room:countdownCancel', onCountdownCancel);
      socket.off('game:stateUpdate', onStateUpdate);
      socket.off('room:updated', onRoomUpdated);
      socket.off('game:error', onGameError);
      socket.off('game:over', onGameOver);
      socket.off('player:kickedAfk', onPlayerKickedAfk);
    };
  }, [socket, attemptRejoin, resetToLobby]);

  const createRoom = useCallback(
    (playerName: string, callback: (room: RoomInfo) => void, mapId?: string, avatarUrl?: string, targetScore?: number, accountId?: string) => {
      socket.emit('room:create', { playerName, mapId, avatarUrl, targetScore, accountId } as any, (room) => {
        activeSessionRef.current = { roomId: room.roomId, playerName, avatarUrl, accountId };
        setRoomInfo(room);
        callback(room);
      });
    },
    [socket],
  );

  const createSolo = useCallback(
    (
      playerName: string,
      botCount: number,
      botNames?: string[],
      callback?: (room: RoomInfo) => void,
      mapId?: string,
      avatarUrl?: string,
      targetScore?: number,
      accountId?: string,
    ) => {
      socket.emit('room:createSolo', { playerName, botCount, botNames, mapId, avatarUrl, targetScore, accountId } as any, (result) => {
        if (result.success && result.room) {
          activeSessionRef.current = { roomId: result.room.roomId, playerName, avatarUrl, accountId };
          setRoomInfo(result.room);
          callback?.(result.room);
        } else {
          setError(result.error ?? 'Failed to start solo game');
        }
      });
    },
    [socket],
  );

  const setTargetScore = useCallback(
    (targetScore: number, callback?: (success: boolean, error?: string) => void) => {
      socket.emit('room:setTargetScore', { targetScore }, (result) => {
        if (result.success && result.room) {
          setRoomInfo(result.room);
          callback?.(true);
        } else {
          setError(result.error ?? 'Failed to set target score');
          callback?.(false, result.error);
        }
      });
    },
    [socket],
  );

  const joinRoom = useCallback(
    (
      roomId: string,
      playerName: string,
      callback: (success: boolean, error?: string, room?: RoomInfo) => void,
      avatarUrl?: string,
      accountId?: string,
    ) => {
      socket.emit('room:join', { roomId, playerName, avatarUrl, accountId } as any, (result) => {
        if (result.success && result.room) {
          activeSessionRef.current = { roomId: result.room.roomId, playerName, avatarUrl, accountId };
          setRoomInfo(result.room);
          callback(true, undefined, result.room);
        } else {
          callback(false, result.error);
        }
      });
    },
    [socket],
  );

  const leaveRoom = useCallback(
    (payload?: { roomId?: string; playerId?: string }) => {
      activeSessionRef.current = null;
      socket.emit('room:leave', payload);
      setGameState(null);
      setRoomInfo(null);
      setCountdown(null);
      setError(null);
    },
    [socket],
  );

  const afkTimeout = useCallback(
    (roomId: string, playerId: string) => {
      activeSessionRef.current = null;
      socket.emit('room:afkTimeout', { roomId, playerId });
      setGameState(null);
      setRoomInfo(null);
      setError(null);
    },
    [socket],
  );

  const startGame = useCallback(() => {
    socket.emit('game:start');
  }, [socket]);

  const startCountdown = useCallback(() => {
    socket.emit('game:startCountdown');
  }, [socket]);

  const cancelCountdown = useCallback(() => {
    socket.emit('game:cancelCountdown');
  }, [socket]);

  const toggleReady = useCallback(() => {
    socket.emit('room:toggleReady', (result) => {
      if (result && !result.success && result.error) {
        setError(result.error);
      }
    });
  }, [socket]);

  const addBot = useCallback(
    (botName?: string, personality?: string, callback?: (success: boolean) => void, avatarUrl?: string) => {
      socket.emit('room:addBot', { botName, personality, avatarUrl }, (result) => {
        if (result.success && result.room) {
          setRoomInfo(result.room);
          callback?.(true);
        } else {
          setError(result.error ?? 'Failed to add bot');
          callback?.(false);
        }
      });
    },
    [socket],
  );

  const removeBot = useCallback(
    (botId: string, callback?: (success: boolean) => void) => {
      socket.emit('room:removeBot', { botId }, (result) => {
        if (result.success && result.room) {
          setRoomInfo(result.room);
          callback?.(true);
        } else {
          setError(result.error ?? 'Failed to remove bot');
          callback?.(false);
        }
      });
    },
    [socket],
  );

  const sendAction = useCallback(
    (action: GameAction) => {
      setError(null);
      socket.emit('game:action', action);
    },
    [socket],
  );

  const listRooms = useCallback(
    (callback: (rooms: RoomInfo[]) => void) => {
      socket.emit('room:listAll', callback);
    },
    [socket],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    gameState,
    roomInfo,
    myPlayerId,
    connectionStatus,
    error,
    gameOverData,
    createRoom,
    createSolo,
    setTargetScore,
    joinRoom,
    leaveRoom,
    afkTimeout,
    countdown,
    startGame,
    startCountdown,
    cancelCountdown,
    toggleReady,
    addBot,
    removeBot,
    sendAction,
    listRooms,
    clearError,
  };
}
