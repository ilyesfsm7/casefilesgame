import type { GameState } from '../domain/game/game-state';

export type StateListener = (state: GameState) => void;
export type StateUpdater = (state: Readonly<GameState>) => GameState;

export interface StateManager {
  getState(): Readonly<GameState>;
  update(updater: StateUpdater): void;
  subscribe(listener: StateListener): () => void;
}

export function createStateManager(initialState: GameState): StateManager {
  let currentState = initialState;
  const listeners = new Set<StateListener>();

  return {
    getState: () => currentState,
    update: (updater) => {
      const nextState = updater(currentState);
      if (!nextState || nextState === currentState) return;
      currentState = nextState;
      listeners.forEach((listener) => listener(currentState));
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}
