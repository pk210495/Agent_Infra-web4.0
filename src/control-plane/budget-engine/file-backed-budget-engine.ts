import { randomUUID } from 'node:crypto';
import type { BudgetAccount, BudgetAllocationRequest, BudgetSpendRequest, BudgetTransaction } from '../../domain/budget.js';
import { FileBackedMap } from '../../storage/file-backed-map.js';
import type { BudgetEngine } from '../../contracts/budget.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function now(): string {
  return new Date().toISOString();
}

function accountKey(scopeType: BudgetAccount['scopeType'], scopeId: string): string {
  return `${scopeType}:${scopeId}`;
}

function createAccount(request: BudgetAllocationRequest): BudgetAccount {
  const allocation = Math.max(0, request.credits);
  const timestamp = now();
  const transaction: BudgetTransaction = {
    transactionId: `budget-tx-${randomUUID()}`,
    accountId: `budget-${request.scopeType}-${request.scopeId}`,
    scopeType: request.scopeType,
    scopeId: request.scopeId,
    kind: 'allocate',
    credits: allocation,
    actorAgentId: request.requestedByAgentId,
    occurredAt: timestamp,
    reason: request.reason,
    evidenceRefs: []
  };

  return {
    accountId: transaction.accountId,
    scopeType: request.scopeType,
    scopeId: request.scopeId,
    currency: 'credits',
    allocatedCredits: allocation,
    reservedCredits: 0,
    spentCredits: 0,
    remainingCredits: allocation,
    transactions: [transaction],
    updatedAt: timestamp
  };
}

export class FileBackedBudgetEngine implements BudgetEngine {
  private readonly accountsById: FileBackedMap<BudgetAccount>;
  private readonly scopeIndex = new Map<string, string>();

  constructor(filePath: string, seedAccounts: BudgetAccount[] = []) {
    this.accountsById = new FileBackedMap<BudgetAccount>({
      filePath,
      seedEntries: seedAccounts.map((account) => [account.accountId, clone(account)] as [string, BudgetAccount])
    });
    for (const account of this.accountsById.values()) {
      this.scopeIndex.set(accountKey(account.scopeType, account.scopeId), account.accountId);
    }
  }

  async allocate(request: BudgetAllocationRequest): Promise<BudgetAccount> {
    const existingId = this.scopeIndex.get(accountKey(request.scopeType, request.scopeId));
    if (!existingId) {
      const account = createAccount(request);
      this.accountsById.set(account.accountId, clone(account));
      this.scopeIndex.set(accountKey(request.scopeType, request.scopeId), account.accountId);
      return clone(account);
    }

    const existing = this.accountsById.get(existingId);
    if (!existing) {
      const account = createAccount(request);
      this.accountsById.set(account.accountId, clone(account));
      this.scopeIndex.set(accountKey(request.scopeType, request.scopeId), account.accountId);
      return clone(account);
    }

    const allocation = Math.max(0, request.credits);
    const updated: BudgetAccount = {
      ...existing,
      allocatedCredits: existing.allocatedCredits + allocation,
      remainingCredits: existing.remainingCredits + allocation,
      transactions: [
        ...existing.transactions,
        {
          transactionId: `budget-tx-${randomUUID()}`,
          accountId: existing.accountId,
          scopeType: request.scopeType,
          scopeId: request.scopeId,
          kind: 'allocate',
          credits: allocation,
          actorAgentId: request.requestedByAgentId,
          occurredAt: now(),
          reason: request.reason,
          evidenceRefs: []
        }
      ],
      updatedAt: now()
    };
    this.accountsById.set(existing.accountId, clone(updated));
    return clone(updated);
  }

  async spend(request: BudgetSpendRequest): Promise<BudgetAccount> {
    return this.updateAccount(request.accountId, request.credits, request.actorAgentId, request.reason, 'spend', request.evidenceRefs ?? []);
  }

  async refund(request: BudgetSpendRequest): Promise<BudgetAccount> {
    return this.updateAccount(request.accountId, request.credits, request.actorAgentId, request.reason, 'refund', request.evidenceRefs ?? []);
  }

  async snapshot(scopeType: 'mission' | 'task', scopeId: string): Promise<BudgetAccount | null> {
    const accountId = this.scopeIndex.get(accountKey(scopeType, scopeId));
    if (!accountId) {
      return null;
    }
    const account = this.accountsById.get(accountId);
    return account ? clone(account) : null;
  }

  async listAccounts(): Promise<BudgetAccount[]> {
    return [...this.accountsById.values()].map((account) => clone(account));
  }

  private async updateAccount(
    accountId: string,
    credits: number,
    actorAgentId: string,
    reason: string,
    kind: 'spend' | 'refund',
    evidenceRefs: string[]
  ): Promise<BudgetAccount> {
    const account = this.accountsById.get(accountId);
    if (!account) {
      throw new Error(`Unknown budget account: ${accountId}`);
    }

    if (credits < 0) {
      throw new Error('Credit amounts must be non-negative.');
    }

    if (kind === 'spend' && account.remainingCredits < credits) {
      throw new Error(`Budget exceeded for account ${accountId}. Requested ${credits}, remaining ${account.remainingCredits}.`);
    }

    if (kind === 'refund' && account.spentCredits < credits) {
      throw new Error(`Cannot refund ${credits} credits from account ${accountId}; only ${account.spentCredits} spent.`);
    }

    const timestamp = now();
    const delta = kind === 'spend' ? -credits : credits;
    const updated: BudgetAccount = {
      ...account,
      spentCredits: kind === 'spend' ? account.spentCredits + credits : account.spentCredits - credits,
      remainingCredits: account.remainingCredits + delta,
      transactions: [
        ...account.transactions,
        {
          transactionId: `budget-tx-${randomUUID()}`,
          accountId,
          scopeType: account.scopeType,
          scopeId: account.scopeId,
          kind,
          credits,
          actorAgentId,
          occurredAt: timestamp,
          reason,
          evidenceRefs
        }
      ],
      updatedAt: timestamp
    };
    this.accountsById.set(accountId, clone(updated));
    return clone(updated);
  }
}
