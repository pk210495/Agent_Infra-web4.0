import type { EvidenceEvent } from '../domain/evidence.js';
import type {
  HermesMemorySnapshot,
  MemoryDecision,
  MemoryDecisionInput,
  MemoryReminder,
  MemoryReminderInput
} from '../domain/memory.js';

export interface HermesMemoryService {
  loadMissionSnapshot(missionId: string): Promise<HermesMemorySnapshot>;
  saveMissionSnapshot(snapshot: HermesMemorySnapshot): Promise<HermesMemorySnapshot>;
  appendEvent(event: EvidenceEvent): Promise<EvidenceEvent>;
  recordDecision(input: MemoryDecisionInput): Promise<MemoryDecision>;
  listDecisions(missionId: string): Promise<MemoryDecision[]>;
  setReminder(input: MemoryReminderInput): Promise<MemoryReminder>;
  listReminders(missionId: string): Promise<MemoryReminder[]>;
}
