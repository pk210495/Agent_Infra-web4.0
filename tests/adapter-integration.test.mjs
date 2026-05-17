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

test('adapter connection guide covers all six agents and configured live adapters stay reachable', async () => {
  const { listAdapterConnectionGuides } = await import('../dist/adapters/connection-guide.js');
  const workspaceDir = await createTempWorkspace('agent-adapter-guide-');
  const scriptPath = await createLiveCommandWorkerScript(workspaceDir);
  const commandConfig = createLiveCommandConfig(process.execPath, scriptPath);

  const guides = listAdapterConnectionGuides();
  const guideKinds = new Set(guides.map((guide) => guide.agentKind));

  assert.deepEqual(guideKinds, new Set(['Hermes', 'ClaudeCode', 'Codex', 'OpenClaw', 'Pi', 'OpenCode']));
  assert.equal(guides.length, 6);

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

    const adapterEntries = Object.values(infrastructure.adapters);
    assert.equal(adapterEntries.length, 6);

    for (const adapter of adapterEntries) {
      const [agent] = await infrastructure.registry.findByKind(adapter.agentKind);
      assert.ok(agent, `Expected seeded agent for ${adapter.agentKind}`);

      const heartbeat = await adapter.heartbeat({
        agent,
        timestamp: '2026-05-09T00:00:00.000Z'
      });

      assert.equal(heartbeat.alive, true);
      assert.ok(heartbeat.summary.length > 0);
      assert.equal(heartbeat.metadata.integrationStatus, adapter.agentKind === 'Hermes' ? 'live-memory' : 'live-command');
    }
  } finally {
    await cleanupWorkspace(workspaceDir);
  }
});
