export type GameMode = 'local' | 'online';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'CLUE_ROUND'
  | 'DISCUSSION_VOTE'
  | 'LAST_STAND'
  | 'ROUND_RESULT';

export type ClueInputMode = 'SPOKEN' | 'TYPED';
export type LocalVoteMode = 'SECRET_PASS' | 'GROUP_CONSENSUS';

export interface WordPair {
  id: string;
  category: string;
  civilianWord: string;
  decoyWord: string; // Used when undercoverMode === true
}

export interface RoomSettings {
  imposterCount: number;         // 1 to 3 (validated against player count)
  undercoverMode: boolean;       // true = Imposter gets decoyWord; false = Imposter sees "IMPOSTER"
  roundDurationSec: number;      // 30, 60, 90, 120, 180
  category: string;              // Legacy summary: 'ALL' | 'CUSTOM' | specific category name
  selectedCategories?: string[]; // Multi-category selection pool
  clueInputMode: ClueInputMode;  // Online mode: spoken aloud vs. typed in app
  localVoteMode: LocalVoteMode;  // Local mode: pass-and-vote vs. group tap
}

export interface Player {
  id: string;
  name: string;
  isCustomName?: boolean;
  avatarColor: string;
  isHost: boolean;
  isConnected: boolean;
  score: number;
  role?: 'CIVILIAN' | 'IMPOSTER';
  assignedWord?: string | null;
  hasPeeked: boolean;
  submittedClue?: string;
  votedForId?: string | null;
  isEliminated?: boolean;
}

export interface RoundSummary {
  eliminatedPlayerId: string | null;
  wasTie: boolean;
  winner: 'CIVILIANS' | 'IMPOSTER';
  winReason: 'IMPOSTER_CAUGHT' | 'IMPOSTER_SURVIVED' | 'LAST_STAND_GUESSED' | 'TIE_SURVIVAL';
  civilianWord: string;
  decoyWord: string;
  lastStandGuess?: string;
}

export interface VoteTallyResult {
  counts: Record<string, number>;
  topPlayerIds: string[];
  totalVotes: number;
  eliminatedPlayerId: string | null;
  wasTie: boolean;
}

export interface OnlineGameState {
  roomCode: string;
  roundNumber: number;
  phase: GamePhase;
  settings: RoomSettings;
  players: Player[];
  activeWordPair: WordPair | null;
  turnOrder: string[];
  currentTurnIndex: number;
  phaseStartedAt: number | null;
  phaseDurationSec: number;
  caughtImposterId: string | null;
  roundSummary: RoundSummary | null;
  usedWordIds: string[];
  stateVersion: number;
}
