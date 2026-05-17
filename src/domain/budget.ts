import type { BudgetSnapshot } from './common.js';

export interface BudgetTransaction {
  transactionId: string;
  accountId: string;
  scopeType: 'mission' | 'task';
  scopeId: string;
  kind: 'allocate' | 'reserve' | 'spend' | 'refund' | 'settle';
  credits: number;
  actorAgentId: string;
  occurredAt: string;
  reason: string;
  evidenceRefs: string[];
}

export interface BudgetAccount extends BudgetSnapshot {
  accountId: string;
  scopeType: 'mission' | 'task';
  scopeId: string;
  transactions: BudgetTransaction[];
  updatedAt: string;
}

export interface BudgetAllocationRequest {
  scopeType: 'mission' | 'task';
  scopeId: string;
  credits: number;
  reason: string;
  requestedByAgentId: string;
}

export interface BudgetSpendRequest {
  accountId: string;
  credits: number;
  reason: string;
  actorAgentId: string;
  evidenceRefs?: string[];
}
