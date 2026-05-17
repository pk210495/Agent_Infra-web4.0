import type { AgentProfile } from '../domain/agent.js';
import type { JsonObject } from '../domain/common.js';
import type { EvidenceEvent } from '../domain/evidence.js';
import type { MemoryDecision } from '../domain/memory.js';
import type { MissionRecord } from '../domain/mission.js';
import type { TaskRecord } from '../domain/task.js';

export interface ContextRoutingRequest {
  missionId: string;
  taskId: string;
  agentId: string;
  maxEvents?: number;
  maxRelatedTasks?: number;
  includeDecisions?: boolean;
}

export interface ContextPack {
  contextPackId: string;
  version: string;
  mission: MissionRecord;
  task: TaskRecord;
  agent: AgentProfile;
  relatedTasks: TaskRecord[];
  recentEvents: EvidenceEvent[];
  recentDecisions: MemoryDecision[];
  policyNotes: string[];
  generatedAt: string;
  metadata: JsonObject;
}

export interface ContextRouter {
  buildContextPack(request: ContextRoutingRequest): Promise<ContextPack>;
}
