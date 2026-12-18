'use client';

import { useEffect, useRef, useState } from 'react';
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
  const [activeTab, setActiveTab] = useState<'scores' | 'identities'>('scores');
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
    IMPOSTER_CAUGHT: 'Imposter caught and missed Last Stand!',
    LAST_STAND_GUESSED: 'Caught — but guessed the word on Last Stand!',
    IMPOSTER_SURVIVED: 'A Civilian was voted out. Imposter wins!',
    TIE_SURVIVAL: 'Vote tied — the Imposter escapes!',
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between gap-3">
      {/* Winner & Secret Word Card */}
      <motion.div
        initial={{ opacity: 0, y: 8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className={`glass-card shrink-0 rounded-3xl p-4 text-center ${
          civiliansWon
            ? 'border-emerald-500/40 shadow-glowCivilian'
            : 'border-rose-500/40 shadow-glowImposter'
        }`}
      >
        <div className="flex items-center justify-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              civiliansWon
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-rose-500/20 text-rose-400'
            }`}
          >
            {civiliansWon ? <ShieldCheck className="h-6 w-6" /> : <Skull className="h-6 w-6" />}
          </div>
          <div className="text-left">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
              Round {roundNumber} Result
            </p>
            <h2
              className={`font-display text-2xl font-black leading-tight ${
                civiliansWon ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {civiliansWon ? 'CIVILIANS WIN!' : 'IMPOSTER WINS!'}
            </h2>
          </div>
        </div>

        <p className="mt-1.5 text-xs text-slate-300">{reasonHeadline[summary.winReason]}</p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              Secret Word
            </p>
            <p className="truncate font-display text-base font-black text-white">
              {summary.civilianWord}
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              {undercoverMode ? 'Decoy Word' : 'Paired Decoy'}
            </p>
            <p className="truncate font-display text-base font-black text-white">
              {summary.decoyWord}
            </p>
          </div>
        </div>

        {summary.lastStandGuess && (
          <p className="mt-2 text-[11px] text-slate-300">
            Last Stand Guess:{' '}
            <strong className="text-amber-300">&ldquo;{summary.lastStandGuess}&rdquo;</strong>
          </p>
        )}
      </motion.div>

      {/* Tabbed Breakdown (fits 12 players cleanly without scrolling) */}
      <div className="glass-card flex flex-1 flex-col justify-between rounded-3xl p-4">
        <div className="mb-3 grid grid-cols-2 gap-2 rounded-xl border border-purple-300/15 bg-[#0F051E]/70 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('scores')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'scores'
                ? 'bg-purple-500/25 text-purple-200'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('identities')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition ${
              activeTab === 'identities'
                ? 'bg-fuchsia-500/25 text-fuchsia-200'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Roles &amp; Votes
          </button>
        </div>

        {activeTab === 'scores' ? (
          <div className="grid flex-1 content-start grid-cols-2 gap-2">
            {sortedPlayers.map((player, idx) => (
              <div
                key={player.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="w-4 shrink-0 font-mono text-xs font-bold text-slate-400">
                    {idx === 0 && player.score > 0 ? (
                      <Crown className="h-3.5 w-3.5 text-amber-400" />
                    ) : (
                      `${idx + 1}`
                    )}
                  </span>
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-slate-950"
                    style={{ backgroundColor: player.avatarColor }}
                  >
                    {player.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="truncate text-xs font-bold text-white">{player.name}</span>
                </div>
                <span className="shrink-0 font-mono text-xs font-extrabold text-cyan-300">
                  {player.score}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid flex-1 content-start grid-cols-2 gap-2">
            {players.map((player) => {
              const isImposter = player.role === 'IMPOSTER';
              const target = player.votedForId ? playerMap.get(player.votedForId) : undefined;
              const votesReceived = tally.counts[player.id] ?? 0;

              return (
                <div
                  key={player.id}
                  className={`rounded-xl border px-2.5 py-2 ${
                    isImposter
                      ? 'border-rose-500/40 bg-rose-500/15'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-white">{player.name}</span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                        isImposter
                          ? 'bg-rose-500/30 text-rose-200'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isImposter ? 'IMP' : 'CIV'}
                    </span>
                  </div>
                  <p className="truncate text-[10px] text-slate-400">
                    {target ? `→ ${target.name}` : 'No vote'}
                    {votesReceived > 0 ? ` (${votesReceived}v)` : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Next Round Controls */}
      {mode === 'local' || isHost ? (
        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onBackToSettings}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 text-sm font-bold text-white"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            Setup
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('flip');
              onPlayNextRound();
            }}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-4 text-sm font-bold text-white shadow-glowImposter"
          >
            <Play className="h-4 w-4 fill-current" />
            Next Round
          </button>
        </div>
      ) : (
        <div className="glass-card shrink-0 rounded-2xl p-3 text-center text-xs text-slate-300">
          Waiting for Host...
        </div>
      )}
    </div>
  );
}

export default ScoreboardView;
