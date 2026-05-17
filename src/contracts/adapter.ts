import type { AgentProfile } from '../domain/agent.js';
import type { ArtifactRef, JsonObject } from '../domain/common.js';
import type { EvidenceEvent } from '../domain/evidence.js';
import type { EvaluationRecord } from '../domain/evaluation.js';
import type { HermesMemorySnapshot } from '../domain/memory.js';
import type { MessageEnvelope } from '../domain/message.js';
import type { MissionRecord } from '../domain/mission.js';
import type { TaskRecord } from '../domain/task.js';
import type { ContextPack } from './context-router.js';

export interface AdapterContext {
  mission: MissionRecord;
  task: TaskRecord;
  agent: AgentProfile;
  contextPack: ContextPack;
  memorySnapshot: HermesMemorySnapshot;
  relatedEvents: EvidenceEvent[];
}

export interface AdapterPlanInput {
  context: AdapterContext;
  goal?: string;
}

export interface AdapterExecuteInput {
  context: AdapterContext;
  planSummary?: string;
}

export interface AdapterReviewInput {
  context: AdapterContext;
  submissionArtifacts: ArtifactRef[];
  evaluation?: EvaluationRecord;
}

export interface AdapterSummaryInput {
  context: AdapterContext;
  sessionId?: string;
}

export interface AdapterCostInput {
  context: AdapterContext;
  expectedWorkUnits?: number;
}

export interface AdapterHeartbeatInput {
  agent: AgentProfile;
  timestamp: string;
}

export interface AdapterHandoffInput {
  context: AdapterContext;
  recipientAgentId: string;
  reason: string;
  message: MessageEnvelope;
}

export interface AdapterActionResult {
  status: 'stub' | 'ok' | 'blocked' | 'needs-review';
  summary: string;
  artifacts: ArtifactRef[];
  evidenceRefs: string[];
  metadata: JsonObject;
}

export interface AdapterCostEstimate {
  credits: number;
  rationale: string;
  confidence: number;
  metadata: JsonObject;
}

export interface AdapterHeartbeatResult {
  alive: boolean;
  summary: string;
  metadata: JsonObject;
}

export interface AgentAdapter {
  readonly agentKind: AgentProfile['kind'];
  readonly adapterId: string;
  plan(input: AdapterPlanInput): Promise<AdapterActionResult>;
  execute(input: AdapterExecuteInput): Promise<AdapterActionResult>;
  review(input: AdapterReviewInput): Promise<AdapterActionResult>;
  summarize(input: AdapterSummaryInput): Promise<AdapterActionResult>;
  estimateCost(input: AdapterCostInput): Promise<AdapterCostEstimate>;
  heartbeat(input: AdapterHeartbeatInput): Promise<AdapterHeartbeatResult>;
  requestHandoff(input: AdapterHandoffInput): Promise<AdapterActionResult>;
}
