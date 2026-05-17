import type { EvaluationInput, EvaluationRecord } from '../domain/evaluation.js';
import type { MissionRecord } from '../domain/mission.js';
import type { TaskRecord } from '../domain/task.js';

export interface EvaluationRequest extends EvaluationInput {
  mission: MissionRecord;
  task: TaskRecord;
}

export interface EvaluationService {
  evaluateSubmission(request: EvaluationRequest): Promise<EvaluationRecord>;
}
