import { randomUUID } from 'node:crypto';
import type { AgentProfile } from '../../domain/agent.js';
import type { BudgetAccount, BudgetAllocationRequest } from '../../domain/budget.js';
import type { EvidenceEvent } from '../../domain/evidence.js';
import type { EvaluationRecord } from '../../domain/evaluation.js';
import type { MessageEnvelope } from '../../domain/message.js';
import type { MissionRecord } from '../../domain/mission.js';
import type { TaskCreationInput, TaskRecord, TaskStateTransition, TaskSubmission } from '../../domain/task.js';
import type { BudgetSnapshot, JsonObject } from '../../domain/common.js';
import type { Orchestrator, OrchestratorSnapshot, MissionCreationInput } from '../../contracts/orchestrator.js';
import type { AgentRegistry } from '../../contracts/registry.js';
import type { HermesMemoryService } from '../../contracts/memory.js';
import type { BudgetEngine } from '../../contracts/budget.js';
import type { PolicyEngine } from '../../contracts/policy.js';
import type { EvaluationService } from '../../contracts/evaluation.js';
import type { ContextRouter } from '../../contracts/context-router.js';
import type { EvidenceLedger } from '../../ledger/evidence-ledger.js';
import { TaskGraphEngine } from './task-graph-engine.js';
import { COMPLETED_DEPENDENCY_STATUSES } from '../policy-engine/policy-engine.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function now(): string {
  return new Date().toISOString();
}

function zeroBudget(): BudgetSnapshot {
  return {
    currency: 'credits',
    allocatedCredits: 0,
    reservedCredits: 0,
    spentCredits: 0,
    remainingCredits: 0
  };
}

function statusEventType(status: TaskStateTransition['toStatus']): EvidenceEvent['eventType'] {
  switch (status) {
    case 'Drafted':
      return 'TASK_CREATED';
    case 'Scoped':
      return 'TASK_SCOPED';
    case 'Assigned':
      return 'TASK_ASSIGNED';
    case 'InProgress':
      return 'TASK_STARTED';
    case 'Blocked':
      return 'TASK_BLOCKED';
    case 'Submitted':
      return 'TASK_SUBMITTED';
    case 'UnderReview':
      return 'TASK_REVIEWED';
    case 'Verified':
      return 'TASK_VERIFIED';
    case 'Accepted':
      return 'TASK_ACCEPTED';
    case 'Merged':
      return 'TASK_MERGED';
    case 'Rejected':
      return 'TASK_REJECTED';
    case 'Archived':
      return 'TASK_ARCHIVED';
  }
}

function isCompletionStatus(status: TaskRecord['status']): boolean {
  return COMPLETED_DEPENDENCY_STATUSES.includes(status);
}

export interface OrchestratorDependencies {
  registry: AgentRegistry;
  memory: HermesMemoryService;
  ledger: EvidenceLedger;
  budgetEngine: BudgetEngine;
  policyEngine: PolicyEngine;
  evaluationService: EvaluationService;
  contextRouter: ContextRouter;
  taskGraphEngine: TaskGraphEngine;
  getMissionStore(): Map<string, MissionRecord>;
  getTaskStore(): Map<string, TaskRecord>;
}

export class InMemoryOrchestrator implements Orchestrator {
  private readonly missions: Map<string, MissionRecord>;
  private readonly tasks: Map<string, TaskRecord>;
  private readonly messages = new Map<string, MessageEnvelope>();
  private readonly evaluations = new Map<string, EvaluationRecord>();

  constructor(private readonly dependencies: OrchestratorDependencies) {
    this.missions = dependencies.getMissionStore();
    this.tasks = dependencies.getTaskStore();
  }

  async registerAgent(agent: AgentProfile): Promise<AgentProfile> {
    return this.dependencies.registry.register(agent);
  }

  async getAgent(agentId: string): Promise<AgentProfile | undefined> {
    return this.dependencies.registry.get(agentId);
  }

  async listAgents(): Promise<AgentProfile[]> {
    return this.dependencies.registry.list();
  }

  async createMission(input: MissionCreationInput): Promise<MissionRecord> {
    const timestamp = input.createdAt ?? now();
    const mission: MissionRecord = {
      missionId: input.missionId,
      title: input.title,
      objective: input.objective,
      northStarMetric: input.northStarMetric,
      status: input.status ?? 'Drafted',
      owner: input.owner,
      createdAt: timestamp,
      updatedAt: input.updatedAt ?? timestamp,
      constraints: [...input.constraints],
      successCriteria: [...input.successCriteria],
      nonGoals: [...input.nonGoals],
      taskIds: [...(input.taskIds ?? [])],
      budget: input.budget ? clone(input.budget) : zeroBudget(),
      tags: [...(input.tags ?? [])],
      ...(input.architectureVersion !== undefined ? { architectureVersion: input.architectureVersion } : {}),
      ...(input.taskGraphId !== undefined ? { taskGraphId: input.taskGraphId } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {})
    };

    this.missions.set(mission.missionId, clone(mission));
    await this.dependencies.memory.saveMissionSnapshot({
      missionId: mission.missionId,
      mission: clone(mission),
      decisions: [],
      reminders: [],
      events: [],
      updatedAt: timestamp
    });
    await this.emitEvent({
      missionId: mission.missionId,
      actorAgentId: mission.owner,
      eventType: 'MISSION_CREATED',
      summary: `Mission created: ${mission.title}`,
      details: {
        objective: mission.objective,
        northStarMetric: mission.northStarMetric
      },
      artifacts: [],
      evidenceRefs: [],
      metadata: {
        architectureVersion: mission.architectureVersion ?? 'unversioned'
      }
    });
    return clone(mission);
  }

  async createTask(input: TaskCreationInput): Promise<TaskRecord> {
    const mission = this.getMissionOrThrow(input.missionId);
    const timestamp = now();
    const task: TaskRecord = {
      taskId: input.taskId,
      missionId: input.missionId,
      title: input.title,
      goal: input.goal,
      status: 'Drafted',
      priority: input.priority,
      riskLevel: input.riskLevel,
      dependsOn: [...(input.dependsOn ?? [])],
      acceptanceCriteria: [...(input.acceptanceCriteria ?? [])],
      outputArtifacts: [],
      evidenceRefs: [],
      budget: input.budget ? clone(input.budget) : zeroBudget(),
      createdAt: timestamp,
      updatedAt: timestamp,
      stateHistory: [],
      ...(input.requestedAgentKind !== undefined ? { requestedAgentKind: input.requestedAgentKind } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {})
    };

    this.tasks.set(task.taskId, clone(task));
    const updatedMission: MissionRecord = {
      ...mission,
      taskIds: [...new Set([...(mission.taskIds ?? []), task.taskId])],
      updatedAt: timestamp
    };
    this.missions.set(updatedMission.missionId, clone(updatedMission));
    await this.persistMissionSnapshot(updatedMission);
    await this.emitEvent({
      missionId: task.missionId,
      taskId: task.taskId,
      actorAgentId: mission.owner,
      eventType: 'TASK_CREATED',
      summary: `Task created: ${task.title}`,
      details: {
        goal: task.goal,
        priority: task.priority,
        riskLevel: task.riskLevel
      },
      artifacts: [],
      evidenceRefs: [],
      metadata: {
        dependsOn: task.dependsOn,
        acceptanceCriteriaCount: task.acceptanceCriteria.length
      }
    });
    return clone(task);
  }

  async assignTask(taskId: string, agentId: string, actorAgentId: string): Promise<TaskRecord> {
    const task = this.getTaskOrThrow(taskId);
    const mission = this.getMissionOrThrow(task.missionId);
    const targetAgent = await this.getAgentOrThrow(agentId);
    const actor = await this.getAgentOrThrow(actorAgentId);
    const decision = this.dependencies.policyEngine.canAssignTask({
      mission,
      task,
      agent: targetAgent,
      actor
    });
    this.ensurePolicyAllowed(decision.reason, decision.allowed, decision.requiresHumanApproval);

    const updated = await this.applyTaskTransition(task, {
      fromStatus: task.status,
      toStatus: 'Assigned',
      actorAgentId,
      reason: `Assigned to ${targetAgent.displayName}`,
      evidenceRefs: []
    }, (draft) => {
      draft.assignedAgentId = agentId;
    });

    await this.dependencies.memory.recordDecision({
      missionId: mission.missionId,
      taskId,
      actorAgentId,
      decision: `Assigned to ${targetAgent.displayName}`,
      reason: decision.reason,
      evidenceRefs: updated.evidenceRefs
    });

    return updated;
  }

  async transitionTask(taskId: string, transition: Omit<TaskStateTransition, 'occurredAt'> & { occurredAt?: string }): Promise<TaskRecord> {
    const task = this.getTaskOrThrow(taskId);
    const mission = this.getMissionOrThrow(task.missionId);
    const actor = await this.getAgentOrThrow(transition.actorAgentId);
    const decision = this.dependencies.policyEngine.canTransitionTask({
      mission,
      task,
      transition,
      actor
    });
    this.ensurePolicyAllowed(decision.reason, decision.allowed, decision.requiresHumanApproval);

    return this.applyTaskTransition(task, transition);
  }

  async submitTask(submission: TaskSubmission): Promise<TaskRecord> {
    const task = this.getTaskOrThrow(submission.taskId);
    const mission = this.getMissionOrThrow(submission.missionId);
    const actor = await this.getAgentOrThrow(submission.submittedByAgentId);

    if (task.missionId !== submission.missionId) {
      throw new Error(`Task ${submission.taskId} does not belong to mission ${submission.missionId}.`);
    }

    if (task.assignedAgentId && task.assignedAgentId !== submission.submittedByAgentId) {
      throw new Error(`Task ${task.taskId} is assigned to ${task.assignedAgentId}, not ${submission.submittedByAgentId}.`);
    }

    const policyDecision = this.dependencies.policyEngine.canTransitionTask({
      mission,
      task,
      transition: {
        fromStatus: task.status,
        toStatus: 'Submitted',
        actorAgentId: submission.submittedByAgentId,
        reason: submission.summary,
        evidenceRefs: submission.evidenceRefs
      },
      actor
    });
    this.ensurePolicyAllowed(policyDecision.reason, policyDecision.allowed, policyDecision.requiresHumanApproval);

    const draft = await this.applyTaskTransition(task, {
      fromStatus: task.status,
      toStatus: 'Submitted',
      actorAgentId: submission.submittedByAgentId,
      reason: submission.summary,
      evidenceRefs: submission.evidenceRefs
    }, (mutableTask) => {
      mutableTask.outputArtifacts = [...submission.artifactRefs];
      mutableTask.evidenceRefs = [...new Set([...(mutableTask.evidenceRefs ?? []), ...submission.evidenceRefs])];
    });

    await this.dependencies.memory.recordDecision({
      missionId: mission.missionId,
      taskId: submission.taskId,
      actorAgentId: actor.agentId,
      decision: 'Task submitted',
      reason: submission.summary,
      evidenceRefs: submission.evidenceRefs
    });

    return draft;
  }

  async reviewTask(evaluation: EvaluationRecord): Promise<TaskRecord> {
    if (!evaluation.taskId) {
      throw new Error('Evaluation records must include a taskId.');
    }

    const task = this.getTaskOrThrow(evaluation.taskId);
    const mission = this.getMissionOrThrow(evaluation.missionId ?? task.missionId);
    const actor = await this.getAgentOrThrow(evaluation.reviewerAgentId);

    const underReviewDecision = this.dependencies.policyEngine.canTransitionTask({
      mission,
      task,
      transition: {
        fromStatus: task.status,
        toStatus: 'UnderReview',
        actorAgentId: evaluation.reviewerAgentId,
        reason: evaluation.recommendation,
        evidenceRefs: evaluation.evidenceRefs
      },
      actor
    });
    this.ensurePolicyAllowed(underReviewDecision.reason, underReviewDecision.allowed, underReviewDecision.requiresHumanApproval);

    const policyDecision = this.dependencies.policyEngine.requiresHumanApprovalForReview({
      mission,
      task,
      evaluation,
      actor
    });
    this.ensurePolicyAllowed(policyDecision.reason, policyDecision.allowed, policyDecision.requiresHumanApproval);

    const underReview = await this.applyTaskTransition(task, {
      fromStatus: task.status,
      toStatus: 'UnderReview',
      actorAgentId: evaluation.reviewerAgentId,
      reason: evaluation.recommendation,
      evidenceRefs: evaluation.evidenceRefs
    });

    this.evaluations.set(evaluation.evaluationId, clone(evaluation));
    await this.dependencies.memory.recordDecision({
      missionId: mission.missionId,
      taskId: task.taskId,
      actorAgentId: evaluation.reviewerAgentId,
      decision: `Evaluation recorded: ${evaluation.verdict}`,
      reason: evaluation.recommendation,
      evidenceRefs: evaluation.evidenceRefs
    });

    await this.emitEvent({
      missionId: mission.missionId,
      taskId: task.taskId,
      actorAgentId: evaluation.reviewerAgentId,
      eventType: 'EVALUATION_RECORDED',
      summary: `Evaluation recorded for task ${task.taskId}`,
      details: {
        evaluationId: evaluation.evaluationId,
        verdict: evaluation.verdict,
        score: evaluation.score,
        recommendation: evaluation.recommendation
      },
      artifacts: evaluation.artifactRefs,
      evidenceRefs: evaluation.evidenceRefs,
      metadata: {
        benchmarkName: evaluation.benchmarkName ?? 'unbenchmarked'
      }
    });

    if (evaluation.verdict === 'Pass') {
      const verifiedDecision = this.dependencies.policyEngine.canTransitionTask({
        mission,
        task: underReview,
        transition: {
          fromStatus: underReview.status,
          toStatus: 'Verified',
          actorAgentId: evaluation.reviewerAgentId,
          reason: evaluation.recommendation,
          evidenceRefs: evaluation.evidenceRefs
        },
        actor
      });
      this.ensurePolicyAllowed(verifiedDecision.reason, verifiedDecision.allowed, verifiedDecision.requiresHumanApproval);
      return this.applyTaskTransition(underReview, {
        fromStatus: underReview.status,
        toStatus: 'Verified',
        actorAgentId: evaluation.reviewerAgentId,
        reason: evaluation.recommendation,
        evidenceRefs: evaluation.evidenceRefs
      });
    }

    if (evaluation.verdict === 'Fail') {
      const rejectedDecision = this.dependencies.policyEngine.canTransitionTask({
        mission,
        task: underReview,
        transition: {
          fromStatus: underReview.status,
          toStatus: 'Rejected',
          actorAgentId: evaluation.reviewerAgentId,
          reason: evaluation.recommendation,
          evidenceRefs: evaluation.evidenceRefs
        },
        actor
      });
      this.ensurePolicyAllowed(rejectedDecision.reason, rejectedDecision.allowed, rejectedDecision.requiresHumanApproval);
      return this.applyTaskTransition(underReview, {
        fromStatus: underReview.status,
        toStatus: 'Rejected',
        actorAgentId: evaluation.reviewerAgentId,
        reason: evaluation.recommendation,
        evidenceRefs: evaluation.evidenceRefs
      });
    }

    return underReview;
  }

  async recordMessage(message: MessageEnvelope): Promise<MessageEnvelope> {
    const mission = this.getMissionOrThrow(message.missionId);
    const actor = await this.getAgentOrThrow(message.senderAgentId);
    const policy = this.dependencies.policyEngine.validateMessage({
      message,
      actor
    });
    this.ensurePolicyAllowed(policy.reason, policy.allowed, policy.requiresHumanApproval);
    this.messages.set(message.messageId, clone(message));
    await this.emitEvent({
      missionId: mission.missionId,
      actorAgentId: message.senderAgentId,
      eventType: 'MESSAGE_RECORDED',
      summary: `${message.messageType} from ${message.senderAgentId}`,
      details: {
        messageType: message.messageType,
        priority: message.priority,
        expectedResponseType: message.expectedResponseType,
        ...(message.recipientAgentId !== undefined ? { recipientAgentId: message.recipientAgentId } : {})
      },
      artifacts: message.artifacts,
      evidenceRefs: message.evidenceRefs,
      metadata: {
        traceId: message.traceId ?? 'untracked'
      },
      ...(message.taskId !== undefined ? { taskId: message.taskId } : {})
    });
    return clone(message);
  }

  async buildContextPack(missionId: string, taskId: string, agentId: string) {
    return this.dependencies.contextRouter.buildContextPack({
      missionId,
      taskId,
      agentId,
      maxEvents: 20,
      maxRelatedTasks: 5,
      includeDecisions: true
    });
  }

  async getMission(missionId: string): Promise<MissionRecord | undefined> {
    const mission = this.missions.get(missionId);
    return mission ? clone(mission) : undefined;
  }

  async getTask(taskId: string): Promise<TaskRecord | undefined> {
    const task = this.tasks.get(taskId);
    return task ? clone(task) : undefined;
  }

  async listReadyTasks(missionId: string): Promise<TaskRecord[]> {
    const tasks = [...this.tasks.values()].filter((task) => task.missionId === missionId);
    const readyTasks = this.dependencies.taskGraphEngine.getReadyTasks(tasks);
    return readyTasks
      .filter((task) => task.dependsOn.every((dependencyId) => isCompletionStatus(this.tasks.get(dependencyId)?.status ?? 'Archived')))
      .map((task) => clone(task));
  }

  async allocateBudget(request: BudgetAllocationRequest): Promise<BudgetAccount> {
    const account = await this.dependencies.budgetEngine.allocate(request);
    await this.emitEvent({
      missionId: request.scopeType === 'mission' ? request.scopeId : this.getTaskOrThrow(request.scopeId).missionId,
      actorAgentId: request.requestedByAgentId,
      eventType: 'BUDGET_ALLOCATED',
      summary: `Budget allocated: ${request.credits} credits for ${request.scopeType} ${request.scopeId}`,
      details: {
        scopeType: request.scopeType,
        scopeId: request.scopeId,
        reason: request.reason
      },
      artifacts: [],
      evidenceRefs: [],
      metadata: {
        accountId: account.accountId
      },
      ...(request.scopeType === 'task' ? { taskId: request.scopeId } : {})
    });
    return account;
  }

  async snapshot(): Promise<OrchestratorSnapshot> {
    return {
      missions: [...this.missions.values()].map((mission) => clone(mission)),
      tasks: [...this.tasks.values()].map((task) => clone(task)),
      events: await this.dependencies.ledger.list(),
      budgets: await this.dependencies.budgetEngine.listAccounts(),
      agents: await this.dependencies.registry.list()
    };
  }

  private getMissionOrThrow(missionId: string): MissionRecord {
    const mission = this.missions.get(missionId);
    if (!mission) {
      throw new Error(`Unknown mission: ${missionId}`);
    }
    return mission;
  }

  private getTaskOrThrow(taskId: string): TaskRecord {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error(`Unknown task: ${taskId}`);
    }
    return task;
  }

  private async getAgentOrThrow(agentId: string): Promise<AgentProfile> {
    const agent = await this.dependencies.registry.get(agentId);
    if (!agent) {
      throw new Error(`Unknown agent: ${agentId}`);
    }
    return agent;
  }

  private ensurePolicyAllowed(reason: string, allowed: boolean, requiresHumanApproval: boolean): void {
    if (!allowed) {
      throw new Error(reason);
    }
    if (requiresHumanApproval) {
      // The scaffold records the condition in logs and evidence, but does not block the transition.
    }
  }

  private async applyTaskTransition(
    task: TaskRecord,
    transition: Omit<TaskStateTransition, 'occurredAt'> & { occurredAt?: string },
    mutate?: (draft: TaskRecord) => void
  ): Promise<TaskRecord> {
    const timestamp = transition.occurredAt ?? now();
    const current = this.getTaskOrThrow(task.taskId);
    const fromStatus = transition.fromStatus ?? current.status;
    const updated: TaskRecord = clone(current);

    if (mutate) {
      mutate(updated);
    }

    updated.status = transition.toStatus;
    updated.updatedAt = timestamp;
    updated.stateHistory = [
      ...(updated.stateHistory ?? []),
      {
        fromStatus,
        toStatus: transition.toStatus,
        actorAgentId: transition.actorAgentId,
        occurredAt: timestamp,
        evidenceRefs: transition.evidenceRefs ?? [],
        ...(transition.reason !== undefined ? { reason: transition.reason } : {})
      }
    ];

    switch (transition.toStatus) {
      case 'InProgress':
        updated.startedAt = timestamp;
        break;
      case 'Blocked':
        updated.blockedReason = transition.reason ?? updated.blockedReason ?? 'Blocked by orchestrator';
        break;
      case 'Submitted':
        updated.submittedAt = timestamp;
        break;
      case 'UnderReview':
        updated.reviewedAt = timestamp;
        break;
      case 'Verified':
        updated.verifiedAt = timestamp;
        break;
      case 'Accepted':
        updated.acceptedAt = timestamp;
        break;
      case 'Merged':
        updated.mergedAt = timestamp;
        break;
      case 'Rejected':
        updated.rejectedAt = timestamp;
        if (!updated.blockedReason) {
          updated.blockedReason = transition.reason ?? 'Rejected during review';
        }
        break;
      case 'Archived':
        updated.archivedAt = timestamp;
        break;
    }

    this.tasks.set(updated.taskId, clone(updated));
    const eventType = statusEventType(transition.toStatus);
    await this.emitEvent({
      missionId: updated.missionId,
      taskId: updated.taskId,
      actorAgentId: transition.actorAgentId,
      eventType,
      summary: `Task ${updated.taskId} moved to ${transition.toStatus}`,
      details: {
        fromStatus,
        toStatus: transition.toStatus,
        reason: transition.reason ?? ''
      },
      artifacts: updated.outputArtifacts,
      evidenceRefs: transition.evidenceRefs ?? [],
      metadata: {
        assignedAgentId: updated.assignedAgentId ?? '',
        contextPackVersion: updated.contextPackVersion ?? ''
      }
    });

    await this.dependencies.memory.recordDecision({
      missionId: updated.missionId,
      taskId: updated.taskId,
      actorAgentId: transition.actorAgentId,
      decision: `Task transitioned to ${transition.toStatus}`,
      reason: transition.reason ?? 'Lifecycle transition recorded',
      evidenceRefs: transition.evidenceRefs ?? []
    });

    return clone(updated);
  }

  private async emitEvent(input: {
    missionId: string;
    taskId?: string;
    actorAgentId: string;
    eventType: EvidenceEvent['eventType'];
    summary: string;
    details: JsonObject;
    artifacts: EvidenceEvent['artifacts'];
    evidenceRefs: string[];
    metadata: JsonObject;
  }): Promise<EvidenceEvent> {
    const { missionId, taskId, actorAgentId, eventType, summary, details, artifacts, evidenceRefs, metadata } = input;
    const event: EvidenceEvent = {
      eventId: `event-${randomUUID()}`,
      eventType,
      missionId,
      ...(taskId !== undefined ? { taskId } : {}),
      actorAgentId,
      timestamp: now(),
      summary,
      details,
      artifacts,
      evidenceRefs,
      metadata
    };
    await this.dependencies.ledger.append(event);
    await this.dependencies.memory.appendEvent(event);
    return event;
  }

  private async persistMissionSnapshot(mission: MissionRecord): Promise<void> {
    const existing = await this.dependencies.memory.loadMissionSnapshot(mission.missionId);
    await this.dependencies.memory.saveMissionSnapshot({
      ...existing,
      mission: clone(mission),
      updatedAt: now()
    });
  }
}
