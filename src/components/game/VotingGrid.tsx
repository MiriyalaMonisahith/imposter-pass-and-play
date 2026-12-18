'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  EyeOff,
  Lock,
  ShieldAlert,
  Users,
  Vote,
} from 'lucide-react';
import type { GameMode, LocalVoteMode, Player } from '@/types/game';
import { playSound } from '@/lib/sound';

interface VotingGridProps {
  mode: GameMode;
  players: Player[];
  localPlayerId?: string;
  localVoteMode?: LocalVoteMode;
  roundDurationSec: number;
  phaseStartedAt: number | null;
  isHost: boolean;
  onCastVote: (voterId: string, targetId: string) => void;
  onFinalizeVotes: () => void;
  onGroupConsensusVote?: (targetId: string | null) => void;
}

export function VotingGrid({
  mode,
  players,
  localPlayerId,
  localVoteMode = 'SECRET_PASS',
  roundDurationSec,
  phaseStartedAt,
  isHost,
  onCastVote,
  onFinalizeVotes,
  onGroupConsensusVote,
}: VotingGridProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [localVoterIndex, setLocalVoterIndex] = useState(0);
  const [isBallotRevealed, setIsBallotRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(roundDurationSec);

  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    const startMs = phaseStartedAt ?? Date.now();
    const updateTimer = () => {
      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      const remaining = Math.max(0, roundDurationSec - elapsed);
      setSecondsLeft(remaining);

      if (remaining > 0 && remaining <= 10 && lastTickRef.current !== remaining) {
        lastTickRef.current = remaining;
        playSound('tick');
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 500);
    return () => clearInterval(interval);
  }, [phaseStartedAt, roundDurationSec]);

  const votesLockedCount = useMemo(
    () => players.filter((p) => Boolean(p.votedForId)).length,
    [players]
  );
  const allVotesLocked = players.length > 0 && votesLockedCount === players.length;

  const currentLocalPlayer = players.find((p) => p.id === localPlayerId);
  const hasOnlineVoted = Boolean(currentLocalPlayer?.votedForId);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // --- LOCAL: SECRET PASS & VOTE ---
  if (mode === 'local' && localVoteMode === 'SECRET_PASS') {
    const allLocalBallotsIn = localVoterIndex >= players.length;
    const activeVoter = !allLocalBallotsIn ? players[localVoterIndex] : undefined;

    if (allLocalBallotsIn) {
      return (
        <div className="mx-auto w-full max-w-lg">
          <div className="glass-card rounded-3xl p-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              All {players.length} Secret Votes Locked!
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Put the phone in the center of the table and reveal the verdict together.
            </p>
            <button
              type="button"
              onClick={() => {
                playSound('alert');
                onFinalizeVotes();
              }}
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 font-display text-base font-bold text-slate-950 shadow-glowImposter transition hover:brightness-110"
            >
              <Vote className="h-5 w-5" />
              Reveal Vote Verdict
            </button>
          </div>
        </div>
      );
    }

    if (!isBallotRevealed && activeVoter) {
      return (
        <div className="mx-auto w-full max-w-lg space-y-4">
          <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Secret Ballot {localVoterIndex + 1} of {players.length}
            </span>
            <span
              className={`flex items-center gap-1.5 font-mono text-sm font-bold ${
                secondsLeft <= 10 ? 'text-rose-400' : 'text-cyan-300'
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatClock(secondsLeft)}
            </span>
          </div>

          <div className="glass-card rounded-3xl p-7 text-center">
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-lg font-extrabold text-slate-950"
              style={{ backgroundColor: activeVoter.avatarColor }}
            >
              {activeVoter.name.slice(0, 2).toUpperCase()}
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Pass Phone To
            </p>
            <h2 className="mt-1 font-display text-3xl font-black text-white">
              {activeVoter.name}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Make sure nobody else can see the screen before opening your secret ballot.
            </p>

            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setIsBallotRevealed(true);
                playSound('flip');
              }}
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 font-display text-base font-bold text-slate-950 transition hover:brightness-110"
            >
              <EyeOff className="h-5 w-5" />
              I&apos;m {activeVoter.name} — Vote Privately
            </button>
          </div>
        </div>
      );
    }

    if (activeVoter) {
      return (
        <div className="mx-auto w-full max-w-2xl space-y-4">
          <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                Secret Vote • {activeVoter.name}
              </p>
              <p className="text-sm font-bold text-white">Tap who you think is the Imposter</p>
            </div>
            <span className="font-mono text-xs font-bold text-slate-400">
              {localVoterIndex + 1}/{players.length}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {players.map((suspect) => {
              const isSelf = suspect.id === activeVoter.id;
              const isSelected = selectedId === suspect.id;
              return (
                <button
                  key={suspect.id}
                  type="button"
                  disabled={isSelf}
                  onClick={() => setSelectedId(suspect.id)}
                  className={`flex min-h-[64px] items-center justify-between rounded-2xl border p-4 text-left transition ${
                    isSelf
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-40'
                      : isSelected
                        ? 'border-rose-400 bg-rose-500/15 shadow-glowImposter'
                        : 'border-white/10 bg-[#0a192f]/80 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                      style={{ backgroundColor: suspect.avatarColor }}
                    >
                      {suspect.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-white">
                        {suspect.name}
                      </p>
                      {suspect.submittedClue && (
                        <p className="text-xs text-slate-400">
                          Clue: &ldquo;{suspect.submittedClue}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                  {isSelf ? (
                    <span className="text-xs font-medium text-slate-500">You</span>
                  ) : isSelected ? (
                    <span className="rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white">
                      Selected
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!selectedId}
            onClick={() => {
              if (!selectedId) return;
              playSound('lock');
              onCastVote(activeVoter.id, selectedId);
              setSelectedId(null);
              setIsBallotRevealed(false);
              setLocalVoterIndex((idx) => idx + 1);
            }}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 font-display text-base font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Lock className="h-5 w-5" />
            Lock Secret Vote &amp; Conceal
          </button>
        </div>
      );
    }
  }

  // --- LOCAL: GROUP CONSENSUS MODE ---
  if (mode === 'local' && localVoteMode === 'GROUP_CONSENSUS') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Users className="h-4 w-4" />
              <span>Discussion &amp; Group Accusation</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Who is the Imposter?
            </h2>
          </div>

          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-2 font-mono text-lg font-bold ${
              secondsLeft <= 10
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-white/10 bg-white/5 text-cyan-300'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatClock(secondsLeft)}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {players.map((suspect) => {
            const isSelected = selectedId === suspect.id;
            return (
              <button
                key={suspect.id}
                type="button"
                onClick={() => setSelectedId(suspect.id)}
                className={`flex min-h-[64px] items-center justify-between rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-rose-400 bg-rose-500/15 shadow-glowImposter'
                    : 'border-white/10 bg-[#0a192f]/80 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                    style={{ backgroundColor: suspect.avatarColor }}
                  >
                    {suspect.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-display text-base font-bold text-white">{suspect.name}</p>
                    {suspect.submittedClue && (
                      <p className="text-xs text-slate-400">
                        Clue: &ldquo;{suspect.submittedClue}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
                {isSelected && (
                  <span className="rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white">
                    Accused
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              playSound('alert');
              onGroupConsensusVote?.(null);
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 font-display text-sm font-bold text-slate-200 transition hover:bg-white/10"
          >
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Declare Tie / No Consensus
          </button>

          <button
            type="button"
            disabled={!selectedId}
            onClick={() => {
              if (!selectedId) return;
              playSound('lock');
              onGroupConsensusVote?.(selectedId);
            }}
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-5 font-display text-base font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldAlert className="h-5 w-5" />
            Accuse Selected Player
          </button>
        </div>
      </div>
    );
  }

  // --- ONLINE MULTIPLAYER VOTING ---
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-400">
            <Vote className="h-4 w-4" />
            <span>Discussion &amp; Secret Vote</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            {hasOnlineVoted ? 'Vote Locked In' : 'Select Your Prime Suspect'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {votesLockedCount} of {players.length} players have locked in their vote.
          </p>
        </div>

        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-2 font-mono text-lg font-bold ${
            secondsLeft <= 10
              ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
              : 'border-white/10 bg-white/5 text-cyan-300'
          }`}
        >
          <Clock className="h-4 w-4" />
          {formatClock(secondsLeft)}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {players.map((suspect) => {
          const isSelf = suspect.id === localPlayerId;
          const isMyVote = currentLocalPlayer?.votedForId === suspect.id;
          const isSelected = selectedId === suspect.id || isMyVote;
          const suspectHasVoted = Boolean(suspect.votedForId);

          return (
            <motion.button
              key={suspect.id}
              type="button"
              disabled={isSelf || hasOnlineVoted}
              whileTap={!isSelf && !hasOnlineVoted ? { scale: 0.98 } : undefined}
              onClick={() => setSelectedId(suspect.id)}
              className={`flex min-h-[68px] items-center justify-between rounded-2xl border p-4 text-left transition ${
                isMyVote
                  ? 'border-rose-400 bg-rose-500/20 shadow-glowImposter'
                  : isSelected
                    ? 'border-rose-400/80 bg-rose-500/15'
                    : isSelf
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-55'
                      : hasOnlineVoted
                        ? 'border-white/10 bg-[#0a192f]/60 opacity-80'
                        : 'border-white/10 bg-[#0a192f]/85 hover:border-white/25'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                  style={{ backgroundColor: suspect.avatarColor }}
                >
                  {suspect.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-white">
                    {suspect.name}
                    {isSelf && (
                      <span className="ml-1.5 text-xs font-normal text-cyan-400">(You)</span>
                    )}
                  </p>
                  {suspect.submittedClue && (
                    <p className="truncate text-xs text-slate-400">
                      Clue: &ldquo;{suspect.submittedClue}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                {suspectHasVoted ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                    <Lock className="h-3 w-3" />
                    Voted
                  </span>
                ) : isSelected ? (
                  <span className="rounded-full bg-rose-500 px-2.5 py-1 text-xs font-bold text-white">
                    Target
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Thinking</span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      {!hasOnlineVoted && localPlayerId && (
        <button
          type="button"
          disabled={!selectedId}
          onClick={() => {
            if (!selectedId) return;
            playSound('lock');
            onCastVote(localPlayerId, selectedId);
          }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 font-display text-base font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Lock className="h-5 w-5" />
          Lock In Vote
        </button>
      )}

      {isHost && (
        <button
          type="button"
          onClick={() => {
            playSound('alert');
            onFinalizeVotes();
          }}
          className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl px-5 font-display text-sm font-bold transition ${
            allVotesLocked
              ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 shadow-glowCivilian hover:brightness-110'
              : 'border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {allVotesLocked ? 'All Votes In — Reveal Verdict' : 'End Voting Early & Reveal'}
        </button>
      )}
    </div>
  );
}

export default VotingGrid;
