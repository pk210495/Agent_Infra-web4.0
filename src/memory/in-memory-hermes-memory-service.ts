import { randomUUID } from 'node:crypto';
import type { EvidenceEvent } from '../domain/evidence.js';
import type {
  HermesMemorySnapshot,
  MemoryDecision,
  MemoryDecisionInput,
  MemoryReminder,
  MemoryReminderInput
} from '../domain/memory.js';
import type { HermesMemoryService } from '../contracts/memory.js';
import type { MissionRecord } from '../domain/mission.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createEmptySnapshot(missionId: string): HermesMemorySnapshot {
  return {
    missionId,
    mission: null,
    decisions: [],
    reminders: [],
    events: [],
    updatedAt: new Date().toISOString()
  };
}

export class InMemoryHermesMemoryService implements HermesMemoryService {
  private readonly snapshots = new Map<string, HermesMemorySnapshot>();

  async loadMissionSnapshot(missionId: string): Promise<HermesMemorySnapshot> {
    const snapshot = this.snapshots.get(missionId) ?? createEmptySnapshot(missionId);
    return clone(snapshot);
  }

  async saveMissionSnapshot(snapshot: HermesMemorySnapshot): Promise<HermesMemorySnapshot> {
    const storedSnapshot: HermesMemorySnapshot = {
      ...clone(snapshot),
      updatedAt: new Date().toISOString()
    };
    this.snapshots.set(snapshot.missionId, storedSnapshot);
    return clone(storedSnapshot);
  }

  async appendEvent(event: EvidenceEvent): Promise<EvidenceEvent> {
    const snapshot = this.snapshots.get(event.missionId) ?? createEmptySnapshot(event.missionId);
    const storedEvent = clone(event);
    snapshot.events.push(storedEvent);
    snapshot.updatedAt = new Date().toISOString();
    this.snapshots.set(event.missionId, snapshot);
    return clone(storedEvent);
  }

  async recordDecision(input: MemoryDecisionInput): Promise<MemoryDecision> {
    const snapshot = this.snapshots.get(input.missionId) ?? createEmptySnapshot(input.missionId);
    const decision: MemoryDecision = {
      decisionId: `decision-${randomUUID()}`,
      missionId: input.missionId,
      actorAgentId: input.actorAgentId,
      decision: input.decision,
      reason: input.reason,
      evidenceRefs: input.evidenceRefs ?? [],
      recordedAt: new Date().toISOString(),
      ...(input.taskId !== undefined ? { taskId: input.taskId } : {})
    };
    snapshot.decisions.push(clone(decision));
    snapshot.updatedAt = new Date().toISOString();
    this.snapshots.set(input.missionId, snapshot);
    return clone(decision);
  }

  async listDecisions(missionId: string): Promise<MemoryDecision[]> {
    const snapshot = this.snapshots.get(missionId) ?? createEmptySnapshot(missionId);
    return snapshot.decisions.map((decision) => clone(decision));
  }

  async setReminder(input: MemoryReminderInput): Promise<MemoryReminder> {
    const snapshot = this.snapshots.get(input.missionId) ?? createEmptySnapshot(input.missionId);
    const reminder: MemoryReminder = {
      reminderId: `reminder-${randomUUID()}`,
      missionId: input.missionId,
      scheduledFor: input.scheduledFor,
      note: input.note,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...(input.taskId !== undefined ? { taskId: input.taskId } : {})
    };
    snapshot.reminders.push(clone(reminder));
    snapshot.updatedAt = new Date().toISOString();
    this.snapshots.set(input.missionId, snapshot);
    return clone(reminder);
  }

  async listReminders(missionId: string): Promise<MemoryReminder[]> {
    const snapshot = this.snapshots.get(missionId) ?? createEmptySnapshot(missionId);
    return snapshot.reminders.map((reminder) => clone(reminder));
  }

  async saveMission(mission: MissionRecord): Promise<HermesMemorySnapshot> {
    const existing = this.snapshots.get(mission.missionId) ?? createEmptySnapshot(mission.missionId);
    const snapshot: HermesMemorySnapshot = {
      ...existing,
      mission: clone(mission),
      updatedAt: new Date().toISOString()
    };
    this.snapshots.set(mission.missionId, snapshot);
    return clone(snapshot);
  }
}
