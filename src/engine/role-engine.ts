import type { PlayerCard } from '../domain/case/case-definition';

export interface RoleSummary {
  killer: PlayerCard | null;
  innocents: PlayerCard[];
}

export function summarizeRoles(cards: readonly PlayerCard[]): RoleSummary {
  const killerCards = cards.filter((card) => card.isKiller);
  if (killerCards.length > 1) {
    throw new Error('A case may contain only one killer card.');
  }

  return {
    killer: killerCards[0] ?? null,
    innocents: cards.filter((card) => !card.isKiller)
  };
}

export function isCorrectAccusation(card: PlayerCard, accusedCharacterId: string): boolean {
  return card.isKiller && card.characterId === accusedCharacterId;
}
