import type { ArtifactRef, EvaluationCriterionResult, EvaluationFinding, EvaluationVerdict } from './common.js';

export interface EvaluationRecord {
  evaluationId: string;
  missionId?: string;
  taskId?: string;
  artifactRefs: ArtifactRef[];
  reviewerAgentId: string;
  evaluatedAt: string;
  verdict: EvaluationVerdict;
  score: number;
  criteria: EvaluationCriterionResult[];
  findings: EvaluationFinding[];
  recommendation: string;
  evidenceRefs: string[];
  notes?: string;
  benchmarkName?: string;
}

export interface EvaluationInput {
  missionId?: string;
  taskId?: string;
  artifactRefs: ArtifactRef[];
  reviewerAgentId: string;
  criteria: EvaluationCriterionResult[];
  findings?: EvaluationFinding[];
  recommendation?: string;
  evidenceRefs?: string[];
  notes?: string;
  benchmarkName?: string;
}
