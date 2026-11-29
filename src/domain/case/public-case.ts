import type { CaseDefinition, CaseCharacter, LocalizedText, PublicCaseEvidence } from './case-definition';

export type PublicCaseCharacter = Omit<CaseCharacter, 'id'> & { id: string };

export interface PublicCaseDefinition extends Omit<CaseDefinition, 'characters'> {
  characters: PublicCaseCharacter[];
}

const CONFIDENTIAL_KEYS = new Set([
  'secretTruth',
  'secret_truth',
  'isKiller',
  'is_killer',
  'oath'
]);

export function validatePublicCase(value: unknown): PublicCaseDefinition {
  if (!isRecord(value)) {
    throw new Error('Public case definition must be an object.');
  }

  assertNoConfidentialFields(value, 'case definition');
  assertNonEmptyLocalizedText(value.title, 'title');
  assertNonEmptyLocalizedText(value.setting, 'setting');
  assertNonEmptyLocalizedText(value.premise, 'premise');
  assertNonEmptyLocalizedText(value.victim, 'victim');

  if (typeof value.id !== 'string' || value.id.length === 0) {
    throw new Error('Public case definition requires a non-empty id.');
  }
  if (!Array.isArray(value.characters) || value.characters.length === 0) {
    throw new Error('Public case definition requires characters.');
  }
  if (!Array.isArray(value.publicEvidence)) {
    throw new Error('Public case definition requires publicEvidence.');
  }

  value.characters.forEach((character, index) => {
    if (!isRecord(character)) {
      throw new Error(`Public character ${index + 1} must be an object.`);
    }
    assertNoConfidentialFields(character, `character ${index + 1}`);
    if (typeof character.id !== 'string' || character.id.length === 0) {
      throw new Error(`Public character ${index + 1} requires an id.`);
    }
    assertNonEmptyLocalizedText(character.name, `character ${index + 1} name`);
    assertNonEmptyLocalizedText(character.publicRole, `character ${index + 1} publicRole`);
    assertNonEmptyLocalizedText(character.publicRelation, `character ${index + 1} publicRelation`);
  });

  return value as unknown as PublicCaseDefinition;
}

function assertNoConfidentialFields(value: Record<string, unknown>, label: string): void {
  for (const key of Object.keys(value)) {
    if (CONFIDENTIAL_KEYS.has(key)) {
      throw new Error(`${label} contains confidential field "${key}".`);
    }
  }
}

function assertNonEmptyLocalizedText(value: unknown, label: string): asserts value is LocalizedText {
  if (!isRecord(value) || Object.values(value).some((text) => typeof text !== 'string' || text.length === 0)) {
    throw new Error(`Public case field "${label}" requires localized text.`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export type { CaseCharacter, PublicCaseEvidence };
