import { randomUUID } from 'node:crypto';
import type { EvidenceEvent, EvidenceLedgerSnapshot } from '../domain/evidence.js';
import { FileBackedMap } from '../storage/file-backed-map.js';
import type { EvidenceLedgerFilter, EvidenceLedger } from './evidence-ledger.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createEmptySnapshot(): EvidenceLedgerSnapshot {
  const timestamp = new Date().toISOString();
  return {
    ledgerId: `ledger-${randomUUID()}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    events: []
  };
}

export class FileBackedEvidenceLedger implements EvidenceLedger {
  private readonly snapshotMap: FileBackedMap<EvidenceLedgerSnapshot>;

  constructor(filePath: string, seedEvents: EvidenceEvent[] = []) {
    const emptySnapshot = createEmptySnapshot();
    const initialSnapshot: EvidenceLedgerSnapshot = {
      ...emptySnapshot,
      events: seedEvents.map((event) => clone(event))
    };
    this.snapshotMap = new FileBackedMap<EvidenceLedgerSnapshot>({
      filePath,
      seedEntries: [['snapshot', initialSnapshot]]
    });
  }

  async append(event: EvidenceEvent): Promise<EvidenceEvent> {
    const snapshot = this.currentSnapshot();
    const storedEvent = clone(event);
    snapshot.events.push(storedEvent);
    snapshot.updatedAt = new Date().toISOString();
    this.persistSnapshot(snapshot);
    return clone(storedEvent);
  }

  async appendMany(events: EvidenceEvent[]): Promise<EvidenceEvent[]> {
    const storedEvents = events.map((event) => clone(event));
    const snapshot = this.currentSnapshot();
    snapshot.events.push(...storedEvents);
    snapshot.updatedAt = new Date().toISOString();
    this.persistSnapshot(snapshot);
    return storedEvents.map((event) => clone(event));
  }

  async list(filter: EvidenceLedgerFilter = {}): Promise<EvidenceEvent[]> {
    const snapshot = this.currentSnapshot();
    const filtered = snapshot.events.filter((event) => {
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
    return clone(this.currentSnapshot());
  }

  private currentSnapshot(): EvidenceLedgerSnapshot {
    const snapshot = this.snapshotMap.get('snapshot');
    if (snapshot) {
      return snapshot;
    }
    const emptySnapshot = createEmptySnapshot();
    this.snapshotMap.set('snapshot', emptySnapshot);
    return emptySnapshot;
  }

  private persistSnapshot(snapshot: EvidenceLedgerSnapshot): void {
    this.snapshotMap.set('snapshot', snapshot);
  }
}
