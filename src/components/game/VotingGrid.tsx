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
        <div className="mx-auto flex h-full w-full max-w-lg items-center justify-center">
          <div className="glass-card w-full rounded-3xl p-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              All {players.length} Secret Votes Locked!
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Place the phone in the center and reveal the verdict.
            </p>
            <button
              type="button"
              onClick={() => {
                playSound('alert');
                onFinalizeVotes();
              }}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-rose-500 px-6 text-base font-bold text-white shadow-glowImposter"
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
        <div className="mx-auto flex h-full w-full max-w-lg flex-col justify-center gap-4">
          <div className="glass-card flex items-center justify-between rounded-2xl px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Secret Ballot {localVoterIndex + 1} / {players.length}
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

          <div className="glass-card rounded-3xl p-6 text-center">
            <div
              className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full text-lg font-extrabold text-slate-950"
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
            <p className="mt-2 text-xs text-slate-400">
              Shield the screen before opening your secret ballot.
            </p>

            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setIsBallotRevealed(true);
                playSound('flip');
              }}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-5 text-base font-bold text-white shadow-glowImposter"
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
        <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between gap-3">
          <div className="glass-card flex shrink-0 items-center justify-between rounded-2xl px-4 py-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                Secret Vote • {activeVoter.name}
              </p>
              <p className="text-sm font-bold text-white">Tap who you suspect</p>
            </div>
            <span className="font-mono text-xs font-bold text-slate-400">
              {localVoterIndex + 1}/{players.length}
            </span>
          </div>

          <div className="grid flex-1 content-center grid-cols-2 gap-2">
            {players.map((suspect) => {
              const isSelf = suspect.id === activeVoter.id;
              const isSelected = selectedId === suspect.id;
              return (
                <button
                  key={suspect.id}
                  type="button"
                  disabled={isSelf}
                  onClick={() => setSelectedId(suspect.id)}
                  className={`flex min-h-[52px] items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    isSelf
                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-35'
                      : isSelected
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-glowImposter'
                        : 'border-purple-300/15 bg-[#1B0A36]/80'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-slate-950"
                      style={{ backgroundColor: suspect.avatarColor }}
                    >
                      {suspect.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{suspect.name}</p>
                      {suspect.submittedClue && (
                        <p className="truncate text-[10px] text-slate-400">
                          &ldquo;{suspect.submittedClue}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400" />
                  )}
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
            className="flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-rose-500 px-6 text-base font-bold text-white shadow-glowImposter disabled:cursor-not-allowed disabled:opacity-40"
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
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between gap-3">
        <div className="glass-card flex shrink-0 items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              <Users className="h-3.5 w-3.5" />
              <span>Group Accusation</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">Who is the Imposter?</h2>
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-base font-bold ${
              secondsLeft <= 10
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                : 'border-white/10 bg-white/5 text-cyan-300'
            }`}
          >
            <Clock className="h-4 w-4" />
            {formatClock(secondsLeft)}
          </div>
        </div>

        <div className="grid flex-1 content-center grid-cols-2 gap-2">
          {players.map((suspect) => {
            const isSelected = selectedId === suspect.id;
            return (
              <button
                key={suspect.id}
                type="button"
                onClick={() => setSelectedId(suspect.id)}
                className={`flex min-h-[52px] items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow-glowImposter'
                    : 'border-purple-300/15 bg-[#1B0A36]/80'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-slate-950"
                    style={{ backgroundColor: suspect.avatarColor }}
                  >
                    {suspect.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{suspect.name}</p>
                    {suspect.submittedClue && (
                      <p className="truncate text-[10px] text-slate-400">
                        &ldquo;{suspect.submittedClue}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
                {isSelected && (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              playSound('alert');
              onGroupConsensusVote?.(null);
            }}
            className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-slate-200"
          >
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Tie / Skip
          </button>

          <button
            type="button"
            disabled={!selectedId}
            onClick={() => {
              if (!selectedId) return;
              playSound('lock');
              onGroupConsensusVote?.(selectedId);
            }}
            className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-fuchsia-500 to-rose-500 px-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldAlert className="h-4 w-4" />
            Accuse Player
          </button>
        </div>
      </div>
    );
  }

  // --- ONLINE FALLBACK (kept compatible for type safety) ---
  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-between gap-3">
      <div className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            {hasOnlineVoted ? 'Vote Locked' : 'Select Suspect'}
          </h2>
          <p className="text-xs text-slate-400">
            {votesLockedCount}/{players.length} locked
          </p>
        </div>
        <span className="font-mono text-base font-bold text-cyan-300">
          {formatClock(secondsLeft)}
        </span>
      </div>

      <div className="grid flex-1 content-center grid-cols-2 gap-2">
        {players.map((suspect) => {
          const isSelf = suspect.id === localPlayerId;
          const isSelected = selectedId === suspect.id;
          return (
            <motion.button
              key={suspect.id}
              type="button"
              disabled={isSelf || hasOnlineVoted}
              onClick={() => setSelectedId(suspect.id)}
              className={`flex min-h-[52px] items-center justify-between rounded-xl border px-3 py-2 text-left ${
                isSelected ? 'border-fuchsia-400 bg-fuchsia-500/20' : 'border-purple-300/15 bg-[#1B0A36]/80'
              } disabled:opacity-45`}
            >
              <span className="truncate text-xs font-bold text-white">{suspect.name}</span>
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
          className="flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-sm font-bold text-slate-950 disabled:opacity-40"
        >
          Lock Vote
        </button>
      )}

      {isHost && (
        <button
          type="button"
          onClick={onFinalizeVotes}
          className={`flex min-h-[48px] w-full items-center justify-center rounded-2xl text-sm font-bold ${
            allVotesLocked
              ? 'bg-emerald-500 text-slate-950'
              : 'border border-white/15 bg-white/5 text-slate-200'
          }`}
        >
          Reveal Votes
        </button>
      )}
    </div>
  );
}

export default VotingGrid;
