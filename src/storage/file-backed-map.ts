import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function ensureDirectoryForFile(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
}

function loadEntries<V>(filePath: string, seedEntries: Iterable<[string, V]> = []): [string, V][] {
  if (!existsSync(filePath)) {
    return [...seedEntries].map(([key, value]) => [key, clone(value)] as [string, V]);
  }

  const raw = readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return [];
  }

  const parsed = JSON.parse(raw) as { entries?: [string, V][] } | [string, V][];
  if (Array.isArray(parsed)) {
    return parsed.map(([key, value]) => [key, clone(value)] as [string, V]);
  }

  if (Array.isArray(parsed.entries)) {
    return parsed.entries.map(([key, value]) => [key, clone(value)] as [string, V]);
  }

  throw new Error(`Unrecognized persisted map format at ${filePath}.`);
}

export interface FileBackedMapOptions<V> {
  filePath: string;
  seedEntries?: Iterable<[string, V]>;
}

export class FileBackedMap<V> extends Map<string, V> {
  private readonly filePath: string;

  constructor(options: FileBackedMapOptions<V>) {
    const entries = loadEntries(options.filePath, options.seedEntries);
    super();
    this.filePath = options.filePath;
    for (const [key, value] of entries) {
      super.set(key, value);
    }
    this.flush();
  }

  override set(key: string, value: V): this {
    super.set(key, clone(value));
    this.flush();
    return this;
  }

  override delete(key: string): boolean {
    const deleted = super.delete(key);
    if (deleted) {
      this.flush();
    }
    return deleted;
  }

  override clear(): void {
    super.clear();
    this.flush();
  }

  snapshot(): [string, V][] {
    return [...this.entries()].map(([key, value]) => [key, clone(value)] as [string, V]);
  }

  private flush(): void {
    ensureDirectoryForFile(this.filePath);
    const payload = JSON.stringify(
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        entries: this.snapshot()
      },
      null,
      2
    );
    const tempPath = join(dirname(this.filePath), `.${Date.now()}-${Math.random().toString(16).slice(2)}.tmp`);
    writeFileSync(tempPath, payload, 'utf8');
    if (existsSync(this.filePath)) {
      rmSync(this.filePath, { force: true });
    }
    renameSync(tempPath, this.filePath);
  }
}
