import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SoundEffect = 'flip' | 'tick' | 'lock' | 'win' | 'lose' | 'alert';

interface AudioPreferencesState {
  isMuted: boolean;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
}

export const useAudioStore = create<AudioPreferencesState>()(
  persist(
    (set) => ({
      isMuted: false,
      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
      setMuted: (muted: boolean) => set({ isMuted: muted }),
    }),
    {
      name: 'imposter-audio-prefs',
    }
  )
);

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) return null;

  if (!audioContext) {
    audioContext = new AudioCtx();
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }

  return audioContext;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.12,
  endFreq?: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playSound(effect: SoundEffect): void {
  if (useAudioStore.getState().isMuted) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  switch (effect) {
    case 'flip': {
      playTone(ctx, 260, now, 0.09, 'triangle', 0.11, 520);
      playTone(ctx, 540, now + 0.04, 0.08, 'sine', 0.07, 680);
      break;
    }
    case 'tick': {
      playTone(ctx, 880, now, 0.045, 'sine', 0.06, 660);
      break;
    }
    case 'lock': {
      playTone(ctx, 330, now, 0.08, 'triangle', 0.12);
      playTone(ctx, 523.25, now + 0.07, 0.14, 'sine', 0.11);
      break;
    }
    case 'alert': {
      playTone(ctx, 587.33, now, 0.11, 'triangle', 0.11);
      playTone(ctx, 440, now + 0.11, 0.14, 'triangle', 0.1);
      break;
    }
    case 'win': {
      // Uplifting civilian triad arpeggio
      playTone(ctx, 523.25, now, 0.14, 'triangle', 0.12);
      playTone(ctx, 659.25, now + 0.09, 0.14, 'triangle', 0.12);
      playTone(ctx, 783.99, now + 0.18, 0.18, 'triangle', 0.13);
      playTone(ctx, 1046.5, now + 0.27, 0.34, 'sine', 0.14);
      break;
    }
    case 'lose': {
      // Dramatic descending imposter reveal
      playTone(ctx, 392.0, now, 0.16, 'sawtooth', 0.07, 349.23);
      playTone(ctx, 311.13, now + 0.15, 0.18, 'sawtooth', 0.07, 261.63);
      playTone(ctx, 196.0, now + 0.32, 0.38, 'triangle', 0.12, 146.83);
      break;
    }
  }
}
