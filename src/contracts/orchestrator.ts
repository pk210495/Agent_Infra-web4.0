import type { AgentProfile } from '../domain/agent.js';
import type { BudgetAccount, BudgetAllocationRequest } from '../domain/budget.js';
import type { EvidenceEvent } from '../domain/evidence.js';
import type { EvaluationRecord } from '../domain/evaluation.js';
import type { MessageEnvelope } from '../domain/message.js';
import type { MissionRecord } from '../domain/mission.js';
import type { TaskCreationInput, TaskRecord, TaskStateTransition, TaskSubmission } from '../domain/task.js';
import type { ContextPack } from './context-router.js';

export interface MissionCreationInput extends Omit<MissionRecord, 'status' | 'createdAt' | 'updatedAt'> {
  status?: MissionRecord['status'];
  createdAt?: string;
  updatedAt?: string;
}

export interface OrchestratorSnapshot {
  missions: MissionRecord[];
  tasks: TaskRecord[];
  events: EvidenceEvent[];
  budgets: BudgetAccount[];
  agents: AgentProfile[];
}

export interface Orchestrator {
  registerAgent(agent: AgentProfile): Promise<AgentProfile>;
  getAgent(agentId: string): Promise<AgentProfile | undefined>;
  listAgents(): Promise<AgentProfile[]>;
  createMission(input: MissionCreationInput): Promise<MissionRecord>;
  createTask(input: TaskCreationInput): Promise<TaskRecord>;
  assignTask(taskId: string, agentId: string, actorAgentId: string): Promise<TaskRecord>;
  transitionTask(taskId: string, transition: Omit<TaskStateTransition, 'occurredAt'> & { occurredAt?: string }): Promise<TaskRecord>;
  submitTask(submission: TaskSubmission): Promise<TaskRecord>;
  reviewTask(evaluation: EvaluationRecord): Promise<TaskRecord>;
  recordMessage(message: MessageEnvelope): Promise<MessageEnvelope>;
  buildContextPack(missionId: string, taskId: string, agentId: string): Promise<ContextPack>;
  getMission(missionId: string): Promise<MissionRecord | undefined>;
  getTask(taskId: string): Promise<TaskRecord | undefined>;
  listReadyTasks(missionId: string): Promise<TaskRecord[]>;
  allocateBudget(request: BudgetAllocationRequest): Promise<BudgetAccount>;
  snapshot(): Promise<OrchestratorSnapshot>;
}
