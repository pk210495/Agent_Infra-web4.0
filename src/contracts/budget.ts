import type { BudgetAccount, BudgetAllocationRequest, BudgetSpendRequest } from '../domain/budget.js';

export interface BudgetEngine {
  allocate(request: BudgetAllocationRequest): Promise<BudgetAccount>;
  spend(request: BudgetSpendRequest): Promise<BudgetAccount>;
  refund(request: BudgetSpendRequest): Promise<BudgetAccount>;
  snapshot(scopeType: 'mission' | 'task', scopeId: string): Promise<BudgetAccount | null>;
  listAccounts(): Promise<BudgetAccount[]>;
}
