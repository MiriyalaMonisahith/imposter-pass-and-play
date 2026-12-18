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
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between gap-3">
      {/* Phase Header */}
      <div className="glass-card shrink-0 rounded-2xl px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              {clueInputMode === 'TYPED' ? (
                <MessageSquare className="h-3.5 w-3.5" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
              <span>
                Clues • {clueInputMode === 'TYPED' ? 'Typed' : 'Spoken'}
              </span>
            </div>
            <h2 className="truncate font-display text-xl font-bold text-white">
              {allTurnsDone
                ? 'All Clues Locked!'
                : `${activePlayer?.name ?? 'Player'}'s Turn`}
            </h2>
          </div>

          <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            {category === 'ALL' ? 'Mixed' : category}
          </span>
        </div>
      </div>

      {/* Turn Order Compact 2-Column Grid */}
      <div className="glass-card flex flex-1 flex-col justify-center rounded-2xl p-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <span>Turn Order</span>
          <span>
            {Math.min(currentTurnIndex, orderedPlayers.length)} / {orderedPlayers.length} done
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {orderedPlayers.map((player, index) => {
            const isActive = !allTurnsDone && index === currentTurnIndex;
            const isCompleted = index < currentTurnIndex || Boolean(player.submittedClue);

            return (
              <motion.div
                key={player.id}
                layout
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition ${
                  isActive
                    ? 'border-cyan-400/50 bg-cyan-500/15 shadow-glowCyan'
                    : isCompleted
                      ? 'border-emerald-500/25 bg-emerald-500/10'
                      : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-slate-950"
                    style={{ backgroundColor: player.avatarColor }}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{player.name}</p>
                    {player.submittedClue && (
                      <p className="truncate text-[11px] font-semibold text-emerald-300">
                        &ldquo;{player.submittedClue}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : isActive ? (
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-cyan-300" />
                  ) : null}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="shrink-0 space-y-2.5">
        {!allTurnsDone && activePlayer && (
          <div className="glass-card rounded-2xl p-3.5">
            {clueInputMode === 'TYPED' ? (
              canCurrentUserSubmitTyped ? (
                <form onSubmit={handleClueSubmit} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={clueInput}
                      onChange={(e) => setClueInput(e.target.value)}
                      placeholder={`${activePlayer.name}'s 1-word clue...`}
                      maxLength={28}
                      autoFocus
                      className="h-12 min-w-0 flex-1 rounded-xl border border-purple-300/20 bg-[#0F051E]/85 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-4 text-sm font-bold text-white"
                    >
                      <Send className="h-4 w-4" />
                      Lock
                    </button>
                  </div>
                  {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
                </form>
              ) : (
                <p className="text-center text-xs text-slate-300">
                  Waiting for <strong className="text-white">{activePlayer.name}</strong>...
                </p>
              )
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 text-xs text-slate-300">
                  <strong className="text-white">{activePlayer.name}</strong> says one clue aloud
                </p>
                {canAdvanceSpoken && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('tick');
                      onAdvanceSpokenTurn();
                    }}
                    className="flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-4 text-sm font-bold text-white"
                  >
                    <span>
                      {currentTurnIndex === orderedPlayers.length - 1 ? 'Done' : 'Next'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {(allTurnsDone || isLocalMode || isHost) && (
          <button
            type="button"
            onClick={() => {
              playSound('alert');
              onProceedToVote();
            }}
            className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold transition ${
              allTurnsDone
                ? 'bg-gradient-to-r from-fuchsia-500 to-rose-500 text-white shadow-glowImposter'
                : 'border border-purple-300/20 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Vote className="h-4 w-4" />
            <span>{allTurnsDone ? 'Start Discussion & Vote' : 'Skip Remaining & Vote'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default ClueRoundView;
