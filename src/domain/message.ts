import type { ArtifactRef, ExpectedResponseType, JsonObject, MessageType, Priority } from './common.js';

export interface MessageEnvelope {
  messageId: string;
  missionId: string;
  taskId?: string;
  senderAgentId: string;
  recipientAgentId?: string;
  messageType: MessageType;
  priority: Priority;
  expectedResponseType: ExpectedResponseType;
  timestamp: string;
  summary?: string;
  payload: JsonObject;
  artifacts: ArtifactRef[];
  evidenceRefs: string[];
  costEstimateCredits: number;
  securityScope: string;
  traceId?: string;
  contextPackVersion?: string;
}
