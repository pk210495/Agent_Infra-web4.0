import type { BudgetSnapshot, MissionStatus } from './common.js';

export interface MissionRecord {
  missionId: string;
  title: string;
  objective: string;
  northStarMetric: string;
  status: MissionStatus;
  owner: string;
  createdAt: string;
  updatedAt: string;
  constraints: string[];
  successCriteria: string[];
  nonGoals: string[];
  architectureVersion?: string;
  taskGraphId?: string;
  taskIds?: string[];
  budget?: BudgetSnapshot;
  tags?: string[];
  notes?: string;
}
