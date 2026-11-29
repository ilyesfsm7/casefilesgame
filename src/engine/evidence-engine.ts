import type { PublicCaseEvidence } from '../domain/case/case-definition';

export interface EvidenceState {
  discoveredIds: string[];
}

export function createEvidenceState(): EvidenceState {
  return { discoveredIds: [] };
}

export function discoverEvidence(
  state: EvidenceState,
  evidence: readonly PublicCaseEvidence[],
  evidenceId: string
): EvidenceState {
  if (!evidence.some((item) => item.id === evidenceId)) {
    throw new Error(`Evidence "${evidenceId}" does not exist in this case.`);
  }
  if (state.discoveredIds.includes(evidenceId)) return state;
  return { ...state, discoveredIds: [...state.discoveredIds, evidenceId] };
}

export function getDiscoveredEvidence(
  state: EvidenceState,
  evidence: readonly PublicCaseEvidence[]
): PublicCaseEvidence[] {
  return state.discoveredIds
    .map((id) => evidence.find((item) => item.id === id))
    .filter((item): item is PublicCaseEvidence => item !== undefined);
}
