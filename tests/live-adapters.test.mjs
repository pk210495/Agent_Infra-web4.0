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

test('live adapters execute through configured CLI entrypoints', async () => {
  const workspaceDir = await createTempWorkspace('agent-live-');
  const scriptPath = await createLiveCommandWorkerScript(workspaceDir);
  const command = process.execPath;
  const commandConfig = createLiveCommandConfig(command, scriptPath);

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
      missionId: 'mission-live-adapter-test',
      title: 'Live adapter test mission',
      objective: 'Provide context for adapter execution tests',
      northStarMetric: 'Call the live command entrypoints successfully',
      owner: 'human-sponsor',
      status: 'Active',
      constraints: ['No secrets'],
      successCriteria: ['Adapters execute against a live process'],
      nonGoals: ['No deployment'],
      taskIds: [],
      budget: {
        currency: 'credits',
        allocatedCredits: 50,
        reservedCredits: 0,
        spentCredits: 0,
        remainingCredits: 50
      },
      tags: ['live', 'adapter']
    });

    const task = await infrastructure.orchestrator.createTask({
      taskId: 'task-live-adapter-test',
      missionId: mission.missionId,
      title: 'Adapter execution test',
      goal: 'Exercise the live command adapter path',
      priority: 'P2',
      riskLevel: 'Low',
      requestedAgentKind: 'ClaudeCode',
      dependsOn: [],
      acceptanceCriteria: ['Adapter returns a live response']
    });

    const checks = [
      ['Hermes', infrastructure.adapters.hermes],
      ['ClaudeCode', infrastructure.adapters.claudeCode],
      ['Codex', infrastructure.adapters.codex],
      ['OpenClaw', infrastructure.adapters.openClaw],
      ['Pi', infrastructure.adapters.pi],
      ['OpenCode', infrastructure.adapters.openCode]
    ];

    for (const [kind, adapter] of checks) {
      const [agent] = await infrastructure.registry.findByKind(kind);
      assert.ok(agent, `Expected seeded agent for ${kind}`);

      const heartbeat = await adapter.heartbeat({
        agent,
        timestamp: '2026-05-09T00:00:00.000Z'
      });

      assert.equal(heartbeat.alive, true);
      assert.ok(heartbeat.summary.length > 0);
      assert.ok(heartbeat.metadata.integrationStatus);
    }

    const [claudeAgent] = await infrastructure.registry.findByKind('ClaudeCode');
    const context = await infrastructure.orchestrator.buildContextPack(mission.missionId, task.taskId, claudeAgent.agentId);
    const memorySnapshot = await infrastructure.memory.loadMissionSnapshot(mission.missionId);
    const relatedEvents = await infrastructure.ledger.list({ missionId: mission.missionId, taskId: task.taskId });

    const planResult = await infrastructure.adapters.claudeCode.plan({
      context: {
        mission,
        task,
        agent: claudeAgent,
        contextPack: context,
        memorySnapshot,
        relatedEvents
      },
      goal: 'Validate live command execution'
    });

    assert.equal(planResult.status, 'ok');
    assert.match(planResult.summary, /handled plan/);
  } finally {
    await cleanupWorkspace(workspaceDir);
  }
});
