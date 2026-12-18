import type {
  Player,
  RoomSettings,
  RoundSummary,
  VoteTallyResult,
  WordPair,
} from '@/types/game';
import { WORD_BANK, WORD_CATEGORIES } from '@/data/wordBank';

export const AVATAR_COLORS: string[] = [
  '#10b981', // emerald
  '#06b6d4', // cyan
  '#8b5cf6', // violet
  '#f59e0b', // amber
  '#f43f5e', // rose
  '#3b82f6', // blue
  '#ec4899', // pink
  '#14b8a6', // teal
  '#eab308', // yellow
  '#6366f1', // indigo
  '#84cc16', // lime
  '#f97316', // orange
];

export const DEFAULT_SETTINGS: RoomSettings = {
  imposterCount: 1,
  undercoverMode: false,
  roundDurationSec: 90,
  category: 'ALL',
  selectedCategories: [...WORD_CATEGORIES],
  clueInputMode: 'SPOKEN',
  localVoteMode: 'SECRET_PASS',
};

export const DURATION_OPTIONS = [30, 60, 90, 120, 180] as const;

const VALID_CATEGORY_SET = new Set<string>([...WORD_CATEGORIES, 'CUSTOM']);

export function normalizeSelectedCategories(
  selectedCategories?: string[],
  fallbackCategory?: string
): string[] {
  const raw =
    selectedCategories && selectedCategories.length > 0
      ? selectedCategories
      : fallbackCategory === 'CUSTOM'
        ? ['CUSTOM']
        : fallbackCategory && fallbackCategory !== 'ALL'
          ? [fallbackCategory]
          : [...WORD_CATEGORIES];

  const unique = Array.from(new Set(raw.filter((cat) => VALID_CATEGORY_SET.has(cat))));
  return unique.length > 0 ? unique : [...WORD_CATEGORIES];
}

export function getMaxImposters(playerCount: number): number {
  if (playerCount >= 8) return 3;
  if (playerCount >= 5) return 2;
  return 1;
}

export function validateSettings(settings: RoomSettings, playerCount: number): RoomSettings {
  const maxImposters = getMaxImposters(playerCount);
  const imposterCount = Math.min(Math.max(1, settings.imposterCount), maxImposters);
  const roundDurationSec = DURATION_OPTIONS.includes(
    settings.roundDurationSec as (typeof DURATION_OPTIONS)[number]
  )
    ? settings.roundDurationSec
    : 90;
  const selectedCategories = normalizeSelectedCategories(
    settings.selectedCategories,
    settings.category
  );
  const category =
    selectedCategories.length >= WORD_CATEGORIES.length
      ? 'ALL'
      : (selectedCategories[0] ?? 'ALL');

  return {
    ...settings,
    imposterCount,
    roundDurationSec,
    selectedCategories,
    category,
  };
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

export function selectWordPair(
  categoryOrList: string | string[],
  customWords: WordPair[],
  usedIds: string[] = []
): WordPair {
  let pool: WordPair[];

  if (Array.isArray(categoryOrList)) {
    const selectedSet = new Set(categoryOrList);
    const builtIn = WORD_BANK.filter((pair) => selectedSet.has(pair.category));
    const custom = selectedSet.has('CUSTOM') ? customWords : [];
    const combined = [...builtIn, ...custom];
    pool = combined.length > 0 ? combined : WORD_BANK;
  } else if (categoryOrList === 'CUSTOM') {
    pool = customWords.length > 0 ? customWords : WORD_BANK;
  } else if (categoryOrList === 'ALL') {
    pool = [...WORD_BANK, ...customWords];
  } else {
    const filtered = WORD_BANK.filter((pair) => pair.category === categoryOrList);
    pool = filtered.length > 0 ? filtered : WORD_BANK;
  }

  const usedSet = new Set(usedIds);
  const freshPool = pool.filter((pair) => !usedSet.has(pair.id));
  const candidates = freshPool.length > 0 ? freshPool : pool;

  const index = Math.floor(Math.random() * candidates.length);
  return candidates[index] ?? WORD_BANK[0]!;
}

export function assignRolesAndWords(
  players: Player[],
  wordPair: WordPair,
  settings: RoomSettings
): Player[] {
  const validSettings = validateSettings(settings, players.length);
  const shuffledIds = shuffleArray(players.map((p) => p.id));
  const imposterIds = new Set(shuffledIds.slice(0, validSettings.imposterCount));

  return players.map((player) => {
    const isImposter = imposterIds.has(player.id);
    return {
      ...player,
      role: isImposter ? 'IMPOSTER' : 'CIVILIAN',
      assignedWord: isImposter
        ? validSettings.undercoverMode
          ? wordPair.decoyWord
          : null
        : wordPair.civilianWord,
      hasPeeked: false,
      submittedClue: undefined,
      votedForId: null,
      isEliminated: false,
    };
  });
}

export function buildTurnOrder(players: Player[]): string[] {
  return shuffleArray(players.map((p) => p.id));
}

export function tallyVotes(players: Player[]): VoteTallyResult {
  const counts: Record<string, number> = {};
  for (const p of players) {
    counts[p.id] = 0;
  }

  const validIds = new Set(players.map((p) => p.id));
  let totalVotes = 0;

  for (const voter of players) {
    if (voter.votedForId && validIds.has(voter.votedForId)) {
      counts[voter.votedForId] = (counts[voter.votedForId] ?? 0) + 1;
      totalVotes += 1;
    }
  }

  let maxVotes = 0;
  for (const count of Object.values(counts)) {
    if (count > maxVotes) maxVotes = count;
  }

  if (maxVotes === 0) {
    return {
      counts,
      topPlayerIds: [],
      totalVotes: 0,
      eliminatedPlayerId: null,
      wasTie: true,
    };
  }

  const topPlayerIds = Object.entries(counts)
    .filter(([, count]) => count === maxVotes)
    .map(([id]) => id);

  const wasTie = topPlayerIds.length > 1;
  return {
    counts,
    topPlayerIds,
    totalVotes,
    eliminatedPlayerId: wasTie ? null : (topPlayerIds[0] ?? null),
    wasTie,
  };
}

export function normalizeGuess(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/^(a|an|the)\s+/i, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ');
}

export function isLastStandGuessCorrect(guess: string, civilianWord: string): boolean {
  const normGuess = normalizeGuess(guess);
  const normTarget = normalizeGuess(civilianWord);

  if (!normGuess || !normTarget) return false;
  if (normGuess === normTarget) return true;

  // Allow simple singular/plural variance
  if (`${normGuess}s` === normTarget || `${normTarget}s` === normGuess) {
    return true;
  }

  return false;
}

export interface VoteResolution {
  tally: VoteTallyResult;
  needsLastStand: boolean;
  caughtImposterId: string | null;
  summary: RoundSummary | null;
}

export function resolveVoteOutcome(
  players: Player[],
  wordPair: WordPair
): VoteResolution {
  const tally = tallyVotes(players);

  if (tally.wasTie || !tally.eliminatedPlayerId) {
    return {
      tally,
      needsLastStand: false,
      caughtImposterId: null,
      summary: {
        eliminatedPlayerId: null,
        wasTie: true,
        winner: 'IMPOSTER',
        winReason: 'TIE_SURVIVAL',
        civilianWord: wordPair.civilianWord,
        decoyWord: wordPair.decoyWord,
      },
    };
  }

  const accused = players.find((p) => p.id === tally.eliminatedPlayerId);
  if (!accused) {
    return {
      tally,
      needsLastStand: false,
      caughtImposterId: null,
      summary: {
        eliminatedPlayerId: null,
        wasTie: true,
        winner: 'IMPOSTER',
        winReason: 'TIE_SURVIVAL',
        civilianWord: wordPair.civilianWord,
        decoyWord: wordPair.decoyWord,
      },
    };
  }

  if (accused.role === 'IMPOSTER') {
    return {
      tally,
      needsLastStand: true,
      caughtImposterId: accused.id,
      summary: null,
    };
  }

  return {
    tally,
    needsLastStand: false,
    caughtImposterId: null,
    summary: {
      eliminatedPlayerId: accused.id,
      wasTie: false,
      winner: 'IMPOSTER',
      winReason: 'IMPOSTER_SURVIVED',
      civilianWord: wordPair.civilianWord,
      decoyWord: wordPair.decoyWord,
    },
  };
}

export function buildLastStandSummary(
  caughtImposterId: string,
  guess: string,
  wordPair: WordPair
): RoundSummary {
  const trimmedGuess = guess.trim();
  const guessedCorrectly = isLastStandGuessCorrect(trimmedGuess, wordPair.civilianWord);

  return {
    eliminatedPlayerId: caughtImposterId,
    wasTie: false,
    winner: guessedCorrectly ? 'IMPOSTER' : 'CIVILIANS',
    winReason: guessedCorrectly ? 'LAST_STAND_GUESSED' : 'IMPOSTER_CAUGHT',
    civilianWord: wordPair.civilianWord,
    decoyWord: wordPair.decoyWord,
    lastStandGuess: trimmedGuess || undefined,
  };
}

export function applyRoundScores(players: Player[], summary: RoundSummary): Player[] {
  return players.map((player) => {
    const isImposter = player.role === 'IMPOSTER';
    let pointsEarned = 0;

    if (summary.winner === 'CIVILIANS') {
      if (!isImposter) {
        pointsEarned += 100;
        if (summary.eliminatedPlayerId && player.votedForId === summary.eliminatedPlayerId) {
          pointsEarned += 25;
        }
      }
    } else {
      if (isImposter) {
        pointsEarned += 150;
      }
    }

    return {
      ...player,
      score: player.score + pointsEarned,
      isEliminated: player.id === summary.eliminatedPlayerId,
    };
  });
}

export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function pickNextAvatarColor(existingPlayers: Player[]): string {
  const used = new Set(existingPlayers.map((p) => p.avatarColor));
  const available = AVATAR_COLORS.find((color) => !used.has(color));
  return available ?? AVATAR_COLORS[existingPlayers.length % AVATAR_COLORS.length]!;
}

export function inferIsCustomName(player: Pick<Player, 'name' | 'isCustomName'>): boolean {
  if (typeof player.isCustomName === 'boolean') {
    return player.isCustomName;
  }
  return !/^Player\s+\d+$/i.test(player.name.trim());
}

export function resequenceDefaultPlayerNames(players: Player[]): Player[] {
  const customNamesLower = new Set<string>();
  const normalized = players.map((p) => {
    const isCustom = inferIsCustomName(p);
    const trimmed = p.name.trim();
    if (isCustom && trimmed) {
      customNamesLower.add(trimmed.toLowerCase());
    }
    return {
      ...p,
      isCustomName: isCustom,
    };
  });

  let nextNumber = 1;
  return normalized.map((player) => {
    if (player.isCustomName && player.name.trim()) {
      return player;
    }

    while (customNamesLower.has(`player ${nextNumber}`)) {
      nextNumber += 1;
    }

    const defaultName = `Player ${nextNumber}`;
    nextNumber += 1;

    return {
      ...player,
      name: defaultName,
      isCustomName: false,
    };
  });
}
