import type { ArtifactRef, BudgetSnapshot, Priority, RiskLevel, TaskStatus } from './common.js';

export interface TaskStateTransition {
  fromStatus: TaskStatus;
  toStatus: TaskStatus;
  actorAgentId: string;
  occurredAt: string;
  reason?: string;
  evidenceRefs: string[];
}

export interface TaskRecord {
  taskId: string;
  missionId: string;
  title: string;
  goal: string;
  status: TaskStatus;
  priority: Priority;
  riskLevel: RiskLevel;
  requestedAgentKind?: string;
  assignedAgentId?: string;
  dependsOn: string[];
  acceptanceCriteria: string[];
  contextPackVersion?: string;
  outputArtifacts: ArtifactRef[];
  evidenceRefs: string[];
  budget: BudgetSnapshot;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  submittedAt?: string;
  reviewedAt?: string;
  verifiedAt?: string;
  acceptedAt?: string;
  mergedAt?: string;
  rejectedAt?: string;
  archivedAt?: string;
  blockedReason?: string;
  notes?: string;
  stateHistory?: TaskStateTransition[];
}

export interface TaskGraphEdge {
  fromTaskId: string;
  toTaskId: string;
  relation: 'depends-on' | 'blocks' | 'reviews';
}

export interface TaskGraph {
  graphId: string;
  missionId: string;
  createdAt: string;
  updatedAt: string;
  tasks: TaskRecord[];
  edges: TaskGraphEdge[];
}

export interface TaskCreationInput {
  taskId: string;
  missionId: string;
  title: string;
  goal: string;
  priority: Priority;
  riskLevel: RiskLevel;
  dependsOn?: string[];
  acceptanceCriteria?: string[];
  requestedAgentKind?: string;
  budget?: BudgetSnapshot;
  notes?: string;
}

export interface TaskSubmission {
  taskId: string;
  missionId: string;
  artifactRefs: ArtifactRef[];
  evidenceRefs: string[];
  submittedByAgentId: string;
  submittedAt: string;
  summary: string;
}
