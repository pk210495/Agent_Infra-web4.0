import { randomUUID } from 'node:crypto';
import type { EvidenceEvent, EvidenceLedgerSnapshot } from '../domain/evidence.js';

export interface EvidenceLedgerFilter {
  missionId?: string;
  taskId?: string;
  eventType?: string;
  limit?: number;
  reverse?: boolean;
}

export interface EvidenceLedger {
  append(event: EvidenceEvent): Promise<EvidenceEvent>;
  appendMany(events: EvidenceEvent[]): Promise<EvidenceEvent[]>;
  list(filter?: EvidenceLedgerFilter): Promise<EvidenceEvent[]>;
  snapshot(): Promise<EvidenceLedgerSnapshot>;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export class AppendOnlyEvidenceLedger implements EvidenceLedger {
  private readonly ledgerId: string;
  private readonly createdAt: string;
  private updatedAt: string;
  private readonly events: EvidenceEvent[];

  constructor(seedEvents: EvidenceEvent[] = []) {
    const timestamp = new Date().toISOString();
    this.ledgerId = `ledger-${randomUUID()}`;
    this.createdAt = timestamp;
    this.updatedAt = timestamp;
    this.events = seedEvents.map((event) => clone(event));
  }

  async append(event: EvidenceEvent): Promise<EvidenceEvent> {
    const storedEvent = clone(event);
    this.events.push(storedEvent);
    this.updatedAt = new Date().toISOString();
    return clone(storedEvent);
  }

  async appendMany(events: EvidenceEvent[]): Promise<EvidenceEvent[]> {
    const storedEvents = events.map((event) => clone(event));
    this.events.push(...storedEvents);
    this.updatedAt = new Date().toISOString();
    return storedEvents.map((event) => clone(event));
  }

  async list(filter: EvidenceLedgerFilter = {}): Promise<EvidenceEvent[]> {
    const filtered = this.events.filter((event) => {
      if (filter.missionId && event.missionId !== filter.missionId) {
        return false;
      }
      if (filter.taskId && event.taskId !== filter.taskId) {
        return false;
      }
      if (filter.eventType && event.eventType !== filter.eventType) {
        return false;
      }
      return true;
    });
    const ordered = filter.reverse ? [...filtered].reverse() : filtered;
    if (typeof filter.limit === 'number') {
      return ordered.slice(0, filter.limit).map((event) => clone(event));
    }
    return ordered.map((event) => clone(event));
  }

  async snapshot(): Promise<EvidenceLedgerSnapshot> {
    return {
      ledgerId: this.ledgerId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      events: this.events.map((event) => clone(event))
    };
  }
}
