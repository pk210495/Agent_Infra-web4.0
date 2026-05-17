import test from 'node:test';
import assert from 'node:assert/strict';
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

test('file-backed persistence survives a fresh infrastructure boot', async () => {
  const workspaceDir = await createTempWorkspace('agent-persist-');
  const scriptPath = await createLiveCommandWorkerScript(workspaceDir);
  const commandConfig = createLiveCommandConfig(process.execPath, scriptPath);
  const dataDir = join(workspaceDir, 'data');

  try {
    const first = createDefaultInfrastructure({
      dataDir,
      adapters: {
        claudeCode: new ClaudeCodeAdapter(commandConfig),
        codex: new CodexAdapter(commandConfig),
        openCode: new OpenCodeAdapter(commandConfig),
        pi: new PiAdapter(commandConfig),
        openClaw: new OpenClawAdapter(commandConfig)
      }
    });

    const mission = await first.orchestrator.createMission({
      missionId: 'mission-persistence-test',
      title: 'Persistence regression mission',
      objective: 'Verify file-backed mission, task, memory, evidence, and budget state',
      northStarMetric: 'Reload the same state after restart',
      owner: 'human-sponsor',
      status: 'Active',
      constraints: ['No secrets'],
      successCriteria: ['State survives restart'],
      nonGoals: ['No deployment'],
      taskIds: [],
      budget: {
        currency: 'credits',
        allocatedCredits: 100,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 100
      },
      tags: ['persistence']
    });

    const task = await first.orchestrator.createTask({
      taskId: 'task-persistence-test',
      missionId: mission.missionId,
      title: 'Persist lifecycle state',
      goal: 'Write and reload task state from disk',
      priority: 'P1',
      riskLevel: 'Low',
      requestedAgentKind: 'Pi',
      dependsOn: [],
      acceptanceCriteria: ['Task can be reloaded'],
      budget: {
        currency: 'credits',
        allocatedCredits: 20,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 20
      }
    });

    await first.orchestrator.transitionTask(task.taskId, {
      fromStatus: task.status,
      toStatus: 'Scoped',
      actorAgentId: 'agent-hermes',
      reason: 'Scope for persistence test',
      evidenceRefs: []
    });

    await first.orchestrator.assignTask(task.taskId, 'agent-pi', 'agent-claude-code');

    await first.orchestrator.allocateBudget({
      scopeType: 'task',
      scopeId: task.taskId,
      credits: 10,
      reason: 'Persistence budget allocation',
      requestedByAgentId: 'agent-claude-code'
    });

    const firstSnapshot = await first.orchestrator.snapshot();
    assert.equal(firstSnapshot.missions.length, 1);
    assert.equal(firstSnapshot.tasks.length, 1);
    assert.ok(firstSnapshot.events.length >= 3);

    const second = createDefaultInfrastructure({
      dataDir,
      adapters: {
        claudeCode: new ClaudeCodeAdapter(commandConfig),
        codex: new CodexAdapter(commandConfig),
        openCode: new OpenCodeAdapter(commandConfig),
        pi: new PiAdapter(commandConfig),
        openClaw: new OpenClawAdapter(commandConfig)
      }
    });

    const persistedMission = await second.orchestrator.getMission(mission.missionId);
    const persistedTask = await second.orchestrator.getTask(task.taskId);
    const persistedBudget = await second.budgetEngine.snapshot('task', task.taskId);
    const persistedMemory = await second.memory.loadMissionSnapshot(mission.missionId);
    const persistedEvents = await second.ledger.list({ missionId: mission.missionId });

    assert.equal(persistedMission?.title, mission.title);
    assert.equal(persistedTask?.status, 'Assigned');
    assert.equal(persistedBudget?.remainingCredits, 10);
    assert.ok(persistedMemory.decisions.length >= 2);
    assert.ok(persistedEvents.length >= 3);
  } finally {
    await cleanupWorkspace(workspaceDir);
  }
});
