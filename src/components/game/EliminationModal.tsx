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
    mode === 'local' ||
    localPlayerId === caughtImposterId ||
    isHost;

  const isActualCaughtOnline = mode === 'online' && localPlayerId === caughtImposterId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitted) return;
    setSubmitted(true);
    playSound('lock');
    onSubmitLastStand(guess.trim());
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass-card overflow-hidden rounded-3xl border-rose-500/40 shadow-glowImposter"
      >
        {/* Top Banner */}
        <div className="border-b border-rose-500/25 bg-gradient-to-r from-rose-500/20 via-amber-500/15 to-rose-500/20 px-6 py-5 text-center">
          <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/20 text-rose-400">
            <Skull className="h-8 w-8" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
            Imposter Exposed!
          </p>
          <h2 className="mt-1 font-display text-2xl font-black text-white sm:text-3xl">
            {caughtPlayer?.name ?? 'Player'} was the Imposter!
          </h2>
          {undercoverMode && caughtPlayer?.assignedWord && (
            <p className="mt-1 text-xs text-amber-200/80">
              Their undercover decoy word was:{' '}
              <strong className="text-amber-300">{caughtPlayer.assignedWord}</strong>
            </p>
          )}
        </div>

        {/* Animated Vote Tally */}
        {tally.totalVotes > 0 && (
          <div className="border-b border-white/10 px-6 py-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Vote Tally
            </p>
            <div className="space-y-2.5">
              {[...players]
                .sort((a, b) => (tally.counts[b.id] ?? 0) - (tally.counts[a.id] ?? 0))
                .map((player) => {
                  const votes = tally.counts[player.id] ?? 0;
                  const widthPct = Math.round((votes / maxVotes) * 100);
                  const isAccused = player.id === caughtImposterId;

                  return (
                    <div key={player.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={`font-semibold ${
                            isAccused ? 'text-rose-300' : 'text-slate-300'
                          }`}
                        >
                          {player.name}
                          {isAccused && ' (Accused)'}
                        </span>
                        <span className="font-mono font-bold text-slate-400">
                          {votes} {votes === 1 ? 'vote' : 'votes'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${widthPct}%` }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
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

        {/* Last Stand Box */}
        <div className="p-6">
          <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h3 className="font-display text-base font-bold text-amber-300">
                Last Stand Opportunity
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-200">
                {caughtPlayer?.name ?? 'The Imposter'} has <strong>one final guess</strong> at the
                Civilians&apos; Secret Word. Guess correctly to steal the round!
              </p>
            </div>
          </div>

          {canTypeGuess ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'online' && !isActualCaughtOnline && isHost && (
                <p className="flex items-center gap-1.5 text-xs text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>
                    Waiting on {caughtPlayer?.name} — or submit/skip below as Host if needed.
                  </span>
                </p>
              )}

              <input
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type the Civilians' Secret Word..."
                maxLength={40}
                autoFocus={mode === 'local' || isActualCaughtOnline}
                className="h-12 w-full rounded-xl border border-amber-400/30 bg-[#020228]/80 px-4 text-base text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={submitted}
                  onClick={() => {
                    setSubmitted(true);
                    playSound('tick');
                    onSubmitLastStand('');
                  }}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
                >
                  Give Up / Skip
                </button>

                <button
                  type="submit"
                  disabled={submitted || !guess.trim()}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-4 font-display text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                  Lock Final Guess
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-300">
              <Sparkles className="h-4 w-4 animate-pulse text-amber-400" />
              <span>
                Holding breath... <strong className="text-white">{caughtPlayer?.name}</strong> is
                guessing the secret word!
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default EliminationModal;
