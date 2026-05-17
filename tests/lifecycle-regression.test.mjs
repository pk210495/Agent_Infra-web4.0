import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ClaudeCodeAdapter,
  CodexAdapter,
  OpenClawAdapter,
  OpenCodeAdapter,
  PiAdapter,
  createDefaultInfrastructure
} from '../dist/index.js';
import {
  cleanupWorkspace,
  createLiveCommandConfig,
  createLiveCommandWorkerScript,
  createTempWorkspace
} from './helpers.mjs';

async function loadEvaluationFixture() {
  const raw = await readFile(new URL('../fixtures/policy-evaluation-fixture.json', import.meta.url), 'utf8');
  return JSON.parse(raw);
}

test('task lifecycle covers assign, submit, review, accept, reject, and budget spend', async () => {
  const workspaceDir = await createTempWorkspace('agent-lifecycle-');
  const scriptPath = await createLiveCommandWorkerScript(workspaceDir);
  const commandConfig = createLiveCommandConfig(process.execPath, scriptPath);
  const fixture = await loadEvaluationFixture();

  try {
    const infrastructure = createDefaultInfrastructure({
      dataDir: join(workspaceDir, 'data'),
      adapters: {
        claudeCode: new ClaudeCodeAdapter(commandConfig),
        codex: new CodexAdapter(commandConfig),
        openCode: new OpenCodeAdapter(commandConfig),
        pi: new PiAdapter(commandConfig),
        openClaw: new OpenClawAdapter(commandConfig)
      }
    });

    const mission = await infrastructure.orchestrator.createMission({
      missionId: 'mission-lifecycle-test',
      title: 'Lifecycle regression mission',
      objective: 'Exercise the main task lifecycle transitions',
      northStarMetric: 'Transition tasks without breaking policy',
      owner: 'human-sponsor',
      status: 'Active',
      constraints: ['No secrets'],
      successCriteria: ['Acceptance and rejection paths work end to end'],
      nonGoals: ['No production deployment'],
      taskIds: [],
      budget: {
        currency: 'credits',
        allocatedCredits: 200,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 200
      },
      tags: ['lifecycle']
    });

    const acceptedTask = await infrastructure.orchestrator.createTask({
      taskId: 'task-lifecycle-accept',
      missionId: mission.missionId,
      title: 'Acceptance path task',
      goal: 'Move from drafted to accepted',
      priority: 'P1',
      riskLevel: 'Low',
      requestedAgentKind: 'Codex',
      dependsOn: [],
      acceptanceCriteria: ['Submission is accepted'],
      budget: {
        currency: 'credits',
        allocatedCredits: 40,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 40
      }
    });

    const rejectedTask = await infrastructure.orchestrator.createTask({
      taskId: 'task-lifecycle-reject',
      missionId: mission.missionId,
      title: 'Rejection path task',
      goal: 'Move from drafted to rejected',
      priority: 'P1',
      riskLevel: 'Low',
      requestedAgentKind: 'Pi',
      dependsOn: [],
      acceptanceCriteria: ['Submission is rejected'],
      budget: {
        currency: 'credits',
        allocatedCredits: 30,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 30
      }
    });

    await infrastructure.orchestrator.transitionTask(acceptedTask.taskId, {
      fromStatus: acceptedTask.status,
      toStatus: 'Scoped',
      actorAgentId: 'agent-hermes',
      reason: 'Scope acceptance task',
      evidenceRefs: []
    });
    await infrastructure.orchestrator.assignTask(acceptedTask.taskId, 'agent-codex', 'agent-claude-code');
    await infrastructure.orchestrator.transitionTask(acceptedTask.taskId, {
      fromStatus: 'Assigned',
      toStatus: 'InProgress',
      actorAgentId: 'agent-codex',
      reason: 'Start implementation',
      evidenceRefs: []
    });
    await infrastructure.orchestrator.submitTask({
      taskId: acceptedTask.taskId,
      missionId: mission.missionId,
      artifactRefs: [
        {
          kind: 'file',
          uri: 'src/control-plane/orchestrator/orchestrator.ts',
          description: 'Lifecycle implementation under test'
        }
      ],
      evidenceRefs: ['evidence-accept-submission'],
      submittedByAgentId: 'agent-codex',
      submittedAt: '2026-05-09T01:00:00.000Z',
      summary: 'Acceptance path submission'
    });

    const acceptanceEvaluation = await infrastructure.evaluationService.evaluateSubmission({
      mission,
      task: (await infrastructure.orchestrator.getTask(acceptedTask.taskId)) ?? acceptedTask,
      reviewerAgentId: fixture.acceptance.reviewerAgentId,
      artifactRefs: fixture.acceptance.artifactRefs,
      criteria: fixture.acceptance.criteria,
      findings: fixture.acceptance.findings,
      recommendation: fixture.acceptance.recommendation,
      evidenceRefs: fixture.acceptance.evidenceRefs,
      notes: fixture.acceptance.notes,
      benchmarkName: fixture.acceptance.benchmarkName
    });

    const acceptedReview = await infrastructure.orchestrator.reviewTask(acceptanceEvaluation);
    const acceptedFinal = await infrastructure.orchestrator.transitionTask(acceptedReview.taskId, {
      fromStatus: acceptedReview.status,
      toStatus: 'Accepted',
      actorAgentId: fixture.acceptance.reviewerAgentId,
      reason: 'Acceptance fixture approved',
      evidenceRefs: acceptanceEvaluation.evidenceRefs
    });

    assert.equal(acceptedFinal.status, 'Accepted');

    await infrastructure.orchestrator.transitionTask(rejectedTask.taskId, {
      fromStatus: rejectedTask.status,
      toStatus: 'Scoped',
      actorAgentId: 'agent-hermes',
      reason: 'Scope rejection task',
      evidenceRefs: []
    });
    await infrastructure.orchestrator.assignTask(rejectedTask.taskId, 'agent-pi', 'agent-claude-code');
    await infrastructure.orchestrator.transitionTask(rejectedTask.taskId, {
      fromStatus: 'Assigned',
      toStatus: 'InProgress',
      actorAgentId: 'agent-pi',
      reason: 'Start work',
      evidenceRefs: []
    });
    await infrastructure.orchestrator.submitTask({
      taskId: rejectedTask.taskId,
      missionId: mission.missionId,
      artifactRefs: [
        {
          kind: 'file',
          uri: 'src/adapters/base-agent-adapter.ts',
          description: 'Rejection path artifact'
        }
      ],
      evidenceRefs: ['evidence-reject-submission'],
      submittedByAgentId: 'agent-pi',
      submittedAt: '2026-05-09T01:30:00.000Z',
      summary: 'Rejection path submission'
    });

    const rejectionEvaluation = await infrastructure.evaluationService.evaluateSubmission({
      mission,
      task: (await infrastructure.orchestrator.getTask(rejectedTask.taskId)) ?? rejectedTask,
      reviewerAgentId: fixture.rejection.reviewerAgentId,
      artifactRefs: fixture.rejection.artifactRefs,
      criteria: fixture.rejection.criteria,
      findings: fixture.rejection.findings,
      recommendation: fixture.rejection.recommendation,
      evidenceRefs: fixture.rejection.evidenceRefs,
      notes: fixture.rejection.notes,
      benchmarkName: fixture.rejection.benchmarkName
    });

    const rejectedReview = await infrastructure.orchestrator.reviewTask(rejectionEvaluation);
    assert.equal(rejectedReview.status, 'Rejected');

    const budgetAccount = await infrastructure.budgetEngine.allocate({
      scopeType: 'task',
      scopeId: acceptedFinal.taskId,
      credits: 25,
      reason: 'Budget setup for lifecycle regression',
      requestedByAgentId: 'agent-claude-code'
    });
    const afterSpend = await infrastructure.budgetEngine.spend({
      accountId: budgetAccount.accountId,
      credits: 7,
      reason: 'Budget spend regression',
      actorAgentId: 'agent-codex',
      evidenceRefs: ['evidence-budget-spend']
    });

    assert.equal(afterSpend.remainingCredits, 18);

    const refreshedAcceptedTask = await infrastructure.orchestrator.getTask(acceptedFinal.taskId);
    const refreshedRejectedTask = await infrastructure.orchestrator.getTask(rejectedReview.taskId);
    assert.equal(refreshedAcceptedTask?.status, 'Accepted');
    assert.equal(refreshedRejectedTask?.status, 'Rejected');
  } finally {
    await cleanupWorkspace(workspaceDir);
  }
});
