'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  EyeOff,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  Vote,
  X,
} from 'lucide-react';
import { useAudioStore } from '@/lib/sound';

interface RulesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesDrawer({ isOpen, onClose }: RulesDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col overflow-hidden border-l border-purple-300/15 bg-[#140729] text-white shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold tracking-tight">How to Play</h2>
                  <p className="text-[11px] text-slate-400">Quick game rules</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close rules"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-3 overflow-hidden px-4 py-3.5">
              {/* Role Cards */}
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Roles
                </h3>

                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="mb-0.5 flex items-center gap-2 text-emerald-400">
                    <ShieldCheck className="h-4 w-4" />
                    <span className="font-display text-sm font-bold">Civilian</span>
                  </div>
                  <p className="text-xs leading-snug text-slate-200">
                    Shares the exact <strong>Secret Word</strong>. Give clues that prove you belong
                    without giving the word away.
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
                  <div className="mb-0.5 flex items-center gap-2 text-rose-400">
                    <Skull className="h-4 w-4" />
                    <span className="font-display text-sm font-bold">Imposter (Classic)</span>
                  </div>
                  <p className="text-xs leading-snug text-slate-200">
                    Sees <strong>IMPOSTER</strong> with no word. Listen to others, bluff a clue,
                    and survive the vote.
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <div className="mb-0.5 flex items-center gap-2 text-amber-400">
                    <Sparkles className="h-4 w-4" />
                    <span className="font-display text-sm font-bold">Undercover Variant</span>
                  </div>
                  <p className="text-xs leading-snug text-slate-200">
                    Imposter gets a <strong>similar Decoy Word</strong> (e.g. <em>Matcha</em> vs{' '}
                    <em>Espresso</em>) on an identical card.
                  </p>
                </div>
              </section>

              {/* Turn Flow */}
              <section className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Round Flow
                </h3>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <EyeOff className="h-4 w-4 shrink-0 text-cyan-400" />
                    <p className="text-xs text-slate-200">
                      <strong>1. Hold to Peek:</strong> Release finger to hide word instantly.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <MessageSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                    <p className="text-xs text-slate-200">
                      <strong>2. 1-Word Clue:</strong> Each player gives one clue in turn order.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                    <Vote className="h-4 w-4 shrink-0 text-amber-400" />
                    <p className="text-xs text-slate-200">
                      <strong>3. Vote &amp; Last Stand:</strong> Caught imposters get 1 word guess.
                    </p>
                  </div>
                </div>
              </section>

              {/* Scoring */}
              <section className="rounded-2xl border border-white/10 bg-white/5 p-3">
                <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Scoring
                </h3>
                <ul className="space-y-1 text-xs text-slate-300">
                  <li className="flex justify-between">
                    <span>Civilians win</span>
                    <span className="font-mono font-semibold text-emerald-400">+100 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Correct vote bonus</span>
                    <span className="font-mono font-semibold text-cyan-400">+25 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Imposter survives / Last Stand</span>
                    <span className="font-mono font-semibold text-rose-400">+150 pts</span>
                  </li>
                </ul>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function AppHeader() {
  const [rulesOpen, setRulesOpen] = useState(false);
  const isMuted = useAudioStore((s) => s.isMuted);
  const toggleMute = useAudioStore((s) => s.toggleMute);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-purple-300/15 bg-[#0F051E]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl py-1 pr-2 transition hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-400 via-fuchsia-500 to-violet-600 p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#1B0A36]">
                <span className="font-display text-sm font-black tracking-tight text-white">
                  IM
                </span>
              </div>
            </div>
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                IMPOSTER
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-purple-300">
                Party Deduction
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-300/15 bg-[#1B0A36]/90 text-slate-200 transition hover:border-purple-300/35 hover:bg-[#27104d]"
            >
              {isMuted ? (
                <VolumeX className="h-5 w-5 text-slate-400" />
              ) : (
                <Volume2 className="h-5 w-5 text-purple-300" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="flex h-12 items-center gap-2 rounded-xl border border-purple-300/15 bg-[#1B0A36]/90 px-3.5 text-sm font-semibold text-white transition hover:border-purple-400/50 hover:bg-[#27104d]"
            >
              <HelpCircle className="h-4 w-4 text-purple-300" />
              <span>Rules</span>
            </button>
          </div>
        </div>
      </header>

      <RulesDrawer isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}

export default RulesDrawer;
