import type { CaseDefinition, LocalizedText } from './case-definition';

export function validateCaseDefinition(value: unknown): CaseDefinition {
  if (!isRecord(value)) {
    throw new Error('Case definition must be an object.');
  }

  const requiredStrings = ['id', 'difficulty'];
  for (const key of requiredStrings) {
    if (typeof value[key] !== 'string' || value[key].length === 0) {
      throw new Error(`Case definition field "${key}" is required.`);
    }
  }

  if (!isLocalizedText(value.title) || !isLocalizedText(value.setting) ||
      !isLocalizedText(value.premise) || !isLocalizedText(value.victim)) {
    throw new Error('Case definition title, setting, premise, and victim require localized text.');
  }

  if (!Number.isInteger(value.castSize) || value.castSize < 1 || value.castSize > 8) {
    throw new Error('Case definition castSize must be an integer from 1 to 8.');
  }

  if (!Array.isArray(value.characters) || value.characters.length < value.castSize) {
    throw new Error('Case definition must provide at least castSize characters.');
  }

  if (!Array.isArray(value.publicEvidence)) {
    throw new Error('Case definition publicEvidence must be an array.');
  }

  if (!Array.isArray(value.supportedPlayerCounts) ||
      value.supportedPlayerCounts.some((count) => !Number.isInteger(count) || count < 4 || count > value.castSize)) {
    throw new Error('Case definition supportedPlayerCounts contains an invalid player count.');
  }

  assertNoConfidentialFields(value);
  return value as unknown as CaseDefinition;
}

function assertNoConfidentialFields(value: Record<string, unknown>): void {
  if ('secretTruth' in value || 'secret_truth' in value || 'isKiller' in value || 'is_killer' in value) {
    throw new Error('Public case definitions must not contain confidential card fields.');
  }
  if (Array.isArray(value.characters)) {
    for (const character of value.characters) {
      if (isRecord(character) && ('secretTruth' in character || 'secret_truth' in character || 'isKiller' in character || 'is_killer' in character || 'oath' in character)) {
        throw new Error('Public case characters must not contain confidential card fields.');
      }
    }
  }
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return isRecord(value) &&
    Object.values(value).every((text) => typeof text === 'string' && text.length > 0);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
