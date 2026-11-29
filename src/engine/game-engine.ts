import type { GamePhase, GameState } from '../domain/game/game-state';
import { createStateManager, type StateManager } from './state-manager';

export type GameAction =
  | { type: 'START_SETUP' }
  | { type: 'SELECT_CASE'; caseDefinition: NonNullable<GameState['caseDefinition']> }
  | { type: 'SET_PLAYER_COUNT'; playerCount: number }
  | { type: 'OPEN_BRIEFING' }
  | { type: 'OPEN_ASSIGNMENT' }
  | { type: 'CLAIM_SLOT'; playerSlot: number }
  | { type: 'START_INVESTIGATION'; startedAt?: number }
  | { type: 'REVEAL_CARD'; playerSlot: number; card: NonNullable<GameState['revealedCard']> }
  | { type: 'HIDE_CARD' }
  | { type: 'OPEN_ACCUSATION' }
  | { type: 'SHOW_SOLUTION'; solvedAt?: number };

const transitionTable: Partial<Record<GamePhase, Partial<Record<GameAction['type'], GamePhase>>>> = {
  home: { START_SETUP: 'setup' },
  setup: { SELECT_CASE: 'case-selection', SET_PLAYER_COUNT: 'setup' },
  'case-selection': { OPEN_BRIEFING: 'briefing' },
  briefing: { OPEN_ASSIGNMENT: 'assignment' },
  assignment: {
    CLAIM_SLOT: 'assignment',
    START_INVESTIGATION: 'investigation',
    REVEAL_CARD: 'assignment',
    HIDE_CARD: 'assignment'
  },
  investigation: {
    REVEAL_CARD: 'investigation',
    HIDE_CARD: 'investigation',
    OPEN_ACCUSATION: 'accusation'
  },
  accusation: { SHOW_SOLUTION: 'solution' },
  solution: {}
};

export interface GameEngine extends StateManager {
  dispatch(action: GameAction): void;
}

export function createGameEngine(initialState: GameState): GameEngine {
  const manager = createStateManager(initialState);

  return {
    getState: manager.getState,
    subscribe: manager.subscribe,
    update: manager.update,
    dispatch: (action) => manager.update((state) => reduce(state, action))
  };
}

function reduce(state: GameState, action: GameAction): GameState {
  const nextPhase = transitionTable[state.phase]?.[action.type];
  if (!nextPhase) {
    throw new Error(`Action "${action.type}" is not allowed during "${state.phase}".`);
  }

  switch (action.type) {
    case 'START_SETUP':
      return { ...state, phase: nextPhase };
    case 'SELECT_CASE':
      return { ...state, phase: nextPhase, caseDefinition: action.caseDefinition };
    case 'SET_PLAYER_COUNT':
      if (!Number.isInteger(action.playerCount) || action.playerCount < 4 || action.playerCount > 8) {
        throw new Error('Player count must be an integer from 4 to 8.');
      }
      return { ...state, playerCount: action.playerCount };
    case 'OPEN_BRIEFING':
      return { ...state, phase: nextPhase };
    case 'OPEN_ASSIGNMENT':
      return { ...state, phase: nextPhase, claimedSlots: new Array(state.playerCount).fill(false) };
    case 'CLAIM_SLOT':
      assertSlot(action.playerSlot, state.playerCount);
      if (state.claimedSlots[action.playerSlot - 1]) {
        throw new Error(`Player slot ${action.playerSlot} is already claimed.`);
      }
      return {
        ...state,
        claimedSlots: state.claimedSlots.map((claimed, index) =>
          index === action.playerSlot - 1 ? true : claimed
        )
      };
    case 'START_INVESTIGATION':
      if (state.claimedSlots.length !== state.playerCount || !state.claimedSlots.every(Boolean)) {
        throw new Error('Every player slot must be claimed before investigation starts.');
      }
      return { ...state, phase: nextPhase, startedAt: action.startedAt ?? Date.now() };
    case 'REVEAL_CARD':
      assertSlot(action.playerSlot, state.playerCount);
      return { ...state, phase: nextPhase, activePlayerSlot: action.playerSlot, revealedCard: action.card };
    case 'HIDE_CARD':
      return { ...state, revealedCard: null, activePlayerSlot: null };
    case 'OPEN_ACCUSATION':
      return { ...state, phase: nextPhase };
    case 'SHOW_SOLUTION':
      return { ...state, phase: nextPhase, solvedAt: action.solvedAt ?? Date.now(), revealedCard: null };
  }
}

function assertSlot(slot: number, playerCount: number): void {
  if (!Number.isInteger(slot) || slot < 1 || slot > playerCount) {
    throw new Error(`Player slot must be an integer from 1 to ${playerCount}.`);
  }
}
