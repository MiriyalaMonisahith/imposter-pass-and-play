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
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#071126] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold tracking-tight">How to Play</h2>
                  <p className="text-xs text-slate-400">2-minute party briefing</p>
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

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              {/* Role Cards */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  The Roles
                </h3>

                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div className="mb-1.5 flex items-center gap-2 text-emerald-400">
                    <ShieldCheck className="h-5 w-5" />
                    <span className="font-display font-bold">Civilian</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    Every Civilian shares the exact same <strong>Secret Word</strong>. Give clues
                    subtle enough to prove you belong, without handing the word to the Imposter.
                  </p>
                </div>

                <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                  <div className="mb-1.5 flex items-center gap-2 text-rose-400">
                    <Skull className="h-5 w-5" />
                    <span className="font-display font-bold">Imposter (Classic)</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    You see <strong>IMPOSTER</strong> with no word. Listen to everyone else&apos;s
                    clues, improvise a believable answer, and blend in to survive the vote.
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <div className="mb-1.5 flex items-center gap-2 text-amber-400">
                    <Sparkles className="h-5 w-5" />
                    <span className="font-display font-bold">Undercover Variant</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    When Undercover Mode is ON, the Imposter receives a{' '}
                    <strong>similar Decoy Word</strong> (e.g. <em>Matcha</em> instead of{' '}
                    <em>Espresso</em>) and their card looks identical to a Civilian&apos;s!
                  </p>
                </div>
              </section>

              {/* Turn Flow */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Round Flow
                </h3>
                <div className="space-y-2.5">
                  <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
                    <div>
                      <p className="text-sm font-semibold text-white">1. Press &amp; Hold to Peek</p>
                      <p className="text-xs text-slate-400">
                        Hold your card to check your role. Lifting your finger instantly hides it
                        so nobody nearby can peek.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <MessageSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-sm font-semibold text-white">2. One-Word Clue Round</p>
                      <p className="text-xs text-slate-400">
                        Going in turn order, each player says (or types) one clue related to the
                        secret word. Never say the word itself!
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
                    <Vote className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                    <div>
                      <p className="text-sm font-semibold text-white">3. Debate, Vote &amp; Last Stand</p>
                      <p className="text-xs text-slate-400">
                        Vote out the suspect. Ties or wrong votes let the Imposter win! If the
                        Imposter is caught, they get <strong>one Last Stand guess</strong> at the
                        Civilians&apos; word to steal victory.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Scoring */}
              <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Scoring
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  <li className="flex justify-between">
                    <span>Civilians win the round</span>
                    <span className="font-mono font-semibold text-emerald-400">+100 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Bonus for voting the Imposter</span>
                    <span className="font-mono font-semibold text-cyan-400">+25 pts</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Imposter survives or wins Last Stand</span>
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
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#020228]/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl py-1 pr-2 transition hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-cyan-500 to-rose-500 p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0a192f]">
                <span className="font-display text-sm font-black tracking-tight text-white">
                  IM
                </span>
              </div>
            </div>
            <div className="leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                IMPOSTER
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-cyan-400">
                Party Deduction
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-[#0a192f]/90 text-slate-200 transition hover:border-white/25 hover:bg-[#0f2442]"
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
              className="flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-[#0a192f]/90 px-3.5 text-sm font-semibold text-white transition hover:border-cyan-400/40 hover:bg-[#0f2442]"
            >
              <HelpCircle className="h-4 w-4 text-cyan-400" />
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
