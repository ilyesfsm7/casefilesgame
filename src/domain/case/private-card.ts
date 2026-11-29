import type { LocalizedText, PlayerCard } from './case-definition';

export type PrivateCardSeed = Pick<
  PlayerCard,
  'caseId' | 'characterId' | 'name' | 'publicRole' | 'publicRelation' | 'secretTruth' | 'isKiller' | 'oath'
>;

export function validatePrivateCardSeed(value: unknown): PrivateCardSeed {
  if (!isRecord(value)) {
    throw new Error('Private card seed must be an object.');
  }

  const requiredTextFields = ['caseId', 'characterId'];
  for (const field of requiredTextFields) {
    if (typeof value[field] !== 'string' || value[field].length === 0) {
      throw new Error(`Private card field "${field}" is required.`);
    }
  }

  for (const field of ['name', 'publicRole', 'publicRelation', 'secretTruth', 'oath']) {
    if (!isLocalizedText(value[field])) {
      throw new Error(`Private card field "${field}" requires localized text.`);
    }
  }

  if (typeof value.isKiller !== 'boolean') {
    throw new Error('Private card field "isKiller" must be boolean.');
  }

  return value as unknown as PrivateCardSeed;
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return isRecord(value) &&
    Object.values(value).every((text) => typeof text === 'string' && text.length > 0);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
