'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  MessageSquare,
  Mic,
  Send,
  Sparkles,
  Vote,
} from 'lucide-react';
import type { ClueInputMode, Player } from '@/types/game';
import { playSound } from '@/lib/sound';

interface ClueRoundViewProps {
  players: Player[];
  turnOrder: string[];
  currentTurnIndex: number;
  clueInputMode: ClueInputMode;
  category: string;
  isLocalMode: boolean;
  localPlayerId?: string;
  isHost: boolean;
  onSubmitClue: (playerId: string, clue: string) => void;
  onAdvanceSpokenTurn: () => void;
  onProceedToVote: () => void;
}

export function ClueRoundView({
  players,
  turnOrder,
  currentTurnIndex,
  clueInputMode,
  category,
  isLocalMode,
  localPlayerId,
  isHost,
  onSubmitClue,
  onAdvanceSpokenTurn,
  onProceedToVote,
}: ClueRoundViewProps) {
  const [clueInput, setClueInput] = useState('');
  const [error, setError] = useState('');

  const playerMap = new Map(players.map((p) => [p.id, p]));
  const orderedPlayers = turnOrder
    .map((id) => playerMap.get(id))
    .filter((p): p is Player => Boolean(p));

  const allTurnsDone = currentTurnIndex >= orderedPlayers.length;
  const activePlayer = !allTurnsDone ? orderedPlayers[currentTurnIndex] : undefined;

  const canCurrentUserSubmitTyped =
    Boolean(activePlayer) &&
    (isLocalMode || (localPlayerId !== undefined && activePlayer?.id === localPlayerId));

  const canAdvanceSpoken =
    isLocalMode ||
    isHost ||
    (localPlayerId !== undefined && activePlayer?.id === localPlayerId);

  const handleClueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlayer) return;

    const cleaned = clueInput.trim();
    if (!cleaned) {
      setError('Enter a clue before locking in.');
      return;
    }

    playSound('lock');
    onSubmitClue(activePlayer.id, cleaned);
    setClueInput('');
    setError('');
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      {/* Phase Header */}
      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
              {clueInputMode === 'TYPED' ? (
                <MessageSquare className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
              <span>
                Clue Round • {clueInputMode === 'TYPED' ? 'Typed Clues' : 'Spoken Aloud'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              {allTurnsDone
                ? 'All Clues Are In!'
                : `${activePlayer?.name ?? 'Player'}'s Turn`}
            </h2>
          </div>

          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300">
            Topic: {category === 'ALL' ? 'Mixed' : category}
          </span>
        </div>

        <p className="mt-2 text-sm text-slate-400">
          {allTurnsDone
            ? 'Review the clues and head straight into the accusation vote.'
            : clueInputMode === 'TYPED'
              ? 'Give a single-word (or short) clue. Never say the secret word itself!'
              : 'Say ONE word aloud related to the secret word, then advance to the next player.'}
        </p>
      </div>

      {/* Turn Order & Clue Feed */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
          <span>Turn Order</span>
          <span>
            {Math.min(currentTurnIndex, orderedPlayers.length)} / {orderedPlayers.length} done
          </span>
        </div>

        <div className="space-y-2.5">
          {orderedPlayers.map((player, index) => {
            const isActive = !allTurnsDone && index === currentTurnIndex;
            const isCompleted = index < currentTurnIndex || Boolean(player.submittedClue);

            return (
              <motion.div
                key={player.id}
                layout
                className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                  isActive
                    ? 'border-cyan-400/50 bg-cyan-500/10 shadow-glowCyan'
                    : isCompleted
                      ? 'border-emerald-500/25 bg-emerald-500/5'
                      : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 text-center font-mono text-xs font-bold text-slate-500">
                    {index + 1}
                  </span>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                    style={{ backgroundColor: player.avatarColor }}
                  >
                    {player.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {player.name}
                      {player.id === localPlayerId && (
                        <span className="ml-1.5 text-xs font-normal text-cyan-400">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-400">
                      {isActive
                        ? clueInputMode === 'TYPED'
                          ? 'Typing clue...'
                          : 'Speaking now...'
                        : isCompleted
                          ? 'Clue delivered'
                          : 'Waiting'}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {player.submittedClue ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 font-display text-sm font-bold text-emerald-300">
                      &ldquo;{player.submittedClue}&rdquo;
                    </span>
                  ) : isCompleted ? (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                      <Check className="h-4 w-4" />
                    </span>
                  ) : isActive ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-300">
                      <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                      Active
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-500">Queued</span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Action Panel */}
      {!allTurnsDone && activePlayer && (
        <div className="glass-card rounded-3xl p-5">
          {clueInputMode === 'TYPED' ? (
            canCurrentUserSubmitTyped ? (
              <form onSubmit={handleClueSubmit} className="space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  {isLocalMode
                    ? `Enter ${activePlayer.name}'s 1-Word Clue`
                    : 'Your Turn — Enter Your 1-Word Clue'}
                </label>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={clueInput}
                    onChange={(e) => setClueInput(e.target.value)}
                    placeholder="Type one clever word..."
                    maxLength={28}
                    autoFocus
                    className="h-12 flex-1 rounded-xl border border-white/15 bg-[#020228]/80 px-4 text-base text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 font-display text-sm font-bold text-slate-950 transition hover:brightness-110"
                  >
                    <Send className="h-4 w-4" />
                    Lock Clue
                  </button>
                </div>
                {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
              </form>
            ) : (
              <div className="flex items-center justify-between gap-3 text-sm text-slate-300">
                <span>
                  Waiting for <strong className="text-white">{activePlayer.name}</strong> to lock
                  in their clue...
                </span>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      onAdvanceSpokenTurn();
                    }}
                    className="min-h-[44px] shrink-0 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Skip Turn
                  </button>
                )}
              </div>
            )
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-white">
                  {activePlayer.name} speaks their clue aloud
                </p>
                <p className="text-xs text-slate-400">
                  Tap next once they&apos;ve given their word.
                </p>
              </div>
              {canAdvanceSpoken && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('tick');
                    onAdvanceSpokenTurn();
                  }}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 font-display text-sm font-bold text-slate-950 transition hover:brightness-110"
                >
                  <span>
                    {currentTurnIndex === orderedPlayers.length - 1
                      ? 'Finish Clues'
                      : 'Next Speaker'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Proceed to Vote CTA */}
      {(allTurnsDone || isLocalMode || isHost) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              playSound('alert');
              onProceedToVote();
            }}
            className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-6 font-display text-base font-bold transition ${
              allTurnsDone
                ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 shadow-glowImposter hover:brightness-110'
                : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Vote className="h-5 w-5" />
            <span>{allTurnsDone ? 'Start Discussion & Vote' : 'Skip Remaining Clues & Vote'}</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default ClueRoundView;
