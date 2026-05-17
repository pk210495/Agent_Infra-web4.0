export type JsonPrimitive = string | number | boolean | null;

export interface JsonObject {
  [key: string]: JsonValue;
}

export type JsonArray = JsonValue[];

export type JsonValue = JsonPrimitive | JsonObject | JsonArray;

export const MISSION_STATUS_VALUES = ['Drafted', 'Active', 'Paused', 'Completed', 'Archived'] as const;
export type MissionStatus = (typeof MISSION_STATUS_VALUES)[number];

export const TASK_STATUS_VALUES = [
  'Drafted',
  'Scoped',
  'Assigned',
  'InProgress',
  'Blocked',
  'Submitted',
  'UnderReview',
  'Verified',
  'Accepted',
  'Merged',
  'Rejected',
  'Archived'
] as const;
export type TaskStatus = (typeof TASK_STATUS_VALUES)[number];

export const PRIORITY_VALUES = ['P0', 'P1', 'P2', 'P3'] as const;
export type Priority = (typeof PRIORITY_VALUES)[number];

export const RISK_LEVEL_VALUES = ['Low', 'Medium', 'High', 'Critical'] as const;
export type RiskLevel = (typeof RISK_LEVEL_VALUES)[number];

export const AGENT_KIND_VALUES = ['Hermes', 'ClaudeCode', 'Codex', 'OpenClaw', 'Pi', 'OpenCode'] as const;
export type AgentKind = (typeof AGENT_KIND_VALUES)[number];

export const AGENT_TRUST_LEVEL_VALUES = ['High', 'Medium', 'Low'] as const;
export type AgentTrustLevel = (typeof AGENT_TRUST_LEVEL_VALUES)[number];

export const AGENT_STATUS_VALUES = ['Active', 'Idle', 'Offline', 'Suspended'] as const;
export type AgentStatus = (typeof AGENT_STATUS_VALUES)[number];

export const WRITE_POLICY_VALUES = ['metadata-only', 'branch-only', 'controlled-merge', 'sandbox-only'] as const;
export type WritePolicy = (typeof WRITE_POLICY_VALUES)[number];

export const MESSAGE_TYPE_VALUES = [
  'MISSION_CREATED',
  'TASK_PROPOSED',
  'TASK_ASSIGNED',
  'CONTEXT_REQUESTED',
  'PLAN_SUBMITTED',
  'PATCH_SUBMITTED',
  'PATCH_REVIEWED',
  'TEST_RESULT',
  'RISK_FLAGGED',
  'BLOCKER_RAISED',
  'HANDOFF_COMPLETED',
  'TASK_ACCEPTED',
  'TASK_REJECTED',
  'BUDGET_SPENT',
  'HUMAN_APPROVAL_REQUIRED'
] as const;
export type MessageType = (typeof MESSAGE_TYPE_VALUES)[number];

export const EXPECTED_RESPONSE_TYPE_VALUES = ['Ack', 'Plan', 'Patch', 'Review', 'Decision', 'Metrics', 'Question'] as const;
export type ExpectedResponseType = (typeof EXPECTED_RESPONSE_TYPE_VALUES)[number];

export const EVALUATION_VERDICT_VALUES = ['Pass', 'NeedsWork', 'Fail'] as const;
export type EvaluationVerdict = (typeof EVALUATION_VERDICT_VALUES)[number];

export const EVIDENCE_EVENT_TYPE_VALUES = [
  'MISSION_CREATED',
  'MISSION_UPDATED',
  'TASK_CREATED',
  'TASK_SCOPED',
  'TASK_ASSIGNED',
  'TASK_STARTED',
  'TASK_BLOCKED',
  'TASK_SUBMITTED',
  'TASK_REVIEWED',
  'TASK_VERIFIED',
  'TASK_ACCEPTED',
  'TASK_MERGED',
  'TASK_REJECTED',
  'TASK_ARCHIVED',
  'MESSAGE_RECORDED',
  'DECISION_RECORDED',
  'BUDGET_ALLOCATED',
  'BUDGET_SPENT',
  'EVALUATION_RECORDED',
  'HANDOFF_REQUESTED',
  'HANDOFF_COMPLETED'
] as const;
export type EvidenceEventType = (typeof EVIDENCE_EVENT_TYPE_VALUES)[number];

export interface ArtifactRef {
  kind: string;
  uri: string;
  description?: string;
}

export interface BudgetSnapshot {
  currency: 'credits';
  allocatedCredits: number;
  reservedCredits: number;
  spentCredits: number;
  remainingCredits: number;
}

export interface AgentCapability {
  name: string;
  description: string;
  tooling?: string[];
  isPrimary?: boolean;
}

export interface EvaluationCriterionResult {
  name: string;
  passed: boolean;
  weight: number;
  score: number;
  evidenceRefs?: string[];
  notes?: string;
}

export interface EvaluationFinding {
  severity: 'Info' | 'Low' | 'Medium' | 'High' | 'Critical';
  summary: string;
  evidenceRefs?: string[];
  recommendation?: string;
}
