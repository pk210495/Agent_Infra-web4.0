export * from './adapters/index.js';
export * from './contracts/index.js';
export * from './control-plane/index.js';
export * from './domain/index.js';
export * from './ledger/index.js';
export * from './memory/index.js';
export * from './registry/index.js';
export * from './storage/index.js';

import { join } from 'node:path';
import { FileBackedEvidenceLedger } from './ledger/file-backed-evidence-ledger.js';
import { FileBackedHermesMemoryService } from './memory/file-backed-hermes-memory-service.js';
import { InMemoryAgentRegistry } from './registry/agent-registry.js';
import { createDefaultAgentProfiles } from './registry/default-agent-profiles.js';
import { FileBackedBudgetEngine } from './control-plane/budget-engine/file-backed-budget-engine.js';
import { DefaultPolicyEngine } from './control-plane/policy-engine/default-policy-engine.js';
import { DefaultEvaluationService } from './control-plane/evaluation-service/default-evaluation-service.js';
import { DefaultContextRouter } from './control-plane/context-router/default-context-router.js';
import { TaskGraphEngine } from './control-plane/orchestrator/task-graph-engine.js';
import { InMemoryOrchestrator } from './control-plane/orchestrator/orchestrator.js';
import { FileBackedMap } from './storage/file-backed-map.js';
import { HermesAdapter } from './adapters/hermes-adapter.js';
import { ClaudeCodeAdapter } from './adapters/claude-code-adapter.js';
import { CodexAdapter } from './adapters/codex-adapter.js';
import { ADAPTER_CONNECTION_GUIDES } from './adapters/connection-guide.js';
import { OpenClawAdapter } from './adapters/openclaw-adapter.js';
import { PiAdapter } from './adapters/pi-adapter.js';
import { OpenCodeAdapter } from './adapters/opencode-adapter.js';
import type { AgentAdapter } from './contracts/adapter.js';

export interface InfrastructureBundle {
  missionStore: Map<string, import('./domain/mission.js').MissionRecord>;
  taskStore: Map<string, import('./domain/task.js').TaskRecord>;
  registry: InMemoryAgentRegistry;
  memory: FileBackedHermesMemoryService;
  ledger: FileBackedEvidenceLedger;
  budgetEngine: FileBackedBudgetEngine;
  policyEngine: DefaultPolicyEngine;
  evaluationService: DefaultEvaluationService;
  contextRouter: DefaultContextRouter;
  taskGraphEngine: TaskGraphEngine;
  orchestrator: InMemoryOrchestrator;
  adapters: {
    hermes: AgentAdapter;
    claudeCode: AgentAdapter;
    codex: AgentAdapter;
    openClaw: AgentAdapter;
    pi: AgentAdapter;
    openCode: AgentAdapter;
  };
  adapterConnectionGuides: typeof ADAPTER_CONNECTION_GUIDES;
}

export interface InfrastructureOptions {
  dataDir?: string;
  adapters?: Partial<Record<keyof InfrastructureBundle['adapters'], AgentAdapter>>;
}

export function createDefaultInfrastructure(options: InfrastructureOptions = {}): InfrastructureBundle {
  const dataDir = options.dataDir ?? join(process.cwd(), 'data');
  const missionStore = new FileBackedMap<import('./domain/mission.js').MissionRecord>({
    filePath: join(dataDir, 'missions.json')
  });
  const taskStore = new FileBackedMap<import('./domain/task.js').TaskRecord>({
    filePath: join(dataDir, 'tasks.json')
  });
  const ledger = new FileBackedEvidenceLedger(join(dataDir, 'evidence.json'));
  const memory = new FileBackedHermesMemoryService(join(dataDir, 'memory.json'));
  const registry = new InMemoryAgentRegistry(createDefaultAgentProfiles());
  const budgetEngine = new FileBackedBudgetEngine(join(dataDir, 'budgets.json'));
  const policyEngine = new DefaultPolicyEngine();
  const evaluationService = new DefaultEvaluationService();
  const taskGraphEngine = new TaskGraphEngine();

  const contextRouter = new DefaultContextRouter({
    getMission: (missionId) => missionStore.get(missionId),
    getTask: (taskId) => taskStore.get(taskId),
    listTasksByMission: (missionId) => [...taskStore.values()].filter((task) => task.missionId === missionId),
    getAgent: (agentId) => registry.get(agentId),
    listEvents: (filter) => ledger.list(filter),
    listDecisions: (missionId) => memory.listDecisions(missionId)
  });

  const orchestrator = new InMemoryOrchestrator({
    registry,
    memory,
    ledger,
    budgetEngine,
    policyEngine,
    evaluationService,
    contextRouter,
    taskGraphEngine,
    getMissionStore: () => missionStore,
    getTaskStore: () => taskStore
  });

  const adapters = {
    hermes: (options.adapters?.hermes as AgentAdapter | undefined) ?? new HermesAdapter(memory),
    claudeCode: (options.adapters?.claudeCode as AgentAdapter | undefined) ?? new ClaudeCodeAdapter(),
    codex: (options.adapters?.codex as AgentAdapter | undefined) ?? new CodexAdapter(),
    openClaw: (options.adapters?.openClaw as AgentAdapter | undefined) ?? new OpenClawAdapter(),
    pi: (options.adapters?.pi as AgentAdapter | undefined) ?? new PiAdapter(),
    openCode: (options.adapters?.openCode as AgentAdapter | undefined) ?? new OpenCodeAdapter()
  };

  return {
    missionStore,
    taskStore,
    registry,
    memory,
    ledger,
    budgetEngine,
    policyEngine,
    evaluationService,
    contextRouter,
    taskGraphEngine,
    orchestrator,
    adapters,
    adapterConnectionGuides: ADAPTER_CONNECTION_GUIDES.map((guide) => ({ ...guide }))
  };
}
