import type { CaseDefinition, Locale, PlayerCard } from '../case/case-definition';

export type GamePhase =
  | 'home'
  | 'setup'
  | 'case-selection'
  | 'briefing'
  | 'assignment'
  | 'investigation'
  | 'accusation'
  | 'solution';

export interface GameState {
  phase: GamePhase;
  locale: Locale;
  playerCount: number;
  caseDefinition: CaseDefinition | null;
  roomId: string | null;
  activePlayerSlot: number | null;
  revealedCard: PlayerCard | null;
  claimedSlots: boolean[];
  startedAt: number | null;
  solvedAt: number | null;
}

export const createInitialGameState = (locale: Locale = 'en'): GameState => ({
  phase: 'home',
  locale,
  playerCount: 5,
  caseDefinition: null,
  roomId: null,
  activePlayerSlot: null,
  revealedCard: null,
  claimedSlots: [],
  startedAt: null,
  solvedAt: null
});
