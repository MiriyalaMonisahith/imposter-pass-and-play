'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  EyeOff,
  Flame,
  Layers,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  WifiOff,
} from 'lucide-react';
import { WORD_BANK, WORD_CATEGORIES } from '@/data/wordBank';
import { playSound } from '@/lib/sound';
import { CustomWordModal, loadCustomWords } from '@/components/game/CustomWordModal';
import { ApkDownloadCard } from '@/components/ui/ApkDownloadCard';
import LocalGamePage from '@/app/local/page';

const isNativeApkBuild = process.env.NEXT_PUBLIC_NATIVE_APK === '1';

export default function HomePage() {
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customWordCount, setCustomWordCount] = useState(0);

  useEffect(() => {
    setCustomWordCount(loadCustomWords().length);
  }, []);

  // Inside the Android APK, render the locked native game directly with zero web chrome or links.
  if (isNativeApkBuild) {
    return <LocalGamePage />;
  }

  return (
    <div className="space-y-7 pb-10">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="text-center sm:pt-3"
      >
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-purple-400/35 bg-purple-500/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-purple-200">
          <WifiOff className="h-3.5 w-3.5" />
          <span>100% Offline • Zero Permissions • 3–12 Players</span>
        </div>

        <h1 className="font-sans text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Find the{' '}
          <span className="bg-gradient-to-r from-purple-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent">
            Imposter
          </span>{' '}
          Among You.
        </h1>

        <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Pass one phone around the circle. Everyone sees the secret word — except the Imposter.
          Give sharp one-word clues, spot the bluff, and vote them out.
        </p>
      </motion.section>

      {/* Primary Offline Pass & Play Card */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.06 }}
        className="glass-card mx-auto max-w-2xl rounded-3xl border-purple-400/35 p-6 shadow-glowImposter sm:p-7"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300">
            <Smartphone className="h-6 w-6" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/35 bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-200">
            <Lock className="h-3 w-3" />
            Private &amp; Local
          </span>
        </div>

        <h2 className="font-sans text-2xl font-bold text-white">Pass &amp; Play</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
          Built for tables, road trips, and parties. All words, players, and scores stay strictly on
          your device.
        </p>

        <ul className="mt-4 grid grid-cols-1 gap-2.5 text-xs text-slate-300 sm:grid-cols-2">
          <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <EyeOff className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>Press &amp; Hold anti-peek role cards</span>
          </li>
          <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <Users className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>Secret Pass Ballot &amp; Group Voting</span>
          </li>
        </ul>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/local"
            onClick={() => playSound('flip')}
            className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-6 font-sans text-base font-bold text-white shadow-glowImposter transition hover:brightness-110"
          >
            <span>Start Game</span>
            <ArrowRight className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={() => setCustomModalOpen(true)}
            className="flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 font-sans text-sm font-semibold text-white transition hover:bg-white/10"
          >
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>Custom Words ({customWordCount})</span>
          </button>
        </div>
      </motion.section>

      {/* Feature Highlights */}
      <section className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-1.5 flex items-center gap-2 text-cyan-400">
            <Layers className="h-4 w-4" />
            <span className="font-sans text-sm font-bold text-white">
              {WORD_BANK.length} Word Pairs
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            {WORD_CATEGORIES.length} built-in categories stored offline inside the app.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="mb-1.5 flex items-center gap-2 text-amber-400">
            <Flame className="h-4 w-4" />
            <span className="font-sans text-sm font-bold text-white">Undercover &amp; Last Stand</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Optional decoy words plus a comeback guess when caught.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="mb-1.5 flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            <span className="font-sans text-sm font-bold text-white">Zero Tracking</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            No ads, no analytics, no accounts, and no network traffic.
          </p>
        </div>
      </section>

      {/* Verified Android APK Download */}
      <ApkDownloadCard />

      <CustomWordModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        onWordsChange={(words) => setCustomWordCount(words.length)}
      />
    </div>
  );
}
