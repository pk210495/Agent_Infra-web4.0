import { randomUUID } from 'node:crypto';
import type { AgentProfile } from '../../domain/agent.js';
import type { EvidenceEvent } from '../../domain/evidence.js';
import type { MemoryDecision } from '../../domain/memory.js';
import type { MissionRecord } from '../../domain/mission.js';
import type { TaskRecord } from '../../domain/task.js';
import type { ContextPack, ContextRoutingRequest, ContextRouter } from '../../contracts/context-router.js';
import type { HermesMemoryService } from '../../contracts/memory.js';
import type { AgentRegistry } from '../../contracts/registry.js';
import type { EvidenceLedger, EvidenceLedgerFilter } from '../../ledger/evidence-ledger.js';
import { CONTEXT_PACK_VERSION } from './context-router.js';

export interface ContextRouterDependencies {
  getMission(missionId: string): MissionRecord | undefined;
  getTask(taskId: string): TaskRecord | undefined;
  listTasksByMission(missionId: string): TaskRecord[];
  getAgent(agentId: string): Promise<AgentProfile | undefined>;
  listEvents(filter: EvidenceLedgerFilter): Promise<EvidenceEvent[]>;
  listDecisions(missionId: string): Promise<MemoryDecision[]>;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function sortByUpdatedAtDescending(tasks: TaskRecord[]): TaskRecord[] {
  return [...tasks].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export class DefaultContextRouter implements ContextRouter {
  constructor(private readonly dependencies: ContextRouterDependencies) {}

  async buildContextPack(request: ContextRoutingRequest): Promise<ContextPack> {
    const mission = this.dependencies.getMission(request.missionId);
    if (!mission) {
      throw new Error(`Unknown mission: ${request.missionId}`);
    }

    const task = this.dependencies.getTask(request.taskId);
    if (!task) {
      throw new Error(`Unknown task: ${request.taskId}`);
    }

    const agent = await this.dependencies.getAgent(request.agentId);
    if (!agent) {
      throw new Error(`Unknown agent: ${request.agentId}`);
    }

    const relatedTaskIds = new Set<string>([
      ...task.dependsOn,
      ...this.dependencies
        .listTasksByMission(request.missionId)
        .filter((candidate) => candidate.dependsOn.includes(task.taskId))
        .map((candidate) => candidate.taskId)
    ]);

    const relatedTasks = sortByUpdatedAtDescending(
      this.dependencies
        .listTasksByMission(request.missionId)
        .filter((candidate) => candidate.taskId !== task.taskId && relatedTaskIds.has(candidate.taskId))
    ).slice(0, request.maxRelatedTasks ?? 5);

    const recentEvents = await this.dependencies.listEvents({
      missionId: request.missionId,
      taskId: request.taskId,
      limit: request.maxEvents ?? 20,
      reverse: true
    });

    const recentDecisions = request.includeDecisions === false ? [] : (await this.dependencies.listDecisions(request.missionId)).slice().reverse();

    const policyNotes = [
      `Lifecycle anchor: task ${task.taskId} is currently ${task.status}.`,
      `Risk posture: ${task.riskLevel} risk tasks should stay within the allowed transition ladder.`,
      `Agent posture: ${agent.displayName} uses ${agent.writePolicy} writes and ${agent.trustLevel} trust.`,
      `Dependencies: ${task.dependsOn.length} direct upstream tasks.`
    ];

    return {
      contextPackId: `context-pack-${randomUUID()}`,
      version: CONTEXT_PACK_VERSION,
      mission: clone(mission),
      task: clone(task),
      agent: clone(agent),
      relatedTasks: relatedTasks.map((candidate) => clone(candidate)),
      recentEvents: recentEvents.map((event) => clone(event)),
      recentDecisions: recentDecisions.map((decision) => clone(decision)),
      policyNotes,
      generatedAt: new Date().toISOString(),
      metadata: {
        missionId: request.missionId,
        taskId: request.taskId,
        agentId: request.agentId,
        relatedTaskCount: relatedTasks.length,
        recentEventCount: recentEvents.length
      }
    };
  }
}
