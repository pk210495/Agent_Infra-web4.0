import type { AgentProfile } from '../domain/agent.js';
import type { AdapterActionResult, AdapterCostEstimate, AdapterCostInput, AdapterExecuteInput, AdapterHandoffInput, AdapterHeartbeatInput, AdapterHeartbeatResult, AdapterPlanInput, AdapterReviewInput, AdapterSummaryInput, AgentAdapter } from '../contracts/adapter.js';
import type { HermesMemoryService } from '../contracts/memory.js';
import type { JsonObject } from '../domain/common.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function summarizeContext(context: AdapterPlanInput['context'] | AdapterExecuteInput['context'] | AdapterReviewInput['context'] | AdapterSummaryInput['context']): JsonObject {
  return {
    missionId: context.mission.missionId,
    taskId: context.task.taskId,
    agentId: context.agent.agentId,
    contextPackId: context.contextPack.contextPackId,
    memorySnapshotAt: context.memorySnapshot.updatedAt,
    relatedEvents: context.relatedEvents.length,
    recentDecisions: context.memorySnapshot.decisions.length,
    reminders: context.memorySnapshot.reminders.length
  };
}

export class HermesAdapter implements AgentAdapter {
  readonly agentKind = 'Hermes' as const;
  readonly adapterId = 'hermes-adapter';

  constructor(private readonly memory: HermesMemoryService) {}

  async plan(input: AdapterPlanInput): Promise<AdapterActionResult> {
    return this.recordContinuity('plan', input.context, {
      goal: input.goal ?? 'continuity planning'
    });
  }

  async execute(input: AdapterExecuteInput): Promise<AdapterActionResult> {
    return this.recordContinuity('execute', input.context, {
      planSummary: input.planSummary ?? 'no plan summary supplied'
    });
  }

  async review(input: AdapterReviewInput): Promise<AdapterActionResult> {
    return this.recordContinuity('review', input.context, {
      submissionArtifacts: input.submissionArtifacts.length,
      verdict: input.evaluation?.verdict ?? 'unreviewed'
    });
  }

  async summarize(input: AdapterSummaryInput): Promise<AdapterActionResult> {
    const snapshot = await this.memory.loadMissionSnapshot(input.context.mission.missionId);
    return {
      status: 'ok',
      summary: `Hermes summary for ${input.context.task.taskId}: ${snapshot.decisions.length} decisions, ${snapshot.reminders.length} reminders, ${snapshot.events.length} events.`,
      artifacts: [],
      evidenceRefs: [],
      metadata: {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action: 'summarize',
        integrationStatus: 'live-memory',
        context: clone(summarizeContext(input.context)),
        sessionId: input.sessionId ?? null
      }
    };
  }

  async estimateCost(input: AdapterCostInput): Promise<AdapterCostEstimate> {
    const workUnits = input.expectedWorkUnits ?? 1;
    const relatedEvents = input.context.relatedEvents.length;
    return {
      credits: Math.max(1, Math.ceil((workUnits + relatedEvents) / 2)),
      rationale: 'Hermes cost is driven by continuity depth and related event volume.',
      confidence: 0.85,
      metadata: {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action: 'estimateCost',
        integrationStatus: 'live-memory',
        workUnits,
        relatedEvents
      }
    };
  }

  async heartbeat(input: AdapterHeartbeatInput): Promise<AdapterHeartbeatResult> {
    return {
      alive: true,
      summary: `Hermes memory service active at ${input.timestamp}.`,
      metadata: {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action: 'heartbeat',
        integrationStatus: 'live-memory',
        timestamp: input.timestamp
      }
    };
  }

  async requestHandoff(input: AdapterHandoffInput): Promise<AdapterActionResult> {
    return this.recordContinuity('requestHandoff', input.context, {
      recipientAgentId: input.recipientAgentId,
      reason: input.reason,
      messageId: input.message.messageId
    });
  }

  private async recordContinuity(action: string, context: AdapterPlanInput['context'] | AdapterExecuteInput['context'] | AdapterReviewInput['context'] | AdapterSummaryInput['context'], extra: JsonObject = {}): Promise<AdapterActionResult> {
    const decision = await this.memory.recordDecision({
      missionId: context.mission.missionId,
      taskId: context.task.taskId,
      actorAgentId: context.agent.agentId,
      decision: `Hermes processed ${action} for ${context.task.taskId}`,
      reason: `Hermes live continuity action: ${action}`,
      evidenceRefs: context.relatedEvents.map((event) => event.eventId).slice(0, 10)
    });

    return {
      status: 'ok',
      summary: `Hermes processed ${action} for ${context.task.taskId}.`,
      artifacts: [],
      evidenceRefs: decision.evidenceRefs,
      metadata: {
        adapterId: this.adapterId,
        agentKind: this.agentKind,
        action,
        integrationStatus: 'live-memory',
        ...clone(summarizeContext(context)),
        ...extra
      }
    };
  }
}
