'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Check,
  HelpCircle,
  Layers,
  LogOut,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLocalGame } from '@/hooks/useLocalGame';
import { DURATION_OPTIONS, getMaxImposters, normalizeSelectedCategories } from '@/lib/gameEngine';
import { WORD_CATEGORIES } from '@/data/wordBank';
import { RoleRevealCard } from '@/components/game/RoleRevealCard';
import { ClueRoundView } from '@/components/game/ClueRoundView';
import { VotingGrid } from '@/components/game/VotingGrid';
import { EliminationModal } from '@/components/game/EliminationModal';
import { ScoreboardView } from '@/components/game/ScoreboardView';
import { CustomWordModal, loadCustomWords } from '@/components/game/CustomWordModal';
import { RulesDrawer } from '@/components/ui/RulesDrawer';
import { playSound, useAudioStore } from '@/lib/sound';
import type { WordPair } from '@/types/game';

declare global {
  interface Window {
    AndroidGame?: {
      exitApp?: () => void;
    };
  }
}

const isNativeApkBuild = process.env.NEXT_PUBLIC_NATIVE_APK === '1';

export default function LocalGamePage() {
  const [hydrated, setHydrated] = useState(false);
  const [showCover, setShowCover] = useState(isNativeApkBuild);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [lobbyTab, setLobbyTab] = useState<'players' | 'rules'>('players');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [customWords, setCustomWords] = useState<WordPair[]>([]);

  const isMuted = useAudioStore((s) => s.isMuted);
  const toggleMute = useAudioStore((s) => s.toggleMute);

  const {
    players,
    settings,
    phase,
    roundNumber,
    revealIndex,
    turnOrder,
    currentTurnIndex,
    phaseStartedAt,
    caughtImposterId,
    roundSummary,
    addPlayer,
    removePlayer,
    updatePlayerName,
    finalizePlayerName,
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

  // Intercept Android hardware / gesture back button dispatched from MainActivity
  useEffect(() => {
    const handleNativeBack = () => {
      if (categoriesOpen) {
        setCategoriesOpen(false);
        return;
      }
      if (customModalOpen) {
        setCustomModalOpen(false);
        return;
      }
      if (rulesOpen) {
        setRulesOpen(false);
        return;
      }
      if (showCover && isNativeApkBuild) {
        setPauseOpen((prev) => !prev);
        return;
      }
      setPauseOpen((prev) => !prev);
    };

    window.addEventListener('imposter:native-back', handleNativeBack);
    return () => window.removeEventListener('imposter:native-back', handleNativeBack);
  }, [categoriesOpen, customModalOpen, rulesOpen, showCover]);

  if (!hydrated) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      </div>
    );
  }

  const maxImposters = getMaxImposters(players.length);
  const activeRevealPlayer = players[revealIndex];
  const selectedCategories = normalizeSelectedCategories(
    settings.selectedCategories,
    settings.category
  );

  const toggleCategory = (cat: string) => {
    const exists = selectedCategories.includes(cat);
    if (exists && selectedCategories.length <= 1) {
      return;
    }
    const next = exists
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    updateSettings({ selectedCategories: next });
  };

  const selectAllCategories = () => {
    const allCats =
      customWords.length > 0 ? [...WORD_CATEGORIES, 'CUSTOM'] : [...WORD_CATEGORIES];
    updateSettings({ selectedCategories: allCats });
  };

  const categorySummaryText = (() => {
    const builtInCount = selectedCategories.filter((c) => c !== 'CUSTOM').length;
    const hasCustom = selectedCategories.includes('CUSTOM');
    if (builtInCount === WORD_CATEGORIES.length && !hasCustom) {
      return `All ${WORD_CATEGORIES.length} Categories`;
    }
    if (builtInCount === WORD_CATEGORIES.length && hasCustom) {
      return `All ${WORD_CATEGORIES.length} + Custom`;
    }
    if (selectedCategories.length <= 2) {
      return selectedCategories.map((c) => (c === 'CUSTOM' ? 'Custom' : c)).join(', ');
    }
    return `${selectedCategories.length} categories selected`;
  })();

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (players.length >= 12) return;
    playSound('tick');
    addPlayer(newPlayerName);
    setNewPlayerName('');
  };

  const handleStartRound = () => {
    playSound('flip');
    startRound(loadCustomWords());
  };

  const handleExitApp = () => {
    if (window.AndroidGame?.exitApp) {
      window.AndroidGame.exitApp();
    } else {
      setPauseOpen(false);
      setShowCover(true);
      backToLobby();
    }
  };

  if (showCover && isNativeApkBuild) {
    return (
      <div className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-3xl bg-[#0F051E] p-5">
        {/* Top utility controls */}
        <div className="flex w-full shrink-0 items-center justify-between">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-slate-200"
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5 text-slate-400" />
            ) : (
              <Volume2 className="h-5 w-5 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="flex h-11 items-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-3.5 text-xs font-bold text-white"
          >
            <HelpCircle className="h-4 w-4 text-purple-300" />
            <span>Rules</span>
          </button>
        </div>

        {/* Cover Artwork */}
        <div className="flex min-h-0 flex-1 items-center justify-center py-2">
          <div className="relative aspect-square w-full max-w-[330px] overflow-hidden rounded-3xl border border-purple-400/35 shadow-[0_0_50px_-10px_rgba(168,85,247,0.55)]">
            <Image
              src="/cover.jpg"
              alt="Imposter"
              width={1024}
              height={1024}
              priority
              draggable={false}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Play CTA */}
        <div className="w-full max-w-xs shrink-0 space-y-2.5 pb-1">
          <button
            type="button"
            onClick={() => {
              playSound('flip');
              setShowCover(false);
            }}
            className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-6 text-lg font-black tracking-wide text-white shadow-[0_0_32px_-6px_rgba(192,132,252,0.7)] transition active:scale-[0.98]"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{phase !== 'LOBBY' ? 'RESUME GAME' : 'TAP TO PLAY'}</span>
          </button>
        </div>

        {pauseOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="glass-card w-full max-w-xs space-y-3 rounded-3xl p-5 text-center shadow-2xl">
              <h2 className="text-xl font-black text-white">Exit Game?</h2>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPauseOpen(false)}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 text-sm font-bold text-white"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Stay
                </button>
                <button
                  type="button"
                  onClick={handleExitApp}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/15 text-sm font-bold text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  Exit App
                </button>
              </div>
            </div>
          </div>
        )}

        <RulesDrawer isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
      </div>
    );
  }

  return (
    <div
      className={
        isNativeApkBuild
          ? 'flex h-full w-full flex-col justify-between gap-2.5 overflow-hidden'
          : 'flex w-full flex-col gap-5 pb-10'
      }
    >
      {/* Compact Game Bar */}
      <div className="glass-card flex h-12 shrink-0 items-center justify-between rounded-2xl px-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-purple-400 via-fuchsia-500 to-violet-600 p-[1px]">
            <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#1B0A36]">
              <span className="text-[11px] font-black text-white">IM</span>
            </div>
          </div>
          <div className="leading-tight">
            <span className="text-sm font-extrabold tracking-tight text-white">IMPOSTER</span>
            <span className="ml-2 rounded-full bg-purple-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-purple-200">
              {phase === 'LOBBY' ? 'Setup' : `Round ${roundNumber}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label="Game rules"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-cyan-300"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setPauseOpen(true)}
            aria-label="Pause menu"
            className="flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 text-xs font-bold text-white"
          >
            <Pause className="h-3.5 w-3.5 text-amber-300" />
            <span>Menu</span>
          </button>
        </div>
      </div>

      {/* Main Game Viewport */}
      <div className={isNativeApkBuild ? 'min-h-0 flex-1 overflow-hidden' : 'w-full'}>
        {phase === 'LOBBY' && (
          <div
            className={
              isNativeApkBuild
                ? 'flex h-full flex-col justify-between gap-2.5 overflow-hidden'
                : 'flex flex-col gap-5'
            }
          >
            {/* Mobile Tab Switcher (APK only so 12 players + all rules fit within 100dvh with zero scroll) */}
            {isNativeApkBuild && (
              <div className="grid shrink-0 grid-cols-2 gap-2 rounded-2xl border border-purple-300/15 bg-[#1B0A36]/85 p-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => setLobbyTab('players')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                    lobbyTab === 'players'
                      ? 'bg-purple-500/25 text-purple-200'
                      : 'text-slate-400'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Players ({players.length}/12)
                </button>
                <button
                  type="button"
                  onClick={() => setLobbyTab('rules')}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition ${
                    lobbyTab === 'rules'
                      ? 'bg-fuchsia-500/25 text-fuchsia-200'
                      : 'text-slate-400'
                  }`}
                >
                  <Settings2 className="h-4 w-4" />
                  Rules &amp; Deck
                </button>
              </div>
            )}

            <div
              className={
                isNativeApkBuild
                  ? 'grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12'
                  : 'grid grid-cols-1 gap-5 lg:grid-cols-12'
              }
            >
              {/* Players Roster */}
              <section
                className={`glass-card flex-col justify-between rounded-3xl p-4 lg:col-span-6 lg:flex ${
                  !isNativeApkBuild || lobbyTab === 'players' ? 'flex h-full' : 'hidden'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-emerald-400" />
                      <h2 className="text-base font-bold text-white">
                        Players ({players.length}/12)
                      </h2>
                    </div>
                    {roundNumber > 0 && (
                      <button
                        type="button"
                        onClick={resetScores}
                        className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-300"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset Scores
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleAddPlayer} className="flex gap-2">
                    <input
                      type="text"
                      value={newPlayerName}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      placeholder="Name (or leave blank for Player N)"
                      maxLength={20}
                      className="h-11 min-w-0 flex-1 rounded-xl border border-purple-300/20 bg-[#0F051E]/85 px-3 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={players.length >= 12}
                      className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-purple-500 px-3.5 text-sm font-bold text-white disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </button>
                  </form>

                  <div className="grid grid-cols-2 gap-2">
                    {players.map((player, index) => (
                      <div
                        key={player.id}
                        className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1.5"
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-slate-950"
                          style={{ backgroundColor: player.avatarColor }}
                        >
                          {index + 1}
                        </span>

                        <input
                          type="text"
                          value={player.name}
                          onChange={(e) => updatePlayerName(player.id, e.target.value)}
                          onBlur={() => finalizePlayerName(player.id)}
                          placeholder="Default name"
                          maxLength={20}
                          aria-label={`Player ${index + 1} name`}
                          className="h-8 min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 text-xs font-semibold text-white placeholder:text-slate-500 focus:border-purple-300/30 focus:bg-[#0F051E]/75 focus:outline-none"
                        />

                        {player.score > 0 && (
                          <span className="shrink-0 font-mono text-[10px] font-bold text-cyan-300">
                            {player.score}
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={players.length <= 3}
                          onClick={() => removePlayer(player.id)}
                          aria-label={`Remove ${player.name}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 disabled:opacity-25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-center text-[11px] text-slate-400">
                  Min 3 players • Tap any name to edit
                </p>
              </section>

              {/* Settings Panel */}
              <section
                className={`glass-card flex-col justify-between rounded-3xl p-4 lg:col-span-6 lg:flex ${
                  !isNativeApkBuild || lobbyTab === 'rules' ? 'flex h-full' : 'hidden'
                }`}
              >
                <div className="space-y-3">
                  {/* Imposter Count */}
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <span>Imposters</span>
                      <span className="text-slate-500">Max {maxImposters}</span>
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
                            className={`min-h-[42px] rounded-xl border text-xs font-bold transition ${
                              active
                                ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                                : 'border-white/10 bg-white/5 text-slate-300'
                            } disabled:opacity-30`}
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
                    className={`flex min-h-[54px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      settings.undercoverMode
                        ? 'border-amber-400/50 bg-amber-500/15'
                        : 'border-white/10 bg-white/[0.03]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Sparkles
                          className={`h-3.5 w-3.5 ${
                            settings.undercoverMode ? 'text-amber-400' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-bold text-white">Undercover Mode</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {settings.undercoverMode
                          ? 'Imposter gets a decoy word.'
                          : 'Imposter sees "IMPOSTER".'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        settings.undercoverMode
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {settings.undercoverMode ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  {/* Multi-Category Picker + Custom Words */}
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Categories ({selectedCategories.length} active)
                      </label>
                      <button
                        type="button"
                        onClick={() => setCustomModalOpen(true)}
                        className="text-xs font-semibold text-cyan-400"
                      >
                        + Custom ({customWords.length})
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCategoriesOpen(true)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-purple-300/20 bg-[#0F051E]/90 px-3 text-left text-xs font-semibold text-white transition hover:border-purple-400/50"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Layers className="h-4 w-4 shrink-0 text-purple-300" />
                        <span className="truncate">{categorySummaryText}</span>
                      </span>
                      <span className="shrink-0 rounded-lg bg-purple-500/25 px-2 py-1 text-[11px] font-bold text-purple-200">
                        Choose
                      </span>
                    </button>
                  </div>

                  {/* Vote Mode & Clue Mode */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Voting
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => updateSettings({ localVoteMode: 'SECRET_PASS' })}
                          className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-bold ${
                            settings.localVoteMode === 'SECRET_PASS'
                              ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          Secret
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSettings({ localVoteMode: 'GROUP_CONSENSUS' })}
                          className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-bold ${
                            settings.localVoteMode === 'GROUP_CONSENSUS'
                              ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          Group
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Clues
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => updateSettings({ clueInputMode: 'SPOKEN' })}
                          className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-bold ${
                            settings.clueInputMode === 'SPOKEN'
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          Spoken
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSettings({ clueInputMode: 'TYPED' })}
                          className={`min-h-[40px] rounded-xl border px-1.5 text-[11px] font-bold ${
                            settings.clueInputMode === 'TYPED'
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          Typed
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Timer */}
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Timer
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {DURATION_OPTIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => updateSettings({ roundDurationSec: sec })}
                          className={`min-h-[38px] rounded-xl border font-mono text-xs font-bold ${
                            settings.roundDurationSec === sec
                              ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                              : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Pinned Play Button */}
            <button
              type="button"
              disabled={players.length < 3}
              onClick={handleStartRound}
              className="flex min-h-[52px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-6 text-base font-bold text-white shadow-glowImposter transition hover:brightness-110 disabled:opacity-40"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>{roundNumber > 0 ? `Start Round ${roundNumber + 1}` : 'Play Round'}</span>
            </button>
          </div>
        )}

        {phase === 'ROLE_REVEAL' && activeRevealPlayer && (
          <div className="flex h-full flex-col justify-center gap-3 overflow-hidden">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-cyan-400">
                Player {revealIndex + 1} of {players.length}
              </p>
              <h1 className="text-xl font-black text-white">
                Pass Phone to {activeRevealPlayer.name}
              </h1>
            </div>

            <RoleRevealCard
              key={activeRevealPlayer.id}
              playerName={activeRevealPlayer.name}
              avatarColor={activeRevealPlayer.avatarColor}
              role={activeRevealPlayer.role ?? 'CIVILIAN'}
              assignedWord={activeRevealPlayer.assignedWord}
              undercoverMode={settings.undercoverMode}
              hasPeeked={activeRevealPlayer.hasPeeked}
              onPeeked={() => markPlayerPeeked(activeRevealPlayer.id)}
              onContinue={() => {
                playSound('tick');
                advanceReveal();
              }}
              continueLabel={
                revealIndex < players.length - 1
                  ? `Hide & Pass to ${players[revealIndex + 1]?.name ?? 'Next'}`
                  : 'Start Clue Round'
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

      {/* Native Pause / Exit Dialog */}
      {pauseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-xs space-y-3 rounded-3xl p-5 text-center shadow-2xl">
            <h2 className="text-xl font-black text-white">Game Menu</h2>
            <p className="text-xs text-slate-400">
              {phase === 'LOBBY' ? 'Ready to deal a round.' : `Round ${roundNumber} in progress.`}
            </p>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setPauseOpen(false)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 text-sm font-bold text-white"
              >
                <Play className="h-4 w-4 fill-current" />
                Resume
              </button>

              {phase !== 'LOBBY' && (
                <button
                  type="button"
                  onClick={() => {
                    backToLobby();
                    setPauseOpen(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 text-sm font-bold text-white"
                >
                  <Settings2 className="h-4 w-4 text-cyan-300" />
                  End Round &amp; Setup
                </button>
              )}

              {roundNumber > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    resetScores();
                    setPauseOpen(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 text-sm font-bold text-amber-300"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset All Scores
                </button>
              )}

              {isNativeApkBuild && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setPauseOpen(false);
                      setShowCover(true);
                    }}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 text-sm font-bold text-purple-200"
                  >
                    Title Cover
                  </button>

                  <button
                    type="button"
                    onClick={handleExitApp}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-500/35 bg-rose-500/15 text-sm font-bold text-rose-300"
                  >
                    <LogOut className="h-4 w-4" />
                    Exit Game
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <RulesDrawer isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />

      {/* Multi-Category Selector Modal */}
      {categoriesOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md space-y-4 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-white">Select Categories</h2>
                <p className="text-xs text-slate-400">
                  Pick 1 or more ({selectedCategories.length} selected) • Hidden during play
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCategoriesOpen(false)}
                aria-label="Close categories"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {WORD_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                      active
                        ? 'border-purple-400 bg-purple-500/25 text-white'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    <span className="truncate">{cat}</span>
                    {active && <Check className="h-4 w-4 shrink-0 text-purple-300" />}
                  </button>
                );
              })}

              {customWords.length > 0 && (
                <button
                  type="button"
                  onClick={() => toggleCategory('CUSTOM')}
                  className={`col-span-2 flex min-h-[46px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                    selectedCategories.includes('CUSTOM')
                      ? 'border-fuchsia-400 bg-fuchsia-500/25 text-white'
                      : 'border-white/10 bg-white/5 text-slate-400'
                  }`}
                >
                  <span>Custom Words ({customWords.length} pairs)</span>
                  {selectedCategories.includes('CUSTOM') && (
                    <Check className="h-4 w-4 shrink-0 text-fuchsia-300" />
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={selectAllCategories}
                className="flex min-h-[46px] items-center justify-center rounded-xl border border-white/15 bg-white/5 text-xs font-bold text-slate-200"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setCategoriesOpen(false)}
                className="flex min-h-[46px] items-center justify-center rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 text-sm font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <CustomWordModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onWordsChange={setCustomWords}
      />
    </div>
  );
}
