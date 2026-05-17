import type { ArtifactRef, JsonObject } from './common.js';

export interface EvidenceEvent {
  eventId: string;
  eventType: string;
  missionId: string;
  taskId?: string;
  actorAgentId: string;
  timestamp: string;
  summary: string;
  details: JsonObject;
  artifacts: ArtifactRef[];
  evidenceRefs: string[];
  metadata: JsonObject;
}

export interface EvidenceLedgerSnapshot {
  ledgerId: string;
  createdAt: string;
  updatedAt: string;
  events: EvidenceEvent[];
}
