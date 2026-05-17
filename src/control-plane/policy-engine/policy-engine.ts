export * from '../../contracts/policy.js';

import type { TaskStatus } from '../../domain/common.js';

export const TASK_TRANSITION_RULES: Record<TaskStatus, readonly TaskStatus[]> = {
  Drafted: ['Scoped', 'Archived'],
  Scoped: ['Assigned', 'Blocked', 'Rejected', 'Archived'],
  Assigned: ['InProgress', 'Blocked', 'Submitted', 'Rejected', 'Archived'],
  InProgress: ['Blocked', 'Submitted', 'Rejected', 'Archived'],
  Blocked: ['InProgress', 'Submitted', 'Rejected', 'Archived'],
  Submitted: ['UnderReview', 'Verified', 'Rejected', 'Archived'],
  UnderReview: ['Verified', 'Rejected', 'Archived'],
  Verified: ['Accepted', 'Merged', 'Rejected', 'Archived'],
  Accepted: ['Merged', 'Archived'],
  Merged: ['Archived'],
  Rejected: ['Archived'],
  Archived: []
} as const;

export const COMPLETED_DEPENDENCY_STATUSES: readonly TaskStatus[] = ['Verified', 'Accepted', 'Merged'];
