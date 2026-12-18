'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  OnlineGameState,
  Player,
  RoomSettings,
  WordPair,
} from '@/types/game';
import {
  applyRoundScores,
  assignRolesAndWords,
  AVATAR_COLORS,
  buildLastStandSummary,
  buildTurnOrder,
  DEFAULT_SETTINGS,
  generatePlayerId,
  pickNextAvatarColor,
  resolveVoteOutcome,
  selectWordPair,
  validateSettings,
} from '@/lib/gameEngine';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';

export type ConnectionStatus =
  | 'unconfigured'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

interface PresencePayload {
  id: string;
  name: string;
  avatarColor: string;
  joinedAt: number;
}

type GuestAction =
  | { type: 'PEEKED'; playerId: string }
  | { type: 'SUBMIT_CLUE'; playerId: string; clue: string }
  | { type: 'ADVANCE_TURN'; playerId: string }
  | { type: 'CAST_VOTE'; playerId: string; targetId: string }
  | { type: 'LAST_STAND_GUESS'; playerId: string; guess: string };

const IDENTITY_STORAGE_PREFIX = 'imposter-room-identity-';
const PREFERRED_NAME_KEY = 'imposter-preferred-name';

interface StoredIdentity {
  id: string;
  name: string;
  avatarColor: string;
}

function getStoredIdentity(roomCode: string): StoredIdentity | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${IDENTITY_STORAGE_PREFIX}${roomCode}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredIdentity;
    if (parsed?.id && parsed?.name) return parsed;
    return null;
  } catch {
    return null;
  }
}

function saveStoredIdentity(roomCode: string, identity: StoredIdentity): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${IDENTITY_STORAGE_PREFIX}${roomCode}`,
      JSON.stringify(identity)
    );
    window.localStorage.setItem(PREFERRED_NAME_KEY, identity.name);
  } catch {
    // Ignore storage issues
  }
}

export function getPreferredPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PREFERRED_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function createInitialRoomState(
  roomCode: string,
  hostIdentity: StoredIdentity
): OnlineGameState {
  const hostPlayer: Player = {
    id: hostIdentity.id,
    name: hostIdentity.name,
    avatarColor: hostIdentity.avatarColor,
    isHost: true,
    isConnected: true,
    score: 0,
    hasPeeked: false,
  };

  return {
    roomCode,
    roundNumber: 0,
    phase: 'LOBBY',
    settings: DEFAULT_SETTINGS,
    players: [hostPlayer],
    activeWordPair: null,
    turnOrder: [],
    currentTurnIndex: 0,
    phaseStartedAt: null,
    phaseDurationSec: DEFAULT_SETTINGS.roundDurationSec,
    caughtImposterId: null,
    roundSummary: null,
    usedWordIds: [],
    stateVersion: 1,
  };
}

export function useOnlineRoom(roomCode: string, initialHostIntent = false) {
  const normalizedCode = roomCode.toUpperCase();

  const [identity, setIdentity] = useState<StoredIdentity | null>(null);
  const [roomState, setRoomState] = useState<OnlineGameState | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(
    isSupabaseConfigured ? 'connecting' : 'unconfigured'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const roomStateRef = useRef<OnlineGameState | null>(null);
  const identityRef = useRef<StoredIdentity | null>(null);
  const joinedAtRef = useRef<number>(Date.now());
  const [reconnectNonce, setReconnectNonce] = useState(0);

  useEffect(() => {
    roomStateRef.current = roomState;
  }, [roomState]);

  useEffect(() => {
    identityRef.current = identity;
  }, [identity]);

  // Restore identity from sessionStorage on mount (supports seamless reload/reconnect)
  useEffect(() => {
    const saved = getStoredIdentity(normalizedCode);
    if (saved) {
      setIdentity(saved);
    }
  }, [normalizedCode]);

  const broadcastState = useCallback((nextState: OnlineGameState) => {
    roomStateRef.current = nextState;
    setRoomState(nextState);
    if (channelRef.current) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'STATE_SYNC',
        payload: { state: nextState },
      });
    }
  }, []);

  const applyAuthoritativeUpdate = useCallback(
    (updater: (prev: OnlineGameState) => OnlineGameState | null) => {
      const current = roomStateRef.current;
      if (!current) return;
      const updated = updater(current);
      if (!updated) return;
      const bumped: OnlineGameState = {
        ...updated,
        stateVersion: current.stateVersion + 1,
      };
      broadcastState(bumped);
    },
    [broadcastState]
  );

  // Authoritative reducer for player actions (run by Host)
  const reduceGuestAction = useCallback(
    (prev: OnlineGameState, action: GuestAction): OnlineGameState | null => {
      switch (action.type) {
        case 'PEEKED': {
          return {
            ...prev,
            players: prev.players.map((p) =>
              p.id === action.playerId ? { ...p, hasPeeked: true } : p
            ),
          };
        }

        case 'SUBMIT_CLUE': {
          if (prev.phase !== 'CLUE_ROUND') return null;
          const activeId = prev.turnOrder[prev.currentTurnIndex];
          if (activeId !== action.playerId) return null;

          return {
            ...prev,
            players: prev.players.map((p) =>
              p.id === action.playerId ? { ...p, submittedClue: action.clue.trim() } : p
            ),
            currentTurnIndex: prev.currentTurnIndex + 1,
          };
        }

        case 'ADVANCE_TURN': {
          if (prev.phase !== 'CLUE_ROUND') return null;
          return {
            ...prev,
            currentTurnIndex: Math.min(prev.turnOrder.length, prev.currentTurnIndex + 1),
          };
        }

        case 'CAST_VOTE': {
          if (prev.phase !== 'DISCUSSION_VOTE') return null;
          if (action.playerId === action.targetId) return null;

          const updatedPlayers = prev.players.map((p) =>
            p.id === action.playerId ? { ...p, votedForId: action.targetId } : p
          );

          const allVoted =
            updatedPlayers.length > 0 && updatedPlayers.every((p) => Boolean(p.votedForId));

          if (!allVoted || !prev.activeWordPair) {
            return {
              ...prev,
              players: updatedPlayers,
            };
          }

          // Auto-resolve once every player locks their vote
          const resolution = resolveVoteOutcome(updatedPlayers, prev.activeWordPair);
          if (resolution.needsLastStand && resolution.caughtImposterId) {
            return {
              ...prev,
              players: updatedPlayers,
              phase: 'LAST_STAND',
              caughtImposterId: resolution.caughtImposterId,
              phaseStartedAt: Date.now(),
            };
          }

          if (resolution.summary) {
            return {
              ...prev,
              players: applyRoundScores(updatedPlayers, resolution.summary),
              roundSummary: resolution.summary,
              phase: 'ROUND_RESULT',
              phaseStartedAt: Date.now(),
            };
          }

          return {
            ...prev,
            players: updatedPlayers,
          };
        }

        case 'LAST_STAND_GUESS': {
          if (prev.phase !== 'LAST_STAND' || !prev.activeWordPair || !prev.caughtImposterId) {
            return null;
          }
          const summary = buildLastStandSummary(
            prev.caughtImposterId,
            action.guess,
            prev.activeWordPair
          );
          return {
            ...prev,
            players: applyRoundScores(prev.players, summary),
            roundSummary: summary,
            phase: 'ROUND_RESULT',
            phaseStartedAt: Date.now(),
          };
        }
      }
    },
    []
  );

  // Connect to Supabase Realtime Presence + Broadcast
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setConnectionStatus('unconfigured');
      return;
    }

    if (!identity) return;

    const supabase = getSupabaseClient();
    if (!supabase) {
      setConnectionStatus('unconfigured');
      return;
    }

    setConnectionStatus('connecting');
    setErrorMessage(null);

    const channel = supabase.channel(`imposter-room-${normalizedCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: identity.id },
      },
    });
    channelRef.current = channel;

    let syncWaitTimeout: ReturnType<typeof setTimeout> | null = null;

    channel.on('broadcast', { event: 'STATE_SYNC' }, ({ payload }) => {
      const incoming = (payload as { state?: OnlineGameState } | null)?.state;
      if (!incoming) return;
      const current = roomStateRef.current;
      if (!current || incoming.stateVersion >= current.stateVersion) {
        roomStateRef.current = incoming;
        setRoomState(incoming);
      }
    });

    channel.on('broadcast', { event: 'REQUEST_SYNC' }, () => {
      const current = roomStateRef.current;
      const me = identityRef.current;
      if (!current || !me) return;
      const amHost = current.players.some((p) => p.id === me.id && p.isHost);
      if (amHost) {
        void channel.send({
          type: 'broadcast',
          event: 'STATE_SYNC',
          payload: { state: current },
        });
      }
    });

    channel.on('broadcast', { event: 'PLAYER_JOIN' }, ({ payload }) => {
      const joining = (payload as { player?: PresencePayload } | null)?.player;
      if (!joining) return;

      const current = roomStateRef.current;
      const me = identityRef.current;
      if (!current || !me) return;
      const amHost = current.players.some((p) => p.id === me.id && p.isHost);
      if (!amHost) return;

      const existing = current.players.find((p) => p.id === joining.id);
      let nextPlayers: Player[];
      if (existing) {
        nextPlayers = current.players.map((p) =>
          p.id === joining.id ? { ...p, name: joining.name, isConnected: true } : p
        );
      } else {
        if (current.players.length >= 12) return;
        const newPlayer: Player = {
          id: joining.id,
          name: joining.name,
          avatarColor: pickNextAvatarColor(current.players),
          isHost: false,
          isConnected: true,
          score: 0,
          hasPeeked: false,
        };
        nextPlayers = [...current.players, newPlayer];
      }

      const bumped: OnlineGameState = {
        ...current,
        players: nextPlayers,
        settings: validateSettings(current.settings, nextPlayers.length),
        stateVersion: current.stateVersion + 1,
      };
      broadcastState(bumped);
    });

    channel.on('broadcast', { event: 'PLAYER_ACTION' }, ({ payload }) => {
      const action = payload as GuestAction | null;
      if (!action) return;

      const current = roomStateRef.current;
      const me = identityRef.current;
      if (!current || !me) return;
      const amHost = current.players.some((p) => p.id === me.id && p.isHost);
      if (!amHost) return;

      const next = reduceGuestAction(current, action);
      if (next) {
        broadcastState({
          ...next,
          stateVersion: current.stateVersion + 1,
        });
      }
    });

    channel.on('presence', { event: 'sync' }, () => {
      const presenceMap = channel.presenceState<PresencePayload>();
      const onlineIds = new Set<string>(Object.keys(presenceMap));
      const current = roomStateRef.current;
      const me = identityRef.current;

      if (!current || !me) return;

      const currentHost = current.players.find((p) => p.isHost);
      const hostIsOnline = currentHost ? onlineIds.has(currentHost.id) : false;

      let nextHostId = currentHost?.id;
      if (!hostIsOnline) {
        // Deterministically pick the earliest connected player in roster
        const candidate = current.players.find((p) => onlineIds.has(p.id));
        if (candidate) {
          nextHostId = candidate.id;
        } else {
          // Fallback to earliest presence entry
          const allPresences = Object.values(presenceMap).flat();
          allPresences.sort((a, b) => a.joinedAt - b.joinedAt);
          nextHostId = allPresences[0]?.id ?? me.id;
        }
      }

      const updatedPlayers = current.players.map((p) => ({
        ...p,
        isConnected: onlineIds.has(p.id),
        isHost: p.id === nextHostId,
      }));

      const hostChanged = nextHostId !== currentHost?.id;
      const connectionChanged = updatedPlayers.some(
        (p, idx) => p.isConnected !== current.players[idx]?.isConnected
      );

      if (hostChanged || connectionChanged) {
        const nextState: OnlineGameState = {
          ...current,
          players: updatedPlayers,
          stateVersion: hostChanged ? current.stateVersion + 1 : current.stateVersion,
        };
        roomStateRef.current = nextState;
        setRoomState(nextState);

        if (hostChanged && nextHostId === me.id) {
          void channel.send({
            type: 'broadcast',
            event: 'STATE_SYNC',
            payload: { state: nextState },
          });
        }
      }
    });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        setConnectionStatus('connected');

        await channel.track({
          id: identity.id,
          name: identity.name,
          avatarColor: identity.avatarColor,
          joinedAt: joinedAtRef.current,
        });

        await channel.send({
          type: 'broadcast',
          event: 'REQUEST_SYNC',
          payload: { requesterId: identity.id },
        });

        await channel.send({
          type: 'broadcast',
          event: 'PLAYER_JOIN',
          payload: {
            player: {
              id: identity.id,
              name: identity.name,
              avatarColor: identity.avatarColor,
              joinedAt: joinedAtRef.current,
            },
          },
        });

        // If no state arrives shortly and we're either the creator or the earliest presence, initialize room
        syncWaitTimeout = setTimeout(() => {
          if (roomStateRef.current) return;

          const presenceMap = channel.presenceState<PresencePayload>();
          const allPresences = Object.values(presenceMap).flat();
          allPresences.sort((a, b) => a.joinedAt - b.joinedAt);
          const earliestId = allPresences[0]?.id;

          if (initialHostIntent || !earliestId || earliestId === identity.id) {
            const initial = createInitialRoomState(normalizedCode, identity);
            // Also include any other presences already in the channel
            for (const p of allPresences) {
              if (p.id !== identity.id) {
                initial.players.push({
                  id: p.id,
                  name: p.name,
                  avatarColor: pickNextAvatarColor(initial.players),
                  isHost: false,
                  isConnected: true,
                  score: 0,
                  hasPeeked: false,
                });
              }
            }
            broadcastState(initial);
          }
        }, 700);
      } else if (status === 'TIMED_OUT' || status === 'CLOSED') {
        setConnectionStatus('reconnecting');
      } else if (status === 'CHANNEL_ERROR') {
        setConnectionStatus('error');
        setErrorMessage('Realtime channel disconnected. Tap Reconnect to rejoin.');
      }
    });

    return () => {
      if (syncWaitTimeout) clearTimeout(syncWaitTimeout);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [
    broadcastState,
    identity,
    initialHostIntent,
    normalizedCode,
    reconnectNonce,
    reduceGuestAction,
  ]);

  const joinWithName = useCallback(
    (name: string) => {
      const cleaned = name.trim().slice(0, 20);
      if (!cleaned) return;
      const existing = getStoredIdentity(normalizedCode);
      const nextIdentity: StoredIdentity = existing
        ? { ...existing, name: cleaned }
        : {
            id: generatePlayerId(),
            name: cleaned,
            avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]!,
          };
      saveStoredIdentity(normalizedCode, nextIdentity);
      setIdentity(nextIdentity);
    },
    [normalizedCode]
  );

  const isHost = useMemo(() => {
    if (!roomState || !identity) return false;
    return roomState.players.some((p) => p.id === identity.id && p.isHost);
  }, [identity, roomState]);

  const sendAction = useCallback(
    (action: GuestAction) => {
      const current = roomStateRef.current;
      if (!current) return;

      if (isHost) {
        applyAuthoritativeUpdate((prev) => reduceGuestAction(prev, action));
      } else if (channelRef.current) {
        void channelRef.current.send({
          type: 'broadcast',
          event: 'PLAYER_ACTION',
          payload: action,
        });
      }
    },
    [applyAuthoritativeUpdate, isHost, reduceGuestAction]
  );

  // Host Controls
  const updateSettings = useCallback(
    (partial: Partial<RoomSettings>) => {
      if (!isHost) return;
      applyAuthoritativeUpdate((prev) => ({
        ...prev,
        settings: validateSettings({ ...prev.settings, ...partial }, prev.players.length),
      }));
    },
    [applyAuthoritativeUpdate, isHost]
  );

  const startRound = useCallback(
    (customWords: WordPair[]) => {
      if (!isHost) return;
      applyAuthoritativeUpdate((prev) => {
        if (prev.players.length < 3) return null;
        const validSettings = validateSettings(prev.settings, prev.players.length);
        const wordPair = selectWordPair(
          validSettings.selectedCategories ?? validSettings.category,
          customWords,
          prev.usedWordIds
        );
        const assignedPlayers = assignRolesAndWords(prev.players, wordPair, validSettings);
        const turnOrder = buildTurnOrder(assignedPlayers);

        return {
          ...prev,
          roundNumber: prev.roundNumber + 1,
          phase: 'ROLE_REVEAL',
          settings: validSettings,
          players: assignedPlayers,
          activeWordPair: wordPair,
          turnOrder,
          currentTurnIndex: 0,
          phaseStartedAt: Date.now(),
          phaseDurationSec: validSettings.roundDurationSec,
          caughtImposterId: null,
          roundSummary: null,
          usedWordIds: [...prev.usedWordIds.slice(-40), wordPair.id],
        };
      });
    },
    [applyAuthoritativeUpdate, isHost]
  );

  const proceedToClueRound = useCallback(() => {
    if (!isHost) return;
    applyAuthoritativeUpdate((prev) => ({
      ...prev,
      phase: 'CLUE_ROUND',
      currentTurnIndex: 0,
      phaseStartedAt: Date.now(),
    }));
  }, [applyAuthoritativeUpdate, isHost]);

  const startVoting = useCallback(() => {
    if (!isHost) return;
    applyAuthoritativeUpdate((prev) => ({
      ...prev,
      phase: 'DISCUSSION_VOTE',
      phaseStartedAt: Date.now(),
      phaseDurationSec: prev.settings.roundDurationSec,
      players: prev.players.map((p) => ({ ...p, votedForId: null })),
    }));
  }, [applyAuthoritativeUpdate, isHost]);

  const finalizeVotes = useCallback(() => {
    if (!isHost) return;
    applyAuthoritativeUpdate((prev) => {
      if (!prev.activeWordPair) return null;
      const resolution = resolveVoteOutcome(prev.players, prev.activeWordPair);

      if (resolution.needsLastStand && resolution.caughtImposterId) {
        return {
          ...prev,
          phase: 'LAST_STAND',
          caughtImposterId: resolution.caughtImposterId,
          phaseStartedAt: Date.now(),
        };
      }

      if (resolution.summary) {
        return {
          ...prev,
          players: applyRoundScores(prev.players, resolution.summary),
          roundSummary: resolution.summary,
          phase: 'ROUND_RESULT',
          phaseStartedAt: Date.now(),
        };
      }

      return null;
    });
  }, [applyAuthoritativeUpdate, isHost]);

  const backToLobby = useCallback(() => {
    if (!isHost) return;
    applyAuthoritativeUpdate((prev) => ({
      ...prev,
      phase: 'LOBBY',
      activeWordPair: null,
      caughtImposterId: null,
      roundSummary: null,
      players: prev.players.map((p) => ({
        ...p,
        role: undefined,
        assignedWord: undefined,
        hasPeeked: false,
        submittedClue: undefined,
        votedForId: null,
        isEliminated: false,
      })),
    }));
  }, [applyAuthoritativeUpdate, isHost]);

  const kickPlayer = useCallback(
    (targetId: string) => {
      if (!isHost || targetId === identity?.id) return;
      applyAuthoritativeUpdate((prev) => {
        const nextPlayers = prev.players.filter((p) => p.id !== targetId);
        return {
          ...prev,
          players: nextPlayers,
          settings: validateSettings(prev.settings, nextPlayers.length),
        };
      });
    },
    [applyAuthoritativeUpdate, identity?.id, isHost]
  );

  const reconnect = useCallback(() => {
    setReconnectNonce((n) => n + 1);
  }, []);

  return {
    identity,
    roomState,
    connectionStatus,
    errorMessage,
    isHost,
    isConfigured: isSupabaseConfigured,
    joinWithName,
    reconnect,
    updateSettings,
    startRound,
    proceedToClueRound,
    startVoting,
    finalizeVotes,
    backToLobby,
    kickPlayer,
    markPeeked: (playerId: string) => sendAction({ type: 'PEEKED', playerId }),
    submitClue: (playerId: string, clue: string) =>
      sendAction({ type: 'SUBMIT_CLUE', playerId, clue }),
    advanceTurn: (playerId: string) => sendAction({ type: 'ADVANCE_TURN', playerId }),
    castVote: (playerId: string, targetId: string) =>
      sendAction({ type: 'CAST_VOTE', playerId, targetId }),
    submitLastStandGuess: (playerId: string, guess: string) =>
      sendAction({ type: 'LAST_STAND_GUESS', playerId, guess }),
  };
}
