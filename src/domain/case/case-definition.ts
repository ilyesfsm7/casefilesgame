export type Locale = 'en' | 'ar';

export type LocalizedText = Partial<Record<Locale, string>>;

export type CaseDifficulty = 'rookie' | 'detective' | 'coldcase';

export interface CaseCharacter {
  id: string;
  name: LocalizedText;
  publicRole: LocalizedText;
  publicRelation: LocalizedText;
  photo?: string;
}

export interface PublicCaseEvidence {
  id: string;
  text: LocalizedText;
  category?: string;
}

export interface CaseDefinition {
  id: string;
  title: LocalizedText;
  difficulty: CaseDifficulty;
  theme?: string;
  setting: LocalizedText;
  premise: LocalizedText;
  victim: LocalizedText;
  sceneImage?: string;
  castSize: number;
  characters: CaseCharacter[];
  publicEvidence: PublicCaseEvidence[];
  supportedPlayerCounts: number[];
}

export interface PlayerCard {
  caseId: string;
  playerSlot: number;
  characterId: string;
  name: LocalizedText;
  publicRole: LocalizedText;
  publicRelation: LocalizedText;
  secretTruth: LocalizedText;
  isKiller: boolean;
  oath: LocalizedText;
}

export interface CaseSecretReleaseRequest {
  roomId: string;
  caseId: string;
  playerSlot: number;
  deviceCredentialId?: string;
}

export interface CaseSecretReleaseResponse {
  card: PlayerCard;
  issuedAt: string;
  expiresAt: string;
}
