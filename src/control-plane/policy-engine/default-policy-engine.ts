import type { AgentProfile } from '../../domain/agent.js';
import type { EvaluationRecord } from '../../domain/evaluation.js';
import type { MessageEnvelope } from '../../domain/message.js';
import type { RiskLevel, TaskStatus, AgentTrustLevel } from '../../domain/common.js';
import type { PolicyDecision, PolicyEngine, AssignmentRequest, TaskTransitionRequest, ReviewPolicyRequest, MessagePolicyRequest } from '../../contracts/policy.js';
import { TASK_TRANSITION_RULES } from './policy-engine.js';

const TRUST_LEVEL_ORDER: readonly AgentTrustLevel[] = ['Low', 'Medium', 'High'];

function trustAtLeast(actual: AgentTrustLevel, minimum: AgentTrustLevel): boolean {
  return TRUST_LEVEL_ORDER.indexOf(actual) >= TRUST_LEVEL_ORDER.indexOf(minimum);
}

function minimumTrustForRisk(riskLevel: RiskLevel): AgentTrustLevel {
  switch (riskLevel) {
    case 'Low':
      return 'Low';
    case 'Medium':
      return 'Medium';
    case 'High':
      return 'High';
    case 'Critical':
      return 'High';
  }
}

function makeDecision(
  allowed: boolean,
  reason: string,
  severity: PolicyDecision['severity'] = 'Low',
  requiresHumanApproval = false
): PolicyDecision {
  return {
    allowed,
    requiresHumanApproval,
    severity,
    reason
  };
}

function isHighRisk(riskLevel: RiskLevel): boolean {
  return riskLevel === 'High' || riskLevel === 'Critical';
}

export class DefaultPolicyEngine implements PolicyEngine {
  canAssignTask(request: AssignmentRequest): PolicyDecision {
    if (request.task.status !== 'Scoped') {
      return makeDecision(false, `Task must be Scoped before assignment, not ${request.task.status}.`, 'Medium');
    }

    const requiredTrust = minimumTrustForRisk(request.task.riskLevel);
    if (!trustAtLeast(request.agent.trustLevel, requiredTrust)) {
      return makeDecision(
        false,
        `Agent trust level ${request.agent.trustLevel} is below the minimum ${requiredTrust} required for ${request.task.riskLevel} risk tasks.`,
        request.task.riskLevel === 'Critical' ? 'High' : 'Medium',
        isHighRisk(request.task.riskLevel)
      );
    }

    return makeDecision(true, 'Task assignment is permitted.');
  }

  canTransitionTask(request: TaskTransitionRequest): PolicyDecision {
    const allowedTargets = TASK_TRANSITION_RULES[request.task.status];
    if (!allowedTargets.includes(request.transition.toStatus)) {
      return makeDecision(
        false,
        `Transition ${request.task.status} -> ${request.transition.toStatus} is not permitted by the lifecycle.`,
        'High'
      );
    }

    if ((request.transition.toStatus === 'Blocked' || request.transition.toStatus === 'Rejected') && !request.transition.reason) {
      return makeDecision(false, `Transition to ${request.transition.toStatus} requires a reason.`, 'Medium');
    }

    if ((request.transition.toStatus === 'Accepted' || request.transition.toStatus === 'Merged') && isHighRisk(request.task.riskLevel)) {
      return makeDecision(
        true,
        'High-risk task transition is allowed but should be reviewed by a human before merge.',
        'High',
        true
      );
    }

    return makeDecision(true, `Transition ${request.task.status} -> ${request.transition.toStatus} is permitted.`);
  }

  requiresHumanApprovalForReview(request: ReviewPolicyRequest): PolicyDecision {
    if (isHighRisk(request.task.riskLevel)) {
      return makeDecision(true, 'High-risk review requires human approval.', 'High', true);
    }

    if (request.evaluation.verdict !== 'Pass') {
      return makeDecision(
        true,
        `Review verdict ${request.evaluation.verdict} should be human-visible before promotion.`,
        request.evaluation.verdict === 'Fail' ? 'High' : 'Medium',
        true
      );
    }

    return makeDecision(true, 'No extra human approval required for this review.');
  }

  validateMessage(request: MessagePolicyRequest): PolicyDecision {
    const message: MessageEnvelope = request.message;
    if (!message.securityScope.trim()) {
      return makeDecision(false, 'Messages must include a security scope.', 'Medium');
    }

    if (message.costEstimateCredits > 250 && request.actor.trustLevel !== 'High') {
      return makeDecision(
        true,
        'High-cost messages should be reviewed by a human or high-trust agent before execution.',
        'Medium',
        true
      );
    }

    return makeDecision(true, 'Message is permitted by policy.');
  }
}
