import type { EvidenceEvent } from './evidence.js';
import type { MissionRecord } from './mission.js';

export interface MemoryDecision {
  decisionId: string;
  missionId: string;
  taskId?: string;
  actorAgentId: string;
  decision: string;
  reason: string;
  evidenceRefs: string[];
  recordedAt: string;
}

export interface MemoryReminder {
  reminderId: string;
  missionId: string;
  taskId?: string;
  scheduledFor: string;
  note: string;
  status: 'Pending' | 'Sent' | 'Dismissed';
  createdAt: string;
  updatedAt: string;
}

export interface HermesMemorySnapshot {
  missionId: string;
  mission: MissionRecord | null;
  decisions: MemoryDecision[];
  reminders: MemoryReminder[];
  events: EvidenceEvent[];
  updatedAt: string;
}

export interface MemoryDecisionInput {
  missionId: string;
  taskId?: string;
  actorAgentId: string;
  decision: string;
  reason: string;
  evidenceRefs?: string[];
}

export interface MemoryReminderInput {
  missionId: string;
  taskId?: string;
  scheduledFor: string;
  note: string;
}
