import { randomUUID } from 'node:crypto';
import type { EvaluationCriterionResult, EvaluationFinding, EvaluationVerdict } from '../../domain/common.js';
import type { EvaluationInput, EvaluationRecord } from '../../domain/evaluation.js';
import type { EvaluationRequest, EvaluationService } from '../../contracts/evaluation.js';
import { EVALUATION_SCALE } from './evaluation-service.js';

function clampScore(score: number): number {
  if (Number.isNaN(score)) {
    return 0;
  }
  return Math.max(0, Math.min(EVALUATION_SCALE, score));
}

function computeVerdict(criteria: EvaluationCriterionResult[], score: number): EvaluationVerdict {
  const allPassed = criteria.length > 0 && criteria.every((criterion) => criterion.passed);
  if (allPassed) {
    return 'Pass';
  }
  if (score >= 70) {
    return 'NeedsWork';
  }
  return 'Fail';
}

function defaultRecommendation(verdict: EvaluationVerdict): string {
  switch (verdict) {
    case 'Pass':
      return 'Accept the task and proceed with the merge policy.';
    case 'NeedsWork':
      return 'Revise the submission and resubmit after targeted fixes.';
    case 'Fail':
      return 'Reject the submission or re-scope the task before retrying.';
  }
}

function deriveFindings(criteria: EvaluationCriterionResult[]): EvaluationFinding[] {
  const failures = criteria.filter((criterion) => !criterion.passed);
  return failures.map((criterion) => ({
    severity: criterion.score < 50 ? 'High' : 'Medium',
    summary: `Criterion failed: ${criterion.name}`,
    evidenceRefs: criterion.evidenceRefs ?? [],
    recommendation: criterion.notes ?? 'Address the failing criterion before resubmission.'
  }));
}

export class DefaultEvaluationService implements EvaluationService {
  async evaluateSubmission(request: EvaluationRequest): Promise<EvaluationRecord> {
    const criteria = request.criteria.map((criterion) => ({
      ...criterion,
      score: clampScore(criterion.score),
      evidenceRefs: criterion.evidenceRefs ?? []
    }));

    const totalWeight = criteria.reduce((sum, criterion) => sum + Math.max(0, criterion.weight), 0);
    const weightedScore =
      totalWeight === 0
        ? 0
        : criteria.reduce((sum, criterion) => sum + criterion.score * Math.max(0, criterion.weight), 0) / totalWeight;

    const score = clampScore(weightedScore);
    const verdict = computeVerdict(criteria, score);
    const findings = request.findings && request.findings.length > 0 ? request.findings : deriveFindings(criteria);
    const recommendation = request.recommendation ?? defaultRecommendation(verdict);

    return {
      evaluationId: `evaluation-${randomUUID()}`,
      missionId: request.mission.missionId,
      taskId: request.task.taskId,
      artifactRefs: request.artifactRefs,
      reviewerAgentId: request.reviewerAgentId,
      evaluatedAt: new Date().toISOString(),
      verdict,
      score,
      criteria,
      findings,
      recommendation,
      evidenceRefs: request.evidenceRefs ?? [],
      ...(request.notes !== undefined ? { notes: request.notes } : {}),
      ...(request.benchmarkName !== undefined ? { benchmarkName: request.benchmarkName } : {})
    };
  }
}
