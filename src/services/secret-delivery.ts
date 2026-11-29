import type {
  CaseSecretReleaseRequest,
  CaseSecretReleaseResponse
} from '../domain/case/case-definition';

export interface SecretDelivery {
  releasePlayerCard(
    request: CaseSecretReleaseRequest
  ): Promise<CaseSecretReleaseResponse>;
}

export class SupabaseSecretDelivery implements SecretDelivery {
  public constructor(
    private readonly endpoint: string,
    private readonly accessTokenProvider: () => Promise<string | null>
  ) {}

  public async releasePlayerCard(
    request: CaseSecretReleaseRequest
  ): Promise<CaseSecretReleaseResponse> {
    const accessToken = await this.accessTokenProvider();
    if (!accessToken) {
      throw new Error('An authenticated session is required to reveal a player card.');
    }

    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`Player-card delivery failed with HTTP ${response.status}.`);
    }

    const payload: unknown = await response.json();
    if (!isSecretDeliveryResponse(payload)) {
      throw new Error('Player-card delivery returned an invalid response.');
    }

    return payload;
  }
}

function isSecretDeliveryResponse(
  value: unknown
): value is CaseSecretReleaseResponse {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.issuedAt === 'string' &&
    typeof candidate.expiresAt === 'string' &&
    isPlayerCard(candidate.card)
  );
}

function isPlayerCard(value: unknown): boolean {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.caseId === 'string' &&
    typeof candidate.playerSlot === 'number' &&
    typeof candidate.characterId === 'string' &&
    isRecord(candidate.name) &&
    isRecord(candidate.publicRole) &&
    isRecord(candidate.publicRelation) &&
    isRecord(candidate.secretTruth) &&
    isRecord(candidate.oath) &&
    typeof candidate.isKiller === 'boolean'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
