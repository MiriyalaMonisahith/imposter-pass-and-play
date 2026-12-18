'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useLocalGame } from '@/hooks/useLocalGame';
import { DURATION_OPTIONS, getMaxImposters } from '@/lib/gameEngine';
import { WORD_CATEGORIES } from '@/data/wordBank';
import { RoleRevealCard } from '@/components/game/RoleRevealCard';
import { ClueRoundView } from '@/components/game/ClueRoundView';
import { VotingGrid } from '@/components/game/VotingGrid';
import { EliminationModal } from '@/components/game/EliminationModal';
import { ScoreboardView } from '@/components/game/ScoreboardView';
import { CustomWordModal, loadCustomWords } from '@/components/game/CustomWordModal';
import { playSound } from '@/lib/sound';
import type { WordPair } from '@/types/game';

export default function LocalGamePage() {
  const [hydrated, setHydrated] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customWords, setCustomWords] = useState<WordPair[]>([]);

  const {
    players,
    settings,
    phase,
    roundNumber,
    activeWordPair,
    revealIndex,
    turnOrder,
    currentTurnIndex,
    phaseStartedAt,
    caughtImposterId,
    roundSummary,
    addPlayer,
    removePlayer,
    updatePlayerName,
    updateSettings,
    startRound,
    markPlayerPeeked,
    advanceReveal,
    submitTypedClue,
    advanceSpokenTurn,
    startVoting,
    castVote,
    finalizeSecretVotes,
    resolveGroupConsensus,
    submitLastStandGuess,
    backToLobby,
    resetScores,
  } = useLocalGame();

  useEffect(() => {
    setHydrated(true);
    setCustomWords(loadCustomWords());
  }, []);

  if (!hydrated) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  const maxImposters = getMaxImposters(players.length);

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlayerName.trim()) return;
    playSound('tick');
    addPlayer(newPlayerName);
    setNewPlayerName('');
  };

  const handleStartRound = () => {
    playSound('flip');
    startRound(loadCustomWords());
  };

  // --- ACTIVE PHASES ---
  if (phase !== 'LOBBY') {
    const activeRevealPlayer = players[revealIndex];

    return (
      <div className="space-y-5 pb-10">
        {/* Compact Active Game Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              Pass &amp; Play
            </span>
            <span className="font-mono text-xs font-semibold text-slate-400">
              Round {roundNumber}
            </span>
          </div>

          <button
            type="button"
            onClick={backToLobby}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            End Round
          </button>
        </div>

        {phase === 'ROLE_REVEAL' && activeRevealPlayer && (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                Role Reveal • Player {revealIndex + 1} of {players.length}
              </p>
              <h1 className="mt-1 font-display text-2xl font-black text-white">
                Pass Phone to {activeRevealPlayer.name}
              </h1>
            </div>

            <RoleRevealCard
              key={activeRevealPlayer.id}
              playerName={activeRevealPlayer.name}
              avatarColor={activeRevealPlayer.avatarColor}
              role={activeRevealPlayer.role ?? 'CIVILIAN'}
              assignedWord={activeRevealPlayer.assignedWord}
              category={activeWordPair?.category ?? settings.category}
              undercoverMode={settings.undercoverMode}
              hasPeeked={activeRevealPlayer.hasPeeked}
              onPeeked={() => markPlayerPeeked(activeRevealPlayer.id)}
              onContinue={() => {
                playSound('tick');
                advanceReveal();
              }}
              continueLabel={
                revealIndex < players.length - 1
                  ? `Hide & Pass to ${players[revealIndex + 1]?.name ?? 'Next Player'}`
                  : 'All Peeked — Start Clue Round'
              }
            />
          </div>
        )}

        {phase === 'CLUE_ROUND' && (
          <ClueRoundView
            players={players}
            turnOrder={turnOrder}
            currentTurnIndex={currentTurnIndex}
            clueInputMode={settings.clueInputMode}
            category={activeWordPair?.category ?? settings.category}
            isLocalMode={true}
            isHost={true}
            onSubmitClue={submitTypedClue}
            onAdvanceSpokenTurn={advanceSpokenTurn}
            onProceedToVote={startVoting}
          />
        )}

        {phase === 'DISCUSSION_VOTE' && (
          <VotingGrid
            mode="local"
            players={players}
            localVoteMode={settings.localVoteMode}
            roundDurationSec={settings.roundDurationSec}
            phaseStartedAt={phaseStartedAt}
            isHost={true}
            onCastVote={castVote}
            onFinalizeVotes={finalizeSecretVotes}
            onGroupConsensusVote={resolveGroupConsensus}
          />
        )}

        {phase === 'LAST_STAND' && caughtImposterId && (
          <EliminationModal
            mode="local"
            players={players}
            caughtImposterId={caughtImposterId}
            isHost={true}
            undercoverMode={settings.undercoverMode}
            onSubmitLastStand={submitLastStandGuess}
          />
        )}

        {phase === 'ROUND_RESULT' && roundSummary && (
          <ScoreboardView
            mode="local"
            roundNumber={roundNumber}
            players={players}
            summary={roundSummary}
            isHost={true}
            undercoverMode={settings.undercoverMode}
            onPlayNextRound={handleStartRound}
            onBackToSettings={backToLobby}
          />
        )}
      </div>
    );
  }

  // --- LOBBY / SETUP PHASE ---
  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Mode Selector
          </Link>
          <h1 className="font-display text-3xl font-black tracking-tight text-white">
            Pass &amp; Play Setup
          </h1>
        </div>

        {roundNumber > 0 && (
          <button
            type="button"
            onClick={resetScores}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Scores
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Players Roster */}
        <section className="glass-card rounded-3xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-white">
                Players ({players.length}/12)
              </h2>
            </div>
            <span className="text-xs text-slate-400">Min 3 players</span>
          </div>

          <form onSubmit={handleAddPlayer} className="mb-4 flex gap-2">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Add player name..."
              maxLength={20}
              className="h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#020228]/75 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newPlayerName.trim() || players.length >= 12}
              className="flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl bg-cyan-500 px-4 text-sm font-bold text-slate-950 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          <div className="space-y-2">
            {players.map((player, index) => (
              <div
                key={player.id}
                className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-slate-950"
                  style={{ backgroundColor: player.avatarColor }}
                >
                  {index + 1}
                </span>

                <input
                  type="text"
                  value={player.name}
                  onChange={(e) => updatePlayerName(player.id, e.target.value)}
                  maxLength={20}
                  aria-label={`Player ${index + 1} name`}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 font-display text-sm font-semibold text-white transition focus:border-white/20 focus:bg-[#020228]/60 focus:outline-none"
                />

                {player.score > 0 && (
                  <span className="shrink-0 font-mono text-xs font-bold text-cyan-300">
                    {player.score}p
                  </span>
                )}

                <button
                  type="button"
                  disabled={players.length <= 3}
                  onClick={() => removePlayer(player.id)}
                  aria-label={`Remove ${player.name}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Settings Panel */}
        <section className="glass-card flex flex-col justify-between rounded-3xl p-5 lg:col-span-6">
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display text-lg font-bold text-white">Game Rules</h2>
            </div>

            {/* Imposter Count */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
                <span>Imposters</span>
                <span className="text-slate-500">Max {maxImposters} for {players.length} players</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map((count) => {
                  const disabled = count > maxImposters;
                  const active = settings.imposterCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      disabled={disabled}
                      onClick={() => updateSettings({ imposterCount: count })}
                      className={`min-h-[48px] rounded-xl border font-display text-sm font-bold transition ${
                        active
                          ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      } disabled:cursor-not-allowed disabled:opacity-30`}
                    >
                      {count} {count === 1 ? 'Imposter' : 'Imposters'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Undercover Mode */}
            <button
              type="button"
              onClick={() => updateSettings({ undercoverMode: !settings.undercoverMode })}
              className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                settings.undercoverMode
                  ? 'border-amber-400/50 bg-amber-500/15'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/20'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles
                    className={`h-4 w-4 ${
                      settings.undercoverMode ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="font-display text-sm font-bold text-white">
                    Undercover Mode
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {settings.undercoverMode
                    ? 'ON: Imposter gets a sneaky Decoy Word instead of "IMPOSTER".'
                    : 'OFF: Imposter sees "IMPOSTER" and has no word.'}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                  settings.undercoverMode
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.undercoverMode ? 'ON' : 'OFF'}
              </span>
            </button>

            {/* Category + Custom Words */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Word Category
                </label>
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(true)}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  + Custom Words ({customWords.length})
                </button>
              </div>

              <select
                value={settings.category}
                onChange={(e) => updateSettings({ category: e.target.value })}
                className="h-12 w-full rounded-xl border border-white/15 bg-[#020228]/90 px-3.5 text-sm font-medium text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="ALL">All Categories (270+ Pairs)</option>
                <option value="CUSTOM" disabled={customWords.length === 0}>
                  Custom Word Bank ({customWords.length} pairs)
                </option>
                {WORD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Vote Mode & Clue Mode */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Voting Style
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSettings({ localVoteMode: 'SECRET_PASS' })}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition ${
                      settings.localVoteMode === 'SECRET_PASS'
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Secret Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ localVoteMode: 'GROUP_CONSENSUS' })}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition ${
                      settings.localVoteMode === 'GROUP_CONSENSUS'
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Group Tap
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Clue Delivery
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSettings({ clueInputMode: 'SPOKEN' })}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition ${
                      settings.clueInputMode === 'SPOKEN'
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Spoken Aloud
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ clueInputMode: 'TYPED' })}
                    className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition ${
                      settings.clueInputMode === 'TYPED'
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    Typed In App
                  </button>
                </div>
              </div>
            </div>

            {/* Timer */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Discussion Timer
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {DURATION_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => updateSettings({ roundDurationSec: sec })}
                    className={`min-h-[44px] rounded-xl border font-mono text-xs font-bold transition ${
                      settings.roundDurationSec === sec
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={players.length < 3}
            onClick={handleStartRound}
            className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 font-display text-base font-bold text-slate-950 shadow-glowCivilian transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{roundNumber > 0 ? `Start Round ${roundNumber + 1}` : 'Deal Secret Words'}</span>
          </button>
        </section>
      </div>

      {/* Quick Tip */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>
          Progress is saved automatically on this device — refreshing the page won&apos;t lose your
          round or leaderboard scores.
        </span>
      </div>

      <CustomWordModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onWordsChange={setCustomWords}
      />
    </div>
  );
}
