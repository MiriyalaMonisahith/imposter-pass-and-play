'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Send, ShieldAlert, Skull, Sparkles } from 'lucide-react';
import type { GameMode, Player } from '@/types/game';
import { tallyVotes } from '@/lib/gameEngine';
import { playSound } from '@/lib/sound';

interface EliminationModalProps {
  mode: GameMode;
  players: Player[];
  caughtImposterId: string;
  localPlayerId?: string;
  isHost: boolean;
  undercoverMode: boolean;
  onSubmitLastStand: (guess: string) => void;
}

export function EliminationModal({
  mode,
  players,
  caughtImposterId,
  localPlayerId,
  isHost,
  undercoverMode,
  onSubmitLastStand,
}: EliminationModalProps) {
  const [guess, setGuess] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const tally = tallyVotes(players);
  const caughtPlayer = players.find((p) => p.id === caughtImposterId);
  const maxVotes = Math.max(1, ...Object.values(tally.counts));

  const canTypeGuess =
    mode === 'local' || localPlayerId === caughtImposterId || isHost;

  const isActualCaughtOnline = mode === 'online' && localPlayerId === caughtImposterId;

  const topTally = [...players]
    .sort((a, b) => (tally.counts[b.id] ?? 0) - (tally.counts[a.id] ?? 0))
    .slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitted) return;
    setSubmitted(true);
    playSound('lock');
    onSubmitLastStand(guess.trim());
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-xl items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card w-full overflow-hidden rounded-3xl border-rose-500/40 shadow-glowImposter"
      >
        <div className="border-b border-purple-400/25 bg-gradient-to-r from-purple-500/25 via-fuchsia-500/15 to-rose-500/20 px-5 py-4 text-center">
          <div className="mx-auto mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/20 text-rose-400">
            <Skull className="h-7 w-7" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
            Imposter Exposed!
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-black text-white">
            {caughtPlayer?.name ?? 'Player'} was the Imposter!
          </h2>
          {undercoverMode && caughtPlayer?.assignedWord && (
            <p className="mt-0.5 text-xs text-amber-200/80">
              Decoy word: <strong className="text-amber-300">{caughtPlayer.assignedWord}</strong>
            </p>
          )}
        </div>

        {tally.totalVotes > 0 && (
          <div className="border-b border-white/10 px-5 py-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Top Votes
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {topTally.map((player) => {
                const votes = tally.counts[player.id] ?? 0;
                const widthPct = Math.round((votes / maxVotes) * 100);
                const isAccused = player.id === caughtImposterId;

                return (
                  <div key={player.id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span
                        className={`truncate font-semibold ${
                          isAccused ? 'text-rose-300' : 'text-slate-300'
                        }`}
                      >
                        {player.name}
                      </span>
                      <span className="font-mono font-bold text-slate-400">{votes}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${widthPct}%` }}
                        transition={{ duration: 0.5, ease: 'easeOut' }}
                        className={`h-full rounded-full ${
                          isAccused
                            ? 'bg-gradient-to-r from-rose-500 to-amber-500'
                            : 'bg-cyan-500/60'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="p-5">
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <h3 className="font-display text-sm font-bold text-amber-300">
                Last Stand Guess
              </h3>
              <p className="text-xs leading-snug text-slate-200">
                {caughtPlayer?.name ?? 'The Imposter'} gets <strong>1 guess</strong> at the
                Civilians&apos; Secret Word to steal the round!
              </p>
            </div>
          </div>

          {canTypeGuess ? (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              {mode === 'online' && !isActualCaughtOnline && isHost && (
                <p className="flex items-center gap-1.5 text-xs text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Waiting on {caughtPlayer?.name} — Host fallback active.</span>
                </p>
              )}

              <input
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type the Civilians' Secret Word..."
                maxLength={40}
                autoFocus={mode === 'local' || isActualCaughtOnline}
                className="h-12 w-full rounded-xl border border-purple-400/35 bg-[#0F051E]/85 px-4 text-base text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={submitted}
                  onClick={() => {
                    setSubmitted(true);
                    playSound('tick');
                    onSubmitLastStand('');
                  }}
                  className="flex min-h-[48px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 text-sm font-semibold text-slate-300 disabled:opacity-40"
                >
                  Give Up
                </button>

                <button
                  type="submit"
                  disabled={submitted || !guess.trim()}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-rose-500 px-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                  Lock Guess
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-4 text-xs text-slate-300">
              <Sparkles className="h-4 w-4 animate-pulse text-amber-400" />
              <span>Waiting for {caughtPlayer?.name} to submit their final guess...</span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default EliminationModal;
