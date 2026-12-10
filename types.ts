export interface Opinion {
  characterName: string;
  opinion: string;
}

export interface Character {
  name: string;
  isCulprit: boolean;
  initialDescription: string;
  relationships: string;
  round1Info: string;
  round2Info: string;
  round3Info: string;
  secretsAndMotives: string;
  opinionsOnOthers: Opinion[];
}

export interface Solution {
  culprits: string[];
  motive: string;
  how: string;
  backstory: string;
  deductionChain: string[];
}

export interface EvidenceClue {
  id: string;
  title: string;
  round: 1 | 2 | 3;
  recipients: string[];
  type: 'decisive' | 'corroborating' | 'red-herring';
  content: string;
  solutionLink: string;
  organizerNote: string;
}

export interface CommonDocument {
  introduction: string;
  crimeSceneMapDescription: string;
  characterOverviews: string;
}

export interface CaseProof {
  version: 1;
  steps: Array<{ clueId: string; round: 1 | 2 | 3; compatibleNames: string[] }>;
}

export interface CaseParticipant {
  id: string;
  name: string;
  role: string;
  secret: string;
  conflict: string;
  relationships: Array<{ participantId: string; description: string }>;
  rounds: Array<{
    round: 1 | 2 | 3;
    clueId: string;
    targetId: string;
    goal: string;
    exchange: string;
    reveal: string;
  }>;
}

export interface CaseFact {
  id: string;
  clueId: string;
  holderId: string;
  round: 1 | 2 | 3;
  type: EvidenceClue['type'];
  title: string;
  content: string;
  compatibleParticipantIds?: string[];
}

export interface CasePlan {
  version: 1;
  fingerprint: string;
  settingId: string;
  structureId: string;
  culpritId: string;
  venue: {
    phrase: string;
    communalLocationId: string;
    sceneLocationId: string;
    archiveLocationId: string;
    meetingLocationId: string;
    locations: Array<{ id: string; label: string; purpose: string }>;
  };
  timeline: Array<{ id: string; time: string; locationId: string; event: string }>;
  motive: { summary: string; benefit: string };
  motiveClueId: string;
  redHerringClueIds: string[];
  redHerringResolutionClueId: string;
  participants: CaseParticipant[];
  facts: CaseFact[];
}

export interface StoryData {
  proof?: CaseProof;
  casePlan?: CasePlan;
  prose?: 'ai';
  edition?: 'essential';
  verificationWarning?: string;
  title: string;
  commonDocument: CommonDocument;
  characters: Character[];
  evidence: EvidenceClue[];
  solution: Solution;
}
