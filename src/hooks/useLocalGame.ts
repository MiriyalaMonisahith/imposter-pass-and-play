'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { GamePhase, Player, RoomSettings, RoundSummary, WordPair } from '@/types/game';
import {
  applyRoundScores,
  assignRolesAndWords,
  AVATAR_COLORS,
  buildLastStandSummary,
  buildTurnOrder,
  DEFAULT_SETTINGS,
  generatePlayerId,
  pickNextAvatarColor,
  resequenceDefaultPlayerNames,
  resolveVoteOutcome,
  selectWordPair,
  validateSettings,
} from '@/lib/gameEngine';

interface LocalGameState {
  players: Player[];
  settings: RoomSettings;
  phase: GamePhase;
  roundNumber: number;
  activeWordPair: WordPair | null;
  revealIndex: number;
  turnOrder: string[];
  currentTurnIndex: number;
  phaseStartedAt: number | null;
  caughtImposterId: string | null;
  roundSummary: RoundSummary | null;
  usedWordIds: string[];

  addPlayer: (name?: string) => void;
  removePlayer: (id: string) => void;
  updatePlayerName: (id: string, name: string) => void;
  finalizePlayerName: (id: string) => void;
  updateSettings: (partial: Partial<RoomSettings>) => void;
  startRound: (customWords: WordPair[]) => void;
  markPlayerPeeked: (playerId: string) => void;
  advanceReveal: () => void;
  submitTypedClue: (playerId: string, clue: string) => void;
  advanceSpokenTurn: () => void;
  startVoting: () => void;
  castVote: (voterId: string, targetId: string) => void;
  finalizeSecretVotes: () => void;
  resolveGroupConsensus: (targetId: string | null) => void;
  submitLastStandGuess: (guess: string) => void;
  backToLobby: () => void;
  resetScores: () => void;
}

function createInitialPlayers(): Player[] {
  return ['Player 1', 'Player 2', 'Player 3', 'Player 4'].map((name, idx) => ({
    id: `local-${idx + 1}`,
    name,
    isCustomName: false,
    avatarColor: AVATAR_COLORS[idx]!,
    isHost: idx === 0,
    isConnected: true,
    score: 0,
    hasPeeked: false,
  }));
}

export const useLocalGame = create<LocalGameState>()(
  persist(
    (set, get) => ({
      players: createInitialPlayers(),
      settings: DEFAULT_SETTINGS,
      phase: 'LOBBY',
      roundNumber: 0,
      activeWordPair: null,
      revealIndex: 0,
      turnOrder: [],
      currentTurnIndex: 0,
      phaseStartedAt: null,
      caughtImposterId: null,
      roundSummary: null,
      usedWordIds: [],

      addPlayer: (name = '') => {
        const trimmed = name.trim();
        set((state) => {
          if (state.players.length >= 12) return state;
          const isCustom = trimmed.length > 0;
          const nextPlayer: Player = {
            id: generatePlayerId(),
            name: trimmed.slice(0, 20),
            isCustomName: isCustom,
            avatarColor: pickNextAvatarColor(state.players),
            isHost: state.players.length === 0,
            isConnected: true,
            score: 0,
            hasPeeked: false,
          };
          const nextPlayers = resequenceDefaultPlayerNames([...state.players, nextPlayer]);
          return {
            players: nextPlayers,
            settings: validateSettings(state.settings, nextPlayers.length),
          };
        });
      },

      removePlayer: (id: string) => {
        set((state) => {
          if (state.players.length <= 3) return state;
          const filtered = state.players.filter((p) => p.id !== id);
          const nextPlayers = resequenceDefaultPlayerNames(filtered);
          return {
            players: nextPlayers,
            settings: validateSettings(state.settings, nextPlayers.length),
          };
        });
      },

      updatePlayerName: (id: string, name: string) => {
        set((state) => {
          const sliced = name.slice(0, 20);
          const hasText = sliced.trim().length > 0;
          const updated = state.players.map((p) =>
            p.id === id ? { ...p, name: sliced, isCustomName: hasText } : p
          );
          return {
            players: hasText ? resequenceDefaultPlayerNames(updated) : updated,
          };
        });
      },

      finalizePlayerName: (id: string) => {
        set((state) => {
          const normalized = state.players.map((p) => {
            if (p.id !== id) return p;
            const trimmed = p.name.trim();
            return trimmed
              ? { ...p, name: trimmed, isCustomName: true }
              : { ...p, name: '', isCustomName: false };
          });
          return {
            players: resequenceDefaultPlayerNames(normalized),
          };
        });
      },

      updateSettings: (partial: Partial<RoomSettings>) => {
        set((state) => {
          const merged = { ...state.settings, ...partial };
          return {
            settings: validateSettings(merged, state.players.length),
          };
        });
      },

      startRound: (customWords: WordPair[]) => {
        const state = get();
        if (state.players.length < 3) return;

        const cleanPlayers = resequenceDefaultPlayerNames(
          state.players.map((p) => ({
            ...p,
            name: p.name.trim(),
          }))
        );

        const validSettings = validateSettings(state.settings, cleanPlayers.length);
        const wordPair = selectWordPair(
          validSettings.selectedCategories ?? validSettings.category,
          customWords,
          state.usedWordIds
        );
        const assignedPlayers = assignRolesAndWords(cleanPlayers, wordPair, validSettings);
        const turnOrder = buildTurnOrder(assignedPlayers);

        set({
          players: assignedPlayers,
          settings: validSettings,
          phase: 'ROLE_REVEAL',
          roundNumber: state.roundNumber + 1,
          activeWordPair: wordPair,
          revealIndex: 0,
          turnOrder,
          currentTurnIndex: 0,
          phaseStartedAt: Date.now(),
          caughtImposterId: null,
          roundSummary: null,
          usedWordIds: [...state.usedWordIds.slice(-40), wordPair.id],
        });
      },

      markPlayerPeeked: (playerId: string) => {
        set((state) => ({
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, hasPeeked: true } : p
          ),
        }));
      },

      advanceReveal: () => {
        set((state) => {
          const nextIndex = state.revealIndex + 1;
          if (nextIndex >= state.players.length) {
            return {
              revealIndex: nextIndex,
              phase: 'CLUE_ROUND',
              currentTurnIndex: 0,
              phaseStartedAt: Date.now(),
            };
          }
          return { revealIndex: nextIndex };
        });
      },

      submitTypedClue: (playerId: string, clue: string) => {
        set((state) => ({
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, submittedClue: clue.trim() } : p
          ),
          currentTurnIndex: state.currentTurnIndex + 1,
        }));
      },

      advanceSpokenTurn: () => {
        set((state) => ({
          currentTurnIndex: Math.min(state.turnOrder.length, state.currentTurnIndex + 1),
        }));
      },

      startVoting: () => {
        set((state) => ({
          phase: 'DISCUSSION_VOTE',
          phaseStartedAt: Date.now(),
          players: state.players.map((p) => ({ ...p, votedForId: null })),
        }));
      },

      castVote: (voterId: string, targetId: string) => {
        set((state) => ({
          players: state.players.map((p) =>
            p.id === voterId ? { ...p, votedForId: targetId } : p
          ),
        }));
      },

      finalizeSecretVotes: () => {
        const state = get();
        if (!state.activeWordPair) return;

        const resolution = resolveVoteOutcome(state.players, state.activeWordPair);
        if (resolution.needsLastStand && resolution.caughtImposterId) {
          set({
            phase: 'LAST_STAND',
            caughtImposterId: resolution.caughtImposterId,
            phaseStartedAt: Date.now(),
          });
          return;
        }

        if (resolution.summary) {
          const scoredPlayers = applyRoundScores(state.players, resolution.summary);
          set({
            players: scoredPlayers,
            roundSummary: resolution.summary,
            phase: 'ROUND_RESULT',
            phaseStartedAt: Date.now(),
          });
        }
      },

      resolveGroupConsensus: (targetId: string | null) => {
        const state = get();
        if (!state.activeWordPair) return;

        if (!targetId) {
          const tieSummary: RoundSummary = {
            eliminatedPlayerId: null,
            wasTie: true,
            winner: 'IMPOSTER',
            winReason: 'TIE_SURVIVAL',
            civilianWord: state.activeWordPair.civilianWord,
            decoyWord: state.activeWordPair.decoyWord,
          };
          set({
            players: applyRoundScores(state.players, tieSummary),
            roundSummary: tieSummary,
            phase: 'ROUND_RESULT',
            phaseStartedAt: Date.now(),
          });
          return;
        }

        const accused = state.players.find((p) => p.id === targetId);
        if (!accused) return;

        if (accused.role === 'IMPOSTER') {
          set({
            phase: 'LAST_STAND',
            caughtImposterId: accused.id,
            phaseStartedAt: Date.now(),
          });
          return;
        }

        const survivedSummary: RoundSummary = {
          eliminatedPlayerId: accused.id,
          wasTie: false,
          winner: 'IMPOSTER',
          winReason: 'IMPOSTER_SURVIVED',
          civilianWord: state.activeWordPair.civilianWord,
          decoyWord: state.activeWordPair.decoyWord,
        };
        set({
          players: applyRoundScores(state.players, survivedSummary),
          roundSummary: survivedSummary,
          phase: 'ROUND_RESULT',
          phaseStartedAt: Date.now(),
        });
      },

      submitLastStandGuess: (guess: string) => {
        const state = get();
        if (!state.activeWordPair || !state.caughtImposterId) return;

        const summary = buildLastStandSummary(
          state.caughtImposterId,
          guess,
          state.activeWordPair
        );
        const scoredPlayers = applyRoundScores(state.players, summary);

        set({
          players: scoredPlayers,
          roundSummary: summary,
          phase: 'ROUND_RESULT',
          phaseStartedAt: Date.now(),
        });
      },

      backToLobby: () => {
        set((state) => ({
          phase: 'LOBBY',
          activeWordPair: null,
          caughtImposterId: null,
          roundSummary: null,
          players: state.players.map((p) => ({
            ...p,
            role: undefined,
            assignedWord: undefined,
            hasPeeked: false,
            submittedClue: undefined,
            votedForId: null,
            isEliminated: false,
          })),
        }));
      },

      resetScores: () => {
        set((state) => ({
          roundNumber: 0,
          phase: 'LOBBY',
          activeWordPair: null,
          caughtImposterId: null,
          roundSummary: null,
          usedWordIds: [],
          players: state.players.map((p) => ({
            ...p,
            score: 0,
            role: undefined,
            assignedWord: undefined,
            hasPeeked: false,
            submittedClue: undefined,
            votedForId: null,
            isEliminated: false,
          })),
        }));
      },
    }),
    {
      name: 'imposter-local-game-v1',
    }
  )
);
