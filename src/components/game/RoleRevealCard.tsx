'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff, Fingerprint, ShieldCheck, Skull } from 'lucide-react';
import { playSound } from '@/lib/sound';

interface RoleRevealCardProps {
  playerName: string;
  avatarColor: string;
  role: 'CIVILIAN' | 'IMPOSTER';
  assignedWord: string | null | undefined;
  category: string;
  undercoverMode: boolean;
  hasPeeked: boolean;
  onPeeked: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  helperText?: string;
}

export function RoleRevealCard({
  playerName,
  avatarColor,
  role,
  assignedWord,
  category,
  undercoverMode,
  hasPeeked,
  onPeeked,
  onContinue,
  continueLabel = 'Hide & Continue',
  helperText,
}: RoleRevealCardProps) {
  const [isPeeking, setIsPeeking] = useState(false);

  const isBlindImposter = role === 'IMPOSTER' && !undercoverMode;

  const startPeek = () => {
    if (!isPeeking) {
      setIsPeeking(true);
      playSound('flip');
      if (!hasPeeked) {
        onPeeked();
      }
    }
  };

  const stopPeek = () => {
    if (isPeeking) {
      setIsPeeking(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center">
      {/* Player identity header */}
      <div className="mb-4 flex items-center gap-3 rounded-full border border-purple-300/15 bg-[#1B0A36]/90 px-4 py-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-slate-950"
          style={{ backgroundColor: avatarColor }}
        >
          {playerName.slice(0, 2).toUpperCase()}
        </span>
        <span className="font-display text-sm font-bold text-white">{playerName}</span>
        {hasPeeked && (
          <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            Peeked
          </span>
        )}
      </div>

      {/* 3D Hold-to-Peek Card */}
      <div className="perspective-1200 w-full">
        <motion.div
          role="button"
          tabIndex={0}
          aria-label="Press and hold to reveal your secret role"
          onPointerDown={(e) => {
            e.preventDefault();
            startPeek();
          }}
          onPointerUp={stopPeek}
          onPointerLeave={stopPeek}
          onPointerCancel={stopPeek}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault();
              startPeek();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              stopPeek();
            }
          }}
          animate={{ rotateY: isPeeking ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="preserve-3d relative h-[265px] w-full cursor-pointer touch-none select-none focus:outline-none sm:h-[320px]"
        >
          {/* Front Face (Concealed) */}
          <div className="backface-hidden glass-card absolute inset-0 flex flex-col items-center justify-between rounded-3xl p-6 text-center shadow-2xl">
            <div className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400">
              <span>Classified</span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-cyan-300">
                {category === 'ALL' ? 'Mixed Topics' : category}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-purple-400/40 bg-purple-500/15 text-purple-300 shadow-glowImposter"
              >
                <Fingerprint className="h-10 w-10" />
              </motion.div>
              <p className="font-display text-xl font-bold tracking-tight text-white">
                Press &amp; Hold to Peek
              </p>
              <p className="mt-1.5 max-w-[240px] text-xs leading-relaxed text-slate-400">
                Keep screen shielded. Lifting your finger immediately hides your secret word.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300">
              <EyeOff className="h-3.5 w-3.5 text-slate-400" />
              <span>Hold anywhere on card</span>
            </div>
          </div>

          {/* Back Face (Revealed while held) */}
          <div
            style={{ transform: 'rotateY(180deg)' }}
            className={`backface-hidden absolute inset-0 flex flex-col items-center justify-between rounded-3xl border p-6 text-center shadow-2xl backdrop-blur-md ${
              isBlindImposter
                ? 'border-fuchsia-500/50 bg-gradient-to-b from-[#2e093d]/95 to-[#1B0A36]/95 shadow-glowImposter'
                : 'border-cyan-400/45 bg-gradient-to-b from-[#0b2a3b]/95 to-[#1B0A36]/95 shadow-glowCivilian'
            }`}
          >
            <div className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wider">
              <span className={isBlindImposter ? 'text-rose-400' : 'text-emerald-400'}>
                {isBlindImposter ? 'Infiltrator' : 'Secret Word'}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300">
                {category === 'ALL' ? 'Party Deck' : category}
              </span>
            </div>

            {isBlindImposter ? (
              <div className="flex flex-col items-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
                  <Skull className="h-9 w-9" />
                </div>
                <p className="font-display text-3xl font-black tracking-wide text-rose-400">
                  IMPOSTER
                </p>
                <p className="mt-3 max-w-[260px] text-xs leading-relaxed text-slate-300">
                  You have no word. Listen to everyone&apos;s clues, improvise a convincing clue,
                  and avoid suspicion!
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <div className="mb-3 flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{undercoverMode ? 'Your Word' : 'Civilian'}</span>
                </div>
                <p className="font-display text-3xl font-black tracking-tight text-white sm:text-4xl">
                  {assignedWord}
                </p>
                <p className="mt-3 max-w-[260px] text-xs leading-relaxed text-slate-300">
                  Give a clever 1-word clue that proves you know the word without giving it away.
                </p>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
              <Eye className="h-3.5 w-3.5" />
              <span>Release to conceal</span>
            </div>
          </div>
        </motion.div>
      </div>

      {helperText && <p className="mt-4 text-center text-xs text-slate-400">{helperText}</p>}

      {onContinue && (
        <button
          type="button"
          disabled={!hasPeeked || isPeeking}
          onClick={onContinue}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-500 px-5 font-display text-base font-bold text-white shadow-glowImposter transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {hasPeeked ? continueLabel : 'Hold card above to peek first'}
        </button>
      )}
    </div>
  );
}

export default RoleRevealCard;
