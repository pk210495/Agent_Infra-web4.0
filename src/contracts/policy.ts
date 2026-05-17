import type { AgentProfile } from '../domain/agent.js';
import type { MessageEnvelope } from '../domain/message.js';
import type { MissionRecord } from '../domain/mission.js';
import type { TaskRecord, TaskStateTransition } from '../domain/task.js';
import type { EvaluationRecord } from '../domain/evaluation.js';

export interface PolicyDecision {
  allowed: boolean;
  requiresHumanApproval: boolean;
  severity: 'Low' | 'Medium' | 'High';
  reason: string;
}

export interface TaskTransitionRequest {
  mission: MissionRecord;
  task: TaskRecord;
  transition: Omit<TaskStateTransition, 'occurredAt'> & { occurredAt?: string };
  actor: AgentProfile;
}

export interface AssignmentRequest {
  mission: MissionRecord;
  task: TaskRecord;
  agent: AgentProfile;
  actor: AgentProfile;
}

export interface ReviewPolicyRequest {
  mission: MissionRecord;
  task: TaskRecord;
  evaluation: EvaluationRecord;
  actor: AgentProfile;
}

export interface MessagePolicyRequest {
  message: MessageEnvelope;
  actor: AgentProfile;
}

export interface PolicyEngine {
  canAssignTask(request: AssignmentRequest): PolicyDecision;
  canTransitionTask(request: TaskTransitionRequest): PolicyDecision;
  requiresHumanApprovalForReview(request: ReviewPolicyRequest): PolicyDecision;
  validateMessage(request: MessagePolicyRequest): PolicyDecision;
}
