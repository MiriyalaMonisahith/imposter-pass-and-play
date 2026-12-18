'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Sparkles, Trash2, X } from 'lucide-react';
import type { WordPair } from '@/types/game';

const STORAGE_KEY = 'imposter-custom-words';

export function loadCustomWords(): WordPair[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WordPair =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as WordPair).id === 'string' &&
        typeof (item as WordPair).civilianWord === 'string' &&
        typeof (item as WordPair).decoyWord === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCustomWords(words: WordPair[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  } catch {
    // Ignore storage quota errors
  }
}

interface CustomWordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onWordsChange?: (words: WordPair[]) => void;
}

export function CustomWordModal({ isOpen, onClose, onWordsChange }: CustomWordModalProps) {
  const [words, setWords] = useState<WordPair[]>([]);
  const [civilianWord, setCivilianWord] = useState('');
  const [decoyWord, setDecoyWord] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const loaded = loadCustomWords();
      setWords(loaded);
      setError('');
    }
  }, [isOpen]);

  const syncWords = (next: WordPair[]) => {
    setWords(next);
    saveCustomWords(next);
    onWordsChange?.(next);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const civ = civilianWord.trim();
    const dec = decoyWord.trim();

    if (!civ) {
      setError('Enter a Civilian secret word.');
      return;
    }

    const effectiveDecoy = dec || `${civ} (Alt)`;
    if (civ.toLowerCase() === effectiveDecoy.toLowerCase()) {
      setError('Decoy word must be different from the Civilian word.');
      return;
    }

    const newPair: WordPair = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'CUSTOM',
      civilianWord: civ,
      decoyWord: effectiveDecoy,
    };

    syncWords([newPair, ...words]);
    setCivilianWord('');
    setDecoyWord('');
    setError('');
  };

  const handleDelete = (id: string) => {
    syncWords(words.filter((w) => w.id !== id));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="glass-card relative z-10 flex max-h-[85dvh] w-full max-w-md flex-col rounded-3xl shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Custom Word Bank</h2>
                  <p className="text-xs text-slate-400">Saved locally on this device</p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close custom words modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-3 border-b border-white/10 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Civilian Word
                </label>
                <input
                  type="text"
                  value={civilianWord}
                  onChange={(e) => setCivilianWord(e.target.value)}
                  placeholder="e.g. Bubble Tea"
                  maxLength={40}
                  className="h-12 w-full rounded-xl border border-purple-300/20 bg-[#0F051E]/80 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Undercover Decoy Word{' '}
                  <span className="font-normal lowercase text-slate-500">(for Undercover mode)</span>
                </label>
                <input
                  type="text"
                  value={decoyWord}
                  onChange={(e) => setDecoyWord(e.target.value)}
                  placeholder="e.g. Iced Coffee"
                  maxLength={40}
                  className="h-12 w-full rounded-xl border border-purple-300/20 bg-[#0F051E]/80 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none"
                />
              </div>

              {error && <p className="text-xs font-medium text-rose-400">{error}</p>}

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 px-4 text-sm font-bold text-white transition hover:brightness-110"
              >
                <Plus className="h-4 w-4" />
                Add Word Pair
              </button>
            </form>

            <div className="flex-1 overflow-y-auto p-5">
              {words.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-8 text-center">
                  <p className="text-sm font-medium text-slate-300">No custom words yet</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Add inside jokes, friend names, or custom themes above.
                  </p>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {words.map((pair) => (
                    <li
                      key={pair.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-emerald-300">
                          {pair.civilianWord}
                        </p>
                        <p className="truncate text-xs text-amber-300/80">
                          Decoy: {pair.decoyWord}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(pair.id)}
                        aria-label={`Delete ${pair.civilianWord}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default CustomWordModal;
