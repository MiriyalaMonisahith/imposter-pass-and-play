'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Crown,
  Play,
  Settings,
  ShieldCheck,
  Skull,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { GameMode, Player, RoundSummary } from '@/types/game';
import { tallyVotes } from '@/lib/gameEngine';
import { playSound } from '@/lib/sound';

interface ScoreboardViewProps {
  mode: GameMode;
  roundNumber: number;
  players: Player[];
  summary: RoundSummary;
  isHost: boolean;
  undercoverMode: boolean;
  onPlayNextRound: () => void;
  onBackToSettings: () => void;
}

export function ScoreboardView({
  mode,
  roundNumber,
  players,
  summary,
  isHost,
  undercoverMode,
  onPlayNextRound,
  onBackToSettings,
}: ScoreboardViewProps) {
  const playedAudioRef = useRef(false);

  useEffect(() => {
    if (!playedAudioRef.current) {
      playedAudioRef.current = true;
      playSound(summary.winner === 'CIVILIANS' ? 'win' : 'lose');
    }
  }, [summary.winner]);

  const civiliansWon = summary.winner === 'CIVILIANS';
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const tally = tallyVotes(players);

  const reasonHeadline: Record<RoundSummary['winReason'], string> = {
    IMPOSTER_CAUGHT: 'The Imposter was caught and missed their Last Stand guess!',
    LAST_STAND_GUESSED: 'Caught — but the Imposter guessed the secret word to steal the win!',
    IMPOSTER_SURVIVED: 'An innocent Civilian was voted out. The Imposter walks free!',
    TIE_SURVIVAL: 'The vote ended in a tie — the Imposter escapes undetected!',
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      {/* Winner Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`glass-card overflow-hidden rounded-3xl p-6 text-center ${
          civiliansWon
            ? 'border-emerald-500/40 shadow-glowCivilian'
            : 'border-rose-500/40 shadow-glowImposter'
        }`}
      >
        <div
          className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl ${
            civiliansWon
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/20 text-rose-400'
          }`}
        >
          {civiliansWon ? <ShieldCheck className="h-9 w-9" /> : <Skull className="h-9 w-9" />}
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
          Round {roundNumber} Complete
        </p>
        <h2
          className={`mt-1 font-display text-3xl font-black tracking-tight sm:text-4xl ${
            civiliansWon ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {civiliansWon ? 'CIVILIANS WIN!' : 'IMPOSTER WINS!'}
        </h2>
        <p className="mt-2 text-sm text-slate-300">{reasonHeadline[summary.winReason]}</p>

        {/* Secret Word Reveal */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Civilian Secret Word
            </p>
            <p className="mt-1 font-display text-xl font-black text-white">
              {summary.civilianWord}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {undercoverMode ? 'Undercover Decoy Word' : 'Paired Decoy Word'}
            </p>
            <p className="mt-1 font-display text-xl font-black text-white">
              {summary.decoyWord}
            </p>
          </div>
        </div>

        {summary.lastStandGuess && (
          <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-slate-300">
            Last Stand Guess:{' '}
            <strong className="text-amber-300">&ldquo;{summary.lastStandGuess}&rdquo;</strong>
          </div>
        )}
      </motion.div>

      {/* Role & Vote Breakdown */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <Sparkles className="h-4 w-4 text-cyan-400" />
          <span>Identities &amp; Votes</span>
        </div>

        <div className="space-y-2">
          {players.map((player) => {
            const isImposter = player.role === 'IMPOSTER';
            const target = player.votedForId ? playerMap.get(player.votedForId) : undefined;
            const votesReceived = tally.counts[player.id] ?? 0;

            return (
              <div
                key={player.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
                  isImposter
                    ? 'border-rose-500/35 bg-rose-500/10'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                    style={{ backgroundColor: player.avatarColor }}
                  >
                    {player.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        {player.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isImposter
                            ? 'bg-rose-500/25 text-rose-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {isImposter ? 'Imposter' : 'Civilian'}
                      </span>
                      {player.id === summary.eliminatedPlayerId && (
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          Voted Out
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      {target ? `Voted for ${target.name}` : 'No individual vote'}
                      {player.submittedClue ? ` • Clue: "${player.submittedClue}"` : ''}
                    </p>
                  </div>
                </div>

                {votesReceived > 0 && (
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {votesReceived} {votesReceived === 1 ? 'vote' : 'votes'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Leaderboard */}
      <div className="glass-card rounded-3xl p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>Leaderboard</span>
        </div>

        <div className="space-y-2">
          {sortedPlayers.map((player, idx) => (
            <div
              key={player.id}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex w-6 items-center justify-center font-mono text-sm font-bold text-slate-400">
                  {idx === 0 && player.score > 0 ? (
                    <Crown className="h-4 w-4 text-amber-400" />
                  ) : (
                    `#${idx + 1}`
                  )}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                  style={{ backgroundColor: player.avatarColor }}
                >
                  {player.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="font-display text-sm font-bold text-white">{player.name}</span>
              </div>

              <span className="font-mono text-base font-extrabold text-cyan-300">
                {player.score} pts
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Next Round Controls */}
      {mode === 'local' || isHost ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={onBackToSettings}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 font-display text-sm font-bold text-white transition hover:bg-white/10"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            Change Settings
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('flip');
              onPlayNextRound();
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 font-display text-base font-bold text-slate-950 shadow-glowCivilian transition hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Next Round
          </button>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-4 text-center text-sm text-slate-300">
          Waiting for the Host to start the next round or adjust room settings...
        </div>
      )}
    </div>
  );
}

export default ScoreboardView;
